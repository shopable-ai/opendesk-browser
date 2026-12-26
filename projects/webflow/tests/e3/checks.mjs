import assert from 'node:assert/strict';
import {decodeValue} from '../../../../src/platform/page-port/codec.js';

export function verifyReview(ledger, intent, source, owners, extensionId) {
  const matches = ledger.requests.filter(r => r.candidateId === intent.candidateId);
  assert.equal(matches.length, 1, 'one original Request');
  const [row] = matches;
  assert.deepEqual(row.source, source);
  assert.equal(row.taskId, 'chatgpt.conversation.create');
  assert.equal(row.version, '0.2.3');
  assert.equal(row.returnMode, 'none');
  assert.deepEqual(row.args, {prompt: intent.args.prompt, send: false});
  assert.equal(row.status, 'prepared');
  assert.equal(row.pendingAuto, true);
  assert.ok(row.jobId && row.requestId && row.cardRevision && !row.runId && !row.permitId);
  assert.deepEqual(ledger.indexes.filter(x => x.requestId === row.requestId).map(x => x.tag).sort(),
    ['web-task-candidate', 'web-task-turn']);
  const fact = row.fact;
  assert.equal(fact?.phase, 'DISCLOSABLE');
  assert.equal(fact.version, 1);
  assert.equal(fact.revision, 2);
  assert.ok(fact.eventRef && fact.proof && fact.t1 > 0 && fact.t2 > fact.t1 && ledger.sequence >= fact.t2);
  assert.ok(Number.isSafeInteger(ledger.sequence));
  assert.equal(fact.deadline, Math.min(row.expiresAt, row.createdAt + 600000));
  assert.deepEqual(fact.recipients.map(r => r.consumerId), owners.map(o => o.id));
  assert.equal(new Set(fact.recipients.map(r => r.key)).size, owners.length);
  for (const [i, recipient] of fact.recipients.entries()) {
    const owner = owners[i];
    assert.equal(recipient.installationId, extensionId + ':' + owner.id);
    assert.equal(recipient.subscriptionId, 'documentFact');
    assert.equal(recipient.packageHash, owner.packageHash);
    assert.equal(recipient.generation, owner.generation);
    assert.ok(Number.isSafeInteger(recipient.installationGeneration) && recipient.installationGeneration > 0);
  }
  verifySlots(ledger, row, 'PENDING');
  return row;
}

export function verifySlots(ledger, row, state) {
  const {requestId, fact} = row;
  const slots = ledger.slots.filter(slot => slot.requestId === requestId || slot.eventRef === fact.eventRef);
  assert.equal(slots.length, fact.recipients.length);
  for (const owner of fact.recipients) {
    const slot = slots.find(s => s.key === owner.key);
    assert.equal(slot?.id, owner.consumerId);
    assert.equal(slot.eventRef, fact.eventRef);
    assert.equal(slot.requestId, requestId);
    assert.equal(slot.state, state);
    if (state === 'ACKED') {
      assert.ok(slot.sequence > fact.t2 && slot.sequence <= ledger.sequence);
      assert.equal(slot.receipt?.sequence, slot.sequence);
      assert.ok(Number.isSafeInteger(slot.receipt.acceptedAt) && slot.receipt.acceptedAt >= row.createdAt);
    } else {
      assert.equal(slot.sequence, fact.t1);
      assert.equal(slot.receipt, undefined);
    }
  }
  if (state === 'ACKED') assert.equal(new Set(slots.map(s => s.receipt.sequence)).size, slots.length);
  return slots;
}

export function verifySandbox(result, expected, history, stored) {
  const {audit, count} = result;
  assert.ok(!audit.error, audit.error);
  assert.equal(audit.lists.length, 3);
  assert.deepEqual(audit.lists[0].filter(x => x.state === 'PENDING').map(x => x.eventRef), expected);
  assert.deepEqual(audit.reads, expected);
  assert.deepEqual(audit.handled, expected);
  assert.deepEqual(audit.acks, expected);
  assert.deepEqual(audit.saved, history);
  assert.deepEqual(stored, history);
  assert.equal(count, history.length);
  for (const items of audit.lists.slice(1)) {
    for (const item of items) {
      assert.ok(history.includes(item.eventRef), 'alien or backfilled event');
      assert.equal(item.state, 'ACKED');
    }
  }
  if (!history.length) assert.deepEqual(audit.lists, [[], [], []], 'no S3 references or state');
}

export function verifyResult(ledger, request, target) {
  const row = ledger.requests.find(r => r.requestId === request.requestId);
  assert.ok(row?.controllerSubmitted && row.controllerAdmitted && row.released && row.status === 'consumed');
  assert.ok(row.permitId && row.runId);
  assert.deepEqual(ledger.permits, [{requestId: row.requestId, permitId: row.permitId}]);
  assert.equal(ledger.runs.length, 1);
  assert.equal(ledger.results.length, 1);
  const [run] = ledger.runs, [result] = ledger.results;
  assert.equal(run.runId, row.runId);
  assert.equal(run.requestId, row.requestId);
  assert.equal(run.scriptId, 'task:chatgpt.conversation.create:0.2.3');
  assert.equal(run.state, 'completed');
  assert.equal(run.workerRetired, true);
  assert.equal(run.retirementState, 'released');
  assert.equal(run.tabId, target.id);
  assert.equal(run.retained, target.id);
  assert.equal(run.windowId, target.windowId);
  assert.ok(run.resultId && result.ok && result.state === 'completed');
  assert.equal(result.runId, run.runId);
  assert.equal(result.resultId, run.resultId);
  const value = decodeValue(result.value);
  assert.equal(value.status, 'draft-prepared');
  assert.equal(value.promptChars, request.args.prompt.length);
  assert.equal(value.readbackConfirmed, true);
  assert.equal(value.send, false);
  assert.equal(value.messageConfirmed, false);
}
