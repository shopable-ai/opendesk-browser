import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {WebSocket} from 'ws';
import {openProvider} from '../../scripts/cloud-control/provider.mjs';
import {controllerMethods} from '../../src/platform/host/controller-methods.js';
import {createCloudService} from '../../src/cloud-control/service.js';
import {createCloudConnection} from '../../src/cloud-control/connection.js';
import {canonicalCloudReceipt,digestCloudReceipt} from '../../src/cloud-control/receipt-digest.js';
import {canonical,digest} from '../../src/platform/protocol.js';
import {encodeValue} from '../../src/platform/page-port/codec.js';
import {BUILTIN_ABI} from '../../src/libs/runtime-contract.js';
import {installedKey,taskScriptId} from '../../src/platform/tasks/contract.js';

// COMPONENT_TESTED: cloud-control Browser service + real local Provider HTTP/disk.
// This is not a Chrome native PASS and does not touch real Provider state,
// Chrome profiles, shared dist, or Git/index.

const KV='frameworkKV',CONFIG='cloud:config',IDENTITY='cloud:executor',PREFIX='cloud:request:';
const pkg=JSON.parse(await readFile(new URL('../../examples/tasks/form-fill.v1.opendesk-task.json',import.meta.url),'utf8'));
const namespace='tool:fixture-extension';
const host={namespace,principal:'fixture-principal',registrationId:'fixture-registration',hostDocumentId:'fixture-document',hostInstanceId:'fixture-instance'};
const fixedNow=10_000;
const taskId=pkg.manifest.taskId,version=pkg.manifest.version,scriptId=taskScriptId(taskId,version);
const task={
  taskId,version,manifestHash:pkg.manifestHash,contentHash:pkg.manifest.program.sourceHash,
  scriptId,revision:1,generation:1,installationId:randomUUID(),manifest:pkg.manifest,
  resultAllowed:true
};
const installedAuthorization={tag:'task-install-authorization-v1',installationId:task.installationId,generation:task.generation,
  scope:{capabilities:pkg.manifest.permissions,siteOrigins:pkg.manifest.siteOrigins,networkOrigins:[]}};
const clone=value=>value===undefined?undefined:structuredClone(value);
const sha=value=>createHash('sha256').update(canonical(value)).digest('hex');
const errorCode=code=>error=>error?.code===code;
const errorIn=codes=>error=>codes.includes(error?.code);
const rowKey=row=>row.storageKey||PREFIX+row.requestId;
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
const bindingKeys=['providerId','executorId','pairingId','pairingGeneration','attemptEpoch','claimId','jobId','assignmentId'];

function memoryStorage(){
  const data=new Map(),log=[];
  const store=name=>{if(!data.has(name))data.set(name,new Map());return data.get(name);};
  const snapshot=()=>new Map([...data].map(([name,values])=>[name,new Map([...values].map(([key,value])=>[key,clone(value)]))]));
  const restore=snap=>{data.clear();for(const [name,values] of snap)data.set(name,values);};
  const tx={
    get:async(name,key)=>clone(store(name).get(key)),
    put:async(name,value,key)=>{store(name).set(key,clone(value));},
    delete:async(name,key)=>{store(name).delete(key);},
    all:async name=>{log.push(['all',name]);return [...store(name).values()].map(clone);}
  };
  return {data,log,tx,
    async get(name,key){return tx.get(name,key);},
    async put(name,value,key){return tx.put(name,value,key);},
    async all(name){return tx.all(name);},
    transaction:async(_stores,mode,fn)=>{
      const before=mode==='readwrite'?snapshot():null;
      try{return await fn(tx);}catch(error){if(before)restore(before);throw error;}
    }
  };
}

function apiWithGrants(mode='granted'){
  return {runtime:{id:'fixture-extension'},permissions:{contains:async()=>{
    if(mode==='granted')return true;
    if(mode==='revoked')return false;
    throw Object.assign(new Error('permission backend unavailable'),{code:'E_TEST_UNKNOWN'});
  }}};
}

function serviceFixture({storage=memoryStorage(),grantMode='granted',onCurrentHost=async()=>{},resolvedTask=task,resolver=async()=>resolvedTask,fetcher=fetch}={}){
  const api=apiWithGrants(grantMode),emitted=[];
  const service=createCloudService({storage,api,clock:{now:()=>fixedNow},fetcher,
    assertHost:async()=>host,
    currentHost:async(tx,h,sender)=>onCurrentHost(tx,h,sender),
    resolveTask:resolver,
    emitToHost:async(registrationId,message)=>{emitted.push({registrationId,message});}
  });
  return {service,storage,api,emitted,sender:{id:'sender'}};
}

async function installTask(storage){
  await storage.put(KV,{tag:'task-installed-v1',namespace,taskId,version,manifest:pkg.manifest,manifestHash:pkg.manifestHash,
    contentHash:pkg.manifest.program.sourceHash,scriptId,enabled:true,authorization:installedAuthorization},installedKey(namespace,taskId));
}

function runFor(row,{state='preparing',retirementState='not-started'}={}){
  return {tag:'controller-run',runId:row.runRef.runId,resultId:row.runRef.resultId,namespace,principal:host.principal,
    registrationId:host.registrationId,hostDocumentId:host.hostDocumentId,hostInstanceId:host.hostInstanceId,
    scriptId,contentHash:pkg.manifest.program.sourceHash,builtinAbi:BUILTIN_ABI,sourceKind:'saved',
    installedTaskAuthorization:{taskId,version,manifestHash:pkg.manifestHash,authorization:installedAuthorization},
    requestId:row.requestId,cloudRequestId:row.requestId,cloudRequestKey:rowKey(row),paramsWire:encodeValue({}),
    selection:row.assignment.target??{mode:'owned',url:'http://127.0.0.1:43111/demo-form.html'},
    networkOrigins:[],state,retirementState,cancelSeq:0,ownerEpoch:1,runRevision:1,eventSeq:0,
    resultDeliveryRevoked:false,revision:{sourceHash:pkg.manifest.program.sourceHash}};
}

async function legacyProviderFixture(t){
  const directory=await mkdtemp(join(tmpdir(),'od-browser-provider-integration-'));
  const providerId=randomUUID(),executorId=randomUUID(),credential='legacy-'+randomUUID();
  const jobId=randomUUID(),assignmentId=randomUUID(),claimId='legacy-claim';
  const requestId='cloud:'+assignmentId;
  const runRef={runId:randomUUID(),resultId:randomUUID(),requestId,sourceHash:pkg.manifest.program.sourceHash,
    manifestHash:pkg.manifestHash,grantId:randomUUID()};
  const assignment={assignmentId,executorId,claimId,leaseUntil:fixedNow+90_000,jobId};
  const permit={providerId,assignmentId,permitId:randomUUID(),runRef,leaseUntil:assignment.leaseUntil};
  const providerTask={taskId,version,manifestHash:pkg.manifestHash,sourceHash:pkg.manifest.program.sourceHash};
  const target={mode:'owned',url:'http://127.0.0.1:43111/demo-form.html'};
  const job={jobId,state:'admitted',createdAt:1,assignment,task:providerTask,params:{},target,runRef,permit};
  const admissionBody={assignmentId,runRef};
  const legacy={version:1,providerId,executors:{[executorId]:{credential,pairedAt:1}},pairs:{},jobs:{[jobId]:job},
    requests:{['admission:'+assignmentId]:{digest:sha(admissionBody),answer:permit}},faults:{}};
  await writeFile(join(directory,'state.json'),JSON.stringify(legacy));
  let provider=await openProvider({directory,port:0,clock:()=>fixedNow});
  t.after(async()=>{await provider.close();await rm(directory,{recursive:true,force:true});});
  return {directory,provider,providerId,executorId,credential,jobId,assignmentId,claimId,requestId,runRef,assignment,permit,target,
    url:`http://127.0.0.1:${provider.port}`,
    disk:async()=>JSON.parse(await readFile(join(directory,'state.json'),'utf8'))};
}

async function providerPost(provider,path,body={},auth){
  const response=await fetch(`http://127.0.0.1:${provider.port}${path}`,{method:'POST',
    headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify(body)});
  const value=await response.json();if(!response.ok)throw Object.assign(new Error(value.error?.message),value.error,{status:response.status});return value;
}

async function connectProvider(t,provider,credential){
  const auth=await providerPost(provider,'/v1/auth',{},credential);
  const ws=new WebSocket(`ws://127.0.0.1:${provider.port}/v1/events`);
  t.after(()=>ws.terminate());
  await new Promise((ok,no)=>{
    ws.once('open',()=>ws.send(JSON.stringify({type:'authenticate',ticket:auth.ticket})));
    ws.once('message',data=>{try{assert.equal(JSON.parse(String(data)).type,'authenticated');ok();}catch(error){no(error);}});
    ws.once('error',no);ws.once('close',()=>no(new Error('provider socket closed before authentication')));
  });
  return ws;
}

async function modernProviderFixture(t){
  const directory=await mkdtemp(join(tmpdir(),'od-browser-provider-modern-'));
  const provider=await openProvider({directory,port:0,clock:()=>fixedNow});
  t.after(async()=>{await provider.close();await rm(directory,{recursive:true,force:true});});
  const admin=JSON.parse(await readFile(provider.credentialFile,'utf8')),executorId=randomUUID();
  const paired=await providerPost(provider,'/v1/pair',{executorId,pairingCode:admin.pairingCode});
  const credential=paired.credential,url=`http://127.0.0.1:${provider.port}`;
  const disk=async()=>JSON.parse(await readFile(join(directory,'state.json'),'utf8'));
  return {directory,provider,admin,executorId,credential,paired,url,disk};
}

function legacyConfig(f,{grantId=f.runRef.grantId,enabled=true,namespaceValue=namespace}={}){
  return {url:f.url,providerId:f.providerId,credential:f.credential,executorId:f.executorId,
    namespace:namespaceValue,enabled,tasks:[task],grantId};
}

function legacyRow(f,extra={}){
  return {tag:'cloud-request-v1',requestId:f.requestId,digest:'old-digest',assignment:{...f.assignment,target:f.target},
    params:{},task,grantId:f.runRef.grantId,namespace,state:'prepared',createdAt:1,runId:f.runRef.runId,runRef:f.runRef,
    permit:f.permit,receipt:{receiptId:'old-receipt',digest:'old-receipt-digest'},delivery:{state:'confirmed'},
    ...extra};
}

async function seedModernJob(f,requestKey=randomUUID()){
  return providerPost(f.provider,'/admin/seed',{requestKey,params:{},target:{mode:'owned',url:'http://127.0.0.1:43111/demo-form.html'}},f.admin.adminToken);
}

async function configureModernService(f,{storage=memoryStorage(),grantId=randomUUID(),namespaceValue=namespace,fetcher}={}){
  const {service,sender,emitted}=serviceFixture({storage,fetcher});
  await storage.put(KV,{url:f.url,providerId:f.provider.providerId,credential:f.credential,executorId:f.executorId,
    pairingId:f.paired.pairingId,pairingGeneration:f.paired.pairingGeneration,namespace:namespaceValue,
    enabled:true,tasks:[task],grantId,claimId:null},CONFIG);
  await storage.put(KV,f.executorId,IDENTITY);await storage.put('runs',{},'@slot');await installTask(storage);
  service.connection('authenticated');service.setReconciled(true);
  return {service,storage,sender,grantId,emitted};
}

test('legacy credential adoption maps only original request keys and keeps old Provider once-cache bytes',async t=>{
  const f=await legacyProviderFixture(t),{service,storage}=serviceFixture();
  const before=legacyConfig(f),row=legacyRow(f);
  await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);await storage.put(KV,row,rowKey(row));
  await installTask(storage);await storage.put('runs',runFor(row),row.runRef.runId);
  const unrelatedGrant=legacyRow(f,{requestId:'cloud:'+randomUUID(),grantId:randomUUID(),assignment:{...f.assignment,assignmentId:randomUUID()}});
  const unrelatedNamespace=legacyRow(f,{requestId:'cloud:'+randomUUID(),namespace:'tool:other',assignment:{...f.assignment,assignmentId:randomUUID()}});
  await storage.put(KV,unrelatedGrant,rowKey(unrelatedGrant));await storage.put(KV,unrelatedNamespace,rowKey(unrelatedNamespace));
  const diskBefore=await f.disk(),auth=await service.post(before,'auth',{});
  const adopted=await service.adoptPairing(before,auth);
  assert.equal(adopted.pairingId,auth.pairingId);
  assert.equal(adopted.pairingGeneration,auth.pairingGeneration);
  assert.deepEqual(adopted.legacyPairing.requestKeys,[rowKey(row)]);
  assert.deepEqual(await storage.get(KV,rowKey(row)),row,'adoptPairing must not rewrite old rows, runRef, permit, receipt, body or digest');
  assert.deepEqual((await f.disk()).requests,diskBefore.requests,'Browser adoption must not mutate Provider once-cache');
  await service.permit(await storage.get('runs',row.runRef.runId));
  const permitted=await storage.get(KV,rowKey(row)),diskAfter=await f.disk();
  assert.equal(permitted.state,'permitted');
  assert.deepEqual(permitted.permit,f.permit);
  assert.equal(diskAfter.requests['admission:'+f.assignmentId].digest,sha({assignmentId:f.assignmentId,runRef:f.runRef}),
    'legacy admission cache stays keyed to the original body without binding');
  assert.equal(Object.keys(diskAfter.requests).filter(key=>key==='admission:'+f.assignmentId).length,1);
});

test('service restart and repeated adopt keep old rows and legacy Provider cache unchanged',async t=>{
  const f=await legacyProviderFixture(t),storage=memoryStorage();
  let fx=serviceFixture({storage}),before=legacyConfig(f),row=legacyRow(f);
  await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);await storage.put(KV,row,rowKey(row));
  const auth=await fx.service.post(before,'auth',{}),adopted=await fx.service.adoptPairing(before,auth);
  await storage.put(KV,adopted,CONFIG);
  const rowAfterFirst=await storage.get(KV,rowKey(row)),providerAfterFirst=await f.disk();
  fx=serviceFixture({storage});
  const authAfterRestart=await fx.service.post(adopted,'auth',{}),again=await fx.service.adoptPairing(adopted,authAfterRestart);
  assert.deepEqual(again,adopted);
  assert.deepEqual(await storage.get(KV,rowKey(row)),rowAfterFirst);
  assert.deepEqual(await f.disk(),providerAfterFirst);
});

test('adoptPairing rejects stale, partial, foreign and invalid legacy inputs transactionally',async t=>{
  const f=await legacyProviderFixture(t);
  for(const mutate of [
    auth=>({...auth,expiresAt:fixedNow}),
    auth=>({...auth,pairingGeneration:0}),
    auth=>({...auth,executorId:randomUUID()}),
    auth=>{const copy={...auth};delete copy.pairingId;return copy;}
  ]){
    const {service,storage}=serviceFixture(),before=legacyConfig(f),auth=mutate(await service.post(before,'auth',{}));
    await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);
    await assert.rejects(service.adoptPairing(before,auth),errorCode('E_PAIRING'));
    assert.deepEqual(await storage.get(KV,CONFIG),before);
  }
  {
    const {service,storage}=serviceFixture(),before=legacyConfig(f),auth=await service.post(before,'auth',{});
    await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);
    await assert.rejects(service.adoptPairing(before,auth,{isCurrent:()=>false}),errorCode('E_CLOUD_FENCED'));
    assert.deepEqual(await storage.get(KV,CONFIG),before);
  }
  {
    const {service,storage}=serviceFixture(),before=legacyConfig(f),auth=await service.post(before,'auth',{}),drifted={...before,grantId:randomUUID()};
    await storage.put(KV,drifted,CONFIG);await storage.put(KV,f.executorId,IDENTITY);
    await assert.rejects(service.adoptPairing(before,auth),errorCode('E_CLOUD_FENCED'));
    assert.deepEqual(await storage.get(KV,CONFIG),drifted);
  }
  {
    const {service,storage}=serviceFixture(),before=legacyConfig(f),auth=await service.post(before,'auth',{}),bad=legacyRow(f,{assignment:{...f.assignment,attemptEpoch:2}});
    await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);await storage.put(KV,bad,rowKey(bad));
    await assert.rejects(service.adoptPairing(before,auth),errorCode('E_REQUEST_CONFLICT'));
    assert.deepEqual(await storage.get(KV,CONFIG),before);
    assert.deepEqual(await storage.get(KV,rowKey(bad)),bad);
  }
});

test('modern pairing uses new claim storage and does not associate other grants, namespaces or pairs',async t=>{
  const f=await legacyProviderFixture(t),{service,storage,sender}=serviceFixture();
  const before=legacyConfig(f),auth=await service.post(before,'auth',{});
  await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);
  const same=legacyRow(f),otherGrant=legacyRow(f,{requestId:'cloud:'+randomUUID(),grantId:randomUUID(),assignment:{...f.assignment,assignmentId:randomUUID()}});
  const otherNamespace=legacyRow(f,{requestId:'cloud:'+randomUUID(),namespace:'tool:other',assignment:{...f.assignment,assignmentId:randomUUID()}});
  await storage.put(KV,same,rowKey(same));await storage.put(KV,otherGrant,rowKey(otherGrant));await storage.put(KV,otherNamespace,rowKey(otherNamespace));
  const adopted=await service.adoptPairing(before,auth);
  assert.deepEqual(adopted.legacyPairing.requestKeys,[rowKey(same)]);
  const modernConfig={...adopted,grantId:randomUUID(),claimId:null};
  await storage.put(KV,modernConfig,CONFIG);await storage.put('runs',{'@slot':null},'@slot');
  assert.equal(await service.cloudNext({},sender),null,'real Provider has no queued job, so no synthetic local run is created');
});

test('modern Provider claim binds a fresh Browser run and permit with full pairing identity',async t=>{
  const f=await modernProviderFixture(t);await connectProvider(t,f.provider,f.credential);await seedModernJob(f,'modern-claim');
  const {service,storage,sender,grantId}=await configureModernService(f);
  await providerPost(f.provider,'/v1/capabilities',{grantId,tasks:[{
    taskId,manifestHash:pkg.manifestHash,sourceHash:pkg.manifest.program.sourceHash}]},f.credential);
  const next=await service.cloudNext({},sender);assert.match(next.requestId,/^cloud:/);
  const row=(await storage.all(KV)).find(value=>value?.tag==='cloud-request-v1');
  assert.equal(row.requestId,next.requestId);assert.equal(row.grantId,grantId);assert.equal(row.namespace,namespace);
  assert.equal(row.identity.pairing.pairingId,f.paired.pairingId);
  assert.equal(row.identity.pairing.pairingGeneration,f.paired.pairingGeneration);
  for(const key of bindingKeys)assert.notEqual(row.assignment[key],undefined,key);
  const run={tag:'controller-run',runId:randomUUID(),resultId:randomUUID(),namespace,principal:host.principal,
    registrationId:host.registrationId,hostDocumentId:host.hostDocumentId,hostInstanceId:host.hostInstanceId,
    scriptId,contentHash:pkg.manifest.program.sourceHash,builtinAbi:BUILTIN_ABI,sourceKind:'saved',
    installedTaskAuthorization:{taskId,version,manifestHash:pkg.manifestHash,authorization:installedAuthorization},
    requestId:row.requestId,paramsWire:encodeValue(row.params),selection:row.assignment.target,networkOrigins:[],
    state:'preparing',retirementState:'not-started',cancelSeq:0,ownerEpoch:1,runRevision:1,eventSeq:0,
    resultDeliveryRevoked:false,revision:{sourceHash:pkg.manifest.program.sourceHash}};
  await storage.transaction([KV,'runs','commandJournal','results'],'readwrite',async tx=>{
    await service.bind(tx,run,{cloudRequestId:row.requestId},host);await tx.put('runs',run,run.runId);
  });
  await service.permit(run);
  const permitted=await storage.get(KV,run.cloudRequestKey);
  assert.equal(permitted.state,'permitted');
  for(const key of bindingKeys)assert.equal(permitted.permit[key],permitted.assignment[key],key);
  assert.deepEqual(permitted.permit.runRef,permitted.runRef);
});

for(const protocol of [1,2]){
  test('C04 protocol '+protocol+': admin closure, fresh claim and single successor permit',async t=>{
    const f=await modernProviderFixture(t);
    await connectProvider(t,f.provider,f.credential);
    const post=(path,body,auth=f.credential)=>providerPost(f.provider,path,body,auth);
    const control=protocol===2?{controlProtocol:2}:{};
    let loseReply=true;
    const {service,storage,sender,grantId}=await configureModernService(f,{fetcher:async(url,opts)=>{
      const reply=await fetch(url,opts);
      if(loseReply&&url.endsWith('/claim')&&JSON.parse(opts.body).advanceFrom&&reply.ok){
        loseReply=false;await reply.json();throw TypeError('lost successor claim');
      }
      return reply;
    }});
    await post('/v1/capabilities',{grantId,...control,tasks:[{taskId,manifestHash:pkg.manifestHash,sourceHash:pkg.manifest.program.sourceHash}]});
    const {jobId}=await post('/admin/seed',{requestKey:randomUUID(),params:{},...control,
      target:{mode:'owned',url:'http://127.0.0.1:43111/demo-form.html'}},f.admin.adminToken);
    const first=await service.cloudNext({},sender);
    const original=(await f.disk()).jobs[jobId].assignment;
    const binding=Object.fromEntries(bindingKeys.map(key=>[key,original[key]]));
    const close=(body={binding,grantId})=>post('/admin/close-attempt',body,f.admin.adminToken);
    await assert.rejects(post('/admin/close-attempt',{binding,grantId}),errorCode('E_AUTH'));
    for(const key of bindingKeys)await assert.rejects(close({binding:{...binding,[key]:'wrong'},grantId}));
    await assert.rejects(close({binding,grantId:randomUUID()}),errorCode('E_GRANT'));
    const proof=await close();
    assert.deepEqual(await close(),proof);
    assert.deepEqual(proof.assignment,original);
    const ref={runId:randomUUID(),requestId:first.requestId,resultId:randomUUID(),sourceHash:pkg.manifest.program.sourceHash,manifestHash:pkg.manifestHash,grantId};
    await assert.rejects(post('/v1/admission',{assignmentId:original.assignmentId,binding,runRef:ref}),errorCode('E_ATTEMPT'));
    await service.reconcile();
    await assert.rejects(service.cloudNext({},sender),/lost successor claim/);
    const restarted=serviceFixture({storage}).service;
    restarted.connection('authenticated');await restarted.reconcile();restarted.setReconciled(true);
    const next=await restarted.cloudNext({},sender);
    const rows=(await storage.all(KV)).filter(row=>row?.tag==='cloud-request-v1');
    assert.equal(rows.length,2);
    const old=rows.find(r=>r.requestId===first.requestId),row=rows.find(r=>r.requestId===next.requestId);
    assert.equal(old.reason,'E_ATTEMPT_CLOSED');assert.deepEqual(old.closed,proof);
    assert.equal(row.assignment.jobId,jobId);assert.equal(row.assignment.attemptEpoch,2);
    assert.notEqual(row.assignment.claimId,original.claimId);assert.notEqual(row.requestId,first.requestId);
    await storage.put(KV,{...old,state:'OUTCOME_UNKNOWN'},old.storageKey);
    await assert.rejects(restarted.cloudNext({},sender),errorCode('E_ATTEMPT'));
    await storage.put(KV,{...old,closed:{...proof,jobDigest:'changed'}},old.storageKey);
    await assert.rejects(restarted.cloudNext({},sender),errorCode('E_ATTEMPT'));
    await storage.put(KV,old,old.storageKey);
    const run={...runFor({...row,runRef:{runId:randomUUID(),resultId:randomUUID()}}),paramsWire:encodeValue(row.params)};
    await storage.transaction([KV,'runs','commandJournal','results'],'readwrite',async tx=>{
      await restarted.bind(tx,run,{cloudRequestId:row.requestId},host);
      await tx.put('runs',run,run.runId);
    });
    await restarted.permit(run);
    const saved=await f.disk(),job=saved.jobs[jobId];
    assert.equal(job.permit.attemptEpoch,2);assert.deepEqual(job.runRef.runId,run.runId);
    assert.deepEqual(saved.requests['closed:'+original.assignmentId].answer,proof);
    assert.equal(Object.keys(saved.requests).filter(k=>k.startsWith('admission:')).length,1);
    assert.equal(saved.requests['closed:'+original.assignmentId].answer.claimDigest,old.claimDigest);
    const current=Object.fromEntries(bindingKeys.map(key=>[key,job.assignment[key]]));
    await assert.rejects(close({binding:current,grantId}));
    t.diagnostic(JSON.stringify({protocol,jobId,original,successor:job.assignment,runRef:job.runRef,permitId:job.permit.permitId,jobDigest:proof.jobDigest}));
  });
}

test('Receipt digest preserves shallow bytes and accepts the existing codec depth for full results',async()=>{
  const shallow={result:{visibility:'full',valueWire:encodeValue({completed:true})}};
  assert.equal(canonicalCloudReceipt(shallow),canonical(shallow));
  assert.equal(await digestCloudReceipt(shallow),await digest(shallow));

  let value='complete';
  for(let i=0;i<12;i++)value={step:value};
  const deep={result:{visibility:'full',valueWire:encodeValue(value)}};
  assert.throws(()=>canonical(deep),errorCode('E_SCHEMA'));
  assert.equal(canonicalCloudReceipt(deep),canonical(deep,{maxDepth:39}));
  assert.throws(()=>canonicalCloudReceipt({...deep,metadata:value}),errorCode('E_SCHEMA'));
  assert.throws(()=>canonicalCloudReceipt({result:{...deep.result,valueWire:encodeValue({step:value},{maxDepth:13})}}),
    errorCode('E_VALUE_SERIALIZATION'));
});

test('Browser reconciles a deep full Provider receipt persisted before its response is dropped',async t=>{
  const f=await modernProviderFixture(t);
  await connectProvider(t,f.provider,f.credential);
  const receiptPosts=[];
  const {service,storage,sender,grantId,emitted}=await configureModernService(f,{fetcher:(url,options)=>{
    if(new URL(url).pathname==='/v1/receipt')receiptPosts.push(JSON.parse(options.body));
    return fetch(url,options);
  }});
  await providerPost(f.provider,'/v1/capabilities',{grantId,tasks:[{
    taskId,manifestHash:pkg.manifestHash,sourceHash:pkg.manifest.program.sourceHash}]},f.credential);
  const {jobId}=await seedModernJob(f,'reply-lost-after-receipt-commit');
  const next=await service.cloudNext({},sender);
  const row=(await storage.all(KV)).find(value=>value?.tag==='cloud-request-v1'&&value.requestId===next.requestId);
  assert.equal(row.assignment.jobId,jobId);
  const run={...runFor({...row,runRef:{runId:randomUUID(),resultId:randomUUID()}}),paramsWire:encodeValue(row.params)};
  await storage.transaction([KV,'runs','commandJournal','results'],'readwrite',async tx=>{
    await service.bind(tx,run,{cloudRequestId:row.requestId},host);
    await tx.put('runs',run,run.runId);
  });
  await service.permit(run);
  Object.assign(run,{state:'completed',retirementState:'released',workerRetired:true});
  const result={tag:'controller-result',namespace,runId:run.runId,resultId:run.resultId,
    revision:run.revision,state:'completed',outcome:{ok:true,valueWire:encodeValue({
      search:{pages:[{cardIds:[202]}],selected:{id:202,url:'/journeys/apps/202'}}
    })}};
  await storage.put('runs',run,run.runId);
  await storage.put('results',result,result.resultId);
  await providerPost(f.provider,'/admin/fault',{path:'/v1/receipt',count:1},f.admin.adminToken);

  await assert.rejects(service.reconcile(),TypeError);
  const pending=await storage.get(KV,row.storageKey);
  assert.equal(pending.delivery.state,'pending');
  assert.equal(pending.receipt,undefined);
  assert.equal(receiptPosts.length,1);
  const committed=await f.disk();
  const receipt=committed.jobs[jobId].receipt;
  assert.ok(receipt.receiptId);
  await assert.rejects(digest(receiptPosts[0]),errorCode('E_SCHEMA'));
  assert.equal(receipt.digest,await digestCloudReceipt(receiptPosts[0]));
  assert.deepEqual(committed.jobs[jobId].runRef,pending.runRef);
  assert.equal(receiptPosts[0].receiptKey,result.resultId);

  await service.reconcile();
  await service.reconcile();
  const confirmed=await storage.get(KV,row.storageKey);
  assert.equal(confirmed.state,'finished');
  assert.equal(confirmed.delivery.state,'confirmed');
  assert.deepEqual(confirmed.receipt,{receiptId:receipt.receiptId,digest:receipt.digest});
  assert.deepEqual(receiptPosts,[receiptPosts[0],receiptPosts[0]]);
  const differentResult={...receiptPosts[0],result:{...receiptPosts[0].result,valueWire:encodeValue({completed:false})}};
  await assert.rejects(providerPost(f.provider,'/v1/receipt',differentResult,f.credential),errorCode('E_REQUEST_CONFLICT'));
  assert.deepEqual((await f.disk()).jobs,committed.jobs);
  assert.deepEqual((await storage.all('runs')).filter(value=>value?.tag==='controller-run'),[run]);
  assert.deepEqual(await storage.all('results'),[result]);
  assert.deepEqual(await storage.all('commandJournal'),[]);
  assert.deepEqual(emitted,[]);
});
test('fixed-Task single cancellation fences only the original Run, not hosting or next Job',async t=>{
  const f=await modernProviderFixture(t);await connectProvider(t,f.provider,f.credential);
  const {service,storage,sender,grantId}=await configureModernService(f);
  await providerPost(f.provider,'/v1/capabilities',{grantId,tasks:[{
    taskId,manifestHash:pkg.manifestHash,sourceHash:pkg.manifest.program.sourceHash}]},f.credential);
  await seedModernJob(f,'stop-original');await seedModernJob(f,'keep-next');
  const next=await service.cloudNext({},sender),row=(await storage.all(KV))
    .find(value=>value?.tag==='cloud-request-v1'&&value.requestId===next.requestId);
  assert.ok(row?.storageKey);
  const run={...runFor({...row,runRef:{runId:randomUUID(),resultId:randomUUID()}}),
    paramsWire:encodeValue(row.params)};
  // Bind the actual persisted Cloud request to the original Run and host.
  await storage.transaction([KV,'runs','commandJournal','results'],'readwrite',async tx=>{
    await service.bind(tx,run,{cloudRequestId:row.requestId},host);
    await tx.put('runs',run,run.runId);
  });
  const current=await storage.get(KV,row.storageKey);
  await assert.rejects(service.cloudCancelRequest({requestId:row.requestId,
    requestKey:row.storageKey+':not-original'},sender),errorCode('E_CLOUD_FENCED'));
  const stopped=await service.cloudCancelRequest({
    requestId:row.requestId,requestKey:row.storageKey},sender);
  assert.equal(stopped.runId,run.runId);
  assert.equal(stopped.stopRequested,true);
  assert.equal(stopped.providerConfirmed,true);
  assert.equal((await storage.get('runs',run.runId)).state,'stopping');
  assert.equal((await storage.get('runs',run.runId)).cancelSeq,1);
  assert.equal((await service.cloudStatus({includeRequests:false},sender)).enabled,true);
  const firstCancellation=await providerPost(f.provider,'/v1/cancellation',{
    assignmentId:row.assignment.assignmentId},f.credential);
  assert.equal(firstCancellation.cancelled,true);
  const repeat=await service.cloudCancelRequest({
    requestId:row.requestId,requestKey:row.storageKey},sender);
  assert.equal(repeat.runId,run.runId);
  assert.equal((await storage.get('runs',run.runId)).cancelSeq,1,'repeat stop is idempotent');
  const retired=await storage.get('runs',run.runId);
  Object.assign(retired,{state:'stopped',retirementState:'released'});
  await storage.put('runs',retired,retired.runId);
  await storage.put('results',{tag:'controller-result',namespace,runId:retired.runId,resultId:retired.resultId,
    revision:retired.revision,state:'stopped',outcome:{ok:false}},retired.resultId);
  const pending=await storage.get(KV,row.storageKey);
  pending.delivery={state:'pending',grantId,receiptKey:retired.resultId,runRef:pending.runRef,visibility:'full'};
  await storage.put(KV,pending,row.storageKey);
  service.setReconciled(false);
  await service.reconcile();
  const original=await storage.get(KV,row.storageKey);
  assert.equal(original.delivery.state,'aborted');
  assert.equal(original.delivery.reason,'E_CLOUD_CANCELLED');
  assert.equal(original.receipt,undefined);
  const remote=(await f.disk()).jobs[current.assignment.jobId];
  assert.equal(remote.cancelled,true);
  assert.equal(remote.runRef,undefined);
  assert.equal(remote.receipt,undefined);
  assert.deepEqual(await storage.get('runs',run.runId),retired);
  service.setReconciled(true);
  const second=await service.cloudNext({},sender);
  assert.notEqual(second.requestId,row.requestId);
  const secondRow=(await storage.all(KV)).find(value=>value?.tag==='cloud-request-v1'&&
    value.requestId===second.requestId);
  assert.notEqual(secondRow.assignment.jobId,current.assignment.jobId);
  assert.equal((await providerPost(f.provider,'/v1/cancellation',{
    assignmentId:secondRow.assignment.assignmentId},f.credential)).cancelled,false);
  const settledRun={...runFor({...secondRow,
    runRef:{runId:randomUUID(),resultId:randomUUID()}}),
    paramsWire:encodeValue(secondRow.params)};
  await storage.transaction([KV,'runs','commandJournal','results'],'readwrite',async tx=>{
    await service.bind(tx,settledRun,{cloudRequestId:secondRow.requestId},host);
    settledRun.state='completed';settledRun.retirementState='released';
    await tx.put('runs',settledRun,settledRun.runId);
    await tx.put('results',{tag:'controller-result',runId:settledRun.runId,
      resultId:settledRun.resultId,namespace,state:'completed',
      outcome:{ok:true}},settledRun.resultId);
  });
  const alreadyFinished=await service.cloudCancelRequest({
    requestId:secondRow.requestId,requestKey:secondRow.storageKey},sender);
  assert.equal(alreadyFinished.alreadyFinished,true);
  assert.equal(alreadyFinished.stopRequested,false,'Original durable Result wins over late Stop');
  assert.equal((await providerPost(f.provider,'/v1/cancellation',{
    assignmentId:secondRow.assignment.assignmentId},f.credential)).cancelled,false);
});

test('a successor under the new Grant stays queued while the retiring Run still owns the slot',async t=>{
  const f=await modernProviderFixture(t);
  await connectProvider(t,f.provider,f.credential);
  let claims=0;
  const {service,storage,sender,grantId}=await configureModernService(f,{fetcher:(url,options)=>{
    if(new URL(url).pathname==='/v1/claim')claims++;
    return fetch(url,options);
  }});
  const capabilities=[{taskId,version,manifestHash:task.manifestHash,sourceHash:task.contentHash}];
  await providerPost(f.provider,'/v1/capabilities',{grantId,tasks:capabilities},f.credential);
  const original=await seedModernJob(f,'held-old-grant');
  const next=await service.cloudNext({},sender);
  const row=(await storage.all(KV)).find(value=>value?.requestId===next.requestId);
  assert.equal(row.assignment.jobId,original.jobId);
  const run={...runFor({...row,runRef:{runId:randomUUID(),resultId:randomUUID()}}),
    paramsWire:encodeValue(row.params)};
  await storage.transaction([KV,'runs'],'readwrite',async tx=>{
    await service.bind(tx,run,{cloudRequestId:row.requestId},host);
    await tx.put('runs',run,run.runId);
    await tx.put('runs',{currentRunId:run.runId},'@slot');
  });
  await service.permit(run);
  await service.cloudStop({},sender);
  assert.equal((await storage.get('runs',run.runId)).state,'stopping');

  await service.cloudApprove({tasks:[{...capabilities[0],installationId:task.installationId,
    generation:task.generation,siteOrigins:task.manifest.siteOrigins,resultAllowed:task.resultAllowed}]},sender);
  const newGrant=(await storage.get(KV,CONFIG)).grantId;
  assert.notEqual(newGrant,grantId);
  await providerPost(f.provider,'/v1/capabilities',{grantId:newGrant,tasks:capabilities},f.credential);
  const successor=await seedModernJob(f,'queued-new-grant');
  const queued=(await f.disk()).jobs[successor.jobId];
  assert.equal(queued.targetGrantId,newGrant);
  assert.equal(queued.state,'queued');

  service.connection('authenticated');
  service.setReconciled(true);
  const before=claims;
  assert.equal((await storage.get('runs','@slot')).currentRunId,run.runId);
  assert.equal(await service.cloudNext({},sender),null);
  const retiring=await storage.get('runs',run.runId);
  await storage.put('runs',{...retiring,state:'stopped',retirementState:'fenced'},run.runId);
  assert.equal(await service.cloudNext({},sender),null,'terminal Run still owns its slot');
  assert.equal(claims,before);
  assert.deepEqual((await f.disk()).jobs[successor.jobId],queued);

  // Model the RunHost's atomic release: neither stopping nor terminal alone
  // can be used as proof that the old execution resources are available.
  await storage.transaction(['runs'],'readwrite',async tx=>{
    await tx.put('runs',{...retiring,state:'stopped',retirementState:'released'},run.runId);
    await tx.put('runs',{},'@slot');
  });
  assert.match((await service.cloudNext({},sender)).requestId,/^cloud:/);
  assert.equal(claims,before+1);
  const assigned=(await f.disk()).jobs[successor.jobId];
  assert.equal(assigned.state,'assigned');
  assert.equal(assigned.assignment.executorId,f.executorId);
  assert.notEqual(assigned.assignment.assignmentId,row.assignment.assignmentId);
});

test('remote runRef without local row blocks cached claim replay instead of creating a second Browser row',async t=>{
  const f=await modernProviderFixture(t);await connectProvider(t,f.provider,f.credential);await seedModernJob(f,'remote-runref');
  const {service,storage,sender,grantId}=await configureModernService(f);
  const claimId='remote-claim',tasks=[{taskId,manifestHash:pkg.manifestHash,sourceHash:pkg.manifest.program.sourceHash}];
  await providerPost(f.provider,'/v1/capabilities',{grantId,tasks},f.credential);
  const assignment=(await providerPost(f.provider,'/v1/claim',{claimId,grantId,tasks},f.credential)).assignment;
  const runRef={runId:randomUUID(),resultId:randomUUID(),requestId:'cloud:'+assignment.assignmentId,
    sourceHash:pkg.manifest.program.sourceHash,manifestHash:pkg.manifestHash,grantId};
  await providerPost(f.provider,'/v1/admission',{assignmentId:assignment.assignmentId,runRef},f.credential);
  const config=await storage.get(KV,CONFIG);config.claimId=claimId;await storage.put(KV,config,CONFIG);
  await service.reconcile();
  await assert.rejects(service.cloudNext({},sender),errorCode('E_RUN_REF'));
  assert.equal((await storage.all(KV)).filter(value=>value?.tag==='cloud-request-v1').length,0);
  assert.equal((await storage.all('runs')).filter(value=>value?.tag==='controller-run').length,0);
});

test('expired local legacy permit cannot be revived by Provider admission cache or a newer lease',async t=>{
  const f=await legacyProviderFixture(t),{service,storage}=serviceFixture();
  const before=legacyConfig(f),row=legacyRow(f,{permit:{...f.permit,leaseUntil:fixedNow-1},receipt:null,delivery:null,state:'prepared'});
  await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);await storage.put(KV,row,rowKey(row));
  await installTask(storage);const auth=await service.post(before,'auth',{}),adopted=await service.adoptPairing(before,auth);
  await storage.put(KV,adopted,CONFIG);const run=runFor(row);await storage.put('runs',run,run.runId);
  await assert.rejects(service.permit(run),errorCode('E_PERMIT'));
  assert.deepEqual(await storage.get(KV,rowKey(row)),row);
});

test('legacy rows from another active grant, namespace or pairing cannot resolve or activate',async t=>{
  const f=await legacyProviderFixture(t);
  for(const [name,configPatch,rowPatch] of [
    ['grant',{grantId:randomUUID()},{}],
    ['namespace',{namespace:'tool:other'},{}],
    ['pairing',{pairingId:randomUUID(),pairingGeneration:7,legacyPairing:null},{}]
  ]){
    const {service,storage,sender}=serviceFixture(),before=legacyConfig(f),auth=await service.post(before,'auth',{});
    await storage.put(KV,before,CONFIG);await storage.put(KV,f.executorId,IDENTITY);
    const adopted=await service.adoptPairing(before,auth),config={...adopted,...configPatch};
    if(config.legacyPairing===null)delete config.legacyPairing;
    const row=legacyRow(f,rowPatch);await storage.put(KV,config,CONFIG);await storage.put(KV,row,rowKey(row));await installTask(storage);
    await assert.rejects(service.cloudResolve({requestId:row.requestId},sender),errorIn(['E_TASK','E_CLOUD_REVOKED']));
    const run=runFor(row);await assert.rejects(storage.transaction([KV,'runs','commandJournal','results'],'readwrite',
      tx=>service.bind(tx,run,{cloudRequestId:row.requestId},host)),errorCode('E_CLOUD_REVOKED'));
    assert.deepEqual(await storage.get(KV,rowKey(row)),row);
  }
});

test('cloudStatus projects actual grants, slot resources and config drift without scanning journal in cheap mode',async()=>{
  const cases=[['granted','granted'],['revoked','revoked'],['unknown','unknown']];
  for(const [grantMode,expected] of cases){
    const {service,storage,sender}=serviceFixture({grantMode});
    await storage.put(KV,{providerId:'p',url:'https://provider.example',enabled:true,namespace,executorId:'e',tasks:[task]},CONFIG);
    assert.equal((await service.cloudStatus({includeRequests:false},sender)).siteAuthorization,expected);
  }
  {
    const {service,storage,sender}=serviceFixture();
    await storage.put(KV,{providerId:'p',url:'https://provider.example',enabled:true,namespace,executorId:'e',tasks:[]},CONFIG);
    assert.equal((await service.cloudStatus({includeRequests:false},sender)).siteAuthorization,'none');
  }
  {
    let calls=0;
    const storage=memoryStorage(),{service,sender}=serviceFixture({storage,onCurrentHost:async tx=>{
      if(++calls===2){const c=await tx.get(KV,CONFIG);await tx.put(KV,{...c,grantId:'drifted'},CONFIG);}
    }});
    await storage.put(KV,{providerId:'p',url:'https://provider.example',enabled:true,namespace,executorId:'e',grantId:'original',tasks:[task]},CONFIG);
    assert.equal((await service.cloudStatus({includeRequests:false},sender)).siteAuthorization,'unknown');
  }
  const slotCases=[
    [{preview:true},null,'preview',false],
    [{currentRunId:'local'}, {runId:'local',state:'running',retirementState:'not-started'}, 'local-running', false],
    [{currentRunId:'cloud'}, {runId:'cloud',state:'running',cloudRequestId:'cloud:x',cloudRequestKey:'cloud:request:cloud:x',retirementState:'not-started'}, 'cloud-running', false],
    [{currentRunId:'stopping'}, {runId:'stopping',state:'stopping',retirementState:'not-started'}, 'stopping', true],
    [{currentRunId:'done'}, {runId:'done',state:'completed',retirementState:'fenced'}, 'retirement-pending', true],
    [{currentRunId:'missing'}, null, 'unknown', true]
  ];
  for(const [slot,run,slotState,pendingResources] of slotCases){
    const {service,storage,sender}=serviceFixture();
    await storage.put(KV,{providerId:'p',url:'https://provider.example',enabled:true,namespace,executorId:'e',tasks:[]},CONFIG);
    await storage.put('runs',slot,'@slot');if(run)await storage.put('runs',run,run.runId);
    for(let i=0;i<8;i++)await storage.put(KV,{tag:'cloud-request-v1',namespace,requestId:'old-'+i,state:'finished',createdAt:100+i},PREFIX+'old-'+i);
    const status=await service.cloudStatus({limit:5},sender);
    assert.equal(status.slotState,slotState);
    assert.equal(status.pendingResources,pendingResources);
    assert.equal(status.requestTotal,8,'resource projection must not derive from the newest five rows');
  }
  {
    const {service,storage,sender}=serviceFixture();
    await storage.put(KV,{providerId:'p',url:'https://provider.example',enabled:true,namespace,executorId:'e',tasks:[]},CONFIG);
    await storage.put('runs',{},'@slot');await storage.put('commandJournal',{tag:'controller-operation',runId:'r',state:'effect_unknown'},'op');
    const status=await service.cloudStatus({includeRequests:false},sender);
    assert.equal(status.requestTotal,null);
    assert.equal(storage.log.some(([kind,name])=>kind==='all'&&(name===KV||name==='commandJournal')),false,
      'cheap status must not scan all cloud history or journal rows');
  }
});

test('unknown side effects project only from interrupted unresolved operations or paused_unknown and reconcile preserves native facts',async t=>{
  for (const retirementState of ['fenced','released']) {
  const f=await legacyProviderFixture(t),{service,storage,sender}=serviceFixture();
  const row=legacyRow(f,{state:'permitted',receipt:null,delivery:null});
  const c=legacyConfig(f);await storage.put(KV,c,CONFIG);await storage.put(KV,f.executorId,IDENTITY);await storage.put(KV,row,rowKey(row));
  const auth=await service.post(c,'auth',{}),adopted={...await service.adoptPairing(c,auth),enabled:true};
  await storage.put(KV,adopted,CONFIG);await storage.put(KV,f.executorId,IDENTITY);await installTask(storage);
  const run={...runFor(row,{state:'interrupted',retirementState}),cancelSeq:1,terminalReason:'E_INTERRUPTED',
    ...(retirementState==='released'?{targetQuarantine:{state:'quarantined',reason:'previous-session-ownership-unverified'}}:{})};
  await storage.put('runs',run,run.runId);
  const result={tag:'controller-result',runId:run.runId,resultId:run.resultId,namespace,state:'interrupted',
    revision:{sourceHash:pkg.manifest.program.sourceHash},outcome:{ok:false,error:{code:'E_INTERRUPTED'}}};
  await storage.put('results',result,run.resultId);
  await storage.put('commandJournal',{tag:'controller-operation',runId:run.runId,state:'effect_unknown'},'op-unknown');
  await service.reconcile();
  const unknown=await storage.get(KV,rowKey(row));
  assert.equal(unknown.state,'OUTCOME_UNKNOWN');
  assert.equal(unknown.reason,'E_OUTCOME_UNKNOWN');
  assert.equal(unknown.receipt,null,'retiring execution resources must not invent a confirmed outcome');
  await service.reconcile();
  assert.deepEqual(await storage.get(KV,rowKey(row)),unknown,'reconciliation must not replay an unknown effect');
  assert.equal((await storage.get('commandJournal','op-unknown')).state,'effect_unknown');
  assert.deepEqual(await storage.get('runs',run.runId),run);
  assert.deepEqual(await storage.get('results',run.resultId),result);
  const status=await service.cloudStatus({limit:1},sender);
  assert.equal(status.requests[0].outcomeUnknown,true);
  assert.equal(status.slotState,'available');
  }

  const {service:service2,storage:storage2,sender:sender2}=serviceFixture();
  await storage2.put(KV,{providerId:'p',url:'https://provider.example',enabled:true,namespace,executorId:'e',tasks:[]},CONFIG);
  await storage2.put(KV,{tag:'cloud-request-v1',namespace,requestId:'fenced',state:'cancellation-pending',runId:'fenced-run',createdAt:1},PREFIX+'fenced');
  await storage2.put('runs',{runId:'fenced-run',state:'interrupted',retirementState:'fenced'},'fenced-run');
  await storage2.put('commandJournal',{tag:'controller-operation',runId:'fenced-run',state:'confirmed'},'op-confirmed');
  assert.equal((await service2.cloudStatus({limit:1},sender2)).requests[0].outcomeUnknown,false,'fenced alone is not an unknown side effect');
  await storage2.put('runs',{currentRunId:'paused'},'@slot');
  await storage2.put('runs',{runId:'paused',state:'paused_unknown',retirementState:'not-started'},'paused');
  assert.equal((await service2.cloudStatus({includeRequests:false},sender2)).slotState,'outcome-unknown');
});

test('Browser rejects forged modern Provider binding before pairing or WebSocket reconciliation',async()=>{
  {
    const storage=memoryStorage();
    const fetcher=async(url,init)=>{
      assert.equal(url,'http://127.0.0.1:43112/v1/pair');
      const body=JSON.parse(init.body);
      return {ok:true,json:async()=>({providerId:'provider-a',executorId:'foreign-'+body.executorId,
        credential:'credential',pairingId:randomUUID(),pairingGeneration:1})};
    };
    const service=createCloudService({storage,api:apiWithGrants(),clock:{now:()=>fixedNow},
      assertHost:async()=>host,currentHost:async()=>{},resolveTask:async()=>task,emitToHost:async()=>{},fetcher});
    await assert.rejects(service.cloudPair({url:'http://127.0.0.1:43112',providerId:'provider-a',pairingCode:'code',allowLoopback:true},{}),
      errorCode('E_PAIRING'));
    assert.equal(await storage.get(KV,CONFIG),undefined);
  }
  {
    const events=[],posts=[];
    class Socket{
      constructor(url){this.url=url;events.push(this);}
      send(message){this.sent=message;}
      close(){this.onclose?.();}
    }
    const config={enabled:true,url:'https://provider.example',providerId:'provider-a',executorId:'executor-a',
      pairingId:'pair-a',pairingGeneration:4,tasks:[]};
    const service={retryRevocation:async()=>{},read:async()=>config,
      post:async(_c,path,body)=>{posts.push([path,body]);return path==='auth'?
        {providerId:'provider-a',executorId:'executor-a',pairingId:'pair-a',pairingGeneration:4,ticket:'ticket',expiresAt:fixedNow+30_000}:
        {accepted:true};},
      adoptPairing:async c=>c,captureAuthentication:()=>()=>true,
      reconcile:async()=>assert.fail('forged authenticated event must not reconcile'),
      setReconciled:()=>assert.fail('forged authenticated event must not mark reconciled'),
      attachConnection(){},connection:state=>posts.push(['state',state])};
    const connection=createCloudConnection({service,api:{alarms:{onAlarm:{addListener(){}},create(){}}},Socket,clock:{now:()=>fixedNow},random:()=>0.5});
    try{
      await flush();
      assert.equal(events.length,1);
      events[0].onopen();
      assert.equal(JSON.parse(events[0].sent).ticket,'ticket');
      await events[0].onmessage({data:JSON.stringify({type:'authenticated',providerId:'provider-a',
        executorId:'executor-a',pairingId:'pair-a',pairingGeneration:5})});
      assert.equal(posts.some(([path])=>path==='capabilities'),false);
      assert.equal(posts.some(([path])=>path==='auth'),true);
    }finally{connection.stop();}
  }
});


test('cloudResolve bounds reviewed Task deadlines by the original 60s ceiling and assignment lease',async()=>{
  for(const [deadlineMs,leaseMs,expected]of[[undefined,90000,30000],[120000,90000,60000],
    [1000,90000,1000],[undefined,5000,5000],[120000,5000,5000]]){
    const resolvedTask={...task,manifest:{...task.manifest,...(deadlineMs===undefined?{}:{deadlineMs})}};
    const {service,storage,sender}=serviceFixture({resolvedTask});
    const executorId='deadline-executor',grantId='deadline-grant',requestId='cloud:deadline-assignment';
    await storage.put(KV,{providerId:'deadline-provider',executorId,namespace,grantId,enabled:true},CONFIG);
    await storage.put(KV,{tag:'cloud-request-v1',requestId,namespace,grantId,state:'waiting',task:resolvedTask,
      params:{},assignment:{executorId,leaseUntil:fixedNow+leaseMs,target:{mode:'owned',url:pkg.manifest.siteOrigins[0]+'/'}}},PREFIX+requestId);
    const resolved=await service.cloudResolve({requestId},sender);
    assert.equal(resolved.deadlineAt,fixedNow+expected);
  }
});

// Startup diagnostics use the original service transactions and Controller
// entry. No live Provider/browser is needed to exercise pre-Run failures.
async function startupFixture({approvedTask=task,params={secret:'private-param'},...options}={}){
  const f=serviceFixture(options),pairing={providerId:'startup-provider',executorId:'startup-executor',
    pairingId:'startup-pair',pairingGeneration:1};
  const assignment={...pairing,assignmentId:'startup-assignment',jobId:'startup-job',claimId:'startup-claim',
    attemptEpoch:1,leaseUntil:fixedNow+90000,target:{mode:'owned',url:pkg.manifest.siteOrigins[0]+'/demo-form.html'}};
  const requestId='cloud:'+assignment.assignmentId;
  const row={tag:'cloud-request-v1',storageKey:PREFIX+await digest({pairing,requestId}),requestId,
    digest:'startup-digest',namespace,grantId:'startup-grant',state:'waiting',createdAt:1,
    identity:{pairing,jobId:assignment.jobId,claimId:assignment.claimId,
      assignmentId:assignment.assignmentId,attemptEpoch:1},assignment,task:approvedTask,params};
  await f.storage.put(KV,{...pairing,namespace,grantId:row.grantId,enabled:true,tasks:[approvedTask]},CONFIG);
  await f.storage.put(KV,row,rowKey(row));
  const request={requestId,cloudRequestId:requestId,scriptId:approvedTask.scriptId,revision:approvedTask.revision,
    contentHash:approvedTask.contentHash,expectedTaskGeneration:approvedTask.generation,
    expectedTaskInstallationId:approvedTask.installationId,paramsWire:encodeValue(row.params),
    target:clone(assignment.target),deadlineAt:fixedNow+30000};
  return {...f,row,request,getRow:()=>f.storage.get(KV,rowKey(row))};
}
const startupError=code=>Object.assign(new Error('private message / credential / source'),{code});
const sameError=expected=>actual=>{assert.equal(actual,expected);return true;};

test('cloudResolve rejects the previous fixed form pin after an in-place install update',async()=>{
  const fixedTask=async(version,generation,installationId)=>{
    const path=new URL('../../examples/cloud-control/mac24dev-demo/form-fill.v'+version+'.opendesk-task.json',import.meta.url);
    const {manifest,manifestHash}=JSON.parse(await readFile(path,'utf8'));
    return {taskId:manifest.taskId,version,scriptId:taskScriptId(manifest.taskId,version),
      revision:1,contentHash:manifest.program.sourceHash,manifestHash,manifest,generation,installationId};
  };
  const installationId=randomUUID();
  const oldPin=await fixedTask('1.0.1',1,installationId);
  const newPin=await fixedTask('1.0.2',2,installationId);
  assert.equal(oldPin.contentHash,newPin.contentHash,'the upgrade leaves the source hash identical');
  const params={name:'Version pin check'};
  let installed=oldPin;
  const old=await startupFixture({approvedTask:oldPin,params,resolver:async()=>installed});
  const requestId=old.row.requestId;
  assert.equal((await old.service.cloudResolve({requestId},old.sender)).expectedTaskGeneration,1);

  installed=newPin;
  await assert.rejects(old.service.cloudResolve({requestId},old.sender),{
    code:'E_PERMISSION',message:'Cloud task no longer matches the exact local installation'
  });
  const row=await old.getRow();
  assert.deepEqual(row.startupFailure,{code:'E_PERMISSION',stage:'resolve',at:fixedNow});
  assert.equal(row.state,'waiting');
  assert.equal(row.runId,undefined);
  assert.equal(row.permit,undefined);
  assert.deepEqual(await old.storage.all('runs'),[]);
  assert.deepEqual(await old.storage.all('commandJournal'),[]);

  const current=await startupFixture({approvedTask:newPin,params,resolver:async()=>installed});
  const resolved=await current.service.cloudResolve({requestId:current.row.requestId},current.sender);
  assert.equal(resolved.expectedTaskInstallationId,installationId);
  assert.equal(resolved.expectedTaskGeneration,2);
  assert.equal(resolved.scriptId,newPin.scriptId);
  assert.deepEqual(resolved.params,params);
  assert.equal((await current.getRow()).startupFailure,undefined);
});

test('original resolver saves only the first finite startup error and trusted status sanitizes it',async()=>{
  let error=startupError('E_BUILTIN_VERSION_UNAVAILABLE');
  const f=await startupFixture({resolver:async()=>{throw error;}});
  await assert.rejects(f.service.cloudResolve({requestId:f.row.requestId},f.sender),sameError(error));
  const first={code:error.code,stage:'resolve',at:fixedNow};
  assert.deepEqual((await f.getRow()).startupFailure,first);
  error=startupError('E_PERMISSION');
  const put=f.storage.tx.put;let writes=0;
  f.storage.tx.put=async(...args)=>{writes++;return put(...args);};
  await assert.rejects(f.service.cloudResolve({requestId:f.row.requestId},f.sender),sameError(error));
  assert.equal(writes,0,'polling must not rewrite the first failure');
  const status=await f.service.cloudStatus({},f.sender);
  assert.deepEqual(status.requests[0].startupFailure,first);
  assert.equal(JSON.stringify(status).includes('private'),false);
  const observer=await f.service.cloudObserve({});
  assert.equal(JSON.stringify(observer).includes('startupFailure'),false,'observer remains ID-free');
  const row=await f.getRow();row.startupFailure={code:'private-param',stage:'resolve',at:fixedNow,
    message:'private message',params:row.params};await f.storage.put(KV,row,rowKey(row));
  assert.deepEqual((await f.service.cloudStatus({},f.sender)).requests[0].startupFailure,
    {code:'E_CLOUD_STARTUP',stage:'resolve',at:fixedNow});
  row.startupFailure.stage='private-stage';await f.storage.put(KV,row,rowKey(row));
  assert.equal(Object.hasOwn((await f.service.cloudStatus({},f.sender)).requests[0],'startupFailure'),false);
});

test('original Controller admission captures a matching resolved request without changing its error',async()=>{
  const f=await startupFixture(),resolved=await f.service.cloudResolve({requestId:f.row.requestId},f.sender);
  assert.equal((await f.getRow()).startupFailure,undefined,'successful resolve is not a failure');
  const error=startupError('E_BUILTIN_VERSION_UNAVAILABLE'),event={addListener(){},removeListener(){}};
  const methods=controllerMethods({storage:f.storage,api:{...f.api,
    tabs:{onActivated:event,onUpdated:event,onRemoved:event},webNavigation:{onBeforeNavigate:event,
      onCommitted:event,onHistoryStateUpdated:event,onReferenceFragmentUpdated:event}},
    session:'startup-test',clock:{now:()=>fixedNow},assertHost:async()=>host,currentHost:async()=>{},
    cloud:f.service,loadBuiltin:async()=>{throw error;}});
  const {params,...pin}=resolved;
  await assert.rejects(methods.startControllerRun({...pin,paramsWire:encodeValue(params)},f.sender),sameError(error));
  assert.deepEqual((await f.getRow()).startupFailure,{code:error.code,stage:'admission',at:fixedNow});
  assert.equal((await f.storage.all('runs')).length,0);
});

test('unknown startup codes are finite and diagnostics read/write failures preserve the original outcome',async()=>{
  for(const code of ['E_TIMEOUT','E_BUILTIN_RESOURCE','E_BUILTIN_MANIFEST','E_BUILTIN_HASH']){
    const error=startupError(code),f=await startupFixture({resolver:async()=>{throw error;}});
    await assert.rejects(f.service.cloudResolve({requestId:f.row.requestId},f.sender),sameError(error));
    const expected={code,stage:'resolve',at:fixedNow};
    assert.deepEqual((await f.getRow()).startupFailure,expected);
    assert.deepEqual((await f.service.cloudStatus({},f.sender)).requests[0].startupFailure,expected);
  }
  for(const code of ['private secret',undefined,'E_UNLISTED']){
    const error=startupError(code),f=await startupFixture({resolver:async()=>{throw error;}});
    await assert.rejects(f.service.cloudResolve({requestId:f.row.requestId},f.sender),sameError(error));
    assert.deepEqual((await f.getRow()).startupFailure,{code:'E_CLOUD_STARTUP',stage:'resolve',at:fixedNow});
  }
  for(const failure of ['capture','reread','write']){
    let checks=0;
    const error=startupError('E_TASK'),f=await startupFixture({
      onCurrentHost:async()=>{if(++checks===(failure==='capture'?1:2)&&failure!=='write')throw Error('diagnostic read failed');},
      resolver:async()=>{throw error;}});
    if(failure==='write'){
      const put=f.storage.tx.put;
      f.storage.tx.put=async(name,row,key)=>{if(row?.startupFailure)throw Error('quota');return put(name,row,key);};
    }
    await assert.rejects(f.service.cloudResolve({requestId:f.row.requestId},f.sender),sameError(error));
    assert.equal((await f.getRow()).startupFailure,undefined,failure);
  }
  const f=await startupFixture({onCurrentHost:async()=>{throw Error('diagnostic capture failed');}});
  assert.equal(await f.service.withStartupFailure(f.request,f.sender,'admission',async()=>42),42);
});

test('startup failure skips cancelled, expired, changed grant/pairing/attempt/Host and durable admissions',async()=>{
  const mutations={
    cancel:async(f,row)=>{row.cancelRequestedAt=fixedNow;},
    remoteCancel:async(f,row)=>{row.assignment.cancelled=true;},
    expired:async(f,row)=>{row.assignment.leaseUntil=fixedNow;},
    state:async(f,row)=>{row.state='cancelled';},
    grant:async f=>{const c=await f.storage.get(KV,CONFIG);c.grantId='new-grant';await f.storage.put(KV,c,CONFIG);},
    disabled:async f=>{const c=await f.storage.get(KV,CONFIG);c.enabled=false;await f.storage.put(KV,c,CONFIG);},
    pairing:async f=>{const c=await f.storage.get(KV,CONFIG);c.pairingGeneration++;await f.storage.put(KV,c,CONFIG);},
    namespace:async(f,row)=>{row.namespace='tool:other';},
    attempt:async(f,row)=>{row.assignment.attemptEpoch++;row.identity.attemptEpoch++;},
    job:async(f,row)=>{row.assignment.jobId='new-job';row.identity.jobId='new-job';},
    claim:async(f,row)=>{row.assignment.claimId='new-claim';row.identity.claimId='new-claim';},
    assignment:async(f,row)=>{row.assignment.assignmentId='new-assignment';row.identity.assignmentId='new-assignment';},
    digest:async(f,row)=>{row.digest='changed';},
    requestKey:async(f,row)=>{row.storageKey+=':changed';},
    params:async(f,row)=>{row.params.secret='changed';},
    target:async(f,row)=>{row.assignment.target.url+='?changed';},
    run:async(f,row)=>{row.runId='original-run';},
    journal:async f=>{await f.storage.put('commandJournal',{tag:'controller-start',runId:'original-run'},'cloud-start:'+f.row.requestId);}
  };
  for(const [name,mutate]of Object.entries(mutations)){
    const f=await startupFixture(),error=startupError('E_TASK');
    await assert.rejects(f.service.withStartupFailure(f.request,f.sender,'admission',async()=>{
      const row=await f.getRow();await mutate(f,row);await f.storage.put(KV,row,rowKey(f.row));throw error;
    }),sameError(error));
    assert.equal((await f.getRow()).startupFailure,undefined,name);
  }
  for(const field of ['registrationId','hostDocumentId','hostInstanceId']){
    const live=clone(host),f=await startupFixture({onCurrentHost:async(_tx,captured)=>{
      if(captured[field]!==live[field])throw startupError('E_OWNER');
    }}),error=startupError('E_TASK');
    await assert.rejects(f.service.withStartupFailure(f.request,f.sender,'admission',async()=>{
      live[field]+=':changed';throw error;
    }),sameError(error));
    assert.equal((await f.getRow()).startupFailure,undefined,field);
  }
});

test('admission diagnostic rejects every changed original resolved pin, params and target',async()=>{
  for(const [field,value]of Object.entries({requestId:'wrong-request',cloudRequestId:'cloud:wrong-request',scriptId:'wrong-script',revision:2,
    contentHash:'wrong-hash',expectedTaskGeneration:2,expectedTaskInstallationId:'wrong-install',
    paramsWire:encodeValue({secret:'different'}),target:{mode:'owned',url:'https://different.example/'}})){
    const f=await startupFixture(),error=startupError('E_TASK');
    await assert.rejects(f.service.withStartupFailure({...f.request,[field]:value},f.sender,'admission',async()=>{throw error;}),sameError(error));
    assert.equal((await f.getRow()).startupFailure,undefined,field);
  }
});

test('failure after durable Run commit preserves the original Run and Result without startup replacement',async()=>{
  const f=await startupFixture(),error=startupError('E_PERMISSION');
  const run={...runFor({...f.row,runRef:{runId:'original-run',resultId:'original-result'}}),paramsWire:f.request.paramsWire};
  const result={tag:'controller-result',runId:run.runId,resultId:run.resultId,namespace,state:'failed',outcome:{error:{code:error.code}}};
  await assert.rejects(f.service.withStartupFailure(f.request,f.sender,'admission',async()=>{
    await f.storage.transaction([KV,'runs','results','commandJournal'],'readwrite',async tx=>{
      await f.service.bind(tx,run,f.request,host);run.state='failed';run.retirementState='released';
      await tx.put('runs',run,run.runId);await tx.put('results',result,result.resultId);
      await tx.put('commandJournal',{tag:'controller-start',runId:run.runId},'cloud-start:'+f.row.requestId);
    });
    throw error;
  }),sameError(error));
  assert.equal((await f.getRow()).startupFailure,undefined);
  assert.deepEqual(await f.storage.get('runs',run.runId),run);
  assert.deepEqual(await f.storage.get('results',result.resultId),result);
  assert.equal((await f.storage.all('runs')).length,1);
  assert.equal((await f.storage.all('results')).length,1);
});
