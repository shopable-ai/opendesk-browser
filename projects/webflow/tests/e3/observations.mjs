// Read in the installed SW, never in an app. Only project the evidence needed here.
export async function inspectLedger() {
  const request = operation => new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
  const name = 'opendesk-browser';
  if (!(await indexedDB.databases()).some(row => row.name === name)) return null;
  const open = indexedDB.open(name);
  open.onupgradeneeded = () => open.transaction.abort();
  const db = await request(open);
  try {
    const stores = ['commandJournal', 'runs', 'results', 'frameworkKV', 'scriptRevisions'];
    const tx = db.transaction(stores, 'readonly');
    const [journal, runs, results, kv, scripts, sequence] = await Promise.all([
      ...stores.map(store => request(tx.objectStore(store).getAll())),
      request(tx.objectStore('commandJournal').get('review-fact-sequence:v1'))
    ]);
    const tagged = tag => journal.filter(item => item?.tag === tag);
    const tasks = kv.filter(row => row.tag === 'task-installed-v1' && row.taskId === 'chatgpt.conversation.create');
    return {
      sequence: sequence?.tag === 'review-fact-sequence' ? sequence.value : sequence == null ? 0 : null,
      tasks: tasks.map(({taskId, version, manifestHash, scriptId, enabled}) => ({taskId, version, manifestHash,
        scriptId, enabled, contentHash: scripts.find(s => s.scriptId === scriptId && s.revision === 1)?.contentHash})),
      requests: tagged('web-task-request').map(row => {
        const {requestId, jobId, cardRevision, source, status, pendingAuto, runId, reviewFact: fact,
          controllerSubmitted, controllerAdmitted, releasedFact, candidate, scope} = row;
        return {requestId, jobId, cardRevision, source, status, pendingAuto, runId, controllerSubmitted,
          controllerAdmitted, released: !!releasedFact, permitId: row.v2Authorization?.permitId,
          candidateId: candidate.candidateId, args: scope.args, returnMode: scope.returnMode,
          taskId: scope.taskId, version: scope.installation?.version, createdAt: row.createdAt, expiresAt: row.expiresAt,
          fact: fact && {phase: fact.phase, revision: fact.revision, version: fact.version, eventRef: fact.eventRef,
            deadline: fact.deadline, proof: fact.proof, t1: fact.t1Sequence, t2: fact.t2Sequence,
            recipients: fact.recipients.map(({key, consumerId, subscriptionId, installationId,
              installationGeneration, generation, packageHash}) => ({key, consumerId, subscriptionId,
                installationId, installationGeneration, generation, packageHash}))}};
      }),
      slots: tagged('review-fact-slot').map(({eventRef, owner, requestId, state, sequence, receipt}) =>
        ({eventRef, key: owner.key, id: owner.consumerId, requestId, state, sequence, receipt: receipt && {sequence: receipt.sequence, acceptedAt: receipt.acceptedAt}})),
      permits: tagged('one-shot-permit').map(({requestId, permitId}) => ({requestId, permitId})),
      indexes: [...tagged('web-task-turn'), ...tagged('web-task-candidate')].map(({tag, requestId}) => ({tag, requestId})),
      runs: runs.filter(r => r.runId).map(({requestId, runId, state, target, scriptId, resultId,
        workerRetired, retirementState, retainedTarget}) => ({requestId, runId, state, scriptId, resultId,
          workerRetired, retirementState, tabId: target?.tabId, windowId: target?.windowId, retained: retainedTarget?.tabId})),
      results: results.filter(r => r.tag === 'controller-result').map(({runId, resultId, state, outcome}) =>
        ({runId, resultId, state, ok: outcome?.ok, value: outcome?.valueWire}))
    };
  } finally { db.close(); }
}

export async function installed(ids, withPackage = false) {
  const store = 'opendesk.sidebar-tools.installed.v1';
  const enabled = 'opendesk.sidebar-tools.enabled.v1';
  const epochs = 'opendesk.sidebar-tools.revocation-epochs.v1';
  const data = 'opendesk.sidebar-tools.data.v1:';
  const listening = 'opendesk.webflow.listening.v1';
  const auto = 'opendesk.webflow.auto-trigger-grants.v1';
  const saved = await chrome.storage.local.get([store, enabled, epochs, auto, listening, ...ids.map(id => data + id)]);
  return {listening: saved[listening] !== false, automatic: saved[auto]?.enabled ?? false,
    grants: Object.keys(saved[auto]?.grants ?? {}).length,
    tools: ids.map(id => {
      const rows = (saved[store] || []).filter(tool => tool.id === id);
      if (rows.length !== 1) return null;
      return {id, version: rows[0].version, generation: saved[epochs]?.[id], enabled: saved[enabled]?.[id] !== false,
        events: saved[data + id]?.observed ?? [], ...(withPackage ? {tool: rows[0]} : {})};
    })};
}

export async function readiness(url) {
  const tabs = (await chrome.tabs.query({})).filter(tab => tab.url === url);
  if (tabs.length !== 1) return null;
  const [tab] = tabs;
  const frame = await chrome.webNavigation.getFrame({tabId: tab.id, frameId: 0});
  if (!frame?.documentId) return null;
  const message = {protocol: 'opendesk.chatgpt.bridge.r12.v1', kind: 'runtime-readiness', sourceUrl: url};
  const response = await chrome.tabs.sendMessage(tab.id, message, {documentId: frame.documentId}).catch(() => null);
  if (!response?.ok) return null;
  return {tabId: tab.id, documentId: frame.documentId, windowId: tab.windowId, active: tab.active,
    permission: await chrome.permissions.contains({origins: ['https://chatgpt.com/*']}), ...response.data};
}

// Passive copy for a single original-document retry. It never replies on the port.
export function watchOriginal(url) {
  const samples = [];
  function observe(message, sender) {
    if (sender.id === chrome.runtime.id && sender.url === url && sender.frameId === 0 &&
        message?.protocol === 'opendesk.chatgpt.bridge.r12.v1' && message.kind === 'auto-task') {
      samples.push({tabId: sender.tab.id, documentId: sender.documentId, message: structuredClone(message)});
    }
  }
  chrome.runtime.onMessage.addListener(observe);
  globalThis.e3Capture = {samples, stop() {
    chrome.runtime.onMessage.removeListener(observe);
    delete globalThis.e3Capture;
    return !chrome.runtime.onMessage.hasListener(observe);
  }};
  return chrome.runtime.onMessage.hasListener(observe);
}

export function readCard() {
  const cards = document.querySelectorAll('[aria-label="任务范围审核"]');
  const card = cards[0];
  if (!card) return null;
  const approve = card.querySelector('#webflow-approve-draft-once');
  return {count: cards.length, text: card.innerText, values: [...card.querySelectorAll('pre')].map(n => n.textContent),
    available: !!approve && !!approve.getClientRects().length && !approve.disabled,
    send: !!card.querySelector('#webflow-approve-send-once'),
    overflow: document.documentElement.scrollWidth > innerWidth + 1};
}

export function siteState() {
  if (document.title !== 'Web Flow · 隔离表单') throw Error('Unrecognized document');
  return {draft: document.querySelector('#prompt-textarea').value, visible: document.visibilityState,
    streaming: !!document.querySelector('[data-talvt-turn-state="streaming"]'),
    ...window.localAudit};
}

// Isolated fault run only. Abort exactly the original T2 transaction before
// its journal put. Never write fixture rows or synthesize a grant or receipt.
export function failT2(candidateId) {
  const prototype = IDBObjectStore.prototype, original = prototype.put;
  if (globalThis.e3T2Fault) throw Error('existing hook');
  let hits = 0;
  function put(value, ...args) {
    if (this.name === 'commandJournal' && value?.tag === 'web-task-request' &&
      value.reviewFact?.phase === 'DISCLOSABLE' && value.candidate?.candidateId === candidateId) {
      hits++;
      prototype.put = original;
      this.transaction.abort();
      throw new DOMException('Injected T2 abort', 'AbortError');
    }
    return original.call(this, value, ...args);
  }
  prototype.put = put;
  globalThis.e3T2Fault = {get hits() { return hits; }, remove() {
    if (prototype.put === put) prototype.put = original;
    delete globalThis.e3T2Fault;
    return {hits, restored: prototype.put === original && !globalThis.e3T2Fault};
  }};
  return prototype.put === put;
}
