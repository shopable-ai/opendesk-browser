import {createCookiePageImportFeedback} from './page-import-feedback.js';
import {hasDeclaredWebIntent} from '../../../src/platform/web-intent/page-discovery.js';
import {SIDEPANEL_DOCUMENT_PATH,toolDocumentIdentity} from '../../../src/tool-document-url.js';
import {createPanelToolIntent,panelToolIntentKey,validPanelToolIntent} from '../../../src/ui/sidebar-tools/panel-tool-intent.js';

export const COOKIE_PAGE_IMPORT_ENTRY='cookie-page-import';
export const COOKIE_PAGE_IMPORT_PROTOCOL='opendesk.cookie-import.v1';
export const COOKIE_PAGE_IMPORT_PANEL_STATUS='opendesk.cookie-import.panel-status.v1';
export const LEGACY_COOKIE_PAGE_IMPORT_META_NAME='opendesk-cookie-import';
export const COOKIE_PAGE_IMPORT_MAX_BYTES=8192;
const TTL_MS=30000;
const RESULT_TTL_MS=180000;
const DISCOVER='opendesk.cookie-import.discover.v1';
const RECEIVER='opendesk.cookie-import.receiver.v1';
const ACTIONS='opendesk.cookie-import.actions.v1';
const READY='opendesk.cookie-import.ready.v1';
const STATUS='opendesk.cookie-import.status.v1';
const IMPORT_ATTRIBUTES={
  open:'data-opendesk-cookie-import',
  panel:'data-opendesk-cookie-import-panel',
  direct:'data-opendesk-cookie-import-direct'
};
const IMPORT_BUTTONS=Object.values(IMPORT_ATTRIBUTES).map(attribute=>'button['+attribute+']').join(',');
const REQUEST_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DOCUMENT_ID=/^(?:(?!0{32}$)[0-9a-f]{32}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i;

// Chrome host permissions cover all ports, unlike exact-Origin preferences.
export function cookiePageImportPermissionRemoved(origin,removed){
  if(removed.permissions?.includes('cookies'))return true;
  const url=cookiePageImportUrl(origin);
  if(!url)return false;
  return (removed.origins??[]).some(pattern=>{
    if(pattern==='<all_urls>')return true;
    const match=/^(\*|https?):\/\/([^/]+)\//.exec(pattern);
    const host=match?.[2].toLowerCase().match(/^(\[[^\]]+\]|[^:]+)(?::(?:\*|[0-9]+))?$/)?.[1];
    return Boolean(host&&(match[1]==='*'||match[1]+':'===url.protocol)&&
      (host==='*'||host===url.hostname||host.startsWith('*.')&&
        (url.hostname===host.slice(2)||url.hostname.endsWith('.'+host.slice(2)))));
  });
}

// Exact-Origin overrides take precedence over the default for a write grant.
// A stale explicit preference falls back to confirmation.
export function cookiePageImportPreference(record,origin,binding){
  if(!record||!binding||cookiePageImportUrl(origin)?.origin!==origin)return null;
  const policy=record.cookiePageImportOrigins?.[origin];
  if(!policy){
    if(cookiePageImportPermissionRemoved(origin,{origins:record.cookiePageImportDefaultBlocks}))return null;
    return {mode:'background',revision:'default:'+binding[2]};
  }
  return typeof policy.revision==='string'&&/^[0-9a-f-]{36}$/i.test(policy.revision)&&
    (policy.mode===undefined||policy.mode==='panel'||policy.mode==='background')&&
    policy.enableEpoch===String(record.installEpoch??'initial-install')&&
    Array.isArray(policy.binding)&&policy.binding.length===3&&
    JSON.stringify(policy.binding)===JSON.stringify(binding)?policy:null;
}

// Stored state selects the route. The worker verifies the installation,
// live document and native write authority before admitting any write.
export function cookiePageImportBackgroundRoute(record,origin){
  const allSites=record?.cookieAllSites?.write===true;
  const grant=allSites?record.cookieAllSites:record?.cookieSites?.[origin];
  if(grant?.write!==true||!grant.storeId||!grant.grantEpoch)return false;
  return cookiePageImportPreference(record,origin,[allSites,grant.storeId,grant.grantEpoch])?.mode==='background';
}

export function cookiePageImportUrl(value){
  if(typeof value!=='string'||value.length>2048||!/^https?:\/\//i.test(value))return null;
  try{
    const url=new URL(value);
    if(url.username||url.password||!/^[a-z0-9.-]{1,253}$/i.test(url.hostname)||
      url.hostname.startsWith('.')||url.hostname.endsWith('.'))return null;
    if(url.protocol==='https:')return url;
    if(url.protocol==='http:'&&/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:[/?#]|$)/i.test(value))return url;
  }catch{}
  return null;
}

export function cookiePageImportTakeMessage(requestId){
  return {protocol:COOKIE_PAGE_IMPORT_PROTOCOL,action:'take',requestId};
}

export function cookiePageImportClaimMessage(requestId,windowId){
  return {protocol:COOKIE_PAGE_IMPORT_PROTOCOL,action:'claim',requestId,windowId};
}

const OUTCOMES=new Set(['pending','success','cancelled','failed','unknown']);
function validResult(result){
  return result&&Object.keys(result).length===3&&OUTCOMES.has(result.outcome)&&
    ['verified','skipped'].every(key=>Number.isSafeInteger(result[key])&&result[key]>=0)&&
    ['outcome','verified','skipped'].every(key=>Object.hasOwn(result,key));
}

// Fixed display data only; never forward execution objects, errors or Cookie values.
export function cookiePageImportResultMessage(requestId,windowId,result){
  if(!validResult(result))throw new TypeError('Invalid Cookie import result');
  return {protocol:COOKIE_PAGE_IMPORT_PROTOCOL,action:'result',requestId,windowId,
    result:{outcome:result.outcome,verified:result.verified,skipped:result.skipped}};
}

export async function cookiePageImportUrlDigest(url){
  const digest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(url));
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}

function exactRequest(message,action,...fields){
  return message?.protocol===COOKIE_PAGE_IMPORT_PROTOCOL&&message.action===action&&
    typeof message.requestId==='string'&&REQUEST_ID.test(message.requestId)&&
    Object.keys(message).length===fields.length+3&&
    ['protocol','action','requestId',...fields].every(key=>Object.hasOwn(message,key));
}

const LEGACY_COOKIE_META_NAMES=Object.freeze({
  [LEGACY_COOKIE_PAGE_IMPORT_META_NAME]:COOKIE_PAGE_IMPORT_PROTOCOL
});

export function createCookiePageImportDiscoveryRegistration(){
  return {
    protocol:COOKIE_PAGE_IMPORT_PROTOCOL,
    enabled:true,
    scope:'document',
    advertiseId:false,
    legacyMetaNames:LEGACY_COOKIE_META_NAMES,
    originInput:'href',
    isApprovedOrigin:value=>Boolean(cookiePageImportUrl(value))
  };
}

export function installCookiePageImportRelay(page,runtime,watchMode){
  if(page.top!==page||!cookiePageImportUrl(page.location.href)||!runtime?.id)return;
  const {document}=page;
  const workerUrl=runtime.getURL('sw.js');
  let pending=null,displayRequest=null;
  let routeQuery=null,background=watchMode?null:false;
  const feedback=createCookiePageImportFeedback(document);
  const marked=()=>hasDeclaredWebIntent(document,COOKIE_PAGE_IMPORT_PROTOCOL,{
    scope:'document',
    legacyMetaNames:LEGACY_COOKIE_META_NAMES
  });
  const status=(button,detail)=>button.dispatchEvent(new page.CustomEvent(STATUS,{detail,bubbles:true}));
  function refreshMode(){
    if(!watchMode||!marked())return;
    const expectedUrl=page.location.href;
    const query={expectedUrl};
    routeQuery=query;
    background=null;
    Promise.resolve().then(()=>runtime.sendMessage({protocol:COOKIE_PAGE_IMPORT_PROTOCOL,action:'mode',expectedUrl}))
      .then(reply=>{
        if(routeQuery!==query)return;
        routeQuery=null;
        if(reply?.ok===true&&typeof reply.background==='boolean'&&page.location.href===expectedUrl){
          background=reply.background;
          page.dispatchEvent(new page.CustomEvent(READY));
        }
      },()=>{if(routeQuery===query)routeQuery=null;});
  }
  const unwatchMode=watchMode?.(refreshMode);
  function clear(requestId){
    if(!pending||pending.requestId!==requestId)return;
    page.clearTimeout(pending.timer);
    pending.text=null;
    pending=null;
  }
  function clearDisplay(){
    if(pending)clear(pending.requestId);
    displayRequest=null;
    feedback.clear();
  }
  function displayCurrent(request){
    return displayRequest===request&&request.expectedUrl===page.location.href;
  }
  function finishResult(request,result){
    if(!displayCurrent(request)){clearDisplay();return false;}
    status(request.button,result.outcome);
    // Page status listeners run synchronously and may navigate or replace the
    // request. Never project the old result onto their new URL/document state.
    if(!displayCurrent(request)){clearDisplay();return false;}
    feedback.show(result);
    if(result.outcome!=='pending')clear(request.requestId);
    return true;
  }
  function expire(requestId){
    if(pending?.requestId!==requestId)return;
    finishResult(pending,{outcome:'unknown',verified:0,skipped:0});
  }
  function current(){
    if(pending&&page.performance.now()>=pending.expiresAt)expire(pending.requestId);
    return pending;
  }
  function onDiscover(){
    if(marked()&&runtime.id&&cookiePageImportUrl(page.location.href)){
      if(background===null&&!routeQuery)refreshMode();
      page.dispatchEvent(new page.CustomEvent(RECEIVER,{detail:COOKIE_PAGE_IMPORT_PROTOCOL}));
      page.dispatchEvent(new page.CustomEvent(ACTIONS));
      if(watchMode&&background!==null)page.dispatchEvent(new page.CustomEvent(READY));
    }
  }
  function onClick(event){
    if(event.isTrusted!==true)return;
    const button=event.target?.closest?.(IMPORT_BUTTONS);
    if(!(button instanceof page.HTMLButtonElement)||button.getAttribute('type')?.toLowerCase()!=='button'||
       button.matches(':disabled')||button.getRootNode()!==document||!marked())return;
    const expectedUrl=page.location.href;
    if(!cookiePageImportUrl(expectedUrl)||!runtime.id){status(button,'unavailable');return;}
    if(current()){status(button,'busy');return;}
    const routes=Object.entries(IMPORT_ATTRIBUTES).filter(([,attribute])=>button.hasAttribute(attribute));
    if(routes.length!==1){status(button,'invalid');return;}
    const [route,attribute]=routes[0];
    const id=button.getAttribute(attribute);
    const sources=id&&document.querySelectorAll('[id="'+page.CSS.escape(id)+'"]');
    const script=sources?.length===1?sources[0]:null;
    const mediaType=script?.getAttribute?.('type')?.split?.(';',1)[0]?.trim()?.toLowerCase();
    const text=script?.getAttribute('id')===id&&script instanceof page.HTMLScriptElement&&
      mediaType==='application/json'?script.textContent:null;
    if(!text||text.length>COOKIE_PAGE_IMPORT_MAX_BYTES||!text.trim()||
       new TextEncoder().encode(text).length>COOKIE_PAGE_IMPORT_MAX_BYTES){status(button,'invalid');return;}

    const requestId=page.crypto.randomUUID();
    clearDisplay();
    const startedAt=page.performance.now();
    pending={requestId,text,expectedUrl,button,startedAt,expiresAt:startedAt+TTL_MS,
      timer:page.setTimeout(()=>expire(requestId),TTL_MS)};
    displayRequest=pending;
    // A cold page can still use its original click for background import.
    // Only a prepared panel route may rely on Chrome's synchronous gesture.
    const action=route==='open'&&background!==false?'background':route;
    if(route==='open'&&background===null&&!routeQuery)refreshMode();
    const finish=reply=>{
      const request=current();
      if(request?.requestId!==requestId)return;
      if(reply?.ok===true){
        if((action==='open'||action==='panel')&&reply.background!==true&&!request.resultPending)status(button,'opened');
      }else{
        // The worker may have dispatched a write after taking this snapshot.
        // Preserve its terminal result or display deadline even if the reply drops.
        if(request.text===null)return;
        clear(requestId);
        const code=reply?.error?.code;
        if(code==='E_MODE'&&action!=='direct'&&!routeQuery)refreshMode();
        status(button,code==='E_BUSY'?'busy':code==='E_MODE'?(action==='direct'?'direct-disabled':'loading'):'unavailable');
      }
    };
    try{
      Promise.resolve(runtime.sendMessage({protocol:COOKIE_PAGE_IMPORT_PROTOCOL,action,requestId,expectedUrl}))
        .then(finish,()=>finish());
    }catch{finish();}
  }
  function onTake(message,sender,respond){
    if(!runtime.id||sender?.id!==runtime.id||sender.url!==workerUrl||sender.tab!==undefined||
      (sender.frameId!==undefined&&sender.frameId!==0))return;
    if(exactRequest(message,'result','windowId','result')&&validId(message.windowId)&&validResult(message.result)){
      const request=current();
      if(!request||request.requestId!==message.requestId||request.text!==null||request.expectedUrl!==page.location.href)return;
      if(message.result.outcome==='pending'){
        if(request.resultPending)return;
        request.resultPending=true;
      }
      if(finishResult(request,message.result))respond({ok:true});
      return;
    }
    if(!exactRequest(message,'take'))return;
    const request=current();
    if(!request||request.requestId!==message.requestId||request.text===null||
      request.expectedUrl!==page.location.href)return;
    const text=request.text;
    request.text=null;
    // Display-only budget; the original one-time take and authority stay spent.
    page.clearTimeout(request.timer);
    request.expiresAt=request.startedAt+RESULT_TTL_MS;
    request.timer=page.setTimeout(()=>expire(request.requestId),request.expiresAt-page.performance.now());
    respond({ok:true,text});
  }
  function onPageHide(event){
    if(event.isTrusted===true)clearDisplay();
  }
  // Navigation API covers pushState/replaceState without replacing website
  // history functions. Window events cover browsers without that API.
  const navigation=page.navigation;
  for(const type of ['navigate','currententrychange'])navigation?.addEventListener(type,onPageHide);
  for(const type of ['hashchange','popstate'])page.addEventListener(type,onPageHide);
  page.addEventListener(DISCOVER,onDiscover);
  page.addEventListener('click',onClick,true);
  page.addEventListener('pagehide',onPageHide);
  runtime.onMessage.addListener(onTake);
  refreshMode();
  return ()=>{
    clearDisplay();
    routeQuery=null;
    unwatchMode?.();
    for(const type of ['navigate','currententrychange'])navigation?.removeEventListener(type,onPageHide);
    for(const type of ['hashchange','popstate'])page.removeEventListener(type,onPageHide);
    page.removeEventListener(DISCOVER,onDiscover);
    page.removeEventListener('click',onClick,true);
    page.removeEventListener('pagehide',onPageHide);
    runtime.onMessage.removeListener(onTake);
  };
}

const validId=value=>Number.isSafeInteger(value)&&value>=0;
const validDocumentId=value=>typeof value==='string'&&DOCUMENT_ID.test(value);

export function createCookiePageImportWorker(api,{beginSource,registerClaim=()=>null,readMode,runBackground}={}){
  const configuredBegin=typeof beginSource==='function';
  beginSource??=()=>null;
  const locators=new Map();
  const openingWindows=new Set();
  function retire(locator){
    if(locators.get(locator.windowId)!==locator)return;
    clearTimeout(locator.timer);
    locators.delete(locator.windowId);
  }
  function admit(locator,ttl=TTL_MS){
    const previous=locators.get(locator.windowId);
    if(previous)retire(previous);
    locator.timer=setTimeout(()=>retire(locator),ttl);
    locator.timer.unref?.();
    locators.set(locator.windowId,locator);
  }
  function live(locator){
    return locators.get(locator.windowId)===locator&&(locator.resultExpiresAt?
      Date.now()<locator.resultExpiresAt:Date.now()-locator.issuedAt<TTL_MS);
  }
  function invalidateTab(tabId){
    for(const locator of locators.values()){
      if(locator.tabId===tabId)retire(locator);
    }
  }
  function invalidateTopNavigation({tabId,frameId}){
    if(frameId===0)invalidateTab(tabId);
  }
  api.tabs.onActivated.addListener(({tabId,windowId})=>{
    const locator=locators.get(windowId);
    if(locator&&locator.tabId!==tabId)retire(locator);
  });
  api.tabs.onRemoved.addListener(invalidateTab);
  api.tabs.onDetached.addListener(invalidateTab);
  api.tabs.onReplaced.addListener((_addedTabId,removedTabId)=>invalidateTab(removedTabId));
  api.tabs.onUpdated.addListener((tabId,changes)=>{
    if(Object.hasOwn(changes,'url'))invalidateTab(tabId);
  });
  api.webNavigation.onBeforeNavigate.addListener(invalidateTopNavigation);
  api.webNavigation.onCommitted.addListener(invalidateTopNavigation);
  api.webNavigation.onHistoryStateUpdated.addListener(invalidateTopNavigation);
  api.webNavigation.onReferenceFragmentUpdated.addListener(invalidateTopNavigation);

  // Session storage routes UI only. A worker restart leaves no live locator.
  return ({message,sender,respond})=>handleCookiePageImportOpen({api,message,sender,respond,
    locators,openingWindows,admit,live,retire,beginSource,registerClaim,configuredBegin,readMode,runBackground});
}

async function cookiePageImportPanelCaller(api,message,sender){
  if(!validId(message.windowId)||!api?.runtime?.id||
    sender?.id!==api.runtime.id||
    (sender.frameId!==undefined&&sender.frameId!==0)||sender.tab!==undefined||
    (sender.documentLifecycle!==undefined&&sender.documentLifecycle!=='active')||
    (sender.documentId!==undefined&&!validDocumentId(sender.documentId)))return null;
  const host=toolDocumentIdentity(api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH),sender.url);
  if(!host?.hostInstanceId||host.hasLocator)return null;
  const {windowId}=message;
  // Chrome omits MessageSender.documentId for a global Side Panel. Use its
  // canonical host instance URL to resolve the unique live native context.
  const contexts=await api.runtime.getContexts({contextTypes:['SIDE_PANEL'],
    documentUrls:[sender.url],...(sender.documentId===undefined?{}:{documentIds:[sender.documentId]})});
  const [context]=contexts;
  if(contexts.length!==1||context?.contextType!=='SIDE_PANEL'||!validDocumentId(context.documentId)||
    (sender.documentId!==undefined&&context.documentId!==sender.documentId)||
    context.documentUrl!==sender.url||context.frameId!==0||context.incognito!==false||
    (context.windowId!==windowId&&context.windowId!==-1))return null;
  if(context.windowId===-1){
    // Chrome's global Side Panel has no window ID in getContexts. Verify the
    // caller's window locator against a normal focused browser window.
    const browserWindow=await api.windows.get(windowId);
    if(browserWindow?.id!==windowId||browserWindow.type!=='normal'||
      browserWindow.incognito!==false||browserWindow.focused!==true)return null;
  }
  return {url:sender.url,documentId:context.documentId,hostInstanceId:host.hostInstanceId};
}

async function routeCookiePageImportResult(api,message,sender,{locators,live,retire}){
  if(!exactRequest(message,'result','windowId','result')||!validResult(message.result))return null;
  const caller=await cookiePageImportPanelCaller(api,message,sender);
  const locator=locators.get(message.windowId),route=locator?.route;
  if(!caller||!locator?.caller||!route||route.requestId!==message.requestId||!live(locator)||
    Object.keys(caller).some(key=>caller[key]!==locator.caller[key]))return null;
  const [tab,frame]=await Promise.all([
    api.tabs.get(route.tabId),api.webNavigation.getFrame({tabId:route.tabId,frameId:0})
  ]);
  if(!live(locator)||locator.terminal||tab?.id!==route.tabId||tab.windowId!==message.windowId||
    tab.active!==true||tab.incognito!==false||!cookiePageImportUrl(tab.url)||frame?.url!==tab.url||
    frame.documentId!==route.documentId||frame.documentLifecycle!=='active'||frame.parentFrameId!==-1||
    frame.errorOccurred!==false||await cookiePageImportUrlDigest(tab.url)!==route.urlDigest||!live(locator))return null;
  const terminal=message.result.outcome!=='pending';
  // Reserve before the asynchronous send: duplicate/concurrent terminals never replay.
  if(locator.terminal||(!terminal&&locator.resultPending))return null;
  if(terminal)locator.terminal=true;
  else locator.resultPending=true;
  try{
    const reply=await api.tabs.sendMessage(route.tabId,
      cookiePageImportResultMessage(message.requestId,message.windowId,message.result),{documentId:route.documentId});
    return reply?.ok===true?{ok:true}:null;
  }finally{if(terminal)retire(locator);}
}

async function claimCookiePageImport(api,message,sender,{locators,live,retire,admit,registerClaim,configuredBegin}){
  if(!exactRequest(message,'claim','windowId'))return null;
  const caller=await cookiePageImportPanelCaller(api,message,sender);
  if(!caller)return null;
  const {windowId,requestId}=message;
  const locator=locators.get(windowId),route=locator?.route;
  if(!route||route.requestId!==requestId||locator.taking||locator.caller||!live(locator))return null;
  const key=panelToolIntentKey(windowId);
  const stored=(await api.storage.session.get(key))?.[key];
  if(!live(locator)||!validPanelToolIntent(stored,{windowId})||stored.toolId!==route.toolId||
    stored.entry!==route.entry||stored.requestId!==requestId||stored.tabId!==route.tabId||
    stored.documentId!==route.documentId||stored.urlDigest!==route.urlDigest||stored.issuedAt!==route.issuedAt)return null;
  const [tab,frame]=await Promise.all([
    api.tabs.get(route.tabId),api.webNavigation.getFrame({tabId:route.tabId,frameId:0})
  ]);
  if(tab?.id!==route.tabId||tab.windowId!==windowId||tab.active!==true||tab.incognito!==false||
    !cookiePageImportUrl(tab.url)||frame?.url!==tab.url||frame.documentId!==route.documentId||
    frame.documentLifecycle!=='active'||frame.parentFrameId!==-1||frame.errorOccurred!==false||
    await cookiePageImportUrlDigest(tab.url)!==route.urlDigest||!live(locator)||locator.taking)return null;
  locator.taking=true;
  try{
    const reply=await api.tabs.sendMessage(route.tabId,cookiePageImportTakeMessage(requestId),{documentId:route.documentId});
    if(!live(locator)||reply?.ok!==true||typeof reply.text!=='string'||reply.text.length>COOKIE_PAGE_IMPORT_MAX_BYTES||
      new TextEncoder().encode(reply.text).length>COOKIE_PAGE_IMPORT_MAX_BYTES)return null;
    // Only the source captured at open can authorize this one-time snapshot.
    // A valid source with policy off preserves manual preview. A source whose
    // lifecycle validation failed must never become a fresh manual approval.
    let claimRef,sourceGrant=null;
    try{
      const source=await locator.sourcePromise;
      if(!live(locator))return null;
      // Explicit confirmation uses the ordinary trusted panel gesture even
      // when a standing policy could authorize an automatic claim.
      if(source&&!locator.requireConfirmation)claimRef=await registerClaim({source,text:reply.text,
        caller});
      sourceGrant=source?.binding??null;
    }catch{return null;}
    if(!live(locator))return null;
    // Keep terminal validation failures distinct from expired or unauthorized claims.
    const validation=claimRef?.validation;
    const result=validation==='scope'||validation==='invalid'?
      {ok:true,validation}:{ok:true,text:reply.text};
    // Only the trusted panel receives the original click-time grant binding.
    if(configuredBegin)result.sourceGrant=sourceGrant;
    if(typeof claimRef==='string'&&claimRef.length>0)result.claimRef=claimRef;
    // Claim must complete within the original 30s. Display has a fixed
    // open-time deadline; issuedAt, source and approval are never renewed.
    locator.caller=caller;
    locator.resultExpiresAt=locator.issuedAt+RESULT_TTL_MS;
    admit(locator,locator.resultExpiresAt-Date.now());
    // Retain only the display route, never the captured authority or JSON.
    locator.sourcePromise=null;
    return result;
  }finally{if(!locator.caller)retire(locator);}
}

async function runCookiePageImportInBackground({api,locator,document,requestId,admit,live,runBackground}){
  const {tabId,windowId,documentId,url}=document;
  const currentDocument=async()=>{
    const [tab,frame]=await Promise.all([
      api.tabs.get(tabId),api.webNavigation.getFrame({tabId,frameId:0})
    ]);
    return live(locator)&&tab?.id===tabId&&tab.windowId===windowId&&tab.url===url&&
      tab.active===true&&tab.incognito===false&&frame?.documentId===documentId&&frame.url===url&&
      frame.documentLifecycle==='active'&&frame.parentFrameId===-1&&frame.errorOccurred===false;
  };
  const source=await locator.sourcePromise;
  if(!source)return 'E_ROUTE_UNAVAILABLE';
  if(source.mode!=='background')return 'E_MODE';
  if(!await currentDocument())return 'E_ROUTE_UNAVAILABLE';
  const reply=await api.tabs.sendMessage(tabId,cookiePageImportTakeMessage(requestId),{documentId});
  if(!live(locator)||reply?.ok!==true||typeof reply.text!=='string'||reply.text.length>COOKIE_PAGE_IMPORT_MAX_BYTES||
     new TextEncoder().encode(reply.text).length>COOKIE_PAGE_IMPORT_MAX_BYTES)return 'E_ROUTE_UNAVAILABLE';
  locator.resultExpiresAt=locator.issuedAt+RESULT_TTL_MS;
  admit(locator,locator.resultExpiresAt-Date.now());
  let result;
  try{
    result=await runBackground({source,text:reply.text});
  }catch{}
  if(await currentDocument())await api.tabs.sendMessage(tabId,cookiePageImportResultMessage(requestId,windowId,
    validResult(result)&&result.outcome!=='pending'?result:{outcome:'unknown',verified:0,skipped:0}),{documentId});
  return null;
}

function handleCookiePageImportOpen({api,message,sender,respond,locators,openingWindows,admit,live,retire,beginSource,registerClaim,configuredBegin,readMode,runBackground}){
  if(message?.protocol!==COOKIE_PAGE_IMPORT_PROTOCOL)return false;
  if(message.action==='result'){
    routeCookiePageImportResult(api,message,sender,{locators,live,retire})
      .then(reply=>respond(reply??{ok:false}),()=>respond({ok:false}));
    return true;
  }
  if(message.action==='claim'){
    claimCookiePageImport(api,message,sender,{locators,live,retire,admit,registerClaim,configuredBegin})
      .then(reply=>respond(reply??{ok:false}),()=>respond({ok:false}));
    return true;
  }
  const fail=code=>respond({ok:false,error:{code}});
  const {action}=message;
  const query=action==='mode',requestedBackground=action==='background'||action==='direct';
  if(!(query?Object.keys(message).length===3:['open','panel','background','direct'].includes(action)&&
     exactRequest(message,action,'expectedUrl'))||
     !cookiePageImportUrl(message.expectedUrl)){
    fail('E_REQUEST');return true;
  }
  const tab=sender?.tab;
  const source=cookiePageImportUrl(sender?.url);
  const target=cookiePageImportUrl(tab?.url);
  // The sender URL may predate a same-origin history update. Bind to the
  // current active tab URL and require the browser's document and origin proof.
  if(!api?.runtime?.id||sender?.id!==api.runtime.id||sender.frameId!==0||
     sender.documentLifecycle!=='active'||!validDocumentId(sender.documentId)||
     !validId(tab?.id)||!validId(tab?.windowId)||!query&&tab.active!==true||tab.incognito!==false||
     !source||!target||source.origin!==target.origin||sender.origin!==source.origin||tab.url!==message.expectedUrl){
    fail('E_SENDER');return true;
  }
  if(query){
    Promise.resolve().then(()=>readMode?.(target.origin)).then(
      value=>typeof value==='boolean'?respond({ok:true,background:value}):fail('E_ROUTE_UNAVAILABLE'),
      ()=>fail('E_ROUTE_UNAVAILABLE'));
    return true;
  }
  // The page's cached route can lag a Settings change. Open Chrome UI only
  // for a confirmed panel route and while the original click is still active.
  let background=requestedBackground;
  if(action==='open'&&readMode){
    try{
      const mode=readMode(target.origin);
      if(mode&&typeof mode.then==='function')void mode.catch(()=>{});
      background=mode!==false;
    }catch{background=true;}
  }
  if(background&&typeof runBackground!=='function'){fail('E_ROUTE_UNAVAILABLE');return true;}
  if(!background&&typeof api.sidePanel?.open!=='function'){fail('E_SIDE_PANEL');return true;}
  if(!background&&typeof api.storage?.session?.set!=='function'){fail('E_ROUTE_UNAVAILABLE');return true;}
  const {windowId,id:tabId}=tab;
  if(openingWindows.has(windowId)||locators.get(windowId)?.background){fail('E_BUSY');return true;}
  const issuedAt=Date.now();
  openingWindows.add(windowId);
  const locator={windowId,tabId,issuedAt,background,requireConfirmation:action==='panel'};
  const document={tabId,windowId,documentId:sender.documentId,url:message.expectedUrl,origin:target.origin};
  admit(locator);
  // Invoke the fixed Host hook synchronously to capture its lifecycle guard.
  // Never await it before sidePanel.open, which must retain the native gesture.
  try{
    locator.sourcePromise=Promise.resolve(beginSource({
      document,issuedAt,requestId:message.requestId
    })).catch(()=>null);
  }catch{locator.sourcePromise=Promise.resolve(null);}
  if(background){
    const accepted=requestedBackground?{ok:true}:{ok:true,background:true};
    runCookiePageImportInBackground({api,locator,document,requestId:message.requestId,admit,live,runBackground})
      .then(error=>error?fail(error):respond(accepted),()=>{
        // Once taken, a dropped result must expire as unknown in the original document.
        if(locator.resultExpiresAt)respond(accepted);else fail('E_ROUTE_UNAVAILABLE');
      }).finally(()=>{retire(locator);openingWindows.delete(windowId);});
    return true;
  }
  let opening;
  try{opening=api.sidePanel.open({windowId});}
  catch{
    retire(locator);
    openingWindows.delete(windowId);
    fail('E_SIDE_PANEL');return true;
  }
  Promise.resolve(opening).then(async()=>{
    try{
      const urlDigest=await cookiePageImportUrlDigest(message.expectedUrl);
      if(!live(locator)){fail('E_ROUTE_UNAVAILABLE');return;}
      const route=createPanelToolIntent({windowId,tabId,toolId:'cookie-editor',requestId:message.requestId,
        entry:COOKIE_PAGE_IMPORT_ENTRY,documentId:sender.documentId,urlDigest,issuedAt});
      locator.route=route;
      await api.storage.session.set({[panelToolIntentKey(windowId)]:route});
    }catch{retire(locator);fail('E_ROUTE_UNAVAILABLE');return;}
    respond({ok:true});
  },()=>{retire(locator);fail('E_SIDE_PANEL');}).finally(()=>openingWindows.delete(windowId));
  return true;
}
