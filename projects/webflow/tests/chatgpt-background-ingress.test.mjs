import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createWebTaskIngress} from '../../../src/page-events/web-task-ingress.js';
import {createIssueWorkflowAuthorizationHost} from '../trusted/issue-workflow-auth-host.js';
import {createChatGPTTriggerObservations,createWebFlowDiagnosticsHost} from '../trusted/chatgpt-trigger-diagnostics.js';
import {createChatGPTBridgeTriggerLedger,CHATGPT_BRIDGE_LEDGER_KEY,CHATGPT_BRIDGE_PROTOCOL}
  from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {CHATGPT_TASK_PROFILE,WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {encodeValue} from '../../../src/platform/page-port/codec.js';
import {digestUtf8} from '../../../src/platform/protocol.js';
import {REVIEWED_BUILTIN_TASK_RELEASES} from '../../../src/platform/tasks/builtin-releases.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {WEBFLOW_AUTO_GRANTS_KEY} from '../src/auto-grants.js';
import {requiresChatGPTOriginalAProof,assertOriginalADispatchIntent,assertOriginalAReceipt}
  from '../trusted/chatgpt-result-adapter.js';
const originalAProofPolicy=Object.freeze({requiresChatGPTOriginalAProof,assertOriginalADispatchIntent,assertOriginalAReceipt});
const strictVersions=['0.2.0','0.2.1','0.2.2'];
const accountIdentity=['fixture-account-0001',null];
const accountScope=await digestUtf8(JSON.stringify(accountIdentity));
const webflowApp=JSON.parse(await readFile(new URL('../webflow.opendesk-tool.json',import.meta.url),'utf8'));
const strictManifests=Object.fromEntries(await Promise.all([...strictVersions,'0.2.3'].map(async version=>[
  version,JSON.parse(await readFile(new URL(`../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.${version}.opendesk-task.json`,import.meta.url),'utf8')).manifest
])));

for(const version of strictVersions){
function strictAFixture(returnMode,releaseVersion=version,{send=true}={}){
  const release=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>
    row.taskId==='chatgpt.conversation.create'&&row.version===releaseVersion);
  const taskScope={...scope,taskId:release.taskId,args:{prompt:'Review the issue',send},
    ...(returnMode!==undefined?{returnMode}:{}),
    targetUrl:'https://chatgpt.com/',installation:{...scope.installation,version:release.version,
      scriptId:'task:'+release.taskId+':'+release.version,
      manifestHash:release.manifestHash,contentHash:release.sourceHash}};
  const h=fixture({taskScope});
  h.state.manifest=strictManifests[releaseVersion];
  h.state.officialUserMessageId='official-source-a-0001';
  h.state.officialAssistantMessageId='official-assistant-0001';
  h.state.accountScope=accountScope;
  h.state.accountIdentity=accountIdentity;
  const conversationId='6af1df79-ab04-83e8-8e06-db19beebafab';
  h.state.resultValue={kind:'chatgpt.conversation.create.result',version:2,status:'reply-complete',
    send:true,messageConfirmed:true,conversationId,conversationUrl:'https://chatgpt.com/c/'+conversationId,
    sourceUrl:'https://chatgpt.com/',promptChars:taskScope.args.prompt.length,readbackConfirmed:true,
    observedAt:'2026-11-10T12:30:00.000Z',userMessageRef:'1e0eae89-91d5-4b79-9d95-4d02168447d5',
    assistantMessageRef:'b85c4321-cef3-41ba-b1bd-f66cbeff2611',replyText:'Complete B reply'};
  h.state.retainedRun={targetDisposition:'retain-on-success',
    target:{mode:'owned',tabId:22,frameId:0,documentId:'b-document',allowedOrigin:'https://chatgpt.com'},
    retainedTarget:{tabId:22,documentId:'b-document',origin:'https://chatgpt.com',
      url:h.state.resultValue.conversationUrl}};
  h.state.deliveryReplyFactory=async message=>({ok:true,data:{sent:true,userObserved:true,
    aiReplyObserved:false,messageId:'official-a-message-0001',contentSha256:await digestUtf8(message.text)}});
  const completed=h.completed;
  h.completed=()=>completed('fresh-candidate','run-0001','result-0001');
  return h;
}

if(version==='0.2.2')test('R12.1 draft receipt is distinct from message send; no retries',async()=>{
  const h=strictAFixture('draft');h.state.v2=true;
  h.state.deliveryReplyFactory=async message=>({ok:true,data:{drafted:true,sent:false,draftSha256:await digestUtf8(message.text)}});
  const row=await h.completed();
  assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'drafted');
  const saved=await h.ledger.inspectWebTask(row.requestId);
  assert.equal(saved.webDelivery,'drafted');assert.equal(saved.webObservation.delivery,'drafted');
  assert.equal(saved.webObservation.draftSha256,saved.webDispatchIntent.contentSha256);
  assert.equal(saved.webObservation.messageId,undefined);assert.equal(saved.webObservation.aiReplyObserved,undefined);
  h.restart();
  assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'drafted');
  assert.equal((await h.handle('history',{source},h.panel))[0].receipt.delivery,'drafted');
  assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,1);
  assert.equal(h.sent.find(m=>m.message.kind==='deliver').message.returnMode,'draft');
  assert.equal(h.sent.filter(m=>m.message.kind==='workflow-read-a').length,0);
  assert.equal(h.runs.length,1);
});
if(version==='0.2.2')test('R12.1 draft lost ACK, wrong SHA or send receipt stays UNKNOWN, never refills',async()=>{
  for(const failure of ['lost','sha','sent']){
    const h=strictAFixture('draft');h.state.v2=true;
    if(failure==='lost')h.state.deliveryError=true;
    if(failure==='sha')h.state.deliveryReply={ok:true,data:{drafted:true,sent:false,draftSha256:'0'.repeat(64)}};
    const row=await h.completed();
    await assert.rejects(h.handle('settle',{requestId:row.requestId}));
    h.restart();
    assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'unknown');
    assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,1);
    assert.equal(h.sent.filter(m=>m.message.kind==='workflow-read-a').length,0);
    assert.equal((await h.handle('history',{source},h.panel))[0].receipt.value.replyText,'Complete B reply');
  }
});
if(version==='0.2.2')test('R12.1 explicit send retains exact official A receipt and one dispatch',async()=>{
  const h=strictAFixture('send');h.state.v2=true;
  const row=await h.completed();
  assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'confirmed');
  const saved=await h.ledger.inspectWebTask(row.requestId);
  assert.equal(saved.webDelivery,'delivered');assert.equal(saved.webObservation.contentSha256,saved.webDispatchIntent.contentSha256);
  assert.equal(saved.webObservation.messageId,'official-a-message-0001');
  h.restart();assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'confirmed');
  assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,1);
  assert.equal(h.sent.find(m=>m.message.kind==='deliver').message.returnMode,'send');
  assert.equal(h.runs.length,1);
});
if(version==='0.2.2')test('R10 late A ACK cannot supersede a failed original-message read after restart',async()=>{
  const h=strictAFixture('send');h.state.v2=true;
  const row=await h.completed();
  const reply=h.state.deliveryReplyFactory;
  h.state.deliveryReplyFactory=async message=>{
    h.restart();
    h.state.readAError=Error('unconfirmed');
    await h.handle('reconcile');
    return reply(message);
  };
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_BRIDGE_REPLAY'});
  const unknown=await h.ledger.inspectWebTask(row.requestId);
  assert.equal(unknown.webObservation.delivery,'unknown');
  assert.equal(unknown.webDeliveryStages.confirmedAt,undefined);
  h.state.readAError=null;
  assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'confirmed');
  assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,1);
});
if(version==='0.2.2')for(const noReturnVersion of ['0.2.2','0.2.3'])test(`R12 ${noReturnVersion} no-return settles original B after A closes, without dispatch or replay`,async()=>{
  const h=strictAFixture('none',noReturnVersion);h.state.v2=true;
  const row=await h.completed();
  await h.ledger.closeSource(row.source.tabId);h.state.sourceValid=false;
  assert.equal(await h.ledger.hasPendingWebTasks(),true);
  const first=await h.handle('settle',{requestId:row.requestId});
  assert.equal(first.delivery,'not-required');
  const saved=await h.ledger.inspectWebTask(row.requestId);
  assert.equal(saved.webDelivery,'not-required');
  assert.equal(saved.webObservation.persistence,'verified');
  assert.equal(saved.webObservation.runId,'run-0001');
  assert.equal(saved.webObservation.resultId,'result-0001');
  assert.equal(saved.webDispatchIntent,undefined);
  h.restart();
  assert.deepEqual(await h.handle('settle',{requestId:row.requestId}),first);
  assert.equal(await h.ledger.hasPendingWebTasks(),false);
  const history=(await h.handle('history',{},h.panel))[0].receipt;
  assert.equal(history.persistence,'verified');
  assert.equal(history.value.replyText,'Complete B reply');
  assert.equal(history.delivery,'not-required');
  await assert.rejects(h.handle('query',{requestId:row.requestId},h.page));
  assert.equal(h.runs.length,1);assert.equal(h.results.length,1);
  assert.equal(h.sent.filter(m=>['deliver','workflow-read-a'].includes(m.message.kind)).length,0);
  await assert.rejects(h.ledger.markWebTaskDelivery(row.requestId,'dispatching'));
});
if(version==='0.2.2')for(const noReturnVersion of ['0.2.2','0.2.3'])test(`R12.1 ${noReturnVersion} closed independent history never survives explicit revocation or navigation`,async()=>{
  for(const deny of ['request','all','auto','navigation','permission','result']){
    const h=strictAFixture('none',noReturnVersion);h.state.v2=true;
    const row=await h.completed();
    if(deny==='navigation')await h.ledger.revokeSource(row.source.tabId);
    else await h.ledger.closeSource(row.source.tabId);
    h.state.sourceValid=false;
    await h.handle('settle',{requestId:row.requestId});
    if(deny==='request')await h.ledger.revokeRequest({source:row.source,requestId:row.requestId});
    if(deny==='all')await h.ledger.revokeApprovals();
    if(deny==='auto')await h.ledger.revokeAuto('chatgpt.conversation.create');
    if(deny==='permission')h.state.permissionDenied=true;
    if(deny==='result')h.state.resultDenied=true;
    h.restart();
    const history=(await h.handle('history',{},h.panel))[0];
    const {receipt}=history;
    assert.equal(receipt.persistence,'not-available',deny);
    assert.equal(receipt.value,undefined,deny);
    assert.equal(history.candidate,undefined,deny);
    assert.equal(history.scope.args,undefined,deny);
    assert.doesNotMatch(JSON.stringify(history),/Review the issue/u,deny);
    assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,0);
    assert.equal(await h.handle('claim'),null);
  }
});
if(version==='0.2.2')for(const noReturnVersion of ['0.2.2','0.2.3'])test(`R12.1 ${noReturnVersion} revocation during detached history snapshot fences disclosure`,async()=>{
  const h=strictAFixture('none',noReturnVersion);h.state.v2=true;
  const row=await h.completed();
  await h.ledger.closeSource(row.source.tabId);h.state.sourceValid=false;
  await h.handle('settle',{requestId:row.requestId});
  h.state.onSnapshot=()=>h.ledger.revokeApprovals();
  const receipt=(await h.handle('history',{},h.panel))[0].receipt;
  assert.equal(receipt.persistence,'not-available');assert.equal(receipt.value,undefined);
  assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,0);
});
if(version==='0.2.2')test('revoked site access fences publication but permits metadata settlement of a released Run',async()=>{
  const h=strictAFixture('none','0.2.3');h.state.v2=true;
  h.values[TOOL_REVOCATION_EPOCHS_STORE]={webflow:crypto.randomUUID()};
  const {requestId}=await h.completed();
  h.state.permissionDenied=true;
  const settled=await h.handle('settle',{requestId});
  assert.equal(settled.delivery,'not-required');
  assert.deepEqual(await h.handle('settle',{requestId}),settled);
  const row=await h.ledger.inspectWebTask(requestId);
  assert.equal(row.webObservation.resultId,'result-0001');
  assert.equal(row.releasedFact,undefined);
  await assert.rejects(h.handle('query',{requestId},h.page),{code:'E_WEB_TASK_SOURCE'});
  const [entry]=await h.handle('history',{source},h.panel);
  assert.equal(entry.receipt.persistence,'not-available');
  assert.equal(entry.receipt.value,undefined);
  assert.equal(h.runs.length,1);
  assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,0);
});
if(version==='0.2.2')test('reinstall between release and history blocks the prior subscription in both readers',async()=>{
  const h=strictAFixture('none','0.2.3');h.state.v2=true;
  h.values[TOOL_REVOCATION_EPOCHS_STORE]={webflow:crypto.randomUUID()};
  const {requestId}=await h.completed();
  await h.handle('settle',{requestId});
  h.restart();
  assert.equal((await h.handle('query',{requestId},h.page)).resultId,'result-0001');
  h.values[TOOL_REVOCATION_EPOCHS_STORE]={webflow:crypto.randomUUID()};
  await assert.rejects(h.handle('query',{requestId},h.page),{code:'E_WEB_TASK_REVOKED'});
  const [entry]=await h.handle('history',{source},h.panel);
  assert.equal(entry.receipt.persistence,'not-available');
  assert.equal(entry.receipt.value,undefined);
  assert.equal(entry.jobId,undefined);
  assert.equal(h.runs.length,1);
});
if(version==='0.2.2')test('R1.1 no-return settlement query follows the live ChatGPT route in the original document',async()=>{
  const h=strictAFixture('none','0.2.3');h.state.v2=true;
  const row=await h.completed();
  await h.handle('settle',{requestId:row.requestId});
  const request={requestId:row.requestId};
  const sender={...h.page,url:'https://chatgpt.com/'};
  assert.deepEqual(await h.handle('query',request,sender),{
    requestId:row.requestId,state:'completed',runId:'run-0001',resultId:'result-0001',delivery:'not-required'
  });
  await assert.rejects(h.handle('query',request,{...sender,documentId:'old-document'}),{code:'E_WEB_TASK_SOURCE'});
  await assert.rejects(h.handle('query',request,{...sender,url:'https://example.com/'}),{code:'E_WEB_TASK_SOURCE'});
  h.state.permissionDenied=true;
  await assert.rejects(h.handle('query',request,sender),{code:'E_WEB_TASK_SOURCE'});
  assert.equal(h.runs.length,1);
  assert.equal(h.results.length,1);
  assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,0);
});
if(version==='0.2.2')for(const noReturnVersion of ['0.2.2','0.2.3'])test(`R12 ${noReturnVersion} no-return refuses denied Durable Result and preserves no-send fence`,async()=>{
  const h=strictAFixture('none',noReturnVersion);h.state.v2=true;
  const row=await h.completed();h.state.resultDenied=true;
  await assert.rejects(h.handle('settle',{requestId:row.requestId}));
  assert.notEqual((await h.ledger.inspectWebTask(row.requestId)).webDelivery,'not-required');
  assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,0);
  await assert.rejects(h.ledger.markWebTaskDelivery(row.requestId,'dispatching'));
});
if(version==='0.2.2')for(const noReturnVersion of ['0.2.2','0.2.3'])test(`R12 ${noReturnVersion} no-return failed/stopped results settle without A delivery or a pending Host`,async()=>{
  for(const state of ['failed','stopped']){
    const h=strictAFixture('none',noReturnVersion);h.state.v2=true;
    const row=await h.completed();
    h.runs[0].state=state;h.results[0].state=state;
    h.results[0].outcome={ok:false,error:{code:'E_CHAT_CREATE_DRAFT',message:'Existing draft preserved'}};
    const settled=await h.handle('settle',{requestId:row.requestId});
    assert.equal(settled.state,state);assert.equal(settled.delivery,'not-required');
    const saved=await h.ledger.inspectWebTask(row.requestId);
    assert.equal(saved.webObservation.execution,state);
    assert.equal(saved.webObservation.error.code,'E_CHAT_CREATE_DRAFT');
    assert.equal(saved.webObservation.persistence,'verified');
    assert.equal(saved.webObservation.release,'released');
    assert.equal(await h.ledger.hasPendingWebTasks(),false);
    h.restart();
    assert.deepEqual(await h.handle('settle',{requestId:row.requestId}),settled);
    const query=await h.handle('query',{requestId:row.requestId},h.page);
    assert.equal(query.state,state);assert.equal(query.delivery,'not-required');
    assert.equal(query.runId,'run-0001');assert.equal(query.resultId,'result-0001');
    const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
    assert.equal(receipt.execution,state);assert.equal(receipt.error.code,'E_CHAT_CREATE_DRAFT');
    assert.equal(receipt.persistence,'verified');assert.equal(receipt.value,undefined);
    assert.equal(h.sent.filter(m=>['deliver','workflow-read-a'].includes(m.message.kind)).length,0);
    assert.equal(h.runs.length,1);assert.equal(h.results.length,1);
    await assert.rejects(h.ledger.markWebTaskDelivery(row.requestId,'dispatching'));
    await assert.rejects(h.ledger.recordWebTaskNoReturn(row.requestId,{runId:'run-0001',resultId:'result-0001',
      hostDocumentId:h.owner.documentId}));
    await assert.rejects(h.ledger.recordWebTaskNoReturn(row.requestId,{runId:'run-0001',resultId:'result-0001',
      hostDocumentId:h.owner.documentId,execution:state,error:{code:'E_DIFFERENT',message:'changed'}}));
  }
});
if(version==='0.2.2')test('V2 Worker admits with no Side Panel, then submits its reviewed no-return request only once',async()=>{
  const h=strictAFixture('none','0.2.3');h.state.v2=true;h.state.panelClosed=true;
  const pending=await h.admit('fresh-candidate',{...h.page,url:'https://chatgpt.com/'});
  assert.deepEqual(pending.source,source);
  assert.equal(pending.pendingApproval,true);
  assert.equal(pending.executionOwner,'background');
  assert.equal(pending.installation.version,'0.2.3');
  assert.equal(await h.handle('claim'),null);
  await assert.rejects(h.ready(pending),{code:'E_WEBFLOW_V2_DENIED'});
  assert.equal(h.state.ensures,0);assert.equal(h.runs.length,0);
  await assert.rejects(h.admit(),{code:'E_BRIDGE_REPLAY'});
  const request=await h.ledger.inspectWebTask(pending.requestId);
  await h.ledger.approveV2Pending({source,requestId:pending.requestId,candidate:request.candidate,scope:request.scope});
  await assert.rejects(h.ledger.approveV2Pending({source,requestId:pending.requestId,candidate:request.candidate,scope:request.scope}));
  await h.ready(pending);
  await assert.rejects(h.ready(pending),{code:'E_BRIDGE_REPLAY'});
  const claimed=await h.handle('claim');
  assert.equal(claimed.requestId,pending.requestId);
  assert.equal(claimed.reconcileAdmission,true);
  assert.deepEqual(claimed.target,{mode:'owned',url:'https://chatgpt.com/'});
  // S3c: Offscreen cannot invoke admission fence before start() has recorded claimAttempted.
  await assert.rejects(h.ingress.verifyOffscreenAdmissionFence(claimed,h.owner),{code:'E_WEB_TASK_OWNER'});
  let controllerCalls=0;
  const start=()=>h.ledger.withControllerAdmission({...claimed,paramsWire:encodeValue(claimed.params)},()=>{
    controllerCalls++;throw Error('start ACK lost');
  },row=>h.ingress.verifySubmission(row,h.owner));
  await assert.rejects(start(),/start ACK lost/);
  // S4: Only the original Offscreen document can reconcile after start() was attempted.
  await h.ingress.verifyOffscreenAdmissionFence(claimed,h.owner);
  await assert.rejects(h.ingress.verifyOffscreenAdmissionFence(claimed,h.panel),{code:'E_WEB_TASK_OWNER'});
  h.restart();
  assert.equal((await h.handle('query',{requestId:pending.requestId},h.page)).state,'UNKNOWN');
  assert.equal(await h.handle('claim'),null);
  await assert.rejects(start());
  assert.equal(controllerCalls,1);
  assert.equal(h.sent.filter(m=>['deliver','workflow-read-a'].includes(m.message.kind)).length,0);
});

if(version==='0.2.2')test('expired once review keeps its status after reopen without disclosing the card or prompt',async()=>{
  const h=strictAFixture('none','0.2.3',{send:false});h.state.v2=true;
  const {requestId}=await h.admit();
  const row=await h.ledger.inspectWebTask(requestId);
  const history=()=>h.handle('history',{sourceUrl:source.url,reviewSource:source},h.panel);
  h.state.now=row.expiresAt-1;
  assert.equal((await history())[0].reviewExpiresAt,row.expiresAt);
  h.state.now=row.expiresAt;
  h.restart();
  const [expired]=await history();
  assert.equal(expired.reviewExpiresAt,row.expiresAt);
  assert.equal(expired.draftOnceReview,undefined);
  assert.equal(expired.scope.args,undefined);
  assert.equal(expired.candidate,undefined);
  assert.equal((await h.handle('history',{sourceUrl:source.url},h.panel))[0].reviewExpiresAt,undefined);
  await assert.rejects(h.handle('approve-draft-once',{source,requestId,cardRevision:row.cardRevision},h.panel));
  assert.equal(h.state.ensures,0);
});

if(version==='0.2.2')test('V2 draft-once reaches the original runner only after receipt by the original document',async()=>{
  const h=strictAFixture('none','0.2.3',{send:false});h.state.v2=true;
  const pending=await h.admit(),{requestId}=pending;
  const row=await h.ledger.inspectWebTask(requestId);
  const {cardRevision}=row;
  assert.ok(cardRevision);
  const settings=h.values[WEBFLOW_AUTO_GRANTS_KEY];
  const [record]=await h.handle('history',{sourceUrl:source.url,reviewSource:source},h.panel);
  assert.ok(row.jobId);
  assert.equal(pending.jobId,row.jobId);
  assert.equal(record.jobId,row.jobId);
  assert.deepEqual(record.draftOnceReview,{cardRevision,expiresAt:row.expiresAt,
    candidateId:row.candidate.candidateId,prompt:row.scope.args.prompt});
  h.state.currentDocumentId='other-doc';
  const [otherDocument]=await h.handle('history',{sourceUrl:source.url,
    reviewSource:{...source,documentId:'other-doc'}},h.panel);
  assert.equal(otherDocument.draftOnceReview,undefined);
  h.state.currentDocumentId=source.documentId;
  await assert.rejects(h.ready(pending),{code:'E_WEBFLOW_V2_DENIED'});
  assert.equal(h.state.ensures,0);
  let handoff;
  h.state.onDraftHandoff=async message=>{
    handoff=message;
    await assert.rejects(h.ready(pending,'11111111-1111-4111-8111-111111111111'),{code:'E_WEBFLOW_V2_DENIED'});
    assert.equal(h.state.ensures,0);
    return {ok:true,data:await h.ready(pending,message.handoffKey)};
  };
  const approval={source,requestId,cardRevision};
  await assert.rejects(h.handle('approve-draft-once',approval,h.page));
  await assert.rejects(h.handle('approve-draft-once',{...approval,cardRevision:'stale'},h.panel),{code:'E_WEBFLOW_V2_DENIED'});
  assert.deepEqual(await h.handle('approve-draft-once',approval,h.panel),{requestId,ready:true});
  await assert.rejects(h.handle('approve-draft-once',approval,h.panel),{code:'E_WEBFLOW_V2_DENIED'});
  const handoffs=h.sent.filter(row=>row.message.kind==='draft-once-handoff');
  assert.equal(handoffs.length,1);
  assert.deepEqual(handoffs[0].options,{documentId:source.documentId});
  assert.equal(h.values[WEBFLOW_AUTO_GRANTS_KEY],settings);
  assert.equal(h.state.ensures,1);
  await assert.rejects(h.ready(pending,handoff.handoffKey),{code:'E_BRIDGE_REPLAY'});
  const claimed=await h.handle('claim');
  assert.equal(claimed.requestId,requestId);
  assert.deepEqual(claimed.params,row.scope.args);
  assert.equal(await h.handle('claim'),null);
  assert.equal(h.state.ensures,1);
  assert.equal(h.runs.length,0,'arming and claiming do not submit a Controller Run');
});

if(version==='0.2.2')test('UI12 revoking a received handoff before claim proves no Controller started',async()=>{
  const h=strictAFixture('none','0.2.3',{send:false});h.state.v2=true;
  const pending=await h.admit(),{requestId}=pending;
  const {cardRevision}=await h.ledger.inspectWebTask(requestId);
  h.state.onDraftHandoff=async message=>({ok:true,data:await h.ready(pending,message.handoffKey)});
  await h.handle('approve-draft-once',{source,requestId,cardRevision},h.panel);
  await h.ledger.revokeRequest({source,requestId});
  h.restart();
  assert.equal(await h.handle('claim'),null);
  const [record]=await h.handle('history',{source},h.panel);
  assert.equal(record.receipt.execution,'not-started');
  assert.equal(record.receipt.release,'not-started');
  assert.equal(h.runs.length,0);
});

if(version==='0.2.2')test('V2 draft-once cancellation or lost handoff ACK cannot dispatch again',async()=>{
  for(const cancel of [true,false]){
    const h=strictAFixture('none','0.2.3',{send:false});h.state.v2=true;
    const {requestId}=await h.admit();
    const {cardRevision}=await h.ledger.inspectWebTask(requestId);
    const approval={source,requestId,cardRevision};
    if(cancel)await h.ledger.revokeRequest({requestId,source});
    else h.state.onDraftHandoff=()=>{throw Error('handoff ACK lost');};
    await assert.rejects(h.handle('approve-draft-once',approval,h.panel),
      {code:cancel?'E_WEBFLOW_V2_DENIED':'E_WEBFLOW_HANDOFF_UNKNOWN'});
    h.restart();
    assert.equal(await h.handle('claim'),null);
    await assert.rejects(h.handle('approve-draft-once',approval,h.panel),{code:'E_WEBFLOW_V2_DENIED'});
    const [record]=await h.handle('history',{sourceUrl:source.url,reviewSource:source},h.panel);
    assert.equal(record.requestId,requestId);
    assert.equal(record.draftOnceReview,undefined);
    assert.equal(record.receipt.execution,cancel?'not-started':'unknown');
    assert.equal(h.sent.filter(row=>row.message.kind==='draft-once-handoff').length,cancel?0:1);
    assert.equal(h.state.ensures,0);
    assert.equal(h.runs.length,0);
  }
});

if(version==='0.2.2')test('account change during a history snapshot drops the entire row before disclosure',async()=>{
  const h=strictAFixture('none','0.2.3');h.state.v2=true;
  const {requestId}=await h.completed();
  await h.handle('settle',{requestId});
  h.state.onSnapshot=()=>{h.state.accountIdentity=['other-account',null];};
  assert.deepEqual(await h.handle('history',{source},h.panel),[]);
  assert.deepEqual(h.state.accountIdentity,['other-account',null]);
  h.state.accountIdentity=null;
  h.state.onSnapshot=()=>assert.fail('account witness must precede the Result read');
  assert.deepEqual(await h.handle('history',{source},h.panel),[]);
  h.state.accountIdentity=accountIdentity;
  h.state.onSnapshot=null;
  assert.equal((await h.handle('history',{source},h.panel))[0].requestId,requestId);
});

if(version==='0.2.2')test('V2 close-only history stops disclosing the original Result at its body deadline',async()=>{
  const h=strictAFixture('none','0.2.3');h.state.v2=true;
  const pending=await h.completed(),original=await h.ledger.inspectWebTask(pending.requestId);
  await h.ledger.closeSource(original.source.tabId);h.state.sourceValid=false;
  const settled=await h.handle('settle',{requestId:pending.requestId});
  assert.equal(settled.delivery,'not-required');
  h.state.now=original.expiresAt-1;
  const before=(await h.handle('history',{},h.panel))[0].receipt;
  assert.equal(before.value.replyText,'Complete B reply');
  h.state.onSnapshot=()=>{h.state.now=original.expiresAt;};
  const crossed=(await h.handle('history',{},h.panel))[0].receipt;
  assert.equal(crossed.value,undefined);
  assert.equal(crossed.error.code,'E_WEB_TASK_HISTORY_EXPIRED');
  h.state.onSnapshot=()=>assert.fail('expired bodies cannot invoke the Result snapshot');
  h.restart();
  const expired=(await h.handle('history',{},h.panel))[0].receipt;
  assert.equal(expired.value,undefined);
  assert.equal(expired.error.code,'E_WEB_TASK_HISTORY_EXPIRED');
  assert.equal(h.results.length,1,'history cutoff leaves the original Durable Result intact');
  assert.equal(h.results[0].resultId,settled.resultId);
});

if(version==='0.2.2')test('V2 separates Web Flow registration, installation and source denials',async()=>{
  for(const [arrange,code] of [
    [h=>delete h.values[SIDEBAR_TOOL_STORE],'E_WEBFLOW_NOT_REGISTERED'],
    [h=>{h.values[SIDEBAR_TOOL_ENABLE_STORE]={webflow:false};},'E_TOOL_DISABLED'],
    [h=>{h.state.taskError=Object.assign(Error('available, not installed'),{code:'E_TASK_NOT_INSTALLED'});},'E_TASK_NOT_INSTALLED'],
    [h=>{h.state.manifest={...h.state.manifest,taskId:'different.script'};},'E_WEBFLOW_TARGET_BINDING'],
    [h=>{h.state.permissionDenied=true;},'E_WEB_TASK_SOURCE'],
    [h=>{h.state.documentChanged=true;},'E_WEB_TASK_SOURCE']
  ]){
    const h=strictAFixture('none','0.2.3');h.state.v2=true;arrange(h);
    await assert.rejects(h.admit(),{code});
    assert.deepEqual(await h.ledger.listWebTasks({source}),[]);
    assert.equal(h.state.ensures,0);assert.equal(h.runs.length,0);
  }
  const h=strictAFixture('none','0.2.3');h.state.v2=true;
  const row=await h.admit();const saved=await h.ledger.inspectWebTask(row.requestId);
  await h.ledger.approveV2Pending({source,requestId:row.requestId,candidate:saved.candidate,scope:saved.scope});
  await h.ready(row);
  h.values[SIDEBAR_TOOL_ENABLE_STORE]={webflow:false};
  assert.equal(await h.handle('claim'),null);
  assert.equal(h.runs.length,0);
});

if(version==='0.2.2')test('Developer simulation shares V2 parsing and exact matching without the online ledger',async()=>{
  const h=strictAFixture('none','0.2.3');
  const raw={protocol:'webflow.task.intent.v2',candidateId:'simulate-001',taskId:'chatgpt.conversation.create',
    args:{prompt:'private fixture text',send:true},returnMode:'none'};
  const preview=async input=>h.handle('diagnostic-simulate',{input:typeof input==='string'?input:JSON.stringify(input)},h.panel);
  assert.deepEqual(await preview(raw),{source:'simulation',stages:[{stage:'parse',status:'confirmed'},
    {stage:'match',status:'confirmed'}],match:{taskId:raw.taskId,version:'0.2.3'}});
  const fence=String.fromCharCode(96).repeat(3);
  assert.deepEqual(await preview(fence+'opendesk-task\n'+JSON.stringify(raw)+'\n'+fence),await preview(raw));
  for(const [input,code,stage] of [
    ['{bad JSON','E_BRIDGE_FORMAT','parse'],
    [{...raw,taskId:'unknown.script'},'E_WEBFLOW_TARGET_BINDING','match'],
    [{...raw,args:{...raw.args,strictField:'wrong'}},'E_WEBFLOW_V2_SCHEMA','match']
  ])assert.deepEqual((await preview(input)).stages.at(-1),{stage,status:'rejected',code});
  h.state.taskError=Object.assign(Error('contains private data'),{code:'E_TASK_NOT_INSTALLED'});
  assert.deepEqual((await preview(raw)).stages.at(-1),{stage:'match',status:'rejected',code:'E_TASK_NOT_INSTALLED'});
  await assert.rejects(h.handle('diagnostic-simulate',{input:JSON.stringify(raw)},h.page));
  h.state.standard=true;h.restart();
  await assert.rejects(preview(raw),{code:'E_WEBFLOW_DEVELOPER_REQUIRED'});
  assert.equal(h.values[CHATGPT_BRIDGE_LEDGER_KEY],undefined);
  assert.equal(h.replyChecks,0);assert.equal(h.runs.length,0);assert.equal(h.state.ensures,0);assert.deepEqual(h.sent,[]);
});

if(version==='0.2.2')test('UI12 a terminal Controller cannot prove a pending page effect was cancelled',async()=>{
  for(const state of ['failed','stopped']){
    const h=strictAFixture('none','0.2.3');h.state.v2=true;
    const {requestId}=await h.completed();
    Object.assign(h.runs[0],{state,outcomeUncertain:true});
    Object.assign(h.results[0],{state,outcome:{ok:false,error:{code:'E_CANCELLED',message:'Stopped'}}});
    await assert.rejects(h.handle('settle',{requestId}),{code:'E_BRIDGE_OUTCOME_UNKNOWN'});
    h.restart();
    const query=await h.handle('query',{requestId},h.page);
    assert.equal(query.state,'UNKNOWN');
    assert.equal(query.runId,h.runs[0].runId);
    const [record]=await h.handle('history',{source},h.panel);
    assert.equal(record.receipt.execution,'unknown');
    assert.equal(record.receipt.delivery,'not-required');
    assert.equal(record.receipt.runId,h.runs[0].runId);
    assert.equal(record.receipt.resultId,h.runs[0].resultId);
    assert.equal(record.receipt.release,'released');
    assert.equal(record.receipt.value,undefined);
    assert.equal((await h.ledger.inspectWebTask(requestId)).webDelivery,undefined);
    assert.equal(await h.handle('claim'),null);
  }
});

if(version==='0.2.2')test('R12 no-return failure cannot settle a denied or mismatched Durable Result',async()=>{
  for(const invalid of ['denied','revision','identity','outcome','uncertain']){
    const h=strictAFixture('none','0.2.3');h.state.v2=true;
    const row=await h.completed();h.runs[0].state='failed';h.results[0].state='failed';
    h.results[0].outcome={ok:false,error:{code:'E_CHAT_CREATE_DRAFT',message:'Existing draft preserved'}};
    if(invalid==='denied')h.state.resultDenied=true;
    if(invalid==='revision')h.results[0].revision.sourceHash='0'.repeat(64);
    if(invalid==='identity')h.results[0].resultId='different-result';
    if(invalid==='outcome')h.results[0].outcome.ok=true;
    if(invalid==='uncertain')h.runs[0].outcomeUncertain=true;
    await assert.rejects(h.handle('settle',{requestId:row.requestId}));
    assert.notEqual((await h.ledger.inspectWebTask(row.requestId)).webDelivery,'not-required');
    assert.equal(h.sent.filter(m=>m.message.kind==='deliver').length,0);
  }
});
if(version==='0.2.2')test('R11 0.2.2 non-official B turn references cannot authorize any A delivery',async()=>{
  for(const key of ['userMessageRef','assistantMessageRef']){
    const h=strictAFixture();h.state.resultValue[key]='turn:'+key;
    await h.approve();const row=await h.completed();
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_BRIDGE_RESULT'});
    h.restart();
    const history=await h.handle('history',{source},h.panel);
    assert.equal(history[0].receipt.persistence,'not-available');
    assert.equal(history[0].receipt.value,undefined);
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,undefined);
    assert.equal(h.sent.filter(item=>['deliver','workflow-read-a'].includes(item.message.kind)).length,0);
    assert.equal(h.runs.length,1);assert.equal(h.results.length,1);
  }
});

test(`R11 ${version} new strict V1 and V2 requests without a trusted official A anchor cannot admit or run B`,async()=>{
  for(const v2 of [false,true]){
    const h=strictAFixture();delete h.state.officialUserMessageId;h.state.v2=v2;await h.approve();
    await assert.rejects(h.admit(),{code:'E_CHAT_DELIVERY_PROOF'});
    assert.deepEqual(await h.ledger.listWebTasks(),[]);
    assert.equal(await h.handle('claim'),null);
    await h.handle('reconcile');h.restart();
    assert.equal(await h.handle('claim'),null);
    assert.deepEqual(await h.ledger.listWebTasks(),[]);
    assert.equal(h.state.ensures,0);assert.equal(h.runs.length,0);assert.equal(h.results.length,0);
    assert.equal(h.sent.filter(item=>['deliver','workflow-read-a'].includes(item.message.kind)).length,0);
  }
});

test(`R11 ${version} reviewed send freezes original A text and requires complete matching official proof`,async()=>{
  for(const invalid of ['missing','id-only','sha-only','bad-id','bad-sha']){
    const h=strictAFixture();await h.approve();const row=await h.completed();
    h.state.deliveryReplyFactory=async message=>{
      const data={sent:true,userObserved:true,aiReplyObserved:false};
      if(!['missing','sha-only'].includes(invalid))data.messageId=invalid==='bad-id'?'bad id':'official-a-message-0001';
      if(!['missing','id-only'].includes(invalid))data.contentSha256=invalid==='bad-sha'?'a'.repeat(64):await digestUtf8(message.text);
      return {ok:true,data};
    };
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_CHAT_DELIVERY_PROOF'});
    const saved=await h.ledger.inspectWebTask(row.requestId);
    assert.equal(saved.webDelivery,'dispatching');assert.equal(saved.webObservation.delivery,'unknown');
    const original=h.sent.find(item=>item.message.kind==='deliver').message;
    assert.deepEqual(saved.webDispatchIntent,{runId:'run-0001',resultId:'result-0001',
      contentSha256:await digestUtf8(original.text),anchorMessageId:'official-source-a-0001',
      workflowId:row.requestId,deliveryKey:'result-0001',authorizationRef:saved.autoGrantId});
    // Even the ledger's direct confirmation path cannot downgrade strictness.
    const receipt={source,runId:'run-0001',resultId:'result-0001',aiReplyObserved:false};
    await assert.rejects(h.ledger.confirmWebTaskDelivery(row.requestId,receipt),{code:'E_CHAT_DELIVERY_PROOF'});
    await assert.rejects(h.ledger.confirmWebTaskDelivery(row.requestId,{...receipt,
      messageId:'official-a-message-0001',contentSha256:'0'.repeat(64)}),{code:'E_CHAT_DELIVERY_PROOF'});
    await assert.rejects(h.ledger.markWebTaskDelivery(row.requestId,'delivered'),{code:'E_CHAT_DELIVERY_PROOF'});
    h.restart();await h.handle('settle',{requestId:row.requestId});
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  }
});

test(`R11 ${version} reviewed original A proof confirms atomically and persists across worker restart`,async()=>{
  const h=strictAFixture();await h.approve();const row=await h.completed();
  const reply=h.state.deliveryReplyFactory;
  h.state.deliveryReplyFactory=async message=>{
    const receipt=await reply(message);h.state.replyValid=false;return receipt;
  };
  await h.handle('settle',{requestId:row.requestId});h.restart();
  const saved=await h.ledger.inspectWebTask(row.requestId);
  assert.equal(saved.webDelivery,'delivered');assert.equal(saved.webObservation.messageId,'official-a-message-0001');
  assert.equal(saved.webObservation.contentSha256,saved.webDispatchIntent.contentSha256);
  await h.handle('settle',{requestId:row.requestId});
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
});

test(`R11 ${version} missing or incomplete composed proof policy cannot dispatch or confirm`,async()=>{
  for(const policy of [undefined,Object.freeze({}),{...originalAProofPolicy}]){
    const h=strictAFixture();await h.approve();const row=await h.completed();
    h.state.originalAProofPolicy=policy;h.restart();
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_CHAT_DELIVERY_PROOF'});
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,0);
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,undefined);
    h.state.originalAProofPolicy=originalAProofPolicy;h.restart();h.state.deliveryError=true;
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);
    const saved=await h.ledger.inspectWebTask(row.requestId);
    h.state.originalAProofPolicy=policy;h.restart();
    await assert.rejects(h.ledger.confirmWebTaskDelivery(row.requestId,{source,runId:'run-0001',resultId:'result-0001',
      aiReplyObserved:false,messageId:'official-a-message-0001',contentSha256:saved.webDispatchIntent.contentSha256}),
      {code:'E_CHAT_DELIVERY_PROOF'});
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,'dispatching');
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  }
});

test(`R11 ${version} historical strict delivery without official proof is never projected as confirmed or replayed`,async()=>{
  const h=strictAFixture();await h.approve();const row=await h.completed();
  await h.handle('settle',{requestId:row.requestId});
  // Model an older durable row written by the previous optional-proof path.
  const saved=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId];
  delete saved.webDispatchIntent;delete saved.webObservation.messageId;delete saved.webObservation.contentSha256;
  h.restart();
  assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'unknown');
  assert.equal((await h.handle('history',{source},h.panel))[0].receipt.delivery,'unknown');
  assert.equal((await h.handle('query',{requestId:row.requestId},h.page)).delivery,'unknown');
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
});

test(`R11 ${version} lost strict A ACK without an official frozen anchor remains read-only UNKNOWN after restart`,async()=>{
  const h=strictAFixture();await h.approve();const row=await h.completed();h.state.deliveryError=true;
  // Model a historical admitted row; recovery must never backfill its missing anchor.
  delete h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId].originalAAnchorMessageId;
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);
  h.restart();h.state.deliveryError=false;
  await h.handle('reconcile');
  assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'unknown');
  assert.equal(await h.handle('claim'),null);
  const saved=await h.ledger.inspectWebTask(row.requestId);
  assert.equal(saved.originalAAnchorMessageId,undefined);
  assert.equal(saved.webDispatchIntent.anchorMessageId,undefined);
  assert.equal(saved.webDelivery,'dispatching');
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  assert.equal(h.sent.filter(item=>item.message.kind==='workflow-read-a').length,0);
});

test(`R11 ${version} V2 uses the same strict original A receipt after its own existing candidate approval`,async()=>{
  for(const proof of [true,false]){
    const h=strictAFixture();h.state.v2=true;await h.approve();const row=await h.completed();
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).intentProtocol,'webflow.task.intent.v2');
    if(!proof)h.state.deliveryReplyFactory=async()=>({ok:true,data:{sent:true,userObserved:true}});
    if(proof)await h.handle('settle',{requestId:row.requestId});
    else await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_CHAT_DELIVERY_PROOF'});
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,proof?'delivered':'dispatching');
    h.restart();await h.handle('settle',{requestId:row.requestId});
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  }
});

test(`R11 ${version} strict receipt fences a late install change and an atomic receipt write failure without resending`,async()=>{
  for(const failure of ['late-version','write']){
    const h=strictAFixture();await h.approve();const row=await h.completed();
    if(failure==='write')h.state.failDeliveryReceiptWrite=true;
    else h.state.onTaskVerified=()=>{
      if(h.sent.some(item=>item.message.kind==='deliver'))
        h.state.onStorageRead=()=>{h.state.taskEpoch++;};
    };
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),
      {code:failure==='write'?'E_TEST_STORAGE':'E_REVISION'});
    h.state.onStorageRead=null;h.state.onTaskVerified=null;h.state.failDeliveryReceiptWrite=false;
    h.restart();await h.handle('settle',{requestId:row.requestId});
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,'delivered');
    assert.equal(h.sent.filter(item=>item.message.kind==='workflow-read-a').length,1);
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  }
});

test(`R11 ${version} lost A ACK recovers by original read-a only across worker restart for V1 and V2`,async()=>{
  for(const v2 of [false,true]){
    const h=strictAFixture();h.state.v2=v2;h.state.officialUserMessageId='official-source-a-0001';
    await h.approve();const row=await h.completed();h.state.deliveryError=true;
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);
    const frozen=await h.ledger.inspectWebTask(row.requestId);
    assert.equal(frozen.originalAAnchorMessageId,'official-source-a-0001');
    assert.deepEqual(Object.keys(frozen.candidate).sort(),['answerKey','candidateId','text','turnKey']);
    assert.deepEqual(frozen.webDispatchIntent,{runId:'run-0001',resultId:'result-0001',
      contentSha256:await digestUtf8(h.sent.find(item=>item.message.kind==='deliver').message.text),
      anchorMessageId:'official-source-a-0001',workflowId:row.requestId,deliveryKey:'result-0001',
      authorizationRef:frozen.autoGrantId});
    h.state.replyValid=false;h.restart();
    await h.handle('reconcile');
    const saved=await h.ledger.inspectWebTask(row.requestId);
    assert.equal(saved.webDelivery,'delivered');assert.equal(saved.webObservation.messageId,'official-a-message-0001');
    assert.equal(saved.webObservation.contentSha256,frozen.webDispatchIntent.contentSha256);
    const reads=h.sent.filter(item=>item.message.kind==='workflow-read-a');assert.equal(reads.length,1);
    assert.equal(reads[0].tabId,source.tabId);assert.deepEqual(reads[0].options,{documentId:source.documentId});
    assert.equal(reads[0].message.anchorMessageId,'official-source-a-0001');
    await h.handle('settle',{requestId:row.requestId});await h.handle('reconcile');
    assert.equal((await h.handle('query',{requestId:row.requestId},h.page)).delivery,'delivered');
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
    assert.equal(h.sent.filter(item=>item.message.kind==='workflow-read-a').length,1);
    assert.equal(h.runs.length,1);assert.equal(h.results.length,1);assert.equal(await h.handle('claim'),null);
  }
});

test(`R11 ${version} read-a recovery refuses every mismatching echo, ambiguous or missing official message proof`,async()=>{
  for(const field of ['workflowId','deliveryKey','authorizationRef','sourceUrl','anchorMessageId',
    'contentSha256','messageId','readOnly','missing','ambiguous','original-anchor']){
    const h=strictAFixture();h.state.officialUserMessageId='official-source-a-0001';
    await h.approve();const row=await h.completed();h.state.deliveryError=true;
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);h.restart();
    h.state.onReadA=data=>{
      if(field==='missing')delete data.messageId;
      else if(field==='original-anchor')data.messageId=data.anchorMessageId;
      else if(field==='ambiguous')h.state.readAReply={ok:false,error:{code:'E_CHAT_A_READBACK',message:'ambiguous'}};
      else data[field]=field==='readOnly'?false:'wrong value';
    };
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_CHAT_DELIVERY_PROOF'});
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,'dispatching');
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
    assert.equal(h.runs.length,1);
  }
});

test(`R11 ${version} read-a recovery checks source, install, authorization and original Durable Result before reading`,async()=>{
  for(const change of ['document','source','permission','revoke','version','denied-result','changed-result','hash']){
    const h=strictAFixture();h.state.officialUserMessageId='official-source-a-0001';
    await h.approve();const row=await h.completed();h.state.deliveryError=true;
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);h.restart();
    if(change==='document')h.state.documentChanged=true;
    if(change==='source')h.state.sourceValid=false;
    if(change==='permission')h.state.permissionDenied=true;
    if(change==='revoke')await h.ledger.revokeRequest({source,requestId:row.requestId});
    if(change==='version')h.state.taskError=Object.assign(Error('installed version changed'),{code:'E_BRIDGE_REVISION'});
    if(change==='denied-result')h.state.resultDenied=true;
    if(change==='changed-result')h.results[0].outcome.valueWire=encodeValue({...h.state.resultValue,replyText:'different B reply'});
    if(change==='hash')h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId].webDispatchIntent.contentSha256='a'.repeat(64);
    await assert.rejects(h.handle('settle',{requestId:row.requestId}));
    assert.equal(h.sent.filter(item=>item.message.kind==='workflow-read-a').length,0);
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,'dispatching');
  }
});

test(`R11 ${version} read-a recovery rechecks document, authorization and installation after awaiting the page`,async()=>{
  for(const change of ['document','revoke','version','late-version']){
    const h=strictAFixture();h.state.officialUserMessageId='official-source-a-0001';
    await h.approve();const row=await h.completed();h.state.deliveryError=true;
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);h.restart();
    h.state.onReadA=async()=>{
      if(change==='document')h.state.documentChanged=true;
      if(change==='revoke')await h.ledger.revokeRequest({source,requestId:row.requestId});
      if(change==='version')h.state.taskError=Object.assign(Error('installation replaced'),{code:'E_BRIDGE_REVISION'});
      if(change==='late-version')h.state.onTaskVerified=()=>{h.state.onStorageRead=()=>{h.state.taskEpoch++;};};
    };
    await assert.rejects(h.handle('settle',{requestId:row.requestId}));
    h.state.onStorageRead=null;
    assert.equal((await h.ledger.inspectWebTask(row.requestId)).webDelivery,'dispatching');
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  }
});

test(`R11 ${version} replacement worker host cannot acquire or recover original A execution ownership`,async()=>{
  const h=strictAFixture();h.state.officialUserMessageId='official-source-a-0001';
  await h.approve();const row=await h.completed();h.state.deliveryError=true;
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);
  h.restart({newOwner:true});await h.handle('reconcile');
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_WEB_TASK_OWNER'});
  assert.equal(h.sent.filter(item=>item.message.kind==='workflow-read-a').length,0);
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  assert.equal(await h.handle('claim'),null);
});

test(`R11 ${version} strict A receipt stops when source document, permission, authorization or installed version changes`,async()=>{
  for(const change of ['source','document','permission','revoke','version']){
    const h=strictAFixture();await h.approve();const row=await h.completed();
    const reply=h.state.deliveryReplyFactory;
    h.state.deliveryReplyFactory=async message=>{
      const receipt=await reply(message);
      if(change==='source')h.state.sourceValid=false;
      if(change==='document')h.state.documentChanged=true;
      if(change==='permission')h.state.permissionDenied=true;
      if(change==='revoke')await h.ledger.revokeRequest({source,requestId:row.requestId});
      if(change==='version')h.state.taskError=Object.assign(Error('installed version changed'),{code:'E_BRIDGE_REVISION'});
      return receipt;
    };
    await assert.rejects(h.handle('settle',{requestId:row.requestId}));
    const saved=await h.ledger.inspectWebTask(row.requestId);
    assert.equal(saved.webDelivery,'dispatching');assert.notEqual(saved.webObservation.delivery,'confirmed');
    h.restart();
    await assert.rejects(h.handle('settle',{requestId:row.requestId}));
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  }
});

test(`R11 ${version} oversized complete B reply preserves full Durable Result and persistent separate A delivery refusal`,async()=>{
  for(const v2 of [false,true]){
    const h=strictAFixture();h.state.v2=v2;h.state.officialUserMessageId='official-source-a-0001';
    const fullReply='完整回复正文。'.repeat(1500);h.state.resultValue.replyText=fullReply;
    await h.approve();const row=await h.completed();
    const originalResult=structuredClone(h.results[0]);
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_CHAT_CREATE_RESULT'});
    const saved=await h.ledger.inspectWebTask(row.requestId);
    assert.equal(saved.webDelivery,undefined);assert.equal(saved.webDispatchIntent,undefined);
    assert.equal(saved.webObservation.delivery,'refused');
    assert.match(saved.webObservation.deliveryError.message,/8192/);
    assert.equal(saved.webObservation.execution,'completed');
    for(const restart of [false,true]){
      if(restart)h.restart();
      await h.handle('reconcile');
      assert.equal((await h.handle('settle',{requestId:row.requestId})).delivery,'refused');
      assert.equal((await h.handle('query',{requestId:row.requestId},h.page)).delivery,'refused');
      const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
      assert.equal(receipt.execution,'completed');assert.equal(receipt.persistence,'verified');
      assert.equal(receipt.delivery,'refused');assert.equal(receipt.value.replyText,fullReply);
      assert.deepEqual(receipt.deliveryError,saved.webObservation.deliveryError);
      assert.equal(receipt.error,undefined,'delivery refusal is separate from Task outcome');
    }
    assert.deepEqual(h.results[0],originalResult);
    assert.equal(h.sent.filter(item=>['deliver','workflow-read-a'].includes(item.message.kind)).length,0);
    h.state.resultDenied=true;
    const denied=(await h.handle('history',{source},h.panel))[0].receipt;
    assert.equal(denied.value,undefined);assert.equal(denied.deliveryError,undefined);
  }
});

test(`R11 ${version} original A readback failure stays visible with frozen SHA after restart without replay`,async()=>{
  const h=strictAFixture();h.state.officialUserMessageId='official-source-a-0001';
  await h.approve();const row=await h.completed();h.state.deliveryError=true;
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),/ACK lost/);
  const before=await h.ledger.inspectWebTask(row.requestId),result=structuredClone(h.results[0]);
  h.state.readAReply={ok:false,error:{code:'E_CHAT_A_READBACK',message:'没有唯一匹配的官方新增用户消息'}};
  for(const restart of [false,true]){
    if(restart)h.restart();
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),error=>
      error.code==='E_CHAT_DELIVERY_PROOF'&&error.message.includes(before.webDispatchIntent.contentSha256)&&
      error.message.includes('没有唯一匹配的官方新增用户消息'));
    const saved=await h.ledger.inspectWebTask(row.requestId);
    assert.equal(saved.webDelivery,'dispatching');assert.equal(saved.webObservation.delivery,'unknown');
    assert.deepEqual(saved.webDispatchIntent,before.webDispatchIntent);
    const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
    assert.equal(receipt.execution,'completed');assert.equal(receipt.persistence,'verified');
    assert.equal(receipt.delivery,'unknown');assert.equal(receipt.value.replyText,h.state.resultValue.replyText);
    assert.deepEqual(receipt.deliveryError,saved.webObservation.deliveryError);
    assert.match(receipt.deliveryError.message,/保持 UNKNOWN，禁止重发/);
    assert.equal(receipt.error,undefined,'delivery failure does not replace completed Task outcome');
  }
  assert.deepEqual(h.results[0],result);assert.equal(h.runs.length,1);
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  h.state.resultDenied=true;
  const denied=(await h.handle('history',{source},h.panel))[0].receipt;
  assert.equal(denied.value,undefined);assert.equal(denied.deliveryError,undefined);
});

}

const source={tabId:4,documentId:'chat-document',url:'https://chatgpt.com/c/background-test'};
const scope={taskId:'baidu.search.top3',args:{query:'OpenDesk Browser',limit:3},targetUrl:'https://www.baidu.com/',
  sourceOrigin:'https://chatgpt.com',installation:{version:'1.1.2',scriptId:'task:baidu.search.top3:1.1.2',revision:1,
    manifestHash:'a'.repeat(64),contentHash:'b'.repeat(64),installationId:'install-one',generation:1}};
const event=()=>({addListener(){}});
function fixture({taskScope=scope}={}){
  const scope=taskScope;
  const values={[SIDEBAR_TOOL_STORE]:[webflowApp]},sent=[],runs=[],results=[],framework=new Map();
  let serial=0,replyChecks=0,taskChecks=0;
  const state={deliveryError:false,replyValid:true,sourceValid:true,ensures:0,resultDenied:false,taskEpoch:0,originalAProofPolicy};
  const storage={get:async key=>{state.onStorageRead?.();return Object.fromEntries(
    (Array.isArray(key)?key:[key]).map(name=>[name,structuredClone(values[name])]));},
    set:async next=>{
      if(state.failDeliveryReceiptWrite&&Object.values(next[CHATGPT_BRIDGE_LEDGER_KEY]??{})
        .some(row=>row.webDelivery==='delivered'))
        throw Object.assign(new Error('simulated atomic receipt write failure'),{code:'E_TEST_STORAGE'});
      Object.assign(values,structuredClone(next));state.onStorageWrite?.(next);
    }};
  const sessionValues={};
  const revocationStorage={get:async key=>({[key]:structuredClone(sessionValues[key])}),
    set:async next=>Object.assign(sessionValues,structuredClone(next))};
  const id='test-extension',getURL=path=>'chrome-extension://'+id+'/'+path;
  const clock=()=>state.now??Date.now();
  const page={id,frameId:0,documentId:source.documentId,url:source.url,tab:{id:4,url:source.url}};
  const owner={id,frameId:0,documentId:'original-offscreen',url:getURL('cloud-control/runner.html')};
  const panel={id,frameId:0,documentId:'panel',url:getURL('sidepanel.html?hostInstanceId=review')};
  const api={runtime:{id,getURL,getContexts:async filter=>[
    {contextType:'OFFSCREEN_DOCUMENT',documentId:owner.documentId,documentUrl:owner.url,frameId:0},
    {contextType:'SIDE_PANEL',documentId:panel.documentId,documentUrl:panel.url,frameId:0}]
    .filter(row=>(!state.panelClosed||row.contextType!=='SIDE_PANEL')&&
      (!filter.documentIds||filter.documentIds.includes(row.documentId))&&
      (!filter.documentUrls||filter.documentUrls.includes(row.documentUrl))&&filter.contextTypes.includes(row.contextType))},
    storage:{local:storage,onChanged:event()},permissions:{onRemoved:event(),contains:async()=>!state.permissionDenied},
    tabs:{onRemoved:event(),get:async()=>({id:4,url:state.sourceValid?source.url:'https://chatgpt.com/c/other'}),
      sendMessage:async(tabId,message,options)=>{sent.push({tabId,message,options});
        if(message.kind==='progress')return {ok:true};
        if(message.kind==='draft-once-handoff')return state.onDraftHandoff?.(message);
        if(message.kind==='workflow-read-a'){
          if(state.readAError)throw state.readAError;
          const {protocol,kind,...identity}=message;
          const data={...identity,readOnly:true,messageId:'official-a-message-0001'};
          await state.onReadA?.(data,message);
          return state.readAReply??{ok:true,data};
        }
        if(message.staged){
          const revision=crypto.randomUUID(),contentSha256=await digestUtf8(message.text);
          const check=stage=>ingress.handleChatGPT({protocol:CHATGPT_BRIDGE_PROTOCOL,kind:'check-delivery',
            requestId:message.requestId,runId:message.runId,resultId:message.resultId,mode:'auto',
            returnMode:message.returnMode,revision,stage,contentSha256},page);
          await check('write');
          await check('readback');
          if(message.returnMode==='send')await check('submit');
        }
        if(state.deliveryError)throw Error('ACK lost');
        if(state.deliveryReply)return structuredClone(state.deliveryReply);
        if(state.deliveryReplyFactory)return state.deliveryReplyFactory(message);
        return {ok:true,data:{sent:true,userObserved:true,aiReplyObserved:true}};}},
    scripting:{executeScript:async({target,world,args})=>{
      assert.equal(world,'ISOLATED');
      assert.equal(args[0].accountOnly,true);
      return [{documentId:target.documentIds[0],frameId:0,result:{ok:true,url:source.url,accountIdentity:state.accountIdentity}}];
    }},
    webNavigation:{onCommitted:event(),onHistoryStateUpdated:event(),onReferenceFragmentUpdated:event(),getFrame:async()=>({
      documentId:state.documentChanged?'replacement-document':state.currentDocumentId??source.documentId,url:source.url,documentLifecycle:'active'})}};
  const newLedger=()=>createChatGPTBridgeTriggerLedger({storage,revocationStorage,originalAProofPolicy:state.originalAProofPolicy,clock,
    generateId:()=>`11111111-1111-4111-8111-${String(++serial).padStart(12,'0')}`});
  let ledger=newLedger();
  const broker={storage:{transaction:async(stores,mode,read)=>read({
    get:async(_store,key)=>stores.includes('frameworkKV')?structuredClone(framework.get(key)):null,
    put:async(_store,value,key)=>{if(!stores.includes('frameworkKV'))throw Error('incorrect store');framework.set(key,structuredClone(value));},
    all:async name=>structuredClone(name==='runs'?runs:results)})},authority:{captureInstalledTaskFence:()=>{
      const ticket=state.taskEpoch;
      return ()=>{if(ticket!==state.taskEpoch)throw Object.assign(Error('installation changed'),{code:'E_REVISION'});};
    },resolveInstalledTask:async()=>state.issueInstalled||({taskId:scope.taskId,...scope.installation,manifest:{deadlineMs:120000}}),
    snapshotControllerRun:async({runId})=>{
      await state.onSnapshot?.();
      return {run:structuredClone(runs.find(row=>row.runId===runId)),results:state.resultDenied?[]:structuredClone(results),
        resultDeliveryDenied:state.resultDenied?[runId]:[]};}}};
  const newIngress=()=>createWebTaskIngress({api,ledger,loadFoundation:async()=>broker,ensureRunner:async()=>{state.ensures++;},
    clock,
    verifyChatGPTCandidate:async()=>{replyChecks++;if(!state.replyValid)throw Object.assign(Error('reply changed'),{code:'E_BRIDGE_CONTEXT'});
      return state.officialUserMessageId?{officialUserMessageId:state.officialUserMessageId,
        officialAssistantMessageId:state.officialAssistantMessageId,accountScope:state.accountScope}:{};},
    verifyTaskScope:async()=>{taskChecks++;state.onTaskVerified?.();if(state.taskError)throw state.taskError;
      return {...(state.manifest??{title:'百度搜索',deadlineMs:30000}),installation:scope.installation};}});
  let ingress=newIngress();
  // Mirror the static first-party business routing in src/sw.js; the generic
  // ingress intentionally does not own Issue workflow authorization or R1.1 diagnostics.
  const newIssueHost=()=>createIssueWorkflowAuthorizationHost({api,loadFoundation:async()=>broker,
    requireSettingsSender:sender=>ingress.verifySettingsSender(sender)});
  const newDiagnosticsHost=()=>createWebFlowDiagnosticsHost({api,ledger,loadFoundation:async()=>broker,
    diagnostics:createChatGPTTriggerObservations(),
    settingsSender:sender=>ingress.verifySettingsSender(sender),
    assertSource:src=>ingress.verifyDiagnosticSource(src),
    captureScope:src=>ingress.captureDiagnosticScope(src),
    simulateChatGPT:input=>ingress.simulateChatGPT(input),
    developerDiagnostics:!state.standard});
  let issueHost=newIssueHost(),diagnosticsHost=newDiagnosticsHost();
  const handle=(kind,body={},sender=owner)=>{
    const message={protocol:WEB_TASK_PROTOCOL,kind,...body};
    return issueHost.accepts(message)?issueHost.handle(message,sender):
      diagnosticsHost.accepts(message)?diagnosticsHost.handle(message,sender):
      ingress.handle(message,sender);
  };
  const admit=(candidateId='fresh-candidate',sender=page)=>ingress.handleChatGPT({protocol:CHATGPT_BRIDGE_PROTOCOL,kind:'auto-task',persistentAuto:true,
    candidateText:JSON.stringify({protocol:state.v2?'webflow.task.intent.v2':'webflow.task.intent.v1',candidateId,
      taskId:scope.taskId,args:scope.args,...(state.v2&&scope.taskId==='chatgpt.conversation.create'?
        {returnMode:scope.returnMode??'send'}:{}),...(state.v2?{}:{targetUrl:scope.targetUrl})}),
    turnKey:'turn-new',answerKey:'answer-new'},sender);
  const ready=async (row,handoffKey)=>ingress.handleChatGPT({protocol:CHATGPT_BRIDGE_PROTOCOL,kind:'background-ready',requestId:row.requestId,
    ...(handoffKey===undefined?{}:{handoffKey})},page);
  const completed=async(candidateId='fresh-candidate',runId='run-one',resultId='result-one',{lostStartAck=false}={})=>{
    // R11 four-field requests predate mandatory explicit mode. Restore a
    // pending original and exercise its real approval, claim and delivery.
    let row;
    if(state.v2&&scope.taskId==='chatgpt.conversation.create'&&scope.returnMode===undefined){
      const requestId=crypto.randomUUID(),createdAt=clock();
      const candidate={candidateId,turnKey:'turn-new',answerKey:'answer-new',text:JSON.stringify({
        protocol:'webflow.task.intent.v2',candidateId,taskId:scope.taskId,args:scope.args})};
      values[CHATGPT_BRIDGE_LEDGER_KEY]={[requestId]:{candidate,source,scope,createdAt,expiresAt:createdAt+600000,
        site:CHATGPT_TASK_PROFILE,intentProtocol:'webflow.task.intent.v2',originalAAnchorMessageId:state.officialUserMessageId,
        status:'prepared',pendingAuto:true,webReady:false}};
      row={requestId};
    }else row=await admit(candidateId);
    if(state.v2){
      const saved=await ledger.inspectWebTask(row.requestId);
      await ledger.approveV2Pending({source,requestId:row.requestId,candidate:saved.candidate,scope:saved.scope});
    }
    await ready(row);const request=await handle('claim');
    const revision={scriptId:scope.installation.scriptId,revision:1,sourceHash:scope.installation.contentHash};
    const submit=()=>{
      runs.push({tag:'controller-run',namespace:'tool:'+id,requestId:row.requestId,hostDocumentId:owner.documentId,
        sourceKind:'saved',scriptId:revision.scriptId,contentHash:revision.sourceHash,revision,runId,resultId,
        state:'completed',retirementState:'released',...(state.retainedRun??{})});
      results.push({tag:'controller-result',runId,resultId,state:'completed',sourceKind:'saved',revision,
        outcome:{ok:true,valueWire:encodeValue(state.resultValue??{query:'OpenDesk Browser',results:[1,2,3]})}});
      if(lostStartAck)throw Error('start ACK lost');
      return {runId};
    };
    const starting=ledger.withControllerAdmission({...request,paramsWire:encodeValue(request.params)},submit,
      saved=>ingress.verifySubmission(saved,owner));
    if(lostStartAck)await assert.rejects(starting,/start ACK lost/);else await starting;
    return row;
  };
  return {state,values,sent,page,owner,panel,runs,results,handle,admit,ready,completed,
    get ledger(){return ledger;},get ingress(){return ingress;},
    restart:({newOwner=false}={})=>{if(newOwner)owner.documentId='replacement-offscreen';ledger=newLedger();ingress=newIngress();issueHost=newIssueHost();diagnosticsHost=newDiagnosticsHost();},
    get replyChecks(){return replyChecks;},get taskChecks(){return taskChecks;},
    approve:async()=>{await ledger.approveAuto(scope);await ledger.setAutoEnabled(true);}};
}
test('listener permission survives restart independently of grants and only a real panel may change it',async()=>{
  const h=fixture();
  const read=()=>h.handle('listening-read',{},h.panel);
  const set=enabled=>h.handle('listening-set',{enabled},h.panel);
  const lease=()=>h.handle('listening-lease',{},h.page);
  assert.deepEqual(await read(),{enabled:true});
  await assert.rejects(lease(),{code:'E_WEBFLOW_INSTALL_HISTORY_UNKNOWN'});
  h.values[TOOL_REVOCATION_EPOCHS_STORE]={webflow:crypto.randomUUID()};
  assert.ok((await lease()).expiresAt>Date.now());
  await assert.rejects(h.handle('listening-set',{enabled:false},h.page));
  await assert.rejects(set('false'));
  await h.approve();
  const grants=structuredClone(h.values[WEBFLOW_AUTO_GRANTS_KEY]);
  assert.deepEqual(await set(false),{enabled:false});
  h.restart();
  assert.deepEqual(await read(),{enabled:false});
  await assert.rejects(lease(),{code:'E_WEBFLOW_LISTENING_DISABLED'});
  await assert.rejects(h.admit(),{code:'E_WEBFLOW_LISTENING_DISABLED'});
  assert.equal(h.runs.length,0);
  await set(true);
  assert.deepEqual(h.values[WEBFLOW_AUTO_GRANTS_KEY],grants);
  h.state.permissionDenied=true;
  await assert.rejects(lease(),{code:'E_WEB_TASK_SOURCE'});
  h.state.permissionDenied=false;
  h.values[SIDEBAR_TOOL_ENABLE_STORE]={webflow:false};
  await assert.rejects(lease(),{code:'E_TOOL_DISABLED'});
});
test('original SW grants fixed Issue workflow once and recovers the same scope after restart',async()=>{
 const h=fixture();
 const release=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>
   row.taskId==='chatgpt.conversation.create'&&row.version==='0.2.0');
 assert.ok(release);
 const installation={version:'0.2.0',manifestHash:release.manifestHash,
   contentHash:release.sourceHash,scriptId:'task:chatgpt.conversation.create:0.2.0',
   revision:1,installationId:'issue-installation-001',generation:1};
 h.state.issueInstalled={taskId:'chatgpt.conversation.create',...installation,
   manifest:{targetDisposition:'retain-on-success',siteOrigins:['https://chatgpt.com']}};
 assert.equal(await h.handle('workflow-auth-read',{},h.panel),null);
 await assert.rejects(h.handle('workflow-auth-approve',{installation},h.page));
 const active=await h.handle('workflow-auth-approve',{installation},h.panel);
 assert.equal(active.state,'active');
 assert.equal(active.scope.send,true);
 assert.deepEqual(active.scope.capabilities,['github.issue.read','chatgpt.conversation.create.send',
   'controller.result.read','chatgpt.source-a.send']);
 assert.equal(active.scope.githubRepo,'shopable-ai/opendesk-browser');
 h.restart();
 const same=await h.handle('workflow-auth-read',{},h.panel);
 assert.equal(same.grantId,active.grantId);
 assert.equal(same.epoch,active.epoch);
 await assert.rejects(h.handle('workflow-auth-approve',
   {installation:{...installation,generation:2}},h.panel),
   {code:'E_ISSUE_WORKFLOW_INSTALLATION'});
 const revoked=await h.handle('workflow-auth-revoke',{},h.panel);
 assert.equal(revoked.state,'revoked');
 assert.equal((await h.handle('workflow-auth-read',{},h.panel)).state,'revoked');
 await assert.rejects(h.handle('workflow-auth-revoke',{},h.page));
});
test('fresh complete ChatGPT reply is owned by existing background queue without a Side Panel',async()=>{
  const h=fixture();await h.approve();const row=await h.admit();
  assert.equal(row.executionOwner,'background');assert.equal(await h.handle('claim'),null);
  await h.ready(row);const claimed=await h.handle('claim');
  assert.equal(claimed.requestId,row.requestId);assert.deepEqual(claimed.params,scope.args);
  assert(h.replyChecks>=2);assert(h.taskChecks>=2);
  assert.equal(await h.handle('claim'),null);
});
test('a pending range review is not an unknown execution and history cannot start it',async()=>{
  const h=fixture();await h.ledger.setAutoEnabled(true);const row=await h.admit();
  assert.equal(h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId].pendingAuto,true);
  h.restart();
  const history=await h.handle('history',{source},h.panel);
  assert.equal(history[0].status,'prepared');assert.equal(history[0].pendingAuto,true);
  assert.deepEqual(history[0].receipt,{execution:'not-started',release:'not-started',
    persistence:'not-confirmed',delivery:'not-sent',runId:null,resultId:null});
  assert.equal(await h.handle('claim'),null);
  assert.equal(h.state.ensures,0);assert.equal(h.runs.length,0);assert.equal(h.sent.length,0);
});
for(const patch of [{consumedAt:0},{controllerSubmitted:true},{webHostDocumentId:'lost-owner'},
  {webDelivery:'dispatching'},{webObservation:{execution:'running'}}])
test(`missing Run with ${Object.keys(patch)[0]} remains unknown`,async()=>{
  const h=fixture();await h.ledger.setAutoEnabled(true);const row=await h.admit();
  Object.assign(h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId],patch);
  h.restart();const history=await h.handle('history',{source},h.panel);
  assert.equal(history[0].receipt.execution,'unknown');
  assert.equal(history[0].receipt.release,'unknown');
  assert.equal(h.runs.length,0);assert.equal(h.sent.length,0);
});
test('paused owned execution keeps its durable identity without inventing a persistent Result or retrying',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.runs[0].state='paused_unknown';h.runs[0].retirementState='not-started';h.results.splice(0);
  await h.ledger.recordWebTaskObservation(row.requestId,{runId:'stale-observation',resultId:'stale-result'});
  h.restart();const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
  assert.equal(receipt.execution,'paused_unknown');assert.equal(receipt.runId,h.runs[0].runId);
  assert.equal(receipt.resultId,h.runs[0].resultId);assert.equal(receipt.release,'not-started');
  assert.equal(receipt.persistence,'not-confirmed');assert.equal(receipt.value,undefined);
  assert.equal(await h.handle('claim'),null);assert.equal(h.sent.length,0);
  delete h.runs[0].resultId;
  assert.equal((await h.handle('history',{source},h.panel))[0].receipt.resultId,null,
    'a current Run must not borrow a Result identity from another observation');
});

test('lost Run lookup preserves observed IDs as unverified metadata and never discloses cached Result bytes',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  await h.ledger.recordWebTaskObservation(row.requestId,{runId:h.runs[0].runId,resultId:h.runs[0].resultId,
    persistence:'verified',value:'PRIVATE_CACHED_RESULT',error:{code:'CACHED_ERROR',message:'PRIVATE'}});
  h.runs.splice(0);h.results.splice(0);h.restart();
  const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
  assert.equal(receipt.execution,'unknown');assert.equal(receipt.runId,'run-one');assert.equal(receipt.resultId,'result-one');
  assert.equal(receipt.persistence,'not-confirmed');assert.equal(receipt.release,'unknown');
  assert.equal(receipt.value,undefined);assert.equal(receipt.error,undefined);
  assert.equal(await h.handle('claim'),null);assert.equal(h.sent.length,0);
});

test('changed complete reply or revoked authorization cannot submit',async()=>{
  const h=fixture();await h.approve();const row=await h.admit();await h.ready(row);h.state.replyValid=false;
  assert.equal(await h.handle('claim'),null);
  assert.equal(h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId].status,'revoked');
  h.state.replyValid=true;await h.ledger.setAutoEnabled(false);
  await assert.rejects(h.admit('different-candidate'),{code:'E_WEBFLOW_AUTO_DENIED'});
});
test('durable result is delivered once to original chat with distinct stage receipts',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  const result=await h.handle('settle',{requestId:row.requestId});
  assert.equal(result.state,'completed');
  const delivery=h.sent.filter(item=>item.message.kind==='deliver');assert.equal(delivery.length,1);
  assert.equal(delivery[0].message.protocol,CHATGPT_BRIDGE_PROTOCOL);
  assert.equal(delivery[0].message.turnKey,'turn-new');assert.equal(delivery[0].options.documentId,source.documentId);
  const saved=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId];
  assert.equal(saved.webObservation.persistence,'verified');assert.equal(saved.webObservation.release,'released');
  assert.equal(saved.webObservation.delivery,'confirmed');assert.equal(saved.webObservation.aiReplyObserved,true);
  await h.handle('settle',{requestId:row.requestId});
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
});
test('lost delivery ACK stays unknown through reconciliation and never resends',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();h.state.deliveryError=true;
  await assert.rejects(h.handle('settle',{requestId:row.requestId}));
  await h.handle('reconcile');await h.handle('settle',{requestId:row.requestId});
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  const history=await h.handle('history',{source},h.panel);
  assert.equal(history[0].receipt.delivery,'unknown');assert.equal(history[0].receipt.runId,'run-one');
});
for(const code of ['E_CHAT_FILL','E_CHAT_ANSWER'])test(`${code} delivery rejection remains diagnosable without another send`,async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.state.deliveryReply={ok:false,error:{code,message:'original delivery rejection',outcome:'OUTCOME_UNKNOWN'}};
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code,message:'original delivery rejection'});
  const observation=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId].webObservation;
  assert.equal(observation.delivery,'unknown');
  assert.deepEqual(observation.error,{code,message:'original delivery rejection'});
  await h.handle('reconcile');await h.handle('settle',{requestId:row.requestId});
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
});
test('final source rejection after dispatch fencing records the error without sending',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.state.onStorageWrite=next=>{
    if(next[CHATGPT_BRIDGE_LEDGER_KEY]?.[row.requestId]?.webDelivery==='dispatching')h.state.sourceValid=false;
  };
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_WEB_TASK_SOURCE'});
  const saved=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId];
  assert.equal(saved.webDelivery,'dispatching');assert.equal(saved.webObservation.delivery,'unknown');
  assert.equal(saved.webObservation.error.code,'E_WEB_TASK_SOURCE');
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,0);
  h.state.sourceValid=true;
  await h.handle('settle',{requestId:row.requestId});
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,0);
});
test('new offscreen document can only read the original unknown run, never take it over',async()=>{
  const h=fixture();await h.approve();const row=await h.admit();await h.ready(row);await h.handle('claim');
  h.restart({newOwner:true});
  const history=await h.handle('history',{source},h.panel);
  assert.equal(history[0].receipt.execution,'unknown');assert.equal(await h.handle('claim'),null);
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_WEB_TASK_OWNER'});
});
test('navigation blocks delivery to a different chat',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();h.state.sourceValid=false;
  await assert.rejects(h.handle('settle',{requestId:row.requestId}));
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,0);
});
test('background cancellation revokes only the original request before requesting its Host stop',async()=>{
  const h=fixture();await h.approve();const row=await h.admit();await h.ready(row);
  const result=await h.ingress.handleChatGPT({protocol:CHATGPT_BRIDGE_PROTOCOL,kind:'background-stop',requestId:row.requestId},h.page);
  assert.equal(result.cancelled,true);assert.equal(await h.handle('claim'),null);
  assert.equal(h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId].status,'revoked');
});
test('final delivery permission and history respect original Authority result denial',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  await h.ledger.markWebTaskDelivery(row.requestId,'dispatching');h.state.resultDenied=true;
  await assert.rejects(h.ingress.handleChatGPT({kind:'check-delivery',requestId:row.requestId,mode:'auto',
    runId:'run-one',resultId:'result-one'},h.page),{code:'E_BRIDGE_DURABLE'});
  const history=await h.handle('history',{source},h.panel);
  assert.equal(history[0].receipt.value,undefined);assert.notEqual(history[0].receipt.persistence,'verified');
});
test('request cancellation before or during final verification forbids result delivery',async()=>{
  for(const during of [false,true]){
    const h=fixture();await h.approve();const row=await h.completed();
    await h.ledger.markWebTaskDelivery(row.requestId,'dispatching');
    const revoke=()=>h.ledger.revokeRequest({source,requestId:row.requestId});
    if(during)h.state.onSnapshot=revoke;else await revoke();
    await assert.rejects(h.ingress.handleChatGPT({kind:'check-delivery',requestId:row.requestId,mode:'auto',
      runId:'run-one',resultId:'result-one'},h.page),{code:'E_BRIDGE_REVOKED'});
  }
});
test('two independent requests under one grant keep two original identities and single deliveries',async()=>{
  const h=fixture();await h.approve();
  const first=await h.completed();await h.handle('settle',{requestId:first.requestId});
  await assert.rejects(h.admit(),{code:'E_BRIDGE_REPLAY'});
  const second=await h.completed('second-candidate','run-two','result-two');
  await h.handle('settle',{requestId:second.requestId});await h.handle('reconcile');
  assert.notEqual(first.requestId,second.requestId);assert.equal(h.runs.length,2);
  assert.deepEqual(h.sent.filter(row=>row.message.kind==='deliver').map(row=>[row.message.requestId,row.message.runId,row.message.resultId]),
    [[first.requestId,'run-one','result-one'],[second.requestId,'run-two','result-two']]);
});
test('lost execution ACK and SW restart reconcile the same durable Run without starting again',async()=>{
  const h=fixture();await h.approve();const row=await h.completed('fresh-candidate','run-one','result-one',{lostStartAck:true});
  h.restart();await h.handle('reconcile');await h.handle('reconcile');
  assert.equal(h.runs.length,1);assert.equal(await h.handle('claim'),null);
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  assert.equal((await h.handle('history',{source},h.panel))[0].requestId,row.requestId);
});
test('installation change after task validation but during the final ledger read fences delivery',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  await h.ledger.markWebTaskDelivery(row.requestId,'dispatching');
  h.state.onTaskVerified=()=>{h.state.onTaskVerified=null;h.state.onStorageRead=()=>{
    h.state.onStorageRead=null;h.state.taskEpoch++;};};
  await assert.rejects(h.ingress.handleChatGPT({kind:'check-delivery',requestId:row.requestId,mode:'auto',
    runId:'run-one',resultId:'result-one'},h.page),{code:'E_REVISION'});
});

test('trusted restarted history reads original legacy ledger without inventing execution or result correlation',async()=>{
  const h=fixture(),rows={},candidate={candidateId:'legacy-candidate',turnKey:'original-turn',answerKey:'original-answer',
    text:JSON.stringify({protocol:'webflow.task.intent.v1',candidateId:'legacy-candidate',taskId:scope.taskId,
      args:scope.args,targetUrl:scope.targetUrl})};
  const cases=[['prepared',false],['approved',false],['revoked',false],['consumed',false],['revoked',true],['prepared',true]];
  for(const [index,[status,consumed]] of cases.entries()){
    const requestId=`22222222-2222-4222-8222-${String(index+1).padStart(12,'0')}`;
    rows[requestId]={source:structuredClone(source),scope:structuredClone(scope),status,createdAt:100,
      ...(index===0?{candidate}:{}),...(consumed?{consumedAt:0}:{}),
      webObservation:{execution:'completed',persistence:'verified',release:'released',delivery:'confirmed',value:'UNTRUSTED_RESULT'},
      webDelivery:'delivered'};
    // Same request alone is not proof of the old host document or durable result.
    h.runs.push({tag:'controller-run',namespace:'tool:test-extension',requestId,state:'completed',
      retirementState:'released',runId:'unrelated-run',resultId:'unrelated-result'});
  }
  rows['33333333-3333-4333-8333-333333333333']={...structuredClone(rows[Object.keys(rows)[0]]),kind:'conversation-grant'};
  rows['44444444-4444-4444-8444-444444444444']={source,scope:{taskId:'invalid task'},status:'consumed'};
  rows['55555555-5555-4555-8555-555555555555']={source:{...source,documentId:''},scope,status:'consumed'};
  h.values[CHATGPT_BRIDGE_LEDGER_KEY]=structuredClone(rows);h.restart({newOwner:true});
  const before=structuredClone(h.values);
  const history=await h.handle('history',{source},h.panel);
  assert.equal(history.length,cases.length);
  for(const [index,row] of history.entries()){
    const [status,consumed]=cases[index],unknown=consumed||status==='consumed';
    assert.equal(row.requestId,Object.keys(rows)[index]);assert.equal(row.status,status);
    assert.deepEqual(row.source,source);assert.deepEqual(row.scope,{taskId:scope.taskId});
    assert.equal(row.candidate,undefined);
    assert.deepEqual(row.receipt,{execution:unknown?'unknown':'not-started',release:unknown?'unknown':'not-started',
      delivery:unknown?'unknown':'not-sent',persistence:'not-confirmed',runId:null,resultId:null});
  }
  assert.deepEqual(await h.ledger.listWebTasks(),[]);
  assert.deepEqual(await h.ledger.listWebTasks({source}),[]);
  assert.equal(await h.ledger.inspectWebTask(Object.keys(rows)[0]),null);
  assert.deepEqual(await h.handle('history',{source:{...source,documentId:'another-document'}},h.panel),[]);
  await assert.rejects(h.handle('query',{requestId:Object.keys(rows)[0]},h.page),{code:'E_WEB_TASK_REQUEST'});
  assert.deepEqual(h.values,before);assert.equal(h.sent.length,0);assert.equal(h.state.ensures,0);
});

test('URL-scoped Side Panel history includes a restored document and skips unrelated Runs',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  const records=h.values[CHATGPT_BRIDGE_LEDGER_KEY];
  const previous='22222222-2222-4222-8222-222222222222';
  records[previous]={source:{...source,tabId:79,documentId:'previous-document'},scope,status:'prepared',createdAt:100};
  const unrelated='33333333-3333-4333-8333-333333333333';
  records[unrelated]={...structuredClone(records[row.requestId]),source:{...source,url:source.url+'-unrelated'}};
  // If this unrelated row reaches Controller observation, it fails on the
  // ambiguous Run before a receipt can be built.
  const run={...h.runs[0],requestId:unrelated};
  h.runs.push(run,{...run,runId:'other-run'});
  const history=await h.handle('history',{sourceUrl:source.url},h.panel);
  assert.deepEqual(history.map(item=>item.requestId),[row.requestId,previous]);
  assert.equal(history[0].receipt.persistence,'verified');
  assert.equal(history[1].source.documentId,'previous-document');
  await assert.rejects(h.handle('history',{},h.panel),{code:'E_WEB_TASK_UNKNOWN'});
});

test('legacy history is denied to page, sandbox, runner and forged Side Panel before ledger reads',async()=>{
  const h=fixture();h.values[CHATGPT_BRIDGE_LEDGER_KEY]={
    '22222222-2222-4222-8222-222222222222':{source,scope,status:'consumed',consumedAt:1}};
  h.restart();const before=structuredClone(h.values);let reads=0;h.state.onStorageRead=()=>reads++;
  for(const sender of [h.page,h.owner,{...h.panel,url:'chrome-extension://test-extension/ui/tool.html?toolId=webflow'},
    {...h.panel,url:h.panel.url+'&toolId=webflow'},{...h.panel,id:'other-extension'}])
    await assert.rejects(h.handle('history',{source,includeLegacy:true},sender));
  assert.equal(reads,0);assert.deepEqual(h.values,before);assert.equal(h.sent.length,0);
});

for(const terminal of ['failed','stopped']){
  test(`${terminal} durable history survives restart without delivery or replay`,async()=>{
    const h=fixture();await h.approve();const row=await h.completed();
    h.runs[0].state=terminal;h.results[0].state=terminal;
    h.results[0].outcome={ok:false,error:{code:'E_TASK_TIMEOUT',message:'original timeout',details:'PRIVATE'},
      valueWire:encodeValue('PRIVATE')};
    await h.handle('settle',{requestId:row.requestId});h.restart({newOwner:true});
    const history=await h.handle('history',{source},h.panel),receipt=history[0].receipt;
    assert.equal(history[0].requestId,row.requestId);assert.equal(receipt.execution,terminal);
    assert.equal(receipt.persistence,'verified');assert.equal(receipt.release,'released');
    assert.deepEqual(receipt.error,{code:'E_TASK_TIMEOUT',message:'original timeout'});
    assert.equal(receipt.value,undefined);assert(!JSON.stringify(history).includes('PRIVATE'));
    await h.handle('reconcile');assert.equal(await h.handle('claim'),null);
    assert.equal(h.runs.length,1);assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,0);
  });
}

test('terminal history rejects denied, ambiguous and mismatched durable Results',async()=>{
  const mutations=[h=>{h.state.resultDenied=true;},h=>{h.results.push(structuredClone(h.results[0]));},
    ...['runId','resultId','sourceKind','state'].map(key=>h=>{h.results[0][key]='other';}),
    ...['scriptId','revision','sourceHash'].map(key=>h=>{h.results[0].revision[key]='other';}),
    h=>{h.results[0].outcome.ok=true;},h=>{h.runs[0].contentHash='other';},
    h=>{h.runs[0].sourceKind='draft';}];
  for(const mutate of mutations){
    const h=fixture();await h.approve();await h.completed();h.runs[0].state='failed';h.results[0].state='failed';
    h.results[0].outcome={ok:false,error:{code:'E_PRIVATE',message:'PRIVATE'},valueWire:encodeValue('PRIVATE')};
    mutate(h);h.restart();const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
    assert.notEqual(receipt.persistence,'verified');assert.equal(receipt.value,undefined);
    assert(!JSON.stringify(receipt).includes('PRIVATE'));
  }
});

test('history denies durable data after original auto grant or request revocation',async()=>{
  for(const terminal of ['completed','failed','stopped'])for(const revoke of ['grant','request']){
    const h=fixture();await h.approve();const row=await h.completed();
    h.runs[0].state=terminal;h.results[0].state=terminal;
    if(terminal!=='completed')h.results[0].outcome={ok:false,error:{code:'E_PRIVATE',message:'PRIVATE'}};
    if(revoke==='grant')await h.ledger.revokeAuto(scope.taskId);
    else await h.ledger.revokeRequest({source,requestId:row.requestId});
    h.restart();const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
    assert.notEqual(receipt.persistence,'verified');assert.equal(receipt.value,undefined);
    assert(!JSON.stringify(receipt).includes('PRIVATE'));
  }
});

test('history fences revocation during snapshot and final asynchronous ledger reads',async()=>{
  for(const phase of ['snapshot','final-read'])for(const revoke of ['grant','request','installation']){
    const h=fixture();await h.approve();const row=await h.completed();
    const deny=()=>revoke==='grant'?h.ledger.revokeAuto(scope.taskId):revoke==='request'?
      h.ledger.revokeRequest({source,requestId:row.requestId}):h.state.taskEpoch++;
    h.state.onSnapshot=async()=>{
      h.state.onSnapshot=null;
      if(phase==='snapshot')await deny();
      else h.state.onStorageRead=()=>{h.state.onStorageRead=null;void deny();};
    };
    const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
    assert.notEqual(receipt.persistence,'verified',`${phase}/${revoke}`);assert.equal(receipt.value,undefined);
  }
});

test('request revocation inside the last history ledger read denies durable disclosure',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.state.onSnapshot=()=>{
    h.state.onSnapshot=null;let reads=0;
    h.state.onStorageRead=()=>{
      // Post-snapshot settings, assertConsumed row, its settings, final row.
      if(++reads===4){h.state.onStorageRead=null;void h.ledger.revokeRequest({source,requestId:row.requestId});}
    };
  };
  const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
  assert.notEqual(receipt.persistence,'verified');assert.equal(receipt.value,undefined);
});


test('terminal diagnostics are bounded and history never trusts cached errors',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.runs[0].state='failed';h.results[0].state='failed';
  h.results[0].outcome={ok:false,error:{code:'C'.repeat(200),message:'M'.repeat(3000),private:'PRIVATE'}};
  const receipt=(await h.handle('history',{source},h.panel))[0].receipt;
  assert.equal(receipt.error.code.length,128);assert.equal(receipt.error.message.length,2048);
  assert.deepEqual(Object.keys(receipt.error).sort(),['code','message']);
  await h.ledger.recordWebTaskObservation(row.requestId,{persistence:'verified',error:{code:'E_PRIVATE',message:'PRIVATE'}});
  h.state.resultDenied=true;
  const denied=(await h.handle('history',{source},h.panel))[0].receipt;
  assert.equal(denied.persistence,'not-available');assert(!JSON.stringify(denied).includes('PRIVATE'));
});

test('revocation while another history row is pending also removes an earlier row result',async()=>{
  const h=fixture();await h.approve();const first=await h.completed('first-candidate','run-first','result-first');
  await h.completed('second-candidate','run-second','result-second');
  let reads=0;
  h.state.onSnapshot=async()=>{
    if(++reads!==2)return;
    // Let the first row finish all its asynchronous checks before revoking it.
    await new Promise(setImmediate);
    await h.ledger.revokeRequest({source,requestId:first.requestId});
  };
  const history=await h.handle('history',{source},h.panel);
  const earlier=history.find(item=>item.requestId===first.requestId).receipt;
  assert.notEqual(earlier.persistence,'verified');assert.equal(earlier.value,undefined);
});

test('foreground activation reservation is a durable one-use marker across worker restart',async()=>{
  const h=fixture();await h.approve();
  const row=await h.completed('one-shot-view-source');
  const requestId=row.requestId,runId='edce411c-487a-41d4-9bea-c86736d44f86';
  const first=await h.ledger.reserveWebTaskActivation({requestId,source,runId});
  assert.equal(first.reserved,true);
  assert.equal(h.values[CHATGPT_BRIDGE_LEDGER_KEY][requestId].webActivation.runId,runId);
  await assert.rejects(h.ledger.reserveWebTaskActivation({requestId,source,runId}),{code:'E_BRIDGE_REPLAY'});
  h.restart();
  await assert.rejects(h.ledger.reserveWebTaskActivation({requestId,source,runId}),{code:'E_BRIDGE_REPLAY'});
});

test('exact observed A message ID and delivery text hash survive a read-only restart',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.state.deliveryReplyFactory=async message=>({ok:true,data:{
    sent:true,userObserved:true,aiReplyObserved:false,messageId:'user-message-0001',
    contentSha256:await digestUtf8(message.text)
  }});
  await h.handle('settle',{requestId:row.requestId});
  const saved=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId];
  assert.equal(saved.webObservation.messageId,'user-message-0001');
  assert.match(saved.webObservation.contentSha256,/^[a-f0-9]{64}$/);
  h.restart();
  const [history]=await h.handle('history',{source},h.panel);
  assert.equal(history.receipt.messageId,'user-message-0001');
  assert.equal(history.receipt.contentSha256,saved.webObservation.contentSha256);
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
});

test('mismatching A message identity or content hash stays UNKNOWN and never resends',async()=>{
  for(const mismatch of ['hash','messageId']){
    const h=fixture();await h.approve();const row=await h.completed();
    h.state.deliveryReplyFactory=async message=>({ok:true,data:{
      sent:true,userObserved:true,aiReplyObserved:false,
      messageId:mismatch==='messageId'?'not valid':'user-message-0001',
      contentSha256:mismatch==='hash'?'a'.repeat(64):await digestUtf8(message.text)
    }});
    await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_CHAT_DELIVERY_PROOF'});
    const saved=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId];
    assert.equal(saved.webDelivery,'dispatching');
    assert.equal(saved.webObservation.delivery,'unknown');
    h.restart();
    await h.handle('settle',{requestId:row.requestId});
    assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  }
});

test('original A terminal status and durable message proof persist in one Ledger write',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  let commits=0;
  h.state.deliveryReplyFactory=async message=>({ok:true,data:{
    sent:true,userObserved:true,aiReplyObserved:false,messageId:'user-message-0001',
    contentSha256:await digestUtf8(message.text)
  }});
  h.state.onStorageWrite=next=>{
    const current=next[CHATGPT_BRIDGE_LEDGER_KEY]?.[row.requestId];
    if(current?.webDelivery==='delivered'){
      commits++;
      assert.equal(current.webObservation.delivery,'confirmed');
      assert.equal(current.webObservation.messageId,'user-message-0001');
      assert.match(current.webObservation.contentSha256,/^[a-f0-9]{64}$/);
    }
  };
  await h.handle('settle',{requestId:row.requestId});
  assert.equal(commits,1,'one atomic terminal receipt write');
  const persisted=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId];
  assert.equal(persisted.webObservation.messageId,'user-message-0001');
  assert.equal(persisted.webDelivery,'delivered');
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
});

test('atomic A receipt storage failure never marks delivered or sends a second time',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.state.deliveryReplyFactory=async message=>({ok:true,data:{
    sent:true,userObserved:true,aiReplyObserved:false,messageId:'user-message-0001',
    contentSha256:await digestUtf8(message.text)
  }});
  h.state.failDeliveryReceiptWrite=true;
  await assert.rejects(h.handle('settle',{requestId:row.requestId}),{code:'E_TEST_STORAGE'});
  const saved=h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId];
  assert.equal(saved.webDelivery,'dispatching');
  assert.notEqual(saved.webObservation?.delivery,'confirmed');
  h.state.failDeliveryReceiptWrite=false;h.restart();
  await h.handle('settle',{requestId:row.requestId});
  assert.equal(h.sent.filter(item=>item.message.kind==='deliver').length,1);
  const [rowRead]=await h.handle('history',{source},h.panel);
  assert.equal(rowRead.receipt.delivery,'unknown');
});


test('confirmed A message receipt stays immutable when later observation tries to rewrite identity',async()=>{
  const h=fixture();await h.approve();const row=await h.completed();
  h.state.deliveryReplyFactory=async message=>({ok:true,data:{
    sent:true,userObserved:true,aiReplyObserved:false,messageId:'user-message-0001',
    contentSha256:await digestUtf8(message.text)
  }});
  await h.handle('settle',{requestId:row.requestId});
  const original=structuredClone(h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId]);
  for(const patch of [{runId:'different-run'}, {resultId:'different-result'},
    {delivery:'unknown'}, {persistence:'not-confirmed'},
    {error:{code:'TAMPER',message:'changed'}}]){
    await assert.rejects(h.ledger.recordWebTaskObservation(row.requestId,patch),
      {code:'E_BRIDGE_REPLAY'});
    assert.deepEqual(h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId],original);
  }
  const read=await h.ledger.recordWebTaskObservation(row.requestId,{
    runId:original.webObservation.runId,
    resultId:original.webObservation.resultId,
    delivery:'confirmed'
  });
  assert.equal(read.webObservation.messageId,'user-message-0001');
  assert.deepEqual(h.values[CHATGPT_BRIDGE_LEDGER_KEY][row.requestId],original);
});
