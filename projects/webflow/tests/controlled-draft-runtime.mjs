import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {parentPort, workerData} from 'node:worker_threads';
import {runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {requiresChatGPTOriginalAProof, assertOriginalADispatchIntent, assertOriginalAReceipt}
  from '../trusted/chatgpt-result-adapter.js';
import {fakeBuiltinSource} from '../../../tests/environment/builtin-support.mjs';
import {createOfflineController} from '../../../tests/environment/offline-controller-support.mjs';
import {createCloudRunnerLoop} from '../../../src/cloud-control/runner.js';
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {decodeValue as decodeControlValue} from '../../../src/framework/control/value.js';
import {builtinIdentity} from '../../../src/libs/identity.js';
import {CHATGPT_BRIDGE_PROTOCOL, installChatGPTBridgeTriggerGate}
  from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {inspectChatGPTEditsOnPage, readChatGPTEdit} from '../../../src/native-agent/workspace-chatgpt.js';
import {CHATGPT_TASK_PROFILE, WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {createWebTaskIngress} from '../../../src/page-events/web-task-ingress.js';
import {watchDocumentSubscription} from '../../../src/page-events/document-subscriptions.js';
import {installReviewedSidebarTool, setInstalledSidebarToolEnabled} from '../../../src/ui/sidebar-tools/installation.js';
import {createChatGPTFixedBridgeHost} from '../../../src/native-agent/chatgpt-fixed-bridge-host.js';
import {createChatGPTTriggerObservations,createWebFlowDiagnosticsHost} from '../trusted/chatgpt-trigger-diagnostics.js';
import {createRunAuthority} from '../../../src/platform/host/authority.js';
import {decodeValue} from '../../../src/platform/page-port/codec.js';
import {CONTRACT_HASH, CONTRACT_VERSION} from '../../../src/platform/protocol.js';
import {PACKAGED_TASK_RESOURCES} from '../../../src/platform/tasks/builtin-releases.js';
import {ensureBuiltinTasks} from '../../../src/platform/tasks/service.js';
import {createRunHost} from '../../../src/run-host.js';
import {installPackagedPageSession, PAGE_SESSION_MESSAGE} from '../../../src/scripting/packaged/page-session.js';
import {CLOUD_RUNNER_DOCUMENT_PATH, SIDEPANEL_DOCUMENT_PATH} from '../../../src/tool-document-url.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';
import {TOOL_REVOCATION_EPOCHS_STORE} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {initChatGPTFixedBridgePage} from '../trusted/chatgpt-bridge-page.js';
import {createWebFlowCoordinator} from '../trusted/workflow-coordinator.js';

const submit = workerData.controlledSubmit === true;
const sendOnce = workerData.sendOnce === true;
const streamDraft = workerData.streamDraft === true;
const {listenerCase} = workerData;
const root = 'https://chatgpt.com/';
const protocol = 'webflow.task.intent.v2';
const taskId = 'chatgpt.conversation.create';
const childIntent = workerData.edge ? {protocol, taskId, candidateId: 'wf-' + crypto.randomUUID(),
  args: {prompt: 'C  保留空格\n\n第二行', send: false}, returnMode: 'none'} : null;
const deliveryCase = workerData.deliveryCase;
const version = deliveryCase ? '0.2.2' : '0.2.3';
if (sendOnce) assert.ok(submit && !deliveryCase && !streamDraft && !workerData.shared && !workerData.restartAt);
const returnMode = deliveryCase ? (deliveryCase.startsWith('draft') ? 'draft' : 'send') : 'none';
const release = PACKAGED_TASK_RESOURCES.find(row => row.taskId === taskId && row.version === version);
const pageMethods = new Set(['url', 'locatorRead', 'locatorPrepare', 'locatorCommit']);
if (submit) pageMethods.add('waitForTimeout');
const fixtureJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

function event() {
  const listeners = new Set();
  return {listeners, addListener: listener => listeners.add(listener), removeListener: listener => listeners.delete(listener)};
}

function storageArea() {
  const data = {};
  return {
    get: async keys => Object.fromEntries([keys].flat().map(key => [key, structuredClone(data[key])])),
    set: async values => { Object.assign(data, structuredClone(values)); }
  };
}

// Chrome identities and navigation are fixture-local. A is read by the real
// serialized reply reader. B uses the real packaged page session and Locator.
function browserFixture(forbidden, handoff, forward) {
  const id = 'webflow-offline-fixture';
  const getURL = path => 'chrome-extension://' + id + '/' + path;
  const windowId = 7;
  const source = {tabId: 4, documentId: 'offline-source-a', url: root + 'c/' + crypto.randomUUID()};
  const contexts = [];
  const tool = (contextType, documentId, path) => {
    const sender = {id, documentId, url: getURL(path), frameId: 0};
    contexts.push({contextType, documentId, documentUrl: sender.url, frameId: 0, windowId, incognito: false});
    return sender;
  };
  const panel = tool('SIDE_PANEL', 'offline-panel', SIDEPANEL_DOCUMENT_PATH + '?hostInstanceId=review');
  const owner = tool('OFFSCREEN_DOCUMENT', 'offline-offscreen', CLOUD_RUNNER_DOCUMENT_PATH);
  const page = {id, url: source.url, documentId: source.documentId, frameId: 0, tab: {id: source.tabId}};
  const a = new JSDOM('<button data-testid="accounts-profile-button" data-user-id="fixture-account"></button>' +
    '<main></main><textarea id="prompt-textarea">A · untouched</textarea>', {url: source.url, runScripts: 'outside-only'});
  a.window.TextEncoder = TextEncoder;
  const composer = a.window.document.querySelector('textarea');
  const aInputs = [];
  composer.addEventListener('input', () => aInputs.push(composer.value));
  const aSubmissions = [];
  if (deliveryCase || streamDraft || sendOnce) {
    const doc = a.window.document;
    const form = doc.createElement('form');
    form.innerHTML = '<button type="submit" data-testid="send-button">Send</button>';
    doc.body.append(form);
    form.prepend(composer);
    composer.value = '';
    composer.getBoundingClientRect = form.querySelector('button').getBoundingClientRect = () => ({width: 100});
    doc.execCommand = (command, _, text) => {
      if (command !== 'insertText' || doc.activeElement !== composer) return false;
      composer.setRangeText(text);
      composer.dispatchEvent(new a.window.Event('input', {bubbles: true}));
      return true;
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const user = doc.createElement('div');
      user.dataset.messageAuthorRole = 'user';
      user.dataset.messageId = crypto.randomUUID();
      user.textContent = composer.value;
      composer.value = '';
      doc.querySelector('main').append(user);
      aSubmissions.push(user);
      const reply = doc.createElement('div');
      reply.dataset.messageAuthorRole = 'assistant';
      reply.dataset.messageId = crypto.randomUUID();
      reply.dataset.talvtTurnState = 'complete';
      reply.innerHTML = '<pre><code class="language-opendesk-task"></code></pre>';
      reply.querySelector('code').textContent = JSON.stringify({protocol, taskId, candidateId: 'wf-' + crypto.randomUUID(),
        args: {prompt: 'UI22 受控候选', send: true}, returnMode: 'send'});
      user.after(reply);
    });
  }
  const drafts = [];
  const targetEvents = [];
  let bTabId, bDocumentId, aListener, dispatchA, pageReceipt;
  const admissions = [];
  const admission = Promise.withResolvers();
  let watch, startTurn, refresh, heldLease, roundToken, renewLease;
  const leases = [];
  const observers = new Set();
  let observerPeak = 0;
  if (listenerCase) {
    a.window.MutationObserver = class extends a.window.MutationObserver {
      observe(target, options) {
        super.observe(target, options);
        if (target === a.window.document.documentElement && options.subtree) {
          observers.add(this);
          observerPeak = Math.max(observerPeak, observers.size);
        }
      }
      disconnect() {
        observers.delete(this);
        super.disconnect();
      }
    };
  }
  const panelCount = () => contexts.filter(row => row.contextType === 'SIDE_PANEL').length;
  function closePanel() {
    assert.equal(panelCount(), 1);
    contexts.splice(contexts.findIndex(row => row.contextType === 'SIDE_PANEL'), 1);
  }
  const openPanel = () => tool('SIDE_PANEL', crypto.randomUUID(), SIDEPANEL_DOCUMENT_PATH + '?hostInstanceId=review');
  function streamSnapshot() {
    const snapshot = watch.snapshot();
    if (listenerCase) {
      assert.equal(snapshot.observers, observers.size);
      assert.equal(observerPeak, 1);
    }
    return {...snapshot, commands: admissions.length};
  }
  async function startA() {
    const doc = a.window.document;
    const onMessage = event();
    let admittedRequestId;
    const runtime = {...api.runtime, onMessage, async sendMessage(message) {
      // The original page checks for settlement (including a refused return) on its own request only.
      if ((sendOnce || deliveryCase) && message.protocol === WEB_TASK_PROTOCOL && message.kind === 'query' &&
          admittedRequestId && message.requestId === admittedRequestId && Object.keys(message).length === 3)
        return forward(message, page);
      if (streamDraft && message.protocol === WEB_TASK_PROTOCOL && ['listening-lease', 'query'].includes(message.kind)) {
        const response = await forward(message, page);
        if (message.kind === 'listening-lease') {
          leases.push(response.data.registrations.map(({consumerId, generation}) => ({consumerId, generation})));
          if (heldLease) await heldLease.promise;
        }
        return response;
      }
      if (message.protocol !== CHATGPT_BRIDGE_PROTOCOL ||
          !['diagnostic-observation', 'auto-task', 'background-ready', 'check-delivery'].includes(message.kind))
        return forbidden('unexpected A runtime ' + message.kind);
      if (message.kind === 'auto-task') admissions.push(message);
      if (message.kind === 'check-delivery' && deliveryCase.endsWith('edit') && aInputs.length) composer.value = '人工改稿';
      try {
        const response = await forward(message, page);
        if (message.kind === 'auto-task') {
          admittedRequestId = response.data.requestId;
          admission.resolve(response.data);
        }
        return response;
      } catch (error) {
        if (message.kind === 'auto-task') admission.reject(error);
        throw error;
      }
    }};
    // JSDOM has no native mouse. Model just the initiating A gesture at the
    // document listener boundary, leaving discovery, page state and ACKs real.
    const clicks = [];
    const listen = doc.addEventListener;
    doc.addEventListener = function(type, handler, options) {
      if (type === 'click' && options === true) clicks.push(handler);
      return listen.call(this, type, handler, options);
    };
    try {
      aListener = initChatGPTFixedBridgePage({doc, win: a.window, api: {...api, runtime},
        watchSubscription: streamDraft ? options => {
          // Advance only the lease's half-life timer. Keep the actual renewal
          // callback, ingress and full expiry timer in the same A document.
          const win = listenerCase ? {
            clearTimeout: timer => a.window.clearTimeout(timer),
            setTimeout(callback, delay) {
              if (delay <= 30000) renewLease = callback;
              return a.window.setTimeout(callback, delay);
            }
          } : options.win;
          watch = watchDocumentSubscription({...options, win});
          return {...watch, beginRound: () => (roundToken = watch.beginRound())};
        } : undefined,
        readPage: options => runInContext('(' + inspectChatGPTEditsOnPage.toString() + ')(' + JSON.stringify(options) + ')',
          a.getInternalVMContext())});
      if (streamDraft) {
        await new Promise(setImmediate);
        assert.deepEqual(streamSnapshot(), {subscriptions: 2, observers: 1, completions: 0, commands: 0});
      }
    } finally {
      delete doc.addEventListener;
    }
    const [handle] = onMessage.listeners;
    dispatchA = (message, sender = {id, url: getURL('sw.js')}) => new Promise((resolve, reject) => {
      if (!handle(message, sender, resolve)) reject(Error('A listener declined ' + message.kind));
    });
    assert.equal(clicks.length, 1);
    refresh = () => {
      for (const listener of onMessage.listeners)
        listener({protocol: WEB_TASK_PROTOCOL, kind: 'listening-refresh'}, {id, url: getURL('sw.js')});
    };
    startTurn = () => {
      composer.value = 'Prepare a fixture draft.';
      clicks[0]({type: 'click', isTrusted: true, button: 0, target: doc.querySelector('form button')});
      composer.value = streamDraft || sendOnce ? 'A · untouched' : '';
    };
    if (listenerCase !== 'recover') startTurn();
  }
  async function resumeA() {
    await renewLease();
    assert.equal(leases.length, 2);
    assert.deepEqual(leases[1], leases[0]);
    assert.ok(watch.commandActive());
    const code = a.window.document.querySelector('main code');
    code.textContent = code.textContent;
    await new Promise(setImmediate);
    assert.deepEqual(streamSnapshot(), {subscriptions: 2, observers: 1, completions: 0, commands: 0});
    return {leases: leases.length, observerPeak, owners: leases[1].map(row => row.consumerId)};
  }
  async function revokeDuringStream(counter, lockManager) {
    const snapshots = [streamSnapshot()];
    assert.ok(watch.commandActive(roundToken));
    const saved = await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE);
    await setInstalledSidebarToolEnabled({api, lockManager, tool: counter, enabled: false});
    const updated = await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE);
    for (const listener of api.storage.onChanged.listeners)
      listener({[TOOL_REVOCATION_EPOCHS_STORE]: {oldValue: saved[TOOL_REVOCATION_EPOCHS_STORE],
        newValue: updated[TOOL_REVOCATION_EPOCHS_STORE]}}, 'local');
    await new Promise(setImmediate);
    snapshots.push(streamSnapshot());
    assert.ok(watch.commandActive(roundToken));
    heldLease = Promise.withResolvers();
    const late = renewLease();
    await new Promise(setImmediate);
    assert.equal(leases.length, 3);
    assert.deepEqual(leases.at(-1).map(row => row.consumerId), ['webflow']);
    api.permissions.contains = async () => false;
    for (const listener of api.permissions.onRemoved.listeners) listener({origins: [root + '*']});
    await new Promise(setImmediate);
    snapshots.push(streamSnapshot());
    heldLease.resolve();
    await late;
    assert.equal(watch.valid(), false);
    const lateTokenError = await watch.consume(roundToken, protocol).then(() => null, error => error.code);
    return {snapshots, lateTokenError};
  }
  async function streamReply(intent, beforeComplete) {
    const reply = a.window.document.querySelector('main').lastElementChild;
    const code = reply.querySelector('code');
    const text = JSON.stringify(intent);
    for (const chunk of [text.slice(0, 12), text.slice(0, -1), text]) {
      code.textContent = chunk;
      await new Promise(setImmediate);
      assert.equal(admissions.length, 0);
      assert.equal(watch.snapshot().completions, 0);
    }
    if (beforeComplete) await beforeComplete();
    reply.dataset.talvtTurnState = 'complete';
    await new Promise(setImmediate);
    code.textContent = text;
    await new Promise(setImmediate);
  }
  async function approveA(requestId) {
    const response = await dispatchA({protocol: CHATGPT_BRIDGE_PROTOCOL, kind: 'sidebar-control',
      sourceUrl: source.url, action: 'approve-range', requestId}, panel);
    assert.equal(response.ok, true, response.error?.code);
  }

  function appendTurn(intent, turn, streaming) {
    const main = a.window.document.querySelector('main');
    main.insertAdjacentHTML('beforeend', '<div data-message-author-role="user" data-message-id="offline-user-' + turn +
      '">Prepare a fixture draft.</div><div data-talvt-turn-state="complete" data-message-id="offline-assistant-' + turn +
      '" data-message-author-role="assistant"><pre><code class="language-opendesk-task"></code></pre></div>');
    if (streaming) main.lastElementChild.dataset.talvtTurnState = 'streaming';
    else main.lastElementChild.querySelector('code').textContent = JSON.stringify(intent);
  }
  function nextRound(intent) {
    const turn = drafts.length + 1;
    if (intent) appendTurn(intent, turn, streamDraft);
    bTabId = source.tabId + turn;
    bDocumentId = 'offline-target-' + turn;
    const b = new JSDOM('<form><textarea id="prompt-textarea"></textarea><button type="submit" data-testid="send-button">Send</button></form>',
      {url: root, runScripts: 'outside-only'});
    b.window.TextEncoder = TextEncoder;
    if (childIntent && intent) {
      b.window.document.body.insertAdjacentHTML('afterbegin',
        '<button data-testid="accounts-profile-button" data-user-id="fixture-account"></button>');
    }
    let editor = b.window.document.querySelector('textarea');
    if (deliveryCase) {
      // 0.2.2 reads rendered text from a contenteditable, not textarea.value.
      editor.outerHTML = '<div id="prompt-textarea" contenteditable="true" role="textbox"></div>';
      editor = b.window.document.querySelector('#prompt-textarea');
      Object.defineProperty(editor, 'isContentEditable', {value: true});
      b.window.document.execCommand = (command, _, text) => {
        if (command !== 'insertText' || b.window.document.activeElement !== editor) return false;
        editor.textContent = text;
        editor.dispatchEvent(new b.window.Event('input', {bubbles: true}));
        return true;
      };
    }
    const editorText = () => editor.value ?? editor.textContent;
    editor.getBoundingClientRect = () => ({left: 10, top: 10, width: 130, height: 28, right: 140, bottom: 38});
    const inputs = [];
    editor.addEventListener('input', () => inputs.push(editorText()));
    const submissions = [], reviews = [], deliveries = [];
    const form = b.window.document.querySelector('form');
    const button = form.querySelector('button');
    button.getBoundingClientRect = editor.getBoundingClientRect;
    form.addEventListener('click', e => {
      if (submit && e.target === button && !submissions.length) return;
      e.preventDefault();
      forbidden('unexpected B click');
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!submit || submissions.length || e.submitter !== button) return forbidden('unexpected B submit');
      const user = b.window.document.createElement('div');
      user.dataset.messageAuthorRole = 'user';
      user.dataset.messageId = crypto.randomUUID();
      user.textContent = editorText();
      if (deliveryCase) editor.textContent = '';
      else editor.value = '';
      const assistant = b.window.document.createElement('div');
      assistant.dataset.messageAuthorRole = 'assistant';
      assistant.dataset.messageId = crypto.randomUUID();
      assistant.dataset.isStreaming = 'true';
      assistant.innerHTML = '<div data-testid="message-content">生成中</div>';
      b.window.document.body.append(user, assistant);
      b.window.history.pushState(null, '', '/c/' + crypto.randomUUID());
      frames.get(bTabId).url = b.window.location.href;
      submissions.push({user, assistant, url: b.window.location.href});
    });
    const pageMessages = event();
    const pageSession = installPackagedPageSession({api: {runtime: {id, onMessage: pageMessages}},
      document: b.window.document, packageURLs: []});
    let listener, handle;
    function dispatch(message) {
      return new Promise(resolve => handle(message, {id, url: getURL('sw.js')}, resolve));
    }
    async function review(message) {
      const onMessage = event();
      listener = initChatGPTFixedBridgePage({doc: b.window.document, win: b.window,
        api: {...api, runtime: {...api.runtime, onMessage, sendMessage(event) {
          if (event.protocol === CHATGPT_BRIDGE_PROTOCOL && event.kind === 'diagnostic-observation' &&
            event.sourceUrl === b.window.location.href) return Promise.resolve();
          if (childIntent && event.protocol === CHATGPT_BRIDGE_PROTOCOL && ['auto-task', 'background-ready'].includes(event.kind))
            return forward(event, {id, url: b.window.location.href, documentId: draft.documentId, frameId: 0, tab: {id: draft.tabId}});
          return forbidden('unexpected B runtime ' + event.kind);
        }}},
        watchSubscription({setActive}) {
          setActive(true);
          return {valid: () => true, commandActive: () => true, dispose() {}};
        },
        readPage(options) {
          const page = runInContext('(' + inspectChatGPTEditsOnPage.toString() + ')(' + JSON.stringify(options) + ')',
            b.getInternalVMContext());
          reviews.push(page.error?.code);
          return page;
        }});
      [handle] = onMessage.listeners;
      return dispatch(message);
    }
    const draft = {tabId: bTabId, documentId: bDocumentId, editor, inputs, pageMessages, submissions, reviews, deliveries, review,
      dispatch, dom: b, close() { listener?.dispose(); pageSession.dispose(); b.window.close(); }};
    drafts.push(draft);
    return draft;
  }
  function close() {
    for (const draft of drafts) draft.close();
    aListener?.dispose();
    a.window.close();
  }
  function verifyTargets(prompts) {
    assert.deepEqual(aInputs, []);
    assert.deepEqual(aSubmissions, []);
    assert.equal(composer.value, 'A · untouched');
    assert.equal(frames.size, prompts.length + 1);
    assert.deepEqual(targetEvents, prompts.flatMap(() => ['create', 'navigate']));
    for (const [index, prompt] of prompts.entries()) {
      const draft = drafts[index];
      assert.deepEqual(frames.get(draft.tabId), {url: draft.submissions[0]?.url ?? root, documentId: draft.documentId});
      assert.deepEqual(draft.inputs, [prompt]);
      assert.equal(draft.editor.value, draft.submissions.length ? '' : prompt);
    }
    return {writes: aInputs.length, sends: aSubmissions.length};
  }

  const frames = new Map([[source.tabId, source]]);
  const frame = entry => ({frameId: 0, documentId: entry.documentId, url: entry.url, documentLifecycle: 'active'});
  const tab = (tabId, entry) => ({id: tabId, url: entry.url, windowId, active: tabId === source.tabId, incognito: false});
  const api = {
    runtime: {id, getURL, onMessage: event(), sendMessage: () => forbidden('runtime send'),
      getContexts: async ({contextTypes, documentIds, documentUrls} = {}) => contexts.filter(row =>
        (!contextTypes || contextTypes.includes(row.contextType)) && (!documentIds || documentIds.includes(row.documentId)) &&
        (!documentUrls || documentUrls.includes(row.documentUrl)))},
    storage: {local: storageArea(), session: storageArea(), onChanged: event()},
    permissions: {contains: async ({origins}) => origins.length === 1 && origins[0] === root + '*', onRemoved: event()},
    webNavigation: {onCommitted: event(), onHistoryStateUpdated: event(),
      getFrame: async ({tabId}) => frames.has(tabId) ? frame(frames.get(tabId)) : undefined,
      getAllFrames({tabId}, reply) {
        const rows = frames.has(tabId) ? [frame(frames.get(tabId))] : [];
        return reply ? reply(rows) : Promise.resolve(rows);
      }},
    tabs: {onRemoved: event(), async get(tabId) {
      if (!frames.has(tabId)) throw Error('No tab with id ' + tabId);
      return tab(tabId, frames.get(tabId));
    }, async create({url, active}) {
      if (active !== false || !url.startsWith(getURL('ui/target-bootstrap.html?creationId=')) || frames.has(bTabId))
        return forbidden('unexpected tab creation');
      frames.set(bTabId, {url, documentId: 'offline-bootstrap'});
      targetEvents.push('create');
      return tab(bTabId, frames.get(bTabId));
    }, async update(tabId, changes) {
      if (tabId !== bTabId || frames.get(tabId)?.documentId !== 'offline-bootstrap' ||
        changes.url !== root || Object.keys(changes).length !== 1) return forbidden('unexpected navigation');
      frames.set(tabId, {url: root, documentId: bDocumentId});
      targetEvents.push('navigate');
      return tab(tabId, frames.get(tabId));
    }, async remove(tabId) {
      if (tabId !== bTabId) return forbidden('unexpected removal');
      frames.delete(tabId);
      targetEvents.push('remove');
    }, sendMessage(tabId, message, options, reply) {
      if (listenerCase === 'revoke' && tabId === source.tabId && message.protocol === WEB_TASK_PROTOCOL &&
          message.kind === 'listening-refresh' && options.frameId === 0) return refresh();
      // Only A can arm its one-shot permit. Page actions are confined to B.
      if (sendOnce && tabId === source.tabId && options?.documentId === source.documentId &&
          message.protocol === CHATGPT_BRIDGE_PROTOCOL && message.kind === 'send-once-handoff' &&
          message.sourceUrl === source.url) {
        return dispatchA(message).then(reply => {
          assert.deepEqual(reply, {ok: true, data: {requestId: message.requestId, ready: true, sendOnce: true}});
          return reply;
        });
      }
      if (tabId === source.tabId && options?.documentId === source.documentId &&
        message.protocol === CHATGPT_BRIDGE_PROTOCOL && message.kind === 'draft-once-handoff' &&
        message.sourceUrl === source.url) return streamDraft ? dispatchA(message) : handoff(message);
      if (childIntent && tabId === drafts[0].tabId && options.documentId === drafts[0].documentId &&
        message.protocol === CHATGPT_BRIDGE_PROTOCOL && message.kind === 'draft-once-handoff')
        return drafts[0].dispatch(message);
      if (deliveryCase && tabId === source.tabId && options.documentId === source.documentId &&
        message.protocol === CHATGPT_BRIDGE_PROTOCOL && message.sourceUrl === source.url) {
        if (message.kind === 'workflow-read-a') return dispatchA(message);
        if (message.kind === 'deliver') {
          drafts.at(-1).deliveries.push(structuredClone(message));
          return dispatchA(message).then(reply => {
            pageReceipt = reply;
            if (deliveryCase.endsWith('-lost')) return undefined;
            return reply;
          });
        }
      }
      if (submit && tabId === bTabId && options.documentId === bDocumentId &&
        message.protocol === CHATGPT_BRIDGE_PROTOCOL && message.kind === 'review-continuation' &&
        message.sourceUrl === frames.get(tabId).url) {
        return drafts.at(-1).review(message);
      }
      if (tabId !== bTabId || frames.get(tabId)?.documentId !== bDocumentId ||
        options?.documentId !== bDocumentId || options.frameId !== 0 || message.type !== PAGE_SESSION_MESSAGE)
        return forbidden('unexpected tab message');
      if (message.action === 'execute') {
        const {method, args} = message.envelope.operation;
        if (!pageMethods.has(method)) return forbidden('unexpected B operation ' + method);
        if (method === 'locatorPrepare' || method === 'locatorCommit') {
          const {action} = decodeControlValue(args)[1];
          if (action !== 'fill' && !(submit && drafts.length === 1 && action === 'click')) return forbidden('unexpected B action ' + action);
        }
      } else if (!['ping', 'cancel'].includes(message.action)) return forbidden('unexpected page protocol action');
      const [listener] = drafts.at(-1).pageMessages.listeners;
      listener(message, {id}, reply);
    }},
    scripting: {async executeScript({target, func, args, world}) {
      const originalB = childIntent && drafts[0]?.tabId === target.tabId ? drafts[0] : null;
      const documentId = originalB?.documentId ?? source.documentId;
      if (func !== inspectChatGPTEditsOnPage || world !== 'ISOLATED' ||
        (!originalB && target.tabId !== source.tabId) || target.documentIds?.length !== 1 || target.documentIds[0] !== documentId)
        return forbidden('unexpected script injection');
      const result = runInContext('(' + func.toString() + ')(' + JSON.stringify(args[0]) + ')', (originalB?.dom ?? a).getInternalVMContext());
      return [{frameId: 0, documentId, result}];
    }}
  };
  function inspectA(message) {
    assert.deepEqual(aInputs, message ? [message.text] : []);
    if (deliveryCase.endsWith('edit')) assert.equal(composer.value, '人工改稿');
    else if (returnMode === 'draft') assert.equal(composer.value, message.text);
    assert.equal(admissions.length, 1);
    return {writes: aInputs.length, sends: aSubmissions.length, messageId: aSubmissions[0]?.dataset.messageId,
      pageReceipt};
  }
  function replaceHosts() {
    contexts.length = 0;
    return {
      panel: tool('SIDE_PANEL', crypto.randomUUID(), SIDEPANEL_DOCUMENT_PATH + '?hostInstanceId=review'),
      owner: tool('OFFSCREEN_DOCUMENT', crypto.randomUUID(), CLOUD_RUNNER_DOCUMENT_PATH)
    };
  }
  function effects() {
    return {pages: targetEvents.filter(event => event === 'create').length,
      writes: drafts.reduce((sum, draft) => sum + draft.inputs.length, 0),
      submissions: drafts.reduce((sum, draft) => sum + draft.submissions.length, 0)};
  }
  return {api, source, page, panel, owner, windowId, nextRound, startA, streamReply, streamSnapshot,
    switchAccount: userId => a.window.document.querySelector('[data-testid="accounts-profile-button"]').setAttribute('data-user-id', userId),
    appendTurn, resumeA, startTurn: () => startTurn(), revokeDuringStream, closePanel, openPanel, panelCount,
    admission, approveA, inspectA, verifyTargets, targetEvents, close, replaceHosts, effects};
}

async function run({restartAt, shared, ...first}) {
  const interrupted = Promise.withResolvers();
  let frozen = false, controller, workerValue;
  // A lost transport must not unwind RunHost into its normal finish/retire path.
  // The enclosing fixture Worker is terminated after the recovery assertions.
  function interrupt() {
    frozen = true;
    interrupted.resolve();
    return new Promise(() => {});
  }
  const forbiddenCalls = [], networkAttempts = [], workers = [];
  const forbidden = call => { forbiddenCalls.push(call); throw Error(call); };
  globalThis.fetch = () => forbidden('host fetch');
  let ingress, runner, bridge, runnerRequests = 0;
  const callChat = (kind, payload) => ingress.handleChatGPT({protocol: CHATGPT_BRIDGE_PROTOCOL, kind, ...payload}, page);
  const fixture = browserFixture(forbidden, async ({requestId, handoffKey}) => ({
    ok: true, data: await callChat('background-ready', {requestId, handoffKey})
  }), async (message, sender) => ({ok: true, data: message.protocol === WEB_TASK_PROTOCOL ?
    await ingress.handle(message, sender) : await ingress.handleChatGPT(message, sender)}));
  const {api, source, page, owner, windowId} = fixture;
  let {panel} = fixture;
  const storage = createTaskAcceptanceStorage();
  try {
    assert.ok(release);
    const pkg = await fixtureJson('../../../' + release.sourcePath);
    const app = await fixtureJson('../webflow.opendesk-tool.json');
    const newAuthority = () => createRunAuthority({api, storage, session: crypto.randomUUID(),
      loadBuiltin: async () => fakeBuiltinSource,
      taskReleases: {defaults: [], optional: []}});
    let authority = newAuthority();
    const register = (hostInstanceId, sender, service = authority) => service.registerHost({hostInstanceId,
      claimedContractVersion: CONTRACT_VERSION, claimedContractHash: CONTRACT_HASH}, sender);
    await register('review', panel);
    const catalog = await ensureBuiltinTasks({storage, namespace: 'tool:' + api.runtime.id,
      environment: builtinIdentity(fakeBuiltinSource), defaultReleases: [], optionalReleases: [release],
      loadBuiltinTask: async () => pkg});
    assert.deepEqual(catalog, {status: 'ready', tasks: [{taskId, status: 'available'}]});
    await authority.installTask({taskId, version, manifestHash: release.manifestHash,
      expectedInstalledVersion: null, expectedGeneration: null, expectedInstallationId: null}, panel);
    const {manifest, taskId: installedTaskId, ...installation} = await authority.resolveInstalledTask({taskId}, panel);
    assert.equal(installedTaskId, taskId);
    assert.equal(installation.contentHash, release.sourceHash);
    assert.equal(installation.manifestHash, release.manifestHash);

    const coordinator = submit ? createWebFlowCoordinator({storage, api}) : undefined;
    function connect(authority, taskHost) {
      const broker = {storage, authority};
      const ledger = installChatGPTBridgeTriggerGate({api, coordinator, idbStorage: storage,
        originalAProofPolicy: Object.freeze({requiresChatGPTOriginalAProof, assertOriginalADispatchIntent, assertOriginalAReceipt}),
        verifyWebTask: (row, sender) => ingress.verifySubmission(row, sender)});
      const observations = createChatGPTTriggerObservations({loadFoundation: async () => broker});
      const ingress = createWebTaskIngress({api, ledger, coordinator, loadFoundation: async () => broker,
        diagnostics: observations,
        ensureRunner: async () => { runnerRequests++; },
        // Adapt the ingress's private resource loading to the offline builtin
        // identity. The original Authority still verifies the installed Task.
        async verifyTaskScope(scope) {
          const resolved = await authority.resolveInstalledTask({taskId: scope.taskId}, taskHost);
          const {manifest, taskId: _taskId, ...current} = resolved;
          if (scope.installation && Object.keys(current).some(key => current[key] !== scope.installation[key]))
            throw Object.assign(Error('Installed fixture Task changed'), {code: 'E_BRIDGE_REVISION'});
          return {...manifest, installation: current};
        }});
      return {broker, ledger, observations, ingress};
    }
    const lockManager = {request: (name, work) => work()};
    const counter = streamDraft && await fixtureJson('../../../examples/sidebar-tools/reply-counter-x/reply-counter-x.opendesk-tool.json');
    const originalRequests = () => storage.transaction(['commandJournal'], 'readonly', async tx =>
      (await tx.all('commandJournal')).filter(row => row.tag === 'web-task-request'));
    let recovery;
    if (listenerCase === 'recover') {
      ingress = connect(authority, panel).ingress;
      for (const candidate of [app, counter])
        await installReviewedSidebarTool({api, lockManager, candidate, reviewApproved: true});
      fixture.appendTurn({protocol, taskId, candidateId: 'wf-' + crypto.randomUUID(),
        args: {prompt: '未见证的旧轮', send: false}, returnMode}, 0, false);
      await fixture.startA();
      fixture.closePanel();
      assert.equal(fixture.panelCount(), 0);
      authority = newAuthority();
      await authority.recover();
      await assert.rejects(authority.resolveInstalledTask({taskId}, panel), {code: 'E_OWNER'});
      recovery = {panelsAtRecovery: fixture.panelCount()};
    }
    const {broker, ledger, observations, ingress: originalIngress} = connect(authority, recovery ? owner : panel);
    ingress = originalIngress;
    const diagnosticsHost = createWebFlowDiagnosticsHost({
      api, ledger, loadFoundation: async () => broker, diagnostics: observations,
      settingsSender: sender => ingress.verifySettingsSender(sender),
      assertSource: src => ingress.verifyDiagnosticSource(src),
      captureScope: src => ingress.captureDiagnosticScope(src),
      simulateChatGPT: input => ingress.simulateChatGPT(input),
      developerDiagnostics: true
    });
    const request = (kind, payload, sender = owner) => {
      const msg = {protocol: WEB_TASK_PROTOCOL, kind, ...payload};
      return diagnosticsHost.accepts(msg) ? diagnosticsHost.handle(msg, sender) : ingress.handle(msg, sender);
    };
    const runs = () => storage.transaction(['runs'], 'readonly', async tx =>
      (await tx.all('runs')).filter(row => row.tag === 'controller-run'));
    const registration = await register('runner', owner);
    const prompts = [], records = [];
    let requestId, draft;
    const stages = [];
    const client = {ready: Promise.resolve(registration), cloud: {cloudStatus: async () => ({enabled: false})},
      controller: Object.fromEntries(['startControllerRun', 'snapshotControllerRun', 'controllerOperation',
        'finishControllerRun', 'retireControllerTarget', 'stopControllerRun'].map(method => [method, async args => {
        if (frozen) return new Promise(() => {});
        if (restartAt === 'before-readback' && method === 'controllerOperation' && draft.inputs.length &&
            args.envelope.operation.method === 'locatorRead' &&
            decodeControlValue(args.envelope.operation.args)[1].action === 'inputValue') return interrupt();
        if (restartAt && method === 'finishControllerRun') {
          assert.equal(args.status, 'succeeded');
          workerValue = decodeValue(args.valueWire);
          assert.equal(workerValue.readbackConfirmed, true);
          if (restartAt === 'before-persist') return interrupt();
        }
        if (submit && draft.submissions.length && method === 'finishControllerRun' && args.status === 'succeeded') {
          workerValue = decodeValue(args.valueWire);
          assert.equal((await results()).length, 0);
          stages.push('reply-complete');
        }
        const invoke = () => authority[method](args, owner);
        if (method === 'startControllerRun') return ledger.withControllerAdmission(args, owner, invoke);
        const result = await invoke();
        if (submit && method === 'controllerOperation' && draft.submissions.length) {
          const op = args.envelope.operation;
          if (!stages.length) {
            assert.equal(decodeControlValue(op.args)[1].action, 'click');
            stages.push('submitted');
          } else if (stages.length === 1 && op.method === 'locatorRead' &&
            JSON.stringify(decodeControlValue(op.args)).includes('stop-button')) {
            assert.equal((await results()).length, 0);
            assert.equal((await runs())[0].state, 'running');
            stages.push('generating');
            const [{assistant}] = draft.submissions;
            if (childIntent) {
              const body = assistant.firstChild;
              body.innerHTML = '<pre><code class="language-opendesk-task"></code></pre>';
              body.querySelector('code').textContent = JSON.stringify(childIntent);
              // JSDOM lacks innerText. This single visible code block has no other layout text.
              Object.defineProperty(body, 'innerText', {get: () => body.textContent});
            } else assistant.firstChild.textContent = deliveryCase === 'oversize' ? '字'.repeat(3000) : '受控回复：第一行\n\n第二行 🌱';
            assistant.removeAttribute('data-is-streaming');
            assistant.dataset.talvtTurnState = 'complete';
            assistant.setAttribute('data-assistant-message-actions', '');
          }
        }
        if (submit && draft.submissions.length && method === 'finishControllerRun') {
          assert.equal((await results()).length, 1);
          assert.notEqual((await runs())[0].retirementState, 'released');
          stages.push('persisted');
        }
        if (restartAt === 'after-persist' && method === 'finishControllerRun') return interrupt();
        return result;
      }]))};
    const host = createRunHost({api, client, document: null, templateModuleFactory: null,
      controllerFactory: ({context}) => {
        workers.push(context.identity.runId);
        controller = createOfflineController({context, networkAttempts});
        return controller;
      }});
    const panelAPI = {...api, runtime: {...api.runtime, async sendMessage(message) {
      assert.equal(message.protocol, WEB_TASK_PROTOCOL, message.kind);
      assert.ok(['history', 'approve-draft-once', 'approve-send-once'].includes(message.kind));
      const data = await ingress.handle(message, panel);
      if (message.kind === 'approve-send-once') {
        assert.ok(sendOnce && message.cardRevision);
        assert.deepEqual(data, {requestId, ready: true});
      }
      return {ok: true, data};
    }}, tabs: {...api.tabs,
      query: async () => [await api.tabs.get(source.tabId)],
      async sendMessage(tabId, message, target) {
        assert.equal(message.kind, 'sidebar-probe');
        assert.equal(tabId, source.tabId);
        assert.equal(target.documentId, source.documentId);
        return {ok: true, data: {url: source.url, nonce: message.nonce, runtimeId: api.runtime.id,
          session: {url: source.url, requestId}}};
      }
    }};
    const createBridge = () => createChatGPTFixedBridgeHost({api: panelAPI, host,
      client: {...client, request: () => forbidden('panel catalog request')},
      currentPageTarget: {snapshot: {windowId}}, isVerifiedSidePanel: () => true});
    if (!recovery) bridge = createBridge();
    const settlements = [];
    runner = createCloudRunnerLoop({client, host, webTasks: {claim: () => request('claim'),
      async settle(id) { settlements.push(await request('settle', {requestId: id})); },
      reconcile: () => request('reconcile')}});
    const results = () => storage.transaction(['results'], 'readonly', tx => tx.all('results'));

    async function raceSendOnce(claims) {
      // Both schedulers must reach claim before either can start the shared Host.
      const barrier = Promise.withResolvers();
      const pumped = Promise.withResolvers();
      const errors = [];
      let waiting = 0;
      const scheduler = lane => createCloudRunnerLoop({client, host,
        schedule: () => pumped.resolve(), log: (...error) => errors.push(error),
        webTasks: {
          async reconcile() {
            if (lane === 'startup') await coordinator.onStartup();
            await request('reconcile');
          },
          async claim() {
            if (++waiting === 2) barrier.resolve();
            await barrier.promise;
            const claimed = await request('claim');
            claims.push({lane, won: !!claimed});
            if (claimed) assert.equal(claimed.requestId, requestId);
            return claimed;
          },
          async settle(id) { settlements.push(await request('settle', {requestId: id})); }
        }
      });
      scheduler('startup').start();
      await scheduler('normal').tick();
      await pumped.promise;
      assert.deepEqual(errors, []);
      assert.equal(claims.length, 2);
      assert.equal(claims.filter(row => row.won).length, 1);
      const records = await runs();
      assert.equal(records.length, 1);
      return records[0];
    }

    async function runChild(flow, parentPrompt) {
      const parent = draft;
      const child = await ledger.inspectWebTask(flow.childRequestId);
      const childSource = {tabId: parent.tabId, documentId: parent.documentId, url: parent.submissions[0].url};
      assert.deepEqual(child.source, childSource);
      assert.deepEqual(child.workflow, {id: flow.workflowId, step: 'C', parentRequestId: requestId});
      assert.deepEqual(child.scope.args, childIntent.args);
      assert.deepEqual(child.scope.installation, installation);
      assert.equal(child.scope.returnMode, 'none');
      assert.equal(child.candidate.candidateId, childIntent.candidateId);
      assert.equal(await request('claim'), null);
      assert.equal((await runs()).length, 1);
      const history = await request('history', {sourceUrl: childSource.url, reviewSource: childSource}, panel);
      const card = history.find(row => row.requestId === flow.childRequestId);
      assert.equal(card.draftOnceReview.prompt, childIntent.args.prompt);
      const approval = {source: childSource, requestId: flow.childRequestId, cardRevision: card.draftOnceReview.cardRevision};
      const approve = () => request('approve-draft-once', approval, panel);
      assert.equal((await approve()).ready, true);
      await assert.rejects(approve(), {code: 'E_WEBFLOW_V2_DENIED'});
      const approved = await ledger.inspectWebTask(flow.childRequestId);
      assert.equal(approved.v2Authorization.kind, 'draft-once');
      assert.notEqual(approved.autoGrantId, flow.rootGrantId);
      assert.equal(runnerRequests, 2);
      draft = fixture.nextRound(null);
      const {runId, resultId} = await runner.tick();
      const completion = await host.completion;
      assert.equal(completion.state, 'completed');
      assert.equal(completion.retirement.state, 'released');
      const done = await coordinator.readWorkflow(flow.workflowId);
      assert.equal(done.cRunId, runId);
      assert.equal(done.cResultId, resultId);
      assert.equal(await runner.tick(), null);
      assert.deepEqual(workers, [flow.bRunId, runId]);
      const allRuns = await runs(), allResults = await results();
      assert.equal(allRuns.length, 2);
      assert.equal(allResults.length, 2);
      const second = allRuns.find(row => row.runId === runId);
      assert.deepEqual(decodeValue(second.paramsWire), childIntent.args);
      assert.equal(second.retirementState, 'released');
      const result = allResults.find(row => row.resultId === resultId);
      assert.equal(result.runId, runId);
      const value = decodeValue(result.outcome.valueWire);
      assert.equal(value.status, 'draft-prepared');
      assert.equal(value.send, false);
      assert.equal(value.readbackConfirmed, true);
      const receipts = [];
      for (const [src, id] of [[source, requestId], [childSource, flow.childRequestId]]) {
        const rows = await request('history', {source: src}, panel);
        const saved = rows.find(row => row.requestId === id);
        const {execution, persistence, release, delivery, runId, resultId} = saved.receipt;
        assert.equal(saved.jobId, id === requestId ? flow.rootJobId : flow.childJobId);
        assert.equal(saved.receipt.value.readbackConfirmed, true);
        assert.equal(persistence, 'verified');
        assert.equal(release, 'released');
        assert.deepEqual(settlements[receipts.length], {requestId: id, state: 'completed', runId, resultId, delivery: 'not-required'});
        receipts.push({jobId: saved.jobId, requestId: id, runId, resultId, execution, persistence, release, delivery});
      }
      assert.deepEqual(forbiddenCalls, []);
      assert.deepEqual(networkAttempts, []);
      return {workflowId: flow.workflowId, status: done.status, receipts,
        a: fixture.verifyTargets([parentPrompt, childIntent.args.prompt]),
        b: {writes: parent.inputs.length, sends: parent.submissions.length},
        c: {writes: draft.inputs.length, sends: draft.submissions.length, readback: value.readbackConfirmed}};
    }

    async function rebuildBackground() {
      bridge.dispose();
      bridge = null;
      const next = fixture.replaceHosts();
      const recovered = newAuthority();
      await recovered.recover();
      await register('review', next.panel, recovered);
      await register('runner', next.owner, recovered);
      const restored = connect(recovered, next.panel);
      const query = (kind, payload, sender = next.owner) =>
        restored.ingress.handle({protocol: WEB_TASK_PROTOCOL, kind, ...payload}, sender);
      return {next, recovered, restored, query};
    }

    async function runRound({prompt, candidateId, checkDiagnosticPrompt, verifyReplayRecovery}) {
      const startsBeforeRound = workers.length;
      const intent = {protocol, candidateId, taskId, args: {prompt, send: submit}, returnMode};
      if (deliveryCase || sendOnce) {
        await api.storage.local.set({[SIDEBAR_TOOL_STORE]: [app],
          [TOOL_REVOCATION_EPOCHS_STORE]: {webflow: crypto.randomUUID()}});
        await fixture.startA();
      } else if (recovery) {
        Object.assign(recovery, await fixture.resumeA());
        assert.equal(await runner.tick(), null);
        assert.equal(workers.length, 0);
        recovery.historicalRequests = (await originalRequests()).length;
        assert.equal(recovery.historicalRequests, 0);
        fixture.startTurn();
      } else if (streamDraft) {
        for (const candidate of [app, counter])
          await installReviewedSidebarTool({api, lockManager, candidate, reviewApproved: true});
        await fixture.startA();
      }
      draft = fixture.nextRound(intent);
      if (listenerCase === 'revoke') {
        api.tabs.query = async () => [await api.tabs.get(source.tabId)];
        let revocation;
        await fixture.streamReply(intent, async () => {
          revocation = await fixture.revokeDuringStream(counter, lockManager);
        });
        const {snapshots, lateTokenError} = revocation;
        await assert.rejects(request('listening-lease', {}, page), {code: 'E_WEB_TASK_SOURCE'});
        assert.equal(await runner.tick(), null);
        snapshots.push(fixture.streamSnapshot());
        assert.equal(runnerRequests, 0);
        assert.deepEqual(forbiddenCalls, []);
        assert.deepEqual(networkAttempts, []);
        assert.deepEqual(fixture.effects(), {pages: 0, writes: 0, submissions: 0});
        const a = fixture.verifyTargets([]);
        return {subscriptions: snapshots.map(row => row.subscriptions), observers: snapshots.map(row => row.observers),
          lateTokenError, commands: snapshots.at(-1).commands, controllerStarts: workers.length, ...fixture.effects(), a,
          journal: {requests: (await originalRequests()).length, runs: (await runs()).length, results: (await results()).length}};
      }
      if (streamDraft) await fixture.streamReply(intent);
      const read = await readChatGPTEdit(api, source, undefined, {protocols: [protocol], taskIntent: true, requireComplete: true});
      const event = {candidateText: read.blocks[0], turnKey: read.turnKey, answerKey: read.answerKey,
        roundKey: crypto.randomUUID(), attemptKey: crypto.randomUUID(), persistentAuto: true};
      if (!deliveryCase && !streamDraft && !sendOnce && !records.length) {
        await assert.rejects(callChat('auto-task', {...event, attemptKey: crypto.randomUUID()}), {code: 'E_WEBFLOW_NOT_REGISTERED'});
        await api.storage.local.set({[SIDEBAR_TOOL_STORE]: [app],
          [TOOL_REVOCATION_EPOCHS_STORE]: {webflow: crypto.randomUUID()}});
      }
      const admitted = deliveryCase || streamDraft || sendOnce ? await fixture.admission.promise : await callChat('auto-task', event);
      requestId = admitted.requestId;
      assert.equal(admitted.pendingApproval, true);
      assert.equal(await request('claim'), null);
      assert.equal((await runs()).length, records.length);
      assert.equal(runnerRequests, records.length);

      const pending = await ledger.inspectWebTask(requestId);
      if (recovery) {
        recovery.panelsAtAdmission = fixture.panelCount();
        assert.equal(pending.candidate.candidateId, candidateId);
        assert.deepEqual((await originalRequests()).map(row => row.requestId), [requestId]);
        panel = fixture.openPanel();
        await register('review', panel);
        bridge = createBridge();
      }
      assert.deepEqual(pending.scope.installation, installation);
      assert.equal(pending.scope.returnMode, returnMode);
      assert.deepEqual(pending.scope.args, intent.args);
      const approval = {requestId, source, cardRevision: pending.cardRevision};
      const settings = sendOnce && await ledger.readAutoSettings();
      let initialFlow;
      if (sendOnce) {
        assert.equal(pending.workflow.step, 'B');
        const view = await bridge.readBridgeState();
        const card = view.history.find(item => item.requestId === requestId);
        assert.ok(card?.sendOnceReview, 'missing sendOnceReview for 0.2.3 B');
        assert.equal(card.draftOnceReview, undefined);
        assert.equal(card.sendOnceReview.send, true);
        assert.equal(card.sendOnceReview.candidateId, candidateId);
        assert.deepEqual(card.scope.installation, installation);
        assert.equal(card.sendOnceReview.prompt, prompt);
        assert.ok(approval.cardRevision);
        assert.equal(card.sendOnceReview.cardRevision, approval.cardRevision);
        const command = {action: 'approve-send-once', ...approval};
        await assert.rejects(bridge.controlBridge(command, {isTrusted: false}), {code: 'E_WEBFLOW_GESTURE'});
        await assert.rejects(request(command.action, {...approval, cardRevision: crypto.randomUUID()}, panel),
          {code: 'E_WEBFLOW_V2_DENIED'});
        await bridge.controlBridge(command, {isTrusted: true});
        await assert.rejects(bridge.controlBridge(command, {isTrusted: true}), {code: 'E_WEBFLOW_V2_DENIED'});
        assert.deepEqual(await ledger.readAutoSettings(), settings);
        const approved = await ledger.inspectWebTask(requestId);
        assert.equal(approved.status, 'approved');
        assert.equal(approved.v2Authorization.kind, 'send-once');
        initialFlow = await coordinator.readWorkflow(pending.workflow.id);
        assert.equal(initialFlow.remainingBudget, 1);
        assert.equal(initialFlow.bDebit ?? null, null);
      } else if (submit) {
        if (!deliveryCase) assert.equal(pending.workflow.step, 'B');
        const review = {requestId, source, candidate: pending.candidate, scope: pending.scope, manifest};
        await ledger.approveV2Pending(review);
        await assert.rejects(ledger.approveV2Pending(review), {code: 'E_WEBFLOW_V2_DENIED'});
        if (deliveryCase) await fixture.approveA(requestId);
        else await callChat('background-ready', {requestId});
      } else {
        assert.ok(pending.cardRevision);
        await assert.rejects(request('approve-draft-once', approval, page));
        const view = await bridge.readBridgeState();
        assert.equal(view.history.length, records.length + 1);
        assert.equal(view.history.filter(row => row.draftOnceReview).length, 1);
        const card = view.history.find(row => row.requestId === requestId);
        assert.ok(pending.jobId);
        assert.equal(card.jobId, pending.jobId);
        assert.equal(card.draftOnceReview?.prompt, prompt);
        assert.equal(card.draftOnceReview.cardRevision, approval.cardRevision);
        const command = {action: 'approve-draft-once', ...approval};
        await assert.rejects(bridge.controlBridge(command, {isTrusted: false}), {code: 'E_WEBFLOW_GESTURE'});
        await bridge.controlBridge(command, {isTrusted: true});
        await assert.rejects(bridge.controlBridge(command, {isTrusted: true}), {code: 'E_WEBFLOW_V2_DENIED'});
        if (recovery) {
          bridge.dispose();
          bridge = null;
          fixture.closePanel();
          recovery.panelsAtExecution = fixture.panelCount();
        }
      }
      assert.equal(runnerRequests, records.length + 1);
      assert.equal((await runs()).length, records.length);
      if (restartAt) {
        const started = restartAt !== 'before-start';
        const persisted = restartAt === 'after-persist';
        if (started) {
          await Promise.race([interrupted.promise, runner.tick().then(() => {
            throw Error('Missed fixture checkpoint ' + restartAt);
          })]);
          controller.stop();
          await controller.retired;
        } else frozen = true;
        assert.deepEqual(settlements, []);
        const originalRuns = await runs();
        const originalResults = await results();
        assert.equal(originalRuns.length, started ? 1 : 0);
        assert.equal(originalResults.length, persisted ? 1 : 0);
        const [run] = originalRuns;
        if (started) {
          assert.equal(run.requestId, requestId);
          assert.equal(run.hostDocumentId, owner.documentId);
          assert.deepEqual(workers, [run.runId]);
        }
        function checkEffects() {
          assert.deepEqual(draft.inputs, started ? [prompt] : []);
          assert.deepEqual(fixture.targetEvents, started ? ['create', 'navigate'] : []);
          assert.deepEqual(forbiddenCalls, []);
          assert.deepEqual(networkAttempts, []);
          assert.equal(workers.length, started ? 1 : 0);
          assert.equal(runnerRequests, 1);
        }
        checkEffects();
        const controllerStarts = workers.length - startsBeforeRound;
        const writes = draft.inputs.length;
        const submissions = draft.submissions.length;
        const {next, recovered, restored, query} = await rebuildBackground();
        await assert.rejects(query('history', {source}, panel), {code: 'E_OWNER'});
        await assert.rejects(query('claim', {}, owner), {code: 'E_OWNER'});
        await assert.rejects(query('approve-draft-once', approval, next.panel), {code: 'E_WEBFLOW_V2_DENIED'});
        assert.equal(await query('claim'), null);
        // The in-memory arm is already lost. Explicitly expire the fixture's unused grant.
        if (!started) await restored.ledger.revokeRequest({source, requestId});
        await assert.rejects(restored.ingress.handleChatGPT({protocol: CHATGPT_BRIDGE_PROTOCOL,
          kind: 'auto-task', ...event, attemptKey: crypto.randomUUID()}, page), {code: 'E_BRIDGE_REPLAY'});
        for (let i = 0; i < 2; i++) {
          assert.deepEqual(await query('reconcile'), {reconciled: true});
          assert.equal(await query('claim'), null);
        }
        const row = await restored.ledger.inspectWebTask(requestId);
        assert.equal(row.jobId, pending.jobId);
        assert.equal(row.status, started ? 'consumed' : 'revoked');
        const history = await query('history', {source}, next.panel);
        assert.equal(history.length, 1);
        assert.equal(history[0].requestId, requestId);
        assert.equal(history[0].draftOnceReview, undefined);
        const {receipt} = history[0];
        assert.equal(receipt.runId, run?.runId ?? null);
        assert.deepEqual((await runs()).map(r => r.runId), workers);
        const saved = await results();
        let durableValue;
        if (started) {
          const snapshot = await recovered.snapshotControllerRun({runId: run.runId}, next.panel);
          assert.equal(snapshot.run.requestId, requestId);
          assert.equal(snapshot.run.state, receipt.execution);
          assert.equal(snapshot.results.length, 1);
          assert.equal(snapshot.results[0].resultId, run.resultId);
          assert.equal(snapshot.results[0].outcome.ok, persisted);
          if (persisted) durableValue = decodeValue(snapshot.results[0].outcome.valueWire);
        }
        if (persisted) {
          assert.deepEqual(saved, originalResults);
          assert.equal(saved[0].runId, run.runId);
          assert.equal(saved[0].resultId, receipt.resultId);
          assert.deepEqual(durableValue, decodeValue(saved[0].outcome.valueWire));
          assert.deepEqual(durableValue, workerValue);
          assert.equal(durableValue.promptChars, prompt.length);
          assert.equal(durableValue.send, false);
          // A cross-session quarantine can block history disclosure even though
          // the original Authority snapshot proves the Worker result was saved.
          if (receipt.persistence === 'verified') assert.deepEqual(receipt.value, durableValue);
          else {
            assert.equal((await runs())[0].targetQuarantine.reason, 'previous-session-ownership-unverified');
            assert.equal(receipt.persistence, 'not-available');
            assert.equal(receipt.error.code, 'E_BRIDGE_RESULT');
            assert.equal(receipt.value, undefined);
          }
        } else {
          assert.ok(saved.every(result => result.outcome.ok === false));
          assert.equal(receipt.persistence, 'not-confirmed');
          assert.equal(receipt.value, undefined);
        }
        checkEffects();
        return {source: 'fixture', restartAt, jobId: row.jobId, requestId, status: row.status,
          runId: receipt.runId, resultId: receipt.resultId, execution: receipt.execution, controllerStarts, writes, submissions,
          recoveryStarts: workers.length - startsBeforeRound - controllerStarts,
          recoveryWrites: draft.inputs.length - writes, recoverySubmissions: draft.submissions.length - submissions,
          historyPersistence: receipt.persistence, workerReadback: workerValue?.readbackConfirmed ?? null,
          readbackConfirmed: durableValue?.readbackConfirmed ?? null};
      }
      let admittedRun, sendEvidence;
      const claims = [];
      const rejection = {oversize: 'E_BRIDGE_LIMIT', 'draft-lost': 'E_WEB_TASK_UNKNOWN',
        'send-lost': 'E_WEB_TASK_UNKNOWN', edit: 'E_CHAT_DELIVERY_UNKNOWN', 'draft-edit': 'E_CHAT_DRAFT'}[deliveryCase];
      if (rejection) {
        await assert.rejects(runner.tick(), {code: rejection});
        admittedRun = (await runs()).find(row => row.requestId === requestId);
      } else admittedRun = sendOnce ? await raceSendOnce(claims) : await runner.tick();
      const {runId, resultId} = admittedRun;
      const completion = await host.completion;
      assert.equal(completion.state, 'completed', JSON.stringify(completion));
      assert.equal(completion.retirement.state, 'released');

      const persisted = await results();
      assert.equal(persisted.length, records.length + 1);
      const result = persisted.find(row => row.resultId === resultId);
      assert.equal(result.runId, runId);
      assert.equal(result.resultId, resultId);
      assert.equal(result.state, 'completed');
      assert.equal(result.outcome.ok, true);
      const value = decodeValue(result.outcome.valueWire);
      if (submit) {
        const original = (await runs()).find(row => row.runId === runId);
        assert.equal(original.retirementState, 'released');
        assert.equal(original.requestId, requestId);
        assert.equal(original.resultId, resultId);
        assert.deepEqual(decodeValue(original.paramsWire), intent.args);
        const journal = await storage.transaction(['commandJournal'], 'readonly', tx => tx.all('commandJournal'));
        const clicks = journal.filter(row => row.runId === runId && row.tag === 'controller-operation' &&
          row.envelope.operation.method === 'locatorAction' && decodeControlValue(row.envelope.operation.args)[1].action === 'click');
        assert.equal(clicks.length, 1);
        assert.equal(clicks[0].submissionCount, 1);
        assert.equal(clicks[0].state, 'durable');
        assert.equal(clicks[0].reply.error, undefined);
        stages.push('released');
        assert.deepEqual(value, workerValue);
        assert.equal(draft.submissions.length, 1);
        const [{user, assistant, url}] = draft.submissions;
        assert.equal(user.textContent, prompt);
        assert.deepEqual(value, {kind: 'chatgpt.conversation.create.result', version: 2, status: 'reply-complete',
          send: true, messageConfirmed: true, conversationId: url.split('/').at(-1), conversationUrl: url,
          userMessageRef: user.dataset.messageId, assistantMessageRef: assistant.dataset.messageId,
          replyText: assistant.textContent, sourceUrl: root, promptChars: prompt.length,
          readbackConfirmed: true, observedAt: value.observedAt});
        if (deliveryCase) {
          const outgoing = draft.deliveries[0];
          if (deliveryCase !== 'edit') {
            const settled = await request('settle', {requestId});
            assert.equal(settled.runId, runId);
            assert.equal(settled.resultId, resultId);
          }
          const a = fixture.inspectA(outgoing);
          let feedback;
          if (deliveryCase === 'send') {
            const reply = await readChatGPTEdit(api, source, undefined, {protocols: [protocol], taskIntent: true, requireComplete: true});
            assert.notEqual(reply.turnKey, read.turnKey);
            assert.notEqual(reply.answerKey, read.answerKey);
            await assert.rejects(callChat('auto-task', {candidateText: reply.blocks[0], turnKey: reply.turnKey,
              answerKey: reply.answerKey, roundKey: crypto.randomUUID(), attemptKey: crypto.randomUUID(), persistentAuto: true}),
              error => {
                feedback = error.code;
                return feedback === 'E_WORKFLOW_FEEDBACK';
              });
          }
          const history = await request('history', {source}, panel);
          assert.equal(history.length, 1);
          assert.equal(history[0].requestId, requestId);
          assert.equal(runnerRequests, 1);
          const row = await ledger.inspectWebTask(requestId);
          assert.equal((await runs()).length, 1);
          assert.equal(await request('claim'), null);
          assert.deepEqual(forbiddenCalls, []);
          assert.deepEqual(networkAttempts, []);
          assert.deepEqual(draft.inputs, [prompt]);
          assert.equal(draft.deliveries.length, deliveryCase === 'oversize' ? 0 : 1);
          return {jobId: row.jobId, requestId, runId, resultId, stages, submissions: draft.submissions.length,
            value, outgoing, a, intent: row.webDispatchIntent, delivery: row.webObservation.delivery,
            feedback, historyDelivery: history[0].receipt.delivery, draftSha256: row.webObservation.draftSha256, messageId: row.webObservation.messageId};
        }
        const flow = await coordinator.readWorkflow(pending.workflow.id);
        assert.equal(flow.bRunId, runId);
        assert.equal(flow.resultId, resultId);
        if (sendOnce) {
          const [row] = (await originalRequests()).filter(item => item.requestId === requestId);
          assert.equal(row.status, 'consumed');
          assert.equal(row.v2Authorization.kind, 'send-once');
          assert.equal(row.admissionMode, 'one-shot-permit');
          const permits = journal.filter(item => item.tag === 'one-shot-permit' && item.requestId === requestId);
          assert.equal(permits.length, 1);
          const [permit] = permits;
          assert.ok(permit.permitId);
          assert.equal(permit.permitId, row.autoGrantId);
          assert.equal(permit.candidateId, candidateId);
          assert.equal(permit.taskVersion, '0.2.3');
          assert.equal(permit.installationId, installation.installationId);
          assert.equal(permit.returnMode, 'none');
          assert.ok(row.consumedAt);
          assert.equal(row.webClaim.registrationId, registration.registrationId);
          assert.equal(row.autoGrantId, flow.rootGrantId);
          assert.equal(flow.remainingBudget, 0);
          assert.equal(permit.jobId, pending.jobId);
          assert.deepEqual(flow.bDebit, {requestId, jobId: pending.jobId, grantId: permit.permitId, consumedAt: row.consumedAt});
          assert.deepEqual(workers, [runId]);
          assert.equal(await runner.tick(), null);
          const rechecked = await coordinator.readWorkflow(flow.workflowId);
          assert.equal(rechecked.remainingBudget, 0);
          assert.deepEqual(rechecked.bDebit, flow.bDebit);
          assert.deepEqual(await ledger.readAutoSettings(), settings);
          sendEvidence = {budget: [initialFlow.remainingBudget, rechecked.remainingBudget], claims,
            authorization: row.v2Authorization.kind, debitLinked: flow.bDebit.requestId === requestId,
            permits: permits.length, clicks: clicks.length, settingsUnchanged: true};
          if (childIntent) {
            assert.equal(flow.status, 'PENDING_APPROVAL');
            const child = await runChild(flow, prompt);
            assert.equal(child.status, 'COMPLETED');
            const done = await coordinator.readWorkflow(flow.workflowId);
            assert.equal(done.remainingBudget, 0);
            assert.deepEqual(done.bDebit, flow.bDebit);
            assert.deepEqual(await ledger.readAutoSettings(), settings);
            return {...sendEvidence, effects: {workers: workers.length, ...fixture.effects()}, a: child.a, c: child.c};
          }
        }
        if (childIntent) {
          console.info('UI21 B', JSON.stringify({jobId: pending.jobId, requestId, runId, resultId, stages,
            userMessageRef: value.userMessageRef, assistantMessageRef: value.assistantMessageRef,
            status: flow.status, childRequestId: flow.childRequestId}));
          assert.equal(flow.status, 'PENDING_APPROVAL');
          return runChild(flow, prompt);
        }
        assert.equal(flow.status, 'WAITING_PARENT');
        assert.equal(flow.childRequestId ?? null, null);
        assert.deepEqual(draft.reviews, ['E_CHAT_FORMAT']);
      } else assert.deepEqual(value, {kind: 'chatgpt.conversation.create.result', version: 2, status: 'draft-prepared',
        send: false, messageConfirmed: false, conversationId: null, conversationUrl: null, sourceUrl: root,
        promptChars: prompt.length, readbackConfirmed: true, observedAt: value.observedAt});
      assert.equal(new Date(value.observedAt).toISOString(), value.observedAt);
      const receipt = {requestId, runId, resultId, state: 'completed', delivery: 'not-required'};
      const references = {jobId: pending.jobId, requestId, runId, resultId};
      const readReferences = () => storage.transaction(['frameworkKV'], 'readonly', tx =>
        tx.get('frameworkKV', 'webflow:released:' + pending.jobId));
      assert.deepEqual(await readReferences(), references);
      assert.equal(settlements.length, records.length + 1);
      // Ordinary B text has no V2 task block, so the separate C review must fail closed.
      assert.deepEqual(settlements.at(-1), submit ? {...receipt, continuation: 'E_WORKFLOW_WITNESS'} : receipt);
      assert.deepEqual(await request('query', {requestId}, page), receipt);
      if (!submit) assert.deepEqual(await request('settle', {requestId}), receipt);
      assert.deepEqual(await readReferences(), references);
      const facts = await storage.transaction(['frameworkKV'], 'readonly', tx =>
        tx.keys('frameworkKV', {prefix: 'page-fact:'}));
      assert.equal(facts.length, records.length + 1);
      if (recovery) {
        assert.equal(fixture.panelCount(), 0);
        const originals = await originalRequests();
        assert.equal(originals.length, 1);
        const [original] = originals;
        assert.equal(original.requestId, requestId);
        assert.equal(original.status, 'consumed');
        assert.equal(original.v2Authorization.kind, 'draft-once');
        recovery.authorization = original.v2Authorization.kind;
        recovery.journal = {requests: originals.length, runs: (await runs()).length, results: (await results()).length};
        panel = fixture.openPanel();
        await register('review', panel);
      }
      const historyRows = await request('history', {source}, panel);
      assert.equal(historyRows.length, records.length + 1);
      for (const saved of records) {
        const prior = historyRows.find(row => row.requestId === saved.requestId);
        assert.equal(prior.jobId, saved.jobId);
        assert.equal(prior.receipt.runId, saved.runId);
        assert.equal(prior.receipt.resultId, saved.resultId);
        assert.equal(prior.receipt.persistence, 'verified');
        assert.equal(prior.receipt.value.readbackConfirmed, true);
      }
      const history = historyRows.find(row => row.requestId === requestId);
      assert.equal(history.requestId, requestId);
      assert.deepEqual(history.receipt, {execution: 'completed', persistence: 'verified', release: 'released',
        delivery: 'not-required', runId, resultId, value});
      if (sendOnce) {
        assert.equal(history.sendOnceReview, undefined);
        await assert.rejects(callChat('auto-task', {...event, attemptKey: crypto.randomUUID()}), {code: 'E_BRIDGE_REPLAY'});
        const next = {...intent, candidateId: 'wf-' + crypto.randomUUID()};
        fixture.appendTurn(next, 2, false);
        const reply = await readChatGPTEdit(api, source, undefined, {protocols: [protocol], taskIntent: true, requireComplete: true});
        const fresh = await callChat('auto-task', {candidateText: reply.blocks[0], turnKey: reply.turnKey,
          answerKey: reply.answerKey, roundKey: crypto.randomUUID(), attemptKey: crypto.randomUUID(), persistentAuto: true});
        assert.notEqual(fresh.requestId, requestId);
        assert.equal(fresh.pendingApproval, true);
        const nextRow = await ledger.inspectWebTask(fresh.requestId);
        assert.equal(nextRow.status, 'prepared');
        assert.equal(nextRow.candidate.candidateId, next.candidateId);
        assert.ok(!nextRow.v2Authorization && !nextRow.autoGrantId);
        assert.equal(await runner.tick(), null);
        assert.equal((await runs()).length, 1);
        assert.equal((await results()).length, 1);
        assert.deepEqual(await ledger.readAutoSettings(), settings);
        assert.deepEqual(forbiddenCalls, []);
        assert.deepEqual(networkAttempts, []);
        return {...sendEvidence, effects: {workers: workers.length, ...fixture.effects()},
          a: fixture.verifyTargets([prompt]), nextPending: fresh.pendingApproval};
      }
      const diagnostic = await request('diagnostic-read', {source, windowId, requestId}, panel);
      assert.equal(diagnostic.targetUnavailable, false);
      const diagnosticRow = diagnostic.requests.find(row => row.requestId === requestId);
      for (const [key, expected] of Object.entries({requestId, taskId, taskVersion: version, runId, resultId,
        state: 'consumed', runState: 'confirmed', resultState: 'confirmed', executionState: 'completed',
        deliveryState: 'not-required', releaseState: 'released'})) assert.equal(diagnosticRow[key], expected, key);
      if (!records.length && !streamDraft) assert.ok(diagnostic.events.some(row => row.stage === 'registration' && row.status === 'rejected' &&
        row.code === 'E_WEBFLOW_NOT_REGISTERED' && row.requestId === undefined));
      assert.deepEqual(diagnostic.events.filter(row => row.requestId === requestId).map(row => [row.stage, row.status]), [
        ...(streamDraft ? [['witness', 'witnessed'], ['reply', 'waiting-reply'], ['reply', 'complete'],
          ['protocol', 'recognized'], ['send', 'attempted']] : []),
        ['receive', 'received'], ['parse', 'confirmed'], ['registration', 'confirmed'], ['match', 'confirmed'],
        ['admission', 'pending-approval'], ...(streamDraft ? [['ack', 'confirmed']] : []), ['dispatch', 'armed']
      ]);
      assert.ok(!Object.hasOwn(diagnosticRow, 'args'));
      assert.ok(!Object.hasOwn(diagnosticRow, 'prompt'));
      // Only use known test strings here. Arbitrary fixture input may coincide with a status or task ID.
      if (checkDiagnosticPrompt)
        assert.ok(!JSON.stringify(diagnostic).includes(JSON.stringify(prompt).slice(1, -1)), 'diagnostics leaked the draft');
      assert.deepEqual(await request('diagnostic-verify', {source, windowId, fence: diagnostic.fence}, panel),
        {validUntil: diagnostic.validUntil});

      assert.equal(await runner.tick(), null);
      const effects = () => ({workers: workers.length, ...fixture.effects()});
      async function checkOriginal() {
        const requests = await originalRequests();
        assert.equal(requests.length, records.length + 1);
        const matches = requests.filter(row => row.candidate?.candidateId === candidateId);
        assert.equal(matches.length, 1);
        const [original] = matches;
        assert.deepEqual(original.site, CHATGPT_TASK_PROFILE);
        assert.deepEqual(original.source, source);
        assert.deepEqual(original.candidate, {candidateId, text: event.candidateText,
          turnKey: event.turnKey, answerKey: event.answerKey});
        assert.equal(original.requestId, requestId);
        assert.equal(original.jobId, references.jobId);
        assert.deepEqual(await readReferences(), references);
        return matches.length;
      }
      let replay;
      const before = verifyReplayRecovery && effects();
      if (verifyReplayRecovery) await checkOriginal();
      const retry = {...event, attemptKey: crypto.randomUUID()};
      const changed = Object.keys({...event, ...retry}).filter(key => retry[key] !== event[key]);
      assert.deepEqual(changed, ['attemptKey']);
      if (!streamDraft) await assert.rejects(callChat('auto-task', retry), error => {
        assert.equal(error.code, 'E_BRIDGE_REPLAY');
        if (verifyReplayRecovery) assert.deepEqual(error.originalRequest, {requestId, jobId: pending.jobId});
        return true;
      });
      assert.equal(await runner.tick(), null);
      if (verifyReplayRecovery) {
        const after = effects();
        const delta = Object.fromEntries(Object.keys(before).map(key => [key, after[key] - before[key]]));
        const originalMatches = await checkOriginal();
        const snapshot = await request('diagnostic-read', {source, windowId, requestId}, panel);
        const original = snapshot.requests.find(row => row.requestId === requestId);
        assert.equal(original.runId, runId);
        assert.equal(original.resultId, resultId);
        const priorIds = new Set(diagnostic.events.map(row => row.eventId));
        const admissions = snapshot.events.filter(row => !priorIds.has(row.eventId) && row.stage === 'admission');
        assert.equal(admissions.length, 1);
        const [duplicate] = admissions;
        assert.ok(duplicate.eventId);
        assert.equal(duplicate.status, 'duplicate');
        assert.equal(duplicate.requestId, requestId);
        assert.equal(duplicate.roundAlias, event.roundKey);
        assert.equal(duplicate.candidateAlias, pending.diagnosticLink.candidateAlias);
        // The tab, document, URL and turn are unchanged during an account switch.
        fixture.switchAccount('fixture-other-user');
        try {
          assert.deepEqual(await request('history', {sourceUrl: source.url, reviewSource: source}, panel), []);
          for (const id of [requestId, crypto.randomUUID()])
            await assert.rejects(request('query', {requestId: id}, page), {code: 'E_WEB_TASK_REQUEST'});
          await assert.rejects(request('diagnostic-verify', {source, windowId, fence: snapshot.fence}, panel),
            {code: 'E_BRIDGE_DIAGNOSTIC_STALE'});
          const hidden = await request('diagnostic-read', {source, windowId, requestId}, panel);
          assert.equal(hidden.targetUnavailable, true);
          assert.deepEqual(hidden.requests, []);
          assert.ok(!JSON.stringify(hidden).includes(requestId));
        } finally {
          fixture.switchAccount('fixture-account');
        }
        assert.deepEqual(await request('query', {requestId}, page), receipt);
        assert.deepEqual(effects(), before);
        replay = {changed, originalMatches, delta, duplicate: {status: duplicate.status, requestId: duplicate.requestId}};
      }
      const record = {jobId: pending.jobId, requestId, runId, resultId, readbackConfirmed: value.readbackConfirmed};
      records.push(record);
      prompts.push(prompt);
      const allRuns = await runs();
      assert.equal(allRuns.length, records.length);
      assert.equal((await results()).length, records.length);
      for (const saved of records) {
        const row = allRuns.find(row => row.requestId === saved.requestId);
        assert.equal(row.runId, saved.runId);
        assert.equal(row.resultId, saved.resultId);
      }
      assert.equal(runnerRequests, records.length);
      assert.deepEqual(workers, records.map(row => row.runId));
      const a = fixture.verifyTargets(prompts);
      if (verifyReplayRecovery) {
        const {next, query} = await rebuildBackground();
        const rows = await query('history', {source}, next.panel);
        assert.equal(rows.length, records.length);
        replay.recovered = records.map(saved => {
          const row = rows.find(item => item.requestId === saved.requestId);
          assert.equal(row.receipt.persistence, 'verified');
          assert.equal(row.receipt.release, 'released');
          return {jobId: row.jobId, requestId: row.requestId, runId: row.receipt.runId, resultId: row.receipt.resultId};
        });
        assert.deepEqual(effects(), before);
        assert.equal(runnerRequests, records.length);
      }
      assert.deepEqual(forbiddenCalls, []);
      assert.deepEqual(networkAttempts, []);
      return {...record, historyCount: historyRows.length, tabId: draft.tabId, windowId,
        ...(replay ? {replay} : {}),
        ...(streamDraft ? {stream: fixture.streamSnapshot()} : {}),
        ...(recovery ? {recovery, a} : {}),
        controllerStarts: workers.length - startsBeforeRound, writes: draft.inputs.length, submissions: draft.submissions.length,
        ...(submit ? {stages, value, reviews: draft.reviews.length,
          continuation: settlements.at(-1).continuation, delivery: history.receipt.delivery,
          a} : {})};
    }

    let input = first;
    while (input) {
      const receipt = await runRound(input);
      if (!shared) return receipt;
      parentPort.postMessage(receipt);
      [input] = await once(parentPort, 'message');
    }
  } finally {
    try { bridge?.dispose(); if (!frozen) await runner?.dispose(); }
    finally { storage.close(); fixture.close(); }
  }
}

const receipt = await run(workerData);
if (receipt) parentPort.postMessage(receipt);
