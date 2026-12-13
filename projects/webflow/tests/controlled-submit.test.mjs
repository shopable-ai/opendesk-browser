import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {Worker} from 'node:worker_threads';
import {digestUtf8} from '../../../src/platform/protocol.js';

async function runControlled(t, deliveryCase) {
  const worker = new Worker(new URL('./controlled-draft-runtime.mjs', import.meta.url), {
    workerData: {controlledSubmit: true, deliveryCase, candidateId: 'wf-' + crypto.randomUUID(),
      prompt: deliveryCase ? 'UI20 受控提交' : 'UI13 保留  空格\n\n第二行'}
  });
  t.after(() => worker.terminate());
  const [receipt] = await once(worker, 'message', {signal: AbortSignal.timeout(20000)});
  assert.equal(receipt.submissions, 1);
  assert.deepEqual(receipt.stages, ['submitted', 'generating', 'reply-complete', 'persisted', 'released']);
  const {jobId, requestId, runId, resultId, stages, submissions, a, delivery, value} = receipt;
  t.diagnostic(JSON.stringify({jobId, requestId, runId, resultId, stages, submissions, a, delivery,
    historyDelivery: receipt.historyDelivery, draftSha256: receipt.draftSha256, feedback: receipt.feedback,
    continuation: receipt.continuation, reviews: receipt.reviews, writes: receipt.writes,
    userMessageRef: value.userMessageRef, assistantMessageRef: value.assistantMessageRef,
    replyBytes: Buffer.byteLength(value.replyText), dispatchedToA: Boolean(receipt.outgoing)}));
  return receipt;
}

test('UI13 controlled 0.2.3 submits once, reads the direct reply and settles only after release', async t => {
  const receipt = await runControlled(t);
  assert.equal(receipt.writes, 1);
  assert.equal(receipt.value.replyText, '受控回复：第一行\n\n第二行 🌱');
  assert.equal(receipt.reviews, 1);
  assert.deepEqual(receipt.a, {writes: 0, sends: 0});
});

test('UI21 controlled 0.2.3 released B proposes one independently approved C draft', async t => {
  const worker = new Worker(new URL('./controlled-draft-runtime.mjs', import.meta.url), {
    workerData: {controlledSubmit: true, edge: true, candidateId: 'wf-' + crypto.randomUUID(), prompt: 'UI21 B'}
  });
  t.after(() => worker.terminate());
  const [receipt] = await once(worker, 'message', {signal: AbortSignal.timeout(25000)});
  t.diagnostic(JSON.stringify(receipt));
  assert.equal(receipt.status, 'COMPLETED');
  assert.deepEqual(receipt.a, {writes: 0, sends: 0});
  assert.deepEqual(receipt.b, {writes: 1, sends: 1});
  assert.deepEqual(receipt.c, {writes: 1, sends: 0, readback: true});
  for (const key of ['jobId', 'requestId', 'runId', 'resultId']) {
    assert.equal(new Set(receipt.receipts.map(row => row[key])).size, 2);
  }
});

for (const deliveryCase of ['draft', 'draft-lost', 'draft-edit', 'send', 'send-lost', 'edit', 'oversize']) {
  const scope = deliveryCase === 'send' ? 'UI20/UI22' : 'UI20';
  test(scope + ' controlled 0.2.2 original A adapter / ' + deliveryCase, async t => {
    const receipt = await runControlled(t, deliveryCase);
    const {a, intent, outgoing, value, delivery, requestId, runId, resultId} = receipt;
    if (deliveryCase === 'oversize') {
      assert.ok(Buffer.byteLength(value.replyText) > 8192);
      assert.equal(a.writes, 0);
      assert.equal(a.sends, 0);
      assert.ok(!outgoing, 'unapproved citation reached A transport');
      assert.equal(intent ?? null, null);
      assert.equal(delivery, 'refused');
      return;
    }
    assert.equal(intent.workflowId, requestId);
    assert.equal(intent.deliveryKey, resultId);
    assert.equal(intent.runId, runId);
    assert.equal(intent.contentSha256, await digestUtf8(outgoing.text));
    assert.equal(outgoing.returnMode, deliveryCase.startsWith('draft') ? 'draft' : 'send');
    assert.equal(JSON.parse(outgoing.text.slice(outgoing.text.indexOf('{'))).data.replyText, value.replyText);
    assert.equal(a.writes, 1);
    assert.equal(a.sends, deliveryCase.startsWith('send') ? 1 : 0);
    assert.equal(receipt.historyDelivery, delivery);
    if (deliveryCase.endsWith('edit')) {
      assert.equal(a.pageReceipt.ok, false);
      assert.equal(delivery, 'unknown');
      assert.equal(receipt.draftSha256, undefined);
    } else if (deliveryCase.startsWith('draft')) {
      assert.deepEqual(a.pageReceipt, {ok: true, data: {drafted: true, sent: false, draftSha256: intent.contentSha256}});
      assert.equal(delivery, deliveryCase === 'draft' ? 'drafted' : 'unknown');
      assert.equal(receipt.draftSha256, deliveryCase === 'draft' ? intent.contentSha256 : undefined);
    } else {
      assert.equal(a.pageReceipt.data.aiReplyObserved, true);
      assert.equal(a.pageReceipt.data.contentSha256, intent.contentSha256);
      if (deliveryCase === 'send') assert.equal(receipt.feedback, 'E_WORKFLOW_FEEDBACK');
      assert.equal(delivery, 'confirmed');
      assert.ok(a.messageId);
      assert.equal(receipt.messageId, a.messageId);
    }
  });
}
