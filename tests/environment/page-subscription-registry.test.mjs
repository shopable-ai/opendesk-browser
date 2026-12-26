import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createWebTaskIngress} from '../../src/page-events/web-task-ingress.js';
import {memoryStorage} from '../foundation/page-port-fixtures.test.mjs';
import {createPageSubscriptionRegistry} from '../../src/page-events/subscription-registry.js';
import {readDocumentFactSubscriptions, readDocumentSubscriptions} from '../../src/page-events/installation-subscriptions.js';
import {documentFactReview} from '../../src/page-events/document-command.js';
import {watchDocumentSubscription} from '../../src/page-events/document-subscriptions.js';
import {replyCounterX} from '../../examples/sidebar-tools/reply-counter-x/declared-fact.js';
import {installReviewedSidebarTool, setInstalledSidebarToolEnabled} from '../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_STORE, serializeSidebarToolPackage} from '../../src/ui/sidebar-tools/package.js';
import {TOOL_CLEANUP_STORE, TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';

function installationFixture() {
  const values = {};
  const api = {runtime: {id: 'extension'}, storage: {local: {
    async get(keys) {
      return Object.fromEntries([keys].flat().map(key => [key, structuredClone(values[key])]));
    },
    async set(rows) { Object.assign(values, structuredClone(rows)); }
  }}};
  const lockManager = {request: (name, work) => work()};
  return {api, values, lockManager};
}

test('UI23 reviewed packages share the ingress lease 2 → 1 → 0 in either removal order', async () => {
  const paths = ['projects/webflow/webflow.opendesk-tool.json', process.env.UI23_X_CANDIDATE ??
    'examples/sidebar-tools/reply-counter-x/reply-counter-x.opendesk-tool.json'];
  const bytes = await Promise.all(paths.map(path => readFile(new URL('../../' + path, import.meta.url))));
  const [webflow, counter] = bytes.map(data => JSON.parse(data));
  assert.deepEqual(counter, replyCounterX);
  const packages = [webflow, counter].map(({id, version}, i) => ({id, version, path: paths[i],
    bytes: bytes[i].length, sha256: createHash('sha256').update(bytes[i]).digest('hex')}));
  const runs = [];
  for (const order of [[webflow, counter], [counter, webflow]]) {
    const {api, lockManager} = installationFixture();
    const url = 'https://chatgpt.com/c/ui23-example';
    const sender = {id: api.runtime.id, url, documentId: 'doc', frameId: 0, tab: {id: 1, url}};
    let notify, allowed = true;
    api.webNavigation = {getFrame: async () => ({url, documentId: sender.documentId, documentLifecycle: 'active'})};
    api.tabs = {get: async () => sender.tab};
    api.permissions = {contains: async () => allowed, onRemoved: {addListener() {}}};
    api.runtime.getURL = path => 'chrome-extension://extension/' + path;
    api.runtime.onMessage = {addListener(fn) { notify = fn; }, removeListener() { notify = null; }};
    for (const candidate of [webflow, counter])
      await installReviewedSidebarTool({api, lockManager, candidate, reviewApproved: true});
    const ingress = createWebTaskIngress({api, loadFoundation: async () => ({})});
    const run = {disableOrder: order.map(tool => tool.id), leases: [], transitions: [], snapshots: []};
    api.runtime.sendMessage = async message => {
      assert.equal(message.kind, 'listening-lease');
      try {
        const data = await ingress.handle(message, sender);
        run.leases.push(data);
        return {ok: true, data};
      } catch (error) {
        run.leases.push({code: error.code});
        throw error;
      }
    };
    const watch = watchDocumentSubscription({api, win: globalThis, setActive: value => run.transitions.push(value)});
    const settle = () => new Promise(setImmediate);
    const record = () => run.snapshots.push({...watch.snapshot(), commandActive: watch.commandActive()});
    try {
      await settle();
      const token = watch.beginRound();
      const protocol = 'webflow.task.intent.v2';
      run.facts = await Promise.all([watch.complete(token), watch.complete(token)]);
      run.commandGeneration = await watch.consume(token, protocol);
      assert.equal(run.commandGeneration, run.leases[0].registration.generation);
      await assert.rejects(watch.consume(token, protocol), error => {
        run.replay = error.code;
        return error.code === 'E_WEB_TASK_REVOKED';
      });
      record();
      for (const tool of order) {
        await setInstalledSidebarToolEnabled({api, lockManager, tool, enabled: false});
        notify({protocol: 'opendesk.web-task.v1', kind: 'listening-refresh'},
          {id: api.runtime.id, url: api.runtime.getURL('sw.js')});
        await settle();
        record();
      }
      assert.deepEqual(run.snapshots, [
        {subscriptions: 2, observers: 1, completions: 1, commandActive: true},
        {subscriptions: 1, observers: 1, completions: Number(order[0] === webflow), commandActive: order[0] === counter},
        {subscriptions: 0, observers: 0, completions: 0, commandActive: false}
      ]);
      assert.deepEqual(run.transitions, [true, false]);
      assert.equal(run.leases.at(-1).code, 'E_TOOL_DISABLED');
      allowed = false;
      await assert.rejects(ingress.handle({protocol: 'opendesk.web-task.v1', kind: 'listening-lease'}, sender), error => {
        run.permissionDenied = error.code;
        return error.code === 'E_WEB_TASK_SOURCE';
      });
      runs.push(run);
    } finally { watch.dispose(); }
  }
  if (process.env.UI23_EVIDENCE) {
    const evidence = {case: 'UI23', at: new Date().toISOString(), node: process.version,
      scope: 'Node memory installation, mocked Chrome transport and Foundation, real ingress and document lease',
      packages, runs};
    await writeFile(process.env.UI23_EVIDENCE, JSON.stringify(evidence, null, 2) + '\n', {flag: 'wx'});
  }
});

test('E02/E03 installed command rejects route collision and continues independently of Web Flow', async t => {
  const {api, lockManager} = installationFixture();
  const load = async path => JSON.parse(await readFile(new URL('../../' + path, import.meta.url)));
  const meter = await load('examples/sidebar-tools/reply-meter/reply-meter.opendesk-tool.json');
  const webflow = await load('projects/webflow/webflow.opendesk-tool.json');
  const url = 'https://chatgpt.com/c/meter-test';
  const sender = {id: api.runtime.id, url, documentId: 'doc', frameId: 0, tab: {id: 1, url}};
  let notify, permitted = true;
  api.webNavigation = {getFrame: async () => ({url, documentId: sender.documentId, documentLifecycle: 'active'})};
  api.tabs = {get: async () => sender.tab};
  api.permissions = {contains: async () => permitted, onRemoved: {addListener() {}}};
  api.runtime.getURL = path => 'chrome-extension://extension/' + path;
  api.runtime.onMessage = {addListener(fn) { notify = fn; }, removeListener() { notify = null; }};
  const install = candidate => installReviewedSidebarTool({api, lockManager, candidate, reviewApproved: true});
  await install(webflow);
  const ingress = createWebTaskIngress({api, loadFoundation: async () => ({})});
  api.runtime.sendMessage = async message => ({ok: true, data: await ingress.handle(message, sender)});
  const transitions = [];
  const watch = watchDocumentSubscription({api, win: globalThis, setActive: value => transitions.push(value)});
  const refresh = async () => {
    notify({protocol: 'opendesk.web-task.v1', kind: 'listening-refresh'}, {id: api.runtime.id, url: api.runtime.getURL('sw.js')});
    await new Promise(setImmediate);
  };
  const protocol = meter.initialData.documentCommand.protocol;
  const text = JSON.stringify({protocol, action: 'increment'});
  try {
    await new Promise(setImmediate);
    const early = watch.beginRound();
    await install(meter);
    await refresh();
    assert.equal(watch.snapshot().subscriptions, 2);
    assert.equal(watch.snapshot().observers, 1);
    await assert.rejects(watch.dispatch(early, protocol, text));
    const collision = {...meter, id: 'second-meter'};
    await assert.rejects(install(collision), {code: 'E_SUBSCRIPTION_CONFLICT'});
    const missingAction = structuredClone(collision);
    delete missingAction.initialData.documentAction;
    await assert.rejects(install(missingAction), {code: 'E_SUBSCRIPTION_CONFLICT'});
    missingAction.initialData.documentCommand.protocol = 'second-meter.increment.v1';
    await assert.rejects(install(missingAction), {code: 'E_SUBSCRIPTION_DENIED'});
    const installed = (await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
    assert.deepEqual(installed.map(tool => tool.id).sort(), [meter.id, webflow.id].sort());
    await refresh();
    assert.equal(watch.snapshot().subscriptions, 2);
    const current = watch.beginRound();
    const receipt = await watch.dispatch(current, protocol, text);
    assert.equal(receipt.consumerId, meter.id);
    assert.equal(receipt.installationId, api.runtime.id + ':' + meter.id);
    assert.equal(receipt.count, 1);
    t.diagnostic(JSON.stringify({event:'registration.conflict', rejected:collision.id, original:receipt}));
    await assert.rejects(watch.dispatch(current, protocol, text));
    await assert.rejects(watch.dispatch(watch.beginRound(), protocol, text.replace('{', '{"action":"increment",')));
    await setInstalledSidebarToolEnabled({api, lockManager, tool: webflow, enabled: false});
    await refresh();
    assert.equal(watch.snapshot().subscriptions, 1);
    assert.equal((await watch.dispatch(watch.beginRound(), protocol, text)).count, 2);
    permitted = false;
    await assert.rejects(watch.dispatch(watch.beginRound(), protocol, text));
    permitted = true;
    await setInstalledSidebarToolEnabled({api, lockManager, tool: meter, enabled: false});
    await assert.rejects(watch.dispatch(watch.beginRound(), protocol, text));
    await refresh();
    assert.deepEqual(transitions, [true, false]);
    assert.equal(watch.snapshot().subscriptions, 0);
  } finally { watch.dispose(); }
});

test('UI23 independently reviewed fact subscriptions share observation and retain their own counts', async t => {
  const {api, lockManager} = installationFixture();
  const counter = () => ({...replyCounterX, id: 'counter-' + crypto.randomUUID().slice(0, 8),
    initialData: {...replyCounterX.initialData, documentAction: 'counter.increment.v1'}});
  const first = counter(), second = counter();
  const install = candidate => installReviewedSidebarTool({api, lockManager, candidate, reviewApproved: true});
  const url = 'https://chatgpt.com/c/shared-count';
  const sender = {id: api.runtime.id, url, documentId: 'doc', frameId: 0, tab: {id: 1, url}};
  let notify;
  api.webNavigation = {getFrame: async () => ({url, documentId: sender.documentId, documentLifecycle: 'active'})};
  api.tabs = {get: async () => sender.tab};
  api.permissions = {contains: async () => true, onRemoved: {addListener() {}}};
  api.runtime.getURL = path => 'chrome-extension://extension/' + path;
  api.runtime.onMessage = {addListener(fn) { notify = fn; }, removeListener() { notify = null; }};
  const ingress = createWebTaskIngress({api, loadFoundation: async () => ({})});
  api.runtime.sendMessage = async message => ({ok: true, data: await ingress.handle(message, sender)});
  await install(first);
  const transitions = [];
  const watch = watchDocumentSubscription({api, win: globalThis, setActive: enabled => transitions.push(enabled)});
  const refresh = async () => {
    notify({protocol: 'opendesk.web-task.v1', kind: 'listening-refresh'}, {id: api.runtime.id, url: api.runtime.getURL('sw.js')});
    await new Promise(setImmediate);
  };
  try {
    await new Promise(setImmediate);
    assert.deepEqual(watch.snapshot(), {subscriptions: 1, observers: 1, completions: 0});
    const early = watch.beginRound();
    await install(second);
    await refresh();
    assert.deepEqual((await watch.complete(early)).map(r => r.status), ['fulfilled']);
    assert.deepEqual(watch.snapshot(), {subscriptions: 2, observers: 1, completions: 1});
    const next = watch.beginRound();
    assert.deepEqual((await watch.complete(next)).map(r => r.status), ['fulfilled', 'fulfilled']);
    assert.deepEqual(await watch.complete(next), []);
    assert.deepEqual(watch.snapshot(), {subscriptions: 2, observers: 1, completions: 3});
    t.diagnostic(JSON.stringify({consumers: (await readDocumentFactSubscriptions(api)).map(row => row.consumerId),
      afterTwoRounds: watch.snapshot()}));
    await setInstalledSidebarToolEnabled({api, lockManager, tool: second, enabled: false});
    await refresh();
    assert.deepEqual(watch.snapshot(), {subscriptions: 1, observers: 1, completions: 2});
    await watch.complete(watch.beginRound());
    assert.equal(watch.snapshot().completions, 3);
    await setInstalledSidebarToolEnabled({api, lockManager, tool: first, enabled: false});
    await refresh();
    assert.deepEqual(watch.snapshot(), {subscriptions: 0, observers: 0, completions: 0});
    assert.deepEqual(transitions, [true, false]);
    for (const invalid of [{documentFact: {...first.initialData.documentFact, adapter: 'other'}},
      {documentCommand: {...first.initialData.documentFact, kind: 'command', protocol: first.id + '.increment.v1'}},
      {documentDelivery: 'controller.review.v1'}]) {
      await assert.rejects(install({...first, initialData: {...first.initialData, ...invalid}}), {code: 'E_SUBSCRIPTION_DENIED'});
    }
  } finally { watch.dispose(); }
});

const reviewCounter = id => ({...replyCounterX, id, capabilities: ['storage.local'],
  initialData: {documentAction: 'counter.increment.v1', documentFact: {kind: 'fact', site: 'https://chatgpt.com',
    adapter: 'chatgpt', event: 'request.reviewable', protocol: 'request.reviewable.v1'}}});

test('E3 only the reviewed local counter can register request.reviewable.v1', async () => {
  const {api, lockManager} = installationFixture();
  const first = reviewCounter('review-one');
  const {documentFact} = first.initialData;
  const notice = documentFactReview(first);
  for (const label of [first.id, documentFact.site, documentFact.protocol, first.initialData.documentAction,
    '请求可审阅', '不授予审批或执行权限', '停用应用']) assert.ok(notice.includes(label));
  assert.equal(documentFactReview(replyCounterX), '');
  const install = candidate => installReviewedSidebarTool({api, lockManager, candidate, reviewApproved: true});
  await assert.rejects(installReviewedSidebarTool({api, lockManager, candidate: first}), {code: 'E_REVIEW_REQUIRED'});
  for (const change of [{capabilities: []}, {capabilities: ['storage.local', 'currentPage.read']},
    {initialData: {documentFact}}, {initialData: {...first.initialData, documentDelivery: 'controller.review.v1'}},
    {initialData: {...first.initialData, documentAction: 'unknown'}},
    ...[{site: 'https://example.org'}, {adapter: 'other'}, {event: 'assistant.reply.completed'},
      {protocol: 'reply.completed.v1'}, {kind: 'command'}, {consumerId: 'review-two'}].map(fields =>
      ({initialData: {...first.initialData, documentFact: {...documentFact, ...fields}}}))]) {
    const invalid = {...first, ...change};
    assert.equal(documentFactReview(invalid), '');
    await assert.rejects(install(invalid), {code: 'E_SUBSCRIPTION_DENIED'});
  }
  assert.deepEqual(await readDocumentFactSubscriptions(api), []);
  await install(first);
  const [row] = await readDocumentSubscriptions(api);
  const digest = tool => createHash('sha256').update(serializeSidebarToolPackage(tool)).digest('hex');
  assert.equal(row.packageHash, digest(first));
  assert.equal(row.installationId, api.runtime.id + ':' + first.id);
  assert.equal(row.subscriptionId, 'documentFact');
  assert.deepEqual(row.subscription, documentFact);
  const update = {...first, version: '1.0.1', js: 'void 1;'};
  await installReviewedSidebarTool({api, lockManager, candidate: update, baseline: first, reviewApproved: true});
  const [updated] = await readDocumentFactSubscriptions(api);
  assert.equal(updated.packageHash, digest(update));
  assert.notEqual(updated.generation, row.generation);
  await setInstalledSidebarToolEnabled({api, lockManager, tool: update, enabled: false});
  assert.deepEqual(await readDocumentSubscriptions(api), []);
  await setInstalledSidebarToolEnabled({api, lockManager, tool: update, enabled: true});
  const [resumed] = await readDocumentSubscriptions(api);
  assert.notEqual(resumed.generation, updated.generation);
  assert.equal(resumed.packageHash, updated.packageHash);
});

test('E3 review subscriptions share one observer without in-document completion or command delivery', async () => {
  const {api, lockManager, values} = installationFixture();
  const tools = ['review-one', 'review-two', 'review-three'].map(reviewCounter);
  for (const candidate of tools) await installReviewedSidebarTool({api, lockManager, candidate, reviewApproved: true});
  const enable = (tool, enabled) => setInstalledSidebarToolEnabled({api, lockManager, tool, enabled});
  await enable(tools[2], false);
  let registrations = await readDocumentFactSubscriptions(api), notify;
  assert.deepEqual(registrations.map(r => r.consumerId).sort(), ['review-one', 'review-two']);
  for (const row of registrations) assert.equal(row.generation, values[TOOL_REVOCATION_EPOCHS_STORE][row.consumerId]);
  api.runtime.getURL = path => 'chrome-extension://extension/' + path;
  api.runtime.onMessage = {addListener(fn) { notify = fn; }, removeListener() { notify = null; }};
  api.runtime.sendMessage = async () => ({ok: true, data: {enabled: !!registrations.length, registrations,
    source: {url: 'https://chatgpt.com/c/review', tabId: 1, documentId: 'doc'}, expiresAt: Date.now() + 60000}});
  const transitions = [];
  const watch = watchDocumentSubscription({api, win: globalThis, setActive: value => transitions.push(value)});
  try {
    await new Promise(setImmediate);
    for (const count of [2, 1, 0]) {
      assert.deepEqual(watch.snapshot(), {subscriptions: count, observers: Number(count > 0), completions: 0});
      assert.equal(watch.commandActive(), false);
      if (!count) break;
      const token = watch.beginRound();
      assert.deepEqual(watch.protocols(token), []);
      assert.deepEqual(await watch.complete(token), []);
      await enable(tools[count - 1], false);
      registrations = await readDocumentFactSubscriptions(api);
      notify({protocol: 'opendesk.web-task.v1', kind: 'listening-refresh'}, {id: api.runtime.id, url: api.runtime.getURL('sw.js')});
      await new Promise(setImmediate);
    }
    assert.deepEqual(transitions, [true, false]);
  } finally { watch.dispose(); }
});

test('UI23 X resolves only its reviewed installation, never a namesake, cleanup or retired generation', async () => {
  const {api, values, lockManager} = installationFixture();
  const read = () => readDocumentFactSubscriptions(api);
  const options = {api, lockManager, candidate: replyCounterX};
  await assert.rejects(installReviewedSidebarTool(options), {code: 'E_REVIEW_REQUIRED'});
  assert.deepEqual(await read(), []);
  await installReviewedSidebarTool({...options, reviewApproved: true});
  const [row] = await read();
  assert.equal(row.consumerId, replyCounterX.id);
  assert.deepEqual(row.subscription, replyCounterX.initialData.documentFact);
  const enable = enabled => setInstalledSidebarToolEnabled({api, lockManager, tool: replyCounterX, enabled});
  await enable(false);
  assert.deepEqual(await read(), []);
  await enable(true);
  assert.notEqual((await read())[0].generation, row.generation);
  values[TOOL_CLEANUP_STORE] = {[replyCounterX.id]: {version: replyCounterX.version}};
  assert.deepEqual(await read(), []);
  delete values[TOOL_CLEANUP_STORE];
  const [tool] = values[SIDEBAR_TOOL_STORE];
  tool.initialData.documentFact.kind = 'command';
  assert.deepEqual(await read(), []);
  tool.initialData.documentFact.kind = 'fact';
  tool.js += '/* changed */';
  assert.deepEqual(await read(), []);
  values[SIDEBAR_TOOL_STORE] = [replyCounterX];
  delete values[TOOL_REVOCATION_EPOCHS_STORE];
  assert.deepEqual(await read(), []);
});

const site = 'https://example.org';
const source = {tabId: 12, documentId: 'doc', url: site + '/thread/1'};
const adapter = 'reviewed';
const event = 'assistant.reply.completed';
const message = protocol => ({event, protocol, payload: {consumerId: 'spoof', permissions: ['all']}});
const fact = {site, adapter, event: 'result.saved', protocol: 'result.v1', factId: 'fact-1', recordId: 'record-1'};

function host(overrides = {}) {
  const installations = new Map();
  const denied = new Set();
  const observers = new Set();
  const calls = [];
  const storage = memoryStorage();
  const options = {
    scope: 'development.profile1', storage,
    resolveSubscription: (ref, subscriptionId) => installations.get(ref)?.get(subscriptionId),
    authorize: owner => !denied.has(owner.consumerId),
    observe(doc, name, hooks) {
      assert.equal(name, adapter);
      assert.equal(observers.size, 0);
      observers.add(hooks);
      return () => { observers.delete(hooks); };
    },
    onCommand(owner, {assertCurrent}) {
      assertCurrent();
      calls.push(owner.consumerId);
    },
    async onFact(owner, projection, tx) {
      assert.deepEqual(projection, {factId: fact.factId, recordId: fact.recordId});
      const count = await tx.get('frameworkKV', owner.consumerId) ?? 0;
      await tx.put('frameworkKV', count + 1, owner.consumerId);
    },
    onQuery: (owner, recordId) => ({recordId, owner: owner.consumerId}),
    ...overrides
  };
  const registry = createPageSubscriptionRegistry(options);
  function install(consumerId, kind = 'command', changes = {}) {
    const ref = Symbol(consumerId);
    const subscription = {kind, site, adapter, event, protocol: consumerId + '.v1', ...changes};
    const data = {consumerId, installationId: 'install-' + consumerId, enabled: true, generation: 1,
      revision: 1, subscriptionId: kind, subscription};
    installations.set(ref, new Map([[kind, data]]));
    return ref;
  }
  const refresh = () => registry.reconcile(source, adapter);
  return {registry, refresh, install, observers, calls, denied, storage, options};
}

test('UI23 document facts never compete for a command or survive revocation during authorization', async () => {
  const projections = [];
  const gate = Promise.withResolvers();
  let delayed = false;
  const {registry, install, refresh, calls, observers} = host({
    authorize: (_, {operation}) => delayed && operation === 'fact' ? gate.promise : true,
    onDocumentFact: (_, projection) => projections.push(projection)
  });
  const protocol = 'same.v1';
  const factRef = install('counter', 'fact', {protocol});
  const owner = await registry.register(factRef, 'fact');
  await registry.register(install('primary', 'command', {protocol}), 'command');
  assert.equal(await refresh(), 2);
  const [hooks] = observers;
  const token = hooks.beginRound(1);
  await Promise.all([hooks.complete(token, event, protocol), hooks.complete(token, event, protocol)]);
  assert.deepEqual(projections, [{event}]);
  assert.equal(await hooks.command(token, message(protocol)), true);
  assert.equal(await hooks.command(token, message(protocol)), false);
  assert.deepEqual(calls, ['primary']);
  delayed = true;
  const next = hooks.beginRound(2);
  const delivery = hooks.complete(next, event, protocol);
  await registry.unregister(owner);
  await registry.register(factRef, 'fact');
  await refresh();
  gate.resolve(true);
  assert.equal((await delivery)[0].reason.code, 'E_SUBSCRIPTION_DENIED');
  assert.deepEqual(projections, [{event}]);
});

test('UI23 expiry fences a late renewal and releases the last fact-only observer', async () => {
  const timers = new Set(), transitions = [];
  const win = {setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout(fn) { timers.delete(fn); }};
  const row = {consumerId: replyCounterX.id, subscriptionId: 'documentFact', enabled: true, revision: 1,
    installationId: 'extension:' + replyCounterX.id, generation: crypto.randomUUID(),
    subscription: replyCounterX.initialData.documentFact};
  const reply = {ok: true, data: {enabled: true, expiresAt: Date.now() + 60000, registrations: [row],
    source: {...source, url: 'https://chatgpt.com/c/example'}}};
  const late = Promise.withResolvers();
  const api = {runtime: {id: 'extension', onMessage: {addListener() {}, removeListener() {}}, sendMessage: () => reply}};
  const watch = watchDocumentSubscription({api, win, setActive: enabled => transitions.push(enabled)});
  await new Promise(setImmediate);
  assert.equal(watch.commandActive(), false);
  const [expire, renew] = timers;
  api.runtime.sendMessage = () => late.promise;
  const pending = renew();
  expire();
  late.resolve(reply);
  await pending;
  assert.deepEqual(transitions, [true, false]);
  assert.equal(timers.size, 0);
  assert.equal(watch.valid(), false);
  watch.dispose();
});

test('UI23 shares one observer, excludes a mid-turn joiner and retires each subscription separately', async () => {
  const {registry, refresh, install, observers, calls, denied} = host();
  assert.equal(await refresh(), 0);
  assert.equal(observers.size, 0);
  const a = await registry.register(install('first'), 'command');
  assert.equal(await refresh(), 1);
  const [hooks] = observers;
  const first = hooks.beginRound(1);
  await registry.register(install('second'), 'command');
  assert.equal(await refresh(), 2);
  assert.equal(observers.size, 1);
  assert.equal(await hooks.command(first, message('second.v1')), false);
  assert.equal(hooks.beginRound(1), null);
  const next = hooks.beginRound(2);
  const attempts = await Promise.all([hooks.command(next, message('second.v1')), hooks.command(next, message('first.v1'))]);
  assert.deepEqual(attempts, [true, false]);
  assert.deepEqual(calls, ['second']);
  assert.equal(await registry.unregister(a), true);
  assert.equal(await refresh(), 1);
  assert.equal(observers.size, 1);
  const late = hooks.beginRound(3);
  denied.add('second');
  assert.equal(await refresh(), 0);
  assert.equal(observers.size, 0);
  assert.equal(await hooks.command(late, message('second.v1')), false);
  assert.deepEqual(calls, ['second']);
});

test('host-only declarations, permission and cross-adapter route conflicts preserve the original owner', async () => {
  const {registry, install, denied, refresh, observers, calls} = host();
  await assert.rejects(registry.register({enabled: true, permissions: ['all']}, 'command'), {code: 'E_SUBSCRIPTION_DENIED'});
  await assert.rejects(registry.register(install('bad', 'command', {permissions: ['all']}), 'command'));
  const ref = install('first');
  const original = await registry.register(ref, 'command');
  assert.equal(await registry.register(ref, 'command'), original);
  assert.equal(await registry.unregister({...original}), false);
  denied.add('other');
  const conflict = install('other', 'command', {adapter: 'different', protocol: 'first.v1'});
  await assert.rejects(registry.register(conflict, 'command'), {code: 'E_SUBSCRIPTION_DENIED'});
  denied.clear();
  await assert.rejects(registry.register(conflict, 'command'), {code: 'E_SUBSCRIPTION_CONFLICT'});
  await refresh();
  const [hooks] = observers;
  await assert.rejects(hooks.command(hooks.beginRound(1), {...message('first.v1'), consumerId: 'other'}));
  assert.equal(await hooks.command(hooks.beginRound(2), message('first.v1')), true);
  assert.deepEqual(calls, ['first']);
});

test('revocation then rejoin does not restore an in-flight round, including after permission awaits', async () => {
  const pending = Promise.withResolvers();
  const {registry, install, refresh, calls, observers} = host({authorize: (_, {operation}) =>
    operation === 'command' ? pending.promise : true});
  const ref = install('first');
  const original = await registry.register(ref, 'command');
  await registry.register(install('second'), 'command');
  await refresh();
  const [hooks] = observers;
  const delivery = hooks.command(hooks.beginRound(1), message('first.v1'));
  await registry.unregister(original);
  await registry.register(ref, 'command');
  await refresh();
  pending.resolve(true);
  await assert.rejects(delivery, {code: 'E_SUBSCRIPTION_DENIED'});
  assert.deepEqual(calls, []);
});

test('navigation retires the old lease before observing the replacement', async () => {
  const released = Promise.withResolvers();
  const observers = [];
  const {registry, install, refresh} = host({observe: (_, __, hooks) => {
    observers.push(hooks);
    return () => released.promise;
  }});
  await registry.register(install('first'), 'command');
  await refresh();
  const [old] = observers;
  const token = old.beginRound(0);
  const replacement = registry.reconcile({...source, url: site + '/thread/2'}, adapter);
  const latest = registry.reconcile({...source, url: site + '/thread/3'}, adapter);
  assert.equal(await old.command(token, message('first.v1')), false);
  assert.equal(observers.length, 1);
  released.resolve();
  assert.equal(await replacement, 0);
  assert.equal(await latest, 1);
  assert.equal(observers.length, 2);
  assert.equal(await registry.detach(source, adapter), false);
  assert.equal(old.beginRound(1), null);
});

const factRoute = {event: fact.event, protocol: fact.protocol};
test('facts commit once per consumer across races and worker recreation, query cannot issue a command', async () => {
  const {registry, options, install, storage, denied, calls, refresh, observers} = host();
  const first = install('first', 'fact', factRoute);
  const a = await registry.register(first, 'fact');
  await registry.register(install('second', 'fact', factRoute), 'fact');
  const reader = await registry.register(install('first', 'query'), 'query');
  assert.equal(await refresh(), 0);
  assert.equal(observers.size, 0);
  await assert.rejects(registry.query(a, fact.recordId));
  await assert.rejects(registry.query({...reader}, fact.recordId));
  await assert.rejects(registry.publishFact({...fact, prompt: 'private'}));
  const outcomes = await Promise.all([registry.publishFact(fact), registry.publishFact(fact)]);
  assert.equal(outcomes.flat().filter(item => item.value).length, 2);
  const restored = createPageSubscriptionRegistry(options);
  await restored.register(first, 'fact');
  assert.deepEqual(await restored.publishFact(fact), [{status: 'fulfilled', value: false}]);
  assert.equal(storage.value('frameworkKV', 'first'), 1);
  assert.equal(storage.value('frameworkKV', 'second'), 1);
  assert.deepEqual(await registry.query(reader, fact.recordId), {owner: 'first', recordId: fact.recordId});
  denied.add('first');
  await assert.rejects(registry.query(reader, fact.recordId), {code: 'E_SUBSCRIPTION_DENIED'});
  assert.deepEqual(calls, []);
});

test('projection rollback permits retry, denied owners receive no facts', async () => {
  let attempt = 0;
  const {registry, storage, install, denied} = host({onFact: async (_, __, tx) => {
    await tx.put('frameworkKV', true, 'projection');
    if (++attempt === 1) throw new Error('rollback');
  }});
  await registry.register(install('first', 'fact', factRoute), 'fact');
  await registry.register(install('second', 'fact', factRoute), 'fact');
  denied.add('second');
  const first = await registry.publishFact(fact);
  assert.equal(first[0].status, 'rejected');
  assert.equal(first[1].reason.code, 'E_SUBSCRIPTION_DENIED');
  assert.equal(storage.value('frameworkKV', 'projection'), undefined);
  assert.equal((await registry.publishFact(fact))[0].value, true);
  assert.equal(attempt, 2);
});

test('query rechecks access before returning an asynchronous read', async () => {
  const started = Promise.withResolvers();
  const result = Promise.withResolvers();
  const {registry, install, denied} = host({onQuery() { started.resolve(); return result.promise; }});
  const owner = await registry.register(install('reader', 'query'), 'query');
  const read = registry.query(owner, 'record-1');
  await started.promise;
  denied.add('reader');
  result.resolve({private: true});
  await assert.rejects(read, {code: 'E_SUBSCRIPTION_DENIED'});
});
