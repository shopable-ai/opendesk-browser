import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {previewTask, taskForm} from '../src/task-intent-editor.js';
import {createSimulation, fence, checkBinding} from '../dev/simulation.js';
import {simulationServer} from '../dev/server.mjs';

const yaml = 'candidateId: test-demo\nscriptId: chatgpt.conversation.create\nparams:\n  prompt: |-\n    一  🌱\n\n     二  \n  send: false\nreturnMode: none';
const {json, intent} = previewTask(yaml, 'yaml');
const duplicate = json.replace('"send":false', '"s\\u0065nd":true,"send":false');

test('UI17 round trip preserves literal whitespace and final LF', () => {
  assert.equal(intent.args.prompt, '一  🌱\n\n 二  ');
  assert.equal(previewTask(yaml.replace('|-', '|'), 'yaml').intent.args.prompt, intent.args.prompt + '\n');
  assert.deepEqual(previewTask(taskForm(intent), 'yaml').intent, previewTask(json, 'json').intent);
  assert.throws(() => previewTask(duplicate, 'json'), /重复/);
  assert.throws(() => previewTask(yaml + '\nparams:', 'yaml'), /第 10 行/);
  assert.throws(() => previewTask(yaml.padEnd(4097), 'yaml'));
  for (const raw of ['null', '-0', '1e1', '01', '9007199254740992', '&foo', '*foo', '>', '2026-12-01', '{}']) {
    assert.throws(() => previewTask(yaml.replace('false', raw), 'yaml'), /第 8 行/);
  }
  for (const raw of ['"false"', 'true']) {
    assert.throws(() => checkBinding(previewTask(yaml.replace('false', raw), 'yaml').intent));
  }
});

test('UI17 presets only populate the editor and synthetic clicks cannot dispatch', async t => {
  const {window} = new JSDOM(await readFile(new URL('../dev/index.html', import.meta.url), 'utf8'));
  const {document} = window;
  t.after(() => {
    delete globalThis.document;
    window.close();
  });
  globalThis.document = document;
  await import('../dev/page.js');
  const el = id => document.getElementById(id);
  const presets = document.querySelectorAll('#presets button');
  assert.equal(presets.length, 10);
  for (const preset of presets) {
    preset.click();
    if (['同参新任务', '重投'].includes(preset.textContent)) {
      assert.equal(el('source').value, '');
      assert.match(el('status').textContent, /尚无准入记录/);
    } else assert.ok(el('source').value);
    assert.equal(el('send').disabled, true);
    el('inject').click();
  }
  presets[0].click();
  el('preview').click();
  assert.equal(el('send').disabled, false);
  el('send').click();
  const wire = el('wire').textContent;
  el('format').value = 'json';
  el('format').dispatchEvent(new window.Event('change'));
  assert.equal(fence(el('source').value), wire);
  el('preview').click();
  el('source').dispatchEvent(new window.Event('input'));
  assert.equal(el('wire').textContent, '');
  assert.equal(el('send').disabled, true);
  assert.equal(el('messages').childElementCount, 0);
  assert.equal(el('timeline').childElementCount, 0);
});

test('UI18 only the unique completed DOM reply reaches test binding', async () => {
  const {window} = new JSDOM('<main></main>');
  const root = window.document.querySelector('main');
  const events = [];
  const submit = createSimulation(root, event => events.push(event), 1);
  assert.equal(await submit(fence(json), true), json);
  assert.equal(events.filter(event => event.includes('候选 0')).length, 2);
  assert.equal(events.filter(event => event.includes('eligible')).length, 1);
  assert.equal(root.querySelector('code').textContent, json);
  assert.equal(root.querySelectorAll('article').length, 2);
  for (const [raw, reason] of [['普通文本', /发现/], ['> ' + fence(json).replaceAll('\n', '\n> '), /发现/],
    [fence(json) + '\n' + fence(json), /唯一性/], [fence(duplicate), /解析停止/],
    [fence(json.replace('false', '"false"')), /测试校验/], [fence(json.replace(intent.taskId, 'unknown')), /未知脚本/]]) {
    await assert.rejects(submit(raw, false), reason);
  }
  assert.equal(events.filter(event => event.startsWith('测试绑定')).length, 1);
  assert.ok(!events.join('').includes(intent.candidateId));
  window.close();
});

test('UI18 independent fences survive quotes and CRLF, embedded examples stay inert', async t => {
  const {window} = new JSDOM('<main></main>');
  t.after(() => window.close());
  const root = window.document.querySelector('main');
  const submit = createSimulation(root, () => {});
  const block = fence(json);
  for (const marker of ['~~~~', '\x60'.repeat(4)]) {
    await assert.rejects(submit(marker + 'text\n' + block + '\n' + marker), /发现/);
  }
  assert.equal(await submit('> 引用\n\n' + block.replaceAll('\n', '\r\n')), json);
  assert.equal(root.lastChild.dataset.talvtTurnState, 'complete');
  assert.equal(root.lastChild.querySelector('blockquote').textContent, '> 引用');
  assert.equal(root.lastChild.querySelector('pre code').textContent, json);
  for (const invalid of [{protocol: 'webflow.task.intent.v1'}, {protocol: 'webflow.task.intent.v3'},
    {targetUrl: 'https://example.org/'}, {returnMode: undefined}, {returnMode: 'draft'}, {returnMode: 'send'},
    {args: {prompt: 'x'}}, {args: {...intent.args, send: true}}, {args: {...intent.args, model: 'x'}}]) {
    await assert.rejects(submit(fence(JSON.stringify({...intent, ...invalid}))), /解析停止|测试校验/);
  }
});

test('isolated loopback rejects foreign requests, duplicates, stale and concurrent approvals', async t => {
  const calls = [];
  const receipt = {jobId: 'job', requestId: 'request', runId: 'run', resultId: 'result', readbackConfirmed: true,
    controllerStarts: 1, writes: 1, submissions: 0};
  let time = 0;
  const server = simulationServer({now: () => time, fixture: async args => {
    calls.push(args);
    return {...receipt, private: 'hidden'};
  }});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const page = await fetch(origin, {headers: {'sec-fetch-site': 'none', 'sec-fetch-dest': 'document'}});
  const id = (await page.text()).match(/name="test-session" content="([^"]+)"/u)[1];
  const headers = {'sec-fetch-site': 'same-origin', origin, 'x-test-session': id, 'content-type': 'application/json'};
  const post = (path, body, extra) => fetch(origin + path, {method: 'POST', headers: {...headers, ...extra}, body});
  for (const path of ['/page.js', '/simulation.js', '/src/task-intent-editor.js', '/src/task-intent-contract.js',
    '/src/native-agent/chatgpt-task-discovery.js', '/src/native-agent/webflow-v2-entry.js',
    '/projects/webflow/src/task-intent-contract.js', '/trusted/chatgpt-conversation-route.js']) {
    assert.equal((await fetch(origin + path, {headers})).status, 200);
  }
  assert.equal((await post('/admit', json, {origin: 'https://example.org'})).status, 403);
  assert.equal((await post('/admit', duplicate)).status, 400);
  assert.equal((await post('/admit', json.replace('false', 'true'))).status, 400);
  for (const invalid of [{returnMode: 'send'}, {returnMode: undefined}, {taskId: 'baidu.search.top3'},
    {args: {...intent.args, phase: 'prepare'}}, {args: {...intent.args, prompt: ' '.repeat(10)}}]) {
    assert.equal((await post('/admit', JSON.stringify({...intent, ...invalid}))).status, 400);
  }
  assert.equal((await post('/admit/unsupported', json)).status, 403);
  assert.equal((await post('/fixture', '{}')).status, 403);
  const {ticket} = await (await post('/admit', json)).json();
  assert.ok(ticket);
  assert.equal(calls.length, 0);
  const approve = () => post('/fixture', JSON.stringify({approveOnce: ticket}));
  assert.equal((await post('/fixture', JSON.stringify({approveOnce: ticket, send: true}))).status, 403);
  const other = await fetch(origin, {headers: {'sec-fetch-site': 'none', 'sec-fetch-dest': 'document'}});
  const otherId = (await other.text()).match(/name="test-session" content="([^"]+)"/u)[1];
  assert.equal((await post('/fixture', JSON.stringify({approveOnce: ticket}), {'x-test-session': otherId})).status, 403);
  assert.equal(calls.length, 0);
  const responses = await Promise.all([approve(), approve()]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 403]);
  assert.deepEqual(await responses.find(r => r.ok).json(), receipt);
  assert.deepEqual(calls, [{prompt: intent.args.prompt, candidateId: intent.candidateId}]);
  assert.deepEqual(await (await post('/admit', json)).json(), {status: '重投', receipt});
  assert.deepEqual(await (await post('/admit', json.replace('一', '三'))).json(), {status: '候选改参拒绝'});
  const next = await (await post('/admit', json.replace('test-demo', 'test-next'))).json();
  assert.ok(next.ticket);
  time = 120000;
  assert.equal((await post('/fixture', JSON.stringify({approveOnce: next.ticket}))).status, 403);
  time = 900000;
  assert.equal((await post('/admit', json)).status, 403);
  assert.equal(calls.length, 1);
});

test('UI19 a simulated restart closes the entire old session, including unused admission rights', async t => {
  const server = simulationServer({fixture: async ({restartAt}) => ({source: 'fixture', restartAt,
    jobId: 'job', requestId: 'request', status: 'revoked', controllerStarts: 0, writes: 0, submissions: 0,
    recoveryStarts: 0, recoveryWrites: 0, recoverySubmissions: 0})});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const page = await fetch(origin, {headers: {'sec-fetch-site': 'none', 'sec-fetch-dest': 'document'}});
  const id = (await page.text()).match(/name="test-session" content="([^"]+)"/u)[1];
  const headers = {'sec-fetch-site': 'same-origin', origin, 'x-test-session': id, 'content-type': 'application/json'};
  const post = (path, body) => fetch(origin + path, {method: 'POST', headers, body});
  const {ticket} = await (await post('/admit/before-start', json)).json();
  const approval = JSON.stringify({approveOnce: ticket});
  const result = await (await post('/fixture', approval)).json();
  assert.equal(result.status, 'revoked');
  assert.equal(result.writes, 0);
  assert.equal((await post('/fixture', approval)).status, 403);
  assert.equal((await post('/admit', json.replace('test-demo', 'test-fresh'))).status, 403);
});

test('simulator copies only redacted events, falls back to selection and clears views without resetting replay', async t => {
  const {window} = new JSDOM(await readFile(new URL('../dev/index.html', import.meta.url), 'utf8'));
  globalThis.document = window.document;
  t.after(() => { delete globalThis.document; window.close(); });
  await import('../dev/page.js?log-controls');
  const el = id => window.document.getElementById(id);
  assert.ok(el('copy-log') && el('clear-log'));
  const calls = [];
  const receipt = {jobId: 'private-job', requestId: 'private-request', runId: 'private-run', resultId: 'private-result',
    controllerStarts: 1, writes: 1, submissions: 2, readbackConfirmed: true, historyCount: 1};
  t.mock.method(globalThis, 'fetch', async path => {
    calls.push(path);
    const result = path === '/fixture' ? receipt : calls.length === 1 ?
      {status: '模拟准入', ticket: 'private-ticket'} : {status: '重投', receipt};
    return {ok: true, json: async () => result};
  });
  const send = async () => {
    el('preview').click();
    await el('send').onclick({currentTarget: el('send'), isTrusted: true});
  };
  el('format').value = 'json';
  el('source').value = json;
  await send();
  await el('fixture').onclick({isTrusted: true});
  assert.match(el('receipt').textContent, /启动 1 次.*写入 1 次.*发送 2 次/);
  let copied;
  const clipboard = {writeText: async text => { copied = text; }};
  Object.defineProperty(window.navigator, 'clipboard', {value: clipboard});
  await el('copy-log').onclick();
  assert.match(copied, /发送 2 次/);
  assert.doesNotMatch(copied, /private-|test-demo|SESSION_ID|🌱|prompt|approveOnce/);
  clipboard.writeText = async () => { throw Error('denied'); };
  await el('copy-log').onclick();
  assert.equal(el('manual-log').hidden, false);
  assert.equal(el('manual-log').value, copied);
  assert.equal(el('manual-log').selectionEnd, copied.length);
  el('clear-log').click();
  assert.equal(el('manual-log').value, '');
  for (const id of ['timeline', 'records', 'messages', 'wire', 'decoded']) assert.equal(el(id).textContent, '');
  assert.deepEqual(calls, ['/admit', '/fixture']);
  [...el('presets').children].find(button => button.textContent === '重投').click();
  await send();
  assert.equal(el('fixture').disabled, true);
  assert.match(el('receipt').textContent, /原请求 private-request/);
  assert.equal(el('log-status').textContent, '');
  assert.deepEqual(calls, ['/admit', '/fixture', '/admit']);
});

test('simulator projects per-round counts and four interrupted drafts without re-execution', {timeout: 90000}, async t => {
  const server = simulationServer();
  t.after(() => server.emit('close'));
  // Exercise the request handler entirely in memory, without opening a port.
  server.address = () => ({port: 12345});
  const host = '127.0.0.1:12345';
  async function request(url, session, body = '') {
    const headers = {host, origin: 'http://' + host, 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'document',
      'x-test-session': session, 'content-type': 'application/json', 'content-length': Buffer.byteLength(body)};
    const req = {method: session ? 'POST' : 'GET', url, headers, setEncoding() {}, async *[Symbol.asyncIterator]() { yield body; }};
    const res = {setHeader() {}, writeHead(status) { this.status = status; }, end(data) { this.body = data; }};
    await server.listeners('request')[0](req, res);
    assert.equal(res.status, 200);
    return session ? JSON.parse(res.body) : res.body.match(/name="test-session" content="([^"]+)"/u)[1];
  }
  async function run(session, checkpoint = '') {
    const input = JSON.stringify({...intent, candidateId: 'wf-' + crypto.randomUUID()});
    const {ticket} = await request(checkpoint ? '/admit/' + checkpoint : '/admit', session, input);
    const receipt = await request('/fixture', session, JSON.stringify({approveOnce: ticket}));
    assert.doesNotMatch(JSON.stringify(receipt), /🌱|prompt|ticket|candidateId|approveOnce/);
    assert.equal(receipt.submissions, 0);
    assert.equal(receipt.controllerStarts, checkpoint === 'before-start' ? 0 : 1);
    assert.equal(receipt.writes, receipt.controllerStarts);
    assert.equal(receipt.readbackConfirmed, !checkpoint || checkpoint === 'after-persist' ? true : null);
    const {controllerStarts, writes, submissions, workerReadback, readbackConfirmed,
      recoveryStarts, recoveryWrites, recoverySubmissions} = receipt;
    t.diagnostic(JSON.stringify({checkpoint: checkpoint || 'normal', controllerStarts, writes, submissions,
      workerReadback, readbackConfirmed, recoveryStarts, recoveryWrites, recoverySubmissions}));
    return receipt;
  }
  const session = await request('/');
  for (const count of [1, 2]) assert.equal((await run(session)).historyCount, count);
  const html = await readFile(new URL('../dev/index.html', import.meta.url), 'utf8');
  for (const [point, label] of [['before-start', '启动前已终止'], ['before-readback', '尚未读回，等待原证据'],
    ['before-persist', '已读回，尚未持久化，等待原证据'], ['after-persist', '读回已持久化，逐字读回已确认']]) {
    const receipt = await run(await request('/'), point);
    assert.equal(receipt.restartAt, point);
    assert.equal(receipt.workerReadback, point.endsWith('persist') ? true : null);
    assert.deepEqual([receipt.recoveryStarts, receipt.recoveryWrites, receipt.recoverySubmissions], [0, 0, 0]);
    const {window} = new JSDOM(html);
    globalThis.document = window.document;
    const el = id => window.document.getElementById(id);
    const stub = t.mock.method(globalThis, 'fetch', async path => ({ok: true,
      json: async () => path === '/fixture' ? receipt : {status: '模拟准入', ticket: 'private-ticket'}}));
    try {
      await import('../dev/page.js?' + point);
      el('restart').value = point;
      el('preview').click();
      await el('send').onclick({currentTarget: el('send'), isTrusted: true});
      await el('fixture').onclick({isTrusted: true});
      assert.ok(el('receipt').textContent.includes(label), el('receipt').textContent);
      assert.match(el('receipt').textContent, /恢复新增启动 0 次 · 写入 0 次 · 发送 0 次/);
    } finally {
      stub.mock.restore();
      delete globalThis.document;
      window.close();
    }
  }
});
