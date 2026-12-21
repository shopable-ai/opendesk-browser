// COMPONENT evidence only. Mock sender/storage faults never count as native Chrome acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,writeFile,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {resolveMarketChannel,resolvePackagedMarketChannel,marketExternalConnectable,marketOrigin,unpackedExtensionId} from '../../scripts/market-channel.mjs';
import {createMarketHandoff,registerMarketHandoff,validateMarketSender,loadMarketChannel} from '../../src/marketplace/external.js';
import {MARKET_INTENT_PROTOCOL as protocol,MARKET_INTENTS_STORE,MARKET_INTENT_TTL,
  validateMarketMessage,readMarketIntentStore,loadReviewIntent,consumeReviewIntent,settleReviewIntent,closeUnjournaledReview} from '../../src/marketplace/intent.js';
import {MARKET_OPERATIONS_STORE,installReviewedSidebarTool} from '../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_STORE,serializeSidebarToolPackage} from '../../src/ui/sidebar-tools/package.js';
import {MARKET_BATCH_STORE} from '../../src/marketplace/batch.js';
import {mergeMarketReleases,loadMarketSnapshots} from '../../scripts/market-release-snapshots.mjs';
import {buildMarketSite} from '../../scripts/build-market-site.mjs';
import {OFFICIAL_COLLECTIONS} from '../../src/marketplace/catalog.js';
import {officialFixtures} from '../helpers/official-tools.mjs';

const source=JSON.parse(await readFile('src/marketplace/channel-config.json','utf8'));
const channel=resolveMarketChannel({mode:'development',env:{OPENDESK_MARKET_DEV_EXTENSION_ID:unpackedExtensionId('/tmp/r5-component-extension')},source});
const app={kind:'app',marketId:'opendesk/markdown-workbench',version:'1.0.1'};
const collection={kind:'collection',collectionId:'reading-kit',revision:2};
const message=(subject=app,intentId=randomUUID())=>({protocol,action:'OPEN_INSTALL_REVIEW',intentId,subject});
const probe={protocol,action:'PROBE'};
const shuffled=value=>Array.isArray(value)?value.map(shuffled):value&&typeof value==='object'?
  Object.fromEntries(Object.keys(value).sort().reverse().map(k=>[k,shuffled(value[k])])):value;
function harness(){
  const values={},writes=[],tabs=new Map(),updates=[],windows=[],panelOpens=[],contexts=[],locks=new Map();let time=1000000,created=0;
  const sender={url:channel.origin+'/install/',origin:channel.origin,frameId:0,
    documentId:randomBytes(16).toString('hex').toUpperCase(),documentLifecycle:'active',tab:{id:1,windowId:1,incognito:false}};
  tabs.set(1,{id:1,windowId:1,url:sender.url,incognito:false});
  const api={runtime:{id:channel.extensionId,getURL:p=>'chrome-extension://'+channel.extensionId+'/'+p,
      async getContexts(){return structuredClone(contexts);}},
    storage:{local:{async get(keys){return Object.fromEntries((typeof keys==='string'?[keys]:keys).map(k=>[k,shuffled(structuredClone(values[k]))]));},
      async set(rows){writes.push(Object.keys(rows));Object.assign(values,structuredClone(rows));}}},
    tabs:{async get(id){return structuredClone(tabs.get(id));},async query(){return [...tabs.values()].map(row=>structuredClone(row));},
      async create(row){const tab={...row,id:100+created++,windowId:1};tabs.set(tab.id,tab);return tab;},
      async update(id,row){updates.push({id,...row});return Object.assign(tabs.get(id),row);}},
    windows:{async update(){},async create(options){windows.push(options);return {id:1,tabs:[await api.tabs.create({url:options.url,active:true})]};}},
    sidePanel:{async open(options){panelOpens.push(options);}},
    webNavigation:{async getFrame({documentId}){return documentId!==undefined&&documentId!==sender.documentId?null:
      {documentId:sender.documentId,parentFrameId:-1,documentLifecycle:'active',url:sender.url};}}};
  const lockManager={request(name,options,fn){
    fn??=options;
    if(options?.ifAvailable&&locks.has(name))return Promise.resolve(fn(null));
    const next=(locks.get(name)||Promise.resolve()).then(()=>fn({name}));
    const queued=next.catch(()=>{});locks.set(name,queued);
    void queued.finally(()=>{if(locks.get(name)===queued)locks.delete(name);});return next;
  }};
  contexts.push({contextType:'SIDE_PANEL',windowId:1,frameId:0,incognito:false,
    documentId:randomBytes(16).toString('hex'),documentUrl:api.runtime.getURL('sidepanel.html')+'?hostInstanceId='+randomUUID()});
  const host=()=>createMarketHandoff({api,channel,lockManager,now:()=>time});
  return {api,values,writes,tabs,updates,windows,panelOpens,contexts,sender,lockManager,host,time:v=>time=v,now:()=>time};
}
// Seed historical handoff metadata to exercise resume across protocol retirement.
function seedHistoricalApp(h){
  const request=message(),row={intentId:request.intentId,subject:app,reviewId:randomUUID(),operationId:randomUUID(),
    origin:channel.origin,createdAt:h.now(),expiresAt:h.now()+MARKET_INTENT_TTL,phase:'opened',tabId:99,
    consumedAt:null,settledAt:null,closureReason:null};
  h.values[MARKET_INTENTS_STORE]={schema:MARKET_INTENTS_STORE,intents:[row],requests:[]};
  readMarketIntentStore(h.values[MARKET_INTENTS_STORE]);
  h.tabs.set(row.tabId,{id:row.tabId,windowId:1,url:h.api.runtime.getURL('ui/market-install.html')+'?intent='+row.reviewId});
  return {request,row:structuredClone(row)};
}
test('R5 production enables the relay by default and ignores development overrides',()=>{
  const prod=resolveMarketChannel({mode:'production',source:{...source,production:{origin:null,acquireUrl:null}},
    env:{OPENDESK_MARKET_DEV_ORIGIN:'http://127.0.0.1:9999',OPENDESK_MARKET_DEV_EXTENSION_ID:'a'.repeat(32)}});
  assert.equal(prod.enabled,true);assert.equal(prod.origin,null);assert.equal(prod.extensionId,null);
  assert.equal(prod.discovery,'runtime-v1');assert.equal(marketExternalConnectable(prod),undefined);
  assert.deepEqual(marketExternalConnectable(channel),{matches:['http://127.0.0.1:43132/*']});
  assert.throws(()=>resolveMarketChannel({source:{...source,arbitrary:true},env:{}}));
  for(const value of ['http://example.com:43132','http://172.32.0.1:43132','http://0.0.0.0:43132','http://127.0.0.1:43132/a','https://127.0.0.1'])
    assert.throws(()=>marketOrigin(value,'development'));
  for(const value of ['http://127.0.0.1:43132','http://localhost:43132','http://192.168.28.244:43136','http://10.0.0.5:8080','http://172.16.0.1:9000'])
    assert.equal(marketOrigin(value,'development'),value);
});
test('R5 finite messages reject code, URLs, approval flags, protocol drift and unbounded fields',()=>{
  assert.deepEqual(validateMarketMessage(probe),probe);
  for(const request of [null,{}, {...probe,protocol:'v2'},{...probe,installed:true},
    {...message(),url:'https://untrusted.invalid/tool.json'},{...message(),permissionApproved:true},
    {...message(),intentId:'x'.repeat(10000)},message({...app,js:'run()'}),message({...app,version:'01.0.1'}),
    message({...app,marketId:'opendesk/'+ 'x'.repeat(10000)}),message({kind:'collection',collectionId:'reading-kit',revision:1.1})])
    assert.throws(()=>validateMarketMessage(request),error=>['E_PROTOCOL','E_INTENT_FIELDS'].includes(error.code));
});
test('market help opens only its own extension details from an active relayed document',async()=>{
  const h=harness(),host=h.host(),tab=h.tabs.get(1);
  const request={protocol,action:'OPEN_EXTENSION_SETTINGS'},relay={internalRelay:true};
  const sender={...h.sender,id:h.api.runtime.id};
  assert.equal((await host.handle(probe,sender,relay)).canOpenExtensionSettings,undefined);
  await assert.rejects(host.handle(request,sender,relay),{code:'E_SENDER'});
  sender.url=h.sender.url=tab.url=channel.origin+'/how-to-install/#user-scripts';
  assert.equal((await host.handle(probe,sender,relay)).canOpenExtensionSettings,true);
  assert.equal((await host.handle(probe,h.sender)).canOpenExtensionSettings,undefined);
  await assert.rejects(host.handle(request,h.sender),{code:'E_SENDER'});
  for(const fields of [{extensionId:'b'.repeat(32)},{url:'chrome://settings/'}])
    await assert.rejects(host.handle({...request,...fields},sender,relay),{code:'E_INTENT_FIELDS'});
  await assert.rejects(host.handle(request,sender,relay),{code:'E_DOCUMENT'});
  tab.active=true;
  tab.pendingUrl=channel.origin+'/apps/';
  await assert.rejects(host.handle(request,sender,relay),{code:'E_DOCUMENT'});
  delete tab.pendingUrl;
  assert.equal(h.tabs.size,1);
  assert.deepEqual(await host.handle(request,sender,relay),{ok:true,protocol,status:'SETTINGS_OPENED'});
  assert.deepEqual([...h.tabs.values()].slice(1).map(({url,windowId})=>({url,windowId})),
    [{url:'chrome://extensions/?id='+h.api.runtime.id,windowId:1}]);
  assert.deepEqual(h.panelOpens,[]);
});
test('development default channel uses runtime discovery without hardcoded extensionId or LAN env overrides',async()=>{
  const devDefault=resolveMarketChannel({mode:'development',env:{},source});
  assert.equal(devDefault.enabled,true);
  assert.equal(devDefault.origin,'http://127.0.0.1:43132');
  assert.equal(devDefault.discovery,'runtime-v1');
  assert.equal(devDefault.extensionId,null);
  assert.deepEqual(marketExternalConnectable(devDefault),{matches:['http://127.0.0.1:43132/*']});
  for(const retired of [
    {OPENDESK_MARKET_LAN_PRODUCTION_ORIGIN:'http://192.168.28.244:43136'},
    {OPENDESK_MARKET_LAN_ORIGIN:'http://192.168.28.244:43136'},
    {OPENDESK_MARKET_DEV_LAN_ORIGIN:'http://192.168.28.244:43136'}
  ])assert.throws(()=>resolveMarketChannel({mode:'development',env:retired,source}),/retired/);
  assert.throws(()=>resolveMarketChannel({mode:'production',env:{OPENDESK_MARKET_LAN_PRODUCTION_ORIGIN:'http://192.168.28.244:43136'},source}),/retired/);
  for(const id of ['b'.repeat(32),'c'.repeat(32)]){
    const api={runtime:{id,getURL:resource=>'chrome-extension://'+id+'/'+resource}};
    const load=overrides=>loadMarketChannel(api,async()=>Response.json({...devDefault,...overrides}));
    const loaded=await load();
    assert.equal(loaded.extensionId,id);
    for(const overrides of [{origin:devDefault.origin+'/'},{origin:'https://market.opendesk.io'},
      {extensionId:id},{discovery:'unknown'},{mode:'unknown'},{lanOrigin:'http://192.168.28.244:43136'},
      {lanReleases:{}},{enabled:false,discovery:'runtime-v1'}])
      await assert.rejects(load(overrides),{code:'E_CHANNEL'});
  }
});
test('runtime-v1 development relay accepts loopback and private HTTP origins and rejects public HTTP or spoofed sender',async()=>{
  const devDefault=resolveMarketChannel({mode:'development',env:{},source});
  const h=harness();
  const runtimeChannel=await loadMarketChannel(h.api,async()=>Response.json(devDefault));
  for(const origin of ['http://127.0.0.1:43132','http://localhost','http://192.168.28.244','http://10.1.2.3:8080',
    'http://[::1]:8080','http://[fd12::1]']){
    const url=origin+'/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1';
    const internalSender={...h.sender,id:h.api.runtime.id,origin,url};
    h.tabs.get(1).url=url;
    h.sender.url=url;
    assert.equal(await validateMarketSender(h.api,internalSender,runtimeChannel,true,{exactUrl:true}),origin);
  }
  for(const origin of ['http://example.com:43136','http://192.0.2.2:43136','http://172.32.0.1:43136','https://192.168.28.244:43136','http://192.168.28.244:0']){
    const url=origin+'/install/';
    const internalSender={...h.sender,id:h.api.runtime.id,origin,url};
    h.tabs.get(1).url=url;
    h.sender.url=url;
    await assert.rejects(validateMarketSender(h.api,internalSender,runtimeChannel,true,{exactUrl:true}),{code:'E_ORIGIN'});
  }
  const url='http://192.168.28.244:43136/install/';
  h.tabs.get(1).url=url;h.sender.url=url;
  await assert.rejects(validateMarketSender(h.api,{...h.sender,id:'z'.repeat(32),origin:'http://192.168.28.244:43136'},runtimeChannel,true),{code:'E_SENDER'});
});
test('registerMarketHandoff onMessage relay enforces Chrome native sender, exact envelope keys and targetExtensionId',async()=>{
  const devDefault=resolveMarketChannel({mode:'development',env:{},source});
  const id='c'.repeat(32),origin='http://192.168.28.244:43136',url=origin+'/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1';
  const documentId=randomBytes(16).toString('hex');
  const values={},messageListeners=[],externalListeners=[],prevFetch=globalThis.fetch;
  const api={
    runtime:{
      id,
      getURL:p=>'chrome-extension://'+id+'/'+p,
      onMessage:{addListener:fn=>messageListeners.push(fn),removeListener:()=>{}},
      onMessageExternal:{addListener:fn=>externalListeners.push(fn),removeListener:()=>{}},
      async getContexts(){return [];}
    },
    storage:{local:{
      async get(keys){return Object.fromEntries((typeof keys==='string'?[keys]:keys).map(k=>[k,structuredClone(values[k])]));},
      async set(rows){Object.assign(values,structuredClone(rows));}
    }},
    tabs:{async get(tabId){return {id:tabId,windowId:1,url,incognito:false};},async query(){return [];}},
    webNavigation:{async getFrame(){return {documentId,parentFrameId:-1,documentLifecycle:'active',url};}},
    sidePanel:{async open(){}}
  };
  globalThis.fetch=async target=>target.endsWith('channel.json')?Response.json(devDefault):Response.error();
  const cleanup=registerMarketHandoff(api);
  try{
    const invoke=(msg,sender)=>new Promise(resolve=>{
      let handled=false;
      for(const fn of messageListeners){
        if(fn(msg,sender,reply=>{handled=true;resolve({handled:true,reply});})===true)return;
      }
      if(!handled)resolve({handled:false});
    });
    const baseSender={id,url,origin,frameId:0,documentId,documentLifecycle:'active',tab:{id:1,windowId:1,incognito:false}};
    // Non-market protocols fall through untouched so other runtime.onMessage handlers work.
    assert.deepEqual(await invoke({protocol:'opendesk.cookie-import.v1',action:'open'},baseSender),{handled:false});
    const relayMsg={protocol:'opendesk.market.relay.v1',targetExtensionId:id,requestId:randomUUID(),payload:probe};
    const ok=await invoke(relayMsg,baseSender);
    assert.equal(ok.handled,true);assert.equal(ok.reply.ok,true);assert.equal(ok.reply.status,'CONNECTED');
    for(const badSender of [{...baseSender,id:'d'.repeat(32)},{...baseSender,frameId:1},{...baseSender,tab:{id:1,incognito:true}}]){
      const res=await invoke(relayMsg,badSender);
      assert.equal(res.reply.ok,false);assert.equal(res.reply.error.code,'E_SENDER');
    }
    for(const badMsg of [
      {...relayMsg,targetExtensionId:'d'.repeat(32)},
      {...relayMsg,requestId:'not-a-uuid'},
      {...relayMsg,extra:true}
    ]){
      const res=await invoke(badMsg,baseSender);
      assert.equal(res.reply.ok,false);assert.equal(res.reply.error.code,'E_INTENT_FIELDS');
    }
  }finally{
    cleanup();
    globalThis.fetch=prevFetch;
  }
});
test('development site and channel build natively for any private IPv4 HTTP origin without LAN catalog or companion ZIP',()=>{
  const origin='http://192.168.28.244:43136';
  const packaged=resolvePackagedMarketChannel({mode:'development',source,env:{OPENDESK_MARKET_DEV_ORIGIN:origin}});
  assert.equal(packaged.origin,origin);
  assert.equal(packaged.discovery,'runtime-v1');
  assert.equal(packaged.extensionId,null);
  assert.equal(packaged.lanReleases,undefined);
  assert.deepEqual(resolvePackagedMarketChannel({mode:'production',source,env:{OPENDESK_MARKET_DEV_ORIGIN:origin}}),
    resolvePackagedMarketChannel({mode:'production',source,env:{}}));
  assert.equal(resolveMarketChannel({mode:'development',source,env:{OPENDESK_MARKET_DEV_ORIGIN:'http://192.168.28.244'}}).origin,'http://192.168.28.244');
  for(const invalid of ['http://192.168.28.244:0','http://192.168.28.244:43134/','http://172.32.0.1:43134','http://example.com:43134','https://192.168.28.244:43134'])
    assert.throws(()=>resolveMarketChannel({mode:'development',source,env:{OPENDESK_MARKET_DEV_ORIGIN:invalid}}));
});
test('R5 validates browser sender, live top document and exact port before any handoff mutation',async()=>{
  const h=harness();await validateMarketSender(h.api,h.sender,channel);
  const originalDocumentId=h.sender.documentId;
  for(const documentId of ['0'.repeat(16)+'1'.repeat(16),'a'.repeat(16)+'0'.repeat(16)]){
    h.sender.documentId=documentId;await validateMarketSender(h.api,h.sender,channel);
  }
  h.sender.documentId=originalDocumentId;
  for(const bad of [{...h.sender,origin:'https://untrusted.invalid'},{...h.sender,url:'http://127.0.0.1:43133/'},
    {...h.sender,frameId:1},{...h.sender,documentId:undefined},{...h.sender,documentId:randomUUID()},
    {...h.sender,documentId:'0'.repeat(32)},{...h.sender,documentId:'Z'.repeat(32)},
    {...h.sender,documentId:'a'.repeat(31)},{...h.sender,documentId:'a'.repeat(33)},
    {...h.sender,documentId:randomBytes(16).toString('hex')},
    {...h.sender,tab:{...h.sender.tab,windowId:2}},
    {...h.sender,documentLifecycle:'prerender'},
    {...h.sender,id:'a'.repeat(32)},{...h.sender,tab:{id:1,incognito:true}}])
    await assert.rejects(h.host().handle(message(),bad));
  const getFrame=h.api.webNavigation.getFrame;
  h.api.webNavigation.getFrame=async()=>({...h.sender,documentId:randomBytes(16).toString('hex'),parentFrameId:-1});
  await assert.rejects(h.host().handle(message(),h.sender),{code:'E_DOCUMENT'});
  h.api.webNavigation.getFrame=async query=>query.frameId===0?
    {...h.sender,documentId:randomBytes(16).toString('hex'),parentFrameId:-1}:getFrame(query);
  await assert.rejects(h.host().handle(message(),h.sender),{code:'E_DOCUMENT'});
  h.api.webNavigation.getFrame=getFrame;
  h.tabs.get(1).pendingUrl='https://untrusted.invalid/';
  await assert.rejects(h.host().handle(message(),h.sender),{code:'E_DOCUMENT'});
  delete h.tabs.get(1).pendingUrl;h.api.webNavigation.getFrame=async()=>({...h.sender,parentFrameId:0});
  await assert.rejects(h.host().handle(message(),h.sender),{code:'E_DOCUMENT'});
  assert.deepEqual(h.writes,[]);
});
test('R5 app OPEN resumes the same real Side Panel review without popup or approval',async()=>{
  for(const historical of [false,true]){
    const h=harness(),request=historical?seedHistoricalApp(h).request:message();
    assert.equal((await h.host().handle(request,h.sender)).status,'REVIEW_OPENED');
    const row=structuredClone(h.values[MARKET_INTENTS_STORE].intents[0]);
    assert.deepEqual(row.panelTarget,{tabId:1,windowId:1,documentId:h.sender.documentId,owner:null});
    const resumed=await h.host().handle(request,h.sender);
    assert.equal(resumed.status,'REVIEW_OPENED');assert.equal(resumed.intentId,row.intentId);
    assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].operationId,row.operationId);
    assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].reviewId,row.reviewId);
    assert.deepEqual(h.panelOpens,[{windowId:1},{windowId:1}]);
    h.contexts[0].contextType='TAB';
    assert.equal((await h.host().handle(request,h.sender)).status,'REVIEW_PENDING');
    h.api.sidePanel.open=async()=>{throw Error('component user activation unavailable');};
    assert.equal((await h.host().handle(request,h.sender)).status,'PANEL_REQUIRED');
    assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,1);
    assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].operationId,row.operationId);
    assert.deepEqual(h.windows,[]);
    assert.deepEqual(h.updates,[]);assert.equal(h.tabs.size,historical?2:1);assert.equal(row.consumedAt,null);
    assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);
  }
});
function seedHistoricalCollection(h,subject=collection){
  const request=message(subject),row={intentId:request.intentId,subject,reviewId:randomUUID(),operationId:randomUUID(),
    origin:channel.origin,createdAt:h.now(),expiresAt:h.now()+MARKET_INTENT_TTL,phase:'opened',tabId:99,
    consumedAt:null,settledAt:null,closureReason:null};
  h.values[MARKET_INTENTS_STORE]={schema:MARKET_INTENTS_STORE,intents:[row],requests:[]};
  readMarketIntentStore(h.values[MARKET_INTENTS_STORE]);
  return {request,row:structuredClone(row)};
}
test('R5 probe exposes no installed information; retired collection OPEN is rejected without creating a tab',async()=>{
  const h=harness(),host=h.host();h.values[SIDEBAR_TOOL_STORE]=[{id:'private-not-for-website'}];
  assert.deepEqual(await host.handle(probe,h.sender),{ok:true,protocol,status:'CONNECTED'});
  await assert.rejects(host.handle(message(collection),h.sender),{code:'E_INTENT_FIELDS'});
  assert.equal(h.tabs.size,1);
  assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,0);
  const appRequest=message(app);
  const result=await host.handle(appRequest,h.sender);
  assert.deepEqual(result,{ok:true,protocol,status:'REVIEW_OPENED',intentId:appRequest.intentId});
  await assert.rejects(host.handle({...appRequest,subject:{...app,version:'1.0.2'}},h.sender),{code:'E_INTENT_CONFLICT'});
  assert(h.writes.every(keys=>keys.length===1&&keys[0]===MARKET_INTENTS_STORE));
});
test('R5 prepared/opened persistence acknowledgement faults reconcile without duplicate intents',async()=>{
  for(const point of ['prepare-before','prepare-after','opened-after']){
    const h=harness(),set=h.api.storage.local.set;let count=0,fired=false;
    h.api.storage.local.set=async rows=>{
      count++;
      if(!fired&&point==='prepare-before'&&count===1){fired=true;throw Error('component write refused');}
      await set(rows);
      if(!fired&&((point==='prepare-after'&&count===1)||(point==='opened-after'&&count===2))){fired=true;throw Error('component acknowledgement lost');}
    };
    const request=message(app);await assert.rejects(h.host().handle(request,h.sender),{code:'E_HANDOFF_UNKNOWN'});
    const previous=h.values[MARKET_INTENTS_STORE]?.intents[0];
    await h.host().handle(request,h.sender);
    assert.equal(h.tabs.size,1,point);assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,1);
    if(previous)assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].operationId,previous.operationId);
  }
});
test('R5 queue, global/origin rate and capacity are bounded across tabs and worker restarts',async()=>{
  const h=harness(),host=h.host();let release;
  h.api.webNavigation.getFrame=()=>new Promise(resolve=>{release=()=>resolve({...h.sender,parentFrameId:-1});});
  const waiting=host.handle(probe,h.sender);await new Promise(resolve=>setImmediate(resolve));
  const queued=Array.from({length:15},()=>host.handle(probe,h.sender));
  await assert.rejects(host.handle(probe,h.sender),{code:'E_RATE_LIMIT'});
  h.api.webNavigation.getFrame=async()=>({...h.sender,parentFrameId:-1});release();await Promise.all([waiting,...queued]);
  for(let i=16;i<60;i++)await h.host().handle(probe,h.sender);
  await assert.rejects(h.host().handle(probe,h.sender),{code:'E_RATE_LIMIT'});
  const g=harness();g.values[MARKET_INTENTS_STORE]={schema:MARKET_INTENTS_STORE,intents:[],requests:Array.from({length:120},(_,i)=>({origin:'https://origin'+i+'.invalid',at:g.now()}))};
  await assert.rejects(g.host().handle(probe,g.sender),{code:'E_RATE_LIMIT'});
  const c=harness();const {row}=seedHistoricalApp(c);
  c.values[MARKET_INTENTS_STORE].intents=Array.from({length:64},()=>({...row,intentId:randomUUID(),reviewId:randomUUID(),operationId:randomUUID()}));
  await assert.rejects(c.host().handle(message({...app,version:'1.0.2'}),c.sender),{code:'E_INTENT_CAPACITY'});
  const n=harness();for(let i=0;i<6;i++)await n.host().handle(message({...app,version:'1.0.'+(i+1)}),n.sender);
  await assert.rejects(n.host().handle(message({...app,version:'1.0.7'}),n.sender),{code:'E_RATE_LIMIT'});
});
test('R5 expiry protects only the original unresolved operation/batch, without deleting installer journals',async()=>{
  const h=harness(),{row}=seedHistoricalApp(h);h.time(h.now()+MARKET_INTENT_TTL+1);
  await assert.rejects(loadReviewIntent(h.api,row.reviewId,h.now()),{code:'E_INTENT_EXPIRED'});
  h.values[MARKET_OPERATIONS_STORE]={[row.operationId]:{state:'outcome-unknown'}};
  assert.equal((await loadReviewIntent(h.api,row.reviewId,h.now())).recoveryOnly,true);
  await h.host().handle(probe,h.sender);assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,1);
  delete h.values[MARKET_OPERATIONS_STORE];
  h.values[MARKET_BATCH_STORE]={batchId:randomUUID(),collectionId:'reading-kit',revision:2,updatedAt:h.now(),
    items:[{id:app.marketId,version:app.version,operationId:randomUUID(),status:'outcome-unknown',reason:'component interrupted'}]};
  const original=structuredClone(h.values[MARKET_BATCH_STORE]);
  await h.host().handle(probe,h.sender);assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,0);
  assert.deepEqual(h.values[MARKET_BATCH_STORE],original,'unrelated batch journal is never deleted by intent cleanup');
});
test('R5 consumed handoff cannot replay when terminal installer or batch history is gone',async()=>{
  for(const subject of [app,{kind:'collection',collectionId:'reading-kit',revision:2}]){
    const h=harness(),request=subject.kind==='app'?seedHistoricalApp(h).request:seedHistoricalCollection(h,subject).request;
    const row=h.values[MARKET_INTENTS_STORE].intents[0];
    const claim=()=>consumeReviewIntent({api:h.api,lockManager:h.lockManager,reviewId:row.reviewId,operationId:row.operationId,subject,now:h.now()});
    await claim();delete h.values[MARKET_OPERATIONS_STORE];delete h.values[MARKET_BATCH_STORE];
    await assert.rejects(claim(),{code:'E_INTENT_CONSUMED'});
    if(subject.kind==='app'){
      await h.host().handle(request,h.sender);
      assert.equal(h.tabs.size,2);
    }else await assert.rejects(h.host().handle(request,h.sender),{code:'E_INTENT_FIELDS'});
    assert.equal((await loadReviewIntent(h.api,row.reviewId,h.now())).consumedAt,h.now());
    assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].operationId,row.operationId);
  }
});
test('R5 shared consumption and external requests do not overwrite each other; expired approval is refused',async()=>{
  const h=harness(),{request,row}=seedHistoricalApp(h);
  await Promise.all([h.host().handle({...request,action:'GET_INSTALL_STATUS'},h.sender),consumeReviewIntent({api:h.api,lockManager:h.lockManager,
    reviewId:row.reviewId,operationId:row.operationId,subject:app,now:h.now()})]);
  assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].consumedAt,h.now());
  const x=harness(),opened=seedHistoricalApp(x);x.time(x.now()+MARKET_INTENT_TTL);
  await assert.rejects(consumeReviewIntent({api:x.api,lockManager:x.lockManager,reviewId:opened.row.reviewId,
    operationId:opened.row.operationId,subject:app,now:x.now()}),{code:'E_INTENT_EXPIRED'});
  assert.throws(()=>readMarketIntentStore({...h.values[MARKET_INTENTS_STORE],grants:['all']}),{code:'E_INTENT_STORAGE'});
});
test('R5 existing installer checks baseline and hash before consuming a handoff; consumption failure cannot install',async()=>{
  const fixtures=await officialFixtures(),release=fixtures.catalog.apps.find(r=>r.toolId==='markdown-workbench');
  const candidate=JSON.parse(fixtures.resources.get(release.packagePath));
  const h=harness();let consumed=0;
  const opts={api:h.api,lockManager:h.lockManager,candidate,reviewApproved:true,market:{marketId:release.id,sha256:release.sha256,operationId:randomUUID()},commitIntent:async()=>{consumed++;}};
  h.values[SIDEBAR_TOOL_STORE]=[candidate];
  await assert.rejects(installReviewedSidebarTool({...opts,baseline:null}),{code:'E_TOOL_CHANGED'});assert.equal(consumed,0);
  h.values[SIDEBAR_TOOL_STORE]=[];
  await assert.rejects(installReviewedSidebarTool({...opts,market:{...opts.market,sha256:'0'.repeat(64)}}),{code:'E_MARKET_IDENTITY'});assert.equal(consumed,0);
  await assert.rejects(installReviewedSidebarTool({...opts,commitIntent:async()=>{throw Object.assign(Error('already consumed'),{code:'E_INTENT_CONSUMED'});}}),{code:'E_INTENT_CONSUMED'});
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[]);assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);
  await installReviewedSidebarTool(opts);assert.equal(consumed,1);assert.equal(h.values[SIDEBAR_TOOL_STORE][0].id,candidate.id);
  assert.equal(createHash('sha256').update(serializeSidebarToolPackage(candidate)).digest('hex'),release.sha256);
});
test('R5 consumed-without-journal survives TTL, and explicit locked recovery ends only the handoff',async()=>{
  for(const subject of [app,{kind:'collection',collectionId:'reading-kit',revision:2}]){
    const h=harness();
    if(subject.kind==='app')seedHistoricalApp(h);else seedHistoricalCollection(h,subject);
    const row=h.values[MARKET_INTENTS_STORE].intents[0];
    const opts={api:h.api,lockManager:h.lockManager,reviewId:row.reviewId,operationId:row.operationId,subject};
    await consumeReviewIntent({...opts,now:h.now()});h.time(h.now()+MARKET_INTENT_TTL+1);
    await h.host().handle(probe,h.sender);
    assert.equal((await loadReviewIntent(h.api,row.reviewId,h.now())).recoveryOnly,true);
    if(subject.kind==='app'){
      const resumed=await h.host().handle(message(subject),h.sender);
      assert.equal(resumed.intentId,row.intentId);assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].operationId,row.operationId);
    }
    await assert.rejects(closeUnjournaledReview(opts),{code:'E_REVIEW_REQUIRED'});
    const closed=await closeUnjournaledReview({...opts,approved:true});
    assert.equal(closed.outcome,'UNKNOWN_WITHOUT_JOURNAL');assert.deepEqual(closed.observed,[]);
    assert.equal(closed.handoff.consumedAt,row.createdAt);assert.equal(closed.handoff.closureReason,'unknown-without-journal');
    assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);assert.equal(h.values[MARKET_BATCH_STORE],undefined);
    await h.host().handle(probe,h.sender);
    assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,subject.kind==='app'?1:0,
      'submitted app remains read-only recoverable; closed collection retains its original cleanup semantics');
    if(subject.kind==='app'){
      assert.equal((await loadReviewIntent(h.api,row.reviewId,h.now())).recoveryOnly,true);
      await assert.rejects(consumeReviewIntent({...opts,now:row.createdAt}),{code:'E_INTENT_CONSUMED'});
      await h.host().handle(message(subject),h.sender);
      assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,2,'new review has a new identity after explicit closure');
      assert.notEqual(h.values[MARKET_INTENTS_STORE].intents.at(-1).operationId,row.operationId);
    }
  }
});
test('R5 a lost consumption acknowledgement stops before installer writes, and two consumers never both succeed',async()=>{
  const fixtures=await officialFixtures(),release=fixtures.catalog.apps.find(row=>row.toolId==='markdown-workbench'),candidate=JSON.parse(fixtures.resources.get(release.packagePath));
  const h=harness(),{row}=seedHistoricalApp(h),opts={api:h.api,lockManager:h.lockManager,reviewId:row.reviewId,operationId:row.operationId,subject:app,now:h.now()};
  const set=h.api.storage.local.set;let faulted=false;
  h.api.storage.local.set=async value=>{await set(value);if(!faulted&&value[MARKET_INTENTS_STORE]?.intents[0]?.consumedAt!==null){faulted=true;throw Error('component consumption acknowledgement lost');}};
  await assert.rejects(installReviewedSidebarTool({api:h.api,lockManager:h.lockManager,candidate,reviewApproved:true,
    market:{marketId:release.id,sha256:release.sha256,operationId:row.operationId},commitIntent:()=>consumeReviewIntent(opts)}),{code:'E_HANDOFF_UNKNOWN'});
  assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);
  await assert.rejects(consumeReviewIntent(opts),{code:'E_INTENT_CONSUMED'});
  const k=harness(),opened=seedHistoricalApp(k),claim=()=>consumeReviewIntent({api:k.api,lockManager:k.lockManager,reviewId:opened.row.reviewId,operationId:opened.row.operationId,subject:app,now:k.now()});
  const pair=await Promise.allSettled([claim(),claim()]);assert.equal(pair.filter(row=>row.status==='fulfilled').length,1);
  assert.equal(pair.find(row=>row.status==='rejected').reason.code,'E_INTENT_CONSUMED');
});
test('R5 terminal settlement survives journal trimming and missing recovery respects existing locks',async()=>{
  const h=harness(),{row}=seedHistoricalApp(h),opts={api:h.api,lockManager:h.lockManager,reviewId:row.reviewId,operationId:row.operationId,subject:app};
  await consumeReviewIntent({...opts,now:h.now()});h.values[MARKET_OPERATIONS_STORE]={[row.operationId]:{marketId:app.marketId,version:app.version,state:'succeeded'}};
  await assert.rejects(closeUnjournaledReview({...opts,approved:true}),{code:'E_INTENT_HAS_JOURNAL'});
  await settleReviewIntent(opts);delete h.values[MARKET_OPERATIONS_STORE];
  await assert.rejects(consumeReviewIntent({...opts,now:h.now()}),{code:'E_INTENT_CONSUMED'});
  assert.equal(h.values[MARKET_INTENTS_STORE].intents[0].closureReason,'journal-terminal');
  h.time(h.now()+MARKET_INTENT_TTL+1);await h.host().handle(probe,h.sender);
  assert.equal(h.values[MARKET_INTENTS_STORE].intents.length,1);
  assert.equal((await loadReviewIntent(h.api,row.reviewId,h.now())).recoveryOnly,true);
  await assert.rejects(consumeReviewIntent({...opts,now:row.createdAt}),{code:'E_INTENT_CONSUMED'});
  const k=harness(),other=seedHistoricalApp(k),candidate={api:k.api,lockManager:k.lockManager,reviewId:other.row.reviewId,operationId:other.row.operationId,subject:app};
  await consumeReviewIntent({...candidate,now:k.now()});let release,finished=false;
  const holding=k.lockManager.request('opendesk.sidebar-tools:tool:markdown-workbench',()=>new Promise(resolve=>{release=resolve;}));
  await new Promise(resolve=>setImmediate(resolve));
  const closing=closeUnjournaledReview({...candidate,approved:true}).then(result=>{finished=true;return result;});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(finished,false);assert.equal(k.values[MARKET_INTENTS_STORE].intents[0].settledAt,null);
  release();await holding;await closing;assert.equal(finished,true);
});
test('R5 fixed reading kit retains its reviewed versions independently of newer catalog releases',async()=>{
  const fixtures=await officialFixtures(),kits=OFFICIAL_COLLECTIONS.filter(row=>row.id==='reading-kit');
  const current=kits[0];
  assert.equal(current.revision,10);
  assert.deepEqual(current.members,[
    {id:'opendesk/reading-toc',version:'1.0.11'},
    {id:'opendesk/web-markdown-clipper',version:'1.2.9'},
    {id:'opendesk/quick-notes',version:'1.1.10'}]);
  assert.deepEqual(kits.find(row=>row.revision===8).members,[
    {id:'opendesk/reading-toc',version:'1.0.9'},
    {id:'opendesk/web-markdown-clipper',version:'1.0.1'},
    {id:'opendesk/quick-notes',version:'1.1.9'}]);
  assert.deepEqual(kits.find(row=>row.revision===7).members,[
    {id:'opendesk/reading-toc',version:'1.0.8'},
    {id:'opendesk/web-markdown-clipper',version:'1.0.1'},
    {id:'opendesk/quick-notes',version:'1.1.9'}]);
  assert.deepEqual(kits.find(row=>row.revision===6).members,[
    {id:'opendesk/reading-toc',version:'1.0.7'},
    {id:'opendesk/web-markdown-clipper',version:'1.0.1'},
    {id:'opendesk/quick-notes',version:'1.1.9'}]);
  assert.deepEqual(kits.find(row=>row.revision===9).members,[
    {id:'opendesk/reading-toc',version:'1.0.10'},
    {id:'opendesk/web-markdown-clipper',version:'1.0.1'},
    {id:'opendesk/quick-notes',version:'1.1.9'}]);
  const snapshots=await loadMarketSnapshots();
  const archived=mergeMarketReleases(snapshots,fixtures.catalog,OFFICIAL_COLLECTIONS);
  const historic=snapshots.find(row=>row.catalog.apps.some(app=>app.id==='opendesk/reading-toc'&&app.version==='1.0.10'));
  assert(historic,'reviewed 1.0.10 must have an explicit immutable archive');
  assert.equal(historic.source.kind,'recorded-release-evidence');
  assert.match(historic.source.identity,/git:cb1643a66f8a7d588b301cd38e2fd2c5ce6d5cb2:/);
  assert.deepEqual(historic.collections.find(row=>row.id==='reading-kit'&&row.revision===9),kits.find(row=>row.revision===9));
  const oldToc=archived.releases.find(row=>row.id==='opendesk/reading-toc'&&row.version==='1.0.10');
  assert.equal(oldToc.bytes,35044);
  assert.equal(oldToc.sha256,'8d6bf170c92f3093de34f1401f49897d9734f740a0deef87076666a548cc39f0');
  for(const member of kits.find(row=>row.revision===9).members)assert(archived.releases.some(row=>
    row.id===member.id&&row.version===member.version),'historical collection member must retain its recorded release: '+member.id+'@'+member.version);
  const publication=snapshots.find(row=>row.source.kind==='official-builder'&&
    row.collections.some(collection=>collection.id==='reading-kit'&&collection.revision===10));
  assert(publication,'current collection must have an official-builder snapshot');
  assert.deepEqual(publication.collections,OFFICIAL_COLLECTIONS);
  // Revision 10 pins the catalog at publication. Individual tools can advance.
  assert.equal(publication.source.identity,'sha256:4fc6c8df69321c9bf9b5812c3e3a25d9a6770b54efdd998b97b196a657cf6926');
  assert.equal(publication.source.identity,'sha256:'+createHash('sha256').update(JSON.stringify(publication.catalog)).digest('hex'));
  for(const member of current.members){
    const matches=row=>row.id===member.id&&row.version===member.version;
    const pinned=publication.catalog.apps.find(matches);
    assert(pinned,'collection must pin a published release: '+member.id+'@'+member.version);
    assert.deepEqual(archived.releases.find(matches),pinned);
  }
  assert.deepEqual(kits.find(row=>row.revision===5).members,[
    {id:'opendesk/reading-toc',version:'1.0.4'},
    {id:'opendesk/web-markdown-clipper',version:'1.0.1'},
    {id:'opendesk/quick-notes',version:'1.1.8'}]);
  assert.deepEqual(kits.find(row=>row.revision===3).members,[
    {id:'opendesk/reading-toc',version:'1.0.3'},
    {id:'opendesk/web-markdown-clipper',version:'1.0.0'},
    {id:'opendesk/quick-notes',version:'1.1.8'}]);
});

test('R5 immutable archive conflicts reject same-version bytes and same-revision replacement',async()=>{
  const fixtures=await officialFixtures(),snapshots=await loadMarketSnapshots();
  const merged=mergeMarketReleases(snapshots,fixtures.catalog,OFFICIAL_COLLECTIONS);
  for(const release of fixtures.catalog.apps)
    assert.equal(merged.releases.find(row=>row.id===release.id&&row.version===release.version)?.sha256,release.sha256);
  assert(merged.releases.some(row=>row.id==='opendesk/reading-toc'&&row.version==='1.0.2'));
  assert.equal(merged.collections.length,OFFICIAL_COLLECTIONS.length);
  // Modern official tools can all be newer than the archived versions.
  // Inject an actual archived identity with a conflicting hash to exercise
  // the immutable-release guard without assuming a live version stays pinned.
  const archived=snapshots.flatMap(snapshot=>snapshot.catalog.apps)
    .find(saved=>fixtures.catalog.apps.some(current=>current.id===saved.id));
  assert(archived,'conflict fixture requires a historical archived release');
  const changed=structuredClone(fixtures.catalog);
  changed.apps=changed.apps.map(current=>current.id===archived.id
    ? {...archived,sha256:'0'.repeat(64)}:current);
  assert.throws(()=>mergeMarketReleases(snapshots,changed,OFFICIAL_COLLECTIONS),/Immutable release conflict/);
  const sets=structuredClone(OFFICIAL_COLLECTIONS);sets.find(r=>r.revision===1).members[0].version='9.0.0';
  assert.throws(()=>mergeMarketReleases(snapshots,fixtures.catalog,sets),/Immutable collection conflict/);
});
test('R5 independent website build is reproducible, self-contained and replaces only generated output',async()=>{
  const tmp=await mkdtemp(join(tmpdir(),'opendesk-r5-site-test-')),dest=join(tmp,'site');
  try{
    const env={OPENDESK_MARKET_SITE_OUTPUT:dest,OPENDESK_MARKET_BUILD_MODE:'development'};
    const project=join(tmp,'site-only');
    await mkdir(project);
    await writeFile(join(project,'tool.config.json'),JSON.stringify({id:'market-site-only',version:'1.0.0',
      title:'Site-only app',description:'A portable package distributed only by the market site.',capabilities:[],
      files:{html:'index.html',css:'style.css',js:'main.js'}}));
    await writeFile(join(project,'index.html'),'<main>Site-only app</main>');
    await writeFile(join(project,'style.css'),'');
    await writeFile(join(project,'main.js'),'void 0;');
    const options={env,projects:[project]};
    const first=await buildMarketSite(options);await writeFile(join(dest,'stale-file.txt'),'old');
    await assert.rejects(buildMarketSite(options),/Untracked previous market output/);
    assert.equal(await readFile(join(dest,'stale-file.txt'),'utf8'),'old','unknown output is retained for its owner');
    await rm(join(dest,'stale-file.txt'));
    const second=await buildMarketSite(options);assert.equal(first.buildId,second.buildId);
    await assert.rejects(access(join(dest,'stale-file.txt')));
    for(const route of ['index.html','apps/opendesk/markdown-workbench/versions/1.0.1/index.html','collections/reading-kit/revisions/1/index.html','how-to-install/index.html','404.html'])
      assert.match(await readFile(join(dest,route),'utf8'),/<title>[^<]+<\/title>/);
    const fixed=await readFile(join(dest,'apps/opendesk/quick-notes/versions/1.1.1/index.html'),'utf8');
    assert.match(fixed,/canonical/);assert.match(fixed,/1\.1\.1/);
    const manifest=JSON.parse(await readFile(join(dest,'site-build.json'),'utf8'));
    const help=await readFile(join(dest,'how-to-install/index.html'),'utf8');
    assert.match(help,/扩展 → 更多 → 导入扩展…/);
    const catalog=JSON.parse(await readFile(join(dest,'catalog.json'),'utf8'));
    assert(catalog.downloads.length>0,'the market distributes fixed packages independently of the host build');
    const markdownRelease=catalog.downloads.find(row=>row.marketId==='opendesk/markdown-workbench'&&row.version==='1.0.8');
    const siteOnlyRelease=catalog.downloads.find(row=>row.marketId==='opendesk/market-site-only');
    const cookieRelease=catalog.downloads.find(row=>row.marketId==='opendesk/cookie-editor'&&
      catalog.recommended.some(app=>app.id===row.marketId&&app.version===row.version));
    assert(markdownRelease&&siteOnlyRelease&&cookieRelease);
    for(const release of catalog.downloads){
      const path=release.packagePath.slice(1),bytes=await readFile(join(dest,path));
      assert.equal(bytes.length,release.bytes);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),release.sha256);
      assert(manifest.files.some(row=>row.path===path&&row.sha256===release.sha256));
      const filename=release.marketId.split('/').at(-1)+'-'+release.version+'.opendesk-tool.json';
      const fixedPath=release.marketId+'/versions/'+release.version+'/';
      const routes=['apps/'+fixedPath,'install/'+fixedPath];
      if(release===markdownRelease)routes.push('apps/'+release.marketId+'/');
      for(const route of routes){
        const html=await readFile(join(dest,route,'index.html'),'utf8');
        const download=html.match(/<a\b[^>]*\bdata-package-download\b[^>]*>.*?<\/a>/s)?.[0];
        assert(download?.includes('data-package-download href="'+release.packagePath+'" download="'+filename+'"'),route);
        const buttons=html.match(/<div class="app-install-buttons" role="group"[^>]*>(.*?)<\/div>/)?.[1]??'';
        assert.match(buttons,/<button\b[^>]*\bid="open-review"[^>]*>安装<\/button>/,route);
        assert.match(download,/<svg\b.*<\/svg>下载应用包<\/a>/);
        assert(!buttons.includes(download),route);
        if(route.startsWith('apps/')||buttons.includes('data-quick-install')){
          assert.match(download,/\shidden(?:\s|>)/,route);
        }else{
          assert.doesNotMatch(download,/\shidden(?:\s|>)/,route);
        }
        assert.match(html,/<a\b[^>]*\bhref="\/how-to-install\/#import-package"/);
        assert.doesNotMatch(html,/id="version-select"|版本记录/);
        if(release===markdownRelease){
          const automatic=html.match(/<a\b[^>]*\bdata-quick-install\b[^>]*>自动安装<\/a>/)?.[0];
          assert(automatic?.includes('data-quick-install href="/apps/'+fixedPath+'?install=1"'),route);
        }else if(release===siteOnlyRelease||release===cookieRelease||release.marketId===markdownRelease.marketId){
          assert.doesNotMatch(html,/<a\b[^>]*\bdata-quick-install\b/);
        }
      }
    }
    for(const {id,version} of catalog.unavailableReleases){
      for(const prefix of ['apps','install']){
        const html=await readFile(join(dest,prefix,id,'versions',version,'index.html'),'utf8');
        assert.doesNotMatch(html,/data-package-download|id="open-review"|<a\b[^>]*\bdata-quick-install\b/);
        assert.match(html,/此固定版本暂无可下载的应用包/);
      }
    }
    await assert.rejects(buildMarketSite({env:{...env,OPENDESK_MARKET_SITE_OUTPUT:'src'}}),/may not replace/);
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('development market declares only opendesk and rejects the retired LAN companion build option',async()=>{
  const tmp=await mkdtemp(join(tmpdir(),'opendesk-lan-companion-'));
  try{
    const origin='http://192.168.1.10:43136';
    const env={OPENDESK_MARKET_BUILD_MODE:'development',OPENDESK_MARKET_DEV_ORIGIN:origin,
      OPENDESK_MARKET_SITE_OUTPUT:join(tmp,'site')};
    await assert.rejects(buildMarketSite({env:{...env,OPENDESK_MARKET_LAN_EXTENSION_ZIP:'legacy.zip'}}),
      /OPENDESK_MARKET_LAN_EXTENSION_ZIP is retired/);
    const {output,extensionId}=await buildMarketSite({env});
    assert.equal(extensionId,null);
    const channelJson=JSON.parse(await readFile(join(output,'channel.json'),'utf8'));
    assert.equal(channelJson.discovery,'runtime-v1');
    assert.equal(channelJson.extensionId,null);
    assert.equal(channelJson.legacyExtensionId,undefined);
    const helpHtml=await readFile(join(output,'how-to-install/index.html'),'utf8');
    assert.match(helpHtml,/<meta name="opendesk" content="opendesk\.market\.intent\.v1">/);
    assert.match(helpHtml,/data-extension-guide/);
    assert.doesNotMatch(helpHtml,/meta\[name=|opendesk-id|GrayDove-LAN-Quick/);
    const detailHtml=await readFile(join(output,'apps/opendesk/markdown-workbench/versions/1.0.8/index.html'),'utf8');
    assert.match(detailHtml,/<meta name="opendesk" content="opendesk\.market\.intent\.v1">/);
    assert.doesNotMatch(detailHtml,/opendesk-id|name="opendesk-market(?:-receiver)?"|data-lan-recovery|GrayDove-LAN-Quick/);
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('R5 CI watches package-coupled Workspace inputs without expanding market trust',async()=>{
  const workflow=await readFile('.github/workflows/app-market-r3.yml','utf8');
  const trigger=workflow.split('  workflow_dispatch:')[0];
  assert(trigger.includes('push:')&&trigger.includes('branches: [main]'));
  const paths=[...trigger.matchAll(/^\s+- '([^']+)'/gm)].map(([,path])=>path);
  for(const path of [
    'src/native-agent/workspace.html',
    'src/native-agent/workspace*.js',
    'src/native-agent/workspace*.css',
    'src/native-agent/settings.*',
    'src/ui/design-*.css',
    'scripts/build-workspace-style.mjs',
    'scripts/verify-package.mjs',
    '.github/workflows/app-market-r3.yml'
  ])assert(paths.includes(path),'Native R5 build trigger must cover '+path);
  assert(!paths.includes('src/native-agent/**'),'avoid retriggering the whole R5 suite for unrelated Native Agent edits');
});
