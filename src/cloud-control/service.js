import {canonical,digest,invariant,newId} from '../platform/protocol.js';
import {requireLegacyTaskParams,validateTaskParams,verifyTaskPackage} from '../platform/tasks/contract.js';
import {assertRunTaskAuthorization} from '../platform/tasks/run-authorization.js';
import {requireGrant} from '../platform/target/index.js';
import {decodeValue} from '../platform/page-port/codec.js';
import {createCloudHistoryIndex} from './history-index.js';
import {isDurableCloudResult} from './durable-outcome.js';
import {digestCloudReceipt} from './receipt-digest.js';
const KV='frameworkKV',CONFIG='cloud:config',IDENTITY='cloud:executor',PREFIX='cloud:request:';
const nonempty=value=>typeof value==='string'&&value.length>0&&value.length<=512;
const finiteLease=value=>Number.isFinite(value)&&value>0;
const rowKey=row=>row.storageKey||PREFIX+row.requestId;
const requestBinding=row=>row.identity?.pairing?.pairingId&&row.assignment.pairingId?{binding:{...row.identity.pairing,jobId:row.identity.jobId,claimId:row.identity.claimId,assignmentId:row.identity.assignmentId,attemptEpoch:row.identity.attemptEpoch}}:{};
const pairingIdentity=c=>({providerId:c.providerId,executorId:c.executorId,pairingId:c.pairingId??null,pairingGeneration:c.pairingGeneration??0});
const hostingTarget=c=>({...pairingIdentity(c),executorId:c.executorId??null,
  url:c.url,grantId:c.grantId??null,enabled:c.enabled===true});
const legacyMapped=(row,c)=>!row.identity&&c?.legacyPairing&&canonical(pairingIdentity(c))===canonical(c.legacyPairing.pairing)&&row.namespace===c.legacyPairing.namespace&&row.grantId===c.legacyPairing.grantId&&row.assignment?.executorId===c.executorId&&c.legacyPairing.requestKeys.includes(rowKey(row));
const samePairing=(row,c)=>!!c&&(row.identity?canonical(pairingIdentity(c))===canonical(row.identity.pairing):legacyMapped(row,c)||!c.pairingId&&row.assignment?.executorId===c.executorId&&row.namespace===c.namespace);
const effectiveIdentity=(row,c)=>row.identity??{pairing:pairingIdentity(c),jobId:row.assignment.jobId,claimId:row.assignment.claimId,assignmentId:row.assignment.assignmentId,attemptEpoch:row.assignment.attemptEpoch??1};
// The claim envelope describes one Run. Reject incomplete orchestration
// metadata without interpreting arbitrary business parameters as controls.
const claimFields=new Set(['providerId','executorId','pairingId','pairingGeneration','assignmentId',
  'jobId','claimId','attemptEpoch','leaseUntil','controlProtocol','controlGeneration','previousAssignmentId','closure','task','params','target']);
const taskFields=new Set(['taskId','version','manifestHash','sourceHash']);
function assignmentIdentity(c,a){
  invariant(nonempty(a?.assignmentId)&&nonempty(a.jobId)&&a.executorId===c.executorId&&nonempty(a.claimId)&&finiteLease(a.leaseUntil),'E_ASSIGNMENT');
  invariant(!Object.hasOwn(a,'controlProtocol')||a.controlProtocol===2,'E_CONTROL_PROTOCOL');
  if(a.controlProtocol===2)invariant(nonempty(c.pairingId)&&nonempty(a.controlGeneration),'E_CONTROL_PROTOCOL');
  if(c.pairingId)invariant(a.providerId===c.providerId&&a.pairingId===c.pairingId&&a.pairingGeneration===c.pairingGeneration&&Number.isSafeInteger(a.attemptEpoch)&&a.attemptEpoch>0,'E_ASSIGNMENT');
  return {pairing:pairingIdentity(c),jobId:a.jobId,claimId:a.claimId,assignmentId:a.assignmentId,attemptEpoch:a.attemptEpoch??0};
}
// Only finite, non-sensitive startup categories cross the trusted status boundary.
const STARTUP_CODES=new Set(['E_SCHEMA','E_TASK','E_PERMISSION','E_REVISION','E_HASH',
  'E_VERIFICATION','E_BUILTIN_VERSION_UNAVAILABLE','E_BUILTIN_RESOURCE','E_BUILTIN_MANIFEST',
  'E_BUILTIN_HASH','E_TIMEOUT','E_REQUEST_CONFLICT','E_CLOUD_REVOKED',
  'E_CLOUD_FENCED','E_HOST_CLOSED','E_DOCUMENT_STALE','E_DOCUMENT_REPLACED','E_OWNER',
  'E_TARGET','E_LIMIT','E_VALUE_SERIALIZATION','E_WRITE_CONFLICT','E_TOOL_LOCK','E_TOOL_CHANGED',
  'E_CLOUD_STARTUP']);
function startupFailure(value){
  if(!value||!['resolve','admission'].includes(value.stage)||!Number.isSafeInteger(value.at)||value.at<0)return null;
  return {code:STARTUP_CODES.has(value.code)?value.code:'E_CLOUD_STARTUP',stage:value.stage,at:value.at};
}
const APPROVAL_FIELDS=['taskId','version','manifestHash','sourceHash','installationId','generation','siteOrigins','resultAllowed'];
function acceptedCloudTarget(target,origins){
 if(!target||typeof target!=='object'||Array.isArray(target)||Object.keys(target).some(k=>!['mode','url'].includes(k))||target.mode!=='owned'||typeof target.url!=='string'||target.url.length>8192)return false;
 try{const url=new URL(target.url);return (url.protocol==='http:'||url.protocol==='https:')&&url.href===target.url&&!url.username&&!url.password&&!url.hash&&origins.includes(url.origin);}catch{return false;}
}
function assertPermit(p,c,r){
  invariant(nonempty(p?.permitId)&&p.providerId===c?.providerId&&p.assignmentId===r.assignment.assignmentId&&p.runRef&&canonical(p.runRef)===canonical(r.runRef)&&finiteLease(p.leaseUntil),'E_PERMIT');
  if(c?.pairingId){const identity=effectiveIdentity(r,c),expected={...identity.pairing,attemptEpoch:identity.attemptEpoch,jobId:identity.jobId,claimId:identity.claimId};
    for(const [key,value]of Object.entries(expected))invariant(legacyMapped(r,c)&&!Object.hasOwn(p,key)||p[key]===value,'E_PERMIT');}
  if(r.assignment.controlProtocol===2)invariant(p.controlProtocol===2&&p.controlGeneration===r.assignment.controlGeneration,'E_CONTROL_PROTOCOL');
}
export function providerUrl(value,allowLoopback=false){
  const u=new URL(value);invariant(!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'&&
    (u.protocol==='https:'||allowLoopback&&u.origin==='http://127.0.0.1:43112'),'E_PROVIDER','HTTPS provider or explicitly approved fixed loopback required');return u.origin;
}
export function createCloudService({storage,api,clock={now:()=>Date.now()},assertHost,currentHost,resolveTask,emitToHost,fetcher=(...args)=>globalThis.fetch(...args)}){
  let online=false,reconciled=false,connectionState='offline',pullSession=null,wake=()=>{},close=()=>{},revocationEpoch=0,connectionEpoch=0;
  const deliveries=new Map();let remoteAssignments=[];
  // Ephemeral proofs cannot cross a transport incarnation or be reconstructed
  // from a persisted Journal for dispatch after restart.
  const controlProofEpochs=new WeakMap();
  function abortDeliveries(requestIds){for(const [abort,requestId]of deliveries)if(!requestIds||requestIds.has(requestId))abort.abort();}
  function invalidate(){revocationEpoch++;connectionEpoch++;pullSession=null;remoteAssignments=[];abortDeliveries();}
  const transportReady=()=>online&&(connectionState!=='pull-ready'||pullSession?.expiresAt>clock.now());
  const transaction=(mode,fn,names=[KV,'runs','commandJournal','results'])=>storage.transaction(names,mode,fn);
  const read=()=>transaction('readonly',tx=>tx.get(KV,CONFIG),[KV]);
  const history=createCloudHistoryIndex({storage,namespace:'tool:'+api.runtime.id});
  let historyReady=false,historyMigrationBlocked=null;
  async function siteAuthorization(config){
    const origins=[...new Set(config?.tasks?.flatMap(task=>task.manifest.siteOrigins)??[])];
    if(!origins.length)return 'none';
    const grants=await Promise.all(origins.map(async origin=>{try{await requireGrant(api,origin);return 'granted';}catch(error){return error.code==='E_PERMISSION'?'revoked':'unknown';}}));
    return grants.includes('revoked')?'revoked':grants.includes('unknown')?'unknown':'granted';
  }
  async function unknownOutcome(tx,run,operations){
    if(run?.state==='paused_unknown')return true;
    if(run?.state!=='interrupted')return false;
    return (operations??await tx.all('commandJournal')).some(operation=>operation.runId===run.runId&&
      ['controller-operation','controller-navigation'].includes(operation.tag)&&['dispatched','effect_unknown'].includes(operation.state));
  }
  async function slotFacts(tx,slot){
    if(!slot?.currentRunId)return {slotState:slot?.preview?'preview':'available',pendingResources:false};
    const run=await tx.get('runs',slot.currentRunId);
    if(!run)return {slotState:'unknown',pendingResources:true};
    const request=run.cloudRequestId?await tx.get(KV,run.cloudRequestKey||PREFIX+run.cloudRequestId):null;
    if(run.state==='paused_unknown'||run.state==='interrupted'&&request?.runId===run.runId&&request.state==='OUTCOME_UNKNOWN')return {slotState:'outcome-unknown',pendingResources:true};
    if(run.state==='stopping')return {slotState:'stopping',pendingResources:true};
    if(['preparing','running','settling'].includes(run.state))return {slotState:run.cloudRequestId?'cloud-running':'local-running',pendingResources:false};
    if(['completed','failed','stopped','interrupted'].includes(run.state)&&run.retirementState!=='released')return {slotState:'retirement-pending',pendingResources:true};
    return {slotState:'unknown',pendingResources:true};
  }
  // Existing credential authentication may name the original legacy pairing.
  // Adopt only its identity; old rows, bodies, leases and native facts stay intact.
  async function adoptPairing(before,auth,{isCurrent=()=>true}={}){
    invariant(auth.providerId===before.providerId&&auth.executorId===before.executorId&&nonempty(auth.pairingId)&&Number.isSafeInteger(auth.pairingGeneration)&&auth.pairingGeneration>0&&nonempty(auth.ticket)&&finiteLease(auth.expiresAt)&&auth.expiresAt>clock.now(),'E_PAIRING');
    if(Object.hasOwn(before,'pairingId')||Object.hasOwn(before,'pairingGeneration')){invariant(before.pairingId===auth.pairingId&&before.pairingGeneration===auth.pairingGeneration,'E_PAIRING');return before;}
    return transaction('readwrite',async tx=>{
      const current=await tx.get(KV,CONFIG),executor=await tx.get(KV,IDENTITY);
      invariant(isCurrent()&&auth.expiresAt>clock.now()&&current?.enabled&&!current.unpairing&&!current.revokedAt&&nonempty(current.grantId)&&nonempty(current.namespace)&&Array.isArray(current.tasks)&&executor===before.executorId&&canonical(current)===canonical(before),'E_CLOUD_FENCED');
      const requestKeys=[],seen=new Set();
      for(const row of await tx.all(KV))if(row?.tag==='cloud-request-v1'&&!row.identity&&row.namespace===current.namespace&&row.grantId===current.grantId){
        invariant(row.assignment?.executorId===executor&&row.requestId==='cloud:'+row.assignment.assignmentId&&nonempty(row.assignment.jobId)&&nonempty(row.assignment.claimId)&&finiteLease(row.assignment.leaseUntil)&&(!Object.hasOwn(row.assignment,'attemptEpoch')||row.assignment.attemptEpoch===1)&&(!row.storageKey||row.storageKey===PREFIX+row.requestId)&&!seen.has(row.requestId),'E_REQUEST_CONFLICT');
        seen.add(row.requestId);requestKeys.push(rowKey(row));
      }
      current.pairingId=auth.pairingId;current.pairingGeneration=auth.pairingGeneration;
      current.legacyPairing={pairing:pairingIdentity(current),namespace:current.namespace,grantId:current.grantId,requestKeys};
      await tx.put(KV,current,CONFIG);return current;
    },[KV]);
  }
  const rows=()=>transaction('readonly',async tx=>(await tx.all(KV)).filter(r=>r.tag==='cloud-request-v1'),[KV]);
  const findRequest=async(tx,requestId,c,runId)=>{
    if(!c)return undefined;
    const key=PREFIX+await digest({pairing:pairingIdentity(c),requestId});
    const candidates=[await tx.get(KV,key),await tx.get(KV,PREFIX+requestId)];
    const matches=candidates.filter(r=>r?.tag==='cloud-request-v1'&&r.requestId===requestId&&samePairing(r,c)&&(!runId||r.runId===runId));
    invariant(matches.length<=1,'E_REQUEST_CONFLICT');return matches[0];
  };
  const requestForRun=async(tx,run,c)=>{
    if(run.cloudRequestKey){
      const r=await tx.get(KV,run.cloudRequestKey);
      invariant(r?.tag==='cloud-request-v1'&&r.requestId===run.cloudRequestId&&samePairing(r,c)&&r.runId===run.runId,'E_CLOUD_FENCED');
      return r;
    }
    return findRequest(tx,run.cloudRequestId,c,run.runId);
  };
  async function post(config,path,body,{isCurrent=()=>true,timeoutMs=10000}={}){
    invariant(config?.credential,'E_PAIRING');
    invariant(isCurrent(),'E_CLOUD_REVOKED');const abort=new AbortController();if(path==='receipt')deliveries.set(abort,body.runRef?.requestId);
    try{const response=await fetcher(config.url+'/v1/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+config.credential},body:JSON.stringify(body),signal:AbortSignal.any([abort.signal,AbortSignal.timeout(timeoutMs)]),redirect:'error'});
      const value=await response.json();invariant(response.ok,value.error?.code||'E_PROVIDER',value.error?.message);return value;
    }finally{deliveries.delete(abort);}
  }
  async function scoped(sender,fn,mode='readonly'){
    const host=await assertHost(sender);return transaction(mode,async tx=>{await currentHost(tx,host,sender);return fn(tx,host);});
  }
  // The two-second dispatcher reads only connectivity and slot readiness.
  // The observer remains strictly ID-free; authenticated Host history may
  // expose a validated original Run pointer for explicit local result lookup.
  // Read original confirmation through a private durable pointer. Legacy
  // receipts remain readable without enumerating unrelated request bodies.
  async function lastRevocation(tx,namespace){
    const pointer=await tx.get(KV,'cloud:revocation-last:'+encodeURIComponent(namespace));
    if(pointer?.tag==='cloud-revocation-pointer-v1'&&pointer.namespace===namespace){
      const receipt=await tx.get(KV,'cloud:revocation:'+pointer.revocationId);
      if(receipt?.tag==='cloud-revocation-v1'&&receipt.namespace===namespace&&receipt.state==='confirmed')return receipt;
    }
    let latest=null;
    const consider=receipt=>{if(receipt?.tag==='cloud-revocation-v1'&&receipt.namespace===namespace&&receipt.state==='confirmed'&&(!latest||receipt.confirmedAt>latest.confirmedAt))latest=receipt;};
    if(typeof tx.keys==='function'){
      const keys=await tx.keys(KV,{prefix:'cloud:revocation:',limit:1000001});
      invariant(keys.length<=1000000,'E_LIMIT');
      for(const key of keys)consider(await tx.get(KV,key));
    }else for(const receipt of await tx.all(KV))consider(receipt);
    return latest;
  }
  async function cloudStatus(request={},sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).every(key=>['includeRequests','limit','offset'].includes(key))&&
      (request.includeRequests===undefined||typeof request.includeRequests==='boolean')&&
      (request.limit===undefined||Number.isSafeInteger(request.limit)&&request.limit>=1&&request.limit<=50)&&
      (request.offset===undefined||Number.isSafeInteger(request.offset)&&request.offset>=0&&request.offset<=1000000),'E_SCHEMA');
    const includeRequests=request.includeRequests!==false,limit=request.limit??5,offset=request.offset??0;
    const permissionConfig=await scoped(sender,tx=>tx.get(KV,CONFIG));
    const sites=await siteAuthorization(permissionConfig);
    // An authenticated actual Host activates the v2 KV key-range index.
    // The Observer RPC never creates or repairs it. The migration is atomic
    // and never changes the original Run, Result or request key.
    if(includeRequests&&storage.nativeCursorPaging&&!storage.readOnly&&!historyReady&&!historyMigrationBlocked){
      await scoped(sender,async()=>{});
      try{await history.ensure();historyReady=true;}
      catch(error){
        // Quota or an old incompatible database cannot make Cloud management
        // unusable. Continue read-only legacy history; never delete records
        // or repeatedly attempt migration on the two-second heartbeat.
        if(!['E_QUOTA','E_LIMIT','E_VERSION'].includes(error?.code))throw error;
        historyMigrationBlocked=error.code;
      }
    }
    return scoped(sender,async(tx,host)=>{
      const c=await tx.get(KV,CONFIG),slot=await tx.get('runs','@slot');
      const nativeSlot=await slotFacts(tx,slot);
      const revocation=!c&&includeRequests?await lastRevocation(tx,host.namespace):null;
      let total=null,nextOffset=null,projected=[],operations;
      if(includeRequests){
        const indexed=await history.page(tx,{limit,offset});
        let page;
        if(indexed){
          total=indexed.total;page=indexed.rows;
        }else{
          const requests=(await tx.all(KV)).filter(r=>r.tag==='cloud-request-v1'&&r.namespace===host.namespace)
            .sort((x,y)=>(y.createdAt??0)-(x.createdAt??0)||String(rowKey(y)).localeCompare(String(rowKey(x))));
          total=requests.length;page=requests.slice(offset,offset+limit);
        }
        nextOffset=offset+page.length<total?offset+page.length:null;
        for(const r of page){
          const run=r.runId?await tx.get('runs',r.runId):null;
          if(run?.state==='interrupted')operations??=await tx.all('commandJournal');
          const title=typeof r.task?.manifest?.title==='string'&&r.task.manifest.title.trim()?r.task.manifest.title.trim().slice(0,80):'历史任务';
          // The trusted Side Panel may link to the ORIGINAL Run. Never return
          // an unverified request-supplied runId or make this an observer field.
          const originalRunId=run?.tag==='controller-run'&&run.namespace===host.namespace&&
            run.runId===r.runId&&run.cloudRequestId===r.requestId&&
            (!run.cloudRequestKey||run.cloudRequestKey===rowKey(r))?run.runId:null;
          projected.push({requestId:r.requestId,requestKey:rowKey(r),jobId:r.identity?.jobId??r.assignment?.jobId??null,
            canStopThis:!!c?.enabled&&!c.unpairing&&r.grantId===c.grantId&&samePairing(r,c)&&
              !r.receipt&&!['finished','OUTCOME_UNKNOWN'].includes(r.state)&&
              !(r.state==='cancelled'&&r.remoteCancelConfirmed)&&
              !['completed','failed','stopped','interrupted','paused_unknown'].includes(run?.state),
            taskTitle:title,state:r.state,runState:run?.state??null,retirementState:run?.retirementState??null,reason:r.reason??null,outcomeUnknown:r.state==='OUTCOME_UNKNOWN'||await unknownOutcome(tx,run,operations),
            receipt:r.receipt?true:null,targetReady:!!run?.target&&run.retirementState!=='released',
            ...(startupFailure(r.startupFailure)?{startupFailure:startupFailure(r.startupFailure)}:{}),
            ...(originalRunId?{runId:originalRunId,resultId:run?.resultId??null}:{})});
        }
        projected.reverse(); // Existing Side Panel shows the newest sample first.
      }
      return {executorId:await tx.get(KV,IDENTITY),provider:c&&!c.unpairing?{url:c.url,providerId:c.providerId}:null,
        controlTarget:c&&!c.unpairing?hostingTarget(c):null,
        revocation:c?.unpairing?{state:'pending'}:revocation?{state:'confirmed'}:null,
        enabled:!!c?.enabled,remoteSuspension:c?.remoteSuspension??null,connection:connectionState,online:transportReady(),reconciled,hostReady:true,
        slotAvailable:nativeSlot.slotState==='available',...nativeSlot,
        siteAuthorization:canonical(c??null)===canonical(permissionConfig??null)?sites:'unknown',
        tasks:c?.tasks?.map(t=>({taskId:t.taskId,version:t.version,manifestHash:t.manifestHash,
          sourceHash:t.contentHash,installationId:t.installationId,generation:t.generation,
          siteOrigins:t.manifest.siteOrigins,resultAllowed:t.resultAllowed}))||[],
        requestTotal:total,requestPage:{offset,limit,nextOffset},requests:projected,
        historyIndexStatus:historyMigrationBlocked?'migration-blocked':historyReady?'indexed':'legacy'};
    });
  }
  // A read-only observer never receives executor/Host IDs, Task manifests,
  // grants, URLs, credentials, Run references, result bodies or error details.
  // The namespace is fixed by the extension; callers cannot select tenants.
  async function cloudObserve(request={}){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).every(k=>['limit','offset','state'].includes(k))&&
      (request.limit===undefined||Number.isSafeInteger(request.limit)&&request.limit>=1&&request.limit<=50)&&
      (request.offset===undefined||Number.isSafeInteger(request.offset)&&request.offset>=0&&request.offset<=1000000),'E_SCHEMA');
    const limit=request.limit??20,offset=request.offset??0;
    const allowed=new Set(['waiting','prepared','permitted','finished','cancelled','cancellation-pending','OUTCOME_UNKNOWN']);
    invariant(request.state===undefined||request.state==='all'||allowed.has(request.state),
      'E_SCHEMA','Unrecognized Cloud history filter');
    const allowedRuns=new Set(['preparing','running','stopping','settling','completed','failed','stopped','interrupted','paused_unknown']);
    return transaction('readonly',async tx=>{
      const config=await tx.get(KV,CONFIG),slot=await tx.get('runs','@slot');
      const namespace='tool:'+api.runtime.id;
      const indexed=await history.page(tx,{limit,offset,state:request.state??'all'});
      let total,matchingTotal,states,page;
      if(indexed){
        ({total,matchingTotal,states}=indexed);page=indexed.rows;
      }else{
        const allRequests=(await tx.all(KV)).filter(r=>r?.tag==='cloud-request-v1'&&r.namespace===namespace);
        states={waiting:0,prepared:0,permitted:0,finished:0,cancelled:0,
          'cancellation-pending':0,OUTCOME_UNKNOWN:0,other:0};
        for(const r of allRequests)states[allowed.has(r.state)?r.state:'other']++;
        const requests=request.state&&request.state!=='all'
          ?allRequests.filter(r=>r.state===request.state):allRequests;
        requests.sort((a,b)=>(b.createdAt??0)-(a.createdAt??0)||
          String(rowKey(b)).localeCompare(String(rowKey(a))));
        total=allRequests.length;matchingTotal=requests.length;
        page=requests.slice(offset,offset+limit);
      }
      const observerRows=[];
      for(const r of page){
        const run=r.runId?await tx.get('runs',r.runId):null;
        observerRows.push({state:allowed.has(r.state)?r.state:'other',
          runState:allowedRuns.has(run?.state)?run.state:null,
          retirementReleased:run?.retirementState==='released',
          receiptConfirmed:!!r.receipt&&r.delivery?.state==='confirmed',
          createdAt:Number.isSafeInteger(r.createdAt)&&r.createdAt>=0?r.createdAt:null});
      }
      return {schema:'opendesk.cloud-control.observer.v1',paired:!!config,
        enabled:config?.enabled===true,connection:connectionState,
        online,reconciled,hostReady:null,slotAvailable:!slot?.currentRunId&&!slot?.preview,
        approvedTasks:Math.min(config?.tasks?.length??0,32),requestTotal:total,
        matchingTotal,filter:request.state??'all',
        states,rows:observerRows,page:{offset,limit,nextOffset:offset+observerRows.length<matchingTotal?offset+observerRows.length:null}};
    },[KV,'runs']);
  }
  async function cloudPair(request,sender){
    await retryRevocation();
    invariant(Object.keys(request).every(k=>['url','providerId','pairingCode','allowLoopback'].includes(k)),'E_SCHEMA');
    const url=providerUrl(request.url,request.allowLoopback===true),host=await assertHost(sender);
    const executorId=await scoped(sender,async tx=>{invariant(!(await tx.get(KV,CONFIG)),'E_PAIRING','Unpair existing provider first');let id=await tx.get(KV,IDENTITY);if(!id){id=newId();await tx.put(KV,id,IDENTITY);}return id;},'readwrite');
    const response=await fetcher(url+'/v1/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({executorId,pairingCode:request.pairingCode}),signal:AbortSignal.timeout(10000),redirect:'error'}),pair=await response.json();
    invariant(response.ok&&pair.providerId===request.providerId&&pair.executorId===executorId&&nonempty(pair.credential)&&nonempty(pair.pairingId)&&Number.isSafeInteger(pair.pairingGeneration)&&pair.pairingGeneration>0,'E_PAIRING','Provider identity or pairing credential rejected');
    await scoped(sender,async tx=>{invariant(!(await tx.get(KV,CONFIG)),'E_PAIRING');await tx.put(KV,{url,providerId:pair.providerId,credential:pair.credential,executorId,pairingId:pair.pairingId,pairingGeneration:pair.pairingGeneration,namespace:host.namespace,enabled:false,tasks:[],pendingRequestId:null},CONFIG);},'readwrite');return cloudStatus({},sender);
  }
  async function cloudApprove(request,sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).length===1&&Object.hasOwn(request,'tasks')&&
      Array.isArray(request.tasks)&&request.tasks.length>0&&request.tasks.length<=32,'E_SCHEMA');
    const tasks=[],seen=new Set();for(const approval of request.tasks){
      invariant(approval&&typeof approval==='object'&&!Array.isArray(approval)&&
        Object.keys(approval).length===APPROVAL_FIELDS.length&&
        APPROVAL_FIELDS.every(k=>Object.hasOwn(approval,k))&&
        typeof approval.taskId==='string'&&approval.taskId.length>0&&
        typeof approval.version==='string'&&approval.version.length>0&&
        /^[a-f0-9]{64}$/.test(approval.manifestHash)&&
        /^[a-f0-9]{64}$/.test(approval.sourceHash)&&
        typeof approval.installationId==='string'&&approval.installationId.length>0&&
        Number.isSafeInteger(approval.generation)&&approval.generation>=0&&
        Array.isArray(approval.siteOrigins)&&approval.siteOrigins.every(origin=>typeof origin==='string')&&
        typeof approval.resultAllowed==='boolean'&&!seen.has(approval.taskId),'E_SCHEMA','Cloud approval must include immutable task identity');
      seen.add(approval.taskId);
      const installed=await resolveTask({taskId:approval.taskId},sender);
      requireLegacyTaskParams(installed.manifest);
      for(const [key,value] of [['version',installed.version],['manifestHash',installed.manifestHash],
        ['sourceHash',installed.contentHash],['installationId',installed.installationId],['generation',installed.generation]])
        invariant(approval[key]===value,'E_REVISION','Cloud approval pin no longer matches installed Task');
      invariant(canonical(approval.siteOrigins)===canonical(installed.manifest.siteOrigins),
        'E_REVISION','Task site origin approval changed');
      tasks.push({...installed,resultAllowed:approval.resultAllowed});
    }
    for(const t of tasks)for(const origin of t.manifest.siteOrigins)await requireGrant(api,origin);
    await scoped(sender,async(tx,host)=>{const c=await tx.get(KV,CONFIG);invariant(c&&!c.unpairing&&c.namespace===host.namespace&&!c.enabled,'E_PAIRING','Stop current hosting before changing approval');
      c.tasks=tasks;c.grantId=newId();c.claimId=null;c.pendingRequestId=null;delete c.advanceFrom;c.enabled=true;c.revokedAt=null;c.remoteSuspension=null;await tx.put(KV,c,CONFIG);},'readwrite');wake();return cloudStatus({},sender);
  }
  async function cloudRevokeResults(request,sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).every(k=>k==='taskId')&&nonempty(request.taskId),'E_SCHEMA');
    const requestIds=new Set();
    const revoked=await scoped(sender,async(tx,host)=>{
      const c=await tx.get(KV,CONFIG);
      invariant(c?.enabled&&!c.unpairing&&c.namespace===host.namespace,'E_CLOUD_REVOKED');
      const task=c.tasks.find(row=>row.taskId===request.taskId);
      invariant(task,'E_TASK');
      task.resultAllowed=false;await tx.put(KV,c,CONFIG);
      let rowsChanged=0,runsChanged=0,receiptsPreserved=0;
      for(const row of await tx.all(KV)){
        if(row?.tag!=='cloud-request-v1'||row.namespace!==host.namespace||row.grantId!==c.grantId||
          !samePairing(row,c)||row.task?.taskId!==request.taskId)continue;
        row.task.resultAllowed=false;rowsChanged++;requestIds.add(row.requestId);
        if(row.delivery?.state==='pending'&&!row.receipt)row.delivery={...row.delivery,state:'aborted',reason:'E_CLOUD_REVOKED'};
        if(row.receipt)receiptsPreserved++;
        if(row.runId){
          const run=await tx.get('runs',row.runId);
          if(run?.tag==='controller-run'&&run.cloudRequestId===row.requestId&&!run.resultDeliveryRevoked){
            run.resultDeliveryRevoked=true;runsChanged++;await tx.put('runs',run,run.runId);
          }
        }
        await history.put(tx,row);
      }
      return {revoked:true,taskId:request.taskId,resultAllowed:false,rowsChanged,runsChanged,receiptsPreserved};
    },'readwrite');
    abortDeliveries(requestIds);wake();
    return revoked;
  }
  async function cloudCancelRequest(request,sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).length===2&&typeof request.requestId==='string'&&
      request.requestId.startsWith('cloud:')&&typeof request.requestKey==='string'&&
      request.requestKey.startsWith(PREFIX),'E_SCHEMA');
    const pinned=await scoped(sender,async(tx,host)=>{
      const c=await tx.get(KV,CONFIG);
      invariant(c?.enabled&&!c.unpairing&&c.namespace===host.namespace,'E_CLOUD_REVOKED');
      const r=await tx.get(KV,request.requestKey);
      invariant(r?.tag==='cloud-request-v1'&&r.namespace===host.namespace&&
        r.requestId===request.requestId&&rowKey(r)===request.requestKey&&
        r.grantId===c.grantId&&samePairing(r,c),'E_CLOUD_FENCED');
      const run=r.runId?await tx.get('runs',r.runId):null;
      if(run)invariant(run.tag==='controller-run'&&run.namespace===host.namespace&&
        run.cloudRequestId===r.requestId&&run.runId===r.runId&&
        (!run.cloudRequestKey||run.cloudRequestKey===rowKey(r)),'E_CLOUD_FENCED');
      const result=run?.resultId?await tx.get('results',run.resultId):null;
      const savedResult=result?.tag==='controller-result'&&result.runId===run?.runId&&
        result.resultId===run?.resultId&&result.namespace===host.namespace;
      if(r.state==='finished'||r.receipt||savedResult&&
        ['completed','failed','stopped','interrupted'].includes(run.state))
        return {alreadyFinished:true,requestId:r.requestId,runId:r.runId??null,
          state:run?.state??r.state};
      if(r.state==='OUTCOME_UNKNOWN'||run?.state==='paused_unknown')
        return {outcomeUnknown:true,requestId:r.requestId,runId:r.runId??null,
          state:'OUTCOME_UNKNOWN'};
      if(!r.cancelRequestedAt){r.cancelRequestedAt=clock.now();await history.put(tx,r);}
      return {row:r,config:c};
    },'readwrite');
    if(pinned.alreadyFinished)return {...pinned,stopRequested:false,providerConfirmed:false};
    if(pinned.outcomeUnknown)return {...pinned,stopRequested:false,providerConfirmed:false};
    // Fence the exact durable request/Run first. The existing registered
    // RunHost receives controller-fenced; no draft stop authority is widened.
    await fence(pinned.row,'E_CLOUD_CANCELLED');
    let providerConfirmed=false,remoteAlreadyFinished=false;
    try{
      const ack=await post(pinned.config,'cancel',{
        assignmentId:pinned.row.assignment.assignmentId,...requestBinding(pinned.row)});
      remoteAlreadyFinished=ack.alreadyFinished===true;
      providerConfirmed=ack.cancelled===true||remoteAlreadyFinished;
    }catch{/* Persisted intent is retried through normal reconciliation. */}
    return scoped(sender,async tx=>{
      const row=await tx.get(KV,rowKey(pinned.row));
      if(providerConfirmed&&row?.cancelRequestedAt&&!row.remoteCancelConfirmed){
        row.remoteCancelConfirmed=true;await history.put(tx,row);
      }
      const run=row?.runId?await tx.get('runs',row.runId):null;
      return {requestId:pinned.row.requestId,runId:row?.runId??null,
        state:row?.state??'OUTCOME_UNKNOWN',runState:run?.state??null,
        stopRequested:true,providerConfirmed:row?.remoteCancelConfirmed===true,
        outcomeUnknown:row?.state==='OUTCOME_UNKNOWN',alreadyFinished:remoteAlreadyFinished};
    },'readwrite');
  }
  async function fence(request,reason){
    const result=await transaction('readwrite',async tx=>{const r=await tx.get(KV,rowKey(request));if(!r)return;const run=r.runId&&await tx.get('runs',r.runId);
      // A saved interrupted Result does not resolve a dispatched native effect.
      if(r.state==='OUTCOME_UNKNOWN'||await unknownOutcome(tx,run)){
        r.state='OUTCOME_UNKNOWN';r.reason='E_EFFECT_UNKNOWN';
        await history.put(tx,r);return null;
      }
      // A real terminal Result + released original Run stays settled even if
      // the Provider receipt acknowledgement was lost or the lease expired.
      const durableResult=run?.retirementState==='released'&&run.resultId?
        await tx.get('results',run.resultId):null;
      if(isDurableCloudResult(r,run,durableResult)){
        if(r.state!=='finished'||run.state==='completed'&&r.reason==='E_CLOUD_CANCELLED'){
          r.state='finished';
          if(run.state==='completed'&&r.reason==='E_CLOUD_CANCELLED')delete r.reason;
          await history.put(tx,r);
        }
        return null;
      }
      // Legacy acknowledged history also remains immutable if its old Result
      // record cannot be inspected. Never infer completion from a slot alone.
      if(r.receipt&&run?.retirementState==='released'&&
        (r.state==='finished'||r.delivery?.state==='confirmed'))return null;
      r.reason=reason;
      if(!run){
        // An admitted Run may have performed native side effects even when
        // its durable row is absent. Never mislabel it as an unused claim.
        r.state=r.runId?'OUTCOME_UNKNOWN':'cancelled';
        if(r.runId)r.reason='E_EFFECT_UNKNOWN';
        await history.put(tx,r);return;
      }
      // A run already stopping has an original durable cancellation fence.
      // Repeated cloudStop/reconnect notifications must not advance its owner
      // epoch or cancellation sequence and invalidate its pending settlement.
      const newlyFenced=['preparing','running'].includes(run.state)&&!run.cancelSeq;
      if(newlyFenced){run.cancelSeq++;run.ownerEpoch++;run.runRevision++;run.eventSeq++;run.state='stopping';run.terminalReason=reason;await tx.put('runs',run,run.runId);const k='controller-pin:'+run.runId,l=await tx.get('commandJournal',k);if(l)await tx.put('commandJournal',{...l,state:run.state,cancelSeq:run.cancelSeq},k);}
      // Released alone does not prove outcome: only the matching original
      // durable Result above can establish the terminal finished state.
      if(run.retirementState==='released'||run.state==='paused_unknown'||r.state==='OUTCOME_UNKNOWN'){
        r.state='OUTCOME_UNKNOWN';r.reason='E_EFFECT_UNKNOWN';
      }else r.state='cancellation-pending';
      await history.put(tx,r);
      return newlyFenced?run:null;});
    if(result)await emitToHost(result.registrationId,{type:'controller-fenced',runId:result.runId,reasonCode:reason});
  }
  async function stopHosting(request,sender,{unpair=false}={}){
    // A hosting stop revokes only its current, authenticated grant. Historical
    // assignments from retired providers/approval generations are immutable
    // evidence and must never be rewritten or have unrelated hosts fenced.
    const scope=await scoped(sender,async(tx,host)=>{
      const c=await tx.get(KV,CONFIG);
      if(request?.expectedTarget!==undefined)
        invariant(c&&!c.unpairing&&canonical(hostingTarget(c))===canonical(request.expectedTarget),'E_CLOUD_FENCED');
      if(!c)return null;
      invariant(c.namespace===host.namespace,'E_CLOUD_FENCED');
      const owned={namespace:host.namespace,grantId:c.grantId,config:c};
      c.enabled=false;c.revokedAt=clock.now();c.claimId=null;c.pendingRequestId=null;delete c.advanceFrom;
      c.remoteSuspension=c.grantId?'pending':null;
      if(unpair)c.unpairing??={revocationId:newId(),state:'pending',requestedAt:clock.now()};
      await tx.put(KV,c,CONFIG);
      return owned;
    },'readwrite');
    invalidate();close();
    if(scope?.grantId)for(const r of await rows()){
      if(r.namespace===scope.namespace&&r.grantId===scope.grantId&&samePairing(r,scope.config))
        await fence(r,'E_CLOUD_REVOKED');
    }
    if(!unpair&&scope?.grantId)await retrySuspension(scope.config);
  }
  let suspensionAttempt;
  async function retrySuspension(config){
    const c=config??await read();
    if(!c?.grantId||c.enabled||c.unpairing||c.remoteSuspension!=='pending')return;
    const target=hostingTarget(c),key=canonical(target);
    if(suspensionAttempt?.key===key)return suspensionAttempt.promise;
    const attempt={key,promise:null};
    suspensionAttempt=attempt;
    attempt.promise=(async()=>{
      try{
        const acknowledgement=await post(c,'suspend',{grantId:c.grantId},{timeoutMs:1800});
        if(acknowledgement.suspended!==true||acknowledgement.grantId!==c.grantId)return;
        await transaction('readwrite',async tx=>{
          const current=await tx.get(KV,CONFIG);
          if(!current||current.unpairing||current.remoteSuspension!=='pending'||
            canonical(hostingTarget(current))!==key||current.namespace!==c.namespace)return;
          current.remoteSuspension='confirmed';
          await tx.put(KV,current,CONFIG);
        },[KV]);
      }catch{}
    })().finally(()=>{if(suspensionAttempt===attempt)suspensionAttempt=null;});
    return attempt.promise;
  }
  async function cloudStop(request,sender){
    await stopHosting(request,sender);
    return cloudStatus({},sender);
  }
  let revocationPromise;
  async function retryRevocation(){
    if(revocationPromise)return revocationPromise;
    revocationPromise=(async()=>{
      const c=await read();if(!c?.unpairing)return;
      try{
        const body={revocationId:c.unpairing.revocationId,...(c.pairingId?{pairingId:c.pairingId,pairingGeneration:c.pairingGeneration}:{})};
        const receipt=await post(c,'revoke',body);
        invariant(receipt.revoked===true&&receipt.providerId===c.providerId&&receipt.revocationId===body.revocationId&&nonempty(receipt.pairingId)&&Number.isSafeInteger(receipt.pairingGeneration)&&(!c.pairingId||receipt.pairingId===c.pairingId&&receipt.pairingGeneration===c.pairingGeneration),'E_REVOCATION');
        await transaction('readwrite',async tx=>{
          const current=await tx.get(KV,CONFIG);if(current?.unpairing?.revocationId!==body.revocationId)return;
          await tx.put(KV,{tag:'cloud-revocation-v1',namespace:c.namespace,...receipt,state:'confirmed',confirmedAt:clock.now()},'cloud:revocation:'+body.revocationId);
          await tx.put(KV,{tag:'cloud-revocation-pointer-v1',namespace:c.namespace,revocationId:body.revocationId},'cloud:revocation-last:'+encodeURIComponent(c.namespace));
          await tx.delete(KV,CONFIG);
        },[KV]);
      }catch(error){
        await transaction('readwrite',async tx=>{const current=await tx.get(KV,CONFIG);if(current?.unpairing?.revocationId!==c.unpairing.revocationId)return;current.unpairing.lastError=/^E_[A-Z0-9_]+$/.test(error?.code)?error.code:'E_PROVIDER_OFFLINE';await tx.put(KV,current,CONFIG);},[KV]);
      }
    })().finally(()=>{revocationPromise=null;});return revocationPromise;
  }
  async function cloudUnpair(request,sender){
    await stopHosting(request,sender,{unpair:true});
    await retryRevocation();wake();return cloudStatus({},sender);
  }
  let nextPromise;
  // External-client management is exclusively a real Side Panel Host RPC.
  // Admin credentials remain on the Provider machine; issued client tokens
  // exist only in the one-time response and are never written to Browser KV.
  async function cloudClients(request={},sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).every(k=>['offset','limit'].includes(k))&&
      (request.offset===undefined||Number.isSafeInteger(request.offset)&&request.offset>=0)&&
      (request.limit===undefined||Number.isSafeInteger(request.limit)&&
        request.limit>=1&&request.limit<=50),'E_SCHEMA');
    const config=await scoped(sender,tx=>tx.get(KV,CONFIG));
    invariant(config?.credential,'E_PAIRING');
    return post(config,'client-list',request);
  }
  async function cloudClientGrant(request,sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).length===3&&
      typeof request.taskId==='string'&&request.taskId.length>0&&
      typeof request.label==='string'&&request.label.trim().length>0&&
      request.label.trim().length<=60&&
      !/[\x00-\x1f\x7f]/.test(request.label)&&
      typeof request.allowResult==='boolean','E_SCHEMA');
    const task=await resolveTask({taskId:request.taskId},sender);
    const chosen=await scoped(sender,async tx=>{
      const c=await tx.get(KV,CONFIG);
      invariant(c?.enabled&&!c.revokedAt&&c.grantId&&c.credential,'E_CLOUD_REVOKED');
      const approved=c.tasks?.find(t=>t.taskId===request.taskId&&
        t.version===task.version&&t.manifestHash===task.manifestHash&&
        t.contentHash===task.contentHash&&t.installationId===task.installationId&&
        t.generation===task.generation);
      invariant(approved&&(!request.allowResult||approved.resultAllowed===true),'E_CLIENT_SCOPE');
      return {config:structuredClone(c),pin:{
        taskId:approved.taskId,version:approved.version,
        manifestHash:approved.manifestHash,sourceHash:approved.contentHash
      }};
    });
    const epoch=revocationEpoch;
    const result=await post(chosen.config,'client-grant',{
      grantId:chosen.config.grantId,tasks:[chosen.pin],
      allowResult:request.allowResult,label:request.label.trim()
    },{isCurrent:()=>epoch===revocationEpoch});
    const active=await scoped(sender,async tx=>{
      const c=await tx.get(KV,CONFIG);
      return c?.enabled&&c.grantId===chosen.config.grantId&&epoch===revocationEpoch;
    });
    invariant(active,'E_CLOUD_REVOKED');
    return result;
  }
  async function cloudClientRevoke(request,sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).length===1&&
      /^[a-f0-9-]{36}$/i.test(request.clientId),'E_SCHEMA');
    const config=await scoped(sender,tx=>tx.get(KV,CONFIG));
    invariant(config?.credential,'E_PAIRING');
    return post(config,'client-revoke',{clientId:request.clientId});
  }
  // Passive, exact-source program delivery. Only the trusted Side Panel
  // can request these; this path never admits a Run or authorizes capabilities.
  async function programConfig(sender){
    const c=await scoped(sender,tx=>tx.get(KV,CONFIG));
    invariant(c?.credential&&!c.unpairing,'E_PAIRING');
    return c;
  }
  async function assertProgramPairing(c){
    const fresh=await read();
    invariant(fresh?.credential===c.credential&&!fresh.unpairing&&
      canonical(pairingIdentity(fresh))===canonical(pairingIdentity(c)),
      'E_CLOUD_REVOKED');
  }
  async function cloudProgramInbox(request={},sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      !Object.keys(request).length,'E_SCHEMA');
    const c=await programConfig(sender);
    const answer=await post(c,'program-inbox',{});
    await assertProgramPairing(c);
    invariant(Array.isArray(answer?.programs)&&answer.programs.length<=16,'E_PROVIDER');
    return {programs:answer.programs.map(row=>{
      invariant(typeof row.deliveryId==='string'&&/^[a-f0-9-]{36}$/i.test(row.deliveryId)&&
        typeof row.taskId==='string'&&typeof row.version==='string'&&
        /^[a-f0-9]{64}$/.test(row.manifestHash)&&/^[a-f0-9]{64}$/.test(row.sourceHash)&&
        typeof row.title==='string'&&row.title.length<=100&&
        Array.isArray(row.siteOrigins)&&row.siteOrigins.length===1,'E_PROVIDER');
      return {deliveryId:row.deliveryId,taskId:row.taskId,version:row.version,
        manifestHash:row.manifestHash,sourceHash:row.sourceHash,
        title:row.title,siteOrigins:structuredClone(row.siteOrigins)};
    })};
  }
  async function cloudProgramFetch(request,sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).length===1&&
      /^[a-f0-9-]{36}$/i.test(request.deliveryId),'E_SCHEMA');
    const c=await programConfig(sender);
    const answer=await post(c,'program-fetch',{deliveryId:request.deliveryId});
    await assertProgramPairing(c);
    invariant(answer?.deliveryId===request.deliveryId,'E_DELIVERY');
    const pkg=await verifyTaskPackage(answer.package);
    requireLegacyTaskParams(pkg.manifest);
    return {deliveryId:request.deliveryId,package:pkg};
  }
  async function cloudProgramReceived(request,sender){
    invariant(request&&typeof request==='object'&&!Array.isArray(request)&&
      Object.keys(request).length===2&&/^[a-f0-9-]{36}$/i.test(request.deliveryId)&&
      /^[a-f0-9]{64}$/.test(request.manifestHash),'E_SCHEMA');
    const c=await programConfig(sender);
    const answer=await post(c,'program-received',request);
    await assertProgramPairing(c);
    invariant(answer?.received===true&&answer.deliveryId===request.deliveryId,'E_DELIVERY');
    return {received:true};
  }
  async function verifyClosure(tx,c,row,proof){
    const {task,params,target,closure,...original}=row.assignment;
    invariant(c.pairingId&&row.grantId===c.grantId&&samePairing(row,c)&&row.namespace===c.namespace&&
      row.requestId==='cloud:'+original.assignmentId&&canonical(assignmentIdentity(c,original))===canonical(row.identity)&&
      proof?.kind==='closed-unstarted'&&proof.grantId===c.grantId&&canonical(proof.assignment)===canonical(original)&&
      Number.isSafeInteger(proof.nextEpoch)&&proof.nextEpoch===original.attemptEpoch+1&&
      Number.isFinite(proof.closedAt)&&proof.closedAt<original.leaseUntil&&proof.claimDigest===row.claimDigest&&
      /^[a-f0-9]{64}$/.test(row.claimDigest)&&
      proof.jobDigest===await digest({jobId:original.jobId,grantId:c.grantId,task,params,target})&&
      row.digest===await digest({identity:row.identity,task,params:row.params,target}),'E_ATTEMPT');
    invariant(!row.runId&&!row.runRef&&!row.permit&&!row.receipt&&!row.cancelRequestedAt&&!row.delivery&&
      !await tx.get('commandJournal','cloud-start:'+row.requestId),'E_EFFECT_UNKNOWN');
  }
  async function archiveClosed(tx,c,row,remote){
    const config=await tx.get(KV,CONFIG),stored=await tx.get(KV,rowKey(row));
    invariant(config?.enabled&&config.grantId===c.grantId&&stored?.state==='waiting'&&
      !remote.runRef&&!remote.permit&&!remote.receipt&&!remote.cancelled&&remote.leaseUntil>clock.now()&&
      remote.leaseUntil===stored.assignment.leaseUntil&&config.pendingRequestId===stored.requestId&&
      !config.claimId&&!config.advanceFrom,'E_CLOUD_FENCED');
    await verifyClosure(tx,config,stored,remote.closed);
    stored.state='cancelled';stored.reason='E_ATTEMPT_CLOSED';stored.closed=remote.closed;
    config.pendingRequestId=null;config.advanceFrom=stored.assignment.assignmentId;
    await history.put(tx,stored);await tx.put(KV,config,CONFIG);
  }
  function assertUnstarted(a){
    invariant(Object.keys(a).every(key=>claimFields.has(key))&&
      (!a.task||Object.keys(a.task).every(key=>taskFields.has(key))),'E_ASSIGNMENT');
    const advanced=Number.isSafeInteger(a.attemptEpoch)&&a.attemptEpoch>1;
    if(advanced){
      invariant(nonempty(a.previousAssignmentId)&&a.closure?.assignment?.assignmentId===a.previousAssignmentId&&
        a.closure.nextEpoch===a.attemptEpoch&&a.closure.assignment.claimId!==a.claimId&&
        a.previousAssignmentId!==a.assignmentId,'E_ASSIGNMENT');
    }else invariant((!Object.hasOwn(a,'attemptEpoch')||a.attemptEpoch===1)&&
      !Object.hasOwn(a,'closure')&&!Object.hasOwn(a,'previousAssignmentId'),'E_ASSIGNMENT');
    let witnessed=false;
    for(const remote of remoteAssignments){
      if(remote.assignmentId===a.assignmentId){
        invariant(!remote.runRef&&!remote.permit&&!remote.receipt&&!remote.closed,'E_RUN_REF');
        if(advanced)witnessed=!!remote.closure&&canonical(remote.closure)===canonical(a.closure);
        invariant(!remote.cancelled&&(!remote.jobId||remote.jobId===a.jobId)&&
          (!remote.claimId||remote.claimId===a.claimId)&&
          (remote.attemptEpoch===undefined||remote.attemptEpoch===(a.attemptEpoch??1)),'E_CLOUD_FENCED');
      }else if(advanced&&remote.assignmentId===a.previousAssignmentId){
        invariant(remote.closed&&!remote.cancelled&&!remote.runRef&&!remote.permit&&!remote.receipt&&
          canonical(remote.closed)===canonical(a.closure),'E_ATTEMPT');
        witnessed=true;
      }else invariant(!remote.jobId||remote.jobId!==a.jobId,'E_REQUEST_CONFLICT');
    }
    invariant(!advanced||witnessed,'E_ATTEMPT');
  }
  async function* requestPages(tx){
    if(typeof tx.scanEntries!=='function'){
      yield await tx.all(KV);
      return;
    }
    const limit=128;
    let afterKey;
    for(;;){
      const page=await tx.scanEntries(KV,{prefix:PREFIX,afterKey,limit});
      yield page.map(entry=>entry.value);
      if(page.length<limit)return;
      afterKey=page.at(-1).key;
    }
  }
  async function assertExclusiveJob(tx,c,a,prior){
    invariant(!prior||!prior.runRef&&!prior.permit&&!prior.receipt&&!prior.cancelRequestedAt,'E_CLOUD_FENCED');
    const historyIds=new Set();
    let successor=a;
    while(successor.previousAssignmentId){
      const old=await findRequest(tx,'cloud:'+successor.previousAssignmentId,c);
      invariant(old?.state==='cancelled'&&old.reason==='E_ATTEMPT_CLOSED'&&old.closed&&
        canonical(old.closed)===canonical(successor.closure)&&!historyIds.has(rowKey(old))&&
        old.closed.nextEpoch===successor.attemptEpoch&&old.assignment.jobId===successor.jobId&&
        old.assignment.controlProtocol===successor.controlProtocol&&old.assignment.controlGeneration===successor.controlGeneration&&
        old.closed.jobDigest===await digest({jobId:a.jobId,grantId:c.grantId,task:a.task,params:a.params,target:a.target}),'E_ATTEMPT');
      await verifyClosure(tx,c,old,old.closed);
      historyIds.add(rowKey(old));successor=old.assignment;
    }
    if(historyIds.size)invariant(successor.attemptEpoch===1,'E_ATTEMPT');
    // Pairing/grant rotation never proves that an earlier attempt was closed.
    // Check the original ledger atomically, including pre-identity rows.
    for await(const page of requestPages(tx))for(const row of page){
      if(row?.tag!=='cloud-request-v1'||row.namespace!==c.namespace)continue;
      const sameJob=nonempty(a.jobId)&&(row.identity?.jobId===a.jobId||row.assignment?.jobId===a.jobId);
      const sameAssignment=row.identity?.assignmentId===a.assignmentId||row.assignment?.assignmentId===a.assignmentId;
      if(!sameJob&&!sameAssignment)continue;
      if(prior&&rowKey(row)===rowKey(prior))continue;
      if(historyIds.has(rowKey(row))&&!sameAssignment)continue;
      const provider=row.identity?.pairing?.providerId??row.assignment?.providerId??row.permit?.providerId;
      if(nonempty(provider)&&provider!==c.providerId)continue;
      invariant(false,row.state==='OUTCOME_UNKNOWN'?'E_EFFECT_UNKNOWN':'E_REQUEST_CONFLICT');
    }
    assertUnstarted(a);
    invariant(a.leaseUntil>clock.now(),'E_LEASE');
  }
  async function cloudNext(_,sender){if(nextPromise)return null;nextPromise=next(sender);try{return await nextPromise;}finally{nextPromise=null;}}
  async function pendingRequest(sender,host,configSnapshot,{isCurrent=()=>true}={}){
    return scoped(sender,async(tx,currentHost)=>{
      const c=await tx.get(KV,CONFIG);
      if(!isCurrent()||!c?.enabled||c.unpairing||c.namespace!==currentHost.namespace||
        c.grantId!==configSnapshot.grantId||canonical(pairingIdentity(c))!==canonical(pairingIdentity(configSnapshot)))return null;
      let id=c.pendingRequestId;
      if(id===undefined){
        // Only pre-pointer installs scan once. The hint and expiry retirement
        // commit under the same current Host/grant/pairing fence.
        const candidates=(await tx.all(KV)).filter(r=>r?.tag==='cloud-request-v1'&&
          r.namespace===host.namespace&&r.grantId===c.grantId&&samePairing(r,c)&&!r.runId&&r.state==='waiting');
        const original=candidates.find(r=>r.assignment?.leaseUntil>clock.now())??candidates[0];
        id=original?.requestId??null;c.pendingRequestId=id;
        await tx.put(KV,c,CONFIG);
      }
      if(!id)return null;
      const row=await findRequest(tx,id,c);
      if(row?.namespace===currentHost.namespace&&row.grantId===c.grantId&&
        row.state==='waiting'&&!row.runId&&row.assignment?.leaseUntil>clock.now()){
        invariant(!await tx.get('commandJournal','cloud-start:'+id),'E_RUN_REF');
        await assertExclusiveJob(tx,c,row.assignment,row);
        return {requestId:id};
      }
      // A pointer cannot relabel an admitted Run or another grant's history.
      if(row?.namespace===currentHost.namespace&&row.grantId===c.grantId&&
        row.state==='waiting'&&!row.runId&&!(row.assignment?.leaseUntil>clock.now())){
        row.state='cancelled';row.reason='E_LEASE';await history.put(tx,row);
      }
      c.pendingRequestId=null;await tx.put(KV,c,CONFIG);return null;
    },'readwrite');
  }
  async function next(sender){
    const host=await assertHost(sender),c=await read();if(!c?.enabled||!transportReady()||!reconciled||c.namespace!==host.namespace)return null;
    const epoch=connectionEpoch,current=()=>epoch===connectionEpoch;
    const pending=await pendingRequest(sender,host,c,{isCurrent:current});
    invariant(current(),'E_CLOUD_FENCED');if(pending)return pending;
    const claim=await scoped(sender,async tx=>{const slot=await tx.get('runs','@slot');if(slot?.currentRunId||slot?.preview)return null;const config=await tx.get(KV,CONFIG);if(!current()||!config?.enabled||config.unpairing||config.grantId!==c.grantId||config.pendingRequestId||canonical(pairingIdentity(config))!==canonical(pairingIdentity(c)))return null;
      if(config.advanceFrom){
        const old=await findRequest(tx,'cloud:'+config.advanceFrom,config);
        invariant(old?.state==='cancelled'&&old.reason==='E_ATTEMPT_CLOSED','E_ATTEMPT');
        await verifyClosure(tx,config,old,old.closed);
        const remote=remoteAssignments.find(a=>a.jobId===old.assignment.jobId);
        invariant(remote&&!remote.cancelled&&!remote.runRef&&!remote.receipt&&!remote.permit,'E_CLOUD_FENCED');
        const proof=remote.assignmentId===config.advanceFrom?remote.closed:remote.closure;
        invariant(proof&&canonical(proof)===canonical(old.closed),'E_ATTEMPT');
      }
      config.claimId??=newId();await tx.put(KV,config,CONFIG);return {claimId:config.claimId,grantId:config.grantId,
        ...(config.advanceFrom?{advanceFrom:config.advanceFrom}:{}),
        tasks:c.tasks.map(t=>({taskId:t.taskId,manifestHash:t.manifestHash,sourceHash:t.contentHash}))};},'readwrite');if(!claim)return null;
    const proof=connectionState==='pull-ready'?pullSession:null;
    invariant(connectionState!=='pull-ready'||proof?.expiresAt>clock.now(),'E_CONNECTION');
    const answer=await post(c,'claim',{...claim,...(proof?{pullSessionId:proof.sessionId}:{})},{isCurrent:current});
    return scoped(sender,async tx=>{const config=await tx.get(KV,CONFIG);invariant(current(),'E_CLOUD_FENCED');invariant(config?.enabled&&!config.unpairing&&config.grantId===c.grantId&&canonical(pairingIdentity(config))===canonical(pairingIdentity(c))&&config.claimId===claim.claimId,'E_CLOUD_REVOKED');
      if(answer.assignment){
        const a=answer.assignment,identity=assignmentIdentity(c,a);
        invariant(Object.keys(answer).length===1&&a.task&&claim.advanceFrom===config.advanceFrom&&
          claim.advanceFrom===a.previousAssignmentId,'E_ASSIGNMENT');
        assertUnstarted(a);
        invariant(a.claimId===claim.claimId&&a.leaseUntil>clock.now(),'E_ASSIGNMENT');
        const t=config.tasks.find(t=>t.taskId===a.task.taskId&&t.version===a.task.version&&
          t.manifestHash===a.task.manifestHash&&t.contentHash===a.task.sourceHash);
        invariant(t&&acceptedCloudTarget(a.target,t.manifest.siteOrigins),'E_TASK');
        const params=validateTaskParams(t.manifest.paramsSchema,a.params),requestId='cloud:'+a.assignmentId;
        const digestValue=await digest({identity,task:a.task,params,target:a.target});
        const storageKey=PREFIX+await digest({pairing:identity.pairing,requestId});
        const prior=await findRequest(tx,requestId,c);
        invariant(!prior||prior.digest===digestValue&&prior.assignment.controlProtocol===a.controlProtocol&&
          prior.assignment.controlGeneration===a.controlGeneration,'E_REQUEST_CONFLICT');
        invariant(!prior||prior.grantId===c.grantId&&prior.state==='waiting'&&!prior.runId,'E_CLOUD_FENCED');
        invariant(!await tx.get('commandJournal','cloud-start:'+requestId),'E_RUN_REF');
        await assertExclusiveJob(tx,config,a,prior);
        invariant(current(),'E_CLOUD_FENCED');
        if(!prior)await history.put(tx,{tag:'cloud-request-v1',storageKey,identity,requestId,digest:digestValue,
          claimDigest:await digest(claim),assignment:a,params,task:t,grantId:c.grantId,namespace:host.namespace,state:'waiting',createdAt:clock.now()});
        config.claimId=null;delete config.advanceFrom;config.pendingRequestId=requestId;await tx.put(KV,config,CONFIG);return {requestId};}
      config.claimId=null;config.pendingRequestId=null;await tx.put(KV,config,CONFIG);return null;
    },'readwrite');
  }
  // Private service/Controller hook, never registered as a Broker RPC. Diagnostic
  // transactions are best effort and cannot replace the original result/error.
  async function startupSnapshot(tx,host,request,stage){
    const c=await tx.get(KV,CONFIG),requestId=stage==='admission'?request?.cloudRequestId:request?.requestId;
    if(typeof requestId!=='string'||!requestId.startsWith('cloud:'))return null;
    const r=await findRequest(tx,requestId,c);
    if(!c?.enabled||!nonempty(c.grantId)||c.unpairing||c.revokedAt||c.namespace!==host.namespace||
      !r||r.namespace!==host.namespace||r.grantId!==c.grantId||!samePairing(r,c)||
      r.state!=='waiting'||r.cancelRequestedAt||r.assignment?.cancelled||r.runId||r.runRef||r.startupFailure||
      !(r.assignment?.leaseUntil>clock.now()))return null;
    // Every original durable cloud admission writes this journal key in the
    // same transaction as its Run. A missing row pointer cannot hide a Run.
    if(await tx.get('commandJournal','cloud-start:'+requestId))return null;
    if(r.identity&&canonical(assignmentIdentity(c,r.assignment))!==canonical(r.identity))return null;
    if(stage==='admission'&&(request.requestId!==r.requestId||request.scriptId!==r.task.scriptId||
      request.revision!==r.task.revision||request.contentHash!==r.task.contentHash||
      request.expectedTaskInstallationId!==r.task.installationId||
      request.expectedTaskGeneration!==r.task.generation||
      canonical(decodeValue(request.paramsWire))!==canonical(r.params)||
      canonical(request.target)!==canonical(r.assignment.target)))return null;
    return {key:rowKey(r),pin:canonical({namespace:r.namespace,grantId:r.grantId,
      pairing:pairingIdentity(c),requestId:r.requestId,digest:r.digest??null,
      identity:effectiveIdentity(r,c),assignment:r.assignment,task:r.task,params:r.params})};
  }
  async function withStartupFailure(request,sender,stage,operation){
    let snapshot,host,originalRequest;
    if(['resolve','admission'].includes(stage))try{
      originalRequest=structuredClone(request);
      host=structuredClone(await assertHost(sender));
      snapshot=await transaction('readonly',async tx=>{
        await currentHost(tx,host,sender);return startupSnapshot(tx,host,originalRequest,stage);
      },[KV,'commandJournal']);
    }catch{/* Diagnostics must never gate the original operation. */}
    try{return await operation();}catch(error){
      if(snapshot)try{
        await transaction('readwrite',async tx=>{
          await currentHost(tx,host,sender);
          const current=await startupSnapshot(tx,host,originalRequest,stage);
          if(!current||current.key!==snapshot.key||current.pin!==snapshot.pin)return;
          const r=await tx.get(KV,current.key);
          r.startupFailure={code:STARTUP_CODES.has(error?.code)?error.code:'E_CLOUD_STARTUP',stage,at:clock.now()};
          await tx.put(KV,r,current.key);
        },[KV,'commandJournal']);
      }catch{/* Preserve the exact original error even after quota/Host failure. */}
      throw error;
    }
  }
  function cloudResolve(request,sender){
    return withStartupFailure(request,sender,'resolve',()=>resolveCloudRequest(request,sender));
  }
  async function resolveCloudRequest(request,sender){invariant(typeof request?.requestId==='string'&&request.requestId.startsWith('cloud:'),'E_SCHEMA');const config=await read(),initial=await transaction('readonly',tx=>findRequest(tx,request.requestId,config),[KV]);invariant(initial,'E_TASK');const t=await resolveTask({taskId:initial.task.taskId},sender);return scoped(sender,async(tx,host)=>{const c=await tx.get(KV,CONFIG),r=await findRequest(tx,request.requestId,c);invariant(c?.enabled&&r?.namespace===host.namespace&&r.grantId===c.grantId&&!r.cancelRequestedAt&&!r.runId&&r.state==='waiting'&&r.assignment.leaseUntil>clock.now(),'E_CLOUD_REVOKED');
    // Fail at the resolver boundary, before RunHost admission, if an older or
    // malformed assignment points at any other locally installed source.
    invariant(t.taskId===r.task.taskId&&t.version===r.task.version&&
      t.scriptId===r.task.scriptId&&t.contentHash===r.task.contentHash&&
      t.manifestHash===r.task.manifestHash&&
      t.installationId===r.task.installationId&&t.generation===r.task.generation,
      'E_PERMISSION','Cloud task no longer matches the exact local installation');
    return {scriptId:t.scriptId,revision:t.revision,contentHash:t.contentHash,params:r.params,target:r.assignment.target,expectedTaskGeneration:t.generation,expectedTaskInstallationId:t.installationId,requestId:r.requestId,cloudRequestId:r.requestId,deadlineAt:Math.min(clock.now()+Math.min(60000,t.manifest?.deadlineMs??30000),r.assignment.leaseUntil)};});}
  async function bind(tx,run,request,host){
    const c=await tx.get(KV,CONFIG),r=await findRequest(tx,request.cloudRequestId,c);invariant(c?.enabled&&r?.namespace===host.namespace&&r.grantId===c.grantId&&!r.cancelRequestedAt&&r.state==='waiting'&&!r.runId&&r.assignment.leaseUntil>clock.now(),'E_CLOUD_REVOKED');
    await assertExclusiveJob(tx,c,r.assignment,r);
    invariant(run.scriptId===r.task.scriptId&&run.contentHash===r.task.contentHash&&run.installedTaskAuthorization?.manifestHash===r.task.manifestHash&&canonical(run.installedTaskAuthorization?.authorization)===canonical({tag:'task-install-authorization-v1',installationId:r.task.installationId,generation:r.task.generation,scope:{capabilities:r.task.manifest.permissions,siteOrigins:r.task.manifest.siteOrigins,networkOrigins:[]}})&&canonical(decodeValue(run.paramsWire))===canonical(r.params)&&canonical(run.selection)===canonical(r.assignment.target)&&!run.networkOrigins.length,'E_TASK');
    run.cloudRequestId=r.requestId;run.cloudRequestKey=rowKey(r);
    if(r.assignment.controlProtocol===2){run.cloudControlProtocol=2;run.cloudControlGeneration=r.assignment.controlGeneration;}
    r.runId=run.runId;r.runRef={runId:run.runId,resultId:run.resultId,requestId:r.requestId,sourceHash:run.contentHash,manifestHash:r.task.manifestHash,grantId:r.grantId};r.state='prepared';await history.put(tx,r);
    if(c.pendingRequestId===r.requestId){c.pendingRequestId=null;await tx.put(KV,c,CONFIG);}
  }
  function assertAdmissible(row,config,original){
    invariant(config?.enabled&&config.grantId===original.grantId&&samePairing(original,config)&&
      row?.grantId===config.grantId&&samePairing(row,config)&&!row.cancelRequestedAt,'E_CLOUD_REVOKED');
    invariant(row?.state==='prepared'||row?.state==='permitted','E_CLOUD_FENCED');
    invariant(canonical(row.runRef)===canonical(original.runRef)&&
      canonical(requestBinding(row))===canonical(requestBinding(original)),'E_CLOUD_FENCED');
    invariant(row.assignment.leaseUntil>clock.now(),'E_LEASE');
  }
  async function permit(run){
    const epoch=connectionEpoch,currentEpoch=()=>epoch===connectionEpoch;
    const c=await read(),r=await transaction('readonly',tx=>requestForRun(tx,run,c),[KV]);
    invariant(r,'E_CLOUD_REVOKED');
    assertAdmissible(r,c,r);
    let p;
    for(let attempt=0;attempt<2;attempt++){
      if(attempt)await transaction('readonly',async tx=>{
        const row=await tx.get(KV,rowKey(r));
        assertAdmissible(row,await tx.get(KV,CONFIG),r);
        invariant(row.task.resultAllowed===r.task.resultAllowed,'E_CLOUD_REVOKED');
      },[KV]);
      try{
        p=await post(c,'admission',{assignmentId:r.assignment.assignmentId,runRef:r.runRef,
          ...(!legacyMapped(r,c)?{resultAllowed:r.task.resultAllowed===true}:{}),...requestBinding(r)},{isCurrent:currentEpoch});
        break;
      }catch(e){if(attempt||e.code)throw e;}
    }
    await transaction('readwrite',async tx=>{
      const current=await tx.get(KV,rowKey(r)),config=await tx.get(KV,CONFIG),stored=await tx.get('runs',run.runId);
      invariant(currentEpoch(),'E_CLOUD_FENCED');
      assertAdmissible(current,config,r);
      assertPermit(p,config,current);
      invariant(stored?.state==='preparing'&&!stored.cancelSeq&&current.runId===run.runId&&p.leaseUntil>clock.now(),'E_PERMIT');
      await assertRunTaskAuthorization(tx,stored);
      if(current.permit){
        assertPermit(current.permit,config,current);const issued={...p};
        if(legacyMapped(current,config))for(const key of ['executorId','pairingId','pairingGeneration','attemptEpoch','jobId','claimId'])if(!Object.hasOwn(current.permit,key))delete issued[key];
        invariant(current.permit.leaseUntil>clock.now()&&canonical(current.permit)===canonical(issued),'E_PERMIT');
      }else current.permit=p;
      current.state='permitted';await history.put(tx,current);});
  }
  async function assertActive(tx,run){if(!run.cloudRequestId)return;const c=await tx.get(KV,CONFIG),r=await requestForRun(tx,run,c);invariant(c?.enabled&&r?.grantId===c.grantId&&r.runId===run.runId&&r.permit?.runRef.runId===run.runId&&r.permit?.leaseUntil>clock.now()&&r.state==='permitted'&&!r.cancelRequestedAt,'E_CLOUD_FENCED');assertPermit(r.permit,c,r);
    if(r.assignment.controlProtocol===2)invariant(run.cloudControlProtocol===2&&run.cloudControlGeneration===r.assignment.controlGeneration,'E_CONTROL_PROTOCOL');
  }
  async function controlContext(tx,run){
    const stored=await tx.get('runs',run.runId);invariant(stored?.cloudRequestId===run.cloudRequestId,'E_CLOUD_FENCED');await assertActive(tx,stored);
    invariant(stored?.cloudRequestId===run.cloudRequestId&&['preparing','running'].includes(stored.state)&&!stored.cancelSeq&&!stored.retirementId&&stored.deadlineAt>clock.now(),'E_CLOUD_FENCED');
    await assertRunTaskAuthorization(tx,stored);
    const c=await tx.get(KV,CONFIG),r=await requestForRun(tx,stored,c);
    return {c,r,stored};
  }
  function assertControlProof(proof,r,expected,windowMs){
    invariant(r.assignment.controlProtocol===2&&proof?.controlProtocol===2&&proof.controlGeneration===r.assignment.controlGeneration,'E_CONTROL_PROTOCOL');
    for(const [key,value]of Object.entries({...requestBinding(r).binding,runRef:r.runRef,permitId:r.permit.permitId,...expected}))
      invariant(canonical(proof[key])===canonical(value),'E_CONTROL_FENCE');
    const at=clock.now();
    invariant(Number.isFinite(proof.issuedAt)&&proof.issuedAt<=at&&proof.expiresAt>at&&
      proof.expiresAt-proof.issuedAt>0&&proof.expiresAt-proof.issuedAt<=windowMs&&
      proof.expiresAt<=r.permit.leaseUntil,'E_CONTROL_FENCE');
  }
  async function start(run){
    if(!run.cloudRequestId)return;
    const epoch=connectionEpoch,current=()=>epoch===connectionEpoch;
    const context=await transaction('readwrite',async tx=>{
      const value=await controlContext(tx,run),{r,stored}=value;
      if(r.assignment.controlProtocol!==2)return null;
      invariant(stored.state==='preparing'&&!stored.target,'E_CONTROL_FENCE');
      r.startIntent??={startId:stored.requestId,challenge:newId()};
      await history.put(tx,r);return value;
    });
    if(!context)return;
    const {c,r}=context,body={...requestBinding(r),runRef:r.runRef,permitId:r.permit.permitId,...r.startIntent},sentAt=clock.now();
    let ticket=r.startTicket;
    if(!ticket)for(let attempt=0;attempt<2;attempt++){
      try{ticket=await post(c,'start-ticket',body,{isCurrent:current,timeoutMs:5000});break;}
      catch(error){if(attempt||error.code||!current())throw error;}
    }
    invariant(clock.now()>=sentAt&&clock.now()-sentAt<5000,'E_CONTROL_FENCE');
    await transaction('readwrite',async tx=>{
      invariant(current(),'E_CLOUD_FENCED');
      const {r:row,stored}=await controlContext(tx,run);
      invariant(stored.state==='preparing'&&canonical(row.startIntent)===canonical(r.startIntent)&&nonempty(ticket?.ticketId),'E_CONTROL_FENCE');
      assertControlProof(ticket,row,row.startIntent,5000);
      invariant(!row.startTicket||canonical(row.startTicket)===canonical(ticket),'E_CONTROL_FENCE');
      row.startTicket=ticket;stored.cloudStartTicketId=ticket.ticketId;
      await tx.put('runs',stored,stored.runId);await history.put(tx,row);
    });
  }
  async function controlFence(run,expected){
    if(!run.cloudRequestId)return null;
    const epoch=connectionEpoch,current=()=>epoch===connectionEpoch;
    const {c,r}=await transaction('readonly',tx=>controlContext(tx,run));
    if(r.assignment.controlProtocol!==2)return null;
    invariant(nonempty(r.startTicket?.ticketId),'E_CONTROL_FENCE');
    const identity={requestId:expected.requestId,requestDigest:expected.requestDigest,effectId:expected.effectId};
    invariant(Object.values(identity).every(nonempty),'E_CONTROL_FENCE');
    const challenge=newId(),sentAt=clock.now();
    const proof=await post(c,'control-fence',{...requestBinding(r),runRef:r.runRef,permitId:r.permit.permitId,
      ticketId:r.startTicket.ticketId,controlGeneration:r.assignment.controlGeneration,...identity,challenge},{isCurrent:current,timeoutMs:2000});
    invariant(current()&&clock.now()>=sentAt&&clock.now()-sentAt<2000&&nonempty(proof?.fenceId),'E_CONTROL_FENCE');
    assertControlProof(proof,r,{...identity,challenge,ticketId:r.startTicket.ticketId},2000);
    controlProofEpochs.set(proof,epoch);
    await transaction('readonly',tx=>assertControlFence(tx,run,proof,expected));
    return proof;
  }
  async function assertControlFence(tx,run,proof,expected){
    if(!run.cloudRequestId)return;
    const epoch=proof&&controlProofEpochs.get(proof);
    if(proof)invariant(epoch!==undefined&&epoch===connectionEpoch,'E_CONTROL_FENCE');
    const {r,stored}=await controlContext(tx,run);
    if(r.assignment.controlProtocol!==2){invariant(proof===null,'E_CONTROL_FENCE');return;}
    invariant(epoch!==undefined&&epoch===connectionEpoch,'E_CONTROL_FENCE');
    invariant(nonempty(proof?.fenceId)&&nonempty(proof.challenge)&&r.startTicket?.ticketId===stored.cloudStartTicketId,'E_CONTROL_FENCE');
    assertControlProof(proof,r,{requestId:expected.requestId,requestDigest:expected.requestDigest,effectId:expected.effectId,ticketId:stored.cloudStartTicketId},2000);
    if(expected.kind==='owned-create')invariant(r.startTicket.expiresAt>clock.now(),'E_CONTROL_FENCE');
    // Persistence may wait past the proof's deadline. The native dispatcher
    // calls this synchronous guard after commit, immediately before submission.
    const expiresAt=Math.min(proof.expiresAt,
      expected.kind==='owned-create'?r.startTicket.expiresAt:Infinity);
    return ()=>invariant(epoch===connectionEpoch&&clock.now()>=proof.issuedAt&&clock.now()<expiresAt,'E_CONTROL_FENCE');
  }
  async function reconcile({isCurrent=()=>true}={}){
    const epoch=revocationEpoch,current=()=>isCurrent()&&epoch===revocationEpoch;
    const c=await read();if(!c?.enabled||!current())return;
    const remote=await post(c,'reconcile',{}, {isCurrent:current});if(!current())return;invariant(remote.providerId===c.providerId,'E_PROVIDER');
    if(c.pairingId)invariant(remote.executorId===c.executorId&&remote.pairingId===c.pairingId&&remote.pairingGeneration===c.pairingGeneration,'E_PAIRING');
    remoteAssignments=remote.assignments;
    for(const r of await rows()){
      if(!current())return;if(r.grantId!==c.grantId||!samePairing(r,c))continue;
      const run=r.runId?await transaction('readonly',tx=>tx.get('runs',r.runId)):null;
      // Recover a cancellation registered before a crash without waiting for
      // Provider acknowledgement. Only the original RunHost retires resources.
      if(r.cancelRequestedAt)await fence(r,'E_CLOUD_CANCELLED');
      if(r.cancelRequestedAt&&!r.remoteCancelConfirmed){
        try{
          const ack=await post(c,'cancel',{assignmentId:r.assignment.assignmentId,
            ...requestBinding(r)},{isCurrent:current});
          if(ack.cancelled===true||ack.alreadyFinished===true)
            await transaction('readwrite',async tx=>{
              const row=await tx.get(KV,rowKey(r)),config=await tx.get(KV,CONFIG);
              if(current()&&row?.cancelRequestedAt&&config?.enabled&&
                row.grantId===config.grantId&&samePairing(row,config)){
                row.remoteCancelConfirmed=true;await history.put(tx,row);
              }
            });
        }catch{/* Leave the original cancellation intent for the next reconnect. */}
      }
      if(r.state==='OUTCOME_UNKNOWN'||r.state==='cancelled'&&r.reason==='E_ATTEMPT_CLOSED'&&!r.runId)continue;
      if(r.runId&&!run){await fence(r,'E_EFFECT_UNKNOWN');continue;}
      // Unknown native effects outrank a saved interruption Result or receipt.
      if(await transaction('readonly',tx=>unknownOutcome(tx,run))){
        await transaction('readwrite',async tx=>{if(!current())return;const row=await tx.get(KV,rowKey(r));row.state='OUTCOME_UNKNOWN';row.reason??='E_OUTCOME_UNKNOWN';await history.put(tx,row);});continue;
      }
      // Preserve confirmed original history even if the Provider pruned it.
      if(r.receipt&&run?.retirementState==='released'&&
        (r.state==='finished'||r.delivery?.state==='confirmed')){
        if(r.reason==='E_CLOUD_CANCELLED'&&run.state==='completed')await fence(r,'E_CLOUD_CANCELLED');
        continue;
      }
      const a=remote.assignments.find(a=>a.assignmentId===r.assignment.assignmentId);
      if(!a||a.runRef&&r.runRef&&canonical(a.runRef)!==canonical(r.runRef)){await fence(r,'E_RUN_REF');continue;}
      for(const key of ['jobId','claimId','executorId','attemptEpoch']){
        if(Object.hasOwn(a,key))invariant(a[key]===(r.assignment[key]??(key==='attemptEpoch'?1:undefined)),'E_ASSIGNMENT');
      }
      if(c.pairingId){const identity=assignmentIdentity(c,a);invariant(canonical(identity)===canonical(effectiveIdentity(r,c)),'E_ASSIGNMENT');}
      if(a.closed&&r.state==='waiting'&&!a.cancelled&&a.leaseUntil>clock.now()){
        await transaction('readwrite',async tx=>{if(current())await archiveClosed(tx,c,r,a);});
        continue;
      }
      if(a.cancelled||a.leaseUntil<=clock.now()){await fence(r,'E_CLOUD_CANCELLED');if(!r.runId)continue;}
      // A locally prepared Run can retire after the Provider cancelled its
      // assignment before admission. There is no remote Run to receive it.
      if(a.cancelled===true&&a.runRef===null&&a.permit===null&&!r.permit){
        if(r.delivery?.state==='pending'&&r.runRef)await transaction('readwrite',async tx=>{
          const row=await tx.get(KV,rowKey(r)),config=await tx.get(KV,CONFIG);
          if(!current()||!config?.enabled||config.grantId!==r.grantId||!row||
            row.namespace!==config.namespace||row.grantId!==config.grantId||!samePairing(row,config)||
            row.permit||row.receipt||row.delivery?.state!=='pending'||!row.runRef||
            canonical(row.runRef)!==canonical(r.runRef))return;
          row.delivery={...row.delivery,state:'aborted',reason:'E_CLOUD_CANCELLED'};
          await history.put(tx,row);
        });
        continue;
      }
      const active=!r.cancelRequestedAt&&run&&['preparing','running'].includes(run.state)&&!run.cancelSeq&&r.state==='permitted';
      if(active&&r.permit&&!r.receipt&&!a.cancelled&&a.leaseUntil>clock.now()){
        if(r.permit.leaseUntil<=clock.now())await fence(r,'E_LEASE');
        else try{
          const lease=await post(c,'renew',{assignmentId:r.assignment.assignmentId,permitId:r.permit.permitId,...requestBinding(r)},{isCurrent:current});
          invariant(finiteLease(lease.leaseUntil),'E_LEASE');
          await transaction('readwrite',async tx=>{
            const row=await tx.get(KV,rowKey(r)),config=await tx.get(KV,CONFIG),stored=await tx.get('runs',r.runId);
            invariant(current()&&config?.enabled&&config.grantId===r.grantId&&row?.state==='permitted'&&!row.cancelRequestedAt&&row.permit?.permitId===r.permit.permitId&&canonical(row.runRef)===canonical(r.runRef)&&row.permit.leaseUntil>clock.now()&&['preparing','running'].includes(stored?.state)&&!stored.cancelSeq&&lease.leaseUntil>clock.now(),'E_CLOUD_FENCED');
            await assertRunTaskAuthorization(tx,stored);row.permit.leaseUntil=lease.leaseUntil;await history.put(tx,row);
          });
        }catch{if(current())await fence(r,'E_LEASE');}
      }
      if(!r.runId||!current())continue;
      const providerOnly=r.permit==null&&a.permit&&a.runRef&&!a.closed&&a.receipt===null&&
        !r.receipt&&!r.delivery&&r.assignment.controlProtocol===2&&a.controlProtocol===2;
      const projection=await transaction(providerOnly?'readwrite':'readonly',async tx=>{
        const stored=await tx.get('runs',r.runId),config=await tx.get(KV,CONFIG);
        if(!stored||stored.state==='paused_unknown'||!config?.enabled||config.revokedAt||config.grantId!==r.grantId)return null;
        await assertRunTaskAuthorization(tx,stored);const result=await tx.get('results',stored.resultId);if(!result)return null;
        invariant(result.tag==='controller-result'&&result.runId===r.runRef.runId&&result.resultId===r.runRef.resultId&&result.revision?.sourceHash===r.runRef.sourceHash,'E_RESULT');
        // Admission can commit remotely before the local permit transaction.
        // Keep the refusal on the original retired Run and skip its receipt.
        if(providerOnly&&stored.retirementState==='released'){
          const row=await requestForRun(tx,stored,config);
          const journal=await tx.get('commandJournal','cloud-start:'+r.requestId);
          if(!current()||row?.state==='OUTCOME_UNKNOWN')return null;
          invariant(config.pairingId&&row?.identity&&canonical(row.identity)===canonical(r.identity)&&
            row.namespace===config.namespace&&row.grantId===config.grantId&&row.runRef?.grantId===config.grantId&&
            stored.cloudRequestKey===rowKey(r)&&canonical(row.runRef)===canonical(a.runRef),'E_PERMIT');
          invariant(row.assignment.controlProtocol===2&&row.assignment.controlGeneration===a.controlGeneration&&
            stored.cloudControlProtocol===2&&stored.cloudControlGeneration===a.controlGeneration,'E_CONTROL_PROTOCOL');
          assertPermit(a.permit,config,row);
          invariant(journal?.tag==='controller-start'&&journal.runId===stored.runId&&
            nonempty(stored.requestDigest)&&journal.requestDigest===stored.requestDigest,'E_PERMIT');
          invariant(['prepared','finished'].includes(row.state)&&row.permit==null&&!row.delivery&&!row.receipt&&
            !row.startIntent&&!row.startTicket&&!stored.cloudStartTicketId&&stored.target===null&&stored.identity===null&&
            stored.workerRetired===true&&stored.state!=='completed'&&isDurableCloudResult(row,stored,result),'E_PERMIT');
          if(row.state!=='finished'||row.reason==null){
            row.state='finished';row.reason??='E_PERMIT';await history.put(tx,row);
          }
          return null;
        }
        return {result:structuredClone(result),run:stored};
      });
      if(!projection||r.receipt||projection.run.retirementState!=='released')continue;
      if(!a.runRef)continue;
      // A lost ACK can surface after revocation. Verify the original disclosure
      // even for older intents that only pinned visibility, then stop locally.
      const aborted=r.delivery?.state==='aborted';
      const full=aborted?r.delivery.visibility==='full':r.task.resultAllowed===true;
      if(full||c.pairingId||r.permit)assertPermit(r.permit,c,r);
      if(c.pairingId||Object.hasOwn(a,'permit')){
        assertPermit(a.permit,c,r);
        invariant(a.permit.permitId===r.permit?.permitId,'E_PERMIT');
      }
      if(aborted&&!a.receipt)continue;
      // Legacy status-only results may omit the namespace.
      if(full||projection.result.namespace!==undefined)invariant(isDurableCloudResult(r,projection.run,projection.result),'E_RESULT');
      const result=projection.result,limited=full?{visibility:'full',runId:result.runId,resultId:result.resultId,revision:result.revision,state:result.state,sourceHash:r.runRef.sourceHash,retirementState:projection.run.retirementState,...(result.outcome?.valueWire!==undefined?{valueWire:result.outcome.valueWire}:{}),...(result.outcome?.error?{error:result.outcome.error}:{})}:{visibility:'status-only',state:['completed','failed','stopped','interrupted'].includes(result.state)?result.state:'interrupted',retirementState:'released'};
      const body={assignmentId:r.assignment.assignmentId,receiptKey:r.runRef.resultId,runRef:r.runRef,result:limited,...requestBinding(r)};
      const expectedDigest=await digestCloudReceipt(body);
      if(a.receipt)invariant(nonempty(a.receipt.receiptId)&&a.receipt.digest===expectedDigest,'E_RECEIPT');
      if(aborted){
        const intent=r.delivery;
        invariant(intent.receiptKey===body.receiptKey&&intent.grantId===r.grantId&&
          intent.runRef&&canonical(intent.runRef)===canonical(r.runRef)&&intent.visibility===limited.visibility&&
          (!Object.hasOwn(intent,'digest')||intent.digest===expectedDigest),'E_RECEIPT');
        continue;
      }
      for(const origin of r.task.manifest.siteOrigins)await requireGrant(api,origin);
      const allowed=await transaction('readwrite',async tx=>{
        const row=await tx.get(KV,rowKey(r)),config=await tx.get(KV,CONFIG),stored=await tx.get('runs',r.runId),
          approved=config?.tasks?.find(t=>t.taskId===row?.task?.taskId&&t.version===row.task.version&&t.manifestHash===row.task.manifestHash&&t.contentHash===row.task.contentHash);
        await assertRunTaskAuthorization(tx,stored);
        // A status-only receipt is required even if body delivery was never
        // approved. The durable intent cannot grant access to page content.
        if(!current()||row?.state==='OUTCOME_UNKNOWN'||stored.resultDeliveryRevoked||!config?.enabled||config.grantId!==r.grantId||!row?.task||canonical(row.runRef)!==canonical(r.runRef))return false;
        if(row.receipt||row.delivery?.state==='aborted'||!samePairing(row,config))return false;
        if(full&&(row.task.resultAllowed!==true||approved?.resultAllowed!==true))return false;
        // Bind retries to the first disclosure before yielding to transport.
        const intent={receiptKey:r.runRef.resultId,grantId:r.grantId,runRef:r.runRef,
          visibility:limited.visibility,digest:expectedDigest};
        for(const [key,value] of Object.entries(intent)){
          if(row.delivery&&Object.hasOwn(row.delivery,key))invariant(canonical(row.delivery[key])===canonical(value),'E_RECEIPT');
        }
        row.delivery={state:'pending',...intent};
        await history.put(tx,row);return true;
      });if(!allowed||!current())continue;
      // The durable delivery intent is not permission to send after an asynchronous
      // boundary. Recheck website and installed/output authorization at submission.
      for(const origin of r.task.manifest.siteOrigins)await requireGrant(api,origin);
      const stillAllowed=await transaction('readonly',async tx=>{
        const config=await tx.get(KV,CONFIG),stored=await tx.get('runs',r.runId),row=await tx.get(KV,rowKey(r)),approved=config?.tasks?.find(t=>t.taskId===row?.task?.taskId&&t.version===row.task.version&&t.manifestHash===row.task.manifestHash&&t.contentHash===row.task.contentHash);
        if(!current()||row?.state==='OUTCOME_UNKNOWN'||!config?.enabled||config.revokedAt||config.grantId!==r.grantId||stored?.resultDeliveryRevoked||!row?.task||canonical(row.runRef)!==canonical(r.runRef))return null;
        await assertRunTaskAuthorization(tx,stored);
        if(row.receipt||row.delivery?.state!=='pending'||row.delivery.digest!==expectedDigest||!samePairing(row,config))return false;
        if(full&&(row.task.resultAllowed!==true||approved?.resultAllowed!==true))return false;
        return true;
      });if(!stillAllowed||!current())continue;
      const receipt=await post(c,'receipt',body,{isCurrent:current});
      invariant(nonempty(receipt?.receiptId)&&receipt.digest===expectedDigest,'E_RECEIPT');
      await transaction('readwrite',async tx=>{
        const row=await tx.get(KV,rowKey(r)),config=await tx.get(KV,CONFIG),stored=await tx.get('runs',r.runId),approved=config?.tasks?.find(t=>t.taskId===row?.task?.taskId&&t.version===row.task.version&&t.manifestHash===row.task.manifestHash&&t.contentHash===row.task.contentHash);
        if(!current()||row?.state==='OUTCOME_UNKNOWN'||!config?.enabled||config.grantId!==r.grantId||stored?.resultDeliveryRevoked||!row?.task||canonical(row.runRef)!==canonical(r.runRef)||
          (limited.visibility==='full'&&(row.task.resultAllowed!==true||approved?.resultAllowed!==true)))return;
        if(row.receipt||row.delivery?.state!=='pending'||row.delivery.digest!==expectedDigest||!samePairing(row,config))return;
        await assertRunTaskAuthorization(tx,stored);row.receipt=receipt;row.delivery.state='confirmed';row.state='finished';await history.put(tx,row);
      });
    }
  }
  return {cloudStatus,cloudObserve,cloudPair,cloudApprove,cloudRevokeResults,cloudCancelRequest,cloudStop,cloudUnpair,cloudClients,cloudClientGrant,cloudClientRevoke,cloudProgramInbox,cloudProgramFetch,cloudProgramReceived,cloudNext,cloudResolve,withStartupFailure,bind,permit,start,controlFence,assertControlFence,assertActive,read,post,reconcile,invalidate,retrySuspension,retryRevocation,adoptPairing,
    captureAuthentication(){const epoch=connectionEpoch;return ()=>epoch===connectionEpoch;},
    setPullSession(reply){
      invariant(nonempty(reply?.sessionId)&&finiteLease(reply.expiresAt)&&reply.expiresAt>clock.now(),'E_PULL_SESSION');
      pullSession={sessionId:reply.sessionId,expiresAt:reply.expiresAt};
    },
    attachConnection({start,stop}){wake=start;close=stop;},
    connection(state){
      if(state!=='authenticated')connectionEpoch++;
      if(state!=='pull-ready')pullSession=null;
      connectionState=state;
      online=state==='authenticated'||state==='pull-ready'&&pullSession?.expiresAt>clock.now();
      if(!online)reconciled=false;
    },
    setReconciled(value){reconciled=value;}};
}
