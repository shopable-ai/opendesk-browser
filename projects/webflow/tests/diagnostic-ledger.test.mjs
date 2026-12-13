import test from 'node:test';
import assert from 'node:assert/strict';
import {CHATGPT_BRIDGE_LEDGER_KEY as ledgerKey,createChatGPTBridgeTriggerLedger}
  from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {CHATGPT_TASK_PROFILE} from '../../../src/page-events/web-task-contract.js';
import {encodeValue} from '../../../src/platform/page-port/codec.js';
import {WEBFLOW_AUTO_GRANTS_KEY as grantsKey} from '../src/auto-grants.js';

const source={tabId:19,documentId:'original-chat-document',
  url:'https://chatgpt.com/c/0be71d2c-7f21-4d98-963a-5edbcabca394'};
const scope={taskId:'chatgpt.conversation.create',targetUrl:'https://chatgpt.com/',
  sourceOrigin:'https://chatgpt.com',args:{prompt:'private prompt',send:false},returnMode:'none',
  installation:{version:'0.2.2',manifestHash:'a'.repeat(64),contentHash:'b'.repeat(64),
    scriptId:'task:chatgpt.conversation.create:0.2.2',revision:1,installationId:'installation-001',generation:1}};
const candidateId='webflow-diagnostic-test-candidate';
const candidate={candidateId,turnKey:'private turn',answerKey:'private answer',
  text:JSON.stringify({protocol:'webflow.task.intent.v2',candidateId,taskId:scope.taskId,
    args:scope.args,returnMode:'none'})};
const diagnosticLink={roundKey:'b0000000-0000-4000-8000-000000000002',
  attemptKey:'b0000000-0000-4000-8000-000000000003',candidateAlias:'f03b74db6c62c12a55fead89267f7642'};
const requestId='b0000000-0000-4000-8000-000000000001';
const controllerRequest={requestId,source:{kind:'saved',scriptId:scope.installation.scriptId,
  revision:scope.installation.revision,contentHash:scope.installation.contentHash},paramsWire:encodeValue(scope.args),
  target:{mode:'owned',url:scope.targetUrl},expectedTaskGeneration:scope.installation.generation,
  expectedTaskInstallationId:scope.installation.installationId};
const unavailable={status:'unavailable',code:'E_BRIDGE_DIAGNOSTIC_UNAVAILABLE'};
const pending={status:'unknown',code:'E_BRIDGE_DIAGNOSTIC_RECOVERY_PENDING'};

function fixture(){
  const local={},session={},writes=[];
  let now=1_800_000_000_000,localRead,sessionRead,localWrite;
  const area=(name,data,before)=>({get:async key=>{
    await before()?.(key);
    return {[key]:structuredClone(data[key])};
  },set:async value=>{
    if(name==='local')localWrite?.(value);
    writes.push({name,keys:Object.keys(value)});
    Object.assign(data,structuredClone(value));
  }});
  const storage=area('local',local,()=>localRead),revocationStorage=area('session',session,()=>sessionRead);
  const create=()=>createChatGPTBridgeTriggerLedger({storage,revocationStorage,clock:()=>now,generateId:()=>requestId});
  let ledger=create();
  return {local,session,writes,get ledger(){return ledger;},restart(){ledger=create();},
    setLocalRead(fn){localRead=fn;},setSessionRead(fn){sessionRead=fn;},setLocalWrite(fn){localWrite=fn;},advance(ms){now+=ms;},
    admit(overrides={}){return ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,candidate,
      originalAAnchorMessageId:'diagnostic-user',invocation:{accountScope:'diagnostic-account',
        officialUserMessageId:'diagnostic-user',officialAssistantMessageId:'diagnostic-assistant'},
      allowPending:true,...scope,diagnosticLink,...overrides});},
    approve(){return ledger.approveV2Pending({requestId,source,candidate,scope});},
    read(overrides={}){return ledger.readWebTaskDiagnostic({requestId,source,...overrides});},
    readScope(){return ledger.readWebTaskDiagnosticScope({source});},
    async onlyReads(action){
      const before=structuredClone({local,session,writes});
      const result=await action();
      assert.deepEqual({local,session,writes},before);
      return result;
    }};
}

test('no-Request scope is read-only and the proof expires at exactly ten seconds',async()=>{
  const h=fixture();
  await h.onlyReads(async()=>{
    const proof=await h.readScope();
    assert.equal(proof.status,'ok');
    assert.equal(proof.readExpiresAt,proof.verifiedAt+10000);
    assert.deepEqual(await h.read(),unavailable);
    h.advance(9999);proof.assertCurrent();
    h.advance(1);assert.throws(proof.assertCurrent,{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  });
});

test('diagnostic link persists with the original Request and only exact-source duplicate decisions can reuse it',async()=>{
  const h=fixture();
  assert.throws(()=>h.ledger.admitAuto({source,candidate,...scope,diagnosticLink}),{code:'E_BRIDGE_CONTEXT'});
  for(const link of [{...diagnosticLink,roundKey:requestId.replace('-4000-','-1000-')},
    {...diagnosticLink,candidateAlias:diagnosticLink.candidateAlias.toUpperCase()},
    {...diagnosticLink,candidateAlias:requestId},{...diagnosticLink,candidateId}])
    assert.throws(()=>h.admit({diagnosticLink:link}),{code:'E_BRIDGE_CONTEXT'});
  assert.deepEqual(h.writes,[]);
  const input={...diagnosticLink},admitted=await h.admit({diagnosticLink:input});
  input.candidateAlias='0'.repeat(32);
  assert.equal(admitted.diagnosticLink,undefined);
  assert.deepEqual(h.writes,[{name:'local',keys:[ledgerKey]}]);
  h.restart();
  await h.onlyReads(async()=>{
    await assert.rejects(h.admit({diagnosticLink:{...diagnosticLink,candidateAlias:'0'.repeat(32)}}),error=>{
      assert.equal(error.code,'E_BRIDGE_REPLAY');
      assert.deepEqual(error.diagnosticDuplicate,{requestId,candidateAlias:diagnosticLink.candidateAlias});
      assert.deepEqual(Object.keys(error),['code']);
      return true;
    });
    for(const overrides of [{source:{...source,tabId:20}},{source:{...source,documentId:'other-document'}},
      {source:{...source,url:source.url+'?other'}},{diagnosticLink:undefined}])
      await assert.rejects(h.admit(overrides),error=>error.code==='E_BRIDGE_REPLAY'&&
        !Object.hasOwn(error,'diagnosticDuplicate'));
    assert.deepEqual(await h.read({source:{...source,tabId:20}}),unavailable);
    assert.deepEqual(await h.read({source:{...source,documentId:'other-document'}}),unavailable);
    assert.deepEqual(await h.read({source:{...source,url:source.url+'?other'}}),unavailable);
    const result=await h.read();
    assert.equal(result.status,'ok');
    assert.equal(result.row.status,'prepared');
    assert.equal(result.row.pendingAuto,true);
    assert.equal(result.row.webReady,false);
    assert.deepEqual(result.row.diagnosticLink,diagnosticLink);
    result.row.diagnosticLink.candidateAlias='0'.repeat(32);
    assert.deepEqual((await h.read()).row.diagnosticLink,diagnosticLink);
  });
});

test('pending and completed revocation hide duplicate metadata while retaining replay denial',async()=>{
  const h=fixture();
  await h.admit();
  const genericReplay=error=>error.code==='E_BRIDGE_REPLAY'&&!Object.hasOwn(error,'diagnosticDuplicate');
  h.session[grantsKey]={denied:true,revokedTaskIds:[scope.taskId]};
  await h.onlyReads(()=>assert.rejects(h.admit(),genericReplay));
  delete h.session[grantsKey];
  await h.ledger.revokeRequest({source,requestId});
  await h.onlyReads(()=>assert.rejects(h.admit(),genericReplay));
});

test('original approval, readiness, claim and submission evidence stay distinct',async()=>{
  const h=fixture();
  await h.admit();await h.approve();
  const {row:approved}=await h.onlyReads(()=>h.read());
  assert.equal(approved.status,'approved');
  assert.ok(approved.approvedAt);
  assert.equal(approved.webReady,false);
  assert.equal(approved.consumedAt,undefined);
  assert.equal(approved.claimAttempted,undefined);
  assert.equal(approved.controllerSubmitted,undefined);
  h.advance(approved.approvalExpiresAt-approved.approvedAt);
  assert.equal((await h.onlyReads(()=>h.read())).row.approvalExpiresAt,approved.approvalExpiresAt);
  h.advance(-1);
  await h.ledger.armWebTask(requestId,source);
  const {row:ready}=await h.onlyReads(()=>h.read());
  assert.equal(ready.webReady,true);
  assert.equal(ready.consumedAt,undefined);
  await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  const {row:claimed}=await h.onlyReads(()=>h.read());
  assert.equal(claimed.status,'consumed');
  assert.ok(claimed.consumedAt);
  assert.equal(claimed.claimAttempted,undefined);
  assert.equal(claimed.controllerSubmitted,undefined);
  let submitCalls=0;
  await h.ledger.withControllerAdmission(controllerRequest,()=>{submitCalls++;});
  const {row:submitted}=await h.onlyReads(()=>h.read());
  assert.equal(submitted.claimAttempted,true);
  assert.equal(submitted.controllerSubmitted,undefined);
  assert.equal(submitted.diagnosticSubmission,undefined);
  assert.equal(submitted.webObservation,undefined);
  assert.equal(submitCalls,1);
  const restored={...source,tabId:20,documentId:'restored-document'};
  await h.onlyReads(async()=>{
    assert.deepEqual(await h.read({source:restored}),unavailable);
    assert.equal((await h.read({source:restored,history:true})).status,'ok');
    assert.deepEqual(await h.read({source:{...restored,url:source.url+'?other'},history:true}),unavailable);
  });
});

test('the original final guard persists a definite pre-submit rejection and keeps the one-use fence',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  const before=await h.read(),guardError=Object.assign(new Error('private final guard details'),{code:'E_WEB_TASK_SOURCE'});
  let submitCalls=0,verifications=0;
  const submit=()=>{submitCalls++;};
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,submit,async()=>{
    if(++verifications===2)return ()=>{throw guardError;};
  }),error=>error===guardError);
  h.restart();
  const after=await h.onlyReads(()=>h.read());
  assert.equal(after.status,'ok');
  assert.equal(after.row.claimAttempted,true);
  assert.equal(after.row.controllerSubmitted,undefined);
  assert.deepEqual(after.row.diagnosticSubmission,{submitted:false,code:'E_WEB_TASK_SOURCE',at:before.verifiedAt});
  assert.equal(after.row.webObservation,undefined);
  assert.equal(submitCalls,0);
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,submit),{code:'E_BRIDGE_REPLAY'});
  assert.equal(submitCalls,0);
  await h.ledger.revokeRequest({source,requestId});
  assert.deepEqual(await h.onlyReads(()=>h.read()),unavailable);
});

test('a claimed V2 request cannot submit when the original approval expires during final verification',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  const claimed=await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  let submitCalls=0,verifications=0;
  const submit=()=>{submitCalls++;};
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,submit,async()=>{
    if(++verifications===2)h.advance(claimed.approvalExpiresAt-claimed.consumedAt);
  }),{code:'E_BRIDGE_TIMEOUT'});
  assert.equal(verifications,2);
  h.restart();
  const {row}=await h.onlyReads(()=>h.read());
  assert.equal(row.status,'consumed');
  assert.deepEqual(row.diagnosticSubmission,{submitted:false,code:'E_BRIDGE_TIMEOUT',at:claimed.approvalExpiresAt});
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,submit),{code:'E_BRIDGE_REPLAY'});
  assert.equal(submitCalls,0);
});

test('the trusted Controller call receives the original V2 approval deadline fence',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  const claimed=await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  let starts=0;
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,async assertAdmission=>{
    assertAdmission();
    h.advance(claimed.approvalExpiresAt-claimed.consumedAt);
    assertAdmission();
    starts++;
  }),{code:'E_BRIDGE_TIMEOUT'});
  assert.equal(starts,0);
});

test('the V2 Authority fence denies changed source and lets revocation persist during submit',{timeout:2000},async()=>{
  for(const change of ['source','request']){
    const h=fixture();
    await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
    await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
    let changed=false,writes=0,revocation;
    const verify=async()=>()=>{
      if(changed)throw Object.assign(new Error('original document changed'),{code:'E_WEB_TASK_SOURCE'});
    };
    try{
      await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,async assertAdmission=>{
        assertAdmission();
        if(change==='source')changed=true;
        else {
          revocation=h.ledger.revokeRequest({source,requestId});
          assert.deepEqual(await revocation,{requestId,revoked:true});
          assert.equal((await h.ledger.inspectWebTask(requestId)).status,'revoked');
        }
        assertAdmission();
        writes++;
      },verify),{name:'FoundationError',code:change==='source'?'E_WEB_TASK_SOURCE':'E_BRIDGE_REVOKED'});
    }finally{await revocation;}
    assert.equal(writes,0);
    await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,()=>{writes++;},verify),{code:'E_BRIDGE_REPLAY'});
    assert.equal(writes,0);
  }
});

test('a submit callback error is not recorded as a guard rejection',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  let finalFence=false,submitCalls=0;
  const error=Object.assign(new Error('submit may already have taken effect'),{code:'E_WEB_TASK_UNKNOWN'});
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,()=>{
    assert.equal(finalFence,true);
    submitCalls++;
    throw error;
  },async()=>()=>{
    finalFence=true;
    queueMicrotask(()=>{finalFence=false;});
  }),actual=>actual===error);
  const {row}=await h.onlyReads(()=>h.read());
  assert.equal(submitCalls,1);
  assert.equal(row.claimAttempted,true);
  assert.equal(row.controllerSubmitted,undefined);
  assert.equal(row.diagnosticSubmission,undefined);
});

test('pending request revocation wins the final guard and prevents rejection metadata disclosure',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  let revocation,verifications=0,submitCalls=0;
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,()=>{submitCalls++;},async()=>{
    if(++verifications===2)revocation=h.ledger.revokeRequest({requestId,source});
  }),{code:'E_BRIDGE_REVOKED'});
  await revocation;
  assert.equal(submitCalls,0);
  assert.equal(h.local[ledgerKey][requestId].diagnosticSubmission,undefined);
  assert.deepEqual(await h.onlyReads(()=>h.read()),unavailable);
});

test('task revocation commits before the original final guard rejection receipt and hides it from diagnostics',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  const proof=await h.read();
  const writeStart=h.writes.length;
  let revocation,verifications=0,submitCalls=0;
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,()=>{submitCalls++;},async()=>{
    if(++verifications===2)revocation=h.ledger.revokeAuto(scope.taskId);
  }),{code:'E_WEBFLOW_AUTO_DENIED'});
  await revocation;
  assert.deepEqual(await h.read(),unavailable);
  assert.throws(proof.assertCurrent,{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  assert.equal(submitCalls,0);
  const row=h.local[ledgerKey][requestId];
  assert.equal(row.claimAttempted,true);
  assert.equal(row.controllerSubmitted,undefined);
  assert.deepEqual(row.diagnosticSubmission,{submitted:false,code:'E_WEBFLOW_AUTO_DENIED',at:proof.verifiedAt});
  assert.deepEqual(h.writes.slice(writeStart),[
    {name:'local',keys:[ledgerKey]},
    {name:'session',keys:[grantsKey]},
    {name:'local',keys:[grantsKey]},
    {name:'session',keys:[grantsKey]},
    {name:'local',keys:[ledgerKey]},
  ]);
  h.restart();
  assert.deepEqual(await h.onlyReads(()=>h.read()),unavailable);
});

test('a failed task revocation write leaves the recovery fence and skips the deferred receipt',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  const proof=await h.read();
  const failure=new Error('storage unavailable');
  h.setLocalWrite(value=>{if(Object.hasOwn(value,grantsKey))throw failure;});
  let revocation,verifications=0,submitCalls=0;
  await assert.rejects(h.ledger.withControllerAdmission(controllerRequest,()=>{submitCalls++;},async()=>{
    if(++verifications===2){
      revocation=h.ledger.revokeAuto(scope.taskId);
      void revocation.catch(()=>{});
    }
  }),{code:'E_WEBFLOW_AUTO_DENIED'});
  await assert.rejects(revocation,error=>error===failure);
  assert.deepEqual(await h.onlyReads(()=>h.read()),pending);
  assert.throws(proof.assertCurrent,{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  assert.equal(submitCalls,0);
  assert.equal(h.local[ledgerKey][requestId].claimAttempted,true);
  assert.equal(h.local[ledgerKey][requestId].controllerSubmitted,undefined);
  assert.equal(h.local[ledgerKey][requestId].diagnosticSubmission,undefined);
  assert.deepEqual(h.session[grantsKey],{denied:true,revokedTaskIds:[scope.taskId]});
  h.restart();
  assert.deepEqual(await h.onlyReads(()=>h.read()),pending);
});

test('explicit closed history retains only the original eligible no-return row',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{}});
  await h.ledger.withControllerAdmission(controllerRequest,()=>({runId:'original-run'}));
  await h.ledger.recordWebTaskNoReturn(requestId,{runId:'original-run',resultId:'original-result',hostDocumentId:'trusted-runner'});
  await h.ledger.closeSource(source.tabId);
  const restored={...source,tabId:20,documentId:'restored-document'};
  await h.onlyReads(async()=>{
    assert.deepEqual(await h.read(),unavailable);
    assert.equal((await h.read({source:restored,history:true})).row.webObservation.resultId,'original-result');
  });
  await h.ledger.revokeRequest({source,requestId});
  assert.deepEqual(await h.onlyReads(()=>h.read({source:restored,history:true})),unavailable);
});

test('original claim rejection invalidates an outstanding proof and hides the revoked record',async()=>{
  const h=fixture();
  await h.admit();await h.approve();await h.ledger.armWebTask(requestId,source);
  const proof=await h.read();
  const claimed=await h.ledger.claimWebTask({documentId:'trusted-runner',verify:async()=>{
    throw Object.assign(new Error('source changed'),{code:'E_WEB_TASK_SOURCE'});
  }});
  assert.equal(claimed,null);
  assert.equal(h.local[ledgerKey][requestId].webInvalidReason,'E_WEB_TASK_SOURCE');
  assert.throws(proof.assertCurrent,{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  assert.deepEqual(await h.onlyReads(()=>h.read()),unavailable);
});

test('both APIs fail closed on pending or unreadable recovery without running load()',async()=>{
  const h=fixture();
  await h.admit();
  h.session[ledgerKey]={revocationFence:1,all:false,tabIds:[],requests:[{requestId,source}]};
  h.restart();
  await h.onlyReads(async()=>{
    assert.deepEqual(await h.readScope(),pending);
    assert.deepEqual(await h.read(),pending);
    assert.equal((await h.ledger.listWebTasks({source})).length,1);
  });
  assert.equal((await h.ledger.inspectWebTask(requestId)).status,'revoked');
  assert.equal(h.session[ledgerKey],null);
  assert.equal(h.local[ledgerKey][requestId].status,'revoked');
  h.session[grantsKey]={denied:true,revokedTaskIds:[scope.taskId]};
  await h.onlyReads(async()=>{
    assert.deepEqual(await h.readScope(),pending);
    assert.deepEqual(await h.read(),pending);
  });
  const unknown={status:'unknown',code:'E_BRIDGE_DIAGNOSTIC_STORAGE'};
  h.session[grantsKey]={denied:true,revokedTaskIds:null};
  await h.onlyReads(async()=>assert.deepEqual(await h.readScope(),unknown));
  h.setSessionRead(()=>{throw new Error('private storage error');});
  await h.onlyReads(async()=>assert.deepEqual(await h.read(),unknown));
});

test('in-flight revocation and standing grant changes invalidate issued read proofs',async()=>{
  const h=fixture();
  await h.admit();await h.approve();
  const scopeProof=await h.readScope(),requestProof=await h.read();
  let enter,resume;
  const began=new Promise(resolve=>{enter=resolve;}),pause=new Promise(resolve=>{resume=resolve;});
  h.setLocalRead(key=>{if(key===ledgerKey){enter();return pause;}});
  const read=h.read();await began;
  const revoke=h.ledger.revokeAuto(scope.taskId);
  assert.throws(scopeProof.assertCurrent,{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  assert.throws(requestProof.assertCurrent,{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  const writesBefore=h.writes.length;
  h.setLocalRead(undefined);resume();
  assert.deepEqual(await read,pending);
  await revoke;
  assert.equal(h.writes.length-writesBefore,3);
  assert.deepEqual(await h.onlyReads(()=>h.read()),unavailable);
});
