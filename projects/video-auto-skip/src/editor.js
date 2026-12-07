import {mountTimeTrack, ENDPOINTS} from './time-track.js';
import {resolveInterval, subtractTimes} from './rules.js';
import {t, localizeIssue} from './i18n.js';

export const VIEWPORT_STOPS = [60, 120, 180, 300, 600];
const present = Number.isFinite;
export function recommendedSpan(duration) {
  if (!duration) return 300;
  if (duration <= 300) return duration;
  if (duration <= 1800) return 180;
  return duration <= 7200 ? 300 : 600;
}
export const formatTime = seconds => {
  if (!present(seconds) || seconds < 0) return '—';
  const whole = Math.floor(seconds);
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
};
function parseTime(raw) {
  const s = raw.trim();
  if (!s) return undefined;
  if (!/^\d+(?::[0-5]\d)?$/.test(s)) return NaN;
  const [a, b] = s.split(':').map(Number);
  const result = b === undefined ? a : a * 60 + b;
  return Number.isSafeInteger(result) ? result : NaN;
}

function parseDuration(text) {
  const value = text.trim();
  const fractional = /^(?:(\d+):([0-5]\d\.\d+)|(\d*\.\d+))$/.exec(value);
  if (!fractional) return parseTime(value);
  return fractional[3] === undefined
    ? Number(fractional[1]) * 60 + Number(fractional[2])
    : Number(fractional[3]);
}

export function blankTiming(key) {
  return key === 'intro' ? {kind: 'fixed', start: 0} : {kind: 'tail'};
}
export function endpointsFor(rule, lastSecond) {
  if (rule.kind === 'tail') return {
    start: lastSecond && rule.seconds !== undefined ? subtractTimes(lastSecond, rule.seconds) : undefined,
    end: lastSecond || undefined,
  };
  return {start: rule.start, end: rule.end};
}
export function changeEndpoint(key, rule, part, value, duration) {
  const lastSecond = Math.floor(duration);
  const next = key === 'intro' && part === 'start' && value === undefined ? 0 : value;
  const points = {...endpointsFor(rule, duration), [part]: next};
  if (key === 'outro' && part === 'end' && (value === undefined || value === lastSecond)) {
    if (rule.kind === 'tail') return rule;
    return {kind: 'tail', seconds: points.start === undefined ? undefined : subtractTimes(duration, points.start)};
  }
  // Start is a whole-second control. Its distance to the displayed End stays in whole seconds.
  if (key === 'outro' && part === 'start' && rule.kind === 'tail') {
    return {kind: 'tail', seconds: next === undefined ? undefined : subtractTimes(lastSecond, next)};
  }
  // When leaving End, use the start shown in the whole-second control.
  if (key === 'outro' && part === 'end' && rule.kind === 'tail' && present(points.start)) {
    points.start = Math.floor(points.start);
  }
  return {kind: 'fixed', ...points};
}
export function clearTimeIntent(key, part) {
  if (key === 'intro' && part === 'start') return {kind: 'endpoint', value: 0};
  if (key === 'outro' && part === 'end') return {kind: 'endpoint', value: undefined};
  return {kind: 'unset-rule'};
}

export function timeIssue(rule, duration) {
  if (!duration) return '本集时长未知，暂不能修改时间规则。';
  const {start, end} = endpointsFor(rule, duration);
  if (Number.isNaN(start) || Number.isNaN(end)) return '请输入秒数或分:秒，例如 01:30。';
  if (!present(start) || !present(end)) return '请填入开始和结束时间。';
  if (start < 0 || end > duration) return '时间不能超出本集时长。';
  if (start >= end) return '开始必须早于结束。';
  if (start === 0 && end === duration) return '该设置会跳过整集，请缩小范围。';
  return '';
}

export const outroInterval = (rule, duration) => rule?.kind &&
  resolveInterval({...rule, enabled: undefined}, duration);

export function tailMatchStatus({rule, duration, changed, scope, inherited, reusable, connected = true, overridden, archived, groupSource}) {
  const source = groupSource ?? t(scope === 'episode' && !inherited ? 'scopeEpisode' : 'tailDefault');
  const pending = changed ? t('unsaved') + ' · ' : '';
  const waiting = text => ({state: 'waiting', text});
  const disabled = rule === null || rule?.enabled === false;
  const interval = connected && !archived && outroInterval(rule, duration);
  if (disabled && !interval) return waiting(pending + t('tailOff', {source}) +
    (overridden ? ' · ' + t('summaryOverride') : ''));
  if (!connected) return waiting(t('unknownMedia'));
  if (archived) return waiting(duration ? t('tailDefault') + t('tailNotApplied') : t('tailWaitingDuration'));
  if (!duration) {
    const storedLength = rule?.kind === 'tail' ? rule.seconds : subtractTimes(rule?.end, rule?.start);
    return {...waiting(t('tailWaitingDuration')), storedLength};
  }
  if (!rule || rule.kind === 'tail' && rule.seconds === undefined) return waiting(
    pending + t('skipUnset', {field: t('outroDuration')}));
  if (!interval) return {state: 'error', text: pending + t('tailBadRange') +
    (changed || !reusable ? ' ' + t('invalidTime') : '')};
  // Show the fractional boundary when whole seconds would make the range look like the entire video.
  const showFraction = interval.start < 1 && Math.floor(interval.end) === Math.floor(duration);
  const clock = value => {
    const whole = formatTime(value);
    if (!showFraction || Number.isInteger(value)) return whole;
    const decimal = value.toLocaleString('en-US', {useGrouping: false, maximumSignificantDigits: 17});
    const fraction = decimal.split('.')[1];
    return fraction ? whole + '.' + fraction : whole;
  };
  const method = t(rule.kind === 'tail' ? 'tailRelativeMethod' : 'tailFixedMethod');
  const calculated = rule.kind === 'tail' && (!changed || inherited);
  const status = [changed && t('unsaved'), disabled && t('summaryDisabled'), overridden && t('summaryOverride')]
    .filter(Boolean).join(' · ') || t('savedShort');
  return {state: changed || disabled || overridden ? 'waiting' : calculated ? 'matched' : 'interval', interval, calculated,
    text: t('tailVideo', {range: clock(interval.start) + '–' + clock(interval.end), source, method, status})};
}

export function buildTimeEditor({el, button, row, template, calibrationHost, key, canEdit, onEdit, onClear, onMatch, onMark, onPreview}) {
  const name = () => t(key === 'intro' ? 'introName' : 'outroName');
  const hint = el('span', 'vas-sr');
  hint.id = 'vas-window-' + key;
  row.querySelector('.vas-row-head').append(hint);
  const trackHost = el('div', 'vas-track-host');
  const track = mountTimeTrack(template, trackHost, {key, format: formatTime,
    commit: (part, value) => edit(part, value), refresh: () => render(current)});
  row.append(trackHost);
  const fields = el('div', 'vas-endpoints');
  const suggestionNote = el('p', 'vas-note');
  suggestionNote.id = 'vas-suggestion-' + key;
  const error = el('p', 'vas-field-error');
  error.id = 'vas-error-' + key;
  error.setAttribute('aria-live', 'polite');
  let raw = {}, current;
  const parse = (part, value) => key === 'outro' && part === 'end' && /^(end|结束|结尾)$/i.test(value.trim())
    ? undefined : parseTime(value);
  function edit(part, value, text) {
    if (!canEdit()) return;
    delete raw.duration;
    if (text === undefined) delete raw[part];
    else raw[part] = text;
    onEdit(part, value);
  }
  const clears = {};
  const inputs = Object.fromEntries(ENDPOINTS.map(part => {
    const field = el('div', 'vas-field');
    const title = el('label', '', part === 'start' ? '开始' : '结束');
    const input = el('input');
    input.id = 'vas-' + key + '-' + part;
    title.htmlFor = input.id;
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = '分:秒';
    input.setAttribute('aria-label', t('inputAria', {name: name(), boundary: title.textContent}));
    const clear = button('×');
    clear.id = 'vas-clear-' + key + '-' + part;
    clear.className = 'vas-clear-time';
    const labelReset = () => key === 'intro' && part === 'start' ? t('resetIntroStart') :
      key === 'outro' && part === 'end' ? t('resetOutroEnd') : t('clearTime',
        {name: name(), boundary: t(part === 'start' ? 'timeStart' : 'timeEnd')});
    clear.setAttribute('aria-label', labelReset());
    clear.title = labelReset();
    clear.addEventListener('click', () => {
      if (!canEdit()) return;
      // A cleared editable boundary removes the whole interval draft, so discard
      // both raw strings; otherwise stale text could reappear after reset.
      if (clearTimeIntent(key, part).kind === 'unset-rule') raw = {};
      else delete raw[part];
      delete raw.duration;
      onClear(part);
      input.focus({preventScroll: true});
    });
    clears[part] = clear;
    field.append(title, input, clear);
    fields.append(field);
    const normalize = () => {
      if (Number.isNaN(parse(part, input.value))) return;
      delete raw[part];
      render(current);
    };
    input.addEventListener('input', () => {
      if (key === 'outro' && part === 'start' && !input.value.trim() && canEdit()) {
        raw = {[part]: input.value};
        onClear(part);
      } else edit(part, parse(part, input.value), input.value);
    });
    input.addEventListener('blur', normalize);
    input.addEventListener('keydown', event => {
      if (!canEdit() || event.isComposing) return;
      if (event.key === 'Enter') { event.preventDefault(); normalize(); return; }
      if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      const value = parse(part, input.value) ?? endpointsFor(current.rule, current.lastSecond)[part] ?? suggestion(part);
      if (!present(value)) return;
      event.preventDefault();
      edit(part, Math.min(current.lastSecond, Math.max(0, value + (event.key === 'ArrowUp' ? 1 : -1))));
    });
    return [part, input];
  }));
  const details = el('details', 'vas-calibration');
  const actions = el('div', 'vas-actions');
  const takeStart = button('用当前时间标记起点');
  const takeEnd = button('用当前时间标记终点');
  const preview = button(key === 'intro' ? '查看片头结束位置' : '查看片尾开始位置');
  takeStart.id = 'vas-mark-' + key + '-start';
  takeEnd.id = 'vas-mark-' + key + '-end';
  preview.id = 'vas-preview-' + key;
  actions.append(takeStart, takeEnd, preview);
  const disclosure = el('summary', '', t('positionCalibration', {name: name()}));
  disclosure.id = 'vas-calibrate-' + key;
  details.append(disclosure, actions);
  takeStart.addEventListener('click', () => onMark('start'));
  takeEnd.addEventListener('click', () => onMark('end'));
  preview.addEventListener('click', onPreview);
  row.append(fields, suggestionNote, error);
  const tailStatus = key === 'outro' ? el('span', 'vas-match-text') : null;
  const matchLength = tailStatus ? button('') : null;
  const durationInput = tailStatus ? el('input') : null;
  const durationChoices = tailStatus ? el('details', 'vas-duration-choices') : null;
  if (durationInput) {
    const field = el('div', 'vas-field vas-duration');
    const label = el('label', 'vas-match-label');
    durationInput.type = 'text';
    durationInput.id = 'vas-outro-duration';
    durationChoices.id = 'vas-other-outro-durations';
    durationChoices.hidden = true;
    durationChoices.append(el('summary'), el('div', 'vas-actions'));
    durationInput.setAttribute('aria-describedby', error.id + ' vas-tail-match');
    durationInput.autocomplete = 'off';
    label.htmlFor = durationInput.id;
    field.append(label, durationInput);
    fields.after(field, durationChoices);
    const editDuration = value => {
      if (!canEdit() || durationInput.disabled || durationInput.readOnly) return;
      raw.duration = value;
      delete raw.start;
      // Existing rules may have fractional seconds. Keep that precision when copied.
      onEdit('duration', parseDuration(raw.duration));
    };
    durationInput.addEventListener('input', () => editDuration(durationInput.value));
    durationChoices.addEventListener('click', event => {
      const choice = event.target.closest('button');
      if (!choice || !canEdit()) return;
      editDuration(choice.value);
      durationChoices.open = false;
      durationInput.focus();
    });
    const normalizeDuration = () => {
      if (!current?.match?.interval || current.issue) return;
      delete raw.duration;
      render(current);
    };
    durationInput.addEventListener('blur', normalizeDuration);
    durationInput.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) normalizeDuration();
    });
    const help = el('p');
    help.id = 'vas-tail-help';
    // The End input references this text without including it in visual text selection.
    help.hidden = true;
    tailStatus.id = 'vas-tail-match';
    const matchPanel = el('p', 'vas-tail-match');
    matchPanel.setAttribute('role', 'status');
    matchPanel.append(tailStatus);
    matchLength.id = 'vas-match-outro-length';
    matchLength.className = 'vas-match-length';
    matchLength.hidden = true;
    matchLength.addEventListener('click', () => {
      if (!canEdit() || !current?.reusable) return;
      raw = {};
      onMatch();
      inputs.start.focus({preventScroll: true});
    });
    row.append(help, matchPanel, matchLength);
  }
  calibrationHost.append(details);

  function suggestion(part) {
    const d = current.lastSecond;
    if (d <= 10) return undefined;
    if (key === 'intro' && part === 'end') return Math.min(300, Math.floor(d / 4));
    if (key === 'outro' && part === 'start') return d - Math.min(90, Math.floor(d / 4));
  }

  function render(options) {
    current = options;
    const {rule, lastSecond: d, allowed, issue, canMark, canPreview, span, match, reusable} = options;
    const points = endpointsFor(rule, d);
    if (rule.kind === 'tail' && match?.interval) points.start = match.interval.start;
    const locked = !allowed || !d;
    const anchor = key === 'intro' && points.start === 0 ? 'start' : key === 'outro' && rule.kind === 'tail' ? 'end' : null;
    const suggestions = Object.fromEntries(ENDPOINTS.filter(part => points[part] === undefined)
      .map(part => [part, suggestion(part)]));
    const suggestedPart = key === 'intro' ? 'end' : 'start';
    const showSuggestion = !raw[suggestedPart]?.trim() && present(suggestions[suggestedPart]);
    const suggestionText = showSuggestion ? t('editorSuggestion', {
      field: t(suggestedPart === 'end' ? 'timeEnd' : 'timeStart'), time: formatTime(suggestions[suggestedPart]),
      next: t(key === 'intro' ? 'setupIntro' : 'setupOutro'),
    }) : '';
    if (suggestionNote.textContent !== suggestionText) suggestionNote.textContent = suggestionText;
    const known = ENDPOINTS.filter(part => !Object.hasOwn(raw, part)).map(part => points[part])
      .filter(value => present(value) && value >= 0 && value <= d);
    const reach = key === 'intro' ? Math.max(0, ...known) : d - Math.min(d, ...known);
    const width = Math.min(d, Math.max(span, Math.ceil(reach / 60) * 60));
    const range = !d ? [0, 1] : key === 'intro' ? [0, width] : [d - width, d];
    hint.textContent = d ? t(key === 'intro' ? 'frontWindow' : 'endWindow', {time: formatTime(width)}) : t('durationPendingShort');
    track.update({range, ...points, suggestions, anchor, locked, invalid: Boolean(issue)});
    if (tailStatus && match) {
      if (tailStatus.textContent !== match.text) tailStatus.textContent = match.text;
      tailStatus.parentElement.dataset.state = issue ? 'error' : match.state;
      matchLength.hidden = !reusable;
      matchLength.disabled = locked;
      const label = reusable ? t('tailMatchLength', {time: formatTime(reusable.seconds)}) : '';
      if (matchLength.textContent !== label) matchLength.textContent = label;
    }
    const localized = localizeIssue(issue);
    if (error.textContent !== localized) error.textContent = localized;
    error.hidden = !issue;
    for (const part of ENDPOINTS) {
      const input = inputs[part];
      input.disabled = locked;
      input.setAttribute('aria-invalid', String(Boolean(issue)));
      const point = match?.interval?.[part] ?? (part === 'end' && anchor === 'end' ? undefined : points[part]);
      const value = raw[part] ?? (d && present(point) && point >= 0 ? (part === anchor && anchor === 'end' ? 'End' : formatTime(point)) : '');
      if (input.value !== value) input.value = value;
      const suggested = suggestions[part];
      const description = [error.id, key === 'outro' && 'vas-tail-match', key === 'outro' && part === 'end' && 'vas-tail-help',
        showSuggestion && part === suggestedPart && suggestionNote.id].filter(Boolean).join(' ');
      if (input.getAttribute('aria-describedby') !== description) input.setAttribute('aria-describedby', description);
      input.placeholder = part === 'end' && anchor === 'end' ? 'End' : present(suggested) ? formatTime(suggested) : t('timePlaceholder');
      input.parentElement.dataset.endpointState = part === 'start' && match?.calculated && !Object.hasOwn(raw, part)
        ? 'calculated' : part === anchor ? 'bound-' + part : present(suggested) ? 'suggested' : '';
      const resetAvailable = !(key === 'intro' && part === 'start' && rule.kind === 'fixed' &&
        points.start === 0 && !Object.hasOwn(raw, part));
      clears[part].disabled = locked;
      clears[part].hidden = locked || !value.trim() || !resetAvailable || part === 'end' && anchor === 'end' && value === 'End';
    }
    for (const part of ENDPOINTS) {
      const label = inputs[part].previousElementSibling;
      const boundary = t(part === 'start' ? 'timeStart' : 'timeEnd');
      label.textContent = boundary;
      inputs[part].setAttribute('aria-label', t('inputAria', {name: name(), boundary}));
      const clear = clears[part];
      const clearLabel = key === 'intro' && part === 'start' ? t('resetIntroStart') :
        key === 'outro' && part === 'end' ? t('resetOutroEnd') : t('clearTime', {name: name(), boundary});
      clear.title = clearLabel;
      clear.setAttribute('aria-label', clearLabel);
    }
    takeStart.textContent = t('markCurrentStart');
    takeEnd.textContent = t('markCurrentEnd');
    preview.textContent = t(key === 'intro' ? 'previewIntroEnd' : 'previewOutroStart');
    disclosure.textContent = t('positionCalibration', {name: name()});
    if (tailStatus) {
      row.querySelector('#vas-tail-help').textContent = t('tailHelp');
      durationInput.previousElementSibling.textContent = t('outroDuration');
      durationInput.placeholder = t('timePlaceholder');
      durationChoices.firstElementChild.textContent = t('otherOutroDurations');
      const canReadStoredLength = present(match?.storedLength) && match.storedLength > 0;
      durationInput.readOnly = locked || !present(points.end);
      durationInput.disabled = durationInput.readOnly && !canReadStoredLength;
      durationChoices.hidden = durationInput.readOnly || !durationChoices.lastElementChild.childElementCount;
      durationInput.setAttribute('aria-invalid', String(Boolean(issue)));
      const seconds = rule.kind === 'tail' ? rule.seconds : subtractTimes(points.end, points.start);
      const formatted = Number.isInteger(seconds) ? formatTime(seconds) : String(seconds);
      const value = raw.duration ?? ((match?.interval || canReadStoredLength) && !issue ? formatted : '');
      if (durationInput.value !== value) durationInput.value = value;
    }
    takeStart.disabled = takeEnd.disabled = locked || !canMark;
    preview.disabled = locked || !canPreview;
  }
  return {
    render,
    dispose: track.dispose,
    reset() { raw = {}; details.open = false; if (durationChoices) durationChoices.open = false; },
    clear(part) { delete raw[part]; delete raw.duration; },
    draftState() { return {raw: {...raw}, expanded: details.open}; },
    restoreDraft(state) { raw = {...state.raw}; details.open = state.expanded; },
  };
}
