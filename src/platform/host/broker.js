import {createStorage} from '../storage/index.js';
import {createSessionTyped} from '../storage/session.js';
import {createDownloadService} from '../downloads/index.js';
import {createRunAuthority} from './authority.js';
import {requireCloudConsoleSender,requireCloudSidePanelSender,requireCloudRunnerSender} from './cloud-observer.js';
import {CLOUD_RUNNER_DOCUMENT_PATH} from '../../tool-document-url.js';
import {createSdkBroker} from './sdk-broker.js';
import {createPageScriptPreview} from '../../scripting/user-scripts/preview.js';
import {createDependencyManager} from '../../scripting/user-scripts/dependency-manager.js';
import {createInstalledPagePrograms} from '../../scripting/user-scripts/installed-programs.js';
import {createTabsService} from '../chrome/tabs.js';
import {SDK_FILES} from '../../framework/sdk/registry.js';
import {PROTOCOL, FoundationError, invariant, newId, canonical} from '../protocol.js';
import {httpUrl, isToolSender, resolveToolSender} from '../../environment.js';
import {bytesToBase64} from '../page-port/codec.js';
import {BUDGETS} from '../protocol.js';
import {INCLUDE_DORMANT_TEMPLATE_RUNTIME} from '../template-runtime-contract.js';

const templateOperations = new Set(['claimRun','snapshotRun','prepareCommand','dispatchCommand','stopRun','abandonUnknown','finishRun',
  'createTarget','reconcileTargetCreation','bindTarget','retireTarget','ackPageFrame','ackSourceFrame','openSourceContext',
  'startSourceSelection','cancelSourceSelection','releaseSourceContext','previewSource','saveTemplate','listTemplates',
  'getTemplateRevision','renameTemplate','beginPage','stagePageBatch','sealPage','readRecords','openReaderPin','releaseReaderPin',
  'prepareExport','prepareAttempts','retryExport','abandonExport','getEntitlementSnapshot','entitlementStatus','installEntitlement','revokeEntitlement','deleteRun']);

// Explicit code-owned route names; payload fields can never select a method.
// Preserve late method lookup and its receiver, as in the original wrappers.
export function createMethodRoutes(service, names, guards={}) {
  return Object.fromEntries(names.map(name => [name, (payload, sender) => guards[name]
    ?guards[name](payload,sender,()=>service[name](payload,sender)):service[name](payload, sender)]));
}

export function createSdkRequestHandler({sdk,authority}) {
  return async (payload,sender) => {
    try { return await sdk.request(payload,sender); }
    catch (error) {
      if (error?.code === 'E_EFFECT_UNKNOWN') {
        try {
          // Only the existing authority interprets persisted SDK identities.
          // This lookup never admits a request or repeats its effect.
          const reference = await authority.lookupSdkInvocation(payload,sender);
          if (reference) error.invocation = reference.invocation;
        } catch { /* Preserve the original failure if reference lookup is unavailable. */ }
      }
      throw error;
    }
  };
}

// Shared by the formal tool route and its deterministic component regressions.
export function createSdkInstaller({authority,api}) {
  return async (p,s) => {
    const grant = await authority.grantSdk(p,s);
    const driver = createTabsService({api,authorize:() => authority.authorizeSdkInjection(p,s,grant.grantIncarnation)});
    const target = {tabId:p.tabId,documentIds:[p.documentId]};
    try {
      await driver.injectFixed({target,file:SDK_FILES.relay,world:'ISOLATED'});
      await driver.injectFixed({target,file:SDK_FILES.main,world:'MAIN'});
      return {...grant,installed:true,files:[SDK_FILES.relay,SDK_FILES.main]};
    } catch (error) {
      // A newer approval may have replaced this grant while native injection
      // was pending. Retire only the failed installation's incarnation.
      await authority.revokeSdkGrants({tabId:p.tabId,frameId:p.frameId,documentId:p.documentId,
        grantIncarnation:grant.grantIncarnation,reason:'installation-failed'});
      throw error;
    }
  };
}

async function disconnectPersistedHost({api, authority, consumer, downloads}, registrationId, documentId) {
  const contexts = await api.runtime.getContexts({documentIds:[documentId]});
  const documentGone = contexts.length === 0;
  await authority.loseHost(registrationId,{documentGone});
  if (documentGone) {
    await consumer?.invalidateHost(registrationId);
    await consumer?.reconcileRetirements();
    await downloads?.reconcileHostResources();
  }
  return documentGone;
}

async function observePersistedHost({api}, documentId) {
  try { return (await api.runtime.getContexts({documentIds:[documentId]})).length ? 'live' : 'missing'; }
  catch { return 'unknown'; }
}

async function recoverPersistedHosts({api, storage, session, authority, consumer}) {
  if (typeof api.runtime.getContexts !== 'function') return [];
  const hosts = await storage.transaction(['commandJournal'], 'readonly', async tx => (await tx.all('commandJournal'))
    .filter(row => row?.tag === 'host' && row.active && row.browserSessionIncarnation === session));
  const results = [];
  for (const host of hosts) {
    const state = await observePersistedHost({api}, host.hostDocumentId);
    if (state === 'missing') {
      try {
        const gone = await disconnectPersistedHost({api, authority, consumer}, host.registrationId, host.hostDocumentId);
        results.push({registrationId:host.registrationId,state:gone ? 'retired' : 'live'});
      } catch { results.push({registrationId:host.registrationId,state:'unknown'}); }
    } else results.push({registrationId:host.registrationId,state});
  }
  return results;
}

export async function recoverHostTab({api, storage, session, authority, consumer, downloads}, tabId) {
  if (!Number.isSafeInteger(tabId) || typeof api.runtime.getContexts !== 'function') return [];
  const hosts = await storage.transaction(['commandJournal'], 'readonly', async tx => (await tx.all('commandJournal'))
    .filter(row => row?.tag === 'host' && row.active && row.hostTabId === tabId && row.browserSessionIncarnation === session));
  const results = [];
  for (const host of hosts) {
    const state = await observePersistedHost({api}, host.hostDocumentId);
    if (state === 'live') {
      results.push({registrationId:host.registrationId,state:'live'});
      continue;
    }
    if (state === 'unknown') {
      results.push({registrationId:host.registrationId,state:'unknown'});
      continue;
    }
    const documentGone = await disconnectPersistedHost({api, authority, consumer, downloads}, host.registrationId, host.hostDocumentId);
    results.push({registrationId:host.registrationId,state:documentGone ? 'retired' : 'live'});
  }
  return results;
}

export async function createFoundationBroker({api = chrome, ports = new Map(), clock = {now:()=>Date.now()}, indexedDB = globalThis.indexedDB,
  templateConsumer,downloadEventsAttached=false,onToolUninstalled,withControllerAdmission,verifyOffscreenAdmissionFence,
  readMediaAsset,withTaskRunRecovery,projectPageTaskResult,forceCloseStalledDocument,cloudRunnerReconcile,readAutoSettingsEpoch} = {}) {
  // The fixed SW package must never opt back into the legacy Template consumer
  // after its storage methods were eliminated at build time.
  if (!INCLUDE_DORMANT_TEMPLATE_RUNTIME && templateConsumer !== undefined)
    throw new FoundationError('E_MODULE_NOT_INSTALLED', 'Template consumer is not packaged in Background');
  let {browserSessionIncarnation:session} = await api.storage.session.get('browserSessionIncarnation');
  if (!session) { session = newId(); await api.storage.session.set({browserSessionIncarnation:session}); }
  const storage = await createStorage({clock,indexedDB,sessionTyped:createSessionTyped({api})});
  invariant(templateConsumer === undefined || typeof templateConsumer?.attach === 'function' &&
    typeof templateConsumer.createEntitlement === 'function' && typeof templateConsumer.validatePlan === 'function',
  'E_SCHEMA','An explicit trusted consumer descriptor is required');
  const unavailable = () => {throw new FoundationError('E_MODULE_NOT_INSTALLED','The template consumer has not been registered');};
  const entitlement = templateConsumer?.createEntitlement({storage,clock});
  const validatePlan = templateConsumer?.validatePlan ?? unavailable;
  const emitToHost = async (registrationId,event) => {
    const host = await storage.transaction(['commandJournal'], 'readonly', tx => tx.get('commandJournal',`host:${registrationId}`));
    if (!host?.active || host.browserSessionIncarnation !== session) return;
    const port = ports.get(host.hostDocumentId);
    if (!port || port.registrationId !== registrationId) return;
    try { port.postMessage({protocol:PROTOCOL,registrationId,event}); } catch { /* The durable facts remain queryable. */ }
  };
  let installedPages;
  const pageTaskSource={authorize:source=>installedPages.assertPageTaskSource(source),
    inTransaction:(transaction,source)=>installedPages.assertPageTaskSourceInTransaction(transaction,source)};
  const authority = createRunAuthority({storage,api,session,entitlement,validatePlan,clock,emitToHost,readMediaAsset,withTaskRunRecovery,
    pageTaskSource,projectPageTaskResult,forceCloseStalledDocument,cloudRunnerReconcile,readAutoSettingsEpoch});
  const downloads = createDownloadService({storage,api,clock,assertHost:authority.assertHost});
  const sdk = createSdkBroker({authority,storage,api,clock});
  const pageDependencies = createDependencyManager({api,storage,assertHost:authority.assertHost,clock});
  const pageScriptPreview = createPageScriptPreview({api,storage,assertHost:authority.assertHost,dependencies:pageDependencies,admission:authority.pagePreviewAdmission});
  installedPages=createInstalledPagePrograms({api,storage,assertHost:authority.assertHost,
    dependencies:pageDependencies,preview:pageScriptPreview,admission:authority.pagePreviewAdmission,session,clock,
    onPageTask:(message,source)=>authority.handlePageTaskRequest(message,source)});
  const requestSdk = createSdkRequestHandler({sdk,authority});
  await authority.recover();
  if(!downloadEventsAttached)downloads.attach();
  await downloads.reconcilePending();
  const background = operation => Promise.resolve(operation).catch(error => console.error(`[foundation ${error.code || 'E_EFFECT_UNKNOWN'}] ${error.message}`));
  const consumer=templateConsumer?.attach({storage,api,session,authority,downloads,entitlement,emitToHost,background});
  await recoverPersistedHosts({api, storage, session, authority, consumer});
  await consumer?.reconcileRetirements();
  await installedPages.recoverExecutions();
  await installedPages.synchronizeAppPages();
  await installedPages.reconcile();
  await authority.schedules.reconcile();
  const authenticate = (request,sender) => authority.assertHost(sender, request.registrationId);
  const routes = {
    ...createMethodRoutes(authority,['listPageTaskRequests','readPageTaskRequest','repreparePageTaskRequest']),
    ...createMethodRoutes(authority,['fenceControllerAdmission']),
    ...createMethodRoutes(authority,['cloudStatus','cloudPair','cloudApprove','cloudRevokeResults','cloudCancelRequest','cloudStop','cloudUnpair','cloudClients','cloudClientGrant','cloudClientRevoke','cloudProgramInbox','cloudProgramFetch','cloudProgramReceived','cloudNext','cloudResolve','commitControllerScript','getControllerScript','listControllerScripts','listDelegatedTasks','readTaskDelegationScope','grantTaskDelegationScope','revokeTaskDelegationScope','prepareDelegatedStep','inspectDelegatedStep','cancelDelegatedStep','prepareTaskRun','inspectTaskRun','cancelTaskRun','listTaskRunPreparations','startControllerRun','controllerOperation','stopControllerRun','finishControllerRun','snapshotControllerRun','retireControllerTarget','tombstoneControllerScript','garbageCollectControllerScript','importTaskPackage','listTaskCatalog','getTaskCandidate','verifyTaskCandidate','makeTaskAvailable','installTask','setInstalledTaskEnabled','uninstallTask','resolveInstalledTask','saveSchedule','changeSchedule','listSchedules','listScheduleHistory','listDueSchedules','setScheduleFireState','grantSdk','inspectSdkGrant','revokeSdkGrant','registerHost']),
    ...createMethodRoutes(pageDependencies,['importPageCandidate','getPageCandidate']),
    ...createMethodRoutes(installedPages,['prepareAppPage','importAppPage','verifyAppPage','checkAppPage','synchronizeAppPages','requestAppPage','importPageInstallPackage','prepareScrollSitePackage','readScrollSiteConfig','pickScrollSiteElement','observeScrollSitePage','saveScrollSiteRule','saveScrollNavigationSettings','listPagePrograms','checkInstalledPage','verifyPageCandidate','makePageAvailable','installPageProgram','runInstalledPageProgram','sendQueueOperation','setInstalledPageEnabled','uninstallPageProgram']),
    ...createMethodRoutes(downloads,['prepareArtifact','prepareAttempt','retirePreparedArtifact','dispatchDownload','reconcileDownload','recordResourceRelease']),
    ...(INCLUDE_DORMANT_TEMPLATE_RUNTIME ? createMethodRoutes(downloads,['prepareAttempts']) : {}),
    previewPageScript:(p,s)=>pageScriptPreview.preview(p,s),
    retirePagePreview:(p,s)=>pageScriptPreview.retire(p,s),
    queryPagePreview:(p,s)=>pageScriptPreview.query(p,s),
    inspectPageDependencies:(p,s)=>pageDependencies.inspect(p,s),
    preparePageDependencies:(p,s)=>pageDependencies.prepare(p,s),
    readPageDependencyReview:(p,s)=>pageDependencies.readReview(p,s),
    approvePageDependencies:(p,s)=>pageDependencies.approve(p,s),
    prepareControllerClassicDependencies:(p,s)=>pageDependencies.prepareControllerClassic(p,s),
    inspectPageComponentDependencies:(p,s)=>pageDependencies.inspectComponentDependencies(p,s),
    preparePageComponentDependencies:(p,s)=>pageDependencies.prepareComponentDependencies(p,s),
    approvePageComponentDependencies:(p,s)=>pageDependencies.approveComponentDependencies(p,s),
    loadPageComponentDependencies:(p,s)=>pageDependencies.loadComponentDependencies(p,s),
    loadPageESMForCompilation:(p,s)=>pageDependencies.loadForCompilation(p,s),
    installSdk:createSdkInstaller({authority,api}),
    registerHost:async(p,s)=>{
      await recoverPersistedHosts({api,storage,session,authority,consumer});
      return authority.registerHost(p,s);
    },
    async readArtifact(p,s) {
      const {artifact,bytes} = await downloads.readArtifact(p,s);
      const blocks = [];
      for (let offset = 0; offset < bytes.length; offset += BUDGETS.maxRawFrameBytes)
        blocks.push(bytesToBase64(bytes.slice(offset,offset + BUDGETS.maxRawFrameBytes)));
      if (!blocks.length) blocks.push(bytesToBase64(new Uint8Array()));
      return {artifact,blocks};
    },
    async getGestureTicket() {
      const {foundationGestureTicketId} = await api.storage.session.get('foundationGestureTicketId');
      return {gestureTicketId:foundationGestureTicketId ?? null};
    },
    ...consumer?.routes
  };
  async function handle(message,sender) {
    invariant(message?.protocol === PROTOCOL,'E_VERSION','Unknown foundation protocol');
    // Tagged values preserve undefined across Chrome's JSON hop. Validate these
    // envelopes before legacy canonical JSON, whose domain intentionally excludes it.
    if (message.type === 'SDK_HELLO') return sdk.hello(message.payload,sender);
    if (message.type === 'SDK_REQUEST') return requestSdk(message.payload,sender);
    canonical(message.payload ?? {}, {maxDepth:['startControllerRun','controllerOperation','finishControllerRun'].includes(message.type) ? 48 : 12});
    if (message.type === 'BOOTSTRAP_READY') return consumer ? consumer.bootstrapReady(message.payload,sender) : unavailable();
    if (message.type === 'TARGET_READY') return consumer ? consumer.agentReady(message.payload,sender) : unavailable();
    if (['AGENT_READY','PAGE_DATA','PAGE_END','PAGE_EFFECT','PAGE_ERROR','SOURCE_RESULT','SOURCE_PREVIEW_DATA','SOURCE_PREVIEW_END','SOURCE_ERROR'].includes(message.type)) return consumer ? consumer.handleAgentMessage(message,sender) : unavailable();
    if(message.type==='cloudObserve'){
      // Observer is never registered as a Host. Its only capability is this
      // redacted, fixed-namespace readonly projection.
      await requireCloudConsoleSender(api,sender);
      invariant(authority.cloud,'E_CAPABILITY','Cloud service is not installed');
      return authority.cloud.cloudObserve(message.payload ?? {});
    }
    if(message.type==='cleanupUninstalledToolSchedules'){
      const receipt=await authority.schedules.cleanupUninstalledToolSchedules(message.payload??{},sender);
      // Fixed SW cleanup runs only after the existing Installer identity,
      // absent-tool and durable uninstall-journal checks have succeeded.
      await onToolUninstalled?.(receipt);
      return receipt;
    }
    sender = await resolveToolSender(api, sender);
    invariant(isToolSender(api,sender),'E_OWNER','Only actual packaged tool documents may invoke foundation services');
    const runnerSender=sender.url===api.runtime.getURL(CLOUD_RUNNER_DOCUMENT_PATH);
    if(runnerSender)
      await requireCloudRunnerSender(api,sender);
    if(['cloudStatus','cloudPair','cloudApprove','cloudRevokeResults','cloudCancelRequest','cloudStop','cloudUnpair','cloudClients','cloudClientGrant','cloudClientRevoke','cloudProgramInbox','cloudProgramFetch','cloudProgramReceived','cloudNext','cloudResolve'].includes(message.type)&&!runnerSender)
      await requireCloudSidePanelSender(api,sender);
    if(runnerSender&&!['registerHost','cloudStatus','cloudNext','cloudResolve','listDueSchedules','startControllerRun','controllerOperation','stopControllerRun','finishControllerRun','snapshotControllerRun','retireControllerTarget','fenceControllerAdmission'].includes(message.type))
      throw new FoundationError('E_OWNER','Cloud runner only owns original Controller execution');
    if(runnerSender&&message.type==='listDueSchedules')invariant(message.payload?.profile==='app-service','E_OWNER','Offscreen only claims installed app services');
    if (!consumer && templateOperations.has(message.type)) unavailable();
    const route = Object.hasOwn(routes, message.type) ? routes[message.type] : undefined;
    invariant(route,'E_CAPABILITY','Unknown or unavailable foundation operation');
    if (message.type !== 'registerHost') await authenticate(message,sender);
    const p = message.payload ?? {};
    if(runnerSender&&message.type==='fenceControllerAdmission'){
      invariant(typeof verifyOffscreenAdmissionFence==='function','E_OWNER','Task admission recovery is unavailable');
      await verifyOffscreenAdmissionFence(p,sender);
    }
    if (p.identity) {
      // This is the legacy Template Identity. Modern Controller/SDK/Task/Page
      // methods retain their own authority checks; never silently ignore a
      // supplied legacy identity when its consumer is not packaged.
      if(!INCLUDE_DORMANT_TEMPLATE_RUNTIME)unavailable();
      else await storage.transaction(['runs','commandJournal'], 'readonly',tx=>authority.admitIdentity(tx,p.identity,sender,
        {ignoreRevision:['ackPageFrame'].includes(message.type),allowSettled:['ackPageFrame'].includes(message.type)}));
    }
    if(message.type==='startControllerRun'&&withControllerAdmission)
      return withControllerAdmission(p,sender,assertAdmission=>authority.startControllerRun(p,sender,assertAdmission));
    return route(p,sender);
  }
  async function issueGestureTicket(tab) {
    invariant(tab && !tab.incognito && Number.isInteger(tab.id),'E_PERMISSION','Action source tab unavailable');
    const source = httpUrl(tab.url);
    const gestureTicketId = newId();
    await storage.transaction(['commandJournal'],'readwrite',tx=>tx.put('commandJournal',{tag:'gesture-ticket',gestureTicketId,
      sourceTabId:tab.id,sourceUrl:source.href,origin:source.origin,gestureAt:new Date(clock.now()).toISOString(),
      browserSessionIncarnation:session,consumed:false},`gesture:${gestureTicketId}`));
    await api.storage.session.set({foundationGestureTicketId:gestureTicketId});
    return gestureTicketId;
  }
  async function disconnectHost(registrationId,documentId) {
      await disconnectPersistedHost({api, authority, consumer, downloads}, registrationId, documentId);
  }
  const recoverHostTabForBroker = tabId => recoverHostTab({api, storage, session, authority, consumer, downloads}, tabId);
  return {handle,issueGestureTicket,disconnectHost,recoverHostTab:recoverHostTabForBroker,
    handleInstalledPageBoot:(message,sender)=>message?.action==='page-frame'&&Object.hasOwn(message,'previewId')
      ?pageScriptPreview.handlePreviewFrame(message,sender):installedPages.handleBoot(message,sender),
    hintInstalledPagePreparation:installedPages.hintPreparation,
    invalidateInstalledPageHistoryRoute:installedPages.invalidateHistoryRoute,
    authorizeFixedQueue:installedPages.authorizeFixedQueue,
    synchronizeAppPages:installedPages.synchronizeAppPages,
    reconcileInstalledPages:installedPages.reconcile,
    revokeInstalledPagePermissions:installedPages.revokePermissions,
    async cleanupPagePreviewWorlds(details){
      installedPages.invalidatePreparation(details);
      await pageScriptPreview.cleanupWorlds(details);
      await installedPages.observeManagedCleanup(details);
    },authority,storage,pagePort:consumer?.pagePort,targets:consumer?.targets,downloads,entitlement,session,emitToHost,sdk};
}
