import {Worker} from 'node:worker_threads';
import {once} from 'node:events';

// Standalone test worker only. The development server uses createDraftSession.
export async function runOfflineSendOnce({edge = false} = {}) {
  const worker = new Worker(new URL('../controlled-draft-runtime.mjs', import.meta.url), {
    workerData: {controlledSubmit: true, sendOnce: true, edge, prompt: '离线核对本次发送',
      candidateId: 'wf-' + crypto.randomUUID()}, execArgv: []
  });
  try {
    const [receipt] = await once(worker, 'message', {signal: AbortSignal.timeout(25000)});
    return receipt;
  } finally {
    await worker.terminate();
  }
}

// One isolated browser, installation and ledger per test session. Each request
// still goes through its own pending card, one-shot permit and Controller.
export function createDraftSession() {
  let worker, pending, closed = false;
  function fail(error) {
    closed = true;
    pending?.reject(error);
    void worker?.terminate();
  }
  async function run({prompt, candidateId, checkDiagnosticPrompt = false, restartAt, verifyReplayRecovery = false,
    listenerCase, streamDraft = !!listenerCase}) {
    if (closed || pending || ((restartAt || streamDraft) && worker)) throw new Error('Fixture unavailable');
    const input = {prompt, candidateId, checkDiagnosticPrompt, verifyReplayRecovery};
    const reply = Promise.withResolvers();
    pending = reply;
    const timer = setTimeout(() => fail(new Error('Fixture response timed out')), 20000);
    try {
      if (!worker) {
        worker = new Worker(new URL('../controlled-draft-runtime.mjs', import.meta.url), {
          workerData: {...input, restartAt, listenerCase, streamDraft, shared: !restartAt && !streamDraft}, execArgv: []
        });
        worker.on('message', receipt => pending?.resolve(receipt));
        worker.once('error', fail);
        worker.once('exit', () => {
          closed = true;
          pending?.reject(new Error('Fixture stopped before returning a verified result'));
        });
      } else worker.postMessage(input);
      return await reply.promise;
    } finally {
      clearTimeout(timer);
      pending = null;
    }
  }
  async function close() {
    closed = true;
    await worker?.terminate();
  }
  return {run, close};
}

export async function restartFixtureDraft({prompt, candidateId, restartAt}) {
  if (!['before-start', 'before-readback', 'before-persist', 'after-persist'].includes(restartAt))
    throw new Error('Unknown offline fixture restart point');
  const session = createDraftSession();
  try { return await session.run({prompt, candidateId, restartAt}); }
  finally { await session.close(); }
}
