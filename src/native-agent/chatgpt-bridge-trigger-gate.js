import {chatGPTConversationId,assertWebFlowReplyCandidate} from './workspace-chatgpt.js';
import {resolveToolSender} from '../environment.js';
import {toolDocumentIdentity,SIDEPANEL_DOCUMENT_PATH,CLOUD_RUNNER_DOCUMENT_PATH} from '../tool-document-url.js';
import {validateChatGPTTaskRequest,normalizeInstalledTaskScope,CHATGPT_TASK_REQUEST_PROTOCOL,
  FIXED_PAGE_TASK_ID,validateChatGPTTaskIntent,validateWebFlowTaskIntent,
  validateWebFlowTaskIntentV2,WEBFLOW_TASK_INTENT_V2_PROTOCOL} from './chatgpt-task-request.js';
import {assertNewWebFlowV2Intent,isWebFlowV2SendOnceScope,webFlowV2ReviewedEntry,webFlowV2ReviewedArgs} from './webflow-v2-entry.js';
import {WEBFLOW_AUTO_GRANTS_KEY,validateAutoSettings,normalizeAutoScope,normalizeAutoParameterPolicy,assertAutoGrant}
  from '../../projects/webflow/src/auto-grants.js';
import {decodeValue} from '../platform/page-port/codec.js';
import {draftCommandTaskId} from '../../projects/webflow/src/authorization-policy.js';
import {validWebTaskSource,CHATGPT_TASK_PROFILE} from '../page-events/web-task-contract.js';
import {createSiteProfileRegistry} from '../page-events/site-profiles.js';
import {FoundationError,canonical,digestUtf8} from '../platform/protocol.js';
import {prepareReviewFact, writeReviewSnapshot, confirmReview, reviewProof, verifiedReview, createReviewDeliveries} from '../page-events/review-facts.js';
import {coverageKey,checkTag,reviewInvocationCoverage} from './chatgpt-invocation-coverage.js';

const ONE_SHOT_TUPLE_KEYS=Object.freeze([
  'consumerId','protocol','requestId','permitId','sourceOrigin','sourceUrl','sourceTabId',
  'sourceDocumentId','originalAAnchorMessageId','candidateId','turnKey','answerKey',
  'candidateTextSha256','taskId','taskVersion','manifestHash','contentHash',
  'installationId','generation','targetUrl','returnMode','argsSha256'
]);

const DEFAULT_CONSUMER_ID='webflow';
const workflowKey=row=>'webflow:coordinator:v1:run:'+row.workflow.id;
function runnerHost(entries,documentId){
  const matches=entries.filter(entry=>entry?.tag==='host'&&entry.hostDocumentId===documentId);
  const [host]=matches;
  if(matches.length!==1||!host.registrationId||!host.hostInstanceId||!host.browserSessionIncarnation||
    host.hostTabId!==null||!host.namespace?.startsWith('tool:'))return;
  const extensionId=host.namespace.slice('tool:'.length);
  if(extensionId&&host.hostUrl==='chrome-extension://'+extensionId+'/'+CLOUD_RUNNER_DOCUMENT_PATH)return host;
}
const WEB_TASK_REQUEST_PREFIX='web-task-request:';
const WEB_TASK_CANDIDATE_PREFIX='web-task-candidate:';
const ONE_SHOT_PERMIT_PREFIX='one-shot-permit:';
const sourceOriginOf=url=>{try{return new URL(url).origin;}catch{return '';}};
// Match the candidate index even when one of the original rows predates
// account witnesses. Missing provenance cannot prove a separate owner.
const sameCandidateOwner=(row,source,consumerId=DEFAULT_CONSUMER_ID)=>{
  const origin=sourceOriginOf(row.source?.url);
  return (row.consumerId||DEFAULT_CONSUMER_ID)===consumerId&&
    (!origin||origin==='null'||origin===sourceOriginOf(source.url));
};
const webTaskRequestKey=requestId=>`${WEB_TASK_REQUEST_PREFIX}${requestId}`;
const webTaskCandidateKey=(consumerId,sourceOrigin,candidateId,accountScope)=>
  `${WEB_TASK_CANDIDATE_PREFIX}${canonical([consumerId||DEFAULT_CONSUMER_ID,sourceOrigin||'',...(accountScope?[accountScope]:[]),candidateId])}`;
const invocationKeys=(row)=>{
  const {accountScope,conversationId,officialUserMessageId}=row.invocation;
  const origin=sourceOriginOf(row.source.url);
  return [webTaskCandidateKey(row.consumerId,origin,row.candidate.candidateId,accountScope),
    'web-task-turn:'+canonical([origin,accountScope,conversationId,officialUserMessageId,'webflow.task'])];
};
const oneShotPermitKey=(consumerId,sourceOrigin,requestId)=>
  `${ONE_SHOT_PERMIT_PREFIX}${canonical([consumerId||DEFAULT_CONSUMER_ID,sourceOrigin||'',requestId])}`;
const isLegacySubmitted=(row,idbEnabled)=>idbEnabled
  ?(row?.controllerAdmitted===true||row?.controllerSubmitted===true)
  :((row?.controllerAdmitted===true||row?.controllerSubmitted===true||row?.claimAttempted===true)&&
    row?.diagnosticSubmission?.submitted!==false&&row?.admissionFenceOutcome!=='not-admitted');

// This is a one-use *trigger fence*, not a Task permission issuer or a second
// execution Authority. The installed Task, site grants and immutable revision
// are still authorized solely by the existing Foundation Controller admission.
export const CHATGPT_BRIDGE_PROTOCOL='opendesk.chatgpt.bridge.r12.v1';
export const CHATGPT_BRIDGE_LEDGER_KEY='opendesk.chatgpt.bridge.r12.trigger-ledger.v1';
const MAX_RECORDS=512;
const MAX_CANDIDATE_RECORDS=512;
const DIAGNOSTIC_READ_TTL=10000;
const V2_DRAFT_ONCE='draft-once';
const V2_SEND_ONCE='send-once';
const migrationTag='web-task-migration';
const migrationKey=migrationTag+':webflow:chatgpt';
const needsAccount=row=>row?.site?.adapter==='chatgpt'&&row.scope?.taskId==='chatgpt.conversation.create'&&
  row.candidate&&!row.invocation&&sourceOriginOf(row.source?.url)===CHATGPT_TASK_PROFILE.origin;
const isOneShot=row=>row.v2Authorization?.kind===V2_DRAFT_ONCE||row.v2Authorization?.kind===V2_SEND_ONCE;
const transferableRoot=row=>row.workflow?.step==='B'&&(!row.v2Authorization||row.v2Authorization.kind===V2_SEND_ONCE);
const CONVERSATION_GRANT_TTL=30*60000;
const CONVERSATION_GRANT_RUNS=10;
const TOKEN=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const UUID_V4=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/iu;
const fail=(code,message)=>Object.assign(new Error(message),{code});
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validChatGPTBridgeSource(value){
  return plain(value)&&Object.keys(value).sort().join(',')==='documentId,tabId,url'&&
    Number.isSafeInteger(value.tabId)&&value.tabId>=0&&
    typeof value.documentId==='string'&&value.documentId.length>0&&value.documentId.length<=128&&
    typeof value.url==='string'&&value.url.length<=2048&&!!chatGPTConversationId(value.url);
}
const sameSource=(a,b)=>a?.tabId===b?.tabId&&a?.documentId===b?.documentId&&a?.url===b?.url;
const validRevocationFence=fence=>plain(fence)&&fence.revocationFence===1&&typeof fence.all==='boolean'&&
  Array.isArray(fence.tabIds)&&fence.tabIds.every(Number.isSafeInteger)&&
  (fence.closedTabIds===undefined||Array.isArray(fence.closedTabIds)&&
    fence.closedTabIds.every(id=>Number.isSafeInteger(id)&&fence.tabIds.includes(id)))&&
  Array.isArray(fence.requests)&&fence.requests.every(item=>plain(item)&&
    typeof item.requestId==='string'&&TOKEN.test(item.requestId)&&validWebTaskSource(item.source));
const validAutoFence=fence=>plain(fence)&&fence.denied===true&&Array.isArray(fence.revokedTaskIds)&&
  fence.revokedTaskIds.every(id=>typeof id==='string');
async function readDiagnosticStorage(area,key){
  const snapshot=await area.get(key);
  if(!plain(snapshot))throw fail('E_BRIDGE_DIAGNOSTIC_STORAGE','诊断读取存储无法核验');
  return snapshot[key];
}
// A prepared nonce has one immutable user-selected task and parameter set.
// Older R1.2 ledger entries with no scope are only eligible for the fixed task.
function requestScope(requestId,taskId=FIXED_PAGE_TASK_ID,args={},targetUrl,installation){
  const request=validateChatGPTTaskRequest(JSON.stringify({
    protocol:CHATGPT_TASK_REQUEST_PROTOCOL,kind:'opendesk.task.request',
    version:1,requestId,taskId,args,
    ...(targetUrl!==undefined?{targetUrl}:{}),...(installation!==undefined?{installation}:{})
  }));
  return {taskId:request.taskId,args:{...request.args},
    ...(request.installation?{targetUrl:request.targetUrl,installation:{...request.installation}}:{})};
}
function candidateSnapshot(value){
  if(!plain(value)||Object.keys(value).sort().join(',')!=='answerKey,candidateId,text,turnKey'||
    typeof value.turnKey!=='string'||!value.turnKey||value.turnKey.length>128||
    typeof value.answerKey!=='string'||!value.answerKey||value.answerKey.length>2048||
    (JSON.parse(value.text).protocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL?validateWebFlowTaskIntentV2(value.text):
      JSON.parse(value.text).protocol==='webflow.task.intent.v1'?validateWebFlowTaskIntent(value.text):
      validateChatGPTTaskIntent(value.text)).candidateId!==value.candidateId)
    throw fail('E_BRIDGE_CONTEXT','候选身份或回答上下文不合法');
  return {candidateId:value.candidateId,text:value.text,turnKey:value.turnKey,answerKey:value.answerKey};
}
function replyBaseline(value){
  if(!plain(value)||Object.keys(value).sort().join(',')!=='answerKey,turnKey'||
    typeof value.turnKey!=='string'||!value.turnKey||value.turnKey.length>128||
    typeof value.answerKey!=='string'||!value.answerKey||value.answerKey.length>2048)
    throw fail('E_BRIDGE_CONTEXT','预批准必须绑定完整空闲回答');
  return {turnKey:value.turnKey,answerKey:value.answerKey};
}
function sameCandidate(row,candidate){
  if(!row.candidate&&!candidate)return true;
  return !!candidate&&!!row.candidate&&JSON.stringify(candidateSnapshot(row.candidate))===JSON.stringify(candidateSnapshot(candidate));
}
function sameScope(row,requestId,taskId,args,targetUrl,installation){
  const scope=row.scope||{taskId:FIXED_PAGE_TASK_ID,args:{}};
  if(row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL){
    const desired=normalizeInstalledTaskScope({taskId,args,targetUrl,installation});
    return JSON.stringify(desired)===JSON.stringify(normalizeInstalledTaskScope(scope));
  }
  const desired=requestScope(requestId,taskId,args,targetUrl,installation);
  // Storage may reorder dictionary keys. Validate both scopes through the same
  // strict parser before comparing their canonical task arguments.
  const stored=requestScope(requestId,scope.taskId,scope.args,scope.targetUrl,scope.installation);
  return JSON.stringify(stored)===JSON.stringify(desired);
}
const officialURL=value=>{
  try{const url=new URL(value);return url.origin==='https://chatgpt.com'&&!url.username&&!url.password;}catch{return false;}
};

// Serial admission belongs to the one MV3 service worker; persist BEFORE ACK.
// Worker restart loses no admitted/consumed decisions. An ACK lost after a
// durable write intentionally fails closed rather than replaying an effect.
export function createChatGPTBridgeTriggerLedger({storage,revocationStorage,idbStorage=null,getIdbStorage=null,originalAProofPolicy,coordinator,clock=()=>Date.now(),
  generateId=()=>crypto.randomUUID(),invocationBudget=MAX_CANDIDATE_RECORDS}={}){
  if(!Number.isSafeInteger(invocationBudget)||invocationBudget<1)throw fail('E_BRIDGE_LIMIT','防重核对预算无效');
  if(!idbStorage&&!getIdbStorage&&(!storage?.get||!storage?.set))throw fail('E_BRIDGE_STORAGE','缺少受信持久存储');
  let idbEnabled=Boolean(idbStorage);
  const resolveIdb=async()=>{
    const idb=idbStorage??(typeof getIdbStorage==='function'?await getIdbStorage():null);
    if(idb)idbEnabled=true;
    return idb;
  };
  const deliveries=createReviewDeliveries({resolveIdb,requestKey:webTaskRequestKey,clock});
  // Only the SW composition supplies business validators. Content imports this
  // module for constants; missing/partial policy cannot authorize a delivery.
  const proofPolicy=originalAProofPolicy&&Object.isFrozen(originalAProofPolicy)&&
    ['requiresChatGPTOriginalAProof','assertOriginalADispatchIntent','assertOriginalAReceipt']
      .every(key=>typeof originalAProofPolicy[key]==='function')?originalAProofPolicy:null;
  const requiresProof=scope=>{
    if(!proofPolicy)throw fail('E_CHAT_DELIVERY_PROOF','原消息证明策略未接通，禁止交付状态变更');
    return proofPolicy.requiresChatGPTOriginalAProof(scope);
  };
  let pending=Promise.resolve(),revokeAll=false,revocationRevision=0,diagnosticDenialRevision=0;
  const revokedTabs=new Set(),closedTabs=new Set(),revokedRequests=[];
  const admissionFences=new Map();
  let pendingCandidateTombstones=null,pendingOneShotPermits=null;
  const revokeRow=row=>{
    if(row.site)diagnosticDenialRevision++;
    row.status='revoked';
  };
  const validRootEntryUrl=raw=>{
    if(typeof raw!=='string'||!raw)return false;
    try{const url=new URL(raw);return url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&url.href===url.origin+'/';}
    catch{return false;}
  };
  const independentSubmitted=row=>row?.site?.adapter==='chatgpt'&&
    row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL&&row.scope?.returnMode==='none'&&
    isLegacySubmitted(row,idbEnabled)&&
    typeof row.webHostDocumentId==='string'&&!!row.webHostDocumentId;
  const closedNoReturnHistory=row=>independentSubmitted(row)&&row.status==='revoked'&&
    row.webSourceClosed===true&&row.webDelivery==='not-required';
  const sequence=task=>{
    const next=pending.then(task);
    pending=next.catch(()=>{});
    return next;
  };
  const staleLedger=()=>new FoundationError('E_BRIDGE_REPLAY','原请求或防重记录冲突，禁止重放');
  const journalSnapshots=new WeakMap();
  const coverageSnapshots=new WeakSet();
  const journalState=entries=>JSON.stringify(entries.filter(entry=>
    ['web-task-request','web-task-candidate','web-task-turn','web-task-coverage',checkTag,migrationTag,'one-shot-permit'].includes(entry?.tag)));
  const migrationSnapshots=new WeakMap();
  const readIdbLedger=async()=>{
    const idb=await resolveIdb();
    if(!idb)return null;
    return idb.transaction(['commandJournal'],'readonly',async tx=>{
      const entries=await tx.all('commandJournal');
      const rows={},candidates=new Map(),permits=new Map();
      for(const entry of entries){
        if(!plain(entry))continue;
        if(entry.tag===migrationTag)migrationSnapshots.set(rows,entry);
        if(entry.tag===checkTag||entry.tag==='web-task-coverage'&&(entry.checks||entry.count>invocationBudget))
          coverageSnapshots.add(rows);
        if(entry.tag==='web-task-request'&&typeof entry.requestId==='string'){
          const copy=structuredClone(entry);delete copy.tag;delete copy.requestId;
          rows[entry.requestId]=copy;
        }else if(entry.tag==='web-task-candidate'&&typeof entry.candidateId==='string'){
          const key=webTaskCandidateKey(entry.consumerId,entry.sourceOrigin,entry.candidateId,entry.invocation?.accountScope);
          candidates.set(key,structuredClone(entry));
        }else if(entry.tag==='one-shot-permit'&&typeof entry.requestId==='string'){
          const copy=structuredClone(entry);delete copy.tag;
          permits.set(entry.requestId,copy);
        }
      }
      journalSnapshots.set(rows,journalState(entries));
      return {idb,rows,candidates,permits};
    });
  };
  const readRowsSnapshot=async({diagnostic=false}={})=>{
    const idbState=await readIdbLedger();
    if(idbState)return {rows:idbState.rows,candidates:idbState.candidates,permits:idbState.permits,fromIdb:true};
    const value=diagnostic
      ?await readDiagnosticStorage(storage,CHATGPT_BRIDGE_LEDGER_KEY)
      :(await storage.get(CHATGPT_BRIDGE_LEDGER_KEY))?.[CHATGPT_BRIDGE_LEDGER_KEY];
    if(diagnostic&&value!==undefined&&!plain(value))
      throw fail('E_BRIDGE_DIAGNOSTIC_STORAGE','网页诊断账本无法核验');
    return {rows:plain(value)?structuredClone(value):{},candidates:new Map(),permits:new Map(),fromIdb:false};
  };
  const reconcileInvocation=async(rows,keys)=>{
    const idb=await resolveIdb();
    if(!idb)throw staleLedger();
    const state=await idb.transaction(['commandJournal'],'readwrite',async tx=>{
      const entries=await tx.all('commandJournal');
      if(journalSnapshots.get(rows)!==journalState(entries))throw staleLedger();
      const coverage=await tx.get('commandJournal',coverageKey);
      const indexed=await tx.get('commandJournal',keys[0])||await tx.get('commandJournal',keys[1]);
      const check=reviewInvocationCoverage({entries,coverage,keys,indexed,invocationKeys,budget:invocationBudget,staleLedger});
      if(!check)return null;
      const key=checkTag+':'+check.candidateKey;
      const previous=await tx.get('commandJournal',key);
      if(previous&&(previous.tag!==checkTag||previous.candidateKey!==keys[0]||previous.turnKey!==keys[1]))
        throw staleLedger();
      if(!previous){
        await tx.put('commandJournal',{...coverage,checks:(coverage.checks??0)+1},coverageKey);
      }
      await tx.put('commandJournal',check,key);
      return check.state;
    });
    // A rejection inside the transaction would undo the durable freeze.
    if(state==='pending')throw fail('E_WEBFLOW_COVERAGE_PENDING','防重核对未完成，请等待原账核验后再发起新任务');
    if(state)throw staleLedger();
  };
  // Originals are never pruned. Count them independently of both indexes.
  const indexInvocation=async(tx,entries,row,requestId,{repair=false}={})=>{
    const coverage=await tx.get('commandJournal',coverageKey);
    const owners=new Map(entries.filter(item=>item?.tag==='web-task-request').map(item=>[item.requestId,item]));
    const count=[...owners.values()].filter(owner=>owner.invocation).length;
    const revision=coverage?.revision??count;
    if((coverage?.count??0)!==count||coverage&&coverage.tag!=='web-task-coverage'||
      !Number.isSafeInteger(revision)||revision<count||!Number.isSafeInteger(revision+1))throw staleLedger();
    for(const index of entries){
      if(index?.tag!=='web-task-turn'&&index?.tag!=='web-task-candidate')continue;
      const owner=owners.get(index.requestId);
      if(!owner||index.candidateId!==owner.candidate?.candidateId||
        index.invocation&&(index.jobId!==owner.jobId||index.consumerId!==owner.consumerId||
          stableJSON(index.invocation)!==stableJSON(owner.invocation)))throw staleLedger();
    }
    const [candidateKey,turnKey]=invocationKeys(row);
    const record={consumerId:row.consumerId,sourceOrigin:row.scope.sourceOrigin,
      candidateId:row.candidate.candidateId,invocation:row.invocation,jobId:row.jobId,requestId,createdAt:row.createdAt};
    for(const [key,tag] of [[candidateKey,'web-task-candidate'],[turnKey,'web-task-turn']]){
      const existing=await tx.get('commandJournal',key),expected={...record,tag};
      if(existing===undefined)await tx.put('commandJournal',expected,key);
      else if(!repair||stableJSON(existing)!==stableJSON(expected))throw staleLedger();
    }
    if(repair)return;
    await tx.put('commandJournal',{...coverage,tag:'web-task-coverage',count:count+1,revision:revision+1},coverageKey);
  };
  // Only an exact replay can heal derived keys. Recheck the owner and all
  // competing writes in the same transaction, without advancing admission.
  const repairInvocation=async(rows,row,requestId)=>{
    const idb=await resolveIdb();
    if(!idb)throw staleLedger();
    await idb.transaction(['commandJournal'],'readwrite',async tx=>{
      const entries=await tx.all('commandJournal');
      const owner=await tx.get('commandJournal',webTaskRequestKey(requestId));
      if(journalSnapshots.get(rows)!==journalState(entries)||
        stableJSON(owner)!==stableJSON({...row,requestId,tag:'web-task-request'}))throw staleLedger();
      await indexInvocation(tx,entries,row,requestId,{repair:true});
    });
  };
  const writeRows=async(rows,{permits=pendingOneShotPermits,admissionId,assertParent,replyProof,settlement,claim,assertClaim,reviewId,reviewOwners,assertReview}={})=>{
    const idb=await resolveIdb();
    assertClaim?.();
    if(!idb&&(reviewId||rows[admissionId]?.reviewFact||Object.values(rows).some(row=>row?.reviewFact)))
      throw fail('E_BRIDGE_STORAGE','审阅通知需要原请求事务');
    if(!idb)return storage.set({[CHATGPT_BRIDGE_LEDGER_KEY]:rows});
    const candidateRecords=[];
    for(const [requestId,row] of Object.entries(rows)){
      if(row?.candidate?.candidateId&&!row.invocation){
        const consumerId=row.consumerId||DEFAULT_CONSUMER_ID;
        const origin=sourceOriginOf(row.source?.url);
        candidateRecords.push({
          key:webTaskCandidateKey(consumerId,origin,row.candidate.candidateId),
          value:{tag:'web-task-candidate',consumerId,sourceOrigin:origin,
            candidateId:row.candidate.candidateId,requestId,sourceUrl:row.source?.url||null,
            createdAt:row.createdAt}
        });
      }
    }
    const stores=coordinator?['commandJournal','frameworkKV','runs','results']:
      settlement?['commandJournal','frameworkKV']:['commandJournal'];
    const staged=await idb.transaction(stores,'readwrite',async tx=>{
      const entries=await tx.all('commandJournal');
      // A stale writer must never delete a concurrently admitted request or
      // restore a consumed permit. Authority may also have settled a request.
      if(journalSnapshots.get(rows)!==journalState(entries))throw staleLedger();
      // A Host can retire during the asynchronous site check. Its loss must
      // precede both the consumption of the request and the workflow debit.
      const host=claim&&runnerHost(entries,rows[claim.requestId].webHostDocumentId);
      if(claim&&(host?.active!==true||host.revoked!==false))return 'host-lost';
      if(admissionId){
        const request=rows[admissionId];
        // The owner can reserve an early observation without admitting a
        // request. Slot, parent proof and both indexes commit together.
        if(coordinator&&await coordinator.admitStep(tx,entries,request,admissionId,assertParent,replyProof)==='waiting')return true;
        if(request.invocation)await indexInvocation(tx,entries,request,admissionId);
        if(request.reviewFact)await writeReviewSnapshot(tx,admissionId,request.reviewFact);
      }
      const existingRequests=new Map();
      for(const entry of entries){
        if(entry?.tag==='web-task-request'&&typeof entry.requestId==='string')
          existingRequests.set(entry.requestId,entry);
      }
      for(const requestId of existingRequests.keys()){
        if(!Object.hasOwn(rows,requestId))await tx.delete('commandJournal',webTaskRequestKey(requestId));
      }
      for(const [requestId,row] of Object.entries(rows)){
        const key=webTaskRequestKey(requestId);
        const existing=existingRequests.get(requestId);
        if(reviewId===requestId)await confirmReview(tx,existing,row,reviewOwners);
        const next=structuredClone(row);
        if(existing){
          if(existing.controllerAdmitted&&!next.controllerAdmitted){
            next.controllerAdmitted=existing.controllerAdmitted;
            if(existing.controllerSubmitted!==undefined)next.controllerSubmitted=existing.controllerSubmitted;
            if(existing.runId!==undefined)next.runId=existing.runId;
            if(existing.admittedAt!==undefined)next.admittedAt=existing.admittedAt;
          }
          if(existing.admissionSettledAt!==undefined&&next.admissionSettledAt===undefined){
            next.controllerAdmitted=existing.controllerAdmitted;
            next.admissionSettledAt=existing.admissionSettledAt;
            next.admissionFenceOutcome=existing.admissionFenceOutcome;
          }
        }
        if(existing?.workflow&&coordinator&&
          (existing.status!==next.status||existing.webDelivery!==next.webDelivery))
          await coordinator.transitionStep(tx,existing,next,requestId,rows);
        if(claim?.requestId===requestId&&existing?.status==='approved'){
          const flow=await tx.get('frameworkKV',workflowKey(next));
          if(flow?.status!=='B_CREATING')throw staleLedger();
          row.webClaim=next.webClaim={registrationId:host.registrationId,revision:flow.revision,digest:claim.digest};
        }
        if(settlement?.requestId===requestId){
          await settlement.publish(tx,next);
          next.releasedFact=true;
        }
        await tx.put('commandJournal',{...next,tag:'web-task-request',requestId},key);
      }
      for(const {key,value} of candidateRecords){
        if(!await tx.get('commandJournal',key))await tx.put('commandJournal',value,key);
      }
      if(permits){
        for(const [requestId,permit] of permits.entries()){
          // Only the approval transaction creates a permit. Re-saving an
          // unrelated request must never move a misplaced permit into scope.
          if(existingRequests.get(requestId)?.autoGrantId===permit.permitId)continue;
          const consumerId=permit.consumerId||DEFAULT_CONSUMER_ID;
          const origin=permit.sourceOrigin||sourceOriginOf(permit.sourceUrl);
          await tx.put('commandJournal',{...structuredClone(permit),tag:'one-shot-permit'},
            oneShotPermitKey(consumerId,origin,requestId));
        }
      }
      if(admissionId&&rows[admissionId].workflow?.step==='C')assertParent(rows[rows[admissionId].workflow.parentRequestId]);
      journalSnapshots.set(rows,journalState(await tx.all('commandJournal')));
      assertClaim?.();
      assertReview?.();
    });
    if(staged==='host-lost')return false;
    if(staged)throw fail('E_WORKFLOW_WAITING_PARENT','已暂存本轮候选，等待父任务的持久结果和释放证明');
  };
  const load=async()=>{
    // Same key, separate existing Chrome session area: denial recovery only,
    // never a second grant/Authority. It survives worker suspension/recreation.
    if(revocationStorage){
      let fence;
      try{fence=(await revocationStorage.get(CHATGPT_BRIDGE_LEDGER_KEY))?.[CHATGPT_BRIDGE_LEDGER_KEY];}
      catch(error){
        if(!revokeAll&&!revokedTabs.size&&!revokedRequests.length)throw error;
        // An unreadable recovery marker may contain other denials. Persist a
        // conservative local revocation rather than skip the working store.
        revokeAll=true;
      }
      if(fence!==undefined&&fence!==null){
        if(!validRevocationFence(fence))
          throw fail('E_BRIDGE_STORAGE','撤权恢复标记无法核验，禁止恢复批准');
        revokeAll ||= fence.all;
        for(const tabId of fence.tabIds){
          // A hard denial wins over a lifecycle-only close in either store.
          if(fence.closedTabIds?.includes(tabId)&&(!revokedTabs.has(tabId)||closedTabs.has(tabId)))
            closedTabs.add(tabId);
          else closedTabs.delete(tabId);
          revokedTabs.add(tabId);
        }
        for(const item of fence.requests)if(!revokedRequests.some(old=>old.requestId===item.requestId&&
          sameSource(old.source,item.source)))revokedRequests.push(item);
      }
    }
    const needsRevocation=revokeAll||revokedTabs.size||revokedRequests.length;
    const revision=revocationRevision;
    if(needsRevocation&&revocationStorage){
      try{
        await revocationStorage.set({[CHATGPT_BRIDGE_LEDGER_KEY]:{revocationFence:1,
          all:revokeAll,tabIds:[...revokedTabs],...(closedTabs.size?{closedTabIds:[...closedTabs]}:{}),
          requests:structuredClone(revokedRequests)}});
      }catch{
        // Still attempt the local deny write. Either successful store can carry
        // the revocation across restart; simultaneous failure cannot be proven.
      }
    }
    const snapshot=await readRowsSnapshot();
    const rows=snapshot.rows;
    pendingCandidateTombstones=snapshot.candidates;
    pendingOneShotPermits=snapshot.permits;
    if(needsRevocation){
      for(const [requestId,row] of Object.entries(rows)){
        const tabId=row?.source?.tabId;
        const hard=revokeAll||revokedTabs.has(tabId)&&!closedTabs.has(tabId)||
          revokedRequests.some(item=>(item.requestId===requestId||item.requestId===row?.conversationGrantId)&&
            sameSource(row?.source,item.source));
        const admissionFence=admissionFences.get(requestId);
        if(admissionFence&&(hard||closedTabs.has(tabId)))admissionFence.revoked=true;
        if(hard){
          if(['prepared','approved','consumed'].includes(row?.status))row.status='revoked';
          if(row?.webSourceClosed===true)delete row.webSourceClosed;
        }else if(closedTabs.has(tabId)&&['prepared','approved','consumed'].includes(row?.status)){
          // Only an already-submitted independent Run retains a read-only
          // history path. All original-page execution/delivery grants die.
          if(row.status==='consumed'&&independentSubmitted(row))row.webSourceClosed=true;
          row.status='revoked';
        }
      }
      // Persist denial before clearing the recovery marker. Any failed write
      // keeps the in-worker fence; a successful session marker also fences a
      // new worker. Never ACK a revocation that is only held in memory.
      await writeRows(rows);
      if(revision===revocationRevision){
        if(revocationStorage)await revocationStorage.set({[CHATGPT_BRIDGE_LEDGER_KEY]:null});
        if(revision===revocationRevision){revokeAll=false;revokedTabs.clear();closedTabs.clear();revokedRequests.length=0;}
      }
    }
    return rows;
  };
  const save=rows=>writeRows(rows);
  let autoDenialRevision=0,autoPolicyRevision=0,autoDenied=false;
  const readAutoFence=async()=>{
    const fence=revocationStorage?(await revocationStorage.get(WEBFLOW_AUTO_GRANTS_KEY))?.[WEBFLOW_AUTO_GRANTS_KEY]:null;
    if(fence!=null&&!validAutoFence(fence))
      throw fail('E_WEBFLOW_AUTO_UNKNOWN','自动撤权恢复标记无法核验');
    return fence;
  };
  const applyAutoFence=(settings,fence)=>{
    if(fence?.allRevoked)for(const row of Object.values(settings.grants))row.state='revoked';
    for(const taskId of fence?.revokedTaskIds||[])if(Object.hasOwn(settings.grants,taskId))settings.grants[taskId].state='revoked';
  };
  const loadAuto=async()=>{
    const fence=await readAutoFence();
    const settings=validateAutoSettings((await storage.get(WEBFLOW_AUTO_GRANTS_KEY))?.[WEBFLOW_AUTO_GRANTS_KEY]);
    applyAutoFence(settings,fence);
    if(autoDenied||fence!=null){settings.enabled=false;settings.diagnostic='撤权恢复栅栏有效；需在可信设置重新审阅';}
    return settings;
  };
  const assertV2AdmissionDeadline=row=>{
    if(row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL)return;
    const now=clock();
    if(!Number.isSafeInteger(row.approvalExpiresAt)||!Number.isSafeInteger(row.expiresAt)||
      now>=Math.min(row.approvalExpiresAt,row.expiresAt))
      throw new FoundationError('E_BRIDGE_TIMEOUT','V2 原请求或批准的准入期限已到，未启动任务');
  };
  const buildOneShotPermitTuple=async({requestId,permitId,row,candidate,scope,source})=>{
    const inst=scope.installation;
    return {
      consumerId:row.consumerId||DEFAULT_CONSUMER_ID,
      protocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL,
      requestId,
      permitId,
      sourceOrigin:sourceOriginOf(source.url),
      sourceUrl:source.url,
      sourceTabId:source.tabId,
      sourceDocumentId:source.documentId,
      originalAAnchorMessageId:row.originalAAnchorMessageId??null,
      ...(row.invocation?{jobId:row.jobId,invocation:row.invocation}:{}),
      candidateId:candidate.candidateId,
      turnKey:candidate.turnKey,
      answerKey:candidate.answerKey,
      candidateTextSha256:await digestUtf8(candidate.text),
      taskId:scope.taskId,
      taskVersion:inst.version,
      manifestHash:inst.manifestHash,
      contentHash:inst.contentHash,
      installationId:inst.installationId,
      generation:inst.generation,
      targetUrl:scope.targetUrl,
      returnMode:scope.returnMode,
      argsSha256:await digestUtf8(stableJSON(scope.args))
    };
  };
  const verifyOneShotPermitTuple=async(permit,row,{requestId,source,scope,originalAAnchorMessageId}={})=>{
    if(!plain(permit)||!plain(row)||!plain(row.candidate)||!plain(scope)||!plain(scope.installation))
      throw denyDraftOnce();
    const actual=await buildOneShotPermitTuple({
      requestId:requestId??permit.requestId,
      permitId:permit.permitId,
      row,
      candidate:row.candidate,
      scope,
      source:source??row.source
    });
    const tuple={};
    for(const key of ONE_SHOT_TUPLE_KEYS)tuple[key]=permit[key];
    if(permit.invocation){tuple.jobId=permit.jobId;tuple.invocation=permit.invocation;}
    if(permit.status!=='approved'||stableJSON(tuple)!==stableJSON(actual))throw denyDraftOnce();
    if(originalAAnchorMessageId!==undefined&&
      (!permit.originalAAnchorMessageId||originalAAnchorMessageId!==permit.originalAAnchorMessageId))
      throw denyDraftOnce();
  };
  // Only the original permit can restore ownership. A later page's account
  // or a candidate match cannot assign an old request to a different user.
  async function recoverOwner(requestId,row,permit){
    const proof=permit?.invocation;
    if(!proof||!isOneShot(row)||row.status!=='consumed'||!Number.isSafeInteger(row.consumedAt)||
      row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||!TOKEN.test(row.jobId)||!TOKEN.test(requestId)||
      row.v2Authorization.grantId!==permit.permitId||row.approvedAt!==permit.approvedAt||
      row.approvalExpiresAt!==permit.expiresAt||row.consumedAt<permit.approvedAt||row.consumedAt>=permit.expiresAt||
      permit.permitId!==row.autoGrantId||row.v2Authorization.permitId!==permit.permitId||
      proof.conversationId!==chatGPTConversationId(row.source.url)||
      proof.officialUserMessageId!==row.originalAAnchorMessageId||
      proof.officialUserMessageId===proof.officialAssistantMessageId||
      ![proof.accountScope,proof.officialUserMessageId,proof.officialAssistantMessageId].every(id=>
        typeof id==='string'&&/^[A-Za-z0-9._:-]{8,128}$/u.test(id)))return;
    const restored={...row,invocation:proof};
    try{await verifyOneShotPermitTuple(permit,restored,{requestId,scope:row.scope});}
    catch(error){if(error.code==='E_WEBFLOW_V2_DENIED')return;throw error;}
    return restored;
  }
  async function restoreOwners(tx,entries,restored,permits){
    const coverage=await tx.get('commandJournal',coverageKey);
    const count=entries.filter(row=>row.tag==='web-task-request'&&row.invocation).length;
    const total=count+restored.length,revision=coverage?.revision??coverage?.count??0;
    if(coverage&&coverage.tag!=='web-task-coverage'||![count,total].includes(coverage?.count??0)||
      !Number.isSafeInteger(revision)||revision<(coverage?.count??0)||!Number.isSafeInteger(revision+restored.length))
      throw staleLedger();
    // Resolve every physical key before the first write. A foreign owner
    // freezes the batch without changing either the original or the indexes.
    const owners=[];
    for(const [id,row] of restored){
      const permit=permits.get(id);
      const key=oneShotPermitKey(permit.consumerId,permit.sourceOrigin,id);
      const stored=await tx.get('commandJournal',key);
      if(!stored||stableJSON(stored)!==stableJSON({...permit,tag:'one-shot-permit'}))return false;
      const keys=invocationKeys(row);
      if(entries.some(owner=>owner.tag==='web-task-request'&&owner.invocation&&
        invocationKeys(owner).some((key,i)=>keys[i]===key)))return false;
      for(const indexKey of keys){
        const existing=await tx.get('commandJournal',indexKey);
        if(existing&&existing.requestId!==id)return false;
      }
      const owner=entries.find(item=>item.tag==='web-task-request'&&item.requestId===id);
      const original=await tx.get('commandJournal',webTaskRequestKey(id));
      if(!original||stableJSON(owner)!==stableJSON(original))return false;
      owner.invocation=row.invocation;
      owners.push(owner);
    }
    for(const owner of owners)await tx.put('commandJournal',owner,webTaskRequestKey(owner.requestId));
    await tx.put('commandJournal',{...coverage,tag:'web-task-coverage',count:total,
      revision:revision+restored.length},coverageKey);
    for(const [id,row] of restored)await indexInvocation(tx,entries,row,id,{repair:true});
    return true;
  }
  let migrationChecked=false;
  async function migrateSnapshot({rows,permits,fromIdb}){
    if(!fromIdb)return;
    const unresolved=Object.entries(rows).filter(([,row])=>needsAccount(row));
    const previous=migrationSnapshots.get(rows);
    if(!unresolved.length&&!previous)return;
    const idb=await resolveIdb();
    if(previous&&(!UUID_V4.test(previous.epoch)||!['fenced','verified'].includes(previous.state)||
      !Array.isArray(previous.unresolved)||previous.unresolved.some(id=>!rows[id])))throw staleLedger();
    const pending=[],restored=[];
    for(const [id,row] of unresolved){
      const recovered=await recoverOwner(id,row,permits.get(id));
      if(recovered)restored.push([id,recovered]);
      else pending.push(id);
    }
    if(previous&&stableJSON(previous.unresolved)===stableJSON(pending)&&!restored.length)return previous;
    const marker={tag:migrationTag,state:pending.length?'fenced':'verified',epoch:crypto.randomUUID(),
      unresolved:pending,updatedAt:clock()};
    return idb.transaction(['commandJournal'],'readwrite',async tx=>{
      const entries=await tx.all('commandJournal');
      if(journalSnapshots.get(rows)!==journalState(entries)){
        // A concurrent startup may already have committed this exact recovery.
        const winner=await tx.get('commandJournal',migrationKey);
        if(!winner||winner.state!==marker.state||stableJSON(winner.unresolved)!==stableJSON(pending))throw staleLedger();
        for(const [id,row] of restored){
          const owner=await tx.get('commandJournal',webTaskRequestKey(id));
          if(stableJSON(owner)!==stableJSON({...row,tag:'web-task-request',requestId:id}))throw staleLedger();
        }
        return winner;
      }
      if(restored.length&&!await restoreOwners(tx,entries,restored,permits)){
        marker.state='fenced';marker.conflict=true;
        marker.unresolved=unresolved.map(([id])=>id);
        if(previous?.conflict&&stableJSON(previous.unresolved)===stableJSON(marker.unresolved))return previous;
      }
      await tx.put('commandJournal',marker,migrationKey);
      return marker;
    });
  }
  async function captureMigrationEpoch(){
    const idb=await resolveIdb();
    if(!idb)return;
    // Lease renewals read just the watermark. Only cold startup and complete
    // commands may reconcile the original journal.
    const marker=migrationChecked?
      await idb.transaction(['commandJournal'],'readonly',tx=>tx.get('commandJournal',migrationKey)):
      await migrateSnapshot(await readRowsSnapshot());
    migrationChecked=true;
    if(marker?.state==='fenced')return marker.epoch;
  }
  const checkAuto=async (row,{closedHistory=false,readSettings=loadAuto,allowExpiredApproval=false,permits=pendingOneShotPermits,requestId,source,originalAAnchorMessageId}={})=>{
    if(!row.autoGrantId)return;
    const ticket=autoDenialRevision;
    if(row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL){
      const grant=row.v2Authorization;
      if(isOneShot(row)){
        if(grant.kind===V2_SEND_ONCE?!isWebFlowV2SendOnceScope(row.scope):row.scope?.args?.send!==false)
          throw denyDraftOnce();
        let requiresStandingParent=false;
        await assertOneShotPermitFence();
        if(row.workflow?.step==='C'&&!allowExpiredApproval){
          const {rows,permits:parentPermits}=await readRowsSnapshot();
          const parent=rows[row.workflow.parentRequestId];
          if(!parent?.autoGrantId||!transferableRoot(parent)||parent.workflow.id!==row.workflow.id||
            parent.status!=='consumed'||parent.authorizationRevoked)throw denyDraftOnce();
          await checkAuto(parent,{requestId:row.workflow.parentRequestId,permits:parentPermits});
          requiresStandingParent=!isOneShot(parent);
        }
        const reqId=requestId??row.requestId;
        const src=source??row.source;
        if((!['approved','consumed'].includes(row.status)&&!(closedHistory&&closedNoReturnHistory(row)))||
          row.mode!=='auto'||!Number.isSafeInteger(row.approvalExpiresAt)||
          (!allowExpiredApproval&&row.status==='approved'&&clock()>=row.approvalExpiresAt))
          throw fail('E_WEBFLOW_V2_DENIED','V2 原候选状态或授权已失效');
        const permit=row.oneShotPermit??(reqId?permits?.get(reqId):null);
        await verifyOneShotPermitTuple(permit,row,{requestId:reqId,source:src,scope:row.scope,originalAAnchorMessageId});
        if(grant.grantId!==row.autoGrantId||grant.grantId!==permit.permitId||grant.epoch!==row.autoEpoch||
          grant.epoch!==0||!Number.isSafeInteger(grant.approvedAt)||grant.approvedAt>clock())
          throw fail('E_WEBFLOW_V2_DENIED','V2 原候选的单次批准不匹配');
        return {requiresStandingParent};
      }
      const settings=await readSettings();
      if((!['approved','consumed'].includes(row.status)&&!(closedHistory&&closedNoReturnHistory(row)))||row.mode!=='auto'||
        !Number.isSafeInteger(row.approvalExpiresAt)||
        (!allowExpiredApproval&&row.status==='approved'&&clock()>=row.approvalExpiresAt)||
        autoDenied||ticket!==autoDenialRevision)
        throw fail('E_WEBFLOW_V2_DENIED','V2 原候选状态或授权已失效');
      if(grant){
        // Historical one-candidate V2 grants remain one-use, not standing grants.
        if(grant.grantId!==row.autoGrantId||grant.epoch!==row.autoEpoch||
          settings.epoch!==grant.epoch||
          !Number.isSafeInteger(grant.approvedAt)||grant.approvedAt>clock())
          throw fail('E_WEBFLOW_V2_DENIED','V2 原候选的单次批准不匹配');
      }else{
        try{
          const approved=assertAutoGrant(settings,row.scope,{grantId:row.autoGrantId,epoch:row.autoEpoch,
            sourceUrl:row.source?.url,intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL});
          if(row.webClaim&&approved.accountScope!==row.invocation.accountScope)throw staleLedger();
        }catch(error){
          const denied=fail('E_WEBFLOW_V2_DENIED','V2 持续批准已撤销或超出审阅范围');
          if(error.code==='E_WEBFLOW_AUTO_DENIED')denied.webTaskInvalid=true;
          throw denied;
        }
      }
      if(autoDenied||ticket!==autoDenialRevision)
        throw fail('E_WEBFLOW_V2_DENIED','V2 核验期间授权已撤销');
      return;
    }
    const settings=await readSettings(); // Storage/schema uncertainty must remain an explicit failure.
    try{
      assertAutoGrant(settings,row.scope,{grantId:row.autoGrantId,epoch:row.autoEpoch,sourceUrl:row.source?.url});
      if(autoDenied||ticket!==autoDenialRevision)throw fail('E_WEBFLOW_AUTO_DENIED','持续批准已撤销');
    }catch(error){error.webTaskInvalid=true;throw error;}
  };
  const diagnosticUnknown=code=>({status:'unknown',code});
  const diagnosticUnavailable=()=>({status:'unavailable',code:'E_BRIDGE_DIAGNOSTIC_UNAVAILABLE'});
  const oneShotDenialPending=()=>Boolean(revokeAll||revokedTabs.size||revokedRequests.length);
  const diagnosticDenialPending=()=>Boolean(oneShotDenialPending()||autoDenied);
  const hasBridgeRecovery=async()=>{
    const bridge=revocationStorage?await readDiagnosticStorage(revocationStorage,CHATGPT_BRIDGE_LEDGER_KEY):null;
    if(bridge!=null&&!validRevocationFence(bridge))
      throw fail('E_BRIDGE_DIAGNOSTIC_STORAGE','诊断撤权围栏无法核验');
    return bridge!=null||oneShotDenialPending();
  };
  const assertOneShotPermitFence=async()=>{
    try{if(await hasBridgeRecovery())throw denyDraftOnce();}
    catch{throw denyDraftOnce();}
  };
  const hasDiagnosticRecovery=async()=>{
    const bridge=revocationStorage?await readDiagnosticStorage(revocationStorage,CHATGPT_BRIDGE_LEDGER_KEY):null;
    const auto=revocationStorage?await readDiagnosticStorage(revocationStorage,WEBFLOW_AUTO_GRANTS_KEY):null;
    if((bridge!=null&&!validRevocationFence(bridge))||(auto!=null&&!validAutoFence(auto)))
      throw fail('E_BRIDGE_DIAGNOSTIC_STORAGE','诊断撤权围栏无法核验');
    return bridge!=null||auto!=null||diagnosticDenialPending();
  };
  const diagnosticRead=read=>{
    const requestRevision=revocationRevision,policyRevision=autoPolicyRevision,denialRevision=diagnosticDenialRevision;
    const unchanged=()=>requestRevision===revocationRevision&&policyRevision===autoPolicyRevision&&
      denialRevision===diagnosticDenialRevision;
    return sequence(async()=>{
      try{
        if(await hasDiagnosticRecovery())return diagnosticUnknown('E_BRIDGE_DIAGNOSTIC_RECOVERY_PENDING');
        if(!unchanged())return diagnosticUnknown('E_BRIDGE_DIAGNOSTIC_STALE');
        const snapshot=await read();
        if(await hasDiagnosticRecovery())return diagnosticUnknown('E_BRIDGE_DIAGNOSTIC_RECOVERY_PENDING');
        if(!unchanged())return diagnosticUnknown('E_BRIDGE_DIAGNOSTIC_STALE');
        if(snapshot.status==='unavailable')return snapshot;
        const verifiedAt=clock(),readExpiresAt=verifiedAt+DIAGNOSTIC_READ_TTL;
        const assertCurrent=()=>{
          if(!unchanged()||diagnosticDenialPending()||clock()>=readExpiresAt)
            throw fail('E_BRIDGE_DIAGNOSTIC_STALE','网页诊断读取范围已变化或到期');
        };
        return {status:'ok',...snapshot,verifiedAt,readExpiresAt,assertCurrent};
      }catch{
        return diagnosticUnknown('E_BRIDGE_DIAGNOSTIC_STORAGE');
      }
    });
  };
  const readDiagnosticAutoSettings=async()=>validateAutoSettings(await readDiagnosticStorage(storage,WEBFLOW_AUTO_GRANTS_KEY));
  const stableJSON=value=>JSON.stringify(value,(_key,item)=>plain(item)?
    Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  // Only a fresh, unmodified B claim is transferable. The first attempt at
  // Controller admission invalidates this snapshot even if its ACK is lost.
  const claimDigest=(requestId,row)=>digestUtf8(stableJSON({requestId,row}));
  async function transferClaim(rows,requestId,documentId,verify){
    const {webClaim,...original}=rows[requestId];
    const idb=await resolveIdb();
    if(!idb||webClaim.digest!==await claimDigest(requestId,original))return null;
    const hostKey='host:'+webClaim.registrationId;
    const previous=await idb.transaction(['commandJournal'],'readonly',tx=>tx.get('commandJournal',hostKey));
    if(previous?.revoked!==true||previous.active!==false)return null;
    const revision=revocationRevision,policy=autoPolicyRevision;
    let final;
    try{
      await checkAuto(rows[requestId],{requestId});
      final=await verify(original);
      if(typeof final!=='function')return null;
    }catch(error){
      if(error.webTaskInvalid||['E_WEBFLOW_V2_DENIED','E_WEB_TASK_SOURCE','E_WEB_TASK_PROFILE','E_WEB_TASK_REVOKED'].includes(error.code))return null;
      throw error;
    }
    const next={...original,webHostDocumentId:documentId};
    const digest=await claimDigest(requestId,next);
    return idb.transaction(['commandJournal','frameworkKV','runs','results'],'readwrite',async tx=>{
      const entries=await tx.all('commandJournal');
      if(journalSnapshots.get(rows)!==journalState(entries))return null;
      const old=runnerHost(entries,original.webHostDocumentId),host=runnerHost(entries,documentId);
      if(!old||old.registrationId!==webClaim.registrationId||old.active!==false||old.revoked!==true||
        host?.active!==true||host.revoked!==false||host.namespace!==old.namespace||
        host.browserSessionIncarnation!==old.browserSessionIncarnation)return null;
      const flow=await tx.get('frameworkKV',workflowKey(original));
      if(flow?.status!=='B_CREATING'||flow.workflowId!==original.workflow.id||flow.revision!==webClaim.revision||flow.rootRequestId!==requestId||
        flow.rootJobId!==original.jobId||flow.rootGrantId!==original.autoGrantId||flow.early||flow.bRunId||flow.childRequestId||
        !coordinator.matchesParentDebit(flow,original))return null;
      for(const key of invocationKeys(original)){
        const index=await tx.get('commandJournal',key);
        if(index?.requestId!==requestId||index.jobId!==original.jobId||index.candidateId!==original.candidate.candidateId||
          stableJSON(index.invocation)!==stableJSON(original.invocation))return null;
      }
      const slot=await tx.get('runs','@slot');
      if(slot?.currentRunId||slot?.preview)return null;
      for(const owner of [old,host]){
        if(await tx.get('commandJournal','controller-start:'+canonical([owner.registrationId,requestId])))return null;
      }
      if(entries.some(entry=>entry?.requestId===requestId&&
        !['web-task-request','web-task-turn','web-task-candidate'].includes(entry.tag)&&
        !(isOneShot(original)&&entry.tag==='one-shot-permit'&&entry.permitId===original.autoGrantId))||
        (await tx.all('runs')).some(run=>run.requestId===requestId)||
        (await tx.all('results')).some(result=>result.requestId===requestId))return null;
      // Keep the same consumed slot, approval, deadline and workflow revision.
      next.webClaim={registrationId:host.registrationId,revision:flow.revision,digest};
      final();
      if(revision!==revocationRevision||(!isOneShot(original)&&(policy!==autoPolicyRevision||autoDenied))||oneShotDenialPending()||
        !(clock()<flow.workflowDeadlineAt&&clock()<next.approvalExpiresAt&&clock()<next.expiresAt))return null;
      await tx.put('commandJournal',{...next,tag:'web-task-request',requestId},webTaskRequestKey(requestId));
      return next;
    });
  }
  const denyDraftOnce=()=>fail('E_WEBFLOW_V2_DENIED','V2 本次操作候选、安装或授权已失效');
  // Interaction tokens and execution ACKs never cross a worker lifetime.
  // A confirmed review can issue a fresh interaction after source verification.
  const draftOnceReceipts=new Map();
  function revokeTabReceipts(tabId){
    const previous=revocationRevision++;
    for(const [id,receipt] of draftOnceReceipts){
      if(receipt.tabId===tabId)draftOnceReceipts.delete(id);
      else if(receipt.requestRevision===previous)receipt.requestRevision=revocationRevision;
    }
  }
  const currentDraftOnceRevision=({requestRevision,draftPolicyRevision})=>
    requestRevision===revocationRevision&&!oneShotDenialPending()&&
    (draftPolicyRevision===undefined||!autoDenied&&draftPolicyRevision===autoPolicyRevision);
  const activeDraftOnceCard=(requestId,row)=>{
    const receipt=draftOnceReceipts.get(requestId);
    return receipt?.phase==='reviewable'&&currentDraftOnceRevision(receipt)&&
      clock()<row.expiresAt&&stableJSON(row)===receipt.snapshot;
  };
  const projectDraftOnceRow=(requestId,row)=>{
    const projected=structuredClone(row);
    if(Object.hasOwn(projected,'cardRevision')){
      if(!activeDraftOnceCard(requestId,row))delete projected.cardRevision;
      else projected.cardRevision=draftOnceReceipts.get(requestId).interaction??row.cardRevision;
    }
    return projected;
  };
  const assertDraftOnceReview=(revision,row,assertCurrent)=>{
    if(assertCurrent()!==undefined||!currentDraftOnceRevision(revision))throw denyDraftOnce();
    const now=clock();
    if(!Number.isSafeInteger(row.expiresAt)||now>=row.expiresAt)throw denyDraftOnce();
    return now;
  };
  const oneShotScope=(kind,candidate,scope)=>{
    const intent=validateWebFlowTaskIntentV2(candidate.text),review=normalizeAutoScope(scope);
    const {taskId,installation}=review;
    if(kind===V2_SEND_ONCE){
      if(!isWebFlowV2SendOnceScope(review))throw denyDraftOnce();
      assertNewWebFlowV2Intent(intent);
    }else if(review.args.send!==false)throw denyDraftOnce();
    if(intent.taskId!==taskId||review.returnMode!=='none'||
      intent.returnMode!=='none'||!validRootEntryUrl(review.targetUrl)||
      stableJSON(review.args)!==stableJSON(webFlowV2ReviewedArgs(intent))||!installation?.version||
      installation.scriptId!==`task:${taskId}:${installation.version}`)throw denyDraftOnce();
    return review;
  };
  const readPendingDraftOnce=async(source,requestId,candidate,review)=>{
    const {rows,candidates,permits}=await readRowsSnapshot({diagnostic:true});
    const row=plain(rows)&&rows[requestId];
    if(!row||row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||row.site?.adapter!=='chatgpt'||
      (review.args.send===true&&(!row.invocation||!row.originalAAnchorMessageId||
        row.invocation.officialUserMessageId!==row.originalAAnchorMessageId))||
      row.status!=='prepared'||row.pendingAuto!==true||row.webReady!==false||row.v2Authorization||
      row.autoGrantId||row.claimAttempted||row.controllerAdmitted||row.controllerSubmitted||row.webHostDocumentId||
      !sameSource(row.source,source)||!sameCandidate(row,candidate)||stableJSON(row.scope)!==stableJSON(review)||
      Object.values(rows).filter(item=>item?.candidate?.candidateId===candidate.candidateId&&
        sameCandidateOwner(item,source,row.consumerId)&&
        (!row.invocation||!item.invocation||invocationKeys(item)[0]===invocationKeys(row)[0])).length!==1)
      throw denyDraftOnce();
    return {rows,row,candidates,permits};
  };
  const assertDraftOnceFence=(receipt,row,assertCurrent)=>{
    if(assertCurrent()!==undefined||!currentDraftOnceRevision(receipt))throw denyDraftOnce();
    assertV2AdmissionDeadline(row);
  };
  const readDraftOnceReceipt=async(requestId,source,phase)=>{
    const receipt=draftOnceReceipts.get(requestId);
    const {rows,permits}=await readRowsSnapshot({diagnostic:true});
    const row=plain(rows)&&rows[requestId];
    if(receipt?.phase!==phase||!sameSource(row?.source,source)||stableJSON(row)!==receipt.snapshot)
      throw fail('E_BRIDGE_REPLAY','本次操作缺少原始回执、已处理或状态不明');
    return {rows,row,receipt,permits};
  };
  const confirmDraftOnceRow=async(requestId,snapshot,expectedPermitSnapshot=null)=>{
    const {rows,permits,fromIdb}=await readRowsSnapshot({diagnostic:true});
    if(!plain(rows)||stableJSON(rows[requestId])!==snapshot)
      throw fail('E_WEBFLOW_AUTO_UNKNOWN','本次操作原记录写入回执不明，禁止重试');
    if(expectedPermitSnapshot&&fromIdb&&stableJSON(permits?.get(requestId))!==expectedPermitSnapshot)
      throw fail('E_WEBFLOW_AUTO_UNKNOWN','本次操作单次许可写入回执不明，禁止重试');
  };
  const hasDraftOnceArm=(requestId,row)=>{
    const receipt=draftOnceReceipts.get(requestId);
    return receipt?.phase==='armed'&&currentDraftOnceRevision(receipt)&&stableJSON(row)===receipt.snapshot;
  };
  const changeAuto=(update,{deny=false,recover=false,taskId,expectedDenialRevision=autoDenialRevision}={})=>{
    autoPolicyRevision++;
    if(deny){autoDenied=true;autoDenialRevision++;}
    return sequence(async()=>{
      const ticket=autoDenialRevision;
      if(!deny&&ticket!==expectedDenialRevision)throw fail('E_WEBFLOW_AUTO_DENIED','该启用或批准操作早于最近撤权');
      let previousFence;
      try{previousFence=await readAutoFence();}catch(error){
        if(!deny)throw error;
        // An unreadable session marker may contain other denials. Persist a
        // conservative local shutdown even when the session area is broken.
        previousFence={denied:true,revokedTaskIds:[],allRevoked:true};
      }
      const fence=deny?{denied:true,revokedTaskIds:[...new Set([...(previousFence?.revokedTaskIds||[]),...(taskId?[taskId]:[])])],
        ...(previousFence?.allRevoked?{allRevoked:true}:{})}:previousFence;
      // Denial marker survives a failed local write and a replacement worker.
      if(deny&&revocationStorage){
        try{await revocationStorage.set({[WEBFLOW_AUTO_GRANTS_KEY]:fence});}catch{/* Still persist local denial below. */}
      }
      const settings=validateAutoSettings((await storage.get(WEBFLOW_AUTO_GRANTS_KEY))?.[WEBFLOW_AUTO_GRANTS_KEY]);
      applyAutoFence(settings,fence);
      if(deny&&previousFence){settings.enabled=false;}
      const pendingRows=await update(settings);settings.epoch++;
      if(!deny&&ticket!==autoDenialRevision)throw fail('E_WEBFLOW_AUTO_DENIED','写入前持续批准已撤销');
      // A request in IDB cannot be approved by writing a shadow copy to
      // chrome.storage. Publish the grant only after the original row commits.
      // An interrupted write has no matching grant and cannot arm the row.
      const journaled=pendingRows&&await resolveIdb();
      if(journaled){
        await writeRows(pendingRows);
        if(ticket!==autoDenialRevision)throw fail('E_WEBFLOW_AUTO_DENIED','批准期间已撤权');
      }
      await storage.set({[WEBFLOW_AUTO_GRANTS_KEY]:settings,
        ...(pendingRows&&!journaled?{[CHATGPT_BRIDGE_LEDGER_KEY]:pendingRows}:{})});autoPolicyRevision++;
      const confirmed=validateAutoSettings((await storage.get(WEBFLOW_AUTO_GRANTS_KEY))?.[WEBFLOW_AUTO_GRANTS_KEY]);
      if(stableJSON(confirmed)!==stableJSON(settings)||ticket!==autoDenialRevision)
        throw fail('E_WEBFLOW_AUTO_UNKNOWN','批准写入回执不明；禁止自动准入');
      if(pendingRows&&stableJSON(await load())!==stableJSON(pendingRows))
        throw fail('E_WEBFLOW_AUTO_UNKNOWN','本次候选批准回执不明，禁止重试');
      if(deny||recover){
        if(revocationStorage){
          try{await revocationStorage.set({[WEBFLOW_AUTO_GRANTS_KEY]:null});}
          catch(error){if(!deny)throw error;} // Local denial is already confirmed durable.
        }
        if(ticket===autoDenialRevision)autoDenied=false;
      }
      return confirmed;
    });
  };
  const prune=(rows,now)=>{
    for(const [key,row] of Object.entries(rows))
      if(!row?.candidate&&(!plain(row)||!Number.isFinite(row.createdAt)||
        now-row.createdAt>7*86400000))delete rows[key];
    // Independent candidates are replay tombstones: expiry/restart must not make them reusable.
    // A live parent also fences duplicate approval after a lost ACK; ordinary
    // request churn must not erase that fence before its fixed expiry.
    const sorted=Object.keys(rows).filter(key=>!rows[key].candidate&&
      !(rows[key].kind==='conversation-grant'&&rows[key].status==='approved'&&now<rows[key].expiresAt))
      .sort((a,b)=>(rows[a].createdAt||0)-(rows[b].createdAt||0));
    for(const key of sorted.slice(0,Math.max(0,sorted.length-MAX_RECORDS)))delete rows[key];
  };
  const requireSource=source=>{
    if(!validChatGPTBridgeSource(source))throw fail('E_BRIDGE_SOURCE','原对话来源身份不合法');
  };
  const requireRequestId=requestId=>{
    if(typeof requestId!=='string'||!TOKEN.test(requestId))throw fail('E_BRIDGE_REQUEST','请求身份不合法');
  };
  const requireConversationGrant=(rows,grantId,source,scope,now,allocate=true)=>{
    requireRequestId(grantId);
    const grant=rows[grantId];
    if(grant?.kind!=='conversation-grant'||grant.status!=='approved'||
      !sameSource(grant.source,source)||!Number.isFinite(grant.expiresAt)||now>=grant.expiresAt||
      !Number.isSafeInteger(grant.remainingRuns)||grant.remainingRuns<0||
      grant.remainingRuns>CONVERSATION_GRANT_RUNS||allocate&&grant.remainingRuns===0)
      throw fail('E_BRIDGE_APPROVAL','当前聊天许可已失效、撤销或次数不足');
    if(!scope?.installation||!grant.scope?.installation||
      !sameScope(grant,grantId,scope.taskId,{},scope.targetUrl,scope.installation))
      throw fail('E_BRIDGE_CONTEXT','当前聊天许可与任务、精确目标或安装快照不匹配');
    return grant;
  };
  const requireConversationCandidate=(candidate,scope)=>{
    candidate=candidateSnapshot(candidate);
    const intent=validateChatGPTTaskIntent(candidate.text);
    // Host schema normalization can fill defaults absent in the original intent.
    if(intent.taskId!==scope.taskId||intent.targetUrl!==scope.targetUrl)
      throw fail('E_BRIDGE_CONTEXT','候选与本次任务或精确目标不匹配');
    return candidate;
  };
  const approveFromConversation=(row,grant,grantId,now)=>{
    grant.remainingRuns--;
    row.status='approved';row.mode='auto';row.approvedAt=now;row.conversationGrantId=grantId;
    row.approvalExpiresAt=Math.min(row.expiresAt,grant.expiresAt,now+300000);
  };
  const admitPersistentAuto=({source,candidate,allowPending=false,invocation,originalAAnchorMessageId,diagnosticLink,
    completeReply,parentRequestId,subscriptionEpoch,migrationEpoch,roundProof,reviewAudience,manifest=null,allowedReturnModes=null,...value},site)=>{
    if(parentRequestId!==undefined){
      requireRequestId(parentRequestId);
      if(!coordinator||site?.adapter!=='chatgpt')throw fail('E_WORKFLOW_WITNESS','缺少父步骤核验');
    }
    if(originalAAnchorMessageId!==undefined&&(site?.adapter!=='chatgpt'||
      typeof originalAAnchorMessageId!=='string'||!/^[A-Za-z0-9._:-]{8,128}$/u.test(originalAAnchorMessageId)))
      throw fail('E_BRIDGE_CONTEXT','原用户消息锚点必须来自可信官方读取');
    if(diagnosticLink!==undefined){
      if(site?.adapter!=='chatgpt'||!plain(diagnosticLink)||
        Object.keys(diagnosticLink).sort().join(',')!=='attemptKey,candidateAlias,roundKey'||
        ![diagnosticLink.roundKey,diagnosticLink.attemptKey].every(id=>typeof id==='string'&&UUID_V4.test(id))||
        typeof diagnosticLink.candidateAlias!=='string'||!/^[a-f0-9]{32}$/u.test(diagnosticLink.candidateAlias))
        throw fail('E_BRIDGE_CONTEXT','诊断关联必须为可信 ChatGPT 来源的固定标识');
      diagnosticLink=structuredClone(diagnosticLink);
    }
    candidate=candidateSnapshot(candidate);
    const v2=JSON.parse(candidate.text).protocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL;
    const intent=(v2?validateWebFlowTaskIntentV2:validateWebFlowTaskIntent)(candidate.text);
    // The reviewed two-phase PREPARE contract has its own schema and no send flag.
    const prepare=value.installation?.version==='0.3.0'&&intent.args.phase==='prepare';
    if(v2&&intent.taskId==='chatgpt.conversation.create'&&!prepare){
      assertNewWebFlowV2Intent(intent);
      if(!invocation)throw fail('E_BRIDGE_CONTEXT','缺少可信账号或本轮官方消息身份');
    }
    if(invocation!==undefined){
      if(site?.adapter!=='chatgpt'||!plain(invocation)||!originalAAnchorMessageId||
        invocation.officialUserMessageId!==originalAAnchorMessageId||
        ![invocation.accountScope,invocation.officialAssistantMessageId].every(id=>
          typeof id==='string'&&/^[A-Za-z0-9._:-]{8,128}$/u.test(id))||
        invocation.officialAssistantMessageId===originalAAnchorMessageId)
        throw fail('E_BRIDGE_CONTEXT','缺少可信账号或本轮官方消息身份');
      invocation={accountScope:invocation.accountScope,conversationId:chatGPTConversationId(source.url),
        officialUserMessageId:originalAAnchorMessageId,officialAssistantMessageId:invocation.officialAssistantMessageId};
    }
    const scope=normalizeAutoScope(value);
    if(v2&&(!site||site.adapter!=='chatgpt'||allowPending!==true||
      (manifest?scope.targetUrl!==webFlowV2ReviewedEntry(intent.taskId,manifest):!validRootEntryUrl(scope.targetUrl))))
      throw fail('E_WEBFLOW_V2_DENIED','V2 只接受已有 ChatGPT 文档中固定可信目标的待审批候选');
    if(intent.taskId!==scope.taskId||intent.returnMode!==scope.returnMode||!v2&&intent.targetUrl!==scope.targetUrl||
      stableJSON(v2?webFlowV2ReviewedArgs(intent,manifest,{allowedReturnModes:allowedReturnModes??(scope.returnMode?[scope.returnMode]:null)}):intent.args)!==stableJSON(scope.args))
      throw fail('E_BRIDGE_CONTEXT','候选与批准范围不同');
    return sequence(async()=>{
      const ticket=autoDenialRevision,requestRevision=revocationRevision,
        policyRevision=autoPolicyRevision,denialRevision=diagnosticDenialRevision,settings=await loadAuto();
      const rows=await load(),now=clock();prune(rows,now);
      const marker=migrationSnapshots.get(rows);
      const chat=site?.adapter==='chatgpt'&&scope.sourceOrigin===CHATGPT_TASK_PROFILE.origin;
      const frozen=chat&&idbEnabled&&(invocation||scope.taskId==='chatgpt.conversation.create')&&Object.values(rows).some(needsAccount);
      if(chat&&marker&&!invocation&&scope.taskId==='chatgpt.conversation.create')throw staleLedger();
      if(frozen){
        const current=await migrateSnapshot({rows,permits:pendingOneShotPermits,fromIdb:true});
        // A migration never admits the triggering command. The next native
        // submission must have started with the already committed watermark.
        if(!invocation||!marker||current!==marker||marker.state!=='fenced'||marker.conflict||
          migrationEpoch!==marker.epoch||!UUID_V4.test(migrationEpoch))throw staleLedger();
        if(Object.values(rows).some(item=>needsAccount(item)&&(
          item.candidate.candidateId===candidate.candidateId||item.originalAAnchorMessageId===originalAAnchorMessageId||
          item.candidate.turnKey===candidate.turnKey&&item.source.url===source.url)))throw staleLedger();
      }
      let grant;
      if(v2)try{
        const reviewed=assertAutoGrant(settings,scope,{sourceUrl:source.url,
          intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL});
        // Legacy grants are not proof of the active account. Draft-once
        // always requires its own card even for identical subsequent params.
        if(!invocation||scope.taskId!=='chatgpt.conversation.create'||
          reviewed.accountScope===invocation.accountScope&&scope.args.send!==false)grant=reviewed;
      }catch(error){
        if(!allowPending||error.code!=='E_WEBFLOW_AUTO_DENIED')throw error;
      }
      else try{grant=assertAutoGrant(settings,scope,{sourceUrl:source.url});}catch(error){
        if((site&&site.adapter!=='chatgpt')||!allowPending||!settings.enabled||error.code!=='E_WEBFLOW_AUTO_DENIED')throw error;
      }
      // V2 may only reuse a trusted, reviewed V2 scope; missing scopes remain
      // pending and must never inherit a historical V1 standing grant.
      const tombstoneKey=webTaskCandidateKey(DEFAULT_CONSUMER_ID,sourceOriginOf(source.url),candidate.candidateId);
      const keys=invocation?invocationKeys({consumerId:DEFAULT_CONSUMER_ID,source,candidate,invocation}):null;
      if(keys&&coverageSnapshots.has(rows))await reconcileInvocation(rows,keys);
      const hasTombstone=pendingCandidateTombstones?.has(keys?.[0]??tombstoneKey);
      // Always scan the original requests, including terminal and revoked rows.
      const duplicates=Object.entries(rows).filter(([,row])=>{
        if(!row.candidate)return false;
        if(!keys){
          // Older protocols may lack an account witness. A known physical
          // message cannot be admitted again through a protocol alias.
          if(row.invocation&&row.originalAAnchorMessageId===originalAAnchorMessageId&&
            row.invocation.conversationId===chatGPTConversationId(source.url)&&row.scope.sourceOrigin===scope.sourceOrigin)
            throw staleLedger();
          return row.candidate.candidateId===candidate.candidateId&&sameCandidateOwner(row,source);
        }
        if(!row.invocation){
          if(sourceOriginOf(row.source?.url)!==scope.sourceOrigin)return false;
          if(needsAccount(row)){
            if(frozen)return false;
            throw staleLedger();
          }
          return row.candidate.candidateId===candidate.candidateId&&sameCandidateOwner(row,source);
        }
        const [candidateKey,turnKey]=invocationKeys(row);
        return candidateKey===keys[0]||turnKey===keys[1];
      });
      if(duplicates.length||hasTombstone){
        const error=fail('E_BRIDGE_REPLAY','候选已准入或结果未知，禁止重放');
        const [originalRequestId,original]=duplicates[0]||[];
        if(invocation&&(!original||duplicates.length!==1||original.consumerId!==DEFAULT_CONSUMER_ID||
          original.site?.adapter!=='chatgpt'||original.originalAAnchorMessageId!==originalAAnchorMessageId||
          !sameSource(original.source,source)||!sameCandidate(original,candidate)||
          stableJSON(original.invocation)!==stableJSON(invocation)||stableJSON(original.scope)!==stableJSON(scope)||
          !TOKEN.test(original.jobId)||!TOKEN.test(originalRequestId)))throw staleLedger();
        if(invocation&&idbEnabled)await repairInvocation(rows,original,originalRequestId);
        if(invocation)Object.defineProperty(error,'originalRequest',{value:Object.freeze({
          requestId:originalRequestId,jobId:original.jobId})});
        const candidateAlias=original?.diagnosticLink?.candidateAlias;
        if(original&&diagnosticLink&&duplicates.length===1&&original.site?.adapter==='chatgpt'&&
          sameSource(original.source,source)&&TOKEN.test(originalRequestId)&&
          typeof candidateAlias==='string'&&/^[a-f0-9]{32}$/u.test(candidateAlias)&&
          (original.status==='prepared'?original.pendingAuto===true:
            ['approved','consumed'].includes(original.status)&&original.autoGrantId)){
          try{
            if(!await hasDiagnosticRecovery()){
              await checkAuto(original,{allowExpiredApproval:true,readSettings:readDiagnosticAutoSettings,
                permits:pendingOneShotPermits,requestId:originalRequestId,source:original.source});
              if(original.conversationGrantId!==undefined)
                requireConversationGrant(rows,original.conversationGrantId,source,original.scope,clock(),false);
              if(!await hasDiagnosticRecovery()&&ticket===autoDenialRevision&&requestRevision===revocationRevision&&
                policyRevision===autoPolicyRevision&&denialRevision===diagnosticDenialRevision)
                Object.defineProperty(error,'diagnosticDuplicate',{value:Object.freeze({requestId:originalRequestId,candidateAlias})});
            }
          }catch{/* Preserve the original replay denial when its diagnostic link cannot be verified. */}
        }
        throw error;
      }
      const candidateCount=Math.max(Object.values(rows).filter(row=>row.candidate).length,pendingCandidateTombstones?.size??0);
      if(candidateCount>=MAX_CANDIDATE_RECORDS)
        throw fail('E_BRIDGE_LIMIT','候选防重放记录已满');
      const requestId=generateId();requireRequestId(requestId);
      if(rows[requestId]||requestId===candidate.candidateId)throw fail('E_BRIDGE_REPLAY','请求身份冲突');
      const jobId=crypto.randomUUID();
      if(jobId===requestId||jobId===candidate.candidateId||rows[jobId]||Object.values(rows).some(row=>
        row.jobId===jobId||row.jobId===requestId))throw staleLedger();
      const row=rows[requestId]={consumerId:DEFAULT_CONSUMER_ID,source:structuredClone(source),scope,candidate,createdAt:now,
        ...(v2&&subscriptionEpoch?{subscriptionEpoch}:{}),
        jobId,...(invocation?{invocation}:{}),
        ...(originalAAnchorMessageId?{originalAAnchorMessageId}:{}),
        ...(diagnosticLink?{diagnosticLink}:{}),
        ...(v2?{intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL}:{}),
        ...(site?{site:structuredClone(site)}:{}),
        ...(site?.adapter==='chatgpt'?{webReady:false}:{}),
        expiresAt:now+600000,...(grant?{approvalExpiresAt:now+600000,approvedAt:now,status:'approved',mode:'auto',
        autoGrantId:grant.grantId,autoEpoch:settings.epoch}:{status:'prepared',pendingAuto:true})};
      await checkAuto(row,{requestId});
      // Verify the digest outside the write transaction. journalState fences
      // this request and the permit while admitStep checks the actual target.
      let verifiedParent;
      if(coordinator&&invocation&&scope.args.send===false&&completeReply){
        const parents=Object.entries(rows).filter(([id,item])=>item.workflow?.step==='B'&&
          item.v2Authorization?.kind===V2_SEND_ONCE&&item.status==='consumed'&&item.runId&&
          item.invocation?.accountScope===invocation.accountScope&&(!parentRequestId||id===parentRequestId));
        if(parents.length){
          const idb=await resolveIdb();
          const runs=await idb.transaction(['runs'],'readonly',tx=>Promise.all(parents.map(([,item])=>tx.get('runs',item.runId))));
          const match=parents.find(([,item],index)=>runs[index]?.target?.tabId===source.tabId&&
            runs[index].target.documentId===source.documentId&&runs[index].runId===item.runId);
          if(match){
            const [id,parent]=match;
            await checkAuto(parent,{requestId:id});
            verifiedParent=parent;
          }
        }
      }
      const assertParent=parent=>{
        if(parent?.v2Authorization?.kind===V2_SEND_ONCE){
          if(!verifiedParent||!parent.autoGrantId||parent.authorizationRevoked||parent.jobId!==verifiedParent.jobId||
            parent.autoGrantId!==verifiedParent.autoGrantId||parent.runId!==verifiedParent.runId||
            requestRevision!==revocationRevision||oneShotDenialPending())throw denyDraftOnce();
          return;
        }
        if(!parent?.autoGrantId||autoDenied||ticket!==autoDenialRevision||requestRevision!==revocationRevision||
          policyRevision!==autoPolicyRevision)throw fail('E_WEBFLOW_AUTO_DENIED','父任务的许可已改变');
        assertAutoGrant(settings,parent.scope,{sourceUrl:parent.source.url,grantId:parent.autoGrantId,
          epoch:parent.autoEpoch,intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL});
      };
      if(reviewAudience){
        if(!v2||grant||!invocation||!subscriptionEpoch||scope.returnMode!=='none'||scope.args.send!==false)
          throw denyDraftOnce();
        row.cardRevision=crypto.randomUUID();
        row.reviewFact=await prepareReviewFact(await resolveIdb(),reviewAudience,completeReply,now,row.expiresAt);
      }
      const replyProof={parentRequestId,completeReply,roundProof};
      if(coordinator&&completeReply)replyProof.digest=await digestUtf8(completeReply);
      await writeRows(rows,{admissionId:site?.adapter==='chatgpt'?requestId:undefined,assertParent,replyProof,
        assertReview:reviewAudience?.assertCurrent});
      if(row.reviewFact)await confirmDraftOnceRow(requestId,stableJSON(row));
      if(ticket!==autoDenialRevision)throw fail('E_WEBFLOW_AUTO_DENIED','准入期间批准已撤销');
      return {requestId,jobId,source:structuredClone(source),...structuredClone(scope),candidate:structuredClone(candidate),
        persistentAuto:true,pendingApproval:!grant,expiresAt:row.expiresAt};
    });
  };
  // Internal only. The Worker supplies the final synchronous fence for the
  // original round, source and verified installation after its async checks.
  function markReviewable(kind,{source,requestId,candidate,scope,originalAAnchorMessageId,assertCurrent,reviewOwners}={}){
    requireSource(source);requireRequestId(requestId);
    source=structuredClone(source);candidate=candidateSnapshot(candidate);
    const review=oneShotScope(kind,candidate,scope);
    if(typeof assertCurrent!=='function')throw denyDraftOnce();
    const revision={requestRevision:revocationRevision,tabId:source.tabId};
    return sequence(async()=>{
      await assertOneShotPermitFence();
      const {rows,row,permits}=await readPendingDraftOnce(source,requestId,candidate,review);
      if(originalAAnchorMessageId!==undefined&&row.originalAAnchorMessageId!==originalAAnchorMessageId)
        throw denyDraftOnce();
      if(draftOnceReceipts.has(requestId)||(!row.reviewFact&&Object.hasOwn(row,'cardRevision')))throw denyDraftOnce();
      const cardRevision=row.cardRevision??crypto.randomUUID();
      const check=()=>assertDraftOnceReview(revision,row,assertCurrent);
      check();
      row.cardRevision=cardRevision;
      if(row.reviewFact){
        if(row.reviewFact.phase!=='PENDING_VERIFICATION')throw denyDraftOnce();
        const proof=await reviewProof(requestId,row);
        Object.assign(row.reviewFact,{phase:'DISCLOSABLE',revision:2,proof});
      }
      let snapshot;
      draftOnceReceipts.set(requestId,{phase:'review-write-attempted'});
      try{
        await writeRows(rows,{permits,...(row.reviewFact?{reviewId:requestId,reviewOwners,assertReview:check}:{})});
        snapshot=stableJSON(row);
        await confirmDraftOnceRow(requestId,snapshot);
        await assertOneShotPermitFence();
      }catch{
        throw fail('E_WEBFLOW_AUTO_UNKNOWN','本次操作可审阅写入回执不明，禁止重试');
      }
      assertDraftOnceReview(revision,row,assertCurrent);
      draftOnceReceipts.set(requestId,{...revision,phase:'reviewable',snapshot});
      return {requestId,cardRevision,...(row.jobId?{jobId:row.jobId}:{})};
    });
  }
  function approveOnce(kind,{source,requestId,jobId,candidate,scope,cardRevision,expectedOneShotRevision,expectedPolicyRevision,draftPolicyRevision,originalAAnchorMessageId,assertCurrent}={}){
    requireSource(source);requireRequestId(requestId);
    source=structuredClone(source);candidate=candidateSnapshot(candidate);
    const review=oneShotScope(kind,candidate,scope);
    if(typeof cardRevision!=='string'||!UUID_V4.test(cardRevision)||
      (expectedOneShotRevision!==undefined&&!Number.isSafeInteger(expectedOneShotRevision))||
      (expectedPolicyRevision!==undefined&&!Number.isSafeInteger(expectedPolicyRevision))||
      typeof assertCurrent!=='function')throw denyDraftOnce();
    const revision={requestRevision:expectedOneShotRevision??revocationRevision,tabId:source.tabId,draftPolicyRevision};
    return sequence(async()=>{
      await assertOneShotPermitFence();
      const {rows,row,permits}=await readPendingDraftOnce(source,requestId,candidate,review);
      if(originalAAnchorMessageId!==undefined&&row.originalAAnchorMessageId!==originalAAnchorMessageId)
        throw denyDraftOnce();
      if(jobId!==undefined&&jobId!==row.jobId)throw denyDraftOnce();
      if(!activeDraftOnceCard(requestId,row)||(draftOnceReceipts.get(requestId).interaction??row.cardRevision)!==cardRevision)
        throw denyDraftOnce();
      const grantId=generateId();requireRequestId(grantId);
      const now=assertDraftOnceReview(revision,row,assertCurrent);
      const expiresAt=Math.min(row.expiresAt,now+120000);
      const permitTuple=await buildOneShotPermitTuple({requestId,permitId:grantId,row,candidate,scope:review,source});
      const oneShotPermit={...permitTuple,status:'approved',approvedAt:now,expiresAt};
      const nextPermits=permits?new Map(permits):new Map();
      nextPermits.set(requestId,oneShotPermit);
      Object.assign(row,{v2Authorization:{kind,grantId,permitId:grantId,epoch:0,approvedAt:now},
        ...(await resolveIdb()?{}:{oneShotPermit}),
        autoGrantId:grantId,autoEpoch:0,status:'approved',pendingAuto:false,
        mode:'auto',approvedAt:now,approvalExpiresAt:expiresAt});
      const expected=stableJSON(row);
      draftOnceReceipts.set(requestId,{phase:'approval-write-attempted'});
      await writeRows(rows,{permits:nextPermits});
      pendingOneShotPermits=nextPermits;
      await confirmDraftOnceRow(requestId,expected,stableJSON(oneShotPermit));
      await assertOneShotPermitFence();
      assertDraftOnceFence(revision,row,assertCurrent);
      draftOnceReceipts.set(requestId,{...revision,phase:'approved',snapshot:expected});
      return {requestId,approved:true,protocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL,grantId,permitId:grantId,epoch:0,expiresAt};
    });
  }
  async function dispatchOnceHandoff(kind,{source,requestId,grantId,expectedOneShotRevision,expectedPolicyRevision,originalAAnchorMessageId,assertCurrent,dispatch}={}){
    requireSource(source);requireRequestId(requestId);requireRequestId(grantId);source=structuredClone(source);
    if(typeof assertCurrent!=='function'||typeof dispatch!=='function')throw denyDraftOnce();
    const {acknowledgement}=await sequence(async()=>{
      await assertOneShotPermitFence();
      const {rows,row,receipt,permits}=await readDraftOnceReceipt(requestId,source,'approved');
      if(row.v2Authorization?.kind!==kind)throw denyDraftOnce();
      const permit=row.oneShotPermit??permits?.get(requestId);
      await verifyOneShotPermitTuple(permit,row,{requestId,source,scope:row.scope,originalAAnchorMessageId});
      if(row.autoGrantId!==grantId||permit.permitId!==grantId||
        (expectedOneShotRevision!==undefined&&expectedOneShotRevision!==revocationRevision))throw denyDraftOnce();
      const handoffKey=crypto.randomUUID(),keyHash=await digestUtf8(handoffKey);
      assertDraftOnceFence(receipt,row,assertCurrent);
      row.webDraftOnceHandoff={state:'reserved',keyHash,reservedAt:clock()};
      const snapshot=stableJSON(row);
      const message={requestId,handoffKey,expiresAt:row.approvalExpiresAt};
      // Once the write is attempted, even a lost write or read ACK cannot
      // cause another dispatch. Plaintext only leaves in the directed call.
      receipt.phase='reserving';
      await writeRows(rows,{permits});
      await confirmDraftOnceRow(requestId,snapshot);
      await assertOneShotPermitFence();
      let acknowledgement;
      assertDraftOnceFence(receipt,row,assertCurrent);
      try{
        acknowledgement=Promise.resolve(dispatch(message)).then(ack=>({ok:true,ack}),()=>({ok:false}));
      }catch{acknowledgement=Promise.resolve({ok:false});}
      Object.assign(receipt,{phase:'invoked',snapshot});
      return {acknowledgement};
    });
    // Keep the transport promise out of sequence so the original Content
    // can arm through the same ledger before replying to the handoff.
    const outcome=await acknowledgement;
    if(!outcome.ok)throw fail('E_WEBFLOW_HANDOFF_UNKNOWN','本次操作交接回执不明，禁止重派');
    return {requestId,dispatched:true,ack:outcome.ack};
  }
  function armOnce(kind,{requestId,source,handoffKey,originalAAnchorMessageId,assertCurrent}={}){
    requireSource(source);requireRequestId(requestId);source=structuredClone(source);
    if(typeof handoffKey!=='string'||!UUID_V4.test(handoffKey)||typeof assertCurrent!=='function')throw denyDraftOnce();
    return sequence(async()=>{
      await assertOneShotPermitFence();
      const {rows,row,receipt,permits}=await readDraftOnceReceipt(requestId,source,'invoked');
      if(row.v2Authorization?.kind!==kind)throw denyDraftOnce();
      const permit=row.oneShotPermit??permits?.get(requestId);
      await verifyOneShotPermitTuple(permit,row,{requestId,source,scope:row.scope,originalAAnchorMessageId});
      if(await digestUtf8(handoffKey)!==row.webDraftOnceHandoff.keyHash)throw denyDraftOnce();
      assertDraftOnceFence(receipt,row,assertCurrent);
      row.webReady=true;
      row.webDraftOnceHandoff={...row.webDraftOnceHandoff,state:'received',receivedAt:clock()};
      const snapshot=stableJSON(row);
      receipt.phase='consuming';
      await writeRows(rows,{permits});
      await confirmDraftOnceRow(requestId,snapshot);
      await assertOneShotPermitFence();
      assertDraftOnceFence(receipt,row,assertCurrent);
      Object.assign(receipt,{phase:'armed',snapshot});
      return {requestId,delivered:true,ready:true};
    });
  }
  return Object.freeze({
    // The request ID selects the original ledger row. Authority reads the
    // live auto epoch through this same queue for both V1 and V2.
    async withControllerAdmission(request,submit,verify=async()=>{}){
      // Classify by the durable row before consulting Bridge-only session
      // recovery. A broken Bridge fence must not block known unrelated runs.
      const idb=await resolveIdb();
      let existingRow;
      if(idb){
        const entry=await idb.transaction(['commandJournal'],'readonly',
          tx=>tx.get('commandJournal',webTaskRequestKey(request?.requestId)));
        if(entry!==undefined&&!plain(entry))throw fail('E_BRIDGE_STORAGE','提交请求记录无法核实');
        existingRow=entry?.tag==='web-task-request'?entry:null;
      }else{
        const existing=(await storage.get(CHATGPT_BRIDGE_LEDGER_KEY))?.[CHATGPT_BRIDGE_LEDGER_KEY];
        if(existing!==undefined&&!plain(existing))throw fail('E_BRIDGE_STORAGE','无法核实提交请求归属');
        if(!existing||!Object.hasOwn(existing,request?.requestId))return submit();
        if(!plain(existing[request.requestId]))throw fail('E_BRIDGE_STORAGE','提交请求记录无法核实');
        existingRow=existing[request.requestId];
      }
      if(!existingRow)return submit();
      if(existingRow.pendingAuto&&!existingRow.autoGrantId)
        throw fail('E_BRIDGE_APPROVAL','本次候选尚待精确批准，未执行');
      if(!existingRow.autoGrantId)return submit();
      const {submission}=await sequence(async()=>{
        const rows=await load(),row=rows[request?.requestId];
        if(!row?.autoGrantId)throw fail('E_BRIDGE_STORAGE','自动提交记录消失，禁止运行');
        await verify(row);
        if(row.status!=='consumed'||row.claimAttempted||row.controllerAdmitted||row.controllerSubmitted)
          throw fail('E_BRIDGE_REPLAY','本次自动请求已撤销、已提交或结果未知');
        const scope=row.scope,pin=request.source||request;
        const args=decodeValue(request.paramsWire);
        if(pin.kind!=='saved'||pin.scriptId!==scope.installation.scriptId||pin.revision!==scope.installation.revision||
          pin.contentHash!==scope.installation.contentHash||request.target?.mode!=='owned'||
          request.target.url!==scope.targetUrl||request.expectedTaskGeneration!==scope.installation.generation||
          request.expectedTaskInstallationId!==scope.installation.installationId||
          !sameScope(row,request.requestId,scope.taskId,args,scope.targetUrl,scope.installation))
          throw fail('E_BRIDGE_CONTEXT','实际 Controller 提交与持续批准范围不同');
        await checkAuto(row,{requestId:request.requestId});
        row.claimAttempted=true;row.claimAttemptedAt=clock();
        row.admissionMode=isOneShot(row)?'one-shot-permit':'auto';
        if(row.admissionMode==='auto'&&row.autoEpoch!==undefined)row.autoPolicyRevision=row.autoEpoch;
        await save(rows);
        const admissionFence={revoked:false};
        let assertFinalAdmission;
        try{
          assertV2AdmissionDeadline(row);
          const policyRevision=autoPolicyRevision;
          const commandRevision=draftOnceReceipts.get(request.requestId)?.draftPolicyRevision;
          const permission=await checkAuto(row,{requestId:request.requestId});
          const finalAutoEpoch=autoDenialRevision;
          const finalCheck=await verify(row);
          assertFinalAdmission=(phase)=>{
            if(commandRevision!==undefined&&(autoDenied||commandRevision!==autoPolicyRevision))
              throw new FoundationError('E_WEBFLOW_AUTO_DENIED','拟稿口令授权已改变');
            if((!isOneShot(row)||permission?.requiresStandingParent)&&
              (autoDenied||finalAutoEpoch!==autoDenialRevision||policyRevision!==autoPolicyRevision))
              throw new FoundationError('E_WEBFLOW_AUTO_DENIED','准入提交前原批准已改变');
            if(admissionFence.revoked||revokeAll||revokedTabs.has(row.source.tabId)||
              revokedRequests.some(item=>item.requestId===request.requestId&&sameSource(row.source,item.source)))
              throw new FoundationError('E_BRIDGE_REVOKED','最终提交前原文档或本次请求已撤销');
            finalCheck?.();
            if(phase!=='startup')assertV2AdmissionDeadline(row);
          };
          assertFinalAdmission();
        }catch(error){
          // The durable one-use fence already owns this attempt. Earlier
          // failures can be retryable, and errors from submit may be ambiguous.
          if(row.site?.adapter==='chatgpt'){
            const code=error?.code;
            const receipt={submitted:false,
              code:typeof code==='string'&&/^E_[A-Z0-9_]{1,64}$/u.test(code)?code:'E_BRIDGE_SUBMISSION_BLOCKED',
              at:clock()};
            if(!diagnosticDenialPending()){
              row.diagnosticSubmission=receipt;
              try{await save(rows);}catch{/* Keep the original rejection if the diagnostic write is uncertain. */}
            }else if(autoDenied&&!isOneShot(row)){
              // Let the already queued revocation persist before taking an
              // optional diagnostic write. Readers still enforce that revocation.
              void sequence(async()=>{
                if(autoDenied)return; // A failed or still-pending denial is not durable evidence.
                const {rows:latest}=await readRowsSnapshot({diagnostic:true});
                const original=plain(latest)&&latest[request.requestId];
                if(original?.status!=='consumed'||original.claimAttempted!==true||original.diagnosticSubmission||
                  original.autoGrantId!==row.autoGrantId||original.autoEpoch!==row.autoEpoch||
                  original.webHostDocumentId!==row.webHostDocumentId||!sameSource(original.source,row.source))return;
                original.diagnosticSubmission=receipt;
                await writeRows(latest);
              });
            }
          }
          throw error;
        }
        // Start under the fence and await outside sequence so Authority can
        // read the epoch and concurrent revocations can reach the live fence.
        admissionFences.set(request.requestId,admissionFence);
        let submission;
        try{
          submission=Promise.resolve(submit(phase=>{
            try{assertFinalAdmission(phase);}
            catch(error){
              if(error instanceof FoundationError)throw error;
              throw new FoundationError(error?.code||'E_BRIDGE_CONTEXT',error?.message||'准入来源已改变');
            }
          })).finally(()=>admissionFences.delete(request.requestId));
        }catch(error){
          admissionFences.delete(request.requestId);
          throw error;
        }
        submission.catch(()=>{});
        return {submission};
      });
      return submission;
    },
    readAutoSettings(){return sequence(loadAuto);},
    captureMigrationEpoch(){return sequence(captureMigrationEpoch);},
    blockPendingReview(requestId,reason){
      requireRequestId(requestId);
      return sequence(async()=>{
        const {rows,permits,fromIdb}=await readRowsSnapshot();
        const fact=rows[requestId]?.reviewFact;
        if(!fromIdb||fact?.phase!=='PENDING_VERIFICATION')return;
        Object.assign(fact,{phase:'BLOCKED',reason,revision:fact.revision+1});
        await writeRows(rows,{permits});
      });
    },
    reviewFactDiagnostics:deliveries.diagnostics,
    disconnectReviewFacts:deliveries.disconnect,
    reviewFactOperation(options){
      // Browser reads happen outside the admission queue. Transactions check
      // the exact card again so a slow or absent subscriber cannot hold a vote.
      const revision={requestRevision:revocationRevision};
      return (async()=>{
        await assertOneShotPermitFence();
        const {rows,fromIdb}=await readRowsSnapshot();
        if(!fromIdb)throw fail('E_BRIDGE_STORAGE','审阅通知需要原请求事务');
        // A T2 visible to another IDB reader is not yet a successful readback.
        for(const [id,receipt] of draftOnceReceipts)
          if(receipt.phase==='review-write-attempted')delete rows[id];
        return deliveries.operate({...options,records:rows,assertCurrent:()=>{
          if(!currentDraftOnceRevision(revision))throw denyDraftOnce();
          options.assertCurrent();
        }});
      })();
    },
    restoreReviewInteraction(requestId,assertCurrent,expectedProof){
      requireRequestId(requestId);
      const revision={requestRevision:revocationRevision};
      return sequence(async()=>{
        await assertOneShotPermitFence();
        const {rows,fromIdb}=await readRowsSnapshot();
        const row=rows[requestId];
        if(!fromIdb||row?.status!=='prepared'||!row.pendingAuto||row.webReady!==false||row.autoGrantId||
           !expectedProof||expectedProof!==row.reviewFact?.proof||!await verifiedReview(requestId,row))throw denyDraftOnce();
        assertDraftOnceReview(revision,row,assertCurrent);
        if(!draftOnceReceipts.has(requestId))draftOnceReceipts.set(requestId,{...revision,tabId:row.source.tabId,
          phase:'reviewable',interaction:crypto.randomUUID(),snapshot:stableJSON(row)});
        return projectDraftOnceRow(requestId,row).cardRevision;
      });
    },
    markV2DraftOnceReviewable:options=>markReviewable(V2_DRAFT_ONCE,options),
    markV2SendOnceReviewable:options=>markReviewable(V2_SEND_ONCE,options),
    approveV2DraftOnce:options=>approveOnce(V2_DRAFT_ONCE,options),
    approveV2SendOnce:options=>approveOnce(V2_SEND_ONCE,options),
    dispatchV2DraftOnceHandoff:options=>dispatchOnceHandoff(V2_DRAFT_ONCE,options),
    dispatchV2SendOnceHandoff:options=>dispatchOnceHandoff(V2_SEND_ONCE,options),
    armV2DraftOnce:options=>armOnce(V2_DRAFT_ONCE,options),
    armV2SendOnce:options=>armOnce(V2_SEND_ONCE,options),
    // A trusted native click stores an exact, protocol-specific V2 scope.
    // Each later A document gets a NEW one-use request, never a reused candidate.
    approveV2Pending({source,requestId,candidate,scope,manifest=null,allowedReturnModes=null}={}){
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','V2 原聊天身份不合法');
      requireRequestId(requestId);candidate=candidateSnapshot(candidate);
      const intent=validateWebFlowTaskIntentV2(candidate.text),review=normalizeAutoScope(scope);
      const validTarget=manifest?review.targetUrl===webFlowV2ReviewedEntry(intent.taskId,manifest):validRootEntryUrl(review.targetUrl);
      if(review.taskId!==intent.taskId||review.returnMode!==intent.returnMode||!validTarget||
        stableJSON(review.args)!==stableJSON(webFlowV2ReviewedArgs(intent,manifest,{allowedReturnModes:allowedReturnModes??(review.returnMode?[review.returnMode]:null)})))
        throw fail('E_WEBFLOW_V2_DENIED','V2 可信审批目标、参数或安装审核内容不一致');
      return (async()=>{
        let expiresAt;
        await changeAuto(async settings=>{
          const rows=await load(),row=rows[requestId],now=clock();
          if(!row||row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||
            row.site?.adapter!=='chatgpt'||row.reviewFact||row.workflow?.step==='C'||!row.pendingAuto||row.status!=='prepared'||
            row.v2Authorization||row.autoGrantId||row.claimAttempted||row.controllerAdmitted||row.controllerSubmitted||
            !sameSource(row.source,source)||!sameCandidate(row,candidate)||
            stableJSON(row.scope)!==stableJSON(review)||
            now>=row.expiresAt||autoDenied||revokeAll||revokedTabs.has(source.tabId)||
            revokedRequests.some(item=>item.requestId===requestId&&sameSource(item.source,source)))
            throw fail('E_WEBFLOW_V2_DENIED','V2 候选已处理、状态未知或来源和授权不匹配');
          if(!Object.hasOwn(settings.grants,review.taskId)&&Object.keys(settings.grants).length>=128)
            throw fail('E_BRIDGE_LIMIT','持续批准记录已满');
          const grantId=generateId();requireRequestId(grantId);
          // Enabling this newly reviewed scope must not quietly resume
          // unrelated grants that the user previously paused globally.
          if(settings.enabled!==true){
            for(const previous of Object.values(settings.grants))
              if(previous.state==='active')previous.state='revoked';
          }
          settings.enabled=true; // Native click permits this reviewed V2 scope.
          settings.grants[review.taskId]={scope:review,grantId,
            ...(row.invocation&&review.taskId==='chatgpt.conversation.create'?{accountScope:row.invocation.accountScope}:{}),
            intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL,state:'active',approvedAt:now};
          row.autoGrantId=grantId;row.autoEpoch=settings.epoch+1;
          row.status='approved';row.pendingAuto=false;row.mode='auto';row.approvedAt=now;
          row.approvalExpiresAt=Math.min(row.expiresAt,now+120000);
          expiresAt=row.approvalExpiresAt;
          return rows; // Original storage update persists grant and request together.
        },{recover:true});
        return {requestId,approved:true,protocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL,expiresAt};
      })();
    },
    assertV2WebTaskGrant({requestId,source,scope,grantId,epoch}={}){
      requireRequestId(requestId);
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','V2 查询来源不合法');
      return sequence(async()=>{
        const row=(await load())[requestId];
        if(row?.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||
          !sameSource(row.source,source)||!['approved','consumed'].includes(row.status)||
          row.autoGrantId!==grantId||row.autoEpoch!==epoch||
          stableJSON(row.scope)!==stableJSON(scope)||revokeAll||revokedTabs.has(source.tabId)||
          revokedRequests.some(item=>item.requestId===requestId&&sameSource(item.source,source)))
          throw fail('E_WEBFLOW_V2_DENIED','V2 原候选的审批与来源不匹配');
        await checkAuto(row,{requestId,source});
        return {allowed:true};
      });
    },
    // Trusted history only: does not resurrect a consumed grant, page
    // identity, activation, new execution or A delivery. Exact V2 grant and
    // all explicit revocation fences still apply after the source tab closes.
    assertClosedNoReturnHistory({requestId,source,scope,grantId,epoch}={}){
      requireRequestId(requestId);
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','历史来源不合法');
      return sequence(async()=>{
        const row=(await load())[requestId];
        if(!closedNoReturnHistory(row)||!sameSource(row.source,source)||
          row.autoGrantId!==grantId||row.autoEpoch!==epoch||!grantId||
          stableJSON(row.scope)!==stableJSON(scope)||revokeAll||revokedTabs.has(source.tabId)||
          revokedRequests.some(item=>item.requestId===requestId&&sameSource(item.source,source)))
          throw fail('E_BRIDGE_REVOKED','原独立任务的历史读取权限已撤销或不匹配');
        await checkAuto(row,{closedHistory:true,requestId,source});
        return {allowed:true};
      });
    },
    captureAutoDenialEpoch(){return autoDenialRevision;},
    // Outside-queue read/delivery verification must notice replacement grants
    // as well as synchronous denials while its browser observations await.
    captureAutoPolicyEpoch(){return autoPolicyRevision;},
    captureOneShotPermitEpoch(){return revocationRevision;},
    isRowSubmitted(row){return isLegacySubmitted(row,idbEnabled);},
    captureWebTaskReadFence(requestId,source){
      requireRequestId(requestId);
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','网页来源身份不合法');
      const ticket=revocationRevision;
      // Async ledger reads establish row identity; this existing revocation
      // epoch closes the final read-to-disclosure race without another read.
      return ()=>{
        if(ticket!==revocationRevision||revokeAll||revokedTabs.has(source.tabId)||
          revokedRequests.some(item=>item.requestId===requestId&&sameSource(source,item.source)))
          throw fail('E_BRIDGE_REVOKED','原网页请求已撤销，禁止读取结果');
      };
    },
    assertWebTaskDelivery(requestId,source){
      requireRequestId(requestId);
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','网页来源身份不合法');
      return sequence(async()=>{
        const ticket=revocationRevision,rows=await load(),row=rows[requestId];
        const final=()=>{
          if(!row?.site||!sameSource(row.source,source)||row.status!=='consumed'||!isLegacySubmitted(row,idbEnabled)||
            (row.scope?.returnMode!==undefined&&!['draft','send'].includes(row.scope.returnMode))||row.webDelivery!=='dispatching'||ticket!==revocationRevision||revokeAll||revokedTabs.has(source.tabId)||
            revokedRequests.some(item=>item.requestId===requestId&&sameSource(source,item.source)))
            throw fail('E_BRIDGE_REVOKED','原网页请求已撤销或不再允许交付');
        };
        final();await checkAuto(row,{requestId,source});final();return final;
      });
    },
    setAutoEnabled(enabled,{expectedDenialRevision}={}){
      if(typeof enabled!=='boolean')throw fail('E_BRIDGE_SCHEMA','自动开关必须为布尔值');
      return changeAuto(state=>{state.enabled=enabled;},{deny:!enabled,recover:enabled,expectedDenialRevision});
    },
    approveAuto(value,{expectedDenialRevision,pendingRequest}={}){
      const scope=normalizeAutoScope(value);
      if(scope.returnMode!==undefined)throw fail('E_WEBFLOW_V2_DENIED','显式回填模式必须通过原 V2 候选可信审批');
      const parameterPolicy=normalizeAutoParameterPolicy(value.parameterPolicy,scope);
      return changeAuto(async state=>{
        let rows,row;
        if(pendingRequest){
          requireSource(pendingRequest.source);requireRequestId(pendingRequest.requestId);
          rows=await load();row=rows[pendingRequest.requestId];
          if(!state.enabled||row?.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL||
            !sameSource(row?.source,pendingRequest.source)||!row.pendingAuto||
            row.status!=='prepared'||clock()>=row.expiresAt)
            throw fail('E_BRIDGE_APPROVAL','待批准候选已取消、失效或已处理，未执行');
          if(!sameCandidate(row,pendingRequest.candidate)||
            stableJSON(row.scope)!==stableJSON(scope))
            throw fail('E_BRIDGE_CONTEXT','审阅的候选、来源或精确安装范围已改变');
        }
        if(!Object.hasOwn(state.grants,scope.taskId)&&Object.keys(state.grants).length>=128)
          throw fail('E_BRIDGE_LIMIT','持续批准记录已满');
        state.grants[scope.taskId]={scope,...(parameterPolicy?{parameterPolicy}:{}),grantId:generateId(),state:'active',approvedAt:clock()};
        if(scope.taskId===draftCommandTaskId)delete state.draftCommandsRevoked;
        if(row){
          row.status='approved';row.mode='auto';row.approvedAt=clock();
          row.approvalExpiresAt=row.expiresAt;row.autoGrantId=state.grants[scope.taskId].grantId;
          row.autoEpoch=state.epoch+1;
        }
        return rows;
      },{expectedDenialRevision});
    },
    revokeAuto(taskId){
      if(typeof taskId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,59}$/u.test(taskId))
        throw fail('E_BRIDGE_SCHEMA','撤销必须指定准确任务 ID');
      return changeAuto(state=>{
        if(Object.hasOwn(state.grants,taskId))state.grants[taskId].state='revoked';
        // The narrow command default has no standing grant to mark revoked.
        else if(taskId===draftCommandTaskId)state.draftCommandsRevoked=true;
      },{deny:true,taskId});
    },
    admitAuto({source,candidate,allowPending=false,...value}){
      requireSource(source);return admitPersistentAuto({source,candidate,allowPending,...value});
    },
    // Trusted ingress only; no page RPC is added to the legacy Bridge protocol.
    // This is the same trigger ledger/queue/tombstone, never a second Task DB.
    admitWebTask({source,site,candidate,allowPending=false,...value}){
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','网页来源身份不合法');
      const selected=createSiteProfileRegistry({profiles:[site],adapterIds:[site?.adapter],
        protocolIds:['webflow.task.intent.v1']}).select(source.url);
      if(!selected||selected.origin!==value.sourceOrigin||
        (selected.adapter==='chatgpt'||selected.origin===CHATGPT_TASK_PROFILE.origin?
          stableJSON(selected)!==stableJSON(CHATGPT_TASK_PROFILE)||!validChatGPTBridgeSource(source):
          selected.adapter!=='generic'))throw fail('E_BRIDGE_SOURCE','网站配置与实际来源不符');
      return admitPersistentAuto({source,candidate,allowPending,...value},selected);
    },
    async hasPendingWebTasks(){
      // Lifecycle reads this while holding the original run-admission lock.
      // Never acquire our queue here: submission holds this queue while waiting
      // for that lock. A stale positive read only conservatively retains Host.
      const {rows}=await readRowsSnapshot();
      return Object.entries(rows??{}).some(([requestId,row])=>row?.site&&
        (!isOneShot(row)||row.status!=='approved'||hasDraftOnceArm(requestId,row))&&
        (['approved','consumed'].includes(row.status)||
        row.status==='revoked'&&row.webSourceClosed===true&&independentSubmitted(row))&&
        !['delivered','drafted','not-required'].includes(row.webDelivery)&&clock()<row.approvalExpiresAt);
    },
    // One durable UI-activation tombstone per original Run. Never resumes or
    // recreates a task, even if Chrome's tab activation acknowledgement is lost.
    reserveWebTaskActivation({requestId,source,runId}={}){
      requireRequestId(requestId);
      if(!validWebTaskSource(source)||typeof runId!=='string'||!TOKEN.test(runId))
        throw fail('E_WEB_TASK_VIEW','目标运行或来源身份不合法');
      return sequence(async()=>{
        const ticket=revocationRevision,rows=await load(),row=rows[requestId];
        if(!row?.site||row.site.adapter!=='chatgpt'||!sameSource(row.source,source)||
          row.status!=='consumed'||!isLegacySubmitted(row,idbEnabled)||!row.webHostDocumentId)
          throw fail('E_WEB_TASK_VIEW','原请求不再具备查看资格');
        if(row.webActivation)
          throw fail('E_BRIDGE_REPLAY','已请求过显示此执行页面，包含回执未知；不会重复激活');
        await checkAuto(row,{requestId,source});
        if(ticket!==revocationRevision||revokeAll||revokedTabs.has(source.tabId)||
          revokedRequests.some(item=>item.requestId===requestId&&sameSource(item.source,source)))
          throw fail('E_BRIDGE_REVOKED','查看前原请求已撤销');
        row.webActivation={runId,at:clock(),state:'dispatched-unknown'};
        await save(rows);await checkAuto(row,{requestId,source});
        if(ticket!==revocationRevision||revokeAll||revokedTabs.has(source.tabId))
          throw fail('E_BRIDGE_REVOKED','写入期间撤销；不执行任何标签激活');
        return {requestId,runId,reserved:true};
      });
    },
    inspectWebTask(requestId){
      requireRequestId(requestId);
      return sequence(async()=>{
        const row=(await load())[requestId];
        return row?.site?projectDraftOnceRow(requestId,row):null;
      });
    },
    // For trusted adapters only. The caller verifies the current browser,
    // site and installation fence and projects the row before disclosure.
    readWebTaskDiagnosticScope({source}={}){
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','网页诊断读取范围不合法');
      return diagnosticRead(async()=>{
        await readDiagnosticAutoSettings();
        return {};
      });
    },
    readWebTaskDiagnostic({requestId,source,history=false}={}){
      requireRequestId(requestId);
      if(!validWebTaskSource(source)||typeof history!=='boolean')
        throw fail('E_BRIDGE_SOURCE','网页诊断读取范围不合法');
      source=structuredClone(source);
      return diagnosticRead(async()=>{
        const {rows,permits}=await readRowsSnapshot({diagnostic:true});
        const row=rows?.[requestId];
        if(!row?.site||(history?row.source?.url!==source.url:!sameSource(row.source,source)))
          return diagnosticUnavailable();
        if(!validWebTaskSource(row.source)||!plain(row.scope))
          throw fail('E_BRIDGE_DIAGNOSTIC_STORAGE','原网页请求身份无法核验');
        const closedHistory=history&&closedNoReturnHistory(row);
        if(history){
          const submitted=row.status==='consumed'&&isLegacySubmitted(row,idbEnabled)&&
            typeof row.webHostDocumentId==='string'&&!!row.webHostDocumentId;
          if(!closedHistory&&!submitted)return diagnosticUnavailable();
        }else if(!['prepared','approved','consumed'].includes(row.status))return diagnosticUnavailable();
        if(row.status==='prepared'?row.pendingAuto!==true:!row.autoGrantId)return diagnosticUnavailable();
        // Preserve the original grant check while allowing the matching
        // request's expired approval to be observed as a historical fact.
        try{
          await checkAuto(row,{closedHistory,allowExpiredApproval:true,readSettings:readDiagnosticAutoSettings,permits,requestId,source:row.source});
          if(row.conversationGrantId!==undefined)
            requireConversationGrant(rows,row.conversationGrantId,row.source,row.scope,clock(),false);
        }catch(error){
          if(!['E_WEBFLOW_V2_DENIED','E_WEBFLOW_AUTO_DENIED','E_BRIDGE_APPROVAL','E_BRIDGE_CONTEXT'].includes(error.code))throw error;
          return diagnosticUnavailable();
        }
        return {requestId,row:projectDraftOnceRow(requestId,row)};
      });
    },
    listWebTasks({source,includeLegacy=false}={}){
      if(source!==undefined&&!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','网页来源身份不合法');
      source=source===undefined?undefined:structuredClone(source);
      return sequence(async()=>{
        // Reconciliation is read-only, including when a revocation fence is pending.
        // Callers must still verify current authority before any action.
        const {rows}=await readRowsSnapshot();
        return Object.entries(rows??{}).filter(([requestId,row])=>{
          if(source!==undefined&&!sameSource(row?.source,source))return false;
          if(row?.site)return true;
          // Internal trusted history opt-in only. Legacy rows never become
          // eligible for site query, claim, reconciliation or admission.
          if(includeLegacy!==true||!plain(row)||row.kind==='conversation-grant'||!TOKEN.test(requestId)||
            !validChatGPTBridgeSource(row.source)||!plain(row.scope)||
            typeof row.scope.taskId!=='string'||!plain(row.scope.args))return false;
          try{requestScope(requestId,row.scope.taskId,row.scope.args,row.scope.targetUrl,row.scope.installation);}
          catch{return false;}
          return true;
        })
          .map(([requestId,row])=>({requestId,...projectDraftOnceRow(requestId,row)}));
      });
    },
    // WebFlow owns the A/B stage; this is an immutable proof on the SAME
    // existing trigger row, never a second queue, DB, grant or Task runner.
    recordWebTaskPreparedB(requestId,proof){
      requireRequestId(requestId);
      const fields=['prepareRunId','prepareRequestId','resultId','tabId','documentId',
        'url','draftSha256','installationId','generation','manifestHash',
        'contentHash','profileVerified'];
      if(!plain(proof)||Object.keys(proof).sort().join(',')!==fields.sort().join(',')||
        !TOKEN.test(proof.prepareRequestId)||proof.prepareRequestId!==requestId||
        typeof proof.prepareRunId!=='string'||!proof.prepareRunId||
        typeof proof.resultId!=='string'||!proof.resultId||
        !Number.isSafeInteger(proof.tabId)||proof.tabId<0||
        typeof proof.documentId!=='string'||!proof.documentId||
        proof.url!=='https://chatgpt.com/'||
        typeof proof.draftSha256!=='string'||!/^[a-f0-9]{64}$/.test(proof.draftSha256)||
        typeof proof.installationId!=='string'||!proof.installationId||
        !Number.isSafeInteger(proof.generation)||proof.generation<1||
        ['manifestHash','contentHash'].some(k=>typeof proof[k]!=='string'||!/^[a-f0-9]{64}$/.test(proof[k]))||
        proof.profileVerified!==false)
        throw fail('E_CHAT_B_PREPARE','待批准 B 证据结构无效或账户未经核验');
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(row?.site?.adapter!=='chatgpt'||row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||
          row.scope?.args?.phase!=='prepare'||row.status!=='consumed'||
          !isLegacySubmitted(row,idbEnabled)||!row.webHostDocumentId||
          proof.installationId!==row.scope.installation.installationId||
          proof.generation!==row.scope.installation.generation||
          proof.manifestHash!==row.scope.installation.manifestHash||
          proof.contentHash!==row.scope.installation.contentHash)
          throw fail('E_CHAT_B_PREPARE','原 ChatGPT B 请求或已安装身份不匹配');
        if(row.webBPrepared){
          if(stableJSON(row.webBPrepared)!==stableJSON(proof))
            throw fail('E_BRIDGE_REPLAY','原 B 的准备证据已固定，不得覆盖');
          return {requestId,stage:'prepared-account-unverified'};
        }
        await checkAuto(row,{requestId});
        row.webBPrepared=structuredClone(proof);
        row.webObservation={...row.webObservation,execution:'prepared-account-unverified',
          persistence:'verified',release:'released',
          runId:proof.prepareRunId,resultId:proof.resultId};
        await save(rows);
        return {requestId,stage:'prepared-account-unverified'};
      });
    },
    recordWebTaskObservation(requestId,observation){
      requireRequestId(requestId);
      if(!plain(observation))throw fail('E_BRIDGE_SCHEMA','网页观察必须为受限对象');
      const patch={};
      for(const key of ['execution','persistence','release','delivery','aiReplyObserved','runId','resultId','error','deliveryError']){
        if(!Object.hasOwn(observation,key))continue;
        const value=observation[key];
        if(key==='error'||key==='deliveryError'){
          if(value!==null&&(!plain(value)||Object.keys(value).some(field=>!['code','message'].includes(field))||
            Object.entries(value).some(([field,text])=>typeof text!=='string'||text.length>(field==='code'?128:2048))))
            throw fail('E_BRIDGE_SCHEMA','网页观察错误对象不合法或超限');
        }else if(key==='aiReplyObserved'?typeof value!=='boolean':
          typeof value!=='string'||!value||value.length>128){
          throw fail('E_BRIDGE_SCHEMA','网页观察字段不合法或超限');
        }
        patch[key]=structuredClone(value);
      }
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(!row?.site)throw fail('E_BRIDGE_REQUEST','没有对应的网页请求记录');
        if(row.site.adapter==='chatgpt'&&['delivered','drafted','not-required'].includes(row.webDelivery)){
          // This row is the immutable original A result receipt. Observers
          // cannot replace its Run/Result, delivery or diagnostic evidence.
          if(Object.entries(patch).some(([key,value])=>
            stableJSON(value)!==stableJSON(row.webObservation?.[key])))
            throw fail('E_BRIDGE_REPLAY','已确认原聊天交付回执不得被后续观察覆盖');
          return {requestId,webObservation:structuredClone(row.webObservation)};
        }
        row.webObservation={...row.webObservation,...patch};
        await save(rows);
        return {requestId,webObservation:structuredClone(row.webObservation)};
      });
    },
    // Metadata-only settlement: no A permission, no A side effect, no new Run.
    recordWebTaskNoReturn(requestId,{runId,resultId,hostDocumentId,execution='completed',error}={},publish){
      requireRequestId(requestId);
      if(![runId,resultId,hostDocumentId].every(value=>typeof value==='string'&&value.length>0&&value.length<=128))
        throw fail('E_BRIDGE_SCHEMA','不回填终态缺少原运行身份');
      if(!['completed','failed','stopped'].includes(execution)||
        (execution==='completed'?error!==undefined:!plain(error)||
          Object.keys(error).sort().join(',')!=='code,message'||typeof error.code!=='string'||!error.code||error.code.length>128||
          typeof error.message!=='string'||error.message.length>2048))
        throw fail('E_BRIDGE_SCHEMA','不回填终态必须是已核实的完成或失败状态');
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(row?.site?.adapter!=='chatgpt'||row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||
          row.scope?.returnMode!=='none'||
          !['consumed','revoked'].includes(row.status)||!isLegacySubmitted(row,idbEnabled)||
          row.webHostDocumentId!==hostDocumentId||row.webDispatchIntent||
          (row.webDelivery!==undefined&&row.webDelivery!=='not-required')||
          (row.webObservation?.runId&&row.webObservation.runId!==runId)||
          (row.webObservation?.resultId&&row.webObservation.resultId!==resultId))
          throw fail('E_BRIDGE_REPLAY','不回填终态与原候选、Run/Result 或宿主不匹配');
        if(row.webDelivery==='not-required'){
          if(row.webObservation?.runId!==runId||row.webObservation?.resultId!==resultId||
            row.webObservation.execution!==execution||stableJSON(row.webObservation.error??null)!==stableJSON(error??null))
            throw fail('E_BRIDGE_REPLAY','不回填终态不得更换运行身份');
          return {requestId,delivery:'not-required'};
        }
        row.webDelivery='not-required';
        row.webObservation={execution,persistence:'verified',release:'released',
          runId,resultId,delivery:'not-required',...(error?{error:structuredClone(error)}:{})};
        await writeRows(rows,{settlement:publish?{requestId,publish}:undefined});
        return {requestId,delivery:'not-required'};
      });
    },
    advanceWebTaskDelivery(requestId,{source,runId,resultId,revision,stage,contentSha256,assertCurrent}={}){
      requireRequestId(requestId);requireSource(source);
      return sequence(async()=>{
        const ticket=revocationRevision,rows=await load(),row=rows[requestId];
        const stages=row?.webDeliveryStages,intent=row?.webDispatchIntent;
        if(!stages||row.status!=='consumed'||row.webDelivery!=='dispatching'||!sameSource(row.source,source)||
          !isLegacySubmitted(row,idbEnabled)||!requiresProof(row.scope)||intent?.runId!==runId||intent.resultId!==resultId||
          typeof revision!=='string'||!UUID_V4.test(revision)||typeof assertCurrent!=='function')
          throw fail('E_CHAT_DELIVERY_PROOF','原交付槽、来源或修订不匹配');
        proofPolicy.assertOriginalADispatchIntent(row,requestId,'dispatching',intent);
        if(stage==='write'&&stages.writeAt===undefined){
          stages.revision=revision;
          stages.writeAt=clock();
        }else if(stage==='readback'&&stages.revision===revision&&Number.isFinite(stages.writeAt)&&
          stages.readbackAt===undefined&&contentSha256===intent.contentSha256){
          stages.readbackAt=clock();
          stages.readbackSha256=contentSha256;
        }else if(stage==='submit'&&row.scope.returnMode==='send'&&stages.revision===revision&&
          Number.isFinite(stages.readbackAt)&&stages.readbackSha256===intent.contentSha256&&stages.submitAt===undefined){
          stages.submitAt=clock();
        }else throw fail('E_BRIDGE_REPLAY','交付阶段重复、越序或原修订已失效');
        await checkAuto(row,{requestId,source});
        if(ticket!==revocationRevision)throw fail('E_BRIDGE_REVOKED','交付期间原请求已撤销');
        assertCurrent();
        await save(rows);
        return {stage,revision};
      });
    },
    confirmWebTaskDelivery(requestId,{source,runId,resultId,aiReplyObserved,messageId,contentSha256,assertCurrent,readOnlyRecovery=false}={}){
      requireRequestId(requestId);requireSource(source);
      const hasId=messageId!==undefined,hasSha=contentSha256!==undefined;
      if(typeof runId!=='string'||!runId||runId.length>128||
        typeof resultId!=='string'||!resultId||resultId.length>128||
        typeof aiReplyObserved!=='boolean'||hasId!==hasSha||
        hasId&&(typeof messageId!=='string'||!/^[A-Za-z0-9._:-]{8,128}$/u.test(messageId)||
          typeof contentSha256!=='string'||!/^[a-f0-9]{64}$/u.test(contentSha256)))
        throw fail('E_CHAT_DELIVERY_PROOF','原消息回执缺少匹配的身份或哈希');
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId],observation=row?.webObservation;
        const ticket=revocationRevision;
        if(row?.site?.adapter!=='chatgpt'||row.status!=='consumed'||
          !isLegacySubmitted(row,idbEnabled)||(row.scope?.returnMode!==undefined&&row.scope.returnMode!=='send')||row.webDelivery!=='dispatching'||
          !sameSource(row.source,source)||observation?.execution!=='completed'||
          observation.persistence!=='verified'||observation.release!=='released'||
          observation.runId!==runId||observation.resultId!==resultId||
          observation.delivery==='confirmed'||row.webDeliveryStages&&observation.delivery==='unknown'&&!readOnlyRecovery)
          throw fail('E_BRIDGE_REPLAY','原交付意图、Run/Result 或来源身份无法确认');
        const strictProof=requiresProof(row.scope);
        if(strictProof)proofPolicy.assertOriginalAReceipt(row,requestId,{runId,resultId,messageId,contentSha256});
        await checkAuto(row,{requestId,source});
        if(strictProof){
          if(ticket!==revocationRevision)throw fail('E_BRIDGE_REVOKED','确认期间原请求已撤销');
          assertCurrent?.();
        }
        // Single original Ledger write: delivered never exists without its
        // matching receipt. Unknown persistence cannot authorize re-sending.
        row.webDelivery='delivered';
        if(row.webDeliveryStages)row.webDeliveryStages.confirmedAt=clock();
        row.webObservation={...observation,delivery:'confirmed',aiReplyObserved,
          ...(hasId?{messageId,contentSha256}:{})};
        await save(rows);
        return {requestId,delivery:'delivered'};
      });
    },
    // Draft receipt is independent of the send receipt and cannot be promoted
    // by a later identical manual message. Only the original dispatch may ACK.
    confirmWebTaskDraft(requestId,{source,runId,resultId,draftSha256,assertCurrent}={}){
      requireRequestId(requestId);requireSource(source);
      if(typeof draftSha256!=='string'||!/^[a-f0-9]{64}$/u.test(draftSha256)||typeof assertCurrent!=='function')
        throw fail('E_CHAT_DELIVERY_PROOF','原草稿缺少精确读回证明');
      return sequence(async()=>{
        const ticket=revocationRevision,rows=await load(),row=rows[requestId],obs=row?.webObservation,intent=row?.webDispatchIntent;
        if(row?.site?.adapter!=='chatgpt'||row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||
          row.scope?.returnMode!=='draft'||row.status!=='consumed'||
          !isLegacySubmitted(row,idbEnabled)||row.webDelivery!=='dispatching'||!sameSource(row.source,source)||
          obs?.execution!=='completed'||obs.persistence!=='verified'||obs.release!=='released'||
          obs.runId!==runId||obs.resultId!==resultId||intent?.runId!==runId||intent.resultId!==resultId||
          intent.contentSha256!==draftSha256||!row.originalAAnchorMessageId||!requiresProof(row.scope))
          throw fail('E_CHAT_DELIVERY_PROOF','草稿与冻结交付、来源或 Run/Result 不匹配');
        proofPolicy.assertOriginalADispatchIntent(row,requestId,'dispatching',intent);
        await checkAuto(row,{requestId,source});
        if(ticket!==revocationRevision)throw fail('E_BRIDGE_REVOKED','草稿确认期间原请求已撤销');
        assertCurrent();
        if(row.webDeliveryStages&&(obs.delivery==='unknown'||row.webDeliveryStages.readbackSha256!==draftSha256))
          throw fail('E_CHAT_DELIVERY_PROOF','缺少原草稿的持久读回证明');
        row.webDelivery='drafted';
        row.webObservation={...obs,delivery:'drafted',draftSha256};
        await save(rows);
        return {requestId,delivery:'drafted'};
      });
    },
    armWebTask(requestId,source){
      requireRequestId(requestId);requireSource(source);source=structuredClone(source);
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(row?.site?.adapter!=='chatgpt'||!sameSource(row.source,source)||
          isOneShot(row)||!['prepared','approved'].includes(row.status)||row.webReady!==false)
          throw fail('E_BRIDGE_REPLAY','网页接收尚未就绪、来源不符或已处理');
        row.webReady=true;await save(rows);
        return {requestId,ready:true};
      });
    },
    markWebTaskDelivery(requestId,state,intent){
      requireRequestId(requestId);
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(!row?.site||row.status!=='consumed'||!isLegacySubmitted(row,idbEnabled)||(row.scope?.returnMode!==undefined&&!['draft','send'].includes(row.scope.returnMode))||
          !(state==='dispatching'&&!row.webDelivery||state==='delivered'&&row.webDelivery==='dispatching'))
          throw fail('E_BRIDGE_REPLAY','交付已经开始或身份未知，禁止重复发送');
        if(row.site.adapter==='chatgpt'&&requiresProof(row.scope)){
          proofPolicy.assertOriginalADispatchIntent(row,requestId,state,intent);
          row.webDispatchIntent=structuredClone(intent);
          if(row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL&&row.scope.installation?.version==='0.2.2'&&
            ['draft','send'].includes(row.scope.returnMode))row.webDeliveryStages={};
        }
        await checkAuto(row,{requestId});row.webDelivery=state;await save(rows);
        return {requestId,delivery:state,...(row.webDeliveryStages?{staged:true}:{})};
      });
    },
    claimWebTask({documentId,verify}={}){
      if(typeof documentId!=='string'||!documentId||documentId.length>128||typeof verify!=='function')
        throw fail('E_BRIDGE_SOURCE','缺少真实执行宿主身份或核验');
      return sequence(async()=>{
        const rows=await load(),candidates=Object.entries(rows).filter(([,row])=>row.site&&row.status==='approved'&&
          (row.site.adapter!=='chatgpt'||row.webReady===true)&&
          clock()<row.approvalExpiresAt).sort((a,b)=>a[1].createdAt-b[1].createdAt);
        for(const [requestId,row] of candidates){
          const oneShot=isOneShot(row);
          if(oneShot&&!hasDraftOnceArm(requestId,row))continue;
          const policy=autoPolicyRevision;
          let final,permission;
          try{final=await verify(row);permission=await checkAuto(row,{requestId});}catch(error){
            if(row.workflow&&coordinator&&!error.webTaskInvalid&&
              ['E_MODULE_NOT_INSTALLED','E_TASK_INITIALIZATION','E_WORKFLOW_DEPENDENCY_MISSING'].includes(error.code)){
              await coordinator.blockStepDependency(row,requestId,error.code);
              throw error;
            }
            if(!error.webTaskInvalid&&!['E_WEB_TASK_SOURCE','E_WEB_TASK_PROFILE','E_WEB_TASK_REVOKED'].includes(error.code))throw error;
            // Confirmed invalid work cannot block later compatible requests.
            // Keep its candidate as the original durable replay tombstone.
            revokeRow(row);row.webInvalidReason=error.code;await save(rows);continue;
          }
          if(clock()>=row.approvalExpiresAt||clock()>=row.expiresAt||oneShot&&!hasDraftOnceArm(requestId,row))continue;
          const command=draftOnceReceipts.get(requestId)?.draftPolicyRevision!==undefined;
          const assertClaim=()=>{
            if(typeof final==='function')final();
            if(revokeAll||revokedTabs.has(row.source.tabId)||revokedRequests.some(item=>item.requestId===requestId&&sameSource(item.source,row.source))||
              ((!oneShot||command||permission?.requiresStandingParent)&&(policy!==autoPolicyRevision||autoDenied)))
              throw fail('E_WEB_TASK_REVOKED','领取期间来源或批准已撤销');
            if(clock()>=row.expiresAt||clock()>=row.approvalExpiresAt)throw fail('E_BRIDGE_TIMEOUT','领取时本次批准已到期');
          };
          row.status='consumed';row.consumedAt=clock();row.webHostDocumentId=documentId;
          const claim=coordinator&&transferableRoot(row)?
            {requestId,digest:await claimDigest(requestId,row)}:undefined;
          if(await writeRows(rows,{claim,assertClaim})===false)return null;
          await verify(row);await checkAuto(row,{requestId});
          return {requestId,...projectDraftOnceRow(requestId,row)};
        }
        if(coordinator)for(const [requestId,row] of Object.entries(rows)){
          if(!row.webClaim||row.status!=='consumed'||row.webHostDocumentId===documentId||
            !transferableRoot(row)||!row.autoGrantId||!row.webReady||
            row.claimAttempted||row.controllerAdmitted||row.controllerSubmitted||row.runId||
            clock()>=row.approvalExpiresAt||clock()>=row.expiresAt)continue;
          const next=await transferClaim(rows,requestId,documentId,verify);
          if(!next)continue;
          await verify(next);await checkAuto(next,{requestId});
          return {requestId,...projectDraftOnceRow(requestId,next)};
        }
        return null;
      });
    },
    approveConversation(source,{taskId,targetUrl,installation}={}){
      requireSource(source);
      return sequence(async()=>{
        const rows=await load(),now=clock();prune(rows,now);
        if(Object.values(rows).some(row=>row.kind==='conversation-grant'&&sameSource(row.source,source)&&
          row.status==='approved'&&now<row.expiresAt))
          throw fail('E_BRIDGE_REPLAY','当前聊天许可仍有效，禁止重复授权');
        const grantId=generateId();requireRequestId(grantId);
        if(rows[grantId])throw fail('E_BRIDGE_REPLAY','随机许可身份出现冲突');
        // Structural validation only. The trusted Host validates the installed
        // task schema for each candidate; a grant never fixes one args value.
        const scope=requestScope(grantId,taskId,{},targetUrl,installation);
        if(!scope.installation)throw fail('E_BRIDGE_CONTEXT','聊天许可必须固定安装身份和精确目标');
        rows[grantId]={kind:'conversation-grant',source:structuredClone(source),scope,
          createdAt:now,expiresAt:now+CONVERSATION_GRANT_TTL,status:'approved',
          remainingRuns:CONVERSATION_GRANT_RUNS,parameterPolicy:'installed-schema'};
        await save(rows);
        return {grantId,source:structuredClone(source),taskId:scope.taskId,targetUrl:scope.targetUrl,
          installation:structuredClone(scope.installation),expiresAt:rows[grantId].expiresAt,
          remainingRuns:CONVERSATION_GRANT_RUNS,parameterPolicy:'installed-schema'};
      });
    },
    authorizeConversation({source,requestId,grantId,taskId,args,targetUrl,installation,candidate}){
      requireSource(source);requireRequestId(requestId);
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId],now=clock();
        if(!sameSource(row?.source,source)||row.status!=='prepared'||!row.candidate||now>=row.expiresAt)
          throw fail('E_BRIDGE_APPROVAL','候选请求已失效或已批准，禁止重复授权');
        if(!sameCandidate(row,candidate)||!sameScope(row,requestId,taskId,args,targetUrl,installation))
          throw fail('E_BRIDGE_CONTEXT','候选或采用的安装范围不匹配');
        requireConversationCandidate(candidate,row.scope);
        const grant=requireConversationGrant(rows,grantId,source,row.scope,now);
        approveFromConversation(row,grant,grantId,now);
        await save(rows);
        return {requestId,mode:'auto',expiresAt:row.approvalExpiresAt,remainingRuns:grant.remainingRuns};
      });
    },
    preapproveNext(source,{taskId,args,targetUrl,installation,baseline}={}){
      requireSource(source);baseline=replyBaseline(baseline);
      return sequence(async()=>{
        const rows=await load(),now=clock();prune(rows,now);
        if(Object.values(rows).some(row=>sameSource(row.source,source)&&row.baseline&&
          row.status==='approved'&&now<row.approvalExpiresAt))
          throw fail('E_BRIDGE_REPLAY','当前预批准仍待绑定或消费，禁止重复授权');
        const requestId=generateId();requireRequestId(requestId);
        if(rows[requestId])throw fail('E_BRIDGE_REPLAY','随机请求身份出现冲突');
        const scope=requestScope(requestId,taskId,args,targetUrl,installation);
        if(!scope.installation)throw fail('E_BRIDGE_CONTEXT','预批准必须固定安装身份和精确目标');
        for(const row of Object.values(rows))if(row.kind!=='conversation-grant'&&sameSource(row.source,source)&&
          ['prepared','approved'].includes(row.status))revokeRow(row);
        rows[requestId]={source:structuredClone(source),scope,baseline,createdAt:now,
          expiresAt:now+300000,approvalExpiresAt:now+300000,approvedAt:now,status:'approved',mode:'auto'};
        prune(rows,now);await save(rows);
        return {requestId,source:structuredClone(source),...structuredClone(scope),
          baseline:structuredClone(baseline),expiresAt:now+300000};
      });
    },
    bindPreapproved({source,requestId,candidate,taskId,args,targetUrl,installation}){
      requireSource(source);requireRequestId(requestId);candidate=candidateSnapshot(candidate);
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId],now=clock();
        if(!sameSource(row?.source,source)||!row.baseline||row.status!=='approved'||
          row.mode!=='auto'||row.candidate||now>=row.approvalExpiresAt)
          throw fail('E_BRIDGE_REPLAY','预批准已失效、已绑定或结果未知，禁止重放');
        const baseline=replyBaseline(row.baseline),intent=validateChatGPTTaskIntent(candidate.text);
        if(candidate.turnKey===baseline.turnKey||candidate.answerKey===baseline.answerKey||
          !sameScope(row,requestId,taskId,args,targetUrl,installation)||
          intent.taskId!==row.scope.taskId||intent.targetUrl!==row.scope.targetUrl)
          throw fail('E_BRIDGE_CONTEXT','候选不是新轮次或与精确预批准范围不同');
        if(candidate.candidateId===requestId||pendingCandidateTombstones?.has(webTaskCandidateKey(DEFAULT_CONSUMER_ID,sourceOriginOf(source.url),candidate.candidateId))||Object.values(rows).some(other=>
          other.candidate?.candidateId===candidate.candidateId&&
          chatGPTConversationId(other.source?.url)===chatGPTConversationId(source.url)))
          throw fail('E_BRIDGE_REPLAY','同一对话候选已绑定，禁止重放');
        if(Math.max(Object.values(rows).filter(other=>other.candidate).length,pendingCandidateTombstones?.size??0)>=MAX_CANDIDATE_RECORDS)
          throw fail('E_BRIDGE_LIMIT','候选防重放记录已满');
        row.candidate=candidate;await save(rows);
        return {requestId,source:structuredClone(source),...structuredClone(row.scope),
          baseline:structuredClone(baseline),candidate:structuredClone(candidate),expiresAt:row.approvalExpiresAt};
      });
    },
    prepare(source,{taskId=FIXED_PAGE_TASK_ID,args={},targetUrl,installation,candidate,conversationGrantId}={}){
      requireSource(source);
      return sequence(async()=>{
        const rows=await load(),now=clock();
        prune(rows,now);
        candidate=candidate?candidateSnapshot(candidate):undefined;
        if(candidate&&(pendingCandidateTombstones?.has(webTaskCandidateKey(DEFAULT_CONSUMER_ID,sourceOriginOf(source.url),candidate.candidateId))||
          Object.values(rows).some(row=>row.candidate?.candidateId===candidate.candidateId&&
          chatGPTConversationId(row.source?.url)===chatGPTConversationId(source.url))))
          throw fail('E_BRIDGE_REPLAY','该对话候选已采用，结果未知或已消费时禁止生成新请求');
        // Candidate tombstones have their own quota; ordinary requests keep bounded eviction.
        if(candidate&&Math.max(Object.values(rows).filter(row=>row.candidate).length,pendingCandidateTombstones?.size??0)>=MAX_CANDIDATE_RECORDS)
          throw fail('E_BRIDGE_LIMIT','候选防重放记录已满，不能采用新候选；普通请求仍可建立');
        const requestId=generateId();
        requireRequestId(requestId);
        if(rows[requestId]||requestId===candidate?.candidateId)throw fail('E_BRIDGE_REPLAY','随机请求身份出现冲突');
        const scope=requestScope(requestId,taskId,args,targetUrl,installation);
        let grant;
        if(conversationGrantId!==undefined){
          grant=requireConversationGrant(rows,conversationGrantId,source,scope,now);
          candidate=requireConversationCandidate(candidate,scope);
        }
        for(const row of Object.values(rows))
          if(row.kind!=='conversation-grant'&&sameSource(row.source,source)&&
            ['prepared','approved'].includes(row.status))revokeRow(row);
        rows[requestId]={source:structuredClone(source),scope,...(candidate?{candidate}:{}),createdAt:now,
          expiresAt:now+600000,status:'prepared'};
        if(grant)approveFromConversation(rows[requestId],grant,conversationGrantId,now);
        prune(rows,now);
        await save(rows);
        return {requestId,expiresAt:rows[requestId].expiresAt,source:structuredClone(source),
          ...structuredClone(scope),...(candidate?{candidate:structuredClone(candidate)}:{}),
          ...(grant?{mode:'auto',conversationGrantId,remainingRuns:grant.remainingRuns}:{})};
      });
    },
    authorize({source,requestId,mode,candidate,taskId,args,targetUrl,installation}){
      requireSource(source);requireRequestId(requestId);
      if(!['manual','auto'].includes(mode))throw fail('E_BRIDGE_MODE','触发模式不合法');
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId],now=clock();
        if(!sameSource(row?.source,source)||row.status!=='prepared'||now>=row.expiresAt)
          throw fail('E_BRIDGE_APPROVAL','请求已失效或已批准，不会重新授权');
        if(!sameCandidate(row,candidate)||row.candidate&&!sameScope(row,requestId,taskId,args,targetUrl,installation))
          throw fail('E_BRIDGE_CONTEXT','候选或采用的安装范围不匹配');
        row.status='approved';row.mode=mode;row.approvedAt=now;
        row.approvalExpiresAt=Math.min(row.expiresAt,now+(mode==='auto'?300000:120000));
        await save(rows);
        return {mode,requestId,expiresAt:row.approvalExpiresAt};
      });
    },
    reserve({source,requestId,mode,turnKey,answerKey,taskId=FIXED_PAGE_TASK_ID,args={},targetUrl,installation,candidate}){
      requireSource(source);requireRequestId(requestId);
      if(!['manual','auto'].includes(mode)||typeof turnKey!=='string'||!turnKey||
        typeof answerKey!=='string'||!answerKey||answerKey.length>2048||turnKey.length>128)
        throw fail('E_BRIDGE_CONTEXT','回答版本或触发范围不合法');
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId],now=clock();
        if(!sameSource(row?.source,source)||row.status!=='approved'||row.mode!==mode||
          isOneShot(row)||
          now>=row.approvalExpiresAt)
          throw fail('E_BRIDGE_REPLAY','没有当前轮次的一次性批准，或批准已消费／失效');
        if(row.baseline&&!row.candidate||!sameCandidate(row,candidate)||row.candidate&&(row.candidate.turnKey!==turnKey||row.candidate.answerKey!==answerKey)||!sameScope(row,requestId,taskId,args,targetUrl,installation))
          throw fail('E_BRIDGE_CONTEXT','模型请求与用户建立的任务、参数、目标或安装快照不一致');
        await checkAuto(row,{requestId,source});
        if(row.conversationGrantId!==undefined)
          requireConversationGrant(rows,row.conversationGrantId,source,row.scope,now,false);
        row.status='consumed';row.consumedAt=now;row.turnKey=turnKey;row.answerKey=answerKey;
        await save(rows);
        await checkAuto(row,{requestId,source});
        return {requestId,consumed:true,mode};
      });
    },
    assertConsumed({source,requestId,mode,turnKey,answerKey,taskId=FIXED_PAGE_TASK_ID,args={},targetUrl,installation,candidate}){
      requireSource(source);requireRequestId(requestId);
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(!sameSource(row?.source,source)||row.status!=='consumed'||row.mode!==mode||
          row.turnKey!==turnKey||row.answerKey!==answerKey||!sameCandidate(row,candidate)||
          !sameScope(row,requestId,taskId,args,targetUrl,installation))
          throw fail('E_BRIDGE_REVOKED','本次已消费请求的来源批准已撤销或不匹配');
        await checkAuto(row,{requestId,source});
        if(row.conversationGrantId!==undefined)
          requireConversationGrant(rows,row.conversationGrantId,source,row.scope,clock(),false);
        return {allowed:true};
      });
    },
    revokeRequest({source,requestId}){
      requireSource(source);requireRequestId(requestId);
      revokedRequests.push({requestId,source:structuredClone(source)});revocationRevision++;
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(!sameSource(row?.source,source)||
          !['prepared','approved','consumed','revoked'].includes(row.status))
          throw fail('E_BRIDGE_REQUEST','没有与原对话精确匹配的请求身份');
        if(row.status!=='revoked'){
          row.status='revoked';
          await save(rows);
        }
        return {requestId,revoked:true};
      });
    },
    revokeSource(tabId){
      if(!Number.isSafeInteger(tabId))return Promise.resolve();
      closedTabs.delete(tabId);revokedTabs.add(tabId);revokeTabReceipts(tabId);
      return sequence(async()=>{
        const rows=await load();
        let changed=false;
        for(const row of Object.values(rows))if(row.source?.tabId===tabId&&
          ['prepared','approved','consumed'].includes(row.status)){row.status='revoked';changed=true;}
        if(changed)await save(rows);
      });
    },
    closeSource(tabId){
      if(!Number.isSafeInteger(tabId))return Promise.resolve();
      if(!revokedTabs.has(tabId))closedTabs.add(tabId);
      revokedTabs.add(tabId);revokeTabReceipts(tabId);
      return sequence(async()=>{await load();});
    },
    revokeApprovals(){
      revokeAll=true;revocationRevision++;
      return sequence(async()=>{
        const rows=await load();
        let changed=false;
        for(const row of Object.values(rows))if(['prepared','approved','consumed'].includes(row.status)){
          row.status='revoked';changed=true;
        }
        if(changed)await save(rows);
      });
    }
  });
}

export function installChatGPTBridgeTriggerGate({api=chrome,clock,verifyWebTask,originalAProofPolicy,coordinator,idbStorage=null,getIdbStorage=null}={}){
  const ledger=createChatGPTBridgeTriggerLedger({storage:api.storage.local,
    revocationStorage:api.storage.session,idbStorage,getIdbStorage,clock,originalAProofPolicy,coordinator});
  const pageSource=async sender=>{
    if(sender?.id!==api.runtime.id||sender?.frameId!==0||
      !Number.isSafeInteger(sender?.tab?.id)||sender.tab.incognito||
      typeof sender.documentId!=='string'||typeof sender.url!=='string')
      throw fail('E_BRIDGE_SENDER','触发请求并非来自受信的主文档脚本');
    if(!officialURL(sender.url))throw fail('E_BRIDGE_SOURCE','不是合法的官方来源');
    // MessageSender retains its injection URL across same-document history.
    // Freeze the browser-observed current URL, never the initial sender path.
    return currentSource({tabId:sender.tab.id,documentId:sender.documentId});
  };
  const currentSource=async({tabId,documentId})=>{
    const [frame,tab]=await Promise.all([
      api.webNavigation.getFrame({tabId,frameId:0}),api.tabs.get(tabId)]);
    if(frame?.documentId!==documentId||frame.documentLifecycle!=='active'||frame.errorOccurred)
      throw fail('E_BRIDGE_SOURCE','原对话主文档身份或生命周期已变更');
    if(tab?.id!==tabId||tab.url!==frame.url||tab.incognito||tab.pendingUrl)
      throw fail('E_BRIDGE_SOURCE','原对话标签地址或窗口身份已变更');
    const source={tabId,documentId,url:frame.url};
    if(!validChatGPTBridgeSource(source)||!officialURL(source.url)||
      !/^(?:\/g\/g-p-[A-Za-z0-9-]+)?\/c\/[A-Za-z0-9-]+\/?$/.test(new URL(source.url).pathname))
      throw fail('E_BRIDGE_SOURCE','不是合法的官方对话');
    return source;
  };
  const assertSource=async source=>{
    if(!validChatGPTBridgeSource(source))throw fail('E_BRIDGE_SOURCE','原会话来源不合法');
    if(!sameSource(await currentSource(source),source))
      throw fail('E_BRIDGE_SOURCE','浏览器文档地址与请求来源不一致');
  };
  const sidepanelSender=sender=>{
    const route=toolDocumentIdentity(api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH),sender?.url);
    return sender?.id===api.runtime.id&&!sender.tab&&
      (sender.frameId===undefined||sender.frameId===0)&&
      (!sender.documentLifecycle||sender.documentLifecycle==='active')&&
      !!route?.hostInstanceId&&!route.hasLocator;
  };
  const actualSidepanel=async sender=>{
    if(!sidepanelSender(sender)||!api.runtime.getContexts)
      throw fail('E_BRIDGE_SENDER','自动授权仅允许真实可信 Side Panel');
    let resolved;
    try{resolved=Object.freeze({...await resolveToolSender(api,sender)});}
    catch{throw fail('E_BRIDGE_SENDER','无法唯一核对真实 Side Panel 文档');}
    const contexts=await api.runtime.getContexts({contextTypes:['SIDE_PANEL'],documentIds:[resolved.documentId]});
    if(contexts.length!==1||contexts[0].contextType!=='SIDE_PANEL'||
      contexts[0].documentId!==resolved.documentId||contexts[0].documentUrl!==resolved.url||
      contexts[0].frameId!==0||contexts[0].incognito)
      throw fail('E_BRIDGE_SENDER','不是当前唯一真实 Side Panel 文档');
    return resolved;
  };
  // Reuse the original submission guard. The immutable durable candidate is
  // read again after all guard writes, so a changed reply cannot spend a grant.
  const withControllerAdmission=(request,sender,submit)=>{
    const permissions=permissionEpoch;
    let panel;
    return ledger.withControllerAdmission(request,submit,async row=>{
      if(row.site){
        if(typeof verifyWebTask!=='function')throw fail('E_BRIDGE_SOURCE','通用网页提交验证未接通');
        return verifyWebTask(row,sender);
      }
      const tabId=row.source.tabId;
      if(!sourceEpochs.has(tabId))sourceEpochs.set(tabId,0);
      const epoch=sourceEpochs.get(tabId);
      panel=await actualSidepanel(panel||sender);
      await assertSource(row.source);
      await assertWebFlowReplyCandidate(api,row.source,row.candidate);
      return ()=>{
        if(permissions!==permissionEpoch||epoch!==sourceEpochs.get(tabId))
          throw fail('E_BRIDGE_REVOKED','最终回答核验期间来源或权限已改变');
      };
    });
  };
  let permissionEpoch=0;
  const sourceEpochs=new Map();
  const revokeTab=(tabId,closed=false)=>{
    if(sourceEpochs.has(tabId))sourceEpochs.set(tabId,sourceEpochs.get(tabId)+1);
    void (closed?ledger.closeSource(tabId):ledger.revokeSource(tabId)).catch(()=>{});
  };
  const listener=(message,sender,reply)=>{
    if(message?.protocol!==CHATGPT_BRIDGE_PROTOCOL||
      !['prepare','authorize','revoke-request','reserve','check-consumed','preapprove-next','bind-preapproved',
        'auto-settings','auto-enable','auto-grant','auto-revoke','auto-admit','v2-approve-pending',
        'approve-conversation','authorize-conversation'].includes(message.kind))return false;
    const receivedAutoEpoch=ledger.captureAutoDenialEpoch();
    const process=async()=>{
      if(['auto-settings','auto-enable','auto-grant','auto-revoke','auto-admit','v2-approve-pending'].includes(message.kind)){
        const panel=await actualSidepanel(sender);
        if(message.kind==='auto-settings')return ledger.readAutoSettings();
        if(message.kind==='auto-enable')return ledger.setAutoEnabled(message.enabled,{expectedDenialRevision:receivedAutoEpoch});
        if(message.kind==='auto-grant'){
          if(message.pendingRequest){
            await assertSource(message.pendingRequest.source);
            await assertWebFlowReplyCandidate(api,message.pendingRequest.source,message.pendingRequest.candidate);
          }
          return ledger.approveAuto(message.scope,{expectedDenialRevision:receivedAutoEpoch,pendingRequest:message.pendingRequest});
        }
        if(message.kind==='auto-revoke')return ledger.revokeAuto(message.taskId);
        if(message.kind==='v2-approve-pending'){
          const pending=message.pendingRequest;
          if(!pending||!validWebTaskSource(pending.source))
            throw fail('E_WEBFLOW_V2_DENIED','缺少本轮 V2 原对话的独立审批身份');
          const permissions=permissionEpoch,source=pending.source;
          await assertSource(source);
          await assertWebFlowReplyCandidate(api,source,pending.candidate);
          if(JSON.parse(pending.candidate.text).protocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL)
            throw fail('E_WEBFLOW_V2_DENIED','本次并非四字段 V2 待审批候选');
          await actualSidepanel(panel);
          if(permissions!==permissionEpoch)throw fail('E_BRIDGE_REVOKED','网站权限已改变');
          const approved=await ledger.approveV2Pending({...pending,scope:message.scope});
          await assertSource(source);await actualSidepanel(panel);
          if(permissions!==permissionEpoch)
            throw fail('E_BRIDGE_REVOKED','V2 审批期间网站权限已改变，拒绝下发执行');
          return approved;
        }
        const permissions=permissionEpoch,tabId=message.source?.tabId;
        if(!sourceEpochs.has(tabId))sourceEpochs.set(tabId,0);
        const epoch=sourceEpochs.get(tabId);
        await assertSource(message.source);
        const data=await ledger.admitAuto(message);
        await assertSource(message.source);
        await actualSidepanel(panel);
        if(epoch!==sourceEpochs.get(tabId)||permissions!==permissionEpoch)
          throw fail('E_BRIDGE_REVOKED','自动准入期间来源或权限已改变');
        return data;
      }
      if(['reserve','check-consumed','preapprove-next','bind-preapproved','approve-conversation',
        'authorize-conversation'].includes(message.kind)||message.candidate||
        message.conversationGrantId!==undefined||message.kind==='revoke-request'&&sidepanelSender(sender)){
        if(!sidepanelSender(sender))throw fail('E_BRIDGE_SENDER','必须由现有可信侧边栏确认运行');
        const tabId=message.source?.tabId;
        if(!sourceEpochs.has(tabId))sourceEpochs.set(tabId,0);
        const epoch=sourceEpochs.get(tabId),permissions=permissionEpoch;
        await assertSource(message.source);
        if(epoch!==sourceEpochs.get(tabId)||permissions!==permissionEpoch)
          throw fail('E_BRIDGE_REVOKED','核验期间来源批准已失效');
        const data=await (message.kind==='approve-conversation'?ledger.approveConversation(message.source,message):
          message.kind==='authorize-conversation'?ledger.authorizeConversation(message):
          message.kind==='preapprove-next'?ledger.preapproveNext(message.source,message):
          message.kind==='bind-preapproved'?ledger.bindPreapproved(message):
          message.kind==='revoke-request'?ledger.revokeRequest(message):message.kind==='prepare'?ledger.prepare(message.source,message):
          message.kind==='authorize'?ledger.authorize(message):
          message.kind==='reserve'?ledger.reserve(message):ledger.assertConsumed(message));
        if(epoch!==sourceEpochs.get(tabId)||permissions!==permissionEpoch)
          throw fail('E_BRIDGE_REVOKED','核验期间来源批准已失效');
        return data;
      }
      const source=await pageSource(sender);
      if(message.kind==='revoke-request')return ledger.revokeRequest({source,requestId:message.requestId});
      if(message.kind==='prepare')return ledger.prepare(source,{
        taskId:message.taskId??FIXED_PAGE_TASK_ID,args:message.args??{},
        targetUrl:message.targetUrl,installation:message.installation
      });
      return ledger.authorize({source,requestId:message.requestId,mode:message.mode});
    };
    Promise.resolve().then(process).then(data=>reply({ok:true,data}),
      error=>reply({ok:false,error:{code:error.code||'E_BRIDGE_GATE',message:error.message||'触发验证失败'}}));
    return true;
  };
  api.runtime.onMessage.addListener(listener);
  api.webNavigation.onCommitted.addListener(event=>{
    if(event.frameId===0)revokeTab(event.tabId);
  });
  api.webNavigation.onHistoryStateUpdated?.addListener(event=>{
    if(event.frameId===0)revokeTab(event.tabId);
  });
  api.tabs.onRemoved.addListener(tabId=>revokeTab(tabId,true));
  api.permissions.onRemoved.addListener(()=>{permissionEpoch++;void ledger.revokeApprovals().catch(()=>{});
    void ledger.setAutoEnabled(false).catch(()=>{});});
  return Object.freeze({...ledger,withControllerAdmission});
}
