// OD-AI-WORKFLOW-BRIDGE: V2 must never inherit any V1 grant or create a second Run ledger.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createChatGPTBridgeTriggerLedger,CHATGPT_BRIDGE_LEDGER_KEY} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {CHATGPT_TASK_PROFILE} from '../../../src/page-events/web-task-contract.js';
import {BUILTIN_TASK_RELEASES,REVIEWED_BUILTIN_TASK_RELEASES} from '../../../src/platform/tasks/builtin-releases.js';
import release020 from '../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.0.opendesk-task.json' with {type:'json'};
import {encodeValue} from '../../../src/platform/page-port/codec.js';
import {digestUtf8} from '../../../src/platform/protocol.js';
import {WEBFLOW_AUTO_GRANTS_KEY} from '../src/auto-grants.js';

const source={tabId:19,documentId:'chat-document-v2',
  url:'https://chatgpt.com/c/0be71d2c-7f21-4d98-963a-5edbcabca394'};
const pin=BUILTIN_TASK_RELEASES.find(row=>row.taskId==='baidu.search.top3');
const scope={taskId:'baidu.search.top3',targetUrl:'https://www.baidu.com/',
  args:{query:'Chrome Side Panel API',limit:3},sourceOrigin:'https://chatgpt.com',
  installation:{version:pin.version,manifestHash:pin.manifestHash,contentHash:pin.sourceHash,
    scriptId:`task:baidu.search.top3:${pin.version}`,revision:1,installationId:'v2-install-1',generation:1}};
const candidateFor=n=>{
  const candidateId=`wf-v2-test-candidate-${n.toString().padStart(3,'0')}`;
  return {candidateId,turnKey:`turn-${n}`,answerKey:`answer-${n}`,
    text:JSON.stringify({protocol:'webflow.task.intent.v2',candidateId,taskId:scope.taskId,args:scope.args})};
};
function trustedTurn(officialUserMessageId){
  return {originalAAnchorMessageId:officialUserMessageId,invocation:{officialUserMessageId,
    accountScope:'fixture-account-01',officialAssistantMessageId:'assistant-'+officialUserMessageId}};
}
function harness(){
  const state={},session={},writes={local:[],session:[]};let id=0,now=Date.now();
  const storage={get:async key=>h.readLocal({[key]:structuredClone(state[key])},key),
    set:async value=>{writes.local.push(...Object.keys(value));Object.assign(state,structuredClone(value));h.afterLocalWrite(value);}};
  const revocationStorage={get:async key=>({[key]:structuredClone(session[key])}),
    set:async value=>{writes.session.push(...Object.keys(value));Object.assign(session,structuredClone(value));}};
  const create=()=>createChatGPTBridgeTriggerLedger({storage,revocationStorage,clock:()=>now,
    generateId:()=>`e0000000-0000-4000-8000-${String(++id).padStart(12,'0')}`});
  let ledger=create();
  const h={
    get ledger(){return ledger;},state,session,writes,
    readLocal:value=>value,
    afterLocalWrite:()=>{},
    get now(){return now;},
    advance(ms){now+=ms;},
    restart(){ledger=create();},
    admit(candidate,review=scope,from=source){return ledger.admitWebTask({source:from,site:CHATGPT_TASK_PROFILE,
      ...structuredClone(review),candidate,allowPending:true,
      ...(review.taskId==='chatgpt.conversation.create'?trustedTurn('official-user-'+candidate.turnKey):{})});}
  };
  return h;
}
const approve=async(h,request,candidate)=>h.ledger.approveV2Pending({
  requestId:request.requestId,source,candidate,scope});
const draftPin=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>row.taskId==='chatgpt.conversation.create'&&row.version==='0.2.3');
const onceScope={taskId:draftPin.taskId,targetUrl:'https://chatgpt.com/',sourceOrigin:'https://chatgpt.com',
  returnMode:'none',args:{prompt:'  Prepare this B draft\n\nSecond paragraph  ',send:false},
  installation:{version:draftPin.version,manifestHash:draftPin.manifestHash,contentHash:draftPin.sourceHash,
    scriptId:'task:chatgpt.conversation.create:0.2.3',revision:1,installationId:'once-install',generation:1}};
const onceCandidate=(n,review=onceScope)=>{
  const candidate=candidateFor(n);
  candidate.text=JSON.stringify({protocol:'webflow.task.intent.v2',candidateId:candidate.candidateId,
    taskId:review.taskId,args:review.args,returnMode:review.returnMode});
  return candidate;
};
const approveOnce=async(h,request,candidate,overrides)=>h.ledger.approveV2DraftOnce({
  requestId:request.requestId,source,candidate,scope:onceScope,
  expectedPolicyRevision:h.ledger.captureAutoPolicyEpoch(),assertCurrent:()=>{},...overrides});
const markOnce=async(h,request,candidate,overrides)=>h.ledger.markV2DraftOnceReviewable({
  requestId:request.requestId,source,candidate,scope:onceScope,assertCurrent:()=>{},...overrides});
const approveMarkedOnce=async(h,request,candidate,overrides)=>{
  const {cardRevision}=await markOnce(h,request,candidate);
  return approveOnce(h,request,candidate,{cardRevision,...overrides});
};
const projectedCardRevisions=async(h,{requestId})=>{
  const diagnostic=await h.ledger.readWebTaskDiagnostic({source,requestId});
  assert.equal(diagnostic.status,'ok');
  const row=(await h.ledger.listWebTasks({source})).find(row=>row.requestId===requestId);
  const inspected=await h.ledger.inspectWebTask(requestId);
  assert.equal(row.status,diagnostic.row.status);
  assert.equal(inspected.cardRevision,row.cardRevision);
  return [diagnostic.row.cardRevision,row.cardRevision];
};
const dispatchOnce=(h,permit,dispatch,overrides)=>h.ledger.dispatchV2DraftOnceHandoff({
  requestId:permit.requestId,grantId:permit.grantId,source,dispatch,
  expectedPolicyRevision:h.ledger.captureAutoPolicyEpoch(),assertCurrent:()=>{},...overrides});
const armOnce=async(h,message,overrides)=>h.ledger.armV2DraftOnce({
  requestId:message.requestId,handoffKey:message.handoffKey,source,assertCurrent:()=>{},...overrides});
const claim=h=>h.ledger.claimWebTask({documentId:'original-runner-document',verify:async()=>()=>{}});
const admission=request=>({requestId:request.requestId,
  source:{kind:'saved',scriptId:scope.installation.scriptId,
    revision:scope.installation.revision,contentHash:scope.installation.contentHash},
  paramsWire:encodeValue(scope.args),target:{mode:'owned',url:scope.targetUrl},
  expectedTaskGeneration:scope.installation.generation,
  expectedTaskInstallationId:scope.installation.installationId});

test('identical old V1 grant never automatically approves a V2 candidate',async()=>{
  const h=harness();
  await h.ledger.approveAuto(scope);await h.ledger.setAutoEnabled(true);
  const originalGrant=h.state[WEBFLOW_AUTO_GRANTS_KEY].grants[scope.taskId].grantId;
  const candidate=candidateFor(1),request=await h.admit(candidate);
  assert.equal(request.pendingApproval,true);
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].status,'prepared');
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].autoGrantId,undefined);
  await assert.rejects(h.ledger.approveAuto(scope,{pendingRequest:{source,requestId:request.requestId,candidate}}));
  assert.equal(await h.ledger.claimWebTask({documentId:'original-runner-document',verify:async()=>()=>{}}),null);
  assert.equal(h.state[WEBFLOW_AUTO_GRANTS_KEY].grants[scope.taskId].grantId,originalGrant);
});

test('V2 standing scope persists across restart and a new source A without V1 inheritance',async()=>{
  const h=harness(),candidate=candidateFor(2),request=await h.admit(candidate);
  assert.equal(request.pendingApproval,true);
  await approve(h,request,candidate);
  const settings=h.state[WEBFLOW_AUTO_GRANTS_KEY];
  assert.equal(settings.enabled,true);
  assert.equal(settings.grants[scope.taskId].intentProtocol,'webflow.task.intent.v2');
  assert.equal(settings.grants[scope.taskId].grantId,
    h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].autoGrantId);
  h.restart();
  await assert.rejects(approve(h,request,candidate),{code:'E_WEBFLOW_V2_DENIED'});
  await h.ledger.assertV2WebTaskGrant({requestId:request.requestId,source,scope,
    grantId:h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].autoGrantId,
    epoch:h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].autoEpoch});
  const sourceA2={tabId:20,documentId:'new-source-A2',
    url:'https://chatgpt.com/c/69c4fd57-9662-44b3-b0ea-1cd0cdb4ba31'};
  const newer=await h.ledger.admitWebTask({source:sourceA2,site:CHATGPT_TASK_PROFILE,
    ...structuredClone(scope),candidate:candidateFor(3),allowPending:true});
  assert.equal(newer.pendingApproval,false);
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][newer.requestId].status,'approved');
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][newer.requestId].source.documentId,sourceA2.documentId);
  await assert.rejects(approve(h,newer,candidate),{code:'E_WEBFLOW_V2_DENIED'});
});

test('V2 standing scope denies parameter drift and remains revoked after restart',async()=>{
  const h=harness(),candidate=candidateFor(21),request=await h.admit(candidate);
  await approve(h,request,candidate);
  const changedArgs={query:'Different input requires review',limit:3};
  const changed=candidateFor(22);
  changed.text=JSON.stringify({protocol:'webflow.task.intent.v2',
    candidateId:changed.candidateId,taskId:scope.taskId,args:changedArgs});
  const fresh=await h.ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,
    ...structuredClone(scope),args:changedArgs,candidate:changed,allowPending:true});
  assert.equal(fresh.pendingApproval,true);
  await h.ledger.revokeAuto(scope.taskId);
  h.restart();
  await assert.rejects(h.ledger.assertV2WebTaskGrant({requestId:request.requestId,source,scope,
    grantId:h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].autoGrantId,
    epoch:h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].autoEpoch}),{code:'E_WEBFLOW_V2_DENIED'});
});

test('enabling one newly approved V2 scope does not reactivate other paused task grants',async()=>{
  const h=harness();
  const google=BUILTIN_TASK_RELEASES.find(row=>row.taskId==='google.search.top3');
  assert.ok(google);
  const oldGrant={...structuredClone(scope),taskId:'google.search.top3',
    targetUrl:'https://www.google.com/',
    installation:{...structuredClone(scope.installation),version:google.version,
      manifestHash:google.manifestHash,contentHash:google.sourceHash,
      scriptId:`task:google.search.top3:${google.version}`}};
  await h.ledger.approveAuto(oldGrant);
  await h.ledger.setAutoEnabled(false);
  const candidate=candidateFor(31),request=await h.admit(candidate);
  assert.equal(request.pendingApproval,true);
  await approve(h,request,candidate);
  const settings=h.state[WEBFLOW_AUTO_GRANTS_KEY];
  assert.equal(settings.enabled,true);
  assert.equal(settings.grants[scope.taskId].state,'active');
  assert.equal(settings.grants[oldGrant.taskId].state,'revoked',
    'approving V2 cannot resume an unrelated task paused by the global switch');
});

test('one V2 approval enters the original Controller exactly once; UNKNOWN and revocation fail closed',async()=>{
  const h=harness(),candidate=candidateFor(4),request=await h.admit(candidate);
  await approve(h,request,candidate);
  await h.ledger.armWebTask(request.requestId,source);
  const claimed=await h.ledger.claimWebTask({documentId:'original-offscreen-host',
    verify:async()=>()=>{}});
  assert.equal(claimed.requestId,request.requestId);
  let starts=0;
  const verify=async()=>()=>{};
  await h.ledger.withControllerAdmission(admission(request),async()=>{starts++;return {runId:'run-once'};},verify);
  h.restart();
  await assert.rejects(h.ledger.withControllerAdmission(admission(request),async()=>{starts++;},verify),
    {code:'E_BRIDGE_REPLAY'});
  assert.equal(starts,1);
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].claimAttempted,true);
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].controllerSubmitted,undefined);
  await h.ledger.revokeRequest({source,requestId:request.requestId});
  await assert.rejects(h.ledger.assertV2WebTaskGrant({requestId:request.requestId,source,scope,
    grantId:claimed.autoGrantId,epoch:claimed.autoEpoch}),{code:'E_WEBFLOW_V2_DENIED'});
});

test('V2 refuses a changed approved target, stale page identity, and unsupported dynamic task',async()=>{
  const h=harness(),candidate=candidateFor(5),request=await h.admit(candidate);
  await assert.rejects(h.ledger.approveV2Pending({source,requestId:request.requestId,candidate,
    scope:{...scope,targetUrl:'https://www.google.com/'}}),{code:'E_WEBFLOW_V2_DENIED'});
  await assert.rejects(h.ledger.approveV2Pending({source:{...source,documentId:'different'},requestId:request.requestId,candidate,
    scope}),{code:'E_WEBFLOW_V2_DENIED'});
  const dynamic={candidateId:'wf-v2-test-dynamic-1',turnKey:'turn-dynamic',answerKey:'answer-dynamic',
    text:JSON.stringify({protocol:'webflow.task.intent.v2',candidateId:'wf-v2-test-dynamic-1',
      taskId:'gemini.conversation.create',args:{send:false}})};
  assert.throws(()=>h.ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,
    ...scope,taskId:'gemini.conversation.create',targetUrl:'https://dynamic.example/subpath',
    installation:{...scope.installation,scriptId:`task:gemini.conversation.create:${pin.version}`},
    candidate:dynamic,allowPending:true}),{
    code:'E_WEBFLOW_V2_DENIED'});
});

test('only an existing V2 request retains the historical omitted send default at approval',async()=>{
  const release=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>row.taskId==='chatgpt.conversation.create'&&row.version==='0.2.0');
  assert.ok(release);
  const draftScope={taskId:'chatgpt.conversation.create',targetUrl:'https://chatgpt.com/',
    args:{prompt:'Prepare this B draft',send:false},sourceOrigin:'https://chatgpt.com',
    installation:{version:release.version,manifestHash:release.manifestHash,
      contentHash:release.sourceHash,scriptId:`task:chatgpt.conversation.create:${release.version}`,
      revision:1,installationId:'draft-install-v2',generation:1}};
  const id='wf-v2-draft-aaaaaaaaaaaaaaaaaaaa';
  const candidate={candidateId:id,turnKey:'source-a-turn',answerKey:'source-a-answer',
    text:JSON.stringify({protocol:'webflow.task.intent.v2',candidateId:id,
      taskId:'chatgpt.conversation.create',args:{prompt:'Prepare this B draft'}})};
  const h=harness();
  assert.throws(()=>h.ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,
    ...draftScope,manifest:release020.manifest,candidate,allowPending:true}),{code:'E_WEBFLOW_V2_SCHEMA'});
  const admitted={requestId:crypto.randomUUID()};
  h.state[CHATGPT_BRIDGE_LEDGER_KEY]={[admitted.requestId]:{source,site:CHATGPT_TASK_PROFILE,
    scope:draftScope,candidate,createdAt:h.now,expiresAt:h.now+600000,intentProtocol:'webflow.task.intent.v2',
    status:'prepared',pendingAuto:true,webReady:false}};
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][admitted.requestId].scope.args.send,false);
  const reviewed=await h.ledger.approveV2Pending({source,requestId:admitted.requestId,candidate,
    scope:draftScope,manifest:release020.manifest});
  assert.equal(reviewed.approved,true);
  h.restart();
  await assert.rejects(h.ledger.approveV2Pending({source,requestId:admitted.requestId,candidate,
    scope:draftScope,manifest:release020.manifest}),{code:'E_WEBFLOW_V2_DENIED'});
});

test('E15 approval requires the live revision from the same pending card',async()=>{
  const h=harness(),candidate=onceCandidate(201),request=await h.admit(candidate,onceScope);
  const other=onceCandidate(202),otherRequest=await h.admit(other,onceScope);
  const {cardRevision:otherRevision}=await markOnce(h,otherRequest,other);
  const deny={code:'E_WEBFLOW_V2_DENIED'},writes=structuredClone(h.writes);
  assert.deepEqual(await projectedCardRevisions(h,request),[undefined,undefined]);
  await assert.rejects(approveOnce(h,request,candidate,{cardRevision:otherRevision}),deny);
  assert.deepEqual(h.writes,writes);
  const {cardRevision}=await markOnce(h,request,candidate);
  assert.notEqual(cardRevision,otherRevision);
  await assert.rejects(markOnce(h,request,candidate),deny);
  assert.deepEqual(await projectedCardRevisions(h,request),[cardRevision,cardRevision]);
  await assert.rejects(approveOnce(h,request,candidate),deny);
  await assert.rejects(approveOnce(h,request,candidate,{cardRevision:otherRevision}),deny);
  await assert.rejects(approveOnce(h,request,other,{cardRevision}),deny);
  await assert.rejects(approveOnce(h,request,candidate,{cardRevision,source:{...source,documentId:'other-A'}}),deny);
  const approved=await approveOnce(h,request,candidate,{cardRevision});
  assert.equal(approved.approved,true);
  await assert.rejects(approveOnce(h,request,candidate,{cardRevision}),deny);
  assert.deepEqual(await projectedCardRevisions(h,request),[undefined,undefined]);
  h.restart();
  assert.deepEqual(await projectedCardRevisions(h,otherRequest),[undefined,undefined]);
  await assert.rejects(approveOnce(h,otherRequest,other,{cardRevision:otherRevision}),deny);
});

test('E15 an unknown review write never produces an actionable card even when the row persisted',async()=>{
  for(const stop of ['write-ack','readback']){
    const h=harness(),candidate=onceCandidate(203),request=await h.admit(candidate,onceScope);
    const original=()=>h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId];
    if(stop==='write-ack')h.afterLocalWrite=()=>{throw new Error('lost set ACK');};
    else h.readLocal=(value,key)=>key===CHATGPT_BRIDGE_LEDGER_KEY&&original().cardRevision?{}:value;
    await assert.rejects(markOnce(h,request,candidate),{code:'E_WEBFLOW_AUTO_UNKNOWN'});
    h.afterLocalWrite=()=>{};h.readLocal=value=>value;
    const {cardRevision}=original(),writes=structuredClone(h.writes),deny={code:'E_WEBFLOW_V2_DENIED'};
    assert.ok(cardRevision);
    for(const restart of [false,true]){
      if(restart)h.restart();
      assert.deepEqual(await projectedCardRevisions(h,request),[undefined,undefined]);
      await assert.rejects(markOnce(h,request,candidate),deny);
      await assert.rejects(approveOnce(h,request,candidate,{cardRevision}),deny);
    }
    assert.equal(original().status,'prepared');
    assert.deepEqual(h.writes,writes);
  }
});

test('E15 projects no actionable card if the Worker source or installation fence changes',async()=>{
  for(const fence of ['source','installation']){
    const h=harness(),candidate=onceCandidate(204),request=await h.admit(candidate,onceScope);
    const deny={code:'E_WEBFLOW_V2_DENIED'},writes=structuredClone(h.writes);
    const assertCurrent=()=>{
      if(!current)throw Object.assign(new Error(fence+' changed'),{code:'E_TEST_STALE'});
    };
    let current=false;
    await assert.rejects(markOnce(h,request,candidate,{assertCurrent}),{code:'E_TEST_STALE'});
    assert.deepEqual(h.writes,writes);
    current=true;
    h.afterLocalWrite=()=>{current=false;};
    await assert.rejects(markOnce(h,request,candidate,{assertCurrent}),{code:'E_TEST_STALE'});
    const {cardRevision}=h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId];
    assert.ok(cardRevision);
    assert.deepEqual(await projectedCardRevisions(h,request),[undefined,undefined]);
    await assert.rejects(approveOnce(h,request,candidate,{cardRevision}),deny);
  }
});

test('E15 writes only the exact original request and cannot arm it, including after restart',async()=>{
  for(const withSettings of [false,true]){
    const h=harness();
    if(withSettings){await h.ledger.approveAuto(scope);await h.ledger.setAutoEnabled(true);}
    const candidate=onceCandidate(101),request=await h.admit(candidate,onceScope);
    const other=onceCandidate(102),otherRequest=await h.admit(other,onceScope);
    const settings=structuredClone(h.state[WEBFLOW_AUTO_GRANTS_KEY]);
    const session=structuredClone(h.session),writes=structuredClone(h.writes);
    assert.equal(request.pendingApproval,true);
    await assert.rejects(approveOnce(h,request,other),{code:'E_WEBFLOW_V2_DENIED'});
    const {cardRevision}=await markOnce(h,request,candidate);
    const approved=await approveOnce(h,request,candidate,{cardRevision});
    const rows=h.state[CHATGPT_BRIDGE_LEDGER_KEY],row=rows[request.requestId];
    assert.deepEqual(approved,{requestId:request.requestId,approved:true,protocol:'webflow.task.intent.v2',
      grantId:row.autoGrantId,permitId:row.autoGrantId,epoch:0,expiresAt:h.now+120000});
    assert.deepEqual(row.v2Authorization,{kind:'draft-once',grantId:approved.grantId,permitId:approved.grantId,epoch:approved.epoch,approvedAt:h.now});
    assert.deepEqual(row.scope,onceScope);
    assert.equal(row.status,'approved');
    assert.equal(row.webReady,false);
    assert.equal(rows[otherRequest.requestId].status,'prepared');
    const assertGrant=()=>h.ledger.assertV2WebTaskGrant({requestId:request.requestId,source,scope:onceScope,
      grantId:approved.grantId,epoch:approved.epoch});
    for(const restart of [false,true]){
      if(restart)h.restart();
      assert.deepEqual(await assertGrant(),{allowed:true});
      await assert.rejects(approveOnce(h,request,candidate,{cardRevision}),{code:'E_WEBFLOW_V2_DENIED'});
      await assert.rejects(h.ledger.armWebTask(request.requestId,source),{code:'E_BRIDGE_REPLAY'});
      await assert.rejects(h.ledger.reserve({source,requestId:request.requestId,mode:'auto',candidate,
        turnKey:candidate.turnKey,answerKey:candidate.answerKey,...onceScope}),{code:'E_BRIDGE_REPLAY'});
      assert.equal(await h.ledger.hasPendingWebTasks(),false);
      assert.equal(await h.ledger.claimWebTask({documentId:'original-runner-document',
        verify:async()=>assert.fail('unarmed request was selected')}),null);
    }
    assert.deepEqual(h.state[WEBFLOW_AUTO_GRANTS_KEY],settings);
    assert.deepEqual(h.session,session);
    assert.deepEqual(h.writes,{local:[...writes.local,CHATGPT_BRIDGE_LEDGER_KEY,CHATGPT_BRIDGE_LEDGER_KEY],session:writes.session});
    const fresh=await h.admit(onceCandidate(103),onceScope,{...source,tabId:20,documentId:'new-A'});
    assert.equal(fresh.pendingApproval,true);
    assert.deepEqual(h.state[WEBFLOW_AUTO_GRANTS_KEY],settings);
  }
});

test('D02 one-shot submission binds the reviewed action without enabling or inheriting a standing grant',async()=>{
  const h=harness(),scope={...onceScope,args:{...onceScope.args,send:true}};
  const candidate=onceCandidate(110,scope),request=await h.admit(candidate,scope);
  const review={source,requestId:request.requestId,candidate,scope,assertCurrent:()=>{}};
  const deny={code:'E_WEBFLOW_V2_DENIED'};
  await assert.rejects(markOnce(h,request,candidate,{scope}),deny);
  const {cardRevision}=await h.ledger.markV2SendOnceReviewable(review);
  const confirm=()=>h.ledger.approveV2SendOnce({...review,cardRevision});
  await assert.rejects(approveOnce(h,request,candidate,{scope,cardRevision}),deny);
  await assert.rejects(h.ledger.approveV2SendOnce({...review,cardRevision:crypto.randomUUID()}),deny);
  const [first,second]=await Promise.allSettled([confirm(),confirm()]);
  assert.equal(first.status,'fulfilled');
  assert.equal(second.reason.code,deny.code);
  const permit=first.value;
  const row=await h.ledger.inspectWebTask(request.requestId);
  assert.equal(row.v2Authorization.kind,'send-once');
  assert.equal(row.oneShotPermit.permitId,permit.permitId);
  assert.equal(row.oneShotPermit.jobId,request.jobId);
  assert.equal(h.state[WEBFLOW_AUTO_GRANTS_KEY],undefined);
  assert.equal(await claim(h),null);
  await assert.rejects(dispatchOnce(h,permit,()=>assert.fail('draft handoff on a send')),deny);
  let transfers=0;
  await h.ledger.dispatchV2SendOnceHandoff({...review,grantId:permit.grantId,dispatch:async message=>{
    transfers++;
    await assert.rejects(armOnce(h,message),deny);
    await h.ledger.armV2SendOnce({...message,source,assertCurrent:()=>{}});
  }});
  assert.equal(transfers,1);
  assert.equal((await claim(h)).requestId,request.requestId);
  assert.equal(await claim(h),null);
  const next=await h.admit(onceCandidate(111,scope),scope);
  assert.equal(next.pendingApproval,true);
  assert.equal(h.state[WEBFLOW_AUTO_GRANTS_KEY],undefined);
  await assert.rejects(async()=>h.ledger.markV2SendOnceReviewable({...review,scope:onceScope}),deny);
});

test('E15 rejects stale, prearmed, expired, ambiguous and mismatched pending requests',async()=>{
  const h=harness(),candidate=onceCandidate(104),request=await h.admit(candidate,onceScope);
  const deny={code:'E_WEBFLOW_V2_DENIED'};
  await assert.rejects(markOnce(h,request,candidate,{source:{...source,documentId:'changed'}}),deny);
  await assert.rejects(markOnce(h,request,candidate,{scope:{...onceScope,
    installation:{...onceScope.installation,generation:2}}}),deny);
  await assert.rejects(markOnce(h,request,candidate,{scope:{...onceScope,
    installation:{...onceScope.installation,manifestHash:'a'.repeat(64)}}}),deny);
  const search=candidateFor(105),searchRequest=await h.admit(search);
  await assert.rejects(markOnce(h,searchRequest,search,{scope}),deny);
  const sendScope={...onceScope,args:{...onceScope.args,send:true}};
  const send=onceCandidate(106,sendScope),sendRequest=await h.admit(send,sendScope);
  await assert.rejects(markOnce(h,sendRequest,send,{scope:sendScope}),deny);
  const rows=h.state[CHATGPT_BRIDGE_LEDGER_KEY];
  rows[searchRequest.requestId]=structuredClone(rows[request.requestId]);
  await assert.rejects(markOnce(h,request,candidate),deny);
  delete rows[searchRequest.requestId];
  h.advance(request.expiresAt-h.now);
  await assert.rejects(markOnce(h,request,candidate),deny);
  const prearmed=onceCandidate(107),prearmedRequest=await h.admit(prearmed,onceScope);
  await h.ledger.armWebTask(prearmedRequest.requestId,source);
  await assert.rejects(markOnce(h,prearmedRequest,prearmed),deny);
});

test('E15 OneShotRequestPermit stays independent of AutoSettings pause/restart and rejects source/anchor/revocation drift',async()=>{
  const h=harness(),candidate=onceCandidate(111);
  const request=await h.ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,...structuredClone(onceScope),
    candidate,...trustedTurn('official-anchor-a-111'),allowPending:true});
  const {grantId,epoch}=await approveMarkedOnce(h,request,candidate);
  const permit={requestId:request.requestId,source,scope:onceScope,grantId,epoch};
  await h.ledger.setAutoEnabled(false);
  h.restart();
  assert.deepEqual(await h.ledger.assertV2WebTaskGrant(permit),{allowed:true});
  await h.ledger.setAutoEnabled(true);
  h.restart();
  assert.deepEqual(await h.ledger.assertV2WebTaskGrant(permit),{allowed:true});
  // SPA /c/ route change (sourceUrl drift) or anchor drift rejects.
  await assert.rejects(h.ledger.assertV2WebTaskGrant({...permit,
    source:{...source,url:'https://chatgpt.com/c/another-conversation-route'}}),{code:'E_WEBFLOW_V2_DENIED'});
  h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].originalAAnchorMessageId='tampered-anchor-000';
  await assert.rejects(h.ledger.assertV2WebTaskGrant(permit),{code:'E_WEBFLOW_V2_DENIED'});
  h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].originalAAnchorMessageId='official-anchor-a-111';
  await h.ledger.revokeRequest({source,requestId:request.requestId});
  await assert.rejects(h.ledger.assertV2WebTaskGrant(permit),{code:'E_WEBFLOW_V2_DENIED'});
});

test('historical V2 authorization without a permit kind retains the original arm path',async()=>{
  const h=harness(),candidate=candidateFor(112),request=await h.admit(candidate);
  await approve(h,request,candidate);
  const row=h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId];
  row.v2Authorization={grantId:row.autoGrantId,epoch:row.autoEpoch,approvedAt:h.now};
  h.restart();
  assert.deepEqual(await h.ledger.armWebTask(request.requestId,source),{requestId:request.requestId,ready:true});
  const claimed=await h.ledger.claimWebTask({documentId:'original-runner-document',verify:async()=>()=>{}});
  assert.equal(claimed.requestId,request.requestId);
});

test('E15 respects the original deadline, policy changes and recovery markers across restart',async()=>{
  const h=harness(),candidate=onceCandidate(108),request=await h.admit(candidate,onceScope);
  h.advance(request.expiresAt-h.now-1000);
  const approved=await approveMarkedOnce(h,request,candidate);
  assert.equal(approved.expiresAt,request.expiresAt);
  h.advance(1000);h.restart();
  await assert.rejects(h.ledger.assertV2WebTaskGrant({requestId:request.requestId,source,scope:onceScope,
    grantId:approved.grantId,epoch:approved.epoch}),{code:'E_WEBFLOW_V2_DENIED'});

  const fresh=onceCandidate(109),freshRequest=await h.admit(fresh,onceScope);
  const deny={code:'E_WEBFLOW_V2_DENIED'};
  // Pausing or changing AutoSettings must not touch or block OneShotRequestPermit.
  await h.ledger.setAutoEnabled(false);
  assert.equal(h.session[WEBFLOW_AUTO_GRANTS_KEY],null);
  h.restart();
  h.session[WEBFLOW_AUTO_GRANTS_KEY]={denied:true,revokedTaskIds:[]};
  h.restart();
  const autoIndependentWrites=structuredClone(h.writes);
  const review=await markOnce(h,freshRequest,fresh);
  assert.deepEqual(Object.keys(review).sort(),['cardRevision','jobId','requestId']);
  assert.equal(review.jobId,freshRequest.jobId);
  assert.deepEqual(h.writes,{local:[...autoIndependentWrites.local,CHATGPT_BRIDGE_LEDGER_KEY],session:autoIndependentWrites.session});
  // Pending Bridge revocation fence blocks markOnce without new writes.
  const second=onceCandidate(199),secondRequest=await h.admit(second,onceScope,{...source,documentId:'doc-199'});
  const recoveryWrites=structuredClone(h.writes);
  h.session[CHATGPT_BRIDGE_LEDGER_KEY]={revocationFence:1,all:false,tabIds:[],
    requests:[{requestId:secondRequest.requestId,source:{...source,documentId:'doc-199'}}]};
  await assert.rejects(markOnce(h,secondRequest,second,{source:{...source,documentId:'doc-199'}}),deny);
  assert.deepEqual(h.writes,recoveryWrites);
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][secondRequest.requestId].status,'prepared');
});

test('E15 ambiguous readback and loss of the live fence leave a durable but unarmed permit',async()=>{
  for(const loseReadback of [false,true]){
    const h=harness(),candidate=onceCandidate(110),request=await h.admit(candidate,onceScope);
    if(loseReadback)h.readLocal=(value,key)=>key===CHATGPT_BRIDGE_LEDGER_KEY&&
      value[key]?.[request.requestId]?.status==='approved'?{}:value;
    let checks=0;
    await assert.rejects(approveMarkedOnce(h,request,candidate,{assertCurrent:()=>{
      if(++checks>1)throw Object.assign(new Error('original card expired'),{code:'E_TEST_STALE'});
    }}),{code:loseReadback?'E_WEBFLOW_AUTO_UNKNOWN':'E_TEST_STALE'});
    h.readLocal=value=>value;h.restart();
    assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].webReady,false);
    await assert.rejects(approveOnce(h,request,candidate),{code:'E_WEBFLOW_V2_DENIED'});
    await assert.rejects(h.ledger.armWebTask(request.requestId,source),{code:'E_BRIDGE_REPLAY'});
  }
});

test('E15 directed handoff can await same-queue arm before its transport ACK', {timeout:2000},async()=>{
  const h=harness(),candidate=onceCandidate(113),request=await h.admit(candidate,onceScope);
  const permit=await approveMarkedOnce(h,request,candidate),writes=structuredClone(h.writes);
  let directed;
  const result=await dispatchOnce(h,permit,message=>{
    directed=message;
    const stored=h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId];
    assert.deepEqual(Object.keys(message).sort(),['expiresAt','handoffKey','requestId']);
    assert.equal(message.expiresAt,permit.expiresAt);
    assert.equal(stored.webDraftOnceHandoff.state,'reserved');
    assert.equal(stored.webReady,false);
    assert.equal(JSON.stringify(stored).includes(message.handoffKey),false);
    return armOnce(h,message);
  });
  assert.deepEqual(result,{requestId:request.requestId,dispatched:true,
    ack:{requestId:request.requestId,delivered:true,ready:true}});
  const handoff=h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].webDraftOnceHandoff;
  assert.equal(handoff.state,'received');
  assert.equal(handoff.keyHash,await digestUtf8(directed.handoffKey));
  assert.deepEqual(h.writes,{local:[...writes.local,CHATGPT_BRIDGE_LEDGER_KEY,CHATGPT_BRIDGE_LEDGER_KEY],session:writes.session});
  await assert.rejects(armOnce(h,directed),{code:'E_BRIDGE_REPLAY'});
  await assert.rejects(dispatchOnce(h,permit,()=>assert.fail('duplicate dispatch')),{code:'E_BRIDGE_REPLAY'});
  assert.equal(await h.ledger.hasPendingWebTasks(),true);
  assert.equal((await claim(h)).requestId,request.requestId);
  assert.equal(await claim(h),null);
});

test('E15 navigation and close on other tabs preserve the exact draft approval and claim',async()=>{
  const h=harness(),candidate=onceCandidate(115),request=await h.admit(candidate,onceScope);
  const {cardRevision}=await markOnce(h,request,candidate);
  await h.ledger.revokeSource(source.tabId+1);
  const permit=await approveOnce(h,request,candidate,{cardRevision});
  await h.ledger.closeSource(source.tabId+2);
  await dispatchOnce(h,permit,message=>armOnce(h,message));
  await h.ledger.revokeSource(source.tabId+3);
  assert.equal(await h.ledger.hasPendingWebTasks(),true);
  assert.equal((await claim(h)).requestId,request.requestId);
  assert.equal(await claim(h),null);
});

test('E15 dispatch requires the live approval receipt and positive reservation readback',async()=>{
  for(const stop of ['approval','restart','reservation','revocation','expiry','caller']){
    const h=harness(),candidate=onceCandidate(114),request=await h.admit(candidate,onceScope);
    const row=()=>h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId];
    let permit,revoked,checks=0,dispatches=0;
    if(stop==='approval'){
      h.readLocal=(value,key)=>key===CHATGPT_BRIDGE_LEDGER_KEY&&row().status==='approved'?{}:value;
      await assert.rejects(approveMarkedOnce(h,request,candidate),{code:'E_WEBFLOW_AUTO_UNKNOWN'});
      permit={requestId:request.requestId,grantId:row().autoGrantId};
    }else permit=await approveMarkedOnce(h,request,candidate);
    if(stop==='restart')h.restart();
    const codes={approval:'E_BRIDGE_REPLAY',restart:'E_BRIDGE_REPLAY',reservation:'E_WEBFLOW_AUTO_UNKNOWN',
      revocation:'E_WEBFLOW_V2_DENIED',expiry:'E_BRIDGE_TIMEOUT',caller:'E_TEST_STALE'};
    h.readLocal=(value,key)=>{
      if(key!==CHATGPT_BRIDGE_LEDGER_KEY||row().webDraftOnceHandoff?.state!=='reserved')return value;
      if(stop==='reservation')return {};
      if(stop==='revocation'&&!revoked)revoked=h.ledger.revokeRequest({source,requestId:request.requestId});
      if(stop==='expiry')h.advance(permit.expiresAt-h.now);
      return value;
    };
    await assert.rejects(dispatchOnce(h,permit,()=>{dispatches++;},{assertCurrent:()=>{
      if(stop==='caller'&&++checks===2)throw Object.assign(new Error('handoff fence changed'),{code:'E_TEST_STALE'});
    }}),{code:codes[stop]});
    h.readLocal=value=>value;
    await revoked;
    await assert.rejects(dispatchOnce(h,permit,()=>{dispatches++;}),{code:'E_BRIDGE_REPLAY'});
    assert.equal(dispatches,0);
    assert.equal(row().webReady,false);
    assert.equal(await claim(h),null);
  }
});

test('E15 lost ACK permits only the original live document and in-flight credential to arm',async()=>{
  const h=harness(),candidate=onceCandidate(115),request=await h.admit(candidate,onceScope);
  const permit=await approveMarkedOnce(h,request,candidate);
  let directed,dispatches=0;
  await assert.rejects(dispatchOnce(h,permit,message=>{
    directed=message;dispatches++;
    return Promise.reject(new Error('transport response lost'));
  }),{code:'E_WEBFLOW_HANDOFF_UNKNOWN'});
  assert.equal(h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId].webDraftOnceHandoff.state,'reserved');
  assert.equal(await claim(h),null);
  await assert.rejects(armOnce(h,directed,{source:{...source,documentId:'new-document'}}),{code:'E_BRIDGE_REPLAY'});
  await assert.rejects(armOnce(h,directed,{handoffKey:crypto.randomUUID()}),{code:'E_WEBFLOW_V2_DENIED'});
  await assert.rejects(h.ledger.armWebTask(request.requestId,source),{code:'E_BRIDGE_REPLAY'});
  await assert.rejects(dispatchOnce(h,permit,()=>{dispatches++;}),{code:'E_BRIDGE_REPLAY'});
  assert.deepEqual(await armOnce(h,directed),{requestId:request.requestId,delivered:true,ready:true});
  assert.equal(dispatches,1);
});

test('E15 expired, restarted or ambiguously armed handoffs yield no runnable claim',async()=>{
  for(const stop of ['expiry','restart','readback','deadline-during-write','policy']){
    const h=harness(),candidate=onceCandidate(116),request=await h.admit(candidate,onceScope);
    const permit=await approveMarkedOnce(h,request,candidate);
    let directed;
    await dispatchOnce(h,permit,message=>{directed=message;});
    if(stop==='expiry')h.advance(permit.expiresAt-h.now);
    if(stop==='restart')h.restart();
    if(stop==='policy')await h.ledger.revokeRequest({source,requestId:request.requestId});
    const row=()=>h.state[CHATGPT_BRIDGE_LEDGER_KEY][request.requestId];
    h.readLocal=(value,key)=>{
      if(key!==CHATGPT_BRIDGE_LEDGER_KEY||!row().webReady)return value;
      if(stop==='readback')return {};
      if(stop==='deadline-during-write')h.advance(permit.expiresAt-h.now);
      return value;
    };
    const codes={expiry:'E_BRIDGE_TIMEOUT',restart:'E_BRIDGE_REPLAY',readback:'E_WEBFLOW_AUTO_UNKNOWN',
      'deadline-during-write':'E_BRIDGE_TIMEOUT',policy:'E_BRIDGE_REPLAY'};
    await assert.rejects(armOnce(h,directed),{code:codes[stop]});
    h.readLocal=value=>value;
    assert.equal(row().webReady,['readback','deadline-during-write'].includes(stop));
    assert.equal(await h.ledger.hasPendingWebTasks(),false);
    assert.equal(await claim(h),null);
    h.restart();
    await assert.rejects(armOnce(h,directed),{code:'E_BRIDGE_REPLAY'});
    assert.equal(await claim(h),null);
  }
});
