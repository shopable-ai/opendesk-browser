import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createChatGPTTriggerObservations,createChatGPTTriggerDiagnosticReader,readDiagnosticController,
  DIAGNOSTIC_EVENT_MS} from '../trusted/chatgpt-trigger-diagnostics.js';

const source={tabId:4,documentId:'fixed-doc',url:'https://chatgpt.com/c/01234567-89ab-cdef-0123-456789abcdef'};
const scopeB={...source,url:'https://chatgpt.com/c/01234567-89ab-cdef-0123-456789abcdee'};
const correlation=()=>({roundKey:randomUUID(),attemptKey:randomUUID()});

test('fixed page, trusted ingress and Ledger correlate through a source-local projection without candidate bytes',async()=>{
  const observations=createChatGPTTriggerObservations(),attempt=correlation(),requestId=randomUUID();
  const diagnosticLink=observations.link(attempt);
  assert.match(diagnosticLink.candidateAlias,/^[0-9a-f]{32}$/);
  await observations.page(source,{...attempt,stage:'protocol',status:'recognized',candidateId:'candidate-should-not-leak'});
  await observations.page(source,{...attempt,stage:'delivery',status:'attempted'});
  await observations.receipt(source,attempt,'receive','received');
  await observations.receipt(source,attempt,'admission','pending');
  await observations.page(source,{...attempt,stage:'delivery',status:'ack-unknown'});
  const trusted=await observations.read(source,[{requestId,diagnosticLink,candidate:{text:'private'}}]);
  assert.deepEqual(trusted.events.map(({stage,status})=>[stage,status]),[
    ['protocol','recognized'],['send','attempted'],['receive','received'],['admission','pending-approval'],['ack','unconfirmed']
  ]);
  assert.ok(trusted.events.every(event=>event.requestId===requestId&&event.candidateAlias===diagnosticLink.candidateAlias));
  assert.doesNotMatch(JSON.stringify(trusted),/candidate-should-not-leak|private|https:/);
  assert.deepEqual((await observations.read(scopeB,[])).events,[]);
  assert.deepEqual((await observations.read(source,[],[diagnosticLink])).events,[]);
  assert.deepEqual((await observations.read(source,[])).events,[]);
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

test('only an original unique Run proves dispatch; a conflicting Result does not erase the Run',async()=>{
  const requestId=randomUUID(),runId=randomUUID(),resultId=randomUUID(),taskId='fixture.task';
  const pin={scriptId:'script',revision:3,contentHash:'0'.repeat(64),installationId:randomUUID(),version:'1.0.0',
    manifestHash:'1'.repeat(64),generation:2};
  const revision={scriptId:pin.scriptId,revision:pin.revision,sourceHash:pin.contentHash};
  const row={requestId,webHostDocumentId:'original-runner',controllerSubmitted:true,scope:{taskId,installation:pin}};
  const run={tag:'controller-run',namespace:'tool:ext',requestId,runId,resultId,hostDocumentId:row.webHostDocumentId,
    sourceKind:'saved',scriptId:pin.scriptId,contentHash:pin.contentHash,revision,state:'completed',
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
  assert.doesNotMatch(JSON.stringify(durable),/private-result/);
  runs=[run,{...run,runId:randomUUID()}];
  assert.deepEqual(await read(),{runState:'conflict'});
});
