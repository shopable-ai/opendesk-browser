import {createPageUI} from '@opendesk/ui';
import {applyRuleChanges, canInheritDefaults, cleanRules, PLAYLIST_SCOPE, readScope, resolveRules, ruleSource, RULES_KEY, saveScope, sharedRuleKind, updateScope, validateRuleBatch, validateRuleChange} from '../rules.js';
import {createPlaybackDiagnostics} from './diagnostics.js';
import {createIyfIntroTracker, createIyfTimingCompatibility, createIyfReader, identifyIyfPlayer, isIyfBufferNudge, isIyfOrdinaryPlaylist, isIyfSite, iyfMediaSelector, nextIyfEpisode} from './iyf-player.js';
import {identifyLocalPlayer, isLocalPage, nextLocalEpisode} from './local-player.js';
import {identifyWebPlayer, webDestination} from './web-player.js';
import {nextWebEpisode} from './web-next.js';
import {createNextReceipt, randomId} from './next-receipt.js';
import {createPlayer} from './player.js';
import {ensureWorkTitle} from '../work-index.js';

const sameBinding = (a, b) => a && b.state === 'ready' && a.media === b.media && a.root === b.root &&
  a.source === b.source && a.href === b.href && a.context.seriesKey === b.context.seriesKey &&
  a.context.episodeKey === b.context.episodeKey && a.context.line === b.context.line &&
  a.context.title === b.context.title && a.context.episode === b.context.episode;

export default function main({assets} = {}) {
  if (window.top !== window) return {state: 'skipped'};
  // A document can enter the iYF player via client-side navigation. Never
  // bypass its episode and ad checks while its playlist is still loading.
  const iyf = isIyfSite(location.href);
  const identify = previous => isLocalPage(location.href) ? identifyLocalPlayer(document, location.href)
    : identifyWebPlayer(document, location.href, previous);
  const bridge = globalThis.OpenDeskAppPage;
  if (!bridge) {
    // Local Page Run has no access to the installed app's rule store.
    const result = iyf ? identifyIyfPlayer(document, location.href) : identify();
    const mode = 'local-playback-check';
    if (result.state !== 'ready') return {...result, mode};
    const {title, episode} = result.context;
    const {currentTime, duration, paused, muted, volume} = result.media;
    return {state: 'ready', mode, title, episode, currentTime, duration, paused, muted, volume};
  }
  const diagnostic = createPlaybackDiagnostics(window);
  diagnostic?.(null, 'module-start', {site: iyf ? 'iyf' : isLocalPage(location.href) ? 'fixture' : 'web'});
  const owner = createPageUI({id: 'app.video-auto-skip', assets, baseStyles: false});
  owner.host.hidden = true;
  owner.host.style.setProperty('display', 'none', 'important');

  let closed = false, binding = null, draftTarget = null, stopRequests, cancelNavigation, writingRules = false;
  let stopArrival, lastNotifiedSkip;
  const observedTitles = new Set();
  const nextReceipt = createNextReceipt({storage: bridge.storage, navigation: window.navigation,
    arrivalType: performance.getEntriesByType('navigation')[0]?.type});
  const loading = new WeakSet();
  const iyfIntro = iyf && createIyfIntroTracker(document);
  const readIyf = iyf && createIyfReader(document, iyfIntro.read);
  const readTimingCompatibility = iyf && createIyfTimingCompatibility(performance, crypto.subtle);
  const ruleContext = async (own, checkGroups = true) => {
    if (!iyf) return own.context;
    const groups = checkGroups ? await readTimingCompatibility(own) : {};
    return {...own.context, ...groups, iyfPlaylist: isIyfOrdinaryPlaylist(own)};
  };
  const hasGroupedRules = (data, own) => {
    const work = data.series[own.context.seriesKey];
    return work?.intros || work?.outros;
  };
  const readPlayer = () => iyf ? readIyf(location.href) : identify(binding);
  const isCurrent = own => !closed && own && !loading.has(own.media) && sameBinding(own, readPlayer());
  const selectNext = own => {
    if (iyf) return nextIyfEpisode(own);
    if (own.site !== 'web') return nextLocalEpisode(own);
    const result = nextWebEpisode(own);
    if (!result.target) return result;
    const {href} = result.target;
    if (isLocalPage(href)) return {reason: 'next-not-confirmed'};
    return {target: {...result.target, ...webDestination(href)}};
  };
  const player = createPlayer({
    getBinding: () => isCurrent(binding) ? binding : null,
    isSaving: () => writingRules,
    siteOwnsNext: iyf,
    acceptBufferNudge: iyf ? isIyfBufferNudge : undefined,
    readNativeIntro: iyf ? iyfIntro.read : undefined,
    // The iYF HLS player can buffer past five seconds after an automatic seek.
    automaticSeekTimeoutMs: iyf ? 10000 : undefined,
    onDiagnostic: diagnostic,
    onStatus({state, action}) {
      if (state !== 'ready' || action?.state !== 'confirmed' ||
          (action.kind !== 'intro' && action.kind !== 'outro') || action.id === lastNotifiedSkip) return;
      lastNotifiedSkip = action.id;
      let receipt;
      try {
        receipt = owner.toast({message: '连播助手：已跳过' + (action.kind === 'intro' ? '片头' : '片尾'), variant: 'success'});
      } finally {
        diagnostic?.(binding, 'toast', {kind: action.kind, id: action.id, shown: receipt?.shown === true});
      }
    },
    async authorize(own) {
      if (writingRules || !isCurrent(own)) {
        diagnostic?.(own, 'rules', {state: writingRules ? 'save-pending' : 'binding-changed'}, {dedupe: true});
        return null;
      }
      // The app bridge checks the live installation, permission and precise document on each read.
      let saved;
      try { saved = await bridge.storage.get({key: RULES_KEY}); }
      catch (error) {
        diagnostic?.(own, 'rules', {state: 'storage-read-failed'}, {dedupe: true});
        throw error;
      }
      if (writingRules || binding !== own || !isCurrent(own)) return null;
      let data;
      try { data = cleanRules(saved.value); }
      catch (error) {
        diagnostic?.(own, 'rules', {state: 'invalid-stored-rules'}, {dedupe: true});
        throw error;
      }
      const grouped = hasGroupedRules(data, own);
      const playlist = readScope(data, own.context, PLAYLIST_SCOPE);
      const context = grouped || Object.keys(playlist).length ? await ruleContext(own, Boolean(grouped)) : own.context;
      if (writingRules || binding !== own || !isCurrent(own)) return null;
      const rules = resolveRules(data, context);
      const defaults = readScope(data, own.context, 'series');
      const inheritance = canInheritDefaults(own.context);
      const resolved = kind => {
        const source = ruleSource(data, context, kind);
        const reason = source !== 'none' ? undefined : Object.hasOwn(playlist, kind) ? 'playlist-membership-unconfirmed'
          : !inheritance && Object.hasOwn(defaults, kind) ? 'unverified-series-default' : 'no-saved-rule';
        return {source, reason, rule: rules[kind]};
      };
      const intro = resolved('intro'), outro = resolved('outro');
      diagnostic?.(own, 'rules', {state: 'read', policy: inheritance ? 'series-defaults' : context.iyfPlaylist ? 'playlist' : context.introGroup ? 'intro-group' : context.outroGroup ? 'outro-group' : 'episode-only', intro, outro}, {dedupe: true});
      return {...rules, introSource: intro.source, outroSource: outro.source};
    },
    selectNext,
    async navigate(own, target, canDispatch) {
      if (iyf) return 'failed'; // This site still owns its native episode transition.
      let token;
      try { token = await nextReceipt.prepare(target); }
      catch { return 'failed'; } // No navigation was dispatched.
      if (!token || !await canDispatch()) return 'failed';
      const selected = isCurrent(own) && selectNext(own).target;
      if (!selected || selected.link !== target.link || selected.href !== target.href || selected.episodeKey !== target.episodeKey ||
          selected.seriesKey !== target.seriesKey || selected.line !== target.line) return 'failed';
      return new Promise(resolve => {
        const finish = (result = 'unknown') => {
          clearTimeout(timer);
          cancelNavigation = undefined;
          resolve(result);
        };
        const timer = setTimeout(finish, 7000);
        cancelNavigation = finish;
        try { if (!nextReceipt.dispatch(target.href, token)) finish('failed'); } catch { finish(); }
      });
    },
  });

  function observeArrival(own) {
    const media = own.media;
    let previous = null;
    const stillCurrent = () => binding === own && isCurrent(own);
    const reset = () => { previous = null; };
    const onTime = event => {
      if (!event.isTrusted || !stillCurrent() || media.paused || media.seeking || media.readyState < 2) { reset(); return; }
      const time = media.currentTime;
      if (!Number.isFinite(time)) { reset(); return; }
      if (previous === null || time < previous) { previous = time; return; }
      if (time - previous >= 0.15) {
        nextReceipt.confirmPlaying();
        stopArrival?.();
      }
    };
    const stop = () => {
      for (const type of ['seeking', 'pause']) media.removeEventListener(type, reset);
      media.removeEventListener('timeupdate', onTime);
      if (stopArrival === stop) stopArrival = undefined;
    };
    stopArrival = stop;
    const destination = own.site === 'web' ? webDestination(own.href) : own.context;
    void nextReceipt.arrive(destination, stillCurrent).then(arrived => {
      if (!arrived || !stillCurrent()) { stop(); return; }
      for (const type of ['seeking', 'pause']) media.addEventListener(type, reset);
      media.addEventListener('timeupdate', onTime);
    }, stop);
  }

  async function saveRules(own, {scope, rules, ifMatch, introGroup, outroGroup, changes}) {
    const batch = changes !== undefined;
    const kind = sharedRuleKind(scope);
    if (writingRules || typeof ifMatch !== 'string' ||
        (!batch && !kind && !['series', 'episode'].includes(scope))) return {state: 'rejected'};
    if (batch && (!Array.isArray(changes) || !changes.length)) return {state: 'invalid'};
    writingRules = true;
    player.refresh(); // A save cannot authorize events queued under the previous rules.
    try {
      const before = await bridge.storage.get({key: RULES_KEY, withEtag: true});
      if (binding !== own || !isCurrent(own)) return {state: 'binding-changed'};
      if (before.etag !== ifMatch) return {state: 'conflict'};
      const saved = cleanRules(before.value);
      const grouped = batch ? changes.some(change => sharedRuleKind(change?.scope)) : kind;
      const checkGroups = Boolean(grouped || hasGroupedRules(saved, own));
      const playlist = batch && changes.some(change => change?.scope === PLAYLIST_SCOPE);
      const context = checkGroups || playlist || Object.keys(readScope(saved, own.context, PLAYLIST_SCOPE)).length
        ? await ruleContext(own, checkGroups) : own.context;
      if (binding !== own || !isCurrent(own)) return {state: 'binding-changed'};
      if (!batch) {
        const group = kind && context[kind + 'Group'];
        if (kind ? !group || (kind === 'intro' ? introGroup : outroGroup) !== group
          : scope !== saveScope(saved, context)) return {state: 'rejected'};
      }
      let next;
      try { next = batch ? applyRuleChanges(saved, context, changes) : updateScope(saved, context, scope, rules); }
      catch (error) { return {state: error?.code === 'E_RULE_SCOPE' ? 'rejected' : 'invalid'}; }
      const duration = own.media.duration;
      const problem = batch ? validateRuleBatch(saved, next, context, changes, duration)
        : validateRuleChange(saved, next, context, scope, duration);
      if (problem) return {state: 'invalid'};
      const receipt = await bridge.storage.set({key: RULES_KEY, value: next, ifMatch});
      if (receipt?.saved !== true || own.site === 'web') return receipt;
      // Title metadata is non-authoritative: its failure cannot roll back or
      // alter the committed rules. Read back is handled inside ensureWorkTitle.
      const indexed = await ensureWorkTitle(bridge.storage, own.context);
      return {...receipt, workIndex: indexed.state};
    } catch (error) {
      if (error?.code === 'E_STORAGE_CONFLICT') return {state: 'conflict'};
      if (['E_HOST_STORAGE_QUOTA', 'E_TOOL_DATA_LIMIT', 'E_TOOL_LIMIT'].includes(error?.code)) return {state: 'quota'};
      return {state: 'unknown'};
    } finally {
      writingRules = false;
      player.refresh();
    }
  }

  function sync() {
    if (closed) return {state: 'unavailable', reason: '网页模块已停止。'};
    if (iyf) iyfIntro.observe(location.href);
    const observed = readPlayer();
    const ready = observed.state === 'ready' && !loading.has(observed.media);
    diagnostic?.(null, 'binding', {state: ready ? 'ready' : observed.state === 'ready' ? 'loading' : observed.state,
      ...(!ready && observed.reason && {reason: observed.reason})}, {dedupe: true});
    if (ready && sameBinding(binding, observed)) {
      if (observed.wasPlaying) binding.wasPlaying = true;
    } else {
      // Discard the old action binding immediately. Restore draft ownership only
      // if this document can identify the exact same player, source and episode.
      if (ready && !sameBinding(draftTarget, observed)) draftTarget = {...observed, id: randomId()};
      const next = ready ? {...observed, id: randomId()} : null;
      if (next !== binding) {
        stopArrival?.();
        nextReceipt.clear();
        binding = next;
        player.bind(next);
        if (next && !iyf) observeArrival(next);
        if (next && next.site !== 'web' && typeof next.context.title === 'string') {
          const titleKey = JSON.stringify([next.context.seriesKey, next.context.title]);
          if (!observedTitles.has(titleKey)) {
            observedTitles.add(titleKey);
            // Re-identified legacy works may be backfilled only when rules
            // already exist. Failure must never alter playback authorization.
            void ensureWorkTitle(bridge.storage, next.context).catch(() => {});
          }
        }
      }
    }
    const snapshot = player.snapshot();
    const arrival = nextReceipt.snapshot();
    if (arrival) snapshot.nextArrival = arrival;
    return ready ? snapshot : {...snapshot, state: observed.state === 'ready' ? 'unavailable' : observed.state,
      reason: observed.reason ?? '正片正在换源。'};
  }

  async function withViewport(snapshot) {
    if (snapshot.state !== 'ready' || !binding) return snapshot;
    // Viewport position is only a sidebar hint. Playback and authorization
    // still use the exact media binding even when the user scrolls away.
    const own = binding;
    const duration = own.media.duration;
    const context = await ruleContext(own);
    const pausedRules = await player.observePausedRules(own);
    const latest = player.snapshot();
    if (binding !== own || !isCurrent(own) || latest.state !== 'ready' || latest.binding !== own.id) return sync();
    if (!Object.is(duration, own.media.duration)) return {...sync(), draftTarget: draftTarget.id};
    const rect = own.media.getBoundingClientRect();
    const offscreen = rect.width > 0 && rect.height > 0 &&
      (rect.bottom <= 0 || rect.right <= 0 || rect.top >= window.innerHeight || rect.left >= window.innerWidth);
    if (pausedRules) latest.playbackRecord.rules = pausedRules;
    return {...snapshot, ...latest, context, offscreen, draftTarget: draftTarget.id};
  }

  function mediaLifecycle(event) {
    const media = event.target;
    if (!event.isTrusted || !(media instanceof HTMLVideoElement) ||
        (iyf && !media.matches(iyfMediaSelector) && media !== binding?.media)) return;
    if (event.type === 'loadedmetadata') loading.delete(media);
    else if (['emptied', 'loadstart', 'abort', 'error'].includes(event.type)) {
      loading.add(media);
      if (iyf) {
        readTimingCompatibility.invalidate(media);
        iyfIntro.mediaEvent(event.type, media, location.href);
        readIyf.invalidate(media);
      }
    }
    sync();
  }

  const observer = new MutationObserver(records => {
    if (iyf || isLocalPage(location.href)) return sync();
    // Most matching pages have no player. Ignore page-wide style churn and
    // unrelated DOM edits, including frequent progress-bar updates.
    if (!binding && !document.getElementsByTagName('video').length) return;
    const includesVideo = node => node.nodeType === 1 && (node.localName === 'video' || node.querySelector('video'));
    if (records.some(record => record.type === 'attributes' ? includesVideo(record.target) :
      Array.from(record.addedNodes).some(includesVideo) || Array.from(record.removedNodes).some(includesVideo))) sync();
  });
  const mediaEvents = ['emptied', 'loadstart', 'loadedmetadata', 'abort', 'error'];
  if (!iyf) mediaEvents.push('play', 'playing', 'pause', 'durationchange', 'resize');
  const pageEvents = ['popstate', 'hashchange'];
  const observeIyfMotion = event => {
    if (!event.isTrusted || loading.has(event.target)) return;
    if (event.target === binding?.media) readPlayer();
    else if (!binding && event.target.matches?.(iyfMediaSelector)) sync();
  };
  const observeIyfStartup = event => {
    if (event.isTrusted && event.target.matches?.(iyfMediaSelector)) {
      iyfIntro.mediaEvent(event.type, event.target, location.href);
    }
  };
  const observeIyfInput = event => { if (event.isTrusted) iyfIntro.userInput(event); };
  function dispose() {
    if (closed) return;
    closed = true;
    player.dispose();
    stopArrival?.();
    cancelNavigation?.();
    binding = null;
    draftTarget = null;
    stopRequests?.();
    observer.disconnect();
    for (const event of mediaEvents) document.removeEventListener(event, mediaLifecycle, true);
    for (const event of pageEvents) window.removeEventListener(event, sync);
    if (iyf) {
      document.removeEventListener('timeupdate', observeIyfMotion, true);
      for (const type of ['seeking', 'pause']) document.removeEventListener(type, observeIyfStartup, true);
      for (const type of ['pointerdown', 'keydown']) document.removeEventListener(type, observeIyfInput, true);
    }
    window.navigation?.removeEventListener('currententrychange', sync);
    window.removeEventListener('pagehide', dispose);
  }
  owner.onDispose(dispose);
  try {
    observer.observe(document.documentElement, {subtree: true, childList: true, attributes: true, characterData: iyf,
      attributeFilter: ['src', 'hidden', 'inert', 'aria-hidden', 'class', 'style', 'data-od-feature',
        'data-od-title', 'data-od-series', 'data-od-season', 'data-od-episode', 'data-od-order', 'data-od-line',
        ...(iyf ? ['href', 'title', 'id', 'target', 'download', 'aria-disabled'] :
          ['id', 'aria-label', 'data-ad', 'data-ad-slot', 'loop', 'autoplay', 'controls', 'muted'])]});
    for (const event of mediaEvents) document.addEventListener(event, mediaLifecycle, true);
    for (const event of pageEvents) window.addEventListener(event, sync);
    if (iyf) {
      document.addEventListener('timeupdate', observeIyfMotion, true);
      for (const type of ['seeking', 'pause']) document.addEventListener(type, observeIyfStartup, true);
      for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, observeIyfInput, true);
    }
    window.navigation?.addEventListener('currententrychange', sync);
    window.addEventListener('pagehide', dispose, {once: true});
    stopRequests = bridge.onRequest(({operation, payload}) => {
      const snapshot = sync();
      if (operation === 'video.snapshot') return withViewport(snapshot);
      const active = snapshot.state === 'ready' && snapshot.binding === payload?.binding;
      if (operation === 'video.save') return active ? saveRules(binding, payload) : {state: 'binding-changed'};
      if (operation === 'video.refresh') return withViewport(active ? player.refresh() : snapshot);
      if (operation === 'video.preview' || operation === 'video.undo') {
        if (!active || typeof payload.requestId !== 'string' || !/^[0-9a-f]{32}$/.test(payload.requestId)) return snapshot;
        const expected = {requestId: payload.requestId, mediaRevision: payload.mediaRevision, duration: payload.duration};
        if (operation === 'video.undo') return player.undo(payload.binding, {...expected, actionId: payload.actionId}).then(withViewport);
        const intent = ['outro', 'return'].includes(payload.intent) ? payload.intent : undefined;
        return player.preview(payload.binding, {...expected, seconds: payload.seconds, intent}).then(withViewport);
      }
      throw new Error('Unsupported video operation');
    });
    return {state: sync().state};
  } catch (error) {
    owner.destroy();
    throw error;
  }
}
