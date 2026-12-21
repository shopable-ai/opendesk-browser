import {isEnabled, resolveInterval} from '../rules.js';

const timedKinds = ['intro', 'outro'];
const playbackEventLimit = 64;
const nextStopReasons = new Set(['next-site-handling', 'next-list-incomplete', 'next-list-end', 'next-list-gap', 'next-line-unavailable']);
const contextFields = ['seriesKey', 'episodeKey', 'title', 'season', 'episode', 'line'];
const close = (a, b) => Math.abs(a - b) <= 0.25;
const durationOf = media => Number.isFinite(media.duration) && media.duration > 0 ? media.duration : null;
const timeOf = media => Number.isFinite(media.currentTime) && media.currentTime >= 0 ? media.currentTime : null;
const inside = (time, range) => range && Number.isFinite(time) && time >= range.start && time < range.end;
const publicValue = value => typeof value === 'number' && Number.isFinite(value) ||
  typeof value === 'string' && value.length > 0 && value.length <= 512 &&
  !/(?:[a-z][a-z0-9+.-]*:\/\/|\b(?:blob|data|file):|^\/|[\u0000-\u001f\u007f])/i.test(value);

function enteredAtStartup(media, time) {
  if (media.paused || media.seeking || media.ended || time === null) return false;
  if (time < 0.75) return true;
  // The page module can bind after autoplay. In the first seconds, require
  // actual playback from zero through the current position to exclude resumes.
  const played = media.played;
  return time < 3 && played?.length === 1 && close(played.start(0), 0) && close(played.end(0), time);
}

function sharesSeekableSpan(media, from, to) {
  const ranges = media.seekable;
  const first = Math.min(from, to), last = Math.max(from, to);
  if (!ranges || from === null || to === null) return false;
  try {
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= first && last <= ranges.end(i)) return true;
    }
  } catch { /* A changing range is not evidence that the seek is safe. */ }
  return false;
}

function resolvePlayableInterval(kind, rule, duration) {
  if (duration !== null || kind !== 'intro' || rule?.kind !== 'fixed') return resolveInterval(rule, duration);
  const {start, end} = rule;
  return isEnabled(rule) && Number.isFinite(start) && Number.isFinite(end) &&
    start >= 0 && start < end && end <= Number.MAX_SAFE_INTEGER ? {start, end} : null;
}

function describeRules(rules, duration) {
  return Object.fromEntries(timedKinds.map(kind => [kind, {
    source: rules[kind + 'Source'], rule: rules[kind], interval: resolvePlayableInterval(kind, rules[kind], duration),
  }]));
}

function sameSeekDuration(media, pending) {
  const duration = durationOf(media);
  if (duration === pending.duration) return true;
  if (pending.kind === 'intro' && pending.duration === null) {
    return pending.to < duration && sharesSeekableSpan(media, pending.to, pending.to);
  }
  // Some players refine the end timestamp when fetching the final segment.
  // Keep the original target; this alone is not evidence that the seek landed.
  return pending.kind === 'outro' && pending.duration - pending.to <= 1 &&
    duration > pending.duration && close(duration, pending.duration) &&
    sharesSeekableSpan(media, pending.to, pending.to);
}

function clampedIyfOutroEnd(media, pending) {
  const duration = durationOf(media);
  return pending.kind === 'outro' && pending.to === pending.duration &&
    Math.abs(pending.firstPosition - pending.to) <= 0.01 &&
    duration !== null && duration < pending.duration && pending.duration - duration <= 0.05 &&
    sharesSeekableSpan(media, duration, duration);
}

/**
 * A trusted adapter owns identity, rule resolution and the bridge. Bindings have a unique
 * opaque id (or token), context and media. Rebind with a new object on document, episode,
 * player or source changes. Authorization must recheck the bridge on every call.
 * Navigation is dispatched once; its adapter reconciles it to arrived/playing/failed/unknown.
 */
export function createPlayer({getBinding, authorize, selectNext, navigate, onStatus, onDiagnostic, acceptBufferNudge, readNativeIntro,
    automaticSeekTimeoutMs = 5000, isSaving, siteOwnsNext = false} = {}) {
  let current = null, disposed = false, navigation = null, uncertainManualSeek = null, seekSequence = 0;
  let previousEpisode;
  const uncertainRules = new Map();
  const active = scope => Boolean(scope && !disposed && current === scope && !scope.retired &&
    getBinding?.() === scope.binding);
  const fenced = (scope, revision) => active(scope) && scope.revision === revision;
  const bindingId = binding => binding.id ?? binding.token;
  const matches = (scope, binding) => active(scope) && (scope.binding === binding ||
    (publicValue(bindingId(scope.binding)) && bindingId(scope.binding) === binding));

  function unknownRules(scope, create = false) {
    let content = uncertainRules.get(scope.source);
    if (!content && create) uncertainRules.set(scope.source, content = new Map());
    let rules = content?.get(scope.content);
    if (!rules && create) content.set(scope.content, rules = new Set());
    return rules;
  }

  function snapshot() {
    const scope = current;
    const nextAction = navigation?.action;
    const result = active(scope) ? {
      state: scope.denied ? 'unavailable' : 'ready',
      ...(scope.reason && {reason: scope.reason}),
      ...(scope.denied && {reason: 'authorization-unavailable'}),
      ...(publicValue(bindingId(scope.binding)) && {binding: bindingId(scope.binding)}),
      context: Object.fromEntries(contextFields.flatMap(field => {
        const value = (scope.binding.context ?? scope.binding)[field];
        return publicValue(value) ? [[field, value]] : [];
      })),
      media: {time: scope.timeStale ? scope.sampledTime : timeOf(scope.media), duration: durationOf(scope.media),
        paused: scope.media.paused, revision: scope.mediaRevision, ...(scope.timeStale && {timeStale: true})},
    } : {state: 'unavailable', reason: disposed ? 'disposed' : 'no-current-media'};
    const record = result.media && scope.playbackRecord;
    result.playbackRecord = {
      firstTime: record?.firstTime ?? null,
      events: record?.events.map(event => ({...event})) ?? [],
      decisions: {...record?.decisions},
      ...(record?.rules && {rules: structuredClone(record.rules)}),
      ...(record?.previous && {previous: structuredClone(record.previous)}),
    };
    const action = scope?.action ?? nextAction;
    if (uncertainManualSeek) {
      result.action = {...uncertainManualSeek.action};
      result.reason = uncertainManualSeek.reason;
    } else if (navigation?.locked || navigation?.action.state === 'pending') result.action = {...nextAction};
    else if (action) result.action = {...action};
    if (navigation?.locked) result.reason = 'navigation-unconfirmed';
    return result;
  }

  function publish() {
    const value = snapshot();
    try { onStatus?.(value); } catch { /* Observers do not own player actions. */ }
    return value;
  }

  function invalidate(scope) {
    scope.revision++;
    scope.queued = null;
    scope.completedOutro = false;
    scope.idleUntil = 0;
  }

  function recordEvent(scope, type, fields, time) {
    if (scope.retired) return;
    const record = scope.playbackRecord;
    let entry;
    switch (type) {
      case 'decision': {
        const {kind, decision: reason, start} = fields;
        const afterNativeIntro = kind === 'intro' && scope.pendingNativeIntroDecision;
        if (record.decisions[kind] === reason && !afterNativeIntro) return;
        if (afterNativeIntro) scope.pendingNativeIntroDecision = false;
        record.decisions[kind] = reason;
        entry = {kind, reason, ...(Number.isFinite(start) && {start}), ...(afterNativeIntro && {afterNativeIntro})};
        break;
      }
      case 'seek-request':
      case 'seek-result': {
        const {kind, id, from, to, landed, reason, decision, start, entry: trigger} = fields;
        const afterNativeIntro = type === 'seek-request' && kind === 'intro' && scope.pendingNativeIntroDecision;
        if (afterNativeIntro) scope.pendingNativeIntroDecision = false;
        record.decisions[kind] = decision;
        entry = {kind, id, from, to, ...(type === 'seek-result' && {status: decision}),
          ...(type === 'seek-request' && {start, trigger}),
          ...(afterNativeIntro && {afterNativeIntro}),
          ...(reason !== undefined && {reason}), ...(landed !== undefined && {landed})};
        break;
      }
      case 'duration-change': {
        const {previousDuration, duration} = fields;
        entry = {previousDuration, duration};
        break;
      }
      case 'seek-media': {
        const {id, kind, landed} = fields;
        entry = {id, kind, landed};
        break;
      }
      case 'continuation': {
        const {id, kind, time} = fields;
        entry = {id, kind, time};
        break;
      }
      case 'other-seeked':
        // A completion alone may have been queued before this media binding.
        if (!scope.otherSeeking || scope.media.seeking || time === null) return;
        entry = {landed: time};
        break;
      case 'episode-change':
        entry = {from: fields.from, to: fields.to};
        break;
      case 'native-intro': {
        const {target, settled} = fields;
        const status = settled ? 'settled' : 'waiting';
        if (scope.lastNativeIntro?.to === target && scope.lastNativeIntro?.status === status) return;
        entry = {kind: 'intro', ...(Number.isFinite(target) && {to: target}), status};
        scope.lastNativeIntro = entry;
        scope.pendingNativeIntroDecision = settled;
        break;
      }
      case 'media-bound':
      case 'playback':
        record.firstTime ??= time;
        return;
      default:
        return;
    }
    record.firstTime ??= time;
    record.events.push({type, ...(time !== null && type !== 'seek-media' && {time}), ...entry});
    if (record.events.length > playbackEventLimit) record.events.shift();
  }

  function report(scope, event, fields, dedupe = false) {
    const time = scope.timeStale ? null : timeOf(scope.media);
    recordEvent(scope, event, fields, time);
    if (!onDiagnostic) return;
    try {
      onDiagnostic(scope.binding, event, fields, {dedupe, time: time ?? undefined});
    } catch { /* Diagnostics cannot affect playback. */ }
  }

  function decision(scope, kind, reason, range, event = 'decision', receipt) {
    if (event === 'decision' && unknownRules(scope)?.has(kind)) return;
    report(scope, event, {kind, decision: reason, duration: durationOf(scope.media), ...scope.ruleDetails?.[kind], ...range, ...receipt},
      event === 'decision');
  }

  async function readAuthorizedRules(scope, revision) {
    let rules;
    try { rules = await authorize?.(scope.binding); } catch { /* Treat a rejected read as unavailable. */ }
    return fenced(scope, revision) && rules && typeof rules === 'object' && !Array.isArray(rules) ? rules : null;
  }

  async function readRules(scope, revision) {
    const rules = await readAuthorizedRules(scope, revision);
    if (!fenced(scope, revision)) return null;
    const denied = !rules;
    if (scope.denied !== denied) {
      scope.denied = denied;
      publish();
    }
    return !denied && fenced(scope, revision) ? rules : null;
  }

  function settleSeek(scope, checked, reason) {
    const pending = scope.pending;
    if (!pending) return;
    clearTimeout(pending.timer);
    scope.pending = null;
    const {id, kind, from, to, intent, interval} = pending;
    scope.action = {id, kind, state: checked ? 'confirmed' : 'unknown', from, to};
    scope.reason = reason;
    if (!checked) {
      if (timedKinds.includes(kind)) unknownRules(scope, true).add(kind);
      else uncertainManualSeek = {action: scope.action, reason};
    }
    scope.previous = checked ? scope.sampledTime : null;
    if (checked && timedKinds.includes(kind)) {
      scope.skipped[kind] = interval;
      scope.undo = {id, from};
      scope.continuation = {id, kind, landed: scope.previous};
      scope.completedOutro = intent === 'advance-after-end' && scope.previous === durationOf(scope.media);
    }
    if (checked && (kind === 'preview' || kind === 'undo')) holdAt(scope, scope.previous);
    if (checked && intent === 'outro') scope.inspection = to;
    if (checked && intent === 'return') scope.inspection = null;
    if (timedKinds.includes(kind)) decision(scope, kind, checked ? 'confirmed' : 'unconfirmed', pending.range, 'seek-result',
      {id, from, to, reason, seekingEvents: pending.seekingEvents, landed: checked ? scope.previous : undefined});
    pending.resolve(publish());
  }

  function startSeek(scope, kind, from, to, duration, intent, id = ++seekSequence, range) {
    invalidate(scope);
    scope.natural = false;
    scope.terminal = to === duration;
    scope.landing = null;
    scope.continuation = null;
    scope.otherSeeking = false;
    scope.undo = null;
    scope.reason = undefined;
    scope.action = {id, kind, state: 'pending', from, to};
    return new Promise(resolve => {
      const pending = {id, kind, from, to, duration, intent, range, interval: scope.intervals[kind], resolve, seekingEvents: 0};
      scope.pending = pending;
      const timeout = timedKinds.includes(kind) ? automaticSeekTimeoutMs : 5000;
      pending.timer = setTimeout(() => settleSeek(scope, false, 'seek-timeout'), timeout);
      try {
        scope.media.currentTime = to;
        if (scope.pending === pending && !scope.media.seeking) {
          settleSeek(scope, false, 'seek-not-observed');
        } else if (scope.pending === pending) publish();
      } catch {
        settleSeek(scope, false, 'seek-dispatch-unknown');
      }
    });
  }

  function holdAt(scope, time) {
    for (const kind of timedKinds) scope.hold[kind] = time;
  }

  const blocked = scope => uncertainManualSeek || scope.pending || scope.manual || scope.denied ||
    navigation?.locked || navigation?.action.state === 'pending';

  async function maybeNavigate(scope, revision, rules) {
    const {media, binding} = scope;
    const ended = () => fenced(scope, revision) && media.ended && !media.seeking && !scope.terminal &&
      scope.inspection === null && !blocked(scope);
    if (!ended() || rules.next !== true || scope.nextDispatched) return;
    const identity = binding.context ?? binding;
    if (!publicValue(identity.seriesKey) || !publicValue(identity.episodeKey) || !selectNext || !navigate) return;
    let selected;
    try { selected = selectNext(binding); } catch { /* An ambiguous target cannot be used. */ }
    const target = selected && (Object.hasOwn(selected, 'target') ? selected.target :
      Object.hasOwn(selected, 'reason') ? null : selected);
    if (!ended()) return;
    if (!target || typeof target.then === 'function') {
      scope.action = {kind: 'next', state: 'unavailable'};
      scope.reason = nextStopReasons.has(selected?.reason) ? selected.reason : 'next-not-confirmed';
      publish();
      return;
    }
    scope.nextDispatched = true;
    scope.reason = undefined;
    scope.action = null;
    const receipt = {action: {kind: 'next', state: 'pending'}, locked: false};
    navigation = receipt;
    let outcome;
    try {
      const stillCurrent = () => fenced(scope, revision) && navigation === receipt && scope.media.ended && !scope.media.seeking;
      const dispatched = navigate(binding, target, async () => {
        if (!stillCurrent()) return false;
        const latest = await readRules(scope, revision);
        return stillCurrent() && latest?.next === true;
      });
      publish();
      outcome = await dispatched;
    } catch { /* Dispatch may have had an effect before throwing. */ }
    if (disposed || navigation !== receipt) return;
    const state = typeof outcome === 'string' ? outcome : outcome?.state;
    receipt.action = {kind: 'next', state: ['playing', 'arrived', 'failed'].includes(state) ? state : 'unknown'};
    receipt.locked = receipt.action.state === 'unknown';
    publish();
  }

  async function evaluate(scope, signal) {
    const {media} = scope, revision = scope.revision;
    if (isSaving?.()) return;
    // On unrelated sites, do not poll the bridge at media-event frequency.
    // Only skip work for an empty result. Never cache permission to act.
    if (!signal.play && !signal.ended && scope.idleUntil > performance.now()) return;
    if (blocked(scope) || media.seeking) {
      if (uncertainManualSeek) report(scope, 'playback', {state: 'seek-unconfirmed'}, true);
      return;
    }
    const rules = await readRules(scope, revision);
    if (!rules || blocked(scope) || media.seeking) {
      if (fenced(scope, revision) && scope.denied) {
        scope.playbackRecord.rules = undefined;
        report(scope, 'playback', {state: 'rules-unavailable'}, true);
        for (const kind of timedKinds) decision(scope, kind, 'rules-unavailable');
      }
      return;
    }
    if (scope.binding.site === 'web' && !rules.intro && !rules.outro && !rules.next) {
      scope.idleUntil = performance.now() + 5000;
    }
    if (onDiagnostic) scope.ruleDetails = {
      intro: {source: rules.introSource, ruleKind: rules.intro?.kind},
      outro: {source: rules.outroSource, ruleKind: rules.outro?.kind},
    };
    if (signal.ended) {
      await maybeNavigate(scope, revision, rules);
      return;
    }
    if (media.paused || media.ended) return;
    const time = timeOf(media), duration = durationOf(media);
    if (time === null) {
      const reason = 'position-unavailable';
      report(scope, 'playback', {state: reason}, true);
      for (const kind of timedKinds) decision(scope, kind, reason);
      return;
    }
    report(scope, 'playback', {state: 'playing'}, true);
    scope.playbackRecord.rules = describeRules(rules, duration);
    const ranges = Object.fromEntries(timedKinds.map(kind => [kind, scope.playbackRecord.rules[kind].interval]));
    const {intro, outro} = ranges;
    if (intro && outro && (intro.start < outro.end && outro.start < intro.end ||
        Math.min(intro.start, outro.start) === 0 && Math.max(intro.end, outro.end) === duration &&
        (intro.end === outro.start || outro.end === intro.start))) {
      for (const kind of timedKinds) decision(scope, kind, 'conflicting-intervals', ranges[kind]);
      return;
    }
    const landedIn = range => inside(time, range) && inside(scope.landing?.time, range);
    if (!Object.values(ranges).some(landedIn)) scope.landing = null;
    const observedSiteIntro = readNativeIntro?.(scope.binding);
    if (observedSiteIntro) report(scope, 'native-intro', {settled: observedSiteIntro.settled, target: observedSiteIntro.target}, true);
    // Record unavailable rules even when the independent rule dispatches on this signal.
    for (const kind of timedKinds) {
      if (ranges[kind]) continue;
      decision(scope, kind, rules[kind] === null || rules[kind]?.enabled === false ? 'disabled' :
        !rules[kind] ? 'no-active-rule' : duration === null ? 'duration-unavailable' : 'invalid-interval');
    }
    for (const kind of timedKinds) {
      const range = ranges[kind];
      const signature = rules[kind]?.kind === 'tail' ? 'tail:' + rules[kind].seconds :
        range ? range.start + ':' + range.end : null;
      const initial = !Object.hasOwn(scope.intervals, kind);
      const changed = !initial && scope.intervals[kind] !== signature;
      scope.intervals[kind] = signature;
      // A cold player may expose the seek target after playback is underway.
      // Keep the startup entry only while playing the same zero-start intro.
      if (kind === 'intro' && (changed || range?.start !== 0 || !inside(time, range))) scope.startup = false;
      if (kind === 'intro' && (changed || range?.start !== 0)) scope.nativeIntro = false;
      if (!range || unknownRules(scope)?.has(kind)) continue;
      const native = kind === 'intro' && scope.nativeIntro ? observedSiteIntro : null;
      if (native) {
        if (!native.settled) {
          decision(scope, kind, 'waiting-for-native-intro', range);
          continue;
        }
      }
      const overshot = native && native.target - range.end > 0.25 && time >= range.end;
      const held = inside(time, range) && inside(scope.hold[kind], range);
      if (!held) scope.hold[kind] = null;
      const diagnose = reason => decision(scope, kind, reason, range);
      if ((!inside(time, range) && !overshot) || held) {
        diagnose(held ? 'held-for-review' : time < range.start ? 'before-start' : 'past-end');
        continue;
      }
      // A browser seek is a rewatch only after this same interval has already skipped.
      const landedHere = landedIn(range);
      if (scope.skipped[kind] === signature && (kind === 'outro' || landedHere || overshot)) {
        diagnose('already-skipped');
        continue;
      }
      const crossing = !changed && signal.previous !== null && signal.previous < range.start && time > signal.previous;
      const startup = kind === 'intro' && scope.startup;
      const firstLanding = landedHere && scope.landing.pending;
      if (!(signal.play || crossing || startup || firstLanding || native)) {
        diagnose('waiting-for-entry');
        continue;
      }
      if (!sharesSeekableSpan(media, time, range.end)) {
        diagnose('target-not-seekable');
        continue;
      }
      // No await between the final ownership check and the seek.
      if (fenced(scope, revision) && !media.paused && !media.seeking && !media.ended) {
        scope.startup = false;
        scope.nativeIntro = false;
        const id = ++seekSequence;
        const entry = crossing ? 'natural-crossing' : firstLanding ? 'seek-entry' : native ? 'native-intro' : startup ? 'startup' : 'play';
        decision(scope, kind, 'triggered', range, 'seek-request', {id, from: time, to: range.end, entry, previous: signal.previous});
        const allowNext = scope.binding.advanceAfterOutro && rules.next === true && kind === 'outro' &&
          crossing && scope.natural && range.end === duration && scope.inspection === null;
        void startSeek(scope, kind, time, range.end, duration, allowNext ? 'advance-after-end' : undefined, id, range);
      }
      return;
    }
  }

  function queue(scope, signal) {
    if (scope.queued && !signal.ended) {
      if (scope.queued.ended) return;
      signal.play ||= scope.queued.play;
      signal.previous = scope.queued.previous;
    }
    scope.queued = signal;
    if (scope.running) return;
    scope.running = true;
    void (async () => {
      try {
        while (active(scope) && scope.queued) {
          const next = scope.queued;
          scope.queued = null;
          await evaluate(scope, next);
        }
      } finally { scope.running = false; }
    })();
  }

  function listen(scope) {
    const {media, listeners} = scope;
    function on(type, fn, target = media, capture = false) {
      const listener = event => { if (event.isTrusted && active(scope)) fn(); };
      target.addEventListener(type, listener, capture);
      listeners.push(() => target.removeEventListener(type, listener, capture));
    }
    on('play', () => {
      if (!scope.wasPaused || media.paused || media.seeking || media.ended) return;
      report(scope, 'playback', {state: 'play'}, true);
      scope.wasPaused = false;
      scope.startup = timeOf(media) !== null && timeOf(media) < 0.75;
      invalidate(scope);
      queue(scope, {play: true, previous: timeOf(media)});
    });
    on('pause', () => {
      if (!media.paused) return;
      report(scope, 'playback', {state: media.ended ? 'ended' : 'paused'}, true);
      scope.wasPaused = true;
      scope.startup = false;
      if (media.ended) return; // The UA may dispatch pause immediately before a real ended.
      scope.natural = false;
      invalidate(scope);
    });
    on('timeupdate', () => {
      if (scope.pending || media.seeking) return;
      const previous = scope.previous, now = timeOf(media);
      scope.sampledTime = now;
      scope.timeStale = false;
      scope.previous = now;
      if (media.paused || media.ended) return;
      if (previous !== null && now !== null && now > previous) {
        const continuation = scope.continuation;
        if (continuation && now - continuation.landed >= 4) {
          const {id, kind} = continuation;
          scope.continuation = null;
          report(scope, 'continuation', {id, kind, time: now});
        }
        const duration = durationOf(media);
        if (duration !== null && now < duration && (!scope.terminal || !close(now, duration))) {
          scope.terminal = false;
          scope.natural = true;
          scope.lastMotion = now;
        }
      }
      queue(scope, {previous});
    });
    on('seeking', () => {
      invalidate(scope);
      scope.landing = null;
      scope.continuation = null;
      scope.startup = false;
      scope.natural = false;
      const pending = scope.pending;
      if (pending) {
        const position = timeOf(media);
        const count = ++pending.seekingEvents;
        if (timedKinds.includes(pending.kind)) report(scope, 'seeking', {kind: pending.kind, id: pending.id, count});
        if (count === 1 && close(position ?? Infinity, pending.to)) {
          pending.firstPosition = position;
        } else if (count === 2 && acceptBufferNudge && media.seeking && position !== null &&
            clampedIyfOutroEnd(media, pending) && Math.abs(position - media.duration) <= 0.001) {
          pending.correctedPosition = position;
        } else if (count === 2 && timedKinds.includes(pending.kind) && media.seeking &&
            Math.abs(pending.firstPosition - pending.to) <= 0.01 && sameSeekDuration(media, pending) &&
            acceptBufferNudge?.(media, pending.to, position)) {
          pending.correctedPosition = position;
        } else {
          settleSeek(scope, false, 'competing-seek');
        }
      } else {
        scope.otherSeeking = true;
        if (onDiagnostic) {
          const previous = scope.action;
          if (previous?.state === 'confirmed' && timedKinds.includes(previous.kind)) scope.seekAfter = previous.id;
          report(scope, 'other-seeking', {afterId: scope.seekAfter});
        }
        scope.undo = null;
        if (scope.action?.state === 'confirmed' && timedKinds.includes(scope.action.kind)) scope.action = null;
        scope.previous = null;
      }
    });
    on('seeked', () => {
      const pending = scope.pending;
      const landed = timeOf(media);
      // The media element can survive a source change. A queued completion
      // without a seek start on this binding cannot authorize a landing.
      if (media.seeking || landed === null || !(pending ? pending.seekingEvents : scope.otherSeeking)) return;
      scope.sampledTime = landed;
      scope.timeStale = false;
      if (pending) {
        const clamped = acceptBufferNudge && clampedIyfOutroEnd(media, pending);
        const confirmed = !media.seeking && landed !== null && (clamped
          ? Math.abs(landed - media.duration) <= 0.001 &&
            (pending.seekingEvents === 1 || pending.correctedPosition !== undefined)
          : sameSeekDuration(media, pending) && (pending.seekingEvents === 1 && close(landed, pending.to) ||
            pending.correctedPosition !== undefined && Math.abs(landed - pending.correctedPosition) <= 0.05 &&
            acceptBufferNudge(media, pending.to, landed)));
        if (timedKinds.includes(pending.kind)) report(scope, 'seek-media', {id: pending.id, kind: pending.kind, landed});
        settleSeek(scope, confirmed, confirmed ? undefined : 'seek-unconfirmed');
      } else {
        const siteIntro = scope.nativeIntro ? readNativeIntro(scope.binding) : null;
        if (Number.isFinite(siteIntro?.target) && close(landed, siteIntro.target)) {
          report(scope, 'native-intro', {settled: siteIntro.settled, target: siteIntro.target}, true);
        } else report(scope, 'other-seeked', {afterId: scope.seekAfter});
        scope.otherSeeking = false;
        scope.seekAfter = undefined;
        invalidate(scope);
        scope.previous = landed;
        scope.natural = false;
        scope.landing = {time: landed, pending: true};
        if (landed !== null && scope.inspection !== null && landed < scope.inspection) scope.inspection = null;
        if (landed !== null && landed === durationOf(media)) scope.terminal = true;
        if (!media.paused && !media.seeking && !media.ended) queue(scope, {previous: landed});
      }
    });
    for (const type of ['pointerdown', 'keydown']) on(type, () => {
      if (scope.pending) settleSeek(scope, false, 'user-input-during-seek');
      if (media.ended) invalidate(scope);
    }, acceptBufferNudge ? scope.binding.root : media, Boolean(acceptBufferNudge));
    on('ended', () => {
      const duration = durationOf(media), now = timeOf(media);
      const endWindow = Math.max(1, (media.playbackRate || 1) * 2);
      // A trusted ended is still required after a verified automatic tail skip.
      // Manual seeks, preview and a skip by itself never authorize navigation.
      const naturalEnd = scope.natural && !scope.terminal && duration - scope.lastMotion <= endWindow;
      if (!media.ended || blocked(scope) || media.seeking || duration === null || now === null || now < duration ||
          (!naturalEnd && !scope.completedOutro)) return;
      scope.terminal = false;
      scope.wasPaused = true;
      scope.natural = false;
      invalidate(scope);
      queue(scope, {ended: true});
    });
    on('durationchange', () => {
      const previousDuration = scope.duration;
      const duration = scope.duration = durationOf(media);
      scope.mediaRevision++;
      invalidate(scope);
      scope.natural = false;
      scope.previous = null;
      scope.timeStale = true;
      scope.undo = null;
      report(scope, 'duration-change', {previousDuration, duration});
      if (scope.pending && !sameSeekDuration(media, scope.pending) &&
          !(acceptBufferNudge && clampedIyfOutroEnd(media, scope.pending))) settleSeek(scope, false, 'duration-changed');
      else if (scope.action?.state === 'confirmed') scope.action = null;
    });
    for (const type of ['emptied', 'loadstart', 'abort', 'error']) {
      on(type, () => { retire(scope); publish(); });
    }
  }

  function retire(scope) {
    invalidate(scope);
    for (const remove of scope.listeners.splice(0)) remove();
    if (scope.pending) settleSeek(scope, false, 'media-binding-changed');
    scope.retired = true;
  }

  function bind(binding) {
    if (disposed || (binding && current?.binding === binding)) return snapshot();
    if (current) {
      retire(current);
      if (siteOwnsNext) previousEpisode = {identity: current.binding.context,
        events: current.playbackRecord.events.filter(event => ['seek-request', 'seek-media', 'seek-result', 'other-seeked'].includes(event.type)).slice(-6)};
    }
    current = null;
    if (binding?.media && getBinding?.() === binding) {
      const media = binding.media;
      const time = timeOf(media);
      const {seriesKey, episodeKey, line} = binding.context ?? binding;
      current = {
        binding, media, listeners: [], revision: 0, mediaRevision: 0, previous: time,
        sampledTime: time, duration: durationOf(media), source: binding.source || media.currentSrc || media,
        content: JSON.stringify([seriesKey, episodeKey, line]),
        playbackRecord: {firstTime: time, events: [], decisions: {}},
        wasPaused: media.paused, startup: enteredAtStartup(media, time), nativeIntro: Boolean(readNativeIntro),
        intervals: {}, skipped: {}, hold: {intro: null, outro: null}, landing: null, denied: false, inspection: null,
      };
      for (const kind of unknownRules(current) ?? []) current.playbackRecord.decisions[kind] = 'unconfirmed';
      listen(current);
      report(current, 'media-bound', {duration: durationOf(media), paused: media.paused, seeking: media.seeking});
      const prior = previousEpisode?.identity;
      const episode = binding.context?.episode;
      if (prior?.seriesKey === seriesKey && prior.episodeKey !== episodeKey && publicValue(prior.episode) && publicValue(episode)) {
        current.playbackRecord.previous = {episode: prior.episode, events: previousEpisode.events};
        report(current, 'episode-change', {from: prior.episode, to: episode});
      }
      previousEpisode = undefined;
    }
    return publish();
  }

  function refresh() {
    if (active(current)) {
      invalidate(current);
      if (current.pending?.intent === 'advance-after-end') current.pending.intent = undefined;
      current.startup = false;
      current.nativeIntro = false;
      current.denied = false;
      current.previous = current.timeStale ? null : timeOf(current.media);
      current.intervals = {};
      current.playbackRecord.rules = undefined;
      if (current.landing) current.landing.pending = false;
    }
    return publish();
  }

  async function observePausedRules(binding) {
    const scope = current;
    if (!matches(scope, binding) || blocked(scope) || isSaving?.()) return;
    const {media, revision} = scope;
    const paused = () => media.paused && !media.ended && !media.seeking;
    if (!paused()) return;
    const duration = durationOf(media);
    const rules = await readAuthorizedRules(scope, revision);
    if (rules && fenced(scope, revision) && paused() && duration === durationOf(media) && !blocked(scope) && !isSaving?.()) {
      return describeRules(rules, duration);
    }
  }

  async function manualSeek(binding, kind, {seconds, intent, requestId, mediaRevision, duration: expectedDuration, actionId} = {}) {
    const scope = current;
    if (!matches(scope, binding) || blocked(scope) || unknownRules(scope)?.size || scope.media.seeking) return snapshot();
    const {media} = scope;
    const undo = scope.undo;
    const sameMedia = () => scope.mediaRevision === mediaRevision && durationOf(media) === expectedDuration;
    if (!sameMedia() || (kind === 'undo' && (!undo || undo.id !== actionId))) return snapshot();
    const to = kind === 'undo' ? undo?.from : seconds;
    if (!Number.isFinite(to) || to < 0) return snapshot();
    scope.nativeIntro = false;
    invalidate(scope);
    const revision = scope.revision;
    scope.manual = true;
    try {
      const rules = await readRules(scope, revision);
      if (!rules || !fenced(scope, revision) || !sameMedia() || uncertainManualSeek || scope.pending || media.seeking ||
          navigation?.locked || navigation?.action.state === 'pending') return snapshot();
      const duration = durationOf(media), from = timeOf(media);
      let reason;
      if (duration === null || from === null) reason = 'duration-unavailable';
      else if (to > duration || !sharesSeekableSpan(media, from, to)) reason = 'position-not-seekable';
      if (reason) {
        scope.action = {id: requestId, kind, state: 'unavailable', ...(from !== null && {from}), to};
        scope.reason = reason;
        return publish();
      }
      if (from === to) {
        holdAt(scope, to);
        if (intent === 'outro') scope.inspection = to;
        if (intent === 'return') scope.inspection = null;
        scope.undo = null;
        scope.action = {id: requestId, kind, state: 'confirmed', from, to};
        scope.reason = undefined;
        return publish();
      }
      return await startSeek(scope, kind, from, to, duration, intent, requestId);
    } finally { scope.manual = false; }
  }

  return {
    bind, refresh, snapshot, observePausedRules,
    preview: (binding, options) => manualSeek(binding, 'preview', options),
    undo: (binding, options) => manualSeek(binding, 'undo', options),
    dispose() {
      disposed = true;
      if (current) retire(current);
      current = null;
    },
  };
}
