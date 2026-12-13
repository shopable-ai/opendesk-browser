import test from 'node:test';
import assert from 'node:assert/strict';
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {CHATGPT_TASK_PROFILE} from '../../../src/page-events/web-task-contract.js';
import {createRunAuthority} from '../../../src/platform/host/authority.js';
import {encodeValue} from '../../../src/platform/page-port/codec.js';
import {CONTRACT_VERSION, CONTRACT_HASH, canonical} from '../../../src/platform/protocol.js';
import {REVIEWED_BUILTIN_TASK_RELEASES} from '../../../src/platform/tasks/builtin-releases.js';
import {CLOUD_RUNNER_DOCUMENT_PATH} from '../../../src/tool-document-url.js';
import {createWebFlowCoordinator} from '../trusted/workflow-coordinator.js';
import {WEBFLOW_AUTO_GRANTS_KEY} from '../src/auto-grants.js';

const taskId = 'chatgpt.conversation.create';
const release = REVIEWED_BUILTIN_TASK_RELEASES.find(item => item.taskId === taskId && item.version === '0.2.3');
const installation = {scriptId: 'task:' + taskId + ':0.2.3', revision: 1, version: release.version,
  installationId: 'install-01', generation: 1, manifestHash: release.manifestHash, contentHash: release.sourceHash};
const args = {send: true, prompt: 'handoff'};
const targetUrl = CHATGPT_TASK_PROFILE.origin + '/';
const verify = async () => () => {};

async function fixture(t, {queued = false, sendOnce = false} = {}) {
  const db = createTaskAcceptanceStorage();
  t.after(() => db.close());
  const local = {};
  const storage = {get: async key => ({[key]: structuredClone(local[key])}), set: async patch => Object.assign(local, patch)};
  let now = Date.now();
  const clock = () => now;
  const api = {runtime: {id: 'test', getURL: path => 'chrome-extension://test/' + path}};
  const authority = createRunAuthority({storage: db, api, session: 'browser-session'});
  async function register(documentId) {
    const sender = {id: api.runtime.id, url: api.runtime.getURL(CLOUD_RUNNER_DOCUMENT_PATH), documentId, frameId: 0};
    const {registrationId} = await authority.registerHost({hostInstanceId: crypto.randomUUID(),
      claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, sender);
    return {registrationId, documentId};
  }
  const original = await register('runner-original');
  function open() {
    const coordinator = createWebFlowCoordinator({storage: db, clock, locks: {request: (_, work) => work()}});
    const ledger = createChatGPTBridgeTriggerLedger({idbStorage: db, storage, coordinator, clock});
    return {ledger, coordinator};
  }
  const {ledger, coordinator} = open();
  const source = {tabId: 1, documentId: 'source-original', url: targetUrl + 'c/' + crypto.randomUUID()};
  const invocation = {accountScope: 'account-test', officialUserMessageId: crypto.randomUUID(),
    officialAssistantMessageId: crypto.randomUUID()};
  const candidateId = 'candidate-b';
  const text = JSON.stringify({protocol: 'webflow.task.intent.v2', taskId, candidateId, args, returnMode: 'none'});
  const {requestId} = await ledger.admitWebTask({source, taskId, args, installation, targetUrl, returnMode: 'none',
    site: CHATGPT_TASK_PROFILE, sourceOrigin: CHATGPT_TASK_PROFILE.origin, allowPending: true,
    invocation, originalAAnchorMessageId: invocation.officialUserMessageId,
    candidate: {candidateId, turnKey: 'turn-1', answerKey: 'answer-2:0', text}});
  const row = await ledger.inspectWebTask(requestId);
  const review = {requestId, source, scope: row.scope, candidate: row.candidate, assertCurrent() {}};
  if (sendOnce) {
    const {cardRevision} = await ledger.markV2SendOnceReviewable(review);
    const {grantId} = await ledger.approveV2SendOnce({...review, cardRevision});
    await ledger.dispatchV2SendOnceHandoff({...review, grantId, dispatch: message =>
      ledger.armV2SendOnce({...message, source, assertCurrent() {}})});
  } else {
    await ledger.approveV2Pending(review);
    await ledger.armWebTask(requestId, source);
  }
  const claim = (gate, host, check = verify) => gate.claimWebTask({documentId: host.documentId, verify: check});
  const flow = () => coordinator.readWorkflow(row.workflow.id);
  const lose = (documentGone = true) => authority.loseHost(original.registrationId, {documentGone});
  if (queued) return {db, ledger, coordinator, requestId, original, open, claim, flow, lose, register};
  const [first, duplicate] = await Promise.all([claim(ledger, original), claim(ledger, original)]);
  assert.equal(first.requestId, requestId);
  assert.equal(duplicate, null);
  const request = {requestId, paramsWire: encodeValue(args), source: {kind: 'saved', scriptId: installation.scriptId,
    contentHash: installation.contentHash, revision: 1}, target: {mode: 'owned', url: targetUrl},
    expectedTaskGeneration: installation.generation, expectedTaskInstallationId: installation.installationId};
  const next = await register('runner-next');
  return {db, ledger, local, coordinator, request, requestId, first, flow, lose, next, original, register, open, claim,
    expire() { now = first.approvalExpiresAt; }};
}

function assertDebit(flow, claim) {
  assert.equal(flow.remainingBudget, 0);
  assert.deepEqual(flow.bDebit, {requestId: claim.requestId, jobId: claim.jobId,
    grantId: claim.autoGrantId, consumedAt: claim.consumedAt});
}

async function changeFlow(h, update) {
  const key = 'webflow:coordinator:v1:run:' + (await h.flow()).workflowId;
  await h.db.transaction(['frameworkKV'], 'readwrite', async tx => {
    const flow = await tx.get('frameworkKV', key);
    update(flow);
    await tx.put('frameworkKV', flow, key);
  });
}

for (const sendOnce of [true, false]) {
  test('D02: a Host retired during verification cannot consume B / ' + (sendOnce ? 'single' : 'standing'), async t => {
    const h = await fixture(t, {queued: true, sendOnce});
    const before = await h.flow();
    const result = await h.claim(h.ledger, h.original, async () => {
      await h.lose();
      return () => {};
    });
    assert.equal(result, null);
    assert.deepEqual(await h.flow(), before);
    assert.equal((await h.ledger.inspectWebTask(h.requestId)).status, 'approved');
    const next = await h.register('runner-replacement');
    const winner = await h.claim(h.ledger, next);
    assert.equal(winner.webClaim.registrationId, next.registrationId);
    assertDebit(await h.flow(), winner);
    assert.equal(await h.claim(h.ledger, next), null);
  });
}

for (const sendOnce of [true, false]) {
  test('D02: source revocation during the B claim digest prevents debit / ' + (sendOnce ? 'single' : 'standing'), async t => {
    const h = await fixture(t, {queued: true, sendOnce});
    const {source} = await h.ledger.inspectWebTask(h.requestId);
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    let revocation;
    t.mock.method(crypto.subtle, 'digest', async (algorithm, bytes) => {
      const hash = await digest(algorithm, bytes);
      // Interleave after the permit checks, before the claim transaction. The denial write queues behind this claim.
      const text = new TextDecoder().decode(bytes);
      if (!revocation && text.includes(h.requestId) && text.includes('"status":"consumed"')) {
        revocation = h.ledger.revokeSource(source.tabId);
      }
      return hash;
    });
    await assert.rejects(h.claim(h.ledger, h.original), {code: 'E_WEB_TASK_REVOKED'});
    assert.ok(revocation);
    await revocation;
    const stopped = await h.flow();
    assert.equal(stopped.status, 'STOPPED');
    assert.equal(stopped.remainingBudget, 1);
    assert.equal(stopped.bDebit, undefined);
    const row = await h.ledger.inspectWebTask(h.requestId);
    assert.equal(row.status, 'revoked');
    assert.equal(row.consumedAt, undefined);
    assert.equal(row.webClaim, undefined);
    assert.deepEqual(await h.db.transaction(['runs'], 'readonly', tx => tx.all('runs')), []);
    assert.equal(await h.claim(h.open().ledger, h.original), null);
  });
}

test('D02: a revoked standing grant cannot block a later send-once B', async t => {
  const h = await fixture(t, {queued: true});
  const {ledger} = h;
  await ledger.revokeAuto(taskId);
  const source = {tabId: 2, documentId: 'source-next', url: targetUrl + 'c/' + crypto.randomUUID()};
  const invocation = {accountScope: 'account-test', officialUserMessageId: crypto.randomUUID(),
    officialAssistantMessageId: crypto.randomUUID()};
  const candidateId = 'candidate-next';
  const nextArgs = {send: true, prompt: 'second'};
  const text = JSON.stringify({protocol: 'webflow.task.intent.v2', taskId, candidateId, args: nextArgs, returnMode: 'none'});
  const {requestId} = await ledger.admitWebTask({source, taskId, args: nextArgs, installation, targetUrl, returnMode: 'none',
    site: CHATGPT_TASK_PROFILE, sourceOrigin: CHATGPT_TASK_PROFILE.origin, allowPending: true,
    invocation, originalAAnchorMessageId: invocation.officialUserMessageId,
    candidate: {candidateId, turnKey: 'turn-2', answerKey: 'answer-3:0', text}});
  const row = await ledger.inspectWebTask(requestId);
  const review = {source, requestId, scope: row.scope, candidate: row.candidate, assertCurrent() {}};
  const {cardRevision} = await ledger.markV2SendOnceReviewable(review);
  const {grantId} = await ledger.approveV2SendOnce({...review, cardRevision});
  await ledger.dispatchV2SendOnceHandoff({...review, grantId, dispatch: message =>
    ledger.armV2SendOnce({...message, source, assertCurrent() {}})});

  const winner = await h.claim(ledger, h.original);
  assert.equal(winner?.requestId, requestId);
  assert.equal(winner.v2Authorization.kind, 'send-once');
  assert.equal(winner.autoGrantId, grantId);
  assert.equal(await h.claim(ledger, h.original), null);
  assertDebit(await h.coordinator.readWorkflow(row.workflow.id), winner);
  const old = await h.flow();
  assert.equal(old.remainingBudget, 1);
  assert.equal(old.bDebit, undefined);
  assert.equal((await ledger.inspectWebTask(h.requestId)).consumedAt, undefined);
});

test('D02: normal and startup Gates share one original B debit', async t => {
  const h = await fixture(t, {queued: true});
  const queued = await h.flow();
  assert.equal(queued.remainingBudget, 1);
  assert.equal(queued.bDebit, undefined);
  const restored = h.open();
  const startup = restored.coordinator.onStartup().then(() => h.claim(restored.ledger, h.original));
  const attempts = await Promise.allSettled([startup, h.claim(h.ledger, h.original)]);
  for (const item of attempts) if (item.status === 'rejected') assert.equal(item.reason.code, 'E_BRIDGE_REPLAY');
  const winners = attempts.map(item => item.value).filter(Boolean);
  assert.equal(winners.length, 1);
  assert.equal(winners[0].requestId, h.requestId);
  const current = await h.flow();
  assertDebit(current, winners[0]);
  assert.equal(current.revision, queued.revision + 1);
  assert.equal(await h.claim(h.open().ledger, h.original), null);
  assert.deepEqual(await h.flow(), current);
});

test('D02: legacy queued B can spend once, an already claimed legacy B cannot spend again', async t => {
  const h = await fixture(t, {queued: true});
  await changeFlow(h, flow => { delete flow.remainingBudget; delete flow.rootGrantId; });
  const winner = await h.claim(h.open().ledger, h.original);
  assertDebit(await h.flow(), winner);
  await changeFlow(h, flow => { delete flow.remainingBudget; delete flow.bDebit; });
  const before = await h.flow();
  const restored = h.open();
  await restored.coordinator.onStartup();
  assert.equal(await h.claim(restored.ledger, h.original), null);
  assert.deepEqual(await h.flow(), before);
});

test('D02: a legacy approved V2 row without a permit kind keeps its original grant', async t => {
  const h = await fixture(t, {queued: true});
  await changeFlow(h, flow => { delete flow.remainingBudget; });
  await changeOriginal(h, row => {
    row.v2Authorization = {grantId: row.autoGrantId, epoch: row.autoEpoch, approvedAt: row.approvedAt};
  });
  const original = await h.ledger.inspectWebTask(h.requestId);
  const winner = await h.claim(h.open().ledger, h.original);
  assert.equal(winner.autoGrantId, original.autoGrantId);
  assertDebit(await h.flow(), winner);
  assert.equal(await h.claim(h.ledger, h.original), null);
});

for (const [reason, update, code] of [
  ['exhausted', flow => { flow.remainingBudget = 0; }, 'E_WORKFLOW_BUDGET_EXHAUSTED'],
  ['inflated', flow => { flow.remainingBudget = 2; }, 'E_WORKFLOW_BUDGET_EXHAUSTED'],
  ['existing debit', flow => { flow.bDebit = {requestId: flow.rootRequestId}; }, 'E_WORKFLOW_BUDGET_EXHAUSTED'],
  ['legacy B in progress', flow => { delete flow.remainingBudget; flow.status = 'B_CREATING'; }, 'E_WORKFLOW_EDGE'],
  ['another job', flow => { flow.rootJobId = crypto.randomUUID(); }, 'E_WORKFLOW_EDGE'],
  ['another grant', flow => { flow.rootGrantId = crypto.randomUUID(); }, 'E_WORKFLOW_PERMIT'],
  ['expired workflow', flow => { flow.workflowDeadlineAt = 0; }, 'E_WORKFLOW_DEADLINE_EXPIRED']
]) test('D02: no B claim or journal mutation with ' + reason, async t => {
  const h = await fixture(t, {queued: true});
  await changeFlow(h, update);
  const original = await h.ledger.inspectWebTask(h.requestId);
  const before = await h.flow();
  await assert.rejects(h.claim(h.ledger, h.original), {code});
  assert.deepEqual(await h.flow(), before);
  assert.deepEqual(await h.ledger.inspectWebTask(h.requestId), original);
});

test('D02: a stale approved row with a prior consumption cannot recreate a legacy budget', async t => {
  const h = await fixture(t, {queued: true});
  await changeFlow(h, flow => { delete flow.remainingBudget; });
  await changeOriginal(h, row => { row.consumedAt = row.approvedAt; });
  const before = await h.flow();
  await assert.rejects(h.claim(h.ledger, h.original), {code: 'E_WORKFLOW_EDGE'});
  assert.deepEqual(await h.flow(), before);
});

test('D02: B rejects a draft permit, a mismatched send permit and a missing one-shot record', async t => {
  const h = await fixture(t, {queued: true});
  const before = await h.flow();
  for (const [kind, permitId] of [['draft-once', before.rootGrantId], ['send-once', crypto.randomUUID()],
    ['send-once', before.rootGrantId]]) {
    await changeOriginal(h, row => {
      row.v2Authorization = {kind, permitId, grantId: row.autoGrantId, epoch: 0, approvedAt: row.approvedAt};
      row.autoEpoch = 0;
    });
    await assert.rejects(h.db.transaction(['frameworkKV', 'commandJournal'], 'readwrite', async tx => {
      const previous = await tx.get('commandJournal', 'web-task-request:' + h.requestId);
      const next = {...previous, status: 'consumed', consumedAt: previous.approvedAt, webHostDocumentId: h.original.documentId};
      await h.coordinator.transitionStep(tx, previous, next, h.requestId);
    }), {code: 'E_WORKFLOW_PERMIT'});
    assert.deepEqual(await h.flow(), before);
  }
});

test('D02: stop during initial verification wins without a debit', async t => {
  const h = await fixture(t, {queued: true});
  const {workflowId} = await h.flow();
  await assert.rejects(h.claim(h.ledger, h.original, () => h.coordinator.stopWorkflow(workflowId)),
    {code: 'E_BRIDGE_REPLAY'});
  const stopped = await h.flow();
  assert.equal(stopped.status, 'STOPPED');
  assert.equal(stopped.remainingBudget, 1);
  assert.equal(stopped.bDebit, undefined);
  assert.equal((await h.ledger.inspectWebTask(h.requestId)).status, 'revoked');
  assert.equal(await h.claim(h.open().ledger, h.original), null);
});

for (const sendOnce of [false, true]) test('D02: Authority retires the old document before exactly one new Host inherits the original B claim / ' +
  (sendOnce ? 'send-once' : 'standing'), async t => {
  const h = await fixture(t, {sendOnce});
  const before = await h.flow();
  assert.equal(before.status, 'B_CREATING');
  assertDebit(before, h.first);
  await h.lose(false);
  const {ledger, coordinator} = h.open();
  await coordinator.onStartup();
  assert.equal(await h.claim(ledger, h.next), null);
  await h.lose();
  const other = await h.register('runner-other');
  const attempts = await Promise.all([h.claim(ledger, h.next), h.claim(h.open().ledger, other)]);
  const winners = attempts.filter(Boolean);
  assert.equal(winners.length, 1);
  const [winner] = winners;
  assert.deepEqual(await h.flow(), before);
  for (const key of ['requestId', 'jobId', 'workflow', 'candidate', 'invocation', 'source', 'scope', 'autoGrantId',
    'autoEpoch', 'v2Authorization', 'consumedAt', 'approvedAt', 'approvalExpiresAt']) assert.deepEqual(winner[key], h.first[key], key);
  assert.notEqual(winner.webHostDocumentId, h.original.documentId);
  assert.equal(await h.claim(ledger, h.original), null);
  let submissions = 0;
  const submit = fence => { fence(); submissions++; };
  await ledger.withControllerAdmission(h.request, submit, verify);
  await assert.rejects(ledger.withControllerAdmission(h.request, submit, verify), {code: 'E_BRIDGE_REPLAY'});
  assert.equal(submissions, 1);
});

for (const [reason, update] of [
  ['missing debit', flow => { delete flow.bDebit; }],
  ['missing both fields', flow => { delete flow.remainingBudget; delete flow.bDebit; }],
  ['restored budget', flow => { flow.remainingBudget = 1; }],
  ['changed request', flow => { flow.bDebit.requestId = crypto.randomUUID(); }],
  ['changed job', flow => { flow.bDebit.jobId = crypto.randomUUID(); }],
  ['changed grant', flow => { flow.bDebit.grantId = crypto.randomUUID(); }],
  ['changed consumption time', flow => { flow.bDebit.consumedAt++; }]
]) test('D02: send-once refuses Host transfer with ' + reason, async t => {
  const h = await fixture(t, {sendOnce: true});
  await h.lose();
  const original = await h.ledger.inspectWebTask(h.requestId);
  await changeFlow(h, update);
  const before = await h.flow();
  assert.equal(await h.claim(h.open().ledger, h.next), null);
  assert.deepEqual(await h.ledger.inspectWebTask(h.requestId), original);
  assert.deepEqual(await h.flow(), before);
});

test('D02: legacy standing B can transfer its original claim without creating a debit', async t => {
  const h = await fixture(t);
  await h.lose();
  await changeFlow(h, flow => { delete flow.remainingBudget; delete flow.bDebit; });
  const before = await h.flow();
  const winner = await h.claim(h.open().ledger, h.next);
  assert.equal(winner.requestId, h.requestId);
  assert.equal(winner.webHostDocumentId, h.next.documentId);
  assert.equal(winner.consumedAt, h.first.consumedAt);
  assert.equal(winner.autoGrantId, h.first.autoGrantId);
  assert.deepEqual(await h.flow(), before);
});

test('D03: missing executor blocks before consumption and only the original approval can resume', async t => {
  const h = await fixture(t, {queued: true});
  const original = await h.ledger.inspectWebTask(h.requestId);
  const unavailable = async () => { throw Object.assign(Error('missing'), {code: 'E_MODULE_NOT_INSTALLED'}); };
  await assert.rejects(h.claim(h.ledger, h.original, unavailable), {code: 'E_MODULE_NOT_INSTALLED'});
  const blocked = await h.flow();
  assert.equal(blocked.status, 'BLOCKED_DEPENDENCY');
  assert.equal(blocked.remainingBudget, 1);
  assert.equal(blocked.bDebit, undefined);
  assert.equal(blocked.lastError.code, 'E_WORKFLOW_DEPENDENCY_MISSING');
  const restored = h.open();
  await restored.coordinator.onStartup();
  await assert.rejects(h.claim(restored.ledger, h.original, unavailable), {code: 'E_MODULE_NOT_INSTALLED'});
  assert.deepEqual(await h.flow(), blocked);
  assert.deepEqual(await h.ledger.inspectWebTask(h.requestId), original);
  const winner = await h.claim(restored.ledger, h.original);
  assert.equal(winner.requestId, h.requestId);
  assert.equal(winner.autoGrantId, original.autoGrantId);
  assertDebit(await h.flow(), winner);
  assert.equal((await h.flow()).status, 'B_CREATING');
  assert.equal((await h.flow()).lastError, undefined);
  assert.equal(await h.claim(h.ledger, h.original), null);
});

test('D03: a late missing-dependency response cannot overwrite a concurrent claim', async t => {
  const h = await fixture(t, {queued: true});
  const lost = async () => {
    assert.equal((await h.claim(h.open().ledger, h.original)).requestId, h.requestId);
    throw Object.assign(Error('missing'), {code: 'E_MODULE_NOT_INSTALLED'});
  };
  await assert.rejects(h.claim(h.ledger, h.original, lost), {code: 'E_MODULE_NOT_INSTALLED'});
  assert.equal((await h.flow()).status, 'B_CREATING');
});

test('D04: an uncertain call into Authority never yields another claim', async t => {
  const h = await fixture(t);
  await assert.rejects(h.ledger.withControllerAdmission(h.request, () => { throw Error('ACK lost'); }, verify), /ACK lost/);
  await h.coordinator.onStartup();
  assert.equal((await h.flow()).status, 'B_CREATING');
  await h.lose();
  await h.open().coordinator.onStartup();
  assert.equal((await h.flow()).status, 'UNKNOWN');
  assert.equal(await h.claim(h.open().ledger, h.next), null);
});

test('D02: revocation while the source is being verified wins against transfer', async t => {
  const h = await fixture(t);
  await h.lose();
  const check = async () => {
    await h.coordinator.stopWorkflow(h.first.workflow.id);
    return () => {};
  };
  assert.equal(await h.claim(h.open().ledger, h.next, check), null);
  assert.equal((await h.flow()).status, 'STOPPED');
  assertDebit(await h.flow(), h.first);
  assert.equal((await h.ledger.inspectWebTask(h.requestId)).status, 'revoked');
});

test('D02: source fence and expiry are rechecked at the transfer transaction', async t => {
  const h = await fixture(t);
  await h.lose();
  const {ledger} = h.open();
  assert.equal(await h.claim(ledger, h.next, async () => {}), null);
  await assert.rejects(h.claim(ledger, h.next, async () => () => { throw Error('binding changed'); }), /binding changed/);
  assert.equal(await h.claim(ledger, h.next, async () => { h.expire(); return () => {}; }), null);
  assert.equal((await h.ledger.inspectWebTask(h.requestId)).webHostDocumentId, h.original.documentId);
});

function changeOriginal(h, update) {
  return h.db.transaction(['commandJournal'], 'readwrite', async tx => {
    const key = 'web-task-request:' + h.requestId;
    const row = await tx.get('commandJournal', key);
    update(row);
    await tx.put('commandJournal', row, key);
  });
}

test('D04: interrupted original Run halts an early continuation even after the deadline and index loss', async t => {
  const h = await fixture(t);
  const runId = crypto.randomUUID();
  const run = {tag: 'controller-run', requestId: h.requestId, runId, state: 'running', namespace: 'tool:test',
    resultId: crypto.randomUUID(), revision: {sourceHash: installation.contentHash},
    registrationId: h.original.registrationId, hostDocumentId: h.original.documentId};
  await changeOriginal(h, row => Object.assign(row, {claimAttempted: true, controllerSubmitted: true,
    controllerAdmitted: true, runId}));
  const saveRun = () => h.db.transaction(['runs'], 'readwrite', tx => tx.put('runs', run, runId));
  await saveRun();
  await h.coordinator.onStartup();
  const live = await h.flow();
  assert.equal(live.status, 'B_CREATING');
  run.state = 'interrupted';
  await saveRun();
  await h.db.transaction(['frameworkKV'], 'readwrite', async tx => {
    await tx.put('frameworkKV', {...live, early: {runId}, workflowDeadlineAt: 0},
      'webflow:coordinator:v1:run:' + live.workflowId);
    await tx.put('frameworkKV', [], 'webflow:coordinator:v1:queue');
  });
  await h.open().coordinator.onStartup();
  const unknown = await h.flow();
  assert.equal(unknown.status, 'UNKNOWN');
  assert.equal(unknown.haltedOnUnknown, true);
  assert.equal(unknown.bRunId, runId);
  assert.equal(unknown.resultId, undefined);
  assert.equal(unknown.childRequestId, undefined);
  assert.equal(await h.claim(h.open().ledger, h.next), null);
  await h.coordinator.onStartup();
  assert.deepEqual(await h.flow(), unknown);

  const result = {tag: 'controller-result', namespace: run.namespace, runId, resultId: run.resultId,
    state: run.state, revision: run.revision};
  const saveResult = value => h.db.transaction(['results'], 'readwrite', tx => tx.put('results', value, run.resultId));
  await saveResult(result);
  await h.coordinator.onStartup();
  assert.deepEqual(await h.flow(), unknown);
  run.retirementState = 'released';
  await saveRun();
  await saveResult({...result, runId: crypto.randomUUID()});
  await h.coordinator.onStartup();
  assert.deepEqual(await h.flow(), unknown);
  await saveResult(result);
  await h.open().coordinator.onStartup();
  const linked = await h.flow();
  assert.equal(linked.resultId, result.resultId);
  assert.equal(linked.status, 'UNKNOWN');
  assert.equal(linked.childRequestId, undefined);
  await h.coordinator.onStartup();
  assert.deepEqual(await h.flow(), linked);
});

for (const [reason, change] of [
  ['approval expired', h => h.expire()],
  ['approval revoked', h => h.ledger.revokeAuto(taskId)],
  ['workflow stopped', h => h.coordinator.stopWorkflow(h.first.workflow.id)],
  ['grant account changed', h => { h.local[WEBFLOW_AUTO_GRANTS_KEY].grants[taskId].accountScope = 'account-other'; }],
  ['legacy consumed row without registration', h => changeOriginal(h, row => { delete row.webClaim; })],
  ['submitted fence without Run', h => changeOriginal(h, row => { row.controllerSubmitted = true; })],
  ['changed invocation', h => changeOriginal(h, row => { row.invocation.officialUserMessageId = crypto.randomUUID(); })],
  ['orphan result', h => h.db.transaction(['results'], 'readwrite', tx =>
    tx.put('results', {tag: 'controller-result', requestId: h.requestId}, 'result-b'))],
  ['unresolved action', h => h.db.transaction(['commandJournal'], 'readwrite', tx =>
    tx.put('commandJournal', {tag: 'command', requestId: h.requestId, state: 'effect_unknown'}, 'action-b'))],
  ['other browser session', h => h.db.transaction(['commandJournal'], 'readwrite', async tx => {
    const key = 'host:' + h.next.registrationId;
    const host = await tx.get('commandJournal', key);
    await tx.put('commandJournal', {...host, browserSessionIncarnation: 'other-session'}, key);
  })],
  ['lost Host record', h => h.db.transaction(['commandJournal'], 'readwrite', tx =>
    tx.delete('commandJournal', 'host:' + h.original.registrationId))],
  ['controller start journal', h => h.db.transaction(['commandJournal'], 'readwrite', tx =>
    tx.put('commandJournal', {tag: 'controller-start', runId: 'existing'},
      'controller-start:' + canonical([h.original.registrationId, h.requestId])))],
  ['orphan Run', h => h.db.transaction(['runs'], 'readwrite', tx =>
    tx.put('runs', {tag: 'controller-run', requestId: h.requestId, runId: 'run-b'}, 'run-b'))]
]) test('D02–D04: no transfer after ' + reason, async t => {
  const h = await fixture(t);
  await h.lose();
  await change(h);
  assert.equal(await h.claim(h.open().ledger, h.next), null);
  assert.equal((await h.ledger.inspectWebTask(h.requestId)).webHostDocumentId, h.original.documentId);
});
