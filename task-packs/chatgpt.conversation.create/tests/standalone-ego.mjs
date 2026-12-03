// Run via ego-browser nodejs. Only the fixture uses a loopback origin and a
// Chrome API adapter. Authority, RunHost, Worker and the Locator agent are real.
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {createRunAuthority} from '../../../src/platform/host/authority.js';
import {CONTRACT_VERSION, CONTRACT_HASH} from '../../../src/platform/protocol.js';
import {decodeValue} from '../../../src/platform/page-port/codec.js';
import {encodeValue as encodeControlValue, decodeValue as decodeControlValue} from '../../../src/framework/control/value.js';
import {createRunHost} from '../../../src/run-host.js';
import {fakeBuiltinSource} from '../../../tests/environment/builtin-support.mjs';
import {createOfflineController} from '../../../tests/environment/offline-controller-support.mjs';
import {validateChatGPTCreateResult} from '../contracts/result-v2.js';

const taskUrl = 'https://chatgpt.com/';
const draftPrompt = '[standalone-draft]\n\n leading  spaces 🕊\ntrailing ';
const sendPrompt = '[standalone-send]\n\n第二段  两个空格 🕊';
const completeAnswer = '第一行：🙂\n\n第二行：完整结果。';

function browserAdapter({page, localUrl}) {
  const runtime = {id: 'fixture-extension', getURL: path => 'chrome-extension://fixture-extension/'+path};
  const tabs = new Map(), effects = [], failures = [], pageCalls = [];
  let nextTab = 20;
  function tab(id) {
    const current = tabs.get(id);
    if (!current) throw new Error('No tab with id: '+id);
    return current;
  }
  return {effects, failures, pageCalls, api: {
    runtime,
    permissions: {contains: async ({origins}) => origins.length === 1 && origins[0] === taskUrl+'*'},
    tabs: {
      get: async id => ({...tab(id)}),
      async create({url, active}) {
        assert.equal(active, false);
        assert.match(url, /^chrome-extension:\/\/fixture-extension\/ui\/target-bootstrap\.html\?creationId=/);
        const id = ++nextTab;
        const current = {id, windowId: 7, url, active, incognito: false, status: 'complete', documentId: 'bootstrap-'+id};
        tabs.set(id, current);
        effects.push({kind: 'create', id, active, windowId: current.windowId});
        return {...current};
      },
      async update(id, {url}) {
        assert.equal(url, taskUrl);
        await page.goto(localUrl);
        await page.waitReady();
        const current = Object.assign(tab(id), {url, documentId: 'fixture-page-'+id});
        return {...current};
      },
      async remove(id) {
        tab(id);
        tabs.delete(id);
        effects.push({kind: 'remove', id});
      },
      sendMessage(id, message, target, callback) {
        pageCalls.push(message.envelope?.operation.method ?? message.action);
        void (async () => {
          const current = tab(id);
          assert.equal(target.documentId, current.documentId);
          assert.equal(target.frameId, 0);
          const {reply, pathname} = await page.dispatch(message);
          current.url = new URL(pathname, taskUrl).href;
          if (message.envelope?.operation.method === 'url' && !reply.error) {
            assert.equal(decodeControlValue(reply.value), new URL(pathname, localUrl).href);
            reply.value = encodeControlValue(current.url);
          }
          return reply;
        })().then(callback, error => { failures.push(error.message); callback(); });
      },
    },
    webNavigation: {getAllFrames({tabId}, callback) {
      const {documentId, url} = tab(tabId);
      const frames = [{frameId: 0, documentId, url, documentLifecycle: 'active'}];
      if (callback) queueMicrotask(() => callback(frames));
      return Promise.resolve(frames);
    }},
  }};
}

async function proveStandaloneTask(original, page) {
  // The existing Node Worker test adapter reads the audited builtins from cwd.
  process.chdir(fileURLToPath(new URL('../../..', import.meta.url)));
  const fixture = await readFile(new URL('./fixtures/conversation.html', import.meta.url));
  const script = (await build({entryPoints: [fileURLToPath(new URL('./fixtures/conversation.js', import.meta.url))],
    bundle: true, format: 'esm', write: false})).outputFiles[0].contents;
  const server = createServer((request, response) => {
    if (request.method === 'GET' && ['/','/source'].includes(request.url)) {
      response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'"});
      return response.end(fixture);
    }
    if (request.method === 'GET' && request.url === '/conversation.js') {
      response.writeHead(200, {'Content-Type': 'text/javascript; charset=utf-8'});
      return response.end(script);
    }
    response.writeHead(404).end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const storage = createTaskAcceptanceStorage();
  let host;
  try {
    const localUrl = 'http://127.0.0.1:'+server.address().port+'/';
    await original.goto(localUrl+'source');
    await original.waitReady();
    const initial = await original.snapshot();
    const {api, effects, failures, pageCalls} = browserAdapter({page, localUrl});
    const authority = createRunAuthority({storage, api, session: 'fixture-browser-session', loadBuiltin: async () => fakeBuiltinSource});
    const sender = {id: api.runtime.id, documentId: 'fixture-host', frameId: 0, url: api.runtime.getURL('sidepanel.html')};
    const registration = await authority.registerHost({hostInstanceId: 'fixture-host',
      claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, sender);
    const workerCalls = [];
    const request = (name, data) => {
      if (name === 'controllerOperation') workerCalls.push(data.envelope.operation.method);
      return authority[name](data, sender);
    };
    const networkAttempts = [];
    host = createRunHost({api, client: {ready: Promise.resolve(registration), registration, request},
      document: null, templateModuleFactory: null, controllerFactory: ({context}) => createOfflineController({context, networkAttempts})});
    const pkg = JSON.parse(await readFile(new URL('../releases/chatgpt.conversation.create.0.2.3.opendesk-task.json', import.meta.url), 'utf8'));
    const {taskId, version, program: {sourceHash}} = pkg.manifest;
    const packageId = {taskId, version, manifestHash: pkg.manifestHash};
    const target = {mode: 'owned', url: taskUrl};
    await request('importTaskPackage', {package: pkg});

    async function run(input) {
      const claim = await host.start({target, deadlineAt: Date.now()+25000, ...input});
      const completion = await host.completion;
      const stored = await request('snapshotControllerRun', {runId: claim.runId});
      if (completion.state !== 'completed') {
        assert.fail(JSON.stringify({state: completion.state, error: completion.error, durableError: stored.results[0]?.outcome.error,
          effects, failures, workerCalls, pageCalls, page: await page.snapshot()}));
      }
      assert.equal(completion.retirement.state, 'released');
      assert.equal(stored.run.state, 'completed');
      assert.equal(stored.run.retirementState, 'released');
      assert.equal(stored.slotAvailable, true);
      const result = stored.results.find(row => row.runId === claim.runId && row.resultId === stored.run.resultId);
      assert.equal(result.tag, 'controller-result');
      assert.equal(result.revision.sourceHash, sourceHash);
      assert.equal(result.outcome.ok, true);
      assert.deepEqual(result.outcome.valueWire, completion.result.outcome.valueWire);
      const value = validateChatGPTCreateResult(decodeValue(result.outcome.valueWire), input.params);
      const retirement = await storage.transaction(['commandJournal'], 'readonly', tx =>
        tx.get('commandJournal', 'controller-retirement:'+stored.run.retirementId));
      assert.equal(retirement.releaseCount, 1);
      return {run: stored.run, result, value, retirement};
    }

    const verification = await run({source: {kind: 'draft', sourceUtf8: pkg.sourceUtf8}, params: {prompt: draftPrompt, send: false}});
    await request('verifyTaskCandidate', {taskId, version, runId: verification.run.runId});
    await request('makeTaskAvailable', packageId);
    await request('installTask', {...packageId, expectedInstalledVersion: null, expectedGeneration: null, expectedInstallationId: null});
    const installed = await request('resolveInstalledTask', {taskId});
    assert.equal(installed.version, version);
    assert.equal(installed.contentHash, sourceHash);
    const saved = {source: {kind: 'saved', scriptId: installed.scriptId, revision: installed.revision, contentHash: sourceHash},
      expectedTaskInstallationId: installed.installationId, expectedTaskGeneration: installed.generation};

    const draft = await run({...saved, params: {prompt: draftPrompt, send: false}});
    const afterDraft = await page.snapshot();
    assert.equal(draft.value.status, 'draft-prepared');
    assert.equal(afterDraft.draft, draftPrompt);
    assert.deepEqual(afterDraft.submitted, []);
    assert.equal(afterDraft.activeSessions, 0);
    assert.equal(draft.retirement.absence, 'owned-transferred-to-user');
    assert.equal(draft.run.retainedTarget?.documentId, draft.run.target.documentId);

    const sent = await run({...saved, params: {prompt: sendPrompt, send: true}});
    const afterSend = await page.snapshot();
    const afterOriginal = await original.snapshot();
    assert.deepEqual(afterSend.submitted, [sendPrompt]);
    assert.equal(afterSend.receivedPartial, true);
    assert.equal(afterSend.streaming, false);
    assert.equal(afterSend.activeSessions, 0);
    assert.equal(afterSend.answer, completeAnswer);
    assert.equal(sent.value.replyText, afterSend.answer);
    assert.equal(sent.value.conversationUrl, new URL(afterSend.pathname, taskUrl).href);
    assert.equal(sent.retirement.absence, 'owned-transferred-to-user');
    assert.equal(verification.retirement.absence, 'owned-tabs.get-not-found');
    assert.deepEqual(effects.filter(effect => effect.kind === 'remove').map(effect => effect.id), [verification.run.target.tabId]);
    assert.equal(afterOriginal.draft, initial.draft);
    assert.equal(afterOriginal.pathname, initial.pathname);
    assert.deepEqual(afterOriginal.submitted, []);
    assert.deepEqual(networkAttempts, []);
    assert.deepEqual(failures, []);
    return {version, sourceHash, effects, pages: {original: original.label, task: page.label},
      verification: {runId: verification.run.runId, resultId: verification.result.resultId},
      draft: {runId: draft.run.runId, resultId: draft.result.resultId, retirementState: draft.run.retirementState,
        target: draft.run.target, retained: draft.run.retainedTarget, retirement: draft.retirement, observed: afterDraft},
      sent: {runId: sent.run.runId, resultId: sent.result.resultId, retirementState: sent.run.retirementState,
        target: sent.run.target, value: sent.value, observed: afterSend}, original: afterOriginal};
  } finally {
    try { await host?.dispose(); } finally {
      storage.close();
      await new Promise(resolve => server.close(resolve));
    }
  }
}

// Ego Lite's embedded Node disconnects when creating a node:worker_threads
// Worker. Keep the browser calls in Ego and run the component host in Node.
export async function proveInEgo(task, nodePath) {
  const original = task.page('p1');
  const page = (await task.pages()).find(candidate => candidate.label === 'p2') ?? await task.newPage();
  const methods = Object.freeze({
    goto: (page, url) => page.goto(url).then(() => undefined),
    waitReady: page => page.waitForFunction(() => Boolean(window.fixture)).then(() => undefined),
    snapshot: page => page.evaluate(() => window.fixture.snapshot()),
    dispatch: (page, message) => page.evaluate(value => window.fixture.dispatch(value), message),
  });
  const pages = new Map([[original.label, original], [page.label, page]]);
  const child = fork(fileURLToPath(import.meta.url), ['--host', original.label, page.label], {execPath: nodePath, execArgv: []});
  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', code => reject(new Error('Fixture host exited before producing evidence: '+code)));
    child.on('message', async message => {
      if (message.kind === 'result') {
        if (message.error) reject(new Error(message.error));
        else resolve(message.value);
        child.disconnect();
        return;
      }
      const {id, label, method, argument} = message;
      try {
        const target = pages.get(label);
        assert.ok(target && Object.hasOwn(methods, method));
        child.send({id, value: await methods[method](target, argument)});
      } catch (error) {
        if (child.connected) child.send({id, error: error.message});
      }
    });
  });
}

if (process.send && process.argv[2] === '--host') {
  let next = 0;
  const pending = new Map();
  process.on('message', ({id, value, error}) => {
    const request = pending.get(id);
    if (!request) return;
    pending.delete(id);
    if (error) request.reject(new Error(error));
    else request.resolve(value);
  });
  function remotePage(label) {
    return Object.assign({label}, Object.fromEntries(['goto','waitReady','snapshot','dispatch'].map(method =>
      [method, argument => new Promise((resolve, reject) => {
        const id = ++next;
        pending.set(id, {resolve, reject});
        process.send({id, label, method, argument});
      })])));
  }
  try {
    const value = await proveStandaloneTask(remotePage(process.argv[3]), remotePage(process.argv[4]));
    process.send({kind: 'result', value});
  } catch (error) {
    process.send({kind: 'result', error: error.stack});
  }
}
