import {validateWebFlowTaskIntentV2, WEBFLOW_TASK_INTENT_V2_PROTOCOL} from './task-intent-contract.js';

function checkSize(text) {
  if (typeof text !== 'string' || text.length > 4096 || !text.isWellFormed() ||
      new TextEncoder().encode(text).length > 16384) throw new Error('超过限额或含无效 Unicode');
}

function invalid(index, reason) {
  throw new Error('第 ' + (index + 1) + ' 行：' + reason);
}

function scalar(value, index) {
  if (value === 'true' || value === 'false') return value === 'true';
  if (/^(?:0|-?[1-9]\d*)$/u.test(value) && Number.isSafeInteger(Number(value))) return Number(value);
  if (/^'(?:[^']|'')*'$/u.test(value)) return value.slice(1, -1).replaceAll("''", "'");
  if (value.startsWith('"')) {
    try {
      const decoded = JSON.parse(value);
      if (decoded.isWellFormed()) return decoded;
    } catch { /* Give the editor line number below. */ }
  }
  if (/^[a-zA-Z_][a-zA-Z0-9._:-]*$/u.test(value) && !/^(?:null|true|false|yes|no|on|off)$/iu.test(value)) return value;
  invalid(index, '请使用引号文本、标识符、布尔值或安全整数');
}

function readForm(text) {
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop();
  const unsafe = lines.findIndex(line => /[\u0000-\u001f\u007f]/u.test(line));
  if (unsafe >= 0) invalid(unsafe, '控制字符请用 JSON 转义');
  const form = Object.create(null);
  let inParams = false;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i]) continue;
    const match = /^(  )?([A-Za-z][A-Za-z0-9_]{0,39}):(?: +([^ ].*?))? *$/u.exec(lines[i]);
    if (!match) invalid(i, '请检查键名、冒号和缩进');
    const [, indent, key, raw] = match;
    if (indent && !inParams) invalid(i, '仅 params 下可缩进两格');
    if (!indent && !['candidateId', 'scriptId', 'params', 'returnMode'].includes(key)) invalid(i, '未知字段');
    const target = indent ? form.params : form;
    if (Object.hasOwn(target, key)) invalid(i, '重复字段');
    if (!indent) inParams = key === 'params';
    if (!indent && inParams) {
      if (raw !== undefined) invalid(i, 'params 必须分行填写');
      form.params = {};
    } else if (indent && (raw === '|' || raw === '|-')) {
      const block = [];
      while (i + 1 < lines.length && (lines[i + 1] === '' || lines[i + 1].startsWith('    '))) {
        block.push(lines[++i].slice(4));
      }
      if (!block.at(-1)) invalid(i, '空块或多余末尾换行请用 JSON 转义');
      target[key] = block.join('\n') + (raw === '|' ? '\n' : '');
    } else {
      if (raw === undefined) invalid(i, '缺少值');
      target[key] = scalar(raw, i);
    }
  }
  if (Object.keys(form).length !== 4) invalid(lines.length, '需要 candidateId、scriptId、params、returnMode');
  return {protocol: WEBFLOW_TASK_INTENT_V2_PROTOCOL, candidateId: form.candidateId,
    taskId: form.scriptId, args: form.params, returnMode: form.returnMode};
}

export function previewTask(text, format) {
  checkSize(text);
  if (!['yaml', 'json'].includes(format)) throw new Error('请选择 YAML 或 V2 JSON');
  const input = format === 'yaml' ? readForm(text) : validateWebFlowTaskIntentV2(text);
  const json = JSON.stringify(input);
  checkSize(json);
  const intent = validateWebFlowTaskIntentV2(json);
  if (!intent.returnMode) throw new Error('新任务需要显式 returnMode');
  if (Object.entries(input.args).some(([key, value]) => !Object.is(value, intent.args[key]))) {
    throw new Error('参数回解不一致');
  }
  checkSize(JSON.stringify(intent));
  return {json, intent};
}

export function taskForm(intent) {
  const lines = ['candidateId: ' + JSON.stringify(intent.candidateId), 'scriptId: ' + JSON.stringify(intent.taskId), 'params:'];
  for (const [key, value] of Object.entries(intent.args)) lines.push('  ' + key + ': ' + JSON.stringify(value));
  lines.push('returnMode: ' + intent.returnMode);
  const text = lines.join('\n');
  previewTask(text, 'yaml');
  return text;
}
