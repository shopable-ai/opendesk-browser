import assert from 'node:assert/strict';
import test from 'node:test';
import {restartFixtureDraft} from './fixtures/controlled-draft.mjs';

const jobs = new Set(), requests = new Set();
for (const [restartAt, execution] of [
  ['before-start', 'not-started'],
  ['before-readback', 'interrupted'],
  ['before-persist', 'interrupted'],
  ['after-persist', 'completed']
]) {
  test('UI19 controlled draft restart ' + restartAt, async () => {
    const receipt = await restartFixtureDraft({restartAt, candidateId: 'wf-' + crypto.randomUUID(),
      prompt: 'UI19 隔离拟稿\n保留  空格 🌱'});
    assert.equal(receipt.source, 'fixture');
    assert.equal(receipt.restartAt, restartAt);
    assert.ok(receipt.jobId && !jobs.has(receipt.jobId));
    assert.ok(receipt.requestId && !requests.has(receipt.requestId));
    jobs.add(receipt.jobId);
    requests.add(receipt.requestId);
    const started = restartAt !== 'before-start';
    assert.equal(Boolean(receipt.runId), started);
    assert.equal(receipt.status, started ? 'consumed' : 'revoked');
    assert.equal(receipt.controllerStarts, started ? 1 : 0);
    assert.equal(receipt.recoveryStarts, 0);
    assert.equal(receipt.recoveryWrites, 0);
    assert.equal(receipt.recoverySubmissions, 0);
    if (!started) assert.equal(receipt.resultId, null);
    assert.equal(receipt.execution, execution);
    assert.equal(receipt.writes, started ? 1 : 0);
    assert.equal(receipt.workerReadback, ['before-persist', 'after-persist'].includes(restartAt) ? true : null);
    if (restartAt !== 'after-persist') assert.equal(receipt.historyPersistence, 'not-confirmed');
    assert.equal(receipt.readbackConfirmed, restartAt === 'after-persist' ? true : null);
  });
}
