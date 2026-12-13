import http from 'node:http';
import https from 'node:https';
import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,open,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {WebSocketServer} from 'ws';
import {validateTaskParams,verifyTaskPackage} from '../../src/platform/tasks/contract.js';
import {registeredPackage,registeredTask,taskRegistryKey,taskPin,validateCloudTarget} from './task-registry.mjs';
import {canonical} from '../../src/platform/protocol.js';
import {canonicalCloudReceipt} from '../../src/cloud-control/receipt-digest.js';
const builtinTask=await registeredPackage(JSON.parse(await readFile(new URL('../../examples/tasks/form-fill.v1.opendesk-task.json',import.meta.url),'utf8')));
const token=()=>randomBytes(32).toString('hex');
const hash=v=>createHash('sha256').update(canonical(v)).digest('hex');
const fail=(code,message=code)=>{throw Object.assign(new Error(message),{code});};
const exact=(v,keys,optional=[])=>{if(!v||typeof v!=='object'||Array.isArray(v)||keys.some(k=>!Object.hasOwn(v,k))||Object.keys(v).some(k=>!keys.includes(k)&&!optional.includes(k)))fail('E_SCHEMA');};
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const secureEqual=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const runRefKeys=['runId','resultId','requestId','sourceHash','manifestHash','grantId'];
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const controlOption=b=>{if(Object.hasOwn(b,'controlProtocol')&&b.controlProtocol!==2)fail('E_SCHEMA');return b.controlProtocol===2?{controlProtocol:2}:{};};
const bindingKeys=['providerId','executorId','pairingId','pairingGeneration','attemptEpoch','claimId','jobId','assignmentId'];
export async function openProvider({directory='.local/cloud-control',port=43112,clock=()=>Date.now(),publicTls=null,taskPackages=[],ledger=null}={}) {
  if(ledger&&(!nonempty(ledger.ledgerId)||typeof ledger.initialize!=='function'||typeof ledger.transaction!=='function'||typeof ledger.readOutbox!=='function'))fail('E_LEDGER_CONFIG');
  if(!Array.isArray(taskPackages))fail('E_SCHEMA');
  const additionalTasks=[];const packageKeys=new Set([taskRegistryKey(builtinTask)]);
  for(const value of taskPackages){const task=await registeredPackage(value),key=taskRegistryKey(task);if(packageKeys.has(key))fail('E_TASK');packageKeys.add(key);additionalTasks.push(task);}
  if(publicTls!==null){
    exact(publicTls,['keyFile','certFile','host','port']);
    if(typeof publicTls.keyFile!=='string'||!publicTls.keyFile||
      typeof publicTls.certFile!=='string'||!publicTls.certFile||
      !Number.isSafeInteger(publicTls.port)||publicTls.port<0||publicTls.port>65535||
      (publicTls.port===0&&!['127.0.0.1','::1'].includes(publicTls.host))||
      typeof publicTls.host!=='string'||!['127.0.0.1','::1','0.0.0.0','::'].includes(publicTls.host)||
      (publicTls.port!==0&&publicTls.port===port))fail('E_TLS_CONFIG');
  }
  // Validate TLS input before taking the durable Provider lock. A missing
  // certificate must not strand the existing state and refuse future starts.
  const tlsOptions=publicTls?{
    key:await readFile(resolve(publicTls.keyFile)),
    cert:await readFile(resolve(publicTls.certFile))
  }:null;
  directory=resolve(directory);await mkdir(directory,{recursive:true,mode:0o700});
  const backendFile=resolve(directory,'ledger.json');
  const lock=resolve(directory,'provider.lock');
  let handle;try{handle=await open(lock,'wx',0o600);await handle.writeFile(String(process.pid));}
  catch(error){if(error.code!=='EEXIST')throw error;const pid=Number(await readFile(lock,'utf8'));try{process.kill(pid,0);fail('E_PROVIDER_BUSY');}catch(e){if(e.code!=='ESRCH')throw e;}await unlink(lock);handle=await open(lock,'wx',0o600);await handle.writeFile(String(process.pid));}
  // Release only this instance's lock on every startup failure, including a
  // database outage or invalid stored Task. Never leave an apparently live writer.
  try{
  let backend;
  try{backend=JSON.parse(await readFile(backendFile,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  if(backend!==undefined&&(!backend||backend.format!=='opendesk.cloud-ledger.v1'||!nonempty(backend.ledgerId)||!nonempty(backend.providerId)))fail('E_LEDGER_IDENTITY','Invalid PostgreSQL backend marker; recovery required');
  if(backend&&(!ledger||backend.ledgerId!==ledger.ledgerId))fail('E_LEDGER_REQUIRED','Use the original PostgreSQL ledger; never fall back to JSON');
  if(ledger){try{await readFile(resolve(directory,'state.json'));fail('E_MIGRATION_REQUIRED','Existing JSON requires an explicit verified single-writer migration');}catch(error){if(error.code!=='ENOENT')throw error;}}
  const file=resolve(directory,'state.json'),credentialFile=resolve(directory,'admin.json');
  let state,credentials;
  try{state=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;state={version:1,providerId:randomUUID(),executors:{},pairs:{},jobs:{},requests:{},faults:{}};}
  async function prepareState(){
  // Migrate legacy R1-R4 state without changing old jobs, requests or receipts.
  // Legacy assigned work remains pinned to its original Executor. Unowned queued
  // R1-R5 jobs stay quarantined: an identical Task never grants ownership.
  state.executors??={};state.jobs??={};state.requests??={};state.clients??={};
  state.programDeliveries??={};
  if(!state.programDeliveries||typeof state.programDeliveries!=='object'||Array.isArray(state.programDeliveries))fail('E_DELIVERY');
  for(const row of Object.values(state.programDeliveries))if(row?.package)await verifyTaskPackage(row.package);
  for(const row of Object.values(state.executors)){row.pairingId??=randomUUID();row.pairingGeneration??=1;if(!Object.hasOwn(row,'legacyPairingId'))row.legacyPairingId=row.pairingId;if(!Object.hasOwn(row,'legacyPairingGeneration'))row.legacyPairingGeneration=row.pairingGeneration;}
  state.taskRegistry??={};
  if(!state.taskRegistry||typeof state.taskRegistry!=='object'||Array.isArray(state.taskRegistry))fail('E_REGISTRY');
  for(const [key,row] of Object.entries(state.taskRegistry)){
    const validated=registeredTask(row.manifest,row.manifestHash);
    if(key!==taskRegistryKey(validated)||canonical(row)!==canonical(validated))fail('E_REGISTRY','Stored task identity is invalid');
  }
  const builtinKey=taskRegistryKey(builtinTask);
  if(state.taskRegistry[builtinKey]&&canonical(state.taskRegistry[builtinKey])!==canonical(builtinTask))
    fail('E_TASK_CONFLICT','Built-in task identity changed');
  state.taskRegistry[builtinKey]=builtinTask;
  for(const task of additionalTasks){const key=taskRegistryKey(task);if(state.taskRegistry[key]&&canonical(state.taskRegistry[key])!==canonical(task))fail('E_TASK_CONFLICT');state.taskRegistry[key]=task;}
  }
  await prepareState();
  try{credentials=JSON.parse(await readFile(credentialFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;credentials={adminToken:token(),pairingCode:token()};await writeFile(credentialFile,JSON.stringify(credentials),{mode:0o600});}
  if(ledger){
    const initialized=await ledger.initialize({state,credentials,
      expectedProviderId:backend?.providerId,requireExisting:!!backend,
      beforeInitialize:async providerId=>{
        if(backend)return;
        const temporary=backendFile+'.tmp';
        const marker=await open(temporary,'w',0o600);
        try{await marker.writeFile(JSON.stringify({format:'opendesk.cloud-ledger.v1',ledgerId:ledger.ledgerId,providerId}));await marker.sync();}finally{await marker.close();}
        await rename(temporary,backendFile);
        const parent=await open(directory,'r');
        try{await parent.sync();}finally{await parent.close();}
      }});
    state=initialized.state;credentials=initialized.credentials;
    await ledger.transaction(async current=>{state=current;await prepareState();},{event:{kind:'provider.initialize'}});
    await writeFile(credentialFile,JSON.stringify(credentials),{mode:0o600});
  }
  let tail=Promise.resolve();
  async function save(){if(ledger)return;const h=await open(file+'.tmp','w',0o600);try{await h.writeFile(JSON.stringify(state,null,2));await h.sync();}finally{await h.close();}await rename(file+'.tmp',file);}
  await save();
  // State snapshots and fsync are only required for real mutations. Pure
  // observations remain serialized with writes but never touch the .tmp file.
  const readonlyRoutes=new Set(['/v1/auth','/v1/job-status','/v1/client-scope','/v1/reconcile','/v1/cancellation','/v1/client-list',
    '/v1/program-inbox','/v1/program-fetch','/v1/pull-open',
    '/admin/state','/admin/tasks','/admin/executors','/admin/clients']);
  const serial=(fn,readOnly=false,event=null)=>{const next=tail.then(async()=>{
    if(ledger)return ledger.transaction(async current=>{state=current;return fn();},{readOnly,event:typeof event==='string'?{kind:event}:event});
    const before=readOnly?null:structuredClone(state);
    try{return await fn();}catch(error){if(!readOnly)state=before;throw error;}
  });tail=next.catch(()=>{});return next;};
  function purgePairingPrograms(executorId,pairingId){
    // Revocation retires unreviewed executable bytes, not the audit receipt.
    for(const row of Object.values(state.programDeliveries))
      if(row.targetExecutorId===executorId&&row.pairingId===pairingId){
        row.receivedAt??=clock()||1;
        delete row.package;
      }
  }
  function once(scope,key,body,fn,maxKeyLength=150){if(typeof key!=='string'||key.length>maxKeyLength)fail('E_SCHEMA');const k=scope+':'+key,d=scope==='receipt'?createHash('sha256').update(canonicalCloudReceipt(body)).digest('hex'):hash(body),old=state.requests[k];if(old){if(old.digest!==d)fail('E_REQUEST_CONFLICT');return structuredClone(old.answer);}const answer=fn(d);state.requests[k]={digest:d,answer:structuredClone(answer)};return answer;}
  // Scope both remote status and Stop to the exact submitting client.
  function clientJob(jobId,client){
    const job=typeof jobId==='string'?state.jobs[jobId]:null;
    if(!job||job.submittedBy!==client.clientId||
      job.targetExecutorId!==client.executorId||job.targetPairingId!==client.pairingId||
      job.targetGrantId!==client.grantId)fail('E_JOB');
    return job;
  }
  // The trusted local admin and the paired Browser share one immutable pin check.
  function pinnedClientTasks(row,tasks){
    if(!Array.isArray(tasks)||tasks.length<1||tasks.length>32)fail('E_CLIENT_SCOPE');
    const pinned=[],seen=new Set();
    for(const pin of tasks){
      exact(pin,['taskId','version','manifestHash','sourceHash']);
      if(Object.keys(pin).length!==4||Object.values(pin).some(v=>typeof v!=='string'))
        fail('E_CLIENT_SCOPE');
      const registered=state.taskRegistry[taskRegistryKey(pin)];
      if(!registered||canonical(taskPin(registered))!==canonical(pin)||
        !row.capabilities?.some(t=>t.taskId===pin.taskId&&t.manifestHash===pin.manifestHash&&
          t.sourceHash===pin.sourceHash)||seen.has(pin.taskId))fail('E_CLIENT_SCOPE');
      seen.add(pin.taskId);pinned.push(structuredClone(pin));
    }
    return pinned;
  }
// In database mode transport sessions share the same transaction as current
// pairing facts. An HTTPS request may land on a different Provider instance.
const sessionMap=name=>ledger?{
  get:key=>state.agentSessions?.[name]?.[key],
  set(key,value){state.agentSessions??={};state.agentSessions[name]??={};state.agentSessions[name][key]=value;},
  delete(key){if(state.agentSessions?.[name])delete state.agentSessions[name][key];},
  [Symbol.iterator]:()=>Object.entries(state.agentSessions?.[name]??{})[Symbol.iterator](),
  values:()=>Object.values(state.agentSessions?.[name]??{})
}:new Map();
const sockets=new Map(),tickets=sessionMap('tickets'),pullSessions=sessionMap('pull'),connections=sessionMap('connections');
const pairing=id=>{const e=state.executors[id];if(!nonempty(e?.pairingId)||!Number.isSafeInteger(e.pairingGeneration)||e.pairingGeneration<1)fail('E_PAIRING');return {providerId:state.providerId,executorId:id,pairingId:e.pairingId,pairingGeneration:e.pairingGeneration};};
const activePairing=p=>{const e=state.executors[p.executorId];return e&&!e.revocation&&!e.revokedAt&&nonempty(e.pairingId)&&Number.isSafeInteger(e.pairingGeneration)&&e.pairingGeneration>0&&p.providerId===state.providerId&&p.pairingId===e.pairingId&&p.pairingGeneration===e.pairingGeneration;};
const retire=executorId=>{pullSessions.delete(executorId);for(const [ticket,p]of tickets)if(p.executorId===executorId)tickets.delete(ticket);for(const [key,p]of connections)if(p.executorId===executorId)connections.delete(key);for(const [ws,p]of sockets)if((p.executorId??p)===executorId){sockets.delete(ws);if(ws.readyState===0||ws.readyState===1)ws.close(1008,'Pairing retired');}};
// Offer is a scoped wake hint, never an executable task or execution permission.
const notify=(executorId,jobId)=>{for(const [ws,p]of sockets)if((!executorId||(p.executorId??p)===executorId)&&activePairing(p)&&ws.readyState===1){
  const j=jobId&&state.jobs[jobId],e=state.executors[p.executorId??p];
  const offer=j?.state==='queued'&&!j.cancelled&&j.targetExecutorId===(p.executorId??p)&&
    j.targetPairingId===p.pairingId&&j.targetGrantId===e?.grantId?{jobId:j.jobId}:null;
  try{ws.send(JSON.stringify({type:'notify',...(offer?{offer}:{})}));}catch{ws.close();}
}};
function identity(j){const a=j.assignment,e=state.executors[a.executorId],legacy=!Object.hasOwn(a,'pairingId')&&!Object.hasOwn(a,'pairingGeneration');if(!nonempty(a.assignmentId)||!nonempty(a.claimId)||!nonempty(j.jobId)||(!legacy&&bindingKeys.some(k=>!Object.hasOwn(a,k)))||(Object.hasOwn(a,'jobId')&&a.jobId!==j.jobId))fail('E_BINDING');return {providerId:legacy&&!Object.hasOwn(a,'providerId')?state.providerId:a.providerId,executorId:a.executorId,pairingId:legacy?e?.legacyPairingId:a.pairingId,pairingGeneration:legacy?e?.legacyPairingGeneration:a.pairingGeneration,attemptEpoch:Object.hasOwn(a,'attemptEpoch')?a.attemptEpoch:1,claimId:a.claimId,jobId:j.jobId,assignmentId:a.assignmentId};}
const bindingFor=identity;
function owned(b,id){if(!nonempty(b.assignmentId))fail('E_SCHEMA');const j=Object.values(state.jobs).find(j=>j.assignment?.assignmentId===b.assignmentId&&j.assignment.executorId===id);if(!j)fail('E_ASSIGNMENT');const bound=identity(j);if(!activePairing(bound))fail('E_PAIRING');if(!validAttempt(j,bound)||(Object.hasOwn(j,'attemptEpoch')?j.attemptEpoch:1)!==bound.attemptEpoch)fail('E_ATTEMPT');if(!Number.isFinite(j.assignment.leaseUntil))fail('E_LEASE');if(b.binding){exact(b.binding,bindingKeys);for(const k of bindingKeys)if(b.binding[k]!==bound[k])fail(k==='attemptEpoch'?'E_ATTEMPT':'E_BINDING');}else if(Object.hasOwn(b,'binding'))fail('E_SCHEMA');for(const k of bindingKeys)if(Object.hasOwn(b,k)&&b[k]!==bound[k])fail(k==='attemptEpoch'?'E_ATTEMPT':'E_BINDING');return j;}
const assertBinding=(j,b)=>{if(!Object.hasOwn(b,'binding'))return;const expected=identity(j);exact(b.binding,bindingKeys);for(const k of bindingKeys)if(b.binding[k]!==expected[k])fail(k==='attemptEpoch'?'E_ATTEMPT':'E_BINDING');};
function validRunRef(ref,j){exact(ref,runRefKeys);if(runRefKeys.some(k=>!nonempty(ref[k])))fail('E_RUN_REF');if(ref.requestId!=='cloud:'+j.assignment.assignmentId)fail('E_RUN_REF');if(ref.sourceHash!==j.task.sourceHash||ref.manifestHash!==j.task.manifestHash)fail('E_TASK');}
const liveLease=j=>{if(j.cancelled||!Number.isFinite(j.assignment.leaseUntil)||j.assignment.leaseUntil<=clock())fail('E_LEASE');};
function currentPermit(j){if(!j.permit||!nonempty(j.permit.permitId))fail('E_LEASE');const bound=identity(j);if((Object.hasOwn(j.assignment,'pairingId')||Object.hasOwn(j.permit,'pairingId')||Object.hasOwn(j.permit,'pairingGeneration'))&&bindingKeys.some(k=>!Object.hasOwn(j.permit,k)))fail('E_BINDING');for(const k of bindingKeys)if(Object.hasOwn(j.permit,k)&&j.permit[k]!==bound[k])fail(k==='attemptEpoch'?'E_ATTEMPT':'E_BINDING');if(!Number.isFinite(j.permit.leaseUntil))fail('E_LEASE');validRunRef(j.permit.runRef,j);if(canonical(j.permit.runRef)!==canonical(j.runRef))fail('E_RUN_REF');return {...j.permit,...bound};}

// These durable facts never turn an old assignment into a fresh execution.
const controlFields=j=>j.controlProtocol===2?{controlProtocol:2,controlGeneration:j.assignment.controlGeneration}:{};
function currentControl(j){
  const e=state.executors[j.assignment.executorId];
  if(j.controlProtocol!==2||j.assignment.controlProtocol!==2||e.controlProtocol!==2)fail('E_CONTROL_PROTOCOL');
  if(e.suspendedAt)fail('E_CLOUD_STOPPED');
  if(!j.targetGrantId||j.targetGrantId!==e.grantId||!uuid(j.assignment.controlGeneration)||
    j.assignment.controlGeneration!==e.controlGeneration)fail('E_CONTROL_GENERATION');
  if(!e.capabilities?.some(t=>canonical(t)===canonical(j.task)))fail('E_GRANT');
  if(j.submittedBy){
    const client=state.clients[j.submittedBy];
    if(!client||client.revokedAt||client.executorId!==j.assignment.executorId||
      client.pairingId!==e.pairingId||client.grantId!==e.grantId||
      !client.tasks?.some(t=>canonical(t)===canonical(j.task)))fail('E_GRANT');
  }
  liveLease(j);
  if(j.receipt)fail('E_CONTROL_FINISHED');
  return controlFields(j);
}
// A closure is a separate immutable request. Keep the slot occupied until the
// same executor presents a new claim referencing that exact decision.
const closureFor=id=>state.requests['closed:'+id]?.answer;
const jobDigest=j=>hash({jobId:j.jobId,grantId:j.targetGrantId,task:j.task,params:j.params,target:j.target});
function originalClaimDigest(j,a){
  const record=state.requests[[a.executorId,a.pairingId,a.pairingGeneration,'claim',a.claimId].join(':')];
  if(!record?.answer?.assignment||!nonempty(record.digest)||
    canonical(record.answer.assignment)!==canonical({...a,task:j.task,params:j.params,target:j.target}))fail('E_ATTEMPT');
  return record.digest;
}
function validAttempt(j,bound){
  let current=j.assignment;
  if(bound.attemptEpoch===1)return !Object.hasOwn(current,'previousAssignmentId');
  if(!Number.isSafeInteger(bound.attemptEpoch)||bound.attemptEpoch<2||
    !uuid(current.previousAssignmentId)||!uuid(j.targetGrantId))return false;
  const digest=jobDigest(j);
  const stable=['providerId','executorId','pairingId','pairingGeneration','jobId','controlProtocol','controlGeneration'];
  while(current.attemptEpoch>1){
    const proof=closureFor(current.previousAssignmentId),old=proof?.assignment;
    if(!old||proof.kind!=='closed-unstarted'||proof.nextEpoch!==current.attemptEpoch||
      proof.jobDigest!==digest||proof.grantId!==j.targetGrantId||
      !Number.isSafeInteger(old.attemptEpoch)||old.attemptEpoch!==current.attemptEpoch-1||
      !uuid(old.assignmentId)||old.assignmentId!==current.previousAssignmentId||
      old.assignmentId===current.assignmentId||old.claimId===current.claimId||
      !stable.every(key=>old[key]===current[key])||state.requests['admission:'+old.assignmentId]||
      !Number.isFinite(proof.closedAt)||!(proof.closedAt<old.leaseUntil)||
      proof.claimDigest!==originalClaimDigest(j,old))return false;
    current=old;
  }
  return !Object.hasOwn(current,'previousAssignmentId');
}
function requireAttemptAuthority(j){
  const a=j.assignment,e=state.executors[a.executorId];
  if(j.targetExecutorId!==a.executorId||j.targetPairingId!==a.pairingId||
    !uuid(j.targetGrantId)||j.targetGrantId!==e.grantId||e.suspendedAt)fail('E_GRANT');
  if(j.controlProtocol===2)currentControl(j);
  else if(e.controlProtocol||a.controlProtocol||a.controlGeneration)fail('E_CONTROL_PROTOCOL');
  if(!e.capabilities?.some(t=>canonical(t)===canonical(j.task))||
    canonical(taskPin(state.taskRegistry[taskRegistryKey(j.task)]))!==canonical(j.task))fail('E_GRANT');
  if(j.submittedBy){
    const client=state.clients[j.submittedBy];
    if(!client||client.revokedAt||client.executorId!==a.executorId||client.pairingId!==a.pairingId||
      client.grantId!==j.targetGrantId||!client.tasks?.some(t=>canonical(t)===canonical(j.task)))fail('E_GRANT');
  }
}
function requireUnstarted(j){
  const a=j.assignment;
  // Unknown facts, including effect, permit, cancellation or receipt, fail closed.
  exact(j,['jobId','state','createdAt','task','params','target','targetExecutorId','targetPairingId',
    'targetGrantId','assignment','attemptEpoch'],['submittedBy','controlProtocol']);
  exact(a,[...bindingKeys,'leaseUntil'],['controlProtocol','controlGeneration','previousAssignmentId']);
  if(j.state!=='assigned'||!Number.isSafeInteger(j.attemptEpoch+1)||!uuid(a.assignmentId)||
    !nonempty(a.claimId)||state.requests['admission:'+a.assignmentId])fail('E_ATTEMPT');
  liveLease(j);
  requireAttemptAuthority(j);
  return originalClaimDigest(j,a);
}
function freshControl(b,executorId){
  const j=owned({assignmentId:b.binding?.assignmentId,binding:b.binding},executorId);
  const control=currentControl(j),permit=currentPermit(j);
  validRunRef(b.runRef,j);
  if(canonical(b.runRef)!==canonical(j.runRef))fail('E_RUN_REF');
  if(b.permitId!==permit.permitId||permit.leaseUntil<=clock())fail('E_LEASE');
  if(permit.controlProtocol!==2||permit.controlGeneration!==control.controlGeneration)fail('E_CONTROL_GENERATION');
  return j;
}
  const handler=async(req,res,publicRequest=false)=>{
    let afterCommit=null;
    try{
      if(req.method!=='POST')fail('E_METHOD');
      if(req.headers.origin&&!req.headers.origin.startsWith('chrome-extension://'))fail('E_ORIGIN');
      const path=new URL(req.url,'http://127.0.0.1').pathname;
      // Remote source is accepted only by the authenticated local admin route.
      const requestLimit=path==='/admin/program-deliver'?110000:65536;
      let text='';for await(const chunk of req){text+=chunk;if(Buffer.byteLength(text)>requestLimit)fail('E_LIMIT');}const b=JSON.parse(text||'{}');
      const admin=path.startsWith('/admin/');
      let executorId,client;
      const readOnly=readonlyRoutes.has(path)&&!(ledger&&['/v1/auth','/v1/pull-open'].includes(path));
      const answer=await serial(async()=>{
      if(admin){
        // Local administration is never served by the external HTTPS listener.
        if(publicRequest)fail('E_ROUTE');
        if(!secureEqual(req.headers.authorization,'Bearer '+credentials.adminToken))fail('E_AUTH');
      }else if(['/v1/submit','/v1/job-status','/v1/job-cancel','/v1/client-scope'].includes(path)){
        if(!publicRequest)fail('E_TLS_REQUIRED');
        const clientId=Object.keys(state.clients).find(id=>
          !state.clients[id].revokedAt&&
          secureEqual(req.headers.authorization,'Bearer '+state.clients[id].credential));
        if(!clientId)fail('E_AUTH');
        client={...state.clients[clientId],clientId};
        const target=state.executors[client.executorId];
        if(!target||target.revokedAt||target.revocation||target.pairingId!==client.pairingId||
          !client.grantId||client.grantId!==target.grantId)fail('E_AUTH');
      }else if(path!=='/v1/pair'){executorId=Object.keys(state.executors).find(id=>
        !state.executors[id].revokedAt&&secureEqual(req.headers.authorization,'Bearer '+state.executors[id].credential));
        if(!executorId)fail('E_AUTH');const revoked=state.executors[executorId].revocation;if(revoked&&(path!=='/v1/revoke'||b?.revocationId!==revoked.revocationId))fail('E_AUTH');}
        // Close the race between an authenticated queued request and client
        // revocation by checking the current grant within the serial queue.
        if(client){
          const live=state.clients[client.clientId];
          if(!live||live.revokedAt||live.credential!==client.credential||
            live.executorId!==client.executorId||live.pairingId!==client.pairingId||
            live.grantId!==client.grantId||
            (state.executors[live.executorId]?.revocation||state.executors[live.executorId]?.grantId!==live.grantId))fail('E_AUTH');
        }
        let out;
        switch(path){
          case '/v1/pair':{
            exact(b,['executorId','pairingCode']);if(!secureEqual(b.pairingCode,credentials.pairingCode)||!/^[-a-f0-9]{36}$/.test(b.executorId))fail('E_AUTH');
            const old=state.executors[b.executorId];
            // A shared pairing code must not silently replace an active browser.
            // Explicit revoke/unpair is required before issuing a new pairing generation.
            if(old&&!old.revokedAt&&!old.revocation)fail('E_PAIR_ACTIVE');
            if(old&&(!Number.isSafeInteger(old.pairingGeneration)||old.pairingGeneration<1||old.pairingGeneration>=Number.MAX_SAFE_INTEGER))fail('E_PAIRING');
            if(old)purgePairingPrograms(b.executorId,old.pairingId);
            const row={...old,credential:token(),pairedAt:clock(),pairingId:randomUUID(),pairingGeneration:(old?.pairingGeneration??0)+1,revokedAt:null};delete row.revocation;delete row.suspendedAt;if(row.controlProtocol===2)row.controlGeneration=randomUUID();state.executors[b.executorId]=row;
            out={...pairing(b.executorId),credential:row.credential};afterCommit=()=>retire(b.executorId);break;}
          case '/v1/revoke':{
 exact(b,['revocationId'],['pairingId','pairingGeneration']);if(!nonempty(b.revocationId)||b.revocationId.length>150)fail('E_SCHEMA');
 const e=state.executors[executorId],pair=pairing(executorId);for(const k of ['pairingId','pairingGeneration'])if(Object.hasOwn(b,k)&&b[k]!==pair[k])fail('E_PAIRING');
 if(e.revocation&&e.revocation.revocationId!==b.revocationId)fail('E_REVOCATION');
 out=e.revocation??{providerId:pair.providerId,pairingId:pair.pairingId,pairingGeneration:pair.pairingGeneration,revocationId:b.revocationId,revoked:true};
 if(!e.revocation&&e.controlProtocol===2)e.controlGeneration=randomUUID();
 e.revocation=out;
 for(const client of Object.values(state.clients))if(client.executorId===executorId&&client.pairingId===pair.pairingId)client.revokedAt??=clock()||1;
 purgePairingPrograms(executorId,pair.pairingId);afterCommit=()=>retire(executorId);break;}
 case '/v1/unpair':{
            exact(b,[]);const row=state.executors[executorId];
            if(row.controlProtocol===2)row.controlGeneration=randomUUID();
            row.revokedAt=clock()||1;row.credential=token();delete row.capabilities;delete row.grantId;
            purgePairingPrograms(executorId,row.pairingId);
            // Never erase historical Run, Result or receipt. Quarantine unclaimed old work.
            for(const j of Object.values(state.jobs))
              if(j.targetExecutorId===executorId&&j.targetPairingId===row.pairingId&&j.state==='queued')j.cancelled=true;
            for(const grant of Object.values(state.clients))
              if(grant.executorId===executorId&&grant.pairingId===row.pairingId)grant.revokedAt=clock()||1;
            out={revoked:true};break;}
          case '/v1/auth':{
            // WSS tickets are ephemeral and never change durable Job state.
            // HTTPS Pull may authenticate every recovery cycle without WSS;
            // avoid fsync/rename and prune expired unused tickets on each auth.
            exact(b,[]);
            const now=clock();
            for(const [key,old] of tickets)if(old.until<=now||!activePairing(old))tickets.delete(key);
            for(const [key,old] of connections)if(old.expiresAt<=now||!activePairing(old))connections.delete(key);
            const t=token(),pair=pairing(executorId),expiresAt=now+30000;
            tickets.set(t,{...pair,until:expiresAt});
            out={ticket:t,expiresAt,...pair};break;}
          case '/v1/capabilities':{
            exact(b,['tasks','grantId'],['controlProtocol']);controlOption(b);
            if(!Array.isArray(b.tasks)||b.tasks.length>32||
              typeof b.grantId!=='string'||!/^[-a-f0-9]{36}$/.test(b.grantId))
              fail('E_SCHEMA');
            for(const task of b.tasks){
              exact(task,['taskId','manifestHash','sourceHash'],['version']);
              if(!Object.hasOwn(task,'version')){const pin=Object.values(state.taskRegistry).find(p=>p.taskId===task.taskId&&p.manifestHash===task.manifestHash&&p.sourceHash===task.sourceHash);if(!pin)fail('E_TASK');task.version=pin.version;}
              if(typeof task.taskId!=='string'||!/^[a-f0-9]{64}$/.test(task.manifestHash)||
                !/^[a-f0-9]{64}$/.test(task.sourceHash))fail('E_SCHEMA');
            }
            const owner=state.executors[executorId];
            if(owner.retiredGrants?.[b.grantId])fail('E_GRANT_STALE');
            if(owner.grantId===b.grantId&&owner.suspendedAt)fail('E_CLOUD_STOPPED');
            if(owner.grantId&&owner.grantId!==b.grantId){
              // A delayed old connection cannot roll back a newer approval.
              owner.retiredGrants??={};
              owner.retiredGrants[owner.grantId]=clock()||1;
              // Old client credentials never expand into a new user approval.
              for(const grant of Object.values(state.clients))
                if(grant.executorId===executorId&&grant.pairingId===owner.pairingId&&
                  grant.grantId!==b.grantId)grant.revokedAt=clock()||1;
              // A new local approval generation cannot inherit queued requests.
              for(const job of Object.values(state.jobs))
                if(job.state==='queued'&&job.targetExecutorId===executorId&&
                  job.targetPairingId===owner.pairingId&&job.targetGrantId!==b.grantId)
                  job.cancelled=true;
            }
            if(owner.grantId!==b.grantId||canonical(owner.capabilities)!==canonical(b.tasks))pullSessions.delete(executorId);
            if(owner.grantId!==b.grantId)owner.suspendedAt=null;
            const protocolChanged=owner.controlProtocol!==b.controlProtocol;
            if(owner.grantId!==b.grantId||canonical(owner.capabilities)!==canonical(b.tasks)||protocolChanged||owner.suspendedAt){
              owner.controlGeneration=randomUUID();pullSessions.delete(executorId);
            }
            if(b.controlProtocol===2)owner.controlProtocol=2;
            else delete owner.controlProtocol;
            owner.grantId=b.grantId;owner.capabilities=b.tasks;
            out={accepted:true,...(b.controlProtocol===2?{controlProtocol:2,controlGeneration:owner.controlGeneration}:{})};break;
          }
          case '/v1/suspend':{
            exact(b,['grantId']);
            const owner=state.executors[executorId];
            if(!owner.grantId||owner.grantId!==b.grantId)fail('E_GRANT');
            if(!owner.suspendedAt&&owner.controlProtocol===2)owner.controlGeneration=randomUUID();
            owner.suspendedAt??=clock()||1;
            for(const j of Object.values(state.jobs))
              if(j.state==='queued'&&j.targetExecutorId===executorId&&
                j.targetPairingId===owner.pairingId&&j.targetGrantId===b.grantId)
                j.cancelled=true;
            pullSessions.delete(executorId);out={suspended:true,grantId:b.grantId};break;
          }
          case '/v1/pull-open':{
            // HTTPS bearer identity, current pairing, grant and exact capabilities.
            // The ephemeral session never grants execution without Claim + Permit.
            exact(b,['grantId','tasks']);const e=state.executors[executorId];
            if(e.suspendedAt)fail('E_CLOUD_STOPPED');
            if(!e.grantId||e.grantId!==b.grantId||!Array.isArray(b.tasks)||
              b.tasks.length>32||canonical(e.capabilities)!==canonical(b.tasks))fail('E_GRANT');
            const session={sessionId:randomUUID(),expiresAt:clock()+90000,
              grantId:b.grantId,pairingId:e.pairingId,pairingGeneration:e.pairingGeneration,
              tasksDigest:hash(b.tasks.map(t=>({taskId:t.taskId,manifestHash:t.manifestHash,sourceHash:t.sourceHash})))};
            pullSessions.set(executorId,session);
            out={...pairing(executorId),sessionId:session.sessionId,
              expiresAt:session.expiresAt,grantId:session.grantId};break;
          }
          case '/admin/close-attempt':{
            exact(b,['binding','grantId']);exact(b.binding,bindingKeys);
            const j=owned({assignmentId:b.binding.assignmentId,binding:b.binding},b.binding.executorId);
            if(b.grantId!==j.targetGrantId)fail('E_GRANT');
            const claimDigest=requireUnstarted(j);
            out=once('closed',j.assignment.assignmentId,b,()=>({kind:'closed-unstarted',
              assignment:structuredClone(j.assignment),grantId:b.grantId,claimDigest,
              jobDigest:jobDigest(j),closedAt:clock(),nextEpoch:j.attemptEpoch+1}));
            break;}
          case '/v1/claim':{
            exact(b,['claimId','tasks'],['grantId','pullSessionId','advanceFrom']);if(!Array.isArray(b.tasks)||b.tasks.length>32)fail('E_SCHEMA');for(const t of b.tasks){exact(t,['taskId','manifestHash','sourceHash'],['version']);if(Object.values(t).some(v=>!nonempty(v)))fail('E_SCHEMA');}
            const e=state.executors[executorId];if(Object.hasOwn(b,'grantId')&&(!e.grantId||b.grantId!==e.grantId))fail('E_GRANT');if(e.suspendedAt)fail('E_CLOUD_STOPPED');
            const s=pullSessions.get(executorId);
            const pullValid=nonempty(b.pullSessionId)&&s?.sessionId===b.pullSessionId&&
              s.expiresAt>clock()&&s.grantId===e.grantId&&s.pairingId===e.pairingId&&
              s.pairingGeneration===e.pairingGeneration&&
              s.tasksDigest===hash(b.tasks.map(t=>({taskId:t.taskId,manifestHash:t.manifestHash,sourceHash:t.sourceHash})));
            if(Object.hasOwn(b,'pullSessionId')&&!pullValid)fail('E_PULL_SESSION');
            // Transport proof is excluded from durable Claim idempotency.
            const claimBody={claimId:b.claimId,tasks:b.tasks,
              ...(Object.hasOwn(b,'advanceFrom')?{advanceFrom:b.advanceFrom}:{}),
              ...(Object.hasOwn(b,'grantId')?{grantId:b.grantId}:{})};
            const legacy=e.pairingId===e.legacyPairingId&&e.pairingGeneration===e.legacyPairingGeneration;
            const scope=legacy&&state.requests[executorId+':claim:'+b.claimId]?executorId+':claim':executorId+':'+e.pairingId+':'+e.pairingGeneration+':claim';
            // A legacy persisted claim answer may predate the explicit grantId field.
            // Only byte-identical old body plus the SAME currently approved grant
            // can reuse it. Never silently create another assignment.
            const cached=state.requests[scope+':'+b.claimId];
            if(cached&&!Object.hasOwn(b,'advanceFrom')&&Object.hasOwn(b,'grantId')&&cached.digest===hash({claimId:b.claimId,tasks:b.tasks})){
              if(cached.answer?.assignment){
                const priorJob=owned(cached.answer.assignment,executorId);
                if(priorJob.targetGrantId!==b.grantId)fail('E_GRANT');
              }
              out=structuredClone(cached.answer);
            }else out=once(scope,b.claimId,claimBody,()=>{
              const connected=[...sockets.values()].some(p=>(p.executorId??p)===executorId&&activePairing(p))||
                ledger&&[...connections.values()].some(p=>p.executorId===executorId&&p.expiresAt>clock()&&activePairing(p));
              if(!connected&&!pullValid)fail('E_CONNECTION');
              if(Object.hasOwn(b,'advanceFrom')){
                const j=owned({assignmentId:b.advanceFrom},executorId),proof=closureFor(b.advanceFrom);
                if(!proof||proof.kind!=='closed-unstarted'||proof.grantId!==b.grantId||
                  proof.claimDigest!==requireUnstarted(j)||proof.jobDigest!==jobDigest(j)||
                  canonical(proof.assignment)!==canonical(j.assignment)||proof.nextEpoch!==j.attemptEpoch+1||
                  !nonempty(b.claimId)||b.claimId===j.assignment.claimId||
                  !b.tasks.some(t=>canonical({...t,version:t.version??j.task.version})===canonical(j.task)))fail('E_ATTEMPT');
                j.attemptEpoch=proof.nextEpoch;
                j.assignment={...j.assignment,previousAssignmentId:b.advanceFrom,attemptEpoch:j.attemptEpoch,
                  assignmentId:randomUUID(),claimId:b.claimId,leaseUntil:clock()+90000};
                return {assignment:{...j.assignment,task:j.task,params:j.params,target:j.target}};
              }
              // Capacity and Claim are one database transaction. Expiry and
              // Stop do not prove retirement or absence of webpage effects.
              if(ledger&&Object.values(state.jobs).some(j=>j.assignment?.executorId===executorId&&!j.receipt))return {assignment:null};
              const j=Object.values(state.jobs).find(j=>j.state==='queued'&&!j.assignment&&!Object.hasOwn(j,'attemptEpoch')&&!j.cancelled&&
                j.targetExecutorId===executorId&&(j.controlProtocol!==2||e.controlProtocol===2)&&(!j.targetPairingId||j.targetPairingId===e.pairingId)&&
                (!j.targetGrantId||(Object.hasOwn(b,'grantId')&&j.targetGrantId===b.grantId&&j.targetGrantId===e.grantId))&&
                b.tasks.some(t=>t.taskId===j.task.taskId&&t.manifestHash===j.task.manifestHash&&t.sourceHash===j.task.sourceHash&&(!Object.hasOwn(t,'version')||t.version===j.task.version))&&
                canonical(taskPin(state.taskRegistry[taskRegistryKey(j.task)]??j.task))===canonical(j.task));
              if(!j)return {assignment:null};j.state='assigned';j.attemptEpoch=1;j.assignment={...pairing(executorId),assignmentId:randomUUID(),attemptEpoch:1,jobId:j.jobId,claimId:b.claimId,leaseUntil:clock()+90000,...(j.controlProtocol===2?{controlProtocol:2,controlGeneration:e.controlGeneration}:{})};return {assignment:{...j.assignment,task:j.task,params:j.params,target:j.target}};});
            if(out.assignment){const j=owned(out.assignment,executorId);if(closureFor(j.assignment.assignmentId))fail('E_ATTEMPT');
              if(j.controlProtocol===2)currentControl(j);
              out.assignment={...out.assignment,...identity(j)};
              if(j.assignment.previousAssignmentId)out.assignment.closure=closureFor(j.assignment.previousAssignmentId);}break;}
          case '/v1/admission':{
            exact(b,['assignmentId','runRef'],[...bindingKeys,'binding','resultAllowed']);const j=owned(b,executorId);assertBinding(j,b);
            if(closureFor(j.assignment.assignmentId))fail('E_ATTEMPT');
            if(Object.hasOwn(b,'resultAllowed')&&typeof b.resultAllowed!=='boolean')fail('E_SCHEMA');
            const e=state.executors[executorId];if(j.targetGrantId&&j.targetGrantId!==e.grantId)fail('E_GRANT');if(e.suspendedAt)fail('E_CLOUD_STOPPED');
            if(j.assignment.previousAssignmentId){
              if(!b.binding)fail('E_BINDING');
              requireAttemptAuthority(j);
            }else if(j.controlProtocol===2)currentControl(j);
            validRunRef(b.runRef,j);if(j.targetGrantId&&b.runRef.grantId!==j.targetGrantId)fail('E_RUN_REF');liveLease(j);if(j.permit)currentPermit(j);
            out=once('admission',b.assignmentId,b,()=>{j.runRef=b.runRef;j.resultAllowed=b.resultAllowed===true;j.state='admitted';j.permit={...identity(j),...controlFields(j),permitId:randomUUID(),assignmentId:b.assignmentId,runRef:b.runRef,leaseUntil:j.assignment.leaseUntil};return j.permit;});out={...out,...identity(j)};break;}
          case '/v1/start-ticket':{
            exact(b,['binding','runRef','permitId','startId','challenge']);
            if(!uuid(b.challenge)||![b.runRef?.requestId,b.runRef?.runId].includes(b.startId))fail('E_SCHEMA');
            const j=freshControl(b,executorId),now=clock();
            if(j.startTicket&&j.startTicket.expiresAt<=now)fail('E_START_TICKET_EXPIRED');
            out=once('start-ticket',j.jobId,b,()=>{
              const ticket={...identity(j),runRef:j.runRef,permitId:j.permit.permitId,...controlFields(j),
                startId:b.startId,challenge:b.challenge,ticketId:randomUUID(),issuedAt:now,
                expiresAt:Math.min(now+5000,j.assignment.leaseUntil,j.permit.leaseUntil)};
              j.startTicket=ticket;return ticket;
            });break;}
          case '/v1/control-fence':{
            exact(b,['binding','runRef','permitId','ticketId','controlGeneration','requestId','requestDigest','effectId','challenge']);
            if(!uuid(b.challenge)||!nonempty(b.requestId)||b.requestId.length>512||
              !nonempty(b.effectId)||b.effectId.length>512||typeof b.requestDigest!=='string'||!/^[a-f0-9]{64}$/.test(b.requestDigest))fail('E_SCHEMA');
            const j=freshControl(b,executorId),now=clock(),ticket=j.startTicket;
            if(b.controlGeneration!==j.assignment.controlGeneration)fail('E_CONTROL_GENERATION');
            if(!ticket||ticket.ticketId!==b.ticketId||ticket.permitId!==b.permitId||
              ticket.controlGeneration!==b.controlGeneration||canonical(ticket.runRef)!==canonical(b.runRef))fail('E_START_TICKET');
            if(!Object.hasOwn(j,'startConsumedAt')&&ticket.expiresAt<=now)fail('E_START_TICKET_EXPIRED');
            out=once('control-fence:'+executorId+':'+j.jobId,b.effectId,b,()=>{
              // The first fence consumes only this startup window, atomically
              // with its durable answer. Later effects keep the original ticket
              // identity but obtain fresh authority and their own bounded TTL.
              j.startConsumedAt??=now;
              return {...identity(j),runRef:j.runRef,
              permitId:b.permitId,ticketId:b.ticketId,...controlFields(j),requestId:b.requestId,
              requestDigest:b.requestDigest,effectId:b.effectId,challenge:b.challenge,fenceId:randomUUID(),
              issuedAt:now,expiresAt:Math.min(now+2000,j.assignment.leaseUntil,j.permit.leaseUntil)};},512);
            if(out.expiresAt<=now)fail('E_CONTROL_FENCE_EXPIRED');
            break;}
          case '/v1/renew':{
            exact(b,['assignmentId','permitId'],[...bindingKeys,'binding']);const j=owned(b,executorId);assertBinding(j,b);const permit=currentPermit(j),e=state.executors[executorId];
            if(j.controlProtocol===2)currentControl(j);
            if(!nonempty(b.permitId)||permit.permitId!==b.permitId||!Number.isFinite(permit.leaseUntil)||permit.leaseUntil<=clock()||j.cancelled||j.assignment.leaseUntil<=clock()||(j.targetGrantId&&j.targetGrantId!==e.grantId)||e.suspendedAt)fail('E_LEASE');
            j.assignment.leaseUntil=clock()+90000;j.permit={...permit,leaseUntil:j.assignment.leaseUntil};out={leaseUntil:j.assignment.leaseUntil};break;}
          case '/v1/cancel':{
            exact(b,['assignmentId'],[...bindingKeys,'binding']);
            const j=owned(b,executorId);assertBinding(j,b);
            if(j.receipt){out={cancelled:false,alreadyFinished:true};break;}
            j.cancelled=true;j.cancelledAt??=clock()||1;
            out={cancelled:true,alreadyFinished:false};break;}
          case '/v1/cancellation':{
            exact(b,['assignmentId'],[...bindingKeys,'binding']);const j=owned(b,executorId);out={cancelled:Boolean(j.cancelled),leaseUntil:j.assignment.leaseUntil};break;}
          case '/v1/receipt':{
            exact(b,['assignmentId','receiptKey','runRef','result'],[...bindingKeys,'binding']);const j=owned(b,executorId);assertBinding(j,b);validRunRef(b.runRef,j);
            if(!j.permit||canonical(j.runRef)!==canonical(b.runRef))fail('E_RUN_REF');if(b.receiptKey!==b.runRef.resultId)fail('E_RECEIPT_KEY');currentPermit(j);
            out=once('receipt',b.receiptKey,b,digest=>{if(!b.result||typeof b.result!=='object'||Array.isArray(b.result)||(ledger&&b.result.retirementState!=='released'))fail('E_RESULT_SCOPE');
              const visibility=b.result.visibility??'status-only';
              if(visibility==='status-only'){const allowed=new Set(['visibility','state','retirementState']);if(Object.keys(b.result).some(k=>!allowed.has(k))||!['completed','failed','stopped','interrupted'].includes(b.result.state)|| (Object.hasOwn(b.result,'retirementState')&&b.result.retirementState!=='released'))fail('E_RESULT_SCOPE');}
              else if(visibility==='full'&&j.resultAllowed===true){exact(b.result,['visibility','runId','resultId','revision','state','sourceHash','retirementState'],['valueWire','error']);if(b.result.runId!==j.runRef.runId||b.result.resultId!==j.runRef.resultId||b.result.sourceHash!==j.runRef.sourceHash||b.result.revision?.sourceHash!==j.runRef.sourceHash||!['completed','failed','stopped','interrupted'].includes(b.result.state)||b.result.retirementState!=='released')fail('E_RESULT_SCOPE');}
              else fail('E_RESULT_SCOPE');
              j.receipt={receiptId:randomUUID(),receivedAt:clock(),digest,result:b.result};j.state='received';return {receiptId:j.receipt.receiptId,digest:j.receipt.digest};});break;}
          case '/v1/reconcile':exact(b,[]);out={...pairing(executorId),assignments:Object.values(state.jobs).filter(j=>j.assignment?.executorId===executorId&&activePairing(identity(j))).map(j=>{owned({assignmentId:j.assignment.assignmentId},executorId);return {...identity(j),...controlFields(j),
              ...(closureFor(j.assignment.assignmentId)?{closed:closureFor(j.assignment.assignmentId)}:{}),
              ...(j.assignment.previousAssignmentId?{closure:closureFor(j.assignment.previousAssignmentId)}:{}),
              runRef:j.runRef??null,permit:j.permit?currentPermit(j):null,cancelled:!!j.cancelled,leaseUntil:j.assignment.leaseUntil,receipt:j.receipt?{receiptId:j.receipt.receiptId,digest:j.receipt.digest}:null};})};break;
          case '/admin/program-deliver':{
            // Durable, immutable delivery is NOT a Run or installation.
            exact(b,['requestKey','targetExecutorId','package']);
            if(typeof b.requestKey!=='string'||!b.requestKey||b.requestKey.length>150)fail('E_SCHEMA');
            const pkg=await verifyTaskPackage(b.package);
            const owner=state.executors[b.targetExecutorId];
            if(!owner||owner.revokedAt||owner.revocation)fail('E_EXECUTOR_TARGET');
            const pin=registeredTask(pkg.manifest,pkg.manifestHash);
            const key=taskRegistryKey(pin),old=state.taskRegistry[key];
            if(old&&canonical(old)!==canonical(pin))fail('E_TASK_CONFLICT');
            const pair=pairing(b.targetExecutorId);
            out=once('program-deliver:'+b.targetExecutorId+':'+pair.pairingId,
              b.requestKey,{pin:taskPin(pin),sourceHash:pin.sourceHash},()=>{
                const pending=Object.values(state.programDeliveries).filter(row=>
                  row.targetExecutorId===b.targetExecutorId&&
                  row.pairingId===pair.pairingId&&!row.receivedAt);
                if(pending.length>=16)fail('E_DELIVERY_LIMIT');
                const deliveryId=randomUUID();
                state.programDeliveries[deliveryId]={deliveryId,targetExecutorId:b.targetExecutorId,
                  pairingId:pair.pairingId,pairingGeneration:pair.pairingGeneration,
                  package:pkg,task:taskPin(pin),title:pkg.manifest.title,
                  siteOrigins:pkg.manifest.siteOrigins,createdAt:clock(),receivedAt:null};
                state.taskRegistry[key]=pin;
                return {deliveryId,task:taskPin(pin)};
              });break;}
          case '/v1/program-inbox':{
            exact(b,[]);
            const pair=pairing(executorId);
            out={programs:Object.values(state.programDeliveries).filter(row=>
              row.targetExecutorId===executorId&&row.pairingId===pair.pairingId&&
              row.pairingGeneration===pair.pairingGeneration&&!row.receivedAt&&row.package)
              .map(({deliveryId,task,title,siteOrigins,createdAt})=>
                ({deliveryId,...task,title,siteOrigins,createdAt}))};
            break;}
          case '/v1/program-fetch':{
            exact(b,['deliveryId']);
            const pair=pairing(executorId),row=state.programDeliveries[b.deliveryId];
            if(!row||row.targetExecutorId!==executorId||row.pairingId!==pair.pairingId||
              row.pairingGeneration!==pair.pairingGeneration||row.receivedAt||!row.package)
              fail('E_DELIVERY');
            out={deliveryId:row.deliveryId,package:structuredClone(row.package)};
            break;}
          case '/v1/program-received':{
            exact(b,['deliveryId','manifestHash']);
            const pair=pairing(executorId),row=state.programDeliveries[b.deliveryId];
            if(!row||row.targetExecutorId!==executorId||row.pairingId!==pair.pairingId||
              row.pairingGeneration!==pair.pairingGeneration||row.task.manifestHash!==b.manifestHash)
              fail('E_DELIVERY');
            if(!row.receivedAt){row.receivedAt=clock()||1;delete row.package;}
            out={received:true,deliveryId:row.deliveryId};
            break;}
          case '/admin/register':{
            // Only a local administrator can register a verified fixed manifest.
            // The route deliberately rejects sourceUtf8, JS, shell and CDP input.
            exact(b,['manifest','manifestHash']);const task=registeredTask(b.manifest,b.manifestHash),
              key=taskRegistryKey(task),existing=state.taskRegistry[key];
            if(existing&&canonical(existing)!==canonical(task))fail('E_TASK_CONFLICT','Version already bound to another digest');
            state.taskRegistry[key]=task;out={task:taskPin(task),siteOrigins:task.manifest.siteOrigins};break;}
          case '/admin/executors':{
            exact(b,[]);out={executors:Object.entries(state.executors).map(([id,row])=>({
              executorId:id,pairedAt:row.pairedAt,revoked:!!row.revokedAt,
              connected:[...sockets.values()].some(p=>(p.executorId??p)===id)}))};break;}
          case '/v1/client-list':{
            exact(b,[],['offset','limit']);
            const offset=b.offset??0,limit=b.limit??50;
            if(!Number.isSafeInteger(offset)||offset<0||offset>1000000||
              !Number.isSafeInteger(limit)||limit<1||limit>50)fail('E_SCHEMA');
            const owner=state.executors[executorId];
            const clients=Object.entries(state.clients).filter(([,c])=>
              !c.revokedAt&&c.executorId===executorId&&
              c.pairingId===owner.pairingId&&c.grantId===owner.grantId)
              .sort((a,b)=>b[1].createdAt-a[1].createdAt||a[0].localeCompare(b[0]));
            const visible=clients.slice(offset,offset+limit);
            out={total:clients.length,offset,nextOffset:offset+visible.length<clients.length?
              offset+visible.length:null,clients:visible.map(([clientId,c])=>({
                clientId,label:c.label||'外部客户端',createdAt:c.createdAt,
                tasks:(Array.isArray(c.tasks)?c.tasks:[]).map(pin=>({taskId:pin.taskId,version:pin.version})),
                allowResult:c.allowResult===true
              }))};break;
          }
          case '/v1/client-grant':{
            exact(b,['grantId','tasks','allowResult','label']);
            const owner=state.executors[executorId];
            if(!owner.grantId||owner.grantId!==b.grantId||owner.suspendedAt)
              fail('E_CLOUD_STOPPED');
            if(typeof b.label!=='string'||!b.label.trim()||b.label.trim().length>60||
              /[\x00-\x1f\x7f]/.test(b.label)||typeof b.allowResult!=='boolean')
              fail('E_CLIENT_SCOPE');
            const pinned=pinnedClientTasks(owner,b.tasks);
            if(Object.values(state.clients).filter(c=>!c.revokedAt&&
              c.executorId===executorId&&c.pairingId===owner.pairingId&&
              c.grantId===owner.grantId).length>=100)fail('E_CLIENT_LIMIT');
            const clientId=randomUUID(),credential=token();
            state.clients[clientId]={executorId,pairingId:owner.pairingId,grantId:owner.grantId,
              label:b.label.trim(),tasks:pinned,allowResult:b.allowResult,credential,
              createdAt:clock(),revokedAt:null};
            out={clientId,credential};break;
          }
          case '/v1/client-revoke':{
            exact(b,['clientId']);
            const owner=state.executors[executorId],c=state.clients[b.clientId];
            if(typeof b.clientId!=='string'||!c||c.executorId!==executorId||
              c.pairingId!==owner.pairingId||c.grantId!==owner.grantId)fail('E_CLIENT');
            c.revokedAt??=clock()||1;out={revoked:true};break;
          }
          case '/admin/client-grant':{
            exact(b,['executorId','tasks','allowResult']);
            const row=state.executors[b.executorId];
            if(!row||row.revokedAt||!row.grantId||row.suspendedAt)fail('E_EXECUTOR_TARGET');
            if(typeof b.allowResult!=='boolean')fail('E_CLIENT_SCOPE');
            const pinned=pinnedClientTasks(row,b.tasks);
            const clientId=randomUUID(),credential=token();
            state.clients[clientId]={executorId:b.executorId,pairingId:row.pairingId,
              grantId:row.grantId,tasks:pinned,allowResult:b.allowResult,
              credential,createdAt:clock(),revokedAt:null};
            out={clientId,executorId:b.executorId,tasks:pinned,
              allowResult:b.allowResult,credential};
            break;
          }
          case '/admin/client-revoke':{
            exact(b,['clientId']);
            if(typeof b.clientId!=='string'||!state.clients[b.clientId])fail('E_CLIENT');
            state.clients[b.clientId].revokedAt=clock()||1;
            out={revoked:true};break;
          }
          case '/admin/clients':{
            exact(b,[]);
            out={clients:Object.entries(state.clients).map(([clientId,c])=>({
              clientId,executorId:c.executorId,createdAt:c.createdAt,
              taskCount:c.tasks?.length??0,allowResult:c.allowResult===true,
              revoked:!!c.revokedAt
            }))};break;
          }
          case '/admin/tasks':{
            exact(b,[]);out={tasks:Object.values(state.taskRegistry).map(task=>({...taskPin(task),
              title:task.manifest.title,siteOrigins:task.manifest.siteOrigins}))};break;}
          case '/admin/seed':{
            if(Object.hasOwn(b,'task')){exact(b,['requestKey','params','target','task'],['targetExecutorId','controlProtocol']);exact(b.task,['taskId','version']);const task=state.taskRegistry[b.task.taskId+'@'+b.task.version];if(!task)fail('E_TASK');Object.assign(b,taskPin(task));delete b.task;if(!b.targetExecutorId){const eligible=Object.entries(state.executors).filter(([,row])=>!row.revokedAt&&!row.revocation);if(eligible.length!==1)fail('E_EXECUTOR_TARGET');b.targetExecutorId=eligible[0][0];}}

            // Old seed/form requests retain their original requestKey/digest so pre-R5 provider restarts remain strictly idempotent.
            const legacy=!Object.hasOwn(b,'taskId');
            exact(b,legacy?['requestKey','params','target']:['requestKey','taskId','version','manifestHash','sourceHash','params','target','targetExecutorId'],legacy?['targetExecutorId','controlProtocol']:['controlProtocol']);const control=controlOption(b);
            const candidates=Object.entries(state.executors).filter(([,row])=>!row.revokedAt);
            const targetExecutorId=b.targetExecutorId??(candidates.length===1?candidates[0][0]:null);
            if(typeof targetExecutorId!=='string'||!state.executors[targetExecutorId]||state.executors[targetExecutorId].revokedAt)fail('E_EXECUTOR_TARGET');
            if(state.requests['seed:'+b.requestKey])fail('E_REQUEST_CONFLICT');
            if(!legacy&&(!Object.hasOwn(b,'version')||!Object.hasOwn(b,'manifestHash')||!Object.hasOwn(b,'sourceHash')))fail('E_SCHEMA','Provide the entire immutable task identity');
            const task=legacy?builtinTask:state.taskRegistry[String(b.taskId)+'@'+String(b.version)];
            if(!task||(!legacy&&canonical(taskPin(task))!==canonical({taskId:b.taskId,version:b.version,manifestHash:b.manifestHash,sourceHash:b.sourceHash})))fail('E_TASK','Task is not in the local immutable registry');
            const target=validateCloudTarget(b.target,task.manifest.siteOrigins);
            if(legacy&&(new URL(target.url).origin!=='http://127.0.0.1:43111'||new URL(target.url).pathname!=='/demo-form.html'))fail('E_TARGET');
            const params=validateTaskParams(task.manifest.paramsSchema,b.params??{}),pin=taskPin(task),owner=state.executors[targetExecutorId];
            if(!legacy&&(!owner.grantId||!owner.capabilities?.some(t=>t.taskId===pin.taskId&&t.manifestHash===pin.manifestHash&&t.sourceHash===pin.sourceHash)))fail('E_GRANT','Target Executor has not approved this Task');
            if(legacy&&owner.grantId&&owner.capabilities&&!owner.capabilities.some(t=>t.taskId===pin.taskId&&t.manifestHash===pin.manifestHash&&t.sourceHash===pin.sourceHash))fail('E_GRANT','Target Executor has not approved this Task');
            out=once('seed:'+(legacy?'legacy':targetExecutorId+':'+owner.pairingId),b.requestKey,{task:pin,params,target,targetExecutorId,...control},()=>{
              if(owner.suspendedAt)fail('E_CLOUD_STOPPED');
              const jobId=randomUUID();state.jobs[jobId]={jobId,state:'queued',createdAt:clock(),task:pin,params,target,targetExecutorId,targetPairingId:owner.pairingId,targetGrantId:owner.grantId,...control};return {jobId};});break;}
          case '/v1/submit':{
            // HTTPS caller is bound to one active paired Executor, not arbitrary
            // installed Tasks or browsers. Reuse the immutable Task registry.
            exact(b,['requestKey','taskId','version','manifestHash','sourceHash','params','target'],['controlProtocol']);const control=controlOption(b);
            if(!nonempty(b.requestKey)||b.requestKey.length>150)fail('E_SCHEMA');
            const task=state.taskRegistry[String(b.taskId)+'@'+String(b.version)];
            if(!task||canonical(taskPin(task))!==canonical({
              taskId:b.taskId,version:b.version,manifestHash:b.manifestHash,
              sourceHash:b.sourceHash}))fail('E_TASK');
            const target=validateCloudTarget(b.target,task.manifest.siteOrigins);
            const params=validateTaskParams(task.manifest.paramsSchema,b.params??{});
            const pin=taskPin(task);
            const owner=state.executors[client.executorId];
            if(!client.tasks?.some(t=>canonical(t)===canonical(pin)))fail('E_CLIENT_SCOPE');
            if(!owner.grantId||!owner.capabilities?.some(t=>
              t.taskId===pin.taskId&&t.manifestHash===pin.manifestHash&&t.sourceHash===pin.sourceHash))
              fail('E_GRANT','Target Executor has not approved this Task');
            out=once('external:'+client.clientId+':'+client.pairingId,b.requestKey,
              {task:pin,params,target,executorId:client.executorId,...control},()=>{
                if(owner.suspendedAt)fail('E_CLOUD_STOPPED');
                // Persisted limits survive restart. Check only inside the
                // first-admission callback: idempotent retries of the same
                // requestKey must still return their original JobId.
                const recent=Object.values(state.jobs).filter(j=>
                  j.submittedBy===client.clientId&&j.createdAt>clock()-60000).length;
                const queued=Object.values(state.jobs).filter(j=>
                  j.submittedBy===client.clientId&&j.state==='queued'&&!j.cancelled).length;
                if(recent>=60||queued>=100)fail('E_QUEUE_LIMIT');
                const jobId=randomUUID();
                state.jobs[jobId]={jobId,state:'queued',createdAt:clock(),
                  task:pin,params,target,targetExecutorId:client.executorId,
                  targetPairingId:client.pairingId,targetGrantId:owner.grantId,submittedBy:client.clientId,...control};
                return {jobId};
              });
            break;
          }
          case '/v1/client-scope':{
            // An authenticated external client may read only its OWN immutable
            // task pins and result-consent scope. No admin or executor token,
            // internal credentials, or executable source is exposed.
            exact(b,[],['includeTaskSchemas','includeAvailability']);
            if(Object.hasOwn(b,'includeTaskSchemas')&&typeof b.includeTaskSchemas!=='boolean')fail('E_SCHEMA');
            if(Object.hasOwn(b,'includeAvailability')&&typeof b.includeAvailability!=='boolean')fail('E_SCHEMA');
            out={clientId:client.clientId,providerId:state.providerId,
              executorId:client.executorId,grantId:client.grantId,
              tasks:structuredClone(client.tasks),allowResult:client.allowResult===true};
            if(b.includeAvailability===true){
              const owner=state.executors[client.executorId],session=pullSessions.get(client.executorId);
              const socket=[...sockets.values()].some(value=>(value.executorId??value)===client.executorId);
              const pull=session?.expiresAt>clock()&&session.grantId===owner.grantId&&
                session.pairingId===owner.pairingId&&session.pairingGeneration===owner.pairingGeneration;
              out.availability={state:owner.suspendedAt?'NOT_AUTHORIZED':socket||pull?'READY':'NOT_CONNECTED',
                transport:owner.suspendedAt?'none':socket?'wss':pull?'https-pull':'none'};
            }
            if(b.includeTaskSchemas===true){
              // A trusted BFF can render a form for ONLY this Client's approved
              // registry pins. Never return manifests, program bytes or credentials.
              out.taskCatalog=client.tasks.map(pin=>{
                const task=state.taskRegistry[taskRegistryKey(pin)];
                if(!task||canonical(taskPin(task))!==canonical(pin))fail('E_CLIENT_SCOPE');
                return {...taskPin(task),title:task.manifest.title,
                  siteOrigins:structuredClone(task.manifest.siteOrigins),
                  paramsSchema:structuredClone(task.manifest.paramsSchema)};
              });
            }
            break;
          }
          case '/v1/job-cancel':{
            exact(b,['jobId']);
            const j=clientJob(b.jobId,client);
            if(j.receipt){out={jobId:j.jobId,cancelled:false,alreadyFinished:true};break;}
            j.cancelled=true;j.cancelledAt??=clock()||1;
            out={jobId:j.jobId,cancelled:true,alreadyFinished:false};
            break;
          }
          case '/v1/job-status':{
            // A BFF may lose the submit response before persisting JobId.
            // Recover only the original request in this exact client/pairing
            // namespace. This observation never calls once() or dispatches.
            exact(b,[],['jobId','requestKey','includeEvidence']);
            if(Object.hasOwn(b,'jobId')===Object.hasOwn(b,'requestKey'))fail('E_SCHEMA');
            if(Object.hasOwn(b,'includeEvidence')&&typeof b.includeEvidence!=='boolean')fail('E_SCHEMA');
            let jobId=b.jobId;
            if(Object.hasOwn(b,'requestKey')){
              if(!nonempty(b.requestKey)||b.requestKey.length>150)fail('E_SCHEMA');
              const scope='external:'+client.clientId+':'+client.pairingId+':';
              jobId=state.requests[scope+b.requestKey]?.answer?.jobId;
            }
            const j=clientJob(jobId,client);
            const status=j.receipt?.result?.state||
              (j.cancelled?(j.runRef?'OUTCOME_UNKNOWN':'cancelled'):
                j.state==='admitted'&&j.assignment?.leaseUntil<=clock()?'OUTCOME_UNKNOWN':
                j.state==='assigned'&&j.assignment?.leaseUntil<=clock()?'expired_before_admission':
                j.state);
            const full=j.receipt?.result;
            out={jobId:j.jobId,state:status,receiptConfirmed:!!j.receipt};
            if(b.includeEvidence===true&&full?.retirementState==='released')
              out.retirementState='released';
            if(client.allowResult===true&&j.resultAllowed===true&&full?.visibility==='full'){
              out.result={state:full.state,
                ...(Object.hasOwn(full,'valueWire')?{valueWire:full.valueWire}:{}),
                ...(Object.hasOwn(full,'error')?{error:full.error}:{})};
              // Correlated IDs only; never expose raw Run or page data unless
              // both Browser and authenticated client approved full results.
              if(j.runRef&&j.receipt?.receiptId&&j.receipt?.digest)
                out.trace={requestId:j.runRef.requestId,runId:j.runRef.runId,
                  resultId:j.runRef.resultId,receiptId:j.receipt.receiptId,
                  receiptDigest:j.receipt.digest};
              if(b.includeEvidence===true&&j.assignment?.assignmentId)
                out.assignmentId=j.assignment.assignmentId;
            }
            break;
          }
          case '/admin/cancel':exact(b,['jobId']);if(!state.jobs[b.jobId])fail('E_JOB');state.jobs[b.jobId].cancelled=true;out={cancelled:true};break;
          case '/admin/fault':exact(b,['path','count']);if(!['/v1/admission','/v1/claim','/v1/receipt','/v1/revoke','/v1/start-ticket','/v1/control-fence'].includes(b.path)||!Number.isSafeInteger(b.count)||b.count<0||b.count>10)fail('E_SCHEMA');state.faults[b.path]=b.count;out={set:true};break;
          case '/admin/state':exact(b,[]);out={providerId:state.providerId,jobs:state.jobs,executors:Object.fromEntries(Object.entries(state.executors).map(([id,e])=>[id,{pairedAt:e.pairedAt,connected:[...sockets.values()].some(p=>(p.executorId??p)===id),capabilities:e.capabilities}]))};break;
          default:fail('E_ROUTE');
        }
        const drop=!!state.faults[path];
        // Fault injection is only available for write routes; no read-only
        // observation is allowed to mutate durable state or consume a fault.
        if(drop&&readOnly)fail('E_SCHEMA');
        if(!readOnly){if(drop)state.faults[path]--;await save();}
        return {out,drop};
      },readOnly,()=>({kind:path,
        ...(path==='/admin/close-attempt'?{executorId:b.binding.executorId,jobId:b.binding.jobId}:{}),
        ...(['/v1/suspend','/v1/revoke'].includes(path)?{executorId}:{})}));
      if(afterCommit)afterCommit();
      if(path==='/admin/close-attempt')notify(b.binding.executorId);
      if(path==='/admin/seed')notify(b.targetExecutorId,answer.out?.jobId);
      if(path==='/v1/submit')notify(client.executorId,answer.out?.jobId);
      if(path==='/v1/job-cancel')notify(client.executorId);
      if(path==='/admin/cancel')notify(state.jobs[b.jobId]?.targetExecutorId);
      if(path==='/v1/unpair')retire(executorId);if(answer.drop){req.socket.destroy();return;}res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(answer.out));
    }catch(e){res.writeHead(e.code==='E_AUTH'?401:e.code==='E_REQUEST_CONFLICT'?409:400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:{code:e.code||'E_SCHEMA',message:e.message}}));}
  };
  const server=http.createServer((req,res)=>handler(req,res,false));
  const secureServer=publicTls?https.createServer(tlsOptions,(req,res)=>handler(req,res,true)):null;
  const wss=new WebSocketServer({noServer:true,maxPayload:8192});
  const upgrade=(req,socket,head)=>{
    if(req.url!=='/v1/events'||req.headers.origin&&!req.headers.origin.startsWith('chrome-extension://')){
      socket.destroy();return;
    }
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
  };
  server.on('upgrade',upgrade);
  secureServer?.on('upgrade',upgrade);
  wss.on('connection',ws=>{
    const timeout=setTimeout(()=>ws.close(),5000),connectionId=randomUUID();let authenticated=false;
    ws.on('message',data=>{void serial(async()=>{
      const m=JSON.parse(String(data));
      if(!authenticated){
        exact(m,['type','ticket']);const t=tickets.get(m.ticket);tickets.delete(m.ticket);
        if(m.type!=='authenticate'||!t||t.until<=clock()||!activePairing(t))fail('E_AUTH');
        const p={...t,expiresAt:clock()+45000};connections.set(connectionId,p);
        return {pair:p};
      }
      exact(m,['type']);const p=connections.get(connectionId);
      if(m.type!=='ping'||!p||!activePairing(p)||p.expiresAt<=clock())fail('E_AUTH');
      connections.set(connectionId,{...p,expiresAt:clock()+45000});return {pong:true};
    },false,'/v1/events').then(answer=>{
      if(ws.readyState!==1)return;
      if(answer.pair){authenticated=true;clearTimeout(timeout);sockets.set(ws,answer.pair);ws.send(JSON.stringify({type:'authenticated',providerId:answer.pair.providerId,executorId:answer.pair.executorId,pairingId:answer.pair.pairingId,pairingGeneration:answer.pair.pairingGeneration}));}
      else ws.send(JSON.stringify({type:'pong'}));
    }).catch(()=>ws.close());});
    ws.on('close',()=>{clearTimeout(timeout);sockets.delete(ws);void serial(()=>connections.delete(connectionId),false,'session.closed').catch(()=>{});});
  });
  let relayTimer,relayBusy=false,relaySequence=0,closing=false;
  if(ledger){relayTimer=setInterval(()=>{
    if(closing||relayBusy)return;relayBusy=true;
    void ledger.readOutbox(relaySequence).then(rows=>serial(()=>{
      if(closing)return;
      for(const row of rows){notify(row.executorId,row.jobId);relaySequence=row.sequence;}
    },true)).catch(()=>{}).finally(()=>{relayBusy=false;});
  },250);relayTimer.unref();}
  try{
    await new Promise((ok,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',ok);});
    if(secureServer)await new Promise((ok,no)=>{
      secureServer.once('error',no);secureServer.listen(publicTls.port,publicTls.host,ok);
    });
  }catch(e){
    clearInterval(relayTimer);
    if(server.listening)await new Promise(r=>server.close(r));
    if(secureServer?.listening)await new Promise(r=>secureServer.close(r));
    throw e;
  }
  return {port:server.address().port,publicPort:secureServer?.address().port??null,
    directory,credentialFile,providerId:state.providerId,
    close:async()=>{closing=true;clearInterval(relayTimer);for(const ws of wss.clients)ws.terminate();
      await Promise.all([new Promise(r=>server.close(r)),
        ...(secureServer?[new Promise(r=>secureServer.close(r))]:[])]);
      await tail;await handle.close();await unlink(lock);
    }};
  }catch(error){await handle.close();await unlink(lock);throw error;}
}
