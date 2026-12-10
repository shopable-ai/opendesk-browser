import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createRunAuthority} from '../../src/platform/host/authority.js';
import {createTaskDelegationHost} from '../../src/platform/host/task-delegation.js';
import {BUILTIN_TASK_RELEASES, PACKAGED_TASK_RESOURCES} from '../../src/platform/tasks/builtin-releases.js';
import {CONTRACT_HASH, CONTRACT_VERSION, canonical, digest} from '../../src/platform/protocol.js';
import {createTaskPackage, taskKey, verifyTaskPackage} from '../../src/platform/tasks/contract.js';
import {BUILTIN_ABI} from '../../src/libs/runtime-contract.js';
import {loadBuiltinWorkerSource} from '../../src/libs/loader.js';
import {builtinIdentity} from '../../src/libs/identity.js';
import {SIDEBAR_TOOL_STORE, sidebarToolPackageHash, validateSidebarToolPackage} from '../../src/ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE, TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {createTaskAcceptanceStorage} from '../../src/development/task-acceptance-storage.js';
import {fakeBuiltinSource} from './builtin-support.mjs';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

async function makeCustomDynamicPack() {
  const sourceUtf8 = 'async function main(ctx){ const data = await ctx.page.title(); return { extracted: data, count: 1, mode: ctx.params.mode }; }';
  const manifest = {
    format: 'opendesk.task.v1',
    taskId: 'custom.alpha.extractor',
    version: '1.0.0',
    title: 'Dynamic Alpha Extractor',
    description: 'Isolated mock dynamic task pack for FR-03',
    author: 'FR03 Fixture',
    source: 'local-developer',
    siteOrigins: ['https://alpha-fixture.example'],
    permissions: ['page.automation'],
    targetDisposition: 'retain-on-success',
    entryFormat: 'async-main',
    execution: {
      targetModes: ['owned'],
      defaultTargetMode: 'owned',
      fixedEntryUrl: 'https://alpha-fixture.example/'
    },
    pageTriggerPolicy: {
      returnModes: ['none']
    },
    paramsSchemaVersion: 2,
    paramsSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['mode'],
      properties: {
        mode: {type: 'string', enum: ['fast', 'deep'], title: 'Mode'},
        limit: {type: 'integer', minimum: 1, maximum: 50, default: 10, title: 'Limit'}
      }
    },
    deadlineMs: 30000,
    program: {
      revision: 1,
      sourceHash: crypto.createHash('sha256').update(sourceUtf8).digest('hex')
    }
  };
  return createTaskPackage(manifest, sourceUtf8);
}

test('T6 guard: BUILTIN_TASK_RELEASES and PACKAGED_TASK_RESOURCES contain zero test fixture IDs', () => {
  const forbidden = /(?:custom\.|fixture\.|test\.|example\.|alpha\.extractor)/i;
  for (const row of [...BUILTIN_TASK_RELEASES, ...PACKAGED_TASK_RESOURCES]) {
    assert.ok(!forbidden.test(row.taskId), `Test ID must never pollute builtin registry: ${row.taskId}`);
  }
});

test('FR-03 isolated mock integration: dynamic custom task list, Lock B scope, owned target & site permission stop', async t => {
  const storage = createTaskAcceptanceStorage();
  t.after(() => storage.close());
  const local = new Map();
  let permittedOrigins = new Set(['https://alpha-fixture.example/*']);

  const api = {
    runtime: {
      id: 'fr03-fixture-ext',
      getURL: path => 'chrome-extension://fr03-fixture-ext/' + path,
      getContexts: async () => [{documentId: 'host-doc', contextType: 'SIDE_PANEL', windowId: 7}]
    },
    storage: {
      local: {
        get: async keys => {
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.map(k => [k, structuredClone(local.get(k))]));
        },
        set: async entries => {
          for (const [k, v] of Object.entries(entries)) local.set(k, structuredClone(v));
        }
      }
    },
    permissions: {
      contains: async ({origins}) => origins.every(o => permittedOrigins.has(o)),
      onRemoved: {addListener() {}, removeListener() {}}
    },
    windows: {
      get: async id => id === 7 ? {id: 7, type: 'normal', incognito: false, state: 'normal'} : null,
      onRemoved: {addListener() {}, removeListener() {}}
    }
  };

  const panelSender = {id: api.runtime.id, documentId: 'panel-doc', url: 'chrome-extension://fr03-fixture-ext/sidepanel.html?hostInstanceId=panel'};
  const hostSender = {id: api.runtime.id, documentId: 'host-doc', url: 'chrome-extension://fr03-fixture-ext/sidepanel.html?hostInstanceId=host'};
  const authority = createRunAuthority({
    api, storage, session: 'fr03-session',
    loadBuiltin: async () => fakeBuiltinSource,
    taskReleases: {defaults: [], optional: []}
  });
  await authority.registerHost({hostInstanceId: 'panel', claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, panelSender);
  const reg = await authority.registerHost({hostInstanceId: 'host', claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, hostSender);

  // Install dynamic custom pack into Authority without touching builtin releases
  const dynamicPack = await makeCustomDynamicPack();
  await verifyTaskPackage(dynamicPack);
  await authority.importTaskPackage({package: dynamicPack}, panelSender);
  const envIdentity = builtinIdentity(fakeBuiltinSource);
  await storage.transaction(['frameworkKV'], 'readwrite', async tx => {
    const k = taskKey('tool:' + api.runtime.id, dynamicPack.manifest.taskId, dynamicPack.manifest.version);
    const existing = await tx.get('frameworkKV', k);
    if (existing) {
      existing.stage = 'available';
      existing.verification = {
        kind: 'verified-run',
        runId: 'run-verify-fr03-1',
        verifiedAt: Date.now(),
        builtinAbi: BUILTIN_ABI,
        builtinIdentity: envIdentity,
        manifestHash: dynamicPack.manifestHash,
        sourceHash: dynamicPack.manifest.program.sourceHash
      };
      await tx.put('frameworkKV', existing, k);
    }
  });

  const installedTask = await authority.installTask({
    taskId: dynamicPack.manifest.taskId,
    version: dynamicPack.manifest.version,
    manifestHash: dynamicPack.manifestHash,
    expectedInstalledVersion: null,
    expectedGeneration: null,
    expectedInstallationId: null
  }, panelSender);

  // Load real WebFlow v2 package (zero static delegatedTasks)
  const webflowPkg = validateSidebarToolPackage(JSON.parse(
    readFileSync(resolve(process.cwd(), 'projects/webflow/webflow.opendesk-tool.json'), 'utf8')
  ));
  assert.equal(webflowPkg.delegatedTasks, undefined);
  local.set(SIDEBAR_TOOL_STORE, [webflowPkg]);
  local.set(SIDEBAR_TOOL_ENABLE_STORE, {webflow: true});
  local.set(TOOL_REVOCATION_EPOCHS_STORE, {webflow: 'gen-1'});

  const client = {
    request: (method, payload) => authority[method](payload, hostSender)
  };
  const delegationHost = createTaskDelegationHost({
    api, client, host: {start: () => {}, completion: Promise.resolve()},
    currentPageTarget: {capture: () => null, revalidate: async () => {}},
    appId: 'webflow', instanceId: 'inst-1', assertInstance: () => {}
  });

  // 1) Before Lock B: tasks.list discovers the new pack as undelegated, tasks.read fails closed
  const beforeList = await delegationHost.request('tasks.list', {});
  assert.equal(beforeList.scope.state, 'missing');
  const foundBefore = beforeList.tasks.find(row => row.task.taskId === 'custom.alpha.extractor');
  assert.ok(foundBefore);
  assert.equal(foundBefore.delegated, false);
  assert.equal(foundBefore.sitePermissionsGranted, true);
  assert.equal(foundBefore.manifest.paramsSchemaVersion, 2);
  await assert.rejects(delegationHost.request('tasks.read', {taskId: 'custom.alpha.extractor'}), {code: 'E_PERMISSION'});

  // 2) Grant Lock B: tasks.list flips delegated=true and tasks.read succeeds
  const granted = await authority.grantTaskDelegationScope({appId: 'webflow', mode: 'all-installed'}, hostSender);
  assert.equal(granted.state, 'active');
  assert.equal(granted.packageHash, await sidebarToolPackageHash(webflowPkg));
  assert.equal(granted.generation, 'gen-1');

  const afterList = await delegationHost.request('tasks.list', {});
  assert.equal(afterList.scope.state, 'active');
  const foundAfter = afterList.tasks.find(row => row.task.taskId === 'custom.alpha.extractor');
  assert.equal(foundAfter.delegated, true);
  assert.equal(foundAfter.delegationSource, 'lock-b');

  const readRes = await delegationHost.request('tasks.read', {taskId: 'custom.alpha.extractor'});
  assert.equal(readRes.task.taskId, 'custom.alpha.extractor');
  assert.equal(readRes.task.version, installedTask.version);
  assert.equal(readRes.task.installationId, foundAfter.task.installationId);
  assert.match(readRes.task.installationId, /^[0-9a-f-]{36}$/i);

  // 3) Revoking Chrome site permission flips sitePermissionsGranted=false cleanly (2026-10-17 rule)
  permittedOrigins.clear();
  const noPermList = await delegationHost.request('tasks.list', {});
  assert.equal(noPermList.tasks.find(r => r.task.taskId === 'custom.alpha.extractor').sitePermissionsGranted, false);

  // 4) Revoking Lock B fails closed immediately for tasks.read
  await authority.revokeTaskDelegationScope({appId: 'webflow'}, hostSender);
  await assert.rejects(delegationHost.request('tasks.read', {taskId: 'custom.alpha.extractor'}), {code: 'E_PERMISSION'});
});
