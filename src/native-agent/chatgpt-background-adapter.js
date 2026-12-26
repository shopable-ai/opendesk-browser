import {CHATGPT_BRIDGE_PROTOCOL,validChatGPTBridgeSource} from './chatgpt-bridge-trigger-gate.js';
import {assertWebFlowReplyCandidate,readChatGPTEdit} from './workspace-chatgpt.js';
import {validateWebFlowTaskIntent,validateWebFlowTaskIntentV2,WEBFLOW_TASK_INTENT_V2_PROTOCOL} from './chatgpt-task-request.js';
import {resolveWebFlowV2FixedTarget} from './webflow-v2-target.js';
import {assertNewWebFlowV2Intent,assertWebFlowV2Binding,isWebFlowV2DraftOnceScope,isWebFlowV2SendOnceScope} from './webflow-v2-entry.js';
import {CHATGPT_TASK_PROFILE} from '../page-events/web-task-contract.js';
import {formatChatGPTInstalledResult} from './chatgpt-fixed-bridge-host.js';
import {assertInstalledTask,initializeWorkerTaskCatalog} from '../platform/tasks/service.js';
import {taskRemovalKey} from '../platform/tasks/builtin-releases.js';
import {installedKey,requireLegacyTaskParams,taskKey,taskScriptId,validateManifestTaskParams,validateTaskParams} from '../platform/tasks/contract.js';
import {loadBuiltinWorkerSource} from '../libs/loader.js';
import {builtinIdentity} from '../libs/identity.js';
import {FoundationError,digestUtf8} from '../platform/protocol.js';
import {requiresChatGPTOriginalAProof} from '../../projects/webflow/trusted/chatgpt-result-adapter.js';
import {draftCommandsEnabled} from '../../projects/webflow/src/authorization-policy.js';

const fail=(code,message)=>new FoundationError(code,message);
const pinKeys=['version','manifestHash','contentHash','scriptId','revision','installationId','generation'];
const sameSource=(a,b)=>a?.tabId===b?.tabId&&a?.documentId===b?.documentId&&a?.url===b?.url;
// Compare only the reviewed, normalized task arguments; property insertion order is not authority.
const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?
  Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
// Only confirmed mismatches retire a queued candidate. Browser/read failures,
// incomplete replies and unavailable resources retain the original row.
const invalidCandidateCodes=new Set(['E_BRIDGE_CONTEXT','E_CHAT_TURN','E_CHAT_REQUEST_MARKER','E_CHAT_ROUTE']);
const invalidTaskCodes=new Set(['E_BRIDGE_INSTALL','E_BRIDGE_UNSUPPORTED_SCOPE','E_BRIDGE_REVISION','E_BRIDGE_CONTEXT',
  'E_TASK_NOT_INSTALLED','E_TASK_NOT_AVAILABLE','E_TASK_REMOVED','E_TASK_DISABLED',
  'E_PERMISSION','E_REVISION','E_PARAMS','E_SCHEMA','E_OWNER','E_HASH','E_VERIFICATION','E_BUILTIN_VERSION_UNAVAILABLE',
  'E_WEBFLOW_TARGET_UNBOUND','E_WEBFLOW_TARGET_BINDING','E_WEBFLOW_TARGET_AMBIGUOUS','E_WEBFLOW_V2_SCHEMA',
  'E_WEBFLOW_RETURN_MODE_SCOPE','E_WEBFLOW_RETURN_MODE_UNSUPPORTED','E_BRIDGE_LIMIT']);
const deniedRegistration=new Set(['E_TOOL_DISABLED','E_TOOL_CLEANUP_PENDING','E_WEBFLOW_NOT_REGISTERED']);
const deniedAdmission=new Set([...invalidCandidateCodes,'E_BRIDGE_ANSWER','E_BRIDGE_LIMIT','E_BRIDGE_SCHEMA',
  'E_WEBFLOW_COVERAGE_PENDING',
  'E_BRIDGE_SOURCE','E_WEB_TASK_SOURCE','E_WEBFLOW_AUTO_DENIED','E_WEBFLOW_V2_DENIED','E_CHAT_DELIVERY_PROOF']);

// Read the existing installed Task through its original integrity/permission
// validator. Builtin initialization only installs packaged fixed Tasks; it
// creates no execution approval, Host or Run and preserves removal decisions.
export async function verifyChatGPTBackgroundTask({api,broker,scope,initializeCatalog=true}){
  const namespace='tool:'+api.runtime.id,current=builtinIdentity(await loadBuiltinWorkerSource({runtime:api.runtime}));
  const initialization=initializeCatalog?await initializeWorkerTaskCatalog({api,storage:broker.storage,current}):null;
  return broker.storage.transaction(['frameworkKV','scriptRevisions'],'readonly',async tx=>{
    const installed=await tx.get('frameworkKV',installedKey(namespace,scope.taskId));
    if(!installed){
      if(await tx.get('frameworkKV',taskRemovalKey(namespace,scope.taskId)))
        throw fail('E_TASK_REMOVED','此脚本已卸载，不会自动装回。请在任务目录或脚本列表打开安装审阅。');
      if(initialization?.status==='failed'&&!initialization.tasks?.some(row=>row.taskId===scope.taskId&&row.status==='available'))throw fail('E_TASK_INITIALIZATION',
        '内置脚本初始化失败：'+initialization.message+'。请在脚本列表重试初始化。');
      throw fail('E_TASK_NOT_INSTALLED','此任务尚未安装。请在任务目录或脚本列表打开安装审阅。');
    }
    if(installed.tag!=='task-installed-v1'||installed.namespace!==namespace||installed.taskId!==scope.taskId||
      typeof installed.version!=='string'||installed.scriptId!==taskScriptId(scope.taskId,installed.version))
      throw fail('E_WEBFLOW_TARGET_BINDING','已安装任务与请求的 taskId 或版本身份冲突');
    if(!installed.enabled)throw fail('E_TASK_DISABLED','此脚本已停用。请从任务管理恢复。');
    const stored=await tx.get('frameworkKV',taskKey(namespace,scope.taskId,installed.version));
    if(!stored||stored.stage!=='available')throw fail('E_TASK_NOT_AVAILABLE','已安装版本缺少 Available 审核记录');
    const installedManifest=stored.package?.manifest;
    if(stored.tag!=='task-candidate-v1'||stored.namespace!==namespace||stored.taskId!==scope.taskId||
      stored.version!==installed.version||installedManifest?.taskId!==scope.taskId||
      installedManifest.version!==installed.version||stored.package.manifestHash!==installed.manifestHash)
      throw fail('E_WEBFLOW_TARGET_BINDING','Available 记录与请求的已安装任务身份冲突');
    if(!Array.isArray(installedManifest.siteOrigins)||installedManifest.siteOrigins.length!==1)
      throw fail('E_BRIDGE_UNSUPPORTED_SCOPE','此入口仅允许单站点任务');
    const expectedTargetOrigin=scope.preResolveTarget?installedManifest.siteOrigins[0]:new URL(scope.targetUrl).origin;
    const contentHash=installedManifest.program?.sourceHash;
    const checked=await assertInstalledTask(tx,namespace,{scriptId:installed.scriptId,contentHash,
      origin:expectedTargetOrigin,...(scope.preResolveTarget?{}:{params:scope.args}),builtinIdentity:current});
    const manifest=checked.candidate.package.manifest;
    if(manifest.siteOrigins.length!==1)throw fail('E_BRIDGE_UNSUPPORTED_SCOPE','此入口仅允许单站点任务');
    const {installation:verified}=checked;
    const installation={version:verified.version,manifestHash:verified.manifestHash,contentHash,
      scriptId:verified.scriptId,revision:manifest.program.revision,
      installationId:verified.authorization?.installationId,generation:verified.authorization?.generation};
    if(scope.installation&&pinKeys.some(key=>scope.installation[key]!==installation[key]))
      throw fail('E_BRIDGE_REVISION','任务版本或安装授权已改变，请重新审阅');
    if(!scope.preResolveTarget){
      if(manifest?.params?.format===2)validateManifestTaskParams(manifest,scope.args);
      else{
        requireLegacyTaskParams(manifest);
        validateTaskParams(manifest.paramsSchema,scope.args);
        if(manifest.paramsSchema.required.some(key=>!Object.hasOwn(scope.args,key)))
          throw fail('E_BRIDGE_CONTEXT','自动候选必须包含完整参数');
      }
    }
    return {...manifest,installation};
  });
}

export function createChatGPTBackgroundAdapter({api,ledger,loadFoundation,captureSource,ensureRunner,
  captureApplication,captureListening,captureReviewAudience,verifyDraftOnceReady,verifyCandidate=assertWebFlowReplyCandidate,verifyTaskScope,
  readScriptBindings,resolveReturnModes=null,diagnostics}={}){
  const task=async (scope,initializeCatalog)=>verifyTaskScope?verifyTaskScope(scope):
    verifyChatGPTBackgroundTask({api,broker:await loadFoundation(),scope,initializeCatalog});
  const observe=(...args)=>diagnostics?.receipt(...args).catch(()=>{});
  // The page receives only the lease for its own document and installation.
  // A value copied from another source cannot establish a new submission.
  const leaseDigest=(epoch,source,generation)=>digestUtf8(JSON.stringify([
    epoch,source.tabId,source.documentId,source.url,generation]));
  async function migrationLease(source,generation){
    const epoch=await ledger?.captureMigrationEpoch?.();
    return epoch?{migrationEpoch:await leaseDigest(epoch,source,generation)}:{};
  }
  async function matchV2(intent,{installation,initializeCatalog}={}){
    const manifest=await task({...intent,args:intent.args,installation,preResolveTarget:true},initializeCatalog);
    if(readScriptBindings!==undefined)
      assertWebFlowV2Binding(await readScriptBindings(manifest),intent.taskId,manifest.version,manifest);
    const allowedReturnModes=resolveReturnModes?.(manifest,manifest.installation)??null;
    const bound=resolveWebFlowV2FixedTarget({intent,manifest,installation:manifest.installation,allowedReturnModes});
    return {manifest,bound,allowedReturnModes};
  }
  async function simulate(input){
    const stages=[];
    let intent;
    try{
      if(typeof input!=='string'||input.length>4096+64)throw fail('E_BRIDGE_LIMIT','任务意图超出长度限制');
      const text=input.trim();
      const fence=/^\x60{3}opendesk-task[ \t]*\r?\n([\s\S]*?)\r?\n\x60{3}$/u.exec(text);
      intent=validateWebFlowTaskIntentV2(fence?.[1]??text);
      assertNewWebFlowV2Intent(intent);
      stages.push({stage:'parse',status:'confirmed'});
    }catch(error){
      return {source:'simulation',stages:[{stage:'parse',status:'rejected',code:error.code??'E_BRIDGE_FORMAT'}]};
    }
    try{
      const {bound}=await matchV2(intent,{initializeCatalog:false});
      stages.push({stage:'match',status:'confirmed'});
      return {source:'simulation',stages,match:{taskId:bound.taskId,version:bound.installation.version}};
    }catch(error){
      stages.push({stage:'match',status:invalidTaskCodes.has(error.code)?'rejected':'unknown',
        code:invalidTaskCodes.has(error.code)?error.code:'E_WEB_TASK_UNKNOWN'});
      return {source:'simulation',stages};
    }
  }
  async function sourceFor(sender){
    // MessageSender.url can retain the pre-conversation SPA path. Obtain the
    // current path from Chrome, then apply the SAME exact-document checks.
    if(typeof sender?.url!=='string'||!sender.url.startsWith(CHATGPT_TASK_PROFILE.origin+'/'))
      throw fail('E_BRIDGE_SOURCE','不是官方 ChatGPT 来源');
    const source=await captureSource(sender,{resolveChatGPTRoute:true});
    if(!validChatGPTBridgeSource(source))throw fail('E_BRIDGE_SOURCE','必须是官方 ChatGPT 原对话');
    return source;
  }
  function verifyWitness(expected,observed){
    if(expected.accountScope!==observed?.accountScope||
      expected.officialAssistantMessageId!==observed?.officialAssistantMessageId||
      expected.officialUserMessageId!==observed?.officialUserMessageId)
      throw fail('E_BRIDGE_CONTEXT','可信账号或原轮次消息已改变');
  }
  async function verify(row){
    try{
      const observed=await verifyCandidate(api,row.source,row.candidate);
      if(row.invocation)verifyWitness(row.invocation,observed);
      if(row.reviewFact&&(!observed?.completeReply||await digestUtf8(observed.completeReply)!==row.reviewFact.replyDigest))
        throw fail('E_WORKFLOW_WITNESS','原完整回复已改变');
      if(row.workflow?.step==='C'&&(!observed?.completeReply||await digestUtf8(observed.completeReply)!==row.parentReplySha256))
        throw fail('E_WORKFLOW_WITNESS','父步骤的完整回复已改变');
      if(row.originalAAnchorMessageId&&observed?.officialUserMessageId!==row.originalAAnchorMessageId)
        throw fail('E_BRIDGE_CONTEXT','原用户消息的官方身份已改变');
    }
    catch(error){
      if(invalidCandidateCodes.has(error?.code))error.webTaskInvalid=true;
      throw error;
    }
    try{
      if(row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL){
        const intent=validateWebFlowTaskIntentV2(row.candidate.text);
        if(pinKeys.some(key=>row.scope?.installation?.[key]==null))
          throw fail('E_BRIDGE_STORAGE','原 V2 安装快照不完整，无法复核');
        if(row.scope.taskId!==intent.taskId||row.candidate.candidateId!==intent.candidateId)
          throw fail('E_WEBFLOW_TARGET_BINDING','原 V2 候选或脚本身份不一致');
        const {manifest,bound:target}=await matchV2(intent,{installation:row.scope.installation});
        if(row.reviewFact&&canonical(row.scope.installation)!==canonical(target.installation))
          throw fail('E_WEBFLOW_TARGET_BINDING','任务安装已改变');
        if(row.scope.targetUrl!==target.targetUrl||row.scope.returnMode!==target.returnMode||canonical(row.scope.args)!==canonical(target.args))
          throw fail('E_WEBFLOW_TARGET_BINDING','原 V2 执行目标或参数在验收期间改变');
        return manifest;
      }
      return await task(row.scope);
    }
    catch(error){
      if(invalidTaskCodes.has(error?.code))error.webTaskInvalid=true;
      throw error;
    }
  }
  async function recordReviewFailure(admitted,error){
    const code=error?.code;
    // Only a confirmed source or authorization failure can close a T1 card.
    // An interrupted write/readback leaves the original transaction intact.
    if(deniedAdmission.has(code)||invalidTaskCodes.has(code)||deniedRegistration.has(code)||
       ['E_WEBFLOW_LISTENING_DISABLED','E_WEB_TASK_REVOKED','E_WORKFLOW_WITNESS'].includes(code))
      await ledger.blockPendingReview(admitted.requestId,code).catch(()=>{});
  }
  // Return the single-use handoff only to the original ISOLATED caller. Its
  // background-ready still has to consume that key before the runner starts.
  async function prepareDraftCommand(admitted,review,cardRevision,draftPolicyRevision){
    const {requestId,source}=admitted;
    if(!draftCommandsEnabled(await ledger.readAutoSettings()))return null;
    const row=await ledger.inspectWebTask(requestId);
    if(!row?.reviewFact||row.reviewFact.phase!=='DISCLOSABLE'||!row.invocation||
      row.cardRevision!==cardRevision||row.pendingAuto!==true)return null;
    const verify=await verifyDraftOnceReady(row);
    const check=()=>{review.assertCurrent();verify();};
    const permit=await ledger.approveV2DraftOnce({...review,cardRevision,draftPolicyRevision,assertCurrent:check});
    const current=await verifyDraftOnceReady(row);
    const {ack}=await ledger.dispatchV2DraftOnceHandoff({source,requestId,grantId:permit.grantId,
      assertCurrent:()=>{check();current();},dispatch:handoff=>handoff.handoffKey});
    return {...admitted,pendingApproval:false,draftHandoffKey:ack};
  }
  async function admit(message,sender,source,report){
      const draftPolicyRevision=ledger.captureAutoPolicyEpoch?.();
      const listeningFinal=await captureListening?.();
      if(message.persistentAuto!==true)throw fail('E_BRIDGE_SCHEMA','持续授权仅接受新固定协议');
      const text=message.candidateText;
      if(typeof text!=='string'||text.length>4096)throw fail('E_BRIDGE_LIMIT','任务意图超出长度限制');
      let envelope;
      try{envelope=JSON.parse(text);}catch{throw fail('E_BRIDGE_FORMAT','任务意图必须是完整 JSON');}
      const v2=envelope?.protocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL;
      const intent=(v2?validateWebFlowTaskIntentV2:validateWebFlowTaskIntent)(message.candidateText);
      if(v2)assertNewWebFlowV2Intent(intent);
      await report('parse','confirmed');
      let applicationFinal;
      if(v2){
        await report('registration');
        applicationFinal=await captureApplication();
        if(message.subscriptionEpoch!==undefined&&message.subscriptionEpoch!==applicationFinal.installEpoch)
          throw fail('E_WEB_TASK_REVOKED','监听期间应用安装代次已改变');
        await report('registration','confirmed');
      }
      await report('admission');
      const candidate={candidateId:intent.candidateId,text:message.candidateText,turnKey:message.turnKey,answerKey:message.answerKey};
      const observed=await verifyCandidate(api,source,candidate);
      // Identity comes exclusively from the trusted document verifier.
      const requiresWitness=v2&&intent.taskId==='chatgpt.conversation.create';
      const invocation=requiresWitness||observed?.accountScope!==undefined?
        {accountScope:observed?.accountScope,officialUserMessageId:observed?.officialUserMessageId,
          officialAssistantMessageId:observed?.officialAssistantMessageId}:undefined;
      await report('match');
      const manifestAndBinding=v2?await matchV2(intent):{manifest:await task(intent)};
      const {manifest}=manifestAndBinding;
      const bound=manifestAndBinding.bound??{taskId:intent.taskId,args:intent.args,targetUrl:intent.targetUrl,
        installation:manifest.installation};
      await report('match','confirmed',v2?{taskId:bound.taskId,taskVersion:bound.installation.version}:undefined);
      await report('admission');
      const checked=await verifyCandidate(api,source,candidate);
      if(invocation)verifyWitness(invocation,checked);
      if(checked?.completeReply!==observed?.completeReply)throw fail('E_WORKFLOW_WITNESS','准入期间完整回复已改变');
      if(observed?.officialUserMessageId!==checked?.officialUserMessageId)
        throw fail('E_BRIDGE_CONTEXT','准入期间原用户消息的官方身份已改变');
      if(requiresChatGPTOriginalAProof(bound)&&
        (typeof checked?.officialUserMessageId!=='string'||!/^[A-Za-z0-9._:-]{8,128}$/u.test(checked.officialUserMessageId)))
        throw fail('E_CHAT_DELIVERY_PROOF','新自动任务缺少原用户消息的官方身份');
      applicationFinal?.();
      listeningFinal?.();
      const diagnosticLink=v2?diagnostics?.link(message):undefined;
      let migrationEpoch;
      if(invocation&&message.migrationEpoch&&message.subscriptionEpoch&&applicationFinal?.installEpoch===message.subscriptionEpoch){
        const epoch=await ledger.captureMigrationEpoch?.();
        if(epoch&&message.migrationEpoch===await leaseDigest(epoch,source,message.subscriptionEpoch))migrationEpoch=epoch;
      }
      const reviewAudience=requiresWitness&&!message.parentRequestId&&captureReviewAudience?
        await captureReviewAudience({message,source,bound,completeReply:checked?.completeReply}):undefined;
      if(reviewAudience){
        const current=reviewAudience.assertCurrent;
        reviewAudience.assertCurrent=()=>{listeningFinal();applicationFinal();current();};
      }
      const admitOriginal=owners=>ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,candidate,allowPending:true,manifest,
        reviewAudience:reviewAudience&&{witnessId:reviewAudience.witnessId,assertCurrent:reviewAudience.assertCurrent,owners},
        migrationEpoch,roundProof:message.roundProof,
        subscriptionEpoch:applicationFinal?.installEpoch,
        completeReply:checked?.completeReply,parentRequestId:message.parentRequestId,
        ...(manifestAndBinding.allowedReturnModes?{allowedReturnModes:manifestAndBinding.allowedReturnModes}:{}),
        ...bound,sourceOrigin:CHATGPT_TASK_PROFILE.origin,
        ...(diagnosticLink?{diagnosticLink}:{}),
        ...(invocation?{invocation}:{}),
        ...(checked?.officialUserMessageId?{originalAAnchorMessageId:checked.officialUserMessageId}:{})});
      const admitted=await (reviewAudience?.withOwners?reviewAudience.withOwners(admitOriginal):admitOriginal(reviewAudience?.owners));
      await report('admission',admitted.pendingApproval===true?'pending':'approved');
      await report('admission-recheck');
      let exactDraft=false;
      try{
        const final=await verifyCandidate(api,source,candidate);
        exactDraft=reviewAudience?.draftOnly===true&&Number.isSafeInteger(draftPolicyRevision)&&
          [observed,checked,final].every(w=>w?.exactDraftCommand===true);
        if(invocation)verifyWitness(invocation,final);
        if(reviewAudience&&final?.completeReply!==checked.completeReply)
          throw fail('E_WORKFLOW_WITNESS','准入后完整回复已改变');
        if(checked?.officialUserMessageId!==final?.officialUserMessageId)
          throw fail('E_BRIDGE_CONTEXT','准入后原用户消息的官方身份已改变');
        if(!sameSource(source,await sourceFor(sender)))
          throw fail('E_BRIDGE_SOURCE','准入后原对话文档已改变');
        applicationFinal?.();
      }catch(error){
        if(reviewAudience)await recordReviewFailure(admitted,error);
        throw error;
      }
      const sendOnce=isWebFlowV2SendOnceScope(bound);
      if(v2&&admitted.pendingApproval&&(sendOnce||isWebFlowV2DraftOnceScope(bound))&&typeof verifyDraftOnceReady==='function'){
        let draftReview;
        try{
          const row=await ledger.inspectWebTask(admitted.requestId);
          const assertCurrent=await verifyDraftOnceReady(row);
          const review={source,requestId:admitted.requestId,candidate,scope:row.scope,
            assertCurrent:()=>{if(reviewAudience){listeningFinal();applicationFinal();}assertCurrent();}};
          if(sendOnce)await ledger.markV2SendOnceReviewable(review);
          else {
            const mark=reviewOwners=>ledger.markV2DraftOnceReviewable({...review,reviewOwners});
            const marked=await (reviewAudience?.withOwners?reviewAudience.withOwners(mark):mark(reviewAudience?.owners));
            if(exactDraft&&marked?.cardRevision)draftReview={review,cardRevision:marked.cardRevision};
          }
        }catch(error){
          // The original pending row still exists. Keep it queryable without
          // publishing a review card when final verification or readback failed.
          if(reviewAudience)await recordReviewFailure(admitted,error);
          await observe(source,message,'admission-recheck','unknown',error.code);
        }
        if(draftReview){
          const approved=await prepareDraftCommand(admitted,draftReview.review,draftReview.cardRevision,draftPolicyRevision);
          if(approved){
            await report('admission','approved');
            return {...approved,executionOwner:'background',taskName:manifest.title};
          }
        }
      }
      return {...admitted,executionOwner:'background',taskName:manifest.title};
  }
  async function handle(message,sender){
    const source=await sourceFor(sender);
    if(message.kind==='diagnostic-observation'){
      if(message.sourceUrl!==source.url)throw fail('E_BRIDGE_SOURCE','观测来源已变化');
      return diagnostics?.page(source,message)??{observed:false};
    }
    if(message.kind==='auto-task'){
      await observe(source,message,'receive','received');
      let stage='parse';
      const report=(name,status,match)=>{
        stage=name;
        if(status)return observe(source,message,name,status,undefined,{match});
      };
      try{return await admit(message,sender,source,report);}
      catch(error){
        // This receipt describes the call outcome. A durable row, if any,
        // independently proves admission even when its final verification fails.
        const rejected=stage==='parse'||invalidTaskCodes.has(error.code)||deniedAdmission.has(error.code)||
          deniedRegistration.has(error.code)||error.code==='E_BRIDGE_REPLAY'||error.code==='E_WEB_TASK_REVOKED';
        // Foreign replay collisions may disclose only this attempt's generic outcome.
        await observe(source,message,stage,error.diagnosticDuplicate?'duplicate':rejected?'rejected':'unknown',
          error.code==='E_BRIDGE_REPLAY'?'E_DIAG_UNATTRIBUTABLE':error.code,{duplicate:error.diagnosticDuplicate});
        throw error;
      }
    }
    const row=await ledger.inspectWebTask(message.requestId);
    if(row?.site?.adapter!=='chatgpt'||!sameSource(row.source,source))throw fail('E_BRIDGE_SOURCE','不是此原对话的后台请求');
    if(message.kind==='background-ready'){
      const draftOnce=row.v2Authorization?.kind==='draft-once';
      const sendOnce=row.v2Authorization?.kind==='send-once';
      try{
        const v2=row.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL;
        if(v2&&row.status==='prepared')throw fail('E_WEBFLOW_V2_DENIED','原请求尚未取得本次批准');
        if(draftOnce||sendOnce){
          if(typeof message.handoffKey!=='string'||typeof verifyDraftOnceReady!=='function')
            throw fail('E_WEBFLOW_V2_DENIED','缺少原文档的一次性交接回执');
          const assertCurrent=await verifyDraftOnceReady(row);
          const handoff={requestId:message.requestId,source,handoffKey:message.handoffKey,assertCurrent};
          if(sendOnce)await ledger.armV2SendOnce(handoff);
          else await ledger.armV2DraftOnce(handoff);
        }else{
          if(Object.hasOwn(message,'handoffKey'))throw fail('E_WEBFLOW_V2_DENIED','本请求没有单次批准交接');
          const applicationFinal=v2?await captureApplication():null;
          await verify(row);applicationFinal?.();
          await ledger.armWebTask(message.requestId,source);
        }
      }catch(error){
        const rejected=invalidTaskCodes.has(error.code)||deniedAdmission.has(error.code)||deniedRegistration.has(error.code)||
          error.code==='E_BRIDGE_REPLAY'||error.code==='E_WEB_TASK_REVOKED';
        if(row.diagnosticLink)await observe(source,row.diagnosticLink,'dispatch',rejected?'rejected':'unknown',error.code);
        throw error;
      }
      try{await ensureRunner();}
      catch(error){
        if(row.diagnosticLink)await observe(source,row.diagnosticLink,'dispatch','unknown','E_WEB_TASK_RUNNER_UNAVAILABLE');
        throw error;
      }
      if(row.diagnosticLink)await observe(source,row.diagnosticLink,'dispatch','armed');
      return {requestId:message.requestId,ready:true,...(draftOnce?{draftOnce:true}:{}),...(sendOnce?{sendOnce:true}:{})};
    }
    throw fail('E_BRIDGE_SCHEMA','未知后台操作');
  }
  function delivery(row,durable,requestId){
    if(row.scope.returnMode!==undefined&&!['draft','send'].includes(row.scope.returnMode))throw fail('E_WEBFLOW_RETURN_MODE_SCOPE','不回填或非法模式不得生成 A 交付消息');
    return {protocol:CHATGPT_BRIDGE_PROTOCOL,kind:'deliver',requestId,mode:'auto',sourceUrl:row.source.url,
      turnKey:row.candidate.turnKey,answerKey:row.candidate.answerKey,runId:durable.runId,resultId:durable.resultId,
      ...(row.scope.returnMode!==undefined?{returnMode:row.scope.returnMode}:{}),
      text:formatChatGPTInstalledResult({requestId,...row.scope},durable)};
  }
  // A target observation never proves a durable result or approves a step.
  async function submissionTarget(row,run){
    const target=run?.target,pin=row?.scope?.installation;
    if(!isWebFlowV2SendOnceScope(row?.scope)||row.status!=='consumed'||!row.controllerSubmitted||
      !row.invocation?.accountScope||!row.subscriptionEpoch||run?.state!=='running'||run.cancelSeq||run.retirementId||
      run.runId!==row.runId||run.requestId!==row.requestId||run.hostDocumentId!==row.webHostDocumentId||
      run.namespace!=='tool:'+api.runtime.id||run.scriptId!==pin.scriptId||run.contentHash!==pin.contentHash||
      target?.mode!=='owned'||target.frameId!==0||target.allowedOrigin!==CHATGPT_TASK_PROFILE.origin||
      !target.documentId||target.tabId===row.source.tabId)return null;
    const frame=await api.webNavigation.getFrame({tabId:target.tabId,frameId:0});
    if(frame?.documentId!==target.documentId||!frame.url?.startsWith(CHATGPT_TASK_PROFILE.origin+'/c/'))return null;
    return {tabId:target.tabId,documentId:target.documentId,url:frame.url};
  }
  async function submissionProgress(row,run){
    const source=await submissionTarget(row,run);
    if(!source)return null;
    const observed=await readChatGPTEdit(api,source,undefined,{identityOnly:true,submissionProgress:true});
    if(observed.userText!==row.scope.args.prompt||!observed.accountIdentity||
      await digestUtf8(JSON.stringify(observed.accountIdentity))!==row.invocation.accountScope)return null;
    return {source,stage:observed.targetStage};
  }
  return Object.freeze({handle,verify,delivery,simulate,migrationLease,submissionTarget,submissionProgress});
}
