import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeAgentService} from '../../src/native-agent/service-worker.js';
import {LOCAL_AGENT_NATIVE_VERSION} from '../../src/native-agent/local-agent-service.js';
import {LOCAL_AGENT_PROTOCOL} from '../../src/native-agent/local-agent-command.js';
import {AGENT_LEDGER_KEY,AGENT_ENABLED_KEY,AGENT_LAST_CONNECTED_AT_KEY} from '../../src/native-agent/protocol.js';

const drain=()=>new Promise(resolve=>setTimeout(resolve,0));
async function waitForObserved(predicate){
  const deadline=Date.now()+1000;
  while(!predicate()&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,5));
  assert.ok(predicate(),'expected asynchronous bridge outcome within one second');
}
function mock({enabled=true,granted=true,lastConnectedAt=null}={}){
  const stored={[AGENT_ENABLED_KEY]:enabled,[AGENT_LAST_CONNECTED_AT_KEY]:lastConnectedAt}, requests=[],responses=[],projectMessages=[];
  let native;
  const event=()=>{const listeners=new Set();return {
    addListener:l=>listeners.add(l),removeListener:l=>listeners.delete(l),fire:(...args)=>{for(const l of listeners)l(...args);}
  };};
  const api={
    runtime:{id:'abcdefghijklmnopabcdefghijklmnop',getManifest:()=>({version:'0.1.0'}),
      getURL:page=>'chrome-extension://abcdefghijklmnopabcdefghijklmnop/'+page,
      connectNative:()=>{native={onMessage:event(),onDisconnect:event(),
        postMessage:msg=>responses.push(msg),disconnect(){this.onDisconnect.fire();}};return native;}},
    permissions:{contains:async()=>granted,onRemoved:event(),onAdded:event()},
    storage:{local:{get:async key=>({[key]:structuredClone(stored[key])}),
      set:async values=>Object.assign(stored,structuredClone(values))}}
  };
  const port={registrationId:'registration-1',postMessage:msg=>(msg.type==='native-agent.request'?requests:projectMessages).push(msg)};
  const hostPorts=new Map([['doc-1',port]]);
  const service=createNativeAgentService({api,hostPorts});
  return {api,stored,requests,responses,projectMessages,port,hostPorts,service,native:()=>native};
}
const message=(requestId,method,params={})=>({v:1,kind:'request',requestId,method,params});
const settingsSender=f=>({id:f.api.runtime.id,
  url:f.api.runtime.getURL('native-agent/settings.html'),documentId:'settings-document'});
test('Native settings section links retain the same trusted document and permission boundary',async t=>{
 const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
 for(const hash of ['#chatgpt-files','#chatgpt-files-controls','#chatgpt-images']){
   const sender={...settingsSender(f),url:settingsSender(f).url+hash,frameId:0};
   assert.equal((await f.service.handleSettings({type:'status'},sender)).enabled,false);
   await f.service.handleSettings({type:'enable'},sender);
   assert.equal(f.stored[AGENT_ENABLED_KEY],true);
   await f.service.handleSettings({type:'disable'},sender);
   assert.equal(f.stored[AGENT_ENABLED_KEY],false);
 }
 const trusted={...settingsSender(f),url:settingsSender(f).url+'#chatgpt-files-controls',frameId:0};
 for(const sender of [
   {...trusted,id:'foreign-extension'},
   {...trusted,documentId:''},
   {...trusted,documentId:undefined},
   {...trusted,frameId:1},
   {...trusted,incognito:true},
   {...trusted,tab:{incognito:true}},
   {...trusted,documentLifecycle:'prerender'},
   {...trusted,url:settingsSender(f).url+'?admin=true#chatgpt-files-controls'},
   {...trusted,url:settingsSender(f).url+'/other#chatgpt-files-controls'},
   {...trusted,url:'https://example.com/native-agent/settings.html#chatgpt-files-controls'},
   {...trusted,url:'chrome-extension://foreign/native-agent/settings.html#chatgpt-files-controls'}
 ])for(const type of ['status','enable','disable'])
   await assert.rejects(()=>f.service.handleSettings({type},sender),{code:'E_OWNER'});
 const denied=mock({enabled:false,granted:false});t.after(()=>denied.service.dispose());await denied.service.ready;
 await assert.rejects(()=>denied.service.handleSettings({type:'enable'},
   {...settingsSender(denied),url:settingsSender(denied).url+'#chatgpt-files-controls'}),{code:'E_PERMISSION_REQUIRED'});
 assert.equal(denied.stored[AGENT_ENABLED_KEY],false);
 assert.equal(denied.native(),undefined);
 assert.equal(f.requests.length,0,'settings sections never submit user tasks');
});
test('managed service negotiation uses the original port and retires requests on permission removal',async t=>{
  const protocol='opendesk.managed-services.v1';
  for(const version of [undefined,0,1,2]){
    const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
    f.native().onMessage.fire({v:1,kind:'hello',...(version===undefined?{}:{managedServicesVersion:version})});
    const welcome=f.responses.find(row=>row.kind==='welcome');
    assert.equal(Object.hasOwn(welcome,'managedServicesVersion'),version===1);
    assert.equal(f.service.managedServices.state().supported,version===1);
    assert.equal(f.requests.length,0);
    await assert.rejects(f.service.handleSettings({type:'services.request'},settingsSender(f)),{code:'E_CAPABILITY'});
    if(version!==1)continue;
    const descriptor={serviceId:'usage',serviceInstanceId:'instance_1',providerEpoch:'epoch_1',
      productName:'Usage',origin:'http://usage-abc.localhost:43210',capabilities:['usage:manual-binding']};
    f.native().onMessage.fire({v:1,kind:'services.state',protocol,services:[descriptor]});
    assert.equal(f.service.managedServices.state().services.length,1);
    const pending=f.service.managedServices.request({serviceId:'usage',providerEpoch:'epoch_1',
      owner:{extensionId:f.api.runtime.id,toolId:'cookie-editor',packageHash:'b'.repeat(64),installEpoch:'install_1'},
      action:'connect',payload:{connectionId:'conn_1',label:'Mac',operationId:'op_1'}});
    await drain();
    assert.equal(f.responses.filter(row=>row.kind==='services.request').length,1);
    f.api.permissions.onRemoved.fire({permissions:['nativeMessaging']});
    await assert.rejects(pending,{code:'E_SERVICE_DISCONNECTED',outcome:'OUTCOME_UNKNOWN'});
    assert.equal(f.service.managedServices.state().connected,false);
    assert.deepEqual(f.service.managedServices.state().services,[]);
  }
});
test('Local Agent requires the revocable Native protocol on the original port',async t=>{
  for(const localAgentVersion of [undefined,1,2,3,LOCAL_AGENT_NATIVE_VERSION,LOCAL_AGENT_NATIVE_VERSION+1,String(LOCAL_AGENT_NATIVE_VERSION)]){
    const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
    f.native().onMessage.fire({v:1,kind:'hello',localAgentVersion});
    const welcome=f.responses.find(row=>row.kind==='welcome');
    assert.equal(welcome.localAgentVersion,localAgentVersion===LOCAL_AGENT_NATIVE_VERSION?LOCAL_AGENT_NATIVE_VERSION:undefined);
    assert.equal(f.responses.length,1);
    assert.deepEqual(f.requests,[]);
  }
});
test('removal before Native hello preserves v7 negotiation and orders revoke before regrant',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  const calls=[];
  f.api.permissions.contains=async rule=>{calls.push(rule);return true;};
  f.api.permissions.onRemoved.fire({origins:['*://*.chatgpt.com/*']});
  f.api.permissions.onAdded.fire({origins:['https://chatgpt.com/*']});
  f.native().onMessage.fire({v:1,kind:'hello',localAgentVersion:LOCAL_AGENT_NATIVE_VERSION,localAgentRegrantVersion:1,workflowAiVersion:1});
  await drain();
  assert.deepEqual(f.responses.map(frame=>frame.kind),['welcome','local-agent.revoke','local-agent.regrant']);
  assert.deepEqual(f.responses[1],{v:1,kind:'local-agent.revoke',protocol:LOCAL_AGENT_PROTOCOL});
  assert.equal(f.responses[0].localAgentVersion,LOCAL_AGENT_NATIVE_VERSION);
  assert.equal(f.responses[0].workflowAiVersion,1);
  assert.deepEqual(calls,[{origins:['https://chatgpt.com/*']}]);
});
test('trusted Side Panel shows and changes the same Native connection without redirecting',async t=>{
 const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
 const sender={id:f.api.runtime.id,
   url:f.api.runtime.getURL('sidepanel.html?hostInstanceId=panel-one'),
   documentId:'actual-panel-document',frameId:0};
 const initial=await f.service.handleSettings({type:'status'},sender);
 assert.equal(initial.enabled,false);
 assert.equal(initial.nativeConnected,false);
 assert.equal(initial.lastConnectedAt,null,'never infer a successful past connection from a saved switch');
 assert.equal(f.native(),undefined);
 await f.service.handleSettings({type:'enable'},sender);
 assert.ok(f.native(),'Native permission was already granted by the trusted caller');
 const notYet=await f.service.handleSettings({type:'status'},sender);
 assert.equal(notYet.enabled,true);
 assert.equal(notYet.nativeConnected,false,'enabled is not connected');
 assert.equal(notYet.lastConnectedAt,null);
 f.native().onMessage.fire({v:1,kind:'hello'});
 await drain();
 const online=await f.service.handleSettings({type:'status'},sender);
 assert.equal(online.nativeConnected,true);
 assert.ok(Number.isSafeInteger(online.lastConnectedAt)&&online.lastConnectedAt>0);
 assert.equal(f.stored[AGENT_LAST_CONNECTED_AT_KEY],online.lastConnectedAt);
 await f.service.handleSettings({type:'disable'},sender);
 const offline=await f.service.handleSettings({type:'status'},sender);
 assert.equal(offline.enabled,false);
 assert.equal(offline.nativeConnected,false);
 assert.equal(offline.lastConnectedAt,online.lastConnectedAt,
   'history survives disconnect but must not be mistaken for current availability');
 assert.equal(f.requests.length,0,'status and switch never dispatch user tasks');
});

test('saved successful handshake history survives restart but is never live connectivity',async t=>{
 const previous=Date.UTC(2026,9,25,12,0);
 const f=mock({enabled:false,lastConnectedAt:previous});t.after(()=>f.service.dispose());
 await f.service.ready;
 const snapshot=await f.service.handleSettings({type:'status'},settingsSender(f));
 assert.equal(snapshot.lastConnectedAt,previous);
 assert.equal(snapshot.enabled,false);
 assert.equal(snapshot.nativeConnected,false);
 assert.equal(f.native(),undefined,'historical success must never connect when disabled');
});

test('real Side Panel sender without documentId uses the existing unique native context proof',async t=>{
 const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
 const sender={id:f.api.runtime.id,
   url:f.api.runtime.getURL('sidepanel.html?hostInstanceId=real-panel'),
   origin:'chrome-extension://'+f.api.runtime.id};
 const context={contextType:'SIDE_PANEL',documentUrl:sender.url,
   documentId:'native-panel-document',frameId:0,incognito:false};
 const queries=[];
 f.api.runtime.getContexts=async filter=>{queries.push(filter);return [context];};
 assert.equal((await f.service.handleSettings({type:'status'},sender)).enabled,false);
 await f.service.handleSettings({type:'enable'},sender);
 assert.equal((await f.service.handleSettings({type:'status'},sender)).enabled,true);
 await f.service.handleSettings({type:'disable'},sender);
 assert.equal(f.stored[AGENT_ENABLED_KEY],false);
 assert.ok(queries.every(filter=>JSON.stringify(filter)===JSON.stringify({
   contextTypes:['SIDE_PANEL'],documentUrls:[sender.url]})));
 assert.equal(sender.documentId,undefined,'do not mutate Chrome sender metadata');
 assert.equal(f.requests.length,0,'settings cannot submit tasks');
 for(const contexts of [[],[context,context],
   [{...context,contextType:'TAB'}],[{...context,documentUrl:sender.url+'x'}],
   [{...context,frameId:1}],[{...context,incognito:true}],
   [{...context,documentId:''}]]){
   f.api.runtime.getContexts=async()=>contexts;
   for(const type of ['status','enable','disable'])
     await assert.rejects(()=>f.service.handleSettings({type},sender),{code:'E_OWNER'});
 }
 f.api.runtime.getContexts=undefined;
 await assert.rejects(()=>f.service.handleSettings({type:'enable'},sender),{code:'E_OWNER'});
 assert.equal(f.stored[AGENT_ENABLED_KEY],false);
});

test('Native Side Panel route fails closed for forged URLs, frames and permissions',async t=>{
 const f=mock({enabled:false,granted:false});t.after(()=>f.service.dispose());await f.service.ready;
 const trusted={id:f.api.runtime.id,url:f.api.runtime.getURL('sidepanel.html'),
   documentId:'panel-doc',frameId:0};
 for(const sender of [
   {...trusted,id:'foreign-extension'},
   {...trusted,documentId:''},
   {...trusted,frameId:1},
   {...trusted,incognito:true},
   {...trusted,tab:{id:1,incognito:true}},
   {...trusted,documentLifecycle:'prerender'},
   {...trusted,url:f.api.runtime.getURL('sidepanel.html#forged')},
   {...trusted,url:f.api.runtime.getURL('sidepanel.html?admin=true')},
   {...trusted,url:f.api.runtime.getURL('sidepanel.html?hostInstanceId=runner&scheduledRunner=1')},
   {...trusted,url:'https://example.com/sidepanel.html'}
 ]){
   for(const type of ['status','enable','disable'])
     await assert.rejects(()=>f.service.handleSettings({type},sender),{code:'E_OWNER'});
 }
 for(const type of ['status','enable','disable'])
   await assert.rejects(()=>f.service.handleSettings({type},
     {...trusted,url:f.api.runtime.getURL('native-agent/workspace.html')}),{code:'E_CAPABILITY'});
 await assert.rejects(()=>f.service.handleSettings({type:'enable'},trusted),
   {code:'E_PERMISSION_REQUIRED'});
 assert.equal(f.stored[AGENT_ENABLED_KEY],false);
 assert.equal(f.native(),undefined);
});
for(const boundary of ['disable','permission-removed'])test(`pending Side Panel context proof cannot override newer ${boundary}`,async t=>{
 const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
 const sender={id:f.api.runtime.id,url:f.api.runtime.getURL('sidepanel.html?hostInstanceId=waiting-panel')};
 const pending=deferred();
 f.api.runtime.getContexts=()=>pending.promise;
 const attempt=f.service.handleSettings({type:'enable'},sender);
 if(boundary==='disable')await f.service.handleSettings({type:'disable'},settingsSender(f));
 else {f.api.permissions.onRemoved.fire({permissions:['nativeMessaging']});await drain();}
 pending.resolve([{contextType:'SIDE_PANEL',documentUrl:sender.url,documentId:'panel-document',frameId:0,incognito:false}]);
 await assert.rejects(()=>attempt,{code:'E_PERMISSION'});
 assert.equal(f.stored[AGENT_ENABLED_KEY],false);
 assert.equal(f.native(),undefined,'stale authorization proof must not reconnect');
});
test('R16 welcome echoes AI version only after the Native Host advertises version 1',async t=>{
  for(const advertised of [undefined,0,1,2,'1',true,null])await t.test(String(advertised),async t=>{
    const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
    const hello={v:1,kind:'hello'};
    if(advertised!==undefined)hello.workflowAiVersion=advertised;
    f.native().onMessage.fire(hello);await drain();
    const welcomes=f.responses.filter(row=>row.kind==='welcome');
    assert.equal(welcomes.length,1,'legacy Native handshakes remain available');
    const [welcome]=welcomes;
    assert.equal(Object.hasOwn(welcome,'workflowAiVersion'),advertised===1);
    assert.deepEqual(welcome,{v:1,kind:'welcome',extensionId:f.api.runtime.id,
      extensionVersion:'0.1.0',localDevVersion:1,localDevMultiVersion:0,localFilesVersion:1,
      ...(advertised===1?{workflowAiVersion:1}:{})});
    assert.equal(f.requests.length,0,'negotiation cannot dispatch a browser operation');
    assert.equal(f.responses.some(row=>row.kind==='ai.request'),false);
  });
});

test('R17 access capability is echoed only to a Go Host that advertises version 1',async t=>{
  for(const advertised of [undefined,0,1,2])await t.test(String(advertised),async t=>{
    const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
    const hello={v:1,kind:'hello',localDevMultiVersion:1,localFilesVersion:1};
    if(advertised!==undefined)hello.localDevAccessVersion=advertised;
    f.native().onMessage.fire(hello);await drain();
    const welcome=f.responses.find(row=>row.kind==='welcome');
    assert.ok(welcome,'the existing Native handshake remains available');
    assert.equal(Object.hasOwn(welcome,'localDevAccessVersion'),advertised===1,
      'old strict Go welcome schemas must never receive the new field');
    if(advertised===1)assert.equal(welcome.localDevAccessVersion,1);
    assert.equal(f.requests.length,0,'capability discovery cannot run a page operation');
  });
});
test('read-only request recovery validates original digest and returns no unrelated fields or Host dispatch',async t=>{
 const f=mock();t.after(()=>f.service.dispose());await f.service.ready;f.native().onMessage.fire({v:1,kind:'hello'});
 const params={registrationId:'registration-1',admissionRequestId:'original',admissionMethod:'run.start',requestDigest:'a'.repeat(64)};
 f.stored[AGENT_LEDGER_KEY]={original:{registrationId:params.registrationId,method:params.admissionMethod,digest:params.requestDigest,state:'ACKNOWLEDGED',runId:'run-one',reply:{result:{runId:'run-one',sourceKind:'draft',revision:{sourceHash:'h'},target:{documentId:'doc'},secret:'not an admission field'}}}};
 let writes=0;f.api.storage.local.set=async()=>{writes++;throw Error('read must not mutate ledger');};f.hostPorts.clear();
 f.native().onMessage.fire(message('read-original','request.get',params));await drain();await drain();
 const result=f.responses.find(x=>x.requestId==='read-original').result;assert.equal(result.admission.runId,'run-one');assert.equal(result.hostAvailable,false);assert.equal(result.admission.secret,undefined);assert.equal(f.requests.length,0);assert.equal(writes,0);
 f.native().onMessage.fire(message('wrong','request.get',{...params,requestDigest:'b'.repeat(64)}));await drain();await drain();assert.equal(f.responses.at(-1).error.code,'E_PERMISSION');
 f.native().onMessage.fire(message('inherited','request.get',{...params,admissionRequestId:'constructor'}));await drain();await drain();assert.equal(f.responses.at(-1).result.state,'NOT_FOUND');
});
test('Options status rechecks an enabled Host installed after extension startup without a new permission prompt',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  const previous=f.native();
  assert.ok(previous);
  previous.onDisconnect.fire(); // e.g. local app absent at first attempt
  const state=await f.service.handleSettings({type:'status'},settingsSender(f));
  assert.equal(state.enabled,true);
  assert.equal(state.connecting,true);
  assert.equal(state.nativeConnected,false);
  const fresh=f.native();
  assert.notEqual(fresh,previous);
  fresh.onMessage.fire({v:1,kind:'hello'});
  const ready=await f.service.handleSettings({type:'status'},settingsSender(f));
  assert.equal(ready.nativeConnected,true);
  assert.equal(ready.connecting,false);
  assert.equal(f.responses.filter(row=>row.kind==='welcome').length,1);
  assert.equal(f.requests.length,0,'discovery cannot start a web automation');
});
test('Options status does not silently grant Native or connect while disabled',async t=>{
  const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
  const state=await f.service.handleSettings({type:'status'},settingsSender(f));
  assert.equal(state.enabled,false);assert.equal(state.nativeConnected,false);
  assert.equal(state.connecting,false);assert.equal(f.native(),undefined);
});
test('an absent Host settles to offline instead of a fresh connecting snapshot on every status read',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  f.native().onDisconnect.fire();
  const connect=f.api.runtime.connectNative;
  let attempts=0;
  f.api.runtime.connectNative=()=>{
    attempts++;
    const port=connect();
    queueMicrotask(()=>port.onDisconnect.fire());
    return port;
  };
  for(let i=0;i<3;i++){
    const state=await f.service.handleSettings({type:'status'},settingsSender(f));
    assert.equal(state.enabled,true);
    assert.equal(state.nativeConnected,false);
    assert.equal(state.connecting,false,'confirmed absence must reach the offline UI');
    assert.equal(state.lastConnectedAt,null);
  }
  assert.equal(attempts,3,'each explicit read may discover a newly installed Host');
  assert.equal(f.requests.length,0,'connection discovery never submits tasks');
});
test('approved permission with stale Chrome API binding reports reload without interrupting hosts',async t=>{
  const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
  f.api.runtime.connectNative=undefined;
  await f.service.handleSettings({type:'enable'},settingsSender(f));
  const status=await f.service.handleSettings({type:'status'},settingsSender(f));
  assert.equal(status.enabled,true);assert.equal(status.requiresReload,true);
  assert.equal(status.nativeConnected,false);assert.equal(f.hostPorts.size,1);
  assert.equal(f.stored[AGENT_ENABLED_KEY],true);
});
const deferred=()=>{
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  return {promise,resolve};
};

for(const boundary of ['permission-removed','dispose']) {
  test(`startup permission check cannot reconnect after ${boundary}`,async t=>{
    const f=mock();t.after(()=>f.service.dispose());
    const entered=deferred(),grant=deferred();
    f.api.permissions.contains=()=>{entered.resolve();return grant.promise;};
    await entered.promise;
    if(boundary==='permission-removed')f.api.permissions.onRemoved.fire({permissions:['nativeMessaging']});
    else f.service.dispose();
    grant.resolve(true);await f.service.ready;await drain();
    assert.equal((await f.service.handleSettings({type:'status'},settingsSender(f))).enabled,false);
    assert.equal(f.native(),undefined);
    if(boundary==='permission-removed')assert.equal(f.stored[AGENT_ENABLED_KEY],false);
  });
}

for(const boundary of ['disable','permission-removed','disconnect-reconnect','disable-enable','dispose']) {
  test(`reserved mutation never dispatches across ${boundary}`,async t=>{
    const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
    f.native().onMessage.fire({v:1,kind:'hello'});
    const entered=deferred(),release=deferred(),originalSet=f.api.storage.local.set;
    let held=false;
    f.api.storage.local.set=async values=>{
      await originalSet(values);
      if(!held&&values[AGENT_LEDGER_KEY]?.['held-save']?.state==='OUTCOME_UNKNOWN') {
        held=true;entered.resolve();await release.promise;
      }
    };
    const payload={registrationId:'registration-1',scriptId:'held',expectedRevision:0,
      sourceUtf8:'async function main(){return 1}'};
    f.native().onMessage.fire(message('held-save','script.save',payload));
    await entered.promise;
    if(boundary==='disable'||boundary==='disable-enable')
      await f.service.handleSettings({type:'disable'},settingsSender(f));
    else if(boundary==='permission-removed')
      f.api.permissions.onRemoved.fire({permissions:['nativeMessaging']});
    else if(boundary==='dispose')f.service.dispose();
    else f.native().onDisconnect.fire();
    if(boundary==='disconnect-reconnect'||boundary==='disable-enable') {
      await f.service.handleSettings({type:'enable'},settingsSender(f));
      f.native().onMessage.fire({v:1,kind:'hello'});
    }
    release.resolve();
    for(let i=0;i<80&&f.stored[AGENT_LEDGER_KEY]['held-save'].state==='OUTCOME_UNKNOWN';i++)
      await new Promise(resolve=>setTimeout(resolve,5));
    assert.equal(f.requests.length,0,'no Host operation may begin after its admission authority changed');
    const entry=f.stored[AGENT_LEDGER_KEY]['held-save'];
    assert.equal(entry.state,'FAILED_CONFIRMED');
    assert.equal(entry.reply.error.outcome,'NOT_DISPATCHED');
  });
}

test('Native permission is rechecked immediately before dispatch',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  f.native().onMessage.fire({v:1,kind:'hello'});
  f.api.permissions.contains=async()=>false;
  f.native().onMessage.fire(message('removed-before-event','script.save',{
    registrationId:'registration-1',scriptId:'s',expectedRevision:0,sourceUtf8:'async function main(){}'}));
  for(let i=0;i<80&&!f.responses.some(r=>r.requestId==='removed-before-event');i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.requests.length,0);
  assert.equal(f.responses.findLast(r=>r.requestId==='removed-before-event')?.error?.code,'E_PERMISSION');
  assert.equal(f.stored[AGENT_LEDGER_KEY]['removed-before-event'].state,'FAILED_CONFIRMED');
});

test('a late disconnect from an old Native port cannot cancel a new connection request',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  const old=f.native();old.onMessage.fire({v:1,kind:'hello'});old.onDisconnect.fire();
  await f.service.handleSettings({type:'enable'},settingsSender(f));
  f.native().onMessage.fire({v:1,kind:'hello'});
  f.native().onMessage.fire(message('new-save','script.save',{
    registrationId:'registration-1',scriptId:'s',expectedRevision:0,sourceUtf8:'async function main(){}'}));
  for(let i=0;i<80&&!f.requests.length;i++)await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.requests.length,1);
  old.onDisconnect.fire();
  f.service.acceptHostResponse(f.port,{type:'native-agent.response',registrationId:'registration-1',
    requestId:f.requests.at(-1).request.dispatchId,result:{revision:1,contentHash:'a'.repeat(64)}});
  for(let i=0;i<80&&!f.responses.some(r=>r.requestId==='new-save');i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.responses.findLast(r=>r.requestId==='new-save')?.result?.revision,1);
  assert.equal(f.stored[AGENT_LEDGER_KEY]['new-save'].state,'ACKNOWLEDGED');
});

for(const boundary of ['disable','permission-removed']) {
  test(`a pending enable permission check cannot overwrite ${boundary}`,async t=>{
    const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
    const entered=deferred(),grant=deferred();
    f.api.permissions.contains=()=>{entered.resolve();return grant.promise;};
    const enabling=f.service.handleSettings({type:'enable'},settingsSender(f));
    await entered.promise;
    if(boundary==='disable')await f.service.handleSettings({type:'disable'},settingsSender(f));
    else f.api.permissions.onRemoved.fire({permissions:['nativeMessaging']});
    const rejected=assert.rejects(enabling,{code:'E_PERMISSION'});
    grant.resolve(true);await rejected;await drain();
    assert.equal((await f.service.handleSettings({type:'status'},settingsSender(f))).enabled,false);
    assert.equal(f.stored[AGENT_ENABLED_KEY],false);
    assert.equal(f.native(),undefined,'the withdrawn enable must not open a Native connection');
  });
}

test('a pending enable storage write cannot persist over a newer disable',async t=>{
  const f=mock({enabled:false});t.after(()=>f.service.dispose());await f.service.ready;
  const entered=deferred(),release=deferred(),originalSet=f.api.storage.local.set;
  f.api.storage.local.set=async values=>{
    if(values[AGENT_ENABLED_KEY]===true){entered.resolve();await release.promise;}
    return originalSet(values);
  };
  const enabling=f.service.handleSettings({type:'enable'},settingsSender(f));
  await entered.promise;
  const rejected=assert.rejects(enabling,{code:'E_PERMISSION'});
  const disabling=f.service.handleSettings({type:'disable'},settingsSender(f));
  await drain();release.resolve();
  await rejected;assert.equal((await disabling).enabled,false);
  assert.equal(f.stored[AGENT_ENABLED_KEY],false);
  assert.equal(f.native(),undefined);
});

test('an old Host ACK cannot match a new connection read with the same external requestId',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  f.stored[AGENT_LEDGER_KEY]={
    owner1:{method:'run.start',runId:'run-1',registrationId:'registration-1',state:'ACKNOWLEDGED'},
    owner2:{method:'run.start',runId:'run-2',registrationId:'registration-1',state:'ACKNOWLEDGED'}
  };
  const old=f.native();old.onMessage.fire({v:1,kind:'hello'});
  old.onMessage.fire(message('reused-read','run.get',{registrationId:'registration-1',runId:'run-1'}));
  for(let i=0;i<80&&f.requests.length<1;i++)await new Promise(resolve=>setTimeout(resolve,5));
  const first=f.requests[0];assert.ok(first);old.onDisconnect.fire();
  await f.service.handleSettings({type:'enable'},settingsSender(f));
  f.native().onMessage.fire({v:1,kind:'hello'});
  f.native().onMessage.fire(message('reused-read','run.get',{registrationId:'registration-1',runId:'run-2'}));
  for(let i=0;i<80&&f.requests.length<2;i++)await new Promise(resolve=>setTimeout(resolve,5));
  const second=f.requests[1];assert.ok(second);
  f.service.acceptHostResponse(f.port,{type:'native-agent.response',registrationId:'registration-1',
    requestId:first.request.dispatchId,result:{runId:'run-1'}});
  f.service.acceptHostResponse(f.port,{type:'native-agent.response',registrationId:'registration-1',
    requestId:second.request.dispatchId,result:{runId:'run-2'}});
  for(let i=0;i<80&&!f.responses.some(r=>r.requestId==='reused-read');i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.notEqual(first.request.dispatchId,second.request.dispatchId);
  assert.equal(f.responses.findLast(r=>r.requestId==='reused-read')?.result?.runId,'run-2');
});
test('enabled Native handshake sends version and correct extension identity',async t=>{
  const f=mock();t.after(()=>f.service.dispose());
  await f.service.ready;
  assert.ok(f.native());
  f.native().onMessage.fire({v:1,kind:'hello'});
  assert.equal(f.responses[0].kind,'welcome');
  f.native().onMessage.fire(message('s1','bridge.status'));
  await drain();assert.equal(f.responses.at(-1).result.nativeConnected,true);
});
test('default-off requires a packaged Settings sender and real granted Native permission',async t=>{
  const f=mock({enabled:false,granted:false});t.after(()=>f.service.dispose());
  await f.service.ready;assert.equal(f.native(),undefined,'no background Native connection before opt-in');
  const sender={id:f.api.runtime.id,url:f.api.runtime.getURL('native-agent/settings.html'),documentId:'settings-document'};
  await assert.rejects(()=>f.service.handleSettings({type:'enable'},
    {...sender,url:'chrome-extension://invalid/settings.html'}),{code:'E_OWNER'});
  await assert.rejects(()=>f.service.handleSettings({type:'enable'},sender),{code:'E_PERMISSION_REQUIRED'});
  assert.equal(f.native(),undefined,'unapproved page does not launch a Host');
});
test('request hash journal deduplicates after real Host admission; conflicting bytes fail',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  f.native().onMessage.fire({v:1,kind:'hello'});
  const payload={registrationId:'registration-1',source:{kind:'draft',sourceUtf8:'async function main(){}'},
    target:{windowId:1,tabId:2,frameId:0,documentId:'d',url:'https://example.test',origin:'https://example.test'},
    params:{}};
  f.native().onMessage.fire(message('call-1','run.start',payload));
  await waitForObserved(()=>f.requests.length>0);
  assert.equal(f.requests.length,1);
  const forwarded=f.requests[0];
  assert.equal(forwarded.request.requestId,'call-1','Controller admission retains the CLI request ID');
  assert.notEqual(forwarded.request.dispatchId,'call-1','Host ACK uses an independent dispatch correlation');
  f.service.acceptHostResponse(f.port,{type:'native-agent.response',registrationId:'registration-1',
    requestId:forwarded.request.dispatchId,result:{runId:'run-1',state:'running'}});
  await waitForObserved(()=>f.responses.some(x=>x.requestId==='call-1'&&x.result?.runId==='run-1'));
  assert.equal(f.responses.at(-1).result.runId,'run-1');
  assert.equal(f.stored[AGENT_LEDGER_KEY]['call-1'].runId,'run-1');
  f.native().onMessage.fire(message('call-1','run.start',payload));
  await waitForObserved(()=>f.responses.filter(x=>x.requestId==='call-1'&&x.result?.runId==='run-1').length===2);
  assert.equal(f.requests.length,1,'identical call never executes twice');
  assert.equal(f.responses.at(-1).result.runId,'run-1');
  f.native().onMessage.fire(message('call-1','run.start',{...payload,source:{kind:'draft',sourceUtf8:'DIFFERENT'}}));
  await waitForObserved(()=>f.responses.some(x=>x.requestId==='call-1'&&x.error?.code==='E_REQUEST_CONFLICT'));
  assert.equal(f.responses.at(-1).error.code,'E_REQUEST_CONFLICT');
});
test('dispatched but unanswered calls are never retried, even if same id reappears',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;f.native().onMessage.fire({v:1,kind:'hello'});
  const p={registrationId:'registration-1',scriptId:'s',sourceUtf8:'async function main(){}',expectedRevision:0};
  f.native().onMessage.fire(message('save-1','script.save',p));
  // Reservation, storage.local persistence and permission checks are async.
  // Observe the first real Host dispatch instead of assuming two event-loop turns.
  for(let i=0;i<100&&f.requests.length<1;i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.requests.length,1);
  f.native().onDisconnect.fire();
  const sender={id:f.api.runtime.id,url:f.api.runtime.getURL('native-agent/settings.html'),documentId:'s'};
  await f.service.handleSettings({type:'enable'},sender);
  f.native().onMessage.fire({v:1,kind:'hello'});
  f.native().onMessage.fire(message('save-1','script.save',p));
  // Native onDisconnect and storage.local persistence complete asynchronously.
  // Wait for the exact request's response, not a fixed number of event-loop turns.
  for(let i=0;i<200&&!f.responses.some(x=>x.requestId==='save-1'&&x.error?.code==='E_EFFECT_UNKNOWN');i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.requests.length,1);
  assert.equal(f.responses.findLast(x=>x.requestId==='save-1')?.error?.code,'E_EFFECT_UNKNOWN');
  assert.equal(f.stored[AGENT_LEDGER_KEY]['save-1'].state,'OUTCOME_UNKNOWN');
});
test('no live registered Host means no run reservation or Worker execution',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;f.native().onMessage.fire({v:1,kind:'hello'});
  f.hostPorts.clear();
  f.native().onMessage.fire(message('n1','run.start',{source:{kind:'draft',sourceUtf8:'x'},params:{}}));
  await drain();assert.equal(f.responses.at(-1).error.code,'E_HOST_NOT_READY');
  assert.equal(f.stored[AGENT_LEDGER_KEY],undefined);
});
test('run.get and run.stop cannot inspect arbitrary Sidebar-owned Run records',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;f.native().onMessage.fire({v:1,kind:'hello'});
  f.native().onMessage.fire(message('peek','run.get',{runId:'UI-OWNED'}));
  await drain();assert.equal(f.responses.at(-1).error.code,'E_PERMISSION');
  assert.equal(f.requests.length,0);
});

test('ACK journal write failure after Host action remains OUTCOME_UNKNOWN and never replays',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  f.native().onMessage.fire({v:1,kind:'hello'});
  const payload={registrationId:'registration-1',scriptId:'draft-a',
    sourceUtf8:'async function main(){return 1}',expectedRevision:0};
  f.native().onMessage.fire(message('save-ack-failure','script.save',payload));
  for(let i=0;i<80&&!f.requests.length;i++)await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.requests.length,1,'request dispatched exactly once');
  const originalSet=f.api.storage.local.set;
  let blocked=false;
  f.api.storage.local.set=async values=>{
    if(!blocked && values[AGENT_LEDGER_KEY]?.['save-ack-failure']?.state==='ACKNOWLEDGED'){
      blocked=true;throw new Error('simulated storage failure after actual Host ACK');
    }
    return originalSet(values);
  };
  f.service.acceptHostResponse(f.port,{type:'native-agent.response',
    registrationId:'registration-1',requestId:f.requests.at(-1).request.dispatchId,result:{revision:1,contentHash:'a'.repeat(64)}});
  for(let i=0;i<80&&!f.responses.some(x=>x.requestId==='save-ack-failure');i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(blocked,true);
  const first=f.responses.findLast(x=>x.requestId==='save-ack-failure');
  assert.equal(first?.error?.code,'E_EFFECT_UNKNOWN');
  assert.equal(first?.error?.outcome,'OUTCOME_UNKNOWN',
    'cannot claim confirmed failure after Host performed a mutation');
  assert.equal(f.stored[AGENT_LEDGER_KEY]['save-ack-failure'].state,'OUTCOME_UNKNOWN');
  f.native().onMessage.fire(message('save-ack-failure','script.save',payload));
  for(let i=0;i<80&&f.responses.filter(x=>x.requestId==='save-ack-failure').length<2;i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.requests.length,1,'duplicate request never dispatches after uncertain ACK');
  assert.equal(f.responses.findLast(x=>x.requestId==='save-ack-failure')?.error?.outcome,'OUTCOME_UNKNOWN');
});

test('run.get and run.stop remain pinned to the original authenticated Host registration',async t=>{
  const f=mock();t.after(()=>f.service.dispose());await f.service.ready;
  f.native().onMessage.fire({v:1,kind:'hello'});
  const payload={registrationId:'registration-1',
    source:{kind:'draft',sourceUtf8:'async function main(){return 2}'},
    target:{windowId:1,tabId:2,frameId:0,documentId:'d',
      url:'https://example.test',origin:'https://example.test'},params:{}};
  f.native().onMessage.fire(message('original-start','run.start',payload));
  for(let i=0;i<80&&!f.requests.length;i++)await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.requests.length,1);
  f.service.acceptHostResponse(f.port,{type:'native-agent.response',
    registrationId:'registration-1',requestId:f.requests.at(-1).request.dispatchId,
    result:{runId:'owned-run',state:'running'}});
  for(let i=0;i<80&&!f.stored[AGENT_LEDGER_KEY]?.['original-start']?.runId;i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.stored[AGENT_LEDGER_KEY]['original-start'].state,'ACKNOWLEDGED');
  const other={registrationId:'registration-2',
    postMessage:()=>{throw new Error('wrong Host must never receive an Agent-owned run');}};
  f.hostPorts.set('doc-2',other);
  f.native().onMessage.fire(message('wrong-get','run.get',
    {registrationId:'registration-2',runId:'owned-run'}));
  for(let i=0;i<80&&!f.responses.some(x=>x.requestId==='wrong-get');i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.responses.findLast(x=>x.requestId==='wrong-get')?.error?.code,'E_PERMISSION');
  f.native().onMessage.fire(message('wrong-stop','run.stop',
    {registrationId:'registration-2',runId:'owned-run'}));
  for(let i=0;i<80&&!f.responses.some(x=>x.requestId==='wrong-stop');i++)
    await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(f.responses.findLast(x=>x.requestId==='wrong-stop')?.error?.code,'E_PERMISSION');
  assert.equal(f.requests.length,1,'neither wrong-Host read nor stop is forwarded');
  assert.equal(f.stored[AGENT_LEDGER_KEY]['wrong-stop'],undefined,
    'unowned stop must not reserve a mutation journal entry');
});

test('oversized durable result returns a bounded error while the same Native connection stays available',async t=>{
 const f=mock();t.after(()=>f.service.dispose());await f.service.ready;f.native().onMessage.fire({v:1,kind:'hello'});
 f.stored[AGENT_LEDGER_KEY]={admission:{method:'run.start',runId:'large-run',registrationId:'registration-1',state:'ACKNOWLEDGED'}};
 f.native().onMessage.fire(message('large-result','run.get',{runId:'large-run'}));
 for(let i=0;i<30&&!f.requests.length;i++)await drain();
 const request=f.requests[0];f.service.acceptHostResponse(f.port,{type:'native-agent.response',registrationId:'registration-1',requestId:request.request.dispatchId,result:{run:{runId:'large-run'},value:'x'.repeat(63000)}});
 for(let i=0;i<30&&!f.responses.some(r=>r.requestId==='large-result');i++)await drain();
 const reply=f.responses.find(r=>r.requestId==='large-result');assert.equal(reply.error.code,'E_RESULT_LIMIT');assert.equal(reply.error.runId,'large-run');assert.ok(new TextEncoder().encode(JSON.stringify(reply)).length<=60*1024);
 f.native().onMessage.fire(message('bridge-after-limit','bridge.status'));await drain();assert.equal(f.responses.find(r=>r.requestId==='bridge-after-limit').result.nativeConnected,true);
});
test('Page preview ledger is typed and cannot be read through a different Host or Controller identity',async t=>{
 const f=mock();t.after(()=>f.service.dispose());await f.service.ready;f.native().onMessage.fire({v:1,kind:'hello'});
 f.stored[AGENT_LEDGER_KEY]={preview:{method:'page.preview',previewId:'page-one',registrationId:'registration-1',state:'ACKNOWLEDGED'}};
 f.native().onMessage.fire(message('fake-controller','run.get',{runId:'page-one'}));await drain();assert.equal(f.responses.find(r=>r.requestId==='fake-controller').error.code,'E_PERMISSION');
 f.native().onMessage.fire(message('page-get','page.get',{previewId:'page-one'}));await drain();assert.equal(f.requests.length,1);assert.equal(f.requests[0].request.method,'page.get');
});
test('managed Page disposal uses original Page ownership and the mutation ledger, without replay',async t=>{
 const f=mock();t.after(()=>f.service.dispose());await f.service.ready;f.native().onMessage.fire({v:1,kind:'hello'});
 f.stored[AGENT_LEDGER_KEY]={page:{method:'page.preview',previewId:'page-one',registrationId:'registration-1',state:'ACKNOWLEDGED'},
   controller:{method:'run.start',runId:'controller-one',registrationId:'registration-1',state:'ACKNOWLEDGED'},
   foreign:{method:'page.preview',previewId:'foreign-page',registrationId:'another-host',state:'ACKNOWLEDGED'}};
 for(const previewId of ['controller-one','foreign-page']){
  f.native().onMessage.fire(message('wrong-'+previewId,'page.dispose',{previewId}));await drain();await drain();
  assert.equal(f.responses.find(r=>r.requestId==='wrong-'+previewId).error.code,'E_PERMISSION');
  assert.equal(f.stored[AGENT_LEDGER_KEY]['wrong-'+previewId],undefined);
 }
 assert.equal(f.requests.length,0);
 const req=message('dispose-once','page.dispose',{previewId:'page-one'});f.native().onMessage.fire(req);
 for(let i=0;i<30&&!f.requests.length;i++)await drain();
 assert.equal(f.requests.length,1);assert.equal(f.requests[0].request.method,'page.dispose');
 const result={previewId:'page-one',state:'preview-retired',sourceHash:'a'.repeat(64),receipt:{ok:true,scope:'managed-ui-only',instances:1}};
 f.service.acceptHostResponse(f.port,{type:'native-agent.response',registrationId:'registration-1',requestId:f.requests[0].request.dispatchId,result});
 for(let i=0;i<30&&!f.responses.some(r=>r.requestId==='dispose-once');i++)await drain();
 assert.deepEqual(f.responses.find(r=>r.requestId==='dispose-once').result,result);
 f.native().onMessage.fire(req);await drain();await drain();assert.equal(f.requests.length,1);
 assert.equal(f.stored[AGENT_LEDGER_KEY]['dispose-once'].state,'ACKNOWLEDGED');
});
