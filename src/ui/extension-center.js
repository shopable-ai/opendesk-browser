import {scrollNavigationCatalog,scrollNavigationText,scrollNavigationMessageText} from '../../projects/ai-scroll-navigation/trusted/host-localization.js';
import {extensionCenterText} from './extension-center-localization.js';
import {describeExtensionAbout} from './extension-about.js';
import {describePageCleanupGroups,isPageCleanupHistory} from './page-cleanup-summary.js';
import {SIDEBAR_TOOL_STORE,sidebarToolPackageHash} from './sidebar-tools/package.js';
import {requireCompleteInstalledSidebarTools,requirePendingToolCleanups,MARKET_PROVENANCE_STORE,TOOL_CLEANUP_STORE,sameSidebarToolPackage} from './sidebar-tools/installation.js';
import {SIDEBAR_TOOL_ENABLE_STORE,requireToolEnableRecords,TOOL_REVOCATION_EPOCHS_STORE,requireToolRevocationEpochs} from './sidebar-tools/lifecycle.js';
import {inspectUserScriptsAccess,userScriptsSettingsURL} from './user-scripts-access.js';
import {loadOfficialCatalog} from '../sidebar-tools/official-catalog.js';
import {loadOfficialPageCatalog} from '../scripting/user-scripts/official-page-catalog.js';
import {installedPageEnableAction,setInstalledPageProgramEnabled} from './installed-page-tools.js';
import {composeExtensionEntries,isPinnedQueueRelease,filterExtensionEntries,describeInstalledAppSource,resolveExtensionPrimaryAction,describeInstalledPageControl,describePageDisableStatus,pageRequiresInstallReview,prioritizePinnedExtensionEntries,EXTENSION_CENTER_PIN_STORAGE_PREFIX,extensionCenterPinStorageKey} from './extension-center-model.js';
import readingTocCatalog from '../../projects/reading-toc/trusted/locales.generated.js';
import {OFFICIAL_READING_TOC_RELEASE} from '../sidebar-tools/official-reading-toc.js';
import {uiMessage} from './app-localization.js';
import {PROGRAM_DRAFT_INPUT_LIMIT} from './program-source.js';
import {LOCALE_PACK_MAX_BYTES} from './sidebar-tools/locale-packs.js';
import {loadMarketChannel} from '../marketplace/external.js';
import {OFFICIAL_STORE_WEBSITE,navigateOfficialStore} from '../marketplace/store-website.js';
import {readMarketInstallStatus} from '../marketplace/status.js';
import {discoverCurrentPageMarketInstall} from '../marketplace/discovery.js';
import {NAVIGATION_KEYS,SCROLL_CONFIG_PROGRAM_ID,scrollProgramUrlMatches} from '../scripting/user-scripts/scroll-config-contract.js';
import {loadSendQueuePageCandidate,queuePageIdentity,sameQueuePageIdentity} from './send-queue-product.js';
import {SEND_QUEUE_PIN} from '../platform/host/send-queue-admission.js';
import {createExtensionDetailMemory,SIDEBAR_LAST_EXTENSION_DETAIL_KEY,
  detailMemoryPreferenceKey,extensionNavigationKey,sameExtensionNavigation} from './sidebar-extension-detail-memory.js';

export {SIDEBAR_LAST_EXTENSION_DETAIL_KEY} from './sidebar-extension-detail-memory.js';

const defaultPinnedKeys=new Set(['app:webflow']);
const pageReadRetryDelays=[250,500,1000,2000];

// One trusted presentation. All writes and launches delegate to the existing hosts.
export function createExtensionCenter({api,client,doc,sidebarTools,taskWorkbench,currentPageTarget,localeController=null,toolLocaleService=null,extensionList=null,
  createScrollConversation=null,openAIProviderSettings=null,notify=null,
  openTrustedUpdateReview=null,isSidePanel=()=>false,lockManager=doc.defaultView?.navigator?.locks}){
  const get=id=>doc.getElementById(id);
  const list=get('extension-center-list'),search=get('extension-center-search');
  const more=get('extension-center-more'),workspace=get('workspace-content');
  const listScroller=get('extension-center-results')||workspace;
  if(!extensionList||extensionList.owner!=='extension-list'||list?.dataset.opendeskReactOwner!=='extension-list')
    throw new Error('E_REACT_LIST_OWNERSHIP');
  let disposed=false,sequence=0,officialSequence=0,pageOfficialSequence=0,busy=false,pendingKey=null,installed=[],pages=[],enabled={},official=[],officialPages=[];
  const togglingKeys=new Set();
  const rowBusy=key=>Boolean(busy||pendingKey||togglingKeys.has(key));
  let latestReads;
  let appStatusKnown=false,pageStatusKnown=false,pendingCleanups=new Set(),freshPageCleanupIds=new Set(),appEpochs={};
  let lastPageDiagnostics=[],pageDiagnosticsKnown=false,pageDiagnosticsRead=0;
  let appPages=[],appPageOwners={};
  const appPageFeedback=new Map();
  let companionSettingsOpening=false,companionSettingsFailed=false,companionChromeAccess;
  let pinnedKeys=new Set(),pinStateKnown=false,pinReadSequence=0;
  let connectionSeen=false,pendingPageReads=0,pageReadPending=false,pageUpdatePending=false;
  let appReadPending=false,detailRestoreStarted=false,detailRestoreCancelled=false,pendingDetailNavigation=null;
  let detailBeforePanelVerification,detailRestoreChecking=false,detailRestoreClearing=false;
  let detailRestoreLoading=false;
  let openingAppUse=null,activeAppUse=null,readyActionSequence=0,pendingReadyAction=null;
  let sidebarToolsReady=!sidebarTools.ready;
  let sidebarToolsOfficialReady=!sidebarTools.officialReady;
  if(sidebarTools.ready){
    void Promise.resolve(sidebarTools.ready).catch(()=>{}).finally(()=>{
      sidebarToolsReady=true;
      if(!disposed)restoreDetailIfReady();
    });
  }
  if(sidebarTools.officialReady){
    void Promise.resolve(sidebarTools.officialReady).catch(()=>{}).finally(()=>{
      sidebarToolsOfficialReady=true;
    });
  }
  const inToolsTab=()=>!doc.documentElement.dataset.opendeskTab||doc.documentElement.dataset.opendeskTab==='tools';
  const waitSidebarToolsReady=async({official=false}={})=>{
    if(!sidebarToolsReady)await Promise.resolve(sidebarTools.ready).catch(()=>{});
    if(official&&!sidebarToolsOfficialReady)await Promise.resolve(sidebarTools.officialReady).catch(()=>{});
  };
  const cancelReadyAction=()=>{readyActionSequence++;pendingReadyAction=null;};
  const runWhenToolsReady=({official=false,run})=>{
    if(sidebarToolsReady&&(!official||sidebarToolsOfficialReady))return run();
    if(busy||pendingKey||openingAppUse)return false;
    const token=++readyActionSequence;
    pendingReadyAction=token;
    void waitSidebarToolsReady({official}).then(()=>{
      if(disposed||pendingReadyAction!==token||busy||pendingKey||openingAppUse||!inToolsTab())return;
      pendingReadyAction=null;
      run();
    });
    return true;
  };
  const detailPreferences=new Map();
  let pageRemovalPending=false,deferredInstallationRefresh=false;
  let toolbarMenuOpen=false,searchText='',languageManager=null,languageSession=0;
  let sources={};
  let catalogError='',pageCatalogError='',dataError=null,statusOrigin='loading',hasLoaded=false,query='',kind='all',scope='smart',selectedKey=null,selectedInstalled=null;
  let listScroll=0,focusKey=null,focusAction=null,detailFocusAction=null,selectedIdentity=null,uninstallReview=null,listUninstallReview=null;
  let siteUpgradeError='',scrollDraft=null,scrollAwaitingReview=false,scrollWriteUnknown=false;
  let scrollDetailSnapshot=null;
  // An unresolved turn remains fenced across closing/reopening its detail view.
  const scrollAIUnknown=new Set();
  let pageDiscovery=null,discoveryGeneration=0;
  let marketDiscoveryAvailable=false,discoveryChannelGeneration=0;
  const language=()=>localeController?.getLocale?.()||'zh-CN';
  const t=(key,params={})=>extensionCenterText(language(),key,params);
  const uiError=key=>Object.assign(new Error(t(key)),{uiMessageKey:key});
  const errorText=error=>error?.uiMessageKey?t(error.uiMessageKey):String(error?.message||error);
  const dataErrorText=reads=>{
    const errors=reads.filter(row=>!row.updateDeferred);
    const failure=errors.length?t('readFailed')+errors.map(row=>t(row.key)+
      (row.error?.code==='E_STORAGE_MISSING'?t('installationDatabaseMissing'):errorText(row.error))).join('；'):'';
    return [failure,reads.length!==errors.length?t('pageReadUpdateDeferred'):''].filter(Boolean).join(' ');
  };
  const scrollText=(key,params={})=>scrollNavigationText(language(),key,params);
  const scrollError=(key,code,parameters={})=>Object.assign(
    new Error(scrollNavigationMessageText(language(),{key,parameters})),{code,scrollMessage:{key,parameters}});
  const scrollErrorDetail=error=>error?.scrollMessage||errorText(error);
  const pageActionLabel=(page,compact=false)=>{
    if(page?.authorization?.status==='suspended')return t(compact?'restoreAction':'restoreAuto');
    const action=installedPageEnableAction(page);
    return t(compact?(action.enabled?'enableApp':'disableApp'):(action.enabled?'enableAuto':'disableAuto'));
  };
  const readingTocOfficial=row=>row.kind==='app'&&row.id==='reading-toc'&&
    row.title===readingTocCatalog.messages['zh-CN'].title&&
    row.release?.toolId==='reading-toc'&&
    row.release.sha256===OFFICIAL_READING_TOC_RELEASE.sha256&&
    row.release.version===OFFICIAL_READING_TOC_RELEASE.version&&
    (!row.installed||(
      sources[row.id]?.kind==='market'&&
      sources[row.id]?.sha256===row.release.sha256&&row.version===row.release.version
    ));
  const scrollSource=scrollNavigationCatalog.messages[scrollNavigationCatalog.sourceLocale];
  // Translate only known default copy. User titles and package identity stay intact.
  const titleOf=row=>row.id===SCROLL_CONFIG_PROGRAM_ID&&row.title===scrollSource.appTitle
    ?scrollText('appTitle'):readingTocOfficial(row)?uiMessage(readingTocCatalog,language(),'title'):row.title||row.id;
  const descriptionOf=row=>row.id===SCROLL_CONFIG_PROGRAM_ID&&
    [scrollSource.appDescription,scrollSource.packageDescription].includes(row.description)
      ?scrollText(row.description===scrollSource.packageDescription?'packageDescription':'appDescription'):
    readingTocOfficial(row)&&
    row.description===readingTocCatalog.messages['zh-CN'].description?
      uiMessage(readingTocCatalog,language(),'description'):row.description||'';
  const installedAppUsage=row=>{
    if(row.record?.pageModule)return row.enabled===false?t('appDisabledUsage'):'';
    if(row.queueProduct)return row.queueProduct.summary+' 官方发布仍受原目录状态限制；候选审阅不代表上架。';
    if(row.id===SEND_QUEUE_PIN.toolId&&!row.record?.pageModule&&row.enabled===false)
      return '队列管理界面已停用；已安装的网页发送能力由 Page 单独运行，不会因此自动停用。';
    if(row.id===SEND_QUEUE_PIN.toolId&&!row.record?.pageModule&&row.stateKnown===false)
      return '队列管理界面状态尚未核对；不能声称整个产品就绪。';
    if(row.pageCompanion){
      const state=row.pageCompanion.state;
      if(state==='missing')return '管理界面已安装，网页发送能力尚未安装。请在「网页能力」入口审阅 Page 安装包。';
      if(state==='version-mismatch')return '网页能力不是已审阅的 R5.8 版本；旧授权和队列不会自动迁移。';
      if(state==='disabled')return '网页能力已停用；可进入「网页能力」管理现有授权。';
      if(state==='restricted'||state==='unknown')
        return '网页能力授权或原生注册未核实；管理界面不能发送消息。';
      if(state==='registered')
        return '管理界面与网页能力均已安装启用；当前对话是否正在运行仍需打开应用核查。';
    }
    if(row.enabled===false&&!readingTocOfficial(row))
      return t('appDisabledUsage');
    if(!readingTocOfficial(row))return '';
    if(row.stateKnown===false)return '安装状态尚待核对；不会据此自动恢复目录。';
    if(row.enabled===false)return '阅读目录已被主动停用；可在设置中恢复。';
    return '阅读目录安装后会在符合条件的网页自动显示；无需再次启用或逐站授权。“打开”仅查看侧边栏目录。';
  };
  // Keep ordinary applications labeled simply "应用"; the distinct Page kind retains its context.
  // This changes presentation only, never installed IDs or Authority records.
  const typeOf=row=>row.queueProduct?t('appCompanionType'):row.kind==='page'?t('appPageType'):t('app');
  const all=()=>composeExtensionEntries({locale:language(),installed,pages,official:appStatusKnown?official:[],
    pageReleases:pageStatusKnown?officialPages:[],
    enabled,appStatusKnown,pageStatusKnown,cleanupPendingIds:[...pendingCleanups],
    queueToolHash:sources[SEND_QUEUE_PIN.toolId]?.sha256??null})
    .map(row=>row.kind==='app'&&row.installed?{...row,installEpoch:appEpochs[row.id]??null}:row);
  const find=key=>all().find(row=>row.key===key);
  function prepareDetailRestore(){
    if(disposed||isSidePanel()!==true||detailRestoreStarted||detailRestoreCancelled||selectedKey)return;
    detailRestoreLoading=true;
    extensionList.renderView('restoring');
  }
  function finishDetailRestoreLoading(){
    if(!detailRestoreLoading)return;
    detailRestoreLoading=false;
    if(!disposed&&!selectedKey)extensionList.renderView('list');
  }
  function cancelDetailRestore(){
    detailRestoreCancelled=true;
    pendingDetailNavigation=null;
    cancelReadyAction();
    finishDetailRestoreLoading();
  }
  const detailMemory=createExtensionDetailMemory({storage:api.storage.local,locks:lockManager});
  function detailMemoryFailed(error){
    console.warn('Sidebar extension detail preference unavailable',error);
    if(!disposed)message(()=>t('detailMemorySaveFailed'),'error','action');
  }
  function recordDetail(key,exitingKey=null,canRecord){
    const sidePanel=isSidePanel();
    // Installed rows can load before Chrome finishes verifying this document.
    // Retain only the latest choice (including Back) until proof is available.
    if(sidePanel===undefined){
      detailBeforePanelVerification?.written?.();
      const pending={key,exitingKey,canRecord,written:null};
      detailBeforePanelVerification=pending;
      return key===null?null:new Promise(resolve=>{pending.written=resolve;});
    }
    if(sidePanel!==true)return null;
    return (key===null?detailMemory.clear(saved=>sameExtensionNavigation(saved,exitingKey)):
      detailMemory.record(key,canRecord)).catch(detailMemoryFailed);
  }
  function clearStoredDetail(matches,canClear=()=>true){
    if(isSidePanel()!==true)return Promise.resolve(false);
    return detailMemory.clear(matches,canClear).catch(error=>{detailMemoryFailed(error);return false;});
  }
  function forgetUninstalledDetail(key){
    if(extensionNavigationKey(detailBeforePanelVerification?.key)===key)clearUnverifiedDetail();
    detailPreferences.delete(key);
    // Installation lifecycle cleanup also applies when uninstalling from a tab.
    void detailMemory.forget(key).catch(detailMemoryFailed);
  }
  async function readDetailPreference(key){
    const previous=detailPreferences.get(key);
    if(disposed||isSidePanel()!==true)return;
    if(previous?.saving){previous.readAfterSaving=true;return;}
    const state={...previous,loading:true,error:null,readAfterSaving:false};
    detailPreferences.set(key,state);
    if(selectedKey===key)renderDetail();
    try{
      const enabled=await detailMemory.readPreference(key);
      if(disposed||detailPreferences.get(key)!==state)return;
      Object.assign(state,{enabled,known:true});
    }catch{
      if(disposed||detailPreferences.get(key)!==state)return;
      Object.assign(state,{known:false,error:'detailMemoryReadFailed'});
    }finally{
      state.loading=false;
      if(!disposed&&detailPreferences.get(key)===state&&selectedKey===key)renderDetail();
    }
  }
  async function setDetailPreference(key,enabled){
    const previous=detailPreferences.get(key);
    if(disposed||isSidePanel()!==true||previous?.saving||previous?.loading||!previous?.known)return;
    const state={...previous,saving:true,error:null};
    detailPreferences.set(key,state);renderDetail();
    try{
      const confirmed=await detailMemory.setEnabled(key,enabled);
      if(disposed||detailPreferences.get(key)!==state)return;
      if(state.readAfterSaving)return;
      Object.assign(state,{enabled:confirmed,known:true});
      message(()=>t(confirmed?'detailMemoryEnabled':'detailMemoryDisabled'),'success','action',{notifyOnly:true});
    }catch{
      if(disposed||detailPreferences.get(key)!==state)return;
      // The write may have happened. Recheck is read-only, never an automatic retry.
      Object.assign(state,{known:false,error:'detailMemorySaveFailed'});
    }finally{
      state.saving=false;
      if(!disposed&&detailPreferences.get(key)===state){
        if(state.readAfterSaving)void readDetailPreference(key);
        else if(selectedKey===key)renderDetail();
      }
    }
  }
  function clearUnrestorableDetail(matches){
    const stillRestoring=()=>!disposed&&!detailRestoreCancelled;
    detailRestoreClearing=true;
    void clearStoredDetail(matches,stillRestoring).then(cleared=>{
      if(cleared&&stillRestoring())message(()=>t('detailRestoreUnavailable'),'info','action',{notifyOnly:true});
    }).finally(()=>{detailRestoreClearing=false;});
  }
  function clearUnverifiedDetail(){
    detailBeforePanelVerification?.written?.();
    detailBeforePanelVerification=undefined;
  }
  function onPanelContextResolved(){
    if(disposed)return;
    const pending=detailBeforePanelVerification;
    detailBeforePanelVerification=undefined;
    if(pending)void Promise.resolve(recordDetail(pending.key,pending.exitingKey,pending.canRecord)).then(pending.written);
    if(selectedInstalled&&isSidePanel()===true)void readDetailPreference(selectedKey);
  }
  function restoreDetailIfReady(){
    if(disposed||!pendingDetailNavigation||detailRestoreChecking)return;
    if(doc.documentElement.dataset.opendeskTab!=='tools'||selectedKey||languageManager||busy||pendingKey||
      get('sidebar-tool-list-view')?.hidden||sidebarTools.canPresentMarketReview?.()===false){
      cancelDetailRestore();return;
    }
    const saved=pendingDetailNavigation,key=extensionNavigationKey(saved);
    const isPage=key.startsWith('page:'),isUse=saved?.kind==='app-use';
    if((isPage?pageReadPending:appReadPending)||(isUse&&!sidebarToolsReady))return;
    // A failed read is not evidence of removal. A later successful read can
    // still restore the detail, unless the user has already chosen a view.
    if(!(isPage?pageStatusKnown:appStatusKnown)){
      finishDetailRestoreLoading();return;
    }
    detailRestoreChecking=true;
    let waiting=false;
    void detailMemory.restore(saved,()=>{
      if(disposed||detailRestoreCancelled||pendingDetailNavigation!==saved||
        doc.documentElement.dataset.opendeskTab!=='tools'||selectedKey||languageManager||busy||pendingKey||
        get('sidebar-tool-list-view')?.hidden||sidebarTools.canPresentMarketReview?.()===false)return false;
      // The installation source may have refreshed while this lock waited.
      // Unknown is still pending; only an authoritative absence can forget it.
      waiting=(isPage?pageReadPending:appReadPending)||(isUse&&!sidebarToolsReady)||!(isPage?pageStatusKnown:appStatusKnown);
      if(waiting)return false;
      const row=find(key);
      if(row?.installed===true&&(!isUse||
         (resolveExtensionPrimaryAction(row)&&row.installEpoch===saved.installEpoch)))return true;
      detailRestoreClearing=true;
      return 'invalid';
    },()=>{
      if(isUse){
        if(!openAppUse(find(key)))return false;
        activeAppUse=saved;
      }else openDetail(key,'main',{restore:true});
      cancelDetailRestore();
      return true;
    })
      .then(result=>{
        if(pendingDetailNavigation!==saved||waiting)return;
        pendingDetailNavigation=null;
        if(result==='invalid')message(()=>t('detailRestoreUnavailable'),'info','action',{notifyOnly:true});
      })
      .catch(detailMemoryFailed).finally(()=>{
        detailRestoreChecking=false;detailRestoreClearing=false;
        if(waiting)restoreDetailIfReady();
        else finishDetailRestoreLoading();
      });
  }
  async function restoreLastDetail(){
    if(disposed||isSidePanel()!==true||detailRestoreStarted||detailRestoreCancelled||
      doc.documentElement.dataset.opendeskTab!=='tools'){
      if(!detailRestoreStarted)finishDetailRestoreLoading();
      return;
    }
    detailRestoreStarted=true;
    try{
      const saved=await detailMemory.readLast();
      if(disposed||detailRestoreCancelled||saved==null)return;
      if(!extensionNavigationKey(saved)){
        clearUnrestorableDetail(current=>current!=null&&!extensionNavigationKey(current));
        return;
      }
      pendingDetailNavigation=saved;
      restoreDetailIfReady();
    }catch(error){console.warn('Sidebar extension detail preference unavailable',error);}
    finally{if(!pendingDetailNavigation)finishDetailRestoreLoading();}
  }
  function appPagePresentation(row){
    if(row.kind!=='app'||!row.installed||!row.record?.pageModule)return null;
    const owner=appPageOwners[row.id],module=row.record.pageModule;
    const matches=appPages.filter(page=>owner&&page.appOwner.toolId===owner.toolId&&
      page.appOwner.packageHash===owner.packageHash&&page.appOwner.installEpoch===owner.installEpoch&&
      page.programId===module.programId&&page.revision===module.revision&&page.sourceHash===module.sourceHash);
    const page=pageStatusKnown&&matches.length===1?matches[0]:null;
    const requiresUserScripts=page?.runtimeKind==='fixed-content'?false:page?.runtimeKind==='user-script'?true:null;
    return webFeaturePresentation(row,page,requiresUserScripts,owner?.installEpoch,owner&&{
      method:'checkAppPage',args:owner,
      verifies:receipt=>receipt?.status==='verified'&&receipt.appOwner?.toolId===owner.toolId&&
        receipt.appOwner.packageHash===owner.packageHash&&receipt.appOwner.installEpoch===owner.installEpoch
    });
  }
  function installedPagePresentation(row){
    if(row.kind!=='page'||!row.installed||!pageStatusKnown)return null;
    const page=row.record.installed;
    const authorization=page.authorization;
    if(typeof authorization?.installationId!=='string'||!Number.isSafeInteger(authorization.generation))return null;
    const args={programId:row.id,manifestHash:page.manifestHash,installationId:authorization.installationId,
      expectedGeneration:authorization.generation};
    return webFeaturePresentation(row,page,true,'page:'+args.installationId+':'+args.expectedGeneration,{
      method:'checkInstalledPage',args,
      verifies:receipt=>receipt?.programId===row.id&&receipt.manifestHash===page.manifestHash&&
        receipt.sourceHash===page.sourceHash&&receipt.enabled===true&&receipt.authorization?.status==='active'&&
        receipt.authorization.installationId===args.installationId&&receipt.authorization.generation===args.expectedGeneration
    });
  }
  function webFeaturePresentation(row,page,requiresUserScripts,identity,operation){
    const state=row.enabled===false?'disabled':requiresUserScripts===false?'fixed':page?.error?.code==='E_USER_SCRIPTS_UNAVAILABLE'&&
      page?.authorization?.status==='suspended'?'revocation-unverified':
      page?.authorization?.status==='suspended'||page?.error?.code==='E_PERMISSION'?'restricted':
      page?.ready===true?'ready':page?.authorization?.status==='active'&&page.nativeState==='activation-unconfirmed'?'unknown':
      page?.authorization?.status==='active'&&['waiting-user-scripts','paused-user-scripts'].includes(page.nativeState)?'waiting':
      page?.error?'error':'unverified';
    const feedback=appPageFeedback.get(identity);
    return {key:row.key,title:titleOf(row),state,requiresUserScripts,identity,
      checking:Boolean(feedback?.checking),
      result:feedback?.result?t(feedback.result):null,
      onCheck:row.stateKnown&&row.enabled&&requiresUserScripts===true&&operation&&
        (['waiting','unknown'].includes(state)||
          (state==='error'&&page?.authorization?.status==='active'&&page?.nativeState==='blocked'&&
            page?.error?.code==='E_USER_SCRIPTS_UNAVAILABLE'))?
        (event,button)=>void checkCompanion(row.key,identity,operation,event,button):null};
  }
  const webFeature=row=>row?.kind==='page'?installedPagePresentation(row):row?appPagePresentation(row):null;
  const companionChecking=()=>[...appPageFeedback.values()].some(state=>state.checking);
  function webFeaturesModel(){
    const presentations=all().map(webFeature).filter(Boolean);
    // Help is a recovery task, not an inventory of installed applications.
    const rows=presentations.filter(row=>row.requiresUserScripts!==false&&
      !['ready','disabled'].includes(row.state)&&(row.key.startsWith('app:')||row.onCheck));
    const error=!appStatusKnown||!pageStatusKnown;
    const completed=presentations.some(row=>row.state==='ready'&&
      appPageFeedback.get(row.identity)?.completed===true);
    return {rows,completed,loading:!hasLoaded,error:hasLoaded&&error,...webFeatureSettings(),
      onRead:event=>{if(event?.isTrusted===true&&!disposed&&!busy&&!pendingKey&&!companionChecking())void refresh();}};
  }
  function webFeatureSettings(){
    return {chromeAccess:companionChromeAccess,
      busy:Boolean(busy||pendingKey||companionChecking()||companionSettingsOpening),
      settingsFailed:companionSettingsFailed,
      settingsURL:userScriptsSettingsURL(api),
      onSettings:event=>void openCompanionSettings(event)};
  }
  async function openCompanionSettings(event){
    if(event?.isTrusted!==true||disposed||
      busy||pendingKey||companionSettingsOpening||companionChecking())return;
    companionSettingsOpening=true;
    try{
      const url=userScriptsSettingsURL(api);
      if(!url)throw uiError('companionManual');
      await api.tabs.create({url});companionSettingsFailed=false;
    }catch{companionSettingsFailed=true;}
    finally{companionSettingsOpening=false;if(!disposed){syncFilters();if(selectedKey)renderDetail();}}
  }
  async function checkCompanion(key,identity,operation,event,button){
    const before=webFeature(find(key));
    if(!event?.isTrusted||disposed||!before?.onCheck||before.identity!==identity||companionChromeAccess===false||
      busy||pendingKey||companionSettingsOpening||companionChecking())return;
    const feedback=appPageFeedback.get(identity)||{};
    const hadFocus=doc.activeElement===button;
    const inList=button?.dataset.extensionAction==='web-feature-recovery';
    appPageFeedback.set(identity,feedback);
    feedback.checking=true;feedback.completed=false;feedback.result=null;draw();
    if(selectedKey===key)renderDetail();
    let registrationConfirmed=false,pageReadback=false;
    try{
      const receipt=await client.request(operation.method,operation.args);
      if(!operation.verifies(receipt))throw uiError('companionCheckFailed');
      registrationConfirmed=receipt.nativeState==='registered';
      if(!registrationConfirmed)feedback.result='companionCheckFailed';
    }catch(error){feedback.result='companionCheckFailed';}
    try{pageReadback=await refresh({pageReadback:true});}
    finally{
      feedback.checking=false;
      if(!disposed){
        const presentation=webFeature(find(key));
        if(presentation?.state==='ready'&&presentation.identity===identity){
          // A newer read can establish the current state without confirming this action.
          feedback.result=null;
          if(registrationConfirmed&&pageReadback){
            feedback.completed=true;
            message(()=>t('companionReadyReceipt',{title:presentation.title}),'success','action',
              {caption:t('companionReadyGuide')});
          }
        }
        draw();
        if(selectedKey===key)renderDetail();
        if(hadFocus&&button&&!button.isConnected&&(doc.activeElement===doc.body||doc.activeElement===button)){
          if(inList)restoreRowFocus(key,'web-feature-recovery');
          const view=get(selectedKey===key?'extension-center-detail-body':'extension-center-web-features-view');
          const row=[...view?.querySelectorAll('[data-web-feature-key]')||[]]
            .find(node=>node.dataset.webFeatureKey===key);
          const target=row?.querySelector('h4')||get(selectedKey===key?'extension-center-back':'extension-center-web-features-title');
          if(target?.getClientRects().length&&!target.closest('[hidden],[inert]'))target.focus({preventScroll:true});
        }
      }
    }
  }
  const pageIdentity=row=>{
    const p=row?.kind==='page'?row.record?.installed:null;
    return p?{key:row.key,programId:row.id,manifestHash:p.manifestHash,
      installationId:p.authorization?.installationId??null,
      expectedGeneration:p.authorization?.generation??null,
      revision:p.revision,sourceHash:p.sourceHash,enabled:p.enabled}:null;
  };
  const samePageIdentity=(row,identity)=>{
    const current=pageIdentity(row);
    return Boolean(current&&identity&&
      ['key','programId','manifestHash','installationId','expectedGeneration',
        'revision','sourceHash','enabled'].every(field=>current[field]===identity[field]));
  };
  const confirmedPageRemoval=(receipt,identity)=>receipt?.uninstalled===true&&
    receipt.nativeState==='unregistered'&&receipt.programId===identity.programId&&receipt.manifestHash===identity.manifestHash&&
    receipt.installationId===identity.installationId&&(!receipt.managedCleanup||
      receipt.managedCleanup.state==='retired'||receipt.cleanupPending===true&&
      receipt.managedCleanup.scope==='managed-ui-only'&&receipt.managedCleanup.state==='unknown');
  function retryRead(event){
    if(event?.isTrusted!==true||disposed||busy||pendingKey||pageReadPending||appReadPending)return;
    message(()=>t('refreshing'),'loading','loading');
    void refresh();
  }
  let lastMessage=null;
  const message=(value='',state='info',origin='action',{hostNotified=false,notifyOnly=false,caption}={})=>{
    if(disposed)return;
    // App lifecycle receipts already notify through the trusted Host. Page
    // receipts use that same viewport; neither leaves success below the list.
    if(origin==='action'&&(state==='success'||notifyOnly)&&typeof notify==='function'){
      try{
        if(!hostNotified)notify(typeof value==='function'?value():value,{
          type:state,position:'bottom-center',...(caption?{caption}:{}),
          ...(state==='success'?{timeout:5000,pauseOnInteraction:false}:{})});
        // An action receipt must not erase a persistent error.
        if(lastMessage?.state==='error')return;
        statusOrigin='action';clearActionMessage();return;
      }catch{/* Success without another visible receipt still uses inline status. */}
    }
    // Page registration and cleanup already have persistent, scoped status.
    if(notifyOnly)return;
    lastMessage={value,state,origin};
    statusOrigin=origin;
    extensionList.renderStatus({text:typeof value==='function'?value():value,state,
      pageReadOnly:origin==='read'&&(dataError?.length===1?dataError[0].key==='pagesError':!dataError&&pageUpdatePending),
      onRetry:origin==='read'&&hasLoaded&&dataError?retryRead:null});
  };
  function showReadStatus(){
    const errors=dataError;
    if(errors)message(()=>dataErrorText(errors),errors.every(row=>row.updateDeferred)?'info':'error','read');
    else if(pageUpdatePending)message(()=>t('pageReadUpdateWaiting'),'loading','read');
  }
  function clearActionMessage(){
    if(statusOrigin!=='action')return;
    if(dataError||pageUpdatePending)showReadStatus();
    else if(catalogError||pageCatalogError)
      message(()=>t('catalogPartial')+[catalogError,pageCatalogError].filter(Boolean).join('；'),'error','catalog');
    else message('','info','read');
  }
  function closeMenu(returnFocus=false){
    if(toolbarMenuOpen){toolbarMenuOpen=false;syncFilters();}
    if(returnFocus)more.focus({preventScroll:true});
  }
  function openLanguageSettings(toolId=null,importPack=null){
    if(disposed)return false;
    closeMenu();closeRowMenu();
    languageManager={toolId:typeof toolId==='string'?toolId:null,importPack,session:++languageSession,
      returnFocusSelector:toolId&&!importPack?'#sidebar-tool-language-manage':'#extension-center-search'};
    syncFilters();return true;
  }
  const installerUnavailable=()=>t('installerUnavailable');
  const importBusy=()=>t('importBusy');
  function clearInstallerError(){
    if(lastMessage?.value===installerUnavailable||lastMessage?.value===importBusy)clearActionMessage();
  }
  // Inspect every file before dispatch: language data never reaches a code installer,
  // including mixed drops and failed language previews.
  async function importFiles(files){
    if(disposed||busy||pendingKey)return;
    closeMenu();closeRowMenu();
    try{
      const inputs=Array.from(files||[]);
      if(!inputs.length)return;
      const packs=await Promise.all(inputs.map(async file=>{
        if(file.size>PROGRAM_DRAFT_INPUT_LIMIT)throw uiError('fileTooLarge');
        const text=await file.text();
        let value;
        try{value=JSON.parse(text);}catch{return null;}
        if(value?.format!=='opendesk.locale-pack.v1')return null;
        if(file.size>LOCALE_PACK_MAX_BYTES||new TextEncoder().encode(text).byteLength>LOCALE_PACK_MAX_BYTES)
          throw uiError('languageTooLarge');
        return value;
      }));
      if(disposed)return;
      if(packs.some(Boolean)){
        if(inputs.length!==1)throw uiError('languageOneAtATime');
        openLanguageSettings(packs[0].toolId,packs[0]);return;
      }
      if(!sidebarToolsReady){
        await waitSidebarToolsReady();
        if(disposed||busy||pendingKey||!inToolsTab())return;
      }
      backIfNeeded();
      if(sidebarTools.openImportFiles?.(inputs)===true)clearInstallerError();
      else message(installerUnavailable,'error');
    }catch(error){message(()=>t('importFailed')+errorText(error),'error');}
  }
  function syncFilters(){
    extensionList.renderToolbar({
      query:searchText,kind,scope,menuOpen:toolbarMenuOpen,marketDiscoveryAvailable,
      storeWebsiteStatus:OFFICIAL_STORE_WEBSITE.status,locale:language(),
      language:localeController?.getPreference?.()||language(),
      webFeatures:webFeaturesModel(),
      onSearch(value){if(disposed)return;searchText=value;query=value.trim();draw();},
      onMarket(){if(!disposed)openStoreWebsite();},
      onLanguageSettings(event){if(event?.isTrusted===true&&!disposed)openLanguageSettings();},
      onDiscover(event){if(!disposed)void detectPageInstall(event);},
      onDiscoverFromMenu(event){
        if(event?.isTrusted!==true||disposed||!marketDiscoveryAvailable||scope!=='smart'||kind==='page'||busy||pendingKey)return;
        scope='available';closeMenu(true);draw();void detectPageInstall(event);
        requestAnimationFrame(()=>{if(!disposed&&document.activeElement===more)get('extension-center-discover')?.focus({preventScroll:true});});
      },
      onToggleMenu(){if(disposed)return;closeRowMenu();toolbarMenuOpen=!toolbarMenuOpen;syncFilters();},
      onCloseMenu:closeMenu,
      onKind(value){if(disposed)return;kind=value;draw();},
      onScope(value){if(disposed)return;scope=value;draw();},
      onReset(){if(disposed)return;kind='all';scope='smart';draw();},
      onImport(){
        if(disposed)return;
        // Close the menu, keeping its visible trigger as ToolHost's focus return target.
        // Only the existing trusted Host may open ImportSheet or review install bytes.
        closeMenu();closeRowMenu();
        if(more?.isConnected&&!more.closest?.('[hidden]'))more.focus({preventScroll:true});
        runWhenToolsReady({run(){
          try{
            if(sidebarTools.openImport?.()===true)clearInstallerError();
            else message(importBusy,'error');
          }catch(error){
            message(()=>t('importOpenFailed')+errorText(error),'error');
          }
        }});
      },
      onImportFiles:importFiles,
      localeManager:languageManager?{...languageManager,service:toolLocaleService,
        tools:installed.filter(tool=>tool.localization),localeController,
        onClose(){languageManager=null;syncFilters();}}:null,
      onReload(){if(disposed)return;closeMenu();message(()=>t('refreshing'),'loading','loading');
        void readDiscoveryChannel();void readOfficial();void readPageOfficial();void refresh();},
      onLanguage(value){if(disposed)return;void localeController?.setLocale(value).catch(error=>{
        message(()=>t('languageSaveFailed')+errorText(error),'error');syncLanguage();
      });}
    });
  }
  const restoreRowFocus=(key,action)=>{
    const buttons=[...list.querySelectorAll('button[data-extension-key]')]
      .filter(b=>b.dataset.extensionKey===key);
    const target=buttons.find(b=>b.dataset.extensionAction===action)||
      (action==='web-feature-recovery'&&buttons.find(b=>b.dataset.extensionAction==='main'))||
      buttons.find(b=>b.dataset.extensionAction==='more')||
      buttons.find(b=>b.dataset.extensionAction==='main');
    if(!target)return false;
    target.focus({preventScroll:true});return true;
  };
  let rowMenuKey=null,rowMenuTrigger=null,rowMenuEntry=null;
  function matchesRowMenu(current,row){
    return current?.enabled===row.enabled&&current?.stateKnown===row.stateKnown&&
      (row.kind==='page'?samePageIdentity(current,pageIdentity(row)):
        current?.installed&&sameSidebarToolPackage(current.record,row.record)&&current.installEpoch===row.installEpoch);
  }
  function closeRowMenu(returnFocus=false){
    const key=rowMenuKey,trigger=rowMenuTrigger;
    rowMenuKey=null;rowMenuTrigger=null;rowMenuEntry=null;
    if(returnFocus){
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
      else if(key)restoreRowFocus(key,'more');
    }
    extensionList.renderRowMenu([]);
    extensionList.setMenuKey(null);
  }
  async function readPinnedState(){
    const id=++pinReadSequence;
    if(!appStatusKnown&&!pageStatusKnown)return false;
    const keys=[
      ...(appStatusKnown?installed.map(tool=>'app:'+tool.id):[]),
      ...(pageStatusKnown?pages.map(row=>'page:'+row.programId):[])
    ];
    try{
      const saved=keys.length?await api.storage.local.get(keys.map(extensionCenterPinStorageKey)):{};
      if(disposed||id!==pinReadSequence)return false;
      const next=new Set(pinnedKeys);
      if(appStatusKnown)for(const key of next)if(key.startsWith('app:'))next.delete(key);
      if(pageStatusKnown)for(const key of next)if(key.startsWith('page:'))next.delete(key);
      for(const key of keys){
        const pin=saved[extensionCenterPinStorageKey(key)];
        if(pin===true||(pin===undefined&&defaultPinnedKeys.has(key)))next.add(key);
      }
      pinnedKeys=next;pinStateKnown=true;
      return true;
    }catch(error){
      if(disposed||id!==pinReadSequence)return false;
      pinnedKeys=new Set();pinStateKnown=false;
      // A preference read must never overwrite an active install/Host action receipt.
      return false;
    }
  }
  async function setExtensionPinned(row,pinned,event){
    if(!event?.isTrusted||disposed||rowBusy(row?.key)||!pinStateKnown||!row?.installed||row.stateKnown===false)return;
    const current=find(row.key);
    if(!current?.installed||current.kind!==row.kind||current.stateKnown===false)return;
    pendingKey=row.key;draw();
    const storageKey=extensionCenterPinStorageKey(row.key);
    try{
      await api.storage.local.set({[storageKey]:Boolean(pinned)});
      const saved=await api.storage.local.get([storageKey]);
      if(saved[storageKey]!==Boolean(pinned))throw uiError('pinSaveUnconfirmed');
      if(pinned)pinnedKeys.add(row.key);else pinnedKeys.delete(row.key);
      message(()=>t(pinned?'pinSaved':'unpinSaved',{title:titleOf(row)}),'success','action');
    }catch(error){
      await readPinnedState();
      message(()=>t('pinSaveFailed')+errorText(error),'error');
    }finally{
      pendingKey=null;
      if(!disposed){draw();if(selectedKey)renderDetail();else restoreRowFocus(row.key,'more');}
    }
  }
  function showRowMenu(key,trigger){
    if(rowBusy(key)||disposed)return;
    if(rowMenuKey===key){closeRowMenu(true);return;}
    const row=find(key);if(!row?.installed)return;
    closeRowMenu();closeMenu();
    rowMenuKey=key;rowMenuTrigger=trigger;rowMenuEntry=row;
    extensionList.setMenuKey(key);
    const menuItems=[];
    const add=(label,fn,actionId)=>{
      const activate=event=>{
        const current=find(row.key);
        if(!event?.isTrusted||disposed||rowBusy(row.key)||rowMenuEntry!==row||!matchesRowMenu(current,row))return;
        closeRowMenu(true);fn(event);
      };
      menuItems.push({id:actionId,label,onClick:activate});
    };
    if(pinStateKnown&&row.stateKnown!==false){
      const pinned=pinnedKeys.has(row.key);
      add(t(pinned?'unpinAction':'pinAction'),event=>{void setExtensionPinned(row,!pinned,event);},pinned?'unpin':'pin');
    }
    if(row.kind==='app'){
      if(row.stateKnown!==false)
        add(t('settingsAction'),()=>{backIfNeeded();openAppSettings(row,'more');},'settings');
      if(row.queueReviewRelease)
        add(t('reviewUpdateAction'),event=>{void reviewQueueProduct(row,event);},'queue-review');
      else if(row.update&&row.release)add(t('reviewUpdateAction'),event=>openReview(row.key,event),'update');
    }else if(row.kind==='page'){
      add(t(pageUpdateAction(row)),()=>openPageUpdateReview(row),'update');
      add(t('developAction'),()=>{if(taskWorkbench.navigate('develop')!==false)backIfNeeded();},'develop');
    }
    if(row.queueProduct)add('管理发送队列',()=>openDetail(key,'more'),'queue-manage');
    else if(row.kind==='app'&&row.stateKnown===false)
      add(t('refreshTrusted'),event=>{if(event?.isTrusted===true)void refresh();},'refresh-status');
    if(row.stateKnown!==false&&!row.queueProduct)
      add(t('uninstallAction'),event=>openListUninstallReview(row.key,event),'uninstall');
    if(row.kind==='app'&&!row.queueProduct&&row.stateKnown!==false&&typeof sidebarTools.toggleEnabled==='function'){
      add(row.enabled?t('disableApp'):t('enableApp'),event=>{
          const origin=doc.activeElement;
          // Dispatch under the originating trusted click, before any Promise
          // or await; the original Sidebar Host keeps package/epoch/draft authority.
          const invoke=()=>sidebarTools.toggleEnabled(row.id,event,{expectedPackage:row.record,
            expectedEpoch:row.installEpoch,expectedEnabled:row.enabled});
          const canToggleLatest=()=>{
            const current=find(row.key);
            return Boolean(current?.installed&&current.stateKnown!==false&&
              sameSidebarToolPackage(current.record,row.record)&&
              (current.installEpoch??null)===(row.installEpoch??null)&&
              current.enabled===row.enabled&&inToolsTab()&&!busy&&!pendingKey);
          };
          let result;
          if(sidebarToolsReady){
            try{result=invoke();}
            catch(error){message((error?.code||'E_TOOL')+'：'+errorText(error),'error');return;}
          }else{
            result=(async()=>{
              await waitSidebarToolsReady();
              if(disposed||!canToggleLatest())return false;
              return invoke();
            })();
          }
          togglingKeys.add(row.key);draw();
          // Host false may mean an unsaved-draft confirmation is pending.
          // Only a true Host result AND a fresh matching persistent record earn success.
          void (async()=>{
            let outcome,operationError,readback=false;
            try{outcome=await result;}catch(error){
              operationError=error;
              if(!disposed)message((error?.code||'E_TOOL')+'：'+errorText(error),'error');
            }
            try{readback=await refreshToggleState('app');}catch(error){operationError??=error;}
            togglingKeys.delete(row.key);
            if(disposed)return;
            const current=find(row.key);
            if(operationError)message((operationError?.code||'E_TOOL')+'：'+
              String(operationError?.message||operationError),'error');
            else if(outcome===true&&readback&&appStatusKnown&&current?.installed&&
              sameSidebarToolPackage(current.record,row.record)&&current.enabled===!row.enabled)
              message(()=>t('appToggleConfirmed',{state:current.enabled?t('enableVerb'):t('disableVerb')}),'success','action',{hostNotified:true});
            else if(outcome===false)
              message(()=>t('toggleDeferred'),'error');
            else message(()=>t('toggleUnconfirmed'),'error');
            const restore=doc.activeElement===origin||doc.activeElement===doc.body;
            draw({keepRowMenu:true});
            if(selectedKey)renderDetail();
            else if(restore&&origin?.dataset?.extensionKey===row.key&&!rowMenuKey)
              restoreRowFocus(row.key,'more');
          })();
      },'toggle');
    }else if(row.kind==='page'&&row.stateKnown!==false&&!pageRequiresInstallReview(row.record.installed)){
      add(pageActionLabel(row.record.installed,true),
        event=>{void togglePage(row,event);},'toggle');
    }
    extensionList.renderRowMenu(menuItems,{
      key,title:titleOf(row),trigger,onClose:closeRowMenu
    });
  }

  // List reviews pin the actual installed identity. The sole trusted Host
  // continues to own the app registry and Page Authority native deregistration.
  function syncListUninstallReview(){
    const review=listUninstallReview;
    extensionList.renderUninstall?.(review?{
      title:t('uninstallNamed',{title:find(review.key)?titleOf(find(review.key)):review.title}),
      text:review.kind==='queue'?'将依次撤销网页能力与侧栏安装。任一步失败立即停止，不自动重试；网页中的旧效果可能需要刷新。':review.kind==='page'
        ?t('pageListUninstall')
        :review.id===SEND_QUEUE_PIN.toolId&&find(review.key)?.pageCompanion?.installed
          ?'本操作仅卸载队列管理界面；已安装的 Page 网页发送能力仍保留，可在「网页增强」中单独停用或卸载。不会自动迁移或覆盖消息。'
          :t('appUninstallConsequence'),
      busy:Boolean(busy||pendingKey),
      identity:{key:review.key,kind:review.kind,version:review.kind==='page'
        ?find(review.key)?.version:review.package?.version},
      onCancel:cancelListUninstallReview,onConfirm:confirmListUninstallReview
    }:null);
  }
  function matchesListReview(row,review){
    if(review?.kind==='queue')return Boolean(row?.installed&&row.queueProduct&&
      sameSidebarToolPackage(row.record,review.package)&&
      (review.pageIdentity?sameQueuePageIdentity(find('page:'+SEND_QUEUE_PIN.pageProgramId)?.record?.installed,review.pageIdentity):
        !find('page:'+SEND_QUEUE_PIN.pageProgramId)?.installed));
    return Boolean(row?.installed&&row.kind===review?.kind&&
      (review.kind==='page'?samePageIdentity(row,review.identity):
        sameSidebarToolPackage(row.record,review.package)));
  }
  function openListUninstallReview(key,event){
    if(!event?.isTrusted||disposed||rowBusy(key)||listUninstallReview||uninstallReview)return;
    const row=find(key);
    if(!row?.installed||row.stateKnown===false)return;
    if(row.kind==='page'){
      const identity=pageIdentity(row);
      if(!identity?.installationId||!Number.isSafeInteger(identity.expectedGeneration)){
        message(()=>t('uninstallIdentityIncomplete'),'error');return;
      }
      uninstallReview=Object.freeze(identity);
      listUninstallReview=Object.freeze({key,kind:'page',id:row.id,title:titleOf(row),identity});
    }else{
      listUninstallReview=Object.freeze({key,kind:'app',id:row.id,title:titleOf(row),
        package:structuredClone(row.record)});
    }
    closeRowMenu();closeMenu();syncListUninstallReview();
  }
  function cancelListUninstallReview(event){
    if(!event?.isTrusted||busy||pendingKey)return;
    if(listUninstallReview?.kind==='page')uninstallReview=null;
    listUninstallReview=null;syncListUninstallReview();
  }
  async function confirmListUninstallReview(event){
    if(!event?.isTrusted||disposed||busy||pendingKey||!listUninstallReview)return;
    const review=listUninstallReview;
    if(!matchesListReview(find(review.key),review)){
      cancelListUninstallReview(event);
      message(()=>t('uninstallIdentityChanged'),'error');return;
    }
    // Page uses the existing generation-bound native unregister + receipt
    // readback below. No alternate authority or duplicate removal sequence.
    if(review.kind==='page')return confirmPageUninstall(event);
    if(review.kind==='queue')return removeQueueProduct(review,event);
    busy=true;pendingKey=review.key;draw();
    let outcome,operationError,readback=false;
    try{
      try{
        if(!sidebarToolsReady){
          await waitSidebarToolsReady();
          if(disposed)return;
          if(!matchesListReview(find(review.key),review))
            throw Object.assign(new Error(t('uninstallIdentityChanged')),{code:'E_TOOL_CHANGED'});
        }
        outcome=await sidebarTools.uninstallFromList(review.id,review.package,event);
      }catch(error){operationError=error;}
      try{readback=await refresh({appReadback:true});}catch(error){operationError??=error;}
      if(disposed)return;
      if(operationError)message(()=>(operationError.code||'E_TOOL_UNINSTALL')+'：'+
        String(operationError.message||operationError)+
        t('noAutoRetry'),'error');
      else if(outcome===true&&readback&&appStatusKnown&&!find(review.key)?.installed&&
        !pendingCleanups.has(review.id)){
        forgetUninstalledDetail(review.key);
        message(()=>t('uninstallComplete'),'success','action',{hostNotified:true});
      }
      else if(readback&&appStatusKnown&&!find(review.key)?.installed&&pendingCleanups.has(review.id))
        message(()=>t('uninstallCleanupPending'),'error');
      else if(outcome===false)
        message(()=>t('uninstallDeferred'),'error');
      else message(()=>t('uninstallUnconfirmed'),'error');
    }finally{
      busy=false;pendingKey=null;listUninstallReview=null;
      if(!disposed){draw();if(selectedKey)renderDetail();else search?.focus?.({preventScroll:true});}
    }
  }

  function rowDescription(row){
    const disableStatus=row.kind==='page'&&describePageDisableStatus(row.record?.installed,language());
    const reason=pendingKey===row.key||togglingKeys.has(row.key)?t('processing'):row.cleanupPending?t('cleanupPending'):
      !row.installed?(row.kind==='page'
        ?(row.release?.status==='blocked'?t('installBlocked')+row.release.blockedReason:t('installNeedsPermission'))
        :t('installAvailable')):row.stateKnown===false?t('stateUnverified'):
      row.enabled===false?(disableStatus?.status||''):
      row.kind==='page'&&(row.record?.installed?.authorization?.status==='suspended'||
        row.record?.installed?.error?.code==='E_PERMISSION')?t('siteAccessRestricted'):
      row.kind==='page'&&row.record?.installed?.nativeState==='blocked'?t('nativeRestore'):
      row.pageCompanion&&row.pageCompanion.state!=='registered'?'网页发送能力未就绪':
      row.kind==='page'&&row.record?.installed?.nativeState&&
        !['registered','waiting-user-scripts','paused-user-scripts','activation-unconfirmed'].includes(row.record.installed.nativeState)?
        t('registrationPending'):'';
    return reason?reason+' · '+descriptionOf(row):descriptionOf(row);
  }
  function listWebRecovery(row){
    const feature=webFeature(row);
    if(!feature?.onCheck)return null;
    const configure=companionChromeAccess===false;
    return {...feature,configure,busy:webFeatureSettings().busy,
      label:t(configure?'companionConfigure':'companionCheck'),
      description:t(configure?'companionSwitchOff':companionChromeAccess!==true?'companionChromeUnknown':
        feature.state==='unknown'?'companion_unknown':'companionNeedsCheck')};
  }
  function draw({keepRowMenu=togglingKeys.size>0}={}){
    if(disposed)return;
    if(listUninstallReview&&!busy&&!pendingKey&&
      !matchesListReview(find(listUninstallReview.key),listUninstallReview)){
      listUninstallReview=null;uninstallReview=null;
      message(()=>t('listIdentityChanged'),'error');
    }
    const active=doc.activeElement;
    const key=list.contains(active)?active?.dataset?.extensionKey:null;
    const action=active?.dataset?.extensionAction;
    const menuFocusKey=get('extension-center-row-menu')?.contains(active)?rowMenuKey:null;
    const rows=prioritizePinnedExtensionEntries(
      filterExtensionEntries(all().map(row=>({...row,title:titleOf(row),description:descriptionOf(row)})),{query,kind,scope}),pinnedKeys);
    const menuStillCurrent=keepRowMenu&&rowMenuEntry&&!rowBusy(rowMenuKey)&&
      matchesRowMenu(rows.find(row=>row.key===rowMenuKey),rowMenuEntry);
    if(!menuStillCurrent)closeRowMenu();
    // A cleanup journal is not an installed app or a trusted Catalog release.
    // Show a recovery-only control in discovery even if the catalog is offline.
    const orphaned=scope==='available'&&appStatusKnown&&kind!=='page'?
      [...pendingCleanups].filter(id=>!official.some(release=>release.toolId===id)&&
        (!query||id.toLocaleLowerCase().replace(/[\s-]+/g,'').includes(
          query.toLocaleLowerCase().replace(/[\s-]+/g,''))||
          t('cleanupPending').includes(query))):[];
    extensionList.renderRecoveries({
      ids:orphaned,busy:Boolean(busy||pendingKey),
      onRetry(id,event){void retryCleanup({id,key:'app:'+id,cleanupPending:true},event);}
    });
    extensionList.renderRows({
        rows:rows.map(row=>({
          key:row.key,title:titleOf(row),kind:row.kind,type:typeOf(row),
          description:rowDescription(row),installed:row.installed,enabled:row.enabled,
          stateKnown:row.stateKnown,pinned:row.pinned,
          // Bind a verified online candidate to the actual installed bytes.
          // The bundled Catalog need not contain the newer online version.
          installedUpdateIdentity:row.kind==='app'&&row.installed&&appStatusKnown&&
            row.stateKnown!==false&&!row.queueReviewRelease&&!row.queueProduct&&!row.cleanupPending&&
            /^[a-f0-9]{64}$/.test(sources[row.id]?.sha256||'')?
            {id:row.id,version:row.version,sha256:sources[row.id].sha256}:null,
          updateIdentity:row.kind==='app'&&row.installed&&appStatusKnown&&
            row.stateKnown!==false&&!row.queueReviewRelease&&
            !row.queueProduct&&!row.cleanupPending&&row.update===true&&
            sources[row.id]?.kind==='market'&&row.release?.id==='opendesk/'+row.id&&
            /^[a-f0-9]{64}$/.test(row.release?.sha256||'')?
            {id:row.id,fromVersion:row.version,source:row.release.id,
              version:row.release.version,sha256:row.release.sha256}:null,
          primaryAction:resolveExtensionPrimaryAction(row)?t('open'):
            row.kind==='page'&&row.installed?t('managePageAction'):
            row.kind==='app'&&row.installed&&row.stateKnown!==false&&!row.queueProduct?t('settingsAction'):null,
          webRecovery:scope==='available'?null:listWebRecovery(row),onSelect:event=>openRow(row,event)
        })),
        busy:Boolean(busy||pendingKey),pendingKey,togglingKeys:[...togglingKeys],
        onMore:showRowMenu
      });
    const showEmpty=rows.length===0&&orphaned.length===0&&hasLoaded&&
      !(statusOrigin==='read'&&dataError?.some(row=>row.updateDeferred));
    const emptyText=dataError?
      t('readStateFailed'):
      query?t('noMatches'):scope==='available'?t('noCandidates'):
      kind==='page'?t('noInstalledPages'):t('noInstalled');
    const countText=!hasLoaded?t('loading'):
      dataError?t('partialStatus'):t('count',{count:rows.length});
    const showLoading=!hasLoaded&&!dataError&&!pageUpdatePending&&rows.length===0&&orphaned.length===0;
    extensionList.renderFeedback({showLoading,showEmpty,emptyText,countText});
    syncFilters();
    syncListUninstallReview();
    if(!busy&&!pendingKey){
      if(key)restoreRowFocus(key,action);
      else if(menuFocusKey&&!menuStillCurrent&&!restoreRowFocus(menuFocusKey,'more'))
        search.focus({preventScroll:true});
    }
  }
  async function readDiscoveryChannel(){
    const generation=++discoveryChannelGeneration;
    try{
      const channel=await loadMarketChannel(api);
      if(disposed||generation!==discoveryChannelGeneration)return;
      marketDiscoveryAvailable=channel?.enabled===true;
    }catch{
      if(disposed||generation!==discoveryChannelGeneration)return;
      // A missing or untrusted release channel is not a usable install entry.
      marketDiscoveryAvailable=false;
    }
    syncFilters();
  }
  function discoveredAppInstalled(release){
    return appStatusKnown&&release&&installed.some(tool=>tool.id===release.toolId&&tool.version===release.version)&&
      sources[release.toolId]?.kind==='market'&&sources[release.toolId].sha256===release.sha256;
  }
  function renderPageDiscovery(){
    if(disposed)return;
    const alreadyInstalled=discoveredAppInstalled(pageDiscovery?.release);
    extensionList.renderDiscovery?.(pageDiscovery?{
      state:alreadyInstalled?'installed':pageDiscovery.state,title:pageDiscovery.release?.packageTitle||pageDiscovery.title||t('currentPage'),
      version:pageDiscovery.subject?.version||null,origin:pageDiscovery.pageOrigin||null,
      message:alreadyInstalled?t('installed'):
        typeof pageDiscovery.message==='function'?pageDiscovery.message():pageDiscovery.message||'',
      busy:Boolean(pageDiscovery.busy),code:alreadyInstalled?null:pageDiscovery.code||null,
      onReview:reviewDiscoveredPage,onInstalled:openDiscoveredApp,onRetry:detectPageInstall,onDismiss(){
        discoveryGeneration++;pageDiscovery=null;renderPageDiscovery();
        // Return keyboard focus to the persistent contextual action after close.
        get('extension-center-discover')?.focus({preventScroll:true});
      }
    }:null);
  }
  function openDiscoveredApp(event){
    const release=pageDiscovery?.release;
    if(event?.isTrusted!==true||!discoveredAppInstalled(release))return;
    void openInstalledAppDetail({id:release.toolId,marketId:release.id,version:release.version,sha256:release.sha256});
  }
  async function detectPageInstall(event){
    if(disposed||busy||pendingKey||pageDiscovery?.busy||
      pageDiscovery?.state==='loading'||event?.isTrusted!==true)return;
    closeMenu();
    const generation=++discoveryGeneration;
    // Capture synchronously at the actual user action, not after slow
    // catalog/channel fetches that could observe a different active tab.
    let target;
    try{target=currentPageTarget.capture();}
    catch(error){
      pageDiscovery={state:'error',code:error?.code||'E_DISCOVERY_TARGET',
        message:String(error?.message||t('pageNotReady'))};
      renderPageDiscovery();return;
    }
    pageDiscovery={state:'loading',target,message:()=>t('checkingDeclaration')};renderPageDiscovery();
    try{
      const [channel,catalog]=await Promise.all([loadMarketChannel(api),loadOfficialCatalog({api})]);
      if(disposed||generation!==discoveryGeneration)return;
      const found=await discoverCurrentPageMarketInstall({
        api,currentPageTarget,channel,releases:catalog.apps,target
      });
      if(disposed||generation!==discoveryGeneration)return;
      pageDiscovery={...found,state:'found',
        message:()=>t('matchedDeclaration')};
    }catch(error){
      if(disposed||generation!==discoveryGeneration)return;
      // Preserve the captured document on every result (including empty/error).
      // The existing target subscription clears stale results after navigation.
      pageDiscovery=error?.code==='E_DISCOVERY_MISSING'
        ?{state:'empty',target,message:()=>t('noDeclaration')}
        :{state:'error',target,code:error?.code||'E_DISCOVERY',
          message:String(error?.message||t('invalidDeclaration'))};
    }
    renderPageDiscovery();
  }
  async function reviewDiscoveredPage(event){
    const selected=pageDiscovery;
    if(event?.isTrusted!==true||disposed||busy||pendingKey||selected?.state!=='found'||selected.busy||
      discoveredAppInstalled(selected.release))return;
    const generation=discoveryGeneration;
    const isCurrent=()=>!disposed&&generation===discoveryGeneration&&pageDiscovery?.subject===selected.subject;
    pageDiscovery={...selected,busy:true};renderPageDiscovery();
    try{
      await currentPageTarget.revalidate(selected.target);
      const [channel,{apps}]=await Promise.all([
        loadMarketChannel(api),loadOfficialCatalog({api})
      ]);
      const fresh=await discoverCurrentPageMarketInstall({
        api,currentPageTarget,channel,releases:apps,target:selected.target
      });
      if(fresh.href!==selected.href||fresh.release.sha256!==selected.release.sha256)
        throw Object.assign(new Error(t('declarationChanged')),{code:'E_DISCOVERY_CHANGED'});
      // Channel, page DOM and release bytes are all rechecked on the trusted
      // review gesture. Stale discoveries cannot open a different app.
      await waitSidebarToolsReady({official:true});
      if(!isCurrent())return;
      await currentPageTarget.revalidate(selected.target);
      if(!isCurrent())return;
      if(discoveredAppInstalled(fresh.release)){
        pageDiscovery={...selected,busy:false};renderPageDiscovery();return;
      }
      // Discovery is already inside the native Side Panel. Keep its verified
      // document, release and editor intact; use the original ImportSheet host.
      if(!sidebarTools.canPresentMarketReview()||
        sidebarTools.openOfficialReview(fresh.release.toolId,fresh.release,{fixedOfficial:true,onInstalled(){
          if(!isCurrent())return;
          discoveryGeneration++;pageDiscovery=null;renderPageDiscovery();
        }})!==true)
        throw Object.assign(new Error(t('reviewDeferred')),{code:'E_REVIEW_DEFERRED'});
      if(isCurrent())pageDiscovery={...selected,busy:false,
        message:()=>t('matchedDeclaration'),code:null};
    }catch(error){
      if(isCurrent()){
        const failure={code:error?.code||'E_DISCOVERY_REVIEW',message:errorText(error)};
        pageDiscovery=error?.code==='E_DISCOVERY_CHANGED'
          ?{...failure,state:'error',target:selected.target}
          :{...selected,...failure,busy:false};
      }
    }
    renderPageDiscovery();
  }
  // Store navigation is not an installation action. Prefer the existing
  // nonblocking Host toast near the user instead of a status below the list.
  function storeNotice(key,type='info',error=null){
    const content=()=>t(key)+(error?errorText(error):'');
    let shown=false;
    if(typeof notify==='function'){
      try{notify(content(),{type,position:'bottom-center'});shown=true;}catch{/* Keep inline fallback. */}
    }
    if(!shown||type==='error')message(content,type);
  }
  function openStoreWebsite(){
    void navigateOfficialStore(api).then(result=>{
      if(disposed)return;
      if(result.status==='coming_soon')storeNotice('storeComingSoon');
      else if(result.status==='invalid')storeNotice('storeConfigInvalid','error');
      else if(result.status==='failed')storeNotice('storeOpenFailed','error',result.error);
    });
  }
  // The original trusted review owns installation; selecting never executes tool JS.
  function openReview(key,event){
    const row=find(key);if(!row||row.kind!=='app'||!row.release)return;
    if(row.queueReviewRelease)return;
    if(row.cleanupPending){message(()=>t('cleanupBeforeInstall'),'error');return;}
    if(row.installed){
      // Menu and details use the same fresh Worker check as the inline button.
      // The old boolean "row.update" alone is never permission to update.
      if(event?.isTrusted!==true||row.update!==true||!appStatusKnown||
        sources[row.id]?.kind!=='market'||row.release.id!=='opendesk/'+row.id||
        !/^[a-f0-9]{64}$/.test(row.release.sha256||'')){
        message(()=>t('appReviewUnavailable'),'error');return;
      }
      const extra=(row.release.capabilities||[]).some(cap=>
        !row.record?.capabilities?.includes(cap));
      const candidate={
        kind:'sidebar-tool',id:row.id,fromVersion:row.version,
        version:row.release.version,sha256:row.release.sha256,
        source:row.release.id,ignoredAt:null,
        status:extra?'review_required':'available'
      };
      backIfNeeded();
      let attempt;
      try{attempt=openTrustedUpdateReview?.(candidate);}
      catch(error){message(errorText(error),'error');return;}
      void Promise.resolve(attempt).then(opened=>{
        if(!disposed&&opened!==true)message(()=>t('appReviewUnavailable'),'error');
      },error=>{if(!disposed)message(errorText(error),'error');});
      return;
    }
    const expectedSha=row.release.sha256,wasDetail=selectedKey===row.key;
    runWhenToolsReady({official:true,run(){
      const current=find(row.key);
      if(!current||current.kind!=='app'||current.installed||current.cleanupPending||
        current.queueReviewRelease||current.release?.sha256!==expectedSha||
        (wasDetail&&selectedKey!==row.key))return;
      backIfNeeded();
      if(sidebarTools.openOfficialReview(row.id)!==true)
        message(()=>t('appReviewUnavailable'),'error');
    }});
  }
  function openPageReview(key){
    const row=find(key);
    if(!row||row.kind!=='page'||row.release?.status!=='available')return;
    const baseline=row.release;
    runWhenToolsReady({run(){
      const current=find(key);
      if(!current||current.kind!=='page'||current.release?.status!=='available'||
        (current.release!==baseline&&current.release.sha256!==baseline.sha256))return;
      backIfNeeded();
      if(sidebarTools.openOfficialPageReview?.(current.release)!==true)
        message(()=>t('pageReviewUnavailable'),'error');
    }});
  }
  function pageUpdateAction(row){
    return row.id!==SCROLL_CONFIG_PROGRAM_ID&&row.update&&row.release?.status==='available'?
      'reviewUpdate':'importPagePackageAction';
  }
  function openPageUpdateReview(row){
    if(!samePageIdentity(find(row.key),pageIdentity(row)))return;
    if(pageUpdateAction(row)==='reviewUpdate')openPageReview(row.key);
    else{
      const expected=pageIdentity(row);
      runWhenToolsReady({run(){
        if(!samePageIdentity(find(row.key),expected))return;
        backIfNeeded();
        if(sidebarTools.openImport?.()!==true)message(()=>t('pageReviewUnavailable'),'error');
      }});
    }
  }
  function openAppSettings(row,returnAction){
    cancelReadyAction();
    const openNow=()=>sidebarTools.openSettings(row.id,{returnAction,expectedPackage:row.record,expectedEpoch:row.installEpoch});
    if(sidebarToolsReady){
      if(openNow()===false)message(()=>t('appOpenDeferred'),'error');
      return;
    }
    const target={kind:'app-settings',key:row.key,installEpoch:row.installEpoch};
    openingAppUse=target;
    void Promise.resolve(sidebarTools.ready).catch(()=>{}).then(()=>{
      if(disposed||openingAppUse!==target)return;
      openingAppUse=null;
      const latest=find(row.key);
      if(!latest?.installed||rowBusy(row.key)||!inToolsTab()||
         !sameSidebarToolPackage(latest.record,row.record)||(latest.installEpoch??null)!==(row.installEpoch??null)||
         openNow()===false)
        message(()=>t('appOpenDeferred'),'error');
    });
  }
  function openRow(baseline,event){
    if(event?.isTrusted!==true||disposed||rowBusy(baseline.key)||selectedKey||openingAppUse)return;
    const row=find(baseline.key);
    if(!row||row.enabled!==baseline.enabled||row.stateKnown!==baseline.stateKnown)return;
    if(row.kind==='page'&&row.installed?!samePageIdentity(row,pageIdentity(baseline)):
        row.record!==baseline.record||row.release!==baseline.release||row.installEpoch!==baseline.installEpoch)return;
    if(!resolveExtensionPrimaryAction(row)){
      if(row.kind==='app'&&row.installed&&row.stateKnown!==false&&!row.queueProduct){
        openAppSettings(row,'main');
        return;
      }
      openDetail(row.key,'main');
      return;
    }
    void openListApp(row);
  }
  function openAppUse(row){
    try{
      if(sidebarTools.openTool(row.id,{expectedPackage:row.record,expectedEpoch:row.installEpoch}))return true;
      message(()=>t('appOpenDeferred'),'error');
    }catch(error){message((error?.code||'E_TOOL_OPEN')+'：'+errorText(error),'error');}
    return false;
  }
  async function openListApp(row){
    const target={kind:'app-use',key:row.key,installEpoch:row.installEpoch};
    const current=()=>!disposed&&openingAppUse===target&&!selectedKey&&!rowBusy(row.key)&&inToolsTab();
    if(isSidePanel()===false){
      if(sidebarToolsReady){openAppUse(row);return;}
      cancelDetailRestore();
      closeRowMenu();
      openingAppUse=target;
      extensionList.renderView('opening');
      await Promise.resolve(sidebarTools.ready).catch(()=>{});
      if(disposed||openingAppUse!==target)return;
      const activeTarget=current();
      openingAppUse=null;
      if(!selectedKey)extensionList.renderView('list');
      if(activeTarget)openAppUse(row);
      return;
    }
    cancelDetailRestore();
    closeRowMenu();
    openingAppUse=target;
    extensionList.renderView('opening');
    // Make the navigation durable before the tool is visible and can be closed.
    const written=await recordDetail(target,null,current);
    if(disposed||openingAppUse!==target)return;
    if(!sidebarToolsReady){
      await Promise.resolve(sidebarTools.ready).catch(()=>{});
      if(disposed||openingAppUse!==target)return;
    }
    const opened=current()&&openAppUse(row);
    if(opened&&isSidePanel()===true)activeAppUse=target;
    else if(written)recordDetail(null,target);
    openingAppUse=null;
    if(!selectedKey)extensionList.renderView('list');
  }
  function exitAppUse(id){
    const target=openingAppUse??activeAppUse;
    if(!target||(id&&target.key!=='app:'+id))return;
    openingAppUse=null;activeAppUse=null;
    recordDetail(null,target);
    if(!disposed&&!selectedKey)extensionList.renderView('list');
  }
  function openDetail(key,returnAction='main',{restore=false}={}){
    const row=find(key);if(disposed||!row||(scope!=='available'&&!row.installed&&!row.queueProduct?.pageInstalled))return;
    let written;
    if(!restore){
      cancelDetailRestore();
      exitAppUse();
      if(row.installed)written=recordDetail(row.key);
      else if(selectedInstalled)recordDetail(null,selectedKey);
    }
    closeRowMenu();
    clearActionMessage();
    selectedInstalled=row.installed;uninstallReview=null;siteUpgradeError='';
    // A detail belongs to one reviewed package/revision, not merely a reusable ID.
    // Enable/disable and Page authorization may change without replacing that identity.
    selectedIdentity=row.kind==='app'?
      (row.installed?{kind:'app-installed',package:structuredClone(row.record),installEpoch:row.installEpoch}:
        {kind:'app-release',version:row.version,sha256:row.release?.sha256}):
      (row.installed?{kind:'page-installed',manifestHash:row.record?.manifestHash,
        revision:row.record?.installed?.revision,sourceHash:row.record?.installed?.sourceHash,
        installationId:row.record?.installed?.authorization?.installationId??null}:
        {kind:'page-release',version:row.release?.version,revision:row.release?.revision,
          sha256:row.release?.sha256??null,status:row.release?.status});
    focusKey=key;focusAction=returnAction;
    listScroll=listScroller?.scrollTop||0;selectedKey=key;detailFocusAction=null;
    scrollDetailSnapshot=row.kind==='page'&&row.installed&&row.id===SCROLL_CONFIG_PROGRAM_ID?row:null;
    closeMenu();
    const identity=selectedIdentity;
    const showDetail=()=>{
      if(disposed||selectedIdentity!==identity)return;
      renderDetail();
      if(selectedIdentity!==identity)return;
      extensionList.renderView('detail');workspace?.scrollTo?.({top:0});
      if(!restore)get('extension-center-back')?.focus({preventScroll:true});
    };
    if(written){
      // The native close button can destroy this document immediately. A
      // visible detail means its entry transaction has already settled.
      extensionList.renderView('opening');
      void written.then(showDetail);
    }else showDetail();
    if(!restore&&row.kind==='page'&&row.installed&&!busy&&!pendingKey&&!pendingPageReads)void refresh();
    if(row.installed)void readDetailPreference(row.key);
  }
  async function openInstalledAppDetail({marketId,id,version,sha256}={},{verifyPackage=false}={}){
    if(disposed||busy||pendingKey||typeof id!=='string'||!id||
      marketId!=='opendesk/'+id||typeof version!=='string'||!version||
      typeof sha256!=='string'||!/^[a-f0-9]{64}$/.test(sha256))return false;
    // Read the installed registry and check the pinned package identity.
    await waitSidebarToolsReady();
    if(disposed||!await refresh({appReadback:true})||disposed)return false;
    const row=find('app:'+id),source=sources[id];
    if(!row||row.kind!=='app'||row.installed!==true||row.stateKnown!==true||row.version!==version||
      !(verifyPackage?await sidebarToolPackageHash(row.record)===sha256:source?.kind==='market'&&source.sha256===sha256)){
      message('当前已安装应用的版本或发行身份已变化，请核对原安装结果。','error');
      return false;
    }
    if(disposed||busy||pendingKey)return false;
    if(verifyPackage){
      const latest=find(row.key);
      if(!latest?.stateKnown||latest.installEpoch!==row.installEpoch||!sameSidebarToolPackage(latest.record,row.record))return false;
    }
    if(activeAppUse&&(!sidebarTools.canPresentMarketReview?.()||!sidebarTools.closeTool()))return false;
    // Return navigation must reveal the newly installed row, despite older filters.
    if(!filterExtensionEntries(all(),{query,kind,scope}).some(item=>item.key===row.key)){
      query='';searchText='';kind='all';scope='smart';draw();
    }
    openDetail(row.key,'main');
    return selectedKey===row.key;
  }
  async function openInstalledMarketApp({marketId,id,version,sha256}={}){
    if(disposed||busy||pendingKey||marketId!=='opendesk/'+id||
      typeof id!=='string'||typeof version!=='string'||!/^[a-f0-9]{64}$/.test(sha256||''))
      return false;
    await waitSidebarToolsReady();
    if(disposed||busy||pendingKey)return false;
    // The Side Panel rechecks the actual persisted bytes/provenance/enablement,
    // never trusts an external publisher's claimed same-ID/same-version match.
    const observed=await readMarketInstallStatus(api,{subject:{kind:'app',marketId,version},consumedAt:null});
    if(observed.currentInstallation!=='installed'||observed.enabled!==true)return false;
    if(!await refresh({appReadback:true})||disposed)return false;
    const row=find('app:'+id),source=sources[id];
    if(!row||row.kind!=='app'||row.installed!==true||row.stateKnown!==true||
      row.enabled!==true||row.version!==version||source?.kind!=='market'||source.sha256!==sha256)
      return false;
    if(taskWorkbench.navigate('tools')===false)return false;
    try{
      if(!sidebarTools.openTool(id,{userInitiated:true}))return false;
      backIfNeeded();return true;
    }
    catch(error){message((error?.code||'E_TOOL_OPEN')+'：'+errorText(error),'error');return false;}
  }
  async function openInstalledLocalTool({id,version}={}){
    if(disposed||busy||pendingKey||typeof id!=='string'||typeof version!=='string')return false;
    await waitSidebarToolsReady();
    if(disposed||busy||pendingKey||!await refresh({appReadback:true})||disposed)return false;
    const row=find('app:'+id);
    if(!row||row.kind!=='app'||row.installed!==true||row.stateKnown!==true||
      row.enabled!==true||row.version!==version)return false;
    if(taskWorkbench.navigate('tools')===false)return false;
    try{
      if(!sidebarTools.openTool(id,{userInitiated:true}))return false;
      backIfNeeded();return true;
    }
    catch(error){message((error?.code||'E_TOOL_OPEN')+'：'+errorText(error),'error');return false;}
  }
  function back(reason,{remember=reason!==true}={}){
    if(disposed)return;
    cancelDetailRestore();
    if(remember&&selectedInstalled)recordDetail(null,selectedKey);
    if(reason!==true&&scrollDraft&&selectedKey==='page:'+SCROLL_CONFIG_PROGRAM_ID){
      scrollDraft=null;scrollAwaitingReview=false;
    }
    clearActionMessage();
    selectedKey=null;selectedInstalled=null;selectedIdentity=null;detailFocusAction=null;uninstallReview=null;
    scrollDetailSnapshot=null;
    // Retire the actual detail consumer, including its pending AI lease, when
    // leaving or uninstalling it. Hiding a stale model keeps effects alive.
    extensionList.renderDetail(null);
    extensionList.renderView('list');
    listScroller?.scrollTo?.({top:listScroll});
    if(!restoreRowFocus(focusKey,focusAction))search.focus({preventScroll:true});
  }
  // UI requests may create only a draft package. The original Installer owns
  // approval and cannot be bypassed by adding CSS selection data.
  async function reviewScrollSite(values,event,baseline){
    if(event?.isTrusted!==true||disposed||busy||pendingKey||
      selectedKey!==baseline?.key||!samePageIdentity(find(baseline?.key),baseline))return;
    const row=find(baseline.key),install=row?.record?.installed;
    if(row?.id!==SCROLL_CONFIG_PROGRAM_ID||!install||row.stateKnown===false||
      install.enabled!==true||install.authorization?.status!=='active'||
      install.nativeState!=='registered'||install.error)return;
    const detailIdentity=selectedIdentity;
    busy=true;siteUpgradeError='';renderDetail();
    try{
      const pkg=await client.request('prepareScrollSitePackage',{
        programId:SCROLL_CONFIG_PROGRAM_ID,
        origin:values.origin.trim(),
        pathScope:values.pathScope.trim()||'/',
        expectedInstalledManifestHash:install.manifestHash,
        expectedGeneration:install.authorization?.generation
      });
      if(disposed||selectedKey!==baseline.key||selectedIdentity!==detailIdentity)return;
      if(!samePageIdentity(find(baseline.key),baseline))
        throw scrollError('revisionChanged','E_REVISION');
      if(pkg?.programId!==SCROLL_CONFIG_PROGRAM_ID||!Number.isSafeInteger(pkg.revision)||pkg.revision===install.revision)
        throw scrollError('candidateMissing','E_SITE_REVIEW');
      await waitSidebarToolsReady();
      if(disposed||selectedKey!==baseline.key||selectedIdentity!==detailIdentity||!samePageIdentity(find(baseline.key),baseline))return;
      backIfNeeded();
      if(sidebarTools.openPagePackageReview?.(pkg,values.origin.trim(),async()=>{
        // Closing either a cancelled/denied review or a successful review
        // returns the same draft. Only a fresh Authority read decides access.
        if(disposed||!scrollAwaitingReview||!scrollDraft||selectedKey)return;
        scrollAwaitingReview=false;
        await refresh();
        if(!disposed&&find(baseline.key)?.installed&&!selectedKey)openDetail(baseline.key,'main');
      })!==true)
        throw scrollError('installerUnavailable','E_SITE_REVIEW');
      if(scrollDraft)scrollAwaitingReview=true;
      return true;
    }catch(error){
      if(!disposed){
        const description={key:'operationFailed',parameters:{code:error?.code||'E_SITE_REVIEW',detail:scrollErrorDetail(error)}};
        if(selectedKey){siteUpgradeError=description;renderDetail();}
        else message(()=>scrollNavigationMessageText(language(),description),'error');
      }
    }finally{
      busy=false;
      if(!disposed){if(selectedKey)renderDetail();else draw();}
    }
    return false;
  }
  function renderDetail(){
    if(disposed)return;
    const currentRow=find(selectedKey);
    // Keep only the open AI Scroll view on a read failure. This snapshot never
    // participates in registry lookup, uninstall, or any write identity check.
    const row=currentRow||(!pageStatusKnown&&scrollDetailSnapshot?.key===selectedKey?scrollDetailSnapshot:null);
    const identityChanged=Boolean(row&&row.installed===selectedInstalled&&(
      row.kind==='app'?
        (row.installed?
          (selectedIdentity?.kind!=='app-installed'||
            !sameSidebarToolPackage(row.record,selectedIdentity.package)||row.installEpoch!==selectedIdentity.installEpoch):
          (selectedIdentity?.kind!=='app-release'||row.version!==selectedIdentity.version||
            row.release?.sha256!==selectedIdentity.sha256)):
        (row.installed?(selectedIdentity?.kind!=='page-installed'||
          row.record?.manifestHash!==selectedIdentity.manifestHash||
          row.record?.installed?.revision!==selectedIdentity.revision||
          row.record?.installed?.sourceHash!==selectedIdentity.sourceHash||
          (row.record?.installed?.authorization?.installationId??null)!==selectedIdentity.installationId):
          (selectedIdentity?.kind!=='page-release'||
          row.release?.version!==selectedIdentity.version||
          row.release?.revision!==selectedIdentity.revision||
          (row.release?.sha256??null)!==selectedIdentity.sha256||
          row.release?.status!==selectedIdentity.status))
    ));
    if(!row||row.installed!==selectedInstalled||identityChanged){
      back(undefined,{remember:false});
      if(row&&!pageRemovalPending)message(()=>t('returnedToList'),'info');
      return;
    }
    const scrollDetail=Boolean(scrollDetailSnapshot);
    if(scrollDetail&&currentRow)scrollDetailSnapshot=currentRow;
    if(uninstallReview&&!pageRemovalPending&&!samePageIdentity(currentRow,uninstallReview)){
      uninstallReview=null;
      message(()=>t('pageReviewExpired'),'error');
    }
    const pendingReview=uninstallReview?.key===row.key?uninstallReview:null;
    const page=row.kind==='page'?row.record?.installed:null;
    const pageControl=page&&pageStatusKnown&&!pageReadPending?describeInstalledPageControl(page,pages,language()):null;
    const scriptsBlocked=page?.error?.code==='E_USER_SCRIPTS_UNAVAILABLE';
    const scriptsReadyForRecovery=scriptsBlocked&&companionChromeAccess===true&&pageControl?.canRestore;
    const companion=webFeature(row);
    const localCompanion=companion?.requiresUserScripts===true&&
      (row.kind==='app'?!['ready','disabled'].includes(companion.state):companion.onCheck)
      ?{...webFeatureSettings(),row:companion}:null;
    const confirmation=pendingReview?{
      text:t('pageUninstallConsequence'),
      onConfirm:confirmPageUninstall,onCancel:cancelPageUninstall
    }:null;
    {
      // React solely owns extension-center-detail-body; keep the authoritative
      // verified identity check and all existing Host/permission routes above.
      const focused=detailFocusAction||doc.activeElement?.dataset?.ecDetailAction;
      if(!busy&&!pendingKey)detailFocusAction=null;
      const actions=[];
      const identity=selectedIdentity;
      const isCurrentDetail=()=>{
        if(disposed||rowBusy(row.key)||selectedIdentity!==identity)return false;
        const current=find(row.key);
        // Page rows are fresh projections. Compare the pinned installation
        // identity, including its authorization generation, rather than wrappers.
        if(row.kind==='page')return row.installed?samePageIdentity(current,pageIdentity(row)):
          current?.installed===false&&current.release===row.release;
        return current?.record===row.record&&current?.release===row.release;
      };
      const add=(label,id,onClick)=>actions.push({label,id,onClick(event){
        if(isCurrentDetail())onClick(event);
      }});
      if(row.kind==='app'){
        if(row.queueReviewRelease)
          add('联合安装 / 更新审阅','queue-review',event=>{void reviewQueueProduct(row,event);});
        if(row.queueProduct){
          const companion=find('page:'+SEND_QUEUE_PIN.pageProgramId);
          if(companion?.installed){
            add(pageActionLabel(companion.record.installed),'queue-page-toggle',
              event=>{void togglePage(companion,event);});
            add('卸载网页能力…','queue-page-remove',event=>openUninstallReview(companion,event));
          }
          if(row.installed&&row.stateKnown!==false){
            add(row.queueProduct.state==='ready'?'停用整个产品':'恢复整个产品','queue-toggle',event=>{void toggleQueueProduct(row,event);});
            if(row.queueProduct.state!=='ready')add('停用整个产品','queue-disable',
              event=>{void toggleQueueProduct(row,event,false);});
            add('卸载整个产品…','queue-remove',event=>openQueueUninstall(row,event));
          }
        }
        if(!row.installed){
          if(row.cleanupPending)
            add(t('resumeCleanup'),'cleanup',event=>{void retryCleanup(row,event);});
          else if(!row.queueProduct&&!row.queueReviewRelease)add(t('reviewInstall'),'install',()=>openReview(row.key));
        }else{
          if(row.pageCompanion&&!row.queueProduct){
            add('网页能力','page-setup',()=>{
              const other=find('page:'+SEND_QUEUE_PIN.pageProgramId);
              if(other?.installed){openDetail(other.key,'main');return;}
              runWhenToolsReady({run(){
                const latest=find('page:'+SEND_QUEUE_PIN.pageProgramId);
                if(latest?.installed){openDetail(latest.key,'main');return;}
                backIfNeeded();
                if(sidebarTools.openImport?.()!==true)
                  message('请打开扩展导入区审阅 Page 候选包；当前没有已批准的自动安装发行。','error');
              }});
            });
          }
          if(row.stateKnown!==false)
            add(t('settings'),'settings',()=>{const origin=focusAction;backIfNeeded();openAppSettings(row,origin);});
          else add(t('reload'),'refresh-status',event=>{
            if(event?.isTrusted===true)void refresh();
          });
          if(row.update&&row.release&&!row.queueReviewRelease)add(t('reviewUpdate'),'update',event=>openReview(row.key,event));
        }
      }else if(row.kind==='page'&&!row.installed){
        if(row.release?.status==='available')add(t('reviewInstall'),'install',()=>openPageReview(row.key));
      }else if(row.installed&&!pendingReview){
        // These AI Page apps use one visible master switch, not two enable controls.
        if(row.stateKnown!==false&&!pageControl&&!pageReadPending)
          add(pageActionLabel(row.record.installed),'toggle',
            event=>{void togglePage(row,event);});
        add(t('uninstallPageAction'),'uninstall',event=>openUninstallReview(row,event));
        if(!pageControl&&!scrollDetail)add(t('refreshTrusted'),'refresh-status',event=>{
          if(event?.isTrusted===true)void refresh();
        });
      }
      extensionList.renderDetail({
        key:row.key,title:titleOf(row),type:typeOf(row),kind:row.kind,locale:language(),
        about:describeExtensionAbout(row),
        detailMemory:row.installed&&isSidePanel()===true?{
          ...detailPreferences.get(row.key),
          onChange:(enabled,event)=>{
            if(event?.isTrusted===true&&isCurrentDetail())void setDetailPreference(row.key,enabled);
          },
          onRetry:event=>{
            if(event?.isTrusted===true&&isCurrentDetail())void readDetailPreference(row.key);
          }
        }:null,
        description:row.kind==='page'?descriptionOf({...row,description:
          page?.description||row.release?.description||''}):descriptionOf(row),actions,busy:rowBusy(row.key),
        focusAction:focused,
        companion:localCompanion,
        scrollStatusRead:scrollDetail&&!pageControl?{
          state:pageReadPending?'checking':'failed',
          onRetry:event=>{
            if(event?.isTrusted!==true||disposed||busy||pendingKey||pageReadPending||pageStatusKnown||
              selectedIdentity!==identity)return false;
            void refresh();return true;
          }
        }:null,
        pageControl:pageControl?{
          ...pageControl,
          ...(scriptsReadyForRecovery?{status:t('pageScriptsReadyForRecovery'),note:t('pageScriptsRestoreNote')}:null),
          ...(localCompanion?{note:''}:null),
          busy:rowBusy(row.key),
          canRestore:pageControl.canRestore&&(!scriptsBlocked||companionChromeAccess===true),
          scriptsSettings:!localCompanion&&page.enabled===true&&companionChromeAccess!==true&&
            ((page.authorization?.status==='active'&&page.nativeState==='waiting-user-scripts')||
              page.error?.code==='E_USER_SCRIPTS_UNAVAILABLE')?webFeatureSettings():null,
          onReview:pageControl.needsInstallReview?event=>{
            if(event?.isTrusted===true&&isCurrentDetail())openPageUpdateReview(row);
          }:null,
          reviewLabel:pageControl.needsInstallReview?t(pageUpdateAction(row)):null,
          officialBlock:row.release?.status==='blocked'?row.release.blockedReason||t('releaseNotApproved'):null,
          onToggle:(value,event)=>{
            if(typeof value==='boolean'&&value!==page.enabled)void togglePage(row,event,value);
          },
          onRestore:event=>{
            if(pageControl.canRestore&&(!scriptsBlocked||companionChromeAccess===true))void togglePage(row,event,true);
          },
          onRefresh:event=>{
            if(event?.isTrusted===true&&!disposed&&!busy&&!pendingKey)void refresh();
          }
        }:null,
        installed:row.installed,enabled:row.enabled,cleanupPending:row.cleanupPending,
        version:row.version,source:sources[row.id]?{...sources[row.id],label:
          sources[row.id].kind==='unknown'?t('unknownSource'):sources[row.id].kind==='market'?
            t('sourceMarket',{id:'opendesk/'+row.id}):t('sourceMismatch')}:null,
        usageText:row.kind==='app'&&(row.installed||row.queueProduct)?installedAppUsage(row):'',
        sites:page?.pageRules?.matches||(row.kind==='page'?row.release?.sites:[])||[],
        scrollManager:row.kind==='page'&&row.installed&&row.id===SCROLL_CONFIG_PROGRAM_ID?(()=>{
          const pinned=pageIdentity(row);
          const versionParts=String(row.record?.installed?.version||'').split('.').map(Number);
          const supportsTurnPaging=versionParts.length===3&&versionParts.every(Number.isSafeInteger)&&
            (versionParts[0]>0||versionParts[1]>4||
              versionParts[1]===4&&versionParts[2]>=15);
          const supportsTurnCount=supportsTurnPaging&&
            (versionParts[0]>0||versionParts[1]>4||
              versionParts[1]===4&&versionParts[2]>=16);
          const supportsReplyPin=supportsTurnCount&&
            (versionParts[0]>1||(versionParts[0]===1&&(versionParts[1]>0||versionParts[2]>=1)));
          const request={programId:pinned.programId,manifestHash:pinned.manifestHash,
            installationId:pinned.installationId,expectedGeneration:pinned.expectedGeneration};
          const ensure=()=>{
            if(disposed||!samePageIdentity(find(row.key),pinned))
              throw scrollError('identityChanged','E_REVISION');
          };
          const target=async()=>{
            if(!currentPageTarget)throw scrollError('pageStateUnavailable','E_DOCUMENT_STALE');
            const captured=currentPageTarget.capture();
            const live=await currentPageTarget.revalidate(captured);
            return {tabId:live.tabId,frameId:0,documentId:live.documentId,
              expectedUrl:live.url,expectedWindowId:live.windowId};
          };
          // Observation handles stay local to this installed model. The model
          // receives only structural candidates, never the full page URL.
          const observations=new WeakMap();
          const assertObservation=async observation=>{
            const where=observations.get(observation);
            if(!where)throw scrollError('pageStateUnavailable','E_DOCUMENT_STALE');
            ensure();
            const live=await target();
            if(JSON.stringify(live)!==JSON.stringify(where))
              throw scrollError('pageStateUnavailable','E_DOCUMENT_STALE');
            ensure();return where;
          };
          const unknown=error=>scrollError('unknownWrite','E_CONFIG_UNKNOWN',{detail:scrollErrorDetail(error)});
          const mutate=async(method,payload,verify,authorization=null)=>{
            if(scrollWriteUnknown)throw unknown(scrollError('previousWriteUnknown'));
            if(authorization)await authorization.assertWrite();
            ensure();
            let result;
            try{result=await client.request(method,payload);}
            catch(error){
              // Explicit pre-commit rejections are safe. Lost/transport replies
              // might follow a committed CAS and must never be auto-replayed.
              if(['E_CONFIG_SCHEMA','E_CONFIG_SCOPE','E_CONFIG_DOM','E_CONFIG_CONFLICT',
                'E_PAGE_AUTHORIZATION','E_PERMISSION','E_GESTURE','E_DOCUMENT_STALE',
                'E_REVISION','E_SCROLL_RESTORE_SCOPE'].includes(error?.code))throw error;
              scrollWriteUnknown=true;throw unknown(error);
            }
            try{
              if(typeof result?.etag!=='string'||result?.value?.version!==1||
                !Array.isArray(result.value.sites)||!verify(result.value))
                throw scrollError('mismatchedReceipt');
              const confirmed=await client.request('readScrollSiteConfig',request);
              ensure();
              if(confirmed?.etag!==result.etag||JSON.stringify(confirmed.value)!==JSON.stringify(result.value))
                throw scrollError('mismatchedReadback');
              return confirmed;
            }catch(error){scrollWriteUnknown=true;throw unknown(error);}
          };
          return {
            locale:language(),turnPagingSupported:supportsTurnPaging,
            showTurnCountSupported:supportsTurnCount,pinReplyNavigationSupported:supportsReplyPin,
            identityKey:pinned.installationId+':'+pinned.manifestHash+':'+pinned.expectedGeneration,
            createConversation:()=>{
              ensure();
              return createScrollConversation?.({instanceId:crypto.randomUUID(),
                installEpoch:pinned.installationId+':'+pinned.expectedGeneration})||null;
            },
            openAIProviderSettings,
            aiUnknown:()=>scrollAIUnknown.has(JSON.stringify(pinned)),
            markAIUnknown:()=>scrollAIUnknown.add(JSON.stringify(pinned)),
            resumeDraft:scrollDraft?{...scrollDraft}:null,
            async onCurrentPage(){
              if(!currentPageTarget)throw scrollError('pageUnavailable','E_DOCUMENT_STALE');
              const live=await currentPageTarget.refresh();
              if(live.status!=='available')throw Object.assign(
                new Error(live.message||scrollText('noPage')),{code:live.reason||'E_DOCUMENT_STALE'});
              return live.origin;
            },
            async onCurrentPageDetails(){
              if(!currentPageTarget)throw scrollError('pageUnavailable','E_DOCUMENT_STALE');
              const live=await currentPageTarget.refresh();
              if(live.status!=='available'||typeof live.url!=='string')throw Object.assign(
                new Error(live.message||scrollText('noPage')),{code:live.reason||'E_DOCUMENT_STALE'});
              const url=new URL(live.url);
              if(url.origin!==live.origin||!['http:','https:'].includes(url.protocol))
                throw scrollError('pageInvalid','E_CONFIG_SCOPE');
              return {origin:live.origin,url:live.url};
            },
            async onObserveCurrentPage(authorization){
              if(!authorization)throw scrollError('saveGesture','E_GESTURE');
              await authorization.assertWrite();ensure();
              const where=await target();
              const result=await client.request('observeScrollSitePage',{...request,target:where});
              await authorization.assertWrite();ensure();
              if(result?.state!=='observed'||!Array.isArray(result.candidates)||!result.candidates.length)
                throw scrollError('pageStateUnavailable','E_CONFIG_DOM');
              const handle={observation:{origin:new URL(where.expectedUrl).origin,...result},
                assertCurrent:()=>assertObservation(handle)};
              observations.set(handle,where);
              await handle.assertCurrent();
              return handle;
            },
            isApproved(origin,pathScope){
              try{
                const url=new URL(origin);
                return url.origin===origin&&scrollProgramUrlMatches(page.pageRules,
                  origin+(pathScope||'/'));
              }catch{return false;}
            },
            disabledReason:!pageControl?scrollText('autoRunUnavailable'):
              !page?.enabled?scrollText('disabledApp'):
              page?.authorization?.status!=='active'||page?.nativeState!=='registered'||page?.error?
                scrollText('disabledAuthorization'):null,
            async onRead(){
              ensure();const result=await client.request('readScrollSiteConfig',request);ensure();
              if(result?.value?.version!==1||!Array.isArray(result.value.sites)||typeof result.etag!=='string')
                throw scrollError('invalidReadback','E_CONFIG_UNKNOWN');
              scrollWriteUnknown=false;return result;
            },
            async onSaveNavigation(navigation,etag,event,authorization=null){
              if(event?.isTrusted!==true)throw scrollError('navigationGesture','E_GESTURE');
              ensure();
              const flagCount=Object.keys(navigation||{}).length;
              const validFlags=(flags,count)=>count>=5&&count<=NAVIGATION_KEYS.length&&
                NAVIGATION_KEYS.slice(0,count).every(key=>Object.hasOwn(flags,key)&&typeof flags[key]==='boolean');
              const max=supportsReplyPin?8:supportsTurnCount?7:supportsTurnPaging?6:5;
              if(flagCount>max||!validFlags(navigation,flagCount))
                throw scrollError('navigationGesture','E_CONFIG_SCHEMA');
              return mutate('saveScrollNavigationSettings',{...request,etag,navigation},value=>{
                const saved=value.navigation||{},savedCount=Object.keys(saved).length;
                return savedCount>=flagCount&&validFlags(saved,savedCount)&&
                  Object.entries(navigation).every(([key,flag])=>saved[key]===flag);
              },authorization);
            },
            onDraftChange(draft,editKey){
              if(draft)scrollDraft={...draft,editKey:editKey??null};
              else {scrollDraft=null;scrollAwaitingReview=false;}
            },
            async onReviewSite(values,event){
              if(event?.isTrusted!==true)
                throw scrollError('reviewGesture','E_GESTURE');
              ensure();
              const ok=await reviewScrollSite(values,event,pinned);
              if(!ok)throw scrollError('reviewBlocked','E_SITE_REVIEW');
              return true;
            },
            async onPick(field,origin,mainSelector,event){
              if(event?.isTrusted!==true)throw scrollError('pickGesture','E_GESTURE');
              ensure();const where=await target();
              if(new URL(where.expectedUrl).origin!==new URL(origin).origin)
                throw scrollError('openConfiguredSite','E_CONFIG_SCOPE');
              ensure();return client.request('pickScrollSiteElement',{...request,target:where,field,mainSelector});
            },
            async onSave(rule,etag,editKey,event,authorization=null,pageObservation=null){
              if(event?.isTrusted!==true)throw scrollError('saveGesture','E_GESTURE');
              ensure();
              if(pageObservation)await assertObservation(pageObservation);
              if(rule!==null&&!(editKey&&rule.enabled===false)&&
                !scrollProgramUrlMatches(page.pageRules,rule.origin+rule.pathScope)){
                if(authorization)await authorization.assertWrite();
                ensure();
                scrollDraft={...rule,editKey:editKey??null};
                const reviewed=await reviewScrollSite(
                  {origin:rule.origin,pathScope:rule.pathScope},event,pinned);
                if(!reviewed)throw scrollError('reviewIncomplete','E_SITE_REVIEW');
                return {review:true};
              }
              // Management of saved rules need not require an active webpage.
              // The Host decides which edits still require live DOM validation.
              let where=null;
              if(pageObservation)where=await assertObservation(pageObservation);
              else if(rule!==null){try{where=await target();}catch(error){if(!editKey)throw error;}}
              ensure();
              const confirmed=await mutate('saveScrollSiteRule',{
                ...request,target:where,rule,etag,editKey:editKey??null},value=>{
                const at=key=>value.sites.find(site=>site.origin+'\n'+site.pathScope===key);
                if(rule===null)return !at(editKey);
                const key=rule.origin+'\n'+rule.pathScope;
                return JSON.stringify(at(key))===JSON.stringify(rule)&&(!editKey||editKey===key||!at(editKey));
              },authorization);
              scrollDraft=null;scrollAwaitingReview=false;
              return confirmed;
            }
          };
        })():null,
        siteUpgrade:row.kind==='page'&&row.installed&&row.id===SCROLL_CONFIG_PROGRAM_ID?{
          // Only the trusted scroll-site review provides this capability.
          title:scrollText('siteUpgradeTitle'),
          summary:scrollText('siteUpgradeSummary'),
          description:scrollText('siteUpgradeDescription'),
          permissionNote:scrollText('siteUpgradePermissionNote'),
          onSubmit:(value,event)=>void reviewScrollSite(value,event,pageIdentity(row)),
          busy:Boolean(busy||pendingKey),error:scrollNavigationMessageText(language(),siteUpgradeError),
          disabledReason:!page?.enabled?scrollText('siteUpgradeDisabled'):
            page?.authorization?.status!=='active'||page?.nativeState!=='registered'||page?.error?
              scrollText('siteUpgradeUnauthorized'):null
        }:null,
        suspended:page?.authorization?.status==='suspended',
        confirmation,
        pageInfo:page&&(!scrollDetail||pageControl)?{
          source:t('unknownSource'),excluded:page.pageRules?.excludeMatches||[],
          revision:page.revision,
          capabilities:page.authorization?.scope?.capabilities||[],
          networkOrigins:page.authorization?.scope?.networkOrigins||[],
          authorization:page.authorization?.status||t('unknown'),
          nativeState:page.nativeState||t('unknown'),nativeId:page.nativeId||null,
          installationId:page.authorization?.installationId||null,
          sourceHash:page.sourceHash||null,
          manifestHash:page.manifestHash||null,packageHash:page.packageHash||null,
          error:page.error?.message||null,
          dataRule:t('pageDataRule')
        }:null,
        installationText:row.installed?
          (t('installedState',{state:row.stateKnown===false||scrollDetail&&!pageControl?t('stateUnverified'):
            row.kind==='page'&&row.enabled&&
              (page?.nativeState!=='registered'||page?.authorization?.status!=='active'||page?.error)
              ?t('autorunNotReady'):row.enabled?t('enabled'):t('disabled')})):
          (row.cleanupPending?t('removedCleanupPending'):
            row.kind==='page'&&row.release?.status==='blocked'?
              t('pageReleaseBlocked')+row.release.blockedReason:
              t('releaseCandidate'))
      });
      return;
    }
  }
  async function reviewQueueProduct(row,event){
    if(!event?.isTrusted||disposed||busy||pendingKey||!isPinnedQueueRelease(row.queueReviewRelease)||
      row.queueReviewRelease!==row.release||row.cleanupPending||!appStatusKnown||!pageStatusKnown)return;
    busy=true;pendingKey=row.key;draw();if(selectedKey)renderDetail();
    try{
      const [pkg]=await Promise.all([loadSendQueuePageCandidate({api}),waitSidebarToolsReady()]);
      if(disposed)return;
      const current=find(row.key);
      if(current?.installed!==row.installed||current?.release!==row.release||
        !isPinnedQueueRelease(current?.queueReviewRelease)||
        row.installed&&!sameSidebarToolPackage(current.record,row.record))
        throw new Error('产品安装身份或固定发行已变化，请重新审阅');
      backIfNeeded();
      // One original ImportSheet confirmation owns both existing installers.
      // Missing facade fails closed; never fall back to two permission reviews.
      if(sidebarTools.openSendQueueProductReview?.(pkg,row.release)!==true)
        throw new Error('联合安装审阅暂不可用；请先处理当前草稿或其他安装审阅');
      message('已打开产品统一版本与权限审阅；尚未安装，官方 Page 发布仍为 blocked。','info');
    }catch(error){message((error.code||'E_QUEUE_REVIEW')+'：'+String(error.message||error),'error');}
    finally{busy=false;pendingKey=null;if(!disposed){draw();if(selectedKey)renderDetail();}}
  }
  function openQueueUninstall(row,event){
    if(!event?.isTrusted||disposed||busy||pendingKey||listUninstallReview||!row.queueProduct||
      !appStatusKnown||!pageStatusKnown)return;
    const page=find('page:'+SEND_QUEUE_PIN.pageProgramId);
    const identity=queuePageIdentity(page?.record?.installed);
    if(page?.installed&&!identity){message('网页安装身份不完整，不能联合卸载。','error');return;}
    listUninstallReview=Object.freeze({key:row.key,id:row.id,kind:'queue',title:titleOf(row),
      package:structuredClone(row.record),pageIdentity:identity});
    syncListUninstallReview();
  }
  async function removeQueueProduct(review,event){
    busy=true;pendingKey=review.key;pageRemovalPending=true;draw();if(selectedKey)renderDetail();
    let pageCleanupPending=false;
    try{
      await waitSidebarToolsReady();
      if(disposed)return;
      if(!matchesListReview(find(review.key),review))
        throw new Error('侧栏或网页安装身份已变化，停止联合卸载');
      if(review.pageIdentity){
        const receipt=await client.request('uninstallPageProgram',review.pageIdentity);
        const read=await refresh();
        if(receipt?.error||!confirmedPageRemoval(receipt,review.pageIdentity)||
          !read||find('page:'+SEND_QUEUE_PIN.pageProgramId)?.installed)
          throw new Error('网页卸载未完整确认；侧栏保留，请核对部分状态');
        forgetUninstalledDetail('page:'+SEND_QUEUE_PIN.pageProgramId);
        pageCleanupPending=receipt.cleanupPending===true;
      }
      const current=find(review.key);
      if(!current?.installed||!sameSidebarToolPackage(current.record,review.package))
        throw new Error('侧栏安装身份已变化，停止联合卸载');
      const outcome=await sidebarTools.uninstallFromList(review.id,review.package,event);
      const read=await refresh();
      if(outcome!==true||!read||find(review.key)?.installed||pendingCleanups.has(review.id)||
        find('page:'+SEND_QUEUE_PIN.pageProgramId)?.installed)
        throw new Error('侧栏卸载或清理未完整确认，请核对部分状态');
      forgetUninstalledDetail(review.key);
      if(pageCleanupPending)message(()=>t('pageRemovedCleanupNotice'),'info','action',{notifyOnly:true});
      else message('两份安装记录均已读回确认卸载；旧网页效果可能需要刷新。','success');
    }catch(error){
      await refresh();
      message((error.code||'E_QUEUE_PARTIAL')+'：'+String(error.message||error)+'；不会自动重试。','error');
    }finally{
      busy=false;pendingKey=null;listUninstallReview=null;
      if(!disposed){draw();if(selectedKey)renderDetail();}
      finishPageRemoval();
    }
  }
  async function toggleQueueProduct(row,event,desiredEnabled){
    if(!event?.isTrusted||disposed||busy||pendingKey||!row.queueProduct||
      !appStatusKnown||!pageStatusKnown)return;
    const matchesApp=current=>current?.installed&&sameSidebarToolPackage(current.record,row.record)&&
      current.installEpoch===row.installEpoch&&current.enabled===row.enabled;
    if(!matchesApp(find(row.key)))return;
    const page=find('page:'+SEND_QUEUE_PIN.pageProgramId),identity=queuePageIdentity(page?.record?.installed);
    const target=desiredEnabled??(row.queueProduct.state!=='ready');
    if(page?.installed?!sameQueuePageIdentity(page.record.installed,row.pageCompanion.identity):row.pageCompanion.installed){
      message('网页安装身份已变化，请重新审阅产品状态。','error');return;
    }
    if(!identity&&(target||page?.installed)){message('网页能力缺失或安装身份不完整，请先审阅安装。','error');return;}
    // Never auto-upgrade an unreviewed revision while restoring the product.
    if(target&&row.pageCompanion.state==='version-mismatch'){
      message('网页版本不匹配，请先审阅固定候选。','error');return;
    }
    busy=true;pendingKey=row.key;draw();if(selectedKey)renderDetail();
    try{
      await waitSidebarToolsReady();
      if(disposed)return;
      const freshPage=find('page:'+SEND_QUEUE_PIN.pageProgramId);
      if(!matchesApp(find(row.key))||(freshPage?.installed?!sameQueuePageIdentity(freshPage.record.installed,row.pageCompanion.identity):row.pageCompanion.installed))
        throw new Error('侧栏或网页安装状态已变化，请重新核对');
      if(identity&&(page.enabled!==target||page.record.installed.nativeState!==(target?'registered':'disabled')||
        page.record.installed.authorization?.status!==(target?'active':'disabled')||
        page.record.installed.error)){
        const receipt=await setInstalledPageProgramEnabled({api,client,row:page.record,enabled:target});
        const read=await refresh(),current=find(page.key)?.record?.installed;
        if(!receipt||receipt.error||!read||current?.authorization?.installationId!==identity.installationId||
          current.manifestHash!==identity.manifestHash||current.enabled!==target||current.error||
          current.nativeState!==(target?'registered':'disabled')||
          current.authorization?.status!==(target?'active':'disabled'))
          throw new Error('网页启停尚未确认，侧栏保持原状态');
      }
      const current=find(row.key);
      if(!matchesApp(current))
        throw new Error('侧栏安装或启停状态已变化，请重新核对');
      const outcome=current.enabled===target?true:await sidebarTools.toggleEnabled(row.id,event,{
        expectedPackage:row.record,expectedEpoch:row.installEpoch,expectedEnabled:row.enabled});
      const read=await refresh();
      const confirmed=find('page:'+SEND_QUEUE_PIN.pageProgramId)?.record?.installed;
      const pageConfirmed=identity?confirmed?.manifestHash===identity.manifestHash&&
        confirmed?.authorization?.installationId===identity.installationId&&confirmed.enabled===target&&
        confirmed.nativeState===(target?'registered':'disabled')&&
        confirmed.authorization?.status===(target?'active':'disabled')&&!confirmed.error:!confirmed;
      if(outcome!==true||!read||find(row.key)?.enabled!==target||!pageConfirmed)
        throw new Error('侧栏启停尚未确认，请核对部分状态和未保存草稿');
      message('已从两份安装记录确认产品'+(target?'恢复':'停用')+'；没有迁移或重发消息。','success');
    }catch(error){await refresh();message((error.code||'E_QUEUE_PARTIAL')+'：'+String(error.message||error)+'；不会自动重试。','error');}
    finally{busy=false;pendingKey=null;if(!disposed){draw();if(selectedKey)renderDetail();}}
  }
  function openUninstallReview(row,event){
    if(!event?.isTrusted||busy||pendingKey||row?.kind!=='page')return;
    if(selectedKey!==row.key)openDetail(row.key,'more');
    const identity=pageIdentity(find(row.key));
    if(!identity?.installationId||!Number.isSafeInteger(identity.expectedGeneration)){
      message(()=>t('pageIdentityIncomplete'),'error');return;
    }
    uninstallReview=Object.freeze(identity);
    detailFocusAction='confirm-uninstall';
    renderDetail();
  }
  function cancelPageUninstall(event){
    if(!event?.isTrusted||busy||pendingKey)return;
    uninstallReview=null;detailFocusAction='uninstall';renderDetail();
  }
  async function confirmPageUninstall(event){
    if(!event?.isTrusted||busy||pendingKey||!uninstallReview)return;
    const expected=uninstallReview,row=find(expected.key);
    if(!samePageIdentity(row,expected)){
      uninstallReview=null;detailFocusAction='uninstall';renderDetail();
      message(()=>t('preUninstallChanged'),'error');return;
    }
    busy=true;pendingKey=expected.key;pageRemovalPending=true;detailFocusAction=null;
    draw();if(selectedKey)renderDetail();
    let outcome,operationError,readback=false;
    try{
      try{
        outcome=await client.request('uninstallPageProgram',{
          programId:expected.programId,manifestHash:expected.manifestHash,
          installationId:expected.installationId,expectedGeneration:expected.expectedGeneration});
        if(outcome?.error)throw Object.assign(new Error(outcome.error.message||t('uninstallFailed')),
          {code:outcome.error.code||'E_PAGE_UNINSTALL_PENDING'});
      }catch(error){operationError=error;}
      try{readback=await refresh({pageReadback:true});}catch(error){operationError??=error;}
      if(disposed)return;
      if(operationError)message(()=>(operationError.code||'E_PAGE_UNINSTALL_PENDING')+'：'+
        String(operationError.message||operationError)+
        t('verifyBeforeRetry'),'error');
      else if(confirmedPageRemoval(outcome,expected)&&
        readback&&pageStatusKnown&&!find(expected.key)?.installed){
        forgetUninstalledDetail(expected.key);
        // Historical cleanup only selects optional recovery advice after success.
        if(freshPageCleanupIds.has(expected.programId))
          message(()=>t('pageRemovedCleanupNotice'),'info','action',{notifyOnly:true});
        else message(()=>t('pageUninstallConfirmed'),'success');
      }else message(()=>t('pageUninstallUnconfirmed'),'error');
    }finally{
      busy=false;pendingKey=null;uninstallReview=null;listUninstallReview=null;
      if(!disposed){draw();if(selectedKey)renderDetail();else if(!restoreRowFocus(expected.key,'more'))
        search?.focus?.({preventScroll:true});}
      finishPageRemoval();
    }
  }
  async function togglePage(row,event,desiredEnabled){
    if(disposed||!event?.isTrusted||rowBusy(row.key)||row.kind!=='page')return;
    if(row.stateKnown===false)return;
    if(!samePageIdentity(find(row.key),pageIdentity(row))){
      message(()=>t('pageStateChanged'),'error');void refresh();return;
    }
    const installed=row.record.installed;
    const installationId=installed.authorization?.installationId;
    const generation=installed.authorization?.generation;
    const targetEnabled=typeof desiredEnabled==='boolean'?desiredEnabled:installedPageEnableAction(installed).enabled;
    if(targetEnabled&&pageRequiresInstallReview(installed))return;
    if(typeof desiredEnabled==='boolean'&&desiredEnabled===installed.enabled&&
      !(desiredEnabled&&describeInstalledPageControl(installed,pages)?.canRestore))return;
    const inDetail=selectedKey===row.key;
    const origin=doc.activeElement;
    const detailAction=inDetail&&origin?.closest?.('[data-ec-detail-action]')?.dataset.ecDetailAction;
    const ownsRowFocus=origin?.dataset?.extensionKey===row.key;
    togglingKeys.add(row.key);draw();if(inDetail)renderDetail();
    try{
      let result,operationError,readback=false;
      try{result=await setInstalledPageProgramEnabled({api,client,row:row.record,enabled:desiredEnabled});}
      catch(error){operationError=error;}
      try{readback=await refreshToggleState('page');}catch(error){operationError??=error;}
      if(disposed)return;
      const current=find(row.key),currentInstall=current?.record?.installed;
      if(operationError){
        const code=operationError.code||'E_PAGE_INSTALLATION';
        const key=code==='E_REVISION'||code==='E_PAGE_CHANGED'?'pageStateChanged':
          code==='E_PERMISSION'?'pageTogglePermissionRequired':'pageToggleUnconfirmed';
        message(()=>t(key)+' ('+code+')','error');
      }
      else if(!readback||!pageStatusKnown||typeof installationId!=='string'||!Number.isSafeInteger(generation)||
        result?.programId!==row.id||result.manifestHash!==row.record.manifestHash||
        result.enabled!==targetEnabled||result.authorization?.installationId!==installationId||
        result.authorization.generation!==generation+1||
        current?.record?.manifestHash!==row.record.manifestHash||
        currentInstall?.authorization?.installationId!==installationId||
        currentInstall.authorization.generation!==result.authorization.generation||
        (!targetEnabled&&currentInstall.authorization.status!=='disabled')||
        current.enabled!==targetEnabled)
        message(()=>t('pageToggleUnconfirmed'),'error');
      else if(targetEnabled&&(currentInstall.nativeState!=='registered'||
        currentInstall.authorization?.status!=='active'||currentInstall.error))
        message(()=>t('pageEnablePending'),'info','action',{notifyOnly:true});
      else if(!targetEnabled&&describePageDisableStatus(currentInstall))
        message(()=>t('pageDisablePending'),'info','action',{notifyOnly:true});
      else message(()=>t('pageToggleConfirmed'),'success');
    }finally{
      togglingKeys.delete(row.key);
      if(!disposed){
        const restore=doc.activeElement===origin||doc.activeElement===doc.body;
        if(restore&&detailAction&&selectedKey===row.key)detailFocusAction=detailAction;
        draw({keepRowMenu:true});
        if(selectedKey)renderDetail();
        else if(restore&&ownsRowFocus&&!rowMenuKey)restoreRowFocus(row.key,'more');
      }
    }
  }
  async function retryCleanup(row,event){
    if(disposed||!event?.isTrusted||busy||pendingKey||!row.cleanupPending||
      typeof sidebarTools.retryUninstallCleanup!=='function')return;
    busy=true;pendingKey=row.key;draw();if(selectedKey)renderDetail();
    let outcome,operationError,readback=false;
    try{
      try{
        await waitSidebarToolsReady();
        if(disposed)return;
        outcome=await sidebarTools.retryUninstallCleanup(row.id,event);
      }
      catch(error){operationError=error;}
      try{readback=await refresh();}catch(error){operationError??=error;}
    }finally{busy=false;pendingKey=null;}
    if(disposed)return;
    if(operationError)message((operationError?.code||'E_TOOL_CLEANUP')+'：'+
      String(operationError?.message||operationError),'error');
    else if(outcome?.state==='cleaned'&&readback&&!find(row.key)?.cleanupPending)
      message(()=>t('cleanupComplete'),'success','action',{hostNotified:true});
    else message(()=>t('cleanupUnconfirmed'),'error');
    draw();if(selectedKey)renderDetail();
  }
  function startPageDiagnosticsRead(){
    if(!extensionList.renderPageCleanupDiagnostics||disposed)return null;
    const revision=++pageDiagnosticsRead;
    const publish=checking=>extensionList.renderPageCleanupDiagnostics({groups:lastPageDiagnostics,
      known:pageDiagnosticsKnown,checking,onRefresh:refreshPageDiagnostics});
    publish(true);
    return response=>{
      if(disposed||revision!==pageDiagnosticsRead)return;
      const groups=describePageCleanupGroups(response);
      pageDiagnosticsKnown=groups!==null;
      if(groups!==null)lastPageDiagnostics=groups;
      publish(false);
    };
  }
  async function refreshPageDiagnostics(){
    const finish=startPageDiagnosticsRead();
    if(!finish)return;
    const response=await client.request('listPagePrograms',{}).catch(()=>null);
    finish(response);
  }
  async function refreshToggleState(kind){
    if(disposed)return false;
    void refresh().catch(()=>{});
    // A storage notification or another toggle can supersede this inventory
    // read. Confirm against the latest published inventory of the same kind.
    let reads;
    do{
      reads=latestReads;
      await reads[kind];
    }while(!disposed&&reads!==latestReads);
    return !disposed&&(kind==='app'?appStatusKnown:pageStatusKnown);
  }
  async function refresh({pageReadback=false,appReadback=false}={}){
    if(disposed)return false;
    const keepRowMenu=togglingKeys.size>0;
    const id=++sequence;
    const current=()=>!disposed&&id===sequence;
    let appsDone=false,pagesDone=false,appsError=null,pagesError=null;
    appReadPending=true;pageReadPending=true;
    if(scrollDetailSnapshot)renderDetail();
    function publish(){
      if(!current())return;
      const errors=[appsError,pagesError].filter(Boolean);
      dataError=errors.length?errors:null;hasLoaded=appsDone&&pagesDone;
      if((dataError||pageUpdatePending)&&statusOrigin!=='action')showReadStatus();
      else if(hasLoaded&&(statusOrigin==='read'||statusOrigin==='loading'||statusOrigin==='catalog'))
        message(()=>catalogError||pageCatalogError?t('catalogPartial')+[catalogError,pageCatalogError].filter(Boolean).join('；'):'',
          catalogError||pageCatalogError?'error':'info',catalogError||pageCatalogError?'catalog':'read');
      draw({keepRowMenu:keepRowMenu||togglingKeys.size>0});
      if(pagesDone&&scrollAwaitingReview&&scrollDraft&&!selectedKey){
        const updated=find('page:'+SCROLL_CONFIG_PROGRAM_ID);
        const installation=updated?.record?.installed;
        if(updated?.installed&&installation?.authorization?.status==='active'&&
          installation.nativeState==='registered'&&
          scrollProgramUrlMatches(installation.pageRules,scrollDraft.origin+scrollDraft.pathScope)){
          scrollAwaitingReview=false;
          openDetail(updated.key,'main');
        }
      }
      if(selectedKey)renderDetail();
      restoreDetailIfReady();
    }
    // Local applications do not depend on the Page Authority's connection or
    // native readback. Publish each validated source as soon as it is ready;
    // completion/readback still waits for both, and stale refreshes cannot paint.
    const readApps=(async()=>{try{
      const saved=await api.storage.local.get([
        SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,MARKET_PROVENANCE_STORE,TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
      if(!current())return;
      const nextInstalled=requireCompleteInstalledSidebarTools(saved[SIDEBAR_TOOL_STORE]);
      const nextEnabled=requireToolEnableRecords(saved[SIDEBAR_TOOL_ENABLE_STORE]);
      const cleanups=requirePendingToolCleanups(saved[TOOL_CLEANUP_STORE]);
      const nextCleanups=new Set(Object.keys(cleanups));
      const nextSources=Object.fromEntries(await Promise.all(nextInstalled.map(async tool=>
        [tool.id,await describeInstalledAppSource(tool,saved[MARKET_PROVENANCE_STORE]?.[tool.id],language())])));
      const epochs=requireToolRevocationEpochs(saved[TOOL_REVOCATION_EPOCHS_STORE]);
      const nextOwners=Object.fromEntries(await Promise.all(nextInstalled.filter(tool=>tool.pageModule&&epochs[tool.id]).map(async tool=>
        [tool.id,{toolId:tool.id,installEpoch:epochs[tool.id],packageHash:await sidebarToolPackageHash(tool)}])));
      if(!current())return;
      installed=nextInstalled;enabled=nextEnabled;sources=nextSources;appEpochs=epochs;
      appPageOwners=nextOwners;
      pendingCleanups=nextCleanups;appStatusKnown=true;
    }catch(error){
      if(!current())return;
      // Do not advertise a previously cached registry as a current installation.
      installed=[];enabled={};sources={};appEpochs={};appPageOwners={};pendingCleanups=new Set();appStatusKnown=false;
      appsError={key:'appsError',error};
    }
    appReadPending=false;appsDone=true;renderPageDiscovery();publish();})();
    const clearPageRecords=()=>{pages=[];appPages=[];pageStatusKnown=false;freshPageCleanupIds=new Set();};
    const readPages=(async()=>{const finishDiagnostics=startPageDiagnosticsRead();pendingPageReads++;try{
      let response;
      // Only this inventory read is eligible for retry. The worker's update
      // fence, installation writes and their original receipts are untouched.
      for(let attempt=0;current();attempt++){
        try{response=await client.request('listPagePrograms',{});break;}
        catch(error){
          const delay=pageReadRetryDelays[attempt];
          if(!current()||error?.code!=='E_DEV_RELOADING'||delay===undefined)throw error;
          if(!pageUpdatePending){
            clearPageRecords();pageUpdatePending=true;publish();
          }
          await new Promise(resolve=>setTimeout(resolve,delay));
        }
      }
      if(!current())return;
      if(!Array.isArray(response?.installed))throw uiError('invalidPageList');
      // Embedded Page modules share their parent application's install and
      // lifecycle; they are not a second independently manageable extension.
      appPages=response.installed.filter(row=>row?.appOwner);
      pages=response.installed.filter(row=>!row.appOwner);pageStatusKnown=true;
      freshPageCleanupIds=new Set(isPageCleanupHistory(response.cleanupPending)
        ?response.cleanupPending.filter(row=>row.managedCleanup.state!=='retired').map(row=>row.programId):[]);
      finishDiagnostics?.(response);
    }catch(error){
      if(!current())return;
      clearPageRecords();pagesError={key:'pagesError',error,updateDeferred:error?.code==='E_DEV_RELOADING'};
      finishDiagnostics?.(null);
    }finally{pendingPageReads--;if(current()){pageReadPending=false;pageUpdatePending=false;}}
    pagesDone=true;publish();})();
    latestReads={app:readApps,page:readPages};
    await Promise.all([readApps,readPages]);
    if(!current())return false;
    // Browser access is independent of the installation's registration. The
    // read does not register scripts or recover an unconfirmed installation.
    const access=await inspectUserScriptsAccess(api,{confirmSwitch:true}).catch(()=>null);
    if(!current())return false;
    companionChromeAccess=access;
    const retained=new Set(all().map(row=>webFeature(row)?.identity).filter(Boolean));
    for(const [identity,feedback] of appPageFeedback)
      if(!feedback.checking&&!retained.has(identity))appPageFeedback.delete(identity);
    if(access===true)companionSettingsFailed=false;
    await readPinnedState();
    if(!current())return false;
    draw({keepRowMenu:keepRowMenu||togglingKeys.size>0});
    if(selectedKey)renderDetail();
    return appReadback?appStatusKnown:pageReadback?pageStatusKnown:!dataError;
  }
  async function readOfficial(){
    const id=++officialSequence;
    try{const result=await loadOfficialCatalog({api});if(!disposed&&id===officialSequence){
      official=result.apps;catalogError='';
      if(statusOrigin==='catalog'&&!dataError)message('','info','read');
      draw();if(selectedKey)renderDetail();
    }}
    catch(error){if(!disposed&&id===officialSequence){
      // Fail closed; a prior catalog is not proof of the current refresh.
      official=[];catalogError=errorText(error);
      if(statusOrigin!=='action'&&!dataError&&!pageUpdatePending)message(
        ()=>t('catalogUnavailable')+catalogError,'error','catalog');
      draw();if(selectedKey)renderDetail();
    }}
  }
  async function readPageOfficial(){
    const id=++pageOfficialSequence;
    try{
      const result=await loadOfficialPageCatalog({api});
      if(disposed||id!==pageOfficialSequence)return;
      officialPages=result.apps;pageCatalogError='';draw();if(selectedKey)renderDetail();
    }catch(error){
      if(disposed||id!==pageOfficialSequence)return;
      officialPages=[];pageCatalogError=errorText(error);
      if(statusOrigin!=='action'&&!dataError&&!pageUpdatePending)message(()=>t('pageCatalogUnavailable')+pageCatalogError,'error','catalog');
      draw();if(selectedKey)renderDetail();
    }
  }
  const syncLanguage=()=>{if(disposed)return;draw();renderPageDiscovery();if(selectedKey)renderDetail();
    if(typeof lastMessage?.value==='function')message(lastMessage.value,lastMessage.state,lastMessage.origin);
  };
  const stopLanguage=localeController?.subscribe?.(syncLanguage);
  const stopPageDiscovery=currentPageTarget?.subscribe?.(state=>{
    if(!pageDiscovery?.target)return;
    const pinned=pageDiscovery.target;
    if(state.status!=='available'||['windowId','tabId','documentId','url','origin'].some(k=>state[k]!==pinned[k])){
      discoveryGeneration++;pageDiscovery=null;renderPageDiscovery();
    }
  });
  void localeController?.ready?.then(syncLanguage);
  extensionList.connectBack(back);
  function backIfNeeded(){if(selectedKey)back(true,{remember:true});else exitAppUse();}
  // The action owns its fresh readback. Coalesce passive notifications until
  // it finishes so they cannot supersede confirmation or lose later changes.
  function refreshFromInstallationChange(){
    if(pageRemovalPending){deferredInstallationRefresh=true;return;}
    void refresh();
  }
  function finishPageRemoval(){
    pageRemovalPending=false;
    if(deferredInstallationRefresh){deferredInstallationRefresh=false;if(!disposed)void refresh();}
  }
  const storageChanged=(changes,area)=>{
    if(area==='local'){
      const last=changes[SIDEBAR_LAST_EXTENSION_DETAIL_KEY];
      // A newer document's navigation wins over a choice awaiting native proof.
      if(last)clearUnverifiedDetail();
      // Our successful invalidation can notify this document before set()
      // resolves. It must not cancel its own single unavailable notice.
      if(last&&pendingDetailNavigation&&!sameExtensionNavigation(last.newValue,pendingDetailNavigation)&&
        !(last.newValue===null&&detailRestoreClearing))cancelDetailRestore();
      if(selectedInstalled&&detailMemoryPreferenceKey(selectedKey) in changes)void readDetailPreference(selectedKey);
      for(const key of detailPreferences.keys())if(key!==selectedKey&&detailMemoryPreferenceKey(key) in changes)
        detailPreferences.delete(key);
    }
    if(area==='local'&&Object.keys(changes).some(key=>key.startsWith(EXTENSION_CENTER_PIN_STORAGE_PREFIX)))
      void readPinnedState().then(()=>{if(!disposed)draw();});
    if(area==='local'&&(SIDEBAR_TOOL_STORE in changes||SIDEBAR_TOOL_ENABLE_STORE in changes||MARKET_PROVENANCE_STORE in changes||
      TOOL_CLEANUP_STORE in changes||TOOL_REVOCATION_EPOCHS_STORE in changes||
      Object.keys(changes).some(key=>key.startsWith('opendesk.page'))))refreshFromInstallationChange();
  };
  const pageInstallationChanged=refreshFromInstallationChange;
  const refreshCompanionOnReturn=()=>{
    if(!busy&&!pendingKey&&!companionSettingsOpening&&!companionChecking()&&
      (appPages.length||pages.length||get('extension-center-web-features-view')))
      refreshFromInstallationChange();
  };
  const languageSettingsRequested=event=>openLanguageSettings(event.detail?.toolId);
  doc.addEventListener('opendesk-language-settings',languageSettingsRequested);
  doc.addEventListener('opendesk:page-installation-changed',pageInstallationChanged);
  doc.defaultView?.addEventListener('focus',refreshCompanionOnReturn);
  api.tabs?.onActivated?.addListener(refreshCompanionOnReturn);
  api.storage.onChanged?.addListener(storageChanged);
  // The initial Page request already waits for Host registration. Restarting
  // it on that same connection discards the first local application read.
  const connChanged=client.subscribeConnection?.(state=>{
    const initialReadOwnsConnection=!connectionSeen&&pendingPageReads>0;
    connectionSeen=true;
    if(state.connected&&!initialReadOwnsConnection)refreshFromInstallationChange();
  });
  draw();
  void readDiscoveryChannel();void readOfficial();void readPageOfficial();void refresh();
  return {refresh,onPanelContextResolved,prepareDetailRestore,restoreLastDetail,cancelDetailRestore,exitDetail:backIfNeeded,exitAppUse,openInstalledAppDetail,openInstalledMarketApp,openInstalledLocalTool,
    reportPanelNavigation:value=>message(value?String(value):()=>t('marketDeferred'),'error'),
    dispose(){if(disposed)return;disposed=true;sequence++;officialSequence++;pageOfficialSequence++;discoveryGeneration++;discoveryChannelGeneration++;cancelReadyAction();
    clearUnverifiedDetail();
    listUninstallReview=null;uninstallReview=null;closeRowMenu();
    doc.removeEventListener('opendesk-language-settings',languageSettingsRequested);
    doc.removeEventListener('opendesk:page-installation-changed',pageInstallationChanged);
    doc.defaultView?.removeEventListener('focus',refreshCompanionOnReturn);
    api.tabs?.onActivated?.removeListener(refreshCompanionOnReturn);
    api.storage.onChanged?.removeListener(storageChanged);connChanged?.();stopLanguage?.();stopPageDiscovery?.();},openLanguageSettings};
}
