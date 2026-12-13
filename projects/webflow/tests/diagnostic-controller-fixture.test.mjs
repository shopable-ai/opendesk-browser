import assert from 'node:assert/strict';
import test from 'node:test';
import {createDraftSession, runOfflineSendOnce} from './fixtures/controlled-draft.mjs';

test('D02 offline send-once debits B once across startup and normal claims', async t => {
  const result = await runOfflineSendOnce();
  assert.deepEqual(result.budget, [1, 0]);
  assert.deepEqual(result.claims.map(row => row.lane).sort(), ['normal', 'startup']);
  assert.equal(result.claims.filter(row => row.won).length, 1);
  assert.deepEqual(result.effects, {workers: 1, pages: 1, writes: 1, submissions: 1});
  assert.deepEqual(result.a, {writes: 0, sends: 0});
  assert.equal(result.nextPending, true);
  t.diagnostic(JSON.stringify(result));
});

test('D02 offline send-once B and separately approved draft C execute 2/1', async t => {
  const result = await runOfflineSendOnce({edge: true});
  assert.deepEqual(result.budget, [1, 0]);
  assert.deepEqual(result.effects, {workers: 2, pages: 2, writes: 2, submissions: 1});
  assert.deepEqual(result.a, {writes: 0, sends: 0});
  assert.deepEqual(result.c, {writes: 1, sends: 0, readback: true});
  t.diagnostic(JSON.stringify(result));
});

test('E06 restored subscriptions ignore history and admit one new draft without a side panel', async t => {
  const session = createDraftSession();
  t.after(() => session.close());
  const result = await session.run({listenerCase: 'recover', prompt: '恢复后新轮', candidateId: 'wf-' + crypto.randomUUID()});
  assert.equal(result.recovery.historicalRequests, 0);
  assert.equal(result.recovery.panelsAtRecovery, 0);
  assert.deepEqual(result.recovery.owners, ['webflow', 'reply-counter-x']);
  assert.equal(result.recovery.authorization, 'draft-once');
  assert.deepEqual(result.recovery.journal, {requests: 1, runs: 1, results: 1});
  assert.equal(result.recovery.panelsAtAdmission, 0);
  assert.equal(result.recovery.panelsAtExecution, 0);
  assert.deepEqual(result.stream, {subscriptions: 2, observers: 1, completions: 1, commands: 1});
  assert.equal(result.historyCount, 1);
  assert.equal(result.controllerStarts, 1);
  assert.equal(result.writes, 1);
  assert.equal(result.submissions, 0);
  assert.ok(result.readbackConfirmed && result.runId && result.resultId);
  t.diagnostic(JSON.stringify(result));
});

test('E07 disabling X then revoking the site fences a late lease and streamed reply', async t => {
  const session = createDraftSession();
  t.after(() => session.close());
  const result = await session.run({listenerCase: 'revoke', prompt: '撤权在途轮', candidateId: 'wf-' + crypto.randomUUID()});
  assert.deepEqual(result.subscriptions, [2, 1, 0, 0]);
  assert.deepEqual(result.observers, [1, 1, 0, 0]);
  assert.equal(result.controllerStarts, 0);
  assert.equal(result.submissions, 0);
  assert.equal(result.commands, 0);
  assert.equal(result.lateTokenError, 'E_WEB_TASK_REVOKED');
  assert.deepEqual(result.journal, {requests: 0, runs: 0, results: 0});
  t.diagnostic(JSON.stringify(result));
});

test('E05 shared subscriptions consume one streamed WebFlow draft through Controller', async t => {
  const session = createDraftSession();
  t.after(() => session.close());
  const result = await session.run({streamDraft: true, prompt: '核对流式回复', candidateId: 'wf-' + crypto.randomUUID()});
  assert.deepEqual(result.stream, {subscriptions: 2, observers: 1, completions: 1, commands: 1});
  assert.equal(result.controllerStarts, 1);
  assert.equal(result.submissions, 0);
  assert.equal(result.writes, 1);
  assert.equal(result.readbackConfirmed, true);
  assert.equal(result.historyCount, 1);
  assert.ok(result.runId && result.resultId);
  t.diagnostic(JSON.stringify(result));
});

test('R06 an escaped 4096-unit V2 draft survives approval, claim and exact Controller readback', async t => {
  const session = createDraftSession();
  t.after(() => session.close());
  const candidateId = 'wf-' + crypto.randomUUID();
  const intent = {protocol: 'webflow.task.intent.v2', candidateId, taskId: 'chatgpt.conversation.create',
    args: {prompt: '🌱\n', send: false}, returnMode: 'none'};
  const remaining = 4096 - JSON.stringify(intent).length;
  intent.args.prompt = '"'.repeat(Math.floor(remaining / 2)) + '字'.repeat(remaining % 2) + intent.args.prompt;
  assert.equal(JSON.stringify(intent).length, 4096);
  const result = await session.run({prompt: intent.args.prompt, candidateId});
  assert.equal(result.controllerStarts, 1);
  assert.equal(result.writes, 1);
  assert.equal(result.readbackConfirmed, true);
  assert.equal(result.submissions, 0);
});

test('four V2 rounds share A, installation and history with independent background drafts and exact readback',
  {timeout: 90000}, async t => {
    const session = createDraftSession();
    t.after(() => session.close());
    const prompts = ['请核对这两行。\n\n第二行保留  两个空格 🌱', '核对乙\n只列差异', '只列风险', '只列风险'];
    const records = [];
    for (const prompt of prompts) {
      const receipt = await session.run({prompt, checkDiagnosticPrompt: true, candidateId: 'wf-' + crypto.randomUUID(),
        verifyReplayRecovery: records.length === 3});
      assert.equal(receipt.readbackConfirmed, true);
      assert.equal(receipt.historyCount, records.length + 1);
      assert.equal(receipt.writes, 1);
      records.push(receipt);
    }
    assert.equal(new Set(records.map(row => row.windowId)).size, 1);
    for (const key of ['jobId', 'requestId', 'runId', 'resultId', 'tabId']) {
      assert.ok(records.every(row => row[key]), key);
      assert.equal(new Set(records.map(row => row[key])).size, prompts.length);
    }
    const {replay} = records[3];
    assert.ok(replay, 'missing fourth-round replay evidence');
    assert.deepEqual(replay.recovered, records.map(({jobId, requestId, runId, resultId}) =>
      ({jobId, requestId, runId, resultId})));
    assert.equal(replay.duplicate.requestId, records[3].requestId);
    assert.deepEqual(replay.delta, {workers: 0, pages: 0, writes: 0, submissions: 0});
    t.diagnostic(JSON.stringify({round: 4, changed: replay.changed, originalMatches: replay.originalMatches,
      status: replay.duplicate.status, originalRequest: replay.duplicate.requestId === records[3].requestId,
      delta: replay.delta, recoveredIdSets: replay.recovered.length}));
  });
