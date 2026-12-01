import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createContext,runInContext} from 'node:vm';
import {digestUtf8} from '../../src/platform/protocol.js';
import {createLocalAgentBrowserService,LOCAL_AGENT_NATIVE_VERSION} from '../../src/native-agent/local-agent-service.js';
import {createNativeAgentService} from '../../src/native-agent/service-worker.js';
import {AGENT_CONFIG_PROTOCOL,AGENT_ENABLED_KEY} from '../../src/native-agent/protocol.js';
import {initLocalAgentChatGPTPage} from '../../src/native-agent/local-agent-page.js';
import {inspectChatGPTEditsOnPage} from '../../src/native-agent/workspace-chatgpt-core.js';
import {claimChatGPTBridgeComposer,prepareChatGPTBridgeDraft} from '../../src/native-agent/chatgpt-fixed-bridge-page.js';
import {LOCAL_AGENT_PROTOCOL as protocol,LOCAL_AGENT_BROWSER_PROTOCOL as browserProtocol,LOCAL_AGENT_RECEIPT_PREFIX as prefix,
  parseLocalAgentCommand,readLocalAgentPacket,formatLocalAgentReceipt} from '../../src/native-agent/local-agent-command.js';

const id=n=>'d231fc89-4aa0-4d31-8911-'+String(n).padStart(12,'0');
const origin='https://chatgpt.com';
const sender={id:'extension',origin,url:origin+'/c/'+id(1),frameId:0,documentLifecycle:'active',documentId:'doc',tab:{id:7}};
const command=(fields={})=>({protocol,requestId:id(2),taskId:id(3),action:'create',agent:'codex',
  workspaceId:'workspace-'+id(4),title:'Proof',prompt:'PRIVATE PROMPT',returnMode:'summary',...fields});
const witness='a'.repeat(64);
const repairReceipt='c'.repeat(64);
const submit=(obj=command(),n=1)=>({protocol:browserProtocol,type:'submit',command:JSON.stringify(obj),witness,turnId:'user-message-'+n});
const readEpoch={protocol:browserProtocol,type:'site-epoch'};
const packet=(result={},fields={})=>({v:1,kind:'local-agent.event',protocol,requestId:id(2),
  result:{taskId:id(3),threadId:id(5),turnId:id(6),status:'completed',eventSeq:2,...result},...fields});
const drain=()=>new Promise(resolve=>setImmediate(resolve));
async function waitFor(predicate){
  const deadline=Date.now()+3000;
  while(Date.now()<deadline){
    const result=await predicate();
    if(result)return result;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  assert.fail('Expected Local Agent state was not observed');
}
function fixture(development,statusPollMs,receiptTimeoutMs){
  let frame={url:sender.url,documentId:sender.documentId,documentLifecycle:'active'};
  let tab={id:sender.tab.id,url:sender.url};
  let granted=true,nativeGranted=true,proofValid=true,postFails=false,deliveryFails=false,receivedCommand=submit();
  const posted=[],targets=[],deliveries=[],rows=new Map();
  let deliveryGate;
  let tail=Promise.resolve();
  const storage=async()=>({transaction(_stores,_mode,work){
    const next=tail.then(async()=>{
      const staged=new Map(rows);
      const result=await work({get:async(_s,k)=>structuredClone(staged.get(k)),put:async(_s,v,k)=>staged.set(k,structuredClone(v))});
      for(const [k,v] of staged)rows.set(k,v);
      return result;
    });
    tail=next.catch(()=>{});return next;
  }});
  const api={runtime:{id:sender.id},permissions:{contains:async rule=>rule.origins?granted:nativeGranted},
    webNavigation:{getFrame:async()=>frame},tabs:{get:async()=>tab,sendMessage:async(tabId,message,target)=>{
      targets.push({tabId,target});
      if(message.type==='prove')return proofValid?{witness:message.witness,turnId:receivedCommand.turnId,
        receiptDigest:receivedCommand.previousReceipt?.digest,
        digest:await digestUtf8(JSON.stringify(parseLocalAgentCommand(receivedCommand.command)))}:undefined;
      deliveries.push(message);
      await deliveryGate;
      if(deliveryFails)throw Error('lost page receipt');
      return {sent:true,userObserved:true,messageId:'user-message-2'};
    }}};
  const connection={enabled:true,ready:true,localAgentVersion:LOCAL_AGENT_NATIVE_VERSION,localAgentConnectionId:id(21),generation:1,port:{postMessage(message){
    posted.push(message);if(postFails)throw Error('lost transport receipt');
  }}};
  const classify=()=>createLocalAgentBrowserService({api,storage,connection:()=>({...connection}),development,statusPollMs,receiptTimeoutMs});
  let service=classify();
  const row=(requestId=id(2))=>rows.get('local-agent.v1:request:'+requestId);
  return {api,storage,posted,targets,deliveries,rows,connection,row,recentStatus:()=>service.recentStatus(),
    reviewDisclosure:(message,documentId='options-document')=>service.reviewDisclosure({protocol:AGENT_CONFIG_PROTOCOL,...message},documentId),
    receive(message){assert.equal(service.receive(message),true);},
    async submit(message=submit(),from=sender,{view=message,handle=service.handle}={}){
      if(message.type!=='submit')return handle(message,from);
      const siteEpoch=message.siteEpoch??(await handle(readEpoch,from)).siteEpoch;
      receivedCommand=view;
      return handle({...message,siteEpoch},from,async()=>{});
    },
    restart(){connection.generation++;connection.localAgentConnectionId=crypto.randomUUID();service=classify();},
    disconnected(){connection.ready=false;service.disconnected();},
    failPost(){postFails=true;},loseDeliveryReceipt(){deliveryFails=true;},
    holdDelivery(){const gate=Promise.withResolvers();deliveryGate=gate.promise;return gate.resolve;},
    moveDocument(to){frame={...frame,documentId:to.documentId,url:to.url};tab={...tab,id:to.tab.id,url:to.url};},
    stale(){frame={...frame,url:origin+'/c/'+id(8)};tab={...tab,url:frame.url};},
    proofLost(){proofValid=false;},revoke(){granted=false;},grant(){granted=true;},revokeNative(){nativeGranted=false;}};
}

test('the blank ChatGPT document can read the site epoch but cannot submit a command',async()=>{
  const f=fixture();
  const blank={...sender,url:origin+'/'};
  f.moveDocument(blank);
  const {siteEpoch}=await f.submit(readEpoch,blank);
  assert.match(siteEpoch,/^[a-f0-9-]{36}$/);
  await assert.rejects(f.submit({...submit(command({returnMode:'none'})),siteEpoch},blank),{code:'E_LOCAL_AGENT_SOURCE'});
  await assert.rejects(f.submit(readEpoch,{...blank,documentId:'other'}),{code:'E_LOCAL_AGENT_SOURCE'});
  f.revoke();
  await assert.rejects(f.submit(readEpoch,blank),{code:'E_LOCAL_AGENT_SOURCE'});
  assert.deepEqual(f.posted,[]);
});

test('a first send uses the formal route when Chrome retains the initial sender URL',async()=>{
  const f=fixture();
  const blank={...sender,url:origin+'/',tab:{...sender.tab,url:origin+'/'}};
  f.moveDocument(blank);
  const {siteEpoch}=await f.submit(readEpoch,blank);
  const message={...submit(command({returnMode:'none'})),siteEpoch};
  const formal={...blank,tab:{...blank.tab,url:sender.url}};
  await assert.rejects(f.submit(message,formal),{code:'E_LOCAL_AGENT_SOURCE'});
  f.moveDocument(sender);
  await assert.rejects(f.submit(message,{...formal,documentId:'replaced'}),{code:'E_LOCAL_AGENT_SOURCE'});
  assert.deepEqual(f.posted,[]);
  assert.deepEqual(await f.submit(readEpoch,formal),{siteEpoch});
  await f.submit(message,formal);
  assert.deepEqual(f.posted,[{v:1,kind:'local-agent.request',...command({returnMode:'none'}),conversationId:id(1)}]);
  assert.equal(f.row().source.url,sender.url);
});

test('strict command schema covers all actions, rejects source claims and measures UTF-8',()=>{
  for(const [action,fields] of Object.entries({create:{title:'x',prompt:'x'},status:{},continue:{threadId:'t',expectedTurnId:'e',prompt:'x'},
    interrupt:{threadId:'t',expectedTurnId:'e'},steer:{threadId:'t',expectedTurnId:'e',prompt:'x'},fork:{threadId:'t',expectedTurnId:'e',title:'new'}})){
    const body=command({action});delete body.title;delete body.prompt;
    Object.assign(body,fields);
    assert.deepEqual(parseLocalAgentCommand(JSON.stringify(body)),body);
    for(const extra of [{conversationId:id(1)},{v:1},{kind:'local-agent.request'},{source:{tabId:7}}])
      assert.equal(parseLocalAgentCommand(JSON.stringify({...body,...extra})),null);
  }
  assert.equal(parseLocalAgentCommand(JSON.stringify(command({title:'é'.repeat(101)}))),null);
  assert.equal(parseLocalAgentCommand(JSON.stringify(command({prompt:'🙂'.repeat(8193)}))),null);
  assert.ok(parseLocalAgentCommand(JSON.stringify(command({prompt:'🙂'.repeat(8192)}))));
  assert.equal(parseLocalAgentCommand(JSON.stringify(command()).replace('"Proof"','"Proof","title":"other"')),null);
  assert.equal(parseLocalAgentCommand(JSON.stringify(command({prompt:'a\0b'}))),null);
});

test('only active exact top-frame ChatGPT source may post, and the SW supplies conversationId',async()=>{
  for(const patch of [{origin:'https://example.com'},{frameId:1},{id:'different'},{documentId:'other'},{documentLifecycle:'cached'},
    {url:origin+'/g/example/c/'+id(1)},{url:'https://chatgpt.com.evil.test/c/'+id(1)},{tab:{id:7,incognito:true}}]){
    const f=fixture();await assert.rejects(f.submit(submit(),{...sender,...patch}),{code:'E_LOCAL_AGENT_SOURCE'});
    assert.equal(f.posted.length,0);
  }
  const f=fixture();
  await assert.rejects(f.submit(submit(command({conversationId:id(8)}))),{code:'E_LOCAL_AGENT_SCHEMA'});
  await assert.rejects(f.submit({...submit(),conversationId:id(8)}),{code:'E_LOCAL_AGENT_SCHEMA'});
  await assert.rejects(f.submit(submit(command({prompt:'Spoofed content'})),sender,{view:submit()}),{code:'E_LOCAL_AGENT_SOURCE'});
  await f.submit();
  assert.deepEqual(f.posted,[{v:1,kind:'local-agent.request',...command(),conversationId:id(1)}]);
  assert.ok(f.targets.every(target=>target.tabId===7&&target.target.documentId==='doc'&&target.target.frameId===0));
  assert.ok(!JSON.stringify([...f.rows]).includes('PRIVATE PROMPT'));
});

test('stale, replaced, denied or unnegotiated sources fail closed',async()=>{
  for(const change of [f=>f.stale(),f=>f.proofLost(),f=>f.revoke(),f=>f.revokeNative(),f=>{f.connection.localAgentVersion=0;}]){
    const f=fixture();change(f);await assert.rejects(f.submit(),/E_LOCAL_AGENT_(SOURCE|UNAVAILABLE)/);
    assert.deepEqual(f.posted,[]);
  }
});

test('post-review challenge confirms only the original live page and unblocks recovery polling',async()=>{
  const challenge={v:1,kind:'local-agent.source-check',protocol,requestId:id(2),nonce:id(11)};
  for(const change of [null,f=>f.stale(),f=>f.proofLost(),f=>f.revoke()]){
    const f=fixture(undefined,5);
    await f.submit();
    await new Promise(resolve=>setTimeout(resolve,35));
    assert.equal(f.posted.length,1,'no status reads before exact review');
    change?.(f);
    f.receive({...challenge,extra:true});
    await drain();
    assert.equal(f.posted.length,1);
    f.receive(challenge);
    await waitFor(()=>f.posted.some(row=>row.kind==='local-agent.source-proof'));
    assert.deepEqual(f.posted[1],{...challenge,kind:'local-agent.source-proof',allowed:change===null});
    if(change===null)await waitFor(()=>f.posted.some(row=>row.action==='status'));
    else{
      f.receive({v:1,kind:'local-agent.response',requestId:id(2),protocol,error:{code:'E_LOCAL_AGENT_SOURCE_CHANGED',message:'Source changed.'}});
      await waitFor(()=>f.row().settled);
      assert.equal((await f.recentStatus())[0].status,'sourceChanged');
      assert.equal(f.deliveries.length,0);
    }
    f.disconnected();
  }
});

test('recent status is a read-only projection across review, progress, refusal and disconnect',async()=>{
  const f=fixture();
  await f.submit();
  const first={requestId:id(2),status:'waitingForHost',delivery:'pending'};
  assert.deepEqual(await f.recentStatus(),[first]);
  f.receive(packet({status:'running',eventSeq:1,summary:'PRIVATE OUTPUT'}));
  await drain();
  assert.deepEqual(await f.recentStatus(),[{...first,status:'running',eventSeq:1}]);
  await f.submit(submit(command({requestId:id(10),taskId:id(11)}),2));
  f.receive({v:1,kind:'local-agent.response',protocol,requestId:id(10),
    error:{code:'E_LOCAL_AGENT_INTENT_REQUIRED',message:'PRIVATE NATIVE ERROR'}});
  await drain();
  const denied={requestId:id(10),status:'reviewExpired',delivery:'skipped'};
  assert.deepEqual(await f.recentStatus(),[denied,{...first,status:'running',eventSeq:1}]);
  f.disconnected();await drain();
  assert.deepEqual(await f.recentStatus(),[denied,{...first,status:'outcome_unknown',delivery:'skipped',eventSeq:1}]);
  assert.equal(f.posted.length,2);
  assert.equal(f.deliveries.length,0);
});

test('a none request denied by Desktop exposes the authorization reason without native details or replay',async()=>{
  const f=fixture();
  const original=submit(command({returnMode:'none'}));
  await f.submit(original);
  f.receive({v:1,kind:'local-agent.response',protocol,requestId:id(2),
    error:{code:'E_LOCAL_AGENT_AUTHORIZATION',message:'PRIVATE NATIVE ERROR'}});
  await waitFor(()=>f.row().settled);
  const denied={status:'authorizationRequired',delivery:'skipped'};
  assert.deepEqual(await f.submit({type:'progress',protocol:browserProtocol,requestId:id(2),witness:original.witness}),
    {...denied,finished:true});
  f.disconnected();
  assert.deepEqual(await f.recentStatus(),[{requestId:id(2),...denied}]);
  assert.equal(f.posted.length,1);
  assert.deepEqual(f.deliveries,[]);
});

test('a workspace access timeout settles with a visible reason and no replay',async()=>{
  const f=fixture();
  await f.submit();
  f.receive({v:1,kind:'local-agent.response',protocol,requestId:id(2),
    error:{code:'E_LOCAL_AGENT_WORKSPACE_UNAVAILABLE',message:'Workspace access verification timed out.'}});
  await drain();
  f.disconnected();await drain();
  assert.deepEqual(await f.recentStatus(),[{requestId:id(2),status:'workspaceUnavailable',delivery:'skipped'}]);
  assert.equal(f.posted.length,1);
  assert.equal(f.deliveries.length,0);
});

test('page progress exposes only the bound request state and explains a repair refusal',async()=>{
  const f=fixture();
  const original=submit();
  const progress={type:'progress',protocol:browserProtocol,requestId:id(2),witness:original.witness};
  await f.submit(original);
  assert.deepEqual(await f.submit(progress),{status:'waitingForHost',delivery:'pending',finished:false});
  await assert.rejects(f.submit({...progress,witness:'b'.repeat(64)}),{code:'E_LOCAL_AGENT_SOURCE'});
  f.receive({v:1,kind:'local-agent.response',protocol,requestId:id(2),
    error:{code:'E_LOCAL_AGENT_REPAIR_RECEIPT_REQUIRED',message:'PRIVATE NATIVE ERROR'}});
  await drain();
  assert.deepEqual(await f.submit(progress),{status:'repairReviewRequired',delivery:'skipped',finished:true});
  assert.equal(f.deliveries.length,0);
  assert.equal(f.posted.length,1);
  f.moveDocument({...sender,documentId:'other-document'});
  await assert.rejects(f.submit(progress,{...sender,documentId:'other-document'}),{code:'E_LOCAL_AGENT_SOURCE'});
});

test('full output stays local until the exact preview is approved by its Options document',async()=>{
  const f=fixture();
  await f.submit(submit(command({returnMode:'full'})));
  const nativeCheck=Promise.withResolvers();
  const contains=f.api.permissions.contains;
  f.api.permissions.contains=async rule=>{
    if(rule.permissions)await nativeCheck.promise;
    return contains(rule);
  };
  try{
    f.receive(packet({output:'unreviewed local text',eventSeq:1}));
    await waitFor(()=>f.row()?.settled);
    assert.deepEqual((await f.recentStatus())[0],{requestId:id(2),status:'completed',delivery:'pending',eventSeq:1});
    assert.deepEqual(f.deliveries,[]);
  }finally{
    nativeCheck.resolve();
    f.api.permissions.contains=contains;
  }
  await waitFor(async()=>(await f.recentStatus())[0]?.delivery==='reviewRequired');
  assert.deepEqual(f.deliveries,[]);
  const read={type:'local-agent.disclosure.read',requestId:id(2)};
  const preview=await f.reviewDisclosure(read);
  assert.match(preview.text,/unreviewed local text/);
  assert.equal(preview.url,sender.url);
  const decision={type:'local-agent.disclosure.decide',requestId:id(2),digest:preview.digest,allow:true};
  await assert.rejects(f.reviewDisclosure(decision,'different-options-document'),{code:'E_LOCAL_AGENT_SOURCE'});
  await assert.rejects(f.reviewDisclosure({...decision,digest:'b'.repeat(64)}),{code:'E_LOCAL_AGENT_SOURCE'});
  assert.deepEqual(f.deliveries,[]);
  await f.reviewDisclosure(decision);
  await waitFor(()=>f.row()?.delivery==='confirmed');
  assert.equal(f.deliveries.length,1);
  assert.equal(f.deliveries[0].text,preview.text);
  await assert.rejects(f.reviewDisclosure(decision),{code:'E_LOCAL_AGENT_DISCLOSURE_EXPIRED'});
});

test('a full result refused or revoked during review never reaches the page',async()=>{
  for(const revoke of [false,true]){
    const f=fixture();
    await f.submit(submit(command({returnMode:'full'})));
    f.receive(packet({output:'unreviewed local text',eventSeq:1}));
    await waitFor(async()=>(await f.recentStatus())[0]?.delivery==='reviewRequired');
    const preview=await f.reviewDisclosure({type:'local-agent.disclosure.read',requestId:id(2)});
    if(revoke)f.disconnected();
    else await f.reviewDisclosure({type:'local-agent.disclosure.decide',requestId:id(2),digest:preview.digest,allow:false});
    await waitFor(()=>f.row()?.delivery==='refused');
    assert.deepEqual(f.deliveries,[]);
  }
});

test('recent status reports an unfinished delivery as unknown after worker restart',async()=>{
  const f=fixture();
  const resume=f.holdDelivery();
  try{
    await f.submit();
    f.receive(packet({summary:'Local completion'}));
    await waitFor(()=>f.deliveries.length===1);
    assert.equal((await f.recentStatus())[0].delivery,'attempted');
    f.restart();
    assert.deepEqual(await f.recentStatus(),[
      {requestId:id(2),status:'completed',eventSeq:2,delivery:'unknown'}]);
    assert.equal(f.deliveries.length,1);
    assert.equal(f.posted.length,1);
  }finally{resume();}
  await waitFor(()=>f.row()?.delivery==='unknown');
  assert.equal(f.row().deliveredMessageId,undefined);
  assert.equal(f.row().repairReceipt,undefined);
});

async function nativeFixture(t){
  const f=fixture();
  const event=()=>{
    const listeners=new Set();
    return {addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn),
      fire:value=>{for(const fn of listeners)fn(value);}};
  };
  const ports=[],hostMessages=[];
  Object.assign(f.api.runtime,{getManifest:()=>({version:'1'}),getURL:path=>'chrome-extension://extension/'+path,
    connectNative(){
      const port={onMessage:event(),onDisconnect:event(),posted:[],disconnects:0,
        postMessage(message){this.posted.push(message);},disconnect(){this.disconnects++;this.onDisconnect.fire();}};
      ports.push(port);return port;
    }});
  f.api.permissions.onRemoved=event();
  f.api.permissions.onAdded=event();
  f.api.storage={local:{get:async()=>({[AGENT_ENABLED_KEY]:true}),set:async()=>{}}};
  const host={registrationId:'registration-1',postMessage:message=>hostMessages.push(message)};
  const sw=createNativeAgentService({api:f.api,storage:f.storage,hostPorts:new Map([['doc',host]])});
  t.after(()=>sw.dispose());
  await sw.ready;
  const settingsSender={id:sender.id,url:f.api.runtime.getURL('native-agent/settings.html'),documentId:'settings'};
  return {f,sw,ports,host,hostMessages,settingsSender};
}

const hello={v:1,kind:'hello',localAgentVersion:LOCAL_AGENT_NATIVE_VERSION,workflowAiVersion:1};
const siteGrant={origins:[origin+'/*']};
const workflowRead=host=>({protocol:'opendesk.workflow-ai.v1',type:'native-agent.ai.request',registrationId:host.registrationId,
  requestId:'workflow-check',clientGeneration:1,method:'ai.capabilities.read',params:{}});
test('site permission removal fences Local Agent on its original Native port and preserves Workflow AI',async t=>{
  const {f,sw,ports,host,hostMessages,settingsSender}=await nativeFixture(t);
  const [original]=ports;
  original.onMessage.fire(hello);
  await f.submit(undefined,sender,{handle:sw.handleLocalAgent});
  assert.deepEqual(original.posted.map(frame=>frame.kind),['welcome','local-agent.request']);
  const recent={type:'local-agent.recent',protocol:AGENT_CONFIG_PROTOCOL};
  assert.deepEqual(await sw.handleSettings(recent,settingsSender),[
    {requestId:id(2),status:'waitingForHost',delivery:'pending'}]);
  await assert.rejects(sw.handleSettings(recent,sender),{code:'E_OWNER'});
  await assert.rejects(sw.handleSettings(recent,{...settingsSender,frameId:1}),{code:'E_OWNER'});
  await assert.rejects(sw.handleSettings({...recent,command:'forbidden'},settingsSender),{code:'E_SCHEMA'});
  const aiRequest=workflowRead(host);
  assert.equal(sw.acceptHostRequest(host,aiRequest),true);
  await drain();
  const aiWire=original.posted[2];
  assert.equal(aiWire?.kind,'ai.request');
  f.api.permissions.onRemoved.fire({origins:['https://chatgpt.com.example/*','https://example.com/*']});
  assert.equal(original.posted.length,3);
  const getFrame=f.api.webNavigation.getFrame;
  const {siteEpoch}=await sw.handleLocalAgent(readEpoch,sender);
  let resumeSource;
  f.api.webNavigation.getFrame=()=>new Promise(resolve=>{resumeSource=resolve;});
  const paused=f.submit({...submit(command({requestId:id(10),taskId:id(11)}),3),siteEpoch},sender,{handle:sw.handleLocalAgent});
  const refused=assert.rejects(paused,{code:'E_LOCAL_AGENT_SOURCE'});
  f.api.webNavigation.getFrame=getFrame;
  // A result already queued for storage at removal cannot reach the page.
  original.onMessage.fire(packet({summary:'private original result'}));
  f.api.permissions.onRemoved.fire({origins:[origin+'/*']});
  f.api.permissions.onRemoved.fire({origins:['<all_urls>']});
  assert.deepEqual(original.posted.slice(3),[{v:1,kind:'local-agent.revoke',protocol}]);
  original.onMessage.fire(packet({summary:'private late result'}));
  const {v,protocol:aiProtocol,requestId,ownerId,registrationId,generation}=aiWire;
  original.onMessage.fire({v,kind:'ai.response',protocol:aiProtocol,requestId,ownerId,registrationId,generation,
    result:{state:'READY'}});
  await drain();
  assert.deepEqual(f.deliveries,[]);
  assert.equal(f.row().status,'outcome_unknown');
  assert.equal(f.row().delivery,'skipped');
  assert.equal(original.disconnects,0);
  assert.equal(ports.length,1);
  assert.equal((await sw.handleSettings({type:'status'},settingsSender)).nativeConnected,true);
  assert.deepEqual(hostMessages.find(message=>message.requestId===aiRequest.requestId)?.result,{state:'READY'});
  f.api.permissions.onAdded.fire({origins:[origin+'/*']});
  await drain();
  assert.equal(original.posted.at(-1).kind,'local-agent.revoke','v7 without the feature stays fenced');
  await assert.rejects(f.submit(undefined,sender,{handle:sw.handleLocalAgent}),{code:'E_LOCAL_AGENT_UNAVAILABLE'});

  // A mixed-version host remains usable for Workflow AI, with Local Agent off.
  original.onDisconnect.fire();
  const discover=()=>sw.handleSettings({type:'status'},settingsSender);
  let status=discover();await drain();
  const legacy=ports.at(-1);
  legacy.onMessage.fire({...hello,localAgentVersion:1});await status;
  assert.equal(legacy.posted[0].localAgentVersion,undefined);
  assert.equal(legacy.posted[0].workflowAiVersion,1);
  await assert.rejects(f.submit(undefined,sender,{handle:sw.handleLocalAgent}),{code:'E_LOCAL_AGENT_UNAVAILABLE'});

  legacy.onDisconnect.fire();
  status=discover();await drain();
  const fresh=ports.at(-1);
  fresh.onMessage.fire(hello);await status;
  resumeSource(await getFrame());await refused;
  assert.equal(f.row(id(10)),undefined);
  assert.equal((await f.submit(undefined,sender,{handle:sw.handleLocalAgent})).duplicate,true);
  await f.submit(submit(command({requestId:id(8),taskId:id(9)}),2),sender,{handle:sw.handleLocalAgent});
  assert.deepEqual(fresh.posted.map(frame=>frame.kind),['welcome','local-agent.request']);
  assert.equal(fresh.posted[1].requestId,id(8));
});

test('only a current same-port regrant ACK and permission read restore admission with a new epoch and connection ID',async t=>{
  const {f,sw,ports,host,hostMessages,settingsSender}=await nativeFixture(t);
  const supportedHello={...hello,localAgentRegrantVersion:1};
  const [original]=ports;
  original.onMessage.fire(supportedHello);
  const read=()=>sw.handleLocalAgent(readEpoch,sender);
  await assert.rejects(sw.handleLocalAgent(readEpoch,{...sender,documentId:'wrong'}),{code:'E_LOCAL_AGENT_SOURCE'});
  await assert.rejects(sw.handleLocalAgent(submit(),sender),{code:'E_LOCAL_AGENT_SCHEMA'});
  const initial=await read();
  await f.submit({...submit(),...initial},sender,{handle:sw.handleLocalAgent});
  const oldConnectionId=f.row().connectionId;
  const remove=()=>{f.revoke();f.api.permissions.onRemoved.fire(siteGrant);};
  const add=()=>{f.grant();f.api.permissions.onAdded.fire(siteGrant);};
  const ack=(requestId,fields={})=>({v:1,kind:'local-agent.regranted',protocol,requestId,...fields});
  const blocked=()=>assert.rejects(read(),{code:'E_LOCAL_AGENT_UNAVAILABLE'});
  remove();
  f.api.permissions.onAdded.fire(siteGrant);
  await drain();
  assert.equal(original.posted.at(-1).kind,'local-agent.revoke','a failed permission read never issues regrant');
  add();await drain();
  const first=original.posted.at(-1);
  assert.deepEqual(first,{v:1,kind:'local-agent.regrant',protocol,requestId:first.requestId});
  assert.match(first.requestId,/^[0-9a-f-]{36}$/);
  f.api.permissions.onAdded.fire(siteGrant);await drain();
  assert.equal(original.posted.at(-1),first,'duplicate additions share the pending request');
  await blocked();
  for(const malformed of [ack(id(33)),ack(first.requestId,{v:2}),ack(first.requestId,{protocol:'other'}),ack(first.requestId,{extra:true})])
    original.onMessage.fire(malformed);
  await blocked();

  const contains=f.api.permissions.contains;
  const permissionRead=Promise.withResolvers();
  f.api.permissions.contains=rule=>rule.origins?permissionRead.promise:contains(rule);
  original.onMessage.fire(ack(first.requestId));
  remove();
  assert.equal(original.posted.at(-1).kind,'local-agent.revoke','removal during an ACK check also revokes the Host');
  f.api.permissions.contains=contains;
  add();await drain();
  const second=original.posted.at(-1);
  assert.equal(second.kind,'local-agent.regrant');
  assert.notEqual(second.requestId,first.requestId);
  permissionRead.resolve(true);await drain();
  original.onMessage.fire(ack(first.requestId));
  await blocked();

  // A loss visible to contains() before Chrome delivers onRemoved must also fence the Host.
  f.revoke();
  original.onMessage.fire(ack(second.requestId));await drain();
  assert.equal(original.posted.at(-1).kind,'local-agent.revoke');
  add();await drain();
  const third=original.posted.at(-1);
  original.onMessage.fire(ack(third.requestId));await drain();
  const fresh=await read();
  assert.notEqual(fresh.siteEpoch,initial.siteEpoch);
  const next=submit(command({requestId:id(8),taskId:id(9)}),2);
  await assert.rejects(f.submit({...next,...initial},sender,{handle:sw.handleLocalAgent}),{code:'E_LOCAL_AGENT_SOURCE'});
  assert.equal(f.row(id(8)),undefined);
  await f.submit({...next,...fresh},sender,{handle:sw.handleLocalAgent});
  assert.notEqual(f.row(id(8)).connectionId,oldConnectionId);
  original.onMessage.fire(packet({summary:'stale output from the pre-revoke generation'}));
  await drain();
  assert.deepEqual(f.deliveries,[]);
  assert.equal(ports.length,1);
  assert.equal(original.disconnects,0);
  const aiRequest=workflowRead(host);
  assert.equal(sw.acceptHostRequest(host,aiRequest),true);
  await drain();
  const {v,kind,method,params,...correlation}=original.posted.at(-1);
  assert.equal(kind,'ai.request');
  original.onMessage.fire({v,kind:'ai.response',...correlation,result:{state:'READY'}});
  await drain();
  assert.deepEqual(hostMessages.find(message=>message.requestId===aiRequest.requestId)?.result,{state:'READY'});

  original.onDisconnect.fire();
  const status=sw.handleSettings({type:'status'},settingsSender);await drain();
  const replacement=ports.at(-1);
  replacement.onMessage.fire(supportedHello);await status;
  remove();add();await drain();
  const replacementRegrant=replacement.posted.at(-1);
  original.onMessage.fire(ack(replacementRegrant.requestId));
  await blocked();
  replacement.onMessage.fire(ack(replacementRegrant.requestId));
  await drain();
  assert.ok((await read()).siteEpoch);
});

test('a fresh site epoch cannot authorize a repair from a receipt confirmed before same-port revocation',async t=>{
  const {f,sw,ports}=await nativeFixture(t);
  const [original]=ports;
  original.onMessage.fire({...hello,localAgentRegrantVersion:1});
  await f.submit(undefined,sender,{handle:sw.handleLocalAgent});
  original.onMessage.fire(packet({summary:'A check failed. Repair it.',repairReceipt}));
  await waitFor(()=>f.row().delivery==='confirmed');
  const previousReceipt={requestId:id(2),digest:await digestUtf8(f.deliveries[0].text.trim())};
  f.api.permissions.onRemoved.fire(siteGrant);
  f.api.permissions.onAdded.fire(siteGrant);
  await drain();
  const {requestId}=original.posted.at(-1);
  original.onMessage.fire({v:1,kind:'local-agent.regranted',protocol,requestId});
  await drain();
  const epoch=await sw.handleLocalAgent(readEpoch,sender);
  const {title,...create}=command();
  const repair={...create,action:'continue',requestId:id(8),taskId:id(9),threadId:id(5),expectedTurnId:id(6)};
  await assert.rejects(f.submit({...submit(repair,2),...epoch,previousReceipt},sender,{handle:sw.handleLocalAgent}),
    {code:'E_LOCAL_AGENT_SOURCE'});
  assert.equal(f.row(repair.requestId),undefined);
  assert.equal(original.posted.at(-1).kind,'local-agent.regrant');
});

test('atomic reservation prevents concurrent duplicates and unknown replay after worker restart',async()=>{
  const f=fixture();f.failPost();
  const results=await Promise.allSettled([f.submit(),f.submit()]);
  assert.equal(results.find(result=>result.status==='rejected').reason.code,'E_LOCAL_AGENT_OUTCOME_UNKNOWN');
  assert.equal(f.posted.length,1);
  assert.equal(f.row().status,'outcome_unknown');
  f.restart();assert.equal((await f.submit()).duplicate,true);
  await assert.rejects(f.submit(submit(command({requestId:id(8),taskId:id(9)}))),{code:'E_LOCAL_AGENT_TURN_USED'});
  await assert.rejects(f.submit(submit(command({requestId:id(8)}),2)),{code:'E_LOCAL_AGENT_CONFLICT'});
  const {title,prompt,...create}=command();
  await assert.rejects(f.submit(submit({...create,action:'status',requestId:id(9)},2)),{code:'E_LOCAL_AGENT_OUTCOME_UNKNOWN'});
  assert.deepEqual(f.posted.map(row=>row.action),['create','status']);
  assert.equal(f.posted[1].taskId,id(3));assert.ok(!Object.hasOwn(f.posted[1],'threadId'));
});

test('terminal delivery is one-shot, exact-document and scoped to mode',async()=>{
  const f=fixture();await f.submit();
  f.receive(packet({status:'running',eventSeq:1}));
  f.receive(packet({taskId:id(8),eventSeq:3}));
  f.receive(packet({summary:'Safe summary',output:'PRIVATE OUTPUT',events:[{path:'/private'}]}));
  f.receive(packet({summary:'late duplication'}));
  await waitFor(()=>f.row().delivery==='confirmed');
  assert.equal(f.row().status,'completed');assert.equal(f.row().delivery,'confirmed');
  assert.equal(f.deliveries.length,1);
  const {taskId,threadId,turnId,status,summary}=JSON.parse(f.deliveries[0].text.slice(prefix.length));
  assert.deepEqual({taskId,threadId,turnId,status,summary},
    {taskId:id(3),threadId:id(5),turnId:id(6),status:'completed',summary:'Safe summary'});
  assert.doesNotMatch(f.deliveries[0].text,/PRIVATE OUTPUT|\/private/);
  for(const [mode,invalidate] of [['none',()=>{}],['full',f=>f.stale()],['full',f=>f.revokeNative()],['full',f=>f.disconnected()]]){
    const g=fixture();await g.submit(submit(command({returnMode:mode})));
    invalidate(g);g.receive(packet());await drain();await drain();assert.equal(g.deliveries.length,0);
  }
});

test('only a confirmed original receipt authorizes an automatic repair on the original thread',async()=>{
  const f=fixture();await f.submit();
  f.receive(packet({summary:'A check failed. Repair it.',repairReceipt}));
  await waitFor(()=>f.row().delivery==='confirmed');
  const prev={requestId:id(2),digest:await digestUtf8(f.deliveries[0].text.trim())};
  const {title,...create}=command();
  const repair={...create,action:'continue',requestId:id(8),taskId:id(9),threadId:id(5),expectedTurnId:id(6)};
  await assert.rejects(f.submit({...submit({...repair,threadId:id(11)},2),previousReceipt:prev}),{code:'E_LOCAL_AGENT_SOURCE'});
  await assert.rejects(f.submit({...submit(repair,2),previousReceipt:{...prev,digest:'b'.repeat(64)}}),{code:'E_LOCAL_AGENT_SOURCE'});
  await assert.rejects(f.submit({...submit(repair,3),previousReceipt:prev}),{code:'E_LOCAL_AGENT_SOURCE'});
  await assert.rejects(f.submit({...submit({...repair,returnMode:'full'},2),previousReceipt:prev}),{code:'E_LOCAL_AGENT_SOURCE'});
  await f.submit({...submit(repair,2),previousReceipt:prev});
  const forwarded=f.posted.find(message=>message.requestId===repair.requestId);
  assert.equal(forwarded.threadId,id(5));assert.equal(forwarded.expectedTurnId,id(6));
  assert.equal(Object.hasOwn(forwarded,'previousReceipt'),false);
  assert.equal(forwarded.previousRequestId,prev.requestId);
  assert.equal(forwarded.repairReceipt,repairReceipt);
  assert.equal(JSON.parse(f.deliveries[0].text.slice(prefix.length)).automaticRepairAvailable,true);
  assert.equal(f.deliveries[0].text.includes(repairReceipt),false);
});

test('a confirmed conversation receipt without a live Host receipt requires a separately reviewed continuation',async()=>{
  const f=fixture();await f.submit();
  f.receive(packet({summary:'A check failed. Repair it.'}));
  await waitFor(()=>f.row().delivery==='confirmed');
  assert.equal(JSON.parse(f.deliveries[0].text.slice(prefix.length)).automaticRepairAvailable,undefined);
  const previousReceipt={requestId:id(2),digest:await digestUtf8(f.deliveries[0].text.trim())};
  const {title,...create}=command();
  const continuation={...create,action:'continue',requestId:id(8),taskId:id(9),threadId:id(5),expectedTurnId:id(6)};
  await assert.rejects(f.submit({...submit(continuation,2),previousReceipt}),{code:'E_LOCAL_AGENT_SOURCE'});
  assert.equal(f.posted.length,1);
  await f.submit(submit(continuation,3));
  assert.equal(Object.hasOwn(f.posted[1],'repairReceipt'),false);
});

test('a fast repair waits for the durable receipt without reserving or resending the mutation',async()=>{
  const f=fixture();await f.submit();
  const release=f.holdDelivery();
  f.receive(packet({summary:'The first check failed.',repairReceipt}));
  await waitFor(()=>f.deliveries.length===1);
  const previousReceipt={requestId:id(2),digest:await digestUtf8(f.deliveries[0].text.trim())};
  const {title,...create}=command();
  const repair={...create,action:'continue',requestId:id(8),taskId:id(9),threadId:id(5),expectedTurnId:id(6)};
  const result=f.submit({...submit(repair,2),previousReceipt}).then(data=>({data}),error=>({error}));
  try{
    assert.equal(await Promise.race([result,new Promise(resolve=>setTimeout(()=>resolve(null),50))]),null);
    assert.equal(f.row().delivery,'attempted');
    assert.equal(f.row(repair.requestId),undefined);
    assert.equal(f.posted.length,1);
  }finally{release();}
  assert.equal((await result).data?.delivery,'pending');
  assert.equal(f.row().delivery,'confirmed');
  assert.equal(f.posted.length,2);
  assert.equal(f.posted[1].previousRequestId,previousReceipt.requestId);
  assert.equal(f.posted[1].repairReceipt,repairReceipt);
});

test('a confirmed read-only status receipt cannot serve as repair provenance',async()=>{
  const f=fixture();
  const {title,prompt,...common}=command();
  await f.submit(submit({...common,action:'status'}));
  f.receive(packet({summary:'The first check failed.'},{kind:'local-agent.response'}));
  await waitFor(()=>f.row().delivery==='confirmed');
  const previousReceipt={requestId:id(2),digest:await digestUtf8(f.deliveries[0].text.trim())};
  const repair={...common,action:'continue',prompt,requestId:id(8),taskId:id(9),threadId:id(5),expectedTurnId:id(6)};
  await assert.rejects(f.submit({...submit(repair,2),previousReceipt}),{code:'E_LOCAL_AGENT_SOURCE'});
  assert.equal(f.row(repair.requestId),undefined);
  assert.equal(f.posted.length,1);
});

test('a reload or another tab showing the original echo needs a fresh command review',async()=>{
  const f=fixture();await f.submit();
  f.receive(packet({summary:'The first check failed.',repairReceipt}));
  await waitFor(()=>f.row().delivery==='confirmed');
  const previousReceipt={requestId:id(2),digest:await digestUtf8(f.deliveries[0].text.trim())};
  const {title,...create}=command();
  const repair={...create,action:'continue',requestId:id(8),taskId:id(9),threadId:id(5),expectedTurnId:id(6)};
  for(const from of [{...sender,documentId:'reloaded'},{...sender,documentId:'another-tab',tab:{id:8}}]){
    f.moveDocument(from);
    await assert.rejects(f.submit({...submit(repair,2),previousReceipt},from),{code:'E_LOCAL_AGENT_SOURCE'});
  }
  assert.equal(f.row(repair.requestId),undefined);
  assert.equal(f.posted.length,1);
});

test('a replacement Native port cannot return or replay the original in-flight operation',async()=>{
  const f=fixture();await f.submit();
  f.receive(packet({status:'running',eventSeq:1}));await drain();
  assert.equal(f.row().status,'running');
  f.restart();
  f.receive(packet({summary:'Old connection'}));await drain();
  assert.equal(f.deliveries.length,0);
  assert.equal((await f.submit()).status,'outcome_unknown');
  assert.equal(f.row().status,'outcome_unknown');assert.equal(f.posted.length,1);
});

test('a lost page receipt keeps a completed run fenced against delivery replay',async()=>{
  const f=fixture();await f.submit();f.loseDeliveryReceipt();
  f.receive(packet({summary:'Completed',repairReceipt}));await waitFor(()=>f.row().delivery==='unknown');
  assert.equal(f.row().status,'completed');assert.equal(f.row().delivery,'unknown');
  assert.equal(f.row().repairReceipt,undefined);
  f.receive(packet({summary:'Repeated result',eventSeq:3}));await drain();
  f.restart();assert.equal((await f.submit()).delivery,'unknown');
  assert.equal(f.posted.length,1);assert.equal(f.deliveries.length,1);
});

test('development reload waits for an admitted turn until terminal persistence or Native disconnect',async()=>{
  let pending=0;
  const development={nativeStarted(){pending++;return ()=>pending--;}};
  const {prompt,title,...base}=command({returnMode:'none'});
  for(const disconnect of [false,true]){
    const f=fixture(development);
    await f.submit(submit({...base,prompt,title}));
    assert.equal(pending,1);
    f.receive(packet({status:'running',eventSeq:1}));
    await waitFor(()=>f.row().status==='running'&&pending===1);
    if(disconnect)f.disconnected();else f.receive(packet());
    await waitFor(()=>pending===0);
  }
});

test('control and status receipts have a deadline without converting a confirmed capacity refusal into uncertainty',async()=>{
  const {title,prompt,...base}=command({returnMode:'none'});
  const interrupt={...base,action:'interrupt',threadId:id(5),expectedTurnId:id(6)};
  const status={...base,action:'status'};
  const refused=fixture();
  await refused.submit(submit(interrupt));
  refused.receive({v:1,kind:'local-agent.response',protocol,requestId:base.requestId,
    error:{code:'E_LIMIT',message:'Queue is full.',outcome:'NOT_DISPATCHED'}});
  await waitFor(()=>refused.row().settled);
  assert.deepEqual(await refused.recentStatus(),[{requestId:base.requestId,status:'capacity',delivery:'skipped'}]);

  for(const [request,disconnect] of [[interrupt,false],[status,true]]){
    let pending=0;
    const f=fixture({nativeStarted(){pending++;return ()=>pending--;}},undefined,20);
    await f.submit(submit(request));
    assert.equal(pending,1);
    if(disconnect)f.disconnected();
    await waitFor(()=>f.row().settled&&pending===0);
    assert.deepEqual(await f.recentStatus(),[{requestId:base.requestId,status:'outcome_unknown',delivery:'skipped'}]);
    assert.equal(f.posted.length,1);
    assert.equal(f.deliveries.length,0);
  }
});

test('a dropped terminal event is recovered by a private status read and settles the original request once',async()=>{
  let pending=0;
  const f=fixture({nativeStarted(){pending++;return ()=>pending--;}},25);
  await f.submit();
  f.receive(packet({status:'running',eventSeq:1}));
  const probe=await waitFor(()=>f.posted.find(row=>row.action==='status'));
  assert.notEqual(probe.requestId,id(2));
  assert.deepEqual(probe,{v:1,kind:'local-agent.request',protocol,requestId:probe.requestId,action:'status',agent:'codex',
    taskId:id(3),workspaceId:'workspace-'+id(4),conversationId:id(1),returnMode:'summary'});
  f.receive(packet({summary:'Recovered terminal result'},{kind:'local-agent.response',requestId:probe.requestId}));
  await waitFor(()=>f.row().delivery==='confirmed'&&pending===0);
  f.receive(packet({summary:'Delayed duplicate'}));
  await drain();
  assert.equal(f.deliveries.length,1);
  assert.equal(f.deliveries[0].requestId,id(2));
  assert.match(f.deliveries[0].text,/Recovered terminal result/);
  assert.deepEqual(f.posted.map(row=>row.action),['create','status']);
});

test('a denied recovery read releases development while retaining the original unknown outcome',async()=>{
  let pending=0;
  const f=fixture({nativeStarted(){pending++;return ()=>pending--;}},25);
  await f.submit();
  f.receive(packet({status:'running',eventSeq:1}));
  const probe=await waitFor(()=>f.posted.find(row=>row.action==='status'));
  f.receive({v:1,kind:'local-agent.response',protocol,requestId:probe.requestId,
    error:{code:'E_LOCAL_AGENT_AUTHORIZATION',message:'Private details'}});
  await waitFor(()=>f.row().settled&&pending===0);
  assert.equal(f.row().status,'outcome_unknown');
  assert.equal(f.row().delivery,'skipped');
  assert.deepEqual(f.deliveries,[]);
  assert.deepEqual(f.posted.map(row=>row.action),['create','status']);
});

test('Desktop controls use the active task and status replies report in-flight runs',async()=>{
  const f=fixture();await f.submit();
  const {title,prompt,...base}=command();
  await f.submit(submit({...base,action:'status',requestId:id(8)},2));
  f.receive(packet({status:'running'},{requestId:id(8),kind:'local-agent.response'}));
  await f.submit(submit({...base,action:'steer',requestId:id(9),threadId:id(5),expectedTurnId:id(6),prompt},3));
  f.receive(packet({status:'steered',turnId:id(10)},{requestId:id(9),kind:'local-agent.response'}));
  await drain();assert.equal(f.row(id(9)).status,'outcome_unknown');
  f.receive(packet({status:'steered'},{requestId:id(9),kind:'local-agent.response'}));
  await drain();assert.equal(f.row(id(9)).status,'steered');
  await waitFor(()=>f.row(id(8)).delivery==='confirmed');
  assert.deepEqual(f.posted.map(row=>row.taskId),[id(3),id(3),id(3)]);
});

test('a terminal fork reference does not consume the same-sequence result push',async()=>{
  const f=fixture();
  const {title,prompt,...base}=command();
  await f.submit(submit({...base,action:'fork',threadId:id(19),expectedTurnId:id(20),returnMode:'full'}));
  f.receive(packet({summary:'A compact reference.'}, {kind:'local-agent.response'}));
  await drain();assert.equal(f.row().status,'completed');assert.equal(f.deliveries.length,0);
  f.receive(packet({summary:'Codex created the branch.',output:'Full result.',observedCommandExitCodes:[0]}));
  await waitFor(async()=>(await f.recentStatus())[0]?.delivery==='reviewRequired');
  const preview=await f.reviewDisclosure({type:'local-agent.disclosure.read',requestId:id(2)});
  await f.reviewDisclosure({type:'local-agent.disclosure.decide',requestId:id(2),digest:preview.digest,allow:true});
  await waitFor(()=>f.row().delivery==='confirmed');
  const result=JSON.parse(f.deliveries[0].text.slice(prefix.length));
  assert.equal(result.output,'Full result.');
  assert.deepEqual(result.observedCommandExitCodes,[0]);
});

test('unknown is durable and suppresses automatic return, and full receipts are safely bounded',async()=>{
  const {result,...errorPacket}=packet({}, {kind:'local-agent.response'});
  for(const unknown of [packet({status:'unknown'}),{...errorPacket,error:{code:'E_DESKTOP',message:'private',outcome:'unknown'}}]){
    const f=fixture();await f.submit();f.receive(unknown);await drain();await drain();
    assert.equal(f.row().status,'outcome_unknown');assert.equal(f.row().delivery,'skipped');assert.equal(f.deliveries.length,0);
    f.restart();await f.submit();assert.equal(f.posted.length,1);
  }
  const large=packet({output:'<x>[link](https://test)🙂'.repeat(800)});
  const receipt=formatLocalAgentReceipt(command({returnMode:'full'}),readLocalAgentPacket(large));
  assert.ok(Buffer.byteLength(receipt)<=8192);
  assert.equal(JSON.parse(receipt.slice(prefix.length)).truncated,true);
  assert.doesNotMatch(receipt,/<x>|\[link\]/);
  assert.equal(readLocalAgentPacket(packet({output:'x'.repeat(48*1024)})),null);
});

test('a confirmed ChatGPT receipt includes bounded Host-observed exit codes without command data',async()=>{
  const f=fixture();await f.submit();
  const result={summary:'Codex completed the turn.',observedCommandExitCodes:[1,0],
    events:[{exitCode:0,command:'private command',path:'private path'}]};
  f.receive(packet(result));
  await waitFor(()=>f.row().delivery==='confirmed');
  const {text}=f.deliveries[0];
  assert.deepEqual(JSON.parse(text.slice(prefix.length)).observedCommandExitCodes,[1,0]);
  assert.doesNotMatch(text,/private command|private path/);
  for(const invalid of [[256],['0'],Array(13).fill(0)])
    assert.equal(readLocalAgentPacket(packet({...result,observedCommandExitCodes:invalid})),null);
  assert.equal(JSON.parse(formatLocalAgentReceipt(command({returnMode:'none'}),
    readLocalAgentPacket(packet(result))).slice(prefix.length)).observedCommandExitCodes,undefined);
});

async function pageFixture(t,{state='complete',userText='Run Codex in this workspace',deliveryCheck=()=>true,
  progress=()=>({status:'waitingForHost',delivery:'pending',finished:true}),confirm=true,gesture=true,initialEpoch=id(30),
  url=sender.url,initialCommand=command(),showHistory=true}={}){
  const {window:win}=new JSDOM('<main><div data-message-author-role="user" data-message-id="user-message-1"></div>'+
    '<article><div data-message-author-role="assistant"><pre><code></code></pre></div></article></main>'+
    '<form><textarea id="prompt-textarea"></textarea><button type="button" data-testid="send-button"></button></form>',{url});
  t.after(()=>{win.dispatchEvent(new win.Event('pagehide'));win.close();});
  const doc=win.document,editor=doc.querySelector('textarea'),button=doc.querySelector('button');
  const main=doc.querySelector('main'),turn=doc.querySelector('article'),code=doc.querySelector('code');
  let statusRoot;
  const attachShadow=win.HTMLElement.prototype.attachShadow;
  win.HTMLElement.prototype.attachShadow=function(init){statusRoot=attachShadow.call(this,init);return statusRoot;};
  const history=doc.createDocumentFragment();history.append(...main.childNodes);
  turn.setAttribute('data-talvt-turn-state',state);
  code.textContent=JSON.stringify(initialCommand);
  history.querySelector('[data-message-author-role="user"]').textContent=userText;
  editor.getClientRects=button.getClientRects=()=>[{}];
  let listener,admitted,composerGesture,focusGesture,clicks=0,writes=0,siteEpoch=initialEpoch;
  const addListener=doc.addEventListener.bind(doc);
  doc.addEventListener=(type,fn,...args)=>{
    if(type==='click'&&args[0]===true)composerGesture=fn;
    if(type==='focusin'&&args[0]===true)focusGesture=fn;
    addListener(type,fn,...args);
  };
  const submitted=[];
  const firstSubmit=new Promise(resolve=>{admitted=resolve;});
  doc.execCommand=(cmd,_unused,text)=>{writes++;editor.value=cmd==='delete'?'':text;return true;};
  button.addEventListener('click',()=>{
    clicks++;
    if(confirm){
      const user=doc.createElement('div');
      user.setAttribute('data-message-author-role','user');user.setAttribute('data-message-id','user-message-2');
      user.textContent=editor.value;doc.querySelector('main').append(user);editor.value='';
    }
  });
  const api={runtime:{id:'extension',getURL:path=>'chrome-extension://extension/'+path,
    onMessage:{addListener:fn=>{listener=fn;}},sendMessage:async message=>{
      if(message.type==='submit'){submitted.push(message);admitted(message);}
      else if(message.type==='progress')return {ok:true,data:progress()};
      else if(message.type==='site-epoch')return {ok:true,data:{siteEpoch}};
      else return {ok:true,data:{allowed:deliveryCheck()}};
      return {ok:true};
    }}};
  const context=createContext({location:win.location,document:doc,crypto,TextEncoder,getComputedStyle:win.getComputedStyle.bind(win)});
  const readPage=runInContext('('+inspectChatGPTEditsOnPage.toString()+')',context);
  const navigation=new win.EventTarget();
  Object.defineProperty(win,'navigation',{value:navigation});
  initLocalAgentChatGPTPage({api,win,doc,readPage,claimComposer:claimChatGPTBridgeComposer,
    prepareDraft:prepareChatGPTBridgeDraft,delay:async()=>{},progressPollMs:20});
  await drain();
  function sendGesture(text=userText){
    editor.value=text;
    composerGesture({type:'click',button:0,target:button,isTrusted:true});
    editor.value='';
  }
  if(gesture)sendGesture();
  if(showHistory)main.append(history);
  function navigate(url,navigationType='push'){
    const event=new win.Event('navigate');
    event.destination={url,sameDocument:true};event.navigationType=navigationType;
    navigation.dispatchEvent(event);
    win.history.pushState({},'',url);
    navigation.dispatchEvent(new win.Event('currententrychange'));
  }
  const dispatch=(message,from={id:api.runtime.id,url:api.runtime.getURL('sw.js')})=>new Promise(resolve=>{
    const pending=listener({protocol:browserProtocol,...message},from,resolve);
    if(!pending)resolve();
  });
  const deliver=async(text=prefix+'{"status":"completed"}')=>{
    const {witness}=await firstSubmit;
    return dispatch({type:'deliver',witness,requestId:id(2),status:'completed',text});
  };
  return {win,doc,turn,editor,code,history,main,navigate,submitted,firstSubmit,dispatch,deliver,sendGesture,clicks:()=>clicks,writes:()=>writes,
    setEpoch(value){siteEpoch=value;},refreshEpoch(){focusGesture({isTrusted:true});return drain();},
    visibleProgress:()=>statusRoot?.host.isConnected&&statusRoot.querySelector('[role="status"]').textContent};
}

test('one first send follows its observed user to the formal ChatGPT conversation and submits only the one-way create',async t=>{
  const first=command({returnMode:'none'});
  const f=await pageFixture(t,{url:origin+'/',initialCommand:first,showHistory:false});
  f.navigate(origin+'/c/local-chatgpt%3A'+id(31));
  f.main.append(f.history);
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.deepEqual(f.submitted,[]);
  f.navigate(sender.url,'replace');
  const submitted=await f.firstSubmit;
  assert.equal(submitted.command,JSON.stringify(first));
  assert.equal(submitted.turnId,'user-message-1');
  assert.equal(submitted.siteEpoch,id(30));
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.equal(f.submitted.length,1);
});

test('first send never adopts loaded history, a changed permission epoch or a return-to-web command',async t=>{
  for(const reason of ['history','epoch','traverse','return-mode']){
    const f=await pageFixture(t,{url:origin+'/',initialCommand:command({returnMode:reason==='return-mode'?'summary':'none'}),
      gesture:reason!=='history',showHistory:false});
    f.navigate(origin+'/c/local-chatgpt%3A'+id(31));
    f.main.append(f.history);
    if(reason==='epoch')f.setEpoch(id(32));
    f.navigate(sender.url,reason==='traverse'?'traverse':'replace');
    await new Promise(resolve=>setTimeout(resolve,350));
    assert.deepEqual(f.submitted,[],reason);
  }
});

test('the bound ChatGPT document shows local progress without changing the composer',async t=>{
  let status='running';
  const f=await pageFixture(t,{progress:()=>({status,delivery:'skipped',finished:status!=='running'})});
  await f.firstSubmit;
  await waitFor(()=>f.visibleProgress()?.includes('Running'));
  status='repairReviewRequired';
  await waitFor(()=>f.visibleProgress()?.includes('approve its exact command'));
  assert.equal(f.editor.value,'');
  assert.equal(f.writes(),0);
  f.win.history.pushState({},'',origin+'/c/'+id(13));
  f.win.dispatchEvent(new f.win.Event('popstate'));
  assert.equal(f.visibleProgress(),false);
});

test('fixed ChatGPT observer waits for the latest settled DOM reply and submits only once',async t=>{
  const f=await pageFixture(t,{state:'streaming'});
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.deepEqual(f.submitted,[]);
  f.turn.setAttribute('data-talvt-turn-state','complete');
  const observed=await f.firstSubmit;
  assert.equal(observed.turnId,'user-message-1');
  assert.equal(observed.command,JSON.stringify(command()));
  const proof={type:'prove',requestId:id(2),witness:observed.witness};
  assert.equal((await f.dispatch(proof)).witness,observed.witness);
  assert.equal(await f.dispatch(proof,{id:'extension',url:'chrome-extension://extension/sidepanel.html'}),undefined);
  f.code.textContent+=' ';
  assert.equal(await f.dispatch(proof),undefined,'revision of the original reply revokes its proof');
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.equal(f.submitted.length,1);
});

test('a reply to a returned Desktop receipt cannot trigger another command',async t=>{
  const f=await pageFixture(t,{userText:prefix+JSON.stringify({protocol:'opendesk.local-agent.result.v1',
    status:'completed',requestId:id(30),automaticRepairAvailable:true})});
  const {title,...base}=command();
  f.code.textContent=JSON.stringify({...base,action:'continue',threadId:id(5),expectedTurnId:id(6)});
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.deepEqual(f.submitted,[]);
});

test('hydrated history and stale DOM after SPA navigation cannot create new source witnesses',async t=>{
  const initial=await pageFixture(t,{gesture:false});
  const leaving=await pageFixture(t,{state:'streaming'});
  leaving.win.history.pushState({},'',origin+'/c/'+id(13));
  leaving.win.dispatchEvent(new leaving.win.Event('popstate'));
  leaving.turn.setAttribute('data-talvt-turn-state','complete');
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.deepEqual(initial.submitted,[]);
  assert.deepEqual(leaving.submitted,[]);
});

test('an old gesture or a first read triggered by the gesture cannot adopt a regranted epoch',async t=>{
  const old=await pageFixture(t,{state:'streaming'});
  old.setEpoch(id(31));
  await old.refreshEpoch();
  old.turn.setAttribute('data-talvt-turn-state','complete');
  const missing=await pageFixture(t,{initialEpoch:null,gesture:false});
  missing.setEpoch(id(31));
  missing.sendGesture();
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.deepEqual(old.submitted,[]);
  assert.deepEqual(missing.submitted,[]);

  old.sendGesture('Fresh user request');
  const user=old.doc.createElement('div');
  user.setAttribute('data-message-author-role','user');
  user.setAttribute('data-message-id','user-message-2');
  user.textContent='Fresh user request';
  const reply=old.turn.cloneNode(true);
  reply.querySelector('code').textContent=JSON.stringify(command({requestId:id(12),taskId:id(13)}));
  old.doc.querySelector('main').append(user,reply);
  const submitted=await old.firstSubmit;
  assert.equal(submitted.siteEpoch,id(31));
  assert.equal(submitted.turnId,'user-message-2');
});

test('a confirmed exact local receipt can witness one repair without a new native user gesture',async t=>{
  const f=await pageFixture(t);
  const receipt=prefix+JSON.stringify({protocol:'opendesk.local-agent.result.v1',status:'completed',
    requestId:id(2),automaticRepairAvailable:true});
  assert.deepEqual(await f.deliver(receipt),{sent:true,userObserved:true,messageId:'user-message-2'});
  const repair=f.turn.cloneNode(true);
  const {title,...base}=command({requestId:id(12),taskId:id(13)});
  repair.querySelector('code').textContent=JSON.stringify({...base,action:'continue',threadId:id(5),expectedTurnId:id(6)});
  f.doc.querySelector('main').append(repair);
  await waitFor(()=>f.submitted.length===2);
  assert.equal(f.submitted[1].turnId,'user-message-2');
  assert.deepEqual(f.submitted[1].previousReceipt,{requestId:id(2),digest:await digestUtf8(receipt)});
  repair.querySelector('code').textContent=JSON.stringify({...base,requestId:id(15),action:'continue',threadId:id(5),expectedTurnId:id(6)});
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.equal(f.submitted.length,2);
});

test('a confirmed receipt and its old source proof retire when the page learns the regranted epoch',async t=>{
  const f=await pageFixture(t);
  const {witness}=await f.firstSubmit;
  const receipt=prefix+JSON.stringify({protocol:'opendesk.local-agent.result.v1',status:'completed',
    requestId:id(2),automaticRepairAvailable:true});
  assert.equal((await f.deliver(receipt)).sent,true);
  f.setEpoch(id(31));
  await f.refreshEpoch();
  assert.equal(await f.dispatch({type:'prove',requestId:id(2),witness}),undefined);
  const repair=f.turn.cloneNode(true);
  const {title,...base}=command({requestId:id(12),taskId:id(13)});
  repair.querySelector('code').textContent=JSON.stringify({...base,action:'continue',threadId:id(5),expectedTurnId:id(6)});
  f.doc.querySelector('main').append(repair);
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.equal(f.submitted.length,1);
});

for(const [kind,body] of [['prose','No repair is needed.'],['oversized','x'.repeat(400*1024+1)]]){
  test(`a completed ${kind} reply consumes automatic repair before a regenerated command appears`,async t=>{
    const f=await pageFixture(t);
    const receipt=prefix+JSON.stringify({protocol:'opendesk.local-agent.result.v1',status:'completed',
      requestId:id(2),automaticRepairAvailable:true});
    await f.deliver(receipt);
    const reply=f.turn.cloneNode(true);
    reply.querySelector('code').textContent=body;
    f.doc.querySelector('main').append(reply);
    await new Promise(resolve=>setTimeout(resolve,350));
    const {title,...base}=command({requestId:id(12),taskId:id(13)});
    reply.querySelector('code').textContent=JSON.stringify({...base,action:'continue',threadId:id(5),expectedTurnId:id(6)});
    await new Promise(resolve=>setTimeout(resolve,350));
    assert.equal(f.submitted.length,1);
  });
}

test('multiple code blocks and a later unanswered user turn keep a command unsubmitted',async t=>{
  const f=await pageFixture(t);
  const duplicate=f.code.parentElement.cloneNode(true);
  f.code.parentElement.after(duplicate);
  const user=f.doc.createElement('div');
  user.setAttribute('data-message-author-role','user');user.setAttribute('data-message-id','user-message-2');
  user.textContent='A different request';
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.deepEqual(f.submitted,[]);
  duplicate.remove();f.turn.after(user);
  await new Promise(resolve=>setTimeout(resolve,350));
  assert.deepEqual(f.submitted,[]);
});

test('fixed composer leaves drafts untouched and refuses changed turns and SPA leave-and-return',async t=>{
  for(const change of [f=>{f.editor.value='human draft';},f=>{
    f.editor.addEventListener('focus',()=>{f.editor.value='draft restored on focus';});
  },f=>{f.code.textContent+=' ';},f=>{
    f.win.history.pushState({},'',origin+'/c/'+id(13));
    f.win.dispatchEvent(new f.win.Event('popstate'));
    f.win.history.pushState({},'',sender.url);
  }]){
    const f=await pageFixture(t);await f.firstSubmit;change(f);
    assert.deepEqual(await f.deliver(),{refused:true});
    assert.equal(f.writes(),0);assert.equal(f.clicks(),0);
  }
});

test('a restored assistant turn and a form-less conversation composer cannot receive an automatic send',async t=>{
  const stale=await pageFixture(t);await stale.firstSubmit;
  const original=stale.code.textContent;
  stale.code.textContent='Revised assistant turn';
  await new Promise(resolve=>setTimeout(resolve,350));
  stale.code.textContent=original;
  assert.deepEqual(await stale.deliver(),{refused:true});
  assert.equal(stale.writes(),0);assert.equal(stale.clicks(),0);

  const unbound=await pageFixture(t);await unbound.firstSubmit;
  const form=unbound.doc.querySelector('form');
  const editor=unbound.doc.createElement('div');
  editor.setAttribute('role','textbox');editor.setAttribute('contenteditable','true');
  form.replaceWith(editor,form.querySelector('button'));
  assert.deepEqual(await unbound.deliver(),{refused:true});
  assert.equal(unbound.writes(),0);assert.equal(unbound.clicks(),0);
});

test('the native composer sends once, distinguishes ambiguous delivery, and rechecks permission before click',async t=>{
  for(const [confirm,permission,expected,writes,clicks] of [
    [true,()=>true,{sent:true,userObserved:true,messageId:'user-message-2'},1,1],
    [false,()=>true,{unknown:true},1,1],
    [true,(()=>{let checks=0;return ()=>++checks===1;})(),{unknown:true},2,0]
  ]){
    const f=await pageFixture(t,{confirm,deliveryCheck:permission});
    assert.deepEqual(await f.deliver(),expected);
    assert.deepEqual(await f.deliver(),{refused:true});
    assert.equal(f.writes(),writes);assert.equal(f.clicks(),clicks);
    if(clicks===0){
      assert.equal(f.editor.value,'');
      assert.equal(f.editor.form.hasAttribute('data-opendesk-composer-owner'),false);
    }
  }
});

test('a grant loss never clears a draft changed by a separate edit',async t=>{
  let checks=0;
  const f=await pageFixture(t,{deliveryCheck(){
    if(++checks===1)return true;
    f.editor.value='New draft';
    return false;
  }});
  assert.deepEqual(await f.deliver(),{unknown:true});
  assert.equal(f.editor.value,'New draft');
  assert.equal(f.writes(),1);assert.equal(f.clicks(),0);
});

test('a cancelled delivery cleans its exact unsent receipt when focus returns',async t=>{
  let checks=0;
  const f=await pageFixture(t,{deliveryCheck(){
    if(++checks===1)return true;
    f.editor.blur();
    return false;
  }});
  assert.deepEqual(await f.deliver(),{unknown:true});
  assert.equal(f.clicks(),0);
  assert.notEqual(f.doc.activeElement,f.editor);
  assert.ok(f.editor.value.startsWith(prefix));
  f.editor.focus();
  await drain();
  assert.equal(f.editor.value,'');
  assert.equal(f.editor.form.hasAttribute('data-opendesk-composer-owner'),false);
});
