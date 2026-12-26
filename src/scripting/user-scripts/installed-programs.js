import {APP_PAGE_ACTION,verifyAppPageTool,readAppPageParent,appPageStorage} from './app-page-contract.js';
import {DEEPSEEK_HOME_MATCH,FIXED_QUEUE_PROTOCOL,FIXED_QUEUE_PROGRAM_ID,fixedSendQueueOrigin,usesFixedSendQueue} from './fixed-send-queue.js';
import {readPageRecords} from './page-records.js';
import {appPageDispatchSource} from './app-page-runtime.js';
import {PAGE_TASK_ACTION,readPageTaskDelegations} from './page-task-contract.js';
import {sidebarToolPackageHash} from '../../ui/sidebar-tools/package.js';
import {readNativeUserScripts,userScriptsSwitchOff} from './native-access.js';
import {validatePageInstallPackage} from './page-install-package.js';
import {parseUserScriptDependencies} from './dependency-metadata.js';
import {readExtensionAboutFields} from '../../extension-about-metadata.js';
import {canonical,digest,digestUtf8,invariant,FoundationError} from '../../platform/protocol.js';
import {BUILTIN_ABI,BUILTIN_RUNTIME_CATALOG} from '../../libs/runtime-contract.js';
import {preparePageProgramRegistration} from './page-program-package.js';
import {httpUrl} from '../../environment.js';
import {PAGE_WORLD_CSP,pageWantsJquery,pageSelectedPackagedLibraries,pageOptionalLibraryId} from './execution-source.js';
import {loadPackagedPageFramework} from '../../libs/page-frameworks/loader.js';
import {PAGE_FRAMEWORK_RUNTIMES} from '../../libs/page-frameworks/contract.js';
import {JQUERY_371,loadPackagedJquery} from './packaged-dependencies.js';
import {loadBuiltinPageSource,loadPackagedOptionalPageLibraries} from '../../libs/loader.js';
import {builtinIdentity,assertBuiltinIdentity,assertPageBuiltinIdentity} from '../../libs/identity.js';
import {pageInstallScope,pageInstallScopeDelta,pageHostPermissionOrigins,assertPageInstallAuthorization,pageInstallAffectedByRemoval} from './page-install-authorization.js';
import {buildScrollSiteUpgradePackage,scrollSiteRevision} from './scroll-site-upgrade.js';
import {SCROLL_CONFIG_PROGRAM_ID,SCROLL_CONFIG_MIN_REVISION,SCROLL_CONFIG_EMPTY,normalizeScrollConfig,scrollSiteInstallMatches,scrollProgramUrlMatches,scrollPathMatches} from './scroll-config-contract.js';
import {pageProgramUrlMatches,pageProgramMatchesSpecificSite} from './page-program-rules.js';
import {PAGE_FRAME_ACTION} from './page-frame-runtime.js';
import {SEND_QUEUE_PIN,admitsPinnedQueuePage} from '../../platform/host/send-queue-admission.js';
import {MAX_INSTALLED_PARENT_INVOCATIONS,assertInstalledPageDispatch} from '../../platform/host/preview-admission.js';
// Reuse exact literals within the fixed privileged bundle budget.
const PAGE_STORE="frameworkKV",
  PAGE_INSTALL_TAG="page-installed-v1",
  PAGE_UNINSTALL_TAG="page-uninstalled-v1",
  PAGE_CLEANUP_TAG="page-cleanup-v1",
  INSTALL_KEY_KIND="installed",
  PAGE_WRITE="readwrite",
  PAGE_PERMISSION_ERROR="E_PERMISSION",
  PAGE_UNKNOWN_ERROR="E_EFFECT_UNKNOWN",
  PAGE_REVISION_ERROR="E_REVISION";
const MAX_EXECUTION_RECEIPTS=4096;


export const PAGE_BOOT_PROTOCOL='opendesk.page-installed.boot.v1';
export const PAGE_BOOT_WORLD='opendesk-page-installed-bootstrap-v1';
// Only the development fence proves this message was never dispatched. Keep
// the original bootstrap identity; every retry still passes the full Authority.
async function sendPageBootstrap(message){
  try{
    for(let attempt=0;attempt<7;attempt++){
      const result=await chrome.runtime.sendMessage(message);
      if(result?.ok===true)return;
      if(result?.ok!==false||result.error?.code!=='E_DEV_RELOADING'||attempt===6){
        console.error('[OpenDesk Page bootstrap]',result?.error?.code||'E_PAGE_BOOT_RESPONSE');return;
      }
      await new Promise(resolve=>setTimeout(resolve,Math.min(200*2**attempt,2000)));
    }
  }catch(error){console.error('[OpenDesk Page bootstrap]',error);}
}
const PREFIX='opendesk-page-boot-';
const ACCESS_CHANGED='访问受限，请检查安装并恢复访问';
const NATIVE_CONFLICT={code:'E_PAGE_REGISTRATION_CONFLICT',
  message:'Chrome 已存在同一 ID 的网页脚本注册，无法核实其安装来源'};
const SEND_QUEUE_PROGRAM_ID=SEND_QUEUE_PIN.pageProgramId;
const key=(kind,ns,...identity)=>'page-'+kind+':'+canonical([ns,...identity]);
const fields=(value,allowed,required=allowed)=>invariant(value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(value,k)),
  'E_SCHEMA','页面安装请求字段不完整或包含未知字段');
const identityFields=['builtinIdentity','candidateId','namespace','manifestHash','runtimeKind','entryFormat','programId','revision',
  'sourceHash','dependencyLockId','dependencyManifestDigest','approvedPageRules'];
const equal=(a,b)=>canonical(a)===canonical(b);
// Observation is a data-only boundary, including non-enumerable/symbol keys
// and accessors that Object.keys alone would silently overlook.
function scrollObservationFields(value,keys){
  invariant(value&&typeof value==='object'&&!Array.isArray(value)&&
    [Object.prototype,null].includes(Object.getPrototypeOf(value))&&
    Reflect.ownKeys(value).length===keys.length&&keys.every(key=>{
      const descriptor=Object.getOwnPropertyDescriptor(value,key);
      return descriptor?.enumerable&&Object.hasOwn(descriptor,'value');
    }),'E_CONFIG_SCHEMA','网页观察包含无效字段');
}
function boundedScrollObservation(value){
  const state=value&&typeof value==='object'?Object.getOwnPropertyDescriptor(value,'state')?.value:undefined;
  if(state==='busy'||state==='closed'){
    scrollObservationFields(value,['state']);
    throw new FoundationError('E_CONFIG_DOM','网页编辑器正在点选或已关闭');
  }
  scrollObservationFields(value,state==='unavailable'?['state','reason']:['state','candidates']);
  if(value.state==='unavailable'){
    invariant(['NO_STRUCTURE','BUSY','DISPOSED'].includes(value.reason),
      'E_CONFIG_SCHEMA','网页观察状态无效');
    return {state:'unavailable',reason:value.reason};
  }
  invariant(value.state==='observed'&&Array.isArray(value.candidates)&&
    Object.getPrototypeOf(value.candidates)===Array.prototype&&
    value.candidates.length>0&&value.candidates.length<=8&&
    Reflect.ownKeys(value.candidates).length===value.candidates.length+1,
    'E_CONFIG_SCHEMA','网页观察候选数量无效');
  const seen=new Set(),candidates=[];
  for(let index=0;index<value.candidates.length;index++){
    const descriptor=Object.getOwnPropertyDescriptor(value.candidates,String(index));
    invariant(descriptor?.enumerable&&Object.hasOwn(descriptor,'value'),
      'E_CONFIG_SCHEMA','网页观察候选无效');
    const candidate=descriptor.value;
    scrollObservationFields(candidate,['id','mainSelector','scrollSelector','messageSelector','anchorSelector','metrics']);
    invariant(typeof candidate.id==='string'&&/^candidate-[1-8]$/.test(candidate.id)&&
      !seen.has(candidate.id)&&candidate.anchorSelector==='',
      'E_CONFIG_SCHEMA','网页观察候选身份无效');
    seen.add(candidate.id);
    for(const key of ['mainSelector','scrollSelector','messageSelector'])
      invariant(typeof candidate[key]==='string'&&candidate[key].trim().length>0&&
        candidate[key].length<=256&&!/[\u0000-\u001f\u007f{};]/.test(candidate[key]),
        'E_CONFIG_SCHEMA','网页观察 CSS 选择器无效');
    scrollObservationFields(candidate.metrics,['messageCount','scrollable']);
    invariant(Number.isSafeInteger(candidate.metrics.messageCount)&&
      candidate.metrics.messageCount>=1&&candidate.metrics.messageCount<=2000&&
      typeof candidate.metrics.scrollable==='boolean',
      'E_CONFIG_SCHEMA','网页观察指标无效');
    candidates.push({id:candidate.id,mainSelector:candidate.mainSelector,
      scrollSelector:candidate.scrollSelector,messageSelector:candidate.messageSelector,anchorSelector:'',
      metrics:{messageCount:candidate.metrics.messageCount,scrollable:candidate.metrics.scrollable}});
  }
  return {state:'observed',candidates};
}
function installedURLMatches(row,href){
  return row.programId===SCROLL_CONFIG_PROGRAM_ID?scrollProgramUrlMatches(row.pageRules,href):
    pageProgramUrlMatches(row.pageRules,href);
}
// Prove the entire segment prefix, including query URLs and descendants.
// Unsupported glob shapes are deliberately not treated as authorization proof.
function scrollConfigScopeCovered(rules,site){
  let required;try{required=scrollSiteInstallMatches(site.origin,site.pathScope);}catch{return false;}
  const path=pattern=>/^(https?|\*):\/\/([^/]+)(\/.*)$/.exec(pattern);
  const onOrigin=pattern=>{
    const m=path(pattern);
    return m&&pageProgramUrlMatches({...rules,matches:[m[1]+'://'+m[2]+'/*'],excludeMatches:[]},site.origin+'/');
  };
  const prefix=value=>value.split('*')[0];
  return required.every(target=>{
    const wanted=path(target)[3];
    return rules.matches.some(pattern=>{
      const m=path(pattern);
      if(!m||m[1]==='*'||m[2].includes('*')||!onOrigin(pattern)||
        new URL(m[1]+'://'+m[2]).origin!==site.origin)return false;
      const allowed=m[3];
      return allowed===wanted||allowed.endsWith('*')&&allowed.indexOf('*')===allowed.length-1&&
        prefix(wanted).startsWith(prefix(allowed));
    })&&!rules.excludeMatches.some(pattern=>{
      if(!onOrigin(pattern))return false;
      const excluded=prefix(path(pattern)[3]),wantedPrefix=prefix(wanted);
      return excluded.startsWith(wantedPrefix)||wantedPrefix.startsWith(excluded);
    });
  });
}
function identity(candidate){
  const m=candidate.manifest;
  return {builtinIdentity:candidate.builtinIdentity,candidateId:candidate.candidateId,namespace:candidate.namespace,manifestHash:candidate.manifestHash,
    runtimeKind:m.runtimeKind,entryFormat:m.entryFormat,programId:m.programId,revision:m.revision,
    sourceHash:m.sourceHash,dependencyLockId:m.dependencyLockId,dependencyManifestDigest:m.dependencyManifestDigest,
    approvedPageRules:m.pageRules};
}
async function verifiedEnvironment(candidate,receipt){
  // Cross-version verification receipts gate on the breaking ABI contract and
  // retain valid 64-hex catalog/bundle audit digests; current package byte
  // integrity is enforced independently by loader.js + compileLockedPageSource.
  invariant(receipt?.builtinAbi===BUILTIN_ABI &&
    /^[a-f0-9]{64}$/.test(receipt.builtinCatalogSha256) &&
    /^[a-f0-9]{64}$/.test(receipt.builtinBundleSha256),
    'E_PAGE_ENVIRONMENT','内置库已更新，请保存新版本并重新验证');
  assertPageBuiltinIdentity(candidate.builtinIdentity,builtinIdentity(receipt));
  // Older versions treated this opt-in as a comment. Their immutable receipt
  // cannot approve a newly loaded library, even when user source is unchanged.
  invariant(!pageWantsJquery(candidate.sourceUtf8)||receipt.packagedJquerySha256===JQUERY_371.sha256,
    'E_PAGE_ENVIRONMENT','库环境已变化，请重新验证安装');
  const selected=pageSelectedPackagedLibraries(candidate.sourceUtf8);
  const ids=selected.map(pageOptionalLibraryId).filter(Boolean),recorded=receipt.packagedOptionals;
  if(ids.length){
    if(recorded!==undefined)
      invariant(Array.isArray(recorded)&&recorded.length===ids.length&&recorded.every((r,i)=>
        r?.id===ids[i]&&/^[a-f0-9]{64}$/.test(r.sha256)),'E_PAGE_ENVIRONMENT');
    else invariant(ids.length===1&&receipt.packagedOptionalId===ids[0]&&
      /^[a-f0-9]{64}$/.test(receipt.packagedOptionalSha256),'E_PAGE_ENVIRONMENT',
      '旧单库回执不能授权新增组合');
  }else invariant(recorded===undefined&&receipt.packagedOptionalId===undefined,'E_PAGE_ENVIRONMENT');
  const frameworkId=selected.find(id=>id==='react'||id==='vue');
  if(frameworkId)invariant(receipt.packagedFrameworkId===frameworkId&&
    receipt.packagedFrameworkSha256===PAGE_FRAMEWORK_RUNTIMES[frameworkId].sha256,'E_PAGE_ENVIRONMENT');
}
function sourceAbout(candidate){
  const {headerComplete,diagnostics,directives}=parseUserScriptDependencies(candidate.sourceUtf8,
    {importSourceUrl:candidate.manifest.sourceProfile?.importSourceUrl});
  if(!headerComplete||diagnostics.some(row=>row.severity==='error'))return {version:null};
  const single=(...names)=>{
    const rows=directives.filter(row=>names.includes(row.name));
    return rows.length===1?rows[0].value:undefined;
  };
  const version=single('version');
  return {version:version&&version.length<=128?version:null,about:readExtensionAboutFields({
    author:single('author'),homepage:single('homepage','homepageurl','website'),supportUrl:single('supporturl')})};
}
const publicInstall=row=>row?{...(row.appOwner?{appOwner:structuredClone(row.appOwner),
  runtimeKind:usesFixedSendQueue(row.appOwner.toolId,row)?'fixed-content':'user-script'}:{}),programId:row.programId,revision:row.revision,manifestHash:row.manifestHash,
  title:row.title??row.programId,
  ...(row.version?{version:row.version}:{}),
  ...row.about,
  sourceHash:row.sourceHash,pageRules:row.pageRules,enabled:row.enabled,nativeId:row.nativeId,nativeState:row.nativeState,
  authorization:row.authorization?structuredClone(row.authorization):null,
  ...(row.managedCleanup?{managedCleanup:structuredClone(row.managedCleanup)}:{}),
  // This is persisted installation readiness, not a receipt of page execution.
  ready:row.enabled===true&&['registered','fixed'].includes(row.nativeState)&&
    row.authorization?.status==='active'&&!row.error,
  error:row.error,lastExecution:row.lastExecution?publicExecution(row.lastExecution):null}:null;
function publicExecution(row){const {installationToken,...receipt}=row;return receipt;}
function appExecutionRetired(execution){
  const lifecycle=execution.managedUI?.lifecycle;
  return lifecycle?.state==='retired'&&(lifecycle.receipt?.ok===true||lifecycle.contextGone===true);
}

// One installed-program consumer of the existing DB, Host authority, compiler,
// USER_SCRIPT evaluator and shared execution slot. The registered code below
// contains no user source. A less-trusted message can only request its exact
// persisted installation; it cannot call any Host/SDK/Controller operation.
export function createInstalledPagePrograms({api,storage,assertHost,dependencies,preview,admission,session,clock={now:()=>Date.now()},loadBuiltin=loadBuiltinPageSource,onPageTask}){
  const namespace='tool:'+api.runtime.id;
  const taskAuthorityInstance=crypto.randomUUID();
  let mutations=Promise.resolve();
  const executions=[],runningJobs=new Set();
  let lastSchedulerReleaseAt;
  const documentKey=sender=>canonical([session,namespace,sender?.tab?.id,sender?.documentId]);
  const startupOrder=job=>job.siteOrder?.dependencyEpoch===removals.length?job.siteOrder:undefined;
  function drainExecutions(releasedDocument){
    if([...runningJobs].some(job=>job.exclusive))return;
    while(executions.length&&runningJobs.size<MAX_INSTALLED_PARENT_INVOCATIONS){
      const barrier=executions.findIndex(job=>job.exclusive);
      const eligible=(job,index)=>job.prepared&&job.ownerKey!==undefined&&(barrier<0||index<=barrier)&&
        !executions.slice(0,index).some(earlier=>earlier.ownerKey===undefined||earlier.ownerKey===job.ownerKey)&&
        ![...runningJobs].some(running=>running.ownerKey===job.ownerKey);
      let index=executions.findIndex(eligible);
      if(index<0)return;
      // Rotate a freed lease to another waiting document before repeating the
      // same page's backlog. Per-owner order and the manual barrier remain.
      if(releasedDocument&&executions[index].documentKey===releasedDocument){
        const other=executions.findIndex((job,index)=>eligible(job,index)&&!job.exclusive&&job.documentKey!==releasedDocument);
        if(other>=0)index=other;
      }
      const first=executions[index],order=startupOrder(first);
      if(order?.priority===2&&!first.yieldedToSpecificSite){
        for(let next=index+1;next<executions.length;next++){
          const candidate=executions[next];
          if(candidate.exclusive)break;
          if(candidate.documentKey!==first.documentKey||!eligible(candidate,next))continue;
          const nextOrder=startupOrder(candidate);
          if(nextOrder?.url!==order.url)break;
          if(nextOrder.priority===1){
            // The oldest general startup yields once, even under a stream of site work.
            first.yieldedToSpecificSite=true;
            index=next;
            break;
          }
        }
      }
      const job=executions[index];
      // A waiting manual Run is a FIFO barrier, including later resources.
      if(job.exclusive&&(runningJobs.size||index>0))return;
      executions.splice(index,1);runningJobs.add(job);
      if(job.startupTimeline)Object.assign(job.startupTimeline,{
        schedulerLeaseAcquiredAtMs:performance.now(),
        ...(startupOrder(job)?{schedulerSitePriority:job.siteOrder.priority}:{}),
        ...(lastSchedulerReleaseAt===undefined?{}:{schedulerLastReleaseAtMs:lastSchedulerReleaseAt})});
      releasedDocument=undefined;
      Promise.resolve().then(()=>{
        if(job.startupTimeline)job.startupTimeline.schedulerWorkStartedAtMs=performance.now();
        return job.work(job);
      }).then(job.resolve,job.reject).finally(async()=>{
        try{
          do{
            await Promise.allSettled([...job.dependents]);
            await admission.waitInstalledReservation({...job.target,executionKey:job.executionKey,receiptNonce:job.receiptNonce});
          }while(job.dependents.size);
        }finally{lastSchedulerReleaseAt=performance.now();runningJobs.delete(job);drainExecutions(job.documentKey);}
      }).catch(()=>{});
      if(job.exclusive)return;
    }
  }
  function scheduleDocument(sender,work,{exclusive=false,owner,executionKey,receiptNonce,
    parentReceiptNonce,resourceRequestId,preparation,startupTimeline,automatic=false}={}){
    invariant(executions.length<256,'E_QUOTA','页面启动等待队列已满');
    const queuedDocument=documentKey(sender),pendingOwner=owner&&typeof owner.then==='function';
    // A malformed synchronous owner must never leave an uninitialised FIFO barrier.
    const ownerKey=pendingOwner?undefined:canonical([owner,queuedDocument]);
    return new Promise((resolve,reject)=>{
      const job={documentKey:queuedDocument,ownerKey,executionKey,receiptNonce,parentReceiptNonce,resourceRequestId,
        target:{tabId:sender?.tab?.id,documentId:sender?.documentId},
        work,resolve,reject,exclusive,automatic,startupURL:sender?.url,prepared:!preparation,dependents:new Set(),startupTimeline};
      executions.push(job);
      if(startupTimeline)startupTimeline.schedulerQueuedAtMs=performance.now();
      // Waiting for immutable preparation consumes only the preparation pool,
      // never a parent execution lease. Failures still run through work's
      // original ordered suspension path; same-owner and manual order remain.
      if(preparation){
        const prepared=result=>{
          if(job.automatic&&!job.startupRouteChanged&&result?.siteOrder)job.siteOrder=result.siteOrder;
          job.prepared=true;
          // Numeric diagnostics only; never an admission or scheduling input.
          if(startupTimeline){
            const earlier=executions.slice(0,executions.indexOf(job));
            Object.assign(startupTimeline,{schedulerReadyAtMs:performance.now(),schedulerReadyActiveLeases:runningJobs.size,
              schedulerReadyExclusiveActive:Number([...runningJobs].some(r=>r.exclusive)),
              schedulerReadyEarlierExclusive:Number(earlier.some(r=>r.exclusive)),
              schedulerReadyOwnerActive:Number([...runningJobs].some(r=>r.ownerKey===job.ownerKey)),
              schedulerReadyEarlierOwnerBlocked:Number(earlier.some(r=>r.ownerKey===undefined||r.ownerKey===job.ownerKey))});
          }
          drainExecutions();
        };
        Promise.resolve(preparation).then(prepared,()=>prepared());
      }
      const ready=owner=>{job.ownerKey=canonical([owner,job.documentKey]);drainExecutions();};
      // Reserve arrival order before a late resource reads its parent identity.
      // This is scheduling only; executeFrameBoot still performs full authority checks.
      if(pendingOwner)Promise.resolve(owner).then(ready).catch(error=>{
        const index=executions.indexOf(job);
        if(index>=0)executions.splice(index,1);
        reject(error);drainExecutions();
      });
      else drainExecutions();
    });
  }

  let preparing=0;
  const preparationWaiters=[];
  // Pure successful compiler facts only; no code, asset bytes or authority.
  const registrationFacts=new Map();
  // Only immutable reads/validation use this pool. World/Authority admission,
  // native execution uses bounded exact-document leases in the original slot.
  const prepare=(work,speculative=false)=>new Promise((resolve,reject)=>{
    // Speculation may use a free permit, never the real-bootstrap wait queue.
    if(speculative&&preparing>=4){resolve(undefined);return;}
    const start=()=>{
      preparing++;
      Promise.resolve().then(work).then(resolve,reject).finally(()=>{
        preparing--;preparationWaiters.shift()?.();
      });
    };
    if(preparing<4)start();else preparationWaiters.push(start);
  });
  // Single automatic invocation handoffs, not a source cache. Keep bounded
  // document tombstones until navigation so a late commit cannot prepare twice.
  const preparationDocuments=new Map();
  const preparationDocumentKey=(tabId,documentId)=>canonical([session,namespace,tabId,documentId]);
  function discardPreparation(state){
    state.version++;state.expired=true;state.cancel();state.hints.clear();clearTimeout(state.timer);
  }
  function discardOtherPreparationDocuments(details){
    for(const [id,state] of preparationDocuments)if(state.tabId===details.tabId&&
      (details.removed||state.documentId!==details.documentId)){
      discardPreparation(state);preparationDocuments.delete(id);
    }
  }
  // Fence overlapping readbacks without trusting delivery order as document
  // identity. Coalesce the paired cleanup/hint selector; retain no source bytes.
  const preparationSelectors=new Map();
  let preparationReadbacks=0;
  function invalidateStartupRoute({tabId,documentId,url,removed}){
    for(const job of executions){
      if(job.automatic&&job.target.tabId===tabId&&
        (removed||job.target.documentId!==documentId||(job.siteOrder?.url??job.startupURL)!==url)){
        job.startupRouteChanged=true;
        job.siteOrder=undefined;
      }
    }
  }
  function invalidateHistoryRoute(details){
    invalidateStartupRoute(details);
    const {tabId,documentId,url}=details;
    if(!Number.isSafeInteger(tabId)||typeof documentId!=='string'||typeof url!=='string')return;
    const state=preparationDocuments.get(preparationDocumentKey(tabId,documentId));
    if(state&&state.url!==url)discardPreparation(state);
    const selector=preparationSelectors.get(tabId);
    if(selector?.documentId===documentId&&selector.url!==url)preparationSelectors.delete(tabId);
  }
  function invalidatePreparation(details){
    invalidateStartupRoute(details);
    if(details.removed){
      preparationSelectors.delete(details.tabId);
      discardOtherPreparationDocuments(details); // Closure is synchronously proven.
      return Promise.resolve();
    }
    if(!Number.isSafeInteger(details.tabId)||typeof details.documentId!=='string')return Promise.resolve();
    const previous=preparationSelectors.get(details.tabId);
    if(previous?.pending&&previous.documentId===details.documentId&&previous.url===details.url)return previous.promise;
    if(!previous&&preparationSelectors.size>=64)return Promise.resolve();
    const selector={documentId:details.documentId,url:details.url,pending:false};
    preparationSelectors.set(details.tabId,selector); // Fence older reads even when at capacity.
    if(preparationReadbacks>=64)return Promise.resolve();
    preparationReadbacks++;selector.pending=true;
    selector.promise=Promise.resolve().then(()=>Promise.all([
      api.tabs.get(details.tabId),api.webNavigation.getAllFrames({tabId:details.tabId})
    ])).then(([tab,frames])=>{
        const frame=frames?.find(value=>value.frameId===0&&value.documentId===details.documentId);
        if(preparationSelectors.get(details.tabId)!==selector||tab?.id!==details.tabId||tab.pendingUrl||
          !frame||frame.errorOccurred||frame.documentLifecycle&&frame.documentLifecycle!=='active'||
          tab.url!==frame.url||details.url!==undefined&&details.url!==frame.url)return;
        httpUrl(frame.url);
        discardOtherPreparationDocuments(details); // Only after fresh identity + sequence proof.
        return {tab,frame,selector};
      }).catch(()=>undefined).finally(()=>{preparationReadbacks--;selector.pending=false;});
    return selector.promise;
  }
  function preparationDocument(tabId,documentId,url){
    const id=preparationDocumentKey(tabId,documentId);
    if(!preparationDocuments.has(id)&&preparationDocuments.size<64){
      const state={tabId,documentId,url,hints:new Map(),seen:new Set(),version:0,expired:false};
      state.cancelled=new Promise(resolve=>{state.cancel=()=>resolve(undefined);});
      state.timer=setTimeout(()=>discardPreparation(state),5000);
      state.timer.unref?.();preparationDocuments.set(id,state);
    }
    return preparationDocuments.get(id);
  }
  const preparationIdentity=row=>canonical([row.nativeId,row.token,row.programId,row.revision,row.manifestHash,
    row.sourceHash,row.authorization.installationId,row.authorization.generation,row.pageRules,row.builtinIdentity]);
  async function hintPreparation(details){
    if(details.frameId!==0||!Number.isSafeInteger(details.tabId)||typeof details.documentId!=='string')return;
    const selected=await invalidatePreparation(details);
    const selectedCurrent=()=>selected&&preparationSelectors.get(details.tabId)===selected.selector;
    if(!selectedCurrent()||selected.tab.active!==true||selected.tab.incognito!==false)return;
    const rows=await read(tx=>readPageRecords(tx,'installed'));
    // Reuse the navigation read. A matching approval may be registered, but
    // the browser still owns injection timing for this document.
    const activation=selectedCurrent()?reconcileDeferredPagesForURL(details.url,rows).catch(()=>{}):null;
    const state=preparationDocument(details.tabId,details.documentId,details.url);
    if(!state||state.expired||state.url!==details.url)return activation;
    const version=state.version,live=()=>!state.expired&&state.version===version&&
      preparationDocuments.get(preparationDocumentKey(details.tabId,details.documentId))===state;
    try{
      await Promise.all(rows.filter(row=>row.namespace===namespace&&active(row)&&row.nativeState==='registered'&&
        !row.error&&installedURLMatches(row,details.url)).map(row=>{
        if(!live()||!selectedCurrent()||state.seen.has(row.nativeId)||state.seen.size>=32)return;
        state.seen.add(row.nativeId);
        const epoch=permissionEpoch(row,details.url),dependencyEpoch=removals.length,identity=preparationIdentity(row);
        const valid=()=>live()&&permissionEpoch(row,details.url)===epoch&&removals.length===dependencyEpoch;
        const queuedAt=performance.now();
        const promise=Promise.race([prepare(async()=>{
          if(!valid())return;
          const startedAt=performance.now();
          await requireSiteGrant(row,details.url);
          if(await read(tx=>tx.get(PAGE_STORE,key('execution',namespace,row.manifestHash,details.documentId))))return;
          const desired=await descriptor(row),descriptorAt=performance.now();
          if(!valid())return;
          const preparation=await preview.prepareInstalled(desired),compiledAt=performance.now();
          const current=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId)));
          if(!valid()||!current||!active(current)||current.nativeState!=='registered'||current.error||
            preparationIdentity(current)!==identity)return;
          return {row,epoch,dependencyEpoch,desired,preparation,url:details.url,timings:{
            preflightDescriptorMs:descriptorAt-startedAt,preflightCompilationMs:compiledAt-descriptorAt},
            preflightQueueMs:startedAt-queuedAt,preflightMs:performance.now()-startedAt,readyAt:performance.now()};
        },true).catch(()=>undefined),state.cancelled]);
        state.hints.set(row.nativeId,{promise,valid,identity,token:row.token});
        return promise.then(()=>{});
      }));
    }catch{} // Speculation never suspends a grant or changes the real boot path.
    await activation;
  }
  function claimPreparation(message,sender){
    const selector=preparationSelectors.get(sender.tab.id);
    if(selector&&(selector.documentId!==sender.documentId||selector.url!==sender.url))
      preparationSelectors.delete(sender.tab.id); // A newer real bootstrap fences older selector readbacks.
    const state=preparationDocument(sender.tab.id,sender.documentId,sender.url);
    if(!state)return;
    const hint=state.hints.get(message.nativeId);
    if(!state.seen.has(message.nativeId)){
      if(state.seen.size<32)state.seen.add(message.nativeId);else discardPreparation(state);
    }
    if(state.url===sender.url&&hint?.token===message.token){
      state.hints.delete(message.nativeId); // Atomic matching claim, before awaits.
      return hint;
    }
  }
  const removals=[];
  const pendingSiteRemovals=new Set();
  const switchUnverified=new Set();
  const usesDocumentGrant=row=>row.appOwner&&row.siteAccess==='per-document';
  // Chrome's settings can retain an explicit port in a site grant.
  const documentGrant=url=>httpUrl(url).origin+'/*';
  const documentAffected=(pattern,removed)=>pageInstallAffectedByRemoval({matches:[pattern]},removed);
  const permissionEpoch=(row,url)=>usesDocumentGrant(row)
    ? removals.filter(removed=>url?documentAffected(documentGrant(url),removed):removed.permissions?.includes('userScripts')).length
    : removals.filter(removed=>pageInstallAffectedByRemoval(row.pageRules,removed)).length;
  const active=row=>row?.tag===PAGE_INSTALL_TAG&&row.enabled&&assertPageInstallAuthorization(row).status==='active';
  const cleanupKey=row=>key('cleanup',namespace,row.programId,row.authorization.installationId,row.authorization.generation);
  const recordKey=row=>row.tag===PAGE_CLEANUP_TAG?cleanupKey(row):key(INSTALL_KEY_KIND,namespace,row.programId);
  const cleanupOnly=row=>[PAGE_UNINSTALL_TAG,PAGE_CLEANUP_TAG].includes(row?.tag);
  const ordered=work=>{const next=mutations.then(work,work);mutations=next.catch(()=>{});return next;};
  const read=work=>storage.transaction([PAGE_STORE],'readonly',work);
  async function scoped(sender,mode,work){
    const host=await assertHost(sender);
    invariant(host.namespace===namespace,'E_OWNER','安装属于其他扩展');
    return storage.transaction([PAGE_STORE,'commandJournal'],mode,async tx=>{
      const current=await tx.get('commandJournal','host:'+host.registrationId);
      invariant(current?.active&&!current.revoked&&['hostDocumentId','hostInstanceId','browserSessionIncarnation','hostUrl']
        .every(k=>current[k]===host[k]),'E_OWNER','安装操作的工具宿主已失效');
      return work(tx,host);
    });
  }
  async function nativeAPI(){
    await readNativeUserScripts(api);return api.userScripts;
  }
  async function deferrableNativeAPI(){
    try{return await nativeAPI();}
    catch(error){
      // Only a declared Chrome capability behind its opt-in is deferrable.
      // A partial API, missing manifest permission or unrelated native error is not.
      if(userScriptsSwitchOff(api,error))return null;
      throw error;
    }
  }
  async function assertNativeSlotFree(nativeId){
    try{
      const existing=await readNativeUserScripts(api,{ids:[nativeId]});
      invariant(!existing.length,NATIVE_CONFLICT.code,NATIVE_CONFLICT.message);
    }catch(error){if(!userScriptsSwitchOff(api,error))throw error;}
  }
  async function requireSiteGrant(row,url){
    // Package review pins the ceiling; native registration alone grants no site
    // access. Only callers with a verified Chrome document supply its URL.
    if(usesDocumentGrant(row)&&url===undefined)return;
    const origins=usesDocumentGrant(row)?[documentGrant(url)]:pageHostPermissionOrigins(row.pageRules.matches);
    if(await api.permissions.contains({origins})!==true)
      throw Object.assign(new FoundationError(PAGE_PERMISSION_ERROR,ACCESS_CHANGED),{pageAccessLost:!usesDocumentGrant(row)});
  }
  async function material(programId,revision){
    // Both reads are fresh and independent. Neither result is authority; wait
    // for both and compare their identities before returning any candidate.
    const [stored,loaded]=await Promise.allSettled([
      dependencies.readStoredPageCandidate(namespace,programId,revision),
      loadBuiltin({runtime:api.runtime})
    ]);
    // A failed sibling must not release the preparation permit while another
    // read is still pending. Preserve the original candidate-first error order.
    if(stored.status==='rejected')throw stored.reason;
    if(loaded.status==='rejected')throw loaded.reason;
    const material=stored.value,builtin=loaded.value;
    assertPageBuiltinIdentity(material.candidate.builtinIdentity,builtinIdentity(builtin));
    return material;
  }
  async function revalidateCompilation(candidate){
    if(!candidate.manifest.compilation)return;
    const current=await material(candidate.manifest.programId,candidate.manifest.revision);
    invariant(current.candidate.manifestHash===candidate.manifestHash,'E_REVISION','固定 import 候选身份已改变');
  }
  async function proofFor(candidate,{available=false}={}){
    const proof=await read(tx=>tx.get(PAGE_STORE,key('verification',namespace,candidate.manifest.programId,candidate.manifest.revision)));
    invariant(proof?.tag==='page-verification-v1'&&['Verified','Available'].includes(proof.status)&&
      identityFields.every(k=>equal(proof[k],identity(candidate)[k]))&&
      ((proof.receipt?.state==='preview-evaluated'&&typeof proof.receipt.documentId==='string')||
        (proof.receipt?.state==='package-validated'&&proof.receipt.manifestHash===candidate.manifestHash&&
          /^[a-f0-9]{64}$/.test(proof.receipt.packageHash)))&&proof.receipt.world==='USER_SCRIPT'&&
      proof.receipt.sourceHash===candidate.manifest.sourceHash&&
      proof.receiptHash===await digest(proof.receipt),'E_PAGE_VERIFICATION','缺少此 Page 程序的固定版本校验回执');
    await verifiedEnvironment(candidate,proof.receipt);
    invariant(!available||proof.status==='Available','E_NOT_AVAILABLE','请先将验证版本设为本机可安装');
    return proof;
  }
  async function registration(candidate,resolution,proof){
    const jqueryCode=pageWantsJquery(candidate.sourceUtf8)
      ? (await loadPackagedJquery({runtime:api.runtime})).code : undefined;
    const selected=pageSelectedPackagedLibraries(candidate.sourceUtf8);
    const ids=selected.map(pageOptionalLibraryId).filter(Boolean);
    const frameworkId=selected.find(id=>id==='react'||id==='vue');
    const frameworkSource=frameworkId?await loadPackagedPageFramework(frameworkId,{runtime:api.runtime}):undefined;
    const optionalSources=ids.length?await loadPackagedOptionalPageLibraries(ids,{runtime:api.runtime}):[];
    for(let i=0;proof&&i<optionalSources.length;i++){
      const asset=optionalSources[i],record=proof.receipt.packagedOptionals?.[i];
      invariant(record?record.id===asset.id&&/^[a-f0-9]{64}$/.test(record.sha256):
        optionalSources.length===1&&proof.receipt.packagedOptionalId===asset.id&&
          /^[a-f0-9]{64}$/.test(proof.receipt.packagedOptionalSha256),'E_PAGE_ENVIRONMENT');
    }
    // material() has freshly checked source/manifest and locked dependency
    // bytes. The loaders above freshly check each packaged asset, and proofFor
    // is never cached. Reuse only the unchanged compiler's successful rules.
    const factKey=proof?canonical({namespace:candidate.namespace,candidateId:candidate.candidateId,
      manifestHash:candidate.manifestHash,builtinIdentity:candidate.builtinIdentity,receiptHash:proof.receiptHash,
      resolution:{world:resolution.world,lockId:resolution.lockId,manifestDigest:resolution.manifestDigest,
        entries:resolution.entries.map(({order,url,world,sha256,byteLength})=>
          ({order,url,world,sha256,byteLength:byteLength??null}))},
      jquery:jqueryCode===undefined?null:JQUERY_371.sha256,
      framework:frameworkSource?{id:frameworkSource.id,version:frameworkSource.version,
        sha256:frameworkSource.sha256,bytes:PAGE_FRAMEWORK_RUNTIMES[frameworkId].bytes}:null,
      optional:optionalSources.map(({id,version,abi,catalogSha256,sha256,bytes})=>
        ({id,version,abi,catalogSha256,sha256,bytes}))}):null;
    const cached=factKey&&registrationFacts.get(factKey);
    if(cached)return {compiled:structuredClone(cached),optionalSources,frameworkSource,jqueryCode,cacheHit:1};
    const compiled=await preparePageProgramRegistration({candidate,sourceUtf8:candidate.sourceUtf8,
      dependencyResolution:resolution,jqueryCode,frameworkSource,optionalSources,authority:{assertAvailable:async()=>({...identity(candidate),status:'Available',...proof,installationEnabled:true})}});
    invariant(compiled.allFrames===false,'E_PAGE_FRAME_SCOPE','本轮正式安装只支持顶层文档；请添加 @noframes');
    invariant(['document_end','document_idle'].includes(compiled.runAt),'E_PAGE_RUN_AT',
      '正式安装仅支持 @run-at document-end 或 document-idle；document-start 尚未开放');
    if(factKey){
      registrationFacts.set(factKey,structuredClone({matches:compiled.matches,excludeMatches:compiled.excludeMatches,
        runAt:compiled.runAt,allFrames:compiled.allFrames,world:compiled.world}));
      if(registrationFacts.size>8)registrationFacts.delete(registrationFacts.keys().next().value);
    }
    return {compiled,optionalSources,frameworkSource,jqueryCode,cacheHit:0};
  }
  async function assertAppParent(row,{requireEnabled=row.enabled!==false}={}){
    if(!row.appOwner){invariant(!row.programId?.startsWith('app.'),'E_APP_PAGE_OWNER','Reserved companion identity');return;}
    const tool=await readAppPageParent(api,row.appOwner,{requireEnabled});
    invariant(tool.pageModule.programId===row.programId&&tool.pageModule.sourceHash===row.sourceHash&&
      tool.pageModule.revision===row.revision&&tool.pageModule.siteAccess===row.siteAccess&&
      equal(tool.pageModule.pageRules,row.pageRules),'E_APP_PAGE_OWNER','Companion source changed');
    return tool;
  }
  async function descriptor(row,{legacy=false}={}){
    const [parent,fixed]=await Promise.allSettled([
      assertAppParent(row),material(row.programId,row.revision)
    ]);
    if(parent.status==='rejected')throw parent.reason;
    if(fixed.status==='rejected')throw fixed.reason;
    return describeFrozenMaterial(row,fixed.value,{legacy});
  }
  async function describeFrozenMaterial(row,{candidate,resolution},{legacy=false}={}){
    const proof=await proofFor(candidate,{available:true});
    assertBuiltinIdentity(row.builtinIdentity,candidate.builtinIdentity);
    invariant(row.tag===PAGE_INSTALL_TAG&&row.namespace===namespace&&row.manifestHash===candidate.manifestHash&&
      row.sourceHash===candidate.manifest.sourceHash&&equal(row.pageRules,candidate.manifest.pageRules)&&/^[a-f0-9]{32}$/.test(row.token),
      'E_PAGE_INSTALLATION','安装记录不属于此固定版本');
    if(!legacy)assertPageInstallAuthorization(row);
    const {compiled,cacheHit}=await registration(candidate,resolution,proof);
    return {candidate,resolution,proofReceiptHash:proof.receiptHash,registrationCacheHit:cacheHit,
      marker:'__opendesk_page_boot_'+row.token,script:await nativeDescriptor(row,compiled)};
  }
  async function nativeDescriptor(row,rules){
    const nativeId=PREFIX+(await digest([namespace,row.programId])).slice(0,48);
    invariant(row.nativeId===nativeId,'E_PAGE_INSTALLATION','安装的原生注册身份已改变');
    const marker='__opendesk_page_boot_'+row.token;
    const message={protocol:PAGE_BOOT_PROTOCOL,nativeId,token:row.token};
    return {id:nativeId,matches:rules.matches,excludeMatches:rules.excludeMatches,
      runAt:rules.runAt,allFrames:false,world:'USER_SCRIPT',worldId:PAGE_BOOT_WORLD,
      js:[{code:'const '+marker+' = '+JSON.stringify(row.token)+';\n'+
        '('+sendPageBootstrap.toString()+')('+JSON.stringify(message)+');'}]};
  }
  async function importPageInstallPackage(request,sender,appOwner=null){
    fields(request,['package','expectedInstalledManifestHash','expectedGeneration']);
    request=structuredClone(request);
    await scoped(sender,'readonly',()=>{});
    const pkg=await validatePageInstallPackage(request.package,{companionToolId:appOwner?.toolId});
    invariant(!pkg.programId.startsWith('app.')||appOwner&&pkg.programId==='app.'+appOwner.toolId,'E_APP_PAGE_OWNER','Companions require parent installation');
    const stored=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,pkg.programId)));
    const previous=stored?.tag===PAGE_UNINSTALL_TAG?null:stored;
    invariant((previous?.manifestHash??null)===request.expectedInstalledManifestHash&&
      (previous?previous.authorization?.generation===request.expectedGeneration:request.expectedGeneration===null),
      PAGE_REVISION_ERROR,'安装授权在确认期间改变；请刷新后核对');
    const saved=await dependencies.importPageCandidate({programId:pkg.programId,revision:pkg.revision,
      sourceUtf8:pkg.sourceUtf8,entryFormat:pkg.entryFormat,importSourceUrl:null,lockId:null,pageRules:pkg.pageRules},sender);
    const {candidate,resolution}=await material(pkg.programId,pkg.revision);
    invariant(saved.manifestHash===candidate.manifestHash,
      PAGE_REVISION_ERROR,'固定安装身份已改变');
    const proofKey=key('verification',namespace,pkg.programId,pkg.revision);
    const existing=await read(tx=>tx.get(PAGE_STORE,proofKey));
    if(!existing){
      const builtin=await loadBuiltin({runtime:api.runtime});
      assertPageBuiltinIdentity(candidate.builtinIdentity,builtinIdentity(builtin));
      const {optionalSources,frameworkSource,jqueryCode}=await registration(candidate,resolution);
      const receipt={state:'package-validated',world:'USER_SCRIPT',sourceHash:pkg.sourceHash,
        manifestHash:candidate.manifestHash,packageHash:pkg.packageHash,packageVersion:pkg.version,
        builtinAbi:builtin.abi,builtinCatalogSha256:builtin.catalogSha256,builtinBundleSha256:builtin.sha256,
        ...(jqueryCode?{packagedJquerySha256:JQUERY_371.sha256}:{}),
        ...(frameworkSource?{packagedFrameworkId:frameworkSource.id,packagedFrameworkSha256:frameworkSource.sha256}:{}),
        ...(optionalSources.length?{packagedOptionals:optionalSources.map(({id,sha256})=>({id,sha256}))}:{})};
      await verifiedEnvironment(candidate,receipt);
      const proof={tag:'page-verification-v1',...identity(candidate),status:'Verified',
        receipt,receiptHash:await digest(receipt),verifiedAt:clock.now()};
      await scoped(sender,PAGE_WRITE,async tx=>{
        const old=await tx.get(PAGE_STORE,proofKey);
        if(old)invariant(identityFields.every(k=>equal(old[k],proof[k])),PAGE_REVISION_ERROR,'验证身份已改变');
        else await tx.put(PAGE_STORE,proof,proofKey);
      });
    }
    const proof=await proofFor(candidate);
    if(proof.status!=='Available')await makePageAvailable({programId:pkg.programId,revision:pkg.revision,manifestHash:candidate.manifestHash},sender);
    return installPageProgram({programId:pkg.programId,revision:pkg.revision,manifestHash:candidate.manifestHash,
      expectedInstalledManifestHash:request.expectedInstalledManifestHash,expectedGeneration:request.expectedGeneration,title:pkg.title},sender,appOwner,pkg);
  }
  async function verifyPageCandidate(request,sender){
    fields(request,['programId','revision','target']);
    await scoped(sender,'readonly',()=>{});
    const {candidate}=await material(request.programId,request.revision);
    const m=candidate.manifest;
    const existing=await read(tx=>tx.get(PAGE_STORE,key('verification',namespace,m.programId,m.revision)));
    if(existing){const proof=await proofFor(candidate);return {stage:proof.status,manifestHash:candidate.manifestHash,receipt:proof.receipt};}
    // The exact frozen source is executed again by an explicit user action.
    // A preview before generated @match metadata cannot verify this new hash.
    const dependencyEpoch=removals.length;
    const authorize=async()=>{
      await revalidateCompilation(candidate);
      invariant(!m.compilation||removals.length===dependencyEpoch,'E_DEPENDENCY_PERMISSION','依赖权限在验证期间已变化');
    };
    await authorize();
    const receipt=await preview.preview({sourceUtf8:candidate.sourceUtf8,entryFormat:m.entryFormat,
      importSourceUrl:m.sourceProfile.importSourceUrl,lockId:m.dependencyLockId,target:request.target},sender,authorize,{managedVerification:true});
    invariant(receipt.state==='preview-evaluated'&&receipt.sourceHash===m.sourceHash&&receipt.world==='USER_SCRIPT',
      'E_PAGE_VERIFICATION','Page 类型验证身份不一致');
    await verifiedEnvironment(candidate,receipt);
    await revalidateCompilation(candidate);
    invariant(!m.compilation||removals.length===dependencyEpoch,'E_DEPENDENCY_PERMISSION','依赖权限在验证期间已变化');
    const proof={tag:'page-verification-v1',...identity(candidate),status:'Verified',
      receipt,receiptHash:await digest(receipt),verifiedAt:clock.now()};
    return scoped(sender,PAGE_WRITE,async tx=>{
      const proofKey=key('verification',namespace,m.programId,m.revision),old=await tx.get(PAGE_STORE,proofKey);
      if(old){invariant(identityFields.every(k=>equal(old[k],proof[k])),PAGE_REVISION_ERROR,'验证身份已改变');return {stage:old.status,manifestHash:candidate.manifestHash};}
      await tx.put(PAGE_STORE,proof,proofKey);
      return {stage:'Verified',manifestHash:candidate.manifestHash,receipt};
    });
  }
  async function makePageAvailable(request,sender){
    fields(request,['programId','revision','manifestHash']);
    const {candidate}=await material(request.programId,request.revision),proof=await proofFor(candidate);
    invariant(candidate.manifestHash===request.manifestHash,PAGE_REVISION_ERROR,'冻结版本已改变');
    return scoped(sender,PAGE_WRITE,async tx=>{
      const proofKey=key('verification',namespace,request.programId,request.revision),current=await tx.get(PAGE_STORE,proofKey);
      invariant(current?.receiptHash===proof.receiptHash,PAGE_REVISION_ERROR,'验证版本已改变');
      await tx.put(PAGE_STORE,{...current,status:'Available'},proofKey);
      return {stage:'Available',manifestHash:candidate.manifestHash};
    });
  }
  async function installPageProgram(request,sender,appOwner=null,validatedPackage=null){
    for(const state of preparationDocuments.values())discardPreparation(state);
    invariant(!request?.programId?.startsWith('app.')||appOwner&&request.programId==='app.'+appOwner.toolId,'E_APP_PAGE_OWNER','Companions require parent installation');
    request=structuredClone(request);
    fields(request,['programId','revision','manifestHash','expectedInstalledManifestHash','expectedGeneration','title'],
      ['programId','revision','manifestHash','expectedInstalledManifestHash']);
    invariant(request.title===undefined||(typeof request.title==='string'&&request.title.trim().length>0&&request.title.length<=100),
      'E_SCHEMA','工具名称需要 1–100 个字符');
    return ordered(async()=>{
      const {candidate}=await material(request.programId,request.revision),{receipt}=await proofFor(candidate,{available:true});
      invariant(candidate.manifestHash===request.manifestHash,PAGE_REVISION_ERROR,'安装必须引用固定版本');
      const installKey=key(INSTALL_KEY_KIND,namespace,request.programId);
      const stored=await read(tx=>tx.get(PAGE_STORE,installKey));
      // A revoked installation is cleanup evidence, not an active grant or an
      // installation lock. Preserve its exact identity atomically below.
      if(stored?.tag===PAGE_UNINSTALL_TAG){
        assertPageInstallAuthorization(stored);
        invariant(stored.enabled===false&&stored.nativeState==='disabled'&&stored.authorization.status==='disabled',
          'E_PAGE_UNINSTALL_PENDING','旧安装的原生撤销尚未确认');
      }
      const previous=stored?.tag===PAGE_UNINSTALL_TAG?null:stored;
      invariant((previous?.manifestHash??null)===request.expectedInstalledManifestHash&&
        (previous?request.expectedGeneration===(previous.authorization?.generation??null):(request.expectedGeneration??null)===null),
        PAGE_REVISION_ERROR,'安装授权在确认期间改变；请刷新后核对');
      if(previous?.authorization)assertPageInstallAuthorization(previous);
      if(previous?.manifestHash===candidate.manifestHash){
        // Reimport does not create a second grant, but an old registered flag
        // cannot attest that Chrome still has the approved source and scope.
        if(previous.enabled && !(validatedPackage&&!appOwner&&
          previous.nativeState==='waiting-user-scripts'&&active(previous)&&!previous.error)){
          invariant(active(previous)&&previous.nativeState==='registered'&&!previous.error,
            'E_PAGE_INSTALL_PENDING','原安装尚未就绪；请通过原安装入口恢复访问');
          await requireSiteGrant(previous);
          const expected=await descriptor(previous);
          const registered=await readNativeUserScripts(api,{ids:[previous.nativeId]});
          invariant(registered.length===1&&nativeEqual(registered[0],expected.script),
            'E_PAGE_INSTALLATION','原生注册身份、来源或网站范围不一致；请恢复原安装');
        }else if(previous.enabled){
          await requireSiteGrant(previous);
          await assertNativeSlotFree(previous.nativeId);
        }
        await scoped(sender,'readonly',async tx=>{
          const current=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,request.programId));
          invariant(current?.token===previous.token&&current.authorization?.generation===request.expectedGeneration,
            PAGE_REVISION_ERROR,'安装授权在确认期间改变');
        });
        // Re-import never revives a disabled or suspended installation.
        return publicInstall(Object.hasOwn(previous,'version')?previous:{...previous,...sourceAbout(candidate)});
      }
      const metadata=sourceAbout(candidate);
      // Keep the version bound to the first package receipt for this revision.
      // A pre-existing preview has no package version; use only this validated
      // import, never a version supplied through the direct install request.
      metadata.version=receipt.packageVersion??(validatedPackage&&
        (receipt.state==='preview-evaluated'||receipt.packageHash===validatedPackage.packageHash)
        ?validatedPackage.version:metadata.version);
      const delegatedTasks=readPageTaskDelegations(candidate.sourceUtf8);
      const siteAccess=appOwner?validatedPackage?.siteAccess:undefined;
      const scope=pageInstallScope(candidate.manifest.pageRules,candidate.manifest.programId,candidate.manifest.revision,delegatedTasks,siteAccess),delta=pageInstallScopeDelta(previous?.authorization?.scope,scope);
      const parentEnabled=appOwner?(await readAppPageParent(api,appOwner,{requireEnabled:false,withState:true})).enabled:true;
      const row={tag:PAGE_INSTALL_TAG,namespace,...(appOwner?{appOwner:structuredClone(appOwner)}:{}),programId:request.programId,revision:request.revision,
        ...(delegatedTasks.length?{delegatedTasks}:{}),
        ...(siteAccess!==undefined?{siteAccess}:{}),
        title:request.title?.trim()??previous?.title??request.programId,
        ...metadata,
        manifestHash:candidate.manifestHash,sourceHash:candidate.manifest.sourceHash,builtinIdentity:candidate.builtinIdentity,pageRules:candidate.manifest.pageRules,enabled:parentEnabled&&(previous?.enabled??true),
        token:crypto.randomUUID().replaceAll('-',''),nativeId:PREFIX+(await digest([namespace,request.programId])).slice(0,48),
        nativeState:'pending',error:null,installedAt:previous?.installedAt??clock.now(),
        authorization:{tag:'page-install-authorization-v1',installationId:previous?.authorization?.installationId??crypto.randomUUID(),
          generation:(previous?.authorization?.generation??0)+1,
          status:!parentEnabled||previous?.enabled===false?'disabled':'active',scope,
          approvedAt:delta.requiresConfirmation?clock.now():previous.authorization.approvedAt}};
      const epoch=permissionEpoch(row);
      const desired=await descriptor(row);
      await requireSiteGrant(row);
      // An offline package already passed the explicit site review. A fresh
      // install can persist that grant before Chrome exposes USER_SCRIPT.
      // Upgrades must still preserve the previous working version on failure.
      if(appOwner&&(row.enabled||isFixedQueue(row))){
        invariant(!previous,'E_PAGE_INSTALL_PENDING','旧网页功能的撤销尚未核实');
        // Even with the switch on, persist the never-dispatched receipt first.
        // One path owns the final readiness check and registration fence.
        row.nativeState='waiting-user-scripts';
      }else if(appOwner){
        invariant(!previous,'E_PAGE_INSTALL_PENDING','旧网页功能的撤销尚未核实');
      }else if(row.enabled){
        if(validatedPackage&&!previous){
          await assertNativeSlotFree(row.nativeId);
          row.nativeState='waiting-user-scripts';
        }else await nativeAPI();
      }
      await scoped(sender,PAGE_WRITE,async tx=>{
        const installKey=key(INSTALL_KEY_KIND,namespace,row.programId),old=await tx.get(PAGE_STORE,installKey);
        invariant(old?.tag===stored?.tag&&old?.token===stored?.token&&
          old?.manifestHash===stored?.manifestHash&&old?.enabled===stored?.enabled&&old?.nativeState===stored?.nativeState&&
          old?.authorization?.status===stored?.authorization?.status&&
          old?.authorization?.installationId===stored?.authorization?.installationId&&
          old?.authorization?.generation===stored?.authorization?.generation&&
          (previous?.manifestHash??null)===request.expectedInstalledManifestHash,
          PAGE_REVISION_ERROR,'已安装版本在确认期间改变');
        invariant(permissionEpoch(row)===epoch,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
        if(stored?.tag===PAGE_UNINSTALL_TAG){
          const archiveKey=cleanupKey(stored),archive=await tx.get(PAGE_STORE,archiveKey);
          invariant(!archive||equal(archive,{...stored,tag:PAGE_CLEANUP_TAG}),
            PAGE_REVISION_ERROR,'旧安装的清理身份已改变');
          await tx.put(PAGE_STORE,{...stored,tag:PAGE_CLEANUP_TAG},archiveKey);
        }
        await tx.put(PAGE_STORE,row,installKey);
      });
      if(row.nativeState==='waiting-user-scripts'){
        try{await reconcileDeferredPage(row,sender);}
        catch(error){
          const current=await read(tx=>tx.get(PAGE_STORE,installKey));
          if(appOwner||current?.token!==row.token||current.nativeState!=='activation-unconfirmed')throw error;
          // The write may have reached Chrome. Preserve the fence and allow
          // only exact registration readback on a later reconciliation.
        }
      }else await reconcileOne(row);
      const confirmed=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId)));
      if(previous&&(confirmed?.error||!['registered','disabled'].includes(confirmed?.nativeState))){
        // Retain the previous immutable version and config on upgrade failure.
        // Rotate the failed generation before restoring only its old bootstrap;
        // no program source or unknown execution is replayed. A failed native
        // rollback remains explicitly blocked under the original installation.
        const failure=confirmed?.error??{code:PAGE_UNKNOWN_ERROR,message:'新安装的原生注册未确认'};
        const rollback={...previous,token:crypto.randomUUID().replaceAll('-',''),nativeState:'pending',error:null,
          authorization:{...previous.authorization,generation:(confirmed?.authorization?.generation??row.authorization.generation)+1}};
        // Internal compensation is independent of the review Host lifetime.
        // Only the unchanged failed grant may be restored, never a revoked one.
        const restored=await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
          const installKey=key(INSTALL_KEY_KIND,namespace,row.programId),current=await tx.get(PAGE_STORE,installKey);
          if(current?.token!==row.token||current.manifestHash!==row.manifestHash||
            current.authorization?.installationId!==row.authorization.installationId||
            current.authorization?.generation!==row.authorization.generation||
            current.authorization?.status!==row.authorization.status||permissionEpoch(row)!==epoch)return false;
          await tx.put(PAGE_STORE,rollback,installKey);return true;
        });
        if(restored)await reconcileOne(rollback);
        throw new FoundationError(failure.code,failure.message);
      }
      return publicInstall(confirmed);
    });
  }
  async function setInstalledPageEnabled(request,sender){
    for(const state of preparationDocuments.values())discardPreparation(state);
    invariant(!request?.programId?.startsWith('app.'),'E_APP_PAGE_OWNER','Manage companion through parent');
    request=structuredClone(request);
    fields(request,['programId','manifestHash','installationId','enabled','expectedGeneration']);
    invariant(typeof request.enabled==='boolean','E_SCHEMA','启用状态必须是布尔值');
    return ordered(async()=>{
      let row;
      const previous=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,request.programId)));
      invariant(previous?.tag===PAGE_INSTALL_TAG&&previous.manifestHash===request.manifestHash&&
        previous.authorization?.installationId===request.installationId&&
        (previous.authorization?.generation??null)===request.expectedGeneration,PAGE_REVISION_ERROR,'安装授权已改变');
      // Restoring or enabling is explicit. Checking permissions cannot itself
      // restore a suspended installation or execute an old document.
      const epoch=permissionEpoch(previous);
      if(request.enabled){
        invariant(!deferredRegistration(previous)||!active(previous),'E_PAGE_INSTALL_PENDING',
          '此安装已获批准；网页注册尚未就绪，请核对状态，无需重新授权');
        await descriptor(previous);
        invariant(await api.permissions.contains({origins:pageHostPermissionOrigins(previous.pageRules.matches)}),PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      }
      await scoped(sender,PAGE_WRITE,async tx=>{
        const installKey=key(INSTALL_KEY_KIND,namespace,request.programId),old=await tx.get(PAGE_STORE,installKey);
        invariant(old?.tag===PAGE_INSTALL_TAG&&old.manifestHash===request.manifestHash&&old.token===previous.token&&
          old.authorization?.installationId===request.installationId&&
          old.authorization?.generation===request.expectedGeneration,
          PAGE_REVISION_ERROR,'安装身份已改变');
        if(request.enabled)invariant(permissionEpoch(old)===epoch,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
        const authorization=assertPageInstallAuthorization(old);
        const neverDispatched=old.nativeState==='waiting-user-scripts'||old.nativeNeverDispatched===true;
        row={...old,enabled:request.enabled,token:crypto.randomUUID().replaceAll('-',''),error:null,
          nativeState:neverDispatched?(request.enabled?'waiting-user-scripts':'disabled'):'pending',
          nativeNeverDispatched:neverDispatched&&!request.enabled,
          authorization:{...authorization,generation:authorization.generation+1,status:request.enabled?'active':'disabled'}};
        await tx.put(PAGE_STORE,row,installKey);
      });
      if(!row.nativeNeverDispatched)await reconcileOne(row);
      return publicInstall(await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId))));
    });
  }
  async function checkInstalledPage(request,sender){
    fields(request,['programId','manifestHash','installationId','expectedGeneration']);
    return ordered(async()=>{
      const installKey=key(INSTALL_KEY_KIND,namespace,request.programId);
      const match=row=>row?.tag===PAGE_INSTALL_TAG&&!row.appOwner&&row.manifestHash===request.manifestHash&&
        row.authorization?.installationId===request.installationId&&
        row.authorization?.generation===request.expectedGeneration;
      const row=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,installKey));
      invariant(match(row),PAGE_REVISION_ERROR,'网页增强安装已改变');
      invariant(active(row)&&(!row.error||row.nativeState==='blocked'),PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      const epoch=permissionEpoch(row);
      await requireSiteGrant(row);
      if(deferredRegistration(row))await reconcileDeferredPage(row,sender);
      else if(row.nativeState==='blocked')await reconcileOne(row);
      else await reconcileSwitchUnverified(row);
      const current=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,installKey));
      if(current?.authorization?.status==='suspended'&&current.error?.code)
        throw new FoundationError(current.error.code,current.error.message||ACCESS_CHANGED);
      invariant(match(current)&&current.token===row.token,PAGE_REVISION_ERROR,'网页增强安装已改变');
      if(current.nativeState==='registered'){
        const {script}=await descriptor(current);
        const registered=await readNativeUserScripts(api,{ids:[current.nativeId]});
        invariant(registered.length===1&&nativeEqual(registered[0],script),PAGE_UNKNOWN_ERROR,'网页注册结果尚未确认');
      }
      await requireSiteGrant(current);
      invariant(permissionEpoch(current)===epoch,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      await scoped(sender,'readonly',()=>{});
      return publicInstall(current);
    });
  }
  // Explicit native uninstall uses the same owner, revision CAS and serialized
  // registration fence as disable. Persist the disabled generation *before*
  // unregister so even a delayed old bootstrap cannot dispatch user source.
  // A failed native unregister leaves a disabled recoverable record, never an
  // apparent successful uninstall. This does not undo effects in live pages.
  async function uninstallPageProgram(request,sender){
    for(const state of preparationDocuments.values())discardPreparation(state);
    invariant(!request?.programId?.startsWith('app.'),'E_APP_PAGE_OWNER','Manage companion through parent');
    request=structuredClone(request);
    fields(request,['programId','manifestHash','installationId','expectedGeneration']);
    return ordered(async()=>{
      const installKey=key(INSTALL_KEY_KIND,namespace,request.programId);
      const previous=await read(tx=>tx.get(PAGE_STORE,installKey));
      invariant(previous?.tag===PAGE_INSTALL_TAG&&previous.manifestHash===request.manifestHash&&
        previous.authorization?.installationId===request.installationId&&
        (previous.authorization?.generation??null)===request.expectedGeneration,
        PAGE_REVISION_ERROR,'卸载必须针对当前真实安装版本、安装身份和授权代数');
      const authorization=assertPageInstallAuthorization(previous);
      const neverDispatched=previous.nativeState==='waiting-user-scripts'||previous.nativeNeverDispatched===true;
      const row={...previous,enabled:false,token:crypto.randomUUID().replaceAll('-',''),
        nativeState:neverDispatched?'disabled':'pending',error:null,authorization:{...authorization,
          generation:authorization.generation+1,status:'disabled'}};
      await scoped(sender,PAGE_WRITE,async tx=>{
        const current=await tx.get(PAGE_STORE,installKey);
        invariant(current?.tag===PAGE_INSTALL_TAG&&current.token===previous.token&&
          current.manifestHash===previous.manifestHash&&
          current.authorization?.installationId===request.installationId&&
          current.authorization?.generation===request.expectedGeneration,
          PAGE_REVISION_ERROR,'卸载期间安装身份已改变');
        await tx.put(PAGE_STORE,row,installKey);
      });
      if(!neverDispatched)await reconcileOne(row);
      const after=await read(tx=>tx.get(PAGE_STORE,installKey));
      invariant(after?.token===row.token&&
        after.authorization?.installationId===request.installationId&&
        after.authorization?.generation===row.authorization.generation,
        PAGE_REVISION_ERROR,'原生撤销后的安装身份已改变');
      invariant(after.nativeState==='disabled','E_PAGE_UNINSTALL_PENDING',
        '自动运行已停用，但原生注销尚未确认；修复 Chrome 用户脚本访问后重试卸载');
      if(!neverDispatched){
        const native=await nativeAPI();
        invariant((await native.getScripts({ids:[row.nativeId]})).length===0,
          'E_PAGE_UNINSTALL_PENDING','原生注册仍存在，不能标记已卸载');
      }
      // Revoked installation and old document cleanup have separate outcomes.
      // Keep uncertain effects under the same Authority as a tombstone. A new
      // grant archives it atomically, retaining the old document execution fence.
      const cleanupPending=Boolean(after.managedCleanup&&after.managedCleanup.state!=='retired');
      await scoped(sender,PAGE_WRITE,async tx=>{
        const current=await tx.get(PAGE_STORE,installKey);
        invariant(current?.token===row.token&&current.nativeState==='disabled'&&
          current.authorization?.installationId===request.installationId&&
          current.authorization?.generation===row.authorization.generation,
          PAGE_REVISION_ERROR,'最终卸载时安装身份已改变');
        if(cleanupPending)await tx.put(PAGE_STORE,{...current,tag:PAGE_UNINSTALL_TAG,uninstalledAt:clock.now()},installKey);
        else await tx.delete(PAGE_STORE,installKey);
      });
      const removed=await read(tx=>tx.get(PAGE_STORE,installKey));
      invariant(cleanupPending?removed?.tag===PAGE_UNINSTALL_TAG&&removed.token===row.token:!removed,
        'E_PAGE_UNINSTALL_PENDING','安装记录删除后读回未确认，请重新核对');
      return {programId:row.programId,manifestHash:row.manifestHash,
        installationId:request.installationId,
        uninstalled:true,nativeState:'unregistered',livePagesNeedRefresh:true,
        ...(cleanupPending?{cleanupPending:true}:{}),
        ...(after.managedCleanup?{managedCleanup:after.managedCleanup}:{})};
    });
  }
  function nativeEqual(actual,expected){return actual&&['id','matches','excludeMatches','runAt','allFrames','world','worldId','js']
    .every(k=>{
      const value=actual[k]??(k==='excludeMatches'?[]:null);
      // Chrome may reorder match ranges on readback; every other field stays exact.
      return k==='matches'||k==='excludeMatches'
        ? Array.isArray(value)&&equal([...value].sort(),[...expected[k]].sort())
        : equal(value,expected[k]);
    });}
  async function reconcileOne(row){
    if(row.nativeNeverDispatched===true&&row.enabled===false)return;
    if(fixedQueueReady(row)){
      try{await assertAppParent(row);await requireSiteGrant(row);return;}
      catch{/* Preserve the normal revocation and cleanup path. */}
    }
    if(deferredRegistration(row)){
      await reconcileDeferredPage(row);return;
    }
    let state='blocked',error=null,managedCleanup,preserveActiveOnSwitchOff=false;
    const attestedRegistration=row.nativeState==='registered'&&!row.error&&active(row);
    try{
      const existing=await readNativeUserScripts(api,{ids:[row.nativeId]});
      const native=api.userScripts;
      if(!active(row)){if(existing.length)await native.unregister({ids:[row.nativeId]});
        invariant((await native.getScripts({ids:[row.nativeId]})).length===0,PAGE_UNKNOWN_ERROR,'原生注册撤销尚未确认');
        state=row.enabled?'blocked':'disabled';error=row.enabled?row.error??{code:PAGE_PERMISSION_ERROR,message:ACCESS_CHANGED}:null;}
      else{
        const epoch=permissionEpoch(row);
        const desired=await descriptor(row);
        if(row.appOwner)await assertAppParent(row);
        await requireSiteGrant(row);
        await native.configureWorld({worldId:PAGE_BOOT_WORLD,csp:PAGE_WORLD_CSP,messaging:true});
        invariant(permissionEpoch(row)===epoch,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
        if(!nativeEqual(existing[0],desired.script)){
          if(existing.length)await native.unregister({ids:[row.nativeId]});
          await native.register([desired.script]);
        }
        const actual=await readNativeUserScripts(api,{ids:[row.nativeId]});
        invariant(permissionEpoch(row)===epoch,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
        invariant(actual.length===1&&nativeEqual(actual[0],desired.script),PAGE_UNKNOWN_ERROR,'原生注册内容尚未确认');state='registered';
        switchUnverified.delete(row.programId);
      }
    }catch(e){
      if(userScriptsSwitchOff(api,e)){
        if(row.enabled===false&&row.nativeState==='disabled'&&!row.error&&row.authorization?.status==='disabled')return;
        try{
          // Chrome hides or blocks native registrations while the switch is off.
          // Keep active status only when the exact grant, parent and site are still valid.
          if(active(row)){
            if(row.appOwner)await assertAppParent(row);
            await requireSiteGrant(row);
            switchUnverified.add(row.programId);
            if(attestedRegistration)return;
            preserveActiveOnSwitchOff=true;
          }
        }catch(cause){e=cause;}
      }
      error={code:e.code||PAGE_UNKNOWN_ERROR,message:String(e.message||e)};
      // Revoke a stale native bootstrap where possible. The message admission
      // independently checks the persistent grant and frozen proof each time.
      try{const native=await nativeAPI();await native.unregister({ids:[row.nativeId]});}catch{ /* Keep blocked/unknown visible. */ }
    }
    // Revoking a registration only fences future boots. Retire resources of
    // older grants in their original worlds even when no result was delivered.
    // This fixed internal control cannot restore permission or replay source.
    if(preview.retireInstalled)try{
      managedCleanup=await preview.retireInstalled(row,{includeCurrent:!active(row)||state!=='registered'});
    }catch(cause){managedCleanup={scope:'managed-ui-only',state:'unknown',error:{code:cause.code||PAGE_UNKNOWN_ERROR,
      message:String(cause.message||cause).slice(0,1024)}};}
    await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
      const installKey=key(INSTALL_KEY_KIND,namespace,row.programId),current=await tx.get(PAGE_STORE,installKey);
      if(current?.token===row.token&&current.enabled===row.enabled){
        const suspend=!preserveActiveOnSwitchOff&&current.authorization?.status==='active'&&
          [PAGE_PERMISSION_ERROR,'E_USER_SCRIPTS_UNAVAILABLE','E_PAGE_AUTHORIZATION','E_PAGE_ENVIRONMENT'].includes(error?.code);
        await tx.put(PAGE_STORE,{...current,nativeState:state,error,...(managedCleanup?{managedCleanup}:{}),...(suspend?{
          token:crypto.randomUUID().replaceAll('-',''),authorization:{...current.authorization,
            generation:current.authorization.generation+1,status:'suspended'}}:{})},installKey);
      }
    });
  }
  const deferredRegistration=row=>['waiting-user-scripts','activation-unconfirmed'].includes(row.nativeState);
  async function reconcileDeferredPage(row,sender,target){
    if(!active(row))return;
    if(isFixedQueue(row))return;
    const native=await deferrableNativeAPI();
    if(!native)return;
    const epoch=permissionEpoch(row);
    const authorize=async()=>{
      if(target){
        await assertAppPageDocument(row,target);
        if(usesDocumentGrant(row))await requireSiteGrant(row,target.expectedUrl);
      }
      if(row.appOwner)await assertAppParent(row);
      await requireSiteGrant(row);
      if(sender)await scoped(sender,'readonly',()=>{});
      invariant(permissionEpoch(row)===epoch,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
    };
    await authorize();
    const {script}=await descriptor(row);
    const registered=()=>readNativeUserScripts(api,{ids:[row.nativeId]});
    const saveState=(before,after,{knownUndispatched=false}={})=>storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
      const id=key(INSTALL_KEY_KIND,namespace,row.programId),current=await tx.get(PAGE_STORE,id);
      invariant(current?.token===row.token&&current.nativeState===before&&
        (knownUndispatched||permissionEpoch(row)===epoch),
        PAGE_REVISION_ERROR,'网页功能状态已改变');
      await tx.put(PAGE_STORE,{...current,nativeState:after},id);
    });
    let before;
    try{before=await registered();}
    catch(error){if(row.nativeState==='waiting-user-scripts'&&userScriptsSwitchOff(api,error))return;throw error;}
    if(row.nativeState==='waiting-user-scripts'){
      invariant(!before.length,NATIVE_CONFLICT.code,NATIVE_CONFLICT.message);
      await authorize();
      try{await native.configureWorld({worldId:PAGE_BOOT_WORLD,csp:PAGE_WORLD_CSP,messaging:true});}
      catch(error){
        // A guarded configureWorld call can race the Chrome setting. Verify
        // the switch directly and preserve any unrelated configuration error.
        if(error?.message==="'userScripts.configureWorld' is not available in this context."&&!await deferrableNativeAPI())return;
        throw error;
      }
      await authorize();
      // Consume the registration attempt before dispatch. After a lost reply
      // we may attest the exact script, but never dispatch the write again.
      await saveState('waiting-user-scripts','activation-unconfirmed');
      try{
        const latest=await registered();
        invariant(!latest.length,NATIVE_CONFLICT.code,NATIVE_CONFLICT.message);
        await authorize();
      }catch(error){
        // This invocation knows register was never called. A crash, lost
        // write reply or failed compensation still leaves the durable fence.
        await saveState('activation-unconfirmed','waiting-user-scripts',{knownUndispatched:true});
        if(userScriptsSwitchOff(api,error))return;
        throw error;
      }
      let registration;
      try{registration=native.register([script]);}
      catch(error){
        // Chrome's synchronous availability guard refuses the call before
        // dispatch. A rejected promise is not proof the write never ran.
        if(error?.message!=="'userScripts.register' is not available in this context.")throw error;
        await saveState('activation-unconfirmed','waiting-user-scripts',{knownUndispatched:true});
        return;
      }
      await registration;
    }
    const actual=row.nativeState==='activation-unconfirmed'?before:await registered();
    invariant(actual.length===1&&nativeEqual(actual[0],script),PAGE_UNKNOWN_ERROR,'网页注册结果尚未确认');
    await authorize();
    await saveState('activation-unconfirmed','registered');
  }
  async function reconcileSwitchUnverified(row){
    if(row.nativeState!=='registered'||!switchUnverified.has(row.programId))return;
    const native=await deferrableNativeAPI();
    if(!native)return;
    const existing=await readNativeUserScripts(api,{ids:[row.nativeId]});
    if(existing.length===1){
      const desired=await descriptor(row);
      if(nativeEqual(existing[0],desired.script)){switchUnverified.delete(row.programId);return;}
    }
    await reconcileOne(row);
  }
  async function reconcileDeferredPagesForURL(url,snapshot){
    const matches=row=>row.namespace===namespace&&active(row)&&installedURLMatches(row,url)&&
      (usesDocumentGrant(row)
        ?(row.nativeState==='registered'&&switchUnverified.has(row.programId))
        :((!row.appOwner||!isFixedQueue(row))&&(deferredRegistration(row)||row.nativeState==='blocked'||
          switchUnverified.has(row.programId))));
    if(!snapshot.some(matches))return;
    if(!await deferrableNativeAPI())return;
    await ordered(async()=>{
      const rows=await read(tx=>readPageRecords(tx,'installed'));
      for(const row of rows.filter(matches)){
        // The current document keeps Chrome's native injection timing. A
        // registration that completes too late applies to the next load.
        try{
          if(usesDocumentGrant(row))try{await requireSiteGrant(row,url);}catch{continue;}
          if(deferredRegistration(row))await reconcileDeferredPage(row);
          else if(row.nativeState==='blocked')await reconcileOne(row);
          else await reconcileSwitchUnverified(row);
        }catch{/* Never replay an unconfirmed registration. */}
      }
    });
  }
  async function migrateLegacy(row){
    if(row.authorization)return row;
    let authorization,error=row.error;
    try{
      // Migrate only a proven existing DOM installation. Metadata, a candidate,
      // or an unverified legacy record cannot create a program authorization.
      await descriptor(row,{legacy:true});
      const granted=await api.permissions.contains({origins:pageHostPermissionOrigins(row.pageRules.matches)});
      const status=!row.enabled?'disabled':granted&&row.nativeState==='registered'&&!row.error?'active':'suspended';
      authorization={tag:'page-install-authorization-v1',installationId:crypto.randomUUID(),generation:1,status,
        scope:pageInstallScope(row.pageRules,row.programId,row.revision,row.delegatedTasks),approvedAt:row.installedAt};
      if(status==='suspended')error={code:PAGE_PERMISSION_ERROR,message:ACCESS_CHANGED};
    }catch(cause){error={code:cause.code||'E_PAGE_AUTHORIZATION',message:'旧安装无法验证，请重新核对并安装固定版本'};}
    const next={...row,authorization,nativeState:authorization?.status==='active'?row.nativeState:'blocked',error,
      ...(authorization?.status==='active'?{}:{token:crypto.randomUUID().replaceAll('-','')})};
    await storage.transaction([PAGE_STORE],PAGE_WRITE,tx=>tx.put(PAGE_STORE,next,key(INSTALL_KEY_KIND,namespace,row.programId)));
    return next;
  }
  function revokePermissions(removed){
    const snapshot=structuredClone(removed);
    removals.push(snapshot); // Synchronous dispatch fence, before any DB await.
    if(snapshot.origins?.length)pendingSiteRemovals.add(snapshot);
    for(const state of preparationDocuments.values())discardPreparation(state);
    return ordered(async()=>{
      // Chrome can report a broad removal when replacing its grant with
      // specific sites. Retain the native registration and the live receipts
      // whose exact site still has access. Only Chrome can attest that access.
      const documentReceipts=snapshot.origins?.length?await read(async tx=>
        (await readPageRecords(tx,'execution')).filter(execution=>execution.namespace===namespace&&
          execution.browserSessionIncarnation===session&&!execution.siteGrantRevoked&&
          execution.sitePermission&&['prepared','dispatched','completed'].includes(execution.state)&&
          documentAffected(execution.sitePermission,snapshot))):[];
      const lostSites=new Set();
      const sites=[...new Set(documentReceipts.map(execution=>execution.sitePermission))];
      for(let i=0;i<sites.length;i+=16)await Promise.all(sites.slice(i,i+16).map(async origin=>{
        // An explicit removal invalidates the old world even if re-granted
        // before this queued cleanup reads Chrome's new permission state.
        if(snapshot.origins.includes(origin)){lostSites.add(origin);return;}
        try{if(await api.permissions.contains({origins:[origin]})!==true)lostSites.add(origin);}
        catch{lostSites.add(origin);}
      }));
      const changed=await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
        for(const receipt of documentReceipts){
          if(!lostSites.has(receipt.sitePermission))continue;
          const current=await tx.get(PAGE_STORE,receipt.executionKey);
          if(current?.receiptId===receipt.receiptId&&current.sitePermission===receipt.sitePermission)
            await tx.put(PAGE_STORE,{...current,siteGrantRevoked:true},receipt.executionKey);
        }
        const rows=(await tx.all(PAGE_STORE)).filter(row=>row?.tag===PAGE_INSTALL_TAG&&row.namespace===namespace&&
          row.authorization?.status==='active'&&pageInstallAffectedByRemoval(row.pageRules,snapshot)&&
          (!usesDocumentGrant(row)||snapshot.permissions?.includes('userScripts')));
        for(const row of rows){
          row.token=crypto.randomUUID().replaceAll('-','');
          row.authorization={...row.authorization,generation:row.authorization.generation+1,status:'suspended'};
          // An unregistered companion has nothing to revoke in Chrome; retain
          // that fact so a later uninstall does not require the Chrome switch.
          if(row.nativeState!=='waiting-user-scripts')row.nativeState='blocked';
          row.error={code:PAGE_PERMISSION_ERROR,message:'访问已撤销，请主动恢复访问'};
          await tx.put(PAGE_STORE,row,key(INSTALL_KEY_KIND,namespace,row.programId));
        }return rows;
      });
      pendingSiteRemovals.delete(snapshot);
      for(const row of changed)await reconcileOne(row);
    });
  }
  async function reconcile(){return ordered(async()=>{
    const rows=await read(async tx=>[...await readPageRecords(tx,'installed'),...await readPageRecords(tx,'cleanup')]
      .filter(r=>r.namespace===namespace));
    if(!rows.length)return;
    for(const row of rows){
      if(cleanupOnly(row))await observeInstallationCleanup(row);
      else if(deferredRegistration(row)){
        // A failed wake must not prevent other pages or the Host from loading.
        try{await reconcileDeferredPage(row);}catch{/* An unconfirmed registration remains visible. */}
      }else await reconcileOne(await migrateLegacy(row));
    }
  });}
  async function observeInstallationCleanup(row){
    if(!row||row.managedCleanup?.state!=='unknown'||!preview.retireInstalled)return;
    let managedCleanup;
    try{managedCleanup=await preview.retireInstalled(row,{
      includeCurrent:!active(row)||row.nativeState!=='registered',observeOnly:true});}
    catch{return;} // Failed observation cannot release the original fence.
    await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
      const installKey=recordKey(row),current=await tx.get(PAGE_STORE,installKey);
      if(current?.tag!==row.tag||current.token!==row.token||
        current.enabled!==row.enabled||current.nativeState!==row.nativeState||
        current.authorization?.status!==row.authorization?.status||
        current.authorization?.installationId!==row.authorization?.installationId||
        current.authorization?.generation!==row.authorization?.generation||current.managedCleanup?.state!=='unknown')return;
      if(managedCleanup.state==='retired'&&cleanupOnly(current)&&current.nativeState==='disabled')
        await tx.delete(PAGE_STORE,installKey);
      else if(!equal(current.managedCleanup,managedCleanup))await tx.put(PAGE_STORE,{...current,managedCleanup},installKey);
    });
  }
  // Navigation/closure is a wake hint, never proof of document death (BFCache
  // may retain it). Recheck pending cleanup through the existing exact-document
  // broker without registering scripts, dispatching cleanup or restoring grants.
  async function observeManagedCleanup(details){return ordered(async()=>{
    await admission.observeUnknownInstalled(observeGoneExecution);
    if(!preview.retireInstalled)return;
    const pending=await read(async tx=>{
      const installed=[...await readPageRecords(tx,'installed'),...await readPageRecords(tx,'cleanup')].filter(row=>
        row.namespace===namespace&&
        row.managedCleanup?.state==='unknown');
      if(!installed.length)return [];
      const executions=await readPageRecords(tx,'execution');
      return installed.filter(row=>executions.some(execution=>execution?.tag==='page-execution-v1'&&
        execution.namespace===namespace&&execution.programId===row.programId&&
        execution.installationId===row.authorization?.installationId&&execution.tabId===details.tabId&&
        execution.grantGeneration<=row.authorization.generation&&execution.managedUI));
    });
    for(const row of pending)await observeInstallationCleanup(row);
  });}
  async function observeGoneExecution(row){
    const resourceGone=async nonce=>{
      const execution=await read(tx=>tx.get(PAGE_STORE,row.executionKey));
      if(execution?.namespace!==row.namespace||execution.documentId!==row.documentId||
        execution.tabId!==row.tabId||execution.receiptNonce!==(row.parentNonce||row.nonce))return false;
      const child=execution.managedUI?.lifecycle?.frames?.find(frame=>frame.requestId===nonce);
      if(!child?.documentId)return false;
      const frame=await api.webNavigation.getFrame({documentId:child.documentId});
      return frame===undefined||frame===null;
    };
    if(row.resourceNonce)return resourceGone(row.resourceNonce);
    const frame=await api.webNavigation.getFrame({documentId:row.documentId});
    if(frame!==undefined&&frame!==null)return false;
    for(const child of row.children)if(!await resourceGone(child.nonce))return false;
    return true;
  }
  async function recoverExecutions(){
    // Called once at worker startup, never on a permission refresh while a
    // live invocation is running. An old pending dispatch must not be replayed.
    await admission.recoverInstalled(observeGoneExecution);
    const pending=await read(async tx=>(await readPageRecords(tx,'execution')).filter(row=>row?.tag==='page-execution-v1'&&
      row.namespace===namespace&&['prepared','dispatched','outcome-unknown'].includes(row.state)));
    for(const row of pending){
      let contextGone=false;
      try{
        // storage.session also resets on extension reload; session mismatch
        // does not prove the page died. Frame enumeration omits BFCache. Ask
        // Chrome about the original document UUID, including cached documents.
        const frame=await api.webNavigation.getFrame({documentId:row.documentId});
        contextGone=frame===undefined||frame===null;
      }catch{ /* An observation error cannot prove that the context is gone. */ }
      const recovered=await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
        const current=await tx.get(PAGE_STORE,row.executionKey);
        if(!current||!['prepared','dispatched','outcome-unknown'].includes(current.state))return null;
        const completed={...current,state:'outcome-unknown',error:{code:PAGE_UNKNOWN_ERROR,
          message:'执行期间后台中断；原效果未知，不自动重放'},result:null,finishedAt:current.finishedAt??clock.now(),
          contextGone:current.contextGone||contextGone};
        await tx.put(PAGE_STORE,completed,row.executionKey);
        const installKey=key(INSTALL_KEY_KIND,namespace,row.programId),installed=await tx.get(PAGE_STORE,installKey);
        if(installed?.token===row.installationToken&&(!installed.lastExecution||installed.lastExecution.createdAt<=row.createdAt))
          await tx.put(PAGE_STORE,{...installed,lastExecution:completed},installKey);
        return completed;
      });
      // Only a trusted exact-document absence releases the original reservation.
      // A live or cached unknown context fences
      // the shared Controller/Page slot; changing installations cannot free it.
      if(recovered?.receiptNonce&&contextGone)await admission.release({nonce:recovered.receiptNonce,legacyOnly:true});
    }
  }
  // Read-only. New websites receive no authority until an independent
  // user-clicked review installs the returned immutable Page package.
  async function prepareScrollSitePackage(request,sender){
    fields(request,['programId','expectedInstalledManifestHash','expectedGeneration','origin','pathScope']);
    invariant(request.programId===SCROLL_CONFIG_PROGRAM_ID&&
      typeof request.expectedInstalledManifestHash==='string'&&
      Number.isSafeInteger(request.expectedGeneration),
      'E_PAGE_AUTHORIZATION','站点申请须绑定已安装导航的身份与授权代数');
    const row=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
      key(INSTALL_KEY_KIND,namespace,SCROLL_CONFIG_PROGRAM_ID)));
    invariant(row?.manifestHash===request.expectedInstalledManifestHash&&
      row.authorization?.generation===request.expectedGeneration,
      PAGE_REVISION_ERROR,'授权身份变化；请重新进入已安装应用详情');
    assertPageInstallAuthorization(row);
    invariant(active(row)&&row.nativeState==='registered'&&!row.error,
      'E_PAGE_AUTHORIZATION','异常或停用的安装不能申请扩权');
    const epoch=permissionEpoch(row);
    await requireSiteGrant(row);
    const desired=await descriptor(row);
    const registered=await readNativeUserScripts(api,{ids:[row.nativeId]});
    invariant(registered.length===1&&nativeEqual(registered[0],desired.script),
      'E_PAGE_AUTHORIZATION','尚未确认 Chrome 原生注册内容');
    const {candidate}=await material(row.programId,row.revision);
    const revision=await scrollSiteRevision(row.manifestHash,[...row.pageRules.matches,
      ...scrollSiteInstallMatches(request.origin,request.pathScope)]);
    const pkg=await buildScrollSiteUpgradePackage({installed:row,candidate,
      origin:request.origin,pathScope:request.pathScope,revision});
    const rows=await scoped(sender,'readonly',tx=>tx.all(PAGE_STORE));
    const occupied=rows.find(item=>item?.tag==='page-candidate-v1'&&item.namespace===namespace&&
      item.manifest?.programId===row.programId&&item.manifest.revision===revision);
    invariant(!occupied||(occupied.sourceUtf8===pkg.sourceUtf8&&
      canonical(occupied.manifest.pageRules)===canonical(pkg.pageRules)),
      PAGE_REVISION_ERROR,'网站候选修订身份冲突；保留原安装，请重新核对');
    const fresh=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
      key(INSTALL_KEY_KIND,namespace,SCROLL_CONFIG_PROGRAM_ID)));
    invariant(fresh?.token===row.token&&fresh.manifestHash===row.manifestHash&&
      fresh.authorization?.generation===request.expectedGeneration&&
      active(fresh)&&fresh.nativeState==='registered'&&!fresh.error&&
      permissionEpoch(row)===epoch,'E_PAGE_AUTHORIZATION','候选生成期间授权已改变');
    return pkg;
  }
  async function listPagePrograms(request,sender){
    fields(request,[]);
    // Observe Chrome outside the transaction; then read current Host/install
    // authority so a concurrent disable cannot be replaced by an old snapshot.
    let registered=new Map(),nativeError;
    try{registered=new Map((await readNativeUserScripts(api)).map(row=>[row.id,row]));}
    catch(error){nativeError={code:error.code,message:error.message};}
    return scoped(sender,'readonly',async tx=>{
      const rows=await tx.all(PAGE_STORE),installed=await Promise.all(rows.filter(r=>r?.tag===PAGE_INSTALL_TAG&&r.namespace===namespace).map(async stored=>{
        // Descriptive compatibility metadata comes from this installation's
        // immutable candidate, never the current catalog or an import's title.
        // Old installations need no migration, new grant or source execution.
        const legacy=!Object.hasOwn(stored,'version');
        const candidate=legacy&&rows.find(r=>r?.tag==='page-candidate-v1'&&r.namespace===namespace&&
          r.manifestHash===stored.manifestHash&&r.manifest?.programId===stored.programId&&
          r.manifest.revision===stored.revision&&r.manifest.sourceHash===stored.sourceHash);
        const fixed=typeof candidate?.sourceUtf8==='string'&&await digestUtf8(candidate.sourceUtf8)===stored.sourceHash;
        const row=fixed?{...stored,...sourceAbout(candidate)}:stored;
        const switchPaused=row.nativeState==='registered'&&!row.error&&userScriptsSwitchOff(api,nativeError);
        if((row.appOwner||deferredRegistration(row)||switchPaused)&&row.enabled&&row.authorization?.status==='active')try{
          await requireSiteGrant(row);
        }catch(error){
          return {...row,nativeState:'blocked',error:{code:error.code,message:error.message}};
        }
        if(fixedQueueReady(row))return {...row,nativeState:'fixed'};
        if(fixedQueueStopped(row))return {...row,nativeState:'disabled'};
        if(row.nativeNeverDispatched===true&&row.enabled===false)return row;
        if(!row.appOwner&&row.nativeState==='waiting-user-scripts'&&active(row)&&registered.has(row.nativeId))
          return {...row,nativeState:'blocked',error:NATIVE_CONFLICT};
        // Readback only downgrades the public projection, never restores a
        // blocked grant or repairs registrations, source, locks or stored state.
        if(!['registered','disabled'].includes(row.nativeState)||row.authorization?.status==='suspended')return row;
        if(switchPaused&&row.enabled&&row.authorization?.status==='active')
          return {...row,nativeState:'paused-user-scripts',error:nativeError};
        let error=nativeError;
        if(!error)try{
          const expected=await nativeDescriptor(row,row.pageRules);
          invariant(row.enabled?nativeEqual(registered.get(row.nativeId),expected):!registered.has(expected.id),
            'E_PAGE_INSTALLATION','原生注册内容不一致，请主动核对安装状态');
        }catch(cause){error={code:cause.code,message:cause.message};}
        return error?{...row,nativeState:'blocked',error}:row.enabled?row:{...row,nativeState:'disabled'};
      }));
      const catalog=rows.filter(r=>r?.tag==='page-candidate-v1'&&r.namespace===namespace).map(row=>{
        const proof=rows.find(p=>p?.tag==='page-verification-v1'&&p.namespace===namespace&&p.candidateId===row.candidateId&&p.manifestHash===row.manifestHash);
        return {candidateId:row.candidateId,programId:row.manifest.programId,revision:row.manifest.revision,
          manifestHash:row.manifestHash,sourceHash:row.manifest.sourceHash,pageRules:row.manifest.pageRules,
          delegatedTasks:readPageTaskDelegations(row.sourceUtf8),
          entryFormat:row.manifest.entryFormat,sourceProfile:row.manifest.sourceProfile,
          dependencyLockId:row.manifest.dependencyLockId,
          stage:proof?.status??'Candidate',installed:publicInstall(installed.find(i=>i.programId===row.manifest.programId)),
          authorizationChange:pageInstallScopeDelta(installed.find(i=>i.programId===row.manifest.programId)?.authorization?.scope,
            pageInstallScope(row.manifest.pageRules,row.manifest.programId,row.manifest.revision,readPageTaskDelegations(row.sourceUtf8)))};
      });return {catalog,installed:installed.map(publicInstall),cleanupPending:rows.filter(row=>
        cleanupOnly(row)&&row.namespace===namespace).map(row=>({
          programId:row.programId,title:row.title??row.programId,revision:row.revision,
          managedCleanup:structuredClone(row.managedCleanup)}))};
    });
  }
  function assertBootSender(message,sender){
    fields(message,['protocol','nativeId','token']);
    invariant(message.protocol===PAGE_BOOT_PROTOCOL&&sender?.id===api.runtime.id&&sender.frameId===0&&
      typeof sender.documentId==='string'&&Number.isSafeInteger(sender.tab?.id)&&!sender.tab.incognito,
      'E_OWNER','仅真实顶层 USER_SCRIPT 引导消息可触发安装脚本');
  }
  async function bootInstallation(message){
    const lookup=()=>read(async tx=>(await readPageRecords(tx,'installed')).find(r=>r?.tag===PAGE_INSTALL_TAG&&
      r.namespace===namespace&&r.nativeId===message.nativeId&&r.token===message.token&&r.enabled));
    let row=await lookup();
    // Only a live registration may wait for its installation. A recovered
    // unconfirmed receipt still fails the final registered-state check.
    // Disable/revocation must reject immediately, even during slow unregister.
    if(['pending','activation-unconfirmed'].includes(row?.nativeState)&&active(row)){
      await mutations;
      row=await lookup();
    }
    invariant(row,PAGE_PERMISSION_ERROR,'页面脚本未安装、已停用或引导身份已过期');
    invariant(!isFixedQueue(row),'E_APP_PAGE_FIXED','此队列由固定网页入口接管');
    invariant(active(row)&&row.nativeState==='registered'&&!row.error,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
    return row;
  }
  async function bootDocument(row,sender,currentUrl=sender.url,followHistory=false){
    const [tab,frames]=await Promise.all([api.tabs.get(sender.tab.id),api.webNavigation.getAllFrames({tabId:sender.tab.id})]);
    const frame=frames?.find(f=>f.frameId===0&&f.documentId===sender.documentId);
    invariant(frame&&!frame.errorOccurred&&(!frame.documentLifecycle||frame.documentLifecycle==='active')&&
      tab.url===frame.url&&!tab.pendingUrl&&!tab.incognito,'E_DOCUMENT_STALE','自动执行文档已经改变');
    const liveUrl=httpUrl(frame.url);
    const sameUrl=currentUrl===frame.url;
    // At automatic startup Chrome can still report the injection URL after
    // pushState. The bootstrap's exact document and both routes must be valid.
    invariant(sameUrl||followHistory&&httpUrl(currentUrl).origin===liveUrl.origin,
      'E_DOCUMENT_STALE','自动执行文档已经改变');
    invariant(installedURLMatches(row,frame.url)&&(sameUrl||installedURLMatches(row,currentUrl)),PAGE_PERMISSION_ERROR,
      '当前网页 URL 已离开安装范围或进入排除路径');
    return {tab,frame};
  }
  async function prepareBoot(message,sender,queuedAt,source){
    const startedAt=performance.now(),timings={};let checkpointAt=startedAt;
    const checkpoint=name=>{const at=performance.now();timings[name]=at-checkpointAt;checkpointAt=at;};
    assertBootSender(message,sender);
    const row=await bootInstallation(message),dependencyEpoch=removals.length;
    checkpoint('preflightInstallationMs');
    // A document already gone must not consume frozen-source preparation.
    const {frame}=await bootDocument(row,sender,sender.url,source==='page_auto'),epoch=permissionEpoch(row,frame.url);
    await requireSiteGrant(row,frame.url);
    checkpoint('preflightGrantDocumentMs');
    const desired=await descriptor(row);
    checkpoint('preflightDescriptorMs');
    const preparation=await preview.prepareInstalled(desired);
    checkpoint('preflightCompilationMs');
    return {row,epoch,dependencyEpoch,desired,preparation,url:frame.url,timings,preflightQueueMs:startedAt-queuedAt,
      preflightMs:performance.now()-startedAt,readyAt:performance.now()};
  }
  let receiptMaintenance;
  function reclaimExecutionReceipts(){
    if(!receiptMaintenance)receiptMaintenance=collect().finally(()=>{receiptMaintenance=undefined;});
    return receiptMaintenance;
    async function collect(){
      if(!preview.withWorldDocuments)return 0;
      const retained=async tx=>{
        const [installed,cleanup,slot]=await Promise.all([readPageRecords(tx,'installed'),
          readPageRecords(tx,'cleanup'),tx.get('runs','@slot')]);
        const owners=[...installed,...cleanup],reservation=slot?.preview;
        return {keys:new Set([reservation?.executionKey,...(reservation?.entries??[]).map(row=>row.executionKey),
          ...owners.map(row=>row.lastExecution?.executionKey)]),cleanup:new Set(owners.filter(row=>
          row.managedCleanup&&row.managedCleanup.state!=='retired').map(row=>row.authorization?.installationId))};
      };
      const eligible=(row,keep,mirrors)=>row?.tag==='page-execution-v1'&&row.namespace===namespace&&
        ['completed','failed'].includes(row.state)&&Number.isFinite(row.finishedAt)&&
        typeof row.receiptId==='string'&&typeof row.executionKey==='string'&&row.executionKey.startsWith('page-execution:')&&
        typeof row.documentId==='string'&&!mirrors.has(row.documentId)&&!keep.keys.has(row.executionKey)&&
        (!row.managedUI||!keep.cleanup.has(row.installationId)&&
          ['evaluated','retired','discarded'].includes(row.managedUI.lifecycle?.state)&&
          !row.managedUI.lifecycle.frames?.length);
      const stores=[PAGE_STORE,'runs'];
      const candidates=await preview.withWorldDocuments(mirrors=>storage.transaction(stores,'readonly',async tx=>{
        const [rows,keep]=await Promise.all([readPageRecords(tx,'execution'),retained(tx)]);
        return rows.filter(row=>eligible(row,keep,mirrors)).sort((a,b)=>a.finishedAt-b.finishedAt);
      }));
      // BFCache and prerendered documents may be absent from tab enumeration.
      // Only exact absence is proof; API rejection must retain the receipt.
      const absent=new Map(),removable=[];
      for(let i=0;i<candidates.length&&removable.length<128;i+=8){
        const batch=candidates.slice(i,i+8);
        await Promise.all(batch.map(async ({documentId})=>{
          if(!absent.has(documentId))absent.set(documentId,(async()=>{
            try{return (await api.webNavigation.getFrame({documentId}))==null;}catch{return false;}
          })());
        }));
        for(const row of batch)if(await absent.get(row.documentId))removable.push(row);
      }
      if(!removable.length)return 0;
      return preview.withWorldDocuments(mirrors=>storage.transaction(stores,PAGE_WRITE,async tx=>{
        const keep=await retained(tx);let removed=0;
        for(const row of removable.slice(0,128)){
          const current=await tx.get(PAGE_STORE,row.executionKey);
          if(eligible(current,keep,mirrors)&&current.executionKey===row.executionKey&&current.receiptId===row.receiptId&&
            current.documentId===row.documentId){await tx.delete(PAGE_STORE,row.executionKey);removed++;}
        }
        return removed;
      }));
    }
  }
  async function boot(message,sender,source,manualReceiptId,manualHostDocumentId,prepared,job){
    const prepareStartedAt=performance.now(),queueWaitMs=prepareStartedAt-prepared.readyAt,timings={};let checkpointAt=prepareStartedAt;
    Object.assign(job.startupTimeline,{sourcePreparationReadyAtMs:prepared.readyAt,schedulerBootStartedAtMs:prepareStartedAt});
    const checkpoint=name=>{const at=performance.now();timings[name]=at-checkpointAt;checkpointAt=at;};
    assertBootSender(message,sender);
    const row=await bootInstallation(message),dependencyEpoch=prepared.dependencyEpoch;
    const {tab,frame}=await bootDocument(row,sender,sender.url,source==='page_auto');
    const currentEpoch=()=>permissionEpoch(row,frame.url),epoch=currentEpoch();
    invariant(row.token===prepared.row.token&&row.manifestHash===prepared.row.manifestHash&&
      row.sourceHash===prepared.row.sourceHash&&row.revision===prepared.row.revision&&
      equal(row.pageRules,prepared.row.pageRules)&&equal(row.builtinIdentity,prepared.row.builtinIdentity)&&
      row.authorization.installationId===prepared.row.authorization.installationId&&
      row.authorization.generation===prepared.row.authorization.generation&&epoch===prepared.epoch,
      PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
    checkpoint('bootInstallationMs');
    // Preparation is not authority. Recheck the exact current document before
    // reading fresh material or probing Chrome, then recheck proof/dependencies.
    await requireSiteGrant(row,frame.url);
    checkpoint('bootGrantDocumentMs');
    await admission.observeUnknownInstalled(observeGoneExecution);
    const receiptId=manualReceiptId??crypto.randomUUID();
    const executionKey=source==='manual'?
      key('execution',namespace,row.manifestHash,frame.documentId,receiptId):
      key('execution',namespace,row.manifestHash,frame.documentId);
    const preparedInput={...prepared.desired,preparation:prepared.preparation,
      target:{tabId:tab.id,frameId:0,documentId:frame.documentId,expectedUrl:frame.url,expectedWindowId:tab.windowId},
      installation:{...row,executionKey}};
    const measure=async(name,work)=>{
      const at=performance.now();
      try{return await work();}finally{timings[name]=performance.now()-at;}
    };
    const verifyMaterial=async()=>{
      const current=await measure('bootMaterialMs',()=>material(row.programId,row.revision));
      const proof=await measure('bootProofMs',()=>proofFor(current.candidate,{available:true}));
      invariant(current.candidate.manifestHash===prepared.desired.candidate.manifestHash&&
        proof.receiptHash===prepared.desired.proofReceiptHash,'E_PAGE_VERIFICATION','准备期间固定候选或验证回执已经改变');
      return current;
    };
    let firstLedger;
    const verifyBootstrap=async()=>{
      // The descriptor was bound to the freshly checked installation above.
      const registered=await measure('bootRegistrationMs',()=>readNativeUserScripts(api,{ids:[row.nativeId]}));
      invariant(registered.length===1&&nativeEqual(registered[0],preparedInput.script),PAGE_PERMISSION_ERROR,'此安装的原生引导已经改变');
      // A manual Host click checks the descriptor but does not create or replay
      // an automatic marker. Automatic observation is read-only and one-shot.
      if(source==='manual'){timings.bootMarkerMs=0;return;}
      firstLedger=preview.beginInstalledAllocation({...preparedInput,source});
      const marker=preparedInput.marker;
      const probe=await measure('bootMarkerMs',()=>api.userScripts.execute({
        target:{tabId:tab.id,documentIds:[frame.documentId]},world:'USER_SCRIPT',
        ...(['document_end','document_idle'].includes(row.pageRules.runAt)?{injectImmediately:true}:{}),
        worldId:PAGE_BOOT_WORLD,js:[{code:'typeof '+marker+' === "string" ? '+marker+' : null'}]}));
      invariant(probe.length===1&&probe[0]?.frameId===0&&probe[0]?.documentId===frame.documentId&&
        probe[0].error===undefined&&probe[0].result===row.token,PAGE_PERMISSION_ERROR,'缺少匹配文档的真实安装引导标记');
    };
    try{
    let current;
    if(source==='page_auto'){
      // The marker read neither executes candidate source nor grants access.
      // Drain both branches while holding the parent lease. No admission or
      // world reservation can proceed until both exact checks succeed.
      const [fixed,bootstrap]=await Promise.allSettled([verifyMaterial(),verifyBootstrap()]);
      if(fixed.status==='rejected')throw fixed.reason;
      if(bootstrap.status==='rejected')throw bootstrap.reason;
      current=fixed.value;
    }else{
      current=await verifyMaterial();
      await verifyBootstrap();
    }
    checkpointAt=performance.now();
    const desired={...prepared.desired,...current};
    const allocationInput={...preparedInput,...current};
    const compilationCurrent=()=>!desired.candidate.manifest.compilation||removals.length===dependencyEpoch;
    job.executionKey=executionKey;
    const admit=()=>storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
      const [current,previous,count]=await Promise.all([
        tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId)),
        tx.get(PAGE_STORE,executionKey),
        typeof tx.countPrefix==='function'?tx.countPrefix(PAGE_STORE,'page-execution:'):
          readPageRecords(tx,'execution').then(rows=>rows.filter(r=>r?.tag==='page-execution-v1').length)
      ]);
      invariant(current&&active(current)&&current.token===row.token&&currentEpoch()===epoch&&compilationCurrent(),PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      invariant(!previous,'E_REQUEST_CONFLICT','此固定版本已在本 document 准入；不会自动重放');
      if(count>=MAX_EXECUTION_RECEIPTS)return false;
      await tx.put(PAGE_STORE,{tag:'page-execution-v1',namespace,receiptId,source,
        ...(source==='manual'?{manualHostDocumentId}:{}),programId:row.programId,
        revision:row.revision,manifestHash:row.manifestHash,sourceHash:row.sourceHash,
        installationToken:row.token,installationId:row.authorization.installationId,grantGeneration:row.authorization.generation,
        executionKey,browserSessionIncarnation:session,
        ...(usesDocumentGrant(row)?{sitePermission:documentGrant(frame.url)}:{}),
        tabId:tab.id,documentId:frame.documentId,state:'prepared',createdAt:clock.now()},executionKey);return true;
    });
    if(!await admit()){
      const reclaimed=await reclaimExecutionReceipts();
      if(reclaimed)await bootDocument(row,sender,frame.url);
      invariant(reclaimed&&await admit(),'E_QUOTA','页面执行回执已达上限；没有可安全回收的回执');
    }
    checkpoint('bootAdmissionMs');
    const authorize=async()=>{
      await assertAppParent(row);
      const current=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId)));
      invariant(current&&active(current)&&current.token===row.token&&current.manifestHash===row.manifestHash&&
        currentEpoch()===epoch&&compilationCurrent(),PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      await requireSiteGrant(row,frame.url);
      await proofFor(desired.candidate,{available:true});
      await revalidateCompilation(desired.candidate);
      const latest=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId)));
      invariant(latest&&active(latest)&&latest.token===row.token&&currentEpoch()===epoch&&compilationCurrent(),
        PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
    };
    const dispatch=(receiptNonce,invoke)=>{
      // The caller's dispatchCallMs combines queueing, authorization and IDB.
      checkpointAt=performance.now();
      return ordered(async()=>{
        checkpoint('dispatchQueueWaitMs');
        job.receiptNonce=receiptNonce;
        await authorize();
        checkpoint('dispatchAuthorizationMs');
        await storage.transaction([PAGE_STORE,'runs'],PAGE_WRITE,async tx=>{
          if(desired.candidate.manifest.compilation){
            const fixed=await dependencies.readStoredPageCandidate(namespace,row.programId,row.revision,tx);
            invariant(fixed.candidate.manifestHash===row.manifestHash,PAGE_REVISION_ERROR,'派发时固定 import 候选身份已改变');
          }
          const grant=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId));
          checkpoint('dispatchTransactionGrantReadMs');
          const execution=await tx.get(PAGE_STORE,executionKey);
          invariant(grant&&active(grant)&&grant.token===row.token&&grant.manifestHash===row.manifestHash&&currentEpoch()===epoch&&compilationCurrent()&&
            execution?.state==='prepared'&&execution.receiptNonce===receiptNonce&&execution.browserSessionIncarnation===session,
            PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
          const slot=await tx.get('runs','@slot');
          assertInstalledPageDispatch(slot,{nonce:receiptNonce,executionKey,session,namespace,
            tabId:tab.id,documentId:frame.documentId});
          await tx.put(PAGE_STORE,{...execution,state:'dispatched',dispatchedAt:clock.now()},executionKey);
          checkpoint('dispatchTransactionWriteMs');
        });
        checkpoint('dispatchTransactionCompleteMs');
        // No asynchronous observation between committing dispatch and invoking
        // Chrome. Disable/replacement use this same queue. Do not hold it until
        // an async main or classic program finishes.
        invariant(currentEpoch()===epoch&&compilationCurrent(),PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
        admission.assertDispatch();
        const completion=Promise.resolve(invoke());completion.catch(()=>{});
        checkpoint('dispatchInvokeMs');
        return {completion};
      });
    };
    const prepareMs=performance.now()-prepareStartedAt;
    let result,error;
    try{result=await preview.executeInstalled({...allocationInput,firstLedger,exclusive:source==='manual',runAtReached:source==='page_auto',
      automaticRoute:source==='page_auto'?href=>installedURLMatches(row,href):undefined},authorize,dispatch);}
    catch(e){error={code:e.code||PAGE_UNKNOWN_ERROR,message:String(e.message||e),...(e.effectConfirmed?{effectConfirmed:true}:{}),
      ...(e.pageAccessLost?{pageAccessLost:true}:{})};}
    if(result)result={...result,startupTimings:{...result.startupTimings,...prepared.timings,...timings,...job.startupTimeline,
      preflightQueueMs:prepared.preflightQueueMs,preflightMs:prepared.preflightMs,
      registrationCacheHit:prepared.desired.registrationCacheHit,queueWaitMs,prepareMs}};
    await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
      const installKey=key(INSTALL_KEY_KIND,namespace,row.programId),current=await tx.get(PAGE_STORE,installKey);
      if(!error&&(!current||!active(current)||current.token!==row.token||currentEpoch()!==epoch||!compilationCurrent()))
        error={code:PAGE_PERMISSION_ERROR,message:'原网页执行已完成，但安装授权已改变；不交付旧授权的成功结果',effectConfirmed:true};
      const execution=await tx.get(PAGE_STORE,executionKey),completed={...execution,
        state:error?(error.code===PAGE_UNKNOWN_ERROR?'outcome-unknown':'failed'):'completed',
        result:error?null:result??null,error:error??null,effectConfirmed:!!result||error?.effectConfirmed===true,finishedAt:clock.now()};
      await tx.put(PAGE_STORE,completed,executionKey);
      if(current?.token===row.token)await tx.put(PAGE_STORE,{...current,lastExecution:completed},installKey);
    });
    if(error)throw Object.assign(new FoundationError(error.code,error.message),error.pageAccessLost?{pageAccessLost:true}:{});
    return {receiptId,state:'completed'};
    }finally{
      // Drain even marker/admission/synchronous failures before scheduler release.
      if(firstLedger!==undefined)await preview.discardInstalledAllocation(firstLedger);
    }
  }
  async function frameBoot(message,sender){
    // Destruction can release an older world's disposer awaited by the current
    // exclusive Run. It must not queue behind the source invocation it releases.
    // executeFrameBoot still validates the exact parent, sender and resource.
    if(message.operation==='retire')return executeFrameBoot(message,sender);
    const job=[...runningJobs].find(job=>job.documentKey===documentKey(sender)&&
      job.executionKey===message.executionKey&&
      (job.resourceRequestId?job.parentReceiptNonce:job.receiptNonce)===message.receiptNonce&&
      (!job.resourceRequestId||job.resourceRequestId===message.requestId));
    if(!job){
      // A late resource takes its own bounded lease; it cannot borrow an
      // unrelated program's still-running parent on the same document.
      const owner=read(tx=>tx.get(PAGE_STORE,message.executionKey)).then(async execution=>
        PREFIX+(await digest([namespace,execution?.programId])).slice(0,48));
      return scheduleDocument(sender,()=>executeFrameBoot(message,sender),{owner,
        executionKey:message.executionKey,receiptNonce:message.requestId,
        parentReceiptNonce:message.receiptNonce,resourceRequestId:message.requestId});
    }
    // A child of an earlier main may be needed to complete that main. Keep
    // its document lease even when main itself has already returned.
    invariant(job.dependents.size<16,'E_QUOTA','此文档的子帧等待预算已满');
    const pending=executeFrameBoot(message,sender);job.dependents.add(pending);
    try{return await pending;}finally{job.dependents.delete(pending);}
  }
  async function executeFrameBoot(message,sender){
    const epoch=removals.length;
    const common=['protocol','action','executionKey','receiptNonce','operation','requestId'];
    fields(message,message.operation==='retire'?common:[...common,'resourceId','url','portToken','data']);
    invariant(message.protocol===PAGE_BOOT_PROTOCOL&&message.action===PAGE_FRAME_ACTION&&
      sender?.id===api.runtime.id&&sender.frameId===0&&typeof sender.documentId==='string'&&
      Number.isSafeInteger(sender.tab?.id)&&!sender.tab.incognito&&
      typeof message.executionKey==='string'&&message.executionKey.length<=2048&&
      typeof message.requestId==='string'&&/^[a-f0-9-]{36}$/.test(message.requestId),
      'E_OWNER','子帧只接受原安装父文档的用户脚本消息');
    const execution=await read(tx=>tx.get(PAGE_STORE,message.executionKey));
    invariant(execution?.tag==='page-execution-v1'&&execution.namespace===namespace&&
      execution.executionKey===message.executionKey&&execution.receiptNonce===message.receiptNonce&&
      execution.tabId===sender.tab.id&&execution.documentId===sender.documentId&&
      execution.browserSessionIncarnation===session&&execution.managedUI,'E_FRAME_IDENTITY','子帧父执行已失效');
    const authorize=async()=>{
      const row=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,execution.programId)));
      invariant(row&&active(row)&&row.manifestHash===execution.manifestHash&&row.sourceHash===execution.sourceHash&&
        row.authorization.installationId===execution.installationId&&row.authorization.generation===execution.grantGeneration&&
        ['dispatched','completed'].includes(execution.state),'E_PAGE_AUTHORIZATION','原安装授权已变化');
      await requireSiteGrant(row);
      const desired=await descriptor(row),frames=await api.webNavigation.getAllFrames({tabId:sender.tab.id}),
        frame=frames?.find(f=>f.frameId===0&&f.documentId===sender.documentId),tab=await api.tabs.get(sender.tab.id);
      // MessageSender keeps the injection URL across same-document history.
      // The exact document and current approved URL remain authoritative.
      invariant(frame&&!frame.errorOccurred&&frame.documentLifecycle==='active'&&
        httpUrl(frame.url).origin===httpUrl(sender.url).origin&&
        frame.url===tab.url&&!tab.incognito&&!tab.pendingUrl&&pageProgramUrlMatches(row.pageRules,frame.url),
        'E_DOCUMENT_STALE','原父文档已经改变');
      const native=await nativeAPI(),registered=await native.getScripts({ids:[row.nativeId]});
      invariant(registered.length===1&&nativeEqual(registered[0],desired.script),'E_PAGE_AUTHORIZATION','原安装引导已撤销');
      const latest=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,execution.programId)));
      invariant(latest&&active(latest)&&latest.token===row.token&&latest.authorization.generation===execution.grantGeneration,
        'E_PAGE_AUTHORIZATION','子帧派发前授权已变化');
      invariant(removals.length===epoch,'E_PAGE_AUTHORIZATION','子帧准备期间权限已变化');
      return {...desired,grant:latest};
    };
    let reserved=false,dispatched=false,confirmed=false;
    const dispatch=invoke=>ordered(async()=>{
      const current=await authorize();
      await storage.transaction([PAGE_STORE,'runs'],PAGE_WRITE,async tx=>{
        const grant=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,execution.programId)),
          slot=await tx.get('runs','@slot');
        invariant(grant&&active(grant)&&grant.token===current.grant.token&&
          grant.authorization.generation===execution.grantGeneration&&removals.length===epoch,
          'E_PAGE_AUTHORIZATION','资源最终派发前原安装已改变');
        assertInstalledPageDispatch(slot,{nonce:message.requestId,executionKey:execution.executionKey,
          session,namespace,tabId:execution.tabId,documentId:execution.documentId});
      });
      // Same queue as disable/uninstall. No asynchronous observation between
      // this final epoch check and invoking Chrome; do not hold the queue while
      // an asynchronous resource completes or asks for retirement.
      invariant(removals.length===epoch,'E_PAGE_AUTHORIZATION','权限已撤销');
      admission.assertDispatch();
      dispatched=true;
      const completion=Promise.resolve(invoke());completion.catch(()=>{});
      return {completion};
    });
    // Retirement only observes destruction; it never reauthorizes source.
    try{
      const desired=message.operation==='retire'?{candidate:null}:await ordered(async()=>{
        const current=await authorize();
        await admission.reserveInstalled({nonce:message.requestId,tabId:execution.tabId,
          documentId:execution.documentId,sourceHash:execution.sourceHash},
          {...current.grant,executionKey:execution.executionKey,receiptNonce:message.receiptNonce},{resource:true});
        reserved=true;return current;
      });
      const result=await preview.executeFrame({message,sender,candidate:desired.candidate,execution,
        onUnknown:()=>admission.blockInstalled(message.requestId)},authorize,dispatch);
      confirmed=true;
      if(message.operation==='retire'&&result.state==='retired')await admission.release({nonce:message.requestId,
        installedResource:{namespace,executionKey:execution.executionKey,receiptNonce:execution.receiptNonce,
          tabId:execution.tabId,documentId:execution.documentId}});
      return result;
    }catch(error){
      if(dispatched&&!confirmed)admission.blockInstalled(message.requestId);
      throw error;
    }finally{
      if(reserved)await admission.settleInstalled({nonce:message.requestId,dispatched,confirmed});
    }
  }

  const scrollConfigKey=key('config',namespace,SCROLL_CONFIG_PROGRAM_ID);
  const scrollSnapshot=record=>({value:structuredClone(record?.value??SCROLL_CONFIG_EMPTY),etag:record?.etag??'0'});
  const readScrollConfig=async()=>scrollSnapshot(await read(tx=>tx.get(PAGE_STORE,scrollConfigKey)));
  // USER_SCRIPT and the authenticated Side Panel write the SAME persistent CAS
  // record, with the same no-scope-widening and unknown-result semantics.
  async function persistScrollConfig(row,input,etag,epoch,sender){
    invariant(typeof etag==='string'&&etag.length<=128,'E_CONFIG_SCHEMA','缺少配置的版本校验值');
    const normalized=normalizeScrollConfig(input);
    const legacyPageWrite=sender===undefined&&!Object.hasOwn(input,'navigation');
    await requireSiteGrant(row);
    let writeAttempted=false;
    const commit=async tx=>{
      const current=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,SCROLL_CONFIG_PROGRAM_ID));
      invariant(current?.token===row.token&&current.manifestHash===row.manifestHash&&
        current.authorization?.installationId===row.authorization.installationId&&
        current.authorization?.generation===row.authorization.generation&&
        current.nativeState==='registered'&&!current.error&&active(current)&&
        permissionEpoch(row)===epoch,'E_PAGE_AUTHORIZATION','配置提交前安装权限已改变');
      const old=await tx.get(PAGE_STORE,scrollConfigKey);
      // Frozen Page sources only know {version,sites}. Omission must not erase
      // newer settings; explicit navigation keeps its normal replacement rules.
      const value=legacyPageWrite&&Object.hasOwn(old?.value??{},'navigation')?
        normalizeScrollConfig({...normalized,navigation:old.value.navigation}):normalized;
      for(const site of value.sites)invariant(scrollConfigScopeCovered(row.pageRules,site)||
        old?.value.sites.some(previous=>equal(previous,site)||
          !site.enabled&&equal({...previous,enabled:false},site)),
        'E_PAGE_AUTHORIZATION','该网站未获安装或升级审阅授权');
      if(old&&equal(old.value,value))return scrollSnapshot(old);
      invariant((old?.etag??'0')===etag,'E_CONFIG_CONFLICT',
        '网站规则已被其他窗口修改；请重新读取后合并，草稿仍保留');
      const record={tag:'page-config-v1',namespace,programId:SCROLL_CONFIG_PROGRAM_ID,
        etag:crypto.randomUUID(),value,updatedAt:clock.now()};
      writeAttempted=true;
      await tx.put(PAGE_STORE,record,scrollConfigKey);
      return scrollSnapshot(record);
    };
    let saved;
    try{
      saved=await (sender?scoped(sender,PAGE_WRITE,commit):
        storage.transaction([PAGE_STORE],PAGE_WRITE,commit));
    }catch(error){
      if(!writeAttempted&&['E_OWNER','E_PAGE_AUTHORIZATION','E_CONFIG_CONFLICT'].includes(error?.code))throw error;
      throw new FoundationError('E_CONFIG_UNKNOWN','配置写入结果未知；请只读核对，不要自动重试');
    }
    // After a possible commit, authorization/owner failures cannot prove that
    // nothing was written. Keep every confirmation failure behind one fence.
    try{
      const confirmed=await read(tx=>tx.get(PAGE_STORE,scrollConfigKey));
      invariant(confirmed?.etag===saved.etag&&equal(confirmed.value,saved.value),
        'E_CONFIG_UNKNOWN','配置写入后的持久化读回未知；不得当作成功');
      await requireSiteGrant(row);
      const check=tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId));
      const current=await (sender?scoped(sender,'readonly',check):read(check));
      invariant(current?.token===row.token&&current.authorization?.generation===row.authorization.generation&&
        active(current)&&permissionEpoch(row)===epoch,'E_PAGE_AUTHORIZATION','配置读回前安装权限已改变');
    }catch(error){
      throw new FoundationError('E_CONFIG_UNKNOWN','配置写入后的核验失败；请只读核对，不要自动重试');
    }
    return saved;
  }
  // Same native USER_SCRIPT broker, same persistent Page Authority; no page-facing
  // generic storage API. Exact execution nonce and document bind each request.
  async function handlePageConfig(message,sender) {
    const isWrite=message?.operation==='write';
    fields(message,isWrite?
      ['protocol','action','programId','operation','executionKey','receiptNonce','value','etag']:
      ['protocol','action','programId','operation','executionKey','receiptNonce']);
    invariant(message.protocol===PAGE_BOOT_PROTOCOL&&message.action==='page-config'&&
      ['read','write'].includes(message.operation)&&message.programId===SCROLL_CONFIG_PROGRAM_ID&&
      typeof message.executionKey==='string'&&message.executionKey.length<2048&&
      typeof message.receiptNonce==='string'&&message.receiptNonce.length>0&&message.receiptNonce.length<=128&&
      sender?.id===api.runtime.id&&sender.frameId===0&&typeof sender.documentId==='string'&&
      Number.isSafeInteger(sender.tab?.id)&&!sender.tab.incognito,
      'E_OWNER','配置请求必须来自原安装的顶层隔离执行文档');
    return ordered(async()=>{
      const execution=await read(tx=>tx.get(PAGE_STORE,message.executionKey));
      invariant(execution?.tag==='page-execution-v1'&&execution.namespace===namespace&&
        execution.programId===message.programId&&execution.executionKey===message.executionKey&&
        execution.receiptNonce===message.receiptNonce&&
        ['dispatched','completed'].includes(execution.state)&&
        execution.tabId===sender.tab.id&&execution.documentId===sender.documentId&&
        execution.browserSessionIncarnation===session,
        'E_PAGE_AUTHORIZATION','配置执行身份不匹配或已过期');
      const installKey=key(INSTALL_KEY_KIND,namespace,message.programId);
      const row=await read(tx=>tx.get(PAGE_STORE,installKey));
      invariant(row?.revision>=SCROLL_CONFIG_MIN_REVISION&&row.nativeState==='registered'&&
        active(row)&&row.manifestHash===execution.manifestHash&&row.sourceHash===execution.sourceHash&&
        row.authorization.installationId===execution.installationId&&
        row.authorization.generation===execution.grantGeneration,
        'E_PAGE_AUTHORIZATION','未批准此安装的可信配置能力');
      const epoch=permissionEpoch(row);
      await requireSiteGrant(row);
      const [tab,frames,desired]=await Promise.all([
        api.tabs.get(sender.tab.id),api.webNavigation.getAllFrames({tabId:sender.tab.id}),descriptor(row)]);
      const frame=frames?.find(f=>f.frameId===0&&f.documentId===sender.documentId);
      invariant(frame&&!frame.errorOccurred&&
        (!frame.documentLifecycle||frame.documentLifecycle==='active')&&
        tab?.url===frame.url&&!tab.pendingUrl&&!tab.incognito&&
        new URL(sender.url).origin===new URL(frame.url).origin&&
        installedURLMatches(row,frame.url),'E_DOCUMENT_STALE','网页已离开批准范围');
      const registered=await (await nativeAPI()).getScripts({ids:[row.nativeId]});
      invariant(registered.length===1&&nativeEqual(registered[0],desired.script),
        'E_PAGE_AUTHORIZATION','原生安装注册内容已经改变');
      invariant(permissionEpoch(row)===epoch,'E_PAGE_AUTHORIZATION',ACCESS_CHANGED);
      if(!isWrite)return readScrollConfig();
      return persistScrollConfig(row,message.value,message.etag,epoch);
    });
  }
  // Fixed, audited Side Panel operations: installed identity and native
  // registration remain authoritative. UI never receives an arbitrary evaluator.
  async function scrollHostInstall(request,sender){
    const row=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
      key(INSTALL_KEY_KIND,namespace,SCROLL_CONFIG_PROGRAM_ID)));
    invariant(request.programId===SCROLL_CONFIG_PROGRAM_ID&&
      row?.tag===PAGE_INSTALL_TAG&&row.manifestHash===request.manifestHash&&
      row.authorization?.installationId===request.installationId&&
      row.authorization?.generation===request.expectedGeneration,
      PAGE_REVISION_ERROR,'网站设置引用的安装身份已经改变');
    invariant(row.revision>=SCROLL_CONFIG_MIN_REVISION&&row.nativeState==='registered'&&
      active(row)&&!row.error,'E_PAGE_AUTHORIZATION','网站配置需要已启用并注册的安装');
    const epoch=permissionEpoch(row);
    await requireSiteGrant(row);
    const descriptorValue=await descriptor(row),native=await nativeAPI();
    const scripts=await native.getScripts({ids:[row.nativeId]});
    invariant(scripts.length===1&&nativeEqual(scripts[0],descriptorValue.script),
      'E_PAGE_AUTHORIZATION','原生安装注册内容发生变化');
    const current=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
      key(INSTALL_KEY_KIND,namespace,SCROLL_CONFIG_PROGRAM_ID)));
    await requireSiteGrant(row);
    invariant(current?.token===row.token&&current.manifestHash===row.manifestHash&&
      current.authorization?.installationId===row.authorization.installationId&&
      current.authorization?.generation===row.authorization.generation&&active(current)&&
      current.nativeState==='registered'&&!current.error&&permissionEpoch(row)===epoch,
      'E_PAGE_AUTHORIZATION','网站配置核验期间安装权限已改变');
    return row;
  }
  async function readScrollSiteConfig(request,sender){
    fields(request,['programId','manifestHash','installationId','expectedGeneration']);
    await scrollHostInstall(request,sender);
    return readScrollConfig();
  }
  async function saveScrollNavigationSettings(request,sender){
    fields(request,['programId','manifestHash','installationId','expectedGeneration','etag','navigation']);
    invariant(request.navigation&&typeof request.navigation==='object'&&!Array.isArray(request.navigation),
      'E_CONFIG_SCHEMA','导航设置必须是布尔选项对象');
    const row=await scrollHostInstall(request,sender),epoch=permissionEpoch(row);
    const before=await readScrollConfig();
    invariant(before.etag===request.etag,'E_CONFIG_CONFLICT','配置已被其他窗口修改，请读取并核对');
    // Older controls only send the fields they expose. Preserve the others under the same CAS.
    const navigation={...before.value.navigation,...request.navigation};
    return persistScrollConfig(row,{...before.value,navigation},request.etag,epoch,sender);
  }
  async function executeScrollSiteEditor(row,target,operation,payload,sender){
    const epoch=permissionEpoch(row);
    fields(target,['tabId','frameId','documentId','expectedUrl','expectedWindowId']);
    invariant(Number.isSafeInteger(target.tabId)&&target.tabId>=0&&
      target.frameId===0&&typeof target.documentId==='string'&&
      typeof target.expectedUrl==='string'&&Number.isSafeInteger(target.expectedWindowId),
      'E_SCHEMA','必须选择一个可核验的活动网页');
    const [tab,frames,selected]=await Promise.all([
      api.tabs.get(target.tabId),api.webNavigation.getAllFrames({tabId:target.tabId}),
      api.tabs.query({active:true,windowId:target.expectedWindowId})]);
    const frame=frames?.find(value=>value.frameId===0&&value.documentId===target.documentId);
    invariant(tab?.id===target.tabId&&tab.windowId===target.expectedWindowId&&
      tab.active===true&&tab.incognito===false&&tab.url===target.expectedUrl&&!tab.pendingUrl&&
      selected?.length===1&&selected[0]?.id===tab.id&&
      frame?.url===target.expectedUrl&&!frame.errorOccurred&&
      (!frame.documentLifecycle||frame.documentLifecycle==='active')&&
      installedURLMatches(row,frame.url),'E_DOCUMENT_STALE','当前页已改变或不在批准范围内');
    // Each open AI tab owns a different installed execution world. Never
    // assume the installation's lastExecution points to the active document.
    const execution=(await read(tx=>tx.all(PAGE_STORE)))
      .filter(entry=>entry?.tag==='page-execution-v1'&&entry.namespace===namespace&&
        entry.programId===row.programId&&entry.tabId===tab.id&&
        entry.documentId===frame.documentId)
      .sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0];
    invariant(execution?.state==='completed'&&execution.programId===row.programId&&
      execution.manifestHash===row.manifestHash&&
      execution.installationId===row.authorization.installationId&&
      execution.grantGeneration===row.authorization.generation&&
      execution.tabId===tab.id&&execution.documentId===frame.documentId&&
      execution.browserSessionIncarnation===session&&
      typeof execution.managedUI?.worldId==='string',
      'E_SCROLL_PAGE_NOT_READY','此网页尚未运行当前安装版本，请刷新目标网页后再试');
    invariant(['pick','validate','observe'].includes(operation),'E_SCHEMA','未知网页编辑操作');
    const method=operation;
    const js='(()=>{const editor=globalThis.__opendeskAiScrollEditorV1;'+
      'return editor?editor.'+method+'('+JSON.stringify(payload)+'):'+
      JSON.stringify(operation==='observe'?{state:'unavailable',reason:'DISPOSED'}:
        {state:'unavailable',ok:false,error:'网页编辑能力未运行'})+';})()';
    // Serialized with disable/revoke mutations; do NOT await the pointer
    // interaction while holding the Authority mutation queue.
    const pending=await ordered(async()=>{
      const latest=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
        key(INSTALL_KEY_KIND,namespace,SCROLL_CONFIG_PROGRAM_ID)));
      const currentExecution=await read(tx=>tx.get(PAGE_STORE,execution.executionKey));
      invariant(latest?.token===row.token&&latest.manifestHash===row.manifestHash&&
        latest.authorization?.generation===row.authorization.generation&&
        currentExecution?.state==='completed'&&
        currentExecution.managedUI?.worldId===execution.managedUI.worldId&&
        currentExecution.installationId===row.authorization.installationId&&
        currentExecution.grantGeneration===row.authorization.generation&&
        permissionEpoch(row)===epoch&&active(latest),
        'E_PAGE_AUTHORIZATION','网页点选前安装身份已变化');
      await requireSiteGrant(latest);
      const native=await nativeAPI();
      invariant(permissionEpoch(row)===epoch,'E_PAGE_AUTHORIZATION','网页操作派发前网站权限已撤销');
      const completion=Promise.resolve(native.execute({target:{tabId:tab.id,
        documentIds:[frame.documentId]},world:'USER_SCRIPT',
        worldId:execution.managedUI.worldId,js:[{code:js}]}));
      completion.catch(()=>{});
      return {completion};
    });
    const results=await pending.completion;
    invariant(Array.isArray(results)&&results.length===1&&results[0]?.frameId===0&&
      results[0]?.documentId===frame.documentId&&results[0]?.error===undefined,
      'E_SCROLL_PAGE_NOT_READY','目标网页未返回真实 USER_SCRIPT 执行结果');
    const current=await scrollHostInstall({
      programId:SCROLL_CONFIG_PROGRAM_ID,manifestHash:row.manifestHash,
      installationId:row.authorization.installationId,
      expectedGeneration:row.authorization.generation},sender);
    const confirmedExecution=await read(tx=>tx.get(PAGE_STORE,execution.executionKey));
    invariant(current.token===row.token&&confirmedExecution?.state==='completed'&&
      confirmedExecution.managedUI?.worldId===execution.managedUI.worldId&&
      confirmedExecution.installationId===row.authorization.installationId&&
      confirmedExecution.grantGeneration===row.authorization.generation&&permissionEpoch(row)===epoch,
      'E_PAGE_AUTHORIZATION','点选期间安装执行身份已发生变化');
    const [renewedTab,renewedFrames]=await Promise.all([
      api.tabs.get(target.tabId),api.webNavigation.getAllFrames({tabId:target.tabId})]);
    const selectedAgain=await api.tabs.query({active:true,windowId:target.expectedWindowId});
    invariant(renewedTab?.url===target.expectedUrl&&!renewedTab.pendingUrl&&
      renewedTab.active===true&&renewedTab.incognito===false&&renewedTab.windowId===target.expectedWindowId&&
      selectedAgain?.length===1&&selectedAgain[0]?.id===target.tabId&&
      renewedFrames?.some(value=>value.frameId===0&&
        value.documentId===target.documentId&&value.url===target.expectedUrl&&
        !value.errorOccurred&&(!value.documentLifecycle||value.documentLifecycle==='active')),
      'E_DOCUMENT_STALE','点选期间网页已经导航，不能采用旧结果');
    return results[0].result;
  }
  async function pickScrollSiteElement(request,sender){
    fields(request,['programId','manifestHash','installationId','expectedGeneration','target','field','mainSelector']);
    invariant(['main','scroller','messages','anchor'].includes(request.field)&&
      typeof request.mainSelector==='string'&&request.mainSelector.length<=256,
      'E_CONFIG_SCHEMA','点选字段或主区域选择器无效');
    const row=await scrollHostInstall(request,sender);
    const value=await executeScrollSiteEditor(row,request.target,'pick',
      {field:request.field,mainSelector:request.mainSelector},sender);
    invariant(value&&typeof value.state==='string','E_SCROLL_PAGE_NOT_READY','网页点选没有确定结果');
    if(value.state==='selected')invariant(typeof value.selector==='string'&&
      value.selector.length>0&&value.selector.length<=256,
      'E_CONFIG_SCHEMA','网页返回的 CSS 选择器无效');
    return value;
  }
  async function observeScrollSitePage(request,sender){
    scrollObservationFields(request,['programId','manifestHash','installationId','expectedGeneration','target']);
    scrollObservationFields(request.target,['tabId','frameId','documentId','expectedUrl','expectedWindowId']);
    const row=await scrollHostInstall(request,sender);
    return boundedScrollObservation(await executeScrollSiteEditor(row,request.target,'observe',{},sender));
  }
  async function saveScrollSiteRule(request,sender){
    fields(request,['programId','manifestHash','installationId','expectedGeneration','target','etag','editKey','rule'],
      ['programId','manifestHash','installationId','expectedGeneration','etag','editKey','rule']);
    invariant(request.editKey===null||
      typeof request.editKey==='string'&&request.editKey.length<=800,
      'E_CONFIG_SCHEMA','编辑目标无效');
    const row=await scrollHostInstall(request,sender),epoch=permissionEpoch(row);
    const before=await readScrollConfig();
    invariant(before.etag===request.etag,'E_CONFIG_CONFLICT','规则已被其他窗口修改，请读取并核对');
    const source=request.editKey===null?null:before.value.sites.find(r=>
      r.origin+'\n'+r.pathScope===request.editKey);
    invariant(request.editKey===null||source,'E_CONFIG_CONFLICT','原始规则已经改变');
    if(request.rule===null){
      invariant(source,'E_CONFIG_SCHEMA','删除必须指向已存在的规则');
      return persistScrollConfig(row,{...before.value,sites:before.value.sites.filter(r=>r!==source)},request.etag,epoch,sender);
    }
    const rule=normalizeScrollConfig({version:1,sites:[request.rule]}).sites[0];
    const key=rule.origin+'\n'+rule.pathScope;
    invariant(!before.value.sites.some(r=>r.origin+'\n'+r.pathScope===key&&r!==source),
      'E_CONFIG_CONFLICT','同一网站路径已经有规则');
    // Existing inert selectors are already reviewed data. Only an enabled
    // toggle may bypass a live DOM check, never an origin/path/selector edit.
    const management=source&&equal({...source,enabled:rule.enabled},rule);
    if(management&&rule.enabled)invariant(scrollConfigScopeCovered(row.pageRules,rule),
      'E_SCROLL_RESTORE_SCOPE','无法安全恢复：当前安装未授权完整网站路径，请先审阅并恢复安装范围');
    if(!management){
      fields(request.target,['tabId','frameId','documentId','expectedUrl','expectedWindowId']);
      let page;try{page=new URL(request.target.expectedUrl);}catch{}
      invariant(page&&rule.origin===page.origin&&scrollPathMatches(rule.pathScope,page.pathname),
        'E_CONFIG_SCOPE','请在目标网站的适用路径中保存');
      const verified=await executeScrollSiteEditor(row,request.target,'validate',rule,sender);
      invariant(verified?.ok===true,'E_CONFIG_DOM',verified?.error||'真实网页选择器未通过校验');
    }
    const next={...before.value,sites:[...before.value.sites.filter(r=>r!==source),rule]};
    return persistScrollConfig(row,next,request.etag,epoch,sender);
  }
  // Fixed, authenticated USER_SCRIPT dispatch: no caller-provided code or browser world.
  async function sendQueueOperation(request,sender){
    const operation=request?.operation,mutating=operation!=='snapshot';
    invariant(['snapshot','pause','resume','now','edit','remove','move'].includes(operation),
      'E_QUEUE_SCHEMA','未知队列操作');
    fields(request,mutating?
      ['operation','target','instance','revision','id',...(operation==='move'?['index']:[])]:
      ['operation','target']);
    const target=request.target;
    fields(target,['tabId','frameId','documentId','expectedUrl','expectedWindowId']);
    invariant(Number.isSafeInteger(target.tabId)&&target.tabId>=0&&target.frameId===0&&
      typeof target.documentId==='string'&&target.documentId.length>0&&target.documentId.length<=256&&
      typeof target.expectedUrl==='string'&&target.expectedUrl.length<=2048&&
      Number.isSafeInteger(target.expectedWindowId)&&target.expectedWindowId>=0,
      'E_QUEUE_SCHEMA','目标网页文档无效');
    if(mutating){
      invariant(typeof request.instance==='string'&&/^[A-Za-z0-9-]{1,128}$/.test(request.instance)&&
        Number.isSafeInteger(request.revision)&&request.revision>=0&&
        typeof request.id==='string'&&/^q[1-9]\d{0,8}$/.test(request.id),
        'E_QUEUE_SCHEMA','消息身份或队列版本无效');
      if(operation==='move')invariant(Number.isInteger(request.index)&&
        request.index>=0&&request.index<20,'E_QUEUE_SCHEMA','队列位置无效');
    }
    const row=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
      key(INSTALL_KEY_KIND,namespace,SEND_QUEUE_PROGRAM_ID)));
    invariant(row?.tag===PAGE_INSTALL_TAG&&row.programId===SEND_QUEUE_PROGRAM_ID&&
      admitsPinnedQueuePage(row)&&active(row)&&row.nativeState==='registered'&&!row.error,
      'E_QUEUE_PAGE_NOT_READY','网页队列需要安装和启用新版受信 USER_SCRIPT');
    const epoch=permissionEpoch(row);
    await requireSiteGrant(row);
    const [tab,frames,selected]=await Promise.all([
      api.tabs.get(target.tabId),api.webNavigation.getAllFrames({tabId:target.tabId}),
      api.tabs.query({active:true,windowId:target.expectedWindowId})]);
    const frame=frames?.find(value=>value.frameId===0&&value.documentId===target.documentId);
    invariant(tab?.id===target.tabId&&tab.windowId===target.expectedWindowId&&tab.active===true&&
      !tab.incognito&&!tab.pendingUrl&&tab.url===target.expectedUrl&&
      selected?.length===1&&selected[0].id===tab.id&&
      frame?.url===target.expectedUrl&&!frame.errorOccurred&&
      (!frame.documentLifecycle||frame.documentLifecycle==='active')&&
      new URL(target.expectedUrl).origin==='https://chatgpt.com'&&
      installedURLMatches(row,frame.url),'E_DOCUMENT_STALE','当前 ChatGPT 主文档已变化');
    const execution=(await read(tx=>tx.all(PAGE_STORE))).filter(value=>
      value?.tag==='page-execution-v1'&&value.namespace===namespace&&
      value.programId===SEND_QUEUE_PROGRAM_ID&&value.tabId===tab.id&&
      value.documentId===frame.documentId&&value.browserSessionIncarnation===session)
      .sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0];
    invariant(execution?.state==='completed'&&execution.manifestHash===row.manifestHash&&
      execution.sourceHash===row.sourceHash&&
      execution.installationId===row.authorization.installationId&&
      execution.grantGeneration===row.authorization.generation&&
      typeof execution.managedUI?.worldId==='string',
      'E_QUEUE_PAGE_NOT_READY','当前网页未执行获准的队列程序，请刷新后检查');
    const input={operation,...(mutating?{instance:request.instance,revision:request.revision,
      id:request.id,...(operation==='move'?{index:request.index}:{})}:{})};
    const js='(()=>{const fn=globalThis.__opendeskAiSendQueueV1;return typeof fn==="function"?'+
      'fn('+JSON.stringify(input)+'):'+
      JSON.stringify({status:'unavailable',reason:'队列程序尚未初始化'})+';})()';
    const launched=await ordered(async()=>{
      const latest=await scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
        key(INSTALL_KEY_KIND,namespace,SEND_QUEUE_PROGRAM_ID)));
      invariant(latest?.token===row.token&&latest.manifestHash===row.manifestHash&&
        latest.authorization?.generation===row.authorization.generation&&
        latest.nativeState==='registered'&&active(latest)&&permissionEpoch(latest)===epoch,
        'E_PAGE_AUTHORIZATION','队列授权或安装已发生改变');
      await requireSiteGrant(latest);
      const native=await nativeAPI(),desired=await descriptor(latest);
      const scripts=await native.getScripts({ids:[latest.nativeId]});
      invariant(scripts.length===1&&nativeEqual(scripts[0],desired.script),
        'E_PAGE_AUTHORIZATION','原生 USER_SCRIPT 注册身份不一致');
      // Re-read immediately before the native dispatch: the Side Panel can
      // switch tabs while a storage/permission/native read is pending. A
      // readback *after* executing would be too late to prevent the effect.
      const [dispatchTab,dispatchFrames,dispatchSelected]=await Promise.all([
        api.tabs.get(tab.id),api.webNavigation.getAllFrames({tabId:tab.id}),
        api.tabs.query({active:true,windowId:target.expectedWindowId})]);
      const dispatchFrame=dispatchFrames?.find(value=>value.frameId===0&&
        value.documentId===target.documentId);
      invariant(dispatchTab?.id===target.tabId&&
        dispatchTab.windowId===target.expectedWindowId&&dispatchTab.active===true&&
        dispatchTab.incognito===false&&!dispatchTab.pendingUrl&&
        dispatchTab.url===target.expectedUrl&&dispatchSelected?.length===1&&
        dispatchSelected[0]?.id===target.tabId&&
        dispatchFrame?.url===target.expectedUrl&&!dispatchFrame.errorOccurred&&
        (!dispatchFrame.documentLifecycle||dispatchFrame.documentLifecycle==='active')&&
        permissionEpoch(latest)===epoch,
        'E_DOCUMENT_STALE','队列操作前活动标签页或原文档已改变');
      const completion=Promise.resolve(native.execute({target:{tabId:tab.id,
        documentIds:[frame.documentId]},world:'USER_SCRIPT',
        worldId:execution.managedUI.worldId,js:[{code:js}]}));
      completion.catch(()=>{});
      return {completion};
    });
    let results;
    try{results=await launched.completion;}
    catch(error){
      if(mutating)throw new FoundationError(PAGE_UNKNOWN_ERROR,
        '队列操作回执未知，请读取最新状态，禁止自动重复');
      throw error;
    }
    invariant(Array.isArray(results)&&results.length===1&&results[0]?.frameId===0&&
      results[0]?.documentId===frame.documentId&&results[0]?.error===undefined,
      mutating?PAGE_UNKNOWN_ERROR:'E_QUEUE_PAGE_NOT_READY',
      '网页未返回有效的队列执行回执');
    const value=results[0].result;
    invariant(value&&typeof value==='object'&&
      ['ready','stale','unavailable','wrong-session'].includes(value.status)&&
      JSON.stringify(value).length<=48000,'E_QUEUE_RESULT','队列结果格式或长度无效');
    const [latest,afterTab,afterFrames,afterSelected]=await Promise.all([
      scoped(sender,'readonly',tx=>tx.get(PAGE_STORE,
        key(INSTALL_KEY_KIND,namespace,SEND_QUEUE_PROGRAM_ID))),
      api.tabs.get(tab.id),api.webNavigation.getAllFrames({tabId:tab.id}),
      api.tabs.query({active:true,windowId:target.expectedWindowId})]);
    invariant(latest?.token===row.token&&latest.manifestHash===row.manifestHash&&
      latest.authorization?.generation===row.authorization.generation&&
      latest.nativeState==='registered'&&active(latest)&&permissionEpoch(latest)===epoch&&
      afterTab?.id===target.tabId&&afterTab.windowId===target.expectedWindowId&&
      afterTab.url===target.expectedUrl&&!afterTab.pendingUrl&&afterTab.active===true&&
      afterSelected?.length===1&&afterSelected[0]?.id===target.tabId&&
      afterFrames?.some(value=>value.frameId===0&&value.documentId===frame.documentId&&
        value.url===target.expectedUrl&&!value.errorOccurred),
      'E_DOCUMENT_STALE','队列回执后网页或授权已变化');
    await requireSiteGrant(latest);
    return value;
  }
  function handleBoot(message,sender,source='page_auto',manualReceiptId=null,manualHostDocumentId=null){
    if(message?.action===PAGE_TASK_ACTION)return handlePageTaskBridge(message,sender);
    if(message?.action===APP_PAGE_ACTION)return handleAppPageBridge(message,sender);
    if(message?.action==='page-config')return handlePageConfig(message,sender);
    if(message?.action===PAGE_FRAME_ACTION)return frameBoot(message,sender);
    // A queued invocation keeps Chrome's original sender and bootstrap input,
    // never mutable references supplied by a later caller.
    message=structuredClone(message);sender=structuredClone(sender);
    const queuedAt=performance.now();
    const startupTimeline={schedulerClockOrigin:performance.timeOrigin,bootRequestQueuedAtMs:queuedAt,schedulerHintUsed:0};
    const failed=async error=>{
      // Chrome's User Scripts toggle does not necessarily emit permissions
      // onRemoved. A real access failure must durably suspend this installation
      // too. Forged markers, stale documents and ordinary source errors cannot
      // revoke another program. Do not re-enter this queue from reconcileOne.
      if(error.code==='E_USER_SCRIPTS_UNAVAILABLE'||error.code==='E_PAGE_ENVIRONMENT'||error.pageAccessLost===true)await ordered(async()=>{
        const changed=await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
          const row=(await tx.all(PAGE_STORE)).find(value=>value?.tag===PAGE_INSTALL_TAG&&value.namespace===namespace&&
            value.nativeId===message.nativeId&&value.token===message.token&&value.authorization?.status==='active');
          if(!row||isFixedQueue(row))return null;
          const revoked={...row,token:crypto.randomUUID().replaceAll('-',''),nativeState:'blocked',
            error:{code:error.code,message:error.code==='E_PAGE_ENVIRONMENT'?error.message:ACCESS_CHANGED},
            authorization:{...row.authorization,generation:row.authorization.generation+1,status:'suspended'}};
          await tx.put(PAGE_STORE,revoked,key(INSTALL_KEY_KIND,namespace,row.programId));return revoked;
        });
        if(changed)await reconcileOne(changed);
      });
      throw error;
    };
    invariant(executions.length<256,'E_QUOTA','页面启动等待队列已满');
    // Reserve FIFO position before asynchronous preparation can reorder arrivals.
    let hint;
    try{assertBootSender(message,sender);if(source!=='manual')hint=claimPreparation(message,sender);}
    catch(error){return Promise.reject(error);}
    // Never hold a pool permit while waiting for a hint from that same pool.
    const readyResult=value=>{
      if(source!=='page_auto')return {value};
      const {row,url,dependencyEpoch}=value;
      const specific=row.programId===SCROLL_CONFIG_PROGRAM_ID?scrollProgramUrlMatches(row.pageRules,url):
        pageProgramMatchesSpecificSite(row.pageRules,url);
      return {value,siteOrder:{url,dependencyEpoch,priority:specific?1:2}};
    };
    const ready=(async()=>{
      const value=await hint?.promise;
      if(value&&hint.valid()){
        const current=await bootInstallation(message);
        if(hint.valid()&&preparationIdentity(current)===hint.identity){startupTimeline.schedulerHintUsed=1;return readyResult(value);}
      }
      return readyResult(await prepare(()=>prepareBoot(message,sender,queuedAt,source)));
    })().catch(error=>({error}));
    return scheduleDocument(sender,async job=>{
      try{
        const prepared=await ready;if(prepared.error)throw prepared.error;
        return await boot(message,sender,source,manualReceiptId,manualHostDocumentId,prepared.value,job);
      }catch(error){return failed(error);}
    },{exclusive:source==='manual',owner:message.nativeId,preparation:ready,startupTimeline,automatic:source==='page_auto'});
  }
  // An authenticated first-party Developer click can ask the *same* installed
  // USER_SCRIPT executor for one explicit invocation. It never replays the
  // native bootstrap, changes a grant, or invents a page sender from UI input.
  async function runInstalledPageProgram(request,sender){
    request=structuredClone(request);
    fields(request,['programId','manifestHash','installationId','expectedGeneration','target']);
    const target=request.target;
    fields(target,['tabId','frameId','documentId','expectedUrl','expectedWindowId']);
    invariant(Number.isSafeInteger(target.tabId)&&target.tabId>=0&&target.frameId===0&&
      typeof target.documentId==='string'&&target.documentId.length>0&&target.documentId.length<=256&&
      typeof target.expectedUrl==='string'&&Number.isSafeInteger(target.expectedWindowId),
      'E_SCHEMA','手动运行必须指定当前可信网页文档');
    const row=await scoped(sender,'readonly',async tx=>tx.get(PAGE_STORE,
      key(INSTALL_KEY_KIND,namespace,request.programId)));
    invariant(row?.tag===PAGE_INSTALL_TAG&&row.manifestHash===request.manifestHash&&
      row.authorization?.installationId===request.installationId&&
      row.authorization?.generation===request.expectedGeneration,
      PAGE_REVISION_ERROR,'手动运行引用的安装身份或授权代数已改变');
    invariant(active(row),PAGE_PERMISSION_ERROR,'程序已停用或网站授权不可用');
    invariant(!isFixedQueue(row),'E_APP_PAGE_FIXED','此队列由固定网页入口接管');
    invariant(row.nativeState!=='waiting-user-scripts','E_PAGE_INSTALL_PENDING',
      '网页脚本已安装；注册尚未就绪。浏览器可运行用户脚本后，请刷新适用网页。');
    invariant(row.nativeState!=='activation-unconfirmed',PAGE_UNKNOWN_ERROR,
      '网页脚本的注册结果未确认；系统不会重新提交。');
    const [tab,frames]=await Promise.all([api.tabs.get(target.tabId),
      api.webNavigation.getAllFrames({tabId:target.tabId})]);
    const frame=frames?.find(value=>value.frameId===0&&value.documentId===target.documentId);
    invariant(tab?.id===target.tabId&&tab.windowId===target.expectedWindowId&&tab.active===true&&
      tab.incognito===false&&tab.url===target.expectedUrl&&!tab.pendingUrl&&
      frame?.url===target.expectedUrl&&!frame.errorOccurred&&
      (!frame.documentLifecycle||frame.documentLifecycle==='active'),
      'E_DOCUMENT_STALE','手动运行目标已不再是活动网页文档');
    const receiptId=crypto.randomUUID(),executionKey=
      key('execution',namespace,row.manifestHash,frame.documentId,receiptId);
    // Only the original Broker can synthesize these sender facts after its
    // Host + Chrome readbacks; an untrusted page cannot call this RPC.
    const frameSender={id:api.runtime.id,frameId:0,documentId:frame.documentId,
      url:frame.url,tab:{id:tab.id,incognito:false}};
    let response;
    try{
      response=await handleBoot({protocol:PAGE_BOOT_PROTOCOL,nativeId:row.nativeId,token:row.token},
        frameSender,'manual',receiptId,sender.documentId);
    }catch(error){
      const execution=await read(tx=>tx.get(PAGE_STORE,executionKey));
      if(execution?.source!=='manual'||execution.receiptId!==receiptId||
        !['failed','outcome-unknown'].includes(execution.state))throw error;
      return {receiptId,state:execution.state,error:{code:error.code||PAGE_UNKNOWN_ERROR,
        message:String(error.message||error)}};
    }
    return {...response,receiptId};
  }
  async function prepareAppPage(request,sender){
    fields(request,['tool']);await scoped(sender,'readonly',()=>{});
    const tool=await verifyAppPageTool(request.tool),pkg=tool.pageModule;
    if(pkg.siteAccess!=='per-document')await requireSiteGrant(pkg);
    await scoped(sender,'readonly',async tx=>{
      if(!await tx.get(PAGE_STORE,key('candidate',namespace,pkg.programId,pkg.revision)))return;
      const {candidate}=await dependencies.readStoredPageCandidate(namespace,pkg.programId,pkg.revision,tx);
      const manifest=candidate.manifest;
      invariant(candidate.sourceUtf8===pkg.sourceUtf8&&manifest.entryFormat===pkg.entryFormat&&
        equal(manifest.pageRules,pkg.pageRules)&&manifest.sourceProfile.importSourceUrl===null&&
        manifest.dependencyLockId===null&&!manifest.dependencyScope&&!manifest.compilation&&!candidate.authoring,
        'E_REQUEST_CONFLICT','网页模块的固定 Revision 已用于其他源码或规则；请使用新 Revision 重新打包，原安装与数据未改变');
      assertPageBuiltinIdentity(candidate.builtinIdentity,builtinIdentity(await loadBuiltin({runtime:api.runtime})));
    });
    const previous=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,pkg.programId)));
    // An older bootstrap which may have run must still pass native revocation
    // before replacement. The reviewed fixed source never needs to register.
    const noNativeCleanup=!previous||previous.nativeState==='waiting-user-scripts'||
      previous.tag===PAGE_UNINSTALL_TAG&&previous.nativeState==='disabled';
    if(!(noNativeCleanup&&usesFixedSendQueue(tool.id,pkg))&&!await deferrableNativeAPI()){
      invariant(noNativeCleanup,
        'E_APP_PAGE_REVOCATION_REQUIRES_USER_SCRIPTS','请先开启「允许用户脚本」，以核对旧版网页功能已撤销');
    }
    return {status:'prepared',toolId:tool.id,packageHash:await sidebarToolPackageHash(tool),programId:pkg.programId,sourceHash:pkg.sourceHash};
  }
  const appOwnerOf=request=>({toolId:request.toolId,packageHash:request.packageHash,installEpoch:request.installEpoch});
  const isFixedQueue=row=>usesFixedSendQueue(row?.appOwner?.toolId,row);
  const legacyQueueIds=['opendesk.chatgpt-send-queue','opendesk.ai-send-queue'];
  const fixedQueueReady=row=>isFixedQueue(row)&&active(row)&&!row.error&&
    ['waiting-user-scripts','registered','activation-unconfirmed'].includes(row.nativeState);
  // Keep the internal never-dispatched state for cleanup, but report the
  // intentional stop rather than prompting for an unused Chrome capability.
  const fixedQueueStopped=row=>row.enabled===false&&row.nativeState==='waiting-user-scripts'&&
    isFixedQueue(row)&&!row.error&&assertPageInstallAuthorization(row).status==='disabled';
  async function requireNativeDocumentAccess(tabId,documentId){
    // Chrome's site-wide block can deny scripting while permissions.contains
    // still reports the host grant and an existing content script stays alive.
    let results;
    try{results=await api.scripting.executeScript({target:{tabId,documentIds:[documentId]},
      world:'ISOLATED',func:()=>true});}
    catch{/* No exact Chrome receipt, no access. */}
    const result=results?.[0];
    invariant(results?.length===1&&result?.frameId===0&&result.documentId===documentId&&result.result===true,
      PAGE_PERMISSION_ERROR,'无法确认 Chrome 允许访问此网页，请检查扩展的网站访问权限');
  }
  async function assertAppPageDocument(row,target){
    const {tabId,documentId,expectedUrl,expectedWindowId}=target;
    const [tab,frames]=await Promise.all([api.tabs.get(tabId),api.webNavigation.getAllFrames({tabId})]);
    invariant(frames?.some(frame=>frame.frameId===0&&frame.documentId===documentId&&
      !frame.errorOccurred&&(!frame.documentLifecycle||frame.documentLifecycle==='active')&&frame.url===expectedUrl)&&
      !tab.incognito&&!tab.pendingUrl&&tab.url===expectedUrl&&tab.windowId===expectedWindowId,
      'E_DOCUMENT_STALE','网页文档已改变');
    invariant(installedURLMatches(row,expectedUrl),PAGE_PERMISSION_ERROR,
      '当前网页 URL 已离开安装范围或进入排除路径');
    // Withheld host access can leave executeScript pending. Reject a missing
    // document grant first, then still probe Chrome for site-level blocks.
    if(usesDocumentGrant(row))await requireSiteGrant(row,expectedUrl);
    await requireNativeDocumentAccess(tabId,documentId);
  }
  async function authorizeFixedQueue(message,sender){
    fields(message,['protocol','kind','url','token'],['protocol','kind','url']);
    const origin=fixedSendQueueOrigin(message.url);
    invariant(message.protocol===FIXED_QUEUE_PROTOCOL&&message.kind==='authorize'&&
      sender?.id===api.runtime.id&&sender.frameId===0&&typeof sender.documentId==='string'&&
      sender.userScriptWorldId===undefined&&
      Number.isSafeInteger(sender.tab?.id)&&!sender.tab.incognito&&
      origin!==null&&httpUrl(sender.url).origin===origin,
      'E_OWNER','固定队列需要真实顶层文档');
    const installKey=key(INSTALL_KEY_KIND,namespace,FIXED_QUEUE_PROGRAM_ID);
    const row=await read(tx=>tx.get(PAGE_STORE,installKey));
    invariant(fixedQueueReady(row)&&(!Object.hasOwn(message,'token')||message.token===row.token),
      'E_APP_PAGE_OWNER','固定队列未安装、已停用或授权已改变');
    const epoch=permissionEpoch(row);
    // The sender URL can still describe the injection route after pushState.
    // Match the requested URL against Chrome's live tab and exact document.
    await assertAppParent(row);await requireSiteGrant(row);await bootDocument(row,sender,message.url);
    await requireNativeDocumentAccess(sender.tab.id,sender.documentId);
    await read(async tx=>{
      const latest=await tx.get(PAGE_STORE,installKey);
      invariant(latest?.token===row.token&&fixedQueueReady(latest)&&permissionEpoch(row)===epoch,
        PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      for(const id of legacyQueueIds){
        const legacy=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,id));
        invariant(legacy?.tag!==PAGE_INSTALL_TAG||!active(legacy),
          'E_APP_PAGE_LEGACY_QUEUE','请先备份旧队列，再停用独立版发送队列。');
      }
      if(!Object.hasOwn(message,'token')){
        const receipts=await readPageRecords(tx,'execution');
        invariant(!receipts.some(receipt=>receipt.namespace===namespace&&
          (receipt.programId===FIXED_QUEUE_PROGRAM_ID||legacyQueueIds.includes(receipt.programId))&&
          receipt.tabId===sender.tab.id&&receipt.documentId===sender.documentId&&
          ['prepared','dispatched','completed','outcome-unknown','failed'].includes(receipt.state)),
          'E_APP_PAGE_RELOAD_REQUIRED','当前网页已启动旧版队列或结果未确认，请保留草稿并刷新网页');
      }
    });
    return {token:row.token,...(origin+'/'===DEEPSEEK_HOME_MATCH&&row.pageRules.matches.includes(DEEPSEEK_HOME_MATCH)?
      {deepSeekHome:true}:{})};
  }
  async function importAppPage(request,sender){
    fields(request,['toolId','packageHash','installEpoch']);await scoped(sender,'readonly',()=>{});
    const owner=appOwnerOf(request),tool=await readAppPageParent(api,owner,{requireEnabled:false});
    const previous=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,tool.pageModule.programId)));
    // Never revive or overwrite another parent incarnation, including same-source upgrades.
    if(previous?.tag===PAGE_UNINSTALL_TAG){
      assertPageInstallAuthorization(previous);
      invariant(previous.enabled===false&&previous.nativeState==='disabled'&&previous.authorization.status==='disabled',
        'E_PAGE_UNINSTALL_PENDING','旧网页功能的原生撤销尚未确认');
    }else if(previous)invariant(previous.appOwner&&equal(previous.appOwner,owner),'E_APP_PAGE_OWNER','Retire previous parent companion first');
    const baseline=previous?.tag===PAGE_UNINSTALL_TAG?null:previous;
    await importPageInstallPackage({package:tool.pageModule,expectedInstalledManifestHash:baseline?.manifestHash??null,
      expectedGeneration:baseline?.authorization?.generation??null},sender,owner);
    return {...await verifyAppPage(request,sender),status:'installed'};
  }
  async function verifyAppPage(request,sender){
    fields(request,['toolId','packageHash','installEpoch']);await scoped(sender,'readonly',()=>{});
    const owner=appOwnerOf(request),tool=await readAppPageParent(api,owner,{requireEnabled:false});
    const row=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,tool.pageModule.programId)));
    invariant(row?.appOwner&&equal(row.appOwner,owner)&&row.tag===PAGE_INSTALL_TAG,
      'E_APP_PAGE_OWNER','Companion installation missing or changed');
    const fixed=fixedQueueReady(row);
    if(fixed){await assertAppParent(row);await requireSiteGrant(row);}
    else if(isFixedQueue(row)&&row.authorization?.status==='suspended'){
      throw new FoundationError(PAGE_PERMISSION_ERROR,'队列授权已暂停，请在扩展中心检查或恢复网站访问');
    }else if(row.enabled&&row.authorization?.status==='suspended'&&row.error?.code===PAGE_PERMISSION_ERROR){
      throw new FoundationError(PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
    }
    else if(row.nativeState==='waiting-user-scripts'){
      invariant(row.enabled?active(row):row.authorization?.status==='disabled',
        'E_PAGE_INSTALLATION','Companion deferred authorization unverified');
      if(row.enabled)await requireSiteGrant(row);
    }else if(row.nativeState==='activation-unconfirmed'&&active(row)&&!row.error){
      await requireSiteGrant(row);
      throw new FoundationError('E_APP_PAGE_ACTIVATION_REQUIRED','网页功能注册结果待检查');
    }else{
      const desired=await descriptor(row);
      const scripts=await (await nativeAPI()).getScripts({ids:[row.nativeId]});
      if(row.enabled){
        invariant(active(row)&&row.nativeState==='registered'&&!row.error&&scripts.length===1&&nativeEqual(scripts[0],desired.script),
          'E_PAGE_INSTALLATION','Companion native registration unverified');await requireSiteGrant(row);
      }else invariant(row.authorization?.status==='disabled'&&!scripts.length&&(row.nativeState==='disabled'||
        row.nativeState==='blocked'&&['E_USER_SCRIPTS_UNAVAILABLE','E_USER_SCRIPTS_NATIVE','E_BUILTIN_VERSION_UNAVAILABLE'].includes(row.error?.code)),
        'E_PAGE_INSTALLATION','Companion disable not confirmed');
    }
    await readAppPageParent(api,owner,{requireEnabled:row.enabled});
    await scoped(sender,'readonly',async tx=>{
      const latest=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId));
      invariant(latest?.token===row.token&&latest.authorization?.generation===row.authorization.generation&&
        latest.nativeState===row.nativeState,'E_PAGE_INSTALLATION','Companion changed during verification');
    });
    return {status:'verified',appOwner:owner,programId:row.programId,manifestHash:row.manifestHash,
      sourceHash:row.sourceHash,nativeState:fixed?'fixed':fixedQueueStopped(row)?'disabled':row.nativeState,
      ready:fixed||row.nativeState!=='waiting-user-scripts'};
  }
  async function checkAppPage(request,sender,target){
    fields(request,['toolId','packageHash','installEpoch']);
    return ordered(async()=>{
      await scoped(sender,'readonly',()=>{});
      const owner=appOwnerOf(request),tool=await readAppPageParent(api,owner);
      const row=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,tool.pageModule.programId)));
      invariant(row?.tag===PAGE_INSTALL_TAG&&equal(row.appOwner,owner),'E_APP_PAGE_OWNER','Companion installation missing or changed');
      if(!fixedQueueReady(row)&&active(row)){
        if(deferredRegistration(row))await reconcileDeferredPage(row,sender,target);
        else if(row.nativeState==='blocked'){
          if(target){
            await assertAppPageDocument(row,target);
            if(usesDocumentGrant(row))await requireSiteGrant(row,target.expectedUrl);
          }
          await reconcileOne(row);
        }else if(switchUnverified.has(row.programId)){
          if(target){
            await assertAppPageDocument(row,target);
            if(usesDocumentGrant(row))await requireSiteGrant(row,target.expectedUrl);
          }
          await reconcileSwitchUnverified(row);
        }
      }
      return verifyAppPage(request,sender);
    });
  }
  async function synchronizeAppPages(request={},sender){
    fields(request,['toolId'],[]);if(sender)await scoped(sender,'readonly',()=>{});
    return ordered(async()=>{
      const {installed,executions,cleanup}=await read(async tx=>{
        const records=[...await readPageRecords(tx,'installed'),...await readPageRecords(tx,'cleanup')].filter(row=>
          row.namespace===namespace&&row.appOwner&&(!request.toolId||row.appOwner.toolId===request.toolId));
        const installed=records.filter(row=>row.tag===PAGE_INSTALL_TAG);
        const executions=!preview.retireInstalled&&installed.some(row=>row.enabled===false&&row.managedCleanup==null)
          ?await readPageRecords(tx,'execution'):[];
        return {installed,executions,cleanup:records.filter(cleanupOnly)};
      }),retired=[],cleanupPending=[],revocationPending=[];
      for(const row of cleanup){
        if(row.managedCleanup&&row.managedCleanup.state!=='retired')cleanupPending.push(row.programId);
        if(row.enabled!==false||row.nativeState!=='disabled'||row.authorization?.status!=='disabled')
          revocationPending.push(row.programId);
      }
      for(const previous of installed){
        if(previous.nativeState==='waiting-user-scripts'){
          try{await assertAppParent(previous,{requireEnabled:false});continue;}
          catch(error){if(error.code!=='E_APP_PAGE_OWNER')throw error;}
          // This state precedes every native dispatch; remove only this exact
          // obsolete grant, even if Chrome's API is still unavailable.
          await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
            const id=key(INSTALL_KEY_KIND,namespace,previous.programId),current=await tx.get(PAGE_STORE,id);
            invariant(current?.token===previous.token&&current.nativeState==='waiting-user-scripts',
              PAGE_REVISION_ERROR,'Companion changed during cleanup');
            await tx.delete(PAGE_STORE,id);
          });
          retired.push(previous.programId);continue;
        }
        let parentMismatch=false;
        try{await assertAppParent(previous,{requireEnabled:previous.enabled!==false});}
        catch(error){
          if(error?.code==='E_APP_PAGE_OWNER')parentMismatch=true;
          else throw error;
        }
        if(!parentMismatch){
          if(previous.enabled!==false)continue;
          // A queued wake after a disabled parent update must retain its inert
          // companion. Disabled flags alone cannot prove native/resource cleanup.
          let validDisabled=false;
          try{
            assertPageInstallAuthorization(previous);
            validDisabled=previous.authorization.status==='disabled'&&(!previous.error||
              ['E_USER_SCRIPTS_UNAVAILABLE','E_USER_SCRIPTS_NATIVE','E_BUILTIN_VERSION_UNAVAILABLE'].includes(previous.error?.code))&&
              (previous.nativeState==='disabled'||Boolean(previous.error)&&previous.nativeState==='blocked');
          }catch{}
          if(validDisabled){
            let scripts=null;
            try{scripts=await (await nativeAPI()).getScripts({ids:[previous.nativeId]});}
            catch{revocationPending.push(previous.programId);cleanupPending.push(previous.programId);continue;}
            if(!scripts.length){
              try{
                const cleanup=preview.retireInstalled
                  ?await preview.retireInstalled(previous,{includeCurrent:true,observeOnly:true})
                  :previous.managedCleanup??{state:executions.some(execution=>execution?.tag==='page-execution-v1'&&
                    execution.namespace===namespace&&execution.programId===previous.programId&&
                    execution.installationId===previous.authorization.installationId)?'unknown':'retired'};
                if(cleanup.state!=='retired')cleanupPending.push(previous.programId);
              }catch{cleanupPending.push(previous.programId);}
              // The exact parent's intentional disabled grant stays installed.
              // Unobserved DOM disposal does not restore or revoke that grant.
              continue;
            }
          }
        }
        const row={...previous,enabled:false,token:crypto.randomUUID().replaceAll('-',''),nativeState:'pending',
          authorization:{...previous.authorization,generation:previous.authorization.generation+1,status:'disabled'}};
        await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
          const current=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId));
          invariant(current?.token===previous.token,PAGE_REVISION_ERROR,'Companion changed during cleanup');
          await tx.put(PAGE_STORE,row,key(INSTALL_KEY_KIND,namespace,row.programId));
        });
        await reconcileOne(row);
        const after=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId)));
        let revoked=false;
        if(after?.token===row.token&&after.enabled===false&&after.nativeState==='disabled'&&
          after.authorization?.status==='disabled'&&!after.error)try{
          revoked=(await (await nativeAPI()).getScripts({ids:[row.nativeId]})).length===0;
        }catch{/* A failed native read cannot attest revocation. */}
        if(!revoked){
          revocationPending.push(row.programId);cleanupPending.push(row.programId);continue;
        }
        const pending=Boolean(after.managedCleanup&&after.managedCleanup.state!=='retired');
        await storage.transaction([PAGE_STORE],PAGE_WRITE,async tx=>{
          const current=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId));
          invariant(current?.tag===PAGE_INSTALL_TAG&&current.token===row.token&&current.enabled===false&&
            current.nativeState==='disabled'&&current.authorization?.status==='disabled'&&
            current.authorization?.installationId===row.authorization.installationId&&
            current.authorization?.generation===row.authorization.generation,
            PAGE_REVISION_ERROR,'旧网页功能的撤销身份已改变');
          if(pending)await tx.put(PAGE_STORE,{...current,tag:PAGE_UNINSTALL_TAG,uninstalledAt:clock.now()},
            key(INSTALL_KEY_KIND,namespace,row.programId));
          else await tx.delete(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,row.programId));
        });
        if(pending)cleanupPending.push(row.programId);else retired.push(row.programId);
      }
      return {status:'synchronized',retired,cleanupPending:[...new Set(cleanupPending)],
        revocationPending:[...new Set(revocationPending)]};
    });
  }
  // This validator is shared by the Page message boundary and original Host
  // approval/Run fences. Its identity is loaded from the installed execution,
  // never supplied as a Host or an authorization flag by a webpage.
  async function assertPageTaskSourceInTransaction(tx,source){
    invariant(source?.namespace===namespace&&source.browserSessionIncarnation===session,'E_PAGE_AUTHORIZATION');
    const row=await tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,source.programId));
    const execution=await tx.get(PAGE_STORE,source.executionKey);
    invariant(row&&active(row)&&!row.appOwner&&row.nativeState==='registered'&&!row.error&&
      row.token===source.installationToken&&row.revision===source.revision&&
      row.manifestHash===source.manifestHash&&row.sourceHash===source.sourceHash&&
      row.authorization.installationId===source.installationId&&row.authorization.generation===source.generation&&
      row.delegatedTasks?.length&&equal(row.delegatedTasks,source.delegatedTasks)&&
      permissionEpoch(row)===(source.authorityInstance===taskAuthorityInstance?source.permissionEpoch:0)&&
      execution?.tag==='page-execution-v1'&&execution.namespace===namespace&&
      execution.programId===row.programId&&execution.executionKey===source.executionKey&&
      execution.receiptNonce===source.receiptNonce&&execution.managedUI?.worldId===source.worldId&&
      ['dispatched','completed'].includes(execution.state)&&execution.browserSessionIncarnation===session&&
      execution.installationToken===row.token&&execution.installationId===source.installationId&&
      execution.grantGeneration===source.generation&&execution.manifestHash===row.manifestHash&&
      execution.sourceHash===row.sourceHash&&execution.tabId===source.tabId&&
      execution.documentId===source.documentId&&source.frameId===0,'E_PAGE_AUTHORIZATION','Installed Page task source expired');
    return row;
  }
  async function assertPageTaskSource(source){
    const row=await read(tx=>assertPageTaskSourceInTransaction(tx,source));
    await requireSiteGrant(row);
    const [tab,frames,desired]=await Promise.all([api.tabs.get(source.tabId),
      api.webNavigation.getAllFrames({tabId:source.tabId}),descriptor(row)]);
    const frame=frames?.find(item=>item.frameId===0&&item.documentId===source.documentId);
    invariant(frame&&!frame.errorOccurred&&(!frame.documentLifecycle||frame.documentLifecycle==='active')&&
      !tab.incognito&&!tab.pendingUrl&&tab.url===frame.url&&frame.url===source.url&&
      tab.windowId===source.windowId&&installedURLMatches(row,frame.url),
      'E_DOCUMENT_STALE','Original Page task document changed');
    invariant(equal(readPageTaskDelegations(desired.candidate.sourceUtf8),row.delegatedTasks),'E_PAGE_TASK_SCOPE');
    const scripts=await (await nativeAPI()).getScripts({ids:[row.nativeId]});
    invariant(scripts.length===1&&nativeEqual(scripts[0],desired.script),'E_PAGE_AUTHORIZATION','Native Page registration changed');
    await read(tx=>assertPageTaskSourceInTransaction(tx,source));
    return true;
  }
  async function handlePageTaskBridge(message,sender){
    fields(message,['protocol','action','programId','executionKey','receiptNonce','worldId','operation','payload']);
    invariant(message.protocol===PAGE_BOOT_PROTOCOL&&sender?.id===api.runtime.id&&sender.frameId===0&&
      typeof sender.documentId==='string'&&Number.isSafeInteger(sender.tab?.id)&&!sender.tab.incognito&&
      ['request','read','restore'].includes(message.operation)&&typeof onPageTask==='function',
      'E_OWNER','Page task requests require the original installed USER_SCRIPT sender');
    const row=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,message.programId)));
    invariant(row?.delegatedTasks?.length&&!row.appOwner,'E_PAGE_TASK_SCOPE');
    const [tab,frames]=await Promise.all([api.tabs.get(sender.tab.id),api.webNavigation.getAllFrames({tabId:sender.tab.id})]);
    const frame=frames?.find(item=>item.frameId===0&&item.documentId===sender.documentId);
    invariant(frame&&httpUrl(frame.url).origin===httpUrl(sender.url).origin,'E_DOCUMENT_STALE');
    const source={namespace,programId:row.programId,revision:row.revision,manifestHash:row.manifestHash,
      sourceHash:row.sourceHash,installationId:row.authorization?.installationId,generation:row.authorization?.generation,
      installationToken:row.token,executionKey:message.executionKey,receiptNonce:message.receiptNonce,worldId:message.worldId,
      browserSessionIncarnation:session,authorityInstance:taskAuthorityInstance,permissionEpoch:permissionEpoch(row),
      tabId:sender.tab.id,frameId:0,documentId:sender.documentId,url:frame.url,windowId:tab.windowId,
      delegatedTasks:structuredClone(row.delegatedTasks)};
    invariant(sender.userScriptWorldId===undefined||sender.userScriptWorldId===source.worldId,'E_PAGE_AUTHORIZATION');
    await assertPageTaskSource(source);
    return onPageTask({operation:message.operation,payload:structuredClone(message.payload)},source);
  }
  async function appExecution(row,executionKey,receiptNonce,target,{senderUrl,onPhase}={}){
    const perDocument=usesDocumentGrant(row);
    const epoch=perDocument?permissionEpoch(row,senderUrl??target.expectedUrl):null;
    if(!perDocument)await requireSiteGrant(row);
    onPhase?.('GrantMs');
    const installKey=key(INSTALL_KEY_KIND,namespace,row.programId);
    const [current,execution]=await read(tx=>Promise.all([
      tx.get(PAGE_STORE,installKey),tx.get(PAGE_STORE,executionKey)
    ]));
    invariant(current?.token===row.token&&!isFixedQueue(current)&&active(current)&&current.nativeState==='registered'&&!current.error&&
      execution?.tag==='page-execution-v1'&&execution.namespace===namespace&&execution.programId===row.programId&&
      execution.executionKey===executionKey&&execution.receiptNonce===receiptNonce&&
      ['dispatched','completed'].includes(execution.state)&&execution.browserSessionIncarnation===session&&
      !appExecutionRetired(execution)&&
      execution.installationToken===row.token&&execution.installationId===row.authorization.installationId&&
      execution.grantGeneration===row.authorization.generation&&execution.manifestHash===row.manifestHash&&
      execution.sourceHash===row.sourceHash&&typeof execution.managedUI?.worldId==='string'&&
      execution.tabId===target.tabId&&execution.documentId===target.documentId,
      'E_PAGE_AUTHORIZATION','Companion execution expired');
    invariant(!perDocument||!execution.siteGrantRevoked,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
    onPhase?.('ExecutionReadMs');
    // Frozen material cannot grant access. In this path the parent is checked
    // fresh after native registration, before each private read/return and
    // before any write or Sidebar dispatch.
    const [tab,frames,desired]=await Promise.all([api.tabs.get(target.tabId),api.webNavigation.getAllFrames({tabId:target.tabId}),
      material(row.programId,row.revision).then(fixed=>describeFrozenMaterial(row,fixed))]);
    const frame=frames?.find(frame=>frame.frameId===0&&frame.documentId===target.documentId);
    // Chrome's Sender retains the injection URL across same-document history.
    // Bridge calls bind its origin to the current exact frame; Sidebar calls
    // continue to require the exact URL supplied by the trusted Host.
    invariant(frame&&!frame.errorOccurred&&(!frame.documentLifecycle||frame.documentLifecycle==='active')&&
      !tab.incognito&&!tab.pendingUrl&&tab.url===frame.url&&
      (senderUrl===undefined?frame.url===target.expectedUrl:httpUrl(frame.url).origin===httpUrl(senderUrl).origin)&&
      (target.expectedWindowId===undefined||tab.windowId===target.expectedWindowId)&&installedURLMatches(row,frame.url),
      'E_DOCUMENT_STALE','Companion document changed');
    invariant(!perDocument||execution.sitePermission===documentGrant(frame.url),
      'E_PAGE_AUTHORIZATION','Companion origin changed');
    onPhase?.('TargetAndDescriptorMs');
    const scripts=await readNativeUserScripts(api,{ids:[row.nativeId]});
    invariant(scripts.length===1&&nativeEqual(scripts[0],desired.script),'E_PAGE_AUTHORIZATION','Native companion changed');
    onPhase?.('NativeRegistrationMs');
    const parent=await assertAppParent(row);
    onPhase?.('ParentMs');
    if(perDocument){
      await requireSiteGrant(row,frame.url);
      await requireNativeDocumentAccess(target.tabId,target.documentId);
    }
    const [latest,liveExecution]=await read(tx=>Promise.all([
      tx.get(PAGE_STORE,installKey),perDocument?tx.get(PAGE_STORE,executionKey):null
    ]));
    invariant(latest?.token===row.token&&active(latest)&&latest.nativeState==='registered'&&!latest.error,
      'E_PAGE_AUTHORIZATION','Companion changed during authorization');
    invariant(!perDocument||(liveExecution?.receiptId===execution.receiptId&&!liveExecution.siteGrantRevoked),
      PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
    const assertCurrent=()=>{
      if(!perDocument)return;
      invariant(![...pendingSiteRemovals].some(removed=>removed.origins.includes(execution.sitePermission)),
        PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      invariant(permissionEpoch(row,frame.url)===epoch,'E_APP_PAGE_SITE_RECHECK',ACCESS_CHANGED);
    };
    assertCurrent();
    onPhase?.('FinalInstallReadMs');
    return {execution,parent,assertCurrent};
  }
  async function handleAppPageBridge(message,sender){
    fields(message,['protocol','action','programId','executionKey','receiptNonce','worldId','operation','payload']);
    invariant(message.protocol===PAGE_BOOT_PROTOCOL&&sender?.id===api.runtime.id&&sender.frameId===0&&
      typeof sender.documentId==='string'&&typeof sender.url==='string'&&Number.isSafeInteger(sender.tab?.id)&&!sender.tab.incognito,
      'E_OWNER','Companion requires original USER_SCRIPT sender');
    const storageRead=message.operation==='storage.get'||message.operation==='readContext';
    const job=storageRead&&[...runningJobs].find(job=>job.documentKey===documentKey(sender)&&
      job.executionKey===message.executionKey&&job.receiptNonce===message.receiptNonce);
    const timeline=job?.startupTimeline;
    const measure=(prefix,startedAt)=>{
      if(!timeline)return;
      return name=>{
        const now=performance.now(),key='appStartup'+prefix+name;
        timeline[key]=(timeline[key]??0)+now-startedAt;startedAt=now;
      };
    };
    const phase=measure('Storage',performance.now());
    const row=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,message.programId)));
    invariant(row?.appOwner,'E_APP_PAGE_OWNER','Missing companion');
    phase?.('OwnerReadMs');
    let authorizations=0;
    let assertCurrent;
    const authorize=async()=>{
      const {execution,parent,assertCurrent:check}=await appExecution(row,message.executionKey,message.receiptNonce,
        {tabId:sender.tab.id,documentId:sender.documentId},
        {senderUrl:sender.url,onPhase:measure(++authorizations===1?'BeforeRead':'BeforeReturn',performance.now())});
      invariant(message.worldId===execution.managedUI.worldId&&
        (sender.userScriptWorldId===undefined||sender.userScriptWorldId===message.worldId),
        'E_PAGE_AUTHORIZATION','Companion world changed');
      (assertCurrent=check)();
      return parent;
    };
    // Read operations authorize before private storage and again before return.
    // Other operations retain authorization before lock admission or rejection.
    if(!storageRead){
      await authorize();
      if(message.operation==='authorize'){assertCurrent();return {ready:true};}
    }
    return appPageStorage({api,owner:row.appOwner,operation:message.operation,payload:message.payload,authorize,
      ...(usesDocumentGrant(row)?{assertCurrent:()=>assertCurrent()}:{}),
      ...(storageRead?{authorizeReadParent:authorize}:{}),onPhase:phase});
  }
  async function requestAppPage(request,sender){
    fields(request,['toolId','packageHash','installEpoch','target','operation','payload']);
    const owner=appOwnerOf(request);
    fields(request.target,['tabId','frameId','documentId','expectedUrl','expectedWindowId']);
    invariant(request.target.frameId===0&&typeof request.operation==='string'&&
      /^[a-zA-Z][a-zA-Z0-9._-]{0,79}$/.test(request.operation),'E_SCHEMA','Invalid companion request');
    invariant(new TextEncoder().encode(canonical(request.payload)).byteLength<=32768,'E_LIMIT','Companion request too large');
    let receipt;
    try{receipt=await verifyAppPage(owner,sender);}
    catch(error){
      const tool=await readAppPageParent(api,owner,{requireEnabled:false});
      const row=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,tool.pageModule.programId)));
      if(!(row?.tag===PAGE_INSTALL_TAG&&equal(row.appOwner,owner)&&!isFixedQueue(row)&&active(row)&&
        (row.nativeState==='blocked'||switchUnverified.has(row.programId))))throw error;
      receipt=await checkAppPage(owner,sender,request.target);
    }
    if(receipt.nativeState==='waiting-user-scripts')
      receipt=await checkAppPage(owner,sender,request.target);
    await readAppPageParent(api,owner);
    if(receipt.nativeState==='fixed'){
      invariant(request.operation==='queue.status'&&equal(request.payload,{}),'E_CAPABILITY','固定队列仅提供网页状态');
      const target=request.target;
      const installKey=key(INSTALL_KEY_KIND,namespace,FIXED_QUEUE_PROGRAM_ID);
      const row=await read(tx=>tx.get(PAGE_STORE,installKey));
      invariant(fixedQueueReady(row)&&equal(row.appOwner,owner)&&row.manifestHash===receipt.manifestHash,
        'E_APP_PAGE_OWNER','固定队列未安装、已停用或授权已改变');
      const epoch=permissionEpoch(row);
      const revalidate=async()=>{
        invariant(fixedSendQueueOrigin(target.expectedUrl)!==null,'E_DOCUMENT_STALE','固定队列网页已改变');
        await assertAppPageDocument(row,target);
        await assertAppParent(row);
        await requireSiteGrant(row);
        await scoped(sender,'readonly',async tx=>{
          const latest=await tx.get(PAGE_STORE,installKey);
          invariant(latest?.token===row.token&&fixedQueueReady(latest),PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
        });
        invariant(permissionEpoch(row)===epoch,PAGE_PERMISSION_ERROR,ACCESS_CHANGED);
      };
      await revalidate();
      let response;
      try{response=await api.tabs.sendMessage(target.tabId,{protocol:FIXED_QUEUE_PROTOCOL,kind:'status',
        url:target.expectedUrl},{documentId:target.documentId});}
      catch{throw new FoundationError('E_APP_PAGE_RELOAD_REQUIRED','请保留草稿并刷新当前网页，加载固定网页队列');}
      invariant(response!=null,'E_QUEUE_STATUS_PENDING','网页队列尚未回应状态检查');
      invariant(response?.ok===true,response?.code??'E_PAGE_AUTHORIZATION',response?.message??'网页队列尚未就绪');
      await revalidate();
      return response.data;
    }
    invariant(receipt.nativeState!=='waiting-user-scripts','E_APP_PAGE_ACTIVATION_REQUIRED',
      'Open Extensions → Web features to check the companion page module after enabling Chrome user scripts.');
    invariant(receipt.ready&&receipt.nativeState==='registered','E_PAGE_AUTHORIZATION','Companion is not registered');
    const row=await read(tx=>tx.get(PAGE_STORE,key(INSTALL_KEY_KIND,namespace,'app.'+request.toolId)));
    const executions=await read(tx=>tx.all(PAGE_STORE));
    const documentExecutions=executions.filter(value=>value?.tag==='page-execution-v1'&&value.programId===row.programId&&
      value.installationToken===row.token&&value.documentId===request.target.documentId&&value.tabId===request.target.tabId);
    const dispatchedExecutions=documentExecutions.filter(value=>['dispatched','completed'].includes(value.state));
    const sessionExecutions=dispatchedExecutions.filter(value=>value.browserSessionIncarnation===session);
    // A successful disposal keeps the original execution receipt as history.
    // Uncertain disposal must still prevent choosing between competing worlds.
    const matches=sessionExecutions.filter(value=>!appExecutionRetired(value));
    // A surviving page may retain a previous browser session's bridge. Never
    // reauthorize or re-execute it: a normal page reload establishes a new document.
    invariant(sessionExecutions.length!==0||dispatchedExecutions.length===0,'E_APP_PAGE_RELOAD_REQUIRED',
      'Page module belongs to an earlier browser session. Save your work, wait for ongoing actions to finish, then reload the webpage.');
    if(documentExecutions.length===0){
      await assertAppPageDocument(row,request.target);
      throw new FoundationError('E_APP_PAGE_NOT_READY',
        'The web feature has not started in this tab. If it does not appear, save your work and reload the webpage.');
    }
    invariant(matches.length===1,'E_PAGE_AUTHORIZATION','No unique live companion execution');
    const execution=matches[0];
    const {assertCurrent}=await appExecution(row,execution.executionKey,execution.receiptNonce,request.target);
    const native=await nativeAPI();
    assertCurrent(); // No await between the last site fence and native dispatch.
    let results;
    try{results=await native.execute({target:{tabId:request.target.tabId,documentIds:[request.target.documentId]},
      ...(row.pageRules.runAt==='document_end'?{injectImmediately:true}:{}),
      world:'USER_SCRIPT',worldId:execution.managedUI.worldId,
      js:[{code:appPageDispatchSource(execution.receiptNonce,request.operation,request.payload)}]});}
    catch(cause){throw new FoundationError(PAGE_UNKNOWN_ERROR,'Companion request outcome unknown; do not replay: '+String(cause.message||cause));}
    invariant(results?.length===1&&results[0].frameId===0&&results[0].documentId===request.target.documentId&&
      results[0].error===undefined,'E_EFFECT_UNKNOWN','Companion result unknown; do not replay');
    const latest=await appExecution(row,execution.executionKey,execution.receiptNonce,request.target);
    latest.assertCurrent();
    invariant(new TextEncoder().encode(canonical(results[0].result)).byteLength<=131072,'E_LIMIT','Companion result too large');
    return results[0].result;
  }
  return Object.freeze({prepareAppPage,importAppPage,verifyAppPage,checkAppPage,synchronizeAppPages,requestAppPage,importPageInstallPackage,prepareScrollSitePackage,verifyPageCandidate,makePageAvailable,installPageProgram,setInstalledPageEnabled,uninstallPageProgram,
    listPagePrograms,checkInstalledPage,runInstalledPageProgram,sendQueueOperation,readScrollSiteConfig,pickScrollSiteElement,observeScrollSitePage,saveScrollSiteRule,saveScrollNavigationSettings,recoverExecutions,reconcile,observeManagedCleanup,revokePermissions,handleBoot,hintPreparation,invalidatePreparation,
    assertPageTaskSource,assertPageTaskSourceInTransaction,authorizeFixedQueue,invalidateHistoryRoute});
}
