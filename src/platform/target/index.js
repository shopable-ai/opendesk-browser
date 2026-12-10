import {invariant, validate, canonical, newId, sameIdentity, PROTOCOL} from '../protocol.js';

const COMMAND_JOURNAL = 'commandJournal';
const TARGET_CODE = 'E_TARGET';
const stores = ['runs', COMMAND_JOURNAL];
const liveStates = new Set(['preparing', 'running']);
const now = () => new Date().toISOString();
const key = id => `target-create:${id}`;

export async function sessionIncarnation(session) {
  const value = typeof session === 'function' ? await session() : await session;
  const id = typeof value === 'string' ? value : typeof value?.get === 'function' ? await value.get() : value?.browserSessionIncarnation;
  invariant(typeof id === 'string' && id.length > 0, TARGET_CODE, 'Trusted browser session is required');
  return id;
}

export function authenticatedDocument(api, sender) {
  invariant(sender?.id === api.runtime.id && Number.isSafeInteger(sender.tab?.id) && sender.tab.id >= 0 &&
    sender.frameId === 0 && typeof sender.documentId === 'string' && sender.documentId.length > 0,
  TARGET_CODE, 'Actual extension/top-frame/tab/document sender required');
  return {tabId: sender.tab.id, frameId: 0, documentId: sender.documentId};
}

export function httpUrl(value) {
  let url;
  try { url = new URL(value); } catch { invariant(false, TARGET_CODE, 'Invalid document URL'); }
  invariant(['https:', 'http:'].includes(url.protocol) && !url.username && !url.password, TARGET_CODE, 'HTTP(S) URL required');
  url.hash = '';
  return url;
}

export async function requireGrant(api, origin) {
  const url = httpUrl(origin);
  invariant(await api.permissions.contains({origins: [`${url.protocol}//${url.hostname}/*`]}), 'E_PERMISSION', 'Formal execution requires an optional origin grant');
}

export async function validateNormalWindow(api,windowId,{code='E_WINDOW_UNAVAILABLE'}={}){
  invariant(Number.isSafeInteger(windowId)&&windowId>=0,code,'Valid non-incognito windowId required');
  if(typeof api?.windows?.get==='function'){
    const win=await api.windows.get(windowId).catch(()=>null);
    invariant(win&&(win.type===undefined||win.type==='normal')&&win.incognito===false&&win.state!=='minimized',
      code,'Target window is closed, minimized, incognito, or non-normal');
  }
  return windowId;
}

export async function resolveHostWindowId({api,host,selection,pageTaskSource}={}){
  const explicit=selection?.windowId;
  if(explicit!==undefined)return validateNormalWindow(api,explicit);
  if(typeof api?.runtime?.getContexts==='function'&&host?.hostDocumentId){
    const contexts=await api.runtime.getContexts({documentIds:[host.hostDocumentId]}).catch(()=>null);
    const context=Array.isArray(contexts)?contexts.find(item=>item?.documentId===host.hostDocumentId):null;
    if(context){
      if(['SIDE_PANEL','TAB'].includes(context.contextType)){
        invariant(Number.isSafeInteger(context.windowId)&&context.windowId>=0,
          'E_WINDOW_UNAVAILABLE','Host context has no bound windowId');
        return validateNormalWindow(api,context.windowId);
      }
      if(context.contextType==='OFFSCREEN_DOCUMENT'){
        const inherited=pageTaskSource?.windowId;
        invariant(Number.isSafeInteger(inherited)&&inherited>=0,
          'E_WINDOW_UNAVAILABLE','Offscreen owned target requires explicit source windowId');
        return validateNormalWindow(api,inherited);
      }
    }
  }
  if(typeof api?.windows?.get==='function'){
    invariant(false,'E_WINDOW_UNAVAILABLE','Window-aware environment requires explicit windowId');
  }
  return undefined;
}

// Shared native observation for generic controllers. Selection is explicit;
// neither this helper nor its callers resolve the active tab.
export async function observeControllerTarget({api, tabId, frameId = 0, documentId, allowExtensionUrl = null, expectedUrl, expectedWindowId}) {
  invariant(Number.isSafeInteger(tabId) && tabId >= 0 && Number.isSafeInteger(frameId) && frameId >= 0, TARGET_CODE);
  if (expectedWindowId !== undefined) await validateNormalWindow(api, expectedWindowId);
  const tab = await api.tabs.get(tabId);
  const verifyCandidate = async () => {
    if (expectedWindowId === undefined) return;
    await validateNormalWindow(api, expectedWindowId);
    const selected = await api.tabs.query({active:true,windowId:expectedWindowId});
    invariant(selected.length === 1 && selected[0].id === tabId && selected[0].windowId === expectedWindowId &&
      selected[0].active && !selected[0].incognito && !selected[0].pendingUrl &&
      selected[0].status !== 'loading' && selected[0].status !== 'unloaded' &&
      selected[0].url === expectedUrl, 'E_DOCUMENT_STALE', 'Captured window Current Page changed before admission');
  };
  await verifyCandidate();
  invariant(tab && tab.incognito === false, TARGET_CODE, 'A normal selected tab is required');
  const frames = await api.webNavigation.getAllFrames({tabId});
  let frame = frames?.find(value => value.frameId === frameId && (!documentId || value.documentId === documentId));
  // webNavigation does not enumerate every extension bootstrap document.
  // runtime.getContexts is the same native extension-document observer used
  // by the unique broker for hostGone, never a payload identity fallback.
  if (!frame && allowExtensionUrl !== null && frameId === 0 && typeof api.runtime.getContexts === 'function') {
    const contexts = await api.runtime.getContexts({});
    const exact = contexts.filter(value => value.tabId === tabId && value.frameId === 0 && value.documentUrl === allowExtensionUrl &&
      (!documentId || value.documentId === documentId));
    if (exact.length === 1) frame = {frameId: 0, documentId: exact[0].documentId, url: exact[0].documentUrl};
  }
  invariant(frame && !frame.errorOccurred && (!frame.documentLifecycle || frame.documentLifecycle === 'active') &&
    typeof frame.documentId === 'string' && frame.documentId, expectedWindowId === undefined ? 'E_DOCUMENT_REPLACED' : 'E_DOCUMENT_STALE', 'Selected frame document is no longer current');
  if (allowExtensionUrl !== null) {
    invariant(frameId === 0 && frame.url === allowExtensionUrl && tab.url === allowExtensionUrl, TARGET_CODE, 'Owned bootstrap URL differs');
    return {tabId, frameId: 0, documentId: frame.documentId, url: frame.url};
  }
  const url = httpUrl(frame.url);
  invariant(expectedUrl === undefined || (!tab.pendingUrl && url.href === httpUrl(expectedUrl).href &&
    (frameId !== 0 || tab.url === expectedUrl)), 'E_DOCUMENT_STALE', 'Captured page is navigating or its URL changed');
  invariant(frameId === 0 ? httpUrl(tab.url).origin === url.origin && (!tab.pendingUrl || httpUrl(tab.pendingUrl).origin === url.origin) : !tab.pendingUrl,
    'E_DOCUMENT_REPLACED', 'Selected tab is navigating outside its document');
  await requireGrant(api, url.origin);
  await verifyCandidate();
  const root = frames.find(value => value.frameId === 0);
  invariant(root && typeof root.documentId === 'string' && root.documentId, 'E_DOCUMENT_REPLACED');
  return {tabId, frameId, documentId: frame.documentId, url: frame.url, allowedOrigin: url.origin,
    ...(expectedWindowId === undefined ? {} : {windowId:expectedWindowId}),
    ...(frameId > 0 ? {rootDocumentId: root.documentId} : {})};
}

export async function verifyControllerTarget({api, target, expectedUrl, expectedWindowId}) {
  invariant(Number.isSafeInteger(target?.frameId) && target.frameId >= 0, TARGET_CODE);
  const observed = await observeControllerTarget({api, tabId: target.tabId, frameId: target.frameId, documentId: target.documentId, expectedUrl, expectedWindowId});
  invariant(observed.allowedOrigin === target.allowedOrigin, TARGET_CODE, 'Controller origin differs');
  if (target.rootDocumentId) invariant(target.rootDocumentId === observed.rootDocumentId, 'E_DOCUMENT_REPLACED');
  return observed;
}

function hostMatches(run, host) {
  invariant(host && !host.revoked && run.registrationId === host.registrationId &&
    run.hostDocumentId === host.hostDocumentId && run.hostInstanceId === host.hostInstanceId,
  'E_OWNER', 'Registered host does not own run');
}

function creationResponse(intent, run) {
  return validate('CreateTargetResponse', {creationId: intent.creationId, state: intent.state, target: run.target ?? null});
}

export function createTargetService({storage, api, session, assertHost}) {
  const transaction = (mode, callback) => storage.transaction(stores, mode, callback);

  async function currentHost(tx, run, host) {
    const stored = await tx.get(COMMAND_JOURNAL, `host:${host.registrationId}`);
    hostMatches(run, stored);
    invariant(stored.hostDocumentId === host.hostDocumentId, 'E_OWNER');
  }

  async function requireLive(tx, run, incarnation, epoch) {
    const slot = await tx.get('runs', '@slot');
    invariant(run && slot?.currentRunId === run.runId, 'E_OWNER');
    invariant(run.browserSessionIncarnation === incarnation && (!epoch || run.ownerEpoch === epoch), TARGET_CODE);
    invariant(liveStates.has(run.state) && !run.retirementId && (run.cancelSeq ?? 0) === 0, 'E_CANCELLED');
    return slot;
  }

  async function freeze(creationId, reason) {
    return transaction('readwrite', async tx => {
      const intent = await tx.get(COMMAND_JOURNAL, key(creationId));
      if (!intent || intent.state === 'retired') return;
      intent.state = 'effect_unknown';
      intent.unknownReason = reason;
      if (intent.navigationState === 'dispatched') intent.navigationState = 'effect_unknown';
      await tx.put(COMMAND_JOURNAL, intent, key(creationId));
      const run = await tx.get('runs', intent.runId);
      if (run && liveStates.has(run.state)) {
        run.state = 'paused_unknown';
        run.runRevision++;
        if (run.identity) run.identity.runRevision = run.runRevision;
        await tx.put('runs', run, run.runId);
      }
    });
  }

  async function createTarget(request, sender) {
    validate('CreateTargetRequest', request);
    const host = await assertHost(sender, request.registrationId);
    const incarnation = await sessionIncarnation(session);
    const creationId = newId();
    const prepared = await transaction('readwrite', async tx => {
      const run = await tx.get('runs', request.runId);
      await currentHost(tx, run, host);
      if (run.creationId) {
        const existing = await tx.get(COMMAND_JOURNAL, key(run.creationId));
        if (existing) {
          invariant(existing.requestId === request.requestId, TARGET_CODE, 'A run has exactly one creation intent');
          return {intent: existing, run, duplicate: true};
        }
      }
      await requireLive(tx, run, incarnation);
      invariant(run.runRevision === request.expectedRunRevision, 'E_OWNER');
      const id = run.creationId || creationId;
      const intent = {tag: 'target-create', creationId: id, runId: run.runId, ownerEpoch: run.ownerEpoch,
        browserSessionIncarnation: incarnation, bootstrapUrl: api.runtime.getURL(`ui/target-bootstrap.html?creationId=${encodeURIComponent(id)}`),
        startUrl: run.startUrl, state: 'prepared', submissionCount: 0, createdAt: now(), dispatchAt: null,
        knownTabId: null, knownDocumentId: null, candidateTabIds: [], retirementId: null,
        navigationState: 'not-admitted', navigationSubmissionCount: 0, navigationDispatchAt: null,
        requestId: request.requestId, registrationId: host.registrationId, cancelSeq: run.cancelSeq ?? 0};
      httpUrl(intent.startUrl);
      run.creationId = id;
      await tx.put('runs', run, run.runId);
      await tx.put(COMMAND_JOURNAL, intent, key(id));
      return {intent, run, duplicate: false};
    });
    if (prepared.duplicate && prepared.intent.state !== 'prepared') return creationResponse(prepared.intent, prepared.run);
    await requireGrant(api, httpUrl(prepared.intent.startUrl).origin);
    const intent = await transaction('readwrite', async tx => {
      const value = await tx.get(COMMAND_JOURNAL, key(prepared.intent.creationId));
      const run = await tx.get('runs', value.runId);
      await currentHost(tx, run, host);
      await requireLive(tx, run, incarnation, value.ownerEpoch);
      invariant(value.state === 'prepared' && value.submissionCount === 0, TARGET_CODE);
      value.state = 'dispatched'; value.submissionCount = 1; value.dispatchAt = now();
      await tx.put(COMMAND_JOURNAL, value, key(value.creationId));
      return value;
    });
    // Only this invocation receives the dispatch authorization. Reconciliation never replays it.
    let targetWindowId;
    const removedListener=windowId=>{if(windowId===targetWindowId)void freeze(intent.creationId,'window-removed');};
    try {
      targetWindowId=await resolveHostWindowId({api,host,selection:prepared.run.selection,pageTaskSource:prepared.run.pageTaskSource});
      if(targetWindowId!==undefined)api.windows?.onRemoved?.addListener(removedListener);
      const tab = await api.tabs.create({url: intent.bootstrapUrl, active: false,
        ...(targetWindowId!==undefined?{windowId:targetWindowId}:{})});
      invariant(Number.isSafeInteger(tab?.id), TARGET_CODE);
      if(targetWindowId!==undefined){
        invariant(tab.windowId===targetWindowId,'E_WINDOW_UNAVAILABLE','Created tab opened in an unexpected window');
        await validateNormalWindow(api,targetWindowId);
      }
      await transaction('readwrite', async tx => {
        const value = await tx.get(COMMAND_JOURNAL, key(intent.creationId));
        invariant(!value.callbackTabId || value.callbackTabId === tab.id, TARGET_CODE);
        if (value.knownTabId !== null) invariant(value.knownTabId === tab.id, TARGET_CODE);
        value.callbackTabId = tab.id;
        if (!value.candidateTabIds.includes(tab.id)) value.candidateTabIds.push(tab.id);
        await tx.put(COMMAND_JOURNAL, value, key(value.creationId));
      });
    } catch (error) { await freeze(intent.creationId, `create:${error.code || error.message}`); }
    finally { api.windows?.onRemoved?.removeListener(removedListener); }
    return transaction('readonly', async tx => creationResponse(await tx.get(COMMAND_JOURNAL, key(intent.creationId)), await tx.get('runs', intent.runId)));
  }

  async function reconcileTargetCreation(request, sender) {
    validate('ReconcileTargetCreationRequest', request);
    const host = await assertHost(sender);
    const incarnation = await sessionIncarnation(session);
    const intent = await transaction('readonly', async tx => {
      const value = await tx.get(COMMAND_JOURNAL, key(request.creationId));
      invariant(value, TARGET_CODE); await currentHost(tx, await tx.get('runs', value.runId), host); return value;
    });
    // Exact URL discovery supplies candidates, never document authority.
    let candidates = [];
    if (intent.browserSessionIncarnation === incarnation) {
      try { candidates = (await api.tabs.query({})).filter(tab => tab.url === intent.bootstrapUrl).map(tab => tab.id); }
      catch { /* A failed observation is not evidence of absence. */ }
    }
    await transaction('readwrite', async tx => {
      const value = await tx.get(COMMAND_JOURNAL, key(intent.creationId));
      value.candidateTabIds = [...new Set([...value.candidateTabIds, ...candidates])];
      await tx.put(COMMAND_JOURNAL, value, key(value.creationId));
    });
    if (intent.state === 'dispatched' || (intent.navigationState === 'dispatched' && !intent.knownAgentDocumentId)) await freeze(intent.creationId, 'dispatch-gap');
    return transaction('readonly', async tx => creationResponse(await tx.get(COMMAND_JOURNAL, key(intent.creationId)), await tx.get('runs', intent.runId)));
  }

  async function bootstrapReady(message, sender) {
    message = message.payload || message;
    const document = authenticatedDocument(api, sender);
    invariant(typeof message.creationId === 'string', TARGET_CODE);
    const incarnation = await sessionIncarnation(session);
    const observed = await transaction('readonly', tx => tx.get(COMMAND_JOURNAL, key(message.creationId)));
    if (observed && observed.browserSessionIncarnation !== incarnation) {
      const exact = (await api.tabs.query({})).filter(tab => tab.url === observed.bootstrapUrl);
      invariant(exact.length === 1 && exact[0].id === document.tabId, TARGET_CODE, 'Restored bootstrap nonce must be unique');
    }
    const registered = await transaction('readwrite', async tx => {
      const intent = await tx.get(COMMAND_JOURNAL, key(message.creationId));
      invariant(intent && sender.url === intent.bootstrapUrl && intent.submissionCount === 1, TARGET_CODE);
      invariant(intent.knownTabId === null || intent.knownTabId === document.tabId || intent.browserSessionIncarnation !== incarnation, TARGET_CODE);
      if (intent.browserSessionIncarnation === incarnation && intent.knownDocumentId !== null) invariant(intent.knownDocumentId === document.documentId, TARGET_CODE);
      const run = await tx.get('runs', intent.runId);
      invariant(run, TARGET_CODE);
      const rebound = intent.browserSessionIncarnation !== incarnation;
      if (rebound) {
        // A restored exact nonce grants retirement ownership only, never business execution.
        intent.reboundSession = incarnation;
        intent.reboundTabId = document.tabId;
        intent.reboundDocumentId = document.documentId;
      } else {
        if (intent.callbackTabId !== undefined) invariant(intent.callbackTabId === document.tabId, TARGET_CODE);
        intent.knownTabId = document.tabId; intent.knownDocumentId = document.documentId;
        if (intent.state !== 'retired') intent.state = 'known';
      }
      if (run.retirementId) intent.retirementId = run.retirementId;
      await tx.put(COMMAND_JOURNAL, intent, key(intent.creationId));
      return {intent, run, rebound};
    });
    if (message.phase !== 'navigate') return {ok: true, known: true, navigate: false, retirementOnly: registered.rebound || !!registered.run.retirementId};
    invariant(!registered.rebound, TARGET_CODE, 'Restored nonce only authorizes retirement');
    await requireGrant(api, httpUrl(registered.intent.startUrl).origin);
    return transaction('readwrite', async tx => {
      const intent = await tx.get(COMMAND_JOURNAL, key(message.creationId));
      const run = await tx.get('runs', intent.runId);
      await requireLive(tx, run, incarnation, intent.ownerEpoch);
      const host = await tx.get(COMMAND_JOURNAL, `host:${run.registrationId}`); hostMatches(run, host);
      invariant(intent.knownTabId === document.tabId && intent.knownDocumentId === document.documentId, TARGET_CODE);
      if (intent.navigationSubmissionCount !== 0) return {ok: true, navigate: false, state: intent.navigationState};
      invariant(intent.navigationState === 'not-admitted' && intent.state === 'known', TARGET_CODE);
      intent.navigationState = 'dispatched'; intent.navigationSubmissionCount = 1; intent.navigationDispatchAt = now();
      await tx.put(COMMAND_JOURNAL, intent, key(intent.creationId));
      return {ok: true, navigate: true, creationId: intent.creationId, startUrl: intent.startUrl};
    });
  }

  async function agentReady(message, sender) {
    const document = authenticatedDocument(api, sender);
    const url = httpUrl(sender.url);
    const incarnation = await sessionIncarnation(session);
    const candidate = await transaction('readonly', async tx => {
      const values = await tx.all(COMMAND_JOURNAL);
      const matches = values.filter(value => value.tag === 'target-create' && value.knownTabId === document.tabId && value.browserSessionIncarnation === incarnation && value.state !== 'retired');
      invariant(matches.length === 1, TARGET_CODE, 'Exact owned creation is required');
      return matches[0];
    });
    await requireGrant(api, url.origin);
    return transaction('readwrite', async tx => {
      const intent = await tx.get(COMMAND_JOURNAL, key(candidate.creationId));
      const run = await tx.get('runs', intent.runId);
      await requireLive(tx, run, incarnation, intent.ownerEpoch);
      invariant(url.origin === httpUrl(intent.startUrl).origin, TARGET_CODE);
      invariant(intent.navigationSubmissionCount === 1, TARGET_CODE);
      const old = run.target;
      if (old?.documentId === document.documentId) return {ok: true, target: old, identity: run.identity};
      if (old) {
        const commands = await tx.all(COMMAND_JOURNAL);
        invariant(commands.some(c => c.identity?.runId === run.runId && ['next-link', 'next-button'].includes(c.kind) &&
          ['dispatched', 'effect_unknown'].includes(c.state) && sameIdentity(c.identity, run.identity, {ignoreRevision: true})), TARGET_CODE, 'Unadmitted document change');
      } else invariant(url.href === httpUrl(intent.startUrl).href, TARGET_CODE, 'Initial document must match start URL');
      const target = {targetSessionId: old?.targetSessionId || newId(), ...document, allowedOrigin: url.origin,
        targetVersion: (old?.targetVersion || 0) + 1, browserSessionIncarnation: incarnation, creationId: intent.creationId};
      validate('Target', target);
      run.target = target; run.runRevision++; run.state = 'running';
      run.identity = {runId: run.runId, hostInstanceId: run.hostInstanceId, hostDocumentId: run.hostDocumentId,
        ownerEpoch: run.ownerEpoch, runRevision: run.runRevision, templateHash: run.templateHash, target};
      validate('Identity', run.identity);
      intent.navigationState = 'confirmed'; intent.knownAgentDocumentId = document.documentId;
      await tx.put('runs', run, run.runId); await tx.put(COMMAND_JOURNAL, intent, key(intent.creationId));
      return {ok: true, target, identity: run.identity};
    });
  }

  async function bindTarget(request, sender) {
    const host = await assertHost(sender, request.registrationId);
    const incarnation = await sessionIncarnation(session);
    const binding = await transaction('readonly', async tx => {
      const run = await tx.get('runs', request.runId);
      await currentHost(tx, run, host); await requireLive(tx, run, incarnation);
      invariant(request.expectedRunRevision === undefined || request.expectedRunRevision === run.runRevision, 'E_OWNER');
      const intent = await tx.get(COMMAND_JOURNAL, key(run.creationId));
      invariant(intent?.knownTabId !== null && intent?.navigationSubmissionCount === 1, TARGET_CODE);
      return {run, intent};
    });
    await requireGrant(api, httpUrl(binding.intent.startUrl).origin);
    if (!binding.run.target) await api.scripting.executeScript({target: {tabId: binding.intent.knownTabId, frameIds: [0]}, world: 'ISOLATED', files: ['agents/page-agent.js']});
    return transaction('readonly', async tx => {
      const run = await tx.get('runs', request.runId); await currentHost(tx, run, host);
      invariant(run.target && run.browserSessionIncarnation === incarnation, TARGET_CODE, 'Await authenticated agent handshake');
      return {target: run.target, identity: run.identity, runRevision: run.runRevision};
    });
  }

  async function validateAgentSender(identity, sender) {
    validate('Identity', identity);
    const document = authenticatedDocument(api, sender);
    const incarnation = await sessionIncarnation(session);
    const url = httpUrl(sender.url);
    invariant(identity.target.browserSessionIncarnation === incarnation && identity.target.tabId === document.tabId &&
      identity.target.documentId === document.documentId && identity.target.frameId === document.frameId && identity.target.allowedOrigin === url.origin, TARGET_CODE);
    return transaction('readonly', async tx => {
      const run = await tx.get('runs', identity.runId);
      invariant(run && !run.retirementId && run.ownerEpoch === identity.ownerEpoch && sameIdentity(run.identity, identity, {ignoreRevision: true}), TARGET_CODE);
      const host = await tx.get(COMMAND_JOURNAL, `host:${run.registrationId}`); hostMatches(run, host);
      return run;
    });
  }

  async function retireTarget({retirementId}, sender) {
    const host = await assertHost(sender);
    return retireOwnedTarget(retirementId, host);
  }
  async function retireOwnedTarget(retirementId, host) {
    const incarnation = await sessionIncarnation(session);
    const retirementKey = `retirement:${retirementId}`;
    const prepared = await transaction('readwrite', async tx => {
      const old = await tx.get(COMMAND_JOURNAL, retirementKey);
      if (old?.releaseResult) { if (host) invariant(old.registrationId === host.registrationId, 'E_OWNER'); return {old}; }
      const runs = await tx.all('runs');
      const run = runs.find(r => r.runId && r.retirementId === retirementId);
      invariant(run && !run.tombstoned, TARGET_CODE);
      if (host) await currentHost(tx, run, host);
      else invariant(old?.tag === 'retirement' && old.runId === run.runId && old.registrationId === run.registrationId &&
        old.fencedEpoch === run.fencedEpoch && run.cancelSeq > 0,
        'E_OWNER', 'Internal reconciliation requires an already committed retirement fence');
      const slot = await tx.get('runs', '@slot');
      invariant(slot?.currentRunId === run.runId && slot.retirementId === retirementId && slot.fencedEpoch === run.fencedEpoch && slot.releaseCount === 0, 'E_OWNER');
      const intent = await tx.get(COMMAND_JOURNAL, key(run.creationId));
      invariant(intent, TARGET_CODE, 'Missing creation intent is not never-created evidence');
      const evidence = old || {tag: 'retirement', retirementId, runId: run.runId, fencedEpoch: run.fencedEpoch,
        registrationId: run.registrationId, creationId: intent.creationId, releaseCount: 0, fencedAt: now()};
      intent.retirementId = retirementId;
      await tx.put(COMMAND_JOURNAL, intent, key(intent.creationId));
      await tx.put(COMMAND_JOURNAL, evidence, retirementKey);
      return {run, intent, evidence};
    });
    if (prepared.old) return prepared.old.releaseResult;
    const {run, intent} = prepared;
    const neverCreated = intent.submissionCount === 0 && intent.dispatchAt === null && ['prepared', 'cancelled'].includes(intent.state);
    const rebound = intent.reboundSession === incarnation;
    const sameSession = intent.browserSessionIncarnation === incarnation;
    const tabId = rebound ? intent.reboundTabId : intent.knownTabId ?? intent.callbackTabId;
    let absence = neverCreated ? 'cancelled-before-create-dispatch' : null;
    if (!neverCreated && (!sameSession && !rebound || !Number.isSafeInteger(tabId))) return {retirementId, state: 'pending', reason: !sameSession && !rebound ? 'cross-session-unverified' : 'creation-unknown'};
    if (!absence) {
      // The registration is fenced before this exact, same-session remove. A remove error alone proves nothing.
      await transaction('readonly', async tx => {
        const current = await tx.get('runs', run.runId);
        const value = await tx.get(COMMAND_JOURNAL, key(intent.creationId));
        invariant(current.retirementId === retirementId && current.fencedEpoch === run.fencedEpoch &&
          (value.browserSessionIncarnation === incarnation || value.reboundSession === incarnation), TARGET_CODE);
      });
      try { await api.tabs.remove(tabId); } catch { /* Verify absence separately. */ }
      try { await api.tabs.get(tabId); return {retirementId, state: 'pending', reason: 'tab-still-present'}; }
      catch (error) {
        invariant(/No tab with id|Invalid tab ID|tab not found/i.test(error?.message || ''), TARGET_CODE, 'Query failure is not absence');
        absence = rebound ? 'unique-bootstrap-current-session-removed' : 'tabs.get-not-found';
      }
    }
    return transaction('readwrite', async tx => {
      const evidence = await tx.get(COMMAND_JOURNAL, retirementKey);
      if (evidence.releaseResult) return evidence.releaseResult;
      const current = await tx.get('runs', run.runId);
      const slot = await tx.get('runs', '@slot');
      invariant(current.retirementId === retirementId && current.fencedEpoch === evidence.fencedEpoch &&
        slot?.currentRunId === run.runId && slot.fencedEpoch === evidence.fencedEpoch && slot.retirementId === retirementId && slot.releaseCount === 0, 'E_OWNER');
      evidence.targetAbsenceAt = now(); evidence.targetAbsenceEvidence = absence; evidence.releaseCount = 1;
      evidence.slotReleasedAt = now(); evidence.releaseId = newId();
      evidence.releaseResult = {retirementId, state: 'released', releaseId: evidence.releaseId, releaseCount: 1};
      current.retirementState = 'released';
      if (current.state === 'retiring') current.state = current.finalState || 'abandoned_unknown';
      current.runRevision++; if (current.identity) current.identity.runRevision = current.runRevision;
      const value = await tx.get(COMMAND_JOURNAL, key(intent.creationId)); value.state = 'retired';
      await tx.put(COMMAND_JOURNAL, value, key(intent.creationId));
      await tx.put(COMMAND_JOURNAL, evidence, retirementKey);
      await tx.put('runs', current, current.runId);
      await tx.put('runs', {...slot, currentRunId: null, state: 'available', releaseCount: 1}, '@slot');
      return evidence.releaseResult;
    });
  }
  async function reconcileRetirements() {
    const pending = await transaction('readonly', async tx => (await tx.all(COMMAND_JOURNAL))
      .filter(row => row.tag === 'retirement' && !row.releaseResult));
    const results = [];
    for (const row of pending) {
      try { results.push(await retireOwnedTarget(row.retirementId, null)); }
      catch (error) { results.push({retirementId:row.retirementId, state:'pending', reason:error.code || TARGET_CODE}); }
    }
    return results;
  }

  async function invalidateTab(tabId) {
    return transaction('readwrite', async tx => {
      for (const run of await tx.all('runs')) {
        if (run.target?.tabId !== tabId || !liveStates.has(run.state)) continue;
        run.state = 'paused_unknown'; run.runRevision++;
        if (run.identity) run.identity.runRevision = run.runRevision;
        await tx.put('runs', run, run.runId);
      }
    });
  }

  return Object.freeze({createTarget, reconcileTargetCreation, bootstrapReady, agentReady, bindTarget, retireTarget,
    reconcileRetirements, validateAgentSender, invalidateTab});
}
