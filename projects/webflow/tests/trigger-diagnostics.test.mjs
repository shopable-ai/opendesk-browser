import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {diagnosticCode,createChatGPTTriggerObservations,createChatGPTTriggerDiagnosticReader,createWebFlowDiagnosticsHost,readDiagnosticController,projectDiagnosticRequest,
  DIAGNOSTIC_EVENT_MS} from '../trusted/chatgpt-trigger-diagnostics.js';

const source={tabId:4,documentId:'fixed-doc',url:'https://chatgpt.com/c/01234567-89ab-cdef-0123-456789abcdef'};
const scopeB={...source,url:'https://chatgpt.com/c/01234567-89ab-cdef-0123-456789abcdee'};
const correlation=()=>({roundKey:randomUUID(),attemptKey:randomUUID()});

test('UI14 keeps simultaneous document observations in arrival order when the first scope digest finishes last',async t=>{
  const observations=createChatGPTTriggerObservations(),attempt=correlation();
  const digest=crypto.subtle.digest.bind(crypto.subtle);
  const first=Promise.withResolvers();
  let delayed=true;
  t.mock.method(crypto.subtle,'digest',async(...args)=>{
    if(delayed){delayed=false;await first.promise;}
    return digest(...args);
  });
  const witness=observations.page(source,{...attempt,stage:'witness',status:'witnessed'});
  const waiting=observations.page(source,{...attempt,stage:'reply',status:'waiting'});
  const protocol=observations.page(source,{...attempt,stage:'protocol',status:'recognized'});
  await digest('SHA-256',new Uint8Array());
  first.resolve();
  await Promise.all([witness,waiting,protocol]);
  const {events}=await observations.read(source,[]);
  assert.deepEqual(events.map(event=>event.stage),['witness','reply','protocol']);
});

test('fixed page, trusted ingress and Ledger correlate through a source-local projection without candidate bytes',async()=>{
  const observations=createChatGPTTriggerObservations(),attempt=correlation(),requestId=randomUUID();
  const diagnosticLink=observations.link(attempt);
  assert.match(diagnosticLink.candidateAlias,/^[0-9a-f]{32}$/);
  await observations.page(source,{...attempt,stage:'protocol',status:'recognized',candidateId:'candidate-should-not-leak'});
  await observations.page(source,{...attempt,stage:'delivery',status:'attempted'});
  await observations.receipt(source,attempt,'receive','received');
  await observations.receipt(source,attempt,'parse','confirmed');
  await observations.receipt(source,attempt,'registration','confirmed');
  await observations.receipt(source,attempt,'match','confirmed',undefined,{match:{taskId:'baidu.search.top3',taskVersion:'1.1.6'}});
  await observations.receipt(source,attempt,'admission','pending');
  await observations.receipt(source,attempt,'dispatch','unknown','E_WEB_TASK_RUNNER_UNAVAILABLE');
  await observations.page(source,{...attempt,stage:'delivery',status:'ack-unknown'});
  const trusted=await observations.read(source,[{requestId,diagnosticLink,candidate:{text:'private'}}]);
  assert.deepEqual(trusted.events.map(({stage,status})=>[stage,status]),[
    ['protocol','recognized'],['send','attempted'],['receive','received'],['parse','confirmed'],['registration','confirmed'],
    ['match','confirmed'],['admission','pending-approval'],['dispatch','unknown'],['ack','unconfirmed']
  ]);
  assert.equal(trusted.events.find(event=>event.stage==='dispatch').code,'E_WEB_TASK_RUNNER_UNAVAILABLE');
  assert.equal(trusted.events.find(event=>event.stage==='match').taskId,'baidu.search.top3');
  assert.ok(trusted.events.every(event=>event.requestId===requestId&&event.candidateAlias===diagnosticLink.candidateAlias));
  assert.doesNotMatch(JSON.stringify(trusted),/candidate-should-not-leak|private|https:/);
  assert.deepEqual((await observations.read(scopeB,[])).events,[]);
  assert.deepEqual((await observations.read(source,[],[diagnosticLink])).events,[]);
  assert.deepEqual((await observations.read(source,[])).events,[]);
});

for(const refusal of ['E_BRIDGE_CONTEXT','E_WEBFLOW_COVERAGE_PENDING'])
test('a confirmed match exposes only the verified task and version before '+refusal,async()=>{
  const observations=createChatGPTTriggerObservations(),attempt=correlation();
  const match={taskId:'baidu.search.top3',taskVersion:'1.1.6',args:{query:'private argument'}};
  await observations.page(source,{...attempt,stage:'match',status:'confirmed',match});
  await observations.receipt(source,attempt,'match','confirmed',undefined,{match});
  await observations.receipt(source,attempt,'admission','rejected',refusal);
  const {events}=await observations.read(source,[]);
  assert.deepEqual(events.map(({stage,requestId,taskId,taskVersion,code})=>({stage,requestId,taskId,taskVersion,code})),[
    {stage:'match',requestId:undefined,taskId:match.taskId,taskVersion:match.taskVersion,code:undefined},
    {stage:'admission',requestId:undefined,taskId:undefined,taskVersion:undefined,code:refusal}
  ]);
  assert.doesNotMatch(JSON.stringify(events),/private argument/);
});

test('50 events per document across SPA scopes, exact 24-hour read cutoff, and trusted collector cutoff',async()=>{
  let now=100_000;
  const observations=createChatGPTTriggerObservations({clock:()=>now});
  const collectorKey=randomUUID();
  await observations.page(source,{stage:'collector',status:'baseline',collectorKey,sequence:0,observedAt:now});
  now+=5_000;
  await observations.page(source,{stage:'collector',status:'heartbeat',collectorKey,sequence:1,observedAt:now});
  assert.equal((await observations.read(source,[])).coverage.observedAt,now);
  now+=10_000;
  await observations.page(source,{stage:'collector',status:'heartbeat',collectorKey,sequence:2,observedAt:now-5000});
  assert.equal((await observations.read(source,[])).coverage,undefined);
  for(let i=0;i<51;i++)await observations.page(i===0?source:scopeB,{...correlation(),stage:'reply',status:'waiting'});
  assert.equal((await observations.read(source,[])).events.length,0);
  assert.equal((await observations.read(scopeB,[])).events.length,50);
  now+=DIAGNOSTIC_EVENT_MS;
  assert.deepEqual((await observations.read(scopeB,[])).events,[]);
});

test('read proof checks the real panel window, original Ledger fence and exact expiry without writes',async()=>{
  let now=100_000,epoch=0,recovery=false,windowId=9,contextWindow=9;
  const role={documentId:'side-panel',url:'extension://panel'};
  const scopeProof=()=>({status:'ok',readExpiresAt:now+10_000,assertCurrent(){}});
  const counts={ledgerList:0,ledgerScope:0,browserScope:0};
  const diagnostics=createChatGPTTriggerObservations({clock:()=>now});
  const read=createChatGPTTriggerDiagnosticReader({api:{runtime:{id:'ext',getContexts:async()=>[{windowId:contextWindow}]},
    tabs:{get:async()=>({windowId,active:true})}}, clock:()=>now,diagnostics,
    settingsSender:async original=>{assert.equal(original,role);return original;},
    assertSource:async actual=>{assert.deepEqual(actual,source);counts.browserScope++;},
    captureScope:()=>{const captured=epoch;return ()=>{assert.equal(epoch,captured);};},
    ledger:{readWebTaskDiagnosticScope:async()=>{counts.ledgerScope++;
      return recovery?{status:'unknown',code:'E_BRIDGE_DIAGNOSTIC_RECOVERY_PENDING'}:scopeProof();},
      listWebTasks:async()=>{counts.ledgerList++;return [];}}
  });
  const query={kind:'diagnostic-read',source,windowId};
  const snapshot=await read(query,role);
  now+=9_999;
  const verify={kind:'diagnostic-verify',source,windowId,fence:snapshot.fence};
  assert.equal((await read(verify,role)).validUntil,snapshot.validUntil);
  now++;
  await assert.rejects(read(verify,role),{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  recovery=true;
  await assert.rejects(read(query,role),{code:'E_BRIDGE_DIAGNOSTIC_RECOVERY_PENDING'});
  recovery=false;
  windowId++;
  await assert.rejects(read(query,role),{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  assert.equal(counts.ledgerList,1);
  assert.equal(counts.ledgerScope,3);
  contextWindow=-1;
  await assert.rejects(read(query,role),{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  const next=await read({...query,windowId},role);
  windowId--;
  await assert.rejects(read({...verify,fence:next.fence},role),{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
});

test('E3 only the authorized Developer Host reads original per-slot receipts and rechecks the installation before disclosure',async()=>{
  const requestId=randomUUID(),role={documentId:'side-panel',url:'extension://panel'};
  const pin={version:'0.2.3',scriptId:'script',manifestHash:'a'.repeat(64),installationId:randomUUID(),generation:1};
  const row={requestId,status:'prepared',site:{adapter:'chatgpt'},source,scope:{taskId:'chatgpt.conversation.create',installation:pin},
    expiresAt:Date.now()+60000,reviewFact:{eventRef:'PRIVATE_EVENT',phase:'PENDING_VERIFICATION'}};
  const deliveries=Array.from({length:16},(_,i)=>({key:randomUUID(),state:['PENDING','IN_FLIGHT','ACKED','UNKNOWN','BLOCKED'][i%5]}));
  const ignored=randomUUID(),expected={phase:'DISCLOSABLE',limited:1,deliveries};
  let enabled=true,authorized=true,reads=0,interrupt=false,unavailable=false;
  const proof=()=>({status:'ok',readExpiresAt:Date.now()+10000,assertCurrent(){assert.ok(authorized);}});
  const ledger={listWebTasks:async()=>[row],readWebTaskDiagnosticScope:async()=>proof(),
    readWebTaskDiagnostic:async()=>({...proof(),row}),reviewFactDiagnostics:async id=>{
      assert.equal(id,requestId);reads++;
      if(unavailable)throw new Error('PRIVATE_STORAGE');
      if(interrupt)enabled=false;
      return {...expected,reason:'E_PRIVATE_REASON',eventRef:'PRIVATE_EVENT',args:{prompt:'PRIVATE_PROMPT'},
        deliveries:[...deliveries.map(slot=>({...slot,owner:'PRIVATE_OWNER',credential:'PRIVATE_CREDENTIAL'})),{key:ignored,state:'ACKED'}]};
    }};
  const broker={authority:{captureInstalledTaskFence:()=>()=>{if(!enabled)throw Object.assign(new Error(),{code:'E_BRIDGE_REVISION'});}},
    storage:{transaction:async()=>({...pin,enabled,authorization:pin})}};
  const options={api:{runtime:{id:'ext',getContexts:async()=>[{windowId:9}]},tabs:{get:async()=>({windowId:9,active:true})}},
    ledger,diagnostics:createChatGPTTriggerObservations(),loadFoundation:async()=>broker,assertSource:async()=>{},captureScope:()=>()=>{},
    settingsSender:async sender=>{if(sender!==role||!authorized)throw Object.assign(new Error(),{code:'E_WEB_TASK_SENDER'});return role;}};
  const query={protocol:WEB_TASK_PROTOCOL,kind:'diagnostic-read',source,windowId:9};
  const host=createWebFlowDiagnosticsHost({...options,developerDiagnostics:true});
  await assert.rejects(createWebFlowDiagnosticsHost(options).handle(query,role),{code:'E_WEBFLOW_DEVELOPER_REQUIRED'});
  await assert.rejects(host.handle(query,{}),{code:'E_WEB_TASK_SENDER'});
  assert.equal((await createChatGPTTriggerDiagnosticReader(options)(query,role)).requests[0].reviewFact,undefined);
  enabled=false;
  assert.deepEqual((await host.handle(query,role)).requests,[]);
  assert.equal(reads,0);
  enabled=true;
  const snapshot=await host.handle(query,role),exported=await host.handle({protocol:WEB_TASK_PROTOCOL,kind:'diagnostics.export'},role);
  for(const value of [snapshot,exported]){
    assert.deepEqual(value.requests[0].reviewFact,expected);
    assert.doesNotMatch(JSON.stringify(value),/PRIVATE|https:|eventRef|credential|prompt/);
  }
  assert.equal(reads,2);
  authorized=false;
  await assert.rejects(host.handle({protocol:WEB_TASK_PROTOCOL,kind:'diagnostics.export'},role),{code:'E_WEB_TASK_SENDER'});
  authorized=true;unavailable=true;
  const degraded=await host.handle(query,role);
  assert.equal(degraded.requests[0].requestId,requestId);
  assert.equal(degraded.requests[0].reviewFact,null);
  assert.doesNotMatch(JSON.stringify(degraded),/PRIVATE/);
  unavailable=false;interrupt=true;
  await assert.rejects(host.handle(query,role),{code:'E_BRIDGE_REVISION'});
  assert.equal(reads,4);
});

test('only an original unique Run proves dispatch; a conflicting Result does not erase the Run',async()=>{
  const requestId=randomUUID(),runId=randomUUID(),resultId=randomUUID(),taskId='fixture.task';
  const pin={scriptId:'script',revision:3,contentHash:'0'.repeat(64),installationId:randomUUID(),version:'1.0.0',
    manifestHash:'1'.repeat(64),generation:2};
  const revision={scriptId:pin.scriptId,revision:pin.revision,sourceHash:pin.contentHash};
  const row={requestId,webHostDocumentId:'original-runner',controllerSubmitted:true,scope:{taskId,installation:pin}};
  const run={tag:'controller-run',namespace:'tool:ext',requestId,runId,resultId,hostDocumentId:row.webHostDocumentId,
    sourceKind:'saved',scriptId:pin.scriptId,contentHash:pin.contentHash,revision,state:'completed',retirementState:'released',
    installedTaskAuthorization:{taskId,manifestHash:pin.manifestHash,version:pin.version,
      authorization:{installationId:pin.installationId,generation:pin.generation}}};
  const result={tag:'controller-result',namespace:'tool:ext',runId,resultId,state:'completed',sourceKind:'saved',revision,
    outcome:{value:'private-result'}};
  let runs=[],results=[];
  const broker={storage:{transaction:async(stores,mode,fn)=>{assert.equal(mode,'readonly');return fn({all:async store=>store==='runs'?runs:results});}},
    authority:{snapshotControllerRun:async()=>({run,results})}};
  const read=()=>readDiagnosticController({broker,row,namespace:'tool:ext'});
  assert.deepEqual(await read(),{runState:'unknown'});
  runs=[run];
  assert.equal((await read()).resultState,'unknown');
  results=[{...result,runId:randomUUID()}];
  const conflict=await read();
  assert.equal(conflict.runId,runId);
  assert.equal(conflict.resultState,'conflict');
  assert.equal(conflict.resultId,undefined);
  results=[result];
  const durable=await read();
  assert.equal(durable.resultId,resultId);
  assert.equal(durable.resultState,'confirmed');
  const receipt=projectDiagnosticRequest({...row,webObservation:{runId,resultId,delivery:'not-required'}},durable);
  assert.equal(receipt.taskId,taskId);assert.equal(receipt.taskVersion,'1.0.0');
  assert.equal(receipt.executionState,'completed');assert.equal(receipt.releaseState,'released');
  assert.equal(receipt.deliveryState,'not-required');
  assert.equal(projectDiagnosticRequest({...row,webObservation:{runId,resultId:randomUUID(),delivery:'confirmed'}},durable).deliveryState,undefined);
  assert.doesNotMatch(JSON.stringify(durable),/private-result/);
  run.outcomeUncertain=true;run.state='failed';result.state='failed';
  result.outcome={error:{code:'E_ACTION_STATE_NOT_REACHED',message:'private-failure-detail'}};
  const uncertain=await read();
  assert.equal(uncertain.executionState,'unknown');assert.equal(uncertain.executionCode,'E_ACTION_STATE_NOT_REACHED');
  assert.doesNotMatch(JSON.stringify(uncertain),/private-failure-detail/);
  runs=[run,{...run,runId:randomUUID()}];
  assert.deepEqual(await read(),{runState:'conflict'});
});

test('draft diagnostics admit only reviewed fixed error codes, never arbitrary script details',()=>{
 for(const name of ['PARAMS','TARGET','EDITOR','DRAFT','READBACK']){
  const code='E_CHAT_CREATE_'+name;
  assert.equal(diagnosticCode(code),code);
  assert.equal(diagnosticCode(code+'_PRIVATE'),undefined);
 }
});
