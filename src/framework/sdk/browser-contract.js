// Public contract and discovery metadata, not a grant store or an RPC router.
// Actual admission remains in the trusted Side Panel / Chrome host.
import {fields,fail,jsonValue,normalizeConfig} from './registry.js';
import {operationSchemas,assertBrowserSchemaCoverage,validateExportArguments,
  normalizeDirectBrowserArguments,isBrowserTextExport,BROWSER_TEXT_EXPORT_MAX_REQUEST_BYTES} from './browser-schemas.js';
import {APPROVED_BROWSER_DIRECT_BINDINGS} from './browser-direct.generated.js';
import {APPROVED_BROWSER_SCOPED_BINDINGS} from './browser-services.generated.js';
import {normalizeManagedSiteBudgetSettings} from '../../ui/sidebar-tools/background-policy.js';
import {normalizeManagedSiteV3Commit} from './site-budget-v3-policy.js';
import {MANAGED_SITE_BUDGET_CAPABILITY} from '../../platform/host/managed-site-runtime-contract.js';
import {MANAGED_PROXY_DEVELOPMENT_ENABLED,isFixedDevelopmentManagedProxyConfig}
  from '../../platform/chrome/browser-managed-proxy-profiles.js';
import {normalizeManagedProxyConfig} from '../../platform/chrome/browser-managed-proxy-config.js';
const DIRECT_APPROVED_METHODS=new Set(APPROVED_BROWSER_DIRECT_BINDINGS.map(row=>row.operation));
const COMPILED_SERVICE_METHODS=new Set(APPROVED_BROWSER_SCOPED_BINDINGS.map(row=>row.operation));
export const BROWSER_API_VERSION='1.0.0';
export const BROWSER_HOST_PROTOCOL='opendesk.browser.v1';
export const BROWSER_MENU_SELECTION_PROTOCOL='opendesk.browser.menu-selection.v1';
export const BROWSER_MENU_SOURCE_PROTOCOL='opendesk.browser.source-context.v1';
export const BROWSER_MENU_GRANTS_STORE='opendesk.browser.context-menu-grants.v1';
// Per-installed-tool bookmark ownership metadata; never exposed through SDK storage.
export const BOOKMARK_OWNED_STORE_PREFIX='opendesk.browser.bookmarks-owned.v1:';
export const BROWSER_MENU_MATERIALIZED_STORE='opendesk.browser.context-menu-ids.v1';
export const BROWSER_MENU_LAUNCH_STORE='opendesk.browser.menu-launch.v1';
export const BROWSER_MENU_ROOT='opendesk.browser.root';
const shared={apiVersion:BROWSER_API_VERSION,platform:'chrome>=138',timeout:8000,maxRequestBytes:12000,maxResponseBytes:12000};
const USER_GESTURE_OPERATIONS=new Set([
  // Normal installed capabilities reuse their reviewed grant. This set is
  // reserved for trusted foreground actions, sensitive collection and explicit
  // destructive review; a native write alone is not a per-call permission.
  'browser.clipboard.writeText','browser.downloads.text','browser.bookmarks.removeOwned',
  'browser.bookmarks.remove','browser.bookmarks.removeTree','browser.storage.local.clear','browser.scheduler.create',
  'browser.sidePanel.openSelf','browser.network.observe.start',
  'browser.network.observe.export','browser.screenshot.captureVisible',
  'browser.proxy.managed.requestEnable','browser.proxy.managed.requestDisable',
  'browser.cookies.set','browser.cookies.setMany','browser.cookies.remove','browser.cookies.clearSite','browser.cookies.observe.start'
]);
function entry(operation,capability,contexts,chromePermissions,effect,risk,siteScope='none',state='IMPLEMENTED',lifecycle='request'){
  return Object.freeze({...shared,operation,namespace:operation.split('.').slice(0,-1).join('.'),
    maxRequestBytes:isBrowserTextExport(operation)?BROWSER_TEXT_EXPORT_MAX_REQUEST_BYTES:
      operation==='browser.siteBudget.setPolicy'?80000:shared.maxRequestBytes,
    maxResponseBytes:['browser.page.readEnvironment','browser.fingerprint.readback'].includes(operation)?8192:
     ['browser.launch.consume','browser.page.getSelection'].includes(operation)?65536:
     operation==='browser.capabilities.list'?32000:
      ['browser.siteBudget.getStatus','browser.siteBudget.setPolicy','browser.network.request'].includes(operation)?80000:shared.maxResponseBytes,
    implementation:state,supportedContexts:Object.freeze(contexts),requiredCapabilities:Array.isArray(capability)?capability:capability?[capability]:[],
    requiredChromePermissions:chromePermissions,effectClass:effect,riskLevel:risk,siteScope,
    requiresUserGesture:USER_GESTURE_OPERATIONS.has(operation),lifecycle,
    inputSchema:operationSchemas(operation)?.input,outputSchema:operationSchemas(operation)?.output});
}
const tool=['sidebar-tool'],both=['sidebar-tool','page-sdk'];
const MANUAL_BROWSER_OPERATIONS=Object.freeze({
  'browser.capabilities.list':entry('browser.capabilities.list',null,[...both,'app-service'],[],'read','low'),
  'browser.capabilities.getStatus':entry('browser.capabilities.getStatus',null,[...both,'app-service'],[],'read','low'),
  'browser.contextMenu.getStatus':entry('browser.contextMenu.getStatus','browser.contextMenu',tool,['contextMenus'],'read','low','approved-origin'),
  'browser.contextMenu.register':entry('browser.contextMenu.register','browser.contextMenu',tool,['contextMenus'],'write','medium','approved-origin','IMPLEMENTED','tool-install'),
  'browser.contextMenu.unregister':entry('browser.contextMenu.unregister','browser.contextMenu',tool,[],'write','low','approved-origin','IMPLEMENTED','tool-install'),
  'browser.launch.consume':entry('browser.launch.consume','browser.contextMenu',tool,[],'read','high','clicked-document','IMPLEMENTED','single-use-60s'),
  'browser.page.getContext':entry('browser.page.getContext','currentPage.read',tool,[],'read','low','current-page'),
  'browser.page.readEnvironment':entry('browser.page.readEnvironment','browser.page.environment.read',tool,['scripting','webNavigation'],'read','medium','approved-current-document'),
  // Audited high-risk, one current document and per-origin explicit consent.
  'browser.fingerprint.apply':entry('browser.fingerprint.apply',['browser.fingerprint.control','browser.page.environment.read'],tool,['debugger','scripting','webNavigation'],'write','high','approved-current-document','IMPLEMENTED','session'),
  'browser.fingerprint.readback':entry('browser.fingerprint.readback',['browser.fingerprint.control','browser.page.environment.read'],tool,['scripting','webNavigation'],'read','high','owned-fingerprint-session','IMPLEMENTED','session'),
  'browser.fingerprint.restore':entry('browser.fingerprint.restore','browser.fingerprint.control',tool,['debugger','webNavigation'],'write','high','owned-fingerprint-session','IMPLEMENTED','session'),
  'browser.page.getSelection':entry('browser.page.getSelection','browser.contextMenu',tool,[],'read','high','clicked-document'),
  'browser.clipboard.writeText':entry('browser.clipboard.writeText','user.export',tool,[],'write','medium'),
  'browser.downloads.text':entry('browser.downloads.text','user.export',tool,['downloads'],'write','medium'),
  'browser.downloads.download':entry('browser.downloads.download','user.export',tool,['downloads'],'write','high','explicit-url'),
  'browser.downloads.getOwned':entry('browser.downloads.getOwned','user.export',tool,['downloads'],'read','medium','download-ref'),
  'browser.downloads.listOwned':entry('browser.downloads.listOwned','user.export',tool,['downloads'],'read','medium','owned-downloads'),
  'browser.downloads.cancelOwned':entry('browser.downloads.cancelOwned','user.export',tool,['downloads'],'write','high','download-ref'),
  'browser.bookmarks.createOwned':entry('browser.bookmarks.createOwned','browser.bookmarks',tool,['bookmarks'],'write','high','exact-url'),
  'browser.bookmarks.removeOwned':entry('browser.bookmarks.removeOwned','browser.bookmarks',tool,['bookmarks'],'write','high','owned-bookmark'),
  // Full never inherits the existing Owned capability. Chrome's optional
  // bookmarks permission alone is insufficient; the trusted Host checks an
  // independently reviewed, package/epoch-bound Full grant on every request.
  'browser.bookmarks.getTree':entry('browser.bookmarks.getTree','browser.bookmarks.full',tool,['bookmarks'],'read','high','all-bookmarks','IMPLEMENTED','bounded-snapshot'),
  'browser.bookmarks.get':entry('browser.bookmarks.get','browser.bookmarks.full',tool,['bookmarks'],'read','high','all-bookmarks'),
  'browser.bookmarks.search':entry('browser.bookmarks.search','browser.bookmarks.full',tool,['bookmarks'],'read','high','all-bookmarks','IMPLEMENTED','bounded-snapshot'),
  'browser.bookmarks.create':entry('browser.bookmarks.create','browser.bookmarks.full',tool,['bookmarks'],'write','high','all-bookmarks'),
  'browser.bookmarks.update':entry('browser.bookmarks.update','browser.bookmarks.full',tool,['bookmarks'],'write','high','all-bookmarks'),
  'browser.bookmarks.move':entry('browser.bookmarks.move','browser.bookmarks.full',tool,['bookmarks'],'write','high','all-bookmarks'),
  'browser.bookmarks.remove':entry('browser.bookmarks.remove','browser.bookmarks.full',tool,['bookmarks'],'write','high','all-bookmarks'),
  'browser.bookmarks.prepareRemoveTree':entry('browser.bookmarks.prepareRemoveTree','browser.bookmarks.full',tool,['bookmarks'],'read','high','all-bookmarks','IMPLEMENTED','single-use-15s'),
  'browser.bookmarks.removeTree':entry('browser.bookmarks.removeTree','browser.bookmarks.full',tool,['bookmarks'],'write','critical','all-bookmarks','IMPLEMENTED','single-use-15s'),
  'browser.bookmarks.observe.start':entry('browser.bookmarks.observe.start','browser.bookmarks.full',tool,['bookmarks'],'read','high','all-bookmarks','IMPLEMENTED','bounded-session'),
  'browser.bookmarks.observe.read':entry('browser.bookmarks.observe.read','browser.bookmarks.full',tool,['bookmarks'],'read','high','all-bookmarks','IMPLEMENTED','bounded-session'),
  'browser.bookmarks.observe.stop':entry('browser.bookmarks.observe.stop','browser.bookmarks.full',tool,['bookmarks'],'write','low','all-bookmarks','IMPLEMENTED','bounded-session'),
  'browser.siteBudget.getStatus':entry('browser.siteBudget.getStatus',MANAGED_SITE_BUDGET_CAPABILITY,tool,[],'read','medium','installed-policy','IMPLEMENTED','durable-policy'),
  'browser.siteBudget.setPolicy':entry('browser.siteBudget.setPolicy',MANAGED_SITE_BUDGET_CAPABILITY,tool,[],'write','high','installed-policy','IMPLEMENTED','durable-policy'),
  'browser.scheduler.create':entry('browser.scheduler.create','browser.scheduler',tool,['alarms'],'write','high','installed-task-revision','IMPLEMENTED','tool-install'),
  'browser.scheduler.listOwn':entry('browser.scheduler.listOwn','browser.scheduler',tool,['alarms'],'read','medium','owned-schedules','IMPLEMENTED','tool-install'),
  'browser.scheduler.cancelOwn':entry('browser.scheduler.cancelOwn','browser.scheduler',tool,['alarms'],'write','medium','owned-schedules','IMPLEMENTED','tool-install'),
  'browser.storage.local.get':entry('browser.storage.local.get','browser.storage',[...tool,'app-service'],['storage'],'read','low','owned-storage'),
  'browser.storage.local.getQuota':entry('browser.storage.local.getQuota','browser.storage',[...tool,'app-service'],['storage'],'read','low','owned-storage'),
  'browser.storage.local.set':entry('browser.storage.local.set','browser.storage',[...tool,'app-service'],['storage'],'write','medium','owned-storage'),
  'browser.storage.local.remove':entry('browser.storage.local.remove','browser.storage',tool,['storage'],'write','medium','owned-storage'),
  'browser.storage.local.clear':entry('browser.storage.local.clear','browser.storage',tool,['storage'],'write','high','owned-storage'),
  'browser.tabs.activateOwned':entry('browser.tabs.activateOwned','browser.tabs',tool,['tabs','webNavigation'],'write','medium','tab-ref','IMPLEMENTED'),
  'browser.tabs.listOwned':entry('browser.tabs.listOwned','browser.tabs',tool,['tabs','webNavigation'],'read','medium','owned-tabs','IMPLEMENTED'),
  'browser.tabs.pinOwned':entry('browser.tabs.pinOwned','browser.tabs',tool,['tabs','webNavigation'],'write','high','tab-ref','IMPLEMENTED'),
  'browser.tabs.reloadOwned':entry('browser.tabs.reloadOwned','browser.tabs',tool,['tabs','webNavigation'],'write','high','tab-ref','IMPLEMENTED'),
  'browser.tabs.navigateOwned':entry('browser.tabs.navigateOwned','browser.tabs',tool,['tabs','webNavigation'],'write','high','same-origin-owned-tab','IMPLEMENTED'),
  'browser.tabs.removeOwned':entry('browser.tabs.removeOwned','browser.tabs',tool,['tabs','webNavigation'],'write','high','tab-ref','IMPLEMENTED'),
  'browser.sidePanel.openSelf':entry('browser.sidePanel.openSelf','browser.sidePanel',tool,['sidePanel'],'write','medium','user-gesture','IMPLEMENTED'),
  'browser.proxy.managed.getStatus':entry('browser.proxy.managed.getStatus','browser.proxy.managed',tool,['proxy'],'read','high','browser-wide-exclusive','IMPLEMENTED','durable-proxy-owner'),
  'browser.proxy.managed.requestEnable':entry('browser.proxy.managed.requestEnable','browser.proxy.managed',tool,['proxy'],'write','critical','browser-wide-exclusive','IMPLEMENTED','durable-proxy-owner'),
  'browser.proxy.managed.requestDisable':entry('browser.proxy.managed.requestDisable','browser.proxy.managed',tool,['proxy'],'write','critical','browser-wide-exclusive','IMPLEMENTED','durable-proxy-owner'),
  'browser.network.request':entry('browser.network.request','network',tool,[],'write','high','target-origin','IMPLEMENTED'),
  'browser.network.observe.start':entry('browser.network.observe.start','browser.network.observe',tool,['tabs','webNavigation','webRequest'],'read','high','approved-tab','IMPLEMENTED','bounded-session'),
  'browser.network.observe.getStatus':entry('browser.network.observe.getStatus','browser.network.observe',tool,['webRequest'],'read','medium','approved-tab','IMPLEMENTED','bounded-session'),
  'browser.network.observe.stop':entry('browser.network.observe.stop','browser.network.observe',tool,['webRequest'],'write','medium','approved-tab','IMPLEMENTED','bounded-session'),
  'browser.network.observe.export':entry('browser.network.observe.export','browser.network.observe',tool,['webRequest','downloads'],'write','high','approved-tab','IMPLEMENTED','bounded-session'),
  'browser.events.read':entry('browser.events.read','browser.events',tool,[],'read','medium','owned-session','IMPLEMENTED'),
  'browser.events.close':entry('browser.events.close','browser.events',tool,[],'write','low','owned-session','IMPLEMENTED'),
  'browser.screenshot.captureVisible':entry('browser.screenshot.captureVisible','browser.screenshot',tool,['tabs','webNavigation','activeTab','downloads'],'write','high','selected-tab','IMPLEMENTED'),
  'browser.operations.getStatus':entry('browser.operations.getStatus','browser.operations',tool,[],'read','low','owned-operation','IMPLEMENTED'),
  'browser.cookies.get':entry('browser.cookies.get','browser.cookies.read',tool,['cookies'],'read','high','approved-cookie-site'),
  'browser.cookies.getAll':entry('browser.cookies.getAll','browser.cookies.read',tool,['cookies'],'read','high','approved-cookie-site'),
  'browser.cookies.getAllPage':entry('browser.cookies.getAllPage','browser.cookies.read',tool,['cookies'],'read','high','approved-cookie-site'),
  'browser.cookies.set':entry('browser.cookies.set','browser.cookies.write',tool,['cookies'],'write','high','approved-cookie-site'),
  'browser.cookies.setMany':entry('browser.cookies.setMany','browser.cookies.write',tool,['cookies'],'write','high','approved-cookie-site'),
  'browser.cookies.remove':entry('browser.cookies.remove','browser.cookies.write',tool,['cookies'],'write','high','approved-cookie-site'),
  'browser.cookies.clearSite':entry('browser.cookies.clearSite','browser.cookies.clear',tool,['cookies'],'write','high','approved-cookie-host-only'),
  'browser.cookies.getCurrentStore':entry('browser.cookies.getCurrentStore','browser.cookies.read',tool,['cookies'],'read','high','approved-cookie-site'),
  'browser.cookies.getPartitionKey':entry('browser.cookies.getPartitionKey','browser.cookies.read',tool,['cookies'],'read','high','approved-cookie-site'),
  'browser.cookies.observe.start':entry('browser.cookies.observe.start','browser.cookies.observe',tool,['cookies'],'read','high','approved-cookie-site','IMPLEMENTED','bounded-session'),
  'browser.cookies.observe.getStatus':entry('browser.cookies.observe.getStatus','browser.cookies.observe',tool,['cookies'],'read','high','approved-cookie-site','IMPLEMENTED','bounded-session'),
  'browser.cookies.observe.read':entry('browser.cookies.observe.read','browser.cookies.observe',tool,['cookies'],'read','high','approved-cookie-site','IMPLEMENTED','bounded-session'),
  'browser.cookies.observe.stop':entry('browser.cookies.observe.stop','browser.cookies.observe',tool,['cookies'],'write','high','approved-cookie-site','IMPLEMENTED','bounded-session'),
  'browser.operations.cancel':entry('browser.operations.cancel','browser.operations',tool,[],'write','medium','owned-operation','IMPLEMENTED')
});
// Compile the approved SCOPED and EXISTING_SERVICE metadata, never a native
// Chrome route. The original namespace Host/Driver retains all scoped authority.
export function deriveBrowserScopedOperations(rows=APPROVED_BROWSER_SCOPED_BINDINGS){
  return Object.fromEntries(rows.map(row=>{
    if(Object.hasOwn(MANUAL_BROWSER_OPERATIONS,row.operation)||
       row.mode!=='TRUSTED_SERVICE'||
       !['SCOPED','EXISTING_SERVICE'].includes(row.mappingKind)||
       !['read','write'].includes(row.effectClass)||
       row.siteScope==='none'||!row.siteScope||
       !Array.isArray(row.requiredCapabilities)||!Array.isArray(row.requiredChromePermissions)||
       !Array.isArray(row.supportedContexts)||row.supportedContexts.length!==1||
       row.supportedContexts[0]!=='sidebar-tool'||typeof row.requiresUserGesture!=='boolean'||
       row.inputSchema?.type!=='object'||row.inputSchema.additionalProperties!==false||
       !row.outputSchema)
      throw fail('E_CONTRACT','Invalid generated trusted-service Browser registration');
    return [row.operation,Object.freeze({...shared,operation:row.operation,
      namespace:row.operation.split('.').slice(0,-1).join('.'),
      maxRequestBytes:row.maxRequestBytes,maxResponseBytes:row.maxResponseBytes,
      implementation:'IMPLEMENTED',supportedContexts:Object.freeze([...row.supportedContexts]),
      requiredCapabilities:Object.freeze([...row.requiredCapabilities]),
      requiredChromePermissions:Object.freeze([...row.requiredChromePermissions]),
      effectClass:row.effectClass,riskLevel:row.riskLevel,siteScope:row.siteScope,
      requiresUserGesture:row.requiresUserGesture,lifecycle:row.lifecycle,
      inputSchema:row.inputSchema,outputSchema:row.outputSchema
    })];
  }));
}
// Ordinary DIRECT methods are built from the approved Chromium/SDK matrix.
// An additional safe DIRECT method now needs no manually maintained Registry
// entry, Schema table case, SDK wrapper, Host branch or Chrome call adapter.
export function deriveBrowserDirectOperations(rows=APPROVED_BROWSER_DIRECT_BINDINGS){
  return Object.fromEntries(rows.map(row=>{
  if(Object.hasOwn(MANUAL_BROWSER_OPERATIONS,row.operation)||row.mode!=='DIRECT'||
     row.siteScope!=='none'||row.effectClass!=='read'||row.requiresUserGesture||
     !Array.isArray(row.requiredCapabilities)||!Array.isArray(row.requiredChromePermissions)||
     !Array.isArray(row.supportedContexts)||row.supportedContexts.length!==1||
     row.supportedContexts[0]!=='sidebar-tool')
    throw fail('E_CONTRACT','Invalid generated Browser DIRECT registration');
  return [row.operation,Object.freeze({...shared,operation:row.operation,
    namespace:row.operation.split('.').slice(0,-1).join('.'),
    maxRequestBytes:row.maxRequestBytes,maxResponseBytes:row.maxResponseBytes,
    implementation:'IMPLEMENTED',supportedContexts:Object.freeze([...row.supportedContexts]),
    requiredCapabilities:Object.freeze([...row.requiredCapabilities]),
    requiredChromePermissions:Object.freeze([...row.requiredChromePermissions]),
    effectClass:'read',riskLevel:row.riskLevel,siteScope:'none',requiresUserGesture:false,
    lifecycle:row.lifecycle,compiledNativeApi:row.nativeApi,
     inputSchema:row.inputSchema,outputSchema:row.outputSchema
  })];
  }));
}
export const BROWSER_OPERATIONS=Object.freeze({
  ...MANUAL_BROWSER_OPERATIONS,...deriveBrowserScopedOperations(),...deriveBrowserDirectOperations()
});
assertBrowserSchemaCoverage(BROWSER_OPERATIONS);
export function browserOperation(name){return Object.hasOwn(BROWSER_OPERATIONS,name)?BROWSER_OPERATIONS[name]:null;}
export function browserCapabilityList(context='sidebar-tool'){
  return Object.values(BROWSER_OPERATIONS).map(op=>({
    ...op,implementation:op.implementation,
    exposure:!op.supportedContexts.includes(context)||op.implementation==='NOT_EXPOSED'?'not-exposed':
      op.implementation==='HOST_ONLY'?'host-only':
      op.implementation==='PLANNED'?'planned':'declared'
  }));
}
export function deniedBrowserStatus(operation,context='page-sdk'){
  const op=browserOperation(operation);
  if(!op)return {operation,apiVersion:BROWSER_API_VERSION,implementation:'UNSUPPORTED',exposure:'not-exposed',platform:'unknown',callableNow:false,reasonCode:'E_SERVICE_UNSUPPORTED',nextAction:null};
  return {operation,apiVersion:BROWSER_API_VERSION,implementation:op.implementation.toLowerCase().replaceAll('_','-'),
    exposure:op.supportedContexts.includes(context)?'declared':'not-exposed',
    platform:'supported',authorization:{tool:'not-applicable',browser:'not-checked',site:'not-checked'},
    callableNow:false,nextAction:null,reasonCode:'E_CONTEXT'};
}
function approvedHttpUrl(value){
 if(typeof value!=='string'||!value||value.trim()!==value||new TextEncoder().encode(value).length>2048)throw fail('E_SCHEMA','Invalid HTTP URL');
 let url;try{url=new URL(value)}catch{throw fail('E_SCHEMA','Invalid HTTP URL')}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.href.length>2048)throw fail('E_SCHEMA','Only credential-free HTTP(S) URLs');
 return url.href;
}
export function normalizeBrowserOperation(operation,args={}){
  if(!browserOperation(operation))throw fail('E_SERVICE_UNSUPPORTED','Unknown Browser SDK operation');
  switch(operation){
    case 'browser.clipboard.writeText':
    case 'browser.downloads.text': return validateExportArguments(operation,args);
    case 'browser.downloads.download':{
      fields(args,['url','filename','saveAs'],['url']);
      const url=approvedHttpUrl(args.url);
      if(args.filename!==undefined){
        if(typeof args.filename!=='string'||args.filename.length<1||args.filename.length>150||
           args.filename.startsWith('.')||args.filename.startsWith('/')||args.filename.includes('\\')||
           args.filename.split('/').some(part=>!part||part==='.'||part==='..'||part.startsWith('.'))||
           /[\u0000-\u001f\u007f:*?"<>|]/.test(args.filename))
          throw fail('E_SCHEMA','Unsafe relative download filename');
      }
      if(args.saveAs!==undefined&&typeof args.saveAs!=='boolean')throw fail('E_SCHEMA');
      return {url,...(args.filename!==undefined?{filename:args.filename}:{}),
        ...(args.saveAs!==undefined?{saveAs:args.saveAs}:{})};
    }
    case 'browser.downloads.getOwned':
    case 'browser.downloads.cancelOwned':
      fields(args,['downloadRef'],['downloadRef']);
      if(typeof args.downloadRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.downloadRef))
        throw fail('E_SCHEMA','Owned downloadRef required');
      return {downloadRef:args.downloadRef};
    case 'browser.downloads.listOwned':
      fields(args,['cursor','limit']);
      if(args.cursor!==undefined&&(typeof args.cursor!=='string'||
          !/^[A-Za-z0-9_-]{16,160}$/.test(args.cursor))||
         args.limit!==undefined&&(!Number.isSafeInteger(args.limit)||args.limit<1||args.limit>50))
        throw fail('E_SCHEMA','Invalid owned download cursor or limit');
      return {cursor:args.cursor,limit:args.limit??20};
    case 'browser.bookmarks.createOwned':{
      fields(args,['url','title','parentRef'],['url']);
      const url=approvedHttpUrl(args.url);
      if(args.title!==undefined&&(typeof args.title!=='string'||!args.title.trim()||
        args.title.length>256||/[\u0000-\u001f\u007f]/.test(args.title)))
        throw fail('E_SCHEMA','Invalid bookmark title');
      if(args.parentRef!==undefined&&(typeof args.parentRef!=='string'||
        !/^[A-Za-z0-9_-]{16,160}$/.test(args.parentRef)))
        throw fail('E_SCHEMA','Invalid opaque parent BookmarkRef');
      return {url,...(args.title!==undefined?{title:args.title}:{}),
        ...(args.parentRef!==undefined?{parentRef:args.parentRef}:{})};
    }
    case 'browser.bookmarks.getTree':
    case 'browser.bookmarks.get':
    case 'browser.bookmarks.search':
    case 'browser.bookmarks.create':
    case 'browser.bookmarks.update':
    case 'browser.bookmarks.move':
    case 'browser.bookmarks.remove':
    case 'browser.bookmarks.prepareRemoveTree':
    case 'browser.bookmarks.removeTree':
    case 'browser.bookmarks.observe.start':
    case 'browser.bookmarks.observe.read':
    case 'browser.bookmarks.observe.stop':{
      // Full is an explicitly approved, bounded SCOPED service (not DIRECT).
      // Reuse the strict JSON-Schema argument validator without exposing native
      // method names or adding an independently maintained wrapper.
      const normalized=normalizeDirectBrowserArguments(operation,args);
      for(const url of [normalized.url,normalized?.changes?.url,normalized?.sourcePage?.url]){
        if(url!==undefined&&approvedHttpUrl(url)!==url)
          throw fail('E_SCHEMA','Bookmark URL must be canonical, credential-free HTTP(S)');
      }
      if(new TextEncoder().encode(JSON.stringify(normalized)).byteLength>shared.maxRequestBytes)
        throw fail('E_LIMIT','Full Bookmark request exceeds IPC budget');
      return normalized;
    }
    case 'browser.bookmarks.removeOwned':
      fields(args,['bookmarkRef'],['bookmarkRef']);
      if(typeof args.bookmarkRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.bookmarkRef))
        throw fail('E_SCHEMA','Invalid owned BookmarkRef');
      return {bookmarkRef:args.bookmarkRef};
    case 'browser.siteBudget.getStatus':fields(args,[]);return {};
    case 'browser.siteBudget.setPolicy':{
      if(!Object.hasOwn(args,'expectedRev'))throw fail('E_SCHEMA','预算策略必须指定 expectedRev');
      if(Object.hasOwn(args,'desiredPolicy'))return normalizeManagedSiteV3Commit(args);
      const settings=normalizeManagedSiteBudgetSettings(args);
      return {...settings,expectedRev:args.expectedRev};
    }
    case 'browser.scheduler.create':{
      const service=Object.hasOwn(args,'service');
      if(service){
        fields(args,['service','schedule'],['service','schedule']);
        if(args.service!=='background')throw fail('E_SCHEMA','Only background app service scheduling is supported');
      }else fields(args,['taskId','revision','schedule'],['taskId','revision','schedule']);
      if(!service&&(typeof args.taskId!=='string'||!args.taskId||args.taskId.length>128||
         typeof args.revision!=='string'||!/^[1-9][0-9]{0,15}$/.test(args.revision)||
         !Number.isSafeInteger(Number(args.revision))))throw fail('E_SCHEMA','Fixed installed task Revision required');
      fields(args.schedule,['kind','expression'],['kind','expression']);
      if(!['interval','once','daily','weekly'].includes(args.schedule.kind)||
         typeof args.schedule.expression!=='string'||!args.schedule.expression||
         args.schedule.expression.length>256)throw fail('E_SCHEMA','Invalid bounded schedule expression');
      return service?{service:'background',schedule:{...args.schedule}}:
        {taskId:args.taskId,revision:args.revision,schedule:{...args.schedule}};
    }
    case 'browser.scheduler.listOwn':fields(args,[]);return {};
    case 'browser.scheduler.cancelOwn':
      fields(args,['scheduleRef'],['scheduleRef']);
      if(typeof args.scheduleRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.scheduleRef))
        throw fail('E_SCHEMA','Opaque owned scheduleRef required');
      return {scheduleRef:args.scheduleRef};
    case 'browser.storage.local.getQuota':
      fields(args,[]);return {};
    case 'browser.storage.local.get':
    case 'browser.storage.local.remove':{
      fields(args,['keys'],operation==='browser.storage.local.remove'?['keys']:[]);
      if(args.keys!==undefined&&(!Array.isArray(args.keys)||args.keys.length>100||
         args.keys.some(key=>typeof key!=='string'||!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(key)||
           ['__proto__','constructor','prototype'].includes(key))||
         new Set(args.keys).size!==args.keys.length))
        throw fail('E_SCHEMA','Invalid or duplicate tool storage keys');
      return args.keys===undefined?{}:{keys:[...args.keys]};
    }
    case 'browser.storage.local.set':{
      fields(args,['items'],['items']);
      const items=args.items;
      if(!items||typeof items!=='object'||Array.isArray(items)||
         ![Object.prototype,null].includes(Object.getPrototypeOf(items))||
         Object.keys(items).length>100)
        throw fail('E_SCHEMA','Expected a bounded tool-storage item object');
      const normalized={};
      for(const [key,value] of Object.entries(items)){
        if(!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(key)||
           ['__proto__','constructor','prototype'].includes(key)||value===undefined)
          throw fail('E_SCHEMA','Invalid tool storage key or value');
        jsonValue(value);
        normalized[key]=value;
      }
      return {items:normalized};
    }
    case 'browser.storage.local.clear':
      fields(args,['confirm'],['confirm']);
      if(args.confirm!==true)throw fail('E_SCHEMA','Explicit tool-only clear confirmation required');
      return {confirm:true};
    case 'browser.fingerprint.apply': {
      fields(args,['tabRef','documentRef','config'],['tabRef','documentRef','config']);
      if(![args.tabRef,args.documentRef].every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16,160}$/.test(v)))
        throw fail('E_SCHEMA','Opaque current-page references required');
      const choices={ua:['native','windows','mac','linux'],lang:['system','zh-CN','en-US','de-DE','ja-JP'],
        tz:['system','Asia/Shanghai','America/New_York','Europe/Berlin','Asia/Tokyo'],
        geo:['off','nyc','berlin','tokyo'],viewport:['native','desktop','mobile']};
      if(!args.config||typeof args.config!=='object'||Array.isArray(args.config)||
        Object.keys(args.config).sort().join(',')!==Object.keys(choices).sort().join(',')||
        Object.keys(choices).some(key=>!choices[key].includes(args.config[key])))
        throw fail('E_SCHEMA','Unapproved fingerprint configuration');
      return {tabRef:args.tabRef,documentRef:args.documentRef,config:{...args.config}};
    }
    case 'browser.fingerprint.readback':
      fields(args,['sessionRef','documentRef','mode'],['sessionRef','documentRef','mode']);
      if(![args.sessionRef,args.documentRef].every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16,160}$/.test(v))||
         !['applied','restore'].includes(args.mode))throw fail('E_SCHEMA');
      return {...args};
    case 'browser.fingerprint.restore':
      fields(args,['sessionRef','documentRef'],['sessionRef','documentRef']);
      if(![args.sessionRef,args.documentRef].every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16,160}$/.test(v)))
        throw fail('E_SCHEMA');
      return {...args};
    case 'browser.page.readEnvironment':
      fields(args,['tabRef','documentRef'],['tabRef','documentRef']);
      if(![args.tabRef,args.documentRef].every(value=>typeof value==='string'&&/^[A-Za-z0-9_-]{16,160}$/.test(value)))throw fail('E_SCHEMA','Opaque current-page document references required');
      return {tabRef:args.tabRef,documentRef:args.documentRef};
    case 'browser.capabilities.list': case 'browser.contextMenu.getStatus':
    case 'browser.contextMenu.unregister': case 'browser.launch.consume':
    case 'browser.page.getContext': case 'browser.page.getSelection':
      fields(args,[]);break;
    case 'browser.capabilities.getStatus':
      fields(args,['operation','url'],['operation']);
      if(args.url!==undefined)approvedHttpUrl(args.url);
      if(typeof args.operation!=='string'||!/^browser\.[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*)*$/.test(args.operation))throw fail('E_SCHEMA','Invalid capability name');
      break;
    case 'browser.tabs.create':
      fields(args,['url'],['url']);return {url:approvedHttpUrl(args.url)};
    case 'browser.tabs.activateOwned':
    case 'browser.tabs.getOwned':
    case 'browser.tabs.reloadOwned':
    case 'browser.tabs.removeOwned':
      fields(args,['tabRef'],['tabRef']);
      if(typeof args.tabRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.tabRef))throw fail('E_SCHEMA','Invalid tab reference');
      return {tabRef:args.tabRef};
    case 'browser.tabs.navigateOwned':{
      fields(args,['tabRef','url'],['tabRef','url']);
      if(typeof args.tabRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.tabRef))
        throw fail('E_SCHEMA','Authorized exact TabRef required');
      return {tabRef:args.tabRef,url:approvedHttpUrl(args.url)};
    }
    case 'browser.tabs.pinOwned':
      fields(args,['tabRef','pinned'],['tabRef','pinned']);
      if(typeof args.tabRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.tabRef)||
         typeof args.pinned!=='boolean')throw fail('E_SCHEMA','Owned TabRef and pinned boolean required');
      return {tabRef:args.tabRef,pinned:args.pinned};
    case 'browser.tabs.listOwned':fields(args,[]);break;
    case 'browser.sidePanel.openSelf':fields(args,[]);break;
    case 'browser.proxy.managed.getStatus':fields(args,[]);return {};
    case 'browser.proxy.managed.requestEnable':
    case 'browser.proxy.managed.requestDisable':{
      const checked=normalizeDirectBrowserArguments(operation,args);
      // Syntax admission is not profile approval. The existing trusted Host
      // and Driver still check the installed hash, one-use intent and Chrome.
      const normalize=config=>MANAGED_PROXY_DEVELOPMENT_ENABLED&&isFixedDevelopmentManagedProxyConfig(config)
        ?config:normalizeManagedProxyConfig(config);
      return {...(checked.config?{config:normalize(checked.config)}:{}),...(checked.ifCurrent?{ifCurrent:{...checked.ifCurrent,
        activeConfig:checked.ifCurrent.activeConfig===null?null:normalize(checked.ifCurrent.activeConfig)}}:{})};
    }
    case 'browser.network.request': {
      fields(args,['method','url','data','config'],['method','url']);
      if(!['GET','POST','PUT','DELETE'].includes(args.method))throw fail('E_SCHEMA','Unsupported HTTP method');
      const url=approvedHttpUrl(args.url);
      if(args.data!==undefined&&!['POST','PUT'].includes(args.method))throw fail('E_SCHEMA','Body not permitted for this HTTP method');
      if(args.config!==undefined)fields(args.config,['timeout','responseType','headers']);
      const config=normalizeConfig(args.config??{});
      if(args.data!==undefined)jsonValue(args.data);
      const normalized={method:args.method,url,config,...(args.data===undefined?{}:{data:args.data})};
      if(new TextEncoder().encode(JSON.stringify(normalized)).length>12000)throw fail('E_LIMIT','HTTP payload budget exceeded');
      return normalized;
    }
    case 'browser.screenshot.captureVisible':
      fields(args,['tabRef'],['tabRef']);
      if(typeof args.tabRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.tabRef))
        throw fail('E_SCHEMA','Authorized exact TabRef required');
      break;
    case 'browser.network.observe.start':{
      fields(args,['tabRef','origins','durationMs','maxEvents','maxBufferedBytes'],['tabRef','origins']);
      if(typeof args.tabRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.tabRef))
        throw fail('E_SCHEMA','Authorized tabRef required');
      if(!Array.isArray(args.origins)||args.origins.length!==1)
        throw fail('E_SCHEMA','Exactly one HTTP Origin is allowed');
      const verified=approvedHttpUrl(args.origins[0]);
      const origin=new URL(verified).origin;
      // URL.href inserts a slash for bare origins. Compare against the true
      // URL.origin, without permitting path, query or embedded credentials.
      if(args.origins[0]!==origin)
        throw fail('E_SCHEMA','Only exact Origin, no path, query or credentials');
      for(const [key,min,max] of [['durationMs',1,30000],['maxEvents',1,500],
        ['maxBufferedBytes',1024,524288]]){
        if(args[key]!==undefined&&(!Number.isSafeInteger(args[key])||args[key]<min||args[key]>max))
          throw fail('E_SCHEMA','Invalid '+key);
      }
      return {tabRef:args.tabRef,origins:[origin],durationMs:args.durationMs??30000,
        maxEvents:args.maxEvents??500,maxBufferedBytes:args.maxBufferedBytes??524288};
    }
    case 'browser.network.observe.getStatus':
    case 'browser.network.observe.stop':
      fields(args,['observationId'],['observationId']);
      if(typeof args.observationId!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.observationId))
        throw fail('E_SCHEMA','Invalid observation reference');
      break;
    case 'browser.network.observe.export':
      fields(args,['observationId','format'],['observationId','format']);
      if(typeof args.observationId!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.observationId)||
        args.format!=='json')throw fail('E_SCHEMA','Only owned JSON export allowed');
      break;
    case 'browser.events.read':
      fields(args,['sessionRef','cursor','limit'],['sessionRef']);
      if(typeof args.sessionRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.sessionRef)||
         (args.cursor!==undefined&&(typeof args.cursor!=='string'||!/^\d{1,10}$/.test(args.cursor)))||
         (args.limit!==undefined&&(!Number.isSafeInteger(args.limit)||args.limit<1||args.limit>100)))
         throw fail('E_SCHEMA','Invalid event cursor or limit');
      return {sessionRef:args.sessionRef,cursor:args.cursor??'0',limit:args.limit??50};
    case 'browser.operations.getStatus':
    case 'browser.operations.cancel':
      fields(args,['operationId'],['operationId']);
      if(typeof args.operationId!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.operationId))
        throw fail('E_SCHEMA','Owned operation reference required');
      break;
    case 'browser.events.close':
      fields(args,['sessionRef'],['sessionRef']);
      if(typeof args.sessionRef!=='string'||!/^[A-Za-z0-9_-]{16,160}$/.test(args.sessionRef))
        throw fail('E_SCHEMA','Invalid event session reference');
      break;

    case 'browser.cookies.getAllPage':{
      fields(args,['url','name','storeId','partitionKey','includeValues','scope','cursor','limit'],['url']);
      const {cursor,limit,scope,...query}=args;
      if(scope!==undefined&&scope!=='site-exact-host')throw fail('E_SCHEMA','Invalid Cookie listing scope');
      if(cursor!==undefined&&(typeof cursor!=='string'||! /^[a-f0-9]{64}:[1-9]\d{0,4}$/.test(cursor)))throw fail('E_SCHEMA');
      if(limit!==undefined&&(!Number.isSafeInteger(limit)||limit<1||limit>50))throw fail('E_SCHEMA');
      return {...normalizeBrowserOperation('browser.cookies.getAll',query),
        ...(scope?{scope}:{}),...(cursor!==undefined?{cursor}:{}),...(limit!==undefined?{limit}:{})};
    }
    case 'browser.cookies.setMany':{
      fields(args,['url','cookies','skipConflicts'],['url','cookies']);
      if(args.skipConflicts!==undefined&&args.skipConflicts!==true)throw fail('E_SCHEMA');
      const url=approvedHttpUrl(args.url);
      if(!Array.isArray(args.cookies)||args.cookies.length<1||args.cookies.length>50)
        throw fail('E_SCHEMA','Cookie batch requires 1–50 entries');
      const rowFields=Object.keys(BROWSER_OPERATIONS['browser.cookies.set'].inputSchema.properties)
        .filter(key=>key!=='url');
      const cookies=Array.from(args.cookies,row=>{
        fields(row,rowFields,['name','value']);
        const {url:_url,...cookie}=normalizeBrowserOperation('browser.cookies.set',{url,...row});
        return cookie;
      });
      if(args.skipConflicts&&cookies.some(row=>row.ifAbsent!==true))throw fail('E_SCHEMA');
      const out={url,cookies,...(args.skipConflicts?{skipConflicts:true}:{})};
      if(new TextEncoder().encode(JSON.stringify(out)).byteLength>shared.maxRequestBytes)
        throw fail('E_LIMIT','Cookie batch exceeds IPC budget');
      return structuredClone(out);
    }
    case 'browser.cookies.get':
    case 'browser.cookies.getAll':
    case 'browser.cookies.set':
    case 'browser.cookies.remove':
    case 'browser.cookies.clearSite':
    case 'browser.cookies.getCurrentStore':
    case 'browser.cookies.getPartitionKey':
    case 'browser.cookies.observe.start':
    case 'browser.cookies.observe.getStatus':
    case 'browser.cookies.observe.read':
    case 'browser.cookies.observe.stop':{
      const tail=operation.slice('browser.cookies.'.length);
      const sessionOp=tail.startsWith('observe.')&&tail!=='observe.start';
      const allowed=sessionOp?['url','sessionRef','cursor','limit']:
        tail==='observe.start'?['url','durationMs','maxEvents']:
        tail==='set'?['url','name','value','domain','path','secure','httpOnly','sameSite','expirationDate','storeId','partitionKey','ifAbsent']:
        tail==='remove'?['url','name','domain','path','storeId','partitionKey']:
        tail==='clearSite'?['url','storeId','partitionKey','scope','preview','previewRef','expectedCount','maxCookies']:
        tail==='get'?['url','name','domain','path','storeId','partitionKey','includeValues']:
        tail==='getAll'?['url','name','storeId','partitionKey','includeValues']:
          ['url','storeId','partitionKey'];
      fields(args,allowed,['url',...(sessionOp?['sessionRef']:[]),
        ...(tail==='set'?['name','value']:tail==='remove'?['name','domain','path']:tail==='get'?['name']:[])]);
      const url=approvedHttpUrl(args.url),out={...args,url};
      if(['get','set','remove'].includes(tail)&&
        (typeof args.name!=='string'||!args.name||args.name.length>256||/[;=\s\x00-\x1f\x7f]/.test(args.name)))
        throw fail('E_SCHEMA','Invalid Cookie name');
      if(tail==='getAll'&&args.name!==undefined&&
        (typeof args.name!=='string'||!args.name||args.name.length>256))throw fail('E_SCHEMA');
      if(args.storeId!==undefined&&(typeof args.storeId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(args.storeId)))
        throw fail('E_SCHEMA','Invalid Cookie store');
      if(args.partitionKey!==undefined){
        fields(args.partitionKey,['topLevelSite','hasCrossSiteAncestor'],['topLevelSite']);
        const site=approvedHttpUrl(args.partitionKey.topLevelSite);
        // Chrome partitions are schemeful sites, not HTTPS-only identifiers.
        // Store and partition authority is still checked by the trusted Host.
        if(new URL(site).origin!==args.partitionKey.topLevelSite||
          args.partitionKey.hasCrossSiteAncestor!==undefined&&typeof args.partitionKey.hasCrossSiteAncestor!=='boolean')
          throw fail('E_SCHEMA','Invalid Cookie partition');
      }
      if(args.includeValues!==undefined&&typeof args.includeValues!=='boolean')throw fail('E_SCHEMA');
      if(tail==='set'){
        if(args.ifAbsent!==undefined&&typeof args.ifAbsent!=='boolean'||
           args.ifAbsent===true&&args.path===undefined)
          throw fail('E_SCHEMA','ifAbsent requires an explicit Cookie path');
        if(typeof args.value!=='string'||new TextEncoder().encode(args.value).length>4096)
          throw fail('E_SCHEMA','Invalid Cookie value');
        if(args.domain!==undefined&&(typeof args.domain!=='string'||args.domain.replace(/^\./,'').toLowerCase()!==new URL(url).hostname))
          throw fail('E_COOKIE_SCOPE','Cookie domain cannot expand site authorization');
        if(args.path!==undefined&&(typeof args.path!=='string'||!args.path.startsWith('/')||args.path.length>512||
          /[\r\n;]/.test(args.path)))throw fail('E_SCHEMA','Invalid Cookie path');
        for(const flag of ['secure','httpOnly'])if(args[flag]!==undefined&&typeof args[flag]!=='boolean')throw fail('E_SCHEMA');
        if(args.sameSite!==undefined&&!['unspecified','lax','strict','no_restriction'].includes(args.sameSite))throw fail('E_SCHEMA');
        if(args.expirationDate!==undefined&&(!Number.isFinite(args.expirationDate)||args.expirationDate<=0||args.expirationDate>253402300799))
          throw fail('E_SCHEMA');
        const https=new URL(url).protocol==='https:';
        if(args.secure&&!https||args.sameSite==='no_restriction'&&(!https||args.secure!==true)||
          args.name.startsWith('__Secure-')&&(!https||args.secure!==true)||
          args.name.startsWith('__Host-')&&(!https||args.secure!==true||args.domain!==undefined||args.path!=='/'))
          throw fail('E_COOKIE_SCOPE','Invalid secure Cookie attributes');
      }
      if(tail==='get'&&(args.domain!==undefined||args.path!==undefined)){
        if(typeof args.domain!=='string'||args.domain.length>253||
          typeof args.path!=='string'||!args.path.startsWith('/')||args.path.length>512)
          throw fail('E_SCHEMA','Exact Cookie identity requires both domain and path');
      }
      if(tail==='remove'){
        if(typeof args.domain!=='string'||args.domain.replace(/^\./,'').toLowerCase()!==new URL(url).hostname||
          typeof args.path!=='string'||!args.path.startsWith('/')||args.path.length>512)
          throw fail('E_COOKIE_SCOPE','Exact Cookie domain and path required');
      }
      if(tail==='clearSite'){
        if(args.scope!==undefined&&(args.scope!=='site-exact-host'||args.partitionKey!==undefined))
          throw fail('E_SCHEMA','Invalid Cookie clear scope');
        if(args.preview!==undefined&&typeof args.preview!=='boolean')throw fail('E_SCHEMA');
        if(args.previewRef!==undefined&&
          (typeof args.previewRef!=='string'||!/^[0-9a-f-]{36}$/i.test(args.previewRef)))
          throw fail('E_SCHEMA','Clear previewRef must be an opaque Host receipt');
        if(args.expectedCount!==undefined&&(!Number.isSafeInteger(args.expectedCount)||args.expectedCount<0||args.expectedCount>50))
          throw fail('E_SCHEMA');
        if(args.maxCookies!==undefined&&(!Number.isSafeInteger(args.maxCookies)||args.maxCookies<1||args.maxCookies>50))
          throw fail('E_SCHEMA');
        if(args.preview!==true&&(args.expectedCount===undefined||args.previewRef===undefined))
          throw fail('E_SCHEMA','Clear requires the exact unexpired previewRef and expectedCount');
        if(args.preview===true&&(args.expectedCount!==undefined||args.previewRef!==undefined))
          throw fail('E_SCHEMA','Preview cannot import a previous approval');
      }
      if(tail==='observe.start'){
        if(args.durationMs!==undefined&&(!Number.isSafeInteger(args.durationMs)||args.durationMs<1000||args.durationMs>30000)||
          args.maxEvents!==undefined&&(!Number.isSafeInteger(args.maxEvents)||args.maxEvents<1||args.maxEvents>50))
          throw fail('E_SCHEMA');
      }
      if(sessionOp){
        if(typeof args.sessionRef!=='string'||!/^[0-9a-f-]{36}$/i.test(args.sessionRef))throw fail('E_SCHEMA');
        if(args.cursor!==undefined&&(typeof args.cursor!=='string'||!/^(0|[1-9][0-9]{0,9})$/.test(args.cursor))||
          args.limit!==undefined&&(!Number.isSafeInteger(args.limit)||args.limit<1||args.limit>50))
          throw fail('E_SCHEMA');
      }
      return out;
    }
    case 'browser.contextMenu.register':
      fields(args,['actionIds'],['actionIds']);
      if(!Array.isArray(args.actionIds)||!args.actionIds.length||args.actionIds.length>3||
         new Set(args.actionIds).size!==args.actionIds.length||
         !args.actionIds.every(id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,39}$/.test(id)))
         throw fail('E_SCHEMA','Invalid context menu action IDs');
      break;
    default:
      if(DIRECT_APPROVED_METHODS.has(operation)||COMPILED_SERVICE_METHODS.has(operation)){
        const normalized=normalizeDirectBrowserArguments(operation,args);
        if(new TextEncoder().encode(JSON.stringify(normalized)).byteLength>
           browserOperation(operation).maxRequestBytes)
          throw fail('E_LIMIT','Native DIRECT request exceeds the approved limit');
        return normalized;
      }
      throw fail('E_SERVICE_UNSUPPORTED','This Browser SDK operation is not executable');
  }
  return args;
}
