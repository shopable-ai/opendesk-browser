import {compileRegex} from './regex.js';

export const STORAGE_KEY = 'rules';
export const PAGE_STATUS_OPERATION = 'rules.status';
export const LIMITS = Object.freeze({rules: 20, regex: 8, find: 160, replace: 240, name: 60,
  text: 2048, output: 8192, bytes: 8192, sites: 32});
const encoder = new TextEncoder();
const hostLabel = /^[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?$/;

export const emptyConfig = () => ({enabled: true, pausedHosts: [], rules: []});

export function normalizeHostname(input) {
  if (typeof input !== 'string' || !input || input.length > 253 || /[\x00-\x20\x7f\/%@?#\\]/u.test(input)) return '';
  const ipv6 = input.startsWith('[') && input.endsWith(']');
  if (!ipv6 && input.includes(':')) return '';
  try {
    const host = new URL('https://' + input).hostname;
    const labels = (host.endsWith('.') ? host.slice(0, -1) : host).split('.');
    return (ipv6 || (host.length <= 253 && labels.every(label => hostLabel.test(label)))) ? host : '';
  } catch { return ''; }
}

function invalid(field, message) {
  throw Object.assign(new Error(message), {field});
}

export function validateRule(rule) {
  if (!rule || typeof rule !== 'object' || typeof rule.id !== 'string' || !/^[a-z0-9_-]{1,64}$/i.test(rule.id))
    invalid('id', '规则标识无效。');
  const {id, name = '', find, replace, matchType, caseSensitive, enabled, scope, hostname, order} = rule;
  if (typeof name !== 'string' || name.length > LIMITS.name) invalid('name', '规则名称最多 60 个字符。');
  if (typeof find !== 'string' || !find.length || find.length > LIMITS.find) invalid('find', '查找内容须为 1–160 个字符。');
  if (typeof replace !== 'string' || replace.length > LIMITS.replace) invalid('replace', '替换内容最多 240 个字符。');
  if (matchType !== 'literal' && matchType !== 'regex') invalid('matchType', '请选择匹配方式。');
  if (typeof caseSensitive !== 'boolean' || typeof enabled !== 'boolean') invalid('enabled', '规则开关无效。');
  if (scope !== 'all' && scope !== 'hostname') invalid('scope', '请选择应用范围。');
  const host = scope === 'hostname' ? normalizeHostname(hostname) : '';
  if (scope === 'hostname' && !host) invalid('hostname', '该规则需要有效的网站主机名。');
  if (!Number.isSafeInteger(order) || order < 0) invalid('order', '规则顺序无效。');
  if (matchType === 'regex') {
    try { compileRegex(find, caseSensitive); }
    catch (error) { invalid('find', error.message); }
  }
  return {id, name, find, replace, matchType, caseSensitive, enabled, scope, hostname: host, order};
}

export function normalizeConfig(value) {
  if (value == null) return emptyConfig();
  if (typeof value.enabled !== 'boolean' || !Array.isArray(value.pausedHosts) || !Array.isArray(value.rules))
    invalid('config', '规则数据无法读取。');
  if (value.rules.length > LIMITS.rules) invalid('rules', '最多保存 20 条规则。');
  if (value.pausedHosts.length > LIMITS.sites) invalid('pausedHosts', '最多暂停 32 个网站。');
  const hosts = value.pausedHosts.map(normalizeHostname);
  if (hosts.some(host => !host)) invalid('pausedHosts', '已暂停的网站包含无效主机名。');
  const rules = Array.from(value.rules, validateRule).sort((a, b) => a.order - b.order);
  if (new Set(rules.map(rule => rule.id)).size !== rules.length) invalid('id', '规则标识重复。');
  if (rules.filter(rule => rule.matchType === 'regex').length > LIMITS.regex) invalid('rules', '最多保存 8 条正则规则。');
  const config = {enabled: value.enabled, pausedHosts: [...new Set(hosts)].sort(), rules};
  if (encoder.encode(JSON.stringify(config)).length > LIMITS.bytes) invalid('bytes', '规则超过 8 KiB 存储上限，请缩短规则或删除不再使用的规则。');
  return config;
}

function* literalMatches(find, caseSensitive, text) {
  if (caseSensitive) {
    for (let from = 0; from <= text.length - find.length;) {
      const start = text.indexOf(find, from);
      if (start < 0) return;
      from = start + find.length;
      yield {start, end: from, groups: []};
    }
    return;
  }
  const expression = new RegExp(find.replace(/[.*+?^{}()|[\]\\$]/g, '\\$&'), 'giu');
  for (const match of text.matchAll(expression)) yield {start: match.index, end: match.index + match[0].length, groups: []};
}

function appendWithin(output, text, start = 0, end = text.length) {
  if (output.length + end - start > LIMITS.output) invalid('replace', '替换结果超过 8192 个字符。');
  return output + text.slice(start, end);
}

function substitute(output, template, source, {start, end, groups}) {
  let cursor = 0;
  for (const {0: whole, 1: key, index} of template.matchAll(/\$([$&\x60']|[0-9]{1,2})/g)) {
    output = appendWithin(output, template, cursor, index);
    cursor = index + whole.length;
    if (key === '$') output = appendWithin(output, '$');
    else if (key === '&') output = appendWithin(output, source, start, end);
    else if (key === '`') output = appendWithin(output, source, 0, start);
    else if (key === "'") output = appendWithin(output, source, end);
    else {
      const group = groups[Number(key) - 1];
      const first = groups[Number(key[0]) - 1];
      output = appendWithin(output, group ?? (key.length === 2 && first !== undefined ? first + key[1] : whole));
    }
  }
  return appendWithin(output, template, cursor);
}

function makeRule(rule) {
  const regex = rule.matchType === 'regex';
  const match = regex ? compileRegex(rule.find, rule.caseSensitive) : text => literalMatches(rule.find, rule.caseSensitive, text);
  return function* (text) {
    let cursor = 0, count = 0, output = '';
    for (const location of match(text)) {
      if (!location) { yield; continue; }
      output = appendWithin(output, text, cursor, location.start);
      output = regex ? substitute(output, rule.replace, text, location) : appendWithin(output, rule.replace);
      cursor = location.end;
      count++;
      if (count % 64 === 0) yield;
    }
    return {count, text: appendWithin(output, text, cursor)};
  };
}

function complete(steps) {
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}

export function previewRule(rule, text) {
  if (typeof text !== 'string' || text.length > LIMITS.text) invalid('sample', '测试文字最多 2048 个字符。');
  return complete(makeRule(validateRule(rule))(text));
}

export function effectiveRules(config, hostname) {
  const host = normalizeHostname(hostname);
  return config.enabled && host && !config.pausedHosts.includes(host)
    ? config.rules.filter(rule => rule.enabled && (rule.scope === 'all' || rule.hostname === host)) : [];
}

export function compileRuleSteps(effective) {
  const rules = effective.map(makeRule);
  return function* (original) {
    if (!rules.length || original.length > LIMITS.text) return original;
    let text = original;
    for (const [index, rule] of rules.entries()) {
      // An oversized intermediate cannot be used as safe input for later rules.
      if (index && text.length > LIMITS.text) return original;
      try { text = (yield* rule(text)).text; }
      catch (error) { if (error.field === 'replace') return original; throw error; }
      if (index + 1 < rules.length) yield;
    }
    return text;
  };
}

export function compileRules(value, hostname) {
  const steps = compileRuleSteps(effectiveRules(normalizeConfig(value), hostname));
  return original => complete(steps(original));
}
