import {previewTask, taskForm} from '../src/task-intent-editor.js';
import {checkBinding, createSimulation, fence} from './simulation.js';

const el = id => document.getElementById(id);
const source = el('source');
const format = el('format');
const session = document.querySelector('meta[name="test-session"]').content;
const sample = '请核对这两行。\n\n第二行保留  两个空格 🌱';
let last;
let preview;
let ticket;
let redactedLog = [];
const manualLog = el('manual-log');

function log(message, safeMessage = message) {
  el('log-status').textContent = '';
  manualLog.hidden = true;
  manualLog.value = '';
  const list = el('timeline');
  const item = document.createElement('li');
  const prefix = new Date().toLocaleTimeString() + ' 测试 · ';
  item.textContent = prefix + message;
  redactedLog.push(prefix + safeMessage);
  el('copy-log').disabled = false;
  list.append(item);
  list.scrollTop = list.scrollHeight;
  el('messages').scrollTop = el('messages').scrollHeight;
}
const simulate = createSimulation(el('messages'), log);

el('copy-log').onclick = async () => {
  const entries = redactedLog;
  const size = entries.length;
  const text = entries.join('\n');
  if (!text) return;
  manualLog.hidden = true;
  manualLog.value = '';
  try {
    await document.defaultView.navigator.clipboard.writeText(text);
    if (entries === redactedLog && entries.length === size) el('log-status').textContent = '已复制脱敏日志';
  } catch {
    if (entries !== redactedLog || entries.length !== size) return;
    el('log-status').textContent = '自动复制失败，请手动复制下方脱敏日志';
    manualLog.value = text;
    manualLog.hidden = false;
    manualLog.focus();
    manualLog.select();
  }
};

el('clear-log').onclick = () => {
  redactedLog = [];
  el('copy-log').disabled = true;
  manualLog.hidden = true;
  manualLog.value = '';
  for (const id of ['timeline', 'records', 'messages']) el(id).replaceChildren();
  invalidate();
  el('log-status').textContent = '已清理本页日志和审阅';
  if (el('controls').disabled) el('status').textContent = '重启测试已结束，刷新页面可开启新会话';
};

function describeReceipt(receipt) {
  let state = receipt.readbackConfirmed ? '逐字读回已确认' : '等待原证据';
  if (receipt.restartAt === 'before-start') state = 'Controller 启动前已终止';
  if (receipt.restartAt === 'before-readback') state = '已启动，尚未读回，等待原证据';
  if (receipt.restartAt === 'before-persist') state = receipt.workerReadback === true ?
    '已读回，尚未持久化，等待原证据' : '读回待核，等待原证据';
  if (receipt.restartAt === 'after-persist' && receipt.readbackConfirmed === true) state = '读回已持久化，逐字读回已确认';
  const counts = 'Controller 启动 ' + receipt.controllerStarts + ' 次 · 写入 ' + receipt.writes + ' 次 · 发送 ' + receipt.submissions + ' 次';
  const recovery = receipt.restartAt ? ' · 恢复新增启动 ' + receipt.recoveryStarts + ' 次 · 写入 ' +
    receipt.recoveryWrites + ' 次 · 发送 ' + receipt.recoverySubmissions + ' 次' : '';
  return state + ' · ' + counts + recovery;
}

function invalidate() {
  preview = ticket = null;
  el('fixture').disabled = el('send').disabled = true;
  el('receipt').textContent = 'send=false · returnMode=none';
  el('preview').disabled = format.value === 'raw';
  el('inject').disabled = format.value === 'yaml';
  el('wire').textContent = el('decoded').textContent = '';
  el('status').textContent = format.value === 'raw' ? '输入普通文本、引用或完整围栏' : '待校验';
}

function preset(name) {
  const replay = name === '重投';
  const previous = replay || name === '同参新任务';
  const intent = {protocol: 'webflow.task.intent.v2', candidateId: 'wf-' + crypto.randomUUID(),
    taskId: 'chatgpt.conversation.create', args: {prompt: sample, send: false}, returnMode: 'none'};
  if (previous && last) intent.args = last.args;
  if (name === '多行草稿乙') intent.args.prompt = '核对乙\n只列差异';
  if (name === '风险清单') intent.args.prompt = '只列风险';
  if (replay && last) intent.candidateId = last.candidateId;
  if (name === '未知脚本') intent.taskId = 'unknown.task';
  if (name === '错类型') intent.args.send = 'false';
  const json = JSON.stringify(intent);
  el('stream').checked = name === '流式改稿';
  if (name === '多围栏') {
    format.value = 'raw';
    source.value = fence(json) + '\n' + fence(json);
  } else if (['未知脚本', '错类型', '重复键'].includes(name)) {
    format.value = 'json';
    source.value = name === '重复键' ? json.replace('"send":false', '"send":true,"send":false') : json;
  } else {
    format.value = 'yaml';
    source.value = taskForm(intent).replace('prompt: ' + JSON.stringify(sample), 'prompt: |-\n    请核对这两行。\n\n    第二行保留  两个空格 🌱');
  }
  invalidate();
  if (previous && !last) {
    source.value = '';
    el('status').textContent = '尚无准入记录，请先发送一条模拟任务';
  }
}

for (const name of ['多行草稿', '多行草稿乙', '风险清单', '同参新任务', '重投', '未知脚本', '错类型', '重复键', '流式改稿', '多围栏']) {
  const button = document.createElement('button');
  button.textContent = name;
  button.onclick = () => preset(name);
  el('presets').append(button, ' ');
}
preset('多行草稿');
source.oninput = el('stream').onchange = el('restart').onchange = invalidate;
format.onchange = () => {
  const old = preview;
  invalidate();
  if (!old) return;
  try {
    if (format.value === 'yaml') source.value = taskForm(old.intent);
    else source.value = format.value === 'json' ? old.json : fence(old.json);
  } catch (error) { el('status').textContent = error.message; }
};
el('preview').onclick = () => {
  invalidate();
  try {
    const result = previewTask(source.value, format.value);
    checkBinding(result.intent);
    preview = {...result, original: source.value, format: format.value};
    el('wire').textContent = fence(result.json);
    el('decoded').textContent = result.intent.args.prompt.replaceAll(' ', '·').replaceAll('\n', '↵\n');
    el('status').textContent = '逐值回解一致 · 空格显示为 ·，换行显示为 ↵';
    el('send').disabled = false;
  } catch (error) { el('status').textContent = error.message; }
};

async function post(path, body) {
  const response = await fetch(path, {method: 'POST', credentials: 'omit', redirect: 'error', body,
    headers: {'Content-Type': 'application/json', 'X-Test-Session': session}});
  if (!response.ok) throw new Error('测试请求被拒或会话过期，请刷新开启新会话');
  return response.json();
}

async function submit(event) {
  if (!event.isTrusted || el('controls').disabled) return;
  const negative = event.currentTarget === el('inject');
  if (negative ? format.value === 'yaml' : !preview) return;
  if (!negative && (source.value !== preview.original || format.value !== preview.format)) return invalidate();
  const raw = negative ? (format.value === 'json' ? fence(source.value) : source.value) : fence(preview.json);
  if (raw.length > 16384) return log('回复超限');
  el('controls').disabled = el('fixture').disabled = el('clear-log').disabled = true;
  ticket = null;
  try {
    const json = await simulate(raw, el('stream').checked);
    if (negative) return log('负例通过校验，已在准入前停止');
    if (json !== preview.json) return log('终稿与预览不符');
    const restart = el('restart');
    const result = await post(restart.value ? '/admit/' + restart.value : '/admit', json);
    log(result.status, ['模拟准入', '候选改参拒绝', '重投'].includes(result.status) ? result.status : '准入状态待核');
    if (result.receipt) {
      el('receipt').textContent = '原请求 ' + result.receipt.requestId + ' · 新增执行 0 次';
      log('仅查看原回执 · ' + result.receipt.requestId, '仅查看原回执');
    }
    if (result.ticket) {
      last = preview.intent;
      ticket = result.ticket;
      el('fixture').disabled = false;
      el('receipt').textContent = restart.selectedOptions[0].text + ' · 仅拟稿一次 · 120 秒内有效';
    }
  } catch (error) { log(error instanceof TypeError ? '测试服务不可用' : error.message, '模拟请求停止'); }
  finally { el('controls').disabled = el('clear-log').disabled = false; }
}
el('send').onclick = el('inject').onclick = submit;
el('fixture').onclick = async event => {
  if (!event.isTrusted || !ticket) return;
  if (source.value !== preview.original || format.value !== preview.format) return invalidate();
  const approveOnce = ticket;
  const restart = el('restart').value !== '';
  ticket = null;
  el('fixture').disabled = el('controls').disabled = el('clear-log').disabled = true;
  try {
    const receipt = await post('/fixture', JSON.stringify({approveOnce}));
    const detail = document.createElement('details');
    const label = document.createElement('summary');
    const record = document.createElement('pre');
    label.textContent = (receipt.restartAt ? '重启 · ' + receipt.execution :
      '测试窗口 ' + receipt.windowId + ' · 后台 B ' + receipt.tabId + ' · 历史 ' + receipt.historyCount + ' 条') +
      ' · ' + receipt.requestId.slice(0, 8);
    record.textContent = JSON.stringify(receipt, null, 2);
    detail.append(label, record);
    el('records').prepend(detail);
    const summary = describeReceipt(receipt);
    el('receipt').textContent = summary;
    log(summary);
    if (receipt.historyPersistence === 'not-available') log('跨会话页面归属待核，历史面板已隐藏结果正文');
  } catch {
    el('receipt').textContent = '夹具无回执，待核原记录';
    log('夹具无回执，待核原记录');
  } finally {
    el('clear-log').disabled = false;
    el('controls').disabled = restart;
    if (restart) {
      el('status').textContent = '重启测试已结束，刷新页面可开启新会话';
      log('原测试会话已失效，刷新页面可开启新会话');
    }
  }
};
