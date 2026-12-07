#!/usr/bin/env node
// node projects/video-auto-skip/dev/inspect-intro-refresh.mjs TRACE.json [--target SECONDS]
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const number = n => Number.isFinite(n) && n >= 0;
const near = (a, b) => number(a) && number(b) && Math.abs(a - b) <= 0.25;
const ordered = rows => rows.every((r, i) => number(r?.ms) && (!i || r.ms >= rows[i - 1].ms));
const breaks = new Set(['seeking', 'seeked', 'site-currentTime', 'emptied', 'loadstart',
  'pause', 'waiting', 'ended', 'ratechange', 'stalled']);

function episode(url) {
  try { return new URL(url).searchParams.get('id'); } catch { return null; }
}

// The probe rounds clocks and samples only changes. Bound both individual steps
// and accumulated drift so repeated tiny jumps cannot add up to four seconds.
function playback(landing, samples, later) {
  let previous = landing;
  const rate = landing.rate;
  if (!(rate > 0 && Number.isFinite(rate)) || landing.paused !== false) return 0;
  let seconds = 0;
  const stop = later.find(e => breaks.has(e.type))?.ms ?? Infinity;
  for (const s of samples) {
    if (s.ms < landing.ms) continue;
    if (s.ms >= stop || s.rate !== rate || s.paused !== false || !number(s.at)) break;
    const dt = (s.ms - previous.ms) / 1000;
    const advance = s.at - previous.at;
    if (!dt && !advance) continue;
    if (dt <= 0 || dt > 1 || advance <= 0 || Math.abs(advance - dt * rate) > 0.12 ||
        Math.abs(s.at - landing.at - (s.ms - landing.ms) * rate / 1000) > 0.18) break;
    seconds = s.at - landing.at;
    previous = s;
  }
  return seconds;
}

export function inspectIntroRefresh(trace, expected) {
  if (!trace || typeof trace !== 'object' || Array.isArray(trace) ||
      (expected !== undefined && !number(expected))) throw Error('invalid input');
  const {module, assistantTrace: hook, current} = trace;
  const exact = module?.matched === true && module.exactPackageSource === true &&
    typeof module.version === 'string' && module.version.length <= 32 &&
    /^\d+\.\d+\.\d+$/.test(module.version) && module.headerVersion === module.version;
  const events = Array.isArray(trace.events) ? trace.events : [];
  const samples = Array.isArray(trace.samples) ? trace.samples : [];
  const rows = [...events, ...samples, ...(current ? [current] : [])];
  const id = episode(trace.before?.media?.url);
  const wrong = id && (rows.some(r => r?.episode && r.episode !== id) ||
    (trace.after?.url && episode(trace.after.url) !== id));
  const bound = id && Number.isSafeInteger(current?.media) && current.media > 0 &&
    rows.every(r => r?.media === current.media && r.episode === id);
  const timeline = bound && !wrong && ordered(events) && ordered(samples) &&
    rows.every(r => number(r.ms) && r.ms <= current.ms);
  const hookValid = exact && number(hook?.installedAt) && trace.assistantAttach === hook.installedAt &&
    hook.installedAt <= current?.ms && Array.isArray(hook.writes) && ordered(hook.writes) &&
    hook.writes.every(w => w.ms > hook.installedAt && w.ms <= current.ms && number(w.from) && number(w.to));
  const writes = hookValid ? hook.writes : [];
  const write = writes.length === 1 ? writes[0] : undefined;
  const site = events.filter(e => e?.type === 'site-currentTime' && number(e.value));
  const toasts = events.filter(e => e?.type === 'toast-open');
  // Older captures have only the page-world setter. A seek away from its
  // last request is a candidate position, never proof of an assistant write.
  let lastSite, candidate;
  for (const event of events) {
    if (event?.type === 'site-currentTime') lastSite = event;
    if (event?.type === 'seeking' && number(event.at) && lastSite && !near(event.at, lastSite.value)) {
      candidate ??= event;
    }
  }
  const target = expected ?? write?.to ?? candidate?.at ?? lastSite?.value;
  const siteFallback = expected === undefined && !write && !candidate;
  const startMs = write?.ms ?? (siteFallback ? lastSite?.ms : undefined) ?? 0;
  const seek = timeline && target !== undefined ?
    events.find(e => e.type === 'seeking' && near(e.at, target) && e.ms >= startMs) : undefined;
  const afterStart = seek ? events.slice(events.indexOf(seek) + 1) : [];
  const next = afterStart.find(e => ['seeked','seeking','site-currentTime','loadstart','emptied','ended'].includes(e.type));
  const landed = next?.type === 'seeked' && near(next.at, target) && near(next.at, seek.at) &&
    next.ms > seek.ms && next.ms - seek.ms <= 5000 ? next : undefined;
  const later = landed ? events.slice(events.indexOf(landed) + 1) : [];
  const seconds = landed ? playback(landed, samples, later) : 0;
  const toast = landed && later.find(e => e.type === 'toast-open');
  const linkedToast = toast && toast.ms - landed.ms <= 1000 && near(toast.at, landed.at) &&
    !later.slice(0, later.indexOf(toast)).some(e => breaks.has(e.type));
  const competed = timeline && seek && (afterStart.some(e => e.type === 'site-currentTime') ||
    afterStart.some(e => e.type === 'seeking') ||
    (write && site.some(e => e.ms >= write.ms && e.ms <= seek.ms)));
  const linkedWrite = write && seek && near(write.to, target) && seek.ms - write.ms <= 100;
  const observed = linkedWrite && landed && linkedToast && seconds >= 4 && !competed;
  const startup = hookValid && events.length && hook.installedAt < events[0].ms &&
    events.some(e => e.type === 'loadstart') && samples.every(s => s.ms >= hook.installedAt);
  return {
    verdict: wrong ? 'wrong_episode' : competed ? 'competing_seek' :
      observed && startup ? 'observed_chain' : 'partial',
    scope: wrong ? 'wrong_episode' : timeline ? 'same_episode_and_media' : 'unproven',
    identity: exact ? module.version : 'unknown', savedRule: 'unknown',
    hookCoverage: hookValid ? startup ? 'before_first_observation' : 'partial' : 'unknown',
    assistantWrites: hookValid ? writes.length : 'unknown',
    assistantTarget: write?.to ?? 'unknown', inspectedTarget: number(target) ? target : 'unknown',
    targetSource: expected !== undefined ? 'expected' : write ? 'assistant_hook' : candidate ? 'seeking' :
      number(target) ? 'site_setter' : 'unknown',
    siteTargets: Array.isArray(trace.events) ? [...new Set(site.map(e => e.value))].slice(0, 12) : 'unknown',
    siteNotice: Array.isArray(trace.events) ? events.some(e => e?.type === 'site-intro-notice') : 'unknown',
    seekPair: landed ? 'observed' : 'unproven', linkedWrite: Boolean(linkedWrite && landed && !competed),
    toastCount: Array.isArray(trace.events) ? toasts.length : 'unknown', linkedToast: Boolean(linkedToast),
    continuousMediaSeconds: Math.floor(seconds * 1000) / 1000, fourSeconds: seconds >= 4,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [file, ...args] = process.argv.slice(2);
    if (!file || (args.length && (args.length !== 2 || args[0] !== '--target' ||
        !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(args[1])))) throw Error();
    const result = inspectIntroRefresh(JSON.parse(await readFile(file, 'utf8')),
      args.length ? Number(args[1]) : undefined);
    console.log(JSON.stringify(result));
  } catch {
    console.error(JSON.stringify({error:'Invalid input. Usage: node inspect-intro-refresh.mjs TRACE.json [--target SECONDS]'}));
    process.exitCode = 2;
  }
}
