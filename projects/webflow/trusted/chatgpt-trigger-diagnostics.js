import {installedKey,taskScriptId} from '../../../src/platform/tasks/contract.js';
import {validChatGPTBridgeSource} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {readChatGPTAccountScope} from '../../../src/native-agent/workspace-chatgpt.js';
import {digestUtf8} from '../../../src/platform/protocol.js';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';

// Compiled first-party observation only. This store owns no execution state.
export const DIAGNOSTIC_PROOF_MS=10000;
export const DIAGNOSTIC_EVENT_MS=24*60*60*1000;
export const DIAGNOSTIC_MAX_ENTRIES=5000;
export const DIAGNOSTIC_MAX_BYTES=4*1024*1024;
export const DIAGNOSTIC_MAX_AGE_MS=7*24*60*60*1000;
export const DIAGNOSTICS_META_KEY='webflow:diagnostics:meta:v1';
const DOCUMENT_LIMIT=50;
const id=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/iu;
export const diagnosticId=value=>typeof value==='string'&&id.test(value);
const uuidV4=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/iu;
const randomKey=value=>typeof value==='string'&&uuidV4.test(value);
const candidateKey=value=>typeof value==='string'&&/^[a-f0-9]{32}$/u.test(value);
const candidateAlias=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),value=>value.toString(16).padStart(2,'0')).join('');
const safeCodes=new Set([
  'E_CHAT_CREATE_PARAMS','E_CHAT_CREATE_TARGET','E_CHAT_CREATE_EDITOR','E_CHAT_CREATE_DRAFT','E_CHAT_CREATE_READBACK',
  'E_BRIDGE_CONTEXT','E_BRIDGE_SOURCE','E_BRIDGE_SCHEMA','E_BRIDGE_ANSWER','E_BRIDGE_INSTALL',
  'E_BRIDGE_REVISION','E_BRIDGE_REVOKED','E_BRIDGE_REPLAY','E_BRIDGE_LIMIT','E_BRIDGE_TIMEOUT',
  'E_WEBFLOW_COVERAGE_PENDING','E_BRIDGE_STORAGE','E_WORKFLOW_WITNESS','E_WEBFLOW_LISTENING_DISABLED',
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
  'E_DIAG_UNATTRIBUTABLE','E_BRIDGE_SUBMISSION_BLOCKED','E_HOST_RETIRE_TIMEOUT'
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
const scopeFingerprint=source=>digestUtf8(JSON.stringify([source.tabId,source.documentId,source.url]));
const uiStage={collector:'coverage'};
const uiStatus={baseline:'ready',interrupted:'unknown',pending:'pending-approval',blocked:'not-delivered',
  unwitnessed:'not-witnessed'};
const projectedStatuses=Object.fromEntries(Object.entries(stageStatus).map(([stage,statuses])=>
  [uiStage[stage]??stage,new Set([...statuses].map(status=>uiStatus[status]??status))]));
projectedStatuses.send.add('delivery-unknown');
projectedStatuses.reply.add('waiting-reply');
projectedStatuses.admission.add('admission-unknown');
projectedStatuses.ack.add('unconfirmed');
for(const code of Object.values(protocolReason))safeCodes.add(code);
const EXPORT_SCHEMA='webflow.diagnostics.export.v1';
export const DIAGNOSTIC_EXPORT_FIELDS=Object.freeze([
  'exportSchema','includedFields','checkedAt','producerEpoch','diagnosticsState','droppedCount',
  'completeness','partial','probe','coverage','events','requests'
]);
const safeHostAlias=url=>{
  try{return new URL(url).hostname||'unknown-host';}catch{return 'unknown-host';}
};
const eventSeverity=(status,code)=>{
  if(['rejected','not-delivered','unknown','delivery-unknown','admission-unknown','unconfirmed','blocked','conflict'].includes(status)||
    String(code||'').includes('UNKNOWN')||String(code||'').includes('FAILED'))return 'error';
  if(['interrupted','pending','pending-approval','duplicate','ignored','waiting','waiting-reply'].includes(status))return 'warn';
  return 'info';
};
const utf8Length=value=>new TextEncoder().encode(typeof value==='string'?value:JSON.stringify(value)).byteLength;

export function createChatGPTTriggerObservations({clock=Date.now,generateId=()=>crypto.randomUUID(),
  storage=null,loadFoundation=null,bootId=null,extensionVersion=null,
  maxEntries=DIAGNOSTIC_MAX_ENTRIES,maxBytes=DIAGNOSTIC_MAX_BYTES,maxAgeMs=DIAGNOSTIC_MAX_AGE_MS}={}){
  const documents=new Map();
  const producerId='webflow-diagnostics';
  const sessionBootId=typeof bootId==='string'&&bootId?bootId:generateId();
  let producerEpoch=storage||loadFoundation?0:1;
  let epochSequence=0,droppedCount=0,sequenceGaps=0,diagnosticsState='READY';
  let epochInitPromise=null;
  let generation=0;
  let clearedRounds=new Set();
  const persistent=Boolean(storage||typeof loadFoundation==='function');
  let writeQueue=Promise.resolve();

  const resolveStorage=async()=>{
    if(storage)return storage;
    if(typeof loadFoundation==='function')return (await loadFoundation())?.storage??null;
    return null;
  };
  const ensureEpoch=async()=>{
    if(epochInitPromise)return epochInitPromise;
    epochInitPromise=(async()=>{
      const db=await resolveStorage();
      if(!db){
        if(persistent)diagnosticsState='DEGRADED';
        if(!producerEpoch)producerEpoch=1;
        return producerEpoch;
      }
      try{
        await db.transaction(['diagnostics'],'readwrite',async tx=>{
          const meta=await tx.get('diagnostics',DIAGNOSTICS_META_KEY);
          producerEpoch=(Number.isSafeInteger(meta?.producerEpoch)&&meta.producerEpoch>=0?meta.producerEpoch:0)+1;
          clearedRounds=new Set(meta?.clearedRounds??[]);
          droppedCount=Number.isSafeInteger(meta?.droppedCount)&&meta.droppedCount>=0?meta.droppedCount:0;
          await tx.put('diagnostics',{tag:'diagnostics-meta-v1',producerEpoch,droppedCount,clearedRounds:[...clearedRounds],updatedAt:clock()},DIAGNOSTICS_META_KEY);
        });
      }catch{
        producerEpoch=0;
        diagnosticsState='DEGRADED';
        droppedCount++;
      }
      return producerEpoch;
    })();
    return epochInitPromise;
  };

  const persistEvent=record=>{
    if(!storage&&typeof loadFoundation!=='function')return;
    const op=writeQueue.then(async()=>{
      const epoch=await ensureEpoch();
      const db=await resolveStorage();
      if(!db)throw new Error('diagnostics unavailable');
      if(!epoch||clearedRounds.has(record.roundAlias))return;
      const now=clock();
      const stamped={...record,producerEpoch:epoch,sequence:++epochSequence,key:`evt:${String(epoch).padStart(8,'0')}:${String(epochSequence).padStart(8,'0')}`};
      try{
        await db.transaction(['diagnostics'],'readwrite',async tx=>{
          const meta=await tx.get('diagnostics',DIAGNOSTICS_META_KEY);
          if(meta?.producerEpoch!==epoch)return;
          await tx.put('diagnostics',stamped,stamped.key);
          const all=await tx.all('diagnostics');
          const events=all.filter(row=>row&&typeof row.key==='string'&&row.key.startsWith('evt:'));
          const expired=events.filter(row=>!Number.isSafeInteger(row.timestamp)||now-row.timestamp>=maxAgeMs);
          for(const row of expired){
            await tx.delete('diagnostics',row.key);
            droppedCount++;
          }
          const remaining=events.filter(row=>!expired.includes(row));
          let totalBytes=remaining.reduce((sum,row)=>sum+utf8Length(row),0);
          if(remaining.length>maxEntries||totalBytes>maxBytes){
            // Priority eviction: drop lower-severity 'info' then 'warn' oldest events before 'error' / UNKNOWN.
            const rank=row=>row.severity==='error'?2:row.severity==='warn'?1:0;
            remaining.sort((a,b)=>rank(a)-rank(b)||a.timestamp-b.timestamp||a.sequence-b.sequence);
            let liveCount=remaining.length;
            for(const victim of remaining){
              if(liveCount<=maxEntries&&totalBytes<=maxBytes)break;
              await tx.delete('diagnostics',victim.key);
              liveCount--;
              totalBytes-=utf8Length(victim);
              droppedCount++;
            }
          }
          await tx.put('diagnostics',{...meta,droppedCount,updatedAt:now},DIAGNOSTICS_META_KEY);
        });
      }catch{
        diagnosticsState='DEGRADED';
        droppedCount++;
      }
    });
    writeQueue=op.catch(()=>{diagnosticsState='DEGRADED';droppedCount++;});
  };

  const currentEvents=(document,now)=>document.events.filter(event=>event.time>now-DIAGNOSTIC_EVENT_MS);
  function append(document,scope,input,evidence,source){
    if(!Object.hasOwn(stageStatus,input.stage)||!stageStatus[input.stage].has(input.status))return;
    const now=clock();
    if(document.generation!==generation||clearedRounds.has(input.roundKey))return;
    const code=diagnosticCode(input.code);
    const roundAlias=randomKey(input.roundKey)?input.roundKey:undefined;
    const attemptKey=randomKey(input.attemptKey)?input.attemptKey:undefined;
    const stage=Object.hasOwn(uiStage,input.stage)?uiStage[input.stage]:input.stage;
    const status=input.status==='unknown'?({send:'delivery-unknown',admission:'admission-unknown',ack:'unconfirmed'}[input.stage]??'unknown'):
      input.stage==='reply'&&input.status==='waiting'?'waiting-reply':
      Object.hasOwn(uiStatus,input.status)?uiStatus[input.status]:input.status;
    const negativeWitness=stage==='reply'&&status==='not-witnessed';
    const coverageCheck=negativeWitness?{key:input.collectorKey,from:timestamp(input.coveredFrom),through:timestamp(input.observedAt)}:undefined;
    const seq=++document.sequence;
    if(document.lastSeq&&seq!==document.lastSeq+1)sequenceGaps++;
    document.lastSeq=seq;
    const severity=eventSeverity(status,code);
    const event={time:now,sequence:seq,stage,status,evidence,scope,coverageCheck,
      eventId:generateId(),
      correlationId:roundAlias||attemptKey||document.documentAlias,
      producerEpoch:producerEpoch||1,
      severity,
      duplicate:status==='duplicate'?input.duplicate:undefined,
      ...(code?{code}:{}),...(roundAlias?{roundAlias}:{}),...(attemptKey?{attemptKey}:{}),
      ...(stage==='match'&&status==='confirmed'?taskIdentity(input.match?.taskId,input.match?.taskVersion):{})};
    document.events=[...currentEvents(document,now),event].slice(-DOCUMENT_LIMIT);
    if(storage||typeof loadFoundation==='function'){
      void persistEvent({
        tag:'diagnostic-event-v1',
        eventId:event.eventId,
        correlationId:event.correlationId,
        scope,documentAlias:document.documentAlias,roundAlias,attemptKey,
        ...(status==='duplicate'&&diagnosticId(input.duplicate?.requestId)&&candidateKey(input.duplicate?.candidateAlias)?
          {duplicate:{requestId:input.duplicate.requestId,candidateAlias:input.duplicate.candidateAlias}}:{}),
        bootId:sessionBootId,
        producerId,
        timestamp:now,
        stage,
        status,
        severity,
        sourceOrigin:source?.url?safeHostAlias(source.url):'unknown',
        errorCode:code??null,
        errorMessage:code??null,
        payloadSummary:{stage,status,evidence,hasTask:Boolean(event.taskId),
          ...(event.taskId?{taskId:event.taskId,taskVersion:event.taskVersion}:{})},
        extensionVersion:typeof extensionVersion==='string'?extensionVersion:null,
        protocolVersion:1
      });
    }
  }
  // Native hashing can finish out of order. Sequence observations for one
  // document before assigning the sequence numbers used after a restart.
  const pendingScopes=new Map();
  async function writable(source){
    const ticket=generation;
    const now=clock(),key=documentKey(source);
    const previous=pendingScopes.get(key);
    const digest=scopeFingerprint(source);
    const ready=previous?Promise.all([previous,digest]).then(([,scope])=>scope):digest;
    const done=ready.then(()=>{},()=>{});
    pendingScopes.set(key,done);
    const scope=await ready.finally(()=>{if(pendingScopes.get(key)===done)pendingScopes.delete(key);});
    if(ticket!==generation)return {};
    for(const [oldKey,document] of documents){
      if(document.at<=now-DIAGNOSTIC_EVENT_MS)documents.delete(oldKey);
    }
    const document=documents.get(key)??{events:[],sequence:0,lastSeq:0,documentAlias:generateId(),scope,generation};
    if(document.scope!==scope){document.scope=scope;delete document.coverage;}
    document.at=now;
    documents.set(key,document);
    return {document,scope};
  }
  async function page(source,message){
    if(!fixedPageStages.has(message.stage))return {observed:false};
    const {document,scope}=await writable(source);
    if(!document||document.generation!==generation)return {observed:false};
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
        append(document,scope,message,'collector',source);
        document.coverage={...next,since:observedAt};
      }else if(contiguous&&message.status==='heartbeat'){
        document.coverage={...next,since:previous.since};
      }else if(previous?.collectorKey===next.collectorKey){
        delete document.coverage;
        append(document,scope,{...message,status:'interrupted'},'collector',source);
      }
      return {observed:true};
    }
    const mapping={blocked:['send','not-delivered'],attempted:['send','attempted'],
      acknowledged:['ack','confirmed'],'ack-rejected':['ack','rejected'],'ack-unknown':['ack','unknown']};
    const action=message.stage==='delivery'?mapping[message.status]:null;
    append(document,scope,action?{...message,stage:action[0],status:action[1]}:message,action?'bridge':'collector',source);
    return {observed:true};
  }
  async function receipt(source,message,stage,status,code,{duplicate,match,workflowRunId}={}){
    if(!randomKey(message.roundKey)||!randomKey(message.attemptKey))return;
    const {document,scope}=await writable(source);
    if(!document)return;
    append(document,scope,{roundKey:message.roundKey,attemptKey:message.attemptKey,stage,status,code,duplicate,match,workflowRunId},
      stage==='admission'?'ledger':'ingress',source);
  }
  function link(message){
    if(!randomKey(message.roundKey)||!randomKey(message.attemptKey))return undefined;
    return {roundKey:message.roundKey,attemptKey:message.attemptKey,candidateAlias:candidateAlias()};
  }
  async function read(source,rows,hiddenLinks=[]){
    const ticket=generation,expectedScope=await scopeFingerprint(source);
    const stored=persistent?await readPersisted():null;
    const document=documents.get(documentKey(source));
    const links=rows.filter(row=>randomKey(row.diagnosticLink?.attemptKey)&&candidateKey(row.diagnosticLink?.candidateAlias));
    const hiddenAttempts=new Set(hiddenLinks.map(link=>link.attemptKey));
    const hiddenRounds=new Set(hiddenLinks.map(link=>link.roundKey));
    // Never join by origin alone. Legacy rows lack a verifiable document binding.
    const scoped=stored?.events.filter(row=>row.scope===expectedScope)??[];
    const live=document?currentEvents(document,clock()).filter(event=>event.scope===expectedScope):[];
    const events=stored?scoped.flatMap(row=>restoreEvent(row,live)):live;
    if(ticket!==generation)throw Object.assign(new Error('诊断已清理'),{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
    for(const event of events)if(event.stage==='admission'&&['pending-approval','approved'].includes(event.status)&&
      !links.some(row=>row.diagnosticLink.attemptKey===event.attemptKey&&row.diagnosticLink.roundKey===event.roundAlias))
      hiddenRounds.add(event.roundAlias);
    const outEvents=events.flatMap(({attemptKey,scope,coverageCheck,duplicate,...event})=>{
      if(hiddenAttempts.has(attemptKey)||hiddenRounds.has(event.roundAlias))return [];
      if(coverageCheck){
        const proof=document?.coverage;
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
    });
    const coverage=document?.scope===expectedScope?document.coverage:undefined;
    const partial=stored?.events.some(row=>!row.scope)||scoped.length>events.length||droppedCount>0||sequenceGaps>0||diagnosticsState==='DEGRADED'||
      outEvents.some(e=>e.stage==='coverage'&&e.status==='unknown');
    return {documentAlias:document?.documentAlias??scoped.find(row=>randomKey(row.documentAlias))?.documentAlias,coverage,
      producerEpoch:producerEpoch||1,diagnosticsState,droppedCount,
      partial,completeness:partial?'PARTIAL':'COMPLETE',
      events:outEvents};
  }
  function restoreEvent(row,live){
    const {stage,status,eventId,correlationId,producerEpoch,sequence,roundAlias,attemptKey,duplicate}=row;
    const {evidence,taskId,taskVersion}=row.payloadSummary??{};
    if(!randomKey(eventId)||!randomKey(correlationId)||!randomKey(row.documentAlias)||
      (roundAlias!=null&&!randomKey(roundAlias))||(attemptKey!=null&&!randomKey(attemptKey))||
      !['bridge','collector','ledger','ingress'].includes(evidence)||
      !Object.hasOwn(projectedStatuses,stage)||!projectedStatuses[stage].has(status))return [];
    const current=live.find(item=>item.eventId===eventId);
    if(current)return [{...current,producerEpoch,sequence}];
    const expired=stage==='coverage'||status==='not-witnessed';
    const code=expired?'E_DIAG_COVERAGE_GAP':diagnosticCode(row.errorCode);
    return [{eventId,correlationId,producerEpoch,sequence,time:row.timestamp,stage,evidence,
      status:expired?'unknown':status,severity:eventSeverity(expired?'unknown':status,code),
      roundAlias,attemptKey,duplicate,code,
      ...(stage==='match'&&status==='confirmed'?taskIdentity(taskId,taskVersion):{})}];
  }
  async function readPersisted(){
    await writeQueue;
    try{
      const db=await resolveStorage();
      if(db)return await db.transaction(['diagnostics'],'readonly',async tx=>{
        const all=await tx.all('diagnostics');
        const meta=all.find(row=>row?.tag==='diagnostics-meta-v1');
        const now=clock();
        const records=all.filter(row=>row?.tag==='diagnostic-event-v1');
        const events=records.filter(row=>timestamp(row.timestamp)!==undefined&&now-row.timestamp<maxAgeMs)
          .sort((a,b)=>a.producerEpoch-b.producerEpoch||a.sequence-b.sequence);
        if(!producerEpoch)producerEpoch=meta?.producerEpoch??0;
        droppedCount=(meta?.droppedCount??0)+records.length-events.length;
        return {meta:{...meta,droppedCount,diagnosticsState},events};
      });
      if(persistent)diagnosticsState='DEGRADED';
    }catch{diagnosticsState='DEGRADED';}
    return {meta:{producerEpoch:producerEpoch||1,droppedCount,diagnosticsState},events:[]};
  }
  function clear(){
    generation++;
    const rounds=[...documents.values()].flatMap(doc=>doc.events.map(event=>event.roundAlias));
    documents.clear();
    const op=writeQueue.then(async()=>{
      let clearedEvents=0;
      const db=await resolveStorage();
      if(!db&&persistent)throw new Error('diagnostics unavailable');
      let nextEpoch=producerEpoch+1;
      const remember=keys=>{
        const unique=new Set([...keys,...rounds].filter(randomKey));
        return new Set([...unique].slice(-DIAGNOSTIC_MAX_ENTRIES));
      };
      let retired=remember(clearedRounds);
      if(db)await db.transaction(['diagnostics'],'readwrite',async tx=>{
        const meta=await tx.get('diagnostics',DIAGNOSTICS_META_KEY);
        nextEpoch=(meta?.producerEpoch??0)+1;
        for(const row of await tx.all('diagnostics')){
          if(row?.key?.startsWith('evt:')){
            rounds.push(row.roundAlias);
            await tx.delete('diagnostics',row.key);
            clearedEvents++;
          }
        }
        retired=remember(meta?.clearedRounds??[]);
        await tx.put('diagnostics',{tag:'diagnostics-meta-v1',producerEpoch:nextEpoch,
          clearedRounds:[...retired],droppedCount:0,updatedAt:clock()},DIAGNOSTICS_META_KEY);
      });
      clearedRounds=retired;
      producerEpoch=nextEpoch;
      epochInitPromise=Promise.resolve(nextEpoch);
      sequenceGaps=epochSequence=droppedCount=0;
      diagnosticsState='READY';
      return {cleared:true,clearedEvents,producerEpoch};
    });
    writeQueue=op.catch(()=>{diagnosticsState='DEGRADED';});
    return op;
  }
  function dropTab(tabId){
    for(const key of documents.keys())if(JSON.parse(key)[0]===tabId)documents.delete(key);
  }
  return Object.freeze({page,receipt,link,read,dropTab,readPersisted,clear,
    generation:()=>generation,
    flush:async()=>{await writeQueue;},
    status:()=>({producerEpoch:producerEpoch||1,diagnosticsState,droppedCount,
      partial:droppedCount>0||sequenceGaps>0||diagnosticsState==='DEGRADED',
      completeness:(droppedCount>0||sequenceGaps>0||diagnosticsState==='DEGRADED')?'PARTIAL':'COMPLETE'})});
}


// Only the ledger's per-request diagnostic projection may supply these fields.
// Never copy the frozen audience, event reference or receipt credentials.
function reviewReceipt(value){
  if(value===undefined)return {};
  if(!['PENDING_VERIFICATION','DISCLOSABLE','BLOCKED'].includes(value?.phase)||
    !Number.isSafeInteger(value.limited)||value.limited<0||!Array.isArray(value.deliveries))return {reviewFact:null};
  const reason=diagnosticCode(value.reason);
  const deliveries=value.deliveries.slice(0,16).filter(slot=>randomKey(slot?.key)&&
    ['PENDING','IN_FLIGHT','ACKED','UNKNOWN','BLOCKED'].includes(slot.state)).map(({key,state})=>({key,state}));
  return {reviewFact:{phase:value.phase,...(reason?{reason}:{}),limited:value.limited,deliveries}};
}

export function exportRedactedDiagnostics({snapshot=null,events=[],requests=[],checkedAt=Date.now()}={}){
  const safeEvents=(snapshot?.events??events).map(event=>({
    eventId:event.eventId??null,correlationId:event.correlationId??null,
    producerEpoch:event.producerEpoch??snapshot?.producerEpoch??1,
    time:event.time,sequence:event.sequence,stage:event.stage,status:event.status,
    severity:event.severity??eventSeverity(event.status,event.code),evidence:event.evidence,
    code:diagnosticCode(event.code)??null,roundAlias:event.roundAlias??null,
    candidateAlias:event.candidateAlias??null,requestId:diagnosticId(event.requestId)?event.requestId:null,
    taskId:event.taskId??null,taskVersion:event.taskVersion??null
  }));
  const safeRequests=(snapshot?.requests??requests).map(row=>({
    requestId:row.requestId,state:row.state,taskId:row.taskId??null,taskVersion:row.taskVersion??null,
    runId:row.runId??null,resultId:row.resultId??null,runState:row.runState??null,
    resultState:row.resultState??null,executionState:row.executionState??null,
    deliveryState:row.deliveryState??null,releaseState:row.releaseState??null,
    code:diagnosticCode(row.code)??null,historical:Boolean(row.historical),...reviewReceipt(row.reviewFact)
  }));
  const completeness=snapshot?.completeness??(snapshot?.partial?'PARTIAL':'COMPLETE');
  return Object.freeze({
    exportSchema:EXPORT_SCHEMA,
    includedFields:DIAGNOSTIC_EXPORT_FIELDS,
    checkedAt,
    producerEpoch:snapshot?.producerEpoch??1,
    diagnosticsState:snapshot?.diagnosticsState??'READY',
    droppedCount:snapshot?.droppedCount??0,
    completeness,
    partial:completeness==='PARTIAL',
    probe:snapshot?.probe?{state:snapshot.probe.state,checkedAt:snapshot.probe.checkedAt,
      sourceAlias:snapshot.probe.sourceAlias??'unknown',documentAlias:snapshot.probe.documentAlias??null,
      reason:diagnosticCode(snapshot.probe.reason)??null,coverage:snapshot.probe.coverage??'unknown',
      coverageThrough:snapshot.probe.coverageThrough??null,runtimeCurrent:snapshot.probe.runtimeCurrent}:null,
    coverage:snapshot?.coverage?{observedAt:timestamp(snapshot.coverage.observedAt),
      sequence:timestamp(snapshot.coverage.sequence)}:null,
    events:safeEvents,
    requests:safeRequests
  });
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
  settingsSender,assertSource,captureScope,readReviewFact,clock=Date.now}){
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
  return async function read(message,originalSender){
    const generation=diagnostics.generation?.();
    if(message.kind==='diagnostics.export'){
      const sender=await settingsSender(originalSender);
      const proof=proofs.get(sender.documentId);
      if(!proof)throw fail();
      const context={source:proof.source,windowId:proof.windowId};
      await read({...context,kind:'diagnostic-verify',fence:proof.fence},originalSender);
      const snapshot=await read({...context,kind:'diagnostic-read',requestId:proof.selected,historyOnly:proof.historyOnly},originalSender);
      await read({...context,kind:'diagnostic-verify',fence:snapshot.fence},originalSender);
      proof.assertCurrent();
      return exportRedactedDiagnostics({snapshot,checkedAt:clock()});
    }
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
      if(proof.accountScope&&proof.accountScope!==await readChatGPTAccountScope(api,source))throw fail();
      proof.assertCurrent();sourceFinal();
      if(clock()>=proof.validUntil)throw fail();
      return {validUntil:proof.validUntil};
    }
    const scope= requireProof(await ledger.readWebTaskDiagnosticScope({source}));
    const discovered=(await ledger.listWebTasks({source})).filter(row=>row.site?.adapter==='chatgpt');
    let accountScope;
    if(discovered.some(row=>row.invocation))accountScope=await readChatGPTAccountScope(api,source);
    const owned=row=>!row.invocation||accountScope&&row.invocation.accountScope===accountScope;
    const recent=discovered.filter(owned).sort((a,b)=>b.createdAt-a.createdAt).slice(0,DOCUMENT_LIMIT);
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
      if(row.invocation&&accountScope===undefined)accountScope=await readChatGPTAccountScope(api,source);
      if(!owned(row))continue;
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
    const requests=await Promise.all(records.map(async({row,history,proof,installedFinal})=>{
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
      let fact;
      if(readReviewFact&&row.reviewFact){
        sourceFinal();scope.assertCurrent();proof.assertCurrent();installedFinal();
        // A missing notification receipt is not a failure of the business request.
        try{fact=await readReviewFact(row.requestId)??null;}catch{fact=null;}
      }
      return {...projectDiagnosticRequest(row,authority),historical:history,...reviewReceipt(fact)};
    }));
    const allowed=new Set(requests.map(row=>row.requestId));
    const hidden=[...discovered.filter(row=>!allowed.has(row.requestId)),...uncertain].flatMap(row=>row.diagnosticLink?[row.diagnosticLink]:[]);
    const visible=await diagnostics.read(source,records.map(record=>record.row),hidden);
    if(message.historyOnly===true)visible.events=visible.events.filter(event=>event.requestId===selected);
    const validUntil=Math.min(started+DIAGNOSTIC_PROOF_MS,scope.readExpiresAt,...records.map(item=>item.proof.readExpiresAt));
    const finals=records.flatMap(({proof,installedFinal})=>[proof.assertCurrent,installedFinal]);
    const assertCurrent=()=>{
      if(clock()>=validUntil||generation!==diagnostics.generation?.())throw fail();
      sourceFinal();scope.assertCurrent();
      for(const final of finals)final();
    };
    await assertActive(sender,source,windowId);
    if(accountScope&&accountScope!==await readChatGPTAccountScope(api,source))throw fail();
    assertCurrent();
    for(const [key,proof] of proofs)if(proof.validUntil<=clock())proofs.delete(key);
    const fence=crypto.randomUUID();
    proofs.set(sender.documentId,{fence,source,windowId,validUntil,assertCurrent,selected,accountScope,historyOnly:message.historyOnly===true,
      requests:records.map(({row,history},index)=>({requestId:row.requestId,history,
        runId:requests[index].runId,runCheckedAt:requests[index].runCheckedAt,
        resultId:requests[index].resultId,resultCheckedAt:requests[index].resultCheckedAt}))});
    const coverage=visible.coverage;
    return {fence,validUntil,checkedAt:started,documentAlias:visible.documentAlias,
      producerEpoch:visible.producerEpoch,diagnosticsState:visible.diagnosticsState,
      droppedCount:visible.droppedCount,completeness:visible.completeness,partial:visible.partial,
      coverage:coverage&&{observedAt:coverage.observedAt,collectorKey:coverage.collectorKey,sequence:coverage.sequence},
      events:visible.events,requests,targetUnavailable:!!selected&&!allowed.has(selected)};
  };
}

// Detached R1.1 Diagnostics Host: runs in trusted SW outside web-task-ingress.js,
// enforcing __OPENDESK_BROWSER_EDITION__ ('developer') & ui.confirm before clearing.
export function createWebFlowDiagnosticsHost({api,ledger,loadFoundation,diagnostics,
  settingsSender,assertSource,captureScope=()=>()=>{},simulateChatGPT=null,
  developerDiagnostics=false,uiConfirm=null,clock=Date.now}={}){
  const reader=createChatGPTTriggerDiagnosticReader({api,ledger,loadFoundation,diagnostics,
    settingsSender,assertSource,captureScope,clock,
    readReviewFact:developerDiagnostics&&typeof ledger?.reviewFactDiagnostics==='function'?
      requestId=>ledger.reviewFactDiagnostics(requestId):undefined});
  const KINDS=new Set(['diagnostic-read','diagnostic-verify','diagnostic-simulate','diagnostics.export','diagnostics.clear']);
  const fail=(code,message)=>Object.assign(new Error(message),{code});
  return Object.freeze({
    accepts:message=>message?.protocol===WEB_TASK_PROTOCOL&&KINDS.has(message?.kind),
    async handle(message,sender){
      if(!message||message.protocol!==WEB_TASK_PROTOCOL||!KINDS.has(message.kind))
        throw fail('E_WEB_TASK_PROTOCOL','未知诊断操作');
      await settingsSender(sender);
      if(!developerDiagnostics)
        throw fail('E_WEBFLOW_DEVELOPER_REQUIRED','诊断功能仅在 Developer 版本可用');
      if(message.kind==='diagnostic-read'||message.kind==='diagnostic-verify')
        return reader(message,sender);
      if(message.kind==='diagnostic-simulate'){
        if(typeof message.input!=='string'||Object.keys(message).sort().join(',')!=='input,kind,protocol')
          throw fail('E_WEB_TASK_SCHEMA','模拟只接受一段 V2 输入文本');
        if(typeof simulateChatGPT!=='function')throw fail('E_WEB_TASK_UNKNOWN','诊断模拟适配器不可用');
        const preview=await simulateChatGPT(message.input);
        await settingsSender(sender);
        return preview;
      }
      if(message.kind==='diagnostics.export')return reader(message,sender);
      if(message.kind==='diagnostics.clear'){
        if(!diagnostics)throw fail('E_WEB_TASK_UNKNOWN','诊断存储未初始化');
        if(typeof uiConfirm==='function'){
          const answer=await uiConfirm({
            title:'清空诊断日志？',
            message:'仅删除本地 R1.1 诊断事件缓冲与缓存（diagnostics store），不会修改任务授权、运行记录或持久结果。',
            confirmLabel:'确认清空诊断',cancelLabel:'取消',tone:'danger'
          });
          if(answer?.action!=='confirm')return {cleared:false,reason:answer?.reason||'cancelled'};
        }else if(message.confirmedByUser!==true){
          throw fail('E_UI_CONFIRM_UNAVAILABLE','清空诊断需要可信 ui.confirm 用户确认');
        }
        await settingsSender(sender);
        return diagnostics.clear();
      }
      throw fail('E_WEB_TASK_PROTOCOL','未知诊断操作');
    }
  });
}
