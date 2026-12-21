import {EMPTY, applyRuleChanges, canInheritDefaults, cleanRules, hasIyfPlaylist, inheritedRules, isEnabled, INTRO_GROUP_SCOPE, OUTRO_GROUP_SCOPE, PLAYLIST_SCOPE, resolveInterval, resolveRules, readScope, ruleSource, RULES_KEY, saveScope, sharedRuleKind, subtractTimes, validateRuleBatch} from './rules.js';
import {blankTiming, buildTimeEditor, changeEndpoint, clearTimeIntent, endpointsFor, formatTime as time, outroInterval, recommendedSpan, tailMatchStatus, timeIssue, VIEWPORT_STOPS} from './editor.js';
import {bindI18n, localizeIssue, t, translateStatic} from './i18n.js';

const KEYS = ['intro', 'outro', 'next'];
const isWeb = context => context?.seriesKey?.startsWith('web:');
const NAMES = {intro: 'introRule', outro: 'outroRule', next: 'nextRule'};
const present = Number.isFinite;
const configured = rule => rule?.kind === 'tail' ? rule.seconds !== undefined : rule?.end !== undefined ||
  (rule?.start !== undefined && rule.start !== 0);
const durationOf = snap => present(snap?.media?.duration) && snap.media.duration > 0 ? snap.media.duration : undefined;
const ready = snap => snap?.state === 'ready' && snap.binding != null &&
  typeof snap.context?.seriesKey === 'string' && Boolean(snap.context.seriesKey) &&
  typeof snap.context?.episodeKey === 'string' && Boolean(snap.context.episodeKey);
const bindingId = binding => typeof binding === 'object' ? binding?.id : binding;
const sameTarget = (a, b) => ready(a) && ready(b) && bindingId(a.binding) != null &&
  bindingId(a.binding) === bindingId(b.binding) && a.context.seriesKey === b.context.seriesKey &&
  a.context.episodeKey === b.context.episodeKey && a.context.line === b.context.line;
const sameDraftTarget = (a, b) => sameTarget(a, b) || ready(a) && ready(b) &&
  typeof a.draftTarget === 'string' && Boolean(a.draftTarget) && a.draftTarget === b.draftTarget &&
  a.context.seriesKey === b.context.seriesKey && a.context.episodeKey === b.context.episodeKey && a.context.line === b.context.line;
const sameMedia = (a, b) => sameTarget(a, b) && a.media?.revision === b.media?.revision && durationOf(a) === durationOf(b);
const sameTiming = (a, b) => a === b || Boolean(a && b && a.kind === b.kind &&
  a.start === b.start && a.end === b.end && a.seconds === b.seconds);
const sameRule = (a, b) => sameTiming(a, b) && a?.enabled === b?.enabled;
const code = error => typeof error?.code === 'string' ? error.code : '';
const safeText = value => typeof value === 'string' ? value.replace(/(?:[a-z]+:\/\/|(?:data|blob):|\/\/)[^\s]+/gi, '').trim().slice(0, 120) : '';

export function mountVideoSidebar(tool) {
  const {root} = tool;
  const find = id => root.querySelector('#vas-' + id);
  const page = (operation, payload = {}) => tool.request('page.request', {operation, payload});
  const el = (tag, className, content) => {
    const node = root.ownerDocument.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  };
  const button = caption => {
    const node = el('button', '', caption);
    node.type = 'button';
    return node;
  };
  let snapshot, lastLinked, storage, busy = false, disposed = false, generation = 0, readVersion = 0;
  let destinations = {}, baseline = {}, draft = {}, storageError = false, viewport, wasSaved = false;
  const drafts = new Map();
  let retainedFocus;
  const scopeFor = key => destinations[key] ?? 'episode';
  const nameFor = key => t(key === 'next' ? NAMES.next : key === 'intro' ? 'introName' : 'outroName');
  const draftKey = snap => ready(snap) ? JSON.stringify([snap.context.seriesKey, snap.context.episodeKey, snap.context.line]) : '';
  const changedField = key => !sameRule(draft[key], baseline[key]);
  let conflict = false, pendingWrite, uncertainAction, queuedRead = false, autoRead = true, reading = false;
  let returnPoint, seekInProgress, publishedState, draftOwner;
  const editors = {};
  const dirty = () => KEYS.some(changedField);
  const editingAllowed = () => !busy && !conflict && !pendingWrite && ready(snapshot) && Boolean(storage);
  const canSeek = () => ready(snapshot) && !uncertainAction && Boolean(durationOf(snapshot)) &&
    !['pending', 'unknown'].includes(snapshot?.action?.state);
  let feedbackView = {message: () => '', error: false};
  const paintFeedback = (focus = false) => {
    const node = find('feedback');
    const message = feedbackView.message();
    if (node.textContent !== message) node.textContent = message;
    node.dataset.tone = feedbackView.error ? 'error' : 'info';
    node.hidden = !message;
    if (message && focus) node.focus();
  };
  const feedback = (message, error = false, focus = false) => {
    feedbackView = {message: typeof message === 'function' ? message : () => String(message ?? ''), error};
    paintFeedback(focus);
  };
  let unbindLocale = () => {};

  async function readStorage() {
    const result = await tool.request('storage.get', {key: RULES_KEY, withEtag: true});
    if (typeof result?.etag !== 'string') throw new Error('Missing storage version');
    return {data: cleanRules(result.value ?? EMPTY), etag: result.etag};
  }

  const lastSecond = (snap = snapshot) => Math.floor(durationOf(snap) ?? 0);
  const legacyDefault = key => storage && lastLinked ? readScope(storage.data, lastLinked.context, 'series')[key] : undefined;
  const storedDefault = key => storage && lastLinked ? inheritedRules(storage.data, lastLinked.context)[key] : undefined;
  // For R10's explicit "match original outro length" action, keep an old iYF
  // default as a *reference*, never as an automatically enabled rule.
  const archivedOutro = () => ready(snapshot) &&
    !isWeb(snapshot.context) && !canInheritDefaults(snapshot.context) && !Object.hasOwn(draft, 'outro') && storedDefault('outro') === undefined
    ? legacyDefault('outro') : undefined;
  const selected = key => scopeFor(key) === 'episode' && !Object.hasOwn(draft, key) ? storedDefault(key) : draft[key];
  const original = key => scopeFor(key) === 'episode' && !Object.hasOwn(baseline, key) ? storedDefault(key) : baseline[key];
  const timing = key => selected(key) ?? blankTiming(key);
  const unusableSavedOutro = () => {
    if (archivedOutro()?.kind === 'fixed') return true;
    const rule = selected('outro'), d = durationOf(lastLinked);
    return Boolean(d && rule && (sameTiming(rule, original('outro')) ||
      scopeFor('outro') === 'episode' && !Object.hasOwn(draft, 'outro')) && !outroInterval(rule, d));
  };
  const editorTiming = key => key === 'outro' && unusableSavedOutro() ? blankTiming(key) : timing(key);
  const reusableOutro = () => {
    const rule = archivedOutro() ?? selected('outro');
    if (!ready(snapshot) || rule?.kind !== 'fixed' || !unusableSavedOutro()) return;
    const tail = {kind: 'tail', seconds: subtractTimes(rule.end, rule.start), ...(rule.enabled === false ? {enabled: false} : {})};
    if (!timeIssue(tail, durationOf(snapshot))) return tail;
  };
  // The switch defaults on independently of the saved interval required for playback.
  const timingOn = rule => rule === undefined || isEnabled(rule);
  const iyfNext = () => snapshot?.context?.seriesKey?.startsWith('iyf:');
  const groupLabel = (context, kind) => safeText(context?.[kind + 'Episodes']).split(' / ')
    .filter(episode => /^[0-9]{1,6}$/.test(episode)).map(episode => t('episodeLabel', {episode})).join(' / ');
  const defaultScope = (key, data, context) => {
    if (Object.hasOwn(readScope(data, context, 'episode'), key)) return 'episode';
    if (key !== 'next') {
      const source = ruleSource(data, context, key);
      if (source === PLAYLIST_SCOPE || sharedRuleKind(source)) return source;
      if (hasIyfPlaylist(context)) return PLAYLIST_SCOPE;
      if (context[key + 'Group']) return key === 'intro' ? INTRO_GROUP_SCOPE : OUTRO_GROUP_SCOPE;
    }
    return context.seriesKey.startsWith('local:') && context.season ? 'series' : saveScope(data, context);
  };
  function chooseScope(key, next) {
    const changed = changedField(key), rule = draft[key];
    destinations[key] = next;
    const existing = readScope(storage.data, snapshot.context, next);
    if (Object.hasOwn(existing, key)) baseline[key] = existing[key];
    else delete baseline[key];
    if (changed ? rule !== undefined : Object.hasOwn(baseline, key)) draft[key] = changed ? rule : baseline[key];
    else delete draft[key];
  }
  function createScopeEvidence(kind) {
    const evidence = el('details', 'vas-note vas-scope-evidence');
    evidence.id = 'vas-' + kind + '-scope-evidence';
    const evidenceLabel = el('summary');
    const evidenceEpisodes = el('p');
    evidence.append(evidenceLabel, evidenceEpisodes);
    return {evidence, evidenceLabel, evidenceEpisodes};
  }
  const scopeEvidence = {intro: createScopeEvidence('intro'), outro: createScopeEvidence('outro')};

  const rows = Object.fromEntries(KEYS.map(key => {
    const row = el('section', 'vas-row');
    row.dataset.rule = key;
    const head = el('div', 'vas-row-head');
    const toggle = el('input');
    toggle.type = 'checkbox';
    toggle.id = 'vas-rule-' + key;
    const title = el('label', 'vas-rule-title', key === 'next' ? t(NAMES[key]) : t(key === 'intro' ? 'introName' : 'outroName'));
    title.id = 'vas-rule-title-' + key;
    title.htmlFor = toggle.id;
    toggle.setAttribute('role', 'switch');
    const summary = el('p', 'vas-note');
    summary.id = 'vas-summary-' + key;
    toggle.setAttribute('aria-describedby', key === 'outro' ? summary.id + ' vas-tail-match' : summary.id);
    const restore = button();
    restore.id = 'vas-restore-' + key;
    find('episode-actions').append(restore);
    head.append(title);
    const autoLabel = key === 'next' ? null : el('label', 'vas-toggle-label');
    if (autoLabel) {
      autoLabel.id = 'vas-toggle-label-' + key;
      autoLabel.htmlFor = toggle.id;
      head.append(autoLabel);
    }
    toggle.setAttribute('aria-labelledby', autoLabel ? title.id + ' ' + autoLabel.id : title.id);
    head.append(toggle);
    row.append(head, summary);
    if (key !== 'next') editors[key] = buildTimeEditor({row, el, button, key,
      template: find('time-track'), calibrationHost: find('calibrations'), canEdit: () => editingAllowed(key) && lastSecond() > 0,
      onEdit: (part, value) => setTime(key, part, value),
      onClear: part => clearTime(key, part),
      onMatch: () => {
        if (!editingAllowed(key)) return;
        const rule = reusableOutro();
        if (!rule) return;
        if (archivedOutro()) chooseScope(key, 'episode');
        draft.outro = rule;
        render();
      },
      onMark: part => void mark(key, part), onPreview: () => void previewRule(key)});
    if (scopeEvidence[key]) row.append(scopeEvidence[key].evidence);
    toggle.addEventListener('change', () => {
      if (!editingAllowed(key) || key === 'next' && iyfNext()) return;
      if (key === 'next') draft.next = toggle.checked;
      else {
        const {enabled, ...rule} = timing(key);
        if (!toggle.checked && !configured(rule) &&
          (scopeFor(key) === PLAYLIST_SCOPE || sharedRuleKind(scopeFor(key)))) chooseScope(key, 'episode');
        if (configured(rule)) draft[key] = toggle.checked ? rule : {...rule, enabled: false};
        else if (toggle.checked && (scopeFor(key) !== 'episode' || timingOn(storedDefault(key)))) delete draft[key];
        else if (!sharedRuleKind(scopeFor(key))) draft[key] = toggle.checked ? rule : null;
      }
      render();
    });
    restore.addEventListener('click', () => {
      if (!editingAllowed() || scopeFor(key) !== 'episode' || !Object.hasOwn(baseline, key) || key === 'next' && iyfNext()) return;
      delete draft[key];
      resetEditor(key);
      render();
      toggle.focus();
    });
    find('rules').append(row);
    return [key, {toggle, summary, restore, title, autoLabel}];
  }));

  function resetEditor(key) {
    if (!editors[key]) return;
    editors[key].reset();
  }

  // Only inputs and explicit position markers call this. Neither changes the player or storage.
  function setTime(key, part, value) {
    const d = lastSecond(), old = editorTiming(key);
    if (!d) return;
    if (part === 'duration' && old.kind === 'fixed') {
      value = value === undefined ? undefined : subtractTimes(old.end, value);
      part = 'start';
    }
    const previous = part === 'duration' ? old.seconds : endpointsFor(old, d)[part];
    const wantEndBinding = key === 'outro' && part === 'end' && (value === d || value === undefined);
    if (value === previous && !(wantEndBinding && old.kind !== 'tail')) {
      render();
      return;
    }
    const rule = part === 'duration' ? {kind: 'tail', seconds: value} : changeEndpoint(key, old, part, value, durationOf(snapshot));
    const on = timingOn(selected(key));
    if (key === 'outro') {
      if (rule.kind === 'fixed' && [OUTRO_GROUP_SCOPE, PLAYLIST_SCOPE].includes(scopeFor(key))) chooseScope(key, 'episode');
      else if (old.kind === 'fixed' && rule.kind === 'tail' && scopeFor(key) === 'episode') {
        chooseScope(key, defaultScope(key, storage.data, snapshot.context));
      }
    }
    const blank = !configured(rule) && (rule.kind === 'tail' || key === 'intro' && rule.start === 0);
    if (blank && !configured(original(key))) {
      const inherited = scopeFor(key) === 'episode' ? storedDefault(key) : undefined;
      if (timingOn(inherited) === on) delete draft[key];
      else draft[key] = on ? rule : null;
    } else draft[key] = on ? rule : {...rule, enabled: false};
    render();
  }

  function clearTime(key, part) {
    if (!editingAllowed(key) || !lastSecond()) return;
    const intent = clearTimeIntent(key, part);
    if (intent.kind === 'endpoint') {
      setTime(key, part, intent.value);
      return;
    }
    if (scopeFor(key) === 'series' && !changedField(key)) {
      chooseScope(key, 'episode');
      if (key === 'outro') { render(); return; }
    }
    if (!sharedRuleKind(scopeFor(key)) && (!timingOn(selected(key)) || scopeFor(key) === 'episode' &&
        (key === 'intro' || lastLinked.context.outroGroup || hasIyfPlaylist(lastLinked.context)) && storedDefault(key) !== undefined)) draft[key] = null;
    else delete draft[key];
    render();
  }

  function editorIssue(key, snap = snapshot) {
    const rule = draft[key];
    if (!rule || sameRule(rule, baseline[key])) return '';
    // A previously saved interval can be turned off even after the source gets shorter.
    if (!isEnabled(rule) && sameRule({...rule, enabled: undefined}, {...original(key), enabled: undefined})) return '';
    return timeIssue(rule, durationOf(snap));
  }

  function changesFor(snap = snapshot) {
    return KEYS.filter(changedField).map(field => {
      const scope = scopeFor(field);
      const kind = sharedRuleKind(scope);
      return {field, scope, ...(kind ? {group: snap?.context?.[kind + 'Group']} : {}),
        ...(Object.hasOwn(draft, field) ? {op: 'set', rule: draft[field]} : {op: 'remove'})};
    });
  }

  function ruleCandidate(snap = snapshot, data = storage.data) {
    return applyRuleChanges(data, snap.context, changesFor());
  }

  function validate(snap = snapshot, data = storage?.data) {
    if (!data || !ready(snap)) return t('unknownMedia');
    const changes = changesFor();
    const fieldIssue = changes.filter(({field}) => field !== 'next').map(({field}) => editorIssue(field, snap)).find(Boolean);
    if (fieldIssue) return fieldIssue;
    let candidate;
    try { candidate = ruleCandidate(snap, data); }
    catch { return t('invalidTime'); }
    return validateRuleBatch(data, candidate, snap.context, changes, durationOf(snap));
  }

  function caption(rule, key) {
    if (rule === undefined) return t('summaryUnset');
    if (rule === null || rule === false) return t('summaryDisabled');
    if (key === 'next') return t(isWeb(snapshot?.context) ? 'webOn' : 'summaryNextOn');
    const disabled = rule.enabled === false ? t('summaryDisabled') + ' · ' : '';
    if (rule.kind === 'tail') {
      if (!present(rule.seconds)) return t('summaryTimeMissing');
      return disabled + t('summaryLastSeconds', {seconds: rule.seconds, interval: ''});
    }
    return disabled + (present(rule.start) && present(rule.end) ? time(rule.start) + '–' + time(rule.end) : t('summaryTimeMissing'));
  }

  const webReasons = {
    'web-no-video': 'webNoVideo', 'web-ambiguous': 'webAmbiguous',
    'web-loading': 'webLoading', 'web-not-vod': 'webNotVod',
  };
  const reasons = {
    'no-current-media': 'reasonNoMedia',
    'authorization-unavailable': 'reasonAuth',
    'duration-unavailable': 'videoDurationUnknown',
    'navigation-unconfirmed': 'reasonNavigation',
    'next-site-handling': 'reasonSiteNext',
    'next-list-incomplete': 'reasonListIncomplete',
    'next-list-end': 'reasonListEnd',
    'next-list-gap': 'reasonListGap',
    'next-line-unavailable': 'reasonLine',
    'next-not-confirmed': 'reasonNextUnconfirmed',
    'position-not-seekable': 'reasonNotSeekable',
    'seek-unconfirmed': 'reasonSeekUnconfirmed',
    'duration-changed': 'reasonDurationChanged',
    '无法唯一确认 iYF 的作品、选集和播放器。': 'reasonNoMedia',
    'iYF 的网页、选集和播放器剧集尚未一致。': 'reasonNoMedia',
    'iYF 正片正在加载，或播放器当前无法唯一确认。': 'reasonNoMedia',
    'iYF 正在切换播放内容，等待剧集身份确认。': 'statusLoading',
    '无法唯一确认当前作品与剧集。': 'reasonNoMedia',
    '页面和播放器的剧集或线路标识不一致。': 'reasonNoMedia',
    '无法唯一确认当前正片播放器。': 'reasonNoMedia',
    '正片正在加载。': 'statusLoading',
    '正片正在换源。': 'statusLoading',
    '网页模块已停止。': 'statusDisconnected',
  };
  function actionText(snap) {
    const a = snap?.action;
    const reason = reasons[snap?.reason];
    if (reason && a?.state !== 'unknown') return t(reason);
    if (!a) return '';
    if (a.state === 'pending') return t(a.kind === 'next' ? 'actionNextPending' : 'actionSeekPending');
    if (a.state === 'unknown') return t(a.kind === 'next' ? 'reasonNavigation' : 'actionSeekUnknown');
    if (a.kind === 'next') {
      if (a.state === 'started' || a.state === 'playing') return t('actionNextPlaying');
      if (a.state === 'arrived') return t('actionNextArrived');
      if (a.state === 'failed' || a.state === 'unavailable' || a.state === 'blocked') return t('actionNextBlocked');
    }
    if (a.state === 'unavailable') return t('actionSeekUnavailable');
    if (a.state !== 'confirmed' || !present(a.to)) return '';
    if (a.kind === 'preview') return t('actionPreviewed', {time: time(a.to)});
    if (a.kind === 'undo') return t('actionReturned', {time: time(a.to)});
    if (a.kind === 'intro' || a.kind === 'outro')
      return t('actionSkipped', {rule: t(NAMES[a.kind]), from: time(a.from), to: time(a.to)});
    return '';
  }

  function pageStatus() {
    if (ready(snapshot)) return t(snapshot.offscreen ? 'statusOffscreen' : 'statusConnected');
    if (!snapshot) return t('recordIdentifying');
    if (snapshot.state === 'unavailable' && Object.hasOwn(webReasons, snapshot.reason)) return t(webReasons[snapshot.reason]);
    switch (snapshot.state) {
      case 'unsupported': return t('statusUnsupported');
      case 'connecting': return t('recordIdentifying');
      case 'starting': return t('statusStarting');
      case 'reload-required': return t('statusReload');
      case 'activation-required': return t('statusActivation');
      case 'permission': return t('statusPermission');
      case 'disconnected': return t('statusDisconnected');
      default: return [t('recordIdentifying'), Object.hasOwn(reasons, snapshot.reason) ? t(reasons[snapshot.reason]) : safeText(snapshot.reason)].filter(Boolean).join(' ');
    }
  }

  const recordRules = Object.fromEntries(['intro', 'outro'].map(key => {
    const title = el('dt');
    const values = el('dd');
    const reason = el('dd', 'vas-note');
    const row = el('div');
    row.append(title, values, reason);
    return [key, {row, title, values, reason}];
  }));
  const recordDefinition = el('dl');
  recordDefinition.append(...Object.values(recordRules).map(rule => rule.row));
  find('record-rules').append(recordDefinition);
  let recordText = '', recordRows = '', recordTarget;
  const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
  const recordClock = seconds => present(seconds) ? time(seconds) + '.' + Math.floor((seconds % 1) * 10) : '';
  const decisions = {
    'rules-unavailable': 'recordPageReadFailed', 'duration-unavailable': 'recordDuration',
    'no-active-rule': 'recordNoRule', disabled: 'summaryDisabled', 'invalid-interval': 'recordOutside',
    'waiting-for-native-intro': 'recordNativeWaiting',
    'position-not-seekable': 'reasonNotSeekable', 'target-not-seekable': 'reasonNotSeekable',
    'conflicting-intervals': 'validationOverlap', 'held-for-review': 'recordManual',
    'before-start': 'recordBeforeStart', 'waiting-for-entry': 'recordWaitingEntry',
    'past-end': 'recordPastEnd', 'already-skipped': 'recordAlreadySkipped',
    'position-unavailable': 'recordPositionUnavailable', 'unconfirmed': 'recordUnknownShort',
  };
  const labelDecision = (reason, start) => {
    if (reason === 'no-active-rule' && isWeb(snapshot?.context)) return t('videoNoRule');
    return decisions[reason] ? t(decisions[reason], {time: recordClock(start)}) : '';
  };

  function publishedRule(key, context, active) {
    if (!storage || !ready(snapshot)) return {};
    const own = readScope(storage.data, context, 'episode');
    if (Object.hasOwn(own, key)) return {rule: own[key], scope: 'episode'};
    if (Object.hasOwn(active, key)) return {rule: active[key], scope: ruleSource(storage.data, context, key)};
    if (isWeb(context) || canInheritDefaults(context)) return {};
    if (Object.hasOwn(readScope(storage.data, context, PLAYLIST_SCOPE), key)) return {playlistUnconfirmed: true};
    const work = storage.data.series[context.seriesKey];
    const hasShared = Object.keys(work?.[key + 's'] ?? {}).length > 0;
    if (hasShared && context[key + 'Group']) return {otherEdition: true};
    return hasShared || Object.hasOwn(work?.defaults ?? {}, key) ? {unverified: true} : {};
  }

  function workTimingText(key, context) {
    if (isWeb(context)) return '';
    const inherited = inheritedRules(storage.data, context);
    const archived = canInheritDefaults(context) ? undefined : legacyDefault(key);
    const playlist = readScope(storage.data, context, PLAYLIST_SCOPE);
    const playlistText = Object.hasOwn(playlist, key) && t('recordPlaylistSaved', {value: caption(playlist[key], key)});
    const shared = Object.values(storage.data.series[context.seriesKey]?.[key + 's'] ?? {});
    const matchedGroup = canInheritDefaults(context) ? Object.hasOwn(inherited, key) :
      Object.hasOwn(readScope(storage.data, context, key + '-group'), key);
    const work = matchedGroup ? t('recordWorkMatched', {value: caption(inherited[key], key)})
      : shared.length === 1 ? t('recordWorkSaved', {value: caption(shared[0], key)})
      : shared.length > 1 ? t('recordWorkSavedCount', {count: shared.length})
      : archived === undefined && !playlistText ? t('recordWorkAbsent') : '';
    return [playlistText, work, archived !== undefined && t('recordWorkLegacy', {value: caption(archived, key)})]
      .filter(Boolean).join(' · ');
  }

  function ruleSources(key, context) {
    const episode = readScope(storage.data, context, 'episode');
    const hasEpisode = Object.hasOwn(episode, key);
    if (isWeb(context)) return hasEpisode ? t('videoSaved', {value: caption(episode[key], key)}) : t('videoAbsent');
    return [hasEpisode ? t('recordEpisodeSaved', {value: caption(episode[key], key)}) : t('recordEpisodeAbsent'),
      workTimingText(key, context), hasEpisode && Object.hasOwn(inheritedRules(storage.data, context), key) &&
      t('recordEpisodeWins')].filter(Boolean).join(' · ');
  }

  function playerRuleLine(key, observation, clock) {
    if (!observation) return '';
    if (observation.source === 'none') return t('recordPlayerNoRule');
    const source = observation.source === PLAYLIST_SCOPE ? t('scopePlaylist') :
      observation.source === 'episode' ? t(isWeb(snapshot.context) ? 'scopeVideo' : 'scopeEpisode') : t('recordWork');
    const interval = observation.interval;
    const value = interval ? clock(interval.start) + '–' + clock(interval.end) : caption(observation.rule, key);
    return t(interval ? 'recordPlayerRule' : 'recordPlayerRead', {source, value});
  }

  function timingSummary(key, context, active, duration, changed) {
    if (!ready(snapshot) || !storage) return '';
    const {rule, scope, unverified, otherEdition, playlistUnconfirmed} = publishedRule(key, context, active);
    const observed = snapshot.playbackRecord?.rules?.[key];
    const matches = observed && sameRule(observed.rule, rule) && observed.source === (scope ?? 'none');
    const interval = matches ? observed.interval : resolveInterval(rule, duration);
    const value = rule?.kind === 'tail' && interval ? time(interval.start) + '–' + time(interval.end) : caption(rule, key);
    const parts = [playerRuleLine(key, observed, time) || t('recordPlayerWaiting')];
    if (!matches && rule !== undefined && scope === 'episode') parts.push(t(isWeb(context) ? 'videoSaved' : 'recordEpisodeSaved', {value}));
    if (!matches && observed) parts.push(t('recordAwaitRule'));
    parts.push(workTimingText(key, context));
    if (playlistUnconfirmed) parts.push(t('recordPlaylistUnconfirmed'));
    else if (unverified || otherEdition) parts.push(t(unverified ? 'recordUnverified' : 'recordOtherEdition'), t('recordTryEdition'));
    else if (isEnabled(rule) && !interval) parts.push(t(duration ? 'recordOutside' : 'recordDuration'));
    if (changed) parts.push(t('recordDraft'));
    return parts.filter(Boolean).join(' · ');
  }

  function playbackLabel(event) {
    const values = {rule: event.kind ? nameFor(event.kind) : '', to: recordClock(event.to), landed: recordClock(event.landed)};
    if (event.type === 'seek-request') {
      const triggers = {'natural-crossing': 'recordTriggerCrossing', 'seek-entry': 'recordTriggerSeek',
        'native-intro': 'recordTriggerSite', startup: 'recordTriggerStartup', play: 'recordTriggerPlay'};
      return [t('recordRequest', values), triggers[event.trigger] && t(triggers[event.trigger])].filter(Boolean).join(' · ');
    }
    if (event.type === 'seek-result') return t(event.status === 'confirmed' ? 'recordLanded' :
      event.reason === 'seek-timeout' ? 'recordTimeout' : 'recordUnconfirmed', values);
    if (event.type === 'seek-media') return t('recordMediaSeek', values);
    if (event.type === 'continuation') return t('recordContinuation', values);
    if (event.type === 'duration-change') return t('recordDurationChange', {from: time(event.previousDuration), duration: time(event.duration)});
    if (event.type === 'other-seeked') return t('recordOtherSeek', values);
    if (event.type === 'native-intro') return t(event.status === 'settled' ? 'recordNativeSettled' :
      present(event.to) ? 'recordNativeObserved' : 'recordNativeWaiting', values);
    if (event.type === 'episode-change') return t('recordEpisodeChange', {
      from: t('episodeLabel', {episode: event.from}), to: t('episodeLabel', {episode: event.to}),
    });
    const decision = labelDecision(event.reason, event.start);
    return event.type === 'decision' && decision ? values.rule + ' · ' + decision : '';
  }

  function renderRecord(context, active, duration) {
    const connected = ready(snapshot);
    const target = connected ? bindingId(snapshot.binding) : undefined;
    if (target !== recordTarget) {
      recordTarget = target;
      find('record-text').hidden = true;
      find('record-text').value = '';
      setText(find('record-feedback'), '');
    }
    const playback = connected ? snapshot.playbackRecord : undefined;
    const log = playback?.events ?? [];
    const request = key => log.findLast(event => event.kind === key && event.type === 'seek-request');
    const statuses = [];
    const detail = [];
    find('record-rules').hidden = !connected;
    for (const key of ['intro', 'outro']) {
      const {rule, scope, unverified, otherEdition, playlistUnconfirmed} = publishedRule(key, context, active);
      const observation = playback?.rules?.[key];
      const effective = observation?.interval;
      const matchesSaved = observation && sameRule(observation.rule, rule) && observation.source === (scope ?? 'none');
      const lastRequest = request(key);
      const attempted = matchesSaved && lastRequest?.start === effective?.start && lastRequest?.to === effective?.end ? lastRequest : undefined;
      const result = attempted && log.findLast(event => event.type === 'seek-result' && event.id === attempted.id && event.kind === key);
      const values = {to: time(attempted?.to), landed: time(result?.landed), rule: nameFor(key)};
      let status, short, next;
      if (!connected) status = t('recordIdentifying');
      else if (!storage) {
        status = t(storageError ? 'editReadFailed' : 'recordReading');
        next = 'recordTryStorage';
      } else if (playback?.decisions?.[key] === 'rules-unavailable') {
        status = t('recordPageReadFailed');
        next = 'recordTryStorage';
      } else if (playlistUnconfirmed) status = t('recordPlaylistUnconfirmed');
      else if (unverified) { status = t('recordUnverified'); next = 'recordTryEdition'; }
      else if (otherEdition) { status = t('recordOtherEdition'); next = 'recordTryEdition'; }
      else if (rule === undefined) {
        short = t('summaryUnset');
        status = matchesSaved ? labelDecision('no-active-rule') : t('recordAwaitRule');
        if (matchesSaved && !changedField(key)) next = key === 'intro' ? 'setupIntro' : 'setupOutro';
      }
      else if (!isEnabled(rule)) status = t('summaryDisabled');
      else if (!duration && !(matchesSaved && effective)) {
        short = t('recordDurationShort');
        status = key === 'outro' && rule.kind === 'tail' ? t('recordTailWaiting', {time: time(rule.seconds)}) : t('recordDuration');
        next = 'recordTryMedia';
      } else if (duration && !resolveInterval(rule, duration)) { status = t('recordOutside'); next = 'recordTryInterval'; }
      else if (!matchesSaved) status = t('recordAwaitRule');
      else if (result?.status === 'confirmed') status = t('recordSkipped');
      else if (attempted) {
        short = t(result ? (result.reason === 'seek-timeout' ? 'recordTimeoutShort' : 'recordUnknownShort') : 'recordPendingShort');
        status = t(result ? (result.reason === 'seek-timeout' ? 'recordTimeout' : 'recordUnconfirmed') : 'recordPending', values);
        if (result) next = 'recordTryLanding';
      } else {
        const reason = playback?.decisions?.[key];
        status = snapshot.media?.paused ? t('mediaPaused') : labelDecision(reason, effective?.start) || t('recordWaiting');
        if (reason === 'target-not-seekable' || reason === 'position-not-seekable') next = 'recordTryMedia';
        else if (reason === 'conflicting-intervals') next = 'recordTryInterval';
      }
      if (changedField(key)) status += ' · ' + t('recordDraft');
      const line = playerRuleLine(key, observation, recordClock);
      const row = recordRules[key];
      const sources = storage && connected ? ruleSources(key, context) : '';
      setText(row.title, nameFor(key));
      setText(row.values, [sources, line].filter(Boolean).join(' · '));
      row.values.hidden = !(sources || line);
      setText(row.reason, next ? status + ' · ' + t(next) : status);
      statuses.push(nameFor(key) + ' ' + (short || status));
      detail.push([nameFor(key), row.values.textContent, row.reason.textContent].filter(Boolean).join(' · '));
    }
    const identity = [connected && context.seriesKey.startsWith('iyf:') && 'iYF', find('work').textContent,
      find('context').textContent, find('media').textContent,
      present(playback?.firstTime) && t('recordFirst', {time: time(playback.firstTime)})].filter(Boolean).join(' · ');
    const hasPage = connected || ['unavailable', 'unsupported', 'permission', 'starting', 'activation-required', 'reload-required'].includes(snapshot?.state);
    const hasModule = connected || snapshot?.state === 'unavailable' || snapshot?.state === 'unsupported' && Boolean(snapshot?.reason);
    const connection = t('recordConnection', {page: t(hasPage ? 'recordPageLoaded' : 'recordPageWaiting'),
      module: t(hasModule ? 'recordModuleReady' : 'recordModuleWaiting'),
      media: t(connected ? 'recordMediaReady' : 'recordIdentifying')});
    setText(find('record-identity'), identity);
    const connectionStatus = !connected ? [connection, pageStatus(),
      snapshot?.errorCode && t('recordSnapshotError', {code: snapshot.errorCode}), t('recordTryConnection')].filter(Boolean).join(' · ') : connection;
    setText(find('record-connection'), connectionStatus);
    setText(find('record-status'), connected ? statuses.join(' · ') : snapshot ? pageStatus() : t('recordConnecting'));
    const eventLine = event => {
      const message = playbackLabel(event);
      const request = event.id != null ? t('recordRequestId', {id: event.id}) : '';
      return message && [recordClock(event.time), event.afterNativeIntro && t('recordAfterNative'), request, message]
        .filter(Boolean).join('　');
    };
    const prior = playback?.previous;
    const previousEvents = (prior?.events ?? []).map(eventLine).filter(Boolean).map(line =>
      t('recordPreviousEvent', {episode: t('episodeLabel', {episode: prior.episode}), line}));
    const events = [...previousEvents, ...log.map(eventLine).filter(Boolean)];
    const signature = JSON.stringify(events);
    if (signature !== recordRows) {
      recordRows = signature;
      find('record-events').replaceChildren(...events.map(event => el('li', '', event)));
    }
    find('record-events').hidden = !events.length;
    recordText = [t('recordTitle'), identity, connectionStatus, ...(connected ? detail : []), ...events].filter(Boolean).join('\n');
  }

  const recordCopy = find('record-copy');
  recordCopy.addEventListener('click', async () => {
    const text = recordText;
    const target = recordTarget;
    const message = find('record-feedback');
    const doc = root.ownerDocument;
    const field = find('record-text');
    try {
      const clipboard = doc.defaultView.navigator.clipboard;
      if (clipboard && doc.featurePolicy?.allowsFeature('clipboard-write') !== false) {
        await clipboard.writeText(text);
        if (!disposed && recordTarget === target) setText(message, t('recordCopied'));
        return;
      }
    } catch { /* A rejected browser write leaves manual copying available. */ }
    if (disposed || recordTarget !== target || !find('record').open) return;
    field.value = text;
    field.hidden = false;
    field.focus({preventScroll: true});
    field.select();
    // The sandbox cannot use asynchronous clipboard-write in some hosts.
    // Try copying the visible selection within the same button activation.
    let copied = false;
    try { copied = doc.execCommand?.('copy') === true; } catch { /* Keep the selected text visible. */ }
    if (copied) {
      field.hidden = true;
      recordCopy.focus({preventScroll: true});
    }
    setText(message, t(copied ? 'recordCopied' : 'recordCopyManually'));
  });

  function render() {
    const bound = ready(snapshot);
    const c = snapshot?.context ?? {};
    const web = bound && isWeb(c);
    const iyf = c.seriesKey?.startsWith('iyf:');
    const player = bound ? snapshot.media : undefined;
    const d = durationOf(snapshot);
    const hasEdits = dirty();
    const allowed = editingAllowed();
    const validation = allowed && hasEdits ? validate() : null;
    const dSeconds = lastSecond();
    const span = viewport ?? recommendedSpan(dSeconds);
    const windowRange = find('window-range');
    windowRange.disabled = !bound;
    const stop = Math.max(0, VIEWPORT_STOPS.findIndex(value => value >= span));
    const windowLabel = t('windowMinutes', {minutes: VIEWPORT_STOPS[stop] / 60});
    windowRange.value = stop;
    windowRange.setAttribute('aria-valuetext',
      t(viewport === undefined ? 'windowAutoAria' : 'windowManualAria', {range: windowLabel}));
    find('window-value').textContent = windowLabel;
    find('window-auto').hidden = viewport !== undefined;
    find('window-reset').hidden = viewport === undefined;
    find('work').textContent = bound && safeText(c.title) || t('toolTitle');
    find('context').textContent = web ? t('scopeVideo') : bound ? [
      c.season != null && (typeof c.season === 'number' ? t('seasonLabel', {season: c.season}) :
        iyf && c.season === '季号未提供' ? t('seasonUnknown') : safeText(c.season)),
      c.episode != null && (iyf || typeof c.episode === 'number' ?
        t('episodeLabel', {episode: String(c.episode).padStart(2, '0')}) : safeText(c.episode)),
      iyf && c.line === '线路未标识' ? t('lineUnknown') : safeText(c.line),
    ].filter(Boolean).join(' · ') : '';
    const media = bound ? t(player?.timeStale ? 'recordLastPosition' : 'mediaCurrent', {current: time(player?.time), duration: time(d),
      state: player?.paused === true ? t('mediaPaused') : player?.paused === false ? t('mediaPlaying') : ''}) : '';
    if (find('media').textContent !== media) find('media').textContent = media;
    const statusText = pageStatus();
    if (find('page-status').textContent !== statusText) find('page-status').textContent = statusText;
    find('page-status').classList.toggle('vas-sr', bound && !snapshot.offscreen);
    find('refresh').disabled = busy;
    const planned = changesFor().map(change => nameFor(change.field) + ' · ' + savedRange(change.scope, c));
    find('scope-help').textContent = !bound ? '' : planned.length ? t('savePlan', {items: planned.join(' / ')}) : '';
    find('scope-help').classList.toggle('vas-sr', !planned.length);
    const active = bound && storage ? resolveRules(storage.data, c) : {};
    const hasEpisodeOutro = Boolean(bound && storage && Object.hasOwn(readScope(storage.data, c, 'episode'), 'outro'));
    for (const [kind, {evidence, evidenceLabel, evidenceEpisodes}] of Object.entries(scopeEvidence)) {
      const episodes = bound && c[kind + 'Group'] && groupLabel(c, kind);
      evidence.hidden = !episodes;
      if (!episodes) evidence.open = false;
      setText(evidenceLabel, t('verifiedEpisodes'));
      setText(evidenceEpisodes, episodes || '');
    }
    for (const key of KEYS) {
      const {toggle, summary, restore, autoLabel} = rows[key];
      const scope = scopeFor(key);
      const raw = draft[key], effective = selected(key), siteHandlesNext = key === 'next' && iyf;
      toggle.checked = bound && !siteHandlesNext && (key === 'next' ? isEnabled(effective) : timingOn(effective));
      toggle.disabled = !editingAllowed(key) || siteHandlesNext;
      const activeInterval = key !== 'next' && resolveInterval(active[key], d);
      if (autoLabel) {
        const needsSave = storage && toggle.checked && !activeInterval &&
          (active[key] === undefined || resolveInterval(effective, d));
        const label = t(needsSave ? 'skipAfterSave' : 'autoSkip');
        if (autoLabel.textContent !== label) autoLabel.textContent = label;
      }
      const unusable = key === 'outro' && unusableSavedOutro();
      const reusable = unusable ? reusableOutro() : undefined;
      const archived = scope === 'episode' && iyf && raw === undefined && storedDefault(key) === undefined && legacyDefault(key) !== undefined;
      const changed = changedField(key);
      const activeRule = active[key];
      let message;
      if (siteHandlesNext) message = t('summaryIyfNext');
      else if (key !== 'next') message = timingSummary(key, c, active, d, changed);
      else if (changed) {
        const pending = raw === undefined ? t('unsaved') + ' · ' + caption(effective, key) : t('unsaved');
        message = activeRule === undefined ? pending : t('summaryUnsaved', {pending,
          status: t(isEnabled(activeRule) ? 'summaryActive' : 'savedShort'), saved: caption(activeRule, key)});
      } else {
        const source = web ? '' : scope === 'episode' ? (raw !== undefined ? t('summaryOverride') + ' · ' :
          canInheritDefaults(c) ? t('summaryInherited') : '') : effective !== undefined ? t('tailDefault') + ' · ' : '';
        message = lastLinked ? source + caption(effective, key) : t('summaryPendingWork');
      }
      if (web && key === 'next') message += ' · ' + t('webNext');
      if (summary.textContent !== message) summary.textContent = message;
      summary.classList.toggle('vas-sr', key === 'next' && !web && !siteHandlesNext &&
        !(scope === 'episode' && (raw !== undefined || effective !== undefined)) && !(changed && activeRule !== undefined));
      restore.hidden = !bound || siteHandlesNext || scope !== 'episode' || raw === undefined || !Object.hasOwn(baseline, key);
      restore.disabled = !allowed;
      if (!restore.hidden) {
        const label = t(web ? 'videoRemove' : storedDefault(key) === undefined ? 'restoreRuleAria' : 'restoreInherited', {rule: t(NAMES[key])});
        if (restore.textContent !== label) restore.textContent = label;
      }
      editors[key]?.render({rule: editorTiming(key), lastSecond: dSeconds, allowed: editingAllowed(key), span,
        issue: editorIssue(key, lastLinked), canMark: present(player?.time), canPreview: canSeek() && previewPosition(key, snapshot).valid, reusable,
        match: key === 'outro' ? tailMatchStatus({rule: effective, duration: durationOf(snapshot), changed, scope,
          inherited: scope === 'episode' && raw === undefined, overridden: scope !== 'episode' && hasEpisodeOutro,
          groupSource: web ? t('scopeVideo') : scope === PLAYLIST_SCOPE || scope === 'episode' && raw === undefined &&
            bound && storage && ruleSource(storage.data, c, 'outro') === PLAYLIST_SCOPE ? t('scopePlaylist') :
            c.outroGroup && (scope === OUTRO_GROUP_SCOPE || scope === 'episode' && raw === undefined && effective !== undefined)
              ? t('recordWork') : undefined,
          connected: bound && Boolean(storage), reusable, archived}) : undefined});
    }
    find('save').disabled = !allowed || !hasEdits || Boolean(validation);
    find('save').textContent = busy && pendingWrite ? t('saving') :
      wasSaved && !hasEdits && !conflict ? t('savedShort') : t('saveSettings');
    find('unsaved').hidden = find('cancel').hidden = !hasEdits && !conflict;
    find('cancel').disabled = busy || Boolean(pendingWrite) || !storage;
    const editStatus = validation ? localizeIssue(validation) : (pendingWrite ? t('editWriteUnknown') : conflict
      ? t('editConflict') : hasEdits
      ? bound ? '' : t('editOldDraft')
      : storageError ? t('editReadFailed') : '');
    if (find('edit-status').textContent !== editStatus) find('edit-status').textContent = editStatus;
    find('player').hidden = false;
    find('playback').hidden = !bound;
    const actionStatus = uncertainAction ? t('seekUnknownLong') :
      actionText(snapshot) || (bound && !d ? t('videoDurationUnknown') : '');
    const status = [snapshot?.nextArrival && actionText({action: snapshot.nextArrival}), actionStatus].filter(Boolean).join(' ');
    if (find('action').textContent !== status) find('action').textContent = status;
    const a = snapshot?.action;
    const undo = find('undo');
    undo.hidden = !bound || !returnPoint && !(a?.state === 'confirmed' && ['intro', 'outro'].includes(a.kind) && present(a.from));
    undo.textContent = t(returnPoint ? 'returnOriginal' : 'undoSkip');
    undo.disabled = busy || !canSeek();
    const state = {dirty: hasEdits || conflict || Boolean(pendingWrite), busy};
    renderRecord(c, active, d);
    restoreFocus();
    if (state.dirty !== publishedState?.dirty || state.busy !== publishedState?.busy) {
      publishedState = state;
      tool.setState?.(state);
    }
  }

  function reset(keepDestinations = false) {
    wasSaved = false;
    draftOwner = ready(snapshot) ? snapshot : undefined;
    const context = draftOwner?.context;
    if (!keepDestinations) destinations = context && storage ? Object.fromEntries(KEYS.map(key =>
      [key, defaultScope(key, storage.data, context)])) : {};
    baseline = {};
    if (context && storage) for (const key of KEYS) {
      const destination = readScope(storage.data, context, scopeFor(key));
      if (Object.hasOwn(destination, key)) baseline[key] = destination[key];
    }
    draft = {...baseline};
    const lengths = new Set();
    if (storage && ready(snapshot)) {
      for (const [key, work] of Object.entries(storage.data.series)) {
        if (key === snapshot.context.seriesKey) continue;
        for (const {outro} of [work.defaults, work.playlist ?? {}, ...Object.values(work.episodes), ...Object.values(work.outros ?? {}).map(outro => ({outro}))]) {
          if (!outro) continue;
          const length = outro.kind === 'tail' ? outro.seconds : subtractTimes(outro.end, outro.start);
          if (Number.isFinite(length) && length > 0) lengths.add(length);
        }
      }
    }
    const choices = find('other-outro-durations');
    choices.lastElementChild.replaceChildren(...Array.from(lengths).sort((a, b) => a - b).map(seconds => {
      const option = button(Number.isInteger(seconds) ? time(seconds) : String(seconds));
      option.value = option.textContent;
      return option;
    }));
    conflict = false;
    for (const key of ['intro', 'outro']) resetEditor(key);
  }

  function rememberDraft() {
    const identity = draftKey(draftOwner);
    if (!identity || !dirty()) return;
    drafts.delete(identity);
    drafts.set(identity, {draft, baseline, destinations, owner: draftOwner, conflict,
      editors: Object.fromEntries(Object.entries(editors).map(([key, editor]) => [key, editor.draftState()]))});
    if (drafts.size > 24) drafts.delete(drafts.keys().next().value);
  }

  function recallDraft(next) {
    const identity = draftKey(next);
    const cached = drafts.get(identity);
    if (!cached) return;
    drafts.delete(identity);
    const c = next.context;
    for (const key of KEYS) {
      const has = Object.hasOwn(cached.draft, key);
      if (sameRule(cached.draft[key], cached.baseline[key])) continue;
      const prior = cached.destinations[key];
      const kind = sharedRuleKind(prior);
      const current = kind && c[kind + 'Group'] !== cached.owner.context[kind + 'Group'] ||
        prior === PLAYLIST_SCOPE && !hasIyfPlaylist(c) ? 'episode' : prior;
      chooseScope(key, current);
      if (current === prior && !sameRule(baseline[key], cached.baseline[key])) conflict = true;
      if (has) draft[key] = cached.draft[key];
      else delete draft[key];
      if (cached.editors[key]) editors[key].restoreDraft(cached.editors[key]);
    }
    conflict ||= cached.conflict;
  }

  function rememberFocus() {
    const input = root.ownerDocument.activeElement;
    if (input?.matches?.('input[id^=vas-intro-], input[id^=vas-outro-]') && typeof input.selectionStart === 'number' && root.contains(input)) {
      retainedFocus = {id: input.id, target: draftKey(draftOwner), start: input.selectionStart, end: input.selectionEnd};
    }
  }

  function restoreFocus() {
    if (!retainedFocus || !ready(snapshot)) return;
    const focus = retainedFocus;
    if (focus.target !== draftKey(snapshot)) { retainedFocus = undefined; return; }
    const input = root.ownerDocument.getElementById(focus.id);
    const active = root.ownerDocument.activeElement;
    if (!input || active && active !== root.ownerDocument.body && active !== input) { retainedFocus = undefined; return; }
    if (input.disabled || input.readOnly) return;
    retainedFocus = undefined;
    input.focus({preventScroll: true});
    if (focus.start !== null) input.setSelectionRange(focus.start, focus.end);
  }

  function acceptSnapshot(next) {
    const previous = snapshot;
    const changed = !sameTarget(previous, next) && (ready(previous) || ready(next));
    if (changed && !ready(next)) rememberFocus();
    snapshot = next;
    if (ready(next)) lastLinked = next;
    if (changed) {
      generation++;
      returnPoint = undefined;
      if (seekInProgress) uncertainAction = seekInProgress;
      if (ready(next) && !sameDraftTarget(draftOwner, next)) {
        const replaced = draftKey(draftOwner) === draftKey(next);
        const discarded = replaced && dirty();
        if (replaced) retainedFocus = undefined;
        else rememberDraft();
        reset();
        if (storage && !replaced) recallDraft(next);
        if (discarded) feedback(() => t('feedbackDraftLost'), true);
        else if (!feedbackView.error) feedback();
      }
    } else {
      if (returnPoint && !sameMedia(previous, next)) returnPoint = undefined;
    }
    if (ready(next) && storage) {
      const oldContext = draftOwner?.context;
      for (const kind of ['intro', 'outro']) {
        const scope = scopeFor(kind);
        const group = kind + 'Group';
        const groupChanged = sharedRuleKind(scope) && oldContext?.[group] !== next.context[group];
        if (!changedField(kind)) {
          const updated = defaultScope(kind, storage.data, next.context);
          if (scope !== updated || groupChanged) {
            chooseScope(kind, updated);
            resetEditor(kind);
          }
        } else if (groupChanged || scope === PLAYLIST_SCOPE && !hasIyfPlaylist(next.context)) {
          chooseScope(kind, 'episode');
          if (!feedbackView.error) feedback(() => t('editEditionChanged'));
        }
      }
      draftOwner = next;
    }
    if (uncertainAction && sameMedia(next, uncertainAction.target) && next?.action?.state === 'confirmed' && next.action.id === uncertainAction.requestId &&
      next.action.kind === uncertainAction.kind && Math.abs(next.action.to - uncertainAction.to) < 0.5) {
      applyManualReceipt(uncertainAction, next.action);
      uncertainAction = undefined;
      feedback(() => t('feedbackPositionVerified'));
    }
  }

  function pageFailure(error) {
    const errorCode = code(error);
    const state = {
      E_APP_PAGE_RELOAD_REQUIRED: 'reload-required', E_APP_PAGE_ACTIVATION_REQUIRED: 'activation-required',
      E_PERMISSION: 'permission', E_PAGE_AUTHORIZATION: 'starting', E_APP_PAGE_NOT_READY: 'starting',
      E_DOCUMENT_UNRESOLVED: 'connecting', E_DOCUMENT_STALE: 'connecting', E_TARGET: 'connecting',
      E_OUTCOME_UNKNOWN: 'connecting', E_TOOL_TIMEOUT: 'connecting',
      E_NO_ACTIVE_TAB: 'unsupported', E_UNSUPPORTED_SCHEME: 'unsupported', E_INCOGNITO: 'unsupported',
    }[errorCode] ?? 'disconnected';
    // A late document or module can recover without a click. Only observe status;
    // never repeat a save, seek, or reload the browser tab from the tool.
    autoRead = state === 'starting' || state === 'connecting';
    acceptSnapshot({state, ...(/^[A-Z][A-Z0-9_]{2,63}$/.test(errorCode) && {errorCode})});
  }

  async function readPage() {
    if (disposed || busy || reading) { if (!disposed) queuedRead = true; return; }
    reading = true;
    queuedRead = false;
    const version = ++readVersion;
    try {
      const next = await page('video.snapshot');
      if (!disposed && version === readVersion) acceptSnapshot(next);
    } catch (error) {
      if (!disposed && version === readVersion) pageFailure(error);
    } finally {
      reading = false;
      if (!disposed) {
        render();
        if (queuedRead && !busy) void readPage();
      }
    }
  }

  async function exclusive(run) {
    if (busy || disposed) return;
    busy = true;
    ++readVersion;
    const ticket = generation;
    render();
    try { await run(() => !disposed && ticket === generation); }
    finally {
      busy = false;
      if (!disposed) {
        render();
        if (queuedRead) void readPage();
      }
    }
  }

  const savedRange = (targetScope, context) => {
    if (isWeb(context)) return t('scopeVideo');
    if (targetScope === PLAYLIST_SCOPE) return t('scopePlaylist');
    if (sharedRuleKind(targetScope)) return t('recordWork');
    return t(targetScope === 'series' ? 'scopeSeries' : 'scopeEpisode');
  };

  const matchesWrite = attempt => attempt.changes.every(({field, scope, op, rule}) => {
    const observed = readScope(storage.data, attempt.context, scope);
    return op === 'remove' ? !Object.hasOwn(observed, field) : Object.hasOwn(observed, field) && sameRule(observed[field], rule);
  });
  const showSaved = attempt => saved(() => t('saveReceipt', {items: attempt.changes.map(change =>
    nameFor(change.field) + ' · ' + savedRange(change.scope, attempt.context)).join(' / ')}));

  function saved(makeMessage) {
    wasSaved = true;
    feedback(makeMessage, false, true);
    tool.ui?.notify?.({message: makeMessage(), type: 'success'});
  }

  async function reconcileWrite(isCurrent) {
    const attempt = pendingWrite;
    try { storage = await readStorage(); storageError = false; }
    catch {
      storageError = true;
      feedback(() => t('feedbackReconcileFailed'), true, true);
      return;
    }
    pendingWrite = undefined;
    const matched = matchesWrite(attempt);
    if (!isCurrent() || !sameTarget(snapshot, attempt.target)) {
      if (ready(snapshot)) reset();
      feedback(() => t(matched ? 'feedbackPriorSaved' : 'feedbackPreviousUncertain'), !matched, true);
    } else if (matched) {
      reset(true);
      showSaved(attempt);
    } else {
      conflict = true;
      feedback(() => t('feedbackReadDifferent'), true, true);
    }
  }

  async function save() {
    if (!editingAllowed() || !dirty() || validate()) return;
    const target = snapshot;
    const token = storage.etag;
    const changes = changesFor();
    await exclusive(async isCurrent => {
      let checked;
      try { checked = await page('video.snapshot'); }
      catch (error) { if (isCurrent()) pageFailure(error); return; }
      if (!isCurrent()) return;
      if (!sameTarget(target, checked)) {
        acceptSnapshot(checked);
        feedback(() => t('feedbackDraftLost'), true, true);
        return;
      }
      acceptSnapshot(checked);
      const checkedChanges = changesFor(checked);
      if (changes.length !== checkedChanges.length || changes.some((change, index) =>
        change.scope !== checkedChanges[index].scope || change.group !== checkedChanges[index].group)) {
        feedback(() => t('editEditionChanged'), true, true);
        return;
      }
      const problem = validate(checked);
      if (problem) { feedback(() => localizeIssue(problem), true, true); return; }
      const attempt = {context: checked.context, target, changes};
      pendingWrite = attempt;
      let result;
      try {
        result = await page('video.save', {binding: checked.binding, changes, ifMatch: token});
      } catch { /* The companion may have committed before the response was lost. Read back only. */ }
      if (disposed) return;
      if (result?.state === 'conflict') {
          pendingWrite = undefined;
          try { storage = await readStorage(); storageError = false; }
          catch { storage = undefined; storageError = true; }
          if (!disposed && isCurrent()) {
            conflict = true;
            feedback(() => t(storageError ? 'editReadFailed' : 'feedbackConflictPreserved'), true, true);
          }
          return;
      }
      const rejected = {
        quota: 'feedbackQuota',
        'binding-changed': 'feedbackDraftLost',
        invalid: 'feedbackInvalidated',
        rejected: 'feedbackSaveRejected',
      }[result?.state];
      if (rejected) {
        pendingWrite = undefined;
        if (isCurrent()) { queuedRead = true; feedback(() => t(rejected), true, true); }
        return;
      }
      if (result?.saved === true) {
        try { storage = await readStorage(); }
        catch {
          storageError = true;
          feedback(() => t('feedbackReceiptUnverified'), true, true);
          return;
        }
        if (disposed) return;
        pendingWrite = undefined;
        storageError = false;
        if (!matchesWrite(attempt)) {
          if (isCurrent()) conflict = true;
          feedback(() => t('feedbackVersionChanged'), true, true);
          return;
        }
        if (isCurrent()) {
          reset(true);
          if (result.workIndex && !['saved', 'removed', 'no-rules', 'newer-existing'].includes(result.workIndex)) {
            wasSaved = true;
            feedback(() => t('workTitlePending'), true, true);
          } else showSaved(attempt);
        } else feedback(() => t('feedbackPriorSaved'));
      } else {
        await reconcileWrite(isCurrent);
      }
    });
  }

  function previewPosition(key, snap) {
    const rule = selected(key);
    const d = durationOf(snap);
    const interval = rule && !editorIssue(key, snap) ? resolveInterval({...rule, enabled: undefined}, d) : null;
    const seconds = key === 'intro' ? interval?.end : interval?.start;
    return {valid: present(seconds), seconds};
  }

  async function mark(key, field) {
    if (!editingAllowed(key)) return;
    const target = snapshot;
    await exclusive(async isCurrent => {
      let checked;
      try { checked = await page('video.snapshot'); }
      catch (error) { if (isCurrent()) pageFailure(error); return; }
      if (!isCurrent()) return;
      acceptSnapshot(checked);
      if (!sameMedia(target, checked)) {
        feedback(() => t('feedbackSeekTargetChanged'), true);
        return;
      }
      const d = durationOf(checked);
      const at = checked.media?.time;
      if (!present(at) || at < 0 || Math.floor(d ?? 0) < 1) {
        feedback(() => t('feedbackCannotReadPosition'), true);
        return;
      }
      editors[key].clear(field);
      setTime(key, field, Math.floor(at));
      feedback(() => t('feedbackMarkedDraft'));
    });
  }

  function applyManualReceipt(operation, action) {
    if (operation.intent === 'return') {
      returnPoint = undefined;
    } else if (operation.intent === 'preview' && !returnPoint && present(action.from) &&
      (action.from !== action.to || operation.key === 'outro')) {
      returnPoint = {seconds: action.from};
    }
  }

  async function seek(intent, seconds, key) {
    if (!ready(snapshot) || !canSeek()) return;
    const target = snapshot;
    await exclusive(async isCurrent => {
      let checked;
      try { checked = await page('video.snapshot'); }
      catch (error) { if (isCurrent()) pageFailure(error); return; }
      if (!isCurrent()) return;
      acceptSnapshot(checked);
      if (!sameMedia(target, checked)) {
        feedback(() => t('feedbackSeekTargetChanged'), true);
        return;
      }
      if (!canSeek()) return;
      let to = seconds;
      if (intent === 'preview') to = previewPosition(key, checked).seconds;
      if (intent === 'return') to = returnPoint?.seconds;
      if (intent === 'undo') {
        if (checked.action?.state !== 'confirmed' || !['intro', 'outro'].includes(checked.action.kind) ||
          checked.action.id !== target.action?.id) {
          feedback(() => t('feedbackUndoChanged'), true);
          return;
        }
        to = checked.action.from;
      }
      if (!present(to) || to < 0 || to > durationOf(checked)) return;
      const kind = intent === 'undo' ? 'undo' : 'preview';
      const requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      const operation = {intent, kind, key, to, target: checked, requestId};
      let result;
      seekInProgress = operation;
      try { result = await page('video.' + kind, {binding: checked.binding, requestId,
        mediaRevision: checked.media.revision, duration: durationOf(checked), ...(kind === 'preview'
          ? {seconds: to, ...(intent === 'return' ? {intent} : key === 'outro' ? {intent: key} : {})}
          : {actionId: checked.action.id})}); }
      catch {
        if (isCurrent()) {
          uncertainAction = operation;
          queuedRead = true;
          feedback(() => t('feedbackSeekReceiptLost'), true, true);
        }
        return;
      } finally { seekInProgress = undefined; }
      if (!isCurrent()) return;
      acceptSnapshot(result);
      if (!sameMedia(checked, result)) {
        uncertainAction = operation;
        feedback(() => t('feedbackSeekChanged'), true, true);
        return;
      }
      const a = result.action;
      if (a?.id === requestId && a.kind === kind && a.state === 'confirmed' && Math.abs(a.to - to) < 0.5) {
        applyManualReceipt(operation, a);
        feedback(() => t(intent === 'preview' ? 'actionPreviewed' : 'actionReturned', {time: time(a.to)}));
      } else if (a?.id === requestId && ['unknown', 'pending'].includes(a.state)) {
        uncertainAction = operation;
        queuedRead = true;
        feedback(() => t('feedbackSeekPending'), true);
      } else {
        feedback(() => t('feedbackNoSeek'), true);
      }
    });
  }

  async function previewRule(key) {
    if (editingAllowed(key)) await seek('preview', undefined, key);
  }

  async function reload() {
    await exclusive(async isCurrent => {
      autoRead = true;
      if (pendingWrite) await reconcileWrite(isCurrent);
      if (!isCurrent()) return;
      if (!storage || storageError) {
        try {
          storage = await readStorage();
          storageError = false;
          if (!dirty() && !conflict) reset();
        } catch { storageError = true; }
      }
      if (!isCurrent()) return;
      const target = snapshot;
      try {
        const next = target?.binding && !uncertainAction
          ? await page('video.refresh', {binding: target.binding}) : await page('video.snapshot');
        if (isCurrent()) acceptSnapshot(next);
      } catch (error) { if (isCurrent()) pageFailure(error); }
    });
  }

  function handlePageChange() {
    rememberFocus();
    rememberDraft();
    generation++;
    ++readVersion;
    autoRead = true;
    snapshot = lastLinked = undefined;
    returnPoint = undefined;
    if (seekInProgress) uncertainAction = seekInProgress;
    reset();
    feedback(() => pendingWrite ? t('feedbackPageChangedPending') : '', Boolean(pendingWrite));
    render();
    void readPage();
  }

  find('window-range').addEventListener('input', event => {
    viewport = VIEWPORT_STOPS[Number(event.target.value)];
    render();
  });
  find('window-reset').addEventListener('click', () => {
    viewport = undefined;
    render();
    find('window-range').focus();
  });
  find('cancel').addEventListener('click', () => {
    if (busy || pendingWrite || !storage) return;
    reset();
    feedback(() => t('feedbackDiscarded'), false, true);
    render();
  });
  find('save').addEventListener('click', () => void save());
  find('refresh').addEventListener('click', () => void reload());
  find('undo').addEventListener('click', () => void seek(returnPoint ? 'return' : 'undo'));
  root.addEventListener('opendesk-page-changed', handlePageChange);
  const win = root.ownerDocument.defaultView;
  const poll = win.setInterval(() => { if (autoRead && !busy && !reading && !root.ownerDocument.hidden) void readPage(); }, 2500);
  function dispose() {
    disposed = true;
    for (const editor of Object.values(editors)) editor.dispose();
    generation++;
    ++readVersion;
    win.clearInterval(poll);
    unbindLocale();
    win.removeEventListener('pagehide', dispose);
    root.removeEventListener('opendesk-page-changed', handlePageChange);
  }
  win.addEventListener('pagehide', dispose, {once: true});
  reset();
  unbindLocale = bindI18n(tool, () => {
    translateStatic(root);
    for (const [key, nodes] of Object.entries(rows)) {
      nodes.title.textContent = t(key === 'next' ? 'nextRule' : key === 'intro' ? 'introName' : 'outroName');
    }
    paintFeedback(); // No new request, save, seek, video refresh, or focus movement.
    render(); // Display-only DOM updates preserve the input draft and playback position.
  });
  void reload();
  return dispose;
}

if (globalThis.OpenDeskTool?.root?.querySelector('#vas-settings')) mountVideoSidebar(globalThis.OpenDeskTool);
