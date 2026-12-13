import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryStorage} from '../../../tests/foundation/page-port-fixtures.test.mjs';
import {encodeValue} from '../../../src/platform/page-port/codec.js';
import {REVIEWED_BUILTIN_TASK_RELEASES} from '../../../src/platform/tasks/builtin-releases.js';
import {createWebFlowCoordinator} from '../trusted/workflow-coordinator.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {CLOUD_RUNNER_DOCUMENT_PATH} from '../../../src/tool-document-url.js';
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {CHATGPT_TASK_PROFILE} from '../../../src/page-events/web-task-contract.js';
import {createWebTaskIngress} from '../../../src/page-events/web-task-ingress.js';
import {watchDocumentSubscription} from '../../../src/page-events/document-subscriptions.js';
import {installedKey} from '../../../src/platform/tasks/contract.js';
import {digestUtf8} from '../../../src/platform/protocol.js';
import {assertOriginalADispatchIntent, assertOriginalAReceipt, originalADispatchIntent,
  requiresChatGPTOriginalAProof} from '../trusted/chatgpt-result-adapter.js';

const workflowId = 'workflow-test';
const root = {
  binding: {workflowId, sourceOrigin: 'https://chatgpt.com', sourceTabId: 1,
    sourceDocumentId: 'document-a', conversationId: 'conversation-a', anchorMessageId: 'anchor-0001'},
  deliveryKey: 'delivery-b', workflowDeadlineAt: 9000, oneShotPermitId: 'permit-b'
};
const taskId = 'chatgpt.conversation.create';
const release = REVIEWED_BUILTIN_TASK_RELEASES.find(row => row.taskId === taskId && row.version === '0.2.3');
const installation = {scriptId: 'task:' + taskId + ':0.2.3', installationId: 'install-01', generation: 1,
  revision: 1, version: '0.2.3', manifestHash: release.manifestHash, contentHash: release.sourceHash};
const parent = {taskId, requestId: 'request-b', candidateId: 'candidate-b', targetUrl: 'https://chatgpt.com/',
  installation, returnMode: 'none', args: {send: true, prompt: 'test'}};
const child = {...parent, requestId: 'request-c', candidateId: 'candidate-c', args: {send: false, prompt: 'draft'}};
const candidate = {candidateId: child.candidateId, text: JSON.stringify({protocol: 'webflow.task.intent.v2',
  candidateId: child.candidateId, taskId, args: child.args, returnMode: 'none'})};
const conversationId = crypto.randomUUID();
const conversationUrl = 'https://chatgpt.com/c/' + conversationId;
const witness = {workflowId, kind: 'controlled-automation', parentRequestId: parent.requestId, runId: 'run-test-b',
  userMessageRef: crypto.randomUUID(), assistantMessageRef: crypto.randomUUID(), replyText: candidate.text};
const continuation = {witness, deliveryKey: 'delivery-c', workflowDeadlineAt: 8000, taskRequest: child,
  binding: {...root.binding, sourceTabId: 2, sourceDocumentId: 'document-b', conversationId,
    anchorMessageId: witness.userMessageRef}};
const revision = {scriptId: installation.scriptId, revision: 1, sourceHash: release.sourceHash};
const run = {tag: 'controller-run', requestId: parent.requestId, runId: witness.runId, resultId: 'result-b',
  state: 'completed', retirementState: 'released', sourceKind: 'saved', scriptId: installation.scriptId,
  revision, contentHash: release.sourceHash, targetDisposition: 'retain-on-success',
  target: {mode: 'owned', tabId: 2, documentId: 'document-b', frameId: 0, allowedOrigin: 'https://chatgpt.com'},
  retainedTarget: {tabId: 2, documentId: 'document-b', origin: 'https://chatgpt.com', url: conversationUrl}};
const value = {kind: 'chatgpt.conversation.create.result', version: 2, status: 'reply-complete', send: true,
  messageConfirmed: true, conversationId, conversationUrl, sourceUrl: parent.targetUrl, promptChars: 4,
  readbackConfirmed: true, observedAt: new Date(0).toISOString(), userMessageRef: witness.userMessageRef,
  assistantMessageRef: witness.assistantMessageRef, replyText: witness.replyText};
const result = {tag: 'controller-result', runId: run.runId, resultId: run.resultId, revision,
  state: 'completed', sourceKind: 'saved', outcome: {ok: true, valueWire: encodeValue(value)}};
const journalKey = 'web-task-request:' + child.requestId;
const recordKey = 'webflow:coordinator:v1:run:' + workflowId;

function setup(overrides = {}) {
  const storage = memoryStorage();
  const calls = [];
  const options = {storage, locks: {request: (_, work) => work()}, clock: () => 100,
    api: {permissions: {contains: async () => true}}, isSlotAvailable: async () => true,
    verifyLiveSourceA: async () => true, verifyLockB: async () => true,
    executeChildB: async row => {
      calls.push(row.taskRequest?.requestId);
      return row.parent ? {runId: 'run-test-c', resultId: 'result-c'} : {runId: run.runId, resultId: run.resultId};
    },
    verifyControlledRunWitness: async (_, {tx, phase}) => {
      if (phase === 'append') await tx.put('commandJournal', {tag: 'web-task-request', requestId: child.requestId,
        source: {tabId: 2, documentId: 'document-b', url: conversationUrl}, scope: child, candidate,
        originalAAnchorMessageId: witness.userMessageRef,
        invocation: {conversationId, accountScope: 'account-test', officialUserMessageId: witness.userMessageRef, officialAssistantMessageId: witness.assistantMessageRef},
        status: 'prepared', pendingAuto: true, expiresAt: 8000}, journalKey);
      return true;
    },
    deliverToA: async () => { calls.push('deliver'); return {ok: true}; }, ...overrides};
  storage.seed('commandJournal', 'web-task-request:' + parent.requestId, {tag: 'web-task-request',
    requestId: parent.requestId, scope: parent, runId: run.runId, status: 'consumed', controllerAdmitted: true});
  storage.seed('runs', run.runId, run);
  storage.seed('results', run.resultId, result);
  const coord = createWebFlowCoordinator(options);
  const process = () => coord.processQueuedWorkflow(workflowId);
  const approve = (permitId = 'permit-c') => {
    storage.seed('commandJournal', journalKey, {
      ...storage.value('commandJournal', journalKey), status: 'approved', pendingAuto: false, autoGrantId: permitId,
      v2Authorization: {kind: 'draft-once', permitId}, approvalExpiresAt: 4000});
    storage.seed('commandJournal', 'one-shot-permit:["webflow","https://chatgpt.com","request-c"]', {
      requestId: child.requestId, candidateId: child.candidateId, permitId, status: 'approved', expiresAt: 4000});
  };
  return {storage, coord, process, options, calls, approve};
}

const multi = {...root, taskRequest: parent, nextTaskId: taskId};

async function gateScenario(t, taskRequest = parent, {sendOnce = false} = {}) {
  const db = createTaskAcceptanceStorage();
  t.after(() => db.close());
  const options = {storage: db, locks: {request: (_, work) => work()}};
  const coordinator = createWebFlowCoordinator(options);
  const local = {};
  const openLedger = coordinator => createChatGPTBridgeTriggerLedger({idbStorage: db, coordinator,
    originalAProofPolicy: Object.freeze({requiresChatGPTOriginalAProof, assertOriginalADispatchIntent, assertOriginalAReceipt}),
    storage: {get: async key => ({[key]: structuredClone(local[key])}), set: async patch => Object.assign(local, patch)}});
  const ledger = openLedger(coordinator);
  const source = {tabId: 1, documentId: 'document-a', url: parent.targetUrl + 'c/' + crypto.randomUUID()};
  const target = {tabId: 2, documentId: 'document-b', url: conversationUrl};
  const invocation = {accountScope: 'account-test', officialUserMessageId: witness.userMessageRef,
    officialAssistantMessageId: witness.assistantMessageRef};
  const propose = (gate, source, task, proof, text, evidence = {}) => gate.admitWebTask({source, taskId, targetUrl: task.targetUrl,
    ...evidence,
    args: task.args, returnMode: task.returnMode, installation: task.installation, site: CHATGPT_TASK_PROFILE, sourceOrigin: CHATGPT_TASK_PROFILE.origin,
    invocation: proof, originalAAnchorMessageId: proof.officialUserMessageId, allowPending: true,
    candidate: {candidateId: task.candidateId, turnKey: 'turn-1', answerKey: 'answer-2:0', text}});
  const admitted = await propose(ledger, source, taskRequest, {...invocation, officialUserMessageId: crypto.randomUUID(),
    officialAssistantMessageId: crypto.randomUUID()}, JSON.stringify({protocol: 'webflow.task.intent.v2',
    taskId, args: taskRequest.args, returnMode: taskRequest.returnMode, candidateId: taskRequest.candidateId}));
  const {requestId} = admitted;
  const row = await ledger.inspectWebTask(requestId);
  const id = row.workflow?.id;
  const review = {source, requestId, candidate: row.candidate, scope: row.scope, assertCurrent() {}};
  if (sendOnce) {
    const {cardRevision} = await ledger.markV2SendOnceReviewable(review);
    const {grantId} = await ledger.approveV2SendOnce({...review, cardRevision});
    await ledger.dispatchV2SendOnceHandoff({...review, grantId, dispatch: message =>
      ledger.armV2SendOnce({...message, source, assertCurrent() {}})});
  } else {
    await ledger.approveV2Pending(review);
    await ledger.armWebTask(requestId, source);
  }
  const registrationId = crypto.randomUUID();
  await db.transaction(['commandJournal'], 'readwrite', tx => tx.put('commandJournal', {
    tag: 'host', active: true, revoked: false, registrationId, hostInstanceId: crypto.randomUUID(),
    hostDocumentId: 'runner-document', browserSessionIncarnation: 'fixture', hostTabId: null,
    namespace: 'tool:test', hostUrl: 'chrome-extension://test/' + CLOUD_RUNNER_DOCUMENT_PATH
  }, 'host:' + registrationId));
  const claim = () => ledger.claimWebTask({documentId: 'runner-document', verify: item => coordinator.verifyStep(item)});
  assert.equal((await claim()).requestId, requestId);
  // Supply only Controller-side facts here. All Gate rows, grants, bindings,
  // early observations, queue transitions and child decisions use real code.
  const {installation} = taskRequest;
  const authorization = {installationId: installation.installationId, generation: installation.generation};
  const pinnedRevision = {scriptId: installation.scriptId, revision: installation.revision, sourceHash: installation.contentHash};
  const stored = {...run, requestId, runRevision: 3, paramsWire: encodeValue(taskRequest.args), namespace: 'tool:test',
    revision: pinnedRevision, scriptId: installation.scriptId, contentHash: installation.contentHash,
    hostDocumentId: 'runner-document', registrationId, installedTaskAuthorization: {taskId, version: installation.version,
      manifestHash: installation.manifestHash, authorization}};
  await db.transaction(['frameworkKV', 'runs', 'commandJournal'], 'readwrite', async tx => {
    const key = 'web-task-request:' + requestId;
    const original = await tx.get('commandJournal', key);
    await tx.put('commandJournal', {...original, runId: run.runId, controllerAdmitted: true, controllerSubmitted: true}, key);
    await tx.put('frameworkKV', {...installation, tag: 'task-installed-v1', namespace: stored.namespace,
      taskId, authorization, enabled: true}, installedKey(stored.namespace, taskId));
    await tx.put('runs', {...stored, retirementState: 'fenced'}, run.runId);
  });
  const release = async () => {
    await db.transaction(['runs', 'results'], 'readwrite', async tx => {
      await tx.put('runs', stored, run.runId);
      await tx.put('results', {...result, revision: pinnedRevision, outcome: {ok: true, valueWire: encodeValue({...value,
        replyText: 'JSON\n' + candidate.text})}}, run.resultId);
    });
    if (taskRequest.returnMode === 'none')
      await ledger.recordWebTaskNoReturn(requestId, {runId: run.runId, resultId: run.resultId, hostDocumentId: stored.hostDocumentId});
  };
  const append = (proof = invocation, evidence = {}) => propose(ledger, target, child, proof, candidate.text,
    {parentRequestId: requestId, completeReply: 'JSON\n' + candidate.text, ...evidence});
  return {db, id, ledger, source, target, coordinator, invocation, append, claim, release, parent: admitted, propose,
    async restartGate() {
      const restored = createWebFlowCoordinator(options);
      await restored.onStartup();
      return openLedger(restored);
    },
    restart: () => createWebFlowCoordinator(options).onStartup()};
}

function originalASendTask() {
  const pack = REVIEWED_BUILTIN_TASK_RELEASES.find(row => row.taskId === taskId && row.version === '0.2.2');
  return {...parent, returnMode: 'send', installation: {...installation, version: pack.version,
    scriptId: 'task:' + taskId + ':' + pack.version, manifestHash: pack.manifestHash, contentHash: pack.sourceHash}};
}

test('D+06 only a witnessed new pair may pass an unbound original A submit', async t => {
  const task = originalASendTask();
  const h = await gateScenario(t, task);
  const {requestId} = h.parent;
  await h.release();
  const durable = {runId: run.runId, resultId: run.resultId};
  await h.ledger.recordWebTaskObservation(requestId, {...durable, execution: 'completed', persistence: 'verified', release: 'released'});
  const original = await h.ledger.inspectWebTask(requestId);
  const contentSha256 = await digestUtf8('JSON\n' + candidate.text);
  await h.ledger.markWebTaskDelivery(requestId, 'dispatching', originalADispatchIntent(original, requestId, durable, contentSha256));
  const turn = {edited: true, userId: crypto.randomUUID(), assistantId: crypto.randomUUID()};
  const review = fields => h.coordinator.reviewDocumentRound(h.source, {...turn, ...fields});
  await assert.rejects(review(), {code: 'E_WORKFLOW_FEEDBACK'});
  const revision = crypto.randomUUID();
  for (const stage of ['write', 'readback', 'submit']) {
    await h.ledger.advanceWebTaskDelivery(requestId, {...durable, source: h.source, contentSha256, stage, revision, assertCurrent() {}});
  }
  const pending = await h.ledger.inspectWebTask(requestId);
  for (const fields of [{edited: false}, {assistantId: turn.userId}, {userId: ''}, {assistantId: ''}])
    await assert.rejects(review(fields), {code: 'E_WORKFLOW_FEEDBACK'});
  // The reviewed X receiver also sees the fence when Web Flow has been
  // disabled and is absent from the current document's subscriptions.
  const protocol = 'reply-meter.increment.v1';
  const meter = {consumerId: 'reply-meter', subscriptionId: 'documentCommand', enabled: true, revision: 1,
    generation: crypto.randomUUID(), installationId: 'extension:reply-meter', action: 'counter.increment.v1',
    subscription: {kind: 'command', site: 'https://chatgpt.com', adapter: 'chatgpt', event: 'assistant.reply.completed', protocol}};
  const api = {runtime: {id: 'extension', onMessage: {addListener() {}, removeListener() {}},
    async sendMessage({round}) {
      if (round) await review(round);
      return {ok: true, data: {enabled: true, source: h.source, expiresAt: Date.now() + 60000, registrations: [meter]}};
    }}};
  const watch = watchDocumentSubscription({api, win: globalThis, setActive() {}});
  t.after(() => watch.dispose());
  await new Promise(setImmediate);
  const text = JSON.stringify({protocol, action: 'increment'});
  const blocked = watch.beginRound();
  await watch.complete(blocked, {...turn, edited: false});
  await assert.rejects(watch.dispatch(blocked, protocol, text), {code: 'E_WEB_TASK_REVOKED'});
  const independent = watch.beginRound();
  await watch.complete(independent, {...turn, userId: crypto.randomUUID(), assistantId: crypto.randomUUID()});
  const receipt = await watch.dispatch(independent, protocol, text);
  assert.equal(receipt.consumerId, meter.consumerId);
  assert.equal(receipt.count, 1);
  await assert.rejects(watch.dispatch(independent, protocol, text));
  const proof = await review();
  const propose = (roundProof, source = h.source, assistant = turn.assistantId, gate = h.ledger) => {
    const candidateId = crypto.randomUUID();
    const text = JSON.stringify({...JSON.parse(candidate.text), candidateId});
    return h.propose(gate, source, {...child, candidateId, installation: task.installation},
      {accountScope: h.invocation.accountScope, officialUserMessageId: turn.userId, officialAssistantMessageId: assistant},
      text, {roundProof});
  };
  await assert.rejects(propose(crypto.randomUUID()), {code: 'E_WORKFLOW_FEEDBACK'});
  await assert.rejects(propose(proof, {...h.source, documentId: 'document-other'}), {code: 'E_WORKFLOW_FEEDBACK'});
  await assert.rejects(propose(proof, h.source, crypto.randomUUID()), {code: 'E_WORKFLOW_FEEDBACK'});
  await assert.rejects(propose(proof, h.source, turn.assistantId, await h.restartGate()), {code: 'E_WORKFLOW_FEEDBACK'});
  const next = await propose(proof);
  assert.equal(next.pendingApproval, true);
  assert.equal((await h.ledger.listWebTasks()).length, 2);
  assert.deepEqual(await h.ledger.inspectWebTask(requestId), pending);
});

test('UI22 Gate rejects original A feedback across conversations and restart, then admits a fresh manual turn pending review', async t => {
  const task = originalASendTask();
  const h = await gateScenario(t, task);
  const {requestId} = h.parent;
  await h.release();
  const durable = {runId: run.runId, resultId: run.resultId};
  await h.ledger.recordWebTaskObservation(requestId, {...durable, execution: 'completed', persistence: 'verified', release: 'released'});
  const original = await h.ledger.inspectWebTask(requestId);
  const contentSha256 = await digestUtf8('JSON\n' + candidate.text);
  await h.ledger.markWebTaskDelivery(requestId, 'dispatching', originalADispatchIntent(original, requestId, durable, contentSha256));
  const messageId = crypto.randomUUID();
  const propose = (gate, source, officialUserMessageId) => {
    const candidateId = crypto.randomUUID();
    const text = JSON.stringify({...JSON.parse(candidate.text), candidateId});
    return h.propose(gate, source, {...child, candidateId, installation: task.installation},
      {accountScope: h.invocation.accountScope, officialUserMessageId, officialAssistantMessageId: crypto.randomUUID()}, text);
  };
  // An unresolved dispatch has no official A message ID. Same-conversation
  // human and feedback turns cannot be distinguished until the receipt lands.
  await assert.rejects(propose(h.ledger, h.source, crypto.randomUUID()), {code: 'E_WORKFLOW_FEEDBACK'});
  const messageProof = {...durable, source: h.source, messageId, contentSha256, aiReplyObserved: true};
  const revision = crypto.randomUUID();
  const advance = (stage, current = revision) => h.ledger.advanceWebTaskDelivery(requestId,
    {...durable, source: h.source, contentSha256, stage, revision: current, assertCurrent() {}});
  await assert.rejects(advance('submit'), {code: 'E_BRIDGE_REPLAY'});
  await advance('write');
  await assert.rejects(advance('write'), {code: 'E_BRIDGE_REPLAY'});
  await advance('readback');
  await assert.rejects(h.ledger.confirmWebTaskDelivery(requestId, messageProof), {code: 'E_CHAT_DELIVERY_PROOF'});
  await assert.rejects(advance('submit', crypto.randomUUID()), {code: 'E_BRIDGE_REPLAY'});
  await advance('submit');
  await assert.rejects(advance('submit'), {code: 'E_BRIDGE_REPLAY'});
  await h.ledger.confirmWebTaskDelivery(requestId, messageProof);
  const confirmed = await h.ledger.inspectWebTask(requestId);
  await assert.rejects(propose(h.ledger, h.source, messageId), {code: 'E_WORKFLOW_FEEDBACK'});
  const restarted = await h.restartGate();
  const moved = {...h.source, documentId: 'document-other', url: parent.targetUrl + 'c/' + crypto.randomUUID()};
  await assert.rejects(propose(restarted, moved, messageId), {code: 'E_WORKFLOW_FEEDBACK'});
  const reopened = {...h.source, documentId: 'document-a-reopened'};
  await assert.rejects(propose(restarted, reopened, messageId), {code: 'E_WORKFLOW_FEEDBACK'});
  assert.equal((await restarted.listWebTasks()).length, 1);
  const receipt = await restarted.inspectWebTask(requestId);
  assert.equal(receipt.webDelivery, 'delivered');
  assert.equal(receipt.webObservation.messageId, messageId);
  assert.deepEqual(receipt.webObservation, confirmed.webObservation);
  assert.deepEqual(receipt.webDispatchIntent, confirmed.webDispatchIntent);
  const manual = crypto.randomUUID();
  const next = await propose(restarted, reopened, manual);
  const pending = await restarted.inspectWebTask(next.requestId);
  assert.notEqual(next.requestId, requestId);
  assert.notEqual(next.jobId, h.parent.jobId);
  assert.equal(pending.originalAAnchorMessageId, manual);
  assert.equal(pending.status, 'prepared');
  assert.equal(pending.pendingAuto, true);
  assert.equal((await restarted.listWebTasks()).length, 2);
  assert.equal(await restarted.claimWebTask({documentId: 'runner-document', verify() {}}), null);
});

test('D02 B send-once pays for the original B only and C still needs its own draft-once', async t => {
  const h = await gateScenario(t, parent, {sendOnce: true});
  const b = await h.ledger.inspectWebTask(h.parent.requestId);
  const flow = await h.coordinator.readWorkflow(h.id);
  assert.equal(b.v2Authorization.kind, 'send-once');
  assert.equal(flow.remainingBudget, 0);
  assert.deepEqual(flow.bDebit, {requestId: h.parent.requestId, jobId: h.parent.jobId,
    grantId: b.v2Authorization.permitId, consumedAt: b.consumedAt});
  await h.release();
  const {requestId} = await h.append();
  assert.equal(await h.claim(), null);
  await approveChild(h, requestId);
  const c = await h.claim();
  assert.equal(c.requestId, requestId);
  assert.equal(c.v2Authorization.kind, 'draft-once');
  assert.notEqual(c.autoGrantId, b.autoGrantId);
  assert.equal(c.scope.args.send, false);
  assert.equal(await h.claim(), null);
  const current = await h.coordinator.readWorkflow(h.id);
  assert.equal(current.remainingBudget, 0);
  assert.deepEqual(current.bDebit, flow.bDebit);
});

test('D02 C cannot use another request’s B debit', async t => {
  const h = await gateScenario(t);
  await h.release();
  const key = 'webflow:coordinator:v1:run:' + h.id;
  await h.db.transaction(['frameworkKV'], 'readwrite', async tx => {
    const flow = await tx.get('frameworkKV', key);
    flow.bDebit.requestId = crypto.randomUUID();
    await tx.put('frameworkKV', flow, key);
  });
  await assert.rejects(h.append(), {code: 'E_WORKFLOW_WITNESS'});
  assert.equal((await h.ledger.listWebTasks()).length, 1);
});

test('UI21 Gate stages early output, appends once after release and requires a fresh C permit', async t => {
  const h = await gateScenario(t);
  await assert.rejects(h.append(), {code: 'E_WORKFLOW_WAITING_PARENT'});
  assert.equal((await h.ledger.listWebTasks()).length, 1);
  await h.release();
  assert.equal((await h.restart())[0].status, 'WAITING_PARENT');
  await assert.rejects(h.append({...h.invocation, officialAssistantMessageId: crypto.randomUUID()}), {code: 'E_WORKFLOW_WITNESS'});
  const {requestId, jobId} = await h.append();
  assert.notEqual(jobId, h.parent.jobId);
  const row = await h.ledger.inspectWebTask(requestId);
  assert.deepEqual(row.workflow, {id: h.id, step: 'C', parentRequestId: h.parent.requestId});
  assert.equal((await h.coordinator.readWorkflow(h.id)).childRequestId, requestId);
  await assert.rejects(h.append(), {code: 'E_BRIDGE_REPLAY'});
  assert.equal(await h.claim(), null);
  await approveChild(h, requestId);
  assert.equal((await h.claim()).requestId, requestId);
  assert.equal(await h.claim(), null);
});

async function approveChild(h, requestId) {
  const row = await h.ledger.inspectWebTask(requestId);
  const review = {source: h.target, requestId, scope: row.scope, candidate: row.candidate, assertCurrent() {}};
  await assert.rejects(h.ledger.approveV2Pending(review), {code: 'E_WEBFLOW_V2_DENIED'});
  await h.ledger.markV2DraftOnceReviewable(review);
  const {cardRevision} = await h.ledger.inspectWebTask(requestId);
  const {grantId} = await h.ledger.approveV2DraftOnce({...review, cardRevision});
  await h.ledger.dispatchV2DraftOnceHandoff({...review, grantId, dispatch: message =>
    h.ledger.armV2DraftOnce({...message, source: h.target, assertCurrent() {}})});
}

async function stopParent(h) {
  const {tabId, documentId, url} = h.source;
  const tab = {id: tabId, url};
  const api = {
    runtime: {id: 'test', sendMessage: async message => {
      assert.equal(message.kind, 'stop-owned');
      assert.equal(message.requestId, h.parent.requestId);
      assert.equal(message.runId, run.runId);
      return {ok: true};
    }},
    tabs: {get: async () => tab}, storage: {},
    permissions: {contains: async () => true, onRemoved: {addListener() {}}},
    webNavigation: {getFrame: async () => ({documentId, url, documentLifecycle: 'active'})}
  };
  const ingress = createWebTaskIngress({api, ledger: h.ledger, loadFoundation: async () => ({storage: h.db})});
  const receipt = await ingress.handleChatGPT({kind: 'background-stop', requestId: h.parent.requestId},
    {id: api.runtime.id, frameId: 0, tab, documentId, url});
  assert.equal(receipt.cancelled, true);
  assert.equal((await h.ledger.inspectWebTask(h.parent.requestId)).status, 'revoked');
  assert.equal((await h.coordinator.readWorkflow(h.id)).status, 'STOPPED');
}

for (const phase of ['prepared', 'approved', 'approved-child-first', 'submitted']) {
  test('UI21 background-stop after released B with C ' + phase, async t => {
    const h = await gateScenario(t);
    await h.release();
    const {requestId} = await h.append();
    if (phase !== 'prepared') await approveChild(h, requestId);
    if (phase === 'approved-child-first') {
      // The acceptance store iterates in insertion order. Exercise both Gate write orders.
      await h.db.transaction(['commandJournal'], 'readwrite', async tx => {
        const key = 'web-task-request:' + h.parent.requestId;
        const row = await tx.get('commandJournal', key);
        await tx.delete('commandJournal', key);
        await tx.put('commandJournal', row, key);
      });
    }
    if (phase === 'submitted') {
      assert.equal((await h.claim()).requestId, requestId);
      await h.db.transaction(['commandJournal'], 'readwrite', async tx => {
        const key = 'web-task-request:' + requestId;
        const row = await tx.get('commandJournal', key);
        await tx.put('commandJournal', {...row, controllerAdmitted: true, controllerSubmitted: true, runId: 'run-test-c'}, key);
      });
    }
    const before = await h.ledger.inspectWebTask(requestId);
    const expectedStatus = {prepared: 'prepared', approved: 'approved', 'approved-child-first': 'approved', submitted: 'consumed'};
    assert.equal(before.status, expectedStatus[phase]);
    await stopParent(h);
    const after = await h.ledger.inspectWebTask(requestId);
    if (phase === 'submitted') assert.deepEqual(after, before);
    else assert.equal(after.status, 'revoked');
    assert.equal(await h.claim(), null);
  });
}

test('UI21 Gate rejects an unrelated account, mismatched result witness and stopped parent after restart', async t => {
  const h = await gateScenario(t);
  await h.release();
  await assert.rejects(h.append(h.invocation, {parentRequestId: crypto.randomUUID()}), {code: 'E_WORKFLOW_WITNESS'});
  await assert.rejects(h.append(h.invocation, {completeReply: candidate.text}), {code: 'E_WORKFLOW_WITNESS'});
  await assert.rejects(h.append({...h.invocation, accountScope: 'account-other'}), {code: 'E_WORKFLOW_FEEDBACK'});
  await assert.rejects(h.append({...h.invocation, officialAssistantMessageId: crypto.randomUUID()}), {code: 'E_WORKFLOW_WITNESS'});
  await h.coordinator.stopWorkflow(h.id);
  await h.restart();
  await assert.rejects(h.append(), {code: 'E_WORKFLOW_EDGE'});
  assert.equal((await h.ledger.listWebTasks()).length, 1);
});

test('D02–03 missing executor costs zero, simultaneous startup and dequeue spend once', async () => {
  const {storage, coord, options, calls} = setup({standingMultiStepEnabled: true});
  const budgetId = 'budget-01';
  const remaining = () => storage.value('frameworkKV', 'webflow:coordinator:v1:budget:' + budgetId).remainingBudget;
  await coord.seedStandingBudget({budgetId, totalSteps: 2});
  await coord.enqueue({...root, permitMode: 'standing-multi-step', budgetId});
  const unbound = createWebFlowCoordinator({...options, executeChildB: null});
  const blocked = await unbound.processQueuedWorkflow(workflowId);
  assert.equal(blocked.status, 'BLOCKED_DEPENDENCY');
  assert.equal(blocked.childBCreated, false);
  assert.equal(remaining(), 2);
  storage.seed('frameworkKV', 'webflow:coordinator:v1:queue', []);
  await Promise.all([coord.onStartup(), coord.processQueuedWorkflow(workflowId), coord.processQueuedWorkflow(workflowId)]);
  assert.equal(remaining(), 1);
  assert.deepEqual(calls, [undefined, 'deliver']);
});

test('D04 and D10 unknown execution or lost delivery ACK cannot replay', async () => {
  for (const loss of ['executeChildB', 'deliverToA']) {
    let count = 0;
    const {coord, process} = setup({[loss]: async () => { count++; throw new Error('lost'); }});
    await coord.enqueue(root);
    assert.equal((await process()).status, 'UNKNOWN');
    await coord.onStartup();
    await assert.rejects(process(), {code: 'E_WORKFLOW_UNKNOWN_HALTED'});
    assert.equal(count, 1);
  }
});

test('D05 draft completion cannot be promoted into a continuation', async () => {
  const {coord, process, calls} = setup();
  await assert.rejects(coord.enqueue({...multi, taskRequest: child}), {code: 'E_WORKFLOW_EDGE'});
  await coord.enqueue({...root, taskRequest: child});
  assert.equal((await process()).delivery, 'not-required');
  await coord.enqueue(continuation);
  await coord.onStartup();
  assert.deepEqual(calls, ['request-c']);
});

test('UI22 original A receipt blocks its own message after navigation, independent anchors can enqueue', async () => {
  const taskRequest = originalASendTask();
  const messageId = 'controlled-message';
  const contentSha256 = 'a'.repeat(64);
  const {storage, coord, process, options} = setup({deliverToA: async () => ({ok: true, messageId, contentSha256})});
  const observation = {runId: run.runId, resultId: run.resultId};
  storage.seed('commandJournal', 'web-task-request:' + taskRequest.requestId, {
    tag: 'web-task-request', requestId: taskRequest.requestId, scope: taskRequest, source: {url: parent.targetUrl},
    originalAAnchorMessageId: root.binding.anchorMessageId, autoGrantId: root.oneShotPermitId, webObservation: observation,
    webDispatchIntent: {...observation, workflowId: taskRequest.requestId, deliveryKey: run.resultId,
      authorizationRef: root.oneShotPermitId, anchorMessageId: root.binding.anchorMessageId, contentSha256}});
  await coord.enqueue({...root, taskRequest});
  assert.equal((await process()).status, 'COMPLETED');
  const restarted = createWebFlowCoordinator(options);
  const next = {...root, deliveryKey: 'delivery-next', oneShotPermitId: 'permit-next',
    binding: {...root.binding, workflowId: 'workflow-next', sourceDocumentId: 'new-document', anchorMessageId: messageId}};
  await assert.rejects(restarted.enqueue(next), {code: 'E_WORKFLOW_BINDING_CONFLICT'});
  assert.equal((await restarted.enqueue({...next, binding: {...next.binding, anchorMessageId: 'user-next'}})).status, 'QUEUED');
});

test('D06–09 early candidate waits for released valueWire, appends once and requires independent approval', async () => {
  let complete;
  const running = Promise.withResolvers();
  const {coord, storage, calls, process, approve} = setup({executeChildB: async row => {
    calls.push(row.taskRequest.requestId);
    if (row.parent) return {runId: 'run-test-c', resultId: 'result-c'};
    return new Promise(resolve => { complete = resolve; running.resolve(); });
  }});
  await coord.enqueue(multi);
  const work = process();
  await running.promise;
  storage.seed('runs', run.runId, {...run, retirementState: 'fenced'});
  assert.equal((await coord.enqueue(continuation)).status, 'B_CREATING');
  complete({runId: run.runId, resultId: run.resultId});
  assert.equal((await work).status, 'WAITING_PARENT');
  assert.equal(storage.value('commandJournal', journalKey), undefined);
  storage.seed('runs', run.runId, run);
  await Promise.all([coord.onStartup(), process()]);
  const pending = await coord.enqueue(continuation);
  assert.equal(pending.status, 'PENDING_APPROVAL');
  assert.equal(pending.parent.childRequestId, child.requestId);
  assert.equal((await process()).status, 'PENDING_APPROVAL');
  assert.equal((await coord.verifyStepContinuationWitness(witness)).verified, true);
  approve(root.oneShotPermitId);
  await assert.rejects(process(), {code: 'E_WORKFLOW_PERMIT'});
  approve();
  await Promise.all([process(), process()]);
  assert.deepEqual(calls, ['request-b', 'request-c']);
  assert.equal((await coord.readWorkflow(workflowId)).status, 'COMPLETED');
});

test('D07–08 rejects forged status, wrong request, invalid wire and skipped step', async () => {
  const {coord, storage, process} = setup();
  await coord.enqueue(multi);
  await process();
  await assert.rejects(coord.verifyStepContinuationWitness({...witness, authorityVerified: true}), {code: 'E_WORKFLOW_WITNESS'});
  await assert.rejects(coord.enqueue({...continuation, taskRequest: {...child, taskId: 'skip'}}), {code: 'E_WORKFLOW_EDGE'});
  storage.seed('runs', run.runId, {...run, requestId: 'other-run'});
  await assert.rejects(coord.enqueue(continuation), {code: 'E_WORKFLOW_WITNESS'});
  storage.seed('runs', run.runId, run);
  storage.seed('results', run.resultId, {...result, outcome: {ok: true, value}});
  await assert.rejects(process(), {code: 'E_BRIDGE_RESULT'});
  assert.equal(storage.value('commandJournal', journalKey), undefined);
});

test('startup recovers the original released B after index loss, never resubmits', async () => {
  const {coord, storage, calls} = setup();
  const row = await coord.enqueue(multi);
  storage.seed('frameworkKV', recordKey, {...row, status: 'B_CREATING', claimId: 'claim-old'});
  storage.seed('frameworkKV', 'webflow:coordinator:v1:queue', []);
  storage.seed('runs', run.runId, {...run, retirementState: 'fenced'});
  await coord.enqueue(continuation);
  await coord.onStartup();
  assert.equal((await coord.readWorkflow(workflowId)).status, 'B_CREATING');
  storage.seed('runs', run.runId, run);
  await coord.onStartup();
  assert.equal((await coord.readWorkflow(workflowId)).status, 'PENDING_APPROVAL');
  assert.deepEqual(calls, []);
});

for (const phase of ['before-append', 'pending', 'claimed']) {
  test('D09 stop wins at ' + phase, async () => {
    const {coord, storage, process, calls, approve} = setup({verifyLockB: async (_, row) => {
      if (row.parent && row.status === 'CLAIMED') await coord.stopWorkflow(workflowId);
      return true;
    }});
    await coord.enqueue(multi);
    await process();
    if (phase === 'before-append') await coord.stopWorkflow(workflowId);
    await coord.enqueue(continuation);
    if (phase === 'pending') await coord.stopWorkflow(workflowId);
    if (phase === 'claimed') { approve(); await process(); }
    await coord.onStartup();
    assert.equal(storage.value('frameworkKV', recordKey).status, 'STOPPED');
    assert.equal(storage.value('commandJournal', journalKey)?.status, phase === 'before-append' ? undefined : 'revoked');
    assert.deepEqual(calls, ['request-b']);
  });
}
