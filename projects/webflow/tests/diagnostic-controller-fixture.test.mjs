import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {requiresChatGPTOriginalAProof, assertOriginalADispatchIntent, assertOriginalAReceipt}
  from '../trusted/chatgpt-result-adapter.js';
import {fakeBuiltinSource} from '../../../tests/environment/builtin-support.mjs';
import {createOfflineController} from '../../../tests/environment/offline-controller-support.mjs';
import {createCloudRunnerLoop} from '../../../src/cloud-control/runner.js';
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {decodeValue as decodeControlValue} from '../../../src/framework/control/value.js';
import {builtinIdentity} from '../../../src/libs/identity.js';
import {CHATGPT_BRIDGE_PROTOCOL, installChatGPTBridgeTriggerGate}
  from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {inspectChatGPTEditsOnPage, readChatGPTEdit} from '../../../src/native-agent/workspace-chatgpt.js';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {createWebTaskIngress} from '../../../src/page-events/web-task-ingress.js';
import {createChatGPTTriggerObservations,createWebFlowDiagnosticsHost} from '../trusted/chatgpt-trigger-diagnostics.js';
import {createRunAuthority} from '../../../src/platform/host/authority.js';
import {decodeValue} from '../../../src/platform/page-port/codec.js';
import {CONTRACT_HASH, CONTRACT_VERSION} from '../../../src/platform/protocol.js';
import {PACKAGED_TASK_RESOURCES} from '../../../src/platform/tasks/builtin-releases.js';
import {ensureBuiltinTasks} from '../../../src/platform/tasks/service.js';
import {createRunHost} from '../../../src/run-host.js';
import {installPackagedPageSession, PAGE_SESSION_MESSAGE} from '../../../src/scripting/packaged/page-session.js';
import {CLOUD_RUNNER_DOCUMENT_PATH, SIDEPANEL_DOCUMENT_PATH} from '../../../src/tool-document-url.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';

const root = 'https://chatgpt.com/';
const protocol = 'webflow.task.intent.v2';
const taskId = 'chatgpt.conversation.create';
const version = '0.2.3';
const release = PACKAGED_TASK_RESOURCES.find(row => row.taskId === taskId && row.version === version);
const fixtureJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

function event() {
  const listeners = new Set();
  return {listeners, addListener: listener => listeners.add(listener), removeListener: listener => listeners.delete(listener)};
}

function storageArea() {
  const data = {};
  return {
    get: async keys => Object.fromEntries([keys].flat().map(key => [key, structuredClone(data[key])])),
    set: async values => { Object.assign(data, structuredClone(values)); }
  };
}

// Chrome identities and navigation are fixture-local. A is read by the real
// serialized reply reader. B uses the real packaged page session and Locator.
function browserFixture(candidateText, forbidden) {
  const id = 'webflow-offline-fixture';
  const getURL = path => 'chrome-extension://' + id + '/' + path;
  const windowId = 7;
  const source = {tabId: 4, documentId: 'offline-source-a', url: root + 'c/offline-fixture'};
  const contexts = [];
  const tool = (contextType, documentId, path) => {
    const sender = {id, documentId, url: getURL(path), frameId: 0};
    contexts.push({contextType, documentId, documentUrl: sender.url, frameId: 0, windowId, incognito: false});
    return sender;
  };
  const panel = tool('SIDE_PANEL', 'offline-panel', SIDEPANEL_DOCUMENT_PATH + '?hostInstanceId=review');
  const owner = tool('OFFSCREEN_DOCUMENT', 'offline-offscreen', CLOUD_RUNNER_DOCUMENT_PATH);
  const page = {id, url: source.url, documentId: source.documentId, frameId: 0, tab: {id: source.tabId}};
  const a = new JSDOM('<main><div data-message-author-role="user" data-message-id="offline-user-message">Prepare a fixture draft.</div>' +
    '<div data-talvt-turn-state="complete" data-message-author-role="assistant"><pre><code class="language-opendesk-task"></code></pre></div></main>',
  {url: source.url, runScripts: 'outside-only'});
  a.window.document.querySelector('code').textContent = candidateText;
  a.window.TextEncoder = TextEncoder;

  const b = new JSDOM('<form><textarea id="prompt-textarea"></textarea><button type="submit" data-testid="send-button">Send</button></form>',
    {url: root});
  const editor = b.window.document.querySelector('textarea');
  editor.getBoundingClientRect = () => ({left: 10, top: 10, width: 130, height: 28, right: 140, bottom: 38});
  const inputs = [];
  editor.addEventListener('input', () => inputs.push(editor.value));
  for (const type of ['submit', 'click']) b.window.document.querySelector('form').addEventListener(type, e => {
    e.preventDefault();
    forbidden('B ' + type);
  });
  const pageMessages = event();
  const pageSession = installPackagedPageSession({api: {runtime: {id, onMessage: pageMessages}},
    document: b.window.document, packageURLs: []});
  const close = () => { pageSession.dispose(); a.window.close(); b.window.close(); };

  const frames = new Map([[source.tabId, source]]);
  const frame = entry => ({frameId: 0, documentId: entry.documentId, url: entry.url, documentLifecycle: 'active'});
  const tab = (tabId, entry) => ({id: tabId, url: entry.url, windowId, active: tabId === source.tabId, incognito: false});
  const bTabId = 5, bDocumentId = 'offline-target-b';
  const targetEvents = [];
  const api = {
    runtime: {id, getURL, onMessage: event(), sendMessage: () => forbidden('runtime send'),
      getContexts: async ({contextTypes, documentIds, documentUrls} = {}) => contexts.filter(row =>
        (!contextTypes || contextTypes.includes(row.contextType)) && (!documentIds || documentIds.includes(row.documentId)) &&
        (!documentUrls || documentUrls.includes(row.documentUrl)))},
    storage: {local: storageArea(), session: storageArea(), onChanged: event()},
    permissions: {contains: async ({origins}) => origins.length === 1 && origins[0] === root + '*', onRemoved: event()},
    webNavigation: {onCommitted: event(), onHistoryStateUpdated: event(),
      getFrame: async ({tabId}) => frames.has(tabId) ? frame(frames.get(tabId)) : undefined,
      getAllFrames({tabId}, reply) {
        const rows = frames.has(tabId) ? [frame(frames.get(tabId))] : [];
        return reply ? reply(rows) : Promise.resolve(rows);
      }},
    tabs: {onRemoved: event(), async get(tabId) {
      if (!frames.has(tabId)) throw Error('No tab with id ' + tabId);
      return tab(tabId, frames.get(tabId));
    }, async create({url, active}) {
      if (active !== false || !url.startsWith(getURL('ui/target-bootstrap.html?creationId=')) || frames.has(bTabId))
        return forbidden('unexpected tab creation');
      frames.set(bTabId, {url, documentId: 'offline-bootstrap'});
      targetEvents.push('create');
      return tab(bTabId, frames.get(bTabId));
    }, async update(tabId, changes) {
      if (tabId !== bTabId || frames.get(tabId)?.documentId !== 'offline-bootstrap' ||
        changes.url !== root || Object.keys(changes).length !== 1) return forbidden('unexpected navigation');
      frames.set(tabId, {url: root, documentId: bDocumentId});
      targetEvents.push('navigate');
      return tab(tabId, frames.get(tabId));
    }, async remove(tabId) {
      if (tabId !== bTabId) return forbidden('unexpected removal');
      frames.delete(tabId);
      targetEvents.push('remove');
    }, sendMessage(tabId, message, options, reply) {
      // Only in-process packaged protocol messages to B are allowed. Reject
      // all A messages and every B action besides reads and the single fill.
      if (tabId !== bTabId || frames.get(tabId)?.documentId !== bDocumentId ||
        options?.documentId !== bDocumentId || options.frameId !== 0 || message.type !== PAGE_SESSION_MESSAGE)
        return forbidden('unexpected tab message');
      if (message.action === 'execute') {
        const {method, args} = message.envelope.operation;
        if (!['url', 'locatorRead', 'locatorPrepare', 'locatorCommit'].includes(method) ||
          (['locatorPrepare', 'locatorCommit'].includes(method) && decodeControlValue(args)[1].action !== 'fill'))
          return forbidden('unexpected B operation ' + method);
      } else if (!['ping', 'cancel'].includes(message.action)) return forbidden('unexpected page protocol action');
      const [listener] = pageMessages.listeners;
      listener(message, {id}, reply);
    }},
    scripting: {async executeScript({target, func, args, world}) {
      if (func !== inspectChatGPTEditsOnPage || world !== 'ISOLATED' ||
        target.tabId !== source.tabId || target.documentIds?.length !== 1 || target.documentIds[0] !== source.documentId)
        return forbidden('unexpected script injection');
      const result = runInContext('(' + func.toString() + ')(' + JSON.stringify(args[0]) + ')', a.getInternalVMContext());
      return [{frameId: 0, documentId: source.documentId, result}];
    }}
  };
  return {api, source, page, panel, owner, windowId, editor, inputs, targetEvents, close};
}

test('one reviewed V2 fixture reaches the original offline Controller and exact durable Result without site send',
  {timeout: 20000}, async t => {
    assert.ok(release);
    const pkg = await fixtureJson('../../../' + release.sourcePath);
    const app = await fixtureJson('../webflow.opendesk-tool.json');
    const prompt = 'Offline Web Flow fixture draft';
    const intent = {protocol, candidateId: 'offline-v2-controller-candidate', taskId,
      args: {prompt, send: false}, returnMode: 'none'};
    const candidateText = JSON.stringify(intent);
    const forbiddenCalls = [], networkAttempts = [], workers = [];
    const forbidden = call => { forbiddenCalls.push(call); throw Error(call); };
    t.mock.method(globalThis, 'fetch', () => forbidden('host fetch'));
    const fixture = browserFixture(candidateText, forbidden);
    const {api, source, page, panel, owner, windowId} = fixture;
    const storage = createTaskAcceptanceStorage();
    let runner;
    t.after(async () => {
      try { await runner?.dispose(); }
      finally { storage.close(); fixture.close(); }
    });
    const authority = createRunAuthority({api, storage, session: 'webflow-offline-controller',
      loadBuiltin: async () => fakeBuiltinSource,
      taskReleases: {defaults: [], optional: []}});
    const broker = {storage, authority};
    const register = (hostInstanceId, sender) => authority.registerHost({hostInstanceId,
      claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, sender);
    await register('review', panel);
    const catalog = await ensureBuiltinTasks({storage, namespace: 'tool:' + api.runtime.id,
      environment: builtinIdentity(fakeBuiltinSource), defaultReleases: [], optionalReleases: [release],
      loadBuiltinTask: async () => pkg});
    assert.deepEqual(catalog, {status: 'ready', tasks: [{taskId, status: 'available'}]});
    await authority.installTask({taskId, version, manifestHash: release.manifestHash,
      expectedInstalledVersion: null, expectedGeneration: null, expectedInstallationId: null}, panel);
    const {manifest, taskId: installedTaskId, ...installation} = await authority.resolveInstalledTask({taskId}, panel);
    assert.equal(installedTaskId, taskId);
    assert.equal(installation.contentHash, release.sourceHash);
    assert.equal(installation.manifestHash, release.manifestHash);

    let ingress, runnerRequests = 0;
    const ledger = installChatGPTBridgeTriggerGate({api,
      originalAProofPolicy: {requiresChatGPTOriginalAProof, assertOriginalADispatchIntent, assertOriginalAReceipt},
      verifyWebTask: (row, sender) => ingress.verifySubmission(row, sender)});
    const observations = createChatGPTTriggerObservations({loadFoundation: async () => broker});
    ingress = createWebTaskIngress({api, ledger, loadFoundation: async () => broker,
      diagnostics: observations,
      ensureRunner: async () => { runnerRequests++; },
      // Adapt the ingress's private resource loading to the offline builtin
      // identity. The original Authority still verifies the installed Task.
      async verifyTaskScope(scope) {
        const resolved = await authority.resolveInstalledTask({taskId: scope.taskId}, panel);
        const {manifest, taskId: _taskId, ...current} = resolved;
        if (scope.installation && Object.keys(current).some(key => current[key] !== scope.installation[key]))
          throw Object.assign(Error('Installed fixture Task changed'), {code: 'E_BRIDGE_REVISION'});
        return {...manifest, installation: current};
      }});
    const diagnosticsHost = createWebFlowDiagnosticsHost({
      api, ledger, loadFoundation: async () => broker, diagnostics: observations,
      settingsSender: sender => ingress.verifySettingsSender(sender),
      assertSource: src => ingress.verifyDiagnosticSource(src),
      captureScope: src => ingress.captureDiagnosticScope(src),
      simulateChatGPT: input => ingress.simulateChatGPT(input),
      developerDiagnostics: true
    });
    const request = (kind, payload, sender = owner) => {
      const msg = {protocol: WEB_TASK_PROTOCOL, kind, ...payload};
      return diagnosticsHost.accepts(msg) ? diagnosticsHost.handle(msg, sender) : ingress.handle(msg, sender);
    };
    const callChat = (kind, payload) => ingress.handleChatGPT({protocol: CHATGPT_BRIDGE_PROTOCOL, kind, ...payload}, page);
    const runs = () => storage.transaction(['runs'], 'readonly', async tx =>
      (await tx.all('runs')).filter(row => row.tag === 'controller-run'));
    const read = await readChatGPTEdit(api, source, undefined, {protocols: [protocol], taskIntent: true, requireComplete: true});
    const event = {candidateText: read.blocks[0], turnKey: read.turnKey, answerKey: read.answerKey,
      roundKey: crypto.randomUUID(), attemptKey: crypto.randomUUID(), persistentAuto: true};
    await assert.rejects(callChat('auto-task', {...event, attemptKey: crypto.randomUUID()}), {code: 'E_WEBFLOW_NOT_REGISTERED'});
    await api.storage.local.set({[SIDEBAR_TOOL_STORE]: [app]});
    const registration = await register('runner', owner);
    const {requestId, pendingApproval} = await callChat('auto-task', event);
    assert.equal(pendingApproval, true);
    assert.equal(await request('claim'), null);
    assert.deepEqual(await runs(), []);
    assert.equal(runnerRequests, 0);

    const pending = await ledger.inspectWebTask(requestId);
    assert.deepEqual(pending.scope.installation, installation);
    assert.equal(pending.scope.returnMode, 'none');
    assert.deepEqual(pending.scope.args, intent.args);
    const approval = {protocol: CHATGPT_BRIDGE_PROTOCOL, kind: 'v2-approve-pending',
      pendingRequest: {requestId, source, candidate: pending.candidate}, scope: pending.scope};
    const [approvalListener] = api.runtime.onMessage.listeners;
    const approve = sender => new Promise(resolve => assert.equal(approvalListener(approval, sender, resolve), true));
    assert.equal((await approve(page)).error.code, 'E_BRIDGE_SENDER');
    const approved = await approve(panel);
    assert.equal(approved.ok, true, JSON.stringify(approved));
    assert.equal(approved.data.approved, true);
    assert.equal(await request('claim'), null, 'approval must precede the original ready message');
    assert.deepEqual(await callChat('background-ready', {requestId}), {requestId, ready: true});
    assert.equal(runnerRequests, 1);
    assert.deepEqual(await runs(), []);

    const client = {ready: Promise.resolve(registration), cloud: {cloudStatus: async () => ({enabled: false})},
      controller: Object.fromEntries(['startControllerRun', 'snapshotControllerRun', 'controllerOperation',
        'finishControllerRun', 'retireControllerTarget', 'stopControllerRun'].map(method => [method, args => {
        const invoke = () => authority[method](args, owner);
        return method === 'startControllerRun' ? ledger.withControllerAdmission(args, owner, invoke) : invoke();
      }]))};
    const host = createRunHost({api, client, document: null, templateModuleFactory: null,
      controllerFactory: ({context}) => {
        workers.push(context.identity.runId);
        return createOfflineController({context, networkAttempts});
      }});
    const settlements = [];
    runner = createCloudRunnerLoop({client, host, webTasks: {claim: () => request('claim'),
      async settle(id) { settlements.push(await request('settle', {requestId: id})); },
      reconcile: () => request('reconcile')}});
    const {runId, resultId} = await runner.tick();
    const completion = await host.completion;
    assert.equal(completion.state, 'completed', JSON.stringify(completion));
    assert.equal(completion.retirement.state, 'released');

    const persisted = await storage.transaction(['results'], 'readonly', tx => tx.all('results'));
    assert.equal(persisted.length, 1);
    const [result] = persisted;
    assert.equal(result.runId, runId);
    assert.equal(result.resultId, resultId);
    assert.equal(result.state, 'completed');
    assert.equal(result.outcome.ok, true);
    const value = decodeValue(result.outcome.valueWire);
    assert.deepEqual(value, {kind: 'chatgpt.conversation.create.result', version: 2, status: 'draft-prepared',
      send: false, messageConfirmed: false, conversationId: null, conversationUrl: null, sourceUrl: root,
      promptChars: prompt.length, readbackConfirmed: true, observedAt: value.observedAt});
    assert.equal(new Date(value.observedAt).toISOString(), value.observedAt);
    const receipt = {requestId, runId, resultId, state: 'completed', delivery: 'not-required'};
    assert.deepEqual(settlements, [receipt]);
    assert.deepEqual(await request('query', {requestId}, page), receipt);
    const historyRows = await request('history', {source}, panel);
    assert.equal(historyRows.length, 1);
    const [history] = historyRows;
    assert.equal(history.requestId, requestId);
    assert.deepEqual(history.receipt, {execution: 'completed', persistence: 'verified', release: 'released',
      delivery: 'not-required', runId, resultId, value});
    const diagnostic = await request('diagnostic-read', {source, windowId, requestId}, panel);
    assert.equal(diagnostic.targetUnavailable, false);
    assert.equal(diagnostic.requests.length, 1);
    const diagnosticRow = diagnostic.requests[0];
    for (const [key, expected] of Object.entries({requestId, taskId, taskVersion: version, runId, resultId,
      state: 'consumed', runState: 'confirmed', resultState: 'confirmed', executionState: 'completed',
      deliveryState: 'not-required', releaseState: 'released'})) assert.equal(diagnosticRow[key], expected, key);
    assert.ok(diagnostic.events.some(row => row.stage === 'registration' && row.status === 'rejected' &&
      row.code === 'E_WEBFLOW_NOT_REGISTERED' && row.requestId === undefined));
    assert.deepEqual(diagnostic.events.filter(row => row.requestId === requestId).map(row => [row.stage, row.status]), [
      ['receive', 'received'], ['parse', 'confirmed'], ['registration', 'confirmed'], ['match', 'confirmed'],
      ['admission', 'pending-approval'], ['dispatch', 'armed']
    ]);
    assert.ok(!JSON.stringify(diagnostic).includes(prompt));
    assert.deepEqual(await request('diagnostic-verify', {source, windowId, fence: diagnostic.fence}, panel),
      {validUntil: diagnostic.validUntil});

    assert.equal(await runner.tick(), null);
    assert.deepEqual((await runs()).map(row => [row.requestId, row.runId, row.resultId]), [[requestId, runId, resultId]]);
    assert.deepEqual(workers, [runId]);
    assert.deepEqual(fixture.inputs, [prompt]);
    assert.equal(fixture.editor.value, prompt);
    assert.deepEqual(fixture.targetEvents, ['create', 'navigate']);
    assert.deepEqual(forbiddenCalls, []);
    assert.deepEqual(networkAttempts, []);
    t.diagnostic(JSON.stringify({requestId, runId, resultId, status: completion.state,
      forbiddenHostCalls: forbiddenCalls.length, workerNetworkAttempts: networkAttempts.length}));
  });
