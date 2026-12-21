export const RULES_KEY = 'rules.v1';
export const OUTRO_GROUP_SCOPE = 'outro-group';
export const INTRO_GROUP_SCOPE = 'intro-group';
export const PLAYLIST_SCOPE = 'playlist';
export const sharedRuleKind = scope => scope === INTRO_GROUP_SCOPE ? 'intro' : scope === OUTRO_GROUP_SCOPE ? 'outro' : undefined;
const entries = ['intro', 'outro', 'next'];
const keyPattern = /^[a-z0-9][a-z0-9._:-]{0,95}$/i;
export const EMPTY = Object.freeze({series: Object.freeze({})});

const isRecord = value => value !== null && typeof value === 'object' &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const validKey = value => typeof value === 'string' && keyPattern.test(value);
const hasOnly = (obj, keys) => isRecord(obj) && Object.keys(obj).every(key => keys.includes(key));
const validTime = t => Number.isFinite(t) && t >= 0 && t <= Number.MAX_SAFE_INTEGER;
const invalid = () => new TypeError('已保存的连播规则格式不受支持。');
export const isEnabled = rule => rule != null && rule !== false && rule.enabled !== false;
export const hasIyfPlaylist = loc => loc?.seriesKey?.startsWith('iyf:') && loc.iyfPlaylist === true;

export function saveScope(data, context) {
  // Only the local adapter supplies a verified season with a compatible set of episodes.
  return context.seriesKey.startsWith('local:') && context.season &&
    Object.keys(readScope(data, context, 'episode')).length === 0 ? 'series' : 'episode';
}

function cleanScope(rules) {
  if (!hasOnly(rules, entries)) throw invalid();
  const result = {};
  for (const key of entries) {
    if (!Object.hasOwn(rules, key)) continue;
    const rule = rules[key];
    if (key === 'next') {
      if (typeof rule !== 'boolean') throw invalid();
      result[key] = rule;
    } else if (rule === null) result[key] = null;
    else if (rule?.kind === 'fixed' && hasOnly(rule, ['kind', 'start', 'end', 'enabled']) &&
      (!Object.hasOwn(rule, 'enabled') || rule.enabled === false) &&
      validTime(rule.start) && validTime(rule.end) && rule.start < rule.end) {
      result[key] = {kind: 'fixed', start: rule.start, end: rule.end, ...(rule.enabled === false ? {enabled: false} : {})};
    } else if (key === 'outro' && rule?.kind === 'tail' && hasOnly(rule, ['kind', 'seconds', 'enabled']) &&
      (!Object.hasOwn(rule, 'enabled') || rule.enabled === false) && validTime(rule.seconds) && rule.seconds > 0) {
      result[key] = {kind: 'tail', seconds: rule.seconds, ...(rule.enabled === false ? {enabled: false} : {})};
    }
    else throw invalid();
  }
  return result;
}

export function cleanRules(value) {
  if (value == null) return EMPTY;
  if (!hasOnly(value, ['series']) || !Object.hasOwn(value, 'series') || !isRecord(value.series)) throw invalid();
  const series = Object.entries(value.series).map(([key, work]) => {
    if (!validKey(key) || !hasOnly(work, ['defaults', 'episodes', 'intros', 'outros', 'playlist']) || !isRecord(work.episodes)) throw invalid();
    const episodes = Object.fromEntries(Object.entries(work.episodes).map(([episode, rules]) => {
      if (!validKey(episode)) throw invalid();
      return [episode, cleanScope(rules)];
    }));
    const result = {defaults: cleanScope(work.defaults), episodes};
    if (Object.hasOwn(work, PLAYLIST_SCOPE)) {
      if (!key.startsWith('iyf:')) throw invalid();
      const playlist = cleanPlaylist(work.playlist);
      if (Object.keys(playlist).length) result.playlist = playlist;
    }
    for (const [kind, ruleKind] of [['intro', 'fixed'], ['outro', 'tail']]) {
      const field = kind + 's';
      if (!Object.hasOwn(work, field)) continue;
      if (!key.startsWith('iyf:') || !isRecord(work[field])) throw invalid();
      const rules = Object.entries(work[field]).map(([group, rule]) => {
        if (!validKey(group) || rule?.kind !== ruleKind) throw invalid();
        return [group, cleanScope({[kind]: rule})[kind]];
      });
      if (rules.length) result[field] = Object.fromEntries(rules);
    }
    return [key, result];
  });
  return {series: Object.fromEntries(series)};
}

function own(obj, key) { return Object.hasOwn(obj, key) ? obj[key] : undefined; }
function workAt(data, loc) {
  return own(data.series, loc.seriesKey) ?? {defaults: {}, episodes: {}};
}

function cleanPlaylist(rules) {
  const clean = cleanScope(rules);
  if (Object.hasOwn(clean, 'next') || clean.outro?.kind === 'fixed') throw invalid();
  return clean;
}

export function readScope(data, loc, scope) {
  const work = workAt(data, loc);
  if (scope === 'series') return work.defaults;
  if (scope === 'episode') return own(work.episodes, loc.episodeKey) ?? {};
  if (scope === PLAYLIST_SCOPE) return work.playlist ?? {};
  const kind = sharedRuleKind(scope);
  if (kind) {
    const rules = work[kind + 's'], group = loc[kind + 'Group'];
    const rule = rules && validKey(group) && own(rules, group);
    return rule ? {[kind]: rule} : {};
  }
  throw new TypeError('无效规则范围。');
}

// Neither an ordinary page nor an unverified iYF edition proves compatibility.
export const canInheritDefaults = loc => !/^(?:iyf|web):/.test(loc?.seriesKey);

export function inheritedRules(data, loc) {
  if (canInheritDefaults(loc)) return readScope(data, loc, 'series');
  return {
    ...(hasIyfPlaylist(loc) && readScope(data, loc, PLAYLIST_SCOPE)),
    ...readScope(data, loc, INTRO_GROUP_SCOPE), ...readScope(data, loc, OUTRO_GROUP_SCOPE),
  };
}

export function ruleSource(data, loc, kind) {
  if (Object.hasOwn(readScope(data, loc, 'episode'), kind)) return 'episode';
  if (canInheritDefaults(loc)) return Object.hasOwn(readScope(data, loc, 'series'), kind) ? 'series' : 'none';
  const group = kind === 'intro' ? INTRO_GROUP_SCOPE : OUTRO_GROUP_SCOPE;
  if (Object.hasOwn(readScope(data, loc, group), kind)) return group;
  return hasIyfPlaylist(loc) && Object.hasOwn(readScope(data, loc, PLAYLIST_SCOPE), kind) ? PLAYLIST_SCOPE : 'none';
}

export function resolveRules(data, loc) {
  return {...inheritedRules(data, loc), ...readScope(data, loc, 'episode')};
}

export function updateScope(data, loc, scope, rules) {
  if (!validKey(loc?.seriesKey) || !validKey(loc?.episodeKey)) throw new TypeError('无法确定当前作品与剧集。');
  const target = cleanScope(rules);
  const old = workAt(data, loc);
  const work = {...old, episodes: {...old.episodes}};
  const kind = sharedRuleKind(scope);
  if (scope === 'series') work.defaults = target;
  else if (scope === PLAYLIST_SCOPE) {
    if (!hasIyfPlaylist(loc)) throw invalid();
    const playlist = cleanPlaylist(target);
    if (Object.keys(playlist).length) work.playlist = playlist;
    else delete work.playlist;
  }
  else if (kind) {
    const field = kind + 's', group = loc[kind + 'Group'];
    if (!loc.seriesKey.startsWith('iyf:') || !validKey(group) ||
        !Object.keys(target).every(key => key === kind) ||
        Object.hasOwn(target, kind) && target[kind]?.kind !== (kind === 'intro' ? 'fixed' : 'tail')) throw invalid();
    const grouped = {...work[field]};
    if (target[kind]) grouped[group] = target[kind];
    else delete grouped[group];
    if (Object.keys(grouped).length) work[field] = grouped;
    else delete work[field];
  }
  else if (scope !== 'episode') throw new TypeError('无效规则范围。');
  else if (Object.keys(target).length) work.episodes = {...work.episodes, [loc.episodeKey]: target};
  else delete work.episodes[loc.episodeKey];
  const series = {...data.series, [loc.seriesKey]: work};
  if (!Object.keys(work.defaults).length && !Object.keys(work.episodes).length && !work.intros && !work.outros && !work.playlist) delete series[loc.seriesKey];
  return {series};
}

export function applyRuleChanges(data, context, changes) {
  if (!Array.isArray(changes) || !changes.length) throw invalid();
  const episode = readScope(data, context, 'episode');
  const allowSeries = saveScope(data, context) === 'series';
  const verifiedSeason = context.seriesKey.startsWith('local:') && context.season;
  const destinations = new Set();
  for (const change of changes) {
    if (!hasOnly(change, ['field', 'scope', 'op', 'rule', 'group'])) throw invalid();
    const {field, scope, op, group} = change;
    if (!entries.includes(field) || !['set', 'remove'].includes(op) ||
        Object.hasOwn(change, 'rule') !== (op === 'set')) throw invalid();
    const kind = sharedRuleKind(scope);
    if (kind ? field !== kind || !validKey(group) : group !== undefined) throw invalid();
    const allowedScope = kind ? context.seriesKey.startsWith('iyf:') && group === context[kind + 'Group']
      : scope === PLAYLIST_SCOPE ? hasIyfPlaylist(context) && field !== 'next'
      : scope === 'episode' || scope === 'series' && (allowSeries || verifiedSeason && !Object.hasOwn(episode, field));
    if (!allowedScope) {
      throw Object.assign(new TypeError('无效规则范围。'), {code: 'E_RULE_SCOPE'});
    }
    const destination = scope + ':' + field;
    if (destinations.has(destination)) throw invalid();
    destinations.add(destination);
  }

  let candidate = data;
  for (const {field, scope, op, rule} of changes) {
    const rules = {...readScope(candidate, context, scope)};
    if (op === 'set') rules[field] = rule;
    else delete rules[field];
    candidate = updateScope(candidate, context, scope, rules);
  }
  return candidate;
}

// A difference of decimal timestamps needs no more decimal places than its operands.
export function subtractTimes(end, start) {
  if (Number.isInteger(end) && Number.isInteger(start)) return end - start;
  const places = value => {
    const [digits, exponent = 0] = String(value).split('e');
    return (digits.split('.')[1]?.length ?? 0) - Number(exponent);
  };
  const precision = Math.max(0, places(end), places(start));
  const difference = end - start;
  return precision <= 100 ? Number(difference.toFixed(precision)) : difference;
}

export function resolveInterval(rule, duration) {
  if (!isEnabled(rule) || !Number.isFinite(duration) || duration <= 0) return null;
  let start, end;
  if (rule.kind === 'fixed') ({start, end} = rule);
  else if (rule.kind === 'tail') { start = subtractTimes(duration, rule.seconds); end = duration; }
  if (!validTime(start) || !validTime(end) || end > duration || start >= end || (start === 0 && end === duration)) return null;
  return {start, end};
}

export function validateRules(rules, duration) {
  try { cleanScope(rules); } catch { return '请输入有效的时间，开始必须早于结束。'; }
  const labels = {intro: '片头', outro: '片尾'};
  const intervals = [];
  for (const key of ['intro', 'outro']) {
    const rule = rules[key];
    if (!isEnabled(rule)) continue;
    if (!Number.isFinite(duration) || duration <= 0) return '本集时长未知，暂不能启用时间规则。';
    const interval = resolveInterval(rule, duration);
    if (!interval) return labels[key] + '时间超出本集时长，或覆盖了整集。';
    intervals.push(interval);
  }
  const [a, b] = intervals;
  if (b && a.start < b.end && b.start < a.end) return '片头和片尾的区间不能重叠。';
  if (b && Math.min(a.start, b.start) === 0 && Math.max(a.end, b.end) === duration &&
      (a.end === b.start || b.end === a.start)) return '片头和片尾合计会跳过整集。';
  return null;
}

export function validateRuleBatch(before, after, context, changes, duration) {
  for (const {field, scope, op} of changes) {
    if (op !== 'set') continue;
    const problem = validateRules({[field]: readScope(after, context, scope)[field]}, duration);
    if (problem) return problem;
  }

  function validateAggregate(previous, final) {
    const active = {...final};
    for (const field of ['intro', 'outro']) {
      // A saved interval can be unusable on this source without blocking an independent edit.
      if (JSON.stringify(previous[field]) === JSON.stringify(final[field]) && !resolveInterval(final[field], duration)) {
        delete active[field];
      }
    }
    return validateRules(active, duration);
  }

  if (changes.some(({scope}) => scope !== 'episode')) {
    const problem = validateAggregate(inheritedRules(before, context), inheritedRules(after, context));
    if (problem) return problem;
  }
  return validateAggregate(resolveRules(before, context), resolveRules(after, context));
}

// Removing an exception reveals existing data; it does not author or validate it again.
export function validateRuleChange(before, after, context, scope, duration) {
  const previous = readScope(before, context, scope);
  const updated = readScope(after, context, scope);
  const authored = ['intro', 'outro'].filter(key => isEnabled(updated[key]) &&
    JSON.stringify(updated[key]) !== JSON.stringify(previous[key]));
  if (!authored.length) return null;
  if (scope !== 'episode') {
    const problem = validateRules(updated, duration);
    if (problem) return problem;
  }
  const episode = readScope(after, context, 'episode');
  return authored.some(key => scope === 'episode' || !Object.hasOwn(episode, key))
    ? validateRules(resolveRules(after, context), duration) : null;
}
