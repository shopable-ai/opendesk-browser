import {bookmarkConversationPolicy} from './conversation/bookmark-instructions.js';
import {promptConversationPolicy} from './conversation/prompt-actions.js';
import {taskConversationPolicy} from './conversation/my-task-instructions.js';
import {createKnowledgeConversation} from '../../projects/ai-knowledge-answers/trusted/ai-request.js';
import {TRUSTED_AI_PROXY_VERSION} from '../../projects/ai-proxy/trusted/admission.js';
import {createDeveloperHostControls} from './develop-host-controls.js';
import {createDebugWorkbench} from './debug-workbench.js';
import {BROWSER_HOST_PROTOCOL,BROWSER_MENU_LAUNCH_STORE} from '../framework/sdk/browser-contract.js';
import {createHostClient} from '../platform/host/client.js';
import {createScriptEditor} from './script-editor.js';
import {createRunHost} from '../run-host.js';
import {snapshotToolResources} from './resource-diagnostics.js';
import {createCurrentPageTarget} from './current-page-target.js';
import {createSidebarTabMemory} from './sidebar-tab-memory.js';
import {createWorkflowView} from './workflow/workflow-view.js';
import {createSharedAIProviderRuntime} from './ai/provider-runtime.js';
import {createBusinessConversation} from './conversation/provider-consumer.js';
import {scrollConversationPolicy} from '../../projects/ai-scroll-navigation/trusted/ai-configuration.js';
import {createTrustedKnowledgeHost} from '../../projects/ai-knowledge-answers/trusted/host.js';
import {createSidebarTools} from './sidebar-tools-loader.js';
import {createPanelToolIntentReceiver} from './sidebar-tools/panel-tool-intent.js';
import {COOKIE_PAGE_IMPORT_ENTRY} from '../../projects/cookie-editor/trusted/page-import-relay.js';
import {createMarketPanelNavigationReceiver,verifyMarketPanelNavigationSource,MARKET_PANEL_NAV_PROTOCOL} from '../marketplace/panel-navigation.js';
import {loadOfficialCatalog} from '../sidebar-tools/official-catalog.js';
import {UPDATE_NOTICE_PROTOCOL,sameUpdateSource} from '../platform/chrome/update-notice-state.js';
import {resolveOnlineUpdateRelease} from '../marketplace/update-client.js';
import {createMarketInstallSheet} from './market-install-sheet.js';
import {createExtensionCenter} from './extension-center.js';
import {mountSidebarApp} from './react/main.tsx';
import {createDeveloperView} from './develop-view.js';
import {createMyWorkbenchView} from './my-workbench-view.js';
import {createMyTaskAgent} from './my-task-agent.js';
import {createSidebarToolsView} from './sidebar-tools-view.js';
import {TRUSTED_BOOKMARK_COMPONENT_VERSION} from './trusted-bookmark-admission.js';
import {isActualSidePanelContext} from './sidepanel-context.js';
import {ANALYTICS_PROTOCOL} from '../analytics/contract.js';
import {createUiLocaleController} from './app-localization.js';
import {createToolLocaleService} from './sidebar-tools/locale-packs.js';
import {requestedToolId,requestedPreviewId,requestedOwnPageTarget,requestedAppPageLocator,canonicalToolHostUrl,
  stageTaskCatalogReview,takeTaskCatalogReview,stageWebFeaturesHelp,takeWebFeaturesHelp} from './sidebar-tools/navigation.js';
import {resolveAppPageTarget} from './app-page-routes.js';
import {initialToolSurface,verifiedToolSurface} from './tool-surface.js';
import {subscribePreviewSession} from './sidebar-tools/live-preview.js';
import {panelPreviewStorageKey,validatePanelPreviewPointer,validatePreviewSession} from './sidebar-tools/preview-session.js';
import {previewStorageKey} from '../native-agent/tool-snapshot.js';
import {createToolDevelopmentControls} from './sidebar-tools/development-controls.js';
import {createNativeAgentHostAdapter} from '../native-agent/host-adapter.js';
import {AGENT_CONFIG_PROTOCOL} from '../native-agent/protocol.js';
import {createChatGPTFixedBridgeHost,routeChatGPTBridgeMessage} from '../native-agent/chatgpt-fixed-bridge-host.js';
import {createWebflowHostControls} from '../../projects/webflow/trusted/AutoSettings.tsx';
import {CHATGPT_BRIDGE_PROTOCOL} from '../native-agent/chatgpt-bridge-trigger-gate.js';
import {SIDEPANEL_DOCUMENT_PATH,SIDEPANEL_DOCUMENT_PATHNAME,APP_DOCUMENT_PATHNAME,toolDocumentIdentity} from '../tool-document-url.js';
import {isToolSender} from '../environment.js';

// Both fixed HTML surfaces run this same trusted Host, SDK and React root.
// Native Side Panel classification still uses exact Chrome context identity.
export {isActualSidePanelContext};

// A source-only UI handoff. It never grants permissions, saves or starts a run.
export function receiveSidebarDraft({message,sender,windowId,sidebarSurface,api,receiveDraft}) {
  if(message?.protocol!=='opendesk.sidebar.draft-import.v1' || !sidebarSurface ||
    sender?.id!==api.runtime.id || !sender.tab || sender.tab.incognito ||
    !Number.isSafeInteger(windowId) || sender.tab.windowId!==windowId)return;
  try {
    if(!isToolSender(api,sender)||!new URL(sender.url).searchParams.has('hostInstanceId'))return;
    const applied = receiveDraft(message.draft ?? message.sourceUtf8);
    if (applied?.then) return applied.then(() => ({ok:true}),error =>
      ({ok:false,error:{code:error.code || 'E_DRAFT_IMPORT',message:error.message || String(error)}}));
    return {ok:true};
  }catch(error){return {ok:false,error:{code:error.code || 'E_DRAFT_IMPORT',message:error.message || String(error)}};}
}

export function initToolShell(installDevelopment=null,{debugEnabled=false,openAcceptance=null}={}) {
  const hostUrl = new URL(location.href);
  const marketDetail=toolDocumentIdentity(chrome.runtime.getURL(SIDEPANEL_DOCUMENT_PATH),hostUrl.href)?.marketDetail;
  // A fixed app.html route may select only a real installed App UI, never
  // arbitrary JS. Its Host identity is minted and bound to the native tab.
  if(hostUrl.pathname===APP_DOCUMENT_PATHNAME&&!globalThis.__opendeskAppPageBound){
    const locator=requestedAppPageLocator(hostUrl.href);
    const content=document.getElementById('opendesk-react-app');
    const refuse=message=>{
      document.documentElement.dataset.opendeskSurface='app-page-error';
      if(content){content.setAttribute('role','alert');content.textContent=message;}
    };
    if(globalThis.top!==globalThis||!locator||
       locator.page&&!resolveAppPageTarget(locator.toolId,locator.page)){
      refuse('无效或不受当前应用支持的页面地址。请从应用界面重新打开。');return;
    }
    if(globalThis.__opendeskAppPagePending)return;
    globalThis.__opendeskAppPagePending=true;
    Promise.resolve(chrome.tabs.getCurrent?.()).then(tab=>{
      if(!Number.isSafeInteger(tab?.id)||tab.id<0||tab.incognito)
        throw new Error('E_APP_TOP_LEVEL_TAB');
      const key='opendesk.app.host-instance.v1',route=JSON.stringify([locator.toolId,locator.page]);
      let saved=null;
      try{saved=JSON.parse(sessionStorage.getItem(key)||'null');}catch{/* An unreadable binding is not trusted. */}
      if(!locator.hostInstanceId||saved?.tabId!==tab.id||saved?.route!==route||
         saved?.hostInstanceId!==locator.hostInstanceId){
        const fresh=crypto.randomUUID();
        sessionStorage.setItem(key,JSON.stringify({tabId:tab.id,route,hostInstanceId:fresh}));
        location.replace(canonicalToolHostUrl(hostUrl.href,fresh));return;
      }
      globalThis.__opendeskAppPageBound=true;
      initToolShell(installDevelopment,{debugEnabled,openAcceptance});
    }).catch(()=>refuse('无法确认应用页面的可信标签页身份，已拒绝加载。'));
    return;
  }
  const hostInstanceId = hostUrl.searchParams.get('hostInstanceId');
  if (!hostInstanceId) {
    // Commit a new sender identity, preserving only a validated installed-tool
    // locator. Clearing all search parameters used to erase toolId on first load.
    const next=canonicalToolHostUrl(hostUrl.href,crypto.randomUUID());
    stageTaskCatalogReview(globalThis.sessionStorage,hostUrl.href,next);
    stageWebFeaturesHelp(globalThis.sessionStorage,hostUrl.href,next);
    location.replace(next);
    return;
  }
  const foundationClient = createHostClient(chrome, {hostInstanceId});
  let hostRefreshHeld=false;
  const beforeHostEffect=()=>{
    if(hostRefreshHeld)throw Object.assign(new Error('正在刷新当前对话，请稍候再发起新操作'),{code:'E_BRIDGE_REFRESH_PENDING'});
  };
  // The trusted Host shell, not any business View, owns Provider resources.
  const providerRuntime=createSharedAIProviderRuntime({client:foundationClient,hostInstanceId,beforeRequest:beforeHostEffect});
  // React receives only the public settings surface, never configuration() or Provider Lease authority.
  const providerSettings=Object.freeze({
    settingsSnapshot:providerRuntime.settingsSnapshot,
    subscribeSettings:providerRuntime.subscribeSettings,
    updateSettings:providerRuntime.updateSettings
  });
 const localeController=createUiLocaleController(chrome);
 const toolLocaleService=createToolLocaleService({api:chrome});
const currentPageTarget = createCurrentPageTarget({api:chrome});
const historyUI=globalThis.__opendeskTrustedHistoryUI;
if(!historyUI?.createScheduledTaskHost)throw new Error('E_TRUSTED_SCHEDULE_HOST_MISSING');
const createScheduledTaskHost=historyUI.createScheduledTaskHost;
if(!historyUI?.createCloudHosting)throw new Error('E_TRUSTED_CLOUD_UI_MISSING');
const createCloudHosting=historyUI.createCloudHosting;
if(!historyUI?.createTaskWorkbench||!historyUI?.createScheduledTaskWorkbench)
  throw new Error('E_TRUSTED_TASK_UI_MISSING');
const {createTaskWorkbench,createScheduledTaskWorkbench}=historyUI;
let trustedHistoryWorkbench=null,shellClosed=false,panelToolIntents=null,marketPanelIntents=null,livePreview=null,toolDevelopmentControls=null,marketInstallSheet=null;
let verifiedSidePanel; // Pending until Chrome classifies this document.
let developmentStatus=null,offlineAcceptance=null,acceptanceOpening=false,acceptanceError='';
const everydayPresentation=()=>!shellClosed&&!acceptanceOpening&&!offlineAcceptance;
let pageBridgePending=0,lastMenuTicket='',menuOpening=false;
let panelPreviewId=null,panelPreviewKey=null,panelPreviewListener=null,panelPreviewEpoch=0;
// Do not construct or query the privileged History controller while Extensions
// (or any ordinary tab) is active. Leaving Debug also clears private results.
function syncTrustedHistory(view=pendingReactTab){
  if(shellClosed)return;
  if(!verifiedSidePanel||!debugEnabled||view!=='debug'||offlineAcceptance){
    trustedHistoryWorkbench?.dispose();
    trustedHistoryWorkbench=null;
    return;
  }
  if(!trustedHistoryWorkbench)
    trustedHistoryWorkbench=historyUI?.create({api:chrome,hostInstanceId,reactUI:extensionList})??null;
}
window.addEventListener('pagehide',()=>{shellClosed=true;trustedHistoryWorkbench?.dispose();},{once:true});
const developerView=createDeveloperView();
const myView=createMyWorkbenchView();
  const toolView=createSidebarToolsView();
const sharedRunHost=createRunHost({api:chrome,client:foundationClient,document,templateModuleFactory:null});
const scriptEditor = createScriptEditor({client:foundationClient,currentPageTarget,sharedRunHost,
  development:Boolean(installDevelopment),view:developerView,
  notify:(message,options)=>toolView.showToast(message,options)});
let debugWorkbench=null;
let extensionList=null,reactNavigationRequest=null,pendingReactTab='tasks';
const reactNavigation=Object.freeze({
  ownsPages:true,
  connect(handler){
    if(reactNavigationRequest||typeof handler!=='function')
      throw new Error('E_REACT_NAVIGATION_ACTION_OWNER');
    reactNavigationRequest=handler;
  },
  select(view){
    pendingReactTab=view;
    extensionList?.renderNavigation(view);
    syncTrustedHistory(view);
  }
});
// The full-size tool/catalog page must never overwrite the Side Panel's last tab.
const tabMemory=createSidebarTabMemory({
  storage:chrome.storage.local,
  debugEnabled,
  getActiveTab:()=>document.documentElement.dataset.opendeskTab,
  selectTab(view){
    // Set the native startup presentation before React exposes the saved tab.
    if(verifiedSidePanel&&view==='tools'&&!hasToolLocator)extensionCenter?.prepareDetailRestore();
    return taskWorkbench.navigate(view);
  },
  onError:error=>console.warn('Sidebar tab preference unavailable',error)
});
let scheduleUI=null,scheduleHost=null;
// Same trusted Native Agent settings authority as the packaged Options page.
// The permission prompt starts synchronously from the user's Switch gesture.
const nativeConnection=Object.freeze({
  async readStatus(){
    const reply=await chrome.runtime.sendMessage({protocol:AGENT_CONFIG_PROTOCOL,type:'status'});
    if(!reply?.ok)throw Object.assign(new Error(reply?.error?.message||'连接状态读取失败'),
      {code:reply?.error?.code||'E_NATIVE_STATUS'});
    if(typeof reply.data?.enabled!=='boolean'||typeof reply.data?.nativeConnected!=='boolean')
      throw new Error('本机连接状态回执无效');
    return reply.data;
  },
  async setEnabled(shouldEnable){
    if(typeof shouldEnable!=='boolean')throw new Error('本机连接设置无效');
    if(shouldEnable){
      const permission=chrome.permissions.request({permissions:['nativeMessaging']});
      if(!await permission)throw new Error('未授予本机连接权限，保持原设置');
    }
    const reply=await chrome.runtime.sendMessage({protocol:AGENT_CONFIG_PROTOCOL,
      type:shouldEnable?'enable':'disable'});
    if(!reply?.ok)throw Object.assign(new Error(reply?.error?.message||'本机连接修改失败'),
      {code:reply?.error?.code||'E_NATIVE_CONFIG'});
    return reply.data;
  }
});
// Create the complete interface before controllers attach their real hosts.
const bridgeController=Object.freeze({
  get diagnosticsAvailable(){
    return hostUrl.pathname===SIDEPANEL_DOCUMENT_PATHNAME&&typeof __OPENDESK_BROWSER_EDITION__!=='undefined'&&
      __OPENDESK_BROWSER_EDITION__==='developer'&&verifiedSidePanel===true&&everydayPresentation();
  },
  readBridgeState:()=>fixedPageChatBridge.readBridgeState(),
  readDiagnostics:options=>fixedPageChatBridge.readDiagnostics(options),
  verifyDiagnostics:fence=>fixedPageChatBridge.verifyDiagnostics(fence),
  previewIntent:input=>fixedPageChatBridge.previewIntent(input),
  exportDiagnostics:()=>fixedPageChatBridge.exportDiagnostics(),
  clearDiagnostics:()=>fixedPageChatBridge.clearDiagnostics({confirm:options=>sidebarTools.confirmAction(options)}),
  subscribeDiagnostics:listener=>fixedPageChatBridge.subscribeDiagnostics(listener),
  refreshBridge:(value,event)=>fixedPageChatBridge.refreshBridge(value,event),
  subscribeBridgeContext:listener=>fixedPageChatBridge.subscribeBridgeContext(listener),
  controlBridge:(value,event)=>fixedPageChatBridge.controlBridge(value,event),
  activateBackgroundRun:(value,event)=>fixedPageChatBridge.activateBackgroundRun(value,event),
  readAutoSettings:()=>fixedPageChatBridge.readAutoSettings(),
  readListening:()=>fixedPageChatBridge.readListening(),
  readRuntimeHealth:()=>fixedPageChatBridge.readRuntimeHealth(),
  setListening:(enabled,event)=>fixedPageChatBridge.setListening(enabled,event),
  prepareAutoGrant:selection=>fixedPageChatBridge.prepareAutoGrant(selection),
  approveAutoTask:(review,event)=>fixedPageChatBridge.approveAutoTask(review,event),
  setAutoEnabled:(enabled,event)=>fixedPageChatBridge.setAutoEnabled(enabled,event),
  revokeAutoTask:(taskId,event)=>fixedPageChatBridge.revokeAutoTask(taskId,event),
  readIssueWorkflowScope:()=>fixedPageChatBridge.readIssueWorkflowScope(),
  prepareIssueWorkflow:()=>fixedPageChatBridge.prepareIssueWorkflow(),
  approveIssueWorkflow:(review,event)=>fixedPageChatBridge.approveIssueWorkflow(review,event),
  revokeIssueWorkflow:event=>fixedPageChatBridge.revokeIssueWorkflow(event)
});
const extensionHostControls=createWebflowHostControls(bridgeController);
const extensionHosts=[extensionHostControls].filter(Boolean);
// One shared source-pinned path for list actions, detail and historical review.
const openTrustedUpdateReview=row=>{
    if(shellClosed||!row||row.kind!=='sidebar-tool'||
       !['available','review_required'].includes(row.status))return false;
    if(hostUrl.pathname===APP_DOCUMENT_PATHNAME){
      try{
        const pending=chrome.runtime.sendMessage({protocol:MARKET_PANEL_NAV_PROTOCOL,
          action:'NAVIGATE',target:'review',toolId:row.id,version:row.version,
          marketId:row.source,sha256:row.sha256,
          ...(row.updateSource?{updateSource:row.updateSource}:{})});
        return Promise.resolve(pending).then(reply=>reply?.ok===true&&
          reply.protocol===MARKET_PANEL_NAV_PROTOCOL&&reply.status==='REVIEW_REQUEST_ACCEPTED');
      }catch{return false;}
    }
    return (async()=>{
      // Fresh Worker readback, rather than trusting a projected React row.
      const reply=await chrome.runtime.sendMessage({protocol:UPDATE_NOTICE_PROTOCOL,
        kind:'list',fresh:true});
      const currentRecord=reply?.ok===true&&reply?.data?.verified===true&&
        reply.data.records?.find(item=>item.kind==='sidebar-tool'&&
          item.id===row.id&&item.version===row.version&&
          item.sha256===row.sha256&&item.source===row.source&&
          item.fromVersion===row.fromVersion&&
          sameUpdateSource(item.updateSource,row.updateSource)&&
          (!row.updateSource||item.fromSha256===row.fromSha256)&&
          ['available','review_required'].includes(item.status));
      if(!currentRecord)return false;
      const current=row.updateSource?await resolveOnlineUpdateRelease({toolId:row.id,
        version:row.version,sha256:row.sha256,updateSource:row.updateSource},{api:chrome}):
        (await loadOfficialCatalog({api:chrome})).apps.find(release=>release.toolId===row.id&&
          release.version===row.version&&release.sha256===row.sha256&&release.id===row.source);
      if(!current||taskWorkbench.navigate('tools')===false)return false;
      await sidebarTools.ready;
      if(!row.updateSource&&sidebarTools.officialReady)await sidebarTools.officialReady;
      if(shellClosed||!sidebarTools.canPresentMarketReview())return false;
      return sidebarTools.openOfficialReview(row.id,current)===true;
    })();
  };
const hasToolLocator=Boolean(marketDetail||requestedToolId(hostUrl.href)||requestedPreviewId(hostUrl.href));
const startupMount=hostUrl.pathname===`/${SIDEPANEL_DOCUMENT_PATH}`&&!hasToolLocator
  ?document.getElementById('opendesk-react-app'):null;
// Chrome still has to classify this document and read the last tab. Keep the
// default Tasks page out of sight and out of the tab order until then.
if(startupMount)startupMount.hidden=true;
extensionList=mountSidebarApp(document,{debugEnabled,developerView,myView,toolView,providerSettings,
  nativeConnection,localeController,extensionHostControls,
  openNativeSettings:section=>chrome.tabs.create({url:chrome.runtime.getURL('native-agent/settings.html')+
    (section==='local-agent'?'#local-agent':'')}),
  onNavigate:view=>reactNavigationRequest?.(view)??false,
  onOpenUpdateReview:openTrustedUpdateReview,
  onStopAppDebug:()=>void stopPanelDevelopment()});
const taskWorkbench = createTaskWorkbench({client:foundationClient,host:scriptEditor.host,currentPageTarget,
  importDraft:sourceUtf8=>scriptEditor.importDraft(sourceUtf8),executionSource:scriptEditor.executionSource,
  onTaskInstalled:taskId=>void scheduleUI?.onInstalled(taskId),
  notify:(message,options)=>toolView.showToast(message,{position:'bottom-center',...options}),
  debugEnabled,isAppDebugAllowed:()=>verifiedSidePanel&&Boolean(panelPreviewId),
  onNavigate:view=>{if(view==='debug')void debugWorkbench?.refresh();},
  onTabSelected:(view,options)=>{
    if(!options.initial&&view!=='tools')extensionCenter?.exitDetail();
    tabMemory.record(view,options);
  },
  reactNavigation,myView,developerView,isPresentationActive:everydayPresentation});
extensionList.renderNavigation(pendingReactTab);
// R1.2 is one business adapter on the existing trusted Client and exact RunHost.
// Only the positively verified Side Panel in the source tab's window responds.
const fixedPageChatBridge=createChatGPTFixedBridgeHost({api:chrome,client:foundationClient,
  host:scriptEditor.host,currentPageTarget,bridgeHostId:hostInstanceId,
  diagnosticRuntimeCurrent:()=>typeof developmentStatus?.runtimeCurrent==='boolean'?developmentStatus.runtimeCurrent:undefined,
  acquireRefresh:()=>{
    if(hostRefreshHeld||!providerRuntime.developmentIdle()||!nativeAgentHost.developmentIdle())return null;
    hostRefreshHeld=true;
    return ()=>{hostRefreshHeld=false;};
  },
  refreshIdle:()=>providerRuntime.developmentIdle()&&nativeAgentHost.developmentIdle(),
  canRefresh:async()=>{
    if(!providerRuntime.developmentIdle()||!nativeAgentHost.developmentIdle())return false;
    const key='opendesk.native-agent.ledger.v1',saved=await chrome.storage.local.get(key),rows=saved[key];
    if(rows!==undefined&&(!rows||typeof rows!=='object'||Array.isArray(rows)))return false;
    if(Object.values(rows||{}).some(row=>!['ACKNOWLEDGED','FAILED_CONFIRMED'].includes(row?.state)))return false;
    return providerRuntime.developmentIdle()&&nativeAgentHost.developmentIdle();
  },
  isVerifiedSidePanel:()=>verifiedSidePanel===true&&everydayPresentation()});
const fixedPageChatBridgeListener=(message,sender,sendResponse)=>{
  // New persistent candidates have one SW/Offscreen owner. Old manual and
  // already-in-flight panel requests retain this exact Host and transport.
  if(message?.kind==='auto-task'||message?.backgroundOwner===true)return false;
  if(message?.protocol!==CHATGPT_BRIDGE_PROTOCOL||!['execute','cancel','check-delivery','list-tasks','prepare-task','adopt-task','authorize-task','approve-conversation-task','show-execution-page','preapprove-next-task','bind-preapproved-task','auto-task'].includes(message.kind)||
    !verifiedSidePanel||!everydayPresentation()||
    sender?.tab?.windowId!==currentPageTarget.snapshot?.windowId)return false;
  message=routeChatGPTBridgeMessage(message,hostInstanceId,{visible:document.visibilityState==='visible'});
  if(!message)return false;
  pageBridgePending++;
  Promise.resolve().then(()=>message.kind==='list-tasks'?fixedPageChatBridge.listTasks(message,sender):
    message.kind==='auto-task'?fixedPageChatBridge.admitAutoTask(message,sender):
    message.kind==='approve-conversation-task'?fixedPageChatBridge.approveConversationTask(message,sender):
    message.kind==='show-execution-page'?fixedPageChatBridge.showExecutionPage(message,sender):
    message.kind==='preapprove-next-task'?fixedPageChatBridge.preapproveNextTask(message,sender):
    message.kind==='bind-preapproved-task'?fixedPageChatBridge.bindPreapprovedTask(message,sender):
    message.kind==='adopt-task'?fixedPageChatBridge.adoptTask(message,sender):
    message.kind==='authorize-task'?fixedPageChatBridge.authorizeTask(message,sender):
    message.kind==='prepare-task'?fixedPageChatBridge.prepareTask(message,sender):message.kind==='check-delivery'?
    fixedPageChatBridge.checkDelivery(message,sender):message.kind==='cancel'?
    fixedPageChatBridge.cancel(message,sender):fixedPageChatBridge.handle(message,sender)).then(
    data=>sendResponse({ok:true,bridgeHostId:hostInstanceId,data}),
    error=>sendResponse({ok:false,bridgeHostId:hostInstanceId,error:{code:error?.code||'E_BRIDGE_FAILURE',
      message:error?.message||'受信任务调用未能完成，未知结果不会重放'}})).finally(()=>{pageBridgePending--;});
  return true;
};
chrome.runtime.onMessage.addListener(fixedPageChatBridgeListener);
// Installed extensions retain their existing sandbox and SDK Hosts.
let workflowView=null,promptConversation=null,bookmarkDisplayCache=null;
let currentToolSurface=initialToolSurface(hostUrl.pathname,hasToolLocator);
const sidebarTools=createSidebarTools({displaySurface:()=>currentToolSurface,
  cookiePageImportUI:globalThis.__opendeskCookiePageImportUI,
  workspaceSections:(id,tool)=>extensionHosts.find(host=>host.toolId===id)?.getWorkspaceSections?.({toolId:id,surface:currentToolSurface,tool})??null,
  onReturnToExtensionList:id=>extensionCenter?.exitAppUse(id),
  validateOwnPageTarget:(id,target)=>resolveAppPageTarget(id,target)!==null,providerRuntime,openAIProviderSettings:()=>extensionList?.openProviderSettings?.(),api:chrome,currentPageTarget,taskWorkbench,foundationClient,runHost:sharedRunHost,localeController,toolLocaleService,view:toolView,
  trustedAIProxyPilot:{enabled:true,version:TRUSTED_AI_PROXY_VERSION,mount:args=>extensionList.mountAIProxyPilot(args)},
  trustedKnowledgePilot:{enabled:true,mount:args=>{
    const conversation=createKnowledgeConversation({providerRuntime,api:chrome,hostInstanceId,
      consumerId:'knowledge',instanceId:args.instanceId,installEpoch:args.installEpoch});
    let host,portal;
    try{
      host=createTrustedKnowledgeHost({...args,conversation,api:chrome,currentPageTarget,
        subscribeConnection:foundationClient.subscribeWorkflowAI});
      portal=extensionList.mountKnowledgeWorkspace({container:args.container,host});
      return {...portal,invalidate:host.invalidate,
        dispose(){try{portal.dispose();}finally{host.dispose();}}};
    }catch(error){host?.dispose();conversation.dispose();throw error;}
  }},
  // Normal opens try the compiled React UI. The controller MUST still verify
  // the exact official installed package, catalog SHA, enabled state and
  // revocation epoch before mounting; other packages stay in opaque iframes.
  trustedBookmarkPilot:{
    componentVersion:TRUSTED_BOOKMARK_COMPONENT_VERSION,
    enabled:true,
    mount:args=>{
      if(!extensionList?.mountBookmarkPilot)throw new Error('E_BOOKMARK_REACT_ROOT_MISSING');
      const installEpoch=args.installEpoch??null;
      const conversation=createBusinessConversation({providerRuntime,api:chrome,hostInstanceId,
        consumerId:'bookmark',policy:bookmarkConversationPolicy,
        instanceId:args.instanceId||crypto.randomUUID(),installEpoch});
      // Preserve the historical display-only draft/transcript on re-open of
      // the SAME installation epoch, never its executable Bookmark references.
      if(bookmarkDisplayCache?.installEpoch===installEpoch)
        conversation.saveSession({...bookmarkDisplayCache.session,open:false,needsReview:false,
          refs:{folderId:null,bookmarkId:null,matches:[]}});
      try {
        const unmount=extensionList.mountBookmarkPilot({...args,conversation});
        return ()=>{try{unmount();}finally{
          const snapshot=conversation.readSession();
          bookmarkDisplayCache={installEpoch,session:{open:false,
            draft:snapshot.draft,rows:snapshot.rows,needsReview:false,
            refs:{folderId:null,bookmarkId:null,matches:[]}}};
          conversation.dispose();
        }};;
      }catch(error){conversation.dispose();throw error;}
    }
  },
  trustedPromptPilot:{
    enabled:true,
    conversation:({instanceId=crypto.randomUUID(),installEpoch=null}={})=>{
      promptConversation?.dispose();
      promptConversation=createBusinessConversation({providerRuntime,api:chrome,hostInstanceId,
        consumerId:'prompt',policy:promptConversationPolicy,instanceId,installEpoch});
      return promptConversation;
    },
    releaseConversation(){
      const owned=promptConversation;promptConversation=null;owned?.dispose();
    },
    mount:args=>{
      if(!extensionList?.mountPromptConversation||!promptConversation)
        throw new Error('E_PROMPT_REACT_ROOT_MISSING');
      const owned=promptConversation;
      try {
        const portal=extensionList.mountPromptConversation({...args,conversation:owned});
        return {...portal,dispose(){
          try{portal.dispose();}finally{
            if(promptConversation===owned)promptConversation=null;
            owned.dispose();
          }
        }};
      }catch(error){if(promptConversation===owned)promptConversation=null;
        owned.dispose();throw error;}
    }
  }});
// React owns the whole page; the original workflow controller retains Authority.
workflowView=createWorkflowView({api:chrome,client:foundationClient,host:scriptEditor.host,
  providerRuntime,hostInstanceId,currentPageTarget,taskWorkbench,
  openAIProviderSettings:()=>extensionList?.openProviderSettings?.(),
  onRunOwner:id=>taskWorkbench.setWorkflowRunOwner(id),
  openDeveloper:sourceUtf8=>taskWorkbench.receiveDraft(sourceUtf8),
  openCatalog:()=>taskWorkbench.navigate('catalog')});
extensionList.connectWorkflowPage(workflowView);
// app.html owns only ToolHost; the Side Panel alone renders the list nodes.
const extensionCenter=hostUrl.pathname===APP_DOCUMENT_PATHNAME?null:createExtensionCenter({api:chrome,client:foundationClient,doc:document,sidebarTools,taskWorkbench,currentPageTarget,localeController,toolLocaleService,extensionList,
  openTrustedUpdateReview,isSidePanel:()=>verifiedSidePanel,
  notify:(message,options)=>toolView.showToast(message,options),
  createScrollConversation:identity=>createBusinessConversation({api:chrome,providerRuntime,hostInstanceId,
    consumerId:'scroll-navigation',policy:scrollConversationPolicy,...identity}),
  openAIProviderSettings:()=>extensionList?.openProviderSettings?.()});
const scheduleStatus=message=>{
  for(const id of ['schedule-host-status','schedule-runner-host-status']){
    myView.setText(id,message);
  }
};
scheduleUI=createScheduledTaskWorkbench({client:foundationClient,host:scriptEditor.host,taskWorkbench,
  notify:(message,options)=>toolView.showToast(message,options),
  api:chrome,document,myView,developerView,onOpen:()=>scheduleStatus(scheduleHost?
    scheduleHost.status:'没有活动运行页')});
const myConversation=createBusinessConversation({providerRuntime,api:chrome,hostInstanceId,
  consumerId:'tasks',policy:taskConversationPolicy,
  instanceId:'my-'+crypto.randomUUID()});
const myAgent=createMyTaskAgent({client:foundationClient,taskWorkbench,
  provider:myConversation,currentPageTarget,api:chrome,
  onScheduleChange:()=>void scheduleUI?.refresh().catch(error=>console.warn('AI schedule refresh',error))});
extensionList.connectMyAgent(myAgent);
function startScheduledHost(){
  if(shellClosed||scheduleHost)return;
  scheduleHost=createScheduledTaskHost({client:foundationClient,host:scriptEditor.host,api:chrome,
    onStatus:scheduleStatus,
    onChange:()=>{if(scheduleUI?.shown)void scheduleUI.refresh().catch(()=>{});},
    onRun:runId=>scheduleUI?.setRun(runId)});
}

// A full catalog/tool tab also loads the official document. It must never become a second
// cloud-claiming Host merely because the extension's trusted UI is open.
let cloudHosting=null;
debugWorkbench=debugEnabled?createDebugWorkbench({client:foundationClient,host:scriptEditor.host,reactUI:extensionList}):null;
window.addEventListener('pagehide',()=>cloudHosting?.dispose(),{once:true});
taskWorkbench.connectToolsView((visible,destination)=>{
  // Keep the same sandbox instance across ordinary React tab switches. The
  // existing trusted ToolHost only changes visibility, never its ownership.
  const keepDeveloperPreview=verifiedSidePanel&&Boolean(panelPreviewId)&&
    sidebarTools.isPreviewActive();
  const accepted=sidebarTools.setVisible(visible||keepDeveloperPreview,destination);
  if(visible&&destination==='tools'&&accepted!==false)
    void extensionCenter?.refresh();
  return accepted;
});
const nativeAgentHost=createNativeAgentHostAdapter({client:foundationClient,host:scriptEditor.host,currentPageTarget,
  beforeMutation:beforeHostEffect});
scriptEditor.connectLocalProjects(nativeAgentHost,{onInstalled:({kind,id})=>{
  if(shellClosed)return;
  if(kind==='controller'){
    void scheduleUI?.onInstalled(id);
    void taskWorkbench.refresh().then(()=>{if(!shellClosed)taskWorkbench.focusInstalledTask(id);}).catch(console.warn);
  }else{
    taskWorkbench.navigate('tools');
    void extensionCenter?.refresh();
  }
}});
function canOpenAcceptance(){
  return Boolean(openAcceptance&&verifiedSidePanel&&!shellClosed&&!offlineAcceptance&&
    developmentStatus?.connected&&developmentStatus.appliedRevision&&!developmentStatus.preparing);
}
function renderDevelopment(){
  extensionList.renderDevelopmentStatus(developmentStatus&&{...developmentStatus,
    openAcceptance:canOpenAcceptance()?startOfflineAcceptance:null,acceptanceBusy:acceptanceOpening,acceptanceError});
}
async function startOfflineAcceptance(event){
  if(event?.isTrusted!==true||acceptanceOpening||!canOpenAcceptance())return;
  const everydayIdle=()=>!sharedRunHost.executionPending&&!sharedRunHost.currentRun&&
    !taskWorkbench.busy&&!pageBridgePending&&!menuOpening&&
    providerRuntime.developmentIdle()&&nativeAgentHost.developmentIdle()&&
    !myView.data.taskRunSheet&&!sidebarTools.isDirty()&&!sidebarTools.isPreviewActive()&&
    !document.querySelector('[role="dialog"][aria-modal="true"]');
  if(!everydayIdle()){
    acceptanceError='请先完成当前日用任务或关闭已打开的操作界面。';renderDevelopment();return;
  }
  const revision=developmentStatus.appliedRevision;
  const registrationId=foundationClient.registration?.registrationId;
  if(!registrationId){acceptanceError='原侧栏的运行主机尚未注册。';renderDevelopment();return;}
  acceptanceOpening=true;acceptanceError='';renderDevelopment();
  let next,disconnected=false;
  const renderOffline=()=>{
    if(offlineAcceptance!==next||!next||shellClosed)return;
    extensionList.renderTaskAcceptance({scope:next,disconnected,exit:exitOfflineAcceptance});
  };
  function exitOfflineAcceptance(event){
    if(event?.isTrusted!==true||offlineAcceptance!==next||!disconnected&&next.busy)return;
    offlineAcceptance=null;next.disconnect();extensionList.renderTaskAcceptance(null);
    syncTrustedHistory();renderDevelopment();
  }
  try{
    next=await openAcceptance({api:chrome,document,hostInstanceId,registrationId,revision,
      expectedWindowId:currentPageTarget.windowId,createTaskWorkbench,
      onNavigate:renderOffline,onDisconnect:()=>{disconnected=true;renderOffline();}});
    if(disconnected||!canOpenAcceptance()||developmentStatus.appliedRevision!==revision||!everydayIdle()||
      foundationClient.registration?.registrationId!==registrationId)
      throw new Error('原侧栏身份、开发 revision 或当前操作已变化。');
    offlineAcceptance=next;syncTrustedHistory();renderOffline();
  }catch(error){
    if(offlineAcceptance===next)offlineAcceptance=null;
    next?.disconnect();acceptanceError=error.message||'无法打开离线验收';
  }finally{acceptanceOpening=false;if(!shellClosed)renderDevelopment();}
}
const disposeDevelopment=installDevelopment?.({api:chrome,onStatus:value=>{
  const changed=developmentStatus?.appliedRevision!==value?.appliedRevision||developmentStatus?.runtimeCurrent!==value?.runtimeCurrent;
  developmentStatus=value;
  if(changed)fixedPageChatBridge.diagnosticContextChanged();
  renderDevelopment();
},
  canReload:()=>!offlineAcceptance&&!acceptanceOpening&&providerRuntime.developmentIdle(),prepareReload:async()=>
  !sidebarTools.isDirty()&&nativeAgentHost.developmentIdle()&&await scriptEditor.prepareDevelopmentReload()&&nativeAgentHost.developmentIdle()});
let sidebarSurface=false, draftImportAttached=false;
const draftImportListener=(message,sender,sendResponse)=>{
  if(!everydayPresentation())return false;
  const response=receiveSidebarDraft({message,sender,windowId:currentPageTarget.snapshot.windowId,sidebarSurface,
    api:chrome,receiveDraft:sourceUtf8=>{
      if(!everydayPresentation())throw Object.assign(new Error('日用侧栏当前不可用'),{code:'E_HOST_CLOSED'});
      return taskWorkbench.receiveDraft(sourceUtf8);
    }});
  if(response?.then) {response.then(sendResponse);return true;}
  if(response)sendResponse(response);
  return false;
};
chrome.runtime.onMessage.addListener(draftImportListener);draftImportAttached=true;
// Side Panel only: window-scoped locator selects a Native-verified source-bound
// session, not a storage grant. The existing ToolHost is the sole sandbox owner.
function panelPreviewStatus(text,error=false){
  toolView.patch('sidebar-tool-readonly-banner',{
    textContent:text,
    hidden:false,data:{state:error?'error':'readonly'}});
}
function detachPanelPreview({clearTab=true}={}){
  ++panelPreviewEpoch;
  livePreview?.dispose();livePreview=null;
  toolDevelopmentControls?.dispose();toolDevelopmentControls=null;
  panelPreviewId=null;
  if(sidebarTools.isPreviewActive())sidebarTools.stopReadOnlyPreview();
  if(clearTab){
    if(document.documentElement.dataset.opendeskTab==='app-debug')
      taskWorkbench.navigate('develop');
    extensionList.setAppDebugEnabled(false);
  }
}
async function stopPanelDevelopment(){
  if(!verifiedSidePanel||!panelPreviewId||!panelPreviewKey||shellClosed)return;
  if(sidebarTools.isPreviewEditing()){
    panelPreviewStatus('此应用有未保存内容，请先保存或结束编辑再停止',true);
    return;
  }
  const expected=panelPreviewId,key=panelPreviewKey;
  detachPanelPreview();
  panelPreviewStatus('应用调试已停止；原安装版与本地源码未修改',false);
  try{
    const pointer=(await chrome.storage.session.get(key))[key];
    if(pointer?.previewId===expected)await chrome.storage.session.remove(key);
  }catch(error){console.warn('Side Panel preview pointer cleanup',error);}
}
async function attachPanelPreview(windowId){
  if(!verifiedSidePanel||shellClosed)return;
  const key=panelPreviewStorageKey(windowId);
  panelPreviewKey=key;
  const read=async()=>{
    let ticket=++panelPreviewEpoch;
    try{
      if(shellClosed||!verifiedSidePanel)return;
      // The same extension document may run in other windows. Revalidate
      // Chrome's current window before accepting a published locator.
      const currentWindow=await chrome.windows.getCurrent();
      if(shellClosed||ticket!==panelPreviewEpoch||currentWindow?.id!==windowId)return;
      const raw=(await chrome.storage.session.get(key))[key];
      if(shellClosed||ticket!==panelPreviewEpoch)return;
      if(!raw){
        if(panelPreviewId)detachPanelPreview();
        return;
      }
      const pointer=validatePanelPreviewPointer(raw,windowId);
      const record=(await chrome.storage.session.get(previewStorageKey(pointer.previewId)))[previewStorageKey(pointer.previewId)];
      validatePreviewSession(record,pointer.previewId);
      if(shellClosed||ticket!==panelPreviewEpoch||!verifiedSidePanel)return;
      if(panelPreviewId===pointer.previewId)return;
      if(panelPreviewId&&sidebarTools.isPreviewEditing()){
        panelPreviewStatus('原预览有未保存内容；请先保存后再进入新调试会话',true);
        return;
      }
      detachPanelPreview({clearTab:false});
      ticket=panelPreviewEpoch;
      panelPreviewId=pointer.previewId;
      extensionList.setAppDebugEnabled(true);
      // Switch through TaskWorkbench's existing navigation/draft veto. A
      // rejected switch leaves the current editor intact, not a fake preview.
      if(taskWorkbench.navigate('app-debug')===false){
        panelPreviewStatus('当前页面暂不能离开；开发会话已就绪，请保存后打开「应用调试」',true);
        return;
      }
      const controls=createToolDevelopmentControls({api:chrome,view:toolView,tools:sidebarTools,
        surface:'sidepanel',windowId});
      toolDevelopmentControls=controls;
      const preview=subscribePreviewSession({api:chrome,previewId:pointer.previewId,
        mount:(_tool,value)=>controls.mount(value),
        onSnapshot:value=>controls.snapshot(value),
        isActive:()=>sidebarTools.isPreviewActive(),
        isDirty:()=>sidebarTools.isPreviewEditing(),
        onStatus:panelPreviewStatus,
        onInvalidate:()=>{
          controls.invalidate();
          panelPreviewStatus('正在重新核验开发快照；旧预览权限已失效',true);
        }});
      livePreview=preview;
      await preview.ready;
    }catch(error){
      if(shellClosed||ticket!==panelPreviewEpoch)return;
      panelPreviewStatus('应用调试尚不可用：'+String(error.message||error).slice(0,160),true);
      if(panelPreviewId)detachPanelPreview();
    }
  };
  panelPreviewListener=(changes,area)=>{
    if(area==='session'&&changes[key])void read();
  };
  chrome.storage.onChanged.addListener(panelPreviewListener);
  await read();
}
/* The same authorized sidepanel.html can be opened in a full Chrome tab.
 * A tab is the complete local catalog; the Side Panel stays lightweight.
 * No new document allowlist, authority, or storage instance is introduced.
 */
Promise.resolve().then(()=>chrome.tabs.getCurrent?.()).then(async tab => {
  if(shellClosed)return;
  // Native Chrome context identity wins over tab-like heuristics; this keeps
  // the visible Developer/Tools tabs in a genuine Side Panel and prevents
  // catalog-only layout from hiding them after an asynchronous reclassification.
  const actualSidePanel=await isActualSidePanelContext({api:chrome,href:hostUrl.href});
  if(shellClosed)return;
  verifiedSidePanel=actualSidePanel;
  extensionCenter?.onPanelContextResolved();
  if(openAcceptance)renderDevelopment();
  if(marketDetail&&tab?.id!==undefined&&!tab.incognito&&!actualSidePanel){
    taskWorkbench.navigate('tools',{initial:true});
    if(!await extensionCenter.openInstalledAppDetail(marketDetail,{verifyPackage:true})&&!shellClosed)
      extensionCenter.reportPanelNavigation('无法确认此版本的已安装应用，请在扩展列表中核对。');
    return;
  }
  // Only the native Side Panel context can reinterpret a saved toolId
  // locator as a compact panel; legacy tab links stay PC presentation.
  currentToolSurface=verifiedToolSurface(hostUrl.pathname,hasToolLocator,actualSidePanel);
  if(actualSidePanel||!tab?.id){
    sidebarSurface=true;
    if(actualSidePanel){
      // Count a verified Side Panel document, never React renders or SW wakeups.
      // The trusted collector deduplicates this canonical hostInstanceId on reload.
      try{void Promise.resolve(chrome.runtime.sendMessage({
        protocol:ANALYTICS_PROTOCOL,kind:'event.host_report',
        event:'app.opened',toolId:'opendesk',channel:'sidepanel'
      })).catch(()=>{});}catch{/* Telemetry must never break the panel. */}
      syncTrustedHistory(pendingReactTab);
    }
    cloudHosting=createCloudHosting({client:foundationClient,host:scriptEditor.host,reactUI:extensionList,
      currentPageTarget,onTaskInstalled:taskId=>{
        void taskWorkbench.refresh().catch(error=>console.warn('Task catalog refresh after Cloud installation',error));
        void scheduleUI?.onInstalled(taskId);
      },
      onManageTasks:()=>taskWorkbench.navigate('tasks'),
       onReviewCandidates:()=>taskWorkbench.navigate('catalog'),
      onOpenRun:async runId=>{
        if(taskWorkbench.navigate('develop')===false)return;
        await scriptEditor.openRun(runId);
      }});
    startScheduledHost();
    await tabMemory.restore().catch(error=>console.warn('Sidebar tab restoration unavailable',error));
    if(shellClosed)return;
    if(!actualSidePanel){
      await sidebarTools.ready;
      if(shellClosed)return;
    }
    if(startupMount)startupMount.hidden=false;
    if(actualSidePanel){
      await sidebarTools.ready;
      if(shellClosed)return;
      marketInstallSheet=createMarketInstallSheet({api:chrome,view:toolView,pageClient:foundationClient,
        assertCanInstall:id=>sidebarTools.assertCanInstallMarketTool(id),
        hasOtherReview:()=>sidebarTools.hasInstallReview()||Boolean(document.querySelector('[role="dialog"][aria-modal="true"]')),
        // The Sheet overlays the existing workspace without disposing editors.
        // A blurred search field or the Developer tab is not an editing lock.
        canAutoOpen:()=>sidebarTools.canPresentMarketReview({allowDraftOverlay:true}),
        openInstalledApp:async identity=>{
          if(shellClosed||!verifiedSidePanel||!sidebarTools.canPresentMarketReview())return false;
          extensionCenter.cancelDetailRestore();
          return extensionCenter.openInstalledMarketApp(identity);
        }});
    }
    if(actualSidePanel){
      // The only receiver is the verified native Side Panel: no parallel React
      // page, second Installer, arbitrary script, or tab-based Host is created.
      marketPanelIntents=createMarketPanelNavigationReceiver({api:chrome,
        onNavigate:async request=>{
          await sidebarTools.ready;
          const blocked=message=>({status:'NAVIGATION_BLOCKED',message});
          const changed=message=>({status:'IDENTITY_CHANGED',message});
          if(shellClosed||!verifiedSidePanel)return blocked('真实 Side Panel 已关闭，原请求仍可恢复。');
          if(!await verifyMarketPanelNavigationSource(chrome,request))
            return changed('来源窗口或浏览器文档身份已变化，旧导航请求不会执行。');
          extensionCenter.cancelDetailRestore();
          let reviewedRelease=null;
          if(request.source==='built-in'&&request.action!=='open-local'){
            const release=request.updateSource?await resolveOnlineUpdateRelease({toolId:request.toolId,
              version:request.releaseVersion,sha256:request.sha256,updateSource:request.updateSource},
              {api:chrome}):(await loadOfficialCatalog({api:chrome})).apps.find(row=>row.id===request.marketId&&
              row.toolId===request.toolId&&row.version===request.releaseVersion&&
              row.sha256===request.sha256);
            if(!release)return changed('本机内置官方发行版本或摘要已变化；旧请求未执行。');
            reviewedRelease=release;
          }
          if(request.action==='review'){
            if(request.source!=='built-in')return changed('外部市场不能要求安装内置官方发行。');
            // A PC app.html update is not a generic Marketplace installation.
            // After the native Side Panel has opened on the original gesture,
            // revalidate its installed update against the live Worker state.
            if(new URL(request.sourceUrl).pathname===APP_DOCUMENT_PATHNAME){
              const proof=await chrome.runtime.sendMessage({protocol:UPDATE_NOTICE_PROTOCOL,
                kind:'list',fresh:true});
              const candidates=proof?.ok===true&&proof.data?.verified===true&&
                Array.isArray(proof.data.records)?proof.data.records.filter(row=>
                  row.kind==='sidebar-tool'&&row.id===request.toolId&&
                  row.source===request.marketId&&row.version===request.releaseVersion&&
                  row.sha256===request.sha256&&
                  sameUpdateSource(row.updateSource,request.updateSource)&&
                  row.requiresReview===true&&typeof row.fromVersion==='string'&&
                  ['available','review_required'].includes(row.status)&&
                  (row.status==='review_required')===Boolean(row.newCapabilities?.length||row.sourceReviewRequired)):[];
              if(candidates.length!==1)
                return changed('已安装更新候选或可信来源已变化，请重新打开更新记录。');
            }
            if(reviewedRelease&&!(request.updateSource||reviewedRelease.sourceId||reviewedRelease.updateSource)&&
              sidebarTools.officialReady)
              await sidebarTools.officialReady;
            if(shellClosed||!verifiedSidePanel)return blocked('真实 Side Panel 已关闭，原请求仍可恢复。');
            if(!sidebarTools.canPresentMarketReview())return blocked('已有草稿或其他安装审阅，请完成后重新发起。');
            if(taskWorkbench.navigate('tools')===false)return blocked('当前工作区拒绝导航，草稿已保留。');
            return sidebarTools.openOfficialReview(request.toolId,reviewedRelease)===true
              ?{status:'REVIEW_REQUEST_ACCEPTED',message:'正式安装审阅入口已接收；安装结果请以侧边栏与本机记录为准。'}
              :blocked('安装审阅入口暂不可用，原请求未提交。');
          }
          if(request.action==='detail'){
            if(taskWorkbench.navigate('tools')===false)return blocked('当前工作区有未保存内容，未打开详情。');
            return await extensionCenter.openInstalledAppDetail({marketId:request.marketId,
              id:request.toolId,version:request.releaseVersion,sha256:request.sha256})
              ?{status:'DETAIL_OPENED',message:'已进入正式 ExtensionDetail。'}
              :changed('已安装版本或来源摘要不匹配，未打开其他应用详情。');
          }
          if(!sidebarTools.canPresentMarketReview())return blocked('当前有未保存内容或正在安装，原打开请求已保留。');
          const opened=request.action==='open-local'?
            request.source==='built-in'&&await extensionCenter.openInstalledLocalTool({
              id:request.toolId,version:request.releaseVersion}):
            await extensionCenter.openInstalledMarketApp({
              marketId:request.marketId,id:request.toolId,version:request.releaseVersion,sha256:request.sha256});
          return opened?{status:'APP_OPENED',message:'已由现有 ToolHost 挂载运行界面。'}:
            changed('当前安装或启用状态已变化，或工作区未允许打开；没有启动应用。');
        },
        onBlocked:result=>extensionCenter.reportPanelNavigation(result.message),
        onError:error=>console.warn('Market panel navigation',error)
      });
      try{
        const currentWindow=await chrome.windows.getCurrent();
        if(!shellClosed&&Number.isSafeInteger(currentWindow?.id)){
          marketPanelIntents.start(currentWindow.id);
          void attachPanelPreview(currentWindow.id).catch(error=>
            panelPreviewStatus('应用调试连接失败：'+String(error.message||error),true));
        }
      }catch(error){console.warn('Market panel receiver unavailable',error);}
    }
    // The React ToolHost already renders a selected installed app. A trusted,
    // short-lived toolId locator drives its existing Host, not a second router.
    panelToolIntents=createPanelToolIntentReceiver({api:chrome,
      onOpen:async (toolId,route)=>{
        await sidebarTools.ready;
        if(shellClosed||!sidebarSurface)return;
        if(route.entry!==undefined&&route.entry!==COOKIE_PAGE_IMPORT_ENTRY)return;
        extensionCenter?.cancelDetailRestore();
        if(taskWorkbench.navigate('tools')===false)return;
        if(route.entry===COOKIE_PAGE_IMPORT_ENTRY){
          extensionCenter?.exitDetail();
          await sidebarTools.openCookiePageImport(route);
          return;
        }
        if(sidebarTools.openTool(toolId))extensionCenter?.exitDetail();
      },
      onError:error=>console.warn('Sidebar targeted tool navigation',error)
    });
    try{
      const currentWindow=await chrome.windows.getCurrent();
      if(!shellClosed&&Number.isSafeInteger(currentWindow?.id)){
        panelToolIntents.start(currentWindow.id);
      }
    }catch(error){console.warn('Sidebar targeted tool navigation unavailable',error);}
    if(actualSidePanel&&!hasToolLocator)void extensionCenter.restoreLastDetail();
    return;
  }
  if(takeWebFeaturesHelp(globalThis.sessionStorage,hostUrl.href)){
    await sidebarTools.ready;
    if(shellClosed)return;
    if(taskWorkbench.navigate('tools',{initial:true})!==false)extensionList.openWebFeatures();
    return;
  }
  if(hostUrl.searchParams.get('scheduledRunner')==='1'){
    document.documentElement.dataset.opendeskSurface='scheduled-runner';
    taskWorkbench.navigate('tasks');
    startScheduledHost();
    void scheduleUI.open('runner').catch(error=>console.warn('Visible runner page',error));
    return;
  }
  const toolId=requestedToolId(hostUrl.href),previewId=requestedPreviewId(hostUrl.href);
  if(!toolId&&!previewId){
    taskWorkbench.showCatalogPage(takeTaskCatalogReview(globalThis.sessionStorage,hostUrl.href));
    const button=myView.field('catalog-open-dev-sidebar');
    const status=text=>myView.setText('catalog-dev-sidebar-status',text);
    myView.actions.catalogOpenSidebarClick=myView.action(event=>{
      if(shellClosed||!event.isTrusted||button.disabled)return;
      const windowId=Number.isSafeInteger(tab.windowId)?tab.windowId:currentPageTarget.windowId;
      if(!Number.isSafeInteger(windowId)||typeof chrome.sidePanel?.open!=='function'){
        status('无法打开侧栏，请从 Chrome 扩展按钮打开 GrayDove');return;
      }
      button.disabled=true;status('正在打开侧栏…');
      let request;
      try{request=chrome.sidePanel.open({windowId});}
      catch(error){status('侧栏不可用：'+(error.message||error));button.disabled=false;return;}
      return Promise.resolve(request).then(()=>{
        if(shellClosed)return;
        status('已打开 GrayDove 侧栏，请选择「开发」');
      },error=>{if(!shellClosed)status('侧栏不可用：'+(error.message||error));})
        .finally(()=>{if(!shellClosed)button.disabled=false;});
    });
    return;
  }
  document.documentElement.dataset.opendeskSurface='tool-page';
  taskWorkbench.navigate('tools');
  if(previewId){
    try{
      await sidebarTools.ready;
      if(shellClosed)return;
      toolDevelopmentControls=createToolDevelopmentControls({api:chrome,view:toolView,tools:sidebarTools});
      livePreview=subscribePreviewSession({api:chrome,previewId,
        mount:(_tool,value)=>toolDevelopmentControls.mount(value),
        onInvalidate:()=>toolDevelopmentControls.invalidate(),onSnapshot:value=>toolDevelopmentControls.snapshot(value),
        isActive:()=>sidebarTools.isPreviewActive(),isDirty:()=>sidebarTools.isPreviewEditing(),
        onStatus:(text,error)=>toolView.patch('sidebar-tool-readonly-banner',{
          textContent:text,hidden:false,data:{state:error?'error':'readonly'}})});
      await livePreview.ready;
    }catch(error){
      if(shellClosed)return;
      toolView.patch('sidebar-tool-status',{
        textContent:'预览不存在、已失效或加载失败：'+String(error.message||error).slice(0,160),
        hidden:false,data:{state:'error'}});
    }
    return;
  }
  await sidebarTools.ready;
  if(shellClosed)return;
  const page=requestedOwnPageTarget(hostUrl.href);
  if(hostUrl.pathname===APP_DOCUMENT_PATHNAME&&page&&!resolveAppPageTarget(toolId,page)){
    document.documentElement.dataset.opendeskSurface='app-page-error';
    const content=document.getElementById('opendesk-react-app');
    if(content)content.textContent='当前应用不支持该页面。';
    return;
  }
  sidebarTools.openTool(toolId,{initialPage:page});
}).catch(error=>{
  extensionCenter?.cancelDetailRestore();
  console.warn('Tool tab surface unavailable',error);
}).finally(()=>{
  if(startupMount&&!shellClosed)startupMount.hidden=false;
});
// Native menu launch context is never posted to the sandbox. The trusted host
// binds a one-shot ticket to the exact iframe instance first.
async function receiveMenuLaunch(){
  if(!everydayPresentation()||menuOpening)return;
  const tab=await chrome.tabs.getCurrent?.();
  if(!everydayPresentation()||tab?.id)return; // A context menu opens its window's Side Panel, not arbitrary tool tabs.
  const stored=(await chrome.storage.session.get(BROWSER_MENU_LAUNCH_STORE))[BROWSER_MENU_LAUNCH_STORE]||{};
  if(!everydayPresentation())return;
  const windowId=currentPageTarget.snapshot?.windowId ??
    (await chrome.windows.getCurrent()).id;
  if(!everydayPresentation()||menuOpening)return;
  const row=Object.values(stored).filter(value=>value?.state==='pending'&&!value.boundTo&&
    value.windowId===windowId&&Date.now()<value.expiresAt).sort((a,b)=>b.issuedAt-a.issuedAt)[0];
  if(!row||row.ticketId===lastMenuTicket)return;
  extensionCenter?.cancelDetailRestore();
  lastMenuTicket=row.ticketId;menuOpening=true;
  let binding=null;
  try{
    await sidebarTools.ready;
    if(!everydayPresentation())return;
    if(taskWorkbench.navigate('tools')===false)return;
    // A trusted gate prevents sandbox JS starting before launch.bind ACK.
    // Bind failures never publish sensitive selection to the iframe.
    const launchGate=new Promise((resolve,reject)=>{binding={resolve,reject};});
    void launchGate.catch(()=>{}); // A detached iframe still leaves a settled gate.
    const token=sidebarTools.openTool(row.toolId,{launchGate});
    if(!token)throw new Error('目标工具未启用、已切换或无法启动');
    extensionCenter?.exitDetail();
    const result=await chrome.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
      operation:'browser.launch.bind',hostInstanceId,toolId:row.toolId,
      launchId:row.ticketId,toolInstance:token});
    if(shellClosed)throw Object.assign(new Error('Sidebar 已关闭'),{code:'E_HOST_CLOSED'});
    if(!result?.ok)throw Object.assign(new Error(result?.error?.message||'右键启动绑定失败'),
      {code:result?.error?.code||'E_BROWSER'});
    binding.resolve();
  }catch(error){
    binding?.reject(error);
    console.warn('OpenDesk menu launch',error);
  }finally{menuOpening=false;}
}
const onMenuLaunchChanged=(changes,area)=>{
  if(area==='session'&&Object.hasOwn(changes,BROWSER_MENU_LAUNCH_STORE))
    void receiveMenuLaunch().catch(error=>console.warn('Menu delivery',error));
};
chrome.storage.onChanged.addListener(onMenuLaunchChanged);
void receiveMenuLaunch().catch(error=>console.warn('Menu startup',error));
const listeners = [];
const listen = (element, event, listener, options) => {
  element.addEventListener(event, listener, options); listeners.push({element, event, listener, options});
};
// Input can arrive before Chrome identifies this document or the saved detail is read.
const cancelDetailOnInput=event=>{if(event.isTrusted)extensionCenter?.cancelDetailRestore();};
listen(document,'pointerdown',cancelDetailOnInput,true);
listen(document,'keydown',cancelDetailOnInput,true);
listen(document,'click',cancelDetailOnInput,true);
const developHostControls = createDeveloperHostControls({api:chrome, client:foundationClient, view:developerView, currentPageTarget});
Object.defineProperty(globalThis, 'OpenDeskResourceDiagnostics', {value: Object.freeze({
  snapshot: () => snapshotToolResources(scriptEditor.resourceSnapshot(),
    {subscriptions: listeners.length + developHostControls.resourceSnapshot().subscriptions + Number(draftImportAttached) + currentPageTarget.resourceSnapshot().subscriptions})
})});
listen(window, 'pagehide', () => {
  offlineAcceptance?.disconnect();
  fixedPageChatBridge.dispose();
  marketInstallSheet?.dispose();
  ++panelPreviewEpoch;
  if(panelPreviewListener)chrome.storage.onChanged.removeListener(panelPreviewListener);
  livePreview?.dispose();
  toolDevelopmentControls?.dispose();
  disposeDevelopment?.();
  chrome.runtime.onMessage.removeListener(fixedPageChatBridgeListener);
  chrome.runtime.onMessage.removeListener(draftImportListener);draftImportAttached=false;sidebarSurface=false;
  chrome.storage.onChanged.removeListener(onMenuLaunchChanged);
  delete myView.actions.catalogOpenSidebarClick;
  developHostControls.dispose();
  for (const {element, event, listener, options} of listeners) element.removeEventListener(event, listener, options);
  listeners.length = 0;
  myAgent.dispose();myConversation.dispose();scheduleHost?.dispose();scheduleUI?.dispose();
  marketPanelIntents?.dispose();panelToolIntents?.dispose();tabMemory.dispose(); localeController.dispose();toolLocaleService.dispose(); debugWorkbench?.dispose(); promptConversation?.dispose();workflowView.dispose();providerRuntime.dispose(); extensionCenter?.dispose(); sidebarTools.dispose(); extensionList.dispose(); toolView.dispose(); nativeAgentHost.dispose(); taskWorkbench.dispose(); scriptEditor.dispose(); sharedRunHost.dispose(); developerView.dispose(); currentPageTarget.dispose(); foundationClient.dispose();
}, {once: true});

}
