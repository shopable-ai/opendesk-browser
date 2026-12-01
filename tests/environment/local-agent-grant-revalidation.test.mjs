import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalAgentBrowserService,LOCAL_AGENT_NATIVE_VERSION} from '../../src/native-agent/local-agent-service.js';
import {LOCAL_AGENT_PROTOCOL as protocol,LOCAL_AGENT_BROWSER_PROTOCOL as browserProtocol} from '../../src/native-agent/local-agent-command.js';

const id=n=>'d231fc89-4aa0-4d31-8911-'+String(n).padStart(12,'0');
const origin='https://chatgpt.com';
const url=origin+'/c/'+id(1);
const source={tabId:11,documentId:'original-document',url,conversationId:id(1)};
const sender={id:'extension',origin,url,documentId:source.documentId,documentLifecycle:'active',frameId:0,tab:{id:source.tabId}};
const row={requestId:id(2),taskId:id(3),workspaceId:'workspace-'+id(4),source,
  witness:'a'.repeat(64),connectionId:id(5),returnMode:'full',delivery:'attempted'};
const check={protocol:browserProtocol,type:'check-delivery',requestId:row.requestId,witness:row.witness};
const unavailable={code:'E_LOCAL_AGENT_UNAVAILABLE'};
const drain=()=>new Promise(resolve=>setImmediate(resolve));

function fixture(overrides={}){
  let frame={url,documentId:sender.documentId,documentLifecycle:'active'},nativeAllowed=true;
  let current;
  const posted=[],reads=[];
  const stored={...row,...overrides};
  const storage=async()=>({transaction(_stores,mode,work){
    assert.equal(mode,'readonly');
    return work({get(_store,key){reads.push(key);return key.endsWith(':'+row.requestId)?stored:undefined;}});
  }});
  const api={runtime:{id:sender.id},permissions:{contains:async rule=>rule.origins?true:nativeAllowed},
    tabs:{get:async()=>({id:source.tabId,url:frame.url}),sendMessage:()=>assert.fail('Grant responses stay private')},
    webNavigation:{getFrame:async()=>frame}};
  current={enabled:true,ready:true,localAgentVersion:LOCAL_AGENT_NATIVE_VERSION,localAgentConnectionId:row.connectionId,generation:1,
    port:{postMessage:message=>posted.push(message)}};
  const service=createLocalAgentBrowserService({api,storage,connection:()=>current});
  const checkDelivery=(message=check,from=sender)=>service.handle(message,from,()=>assert.fail('Must reuse the existing port'));
  const reply=(patch={})=>service.receive({v:1,kind:'local-agent.response',protocol,requestId:posted.at(-1).requestId,
    ...(patch.error?{}:{result:{taskId:row.taskId,status:'completed',output:'Private proof response output'}}),...patch});
  return {checkDelivery,reply,posted,reads,replaceFrame(){frame={...frame,documentId:'replacement'};},
    revokeNative(){nativeAllowed=false;},replacePort(){current={...current,generation:2,port:{}};},
    revokeSite(){current={...current,localAgentVersion:0};service.sitePermissionRevoked();}};
}

test('delivery requires a fresh private status response for the exact stored scope and mode',async()=>{
  const f=fixture();
  for(let i=0;i<2;i++){
    const permission=f.checkDelivery();
    await drain();
    const {requestId,...wire}=f.posted.at(-1);
    assert.match(requestId,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.notEqual(requestId,row.requestId);
    assert.deepEqual(wire,{v:1,kind:'local-agent.request',protocol,taskId:row.taskId,action:'status',agent:'codex',
      workspaceId:row.workspaceId,conversationId:source.conversationId,returnMode:'full'});
    assert.equal(f.reply(),true);
    assert.deepEqual(await permission,{allowed:true});
  }
  assert.notEqual(f.posted[0].requestId,f.posted[1].requestId);
  assert.deepEqual(f.reads,Array(2).fill('local-agent.v1:request:'+row.requestId));
});

test('Host denial, unknown outcome and a mismatched task cannot authorize a delivery',async()=>{
  for(const patch of [
    {error:{code:'E_LOCAL_AGENT_AUTHORIZATION',message:'private'}},
    {result:{taskId:row.taskId,status:'outcome_unknown'}},
    {result:{taskId:id(8),status:'completed'}}
  ]){
    const f=fixture(),permission=f.checkDelivery();
    await drain();
    f.reply(patch);
    await assert.rejects(permission,unavailable);
    assert.equal(f.posted.length,1);
  }
});

test('replaced documents and ports, or a revoked Browser permission, cannot use an in-flight proof',async()=>{
  for(const change of [f=>f.replaceFrame(),f=>f.replacePort(),f=>f.revokeNative()]){
    const f=fixture(),permission=f.checkDelivery();
    await drain();
    change(f);f.reply();
    await assert.rejects(permission);
    assert.equal(f.posted.length,1);
  }
});

test('site revocation settles a private grant probe without waiting for its reply',async()=>{
  const f=fixture(),permission=f.checkDelivery();
  await drain();
  assert.equal(f.posted.length,1);
  f.revokeSite();
  await assert.rejects(permission,unavailable);
  assert.equal(f.reply(),true);
  await assert.rejects(f.checkDelivery(),unavailable);
  assert.equal(f.posted.length,1);
});

test('trusted inspection queries the original request and never stores or delivers its answer',async()=>{
  let saved={...row,action:'create',returnMode:'none',status:'outcome_unknown',settled:true};
  const posted=[];
  const storage=async()=>({transaction(_stores,_mode,work){
    return work({get:()=>saved,put(_store,value){saved=value;}});
  }});
  const current={enabled:true,ready:true,localAgentVersion:LOCAL_AGENT_NATIVE_VERSION,localAgentInspection:true,
    localAgentConnectionId:id(6),generation:2,port:{postMessage:message=>posted.push(message)}};
  const api={runtime:{id:sender.id},permissions:{contains:async()=>true},
    tabs:{get:async()=>({id:source.tabId,url}),sendMessage:()=>assert.fail('Inspection output must stay local')},
    webNavigation:{getFrame:async()=>({url,documentId:source.documentId,documentLifecycle:'active'})}};
  const service=createLocalAgentBrowserService({api,storage,connection:()=>current});
  const inspection={protocol:'opendesk.native-agent.config.v1',type:'local-agent.inspect',requestId:row.requestId};
  const pending=service.inspect(inspection);
  await drain();
  assert.equal(posted.length,1);
  const {requestId,...wire}=posted[0];
  assert.deepEqual(wire,{v:1,kind:'local-agent.inspect',protocol,originalRequestId:row.requestId,taskId:row.taskId,
    action:'status',agent:'codex',workspaceId:row.workspaceId,conversationId:source.conversationId,returnMode:'none'});
  service.receive({v:1,kind:'local-agent.response',protocol,requestId,
    result:{taskId:row.taskId,threadId:'local-thread',status:'completed',output:'WEBFLOW_ONEWAY_OK',eventSeq:2}});
  assert.equal((await pending).output,'WEBFLOW_ONEWAY_OK');
  assert.equal(saved.status,'completed');
  assert.equal(saved.threadId,'local-thread');
  assert.equal(saved.output,undefined);
  await assert.rejects(service.handle({...inspection,protocol:browserProtocol},sender,()=>assert.fail('Inspect cannot connect from the web')));
  assert.equal(posted.length,1);
});

test('malformed delivery checks and rows outside an active send never post a probe',async()=>{
  for(const [f,message] of [[fixture(),{...check,workspaceId:row.workspaceId}],[fixture(),{...check,witness:'b'.repeat(64)}],
    [fixture({returnMode:'none'}),check],[fixture({delivery:'unknown'}),check]]){
    await assert.rejects(f.checkDelivery(message));
    assert.deepEqual(f.posted,[]);
  }
});

test('one in-flight probe per delivery, with a deadline and no retry on an event or a lost response',async()=>{
  const f=fixture(),permission=f.checkDelivery();
  await drain();
  await assert.rejects(f.checkDelivery(),unavailable);
  f.reply({kind:'local-agent.event'});
  await assert.rejects(permission,unavailable);
  assert.equal(f.posted.length,1);
  f.reply();await drain();
  assert.equal(f.posted.length,1);
});
