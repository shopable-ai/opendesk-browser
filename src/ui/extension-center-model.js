import {scrollNavigationText} from '../../projects/ai-scroll-navigation/trusted/host-localization.js';
import {extensionCenterText} from './extension-center-localization.js';
// Read-only unified view of existing installed registries and bundled official releases.
import {sidebarToolPackageHash} from './sidebar-tools/package.js';
import {sidebarToolDisplayName} from './sidebar-tools/title-path.js';
import {validUpdateSource} from '../platform/chrome/update-notice-state.js';
import {SEND_QUEUE_PIN,admitsPinnedQueuePage,admitsPinnedQueueTool} from '../platform/host/send-queue-admission.js';
import {describeSendQueueProduct,queuePageIdentity} from './send-queue-product.js';
import {SCROLL_CONFIG_PROGRAM_ID,SCROLL_SITE_REVISION_BASE}
  from '../scripting/user-scripts/scroll-config-contract.js';

export async function describeInstalledAppSource(tool,record,locale='zh-CN'){
  const t=(key,params)=>extensionCenterText(locale,key,params);
  const sha256=await sidebarToolPackageHash(tool);
  if(record===undefined)return {kind:'unknown',label:t('unknownSource'),sha256};
  if(record?.marketId==='opendesk/'+tool.id&&record.version===tool.version&&record.sha256===sha256)
    return {kind:'market',label:t('sourceMarket',{id:record.marketId}),sha256};
  return {kind:'unverified',label:t('sourceMismatch'),sha256};
}

const lower=value=>String(value??'').trim().toLocaleLowerCase();
// Candidate review eligibility never grants the installed package product authority.
export const isPinnedQueueRelease=release=>release?.toolId===SEND_QUEUE_PIN.toolId&&
  release.version===SEND_QUEUE_PIN.toolVersion&&release.sha256===SEND_QUEUE_PIN.toolPackageSha256;
const newer=(a,b)=>{
  const aa=a.split('.').map(Number),bb=b.split('.').map(Number);
  for(let i=0;i<3;i++){if(aa[i]!==bb[i])return aa[i]>bb[i];}
  return false;
};
export function composeExtensionEntries({installed=[],pages=[],official=[],pageReleases=[],enabled={},appStatusKnown=true,pageStatusKnown=true,cleanupPendingIds=[],queueToolHash=null,locale='zh-CN'}={}){
  const entries=[],releases=new Map(official.map(row=>[row.toolId,row])),ids=new Set();
  const pendingCleanups=new Set(cleanupPendingIds);
  // Do not hide an installed Page unless the Companion App has the exact
  // source-bound package digest; an arbitrary same-ID Tool earns no ownership.
  const reviewedQueue=installed.some(tool=>
    admitsPinnedQueueTool(tool,queueToolHash));
  const pageRecord=pages.find(row=>(row?.installed??row)?.programId===SEND_QUEUE_PIN.pageProgramId);
  const page=pageRecord?.installed??pageRecord;
  const status=!pageStatusKnown?'unknown':!page?.manifestHash?'missing':
    !admitsPinnedQueuePage(page)?'version-mismatch':page.enabled!==true?'disabled':
    page.nativeState!=='registered'||page.authorization?.status!=='active'||page.error?
      'restricted':'registered';
  const companion=Object.freeze({programId:SEND_QUEUE_PIN.pageProgramId,
    identity:queuePageIdentity(page),state:status,revision:page?.revision??null,installed:Boolean(page?.manifestHash)});
  for(const tool of installed){
    if(!tool?.id||ids.has(tool.id))continue;
    ids.add(tool.id);
    const release=releases.get(tool.id)||null;
    entries.push({key:'app:'+tool.id,id:tool.id,kind:'app',title:sidebarToolDisplayName(tool),
      description:tool.description,version:tool.version,installed:true,cleanupPending:false,
      enabled:appStatusKnown?enabled[tool.id]!==false:null,stateKnown:appStatusKnown,
      release,update:!!release&&newer(release.version,tool.version),record:tool,
      ...(isPinnedQueueRelease(release)?{queueReviewRelease:release}:{}),
      ...(reviewedQueue&&tool.id===SEND_QUEUE_PIN.toolId?{pageCompanion:companion,queueProduct:describeSendQueueProduct({toolInstalled:true,
        toolEnabled:enabled[tool.id]!==false,appStatusKnown,page,pageStatusKnown,
        cleanupPending:pendingCleanups.has(tool.id)})}:{})});
  }
  const pageIds=new Set(),pageReleaseById=new Map(pageReleases.map(row=>[row.programId,row]));
  // "pages" is the Authority's installed collection, not the development
  // Catalog. Keep a small compatibility normalization for existing callers.
  for(const row of pages){
    const p=row?.installed??row;
    if(!p?.programId||!p.manifestHash||pageIds.has(p.programId)||
      (row?.installed&&(row.programId!==p.programId||row.manifestHash!==p.manifestHash)))continue;
    pageIds.add(p.programId);
    const release=pageReleaseById.get(p.programId)||null;
    // Scope variants have immutable identity keys, not release precedence.
    // Offer the original review even when an official freeze has a lower key.
    const officialReview=p.programId===SCROLL_CONFIG_PROGRAM_ID&&
      p.revision>=SCROLL_SITE_REVISION_BASE&&release?.status==='available'&&
      release.revision<SCROLL_SITE_REVISION_BASE;
    entries.push({key:'page:'+p.programId,id:p.programId,kind:'page',title:p.title||p.programId,
      description:p.programId===SCROLL_CONFIG_PROGRAM_ID?
        scrollNavigationText(locale,'listDescription'):
        (p.pageRules?.matches||[]).join('、')||extensionCenterText(locale,'installedPage'),version:p.revision,
      installed:true,enabled:pageStatusKnown?p.enabled===true:null,stateKnown:pageStatusKnown,
      release,officialReview,update:Boolean(release?.status==='available'&&
        (release.revision>p.revision||officialReview)),
      record:{programId:p.programId,manifestHash:p.manifestHash,installed:p}});
  }
  // Bundled Page candidates never become installed entries without an Authority record.
  for(const release of pageReleases){
    if(!release?.programId||pageIds.has(release.programId))continue;
    pageIds.add(release.programId);
    entries.push({key:'page:'+release.programId,id:release.programId,kind:'page',title:release.title,
      description:release.description,version:release.version+' · r'+release.revision,
      installed:false,enabled:false,stateKnown:true,release,update:false,record:null});
  }
  for(const release of official){
    if(!release?.toolId||ids.has(release.toolId))continue;
    ids.add(release.toolId);
    entries.push({key:'app:'+release.toolId,id:release.toolId,kind:'app',
      title:release.packageTitle,description:release.description,version:release.version,
      installed:false,cleanupPending:pendingCleanups.has(release.toolId),
      enabled:false,stateKnown:true,release,update:false,record:null,
      ...(isPinnedQueueRelease(release)?{queueReviewRelease:release,pageCompanion:companion,
          queueProduct:describeSendQueueProduct({page,pageStatusKnown,appStatusKnown,
            cleanupPending:pendingCleanups.has(release.toolId)})}:{})});
  }
  return entries.sort((a,b)=>a.title.localeCompare(b.title,'zh-CN')||a.key.localeCompare(b.key));
}
// Search-only aliases: exact IDs, never installation identity or Authority.
// A legacy installation keeps its own ID, title, enablement and record.
const EXTENSION_SEARCH_ALIASES=Object.freeze({
  'prompt-shortcuts':'AI 提示词 快捷按钮 Prompt Shortcuts',
  'opendesk.ai-scroll-navigation':'AI 对话 滚动 导航 回顶 长回复 Scroll Navigation',
  'opendesk.ai-reply-mindmap':'AI 回复 思维导图 Mind Map XMind',
  'opendesk.ai-send-queue':'AI 消息 发送 队列 Send Queue',
  'opendesk.chatgpt-jump-top':'旧版 ChatGPT 滚动导航 回顶',
  'opendesk.chatgpt-mindmap':'旧版 ChatGPT 思维导图 XMind',
  'opendesk.chatgpt-send-queue':'旧版 ChatGPT 消息发送队列 Queue'
});
export function matchesExtensionSearch(row,query){
  const needle=lower(query);
  return !needle||[row.title,row.description,row.id,row.version,EXTENSION_SEARCH_ALIASES[row.id]]
    .some(value=>lower(value).includes(needle));
}
// Presentation-only metadata for the two independent AI Page Programs.
// Legacy installations remain separate Authority records, never aliases.
const AI_PAGE_LEGACY_IDS=Object.freeze({
  'opendesk.ai-scroll-navigation':'opendesk.chatgpt-jump-top',
  'opendesk.ai-reply-mindmap':'opendesk.chatgpt-mindmap'
});

export function describePageDisableStatus(page,locale='zh-CN'){
  if(page?.enabled!==false)return null;
  const nativePending=page.authorization?.status!=='disabled'||
    page.nativeState!=='disabled'||Boolean(page.error);
  return nativePending?{status:extensionCenterText(locale,'disabledPending')}:null;
}

function deferredPagePresentation(page,t){
  if(page?.enabled!==true||page.authorization?.status!=='active')return null;
  if(['waiting-user-scripts','paused-user-scripts'].includes(page.nativeState))return {
    status:t('pageInstalledWaiting'),note:t('pageInstalledWaitingNote')};
  if(page.nativeState==='activation-unconfirmed')return {
    status:t('pageRegistrationUnconfirmed'),note:t('pageRegistrationUnconfirmedNote')};
  return null;
}

export function pageRequiresInstallReview(page){
  return ['E_BUILTIN_VERSION_UNAVAILABLE','E_PAGE_ENVIRONMENT','E_PAGE_AUTHORIZATION'].includes(page?.error?.code);
}

function pageBlockPresentation(page,t){
  if(pageRequiresInstallReview(page))return {
    status:t('pageReviewRequired'),note:t(page.error.code==='E_PAGE_AUTHORIZATION'?'pageAuthorizationRecovery':'pageEnvironmentRecovery'),
    needsInstallReview:true};
  if(page?.error?.code==='E_USER_SCRIPTS_UNAVAILABLE')return {
    status:t('pageUserScriptsUnavailable'),note:t('pageUserScriptsRecovery')};
  if(page?.authorization?.status==='suspended'||page?.error?.code==='E_PERMISSION')return {
    status:t('accessSuspended'),note:t('accessRestoreNote')};
  if(page?.error?.code==='E_PAGE_REGISTRATION_CONFLICT')return {
    status:t('registrationBlocked'),note:t('pageRegistrationConflictNote'),registrationConflict:true};
  return null;
}

export function describeManagedAiPage(page,installedPrograms=[],locale='zh-CN'){
  const t=(key,params)=>extensionCenterText(locale,key,params);
  const legacyProgramId=AI_PAGE_LEGACY_IDS[page?.programId];
  if(!legacyProgramId)return null;
  const enabledKnown=typeof page.enabled==='boolean';
  const enabled=page.enabled===true;
  const authorization=page.authorization?.status;
  const native=page.nativeState;
  const sitesKnown=Array.isArray(page.pageRules?.matches)&&page.pageRules.matches.length>0;
  const error=Boolean(page.error);
  const disableStatus=describePageDisableStatus(page,locale);
  const deferred=deferredPagePresentation(page,t);
  const block=pageBlockPresentation(page,t);
  let state='pending',status=t('runPending'),note=t('recheckNote');
  if(!enabledKnown){status=t('autoPending');}
  else if(!enabled){
    if(!disableStatus){
      state='off';status=t('autoOff');note='';
    }else{
      status=disableStatus.status;
      note=t('recheckNote');
    }
    if(block?.needsInstallReview)({note}=block);
  }else if(sitesKnown&&authorization==='active'&&native==='registered'&&!error){
    state='ready';status=t('autoOn');note='';
  }else if(deferred){
    ({status,note}=deferred);
  }else if(block){
    state='restricted';({status,note}=block);
  }else if(native==='blocked'){
    state='restricted';status=t('autoUnavailable');
    note=t('chromeBlockedNote');
  }else if(error){
    state='restricted';status=t('autoError');
    note=t('autoErrorNote');
  }else if(!sitesKnown){
    note=t('sitesUnknownNote');
  }else{
    note=t('runUnknownNote');
  }
  const legacyInstalled=installedPrograms.some(row=>
    (row?.installed??row)?.programId===legacyProgramId);
  return {
    enabled,enabledKnown,state,status,note,
    evidenceNote:t('aiEvidence'),
    legacyProgramId:legacyInstalled?legacyProgramId:null,
    needsInstallReview:enabledKnown&&block?.needsInstallReview===true,
    canRestore:enabledKnown&&enabled&&!deferred&&!block?.needsInstallReview&&!block?.registrationConflict&&
      (authorization==='suspended'||
        (authorization==='active'&&(native!=='registered'||error)))
  };
}

// An available installed app opens from its row. Other rows navigate to management or review.
export function resolveExtensionPrimaryAction(row){
  if(row?.kind==='app'&&row.installed===true&&row.enabled===true&&row.stateKnown!==false)
    return {id:'open',label:'打开'};
  return null;
}
// All installed Page Programs use the same trusted management projection.
// The existing AI projection retains its legacy identity/restore semantics.
export function describeInstalledPageControl(page,installedPrograms=[],locale='zh-CN'){
  const t=(key,params)=>extensionCenterText(locale,key,params);
  const ai=describeManagedAiPage(page,installedPrograms,locale);
  if(ai)return ai;
  const enabledKnown=typeof page?.enabled==='boolean',enabled=page?.enabled===true;
  const authorization=page?.authorization?.status,native=page?.nativeState;
  const sitesKnown=Array.isArray(page?.pageRules?.matches)&&page.pageRules.matches.length>0;
  const error=Boolean(page?.error);
  const disableStatus=describePageDisableStatus(page,locale);
  const deferred=deferredPagePresentation(page,t);
  const block=pageBlockPresentation(page,t);
  let state='pending',status=t('conditionsPending'),note=t('recheckNote');
  if(!enabledKnown)status=t('enabledPending');
  else if(!enabled){
    if(!disableStatus){state='off';note='';}
    status=disableStatus?.status||t('disabledConfirmed');
    if(block?.needsInstallReview)({note}=block);
  }else if(sitesKnown&&authorization==='active'&&native==='registered'&&!error){
    state='ready';status=t('conditionsReady');note='';
  }else if(deferred){
    ({status,note}=deferred);
  }else if(block){
    state='restricted';({status,note}=block);
  }else if(native==='blocked'){
    state='restricted';status=t('registrationBlocked');note=t('chromeBlockedNote');
  }else if(error){
    state='restricted';status=t('registrationIssue');note=t('autoErrorNote');
  }else status=t('enableRequested');
  return {enabled,enabledKnown,state,status,
    note,
    legacyProgramId:null,
    needsInstallReview:enabledKnown&&block?.needsInstallReview===true,
    canRestore:enabledKnown&&enabled&&!deferred&&!block?.needsInstallReview&&!block?.registrationConflict&&
      (authorization==='suspended'||(authorization==='active'&&(native!=='registered'||error)))
  };
}

export function filterExtensionEntries(entries,{query='',kind='all',scope='smart'}={}){
  // Default list: one product. The explicit Page filter retains the
  // original independently revocable Page Authority controls.
  const hasQueueApp=entries.some(row=>row.kind==='app'&&
    row.id===SEND_QUEUE_PIN.toolId&&row.pageCompanion&&
    (scope==='available'?(!row.installed||row.update||['partial','version-mismatch'].includes(row.queueProduct?.state)):
      (row.installed||row.queueProduct?.pageInstalled)));
  // Default/legacy scopes project only verified installed entries. Search never
  // escalates into Catalog discovery; uninstalled releases require an explicit scope.
  return entries.filter(row=>!(kind==='all'&&hasQueueApp&&
      row.kind==='page'&&row.id===SEND_QUEUE_PIN.pageProgramId)&&
    (kind==='all'||row.kind===kind)&&
    (scope==='available'?(!row.installed||row.update===true||['partial','version-mismatch'].includes(row.queueProduct?.state)):
      row.installed===true||row.queueProduct?.pageInstalled===true)&&
    matchesExtensionSearch(row,query));
}

// Per-extension local keys avoid read/modify/write races between the PC page and Side Panel.
export const EXTENSION_CENTER_PIN_STORAGE_PREFIX='opendesk.extension-center.pin.v1:';
export const extensionCenterPinStorageKey=key=>EXTENSION_CENTER_PIN_STORAGE_PREFIX+key;
export function prioritizePinnedExtensionEntries(rows=[],pinnedKeys=[]){
  const pinned=pinnedKeys instanceof Set?pinnedKeys:new Set(Array.isArray(pinnedKeys)?pinnedKeys:[]);
  return rows.map((row,index)=>({row:{...row,pinned:row?.installed===true&&row?.stateKnown!==false&&pinned.has(row.key)},index}))
    .sort((a,b)=>Number(b.row.pinned)-Number(a.row.pinned)||a.index-b.index)
    .map(item=>item.row);
}

// R4 read-only bridge: Worker-verified release + installed Registry identity.
// A version-only "row.update" flag never creates an actionable button.
export function projectTrustedInlineUpdates(rows=[],snapshot=null,{promote=false}={}){
  const releases=new Map();
  if(Array.isArray(snapshot?.records))
    for(const item of snapshot.records){
      // Reminder preferences never decide whether a manual update exists.
      // Unknown/unverified records may describe an entry, never authorize it.
      if(item?.kind!=='sidebar-tool'||!['available','review_required','unknown'].includes(item.status)||
        item.requiresReview!==true)continue;
      const matches=releases.get(item.id)||[];
      matches.push(item);releases.set(item.id,matches);
    }
  const result=rows.map(row=>{
    const identity=row.updateIdentity,installed=row.installedUpdateIdentity;
    const matched=releases.get(installed?.id||identity?.id);
    const active=matched?.filter(item=>item.eligibilityReason!=='not_listed');
    const candidate=active?.length===1?active[0]:
      active?.length===0&&matched?.length===1?matched[0]:null;
    const online=Boolean(candidate?.updateSource);
    const onlineValid=Boolean(online&&installed&&validUpdateSource(candidate.updateSource)&&
      candidate.id===installed.id&&candidate.fromVersion===installed.version&&
      candidate.fromSha256===installed.sha256&&candidate.source==='opendesk/'+installed.id&&
      /^[a-f0-9]{64}$/.test(candidate.sha256||'')&&
      (candidate.status==='unknown'||(candidate.status==='review_required')===
        Boolean(candidate.newCapabilities?.length||candidate.sourceReviewRequired)));
    const bundledValid=Boolean(!online&&identity&&candidate&&
      candidate.id===identity.id&&candidate.fromVersion===identity.fromVersion&&
      candidate.version===identity.version&&candidate.source===identity.source&&
      candidate.sha256===identity.sha256&&
      (candidate.status==='unknown'||
        (candidate.status==='review_required')===(candidate.newCapabilities?.length>0)));
    const valid=Boolean(row.installed&&row.kind==='app'&&(onlineValid||bundledValid));
    const reason=snapshot?.verified!==true?'更新状态待核验，请刷新后核对。':
      candidate?.eligibilityReason==='browser_update_required'?'此版本需要先更新 OpenDesk Browser。':
      candidate?.eligibilityReason==='compatibility_unknown'?'此版本的 Host 兼容性尚待核对。':
      candidate?.eligibilityReason==='withdrawn'?'此发行已撤回，不能启动新的更新。':
      candidate?.eligibilityReason==='not_listed'?'当前发行快照未列出此候选，请重新核对。':
      candidate?.status==='unknown'?'更新暂不可执行，请核对安装状态；不会自动重试。':'';
    return {...row,inlineUpdate:valid?{
      record:candidate,label:candidate.newCapabilities?.length>0||candidate.sourceReviewRequired?'审阅':'更新',
      disabled:Boolean(reason),reason
    }:null};
  });
  // Stable display-only sort. Search, filters and the Registry retain their order.
  if(promote)result.sort((a,b)=>Number(Boolean(b.inlineUpdate))-Number(Boolean(a.inlineUpdate)));
  return result;
}
