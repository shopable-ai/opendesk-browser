import {chatGPTConversationId,assertWebFlowReplyCandidate} from './workspace-chatgpt.js';
import {resolveToolSender} from '../environment.js';
import {toolDocumentIdentity,SIDEPANEL_DOCUMENT_PATH} from '../tool-document-url.js';
import {validateChatGPTTaskRequest,CHATGPT_TASK_REQUEST_PROTOCOL,
  FIXED_PAGE_TASK_ID,validateChatGPTTaskIntent,validateWebFlowTaskIntent,
  validateWebFlowTaskIntentV2,WEBFLOW_TASK_INTENT_V2_PROTOCOL} from './chatgpt-task-request.js';
import {webFlowV2ReviewedEntry,webFlowV2ReviewedArgs} from './webflow-v2-entry.js';
import {WEBFLOW_AUTO_GRANTS_KEY,validateAutoSettings,normalizeAutoScope,normalizeAutoParameterPolicy,assertAutoGrant}
  from '../../projects/webflow/src/auto-grants.js';
import {decodeValue} from '../platform/page-port/codec.js';
import {validWebTaskSource,CHATGPT_TASK_PROFILE} from '../page-events/web-task-contract.js';
import {createSiteProfileRegistry} from '../page-events/site-profiles.js';
import {OPTIONAL_TASK_RELEASES} from '../platform/tasks/builtin-releases.js';
import {FoundationError,digestUtf8} from '../platform/protocol.js';

// This is a one-use *trigger fence*, not a Task permission issuer or a second
// execution Authority. The installed Task, site grants and immutable revision
// are still authorized solely by the existing Foundation Controller admission.
export const CHATGPT_BRIDGE_PROTOCOL='opendesk.chatgpt.bridge.r12.v1';
export const CHATGPT_BRIDGE_LEDGER_KEY='opendesk.chatgpt.bridge.r12.trigger-ledger.v1';
const MAX_RECORDS=512;
const MAX_CANDIDATE_RECORDS=512;
const DIAGNOSTIC_READ_TTL=10000;
const V2_DRAFT_ONCE='draft-once';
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
  const desired=requestScope(requestId,taskId,args,targetUrl,installation);
  const scope=row.scope||{taskId:FIXED_PAGE_TASK_ID,args:{}};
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
export function createChatGPTBridgeTriggerLedger({storage,revocationStorage,originalAProofPolicy,clock=()=>Date.now(),
  generateId=()=>crypto.randomUUID()}={}){
  if(!storage?.get||!storage?.set)throw fail('E_BRIDGE_STORAGE','缺少受信持久存储');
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
  const revokeRow=row=>{
    if(row.site)diagnosticDenialRevision++;
    row.status='revoked';
  };
  const independentSubmitted=row=>row?.site?.adapter==='chatgpt'&&
    row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL&&row.scope?.returnMode==='none'&&
    ['0.2.2','0.2.3'].includes(row.scope.installation?.version)&&row.controllerSubmitted===true&&
    typeof row.webHostDocumentId==='string'&&!!row.webHostDocumentId;
  const closedNoReturnHistory=row=>independentSubmitted(row)&&row.status==='revoked'&&
    row.webSourceClosed===true&&row.webDelivery==='not-required';
  const sequence=task=>{
    const next=pending.then(task);
    pending=next.catch(()=>{});
    return next;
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
    const value=(await storage.get(CHATGPT_BRIDGE_LEDGER_KEY))?.[CHATGPT_BRIDGE_LEDGER_KEY];
    const rows=plain(value)?structuredClone(value):{};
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
      await storage.set({[CHATGPT_BRIDGE_LEDGER_KEY]:rows});
      if(revision===revocationRevision){
        if(revocationStorage)await revocationStorage.set({[CHATGPT_BRIDGE_LEDGER_KEY]:null});
        if(revision===revocationRevision){revokeAll=false;revokedTabs.clear();closedTabs.clear();revokedRequests.length=0;}
      }
    }
    return rows;
  };
  const save=rows=>storage.set({[CHATGPT_BRIDGE_LEDGER_KEY]:rows});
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
  const checkAuto=async (row,{closedHistory=false,readSettings=loadAuto,allowExpiredApproval=false}={})=>{
    if(!row.autoGrantId)return;
    const ticket=autoDenialRevision;
    if(row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL){
      const grant=row.v2Authorization;
      const settings=grant?.kind===V2_DRAFT_ONCE?await readDraftOncePolicy():await readSettings();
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
          assertAutoGrant(settings,row.scope,{grantId:row.autoGrantId,epoch:row.autoEpoch,
            sourceUrl:row.source?.url,intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL});
        }catch{throw fail('E_WEBFLOW_V2_DENIED','V2 持续批准已撤销或超出审阅范围');}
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
  const diagnosticDenialPending=()=>Boolean(revokeAll||revokedTabs.size||revokedRequests.length||autoDenied);
  const hasDiagnosticRecovery=async()=>{
    const bridge=await readDiagnosticStorage(revocationStorage,CHATGPT_BRIDGE_LEDGER_KEY);
    const auto=await readDiagnosticStorage(revocationStorage,WEBFLOW_AUTO_GRANTS_KEY);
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
  const denyDraftOnce=()=>fail('E_WEBFLOW_V2_DENIED','V2 本次拟稿候选、安装或授权已失效');
  const readDraftOncePolicy=async()=>{
    if(await hasDiagnosticRecovery())throw denyDraftOnce();
    const settings=await readDiagnosticAutoSettings();
    // A cleared recovery marker cannot turn a persisted pause (including an
    // old disabled policy of unknown provenance) into the initial policy.
    const initial=settings.epoch===0&&Object.keys(settings.grants).length===0;
    if(await hasDiagnosticRecovery()||(!settings.enabled&&!initial)||
      settings.grants['chatgpt.conversation.create']?.state==='revoked')throw denyDraftOnce();
    return settings;
  };
  // Positive receipts are local to this Worker. Durable rows survive restart
  // for reconciliation, without recreating a review, approval, dispatch or arm ACK.
  const draftOnceReceipts=new Map();
  const currentDraftOnceRevision=({expectedPolicyRevision,requestRevision})=>
    expectedPolicyRevision===autoPolicyRevision&&requestRevision===revocationRevision&&!diagnosticDenialPending();
  const activeDraftOnceCard=(requestId,row)=>{
    const receipt=draftOnceReceipts.get(requestId);
    return receipt?.phase==='reviewable'&&currentDraftOnceRevision(receipt)&&
      clock()<row.expiresAt&&stableJSON(row)===receipt.snapshot;
  };
  const projectDraftOnceRow=(requestId,row)=>{
    const projected=structuredClone(row);
    if(Object.hasOwn(projected,'cardRevision')&&!activeDraftOnceCard(requestId,row))delete projected.cardRevision;
    return projected;
  };
  const assertDraftOnceReview=(revision,row,assertCurrent)=>{
    if(assertCurrent()!==undefined||!currentDraftOnceRevision(revision))throw denyDraftOnce();
    const now=clock();
    if(!Number.isSafeInteger(row.expiresAt)||now>=row.expiresAt)throw denyDraftOnce();
    return now;
  };
  const draftOnceScope=(candidate,scope)=>{
    const intent=validateWebFlowTaskIntentV2(candidate.text),review=normalizeAutoScope(scope);
    const {taskId,installation}=review;
    const pins=OPTIONAL_TASK_RELEASES.filter(pin=>pin.taskId===taskId&&pin.version==='0.2.3');
    const [pin]=pins;
    if(taskId!=='chatgpt.conversation.create'||intent.taskId!==taskId||review.returnMode!=='none'||
      intent.returnMode!=='none'||review.args.send!==false||review.targetUrl!==webFlowV2ReviewedEntry(taskId)||
      stableJSON(review.args)!==stableJSON(webFlowV2ReviewedArgs(intent))||pins.length!==1||
      installation.version!==pin.version||installation.manifestHash!==pin.manifestHash||
      installation.contentHash!==pin.sourceHash||installation.scriptId!==`task:${pin.taskId}:${pin.version}`)throw denyDraftOnce();
    return review;
  };
  const readPendingDraftOnce=async(source,requestId,candidate,review)=>{
    const rows=await readDiagnosticStorage(storage,CHATGPT_BRIDGE_LEDGER_KEY),row=plain(rows)&&rows[requestId];
    if(!row||row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||row.site?.adapter!=='chatgpt'||
      row.status!=='prepared'||row.pendingAuto!==true||row.webReady!==false||row.v2Authorization||
      row.autoGrantId||row.controllerSubmitted||row.webHostDocumentId||
      !sameSource(row.source,source)||!sameCandidate(row,candidate)||stableJSON(row.scope)!==stableJSON(review)||
      Object.values(rows).filter(item=>item?.candidate?.candidateId===candidate.candidateId).length!==1)
      throw denyDraftOnce();
    return {rows,row};
  };
  const assertDraftOnceFence=(receipt,row,assertCurrent)=>{
    if(assertCurrent()!==undefined||!currentDraftOnceRevision(receipt))throw denyDraftOnce();
    assertV2AdmissionDeadline(row);
  };
  const readDraftOnceReceipt=async(requestId,source,phase)=>{
    const receipt=draftOnceReceipts.get(requestId);
    const rows=await readDiagnosticStorage(storage,CHATGPT_BRIDGE_LEDGER_KEY),row=plain(rows)&&rows[requestId];
    if(receipt?.phase!==phase||!sameSource(row?.source,source)||stableJSON(row)!==receipt.snapshot)
      throw fail('E_BRIDGE_REPLAY','本次拟稿缺少原始回执、已处理或状态不明');
    return {rows,row,receipt};
  };
  const confirmDraftOnceRow=async(requestId,snapshot)=>{
    const confirmed=await readDiagnosticStorage(storage,CHATGPT_BRIDGE_LEDGER_KEY);
    if(!plain(confirmed)||stableJSON(confirmed[requestId])!==snapshot)
      throw fail('E_WEBFLOW_AUTO_UNKNOWN','本次拟稿原记录写入回执不明，禁止重试');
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
      await storage.set({[WEBFLOW_AUTO_GRANTS_KEY]:settings,
        ...(pendingRows?{[CHATGPT_BRIDGE_LEDGER_KEY]:pendingRows}:{})});autoPolicyRevision++;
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
  const admitPersistentAuto=({source,candidate,allowPending=false,originalAAnchorMessageId,diagnosticLink,...value},site)=>{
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
    const scope=normalizeAutoScope(value);
    if(v2&&(!site||site.adapter!=='chatgpt'||allowPending!==true||
      scope.targetUrl!==webFlowV2ReviewedEntry(intent.taskId)))
      throw fail('E_WEBFLOW_V2_DENIED','V2 只接受已有 ChatGPT 文档中固定可信目标的待审批候选');
    if(intent.taskId!==scope.taskId||intent.returnMode!==scope.returnMode||!v2&&intent.targetUrl!==scope.targetUrl||
      stableJSON(v2?webFlowV2ReviewedArgs(intent):intent.args)!==stableJSON(scope.args))
      throw fail('E_BRIDGE_CONTEXT','候选与批准范围不同');
    return sequence(async()=>{
      const ticket=autoDenialRevision,requestRevision=revocationRevision,
        policyRevision=autoPolicyRevision,denialRevision=diagnosticDenialRevision,settings=await loadAuto();
      let grant;
      if(v2)try{
        grant=assertAutoGrant(settings,scope,{sourceUrl:source.url,
          intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL});
      }catch(error){
        if(!allowPending||error.code!=='E_WEBFLOW_AUTO_DENIED')throw error;
      }
      else try{grant=assertAutoGrant(settings,scope,{sourceUrl:source.url});}catch(error){
        if((site&&site.adapter!=='chatgpt')||!allowPending||!settings.enabled||error.code!=='E_WEBFLOW_AUTO_DENIED')throw error;
      }
      // V2 may only reuse a trusted, reviewed V2 scope; missing scopes remain
      // pending and must never inherit a historical V1 standing grant.
      const rows=await load(),now=clock();prune(rows,now);
      const duplicates=Object.entries(rows).filter(([,row])=>row.candidate?.candidateId===candidate.candidateId);
      if(duplicates.length){
        const error=fail('E_BRIDGE_REPLAY','候选已准入或结果未知，禁止重放');
        const [originalRequestId,original]=duplicates[0];
        const candidateAlias=original.diagnosticLink?.candidateAlias;
        if(diagnosticLink&&duplicates.length===1&&original.site?.adapter==='chatgpt'&&
          sameSource(original.source,source)&&TOKEN.test(originalRequestId)&&
          typeof candidateAlias==='string'&&/^[a-f0-9]{32}$/u.test(candidateAlias)&&
          (original.status==='prepared'?original.pendingAuto===true:
            ['approved','consumed'].includes(original.status)&&original.autoGrantId)){
          try{
            if(!await hasDiagnosticRecovery()){
              const originalSettings=await readDiagnosticAutoSettings();
              await checkAuto(original,{allowExpiredApproval:true,readSettings:()=>originalSettings});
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
      if(Object.values(rows).filter(row=>row.candidate).length>=MAX_CANDIDATE_RECORDS)
        throw fail('E_BRIDGE_LIMIT','候选防重放记录已满');
      const requestId=generateId();requireRequestId(requestId);
      if(rows[requestId]||requestId===candidate.candidateId)throw fail('E_BRIDGE_REPLAY','请求身份冲突');
      const row=rows[requestId]={source:structuredClone(source),scope,candidate,createdAt:now,
        ...(originalAAnchorMessageId?{originalAAnchorMessageId}:{}),
        ...(diagnosticLink?{diagnosticLink}:{}),
        ...(v2?{intentProtocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL}:{}),
        ...(site?{site:structuredClone(site)}:{}),
        ...(site?.adapter==='chatgpt'?{webReady:false}:{}),
        expiresAt:now+600000,...(grant?{approvalExpiresAt:now+600000,approvedAt:now,status:'approved',mode:'auto',
        autoGrantId:grant.grantId,autoEpoch:settings.epoch}:{status:'prepared',pendingAuto:true})};
      await checkAuto(row);await save(rows);
      if(ticket!==autoDenialRevision)throw fail('E_WEBFLOW_AUTO_DENIED','准入期间批准已撤销');
      return {requestId,source:structuredClone(source),...structuredClone(scope),candidate:structuredClone(candidate),
        persistentAuto:true,pendingApproval:!grant,expiresAt:row.expiresAt};
    });
  };
  return Object.freeze({
    // The request ID selects the original ledger row. V2 passes a live fence
    // to Authority and frees the ledger queue while Authority awaits storage.
    async withControllerAdmission(request,submit,verify=async()=>{}){
      // Classify by the durable row before consulting Bridge-only session
      // recovery. A broken Bridge fence must not block known unrelated runs.
      const existing=(await storage.get(CHATGPT_BRIDGE_LEDGER_KEY))?.[CHATGPT_BRIDGE_LEDGER_KEY];
      if(existing!==undefined&&!plain(existing))throw fail('E_BRIDGE_STORAGE','无法核实提交请求归属');
      if(!existing||!Object.hasOwn(existing,request?.requestId))return submit();
      if(!plain(existing[request.requestId]))throw fail('E_BRIDGE_STORAGE','提交请求记录无法核实');
      if(existing[request.requestId].pendingAuto&&!existing[request.requestId].autoGrantId)
        throw fail('E_BRIDGE_APPROVAL','本次候选尚待精确批准，未执行');
      if(!existing[request.requestId].autoGrantId)return submit();
      const {submission}=await sequence(async()=>{
        const rows=await load(),row=rows[request?.requestId];
        if(!row?.autoGrantId)throw fail('E_BRIDGE_STORAGE','自动提交记录消失，禁止运行');
        await verify(row);
        if(row.status!=='consumed'||row.controllerSubmitted)
          throw fail('E_BRIDGE_REPLAY','本次自动请求已撤销、已提交或结果未知');
        const scope=row.scope,pin=request.source||request;
        const args=decodeValue(request.paramsWire);
        const canonical=requestScope(request.requestId,scope.taskId,args,scope.targetUrl,scope.installation);
        if(pin.kind!=='saved'||pin.scriptId!==scope.installation.scriptId||pin.revision!==scope.installation.revision||
          pin.contentHash!==scope.installation.contentHash||request.target?.mode!=='owned'||
          request.target.url!==scope.targetUrl||request.expectedTaskGeneration!==scope.installation.generation||
          request.expectedTaskInstallationId!==scope.installation.installationId||
          JSON.stringify(canonical)!==JSON.stringify(requestScope(request.requestId,scope.taskId,scope.args,scope.targetUrl,scope.installation)))
          throw fail('E_BRIDGE_CONTEXT','实际 Controller 提交与持续批准范围不同');
        await checkAuto(row);
        row.controllerSubmitted=true;await save(rows);
        const v2=row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL;
        const admissionFence={revoked:false};
        let assertFinalAdmission;
        try{
          assertV2AdmissionDeadline(row);
          const policyRevision=autoPolicyRevision;
          await checkAuto(row);
          const finalAutoEpoch=autoDenialRevision;
          const finalCheck=await verify(row);
          assertFinalAdmission=(phase)=>{
            if(autoDenied||finalAutoEpoch!==autoDenialRevision||(v2&&policyRevision!==autoPolicyRevision))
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
            }else if(autoDenied){
              // Let the already queued revocation persist before taking an
              // optional diagnostic write. Readers still enforce that revocation.
              void sequence(async()=>{
                if(autoDenied)return; // A failed or still-pending denial is not durable evidence.
                const latest=await readDiagnosticStorage(storage,CHATGPT_BRIDGE_LEDGER_KEY);
                const original=plain(latest)&&latest[request.requestId];
                if(original?.status!=='consumed'||original.controllerSubmitted!==true||original.diagnosticSubmission||
                  original.autoGrantId!==row.autoGrantId||original.autoEpoch!==row.autoEpoch||
                  original.webHostDocumentId!==row.webHostDocumentId||!sameSource(original.source,row.source))return;
                original.diagnosticSubmission=receipt;
                await save(latest);
              });
            }
          }
          throw error;
        }
        if(!v2)return {submission:await submit()};
        // Invoke in the same turn as the final check. Returning the promise as
        // a value lets revocation persist while Authority is still awaiting IDB.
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
    // Internal only. The Worker supplies the final synchronous fence for the
    // original round, source and verified installation after its async checks.
    markV2DraftOnceReviewable({source,requestId,candidate,scope,assertCurrent}={}){
      requireSource(source);requireRequestId(requestId);
      source=structuredClone(source);candidate=candidateSnapshot(candidate);
      const review=draftOnceScope(candidate,scope);
      if(typeof assertCurrent!=='function')throw denyDraftOnce();
      const revision={expectedPolicyRevision:autoPolicyRevision,requestRevision:revocationRevision};
      return sequence(async()=>{
        const settings=await readDraftOncePolicy();
        const {rows,row}=await readPendingDraftOnce(source,requestId,candidate,review);
        if(Object.hasOwn(row,'cardRevision')||draftOnceReceipts.has(requestId))throw denyDraftOnce();
        const cardRevision=crypto.randomUUID();
        assertDraftOnceReview(revision,row,assertCurrent);
        row.cardRevision=cardRevision;
        const snapshot=stableJSON(row);
        draftOnceReceipts.set(requestId,{phase:'review-write-attempted'});
        try{
          await save(rows);
          await confirmDraftOnceRow(requestId,snapshot);
          if(stableJSON(await readDraftOncePolicy())!==stableJSON(settings))throw denyDraftOnce();
        }catch{
          throw fail('E_WEBFLOW_AUTO_UNKNOWN','本次拟稿可审阅写入回执不明，禁止重试');
        }
        assertDraftOnceReview(revision,row,assertCurrent);
        draftOnceReceipts.set(requestId,{...revision,phase:'reviewable',snapshot});
        return {requestId,cardRevision};
      });
    },
    approveV2DraftOnce({source,requestId,candidate,scope,cardRevision,expectedPolicyRevision,assertCurrent}={}){
      requireSource(source);requireRequestId(requestId);
      source=structuredClone(source);candidate=candidateSnapshot(candidate);
      const review=draftOnceScope(candidate,scope);
      if(typeof cardRevision!=='string'||!UUID_V4.test(cardRevision)||
        !Number.isSafeInteger(expectedPolicyRevision)||typeof assertCurrent!=='function')throw denyDraftOnce();
      const revision={expectedPolicyRevision,requestRevision:revocationRevision};
      return sequence(async()=>{
        const settings=await readDraftOncePolicy();
        const {rows,row}=await readPendingDraftOnce(source,requestId,candidate,review);
        if(row.cardRevision!==cardRevision||!activeDraftOnceCard(requestId,row))throw denyDraftOnce();
        const grantId=generateId();requireRequestId(grantId);
        const now=assertDraftOnceReview(revision,row,assertCurrent);
        const expiresAt=Math.min(row.expiresAt,now+120000);
        Object.assign(row,{v2Authorization:{kind:V2_DRAFT_ONCE,grantId,epoch:settings.epoch,approvedAt:now},
          autoGrantId:grantId,autoEpoch:settings.epoch,status:'approved',pendingAuto:false,
          mode:'auto',approvedAt:now,approvalExpiresAt:expiresAt});
        const expected=stableJSON(row);
        draftOnceReceipts.set(requestId,{phase:'approval-write-attempted'});
        await save(rows);
        await confirmDraftOnceRow(requestId,expected);
        if(stableJSON(await readDraftOncePolicy())!==stableJSON(settings))
          throw fail('E_WEBFLOW_AUTO_UNKNOWN','本次拟稿许可回执不明，禁止重试');
        assertDraftOnceFence(revision,row,assertCurrent);
        draftOnceReceipts.set(requestId,{...revision,phase:'approved',snapshot:expected});
        return {requestId,approved:true,protocol:WEBFLOW_TASK_INTENT_V2_PROTOCOL,grantId,epoch:settings.epoch,expiresAt};
      });
    },
    async dispatchV2DraftOnceHandoff({source,requestId,grantId,expectedPolicyRevision,assertCurrent,dispatch}={}){
      requireSource(source);requireRequestId(requestId);requireRequestId(grantId);source=structuredClone(source);
      if(typeof assertCurrent!=='function'||typeof dispatch!=='function')throw denyDraftOnce();
      const {acknowledgement}=await sequence(async()=>{
        const {rows,row,receipt}=await readDraftOnceReceipt(requestId,source,'approved');
        if(row.autoGrantId!==grantId||expectedPolicyRevision!==receipt.expectedPolicyRevision)throw denyDraftOnce();
        const handoffKey=crypto.randomUUID(),keyHash=await digestUtf8(handoffKey);
        if((await readDraftOncePolicy()).epoch!==row.autoEpoch)throw denyDraftOnce();
        assertDraftOnceFence(receipt,row,assertCurrent);
        row.webDraftOnceHandoff={state:'reserved',keyHash,reservedAt:clock()};
        const snapshot=stableJSON(row);
        const message={requestId,handoffKey,expiresAt:row.approvalExpiresAt};
        // Once the write is attempted, even a lost write or read ACK cannot
        // cause another dispatch. Plaintext only leaves in the directed call.
        receipt.phase='reserving';
        await save(rows);
        await confirmDraftOnceRow(requestId,snapshot);
        if((await readDraftOncePolicy()).epoch!==row.autoEpoch)throw denyDraftOnce();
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
      if(!outcome.ok)throw fail('E_WEBFLOW_HANDOFF_UNKNOWN','本次拟稿交接回执不明，禁止重派');
      return {requestId,dispatched:true,ack:outcome.ack};
    },
    armV2DraftOnce({requestId,source,handoffKey,assertCurrent}={}){
      requireSource(source);requireRequestId(requestId);source=structuredClone(source);
      if(typeof handoffKey!=='string'||!UUID_V4.test(handoffKey)||typeof assertCurrent!=='function')throw denyDraftOnce();
      return sequence(async()=>{
        const {rows,row,receipt}=await readDraftOnceReceipt(requestId,source,'invoked');
        if(await digestUtf8(handoffKey)!==row.webDraftOnceHandoff.keyHash||
          (await readDraftOncePolicy()).epoch!==row.autoEpoch)throw denyDraftOnce();
        assertDraftOnceFence(receipt,row,assertCurrent);
        row.webReady=true;
        row.webDraftOnceHandoff={...row.webDraftOnceHandoff,state:'received',receivedAt:clock()};
        const snapshot=stableJSON(row);
        receipt.phase='consuming';
        await save(rows);
        await confirmDraftOnceRow(requestId,snapshot);
        if((await readDraftOncePolicy()).epoch!==row.autoEpoch)throw denyDraftOnce();
        assertDraftOnceFence(receipt,row,assertCurrent);
        Object.assign(receipt,{phase:'armed',snapshot});
        return {requestId,delivered:true,ready:true};
      });
    },
    // A trusted native click stores an exact, protocol-specific V2 scope.
    // Each later A document gets a NEW one-use request, never a reused candidate.
    approveV2Pending({source,requestId,candidate,scope}={}){
      if(!validWebTaskSource(source))throw fail('E_BRIDGE_SOURCE','V2 原聊天身份不合法');
      requireRequestId(requestId);candidate=candidateSnapshot(candidate);
      const intent=validateWebFlowTaskIntentV2(candidate.text),review=normalizeAutoScope(scope);
      if(review.taskId!==intent.taskId||review.returnMode!==intent.returnMode||review.targetUrl!==webFlowV2ReviewedEntry(intent.taskId)||
        stableJSON(review.args)!==stableJSON(webFlowV2ReviewedArgs(intent)))
        throw fail('E_WEBFLOW_V2_DENIED','V2 可信审批目标、参数或安装审核内容不一致');
      return (async()=>{
        let expiresAt;
        await changeAuto(async settings=>{
          const rows=await load(),row=rows[requestId],now=clock();
          if(!row||row.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||
            row.site?.adapter!=='chatgpt'||!row.pendingAuto||row.status!=='prepared'||
            row.v2Authorization||row.autoGrantId||row.controllerSubmitted||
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
        await checkAuto(row);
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
        await checkAuto(row,{closedHistory:true});
        return {allowed:true};
      });
    },
    captureAutoDenialEpoch(){return autoDenialRevision;},
    // Outside-queue read/delivery verification must notice replacement grants
    // as well as synchronous denials while its browser observations await.
    captureAutoPolicyEpoch(){return autoPolicyRevision;},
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
          if(!row?.site||!sameSource(row.source,source)||row.status!=='consumed'||!row.controllerSubmitted||
            (row.scope?.returnMode!==undefined&&!['draft','send'].includes(row.scope.returnMode))||row.webDelivery!=='dispatching'||ticket!==revocationRevision||revokeAll||revokedTabs.has(source.tabId)||
            revokedRequests.some(item=>item.requestId===requestId&&sameSource(source,item.source)))
            throw fail('E_BRIDGE_REVOKED','原网页请求已撤销或不再允许交付');
        };
        final();await checkAuto(row);final();return final;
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
      return changeAuto(state=>{if(Object.hasOwn(state.grants,taskId))state.grants[taskId].state='revoked';},{deny:true,taskId});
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
      const rows=(await storage.get(CHATGPT_BRIDGE_LEDGER_KEY))?.[CHATGPT_BRIDGE_LEDGER_KEY];
      if(rows!==undefined&&!plain(rows))throw fail('E_BRIDGE_STORAGE','无法核验网页宿主保留状态');
      return Object.entries(rows??{}).some(([requestId,row])=>row?.site&&
        (row.v2Authorization?.kind!==V2_DRAFT_ONCE||row.status!=='approved'||hasDraftOnceArm(requestId,row))&&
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
          row.status!=='consumed'||row.controllerSubmitted!==true||!row.webHostDocumentId)
          throw fail('E_WEB_TASK_VIEW','原请求不再具备查看资格');
        if(row.webActivation)
          throw fail('E_BRIDGE_REPLAY','已请求过显示此执行页面，包含回执未知；不会重复激活');
        await checkAuto(row);
        if(ticket!==revocationRevision||revokeAll||revokedTabs.has(source.tabId)||
          revokedRequests.some(item=>item.requestId===requestId&&sameSource(item.source,source)))
          throw fail('E_BRIDGE_REVOKED','查看前原请求已撤销');
        row.webActivation={runId,at:clock(),state:'dispatched-unknown'};
        await save(rows);await checkAuto(row);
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
        const rows=await readDiagnosticStorage(storage,CHATGPT_BRIDGE_LEDGER_KEY);
        if(rows!==undefined&&!plain(rows))throw fail('E_BRIDGE_DIAGNOSTIC_STORAGE','网页诊断账本无法核验');
        const row=rows?.[requestId];
        if(!row?.site||(history?row.source?.url!==source.url:!sameSource(row.source,source)))
          return diagnosticUnavailable();
        if(!validWebTaskSource(row.source)||!plain(row.scope))
          throw fail('E_BRIDGE_DIAGNOSTIC_STORAGE','原网页请求身份无法核验');
        const closedHistory=history&&closedNoReturnHistory(row);
        if(history){
          const submitted=row.status==='consumed'&&row.controllerSubmitted===true&&
            typeof row.webHostDocumentId==='string'&&!!row.webHostDocumentId;
          if(!closedHistory&&!submitted)return diagnosticUnavailable();
        }else if(!['prepared','approved','consumed'].includes(row.status))return diagnosticUnavailable();
        if(row.status==='prepared'?row.pendingAuto!==true:!row.autoGrantId)return diagnosticUnavailable();
        // Preserve the original grant check while allowing the matching
        // request's expired approval to be observed as a historical fact.
        const settings=await readDiagnosticAutoSettings();
        try{
          await checkAuto(row,{closedHistory,allowExpiredApproval:true,readSettings:()=>settings});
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
        const rows=(await storage.get(CHATGPT_BRIDGE_LEDGER_KEY))?.[CHATGPT_BRIDGE_LEDGER_KEY];
        if(rows!==undefined&&!plain(rows))throw fail('E_BRIDGE_STORAGE','无法读取网页请求记录');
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
          row.scope?.taskId!=='chatgpt.conversation.create'||
          row.scope?.installation?.version!=='0.3.0'||
          row.scope?.args?.phase!=='prepare'||row.status!=='consumed'||
          row.controllerSubmitted!==true||!row.webHostDocumentId||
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
        await checkAuto(row);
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
    recordWebTaskNoReturn(requestId,{runId,resultId,hostDocumentId,execution='completed',error}={}){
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
          row.scope?.returnMode!=='none'||!['0.2.2','0.2.3'].includes(row.scope.installation?.version)||
          !['consumed','revoked'].includes(row.status)||row.controllerSubmitted!==true||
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
        await save(rows);
        return {requestId,delivery:'not-required'};
      });
    },
    confirmWebTaskDelivery(requestId,{source,runId,resultId,aiReplyObserved,messageId,contentSha256,assertCurrent}={}){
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
          !row.controllerSubmitted||(row.scope?.returnMode!==undefined&&row.scope.returnMode!=='send')||row.webDelivery!=='dispatching'||
          !sameSource(row.source,source)||observation?.execution!=='completed'||
          observation.persistence!=='verified'||observation.release!=='released'||
          observation.runId!==runId||observation.resultId!==resultId||
          observation.delivery==='confirmed')
          throw fail('E_BRIDGE_REPLAY','原交付意图、Run/Result 或来源身份无法确认');
        const strictProof=requiresProof(row.scope);
        if(strictProof)proofPolicy.assertOriginalAReceipt(row,requestId,{runId,resultId,messageId,contentSha256});
        await checkAuto(row);
        if(strictProof){
          if(ticket!==revocationRevision)throw fail('E_BRIDGE_REVOKED','确认期间原请求已撤销');
          assertCurrent?.();
        }
        // Single original Ledger write: delivered never exists without its
        // matching receipt. Unknown persistence cannot authorize re-sending.
        row.webDelivery='delivered';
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
          row.scope?.returnMode!=='draft'||row.scope.installation?.version!=='0.2.2'||row.status!=='consumed'||
          !row.controllerSubmitted||row.webDelivery!=='dispatching'||!sameSource(row.source,source)||
          obs?.execution!=='completed'||obs.persistence!=='verified'||obs.release!=='released'||
          obs.runId!==runId||obs.resultId!==resultId||intent?.runId!==runId||intent.resultId!==resultId||
          intent.contentSha256!==draftSha256||!row.originalAAnchorMessageId||!requiresProof(row.scope))
          throw fail('E_CHAT_DELIVERY_PROOF','草稿与冻结交付、来源或 Run/Result 不匹配');
        proofPolicy.assertOriginalADispatchIntent(row,requestId,'dispatching',intent);
        await checkAuto(row);
        if(ticket!==revocationRevision)throw fail('E_BRIDGE_REVOKED','草稿确认期间原请求已撤销');
        assertCurrent();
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
          row.v2Authorization?.kind===V2_DRAFT_ONCE||!['prepared','approved'].includes(row.status)||row.webReady!==false)
          throw fail('E_BRIDGE_REPLAY','网页接收尚未就绪、来源不符或已处理');
        row.webReady=true;await save(rows);
        return {requestId,ready:true};
      });
    },
    markWebTaskDelivery(requestId,state,intent){
      requireRequestId(requestId);
      return sequence(async()=>{
        const rows=await load(),row=rows[requestId];
        if(!row?.site||row.status!=='consumed'||!row.controllerSubmitted||(row.scope?.returnMode!==undefined&&!['draft','send'].includes(row.scope.returnMode))||
          !(state==='dispatching'&&!row.webDelivery||state==='delivered'&&row.webDelivery==='dispatching'))
          throw fail('E_BRIDGE_REPLAY','交付已经开始或身份未知，禁止重复发送');
        if(row.site.adapter==='chatgpt'&&requiresProof(row.scope)){
          proofPolicy.assertOriginalADispatchIntent(row,requestId,state,intent);
          row.webDispatchIntent=structuredClone(intent);
        }
        await checkAuto(row);row.webDelivery=state;await save(rows);
        return {requestId,delivery:state};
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
          const draftOnce=row.v2Authorization?.kind===V2_DRAFT_ONCE;
          if(draftOnce&&!hasDraftOnceArm(requestId,row))continue;
          try{await verify(row);await checkAuto(row);}catch(error){
            if(!error.webTaskInvalid&&!['E_WEB_TASK_SOURCE','E_WEB_TASK_PROFILE','E_WEB_TASK_REVOKED'].includes(error.code))throw error;
            // Confirmed invalid work cannot block later compatible requests.
            // Keep its candidate as the original durable replay tombstone.
            revokeRow(row);row.webInvalidReason=error.code;await save(rows);continue;
          }
          if(draftOnce&&(!hasDraftOnceArm(requestId,row)||clock()>=row.approvalExpiresAt))continue;
          row.status='consumed';row.consumedAt=clock();row.webHostDocumentId=documentId;
          await save(rows);
          await verify(row);await checkAuto(row);
          return {requestId,...projectDraftOnceRow(requestId,row)};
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
        if(candidate.candidateId===requestId||Object.values(rows).some(other=>
          other.candidate?.candidateId===candidate.candidateId&&
          chatGPTConversationId(other.source?.url)===chatGPTConversationId(source.url)))
          throw fail('E_BRIDGE_REPLAY','同一对话候选已绑定，禁止重放');
        if(Object.values(rows).filter(other=>other.candidate).length>=MAX_CANDIDATE_RECORDS)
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
        if(candidate&&Object.values(rows).some(row=>row.candidate?.candidateId===candidate.candidateId&&
          chatGPTConversationId(row.source?.url)===chatGPTConversationId(source.url)))
          throw fail('E_BRIDGE_REPLAY','该对话候选已采用，结果未知或已消费时禁止生成新请求');
        // Candidate tombstones have their own quota; ordinary requests keep bounded eviction.
        if(candidate&&Object.values(rows).filter(row=>row.candidate).length>=MAX_CANDIDATE_RECORDS)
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
          row.v2Authorization?.kind===V2_DRAFT_ONCE||
          now>=row.approvalExpiresAt)
          throw fail('E_BRIDGE_REPLAY','没有当前轮次的一次性批准，或批准已消费／失效');
        if(row.baseline&&!row.candidate||!sameCandidate(row,candidate)||row.candidate&&(row.candidate.turnKey!==turnKey||row.candidate.answerKey!==answerKey)||!sameScope(row,requestId,taskId,args,targetUrl,installation))
          throw fail('E_BRIDGE_CONTEXT','模型请求与用户建立的任务、参数、目标或安装快照不一致');
        await checkAuto(row);
        if(row.conversationGrantId!==undefined)
          requireConversationGrant(rows,row.conversationGrantId,source,row.scope,now,false);
        row.status='consumed';row.consumedAt=now;row.turnKey=turnKey;row.answerKey=answerKey;
        await save(rows);
        await checkAuto(row);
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
        await checkAuto(row);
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
      closedTabs.delete(tabId);revokedTabs.add(tabId);revocationRevision++;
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
      revokedTabs.add(tabId);revocationRevision++;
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

export function installChatGPTBridgeTriggerGate({api=chrome,clock,verifyWebTask,originalAProofPolicy}={}){
  const ledger=createChatGPTBridgeTriggerLedger({storage:api.storage.local,
    revocationStorage:api.storage.session,clock,originalAProofPolicy});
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
