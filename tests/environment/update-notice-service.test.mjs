import test from 'node:test';
import assert from 'node:assert/strict';
import {installUpdateNoticeService} from '../../src/platform/chrome/update-notice-service.js';
import {UPDATE_NOTICE_PROTOCOL,UPDATE_NOTICE_STORE,NOTICE_DAY_MS}
  from '../../src/platform/chrome/update-notice-state.js';
import {readFile} from 'node:fs/promises';
import {SIDEBAR_TOOL_STORE,sidebarToolPackageHash,validateSidebarToolPackage}
  from '../../src/ui/sidebar-tools/package.js';
import {MARKET_PROVENANCE_STORE,MARKET_OPERATIONS_STORE}
  from '../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_ENABLE_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {READING_TOC_SITE_STORE} from '../../projects/reading-toc/trusted/policy.js';

const extensionId='a'.repeat(32);
const origin='https://chatgpt.com';
const pageUrl=origin+'/';
const source=(tabId=41)=>({id:extensionId,url:pageUrl,frameId:0,
  documentId:'doc-'+tabId+'-aaaaaaaaaaaaaaaaaaaa',
  tab:{id:tabId,active:true,incognito:false,url:pageUrl}});
function event(){
  const listeners=new Set();
  return {addListener(fn){listeners.add(fn);},removeListener(fn){listeners.delete(fn);},
    emit(...args){for(const fn of listeners)fn(...args);}};
}
async function fixture({provenance=true,capabilities=[],toolId='prompt-shortcuts',
  savedNotice=null,activeToolIds=null,online=false,sourceProof=true}={}){
  // Use real reviewed legacy page.toc / current page.prompts packages:
  // the package is validated and its ACTUAL installed digest is used as provenance.
  const packagePath=toolId==='reading-toc'?'../fixtures/reading-toc-reviewed-1.0.15.opendesk-tool.json':
    '../../projects/'+toolId+'/'+toolId+'.opendesk-tool.json';
  const bytes=await readFile(new URL(packagePath,import.meta.url));
  const tool=validateSidebarToolPackage(JSON.parse(bytes.toString('utf8')));
  const sha256=await sidebarToolPackageHash(tool);
  const newVersion=tool.version.split('.').map((item,index)=>index===2?String(Number(item)+1):item).join('.');
  const release={id:'opendesk/'+tool.id,toolId:tool.id,version:newVersion,
    sha256:'b'.repeat(64),capabilities:[...tool.capabilities,...capabilities],
    packageTitle:tool.title};
  const store={
    [SIDEBAR_TOOL_STORE]:[tool],
    [MARKET_PROVENANCE_STORE]:provenance?{[tool.id]:{marketId:release.id,
      version:tool.version,sha256}}:{},
    [MARKET_OPERATIONS_STORE]:{},
    [SIDEBAR_TOOL_ENABLE_STORE]:{[tool.id]:true}
  };
  if(savedNotice)store[UPDATE_NOTICE_STORE]=structuredClone(savedNotice);
  const changed=event(),onMessage=event(),onInstalled=event(),onUpdateAvailable=event(),
    onStartup=event(),onActivated=event(),onUpdated=event(),onRemoved=event();
  let time=100000;
  const updateSource={sourceId:'opendesk-official',kind:'sidebar-tool',channel:'stable',
    origin:'https://market.example'};
  if(online){
    Object.assign(release,updateSource,{state:'published',delivery:'package',eligibility:'package',
      changelog:'此次发行的真实说明',updateSource});
    if(sourceProof&&store[MARKET_PROVENANCE_STORE][tool.id])
      Object.assign(store[MARKET_PROVENANCE_STORE][tool.id],updateSource);
  }
  const catalog={apps:[release],sourceId:updateSource.sourceId,channel:'stable',
    origin:updateSource.origin,sequence:1,payloadSha256:'c'.repeat(64),
    expiresAt:new Date(time+60000).toISOString()};
  const catalogReads=[];
  const discovery={async check({fresh=false}={}){
    catalogReads.push(fresh);
    if(Date.parse(catalog.expiresAt)<=time)throw Object.assign(Error('expired'),{code:'E_UPDATE_EXPIRED'});
    return structuredClone(catalog);
  },async assertCurrent(observed){
    if(observed.sequence!==catalog.sequence||observed.payloadSha256!==catalog.payloadSha256)
      throw Object.assign(Error('changed'),{code:'E_UPDATE_INDEX_CHANGED'});
  }};
  const views=[],opens=[],hides=[],badgeWrites=[],badgeTitles=[];
  const api={
    runtime:{id:extensionId,getManifest:()=>({version:'0.1.0',name:'OpenDesk Browser'}),
      getURL:path=>'chrome-extension://'+extensionId+'/'+String(path).replace(/^\/+/,''),onMessage,onInstalled,
      onUpdateAvailable,onStartup},
    storage:{onChanged:changed,local:{
      async get(key){
        const selected=key===null?Object.keys(store):Array.isArray(key)?key:[key];
        return Object.fromEntries(selected.filter(name=>Object.hasOwn(store,name)).map(name=>[name,
          structuredClone(store[name])]));
      },
      async set(values){
        const changes={};
        for(const [key,value] of Object.entries(values)){
          changes[key]={oldValue:store[key],newValue:value};
          store[key]=structuredClone(value);
        }
        changed.emit(changes,'local');
      }
    }},
    tabs:{onActivated,onUpdated,async query(){return [
      {id:41,url:pageUrl,active:true,incognito:false},
      {id:42,url:pageUrl,active:true,incognito:false},
      {id:43,url:pageUrl,active:true,incognito:false}
    ];},async get(tabId){return {id:tabId,url:pageUrl,active:true,incognito:false};},
    async sendMessage(tabId,message,options){hides.push({tabId,message,options});},async create(args){opens.push(args);}},
    scripting:{async executeScript(request){views.push(request);return [{result:true}];}},
    webNavigation:{async getFrame({tabId}){return {documentId:source(tabId).documentId,
      documentLifecycle:'active',url:pageUrl,errorOccurred:false};}},
    permissions:{onRemoved,async contains({origins}){return origins?.[0]===origin+'/*';}},
    sidePanel:{open(args){opens.push(args);return Promise.resolve();}},
    action:{
      async setBadgeText(args){badgeWrites.push(args.text);},
      async setBadgeBackgroundColor(){},
      async setTitle(args){badgeTitles.push(args.title);}
    }
  };
  let queue=Promise.resolve();
  const lockManager={request(_name,_options,fn){
    const result=queue.then(fn);queue=result.catch(()=>{});return result;
  }};
  const service=installUpdateNoticeService({api,
    ...(online?{marketDiscovery:discovery}:{loadCatalog:async()=>({apps:[release]})}),
    loadInstalled:async()=>[tool],lockManager,now:()=>time,
    // Test-only trusted document attestation; production fails closed without it.
    getActiveDocumentTools:async()=>activeToolIds??[tool.id]});
  async function send(message,sender=source()){
    return new Promise(resolve=>onMessage.emit({protocol:UPDATE_NOTICE_PROTOCOL,...message},sender,resolve));
  }
  return {api,service,store,views,opens,hides,badgeWrites,badgeTitles,
    release,tool,source,send,lockManager,catalog,catalogReads,discovery,at(value){time=value;},
    async settled(){await service.reconcile();await queue;}};
}

test('worker uses original installed/source evidence and one cross-tab claim',async()=>{
  const f=await fixture();
  await f.settled();
  const list=await f.service.replyList();
  assert.equal(list.verified,true);
  assert.equal(list.newCount,1);
  await f.service.checkToast();
  assert.equal(f.views.length,1);
  assert.deepEqual(f.views[0].target,{tabId:41,documentIds:[source().documentId]});
  assert.equal(f.views[0].world,'ISOLATED');
  assert.equal(f.views[0].func.name,'showTrustedUpdateToast');
  const token=f.views[0].args[0].token;
  assert.equal(f.store[UPDATE_NOTICE_STORE].records[
    'sidebar-tool:'+f.tool.id+':'+f.release.version+':'+f.release.sha256].impressionCount,0);
  const visible=await f.send({kind:'page-visible',token});
  assert.equal(visible.ok,true);
  assert.equal(f.store[UPDATE_NOTICE_STORE].lastToastAt,100000);
  await f.service.checkToast();
  assert.equal(f.views.length,1,'no second page while claim is active');
  assert.equal((await f.send({kind:'page-action',token,action:'snooze'})).ok,true);
  f.at(100000+NOTICE_DAY_MS-1);
  await f.service.checkToast();
  assert.equal(f.views.length,1);
  f.at(100000+NOTICE_DAY_MS+1);
  await f.service.checkToast();
  assert.equal(f.views.length,2);
  const second=f.views[1].args[0].token;
  assert.equal((await f.send({kind:'page-visible',token:second})).ok,true);
  assert.equal((await f.send({kind:'page-action',token:second,action:'close'})).ok,true);
  f.at(100000+NOTICE_DAY_MS*4);
  await f.service.checkToast();
  assert.equal(f.views.length,2,'third toast must never be shown');
});

test('web Toast needs active same-tool evidence, global Badge stays intact',async()=>{
  for(const activeToolIds of [[],['reading-toc']]){
    const f=await fixture({activeToolIds});await f.settled();
    const list=await f.service.replyList();
    assert.equal(list.verified,true);
    assert.equal(list.badgeCount,1,'site relation must not reduce global Badge');
    await f.service.checkToast();
    assert.equal(f.views.length,0,'unrelated or inactive tool cannot receive a webpage Toast');
  }
});

test('unknown local provenance and added capabilities fail closed',async()=>{
  const unverified=await fixture({provenance:false});
  await unverified.settled();
  assert.equal((await unverified.service.replyList()).newCount,0);
  await unverified.service.checkToast();
  assert.equal(unverified.views.length,0);
  const sensitive=await fixture({capabilities:['browser.tabs']});
  await sensitive.settled();
  const list=await sensitive.service.replyList();
  assert.equal(list.records.find(row=>row.id==='prompt-shortcuts').status,'review_required');
  assert.deepEqual(list.records[0].newCapabilities,['browser.tabs']);
});

test('untrusted webpage or sandbox sender cannot spoof update center commands',async()=>{
  const f=await fixture();
  await f.settled();
  const hostile={id:extensionId,url:'chrome-extension://'+extensionId+'/sidebar-tools/sandbox.html',
    frameId:0};
  const rejected=await f.send({kind:'set-mode',mode:'silent'},hostile);
  assert.equal(rejected.ok,false);
  assert.equal(rejected.error.code,'E_UPDATE_SENDER');
  for(const url of ['file:///app.html','chrome-extension://'+'b'.repeat(32)+'/app.html']){
    const reply=await f.send({kind:'set-mode',mode:'silent'},{...hostile,url});
    assert.equal(reply.error.code,'E_UPDATE_SENDER',url);
  }
  assert.equal((await f.service.replyList()).globalMode,'toast+inbox');
  const trustedUi={id:extensionId,url:'chrome-extension://'+extensionId+'/sidepanel.html',frameId:0};
  const removedPreference=await f.send({kind:'set-mode',mode:'silent'},trustedUi);
  assert.equal(removedPreference.ok,false);
  assert.equal(removedPreference.error.code,'E_UPDATE_OPERATION');
  assert.equal((await f.service.replyList()).globalMode,'toast+inbox');
  const badPage=await f.send({kind:'list'},source());
  assert.equal(badPage.ok,false);
  assert.equal(badPage.error.code,'E_UPDATE_OPERATION');
});


test('sidepanel ignore immediately hides an already visible Toast and preserves installed tool',async()=>{
  const f=await fixture();
  await f.settled();
  await f.service.checkToast();
  assert.equal(f.views.length,1);
  const token=f.views[0].args[0].token;
  assert.equal((await f.send({kind:'page-visible',token})).ok,true);
  const key='sidebar-tool:'+f.tool.id+':'+f.release.version+':'+f.release.sha256;
  const sender={id:extensionId,url:'chrome-extension://'+extensionId+'/sidepanel.html',frameId:0};
  const reply=await f.send({kind:'action',key,action:'ignore'},sender);
  assert.equal(reply.ok,true);
  assert.equal(f.hides.length,1);
  assert.equal(f.hides[0].message.token,token);
  assert.equal(f.store[UPDATE_NOTICE_STORE].records[key].ignoredAt,100000);
  assert.equal(f.store[SIDEBAR_TOOL_STORE][0].version,f.tool.version);
  f.at(100000+NOTICE_DAY_MS*2);
  await f.service.checkToast();
  assert.equal(f.views.length,1);
});


test('page View opens the original side panel on the synchronous click stack, then persists seen state',async()=>{
  const f=await fixture();
  await f.settled();
  await f.service.checkToast();
  const token=f.views[0].args[0].token;
  assert.equal((await f.send({kind:'page-visible',token})).ok,true);
  const pending=f.send({kind:'page-action',token,action:'view'});
  assert.deepEqual(f.opens,[{tabId:41}],
    'browser sidePanel.open must run before awaited storage reads');
  const result=await pending;
  assert.equal(result.ok,true);
  const row=Object.values(f.store[UPDATE_NOTICE_STORE].records)
    .find(item=>item.kind==='sidebar-tool');
  assert.equal(row.viewedAt,100000);
  assert.equal(f.opens.length,1,'do not open another tab after the side panel succeeds');
  assert.equal(f.store[SIDEBAR_TOOL_STORE][0].version,f.tool.version);
});

test('Chrome permission revocation hides persisted visible claims after Worker restart without replay',async()=>{
  const original=await fixture();await original.settled();await original.service.checkToast();
  const token=original.views[0].args[0].token;
  assert.equal((await original.send({kind:'page-visible',token})).ok,true);
  const f=await fixture({savedNotice:original.store[UPDATE_NOTICE_STORE]});
  await f.settled();await f.service.checkToast();
  assert.equal(f.views.length,0,'restart cannot repeat an acknowledged toast');
  f.api.permissions.contains=async()=>false;
  f.api.permissions.onRemoved.emit({origins:[origin+'/*']});
  const action=await f.send({kind:'page-action',action:'view',token});
  assert.equal(action.error.code,'E_UPDATE_SITE_REVOKED');
  await f.service.reconcile();
  assert.ok(f.hides.some(row=>row.message.token===token&&row.options.documentId===source().documentId));
  assert.equal(f.opens.length,0);
  const row=Object.values(f.store[UPDATE_NOTICE_STORE].records)[0];
  assert.equal(row.impressionCount,1);assert.equal(row.viewedAt,null);
  f.api.permissions.contains=async()=>true;
  f.at(100000+NOTICE_DAY_MS*2);await f.service.checkToast();
  assert.equal(f.views.length,0,'restoring permission alone does not authorize a reminder');
});

test('site grant removal immediately invalidates live gesture hints and hides the exact document',async()=>{
  const f=await fixture({toolId:'reading-toc'});await f.settled();await f.service.checkToast();
  const token=f.views[0].args[0].token;
  assert.equal((await f.send({kind:'page-visible',token})).ok,true);
  const saved=structuredClone(f.store[SIDEBAR_TOOL_STORE]);
  await f.api.storage.local.set({[READING_TOC_SITE_STORE]:{
    'reading-toc':{mode:'all-except',blockedOrigins:[origin]}}});
  const pending=f.send({kind:'page-action',action:'view',token});
  assert.equal(f.opens.length,0,'revocation clears gesture hints before asynchronous checks');
  assert.equal((await pending).error.code,'E_UPDATE_SITE_REVOKED');
  await f.service.reconcile();
  assert.ok(f.hides.some(row=>row.message.token===token&&row.options.documentId===source().documentId));
  assert.equal(Object.values(f.store[UPDATE_NOTICE_STORE].records)[0].impressionCount,1);
  assert.deepEqual(f.store[SIDEBAR_TOOL_STORE],saved);
});

test('a rejected gesture open is consumed even when the subsequent permission check fails',async()=>{
  const f=await fixture();await f.settled();await f.service.checkToast();
  const token=f.views[0].args[0].token;
  assert.equal((await f.send({kind:'page-visible',token})).ok,true);
  f.api.sidePanel.open=args=>{f.opens.push(args);return Promise.reject(Error('gesture expired'));};
  f.api.permissions.contains=async()=>false;
  assert.equal((await f.send({kind:'page-action',action:'view',token})).error.code,'E_UPDATE_SITE_REVOKED');
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(f.opens,[{tabId:41}],'failed permission check cannot open a fallback tab');
});

test('revocation fences a pending gesture open before its rejection can open a fallback tab',async()=>{
  const f=await fixture();await f.settled();await f.service.checkToast();
  const token=f.views[0].args[0].token;
  assert.equal((await f.send({kind:'page-visible',token})).ok,true);
  let rejectOpen;
  f.api.sidePanel.open=args=>{f.opens.push(args);return new Promise((_resolve,reject)=>{rejectOpen=reject;});};
  assert.equal((await f.send({kind:'page-action',action:'view',token})).ok,true);
  f.api.permissions.contains=async()=>false;
  f.api.permissions.onRemoved.emit({origins:[origin+'/*']});
  rejectOpen(Error('panel failed after revocation'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(f.opens,[{tabId:41}]);
});

test('revocation while visible ACK waits for the write lock cannot revive a live claim',async()=>{
  const f=await fixture();await f.settled();await f.service.checkToast();
  const token=f.views[0].args[0].token;
  const request=f.lockManager.request;
  let release,entered;
  const blocked=new Promise(resolve=>{release=resolve;});
  const waiting=new Promise(resolve=>{entered=resolve;});
  f.lockManager.request=(...args)=>{entered();return blocked.then(()=>request(...args));};
  const visible=f.send({kind:'page-visible',token});
  await waiting;
  f.api.permissions.contains=async()=>false;
  f.api.permissions.onRemoved.emit({origins:[origin+'/*']});
  release();
  assert.equal((await visible).error.code,'E_UPDATE_SITE_REVOKED');
  assert.equal(Object.values(f.store[UPDATE_NOTICE_STORE].records)[0].impressionCount,0);
  const action=f.send({kind:'page-action',action:'view',token});
  assert.equal(f.opens.length,0,'late ACK must not restore the synchronous gesture hint');
  assert.equal((await action).error.code,'E_UPDATE_SITE_REVOKED');
});

test('Chrome Action badge follows trusted update state and restores after restart',async()=>{
  const f=await fixture();await f.settled();await f.service.syncBadge();
  assert.equal(f.badgeWrites.at(-1),'1');
  assert.match(f.badgeTitles.at(-1),/1 项扩展待更新/);
  const key='sidebar-tool:'+f.tool.id+':'+f.release.version+':'+f.release.sha256;
  const sender={id:extensionId,url:'chrome-extension://'+extensionId+'/sidepanel.html',frameId:0};
  assert.equal((await f.send({kind:'action',key,action:'view'},sender)).ok,true);
  await f.service.syncBadge();
  assert.equal((await f.service.replyList()).newCount,0);
  assert.equal((await f.service.replyList()).actionableCount,1);
  assert.equal(f.badgeWrites.at(-1),'1');
  const removedPreference=await f.send({kind:'set-mode',mode:'silent'},sender);
  assert.equal(removedPreference.ok,false);
  assert.equal(removedPreference.error.code,'E_UPDATE_OPERATION');
  await f.service.syncBadge();
  assert.equal(f.badgeWrites.at(-1),'1','removed preference command cannot suppress verified updates');
  f.api.runtime.onStartup.emit();
  await f.service.reconcile();await f.service.syncBadge();
  assert.equal(f.badgeWrites.at(-1),'1');
  assert.equal((await f.send({kind:'action',key,action:'ignore'},sender)).ok,true);
  await f.service.syncBadge();
  assert.equal(f.badgeWrites.at(-1),'');
  assert.equal((await f.service.replyList()).actionableCount,0);
});

test('unverified provenance, capability review and Chrome apply cannot fabricate actionable badge',async()=>{
  const unknown=await fixture({provenance:false});await unknown.settled();
  await unknown.service.syncBadge();
  assert.equal(unknown.badgeWrites.at(-1),'');
  const review=await fixture({capabilities:['browser.tabs']});await review.settled();
  await review.service.syncBadge();
  assert.equal(review.badgeWrites.at(-1),'1');
  assert.equal((await review.service.replyList()).records[0].status,'review_required');
  const browser=await fixture();await browser.settled();
  browser.api.runtime.onUpdateAvailable.emit({version:'0.2.0'});
  // Wait for the existing update event's queued, verified storage transaction.
  await browser.lockManager.request('test',{mode:'exclusive'},async()=>{});
  await browser.service.syncBadge();
  const list=await browser.service.replyList();
  assert.equal(list.browserPendingCount,1);
  assert.equal(list.actionableCount,1);
  assert.equal(browser.badgeWrites.at(-1),'1','Chrome apply alone adds no installer task');
});

// R5: a concurrent installation/source change is not a successful readback.
// The first observed inventory must be rejected, never promoted to a verified badge.
test('R5 concurrent registry or source drift invalidates the in-flight inventory proof',async()=>{
  const f=await fixture();await f.settled();
  assert.equal((await f.service.replyList()).actionableCount,1);
  const read=f.api.storage.local.get.bind(f.api.storage.local);
  let injected=false;
  f.api.storage.local.get=async keys=>{
    if(!injected&&Array.isArray(keys)&&keys[0]===SIDEBAR_TOOL_STORE&&
      keys.includes(MARKET_OPERATIONS_STORE)&&
      keys.includes(MARKET_PROVENANCE_STORE)&&
      keys.includes(SIDEBAR_TOOL_ENABLE_STORE)){
      injected=true;
      // Simulate a concurrent source owner replacing its record after the
      // inventory snapshot but before the final no-write commit fence.
      f.store[MARKET_PROVENANCE_STORE]={};
    }
    return read(keys);
  };
  assert.equal(await f.service.reconcile(),false);
  assert.equal(injected,true);
  await f.service.syncBadge();
  assert.equal(f.badgeWrites.at(-1),'','a raced identity cannot retain a trusted badge');
  const rechecked=await f.service.replyList();
  assert.equal(rechecked.actionableCount,0);
  assert.equal(rechecked.records.find(row=>row.id===f.tool.id).status,'unknown');
});

// R5: the review button's Worker query cannot rely on the 5-minute read cache.
// Model the interval before the normal storage.onChanged invalidation is delivered.
test('R5 trusted review list forces a fresh installed-source comparison',async()=>{
  const f=await fixture();await f.settled();
  f.store[MARKET_PROVENANCE_STORE]={};
  assert.equal((await f.service.replyList()).actionableCount,1,
    'ordinary passive list may still be cached before its invalidation event');
  const sender={id:extensionId,
    url:'chrome-extension://'+extensionId+'/sidepanel.html',frameId:0};
  const result=await f.send({kind:'list',fresh:true},sender);
  assert.equal(result.ok,true);
  assert.equal(result.data.verified,true);
  assert.equal(result.data.actionableCount,0);
  assert.equal(result.data.records.find(row=>row.id===f.tool.id).status,'unknown');
});


test('online identity includes the configured source and legacy receipts require source review',async()=>{
  for(const sourceProof of [true,false]){
    const f=await fixture({online:true,sourceProof});await f.settled();
    const list=await f.service.replyList();
    const row=list.records.find(row=>row.id===f.tool.id);
    assert.equal(list.verified,true);
    assert.equal(row.sourceReviewRequired,!sourceProof);
    assert.equal(row.status,sourceProof?'available':'review_required');
    assert.equal(row.updateSource.sourceId,'opendesk-official');
    assert.equal(row.updateSource.origin,'https://market.example');
    assert.equal(row.fromSha256,await sidebarToolPackageHash(f.tool));
    assert.equal(row.changelog,'此次发行的真实说明');
    assert.ok(row.key.includes(':opendesk-official:'));
    if(!sourceProof)assert.equal(f.store[MARKET_PROVENANCE_STORE][f.tool.id].sourceId,undefined,
      'checking never fabricates a legacy source record');
  }
});

test('online inventory chooses the highest signed version and explains blocked delivery',async()=>{
  for(const eligibility of ['browser_update_required','compatibility_unknown','withdrawn']){
    const f=await fixture({online:true});await f.settled();
    const later={...f.release,version:'999.0.0',eligibility,
      state:eligibility==='withdrawn'?'withdrawn':'published',
      delivery:eligibility==='browser_update_required'?'browser-host':'package'};
    f.catalog.apps.push(later);
    await f.service.reconcile({fresh:true});
    const result=await f.service.replyList();
    assert.equal(result.verified,true);
    assert.equal(result.actionableCount,0);
    assert.equal(result.records.find(row=>row.version==='999.0.0').eligibilityReason,eligibility);
    assert.equal(result.records.find(row=>row.version==='999.0.0').status,'unknown');
  }
});

test('operations and index acceptance are rechecked inside the original notice lock',async()=>{
  for(const drift of ['operations','index']){
    const f=await fixture({online:true});await f.settled();
    const read=f.api.storage.local.get.bind(f.api.storage.local);let injected=false;
    f.api.storage.local.get=async keys=>{
      if(!injected&&Array.isArray(keys)&&keys[0]===SIDEBAR_TOOL_STORE){
        injected=true;
        if(drift==='operations')f.store[MARKET_OPERATIONS_STORE]={
          pending:{toolId:f.tool.id,state:'unknown'}};
        else{f.catalog.sequence=2;f.catalog.payloadSha256='d'.repeat(64);}
      }
      return read(keys);
    };
    assert.equal(await f.service.reconcile({fresh:true}),false,drift);
    await f.service.syncBadge();
    assert.equal(f.badgeWrites.at(-1),'',drift);
  }
});

test('fresh checking waits for a passive in-flight inventory then performs a fresh read',async()=>{
  const f=await fixture({online:true});await f.settled();f.catalogReads.length=0;
  const read=f.discovery.check.bind(f.discovery);let release,entered;
  const started=new Promise(resolve=>{entered=resolve;});
  f.discovery.check=async options=>{
    const observed=await read(options);
    if(!options.fresh){entered();await new Promise(resolve=>{release=resolve;});}
    return observed;
  };
  const passive=f.service.reconcile();await started;
  const forced=f.service.replyList({fresh:true});
  release();await passive;
  assert.equal((await forced).verified,true);
  assert.deepEqual(f.catalogReads,[false,true]);
});

test('expired or failed online checks clear verified counts without changing installed data',async()=>{
  const f=await fixture({online:true});await f.settled();
  const old=structuredClone(f.store[SIDEBAR_TOOL_STORE]);
  f.at(160001);
  const result=await f.service.replyList();
  assert.equal(result.verified,false);assert.equal(result.actionableCount,0);
  assert.equal(result.badgeCount,0);assert.equal(result.problem,'E_UPDATE_EXPIRED');
  assert.deepEqual(f.store[SIDEBAR_TOOL_STORE],old);
});

for(const route of ['list','market-index'])
test('failed fresh '+route+' remains failed on passive reads until an actual fresh success',async()=>{
  const f=await fixture({online:true});await f.settled();
  const sender={id:extensionId,url:'chrome-extension://'+extensionId+'/sidepanel.html',frameId:0};
  const before=await f.service.replyList({fresh:true}),check=f.discovery.check.bind(f.discovery);
  let offline=true;
  f.discovery.check=async options=>{
    if(options.fresh&&offline)throw Object.assign(Error('offline'),{code:'E_UPDATE_NETWORK'});
    return check(options);
  };
  f.at(101000);
  const failed=await f.send({kind:route,fresh:true},sender);
  if(route==='list')assert.equal(failed.data.verified,false);
  else assert.equal(failed.error.code,'E_UPDATE_NETWORK');
  f.at(102000);
  const passive=await f.service.replyList();
  assert.equal(passive.verified,false);
  assert.equal(passive.problem,'E_UPDATE_NETWORK');
  assert.equal(passive.lastVerifiedAt,before.lastVerifiedAt,'cached bytes cannot advance the check receipt');
  assert.equal(passive.badgeCount,0);assert.equal(passive.actionableCount,0);
  assert.equal(passive.records.length,before.records.length,'failure does not erase reviewed history');
  offline=false;f.at(103000);
  const fresh=await f.send({kind:route,fresh:true},sender);
  assert.equal(fresh.ok,true);
  const recovered=await f.service.replyList();
  assert.equal(recovered.verified,true);assert.equal(recovered.problem,null);
  assert.equal(recovered.lastVerifiedAt,103000);
});

test('a passive inventory finishing after a fresh RPC failure cannot erase that failure',async()=>{
  const f=await fixture({online:true});await f.settled();
  const before=await f.service.replyList(),read=f.discovery.check.bind(f.discovery);
  let enter,release;const started=new Promise(resolve=>{enter=resolve;});
  const gate=new Promise(resolve=>{release=resolve;});
  f.discovery.check=async options=>{
    if(options.fresh)throw Object.assign(Error('offline'),{code:'E_UPDATE_NETWORK'});
    const catalog=await read(options);enter();await gate;return catalog;
  };
  const passive=f.service.reconcile();await started;
  const sender={id:extensionId,url:'chrome-extension://'+extensionId+'/sidepanel.html',frameId:0};
  assert.equal((await f.send({kind:'market-index',fresh:true},sender)).error.code,'E_UPDATE_NETWORK');
  release();assert.equal(await passive,false);
  const current=await f.service.replyList();
  assert.equal(current.verified,false);assert.equal(current.problem,'E_UPDATE_NETWORK');
  assert.equal(current.lastVerifiedAt,before.lastVerifiedAt);assert.equal(current.badgeCount,0);
});

test('market index RPC is limited to trusted UI and preserves a requested fresh read',async()=>{
  const f=await fixture({online:true});await f.settled();f.catalogReads.length=0;
  const sender={id:extensionId,url:'chrome-extension://'+extensionId+'/sidepanel.html',frameId:0};
  const reply=await f.send({kind:'market-index',fresh:true},sender);
  assert.equal(reply.ok,true);assert.equal(reply.data.sourceId,'opendesk-official');
  assert.equal(reply.data.apps[0].sha256,f.release.sha256);
  assert.deepEqual(f.catalogReads,[true]);
  assert.equal((await f.send({kind:'market-index',fresh:true},source())).ok,false);
  assert.equal((await f.send({kind:'market-index',fresh:false},sender)).error.code,'E_UPDATE_OPERATION');
});

test('identity changes during index attestation or notice write cannot restore stale verified state',async()=>{
  for(const phase of ['attestation','write']){
    const f=await fixture({online:true});await f.settled();let once=false;
    const replace=async()=>{if(once)return;once=true;
      await f.api.storage.local.set({[MARKET_PROVENANCE_STORE]:{}});};
    if(phase==='attestation'){
      const before=f.discovery.assertCurrent.bind(f.discovery);
      f.discovery.assertCurrent=async observed=>{await before(observed);await replace();};
    }else{
      const before=f.api.storage.local.set.bind(f.api.storage.local);
      f.release.changelog='此变化要求写入原通知 Store';
      f.api.storage.local.set=async values=>{
        await before(values);if(Object.hasOwn(values,UPDATE_NOTICE_STORE))await replace();
      };
    }
    assert.equal(await f.service.reconcile({fresh:true}),false,phase);
    assert.equal(once,true);
    await f.settled();
    assert.equal((await f.service.replyList()).verified,false,'passive checks preserve the failed outcome');
    const current=await f.service.replyList({fresh:true});
    assert.equal(current.records.find(row=>row.id===f.tool.id).sourceReviewRequired,true,
      'only the later recheck may establish a candidate, with explicit source review');
  }
});

test('corrupt provenance or operation records are never treated as empty successful state',async()=>{
  for(const [key,value] of [[MARKET_PROVENANCE_STORE,null],[MARKET_OPERATIONS_STORE,null],
    [MARKET_OPERATIONS_STORE,{bad:null}],[MARKET_OPERATIONS_STORE,{bad:{state:'unknown'}}]]){
    const f=await fixture({online:true});await f.settled();f.store[key]=value;
    const current=await f.service.replyList({fresh:true});
    assert.equal(current.verified,false);assert.equal(current.actionableCount,0);
    assert.equal(current.problem,'E_UPDATE_READBACK');
  }
});

test('browser update receipt uses current manifest title and a generic fallback when unavailable',async()=>{
  for(const name of ['GrayDove','']){
    const f=await fixture();
    f.api.runtime.getManifest=()=>({version:'0.1.0',name});
    f.api.runtime.onUpdateAvailable.emit({version:'0.2.0'});
    await f.lockManager.request('test',{mode:'exclusive'},async()=>{});
    const row=(await f.service.replyList()).records.find(item=>item.kind==='browser');
    assert.equal(row.title,name||'浏览器扩展');
  }
});
