import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryStorage, turn} from '../foundation/page-port-fixtures.test.mjs';
import {replyCounterX} from '../../examples/sidebar-tools/reply-counter-x/declared-fact.js';
import {installReviewedSidebarTool, setInstalledSidebarToolEnabled} from '../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_STORE} from '../../src/ui/sidebar-tools/package.js';
import {readDocumentSubscriptions} from '../../src/page-events/installation-subscriptions.js';
import {createReviewFactTransport} from '../../src/page-events/review-fact-transport.js';
import {CHATGPT_TASK_PROFILE, WEB_TASK_PROTOCOL} from '../../src/page-events/web-task-contract.js';
import {prepareReviewFact, writeReviewSnapshot, confirmReview, reviewProof,
  createReviewDeliveries} from '../../src/page-events/review-facts.js';

const denied = {code: 'E_SUBSCRIPTION_DENIED'};
const uuid = () => crypto.randomUUID();
const tool = {...replyCounterX, id: 'review-counter', capabilities: ['storage.local'], initialData: {
  documentAction: 'counter.increment.v1', documentFact: {kind: 'fact', site: 'https://chatgpt.com',
    adapter: 'chatgpt', event: 'request.reviewable', protocol: 'request.reviewable.v1'}}};

function signal() {
  const listeners = [];
  return {addListener(fn) { listeners.push(fn); }, emit(value) { for (const fn of listeners) fn(value); }};
}

async function fixture() {
  const values = {}, lockManager = {request: (_, work) => work()};
  const url = 'chrome-extension://extension/sidepanel.html?hostInstanceId=' + uuid();
  const sender = {id: 'extension', url, documentId: uuid()};
  const contexts = [{contextType: 'SIDE_PANEL', documentId: sender.documentId, documentUrl: url, frameId: 0, incognito: false}];
  const api = {runtime: {id: sender.id, getURL: path => 'chrome-extension://extension/' + path, onConnect: signal(),
    async getContexts({contextTypes, documentIds, documentUrls}) {
      return contexts.filter(c => contextTypes.includes(c.contextType) && documentUrls.includes(c.documentUrl) &&
        (!documentIds || documentIds.includes(c.documentId)));
    }}, permissions: {onRemoved: signal(), onAdded: signal(), async contains(query) {
      assert.deepEqual(query, {origins: ['https://chatgpt.com/*']});
      return true;
    }}, storage: {local: {
      async get(keys) { return Object.fromEntries([keys].flat().map(k => [k, structuredClone(values[k])])); },
      async set(rows) { Object.assign(values, structuredClone(rows)); }
    }}};
  const install = (candidate, baseline) => installReviewedSidebarTool({api, lockManager, candidate, baseline, reviewApproved: true});
  await install(tool);
  const [owner] = await readDocumentSubscriptions(api);
  const {consumerId, generation, packageHash} = owner, instance = uuid();
  const message = {protocol: WEB_TASK_PROTOCOL, kind: 'review-fact', consumerId, generation, packageHash,
    instance, operation: 'list', payload: {}};
  const calls = [], disconnected = [];
  const ledger = {
    async reviewFactOperation(input) { calls.push(input); return {items: []}; },
    async disconnectReviewFacts(key) { disconnected.push(key); }
  };
  const verify = async () => () => {};
  let handle = createReviewFactTransport({api, ledger, verify});
  function restartTransport() {
    api.runtime.onConnect = signal();
    api.permissions.onRemoved = signal();
    api.permissions.onAdded = signal();
    handle = createReviewFactTransport({api, ledger, verify});
  }
  const call = (fields = {}, from = sender) => handle({...message, ...fields}, from);
  function connect({from = sender, token = instance, name = 'review-facts:' + consumerId + ':' + token} = {}) {
    const onDisconnect = signal();
    api.runtime.onConnect.emit({name, sender: from, onDisconnect});
    return async () => { onDisconnect.emit(); await turn(); };
  }
  const enable = enabled => setInstalledSidebarToolEnabled({api, lockManager, tool, enabled});
  return {api, values, contexts, sender, owner, message, ledger, verify, calls, disconnected, call, connect, enable,
    install, restartTransport};
}

// Use the original delivery transactions against an in-memory confirmed request.
// The source verifier is a stand-in. No browser document or business task runs here.
async function deliveryFixture({ttl = 60000, withPeer = false} = {}) {
  const f = await fixture(), db = memoryStorage(), requestId = uuid(), createdAt = Date.now();
  const clock = {now: createdAt}, expiresAt = createdAt + ttl;
  if (withPeer) await f.install({...tool, id: 'review-peer'});
  const owners = await readDocumentSubscriptions(f.api);
  const peer = owners.find(owner => owner.consumerId === 'review-peer');
  const fact = await prepareReviewFact(db, {witnessId: uuid(), owners}, 'reply', createdAt, expiresAt);
  const before = {requestId, jobId: uuid(), status: 'prepared', cardRevision: uuid(), subscriptionEpoch: uuid(),
    pendingAuto: true, webReady: false, createdAt, expiresAt, reviewFact: fact,
    site: CHATGPT_TASK_PROFILE, consumerId: 'webflow', originalAAnchorMessageId: uuid(),
    intentProtocol: 'webflow.task.intent.v2', source: {url: 'https://chatgpt.com/c/test', tabId: 1, documentId: uuid()},
    scope: {returnMode: 'none'}, candidate: {candidateId: uuid()}, invocation: {taskId: 'chatgpt.conversation.create'}};
  const write = work => db.transaction(['commandJournal'], 'readwrite', work);
  await write(async tx => { await writeReviewSnapshot(tx, requestId, fact); await tx.put('commandJournal', before, requestId); });
  const row = {...before, reviewFact: {...fact, phase: 'DISCLOSABLE', revision: 2, proof: await reviewProof(requestId, before)}};
  await write(async tx => { await confirmReview(tx, before, row, owners); await tx.put('commandJournal', row, requestId); });
  const original = () => db.value('commandJournal', requestId);
  function slot(owner = f.owner) {
    const {key} = fact.recipients.find(item => item.consumerId === owner.consumerId);
    return db.value('commandJournal', 'review-fact-slot:' + key);
  }
  const start = () => createReviewDeliveries({resolveIdb: () => db, requestKey: id => id, clock: () => clock.now});
  let deliveries = start();
  function restart() {
    f.restartTransport();
    deliveries = start();
  }
  function open({consumerId, generation, packageHash} = f.owner) {
    const instance = uuid();
    f.connect({name: 'review-facts:' + consumerId + ':' + instance});
    return {consumerId, generation, packageHash, instance};
  }
  f.ledger.reviewFactOperation = input => {
    f.calls.push(input);
    return deliveries.operate({...input, records: {[requestId]: original()}});
  };
  f.ledger.disconnectReviewFacts = async (key, ref) => {
    await deliveries.disconnect(key, ref);
    f.disconnected.push(key);
  };
  const {eventRef} = fact;
  const read = (fields = {}) => f.call({operation: 'read', payload: {eventRef}, ...fields});
  const ack = (credential, fields = {}) => f.call({operation: 'ack', payload: {eventRef, credential}, ...fields});
  return {...f, read, ack, eventRef, db, clock, original, slot, peer, restart, open,
    diagnostics: () => deliveries.diagnostics(requestId)};
}

test('E3 transport resolves a unique Side Panel or matching app tab and binds the original frame', async () => {
  const f = await fixture(), {sender, owner, message} = f;
  const panel = {id: sender.id, url: sender.url}; // Chrome can omit the panel document ID.
  f.connect({from: panel});
  await f.call({}, panel);
  const url = f.api.runtime.getURL('app.html?hostInstanceId=' + uuid() + '&toolId=' + tool.id);
  const tab = {...sender, url, documentId: uuid(), frameId: 0, tab: {id: 19}};
  f.contexts.push({contextType: 'TAB', documentId: tab.documentId, documentUrl: url, frameId: 0, tabId: 19});
  f.connect({from: tab});
  await f.call({}, tab);
  assert.deepEqual(f.calls.map(call => call.instance), [sender, tab].map(s => s.documentId + ':' + message.instance));
  for (const call of f.calls) {
    assert.deepEqual(call.owner, owner);
    assert.equal(call.verify, f.verify);
    call.assertCurrent();
  }
  await assert.rejects(f.call({}, {...tab, tab: {id: 20}}), denied);
  const otherUrl = url.replace(tool.id, 'other-tool');
  f.contexts[1].documentUrl = otherUrl;
  await assert.rejects(f.call({}, {...tab, url: otherUrl}), denied);
  assert.equal(f.calls.length, 2);
});

test('E3 a lost port settles only its in-flight instance and cannot replace a committed receipt', async () => {
  for (const ackFirst of [false, true]) {
    const f = await deliveryFixture(), close = f.connect(), {eventRef} = f;
    assert.deepEqual(await f.call(), {items: [{eventRef, state: 'PENDING'}]});
    const {event, credential} = await f.read();
    assert.deepEqual(event, {eventRef, type: 'request.reviewable', phase: 'reviewable', version: 1});
    await assert.rejects(f.ack(credential, {instance: uuid()}), denied);
    await assert.rejects(f.ack(uuid()), denied);
    const closeOther = f.connect({token: uuid()});
    await closeOther();
    assert.deepEqual(await f.read(), {state: 'IN_FLIGHT'});
    if (ackFirst) assert.deepEqual(await f.ack(credential), {state: 'ACKED'});
    await close();
    const state = ackFirst ? 'ACKED' : 'UNKNOWN';
    assert.deepEqual(await f.ack(credential), {state});
    const instance = uuid();
    f.connect({token: instance});
    assert.deepEqual(await f.read({instance}), {state});
    assert.deepEqual(await f.call({instance}), {items: [{eventRef, state}]});
  }
});

test('E3 a disconnect during first-read verification cannot leave an orphaned IN_FLIGHT slot', async () => {
  const f = await deliveryFixture(), close = f.connect(), operate = f.ledger.reviewFactOperation;
  // The Host remains open while the original iframe retires before its slot is claimed.
  let retired = false;
  f.ledger.reviewFactOperation = input => operate({...input, verify: async (...args) => {
    if (!retired) { retired = true; await close(); }
    return input.verify(...args);
  }});
  const [first] = await Promise.allSettled([f.read()]);
  assert.deepEqual(f.disconnected, [f.sender.documentId + ':' + f.message.instance]);
  const replacement = uuid();
  f.connect({token: replacement});
  const {items} = await f.call({instance: replacement});
  assert.equal(items.length, 1);
  assert.ok(['PENDING', 'UNKNOWN'].includes(items[0].state), JSON.stringify({
    workerReturnedEvent: !!first.value?.event, afterDisconnect: items[0].state
  }));
  assert.equal(first.value?.event, undefined);
});

test('E3 wrong installation, package, generation and payload are rejected before the ledger', async () => {
  const f = await fixture(), eventRef = uuid(), credential = uuid();
  f.connect();
  for (const change of [
    {consumerId: 'another-tool'}, {generation: uuid()}, {instance: 'not-a-frame'}, {packageHash: '0'.repeat(64)},
    {operation: 'publish'}, {payload: []}, {payload: {consumerId: tool.id}},
    {operation: 'read', payload: {}}, {operation: 'read', payload: {eventRef: 'bad'}},
    {operation: 'read', payload: {eventRef, generation: f.owner.generation}},
    {operation: 'ack', payload: {eventRef}}, {operation: 'ack', payload: {eventRef, credential: 'bad'}},
    {operation: 'ack', payload: {eventRef, credential, instance: f.message.instance}}
  ]) await assert.rejects(f.call(change), denied);
  // A valid ID and epoch alone cannot authorize replacement code.
  f.values[SIDEBAR_TOOL_STORE] = [{...tool, js: 'void 1;'}];
  await assert.rejects(f.call(), denied);
  assert.deepEqual(f.calls, []);
});

test('E3 foreign, stale, ambiguous and non-host senders cannot read or retire a delivery', async () => {
  const f = await fixture(), {sender, contexts} = f;
  for (const change of [{id: 'other-extension'}, {url: 'https://example.org/'}, {frameId: 1},
    {documentLifecycle: 'cached'}, {documentId: uuid()}, {url: sender.url + '&previewId=' + uuid(), frameId: 0, tab: {id: 1}},
    {url: sender.url + '&scheduledRunner=1', frameId: 0, tab: {id: 1}}]) {
    const from = {...sender, ...change};
    await assert.rejects(f.call({}, from), error => ['E_OWNER', 'E_SUBSCRIPTION_DENIED'].includes(error.code));
    const disconnect = f.connect({from});
    await disconnect();
  }
  contexts.push({...contexts[0], documentId: uuid()});
  await assert.rejects(f.call({}, {id: sender.id, url: sender.url}), {code: 'E_OWNER'});
  contexts.pop();
  contexts[0].incognito = true;
  await assert.rejects(f.call(), denied);
  contexts[0].incognito = false;
  for (const name of ['review-facts:' + tool.id + ':invalid', 'unrelated']) {
    const disconnect = f.connect({name});
    await disconnect();
  }
  assert.deepEqual(f.calls, []);
  assert.deepEqual(f.disconnected, []);
});

test('E3 permission denial, disable and re-enable never admit the stale installation', async () => {
  const f = await deliveryFixture(), {permissions} = f.api;
  f.connect();
  const contains = permissions.contains;
  permissions.contains = async () => false;
  await assert.rejects(f.call(), denied);
  permissions.contains = contains;
  await f.enable(false);
  await assert.rejects(f.call(), denied);
  await f.enable(true);
  await assert.rejects(f.call(), denied);
  assert.deepEqual(f.calls, []);
  const [current] = await readDocumentSubscriptions(f.api);
  assert.notEqual(current.generation, f.owner.generation);
  const instance = uuid();
  f.connect({token: instance});
  assert.deepEqual(await f.call({generation: current.generation, instance}), {items: []});
  await assert.rejects(f.read({generation: current.generation, instance}), denied);
});

test('E3 transport rechecks the installation, permission generation and live document after a read', async () => {
  for (const change of ['disable', 'permission', 'remove-and-restore', 'document']) {
    const f = await fixture(), eventRef = uuid();
    f.connect();
    f.ledger.reviewFactOperation = async input => {
      f.calls.push(input);
      if (change === 'disable') await f.enable(false);
      if (change === 'permission') f.api.permissions.contains = async () => false;
      if (change === 'remove-and-restore') f.api.permissions.onRemoved.emit({origins: ['https://chatgpt.com/*']});
      if (change === 'document') f.contexts[0].documentId = uuid();
      return {event: {eventRef, type: 'request.reviewable', version: 1, phase: 'reviewable'}, credential: uuid()};
    };
    await assert.rejects(f.call({operation: 'read', payload: {eventRef}}), denied, change);
    assert.equal(f.calls.length, 1, change);
    if (change === 'remove-and-restore') assert.throws(f.calls[0].assertCurrent, denied);
  }
});

// Host serializes these operations with the installer. Exercise both orders
// against the actual installation records, keeping the other port in flight.
for (const change of ['disable', 'upgrade']) for (const ackFirst of [false, true]) {
  test(`E3 ${change} ${ackFirst ? 'after' : 'before'} ACK preserves both original delivery keys`, async () => {
    const f = await deliveryFixture({withPeer: true}), close = f.connect(), peer = f.open(f.peer);
    const card = f.original(), a = await f.read(), b = await f.read(peer);
    assert.deepEqual(a.event, b.event);
    assert.equal(a.event.eventRef, card.reviewFact.eventRef);
    assert.notEqual(a.credential, b.credential);
    const first = f.slot(), second = f.slot(f.peer);
    assert.notEqual(first.owner.key, second.owner.key);
    await assert.rejects(f.ack(b.credential), denied);
    await assert.rejects(f.ack(a.credential, peer), denied);
    assert.deepEqual(f.slot(), first);
    assert.deepEqual(f.slot(f.peer), second);

    if (ackFirst) assert.deepEqual(await f.ack(a.credential), {state: 'ACKED'});
    const prior = f.slot();
    if (change === 'disable') await f.enable(false);
    else await f.install({...tool, version: '1.0.1', js: 'void 1;'}, tool);
    await assert.rejects(f.ack(a.credential), denied);
    await assert.rejects(f.read(), denied);
    assert.deepEqual(f.slot(), prior);
    await close();
    const settled = f.slot();
    assert.equal(settled.state, ackFirst ? 'ACKED' : 'UNKNOWN');
    assert.equal(settled.owner.key, first.owner.key);
    if (ackFirst) {
      assert.deepEqual(settled, prior);
      assert.equal(settled.receipt.sequence, settled.sequence);
    } else assert.equal(settled.receipt, undefined);

    if (change === 'disable') await f.enable(true);
    const current = (await readDocumentSubscriptions(f.api)).find(owner => owner.consumerId === tool.id);
    assert.notEqual(current.generation, f.owner.generation);
    if (change === 'upgrade') assert.notEqual(current.packageHash, f.owner.packageHash);
    const replacement = f.open(current);
    assert.deepEqual(await f.call(replacement), {items: []});
    await assert.rejects(f.read(replacement), denied);
    await assert.rejects(f.ack(a.credential, replacement), denied);
    assert.deepEqual(f.slot(f.peer), second);
    assert.deepEqual(await f.ack(b.credential, peer), {state: 'ACKED'});
    const received = f.slot(f.peer);
    assert.equal(received.receipt.sequence, received.sequence);
    assert.ok(received.sequence > settled.sequence);

    f.restart();
    assert.deepEqual(await f.read(f.open(f.peer)), {state: 'ACKED'});
    assert.deepEqual(await f.call(f.open(current)), {items: []});
    assert.deepEqual(f.original(), card);
    assert.deepEqual(f.slot(), settled);
    assert.deepEqual(f.slot(f.peer), received);
  });
}

for (const timing of ['before', 'during', 'after']) {
  test(`E3 site permission removed ${timing} the ACK transaction and restored on the same port`, async () => {
    const f = await deliveryFixture(), {permissions} = f.api;
    f.connect();
    const {credential} = await f.read(), pending = f.slot();
    const {contains} = permissions, {transaction} = f.db;
    const site = {origins: ['https://chatgpt.com/*']}, ackFirst = timing === 'after';
    function revoke() {
      permissions.contains = async () => false;
      permissions.onRemoved.emit(site);
    }
    // The first case needs no transaction hook. The others revoke inside
    // the draft write or just after commit, before the Worker can reply.
    if (timing === 'before') revoke();
    else f.db.transaction = async (stores, mode, work) => {
      let wroteReceipt = false;
      const result = await transaction(stores, mode, tx => work({...tx, async put(store, value, key) {
        await tx.put(store, value, key);
        if (value.tag === 'review-fact-slot' && value.state === 'ACKED') {
          wroteReceipt = true;
          if (!ackFirst) revoke();
        }
      }}));
      if (wroteReceipt && ackFirst) revoke();
      return result;
    };
    await assert.rejects(f.ack(credential), denied);
    f.db.transaction = transaction;
    assert.equal(await permissions.contains(site), false);
    const saved = f.slot();
    if (ackFirst) {
      assert.equal(saved.state, 'ACKED');
      assert.equal(saved.receipt.sequence, saved.sequence);
      assert.ok(saved.sequence > pending.sequence);
    } else {
      assert.ok(['IN_FLIGHT', 'UNKNOWN'].includes(saved.state));
      assert.equal(saved.receipt, undefined);
    }
    await assert.rejects(f.ack(credential), denied);
    await assert.rejects(f.read(), denied);
    assert.deepEqual(f.slot().receipt, saved.receipt);

    // Restoring site access cannot turn the revoked disclosure into a new receipt.
    permissions.contains = contains;
    permissions.onAdded.emit(site);
    const state = ackFirst ? 'ACKED' : 'UNKNOWN';
    const [retry] = await Promise.allSettled([f.ack(credential)]);
    assert.deepEqual(f.slot().receipt, saved.receipt, 'a retry after regrant must not create a receipt');
    if (retry.status === 'rejected') assert.equal(retry.reason.code, denied.code);
    else assert.deepEqual(retry.value, {state});
    f.restart();
    assert.deepEqual(await f.read(f.open()), {state});
    const recovered = f.slot();
    assert.equal(recovered.owner.key, pending.owner.key);
    assert.equal(recovered.state, state);
    if (ackFirst) assert.deepEqual(recovered, saved);
    else assert.equal(recovered.receipt, undefined);
  });
}

// Each cell starts with its own unclaimed T1 slot. In particular, an exact
// deadline read must not accidentally test a prior disclosure's status.
for (const [limit, ttl, expected] of [['request expiry', 120000, 120000], ['T1 + 10 min', 900000, 600000]]) {
  for (const restart of [false, true]) for (const offset of [-1, 0, 1]) {
    test(`E3 first read ${restart ? 'after restart' : 'on original worker'} at ${limit}, offset ${offset} ms`, async () => {
      const f = await deliveryFixture({ttl}), card = f.original(), pending = f.slot();
      const deadline = card.createdAt + expected, {eventRef} = f;
      assert.equal(card.expiresAt, card.createdAt + ttl);
      assert.equal(card.reviewFact.deadline, deadline);
      assert.equal(pending.state, 'PENDING');
      f.clock.now = deadline + offset;
      if (restart) f.restart();
      const frame = f.open();
      const items = offset < 0 ? [{eventRef, state: 'PENDING'}] : [];
      assert.deepEqual(await f.call(frame), {items});
      assert.deepEqual(f.slot(), pending);
      if (offset < 0) {
        const {event, credential} = await f.read(frame);
        assert.deepEqual(event, {eventRef, type: 'request.reviewable', version: 1, phase: 'reviewable'});
        assert.equal(f.slot().credential, credential);
        assert.deepEqual(await f.read(frame), {state: 'IN_FLIGHT'});
        assert.deepEqual(await f.ack(credential, frame), {state: 'ACKED'});
        assert.equal(f.slot().receipt.acceptedAt, deadline - 1);
      } else {
        await assert.rejects(f.read(frame), denied);
        assert.deepEqual(f.slot(), pending);
      }
      assert.deepEqual((await f.diagnostics()).deliveries, [
        {key: pending.owner.key, state: offset < 0 ? 'ACKED' : 'BLOCKED'}
      ]);
      assert.deepEqual(f.original(), card);
    });
  }
}

test('E3 restart at expiry settles the orphan only and late ACKs leave both original keys unchanged', async () => {
  const f = await deliveryFixture({withPeer: true}), card = f.original();
  f.connect();
  const peer = f.open(f.peer), a = await f.read(), b = await f.read(peer);
  assert.deepEqual(await f.ack(b.credential, peer), {state: 'ACKED'});
  const inFlight = f.slot(), received = f.slot(f.peer);
  assert.equal(inFlight.state, 'IN_FLIGHT');
  assert.ok(received.receipt.sequence > inFlight.sequence);
  f.clock.now = card.reviewFact.deadline;
  f.restart(); // No disconnect callback from the lost Worker.
  const first = f.open(), second = f.open(f.peer);
  assert.deepEqual(await f.call(first), {items: []});
  assert.deepEqual(await f.call(second), {items: []});
  assert.deepEqual(await f.read(first), {state: 'UNKNOWN'});
  assert.deepEqual(await f.read(second), {state: 'ACKED'});
  const unknown = f.slot();
  assert.equal(unknown.owner.key, inFlight.owner.key);
  assert.equal(unknown.receipt, undefined);
  assert.ok(unknown.sequence > received.sequence);
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(await f.ack(a.credential), {state: 'UNKNOWN'});
    assert.deepEqual(await f.ack(b.credential, peer), {state: 'ACKED'});
    assert.deepEqual(f.slot(), unknown);
    assert.deepEqual(f.slot(f.peer), received);
  }
  assert.deepEqual(f.original(), card);
});
