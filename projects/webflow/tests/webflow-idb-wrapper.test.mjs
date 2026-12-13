import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {transact} from '../../../src/platform/storage/idb.js';
import {createIssueWorkflowAuthority, issueWorkflowScope} from '../trusted/issue-workflow-authorization.js';
import {createSerialTwoStepRun} from '../trusted/serial-two-step-run.js';
import {bindReleasedRecord} from '../trusted/task-records.js';
import {CHATGPT_TASK_PROFILE} from '../../../src/page-events/web-task-contract.js';

const sha = value => crypto.createHash('sha256').update(String(value)).digest('hex');

function isValidIdbKey(key) {
  if (typeof key === 'string') return true;
  if (typeof key === 'number' && !Number.isNaN(key)) return true;
  if (key instanceof Date && !Number.isNaN(key.getTime())) return true;
  if (key instanceof ArrayBuffer || ArrayBuffer.isView(key)) return true;
  if (Array.isArray(key)) return key.every(isValidIdbKey);
  return false;
}

function createIdbBackedStorage(storesMap = new Map([['frameworkKV', new Map()]])) {
  const puts = [];
  const db = {
    transaction(storeNames, mode, options) {
      const names = Array.isArray(storeNames) ? storeNames : [storeNames];
      const draft = new Map([...storesMap.entries()].map(([k, v]) => [k, structuredClone(v)]));
      let aborted = false, completed = false, pending = 0;
      const schedule = (req, work) => {
        pending++;
        setImmediate(() => {
          pending--;
          if (aborted || completed) return;
          try {
            req.result = work();
            req.onsuccess?.();
          } catch (error) {
            req.error = error;
            req.onerror?.();
          }
          setImmediate(() => {
            if (!pending && !aborted && !completed) {
              completed = true;
              if (!aborted && mode === 'readwrite') {
                for (const [k, v] of draft.entries()) storesMap.set(k, v);
              }
              nativeTx.oncomplete?.();
            }
          });
        });
      };
      const nativeTx = {
        durability: options?.durability ?? 'default',
        abort() {
          aborted = true;
          setImmediate(() => nativeTx.onabort?.());
        },
        objectStore(store) {
          assert.ok(names.includes(store), `Store ${store} not in transaction scope`);
          if (!draft.has(store)) draft.set(store, new Map());
          const map = draft.get(store);
          return {
            get(key) {
              if (!isValidIdbKey(key)) throw new DOMException('Invalid key in objectStore.get', 'DataError');
              const req = {};
              schedule(req, () => structuredClone(map.get(key)));
              return req;
            },
            put(value, key) {
              if (!isValidIdbKey(key)) {
                throw new DOMException(`Invalid IDB out-of-line key type: ${typeof key}`, 'DataError');
              }
              puts.push({store, key, value: structuredClone(value)});
              const req = {};
              schedule(req, () => {
                map.set(key, structuredClone(value));
                return key;
              });
              return req;
            },
            delete(key) {
              const req = {};
              schedule(req, () => {
                map.delete(key);
                return undefined;
              });
              return req;
            }
          };
        }
      };
      return nativeTx;
    }
  };
  return {
    storesMap,
    puts,
    transaction(storeNames, mode, work) {
      return transact(db, storeNames, mode, work);
    }
  };
}

test('released references roll back with the journal and never resolve a mismatched Result', async () => {
  const storage = createIdbBackedStorage();
  const requestId = crypto.randomUUID(), jobId = crypto.randomUUID();
  const run = {requestId, runId: crypto.randomUUID(), resultId: crypto.randomUUID(),
    retirementState: 'released', state: 'completed', hostDocumentId: 'runner'};
  const row = {jobId, consumerId: 'webflow', subscriptionEpoch: crypto.randomUUID(),
    intentProtocol: 'webflow.task.intent.v2', site: CHATGPT_TASK_PROFILE, scope: {returnMode: 'none'},
    webHostDocumentId: run.hostDocumentId, webDelivery: 'not-required',
    webObservation: {runId: run.runId, resultId: run.resultId, execution: run.state, release: 'released'}};
  const binding = {runtimeId: 'extension', storage, row, requestId, run, assertCurrent() {}};
  const publish = await bindReleasedRecord({...binding, kind: 'fact'});
  const commit = work => storage.transaction(['commandJournal', 'frameworkKV'], 'readwrite', async tx => {
    await publish(tx, row);
    await work(tx);
  });
  const failure = Error('journal failed');
  await assert.rejects(commit(() => { throw failure; }), error => error.cause === failure);
  assert.equal(storage.storesMap.get('frameworkKV').size, 0);
  await commit(tx => tx.put('commandJournal', row, requestId));
  const query = () => bindReleasedRecord({...binding, kind: 'query'});
  const writes = storage.puts.length;
  const refs = {jobId, requestId, runId: run.runId, resultId: run.resultId};
  assert.deepEqual(await query(), refs);
  assert.equal(storage.puts.length, writes);
  const wrongId = crypto.randomUUID();
  row.webObservation.resultId = wrongId;
  await assert.rejects(query(), {code: 'E_FACT_CONFLICT'});
  row.webObservation.resultId = run.resultId;
  storage.storesMap.get('frameworkKV').set('webflow:released:' + jobId, {...refs, resultId: wrongId});
  await assert.rejects(query(), {code: 'E_FACT_CONFLICT'});
});

test('createIssueWorkflowAuthority persists under real idb.js transact(store, value, key) signature', async () => {
  const storage = createIdbBackedStorage();
  const installation = {
    version: '0.2.0',
    scriptId: 'task:chatgpt.conversation.create:0.2.0',
    revision: 1,
    manifestHash: sha('manifest'),
    contentHash: sha('content'),
    installationId: 'install-real-idb-01',
    generation: 1
  };
  const auth = createIssueWorkflowAuthority({
    storage,
    namespace: 'ns-real-idb-01',
    clock: () => 1700000000000,
    newGrantId: () => 'grant-real-idb-01'
  });

  const approved = await auth.approve(issueWorkflowScope(installation));
  assert.equal(approved.state, 'active');
  assert.equal(approved.grantId, 'grant-real-idb-01');
  assert.equal(approved.epoch, 1);

  const stored = storage.storesMap.get('frameworkKV').get('webflow:github-issue-standing-scope:v1:ns-real-idb-01');
  assert.equal(stored.grantId, 'grant-real-idb-01');
  assert.equal(stored.state, 'active');

  const verified = await auth.assert({authorizationRef: 'grant-real-idb-01', epoch: 1, installation});
  assert.equal(verified.epoch, 1);

  const revoked = await auth.revoke();
  assert.equal(revoked.state, 'revoked');
  assert.equal(revoked.epoch, 2);
});

test('createSerialTwoStepRun stores workflow record and uniqueness indexes via real idb.js transact wrapper', async () => {
  const storage = createIdbBackedStorage();
  const expectedText = 'Final verified issue summary';
  const expectedSha = sha(expectedText);
  const runner = createSerialTwoStepRun({
    storage,
    namespace: 'ns-real-idb-02',
    clock: () => 1700000001000,
    assertOwner: async () => true,
    authorize: async () => true,
    dispatchB: async () => ({runId: 'run-b-real-01'}),
    readB: async run => ({
      verified: true,
      operationKey: run.input.operationKey,
      runId: 'run-b-real-01',
      resultId: 'result-b-real-01',
      resultRef: {kind: 'result', id: 'result-b-real-01', sha256: sha('b-output')}
    }),
    prepareA: async run => ({
      contentSha256: expectedSha,
      deliveryKey: run.input.deliveryKey,
      source: run.input.source,
      authorizationRef: run.input.authorizationRef,
      bRunId: run.bProof.runId,
      bResultId: run.bProof.resultId
    }),
    deliverA: async () => ({dispatched: true}),
    readA: async run => ({
      verified: true,
      deliveryKey: run.input.deliveryKey,
      source: run.input.source,
      authorizationRef: run.input.authorizationRef,
      bRunId: run.bProof.runId,
      bResultId: run.bProof.resultId,
      messageId: 'msg-a-real-01',
      deliveryRef: {kind: 'message', id: 'msg-a-real-01', sha256: expectedSha},
      contentSha256: expectedSha,
      aiReplyObserved: true
    })
  });

  const started = await runner.start({
    workflowId: 'workflow-real-idb-01',
    operationKey: 'op-key-real-01',
    deliveryKey: 'deliv-key-real-01',
    authorizationRef: 'grant-real-idb-01',
    source: {origin: 'https://chatgpt.com', conversationId: 'conv-a-1'},
    task: {taskId: 'chatgpt.conversation.create', version: '0.2.0'},
    inputRefs: ['issue-123'],
    deadlineAt: 1700009999000
  });
  assert.equal(started.phase, 'PREPARED');

  const kv = storage.storesMap.get('frameworkKV');
  assert.equal(kv.get('webflow:serial-two-step:v1:["index","ns-real-idb-02","operation","op-key-real-01"]'), 'workflow-real-idb-01');
  assert.equal(kv.get('webflow:serial-two-step:v1:["index","ns-real-idb-02","delivery","deliv-key-real-01"]'), 'workflow-real-idb-01');

  const bAdmitted = await runner.advance('workflow-real-idb-01');
  assert.equal(bAdmitted.phase, 'B_ADMITTED');
  const bVerified = await runner.advance('workflow-real-idb-01');
  assert.equal(bVerified.phase, 'B_VERIFIED');
  const aDelivered = await runner.advance('workflow-real-idb-01');
  assert.equal(aDelivered.phase, 'A_INTENT_RECORDED');
  const done = await runner.advance('workflow-real-idb-01');
  assert.equal(done.phase, 'DONE');
});
