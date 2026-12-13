import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {openConnection, STORE_NAMES, transact, V1_STORE_SCHEMA, V2_STORE_SCHEMA} from '../../src/platform/storage/idb.js';
import {PACKAGED_TASK_RESOURCES, REVIEWED_BUILTIN_TASK_RELEASES} from '../../src/platform/tasks/builtin-releases.js';
import {verifyTaskPackage} from '../../src/platform/tasks/contract.js';
import {
  createWebFlowCoordinator,
  GATED_BY_R12_1_PRODUCT_DECISION
} from '../../projects/webflow/trusted/workflow-coordinator.js';
import {
  createChatGPTTriggerObservations,
  createWebFlowDiagnosticsHost,
  exportRedactedDiagnostics
} from '../../projects/webflow/trusted/chatgpt-trigger-diagnostics.js';
import {
  enforceChatPayloadByteLimit,
  formatChatGPTCreateDelivery
} from '../../projects/webflow/src/chatgpt-conversation-result.js';
import {reviewedTaskReturnModes} from '../../projects/webflow/trusted/chatgpt-result-adapter.js';
import {reviewedChatGPTV3Adapter} from '../../projects/webflow/trusted/chatgpt-result-adapter-v0.3.js';
import {createWebFlowRuntimeHealth} from '../../projects/webflow/trusted/core-runtime-health.js';
import {WEB_TASK_PROTOCOL} from '../../src/page-events/web-task-contract.js';
import {BUILTIN_ABI, BUILTIN_RUNTIME_CATALOG as catalog, BUILTIN_RESOURCE_PATHS as paths} from '../../src/libs/runtime-contract.js';
import {loadBuiltinWorkerSource} from '../../src/libs/loader.js';
import {builtinIdentity} from '../../src/libs/identity.js';
import {installedKey, taskKey, taskScriptId} from '../../src/platform/tasks/contract.js';
import {canonical, CONTRACT_HASH, CONTRACT_VERSION, digestUtf8} from '../../src/platform/protocol.js';
import {SIDEBAR_TOOL_STORE} from '../../src/ui/sidebar-tools/package.js';
import {createRunAuthority} from '../../src/platform/host/authority.js';
import {createCloudRunnerLifecycle} from '../../src/cloud-control/runner-lifecycle.js';
import {resolveHostWindowId, validateNormalWindow} from '../../src/platform/target/index.js';
import {CLOUD_RUNNER_DOCUMENT_PATH, SIDEPANEL_DOCUMENT_PATH} from '../../src/tool-document-url.js';
import {fakeBuiltinSource} from './builtin-support.mjs';
import {readFile} from 'node:fs/promises';

function isValidIdbKey(key) {
  if (typeof key === 'string') return true;
  if (typeof key === 'number' && !Number.isNaN(key)) return true;
  return false;
}

// Real DOM-event IndexedDB factory driving openConnection() and transact() directly.
function createFakeIndexedDB({initialVersion = 0, initialSchema = null, initialData = null, injectPutFailure = null} = {}) {
  const databases = new Map();
  if (initialVersion > 0 && initialSchema) {
    const stores = new Map();
    for (const [name, indexes] of Object.entries(initialSchema)) {
      stores.set(name, {
        keyPath: null,
        autoIncrement: false,
        indexes: new Map(Object.entries(indexes).map(([idxName, [kp, unique]]) => [idxName, {keyPath: kp, unique, multiEntry: false}])),
        records: new Map(initialData?.[name] ?? [])
      });
    }
    databases.set('opendesk-foundation', {version: initialVersion, stores});
  }

  function makeDbHandle(dbName, record, storesRef, version) {
    let activeUpgradeTx = null;
    const makeStore = (storeName, mode, txDraft, txObj) => {
      const storeMeta = storesRef.get(storeName);
      if (!storeMeta) throw new DOMException(`Missing store ${storeName}`, 'NotFoundError');
      if (!txDraft.has(storeName)) txDraft.set(storeName, mode === 'versionchange' ? storeMeta.records : structuredClone(storeMeta.records));
      const map = txDraft.get(storeName);
      return {
        get keyPath() { return null; },
        get autoIncrement() { return false; },
        get indexNames() {
          const list = [...storeMeta.indexes.keys()];
          return {contains: n => list.includes(n), length: list.length, [Symbol.iterator]: () => list[Symbol.iterator]()};
        },
        index(n) {
          const idx = storeMeta.indexes.get(n);
          if (!idx) throw new DOMException(`Missing index ${n}`, 'NotFoundError');
          return idx;
        },
        createIndex(n, kp, opts = {}) {
          storeMeta.indexes.set(n, {keyPath: kp, unique: Boolean(opts.unique), multiEntry: false});
        },
        deleteIndex(n) {
          storeMeta.indexes.delete(n);
        },
        get(key) {
          if (!isValidIdbKey(key)) throw new DOMException('Invalid IDB key', 'DataError');
          const req = {};
          setImmediate(() => { req.result = structuredClone(map.get(key)); req.onsuccess?.(); txObj._tick(); });
          txObj._pending++;
          return req;
        },
        put(value, key) {
          if (!isValidIdbKey(key)) throw new DOMException(`Invalid key type ${typeof key}`, 'DataError');
          if (injectPutFailure?.(storeName, key)) {
            const req = {};
            setImmediate(() => { req.error = new DOMException('Simulated disk failure', 'UnknownError'); req.onerror?.(); txObj._abort(req.error); });
            txObj._pending++;
            return req;
          }
          const req = {};
          setImmediate(() => {
            if (mode !== 'readonly') map.set(key, structuredClone(value));
            req.result = key;
            req.onsuccess?.();
            txObj._tick();
          });
          txObj._pending++;
          return req;
        },
        delete(key) {
          const req = {};
          setImmediate(() => {
            map.delete(key);
            req.onsuccess?.();
            txObj._tick();
          });
          txObj._pending++;
          return req;
        },
        getAll() {
          const req = {};
          setImmediate(() => { req.result = structuredClone([...map.values()]); req.onsuccess?.(); txObj._tick(); });
          txObj._pending++;
          return req;
        },
        openCursor(range = null, direction = 'next') {
          let keys = [...map.keys()].sort();
          if (range && typeof range === 'object') {
            keys = keys.filter(k =>
              (range.lower === undefined || (range.lowerOpen ? k > range.lower : k >= range.lower)) &&
              (range.upper === undefined || (range.upperOpen ? k < range.upper : k <= range.upper)));
          }
          if (direction === 'prev') keys.reverse();
          let i = 0;
          const req = {};
          const step = () => {
            if (i >= keys.length) { req.result = null; req.onsuccess?.(); txObj._tick(); return; }
            const k = keys[i++];
            let advanced = false;
            req.result = {
              key: k,
              primaryKey: k,
              value: structuredClone(map.get(k)),
              continue: () => { advanced = true; setImmediate(step); },
              advance: n => { advanced = true; i += n - 1; setImmediate(step); }
            };
            req.onsuccess?.();
            if (!advanced) queueMicrotask(() => { if (!advanced) txObj._tick(); });
          };
          txObj._pending++;
          setImmediate(step);
          return req;
        }
      };
    };

    const makeTx = (names, mode, opts) => {
      const scope = Array.isArray(names) ? names : [names];
      const txDraft = new Map(scope.map(n => [
        n,
        mode === 'versionchange'
          ? (storesRef.get(n)?.records ?? new Map())
          : structuredClone(storesRef.get(n)?.records ?? new Map())
      ]));
      let aborted = false, finished = false, armed = mode !== 'versionchange';
      const finishIfIdle = () => {
        if (!armed || txObj._pending > 0 || aborted || finished) return;
        finished = true;
        if (mode !== 'readonly' && mode !== 'versionchange') {
          for (const [n, m] of txDraft.entries()) {
            const target = storesRef.get(n);
            if (target) target.records = m;
          }
        }
        setImmediate(() => {
          txObj.oncomplete?.();
          opts?._onCommit?.();
        });
      };
      const txObj = {
        durability: opts?.durability ?? 'default',
        _pending: 0,
        _txDraft: txDraft,
        _arm() {
          armed = true;
          setImmediate(finishIfIdle);
        },
        objectStore(name) {
          if (mode !== 'versionchange' && !scope.includes(name)) {
            throw new DOMException(`Store ${name} outside scope`, 'NotFoundError');
          }
          return makeStore(name, mode, txDraft, txObj);
        },
        abort() {
          if (aborted || finished) return;
          aborted = true;
          setImmediate(() => {
            txObj.onabort?.();
            opts?._onAbort?.();
          });
        },
        _abort(err) {
          if (aborted || finished) return;
          aborted = true;
          txObj.error = err;
          setImmediate(() => {
            txObj.onabort?.();
            opts?._onAbort?.(err);
          });
        },
        _tick() {
          txObj._pending--;
          finishIfIdle();
        }
      };
      if (armed) setImmediate(finishIfIdle);
      return txObj;
    };

    return {
      name: dbName,
      version,
      get objectStoreNames() {
        const list = [...storesRef.keys()];
        return {contains: n => list.includes(n), length: list.length, [Symbol.iterator]: () => list[Symbol.iterator]()};
      },
      _setUpgradeTx(tx) { activeUpgradeTx = tx; },
      createObjectStore(name) {
        if (!storesRef.has(name)) storesRef.set(name, {keyPath: null, autoIncrement: false, indexes: new Map(), records: new Map()});
        const tx = activeUpgradeTx ?? {_pending: 0, _tick() {}, _abort() {}};
        const draft = activeUpgradeTx?._txDraft ?? new Map([[name, storesRef.get(name).records]]);
        draft.set(name, storesRef.get(name).records);
        return makeStore(name, 'versionchange', draft, tx);
      },
      transaction(names, mode = 'readonly', opts = {}) {
        return makeTx(names, mode, opts);
      },
      close() {}
    };
  }

  return {
    open(name, requestedVersion) {
      const req = {};
      setImmediate(() => {
        const existing = databases.get(name);
        if (requestedVersion === undefined && !existing) {
          req.error = new DOMException('Not found', 'NotFoundError');
          req.onerror?.();
          return;
        }
        const currentVer = existing?.version ?? 0;
        const nextVer = requestedVersion ?? currentVer;
        const storesRef = existing?.stores ?? new Map();
        const dbHandle = makeDbHandle(name, existing, storesRef, nextVer);
        if (requestedVersion !== undefined && nextVer > currentVer) {
          const upgradeTx = dbHandle.transaction([...storesRef.keys()], 'versionchange', {
            _onCommit() {
              dbHandle._setUpgradeTx(null);
              databases.set(name, {version: nextVer, stores: storesRef});
              req.onsuccess?.();
            },
            _onAbort(err) {
              dbHandle._setUpgradeTx(null);
              req.error = err ?? upgradeTx.error;
              req.onerror?.();
            }
          });
          dbHandle._setUpgradeTx(upgradeTx);
          req.result = dbHandle;
          req.transaction = upgradeTx;
          req.onupgradeneeded?.({oldVersion: currentVer, newVersion: nextVer});
          upgradeTx._arm();
        } else {
          req.result = dbHandle;
          req.onsuccess?.();
        }
      });
      return req;
    }
  };
}

function idbStorageFromDb(db) {
  return {
    transaction(stores, mode, work) {
      return transact(db, stores, mode, work);
    }
  };
}

test('IDB v1->v3 & v2->v3 upgrades preserve all historical store rows and initialize diagnostics store', async () => {
  // v1 -> v3
  const v1Db = createFakeIndexedDB({
    initialVersion: 1,
    initialSchema: V1_STORE_SCHEMA,
    initialData: {
      runs: [['run-legacy-1', {runId: 'run-legacy-1', state: 'completed'}]],
      commandJournal: [['cmd-1', {commandId: 'cmd-1', state: 'dispatched'}]]
    }
  });
  const up1 = await openConnection(v1Db, 'opendesk-foundation', 3);
  assert.equal(up1.readOnly, false);
  assert.equal(up1.migrationError, null);
  assert.ok(up1.migrationBackup);
  const s1 = idbStorageFromDb(up1.db);
  await s1.transaction(['runs', 'commandJournal', 'diagnostics'], 'readwrite', async tx => {
    assert.equal((await tx.get('runs', 'run-legacy-1')).state, 'completed');
    assert.equal((await tx.get('commandJournal', 'cmd-1')).commandId, 'cmd-1');
    await tx.put('diagnostics', {tag: 'probe-v3', ok: true}, 'diag-1');
    assert.equal((await tx.get('diagnostics', 'diag-1')).ok, true);
  });

  // v2 -> v3 (including Uint8Array artifact chunks, while still rejecting unsupported typed views)
  const v2Db = createFakeIndexedDB({
    initialVersion: 2,
    initialSchema: V2_STORE_SCHEMA,
    initialData: {
      frameworkKV: [['task:pin:1', {version: '1.0.0'}]],
      results: [['res-2', {resultId: 'res-2', state: 'completed'}]],
      artifacts: [['chunk:art-1:0', {tag: 'artifact-chunk', parentArtifactId: 'art-1', bytes: new Uint8Array([1, 2, 255])}]]
    }
  });
  const up2 = await openConnection(v2Db, 'opendesk-foundation', 3);
  assert.equal(up2.readOnly, false);
  assert.ok(up2.migrationBackup);
  const s2 = idbStorageFromDb(up2.db);
  await s2.transaction(['frameworkKV', 'results', 'artifacts', 'diagnostics'], 'readonly', async tx => {
    assert.equal((await tx.get('frameworkKV', 'task:pin:1')).version, '1.0.0');
    assert.equal((await tx.get('results', 'res-2')).state, 'completed');
    const chunk = await tx.get('artifacts', 'chunk:art-1:0');
    assert.equal(chunk.bytes instanceof Uint8Array, true);
    assert.deepEqual(Array.from(chunk.bytes), [1, 2, 255]);
  });
  const badViewDb = createFakeIndexedDB({
    initialVersion: 2,
    initialSchema: V2_STORE_SCHEMA,
    initialData: {artifacts: [['bad:view', {bytes: new Int32Array([1, 2])}]]}
  });
  const upBad = await openConnection(badViewDb, 'opendesk-foundation', 3);
  assert.equal(upBad.readOnly, true);
  assert.equal(upBad.migrationError?.cause?.message, 'Unsupported backup value view');
});

test('Real IDB transact(): coordinator enforces 6-tuple binding, deliveryKey, QUEUED rechecks, GATED_BY_R12_1_PRODUCT_DECISION & UNKNOWN halt', async () => {
  const idb = createFakeIndexedDB({initialVersion: 3, initialSchema: Object.fromEntries(STORE_NAMES.map(n => [n, {}]))});
  const {db} = await openConnection(idb, 'opendesk-foundation', 3);
  const storage = idbStorageFromDb(db);
  let now = 100_000, slotFree = true, sourceAAlive = true, permGranted = true, lockBValid = true;
  let bOutcome = {runId: 'run-coord-1', resultId: 'res-coord-1'};
  let childBCalls = 0, sendCalls = 0;

  const coord = createWebFlowCoordinator({
    storage,
    locks: {request: async (_name, fn) => fn()},
    api: {permissions: {contains: async () => permGranted}},
    clock: () => now,
    isSlotAvailable: async () => slotFree,
    verifyLiveSourceA: async () => sourceAAlive,
    verifyLockB: async () => lockBValid,
    executeChildB: async () => { childBCalls++; return bOutcome; },
    deliverToA: async () => { sendCalls++; return {ok: true, messageId: 'msg-a-0001'}; }
  });

  const binding = {
    sourceOrigin: 'https://chatgpt.com',
    sourceTabId: 12,
    sourceDocumentId: 'doc-a-1',
    conversationId: 'conv-a-1',
    anchorMessageId: 'anchor-msg-01',
    workflowId: 'wf-coord-001'
  };

  // handoff.v3 is rejected
  await assert.rejects(coord.enqueue({
    edge: {protocol: 'opendesk.workflow.handoff.v3'},
    binding, deliveryKey: 'deliv-001', workflowDeadlineAt: now + 60_000, oneShotPermitId: 'permit-001'
  }), {code: 'E_WORKFLOW_PROTOCOL_FORBIDDEN'});

  // GATED_BY_R12_1_PRODUCT_DECISION blocks standing multi-step by default
  assert.equal(GATED_BY_R12_1_PRODUCT_DECISION.standingMultiStepDefaultEnabled, false);
  await assert.rejects(coord.enqueue({
    binding, deliveryKey: 'deliv-001', workflowDeadlineAt: now + 60_000, permitMode: 'standing-multi-step', budgetId: 'budget-1'
  }), {code: 'E_GATED_BY_R12_1_PRODUCT_DECISION'});

  // B->C witness checks
  await assert.rejects(coord.verifyStepContinuationWitness({kind: 'human', event: {isTrusted: false}}), {code: 'E_WORKFLOW_WITNESS'});
  assert.equal((await coord.verifyStepContinuationWitness({kind: 'human', event: {isTrusted: true}})).verified, true);
  await assert.rejects(coord.verifyStepContinuationWitness({kind: 'controlled-automation', userMessageRef: 'umsg-1', runId: 'run-missing-1'}), {code: 'E_WORKFLOW_WITNESS'});

  // Enqueue with valid OneShotRequestPermit & handoff.v2
  await coord.enqueue({
    edge: {protocol: 'opendesk.workflow.handoff.v2'},
    binding, deliveryKey: 'deliv-001', workflowDeadlineAt: now + 60_000, oneShotPermitId: 'permit-001'
  });
  // Duplicate binding & duplicate deliveryKey rejected
  await assert.rejects(coord.enqueue({
    binding: {...binding, workflowId: 'wf-coord-002'}, deliveryKey: 'deliv-002', workflowDeadlineAt: now + 60_000, oneShotPermitId: 'permit-002'
  }), {code: 'E_WORKFLOW_BINDING_CONFLICT'});
  await assert.rejects(coord.enqueue({
    binding: {...binding, anchorMessageId: 'anchor-msg-02', workflowId: 'wf-coord-002'}, deliveryKey: 'deliv-001', workflowDeadlineAt: now + 60_000, oneShotPermitId: 'permit-002'
  }), {code: 'E_WORKFLOW_DELIVERY_DUPLICATE'});

  // While slot busy, remains QUEUED and never creates B
  slotFree = false;
  assert.equal((await coord.processQueuedWorkflow('wf-coord-001')).status, 'QUEUED');
  assert.equal(childBCalls, 0);

  // If Lock B fails before dequeue, fails closed without creating B
  slotFree = true;
  lockBValid = false;
  await assert.rejects(coord.processQueuedWorkflow('wf-coord-001'), {code: 'E_PERMISSION'});
  assert.equal(childBCalls, 0);

  // Re-enqueue wf-coord-003, simulate uncertain B outcome -> transitions to UNKNOWN and halts permanently
  lockBValid = true;
  const wf3 = {
    binding: {...binding, anchorMessageId: 'anchor-msg-03', workflowId: 'wf-coord-003'},
    deliveryKey: 'deliv-003', workflowDeadlineAt: now + 60_000, oneShotPermitId: 'permit-003'
  };
  await coord.enqueue(wf3);
  bOutcome = {runId: 'run-uncertain', uncertain: true};
  const halted = await coord.processQueuedWorkflow('wf-coord-003');
  assert.equal(halted.status, 'UNKNOWN');
  await assert.rejects(coord.processQueuedWorkflow('wf-coord-003'), {code: 'E_WORKFLOW_UNKNOWN_HALTED'});

  // Standing multi-step when explicitly enabled atomically decrements IDB budget before creating B
  const enabledCoord = createWebFlowCoordinator({
    storage, locks: {request: async (_n, fn) => fn()},
    api: {permissions: {contains: async () => true}},
    clock: () => now, isSlotAvailable: async () => true,
    verifyLiveSourceA: async () => true, verifyLockB: async () => true,
    executeChildB: async () => ({runId: 'run-stand-1', resultId: 'res-stand-1'}),
    deliverToA: async () => ({ok: true}),
    standingMultiStepEnabled: true
  });
  await enabledCoord.seedStandingBudget({budgetId: 'budget-stand-1', totalSteps: 2});
  await enabledCoord.enqueue({
    binding: {...binding, anchorMessageId: 'anchor-msg-04', workflowId: 'wf-coord-004'},
    deliveryKey: 'deliv-004', workflowDeadlineAt: now + 60_000, permitMode: 'standing-multi-step', budgetId: 'budget-stand-1'
  });
  const doneStand = await enabledCoord.processQueuedWorkflow('wf-coord-004');
  assert.equal(doneStand.status, 'COMPLETED');
  const budgetRow = await storage.transaction(['frameworkKV'], 'readonly', tx => tx.get('frameworkKV', 'webflow:coordinator:v1:budget:budget-stand-1'));
  assert.equal(budgetRow.remainingBudget, 1);
});

test('R12.1 >8192B: citation omits replyText with resultReference, generic non-replyText fails closed E_BRIDGE_LIMIT', () => {
  const bigReply = 'x'.repeat(9000);
  const release022 = REVIEWED_BUILTIN_TASK_RELEASES.find(r => r.taskId === 'chatgpt.conversation.create' && r.version === '0.2.2');
  const delivered = formatChatGPTCreateDelivery({
    taskId: 'chatgpt.conversation.create',
    requestId: 'req-8192-001',
    returnMode: 'draft',
    args: {prompt: 'hi', send: true},
    installation: {version: '0.2.2', manifestHash: release022.manifestHash, contentHash: release022.sourceHash,
      scriptId: 'task:chatgpt.conversation.create:0.2.2', revision: 1, installationId: 'inst-1', generation: 1}
  }, {
    runId: 'run-8192-001', resultId: 'res-8192-001', revision: 1, sourceHash: release022.sourceHash,
    value: {
      kind: 'chatgpt.conversation.create.result', version: 2, status: 'reply-complete',
      send: true, messageConfirmed: true, conversationId: '12345678-1234-4234-8234-123456789abc', conversationUrl: 'https://chatgpt.com/c/12345678-1234-4234-8234-123456789abc',
      sourceUrl: 'https://chatgpt.com/', promptChars: 2, readbackConfirmed: true, observedAt: new Date().toISOString(),
      userMessageRef: 'umsg-8192001', assistantMessageRef: 'amsg-8192001', replyText: bigReply
    }
  }, {structuredCitation: true});
  const parsed = JSON.parse(delivered.slice(delivered.indexOf('{')));
  assert.equal(parsed.data.replyText, undefined);
  assert.equal(parsed.data.replyTextOmitted, true);
  assert.equal(parsed.data.resultReference.access, 'webflow-trusted-history');
  assert.ok(new TextEncoder().encode(delivered).byteLength <= 8192);

  // Generic non-replyText data exceeding 8192B fails closed without truncation
  assert.throws(() => enforceChatPayloadByteLimit({
    protocol: WEB_TASK_PROTOCOL, kind: 'deliver', requestId: 'req-gen-001',
    result: {data: {items: Array.from({length: 500}, (_, i) => `item-${i}-abcdef`)}}
  }, {structuredCitation: true, requestId: 'req-gen-001', runId: 'run-gen-1', resultId: 'res-gen-1'}), {code: 'E_BRIDGE_LIMIT'});
});

function installFixtureKeyRange(t) {
  const prevKeyRange = globalThis.IDBKeyRange;
  globalThis.IDBKeyRange = {bound: (lower, upper, lowerOpen = false, upperOpen = false) => ({lower, upper, lowerOpen, upperOpen})};
  t.after(() => { if (prevKeyRange === undefined) delete globalThis.IDBKeyRange; else globalThis.IDBKeyRange = prevKeyRange; });
}

test('2026-10-17 / 2026-11-04 dual rules: third-party counterfeit ChatGPT cannot hijack send/0.3 while core health accepts 0.3.0/custom', async t => {
  installFixtureKeyRange(t);
  const counterfeitManifest = {taskId: 'chatgpt.conversation.create', version: '0.2.2'};
  const counterfeitInstall = {version: '0.2.2', manifestHash: 'f'.repeat(64), contentHash: 'e'.repeat(64),
    scriptId: 'task:chatgpt.conversation.create:0.2.2', revision: 1, installationId: 'fake-inst', generation: 1};
  assert.deepEqual(reviewedTaskReturnModes(counterfeitManifest, counterfeitInstall), ['none']);
  assert.throws(() => reviewedChatGPTV3Adapter({
    taskId: 'chatgpt.conversation.create',
    targetUrl: 'https://chatgpt.com/',
    installation: {...counterfeitInstall, version: '0.3.0'}
  }), /immutable installed release/);

  // 2026-11-04: core-runtime-health supports 0.3.0 stored in IDB without 0.2.2 single-version lock
  const runtime = {id: 'health-fixture', getURL: p => 'chrome-extension://health-fixture/' + p};
  const assets = new Map(paths.map(p => [p, '/* fixture */']));
  assets.set(catalog.bootstrap, await readFile(new URL('../../src/' + catalog.bootstrap, import.meta.url), 'utf8'));
  assets.set(catalog.libraries.myUtils.output, await readFile(new URL('../../src/' + catalog.libraries.myUtils.output, import.meta.url), 'utf8'));
  const resources = await Promise.all(paths.map(async p => {
    const pin = Object.values(catalog.libraries).find(r => r.output === p && r.sha256);
    return {path: p, bytes: pin?.bytes ?? Buffer.byteLength(assets.get(p)), sha256: pin?.sha256 ?? await digestUtf8(assets.get(p))};
  }));
  assets.set(catalog.resourceManifest, JSON.stringify({format: 'opendesk.builtin-resources.v2', abi: BUILTIN_ABI, catalogSha256: await digestUtf8(JSON.stringify(catalog)), resources}));
  for (const row of PACKAGED_TASK_RESOURCES) {
    assets.set(row.path, await readFile(new URL('../../' + row.sourcePath, import.meta.url), 'utf8'));
  }
  t.mock.method(globalThis, 'fetch', async url => ({ok: assets.has(url.slice(runtime.getURL('').length)), url, text: async () => assets.get(url.slice(runtime.getURL('').length))}));
  const env = builtinIdentity(await loadBuiltinWorkerSource({runtime}));
  const row030 = PACKAGED_TASK_RESOURCES.find(r => r.taskId === 'chatgpt.conversation.create' && r.version === '0.3.0');
  const pkg030 = await verifyTaskPackage(JSON.parse(assets.get(row030.path)));
  const idb = createFakeIndexedDB({initialVersion: 3, initialSchema: Object.fromEntries(STORE_NAMES.map(n => [n, {}]))});
  const {db} = await openConnection(idb, 'opendesk-foundation', 3);
  const storage = idbStorageFromDb(db);
  const ns = 'tool:' + runtime.id;
  await storage.transaction(['frameworkKV'], 'readwrite', async tx => {
    await tx.put('frameworkKV', {
      tag: 'task-candidate-v1', namespace: ns, taskId: 'chatgpt.conversation.create', version: '0.3.0',
      stage: 'available', package: pkg030, builtinIdentity: env,
      verification: {kind: 'verified-run', runId: 'run-verify-030', verifiedAt: Date.now(), sourceHash: pkg030.manifest.program.sourceHash, manifestHash: pkg030.manifestHash, builtinAbi: BUILTIN_ABI, builtinIdentity: env, origin: 'https://chatgpt.com'}
    }, taskKey(ns, 'chatgpt.conversation.create', '0.3.0'));
    await tx.put('frameworkKV', {
      tag: 'task-installed-v1', namespace: ns, taskId: 'chatgpt.conversation.create', version: '0.3.0', enabled: true,
      scriptId: taskScriptId('chatgpt.conversation.create', '0.3.0'), manifestHash: pkg030.manifestHash, builtinIdentity: env,
      authorization: {tag: 'task-install-authorization-v1', installationId: '11111111-1111-4111-8111-111111111111', generation: 1, scope: {capabilities: structuredClone(pkg030.manifest.permissions), siteOrigins: structuredClone(pkg030.manifest.siteOrigins), networkOrigins: []}}
    }, installedKey(ns, 'chatgpt.conversation.create'));
  });
  const prevChrome = globalThis.chrome;
  globalThis.chrome = {runtime};
  let res;
  try {
    const api = {runtime, storage: {local: {get: async () => ({[SIDEBAR_TOOL_STORE]: [JSON.parse(await readFile(new URL('../../projects/webflow/webflow.opendesk-tool.json', import.meta.url), 'utf8'))]})}}};
    const health = createWebFlowRuntimeHealth({api, foundation: Promise.resolve({storage}), requireSettingsSender: async () => {}});
    await health.ready;
    res = await health.handle({protocol: WEB_TASK_PROTOCOL, kind: 'diagnostics.snapshot', scope: 'webflow'}, {});
  } finally {
    if (prevChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = prevChrome;
  }
  assert.deepEqual(res.failureReason, null);
  assert.equal(res.state, 'ready');
  assert.equal(res.healthState, 'READY');
  assert.equal(res.singleFlight, true);
  assert.equal(res.taskCapability.version, '0.3.0');
});

test('R1.1 full chain with real IDB v3 diagnostics store: epoch, priority eviction, DEGRADED, PARTIAL, clear via ui.confirm & edition gate', async () => {
  let injectDiagFail = false;
  const idb = createFakeIndexedDB({
    initialVersion: 3,
    initialSchema: Object.fromEntries(STORE_NAMES.map(n => [n, {}])),
    injectPutFailure: (store, key) => injectDiagFail && store === 'diagnostics' && key.startsWith('evt:')
  });
  const {db} = await openConnection(idb, 'opendesk-foundation', 3);
  const storage = idbStorageFromDb(db);
  // Seed unrelated business state to confirm clearDiagnostics never touches frameworkKV/runs
  await storage.transaction(['frameworkKV', 'runs'], 'readwrite', async tx => {
    await tx.put('frameworkKV', {preserved: true}, 'business-grant-key');
    await tx.put('runs', {runId: 'business-run-1', state: 'completed'}, 'business-run-1');
  });

  let now = 500_000;
  const obs1 = createChatGPTTriggerObservations({
    clock: () => now, storage, maxEntries: 3, maxAgeMs: 10_000, extensionVersion: '2.0.9'
  });
  const source = {tabId: 1, documentId: 'doc-diag-1', url: 'https://chatgpt.com/c/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa?secret=token123'};
  const msg = {roundKey: crypto.randomUUID(), attemptKey: crypto.randomUUID()};
  await obs1.receipt(source, msg, 'receive', 'received');
  await obs1.receipt(source, msg, 'parse', 'rejected', 'E_CHAT_FORMAT'); // error priority!
  await obs1.receipt(source, msg, 'registration', 'confirmed');
  await obs1.receipt(source, msg, 'match', 'confirmed', undefined, {match: {taskId: 'custom.alpha', taskVersion: '1.0.0'}});
  await obs1.flush();

  // Check priority eviction (maxEntries=3 evicted info while keeping error!) and PARTIAL completeness
  const persisted1 = await obs1.readPersisted();
  assert.equal(persisted1.meta.producerEpoch, 1);
  assert.equal(persisted1.events.length, 3);
  assert.ok(persisted1.events.some(e => e.severity === 'error' && e.errorCode === 'E_CHAT_FORMAT'));
  const read1 = await obs1.read(source, []);
  assert.equal(read1.completeness, 'PARTIAL');
  assert.equal(read1.partial, true);
  assert.doesNotMatch(JSON.stringify(read1), /secret|token123|https:/);

  // Worker restart creates monotonic producerEpoch=2 without overwriting epoch 1
  const obs2 = createChatGPTTriggerObservations({clock: () => now + 10, storage, maxEntries: 5000});
  await obs2.receipt(source, msg, 'admission', 'approved');
  await obs2.flush();
  const persisted2 = await obs2.readPersisted();
  assert.equal(persisted2.meta.producerEpoch, 2);
  assert.ok(persisted2.events.some(e => e.producerEpoch === 1) && persisted2.events.some(e => e.producerEpoch === 2));

  // Storage failure degrades diagnostics WITHOUT throwing to business caller
  injectDiagFail = true;
  await obs2.receipt(source, msg, 'dispatch', 'armed');
  await obs2.flush();
  assert.equal(obs2.status().diagnosticsState, 'DEGRADED');
  injectDiagFail = false;

  // Export enforces redacted schema & includedFields
  const exported = exportRedactedDiagnostics({snapshot: {...read1, producerEpoch: 2, diagnosticsState: 'DEGRADED'}});
  assert.equal(exported.exportSchema, 'webflow.diagnostics.export.v1');
  assert.ok(exported.includedFields.includes('producerEpoch'));
  assert.doesNotMatch(JSON.stringify(exported), /secret|token123/);

  // Edition isolation & ui.confirm gating on clearDiagnostics
  const panelSender = {id: 'ext', documentId: 'panel-1'};
  const diagApi = {runtime: {id: 'diag-ext'}};
  const stdHost = createWebFlowDiagnosticsHost({
    api: diagApi, ledger: {}, loadFoundation: async () => ({storage}), diagnostics: obs2,
    settingsSender: async s => s, assertSource: async () => {}, developerDiagnostics: false
  });
  await assert.rejects(stdHost.handle({protocol: WEB_TASK_PROTOCOL, kind: 'diagnostics.export'}, panelSender), {code: 'E_WEBFLOW_DEVELOPER_REQUIRED'});

  let confirmDecision = {action: 'cancel', reason: 'user'};
  const devHost = createWebFlowDiagnosticsHost({
    api: diagApi, ledger: {}, loadFoundation: async () => ({storage}), diagnostics: obs2,
    settingsSender: async s => s, assertSource: async () => {}, developerDiagnostics: true,
    uiConfirm: async () => confirmDecision
  });
  const cancelled = await devHost.handle({protocol: WEB_TASK_PROTOCOL, kind: 'diagnostics.clear'}, panelSender);
  assert.equal(cancelled.cleared, false);
  assert.equal((await obs2.readPersisted()).events.length > 0, true);

  confirmDecision = {action: 'confirm'};
  const cleared = await devHost.handle({protocol: WEB_TASK_PROTOCOL, kind: 'diagnostics.clear'}, panelSender);
  assert.equal(cleared.cleared, true);
  assert.equal((await obs2.readPersisted()).events.length, 0);
  // Business stores remain completely untouched!
  await storage.transaction(['frameworkKV', 'runs'], 'readonly', async tx => {
    assert.equal((await tx.get('frameworkKV', 'business-grant-key')).preserved, true);
    assert.equal((await tx.get('runs', 'business-run-1')).state, 'completed');
  });
});

test('S4 forceCloseStalledDocument (OFFSCREEN_DOCUMENT-only), E_HOST_RETIRE_TIMEOUT :2224-2225 unlock & 5-key S3c/A3 fences on real IDB', async t => {
  installFixtureKeyRange(t);
  const idb = createFakeIndexedDB({initialVersion: 3, initialSchema: Object.fromEntries(STORE_NAMES.map(n => [n, {}]))});
  const {db} = await openConnection(idb, 'opendesk-foundation', 3);
  const storage = idbStorageFromDb(db);

  let now = 1_000_000;
  let offscreenCloses = 0, reconcileCount = 0;
  const alarms = new Map();
  let contexts = [
    {documentId: 'panel-doc', contextType: 'SIDE_PANEL', documentUrl: 'chrome-extension://s4-ext/' + SIDEPANEL_DOCUMENT_PATH, windowId: 10},
    {documentId: 'tab-doc', contextType: 'TAB', documentUrl: 'chrome-extension://s4-ext/app.html', windowId: 10},
    {documentId: 'offscreen-doc', contextType: 'OFFSCREEN_DOCUMENT', documentUrl: 'chrome-extension://s4-ext/' + CLOUD_RUNNER_DOCUMENT_PATH}
  ];
  const api = {
    runtime: {
      id: 's4-ext',
      getURL: p => 'chrome-extension://s4-ext/' + p,
      getContexts: async ({documentIds} = {}) => documentIds ? contexts.filter(c => documentIds.includes(c.documentId)) : [...contexts]
    },
    offscreen: {
      createDocument: async () => {},
      closeDocument: async () => {
        offscreenCloses++;
        contexts = contexts.filter(c => c.contextType !== 'OFFSCREEN_DOCUMENT');
      }
    },
    alarms: {
      create: async (name, info) => alarms.set(name, info),
      clear: async name => alarms.delete(name)
    },
    storage: {local: {get: async () => ({}), set: async () => {}}},
    permissions: {contains: async () => true, onRemoved: {addListener() {}, removeListener() {}}},
    windows: {get: async id => id === 10 ? {id: 10, type: 'normal', incognito: false, state: 'normal'} : null, onRemoved: {addListener() {}, removeListener() {}}}
  };
  const locks = {request: async (_name, optsOrFn, maybeFn) => (typeof optsOrFn === 'function' ? optsOrFn : maybeFn)()};
  const lifecycle = createCloudRunnerLifecycle({api, locks});

  // 1) Non-offscreen contexts MUST be exempt from forceCloseStalledDocument
  const panelAttempt = await lifecycle.forceCloseStalledDocument({broker: {storage}, expectedDocumentId: 'panel-doc'});
  assert.equal(panelAttempt.state, 'non-offscreen');
  assert.equal(panelAttempt.closed, false);
  const tabAttempt = await lifecycle.forceCloseStalledDocument({broker: {storage}, expectedDocumentId: 'tab-doc'});
  assert.equal(tabAttempt.state, 'non-offscreen');
  assert.equal(tabAttempt.closed, false);
  assert.equal(offscreenCloses, 0);

  // 2) Setup Authority with real IDB Wrapper and wire forceCloseStalledDocument + cloudRunnerReconcile
  const panelSender = {id: 's4-ext', documentId: 'panel-doc', url: api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH) + '?hostInstanceId=panel-1'};
  const offscreenSender = {id: 's4-ext', documentId: 'offscreen-doc', url: api.runtime.getURL(CLOUD_RUNNER_DOCUMENT_PATH)};
  const authority = createRunAuthority({
    api, storage, session: 's4-real-session', clock: {now: () => now},
    loadBuiltin: async () => fakeBuiltinSource,
    taskReleases: {defaults: [], optional: []},
    forceCloseStalledDocument: expectedDocumentId => lifecycle.forceCloseStalledDocument({broker: {storage}, expectedDocumentId}),
    cloudRunnerReconcile: async () => { reconcileCount++; }
  });
  const regPanel = await authority.registerHost({hostInstanceId: 'panel-1', claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, panelSender);
  const regRunner = await authority.registerHost({hostInstanceId: 'runner-1', claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, offscreenSender);

  // Seed stalled Offscreen run occupying @slot AND 5 admissionKey entries + web-task-request claimAttempted=true
  const ns = 'tool:' + api.runtime.id;
  const runId = 'stalled-run-001', reqId = '11111111-1111-4111-8111-111111111111';
  const reqForeign = '22222222-2222-4222-8222-222222222222';
  await storage.transaction(['runs', 'commandJournal'], 'readwrite', async tx => {
    await tx.put('runs', {
      tag: 'controller-run', runId, resultId: 'res-stalled-1', namespace: ns, principal: 'panel',
      registrationId: regRunner.registrationId, hostInstanceId: 'runner-1', hostDocumentId: 'offscreen-doc',
      browserSessionIncarnation: 's4-real-session', scriptId: 'task:custom:1.0.0', revision: 1,
      contentHash: 'a'.repeat(64), requestId: reqId, state: 'preparing', slotKey: '@slot',
      selection: {mode: 'owned'}, target: null,
      cancelSeq: 0, ownerEpoch: 1, runRevision: 1, eventSeq: 1, retirementState: 'held',
      createdAt: now, deadlineAt: now + 60_000, outcomeUncertain: false
    }, runId);
    await tx.put('runs', {
      tag: 'controller-slot', state: 'held', currentRunId: runId, retirementId: null, releaseCount: 0
    }, '@slot');
    // Same-session creation-unknown intent: must quarantine and unlock @slot when Offscreen retires by timeout!
    await tx.put('commandJournal', {
      tag: 'controller-create', runId, creationId: 'creation-stalled-1',
      browserSessionIncarnation: 's4-real-session', state: 'creating', submissionCount: 1, tabId: null
    }, `controller-create:${runId}`);
    // All 5 admissionKey variants resolve the run when controller-start key is absent for an alternate key
    await tx.put('commandJournal', {tag: 'controller-start', runId, requestDigest: 'd1'}, `preparation-start:${ns}:prep-001`);
    await tx.put('commandJournal', {tag: 'controller-start', runId, requestDigest: 'd1'}, 'delegated-start:op-001');
    await tx.put('commandJournal', {tag: 'controller-start', runId, requestDigest: 'd1'}, 'scheduled-start:fire-001');
    await tx.put('commandJournal', {tag: 'controller-start', runId, requestDigest: 'd1'}, 'cloud-start:cloud-001');
    await tx.put('commandJournal', {
      tag: 'web-task-request', requestId: reqForeign, webHostDocumentId: 'panel-doc',
      claimAttempted: true, controllerAdmitted: false
    }, 'web-task-request:' + reqForeign);
  });

  // S4: Original host resolves admitted run via each alternate admissionKey; foreign host CANNOT hijack or close it and fences webRequest not-admitted
  for (const extra of [
    {cloudRequestId: 'cloud-001'},
    {scheduledFireId: 'fire-001'},
    {operationRef: 'op-001'},
    {taskPreparationId: 'prep-001'}
  ]) {
    const ownAdmitted = await authority.fenceControllerAdmission({requestId: reqId, ...extra}, offscreenSender);
    assert.equal(ownAdmitted.state, 'admitted');
    assert.equal(ownAdmitted.run.runId, runId);
  }
  await storage.transaction(['commandJournal'], 'readwrite', tx =>
    tx.put('commandJournal', {tag: 'controller-start', runId, requestDigest: 'd1'}, `controller-start:${canonical([regRunner.registrationId, reqId])}`));
  const primaryAdmitted = await authority.fenceControllerAdmission({requestId: reqId}, offscreenSender);
  assert.equal(primaryAdmitted.state, 'admitted');
  assert.equal(primaryAdmitted.run.runId, runId);

  const foreignNotAdmitted = await authority.fenceControllerAdmission({requestId: reqForeign, cloudRequestId: 'cloud-001'}, panelSender);
  assert.equal(foreignNotAdmitted.state, 'not-admitted');
  await storage.transaction(['commandJournal'], 'readonly', async tx => {
    const wr = await tx.get('commandJournal', 'web-task-request:' + reqForeign);
    assert.equal(wr.claimAttempted, true);
    assert.equal(wr.controllerAdmitted, false);
    assert.equal(wr.admissionFenceOutcome, 'not-admitted');
    assert.equal(wr.status, 'revoked');
    assert.ok(await tx.get('commandJournal', `controller-start:${canonical([regPanel.registrationId, reqForeign])}`));
  });

  // Lose Offscreen host (documentGone=false) -> schedules retirementDeadlineAt & Alarm, force-closes ONLY OFFSCREEN_DOCUMENT, settles interrupted/E_HOST_RETIRE_TIMEOUT, releases @slot (:2224-2225 unlock) & wakes reconciler!
  await authority.loseControllerHost(regRunner.registrationId, {documentGone: false, retireGraceMs: 500});
  assert.ok(alarms.has(`opendesk.retirement.v1:${runId}`));
  now += 600;
  await authority.recover(); // invokes recoverControllers() -> preserves offline fences + runs reconcileStalledRetirements()
  assert.equal(offscreenCloses, 1);
  assert.equal(reconcileCount, 1);
  await storage.transaction(['runs', 'results', 'commandJournal'], 'readonly', async tx => {
    const settled = await tx.get('runs', runId);
    assert.equal(settled.state, 'interrupted');
    assert.equal(settled.terminalReason?.code ?? settled.terminalReason, 'E_HOST_RETIRE_TIMEOUT');
    assert.equal(settled.outcomeUncertain, true);
    assert.equal(settled.retirementState, 'released');
    assert.equal(settled.targetQuarantine?.reason, 'host-gone-creation-unverified');
    const slot = await tx.get('runs', '@slot');
    assert.equal(slot.state, 'available');
    assert.equal(slot.currentRunId, null);
    assert.equal(slot.releaseCount, 1);
    const resRow = await tx.get('results', settled.resultId);
    assert.equal(resRow.state, 'interrupted');
    assert.equal(resRow.outcome.error.code, 'E_HOST_RETIRE_TIMEOUT');
    assert.ok(await tx.get('commandJournal', `controller-start:${canonical([regPanel.registrationId, reqForeign])}`));
  });
});

test('D-02 / E01W: strict windowId rejects missing/invalid/incognito/minimized windows with E_WINDOW_UNAVAILABLE without fallback', async () => {
  await assert.rejects(validateNormalWindow({
    runtime: {getContexts: async () => [{documentId: 'panel-1', contextType: 'SIDE_PANEL'}]},
    windows: {get: async () => ({id: 1, type: 'normal', incognito: false, state: 'normal'})}
  }, undefined), {code: 'E_WINDOW_UNAVAILABLE'});
  await assert.rejects(validateNormalWindow({
    windows: {get: async () => ({id: 5, type: 'popup', incognito: false, state: 'normal'})}
  }, 5), {code: 'E_WINDOW_UNAVAILABLE'});
  await assert.rejects(validateNormalWindow({
    windows: {get: async () => ({id: 5, type: 'normal', incognito: true, state: 'normal'})}
  }, 5), {code: 'E_WINDOW_UNAVAILABLE'});
  await assert.rejects(validateNormalWindow({
    windows: {get: async () => ({id: 5, type: 'normal', incognito: false, state: 'minimized'})}
  }, 5), {code: 'E_WINDOW_UNAVAILABLE'});
  const valid = await validateNormalWindow({
    windows: {get: async id => id === 9 ? {id: 9, type: 'normal', incognito: false, state: 'normal'} : null}
  }, 9);
  assert.equal(valid, 9);
  await assert.rejects(resolveHostWindowId({
    api: {runtime: {getContexts: async () => [{documentId: 'panel-1', contextType: 'SIDE_PANEL'}]}},
    host: {hostDocumentId: 'panel-1'}
  }), {code: 'E_WINDOW_UNAVAILABLE'});
  assert.equal(await resolveHostWindowId({
    api: {
      runtime: {getContexts: async () => [{documentId: 'panel-1', contextType: 'SIDE_PANEL', windowId: 12}]},
      windows: {get: async id => id === 12 ? {id: 12, type: 'normal', incognito: false, state: 'normal'} : null}
    },
    host: {hostDocumentId: 'panel-1'}
  }), 12);
});
