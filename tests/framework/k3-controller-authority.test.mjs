import {createCloudService} from '../../src/cloud-control/service.js';
import {createCloudConnection} from '../../src/cloud-control/connection.js';
import {loadFakeBuiltin,fakeBuiltinSource} from '../environment/builtin-support.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {runInNewContext} from 'node:vm';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {WebSocket} from 'ws';
import {openProvider} from '../../scripts/cloud-control/provider.mjs';
import {createRunAuthority} from '../../src/platform/host/authority.js';
import {createSdkBroker} from '../../src/platform/host/sdk-broker.js';
import {recoverHostTab} from '../../src/platform/host/broker.js';
import {createStorageMethods} from '../../src/platform/storage/repository.js';
import {createHostClient} from '../../src/platform/host/client.js';
import {createRunHost} from '../../src/run-host.js';
import {createRunContext} from '../../src/framework/context.js';
import {CONTRACT_VERSION, CONTRACT_HASH, canonical, digest, digestUtf8} from '../../src/platform/protocol.js';
import {encodeValue, decodeValue} from '../../src/platform/page-port/codec.js';
import {encodeValue as controlEncode, decodeValue as controlDecode} from '../../src/framework/control/value.js';
import {createTaskPackage,TASK_MANIFEST_FORMAT,installedKey} from '../../src/platform/tasks/contract.js';
import {createContextMenuHost} from '../../src/platform/chrome/context-menus.js';
import {readAppServiceInstallation} from '../../src/platform/tasks/app-service-installation.js';
import {SIDEBAR_TOOL_STORE,sidebarToolStorageKey} from '../../src/ui/sidebar-tools/package.js';
import {TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {CLOUD_RUNNER_DOCUMENT_PATH} from '../../src/tool-document-url.js';

// Real scheduled app admission, Authority journal and trusted storage Host;
// only Chrome callbacks and Web Locks are replaced here.
async function appServiceAuthorityFixture(t) {
  const f=await fixture(),generation='12345678-1234-4123-8123-123456789abc';
  const js='async function main(){return await browser.storage.local.getQuota();}';
  const tool={format:'opendesk.sidebar-tool.v2',id:'authority-service',version:'1.0.0',title:'Authority service',
    description:'App service Authority regression',capabilities:['browser.storage','browser.scheduler'],
    html:'<main>Service</main>',css:'',js:'void 0;',requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]},
    background:{kind:'opendesk.app-service.v1',js,sha256:await digestUtf8(js)}};
  const local={[SIDEBAR_TOOL_STORE]:[tool],[TOOL_REVOCATION_EPOCHS_STORE]:{[tool.id]:generation}};
  let writes=0,hostCalls=0,loseWriteReply=false,onDataRead=async()=>{};
  const dataKey=sidebarToolStorageKey(tool.id);
  f.api.storage={local:{async get(keys){
    if(loseWriteReply&&writes&&keys===dataKey)throw new Error('Storage readback unavailable');
    const value=Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(key=>[key,structuredClone(local[key])]));
    if(keys===dataKey)await onDataRead();
    return value;
  },async set(rows){
    writes++;Object.assign(local,structuredClone(rows));
    if(loseWriteReply)throw new Error('Storage write callback lost');
  }},onChanged:event()};
  f.api.storage.session=f.api.storage.local;
  const alarms=new Map();
  f.api.alarms={getAll:async()=>[...alarms.values()],create:async(name,{when})=>alarms.set(name,{name,scheduledTime:when}),
    clear:async name=>alarms.delete(name)};
  f.sender.url=f.api.runtime.getURL(CLOUD_RUNNER_DOCUMENT_PATH);f.sender.documentId='app-host-doc';delete f.sender.tab;
  f.api.runtime.getContexts=async()=>[{contextType:'OFFSCREEN_DOCUMENT',documentId:f.sender.documentId,
    documentUrl:f.sender.url,frameId:0,incognito:false}];
  await f.register();
  const oldLocks=Object.getOwnPropertyDescriptor(navigator,'locks');
  Object.defineProperty(navigator,'locks',{configurable:true,value:{request:async(...args)=>args.at(-1)()}});
  t.after(()=>{if(oldLocks)Object.defineProperty(navigator,'locks',oldLocks);else delete navigator.locks;});
  const host=createContextMenuHost({api:f.api,lockManager:navigator.locks,logger:{warn(){}}});
  const previous=Object.getOwnPropertyDescriptor(globalThis,'__opendeskBrowserAppService');
  Object.defineProperty(globalThis,'__opendeskBrowserAppService',{configurable:true,value:async request=>{
    hostCalls++;return host.handleService(request);
  }});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'__opendeskBrowserAppService',previous);
    else delete globalThis.__opendeskBrowserAppService;});
  const {binding}=await readAppServiceInstallation(f.api,tool.id);
  const owner={kind:'installed-tool-owned',toolId:tool.id,toolVersion:tool.version,packageHash:binding.packageHash,
    epoch:generation,installEpoch:generation};
  let time=Date.now();f.clock.now=()=>time;
  const request={service:'background',schedule:{kind:'interval',expression:'1m'}};
  await f.authority.schedules.create(request,owner,{kind:'trusted-app-service-schedule-intent-v1',request});
  time+=61000;
  const {fires:[fire]}=await f.authority.listDueSchedules({profile:'app-service'},f.sender);
  assert.ok(fire,'A real approved schedule occurrence is required');
  const run=await f.authority.startControllerRun({profile:'app-service',appId:tool.id,scheduledFireId:fire.fireId,
    expectedScheduleOwner:fire.expectedScheduleOwner,requestId:fire.fireId,deadlineAt:time+30000},f.sender);
  const envelope=(method,args={},requestId=crypto.randomUUID())=>({requestId,identity:run.identity,revision:run.revision,
    target:run.target,operation:{kind:'browser-sdk',method,args:controlEncode([args])}});
  const send=input=>f.authority.controllerOperation({envelope:input},f.sender);
  const call=async(method,args)=>{const reply=await send(envelope(method,args));
    if(reply.error)throw Object.assign(new Error(reply.error.message),reply.error);return reply;};
  return {...f,tool,local,dataKey,run,envelope,send,call,binding,
    counts:()=>({writes,hostCalls}),loseWriteReply:()=>{loseWriteReply=true;},
    onDataRead:fn=>{onDataRead=fn;},advance:ms=>{time+=ms;}};
}

test('app-service Authority saves a no-effect read failure, replays it and allows caught errors to finish',async t=>{
  const f=await appServiceAuthorityFixture(t);
  await f.call('browser.storage.local.set',{items:{a:'a'.repeat(7000)}});
  await f.call('browser.storage.local.set',{items:{b:'b'.repeat(7000)}});
  const input=f.envelope('browser.storage.local.get',{keys:['a','b']},'oversized-read');
  let caught;
  try{const reply=await f.send(input);if(reply.error)throw Object.assign(new Error(reply.error.message),reply.error);}
  catch(error){caught=error;}
  assert.equal(caught?.code,'E_LIMIT');
  const operation=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===input.requestId);
  assert.equal(operation.state,'durable');assert.equal(operation.effectState,'failure-observed');
  assert.equal(operation.reply.error.code,'E_LIMIT');assert.equal(operation.submissionCount,1);
  assert.equal((await f.rows('runs')).find(row=>row.runId===f.run.runId&&row.tag==='controller-run').state,'running');
  const before=f.counts();
  assert.deepEqual(await f.send(structuredClone(input)),operation.reply);
  assert.deepEqual(f.counts(),before,'Replay must not invoke the Host or dispatch storage again');
  await f.call('browser.storage.local.getQuota');
  const finished=await f.finish(f.run);
  assert.equal(finished.run.state,'completed');assert.equal(finished.result.outcome.ok,true);
});

test('app-service Authority keeps a dispatched write without a receipt unknown and never replays it',async t=>{
  const f=await appServiceAuthorityFixture(t),input=f.envelope('browser.storage.local.set',{items:{written:true}});
  f.loseWriteReply();
  await assert.rejects(f.send(input));
  assert.equal(f.local[f.dataKey].written,true,'The write actually happened before its callback was lost');
  const operation=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===input.requestId);
  assert.equal(operation.state,'effect_unknown');assert.equal(operation.reply,undefined);assert.equal(operation.submissionCount,1);
  assert.equal((await f.rows('runs')).find(row=>row.runId===f.run.runId&&row.tag==='controller-run').state,'paused_unknown');
  const before=f.counts();
  await assert.rejects(f.send(input),code('E_EFFECT_UNKNOWN'));
  assert.deepEqual(f.counts(),before);
  const finishRequest={requestId:'finish-unknown-write'};
  const finished=await f.finish(f.run,'succeeded',finishRequest);
  assert.equal(finished.run.state,'failed');
  assert.equal(finished.result.state,'failed');
  assert.equal(finished.result.outcome.ok,false);
  assert.equal(finished.result.outcome.error.code,'E_EFFECT_UNKNOWN');
  assert.deepEqual(await f.finish(f.run,'succeeded',finishRequest),finished);
  await assert.rejects(f.finish(f.run,'succeeded',{...finishRequest,valueWire:encodeValue(true)}),code('E_REQUEST_CONFLICT'));
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.envelope?.requestId===input.requestId),operation);
  assert.deepEqual(f.counts(),before);
});

test('app-service Authority no-effect failure delivery and replay retain stop, deadline and installation fences',async t=>{
  for(const name of ['stop','deadline','binding','generation'])await t.test(name,async t=>{
    const f=await appServiceAuthorityFixture(t);
    await f.call('browser.storage.local.set',{items:{a:'a'.repeat(7000)}});
    await f.call('browser.storage.local.set',{items:{b:'b'.repeat(7000)}});
    const input=f.envelope('browser.storage.local.get',{keys:['a','b']});
    f.onDataRead(async()=>{
      f.onDataRead(async()=>{});
      if(name==='stop')await f.authority.stopControllerRun({runId:f.run.runId,requestId:crypto.randomUUID()},f.sender);
      else if(name==='deadline')f.advance(30001);
      else if(name==='binding')f.local[SIDEBAR_TOOL_STORE][0].version='1.0.1';
      else f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='changed-generation';
    });
    const expected=name==='stop'?'E_CANCELLED':name==='deadline'?'E_TIMEOUT':'E_OWNER';
    await assert.rejects(f.send(input),code(expected));
    const operation=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===input.requestId);
    assert.equal(operation.state,'durable');assert.equal(operation.reply.error.code,'E_LIMIT');
    const before=f.counts();await assert.rejects(f.send(input),code(expected));assert.deepEqual(f.counts(),before);
  });
});

// Transaction/Chrome callback oracle: public product authority and repository,
// plus a physical Node Worker for host ordering. Native extension proof is separate.
function serialStore() {
  let rows = new Map(), tail = Promise.resolve(); const writes = [];
  return {writes, transaction(names, mode, body) {
    const next = tail.then(async () => {
      const copy = structuredClone(rows), changes = [];
      const store = name => { assert.ok(names.includes(name)); if (!copy.has(name)) copy.set(name, new Map()); return copy.get(name); };
      const cursor = (n,{prefix,offset=0,limit=50,direction='next'},keysOnly=false) => {
        const keys=[...store(n).keys()].filter(key=>typeof key==='string'&&key.startsWith(prefix)).sort();
        if(direction==='prev')keys.reverse();
        return keys.slice(offset,offset+limit).map(key=>keysOnly?key:structuredClone(store(n).get(key)));
      };
      const tx = {get: async (n,k) => structuredClone(store(n).get(k)), all: async n => [...store(n).values()].map(v => structuredClone(v)),
        put: async (n,v,k) => { store(n).set(k, structuredClone(v)); changes.push({store:n, key:k, value:structuredClone(v)}); },
        delete: async (n,k) => store(n).delete(k),
        keys: async (n,options) => cursor(n,options,true),
        scan: async (n,options) => cursor(n,options,false)};
      const result = await body(tx); if (mode === 'readwrite') { rows = copy; writes.push(...changes); } return result;
    }); tail = next.catch(() => {}); return next;
  }};
}
const event = () => ({addListener() {}, removeListener() {}});
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const realLocalProviderTransport = globalThis.fetch;
const code = expected => error => error.code === expected;
async function fixture() {
  const storage = serialStore(), calls = [], frames = new Map([[2, [{frameId:0, documentId:'doc-top', documentLifecycle:'active', errorOccurred:false, url:'https://a.example/page'},
    {frameId:7, documentId:'doc-child', url:'https://b.example/frame', parentFrameId:0}]]]);
  const tabs = new Map([[2, {id:2, incognito:false, url:'https://a.example/page'}]]), clock = {now:() => Date.now()};
  let authority, serial = 0, allowed = true, beforeReply;
  const api = {runtime:{id:'extension', getURL:p => `chrome-extension://extension/${p}`,
    getContexts:async(query={})=>[...frames].flatMap(([tabId,values])=>values.filter(f=>f.url.startsWith('chrome-extension:')).map(f=>({tabId,frameId:f.frameId,documentId:f.documentId,documentUrl:f.url})))
      .filter(context => !query.documentIds || query.documentIds.includes(context.documentId))},
    permissions:{contains:async () => allowed},
    tabs:{get:async tabId => { const tab = tabs.get(tabId); if (!tab) throw new Error('No tab with id'); return tab; },
      create:async options => { const id = ++serial + 20; calls.push({method:'create', id}); tabs.set(id,{id,incognito:false,...options});
        frames.set(id,[{frameId:0,documentId:'bootstrap-'+id,url:options.url}]); return tabs.get(id); },
      update:async (id, options) => { calls.push({method:'update',id}); tabs.get(id).url=options.url;
        frames.set(id,[{frameId:0,documentId:'owned-'+id,url:options.url}]); return tabs.get(id); },
      remove:async id => { calls.push({method:'remove',id}); tabs.delete(id); frames.delete(id); },
      sendMessage(id, message, options, callback) {
        calls.push({method:message.action, id, options}); let reply;
        if (message.action === 'ping') reply = {type:message.type, ready:true};
        else if (message.action === 'execute') { const e = message.envelope; beforeReply?.(e); reply = {requestId:e.requestId,
          runId:e.identity.runId, ownerEpoch:e.identity.ownerEpoch, value:controlEncode(e.target.frameId === 7 ? 'Child' : 'Top')}; }
        else reply = {type:message.type, cancelled:true};
        queueMicrotask(() => callback(reply));
      }, onRemoved:event()},
    webNavigation:{getAllFrames({tabId}, callback) { const value=(frames.get(tabId) || []).filter(f=>!f.url.startsWith('chrome-extension:')); if (callback) queueMicrotask(() => callback(value)); return Promise.resolve(value); },
      onCommitted:event(),onCompleted:event(),onDOMContentLoaded:event(),onErrorOccurred:event()},
    userScripts:{getScripts:async()=>[], execute:async options=>{
      calls.push({method:'userScripts.execute',options});
      const frame=frames.get(options.target.tabId).find(f=>options.target.documentIds.includes(f.documentId));
      return [{frameId:frame.frameId,documentId:frame.documentId,
        // Native Chrome serializes page-realm results before broker delivery.
        // Keep the generated wire unchanged while crossing that JSON boundary.
        result:JSON.parse(JSON.stringify(await runInNewContext(options.js[0].code,{TextEncoder,performance,crypto})))}];
    }}, scripting:{executeScript:(_p,cb)=>cb([])}};
  Object.assign(storage,createStorageMethods(storage,{clock}));
  let builtinSource=fakeBuiltinSource;
  authority = createRunAuthority({cloudFactory:createCloudService,loadBuiltin:async()=>builtinSource,storage,api,session:'browser-session',clock});
  const sender = {id:'extension',url:api.runtime.getURL('sidepanel.html'),documentId:'host-doc',frameId:0,
    documentLifecycle:'active',tab:{id:1,incognito:false}};
  const register = async (actual=sender, instance='host-one') => authority.registerHost({hostInstanceId:instance,
    claimedContractVersion:CONTRACT_VERSION,claimedContractHash:CONTRACT_HASH},actual);
  frames.set(1,[{frameId:0,documentId:sender.documentId,url:sender.url}]);
  const registration = await register();
  const rows = name => storage.transaction([name],'readonly',tx=>tx.all(name));
  const commit = (sourceUtf8='return params;',expectedRevision=0) => authority.commitControllerScript({scriptId:'script',sourceUtf8,expectedRevision},sender);
  const start = (revision,target={mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},extra={}) => authority.startControllerRun({requestId:crypto.randomUUID(),
    scriptId:'script',revision:revision.revision,contentHash:revision.contentHash,paramsWire:encodeValue({no:false,zero:0}),target,deadlineAt:Date.now()+30000,...extra},sender);
  const finish = (run,status='succeeded',extra={}) => authority.finishControllerRun({runId:run.runId,requestId:crypto.randomUUID(),status,
    valueWire:encodeValue(false),workerRetired:true,...extra},sender);
  return {storage,api,authority,sender,registration,register,rows,commit,start,finish,calls,frames,tabs,clock,
    setBuiltin:value=>{builtinSource=value;},setAllowed:value=>{allowed=value;},beforeReply:fn=>{beforeReply=fn;}};
}

// Build the proof through the real component Authority and immutable package
// pipeline. The browser callbacks above are doubles, not native acceptance.
async function installedTaskFixture({permissions=['page.automation']}={}){
  const f=await fixture(),source='async function main(){return await page.title();}';
  const revision=await f.commit(source),proof=await f.start(revision);
  const operation=(run,kind,method,args=[])=>({requestId:crypto.randomUUID(),identity:run.identity,
    revision:run.revision,target:run.target,operation:{kind,method,args:controlEncode(args)}});
  await f.authority.controllerOperation({envelope:operation(proof,'packaged','title')},f.sender);
  await f.finish(proof);await f.authority.retireControllerTarget({runId:proof.runId},f.sender);
  const manifest={format:TASK_MANIFEST_FORMAT,taskId:'authorization.demo',version:'1.0.0',title:'Authorization fixture',
    description:'Program authorization component regression',author:'OpenDesk',source:'fixture',siteOrigins:['https://a.example'],
    permissions,entryFormat:'async-main',program:{revision:1,sourceHash:await digestUtf8(source)},
    paramsSchema:{type:'object',properties:{no:{type:'boolean',title:'No'},zero:{type:'number',title:'Zero'}},required:[],additionalProperties:false}};
  async function installPackage(input,expected){
    const pkg=await createTaskPackage(input,source),base={taskId:input.taskId,version:input.version};
    await f.authority.importTaskPackage({package:pkg},f.sender);
    await f.authority.verifyTaskCandidate({...base,runId:proof.runId},f.sender);
    await f.authority.makeTaskAvailable({...base,manifestHash:pkg.manifestHash},f.sender);
    await f.authority.installTask({...base,manifestHash:pkg.manifestHash,expectedInstalledVersion:expected?.version??null,
      expectedGeneration:expected?.generation??null,expectedInstallationId:expected?.installationId??null},f.sender);
    return f.authority.resolveInstalledTask({taskId:input.taskId},f.sender);
  }
  const resolved=await installPackage(manifest),base={taskId:manifest.taskId,version:manifest.version};
  const startTask=(row=resolved,extra={})=>f.start(row,undefined,{scriptId:row.scriptId,
    expectedTaskGeneration:row.generation,expectedTaskInstallationId:row.installationId,...extra});
  const installClaim=row=>({taskId:row.taskId,version:row.version,expectedGeneration:row.generation,expectedInstallationId:row.installationId});
  return {...f,operation,base,resolved,manifest,installPackage,startTask,installClaim};
}

async function networkRunFixture(t, fetchImpl) {
  const f=await fixture(), origin='https://other.example', calls={request:0,fetch:0};
  let allowed=true;
  f.api.permissions.contains=async({origins})=>origins.every(value=>value!==origin+'/*'||allowed);
  f.api.permissions.request=async()=>{calls.request++;throw new Error('Ordinary runs must never request permissions');};
  t.mock.method(globalThis,'fetch',async(...args)=>{
    calls.fetch++;
    return fetchImpl ? fetchImpl(...args) : new Response(JSON.stringify({privateValue:'synthetic network result'}),
      {status:200,headers:{'content-type':'application/json'}});
  });
  const revision=await f.commit(),run=await f.start(revision,undefined,{networkOrigins:[origin]});
  const envelope={requestId:'extra-origin-once',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:origin+'/record'}])}};
  return {...f,origin,revision,run,envelope,networkCalls:calls,setNetworkAllowed:value=>{allowed=value;},
    read:()=>f.authority.controllerOperation({envelope},f.sender)};
}

async function locatorNavigationFixture({dropCommit=false,redirect='https://a.example/results',stop=false,installed=false}={}) {
  const f=installed?await installedTaskFixture():await fixture();
  const run=installed?await f.startTask():await f.start(await f.commit('async function main(){return await page.url();}'));
  const event=()=>{const listeners=new Set();return {addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn),
    emit:details=>{for(const fn of listeners)fn(details);}};};
  for(const key of ['onBeforeNavigate','onCommitted','onDOMContentLoaded','onCompleted','onErrorOccurred'])f.api.webNavigation[key]=event();
  let clicks=0,fenced;
  f.api.tabs.sendMessage=(_id,message,_options,callback)=>{
    if(message.action==='ping'){callback({type:message.type,ready:true});return;}
    const e=message.envelope;
    const answer=value=>callback({requestId:e.requestId,runId:e.identity.runId,ownerEpoch:e.identity.ownerEpoch,value:controlEncode(value)});
    if(e.operation.method==='locatorPrepare')answer({ready:true,token:'prepared'});
    else if(e.operation.method==='locatorCommit'){
      clicks++;
      const details={tabId:2,frameId:0,documentId:'after-click',url:redirect};
      f.frames.set(2,[{frameId:0,documentId:details.documentId,url:redirect}]);f.tabs.get(2).url=redirect;
      fenced=f.authority.invalidateControllerTarget(details);
      f.api.webNavigation.onCommitted.emit(details);f.api.webNavigation.onCompleted.emit(details);
      if(stop){f.authority.stopControllerRun({runId:run.runId,requestId:crypto.randomUUID()},f.sender)
        .then(()=>answer({committed:true})).catch(()=>{});}
      else if(!dropCommit)answer({committed:true});
    }else answer(redirect);
  };
  const context=createRunContext({identity:run.identity,revision:run.revision,target:run.target,dom:null,
    transport:{request:envelope=>f.authority.controllerOperation({envelope},f.sender)}});
  return {...f,run,context,get clicks(){return clicks;},fenced:()=>fenced};
}
test('Locator navigation Authority persists one intent, native handoff and next-document reads',async()=>{
  const f=await locatorNavigationFixture();
  try{
    await f.context.page.locator('#submit').click({waitUntil:'load',timeout:1000});
    assert.deepEqual(await f.fenced(),[]);
    assert.equal(f.clicks,1);assert.equal(f.context.target.documentId,'after-click');
    assert.equal(await f.context.page.url(),'https://a.example/results');
    const op=(await f.rows('commandJournal')).find(row=>row.tag==='controller-navigation');
    assert.equal(op.state,'durable');assert.equal(op.submissionCount,1);
    assert.equal(op.targetTransition.to.documentId,'after-click');
    const saved=(await f.rows('runs')).find(row=>row.runId===f.run.runId);
    assert.equal(saved.target.documentId,'after-click');assert.equal(saved.navigationRequestId,undefined);
    const finished=await f.finish(f.run);
    assert.equal(finished.run.outcomeUncertain,false);
    await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);
  }finally{f.context.dispose();}
});
test('Locator navigation Authority lost callback stays unknown and cannot replay the click',async()=>{
  const f=await locatorNavigationFixture({dropCommit:true});
  try{
    await assert.rejects(f.context.page.locator('#submit').click({waitUntil:'load',timeout:100}),code('E_TIMEOUT'));
    const op=(await f.rows('commandJournal')).find(row=>row.tag==='controller-navigation');
    assert.equal(op.state,'effect_unknown');assert.equal(f.clicks,1);
    await assert.rejects(f.authority.controllerOperation({envelope:op.envelope},f.sender),code('E_EFFECT_UNKNOWN'));
    assert.equal(f.clicks,1);
  }finally{f.context.dispose();}
});
test('unknown navigation remains visible after Stop or lost Host without replacing the terminal reason',async t=>{
  for(const end of ['stop','host-gone','stop-then-host-gone'])await t.test(end,async t=>{
    const f=await locatorNavigationFixture({dropCommit:true,installed:true});
    t.after(()=>f.context.dispose());
    const {runId}=f.run;
    await assert.rejects(f.context.page.locator('#submit').click({waitUntil:'load',timeout:100}),code('E_TIMEOUT'));
    if(end!=='host-gone')await f.authority.stopControllerRun({runId,requestId:'stop-original'},f.sender);
    if(end==='stop'){
      const finished=await f.finish(f.run,'succeeded');
      assert.equal(finished.run.outcomeUncertain,true);
      await f.authority.retireControllerTarget({runId},f.sender);
    }else{
      f.frames.delete(1);
      await f.authority.recover();
    }
    const check=async sender=>{
      const snapshot=await f.authority.snapshotControllerRun({runId},sender);
      const state=end==='host-gone'?'interrupted':'stopped',reason=end==='host-gone'?'E_HOST_CLOSED':'E_CANCELLED';
      assert.equal(snapshot.run.state,state);
      assert.equal(snapshot.run.outcomeUncertain,true);
      assert.deepEqual(snapshot.run.taskInstallation,
        Object.fromEntries(['taskId','version','manifestHash','installationId','generation'].map(key=>[key,f.resolved[key]])));
      assert.equal(snapshot.run.revision.sourceHash,f.resolved.contentHash);
      assert.equal(snapshot.results.length,1);
      assert.equal(snapshot.results[0].state,state);
      assert.equal(snapshot.results[0].outcome.error.code,reason);
      assert.equal(snapshot.slotAvailable,true);
      return snapshot.results[0];
    };
    const sender={...f.sender,documentId:'refreshed-host'};
    f.frames.set(1,[{frameId:0,documentId:sender.documentId,url:sender.url}]);
    await f.register(sender,'refreshed-host');
    const saved=await check(sender);
    // An older, already settled Run can recover the bit from its journal.
    await f.storage.transaction(['runs'],'readwrite',async tx=>{
      const run=await tx.get('runs',runId);
      assert.equal(run.outcomeUncertain,true);
      delete run.outcomeUncertain;await tx.put('runs',run,runId);
    });
    await f.authority.recover();
    assert.deepEqual(await check(sender),saved);
    const effect=(await f.rows('commandJournal')).find(row=>row.tag==='controller-navigation');
    assert.equal(effect.state,'effect_unknown');assert.equal(effect.submissionCount,1);assert.equal(f.clicks,1);
    assert.equal(f.tabs.get(2)?.url,'https://a.example/results');
  });
});
test('RunHost settles a caught lost navigation callback as a durable failure',async t=>{
  for(const acknowledged of [true,false])await t.test(acknowledged?'Worker acknowledged':'Worker unacknowledged',async t=>{
    const f=await locatorNavigationFixture({dropCommit:true});
    t.after(()=>f.context.dispose());
    let executes=0,unknown;
    const controller=Object.fromEntries(['controllerOperation','stopControllerRun','finishControllerRun','snapshotControllerRun','retireControllerTarget']
      .map(method=>[method,request=>f.authority[method](request,f.sender)]));
    controller.startControllerRun=async()=>f.run;
    const client={ready:Promise.resolve(f.registration),controller,storage:{},pagePort:{},exportBridge:{},entitlement:{},runCommands:{},subscribeRun:()=>()=>{}};
    const host=createRunHost({api:f.api,client,document:undefined,templateModuleFactory:null,
      controllerFactory:({context})=>({async execute(){
        executes++;
        await assert.rejects(context.page.locator('#submit').click({waitUntil:'load',timeout:100}),code('E_TIMEOUT'));
        unknown=(await f.rows('commandJournal')).find(row=>row.tag==='controller-navigation');
        return {status:'succeeded',value:controlEncode({status:'stopped'})};
      },retired:Promise.resolve({acknowledged}),stop(){},close(){}})});
    t.after(()=>host.dispose());
    await host.start({scriptId:f.run.revision.scriptId,revision:f.run.revision.revision,
      contentHash:f.run.revision.sourceHash,target:f.run.target,params:{}});
    const finished=await host.completion;
    assert.equal(finished.state,'failed');
    assert.equal(finished.runId,f.run.runId);
    assert.equal(finished.result.resultId,f.run.resultId);
    assert.equal(finished.result.outcome.ok,false);
    assert.equal(finished.result.outcome.error.code,'E_EFFECT_UNKNOWN');
    assert.equal(unknown.state,'effect_unknown');assert.equal(unknown.submissionCount,1);
    assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-navigation'),unknown);
    assert.deepEqual((await f.rows('results')).filter(row=>row.runId===f.run.runId),[finished.result]);
    assert.equal(f.tabs.get(2)?.url,'https://a.example/results');
    assert.equal(f.calls.some(row=>row.method==='remove'),false);
    assert.equal(executes,1);assert.equal(f.clicks,1);
    const saved=(await f.rows('runs')).find(row=>row.runId===f.run.runId);
    assert.equal(saved.workerRetired,acknowledged);
    assert.equal(saved.retirementState,acknowledged?'released':'fenced');
    assert.equal(host.currentRun,acknowledged?null:f.run.runId);
    assert.equal(finished.retirement.releaseCount,acknowledged?1:0);
    if(!acknowledged)assert.equal(finished.retirement.reason,'worker-not-retired');
  });
});
test('Locator navigation Authority never adopts a cross-origin click redirect',async()=>{
  const f=await locatorNavigationFixture({redirect:'https://other.example/results'});
  try{
    await assert.rejects(f.context.page.locator('#submit').click({waitUntil:'load',timeout:500}));
    const saved=(await f.rows('runs')).find(row=>row.runId===f.run.runId);
    assert.equal(saved.target.documentId,'doc-top');assert.equal(f.clicks,1);
  }finally{f.context.dispose();}
});
test('Locator navigation Authority Stop fences a late click acknowledgement',async()=>{
  const f=await locatorNavigationFixture({stop:true});
  try{
    await assert.rejects(f.context.page.locator('#submit').click({waitUntil:'load',timeout:500}),code('E_CANCELLED'));
    const saved=(await f.rows('runs')).find(row=>row.runId===f.run.runId);
    assert.equal(saved.target.documentId,'doc-top');assert.equal(f.clicks,1);
    assert.notEqual(saved.state,'running');
  }finally{f.context.dispose();}
});

test('installed Task v1 cannot inherit Controller storage, cross-site HTTP or Cookie authority',async()=>{
  const f=await installedTaskFixture();
  await assert.rejects(f.startTask(f.resolved,{networkOrigins:['https://other.example']}),code('E_PERMISSION'));
  const run=await f.startTask(),before=f.calls.length;
  for(const [kind,method,args]of[
    ['service','APPSTORAGE_SETITEM',[{key:'other-program-private',value:'blocked'}]],
    ['service','AXIOS_GET',[{url:'https://other.example/private'}]],
    ['browser','cookies',[]],['browser','setCookie',[{name:'sid',value:'blocked'}]],
    ['browser','deleteCookie',['sid']],['browser','uploadFromUrl',['https://a.example/file']]
  ])await assert.rejects(f.authority.controllerOperation({envelope:f.operation(run,kind,method,args)},f.sender),code('E_CAPABILITY'));
  assert.equal(f.calls.length,before,'undeclared services must fail before any native dispatch');
  assert(!f.storage.writes.some(row=>row.value?.key==='other-program-private'));
  const reply=await f.authority.controllerOperation({envelope:f.operation(run,'packaged','title')},f.sender);
  assert(!reply.error,'declared page automation is still usable');
  await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
});

test('Task disable and re-enable fence old operations, old replies, late success and stale Run clicks',async()=>{
  const f=await installedTaskFixture(),run=await f.startTask(),oldClaim=f.installClaim(f.resolved),envelope=f.operation(run,'packaged','title');
  await f.authority.controllerOperation({envelope},f.sender);
  await f.authority.setInstalledTaskEnabled({...oldClaim,enabled:false},f.sender);
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_PERMISSION'));
  await assert.rejects(f.authority.setInstalledTaskEnabled({...oldClaim,enabled:true},f.sender),code('E_REVISION'));
  assert.equal((await f.finish(run)).run.state,'stopped');
  await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  await f.authority.setInstalledTaskEnabled({...oldClaim,expectedGeneration:oldClaim.expectedGeneration+1,enabled:true},f.sender);
  await assert.rejects(f.startTask(),code('E_REVISION'));
  const current=await f.authority.resolveInstalledTask({taskId:f.base.taskId},f.sender),next=await f.startTask(current);
  assert.equal(next.state,'running');await f.finish(next);await f.authority.retireControllerTarget({runId:next.runId},f.sender);
});

test('uninstall and same-version reinstall cannot reuse stale Run, Toggle, Install or Uninstall authorization',async()=>{
  const f=await installedTaskFixture(),old=f.resolved,claim=f.installClaim(old);
  await f.authority.uninstallTask(claim,f.sender);
  const current=await f.installPackage(f.manifest);
  assert.equal(current.generation,old.generation);assert.notEqual(current.installationId,old.installationId);
  await assert.rejects(f.startTask(old),code('E_REVISION'));
  await assert.rejects(f.authority.setInstalledTaskEnabled({...claim,enabled:false},f.sender),code('E_REVISION'));
  await assert.rejects(f.authority.uninstallTask(claim,f.sender),code('E_REVISION'));
  await assert.rejects(f.authority.installTask({...f.base,manifestHash:old.manifestHash,expectedInstalledVersion:old.version,
    expectedGeneration:old.generation,expectedInstallationId:old.installationId},f.sender),code('E_REVISION'));
  const run=await f.startTask(current);assert.equal(run.state,'running');
  await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
});

test('same-scope Task upgrade preserves installation while programs and versions cannot borrow each others approval',async()=>{
  const f=await installedTaskFixture(),a=f.resolved,b=await f.installPackage({...f.manifest,taskId:'authorization.other'});
  assert.notEqual(a.installationId,b.installationId);
  await assert.rejects(f.startTask(b,{expectedTaskInstallationId:a.installationId}),code('E_REVISION'));
  const upgraded=await f.installPackage({...f.manifest,version:'1.1.0'},a);
  assert.equal(upgraded.installationId,a.installationId);assert.equal(upgraded.generation,a.generation+1);
  await assert.rejects(f.startTask(a),code('E_PERMISSION'));
  const run=await f.startTask(upgraded),stored=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.equal(stored.installedTaskAuthorization.authorization.installationId,a.installationId);
  await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
});

test('proven legacy Task installs migrate once on new admission and cannot resurrect an old run',async()=>{
  const f=await installedTaskFixture(),oldRun=await f.startTask();
  await f.finish(oldRun);await f.authority.retireControllerTarget({runId:oldRun.runId},f.sender);
  const namespace=(await f.rows('runs')).find(row=>row.runId===oldRun.runId).namespace,key=installedKey(namespace,f.base.taskId);
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{const row=await tx.get('frameworkKV',key);delete row.authorization;await tx.put('frameworkKV',row,key);});
  const legacy=await f.authority.resolveInstalledTask({taskId:f.base.taskId},f.sender);
  assert.equal(legacy.installationId,null);assert.equal(legacy.generation,null);
  const run=await f.startTask(legacy),stored=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.equal(stored.installedTaskAuthorization.authorization.generation,1);
  assert.notEqual(stored.installedTaskAuthorization.authorization.installationId,f.resolved.installationId);
  await assert.rejects(f.authority.controllerOperation({envelope:f.operation(oldRun,'packaged','title')},f.sender),code('E_PERMISSION'));
  await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  await assert.rejects(f.startTask(legacy),code('E_REVISION'));
});

test('Sidebar captured URL rejects SPA change and pending navigation before creating a run',async () => {
  for(const pending of [false,true]) {
    const f=await fixture(), revision=await f.commit();
    if(pending) f.tabs.get(2).pendingUrl='https://a.example/next';
    else {f.frames.get(2)[0].url='https://a.example/next';f.tabs.get(2).url='https://a.example/next';}
    await assert.rejects(f.start(revision,{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top',expectedUrl:'https://a.example/page'}),{code:'E_DOCUMENT_STALE'});
    assert.equal((await f.rows('runs')).filter(row=>row.tag==='controller-run').length,0);
    assert.equal(f.calls.length,0);
  }
});

test('Sidebar URL changing during revision pinning fails durably and releases the slot without executing',async () => {
  const f=await fixture(), revision=await f.commit(), pin=f.storage.pinScriptRevision;
  f.storage.pinScriptRevision=async(...args)=>{
    const pinned=await pin(...args); f.frames.get(2)[0].url='https://a.example/next'; f.tabs.get(2).url='https://a.example/next'; return pinned;
  };
  await assert.rejects(f.start(revision,{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top',expectedUrl:'https://a.example/page'}),{code:'E_DOCUMENT_STALE'});
  const run=(await f.rows('runs')).find(row=>row.tag==='controller-run');
  assert.equal(run.state,'failed'); assert.equal(run.retirementState,'released');
  const result=(await f.rows('results')).find(row=>row.runId===run.runId);
  assert.equal(result.outcome.error.code,'E_DOCUMENT_STALE'); assert.equal(result.revision.sourceHash,revision.contentHash);
  assert.equal(f.calls.length,0);
});

test('an internal approval fence crossing during pinning rolls back owned Controller admission', async () => {
  const f=await fixture(), revision=await f.commit(), pin=f.storage.pinScriptRevision;
  const request={requestId:crypto.randomUUID(),scriptId:'script',revision:revision.revision,
    contentHash:revision.contentHash,paramsWire:encodeValue({}),target:{mode:'owned',url:'https://a.example/'},
    deadlineAt:Date.now()+30000};
  let approvalExpired=false,checks=0;
  f.storage.pinScriptRevision=async(...args)=>{
    const pinned=await pin(...args);
    approvalExpired=true;
    return pinned;
  };
  const expired=Object.assign(new Error('Original approval expired'),{code:'E_BRIDGE_TIMEOUT'});
  const assertAdmission=()=>{checks++;if(approvalExpired)throw expired;};
  const committedWrites=f.storage.writes.length;
  await assert.rejects(f.authority.startControllerRun(request,f.sender,assertAdmission),error=>error===expired);
  assert.equal(checks,2);
  assert.equal(f.storage.writes.length,committedWrites);
  assert.equal(f.calls.length,0);
  assert.equal((await f.authority.snapshotControllerRun({},f.sender)).slotAvailable,true);
});

test('a late commit acknowledgement retires the original Controller admission before owned tab creation', async () => {
  const f=await fixture(), revision=await f.commit(), transaction=f.storage.transaction;
  const request={requestId:crypto.randomUUID(),scriptId:'script',revision:revision.revision,
    contentHash:revision.contentHash,paramsWire:encodeValue({}),target:{mode:'owned',url:'https://a.example/'},
    deadlineAt:Date.now()+30000};
  let approvalExpired=false;
  f.storage.transaction=async(...args)=>{
    const result=await transaction(...args);
    if(result?.run?.requestId===request.requestId&&result.run.state==='preparing')approvalExpired=true;
    return result;
  };
  const expired=Object.assign(new Error('Original approval expired before commit acknowledgement'),{code:'E_BRIDGE_TIMEOUT'});
  await assert.rejects(f.authority.startControllerRun(request,f.sender,()=>{if(approvalExpired)throw expired;}),
    error=>error===expired&&typeof error.runId==='string');
  assert.equal(f.calls.length,0);
  const snapshot=await f.authority.snapshotControllerRun({requestId:request.requestId},f.sender);
  assert.equal(snapshot.run.runId,expired.runId);
  assert.equal(snapshot.run.state,'failed');
  assert.equal(snapshot.run.retirementState,'released');
  assert.equal(snapshot.results.length,1);
  assert.equal(snapshot.slotAvailable,true);
});

test('the Authority preserves the original Run and retires B when the source closes before its first navigation',async()=>{
  const f=await fixture(),revision=await f.commit(),create=f.api.tabs.create;
  const request={requestId:crypto.randomUUID(),scriptId:'script',revision:revision.revision,
    contentHash:revision.contentHash,paramsWire:encodeValue({}),target:{mode:'owned',url:'https://a.example/'},
    deadlineAt:Date.now()+30000};
  let closed=false;
  f.api.tabs.create=async options=>{
    const tab=await create(options);
    closed=true;
    return tab;
  };
  const denied=Object.assign(new Error('Original source closed before startup was authorized'),{code:'E_BRIDGE_REVOKED'});
  await assert.rejects(f.authority.startControllerRun(request,f.sender,phase=>{
    if(closed){assert.equal(phase,'startup');throw denied;}
  }),error=>error===denied&&typeof error.runId==='string');
  assert.deepEqual(f.calls.map(call=>call.method),['create','remove']);
  const snapshot=await f.authority.snapshotControllerRun({requestId:request.requestId},f.sender);
  assert.equal(snapshot.run.runId,denied.runId);
  assert.equal(snapshot.results[0].resultId,snapshot.run.resultId);
  assert.equal(snapshot.results[0].outcome.error.code,denied.code);
  assert.equal(snapshot.slotAvailable,true);
  const intent=f.storage.writes.findLast(entry=>entry.value?.tag==='controller-target-create').value;
  assert.equal(intent.navigationState,'not-dispatched');
  assert.equal(intent.navigationSubmissionCount,0);
  assert.deepEqual(await f.authority.retireControllerTarget({runId:denied.runId},f.sender),{state:'released',releaseCount:1});
  assert.deepEqual(f.calls.map(call=>call.method),['create','remove']);
});

test('persistent history presents the latest task by creation time rather than storage key order',async()=>{
  const f=await fixture(), revision=await f.commit(), first=await f.start(revision);
  await f.finish(first);await f.authority.retireControllerTarget({runId:first.runId},f.sender);
  const second=await f.start(revision);
  await f.finish(second);await f.authority.retireControllerTarget({runId:second.runId},f.sender);
  await f.storage.transaction(['runs'],'readwrite',async tx=>{
    for(const [runId,createdAt] of [[first.runId,200],[second.runId,100]]) {
      const row=await tx.get('runs',runId);await tx.put('runs',{...row,createdAt},runId);
    }
  });
  const snapshot=await f.authority.snapshotControllerRun({},f.sender);
  assert.deepEqual(snapshot.runs.map(run=>run.runId),[second.runId,first.runId]);
  for(const reference of [{runId:first.runId},{requestId:snapshot.runs[1].requestId}]){
    const selected=await f.authority.snapshotControllerRun(reference,f.sender);
    assert.equal(selected.run.runId,first.runId);
    assert.deepEqual(selected.runs.map(run=>run.runId),[first.runId]);
    assert.deepEqual(selected.results.map(result=>result.runId),[first.runId]);
  }
});

function packagedFailureReply(f, transform = reply => reply) {
  const send = f.api.tabs.sendMessage;
  f.api.tabs.sendMessage = (id, message, options, callback) => {
    if (message.action !== 'execute' || message.envelope.operation.method !== 'click') return send(id, message, options, callback);
    f.calls.push({method: 'packaged.failure', id, options});
    const envelope = message.envelope;
    const reply = transform({requestId: envelope.requestId, runId: envelope.identity.runId,
      ownerEpoch: envelope.identity.ownerEpoch, error: {code: 'E_SELECTOR_NOT_FOUND', message: 'Missing #absent'}});
    queueMicrotask(() => callback(reply));
  };
}
test('cookie input rejection settles zero-dispatch failure once and permits the next admitted call',async()=>{
  for(const [method,args,expected] of [['setCookie',['invalid-cookie'],'E_COOKIE_FORMAT'],
    ['setCookie',[{name:'good',value:'x'},'invalid-cookie'],'E_COOKIE_FORMAT'],
    ['setCookie',[{name:'sid',value:'x',url:'https://b.example/'}],'E_PERMISSION_DENIED'],
    ['deleteCookie',[{name:'sid',url:'https://b.example/'}],'E_PERMISSION_DENIED'],
    ['setCookie',[{name:'sid',value:'x',domain:'.example'}],'E_PERMISSION_DENIED'],
    ['deleteCookie',[{name:'sid',domain:'.example'}],'E_PERMISSION_DENIED']]) {
    const f=await fixture(),revision=await f.commit(),run=await f.start(revision);
    const envelope={requestId:crypto.randomUUID(),identity:run.identity,revision:run.revision,target:run.target,
      operation:{kind:'browser',method,args:controlEncode(args)}};
    const reply=await f.authority.controllerOperation({envelope},f.sender);
    assert.equal(reply.error.code,expected);assert.equal(reply.error.name,'PageError');assert.equal(Object.hasOwn(reply,'value'),false);
    assert.deepEqual(await f.authority.controllerOperation({envelope},f.sender),reply);
    const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation');
    assert.equal(operation.state,'durable');assert.equal(operation.effectState,'failure-observed');assert.equal(operation.submissionCount,1);
    const receipts=operation.nativeReceipts.filter(row=>row.stage==='cookies.preflightFailure');assert.equal(receipts.length,1);
    assert.deepEqual(receipts[0].receipt,{phase:'input-preflight',method,frameId:run.target.frameId,documentId:run.target.documentId,
      runId:run.runId,ownerEpoch:run.identity.ownerEpoch,error:reply.error});
    assert(!operation.nativeReceipts.some(row=>row.stage.startsWith('cookies.')&&row.stage!=='cookies.preflightFailure'));
    assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).state,run.state);
    const context=createRunContext({identity:run.identity,revision:run.revision,target:run.target,
      transport:{request:envelope=>f.authority.controllerOperation({envelope},f.sender)}});
    try{assert.equal(await context.page.title(),'Top');}finally{context.dispose();}
  }
});
test('corrupted cookie preflight checkpoints stay unknown and never become replayable replies',async()=>{
  for(const change of [r=>r.requestId='foreign',r=>r.receipt.documentId='foreign',r=>r.receipt.runId='foreign',
    r=>r.receipt.ownerEpoch++,r=>r.receipt.method='deleteCookie',r=>r.receipt.phase='after-write',
    r=>r.receipt.error.code='E_COOKIE_OPERATION',(_r,op)=>op.nativeReceipts.find(r=>r.stage==='webNavigation.getAllFrames').requestId='foreign',
    (_r,op)=>op.nativeReceipts.push(structuredClone(_r)),
    (_r,op)=>op.nativeReceipts.push({requestId:_r.requestId,stage:'cookies.set',receipt:{name:'sid'}})]) {
    const f=await fixture(),revision=await f.commit(),run=await f.start(revision);let changed=false;
    const transaction=f.storage.transaction.bind(f.storage);
    f.storage.transaction=(names,mode,body)=>transaction(names,mode,tx=>body({...tx,put:async(name,value,key)=>{
      const receipt=value?.nativeReceipts?.find(r=>r.stage==='cookies.preflightFailure');
      if(!changed&&receipt){changed=true;change(receipt,value);}return tx.put(name,value,key);
    }}));
    const envelope={requestId:crypto.randomUUID(),identity:run.identity,revision:run.revision,target:run.target,
      operation:{kind:'browser',method:'setCookie',args:controlEncode(['invalid-cookie'])}};
    await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_RESULT_FORMAT'));assert.equal(changed,true);
    const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation');assert.equal(operation.state,'effect_unknown');
    await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));assert.equal(operation.submissionCount,1);
  }
});

test('cookie preflight still fences delivery when permission is lost after its checkpoint',async()=>{
  const f=await fixture(),revision=await f.commit(),run=await f.start(revision);let revoked=false;
  const transaction=f.storage.transaction.bind(f.storage);
  f.storage.transaction=async(...args)=>{const answer=await transaction(...args);
    if(!revoked&&args[1]==='readwrite'&&f.storage.writes.some(w=>w.value?.nativeReceipts?.some(r=>r.stage==='cookies.preflightFailure'))){revoked=true;f.setAllowed(false);}return answer;};
  const envelope={requestId:crypto.randomUUID(),identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'browser',method:'setCookie',args:controlEncode(['invalid-cookie'])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_PERMISSION'));assert.equal(revoked,true);
  const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation');assert.equal(operation.state,'effect_unknown');
  f.setAllowed(true);await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
});

test('cookie input rejection still fences delivery after the selected document changes',async()=>{
  const f=await fixture(),revision=await f.commit(),run=await f.start(revision);let changed=false;
  const transaction=f.storage.transaction.bind(f.storage);
  f.storage.transaction=async(...args)=>{const answer=await transaction(...args);
    if(!changed&&args[1]==='readwrite'&&f.storage.writes.some(w=>w.value?.nativeReceipts?.some(r=>r.stage==='cookies.preflightFailure'))){changed=true;f.frames.get(2)[0].documentId='replacement';}return answer;};
  const envelope={requestId:crypto.randomUUID(),identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'browser',method:'setCookie',args:controlEncode(['invalid-cookie'])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),e=>['E_TARGET','E_DOCUMENT_REPLACED'].includes(e.code));assert.equal(changed,true);
  const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation');assert.equal(operation.state,'effect_unknown');
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
});

test('cookie native callback errors or missing success receipts retain effect-unknown fencing',async()=>{
  for(const nativeError of [true,false]) {
    const f=await fixture(),revision=await f.commit(),run=await f.start(revision);let writes=0;
    f.api.cookies={getAllCookieStores:callback=>callback([{id:'0',tabIds:[2]}]),set(_details,callback){writes++;
      if(nativeError)f.api.runtime.lastError={message:'Native write rejected'};callback(undefined);delete f.api.runtime.lastError;}};
    const envelope={requestId:crypto.randomUUID(),identity:run.identity,revision:run.revision,target:run.target,
      operation:{kind:'browser',method:'setCookie',args:controlEncode([{name:'sid',value:'x'}])}};
    await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_COOKIE_OPERATION'));
    const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation');
    assert.equal(operation.state,'effect_unknown');assert(!operation.nativeReceipts.some(r=>r.stage==='cookies.preflightFailure'));
    await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));assert.equal(writes,1);
  }
});

test('observed packaged failures replay once and allow the next admitted call', async () => {
  const f = await fixture(), revision = await f.commit(), run = await f.start(revision), exchanges = [];
  packagedFailureReply(f);
  const context = createRunContext({identity: run.identity, revision: run.revision, target: run.target,
    transport: {request: async envelope => {
      const reply = await f.authority.controllerOperation({envelope}, f.sender);
      exchanges.push({envelope, reply}); return reply;
    }}});
  try {
    await assert.rejects(context.page.click('#absent'), code('E_SELECTOR_NOT_FOUND'));
    const {envelope, reply} = exchanges.at(-1);
    assert.equal(reply.error.name, 'PageError');
    assert.deepEqual(await f.authority.controllerOperation({envelope}, f.sender), reply);
    assert.equal(f.calls.filter(row => row.method === 'packaged.failure').length, 1);
    const operation = (await f.rows('commandJournal')).find(row => row.tag === 'controller-operation' && row.envelope.requestId === envelope.requestId);
    assert.equal(operation.state, 'durable'); assert.equal(operation.effectState, 'failure-observed'); assert.equal(operation.submissionCount, 1);
    const receipt = operation.nativeReceipts.find(row => row.stage === 'packaged.finalFailure');
    assert.deepEqual(receipt.receipt, {frameId: run.target.frameId, documentId: run.target.documentId,
      runId: run.runId, ownerEpoch: run.identity.ownerEpoch, error: reply.error});
    assert.equal((await f.rows('runs')).find(row => row.runId === run.runId).state, run.state);
    assert.equal(await context.page.title(), 'Top'); assert.equal(context.resourceSnapshot().pending, 0);
  } finally { context.dispose(); }
});
for (const [label, transform] of [
  ['wrong request', reply => ({...reply, requestId: 'another-request'})],
  ['wrong run', reply => ({...reply, runId: 'another-run'})],
  ['wrong owner', reply => ({...reply, ownerEpoch: reply.ownerEpoch + 1})],
  ['malformed error', reply => ({...reply, error: {code: 123, message: 'boom'}})],
  ['missing final reply', () => undefined],
  ['replaced document', (reply, f) => { f.frames.get(2)[0].documentId = 'doc-replaced'; return reply; }],
]) test(`unvalidated packaged ${label} stays unknown and cannot resubmit`, async () => {
  const f = await fixture(), revision = await f.commit(), run = await f.start(revision);
  packagedFailureReply(f, reply => transform(reply, f));
  const envelope = {requestId: crypto.randomUUID(), identity: run.identity, revision: run.revision, target: run.target,
    operation: {kind: 'packaged', method: 'click', args: controlEncode(['#absent'])}};
  await assert.rejects(f.authority.controllerOperation({envelope}, f.sender), error => ['E_RESULT_FORMAT', 'E_TARGET', 'E_DOCUMENT_REPLACED'].includes(error.code));
  const operation = (await f.rows('commandJournal')).find(row => row.tag === 'controller-operation');
  assert.equal(operation.state, 'effect_unknown'); assert.equal(operation.submissionCount, 1);
  assert(!operation.nativeReceipts.some(row => row.stage === 'packaged.finalFailure'));
  await assert.rejects(f.authority.controllerOperation({envelope}, f.sender), code('E_EFFECT_UNKNOWN'));
  assert.equal(f.calls.filter(row => row.method === 'packaged.failure').length, 1);
});
test('packaged final failure still fences delivery after its receipt when permission is lost', async () => {
  const f = await fixture(), revision = await f.commit(), run = await f.start(revision);
  packagedFailureReply(f);
  const transaction = f.storage.transaction.bind(f.storage); let revoked = false;
  f.storage.transaction = async (...args) => {
    const answer = await transaction(...args);
    if (!revoked && args[1] === 'readwrite' && f.storage.writes.some(write => write.value?.nativeReceipts?.some(row => row.stage === 'packaged.finalFailure'))) {
      revoked = true; f.setAllowed(false);
    }
    return answer;
  };
  const envelope = {requestId: crypto.randomUUID(), identity: run.identity, revision: run.revision, target: run.target,
    operation: {kind: 'packaged', method: 'click', args: controlEncode(['#absent'])}};
  await assert.rejects(f.authority.controllerOperation({envelope}, f.sender), code('E_PERMISSION')); assert.equal(revoked, true);
  const operation = (await f.rows('commandJournal')).find(row => row.tag === 'controller-operation');
  assert.equal(operation.state, 'effect_unknown'); assert.equal(operation.submissionCount, 1);
  assert(operation.nativeReceipts.some(row => row.stage === 'packaged.finalFailure'));
  f.setAllowed(true);
  await assert.rejects(f.authority.controllerOperation({envelope}, f.sender), code('E_EFFECT_UNKNOWN'));
  assert.equal(f.calls.filter(row => row.method === 'packaged.failure').length, 1);
});
test('observed final page failures replay once, preserve cause and allow the next admitted call',async()=>{
  const f=await fixture(),revision=await f.commit(),run=await f.start(revision),exchanges=[];
  const context=createRunContext({identity:run.identity,revision:run.revision,target:run.target,
    transport:{request:async envelope=>{const reply=await f.authority.controllerOperation({envelope},f.sender);exchanges.push({envelope,reply});return reply;}}});
  try{
    for(const callback of [()=>{throw new TypeError('original-boom');},()=>Promise.reject(new TypeError('original-boom'))]){
      await assert.rejects(context.page.evaluate(callback),error=>{
        assert.equal(error.code,'E_PAGE_EXECUTION');assert.equal(error.cause?.name,'TypeError');assert.equal(error.cause?.message,'original-boom');return true;
      });
      const last=exchanges.at(-1);assert(last,'Observed failure must return a correlated typed reply');
      assert.equal(last.reply.requestId,last.envelope.requestId);assert.equal(last.reply.error.code,'E_PAGE_EXECUTION');
      const count=f.calls.filter(row=>row.method==='userScripts.execute').length;
      assert.deepEqual(await f.authority.controllerOperation({envelope:last.envelope},f.sender),last.reply);
      assert.equal(f.calls.filter(row=>row.method==='userScripts.execute').length,count,'Known failure replay must not resubmit the function');
      const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===last.envelope.requestId);
      assert.equal(operation.state,'durable');assert.equal(operation.effectState,'failure-observed');assert.equal(operation.submissionCount,1);
      assert(operation.nativeReceipts.some(receipt=>receipt.stage==='userScripts.finalFailure'&&receipt.receipt.documentId===run.target.documentId));
      assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).state,run.state,'Known failure must not pause the run');
      assert.equal(await context.page.title(),'Top');
    }
    assert.equal(context.resourceSnapshot().pending,0);
  }finally{context.dispose();}
});
for(const [label,response] of [
  ['wrong document',{frameId:0,documentId:'other-document',result:{ok:false,error:{code:'E_PAGE_EXECUTION',message:'boom',cause:{name:'Error',message:'boom'}}}}],
  ['missing final error',{frameId:0,documentId:'doc-top',result:{ok:false}}],
  ['malformed final code',{frameId:0,documentId:'doc-top',result:{ok:false,error:{code:123,message:'boom',cause:{name:'Error',message:'boom'}}}}]
])test(`unvalidated ${label} failure stays unknown and cannot resubmit`,async()=>{
  const f=await fixture(),revision=await f.commit(),run=await f.start(revision);let submissions=0;
  f.api.userScripts.execute=async()=>{submissions++;return [structuredClone(response)];};
  const envelope={requestId:crypto.randomUUID(),identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'user-script',method:'evaluate',args:controlEncode([{mode:'function',source:'()=>{throw new Error("boom");}'},[]])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),error=>['E_TARGET','E_RESULT_FORMAT'].includes(error.code));
  const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation');
  assert.equal(operation.state,'effect_unknown');assert.equal(operation.submissionCount,1);
  assert(!operation.nativeReceipts.some(receipt=>receipt.stage==='userScripts.finalFailure'));
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));assert.equal(submissions,1);
});
test('observed final failure still fences delivery when permission is lost after its validated receipt',async()=>{
  const f=await fixture(),revision=await f.commit(),run=await f.start(revision);
  const transaction=f.storage.transaction.bind(f.storage);let revoked=false;
  f.storage.transaction=async(...args)=>{const answer=await transaction(...args);
    if(!revoked&&args[1]==='readwrite'&&f.storage.writes.some(write=>write.value?.nativeReceipts?.some(receipt=>receipt.stage==='userScripts.finalFailure'))){
      revoked=true;f.setAllowed(false);
    }
    return answer;
  };
  const envelope={requestId:crypto.randomUUID(),identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'user-script',method:'evaluate',args:controlEncode([{mode:'function',source:'()=>{throw new Error("boom");}'},[]])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_PERMISSION'));assert.equal(revoked,true);
  const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation');
  assert.equal(operation.state,'effect_unknown');assert.equal(operation.submissionCount,1);
  assert(operation.nativeReceipts.some(receipt=>receipt.stage==='userScripts.finalFailure'));
  f.setAllowed(true);await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
  assert.equal(f.calls.filter(row=>row.method==='userScripts.execute').length,1);
});

const nestedValue = depth => { let value=false; for(let i=0;i<depth;i++)value={key:value};return value; };
for(const depth of [4,5,6,7,8,9,10,11,12]) test(`typed depth ${depth}: params, operation args and immutable result survive wider JSON envelopes`,async()=>{
  const f=await fixture(),revision=await f.commit(),value=nestedValue(depth),paramsWire=encodeValue(value);
  assert.deepEqual(decodeValue(paramsWire),value);
  assert.throws(()=>canonical(paramsWire),code('E_SCHEMA'));
  assert.equal(await digest(paramsWire,{maxDepth:48}),await digest(JSON.parse(canonical(paramsWire,{maxDepth:48})),{maxDepth:48}));
  const request={requestId:'deep-start',scriptId:'script',revision:revision.revision,contentHash:revision.contentHash,
    paramsWire,target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},deadlineAt:Date.now()+30000};
  const run=await f.authority.startControllerRun(request,f.sender);
  assert.deepEqual(decodeValue(run.paramsWire),value);
  assert.equal((await f.authority.startControllerRun(request,f.sender)).duplicate,true);
  await assert.rejects(f.authority.startControllerRun({...request,paramsWire:encodeValue(nestedValue(depth-1))},f.sender),code('E_REQUEST_CONFLICT'));
  // Descriptor and values array consume two levels of the semantic args budget.
  const argValue=nestedValue(depth-2),envelope={requestId:'deep-evaluate',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'user-script',method:'evaluate',args:controlEncode([{mode:'function',source:'value => value'},[argValue]])}};
  const reply=await f.authority.controllerOperation({envelope},f.sender);
  assert.deepEqual(reply,await f.authority.controllerOperation({envelope},f.sender));
  assert.equal(f.calls.filter(c=>c.method==='userScripts.execute').length,1);
  const journal=(await f.rows('commandJournal')).find(r=>r.tag==='controller-operation');
  assert.deepEqual(decodeValue(journal.valueWire),argValue);
  const settled=await f.finish(run,'succeeded',{valueWire:paramsWire});
  assert.deepEqual(decodeValue(settled.result.outcome.valueWire),value);
  assert.deepEqual((await f.finish(run,'succeeded',{valueWire:paramsWire})).result,settled.result);
  await assert.rejects(f.finish(run,'succeeded',{valueWire:encodeValue(nestedValue(depth-1))}),code('E_REQUEST_CONFLICT'));
  assert.equal((await f.authority.retireControllerTarget({runId:run.runId},f.sender)).state,'released');
});

test('JSON envelope depth 48 never widens the typed depth-12 admission/result/args budgets',async()=>{
  const f=await fixture(),revision=await f.commit(),tooDeep=encodeValue(nestedValue(13),{maxDepth:13});
  await assert.rejects(f.start(revision,undefined,{paramsWire:tooDeep}),code('E_VALUE_SERIALIZATION'));
  assert.equal((await f.rows('runs')).filter(r=>r.tag==='controller-run').length,0);
  const run=await f.start(revision);
  await assert.rejects(f.finish(run,'succeeded',{valueWire:tooDeep}),code('E_VALUE_SERIALIZATION'));
  assert.equal((await f.rows('results')).length,0);
  const args=controlEncode([nestedValue(11)]);
  function addLevel(node){
    if(node?.t==='boolean'||node?.type==='boolean')return controlEncode({extra:false});
    if(Array.isArray(node))return node.map(addLevel);
    if(node&&typeof node==='object')return Object.fromEntries(Object.entries(node).map(([key,value])=>[key,addLevel(value)]));
    return node;
  }
  const envelope={requestId:'too-deep',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'packaged',method:'title',args:addLevel(args)}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),e=>['E_RESULT_FORMAT','E_VALUE_SERIALIZATION'].includes(e.code));
  assert.equal(f.calls.filter(c=>c.method==='execute').length,0);
  await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
});

test('controller script deletion is CAS tombstone only; GC waits for terminal, Worker and target retirement',async()=>{
  const f=await fixture(),r1=await f.commit('return "原始\\r\\n";'),run=await f.start(r1),r2=await f.commit('return "r2";',1);
  const remove=request=>f.authority.tombstoneControllerScript(request,f.sender);
  const collect=request=>f.authority.garbageCollectControllerScript(request,f.sender);
  await assert.rejects(remove({scriptId:'script'}),code('E_SCHEMA'));
  await assert.rejects(remove({scriptId:'script',expectedRevision:1}),code('E_REVISION'));
  for(const request of [{scriptId:'script',expectedRevision:2,context:{}},{scriptId:'script',expectedRevision:2,namespace:'forged'},
    {scriptId:'script',expectedRevision:'2'}])await assert.rejects(remove(request),e=>['E_SCHEMA','E_REVISION'].includes(e.code));
  assert.deepEqual(await remove({scriptId:'script',expectedRevision:2}),{tombstoned:true});
  await assert.rejects(f.authority.getControllerScript({scriptId:'script'},f.sender),code('E_TOMBSTONE'));
  assert.deepEqual((await f.rows('scriptRevisions')).sort((a,b)=>a.revision-b.revision),[r1,r2]);
  const pin=(await f.rows('commandJournal')).find(r=>r.tag==='script-revision-pin');
  const changePin=async released=>f.storage.transaction(['commandJournal'],'readwrite',tx=>tx.put('commandJournal',{...pin,released},run.revision.pinKey));
  const blocked=async()=>{
    await assert.rejects(collect({scriptId:'script',expectedRevision:2}),code('E_OWNER'));
    // Even a forged released pin cannot bypass the independent lease gates.
    await changePin(true);await assert.rejects(collect({scriptId:'script',expectedRevision:2}),code('E_OWNER'));await changePin(false);
  };
  await blocked();
  const context=createRunContext({identity:run.identity,revision:run.revision,target:run.target,
    transport:{request:envelope=>f.authority.controllerOperation({envelope},f.sender)}});
  assert.equal(await context.page.title(),'Top');context.dispose();
  await f.finish(run,'succeeded',{workerRetired:false});await blocked();
  await f.finish(run,'succeeded',{workerRetired:true});await blocked();
  await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  await assert.rejects(collect({scriptId:'script'}),code('E_SCHEMA'));
  await assert.rejects(collect({scriptId:'script',expectedRevision:1}),code('E_REVISION'));
  await assert.rejects(collect({scriptId:'script',expectedRevision:2,context:{}}),code('E_SCHEMA'));
  await assert.rejects(f.start(r1),code('E_TOMBSTONE'));
  assert.deepEqual(await collect({scriptId:'script',expectedRevision:2}),{removed:2});
  assert.equal((await f.rows('scriptRevisions')).length,0);
});

test('deleted or hash-invalid scripts abort controller admission without run, slot or pin',async()=>{
  const f=await fixture(),revision=await f.commit();
  const beforeRuns=await f.rows('runs'),beforeJournal=await f.rows('commandJournal');
  await assert.rejects(f.start(revision,undefined,{contentHash:'0'.repeat(64)}),code('E_HASH'));
  assert.deepEqual(await f.rows('runs'),beforeRuns);
  assert.deepEqual(await f.rows('commandJournal'),beforeJournal);
  await f.authority.tombstoneControllerScript({scriptId:'script',expectedRevision:1},f.sender);
  const tombstoneJournal=await f.rows('commandJournal');
  await assert.rejects(f.start(revision),code('E_TOMBSTONE'));
  assert.deepEqual(await f.rows('runs'),beforeRuns);
  assert.deepEqual(await f.rows('commandJournal'),tombstoneJournal);
  assert.equal(f.calls.filter(c=>c.method==='create').length,0);
});

test('each controller lease pin binding is required; forged retired lease cannot authorize GC',async()=>{
  const f=await fixture(),r1=await f.commit(),run=await f.start(r1);
  const bindingFields=['namespace','principal','grantIncarnation','runId','opId','requestId','resultId','browserSessionIncarnation'];
  const pin=(await f.rows('commandJournal')).find(r=>r.tag==='script-revision-pin');
  let lease=(await f.rows('commandJournal')).find(r=>r.tag==='controller-lease');
  for(const key of bindingFields)assert.deepEqual(lease[key],pin[key],key);
  assert.equal(lease.state,'running');
  await f.authority.tombstoneControllerScript({scriptId:'script',expectedRevision:1},f.sender);
  await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  lease=(await f.rows('commandJournal')).find(r=>r.tag==='controller-lease');
  assert.equal(lease.state,'completed');assert.equal(lease.workerRetired,true);assert.equal(lease.retirementState,'released');
  for(const key of bindingFields){
    await f.storage.transaction(['commandJournal'],'readwrite',tx=>tx.put('commandJournal',{...lease,[key]:'forged'},pin.opKey));
    await assert.rejects(f.authority.garbageCollectControllerScript({scriptId:'script',expectedRevision:1},f.sender),code('E_OWNER'));
    assert.equal((await f.rows('scriptRevisions')).length,1);
  }
  await f.storage.transaction(['commandJournal'],'readwrite',tx=>tx.put('commandJournal',lease,pin.opKey));
  assert.deepEqual(await f.authority.garbageCollectControllerScript({scriptId:'script',expectedRevision:1},f.sender),{removed:1});
});

test('recovery upgrades old terminal lease bindings without reviving its result, Worker or slot',async()=>{
  const f=await fixture(),run=await f.start(await f.commit());
  const settled=await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  const pin=(await f.rows('commandJournal')).find(r=>r.tag==='script-revision-pin');
  const oldLease=(await f.rows('commandJournal')).find(r=>r.tag==='controller-lease');
  const {principal,grantIncarnation,opId,requestId,resultId,browserSessionIncarnation,...legacyLease}=oldLease;
  await f.storage.transaction(['commandJournal'],'readwrite',tx=>tx.put('commandJournal',legacyLease,pin.opKey));
  await f.authority.recover();
  assert.deepEqual((await f.rows('commandJournal')).find(r=>r.tag==='controller-lease'),oldLease);
  assert.deepEqual(await f.rows('results'),[settled.result]);
  assert.equal((await f.authority.snapshotControllerRun({runId:run.runId},f.sender)).slotAvailable,true);
  await f.authority.tombstoneControllerScript({scriptId:'script',expectedRevision:1},f.sender);
  assert.deepEqual(await f.authority.garbageCollectControllerScript({scriptId:'script',expectedRevision:1},f.sender),{removed:1});
});

test('public authority commits exact UTF8/headCAS and pins r1 while head advances to r2 without templates',async () => {
  const f=await fixture(), r1=await f.commit('return "汉字\r\n";');
  await assert.rejects(f.commit('return 0;',0),code('E_REVISION'));
  const run=await f.start(r1), r2=await f.commit('return 0;',1);
  assert.equal(run.sourceUtf8,r1.sourceUtf8); assert.equal(run.revision.sourceHash,r1.contentHash); assert.equal(r2.revision,2);
  assert.equal(Object.hasOwn(run.identity,'templateHash'),false); assert.equal((await f.rows('templates')).length,0);
  assert.equal((await f.rows('commandJournal')).filter(r=>r.tag==='script-revision-pin' && !r.released).length,1);
  await f.finish(run); await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  assert.ok((await f.rows('commandJournal')).filter(r=>r.tag==='script-revision-pin').every(r=>r.released));
});
test('controller script list is a host-authorized head projection filtered by namespace and tombstone',async () => {
  const f=await fixture(), visible=await f.commit('return "visible";');
  await f.storage.transaction(['scriptHeads'],'readwrite',async tx=>{
    await tx.put('scriptHeads',{tag:'script-head',namespace:'tool:foreign',scriptId:'foreign-script',
      revision:1,contentHash:'f'.repeat(64)},`script:${canonical(['tool:foreign','foreign-script'])}`);
  });
  assert.deepEqual(await f.authority.listControllerScripts({},f.sender),[{scriptId:'script',revision:1,contentHash:visible.contentHash}]);
  await f.authority.tombstoneControllerScript({scriptId:'script',expectedRevision:1},f.sender);
  assert.deepEqual(await f.authority.listControllerScripts({},f.sender),[]);
  const next={...f.sender,documentId:'foreign-doc'};
  await assert.rejects(f.authority.listControllerScripts({},next),code('E_OWNER'));
});
test('borrowed child frame is observed exactly; sibling commits do not fence it; top replacement does',async () => {
  const f=await fixture(), run=await f.start(await f.commit(),{mode:'borrowed',tabId:2,frameId:7,documentId:'doc-child'});
  const context=createRunContext({identity:run.identity,revision:run.revision,target:run.target,transport:{request:envelope=>f.authority.controllerOperation({envelope},f.sender)}});
  assert.equal(await context.page.title(),'Child');
  assert.ok(f.calls.filter(c=>c.method==='execute').every(c=>c.options.documentId==='doc-child' && c.options.frameId===7));
  await f.authority.invalidateControllerTarget({tabId:2,frameId:9,documentId:'sibling-new'});
  assert.equal(await context.page.title(),'Child');
  await f.authority.invalidateControllerTarget({tabId:2,frameId:0,documentId:'root-new'});
  await assert.rejects(context.page.title(),e=>['E_CANCELLED','E_DOCUMENT_REPLACED'].includes(e.code)); context.dispose();
});
test('worker retirement gates durable result then borrowed release, without closing borrowed tab',async () => {
  const f=await fixture(),run=await f.start(await f.commit());
  await f.finish(run,'succeeded',{workerRetired:false});
  assert.equal((await f.authority.snapshotControllerRun({runId:run.runId},f.sender)).slotAvailable,false);
  assert.equal((await f.authority.retireControllerTarget({runId:run.runId},f.sender)).state,'pending');
  await f.finish(run); const released=await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  assert.equal(released.releaseCount,1); assert.equal((await f.authority.retireControllerTarget({runId:run.runId},f.sender)).releaseCount,1);
  assert.equal(f.calls.filter(c=>c.method==='remove').length,0);
});
test('owned retirement closes only exact created tab after durable terminal commit',async () => {
  const f=await fixture(),run=await f.start(await f.commit(),{mode:'owned',url:'https://a.example/page'});
  const settled=await f.finish(run); assert.equal(settled.result.state,'completed');
  await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  assert.deepEqual(f.calls.filter(c=>c.method==='remove').map(c=>c.id),[run.target.tabId]); assert.ok(f.tabs.has(2));
  const resultIndex=f.storage.writes.findIndex(w=>w.store==='results'&&w.value.tag==='controller-result');
  const releaseIndex=f.storage.writes.findIndex(w=>w.key==='@slot'&&w.value.currentRunId===null); assert.ok(resultIndex<releaseIndex);
});
test('new registered host reads old namespace result without acquiring its owner or replaying',async () => {
  const f=await fixture(),run=await f.start(await f.commit()); await f.finish(run); await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  const next={...f.sender,documentId:'next-host-doc'}; await f.register(next,'host-two');
  const snapshot=await f.authority.snapshotControllerRun({runId:run.runId},next);
  assert.equal(decodeValue(snapshot.results[0].outcome.valueWire),false); assert.equal(snapshot.run.runId,run.runId);
  await assert.rejects(f.authority.stopControllerRun({runId:run.runId,requestId:'foreign-stop'},next),code('E_OWNER'));
});
test('permission removal matches exact origin patterns and remains fenced after regrant',async () => {
  const f=await fixture(),run=await f.start(await f.commit());
  assert.deepEqual(await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:['https://other.example/*']}),[]);
  assert.equal((await f.authority.snapshotControllerRun({runId:run.runId},f.sender)).run.state,'running');
  await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:['https://a.example/*']}); f.setAllowed(true);
  const ctx=createRunContext({identity:run.identity,revision:run.revision,transport:{request:envelope=>f.authority.controllerOperation({envelope},f.sender)}});
  await assert.rejects(ctx.page.title(),e=>['E_PERMISSION','E_CANCELLED'].includes(e.code));ctx.dispose();
});
test('additional Origin revocation fences active and completed result delivery without replay',async t=>{
  for(const completed of [false,true])await t.test(completed?'completed result':'active run',async t=>{
    const f=await networkRunFixture(t),valueWire=encodeValue('synthetic network result'),first=await f.read();
    for(let index=0;index<20;index++)assert.deepEqual(await f.read(),first);
    let saved;
    if(completed)saved=(await f.finish(f.run,'succeeded',{valueWire})).result;
    f.setNetworkAllowed(false);
    const invalidated=await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:[f.origin+'/*']});
    assert.equal(invalidated.length,completed?0:1);
    const current=(await f.rows('runs')).find(row=>row.runId===f.run.runId);
    assert.equal(current.resultDeliveryRevoked,true);
    if(!completed){assert.equal(current.state,'stopping');assert.equal(current.terminalReason,'E_PERMISSION');}
    await assert.rejects(f.read(),code('E_PERMISSION'));
    await assert.rejects(f.finish(f.run,'succeeded',{valueWire}),code('E_PERMISSION'));
    const result=(await f.rows('results')).find(row=>row.resultId===f.run.resultId);
    if(completed)assert.deepEqual(result,saved,'revocation retains the original durable result');
    else assert.equal(result.state,'stopped','late success cannot complete a revoked active run');
    f.setNetworkAllowed(true);
    const denied=await f.authority.snapshotControllerRun({runId:f.run.runId},f.sender);
    assert.equal(denied.results.length,0);assert(denied.resultDeliveryDenied.includes(f.run.runId));
    await assert.rejects(f.read(),code('E_PERMISSION'));
    await assert.rejects(f.finish(f.run,'succeeded',{valueWire}),code('E_PERMISSION'));
    assert.deepEqual(f.networkCalls,{request:0,fetch:1});
  });
});
test('contains false without an event durably fences the complete Controller Origin scope',async t=>{
  for(const path of ['saved reply','new page operation','first finish','completed snapshot'])await t.test(path,async t=>{
    const f=await networkRunFixture(t);await f.read();
    if(path==='completed snapshot')await f.finish(f.run);
    const nativeCalls=f.calls.length;
    f.setNetworkAllowed(false);
    if(path==='completed snapshot')assert.equal((await f.authority.snapshotControllerRun({runId:f.run.runId},f.sender)).results.length,0);
    else if(path==='saved reply')await assert.rejects(f.read(),code('E_PERMISSION'));
    else if(path==='first finish')await assert.rejects(f.finish(f.run),code('E_PERMISSION'));
    else await assert.rejects(f.authority.controllerOperation({envelope:{...f.envelope,requestId:'page-after-extra-revoke',
      operation:{kind:'packaged',method:'title',args:controlEncode([])}}},f.sender),error=>['E_PERMISSION','E_CANCELLED'].includes(error.code));
    assert.equal((await f.rows('runs')).find(row=>row.runId===f.run.runId).resultDeliveryRevoked,true);
    assert.equal(f.calls.filter(call=>call.method==='execute').length,0,'no new page execution after any bound Origin is lost');
    assert.equal(f.calls.length,nativeCalls);
    f.setNetworkAllowed(true);
    await assert.rejects(f.read(),code('E_PERMISSION'));
    await assert.rejects(f.finish(f.run),code('E_PERMISSION'));
    assert.equal((await f.authority.snapshotControllerRun({runId:f.run.runId},f.sender)).results.length,0);
    assert.deepEqual(f.networkCalls,{request:0,fetch:1});
  });
});
test('additional Origin removal aborts an in-flight HTTP effect and never resubmits it',async t=>{
  let began,signal;
  const started=new Promise(resolve=>{began=resolve;});
  const f=await networkRunFixture(t,(_url,options)=>new Promise((_resolve,reject)=>{
    signal=options.signal;signal.addEventListener('abort',()=>reject(signal.reason),{once:true});began();
  }));
  const pending=f.read();pending.catch(()=>{});await started;
  await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:[f.origin+'/*']});
  assert.equal(signal.aborted,true);
  await assert.rejects(pending,error=>['E_CANCELLED','E_PERMISSION'].includes(error.code));
  const operation=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===f.envelope.requestId);
  assert.equal(operation.submissionCount,1);assert.equal(operation.deliveryState,'fenced');
  // A sent request with no response receipt keeps the existing unknown-effect
  // refusal; revocation must not turn it into a safe-to-resubmit operation.
  await assert.rejects(f.read(),code('E_EFFECT_UNKNOWN'));
  await assert.rejects(f.finish(f.run),code('E_PERMISSION'));
  assert.deepEqual(f.networkCalls,{request:0,fetch:1});
});
test('snapshot blocks an additional Origin event before its durable transaction can run',async t=>{
  const f=await networkRunFixture(t);await f.finish(f.run);
  const transact=f.storage.transaction.bind(f.storage),contains=f.api.permissions.contains;
  let release,removal,armed=true;
  const held=new Promise(resolve=>{release=resolve;});
  f.storage.transaction=(names,mode,body)=>mode==='readwrite'&&names.includes('runs')
    ?held.then(()=>transact(names,mode,body)):transact(names,mode,body);
  f.api.permissions.contains=async query=>{
    if(armed&&query.origins.includes(f.origin+'/*')){
      armed=false;removal=f.authority.invalidateControllerTarget({permissionRemoved:true,origins:[f.origin+'/*']});
    }
    return contains(query);
  };
  try{
    const snapshot=await f.authority.snapshotControllerRun({runId:f.run.runId},f.sender);
    assert.equal((await f.rows('runs')).find(row=>row.runId===f.run.runId).resultDeliveryRevoked,undefined,
      'the event is observed while its durable update is deliberately still waiting');
    assert.equal(snapshot.results.length,0);assert(snapshot.resultDeliveryDenied.includes(f.run.runId));
  }finally{release();await removal;}
  assert.equal((await f.rows('runs')).find(row=>row.runId===f.run.runId).resultDeliveryRevoked,true);
  assert.equal(f.networkCalls.request,0);
});
test('historical Controller results survive navigation and Worker epochs but never durable revocation',async t=>{
  const f=await networkRunFixture(t);await f.finish(f.run);await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);
  await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:[f.origin+'/*']});
  const run=await f.start(f.revision,undefined,{networkOrigins:[f.origin]});await f.finish(run);
  f.frames.set(2,[{frameId:0,documentId:'new-document',url:'https://a.example/new'}]);
  await f.authority.invalidateControllerTarget({tabId:2,frameId:0,documentId:'new-document'});
  assert.equal((await f.authority.snapshotControllerRun({runId:run.runId},f.sender)).results.length,1);
  const restarted=()=>createRunAuthority({loadBuiltin:loadFakeBuiltin,storage:f.storage,api:f.api,session:'browser-session',clock:f.clock});
  const worker=restarted();
  assert.equal((await worker.snapshotControllerRun({runId:run.runId},f.sender)).results.length,1,
    'old in-memory permission epochs must not hide an authorized historical result after Worker restart');
  await worker.invalidateControllerTarget({permissionRemoved:true,origins:[f.origin+'/*']});
  assert.equal((await restarted().snapshotControllerRun({runId:run.runId},f.sender)).results.length,0);
  assert.equal(f.networkCalls.request,0);
});
test('user-script lookup failure without native effect fails terminal and retires controller',async () => {
  const f=await fixture(),run=await f.start(await f.commit(),{mode:'owned',url:'https://a.example/page'});
  f.api.userScripts.getScripts=async()=>{throw Object.assign(new Error('User scripts toggle disabled'),{code:'E_USER_SCRIPTS_UNAVAILABLE',name:'PageError'});};
  const envelope={requestId:'lookup-fails',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'user-script',method:'$eval',args:controlEncode(['body','el => el.textContent'])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_USER_SCRIPTS_UNAVAILABLE'));
  const operation=(await f.rows('commandJournal')).find(r=>r.tag==='controller-operation'&&r.envelope.requestId==='lookup-fails');
  assert.equal(operation.state,'failed');assert.equal(operation.failure.code,'E_USER_SCRIPTS_UNAVAILABLE');
  assert.ok(operation.nativeReceipts.length>0);
  assert.ok(operation.nativeReceipts.every(r=>r.stage==='webNavigation.getAllFrames'));
  assert.equal((await f.rows('results')).filter(row=>row.runId===run.runId).length,0);
  assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).workerRetired,false);
  assert.equal((await f.rows('runs')).find(row=>row.tag==='slot').currentRunId,run.runId);
  const error={code:'E_USER_SCRIPTS_UNAVAILABLE',message:'User scripts toggle disabled'};
  await f.finish(run,'error',{error,workerRetired:false});
  assert.equal((await f.authority.retireControllerTarget({runId:run.runId},f.sender)).state,'pending');
  assert.equal((await f.rows('commandJournal')).find(row=>row.tag==='script-revision-pin').released,false);
  assert.equal(f.calls.filter(call=>call.method==='remove').length,0);
  // Only the host's worker-retirement acknowledgement can release resources.
  await f.finish(run,'error',{error,workerRetired:true});
  assert.equal((await f.authority.retireControllerTarget({runId:run.runId},f.sender)).state,'released');
  const result=(await f.rows('results')).find(r=>r.runId===run.runId);
  assert.equal(result.state,'failed');assert.equal(result.outcome.error.code,'E_USER_SCRIPTS_UNAVAILABLE');
  const retired=(await f.rows('runs')).find(r=>r.runId===run.runId);
  assert.equal(retired.state,'failed');assert.equal(retired.workerRetired,true);assert.equal(retired.retirementState,'released');
  assert.equal((await f.rows('runs')).find(r=>r.tag==='slot').currentRunId,null);
  const lease=(await f.rows('commandJournal')).find(r=>r.tag==='controller-lease'&&r.runId===run.runId);
  assert.equal(lease.state,'failed');assert.equal(lease.workerRetired,true);assert.equal(lease.retirementState,'released');
  assert.equal((await f.rows('commandJournal')).find(r=>r.tag==='script-revision-pin').released,true);
  assert.deepEqual(f.calls.filter(c=>c.method==='remove').map(c=>c.id),[run.target.tabId]);
});
test('native rejection after submission without receipt stays unknown and cannot replay',async () => {
  const f=await fixture(),run=await f.start(await f.commit());let submissions=0;
  f.api.userScripts.execute=async()=>{submissions++;throw Object.assign(new Error('Native channel disconnected after submission'),{code:'E_TRANSPORT'});};
  const envelope={requestId:'lost-native-reply',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'user-script',method:'$eval',args:controlEncode(['body','el => el.textContent'])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender));
  const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation' && row.envelope.requestId===envelope.requestId);
  assert.equal(operation.state,'effect_unknown');assert.equal(submissions,1);
  assert((operation.nativeReceipts||[]).every(receipt=>receipt.stage==='webNavigation.getAllFrames'));
  assert.equal((await f.rows('results')).filter(row=>row.runId===run.runId).length,0);
  assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).state,'paused_unknown');
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));assert.equal(submissions,1);
});
test('unknown Controller effect can fail and retire Worker with matching release receipt without replay',async () => {
  const f=await fixture(),run=await f.start(await f.commit()),execute=f.api.userScripts.execute;
  let submissions=0,operationCode;
  f.api.userScripts.execute=async options=>{
    operationCode??=options.js[0].code;
    if(options.js[0].code!==operationCode)return execute(options); // Preserve framework retirement cleanup.
    submissions++;throw Object.assign(new Error('Native channel disconnected after submission'),{code:'E_TRANSPORT'});
  };
  const envelope={requestId:'lost-native-reply',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'user-script',method:'$eval',args:controlEncode(['body','el => el.textContent'])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender));
  const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId);
  assert.equal(operation.state,'effect_unknown');assert.equal(submissions,1);
  assert((operation.nativeReceipts||[]).every(receipt=>receipt.stage==='webNavigation.getAllFrames'));
  assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).state,'paused_unknown');
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));

  const error={code:'E_EFFECT_UNKNOWN',message:'Native effect is unknown; operation must not be replayed'};
  const failed=await f.finish(run,'error',{error,workerRetired:false});
  assert.equal(failed.result.state,'failed');assert.deepEqual(failed.result.outcome,{ok:false,error});
  assert.equal(failed.result.runId,run.runId);assert.equal(failed.result.resultId,run.resultId);
  assert.deepEqual(failed.result.revision,run.revision);
  const fenced=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.equal(fenced.state,'failed');assert.equal(fenced.workerRetired,false);
  assert.equal(fenced.retirementState,'fenced');assert.ok(fenced.retirementId);
  assert.equal((await f.authority.snapshotControllerRun({runId:run.runId},f.sender)).slotAvailable,false);
  assert.deepEqual(await f.authority.retireControllerTarget({runId:run.runId},f.sender),
    {state:'pending',releaseCount:0,reason:'worker-not-retired'});
  const beforeRetirement=await f.rows('commandJournal');
  assert.equal(beforeRetirement.filter(row=>row.tag==='controller-retirement'&&row.runId===run.runId).length,0);
  assert.equal(beforeRetirement.find(row=>row.tag==='script-revision-pin'&&row.runId===run.runId).released,false);

  // The existing fixture models the host's conclusive Worker-retirement acknowledgement.
  assert.deepEqual((await f.finish(run,'error',{error,workerRetired:true})).result,failed.result);
  const released=await f.authority.retireControllerTarget({runId:run.runId},f.sender);
  assert.deepEqual(released,{state:'released',releaseCount:1,retirementId:fenced.retirementId});
  const snapshot=await f.authority.snapshotControllerRun({runId:run.runId},f.sender);
  assert.equal(snapshot.run.state,'failed');assert.equal(snapshot.run.workerRetired,true);
  assert.equal(snapshot.run.retirementState,'released');assert.equal(snapshot.slotAvailable,true);
  assert.deepEqual(snapshot.results,[failed.result]);
  const slot=(await f.rows('runs')).find(row=>row.tag==='slot');
  assert.equal(slot.currentRunId,null);assert.equal(slot.retirementId,released.retirementId);assert.equal(slot.releaseCount,1);
  const journal=await f.rows('commandJournal');
  const receipts=journal.filter(row=>row.tag==='controller-retirement'&&row.runId===run.runId);
  assert.equal(receipts.length,1);
  assert.equal(receipts[0].runId,run.runId);assert.equal(receipts[0].retirementId,released.retirementId);
  assert.equal(receipts[0].releaseCount,released.releaseCount);assert.equal(receipts[0].absence,'borrowed-not-closed');
  assert.ok(Number.isFinite(receipts[0].releasedAt));
  const lease=journal.find(row=>row.tag==='controller-lease'&&row.runId===run.runId);
  assert.equal(lease.state,'failed');assert.equal(lease.workerRetired,true);assert.equal(lease.retirementState,'released');
  assert.equal(journal.find(row=>row.tag==='script-revision-pin'&&row.runId===run.runId).released,true);
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
  assert.equal(submissions,1);
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId),operation);
  assert.equal(f.calls.filter(call=>call.method==='remove').length,0);
});
test('native receipt survives post-dispatch permission loss; request is never resubmitted',async () => {
  const f=await fixture(),run=await f.start(await f.commit());f.beforeReply(()=>f.setAllowed(false));
  const envelope={requestId:'once',identity:run.identity,revision:run.revision,target:run.target,operation:{kind:'packaged',method:'title',args:controlEncode([])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_PERMISSION')); f.setAllowed(true);
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
  const row=(await f.rows('commandJournal')).find(r=>r.tag==='controller-operation');
  assert.ok(row.nativeReceipts.some(r=>r.stage==='tabs.sendMessage'&&r.receipt.requestId==='once'));
  assert.equal(row.state,'effect_unknown');
  assert.equal((await f.rows('results')).filter(r=>r.runId===run.runId).length,0);
  assert.equal((await f.rows('runs')).find(r=>r.runId===run.runId).retirementState,'not-started');
  assert.equal(f.calls.filter(c=>c.method==='execute').length,1);
});
test('public recovery pauses controller, holds slot and never replays committed source',async () => {
  const f=await fixture(),run=await f.start(await f.commit());await f.authority.recover();
  const snapshot=await f.authority.snapshotControllerRun({runId:run.runId},f.sender);
  assert.equal(snapshot.run.state,'paused_unknown');assert.equal(snapshot.slotAvailable,false);
  await assert.rejects(f.start(await f.authority.getControllerScript({scriptId:'script'},f.sender)),code('E_OWNER'));
});

test('restart retires only a Controller whose exact host document is natively absent',async()=>{
  for(const mode of ['gone','live','unavailable']){
    const f=await fixture(),run=await f.start(await f.commit());
    if(mode==='gone')f.frames.delete(1);
    if(mode==='unavailable')f.api.runtime.getContexts=async()=>{throw Error('inventory unavailable');};
    await f.authority.recover();
    const stored=(await f.rows('runs')).find(r=>r.runId===run.runId),slot=(await f.rows('runs')).find(r=>r.tag==='slot');
    if(mode==='gone'){
      assert.equal(stored.state,'interrupted');assert.equal(stored.workerRetired,true);
      assert.equal(stored.retirementState,'released');assert.equal(slot.currentRunId,null);
      await f.authority.recover();assert.equal((await f.rows('commandJournal')).filter(x=>x.tag==='controller-retirement').length,1);
    }else{
      assert.equal(stored.state,'paused_unknown');assert.equal(stored.workerRetired,false);
      assert.equal(slot.currentRunId,run.runId);
    }
    assert.equal(f.calls.filter(c=>c.method==='execute').length,0,'recovery never executes user source');
  }
});
test('cross-session recovery quarantines the old owned target without touching a reused tab ID',async()=>{
  const f=await fixture(),run=await f.start(await f.commit(),{mode:'owned',url:'https://a.example/page'});
  const creation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
  f.frames.delete(1);
  const replacement={frameId:0,documentId:'new-session-document',url:'https://unrelated.example/'};
  f.frames.set(run.target.tabId,[replacement]);
  f.tabs.set(run.target.tabId,{id:run.target.tabId,url:replacement.url,incognito:false});
  const before=f.calls.length;
  const recovered=createRunAuthority({loadBuiltin:loadFakeBuiltin,storage:f.storage,api:f.api,session:'new-browser-session',clock:f.clock});
  await recovered.recover();
  const stored=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.equal(stored.workerRetired,true);
  assert.equal(stored.retirementState,'released');
  assert.equal(stored.state,'interrupted');
  assert.equal(stored.targetQuarantine.state,'quarantined');
  assert.equal(stored.targetQuarantine.documentId,run.target.documentId);
  assert.equal(stored.targetQuarantine.browserSessionIncarnation,'browser-session');
  assert.equal((await f.rows('runs')).find(row=>row.tag==='slot').currentRunId,null);
  assert.deepEqual(f.frames.get(run.target.tabId),[replacement]);
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create'),creation);
  assert.equal(f.calls.slice(before).length,0,'no old-session native target call, cancellation or replay');
  await recovered.recover();
  assert.equal((await f.rows('commandJournal')).filter(row=>row.tag==='controller-retirement').length,1);
  assert.equal(f.calls.slice(before).length,0);
});
test('r18 authority cross-session recovery quarantines owned creation with an unknown tab receipt',async()=>{
  const f=await fixture(),revision=await f.commit(),create=f.api.tabs.create;
  f.api.tabs.create=async options=>{await create(options);throw Error('creation callback lost');};
  let runId;
  await assert.rejects(f.start(revision,{mode:'owned',url:'https://a.example/page'}),error=>{
    assert.equal(error.message,'creation callback lost');runId=error.runId;assert.ok(runId);return true;
  });
  const creation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
  assert.equal(creation.tabId,null);assert.equal(creation.state,'dispatched');
  assert.equal((await f.rows('runs')).find(row=>row.tag==='slot').currentRunId,runId);
  f.frames.delete(1);
  const remainingTabs=structuredClone([...f.tabs]),before=f.calls.length;
  const recovered=()=>createRunAuthority({loadBuiltin:loadFakeBuiltin,storage:f.storage,api:f.api,session:'new-browser-session',clock:f.clock});
  await recovered().recover();
  const stored=(await f.rows('runs')).find(row=>row.runId===runId);
  assert.equal(stored.workerRetired,true);assert.equal(stored.retirementState,'released');
  assert.equal(stored.targetQuarantine.state,'quarantined');
  assert.equal(stored.targetQuarantine.reason,'previous-session-ownership-unverified');
  assert.equal(stored.targetQuarantine.creationId,creation.creationId);
  assert.equal(stored.targetQuarantine.tabId,null);assert.equal(stored.targetQuarantine.documentId,null);
  assert.equal(stored.targetQuarantine.browserSessionIncarnation,'browser-session');
  const unknown={...creation,state:'effect_unknown'};
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create'),unknown);
  const retirement=(await f.rows('commandJournal')).find(row=>row.tag==='controller-retirement');
  assert.deepEqual(retirement.targetQuarantine,stored.targetQuarantine);assert.equal(retirement.releaseCount,1);
  await recovered().recover();
  assert.deepEqual((await f.rows('runs')).find(row=>row.runId===runId),stored);
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create'),unknown);
  assert.deepEqual((await f.rows('commandJournal')).filter(row=>row.tag==='controller-retirement'),[retirement]);
  const slot=(await f.rows('runs')).find(row=>row.tag==='slot');
  assert.equal(slot.currentRunId,null);assert.equal(slot.state,'available');assert.equal(slot.releaseCount,1);
  assert.deepEqual([...f.tabs],remainingTabs);
  assert.deepEqual(f.calls.slice(before),[],'unknown creation is never closed, cancelled or replayed');
});
test('r18 authority cross-session recovery preserves a submitted owned operation while releasing its slot',async t=>{
  const f=await fixture(),run=await f.start(await f.commit(),{mode:'owned',url:'https://a.example/page'});
  const envelope={requestId:'r18-pending-owned',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'packaged',method:'click',args:controlEncode(['#submit'])}};
  const sendMessage=f.api.tabs.sendMessage;let submitted,release;
  const dispatched=new Promise(resolve=>{submitted=resolve;});
  f.api.tabs.sendMessage=(id,message,options,callback)=>{
    if(message.action!=='execute'||message.envelope.requestId!==envelope.requestId)return sendMessage(id,message,options,callback);
    f.calls.push({method:message.action,id,options});
    release=()=>callback({requestId:envelope.requestId,runId:run.runId,ownerEpoch:run.identity.ownerEpoch,value:controlEncode(undefined)});
    submitted();
  };
  t.after(()=>release?.());
  const rejected=assert.rejects(f.authority.controllerOperation({envelope},f.sender));
  await dispatched;
  const pending=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId);
  assert.equal(pending.state,'dispatched');assert.equal(pending.submissionCount,1);
  const creation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
  f.frames.delete(1);
  const replacement={frameId:0,documentId:'r18-reused-document',url:'https://unrelated.example/'};
  f.frames.set(run.target.tabId,[replacement]);
  f.tabs.set(run.target.tabId,{id:run.target.tabId,url:replacement.url,incognito:false});
  const before=f.calls.length;
  const recovered=()=>createRunAuthority({loadBuiltin:loadFakeBuiltin,storage:f.storage,api:f.api,session:'new-browser-session',clock:f.clock});
  await recovered().recover();
  assert.equal((await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId).state,'effect_unknown');
  release();await rejected;
  const unknown=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId);
  assert.equal(unknown.state,'effect_unknown');assert.equal(unknown.submissionCount,1);assert.equal(unknown.reply,undefined);
  const stored=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.equal(stored.workerRetired,true);assert.equal(stored.retirementState,'released');
  assert.equal(stored.targetQuarantine.state,'quarantined');assert.equal(stored.targetQuarantine.tabId,run.target.tabId);
  await recovered().recover();
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId),unknown);
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create'),creation);
  assert.deepEqual((await f.rows('runs')).find(row=>row.runId===run.runId),stored);
  const slot=(await f.rows('runs')).find(row=>row.tag==='slot');
  assert.equal(slot.currentRunId,null);assert.equal(slot.state,'available');assert.equal(slot.releaseCount,1);
  assert.equal((await f.rows('commandJournal')).filter(row=>row.tag==='controller-retirement').length,1);
  assert.deepEqual(f.frames.get(run.target.tabId),[replacement]);
  assert.equal(f.tabs.get(run.target.tabId).url,replacement.url);
  assert.deepEqual(f.calls.slice(before),[],'recovery and the late receipt never close, cancel or replay the reused target');
});
test('r18 authority latest Locator intent remains unknown after acknowledged scroll and a lost action receipt',async()=>{
  const f=await fixture(),run=await f.start(await f.commit()),sendMessage=f.api.tabs.sendMessage;
  let prepares=0,commits=0,scrolls=0,fills=0;
  f.api.tabs.sendMessage=(id,message,options,callback)=>{
    const e=message.envelope,method=e?.operation.method;
    if(message.action!=='execute'||!['locatorPrepare','locatorCommit'].includes(method))return sendMessage(id,message,options,callback);
    f.calls.push({method:message.action,id,options});let value;
    if(method==='locatorPrepare'){
      prepares++;value={ready:true,token:`r18-prepare-${prepares}`,...(prepares===1?{scrollOnly:true}:{})};
    }else if(++commits===1){scrolls++;value={committed:true,scrolled:true};}
    else {fills++;return;} // The action ran, but its callback is lost until the Locator timeout.
    queueMicrotask(()=>callback({requestId:e.requestId,runId:run.runId,ownerEpoch:run.identity.ownerEpoch,value:controlEncode(value)}));
  };
  const envelope={requestId:'r18-scroll-then-lost-action',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'packaged',method:'locatorAction',args:controlEncode([{kind:'css',value:'#name'},
      {action:'fill',value:'Cloud task',timeout:200}])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_TIMEOUT'));
  assert.deepEqual({prepares,commits,scrolls,fills},{prepares:2,commits:2,scrolls:1,fills:1});
  const operation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId);
  assert.equal(operation.state,'effect_unknown');assert.equal(operation.failure.code,'E_TIMEOUT');assert.equal(operation.submissionCount,1);
  assert.equal(operation.reply,undefined);
  const intents=operation.nativeReceipts.filter(row=>['locator.commitIntent','locator.scrollCommitted','locator.commitNoEffect'].includes(row.stage));
  assert.deepEqual(intents.map(row=>row.stage),['locator.commitIntent','locator.scrollCommitted','locator.commitIntent']);
  assert.ok(intents.every(row=>row.requestId===envelope.requestId&&row.receipt.documentId===run.target.documentId));
  assert.equal(operation.nativeReceipts.some(row=>['packaged.finalFailure','result'].includes(row.stage)),false);
  assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).state,'paused_unknown');
  const before=f.calls.length;
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
  assert.deepEqual(f.calls.slice(before),[]);
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-operation'&&row.envelope.requestId===envelope.requestId),operation);
});
test('cross-session recovery keeps the owned execution fenced without exact host retirement evidence',async()=>{
  for(const mode of ['live','unavailable']){
    const f=await fixture(),run=await f.start(await f.commit(),{mode:'owned',url:'https://a.example/page'});
    if(mode==='unavailable')f.api.runtime.getContexts=async()=>{throw Error('inventory unavailable');};
    const before=f.calls.length;
    const recovered=createRunAuthority({loadBuiltin:loadFakeBuiltin,storage:f.storage,api:f.api,session:'new-browser-session',clock:f.clock});
    await recovered.recover();
    const stored=(await f.rows('runs')).find(row=>row.runId===run.runId);
    assert.notEqual(stored.retirementState,'released');
    assert.equal(stored.targetQuarantine,undefined);
    assert.equal((await f.rows('runs')).find(row=>row.tag==='slot').currentRunId,run.runId);
    assert.equal(f.calls.slice(before).length,0);
  }
});
test('host port loss pauses while live context remains, but recovered missing host tab retires once',async () => {
  const f=await fixture(),run=await f.start(await f.commit());
  f.frames.set(1,[{frameId:0,documentId:'host-doc',url:f.sender.url}]);
  await f.authority.loseHost(f.registration.registrationId,{documentGone:false});
  let stored=(await f.rows('runs')).find(r=>r.runId===run.runId);
  assert.equal(stored.state,'paused_unknown');assert.equal(stored.workerRetired,false);
  assert.equal((await f.rows('runs')).find(r=>r.tag==='slot').currentRunId,run.runId);
  let host=(await f.rows('commandJournal')).find(r=>r.tag==='host');
  assert.equal(host.active,true);assert.equal(host.revoked,false);

  const restarted=await fixture(),restartRun=await restarted.start(await restarted.commit());
  await restarted.authority.recover();
  stored=(await restarted.rows('runs')).find(r=>r.runId===restartRun.runId);
  assert.equal(stored.state,'paused_unknown');assert.equal(stored.terminalReason,'worker-restart');
  restarted.frames.delete(1);
  let invalidated=0,reconciled=0;
  const recovery={api:restarted.api,storage:restarted.storage,session:'browser-session',authority:restarted.authority,
    consumer:{invalidateHost:async()=>{invalidated++;},reconcileRetirements:async()=>{reconciled++;}}};
  assert.deepEqual(await recoverHostTab(recovery,1),[{registrationId:restarted.registration.registrationId,state:'retired'}]);
  assert.deepEqual(await recoverHostTab(recovery,1),[]);
  stored=(await restarted.rows('runs')).find(r=>r.runId===restartRun.runId);
  assert.equal(stored.state,'interrupted');assert.equal(stored.workerRetired,true);assert.equal(stored.retirementState,'released');
  assert.equal((await restarted.rows('runs')).find(r=>r.tag==='slot').currentRunId,null);
  host=(await restarted.rows('commandJournal')).find(r=>r.tag==='host');
  assert.equal(host.active,false);assert.equal(host.revoked,true);
  assert.equal(invalidated,1);assert.equal(reconciled,1);
});
test('public hostGone interruption retires borrowed target and exact pin once',async () => {
  const f=await fixture(),run=await f.start(await f.commit()); await f.authority.loseHost(f.registration.registrationId,{documentGone:true});
  const results=await f.rows('results');assert.equal(results.length,1);assert.equal(results[0].state,'interrupted');
  assert.equal((await f.rows('runs')).find(r=>r.tag==='slot').currentRunId,null);assert.equal(f.calls.filter(c=>c.method==='remove').length,0);
});
test('hostGone after completed result preserves the immutable result and finishes pending retirement',async () => {
  const f=await fixture(),run=await f.start(await f.commit());const settled=await f.finish(run,'succeeded',{workerRetired:false});
  await f.authority.loseHost(f.registration.registrationId,{documentGone:true});
  assert.deepEqual(await f.rows('results'),[settled.result]);
  assert.equal((await f.rows('runs')).find(r=>r.runId===run.runId).retirementState,'released');
});
test('SDK short persistent service completes while controller owns the same unique slot',async () => {
  const f=await fixture(),run=await f.start(await f.commit());
  await f.authority.grantSdk({tabId:2,frameId:0,documentId:'doc-top',capabilities:['storage.persistent']},f.sender);
  const sdk=createSdkBroker({authority:f.authority,storage:f.storage,api:f.api,clock:f.clock});
  await sdk.request({requestId:'short-service',method:'APPSTORAGE_SETITEM',argsWire:encodeValue({key:'key',value:false}),deadlineAt:Date.now()+10000},
    {id:'extension',url:'https://a.example/page',documentId:'doc-top',frameId:0,documentLifecycle:'active',tab:{id:2,incognito:false}});
  const slot=(await f.rows('runs')).find(r=>r.tag==='slot');assert.equal(slot.currentRunId,run.runId);
  assert.equal((await f.rows('runs')).filter(r=>r.tag==='sdk-service').length,1);
});

function harnessFactory(events) {
  return ({context}) => {
    let worker, settle, retire, ending=false;
    const result=new Promise(resolve=>{settle=resolve;}),retired=new Promise(resolve=>{retire=resolve;});
    const finish=async terminal=>{
      if(ending)return;ending=true;settle(terminal);await worker?.terminate();events.push('worker-exit');
      context.signal.removeEventListener('abort',abort);retire({acknowledged:true});
    };
    const abort=()=>finish({status:context.signal.reason?.code==='E_TIMEOUT'?'timeout':'stopped'});
    return {result,retired,execute(source,params){
      worker=new Worker(`const {parentPort,workerData}=require('node:worker_threads'); const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
        new AsyncFunction('params',workerData.source)(workerData.params).then(value=>parentPort.postMessage({value}),error=>parentPort.postMessage({error:{message:error.message}}));`,
        {eval:true,workerData:{source,params}});
      worker.on('online',()=>events.push('worker-online'));worker.on('message',message=>finish(message.error?{status:'error',error:message.error}:{status:'succeeded',value:controlEncode(message.value)}));
      worker.on('error',error=>finish({status:'error',error:{message:error.message}}));context.signal.addEventListener('abort',abort,{once:true});
      if(context.signal.aborted)abort();return result;
    },stop:abort,close:abort};
  };
}
test('template-disabled host registers once; forced harnessWorker termination precedes durable result and slot release',{timeout:10000},async () => {
  const f=await fixture(),events=[];let registrations=0,disconnects=0;
  f.api.runtime.connect=()=>({onMessage:event(),postMessage(){},disconnect(){disconnects++;}});
  f.api.runtime.sendMessage=async message=>{
    if(message.type==='registerHost') {registrations++;return {ok:true,data:f.registration};}
    const data=await f.authority[message.type](message.payload,f.sender);
    if(message.type==='finishControllerRun')events.push('durable-result');
    if(message.type==='retireControllerTarget')events.push('slot-release');return {ok:true,data};
  };
  const client=createHostClient(f.api);await client.ready;
  const host=createRunHost({api:f.api,client,document:undefined,controllerFactory:harnessFactory(events),templateModuleFactory:null});
  assert.throws(()=>host.module,{code:'E_MODULE_NOT_INSTALLED'});
  await assert.rejects(host.start({template:{}}),{code:'E_MODULE_NOT_INSTALLED'});
  const revision=await host.controller.commitControllerScript({scriptId:'busy',expectedRevision:0,sourceUtf8:'while(true) {}'});
  const run=await host.start({scriptId:'busy',revision:revision.revision,contentHash:revision.contentHash,params:{no:false},
    target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},deadlineAt:Date.now()+5000});
  for(let i=0;i<100&&!events.includes('worker-online');i++)await pause(10);assert.ok(events.includes('worker-online'));
  await host.stop({runId:run.runId});const completed=await host.completion;
  assert.equal(completed.result.state,'stopped');assert.equal(completed.retirement.state,'released');
  assert.ok(events.indexOf('worker-exit')<events.indexOf('durable-result'));assert.ok(events.indexOf('durable-result')<events.indexOf('slot-release'));
  assert.deepEqual(await host.controller.tombstoneControllerScript({scriptId:'busy',expectedRevision:1}),{tombstoned:true});
  assert.deepEqual(await host.controller.garbageCollectControllerScript({scriptId:'busy',expectedRevision:1}),{removed:1});
  assert.equal(registrations,1);host.dispose();assert.equal(disconnects,0);client.dispose();assert.equal(disconnects,1);
  assert.equal((await f.rows('results')).filter(r=>r.tag==='controller-result').length,1);
});

test('controller services share run authority and storage adapter without SDK admission or extra slot', async () => {
  const f=await fixture(), run=await f.start(await f.commit());
  let serial=0;
  const envelope=(method,args,requestId=`service-${++serial}`)=>({requestId,identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'service',method,args:controlEncode([args])}});
  const write=envelope('CHROME_LOCAL_SET',{values:{same:false,zero:0,empty:null,missing:undefined}});
  const first=await f.authority.controllerOperation({envelope:write},f.sender);
  assert.deepEqual(await f.authority.controllerOperation({envelope:write},f.sender),first);
  await f.authority.controllerOperation({envelope:envelope('APPSTORAGE_SETITEM',{key:'same',value:0})},f.sender);
  const read=await f.authority.controllerOperation({envelope:envelope('CHROME_LOCAL_GET',{key:'same'})},f.sender);
  assert.deepEqual(read.value,controlEncode(false));
  assert.equal((await f.rows('runs')).filter(r=>r.tag==='sdk-service').length,0);
  assert.equal((await f.rows('results')).filter(r=>r.tag==='controller-service-result').length,3);
  assert.equal((await f.rows('frameworkKV')).filter(r=>r.area==='chrome-local').length,4);
  await assert.rejects(f.authority.controllerOperation({envelope:{...write,operation:{...write.operation,args:controlEncode([{values:{same:true}}])}}},f.sender),code('E_REQUEST_CONFLICT'));
  await assert.rejects(f.authority.controllerOperation({envelope:envelope('CREATE_NOTIFY',{title:'x',content:'x'})},f.sender),code('E_CAPABILITY'));
  f.setAllowed(false);
  await assert.rejects(f.authority.controllerOperation({envelope:write},f.sender),code('E_PERMISSION'));
});


test('Dev draft axiosx discovers cross-origin grant automatically, pins it to the run, and fences revocation',async t=>{
  const f=await fixture(),origin='https://other.example',grants=[];
  f.api.permissions.contains=async request=>{grants.push(...(request.origins||[]));return true;};
  f.api.permissions.request=()=>{assert.fail('a running script must not request Chrome permissions');};
  let sent=0;
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    sent++;assert.equal(url,origin+'/api');assert.equal(init.credentials,'omit');
    assert.equal(init.redirect,'manual');
    return new Response('{"ok":true}',{status:200,headers:{'content-type':'application/json'}});
  });
  const run=await f.authority.startControllerRun({requestId:crypto.randomUUID(),
    source:{kind:'draft',sourceUtf8:'return await axiosx.get("https://other.example/api");'},
    paramsWire:encodeValue({}),target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},
    deadlineAt:Date.now()+30000},f.sender);
  assert.deepEqual(run.networkOrigins,[],'no manual origin configuration at admission');
  const envelope={requestId:'auto-http',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:origin+'/api'}])}};
  const first=await f.authority.controllerOperation({envelope},f.sender);
  assert.equal(first.error,undefined);
  assert.deepEqual(await f.authority.controllerOperation({envelope},f.sender),first);
  assert.equal(sent,1,'a saved reply must never resend HTTP');
  assert.ok(grants.includes(origin+'/*'),'the native Chrome target grant is required');
  const pinned=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.deepEqual(pinned.networkOrigins,[origin]);
  assert.equal(pinned.nativeNetworkFences.length,1);
  const revoked=await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:[origin+'/*']});
  assert.equal(revoked.length,1);
  assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).resultDeliveryRevoked,true);
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),
    error=>['E_PERMISSION','E_CANCELLED'].includes(error.code));
  assert.equal(sent,1);
});

test('Dev draft axiosx denied by Chrome never dispatches or silently asks for an Origin grant',async t=>{
  const f=await fixture(),denied='https://not-approved.example';
  f.api.permissions.contains=async({origins})=>!origins.includes(denied+'/*');
  f.api.permissions.request=()=>{assert.fail('a running script must not request Chrome permissions');};
  let sent=0;t.mock.method(globalThis,'fetch',async()=>{sent++;throw Error('must not send');});
  const run=await f.authority.startControllerRun({requestId:crypto.randomUUID(),
    source:{kind:'draft',sourceUtf8:'return await axiosx.get("https://not-approved.example/api");'},
    paramsWire:encodeValue({}),target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},
    deadlineAt:Date.now()+30000},f.sender);
  const envelope={requestId:'denied-http',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:denied+'/api'}])}};
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_PERMISSION'));
  assert.equal(sent,0);
  assert.deepEqual((await f.rows('runs')).find(row=>row.runId===run.runId).networkOrigins,[]);
  assert.equal((await f.rows('commandJournal')).filter(row=>row.envelope?.requestId==='denied-http').length,0);
});

test('controller network grant pins a real broker GET to exact run Origin and fences revocation',async()=>{
  const f=await fixture(),revision=await f.commit();
  const run=await f.start(revision,undefined,{networkOrigins:['https://httpbingo.org']});
  assert.deepEqual(run.networkOrigins,['https://httpbingo.org']);
  const originalFetch=globalThis.fetch;let dispatches=0,credentials;
  globalThis.fetch=async(url,init)=>{
    assert.equal(url,'https://httpbingo.org/get?source=opendesk');
    credentials=init.credentials;dispatches++;
    return new Response(JSON.stringify({path:'/get',ok:true}),{status:200,headers:{'content-type':'application/json'}});
  };
  const envelope=(requestId,url,kind='service',method='AXIOS_GET')=>({requestId,identity:run.identity,
    revision:run.revision,target:run.target,
    operation:{kind,method,args:controlEncode([{url,config:{responseType:'json'}}])}});
  try{
    const current=envelope('httpbingo-approved','https://httpbingo.org/get?source=opendesk');
    const first=await f.authority.controllerOperation({envelope:current},f.sender);
    assert.equal(first.error,undefined);
    assert.deepEqual(await f.authority.controllerOperation({envelope:current},f.sender),first);
    const observed=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId==='httpbingo-approved');
    assert.equal(observed.state,'durable');assert.equal(observed.submissionCount,1);
    assert.deepEqual(decodeValue(observed.valueWire).data,{path:'/get',ok:true});
    assert.equal(credentials,'omit');assert.equal(dispatches,1);
    assert.equal(dispatches,1);
    // Revoking this additional HTTP origin invalidates the whole live run,
    // including result delivery; another Chrome grant cannot resurrect it.
    const revoked=await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:['https://httpbingo.org/*']});
    assert.equal(revoked.length,1);
    assert.equal((await f.rows('runs')).find(x=>x.runId===run.runId).resultDeliveryRevoked,true);
    f.setAllowed(true);
    await assert.rejects(f.authority.controllerOperation({envelope:envelope('revoked-origin','https://httpbingo.org/get')},f.sender),code('E_PERMISSION'));
    const without=await fixture(),other=await without.start(await without.commit());
    const unapproved={requestId:'not-approved',identity:other.identity,revision:other.revision,target:other.target,
      operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:'https://unapproved.example/get'}])}};
    await assert.rejects(without.authority.controllerOperation({envelope:unapproved},without.sender),code('E_PERMISSION'));
    assert.equal(dispatches,1);
  }finally{globalThis.fetch=originalFetch;}
});

test('controller HTTP uses the admitted target origin and repeats only a saved response', async () => {
  const f=await fixture(), run=await f.start(await f.commit());
  const originalFetch=globalThis.fetch; let calls=0;
  globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({accepted:false}),{status:200,headers:{'content-type':'application/json'}});};
  const envelope={requestId:'http-once',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'service',method:'AXIOS_POST',args:controlEncode([{url:'https://a.example/effect',data:{n:0}}])}};
  try {
    const first=await f.authority.controllerOperation({envelope},f.sender);
    assert.deepEqual(await f.authority.controllerOperation({envelope},f.sender),first); assert.equal(calls,1);
    const row=(await f.rows('commandJournal')).find(r=>r.envelope?.requestId==='http-once');
    assert.equal(row.state,'durable'); assert.equal(decodeValue(row.valueWire).data.accepted,false);
    await assert.rejects(f.authority.controllerOperation({envelope:{...envelope,requestId:'cross-origin',operation:{...envelope.operation,
      args:controlEncode([{url:'https://other.example/effect',data:{}}])}}},f.sender),code('E_PERMISSION'));
    assert.equal(calls,1);
  } finally {globalThis.fetch=originalFetch;}
});

test('saved controller result is retained but is not delivered after target permission revocation', async () => {
  const f=await fixture(), run=await f.start(await f.commit());
  const settled=await f.finish(run);
  assert.equal((await f.authority.snapshotControllerRun({runId:run.runId},f.sender)).results.length,1);
  f.setAllowed(false);
  const denied=await f.authority.snapshotControllerRun({runId:run.runId},f.sender);
  assert.equal(denied.results.length,0); assert.equal(denied.run.state,'completed');
  assert.deepEqual((await f.rows('results')).find(r=>r.resultId===settled.result.resultId),settled.result);
});

test('observed HTTP error is durable and never sent twice', async () => {
  const f=await fixture(),run=await f.start(await f.commit()); const original=globalThis.fetch; let calls=0;
  globalThis.fetch=async()=>{calls++;return new Response('no',{status:403});};
  const envelope={requestId:'http-error',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:'https://a.example/error'}])}};
  try {
    const first=await f.authority.controllerOperation({envelope},f.sender);
    const saved=await f.authority.controllerOperation({envelope},f.sender);
    assert.deepEqual(first,saved);
    assert.equal(saved.error.code,'E_HTTP');assert.equal(saved.error.cause.status,403);assert.equal(calls,1);
    assert.equal((await f.rows('commandJournal')).find(row=>row.envelope?.requestId==='http-error').state,'durable');
  } finally {globalThis.fetch=original;}
});

test('controller initialization failure plus lost finish response still retires its admitted slot', async () => {
  const f=await fixture(),revision=await f.commit();
  const controller=Object.fromEntries(['startControllerRun','controllerOperation','stopControllerRun','finishControllerRun','snapshotControllerRun','retireControllerTarget']
    .map(method=>[method,request=>f.authority[method](request,f.sender)]));
  controller.finishControllerRun=async request=>{await f.authority.finishControllerRun(request,f.sender);throw Object.assign(new Error('response lost'),{code:'E_EFFECT_UNKNOWN'});};
  const client={ready:Promise.resolve(f.registration),controller,storage:{},pagePort:{},exportBridge:{},entitlement:{},runCommands:{},subscribeRun:()=>()=>{}};
  const host=createRunHost({api:f.api,client,document:undefined,templateModuleFactory:null,
    controllerFactory(){throw Object.assign(new Error('realm unavailable'),{code:'E_SANDBOX_CREATION'});}});
  await assert.rejects(host.start({scriptId:'script',revision:revision.revision,contentHash:revision.contentHash,
    target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},params:{},deadlineAt:Date.now()+30000}),code('E_SANDBOX_CREATION'));
  const run=(await f.rows('runs')).find(row=>row.tag==='controller-run');
  assert.equal(run.state,'failed');assert.equal(run.retirementState,'released');assert.equal(host.currentRun,null);
  host.dispose();
});

test('repeating finish after permission revocation cannot bypass result delivery authorization', async () => {
  const f=await fixture(),run=await f.start(await f.commit());await f.finish(run);
  f.setAllowed(false);await assert.rejects(f.finish(run),code('E_PERMISSION'));
  assert.equal((await f.rows('results')).filter(row=>row.tag==='controller-result').length,1);
});

function currentPageFixture(f) {
  let active=2;const listeners=new Set();
  f.api.tabs.onActivated={addListener:listener=>listeners.add(listener),removeListener:listener=>listeners.delete(listener)};
  f.api.tabs.query=async ({windowId})=>[{...f.tabs.get(active),windowId,active:true,status:'complete'}];
  f.tabs.set(3,{id:3,incognito:false,url:'https://a.example/page'});
  const target={mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top',expectedUrl:'https://a.example/page',expectedWindowId:7};
  return {target,listeners,switch(){active=3;for(const listener of listeners)listener({windowId:7,tabId:3});}};
}
test('Current Page active switch before admission rejects same URL B without creating run',async()=>{
  const f=await fixture(),candidate=currentPageFixture(f),revision=await f.commit();candidate.switch();
  await assert.rejects(f.start(revision,candidate.target),{code:'E_DOCUMENT_STALE'});
  assert.equal((await f.rows('runs')).filter(row=>row.tag==='controller-run').length,0);assert.equal(candidate.listeners.size,0);
});
test('same-URL navigation beginning during admission invalidates the old document before commit',async()=>{
  const f=await fixture(),candidate=currentPageFixture(f),revision=await f.commit(),pin=f.storage.pinScriptRevision,listeners=new Set();
  f.api.webNavigation.onBeforeNavigate={addListener:listener=>listeners.add(listener),removeListener:listener=>listeners.delete(listener)};
  f.storage.pinScriptRevision=async(...args)=>{const value=await pin(...args);for(const listener of listeners)listener({tabId:2,frameId:0,url:candidate.target.expectedUrl});return value;};
  await assert.rejects(f.start(revision,candidate.target),{code:'E_DOCUMENT_STALE'});
  const run=(await f.rows('runs')).find(row=>row.tag==='controller-run');
  assert.equal(run.retirementState,'released');assert.equal(run.workerRetired,true);
  assert.equal((await f.rows('runs')).find(row=>row.tag==='slot').state,'available');
  assert.equal((await f.rows('results')).find(row=>row.runId===run.runId).revision.sourceHash,revision.contentHash);
  assert.equal(listeners.size,0);assert.equal(f.calls.length,0);
});

test('Current Page activation during pin fails original run durably and releases slot',async()=>{
  const f=await fixture(),candidate=currentPageFixture(f),revision=await f.commit(),pin=f.storage.pinScriptRevision;
  f.storage.pinScriptRevision=async(...args)=>{const value=await pin(...args);candidate.switch();return value;};
  await assert.rejects(f.start(revision,candidate.target),{code:'E_DOCUMENT_STALE'});
  const run=(await f.rows('runs')).find(row=>row.tag==='controller-run');assert.equal(run.state,'failed');assert.equal(run.retirementState,'released');
  const result=(await f.rows('results')).find(row=>row.runId===run.runId);assert.equal(result.resultId,run.resultId);assert.equal(result.revision.sourceHash,revision.contentHash);assert.equal(result.outcome.error.code,'E_DOCUMENT_STALE');assert.equal(candidate.listeners.size,0);assert.equal(f.calls.length,0);
});
test('Current Page activation after last native observation is fenced; admitted target can later be inactive',async()=>{
  const f=await fixture(),candidate=currentPageFixture(f),revision=await f.commit(),query=f.api.tabs.query;let count=0;
  f.api.tabs.query=async request=>{const rows=await query(request);if(++count===4)candidate.switch();return rows;};
  await assert.rejects(f.start(revision,candidate.target),{code:'E_DOCUMENT_STALE'});assert.equal(candidate.listeners.size,0);
  const failed=(await f.rows('runs')).find(row=>row.tag==='controller-run');
  assert.equal(failed.state,'failed');assert.equal(failed.retirementState,'released');
  assert.equal((await f.rows('runs')).find(row=>row.tag==='slot').state,'available');
  assert.equal((await f.rows('results')).find(row=>row.runId===failed.runId).outcome.error.code,'E_DOCUMENT_STALE');
  assert.ok((await f.rows('commandJournal')).filter(row=>row.tag==='script-revision-pin').every(row=>row.released));
  const second=await fixture(),c=currentPageFixture(second),run=await second.start(await second.commit(),c.target);
  c.switch();assert.equal(c.listeners.size,0);assert.equal(run.target.tabId,2);assert.equal(run.target.windowId,7);
  await second.finish(run);assert.equal((await second.rows('runs')).find(row=>row.runId===run.runId).state,'completed');
});

test('native target changes after final candidate query reject admission and release durable slot and pin', async () => {
  for (const change of [{status:'loading'}, {status:'unloaded'}, {pendingUrl:'https://a.example/next'}, {url:'https://a.example/page?spa=changed'}]) {
    const f=await fixture(), candidate=currentPageFixture(f), revision=await f.commit(), query=f.api.tabs.query;
    const listeners=new Set(); f.api.tabs.onUpdated={addListener:l=>listeners.add(l),removeListener:l=>listeners.delete(l)};
    let count=0;
    f.api.tabs.query=async request=>{const value=await query(request);if (++count===4) for (const listener of listeners) listener(2,change,{...f.tabs.get(2),...change});return value;};
    let runId;
    await assert.rejects(f.start(revision,candidate.target), error=>{runId=error.runId;return error.code==='E_DOCUMENT_STALE';});
    assert.ok(runId);
    const run=(await f.rows('runs')).find(row=>row.runId===runId);
    assert.equal(run.state,'failed');assert.equal(run.retirementState,'released');assert.equal(run.workerRetired,true);
    assert.equal((await f.rows('runs')).find(row=>row.tag==='slot').state,'available');
    assert.equal((await f.rows('results')).find(row=>row.runId===runId).revision.sourceHash,revision.contentHash);
    assert.ok((await f.rows('commandJournal')).filter(row=>row.tag==='script-revision-pin').every(row=>row.released));
    assert.equal(listeners.size,0);assert.equal(candidate.listeners.size,0);assert.equal(f.calls.length,0);
  }
});


test('draft source is bound to one durable run, not saved as a script head, and erased only after retirement',async()=>{
  const f=await fixture(), sourceUtf8='return {value:params.value};';
  const request={requestId:crypto.randomUUID(),source:{kind:'draft',sourceUtf8},
    paramsWire:encodeValue({value:5}),target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},
    deadlineAt:Date.now()+30000};
  const claim=await f.authority.startControllerRun(request,f.sender);
  const expectedHash=await digestUtf8(sourceUtf8);
  assert.equal(claim.sourceKind,'draft');assert.equal(claim.sourceUtf8,sourceUtf8);
  assert.equal(claim.revision.sourceHash,expectedHash);
  assert.equal((await f.rows('scriptHeads')).length,0);
  assert.equal((await f.rows('scriptRevisions')).length,0);
  const admitted=(await f.rows('runs')).find(row=>row.runId===claim.runId);
  assert.equal(admitted.draftSourceUtf8,sourceUtf8);
  const duplicate=await f.authority.startControllerRun(request,f.sender);
  assert.equal(duplicate.duplicate,true);assert.equal(duplicate.runId,claim.runId);
  await assert.rejects(f.authority.startControllerRun({...request,source:{kind:'draft',sourceUtf8:'return 999;'}},f.sender),{code:'E_REQUEST_CONFLICT'});
  const finished=await f.finish(claim);
  assert.equal(finished.result.sourceKind,'draft');assert.equal(finished.result.revision.sourceHash,expectedHash);
  await f.authority.retireControllerTarget({runId:claim.runId},f.sender);
  const retired=(await f.rows('runs')).find(row=>row.runId===claim.runId);
  assert.equal(retired.retirementState,'released');assert.equal(retired.draftSourceUtf8,undefined);
  assert.equal(retired.revision.sourceHash,expectedHash);
  assert.equal((await f.rows('scriptRevisions')).length,0);
});

test('controller never trusts draft callers to assert their own saved hash or unrecognized source format',async()=>{
  const f=await fixture();
  const base={requestId:crypto.randomUUID(),paramsWire:encodeValue({}),
    target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},deadlineAt:Date.now()+30000};
  await assert.rejects(f.authority.startControllerRun({...base,source:{kind:'draft',sourceUtf8:'return 1;',contentHash:'a'.repeat(64)}},f.sender),{code:'E_SCHEMA'});
  await assert.rejects(f.authority.startControllerRun({...base,source:{kind:'main-v1',sourceUtf8:'return 1;'}},f.sender),{code:'E_SCHEMA'});
  assert.equal((await f.rows('runs')).filter(row=>row.tag==='controller-run').length,0);
  assert.equal((await f.rows('scriptHeads')).length,0);
});

test('Page preview and Controller share one atomic slot across service instances and unknown receipts',async()=>{
 const f=await fixture(),revision=await f.commit(),p={nonce:'page-one',tabId:2,documentId:'doc-top',sourceHash:'a'.repeat(64)};
 await f.authority.pagePreviewAdmission.reserve(p,f.sender);
 await assert.rejects(f.start(revision),code('E_OWNER'));
 assert.equal((await f.rows('runs')).filter(r=>r.tag==='controller-run').length,0);
 const restarted=createRunAuthority({loadBuiltin:loadFakeBuiltin,storage:f.storage,api:f.api,session:'browser-session',clock:f.clock});
 await restarted.recover();
 await assert.rejects(restarted.pagePreviewAdmission.reserve({...p,nonce:'page-two'},f.sender),code('E_OWNER'));
 await restarted.pagePreviewAdmission.release({nonce:'late-unrelated'});
 assert.equal((await f.authority.snapshotControllerRun({},f.sender)).slotAvailable,false);
 await restarted.pagePreviewAdmission.release({removedTabId:99});
 await assert.rejects(f.start(revision),code('E_OWNER'));
 await restarted.pagePreviewAdmission.release({removedTabId:2});
 const run=await f.start(revision);assert.equal(run.state,'running');
 await assert.rejects(restarted.pagePreviewAdmission.reserve(p,f.sender),code('E_OWNER'));
 await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);
 const contenders=await Promise.allSettled(['first','second'].map(nonce=>restarted.pagePreviewAdmission.reserve({...p,nonce},f.sender)));
 assert.equal(contenders.filter(r=>r.status==='fulfilled').length,1);assert.equal(contenders.filter(r=>r.status==='rejected'&&r.reason.code==='E_OWNER').length,1);
});

test('HTTP first delivery preserves full response cause for 404, 429 and 500',async()=>{
  const original=globalThis.fetch;
  try{
    for(const status of [404,429,500]){
      const f=await fixture(),run=await f.start(await f.commit());let calls=0;
      globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({status,accepted:false}),
        {status,headers:{'content-type':'application/json','x-receipt':'observed'}});};
      const envelope={requestId:'http-error',identity:run.identity,revision:run.revision,target:run.target,
        operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:'https://a.example/error'}])}};
      const first=await f.authority.controllerOperation({envelope},f.sender);
      assert.deepEqual(first,await f.authority.controllerOperation({envelope},f.sender));
      assert.equal(first.requestId,envelope.requestId);
      assert.equal(first.error.code,'E_HTTP');assert.equal(first.error.cause.status,status);
      assert.deepEqual(first.error.cause.response.data,{status,accepted:false});
      assert.equal(first.error.cause.response.headers['x-receipt'],'observed');
      assert.equal(first.error.cause.response.config.url,'https://a.example/error');
      assert.equal(first.error.status,undefined);assert.equal(first.error.response,undefined);
      assert.equal(calls,1);
      const row=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId==='http-error');
      assert.equal(row.state,'durable');assert.equal(row.effectState,'response-observed');
      assert.deepEqual(first,row.reply);assert.equal(row.submissionCount,1);
    }
  }finally{globalThis.fetch=original;}
});

test('recovery preserves durable HTTP error cause without delivering or redispatching the old request',async()=>{
 const original=globalThis.fetch;
 try{
  const f=await fixture(),run=await f.start(await f.commit());let calls=0;
  globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({status:500,retry:false}),
   {status:500,headers:{'content-type':'application/json','x-receipt':'before-recovery'}});};
  const envelope={requestId:'http-recovery',identity:run.identity,revision:run.revision,target:run.target,
   operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:'https://a.example/error',config:{responseType:'json'}}])}};
  const reply=await f.authority.controllerOperation({envelope},f.sender);
  assert.equal(reply.error.code,'E_HTTP');assert.equal(reply.error.cause.status,500);
  assert.deepEqual(reply.error.cause.response.data,{status:500,retry:false});
  const before=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId);

  await f.authority.recover();
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_CANCELLED'));
  const after=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId);
  assert.equal(after.state,'durable');assert.equal(after.effectState,'response-observed');
  assert.deepEqual(after.reply,reply);assert.deepEqual(after.nativeReceipts,before.nativeReceipts);
  assert.equal(after.submissionCount,1);assert.equal(calls,1);
  const recovered=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.equal(recovered.state,'paused_unknown');assert.equal(recovered.terminalReason,'worker-restart');
 }finally{globalThis.fetch=original;}
});

test('durable HTTP errors still obey permission, document, deadline, stop and host delivery fences',async()=>{
  const original=globalThis.fetch;
  const fences=[
    ['permission','E_PERMISSION',async f=>f.setAllowed(false)],
    ['document','E_DOCUMENT_REPLACED',async f=>{f.frames.get(2)[0].documentId='replacement';}],
    ['deadline','E_TIMEOUT',async(f,run)=>{f.clock.now=()=>run.deadlineAt;}],
    ['stop','E_CANCELLED',async(f,run)=>f.authority.stopControllerRun({runId:run.runId,requestId:'stop-http'},f.sender)],
    ['host','E_OWNER',async f=>f.authority.loseHost(f.registration.registrationId,{documentGone:true})]
  ];
  try{
    for(const [name,expected,fence] of fences){
      const f=await fixture(),run=await f.start(await f.commit());let calls=0,fenced=false;
      globalThis.fetch=async()=>{calls++;return new Response('no',{status:500});};
      const envelope={requestId:`http-${name}`,identity:run.identity,revision:run.revision,target:run.target,
        operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:'https://a.example/error'}])}};
      const transaction=f.storage.transaction.bind(f.storage);
      f.storage.transaction=async(...args)=>{
        const answer=await transaction(...args);
        if(!fenced&&f.storage.writes.some(write=>write.value?.reply?.error?.code==='E_HTTP')){
          fenced=true;await fence(f,run);
        }
        return answer;
      };
      await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code(expected),name);
      assert.equal(fenced,true,name);assert.equal(calls,1,name);
      const row=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId);
      assert.equal(row.state,'durable',name);assert.equal(row.reply.error.cause.status,500,name);
      await assert.rejects(f.authority.controllerOperation({envelope},f.sender));
      assert.equal(calls,1,name);
    }
  }finally{globalThis.fetch=original;}
});

test('HTTP timeout, transport, forged error and malformed JSON without a receipt remain unknown',async()=>{
  const original=globalThis.fetch;
  try{
    for(const [name,expected,fetchReply,config] of [
      ['timeout','E_TIMEOUT',()=>{throw Object.assign(new Error('timeout'),{code:'E_TIMEOUT'});},{}],
      ['transport','E_NETWORK',()=>{throw new Error('disconnected');},{}],
      ['forged','E_HTTP',()=>{throw Object.assign(new Error('forged'),{code:'E_HTTP',status:500,response:{status:500}});},{}],
      ['malformed','E_VALUE_SERIALIZATION',()=>new Response('{',{status:500}),{responseType:'json'}]
    ]){
      const f=await fixture(),run=await f.start(await f.commit());let calls=0;
      globalThis.fetch=async()=>{calls++;return fetchReply();};
      const envelope={requestId:`http-${name}`,identity:run.identity,revision:run.revision,target:run.target,
        operation:{kind:'service',method:'AXIOS_GET',args:controlEncode([{url:'https://a.example/error',config}])}};
      await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code(expected));
      const row=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId);
      assert.equal(row.state,name==='timeout'?'cancelled':'effect_unknown',name);assert.equal(row.reply,undefined,name);
      assert.equal((row.nativeReceipts||[]).length,0,name);
      await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
      assert.equal(calls,1,name);
    }
  }finally{globalThis.fetch=original;}
});

test('Controller saved revision gates on breaking ABI and malformed runtime digests while admitting compatible rebuilds',async()=>{
  for(const kind of ['abi','malformed-bundle','malformed-catalog']){
    const f=await fixture(),saved=await f.commit();
    f.setBuiltin({...fakeBuiltinSource,...(kind==='abi'?{abi:'future-runtime'}:kind==='malformed-bundle'?{sha256:'not-hex'}:{catalogSha256:'not-hex'})});
    await assert.rejects(f.start(saved),code('E_BUILTIN_VERSION_UNAVAILABLE'));
    assert.equal((await f.rows('runs')).filter(row=>row.tag==='controller-run').length,0);
    assert.equal((await f.rows('commandJournal')).filter(row=>row.tag==='script-revision-pin').length,0);
  }
  const f=await fixture(),saved=await f.commit();
  f.setBuiltin({...fakeBuiltinSource,sha256:'b'.repeat(64),catalogSha256:'c'.repeat(64)});
  const admitted=await f.start(saved);
  assert.equal(admitted.revision.builtinIdentity.bundleSha256,'b'.repeat(64));
});

test('Controller admission fence wins over an in-flight ordinary start and survives recovery',async()=>{
  const f=await fixture(),requestId='stop-before-admission',request={requestId,
    source:{kind:'draft',sourceUtf8:'return 1;'},paramsWire:encodeValue({}),
    target:{mode:'owned',url:'https://a.example/page'},deadlineAt:Date.now()+30000};
  const entered=Promise.withResolvers(),grant=Promise.withResolvers();
  f.api.permissions.contains=async()=>{entered.resolve();return grant.promise;};
  const fence=()=>f.authority.fenceControllerAdmission({requestId},f.sender);
  const started=f.authority.startControllerRun(request,f.sender);
  const cancelled=assert.rejects(started,code('E_CANCELLED'));
  // Attach a rejection handler up front; the assertions below can fail first.
  cancelled.catch(()=>{});
  try{
    await Promise.race([entered.promise,started]);
    const receipt={requestId,state:'not-admitted'};
    const journalKey='controller-start:'+canonical([f.registration.registrationId,requestId]);
    assert.deepEqual(await fence(),receipt);
    const writes=()=>f.storage.writes.filter(row=>row.store==='commandJournal'&&row.key===journalKey).length;
    assert.equal(writes(),1);
    await f.authority.recoverControllers();
    assert.deepEqual(await fence(),receipt);
    assert.equal(writes(),1);
  }finally{grant.resolve(true);}
  await cancelled;
  await assert.rejects(f.authority.startControllerRun(request,f.sender),code('E_CANCELLED'));
  assert.deepEqual(await f.rows('runs'),[]);
  assert.deepEqual(await f.rows('results'),[]);
  assert.deepEqual(f.calls,[]);
});

test('Controller admission fence returns the original Run only to its registered Host',async()=>{
  const f=await fixture(),requestId='admission-first',request={requestId,
    source:{kind:'draft',sourceUtf8:'return 1;'},paramsWire:encodeValue({}),
    target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},deadlineAt:Date.now()+30000};
  const admitted=await f.authority.startControllerRun(request,f.sender);
  const {run}=await f.authority.snapshotControllerRun({runId:admitted.runId},f.sender);
  const fence=(sender)=>f.authority.fenceControllerAdmission({requestId},sender);
  const other={...f.sender,documentId:'other-host',tab:{id:3,incognito:false}};
  await assert.rejects(fence(other),code('E_OWNER'));
  f.frames.set(3,[{frameId:0,documentId:other.documentId,url:other.url}]);
  await f.register(other,'host-two');
  assert.deepEqual(await fence(other),{requestId,state:'not-admitted'});
  await assert.rejects(f.authority.startControllerRun(request,other),code('E_CANCELLED'));
  const writes=f.storage.writes.length;
  const receipt={requestId,state:'admitted',run};
  assert.equal(run.runId,admitted.runId);
  assert.deepEqual(await fence(f.sender),receipt);
  assert.deepEqual(await fence(f.sender),receipt);
  assert.equal(f.storage.writes.length,writes);
  assert.equal((await f.authority.startControllerRun(request,f.sender)).duplicate,true);
  assert.deepEqual((await f.rows('runs')).filter(row=>row.tag==='controller-run').map(row=>row.runId),[run.runId]);
});

test('Controller admission fence permits retirement after site revocation without result delivery',async()=>{
  const f=await fixture(),requestId='revoked-admission';
  const admitted=await f.authority.startControllerRun({requestId,
    source:{kind:'draft',sourceUtf8:'return 1;'},paramsWire:encodeValue({}),
    target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},deadlineAt:Date.now()+30000},f.sender);
  const {runId}=admitted;
  f.setAllowed(false);
  await f.authority.invalidateControllerTarget({permissionRemoved:true,origins:['https://a.example/*']});
  const fenced=await f.authority.fenceControllerAdmission({requestId},f.sender);
  assert.equal(fenced.state,'admitted');assert.equal(fenced.run.runId,runId);
  assert.equal(fenced.run.terminalReason,'E_PERMISSION');
  await assert.rejects(f.finish(admitted,'stopped'),code('E_PERMISSION'));
  const retired=await f.authority.retireControllerTarget({runId},f.sender);
  assert.equal(retired.state,'released');assert.equal(retired.releaseCount,1);
  const observed=await f.authority.snapshotControllerRun({runId},f.sender);
  assert.equal(observed.run.retirementState,'released');assert.equal(observed.slotAvailable,true);
  assert.equal(observed.results.length,0);assert.ok(observed.resultDeliveryDenied.includes(runId));
  assert.equal((await f.rows('results')).filter(result=>result.runId===runId).length,1);
  assert.equal(f.calls.some(x=>x.method==='remove'),false);
});

test('Controller admission fence is pruned on recovery only after permanent Host loss',async()=>{
  const f=await fixture(),revision=await f.commit(),requestId='stop-before-host-loss';
  const fence=()=>f.authority.fenceControllerAdmission({requestId},f.sender);
  const receipt=await fence();
  const key='controller-start:'+canonical([f.registration.registrationId,requestId]);
  const journalEntry=()=>f.storage.transaction(['commandJournal'],'readonly',tx=>tx.get('commandJournal',key));
  await f.authority.loseHost(f.registration.registrationId,{documentGone:false});
  await f.authority.recoverControllers();
  assert.ok(await journalEntry());
  assert.deepEqual(await fence(),receipt);
  await f.authority.loseHost(f.registration.registrationId,{documentGone:true});
  await f.authority.recoverControllers();
  assert.equal(await journalEntry(),undefined);
  await assert.rejects(fence(),code('E_OWNER'));
  await assert.rejects(f.start(revision,undefined,{requestId}),code('E_OWNER'));
});

test('duplicate draft admissions require the original frozen runtime, without another run or dispatch',async()=>{
  for(const kind of ['missing','abi','bundle','catalog']){
    const f=await fixture(),request={requestId:crypto.randomUUID(),source:{kind:'draft',sourceUtf8:'return 1;'},
      paramsWire:encodeValue({}),target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},deadlineAt:Date.now()+30000};
    const admitted=await f.authority.startControllerRun(request,f.sender);
    assert.equal((await f.authority.startControllerRun(request,f.sender)).duplicate,true);
    if(kind==='missing')await f.storage.transaction(['runs'],'readwrite',async tx=>{
      const run=(await tx.all('runs')).find(row=>row.runId===admitted.runId);
      delete run.builtinIdentity;await tx.put('runs',run,run.runId);
    });
    else f.setBuiltin({...fakeBuiltinSource,...(kind==='abi'?{abi:'future-runtime'}:kind==='bundle'?{sha256:'b'.repeat(64)}:{catalogSha256:'c'.repeat(64)})});
    await assert.rejects(f.authority.startControllerRun(request,f.sender),code('E_BUILTIN_VERSION_UNAVAILABLE'));
    assert.equal((await f.rows('runs')).filter(row=>row.tag==='controller-run').length,1);
    assert.equal((await f.rows('commandJournal')).filter(row=>row.tag==='script-revision-pin').length,0);
    assert.equal(f.calls.filter(row=>row.method==='userScripts.execute').length,0);
  }
});

async function cloudTaskFixture({controlProtocol}={}){
  const f=await installedTaskFixture(),cloud=f.authority.cloud,executorId=crypto.randomUUID();
  const config={url:'http://127.0.0.1:43112',providerId:'provider',credential:'test-only',executorId,namespace:`tool:${f.api.runtime.id}`,enabled:true,grantId:'grant',tasks:[{...f.resolved,resultAllowed:true}]};
  const assignment={assignmentId:'assignment',executorId,claimId:'claim',leaseUntil:Date.now()+90000,jobId:'job',task:{taskId:f.resolved.taskId,version:f.resolved.version,manifestHash:f.resolved.manifestHash,sourceHash:f.resolved.contentHash},params:{no:false,zero:0},target:{mode:'owned',url:'https://a.example/page'}};
  if(controlProtocol===2){
    Object.assign(config,{pairingId:crypto.randomUUID(),pairingGeneration:1});
    Object.assign(assignment,{providerId:config.providerId,pairingId:config.pairingId,pairingGeneration:1,
      attemptEpoch:1,controlProtocol:2,controlGeneration:crypto.randomUUID()});
  }
  const requestId='cloud:assignment',row={tag:'cloud-request-v1',requestId,digest:'digest',assignment,params:assignment.params,task:config.tasks[0],grantId:config.grantId,namespace:config.namespace,state:'waiting'};
  if(controlProtocol===2)row.identity={pairing:{providerId:config.providerId,executorId,pairingId:config.pairingId,pairingGeneration:1},
    jobId:assignment.jobId,claimId:assignment.claimId,assignmentId:assignment.assignmentId,attemptEpoch:1};
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{await tx.put('frameworkKV',config,'cloud:config');await tx.put('frameworkKV',row,'cloud:request:'+requestId);});
  const {params,...resolvedRequest}=await cloud.cloudResolve({requestId},f.sender);
  const request={...resolvedRequest,paramsWire:encodeValue(params)};
  return {...f,cloud,config,row,request,requestId};
}
test('cloud status returns bounded redacted pages and supports a cheap heartbeat',async()=>{
  const f=await cloudTaskFixture();
  for(let i=0;i<75;i++){
    const row={...f.row,requestId:'cloud:extra-'+String(i).padStart(3,'0'),createdAt:i+1};
    await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',row,'cloud:request:'+row.requestId));
  }
  let historyReads=0;
  const transaction=f.storage.transaction.bind(f.storage);
  f.storage.transaction=(names,mode,body)=>transaction(names,mode,tx=>body({...tx,all:async name=>{
    if(name==='frameworkKV')historyReads++;
    return tx.all(name);
  }}));
  await f.authority.resolveInstalledTask({taskId:f.resolved.taskId},f.sender);
  const authorizationReads=historyReads;
  historyReads=0;
  const cheap=await f.cloud.cloudStatus({includeRequests:false},f.sender);
  assert.equal(cheap.requestTotal,null);assert.deepEqual(cheap.requests,[]);
  assert.equal(historyReads,0,'heartbeat must not enumerate historical cloud records');
  await f.cloud.cloudResolve({requestId:f.requestId},f.sender);
  assert.equal(historyReads,authorizationReads,'request resolution adds no history scan beyond existing task authorization');
  const full=await f.cloud.cloudStatus({limit:5},f.sender);
  assert.equal(historyReads,authorizationReads+1,'the bounded observation explicitly reads history once');
  assert.equal(full.requestTotal,76);assert.equal(full.requests.length,5);
  assert.equal(full.requestPage.nextOffset,5);
  // The authenticated Side Panel needs opaque request keys for per-task Stop.
  // Assert the complete management projection instead of rejecting the keys
  // themselves; unverified Run identities and provider secrets stay excluded.
  const managementFields=['requestId','requestKey','jobId','canStopThis','taskTitle',
    'state','runState','retirementState','reason','outcomeUnknown','receipt','targetReady'].sort();
  for(const request of full.requests){
    assert.deepEqual(Object.keys(request).sort(),managementFields,
      'Cloud Host history must not expose assignment, credentials, params, target or unverified Run references');
    assert.match(request.requestId,/^cloud:extra-\d{3}$/);
    assert.equal(request.requestKey,'cloud:request:'+request.requestId);
  }
  const next=await f.cloud.cloudStatus({limit:5,offset:5},f.sender);
  assert.equal(next.requests.length,5);assert.equal(next.requestTotal,76);
  await assert.rejects(f.cloud.cloudStatus({limit:500},f.sender),code('E_SCHEMA'));
  await assert.rejects(f.cloud.cloudStatus({offset:-1},f.sender),code('E_SCHEMA'));
  await assert.rejects(f.cloud.cloudStatus({executorNamespace:'other'},f.sender),code('E_SCHEMA'));
});
test('indexed Cloud status and observer use bounded native KV cursor API without full history reads',async()=>{
  const f=await cloudTaskFixture();
  for(let i=0;i<125;i++){
    const row={...f.row,requestId:'cloud:indexed-'+String(i).padStart(3,'0'),
      createdAt:i,state:i%2?'waiting':'finished'};
    await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',row,
      'cloud:request:'+row.requestId));
  }
  let fullReads=0,scans=0,keys=0,mutations=0;
  const original=f.storage.transaction.bind(f.storage);
  f.storage.nativeCursorPaging=true;
  f.storage.transaction=(stores,mode,callback)=>original(stores,mode,tx=>callback({
    ...tx,
    all:store=>{if(store==='frameworkKV')fullReads++;return tx.all(store);},
    keys:(store,options)=>{if(store==='frameworkKV')keys++;return tx.keys(store,options);},
    scan:(store,options)=>{if(store==='frameworkKV')scans++;return tx.scan(store,options);},
    put:(store,value,key)=>{
      if(store==='frameworkKV'&&key.startsWith('cloud:history:'))mutations++;
      return tx.put(store,value,key);
    }
  }));
  const status=await f.cloud.cloudStatus({limit:20,offset:30},f.sender);
  assert.equal(status.requestTotal,126);
  assert.equal(status.requests.length,20);
  assert.equal(status.historyIndexStatus,'indexed');
  assert.equal(keys,1);
  assert.equal(fullReads,0);
  const indexedWrites=mutations;
  const view=await f.cloud.cloudObserve({limit:20,offset:10,state:'waiting'});
  assert.equal(view.requestTotal,126);
  assert.equal(view.matchingTotal,63);
  assert.equal(view.rows.length,20);
  assert.equal(view.states.finished,63);
  assert.equal(fullReads,0);
  assert.equal(mutations,indexedWrites);
  assert(scans>=2);
  assert.doesNotMatch(JSON.stringify(view),/cloud:indexed|assignment|credential|params|runId|secret|target/);
  // Observer only performs native readonly transactions and never reindexes.
  assert.equal(mutations,indexedWrites);
});
test('Cloud quota during index migration preserves requests and leaves management readable',async()=>{
  const f=await cloudTaskFixture(),original=f.storage.transaction.bind(f.storage);
  f.storage.nativeCursorPaging=true;
  let failOnce=true,attempts=0;
  f.storage.transaction=(stores,mode,callback)=>original(stores,mode,tx=>callback({
    ...tx,
    keys:(store,options)=>{attempts++;return tx.keys(store,options);},
    put:(store,value,key)=>{
      if(failOnce&&mode==='readwrite'&&store==='frameworkKV'&&key.startsWith('cloud:history:')){
        failOnce=false;throw Object.assign(new Error('Quota'),{code:'E_QUOTA'});
      }
      return tx.put(store,value,key);
    }
  }));
  const first=await f.cloud.cloudStatus({limit:5},f.sender);
  assert.equal(first.requestTotal,1);
  assert.equal(first.historyIndexStatus,'migration-blocked');
  assert.equal(await f.cloud.cloudObserve({limit:5}).then(value=>value.requestTotal),1);
  const again=await f.cloud.cloudStatus({limit:5},f.sender);
  assert.equal(again.requestTotal,1);
  assert.equal(attempts,1);
  const kv=await original(['frameworkKV'],'readonly',tx=>tx.all('frameworkKV'));
  assert.equal(kv.filter(row=>row.tag==='cloud-history-meta-v1').length,0);
});
test('observer projection is fixed-namespace, paged and excludes all executable identities',async()=>{
  const f=await cloudTaskFixture();
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    await tx.put('frameworkKV',{...f.row,namespace:'foreign',requestId:'foreign-secret'},
      'cloud:request:foreign-secret');
  });
  const view=await f.cloud.cloudObserve({limit:5});
  assert.equal(view.schema,'opendesk.cloud-control.observer.v1');
  assert.equal(view.hostReady,null);assert.equal(view.approvedTasks,1);
  assert.equal(view.requestTotal,1);assert.equal(view.rows.length,1);
  assert.equal(view.rows[0].state,'waiting');
  assert.doesNotMatch(JSON.stringify(view),/foreign-secret|assignmentId|runId|providerId|credential|siteOrigins|params|target/);
  const finished={...f.row,requestId:'cloud:finished-for-filter',state:'finished',
    createdAt:Date.now()};
  await f.storage.transaction(['frameworkKV'],'readwrite',
    tx=>tx.put('frameworkKV',finished,'cloud:request:'+finished.requestId));
  const filtered=await f.cloud.cloudObserve({limit:5,state:'finished'});
  assert.equal(filtered.filter,'finished');
  assert.equal(filtered.requestTotal,2);
  assert.equal(filtered.matchingTotal,1);
  assert.equal(filtered.rows.length,1);
  assert.equal(filtered.rows[0].state,'finished');
  assert.equal(filtered.page.nextOffset,null);
  const empty=await f.cloud.cloudObserve({limit:5,state:'cancelled'});
  assert.equal(empty.requestTotal,2);assert.equal(empty.matchingTotal,0);
  assert.deepEqual(empty.rows,[]);
  await assert.rejects(f.cloud.cloudObserve({limit:51}),code('E_SCHEMA'));
  await assert.rejects(f.cloud.cloudObserve({state:'anything-else'}),code('E_SCHEMA'));
  await assert.rejects(f.cloud.cloudObserve({namespace:'foreign'}),code('E_SCHEMA'));
});
test('cloudResolve uses a durable direct request key and rejects non-cloud identifiers',async()=>{
  const f=await cloudTaskFixture();
  let historyReads=0;
  const native=f.storage.transaction.bind(f.storage);
  const cloudKVReads=[];
  f.storage.transaction=(names,mode,callback)=>native(names,mode,tx=>callback({
    ...tx,
    get:(store,key)=>{
      if(store==='frameworkKV')cloudKVReads.push({op:'get',key});
      return tx.get(store,key);
    },
    all:store=>{
      if(store==='frameworkKV'){historyReads++;cloudKVReads.push({op:'all'});}
      return tx.all(store);
    }
  }));
  await f.authority.resolveInstalledTask({taskId:f.resolved.taskId},f.sender);
  const authorizationReads=historyReads;historyReads=0;cloudKVReads.length=0;
  const direct=await f.cloud.cloudResolve({requestId:f.requestId},f.sender);
  assert.equal(historyReads,authorizationReads,'direct cloud lookup adds no history scan to native Task authorization');
  assert.equal(direct.cloudRequestId,f.requestId);
  // The pairing-scoped lookup may precede this fixture's legacy-key fallback.
  // The original request still must be read directly by its durable key.
  // Task installation validation has its own legacy full-store scan; it does
  // not belong to this cloud request lookup and must not be masked.
  assert.deepEqual(cloudKVReads.find(row=>row.key==='cloud:request:'+f.requestId),
    {op:'get',key:'cloud:request:'+f.requestId});
  await assert.rejects(f.cloud.cloudResolve({requestId:'foreign'},f.sender),code('E_SCHEMA'));
});
test('cloudResolve rejects a mismatched fixed source, version or program before RunHost admission',async()=>{
  for(const [field,value] of [
    ['contentHash','0'.repeat(64)],
    ['version','9.9.9'],
    ['scriptId','task:incorrect.program:1.0.0']
  ]){
    const f=await cloudTaskFixture(),priorEffects=f.calls.length;
    await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
      const key='cloud:request:'+f.requestId,row=await tx.get('frameworkKV',key);
      row.task[field]=value;await tx.put('frameworkKV',row,key);
    });
    await assert.rejects(f.cloud.cloudResolve({requestId:f.requestId},f.sender),code('E_PERMISSION'),field);
    assert.equal(f.calls.length,priorEffects,field+' must not create a target or Worker');
    assert.equal((await f.rows('runs')).filter(r=>r.cloudRequestId===f.requestId).length,0);
  }
});
test('cloud binds original run and slot before permit; no target or worker before durable permission',async t=>{
  const f=await cloudTaskFixture();let called=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    called++;assert.ok(url.endsWith('/admission'));assert.equal(f.calls.filter(c=>c.method==='create').length,0);
    const b=JSON.parse(options.body),runs=await f.rows('runs'),rows=await f.rows('frameworkKV');
    assert.equal(runs.find(r=>r.tag==='slot').currentRunId,b.runRef.runId);
    assert.equal(rows.find(r=>r.tag==='cloud-request-v1').runId,b.runRef.runId);
    return new Response(JSON.stringify({permitId:'permit',providerId:'provider',assignmentId:'assignment',runRef:b.runRef,leaseUntil:Date.now()+90000}));
  });
  const run=await f.authority.startControllerRun(f.request,f.sender);assert.equal(called,1);assert.ok(run.identity);assert.equal(f.calls.filter(c=>c.method==='create').length,1);
  const requestRows=await f.rows('frameworkKV');assert.equal(requestRows.find(r=>r.tag==='cloud-request-v1').permit.runRef.runId,run.runId);
  await f.authority.stopControllerRun({runId:run.runId,requestId:'stop',reason:'E_CANCELLED'},f.sender);await f.finish(run,'stopped');await f.authority.retireControllerTarget({runId:run.runId},f.sender);
});
test('cloud permit failure and admission rollback leave zero target effects',async t=>{
  const f=await cloudTaskFixture();t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({error:{code:'E_PERMIT'}}),{status:403}));
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code('E_PERMIT'));assert.equal(f.calls.filter(c=>c.method==='create').length,0);
  assert.equal((await f.rows('runs')).find(r=>r.tag==='slot').currentRunId,null);
  await assert.rejects(f.authority.startControllerRun({...f.request,paramsWire:encodeValue({no:true,zero:1})},f.sender),code('E_REQUEST_CONFLICT'));
});
test('cloud stop fences its current grant without rewriting prior or foreign assignments',async()=>{
  const f=await cloudTaskFixture();
  const prior={...f.row,requestId:'cloud:previous-approval',grantId:'retired-grant',
    state:'waiting',reason:null};
  const foreign={...f.row,requestId:'cloud:foreign-namespace',namespace:'tool:other-extension',
    state:'waiting',reason:null};
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    await tx.put('frameworkKV',prior,'cloud:request:'+prior.requestId);
    await tx.put('frameworkKV',foreign,'cloud:request:'+foreign.requestId);
  });
  const status=await f.cloud.cloudStop({},f.sender);
  assert.equal(status.enabled,false);
  const requestRows=(await f.rows('frameworkKV')).filter(row=>row.tag==='cloud-request-v1');
  const current=requestRows.find(row=>row.requestId===f.requestId);
  assert.equal(current.state,'cancelled');
  assert.equal(current.reason,'E_CLOUD_REVOKED');
  assert.deepEqual(requestRows.find(row=>row.requestId===prior.requestId),prior);
  assert.deepEqual(requestRows.find(row=>row.requestId===foreign.requestId),foreign);
  await f.cloud.cloudStop({},f.sender);
  const repeated=(await f.rows('frameworkKV')).filter(row=>row.tag==='cloud-request-v1');
  assert.deepEqual(repeated.find(row=>row.requestId===prior.requestId),prior);
  assert.deepEqual(repeated.find(row=>row.requestId===foreign.requestId),foreign);
});
test('legacy pending request migrates once; repeated 2s claims use durable direct KV key',async t=>{
  const f=await cloudTaskFixture();
  f.cloud.connection('authenticated');f.cloud.setReconciled(true);
  t.mock.method(globalThis,'fetch',async()=>{throw Error('Existing lease must not claim another job');});
  const original=await f.cloud.cloudNext({},f.sender);
  assert.deepEqual(original,{requestId:f.requestId});
  let config=(await f.rows('frameworkKV')).find(r=>r?.providerId==='provider'&&Array.isArray(r.tasks));
  assert.equal(config.pendingRequestId,f.requestId);
  const transaction=f.storage.transaction.bind(f.storage);
  f.storage.transaction=(names,mode,work)=>transaction(names,mode,tx=>work({
    ...tx,
    all:store=>{
      if(store==='frameworkKV')throw Error('2s Cloud claim must not scan full KV after migration');
      return tx.all(store);
    }
  }));
  assert.deepEqual(await f.cloud.cloudNext({},f.sender),original);
  assert.deepEqual(await f.cloud.cloudNext({},f.sender),original);
  // The source document may later close, but the durable pointer remains and
  // can be reconciled by a new service instance without redoing cloud effects.
  assert.equal(f.calls.filter(x=>x.method==='create').length,0);
});

test('original Run admission clears a waiting pointer in the same durable bind',async t=>{
  const f=await cloudTaskFixture();
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const c=await tx.get('frameworkKV','cloud:config');
    c.pendingRequestId=f.requestId;
    await tx.put('frameworkKV',c,'cloud:config');
  });
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.match(url,/\/v1\/admission$/);
    const b=JSON.parse(options.body);
    const c=(await f.rows('frameworkKV')).find(r=>r?.providerId==='provider'&&Array.isArray(r.tasks));
    assert.equal(c.pendingRequestId,null,'original slot+Run bind retires the waiting pointer before permit');
    return new Response(JSON.stringify({permitId:'permit',providerId:'provider',
      assignmentId:'assignment',runRef:b.runRef,leaseUntil:Date.now()+90000}));
  });
  const run=await f.authority.startControllerRun(f.request,f.sender);
  const c=(await f.rows('frameworkKV')).find(r=>r?.providerId==='provider'&&Array.isArray(r.tasks));
  assert.equal(c.pendingRequestId,null);
  await f.authority.stopControllerRun({runId:run.runId,requestId:'stop-pointer-test',reason:'E_CANCELLED'},f.sender);
  await f.finish(run,'stopped');
  await f.authority.retireControllerTarget({runId:run.runId},f.sender);
});
test('expired unstarted cloud assignment is retired once before a fresh provider claim',async t=>{
  const f=await cloudTaskFixture();let claims=0;
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const row=await tx.get('frameworkKV','cloud:request:'+f.requestId);
    row.assignment.leaseUntil=Date.now()-1000;
    await tx.put('frameworkKV',row,'cloud:request:'+f.requestId);
  });
  f.cloud.connection('authenticated');f.cloud.setReconciled(true);
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(url,/\/v1\/claim$/);claims++;
    return new Response(JSON.stringify({assignment:null}));
  });
  assert.equal(await f.cloud.cloudNext({},f.sender),null);
  assert.equal(claims,1,'expired waiting request must not block the next claim');
  const original=(await f.rows('frameworkKV')).find(r=>r.requestId===f.requestId);
  assert.equal(original.state,'cancelled');assert.equal(original.reason,'E_LEASE');
  assert.equal(original.runId,undefined);
  assert.equal(f.calls.filter(x=>x.method==='create').length,0);
  assert.equal(await f.cloud.cloudNext({},f.sender),null);
  assert.equal(claims,2,'the old assignment cannot be returned as a new execution');
  assert.equal((await f.rows('frameworkKV')).find(r=>r.requestId===f.requestId).reason,'E_LEASE');
});

test('stopping and reapproving a Cloud grant invalidates its old claim ID',async()=>{
  const f=await cloudTaskFixture();
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const config=await tx.get('frameworkKV','cloud:config');
    config.claimId='claim-from-old-grant';
    await tx.put('frameworkKV',config,'cloud:config');
  });
  await f.cloud.cloudStop({},f.sender);
  const stopped=(await f.rows('frameworkKV')).find(r=>r.grantId==='grant'&&r.providerId==='provider'&&Array.isArray(r.tasks));
  assert.equal(stopped.enabled,false);assert.equal(stopped.claimId,null);
  await f.cloud.cloudApprove({tasks:[{
    taskId:f.resolved.taskId,version:f.resolved.version,
    manifestHash:f.resolved.manifestHash,sourceHash:f.resolved.contentHash,
    installationId:f.resolved.installationId,generation:f.resolved.generation,
    siteOrigins:f.resolved.manifest.siteOrigins,resultAllowed:true
  }]},f.sender);
  const nextConfig=(await f.rows('frameworkKV')).find(r=>r?.providerId==='provider'&&Array.isArray(r.tasks));
  assert.equal(nextConfig.claimId,null);
  assert.notEqual(nextConfig.grantId,'grant');
  assert.equal(nextConfig.enabled,true);
  const oldRow=(await f.rows('frameworkKV')).find(r=>r.requestId===f.requestId);
  assert.equal(oldRow.state,'cancelled');
  assert.equal(oldRow.grantId,'grant');
});
test('cloud revocation, unknown recovery and install generation cannot restore execution',async t=>{
  const f=await cloudTaskFixture();t.mock.method(globalThis,'fetch',async(url,options)=>{const b=JSON.parse(options.body);return new Response(JSON.stringify({permitId:'permit',providerId:'provider',assignmentId:'assignment',runRef:b.runRef,leaseUntil:Date.now()+90000}));});
  const run=await f.authority.startControllerRun(f.request,f.sender);await f.cloud.cloudStop({},f.sender);
  const envelope=f.operation(run,'packaged','title');await assert.rejects(f.authority.controllerOperation({envelope},f.sender));
  assert.equal((await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').state,'cancellation-pending');
  await f.authority.recover();assert.equal((await f.rows('runs')).find(r=>r.runId===run.runId).state,'paused_unknown');
  await assert.rejects(f.cloud.cloudResolve({requestId:f.requestId},f.sender));
});
test('cloud transaction quota failure rolls back run, slot, binding and revision pin with zero native effects',async t=>{
  const f=await cloudTaskFixture(),beforeRuns=await f.rows('runs');let permitCalls=0;
  t.mock.method(globalThis,'fetch',async()=>{permitCalls++;throw Error('must not reach provider');});
  const original=f.storage.transaction.bind(f.storage);let failed=false;
  f.storage.transaction=(names,mode,body)=>original(names,mode,async tx=>{
    const answer=await body(tx);
    if(!failed&&mode==='readwrite'&&names.includes('runs')&&names.includes('scriptRevisions')){failed=true;throw Object.assign(Error('quota'),{name:'QuotaExceededError'});}
    return answer;
  });
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),{name:'QuotaExceededError'});
  assert.deepEqual(await f.rows('runs'),beforeRuns);assert.equal((await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').runId,undefined);
  assert.equal(f.calls.filter(c=>c.method==='create').length,0);assert.equal(permitCalls,0);
});
test('cloud stop before permit commit and changed installation generation prevent target creation',async t=>{
  const f=await cloudTaskFixture();let admissionCalls=0,suspendCalls=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const body=JSON.parse(options.body);
    // cloudStop() now sends /v1/suspend. The old catch-all mock recursively
    // called cloudStop again for that suspension request until Node OOM.
    // Model the two distinct Provider endpoints without changing real Host behavior.
    if(String(url).endsWith('/v1/suspend')){
      suspendCalls++;return new Response(JSON.stringify({suspended:true,grantId:body.grantId}));
    }
    assert.match(String(url),/\/v1\/admission$/);
    admissionCalls++;await f.cloud.cloudStop({},f.sender);
    return new Response(JSON.stringify({permitId:'old',providerId:'provider',
      assignmentId:'assignment',runRef:body.runRef,leaseUntil:Date.now()+90000}));
  });
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code('E_CLOUD_FENCED'));
  assert.equal(admissionCalls,1);
  assert.equal(suspendCalls,1,'Stop sends one bounded Provider suspension acknowledgement');
  assert.equal(f.calls.filter(c=>c.method==='create').length,0);
  const changed=await cloudTaskFixture();await changed.authority.setInstalledTaskEnabled({...changed.installClaim(changed.resolved),enabled:false},changed.sender);
  await assert.rejects(changed.authority.startControllerRun(changed.request,changed.sender));assert.equal(changed.calls.filter(c=>c.method==='create').length,0);
});

async function admittedCloud(t){
  const f=await cloudTaskFixture();
  const responder=async(url,options)=>{
    // The live Provider integration in this suite must not be intercepted by
    // an admission-only test double left active by a concurrent test.
    if(/^http:\/\/127\.0\.0\.1:\d+\//.test(String(url))&&
       !String(url).startsWith(f.config.url+'/'))
      return realLocalProviderTransport(url,options);
    const b=JSON.parse(options.body);
    if(String(url).endsWith('/admission'))return new Response(JSON.stringify({
      permitId:'permit',providerId:'provider',assignmentId:'assignment',
      runRef:b.runRef,leaseUntil:Date.now()+90000}));
    throw Error('Unexpected '+url);
  };
  t.mock.method(globalThis,'fetch',responder);const run=await f.authority.startControllerRun(f.request,f.sender);
  return {...f,run};
}
test('cloud rejects missing or non-finite durable permit before any target or worker effect',async t=>{
  for(const change of [p=>delete p.permitId,p=>p.permitId='',p=>p.leaseUntil='tomorrow',p=>p.leaseUntil=Infinity]){
    const f=await cloudTaskFixture(),before=f.calls.length;
    t.mock.method(globalThis,'fetch',async(_url,options)=>{
      const b=JSON.parse(options.body),p={permitId:'permit',providerId:'provider',assignmentId:'assignment',runRef:b.runRef,leaseUntil:Date.now()+90000};change(p);
      return new Response(JSON.stringify(p));
    });
    await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code('E_PERMIT'));
    assert.equal(f.calls.slice(before).filter(c=>['create','userScripts.execute'].includes(c.method)).length,0);
  }
});
test('cloud late permit from a retired connection epoch cannot dispatch',async t=>{
  const f=await cloudTaskFixture(),before=f.calls.length;let enter,release;
  const entered=new Promise(r=>enter=r),gate=new Promise(r=>release=r);
  t.mock.method(globalThis,'fetch',async(_url,options)=>{
    const b=JSON.parse(options.body);enter();await gate;
    return new Response(JSON.stringify({permitId:'permit',providerId:'provider',assignmentId:'assignment',runRef:b.runRef,leaseUntil:Date.now()+90000}));
  });
  const pending=f.authority.startControllerRun(f.request,f.sender);await entered;
  f.cloud.connection('offline');f.cloud.connection('authenticated');release();
  await assert.rejects(pending,code('E_CLOUD_FENCED'));
  assert.equal(f.calls.slice(before).filter(c=>['create','userScripts.execute'].includes(c.method)).length,0);
});
test('completed released receipt-confirmed cloud run ignores later lease expiry without hiding cancellation history',async t=>{
  const f=await admittedCloud(t);await f.finish(f.run);await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);
  t.mock.method(globalThis,'fetch',async(url,options)=>url.endsWith('/receipt')?new Response(JSON.stringify({receiptId:'ack',digest:await digest(JSON.parse(options.body))})):new Response(JSON.stringify(await remoteCloud(f))));
  await f.cloud.reconcile();
  const before=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1');
  t.mock.method(globalThis,'fetch',async()=>{const remote=await remoteCloud(f);remote.assignments[0].leaseUntil=Date.now()-1;return new Response(JSON.stringify(remote));});
  await f.cloud.reconcile();const after=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1');
  assert.equal(after.reason,before.reason);assert.deepEqual(after.receipt,before.receipt);assert.equal(after.state,'finished');
  assert.equal((await f.rows('runs')).find(r=>r.runId===f.run.runId).state,'completed');
});
const remoteCloud=async f=>({providerId:'provider',assignments:[{assignmentId:'assignment',runRef:(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').runRef,leaseUntil:Date.now()+90000,cancelled:false}]});
async function claimingCloud(){
  const f=await cloudTaskFixture();
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.delete('frameworkKV','cloud:request:'+f.requestId));
  f.cloud.connection('authenticated');f.cloud.setReconciled(true);return f;
}
test('late cloud claim after connection invalidation preserves claim for query and admits no request',async t=>{
  const f=await claimingCloud();let enter,release;const entered=new Promise(r=>enter=r),gate=new Promise(r=>release=r);
  t.mock.method(globalThis,'fetch',async(_url,options)=>{const b=JSON.parse(options.body);enter();await gate;return new Response(JSON.stringify({assignment:{...f.row.assignment,claimId:b.claimId}}));});
  const pending=f.cloud.cloudNext({},f.sender);await entered;f.cloud.invalidate();release();
  await assert.rejects(pending,code('E_CLOUD_FENCED'));
  assert.equal((await f.rows('frameworkKV')).filter(r=>r.tag==='cloud-request-v1').length,0);
  assert.ok((await f.cloud.read()).claimId);assert.equal(f.calls.filter(c=>c.method==='create').length,0);
});
test('same public assignment ID is isolated across provider pairings; wrong pairing and epoch rejected',async t=>{
  const f=await claimingCloud();let override={};
  t.mock.method(globalThis,'fetch',async(_url,options)=>{const b=JSON.parse(options.body),c=await f.cloud.read();return new Response(JSON.stringify({assignment:{...f.row.assignment,claimId:b.claimId,providerId:c.providerId,pairingId:c.pairingId,pairingGeneration:c.pairingGeneration,attemptEpoch:1,...override}}));});
  async function config(providerId,pairingId){await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{const c=await tx.get('frameworkKV','cloud:config');Object.assign(c,{providerId,pairingId,pairingGeneration:1,grantId:pairingId,claimId:null});await tx.put('frameworkKV',c,'cloud:config');});}
  await config('provider-a','pair-a');assert.equal((await f.cloud.cloudNext({},f.sender)).requestId,f.requestId);
  await config('provider-b','pair-b');assert.equal((await f.cloud.cloudNext({},f.sender)).requestId,f.requestId);
  const requests=(await f.rows('frameworkKV')).filter(r=>r.tag==='cloud-request-v1');assert.equal(requests.length,2);assert.notEqual(requests[0].storageKey,requests[1].storageKey);
  assert.equal((await f.cloud.cloudResolve({requestId:f.requestId},f.sender)).cloudRequestId,f.requestId);
  await config('provider-b','pair-c');override={pairingId:'pair-b'};await assert.rejects(f.cloud.cloudNext({},f.sender),code('E_ASSIGNMENT'));
  override={attemptEpoch:0};await assert.rejects(f.cloud.cloudNext({},f.sender),code('E_ASSIGNMENT'));
  assert.equal(f.calls.filter(c=>c.method==='create').length,0);
});
test('offline unpair blocks local execution and persists revocation until provider acknowledgement',async t=>{
  const f=await cloudTaskFixture();let online=false,revokeCalls=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{assert.ok(url.endsWith('/revoke'));revokeCalls++;if(!online)throw new TypeError('offline');const b=JSON.parse(options.body);return new Response(JSON.stringify({providerId:'provider',pairingId:'legacy-pair',pairingGeneration:1,revocationId:b.revocationId,revoked:true}));});
  const status=await f.cloud.cloudUnpair({},f.sender);assert.equal(status.enabled,false);assert.equal(status.provider,null);assert.equal(status.revocation.state,'pending');
  assert.equal((await f.cloud.read()).enabled,false);assert.ok((await f.cloud.read()).credential);
  assert.equal(await f.cloud.cloudNext({},f.sender),null);await assert.rejects(f.cloud.cloudResolve({requestId:f.requestId},f.sender));
  online=true;await f.cloud.retryRevocation();assert.equal(await f.cloud.read(),undefined);assert.equal((await f.cloud.cloudStatus({},f.sender)).revocation.state,'confirmed');
  assert.equal(revokeCalls,2);assert.equal(f.calls.filter(c=>c.method==='create').length,0);
});
test('repeated Cloud stop never advances an already durable original Run cancellation fence',async t=>{
  const f=await admittedCloud(t);
  await f.cloud.cloudStop({},f.sender);
  const snapshot=async()=>(await f.rows('runs')).find(row=>row.runId===f.run.runId);
  const once=await snapshot();
  assert.equal(once.state,'stopping');
  assert.ok(once.cancelSeq>0);
  const firstRequest=(await f.rows('frameworkKV')).find(row=>row.requestId===f.requestId);
  assert.equal(firstRequest.state,'cancellation-pending');
  await f.cloud.cloudStop({},f.sender);
  const repeated=await snapshot();
  for(const field of ['state','cancelSeq','ownerEpoch','runRevision','eventSeq','terminalReason'])
    assert.equal(repeated[field],once[field],field+' must not change on repeated Stop');
  assert.equal((await f.rows('frameworkKV')).find(row=>row.requestId===f.requestId).state,'cancellation-pending');
  await f.finish(f.run,'stopped');
  await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);
  const settled=await snapshot();
  assert.equal(settled.retirementState,'released');
});

test('expired local cloud permit is permanently fenced despite a live provider lease',async t=>{
  const f=await admittedCloud(t);let renewed=0;
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{const r=await tx.get('frameworkKV','cloud:request:'+f.requestId);r.permit.leaseUntil=Date.now()-1;await tx.put('frameworkKV',r,'cloud:request:'+f.requestId);});
  t.mock.method(globalThis,'fetch',async url=>{if(url.endsWith('/renew'))renewed++;return new Response(JSON.stringify(await remoteCloud(f)));});
  await f.cloud.reconcile();assert.equal(renewed,0);assert.equal((await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').reason,'E_LEASE');
  await assert.rejects(f.authority.controllerOperation({envelope:f.operation(f.run,'packaged','title')},f.sender));
});
test('confirmed Cloud Result stays finished after provider lease expiry and local stop',async t=>{
  const f=await admittedCloud(t);
  await f.finish(f.run);await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);
  const remote=await remoteCloud(f);
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(url.endsWith('/receipt'))return new Response(JSON.stringify({receiptId:'original-ack',digest:await digest(JSON.parse(options.body))}));
    if(url.endsWith('/reconcile'))return new Response(JSON.stringify(remote));
    throw Error('Unexpected provider method: '+url);
  });
  await f.cloud.reconcile();
  const before=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1');
  assert.equal(before.state,'finished');assert.equal(before.delivery.state,'confirmed');assert.ok(before.receipt);
  remote.assignments[0].cancelled=true;remote.assignments[0].leaseUntil=Date.now()-1000;
  await f.cloud.reconcile();await f.cloud.cloudStop({},f.sender);
  const after=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1');
  assert.equal(after.state,'finished');assert.equal(after.reason,before.reason);
  assert.deepEqual(after.receipt,before.receipt);
  assert.equal(after.runId,f.run.runId);
  assert.equal((await f.rows('runs')).find(r=>r.runId===f.run.runId).retirementState,'released');
});
test('late cloud renewal cannot restore a stopped grant or permit',async t=>{
  const f=await admittedCloud(t);let enter,release;const entered=new Promise(r=>{enter=r;}),gate=new Promise(r=>{release=r;});
  const old=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').permit.leaseUntil;
  t.mock.method(globalThis,'fetch',async url=>{if(url.endsWith('/renew')){enter();await gate;return new Response(JSON.stringify({leaseUntil:old+90000}));}return new Response(JSON.stringify(await remoteCloud(f)));});
  const pending=f.cloud.reconcile();await entered;await f.cloud.cloudStop({},f.sender);release();await pending;
  const r=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1');assert.equal(r.permit.leaseUntil,old);assert.equal(r.state,'cancellation-pending');
});
test('cloud result pending-write failure prevents upload; retry uploads original result without execution',async t=>{
  const f=await admittedCloud(t);await f.finish(f.run);await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);let uploads=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{if(url.endsWith('/receipt')){uploads++;return new Response(JSON.stringify({receiptId:'ack',digest:await digest(JSON.parse(options.body))}));}return new Response(JSON.stringify(await remoteCloud(f)));});
  const transaction=f.storage.transaction.bind(f.storage);f.storage.transaction=(names,mode,body)=>transaction(names,mode,async tx=>{const answer=await body(tx);if(mode==='readwrite'&&answer===true)throw Object.assign(Error('quota'),{name:'QuotaExceededError'});return answer;});
  await assert.rejects(f.cloud.reconcile(),{name:'QuotaExceededError'});assert.equal(uploads,0);f.storage.transaction=transaction;await f.cloud.reconcile();
  assert.equal(uploads,1);assert.equal(f.calls.filter(c=>c.method==='create').length,1);const r=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1');assert.equal(r.runId,f.run.runId);assert.equal(r.delivery.state,'confirmed');
});
test('revocation between durable delivery intent and network submission suppresses sensitive upload',async t=>{
  const f=await admittedCloud(t);await f.finish(f.run);await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);let uploads=0,enter,release;
  const entered=new Promise(r=>{enter=r;}),gate=new Promise(r=>{release=r;});
  t.mock.method(globalThis,'fetch',async url=>{if(url.endsWith('/receipt'))uploads++;return new Response(JSON.stringify(await remoteCloud(f)));});
  const transaction=f.storage.transaction.bind(f.storage);f.storage.transaction=(names,mode,body)=>transaction(names,mode,body).then(async answer=>{if(mode==='readwrite'&&answer===true){enter();await gate;}return answer;});
  const pending=f.cloud.reconcile();await entered;await f.cloud.cloudStop({},f.sender);release();await pending;
  assert.equal(uploads,0);assert.equal((await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').receipt,undefined);
});
test('cloud receipt transport loss leaves one durable result pending and retries without dispatch',async t=>{
  const f=await admittedCloud(t);await f.finish(f.run);await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);let uploads=0;const bodies=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{if(url.endsWith('/receipt')){bodies.push(JSON.parse(options.body));if(++uploads===1)throw TypeError('response lost');return new Response(JSON.stringify({receiptId:'original-ack',digest:await digest(JSON.parse(options.body))}));}return new Response(JSON.stringify(await remoteCloud(f)));});
  await assert.rejects(f.cloud.reconcile(),/response lost/);const pending=(await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1');assert.equal(pending.delivery.state,'pending');assert.equal(pending.receipt,undefined);
  await f.cloud.reconcile();assert.equal(uploads,2);assert.deepEqual(bodies[0],bodies[1]);assert.equal(f.calls.filter(c=>c.method==='create').length,1);
  assert.equal((await f.rows('results')).filter(r=>r.tag==='controller-result'&&r.runId===f.run.runId).length,1);assert.equal((await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').delivery.state,'confirmed');
});
test('website or task authorization withdrawn after delivery intent prevents result transmission',async t=>{
  for(const kind of ['website','task','output']){
    const f=await admittedCloud(t);await f.finish(f.run);await f.authority.retireControllerTarget({runId:f.run.runId},f.sender);let uploads=0,revoked=false;
    t.mock.method(globalThis,'fetch',async url=>{if(url.endsWith('/receipt'))uploads++;return new Response(JSON.stringify(await remoteCloud(f)));});
    const transaction=f.storage.transaction.bind(f.storage);
    f.storage.transaction=async(names,mode,body)=>{
      const answer=await transaction(names,mode,body);
      if(!revoked&&mode==='readwrite'&&names.includes('frameworkKV')){
        revoked=true;
        if(kind==='website')f.setAllowed(false);
        else if(kind==='task')await f.authority.setInstalledTaskEnabled({...f.installClaim(f.resolved),enabled:false},f.sender);
        else await transaction(['frameworkKV'],'readwrite',async tx=>{const r=await tx.get('frameworkKV','cloud:request:'+f.requestId);r.task.resultAllowed=false;await tx.put('frameworkKV',r,'cloud:request:'+f.requestId);});
      }
      return answer;
    };
    await f.cloud.reconcile().catch(error=>{assert.ok(['E_PERMISSION','E_TASK_REVOKED'].includes(error.code),error.code);});
    assert.equal(uploads,0);assert.equal((await f.rows('results')).filter(r=>r.runId===f.run.runId).length,1);
    assert.equal((await f.rows('frameworkKV')).find(r=>r.tag==='cloud-request-v1').receipt,undefined);
  }
});

// A live Provider + the actual Task Installer/Resolver, Cloud Service and RunHost
// must execute LOCAL pinned bytes. Chrome DOM/native APIs are test doubles here:
// NODE_INTEGRATION, not a native Chrome/CWS acceptance result.
for(const controlProtocol of [undefined,2])test(`remote fixed Task request runs locally installed JS via the original RunHost and confirms one Provider receipt (${controlProtocol===2?'v2':'legacy'})`,{timeout:25000},async t=>{
  const f=await installedTaskFixture(),source='async function main(){return await page.title();}',
    pkg=await createTaskPackage(f.manifest,source);
  const directory=await mkdtemp(join(tmpdir(),'od-cloud-installed-runhost-'));
  let provider,connection;
  try{
    provider=await openProvider({directory,port:0});
    const base='http://127.0.0.1:'+provider.port,
      admin=JSON.parse(await readFile(provider.credentialFile,'utf8'));
    const post=async(path,body,token)=>{
      const response=await fetch(base+path,{method:'POST',
        headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
        body:JSON.stringify(body)});
      const output=await response.json();
      if(!response.ok)throw Object.assign(new Error(output.error?.message||String(response.status)),output.error);
      return output;
    };
    const executorId=crypto.randomUUID(),
      paired=await post('/v1/pair',{executorId,pairingCode:admin.pairingCode}),
      pin={taskId:f.resolved.taskId,version:f.resolved.version,
        manifestHash:f.resolved.manifestHash,sourceHash:f.resolved.contentHash},
      grantId=crypto.randomUUID();
    assert.equal(pkg.manifestHash,pin.manifestHash);
    await post('/admin/register',{manifest:pkg.manifest,manifestHash:pkg.manifestHash},admin.adminToken);
    // The actual CloudConnection below must authenticate, advertise capability
    // pins and receive the Provider WebSocket notify. No manually promoted
    // online/reconciled state or scripted Provider push may bypass the network.
    const namespace='tool:'+f.api.runtime.id;
    await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',{
      url:base,providerId:provider.providerId,credential:paired.credential,
      executorId,pairingId:paired.pairingId,pairingGeneration:paired.pairingGeneration,
      namespace,enabled:true,tasks:[{...f.resolved,resultAllowed:false}],
      grantId,claimId:null,pendingRequestId:null
    },'cloud:config'));
    const cloud=f.authority.cloud;
    let reconciliations=0;
    // Retain the real service's claim/resolve/permit/receipt owner; only count
    // completed network-triggered reconciliation passes for this assertion.
    const networkService={...cloud,reconcile:async(...args)=>{
      await cloud.reconcile(...args);reconciliations++;
    }};
    connection=createCloudConnection({service:networkService,api:f.api,Socket:WebSocket,
      random:()=>0.5});
    const waitForReconciliation=async expected=>{
      for(let attempt=0;attempt<200;attempt++){
        if(reconciliations>=expected)return;
        await pause(25);
      }
      assert.fail('The real Provider WebSocket did not drive Cloud reconciliation');
    };
    await waitForReconciliation(1);
    const online=await cloud.cloudStatus({includeRequests:false},f.sender);
    assert.equal(online.online,true,'Provider authentication must be real');
    assert.equal(online.reconciled,true,'Initial Cloud reconciliation must complete');
    const beforeNotify=reconciliations;
    const target={mode:'owned',url:'https://a.example/page'},params={no:false,zero:0};
    await assert.rejects(post('/admin/seed',{requestKey:'bad-remote-source',...pin,
      targetExecutorId:executorId,params,target,sourceUtf8:'async function main(){throw Error("REMOTE")}'},
      admin.adminToken),error=>error?.code==='E_SCHEMA',
      'Provider must not ingest a remote executable payload');
    const seed=await post('/admin/seed',{requestKey:'fixed-local-task',...pin,
      targetExecutorId:executorId,params,target,...(controlProtocol===2?{controlProtocol}: {})},admin.adminToken);
    await waitForReconciliation(beforeNotify+1);
    // WebSocket notification cannot dispatch a privileged Worker by itself.
    // The Side Panel's trusted cloudNext/RunHost path remains the sole owner.
    const beforeHost=await post('/admin/state',{},admin.adminToken);
    assert.equal(beforeHost.jobs[seed.jobId].state,'queued',
      'A background notify must not claim or execute work without a trusted visible Host');
    assert.equal((await f.rows('runs')).filter(row=>row.cloudRequestId).length,0,
      'Background reconciliation must not create a Controller Run');
    // The Provider notification, not a test-forced reconcile(), must wake the
    // locally approved browser-side request before Side Panel dispatch.
    const waiting=await cloud.cloudNext({},f.sender);
    assert.match(waiting.requestId,/^cloud:/);
    const runnable=await cloud.cloudResolve(waiting,f.sender);
    assert.equal(Object.hasOwn(runnable,'sourceUtf8'),false,
      'Remote task delivery must contain only an installed program reference');
    assert.equal(runnable.scriptId,f.resolved.scriptId);
    assert.equal(runnable.contentHash,pin.sourceHash);
    assert.equal(runnable.expectedTaskInstallationId,f.resolved.installationId);
    assert.equal(runnable.expectedTaskGeneration,f.resolved.generation);
    assert.deepEqual(runnable.params,params);
    const saved=(await f.rows('scriptRevisions')).find(row=>row.scriptId===runnable.scriptId);
    assert.equal(saved.sourceUtf8,pkg.sourceUtf8);
    assert.equal(saved.contentHash,pin.sourceHash);
    const controller=Object.fromEntries(['startControllerRun','controllerOperation',
      'stopControllerRun','finishControllerRun','snapshotControllerRun','retireControllerTarget']
      .map(method=>[method,request=>f.authority[method](request,f.sender)]));
    const client={ready:Promise.resolve(f.registration),controller,storage:{},pagePort:{},
      exportBridge:{},entitlement:{},runCommands:{},subscribeRun:()=>()=>{}};
    let sourceExecuted=null,executions=0;
    const host=createRunHost({api:f.api,client,document:undefined,templateModuleFactory:null,
      controllerFactory:({context})=>{
        let complete,retire,finished=false;
        const result=new Promise(resolve=>{complete=resolve;}),
          retired=new Promise(resolve=>{retire=resolve;});
        const finish=value=>{
          if(finished)return;finished=true;complete(value);retire({acknowledged:true});
        };
        const stop=()=>finish({status:'stopped'});
        return {result,retired,stop,close:stop,execute(bytes,argumentsValue){
          executions++;sourceExecuted=bytes;
          Promise.resolve().then(()=>runInNewContext(bytes+'\nmain()',{
            page:context.page,params:argumentsValue
          })).then(value=>finish({status:'succeeded',value:controlEncode(value)}),
            error=>finish({status:'error',error:{code:error.code||'E_CONTROL_EXECUTION',message:error.message}}));
          return result;
        }};
      }});
    t.after(()=>host.dispose());
    const claimed=await host.start(runnable);
    const completion=await host.completion;
    assert.equal(executions,1);
    assert.equal(sourceExecuted,saved.sourceUtf8);
    assert.equal(claimed.sourceKind,'saved');
    assert.equal(completion.state,'completed');
    assert.equal(completion.retirement.state,'released');
    assert.equal(decodeValue(completion.result.outcome.valueWire),'Top');
    const persisted=(await f.rows('runs')).find(row=>row.runId===claimed.runId);
    assert.equal(persisted.cloudRequestId,waiting.requestId);
    const creation=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create'&&row.runId===claimed.runId);
    if(controlProtocol===2){
      const local=(await f.rows('frameworkKV')).find(row=>row.tag==='cloud-request-v1'&&row.runId===claimed.runId);
      assert.equal(local.assignment.controlProtocol,2);
      assert.equal(persisted.cloudStartTicketId,local.startTicket.ticketId);
      assert.equal(creation.controlFences.length,2,'tabs.create and initial navigate each consume their own Provider fence');
      assert.equal(new Set(creation.controlFences.map(row=>row.proof.fenceId)).size,2);
      assert.ok(creation.controlFences.every(row=>Number.isFinite(row.consumedAt)&&row.proof.ticketId===persisted.cloudStartTicketId));
    }else{
      assert.equal(persisted.cloudControlProtocol,undefined,'Legacy jobs do not upgrade when the Executor advertises v2');
      assert.equal(creation.controlFences,undefined);
    }

    assert.equal(persisted.retirementState,'released');
    assert.equal(persisted.revision.sourceHash,pin.sourceHash);
    await cloud.reconcile();
    const remote=await post('/admin/state',{},admin.adminToken),job=remote.jobs[seed.jobId];
    assert.equal(job.receipt?.result?.visibility,'status-only');
    assert.equal(job.runRef?.runId,claimed.runId);
    assert.equal(job.runRef?.resultId,claimed.resultId);
    assert.equal(job.runRef?.sourceHash,pin.sourceHash);
    assert.ok(job.receipt?.receiptId);
    assert.equal(await cloud.cloudNext({},f.sender),null,'Receipt reconciliation does not replay the completed Worker');
    assert.equal(executions,1);
  }finally{
    connection?.stop();
    await provider?.close();
    await rm(directory,{recursive:true,force:true});
  }
});

// R20.1 Host tests retain the real Cloud service and Authority. Only transport
// replies and Chrome callbacks are doubled; the network integration above also
// exercises the same wire against the actual Provider for legacy and v2 jobs.
function freshCloudTransport(t,f,{reply=async()=>{}}={}){
  const requests=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const path=url.split('/').at(-1),body=JSON.parse(options.body);requests.push({path,body});
    const a=f.row.assignment,binding=body.binding||{};let answer;
    if(path==='admission')answer={...binding,permitId:'permit',runRef:body.runRef,leaseUntil:a.leaseUntil,
      controlProtocol:2,controlGeneration:a.controlGeneration};
    else if(path==='start-ticket')answer={...binding,runRef:body.runRef,permitId:body.permitId,controlProtocol:2,
      controlGeneration:a.controlGeneration,startId:body.startId,challenge:body.challenge,ticketId:crypto.randomUUID(),
      issuedAt:f.clock.now(),expiresAt:f.clock.now()+5000};
    else if(path==='control-fence'){
      const {binding:ignored,...rest}=body;answer={...binding,...rest,controlProtocol:2,fenceId:crypto.randomUUID(),
        issuedAt:f.clock.now(),expiresAt:f.clock.now()+2000};
    }else if(path==='suspend')answer={suspended:true};
    else if(path==='cancel')answer={cancelled:true};
    else throw Error('Unexpected fresh-control route '+path);
    const override=await reply(path,answer,body);return override??new Response(JSON.stringify(answer));
  });
  return requests;
}
for(const [name,alter,expected]of[
  ['missing ticket',p=>{delete p.ticketId;},'E_CONTROL_FENCE'],
  ['wrong Run',p=>{p.runRef={...p.runRef,runId:crypto.randomUUID()};},'E_CONTROL_FENCE'],
  ['wrong generation',p=>{p.controlGeneration=crypto.randomUUID();},'E_CONTROL_PROTOCOL'],
  ['expired ticket',p=>{p.expiresAt=p.issuedAt-1;},'E_CONTROL_FENCE']
])test('R20.1 cloud '+name+' cannot create a target or reach Worker dispatch',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),before=f.calls.length;
  freshCloudTransport(t,f,{reply:(path,p)=>{if(path==='start-ticket')alter(p);}});
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code(expected));
  assert.deepEqual(f.calls.slice(before).filter(c=>['create','update','userScripts.execute'].includes(c.method)),[]);
});
for(const mode of ['Stop','installation generation','late reply'])test('R20.1 cloud '+mode+' during start reply prevents target and Worker dispatch',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),before=f.calls.length;
  freshCloudTransport(t,f,{reply:async(path,p)=>{
    if(path!=='start-ticket')return;
    if(mode==='Stop')await f.cloud.cloudStop({},f.sender);
    else if(mode==='installation generation')await f.authority.setInstalledTaskEnabled({...f.installClaim(f.resolved),enabled:false},f.sender);
    else {const later=f.clock.now()+5000;f.clock.now=()=>later;p.issuedAt=later;p.expiresAt=later+5000;}
  }});
  let failure;
  try{await f.authority.startControllerRun(f.request,f.sender);}catch(error){failure=error;}
  assert.deepEqual(f.calls.slice(before).filter(c=>['create','update','userScripts.execute'].includes(c.method)),[],
    'A start reply invalidated before consumption must leave zero target/Worker dispatches');
  assert.equal(failure?.code,mode==='Stop'||mode==='installation generation'?'E_CLOUD_FENCED':'E_CONTROL_FENCE');
});
test('R20.1 repeated cloud start reuses the Run without a second target or start ticket',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),requests=freshCloudTransport(t,f),before=f.calls.length;
  const run=await f.authority.startControllerRun(f.request,f.sender);
  const again=await f.authority.startControllerRun(f.request,f.sender);
  assert.equal(again.runId,run.runId);assert.equal(again.duplicate,true);
  assert.equal(f.calls.slice(before).filter(c=>c.method==='create').length,1);
  assert.equal(requests.filter(r=>r.path==='start-ticket').length,1);
});
test('R20.1 read-only cloud operation does not request or consume a fence',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),requests=freshCloudTransport(t,f);
  const run=await f.authority.startControllerRun(f.request,f.sender),count=requests.length;
  const envelope=f.operation(run,'packaged','title');
  const result=await f.authority.controllerOperation({envelope},f.sender);
  assert.deepEqual(result.value,controlEncode('Top'));assert.equal(requests.length,count);
  const op=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId);
  assert.equal(op.controlFences,undefined);
});
async function freshCloudLocator(t,{cancelAfterScroll=false,denyFirst=false,revokeBeforeFirst=false}={}){
  const f=await cloudTaskFixture({controlProtocol:2});let commits=0,prepares=0;
  const requests=freshCloudTransport(t,f,{reply:async(path,p,body)=>{
    if(path==='control-fence'&&body.requestId==='fresh-scroll-fill'&&revokeBeforeFirst)f.setAllowed(false);
    if(path==='control-fence'&&body.requestId==='fresh-scroll-fill'&&
      (cancelAfterScroll&&body.effectId.endsWith(':effect:2')||denyFirst)){
      return new Response(JSON.stringify({error:{code:'E_LEASE',message:'Provider Cancel committed'}}),{status:409});
    }
  }});
  const run=await f.authority.startControllerRun(f.request,f.sender),send=f.api.tabs.sendMessage;
  f.api.tabs.sendMessage=(id,message,options,callback)=>{
    const e=message.envelope,method=e?.operation.method;
    if(message.action!=='execute'||!['locatorPrepare','locatorCommit'].includes(method))return send(id,message,options,callback);
    let value;
    if(method==='locatorPrepare')value={ready:true,token:'fresh-prepare-'+(++prepares),...(prepares===1?{scrollOnly:true}:{})};
    else value=++commits===1?{committed:true,scrolled:true}:{committed:true};
    queueMicrotask(()=>callback({requestId:e.requestId,runId:run.runId,ownerEpoch:run.identity.ownerEpoch,value:controlEncode(value)}));
  };
  const envelope={requestId:'fresh-scroll-fill',identity:run.identity,revision:run.revision,target:run.target,
    operation:{kind:'packaged',method:'locatorAction',args:controlEncode([{kind:'css',value:'#name'},{action:'fill',value:'R20.1',timeout:1000}])}};
  return {...f,run,requests,envelope,commits:()=>commits};
}
// Advance time only after the authority has validated and durably consumed a
// fence, simulating an IDB commit delayed beyond its dispatch deadline.
function expireConsumedFence(f,match){
  const original=f.storage.transaction.bind(f.storage);let expired=false;
  f.storage.transaction=(names,mode,body)=>original(names,mode,async tx=>{
    const put=tx.put;let proof;
    tx.put=async(name,value,key)=>{
      await put(name,value,key);
      if(!expired&&name==='commandJournal'&&match(value))proof=value.controlFences?.at(-1)?.proof;
    };
    const result=await body(tx);
    if(proof){expired=true;const at=proof.expiresAt+1;f.clock.now=()=>at;}
    return result;
  });
}
function disconnectDuringConsumption(f,ready){
  const original=f.storage.transaction.bind(f.storage);let changed=false;
  f.storage.transaction=(names,mode,body)=>original(names,mode,async tx=>{
    const get=tx.get;
    tx.get=async(name,key)=>{
      const value=await get(name,key);
      if(!changed&&mode==='readwrite'&&name==='runs'&&value?.cloudStartTicketId&&ready()){
        changed=true;f.cloud.connection('offline');
      }
      return value;
    };
    return body(tx);
  });
}
test('R20.1 disconnect during owned fence consumption cannot adopt the newer connection epoch',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),requests=freshCloudTransport(t,f),before=f.calls.length;
  disconnectDuringConsumption(f,()=>requests.some(row=>row.path==='control-fence'));
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code('E_CONTROL_FENCE'));
  assert.deepEqual(f.calls.slice(before).filter(c=>['create','update','userScripts.execute'].includes(c.method)),[]);
});
test('R20.1 disconnect during Locator fence consumption cannot submit a commit',async t=>{
  const f=await freshCloudLocator(t);
  disconnectDuringConsumption(f,()=>f.requests.some(row=>row.path==='control-fence'&&row.body.requestId===f.envelope.requestId));
  await assert.rejects(f.authority.controllerOperation({envelope:f.envelope},f.sender),code('E_CONTROL_FENCE'));
  assert.equal(f.commits(),0);
  const op=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===f.envelope.requestId);
  assert.equal(op.effectState,'not-dispatched');assert.equal(op.controlFences,undefined);
});
for(const phase of ['create','navigate'])test('R20.1 expired committed fence blocks owned '+phase+' without refreshing proof',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),requests=freshCloudTransport(t,f),before=f.calls.length;
  expireConsumedFence(f,row=>row.tag==='controller-target-create'&&row.controlFences?.length===(phase==='create'?1:2));
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code('E_CONTROL_FENCE'));
  const calls=f.calls.slice(before);
  assert.equal(calls.filter(c=>c.method==='create').length,phase==='create'?0:1);
  assert.equal(calls.filter(c=>c.method==='update').length,0);
  assert.equal(requests.filter(r=>r.path==='control-fence').length,phase==='create'?1:2);
  const intent=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
  assert.equal(intent.controlFences.length,phase==='create'?1:2,'consumed evidence is retained');
  if(phase==='create'){
    assert.equal(intent.state,'not-dispatched');assert.equal(intent.submissionCount,0);
    assert.ok(!(await f.rows('runs')).find(row=>row.tag==='slot')?.currentRunId,'known no-create releases original slot');
  }
});
test('R20.1 expired committed first Locator fence blocks native commit and records definite absence',async t=>{
  const f=await freshCloudLocator(t);
  expireConsumedFence(f,row=>row.envelope?.requestId===f.envelope.requestId&&row.controlFences?.length===1);
  await assert.rejects(f.authority.controllerOperation({envelope:f.envelope},f.sender),code('E_CONTROL_FENCE'));
  assert.equal(f.commits(),0);
  const op=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===f.envelope.requestId);
  assert.equal(op.state,'failed');assert.equal(op.effectState,'not-dispatched');assert.equal(op.controlFences.length,1);
});
test('R20.1 scroll and fill in one logical operation consume different fences in the original journal',async t=>{
  const f=await freshCloudLocator(t);await f.authority.controllerOperation({envelope:f.envelope},f.sender);
  assert.equal(f.commits(),2);
  const op=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===f.envelope.requestId),facts=op.controlFences;
  assert.equal(facts.length,2);assert.equal(new Set(facts.map(r=>r.proof.fenceId)).size,2);
  assert.equal(new Set(facts.map(r=>r.proof.effectId)).size,2);
  assert.ok(facts.every(r=>r.proof.requestId===f.envelope.requestId&&r.proof.requestDigest===op.requestDigest&&Number.isFinite(r.consumedAt)));
});
test('R20.1 Provider Cancel between scroll and fill denies the second effect without consuming its fence',async t=>{
  const f=await freshCloudLocator(t,{cancelAfterScroll:true});
  await assert.rejects(f.authority.controllerOperation({envelope:f.envelope},f.sender),code('E_LEASE'));
  assert.equal(f.commits(),1);
  const op=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===f.envelope.requestId);
  assert.equal(op.controlFences.length,1);
  assert.equal(op.state,'effect_unknown');assert.notEqual(op.effectState,'not-dispatched');
  assert.ok(op.nativeReceipts.some(row=>row.stage==='locator.scrollCommitted'));
  assert.equal((await f.rows('runs')).find(row=>row.runId===f.run.runId).state,'paused_unknown');
  const beforeRequests=f.requests.length;
  await assert.rejects(f.authority.controllerOperation({envelope:f.envelope},f.sender),code('E_EFFECT_UNKNOWN'));
  assert.equal(f.commits(),1);assert.equal(f.requests.length,beforeRequests);
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.envelope?.requestId===f.envelope.requestId),op);
  const fences=f.requests.filter(r=>r.path==='control-fence'&&r.body.requestId===f.envelope.requestId);
  assert.equal(fences.length,2);assert.notEqual(fences[0].body.effectId,fences[1].body.effectId);
});
for(const [name,alter,expected]of[
  ['missing fence',p=>{delete p.fenceId;},'E_CONTROL_FENCE'],
  ['wrong Run fence',p=>{p.runRef={...p.runRef,runId:crypto.randomUUID()};},'E_CONTROL_FENCE'],
  ['wrong generation fence',p=>{p.controlGeneration=crypto.randomUUID();},'E_CONTROL_PROTOCOL'],
  ['expired fence',p=>{p.expiresAt=p.issuedAt;},'E_CONTROL_FENCE']
])test('R20.1 cloud '+name+' prevents tabs.create after a valid start ticket',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),before=f.calls.length;
  freshCloudTransport(t,f,{reply:(path,p)=>{if(path==='control-fence')alter(p);}});
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code(expected));
  assert.deepEqual(f.calls.slice(before).filter(c=>['create','update','userScripts.execute'].includes(c.method)),[]);
  const intent=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
  assert.equal(intent.state,'prepared');assert.equal(intent.submissionCount,0);
  assert.equal(intent.controlFences,undefined);assert.equal(intent.dispatchAt,undefined);
});
for(const mode of ['Stop','installation generation','late reply'])test('R20.1 cloud '+mode+' during create-fence reply prevents tabs.create',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),before=f.calls.length;
  freshCloudTransport(t,f,{reply:async(path,p)=>{
    if(path!=='control-fence')return;
    if(mode==='Stop')await f.cloud.cloudStop({},f.sender);
    else if(mode==='installation generation')await f.authority.setInstalledTaskEnabled({...f.installClaim(f.resolved),enabled:false},f.sender);
    else {const later=f.clock.now()+2000;f.clock.now=()=>later;p.issuedAt=later;p.expiresAt=later+2000;}
  }});
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code('E_CONTROL_FENCE'));
  assert.deepEqual(f.calls.slice(before).filter(c=>['create','update','userScripts.execute'].includes(c.method)),[]);
});
for(const mode of ['remote denial','local permission recheck'])test('R20.1 first Locator fence '+mode+' records no dispatch instead of pausing unknown',async t=>{
  const f=await freshCloudLocator(t,{denyFirst:mode==='remote denial',revokeBeforeFirst:mode==='local permission recheck'}),before=f.calls.length;
  await assert.rejects(f.authority.controllerOperation({envelope:f.envelope},f.sender),code(mode==='remote denial'?'E_LEASE':'E_PERMISSION'));
  assert.equal(f.commits(),0,'Locator prepare and commitIntent cannot count as a native write');
  assert.deepEqual(f.calls.slice(before).filter(row=>['create','update','userScripts.execute'].includes(row.method)),[]);
  const op=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===f.envelope.requestId);
  assert.equal(op.state,'failed');assert.equal(op.effectState,'not-dispatched');
  assert.equal(op.failure.code,mode==='remote denial'?'E_LEASE':'E_PERMISSION');
  assert.equal(op.controlFences,undefined);assert.ok(op.nativeReceipts.some(row=>row.stage==='locator.commitIntent'));
  assert.equal(op.nativeReceipts.some(row=>row.stage==='locator.scrollCommitted'),false);
  assert.notEqual((await f.rows('runs')).find(row=>row.runId===f.run.runId).state,'paused_unknown');
});
test('R20.1 owned target consumes each fresh fence durably before create and initial navigation',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2});let dispatches=0;
  freshCloudTransport(t,f,{reply:async(path)=>{
    if(path!=='control-fence')return;
    const intent=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
    if(dispatches===0){assert.equal(intent.state,'prepared');assert.equal(intent.submissionCount,0);assert.equal(intent.controlFences,undefined);}
    else {assert.equal(intent.submissionCount,1);assert.equal(intent.controlFences.length,1);assert.equal(intent.navigationSubmissionCount,undefined);}
  }});
  for(const method of ['create','update']){
    const native=f.api.tabs[method];
    f.api.tabs[method]=async(...args)=>{
      const intent=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
      dispatches++;assert.equal(intent.controlFences.length,dispatches);
      assert.equal(intent.submissionCount,1);
      if(method==='create')assert.equal(intent.state,'dispatched');
      else {assert.equal(intent.navigationState,'dispatched');assert.equal(intent.navigationSubmissionCount,1);}
      assert.ok(intent.controlFences.every(row=>Number.isFinite(row.consumedAt)));
      return native(...args);
    };
  }
  await f.authority.startControllerRun(f.request,f.sender);assert.equal(dispatches,2);
});
test('R20.1 Provider denial before owned creation releases the original slot with zero target submissions',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),before=f.calls.length;
  freshCloudTransport(t,f,{reply:path=>path==='control-fence'?new Response(JSON.stringify({error:{code:'E_LEASE'}}),{status:409}):undefined});
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),code('E_LEASE'));
  assert.deepEqual(f.calls.slice(before).filter(row=>['create','update','userScripts.execute'].includes(row.method)),[]);
  const intent=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create');
  assert.equal(intent.state,'prepared');assert.equal(intent.submissionCount,0);
  assert.equal(intent.dispatchAt,undefined);assert.equal(intent.controlFences,undefined);assert.equal(intent.tabId,null);
  const run=(await f.rows('runs')).find(row=>row.runId===intent.runId),slot=(await f.rows('runs')).find(row=>row.tag==='slot');
  assert.equal(run.state,'failed');assert.equal(run.workerRetired,true);assert.equal(run.retirementState,'released');
  assert.equal(slot.currentRunId,null);assert.equal(slot.state,'available');assert.equal(slot.releaseCount,1);
  const retirements=(await f.rows('commandJournal')).filter(row=>row.tag==='controller-retirement'&&row.runId===run.runId);
  assert.equal(retirements.length,1);assert.equal(retirements[0].absence,'not-created-before-dispatch');
  const beforeRetire=f.calls.length;
  assert.deepEqual(await f.authority.retireControllerTarget({runId:run.runId},f.sender),{state:'released',releaseCount:1});
  assert.deepEqual((await f.rows('runs')).find(row=>row.tag==='slot'),slot);
  assert.deepEqual((await f.rows('commandJournal')).filter(row=>row.tag==='controller-retirement'&&row.runId===run.runId),retirements);
  assert.deepEqual(f.calls.slice(beforeRetire),[]);
});
test('R20.1 dispatched owned creation with a lost tab receipt keeps the original slot pending',async t=>{
  const f=await cloudTaskFixture({controlProtocol:2}),create=f.api.tabs.create,before=f.calls.length;
  freshCloudTransport(t,f);
  f.api.tabs.create=async options=>{await create(options);throw Error('R20.1 creation callback lost');};
  let runId;
  await assert.rejects(f.authority.startControllerRun(f.request,f.sender),error=>{
    assert.equal(error.message,'R20.1 creation callback lost');runId=error.runId;assert.ok(runId);return true;
  });
  const intent=(await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create'&&row.runId===runId);
  assert.equal(intent.state,'dispatched');assert.equal(intent.submissionCount,1);assert.equal(intent.tabId,null);
  assert.equal(intent.controlFences.length,1,'The create fence was consumed before the callback was lost');
  assert.equal(f.calls.slice(before).filter(row=>row.method==='create').length,1);
  assert.equal(f.calls.slice(before).filter(row=>['update','remove'].includes(row.method)).length,0);
  const run=(await f.rows('runs')).find(row=>row.runId===runId),slot=(await f.rows('runs')).find(row=>row.tag==='slot');
  assert.equal(run.workerRetired,true);assert.notEqual(run.retirementState,'released');
  assert.equal(slot.currentRunId,runId);assert.equal(slot.releaseCount,0);
  const beforeRetire=f.calls.length;
  for(let i=0;i<2;i++)assert.deepEqual(await f.authority.retireControllerTarget({runId},f.sender),
    {state:'pending',releaseCount:0,reason:'creation-unknown'});
  assert.deepEqual((await f.rows('runs')).find(row=>row.tag==='slot'),slot);
  assert.deepEqual((await f.rows('commandJournal')).find(row=>row.tag==='controller-target-create'&&row.runId===runId),intent);
  assert.equal((await f.rows('commandJournal')).some(row=>row.tag==='controller-retirement'&&row.runId===runId),false);
  assert.deepEqual(f.calls.slice(beforeRetire),[],'Retirement cannot close or replay an unacknowledged target');
});


test('installed Task AppStorage is explicit, isolated from drafts and other Tasks, and retained across versions',async()=>{
  const f=await installedTaskFixture({permissions:['page.automation','storage.persistent']});
  const close=async run=>{await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);};
  const call=(run,method,args={})=>f.authority.controllerOperation({envelope:f.operation(run,'service',method,[args])},f.sender);
  const read=async run=>(await call(run,'APPSTORAGE_GETITEM',{key:'journal'})).value;
  const draft=await f.start(await f.commit(undefined,1));
  await call(draft,'APPSTORAGE_SETITEM',{key:'journal',value:'legacy-draft'});await close(draft);
  let run=await f.startTask();
  assert.deepEqual(await read(run),controlEncode(null));
  const envelope=f.operation(run,'service','APPSTORAGE_SETITEM',[{key:'journal',value:'task-a'}]);
  const write=await f.authority.controllerOperation({envelope},f.sender);
  assert.deepEqual(await f.authority.controllerOperation({envelope},f.sender),write);
  assert.deepEqual(await read(run),controlEncode('task-a'));
  for(const [method,args]of[
    ['CHROME_LOCAL_GET',{key:'journal'}],['CHROME_LOCAL_SET',{values:{journal:'bad'}}],
    ['APPLOCAL_GETITEM',{key:'journal'}],['AXIOS_GET',{url:'https://a.example/private'}]
  ])await assert.rejects(call(run,method,args),code('E_CAPABILITY'));
  for(const [method,args]of[['cookies',[]],['setCookie',[{name:'sid',value:'blocked'}]],
    ['deleteCookie',['sid']],['uploadFromUrl',['https://a.example/file']]])
    await assert.rejects(f.authority.controllerOperation({envelope:f.operation(run,'browser',method,args)},f.sender),code('E_CAPABILITY'));
  await close(run);
  const b=await f.installPackage({...f.manifest,taskId:'authorization.other'});
  run=await f.startTask(b);assert.deepEqual(await read(run),controlEncode(null));
  await call(run,'APPSTORAGE_SETITEM',{key:'journal',value:'task-b'});
  await call(run,'APPSTORAGE_REMOVEITEM',{key:'journal'});assert.deepEqual(await read(run),controlEncode(null));
  await call(run,'APPSTORAGE_SETITEM',{key:'journal',value:'task-b'});
  await call(run,'APPSTORAGE_CLEAR');assert.deepEqual(await read(run),controlEncode(null));await close(run);
  const upgraded=await f.installPackage({...f.manifest,version:'1.1.0'},f.resolved);
  run=await f.startTask(upgraded);assert.deepEqual(await read(run),controlEncode('task-a'));await close(run);
  const nextDraft=await f.start(await f.commit(undefined,2));
  assert.deepEqual(await read(nextDraft),controlEncode('legacy-draft'));await close(nextDraft);
  assert.equal((await f.rows('frameworkKV')).filter(row=>row.key==='journal').length,2);
});

test('Task AppStorage rejects every operation and durable replay after Stop, task disable or site revocation',async()=>{
  for(const fence of ['stop','disable','site']){
    const f=await installedTaskFixture({permissions:['page.automation','storage.persistent']}),run=await f.startTask();
    const envelope=f.operation(run,'service','APPSTORAGE_SETITEM',[{key:'journal',value:'committed'}]);
    await f.authority.controllerOperation({envelope},f.sender);
    if(fence==='stop')await f.authority.stopControllerRun({runId:run.runId,requestId:crypto.randomUUID()},f.sender);
    else if(fence==='disable')await f.authority.setInstalledTaskEnabled({...f.installClaim(f.resolved),enabled:false},f.sender);
    else f.setAllowed(false);
    await assert.rejects(f.authority.controllerOperation({envelope},f.sender));
    for(const [method,args]of[
      ['APPSTORAGE_GETITEM',{key:'journal'}],['APPSTORAGE_SETITEM',{key:'journal',value:'denied'}],
      ['APPSTORAGE_REMOVEITEM',{key:'journal'}],['APPSTORAGE_CLEAR',{}]
    ])await assert.rejects(f.authority.controllerOperation({envelope:f.operation(run,'service',method,[args])},f.sender));
    const rows=(await f.rows('frameworkKV')).filter(row=>row.key==='journal');
    assert.equal(rows.length,1);assert.equal(decodeValue(rows[0].valueWire),'committed');
  }
});


test('installed Task admission retains reviewed deadlines while drafts admit at most 24 hours',async()=>{
  const f=await installedTaskFixture(),time=Date.now();f.clock.now=()=>time;
  const reject=async(row,deadlineMs)=>{
    const writes=f.storage.writes.length,calls=f.calls.length,runs=await f.rows('runs');
    await assert.rejects(f.startTask(row,{deadlineAt:time+deadlineMs}),code('E_TIMEOUT'));
    assert.equal(f.storage.writes.length,writes,'oversized deadline must fail before run, pin, schedule or slot writes');
    assert.equal(f.calls.length,calls,'oversized deadline cannot dispatch native effects');
    assert.deepEqual(await f.rows('runs'),runs);
  };
  const close=async run=>{await f.finish(run);await f.authority.retireControllerTarget({runId:run.runId},f.sender);};
  await reject(f.resolved,30001);await reject(f.resolved,120000);
  let run=await f.startTask(f.resolved,{deadlineAt:time+30000});await close(run);
  const short=await f.installPackage({...f.manifest,version:'1.1.0',deadlineMs:1000},f.resolved);
  await reject(short,1001);await reject(short,120000);
  run=await f.startTask(short,{deadlineAt:time+1000});await close(run);
  const long=await f.installPackage({...f.manifest,version:'1.2.0',deadlineMs:120000},short);
  run=await f.startTask(long,{deadlineAt:time+120000});await close(run);
  const draft=deadlineMs=>({requestId:crypto.randomUUID(),source:{kind:'draft',sourceUtf8:'return true;'},
    paramsWire:encodeValue({}),target:{mode:'borrowed',tabId:2,frameId:0,documentId:'doc-top'},deadlineAt:time+deadlineMs});
  for(const deadlineMs of [120000,300000,600000,1200000,1800000,3600000,7200000,21600000,43200000,86400000]){
    run=await f.authority.startControllerRun(draft(deadlineMs),f.sender);
    assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).deadlineAt,time+deadlineMs);
    await close(run);
  }
  for(const deadlineMs of [0,86400001,2147483648]){
    const writes=f.storage.writes.length,calls=f.calls.length,runs=await f.rows('runs');
    await assert.rejects(f.authority.startControllerRun(draft(deadlineMs),f.sender),code('E_TIMEOUT'));
    assert.equal(f.storage.writes.length,writes);
    assert.equal(f.calls.length,calls);
    assert.deepEqual(await f.rows('runs'),runs);
  }
});

test('installed Controller foreground uses original Authority, exact target, durable receipts and replay fence',async()=>{
  const f=await installedTaskFixture(),native=[];
  const get=f.api.tabs.get;
  f.api.tabs.get=(id,cb)=>{const result=get(id);if(cb)result.then(tab=>cb({...tab,windowId:8,
    active:native.some(row=>row[0]==='tab'&&row[1]===id)}));return result;};
  f.api.tabs.update=(id,options,cb)=>{native.push(['tab',id,options]);cb({id,windowId:8,active:true});};
  f.api.windows={update:(id,options,cb)=>{native.push(['window',id,options]);cb({id,focused:false});},
    get:(id,cb)=>cb({id,focused:true})};
  const run=await f.startTask(),envelope=f.operation(run,'browser','bringToFront');
  const reply=await f.authority.controllerOperation({envelope},f.sender);
  assert.equal(controlDecode(reply.value),undefined);
  assert.deepEqual(native,[['tab',run.target.tabId,{active:true}],['window',8,{focused:true}]]);
  assert.deepEqual(await f.authority.controllerOperation({envelope},f.sender),reply);
  assert.equal(native.length,2,'duplicate operation returns its durable receipt without refocusing');
  const op=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId);
  assert.equal(op.state,'durable');assert.equal(op.submissionCount,1);
  assert.ok(op.nativeReceipts.some(row=>row.stage==='tabs.update'));
  assert.ok(op.nativeReceipts.some(row=>row.stage==='windows.update'));
  f.setAllowed(false);
  await assert.rejects(f.authority.controllerOperation({envelope:f.operation(run,'browser','bringToFront')},f.sender),code('E_PERMISSION'));
  assert.equal(native.length,2);
});

test('unconfirmed foreground remains fenced in Authority and Stop releases the original run once',async()=>{
  const f=await installedTaskFixture(),native=[];
  const get=f.api.tabs.get;
  f.api.tabs.get=(id,cb)=>{const result=get(id);if(cb)result.then(tab=>cb({...tab,windowId:8,active:true}));return result;};
  f.api.tabs.update=(id,options,cb)=>{native.push(['tab',id,options]);cb({id,windowId:8,active:true});};
  let time=Date.now();f.clock.now=()=>time;
  f.api.windows={update:(id,options,cb)=>{native.push(['window',id,options]);cb({id,focused:false});},
    get:(id,cb)=>{time+=1001;cb({id,focused:false});}};
  const run=await f.startTask(),envelope=f.operation(run,'browser','bringToFront');
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_WINDOW_FOCUS_UNCONFIRMED'));
  const operation=(await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId);
  assert.equal(operation.state,'effect_unknown');assert.equal(operation.submissionCount,1);
  assert.equal(operation.failure.code,'E_WINDOW_FOCUS_UNCONFIRMED');
  assert.equal((await f.rows('runs')).find(row=>row.runId===run.runId).state,'paused_unknown');
  assert.equal((await f.rows('results')).filter(row=>row.runId===run.runId).length,0,
    'reserved result identity is not a persisted result');
  await assert.rejects(f.authority.controllerOperation({envelope},f.sender),code('E_EFFECT_UNKNOWN'));
  assert.equal(native.length,2,'unknown foreground operation is never dispatched twice');
  await f.authority.stopControllerRun({runId:run.runId,requestId:crypto.randomUUID()},f.sender);
  await f.finish(run,'stopped');
  assert.equal((await f.authority.retireControllerTarget({runId:run.runId},f.sender)).releaseCount,1);
  assert.equal((await f.authority.retireControllerTarget({runId:run.runId},f.sender)).releaseCount,1);
  const stopped=(await f.rows('runs')).find(row=>row.runId===run.runId);
  assert.equal(stopped.state,'stopped');assert.equal(stopped.workerRetired,true);
  assert.equal(stopped.retirementState,'released');
  assert.equal((await f.rows('results')).filter(row=>row.runId===run.runId).length,1);
  assert.equal((await f.rows('commandJournal')).find(row=>row.envelope?.requestId===envelope.requestId).state,'effect_unknown');
});
