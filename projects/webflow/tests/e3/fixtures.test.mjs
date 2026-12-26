// Offline checks only. The tests execute the three JSON scripts against an in-memory
// SDK boundary and the repository's real Gate. They never load or start driver.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext, runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {createTaskAcceptanceStorage} from '../../../../src/development/task-acceptance-storage.js';
import {createChatGPTBridgeTriggerLedger} from '../../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {createChatGPTBackgroundAdapter} from '../../../../src/native-agent/chatgpt-background-adapter.js';
import {readDocumentSubscriptions} from '../../../../src/page-events/installation-subscriptions.js';
import {SIDEBAR_TOOL_STORE} from '../../../../src/ui/sidebar-tools/package.js';
import {TOOL_REVOCATION_EPOCHS_STORE, SIDEBAR_TOOL_ENABLE_STORE} from '../../../../src/ui/sidebar-tools/lifecycle.js';
import release from '../../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json' with {type:'json'};
import {fixtures, task} from './preflight.mjs';
import {localResponse, renderSite, canary, draftUrl} from './native.mjs';
import {inspectLedger} from './observations.mjs';
import {verifyReview, verifySlots, verifySandbox} from './checks.mjs';
import draftRelease from '../../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.4.opendesk-task.json' with {type:'json'};
import {assertReviewableDraft} from '../../trusted/script-bindings.js';
import {matchesDraftCommand} from '../../trusted/chatgpt-conversation-route.js';

test('auto draft requires an exact user command and the reviewed non-sending installation', () => {
  const prompt = '保留  间隔\n第二行';
  const text = 'Web Flow 只拟稿，不发送，不回填。\n' + prompt;
  const {manifest, manifestHash} = draftRelease;
  const installation = {version: manifest.version, manifestHash, contentHash: manifest.program.sourceHash};
  const bound = {taskId: manifest.taskId, targetUrl: 'https://chatgpt.com/', args: {prompt, send:false}, returnMode:'none', installation};
  const eligible = (patch = {}) => assertReviewableDraft({message: {subscriptionEpoch:'current'}, bound: {...bound,...patch}, completeReply:'complete'});
  assert.equal(eligible(), true);
  assert.equal(matchesDraftCommand(text, bound), true);
  for (const value of [prompt, text+' ', text.replace('  ', ' '), '示例：'+text, text.replace('不发送','发送')])
    assert.equal(matchesDraftCommand(value, bound), false);
  for (const patch of [{version:'0.2.3'}, {manifestHash:'changed'}, {contentHash:'changed'}])
    assert.equal(eligible({installation:{...installation,...patch}}), false);
  assert.equal(eligible({targetUrl:'https://example.com/'}),false);
  assert.throws(()=>eligible({args:{prompt,send:true}}));
  assert.throws(()=>eligible({returnMode:'send'}));
});

const packages = await fixtures();
const source = {tabId: 14, documentId: 'document-offline', url: draftUrl + 'c/' + crypto.randomUUID()};
const extensionId = 'a'.repeat(32);
const intents = [1, 2].map(i => ({protocol: 'webflow.task.intent.v2', taskId: task.taskId, candidateId: 'candidate-' + i,
  args: {prompt: '逐字保留 🌱  中文\n\n第 ' + i + ' 轮\n', send: false}, returnMode: 'none'}));

async function runTool(tool, box, operation) {
  const dom = new JSDOM('<main>' + tool.html + '</main>', {runScripts: 'outside-only'});
  try {
    const root = dom.window.document.querySelector('main');
    const request = async (name, args) => {
      const payload = structuredClone(args);
      if (name === 'storage.get') {
        assert.deepEqual(payload, {key: 'observed', withEtag: true});
        return {value: structuredClone(box.value ?? null), etag: String(box.version || 0).padStart(64, '0')};
      }
      if (name === 'storage.set') {
        assert.equal(payload.key, 'observed');
        assert.equal(payload.ifMatch, String(box.version || 0).padStart(64, '0'));
        box.value = payload.value;
        box.version = (box.version || 0) + 1;
        return {saved: true};
      }
      assert.match(name, /^reviewFacts\.(list|read|ack)$/);
      if (name === 'reviewFacts.ack') assert.ok(box.value.includes(payload.eventRef), 'must persist before ACK');
      return operation(name.slice('reviewFacts.'.length), payload);
    };
    dom.window.OpenDeskTool = {root, request};
    await runInContext(tool.js, dom.getInternalVMContext(), {timeout: 1500});
    assert.ok(root.querySelector('#' + tool.id));
    return {count: Number(root.querySelector('#e3-count').textContent), audit: JSON.parse(root.querySelector('#e3-report').textContent),
      state: root.querySelector('#e3-state').textContent};
  } finally { dom.window.close(); }
}

// Adapt the transaction snapshot to the readonly IDB calls made by inspectLedger.
// The production driver uses Chrome's real database directly.
async function project(db) {
  const name = 'opendesk-browser';
  const store = 'commandJournal';
  const [rows, seq] = await db.transaction([store], 'readonly', tx => Promise.all([
    tx.all(store), tx.get(store, 'review-fact-sequence:v1')]));
  const operation = result => {
    const req = {result};
    queueMicrotask(() => req.onsuccess());
    return req;
  };
  const indexedDB = {databases: async () => [{name}], open(id) {
    assert.equal(id, name);
    return operation({close() {}, transaction(_, mode) {
      assert.equal(mode, 'readonly');
      return {objectStore(key) { return {
        getAll: () => operation(key === store ? rows : []),
        get(k) { assert.equal(key, store); assert.equal(k, 'review-fact-sequence:v1'); return operation(seq); }
      }; }};
    }});
  }};
  const view = await runInNewContext('(' + inspectLedger.toString() + ')()', {indexedDB});
  return JSON.parse(JSON.stringify(view));
}

async function setup(t, command = null) {
  const db = createTaskAcceptanceStorage();
  t.after(() => db.close());
  const [,, third] = packages.map(p => p.tool.id);
  const data = {[SIDEBAR_TOOL_STORE]: packages.map(p => p.tool), [SIDEBAR_TOOL_ENABLE_STORE]: {[third]: false},
    [TOOL_REVOCATION_EPOCHS_STORE]: Object.fromEntries(packages.map(p => [p.tool.id, crypto.randomUUID()]))};
  const storage = {get: async () => structuredClone(data), set: async patch => Object.assign(data, structuredClone(patch))};
  const registrations = () => readDocumentSubscriptions({storage: {local: storage}, runtime: {id: extensionId}});
  const initial = await registrations();
  assert.deepEqual(initial.map(r => r.consumerId), packages.slice(0, 2).map(p => p.tool.id));
  data[SIDEBAR_TOOL_ENABLE_STORE][third] = true;
  const all = await registrations();
  assert.deepEqual(all.map(r => r.packageHash), packages.map(p => p.packageHash));
  const appEpoch = crypto.randomUUID();
  const {manifest, manifestHash} = command ? draftRelease : release;
  if (!command) {
    assert.equal(task.manifestHash, manifestHash);
    assert.equal(task.contentHash, manifest.program.sourceHash);
  }
  const installation = {version: manifest.version, scriptId: 'task:' + task.taskId + ':' + manifest.version, manifestHash,
    contentHash: manifest.program.sourceHash, revision: manifest.program.revision, installationId: 'offline-task', generation: 1};
  const ledger = createChatGPTBridgeTriggerLedger({storage, idbStorage: db});
  let observed, owners, reads = 0, checks = 0, closing;
  const adapter = createChatGPTBackgroundAdapter({ledger, captureSource: async () => source,
    captureApplication: async () => Object.assign(() => {}, {installEpoch: appEpoch}), captureListening: async () => () => {},
    captureReviewAudience: async () => ({owners, draftOnly: !!command, witnessId: crypto.randomUUID(), assertCurrent() {}}),
    verifyTaskScope: async () => ({...manifest, installation}), verifyCandidate: async () => command ?
      {...observed, exactDraftCommand: ++reads !== command.mismatch} : observed,
    verifyDraftOnceReady: async row => {
      await adapter.verify(row);
      if (command && ++checks === command.closeAt) closing = ledger.setAutoEnabled(false);
      return () => {};
    }});
  const admit = async index => {
    owners = index ? all : initial;
    const candidateText = JSON.stringify(intents[index]);
    observed = {accountScope: 'account-001', officialUserMessageId: 'official-user-' + index,
      officialAssistantMessageId: 'official-answer-' + index, completeReply: candidateText};
    const response = await adapter.handle({kind: 'auto-task', persistentAuto: true, turnKey: 'turn-' + index,
      answerKey: 'answer-' + index, candidateText}, source);
    if (command) return response;
    return verifyReview(await project(db), intents[index], source, owners.map(o => ({...o, id: o.consumerId})), extensionId);
  };
  const boxes = packages.map(() => ({}));
  const frame = i => {
    const instance = crypto.randomUUID();
    const call = (operation, payload) => ledger.reviewFactOperation({owner: all[i], instance, operation, payload,
      assertCurrent() {}, verify: async row => { await adapter.verify(row); return () => {}; }});
    return {instance, call, run: (fn = call) => runTool(packages[i].tool, boxes[i], fn)};
  };
  return {admit, frame, boxes, ledger, closed: () => closing, snapshot: () => project(db), disconnect: instance => ledger.disconnectReviewFacts(instance)};
}

test('verified draft command reserves just one permit without a standing grant', async t => {
  const f = await setup(t, {}), response = await f.admit(0);
  assert.equal(response.pendingApproval, false);
  assert.match(response.draftHandoffKey, /^[0-9a-f-]{36}$/);
  assert.equal((await f.snapshot()).permits.length, 1);
  assert.deepEqual((await f.ledger.readAutoSettings()).grants, {});
});

for (const mismatch of [1, 2, 3]) test('changed command at witness ' + mismatch + ' requires review', async t => {
  const f = await setup(t, {mismatch});
  assert.equal((await f.admit(0)).pendingApproval, true);
  assert.deepEqual((await f.snapshot()).permits, []);
});

for (const closeAt of [1, 2, 3]) test('shutdown during draft preparation ' + closeAt + ' blocks handoff', async t => {
  const f = await setup(t, {closeAt});
  const response = await f.admit(0).catch(error => {
    assert.equal(error.code, 'E_WEBFLOW_V2_DENIED');
    return null;
  });
  assert.ok(await f.closed());
  assert.ok(!response || response.pendingApproval && !response.draftHandoffKey);
});

test('revoking ChatGPT before any standing grant prevents automatic handoff', async t => {
  const f = await setup(t, {});
  await f.ledger.setAutoEnabled(true);
  await f.ledger.revokeAuto(task.taskId);
  assert.equal((await f.admit(0)).pendingApproval, true);
  assert.deepEqual((await f.snapshot()).permits, []);
});

test('three package scripts handle 1/1/0 then 1/1/1 on the original Gate with independent saved history and receipt sequences', async t => {
  const f = await setup(t);
  const expected = [[], [], []];
  for (const round of [0, 1]) {
    const row = await f.admit(round);
    const counts = [];
    for (const i of [0, 1, 2]) {
      const fresh = round === 0 && i === 2 ? [] : [row.fact.eventRef];
      expected[i].push(...fresh);
      const result = await f.frame(i).run();
      verifySandbox(result, fresh, expected[i], f.boxes[i].value ?? []);
      assert.equal(result.state, '已核对');
      counts.push(result.audit.handled.length);
    }
    assert.deepEqual(counts, round ? [1, 1, 1] : [1, 1, 0]);
    const snapshot = await f.snapshot();
    const slots = verifySlots(snapshot, row, 'ACKED');
    assert.equal(slots.length, round ? 3 : 2);
    assert.ok(slots.every(s => s.receipt.sequence > row.fact.t2 && s.receipt.acceptedAt >= row.createdAt));
    assert.ok(!JSON.stringify(snapshot).includes('credential'));
    for (const i of [0, 1, 2]) verifySandbox(await f.frame(i).run(), [], expected[i], f.boxes[i].value ?? []);
    assert.deepEqual(await f.snapshot(), snapshot);
    for (const corrupt of [s => delete s.receipt, s => s.receipt.sequence++, s => s.receipt.acceptedAt = -1]) {
      const broken = structuredClone(snapshot);
      corrupt(broken.slots.find(s => s.eventRef === row.fact.eventRef));
      assert.throws(() => verifySlots(broken, row, 'ACKED'), assert.AssertionError);
    }
  }
});

test('a durably accepted ACK with a lost response is never handled twice', async t => {
  const f = await setup(t);
  const row = await f.admit(0);
  const first = f.frame(0);
  const lost = await first.run(async (name, args) => {
    const response = await first.call(name, args);
    if (name === 'ack') throw Error('E_LOST');
    return response;
  });
  assert.equal(lost.audit.error, 'E_LOST');
  const history = [row.fact.eventRef];
  assert.deepEqual(lost.audit.handled, history);
  await f.disconnect(first.instance);
  const saved = await f.snapshot();
  assert.equal(saved.slots.filter(s => s.state === 'ACKED' && s.receipt).length, 1);
  verifySandbox(await f.frame(0).run(), [], history, f.boxes[0].value);
  assert.deepEqual(await f.snapshot(), saved);
  verifySandbox(await f.frame(1).run(), history, history, f.boxes[1].value);
  verifySlots(await f.snapshot(), row, 'ACKED');
});

test('in-flight and disconnected UNKNOWN entries remain list-only while a peer settles', async t => {
  const f = await setup(t);
  const row = await f.admit(0);
  const first = f.frame(0);
  const payload = {eventRef: row.fact.eventRef};
  const {credential} = await first.call('read', payload);
  for (const state of ['IN_FLIGHT', 'UNKNOWN']) {
    if (state === 'UNKNOWN') await f.disconnect(first.instance);
    const result = await f.frame(0).run();
    assert.deepEqual(result.audit.lists, Array(3).fill([{...payload, state}]));
    assert.deepEqual([result.audit.reads, result.audit.handled, result.audit.acks], [[], [], []]);
    assert.equal(result.count, 0);
  }
  assert.equal((await first.call('ack', {...payload, credential})).state, 'UNKNOWN');
  const ref = [payload.eventRef];
  verifySandbox(await f.frame(1).run(), ref, ref, f.boxes[1].value);
  assert.equal((await f.snapshot()).slots.filter(s => s.receipt).length, 1);
});

test('the packaged handler rejects extra event fields without persistence or ACK', async () => {
  for (const {tool} of packages) {
    const box = {}, calls = [];
    const result = await runTool(tool, box, async name => {
      calls.push(name);
      if (name === 'list') return {items: [{eventRef: 'r', state: 'PENDING'}]};
      if (name === 'read') return {event: {eventRef: 'r', type: 'request.reviewable', version: 1,
        phase: 'reviewable', args: {}}, credential: 'never-emit-this'};
      assert.fail(name);
    });
    assert.deepEqual(calls, ['list', 'read']);
    assert.equal(result.audit.error, 'E_EVENT');
    assert.deepEqual(result.audit.handled, []);
    assert.equal(box.value, undefined);
    assert.ok(!JSON.stringify(result).includes('never-emit-this'));
  }
});

test('offline routing only admits the canary until armed, then exact A and B GET documents', () => {
  const route = (url, armed = true, method = 'GET', resourceType = 'Document') =>
    localResponse({request: {url, method}, resourceType}, source.url, armed);
  assert.equal(route(canary, false), 'canary');
  assert.equal(route(source.url, false), null);
  assert.equal(route(draftUrl, false), null);
  assert.equal(route(source.url), 'source');
  assert.equal(route(draftUrl), 'draft');
  for (const url of [canary, source.url, draftUrl]) {
    assert.equal(route(url, true, 'POST'), null);
    assert.equal(route(url, true, 'GET', 'Fetch'), null);
    assert.equal(route(url + '?other'), null);
  }
  assert.equal(route(draftUrl + 'backend-api/conversation'), null);
});

test('site template wraps one complete code block and preserves the literal payload across streaming', async () => {
  const html = await readFile(new URL('site.html', import.meta.url), 'utf8');
  const candidate = structuredClone(intents[0]);
  candidate.args.prompt = '逐字保留 🌱  中文\n\n第二行  末尾空行\n';
  const dom = new JSDOM(renderSite(html, [candidate]), {url: source.url, runScripts: 'outside-only'});
  try {
    const {document} = dom.window;
    assert.equal(document.scripts.length, 1);
    const form = document.querySelector('form'), finish = document.querySelector('#finish');
    // Exercise only the local page renderer. No browser or real user gesture is claimed here.
    let submit, complete;
    form.addEventListener = (type, fn) => { if (type === 'submit') submit = fn; };
    finish.addEventListener = (type, fn) => { if (type === 'click') complete = fn; };
    runInContext(document.scripts[0].textContent, dom.getInternalVMContext());
    const event = {target: form, preventDefault() {}, isTrusted: true};
    const original = '请逐字拟稿，不发送。\n第一行  保留空格\n\n第二行';
    document.querySelector('#prompt-textarea').value = original;
    submit(event);
    const user = document.querySelector('[data-message-author-role="user"]');
    assert.equal(user.textContent, original);
    assert.equal(dom.window.getComputedStyle(user).whiteSpace, 'pre-wrap');
    const blocks = document.querySelectorAll('[data-message-author-role="assistant"] [data-testid="message-content"]');
    assert.equal(blocks.length, 1);
    const code = blocks[0].querySelector('code.language-opendesk-task');
    assert.ok(code.textContent.length < JSON.stringify(candidate).length);
    complete(event);
    assert.equal(code.textContent, JSON.stringify(candidate));
    assert.equal(document.querySelectorAll('pre code').length, 1);
    assert.equal(dom.window.localAudit.completed, 1);
  } finally { dom.window.close(); }
});

test('recorded replies preserve literal multiline JSON inside a single modern code block', async () => {
  const html = await readFile(new URL('site.html', import.meta.url), 'utf8');
  const candidate = structuredClone(intents[0]);
  candidate.args.prompt = '逐字保留 $&\n</script><script>throw Error()</script> 中文';
  const raw = JSON.stringify(candidate, null, 2) + '\n';
  const dom = new JSDOM(renderSite(html, [raw]), {url: source.url, runScripts: 'outside-only'});
  try {
    const {document} = dom.window;
    assert.equal(document.scripts.length, 1);
    const form = document.querySelector('form');
    let submit, finish;
    form.addEventListener = (type, fn) => { if (type === 'submit') submit = fn; };
    document.querySelector('#finish').addEventListener = (type, fn) => { if (type === 'click') finish = fn; };
    runInContext(document.scripts[0].textContent, dom.getInternalVMContext());
    const event = {target: form, preventDefault() {}, isTrusted: true};
    submit(event);
    const blocks = document.querySelectorAll('[data-content-search-unit-key$=":assistant"] [data-code-block-source] code[data-language="opendesk-task"]');
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0].textContent, raw.slice(0, Math.floor(raw.length / 2)));
    finish(event);
    assert.equal(blocks[0].textContent, raw);
    assert.equal(blocks[0].children.length, 0);
    assert.equal(document.scripts.length, 1);
  } finally { dom.window.close(); }
});
