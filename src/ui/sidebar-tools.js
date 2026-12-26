import {createSidebarToolAIAdapter,validateSidebarToolAIRequest} from './ai/sidebar-tool-adapter.js';
import {describeExtensionAbout} from './extension-about.js';
import {createLocalTaskBridge,pickLocalTaskCredential,validateLocalTaskRequest} from '../platform/host/local-tasks.js';
import {createTaskDelegationHost} from '../platform/host/task-delegation.js';
import {TASK_DELEGATION_OPERATIONS,taskDelegationReview,normalizeDelegatedTask,sameTaskPin} from '../platform/tasks/delegation-contract.js';
import {readTaskDelegationApp,assertTaskDelegationApp} from '../platform/tasks/delegation-installation.js';
import {APP_CONTROLLER_OPERATIONS,appControllerReview} from '../platform/tasks/app-controller-contract.js';
import {patchToolField,setToolFieldAttribute,requestToolFieldEffect} from './sidebar-tools-view.js';
import {ANALYTICS_PROTOCOL} from '../analytics/contract.js';
import {BROWSER_HOST_PROTOCOL,BROWSER_MENU_GRANTS_STORE,normalizeBrowserOperation,browserOperation} from '../framework/sdk/browser-contract.js';
import {MANAGED_SITE_BUDGET_CAPABILITY,MANAGED_SITE_BUDGET_PROTOCOL} from '../platform/host/managed-site-runtime-contract.js';
import {assertManagedSitePolicySupported} from '../platform/host/managed-site-runtime-contract.js';
import {assertManagedSiteToolLease} from '../platform/host/managed-site-authority.js';
import {MANAGED_SITE_REVIEWED_SCOPE_STORE,reviewedManagedSiteScopeCovers,
  extendReviewedManagedSiteScopes,managedSiteV3RequiredOrigins}
  from '../framework/host/managed-site-reviewed-scopes.js';
import {browserTextDownloadUrl,isBrowserTextExport,COOKIE_BATCH_ERROR_CODES} from '../framework/sdk/browser-schemas.js';
import {requestManagedProxyIntent,createManagedProxyActionGate} from './sidebar-tools/managed-proxy-consent.js';
import readingTocCatalog from '../../projects/reading-toc/trusted/locales.generated.js';
import {uiMessage,resolveUiLocale,UI_LOCALE_SUPPORTED} from './app-localization.js';
import {toolManagementText} from './tool-management-localization.js';
import {extensionCenterText} from './extension-center-localization.js';
import {describePageCleanup} from './page-cleanup-summary.js';
import {promptHostText} from '../../projects/prompt-shortcuts/trusted/host-localization.js';
import {readingTocHostText} from './reading-toc-settings-localization.js';
import {createSidePanelOpenCoordinator} from '../platform/chrome/browser-side-panel.js';
import {createChromePermissionConsent,createToolPermissionConsent} from '../platform/chrome/permission-gate.js';
import {declaredDocumentSubscription,isReviewFact,documentFactReview} from '../page-events/document-command.js';
import {WEB_TASK_PROTOCOL} from '../page-events/web-task-contract.js';
import {permissionPattern} from '../environment.js';
import {scheduleSpecFromExpression} from '../platform/tasks/schedule-time.js';
import {PROGRAM_DRAFT_FORMAT,PROGRAM_DRAFT_V2_FORMAT,PROGRAM_DRAFT_INPUT_LIMIT} from './program-source.js';
import {PAGE_INSTALL_FORMAT,validatePageInstallPackage} from '../scripting/user-scripts/page-install-package.js';
import {SEND_QUEUE_PIN,admitsPinnedQueueTool,admitsPinnedQueuePage} from '../platform/host/send-queue-admission.js';
import {pageHostPermissionOrigins} from '../scripting/user-scripts/page-install-authorization.js';
import {loadOfficialPagePackage} from '../scripting/user-scripts/official-page-catalog.js';
import {requireLegacyTaskParams,validateTaskParams} from '../platform/tasks/contract.js';
import {SIDEBAR_TOOL_ENABLE_STORE,requireToolRevocationEpochs,requireToolEnableRecords,sidebarToolEnabled,assertSidebarToolEnabled} from './sidebar-tools/lifecycle.js';
import {SIDEBAR_TOOL_PROTOCOL,SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_DATA_LIMITS,
  sidebarToolStorageKey,sidebarToolPackageHash,validateSidebarToolPackage} from './sidebar-tools/package.js';
import {assertSidebarToolRuntime} from '../sidebar-tools/runtime-compatibility.js';
import {writeVerifiedLocalValue,etagFor,sameStorageValue} from './sidebar-tools/storage-state.js';
import {isRecoveryLibrary,toolLibraryStorage} from '../sidebar-tools/recovery/library-storage.js';
import {extensionRecoveryAccounts} from '../sidebar-tools/recovery/account.js';
import {describeSidebarToolBackgroundPolicyChange} from './sidebar-tools/background-policy-review.js';
import {toolPageHref,normalizeOwnPageTarget,webFeaturesHelpHref} from './sidebar-tools/navigation.js';
import {loadOfficialCatalog,loadOfficialTool,verifyReviewedOfficialTool} from '../sidebar-tools/official-catalog.js';
import {onlineUpdateSource} from '../marketplace/update-client.js';
import {canonicalSha256,recoverMarketOperation,sidebarToolInstallChromePermissions} from './sidebar-tools/installation.js';
import {normalizeToolNavigation} from '../sidebar-tools/navigation-state.js';
import {normalizeToolUiNotice,createToolUiNoticeRateGate,
  TOOL_UI_NOTICE_HANDLE_TTL_MS,TOOL_UI_NOTICE_HANDLE_MAX_UPDATES} from '../sidebar-tools/ui-notice.js';
import {formatSidebarToolHeading,sidebarToolDisplayName} from './sidebar-tools/title-path.js';
import {createCookieImportIntentGate,createCookieImportAdmission,COOKIE_IMPORT_BATCH_BUDGET_MS,
  COOKIE_IMPORT_BEGIN_BUDGET_MS} from './sidebar-tools/cookie-import-intent.js';
import {createCookieWriteIntentGate} from './sidebar-tools/cookie-write-intent.js';
import {COOKIE_ACCOUNT_PROTOCOL,COOKIE_ACCOUNT_OPERATIONS,COOKIE_ACCOUNT_SHARE_FIELDS,
  COOKIE_ACCOUNT_SHARE_OPTIONAL_FIELDS,COOKIE_SERVICE_FIELDS,COOKIE_SERVICE_READS}
  from '../../projects/cookie-editor/trusted/account-contract.js';
import {presentCookieServiceState} from '../../projects/cookie-editor/trusted/service-view.js';
import {COOKIE_PAGE_IMPORT_ENTRY,COOKIE_PAGE_IMPORT_PANEL_STATUS,cookiePageImportClaimMessage,cookiePageImportResultMessage,cookiePageImportUrlDigest,cookiePageImportPreference} from '../../projects/cookie-editor/trusted/page-import-relay.js';
import {validPanelToolIntent} from './sidebar-tools/panel-tool-intent.js';
import {createCookieClearIntentGate} from './sidebar-tools/cookie-clear-intent.js';
import {createCookieExportIntentGate} from './sidebar-tools/cookie-export-intent.js';
import {classifyCookiePageTransition} from './sidebar-tools/cookie-page-transition.js';
import {resumeDefaultPagePreinstall} from '../scripting/user-scripts/default-preinstall.js';
import {inspectUserScriptsAccess,userScriptsSettingsURL} from './user-scripts-access.js';
import {resumeDefaultPreinstall,DEFAULT_PREINSTALL_STORE} from '../sidebar-tools/default-preinstall.js';
import {installReviewedSidebarTool,admittedSidebarToolPackages,sameSidebarToolPackage,admitsInstalledSidebarTool,compareToolVersions,
  recordToolUninstall,cleanupUninstalledToolLocked,retryUninstalledToolCleanup,getPendingToolCleanups,TOOL_REVOCATION_EPOCHS_STORE,
  requireCompleteInstalledSidebarTools,setInstalledSidebarToolEnabled,MARKET_PROVENANCE_STORE,validMarketProvenance} from './sidebar-tools/installation.js';
import {READING_TOC_SITE_STORE,READING_TOC_TOOL_ID,READING_TOC_PROTOCOL,TOC_CAPABILITY,
  websiteOrigin,tocSiteAllowed,tocGrantAllowed,verifyOfficialReadingToc,blockedTocOrigins,changeTocSiteAllowed,READING_TOC_PLACEMENT_PREFIX,
  READING_TOC_VISIBILITY_STORE,readingTocPageScope,readingTocDisplayState,
  changeReadingTocVisibility,READING_TOC_PAGE_RULES_STORE,readingTocPageAllowed,
  disabledTocPages,changeTocPageAllowed} from '../../projects/reading-toc/trusted/policy.js';
import {CLIP_SITE_STORE,CLIP_CAPABILITY,CLIP_PROTOCOL,CLIP_OPERATIONS,changeClipGrant} from '../../projects/web-markdown-clipper/trusted/policy.js';
import {CLIP_NOTES_OPERATIONS,executeClipNotes} from '../../projects/web-markdown-clipper/trusted/notes-store.js';
import {ensureClipPageConnection} from '../../projects/web-markdown-clipper/trusted/page-connection.js';
import {installedSiteAllowed,blockedInstalledOrigins} from './sidebar-tools/site-grants.js';
import {VIDEO_SPEED_ID,VIDEO_SPEED_CAPABILITY,VIDEO_SPEED_OPERATIONS,VIDEO_SPEED_GLOBAL_PROTOCOL,VIDEO_SPEED_GLOBAL_STORE,VIDEO_SPEED_GLOBAL_OPERATIONS,globalVideoSpeedState} from '../../projects/video-speed-controller/trusted/policy.js';
import {requestVideoSpeed,notifyVideoSpeed} from '../../projects/video-speed-controller/trusted/host.js';
import {admitsOfficialVideoSpeed} from '../../projects/video-speed-controller/trusted/admission.js';
import {VIDEO_SVIP_ID,VIDEO_SVIP_CAPABILITY,VIDEO_SVIP_OPERATIONS,VIDEO_SVIP_WATCH_PORT} from '../../projects/video-svip/trusted/policy.js';
import {acknowledgeVideoSVIPOpen,getVideoSVIPOpenOutcome,openVideoSVIPOfficial,requestVideoSVIP} from '../../projects/video-svip/trusted/host.js';
import {admitsOfficialVideoSVIP} from '../../projects/video-svip/trusted/admission.js';
import {MEDIA_ID,MEDIA_CAPABILITY,MEDIA_OPERATIONS} from '../../projects/video-downloader/trusted/policy.js';
import {createVideoDownloaderHost} from '../../projects/video-downloader/trusted/host.js';
import {admitsOfficialVideoDownloader} from '../../projects/video-downloader/trusted/admission.js';
import {CAPTURE_SITE_STORE,CAPTURE_CAPABILITY,KNOWLEDGE_TOOL_ID,KNOWLEDGE_CAPABILITY,KNOWLEDGE_PROTOCOL,
  KNOWLEDGE_OPERATIONS,KNOWLEDGE_WORKSPACE_PREFIX,changeCaptureGrant,chatCaptureOrigin,knowledgePackageHash} from '../knowledge/policy.js';
import {TIME_REVIEW_ID,TIME_REVIEW_CAPABILITY,TIME_REVIEW_PROTOCOL,TIME_REVIEW_OPERATIONS,timeReviewPackageHash} from '../../projects/time-review/trusted/policy.js';
import {TIME_REVIEW_KEY} from '../../projects/time-review/trusted/model.js';
import {FOCUS_ID,FOCUS_CAPABILITY} from '../../projects/stay-focus/trusted/policy.js';
import {ADBLOCK_ID,ADBLOCK_CAPABILITY} from '../../projects/adblock/trusted/policy.js';
import {AI_ID,AI_CAPABILITY} from '../../projects/ai-vip-share/trusted/policy.js';
import {PROMPT_ID,PROMPT_CAPABILITY,PROMPT_PICKER_PROTOCOL,PROMPT_PAGE_OPERATIONS,CHATGPT_ORIGIN,supportedOrigin} from '../../projects/prompt-shortcuts/trusted/policy.js';
import {PROMPT_ASSET_OPERATIONS} from '../../projects/prompt-shortcuts/trusted/asset-contract.js';
import {executePromptAsset} from '../../projects/prompt-shortcuts/trusted/asset-host.js';
import '../../projects/prompt-shortcuts/trusted/model.js';
import {createTrustedPromptHost} from './conversation/prompt-host.js';
import {admitsTrustedPrompt,TRUSTED_PROMPT_VERSION} from './trusted-prompt-admission.js';
import {createTimeReviewPermissionControls} from '../../projects/time-review/trusted/host-controls.js';
import {admitsTrustedTimeReview,TRUSTED_TIME_REVIEW_VERSION} from '../../projects/time-review/trusted/trusted-admission.js';
import {admitsTrustedAIProxy,TRUSTED_AI_PROXY_ID,TRUSTED_AI_PROXY_VERSION} from '../../projects/ai-proxy/trusted/admission.js';
import {admitsTrustedBookmark,TRUSTED_BOOKMARK_ID,TRUSTED_BOOKMARK_VERSION,TRUSTED_BOOKMARK_COMPONENT_VERSION,
  bookmarkSandboxNotice} from './trusted-bookmark-admission.js';
import {admitsTrustedKnowledge,TRUSTED_KNOWLEDGE_ID,TRUSTED_KNOWLEDGE_VERSION} from './trusted-knowledge-admission.js';
import {normalizeToolUiConfirmOptions,TOOL_UI_CONFIRM_TIMEOUT_MS} from '../sidebar-tools/ui-confirm.js';

const TAB_REVIEW_ACTIONS=new Map([
  ['browser.tabs.create','打开网页'],['browser.tabs.activateOwned','切换至本工具打开的标签页'],
  ['browser.tabs.removeOwned','关闭本工具打开的标签页'],['browser.tabs.reloadOwned','重新加载本工具打开的标签页'],
  ['browser.tabs.navigateOwned','将本工具打开的标签页转到']
]);
function browserTabReviewTarget(operation,args,owned){
  const url=new URL(args.url??owned.url);
  const action=operation==='browser.tabs.pinOwned'?(args.pinned?'固定':'取消固定')+'本工具打开的标签页':
    TAB_REVIEW_ACTIONS.get(operation);
  return action+' '+url.href+'（Origin：'+url.origin+'）';
}

// The ordinary tabs RPC has an 8-second receipt deadline. A Chrome prompt can
// outlive it, so review only the Chrome grant here. Only a new call may open a tab.
export async function requireVideoTabCreateSite({url,tool,consent,requestBrowserClick,assertCurrent,report}){
  if(!consent)throw Object.assign(new Error('Chrome 网站权限服务不可用'),{code:'E_CHROME_UNSUPPORTED'});
  const request={origins:[permissionPattern(url)]};
  const site=await consent.prepare(request);
  assertCurrent();
  if(site?.granted)return;
  if(site){
    const target=browserTabReviewTarget('browser.tabs.create',{url});
    void requestBrowserClick({toolId:tool.id,title:'Chrome 网站访问',button:'允许访问此网站',
      message:'「'+tool.title+'」请求'+target+'。Chrome 权限仅请求该协议和主机。授权后请再次点击打开网页。',
      run:event=>{
        assertCurrent();
        return consent.confirm(event,request);
      }}).then(()=>report('网站访问已授权，请再次点击打开网页。'),error=>{
        if(error?.code!=='E_CANCELLED')report('Chrome 网站访问未获授权：'+(error.message||error),true);
      });
  }
  throw Object.assign(new Error('尚未获得目标网站访问权限；没有打开标签页'),{code:'E_SITE_PERMISSION_REVOKED'});
}

const mediaDocumentChanged=()=>Object.assign(new Error('网页已切换，请重新检测'),{code:'E_DOCUMENT_STALE'});
export async function resolveOwnedMediaTarget({api,tabRef,target,owner,assertCurrent}){
  assertCurrent();
  const {tabId,windowId,frameId,documentId,url,origin}=target;
  const reply=await api.runtime.sendMessage({...owner,protocol:BROWSER_HOST_PROTOCOL,kind:'tool',
    operation:'browser.tabs.getOwned',args:{tabRef},
    mediaDetectDocument:{tabId,windowId,frameId,documentId,url,origin}});
  assertCurrent();
  if(!reply?.ok)throw Object.assign(new Error(reply?.error?.message||'无法确认所属标签页'),{
    code:reply?.error?.code||'E_BROWSER'});
  const {verified,tabRef:verifiedRef,expiresAt}=reply.data??{};
  if(verified!==true||verifiedRef!==tabRef||!Number.isFinite(expiresAt)||Date.now()>=expiresAt)
    throw mediaDocumentChanged();
  // Chrome's active-page capture does not carry this property. The private
  // background proof confirms that the exact owned target is not incognito.
  return {expiresAt,ownedTarget:{tabRef,target:{...target,incognito:false}}};
}

// Browser SDK maxRequestBytes is a UTF-8 JSON ARGUMENT budget, not the
// whole sandbox postMessage. The host adds a bounded envelope separately.
// Never silently drop a request: the sandbox must receive a definitive error.
export function checkSidebarToolRequestBudget(message){
  let serialized;
  try{serialized=JSON.stringify(message);}catch{return {ok:false,code:'E_SCHEMA'};}
  if(typeof serialized!=='string')return {ok:false,code:'E_SCHEMA'};
  if(message?.operation==='localTasks.request'){
    try{validateLocalTaskRequest(message.payload);return serialized.length-JSON.stringify(message.payload).length<=512?{ok:true}:{ok:false,code:'E_LIMIT'};}
    catch{return {ok:false,code:'E_LOCAL_SCHEMA'};}
  }
  if(message?.operation==='ai.generate'){
    try{validateSidebarToolAIRequest(message.payload);}
    catch{return {ok:false,code:'E_AI_REQUEST'};}
    const payload=JSON.stringify(message.payload);
    // Allow the same field budgets as the adapter, plus only a bounded envelope.
    return serialized.length-payload.length<=512?{ok:true}:{ok:false,code:'E_LIMIT'};
  }
  const operation=typeof message?.operation==='string'?browserOperation(message.operation):null;
  if(operation){
    let input;
    try{input=JSON.stringify(message.payload??{});}catch{return {ok:false,code:'E_SCHEMA'};}
    if(typeof input!=='string')return {ok:false,code:'E_SCHEMA'};
    const encoder=new TextEncoder();
    const inputBytes=encoder.encode(input).byteLength;
    const envelopeBytes=encoder.encode(serialized).byteLength;
    // The trusted identity/operation envelope is bounded independently of
    // the Registry argument budget; extra untrusted fields cannot inflate it.
    if(inputBytes>operation.maxRequestBytes||envelopeBytes-inputBytes>512)
      return {ok:false,code:'E_LIMIT'};
    return {ok:true};
  }
  // A clipper-only exception: validate decoded UTF-8 body independently of
  // JSON escaping (newlines, quotes and control characters may expand 6x).
  // Other tools and all Browser SDK request budgets are unchanged.
  if(['clipNotes.save','clipNotes.edit'].includes(message?.operation)){
    const encoder=new TextEncoder();
    const allowed=message?.toolId==='web-markdown-clipper'&&
      typeof message.payload?.body==='string'&&
      encoder.encode(message.payload.body).byteLength<=160000&&
      encoder.encode(serialized).byteLength<=1100000;
    return allowed?{ok:true}:{ok:false,code:'E_LIMIT'};
  }
  // Only the reviewed Prompt Shortcuts image pipeline may send encoded raster
  // bytes. Never widen the default 1200-character sandbox budget.
  if(message?.toolId===PROMPT_ID&&PROMPT_ASSET_OPERATIONS.includes(message?.operation))
    return serialized.length<=(message.operation==='prompt.asset.put'?91000:1200)
      ?{ok:true}:{ok:false,code:'E_LIMIT'};
  // Keep other non-Browser tool request budgets unchanged.
  return serialized.length<=(
    ['knowledge.update','knowledge.create'].includes(message.operation)
      ?170000:12000
  )?{ok:true}:{ok:false,code:'E_LIMIT'};
}

// Trusted Side Panel shell for untrusted, opaque-origin UI documents.
// No user code, markup, or CSS is ever inserted into this extension document.
export function createSidebarTools(options={}) {
  if(!options.view)throw new Error('E_SIDEBAR_TOOLS_VIEW_REQUIRED');
  let controller,closed=false;
  const host=options.view.connect(()=>(controller=createSidebarToolsController(options)));
  return Object.freeze({...host,
    openSendQueueProductReview(...args){
      if(closed)throw new Error('E_SIDEBAR_TOOL_VIEW_DISPOSED');
      if(!controller)throw new Error('E_SIDEBAR_TOOL_RUNTIME_NOT_READY');
      return controller.openSendQueueProductReview(...args);
    },
    dispose(){closed=true;return host.dispose();}
  });
}

function createSidebarToolsController({api=globalThis.chrome,doc=globalThis.document,cookiePageImportUI=null,
  currentPageTarget,taskWorkbench,foundationClient,providerRuntime=null,openAIProviderSettings=null,runHost=null,localeController=null,toolLocaleService=null,lockManager=globalThis.navigator?.locks,fetcher=globalThis.fetch,trustedBookmarkPilot=null,trustedAIProxyPilot=null,trustedPromptPilot=null,trustedKnowledgePilot=null,headerActionsEnabled=true,workspaceSections=()=>null,displaySurface='sidebar',validateOwnPageTarget=()=>true,onReturnToExtensionList=()=>{},view,trustedSettingsUI=view.trustedSettings}) {
  const languageNames={'zh-CN':'简体中文','zh-TW':'繁體中文',en:'English',ja:'日本語'};
  // The exact native surface is classified asynchronously after ToolHost
  // construction; read the host-owned presentation value at mount/request time.
  const getDisplaySurface=()=>{
    const value=typeof displaySurface==='function'?displaySurface():displaySurface;
    return value==='sidebar'?'sidebar':'page';
  };
  function toolLocaleContext(tool){
    const requested=localeController?.getLocale?.()||'zh-CN';
    try{
      const projected=toolLocaleService?.getCatalog(tool,requested);
      if(projected)return {locale:projected.locale,localization:{sourceLocale:projected.sourceLocale,
        sourceCatalogHash:projected.sourceCatalogHash,messages:{
          [projected.sourceLocale]:tool.localization.messages[projected.sourceLocale],
          [projected.locale]:projected.messages}}};
    }catch{/* Damaged local translations never prevent the source UI opening. */}
    return {locale:requested,localization:tool?.localization||null};
  }
  function toolSettingsLocale(tool){
    const globalLocale=localeController?.getLocale?.()||'zh-CN';
    return tool?.localization?resolveUiLocale(toolLocaleContext(tool).locale,UI_LOCALE_SUPPORTED,globalLocale):globalLocale;
  }
  // Native focus controls load from an audited extension-only classic WXT entry.
  // A missing sidecar fails closed; user-owned opaque sandbox cannot supply it.
  const focus=globalThis.__opendeskStayFocusTrustedUI||null;
  const adblock=globalThis.__opendeskAdblockTrustedUI||null;
  const aiAccess=globalThis.__opendeskAiAccessTrustedUI||null;
  // A dynamic tool package cannot supply its own privileged Chrome runtime.
  function requireToolRuntime(tool){
    if(tool?.capabilities?.includes(AI_CAPABILITY)&&
      (tool.id!==AI_ID||aiAccess?.id!==AI_ID||aiAccess.capability!==AI_CAPABILITY||
       !aiAccess.operations?.includes('aiAccess.status')||
       typeof aiAccess.request!=='function'||typeof aiAccess.runTrustedOperation!=='function'||
       typeof aiAccess.createPermissionControls!=='function'||typeof aiAccess.probe!=='function'))
      throw Object.assign(new Error('当前扩展缺少 AI 智能访问可信运行能力，请升级扩展后再安装。'),
        {code:'E_TOOL_RUNTIME_UNAVAILABLE'});
    if(tool?.capabilities?.includes(ADBLOCK_CAPABILITY)&&
       (tool.id!==ADBLOCK_ID||adblock?.id!==ADBLOCK_ID||
        adblock.capability!==ADBLOCK_CAPABILITY||
        !adblock.operations?.includes('adblock.status')||
        typeof adblock.probe!=='function'||typeof adblock.request!=='function'||
        typeof adblock.runTrustedOperation!=='function'))
      throw Object.assign(new Error('当前浏览器缺少可信 AdBlock DNR 服务，请更新扩展。'),
        {code:'E_TOOL_RUNTIME_UNAVAILABLE'});
    if(!tool?.capabilities?.includes(FOCUS_CAPABILITY))return;
    if(tool.id!==FOCUS_ID||focus?.id!==FOCUS_ID||focus.capability!==FOCUS_CAPABILITY||
       !Array.isArray(focus.operations)||!focus.operations.includes('focus.status')||
       typeof focus.request!=='function'||typeof focus.runTrustedOperation!=='function'||
       typeof focus.createPermissionControls!=='function'||typeof focus.probe!=='function')
      throw Object.assign(new Error('当前 OpenDesk Browser 缺少 Stay Focus 所需的可信运行能力；请升级扩展后再安装或打开工具。'),
        {code:'E_TOOL_RUNTIME_UNAVAILABLE'});
  }
  const nativeTimeReview=globalThis.__opendeskTrustedTimeReviewUI||null;
  const nativeTabShelf=globalThis.__opendeskTrustedTabShelfUI||null;
  // React owns presentation fields; only the existing iframe Host receives DOM.
  const backButton=view.fields['sidebar-tool-back'];
  const display=view.fields['sidebar-tool-display'],frameRoot=view.runtime.frameRoot;
  const status=view.fields["sidebar-tool-status"], fileInput=view.fields["sidebar-tool-file"];
  const importTrigger=view.fields["sidebar-tool-import-trigger"], importPanel=view.fields["sidebar-tool-import"];
  const importClose=view.fields["sidebar-tool-import-close"], preview=view.fields["sidebar-tool-preview"];
  const previewTitle=view.fields["sidebar-tool-preview-title"], previewVersion=view.fields["sidebar-tool-preview-version"];
  const previewDescription=view.fields["sidebar-tool-preview-description"];
  const previewCapabilities=view.fields["sidebar-tool-preview-capabilities"], previewFile=view.fields["sidebar-tool-preview-file"];
  const previewSource=view.fields["sidebar-tool-preview-source"];
  const permissionSummary=view.fields["sidebar-tool-permission-summary"];
  const permissionDetails=view.fields["sidebar-tool-permissions-details"];
  const technicalDetails=view.fields["sidebar-tool-technical-details"];
  const updateImpact=view.fields["sidebar-tool-update-impact"];
  const installButton=view.fields["sidebar-tool-install"], removeButton=view.fields["sidebar-tool-remove"];
  const removeReview=view.fields["sidebar-tool-inline-remove"];
  const removeReviewText=view.fields["sidebar-tool-inline-remove-text"];
  const removeReviewConfirm=view.fields["sidebar-tool-inline-remove-confirm"];
  const removeReviewCancel=view.fields["sidebar-tool-inline-remove-cancel"];
  const fileError=view.fields["sidebar-tool-file-error"], updatePanel=view.fields["sidebar-tool-update"];
  const importScriptsRecovery=view.fields['sidebar-tool-user-scripts-recovery'];
  const appPageHelp=view.fields['sidebar-tool-web-feature-help'];
  let appPageHelpTurn=0;
  const showAppPageHelp=needed=>patchToolField(view,appPageHelp,{hidden:!needed,
    data:needed?{href:webFeaturesHelpHref(api.runtime)}:{}});
  const updateVersions=view.fields["sidebar-tool-update-versions"];
  const updateCapabilities=view.fields["sidebar-tool-update-capabilities"];
  const updateWarning=view.fields["sidebar-tool-update-warning"];
  const title=view.fields["sidebar-tool-title"],openTabButton=view.fields["sidebar-tool-open-tab"];
  const primaryAction=view.fields["sidebar-tool-primary-action"];
  const secondaryAction=view.fields["sidebar-tool-secondary-action"];
  const headerActions=view.fields["sidebar-tool-header-actions"];
  const conversationToggle=view.fields['sidebar-tool-conversation-toggle'];
  let conversationVisible=false,conversationOpen=false;
  function setConversationState({visible,open}){
    const restore=visible&&conversationOpen&&!open&&
      (doc.activeElement===frame||doc.activeElement?.id==='sidebar-tool-conversation-toggle');
    conversationVisible=visible;conversationOpen=open;
    patchToolField(view,conversationToggle,{hidden:!visible});
    setToolFieldAttribute(view,conversationToggle,'aria-expanded',String(open));
    setToolFieldAttribute(view,conversationToggle,'aria-pressed',String(open));
    if(restore)requestToolFieldEffect(view,conversationToggle,'focus',{preventScroll:true});
  }
  const clipNavigationTitles=Object.freeze({
    home:'网页剪藏',library:'我的摘录',reader:'摘录详情',edit:'编辑摘录',new:'新建便签'
  });
  // Only the sandbox owns history; these are the current verified visual hints.
  let clipPage=null;
  // A display-only page hint; the sandbox remains the only business history owner.
  let toolNavigation=null,navigationAllowed=false;
  let toolNavigationRevision=0,navigationProjectionRevision=0,trustedNavigationHandler=null;
  // The signed static Bookmark React editor alone may register a real Back target.
  let bookmarkNavigation=null,bookmarkNavigationBack=null;
  const actionReview=view.fields["sidebar-tool-action-review"],actionSummary=view.fields["sidebar-tool-action-summary"];
  const actionContinue=view.fields["sidebar-tool-action-continue"],actionCancel=view.fields["sidebar-tool-action-cancel"];
  let pendingAction=null,pendingPage=null,pendingProduct=null;
  const cookieImportGate=createCookieImportIntentGate();
  const cookiePageImportGate=createCookieImportIntentGate();
  const cookieWriteGate=createCookieWriteIntentGate();
  const cookieClearGate=createCookieClearIntentGate();
  const cookieExportGate=createCookieExportIntentGate();
  const assertCookieExportDocument=context=>{
    if(context&&(context.generation!==cookieExportGate.generation||
       classifyCookiePageTransition(context.document,currentPageTarget?.snapshot)==='invalidate'))
      throw Object.assign(new Error('导出期间网页文档已变化'),{code:'E_DOCUMENT_CHANGED'});
  };
  const proxyActionGate=createManagedProxyActionGate();
  const pageConsent=api.permissions?createChromePermissionConsent({api}):null;
  const pageInstallStatus=view.fields["page-install-import-status"];
  const pageInstallReceipt=view.fields["page-install-import-receipt"];
  const pageInstallReceiptText=view.fields["page-install-import-receipt-text"];
  const settingsButton=view.fields["sidebar-tool-settings-open"],settingsView=view.fields["sidebar-tool-settings-view"];
  const adblockProductSettings=view.fields["sidebar-tool-adblock-product-settings"];
  const tocLanguageRow=view.fields["sidebar-tool-toc-language"],tocLanguageSelect=view.fields["sidebar-tool-toc-language-select"];
  const menuButton=view.fields["sidebar-tool-context-menu"];
  const settingsScopeButton=view.fields["sidebar-tool-settings-scope"];
  const enableButton=view.fields["sidebar-tool-enable"],enableHint=view.fields["sidebar-tool-enable-hint"];
  const enableRetry=view.fields["sidebar-tool-enable-retry"];
  const promptNativeRow=view.fields["sidebar-tool-prompt-native-row"],promptNativeAction=view.fields["sidebar-tool-prompt-native-action"];
  const promptWebRow=view.fields["sidebar-tool-prompt-web-row"],promptWebAction=view.fields["sidebar-tool-prompt-web-action"];
  const promptEnableLabel=view.fields["sidebar-tool-prompt-enable-label"],promptEnableDescription=view.fields["sidebar-tool-prompt-enable-description"];
  const launchButton=view.fields["sidebar-tool-launch"],eyeButton=view.fields["sidebar-tool-visibility"];
  const visibilitySection=view.fields["sidebar-tool-visibility-settings"];
  const pageExceptionSection=view.fields["sidebar-tool-page-exceptions"];
  const retiredDraft=view.fields["sidebar-tool-retired-draft"],retiredDraftText=view.fields["sidebar-tool-retired-draft-text"];
  const retiredDraftDismiss=view.fields["sidebar-tool-retired-draft-dismiss"];
  const recoverableDrafts=new Map();let frameDraft='';
  const settingsScopeLabel=view.fields["sidebar-tool-settings-scope-label"],settingsTarget=view.fields["sidebar-tool-settings-target"];
  const settingsAllow=view.fields["sidebar-tool-settings-allow"],settingsDeny=view.fields["sidebar-tool-settings-deny"];
  const settingsHint=view.fields["sidebar-tool-settings-hint"];
  const settingsSiteVisibility=view.fields["sidebar-tool-settings-site-visibility"];
  const settingsPageVisibility=view.fields["sidebar-tool-settings-page-visibility"];
  const settingsSites=view.fields["sidebar-tool-settings-sites"],settingsPages=view.fields["sidebar-tool-settings-pages"];
  const settingsSitesTitle=view.fields["sidebar-tool-settings-sites-title"];
  const readOnlyBanner=view.fields["sidebar-tool-readonly-banner"];
  let officialReleases=[],officialError='',officialLoaded=false;
  let siteGrants={},menuGrants={},menuEpoch=0,siteEpoch=0,tocVisibility={},tocVisibilityEpoch=0;
  let menuStatusKey='',menuStatus=null,menuStatusPending=false,menuStatusRequest=0;
  let tocPageRules={},tocPageRulesEpoch=0,tocSettingsOpen=false,lastTocSettingsRows='';
  let listSettingsReturn=null;
  const siteTogglePending=new Set();
  let captureGrants={},captureSiteEpoch=0,enableRecords,enableReadEpoch=0,enableReadError=true,enableRecordsLoading=true,activeEnableReads=0;
  const enablePendingIds=new Set(),enableUnconfirmedIds=new Set();
  const enableUnknownFor=id=>enableReadError||enableUnconfirmedIds.has(id);
  let promptWebButtons=null,promptWebPending=false,promptWebChanged=false;
  let knowledgeWindowStart=0,knowledgeRequestCount=0;
  let knowledgeDirty=false;
  const knowledgeOperation=operation=>KNOWLEDGE_OPERATIONS.includes(operation)||operation==='knowledge.editorState';
  let clipGrants={},clipSiteEpoch=0;
  let taskDelegationHost=null;
  let installed=[], pending=null, pendingBaseline=null, pendingRelease=null,pendingOperationId=null, active=null, frame=null, nativeUI=null, nativePending=false, instance=null, disposed=false, readOnlyPreview=false, previewDirty=false;
  let pendingSourceLabel=null,pendingBaselineEpoch=undefined,pendingBaselineProvenance=undefined,cleanupReview=null;
  let developmentStorage=null;
  let pagePackageReviewReturn=null;
  let onReviewedToolInstalled=null;
  let bookmarkFallbackNotice='';
  let frameExportPort=null;
  let promptHost=null;
  let revocationEpochs={},frameRevocationEpoch=null,revocationReadEpoch=0,revocationReadError=false;
  let requestCount=0,requestWindow=Date.now(), busy=false, fileSelection=0, catalogEpoch=0;
  const toolUiNoticeRate=createToolUiNoticeRateGate();
  const noticeHandles=new Map();
  let noticeHandleSequence=0;
  function clearToolNoticeHandles(resetSequence=false){
    for(const record of noticeHandles.values())clearTimeout(record.timer);
    noticeHandles.clear();
    if(instance)view.clearToastsByOwner(instance);
    if(resetSequence)noticeHandleSequence=0;
  }
  function pruneToolNoticeHandles(){
    for(const [id,record] of noticeHandles){
      if(!view.hasToast(record.toastId,record.instance)){
        clearTimeout(record.timer);noticeHandles.delete(id);
      }
    }
  }
  function canPresentToolNotice(){
    return visible&&!disposed&&!readOnlyPreview&&!toolParked&&!frameRoot.hidden&&
      !installedReadError&&!enableReadError&&!revocationReadError&&
      sidebarToolEnabled(enableRecords,active.id)&&
      frameRevocationEpoch===(revocationEpochs[active.id]??null)&&
      samePackage(active,toolById(active.id));
  }
  function refreshMenuStatus(tool,origin){
    const key=JSON.stringify([tool.id,tool.version,revocationEpochs[tool.id]??null,origin,
      menuGrants[tool.id]??null,sidebarToolEnabled(enableRecords,tool.id)]);
    if(key===menuStatusKey)return;
    const request=++menuStatusRequest;
    menuStatusKey=key;menuStatus=null;menuStatusPending=true;
    void (async()=>{
      try{
        const reply=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
          operation:'browser.contextMenu.getStatus',toolId:tool.id,toolVersion:tool.version,
          installEpoch:revocationEpochs[tool.id]??null,origin,
          hostInstanceId:new URL(globalThis.location.href).searchParams.get('hostInstanceId')});
        if(!reply?.ok||typeof reply.data?.siteEnabled!=='boolean'||
           typeof reply.data?.browserPermission!=='boolean')throw new Error('右键菜单状态暂时不可用');
        if(!disposed&&request===menuStatusRequest&&key===menuStatusKey)menuStatus=reply.data;
      }catch{/* A failed status read cannot invent a new permission decision. */}
      finally{if(!disposed&&request===menuStatusRequest&&key===menuStatusKey){menuStatusPending=false;render();}}
    })();
  }
  // Host-only, fire-and-forget. A telemetry failure never rejects a business effect.
  const reportAnalytics=(kind,event,toolId,channel)=>{
    if(disposed||readOnlyPreview)return;
    try{void Promise.resolve(api.runtime.sendMessage({
      protocol:ANALYTICS_PROTOCOL,kind,event,toolId,channel
    })).catch(()=>{});}catch{/* Optional analytics stays silent. */}
  };
  let visible=false,toolDirty=false,toolSaving=false,installedReadError=false,preinstallBusy=false,preinstallQueued=false;
  let preinstallNeedsAction=false,preinstallChecking=false;
  let toolParked=false;
  // Only an explicit trusted launch may become an open, after the real UI is ready.
  // Never equate a route locator, React remount, iframe load start or denied admission with usage.
  let pendingAnalyticsOpen=null;
  const reportReadyOpen=token=>{
    if(!token||pendingAnalyticsOpen!==token||instance!==token||disposed||
      !visible||readOnlyPreview||!active)return;
    pendingAnalyticsOpen=null; // consume before dispatch, including retries and duplicate ready signals
    reportAnalytics('event.host_report','tool.opened',active.id,'sidepanel');
  };
  let pendingUninstallId=null,pendingUninstallBaseline=null;
  let pendingAdblockSettingsInstance=null;
  const listeners=[];
  const listen=(field,type,fn)=>listeners.push(view.bind(field.key,type,fn));
  // Every sandbox gets the space allocated by Host CSS, independently of
  // package identity. Content scrolls inside the iframe, never resizes it.
  let lastHostHeight=null;
  const sendToolAvailableHeight=()=>{
    if(!frame||!instance||!active||frameRoot.hidden||disposed)return;
    const bounds=frame.getBoundingClientRect?.();
    if(!bounds||!Number.isFinite(bounds.height)||bounds.height<=0)return;
    // DOM bounds include Host CSS zoom; the sandbox consumes unzoomed CSS pixels.
    const zoom=Number.isFinite(frame.currentCSSZoom)&&frame.currentCSSZoom>0?frame.currentCSSZoom:1;
    const availableHeight=Math.max(1,Math.floor(bounds.height/zoom));
    if(!Number.isSafeInteger(availableHeight)||availableHeight===lastHostHeight)return;
    lastHostHeight=availableHeight;
    frame.contentWindow?.postMessage({
      protocol:SIDEBAR_TOOL_PROTOCOL,kind:'layout',instance,toolId:active.id,
      availableHeight,layoutMode:'workspace'
    },'*');
  };
  const syncFrameLayout=sendToolAvailableHeight;
  let frameLayoutObserver=null;
  if(typeof globalThis.addEventListener==='function'){
    globalThis.addEventListener('resize',syncFrameLayout);
    listeners.push(()=>globalThis.removeEventListener('resize',syncFrameLayout));
  }
  if(typeof ResizeObserver==='function'){
    const observer=frameLayoutObserver=new ResizeObserver(syncFrameLayout);
    for(const node of [doc.getElementById('workspace-content'),frameRoot]){
      if(node)observer.observe(node);
    }
    listeners.push(()=>observer.disconnect());
  }
  let noticeProjection=null;
  const notice=(message,problem=false,project=null)=>{
    if(disposed)return;
    const changed=message!==status.textContent||status.attributes['data-state']!=='error';
    noticeProjection=typeof project==='function'?project:null;
    patchToolField(view, status, {textContent: message});setToolFieldAttribute(view, status, 'data-state', problem?'error':'info');
    patchToolField(view, status, {hidden: !message});
    // Keep the actionable record, and make a new error visible without making
    // the user scroll to the end of the extension list to discover it.
    if(message&&problem&&changed&&visible)view.showToast(message,{type:'error',position:'bottom-center'});
  };
  const successNotice=(message,caption='',installKey)=>{
    if(disposed||!visible)return;
    // A success for one operation cannot erase an unrelated persistent error.
    if(status.attributes['data-state']!=='error')notice('');
    // Install/update/uninstall successes expire after 5 seconds even if the
    // pointer remains over them; actionable errors retain their own lifetime.
    const options={type:'success',caption,position:'bottom-center',timeout:5000,pauseOnInteraction:false};
    if(installKey){
      const owner='host:install-receipt:'+installKey;
      const previous=view.getSnapshot().toasts.find(row=>row.owner===owner);
      if(!previous||!view.updateToolToast(previous.id,message,options,owner))
        view.addToolToast(message,options,owner);
    }else view.showToast(message,options);
  };
  const refreshNoticeLanguage=()=>{
    if(!disposed&&noticeProjection)patchToolField(view,status,{textContent:noticeProjection()});
  };
  const clearTransientNotice=()=>{
    if(!disposed&&!busy&&!toolSaving&&status.attributes['data-state']!=='error')notice('');
  };
  // Clear the previous receipt before row/detail navigation can report a new
  // result. Errors remain owned by notice; navigation never touches tool state.
  const clearNavigationNotice=event=>{
    if(event.target?.closest?.('[data-extension-action="main"],#extension-center-back'))
      clearTransientNotice();
  };
  doc.addEventListener('click',clearNavigationNotice,true);
  listeners.push(()=>doc.removeEventListener('click',clearNavigationNotice,true));
  const capabilities=Object.freeze({
    'ai.generate':'经可信确认向当前 AI Provider 发送本次请求与上下文（可能产生费用）',
    'localTasks':'经首次可信配对和精确目标审阅，调用本机任务服务；读取、停止和导出自身任务',
    'storage.local':'保存此工具的数据',
    'currentPage.read':'读取当前网页标题和地址',
    'browser.page.environment.read':'只读检测已授权当前网页的 UA、语言、时区、视口、屏幕及像素比',
    'tasks.list':'读取已安装任务清单（支持动态任务委托列表，只读元数据）',
    'tasks.open':'打开任务管理、安装审阅或已授权固定任务的可信参数抽屉（仅 UI）',
    'tasks.run':'运行已审阅的固定任务、读取结果及停止原实例',
    'controllers.run':'运行应用包内已审阅的网页自动化、读取结果及停止原实例',
    'page.toc':'读取已授权网站的目录、定位章节和显示网页目录',
    'page.module':'在审阅的网站自动运行此应用的网页模块',
    'page.clip':'按点击读取当前网页的正文或选区，安装后直接可用',
    'page.videoSpeed':'调节已授权网页的 HTML5 视频倍速；全局模式默认开启，仅在已授权网站沿用倍速，关闭侧栏后仍生效；可关闭并尝试恢复已控制视频为 1×',
    'page.videoContext':'只读识别已授权视频网页的片名、当前集数与页面变化；不读取会员凭证或视频流',
    'page.mediaDownload':'仅检测当前授权网页的有限 HTML5 媒体，并为同源 MP4/WebM 启动一次 Chrome 下载',
    'user.export':'复制文本或请求文件下载',
    'page.capture':'安装后在支持的 ChatGPT 网站显示保存按钮，按点击保存回答、选区或下载图片',
    'knowledge.store':'管理此工具的本机知识收件箱（200 条 / 4 MiB）',
    'time.review':'明确开始后在后台记录聚焦、非空闲网站的域名与时长（仅本机）',
    'tabs.shelf':'保存普通窗口的网页标题及地址到本机，恢复标签页，安装时授权启用 Chrome 标签栏右键菜单',
    'focus.control':'按单独批准的网站执行每日额度、时段与专注限制，Chrome DNR 拦截（仅本机）',
    'adblock.control':'经可信 Chrome 授权启停第三方广告过滤，仅管理本工具规则',
    'ai.access':'仅由可信按钮管理 AI 网站自动代理，需要 Chrome 代理权限；其余网站直连',
    'browser.proxy.managed':'经可信确认管理浏览器级独占代理；直连、单个公网或本机端点、有限网站规则',
    'browser.runtime':'读取操作系统和处理器架构，用于工具兼容性判断',
    'browser.i18n':'读取浏览器语言偏好并识别工具提供的文本语言',
    'browser.contextMenu':'安装后在声明的网站显示 Chrome 右键菜单（最多三项，需 Chrome 允许）',
    'page.prompts':'在 ChatGPT 主内容区域显示提示词快捷按钮（安装启用后直接可用，仅插入草稿）',
    'browser.siteBudget':'仅限已审阅网站的每日前台额度与固定时段，关闭工具 UI 后继续生效',
    'browser.scheduler':'经确认定时执行已安装的固定任务版本，只管理本工具的计划',
    'browser.tabs':'经用户单次批准打开或聚焦自己获准的标签页',
    'browser.sidePanel':'经真实点击打开 OpenDesk 自己的侧边栏',
    'network':'经用户单次批准向指定 Origin 发送受控 HTTP 请求',
    'browser.network.observe':'经用户授权观察自己打开的网页 HTTP 元数据（最多30秒）',
    'browser.events':'读取和关闭此工具持有的有界网络观察会话',
    'browser.operations':'查询和取消本工具持有的网络观察操作',
    'browser.screenshot':'用户主动截取本工具获准的可见网页并下载 PNG',
    'browser.storage':'独立保存本工具设置与数据（最多 32 项、32 KB）',
    'browser.bookmarks':'确认后收藏网站或删除本工具创建的 Chrome 书签（不读取书签树）',
    'browser.bookmarks.full':'读取、搜索、修改和删除 Chrome 全部书签；必须单独授予权限，危险删除仍需逐次确认',
  });

  // Cookies reuse the existing trusted tool-settings surface; sandbox JavaScript
  // cannot render a grant or forge a click in this extension-owned DOM.
  const cookieCaps=[
    ['read','读取 Cookie 元数据'],['values','查看 Cookie 值'],
    ['write','新建、编辑及删除'],['observe','短时观察变化'],['clear','清理当前主机']];
  const cookiePermissions=view.fields['sidebar-tool-cookie-permissions'];
  patchToolField(view,cookiePermissions,{className:'sidebar-tool-cookie-permissions od-surface'});
  setToolFieldAttribute(view,cookiePermissions,'aria-label','Cookie 网站授权');
  patchToolField(view,cookiePermissions,{hidden:true});
  const cookieHeading=view.fields['sidebar-tool-cookie-heading'];
  patchToolField(view,cookieHeading,{textContent:'Cookie 网站权限'});
  const cookieTarget=view.fields['sidebar-tool-cookie-target'];
  patchToolField(view,cookieTarget,{className:'sidebar-toc-settings-hint'});
  const cookieHelp=view.fields['sidebar-tool-cookie-help'];
  patchToolField(view,cookieHelp,{className:'sidebar-toc-settings-hint'});
  patchToolField(view,cookieHelp,{textContent:''});
  // One trusted site decision covers only the installed package's declared
  // Cookie capabilities; sandbox code cannot grant its own permissions.
  const cookieFirstUse=view.fields['sidebar-tool-cookie-first-use'];
  patchToolField(view,cookieFirstUse,{className:'sidebar-tool-cookie-first-use'});
  const cookieSiteToggle=view.fields['sidebar-tool-cookie-site-toggle'];patchToolField(view,cookieSiteToggle,{type:'button'});
  patchToolField(view,cookieSiteToggle,{id:'sidebar-tool-cookie-site-toggle'});patchToolField(view,cookieSiteToggle,{className:'od-button'});
  const cookiePageImportRow=view.fields['sidebar-tool-cookie-page-import-row'];
  const cookiePageImportLabel=view.fields['sidebar-tool-cookie-page-import-label'];
  const cookiePageImportPolicy=view.fields['sidebar-tool-cookie-page-import-policy'];
  const cookiePageImportStop=view.fields['sidebar-tool-cookie-page-import-stop'];
  let cookiePageImportPolicyPending=false,cookiePageImportExecution=null;
  let cookieGrantPending=false,cookieGrantStatusLoaded=false;
  // Cookie consent follows the actual installation, independently of the
  // current official release. Grants remain bound to its package and epoch.
  let cookieAdmissionTool=null,cookieAdmissionEpoch=null;
  let cookieAdmissionState=null,cookieAdmissionHash=null,cookieAdmissionTicket=0,cookieAdmissionPending=null;
  let cookieChromeKey='',cookieChromeState=null;
  let cookiePageRevision=0,lastConfirmedCookieOrigin=null;
  function invalidateCookieAdmission(){
    cookieAdmissionTicket++;cookieAdmissionTool=null;cookieAdmissionState=null;
    cookieAdmissionHash=null;cookieAdmissionEpoch=null;cookieAdmissionPending=null;
    cookieChromeKey='';cookieChromeState=null;
  }
  function prepareCookieAdmission(tool){
    if(tool?.id!=='cookie-editor'||readOnlyPreview)return;
    const epoch=revocationEpochs[tool.id]??null;
    if(cookieAdmissionTool===tool&&cookieAdmissionEpoch===epoch)return cookieAdmissionPending;
    const ticket=++cookieAdmissionTicket;
    cookieAdmissionTool=tool;cookieAdmissionEpoch=epoch;
    cookieAdmissionState=null;cookieAdmissionHash=null;
    cookieAdmissionPending=(async()=>{
      const hash=await sidebarToolPackageHash(tool);
      // Settings describe retained grants even while the tool is stopped.
      // Executing Cookie operations still requires the default enabled check.
      const admitted=await admittedInstalledCookieTool(tool,epoch,{requireEnabled:false});
      if(disposed||ticket!==cookieAdmissionTicket)return;
      cookieAdmissionHash=hash;cookieAdmissionState=admitted;render();
    })().catch(()=>{
      if(!disposed&&ticket===cookieAdmissionTicket){
        cookieAdmissionState=false;cookieAdmissionHash=null;render();
      }
    });
    return cookieAdmissionPending;
  }
  const cookieChromeRequest=(origin,allSites)=>({
    permissions:['cookies'],
    origins:allSites?['http://*/*','https://*/*']:[permissionPattern(origin+'/')]
  });
  function prepareCookieChrome(tool,origin,allSites){
    if(!tool||!origin||!pageConsent)return;
    const request=cookieChromeRequest(origin,allSites);
    const key=JSON.stringify([tool.id,tool.version,origin,allSites,request]);
    if(key===cookieChromeKey)return;
    cookieChromeKey=key;cookieChromeState=null;
    void pageConsent.prepare(request).then(state=>{
      if(!disposed&&key===cookieChromeKey){cookieChromeState=state;render();}
    }).catch(()=>{
      if(!disposed&&key===cookieChromeKey){cookieChromeState=null;render();}
    });
  }
  function requestCookieChrome(event,origin,allSites){
    if(!pageConsent)return Promise.reject(Object.assign(
      new Error('当前 Chrome 未提供 Cookie 权限申请接口'),{code:'E_CHROME_PERMISSION_REQUIRED'}));
    return pageConsent.confirm(event,cookieChromeRequest(origin,allSites)).catch(error=>{
      if(error?.code==='E_PERMISSION_CHECK_REQUIRED')throw error;
      throw Object.assign(new Error('Chrome Cookie 或网站访问权限未确认，请检查扩展的网站访问设置'),
        {code:'E_CHROME_PERMISSION_REQUIRED',cause:error});
    });
  }
  const cookieValuesToggle=view.fields['sidebar-tool-cookie-values-toggle'];
  patchToolField(view,cookieValuesToggle,{type:'button',className:'od-button od-button--secondary',hidden:true});
  const cookieOtherSites=view.fields['sidebar-tool-cookie-other-sites'];
  patchToolField(view,cookieOtherSites,{className:'sidebar-toc-settings-entries'});
  // Full Bookmarks belongs to the installed package, never inherited from Owned.
  const fullBookmarkSettings=view.fields['sidebar-tool-bookmark-permissions'];
  patchToolField(view,fullBookmarkSettings,{className:'sidebar-tool-bookmark-permissions od-surface'});
  setToolFieldAttribute(view,fullBookmarkSettings,'aria-label','Chrome 完整书签独立授权');
  patchToolField(view,fullBookmarkSettings,{hidden:true});
  const fullBookmarkHeading=view.fields['sidebar-tool-bookmark-heading'];
  patchToolField(view,fullBookmarkHeading,{textContent:'书签访问'});
  const fullBookmarkInfo=view.fields['sidebar-tool-bookmark-info'];patchToolField(view,fullBookmarkInfo,{className:'sidebar-toc-settings-hint'});
  patchToolField(view,fullBookmarkInfo,{textContent:'',hidden:true});
  const fullBookmarkButton=view.fields['sidebar-tool-bookmark-grant'];
  const proxyConsentSettings=view.fields['sidebar-tool-proxy-consent'];
  const proxyConsentInfo=view.fields['sidebar-tool-proxy-consent-info'];
  const proxyConsentRevoke=view.fields['sidebar-tool-proxy-consent-revoke'];
  patchToolField(view,fullBookmarkButton,{type:'button'});patchToolField(view,fullBookmarkButton,{className:'od-button'});
  const isFullBookmarkTool=tool=>tool?.capabilities?.includes('browser.bookmarks.full')===true;
  // The permission surface is generic to any installed tool that declares
  // Cookie capabilities; an official Cookie Editor is NOT a privileged exception.
  const isCookieTool=tool=>Array.isArray(tool?.capabilities)&&
    tool.capabilities.some(cap=>cap.startsWith('browser.cookies.'));
  const cookieRequiredCapabilities=tool=>['read','values','write','observe','clear']
    .filter(cap=>tool?.capabilities?.includes('browser.cookies.'+cap)&&
      (tool.id==='cookie-editor'||cap!=='values'));
  const cookieGrantRow=tool=>{
    const row=menuGrants?.[tool?.id];
    return row?.version===tool?.version&&
      row?.installEpoch===(revocationEpochs[tool?.id]??null)&&
      (tool?.id!=='cookie-editor'||cookieAdmissionHash!==null&&
        cookieAdmissionTool===tool&&row.packageHash===cookieAdmissionHash)
      ?row:null;
  };
  const cookieAllSiteRecord=tool=>tool?.id==='cookie-editor'&&
    cookieAdmissionState===true&&cookieAdmissionTool===tool
    ?cookieGrantRow(tool)?.cookieAllSites??null:null;
  // The full grant is the product contract; a legacy metadata-only record
  // must never turn the primary consent button into a revoke button.
  const cookieRecordComplete=(tool,record,allSites=false)=>{
    const required=cookieRequiredCapabilities(tool);
    return Boolean(record?.storeId&&record.grantEpoch&&required.length>0&&
      required.every(cap=>record[cap]===true)&&
      (!allSites||!required.includes('values')||record.valueConsent===true)&&
      (allSites||tool?.id!=='cookie-editor'||Boolean(record.partitionKey?.topLevelSite)));
  };
  const cookieHasBaseGrant=tool=>cookieRecordComplete(tool,cookieAllSiteRecord(tool),true);
  const cookieSiteBaseRecord=(tool,origin)=>cookieGrantRow(tool)?.cookieSites?.[origin]??null;
  const cookieHasSiteGrant=(tool,origin)=>Boolean(origin&&
    cookieRecordComplete(tool,cookieSiteBaseRecord(tool,origin)));
  const cookieHasManageGrant=(tool,origin)=>cookieHasBaseGrant(tool)||cookieHasSiteGrant(tool,origin);
  const cookieUsesAllSites=(tool,origin)=>tool?.id==='cookie-editor'&&cookieAdmissionState===true&&
    (cookieHasBaseGrant(tool)||!cookieHasSiteGrant(tool,origin));
  const cookieSiteRecord=(tool,origin)=>cookieHasBaseGrant(tool)
    ?cookieAllSiteRecord(tool):cookieSiteBaseRecord(tool,origin);
  const cookiePermissionOrigin=()=>websiteOrigin(currentPageTarget?.snapshot?.url)||lastConfirmedCookieOrigin;
  const cookieCapabilityGrantFor=(row,origin,capability,tool)=>
    tool.capabilities.includes('browser.cookies.write')&&row?.cookieAllSites?.[capability]===true
      ?row.cookieAllSites:row?.cookieSites?.[origin];
  function cookiePageImportGrantFor(tool,origin){
    const row=cookieGrantRow(tool);
    const grant=cookieCapabilityGrantFor(row,origin,'write',tool);
    if(grant?.write!==true||!grant.storeId||!grant.grantEpoch)return null;
    return [grant===row.cookieAllSites,grant.storeId,grant.grantEpoch];
  }
  function canImportCookieWrite(tool,origin,expected){
    return expected
      ?JSON.stringify(expected)===JSON.stringify(cookiePageImportGrantFor(tool,origin))
      :cookieSiteRecord(tool,origin)?.write===true;
  }
  function cookiePageImportMode(tool,origin){
    if(tool?.id!=='cookie-editor'||!origin||cookieAdmissionState!==true)return null;
    const policy=cookiePageImportPreference(cookieGrantRow(tool),origin,cookiePageImportGrantFor(tool,origin));
    return policy?(policy.mode??'panel'):null;
  }
  async function cookiePageImportControl(operation,tool,token,epoch,document,extra={}){
    const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',operation,
      toolId:tool.id,toolVersion:tool.version,installEpoch:epoch,toolInstance:token,
      hostInstanceId:new URL(globalThis.location.href).searchParams.get('hostInstanceId'),
      packageHash:await sidebarToolPackageHash(tool),document,...extra});
    if(!response?.ok)throw Object.assign(Error(response?.error?.message||'网页导入设置未确认'),
      {code:response?.error?.code||'E_BROWSER'});
    return response.data;
  }
  async function stopCookiePageImport(execution=cookiePageImportExecution){
    if(!execution||execution.stopping)return;
    execution.stopping=true;render();
    try{
      await cookiePageImportControl('browser.cookies.pageImportStop',execution.tool,execution.token,
        execution.epoch,execution.document);
      if(cookiePageImportExecution===execution)notice('已停止后续写入；已派发的操作仍将核实，不会回滚。');
    }catch{
      if(cookiePageImportExecution===execution)notice('停止回执未确认，请核对实际记录，勿重复导入。',true);
    }
  }
  listen(cookiePageImportStop,'click',event=>{
    if(event?.isTrusted)void stopCookiePageImport();
  });
  listen(cookiePageImportPolicy,'click',event=>{
    if(!event?.isTrusted||cookiePageImportPolicyPending||readOnlyPreview||active?.id!=='cookie-editor')return;
    const tool=active,token=instance,epoch=revocationEpochs[tool.id]??null;
    const origin=websiteOrigin(currentPageTarget?.snapshot?.url);
    const enabled=cookiePageImportMode(tool,origin)!=='background';
    const mode=enabled?'background':null;
    if(!origin||cookieAdmissionState!==true||enableReadError||
       !sidebarToolEnabled(enableRecords,tool.id)||
       enabled&&(busy||pageImportPending||!cookiePageImportGrantFor(tool,origin)))return;
    let document;
    try{({document}=captureCookieImportDocument());}catch(error){notice(error.message,true);return;}
    cookiePageImportPolicyPending=true;render();
    void (async()=>{
      const result=await cookiePageImportControl('browser.cookies.pageImportPolicy',tool,token,epoch,document,
        {origin,enabled,...(enabled?{mode}:{})});
      if(result?.enabled!==enabled)throw Error('网页导入设置回读未确认');
      const latest=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE]||{};
      if(active!==tool||instance!==token)return;
      menuGrants=latest;
      if(cookiePageImportMode(tool,origin)!==mode)throw Error('网页导入设置回读未确认');
    })().catch(error=>notice(error.message,true)).finally(()=>{cookiePageImportPolicyPending=false;render();});
  });
  function renderCookieSettings(show){
    const tool=active,origin=websiteOrigin(currentPageTarget?.snapshot?.url);
    const installationPending=tool?.id==='cookie-editor'&&cookieAdmissionState===null;
    const allSites=cookieUsesAllSites(tool,origin);
    const globalAllowed=allSites&&cookieHasBaseGrant(tool);
    const siteAllowed=cookieHasSiteGrant(tool,origin);
    const managed=cookieHasManageGrant(tool,origin);
    const installationBlocked=tool?.id==='cookie-editor'&&cookieAdmissionState===false&&!managed;
    const firstUse=isCookieTool(tool)&&!managed&&!show&&cookieGrantStatusLoaded;
    const app=(show||firstUse)&&isCookieTool(tool)&&!readOnlyPreview;
    const policyOn=cookiePageImportMode(tool,origin)==='background';
    const policyVisible=show&&tool?.id==='cookie-editor'&&!readOnlyPreview;
    const policyDisabled=!policyVisible||cookiePageImportPolicyPending||!origin||cookieAdmissionState!==true||
      enableReadError||!sidebarToolEnabled(enableRecords,tool?.id);
    patchToolField(view,cookiePageImportRow,{hidden:!policyVisible});
    patchToolField(view,cookiePageImportLabel,{textContent:'网页直接导入'});
    patchToolField(view,cookiePageImportPolicy,{hidden:!policyVisible,type:'button',
      attributes:{'aria-checked':String(policyOn)},
      disabled:policyDisabled||
        (!policyOn&&(busy||pageImportPending||!cookiePageImportGrantFor(tool,origin)))});
    patchToolField(view,cookiePageImportStop,{hidden:!cookiePageImportExecution,
      textContent:cookiePageImportExecution?.stopping?'已请求停止后续写入':'停止后续写入',
      disabled:cookiePageImportExecution?.stopping===true});
    // The original native Chrome grant is prepared even with Settings closed.
    if(isCookieTool(tool))prepareCookieChrome(tool,origin,allSites);
    const needsAuthorization=isCookieTool(tool)&&cookieGrantStatusLoaded&&
      !installationPending&&!enableReadError&&!enableRecordsLoading&&
      sidebarToolEnabled(enableRecords,tool.id)&&!readOnlyPreview&&
      (!managed||cookieChromeState?.granted===false);
    patchToolField(view,cookiePermissions,{hidden:!app,
      className:tool?.id==='cookie-editor'&&!firstUse?
        'sidebar-tool-cookie-permissions od-disclosure od-disclosure--flat':'sidebar-tool-cookie-permissions od-surface',
      data:{mode:firstUse?'first-use':'settings',isCookieEditor:tool?.id==='cookie-editor',
        needsAuthorization,hasOrigin:Boolean(origin),settingsOpen:show,
        identity:isCookieTool(tool)?
          [tool.id,tool.version,revocationEpochs[tool.id]??'',
            tool.id==='cookie-editor'?'':origin??''].join(':'):''}});
    // Update the one trusted button even if its Settings card is not mounted.
    if(!isCookieTool(tool))return;
    const record=allSites?cookieAllSiteRecord(tool):cookieSiteBaseRecord(tool,origin);
    const requested=cookieCaps.filter(([cap])=>tool.capabilities.includes('browser.cookies.'+cap)&&
      (tool.id==='cookie-editor'||cap!=='values'));
    const allowed=allSites?globalAllowed:siteAllowed;
    const useAuthorizationSwitch=tool.id==='cookie-editor'&&show;
    const granted=requested.filter(([cap])=>record?.[cap]===true);
    const partial=Boolean(record?.storeId&&record.grantEpoch&&granted.length&&!allowed);
    const scope=allSites?'所有普通 HTTP/HTTPS 网站':origin?'当前网站 '+origin:'明确选择的网站';
    const description=(tool.id==='cookie-editor'?'允许管理':'允许「'+tool.title+'」管理')+
      scope+' 的 Cookie，包括'+requested.map(([,label])=>label).join('、')+
      (tool.id==='cookie-editor'?'。授权可随时撤销。':'。仅对当前网站生效，可随时在设置中撤销。');
    patchToolField(view,cookieHeading,{textContent:firstUse?
      partial?'补全 Cookie 管理授权':'Cookie 访问授权':
      'Cookie 访问'});
    patchToolField(view,cookieTarget,{hidden:firstUse,textContent:useAuthorizationSwitch?
      allSites?'所有网站的 Cookie':'当前网站的 Cookie':origin?
      '当前网站：'+origin+(allowed?' · 已授权':partial?' · 部分授权':' · 未授权'):
      '请选择普通 HTTP(S) 网页'});
    const chromeMissing=allowed&&cookieChromeState?.granted===false;
    const cookieHelpText=installationBlocked?
      '当前 Cookie Editor 安装状态已变化，请关闭后重新打开工具再授权。':
      allowed&&!installationPending?
      !origin?'请选择普通 HTTP/HTTPS 网站':partial?'授权不完整，请补全 Cookie 管理权限。':
        chromeMissing?'Chrome 网站权限已撤销，请恢复访问。':
          !cookieChromeState?'Chrome 权限状态尚未确认，请检查权限或重新打开设置。':''
      :installationPending?'正在读取当前安装状态，请勿重复授权。':
      (!origin?'请先打开普通 HTTP/HTTPS 网站，再管理 Cookie 授权。':'')+
      (partial?'此前授权不完整。':'')+description+
      (tool.id==='cookie-editor'?
        '全站授权适用于所有普通 HTTP/HTTPS 网站；单站授权仅适用于明确选择的网站。':'')+
      (tool.id!=='cookie-editor'&&tool.capabilities.includes('browser.cookies.values')?
        ' 敏感值读取仍由原有可信设置单独授权。':'');
    patchToolField(view,cookieHelp,{hidden:!cookieHelpText,textContent:cookieHelpText});
    patchToolField(view,cookieFirstUse,{hidden:!origin,
      className:useAuthorizationSwitch?'sidebar-toc-settings-row':'sidebar-tool-cookie-first-use',
      attributes:{'aria-busy':String(cookieGrantPending)}});
    patchToolField(view,cookieSiteToggle,{textContent:cookieGrantPending?'正在处理…':installationBlocked?
      '请重新打开工具':installationPending?
      '正在读取安装状态…':!firstUse?(chromeMissing?'恢复 Chrome 访问':allowed?'撤销授权':
        partial?'补全授权':'授权访问'):chromeMissing?'恢复 Chrome Cookie 网站访问':allowed?
      allSites?'撤销所有网站 Cookie 授权':'撤销本站 Cookie 授权':
      partial?'补全 Cookie 管理授权':allSites?'允许管理所有网站 Cookie':'允许管理本站 Cookie',
      className:useAuthorizationSwitch?'od-tool-management-switch':firstUse?'od-button od-button--primary':'od-button',
      attributes:{'aria-checked':useAuthorizationSwitch?String(allowed&&cookieChromeState?.granted===true):null},
      disabled:busy||cookieGrantPending||installationPending||installationBlocked||!cookieChromeState||
        enableReadError||!sidebarToolEnabled(enableRecords,tool.id)||
        !origin||requested.length===0});
    setToolFieldAttribute(view,cookieSiteToggle,'data-enabled',String(allowed));
    const valueAllowed=cookieSiteRecord(tool,origin)?.values===true;
    patchToolField(view,cookieValuesToggle,{
      hidden:tool.id==='cookie-editor'||!managed||firstUse||
        !tool.capabilities.includes('browser.cookies.values'),
      textContent:valueAllowed?'撤销敏感值读取授权':'单独授权读取敏感值',
      disabled:busy||cookieGrantPending||installationPending||!cookieChromeState||
        enableReadError||!sidebarToolEnabled(enableRecords,tool.id)||!origin});
    setToolFieldAttribute(view,cookieValuesToggle,'aria-pressed',String(valueAllowed));
    const rows=(firstUse||globalAllowed?[]:Object.entries(menuGrants?.[tool.id]?.cookieSites||{}))
      .filter(([site,row])=>site!==origin&&Object.values(row||{}).some(v=>v===true))
      .map(([site])=>({id:site,text:site,label:'撤销网站权限',disabled:busy||cookieGrantPending}));
    view.setRows(cookieOtherSites.key,rows,'',(site,event)=>{
      if(!event?.isTrusted)return;
      return changeCookieSite({site}).catch(error=>notice((error.code||'E_COOKIE')+'：'+error.message,true));
    });
  }
  async function changeCookieSite({site=null,enabled=false,capability='all'}={}){
    if(!active||!isCookieTool(active)||readOnlyPreview||busy)return;
    const tool=active,hostInstanceId=new URL(globalThis.location.href).searchParams.get('hostInstanceId');
    const current=site||websiteOrigin(currentPageTarget?.snapshot?.url);
    if(!current)throw Object.assign(new Error('请选择 HTTP(S) 网站'),{code:'E_SITE_GRANT_REQUIRED'});
    const snapshot=enabled?currentPageTarget?.capture?.():null;
    if(enabled&&(!snapshot||snapshot.origin!==current))
      throw Object.assign(new Error('请切换到目标网站的活动 Chrome 标签页'),{code:'E_DOCUMENT_CHANGED'});
    const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
      operation:'browser.cookies.userGrant',hostInstanceId,toolId:tool.id,toolVersion:tool.version,
      installEpoch:revocationEpochs[tool.id]??null,packageHash:await sidebarToolPackageHash(tool),
      cookieCapability:capability,enabled,origin:current,
      ...(snapshot?{document:{
        tabId:snapshot.tabId,windowId:snapshot.windowId,documentId:snapshot.documentId,
        url:snapshot.url,origin:snapshot.origin}}:{})});
    if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'Cookie 授权未确认'),
      {code:response?.error?.code||'E_BROWSER'});
    const latest=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE]||{};
    const row=latest[tool.id],record=row?.cookieSites?.[current];
    const hash=await sidebarToolPackageHash(tool),required=cookieRequiredCapabilities(tool);
    const verified=capability==='all'
      ?enabled?cookieRecordComplete(tool,record):
        ['read','values','write','observe','clear'].every(cap=>record?.[cap]!==true)
      :record?.[capability]===enabled;
    if(row?.version!==tool.version||row?.packageHash!==hash||
      row?.installEpoch!==(revocationEpochs[tool.id]??null)||!record?.grantEpoch||
      !verified||(enabled&&!record?.partitionKey?.topLevelSite))
      throw Object.assign(new Error('Cookie 网站授权未通过持久化回读核对'),{code:'E_GRANT_READBACK'});
    menuGrants=latest;
    render();
    notice(enabled?'':capability==='all'?'已撤销 '+current+' 的 Cookie 网站权限':
      '已撤销 '+current+' 的 '+capability+' 能力');
  }
  async function changeCookieAllSites(tool,enabled){
    const hostInstanceId=new URL(globalThis.location.href).searchParams.get('hostInstanceId');
    const snapshot=enabled?currentPageTarget?.capture?.():null;
    const installEpoch=revocationEpochs[tool.id]??null;
    const packageHash=await sidebarToolPackageHash(tool);
    const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
      operation:'browser.cookies.userGrant',hostInstanceId,toolId:tool.id,toolVersion:tool.version,
      installEpoch,packageHash,scope:'all-http-sites',cookieCapability:'all',enabled,
      ...(snapshot?{document:{tabId:snapshot.tabId,windowId:snapshot.windowId,
        documentId:snapshot.documentId,url:snapshot.url,origin:snapshot.origin}}:{})});
    if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'Cookie 授权未确认'),
      {code:response?.error?.code||'E_BROWSER'});
    const latest=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE]||{};
    const saved=latest[tool.id],grant=saved?.cookieAllSites;
    const required=cookieRequiredCapabilities(tool);
    const verified=enabled?cookieRecordComplete(tool,grant,true):
      required.every(cap=>grant?.[cap]!==true)&&grant?.valueConsent!==true;
    if(saved?.version!==tool.version||saved?.packageHash!==packageHash||
       saved?.installEpoch!==installEpoch||!grant?.grantEpoch||!verified)
      throw Object.assign(new Error('Cookie 授权回读未确认；请核对后重试'),{code:'E_GRANT_READBACK'});
    menuGrants=latest;
  }
  listen(cookieSiteToggle,'click',event=>{
    if(!event?.isTrusted||cookieGrantPending||busy||readOnlyPreview||
      active?.id==='cookie-editor'&&cookieAdmissionState===null||!cookieChromeState)return;
    const origin=websiteOrigin(currentPageTarget?.snapshot?.url),tool=active,token=instance;
    if(!tool||!origin)return;
    const allSites=cookieUsesAllSites(tool,origin);
    const wasUsable=cookieHasManageGrant(tool,origin);
    const scopeGranted=allSites?cookieHasBaseGrant(tool):cookieHasSiteGrant(tool,origin);
    const restoreChrome=scopeGranted&&cookieChromeState.granted===false;
    const revoke=!restoreChrome&&(allSites?cookieHasBaseGrant(tool):
      cookieHasSiteGrant(tool,origin));
    if(tool.id==='cookie-editor'&&cookieAdmissionState!==true&&!revoke&&!restoreChrome)return;
    // A stale grant-only header/modal render may never act as a revoke.
    if(revoke&&event.target?.closest?.('button[data-cookie-grant-only="true"]'))return;
    // The shared Chrome gate consumes this genuine click synchronously,
    // before any await. Only missing native permissions trigger a Chrome prompt.
    const nativeRequest=revoke?Promise.resolve(true):requestCookieChrome(event,origin,allSites);
    cookieGrantPending=true;render();
    void (async()=>{
      if(await nativeRequest!==true)
        throw Object.assign(new Error('Chrome Cookie 权限未批准'),{code:'E_CHROME_PERMISSION_REQUIRED'});
      if(active!==tool||instance!==token||websiteOrigin(currentPageTarget?.snapshot?.url)!==origin)
        throw Object.assign(new Error('授权期间网站或安装实例已改变'),{code:'E_DOCUMENT_CHANGED'});
      if(!restoreChrome){
        if(allSites)await changeCookieAllSites(tool,!revoke);
        else if(revoke)await changeCookieSite();
        else for(const capability of cookieRequiredCapabilities(tool)){
          if(active!==tool||instance!==token||websiteOrigin(currentPageTarget?.snapshot?.url)!==origin)
            throw Object.assign(new Error('工具或当前网站已变化，请重新选择网站'),{code:'E_DOCUMENT_CHANGED'});
          if(cookieSiteRecord(tool,origin)?.[capability]!==true)
            await changeCookieSite({capability,enabled:true});
        }
      }
      if(active===tool&&instance===token){
        // The pre-consent iframe may already have seen a denied read. Replace
        // that hidden instance once, so the first successful grant opens a fresh
        // Cookie list without another manual reload. Keep an in-use editor.
        const settingsOpen=tocSettingsOpen;
        if(revoke&&tool.id==='cookie-editor'){
          retireUntrustedTool();
          // Erase private state by replacing the authorized iframe.
          mountTool(tool,{settingsOpen});
        }else if(!revoke&&tool.id==='cookie-editor'&&
          ((!frame&&!nativeUI&&!nativePending)||(!wasUsable||restoreChrome)))
          mountTool(tool,{settingsOpen});
        else {tocSettingsOpen=revoke;render();}
        notice(tool.id==='cookie-editor'?'':revoke?'已撤销本站 Cookie 授权':
          '已授权管理本站 Cookie，后续操作复用此次网站授权。');
      }
    })().catch(async error=>{
      // A failed/uncertain Host receipt must be reconciled from storage;
      // never claim the click succeeded or replay native Cookie writes.
      try{menuGrants=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE]||{};}
      catch{/* Keep the prior safe status if local storage is unavailable. */}
      notice((error?.code||'E_COOKIE')+'：'+String(error?.message||error).slice(0,185)+
        '。请检查当前授权状态后重试。',true);
    }).finally(()=>{cookieGrantPending=false;cookieChromeKey='';cookieChromeState=null;render();});
  });
  // Retain the pre-existing independent Values control for unrelated sandbox
  // Cookie tools. Cookie Editor never presents or requires this second click.
  listen(cookieValuesToggle,'click',event=>{
    if(!event?.isTrusted||cookieGrantPending||busy||readOnlyPreview||
      active?.id==='cookie-editor'||!cookieChromeState)return;
    const tool=active,token=instance,origin=websiteOrigin(currentPageTarget?.snapshot?.url);
    if(!tool||!origin||!cookieHasManageGrant(tool,origin))return;
    const enable=cookieSiteRecord(tool,origin)?.values!==true;
    const nativeRequest=enable?requestCookieChrome(event,origin,false):Promise.resolve(true);
    cookieGrantPending=true;render();
    void (async()=>{
      if(await nativeRequest!==true)throw Object.assign(new Error('Chrome Cookie 权限未确认'),
        {code:'E_CHROME_PERMISSION_REQUIRED'});
      if(active!==tool||instance!==token||websiteOrigin(currentPageTarget?.snapshot?.url)!==origin)
        throw Object.assign(new Error('网站或工具已改变'),{code:'E_DOCUMENT_CHANGED'});
      await changeCookieSite({capability:'values',enabled:enable});
      if(active===tool&&instance===token){tocSettingsOpen=true;render();notice('');}
    })().catch(error=>notice('敏感值授权未确认（'+(error?.code||'E_COOKIE')+'）：'+
      String(error?.message||error).slice(0,140),true))
      .finally(()=>{cookieGrantPending=false;cookieChromeKey='';cookieChromeState=null;render();});
  });
  const timePermissions=settingsView?createTimeReviewPermissionControls({localeController,api,ui:trustedSettingsUI?.timeReview,notice,runOperation:runTrustedTimeReviewOperation}):null;
  const focusPermissions=settingsView&&focus?.createPermissionControls
    ?focus.createPermissionControls({api,ui:trustedSettingsUI?.stayFocus,notice,
      pageTarget:currentPageTarget,
      readStatus:()=>{
        const tool=active,revocationEpoch=frameRevocationEpoch;
        if(!tool||tool.id!==FOCUS_ID||readOnlyPreview)
          throw Object.assign(new Error('Stay Focus 工具已关闭'),{code:'E_TOOL_CHANGED'});
        return focus.request({api,tool,operation:'focus.status',payload:{},revocationEpoch,
          assertCurrent:()=>{
            if(disposed||!samePackage(active,tool)||
               revocationEpoch!==(revocationEpochs[tool.id]??null)||readOnlyPreview)
              throw Object.assign(new Error('Stay Focus 安装身份已变化'),{code:'E_TOOL_CHANGED'});
          },requestBrowserClick,openSettings:()=>{}});
      },
      runOperation:(operation,payload,event)=>{
      const tool=active,revocationEpoch=frameRevocationEpoch;
      return focus.runTrustedOperation({api,tool,operation,payload,event,revocationEpoch,assertCurrent:phase=>{
        if(disposed||!tool||!samePackage(active,tool)||
           revocationEpoch!==(revocationEpochs[tool.id]??null)||
           phase==='initial'&&busy||phase!=='after-send'&&readOnlyPreview)
          throw Object.assign(new Error('工具已关闭或不可用'),{code:'E_TOOL_CHANGED'});
      }});
    }}):null;
  const aiPermissions=aiAccess?.createPermissionControls
    ?aiAccess.createPermissionControls({api,ui:trustedSettingsUI?.aiAccess,notice,
      runOperation:(operation,payload,event)=>{
        const tool=active;
        return aiAccess.runTrustedOperation({api,tool,operation,payload,event,
          revocationEpoch:frameRevocationEpoch,assertCurrent:phase=>{
            if(disposed||!tool||!samePackage(active,tool)||
               phase==='initial'&&busy||phase!=='after-send'&&readOnlyPreview)
              throw Object.assign(new Error('工具已关闭或不可用'),{code:'E_TOOL_CHANGED'});
          }});
      }}):null;
  const versionOrder=compareToolVersions;
  const readableCapability=id=>capabilities[id]||id;
  const addedCapabilities=(next,prior)=>next.capabilities.filter(id=>!prior.capabilities.includes(id));
  function setImportScriptsRecovery(kind=null,pageResult={}) {
    patchToolField(view,importScriptsRecovery,{hidden:kind===null,data:{kind,check:null,opening:false,openFailed:false,
      installedWaiting:false,updating:false,retainedRevision:null,
      helpHref:kind===null?null:webFeaturesHelpHref(api.runtime),
      ...pageResult}});
  }
  function resetReview() {
    pending=null;pendingBaseline=null;pendingRelease=null;pendingOperationId=null;pendingPage=null;pendingProduct=null;
    onReviewedToolInstalled=null;
    pendingSourceLabel=null;pendingBaselineEpoch=undefined;pendingBaselineProvenance=undefined;cleanupReview=null;
    setImportScriptsRecovery();
    patchToolField(view, pageInstallStatus, {textContent: ''});patchToolField(view, pageInstallStatus, {hidden: true});
    setToolFieldAttribute(view, pageInstallStatus, 'data-state', null);
    setToolFieldAttribute(view, pageInstallStatus, 'data-installation-id', null);setToolFieldAttribute(view, pageInstallStatus, 'data-manifest-hash', null);
    patchToolField(view, pageInstallReceipt, {hidden: true});patchToolField(view, pageInstallReceipt, {open: false});patchToolField(view, pageInstallReceiptText, {textContent: ''});
    patchToolField(view, preview, {hidden: true});patchToolField(view, updatePanel, {hidden: true});patchToolField(view, installButton, {disabled: true});
    patchToolField(view, permissionDetails, {open: false});patchToolField(view, technicalDetails, {open: false});
    patchToolField(view, permissionSummary, {textContent: '权限详情'});
    patchToolField(view, previewCapabilities, {rows:[]});
    patchToolField(view, previewSource, {textContent: ''});patchToolField(view, updateImpact, {textContent: ''});
    patchToolField(view, updateCapabilities, {textContent: ''});
  }
  function setFileError(message='') {
    patchToolField(view, fileError, {textContent: message});patchToolField(view, fileError, {hidden: !message});
    setToolFieldAttribute(view, fileInput, 'aria-invalid', String(Boolean(message)));
  }
  listen(importScriptsRecovery,'settings',event=>{
    if(!event?.isTrusted||disposed||busy||importPanel.hidden||importScriptsRecovery.hidden||
       importScriptsRecovery.data.opening||importScriptsRecovery.data.check==='checking')return;
    const selection=fileSelection;
    const finish=openFailed=>{
      if(!disposed&&selection===fileSelection&&!importScriptsRecovery.hidden)
        patchToolField(view,importScriptsRecovery,{data:{...importScriptsRecovery.data,opening:false,openFailed}});
    };
    const url=userScriptsSettingsURL(api);
    if(!url||typeof api.tabs?.create!=='function'){finish(true);return;}
    patchToolField(view,importScriptsRecovery,{data:{...importScriptsRecovery.data,opening:true,openFailed:false}});
    try{
      void Promise.resolve(api.tabs.create({url})).then(()=>finish(false),()=>finish(true));
    }catch{finish(true);}
  });
  listen(importScriptsRecovery,'check',async event=>{
    const data=importScriptsRecovery.data;
    if(!event?.isTrusted||disposed||busy||importPanel.hidden||importScriptsRecovery.hidden||
       data.kind!=='page-import'||data.opening||data.check==='checking')return;
    const selection=fileSelection;
    patchToolField(view,importScriptsRecovery,{data:{...data,check:'checking'}});
    let check;
    try{check=await inspectUserScriptsAccess(api)?'available':'unavailable';}
    catch{check='unknown';}
    if(!disposed&&fileSelection===selection&&!importScriptsRecovery.hidden)
      patchToolField(view,importScriptsRecovery,{data:{...importScriptsRecovery.data,check}});
  });
  function clearImport() {
    fileSelection++;resetReview();
    patchToolField(view, fileInput, {value: ''});setFileError();
  }
  function setImportOpen(open,{returnToCaller=false,fixedOfficial=false}={}) {
    if(open&&pendingAction)return false;
    if(open&&view.getSnapshot().market?.review)return;
    const resume=!open&&returnToCaller?pagePackageReviewReturn:null;
    pagePackageReviewReturn=null;
    patchToolField(view, importPanel, {hidden: !open,data:{fixedOfficial:open&&fixedOfficial||undefined}});
    setToolFieldAttribute(view, importTrigger, 'aria-expanded', String(open));
    if(!open)clearImport();
    if(resume)queueMicrotask(()=>{if(!disposed)void resume();});
  }
  // Only a private Symbol lets statically compiled JSX reuse the existing
  // Browser SDK dispatcher; no postMessage or user package can forge it.
  const trustedAIProxySource=Symbol('opendesk.trusted.ai-proxy');
  const trustedBookmarkSource=Symbol('opendesk.trusted.bookmark');
  const trustedPromptSource=Symbol('opendesk.trusted.prompt');
  const trustedKnowledgeSource=Symbol('opendesk.trusted.knowledge');
  const trustedCookiePageImportSource=Symbol('opendesk.trusted.cookie-page-import');
  let knowledgeDataGeneration=0;
  const sameInstance=(source,token)=>!disposed&&active&&instance===token&&
    ((frame&&frame.contentWindow===source)||
     (source===trustedCookiePageImportSource&&active.id==='cookie-editor'&&
      visible&&!readOnlyPreview&&getDisplaySurface()==='sidebar')||
     (source===trustedAIProxySource&&active.id===TRUSTED_AI_PROXY_ID&&
      (nativePending||nativeUI?.kind==='ai-proxy'))||
     (source===trustedBookmarkSource&&active.id===TRUSTED_BOOKMARK_ID&&
      (nativePending||nativeUI?.kind==='bookmark'))||
     (source===trustedPromptSource&&active.id===PROMPT_ID&&
      (nativePending||nativeUI?.kind==='prompt'))||
     (source===trustedKnowledgeSource&&active.id===TRUSTED_KNOWLEDGE_ID&&
      (nativePending||nativeUI?.kind==='knowledge')));
  const toolById=id=>installed.find(row=>row.id===id);
  const hasCurrentNavigation=()=>navigationAllowed&&!readOnlyPreview&&active&&
    !enableReadError&&sidebarToolEnabled(enableRecords,active.id)&&
    frameRevocationEpoch===(revocationEpochs[active.id]??null)&&
    samePackage(active,toolById(active.id));
  const headerScope=()=>JSON.stringify([active?.id,instance,toolNavigation?.page,navigationProjectionRevision]);
  const hasAppSettings=()=>hasCurrentNavigation()&&Boolean(frame?.contentWindow&&toolNavigation?.settingsPage);
  function acceptNavigation(value,revision){
    const next=normalizeToolNavigation(value);
    if(!next)return false;
    if(Object.hasOwn(next,'headerActions')&&(!headerActionsEnabled||
       !Number.isSafeInteger(revision)||revision<=toolNavigationRevision))return false;
    if(Object.hasOwn(next,'settingsPage')&&
       (!Number.isSafeInteger(revision)||revision<=toolNavigationRevision))return false;
    if(pendingAction?.confirmationNavigation||
       toolNavigation?.page!==next.page&&pendingAction?.kind==='navigation')cancelActionReview('invalidated');
    confirmationNavigation=null;
    toolNavigation=next;clipPage=null;
    if(Number.isSafeInteger(revision)&&revision>toolNavigationRevision)toolNavigationRevision=revision;
    navigationProjectionRevision++;
    render();return true;
  }
  // A matching ID or user-supplied hash alone NEVER grants silent writes.
  // Bind to the actual installed package and epoch; consent and one-shot
  // write intents remain separate from official release discovery.
  async function admittedInstalledCookieTool(tool,expectedEpoch,{requireEnabled=true}={}){
    if(tool?.id!=='cookie-editor'||!tool.capabilities?.includes('browser.cookies.write'))
      return false;
    const state=await api.storage.local.get([
      SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
    return admitsInstalledSidebarTool({tool,installed:state[SIDEBAR_TOOL_STORE],
      enableRecords:state[SIDEBAR_TOOL_ENABLE_STORE],epochs:state[TOOL_REVOCATION_EPOCHS_STORE],
      expectedEpoch,id:'cookie-editor',capabilities:['browser.cookies.write'],requireEnabled});
  }
  const cookieImportOwner=(tool,token,epoch)=>JSON.stringify([tool.id,tool.version,token,epoch]);
  const captureCookieImportDocument=(action='导入')=>{
    const captured=currentPageTarget?.capture?.();
    if(!captured||!Number.isSafeInteger(captured.tabId)||captured.tabId<0||
      !Number.isSafeInteger(captured.windowId)||captured.windowId<0||
      typeof captured.documentId!=='string'||!captured.documentId||
      websiteOrigin(captured.url)!==captured.origin)
      throw Object.assign(new Error('原始 Chrome 页面已变化，请重新点击'+action),
        {code:'E_DOCUMENT_CHANGED'});
    const {tabId,windowId,documentId,url,origin}=captured;
    return {captured,document:{tabId,windowId,documentId,url,origin}};
  };
  let cancelPageImportReview=null,invalidatePageImportNavigation=null,pageImportPending=false;
  const isCookiePageImportDocument=(page,route)=>cookiePageImportUI?.isCookiePageImportDocument(page,route)===true;
  // Cookie Editor also reports busy while loading its list after a page change.
  // Its writes share the installed native queue used by webpage imports.
  const pageImportPanelBlocked=()=>Boolean(cookiePageImportPolicyPending||pageImportPending||pendingAction||
    busy||readOnlyPreview||toolDirty||active?.id!=='cookie-editor'&&isDirty());
  function onCookiePageImportPanelStatus(message,sender,respond){
    if(message?.protocol!==COOKIE_PAGE_IMPORT_PANEL_STATUS||disposed||getDisplaySurface()!=='sidebar'||
       message.documentUrl!==globalThis.location.href||sender?.id!==api.runtime.id||sender.tab!==undefined||
       sender.url!==api.runtime.getURL('sw.js'))return false;
    api.windows.getCurrent().then(
      window=>respond({ok:!disposed,windowId:window?.id,blocked:pageImportPanelBlocked()}),
      ()=>respond({ok:false})
    );
    return true;
  }
  async function openCookiePageImport(locator){
    const route={...locator,url:null};
    if(disposed||getDisplaySurface()!=='sidebar'||route?.entry!==COOKIE_PAGE_IMPORT_ENTRY||
       route.toolId!=='cookie-editor'||!validPanelToolIntent(route,{windowId:currentPageTarget?.windowId}))return false;
    const sameCookieTool=active?.id===route.toolId&&!tocSettingsOpen;
    const rejectBusy=()=>{
      notice('请先完成侧栏中的操作或保存草稿，再从网页发起导入。',true);return false;
    };
    if(cookiePageImportPolicyPending||pageImportPending||pendingAction||busy||toolDirty||readOnlyPreview||!sameCookieTool&&isDirty()){
      return rejectBusy();
    }
    let tool=toolById(route.toolId);
    const epoch=revocationEpochs[route.toolId]??null;
    const source=trustedCookiePageImportSource;
    pageImportPending=true;
    let token,plan,reviewGrant,reviewing=false,navigated=false,windowChanged=false,claimed=false,reported=false;
    function reportPageResult(outcome,verified=0,skipped=0){
      if(!claimed||reported)return;
      if(outcome!=='pending')reported=true;
      // Display-only receipt; all writing still follows the original Authority.
      // Worker verifies the claiming panel and original native document again.
      try{Promise.resolve(api.runtime.sendMessage(cookiePageImportResultMessage(
        route.requestId,route.windowId,{outcome,verified,skipped}))).catch(()=>{});}catch{}
    }
    // A newly opened Cookie Editor can be busy loading its read-only list
    // while the trusted review owns input. Preserve any actual editor draft.
    const current=()=>!navigated&&!windowChanged&&sameInstance(source,token)&&!toolDirty&&
      isCookiePageImportDocument(currentPageTarget.snapshot,route);
    invalidatePageImportNavigation=details=>{
      if(details.tabId!==route.tabId||details.frameId!==0||details.url===route.url)return;
      navigated=true;
      void stopCookiePageImport();
      cookiePageImportGate.revoke();
      cancelPageImportReview?.();
    };
    const focusEvent=api.windows?.onFocusChanged;
    function invalidateFocus(windowId){
      if(windowId===route.windowId)return;
      windowChanged=true;
      void stopCookiePageImport();
      cookiePageImportGate.revoke();
      cancelPageImportReview?.();
    }
    focusEvent?.addListener(invalidateFocus);
    function clearReview(){
      focusEvent?.removeListener(invalidateFocus);
      reportPageResult('failed');
      plan=null;pageImportPending=false;cancelPageImportReview=null;invalidatePageImportNavigation=null;
    }
    const sameGrant=origin=>reviewGrant!==null&&canImportCookieWrite(tool,origin,reviewGrant);
    const chromeGranted=origin=>api.permissions.contains(cookieChromeRequest(origin,false));
    const grantRequired=()=>{reportPageResult('failed');notice('请先在 Cookie Editor 中完成 Cookie 写入授权，再从网页重新发起导入。',true);};
    function assertCurrent(){
      if(!current())throw Object.assign(Error('请返回原网页，再次发起导入。'),{code:'E_DOCUMENT_CHANGED'});
    }
    async function assertFocused(){
      if(cookiePageImportExecution?.stopping)throw Object.assign(Error('已停止后续写入'),{code:'E_COOKIE_NOT_SUBMITTED'});
      if((await api.windows.get(route.windowId))?.focused!==true)invalidateFocus(null);
      assertCurrent();
    }
    async function apply(event,claimRef){
      const verifiedGesture=event?.isTrusted===true&&globalThis.navigator?.userActivation?.isActive===true;
      let batchAdmission,receiptTimer;
      const send=async(operation,payload,admission)=>{
        try{
          return await Promise.race([admission.expiry,
            dispatch(operation,payload,tool,source,token,epoch,verifiedGesture,null,null,null,null,null,null,admission)]);
        }finally{admission.stop();}
      };
      try{
        await assertFocused();
        if(!sameGrant(plan.origin)||!await chromeGranted(plan.origin)||!sameGrant(plan.origin)){
          grantRequired();return;
        }
        assertCurrent();
        if(plan.batch.cookies.some(row=>row.expirationDate!==undefined&&row.expirationDate<=Date.now()/1000)){
          reportPageResult('failed');
          notice('网页 Cookie 已过期，请更新 JSON 后重新发起导入。',true);return;
        }
        if(!claimRef){
          const beginAdmission=createCookieImportAdmission(COOKIE_IMPORT_BEGIN_BUDGET_MS);
          beginAdmission.cookiePageImportGrant=reviewGrant;
          await send('cookieEditor.import.begin',{url:plan.origin+'/'},beginAdmission);
        }
        await assertFocused();
        if(!sameGrant(plan.origin)){grantRequired();return;}
        batchAdmission=createCookieImportAdmission(COOKIE_IMPORT_BATCH_BUDGET_MS);
        batchAdmission.assertPageImportCurrent=assertFocused;
        batchAdmission.cookiePageImportGrant=reviewGrant;
        if(claimRef)batchAdmission.cookiePageImportClaim=claimRef;
        const {document}=captureCookieImportDocument();
        cookiePageImportExecution={tool,token,epoch,document,stopping:false};render();
        // Admission stops its own timer after dispatch. Keep a separate
        // deadline for the reply so a lost channel cannot pin the review.
        const receiptTimeout=new Promise((_,reject)=>{
          receiptTimer=setTimeout(()=>reject(Error('导入回执未确认')),COOKIE_IMPORT_BATCH_BUDGET_MS+3000);
        });
        const receipt=await Promise.race([receiptTimeout,send('browser.cookies.setMany',plan.batch,batchAdmission)]);
        const result=cookiePageImportUI.cookiePageImportReceiptResult(receipt,plan.batch.cookies.length);
        const {skipped}=result;
        const summary='已核实写入 '+receipt.verified+' 条，跳过已有 '+skipped+' 条。';
        reportPageResult(result.outcome,result.verified,result.skipped);
        if(result.outcome==='unknown')
          notice(summary+' 有条目结果无法核实，后续写入已停止；请核对实际记录，勿重复导入。',true);
        else if(receipt.stopped)notice(summary+' 后续写入已停止，请核对 Cookie Editor 中的实际记录。',true);
        else if(result.outcome==='failed')notice(summary+' 有条目未完成，请在 Cookie Editor 中核对原因。',true);
        else successNotice(summary);
      }catch(error){
        reportPageResult(batchAdmission?.submitted?'unknown':'failed');
        if(batchAdmission?.submitted)notice('导入回执未确认，请核对 Cookie Editor 中的实际记录。',true);
        else if(error?.code==='E_DOCUMENT_CHANGED')notice('网页或工具已变化，本次未提交写入。',true);
        else notice('本次未提交写入，请检查 Cookie Editor 的授权后重新发起。',true);
      }finally{
        clearTimeout(receiptTimer);cookiePageImportGate.revoke();
        cookiePageImportExecution=null;render();
      }
    }
    try{
      if(!await admittedInstalledCookieTool(tool,epoch)){
        notice('请先在「扩展」中安装并启用 Cookie Editor，再从网页发起导入。',true);return false;
      }
      await currentPageTarget.refresh({quiet:true,preserveRetry:true});
      route.url=currentPageTarget.snapshot.url;
      if(!isCookiePageImportDocument(currentPageTarget.snapshot,route)||
        await cookiePageImportUrlDigest(route.url)!==route.urlDigest||
        !isCookiePageImportDocument(currentPageTarget.snapshot,route)){
        notice('网页已切换，请返回原网页并重新发起导入。',true);return false;
      }
      if(disposed||navigated||windowChanged||!isCookiePageImportDocument(currentPageTarget.snapshot,route))return false;
      if(pendingAction||busy||toolDirty||readOnlyPreview||
         (!(sameCookieTool&&active?.id===route.toolId&&!tocSettingsOpen)&&isDirty()))return rejectBusy();
      token=openTool(route.toolId,{expectedPackage:tool,expectedEpoch:epoch});
      if(!token)return false;
      // The live instance may retain the previously admitted equivalent
      // package object after a storage refresh. Its grants are bound to it.
      tool=active;
      const {captured}=captureCookieImportDocument();
      await prepareCookieAdmission(tool);
      await currentPageTarget.revalidate(captured);
      assertCurrent();
      const result=await api.runtime.sendMessage(cookiePageImportClaimMessage(route.requestId,route.windowId)).catch(()=>null);
      assertCurrent();
      if(result?.ok!==true){notice('网页导入已过期，请重新点击网页上的导入按钮。',true);return false;}
      claimed=true;
      reviewGrant=result.sourceGrant??null;
      if(!reviewGrant||!await chromeGranted(captured.origin)||!sameGrant(captured.origin)){
        grantRequired();return false;
      }
      assertCurrent();
      const rejectBatch=scope=>{
        const hostname=new URL(captured.origin).hostname;
        notice(scope?
          '本次整批未写入。网页导入仅支持当前主机（'+hostname+'）。此批 Cookie 的域名或属性超出网页导入范围。':
          '网页 Cookie JSON 无效，本次整批未写入。请检查格式、条数与过期时间。',true);
        return false;
      };
      if(result.validation!==undefined)return rejectBatch(result.validation==='scope');
      try{plan=cookiePageImportUI.planCookiePageImport(result.text,route.url);}
      catch(error){return rejectBatch(error?.message==='E_COOKIE_PAGE_IMPORT_SCOPE');}
      if(sameCookieTool&&toolSaving){
        await new Promise(resolve=>{
          let idleTimer;
          const stop=view.subscribe(check);
          // Cookie Editor throttles automatic navigation reads to one every 8 s.
          const timer=setTimeout(finish,10000);
          function check(){
            clearTimeout(idleTimer);
            if(!current()||pendingAction){finish();return;}
            // The frame may briefly report idle before starting its metadata read.
            if(!toolSaving)idleTimer=setTimeout(finish,50);
          }
          function finish(){clearTimeout(timer);clearTimeout(idleTimer);stop();resolve();}
        });
        assertCurrent();
        if(toolSaving||pendingAction||busy)return rejectBusy();
        if(!sameGrant(plan.origin)||!await chromeGranted(plan.origin)||!sameGrant(plan.origin)){
          grantRequired();return false;
        }
        assertCurrent();
      }
      await assertFocused();
      if(result.claimRef!==undefined){
        if(typeof result.claimRef!=='string'||!result.claimRef){
          notice('网页导入凭据无效，请重新从网页发起。',true);return false;
        }
        await apply(null,result.claimRef);
        return true;
      }
      const count=plan.batch.cookies.length;
      const reviewController=new AbortController();
      cancelPageImportReview=(permissionRemoved=false)=>{
        if(permissionRemoved||!current()||!sameGrant(captured.origin)){
          reviewController.abort();
          if(permissionRemoved||!sameGrant(captured.origin))grantRequired();
          else notice('网页或工具已变化，请返回原网页并重新发起导入。',true);
        }
      };
      const review=requestBrowserClick({toolId:tool.id,title:'导入本页 Cookie',button:'确认导入',
        message:plan.origin+' 提供了 '+count+' 条 Cookie。写入范围为此主机，Cookie 可跨端口共享。已存在的记录将在写入前检查并跳过。',
        signal:reviewController.signal,run:event=>{cancelPageImportReview=null;return apply(event);}});
      reportPageResult('pending');
      reviewing=true;
      void review.catch(error=>{
        reportPageResult(error?.code==='E_CANCELLED'?'cancelled':'failed');
        if(error?.code!=='E_CANCELLED')notice('侧栏还有待处理的确认，请完成后再从网页发起导入。',true);
      }).finally(clearReview);
      return true;
    }catch(error){
      if(!disposed&&error?.code!=='E_CANCELLED')notice(error?.code==='E_DOCUMENT_CHANGED'?
        '网页或工具已变化，请返回原网页并重新发起导入。':'无法打开网页 Cookie 导入，请再试一次。',true);
      return false;
    }finally{if(!reviewing)clearReview();}
  }
  // In-page decisions replace synchronous browser dialogs. Every destructive
  // confirmation is bound to a reviewed action and rechecks identity on commit.
  let editRevision=0,confirmationSequence=0,trustedNavigationDispatch=false;
  let confirmationNavigation=null;
  const cancelledConfirmations=new Set();
  let confirmationCancellationOverflow=false;
  function cancelActionReview(reason='user'){
    const old=pendingAction;pendingAction=null;patchToolField(view, actionReview, {hidden: true});
    clearTimeout(old?.timer);
    old?.cancel?.(reason);
  }
  function requestActionReview({message,button='继续',run,toolId=null,cancel=null,
    title='确认操作',cancelLabel='取消',tone='neutral',kind='review',requestId=null,hidden=false,inline=false,source}){
    if(disposed||busy)return false;
    if(pendingAction||pendingUninstallId||importPanel.hidden===false||view.getSnapshot().market?.review)return false;
    const choice={run,toolId,cancel,kind,requestId,id:++confirmationSequence};
    pendingAction=choice;
    choice.timer=setTimeout(()=>{if(pendingAction===choice)cancelActionReview('expired');},TOOL_UI_CONFIRM_TIMEOUT_MS);
    choice.timer.unref?.();
    patchToolField(view, actionSummary, {textContent: message});
    patchToolField(view, actionContinue, {textContent: button});
    patchToolField(view, actionReview, {hidden,data:{title,cancelLabel,tone,inline,id:choice.id,
      source:source??(toolId?(active?.title||toolId):'OpenDesk')}});
    return choice;
  }
  async function applyActionReview(event){
    const choice=pendingAction;
    if(!choice||busy||disposed)return;
    pendingAction=null;patchToolField(view, actionReview, {hidden: true});
    clearTimeout(choice.timer);
    await choice.run(event); // Do not defer actual Chrome user activation.
  }
  function requestBrowserClick({message,button,toolId,run,signal=null,title='确认操作',inline=false}){
    if(disposed||busy)return Promise.reject(Object.assign(new Error('Tool UI unavailable'),{code:'E_HOST_CLOSED'}));
    if(pendingAction)return Promise.reject(Object.assign(new Error('Another decision is pending'),{code:'E_UI_CONFIRM_BUSY'}));
    return new Promise((resolve,reject)=>{
      let settled=false,timer=null;
      const settle=(ok,value)=>{
        if(settled)return;settled=true;clearTimeout(timer);
        signal?.removeEventListener('abort',abortReview);
        if(ok)resolve(value);else reject(value);
      };
      const abortReview=()=>{if(pendingAction?.cancel===cancel)cancelActionReview();else cancel();};
      const cancel=()=>settle(false,Object.assign(new Error('Browser action cancelled'),{code:'E_CANCELLED'}));
      signal?.addEventListener('abort',abortReview,{once:true});
      if(signal?.aborted){abortReview();return;}
      const requested=requestActionReview({message,button,toolId,title,inline,cancel,run:event=>{
        if(!event?.isTrusted){cancel();return;}
        // Expiration only applies while approval has not been clicked. Once
        // submitted, a slow Chrome write must resolve from its real receipt.
        if(toolId===ADBLOCK_ID)clearTimeout(timer);
        try{Promise.resolve(run(event)).then(v=>settle(true,v),e=>settle(false,e));}
        catch(e){settle(false,e);}
      }});
      if(!requested){settle(false,Object.assign(new Error('Another decision is pending'),{code:'E_UI_CONFIRM_BUSY'}));return;}
      timer=setTimeout(()=>{
        if(pendingAction?.cancel!==cancel)return;
        if(toolId===ADBLOCK_ID){
          clearTimeout(pendingAction.timer);pendingAction=null;patchToolField(view, actionReview, {hidden: true});
          settle(false,Object.assign(new Error('可信确认等待超时，操作尚未提交'),{
            code:'E_ADBLOCK_CONFIRM_TIMEOUT'}));
        }else cancelActionReview();
      },90000);
    });
  }
  function changedEditState(){
    editRevision++;
    if(pendingAction?.kind==='navigation'||pendingAction?.confirmationNavigation)cancelActionReview('invalidated');
  }
  function requestToolConfirmation(tool,token,epoch,options,{signal,requestId=null,navigation=null,displayName}={}){
    const checked=normalizeToolUiConfirmOptions(options);
    if(!checked)return Promise.reject(Object.assign(new Error('确认内容无效'),{code:'E_UI_CONFIRM_INPUT'}));
    if(signal?.aborted||requestId&&cancelledConfirmations.has(requestId))
      return Promise.resolve({action:'cancel',reason:'aborted'});
    if(requestId&&confirmationCancellationOverflow)
      return Promise.reject(Object.assign(new Error('当前实例的确认取消容量已耗尽'),{code:'E_UI_CONFIRM_OVERLOADED'}));
    if(disposed||readOnlyPreview)return Promise.reject(Object.assign(new Error('确认界面不可用'),{code:'E_UI_CONFIRM_UNAVAILABLE'}));
    const current=()=>!disposed&&instance===token&&active===tool&&frameRevocationEpoch===epoch&&
      visible&&!toolParked&&samePackage(tool,toolById(tool.id))&&
      (!navigation||navigation.snapshot===toolNavigation&&navigation.projectionRevision===navigationProjectionRevision&&
        navigation.revision===toolNavigationRevision&&navigation.editRevision===editRevision&&!toolSaving);
    if(!current())return Promise.resolve({action:'cancel',reason:'invalidated'});
    return new Promise((resolve,reject)=>{
      let settled=false;
      const finish=(result,error)=>{
        if(settled)return;settled=true;
        signal?.removeEventListener('abort',abort);
        if(error)reject(error);else resolve(result);
      };
      const abort=()=>{if(pendingAction===choice)cancelActionReview('aborted');};
      const cancelLabel=checked.cancelLabel||({'zh-CN':'取消','zh-TW':'取消',en:'Cancel',ja:'キャンセル'}[toolLocaleContext(tool).locale]||'取消');
      const source='应用请求 · '+(displayName??tool.title+' ('+tool.id+')');
      const choice=requestActionReview({...checked,cancelLabel,message:checked.message,button:checked.confirmLabel,
        toolId:tool.id,requestId,kind:'confirmation',hidden:true,source,
        run:()=>finish(current()?{action:'confirm'}:{action:'cancel',reason:'invalidated'}),
        cancel:reason=>finish({action:'cancel',reason})});
      if(!choice){finish(null,Object.assign(new Error('已有待决确认或审阅'),{code:'E_UI_CONFIRM_BUSY'}));return;}
      choice.confirmationNavigation=navigation;
      signal?.addEventListener('abort',abort,{once:true});
      if(signal?.aborted){abort();return;}
      void (async()=>{
        await assertInstalledTool(tool,epoch,'确认期间安装身份已变化');
        await assertSidebarToolEnabled(api,tool.id);
        if(settled||pendingAction!==choice)return;
        if(!current()){cancelActionReview('invalidated');return;}
        patchToolField(view,actionReview,{hidden:false});
      })().catch(error=>{
        if(pendingAction===choice){pendingAction=null;clearTimeout(choice.timer);patchToolField(view,actionReview,{hidden:true});}
        finish(null,error);
      });
    });
  }
  // chrome.storage may reorder object properties; compare the validated schema values.
  const samePackage=sameSidebarToolPackage;
  // Keep an open first review for identical bytes. Confirmation still needs
  // the installer's locked, read-only proof that a concurrent preinstall won.
  const canCheckConcurrentPreinstall=(current)=>!pendingRelease&&!pendingProduct&&!pendingBaseline&&
    pendingBaselineEpoch===null&&Boolean(pending?.pageModule)&&samePackage(current,pending);
  function canCommitReview({withinProduct=false}={}){
    if(!pending||(busy&&!withinProduct)||disposed)return false;
    const previous=toolById(pending.id);
    if(!withinProduct&&canCheckConcurrentPreinstall(previous))return true;
    if(Boolean(previous)!==Boolean(pendingBaseline)||
      (previous&&!samePackage(previous,pendingBaseline)))return false;
    if(previous&&samePackage(previous,pending))return Boolean(pending.pageModule);
    return !pendingRelease||!previous||versionOrder(pending.version,previous.version)>0;
  }
  const locked=(name,work)=>{
    if(!lockManager?.request)throw new Error('当前浏览器无法安全协调工具存储');
    return lockManager.request('opendesk.sidebar-tools:'+name,work);
  };
  const assertSession=(source,token)=>{
    if(!sameInstance(source,token))throw new Error('工具界面已经切换');
  };
  // Only a genuine click on the trusted extension host can start background
  // tracking or authorize destructive clearing. Sandbox requests cannot forge it.
  async function runTrustedTimeReviewOperation(operation,payload,event){
    if(!TIME_REVIEW_OPERATIONS.includes(operation))
      throw Object.assign(new Error('未知时间回顾操作'),{code:'E_TIME_OPERATION'});
    if(['time.start','time.clear','time.minuteConsent','time.siteGrant'].includes(operation)&&event?.isTrusted!==true)
      throw Object.assign(new Error('请在工具详情中主动点击操作'),{code:'E_TIME_TRUSTED_CLICK'});
    if(operation==='time.clear'&&payload?.confirm!==true)
      throw Object.assign(new Error('请明确选择清空本机时间记录'),{code:'E_TIME_CONFIRM'});
    if(operation==='time.minuteConsent'&&(typeof payload?.enabled!=='boolean'||Object.keys(payload).join(',')!=='enabled'))
      throw Object.assign(new Error('请明确选择是否开启分钟明细'),{code:'E_TIME_CONSENT'});
    const tool=active;
    if(disposed||busy||readOnlyPreview||tool?.id!==TIME_REVIEW_ID||
       !tool.capabilities.includes(TIME_REVIEW_CAPABILITY))
      throw new Error('时间回顾工具已关闭或不可用');
    await assertSidebarToolEnabled(api,tool.id);
    const [owned,epochs]=await Promise.all([
      api.storage.local.get(SIDEBAR_TOOL_STORE),
      api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE)
    ]);
    if(!requireCompleteInstalledSidebarTools(owned[SIDEBAR_TOOL_STORE]).some(row=>samePackage(row,tool)))
      throw Object.assign(new Error('工具安装内容已变化，请重新打开'),{code:'E_TOOL_CHANGED'});
    const epoch=epochs[TOOL_REVOCATION_EPOCHS_STORE]?.[tool.id]??null;
    if(epoch!==frameRevocationEpoch)
      throw Object.assign(new Error('时间回顾安装代际已变化'),{code:'E_TOOL_CHANGED'});
    const packageHash=await timeReviewPackageHash(tool);
    if(disposed||!active||!samePackage(active,tool)||readOnlyPreview)
      throw Object.assign(new Error('时间回顾详情已变化'),{code:'E_TOOL_CHANGED'});
    const response=await api.runtime.sendMessage({
      protocol:TIME_REVIEW_PROTOCOL,toolId:tool.id,operation,
      payload:operation==='time.clear'?{confirm:true}:operation==='time.minuteConsent'?{enabled:payload.enabled}:payload??{},
      packageHash,installEpoch:epoch
    });
    if(!response?.ok)throw Object.assign(
      new Error(response?.error?.message||'时间回顾操作未确认，请核对当前状态'),
      {code:response?.error?.code||'E_TIME_REVIEW'});
    // The background may have committed already: never offer automatic retry
    // when the host navigates away during the response.
    if(disposed||!active||!samePackage(active,tool))
      throw Object.assign(new Error('宿主已切换，请核对时间记录，不要重复提交'),{code:'E_OUTCOME_UNKNOWN'});
    // Only the enrollment card closes; the active UI (native or sandbox)
    // stays mounted and re-reads verified Host state, never a forwarded token.
    if(operation==='time.start'&&tocSettingsOpen){tocSettingsOpen=false;render();}
    const changed=!['time.status','time.day','time.export'].includes(operation);
    if(changed&&nativeUI&&active?.id===TIME_REVIEW_ID)
      frameRoot.querySelector('main.review')?.dispatchEvent(new Event('opendesk-tool-state-changed'));
    if(changed&&frame?.contentWindow&&active?.id===TIME_REVIEW_ID)
      frame.contentWindow.postMessage({
        protocol:SIDEBAR_TOOL_PROTOCOL,kind:'state-changed',instance,toolId:tool.id
      },'*');
    return response.data;
  }
  // Only the active, officially admitted iframe has a keyboard session.
  // Page key listeners never receive direct media/Chrome mutation authority.
  let videoShortcutSession=null,videoShortcutBusy=false,videoShortcutEpoch=0,videoShortcutPreferenceOff=false;
  let videoSVIPWatchSession=null,videoSVIPPageRevision=0,videoSVIPStopEpoch=0;
  let videoSVIPOpening=null;
  let videoSVIPReceipt=null;
  let mediaPageRevision=0;
  const videoDownloader=createVideoDownloaderHost({api,currentPageTarget,fetcher});
  function assertMediaDocument({target,revision}){
    const current=currentPageTarget?.snapshot;
    if(revision!==mediaPageRevision||current?.status!=='available'||
       !['tabId','windowId','frameId','documentId','url','origin'].every(key=>current[key]===target[key]))
      throw mediaDocumentChanged();
  }
  function stopVideoSVIPWatch(stopping=false){
    ++videoSVIPPageRevision;
    if(videoSVIPOpening&&!videoSVIPOpening.committed)
      videoSVIPOpening.abort.abort(Object.assign(new Error(stopping?'已取消原站打开':'视频页面或打开请求已变化，请重新识别'),
        {code:stopping?'E_VIDEO_OPEN_CANCELLED':'E_DOCUMENT_STALE'}));
    const previous=videoSVIPWatchSession;videoSVIPWatchSession=null;
    previous?.complete(false);
    try{previous?.port?.disconnect();}catch{}
  }
  // Active sessions live through final delivery; bounded replay records never
  // consume admission slots or retain a document/cleanup promise.
  const clipRegionSessions=new Map(),clipRegionReplay=new Map(),clipRegionResults=new WeakMap();
  let clipRegionGeneration=0,clipRegionContinuation=null;
  const clipRegionError=()=>new Error('区域点选会话已取消或失效');
  function rememberClipRegion(id,source,token){
    clipRegionReplay.delete(id);
    clipRegionReplay.set(id,{source,token});
    if(clipRegionReplay.size>128)clipRegionReplay.delete(clipRegionReplay.keys().next().value);
  }
  function retireClipRegion(session){
    // Late settlement of an old request cannot retire a replacement session.
    if(clipRegionSessions.get(session.id)!==session)return;
    clipRegionSessions.delete(session.id);
    rememberClipRegion(session.id,session.source,session.token);
  }
  function cancelClipRegion(session){
    session.cancelled=true;
    retireClipRegion(session);
    if(!session.sent||session.finished)return Promise.resolve({cancelled:false});
    if(!session.cleanup){
      const {target,tool,epoch,wireId}=session;
      try{
        session.cleanup=Promise.resolve(api.tabs.sendMessage(target.tabId,{
          protocol:CLIP_PROTOCOL,operation:'clip.region.cancel',toolId:tool.id,
          expectedUrl:target.url,installEpoch:epoch,pickId:wireId
        },{frameId:0,documentId:target.documentId}))
          .then(reply=>({cancelled:reply?.ok===true&&reply.data?.cancelled===true}),()=>({cancelled:false}));
      }catch{session.cleanup=Promise.resolve({cancelled:false});}
    }
    return session.cleanup;
  }
  function clearClipRegions(){
    clipRegionGeneration++;
    clipRegionContinuation=null;
    for(const session of clipRegionSessions.values())void cancelClipRegion(session);
    clipRegionSessions.clear();clipRegionReplay.clear();
  }
  function prepareClipRegion(operation,payload,tool,source,token,epoch){
    const id=payload?.pickId;
    if(tool.id!=='web-markdown-clipper'||typeof id!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(id))
      throw new Error('区域点选会话无效');
    let session=clipRegionSessions.get(id);
    const previousOwner=session||clipRegionReplay.get(id);
    if(previousOwner&&(previousOwner.source!==source||previousOwner.token!==token))throw clipRegionError();
    if(operation==='clip.region.cancel'){
      if(clipRegionContinuation?.id===id)clipRegionContinuation=null;
      if(session)return {cancelResult:cancelClipRegion(session)};
      // No target is captured for an unknown cancellation. Remember it so a
      // start delayed by authorization cannot create a picker afterwards.
      rememberClipRegion(id,source,token);
      return {cancelResult:Promise.resolve({cancelled:false})};
    }
    if(session||clipRegionReplay.has(id))throw clipRegionError();
    if(!currentPageTarget?.capture||!currentPageTarget?.revalidate||!api.tabs?.sendMessage)
      throw new Error('网页剪藏不可用');
    const previousPickId=payload?.previousPickId,previous=clipRegionContinuation;
    if(previousPickId!==undefined&&(!previous||previous.id!==previousPickId||previous.source!==source||
        previous.token!==token||previous.tool!==tool||previous.epoch!==epoch))throw clipRegionError();
    clipRegionContinuation=null;
    for(const previous of clipRegionSessions.values())void cancelClipRegion(previous);
    const continuation=previousPickId!==undefined?previous:null;
    session={id,source,token,tool,epoch,target:continuation?.target??{...currentPageTarget.capture()},
      wireId:crypto.randomUUID(),previousWireId:continuation?.wireId,cancelled:false,sent:false,finished:false};
    clipRegionSessions.set(id,session);
    return session;
  }
  async function requestClipRegion(operation,payload,tool,source,token,epoch,session){
    // The receiver registers this exact object before queuing or authorization.
    // Never reconstruct it from a replay ID after an asynchronous wait.
    if(!session)throw clipRegionError();
    if(operation==='clip.region.cancel')return session.cancelResult;
    const id=payload.pickId;
    if(session.id!==id||session.tool!==tool||session.source!==source||session.token!==token||session.epoch!==epoch)
      throw clipRegionError();
    const assertCurrent=()=>{
      assertSession(source,token);
      if(session.cancelled||clipRegionSessions.get(id)!==session)throw clipRegionError();
    };
    const authorize=async()=>{
      assertCurrent();
      await assertSidebarToolEnabled(api,tool.id);
      await assertInstalledTool(tool,epoch,'剪藏期间安装身份已变化');
      const grants=(await api.storage.local.get(CLIP_SITE_STORE))[CLIP_SITE_STORE];
      if(!session.target.origin||!installedSiteAllowed(grants,tool.id,session.target.url))
        throw new Error('网站剪藏授权已撤销');
      await currentPageTarget.revalidate(session.target);
      assertCurrent();
    };
    try{
      await ensureClipPageConnection({api,target:session.target,toolId:tool.id,installEpoch:epoch,
        authorize:()=>locked('tool:'+tool.id,authorize)});
      assertCurrent();
      session.sent=true;
      // Deliberately outside the storage/lifecycle lock: cancel must reach the
      // original document while the Page waits for the user's selection.
      const response=await api.tabs.sendMessage(session.target.tabId,{
        protocol:CLIP_PROTOCOL,operation,toolId:tool.id,expectedUrl:session.target.url,
        installEpoch:epoch,pickId:session.wireId,
        ...(session.previousWireId?{previousPickId:session.previousWireId}:{})
      },{frameId:0,documentId:session.target.documentId});
      assertCurrent();
      await locked('tool:'+tool.id,authorize);
      assertCurrent();
      if(!response?.ok)throw new Error(String(response?.error||'剪藏失败').slice(0,200));
      const data=response.data,encoder=new TextEncoder();
      // Bound each public field, not its JSON serialization: escaping can
      // expand a valid Markdown byte sixfold (e.g. control characters).
      const fields={source:8192,title:2000,site:1000,capturedAt:64,mode:32};
      if(!data||typeof data!=='object'||Array.isArray(data)||
         Object.keys(data).some(key=>!['markdown','loadedOnly','streaming','append',...Object.keys(fields)].includes(key))||
         typeof data.markdown!=='string'||encoder.encode(data.markdown).length>160000||
         typeof data.source!=='string'||
         Object.entries(fields).some(([key,max])=>data[key]!==undefined&&
           (typeof data[key]!=='string'||encoder.encode(data[key]).length>max))||
         ['loadedOnly','streaming','append'].some(key=>data[key]!==undefined&&typeof data[key]!=='boolean')||
         (data.mode!==undefined&&data.mode!=='clip.region'))
        throw new Error('剪藏响应过大或格式无效');
      session.finished=true;
      clipRegionResults.set(data,{id,session});
      return data;
    }finally{
      // A failed/unknown start is cleaned once, never replayed as a new pick.
      if(!session.finished)void cancelClipRegion(session);
      session.finished=true;
    }
  }
  let sidebarAI=null;
  let localTaskBridge=null;
  let reviewPort=null;
  function destroyFrame() {
    reviewPort?.disconnect();reviewPort=null;
    appPageHelpTurn++;
    showAppPageHelp(false);
    clearClipRegions();
    clearToolNoticeHandles(true);
    cancelActionReview('invalidated');
    confirmationNavigation=null;cancelledConfirmations.clear();confirmationCancellationOverflow=false;editRevision++;
    setConversationState({visible:false,open:false});
    videoShortcutSession=null;stopVideoSVIPWatch();videoDownloader.invalidate();
    sidebarAI?.dispose();sidebarAI=null;
    localTaskBridge=null;
    if(taskDelegationHost){void taskDelegationHost.dispose();taskDelegationHost=null;}
    developmentStorage?.revoke();developmentStorage=null;
    if(promptHost){const previous=promptHost;promptHost=null;previous.dispose();}
    // Also retire a failed Prompt admission's installation-scoped Provider.
    trustedPromptPilot?.releaseConversation?.();
    if(frameExportPort){frameExportPort.onmessage=null;frameExportPort.close();frameExportPort=null;}
    toolDirty=false;toolSaving=false;toolParked=false;frameDraft='';clipPage=null;
    toolNavigation=null;navigationAllowed=false;toolNavigationRevision=0;
    navigationProjectionRevision++;trustedNavigationHandler=null;
    bookmarkNavigation=null;bookmarkNavigationBack=null;
    bookmarkFallbackNotice='';
    nativePending=false;
    if(nativeUI){const old=nativeUI;nativeUI=null;try{old.dispose();}catch{}}
    if(frame){frameLayoutObserver?.unobserve?.(frame);frame.onload=null;frame.remove();frame=null;}
    instance=null;requestCount=0;requestWindow=Date.now();lastHostHeight=null;
    frameRoot.replaceChildren();
    if(frameRoot.dataset){delete frameRoot.dataset.aiProxyTrusted;delete frameRoot.dataset.timeReviewNative;delete frameRoot.dataset.bookmarkTrusted;delete frameRoot.dataset.promptAi;delete frameRoot.dataset.knowledgeAi;delete frameRoot.dataset.sandboxWorkspace;}
  }
  // Preserve text for recovery while retiring every executable old instance.
  function retireUntrustedTool(){
    if(!active||readOnlyPreview)return;
    if(toolDirty||toolSaving||knowledgeDirty||frameDraft)
      recoverableDrafts.set(active.id,frameDraft||'未收到可恢复的表单内容；工具已安全停止。');
    destroyFrame();knowledgeDirty=false;tocSettingsOpen=true;render();
  }
  function requireHostRevocationEpochs(value){
    try{
      const epochs=requireToolRevocationEpochs(value);
      revocationReadError=false;
      return epochs;
    }catch(error){
      revocationReadError=true;retireUntrustedTool();throw error;
    }
  }
  // The only admission for privileged Time Review rendering. Built-in code
  // never consumes the installed package's html/css/js as executable input.
  async function installedAdmissionState(){
    const saved=await api.storage.local.get([
      SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
    return {installed:requireCompleteInstalledSidebarTools(saved[SIDEBAR_TOOL_STORE]),
      enableRecords:saved[SIDEBAR_TOOL_ENABLE_STORE],epochs:saved[TOOL_REVOCATION_EPOCHS_STORE]};
  }
  // Optional full-UI replacement must represent the installed UI itself.
  // This never grants or denies runtime rights: custom/newer/missing bundled
  // UI resources simply keep the package's own sandbox, without Catalog I/O.
  async function bundledPresentationFits(tool,componentVersion){
    if(tool.version!==componentVersion)return false;
    try{
      const url=api.runtime.getURL('official-tools/'+tool.id+'/'+tool.id+'.opendesk-tool.json');
      const response=await fetcher(url,{cache:'no-store',credentials:'omit',redirect:'error'});
      if(!response?.ok||response.url&&response.url!==url)return false;
      return sameSidebarToolPackage(await response.json(),tool);
    }catch{return false;}
  }
  async function admittedNativeTimeReview(tool,expectedEpoch){
    if(nativeTimeReview?.version!==TRUSTED_TIME_REVIEW_VERSION||
       typeof nativeTimeReview.mount!=='function')return false;
    return admitsTrustedTimeReview({tool,expectedEpoch,...await installedAdmissionState()});
  }
  async function requestNativeTimeReview(tool,token,epoch,operation,payload={},event=null){
    const current=()=>!disposed&&instance===token&&active===tool&&!readOnlyPreview&&
      (nativePending||Boolean(nativeUI));
    if(!current())throw Object.assign(new Error('时间回顾界面已经关闭'),{code:'E_TOOL_CHANGED'});
    if(!TIME_REVIEW_OPERATIONS.includes(operation))
      throw Object.assign(new Error('未知时间回顾操作'),{code:'E_TIME_OPERATION'});
    // Reuse the existing trusted setting controls for destructive operations,
    // never accept an IIFE request as a replacement for a confirmation.
    if(['time.siteGrant','time.clear','time.minuteConsent'].includes(operation)){
      tocSettingsOpen=true;render();
      throw Object.assign(new Error('请在上方可信设置区完成授权或清空确认'),{code:'E_TIME_TRUSTED_CLICK'});
    }
    if(!await admittedNativeTimeReview(tool,epoch)||!current()){
      if(current()){destroyFrame();tocSettingsOpen=true;render();notice('安装身份或代际已变化，请重新打开工具。',true);}
      throw Object.assign(new Error('可信 UI 准入已失效'),{code:'E_TOOL_CHANGED'});
    }
    try{return await runTrustedTimeReviewOperation(operation,payload,event);}
    catch(error){
      if(['E_TIME_SITE_GRANT','E_TIME_PERMISSION'].includes(error?.code)&&current()){
        tocSettingsOpen=true;render();
        throw Object.assign(new Error('请在上方先单独批准网站范围及 Chrome 空闲检测权限，再开始记录。'),
          {code:'E_TIME_PERMISSION_SETUP'});
      }
      throw error;
    }
  }
// The normal installed-tool path may mount the single statically compiled
  // React portal only AFTER actual installation and lifecycle admission.
  // Every SDK operation still uses the existing Host dispatcher and approval UI.
  async function admittedNativeAIProxy(tool,expectedEpoch){
    if(trustedAIProxyPilot?.enabled!==true||
       trustedAIProxyPilot.version!==TRUSTED_AI_PROXY_VERSION||
       typeof trustedAIProxyPilot.mount!=='function')return false;
    return admitsTrustedAIProxy({tool,expectedEpoch,...await installedAdmissionState()});
  }
  async function requestTrustedAIProxy(tool,token,epoch,operation,payload={},uiOptions){
    const current=()=>!disposed&&!readOnlyPreview&&active===tool&&instance===token&&
      (nativePending||nativeUI?.kind==='ai-proxy');
    if(!current())throw Object.assign(new Error('AI Proxy 可信界面已关闭'),{code:'E_TOOL_CHANGED'});
    if(!['storage.get','storage.set','currentPage.info','browser.network.request','browser.proxy.managed.getStatus',
      'browser.proxy.managed.requestEnable','browser.proxy.managed.requestDisable'].includes(operation))
      throw Object.assign(new Error('不支持此 AI Proxy 操作'),{code:'E_OPERATION'});
    const proxyAction=proxyActionGate.begin(tool.id,operation);
    if(typeof uiOptions?.routeName==='string')
      proxyAction.routeName=uiOptions.routeName.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,80);
    if(!await admittedNativeAIProxy(tool,epoch)||!current()){
      if(current()){destroyFrame();tocSettingsOpen=true;render();
        notice('AI Proxy 安装身份或授权已变化，界面已关闭。',true);}
      throw Object.assign(new Error('AI Proxy 可信准入已失效'),{code:'E_TOOL_CHANGED'});
    }
    proxyAction.assertCurrent();
    return dispatch(operation,payload,tool,trustedAIProxySource,token,epoch,false,null,null,null,proxyAction);
  }

  async function admittedNativeBookmark(tool,expectedEpoch){
    if(trustedBookmarkPilot?.enabled!==true||
       trustedBookmarkPilot.componentVersion!==TRUSTED_BOOKMARK_COMPONENT_VERSION||
       typeof trustedBookmarkPilot.mount!=='function')return false;
    return admitsTrustedBookmark({tool,expectedEpoch,...await installedAdmissionState()});
  }
  async function requestTrustedBookmark(tool,token,epoch,operation,payload={}){
    const current=()=>!disposed&&!readOnlyPreview&&active===tool&&instance===token&&
      (nativePending||nativeUI?.kind==='bookmark');
    if(!current())throw Object.assign(new Error('书签可信界面已关闭'),{code:'E_TOOL_CHANGED'});
    if(!await admittedNativeBookmark(tool,epoch)||!current()){
      if(current()){destroyFrame();tocSettingsOpen=true;render();
        notice('书签安装身份或授权已变化，界面已关闭。',true);}
      throw Object.assign(new Error('书签可信准入已失效'),{code:'E_TOOL_CHANGED'});
    }
    return dispatch(operation,payload,tool,trustedBookmarkSource,token,epoch);
  }

  // The actual reviewed installation and generation remain mandatory.
  async function admittedNativePrompt(tool,expectedEpoch){
    if(trustedPromptPilot?.enabled!==true||typeof trustedPromptPilot.mount!=='function'||
       typeof trustedPromptPilot.conversation!=='function')return false;
    return admitsTrustedPrompt({tool,expectedEpoch,...await installedAdmissionState()});
  }
  async function admittedOfficialVideoSpeed(tool,expectedEpoch){
    return admitsOfficialVideoSpeed({tool,expectedEpoch,...await installedAdmissionState()});
  }
  async function admittedOfficialVideoSVIP(tool,expectedEpoch){
    return admitsOfficialVideoSVIP({tool,expectedEpoch,...await installedAdmissionState()});
  }
  async function admittedOfficialVideoDownloader(tool,expectedEpoch){
    return admitsOfficialVideoDownloader({tool,expectedEpoch,...await installedAdmissionState()});
  }
  async function admittedNativeKnowledge(tool,expectedEpoch){
    if(trustedKnowledgePilot?.enabled!==true||typeof trustedKnowledgePilot.mount!=='function')return false;
    return admitsTrustedKnowledge({tool,expectedEpoch,...await installedAdmissionState()});
  }
  function trustedBookmarkSDK(tool,token,epoch){
    const request=(operation,payload={})=>requestTrustedBookmark(tool,token,epoch,operation,payload);
    const names=['getTree','get','search','create','update','move','remove',
      'prepareRemoveTree','removeTree'];
    const bookmarks=Object.fromEntries(names.map(name=>[name,args=>
      request('browser.bookmarks.'+name,args)]));
    bookmarks.observe=Object.freeze({
      start:args=>request('browser.bookmarks.observe.start',args),
      read:args=>request('browser.bookmarks.observe.read',args),
      stop:args=>request('browser.bookmarks.observe.stop',args)
    });
    return Object.freeze({
      bookmarks:Object.freeze(bookmarks),
      capabilities:Object.freeze({
        list:()=>request('browser.capabilities.list'),
        getStatus:args=>request('browser.capabilities.getStatus',args)
      }),
      page:Object.freeze({getContext:()=>request('browser.page.getContext')})
    });
  }
  async function loadOfficial(){
    // Catalog data is also consumed by Extension Center installation reviews.
    // Its availability must not depend on the retired discovery DOM.
    try{
      const result=await loadOfficialCatalog({api,fetcher});
      if(disposed)return;
      officialReleases=result.apps;officialLoaded=true;officialError='';invalidateCookieAdmission();
    }catch(error){
      if(disposed)return;
      officialLoaded=false;officialError='官方工具目录读取失败：'+String(error.message||error);
    }
    render();
  }
  async function reviewOfficial(release,{fixedOfficial=false,onInstalled=null}={}){
    if(busy||disposed||view.getSnapshot().market?.review)return;
    setImportOpen(true,{fixedOfficial});clearImport();notice('');
    const selection=++fileSelection;
    try{
      const {tool,release:verified}=await loadOfficialTool(release,{api,fetcher});
      if(disposed||selection!==fileSelection)return;
      await reviewCandidate(tool,'来源：OpenDesk 官方发行'+(verified.origin?' · '+verified.origin:'')+
        ' · 原始文件 SHA-256 '+verified.sha256,verified,selection,{onInstalled});
    }catch(error){
      if(disposed||selection!==fileSelection)return;
      setFileError((error.code||'E_PACKAGE')+'：'+String(error.message||error));
    }
  }
  function siteCapability(tool){
    return tool?.capabilities.includes(CAPTURE_CAPABILITY)?CAPTURE_CAPABILITY:
      tool?.capabilities.includes(CLIP_CAPABILITY)?CLIP_CAPABILITY:
      tool?.capabilities.includes(TOC_CAPABILITY)?TOC_CAPABILITY:null;
  }
  function renderTocSettings(settingsLocale){
    const managed=Boolean(active&&!readOnlyPreview),id=active?.id,promptSettings=managed&&id===PROMPT_ID;
    if(managed&&id==='cookie-editor')prepareCookieAdmission(active);
    setToolFieldAttribute(view, settingsView, 'data-tool', managed?id:'');
    const enableUnknown=enableUnknownFor(id),enablePending=enablePendingIds.has(id);
    const enabled=Boolean(managed&&!enableUnknown&&!enableRecordsLoading&&sidebarToolEnabled(enableRecords,id));
    timePermissions?.render(active,readOnlyPreview,frameRoot?.dataset?.timeReviewNative==='true');
    focusPermissions?.render(active,readOnlyPreview,enabled);
    // Never revive the abandoned native controller for historical installs.
    const legacyAdblock=managed&&id===ADBLOCK_ID&&active?.uiRuntime!=='opendesk.react-ui.v1';
    view.setLegacyAdblockVisible(legacyAdblock&&!tocSettingsOpen);
    // Only legacy ai.access installations use the separately hosted control card.
    // v2 browser.proxy.managed tools own their visible UI via the audited SDK.
    const legacyAiProxyTool=managed&&id===AI_ID&&active?.capabilities?.includes(AI_CAPABILITY);
    aiPermissions?.render(active,readOnlyPreview,enabled,Boolean(legacyAiProxyTool&&enabled&&(frame||nativeUI)));
    const sitePending=siteTogglePending.has(id);
    const isToc=managed&&id===READING_TOC_TOOL_ID&&active.capabilities.includes(TOC_CAPABILITY);
    // Settings live in the trusted Host. Repaint text, never iframe content or permissions.
    const tocLocale=isToc?toolLocaleContext(active).locale:'zh-CN';
    const tocText=key=>readingTocHostText(tocLocale,key);
    const commonText=(key,parameters)=>toolManagementText(settingsLocale,key,parameters);
    const promptText=key=>promptHostText(toolLocaleContext(active).locale,key);
    const localized=managed&&!!active?.localization&&!!toolLocaleService;
    if(tocLanguageRow)patchToolField(view, tocLanguageRow, {hidden: !localized});
    patchToolField(view,view.fields['sidebar-tool-language-manage'],{hidden:!localized,disabled:busy,
      textContent:commonText('languageAction'),title:commonText('languageAction')});
    setToolFieldAttribute(view,view.fields['sidebar-tool-language-manage'],'aria-label',commonText('languageAction'));
    if(tocLanguageSelect){
      let choices=[];
      try{if(localized)choices=toolLocaleService.getAvailableLocales(active);}catch{/* Source remains usable. */}
      patchToolField(view, tocLanguageSelect, {value: localized?toolLocaleService.getToolLocale(id)||'follow':'follow',
        rows:choices.map(id=>({id,label:languageNames[id]||id}))});
      patchToolField(view, tocLanguageSelect, {disabled: busy||!localized});
      setToolFieldAttribute(view, tocLanguageSelect, 'aria-label', commonText('languageLabel'));
    }
    const commonLabels=new Set(['settingsTitle','languageLabel','followLanguage','toggleHeading','extensionSettings',
      'permissionsManagement','appManagement','openTabLabel','retryRead']);
    view.patchLabels(Object.fromEntries(Object.entries(view.labels).map(([key])=>[key,commonLabels.has(key)?commonText(key):tocText(key)])));
    if(promptEnableLabel)patchToolField(view, promptEnableLabel, {textContent:commonText(
      enableUnknown||enableRecordsLoading?'toggleHeading':enabled?'toolEnabled':'toolDisabled')});
    if(promptEnableDescription)patchToolField(view, promptEnableDescription, {hidden:true});
    setToolFieldAttribute(view, settingsView, 'aria-label', commonText('settingsTitle'));
    setToolFieldAttribute(view, settingsView, 'lang', settingsLocale);
    patchToolField(view, settingsButton, {title:commonText('settingsTitle')});
    setToolFieldAttribute(view, settingsButton, 'aria-label', settingsButton.title);
    setToolFieldAttribute(view, settingsButton, 'aria-controls', 'sidebar-tool-settings-view');
    if(openTabButton){
      patchToolField(view, openTabButton, {title: commonText('openTabAction')});
      setToolFieldAttribute(view, openTabButton, 'aria-label', openTabButton.title);
    }
    setToolFieldAttribute(view, view.fields['sidebar-tool-generic-site-binary'], 'aria-label',isToc?tocText('siteGroup'):commonText('siteAuthorization'));
    if(!managed)tocSettingsOpen=false;
    const show=managed&&tocSettingsOpen;
    // Exactly one tool title and one settings icon in the shared toolbar.
    // AdBlock product pages belong solely to the installed React sandbox.
    if(title)patchToolField(view, title, {hidden: false});
    patchToolField(view, settingsButton, {hidden: !managed});
    patchToolField(view, settingsButton, {disabled: busy||sitePending||
      Boolean(hasAppSettings()&&(toolSaving||toolDirty||pendingAction))});
    setToolFieldAttribute(view, settingsButton, 'aria-expanded', String(show));
    if(adblockProductSettings)patchToolField(view,adblockProductSettings,{
      hidden:!(show&&id===ADBLOCK_ID&&active?.uiRuntime==='opendesk.react-ui.v1'),
      disabled:busy||toolSaving||enableReadError||!enabled});
    // Only legacy trusted enrollment cards share space with their live UI.
    // Cookie apps use the same dedicated Settings page as Cookie Editor.
    const trustedInline=show&&(id===TIME_REVIEW_ID||id===FOCUS_ID||legacyAiProxyTool||Boolean(nativeUI?.setSettingsOpen));
    nativeUI?.setSettingsOpen?.(show);
    // Native approval/stop remains visible above a live sandbox, never inside it.
    setToolFieldAttribute(view, display, 'data-trusted-tool-inline', String(trustedInline));
    const appSettings=show&&hasAppSettings();
    setToolFieldAttribute(view, display, 'data-app-settings', String(appSettings));
    // Cookie approval is in the dedicated trusted card above the frame.
    // The generic Settings page duplicates the management UI and must stay hidden.
    patchToolField(view, settingsView, {hidden: !show});
    if(promptNativeRow)patchToolField(view, promptNativeRow, {hidden: !(show&&promptSettings)});
    if(promptWebRow)patchToolField(view, promptWebRow, {hidden: !(show&&promptSettings)});
    setToolFieldAttribute(view,promptWebRow,'data-label',promptText('webButtonsLabel'));
    setToolFieldAttribute(view,promptNativeRow,'data-label',promptText('selectionAddLabel'));
    setToolFieldAttribute(view,promptWebAction,'aria-label',promptText('webButtonsLabel'));
    if(promptWebAction){setToolFieldAttribute(view, promptWebAction, 'aria-checked', String(promptWebButtons===true));
      patchToolField(view, promptWebAction, {disabled: !promptSettings||busy||sitePending||!enabled||promptWebPending||promptWebButtons===null});
      patchToolField(view, promptWebAction, {title: promptText(promptWebButtons===null?'webLoading':'webHint')});}
    if(promptSettings&&promptNativeAction){
      const targetOrigin=supportedOrigin(currentPageTarget?.snapshot?.url);
      // The Browser Host already projects installation-approved default menus,
      // Chrome permission, user site stops and the exact current Origin. A raw
      // grant record cannot describe that effective state (and may be absent).
      const statusReady=Boolean(targetOrigin&&!menuStatusPending&&menuStatus);
      const contextActive=Boolean(statusReady&&menuStatus.siteEnabled===true);
      patchToolField(view, promptNativeAction, {textContent:''});
      setToolFieldAttribute(view, promptNativeAction, 'aria-pressed', String(contextActive));
      setToolFieldAttribute(view, promptNativeAction, 'role', 'switch');
      setToolFieldAttribute(view, promptNativeAction, 'aria-label', promptText('selectionAddLabel'));
      setToolFieldAttribute(view, promptNativeAction, 'aria-checked', String(contextActive));
      setToolFieldAttribute(view, promptNativeAction, 'aria-busy', String(menuStatusPending));
      patchToolField(view, promptNativeAction, {disabled: busy||sitePending||!enabled||!statusReady});
      patchToolField(view, promptNativeAction, {title: !targetOrigin?promptText('openChatGPT'):
        menuStatusPending?promptText('menuLoading'):
          !menuStatus?promptText('menuUnknown'):
            !menuStatus.browserPermission?promptText('menuPermission'):
              promptText('menuHint')});
    }
    // Visibility-only: retain the existing opaque iframe and its installation identity.
    // Unapproved Cookie operations remain gated by the Host, not iframe visibility.
    frameRoot.hidden=(show&&!trustedInline&&!(appSettings&&toolNavigation.page===toolNavigation.settingsPage))||
      !(frame||nativeUI)||legacyAdblock;
    renderCookieSettings(show);
    patchToolField(view,fullBookmarkSettings,{hidden:!(show&&managed&&isFullBookmarkTool(active))});
    const proxyTool=managed&&active.capabilities.includes('browser.proxy.managed');
    const proxyGrant=menuGrants?.[id];
    const proxyCount=proxyGrant&&proxyGrant.version===active?.version&&
      proxyGrant.installEpoch===(revocationEpochs[id]??null)&&Array.isArray(proxyGrant.proxyConfigs)
      ?proxyGrant.proxyConfigs.length:0;
    patchToolField(view,proxyConsentSettings,{hidden:!(show&&proxyTool&&proxyCount>0)});
    patchToolField(view,proxyConsentInfo,{textContent:proxyCount?
      '已记住 '+proxyCount+' 条精确线路。同一线路的应用无需再次确认；新端点或网站范围需重新审阅。':
      '首次应用线路时审阅并记住授权。停止自有代理无需再次确认。'});
    patchToolField(view,proxyConsentRevoke,{disabled:busy||sitePending||!enabled||proxyCount===0,
      textContent:'撤销线路授权并停止代理'});
    const fullGrant=menuGrants?.[id],currentEpoch=revocationEpochs[id]??null;
    const hasFullBookmarkConsent=Boolean(fullGrant?.bookmarkFull===true&&
      fullGrant.version===active?.version&&fullGrant.installEpoch===currentEpoch);
    patchToolField(view,fullBookmarkButton,{textContent:hasFullBookmarkConsent?'撤销授权':'授权访问'});
    patchToolField(view,fullBookmarkButton,{disabled:busy||!enabled||!isFullBookmarkTool(active)});
    setToolFieldAttribute(view,fullBookmarkButton,'aria-pressed',String(hasFullBookmarkConsent));
    patchToolField(view, removeButton, {hidden: readOnlyPreview});if(openTabButton)patchToolField(view, openTabButton, {hidden: readOnlyPreview});
    // Never render an unknown or unread value as an ordinary OFF switch.
    // Normal ON/OFF uses the switch alone; the hint is only for exceptional states.
    if(enableButton){
      patchToolField(view, enableButton, {textContent:'',
        hidden:!managed||enableUnknown||enableRecordsLoading,
        disabled:busy||enablePending||toolSaving||readOnlyPreview,
        title:commonText(enabled?'toolDisable':'toolEnable')});
      setToolFieldAttribute(view, enableButton, 'role', 'switch');
      setToolFieldAttribute(view, enableButton, 'aria-label', commonText('toolEnable'));
      setToolFieldAttribute(view, enableButton, 'aria-checked', String(enabled));
      setToolFieldAttribute(view, enableButton, 'aria-pressed', null);
    }
    if(enableRetry)patchToolField(view, enableRetry, {
      hidden:!managed||!enableUnknown||enableRecordsLoading,disabled:busy||enablePending||toolSaving||readOnlyPreview});
    const enableStatus=enableRecordsLoading?commonText('statusLoading'):
      enableUnknown?commonText('toolStatusError'):
        busy||enablePending||toolSaving?commonText('processing'):'';
    if(enableHint)patchToolField(view, enableHint, {
      hidden:!enableStatus,textContent:enableStatus});
    if(launchButton){patchToolField(view, launchButton, {hidden: !managed||Boolean(frame||nativeUI||nativePending)});patchToolField(view, launchButton, {disabled: busy||enablePending||!enabled});
      patchToolField(view, launchButton, {textContent: isToc?tocText(enabled?'launch':'launchDisabled'):commonText(enabled?'launch':'launchDisabled')});}
    const url=currentPageTarget?.snapshot?.url,capability=siteCapability(active);
    const origin=capability===CAPTURE_CAPABILITY?chatCaptureOrigin(url):websiteOrigin(url);
    const grants=capability===CAPTURE_CAPABILITY?captureGrants:capability===CLIP_CAPABILITY?clipGrants:siteGrants;
    const grant=Boolean(capability&&origin&&(capability===TOC_CAPABILITY?
      tocSiteAllowed(grants,id,url):installedSiteAllowed(grants,id,url)));
    const appearance=readingTocDisplayState(tocVisibility,id,url);
    const pageAllowed=readingTocPageAllowed(tocPageRules,id,url);
    if(eyeButton){
      patchToolField(view, eyeButton, {hidden: !isToc});patchToolField(view, eyeButton, {disabled: busy||sitePending||!enabled||!origin||!grant||!pageAllowed});
      patchToolField(view, eyeButton, {title: tocText(!enabled?'eyeToolDisabled':!origin?'eyeUnsupported':
        !grant?'eyeSiteDisabled':!pageAllowed?'eyePageExcluded':
        appearance.show?'eyeHide':'eyeShow')});
      setToolFieldAttribute(view, eyeButton, 'aria-label', eyeButton.title);setToolFieldAttribute(view, eyeButton, 'aria-pressed', String(appearance.show));
    }
    if(!show)return;
    // Only tools with the generic TOC/Clip/Capture site capability use
    // these controls. Time Review and Stay Focus have independent trust scopes.
    const capabilityOnly=Boolean(siteCapability(active)&&!promptSettings);
    for(const id of ['sidebar-tool-generic-site-scope','sidebar-tool-generic-site-binary',
      'sidebar-tool-generic-site-advanced']){
      const field=view.fields[id];if(field)patchToolField(view,field,{hidden:!capabilityOnly});
    }
    patchToolField(view, settingsScopeLabel, {textContent: isToc?tocText('siteAvailability'):'当前网站可用性'});
    patchToolField(view, settingsTarget, {textContent: capability?(origin||(isToc?tocText('selectPage'):'请选择适用网页')):'此工具不需要网站授权'});
    patchToolField(view, settingsScopeButton, {hidden: true});
    for(const [button,chosen] of [[settingsAllow,grant],[settingsDeny,!grant]]){
      patchToolField(view,button,{textContent:isToc?tocText(button===settingsAllow?'siteEnable':'siteDisable'):
        button===settingsAllow?'恢复当前网站':'停用当前网站',hidden:!capability,disabled:busy||sitePending||!origin});
      setToolFieldAttribute(view,button,'aria-pressed',String(Boolean(origin)&&chosen));
    }
    const siteHelp=isToc?tocText('tocIntro')+
      tocText(!origin?'unsupportedPage':grant?'siteAvailable':'siteDisabled'):
      !capability?'':!origin?'请切换到适用网页。':
        grant?'':'当前网站已停用；Chrome 网站访问仍须有效。';
    patchToolField(view, settingsHint, {hidden:!capabilityOnly||!siteHelp,textContent:siteHelp});
    if(visibilitySection)patchToolField(view, visibilitySection, {hidden: !isToc});
    if(pageExceptionSection)patchToolField(view, pageExceptionSection, {hidden: !isToc});
    for(const [button,hidden] of [[settingsSiteVisibility,appearance.hiddenOnSite],[settingsPageVisibility,appearance.hiddenOnPage]]){
      patchToolField(view,button,{hidden:!isToc,textContent:isToc?tocText(hidden?'restoreVisibility':'hide'):hidden?'恢复显示':'隐藏',disabled:busy||sitePending||!enabled||!grant||!origin});
      setToolFieldAttribute(view,button,'aria-pressed',String(!hidden));
    }
    const origins=isToc?blockedTocOrigins(grants):capability?blockedInstalledOrigins(grants,id):[],denied=isToc?disabledTocPages(tocPageRules,id):[];
    patchToolField(view,view.fields['sidebar-tool-generic-site-advanced'],{
      hidden:!capabilityOnly||!(origins.length||denied.length)});
    if(settingsSitesTitle)patchToolField(view, settingsSitesTitle, {textContent: isToc?tocText('disabledSites'):'已停用的网站'});
    const identity=JSON.stringify([id,origins,denied,busy,sitePending,isToc?tocLocale:null]);
    if(identity===lastTocSettingsRows)return;lastTocSettingsRows=identity;
    const section=(container,items,handler,emptyLabel)=>{
      const label=container===settingsSites&&!isToc?'恢复':tocText('restore');
      view.setRows(container.key,items.map(entry=>({id:entry,text:entry,label,disabled:busy||sitePending})),emptyLabel,
        entry=>action(()=>runSiteToggle(id,()=>handler(entry)))());
    };
    section(settingsPages,denied,url=>setTocPageAvailability(true,url),isToc?tocText('noPages'):'没有排除的页面');
    section(settingsSites,origins,url=>capability===CAPTURE_CAPABILITY?changeCaptureSite(id,url,true):
      capability===CLIP_CAPABILITY?restoreClipOrigin(id,url):revokeTocOrigin(id,url,isToc),isToc?tocText('noSites'):'没有停用的网站，安装后默认可用');
  }
  function render() {
    if(disposed)return;
    if(pendingUninstallId&&!installed.some(row=>row.id===pendingUninstallId&&samePackage(row,pendingUninstallBaseline)))
      cancelRemovalReview();
    // Presentation facts from the installed-tool owner; never sandbox claims.
    patchToolField(view, display, {hidden: !active||toolParked,data:{toolId:active?.id||'',
      preview:readOnlyPreview,settingsOpen:tocSettingsOpen,
      enabled:Boolean(active&&!enableReadError&&sidebarToolEnabled(enableRecords,active.id))}});
    const settingsLocale=toolSettingsLocale(active);
    view.setExtensionAbout?.(tocSettingsOpen&&active&&!toolParked&&!readOnlyPreview&&
      installed.some(tool=>samePackage(tool,active))?{
        model:describeExtensionAbout({kind:'app',installed:true,record:active}),
        locale:settingsLocale
      }:null);
    const trustedTocTitle=active?.id===READING_TOC_TOOL_ID&&
      active?.capabilities.includes(TOC_CAPABILITY)&&
      active?.title===readingTocCatalog.messages['zh-CN'].title;
    const currentTocLocale=toolLocaleContext(active).locale;
    const visibleTitle=trustedTocTitle?
      uiMessage(toolLocaleContext(active).localization||readingTocCatalog,currentTocLocale,'title'):
      readOnlyPreview?active?.title:sidebarToolDisplayName(active);
    const clipNavigation=hasCurrentNavigation()&&active?.id==='web-markdown-clipper'&&!!frame&&clipPage!==null;
    const navigation=hasCurrentNavigation()&&(frame||nativeUI?.kind==='ai-proxy')&&toolNavigation?toolNavigation:null;
    const nativeBookmarkNavigation=active?.id===TRUSTED_BOOKMARK_ID&&
      nativeUI?.kind==='bookmark'?bookmarkNavigation:null;
    // Display only. Trusted Settings overrides an admitted editor/sandbox page.
    const titleOptions={toolTitle:visibleTitle,
      pageTitle:nativeBookmarkNavigation?.title||navigation?.title||
        (clipNavigation?clipNavigationTitles[clipPage]:null),
      isHome:nativeBookmarkNavigation?.page==='home'||['home','index'].includes(navigation?.page)||
        (clipNavigation&&clipPage==='home'),
      isSettings:tocSettingsOpen};
    const labelOptions={...titleOptions,
      ...(tocSettingsOpen?{isSettings:false,isHome:false,pageTitle:toolManagementText(settingsLocale,'settingsPage')}:{}),
      readOnlyLabel:readOnlyPreview?toolManagementText(localeController?.getLocale?.()||'zh-CN','readonly'):''};
    const {visible:resolvedTitle,context:fullTitle}=formatSidebarToolHeading(labelOptions);
    // One short visible title; the complete context remains in accessibility
    // and hover, not as a flex-spaced breadcrumb occupying the toolbar.
    patchToolField(view,title,{textContent:resolvedTitle,
      attributes:{'aria-label':fullTitle},
      title:active?fullTitle+' · v'+active.version:''});
    const contextAction=tocSettingsOpen?'':navigation?.primary||
      (clipNavigation?({library:'new',reader:'edit',edit:'save',new:'save'}[clipPage]||''):'');
    const contextLabel=(clipNavigation?
      {new:'新建便签',edit:'编辑摘录',save:'保存摘录'}:
      {new:'新建',edit:'编辑',save:'保存'})[contextAction]||'';
    patchToolField(view,primaryAction,{hidden:!contextAction,disabled:!contextAction||busy||toolSaving,
      title:contextLabel,data:{action:contextAction}});
    setToolFieldAttribute(view,primaryAction,'aria-label',contextLabel||'当前页面操作');
    const secondary=navigation&&!tocSettingsOpen?navigation.secondary||'':'';
    const secondaryLabel={transfer:'导入与导出',more:'更多操作'}[secondary]||'更多操作';
    patchToolField(view,secondaryAction,{hidden:!secondary,disabled:!secondary||busy||toolSaving,
      title:secondaryLabel,data:{action:secondary}});
    setToolFieldAttribute(view,secondaryAction,'aria-label',secondaryLabel);
    setToolFieldAttribute(view,secondaryAction,'aria-expanded',
      String(Boolean(secondary&&navigation?.secondaryExpanded)));
    const optionalActions=headerActionsEnabled&&!tocSettingsOpen&&!toolParked&&visible?
      navigation?.headerActions??[]:[];
    const sectionIds=frame&&!readOnlyPreview&&headerActionsEnabled?workspaceSections(active?.id,active):null;
    const section=sectionIds?.includes(navigation?.page)&&sectionIds.every(id=>optionalActions.some(action=>action.id===id))?
      navigation.page:null;
    // The app acknowledges its settings page asynchronously on both sides of Back.
    const settingsNavigation=visible&&!toolParked&&sectionIds&&(tocSettingsOpen||
      navigation?.settingsPage&&navigation.page===navigation.settingsPage);
    const menuActions=section?optionalActions.filter(action=>!sectionIds.includes(action.id)):optionalActions;
    const headerBlocked=busy||toolSaving||toolDirty||Boolean(pendingAction);
    const headerReason=toolDirty?'请先保存或取消未保存的草稿':
      headerBlocked?'请先完成当前操作；结果未知时请核对原操作':'';
    patchToolField(view,headerActions,{hidden:!menuActions.length,disabled:headerBlocked,
      data:{scope:optionalActions.length?headerScope():'',
        section,sectionOwner:section||settingsNavigation?instance:null,sectionBlocked:Boolean(section&&headerBlocked),
        disabledReason:headerReason,
        actions:menuActions.map(action=>({...action,
          ...(headerReason?{disabledReason:headerReason}:{})}))}});

    patchToolField(view, removeButton, {title: toolManagementText(localeController?.getLocale?.()||'zh-CN',
      readOnlyPreview?'previewUninstall':active?'uninstall':'uninstallTool',{title:visibleTitle})});
    setToolFieldAttribute(view, removeButton, 'aria-label', removeButton.title);
    patchToolField(view, removeButton, {disabled: !active || busy || readOnlyPreview});
    if(openTabButton)patchToolField(view, openTabButton, {disabled: !active||busy||readOnlyPreview});
    if(readOnlyBanner)patchToolField(view, readOnlyBanner, {hidden: !readOnlyPreview});
    if(retiredDraft){patchToolField(view, retiredDraft, {hidden: !active||!recoverableDrafts.has(active.id)});
      patchToolField(view, retiredDraftText, {value: active?recoverableDrafts.get(active.id)||'':''});}
    if(menuButton){
      const actions=active?.contributes?.contextMenus;
      const hasActions=!readOnlyPreview&&active?.capabilities.includes('browser.contextMenu')&&
        Array.isArray(actions)&&actions.length>0;
      const origin=websiteOrigin(currentPageTarget?.snapshot?.url);
      const toolEnabled=!enableReadError&&sidebarToolEnabled(enableRecords,active?.id);
      if(hasActions&&origin&&toolEnabled)refreshMenuStatus(active,origin);
      else{menuStatusKey='';menuStatus=null;menuStatusPending=false;}
      const enabled=menuStatus?.siteEnabled===true;
      patchToolField(view, menuButton, {hidden: !hasActions||active?.id===PROMPT_ID});
      patchToolField(view, menuButton, {disabled: busy||!origin||!hasActions||!toolEnabled||menuStatusPending});
      setToolFieldAttribute(view, menuButton, 'data-enabled', String(enabled));
      setToolFieldAttribute(view, menuButton, 'aria-pressed', String(enabled));
      patchToolField(view, menuButton, {title: menuStatusPending?toolManagementText(localeController?.getLocale?.()||'zh-CN','menuLoading'):
        !menuStatus?'重新检查右键菜单状态':enabled?'停用此网站的右键菜单':
          !menuStatus.browserPermission?'允许 Chrome 右键菜单权限':'恢复此网站的右键菜单'});
      setToolFieldAttribute(view, menuButton, 'aria-label', menuButton.title);
    }
    renderTocSettings(settingsLocale);
    // The shared back is always about the visible level, even for single-page tools.
    const backLabel=tocSettingsOpen?toolManagementText(settingsLocale,'backToPrevious'):
      (nativeBookmarkNavigation?.canBack||navigation?.canBack||
        (clipNavigation&&clipPage!=='home'))?'返回上一级':'返回扩展列表';
    patchToolField(view,backButton,{title:backLabel});
    setToolFieldAttribute(view,backButton,'aria-label',backLabel);
    taskWorkbench.setToolActive?.(Boolean(visible && active && !toolParked));
    if(doc.documentElement?.dataset)doc.documentElement.dataset.opendeskTool=visible && active && !toolParked?'active':'list';
  }
  function focusToolInList(id,extensionAction='main') {
    // The list is still hidden until React commits the suspended ToolHost.
    // Resolve its current action (or search/import fallback) after that commit.
    requestToolFieldEffect(view,importTrigger,'focus',{preventScroll:true,extensionToolId:id??null,extensionAction});
  }
  function cancelRemovalReview(){
    pendingUninstallId=null;pendingUninstallBaseline=null;
    patchToolField(view, removeReview, {hidden: true});
  }
  // Revoking a hidden iframe also revokes its session token and pending responses.
  const isDirty=()=>toolDirty||toolSaving||(!readOnlyPreview&&active?.id===KNOWLEDGE_TOOL_ID&&knowledgeDirty);
  const canLeaveTool=()=>!isDirty()||(notice('知识收件箱有未保存的编辑，请先保存；不会自动丢弃草稿。',true),false);
  const hasLiveSandbox=()=>active&&!readOnlyPreview&&!nativeUI&&!nativePending&&frame?.isConnected;
  const canKeepSidebarDraft=()=>toolDirty&&getDisplaySurface()==='sidebar'&&hasLiveSandbox()&&
    !tocSettingsOpen&&!pendingAction&&!pendingUninstallId&&
    frameRevocationEpoch===(revocationEpochs[active.id]??null);
  function suspendTool() {pendingAnalyticsOpen=null;cookieImportGate.revoke();cookieWriteGate.revoke();cookieClearGate.revoke();cookieExportGate.revoke();cancelRemovalReview();cancelActionReview('invalidated');tocSettingsOpen=false;listSettingsReturn=null;destroyFrame();active=null;readOnlyPreview=false;previewDirty=false;knowledgeDirty=false;render();}
  function closeTool() {
    if(busy)return false;
    const previousId=active?.id;
    const close=()=>{
      if(previousId)onReturnToExtensionList(previousId);
      setImportOpen(false);suspendTool();notice('');
    };
    if(!canLeave(()=>{close();focusToolInList(previousId);}))return false;
    close();
    return true;
  }
  const toolBusyNotice='当前工具仍有未完成的操作，请完成或停止原操作后再切换。';
  function canLeave(onApproved) {
    if(toolSaving){notice(toolBusyNotice,true);return false;}
    if(pendingAction)return false;
    // Prompt Shortcuts returns directly; pending and unknown writes report busy.
    if(active?.id===PROMPT_ID)return true;
    if(toolDirty||isDirty()){
      const session=instance,toolId=active?.id,revision=editRevision,tool=active,epoch=frameRevocationEpoch;
      requestActionReview({
        title:'放弃未保存内容？',tone:'danger',kind:'navigation',
        message:'「'+(active?.title||'当前工具')+'」有未保存内容。继续会丢弃本次未保存的编辑；也可以取消并先保存。',
        button:'放弃未保存内容并继续',toolId,
        run:()=>{if(active===tool&&instance===session&&editRevision===revision&&
          frameRevocationEpoch===epoch&&!toolSaving&&isDirty())return onApproved?.();}
      });
      return false;
    }
    return true;
  }
  function mountTool(tool,{readOnly=false,launchGate=null,forceSandbox=false,developmentSession=null,initialPage=null,settingsOpen=false}={}) {
    listSettingsReturn=null;
    // Native official admission can fall back to a new sandbox session.
    // Preserve only that same verified launch intent across the fallback.
    const carryOpen=forceSandbox&&instance!==null&&pendingAnalyticsOpen===instance;
    // An installed Focus tool opens with a visible trusted first-use grant.
    // First-use Full Bookmarks consent remains a visible, separate trusted
    // Chrome/Host grant; do not bury the button behind an empty React tree.
    const bookmarkGrant=menuGrants?.[tool.id];
    const bookmarkGranted=bookmarkGrant?.bookmarkFull===true&&
      bookmarkGrant.version===tool.version&&
      bookmarkGrant.installEpoch===(revocationEpochs[tool.id]??null);
    tocSettingsOpen=!readOnly&&(settingsOpen||
      tool.id===FOCUS_ID&&tool.capabilities.includes(FOCUS_CAPABILITY)||
      isFullBookmarkTool(tool)&&!bookmarkGranted);
    destroyFrame();active=tool;readOnlyPreview=readOnly;previewDirty=false;knowledgeDirty=false;
    frameRevocationEpoch=readOnly?null:(revocationEpochs[tool.id]??null);
    instance=crypto.randomUUID();
    developmentStorage=readOnly?developmentSession:null;
    pendingAnalyticsOpen=carryOpen?instance:null;
    const token=instance;
    if(!forceSandbox&&!readOnly&&!launchGate&&getDisplaySurface()==='sidebar'&&nativeTabShelf?.matches(tool)){
      const epoch=frameRevocationEpoch;
      const current=()=>!disposed&&active===tool&&instance===token&&frameRevocationEpoch===epoch;
      nativePending=true;render();requestToolFieldEffect(view,backButton,'focus',{preventScroll:true});
      void (async()=>{
        const admitted=epoch&&admitsInstalledSidebarTool({tool,expectedEpoch:epoch,...await installedAdmissionState()});
        const packageHash=admitted?await sidebarToolPackageHash(tool):null;
        if(!current())return;
        if(!admitted){mountTool(tool,{forceSandbox:true});return;}
        const adapter=nativeTabShelf.mount({api,container:frameRoot,packageHash,epoch,current,
          confirm:(options,client)=>requestToolConfirmation(tool,token,epoch,options,
            {...client,displayName:nativeTabShelf.displayName}),
          notify:message=>current()&&visible&&
            view.addToolToast(message,{type:'warning',position:'bottom-center'},token)!==null,
          onSettingsBack:()=>{if(current())closePromptSettings();}});
        nativeUI={...adapter,kind:'tab-shelf'};nativePending=false;
        render();reportReadyOpen(token);
      })().catch(()=>{
        if(!current())return;
        mountTool(tool,{forceSandbox:true});
        notice('「'+sidebarToolDisplayName(tool)+'」固定界面启动失败。',true);
      });
      return;
    }
    // Full replacement components only render the UI version they implement.
    // Other installed versions keep their own sandbox UI and runtime rights.
    if(!forceSandbox&&!readOnly&&!launchGate&&tool.id===TIME_REVIEW_ID&&
       tool.version===TRUSTED_TIME_REVIEW_VERSION&&
       nativeTimeReview?.version===TRUSTED_TIME_REVIEW_VERSION&&typeof nativeTimeReview.mount==='function'){
      // Async fail-closed admission finishes BEFORE any privileged UI code
      // mounts. Other component versions keep their own sandbox UI.
      nativePending=true;render();requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});
      notice('正在读取时间回顾安装状态…');
      void (async()=>await admittedNativeTimeReview(tool,frameRevocationEpoch)&&
        await bundledPresentationFits(tool,TRUSTED_TIME_REVIEW_VERSION))().then(admitted=>{
        if(disposed||active!==tool||instance!==token)return;
        if(!admitted){
          mountTool(tool,{forceSandbox:true});
          notice('');
          return;
        }
        try{
          const dispose=nativeTimeReview.mount({doc,container:frameRoot,
            request:(operation,payload,event)=>requestNativeTimeReview(tool,token,frameRevocationEpoch,
              operation,payload,event)});
          if(disposed||active!==tool||instance!==token){dispose();return;}
          nativeUI={dispose};nativePending=false;
          if(frameRoot.dataset)frameRoot.dataset.timeReviewNative='true';
          render();notice('');reportReadyOpen(token);
        }catch(error){
          destroyFrame();tocSettingsOpen=true;render();
          notice('已拒绝启动不完整的可信 UI：'+String(error?.message||error).slice(0,180),true);
        }
      }).catch(error=>{
        if(disposed||active!==tool||instance!==token)return;
        destroyFrame();tocSettingsOpen=true;render();
        notice('安装状态核对失败：'+String(error?.message||error).slice(0,180),true);
      });
      return;
    }
    if(!forceSandbox&&!readOnly&&!launchGate&&tool.id===TRUSTED_AI_PROXY_ID&&
       trustedAIProxyPilot?.enabled===true&&typeof trustedAIProxyPilot.mount==='function'){
      const epoch=frameRevocationEpoch;
      nativePending=true;render();requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});
      notice('正在读取 AI Proxy 安装状态…');
      const fallback=()=>{
        if(disposed||active!==tool||instance!==token)return;
        mountTool(tool,{forceSandbox:true,initialPage});
        notice('已在应用沙箱中打开 AI Proxy。');
      };
      // The fixed UI follows the reviewed installation, independently of the
      // bundled release. Installed bytes still execute only in the sandbox.
      void admittedNativeAIProxy(tool,epoch).then(admitted=>{
        if(disposed||active!==tool||instance!==token)return;
        if(!admitted){fallback();return;}
        try{
          navigationAllowed=true;
          const dispose=trustedAIProxyPilot.mount({container:frameRoot,
            ui:Object.freeze({confirm:(options,client)=>{
              const event=doc.defaultView?.event;
              if(!trustedNavigationDispatch&&!(event?.isTrusted&&
                (event.type==='click'||event.type==='cancel'||event.type==='keydown'&&
                  !event.isComposing&&!event.repeat&&['Enter',' ','Escape'].includes(event.key))))
                return Promise.reject(Object.assign(new Error('请从当前用户操作发起确认'),{code:'E_GESTURE'}));
              return requestToolConfirmation(tool,token,epoch,options,client);
            }}),
            displaySurface:getDisplaySurface()==='page'?'page':'sidebar',
            initialPage:getDisplaySurface()==='page'?initialPage:null,
            openOwnPage:target=>openOwnToolPage({tool,token,epoch,target,trusted:true}),
            request:(operation,payload,uiOptions)=>requestTrustedAIProxy(tool,token,epoch,operation,payload,uiOptions),
            locale:toolLocaleContext(tool).locale,
            toolNavigation:Object.freeze({
              navigationFeatures:Object.freeze({headerActions:headerActionsEnabled===true}),
              setNavigation(state){
                if(!sameInstance(trustedAIProxySource,token)||!hasCurrentNavigation())return false;
                return acceptNavigation(state,toolNavigationRevision+1);
              },
              subscribe(handler){
                if(typeof handler!=='function'||!sameInstance(trustedAIProxySource,token))return ()=>{};
                trustedNavigationHandler=handler;
                return ()=>{if(instance===token&&trustedNavigationHandler===handler)trustedNavigationHandler=null;};
              }
            }),
            onStateChange:state=>{
              if(disposed||active!==tool||instance!==token)return;
              const changed=toolDirty!==Boolean(state?.dirty)||toolSaving!==Boolean(state?.busy);
              toolDirty=Boolean(state?.dirty);toolSaving=Boolean(state?.busy);
              if(changed)changedEditState();
              if(changed)render();
            }});
          if(typeof dispose!=='function')throw new Error('可信 UI 未提供清理函数');
          if(disposed||active!==tool||instance!==token){dispose();return;}
          nativeUI={dispose,kind:'ai-proxy'};nativePending=false;
          frameRoot.dataset.aiProxyTrusted='true';
          render();notice('');reportReadyOpen(token);
        }catch(error){
          if(disposed||active!==tool||instance!==token)return;
          destroyFrame();tocSettingsOpen=true;render();
          notice('AI Proxy 可信界面启动失败：'+String(error?.message||error).slice(0,160),true);
        }
      }).catch(fallback);
      return;
    }
    if(!forceSandbox&&!readOnly&&!launchGate&&tool.id===TRUSTED_BOOKMARK_ID&&
       tool.version===TRUSTED_BOOKMARK_VERSION&&
       trustedBookmarkPilot?.enabled===true&&typeof trustedBookmarkPilot.mount==='function'){
      nativePending=true;render();requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});
      notice('正在读取书签管理安装状态…');
      void (async()=>await admittedNativeBookmark(tool,frameRevocationEpoch)&&
        await bundledPresentationFits(tool,TRUSTED_BOOKMARK_VERSION))().then(admitted=>{
        if(disposed||active!==tool||instance!==token)return;
        if(!admitted){
          mountTool(tool,{forceSandbox:true});
          notice('');
          return;
        }
        try{
          const sdk=trustedBookmarkSDK(tool,token,frameRevocationEpoch);
          const dispose=trustedBookmarkPilot.mount({container:frameRoot,sdk,
            instanceId:token,installEpoch:frameRevocationEpoch==null?null:String(frameRevocationEpoch),
            onStateChange:state=>{
              if(disposed||active!==tool||instance!==token)return;
              const next=state?.navigation;
              // Only the statically compiled React component can call this closure.
              // Keep accepted page names bounded; no dynamic iframe can set it.
              const allowed=next?.canBack===true&&
                (next.page==='create'||next.page==='edit')&&
                ['新建书签','新建文件夹','编辑书签','编辑文件夹'].includes(next.title)&&
                typeof state?.back==='function';
              const normalized=allowed?{page:next.page,title:next.title,canBack:true}:null;
              const changed=bookmarkNavigation?.page!==normalized?.page||
                bookmarkNavigation?.title!==normalized?.title||
                toolSaving!==Boolean(state?.saving);
              bookmarkNavigation=normalized;
              bookmarkNavigationBack=allowed?state.back:null;
              toolDirty=Boolean(state?.dirty);toolSaving=Boolean(state?.saving);
              frameDraft=String(state?.draft||'').slice(0,8192);
              if(changed)render();
            }});
          if(disposed||active!==tool||instance!==token){dispose();return;}
          nativeUI={dispose,kind:'bookmark'};nativePending=false;
          frameRoot.dataset.bookmarkTrusted='true';
          render();notice('');reportReadyOpen(token);
        }catch(error){
          destroyFrame();tocSettingsOpen=true;render();
          notice('书签 React 界面启动失败，已停止可信会话：'+String(error?.message||error).slice(0,160),true);
        }
      }).catch(error=>{
        if(disposed||active!==tool||instance!==token)return;
        destroyFrame();tocSettingsOpen=true;render();
        notice('书签安装状态核对失败：'+String(error?.message||error).slice(0,160),true);
      });
      return;
    }
    if(!forceSandbox&&!readOnly&&!launchGate&&tool.id===TRUSTED_KNOWLEDGE_ID&&
       trustedKnowledgePilot?.enabled===true){
      nativePending=true;render();notice('正在读取知识问答安装状态…');
      void admittedNativeKnowledge(tool,frameRevocationEpoch).then(admitted=>{
        if(disposed||active!==tool||instance!==token)return;
        if(!admitted){mountTool(tool,{forceSandbox:true});
          notice('已在应用沙箱中打开知识问答。');return;}
        try{
          const epoch=frameRevocationEpoch;let cached=null;
          const assertIdentity=args=>{
            if(disposed||readOnlyPreview||active!==tool||instance!==token||
               nativeUI?.kind!=='knowledge'||!frame?.contentWindow||
               enableReadError||installedReadError||!sidebarToolEnabled(enableRecords,tool.id)||
               (revocationEpochs[tool.id]??null)!==epoch||
               !installed.some(row=>samePackage(row,tool)))
              throw Object.assign(new Error('知识工具安装身份或读授权已失效'),{code:'E_TOOL_CHANGED'});
            if(args?.etag&&(!cached||cached.etag!==args.etag||cached.generation!==knowledgeDataGeneration))
              throw Object.assign(new Error('知识版本已变化，请重新准备'),{code:'E_KB_STALE'});
          };
          const portal=trustedKnowledgePilot.mount({container:frameRoot,instanceId:token,installEpoch:epoch,
            assertIdentity,guardBlocked:()=>toolDirty||toolSaving||Boolean(pendingAction),
            readLibrary:async()=>{
              assertIdentity();const generation=knowledgeDataGeneration;
              const value=await dispatch('storage.get',{key:'library',withEtag:true},tool,
                trustedKnowledgeSource,token,epoch);
              assertIdentity();
              if(generation!==knowledgeDataGeneration)
                throw Object.assign(new Error('读取期间知识已变化'),{code:'E_KB_STALE'});
              cached={etag:value.etag,generation};return value;
            }});
          nativeUI={kind:'knowledge',...portal};nativePending=false;
          frameRoot.dataset.knowledgeAi='true';frameRoot.dataset.sandboxWorkspace='true';
          mountSandbox(portal.frameTarget);notice('');
        }catch(error){destroyFrame();render();notice('知识 AI 启动失败：'+String(error.message),true);}
      }).catch(error=>{
        if(disposed||active!==tool||instance!==token)return;
        destroyFrame();render();notice('知识问答安装状态核对失败：'+String(error.message),true);
      });
      return;
    }
    // Official admission runs before constructing the opaque iframe. The
    // iframe is appended to its final React business target just once.
    if(!forceSandbox&&!readOnly&&!launchGate&&tool.id===PROMPT_ID&&
       trustedPromptPilot?.enabled===true&&typeof trustedPromptPilot.mount==='function'){
      nativePending=true;render();notice('正在读取提示词快捷按钮安装状态…');
      void admittedNativePrompt(tool,frameRevocationEpoch).then(async admitted=>{
        if(disposed||active!==tool||instance!==token)return;
        if(!admitted){
          mountTool(tool,{forceSandbox:true});
          notice('已在应用沙箱中打开提示词快捷按钮。');
          return;
        }
        let host=null;
        try{
          const epoch=frameRevocationEpoch;
          const assertIdentity=async()=>{
            if(disposed||readOnlyPreview||active!==tool||instance!==token||
               nativeUI?.kind!=='prompt'||!frame?.contentWindow||
               !sameInstance(frame.contentWindow,token))
              throw Object.assign(new Error('提示词实例已经关闭'),{code:'E_TOOL_CHANGED'});
            // The actual installed package and epoch were already checked
            // at admission. Reuse the mounted instance; storage change listeners
            // revoke it on update/disable/uninstall, and dispatch checks live RPCs.
            if(enableReadError||!sidebarToolEnabled(enableRecords,tool.id)||
               (revocationEpochs?.[tool.id]??null)!==epoch||
               !installed.some(row=>row.id===tool.id&&samePackage(row,tool)))
              throw Object.assign(new Error('安装状态已变化，请重新打开工具'),{code:'E_TOOL_CHANGED'});
          };
          host=createTrustedPromptHost({
            api,tool,token,epoch,lockManager,model:globalThis.OpenDeskPromptShortcutsModel,
            conversation:trustedPromptPilot.conversation({
              instanceId:token,installEpoch:frameRevocationEpoch==null?null:String(frameRevocationEpoch)}),assertIdentity,
            frameSource:()=>frame?.contentWindow,
            guardBlocked:()=>toolDirty||toolSaving||Boolean(pendingAction),
            dispatch:(operation,payload,controls)=>dispatch(operation,payload,tool,
              frame?.contentWindow,token,epoch,false,null,null,controls?.beforeWrite),
            etagFor,confirm:args=>requestBrowserClick({...args,toolId:PROMPT_ID}),
            sendToFrame:message=>frame?.contentWindow?.postMessage({
              protocol:SIDEBAR_TOOL_PROTOCOL,instance:token,toolId:PROMPT_ID,...message
            },'*'),notice
          });
          const recovery=await host.recovery();
          if(disposed||active!==tool||instance!==token){host.dispose();return;}
          const portal=trustedPromptPilot.mount({container:frameRoot,onRequest:host.request,
            onReconcile:host.reconcile,recovery});
          if(disposed||active!==tool||instance!==token){host.dispose();portal.dispose();return;}
          promptHost=host;nativeUI={kind:'prompt',dispose:portal.dispose};nativePending=false;
          frameRoot.dataset.promptAi='true';frameRoot.dataset.sandboxWorkspace='true';
          mountSandbox(portal.frameTarget);
          notice('');
        }catch(error){
          // Recovery may reject after switching tools or revoking this instance.
          // Retire only its local Host before touching the current shared UI.
          host?.dispose();
          if(disposed||active!==tool||instance!==token)return;
          destroyFrame();tocSettingsOpen=true;render();
          notice('可信提示词 AI 接线失败：'+String(error?.message||error).slice(0,180),true);
        }
      }).catch(error=>{
        if(disposed||active!==tool||instance!==token)return;
        destroyFrame();tocSettingsOpen=true;render();
        notice('安装状态核对失败：'+String(error?.message||error).slice(0,180),true);
      });
      return;
    }
    function mountSandbox(target=frameRoot){
    let initialized=false;
    const displayName=readOnly?tool.title:sidebarToolDisplayName(tool);
    frame=doc.createElement('iframe');
    frame.title=displayName+'（独立受限界面）';
    frame.className='sidebar-tool-iframe';
    frame.referrerPolicy='no-referrer';
    frame.src=api.runtime.getURL('sidebar-tools/sandbox.html');
    frame.onload=async()=>{
      if(!frame||!sameInstance(frame.contentWindow,token))return;
      if(initialized){
        suspendTool();
        notice('工具页面发生导航，旧界面已关闭。',true);return;
      }
      initialized=true;
      // A trusted explicit approval always starts a NEW iframe. Admission
      // finishes before load dispatch and before the tool's first storage.get.
      if(readOnly&&developmentSession){
        try{await developmentSession.start(token);}
        catch(error){
          if(sameInstance(frame?.contentWindow,token))notice('隔离存储调试未启动：'+String(error.message||error),true);
          return;
        }
        if(!sameInstance(frame?.contentWindow,token)){developmentSession.revoke();return;}
      }
      // The native menu's one-shot ticket must bind to THIS instance before
      // any sandbox HTML/JS is dispatched; never retry launch.consume blindly.
      // The guard executes before the installed package/lifecycle recheck.
      if(launchGate){
        try{await launchGate;}
        catch(error){
          if(sameInstance(frame?.contentWindow,token)){
            suspendTool();
            notice('右键启动未确认，工具代码未运行：'+String(error?.message||error).slice(0,180),true);
          }
          return;
        }
        if(!sameInstance(frame?.contentWindow,token))return;
      }
      if(!readOnly){
        try{
          await assertSidebarToolEnabled(api,tool.id);
          const current=requireCompleteInstalledSidebarTools((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
          const epochs=requireHostRevocationEpochs((await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]);
          if(!current.some(row=>samePackage(row,tool))||(epochs?.[tool.id]??null)!==frameRevocationEpoch)
            throw new Error('工具身份已变化，请重新打开');
        }catch(error){
          if(sameInstance(frame?.contentWindow,token)){destroyFrame();tocSettingsOpen=true;render();notice(error.message,true);}
          return;
        }
        if(!sameInstance(frame?.contentWindow,token))return;
      }
      // Display-only navigation belongs to the current reviewed installation.
      // The sandbox keeps its own code; header actions grant no SDK authority.
      const approvedNavigation=!readOnly;
      if(!sameInstance(frame?.contentWindow,token))return;
      if(!readOnly&&(installedReadError||revocationReadError||enableReadError||
         !sidebarToolEnabled(enableRecords,tool.id)||!samePackage(tool,toolById(tool.id))||
         frameRevocationEpoch!==(revocationEpochs[tool.id]??null))){
        retireUntrustedTool();return;
      }
      navigationAllowed=approvedNavigation;
      const source=frame.contentWindow;
      let transferred=[];
      if(!readOnly&&typeof MessageChannel==='function'){
        const channel=new MessageChannel(),port=channel.port1;
        frameExportPort=port;
        let lastRequest=0,lastNoticeRequest=0;
        port.onmessage=event=>{
          if(frameExportPort!==port||!sameInstance(source,token))return;
          const message=event.data;
          if(message?.kind==='ui-notify-handle'){
            if(typeof message.requestId!=='string'||!/^n[1-9]\d{0,12}$/.test(message.requestId))return;
            const id=Number(message.requestId.slice(1));
            if(!Number.isSafeInteger(id)||id<=lastNoticeRequest)return;
            lastNoticeRequest=id;
            onMessage({source,origin:'null',data:message},port);
            return;
          }
          const id=Number(message?.requestId);
          if(!(message?.kind==='open-ai-settings'&&Object.keys(message).length===5||
             message?.kind==='request'&&['browser.clipboard.writeText','browser.downloads.text','localTasks.export','browser.cookies.observe.start','ai.generate','tool.page.open','tasks.configure','ui.confirm','videoSVIP.openOfficial','videoSVIP.stop'].includes(message.operation))||
             typeof message.requestId!=='string'||!/^[1-9]\d{0,15}$/.test(message.requestId)||
             !Number.isSafeInteger(id)||id<=lastRequest)return;
          lastRequest=id;
          onMessage({source,origin:'null',data:message},port);
        };
        transferred=[channel.port2];
      }
      const fallbackHtml=!readOnly&&nativeTabShelf?.fallbackHtml&&nativeTabShelf.matches(tool)?nativeTabShelf.fallbackHtml:null;
      frame.contentWindow.postMessage({
        protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:token,
        tool:fallbackHtml?{...tool,html:fallbackHtml}:tool,
        navigationAllowed:approvedNavigation,
        headerActionsAllowed:approvedNavigation&&headerActionsEnabled===true,
        workspaceSectionsAllowed:!readOnly&&approvedNavigation&&headerActionsEnabled===true&&Boolean(workspaceSections(tool.id,tool)),
        settingsPageAllowed:approvedNavigation,
        ...(!readOnly&&transferred.length?{uiConfirm:{version:1}}:{}),
        displaySurface:getDisplaySurface()==='page'?'page':'sidebar',
        initialPage:getDisplaySurface()==='page'?initialPage:null,
        ...toolLocaleContext(tool)},'*',transferred);
      // A pre-load hint may have arrived before the sandbox bound its instance.
      lastHostHeight=null;
      syncFrameLayout();
    };
    frameRoot.dataset.sandboxWorkspace='true';
    target.append(frame);frameLayoutObserver?.observe(frame);
    render();syncFrameLayout();requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});
    notice(readOnly?'正在加载隔离只读预览（不会安装或保存）…':'正在打开「'+displayName+'」…');
    }
    mountSandbox(frameRoot);
  }
  function openTool(id,{launchGate=null,userInitiated=false,initialPage=null,expectedPackage=null,expectedEpoch}={}) {
    cancelRemovalReview();
    if(disposed||busy||enablePendingIds.has(id)||!visible)return;
    if(readOnlyPreview){notice('本地应用正在调试；请先进入「应用调试」停止调试，再打开安装版应用。',true);return false;}
    if(installedReadError||revocationReadError){notice('安装记录读取失败，请刷新核对后再打开应用。',true);return;}
    const launchEpoch=expectedEpoch===undefined?revocationEpochs[id]??null:expectedEpoch;
    const matchesLaunch=tool=>!expectedPackage||Boolean(tool&&samePackage(tool,expectedPackage)&&
      !installedReadError&&!revocationReadError&&!enableUnknownFor(id)&&sidebarToolEnabled(enableRecords,id)&&
      (revocationEpochs[id]??null)===launchEpoch);
    const reportChangedLaunch=()=>notice('此应用的安装记录或启用状态已变化，请返回扩展列表重新选择。',true);
    const tool=toolById(id);
    if(!matchesLaunch(tool)){reportChangedLaunch();return;}
    // An OD rail click on the already-open app must not remount its live UI,
    // discard its draft or introduce a redundant leave-confirmation dialog.
    if(!launchGate&&active?.id===id&&!readOnlyPreview&&!tocSettingsOpen&&
       samePackage(active,tool)&&frameRevocationEpoch===(revocationEpochs[id]??null)&&
       (frame?.isConnected||nativeUI)){
      if(toolParked){toolParked=false;render();syncFrameLayout();notice('');}
      return instance;
    }
    if(launchGate&&active&&(toolSaving||toolDirty||isDirty())){
      notice('当前工具有未保存内容，请先保存或关闭，再重新从右键菜单启动。',true);return;
    }
    if(active&&!canLeave(()=>{
      const target=toolById(id);
      if(disposed||!matchesLaunch(target)){if(!disposed)reportChangedLaunch();return;}
      if(target&&visible&&!busy&&!enablePendingIds.has(id)&&!enableUnknownFor(id)&&sidebarToolEnabled(enableRecords,id)){
        mountTool(target,{initialPage});
        if(userInitiated===true)pendingAnalyticsOpen=instance;
      }
    }))return;
    if(!tool){notice('找不到已安装的工具',true);return;}
    try{requireToolRuntime(tool);}
    catch(error){notice((error.code||'E_TOOL_RUNTIME')+'：'+error.message,true);return;}
    if(enableUnknownFor(id)||!sidebarToolEnabled(enableRecords,id)){
      destroyFrame();active=tool;readOnlyPreview=false;tocSettingsOpen=true;render();requestToolFieldEffect(view, backButton, 'focus');return;
    }
    mountTool(tool,{launchGate,initialPage});
    if(userInitiated===true||launchGate!==null)pendingAnalyticsOpen=instance;
    return instance;
  }
  // Management never mounts untrusted code. The existing trusted settings UI
  // owns site grants, enable/disable, version details and uninstall reviews.
  function openSettings(id,{returnAction=null,expectedPackage=null,expectedEpoch}={}){
    if(disposed||busy||enablePendingIds.has(id)||!visible||installedReadError)return false;
    if(readOnlyPreview){notice('本地应用正在调试；请先进入「应用调试」停止调试，再打开安装版设置。',true);return false;}
    const tool=toolById(id);
    if(!tool){notice('找不到已安装的工具',true);return false;}
    const matches=()=>!expectedPackage||(!revocationReadError&&samePackage(expectedPackage,toolById(id))&&
      (expectedEpoch===undefined||(revocationEpochs[id]??null)===expectedEpoch));
    if(!matches())return false;
    // Opening permissions for the already-running Cookie Editor is a view
    // transition, not a navigation away from its draft or pending write.
    // Entering from the Extension Center still mounts no sandbox in Settings.
    const sameLiveCookie=tool.id==='cookie-editor'&&!readOnlyPreview&&
      active?.id===id&&samePackage(active,tool);
    const show=()=>{
      if(disposed||!visible||busy||enablePendingIds.has(id)||installedReadError||!samePackage(tool,toolById(id))||!matches())return;
      cancelRemovalReview();setImportOpen(false);clearTransientNotice();
      if(!sameLiveCookie)destroyFrame();
      listSettingsReturn=returnAction?{action:returnAction,park:sameLiveCookie&&toolParked}:null;
      toolParked=false;
      active=tool;readOnlyPreview=false;previewDirty=false;
      // Cookie policy settings have a trusted session even when management
      // was opened without mounting the sandbox. Host still validates identity.
      if(tool.id==='cookie-editor'&&!instance){
        instance=crypto.randomUUID();frameRevocationEpoch=revocationEpochs[tool.id]??null;
      }
      tocSettingsOpen=true;render();
      requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});
    };
    if(active&&!sameLiveCookie&&!canLeave(show))return false;
    show();return true;
  }
  function openOfficialReview(id,expectedRelease=null,{fixedOfficial=false,onInstalled=null}={}){
    if(disposed||busy||!visible||active||view.getSnapshot().market?.review)return false;
    const online=onlineUpdateSource(expectedRelease);
    if(expectedRelease&&(expectedRelease.sourceId!==undefined||expectedRelease.updateSource!==undefined)&&!online)return false;
    // The bundled catalog may be unavailable or older than this verified online
    // version. reviewOfficial still resolves the fixed candidate freshly in the
    // original Worker and downloader before showing the original review sheet.
    const release=online?expectedRelease:officialLoaded?officialReleases.find(row=>row.toolId===id):null;
    if(!release||release.toolId!==id)return false;
    if(expectedRelease&&(release.id!==expectedRelease.id||
      release.version!==expectedRelease.version||release.sha256!==expectedRelease.sha256))return false;
    void reviewOfficial(release,{fixedOfficial,onInstalled});
    return true;
  }
  function openImport(){
    // A parked sandbox belongs to the list and keeps its draft while another app is reviewed.
    if(disposed||busy||!visible||pendingAction||(active&&!toolParked&&!readOnlyPreview)||view.getSnapshot().market?.review)
      return false;
    setImportOpen(true);notice('');return true;
  }
  function openImportFiles(files){
    if(!openImport())return false;
    reviewDroppedFiles(files);
    return true;
  }
  // One trusted review, two existing installers. This grants no shared identity
  // or new runtime: the exact Page and Tool each retain their own CAS/receipt.
  function openSendQueueProductReview(pagePackage,release){
    if(!release||release.toolId!==SEND_QUEUE_PIN.toolId||!openImport())return false;
    const selection=++fileSelection;
    resetReview();setFileError();notice('正在核对两份固定候选与安装记录…');
    void (async()=>{
      try{
        const pkg=await validatePageInstallPackage(pagePackage);
        if(!admitsPinnedQueuePage(pkg)||pkg.version!==SEND_QUEUE_PIN.pageVersion||
          pkg.packageHash!==SEND_QUEUE_PIN.pagePackageHash)throw new Error('网页候选与已审阅准入不符');
        const {tool,release:checked}=await loadOfficialTool(release,{api,fetcher});
        if(!admitsPinnedQueueTool(tool,await sidebarToolPackageHash(tool)))
          throw new Error('侧栏候选与已审阅准入不符');
        if(disposed||selection!==fileSelection)return;
        await reviewCandidate(tool,'联合产品侧栏候选',checked,selection,{deferConfirmation:true});
        if(disposed||selection!==fileSelection)return;
        if(pendingBaseline&&!samePackage(tool,pendingBaseline)&&
          versionOrder(tool.version,pendingBaseline.version)<=0)
          throw new Error('侧栏候选不能同版本替换或降级；原安装和数据保留');
        await reviewPagePackage(pkg,{name:'联合产品网页候选'},selection,{deferConfirmation:true});
        if(disposed||selection!==fileSelection)return;
        pendingProduct={tool,release:checked,baseline:pendingBaseline};
        patchToolField(view,previewVersion,{textContent:'侧栏 v'+tool.version+' · 网页 v'+pkg.version});
        patchToolField(view,previewDescription,{textContent:'一个 AI 消息发送队列产品。一次审阅并确认两份安装；消息与发送仅由网页内存队列管理。'});
        patchToolField(view,previewCapabilities,{textContent:'侧栏：'+tool.capabilities.map(readableCapability).join('、')+
          '；网页：'+pageHostPermissionOrigins(pkg.pageRules.matches).join('、')+'，仅顶层 USER_SCRIPT、'+pkg.pageRules.matches.join('、')});
        patchToolField(view,previewSource,{textContent:'已审核精确候选 · 官方 Page 公开发行仍 blocked，真实发送待验证'});
        patchToolField(view,previewFile,{textContent:'侧栏 SHA-256：'+checked.sha256+'；网页固定修订：r'+pkg.revision+
          '；网页 sourceHash：'+pkg.sourceHash+'；网页 packageHash：'+pkg.packageHash});
        patchToolField(view,updateImpact,{textContent:'两份安装分别读回。失败停止并显示部分状态，不回滚或重放未知操作；更新保留原有停用状态。'});
        patchToolField(view,installButton,{textContent:'确认联合安装 / 更新',disabled:false});
      }catch(error){
        if(disposed||selection!==fileSelection)return;
        resetReview();setFileError((error.code||'E_QUEUE_REVIEW')+'：'+String(error.message||error));
      }
    })();
    return true;
  }
  // Official Page discovery uses exactly the same review, Chrome permission
  // confirmation and Page Authority import as a user-selected install file.
  // Review-only materialization from the original trusted Page broker.
  // The existing ImportSheet exclusively owns user Chrome consent and install.
  function openPagePackageReview(pkg,origin,onReturn){
    if(!pkg||pkg.programId!=='opendesk.ai-scroll-navigation'||!openImport())return false;
    pagePackageReviewReturn=typeof onReturn==='function'?onReturn:null;
    const selection=++fileSelection;
    resetReview();setFileError();notice('正在校验自定义网站安装候选…');
    void (async()=>{
      try{
        await reviewPagePackage(pkg,{name:'可信宿主派生：'+origin},selection);
        if(disposed||selection!==fileSelection)return;
        patchToolField(view,previewSource,{textContent:'已安装导航版本派生 · 新网站尚未获安装权限'});
        notice('请核对新增网站、浏览器网站权限、固定源码及包哈希，再点击确认更新。');
      }catch(error){
        if(disposed||selection!==fileSelection)return;
        resetReview();setFileError((error?.code||'E_SITE_REVIEW')+'：'+String(error?.message||error));
      }
    })();
    return true;
  }
  function openOfficialPageReview(release){
    if(!release||release.status!=='available'||!openImport())return false;
    const selection=++fileSelection;
    resetReview();setFileError();notice('正在核验官方 Page 安装包…');
    void (async()=>{
      try{
        const {pkg,release:checked}=await loadOfficialPagePackage(release,{api,fetcher});
        if(disposed||selection!==fileSelection)return;
        await reviewPagePackage(pkg,{name:'OpenDesk 内置发行：'+pkg.programId},selection);
        if(disposed||selection!==fileSelection)return;
        patchToolField(view,previewFile,{textContent:'OpenDesk 内置固定发行 · '+checked.programId+
          ' · 包 SHA-256：'+checked.sha256+' · 源码 SHA-256：'+checked.sourceHash+
          ' · Page packageHash：'+checked.packageHash});
        notice('已核验官方来源。请检查网站范围，再明确点击确认安装。');
      }catch(error){
        if(disposed||selection!==fileSelection)return;
        resetReview();setFileError((error?.code||'E_OFFICIAL_PAGE')+'：'+String(error?.message||error));
      }
    })();
    return true;
  }
  function openReadOnlyPreview(value,{developmentSession=null}={}){
    
    if(disposed||busy||!visible)throw new Error('预览页面已经关闭或不可用');
    const tool=validateSidebarToolPackage(value);
    if(active&&!canLeave(()=>{if(visible&&!busy)mountTool(tool,{readOnly:true,developmentSession});}))return false;
    // Installed-tool ID collisions NEVER inherit installed rights in a preview.
    mountTool(tool,{readOnly:true,developmentSession});
  }
  // Native tab creation is a side effect. Its acknowledgement is not proof
  // that the tool page loaded, let alone saved or applied anything.
  let ownPageOpening=false;
  async function openOwnToolPage({tool,token,epoch,target,source=null,trusted=false}){
    const page=normalizeOwnPageTarget(target);
    const fail=(code,message)=>Object.assign(new Error(message),{code});
    if(!page||validateOwnPageTarget(tool.id,page)!==true)
      throw fail('E_PAGE_TARGET','当前应用不支持请求的 PC 页面或栏目');
    const current=()=>!disposed&&!busy&&visible&&getDisplaySurface()==='sidebar'&&
      !readOnlyPreview&&!tocSettingsOpen&&!toolSaving&&!toolDirty&&!isDirty()&&
      !installedReadError&&!enableReadError&&!revocationReadError&&
      active===tool&&instance===token&&frameRevocationEpoch===epoch&&
      (revocationEpochs[tool.id]??null)===epoch&&
      (trusted?nativeUI?.kind==='ai-proxy':frame?.isConnected&&sameInstance(source,token));
    if(!current())throw fail('E_TOOL_CHANGED','当前工具存在未保存内容、未完成操作或身份已变更，不能离开');
    if(trusted&&!globalThis.navigator?.userActivation?.isActive)
      throw fail('E_USER_GESTURE_REQUIRED','请直接点击工具按钮打开 PC 页面');
    if(ownPageOpening)throw fail('E_PAGE_BUSY','正在打开 PC 页面，请勿重复提交');
    ownPageOpening=true;
    try{
      return await locked('tool:'+tool.id,async()=>{
        await assertSidebarToolEnabled(api,tool.id);
        await assertInstalledTool(tool,epoch,'工具安装身份已变化');
        if(!current())throw fail('E_TOOL_CHANGED','工具实例已关闭、停用或撤权');
        if(typeof api.tabs?.create!=='function')throw fail('E_PAGE_UNAVAILABLE','此浏览器无法打开工具标签页');
        await api.tabs.create({url:toolPageHref(api.runtime,tool.id,page)});
        return {opened:true};
      });
    }finally{ownPageOpening=false;}
  }
  async function openInTab(id=active?.id) {
    if(disposed||busy||!visible)return;
    const tool=toolById(id);
    if(!tool)throw new Error('工具未安装或已卸载');
    if(typeof api.tabs?.create!=='function')throw new Error('此环境不支持打开扩展标签页');
    await api.tabs.create({url:toolPageHref(api.runtime,tool.id)});
  }
  function setVisible(next,destination=null) {
    if(disposed)return;
    // Do not dismiss a trusted import while an installation is in flight.
    if(!next&&visible&&busy)return false;
    // A tab change can hide a draft without closing its editor.
    const keepDraft=!next&&visible&&destination&&destination!=='tools'&&!toolSaving&&canKeepSidebarDraft();
    if(toolParked||keepDraft){visible=Boolean(next);if(!visible){clearToolNoticeHandles();setImportOpen(false);}render();return;}
    if(!next&&visible&&!canLeave(()=>{
      suspendTool();
      if(destination&&destination!=='tools')taskWorkbench.navigate?.(destination);
    }))return false;
    visible=Boolean(next);
    if(!visible){setImportOpen(false);suspendTool();return;}
    // Entering the Tools tab only shows the list: an iframe requires an explicit Open.
    render();
  }
  async function assertInstalledTool(tool,epoch,message){
    const saved=await api.storage.local.get([SIDEBAR_TOOL_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
    if(!requireCompleteInstalledSidebarTools(saved[SIDEBAR_TOOL_STORE]).some(row=>samePackage(row,tool))||
      (saved[TOOL_REVOCATION_EPOCHS_STORE]?.[tool.id]??null)!==epoch)
      throw Object.assign(new Error(message),{code:'E_TOOL_CHANGED'});
  }
  function currentPageInfo(target){
    return target?.status==='available'
      ?{status:'available',title:String(target.title||'').slice(0,512),url:String(target.url||'').slice(0,4096)}
      :{status:'unavailable',reasonCode:String(target?.reason||'E_NO_ACTIVE_TAB').slice(0,64),
        message:String(target?.message||'当前没有可用的普通网页').slice(0,250)};
  }
  async function dispatch(operation,payload,tool,source,token,revocationEpoch,verifiedGesture=false,exportClick=null,directExportPort=null,assertWrite=null,proxyAction=null,observeClick=null,regionRequest=null,importAdmission=null,ownedMediaCapture=null,videoStopEpoch=videoSVIPStopEpoch) {
    importAdmission?.check();
    const importGate=source===trustedCookiePageImportSource?cookiePageImportGate:cookieImportGate;
    proxyAction??=proxyActionGate.begin(tool.id,operation);
    proxyAction.assertCurrent();
    const videoEnableEpoch=videoShortcutEpoch,regionGeneration=clipRegionGeneration;
    const cookieWritePage=tool.id==='cookie-editor'&&currentPageTarget?.snapshot;
    const cookieWriteRevision=cookiePageRevision;
    assertSession(source,token);
    if(!readOnlyPreview)await assertSidebarToolEnabled(api,tool.id);
    assertSession(source,token);
    if(readOnlyPreview){
      if(developmentStorage&&['storage.get','storage.set'].includes(operation)&&tool.capabilities.includes('storage.local'))
        return developmentStorage.request(operation,payload,token);
      if(developmentStorage&&operation==='currentPage.info'&&tool.capabilities.includes('currentPage.read')){
        await developmentStorage.request(operation,{},token);
        assertSession(source,token);
        await currentPageTarget?.refresh?.({quiet:true,preserveRetry:true});
        assertSession(source,token);
        const target=currentPageTarget?.snapshot;
        if(target?.status!=='available')return currentPageInfo(target);
        const captured=currentPageTarget.capture();
        await currentPageTarget.revalidate(captured);
        await developmentStorage.request(operation,{},token);
        assertSession(source,token);
        return currentPageInfo(captured);
      }
      // Mock reads only. No Chrome storage or Native/Task invocation from code
      // under development, even when an installed tool shares this ID.
      if(operation==='storage.get'&&tool.capabilities.includes('storage.local')&&
        typeof payload?.key==='string'&&/^[a-zA-Z][a-zA-Z0-9._-]{0,59}$/.test(payload.key))
        return {value:null,preview:true};
      if(operation==='currentPage.info'&&tool.capabilities.includes('currentPage.read'))
        return {status:'unavailable',message:'只读开发预览没有绑定业务网页'};
      throw new Error('开发预览不允许真实写入、打开任务或控制网页');
    }
    if(['localTasks.request','localTasks.export'].includes(operation)){
      if(!tool.capabilities.includes('localTasks'))throw Object.assign(Error('缺少 localTasks 权限'),{code:'E_CAPABILITY'});
      const authorized=async()=>{
        assertSession(source,token);
        await assertInstalledTool(tool,revocationEpoch,'本地任务安装身份已变化');
        await assertSidebarToolEnabled(api,tool.id);assertSession(source,token);
      };
      await authorized();
      localTaskBridge ||= createLocalTaskBridge({api,toolId:tool.id,
        owner:tool.id+':'+String(revocationEpoch)+':'+await sidebarToolPackageHash(tool),
        assertAuthorized:authorized,fetcher,
        lock:work=>locked('local-tasks:'+tool.id,work),
        pickCredential:()=>pickLocalTaskCredential(doc),
        confirm:({scope,paired,choose})=>requestBrowserClick({toolId:tool.id,
          message:'允许「'+tool.title+'」通过本机任务服务访问 '+scope+'？配置及目标会发送到本机服务；任务可在关闭侧栏后继续。'+(paired?'':'请选择手动启动服务时生成的配对 JSON，凭证仅由可信宿主保管。'),
          button:paired?'允许此目标范围':'选择配对文件并允许',run:()=>choose()})});
      if(operation==='localTasks.export'){
        if(!tool.capabilities.includes('user.export'))throw Object.assign(Error('缺少 user.export 权限'),{code:'E_CAPABILITY'});
        if(directExportPort!==null&&directExportPort===frameExportPort)
          return localTaskBridge.export(payload);
        return requestBrowserClick({toolId:tool.id,button:'导出此任务结果',
          message:'导出「'+tool.title+'」在本机服务保存的原任务结果？',run:()=>localTaskBridge.export(payload)});
      }
      return localTaskBridge.request(payload);
    }
    if(['ai.info','ai.generate','ai.cancel'].includes(operation)){
      if(!tool.capabilities.includes('ai.generate'))throw Object.assign(new Error('缺少 ai.generate 权限'),{code:'E_CAPABILITY'});
      if(operation==='ai.generate'&&(directExportPort===null||directExportPort!==frameExportPort))
        throw Object.assign(new Error('请直接点击发送重试'),{code:'E_USER_GESTURE_REQUIRED'});
      await assertInstalledTool(tool,revocationEpoch,'安装或授权已变更');
      assertSession(source,token);
      sidebarAI ||= createSidebarToolAIAdapter({providerRuntime,instanceId:token,
        installEpoch:revocationEpoch==null?null:String(revocationEpoch),
        assertCurrent:()=>{assertSession(source,token);if(readOnlyPreview||frameRevocationEpoch!==revocationEpoch||
          revocationEpochs[tool.id]!==revocationEpoch||!sidebarToolEnabled(enableRecords,tool.id))
          throw Object.assign(new Error('工具授权已变化'),{code:'E_TOOL_CHANGED'});},
        assertAuthorized:async()=>{await assertInstalledTool(tool,revocationEpoch,'安装或授权已变更');
          await assertSidebarToolEnabled(api,tool.id);assertSession(source,token);}});
      return sidebarAI.request(operation,payload);
    }
    if(operation==='tasks.configure'){
      if(!verifiedGesture||!directExportPort||!tool.capabilities.includes('tasks.open')||
         !tool.capabilities.includes('tasks.run')||!frame||source!==frame.contentWindow)
        throw Object.assign(new Error('请实际点击脚本的运行按钮'),{code:'E_USER_GESTURE_REQUIRED'});
      if(!payload||!Object.hasOwn(payload,'task')||Object.keys(payload).some(key=>!['task','preparationId','target'].includes(key))||
         (payload.preparationId!==undefined&&(typeof payload.preparationId!=='string'||!/^[A-Za-z0-9._:-]{1,80}$/.test(payload.preparationId))))
        throw Object.assign(new Error('任务配置参数无效'),{code:'E_SCHEMA'});
      let target;
      if(payload.target!==undefined){
        const rawTarget=payload.target;
        if(!rawTarget||typeof rawTarget!=='object'||Array.isArray(rawTarget)||
           Object.keys(rawTarget).some(key=>!['mode','url','windowId'].includes(key))||
           rawTarget.mode!=='owned'||typeof rawTarget.url!=='string'||!rawTarget.url||rawTarget.url.length>2048||
           /[\s\u0000-\u001f\u007f\\]/u.test(rawTarget.url)||
           (rawTarget.windowId!==undefined&&(!Number.isSafeInteger(rawTarget.windowId)||rawTarget.windowId<0)))
          throw Object.assign(new Error('独立网页目标参数无效'),{code:'E_SCHEMA'});
        let url;
        try{url=new URL(rawTarget.url);}catch{throw Object.assign(new Error('独立网页目标地址无效'),{code:'E_SCHEMA'});}
        if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!url.hostname||url.hostname.includes('*'))
          throw Object.assign(new Error('独立网页目标协议或主机无效'),{code:'E_SCHEMA'});
        target={mode:'owned',url:rawTarget.url,...(rawTarget.windowId!==undefined?{windowId:rawTarget.windowId}:{})};
      }
      const task=normalizeDelegatedTask(payload.task,true);
      await assertInstalledTool(tool,revocationEpoch,'任务配置期间安装或授权已变更');
      const app=await readTaskDelegationApp(api,tool.id,{allowWithoutPins:true});
      const staticPin=app.tasks.some(pin=>sameTaskPin(pin,task));
      let delegationEpoch;
      if(!staticPin){
        const scope=await foundationClient.request('readTaskDelegationScope',{
          appId:tool.id,packageHash:app.packageHash,generation:app.generation,taskId:task.taskId});
        if(scope?.state!=='active'||scope.authorized!==true||!Number.isSafeInteger(scope.epoch)||scope.epoch<1)
          throw Object.assign(new Error('未批准此固定或动态任务'),{code:'E_PERMISSION'});
        delegationEpoch=scope.epoch;
      }
      const binding={...app,instanceId:token,task,...(delegationEpoch!==undefined?{delegationEpoch}:{})};
      const assertAuthorized=async()=>{
        await assertInstalledTool(tool,revocationEpoch,'任务配置期间安装或授权已变更');
        await assertSidebarToolEnabled(api,tool.id);
        await assertTaskDelegationApp(api,binding);assertSession(source,token);
      };
      await assertAuthorized();
      if(payload.preparationId!==undefined){
        const {preparations}=await foundationClient.request('listTaskRunPreparations',{binding});
        await assertAuthorized();
        if(!preparations.some(row=>row.preparationId===payload.preparationId))
          throw Object.assign(new Error('原准备记录不属于此工具与任务'),{code:'E_PERMISSION'});
      }
      const opened=await taskWorkbench.openTaskRunSheet({task,binding,assertAuthorized,trigger:frame,
        ...(target?{target}:{}),
        ...(payload.preparationId!==undefined?{preparationId:payload.preparationId}:{})});
      // UI only: keep the original iframe mounted and never create a Run here.
      if(!opened)throw Object.assign(new Error('任务运行抽屉未打开'),{code:'E_TASK_BUSY'});
      return {opened:true};
    }
    if(TASK_DELEGATION_OPERATIONS.includes(operation)||APP_CONTROLLER_OPERATIONS.includes(operation)){
      const allowed=APP_CONTROLLER_OPERATIONS.includes(operation)
        ?tool.capabilities.includes('controllers.run')
        :operation==='tasks.list'
          ?(tool.capabilities.includes('tasks.list')||tool.capabilities.includes('tasks.run'))
          :tool.capabilities.includes('tasks.run');
      if(!frame||source!==frame.contentWindow||!runHost||!allowed)
        throw Object.assign(new Error('固定任务委托不可用'),{code:'E_CAPABILITY'});
      await assertInstalledTool(tool,revocationEpoch,'安装或授权已变更');
      assertSession(source,token);
      taskDelegationHost ||= createTaskDelegationHost({api,client:foundationClient,host:runHost,
        currentPageTarget,appId:tool.id,instanceId:token,assertInstance:()=>assertSession(source,token)});
      const response=await taskDelegationHost.request(operation,payload,{verifiedUserActivation:verifiedGesture});
      assertSession(source,token);
      return response;
    }
    // Exact product-scoped request; the Tool cannot select a Chrome tab or inject JS.
    // Host rechecks both the tool package epoch and Page Authority before delivery.
    if(operation==='sendQueue.snapshot'||operation==='sendQueue.command'){
      if(!admitsPinnedQueueTool(tool,await sidebarToolPackageHash(tool)))
        throw Object.assign(new Error('工具无权控制网页队列'),{code:'E_TOOL_CAPABILITY_REQUIRED'});
      const read=operation==='sendQueue.snapshot',command=payload?.command;
      if(read){
        if(!payload||Object.keys(payload).length!==0)
          throw Object.assign(new Error('只读队列请求格式错误'),{code:'E_SCHEMA'});
      }else{
        const expected=command==='move'?['command','id','index','instance','revision']:
          ['command','id','instance','revision'];
        if(!payload||!['pause','resume','now','edit','remove','move'].includes(command)||
          Object.keys(payload).sort().join(',')!==expected.sort().join(',')||
          typeof payload.instance!=='string'||!/^[A-Za-z0-9-]{1,128}$/.test(payload.instance)||
          typeof payload.id!=='string'||!/^q[1-9]\d{0,8}$/.test(payload.id)||
          !Number.isSafeInteger(payload.revision)||payload.revision<0||
          command==='move'&&(!Number.isInteger(payload.index)||payload.index<0||payload.index>=20))
          throw Object.assign(new Error('消息身份或队列版本无效'),{code:'E_SCHEMA'});
      }
      await assertInstalledTool(tool,revocationEpoch,'安装或授权已变更');
      assertSession(source,token);
      const selected=currentPageTarget?.capture?.();
      if(!selected||selected.origin!=='https://chatgpt.com')
        return {status:'unavailable',reason:'请先打开 ChatGPT 的实际对话'};
      const result=await foundationClient.request('sendQueueOperation',{
        operation:read?'snapshot':command,
        target:{tabId:selected.tabId,frameId:0,documentId:selected.documentId,
          expectedUrl:selected.url,expectedWindowId:selected.windowId},
        ...(read?{}:{instance:payload.instance,revision:payload.revision,
          id:payload.id,...(command==='move'?{index:payload.index}:{})})
      });
      await currentPageTarget.revalidate(selected);
      await assertSidebarToolEnabled(api,tool.id);
      await assertInstalledTool(tool,revocationEpoch,'工具请求期间身份已改变');
      assertSession(source,token);
      return {...result,target:{tabId:selected.tabId,documentId:selected.documentId,
        url:selected.url,title:selected.title}};
    }
    // Existing reviewed Side Panel Host is the only transport into the fixed
    // MV3 account service. Never trust caller-supplied grants, tab selectors,
    // gesture assertions, document identity or Cookie value payloads.
    if(operation.startsWith('cookieAccount.')){
      const action=operation.slice('cookieAccount.'.length);
      if(tool.id!=='cookie-editor'||!COOKIE_ACCOUNT_OPERATIONS.includes(action)||
         !['browser.cookies.read','browser.cookies.values','browser.cookies.write']
           .every(cap=>tool.capabilities.includes(cap))||
         !await admittedInstalledCookieTool(tool,revocationEpoch))
        throw Object.assign(new Error('当前 Cookie Editor 安装状态或账号管理能力不可用'),
          {code:'E_TOOL_RUNTIME_UNAVAILABLE'});
      const accountRead=action==='status'||COOKIE_SERVICE_READS.includes(action);
      if(!accountRead&&!verifiedGesture)
        throw Object.assign(new Error('请直接点击账号操作按钮重试'),
          {code:'E_USER_GESTURE_REQUIRED'});
      if(!payload||typeof payload!=='object'||Array.isArray(payload))
        throw Object.assign(new Error('账号操作参数无效'),{code:'E_ACCOUNT_REQUEST'});
      const fields={
        status:[],
        create:['displayName','revision'],
        rename:['alias','accountVersion','displayName','revision'],
        update:['alias','accountVersion','revision'],
        attach:['alias','accountVersion','revision'],
        delete:['alias','accountVersion','revision'],
        switch:['alias','revision'],
        setAutoEnabled:['enabled','revision'],
        setAutoRefresh:['enabled','revision'],
        allowAlias:['alias','accountVersion','enabled','revision'],
        ...COOKIE_ACCOUNT_SHARE_FIELDS,
        ...COOKIE_SERVICE_FIELDS
      }[action];
      // Description is optional for historic account clients. All other
      // caller-supplied fields remain strictly allowlisted.
      const optionalFields=(action==='create'||action==='rename')?['description']:
        COOKIE_ACCOUNT_SHARE_OPTIONAL_FIELDS[action]||[];
      if(!fields||Object.keys(payload).some(field=>
        !fields.includes(field)&&!optionalFields.includes(field))||
         fields.some(field=>!Object.hasOwn(payload,field)))
        throw Object.assign(new Error('账号操作字段不符合协议'),{code:'E_ACCOUNT_REQUEST'});
      if(['shareCreate','shareInspect','shareClaim','sharePair'].includes(action)){
        let relay;
        try{relay=new URL(action==='shareCreate'?payload.relayOrigin:payload.inviteUrl);}
        catch{throw Object.assign(Error('请输入有效 HTTPS 邀请服务地址'),{code:'E_SHARE_URL'});}
        if(relay.protocol!=='https:'||relay.username||relay.password||relay.search||relay.hash)
          throw Object.assign(Error('分享仅允许可信 HTTPS 服务'),{code:'E_SHARE_HTTPS_REQUIRED'});
        if(!await api.permissions.contains({origins:[relay.origin+'/*']})){
          await requestBrowserClick({toolId:tool.id,
            message:'允许 Cookie Editor 连接 '+relay.origin+' 以分享邀请、配对公钥或加密会话快照？明文 Cookie 不会发送给分享服务。',
            button:'允许连接此分享服务',run:async()=>{
              if(!await api.permissions.request({origins:[relay.origin+'/*']}))
                throw Object.assign(Error('未允许连接分享服务'),{code:'E_SHARE_PERMISSION_REQUIRED'});
            }});
          assertSession(source,token);
          await assertInstalledTool(tool,revocationEpoch,'分享期间安装身份已改变');
        }
      }
      const origin=websiteOrigin(currentPageTarget?.snapshot?.url);
      if(!origin)throw Object.assign(new Error('当前没有活动的 HTTP(S) 网站'),
        {code:'E_DOCUMENT_CHANGED'});
      const data={origin,...Object.fromEntries(fields.map(field=>[field,payload[field]])),
        ...Object.fromEntries(optionalFields.filter(field=>Object.hasOwn(payload,field))
          .map(field=>[field,payload[field]]))};
      if(['status','create','update','attach','switch','shareClaim','sharePair','shareDeliver','serviceAssociate','serviceCommitAssociation','serviceOpenManagement'].includes(action)||
        action==='shareCreate'&&payload.mode==='session'){
        const {captured,document}=captureCookieImportDocument('账号');
        await currentPageTarget.revalidate(captured);
        assertSession(source,token);
        if(document.origin!==origin)
          throw Object.assign(new Error('账号目标网站已变化'),{code:'E_DOCUMENT_CHANGED'});
        data.document=document;
      }
      assertSession(source,token);
      const packageHash=await sidebarToolPackageHash(tool);
      const response=await api.runtime.sendMessage({
        protocol:COOKIE_ACCOUNT_PROTOCOL,toolId:tool.id,operation:action,
        payload:data,packageHash,installEpoch:revocationEpoch,
        trustedClick:!accountRead&&verifiedGesture
      });
      if(!response?.ok)
        throw Object.assign(new Error(response?.error?.message||'可信账号服务未确认操作'),
          {code:response?.error?.code||'E_ACCOUNT_HOST'});
      assertSession(source,token);
      return Object.hasOwn(COOKIE_SERVICE_FIELDS,action)
        ?presentCookieServiceState(response.data):response.data;
    }
    if(operation==='analytics.report'){
      // Legacy portable tool UI may only self-report its own bounded copy success.
      // It cannot claim host lifecycle, storage commits or another tool's event.
      if(tool.id!=='prompt-shortcuts'||payload?.event!=='prompt.copied'||
         Object.keys(payload||{}).sort().join(',')!=='event')
        throw Object.assign(new Error('Unsupported analytics report'),{code:'E_TOOL_SCHEMA'});
      reportAnalytics('event.tool_report','prompt.copied',tool.id,'sidepanel');
      return {reported:true}; // Never a server-ingestion receipt.
    }
    // The trusted parent samples browser userActivation synchronously on the
    // original sandbox message. No untrusted argument can claim a gesture.
    if(operation==='cookieEditor.export.begin'){
      if(!verifiedGesture)throw Object.assign(new Error('请重新点击复制或下载'),{code:'E_USER_GESTURE_REQUIRED'});
      if(!payload||Object.keys(payload).sort().join(',')!=='method,url'||
         !['copy','download'].includes(payload.method)||typeof payload.url!=='string'||
         !tool.capabilities.includes('user.export'))
        throw Object.assign(new Error('无效的 Cookie 导出操作'),{code:'E_SCHEMA'});
      const origin=websiteOrigin(payload.url);
      if(!origin||websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||
         cookieSiteRecord(tool,origin)?.read!==true)
        throw Object.assign(new Error('请先授权当前网站 Cookie'),{code:'E_SITE_GRANT_REQUIRED'});
      const grantEpoch=exportClick?.grantEpoch;
      assertCookieExportDocument(exportClick);
      if(cookieSiteRecord(tool,origin)?.grantEpoch!==grantEpoch)
        throw Object.assign(new Error('点击时的导出授权已变化'),{code:'E_DOCUMENT_CHANGED'});
      if(!await admittedInstalledCookieTool(tool,revocationEpoch))
        throw Object.assign(new Error('当前 Cookie Editor 安装状态不可用，无法导出'),{code:'E_TOOL_RUNTIME_UNAVAILABLE'});
      assertSession(source,token);
      assertCookieExportDocument(exportClick);
      if(websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||cookieSiteRecord(tool,origin)?.read!==true||
         cookieSiteRecord(tool,origin)?.grantEpoch!==grantEpoch)
        throw Object.assign(new Error('网站或授权已变化'),{code:'E_DOCUMENT_CHANGED'});
      return cookieExportGate.start({owner:cookieImportOwner(tool,token,revocationEpoch),origin,
        grantEpoch,document:exportClick?.document,
        operation:payload.method==='copy'?'browser.clipboard.writeText':'browser.downloads.text',
        verifiedUserActivation:verifiedGesture});
    }
    if(operation==='cookieEditor.export.finish'){
      if(!payload||Object.keys(payload).join(',')!=='ref'||!Number.isSafeInteger(payload.ref)||payload.ref<1)
        throw Object.assign(new Error('无效的导出会话'),{code:'E_SCHEMA'});
      return cookieExportGate.close(cookieImportOwner(tool,token,revocationEpoch),payload.ref);
    }
    if(operation==='cookieEditor.import.begin'){
      if(!verifiedGesture)
        throw Object.assign(new Error('请通过导入按钮重新选择文件或提交文本'),
          {code:'E_USER_GESTURE_REQUIRED'});
      if(!payload||Object.keys(payload).join(',')!=='url'||
         typeof payload.url!=='string'||!tool.capabilities.includes('browser.cookies.write'))
        throw Object.assign(new Error('无效的 Cookie 导入操作'),{code:'E_SCHEMA'});
      const origin=websiteOrigin(payload.url);
      if(!origin||websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||
         !canImportCookieWrite(tool,origin,importAdmission?.cookiePageImportGrant))
        throw Object.assign(new Error('请先在当前网站授权 Cookie 写入'),
          {code:'E_SITE_GRANT_REQUIRED'});
      if(!await admittedInstalledCookieTool(tool,revocationEpoch))
        throw Object.assign(new Error('当前 Cookie Editor 安装状态不可用，无法导入'),
          {code:'E_TOOL_RUNTIME_UNAVAILABLE'});
      assertSession(source,token);
      if(websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||
         !canImportCookieWrite(tool,origin,importAdmission?.cookiePageImportGrant))
        throw Object.assign(new Error('网站或授权已变化'),{code:'E_DOCUMENT_CHANGED'});
      const {captured,document}=captureCookieImportDocument();
      await currentPageTarget.revalidate(captured);
      assertSession(source,token);
      if(document.origin!==origin)throw Object.assign(
        new Error('原始 Chrome 页面已变化'),{code:'E_DOCUMENT_CHANGED'});
      importAdmission?.check();
      return importGate.start({owner:cookieImportOwner(tool,token,revocationEpoch),
        origin,document,verifiedUserActivation:verifiedGesture,multiOrigin:importGate===cookieImportGate,startedAt:importAdmission?.startedAt});
    }
    if(operation==='cookieEditor.import.finish'){
      if(!payload||Object.keys(payload).join(',')!=='ref'||
         !Number.isSafeInteger(payload.ref)||payload.ref<1)
        throw Object.assign(new Error('无效的导入会话'),{code:'E_SCHEMA'});
      return importGate.close(cookieImportOwner(tool,token,revocationEpoch),payload.ref);
    }
    // A single Save click admits one named/path-scoped write, never removal,
    // bulk import, cleanup, or unreviewed tools.
    if(operation==='cookieEditor.clear.begin'){
      if(!verifiedGesture)
        throw Object.assign(new Error('请在清理预览中重新点击确认'),{code:'E_USER_GESTURE_REQUIRED'});
      if(tool.id!=='cookie-editor'||!tool.capabilities.includes('browser.cookies.clear')||
        !payload||!['expectedCount,previewRef,url','expectedCount,previewRef,scope,url'].includes(Object.keys(payload).sort().join(','))||
        typeof payload.url!=='string'||typeof payload.previewRef!=='string'||
        !Number.isSafeInteger(payload.expectedCount))
        throw Object.assign(new Error('无效的 Cookie 清理确认'),{code:'E_SCHEMA'});
      const origin=websiteOrigin(payload.url),grant=cookieSiteRecord(tool,origin);
      if(!origin||websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||
        grant?.clear!==true||!grant.grantEpoch)
        throw Object.assign(new Error('当前网页没有已确认的 Cookie 清理授权'),
          {code:'E_SITE_GRANT_REQUIRED'});
      // Never infer this privileged single-click privilege from a same-ID
      // custom package or sandbox assertion about its own confirmation UI.
      if(!await admittedInstalledCookieTool(tool,revocationEpoch))
        throw Object.assign(new Error('当前安装包未通过官方清理资格核验，请安装正式 Cookie Editor'),
          {code:'E_TOOL_RUNTIME_UNAVAILABLE'});
      assertSession(source,token);
      const {captured,document}=captureCookieImportDocument('清理');
      await currentPageTarget.revalidate(captured);
      assertSession(source,token);
      if(document.origin!==origin||
        cookieSiteRecord(tool,origin)?.grantEpoch!==grant.grantEpoch)
        throw Object.assign(new Error('清理预览期间网站或授权已改变'),{code:'E_DOCUMENT_CHANGED'});
      return cookieClearGate.start({owner:cookieImportOwner(tool,token,revocationEpoch),
        url:payload.url,previewRef:payload.previewRef,expectedCount:payload.expectedCount,scope:payload.scope,
        grantEpoch:grant.grantEpoch,document,verifiedUserActivation:verifiedGesture});
    }
    if(operation==='cookieEditor.clear.finish'){
      if(!payload||Object.keys(payload).join(',')!=='ref'||
        !Number.isSafeInteger(payload.ref)||payload.ref<1)
        throw Object.assign(new Error('无效的清理确认会话'),{code:'E_SCHEMA'});
      return cookieClearGate.close(cookieImportOwner(tool,token,revocationEpoch),payload.ref);
    }
    if(operation==='cookieEditor.write.begin'){
      if(!verifiedGesture)
        throw Object.assign(new Error('请重新点击保存 Cookie'),{code:'E_USER_GESTURE_REQUIRED'});
      const writeAction=payload?.action??'set';
      if(!payload||!['set','remove'].includes(writeAction)||
         !(['name,path,url','name,path,renameFrom,url'].includes(Object.keys(payload).sort().join(','))
           &&writeAction==='set'||writeAction==='remove'&&
           Object.keys(payload).sort().join(',')==='action,name,path,url')||
         typeof payload.url!=='string'||typeof payload.name!=='string'||
         typeof payload.path!=='string'||!tool.capabilities.includes('browser.cookies.write')||
         (payload.renameFrom!==undefined&&
           (typeof payload.renameFrom!=='string'||!payload.renameFrom||
            payload.renameFrom===payload.name)))
        throw Object.assign(new Error('无效的 Cookie 保存操作'),{code:'E_SCHEMA'});
      const origin=websiteOrigin(payload.url);
      if(!origin||websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||
         cookieSiteRecord(tool,origin)?.write!==true)
        throw Object.assign(new Error('请先授权当前网站写入 Cookie'),{code:'E_SITE_GRANT_REQUIRED'});
      if(!await admittedInstalledCookieTool(tool,revocationEpoch))
        throw Object.assign(new Error('当前 Cookie Editor 安装状态不可用，无法保存'),{code:'E_TOOL_RUNTIME_UNAVAILABLE'});
      assertSession(source,token);
      if(websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||
         cookieSiteRecord(tool,origin)?.write!==true)
        throw Object.assign(new Error('网站或授权已变化'),{code:'E_DOCUMENT_CHANGED'});
      return cookieWriteGate.start({owner:cookieImportOwner(tool,token,revocationEpoch),
        origin,name:payload.name,path:payload.path,action:writeAction,
        renameFrom:payload.renameFrom??null,verifiedUserActivation:verifiedGesture});
    }
    if(operation==='cookieEditor.write.finish'){
      if(!payload||Object.keys(payload).join(',')!=='ref'||
         !Number.isSafeInteger(payload.ref)||payload.ref<1)
        throw Object.assign(new Error('无效的保存会话'),{code:'E_SCHEMA'});
      return cookieWriteGate.close(cookieImportOwner(tool,token,revocationEpoch),payload.ref);
    }
    // Browser SDK requests use the same sandbox instance and installation
    // check, but cross the trusted Chrome host without acquiring a UI lock
    // that would deadlock the host's existing per-tool Web Lock.
    if(operation.startsWith('browser.')){
      const checked=normalizeBrowserOperation(operation,payload);
      const browserExport=isBrowserTextExport(operation);
      const isDiscovery=['browser.capabilities.list','browser.capabilities.getStatus'].includes(operation);
      if(!isDiscovery&&(!browserOperation(operation)||!browserOperation(operation).requiredCapabilities.every(cap=>tool.capabilities.includes(cap))))
        throw Object.assign(new Error('此工具没有获准浏览器能力'),{code:'E_TOOL_CAPABILITY_REQUIRED'});
      const owned=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
      if(!requireCompleteInstalledSidebarTools(owned).some(row=>samePackage(row,tool)))
        throw Object.assign(new Error('工具已更新或卸载'),{code:'E_TOOL_CHANGED'});
      const epochs=(await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]||{};
      if((epochs[tool.id]??null)!==revocationEpoch)
        throw Object.assign(new Error('当前工具实例已撤销'),{code:'E_TOOL_CHANGED'});
      assertSession(source,token);
      const hostInstanceId=new URL(globalThis.location.href).searchParams.get('hostInstanceId');
      const packageHash=await sidebarToolPackageHash(tool);
      assertSession(source,token);
      let importBatchOwner=null,importBatchRef=null,writeIntentOwner=null,writeIntentRef=null,
        clearIntentOwner=null,cookieExportContext=null;
      const envelope={protocol:BROWSER_HOST_PROTOCOL,kind:'tool',
        operation,args:payload||{},toolId:tool.id,toolVersion:tool.version,
        installEpoch:revocationEpoch,packageHash,toolInstance:token,hostInstanceId};
      if(operation==='browser.tabs.create'&&tool.id===MEDIA_ID&&tool.capabilities.includes(MEDIA_CAPABILITY)&&
         getDisplaySurface()==='sidebar'){
        const current=()=>sameInstance(source,token)&&active===tool&&visible&&!readOnlyPreview&&
          frameRevocationEpoch===revocationEpoch&&sidebarToolEnabled(enableRecords,tool.id);
        await requireVideoTabCreateSite({url:checked.url,tool,consent:pageConsent,requestBrowserClick,
          assertCurrent:()=>{
            if(!current())throw Object.assign(new Error('工具界面或安装已变化'),{code:'E_TOOL_CHANGED'});
          },report:(message,problem)=>{
            if(!current())return;
            if(problem)view.showToast(message,{type:'error',position:'bottom-center'});
            else successNotice(message);
          }});
      }
      const exactCookieClear=operation==='browser.cookies.clearSite'&&payload?.scope==='site-exact-host';
      // Exact clear previews and partition reads follow this panel's window.
      // Build this proof here; sandbox arguments cannot select a window or tab.
      if((exactCookieClear&&payload.preview===true)||((operation==='browser.cookies.getPartitionKey'||
          operation==='browser.cookies.getAllPage'&&payload?.scope==='site-exact-host'||
          ['browser.cookies.get','browser.cookies.getAll','browser.cookies.getAllPage'].includes(operation)&&payload?.partitionKey)&&
         websiteOrigin(currentPageTarget?.snapshot?.url)===websiteOrigin(payload?.url))){
        const {document}=captureCookieImportDocument(exactCookieClear?'清理':'读取');
        envelope.cookieReadDocument=document;
      }
      if(['browser.siteBudget.getStatus','browser.siteBudget.setPolicy'].includes(operation)){
        // Reuse the original SDK Tool Host + installation hash/epoch envelope.
        // No untrusted JavaScript enters the fixed background service.
        const v3=tool.backgroundPolicy?.kind==='site-budget.v3';
        const desired=v3?payload?.desiredPolicy:payload;
        if(operation==='browser.siteBudget.setPolicy'&&desired?.enabled&&
           !await api.permissions.contains({permissions:['idle']})){
          const approved=await requestBrowserClick({toolId:tool.id,
            message:'「'+tool.title+'」需要 Chrome 空闲检测权限，才能计量已审阅网站的实际前台时间。',
            button:'批准空闲检测',run:event=>{
              assertSession(source,token);
              if(!event?.isTrusted)throw Object.assign(new Error('需要真实用户点击'),
                {code:'E_USER_GESTURE_REQUIRED'});
              // The first native call is made synchronously inside the click.
              return api.permissions.request({permissions:['idle']});
            }});
          if(approved!==true)throw Object.assign(new Error('Chrome 空闲检测权限尚未批准'),
            {code:'E_CHROME_PERMISSION_REQUIRED'});
          assertSession(source,token);
        }
        if(operation==='browser.siteBudget.setPolicy'&&v3){
          // Normal quota edits reuse the explicit app UI Save action. A real
          // trusted confirmation is reserved for an expanded blocking scope.
          const prior=await api.runtime.sendMessage({protocol:MANAGED_SITE_BUDGET_PROTOCOL,
            toolId:tool.id,operation:'getStatus',args:{},packageHash,installEpoch:revocationEpoch});
          if(!prior?.ok||prior.data?.kind!=='site-budget.v3')
            throw Object.assign(new Error('请先读取有效的 v3 后台状态'),
              {code:prior?.error?.code||'E_SITE_BUDGET'});
          if(prior.data.desiredPolicyRev!==payload.expectedRev)
            throw Object.assign(new Error('策略已经变化，请刷新后重试'),
              {code:'E_STORAGE_CONFLICT'});
          const old=prior.data.desiredPolicy;
          const scopes=(await api.storage.local.get(MANAGED_SITE_REVIEWED_SCOPE_STORE))
            [MANAGED_SITE_REVIEWED_SCOPE_STORE];
          const scopeNeeded=desired.enabled&&!reviewedManagedSiteScopeCovers(
            scopes,tool.id,revocationEpoch,packageHash,desired);
          // Changes to an existing limit or weekly time window are normal app
          // edits, not repeated browser permission prompts. A new permanent
          // restriction or removal of a previous whitelist is an escalation.
          const priorSites=new Map(old.sites.map(site=>[site.host,site]));
          const escalating=desired.enabled&&(
            desired.sites.some(site=>site.enabled&&
              site.conditions.some(condition=>condition.type==='constant-deny'&&
                !priorSites.get(site.host)?.conditions?.some(oldItem=>oldItem.type==='constant-deny')))||
            old.whitelist.some(white=>!desired.whitelist.includes(white)));
          if(scopeNeeded||escalating){
            const sites=desired.sites.filter(site=>site.enabled).map(site=>site.host);
            const origins=managedSiteV3RequiredOrigins(desired);
            const chromeHasOrigins=!origins.length||await api.permissions.contains({origins});
            const confirmed=await requestBrowserClick({toolId:tool.id,
              message:'「'+tool.title+'」将对以下网站'+
                (scopeNeeded?'申请独立于 Chrome 扩展权限的网站限制授权':'扩大限制方式')+
                '：'+(sites.join('、')||'已配置网站')+'。关闭界面后仍继续生效。',
              button:scopeNeeded?'批准网站限制':'确认限制扩大',run:event=>{
                assertSession(source,token);
                if(!event?.isTrusted)throw Object.assign(new Error('需要真实点击'),
                  {code:'E_USER_GESTURE_REQUIRED'});
                // Native permission requests MUST be the first API call in
                // the genuine user gesture; <all_urls> never grants app scope.
                return chromeHasOrigins||!origins.length?true:api.permissions.request({origins});
              }});
            if(confirmed!==true)
              throw Object.assign(new Error('未批准扩大网站限制范围'),
                {code:'E_USER_APPROVAL_REQUIRED'});
            assertSession(source,token);
            if(origins.length&&!await api.permissions.contains({origins}))
              throw Object.assign(new Error('Chrome 未批准所选网站访问范围'),
                {code:'E_CHROME_PERMISSION_REQUIRED'});
            if(scopeNeeded){
              await assertManagedSiteToolLease(api,{toolId:tool.id,
                capability:MANAGED_SITE_BUDGET_CAPABILITY,packageHash,
                installEpoch:revocationEpoch,hashPackage:sidebarToolPackageHash});
              const locks=globalThis.navigator?.locks;
              if(!locks?.request)throw Object.assign(new Error('缺少可信网站授权存储锁'),
                {code:'E_TOOL_LOCK'});
              await locks.request('opendesk.browser:managed-site-site-grants',async()=>{
                assertSession(source,token);
                // The previous admission ran before a user confirmation.
                // Installer may have rotated the package/epoch in that gap:
                // recheck the live installed owner UNDER the grant write lock
                // so a stale dialog cannot overwrite a migrated site's review.
                await assertManagedSiteToolLease(api,{toolId:tool.id,
                  capability:MANAGED_SITE_BUDGET_CAPABILITY,packageHash,
                  installEpoch:revocationEpoch,hashPackage:sidebarToolPackageHash});
                assertSession(source,token);
                const current=(await api.storage.local.get(MANAGED_SITE_REVIEWED_SCOPE_STORE))
                  [MANAGED_SITE_REVIEWED_SCOPE_STORE];
                const next=extendReviewedManagedSiteScopes(current,{
                  id:tool.id,installEpoch:revocationEpoch,packageHash,policy:desired});
                await writeVerifiedLocalValue(api,MANAGED_SITE_REVIEWED_SCOPE_STORE,next,current,
                  '已审阅的网站限制范围');
              });
              assertSession(source,token);
            }
          }
        }
        if(operation==='browser.siteBudget.setPolicy'&&!v3){
          const sites=payload.sites.join('、')||'无';
          const approved=await requestBrowserClick({toolId:tool.id,
            message:'「'+tool.title+'」请求'+(payload.enabled?'启用':'停用')+
              '网站预算。网站：'+sites+'；每日额度 '+payload.dailyMinutes+
              ' 分钟；固定时段 '+(payload.schedule.enabled?'开启':'关闭')+
              '。策略经确认后在后台运行，关闭侧边栏不会停止。',
            button:'确认预算策略',run:event=>{
              assertSession(source,token);
              if(!event?.isTrusted)throw Object.assign(new Error('请点击可信操作按钮'),
                {code:'E_USER_GESTURE_REQUIRED'});
              return true;
            }});
          if(approved!==true)throw Object.assign(new Error('未批准本次网站预算策略变更'),
            {code:'E_USER_APPROVAL_REQUIRED'});
          assertSession(source,token);
        }
        let response;
        try{
          response=await api.runtime.sendMessage({protocol:MANAGED_SITE_BUDGET_PROTOCOL,
            toolId:tool.id,operation:operation.split('.').at(-1),
            args:payload||{},packageHash,installEpoch:revocationEpoch});
        }catch{throw Object.assign(new Error('后台结果无法确认；请先读取状态，不要重复提交'),
          {code:'E_OUTCOME_UNKNOWN'});}
        assertSession(source,token);
        if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'预算 Worker 拒绝操作'),
          {code:response?.error?.code||'E_SITE_BUDGET'});
        return response.data;
      }
      if(operation==='browser.fingerprint.apply'){
        // Chrome debugger is an extension-level install permission, not a
        // site permission or dynamically requestable optional permission.
        if(!await api.permissions.contains({permissions:['debugger']}))
          throw Object.assign(new Error('请在 Chrome 原生安装/升级审阅中批准调试权限'),
            {code:'E_CHROME_PERMISSION_REQUIRED'});
        const captured=currentPageTarget.capture();
        await currentPageTarget.revalidate(captured);assertSession(source,token);
        const origin=captured.origin;
        const consent=async enabled=>{
          const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
            operation:'browser.fingerprint.controlConsent',hostInstanceId,
            toolId:tool.id,toolVersion:tool.version,toolInstance:token,
            installEpoch:revocationEpoch,packageHash,origin,
            ...(enabled===undefined?{}:{enabled}),
            document:{tabId:captured.tabId,windowId:captured.windowId,
              documentId:captured.documentId,url:captured.url,origin,
              title:String(captured.title||'').slice(0,512)}});
          assertSession(source,token);
          if(!response?.ok)throw Object.assign(new Error(response?.error?.message||
            '可信 Host 未批准当前网页环境模拟'),{code:response?.error?.code||'E_PERMISSION'});
          return response.data;
        };
        if((await consent()).enabled!==true){
          await requestBrowserClick({toolId:tool.id,button:'允许当前网站环境模拟',
            message:'「'+tool.title+'」请求在当前网页 '+origin+
              ' 使用 Chrome 调试接口修改 UA、语言、时区及视口。仅当前 Tab；可停止恢复；' +
              '定位、网络请求头和公网 IP 不保证验证。Chrome 可能显示原生调试提示。',
            run:async event=>{
              if(!event?.isTrusted)throw Object.assign(new Error('请实际点击可信授权按钮'),
                {code:'E_USER_GESTURE_REQUIRED'});
              await currentPageTarget.revalidate(captured);assertSession(source,token);
              return consent(true);
            }});
          // Consent alone has NO CDP effect; it revokes old opaque refs.
          // The original apply flow may fetch a fresh ref once and continue.
          throw Object.assign(new Error('授权已记录，请重新取得当前文档引用'),
            {code:'E_SITE_GRANT_UPDATED'});
        }
      }
      if(operation==='browser.page.readEnvironment'){
        const captured=currentPageTarget.capture();
        await currentPageTarget.revalidate(captured);assertSession(source,token);
        const origin=captured.origin;
        const consent=async enabled=>{
          const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
            operation:'browser.page.environmentConsent',hostInstanceId,toolId:tool.id,
            toolVersion:tool.version,toolInstance:token,installEpoch:revocationEpoch,packageHash,
            origin,...(enabled===undefined?{}:{enabled}),
            document:{tabId:captured.tabId,windowId:captured.windowId,documentId:captured.documentId,
              url:captured.url,origin,title:String(captured.title||'').slice(0,512)}});
          assertSession(source,token);
          if(!response?.ok)throw Object.assign(new Error('网页环境读取授权不可用'),
            {code:response?.error?.code||'E_PERMISSION'});
          return response.data;
        };
        if((await consent()).enabled!==true){
          await requestBrowserClick({toolId:tool.id,button:'允许此网站只读检测',
            message:'「'+tool.title+'」请求读取 '+origin+' 的 UA、语言、时区、视口、屏幕尺寸与像素比。仅当前顶层网页，不修改环境。此安装在该网站复用此授权；可在 Chrome 网站权限或停用/卸载应用时撤销。',
            run:async event=>{
              if(!event?.isTrusted)throw Object.assign(new Error('需要真实用户点击'),{code:'E_USER_GESTURE_REQUIRED'});
              await currentPageTarget.revalidate(captured);assertSession(source,token);
              return consent(true);
            }});
          // Grant changes revoke old document refs. The caller may re-read the
          // current context once; never relabel an old receipt with new refs.
          throw Object.assign(new Error('网站已授权，请获取新的当前文档引用'),{code:'E_SITE_GRANT_UPDATED'});
        }
      }
      if(operation==='browser.page.getContext'){
        const target=currentPageTarget?.snapshot;
        if(target?.status!=='available')return {status:'unavailable',
          message:String(target?.message||'当前没有可用的普通网页').slice(0,250)};
        const captured=currentPageTarget.capture();
        await currentPageTarget.revalidate(captured);
        assertSession(source,token);
        const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,
          kind:'host',operation,hostInstanceId,toolId:tool.id,toolVersion:tool.version,
          toolInstance:token,installEpoch:revocationEpoch,packageHash,
          document:{tabId:captured.tabId,windowId:captured.windowId,
            documentId:captured.documentId,url:captured.url,origin:captured.origin,
            title:String(captured.title||'').slice(0,512)}});
        assertSession(source,token);
        if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'当前页引用验证失败'),
          {code:response?.error?.code||'E_DOCUMENT_STALE'});
        return response.data;
      }
      if(operation==='browser.scheduler.create'&&payload.service==='background'){
        if(!tool.background)throw Object.assign(new Error('当前应用没有已安装的后台入口'),{code:'E_CAPABILITY'});
        const schedulerIntent={kind:'trusted-app-service-schedule-intent-v1',request:payload};
        envelope.approvalRef=await requestBrowserClick({toolId:tool.id,button:'创建后台计划',
          message:'「'+tool.title+'」请求在侧边栏关闭后运行自己的后台计算，'+payload.schedule.kind+' '+payload.schedule.expression+'。仅可访问本应用已授权的数据；Chrome 退出后不会执行。源码 '+tool.background.sha256.slice(0,12)+'。',
          run:async()=>{
            assertSession(source,token);
            const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',operation:'browser.intent.confirm',
              toolId:tool.id,toolVersion:tool.version,installEpoch:revocationEpoch,packageHash,hostInstanceId,toolInstance:token,
              targetOperation:operation,targetArgs:payload,schedulerIntent});
            if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'后台计划批准失败'),{code:response?.error?.code||'E_BROWSER'});
            return response.data.approvalRef;
          }});
        assertSession(source,token);
      }
      if(operation==='browser.scheduler.create'&&payload.service!=='background'){
        if(!foundationClient?.request||!currentPageTarget?.capture||!currentPageTarget?.revalidate)
          throw Object.assign(new Error('现有任务与当前网页服务不可用'),{code:'E_SERVICE_UNSUPPORTED'});
        const selected=currentPageTarget.capture();
        const resolved=await foundationClient.request('resolveInstalledTask',{taskId:payload.taskId});
        if(String(resolved.revision)!==payload.revision)
          throw Object.assign(new Error('请指定已安装的固定任务 Revision'),{code:'E_TOOL_CHANGED'});
        requireLegacyTaskParams(resolved.manifest);
        const params={};
        validateTaskParams(resolved.manifest.paramsSchema,params);
        const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;
        const timing=scheduleSpecFromExpression(payload.schedule,timezone);
        const schedulerIntent={kind:'trusted-scheduler-create-intent-v1',request:payload,
          task:{taskId:resolved.taskId,version:resolved.version,manifestHash:resolved.manifestHash,
            sourceHash:resolved.contentHash,installationId:resolved.installationId,generation:resolved.generation,
            revision:resolved.revision,targetUrl:selected.url,params},
          schedule:{title:(tool.title+' · '+resolved.manifest.title).slice(0,80),timezone,...timing,
            misfirePolicy:'skip',startDeadlineMs:60000,openIfMissing:false,paused:false}};
        await currentPageTarget.revalidate(selected);
        assertSession(source,token);
        envelope.approvalRef=await requestBrowserClick({toolId:tool.id,button:'创建此计划',
          message:'「'+tool.title+'」请求定时执行 '+resolved.manifest.title+' · v'+resolved.version+
            ' / Revision '+payload.revision+'，网站 '+selected.url+'，'+payload.schedule.kind+' '+
            payload.schedule.expression+'（'+timezone+'），源码 '+resolved.contentHash.slice(0,12)+
            '。使用此任务的空参数，网页与可见运行宿主就绪时执行；以后无需 AI。',
          run:async()=>{
            assertSession(source,token);
            const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
              operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,installEpoch:revocationEpoch,
              hostInstanceId,toolInstance:token,targetOperation:operation,targetArgs:payload,schedulerIntent,
              document:{tabId:selected.tabId,windowId:selected.windowId,documentId:selected.documentId,
                url:selected.url,origin:selected.origin}});
            if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'计划授权未确认'),
              {code:response?.error?.code||'E_BROWSER'});
            return response.data.approvalRef;
          }});
        assertSession(source,token);
      }
      if(browserExport){
        // The private click channel and site-bound Cookie gate both reuse the
        // existing one-use intent. Other callers keep visible review.
        const label=operation==='browser.clipboard.writeText'?'复制文本到剪贴板':/\.csv$/i.test(payload?.filename)?'导出 CSV 文件':'导出文本文件';
        const origin=websiteOrigin(currentPageTarget?.snapshot?.url);
        const grantEpoch=cookieSiteRecord(tool,origin)?.grantEpoch;
        const document={...currentPageTarget?.snapshot};
        const cookieDirect=cookieExportGate.consume({owner:cookieImportOwner(tool,token,revocationEpoch),origin,operation,grantEpoch,document});
        if(cookieDirect)cookieExportContext={origin,grantEpoch,document,generation:cookieExportGate.generation};
        // Cookie-capable tools retain their existing site/grant-bound export
        // gate. A generic click must not replace that sensitive-data contract.
        const clickDirect=directExportPort!==null&&!tool.capabilities.some(cap=>cap.startsWith('browser.cookies.'));
        const direct=cookieDirect||clickDirect;
        const approve=async event=>{
            if(!direct&&!event?.isTrusted)throw Object.assign(new Error('需要真实用户点击'),{code:'E_USER_GESTURE_REQUIRED'});
            assertSession(source,token);
            if(clickDirect&&directExportPort!==frameExportPort)
              throw Object.assign(new Error('导出界面已关闭'),{code:'E_TOOL_CHANGED'});
            if(cookieDirect&&(!await admittedInstalledCookieTool(tool,revocationEpoch)||
               websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||cookieSiteRecord(tool,origin)?.read!==true))
              throw Object.assign(new Error('导出授权已变化'),{code:'E_TOOL_CHANGED'});
            assertCookieExportDocument(cookieExportContext);
            const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
              operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
              installEpoch:revocationEpoch,packageHash,toolInstance:token,hostInstanceId,
              targetOperation:operation,targetArgs:payload||{}});
            if(!approval?.ok)throw Object.assign(new Error(approval?.error?.message||'Browser Host denied export'),{
              code:approval?.error?.code||'E_BROWSER'});
            return approval.data.approvalRef;
          };
        envelope.approvalRef=direct?await approve():await requestBrowserClick({toolId:tool.id,
          message:'「'+tool.title+'」请求'+label+'。仅允许本次操作。',
          button:'允许本次导出',run:approve});
        assertSession(source,token);
      }
      if(operation==='browser.sidePanel.openSelf'){
        const preflight=await api.runtime.sendMessage(envelope);
        if(!preflight?.ok||preflight.data?.requiresVisibleUserClick!==true)
          throw Object.assign(new Error(preflight?.error?.message||'Side Panel Host denied'),
            {code:preflight?.error?.code||'E_BROWSER'});
        const windowInfo=await api.windows.getCurrent();
        const coordinator=createSidePanelOpenCoordinator({api,
          isCurrent:()=>sameInstance(source,token)&&active?.id===tool.id&&
            !readOnlyPreview&&!busy&&sidebarToolEnabled(enableRecords,tool.id)&&
            (revocationEpochs[tool.id]??null)===revocationEpoch,
          authorize:async()=>{
          assertSession(source,token);
          await assertSidebarToolEnabled(api,tool.id);
          const saved=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
          const epochs=(await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]||{};
          return requireCompleteInstalledSidebarTools(saved).some(row=>samePackage(row,tool))&&
            (epochs[tool.id]??null)===revocationEpoch;
        }});
        const prepared=await coordinator.prepare({toolId:tool.id,hostInstanceId,windowId:windowInfo?.id});
        try{return await requestBrowserClick({toolId:tool.id,
          message:'「'+tool.title+'」请求打开 OpenDesk 自己的侧边栏。仅此一次。',
          button:'打开侧边栏',run:event=>coordinator.confirm(prepared.requestRef,event)});
        }finally{coordinator.dispose();}
      }
      if(operation==='browser.network.request'){
        // Installation already approved network access. Ask only when Chrome
        // actually lacks access to this host, never for each HTTP method/body.
        try{
          const origins=[permissionPattern(payload.url)];
          if(!await api.permissions.contains({origins})){
            assertSession(source,token);
            await requestBrowserClick({toolId:tool.id,button:'允许访问此服务',
              message:'「'+tool.title+'」需要访问 '+new URL(payload.url).origin+'。允许后无需逐次确认 HTTP 请求。',
              run:async event=>{
                if(!event?.isTrusted)throw Object.assign(new Error('需要用户真实点击'),{code:'E_USER_GESTURE_REQUIRED'});
                assertSession(source,token);
                const request=api.permissions.request({origins});
                if(await request!==true)throw Object.assign(new Error('未获网站访问权限'),{code:'E_CHROME_PERMISSION_REQUIRED'});
              }});
          }
          assertSession(source,token);
        }catch{
          // Only this pre-RPC boundary can prove the request was not sent.
          throw Object.assign(new Error('HTTP request was not submitted'),{code:'E_NETWORK_NOT_SUBMITTED'});
        }
      }
      if(['browser.tabs.create','browser.tabs.activateOwned','browser.tabs.pinOwned','browser.tabs.reloadOwned','browser.tabs.navigateOwned','browser.tabs.removeOwned',
        'browser.network.observe.start','browser.network.observe.export',
        'browser.screenshot.captureVisible','browser.downloads.download','browser.downloads.cancelOwned','browser.bookmarks.createOwned','browser.bookmarks.removeOwned','browser.bookmarks.create','browser.bookmarks.update','browser.bookmarks.move','browser.bookmarks.remove','browser.bookmarks.removeTree','browser.storage.local.clear',
        'browser.proxy.managed.requestEnable','browser.proxy.managed.requestDisable'].includes(operation)){
        const needsReview=browserOperation(operation).requiresUserGesture;
        let requestBookmarkPermission;
        // Prepare outside the click; request Chrome permission synchronously
        // inside it. Destructive actions reuse their existing review click.
        if(['browser.bookmarks.createOwned','browser.bookmarks.removeOwned'].includes(operation)){
          const consent=createToolPermissionConsent({api});
          const prepared=await consent.prepare({toolId:tool.id,toolVersion:tool.version,
            packageHash,installEpoch:revocationEpoch,capability:'browser.bookmarks',
            ...(operation==='browser.bookmarks.createOwned'?{origin:new URL(payload.url).origin}:{})});
          assertSession(source,token);
          if(!prepared.granted){
            const contexts=await api.runtime.getContexts({contextTypes:['SIDE_PANEL'],documentUrls:[globalThis.location.href]});
            if(contexts.length!==1||!contexts[0].documentId)
              throw Object.assign(new Error('请在真实 Side Panel 中授权书签权限'),{code:'E_DOCUMENT_CHANGED'});
            const sender={id:api.runtime.id,url:globalThis.location.href,frameId:0,
              documentId:contexts[0].documentId,documentLifecycle:'active'};
            requestBookmarkPermission=event=>{
              assertSession(source,token);
              return consent.requestForTool(event,prepared,{sender,hostInstanceId});
            };
            if(!needsReview){
              await requestBrowserClick({toolId:tool.id,button:'允许使用 Chrome 书签',
                message:'「'+tool.title+'」需要补齐 Chrome 书签及目标网站 '+new URL(payload.url).origin+' 的权限。批准后普通收藏无需逐次确认。',
                run:requestBookmarkPermission});
              assertSession(source,token);
            }
          }
        }
        if(operation.startsWith('browser.proxy.managed.')){
          envelope.approvalRef=await requestManagedProxyIntent({api,
            identity:{toolId:tool.id,toolVersion:tool.version,installEpoch:revocationEpoch,
              packageHash,toolInstance:token,hostInstanceId},title:tool.title,operation,payload,
            trustedDirectAction:source===trustedAIProxySource,
            routeName:source===trustedAIProxySource?proxyAction.routeName:undefined,
            hasUserActivation:proxyAction.hasUserActivation,assertCurrent:()=>{
              assertSession(source,token);proxyAction.assertCurrent();
            },
            requestReview:requestBrowserClick});
          assertSession(source,token);
        }else if(needsReview){
          const needsWebRequest=operation==='browser.network.observe.start'&&
            !await api.permissions.contains({permissions:['webRequest']});
          let reviewedTab;
          if(operation.startsWith('browser.tabs.')&&checked.tabRef){
            const owned=await api.runtime.sendMessage({...envelope,operation:'browser.tabs.getOwned',args:{tabRef:checked.tabRef}});
            if(!owned?.ok)throw Object.assign(new Error(owned?.error?.message||'无法确认本工具打开的标签页'),
              {code:owned?.error?.code||'E_BROWSER'});
            reviewedTab=owned.data;
          }
          assertSession(source,token);
          const target=operation.startsWith('browser.tabs.')?browserTabReviewTarget(operation,checked,reviewedTab):
            operation==='browser.network.observe.start'?'观察已打开标签页内 '+payload.origins[0]+' 的 HTTP 元数据':
            operation==='browser.network.observe.export'?'导出本工具已停止的网络观察为 JSON 文件':
            operation==='browser.screenshot.captureVisible'?'截取当前可见且已授权的网页，并打开 PNG 保存对话框':
            operation==='browser.bookmarks.remove'?'删除 Chrome 书签或空文件夹 '+payload.id:
            operation==='browser.bookmarks.removeTree'?'递归删除 Chrome 非空文件夹 '+payload.id+' 及其全部子项（不可撤销）':
            operation==='browser.bookmarks.removeOwned'?'删除本工具创建的书签 '+payload.bookmarkRef.slice(0,8)+'…':
            '清空本工具保存的数据（不影响其他工具）';
          const confirmAction=async event=>{
            assertSession(source,token);
            if(needsWebRequest){
              if(!event?.isTrusted)throw Object.assign(new Error('需要用户点击'),{code:'E_USER_GESTURE_REQUIRED'});
              const request=api.permissions.request({permissions:['webRequest']});
              if(await request!==true)throw Object.assign(new Error('未获 webRequest 权限'),{code:'E_CHROME_PERMISSION_REQUIRED'});
            }
            if(requestBookmarkPermission)await requestBookmarkPermission(event);
            const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
              operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
              installEpoch:revocationEpoch,packageHash,toolInstance:token,hostInstanceId,
              targetOperation:operation,targetArgs:payload||{}});
            if(!approval?.ok)throw Object.assign(new Error(approval?.error?.message||'Browser Host approval denied'),
              {code:approval?.error?.code||'E_BROWSER'});
            return approval.data.approvalRef;
          };
          const approvalRef=await requestBrowserClick({toolId:tool.id,
            message:'「'+tool.title+'」请求'+target+'；确认仅批准这一次操作。',
            button:'允许本次操作',run:confirmAction});
          assertSession(source,token);
          envelope.approvalRef=approvalRef;
        }
      }

      if(['browser.cookies.set','browser.cookies.setMany','browser.cookies.remove','browser.cookies.clearSite','browser.cookies.observe.start'].includes(operation)&&
         !(operation==='browser.cookies.clearSite'&&payload?.preview===true)){
        const origin=new URL(payload.url).origin;
        const requiredCookieGrant=operation==='browser.cookies.clearSite'?'clear':
          operation==='browser.cookies.observe.start'?'observe':'write';
        const cookieEditorBatch=operation==='browser.cookies.setMany'&&
          tool.id==='cookie-editor'&&await admittedInstalledCookieTool(tool,revocationEpoch);
        if(!cookieEditorBatch&&cookieSiteRecord(tool,origin)?.[requiredCookieGrant]!==true){
          tocSettingsOpen=true;render();
          const currentOrigin=websiteOrigin(currentPageTarget?.snapshot?.url);
          // This exact trusted gate precedes both approval and the Cookie RPC.
          // A later Host E_SITE_GRANT_REQUIRED is still an unknown outcome.
          throw Object.assign(new Error(currentOrigin!==origin?
            '请先激活 '+origin+' 标签页，再通过上方可信 Cookie 网站权限区授权 '+requiredCookieGrant:
            '请通过上方可信 Cookie 网站权限区授权 '+requiredCookieGrant+'；未保存草稿可保留'),
          {code:operation==='browser.cookies.setMany'?'E_COOKIE_NOT_SUBMITTED':'E_SITE_GRANT_REQUIRED'});
        }
        // Only the installed Cookie Editor may consume a trusted one-click
        // import intent; all other callers still see the original Host review.
        // This trusted branch mints an EXACT one-shot Host approval per chunk.
        if(cookieEditorBatch){
          assertSession(source,token);
          const owner=cookieImportOwner(tool,token,revocationEpoch);
          const sourceOrigin=websiteOrigin(currentPageTarget?.snapshot?.url);
          if(!sourceOrigin||!canImportCookieWrite(tool,sourceOrigin,importAdmission?.cookiePageImportGrant))
            throw Object.assign(new Error('当前网站写入授权已改变'),{code:'E_SITE_GRANT_REQUIRED'});
          const {captured,document}=captureCookieImportDocument();
          await currentPageTarget.revalidate(captured);
          assertSession(source,token);
          if(document.origin!==sourceOrigin)
            throw Object.assign(new Error('原始 Chrome 页面已变化'),{code:'E_DOCUMENT_CHANGED'});
          if(source===trustedCookiePageImportSource&&importAdmission?.cookiePageImportClaim){
            await importAdmission.assertPageImportCurrent();
            if(origin!==sourceOrigin||!canImportCookieWrite(tool,sourceOrigin,importAdmission.cookiePageImportGrant))
              throw Object.assign(Error('网站或写入授权已改变'),{code:'E_DOCUMENT_CHANGED'});
            const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
              operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
              installEpoch:revocationEpoch,packageHash:await sidebarToolPackageHash(tool),
              toolInstance:token,hostInstanceId,targetOperation:operation,targetArgs:payload||{},
              cookieImportSource:sourceOrigin,document,cookieImportDeadlineAt:importAdmission.workerDeadline(),
              cookiePageImportGrant:importAdmission.cookiePageImportGrant,
              cookiePageImportClaim:importAdmission.cookiePageImportClaim});
            if(!approval?.ok||typeof approval.data?.approvalRef!=='string')
              throw Object.assign(Error(approval?.error?.message||'可信 Host 拒绝本次写入'),
                {code:approval?.error?.code||'E_BROWSER'});
            assertSession(source,token);
            envelope.approvalRef=approval.data.approvalRef;
          }else{
            importBatchRef=importGate.acquire({owner,origin,count:payload.cookies.length,sourceOrigin,document});
            if(!importBatchRef)
              throw Object.assign(new Error('一键导入操作未授权或已结束'),
                {code:'E_USER_GESTURE_REQUIRED'});
            {
              importBatchOwner=owner;
              try{
                importAdmission.cap(importGate.expiresAt(owner,importBatchRef));
                if(websiteOrigin(currentPageTarget?.snapshot?.url)!==sourceOrigin||
                   !canImportCookieWrite(tool,sourceOrigin,importAdmission.cookiePageImportGrant))
                  throw Object.assign(new Error('网站或写入授权已改变'),
                    {code:'E_DOCUMENT_CHANGED'});
                const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
                  operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
                  installEpoch:revocationEpoch,toolInstance:token,hostInstanceId,
                  targetOperation:operation,targetArgs:payload||{},cookieImportSource:sourceOrigin,document,
                  cookieImportDeadlineAt:importAdmission.workerDeadline(),
                  ...(importAdmission.cookiePageImportGrant?{cookiePageImportGrant:importAdmission.cookiePageImportGrant}:{})});
                if(!approval?.ok||typeof approval.data?.approvalRef!=='string')
                  throw Object.assign(new Error(approval?.error?.message||'可信 Host 拒绝本次写入'),
                    {code:approval?.error?.code||'E_BROWSER'});
                assertSession(source,token);
                envelope.approvalRef=approval.data.approvalRef;
              }catch(error){importGate.close(owner,importBatchRef);throw error;}
            }
          }
        }
        if(['browser.cookies.set','browser.cookies.remove'].includes(operation)&&
           tool.id==='cookie-editor'&&
           await admittedInstalledCookieTool(tool,revocationEpoch)){
          const owner=cookieImportOwner(tool,token,revocationEpoch);
          writeIntentRef=cookieWriteGate.acquire({owner,origin,name:payload.name,path:payload.path,
            action:operation==='browser.cookies.remove'?'remove':'set'});
          if(writeIntentRef){
            writeIntentOwner=owner;
            try{
              assertSession(source,token);
              if(websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||
                 cookieSiteRecord(tool,origin)?.write!==true)
                throw Object.assign(new Error('网站或授权已改变'),{code:'E_DOCUMENT_CHANGED'});
              const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
                operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
                installEpoch:revocationEpoch,toolInstance:token,hostInstanceId,
                targetOperation:operation,targetArgs:payload||{}});
              if(!approval?.ok||typeof approval.data?.approvalRef!=='string')
                throw Object.assign(new Error('可信 Host 拒绝本次保存'),
                  {code:approval?.error?.code||'E_BROWSER'});
              assertSession(source,token);
              envelope.approvalRef=approval.data.approvalRef;
            }catch(error){cookieWriteGate.close(owner,writeIntentRef);throw error;}
          }
        }
        // Older installed official packages retain their historic Host review.
        // R5.38+ has the first-dialog trusted click and MUST NOT show it twice.
        if(operation==='browser.cookies.clearSite'&&tool.id==='cookie-editor'&&
           compareToolVersions(tool.version,'2.0.36')>=0&&
           await admittedInstalledCookieTool(tool,revocationEpoch)){
          const owner=cookieImportOwner(tool,token,revocationEpoch);
          const {captured,document}=captureCookieImportDocument('清理');
          await currentPageTarget.revalidate(captured);
          assertSession(source,token);
          const grant=cookieSiteRecord(tool,origin);
          // Consume exactly once and fail closed on an expired, changed or
          // forged preview. Do not fall through to a second confirmation UI.
          if(!cookieClearGate.consume({owner,url:payload.url,previewRef:payload.previewRef,scope:payload.scope,
            expectedCount:payload.expectedCount,maxCookies:payload.maxCookies,
            grantEpoch:grant?.grantEpoch??null,document}))
            throw Object.assign(new Error('本次清理未获得有效确认，请重新预览并点击清理'),
              {code:'E_USER_GESTURE_REQUIRED'});
          clearIntentOwner=owner;
          {
            if(websiteOrigin(currentPageTarget?.snapshot?.url)!==origin||grant?.clear!==true)
              throw Object.assign(new Error('清理网站或授权已变化'),{code:'E_DOCUMENT_CHANGED'});
            const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
              operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
              installEpoch:revocationEpoch,packageHash,toolInstance:token,hostInstanceId,
              targetOperation:operation,targetArgs:payload||{},...(exactCookieClear?{document}:{})});
            if(!approval?.ok||typeof approval.data?.approvalRef!=='string')
              throw Object.assign(new Error(approval?.error?.message||'可信 Host 拒绝本次清理'),
                {code:approval?.error?.code||'E_BROWSER'});
            assertSession(source,token);
            envelope.approvalRef=approval.data.approvalRef;
          }
        }
        if(operation==='browser.cookies.observe.start'&&observeClick){
          // The original Bridge consumes one native click synchronously. Bind
          // that request to its original document/grant; never renew or replay it.
          const assertObserveClick=()=>{
            assertSession(source,token);
            const grant=cookieSiteRecord(tool,origin),page=currentPageTarget?.snapshot;
            const captured=observeClick.document;
            if(directExportPort!==frameExportPort||Date.now()>=observeClick.expiresAt||
               captured?.status!=='available'||page?.status!=='available'||captured.origin!==origin||
               !['tabId','windowId','frameId','documentId','url','origin'].every(key=>page?.[key]===captured[key]))
              throw Object.assign(new Error('监听点击的网页文档已变化或点击已过期'),{code:'E_DOCUMENT_CHANGED'});
            if(!tool.capabilities.includes('browser.cookies.read')||
               observeClick.grant?.read!==true||observeClick.grant?.observe!==true||
               grant?.read!==true||grant?.observe!==true||!observeClick.grant?.grantEpoch||
               grant.grantEpoch!==observeClick.grant.grantEpoch)
              throw Object.assign(new Error('监听点击的网站授权已变化'),{code:'E_SITE_GRANT_REQUIRED'});
          };
          assertObserveClick();
          await currentPageTarget.revalidate(observeClick.document);
          assertObserveClick();
          const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
            operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
            installEpoch:revocationEpoch,packageHash,toolInstance:token,hostInstanceId,
            targetOperation:operation,targetArgs:payload||{}});
          if(!approval?.ok||typeof approval.data?.approvalRef!=='string')
            throw Object.assign(new Error(approval?.error?.message||'可信 Host 拒绝本次监听'),
              {code:approval?.error?.code||'E_BROWSER'});
          await currentPageTarget.revalidate(observeClick.document);
          assertObserveClick();
          envelope.approvalRef=approval.data.approvalRef;
        }
        if(!importBatchOwner&&!writeIntentOwner&&!clearIntentOwner){
          if(!envelope.approvalRef){
            const kind=operation==='browser.cookies.clearSite'?(payload?.scope==='site-exact-host'?
              '清理该页面的本主机 Cookie（包括跨子域和当前分区 Cookie）':'清理该网站的 Host-only Cookie'):
              operation==='browser.cookies.observe.start'?'开始临时监听 Cookie 变化':
              operation==='browser.cookies.remove'?'删除指定 Cookie':
              operation==='browser.cookies.setMany'?'批量写入 '+payload.cookies.length+' 条 Cookie':'写入指定 Cookie';
            const batch=operation==='browser.cookies.setMany';
            const clearTarget=exactCookieClear?captureCookieImportDocument('清理'):null;
            const ref=await requestBrowserClick({toolId:tool.id,inline:batch,
              title:batch?'写入网站 Cookie':undefined,
              message:batch?origin+' · '+kind+'。仅使用当前获准的 Cookie 存储区与分区。':
                '「'+tool.title+'」请求在 '+origin+' '+kind+
                '。将仅使用当前已授权的 Cookie Store/Partition。本次操作不可自动重试。',
              button:batch?'写入并继续':'确认本次 Cookie 操作',run:async event=>{
                if(!event?.isTrusted)throw Object.assign(new Error('需要真实用户点击'),{code:'E_USER_GESTURE_REQUIRED'});
                assertSession(source,token);
                if(clearTarget){
                  await currentPageTarget.revalidate(clearTarget.captured);
                  assertSession(source,token);
                }
                const approval=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
                  operation:'browser.intent.confirm',toolId:tool.id,toolVersion:tool.version,
                  installEpoch:revocationEpoch,toolInstance:token,hostInstanceId,
                  targetOperation:operation,targetArgs:payload||{},...(clearTarget?{document:clearTarget.document}:{})});
                if(!approval?.ok)throw Object.assign(new Error(approval?.error?.message||'Cookie intent denied'),{
                  code:approval?.error?.code||'E_BROWSER'});
                return approval.data.approvalRef;
              }}).catch(error=>{
                // This promise only approves the exact batch. The Cookie RPC
                // below has not been dispatched. Do not map later SDK/Host
                // cancellation, which may follow an actual write, to this code.
                if(batch&&error?.code==='E_CANCELLED')
                  throw Object.assign(new Error('Cookie batch confirmation cancelled before submission'),
                    {code:'E_COOKIE_NOT_SUBMITTED'});
                throw error;
              });
            assertSession(source,token);
            envelope.approvalRef=ref;
          }
        }
      }
      let reply;
      try{
        const bookmarkWrite=['browser.bookmarks.create','browser.bookmarks.update',
          'browser.bookmarks.move','browser.bookmarks.remove','browser.bookmarks.removeTree'].includes(operation);
        const cookieMutation=['browser.cookies.set','browser.cookies.setMany','browser.cookies.remove'].includes(operation)||
          operation==='browser.cookies.clearSite'&&payload?.preview!==true;
        const cookieReceiptUnknown=cause=>Object.assign(
          new Error('Cookie 操作回执无法核验，请先检查实际 Cookie，勿重复提交'),{code:'E_OUTCOME_UNKNOWN',cause});
        const cookiePageIsCurrent=()=>cookieWriteRevision===cookiePageRevision&&
          classifyCookiePageTransition(cookieWritePage,currentPageTarget?.snapshot)==='ignore';
        proxyAction.assertCurrent();
        if((writeIntentOwner||importBatchOwner||clearIntentOwner)&&!cookiePageIsCurrent())
          throw Object.assign(new Error('原网页已经变化，本次操作未提交'),{code:'E_COOKIE_NOT_SUBMITTED'});
        if(importAdmission?.assertPageImportCurrent)await importAdmission.assertPageImportCurrent();
        importAdmission?.submit();
        try{reply=await api.runtime.sendMessage(envelope);}
        catch(error){
          if(cookieMutation)throw cookieReceiptUnknown(error);
          if(bookmarkWrite)throw Object.assign(new Error('书签写入回执丢失，请先核对原生数据，勿重复提交'),
            {code:'E_OUTCOME_UNKNOWN',cause:error});
          throw error;
        }
        if(bookmarkWrite&&typeof reply?.ok!=='boolean')
          throw Object.assign(new Error('书签写入回执无法核验，请先核对原生数据'),{code:'E_OUTCOME_UNKNOWN'});
        assertSession(source,token);
        if(cookieMutation&&(typeof reply?.ok!=='boolean'||
           !reply.ok&&(typeof reply.error?.code!=='string'||!/^E_[A-Z0-9_]+$/.test(reply.error.code))))
          throw cookieReceiptUnknown();
        if(!reply?.ok)throw Object.assign(new Error(reply?.error?.message||'浏览器操作失败'),{
          code:reply?.error?.code||'E_BROWSER'});
        if(operation==='browser.cookies.setMany'){
          // A verified prefix belongs to the dispatched request. Navigation
          // revokes continuation, but cannot undo a receipt with no Cookie data.
          const {results,saved,verified,stopped}=reply.data??{};
          const count=payload.cookies.length,partial=stopped===true;
          const verifiedRow=row=>row.saved===true&&row.verified===true&&row.code===undefined&&row.skipped===undefined;
          const valid=Array.isArray(results)&&results.length>0&&results.length<=count&&
            (partial||stopped===undefined&&results.length===count)&&
            results.every((row,index)=>row?.index===index&&(partial&&index===results.length-1
              ?row.saved===false&&row.verified===false&&row.skipped===undefined&&COOKIE_BATCH_ERROR_CODES.includes(row.code)
              :verifiedRow(row)||payload.skipConflicts===true&&row.skipped===true&&
                row.saved===false&&row.verified===false&&row.code==='E_COOKIE_CONFLICT'));
          const confirmed=valid?results.filter(verifiedRow).length:0;
          if(!valid||saved!==confirmed||verified!==confirmed)throw cookieReceiptUnknown();
          if(importBatchOwner)importGate.settle({owner:importBatchOwner,ref:importBatchRef,count,
            confirmed:!partial&&cookiePageIsCurrent()});
          return {saved,verified,results:results.map(({index,saved,verified,code,skipped})=>
            ({index,saved,verified,...(code===undefined?{}:{code}),...(skipped===true?{skipped:true}:{})})),...(partial?{stopped:true}:{})};
        }
        if(cookieMutation){
          const data=reply.data;
          if(operation==='browser.cookies.set'&&(typeof data?.saved!=='boolean'||typeof data?.verified!=='boolean')||
             operation==='browser.cookies.remove'&&(typeof data?.removed!=='boolean'||typeof data?.verified!=='boolean')||
             operation==='browser.cookies.clearSite'&&(data?.preview!==false||typeof data.scope!=='string'||
               !['matched','removed','remaining'].every(key=>Number.isSafeInteger(data[key])&&data[key]>=0&&data[key]<=50)))
            throw cookieReceiptUnknown();
        }
        if(writeIntentOwner)cookieWriteGate.settle({owner:writeIntentOwner,ref:writeIntentRef,
          confirmed:operation==='browser.cookies.set'&&reply.data?.saved===true&&cookiePageIsCurrent()&&
            reply.data?.verified===true});
      }catch(error){
        if(importBatchOwner)importGate.close(importBatchOwner,importBatchRef);
        if(writeIntentOwner)cookieWriteGate.close(writeIntentOwner,writeIntentRef);
        throw error;
      }
      if(browserExport){
        if(reply.data?.authorized!==true)
          throw Object.assign(new Error('Browser Host did not authorize this exact export'),{code:'E_OWNER'});
        // The privileged Side Panel document is the existing Clipboard /
        // Download driver. SW cannot use navigator.clipboard; no sandbox
        // receives native browser access or may bypass the one-use Host intent.
        if(cookieExportContext){
          assertCookieExportDocument(cookieExportContext);
          if(!currentPageTarget?.capture||!currentPageTarget?.revalidate)
            throw Object.assign(new Error('无法核验导出网页文档'),{code:'E_DOCUMENT_CHANGED'});
          const captured=currentPageTarget.capture();
          await currentPageTarget.revalidate(captured,{sameDocument:true});
          assertCookieExportDocument(cookieExportContext);
        }
        // Re-read durable authority after document observation. A revocation
        // already stored must stop delivery even before its event arrives.
        await assertSidebarToolEnabled(api,tool.id);
        await assertInstalledTool(tool,revocationEpoch,'导出期间工具身份或安装代际已变化');
        if(cookieExportContext){
          const saved=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE]?.[tool.id];
          const grant=saved?.cookieAllSites??saved?.cookieSites?.[cookieExportContext.origin];
          if(saved?.version!==tool.version||saved.packageHash!==packageHash||
             saved.installEpoch!==revocationEpoch||grant?.read!==true||
             grant.grantEpoch!==cookieExportContext.grantEpoch||
             websiteOrigin(currentPageTarget?.snapshot?.url)!==cookieExportContext.origin)
            throw Object.assign(new Error('导出期间网站或授权已变化'),{code:'E_TOOL_CHANGED'});
          assertCookieExportDocument(cookieExportContext);
        }
        assertSession(source,token);
        if(operation==='browser.clipboard.writeText'){
          if(!globalThis.navigator?.clipboard?.writeText)
            throw Object.assign(new Error('剪贴板在当前环境不可用'),{code:'E_CHROME_UNSUPPORTED'});
          try{await globalThis.navigator.clipboard.writeText(payload.text);}
          catch{throw Object.assign(new Error('复制结果未知，请自行检查剪贴板，勿自动重试'),{code:'E_OUTCOME_UNKNOWN'});}
          try{assertSession(source,token);assertCookieExportDocument(cookieExportContext);}
          catch{throw Object.assign(new Error('复制可能已经生效，请检查剪贴板，不可自动重试'),{code:'E_OUTCOME_UNKNOWN'});}
          return {copied:true};
        }
        if(!api.downloads?.download)
          throw Object.assign(new Error('下载服务不可用'),{code:'E_CHROME_UNSUPPORTED'});
        const filename=payload.filename;
        const url=browserTextDownloadUrl(payload);
        let downloadId;
        const clickDirect=directExportPort!==null&&!tool.capabilities.some(cap=>cap.startsWith('browser.cookies.'));
        // The original tool click already chose this exact download. Avoid
        // requesting another Save As dialog; Cookie/reviewed exports keep it.
        try{downloadId=await api.downloads.download({url,filename,saveAs:!clickDirect,conflictAction:'uniquify'});}
        catch{throw Object.assign(new Error('下载结果未知，请检查 Chrome 下载记录，勿自动重试'),{code:'E_OUTCOME_UNKNOWN'});}
        if(!Number.isInteger(downloadId))throw Object.assign(
          new Error('Chrome 未确认下载，请检查下载记录，勿自动重试'),{code:'E_OUTCOME_UNKNOWN'});
        try{assertSession(source,token);assertCookieExportDocument(cookieExportContext);}
        catch{throw Object.assign(new Error('下载可能已经开始，请检查下载记录，不可自动重试'),{code:'E_OUTCOME_UNKNOWN'});}
        // Native download ID remains private to the trusted Side Panel.
        return {started:true};
      }
      const frontendStatus=state=>{
        // Never turn a missing Chrome permission, rejected Origin, or denied
        // installation into callableNow merely because the trusted UI has a
        // clipboard/download function. Host must first approve the context.
        if(state?.implementation!=='implemented'||state?.authorization?.tool!=='granted'||
           state.reasonCode!=='E_FRONTEND_CONTEXT_REQUIRED')return state;
        const available=state.operation==='browser.clipboard.writeText'
          ?Boolean(globalThis.navigator?.clipboard?.writeText)
          :state.operation==='browser.downloads.text'?Boolean(api.downloads?.download)
          :state.operation==='browser.page.getContext'?true:null;
        if(available===null)return state;
        return {...state,platform:available?'supported':'unsupported',callableNow:available,
          reasonCode:available?null:'E_CHROME_UNSUPPORTED',nextAction:null};
      };
      if(operation==='browser.capabilities.getStatus')return frontendStatus(reply.data);
      if(operation==='browser.capabilities.list')return reply.data.map(row=>{
        const state=frontendStatus({operation:row.operation,implementation:row.implementation.toLowerCase(),
          authorization:{tool:row.status.exposure==='allowed'?'granted':'missing'},...row.status});
        return {...row,status:{...row.status,callableNow:state.callableNow,reasonCode:state.reasonCode}};
      });
      return reply.data;
    }
    if(!tool.capabilities.includes(operation.startsWith('storage.')?'storage.local':
       operation==='currentPage.info'?'currentPage.read':
       operation==='tasks.open'?'tasks.open':
       operation==='page.request'?'page.module':
       ['toc.snapshot','toc.navigate'].includes(operation)?TOC_CAPABILITY:
       (VIDEO_SPEED_OPERATIONS.includes(operation)||VIDEO_SPEED_GLOBAL_OPERATIONS.includes(operation))?VIDEO_SPEED_CAPABILITY:
        VIDEO_SVIP_OPERATIONS.includes(operation)?VIDEO_SVIP_CAPABILITY:
        MEDIA_OPERATIONS.includes(operation)?MEDIA_CAPABILITY:
        CLIP_OPERATIONS.includes(operation)?CLIP_CAPABILITY:
      CLIP_NOTES_OPERATIONS.includes(operation)?'storage.local':
      knowledgeOperation(operation)?KNOWLEDGE_CAPABILITY:
      PROMPT_PAGE_OPERATIONS.includes(operation)?PROMPT_CAPABILITY:
      PROMPT_ASSET_OPERATIONS.includes(operation)?'storage.local':
      TIME_REVIEW_OPERATIONS.includes(operation)?TIME_REVIEW_CAPABILITY:
      focus?.operations?.includes(operation)?focus.capability:
      adblock?.operations?.includes(operation)?adblock.capability:
      aiAccess?.operations?.includes(operation)?aiAccess.capability:
        '__unapproved__'))
      throw new Error('此工具没有被批准使用该能力');
    if(TIME_REVIEW_OPERATIONS.includes(operation)){
      if(tool.id!==TIME_REVIEW_ID)throw new Error('时间回顾工具身份无效');
      // The sandbox may REQUEST a start, never authorize it. Preserve the
      // current Time Review page and wait for one genuine extension-owned
      // confirmation click. The reviewed action pins the original iframe.
      if(operation==='time.start'){
        assertSession(source,token);
        // Read-only preparation is allowed; the sandbox never grants a site,
        // requests Chrome idle, or simulates a trusted click. Missing consent
        // reveals the EXISTING static trusted controls above the live iframe.
        const stored=(await api.storage.local.get(TIME_REVIEW_KEY))[TIME_REVIEW_KEY];
        const scope=stored?.siteGrants;
        const hasScope=scope?.allSites===true||Array.isArray(scope?.origins)&&scope.origins.length>0;
        const idleGranted=await api.permissions.contains({permissions:['idle']});
        assertSession(source,token);
        if(!hasScope||!idleGranted){
          tocSettingsOpen=true;render();requestToolFieldEffect(view, settingsView, 'scrollIntoView', {block:'nearest'});
          throw Object.assign(new Error(!hasScope?
            '请在上方原位授权卡中选择可记录的网站，再点击「开始／恢复记录」。':
            '请在上方原位授权卡中批准 Chrome 空闲检测，再点击「开始／恢复记录」。'),
          {code:'E_TIME_PERMISSION_SETUP'});
        }
        return requestBrowserClick({
          message:'开始／恢复已授权网站的本机时间记录？仅统计 Chrome 前台非空闲的使用时间。权限范围沿用之前经你单独批准的选择。',
          button:'确认开始记录',toolId:tool.id,
          run:event=>{
            assertSession(source,token);
            return runTrustedTimeReviewOperation('time.start',{},event);
          }
        });
      }
      // Site grants, minute retention changes and irreversible deletion still
      // live exclusively in precompiled trusted Host settings controls.
      if(operation==='time.clear'||operation==='time.minuteConsent'||operation==='time.siteGrant'){
        tocSettingsOpen=true;render();
        throw Object.assign(new Error(operation==='time.siteGrant'
          ?'请在工具详情设置中明确选择网站采集范围'
          :operation==='time.minuteConsent'?'请在工具详情设置中明确选择开启或关闭分钟明细'
          :'请在工具设置中审阅并明确选择「清空全部记录」'),
        {code:'E_TIME_TRUSTED_CLICK'});
      }
      assertSession(source,token);
      const owned=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
      if(!requireCompleteInstalledSidebarTools(owned).some(row=>samePackage(row,tool)))throw new Error('工具已更新或卸载');
      const packageHash=await timeReviewPackageHash(tool);
      assertSession(source,token);
      const response=await api.runtime.sendMessage({protocol:TIME_REVIEW_PROTOCOL,toolId:tool.id,operation,payload,packageHash,installEpoch:revocationEpoch});
      if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'时间回顾请求失败'),{code:response?.error?.code||'E_TIME_REVIEW'});
      assertSession(source,token);return response.data;
    }
    if(focus?.operations?.includes(operation))return focus.request({
      api,tool,operation,payload,revocationEpoch,
      assertCurrent:()=>assertSession(source,token),requestBrowserClick,
      openSettings:()=>{tocSettingsOpen=true;render();}
    });
    if(adblock?.operations?.includes(operation)){
      return adblock.request({api,tool,operation,payload,revocationEpoch,
        assertCurrent:()=>assertSession(source,token),requestBrowserClick,
        openSettings:()=>{tocSettingsOpen=true;render();}});
    }
    if(aiAccess?.operations?.includes(operation))return aiAccess.request({
      api,tool,operation,payload,revocationEpoch,
      assertCurrent:()=>assertSession(source,token),
      openSettings:()=>{tocSettingsOpen=true;render();}
    });
    if(operation==='knowledge.editorState'){
      if(tool.id!==KNOWLEDGE_TOOL_ID||typeof payload?.dirty!=='boolean')throw new Error('编辑状态无效');
      knowledgeDirty=payload.dirty;
      changedEditState();
      return {dirty:knowledgeDirty};
    }
    // The SW owns the same per-tool lock as install/remove. Forward BEFORE
    // taking that lock here, otherwise a request would deadlock itself.
    if(KNOWLEDGE_OPERATIONS.includes(operation)){
      if(tool.id!==KNOWLEDGE_TOOL_ID)throw new Error('知识收件箱工具身份无效');
      const owned=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
      if(!requireCompleteInstalledSidebarTools(owned).some(row=>samePackage(row,tool)))throw new Error('工具已更新或卸载');
      const generations=requireHostRevocationEpochs((await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]);
      if((generations[tool.id]??null)!==revocationEpoch)
        throw Object.assign(new Error('旧工具实例已撤销；请先保留草稿再重新打开'),{code:'E_TOOL_CHANGED'});
      const packageHash=await knowledgePackageHash(tool);
      assertSession(source,token);
      const save=operation==='knowledge.create'||operation==='knowledge.update';
      const remove=operation==='knowledge.remove';
      const unconfirmed=()=>Object.assign(new Error(remove?'删除结果未知，请核对记录，勿重复删除':
        '保存结果未知，请先核对收件箱，不要重复提交'),{code:'E_OUTCOME_UNKNOWN'});
      let response;
      try{response=await api.runtime.sendMessage({protocol:KNOWLEDGE_PROTOCOL,toolId:tool.id,operation,payload,packageHash,installEpoch:revocationEpoch});}
      catch(error){throw save||remove?unconfirmed():error;}
      if((save||remove)&&typeof response?.ok!=='boolean')throw unconfirmed();
      if(remove&&(response.ok?response.data?.saved!==true||response.data?.removed!==true:
        typeof response.error?.code!=='string'||!response.error.code))throw unconfirmed();
      assertSession(source,token);
      if(!response?.ok){const error=new Error(response?.error?.message||'知识收件箱未确认操作，请刷新核对');
        error.code=response?.error?.code||'E_KNOWLEDGE';throw error;}
      return response.data;
    }
    if(VIDEO_SPEED_GLOBAL_OPERATIONS.includes(operation)){
      if(tool.id!==VIDEO_SPEED_ID||!await admittedOfficialVideoSpeed(tool,revocationEpoch))
        throw Object.assign(new Error('全局倍速需要有效安装与授权'),{code:'E_VIDEO_TRUST'});
      assertSession(source,token);
      const response=await api.runtime.sendMessage({protocol:VIDEO_SPEED_GLOBAL_PROTOCOL,
        toolId:tool.id,installEpoch:revocationEpoch,operation,payload});
      assertSession(source,token);
      if(response?.ok!==true)throw Object.assign(new Error(response?.error?.message||'全局操作结果未知，请刷新核对，勿自动重试'),
        {code:response?.error?.code||'E_OUTCOME_UNKNOWN'});
      return response.data;
    }
    if(operation==='page.request'){
      if(!foundationClient?.request||!currentPageTarget?.capture||!currentPageTarget?.revalidate)
        throw new Error('应用网页服务未连接');
      // Page handlers may await their own storage.set, which takes this same
      // tool lock. Authorize without holding it across the native dispatch.
      assertSession(source,token);
      await assertSidebarToolEnabled(api,tool.id);
      await assertInstalledTool(tool,revocationEpoch,'应用网页请求期间安装或授权已变化');
      // Browser loading events can settle after the bounded target observer.
      // Re-observe quietly, as currentPage.info does; never replay a dispatch.
      await currentPageTarget.refresh?.({quiet:true,preserveRetry:true});
      assertSession(source,token);
      const target=currentPageTarget.capture();
      const authorize=async()=>{
        assertSession(source,token);
        await assertSidebarToolEnabled(api,tool.id);
        await assertInstalledTool(tool,revocationEpoch,'应用网页请求期间安装或授权已变化');
        await currentPageTarget.revalidate(target);assertSession(source,token);
      };
      await authorize();
      const turn=++appPageHelpTurn;
      const result=await foundationClient.request('requestAppPage',{
        toolId:tool.id,packageHash:await sidebarToolPackageHash(tool),installEpoch:revocationEpoch,
        target:{tabId:target.tabId,frameId:0,documentId:target.documentId,
          expectedUrl:target.url,expectedWindowId:target.windowId},
        operation:payload?.operation,payload:payload?.payload??{}}).catch(error=>{
          if(turn===appPageHelpTurn)showAppPageHelp(
            ['E_APP_PAGE_ACTIVATION_REQUIRED','E_USER_SCRIPTS_UNAVAILABLE'].includes(error?.code));
          throw error;
        });
      await authorize();
      if(turn===appPageHelpTurn)showAppPageHelp(false);
      return result;
    }
    if(operation==='clip.region'||operation==='clip.region.cancel'){
      if(regionGeneration!==clipRegionGeneration)throw clipRegionError();
      return requestClipRegion(operation,payload,tool,source,token,revocationEpoch,regionRequest);
    }
    let ownedMediaProof=null;
    if(ownedMediaCapture){
      // The background takes the same per-tool Web Lock as media. Request its
      // proof before taking that lock here, using only the ingress capture.
      const {tabRef,target}=ownedMediaCapture;
      const hostInstanceId=new URL(globalThis.location.href).searchParams.get('hostInstanceId');
      const packageHash=await sidebarToolPackageHash(tool);
      ownedMediaProof=await resolveOwnedMediaTarget({api,tabRef,target,owner:{toolId:tool.id,toolVersion:tool.version,
        installEpoch:revocationEpoch,packageHash,toolInstance:token,hostInstanceId},assertCurrent:()=>{
          assertSession(source,token);
          assertMediaDocument(ownedMediaCapture);
        }});
    }
    return locked('tool:'+tool.id,async()=>{
      assertSession(source,token);
      await assertSidebarToolEnabled(api,tool.id);
      const owned=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
      if(!requireCompleteInstalledSidebarTools(owned).some(row=>samePackage(row,tool)))
        throw new Error('工具已更新或卸载');
      const generations=requireHostRevocationEpochs((await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]);
      if((generations[tool.id]??null)!==revocationEpoch)
        throw Object.assign(new Error('旧工具实例已撤销；请先保留草稿再重新打开'),{code:'E_TOOL_CHANGED'});
      assertSession(source,token);

      if(PROMPT_ASSET_OPERATIONS.includes(operation)){
        if(tool.id!==PROMPT_ID)throw Object.assign(new Error('仅提示词工具可访问自身图片资源'),{code:'E_TOOL_CONTEXT'});
        return executePromptAsset({api,operation,payload,
          authorize:async()=>{
            assertSession(source,token);
            await assertSidebarToolEnabled(api,PROMPT_ID);
            await assertInstalledTool(tool,revocationEpoch,'工具在图片保存过程中被更新或卸载');
            assertSession(source,token);
          }});
      }
      if(CLIP_NOTES_OPERATIONS.includes(operation)){
        if(tool.id!=='web-markdown-clipper')
          throw Object.assign(new Error('只有网页剪藏可以访问摘录数据'),{code:'E_TOOL_CONTEXT'});
        if(operation==='clipNotes.backup'&&!tool.capabilities.includes('user.export'))
          throw Object.assign(new Error('工具没有获准导出摘录'),{code:'E_TOOL_CAPABILITY_REQUIRED'});
        return executeClipNotes({api,operation,toolId:tool.id,payload,
          authorize:async()=>{
            assertSession(source,token);
            await assertSidebarToolEnabled(api,tool.id);
            await assertInstalledTool(tool,revocationEpoch,'工具已更新、禁用或卸载，请重新打开');
            assertSession(source,token);
          },etagFor});
      }
      if(PROMPT_PAGE_OPERATIONS.includes(operation)){
        if(tool.id!==PROMPT_ID||!currentPageTarget?.capture||!currentPageTarget?.revalidate)
          throw Object.assign(new Error('提示词网站配置需要已安装的正式工具与活动网页'),{code:'E_TOOL_CONTEXT'});
        const selected=currentPageTarget.capture();
        let url;
        try{url=new URL(selected.url);}catch{
          throw Object.assign(new Error('当前网页地址不可用'),{code:'E_SITE_UNAVAILABLE'});
        }
        if(!['https:','http:'].includes(url.protocol)||url.username||url.password||
           !selected.origin||selected.origin!==url.origin)
          throw Object.assign(new Error('请选择普通 HTTP(S) 网页'),{code:'E_SITE_UNAVAILABLE'});
        if(operation==='prompt.page.context'){
          await currentPageTarget.revalidate(selected);assertSession(source,token);
          return {status:'available',origin:url.origin,path:url.pathname};
        }
        if(!api.tabs?.sendMessage)
          throw Object.assign(new Error('当前浏览器不支持可信页面通信'),{code:'E_CHROME_UNSUPPORTED'});
        if(operation==='prompt.page.pick.start'){
          if(!payload||!['container','editor'].includes(payload.kind)||
             Object.keys(payload).some(key=>key!=='kind'))
            throw Object.assign(new Error('请选择要定位的容器或输入框'),{code:'E_SCHEMA'});
        }else if(['prompt.page.pick.status','prompt.page.pick.cancel'].includes(operation)){
          if(!payload||typeof payload.session!=='string'||
             !/^[a-f0-9-]{24,64}$/.test(payload.session)||
             Object.keys(payload).some(key=>key!=='session'))
            throw Object.assign(new Error('无效的网页选取会话'),{code:'E_SCHEMA'});
        }else{
          if(!payload||Object.keys(payload).some(key=>key!=='rule'))
            throw Object.assign(new Error('无效的网站测试请求'),{code:'E_SCHEMA'});
          const normalize=globalThis.OpenDeskPromptShortcutsModel?.siteRule;
          if(typeof normalize!=='function')throw new Error('网站配置校验模块缺失');
          const rule=normalize(payload.rule);
          if(rule.origin!==url.origin)
            throw Object.assign(new Error('只能测试当前活动网站的规则'),{code:'E_SITE_SCOPE'});
        }
        await currentPageTarget.revalidate(selected);assertSession(source,token);
        // Existing content script is already scoped to the selected Chrome
        // tab + document. The sandbox never receives tabId or DOM handles.
        const response=await api.tabs.sendMessage(selected.tabId,{
          protocol:PROMPT_PICKER_PROTOCOL,toolId:tool.id,operation,expectedUrl:selected.url,
          ...(operation==='prompt.page.pick.start'?{kind:payload.kind,
            session:globalThis.crypto.randomUUID()}:{}),
          ...(['prompt.page.pick.status','prompt.page.pick.cancel'].includes(operation)?
            {session:payload.session}:{}),
          ...(operation==='prompt.page.check'?{rule:payload.rule}:{})
        },{frameId:0,documentId:selected.documentId});
        assertSession(source,token);
        await currentPageTarget.revalidate(selected);
        if(response?.ok!==true||!response.data)
          throw Object.assign(new Error(String(response?.error||'网页尚未就绪或已经切换').slice(0,180)),
            {code:'E_PROMPT_PAGE'});
        if(JSON.stringify(response.data).length>1600)
          throw Object.assign(new Error('网页检查数据超出受限响应大小'),{code:'E_LIMIT'});
        return response.data;
      }

      if(operation==='currentPage.info'){
        await currentPageTarget?.refresh?.({quiet:true,preserveRetry:true});
        assertSession(source,token);
        return currentPageInfo(currentPageTarget?.snapshot);
      }
      if(VIDEO_SPEED_OPERATIONS.includes(operation)){
        const globalSet=operation==='videoSpeed.set'&&payload&&Object.hasOwn(payload,'expectedRevision');
        if(globalSet&&(Object.keys(payload).sort().join(',')!=='expectedRevision,speed'||
          typeof payload.expectedRevision!=='string'||!payload.expectedRevision||payload.expectedRevision.length>64))
          throw Object.assign(new Error('全局倍速版本无效'),{code:'E_SCHEMA'});
        const expectedRevision=globalSet?payload.expectedRevision:'';
        const runVideo=(name,args={},shortcutNonce=null)=>requestVideoSpeed({
          api,tool,operation:name,payload:args,currentPageTarget,revocationEpoch,shortcutNonce,
          feedback:name==='videoSpeed.set',
          globalRevision:expectedRevision,
          assertCurrent:()=>{
            assertSession(source,token);
            if(name==='videoSpeed.shortcuts.enable'&&
               (videoEnableEpoch!==videoShortcutEpoch||videoShortcutPreferenceOff))
              throw Object.assign(new Error('快捷键偏好已关闭或变更'),{code:'E_VIDEO_SHORTCUT_STALE'});
          },
          assertInstalled:async()=>{
            if(name==='videoSpeed.shortcuts.enable'){
              const key=sidebarToolStorageKey(VIDEO_SPEED_ID);
              const stored=(await api.storage.local.get(key))[key];
              if(stored!==undefined&&(!stored||typeof stored!=='object'||Array.isArray(stored)||
                 Object.hasOwn(stored,'shortcutsEnabled')&&stored.shortcutsEnabled!==true))
                throw Object.assign(new Error('快捷键偏好未开启'),{code:'E_VIDEO_SHORTCUT_STALE'});
            }
            if(!await admittedOfficialVideoSpeed(tool,revocationEpoch))
              throw Object.assign(new Error('视频倍速安装状态或授权已变化，请重新打开工具'),{code:'E_VIDEO_TRUST'});
            if(expectedRevision){
              const raw=(await api.storage.local.get(VIDEO_SPEED_GLOBAL_STORE))[VIDEO_SPEED_GLOBAL_STORE];
              const state=globalVideoSpeedState(raw,revocationEpoch??'',await sidebarToolPackageHash(tool));
              if(!state.enabled||state.revision!==expectedRevision||state.speed!==args.speed)
                throw Object.assign(new Error('全局倍速已停止或变化，请重新检测'),{code:'E_VIDEO_CHANGED'});
            }
          }
        });
        if(operation==='videoSpeed.shortcuts.enable'){
          if(!frame||active!==tool||frame.contentWindow!==source||
             typeof globalThis.crypto?.randomUUID!=='function'||
             typeof api.runtime?.onMessage?.addListener!=='function')
            throw Object.assign(new Error('网页快捷键所需的可信会话不存在'),{code:'E_VIDEO_SHORTCUT'});
          const page=currentPageTarget?.capture();
          videoShortcutSession=null;
          const nonce=globalThis.crypto.randomUUID();
          const result=await runVideo(operation,{},nonce);
          assertSession(source,token);
          if(videoEnableEpoch!==videoShortcutEpoch||videoShortcutPreferenceOff||
             !frame||active!==tool||frame.contentWindow!==source||
             currentPageTarget?.snapshot?.documentId!==page?.documentId||
             currentPageTarget?.snapshot?.tabId!==page?.tabId)
            throw Object.assign(new Error('网页已切换，请重新启用快捷键'),{code:'E_DOCUMENT_STALE'});
          videoShortcutSession={nonce,tabId:page.tabId,documentId:page.documentId,
            source,token,tool,epoch:revocationEpoch};
          return result;
        }
        if(operation==='videoSpeed.shortcuts.disable'){
          // Revoke the capability synchronously BEFORE trying to remove the
          // inert page signaler. A stale/inaccessible document cannot bypass it.
          ++videoShortcutEpoch;videoShortcutSession=null;
          try{return await runVideo(operation);}
          catch{
            // Host nonce is already revoked; the old document may be gone or
            // inaccessible. Report physical listener removal as unknown, not
            // as a successful injection, and allow the OFF preference to save.
            return {enabled:false,listenerRemoved:false};
          }
        }
        return runVideo(operation,globalSet?{speed:payload.speed}:payload);
      }
      if(VIDEO_SVIP_OPERATIONS.includes(operation)){
        const runVideoSVIP=(name,watchNonce=null)=>requestVideoSVIP({
          api,tool,operation:name,payload:{},watchNonce,currentPageTarget,
          assertCurrent:()=>assertSession(source,token),
          assertInstalled:async()=>{
            if(!await admittedOfficialVideoSVIP(tool,revocationEpoch))
              throw Object.assign(new Error('视频助手安装状态或授权已变化，请重新打开工具'),
                {code:'E_VIDEO_TRUST'});
          }
        });
        if(operation==='videoSVIP.watch'){
          if(typeof api.runtime?.onConnect?.addListener!=='function'||
             typeof globalThis.crypto?.randomUUID!=='function')
            throw Object.assign(new Error('当前 Chrome 无法监听视频页面变化'),
              {code:'E_VIDEO_WATCH_UNAVAILABLE'});
          if(currentPageTarget.snapshot?.status!=='available'&&
             typeof currentPageTarget.refresh==='function'){
            await currentPageTarget.refresh({quiet:true,preserveRetry:true});
            assertSession(source,token);
          }
          if(videoStopEpoch!==videoSVIPStopEpoch)
            throw Object.assign(new Error('页面监听已停止'),{code:'E_VIDEO_WATCH_STALE'});
          const target=currentPageTarget.capture();
          const existing=videoSVIPWatchSession;
          if(existing?.source===source&&existing.token===token&&existing.tool===tool&&
             existing.documentId===target.documentId&&existing.tabId===target.tabId){
            if(!await admittedOfficialVideoSVIP(tool,revocationEpoch))
              throw Object.assign(new Error('视频会员授权已变化'),{code:'E_VIDEO_TRUST'});
            await currentPageTarget.revalidate(target);assertSession(source,token);
            if(videoSVIPWatchSession!==existing)
              throw Object.assign(new Error('页面监听已停止'),{code:'E_VIDEO_WATCH_STALE'});
            return existing.result;
          }
          stopVideoSVIPWatch();
          const readiness=Promise.withResolvers();
          const watch={source,token,tool,epoch:revocationEpoch,
            tabId:target.tabId,documentId:target.documentId,nonce:globalThis.crypto.randomUUID(),
            port:null,ready:false,complete:readiness.resolve,result:null};
          videoSVIPWatchSession=watch;
          watch.result=(async()=>{
            let timer;
            try{
              const result=await runVideoSVIP(operation,watch.nonce);
              if(result.started===true){
                timer=setTimeout(()=>watch.complete(false),1500);
                const observing=await readiness.promise;
                assertSession(source,token);
                if(videoSVIPWatchSession!==watch)
                  throw Object.assign(new Error('页面监听已停止'),{code:'E_VIDEO_WATCH_STALE'});
                if(!observing)
                  throw Object.assign(new Error('当前页面未确认监听已就绪，请重新识别'),{code:'E_VIDEO_WATCH_UNAVAILABLE'});
                await currentPageTarget.revalidate(target);assertSession(source,token);
                if(videoSVIPWatchSession!==watch)
                  throw Object.assign(new Error('页面监听已停止'),{code:'E_VIDEO_WATCH_STALE'});
                return {watching:true};
              }
              if(videoSVIPWatchSession===watch)stopVideoSVIPWatch();
              return result;
            }catch(error){if(videoSVIPWatchSession===watch)stopVideoSVIPWatch();throw error;}
            finally{clearTimeout(timer);}
          })();
          return watch.result;
        }
        const result=await runVideoSVIP(operation);
        if(result.recognitionState!=='recognized'||!api.storage.session)return result;
        const officialOutcomeId=await locked('video-svip:open',()=>(
          getVideoSVIPOpenOutcome(api,revocationEpoch,result.canonicalPageUrl)));
        assertSession(source,token);
        return officialOutcomeId?{...result,officialOutcome:'unknown',officialOutcomeId}:result;
      }
      if(MEDIA_OPERATIONS.includes(operation)){
        const assertCurrent=()=>{
          assertSession(source,token);
          if(ownedMediaCapture){
            assertMediaDocument(ownedMediaCapture);
            if(Date.now()>=ownedMediaProof.expiresAt)throw mediaDocumentChanged();
          }
        };
        if(ownedMediaCapture){
          assertCurrent();
          const {target}=ownedMediaCapture;
          if(!await api.permissions?.contains?.({origins:[permissionPattern(target.url)]}))
            throw Object.assign(new Error('Chrome 网站访问权限已撤销'),{code:'E_SITE_PERMISSION_REVOKED'});
          await currentPageTarget.revalidate(target);
          assertCurrent();
        }
        return videoDownloader.request({tool,operation,payload,
          ...(ownedMediaProof?{ownedTarget:ownedMediaProof.ownedTarget}:{}),
          assertCurrent,
          assertInstalled:async()=>{
            if(!await admittedOfficialVideoDownloader(tool,revocationEpoch))
              throw Object.assign(new Error('视频下载需要有效安装与授权'),{code:'E_MEDIA_TRUST'});
          }
        });
      }
      if(operation==='toc.snapshot'||operation==='toc.navigate'){
        if(!currentPageTarget?.capture||!currentPageTarget?.revalidate||!api.tabs?.sendMessage)
          throw new Error('当前网页的目录服务不可用');
        const target=currentPageTarget.capture();
        const sites=(await api.storage.local.get(READING_TOC_SITE_STORE))[READING_TOC_SITE_STORE];
        const pages=(await api.storage.local.get(READING_TOC_PAGE_RULES_STORE))[READING_TOC_PAGE_RULES_STORE];
        if(tool.id===READING_TOC_TOOL_ID){
          const saved=await api.storage.local.get([SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,MARKET_PROVENANCE_STORE]);
          const verified=await verifyOfficialReadingToc(saved[SIDEBAR_TOOL_STORE],saved[MARKET_PROVENANCE_STORE]);
          // The shared reader policy owns prelaunch admission and site stops.
          // Never request or expand Chrome access on this path.
          if(verified&&!tocSiteAllowed(sites,tool.id,target.url))
            throw new Error('当前网站已停用，请在工具设置中恢复');
          if(!tocGrantAllowed(saved[SIDEBAR_TOOL_STORE],sites,tool.id,target.url,
            saved[SIDEBAR_TOOL_ENABLE_STORE],verified))
            throw new Error('阅读目录未安装、已停用或安装数据无效，请检查扩展设置');
        }
        if(!readingTocPageAllowed(pages,tool.id,target.url))throw new Error('当前页面已设置为不可用');
        if(!target.origin||!tocSiteAllowed(sites,tool.id,target.url))
          throw new Error(tool.id===READING_TOC_TOOL_ID?'当前网站已停用，请在工具设置中恢复':'请在工具详情设置中授权当前网站');
        let id,sourceId;
        if(operation==='toc.navigate'){
          id=payload?.id;sourceId=payload?.sourceId;
          if(typeof id!=='string'||!/^h-\d{1,8}$/.test(id)||
             typeof sourceId!=='string'||!/^s-\d{1,8}$/.test(sourceId))
            throw new Error('章节标识无效');
        }
        await currentPageTarget.revalidate(target);
        assertSession(source,token);
        let response;
        try{
          response=await api.tabs.sendMessage(target.tabId,{
            protocol:READING_TOC_PROTOCOL,operation,toolId:tool.id,expectedUrl:target.url,installEpoch:revocationEpoch,
            ...(id?{id,sourceId}:{}),
            ...(operation==='toc.snapshot'&&payload?.refresh===true?{forceRefresh:true}:{})
          },{frameId:0,documentId:target.documentId});
        }catch(error){
          if(/receiving end does not exist|could not establish connection|cannot access contents|cannot access a chrome/i.test(
            String(error?.message||error)))
            throw new Error('网页目录脚本未接入或 Chrome 网站访问已受限，请刷新网页，或在 Chrome 扩展详情恢复该网站访问');
          throw error;
        }
        assertSession(source,token);
        await currentPageTarget.revalidate(target);
        if(!response?.ok)throw new Error(String(response?.error||'目录读取或跳转失败').slice(0,200));
        const data=response.data;
        if(!data||JSON.stringify(data).length>85000)throw new Error('目录数据超出大小限制');
        return data;
      }
      if(CLIP_OPERATIONS.includes(operation)){
        if(!currentPageTarget?.capture||!currentPageTarget?.revalidate||!api.tabs?.sendMessage)
          throw new Error('网页剪藏不可用');
        const target=currentPageTarget.capture();
        const grants=(await api.storage.local.get(CLIP_SITE_STORE))[CLIP_SITE_STORE];
        if(!target.origin||!installedSiteAllowed(grants,tool.id,target.url))
          throw new Error('当前网站的剪藏已停用或设置异常，请在工具设置中恢复');
        await currentPageTarget.revalidate(target);
        assertSession(source,token);
        const response=await api.tabs.sendMessage(target.tabId,{
          protocol:CLIP_PROTOCOL,operation,toolId:tool.id,expectedUrl:target.url,
          installEpoch:revocationEpoch
        },{frameId:0,documentId:target.documentId});
        assertSession(source,token);
        await currentPageTarget.revalidate(target);
        if(!response?.ok)throw new Error(String(response?.error||'剪藏失败').slice(0,200));
        const data=response.data;
        if(!data||typeof data.markdown!=='string'||typeof data.source!=='string'||
          new TextEncoder().encode(JSON.stringify(data)).length>160000)
          throw new Error('剪藏响应过大或格式无效');
        const latest=(await api.storage.local.get(CLIP_SITE_STORE))[CLIP_SITE_STORE];
        if(!installedSiteAllowed(latest,tool.id,target.url))
          throw new Error('网站剪藏授权已撤销');
        await assertInstalledTool(tool,revocationEpoch,'剪藏期间安装身份已变化');
        assertSession(source,token);return data;
      }
      if(operation==='tasks.open'){
        if(!payload||Array.isArray(payload)||Object.keys(payload).length!==1||
          typeof payload.taskId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,59}$/.test(payload.taskId))
          throw new Error('任务标识无效');
        const opened=await taskWorkbench.openTaskReview(payload.taskId,{assertAuthorized:async()=>{
          await assertInstalledTool(tool,revocationEpoch,'任务导航期间安装或授权已变更');
          await assertSidebarToolEnabled(api,tool.id);assertSession(source,token);
        }});
        if(!opened)throw new Error('任务管理或安装审阅未打开，请重试');
        // Opening a Chrome tab can finish after the user switched tools.
        if(sameInstance(source,token))suspendTool();
        return {opened:true};
      }
      if(operation!=='storage.get'&&operation!=='storage.set')throw new Error('不支持此操作');
      const key=payload?.key;
      if(typeof key!=='string'||!/^[a-zA-Z][a-zA-Z0-9._-]{0,59}$/.test(key))
        throw new Error('存储字段名称无效');
      const namespace=sidebarToolStorageKey(tool.id);
      const stored=(await api.storage.local.get(namespace))[namespace]||{};
      if(!stored||typeof stored!=='object'||Array.isArray(stored))throw new Error('工具数据无效');
      const library=isRecoveryLibrary(tool.id,key)?await toolLibraryStorage(stored,()=>canonicalSha256(tool)):null;
      const current=library?library.value:Object.hasOwn(stored,key)?stored[key]:null;
      if(operation==='storage.get'){
        const result=payload?.withEtag===true?{value:current,etag:await etagFor(current)}:{value:current};
        if(current!==null)await library?.assertCurrent?.();
        return result;
      }
      let encoded;
      try{encoded=JSON.stringify(payload.value);}
      catch{throw new Error('只能保存可序列化数据');}
      if(typeof encoded!=='string'||new TextEncoder().encode(encoded).byteLength>SIDEBAR_TOOL_DATA_LIMITS.itemBytes)
        throw Object.assign(new Error('单项工具数据超过 8 KB'),{code:'E_TOOL_DATA_LIMIT'});
      if(!sameInstance(source,token))throw new Error('工具界面已经切换');
      if(Object.hasOwn(payload||{},'ifMatch')){
        if(typeof payload.ifMatch!=='string'||!/^[a-f0-9]{64}$/.test(payload.ifMatch))
          throw new Error('存储版本参数无效');
        if(payload.ifMatch!==await etagFor(current))
          throw Object.assign(new Error('工具数据已在其他窗口修改，请重新打开确认'),{code:'E_STORAGE_CONFLICT'});
      }
      const parsed=JSON.parse(encoded);
      const next=library?library.replace(parsed):{...stored,[key]:parsed};
      if(Object.keys(next).length>SIDEBAR_TOOL_DATA_LIMITS.maxKeys||
        new TextEncoder().encode(JSON.stringify(next)).byteLength>SIDEBAR_TOOL_DATA_LIMITS.totalBytes)
        throw Object.assign(new Error('工具数据超过 32 KB'),{code:'E_TOOL_DATA_LIMIT'});
      if(Object.hasOwn(payload,'ifProxyReleased')){
        if(payload.ifProxyReleased!==true||!Object.hasOwn(payload,'ifMatch')||!tool.capabilities.includes('browser.proxy.managed'))
          throw Object.assign(new Error('代理释放守卫需要代理管理能力和有效的条件写入'),{code:'E_INVALID_ARGUMENT'});
        // The proxy Host uses this same tool lock for Enable. Even an identical
        // configuration and ETag cannot hide a route re-enabled before save.
        const settings=await api.proxy?.settings?.get?.({incognito:false});
        if(settings?.levelOfControl!=='controllable_by_this_extension')
          throw Object.assign(new Error('Chrome 已恢复代理控制，请核对当前线路'),{code:'E_CONFLICT'});
      }
      assertSession(source,token);
      // Only a static trusted caller can supply this lexical callback. It runs
      // after the tool lock and all asynchronous validation, before any effect.
      if(assertWrite)try{await assertWrite();}catch(error){error.writeIssued=false;throw error;}
      await library?.assertCurrent?.();
      await writeVerifiedLocalValue(api,namespace,next,stored,'工具数据');
      assertSession(source,token);
      // Only a verified single-item mutation with an explicit save intent counts.
      // Reorders, imports, settings changes, deletes and failed/unknown writes do not.
      if(tool.id==='prompt-shortcuts'&&key==='library'&&
         payload.analyticsIntent==='save_prompt'&&typeof payload.itemId==='string'){
        const before=Array.isArray(current?.items)?current.items:[];
        const after=Array.isArray(next[key]?.items)?next[key].items:[];
        const changed=after.filter(item=>{
          const old=before.find(row=>row?.id===item?.id);
          return JSON.stringify(old)!==JSON.stringify(item);
        });
        const removed=before.some(item=>!after.some(row=>row?.id===item?.id));
        if(!removed&&changed.length===1&&changed[0]?.id===payload.itemId&&
           typeof changed[0].body==='string'&&changed[0].body.trim())
          reportAnalytics('event.host_report','prompt.saved',tool.id,'sidepanel');
      }
      return Object.hasOwn(payload||{},'ifMatch')
        ?{saved:true,etag:await etagFor(parsed)}:{saved:true};
    });
  }
  const queued=new Map();
  function onMessage(event,exportPort=null) {
    // Window EventTarget invokes this with one event argument. Only our
    // mounted port callback supplies the closure-private second argument.
    if(exportPort!==null&&exportPort!==frameExportPort)return;
    // Sandbox pages have opaque origin; checking the claimed id/origin alone is insufficient.
    if(event.origin!=='null'||!sameInstance(event.source,event.data?.instance)||
       event.data?.protocol!==SIDEBAR_TOOL_PROTOCOL||event.data?.toolId!==active.id)return;
    const message=event.data;
    if(message.kind==='review-read-lost'){
      // A timed-out read cannot accept its payload. Retire this delivery channel,
      // preserving committed ACKs while closing any unresolved disclosures.
      reviewPort?.disconnect();reviewPort=null;
      return;
    }
    if(message.kind==='ui-confirm-cancel'){
      if(exportPort!==null||Object.keys(message).length!==5||
        typeof message.requestId!=='string'||!/^[1-9]\d{0,15}$/.test(message.requestId))return;
      // Window cancellation and port requests have no shared delivery order.
      // Never evict a tombstone for a potentially undelivered request. Once
      // capacity is exhausted, retire confirmation admission for this frame.
      if(!cancelledConfirmations.has(message.requestId)){
        if(cancelledConfirmations.size<128)cancelledConfirmations.add(message.requestId);
        else confirmationCancellationOverflow=true;
      }
      if(pendingAction?.kind==='confirmation'&&pendingAction.requestId===message.requestId)
        cancelActionReview('aborted');
      else if(confirmationCancellationOverflow&&pendingAction?.kind==='confirmation')cancelActionReview('invalidated');
      return;
    }
    if(message.kind==='ui-notify'){
      // Legacy request: no acknowledgment and no false promise of UI visibility.
      if(exportPort!==null||!frame||frame.contentWindow!==event.source||
         Object.keys(message).length!==5||!canPresentToolNotice())return;
      const payload=normalizeToolUiNotice(message.payload);
      if(payload&&toolUiNoticeRate.allow(instance))
        view.showToast('「'+active.title+'」：'+payload.message,
          {...payload,owner:instance});
      return;
    }
    if(message.kind==='ui-notify-handle'){
      // Only the exact, already-authorized opaque iframe may affect its
      // own notice. Monotonic handle IDs and revisions prevent replays.
      if(!exportPort||exportPort!==frameExportPort||
         !frame||frame.contentWindow!==event.source||
         typeof message.requestId!=='string'||
         !/^n[1-9]\d{0,12}$/.test(message.requestId)||!['open','update','dismiss'].includes(message.command)||
         !/^n-[1-9]\d{0,8}$/.test(message.handleId)||
         !Number.isSafeInteger(message.revision)||message.revision<0||
         Object.keys(message).length!==(message.command==='dismiss'?8:9))return;
      const reply=(status,reason='',retryAfterMs=0)=>{
        if(!sameInstance(event.source,message.instance))return;
        try{event.source.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'ui-notify-receipt',
          instance:message.instance,toolId:message.toolId,requestId:message.requestId,
          status,reason,retryAfterMs},'*');}catch{/* Never retry an unknown UI effect. */}
      };
      if(!canPresentToolNotice()){reply('rejected','unavailable');return;}
      pruneToolNoticeHandles();
      const index=Number(message.handleId.slice(2));
      if(message.command==='open'){
        if(message.revision!==0||index<=noticeHandleSequence){
          reply('rejected','replay');return;
        }
        // Consume even a malformed open attempt before inspecting its payload.
        noticeHandleSequence=index;
        const payload=normalizeToolUiNotice(message.payload);
        if(!payload){reply('rejected','invalid_payload');return;}
        const admission=toolUiNoticeRate.admit(instance);
        if(!admission.accepted){
          reply('rejected','rate_limited',admission.retryAfterMs);return;
        }
        const toastId=view.addToolToast('「'+active.title+'」：'+payload.message,payload,instance);
        if(toastId===null){reply('rejected','overflow');return;}
        const record={instance,toastId,revision:0,updates:0,timer:null};
        record.timer=setTimeout(()=>{
          if(noticeHandles.get(message.handleId)!==record)return;
          noticeHandles.delete(message.handleId);view.dismissToast(record.toastId);
        },TOOL_UI_NOTICE_HANDLE_TTL_MS);
        record.timer?.unref?.(); // Node Host tests must not stay alive for 30 minutes.
        noticeHandles.set(message.handleId,record);
        reply('accepted','host_state');return;
      }
      const record=noticeHandles.get(message.handleId);
      if(!record||record.instance!==instance||!view.hasToast(record.toastId,instance)){
        if(record){clearTimeout(record.timer);noticeHandles.delete(message.handleId);}
        reply('rejected','not_found');return;
      }
      if(message.revision!==record.revision+1){
        reply('rejected','replay');return;
      }
      record.revision=message.revision; // consume before validating content
      if(message.command==='dismiss'){
        clearTimeout(record.timer);noticeHandles.delete(message.handleId);
        view.dismissToast(record.toastId);reply('accepted','dismissed');return;
      }
      const payload=normalizeToolUiNotice(message.payload);
      if(!payload){reply('rejected','invalid_payload');return;}
      if(record.updates>=TOOL_UI_NOTICE_HANDLE_MAX_UPDATES){
        reply('rejected','update_limit');return;
      }
      const changed=view.updateToolToast(record.toastId,'「'+active.title+'」：'+payload.message,
        payload,instance);
      if(!changed){clearTimeout(record.timer);noticeHandles.delete(message.handleId);
        reply('rejected','not_found');return;}
      record.updates++;
      reply('accepted','host_state');return;
    }
    if(message.kind==='request'&&message.operation==='tool.page.open'){
      if(typeof message.requestId!=='string'||!/^[1-9]\d{0,15}$/.test(message.requestId))return;
      const source=event.source,token=instance,tool=active,epoch=frameRevocationEpoch;
      const reply=(ok,result,error)=>{if(sameInstance(source,token))source.postMessage({
        protocol:SIDEBAR_TOOL_PROTOCOL,kind:'response',instance:token,toolId:tool.id,
        requestId:message.requestId,ok,...(ok?{result}:{error:{
          code:String(error?.code||'E_PAGE').slice(0,64),
          message:String(error?.message||error).slice(0,250)}})
      },'*');};
      if(!exportPort||Object.keys(message).length!==7){
        reply(false,null,Object.assign(new Error('缺少可信点击凭据'),{code:'E_USER_GESTURE_REQUIRED'}));
        return;
      }
      void openOwnToolPage({tool,token,epoch,target:message.payload,source}).then(
        result=>reply(true,result),error=>reply(false,null,error));
      return;
    }
    if(message.kind==='open-ai-settings'){
      // The closure-private port proves a current native click. This action can
      // only open the existing trusted Sheet; it cannot infer or write settings.
      if(!exportPort||Object.keys(message).length!==5)return;
      const tool=active,epoch=frameRevocationEpoch,source=event.source,token=message.instance;
      const current=()=>sameInstance(source,token)&&frameExportPort===exportPort&&active===tool&&
        frameRevocationEpoch===epoch&&visible&&!readOnlyPreview&&!tocSettingsOpen&&
        conversationVisible&&conversationOpen&&tool.capabilities.includes('ai.generate')&&
        !installedReadError&&!enableReadError&&!revocationReadError;
      if(!current()||typeof openAIProviderSettings!=='function')return;
      void (async()=>{
        try{
          await assertSidebarToolEnabled(api,tool.id);
          await assertInstalledTool(tool,epoch,'工具安装身份已变化');
          if(current())openAIProviderSettings();
        }catch{/* A retired or revoked instance cannot open trusted settings. */}
      })();
      return;
    }
    if(message.kind==='conversation-state'){
      if(frame?.contentWindow===event.source&&typeof message.visible==='boolean'&&typeof message.open==='boolean')
        setConversationState({visible:message.visible,open:message.open});
      return;
    }
    if(message.kind==='ai-guard-response'){
      if(active?.id===PROMPT_ID&&promptHost)promptHost.onGuardResponse(message,event.source);
      return;
    }
    if(message.kind==='draft'){
      if(typeof message.text==='string'&&message.text.length<=150000)
        frameDraft=message.text+(message.truncated===true?'\n（内容过长，仅保留前 150000 字符）':'');
      return;
    }
    if(message.kind==='status'){
      if(message.state==='ready'){
        // Sandbox readiness cannot erase why the official React route was
        // rejected. Package readiness and trusted admission are separate.
        notice(bookmarkFallbackNotice);
        lastHostHeight=null;
        sendToolAvailableHeight();
        reportReadyOpen(message.instance);
        if(active?.id===ADBLOCK_ID&&pendingAdblockSettingsInstance===message.instance){
          pendingAdblockSettingsInstance=null;
          event.source.postMessage({protocol:'opendesk.adblock.ui.v1',
            kind:'settings',toolId:ADBLOCK_ID,instance:message.instance},'*');
        }
      }
      else if(message.state==='error')notice(active.title+'：'+String(message.message||'').slice(0,240),true);
      return;
    }
    if(message.kind==='dirty'){
      toolDirty=true;
      changedEditState();
      if(readOnlyPreview)previewDirty=true;
      render();
      return;
    }
    if(message.kind==='edit-state'){
      if(typeof message.dirty==='boolean'&&typeof message.busy==='boolean'){
        const changed=toolDirty!==message.dirty||toolSaving!==message.busy;
        toolDirty=message.dirty;toolSaving=message.busy;
        if(changed)changedEditState();
        if(!toolSaving&&status.textContent===toolBusyNotice)notice('');
        render();
      }
      return;
    }
    if(message.kind==='navigation-state'){
      if(!hasCurrentNavigation())return;
      if(active?.id==='web-markdown-clipper'&&
         Object.hasOwn(clipNavigationTitles,message.page)){
        toolNavigation=null;navigationProjectionRevision++;
        clipPage=message.page;render();
      }else{
        acceptNavigation(message.state,message.revision);
      }
      return;
    }
    if(message.kind==='resize'){
      // Legacy content hints have no sizing authority. Host CSS is the sole
      // owner; accepting them again creates viewport/content feedback loops.
      return;
    }
    if(message.kind!=='request'||typeof message.requestId!=='string'||message.requestId.length>32||typeof message.operation!=='string')return;
    let rateExceeded=false;
    if(message.operation==='knowledge.editorState'){
      // This bounded notification has no content API cost or external effect.
      rateExceeded=false;
    }else if(knowledgeOperation(message.operation)){
      if(Date.now()-knowledgeWindowStart>=60000){knowledgeWindowStart=Date.now();knowledgeRequestCount=0;}
      rateExceeded=++knowledgeRequestCount>100;
    }else{
      if(Date.now()-requestWindow>=60000){requestCount=0;requestWindow=Date.now();}
      // Every accepted read must reply, never silently time out.
      rateExceeded=++requestCount>120;
    }
    const token=instance,source=event.source,tool=active,revocationEpoch=frameRevocationEpoch;
    const cookieReadCapability=tool.id==='cookie-editor'&&!readOnlyPreview&&
      (['browser.cookies.get','browser.cookies.getAll','browser.cookies.getAllPage',
        'browser.cookies.getCurrentStore','browser.cookies.getPartitionKey'].includes(message.operation)?'read':
        ['browser.cookies.observe.getStatus','browser.cookies.observe.read'].includes(message.operation)?'observe':
        message.operation==='browser.cookies.clearSite'&&message.payload?.preview===true?'clear':null);
    const cookieReadOrigin=cookieReadCapability&&typeof message.payload?.url==='string'&&websiteOrigin(message.payload.url);
    const cookieReadPage=cookieReadCapability&&currentPageTarget?.snapshot;
    const cookieReadRevision=cookiePageRevision;
    const cookieReadGrant=cookieReadCapability&&cookieCapabilityGrantFor(cookieGrantRow(tool),
      cookieReadOrigin,cookieReadCapability,tool)?.grantEpoch;
    const assertCookieReadPage=()=>{
      if(!cookieReadOrigin||cookieReadOrigin!==cookieReadPage?.origin||cookieReadRevision!==cookiePageRevision||
         classifyCookiePageTransition(cookieReadPage,currentPageTarget?.snapshot)!=='ignore')
        throw Object.assign(new Error('网页已切换，请重新读取当前网页'),{code:'E_DOCUMENT_CHANGED'});
    };
    const verifiedGesture=((typeof message.operation==='string'&&
       message.operation.startsWith('cookieAccount.'))||
      message.operation==='cookieEditor.import.begin'||
      message.operation==='cookieEditor.write.begin'||
      message.operation==='cookieEditor.clear.begin'||
      message.operation==='cookieEditor.export.begin'||message.operation==='tasks.configure'||message.operation==='tasks.start'||message.operation==='controllers.start')&&
      globalThis.navigator?.userActivation?.isActive===true;
    const observeClick=message.operation==='browser.cookies.observe.start'&&exportPort?{
      document:{...currentPageTarget?.snapshot},
      grant:{...cookieSiteRecord(tool,websiteOrigin(currentPageTarget?.snapshot?.url))},
      expiresAt:Date.now()+8000
    }:null;
    const exportClick=message.operation==='cookieEditor.export.begin'?{
      grantEpoch:cookieSiteRecord(tool,websiteOrigin(currentPageTarget?.snapshot?.url))?.grantEpoch,
      document:{...currentPageTarget?.snapshot},generation:cookieExportGate.generation}:null;
    const reply=(ok,result,error)=>{
      if(sameInstance(source,token))source.postMessage({
        protocol:SIDEBAR_TOOL_PROTOCOL,kind:'response',instance:token,toolId:tool.id,
        requestId:message.requestId,ok,...(ok?{result}:{error:{code:String(error?.code||'E_TOOL').slice(0,64),
          message:String(error?.message||error).slice(0,250)}})
      },'*');
    };
    const budget=checkSidebarToolRequestBudget(message);
    if(!budget.ok){
      reply(false,null,Object.assign(new Error('工具请求未通过容量或格式检查'),{code:budget.code}));
      return;
    }
    if(message.operation==='videoSVIP.stop'){
      if(Object.keys(message).length!==7||tool.id!==VIDEO_SVIP_ID||readOnlyPreview||getDisplaySurface()!=='sidebar'||
         !tool.capabilities.includes(VIDEO_SVIP_CAPABILITY)||!message.payload||Array.isArray(message.payload)||
         typeof message.payload!=='object'||Object.keys(message.payload).length){
        reply(false,null,Object.assign(new Error('停止识别请求无效'),{code:'E_SCHEMA'}));
        return;
      }
      ++videoSVIPStopEpoch;
      const opening=videoSVIPOpening;
      stopVideoSVIPWatch(true);
      if(opening?.committed)void opening.result.then(()=>reply(true,{stopped:true}));
      else reply(true,{stopped:true});
      return;
    }
    if(message.operation==='videoSVIP.acknowledgeOpen'){
      const delivered=videoSVIPReceipt;
      if(!delivered||delivered.source!==source||delivered.token!==token||delivered.tool!==tool||
         delivered.epoch!==revocationEpoch||Object.keys(message.payload??{}).length!==1||
         message.payload.receipt!==delivered.receipt.id){
        reply(true,{acknowledged:false});return;
      }
      void locked('video-svip:open',async()=>{
        assertSession(source,token);
        return acknowledgeVideoSVIPOpen(api,delivered.receipt);
      }).then(acknowledged=>{
        if(videoSVIPReceipt===delivered)videoSVIPReceipt=null;
        reply(true,{acknowledged});
      },error=>reply(false,null,error));
      return;
    }
    if(message.operation==='videoSVIP.openOfficial'){
      if(rateExceeded||!exportPort||Object.keys(message).length!==7||tool.id!==VIDEO_SVIP_ID||
         readOnlyPreview||getDisplaySurface()!=='sidebar'){
        reply(false,null,Object.assign(new Error('原站观看需要当前视频会员侧栏的真实点击'),{code:'E_USER_GESTURE_REQUIRED'}));
        return;
      }
      if(videoSVIPOpening){
        const code=videoSVIPOpening.committed?'E_OUTCOME_UNKNOWN':'E_VIDEO_WATCH_UNAVAILABLE';
        reply(false,null,Object.assign(new Error('上次原站操作仍在处理'),{code}));
        return;
      }
      const watch=videoSVIPWatchSession,revision=videoSVIPPageRevision,deadline=Date.now()+6000;
      const opening={id:globalThis.crypto.randomUUID(),abort:new AbortController(),committed:false,approve:null,result:null};
      const assertCurrent=()=>{
        opening.abort.signal.throwIfAborted();
        assertSession(source,token);
        if(!visible||toolParked||active!==tool||frameExportPort!==exportPort||
           frameRevocationEpoch!==revocationEpoch||revision!==videoSVIPPageRevision||Date.now()>=deadline||
           videoSVIPWatchSession!==watch||watch?.ready!==true||watch.source!==source||watch.token!==token)
          throw Object.assign(new Error('视频页面或打开请求已变化，请重新识别'),{code:'E_DOCUMENT_STALE'});
      };
      const assertInstalled=async()=>{
        if(!await admittedOfficialVideoSVIP(tool,revocationEpoch))
          throw Object.assign(new Error('视频会员安装状态或授权已变化'),{code:'E_VIDEO_TRUST'});
      };
      videoSVIPOpening=opening;
      opening.result=locked('video-svip:open',()=>openVideoSVIPOfficial({api,tool,currentPageTarget,
        assertCurrent,assertInstalled,watchNonce:watch?.nonce,opening,installEpoch:revocationEpoch},message.payload))
        .then(({targetObserved,receipt})=>{
          if(!sameInstance(source,token))return;
          videoSVIPReceipt={source,token,tool,epoch:revocationEpoch,receipt};
          reply(true,{targetObserved,receipt:receipt.id});
        },error=>reply(false,null,opening.abort.signal.reason??error))
        .finally(()=>{videoSVIPOpening=null;});
      void opening.result.catch(()=>{});
      return;
    }
    if(message.operation==='ui.confirm'){
      if(!exportPort){reply(false,null,Object.assign(new Error('确认需要当前用户操作'),{code:'E_GESTURE'}));return;}
      const navigation=message.navigation;
      let navigationContext=null;
      if(navigation){
        const original=confirmationNavigation;confirmationNavigation=null;
        const expected=original&&{action:original.action,page:original.page,revision:original.revision,
          ...(original.action==='header'?{actionId:original.actionId}:{})};
        if(!original||original.tool!==tool||original.token!==token||original.epoch!==revocationEpoch||
          original.page!==toolNavigation?.page||original.revision!==toolNavigationRevision||
          original.snapshot!==toolNavigation||original.projectionRevision!==navigationProjectionRevision||
          original.editRevision!==editRevision||toolSaving||
          !navigation||typeof navigation!=='object'||Array.isArray(navigation)||
          Object.keys(navigation).length!==Object.keys(expected).length||
          !Object.keys(expected).every(key=>navigation[key]===expected[key])){
          reply(false,null,Object.assign(new Error('原导航操作已失效'),{code:'E_GESTURE'}));return;
        }
        navigationContext=original;
      }
      if(Object.keys(message).length!==(navigation?8:7)){
        reply(false,null,Object.assign(new Error('确认内容无效'),{code:'E_UI_CONFIRM_INPUT'}));return;
      }
      void requestToolConfirmation(tool,token,revocationEpoch,message.payload,{requestId:message.requestId,navigation:navigationContext})
        .then(result=>reply(true,result),error=>reply(false,null,error));
      return;
    }
    if(message.operation==='knowledge.editorState'){
      // Set the guard immediately; do not queue it behind content operations.
      void dispatch(message.operation,message.payload,tool,source,token,revocationEpoch,verifiedGesture,exportClick).then(result=>reply(true,result),error=>reply(false,null,error));
      return;
    }
    if(rateExceeded){reply(false,null,new Error(knowledgeOperation(message.operation)?'工具请求过于频繁，请稍后重试':'工具请求过于频繁，请一分钟后重试'));return;}
    if(message.operation.startsWith('reviewFacts.')){
      // The installer uses this same lock for disable, removal and replacement.
      // Keep it through postMessage, including the last frame and site checks.
      const route=declaredDocumentSubscription(tool)?.subscription;
      const operation=message.operation.slice('reviewFacts.'.length);
      const denied=()=>Object.assign(new Error('本安装未获审阅通知授权'),{code:'E_SUBSCRIPTION_DENIED'});
      if(readOnlyPreview||!isReviewFact(route)||!revocationEpoch||!['list','read','ack'].includes(operation)||
        Object.keys(message).length!==7){reply(false,null,denied());return;}
      void locked('tool:'+tool.id,async()=>{
        const check=async()=>{
          await assertInstalledTool(tool,revocationEpoch,'订阅安装已改变');
          await assertSidebarToolEnabled(api,tool.id);
          if(!await api.permissions.contains({origins:[route.site+'/*']}))throw denied();
          assertSession(source,token);
        };
        const packageHash=await sidebarToolPackageHash(tool);
        await check();
        if(!reviewPort){
          const port=api.runtime.connect({name:'review-facts:'+tool.id+':'+token});
          port.onDisconnect.addListener(()=>{if(reviewPort===port)reviewPort=null;});
          reviewPort=port;
        }
        const port=reviewPort;
        const response=await api.runtime.sendMessage({protocol:WEB_TASK_PROTOCOL,kind:'review-fact',operation,
          consumerId:tool.id,generation:revocationEpoch,packageHash,instance:token,payload:message.payload});
        if(!response?.ok)throw denied();
        await check();
        if(port!==reviewPort)throw denied();
        reply(true,response.data);
      }).catch(error=>reply(false,null,error));
      return;
    }
    let ownedMediaCapture=null;
    if(!readOnlyPreview&&message.operation==='media.detect'&&message.payload&&Object.hasOwn(message.payload,'tabRef')){
      try{
        if(tool.id!==MEDIA_ID||!tool.capabilities.includes(MEDIA_CAPABILITY)||getDisplaySurface()!=='sidebar')
          throw Object.assign(new Error('所属标签页的媒体检测需要可信侧栏'),{code:'E_OWNER'});
        const {tabRef}=normalizeBrowserOperation('browser.tabs.getOwned',message.payload);
        if(!currentPageTarget?.capture||!currentPageTarget?.revalidate)throw mediaDocumentChanged();
        ownedMediaCapture={tabRef,target:currentPageTarget.capture(),revision:mediaPageRevision};
      }catch(error){reply(false,null,error);return;}
    }
    let regionRequest=null;
    if(message.operation==='clip.region'||message.operation==='clip.region.cancel'){
      try{
        assertSession(source,token);
        if(readOnlyPreview||!tool.capabilities.includes(CLIP_CAPABILITY))throw clipRegionError();
        regionRequest=prepareClipRegion(message.operation,message.payload,tool,source,token,revocationEpoch);
      }catch(error){reply(false,null,error);return;}
    }
    const proxyAction=proxyActionGate.begin(tool.id,message.operation);
    const importBegin=message.operation==='cookieEditor.import.begin';
    const cookieBatch=tool.id==='cookie-editor'&&message.operation==='browser.cookies.setMany';
    const importAdmission=importBegin||cookieBatch?createCookieImportAdmission(importBegin?
      COOKIE_IMPORT_BEGIN_BUDGET_MS:COOKIE_IMPORT_BATCH_BUDGET_MS):null;
    // Serialize mutations for each tool; concurrent set operations cannot overwrite each other.
    const previous=queued.get(tool.id)||Promise.resolve();
    const videoEnableEpoch=videoShortcutEpoch;
    const videoStopEpoch=videoSVIPStopEpoch;
    const checkVideoEnable=()=>{
      if(tool.id===VIDEO_SPEED_ID&&message.operation==='videoSpeed.shortcuts.enable'&&
         videoEnableEpoch!==videoShortcutEpoch)
        throw Object.assign(new Error('快捷键偏好已变更'),{code:'E_VIDEO_SHORTCUT_STALE'});
    };
    const pendingWork=previous.catch(()=>{}).then(()=>{
      checkVideoEnable();
      proxyAction.assertCurrent();
      if(cookieReadCapability)assertCookieReadPage();
      return dispatch(message.operation,message.payload,tool,source,token,revocationEpoch,verifiedGesture,exportClick,exportPort,null,proxyAction,observeClick,regionRequest,importAdmission,ownedMediaCapture,videoStopEpoch);
    });
    const work=importAdmission?Promise.race([pendingWork,importAdmission.expiry]):pendingWork;
    if(message.operation==='storage.set'||message.operation==='clipNotes.setPreference')queued.set(tool.id,work);
    work.then(async result=>{
      if(importBegin){
        importAdmission.check();
        assertSession(source,token);
        reply(true,result);
        return;
      }
      if(cookieBatch){
        // The dispatcher already verified this exact batch and stripped all
        // Cookie data. A later revocation fences continuation, not this receipt.
        assertSession(source,token);
        reply(true,result);
        return;
      }
      if(!readOnlyPreview){
        try{
          await assertSidebarToolEnabled(api,tool.id);
          const epochs=requireHostRevocationEpochs((await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]);
          if((epochs?.[tool.id]??null)!==revocationEpoch)throw new Error('工具请求已撤销，请核对实际结果');
        }catch(error){
          if(message.operation==='knowledge.create'||message.operation==='knowledge.update')
            throw Object.assign(new Error('保存后无法交付回执，请先核对收件箱，不要重复提交'),{code:'E_OUTCOME_UNKNOWN'});
          throw error;
        }
      }
      assertSession(source,token);
      if(cookieReadCapability){
        assertCookieReadPage();
        const [hash,grants,permitted]=await Promise.all([sidebarToolPackageHash(tool),
          api.storage.local.get(BROWSER_MENU_GRANTS_STORE),
          api.permissions?.contains?.(cookieChromeRequest(cookieReadOrigin,false))]);
        const stored=grants[BROWSER_MENU_GRANTS_STORE]?.[tool.id];
        const grant=cookieCapabilityGrantFor(stored,cookieReadOrigin,cookieReadCapability,tool);
        if(stored?.version!==tool.version||stored.packageHash!==hash||stored.installEpoch!==revocationEpoch||
           !cookieReadGrant||grant?.grantEpoch!==cookieReadGrant||grant?.[cookieReadCapability]!==true||
           message.payload?.includeValues===true&&(grant.values!==true||grant===stored.cookieAllSites&&grant.valueConsent!==true)||!permitted)
          throw Object.assign(new Error('Cookie 权限已变化，请重新检查'),{code:'E_GRANT_REVOKED'});
        const observed=await currentPageTarget.revalidate(cookieReadPage,{sameDocument:true});
        assertSession(source,token);assertCookieReadPage();
        if(classifyCookiePageTransition(cookieReadPage,observed)!=='ignore')
          throw Object.assign(new Error('网页已切换，请重新读取当前网页'),{code:'E_DOCUMENT_CHANGED'});
        if(cookieCapabilityGrantFor(cookieGrantRow(tool),cookieReadOrigin,cookieReadCapability,tool)?.grantEpoch!==cookieReadGrant)
          throw Object.assign(new Error('Cookie 权限已变化，请重新检查'),{code:'E_GRANT_REVOKED'});
      }
      if(['browser.launch.consume','browser.page.getSelection'].includes(message.operation)&&
         (!Number.isFinite(result?.expiresAt)||Date.now()>=result.expiresAt))
        throw Object.assign(new Error('选区在交付前已过期；不能重放旧领取'),{code:'E_LAUNCH_EXPIRED'});
      checkVideoEnable();
      if(message.operation==='clip.region'){
        const receipt=clipRegionResults.get(result);
        const assertRegion=()=>{
          if(!receipt||clipRegionSessions.get(receipt.id)!==receipt.session||
             receipt.session.cancelled||receipt.session.source!==source||receipt.session.token!==token)
            throw clipRegionError();
          assertSession(source,token);
        };
        assertRegion();await currentPageTarget.revalidate(receipt.session.target);assertRegion();
        if(result.append===true)clipRegionContinuation=receipt.session;
      }
      reply(true,result);
    }).catch(error=>{
      const unsent=cookieBatch&&!importAdmission.submitted&&
        !['E_COOKIE_BATCH_EXPIRED','E_COOKIE_NOT_SUBMITTED'].includes(error?.code);
      reply(false,null,unsent?Object.assign(new Error(error?.message||'未提交 Cookie 批次'),
        {code:'E_COOKIE_NOT_SUBMITTED'}):error);
    }).finally(()=>{
      importAdmission?.stop();
      if(regionRequest&&message.operation==='clip.region'){
        if(!regionRequest.finished)void cancelClipRegion(regionRequest);
        regionRequest.finished=true;
        retireClipRegion(regionRequest);
      }
    });
    work.finally(()=>{if(queued.get(tool.id)===work)queued.delete(tool.id);}).catch(()=>{});
  }
  const admittedList=admittedSidebarToolPackages;
  // Other Side Panels may update/uninstall a tool. Revoke the old iframe immediately.
  const onToolStorageChanged=(changes,area)=>{
    if(disposed||area!=='local')return;
    if(Object.hasOwn(changes||{},VIDEO_SPEED_GLOBAL_STORE)&&active?.id===VIDEO_SPEED_ID&&
       frame?.contentWindow&&!readOnlyPreview){
      // Raw local state is only a change notification. SW independently admits
      // the current installation before projecting an enabled preference.
      const currentFrame=frame,currentInstance=instance,currentTool=active,epoch=frameRevocationEpoch;
      void api.runtime.sendMessage({protocol:VIDEO_SPEED_GLOBAL_PROTOCOL,toolId:VIDEO_SPEED_ID,
        operation:'videoSpeed.global.status',payload:{},installEpoch:epoch}).then(response=>{
        if(!disposed&&frame===currentFrame&&instance===currentInstance&&active===currentTool&&response?.ok)
          frame.contentWindow.postMessage({protocol:VIDEO_SPEED_GLOBAL_PROTOCOL,kind:'preference',state:response.data},'*');
      }).catch(()=>{});
    }
    if(Object.hasOwn(changes||{},sidebarToolStorageKey(VIDEO_SPEED_ID))){
      const value=changes[sidebarToolStorageKey(VIDEO_SPEED_ID)]?.newValue;
      const enabled=Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&
        value.shortcutsEnabled===true);
      ++videoShortcutEpoch;videoShortcutPreferenceOff=!enabled;
      // Invalidate queued keys and pending enable BEFORE notifying the exact iframe.
      if(!enabled)videoShortcutSession=null;
      if(active?.id===VIDEO_SPEED_ID&&frame?.contentWindow&&!readOnlyPreview)
        frame.contentWindow.postMessage({protocol:'opendesk.video-speed.shortcut.v1',
          kind:'preference',enabled},'*');
    }
    if(active?.id===TRUSTED_KNOWLEDGE_ID&&
       Object.hasOwn(changes||{},sidebarToolStorageKey(TRUSTED_KNOWLEDGE_ID))){
      knowledgeDataGeneration++;nativeUI?.kind==='knowledge'&&nativeUI.invalidate();
    }
    if(active?.id===TRUSTED_AI_PROXY_ID&&nativeUI?.kind==='ai-proxy'&&
       Object.hasOwn(changes||{},sidebarToolStorageKey(TRUSTED_AI_PROXY_ID)))
      frameRoot.dispatchEvent(new Event('opendesk-ai-proxy-storage-changed'));
    // SW may record a genuine install intent while the first-party UI is open.
    if(changes?.[DEFAULT_PREINSTALL_STORE]?.newValue?.state==='pending')
      void runDefaultPreinstall();
    if([SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,SIDEBAR_TOOL_STORE,
      BROWSER_MENU_GRANTS_STORE].some(key=>Object.hasOwn(changes||{},key)))
      (cookieImportGate.revoke(),cookiePageImportGate.revoke(),cookieWriteGate.revoke(),cookieClearGate.revoke(),cookieExportGate.revoke());
    if([SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,SIDEBAR_TOOL_STORE]
      .some(key=>Object.hasOwn(changes||{},key))){
      invalidateCookieAdmission();
      if(active?.id==='cookie-editor')render();
    }
    if([SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,SIDEBAR_TOOL_STORE].some(key=>Object.hasOwn(changes||{},key)))
      if(pendingAction)cancelActionReview('invalidated');
    if([CLIP_SITE_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,SIDEBAR_TOOL_STORE]
      .some(key=>Object.hasOwn(changes||{},key)))clearClipRegions();
    if(Object.hasOwn(changes||{},SIDEBAR_TOOL_ENABLE_STORE)){
      enableReadEpoch++;enableRecords=changes[SIDEBAR_TOOL_ENABLE_STORE]?.newValue;
      try{requireToolEnableRecords(enableRecords);enableReadError=false;}catch{enableReadError=true;}
      if(active&&!readOnlyPreview&&(enableReadError||!sidebarToolEnabled(enableRecords,active.id))){
        if(toolDirty||toolSaving||knowledgeDirty)recoverableDrafts.set(active.id,frameDraft||'未收到可恢复的表单内容；工具已安全停止。');
        destroyFrame();toolDirty=false;toolSaving=false;knowledgeDirty=false;tocSettingsOpen=true;
      }
      render();
    }
    if(Object.hasOwn(changes||{},BROWSER_MENU_GRANTS_STORE)){
      const origin=cookiePermissionOrigin();
      const previouslyManaged=active?.id==='cookie-editor'&&cookieHasManageGrant(active,origin);
      menuEpoch++;menuGrants=changes[BROWSER_MENU_GRANTS_STORE]?.newValue||{};
      cancelPageImportReview?.();
      // Destroy the old decrypted iframe, then retain a nonprivileged app.
      if(active?.id==='cookie-editor'&&!readOnlyPreview&&frame&&previouslyManaged&&
        !cookieHasManageGrant(active,origin)){
        const settingsOpen=tocSettingsOpen;
        retireUntrustedTool();
        mountTool(active,{settingsOpen});
        notice('Cookie 授权已撤销，旧数据已清除。',true);
      }
      if(active?.id===TRUSTED_BOOKMARK_ID&&nativeUI?.kind==='bookmark'){
        const grant=menuGrants?.[TRUSTED_BOOKMARK_ID];
        if(grant?.bookmarkFull!==true||grant.version!==active.version||
           grant.installEpoch!==frameRevocationEpoch){
          destroyFrame();tocSettingsOpen=true;
          notice('完整书签授权已撤销，已清除可信视图中的书签数据。',true);
        }
      }
      render();
      if(isCookieTool(active)&&frame&&instance)
        frame.contentWindow?.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,
          kind:'cookie-grants-changed',instance,toolId:active.id},'*');
    }
    if(Object.hasOwn(changes||{},CAPTURE_SITE_STORE)){
      captureSiteEpoch++;captureGrants=changes[CAPTURE_SITE_STORE]?.newValue;render();
      // Revoking capture stops future page reads; explicitly saved local assets remain available.
    }
    if(Object.hasOwn(changes||{},READING_TOC_SITE_STORE)){
      siteEpoch++;siteGrants=changes[READING_TOC_SITE_STORE]?.newValue||{};render();
    }
    if(Object.hasOwn(changes||{},READING_TOC_VISIBILITY_STORE)){
      tocVisibilityEpoch++;tocVisibility=changes[READING_TOC_VISIBILITY_STORE]?.newValue||{};render();
    }
    if(Object.hasOwn(changes||{},READING_TOC_PAGE_RULES_STORE)){
      tocPageRulesEpoch++;tocPageRules=changes[READING_TOC_PAGE_RULES_STORE]?.newValue||{};render();
    }
    if(Object.hasOwn(changes||{},CLIP_SITE_STORE)){
      const change=changes[CLIP_SITE_STORE];
      clipSiteEpoch++;clipGrants=change?.newValue;
      // A revoked body-read grant also discards already visible content
      // in the active clipper iframe; never leave cached body text on screen.
      if(active?.capabilities.includes(CLIP_CAPABILITY)&&!readOnlyPreview){
        const oldBlocked=blockedInstalledOrigins(change?.oldValue,active.id);
        const newBlocked=blockedInstalledOrigins(clipGrants,active.id);
        if(newBlocked.some(origin=>!oldBlocked.includes(origin))||
           !installedSiteAllowed(clipGrants,active.id,currentPageTarget?.snapshot?.url)){
          suspendTool();notice('网站剪藏授权已撤销；已关闭含正文的工具界面。',true);
        }
      }
      render();
    }
    if(Object.hasOwn(changes||{},TOOL_REVOCATION_EPOCHS_STORE)){
      revocationReadEpoch++;
      try{revocationEpochs=requireHostRevocationEpochs(changes[TOOL_REVOCATION_EPOCHS_STORE]?.newValue);}
      catch(error){notice(error.message,true);return;}
      if(active&&!readOnlyPreview&&frameRevocationEpoch!==(revocationEpochs[active.id]??null)){
        navigationAllowed=false;toolNavigation=null;clipPage=null;
        if(active.id===VIDEO_SVIP_ID){
          stopVideoSVIPWatch();
          frame?.contentWindow?.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,
            kind:'page-changed',instance,toolId:VIDEO_SVIP_ID},'*');
        }
        if(nativeUI||nativePending){
          destroyFrame();tocSettingsOpen=true;render();
          notice('可信工具安装代际已撤销；请重新打开已核验工具。',true);
        }else if(toolParked){
          retireUntrustedTool();
          notice('当前工具实例已撤销；已保留可复制草稿，请核对后重新打开。',true);
        }else{
          render();
          notice('当前工具实例已撤销；草稿仍在当前页面，请复制后重新打开。',true);
        }
      }
    }
    // Do not refresh the native view for every TIME_REVIEW_KEY write: the
    // Host persists status reads, and echoing them would form a poll loop.
    if(!Object.hasOwn(changes||{},SIDEBAR_TOOL_STORE))return;
    catalogEpoch++;
    let fresh;
    try{
      fresh=requireCompleteInstalledSidebarTools(changes[SIDEBAR_TOOL_STORE]?.newValue);
      installedReadError=false;
    }catch(error){
      installedReadError=true;retireUntrustedTool();
      render();
      notice((error?.code||'E_STORAGE_CORRUPT')+'：本机安装记录异常，已停止操作以保留原数据。',true);
      return;
    }
    const selected=active&&fresh.find(row=>row.id===active.id);
    const invalidated=active&&!readOnlyPreview&&(!selected||!samePackage(selected,active));
    if(invalidated)suspendTool();
    installed=fresh;
    if(pendingAction?.toolId&&!fresh.some(row=>row.id===pendingAction.toolId))cancelActionReview();
    if(!busy && pending) {
      const current=toolById(pending.id);
      const stillReviewed=(!current&&!pendingBaseline) ||
        (current&&pendingBaseline&&samePackage(current,pendingBaseline));
      if(!stillReviewed&&!canCheckConcurrentPreinstall(current)){
        fileSelection++;resetReview();patchToolField(view, fileInput, {value: ''});
        setFileError('已安装工具发生变化，请重新选择文件核对权限');
      }
    }
    render();
    if(invalidated){
      if(visible)requestToolFieldEffect(view, importTrigger, 'focus', {preventScroll:true});
      notice('工具已在其他窗口更新或卸载，旧界面已关闭。',true);
    }
  };
  if(api.storage.onChanged?.addListener){
    api.storage.onChanged.addListener(onToolStorageChanged);
    listeners.push(()=>api.storage.onChanged.removeListener(onToolStorageChanged));
  }
  const stopRecoveryAccountChanges=extensionRecoveryAccounts.subscribe?.(()=>{
    if(active?.id!==TRUSTED_KNOWLEDGE_ID)return;
    knowledgeDataGeneration++;
    suspendTool();
  });
  if(stopRecoveryAccountChanges)listeners.push(stopRecoveryAccountChanges);
  const preinstallStatus=view.fields['sidebar-tool-preinstall'];
  function showPreinstallState(state,technical='',settingsFailed=false){
    if(disposed)return;
    preinstallNeedsAction=Boolean(state)&&state!=='resuming';
    patchToolField(view,preinstallStatus,{hidden:!state,data:{state,technical,settingsFailed}});
  }
  listen(preinstallStatus,'settings',event=>{
    if(!event?.isTrusted||disposed||preinstallBusy||preinstallChecking||preinstallStatus.hidden)return;
    const url=userScriptsSettingsURL(api);
    const current=preinstallStatus.data;
    const failed=()=>{if(!disposed&&preinstallStatus.data===current)showPreinstallState(current.state,current.technical,true);};
    if(!url||typeof api.tabs?.create!=='function'){failed();return;}
    try{Promise.resolve(api.tabs.create({url})).catch(failed);}catch{failed();}
  });
  listen(preinstallStatus,'check',event=>{
    if(!event?.isTrusted||disposed||preinstallBusy||preinstallChecking||preinstallStatus.hidden||
       !['user-scripts-required','check-error','available'].includes(preinstallStatus.data.state))return;
    preinstallChecking=true;
    showPreinstallState('checking');
    void inspectUserScriptsAccess(api).then(available=>{
      if(!disposed)showPreinstallState(available?'available':'user-scripts-required');
    }).catch(error=>showPreinstallState('check-error',(error?.code||'E_USER_SCRIPTS_NATIVE')+'：'+String(error?.message||error)))
      .finally(()=>{preinstallChecking=false;});
  });
  listen(preinstallStatus,'resume',event=>{
    if(!event?.isTrusted||disposed||preinstallBusy||preinstallChecking||preinstallStatus.hidden||
       preinstallStatus.data.state!=='available')return;
    void runDefaultPreinstall({userInitiated:true});
  });
  async function runDefaultPreinstall({userInitiated=false}={}){
    if(disposed||preinstallNeedsAction&&!userInitiated)return;
    if(preinstallBusy){preinstallQueued=true;return;}
    preinstallBusy=true;
    if(userInitiated)showPreinstallState('resuming');
    try{
      const result=await resumeDefaultPreinstall({api,lockManager,fetcher,pageClient:foundationClient});
      if(disposed)return;
      if(result.state==='attention'){showPreinstallState('attention');return;}
      if(result.state==='permission-required'){showPreinstallState('permission-required');return;}
      const pages=await resumeDefaultPagePreinstall({api,lockManager,fetcher,client:foundationClient});
      if(disposed)return;
      if(pages.state==='attention'){showPreinstallState('attention');return;}
      if(pages.state==='permission-required'){showPreinstallState('permission-required');return;}
      if(pages.state==='complete'&&pages.installed>0)
        doc.dispatchEvent(new doc.defaultView.Event('opendesk:page-installation-changed'));
      showPreinstallState(null);
      if(userInitiated&&result.state==='complete'&&['complete','not-requested'].includes(pages.state))
        successNotice(extensionCenterText(localeController?.getLocale?.()||'zh-CN','preinstallComplete'));
    }catch(error){
      showPreinstallState(error?.code==='E_USER_SCRIPTS_UNAVAILABLE'?'user-scripts-required':
        error?.code==='E_OUTCOME_UNKNOWN'?'attention':'error',
        (error?.code||'E_PREINSTALL')+'：'+String(error?.message||error));
    }finally{
      // Earlier packages may have committed before a later Page prerequisite
      // failed. Keep those usable installations visible without replaying writes.
      if(!disposed)try{await loadInstalled();}catch(error){notice('工具列表读取失败：'+error.message,true);}
      preinstallBusy=false;render();
      // onInstalled might record the marker while the first read is pending.
      // Do not lose that event or spin on unrelated storage notifications.
      if(preinstallQueued&&!disposed){preinstallQueued=false;if(!preinstallNeedsAction)void runDefaultPreinstall();}
    }
  }
  async function loadInstalled(isCurrent=()=>true) {
    const epoch=catalogEpoch,revocationRead=revocationReadEpoch;
    try{
      const [result,epochs]=await Promise.all([
        api.storage.local.get(SIDEBAR_TOOL_STORE),
        api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE)]);
      if(disposed||!isCurrent()||catalogEpoch!==epoch||revocationReadEpoch!==revocationRead)return false;
      const fresh=requireCompleteInstalledSidebarTools(result[SIDEBAR_TOOL_STORE]);
      if(revocationRead===revocationReadEpoch)
        revocationEpochs=requireHostRevocationEpochs(epochs[TOOL_REVOCATION_EPOCHS_STORE]);
      installed=fresh;installedReadError=false;
      render();
      return true;
    }catch(error){
      if(disposed||!isCurrent()||catalogEpoch!==epoch||revocationReadEpoch!==revocationRead)return false;
      installedReadError=true;retireUntrustedTool();
      render();
      throw error;
    }
  }
  async function loadEnableRecords({background=false}={}){
    const epoch=enableReadEpoch;
    if(!background){activeEnableReads++;enableRecordsLoading=true;render();}
    try{const saved=await api.storage.local.get(SIDEBAR_TOOL_ENABLE_STORE);
      if(disposed||epoch!==enableReadEpoch)return false;
      enableRecords=saved[SIDEBAR_TOOL_ENABLE_STORE];requireToolEnableRecords(enableRecords);enableReadError=false;
      return true;
    }catch(error){if(epoch!==enableReadEpoch||disposed)return false;enableReadError=true;throw error;}
    finally{
      if(!background){activeEnableReads--;enableRecordsLoading=activeEnableReads>0;}
      render();
    }
  }
  async function loadLocalStore(getEpoch,key,apply){
    const epoch=getEpoch();
    const stored=await api.storage.local.get(key);
    if(disposed||epoch!==getEpoch())return false;
    apply(stored?.[key]);render();
    return true;
  }
  const loadSites=()=>loadLocalStore(()=>siteEpoch,READING_TOC_SITE_STORE,value=>{siteGrants=value||{};});
  const loadMenuGrants=()=>loadLocalStore(()=>menuEpoch,BROWSER_MENU_GRANTS_STORE,value=>{menuGrants=value||{};cookieGrantStatusLoaded=true;});
  const loadTocVisibility=()=>loadLocalStore(()=>tocVisibilityEpoch,READING_TOC_VISIBILITY_STORE,value=>{tocVisibility=value||{};});
  const loadTocPageRules=()=>loadLocalStore(()=>tocPageRulesEpoch,READING_TOC_PAGE_RULES_STORE,value=>{tocPageRules=value||{};});
  const loadClipSites=()=>loadLocalStore(()=>clipSiteEpoch,CLIP_SITE_STORE,value=>{clipGrants=value;});
  const loadCaptureSites=()=>loadLocalStore(()=>captureSiteEpoch,CAPTURE_SITE_STORE,value=>{captureGrants=value;});
  // Clicking the precise-origin permission/visibility control is the user's
  // explicit choice. Serialize a tool's in-flight UI actions instead of asking
  // for a second blocking JavaScript confirm or racing two storage changes.
  async function runSiteToggle(id,perform){
    if(disposed||busy||!id||siteTogglePending.has(id))return;
    siteTogglePending.add(id);render();
    try{await perform();}
    finally{siteTogglePending.delete(id);render();}
  }

  async function changeCaptureSite(id,origin,enabled,target=null){
    const tool=toolById(id);
    if(id!==KNOWLEDGE_TOOL_ID||!tool?.capabilities.includes(CAPTURE_CAPABILITY))throw new Error('知识保存工具已变化');
    await locked('tool:'+id,()=>locked('catalog',async()=>{
      const current=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      if(!current.some(row=>samePackage(row,tool)))throw new Error('知识保存工具已更新');
      if(target)await currentPageTarget.revalidate(target);
      const raw=(await api.storage.local.get(CAPTURE_SITE_STORE))[CAPTURE_SITE_STORE],saved=raw;
      const next=changeCaptureGrant(saved,id,origin,enabled);
      await writeVerifiedLocalValue(api,CAPTURE_SITE_STORE,next,raw,'知识保存网站授权');captureGrants=next;
    }));
    render();notice(enabled?'已启用回答下方的知识保存按钮':'已停用网页按钮，已保存的收件箱内容保留');
  }
  async function toggleCaptureSite(id){
    if(disposed||busy||!currentPageTarget?.capture||!currentPageTarget?.revalidate)return;
    const target=currentPageTarget.capture(),origin=chatCaptureOrigin(target.url);
    if(!origin)throw new Error('请先打开 ChatGPT 对话页面');
    const enabled=installedSiteAllowed(captureGrants,id,target.url);
    // The labeled site control already expresses the user's permission choice.
    // Chrome host permissions and operation-time checks remain separate.
    await changeCaptureSite(id,origin,!enabled,target);
  }
  async function toggleClipSite(id){
    if(disposed||busy)return;
    const tool=toolById(id);
    if(!tool?.capabilities.includes(CLIP_CAPABILITY)||!currentPageTarget?.capture||!currentPageTarget?.revalidate)
      throw new Error('剪藏工具或网页不可用');
    const target=currentPageTarget.capture(),origin=websiteOrigin(target.url);
    if(!origin)throw new Error('当前网站不支持剪藏授权');
    const enabled=installedSiteAllowed(clipGrants,id,target.url);
    // The user-initiated site toggle is the application-level permission decision.
    // Keep browser permissions, origin identity and document revalidation intact.
    await locked('tool:'+id,()=>locked('catalog',async()=>{
      const current=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      if(!current.some(row=>samePackage(row,tool)))throw new Error('剪藏工具已变化');
      await currentPageTarget.revalidate(target);
      const raw=(await api.storage.local.get(CLIP_SITE_STORE))[CLIP_SITE_STORE],saved=raw;
      if(installedSiteAllowed(saved,id,target.url)!==enabled)throw new Error('剪藏网站设置已在其他窗口改变');
      const next=changeClipGrant(saved,id,target.url,!enabled);
      await writeVerifiedLocalValue(api,CLIP_SITE_STORE,next,raw,'剪藏网站授权');clipGrants=next;
    }));
    render();notice(enabled?'已停用当前网站剪藏':'已恢复当前网站剪藏');
  }
  async function restoreClipOrigin(id,origin){
    if(disposed||busy)return;
    const tool=toolById(id);
    if(!tool?.capabilities.includes(CLIP_CAPABILITY))throw new Error('剪藏工具已变化');
    await locked('tool:'+id,()=>locked('catalog',async()=>{
      const current=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      if(!current.some(row=>samePackage(row,tool)))throw new Error('剪藏工具已变化');
      const raw=(await api.storage.local.get(CLIP_SITE_STORE))[CLIP_SITE_STORE],saved=raw;
      const next=changeClipGrant(saved,id,origin,true);
      await writeVerifiedLocalValue(api,CLIP_SITE_STORE,next,raw,'剪藏网站授权');clipGrants=next;
    }));
    render();notice('已恢复 '+origin+' 的剪藏');
  }
  async function toggleTocDisplay(id,scope){
    if(disposed||busy)return;
    const item=toolById(id);
    if(id!==READING_TOC_TOOL_ID||!item?.capabilities.includes(TOC_CAPABILITY)||
       !currentPageTarget?.capture||!currentPageTarget?.revalidate)
      throw new Error('阅读目录或当前网页不可用');
    const target=currentPageTarget.capture(),url=target.url;
    if(!websiteOrigin(url))throw new Error('当前网页不支持目录显示偏好');
    const before=readingTocDisplayState(tocVisibility,id,url);
    const wasHidden=scope==='quick'?!before.show:scope==='site'?before.hiddenOnSite:before.hiddenOnPage;
    await locked('tool:'+id,()=>locked('catalog',async()=>{
      const fresh=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      if(!fresh.some(row=>samePackage(row,item)))throw new Error('工具安装状态已变化');
      await currentPageTarget.revalidate(target);
      const stored=(await api.storage.local.get(READING_TOC_VISIBILITY_STORE))[READING_TOC_VISIBILITY_STORE]||{};
      await assertSidebarToolEnabled(api,id);
      const grants=(await api.storage.local.get(READING_TOC_SITE_STORE))[READING_TOC_SITE_STORE];
      const pages=(await api.storage.local.get(READING_TOC_PAGE_RULES_STORE))[READING_TOC_PAGE_RULES_STORE];
      if(!tocSiteAllowed(grants,id,url)||!readingTocPageAllowed(pages,id,url))
        throw new Error('请先在设置中启用网站并恢复当前页面');
      const actual=readingTocDisplayState(stored,id,url);
      if((scope==='quick'?!actual.show:scope==='site'?actual.hiddenOnSite:actual.hiddenOnPage)!==wasHidden)
        throw new Error('目录显示偏好已在其他窗口发生变化，请重试');
      let next=changeReadingTocVisibility(stored,id,url,scope==='quick'?'site':scope,!wasHidden);
      if(scope==='quick'&&wasHidden)next=changeReadingTocVisibility(next,id,url,'page',false);
      await writeVerifiedLocalValue(api,READING_TOC_VISIBILITY_STORE,next,stored,'阅读目录显示偏好');
      tocVisibility=next;
    }));
    render();
    notice(wasHidden?(scope==='quick'?'已恢复本网站和当前页面的悬浮目录':'已恢复网页悬浮目录（其他隐藏规则仍适用）'):
      (scope==='site'?'已在此网站隐藏网页悬浮目录':'已在此页面隐藏网页悬浮目录')+
      '；Side Panel 目录仍可使用。');
  }
  async function setTocPageAvailability(allowed,requestedUrl=null){
    if(disposed||busy)return;
    const id=READING_TOC_TOOL_ID,tool=toolById(id);
    if(!tool?.capabilities.includes(TOC_CAPABILITY))throw new Error('阅读目录未安装');
    const target=requestedUrl?null:currentPageTarget?.capture?.();
    const url=requestedUrl||target?.url;
    if(!readingTocPageScope(url))throw new Error('请选择普通网页');
    if(!allowed&&(!target||!tocSiteAllowed(siteGrants,id,url)))
      throw new Error('请先允许当前网站');
    await locked('tool:'+id,()=>locked('catalog',async()=>{
      const current=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      if(!current.some(row=>samePackage(row,tool)))throw new Error('工具安装状态已变化');
      if(target)await currentPageTarget.revalidate(target);
      const saved=(await api.storage.local.get(READING_TOC_PAGE_RULES_STORE))[READING_TOC_PAGE_RULES_STORE]||{};
      const before=readingTocPageAllowed(saved,id,url);
      if(before===allowed)return;
      const next=changeTocPageAllowed(saved,id,url,allowed);
      await writeVerifiedLocalValue(api,READING_TOC_PAGE_RULES_STORE,next,saved,'阅读目录页面规则');
      tocPageRules=next;
    }));
    render();notice(allowed?'已恢复当前页面的目录运行':'当前页面不可用，目录监听将停止');
  }
  async function toggleTocSite(id){
    if(disposed||busy) return;
    const item=toolById(id);
    if(!item?.capabilities.includes(TOC_CAPABILITY)||!currentPageTarget?.capture||!currentPageTarget?.revalidate)
      throw new Error('目录工具或当前网页不可用');
    const target=currentPageTarget.capture(),origin=websiteOrigin(target.url);
    if(!origin)throw new Error('当前页面不支持目录授权');
    const wasEnabled=tocSiteAllowed(siteGrants,id,target.url);
    const enable=!wasEnabled;
    // Selecting 可用 or the site's enable control is already an explicit grant.
    // Per-origin locks and trusted document revalidation remain mandatory.
    await locked('tool:'+id,()=>locked('catalog',async()=>{
      const fresh=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      if(!fresh.some(row=>samePackage(row,item)))throw new Error('工具安装状态已变化');
      await currentPageTarget.revalidate(target);
      const raw=(await api.storage.local.get(READING_TOC_SITE_STORE))[READING_TOC_SITE_STORE],saved=raw||{};
      if(tocSiteAllowed(saved,id,target.url)!==wasEnabled)throw new Error('站点授权已被其他窗口更改');
      const next=changeTocSiteAllowed(saved,id,target.url,enable);
      await writeVerifiedLocalValue(api,READING_TOC_SITE_STORE,next,raw,'目录网站授权');
      siteGrants=next;
    }));
    render();notice(enable?'已为当前网站启用目录':'已停用当前网站目录');
  }
  // Site revocation is independent of which website happens to be active.
  // It uses the same installation/catalog locks as TOC enable and uninstall,
  // so a stale or newly upgraded package cannot retain old site authority.
  async function revokeTocOrigin(id,origin,allow=false){
    if(disposed||busy)return;
    const item=toolById(id);
    if(!item?.capabilities.includes(TOC_CAPABILITY))throw new Error('目录工具已变化');
    await locked('tool:'+id,()=>locked('catalog',async()=>{
      const current=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      if(!current.some(row=>samePackage(row,item)))throw new Error('工具安装状态已变化');
      const raw=(await api.storage.local.get(READING_TOC_SITE_STORE))[READING_TOC_SITE_STORE],saved=raw||{};
      if(tocSiteAllowed(saved,id,origin)===allow)return;
      const next=changeTocSiteAllowed(saved,id,origin,allow);
      await writeVerifiedLocalValue(api,READING_TOC_SITE_STORE,next,raw,'目录网站授权');
      siteGrants=next;
    }));
    render();notice(allow?'已恢复 '+origin+' 的目录':'已停用 '+origin+' 的目录');
  }
  async function reviewCandidate(candidate,sourceLabel,release=null,selection=fileSelection,{deferConfirmation=false,expectedInstallEpoch=undefined,onInstalled=null}={}){
    const runtimeIdentity=await assertSidebarToolRuntime(api);
    if(disposed||selection!==fileSelection)return;
    requireToolRuntime(candidate);
    if(candidate.pageModule&&!foundationClient?.request)
      throw new Error('应用网页安装服务未连接，请重新打开 OpenDesk。');
    const chromePermissions=sidebarToolInstallChromePermissions(candidate);
    if(chromePermissions){
      if(!pageConsent)throw new Error('浏览器权限服务未连接，请重新打开 OpenDesk。');
      const prepared=await pageConsent.prepare(chromePermissions);
      if(disposed||selection!==fileSelection)return;
      if(!prepared)throw Object.assign(new Error('浏览器权限状态已变化，请重新加载审阅。'),{code:'E_PERMISSION_CHECK_REQUIRED'});
    }
    // Selecting a local file is an explicit local installation intent. Catalog
    // discovery must not turn it into a restricted official update or require
    // the bundled release to match the user's reviewed bytes.
    const previous=toolById(candidate.id),previousEpoch=revocationEpochs[candidate.id]??null;
    const [candidateHash,previousHash,sources]=await Promise.all([
      sidebarToolPackageHash(candidate),previous?sidebarToolPackageHash(previous):null,
      release?.sourceId?api.storage.local.get(MARKET_PROVENANCE_STORE):Promise.resolve({})
    ]);
    if(disposed||selection!==fileSelection)return;
    const current=toolById(candidate.id);
    const oldSource=sources[MARKET_PROVENANCE_STORE]?.[candidate.id],nextSource=onlineUpdateSource(release);
    const sourceReview=Boolean(nextSource&&previous&&(!validMarketProvenance(oldSource)||oldSource.marketId!==release.id||
      !sameStorageValue(onlineUpdateSource(oldSource),nextSource)||
      oldSource?.sha256!==previousHash||oldSource?.version!==previous.version));
    if((Boolean(previous)!==Boolean(current)||(previous&&!samePackage(previous,current)))&&
       !(!previous&&previousEpoch===null&&!release&&candidate.pageModule&&samePackage(current,candidate)))
      throw new Error('工具安装状态已变化，请重新选择安装包');
    if(expectedInstallEpoch!==undefined&&(revocationEpochs[candidate.id]??null)!==expectedInstallEpoch)
      throw Object.assign(new Error('应用已在其他窗口重新安装，请重新选择安装包核对。'),{code:'E_TOOL_CHANGED'});
    pending=candidate;pendingBaseline=previous?structuredClone(previous):null;
    pendingRelease=release;pendingOperationId=release?crypto.randomUUID():null;
    onReviewedToolInstalled=onInstalled;
    pendingSourceLabel=sourceLabel;pendingBaselineEpoch=previousEpoch;
    pendingBaselineProvenance=nextSource?structuredClone(oldSource??null):undefined;
    patchToolField(view, previewTitle, {textContent: candidate.title});
    patchToolField(view, previewVersion, {textContent: 'v'+candidate.version});
    patchToolField(view, previewDescription, {textContent: candidate.description+
      (release?.changelog?'\n版本说明：'+release.changelog:'')+taskDelegationReview(candidate)+appControllerReview(candidate)+documentFactReview(candidate)+(candidate.pageModule?
      '\n网页模块：运行条件满足时，会在 '+
      candidate.pageModule.pageRules.matches.join('、')+' 自动运行；'+
      (candidate.pageModule.pageRules.excludeMatches.length?'排除 '+candidate.pageModule.pageRules.excludeMatches.join('、')+'；':'')+
      (candidate.pageModule.siteAccess==='per-document'?'仅在 Chrome 已允许访问的站点运行，安装或更新不会申请网站访问权限。':'')+
      '关闭侧栏后继续可用。停用或卸载应用会同时停止网页模块。':'')+(candidate.background?
      '\n后台运行：仅按已批准计划访问本应用授权的数据。':'')});
    const capabilityLabels=candidate.capabilities.map(readableCapability);
    patchToolField(view, previewCapabilities, {textContent:capabilityLabels.join('、')||'无需额外能力',
      rows:importPanel.data.fixedOfficial?capabilityLabels.map(label=>({label})):[]});
    patchToolField(view, previewSource, {textContent: release
      ?nextSource?'官方发行 · '+nextSource.origin+' · '+nextSource.channel+
        (sourceReview?'；旧来源缺失或不同，本次确认包含来源替换审阅':' · 安装包已校验'):
        'OpenDesk 官方发行 · 安装包已校验':'本地安装包 · 请确认文件来源可信'});
    patchToolField(view, previewFile, {textContent: sourceLabel+' · 候选包 SHA-256（规范序列化）：'+candidateHash+
      (previousHash?' · 当前包 SHA-256（规范序列化）：'+previousHash:'')+
      (candidate.background?' · 后台源码 SHA-256：'+candidate.background.sha256:'')+
      (candidate.pageModule?' · 网页源码 SHA-256：'+candidate.pageModule.sourceHash:'')+
      '。校验值基于规范序列化，文件空白和键顺序不影响结果。'+
      '工具 ID：'+candidate.id+'；格式：'+candidate.format+'；运行扩展 ID：'+runtimeIdentity.extensionId+
      '；扩展版本：'+runtimeIdentity.version+'；安装器 / Worker 能力合同 SHA-256：'+runtimeIdentity.contractHash+'。'});
    patchToolField(view, technicalDetails, {open: false});
    if(previous){
      const added=addedCapabilities(candidate,previous);
      const removed=previous.capabilities.filter(id=>!candidate.capabilities.includes(id));
      const change=versionOrder(candidate.version,previous.version);
      patchToolField(view, updatePanel, {hidden: false});
      patchToolField(view, updateVersions, {textContent: '当前 v'+previous.version+' → 新 v'+candidate.version});
      patchToolField(view, updateImpact, {textContent:'更新将替换现有代码；原有应用数据保留。'+
        (!release?'本次使用用户选择的本地包，不保留官方来源标记。':'')});
      patchToolField(view, updateCapabilities, {textContent: [
        ...(added.length?['新增能力：'+added.map(readableCapability).join('、')]:[]),
        ...(removed.length?['移除能力：'+removed.map(readableCapability).join('、')]:[])
      ].join('；')});
      const policyReview=describeSidebarToolBackgroundPolicyChange(previous.backgroundPolicy,candidate.backgroundPolicy);
      patchToolField(view, permissionSummary, {textContent: added.length
        ?'新增 '+added.length+' 项权限 · 请核对'
        :removed.length?'权限减少 · 查看范围':'权限未变化 · 查看范围'});
      patchToolField(view, permissionDetails, {open: Boolean(added.length||removed.length)});
      const risks=[...(sourceReview?['确认更新将采用上方发行来源；原数据保留，网站授权可能需要重新确认']:[]),
        ...(policyReview?[policyReview]:[]),...(change<0?['版本回退']:[]),
        ...(added.length?['新增权限需要核对']:[]),
        ...(change===0&&!samePackage(candidate,previous)?['相同版本的代码内容发生变化']:[])];
      patchToolField(view, updateWarning, {textContent: risks.join('；')});
      patchToolField(view, updateWarning, {hidden: !risks.length});
      const identical=samePackage(candidate,previous);
      const repairCompanion=identical&&Boolean(candidate.pageModule);
      patchToolField(view, installButton, {textContent: repairCompanion?'核对并恢复网页模块':identical?'已安装相同工具':'确认更新'});
      patchToolField(view, installButton, {disabled: deferConfirmation||identical&&!repairCompanion});
      if(repairCompanion)patchToolField(view,updateImpact,{textContent:'应用包已保存。将核对网页模块，仅在原清理确认且模块缺失时补全安装；原有数据与启停状态保留，未知结果不会重放。'});
      if(release&&!identical&&change<=0){
        patchToolField(view, installButton, {disabled: true});
        patchToolField(view, updateWarning, {hidden: false});
        patchToolField(view, updateWarning, {textContent: '当前同 ID 安装内容与官方发行不同；官方入口禁止同版本替换或降级。原安装和数据保留。'});
      }
    }else{
      patchToolField(view, permissionSummary, {textContent: candidate.capabilities.length
        ?'安装所需权限 · 请核对':'无需额外权限'});
      patchToolField(view, permissionDetails, {open: candidate.capabilities.length>0});
      patchToolField(view, installButton, {textContent: '确认安装'});
      patchToolField(view, installButton, {disabled: deferConfirmation});
    }
    patchToolField(view, preview, {hidden: false});
  }
  async function reviewPagePackage(value,file,selection,{deferConfirmation=false}={}) {
    const pkg=await validatePageInstallPackage(value);
    if(disposed||selection!==fileSelection)return;
    if(!foundationClient?.request||!pageConsent)throw new Error('网页增强安装服务未连接，请重新打开 OpenDesk。');
    const [response,access]=await Promise.all([
      foundationClient.request('listPagePrograms',{}),pageConsent.prepare({origins:pageHostPermissionOrigins(pkg.pageRules.matches)})
    ]);
    if(disposed||selection!==fileSelection)return;
    if(!Array.isArray(response?.catalog)||!Array.isArray(response?.installed)||!access)
      throw new Error('未能核对网页增强安装状态，请重新选择文件。');
    const installed=response.installed.find(row=>row.programId===pkg.programId)||null;
    const sameInstalled=installed?.revision===pkg.revision&&installed.sourceHash===pkg.sourceHash;
    pendingPage={pkg,installed};
    patchToolField(view, previewTitle, {textContent: pkg.title});
    patchToolField(view, previewVersion, {textContent: 'v'+pkg.version});
    patchToolField(view, previewDescription, {textContent: '网页增强 · 安装后在批准的网站自动运行。'});
    patchToolField(view, previewCapabilities, {textContent: 'Chrome 网站访问授权范围：'+
      pageHostPermissionOrigins(pkg.pageRules.matches).join('、')+
      '；脚本实际执行的路径范围：'+pkg.pageRules.matches.join('、')+
      (pkg.pageRules.excludeMatches.length?'；排除：'+pkg.pageRules.excludeMatches.join('、'):'')+
      '。Chrome 权限可能覆盖整个 Origin；脚本仅在已审阅路径及顶层文档运行，不获得侧栏或 Native 权限。'});
    patchToolField(view, previewFile, {textContent: '身份：'+pkg.programId+'；文件：'+(file.name||'本地 JSON')+
      '；固定修订：'+(installed?'当前 r'+installed.revision+' → ':'')+'r'+pkg.revision+
      '；安装包 SHA-256：'+pkg.packageHash+'；源码 SHA-256：'+pkg.sourceHash});
    patchToolField(view, previewSource, {textContent:'本地安装包 · 请确认文件来源可信'});
    patchToolField(view, technicalDetails, {open:false});
    if(installed){
      patchToolField(view, previewDescription, {textContent: sameInstalled
        ?'此版本已经安装；确认后核对原安装与注册状态。'
        :'此扩展已安装；请核对更新内容和网站权限。'});
      if(installed.enabled===false)patchToolField(view, previewDescription, {textContent: previewDescription.textContent + (' 原安装已被主动停用，将保留停用状态。')});
      const before=Array.isArray(installed.pageRules?.matches)?installed.pageRules.matches:[];
      const after=pkg.pageRules.matches;
      const added=after.filter(site=>!before.includes(site));
      const removed=before.filter(site=>!after.includes(site));
      const previousConfig=installed.pageRules||{};
      const previouslyExcluded=Array.isArray(previousConfig.excludeMatches)?previousConfig.excludeMatches:[];
      const newlyExcluded=pkg.pageRules.excludeMatches;
      const excludedAdded=newlyExcluded.filter(site=>!previouslyExcluded.includes(site));
      const excludedRemoved=previouslyExcluded.filter(site=>!newlyExcluded.includes(site));
      const changedConfig=JSON.stringify({
        excludeMatches:previousConfig.excludeMatches||[],runAt:previousConfig.runAt,
        allFrames:previousConfig.allFrames,world:previousConfig.world
      })!==JSON.stringify({
        excludeMatches:pkg.pageRules.excludeMatches,runAt:pkg.pageRules.runAt,
        allFrames:pkg.pageRules.allFrames,world:pkg.pageRules.world
      });
      patchToolField(view, updatePanel, {hidden:false});
      patchToolField(view, updateImpact, {textContent:'更新保留原有启停状态；网站授权按本次审阅执行。'});
      patchToolField(view, permissionSummary, {textContent: added.length
        ?'新增 '+added.length+' 个网站范围 · 请核对'
        :removed.length||changedConfig?'网站权限范围已变化 · 请核对':'网站权限范围未变化 · 查看详情'});
      patchToolField(view, permissionDetails, {open: Boolean(added.length||removed.length||changedConfig)});
      patchToolField(view, updateVersions, {textContent:
        '当前 '+(installed.version?'v'+installed.version:'版本未记录')+
        (sameInstalled&&installed.version===pkg.version?'':' → 新 v'+pkg.version)});
      patchToolField(view, updateCapabilities, {textContent: [
        ...(added.length?['新增网站范围：'+added.join('、')]:[]),
        ...(removed.length?['移除网站范围：'+removed.join('、')]:[]),
        ...(excludedAdded.length?['新增排除网站：'+excludedAdded.join('、')]:[]),
        ...(excludedRemoved.length?['移除排除网站：'+excludedRemoved.join('、')]:[]),
        ...(changedConfig&&!excludedAdded.length&&!excludedRemoved.length?['网页运行配置发生变化']:[])
      ].join('；')});
      const warnings=[...(pkg.revision<installed.revision?['安装包修订号低于当前安装']:[]),
        ...(changedConfig?['网页运行配置发生变化'+
          (excludedRemoved.length?'（排除网站减少，实际运行范围可能扩大）':'')]:[]),
        ...(added.length?['新增网站范围需要核对权限']:[])];
      patchToolField(view, updateWarning, {textContent:warnings.join('；'),
        hidden:!warnings.length});
    }else{
      const cleanupNote=pageCleanupPendingDescription(pkg.programId,response.cleanupPending);
      if(cleanupNote)patchToolField(view,previewDescription,{textContent:cleanupNote});
      patchToolField(view, permissionSummary, {textContent:'将访问以下网站 · 请核对'});
      patchToolField(view, permissionDetails, {open:true});
    }
    patchToolField(view, installButton, {textContent: sameInstalled?'确认安装并核对':installed?'确认更新':'确认安装'});
    patchToolField(view, installButton, {disabled: deferConfirmation});patchToolField(view, preview, {hidden: false});
  }
  function requireConfirmedPageInstall(pkg,result,{allowWaiting=false}={}) {
    const active=result?.enabled===true&&result.nativeState==='registered'&&
      result.authorization?.status==='active';
    const disabled=result?.enabled===false&&result.nativeState==='disabled'&&
      result.authorization?.status==='disabled';
    const waiting=allowWaiting&&result?.enabled===true&&['waiting-user-scripts','activation-unconfirmed'].includes(result.nativeState)&&
      result.authorization?.status==='active'&&result.version===pkg.version&&result.ready===false;
    if(result?.programId!==pkg.programId||result.revision!==pkg.revision||result.sourceHash!==pkg.sourceHash||
       !result.authorization?.installationId||!result.manifestHash||!(active||disabled||waiting)||result.error||
       JSON.stringify(result.pageRules)!==JSON.stringify(pkg.pageRules))
      throw Object.assign(new Error(result?.error?.message||'安装尚未获得确认的原生状态，请核对扩展详情。'),
        {code:'E_PAGE_INSTALL_PENDING'});
    return {disabled,waiting};
  }
  function pageCleanupPendingDescription(programId,pending=[],result=null) {
    return describePageCleanup(programId,result,pending)
      ?extensionCenterText(localeController?.getLocale?.()||'zh-CN','oldPagesReceipt'):'';
  }
  function showPageInstallReceipt(pkg,result,pending=[],options) {
    const {disabled,waiting}=requireConfirmedPageInstall(pkg,result,options);
    const cleanupNote=pageCleanupPendingDescription(pkg.programId,pending,result);
    setToolFieldAttribute(view, pageInstallStatus, 'data-state', disabled?'installed-disabled':waiting?'installed-waiting':'installed');
    setToolFieldAttribute(view, pageInstallStatus, 'data-installation-id', result.authorization.installationId);
    setToolFieldAttribute(view, pageInstallStatus, 'data-manifest-hash', result.manifestHash);
    patchToolField(view, pageInstallStatus, {textContent: '安装完成 · '+pkg.title+' v'+pkg.version+'。'+
      (disabled?'保留原有停用状态；可在「扩展」中主动启用。':
        waiting?pageRuntimePendingMessage(result):'打开或刷新批准的网站即可使用。')+cleanupNote});
    patchToolField(view, pageInstallStatus, {hidden: false});
    patchToolField(view, pageInstallReceiptText, {textContent: '安装 ID：'+result.authorization.installationId+
      '；固定修订：r'+result.revision+'；注册：'+result.nativeState+'；固定清单 SHA-256：'+result.manifestHash});
    patchToolField(view, pageInstallReceipt, {hidden: false});
    patchToolField(view, installButton, {textContent: disabled?'已安装（停用）':'已安装'});
    doc.dispatchEvent(new doc.defaultView.Event('opendesk:page-installation-changed'));
    return cleanupNote;
  }
  function pageRuntimePendingMessage(page){
    return page.nativeState==='activation-unconfirmed'?'网页注册结果未确认；系统不会重新提交。':
      '当前浏览器暂不能运行用户脚本，可在扩展详情查看状态。';
  }
  async function installPagePackage(event) {
    if(!pendingPage||busy||disposed||installButton.disabled)return;
    const reviewed=pendingPage,product=pendingProduct,selection=fileSelection,{pkg,installed}=reviewed;
    // Request missing Chrome permissions synchronously from the real Install click.
    const permission=pageConsent.confirm(event,{origins:pageHostPermissionOrigins(pkg.pageRules.matches)});
    busy=true;patchToolField(view, installButton, {disabled: true});patchToolField(view, fileInput, {disabled: true});patchToolField(view, importClose, {disabled: true});
    patchToolField(view, pageInstallStatus, {textContent: '正在安装并核对注册状态…'});patchToolField(view, pageInstallStatus, {hidden: false});
    setToolFieldAttribute(view, pageInstallStatus, 'data-state', 'pending');
    let installationRequested=false,userScriptsWaiting=false;
    try{
      await permission;
      if(disposed||selection!==fileSelection)return;
      if(product){
        await verifyReviewedOfficialTool(product.release,product.tool,{api,fetcher});
        const tools=requireCompleteInstalledSidebarTools((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
        const current=tools.find(row=>row.id===product.tool.id);
        if(Boolean(current)!==Boolean(product.baseline)||(current&&!samePackage(current,product.baseline)))
          throw Object.assign(new Error('侧栏安装记录已变化，请重新审阅整个产品'),{code:'E_TOOL_CHANGED'});
        if(disposed||selection!==fileSelection)return;
      }
      installationRequested=true;
      const result=await foundationClient.request('importPageInstallPackage',{package:pkg,
        expectedInstalledManifestHash:installed?.manifestHash??null,
        expectedGeneration:installed?.authorization?.generation??null});
      if(disposed||selection!==fileSelection)return;
      userScriptsWaiting=result?.nativeState==='waiting-user-scripts';
      // The native receipt alone is not a durable list entry. Never call the
      // import authority again to resolve a missing/late registry readback.
      const observed=await foundationClient.request('listPagePrograms',{});
      if(disposed||selection!==fileSelection)return;
      const recorded=observed?.installed?.find(row=>row.programId===pkg.programId);
      const waiting=!product&&['waiting-user-scripts','activation-unconfirmed'].includes(result?.nativeState);
      const stateMatches=recorded?.nativeState===result?.nativeState||
        (waiting&&['activation-unconfirmed','registered'].includes(recorded?.nativeState));
      if(!recorded||recorded.revision!==pkg.revision||recorded.sourceHash!==pkg.sourceHash||
         (!product&&(!installed||waiting)&&(recorded.version!==pkg.version||result.version!==pkg.version))||
         recorded.manifestHash!==result?.manifestHash||
         recorded.authorization?.installationId!==result?.authorization?.installationId||
         !stateMatches||recorded.enabled!==result?.enabled||
         recorded.authorization?.status!==result?.authorization?.status||
         recorded.authorization?.generation!==result?.authorization?.generation)
        throw Object.assign(new Error('安装回执尚未从已安装列表读回；请核对状态，系统不会自动重试。'),
          {code:'E_PAGE_INSTALL_READBACK'});
      if(product){
        // Matching failed receipts are still failures. Confirm native readiness
        // before the second installer can issue a write. Old-page cleanup is independent.
        requireConfirmedPageInstall(pkg,result);
        requireConfirmedPageInstall(pkg,recorded);
        // Reuse the existing Tool installer and source/epoch/CAS guards under
        // the same visible approval. An identical Tool needs only readback.
        if(!samePackage(product.tool,product.baseline)){
          const accepted=await install({keepReview:true});
          if(!accepted)throw Object.assign(new Error('网页已提交，侧栏未确认；请从产品详情核对部分安装'),{code:'E_QUEUE_PARTIAL'});
        }
        if(disposed)return;
        const tools=requireCompleteInstalledSidebarTools((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
        if(!tools.some(row=>samePackage(row,product.tool)))
          throw Object.assign(new Error('网页已提交，侧栏持久安装记录未读回'),{code:'E_QUEUE_PARTIAL'});
        // The Tool write can yield to another window; re-read the Page too.
        const finalPages=await foundationClient.request('listPagePrograms',{});
        const finalPage=finalPages?.installed?.find(row=>row.programId===pkg.programId);
        if(!finalPage||finalPage.manifestHash!==recorded.manifestHash||
          finalPage.authorization?.installationId!==recorded.authorization.installationId||
          finalPage.authorization?.generation!==recorded.authorization.generation)
          throw Object.assign(new Error('两份安装之间网页身份已变化，请核对部分状态'),{code:'E_QUEUE_PARTIAL'});
        const cleanupNote=showPageInstallReceipt(pkg,finalPage,finalPages.cleanupPending);
        setImportOpen(false);
        successNotice('已安装「'+product.tool.title+'」',
          !finalPage.enabled?'网页原有停用状态已保留，可在产品详情恢复。'+(cleanupNote?' '+cleanupNote:''):
            cleanupNote||'打开或刷新目标网页即可使用。','tool:'+product.tool.id);
        return;
      }
      requireConfirmedPageInstall(pkg,result,{allowWaiting:true});
      const cleanupNote=showPageInstallReceipt(pkg,recorded,observed.cleanupPending,{allowWaiting:true});
      if(recorded.nativeState==='waiting-user-scripts'){
        // Installation is durable; Chrome's separate opt-in still needs the user's attention.
        setImportScriptsRecovery('page-import',{installedWaiting:true,updating:Boolean(installed)});
        return;
      }
      setImportOpen(false,{returnToCaller:true});
      successNotice((installed?'已更新':'已安装')+'「'+pkg.title+'」',
        !recorded.enabled?'原有停用状态已保留。'+(cleanupNote?' '+cleanupNote:''):
          recorded.nativeState==='activation-unconfirmed'?
            pageRuntimePendingMessage(recorded)+(cleanupNote?' '+cleanupNote:''):
            cleanupNote||'打开或刷新目标网页即可使用。','page:'+pkg.programId);
    }catch(error){
      if(disposed||selection!==fileSelection)return;
      patchToolField(view, installButton, {disabled:true});
      // A stored readback alone cannot prove that this request registered in Chrome.
      // Query the original receipt, keep an explicit pending state, and never replay.
      const baseline=installed?'r'+installed.revision:'未安装';
      let readback=' 审阅时基线：'+baseline+'；当前状态未读回；本次请求仍未确认。';
      let retainedRevision=null;
      patchToolField(view, previewDescription, {textContent:readback.trim()});
      patchToolField(view, updateVersions, {textContent:
        '审阅时基线：'+baseline+'；导入目标：v'+pkg.version+' · r'+pkg.revision+'；当前状态未读回'});
      try{
        if(!installationRequested)throw error;
        const response=await foundationClient.request('listPagePrograms',{});
        if(disposed||selection!==fileSelection)return;
        const result=response.installed?.find(row=>row.programId===pkg.programId);
        const cleanupNote=pageCleanupPendingDescription(pkg.programId,response.cleanupPending);
        const current=result?'r'+result.revision:cleanupNote?'旧安装已卸载，清理待核对':'未找到此 programId 的安装记录';
        const matches=result&&result.revision===pkg.revision&&result.sourceHash===pkg.sourceHash;
        const registration=result?.error?.code==='E_PAGE_REGISTRATION_CONFLICT'
          ?'受阻（已有同一 ID 的注册，来源待核实）':result?.nativeState||'未知';
        if(installed&&result&&!matches&&result.revision===installed.revision&&result.sourceHash===installed.sourceHash&&
            result.manifestHash===installed.manifestHash&&
            result.authorization?.installationId===installed.authorization?.installationId)
          retainedRevision=result.revision;
        patchToolField(view, previewFile, {textContent:previewFile.textContent+
          '\n当前安装状态读回：'+(result
          ?'身份：'+result.programId+'；源码 SHA-256：'+(result.sourceHash||'未记录')+
            '；固定清单 SHA-256：'+(result.manifestHash||'未记录')+
            '；安装 ID：'+(result.authorization?.installationId||'未记录')+
            '；generation：'+(result.authorization?.generation??'未记录')+
            '；enabled：'+String(result.enabled)+
            '；错误：'+(result.error?String(result.error.message||result.error):'无')
          :current)});
        readback=' 审阅时基线：'+baseline+'；当前读回版本：'+current+'；'+(result
          ?'Chrome 注册：'+registration+'；授权：'+(result.authorization?.status||'未知')+'。'+
            pageCleanupPendingDescription(pkg.programId,response.cleanupPending,result)+
            (matches?' 版本与源码匹配导入目标，但只读回读不能确认本次请求成功。'
              :' 当前记录与导入目标的版本或源码不匹配，不能确认目标已安装。')
          :cleanupNote+'不能确认目标已安装。')+' 本次请求仍未确认。';
        patchToolField(view, previewDescription, {textContent:readback.trim()});
        patchToolField(view, updateVersions, {textContent:
          '审阅时基线：'+baseline+'；导入目标：v'+pkg.version+' · r'+pkg.revision+'；当前读回版本：'+current});
      }catch{/* Preserve the original failure; no mutation replay. */}
      const permissionDenied=!installationRequested&&error?.code==='E_PERMISSION';
      if(installationRequested&&(error?.code==='E_USER_SCRIPTS_UNAVAILABLE'||userScriptsWaiting))
        setImportScriptsRecovery('page-import',{updating:Boolean(installed),retainedRevision});
      setToolFieldAttribute(view, pageInstallStatus, 'data-state', permissionDenied?'permission-denied':'pending-review');
      patchToolField(view, pageInstallStatus, {textContent: (product&&installationRequested?'联合安装部分完成或结果未知。':'')+(error?.code||'E_PAGE_INSTALL')+'：'+String(error?.message||error)+
        (permissionDenied?' 可再次点击确认或重新选择文件；尚未开始安装。':
          readback+' 请核对扩展中的安装状态；未自动重试安装。')});
      patchToolField(view, installButton, {textContent: permissionDenied?'重新确认安装':'需要核对',
        disabled: !permissionDenied});
    }finally{
      busy=false;
      if(!disposed){patchToolField(view, fileInput, {disabled: false});patchToolField(view, importClose, {disabled: false});}
    }
  }
  function reviewDroppedFiles(files){
    if(disposed||busy||importPanel.data.fixedOfficial||view.getSnapshot().market?.review)return;
    // Dragging does not populate a native file input. Clear any prior picker
    // name and invalidate pending asynchronous review before choosing new bytes.
    fileSelection++;resetReview();patchToolField(view,fileInput,{value:''});
    setFileError();notice('');
    const selected=Array.from(files||[]);
    if(selected.length!==1){
      setFileError('一次只能拖入一个 JSON 扩展安装包，请重新拖入单个文件。');return;
    }
    const file=selected[0];
    if(typeof file?.name!=='string'||!file.name.toLowerCase().endsWith('.json')){
      setFileError('仅支持 JSON 扩展安装包（.opendesk-tool.json 或 .opendesk-page.json）。');return;
    }
    void chooseFile(file).catch(error=>setFileError(String(error?.message||error)));
  }
  async function chooseFile(selectedFile) {
    if(disposed||busy||importPanel.data.fixedOfficial)return;
    const selection=++fileSelection,file=selectedFile;
    // Preserve the browser's selected filename; clearing .value here lies to the user.
    resetReview();setFileError();notice('');
    if(!file)return;
    patchToolField(view, pageInstallStatus, {textContent:'正在核验安装包…',hidden:false});
    setToolFieldAttribute(view, pageInstallStatus, 'data-state', 'reviewing');
    try{
      const text=await file.text();
      if(disposed||selection!==fileSelection)return;
      const parsed=JSON.parse(text);
      if([PAGE_INSTALL_FORMAT,PROGRAM_DRAFT_FORMAT,PROGRAM_DRAFT_V2_FORMAT].includes(parsed?.format)&&
          (file.size>PROGRAM_DRAFT_INPUT_LIMIT||new TextEncoder().encode(text).byteLength>PROGRAM_DRAFT_INPUT_LIMIT))
        throw new Error('文件超过程序草稿包大小上限');
      if(parsed?.format===PAGE_INSTALL_FORMAT){
        await reviewPagePackage(parsed,file,selection);return;
      }
      if([PROGRAM_DRAFT_FORMAT,PROGRAM_DRAFT_V2_FORMAT].includes(parsed?.format)){
        throw new Error('这是开发草稿，不是网页增强安装包。编辑源码请到「开发」导入草稿；安装请选择 .opendesk-page.json 安装包。');
      }
      // Compare loaded worlds before classifying a capability as unsupported.
      await assertSidebarToolRuntime(api);
      if(disposed||selection!==fileSelection)return;
      const candidate=validateSidebarToolPackage(parsed);
      await reviewCandidate(candidate,'文件：'+(file.name||'本地 JSON'),null,selection);
    }catch(error){
      if(disposed||selection!==fileSelection)return;
      setFileError(error instanceof SyntaxError?'文件不是有效的扩展安装包 JSON':String(error?.message||error));
    }finally{
      if(!disposed&&selection===fileSelection&&pageInstallStatus.attributes['data-state']==='reviewing'){
        patchToolField(view, pageInstallStatus, {textContent:'',hidden:true});
        setToolFieldAttribute(view, pageInstallStatus, 'data-state', null);
      }
    }
  }
  async function install({keepReview=false,permission=null}={}) {
    if(!canCommitReview({withinProduct:keepReview})||(!keepReview&&installButton.disabled))return;
    const selection=fileSelection,onInstalled=onReviewedToolInstalled;
    busy=true;patchToolField(view, installButton, {disabled: true});patchToolField(view, fileInput, {disabled: true});patchToolField(view, importClose, {disabled: true});
    setImportScriptsRecovery();
    let accepted=null,officialTocInstalled=false,updating=false,refreshFailed=false,pageRefreshPending=false,pageActivationPending=false;
    try{
      if(permission)await permission;
      const candidate=validateSidebarToolPackage(pending),baseline=pendingBaseline;
      updating=Boolean(baseline);
      await assertSidebarToolRuntime(api);
      requireToolRuntime(candidate); // Revalidate before committing reviewed bytes.
      const release=pendingRelease,operationId=pendingOperationId;
      // Bind confirmation to the exact reviewed local resource even if the
      // extension updated while this review was open. No stale-byte fallback.
      if(release){
        await verifyReviewedOfficialTool(release,candidate,{api,fetcher});
      }
      // A static adapter cannot substitute for a live MV3 worker protocol.
      // Missing optional idle/DNR grants do not block installation.
      if(candidate.capabilities.includes(MANAGED_SITE_BUDGET_CAPABILITY)){
        const probe=await api.runtime.sendMessage({protocol:MANAGED_SITE_BUDGET_PROTOCOL,
          toolId:candidate.id,operation:'probe'});
        if(!probe?.ok)throw Object.assign(new Error(probe?.error?.message||'后台能力不可用'),
          {code:probe?.error?.code||'E_TOOL_RUNTIME_UNAVAILABLE'});
        assertManagedSitePolicySupported(candidate,probe.data);
      }
      if(candidate.capabilities.includes(FOCUS_CAPABILITY))await focus.probe({api,tool:candidate});
      if(candidate.capabilities.includes(AI_CAPABILITY))await aiAccess.probe({api});
      if(candidate.capabilities.includes(ADBLOCK_CAPABILITY))await adblock.probe({api,tool:candidate});
      const result=await installReviewedSidebarTool({api,lockManager,candidate,
        baseline,baselineInstallEpoch:pendingBaselineEpoch,reviewApproved:true,pageClient:foundationClient,
        baselineProvenance:pendingBaselineProvenance,
        repairMissingPageModule:Boolean(candidate.pageModule)&&Boolean(baseline)&&samePackage(candidate,baseline),
        market:release?{marketId:release.id,sha256:release.sha256,operationId,
          ...(onlineUpdateSource(release)||{})}:null,
        // The visible review includes the replacement source and exact bytes.
        // Its confirmation approves a local override as well as an official
        // update; a changed or cancelled review cannot reuse that approval.
        approveSourceChange:()=>{
          return pendingRelease===release&&samePackage(candidate,pending);
        },
        approveUpdate:(previous,next)=>{
          const added=addedCapabilities(next,previous);
          const change=versionOrder(next.version,previous.version);
          const warnings=[...(change<0?['版本回退']:[]),
            ...(added.length?['新增能力：'+added.map(readableCapability).join('、')]:[]),
            ...(change===0&&!samePackage(next,previous)?['同版本内容变化']:[])];
          // The Confirm Update button follows the visible version/capability diff.
          return true;
        }});
      if(['installed','already-installed'].includes(result.state))accepted=result.tool;
      pageRefreshPending=result.pageCleanupPending===true;
      pageActivationPending=result.pageActivationPending===true;
      if(accepted?.pageModule)doc.dispatchEvent(new doc.defaultView.Event('opendesk:page-installation-changed'));
      // An installed, verified official reader already runs in its page Content Script.
      // Opening the sidebar merely shows another view of that existing directory.
      officialTocInstalled=Boolean(accepted&&release?.toolId===READING_TOC_TOOL_ID&&
        accepted.id===READING_TOC_TOOL_ID&&accepted.capabilities.includes(TOC_CAPABILITY));
      installed=admittedList((await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
      await Promise.all([loadSites(),loadClipSites()]);
      const capture=(await api.storage.local.get(CAPTURE_SITE_STORE))[CAPTURE_SITE_STORE];
      captureGrants=capture||{};
    }catch(error){
      // The joint review owns the consumed approval and partial-state receipt.
      // Clearing here increments fileSelection and would silence its catch.
      if(keepReview)throw error;
      if(accepted){
        // The installer already returned a verified success. Refreshing its
        // presentation cannot turn those installed bytes into an invalid file.
        refreshFailed=true;
        notice('安装已完成，但界面刷新失败：'+String(error?.message||error)+'。请重新打开扩展列表核对；无需重复安装。',true);
      }else if(error?.code==='E_APP_PAGE_REVOCATION_REQUIRES_USER_SCRIPTS'&&pending?.pageModule){
        // prepareAppPage rejected before commit. A failed or uncertain write
        // uses the outcome recovery below and never offers a blind retry.
        setFileError();
        setImportScriptsRecovery('app-page-revocation');
        patchToolField(view,installButton,{textContent:updating?'重试更新':'重试安装'});
        return;
      }else if(error?.code==='E_OUTCOME_UNKNOWN'&&(pendingRelease?.sourceId||error.marketOperation)){
        const original=error.marketOperation||{operationId:pendingOperationId,toolId:pending.id,
          marketId:pendingRelease.id,version:pending.version,sha256:pendingRelease.sha256,...onlineUpdateSource(pendingRelease)};
        cleanupReview={kind:'market-outcome',candidate:pending,release:pendingRelease,
          operationId:original.operationId,identity:original,checking:false};
        fileSelection++;pending=null;pendingBaseline=null;pendingRelease=null;pendingOperationId=null;
        pendingSourceLabel=null;pendingBaselineEpoch=undefined;
        setFileError();
        patchToolField(view,updatePanel,{hidden:false});
        patchToolField(view,updateVersions,{textContent:'原安装事务待核对 · v'+original.version});
        patchToolField(view,updateImpact,{textContent:'只核对原安装事务与真实本机状态，不重新下载或安装。原数据保留。'});
        patchToolField(view,pageInstallStatus,{hidden:false,textContent:'安装结果尚未确认。请点击「核对原更新」，本次批准已结束，不会自动重试。'});
        setToolFieldAttribute(view,pageInstallStatus,'data-state','outcome-unknown');
        patchToolField(view,installButton,{textContent:'核对原更新'});
        try{await loadInstalled();}catch{/* Preserve original operation identity. */}
        return;
      }else if(error?.code==='E_OUTCOME_UNKNOWN'&&!pendingRelease){
        cleanupReview={kind:'outcome',candidate:pending,baseline:pendingBaseline,
          baselineEpoch:pendingBaselineEpoch,expectedEpoch:error.installationEpoch,
          sourceLabel:pendingSourceLabel,release:null,checking:false};
        // Keep the reviewed bytes and filename, but consume approval before any
        // readback. The next click only prepares a new review; it cannot install.
        fileSelection++;pending=null;pendingBaseline=null;pendingRelease=null;pendingOperationId=null;
        pendingSourceLabel=null;pendingBaselineEpoch=undefined;
        setFileError();
        patchToolField(view,updatePanel,{hidden:false});
        patchToolField(view,updateVersions,{textContent:'安装包 v'+cleanupReview.candidate.version+' 已保留 · 安装结果待核对'});
        patchToolField(view,updateImpact,{textContent:'原有数据保留。重新核对只读取当前状态并生成新的审阅，继续安装前需要重新确认。'});
        patchToolField(view,updateWarning,{hidden:true});
        patchToolField(view,pageInstallStatus,{hidden:false,textContent:
          '安装结果尚未确认。安装包已保留，无需重新选择文件。点击「重新核对安装」检查当前状态；本次确认已结束，不会自动重试。'});
        setToolFieldAttribute(view,pageInstallStatus,'data-state','outcome-unknown');
        patchToolField(view,pageInstallReceipt,{hidden:false,open:false});
        patchToolField(view,pageInstallReceiptText,{textContent:[error,error.cause].filter(Boolean)
          .map(cause=>(cause.code||'E_TOOL_INSTALL')+'：'+String(cause.message||cause)).join('\n')});
        patchToolField(view,installButton,{textContent:'重新核对安装'});
        view.showToast('「'+cleanupReview.candidate.title+'」安装需要核对',{
          type:'warning',caption:'安装包已保留。请点击「重新核对安装」；不会自动重试。',position:'bottom-center'});
        try{await loadInstalled();}catch{/* Preserve the saved review when readback is unavailable. */}
        return;
      }else if(['E_PAGE_CLEANUP_PENDING','E_TOOL_UNINSTALL_CLEANUP'].includes(error?.code)){
        const uninstall=error.code==='E_TOOL_UNINSTALL_CLEANUP';
        cleanupReview={kind:uninstall?'uninstall':'page',candidate:pending,sourceLabel:pendingSourceLabel,release:pendingRelease,checking:false};
        // Retain review context and filename, never the consumed approval.
        fileSelection++;pending=null;pendingBaseline=null;pendingRelease=null;pendingOperationId=null;
        pendingSourceLabel=null;pendingBaselineEpoch=undefined;
        setFileError();
        patchToolField(view,updateVersions,{textContent:uninstall?
          '已选择安装包 v'+cleanupReview.candidate.version+' · 上次卸载待完成':
          '安装包 v'+cleanupReview.candidate.version+' 已保存 · 网页功能待完成'});
        patchToolField(view,updateImpact,{textContent:uninstall?
          '将完成上次已确认卸载的本地数据和权限清理；不会自动安装。':
          '原有数据保留。重新核对只生成新的安装审阅，不会自动安装。'});
        patchToolField(view,updateWarning,{hidden:true});
        patchToolField(view,pageInstallStatus,{hidden:false,textContent:uninstall?
          '安装尚未开始：上次卸载仍有未完成的清理。点击「恢复卸载清理」，完成上次卸载的本地数据和权限清理后，重新审阅安装。本次安装确认已结束，不会自动重试。':
          '安装待完成：'+error.message+
          ' 无需重新选择文件；刷新后点击「重新核对安装」，再确认继续。本次确认已结束，不会自动重试。'});
        setToolFieldAttribute(view,pageInstallStatus,'data-state',uninstall?'uninstall-cleanup-pending':'cleanup-pending');
        patchToolField(view,installButton,{textContent:uninstall?'恢复卸载清理':'重新核对安装'});
        view.showToast('「'+cleanupReview.candidate.title+(uninstall?'」上次卸载尚未完成':'」需要刷新旧网页后继续安装'),{
          type:'warning',caption:uninstall?'安装尚未开始。可在此恢复卸载清理，无需更换安装包。':
            '安装包已保存。请先保存网页内容；不会自动刷新或重试。',position:'bottom-center'});
        try{await loadInstalled();}catch{/* Keep the original recovery record when a display read fails. */}
        return;
      }else if(['E_TOOL_CHANGED','E_OUTCOME_UNKNOWN'].includes(error?.code)){
        const recovery=error.code==='E_OUTCOME_UNKNOWN'?'；请核对已安装列表与本机事务记录。本次批准已撤销，不会自动重试。':'';
        clearImport();setFileError(error.message+recovery);
        await loadInstalled();return;
      }else{
        // Keep ordinary installer/probe failures inside the review sheet.
        setFileError((error?.code||'E_TOOL_INSTALL')+'：'+String(error?.message||error));
        return;
      }
    }finally{
      // A joint install owns busy and its consumed approval through both
      // installers and all readbacks, including asynchronous error recovery.
      if(!keepReview){
        busy=false;patchToolField(view, fileInput, {disabled: false});patchToolField(view, importClose, {disabled: false});
        patchToolField(view, installButton, {disabled: !cleanupReview&&!canCommitReview()});render();
      }
    }
    if(!accepted||disposed)return;
    if(keepReview)return accepted;
    const returnToDiscovery=importPanel.data.fixedOfficial===true;
    if(selection===fileSelection)onInstalled?.();
    setImportOpen(false);render();
    // The drawer restores focus to the original discovery button.
    if(!returnToDiscovery)focusToolInList(accepted.id);
    successNotice((updating?'已更新':'已安装')+'「'+accepted.title+'」',
      refreshFailed?'安装已完成；界面刷新失败，请重新打开扩展列表核对，无需重复安装。':
      !sidebarToolEnabled(enableRecords,accepted.id)?'原有停用状态已保留，可在应用设置中恢复。':
      pageActivationPending?'侧栏可用，网页功能待开启。可在「扩展 → 更多 → 网页功能帮助」查看。'+
        (pageRefreshPending?' 部分已打开的网页需要刷新，请先保存网页内容。':''):
      pageRefreshPending?'安装已完成；部分已打开的网页需要刷新，请先保存网页内容。':
      accepted.pageModule?'网页功能已安装；已打开的网页如未显示，请保存内容后刷新。':
      officialTocInstalled?'符合条件的网页会自动显示目录。':'可直接打开使用。','tool:'+accepted.id);
  }
  async function recheckCleanupReview(event){
    const recovery=cleanupReview;
    if(disposed||busy||!recovery||recovery.checking||installButton.disabled)return;
    const uninstall=recovery.kind==='uninstall';
    const outcome=recovery.kind==='outcome';
    const marketOutcome=recovery.kind==='market-outcome';
    if((uninstall||marketOutcome)&&!event?.isTrusted)return;
    const selection=++fileSelection;
    const current=()=>!disposed&&cleanupReview===recovery&&selection===fileSelection;
    recovery.checking=true;patchToolField(view,installButton,{disabled:true,
      textContent:uninstall?'正在恢复卸载清理…':'正在重新核对…'});
    try{
      if(!await loadInstalled(current))throw new Error('安装状态在读取期间变化，请重新核对。');
      if(!current())return;
      if(marketOutcome){
        const result=await recoverMarketOperation({api,lockManager,operationId:recovery.operationId,
          expectedIdentity:recovery.identity,pageClient:foundationClient});
        if(!current())return;
        if(result.state!=='succeeded'){
          patchToolField(view,pageInstallStatus,{hidden:false,textContent:'原更新仍需核对（'+result.state+'）。不会创建新事务或重新安装。'});
          patchToolField(view,installButton,{disabled:false,textContent:'核对原更新'});
          return;
        }
        if(!await loadInstalled(current)||!current())return;
        cleanupReview=null;setImportOpen(false);render();
        successNotice('更新结果已核对','已读回 v'+result.installedVersion+' 的安装、来源和包摘要；未重新执行安装。');
        return;
      }
      if(uninstall){
        const changed=()=>Object.assign(new Error('应用已在其他窗口重新安装；未清理当前安装的数据，请重新选择安装包核对。'),{code:'E_TOOL_CHANGED'});
        if(toolById(recovery.candidate.id))throw changed();
        // Reuse the acknowledged uninstall journal and original native/data
        // cleanup under the same locks. Recovery cannot submit an installation.
        const result=await retryUninstallCleanup(recovery.candidate.id,event,current);
        if(!current())return;
        if(result.state==='still-installed')throw changed();
        if(!['cleaned','not-pending'].includes(result.state))throw new Error('卸载清理当前不可用，请重新打开扩展后核对。');
        const cleanup=await getPendingToolCleanups(api);
        if(!current())return;
        if(cleanup[recovery.candidate.id])throw new Error('卸载清理仍待确认，请核对后再次恢复。');
        if(!await loadInstalled(current))throw new Error('安装状态在读取期间变化，请重新核对。');
        if(!current())return;
        if(toolById(recovery.candidate.id))throw changed();
      }else if(outcome){
        const installed=toolById(recovery.candidate.id),epoch=revocationEpochs[recovery.candidate.id]??null;
        const committed=samePackage(installed,recovery.candidate)&&
          recovery.expectedEpoch!==undefined&&epoch===recovery.expectedEpoch;
        const unchanged=(recovery.baseline?samePackage(installed,recovery.baseline):!installed)&&
          epoch===recovery.baselineEpoch;
        if(!committed&&!unchanged)throw Object.assign(new Error(
          '应用已在其他窗口更新、重新安装或卸载，请重新选择安装包核对。'),{code:'E_TOOL_CHANGED'});
      }else if(!samePackage(toolById(recovery.candidate.id),recovery.candidate))
        throw new Error('安装包已在其他窗口更新或卸载，请重新选择文件。');
      const expectedInstallEpoch=outcome?(revocationEpochs[recovery.candidate.id]??null):undefined;
      await reviewCandidate(recovery.candidate,recovery.sourceLabel,recovery.release,selection,{expectedInstallEpoch});
      if(!current())return;
      cleanupReview=null;
      patchToolField(view,pageInstallStatus,{hidden:false,textContent:uninstall?
        '卸载清理已核对。请重新审阅上方安装信息，再点击「确认安装」。':
        outcome?(toolById(recovery.candidate.id)?'当前已保存 v'+toolById(recovery.candidate.id).version+'。':'当前未安装此应用。')+
          (recovery.candidate.pageModule?'请重新审阅并确认核对网页模块；原安装请求未自动重试。':
            '请核对上方安装信息；原安装请求未自动重试。'):
        '核对完成。请审阅上方安装信息，再确认继续安装。'});
      setToolFieldAttribute(view,pageInstallStatus,'data-state','pending-review');
    }catch(error){
      if(!current())return;
      pending=null;pendingBaseline=null;pendingRelease=null;pendingOperationId=null;
      pendingSourceLabel=null;pendingBaselineEpoch=undefined;
      patchToolField(view,pageInstallStatus,{hidden:false,textContent:(uninstall?'无法完成卸载清理：':'无法重新核对安装：')+String(error?.message||error)+
        ' 本次安装不会自动重试。'});
      patchToolField(view,installButton,{textContent:marketOutcome?'核对原更新':uninstall?'恢复卸载清理':'重新核对安装',
        disabled:(uninstall||outcome)&&error?.code==='E_TOOL_CHANGED'});
    }finally{
      recovery.checking=false;
    }
  }
  async function remove(id=active?.id,{confirmed=false,externalBaseline=null}={}) {
    if(pendingAction)return false;
    if(installedReadError)throw new Error('安装记录待核对，无法卸载旧缓存中的工具');
    const item=toolById(id);
    if(!item||busy||enablePendingIds.has(id)||disposed)return false;
    if(active?.id===id&&toolSaving){notice('当前工具正在保存，请完成保存后再卸载。',true);return false;}
    if(!confirmed){
      pendingUninstallId=id;pendingUninstallBaseline=structuredClone(item);
      patchToolField(view, removeReviewText, {textContent: '卸载后将移除该工具，并清理其本地数据和网站授权。此操作无法撤销。'});
      patchToolField(view, removeReview, {hidden:false,data:{title:sidebarToolDisplayName(item)}});
      patchToolField(view, removeReviewConfirm, {disabled: false});
      notice('');
      requestToolFieldEffect(view, removeReview, 'scrollIntoView', {block:'nearest'});
      return;
    }
    if(externalBaseline){
      if(externalBaseline.id!==id||!samePackage(externalBaseline,item))
        throw Object.assign(new Error('工具安装身份已改变，原卸载确认失效'),{code:'E_TOOL_CHANGED'});
    }else if(pendingUninstallId!==id||!samePackage(pendingUninstallBaseline,item)){
      cancelRemovalReview();throw new Error('工具已变化，原卸载确认已失效');
    }
    if(active?.id===id&&(toolDirty||isDirty())){
      notice('当前工具还有未保存的编辑；请先保存或取消编辑，再卸载。',true);
      return false;
    }
    cancelRemovalReview();
    const itemIndex=installed.findIndex(row=>row.id===item.id);
    busy=true;
    let removed=false;
    try{
      // A list removal never opens code; an active instance is revoked first.
      if(active?.id===item.id)suspendTool();
      await locked('tool:'+item.id,()=>locked('catalog',async()=>{
        installed=requireCompleteInstalledSidebarTools(
          (await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
        const current=toolById(item.id);
        if(!current)throw Object.assign(new Error('工具已在其他窗口卸载，请刷新列表核对'),{code:'E_TOOL_CHANGED'});
        if(!samePackage(current,item))throw new Error('工具已在其他窗口更新，请重新确认卸载');
        // Durable intent first; a failed registry write must not delete data.
        await recordToolUninstall(api,current);
        const next=installed.filter(row=>row.id!==item.id);
        await writeVerifiedLocalValue(api,SIDEBAR_TOOL_STORE,next,installed,'卸载安装记录');
        installed=next;removed=true;
        render();
        // Only this tool ID, only while no installed package owns the ID.
        // If cleanup fails, the recovery marker is intentionally retained.
        await cleanupUninstalledToolLocked(api,item.id,{pageClient:foundationClient});
        successNotice('已卸载「'+item.title+'」','本地数据已清理。');

      }));
    }finally{
      busy=false;render();
      if(removed&&visible)focusToolInList(installed[Math.min(itemIndex,installed.length-1)]?.id);
    }
    return removed;
  }
  // Trusted list entry calls the existing guarded remove path. React never
  // writes the registry, starts cleanup, or creates a second uninstall Host.
  function uninstallFromList(id,baseline,event){
    if(!event?.isTrusted||disposed||!visible||busy)return false;
    if(!baseline||baseline.id!==id)
      throw Object.assign(new Error('缺少固定的安装身份'),{code:'E_TOOL_CHANGED'});
    return remove(id,{confirmed:true,externalBaseline:baseline});
  }
  async function retryUninstallCleanup(id,event,isCurrent=()=>true){
    if(!event?.isTrusted||disposed||busy||!visible||installedReadError||!isCurrent())return {state:'blocked',toolId:id};
    if(!(await getPendingToolCleanups(api))[id])return {state:'not-pending',toolId:id};
    if(!isCurrent())return {state:'blocked',toolId:id};
    // Only fixed extension descriptors can prepare native cleanup. Installed
    // package bytes never supply hooks; the installer still rechecks ownership.
    const trusted=[focus,adblock,aiAccess,nativeTimeReview].find(owner=>owner?.id===id);
    await trusted?.prepareUninstallCleanup?.({api,event,requestBrowserClick});
    if(disposed||busy||!visible||installedReadError||!isCurrent())return {state:'blocked',toolId:id};
    busy=true;render();
    try{
      const result=await retryUninstalledToolCleanup({api,lockManager,id,pageClient:foundationClient});
      if(result.state==='cleaned')successNotice('卸载清理已完成','重新安装仍需审阅。');
      else notice('卸载恢复状态：'+result.state,true);
      return result;
    }finally{busy=false;render();}
  }
  const action=(fn)=>()=>Promise.resolve().then(fn).catch(error=>notice(
    (error?.code||'E_TOOL')+'：'+String(error?.message||error).slice(0,240),true));
  // No beforeunload modal: in-app navigation guards unsaved changes; direct
  // tab close cannot be blocked without a Chrome dialog, so edits must be saved.
  setImportOpen(false);
  cancelRemovalReview();
  cancelActionReview();
  notice('');
  listen(importTrigger,'click',()=>{
    if(busy||view.getSnapshot().market?.review)return;
    const next=importPanel.hidden;
    setImportOpen(next,{returnToCaller:!next});notice('');
  });
  listen(importClose,'click',()=>{
    if(busy)return;
    setImportOpen(false,{returnToCaller:true});notice('');requestToolFieldEffect(view, importTrigger, 'focus');
  });
  listen(fileInput,'change',event=>chooseFile(event?.target?.files?.[0]).catch(error=>setFileError(String(error?.message||error))));
  listen(fileInput,'drop',event=>reviewDroppedFiles(event?.dataTransfer?.files));
  listen(fileInput,'cancel',()=>{if(!busy)clearImport();});
  listen(installButton,'click',event=>{
    if(busy||disposed||installButton.disabled)return;
    const targetId=cleanupReview?.candidate?.id??pending?.id;
    if(toolParked&&active?.id===targetId&&isDirty()){
      setFileError('「'+active.title+'」还有未保存内容或正在保存。请取消导入，重新打开该应用并完成编辑后再更新。');
      return;
    }
    if(cleanupReview){void recheckCleanupReview(event);return;}
    if(pendingPage){void installPagePackage(event);return;}
    if(!canCommitReview())return;
    const page=pending?.pageModule,perDocument=page?.siteAccess==='per-document';
    if(perDocument&&event?.isTrusted!==true){notice('E_GESTURE：请在 OpenDesk 审阅页点击确认。',true);return;}
    const chromePermissions=sidebarToolInstallChromePermissions(pending);
    const permission=chromePermissions?pageConsent.confirm(event,chromePermissions):null;
    // Claim this review in the click stack before another confirmation can
    // start a permission request. The storage baseline still fences other hosts.
    void install({permission}).catch(error=>notice(
      (error?.code||'E_TOOL')+'：'+String(error?.message||error).slice(0,240),true));
  });
  const requestClipNavigation=action=>{
    if(!hasCurrentNavigation()||!frame?.contentWindow||!instance||active?.id!=='web-markdown-clipper'||!clipPage)return false;
    if(toolSaving){notice('摘录正在保存，请完成后再操作。',true);return true;}
    frame.contentWindow.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,
      kind:'navigation-action',instance,toolId:active.id,action},'*');
    return true;
  };
  const requestBusinessNavigation=action=>{
    if(!hasCurrentNavigation()||!toolNavigation||!instance||
       (!frame?.contentWindow&&!trustedNavigationHandler))return false;
    if(action==='back'&&!toolNavigation.canBack||
       action==='primary'&&!toolNavigation.primary||
       action==='secondary'&&!toolNavigation.secondary)return false;
    if(toolSaving){notice(toolBusyNotice,true);return true;}
    if(nativeUI?.kind==='ai-proxy'&&trustedNavigationHandler){
      try{
        trustedNavigationDispatch=true;
        Promise.resolve(trustedNavigationHandler({action})).catch(error=>notice(
          '导航未完成：'+String(error?.message||error).slice(0,200),true));
      }catch(error){notice('导航未完成：'+String(error?.message||error).slice(0,200),true);}
      finally{trustedNavigationDispatch=false;}
      return true;
    }
    deliverBusinessNavigation({action});
    return true;
  };
  function deliverBusinessNavigation(detail){
    const message={protocol:SIDEBAR_TOOL_PROTOCOL,kind:'navigation-action',instance,toolId:active.id,
      ...detail,page:toolNavigation.page,revision:toolNavigationRevision};
    confirmationNavigation={...detail,tool:active,token:instance,epoch:frameRevocationEpoch,
      page:toolNavigation.page,revision:toolNavigationRevision,snapshot:toolNavigation,
      projectionRevision:navigationProjectionRevision,editRevision};
    if(frameExportPort)frameExportPort.postMessage(message);
    else frame.contentWindow.postMessage(message,'*');
  }
  // UI declarations never authorize operations. Re-read the actual installation
  // before delivery, then recheck the captured page/snapshot after that await.
  // No original trusted click or permission token is forwarded to the app.
  const requestHeaderNavigation=async({actionId,scope}={})=>{
    const current=()=>headerActionsEnabled&&hasCurrentNavigation()&&visible&&!toolParked&&
      !tocSettingsOpen&&!busy&&!toolSaving&&!toolDirty&&!pendingAction&&
      scope===headerScope()&&toolNavigation?.headerActions?.some(action=>
        action.id===actionId&&!action.disabledReason);
    if(!current())return;
    const tool=active,token=instance,epoch=frameRevocationEpoch;
    let failureCode='E_TOOL_HEADER_READ';
    try{
      const state=await api.storage.local.get([SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
      if(active!==tool||instance!==token||!current())return;
      failureCode='E_TOOL_HEADER_IDENTITY';
      const installedTool=requireCompleteInstalledSidebarTools(state[SIDEBAR_TOOL_STORE]).find(row=>row.id===tool.id);
      const epochs=requireToolRevocationEpochs(state[TOOL_REVOCATION_EPOCHS_STORE]);
      if(!installedTool||!samePackage(tool,installedTool)||
         !sidebarToolEnabled(state[SIDEBAR_TOOL_ENABLE_STORE],tool.id)||
         (epochs[tool.id]??null)!==epoch||active!==tool||instance!==token||!current())return;
      const detail={action:'header',actionId,page:toolNavigation.page};
      failureCode='E_TOOL_HEADER_ACTION';
      if(nativeUI?.kind==='ai-proxy'&&trustedNavigationHandler){
        let completion;
        try{trustedNavigationDispatch=true;completion=trustedNavigationHandler(detail);}
        finally{trustedNavigationDispatch=false;}
        await completion;
      }else if(frame?.contentWindow)deliverBusinessNavigation(detail);
    }catch(error){
      // Retired requests must not overwrite a newer instance/page's receipt.
      // A handler may already have produced effects: report, never replay or
      // destroy its business instance, even if it became dirty/busy before failing.
      if(disposed||active!==tool||instance!==token||scope!==headerScope()||!hasCurrentNavigation())return;
      notice((error?.code||failureCode)+'：Header 操作未确认完成：'+
        String(error?.message||error).slice(0,240)+'；请在原应用核对，不会自动重试。',true);
    }
  };
  listen(headerActions,'activate',event=>{void requestHeaderNavigation(event);});
  listen(backButton,'click',()=>{
    if(busy)return;
    if(tocSettingsOpen){
      const fromList=Boolean(listSettingsReturn);
      if(closePromptSettings()&&!fromList)
        requestToolFieldEffect(view,settingsButton,'focus',{preventScroll:true});
      return;
    }
    if(nativeUI?.kind==='bookmark'&&bookmarkNavigation?.canBack&&bookmarkNavigationBack){
      if(toolSaving){notice('书签正在保存，请完成后再返回。',true);return;}
      bookmarkNavigationBack();return;
    }
    if(requestBusinessNavigation('back'))return;
    if(clipPage&&clipPage!=='home'&&requestClipNavigation('back'))return;
    const id=active?.id;
    if((toolSaving&&hasLiveSandbox())||canKeepSidebarDraft()){
      if(frameRevocationEpoch!==(revocationEpochs[id]??null)){
        retireUntrustedTool();
        notice('当前工具实例已撤销；已保留可复制草稿，请核对后重新打开。',true);return;
      }
      // The sandbox remains mounted. Clear the hidden tool's visible notifications.
      onReturnToExtensionList(id);
      clearToolNoticeHandles();toolParked=true;render();
      notice(toolSaving
        ?'已返回扩展列表，原工具和未完成操作仍保留。重新打开「'+active.title+'」可继续查看；原操作结束前不能替换或更新。'
        :'草稿已保留，重新打开「'+active.title+'」可继续编辑。');
      focusToolInList(id);return;
    }
    if(closeTool())focusToolInList(id);
  });
  listen(primaryAction,'click',()=>{
    if(tocSettingsOpen)return;
    if(requestBusinessNavigation('primary'))return;
    if(['library','reader','edit','new'].includes(clipPage))
      requestClipNavigation('primary');
  });
  listen(conversationToggle,'click',()=>{
    if(!conversationVisible||!frame||!sameInstance(frame.contentWindow,instance))return;
    frame.contentWindow.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'conversation-action',
      instance,toolId:active.id,action:'toggle'},'*');
  });
  listen(secondaryAction,'click',()=>{
    if(tocSettingsOpen)return;
    requestBusinessNavigation('secondary');
  });
  const toggleContextMenu=async event=>{
    if(!event.isTrusted||!active||readOnlyPreview||busy)return;
    // Native permission prompts must never be opened for a disabled tool.
    if(enableReadError||!sidebarToolEnabled(enableRecords,active.id))
      throw Object.assign(new Error('请先启用当前工具'),{code:'E_TOOL_DISABLED'});
    const tool=active,document=currentPageTarget?.capture?.();
    if(!document?.tabId||!document?.documentId||!websiteOrigin(document.url))
      throw new Error('请先打开普通 HTTP(S) 网页再启用右键菜单');
    const origin=websiteOrigin(document.url);
    if(!menuStatus){menuStatusKey='';refreshMenuStatus(tool,origin);render();return;}
    if(!tool.contributes?.contextMenus?.some(action=>action.documentUrlPatterns?.some(pattern=>{
      try{const b=new URL(document.url);
        if(pattern===b.protocol+'//*/*')return true;
        const a=new URL(pattern);
        return a.protocol===b.protocol&&a.hostname===b.hostname;}catch{return false;}
    })))throw new Error('此工具没有声明当前网站的右键菜单');
    const enabled=!menuStatus.siteEnabled;
    // Permission request starts directly from this trusted user click. Do not
    // put an await, a sandbox message or a settings read before this call.
    const permission=enabled&&!menuStatus.browserPermission?
      api.permissions.request({permissions:['contextMenus']}):Promise.resolve(true);
    if(!await permission)throw Object.assign(new Error('没有批准 Chrome 右键菜单权限'),{code:'E_CHROME_PERMISSION_REQUIRED'});
    await currentPageTarget.revalidate(document);
    const response=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
      operation:'browser.contextMenu.userToggle',hostInstanceId:new URL(globalThis.location.href).searchParams.get('hostInstanceId'),
      toolId:tool.id,toolVersion:tool.version,installEpoch:revocationEpochs[tool.id]??null,enabled,origin,document:{
        tabId:document.tabId,documentId:document.documentId,url:document.url}});
    if(!response?.ok)throw Object.assign(new Error(response?.error?.message||'右键菜单状态未确认'),{
      code:response?.error?.code||'E_BROWSER'});
    const updated=await api.storage.local.get(BROWSER_MENU_GRANTS_STORE);
    menuGrants=updated[BROWSER_MENU_GRANTS_STORE]||{};
    menuStatusKey='';
    render();notice(enabled?'已为当前网站启用右键菜单':'已停用当前网站右键菜单');
  };
  if(promptNativeAction)listen(promptNativeAction,'click',event=>{
    void toggleContextMenu(event).catch(error=>notice(
      (error?.code||'E_BROWSER')+'：'+String(error?.message||error).slice(0,200),true));
  });
  if(menuButton)listen(menuButton,'click',event=>{
    // Preserve the original input event as a user gesture.
    void toggleContextMenu(event).catch(error=>notice(
      (error?.code||'E_BROWSER')+'：'+String(error?.message||error).slice(0,200),true));
  });
  // Optional Chrome permission must be requested in this real extension-owned
  // click, before any await. Package/epoch-bound Full consent is distinct.
  listen(proxyConsentRevoke,'click',event=>{
    if(!event?.isTrusted||!active||readOnlyPreview||busy||siteTogglePending.has(active.id)||
       !active.capabilities.includes('browser.proxy.managed'))return;
    const tool=active,epoch=revocationEpochs[tool.id]??null;
    proxyActionGate.stop(tool.id);
    siteTogglePending.add(tool.id);render();
    void (async()=>{
      const packageHash=await sidebarToolPackageHash(tool);
      const reply=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
        operation:'browser.proxy.managed.revokeConsent',toolId:tool.id,toolVersion:tool.version,
        installEpoch:epoch,packageHash,
        hostInstanceId:new URL(globalThis.location.href).searchParams.get('hostInstanceId')});
      if(!reply?.ok)throw Object.assign(new Error(reply?.error?.message||'代理撤权未确认'),
        {code:reply?.error?.code||'E_BROWSER'});
      menuGrants=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE]||{};
      notice('已撤销线路授权并停止本工具的代理；下次启用需重新审阅。');
    })().catch(error=>notice((error?.code||'E_BROWSER')+'：'+String(error?.message||error),true))
      .finally(()=>{siteTogglePending.delete(tool.id);render();});
  });
  listen(fullBookmarkButton,'click',event=>{
    if(!event?.isTrusted||!active||readOnlyPreview||busy||enableReadError||
      !isFullBookmarkTool(active)||!sidebarToolEnabled(enableRecords,active.id))return;
    const tool=active,epoch=revocationEpochs[tool.id]??null;
    const grant=menuGrants?.[tool.id];
    const hadConsent=grant?.bookmarkFull===true&&grant.version===tool.version&&grant.installEpoch===epoch;
    const permission=hadConsent?Promise.resolve(true):api.permissions.request({permissions:['bookmarks']});
    patchToolField(view,fullBookmarkButton,{disabled:true});
    void (async()=>{
      if(await permission!==true)throw Object.assign(new Error('未授予 Chrome 全部书签权限'),{code:'E_CHROME_PERMISSION_REQUIRED'});
      if(disposed||!active||!samePackage(active,tool)||
        (revocationEpochs[tool.id]??null)!==epoch)
        throw Object.assign(new Error('工具已变化，请重新审阅完整书签授权'),{code:'E_TOOL_CHANGED'});
      const packageHash=await sidebarToolPackageHash(tool);
      const reply=await api.runtime.sendMessage({protocol:BROWSER_HOST_PROTOCOL,kind:'host',
        operation:'browser.bookmarks.fullConsent',
        hostInstanceId:new URL(globalThis.location.href).searchParams.get('hostInstanceId'),
        toolId:tool.id,toolVersion:tool.version,installEpoch:epoch,packageHash,enabled:!hadConsent});
      if(!reply?.ok)throw Object.assign(new Error(reply?.error?.message||'完整书签授权未确认'),
        {code:reply?.error?.code||'E_BROWSER'});
      const stored=await api.storage.local.get(BROWSER_MENU_GRANTS_STORE);
      menuGrants=stored[BROWSER_MENU_GRANTS_STORE]||{};
      notice(hadConsent?'已撤销本工具完整书签访问':'已授权本工具访问全部书签');
      // An ungranted first-open observer fails closed. After the user grants
      // access, remount the SAME verified tool to subscribe before reloading
      // the native tree, rather than leaving a permanently stopped observer.
      if(!hadConsent&&nativeUI?.kind==='bookmark'&&!toolDirty&&!toolSaving&&
         active===tool&&instance&&sidebarToolEnabled(enableRecords,tool.id))
        mountTool(tool);
    })().catch(error=>notice((error?.code||'E_PERMISSION')+'：'+String(error?.message||error),true))
      .finally(()=>{render();});
  });
  async function readPromptSettings(){
    const namespace=sidebarToolStorageKey(PROMPT_ID);
    const current=(await api.storage.local.get(namespace))[namespace];
    if(current!==undefined&&(!current||typeof current!=='object'||Array.isArray(current)))
      throw new Error(promptHostText(toolLocaleContext(active).locale,'invalidStorage'));
    const model=globalThis.OpenDeskPromptShortcutsModel;
    if(typeof model?.load!=='function')throw new Error(promptHostText(toolLocaleContext(active).locale,'modelUnavailable'));
    return model.load(current?.library).settings;
  }
  function applyPromptSettings(settings){
    promptWebButtons=settings.webButtons;
  }
  const promptSettingsConflict=()=>Object.assign(
    new Error(promptHostText(toolLocaleContext(active).locale,'conflict')),{code:'E_STORAGE_CONFLICT'});
  // Use the existing verified Host storage path for Prompt website visibility.
  // Keep optimistic readback and preserve unrelated prompts and assets.
  async function writePromptSettings(tool,change,label){
    return locked('tool:'+PROMPT_ID,async()=>{
      const registry=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
      if(disposed||!active||!samePackage(active,tool)||!requireCompleteInstalledSidebarTools(registry)
        .some(row=>samePackage(row,tool)))throw new Error(promptHostText(toolLocaleContext(active).locale,'toolChanged'));
      const namespace=sidebarToolStorageKey(PROMPT_ID);
      const raw=(await api.storage.local.get(namespace))[namespace]??{};
      if(!raw||typeof raw!=='object'||Array.isArray(raw))
        throw new Error(promptHostText(toolLocaleContext(active).locale,'corruptStorage'));
      const model=globalThis.OpenDeskPromptShortcutsModel;
      if(typeof model?.load!=='function')throw new Error(promptHostText(toolLocaleContext(active).locale,'modelUnavailable'));
      const previous=model.load(raw.library);
      const nextLibrary=model.load({...previous,settings:change(previous.settings,model)});
      if(model.libraryBytes(nextLibrary)>SIDEBAR_TOOL_DATA_LIMITS.itemBytes)
        throw Object.assign(new Error(promptHostText(toolLocaleContext(active).locale,'itemLimit')),{code:'E_TOOL_DATA_LIMIT'});
      const next={...raw,library:model.libraryForStorage(nextLibrary)};
      if(new TextEncoder().encode(JSON.stringify(next)).byteLength>SIDEBAR_TOOL_DATA_LIMITS.totalBytes)
        throw Object.assign(new Error(promptHostText(toolLocaleContext(active).locale,'totalLimit')),{code:'E_TOOL_DATA_LIMIT'});
      await writeVerifiedLocalValue(api,namespace,next,raw,label);
      return nextLibrary.settings;
    });
  }
  async function changePromptWebButtons(event){
    if(event?.isTrusted!==true||promptWebPending||promptWebButtons===null||busy||readOnlyPreview||
       active?.id!==PROMPT_ID||enableReadError||!sidebarToolEnabled(enableRecords,PROMPT_ID))return;
    const tool=active,expected=promptWebButtons;
    promptWebPending=true;render();
    try{
      const next=await writePromptSettings(tool,previous=>{
        if(previous.webButtons!==expected)throw promptSettingsConflict();
        return {...previous,webButtons:!expected};
      },promptHostText(toolLocaleContext(active).locale,'writeLabel'));
      if(disposed||!active||!samePackage(active,tool))return;
      applyPromptSettings(next);promptWebChanged=true;
      notice(promptHostText(toolLocaleContext(tool).locale,next.webButtons?'webEnabled':'webDisabled'));
    }catch(error){
      notice((error?.code||'E_STORAGE')+'：'+(error?.message||error),true);
      try{if(!disposed&&active&&samePackage(active,tool)){
        const observed=await readPromptSettings();
        if(observed.webButtons!==expected)promptWebChanged=true;
        applyPromptSettings(observed);
      }}catch{promptWebButtons=null;promptWebChanged=true;}
    }finally{promptWebPending=false;render();}
  }
  if(promptWebAction)listen(promptWebAction,'click',event=>void changePromptWebButtons(event));
  function refreshPromptSettings(tool){
    promptWebButtons=null;promptWebChanged=false;
    promptWebPending=true;render();
    void readPromptSettings().then(settings=>{
      if(disposed||!active||!samePackage(active,tool)||!tocSettingsOpen)return;
      applyPromptSettings(settings);
    },error=>notice(promptHostText(toolLocaleContext(tool).locale,'webReadError')+(error?.message||error),true))
      .finally(()=>{if(!disposed&&active&&samePackage(active,tool)){promptWebPending=false;render();}});
  }
  function closePromptSettings(){
    if(listSettingsReturn){
      const id=active?.id,{action,park}=listSettingsReturn;
      listSettingsReturn=null;
      if(park){tocSettingsOpen=false;toolParked=true;render();}
      else suspendTool();
      focusToolInList(id,action);
      return true;
    }
    if(hasAppSettings()){
      if(toolDirty||toolSaving||pendingAction){notice(toolBusyNotice,true);return false;}
      if(toolNavigation.page===toolNavigation.settingsPage)requestBusinessNavigation('back');
    }
    const tool=active,remount=tool?.id===PROMPT_ID&&promptWebChanged;
    tocSettingsOpen=false;promptWebChanged=false;
    // An app may have opened on its own settings (e.g. first-use permission).
    // Leaving those settings can reveal the app; list Settings returns above.
    const launchFromManagement=tool&&!readOnlyPreview&&!frame&&!nativeUI&&!nativePending&&
      !enableReadError&&sidebarToolEnabled(enableRecords,tool.id);
    if(launchFromManagement||(remount&&!toolDirty&&!toolSaving))mountTool(tool);
    else render();
    return true;
  }
  async function openAppSettings(){
    const scope=headerScope(),tool=active,token=instance,epoch=frameRevocationEpoch;
    const current=()=>hasAppSettings()&&active===tool&&instance===token&&scope===headerScope()&&
      visible&&!toolParked&&!tocSettingsOpen&&!busy&&!toolSaving&&!toolDirty&&!pendingAction;
    if(!current())return;
    try{
      const state=await api.storage.local.get([SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
      if(!current())return;
      const installedTool=requireCompleteInstalledSidebarTools(state[SIDEBAR_TOOL_STORE]).find(row=>row.id===tool.id);
      const epochs=requireToolRevocationEpochs(state[TOOL_REVOCATION_EPOCHS_STORE]);
      if(!installedTool||!samePackage(tool,installedTool)||
         !sidebarToolEnabled(state[SIDEBAR_TOOL_ENABLE_STORE],tool.id)||(epochs[tool.id]??null)!==epoch)return;
      tocSettingsOpen=true;render();
      frame.contentWindow.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'navigation-action',
        instance:token,toolId:tool.id,action:'settings',page:toolNavigation.settingsPage,
        revision:toolNavigationRevision},'*');
      requestToolFieldEffect(view,backButton,'focus',{preventScroll:true});
    }catch(error){
      if(disposed||active!==tool||instance!==token||scope!==headerScope())return;
      notice((error?.code||'E_TOOL_SETTINGS_READ')+'：设置入口未确认打开，请在原应用核对；不会自动重试。',true);
    }
  }
  listen(settingsButton,'click',()=>{
    if(!active||readOnlyPreview||busy)return;
    if(hasAppSettings()){
      if(tocSettingsOpen)closePromptSettings();
      else void openAppSettings();
      return;
    }
    if(active.id==='web-markdown-clipper'&&!tocSettingsOpen&&(toolDirty||toolSaving)){
      notice('请先保存或取消当前摘录的未保存修改，再打开工具设置。',true);return;
    }
    if(active.id===ADBLOCK_ID&&!tocSettingsOpen&&(toolDirty||toolSaving)){
      notice('请先保存或取消 AdBlock 当前编辑，再打开工具设置。',true);return;
    }
    if(active.id===PROMPT_ID){
      if(tocSettingsOpen){closePromptSettings();requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});return;}
      if(toolDirty||toolSaving){notice(promptHostText(toolLocaleContext(active).locale,'saveDraftFirst'),true);return;}
      tocSettingsOpen=true;refreshPromptSettings(active);requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});return;
    }
    tocSettingsOpen=!tocSettingsOpen;render();requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});
  });
  if(adblockProductSettings)listen(adblockProductSettings,'click',event=>{
    if(event?.isTrusted!==true||!tocSettingsOpen||disposed||busy||toolSaving||toolDirty||
      readOnlyPreview||enableReadError||active?.id!==ADBLOCK_ID||
      active.uiRuntime!=='opendesk.react-ui.v1')return;
    const tool=active;
    tocSettingsOpen=false;
    if(!frame?.isConnected){
      // From direct Extension Center settings, sandbox starts only on this click.
      mountTool(tool);
      if(frame?.isConnected)pendingAdblockSettingsInstance=instance;
      return;
    }
    render();
    frame.contentWindow?.postMessage({protocol:'opendesk.adblock.ui.v1',
      kind:'settings',toolId:ADBLOCK_ID,instance},'*');
  });
  const setSitePermission=allowed=>{
    const id=active?.id,capability=siteCapability(active),url=currentPageTarget?.snapshot?.url;
    if(!capability)return; // Basic prompt shortcuts use no per-site grant.
    const grants=capability===CAPTURE_CAPABILITY?captureGrants:capability===CLIP_CAPABILITY?clipGrants:siteGrants;
    const origin=capability===CAPTURE_CAPABILITY?chatCaptureOrigin(url):websiteOrigin(url);
    if(!origin)throw new Error('请选择适用网页');
    const permitted=capability===TOC_CAPABILITY?tocSiteAllowed(grants,id,url):installedSiteAllowed(grants,id,url);
    if(Boolean(permitted)===allowed)return;
    return capability===CAPTURE_CAPABILITY?toggleCaptureSite(id):capability===CLIP_CAPABILITY?toggleClipSite(id):toggleTocSite(id);
  };
  listen(settingsAllow,'click',action(()=>runSiteToggle(active?.id,()=>setSitePermission(true))));
  listen(settingsDeny,'click',action(()=>runSiteToggle(active?.id,()=>setSitePermission(false))));
  // The Extension Center overflow and this settings button share one guarded lifecycle.
  // Never expose the raw storage mutation to a presentation caller.
  async function toggleEnabled(id,event,{expectedPackage=null,expectedEpoch,expectedEnabled}={}){
    if(!event?.isTrusted||disposed||busy||enablePendingIds.has(id)||!visible||enableUnknownFor(id)||enableRecordsLoading||toolSaving||
      installedReadError||revocationReadError)return false;
    const tool=toolById(id);
    if(!tool||readOnlyPreview&&active?.id===id){
      notice('工具不可用，请刷新扩展列表。',true);return false;
    }
    const wasEnabled=sidebarToolEnabled(enableRecords,id),enabled=!wasEnabled;
    const epoch=revocationEpochs[id]??null;
    const reportChanged=()=>notice('工具安装、启停状态或编辑内容已变化；请核对后重新点击启停。',true);
    if((expectedPackage&&!samePackage(expectedPackage,tool))||
      (expectedEpoch!==undefined&&expectedEpoch!==epoch)||
      (expectedEnabled!==undefined&&expectedEnabled!==wasEnabled)){
      reportChanged();return false;
    }
    const session=instance,activeId=active?.id;
    const restoreEnableFocus=event.target?.id===enableButton?.key;
    const apply=async()=>{
      // The user might confirm discarding a draft after a newer install, update
      // or state change. Lock down all original assumptions before the mutation.
      if(disposed||busy||enablePendingIds.has(id)||toolSaving||!visible||enableUnknownFor(id)||enableRecordsLoading||
        installedReadError||revocationReadError||(revocationEpochs[id]??null)!==epoch||
        !samePackage(toolById(id),tool)||active?.id!==activeId||
        (activeId===id&&instance!==session)||
        sidebarToolEnabled(enableRecords,id)!==wasEnabled){
        reportChanged();
        return false;
      }
      enablePendingIds.add(id);render();
      try{
        await setInstalledSidebarToolEnabled({api,lockManager,tool,enabled,pageClient:foundationClient,
          expectedEpoch:epoch,expectedEnabled:wasEnabled});
        if(active?.id===id){
          destroyFrame();toolDirty=false;toolSaving=false;knowledgeDirty=false;tocSettingsOpen=true;
        }
        await Promise.all([loadEnableRecords({background:true}),loadInstalled()]);
        successNotice(enabled?(id===READING_TOC_TOOL_ID?
          '阅读目录已恢复；符合条件的网页会自动显示目录。':
          '应用已恢复使用；可按需打开界面。'):'已停用；数据和授权保留');
        return true;
      }catch(error){
        // The transaction checks and writes one installation. Keep an unknown
        // outcome fenced for that ID until an explicit read. A failed shared
        // registry read still invalidates the shared state.
        enableUnconfirmedIds.add(id);
        if(active&&!readOnlyPreview&&(active.id===id||enableReadError)){
          if(toolDirty||toolSaving||knowledgeDirty)
            recoverableDrafts.set(active.id,frameDraft||'未收到可恢复的表单内容；工具已安全停止。');
          destroyFrame();toolDirty=false;toolSaving=false;knowledgeDirty=false;tocSettingsOpen=true;
        }
        notice('启停结果未确认，请重新读取状态后再操作。'+
          (error?.code||'E_TOOL')+'：'+String(error?.message||error).slice(0,180),true);
        return false;
      }finally{
        enablePendingIds.delete(id);render();
        if(restoreEnableFocus&&!disposed&&visible&&active?.id===id&&tocSettingsOpen&&
          (!doc.activeElement||doc.activeElement===doc.body||doc.activeElement.id===enableButton?.key))
          requestToolFieldEffect(view,enableUnknownFor(id)?enableRetry:enableButton,'focus',{preventScroll:true});
      }
    };
    // Changing another tool never discards the current tool's unsaved draft.
    if(active?.id===id&&!canLeave(apply))return false;
    return apply();
  }
  if(enableButton)listen(enableButton,'click',event=>{
    void toggleEnabled(active?.id,event);
  });
  if(enableRetry)listen(enableRetry,'click',event=>{
    if(event?.isTrusted!==true||disposed||!visible||!active||readOnlyPreview||
      busy||toolSaving||enablePendingIds.has(active.id)||enableRecordsLoading||!enableUnknownFor(active.id))return;
    const activeId=active.id;
    busy=true;render();
    void loadEnableRecords().then(()=>{
      if(!enableReadError){enableUnconfirmedIds.delete(activeId);notice('');}
    },error=>notice(
      '工具状态仍不可用：'+String(error?.message||error).slice(0,180),true))
      .finally(()=>{
        busy=false;render();
        if(!disposed&&visible&&active?.id===activeId&&tocSettingsOpen)
          requestToolFieldEffect(view,enableUnknownFor(activeId)?enableRetry:enableButton,'focus',{preventScroll:true});
      });
  });
  if(launchButton)listen(launchButton,'click',event=>{
    if(event?.isTrusted!==true)return;
    action(()=>openTool(active?.id,{userInitiated:true}))();
  });
  if(eyeButton)listen(eyeButton,'click',action(()=>runSiteToggle(READING_TOC_TOOL_ID,
    ()=>toggleTocDisplay(READING_TOC_TOOL_ID,'quick'))));
  listen(settingsSiteVisibility,'click',action(()=>runSiteToggle(READING_TOC_TOOL_ID,
    ()=>toggleTocDisplay(READING_TOC_TOOL_ID,'site'))));
  listen(settingsPageVisibility,'click',action(()=>runSiteToggle(READING_TOC_TOOL_ID,
    ()=>toggleTocDisplay(READING_TOC_TOOL_ID,'page'))));
  listen(actionContinue,'click',event=>{void applyActionReview(event).catch(error=>notice(
    (error?.code||'E_TOOL')+'：'+String(error?.message||error).slice(0,240),true));});
  listen(actionCancel,'click',event=>{cancelActionReview(event?.reason==='escape'?'escape':'user');view.showToast('已取消，原内容仍保留。',{position:'bottom-center'});});
  listen(removeButton,'click',action(remove));
  listen(removeReviewConfirm,'click',action(()=>remove(pendingUninstallId,{confirmed:true})));
  listen(removeReviewCancel,'click',()=>{
    cancelRemovalReview();view.showToast('已取消卸载。',{position:'bottom-center'});
    requestToolFieldEffect(view, backButton, 'focus', {preventScroll:true});
  });
  if(openTabButton)listen(openTabButton,'click',action(()=>openInTab()));
  // Runtime messages originate only from our fixed isolated-world listener.
  // Neither page JS nor an untrusted Sidebar Tool can present the secret nonce.
  const onVideoShortcutMessage=(data,sender)=>{
    const session=videoShortcutSession;
    if(disposed||!session||videoShortcutBusy||
       data?.protocol!=='opendesk.video-speed.shortcut.v1'||
       data.nonce!==session.nonce||!['s','d','r'].includes(data.key)||
       sender?.id!==api.runtime.id||sender?.frameId!==0||
       sender?.tab?.id!==session.tabId||sender?.documentId!==session.documentId)
      return;
    const check=()=>{
      if(disposed||videoShortcutSession!==session||!frame||
         active!==session.tool||instance!==session.token||
         frame.contentWindow!==session.source)
        throw Object.assign(new Error('快捷键会话已经关闭'),{code:'E_VIDEO_SHORTCUT_STALE'});
      assertSession(session.source,session.token);
      const target=currentPageTarget.capture();
      if(target.tabId!==session.tabId||target.documentId!==session.documentId)
        throw Object.assign(new Error('网页已经切换'),{code:'E_DOCUMENT_STALE'});
    };
    const emit=(kind,details={})=>{
      if(!disposed&&videoShortcutSession===session&&frame?.contentWindow===session.source)
        session.source.postMessage({protocol:'opendesk.video-speed.shortcut.v1',
          kind,key:data.key,...details},'*');
    };
    const access={
      api,tool:session.tool,currentPageTarget,revocationEpoch:session.epoch,
      assertCurrent:check,
      assertInstalled:async()=>{
        check();
        if(!await admittedOfficialVideoSpeed(session.tool,session.epoch))
          throw Object.assign(new Error('视频倍速工具已撤权或版本变化'),{code:'E_VIDEO_TRUST'});
      }
    };
    const run=(operation,payload={})=>requestVideoSpeed({...access,operation,payload});
    const feedback=async(details,expectedState)=>{
      try{await locked('tool:'+session.tool.id,async()=>{
        check();
        if(expectedState){
          const raw=(await api.storage.local.get(VIDEO_SPEED_GLOBAL_STORE))[VIDEO_SPEED_GLOBAL_STORE];
          const state=globalVideoSpeedState(raw,session.epoch??'',await sidebarToolPackageHash(session.tool));
          if(state.revision!==expectedState.revision||state.enabled!==expectedState.enabled)return;
        }
        return notifyVideoSpeed({...access,...details});
      });}
      catch{/* Navigation/revocation or a missing toast receipt never replays media writes. */}
    };
    videoShortcutBusy=true;
    void (async()=>{
      try{
        // Match sidebar requests: install, disable and revocation use this
        // same tool lock. A key signal cannot bypass an in-flight lifecycle edit.
        const outcome=await locked('tool:'+session.tool.id,async()=>{
          check();
          const read=await run('videoSpeed.status',{});
          check();
          if(read.status!=='available'||!Number.isFinite(read.speed))
            throw Object.assign(new Error('当前网页没有可控制的视频'),{code:'E_VIDEO_NOT_FOUND'});
          const desired=data.key==='r'?1:data.key==='s'?read.speed-.25:read.speed+.25;
          const speed=Number(Math.max(.25,Math.min(4,desired)).toFixed(2));
          emit('pending',{requested:speed});
          const result=Math.abs(speed-read.speed)<.001?
            {...read,requested:speed,verified:true}:
            await run('videoSpeed.set',{speed});
          check();
          return {result,speed};
        });
        check();
        const state=await api.runtime.sendMessage({protocol:VIDEO_SPEED_GLOBAL_PROTOCOL,
          toolId:VIDEO_SPEED_ID,installEpoch:session.epoch,operation:'videoSpeed.global.status',payload:{}});
        check();
        if(state?.ok!==true)throw Object.assign(new Error('当前视频已调整，全局状态未确认，请刷新核对'),
          {code:state?.error?.code||'E_OUTCOME_UNKNOWN'});
        let feedbackState=state.data;
        if(state.data.enabled){
          const configured=await api.runtime.sendMessage({protocol:VIDEO_SPEED_GLOBAL_PROTOCOL,
            toolId:VIDEO_SPEED_ID,installEpoch:session.epoch,operation:'videoSpeed.global.sync',
            payload:{expectedRevision:state.data.revision,speed:outcome.speed}});
          check();
          if(configured?.ok!==true)throw Object.assign(new Error('当前视频已调整，全局目标尚未确认，请刷新核对'),
            {code:configured?.error?.code||'E_OUTCOME_UNKNOWN'});
          if(configured.data?.superseded)throw Object.assign(new Error('全局设置已变化，先前读数已失效，请重新检测'),
            {code:'E_VIDEO_CHANGED'});
          feedbackState=configured.data;
        }
        emit('verified',{result:outcome.result});
        await feedback({result:outcome.result},feedbackState);
      }catch(error){
        await feedback({error});
        emit('error',{code:String(error?.code||'E_VIDEO_SHORTCUT').slice(0,64),
          message:String(error?.message||'网页快捷键设置失败').slice(0,160)});
      }finally{videoShortcutBusy=false;}
    })();
  };
  if(api.runtime?.onMessage?.addListener){
    api.runtime.onMessage.addListener(onVideoShortcutMessage);
    api.runtime.onMessage.addListener(onCookiePageImportPanelStatus);
    listeners.push(()=>api.runtime.onMessage.removeListener(onVideoShortcutMessage));
    listeners.push(()=>api.runtime.onMessage.removeListener(onCookiePageImportPanelStatus));
  }
  // ISOLATED-world signals only invalidate data; they never supply a title.
  const onVideoSVIPConnect=port=>{
    if(port?.name!==VIDEO_SVIP_WATCH_PORT)return;
    const session=videoSVIPWatchSession,sender=port.sender;
    // Chrome fans out onConnect to extension documents. An unrelated host
    // disconnecting its end can also stop the sender's real observer.
    if(!session||session.port||sender?.id!==api.runtime.id||sender?.frameId!==0||
       sender?.tab?.id!==session.tabId||sender?.documentId!==session.documentId||
       !sameInstance(session.source,session.token)||active!==session.tool)return;
    port.onMessage.addListener(message=>{
      if(videoSVIPWatchSession!==session||message?.nonce!==session.nonce||
         !sameInstance(session.source,session.token)||active!==session.tool)return;
      if(message.kind==='ready'){
        if(session.port)return;
        session.port=port;
        try{port.postMessage({nonce:session.nonce,kind:'accepted'});}
        catch{stopVideoSVIPWatch();}
        return;
      }
      if(session.port!==port)return;
      if(message.kind==='observing'){
        session.ready=true;session.complete(true);
        return;
      }
      if(!session.ready)return;
      if(message.kind==='open-ready'){
        videoSVIPOpening?.approve?.(message.id,()=>port.postMessage({nonce:session.nonce,kind:'open-granted',id:message.id}));
        return;
      }
      if(message.kind!=='changed')return;
      const target=currentPageTarget?.snapshot;
      if(target?.tabId!==session.tabId||target?.documentId!==session.documentId){
        stopVideoSVIPWatch();return;
      }
      ++videoSVIPPageRevision;
      session.source.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,
        kind:'page-changed',instance:session.token,toolId:VIDEO_SVIP_ID},'*');
    });
    port.onDisconnect.addListener(()=>{
      if(videoSVIPWatchSession===session&&session.port===port)stopVideoSVIPWatch();
    });
  };
  if(api.runtime?.onConnect?.addListener){
    api.runtime.onConnect.addListener(onVideoSVIPConnect);
    listeners.push(()=>api.runtime.onConnect.removeListener(onVideoSVIPConnect));
  }
  const messageWindow=window;
  messageWindow.addEventListener('message',onMessage);
  listeners.push(()=>messageWindow.removeEventListener('message',onMessage));
  if(retiredDraftDismiss)listen(retiredDraftDismiss,'click',()=>{if(active)recoverableDrafts.delete(active.id);render();});
  // Knowledge drafts do not register browser-native exit confirmations.
  // Native Chrome permission removal must erase already-rendered private
  // bookmarks immediately, without waiting for the next observe poll.
  if(api.permissions?.onRemoved?.addListener){
    const onBookmarkChromeGrantRemoved=details=>{
      if(!details?.permissions?.includes('bookmarks')||
         active?.id!==TRUSTED_BOOKMARK_ID||
         !(nativeUI?.kind==='bookmark'||nativePending))return;
      destroyFrame();tocSettingsOpen=true;render();
      notice('Chrome 完整书签权限已撤销；可信界面及书签数据已清空。',true);
    };
    api.permissions.onRemoved.addListener(onBookmarkChromeGrantRemoved);
    listeners.push(()=>api.permissions.onRemoved.removeListener(onBookmarkChromeGrantRemoved));
  }
  const retryInitialRead=async load=>{
    for(let attempt=0;attempt<5&&!disposed;attempt++)
      if(await load()!==false)return true;
    return false;
  };
  const enableReady=retryInitialRead(loadEnableRecords).catch(error=>notice(error.message,true));
  const installedReady=retryInitialRead(loadInstalled).catch(error=>notice('工具列表读取失败：'+error.message,true));
  const sitesReady=retryInitialRead(loadSites).catch(error=>notice('网站授权读取失败：'+error.message,true));
  const menuReady=retryInitialRead(loadMenuGrants).catch(error=>notice('右键菜单偏好读取失败：'+error.message,true));
  const tocVisibilityReady=retryInitialRead(loadTocVisibility).catch(error=>notice('目录显示偏好读取失败：'+error.message,true));
  const tocPagesReady=retryInitialRead(loadTocPageRules).catch(error=>notice('页面例外读取失败：'+error.message,true));
  const clipSitesReady=retryInitialRead(loadClipSites).catch(error=>notice('剪藏授权读取失败：'+error.message,true));
  const captureSitesReady=retryInitialRead(loadCaptureSites).catch(error=>notice('知识保存授权读取失败：'+error.message,true));
  // Optional discovery/preinstallation may wait for the network. Existing
  // installed apps need only local admission state; later results render normally.
  const officialReady=loadOfficial();
  void runDefaultPreinstall();
  const ready=Promise.all([enableReady,installedReady,sitesReady,menuReady,tocVisibilityReady,tocPagesReady,clipSitesReady,captureSitesReady]);
  const menuPermissionsChanged=(details,removed=false)=>{
    menuStatusKey='';cookieChromeKey='';cookieChromeState=null;
    if(removed&&active?.id===MEDIA_ID)videoDownloader.invalidate();
    if(removed&&active?.id===VIDEO_SVIP_ID){
      stopVideoSVIPWatch();
      if(frame&&instance)frame.contentWindow?.postMessage({
        protocol:SIDEBAR_TOOL_PROTOCOL,kind:'page-changed',instance,toolId:VIDEO_SVIP_ID},'*');
    }
    if(removed&&active?.id==='cookie-editor'&&!readOnlyPreview&&frame){
      const origin=cookiePermissionOrigin();
      const requested=origin?cookieChromeRequest(origin,false).origins:[];
      const scheme=origin?.split(':',1)[0];
      const affected=details?.permissions?.includes('cookies')||
        details?.origins?.some(pattern=>requested.includes(pattern)||
          origin&&['<all_urls>',scheme+'://*/*','*://*/*'].includes(pattern));
      if(affected){
        // Native Chrome revocation also clears already-rendered private values.
        cookiePageImportGate.revoke();
        cancelPageImportReview?.(true);
        retireUntrustedTool();
        mountTool(active);
        notice('Chrome Cookie 权限已撤销，旧数据已清除。',true);
        return;
      }
    }
    if(isCookieTool(active)&&frame&&instance)
      frame.contentWindow?.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,
        kind:'cookie-grants-changed',instance,toolId:active.id},'*');
    render();
  };
  for(const [event,removed] of [[api.permissions?.onAdded,false],[api.permissions?.onRemoved,true]]){
    const listener=details=>menuPermissionsChanged(details,removed);
    event?.addListener?.(listener);
    if(event?.removeListener)listeners.push(()=>event.removeListener(listener));
  }
  // A rapid address round trip can collapse into one unchanged page snapshot.
  // The native navigation events also invalidate the already claimed review.
  for(const event of [api.webNavigation?.onHistoryStateUpdated,api.webNavigation?.onReferenceFragmentUpdated]){
    const listener=details=>invalidatePageImportNavigation?.(details);
    event?.addListener?.(listener);
    if(event?.removeListener)listeners.push(()=>event.removeListener(listener));
  }
  if(currentPageTarget?.subscribe){
    // revalidate() intentionally observes the same document before and after a
    // privileged read. Clipper and Video Downloader treat titles as display metadata, but
    // resolving/unavailable and same-URL reloads still revoke pending work.
    const pageKey=()=>JSON.stringify(['status','windowId','tabId','frameId','documentId','url','origin','reason','navigationStarted']
      .map(key=>currentPageTarget.snapshot?.[key]??null));
    let previousPage=pageKey(),previousCookiePage={...currentPageTarget.snapshot},cookiePagePending=false;
    let previousTitle=previousCookiePage.title??null;
    lastConfirmedCookieOrigin=websiteOrigin(previousCookiePage.url);
    const unsubscribe=currentPageTarget.subscribe(()=>{
      render();
      const nextPage=pageKey(),nextCookiePage={...currentPageTarget.snapshot};
      const priorCookiePage=previousCookiePage;
      const targetChanged=nextPage!==previousPage,title=nextCookiePage.title??null;
      cancelPageImportReview?.();
      if(targetChanged)void stopCookiePageImport();
      if(!targetChanged&&title===previousTitle)return;
      if(targetChanged){
        mediaPageRevision++;
        videoDownloader.invalidate({pageChanged:true});
      }
      previousPage=nextPage;previousTitle=title;
      if(!targetChanged&&active?.id==='web-markdown-clipper')return;
      if(nextCookiePage.status==='available')lastConfirmedCookieOrigin=websiteOrigin(nextCookiePage.url);
      if(classifyCookiePageTransition(priorCookiePage,nextCookiePage)!=='ignore')cookiePageRevision++;
      clearClipRegions();
      // Cookie Editor also filters visual changes. Other tools retain the
      // existing page-changed contract. Document/Origin/tab fail closed.
      let cookieTransition=active?.id==='cookie-editor'&&isCookieTool(active)?
        classifyCookiePageTransition(priorCookiePage,nextCookiePage):null;
      if(cookieTransition==='pending')cookiePagePending=true;
      else{
        if(cookiePagePending&&cookieTransition==='ignore')cookieTransition='sync';
        cookiePagePending=false;previousCookiePage=nextCookiePage;
      }
      if(cookieTransition==='ignore')return;
      appPageHelpTurn++;
      showAppPageHelp(false);
      // Only signal invalidation; the tool re-reads through its admitted Host request.
      if(nativeUI?.kind==='ai-proxy')
        frameRoot.dispatchEvent(new Event('opendesk-page-changed'));
      // A navigated document must never reuse a previous key capability.
      videoShortcutSession=null;stopVideoSVIPWatch();
       cookieImportGate.revoke();
       cookiePageImportGate.revoke();
       cookieWriteGate.revoke();
       cookieClearGate.revoke();
       // A same-document path change does not revoke an already admitted
       // export click; the Host still checks Origin, grant epoch and receipt.
       if(cookieTransition!=='sync')cookieExportGate.revoke();
       // Cookie Editor reconciles the same-document path without clearing UI.
       // A title change alone must not clear Video Downloader's candidates.
      if(frame&&active&&instance&&(targetChanged||active.id!==MEDIA_ID))frame.contentWindow?.postMessage({
        protocol:SIDEBAR_TOOL_PROTOCOL,
        kind:cookieTransition==='pending'?'cookie-page-pending':
          cookieTransition==='sync'?'cookie-path-changed':'page-changed',
        instance,toolId:active.id
      },'*');
    });
    listeners.push(unsubscribe);
  }
  if(tocLanguageSelect){
    listen(tocLanguageSelect,'change',()=>{
      if(disposed||!active?.localization||!toolLocaleService)return;
      const tool=active;
      const requested=tocLanguageSelect.value;
      patchToolField(view,tocLanguageSelect,{disabled:true});
      void toolLocaleService.setToolLocale(tool.id,requested==='follow'?null:requested).then(()=>{
        if(disposed||active!==tool)return;
        const settingsLocale=toolSettingsLocale(tool),{locale}=toolLocaleContext(tool);
        successNotice(toolManagementText(settingsLocale,'languageSaved')+(languageNames[locale]||locale)+
          toolManagementText(settingsLocale,requested==='follow'?'languageFollowScope':'languageToolScope'));
      }).catch(error=>{
        if(!disposed&&active===tool)notice(toolManagementText(toolSettingsLocale(tool),'languageSaveError')+
          String(error?.message||error),true);
      }).finally(()=>{if(!disposed&&active===tool)render();});
    });
  }
  listen(view.fields['sidebar-tool-language-manage'],'click',()=>{
    if(!active?.localization||disposed)return;
    doc.dispatchEvent(new CustomEvent('opendesk-language-settings',{detail:{toolId:active.id}}));
  });
  function syncToolLanguage(){
    if(disposed)return;
    render();
    refreshNoticeLanguage();
    if(frame&&active&&instance)frame.contentWindow?.postMessage({
      protocol:SIDEBAR_TOOL_PROTOCOL,kind:'locale-changed',instance,toolId:active.id,
      ...toolLocaleContext(active)
    },'*');
  }
  if(toolLocaleService){
    listeners.push(toolLocaleService.subscribe(syncToolLanguage));
    void toolLocaleService.ready.then(syncToolLanguage).catch(()=>{});
  }
  if(localeController?.subscribe){
    listeners.push(localeController.subscribe(locale=>{
      // Presentation-only: retain the live tool iframe, TOC snapshot, and website policy.
      render();
      refreshNoticeLanguage();
      if(frame&&active&&instance)frame.contentWindow?.postMessage({
        protocol:SIDEBAR_TOOL_PROTOCOL,kind:'locale-changed',instance,toolId:active.id,...toolLocaleContext(active)
      },'*');
    }));
  }
  render();
  return Object.freeze({ready,officialReady,
    canPresentMarketReview:({allowDraftOverlay=false}={})=>!disposed&&!busy&&!toolSaving&&
      (allowDraftOverlay||(!toolDirty&&!isDirty()))&&
      importPanel.hidden!==false&&actionReview.hidden!==false&&removeReview.hidden!==false&&!pendingAction&&!pendingUninstallId,
    assertCanInstallMarketTool:id=>{
      if(disposed)throw new Error('当前工具工作台已关闭，请重新打开审阅。');
      if(active?.id===id&&(busy||toolSaving||toolDirty||isDirty()))
        throw new Error('当前应用有未保存内容或正在保存。请关闭安装浮层，先保存或取消编辑，再继续更新；草稿已保留。');
    },
    hasInstallReview:()=>importPanel.hidden===false,
    confirmAction({title='确认操作',message,confirmLabel='继续',cancelLabel='取消',tone='neutral',toolId='webflow'}={}){
      if(disposed||busy)return Promise.resolve({action:'cancel',reason:'unavailable'});
      if(pendingAction)return Promise.reject(Object.assign(new Error('已有待处理确认'),{code:'E_UI_CONFIRM_BUSY'}));
      if(typeof message!=='string'||!message.trim())return Promise.reject(Object.assign(new Error('确认内容无效'),{code:'E_UI_CONFIRM_INPUT'}));
      return new Promise(resolve=>{
        let settled=false;
        const done=(action,reason)=>{if(!settled){settled=true;resolve({action,...(reason?{reason}:{})});}};
        const started=requestActionReview({title,message,button:confirmLabel,cancelLabel,tone,toolId,kind:'review',
          cancel:reason=>done('cancel',reason),run:()=>{done('confirm');}});
        if(!started)done('cancel','busy');
      });
    },
    openTool,openCookiePageImport,openSettings,toggleEnabled,uninstallFromList,retryUninstallCleanup,openOfficialReview,openOfficialPageReview,openPagePackageReview,openSendQueueProductReview,openImport,openImportFiles,openReadOnlyPreview,
    stopReadOnlyPreview(){if(!readOnlyPreview)return false;suspendTool();return true;},
    isDirty,isPreviewActive:()=>readOnlyPreview&&!!frame&&!!active,isPreviewDirty:()=>readOnlyPreview&&previewDirty,isPreviewEditing:()=>readOnlyPreview&&(toolDirty||toolSaving),openInTab,closeTool,setVisible,dispose(){
    if(disposed)return;
    cookieImportGate.revoke();cookieWriteGate.revoke();cookieClearGate.revoke();cookieExportGate.revoke();cancelActionReview();destroyFrame();fileSelection++;disposed=true;visible=false;pageConsent?.dispose();
    timePermissions?.dispose();focusPermissions?.dispose();aiPermissions?.dispose();
    for(const release of listeners.splice(0))release();
    queued.clear();
  }});
}
