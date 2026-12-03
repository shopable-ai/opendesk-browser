import {installedKey,taskScriptId} from '../../../src/platform/tasks/contract.js';
import {validChatGPTBridgeSource} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {digestUtf8} from '../../../src/platform/protocol.js';

// Compiled first-party observation only. This store owns no execution state.
export const DIAGNOSTIC_PROOF_MS=10000;
export const DIAGNOSTIC_EVENT_MS=24*60*60*1000;
const DOCUMENT_LIMIT=50;
const id=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iu;
export const diagnosticId=value=>typeof value==='string'&&id.test(value);
const uuidV4=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/iu;
const randomKey=value=>typeof value==='string'&&uuidV4.test(value);
const candidateKey=value=>typeof value==='string'&&/^[a-f0-9]{32}$/u.test(value);
const candidateAlias=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),value=>value.toString(16).padStart(2,'0')).join('');
const safeCodes=new Set([
  'E_BRIDGE_CONTEXT','E_BRIDGE_SOURCE','E_BRIDGE_SCHEMA','E_BRIDGE_ANSWER','E_BRIDGE_INSTALL',
  'E_BRIDGE_REVISION','E_BRIDGE_REVOKED','E_BRIDGE_REPLAY','E_BRIDGE_LIMIT','E_BRIDGE_TIMEOUT',
  'E_BRIDGE_DISCONNECTED','E_BRIDGE_PROBE_UNCONFIRMED','E_BRIDGE_REFRESH_BLOCKED',
  'E_BRIDGE_DIAGNOSTIC_RECOVERY_PENDING','E_BRIDGE_DIAGNOSTIC_STALE',
  'E_CHAT_TURN','E_CHAT_FORMAT','E_CHAT_ROUTE','E_CHAT_REQUEST_MARKER','E_CHAT_DELIVERY_PROOF',
  'E_WEBFLOW_V2_SCHEMA','E_WEBFLOW_V2_DENIED','E_WEBFLOW_AUTO_DENIED','E_WEBFLOW_TARGET_BINDING','E_WEBFLOW_TARGET_AMBIGUOUS',
  'E_WEBFLOW_TARGET_UNBOUND','E_WEB_TASK_REVOKED','E_WEB_TASK_PERMISSION','E_WEB_TASK_SOURCE','E_TASK_NOT_INSTALLED',
  'E_WEB_TASK_RUNNER_UNAVAILABLE',
  'E_TASK_DISABLED','E_TASK_REMOVED','E_TASK_NOT_AVAILABLE','E_TASK_INITIALIZATION',
  'E_TOOL_DISABLED','E_TOOL_CLEANUP_PENDING','E_WEBFLOW_NOT_REGISTERED','E_WEBFLOW_REGISTRY',
  'E_WEBFLOW_REGISTRY_MISSING','E_WEBFLOW_INSTALL_HISTORY_UNKNOWN','E_STORAGE_CORRUPT',
  'E_WEBFLOW_RETURN_MODE_SCOPE','E_WEBFLOW_RETURN_MODE_UNSUPPORTED',
  'E_BUILTIN_VERSION_UNAVAILABLE','E_PERMISSION','E_REVISION','E_PARAMS','E_SCHEMA','E_HASH','E_OWNER','E_VERIFICATION',
  'E_ACTION_STATE_NOT_REACHED','E_EFFECT_UNKNOWN',
  'E_CHAT_DIAG_NO_PROTOCOL','E_CHAT_DIAG_QUOTED','E_CHAT_DIAG_UNMARKED','E_CHAT_DIAG_MULTIPLE',
  'E_CHAT_DIAG_FORMAT','E_CHAT_DIAG_COVERAGE_GAP','E_CHAT_DIAG_NO_WITNESS',
  'no-task-protocol','quoted-task-protocol','missing-task-marker','multiple-task-blocks',
  'invalid-task-json','invalid-task-fields','invalid-task-protocol','E_EDIT_AMBIGUOUS',
  'E_BRIDGE_FORMAT','E_BRIDGE_ARGS','E_CHAT_LIMIT','native-stop-witnessed','witness-retired',
  'collector-unavailable','collector-discontinuity','connector-unavailable',
  'E_BRIDGE_OUTCOME_UNKNOWN','E_WEB_TASK_UNKNOWN','no-send-witness','generation-coverage-unknown',
  'E_DIAG_UNATTRIBUTABLE','E_BRIDGE_SUBMISSION_BLOCKED'
]);
const protocolReason={
  'no-task-protocol':'E_DIAG_ORDINARY_REPLY','quoted-task-protocol':'E_DIAG_QUOTED_PROTOCOL',
  'missing-task-marker':'E_DIAG_UNMARKED_PROTOCOL','multiple-task-blocks':'E_DIAG_MULTIPLE_CANDIDATES',
  'invalid-task-json':'E_DIAG_INVALID_JSON','invalid-task-fields':'E_DIAG_INVALID_FIELDS',
  'invalid-task-protocol':'E_DIAG_INVALID_FIELDS','collector-discontinuity':'E_DIAG_COVERAGE_GAP',
  'generation-coverage-unknown':'E_DIAG_COVERAGE_GAP','no-send-witness':'E_CHAT_DIAG_NO_WITNESS'
};
export const diagnosticCode=value=>safeCodes.has(value)?(Object.hasOwn(protocolReason,value)?protocolReason[value]:value):undefined;
const timestamp=value=>Number.isSafeInteger(value)&&value>=0?value:undefined;
function taskIdentity(taskId,taskVersion){
  if(typeof taskId!=='string'||typeof taskVersion!=='string')return {};
  try{taskScriptId(taskId,taskVersion);return {taskId,taskVersion};}catch{return {};}
}
const stageStatus={
  collector:new Set(['baseline','heartbeat','interrupted']),
  witness:new Set(['witnessed','unknown','missing']),
  reply:new Set(['waiting','complete','unwitnessed','unknown']),
  protocol:new Set(['recognized','ignored','rejected','unknown']),
  send:new Set(['attempted','not-delivered','unknown']),
  delivery:new Set(['attempted','blocked','acknowledged','ack-rejected','ack-unknown']),
  receive:new Set(['received']),
  parse:new Set(['confirmed','rejected']),
  registration:new Set(['confirmed','rejected','unknown']),
  match:new Set(['confirmed','rejected','unknown']),
  admission:new Set(['pending','approved','rejected','unknown','duplicate']),
  'admission-recheck':new Set(['rejected','unknown']),
  dispatch:new Set(['armed','rejected','unknown']),
  ack:new Set(['confirmed','unknown','rejected'])
};
const fixedPageStages=new Set(['collector','witness','reply','protocol','delivery']);
const documentKey=source=>JSON.stringify([source.tabId,source.documentId]);
const scopeFingerprint=source=>digestUtf8(source.url);
const uiStage={collector:'coverage'};
const uiStatus={baseline:'ready',interrupted:'unknown',pending:'pending-approval',blocked:'not-delivered',
  unwitnessed:'not-witnessed'};

export function createChatGPTTriggerObservations({clock=Date.now,generateId=()=>crypto.randomUUID()}={}){
  const documents=new Map();
  const currentEvents=(document,now)=>document.events.filter(event=>event.time>now-DIAGNOSTIC_EVENT_MS);
  function append(document,scope,input,evidence){
    if(!Object.hasOwn(stageStatus,input.stage)||!stageStatus[input.stage].has(input.status))return;
    const now=clock();
    const code=diagnosticCode(input.code);
    const roundAlias=randomKey(input.roundKey)?input.roundKey:undefined;
    const attemptKey=randomKey(input.attemptKey)?input.attemptKey:undefined;
    const stage=Object.hasOwn(uiStage,input.stage)?uiStage[input.stage]:input.stage;
    const status=input.status==='unknown'?({send:'delivery-unknown',admission:'admission-unknown',ack:'unconfirmed'}[input.stage]??'unknown'):
      input.stage==='reply'&&input.status==='waiting'?'waiting-reply':
      Object.hasOwn(uiStatus,input.status)?uiStatus[input.status]:input.status;
    const negativeWitness=stage==='reply'&&status==='not-witnessed';
    const coverageCheck=negativeWitness?{key:input.collectorKey,from:timestamp(input.coveredFrom),through:timestamp(input.observedAt)}:undefined;
    const event={time:now,sequence:++document.sequence,stage,status,evidence,scope,coverageCheck,
      duplicate:status==='duplicate'?input.duplicate:undefined,
      ...(code?{code}:{}),...(roundAlias?{roundAlias}:{}),...(attemptKey?{attemptKey}:{}),
      ...(stage==='match'&&status==='confirmed'?taskIdentity(input.match?.taskId,input.match?.taskVersion):{})};
    document.events=[...currentEvents(document,now),event].slice(-DOCUMENT_LIMIT);
  }
  async function writable(source){
    const now=clock(),key=documentKey(source),scope=await scopeFingerprint(source);
    for(const [oldKey,document] of documents){
      if(document.at<=now-DIAGNOSTIC_EVENT_MS)documents.delete(oldKey);
    }
    const document=documents.get(key)??{events:[],sequence:0,documentAlias:generateId(),scope};
    if(document.scope!==scope){document.scope=scope;delete document.coverage;}
    document.at=now;
    documents.set(key,document);
    return {document,scope};
  }
  async function page(source,message){
    if(!fixedPageStages.has(message.stage))return {observed:false};
    const {document,scope}=await writable(source);
    if(message.stage==='collector'){
      const now=clock(),observedAt=timestamp(message.observedAt),sequence=timestamp(message.sequence);
      if(!randomKey(message.collectorKey)||sequence===undefined||observedAt===undefined||
        observedAt>now||now-observedAt>=DIAGNOSTIC_PROOF_MS)return {observed:false};
      const previous=document.coverage;
      const next={collectorKey:message.collectorKey,sequence,observedAt};
      const contiguous=previous?.collectorKey===next.collectorKey&&sequence===previous.sequence+1&&
        observedAt>=previous.observedAt&&observedAt-previous.observedAt<DIAGNOSTIC_PROOF_MS&&
        now-previous.observedAt<DIAGNOSTIC_PROOF_MS;
      if(message.status==='baseline'&&sequence===0){
        append(document,scope,message,'collector');
        document.coverage={...next,since:observedAt};
      }else if(contiguous&&message.status==='heartbeat'){
        document.coverage={...next,since:previous.since};
      }else if(previous?.collectorKey===next.collectorKey){
        delete document.coverage;
        append(document,scope,{...message,status:'interrupted'},'collector');
      }
      return {observed:true};
    }
    const mapping={blocked:['send','not-delivered'],attempted:['send','attempted'],
      acknowledged:['ack','confirmed'],'ack-rejected':['ack','rejected'],'ack-unknown':['ack','unknown']};
    const action=message.stage==='delivery'?mapping[message.status]:null;
    append(document,scope,action?{...message,stage:action[0],status:action[1]}:message,action?'bridge':'collector');
    return {observed:true};
  }
  async function receipt(source,message,stage,status,code,{duplicate,match}={}){
    if(!randomKey(message.roundKey)||!randomKey(message.attemptKey))return;
    const {document,scope}=await writable(source);
    append(document,scope,{roundKey:message.roundKey,attemptKey:message.attemptKey,stage,status,code,duplicate,match},
      stage==='admission'?'ledger':'ingress');
  }
  function link(message){
    if(!randomKey(message.roundKey)||!randomKey(message.attemptKey))return undefined;
    return {roundKey:message.roundKey,attemptKey:message.attemptKey,candidateAlias:candidateAlias()};
  }
  async function read(source,rows,hiddenLinks=[]){
    const expectedScope=await scopeFingerprint(source),document=documents.get(documentKey(source));
    const links=rows.filter(row=>randomKey(row.diagnosticLink?.attemptKey)&&candidateKey(row.diagnosticLink?.candidateAlias));
    const hiddenAttempts=new Set(hiddenLinks.map(link=>link.attemptKey));
    const hiddenRounds=new Set(hiddenLinks.map(link=>link.roundKey));
    const events=document?currentEvents(document,clock()).filter(event=>event.scope===expectedScope):[];
    for(const event of events)if(event.stage==='admission'&&['pending-approval','approved'].includes(event.status)&&
      !links.some(row=>row.diagnosticLink.attemptKey===event.attemptKey&&row.diagnosticLink.roundKey===event.roundAlias))
      hiddenRounds.add(event.roundAlias);
    return {documentAlias:document?.documentAlias,coverage:document?.scope===expectedScope?document.coverage:undefined,
      events:events.flatMap(({attemptKey,scope,coverageCheck,duplicate,...event})=>{
      if(hiddenAttempts.has(attemptKey)||hiddenRounds.has(event.roundAlias))return [];
      if(coverageCheck){
        const proof=document.coverage;
        if(!randomKey(coverageCheck.key)||proof?.collectorKey!==coverageCheck.key||
          coverageCheck.from===undefined||coverageCheck.through===undefined||coverageCheck.from>coverageCheck.through||
          proof.since>coverageCheck.from||proof.observedAt<coverageCheck.through||coverageCheck.through>event.time){
          event.status='unknown';event.code='E_DIAG_COVERAGE_GAP';
        }
      }
      if(event.status==='duplicate'){
        const original=links.find(row=>row.requestId===duplicate?.requestId&&row.diagnosticLink.candidateAlias===duplicate?.candidateAlias);
        return original?[{...event,code:undefined,requestId:original.requestId,candidateAlias:original.diagnosticLink.candidateAlias}]:
          [{...event,status:'rejected',code:'E_DIAG_UNATTRIBUTABLE'}];
      }
      const linked=event.roundAlias&&links.find(row=>row.diagnosticLink.roundKey===event.roundAlias&&
        (!attemptKey||row.diagnosticLink.attemptKey===attemptKey));
      return [{...event,...(linked?{requestId:linked.requestId,candidateAlias:linked.diagnosticLink.candidateAlias}:{})}];
    })};
  }
  function dropTab(tabId){
    for(const key of documents.keys())if(JSON.parse(key)[0]===tabId)documents.delete(key);
  }
  return Object.freeze({page,receipt,link,read,dropTab});
}

export function projectDiagnosticRequest(row,authority){
  const expired=row.status==='prepared'?row.expiresAt:row.approvalExpiresAt;
  const approvedAt=timestamp(row.approvedAt);
  const submitBlocked=row.diagnosticSubmission?.submitted===false;
  let state=row.status;
  if(row.status==='prepared')state='pending-approval';
  if((state==='pending-approval'||state==='approved')&&timestamp(expired)!==undefined&&Date.now()>=expired)state='expired';
  if(submitBlocked)state='dispatch-blocked';
  const execution=submitBlocked?(authority.runId||authority.runState==='conflict'?
    {runState:'conflict'}:{...authority,runState:'blocked'}):authority;
  const observation=row.webObservation;
  const tiedResult=execution.resultId&&observation?.runId===execution.runId&&observation?.resultId===execution.resultId;
  const deliveryState=tiedResult&&['not-required','confirmed','drafted','refused','unknown'].includes(observation.delivery)?
    observation.delivery:undefined;
  return {requestId:row.requestId,state,createdAt:timestamp(row.createdAt),
    ...taskIdentity(row.scope?.taskId,row.scope?.installation?.version),
    candidateAlias:candidateKey(row.diagnosticLink?.candidateAlias)?row.diagnosticLink.candidateAlias:undefined,
    roundAlias:randomKey(row.diagnosticLink?.roundKey)?row.diagnosticLink.roundKey:undefined,
    ...(approvedAt!==undefined?{approvedAt,approvalMode:row.v2Authorization?'once':'standing',webReady:row.webReady===true}:{}),
    claimedAt:timestamp(row.consumedAt),
    code:diagnosticCode(row.diagnosticSubmission?.code),blockedAt:timestamp(row.diagnosticSubmission?.at),
    ...(deliveryState?{deliveryState}:{}),
    ...execution};
}

async function diagnosticResultAccess(broker,sender,requestId,runId,resultId){
  const current=await broker.authority.snapshotControllerRun({runId},sender);
  if(current.resultDeliveryDenied?.includes(runId))return 'denied';
  if(current.run?.runId!==runId||current.run?.requestId!==requestId||current.run?.resultId!==resultId)return 'unknown';
  return current.results?.some(value=>value.runId===runId&&value.resultId===resultId)?'confirmed':'readable';
}

export async function readDiagnosticController({broker,row,sender,namespace,clock=Date.now}){
  const unknown={runState:row.controllerSubmitted===true?'unknown':'not-started'};
  if(!row.webHostDocumentId)return unknown;
  const pin=row.scope?.installation;
  if(!pin)return {runState:'conflict'};
  let stored;
  try{
    stored=await broker.storage.transaction(['runs','results'],'readonly',async tx=>{
      const runs=(await tx.all('runs')).filter(run=>run.tag==='controller-run'&&!run.tombstoned&&
        run.namespace===namespace&&run.requestId===row.requestId);
      if(runs.length!==1)return {runs,results:[]};
      const run=runs[0];
      const results=(await tx.all('results')).filter(result=>result.namespace===namespace&&
        (result.runId===run.runId||run.resultId&&result.resultId===run.resultId));
      return {runs,results};
    });
  }catch{return {...unknown,queryState:'unknown'};}
  if(!stored.runs.length)return unknown;
  const [run]=stored.runs;
  const installed=run.installedTaskAuthorization;
  const revisionMatches=revision=>revision?.scriptId===pin.scriptId&&revision?.revision===pin.revision&&
    revision?.sourceHash===pin.contentHash;
  if(stored.runs.length!==1||!diagnosticId(run.runId)||run.hostDocumentId!==row.webHostDocumentId||
    run.scriptId!==pin.scriptId||run.contentHash!==pin.contentHash||run.sourceKind!=='saved'||
    !revisionMatches(run.revision)||installed?.taskId!==row.scope.taskId||installed.version!==pin.version||
    installed.manifestHash!==pin.manifestHash||installed.authorization?.installationId!==pin.installationId||
    installed.authorization?.generation!==pin.generation)return {runState:'conflict'};
  const executionState=run.outcomeUncertain===true?'unknown':
    ['preparing','running','stopping','paused_unknown','completed','failed','stopped','interrupted'].includes(run.state)?
      run.state:undefined;
  const releaseState=['not-started','fenced','released'].includes(run.retirementState)?run.retirementState:undefined;
  const proof={runId:run.runId,runState:'confirmed',runCheckedAt:clock(),resultState:'unknown',
    ...(executionState?{executionState}:{}),...(releaseState?{releaseState}:{})};
  if(!stored.results.length)return proof;
  const [result]=stored.results;
  if(stored.results.length!==1||result.tag!=='controller-result'||!diagnosticId(result.resultId)||
    result.resultId!==run.resultId||result.runId!==run.runId||result.state!==run.state||
    result.sourceKind!=='saved'||!revisionMatches(result.revision))return {...proof,resultState:'conflict'};
  try{
    const access=await diagnosticResultAccess(broker,sender,row.requestId,run.runId,result.resultId);
    if(access==='denied')return {...proof,resultState:'unavailable'};
    if(access!=='confirmed')return {...proof,queryState:'unknown'};
  }catch{return {...proof,queryState:'unknown'};}
  const executionCode=diagnosticCode(result.outcome?.error?.code)??
    (run.outcomeUncertain===true?'E_BRIDGE_OUTCOME_UNKNOWN':undefined);
  return {...proof,resultId:result.resultId,resultState:'confirmed',resultCheckedAt:clock(),
    ...(executionCode?{executionCode}:{})};
}

export function createChatGPTTriggerDiagnosticReader({api,ledger,loadFoundation,diagnostics,
  settingsSender,assertSource,captureScope,clock=Date.now}){
  // This holds only one short read proof per Side Panel, never response bodies.
  const proofs=new Map();
  const namespace='tool:'+api.runtime.id;
  const fail=(code='E_BRIDGE_DIAGNOSTIC_STALE')=>Object.assign(new Error('当前读取范围无法核实'),{code});
  const sameSource=(a,b)=>a.tabId===b.tabId&&a.documentId===b.documentId&&a.url===b.url;
  async function assertActive(sender,source,windowId){
    const [contexts,tab]=await Promise.all([
      api.runtime.getContexts({contextTypes:['SIDE_PANEL'],documentUrls:[sender.url],documentIds:[sender.documentId]}),
      api.tabs.get(source.tabId),assertSource(source)]);
    const context=contexts[0];
    // Chromium may return WINDOW_ID_NONE for a native Side Panel context.
    // Only the already authenticated, fixed Host supplies its Chrome window.
    if(contexts.length!==1||!context||context.windowId!==windowId&&context.windowId!==-1||
      tab.active!==true||tab.windowId!==windowId)throw fail();
  }
  const requireProof=result=>{
    if(result?.status!=='ok')throw fail(diagnosticCode(result?.code));
    result.assertCurrent();return result;
  };
  async function readRow(requestId,source,history){
    const result=await ledger.readWebTaskDiagnostic({requestId,source,history});
    if(result.status==='unknown')requireProof(result);
    return result.status==='ok'&&result.row?.site?.adapter==='chatgpt'?requireProof(result):null;
  }
  async function assertInstall(broker,row){
    const taskId=row.scope.taskId,expected=row.scope.installation;
    const final=broker.authority.captureInstalledTaskFence(taskId);
    const actual=await broker.storage.transaction(['frameworkKV'],'readonly',tx=>tx.get('frameworkKV',installedKey(namespace,taskId)));
    final();
    if(!actual?.enabled||!expected||actual.version!==expected.version||actual.scriptId!==expected.scriptId||
      actual.manifestHash!==expected.manifestHash||actual.authorization?.generation!==expected.generation||
      actual.authorization?.installationId!==expected.installationId)throw fail('E_BRIDGE_REVISION');
    return final;
  }
  return async(message,originalSender)=>{
    const {source,windowId}=message,started=clock();
    if(!Number.isSafeInteger(windowId)||windowId<0||!validChatGPTBridgeSource(source)||!source.url.startsWith('https://chatgpt.com/')||
      message.requestId!==undefined&&!diagnosticId(message.requestId))throw fail();
    const sender=await settingsSender(originalSender),sourceFinal=captureScope(source);
    await assertActive(sender,source,windowId);
    sourceFinal();
    if(message.kind==='diagnostic-verify'){
      const proof=proofs.get(sender.documentId);
      if(!proof||proof.fence!==message.fence||proof.windowId!==windowId||!sameSource(source,proof.source)||clock()>=proof.validUntil)throw fail();
      proof.assertCurrent();
      requireProof(await ledger.readWebTaskDiagnosticScope({source}));
      for(const item of proof.requests){
        const latest=await readRow(item.requestId,source,item.history);
        if(!latest)throw fail();
        latest.assertCurrent();
        if(item.resultId){
          const broker=await loadFoundation();
          const access=await diagnosticResultAccess(broker,sender,item.requestId,item.runId,item.resultId);
          if(access!=='confirmed'&&access!=='readable')throw fail();
        }
      }
      await assertActive(sender,source,windowId);
      proof.assertCurrent();sourceFinal();
      if(clock()>=proof.validUntil)throw fail();
      return {validUntil:proof.validUntil};
    }
    const scope= requireProof(await ledger.readWebTaskDiagnosticScope({source}));
    const discovered=(await ledger.listWebTasks({source})).filter(row=>row.site?.adapter==='chatgpt');
    const recent=discovered.sort((a,b)=>b.createdAt-a.createdAt).slice(0,DOCUMENT_LIMIT);
    const selected=message.requestId;
    const ids=message.historyOnly===true?[selected]:Array.from(new Set([...(selected?[selected]:[]),...recent.map(row=>row.requestId)]));
    const records=[],uncertain=[];
    let broker;
    for(const requestId of ids){
      if(!diagnosticId(requestId))continue;
      let history=false,proof=await readRow(requestId,source,false);
      if(!proof&&requestId===selected&&!discovered.some(row=>row.requestId===requestId)){
        history=true;proof=await readRow(requestId,source,true);
      }
      if(!proof)continue;
      const row={requestId,...proof.row};
      broker??=await loadFoundation();
      try{
        const installedFinal=await assertInstall(broker,row);
        records.push({row,proof,history,installedFinal});
      }catch(error){
        if(error.code!=='E_BRIDGE_REVISION')throw error;
        uncertain.push(row);
      }
    }
    const previous=proofs.get(sender.documentId);
    const canRetain=previous&&previous.windowId===windowId&&sameSource(source,previous.source)&&previous.validUntil>clock();
    const requests=await Promise.all(records.map(async({row,history})=>{
      let authority=await readDiagnosticController({broker,row,sender,namespace,clock});
      const old=canRetain&&previous.requests.find(item=>item.requestId===row.requestId&&item.history===history);
      if(old?.resultId&&!authority.resultId&&authority.runState!=='conflict'&&authority.resultState!=='conflict'&&
        authority.resultState!=='unavailable'&&(!authority.runId||authority.runId===old.runId)&&
        row.diagnosticSubmission?.submitted!==false){
        try{
          previous.assertCurrent();
          const access=await diagnosticResultAccess(broker,sender,row.requestId,old.runId,old.resultId);
          if(access==='confirmed'||access==='readable')authority={...authority,runId:old.runId,runState:'confirmed',
            runCheckedAt:old.runCheckedAt,resultId:old.resultId,resultState:'confirmed',
            resultCheckedAt:old.resultCheckedAt,queryState:'unknown'};
        }catch{/* The original Result must have a current readable proof. */}
      }
      return {...projectDiagnosticRequest(row,authority),historical:history};
    }));
    const allowed=new Set(requests.map(row=>row.requestId));
    const hidden=[...discovered.filter(row=>!allowed.has(row.requestId)),...uncertain].flatMap(row=>row.diagnosticLink?[row.diagnosticLink]:[]);
    const visible=await diagnostics.read(source,records.map(record=>record.row),hidden);
    if(message.historyOnly===true)visible.events=visible.events.filter(event=>event.requestId===selected);
    const validUntil=Math.min(started+DIAGNOSTIC_PROOF_MS,scope.readExpiresAt,...records.map(item=>item.proof.readExpiresAt));
    const finals=records.flatMap(({proof,installedFinal})=>[proof.assertCurrent,installedFinal]);
    const assertCurrent=()=>{
      if(clock()>=validUntil)throw fail();
      sourceFinal();scope.assertCurrent();
      for(const final of finals)final();
    };
    await assertActive(sender,source,windowId);assertCurrent();
    for(const [key,proof] of proofs)if(proof.validUntil<=clock())proofs.delete(key);
    const fence=crypto.randomUUID();
    proofs.set(sender.documentId,{fence,source,windowId,validUntil,assertCurrent,
      requests:records.map(({row,history},index)=>({requestId:row.requestId,history,
        runId:requests[index].runId,runCheckedAt:requests[index].runCheckedAt,
        resultId:requests[index].resultId,resultCheckedAt:requests[index].resultCheckedAt}))});
    const coverage=visible.coverage;
    return {fence,validUntil,checkedAt:started,documentAlias:visible.documentAlias,
      coverage:coverage&&{observedAt:coverage.observedAt,collectorKey:coverage.collectorKey,sequence:coverage.sequence},
      events:visible.events,requests,targetUnavailable:!!selected&&!allowed.has(selected)};
  };
}
