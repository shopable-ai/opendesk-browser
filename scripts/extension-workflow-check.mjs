#!/usr/bin/env node
// Compare recorded observations only. No product actions, approvals or native verdicts.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const next = {
  PASS: '只保留该项、该层证据，继续核对其余要求。',
  FAIL: '按不符字段定位最早断点，修复后重验受影响项。',
  STALE: '核对入口、候选、轮次与证据层级，重采发生变化的部分。',
  NOT_TESTED: '补齐同次操作的独立观察，缺失不能按成功处理。',
  BLOCKED: '记录缺少的权限或环境，保留其他独立结果。',
  UNKNOWN_EFFECT: '停止重发，先只读核实实际结果，仍不明则保持暂停。'
};
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = x => typeof x === 'string' && x.trim().length > 0;
const scalar = x => text(x) || typeof x === 'boolean' || Number.isSafeInteger(x);
const outcome = (status, fields = []) => ({status, fields, next: next[status]});
function requireInput(ok, message) {
  if (!ok) throw new TypeError(message);
}
// JSON.parse accepts duplicate members. Count key tokens outside strings before
// using its result. Only integer counts are numeric, exact decimals use strings.
export function parseInput(raw) {
  let keys = 0;
  const parsed = JSON.parse(raw, (k,v) => {
    if (record(v)) keys += Object.keys(v).length;
    return v;
  });
  let rawKeys = 0;
  for (const [token] of raw.matchAll(/"(?:[^"\\]|\\.)*"(?:\s*:)?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g)) {
    if (token.startsWith('"')) rawKeys += Number(token.endsWith(':'));
    else requireInput(/^-?\d+$/.test(token) && Number.isSafeInteger(Number(token)), 'Use safe integers or strings');
  }
  requireInput(keys === rawKeys,'Duplicate JSON key');
  return parsed;
}
function validateRule(rule) {
  for (const key of ['context','results']) {
    const expected = rule?.[key];
    requireInput(record(expected) && Object.keys(expected).length > 0 &&
      Object.entries(expected).every(([k, v]) => text(k) && scalar(v)), 'Invalid or empty ' + key);
  }
}

export function judge(rule, obs) {
  validateRule(rule);
  if (obs?.effect === 'unknown') return outcome('UNKNOWN_EFFECT', ['effect']);
  if (obs?.blocked === true) return outcome('BLOCKED', ['blocked']);
  if (!['none','known'].includes(obs?.effect)) return outcome('NOT_TESTED', ['effect']);
  if (Object.hasOwn(obs, 'blocked') && obs.blocked !== false) return outcome('NOT_TESTED', ['blocked']);
  for (const key of ['context','results']) {
    const fields = Object.keys(rule[key]);
    const got = obs[key];
    const known = k => record(got) && Object.hasOwn(got, k) && got[k] != null;
    const wrong = fields.filter(k => known(k) && got[k] !== rule[key][k]);
    const missing = fields.filter(k => !known(k));
    const paths = [...wrong,...missing].map(k => key + '.' + k);
    if (paths.length) {
      const status = wrong.length ? (key === 'context' ? 'STALE' : 'FAIL') : 'NOT_TESTED';
      return {...outcome(status,paths), wrong, missing};
    }
  }
  return outcome('PASS');
}

function index(rows, label, allowEmpty = false) {
  requireInput(Array.isArray(rows) && (allowEmpty || rows.length > 0), 'Missing ' + label);
  const map = new Map();
  for (const row of rows) {
    requireInput(record(row) && text(row.id) && row.id === row.id.trim() && !map.has(row.id),
      'Invalid or duplicate ID in ' + label);
    map.set(row.id,row);
  }
  return map;
}

export function replay(suite) {
  requireInput(suite?.synthetic === true, 'Replay requires synthetic fixtures');
  const rows = [];
  for (const group of index(suite.groups,'groups').values()) {
    for (const item of index(group.examples,'examples').values()) {
      requireInput(Object.hasOwn(next,item.expected) && record(item.observations), 'Invalid example ' + item.id);
      const verdict = judge(group.requires,item.observations);
      rows.push({id:item.id, expected:item.expected, ...verdict, match:verdict.status === item.expected});
    }
  }
  index(rows,'suite');
  return {mode:'synthetic', ok:rows.every(r => r.match), rows};
}

// The independently supplied checklist defines completeness. Missing records stay visible.
export function check(spec, evidence) {
  requireInput(!evidence?.synthetic && !spec?.synthetic, 'Synthetic fixtures require --replay');
  const checks = index(spec?.checks,'checks');
  const records = index(evidence?.records,'records',true);
  const unexpected = [...records.keys()].filter(id => !checks.has(id));
  for (const row of [...checks.values(),...records.values()]) {
    requireInput(!row.synthetic && !row.requires?.synthetic, 'Synthetic row requires --replay');
  }
  const rows = [];
  for (const [id, {requires}] of checks) {
    validateRule(requires);
    for (const field of ['entry','candidate','run','level']) {
      requireInput(text(requires.context[field]),'Missing ' + field + ' in ' + id);
    }
    rows.push({id,...judge(requires,records.get(id))});
  }
  const unknown = [...records.values()].filter(r => r.effect === 'unknown').map(r => r.id);
  return {mode:'record-comparison',ok:!unexpected.length && rows.every(r => r.status === 'PASS'),
    rows, unexpected, unknown, ...(unknown.length ? {stop:next.UNKNOWN_EFFECT} : {})};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode,...files] = process.argv.slice(2);
  const read = file => parseInput(readFileSync(file,'utf8'));
  try {
    let report;
    if (mode === '--replay' && files.length === 1) report = replay(read(files[0]));
    else if (mode === '--check' && files.length === 2) report = check(read(files[0]),read(files[1]));
    else throw new Error('Usage: --replay cases.json | --check spec.json evidence.json');
    console.log(JSON.stringify(report,null,2));
    if (!report.ok) process.exitCode = report.unexpected?.length ? 2 : 1;
  } catch (error) {
    console.error(error.message, '输入无效。存在未核实动作时停止重发。');
    process.exitCode = 2;
  }
}
