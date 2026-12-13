import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {canonical} from '../../src/platform/protocol.js';
import {createCloudService} from '../../src/cloud-control/service.js';

const KV='frameworkKV',CONFIG='cloud:config',PREFIX='cloud:request:';
const namespace='tool:trusted-extension',taskId='task.alpha',otherTaskId='task.beta';
const host={namespace,principal:'extension-tool:trusted-extension',registrationId:'host-one',
  hostDocumentId:'doc-one',hostInstanceId:'host-instance'};
const sender={id:'trusted-extension',documentId:'doc-one',url:'chrome-extension://trusted-extension/sidepanel.html'};
const runRef={runId:'run-one',resultId:'result-one',requestId:'cloud:assignment-one',
  sourceHash:'source-one',manifestHash:'manifest-one',grantId:'grant-one'};
const task={taskId,version:'1.0.0',manifestHash:'manifest-one',contentHash:'source-one',
  scriptId:'script-one',revision:1,generation:1,installationId:'install-one',
  manifest:{siteOrigins:['https://allowed.example'],permissions:[],
    paramsSchema:{type:'object',properties:{},required:[],additionalProperties:false}},
  resultAllowed:true};
const otherTask={...task,taskId:otherTaskId,resultAllowed:true};
const config={url:'https://provider.example',providerId:'provider-one',credential:'credential-one',
  executorId:'executor-one',namespace,enabled:true,grantId:'grant-one',claimId:'claim-one',
  pendingRequestId:null,tasks:[task,otherTask]};
const baseRow={tag:'cloud-request-v1',namespace,requestId:runRef.requestId,runId:runRef.runId,
  runRef,grantId:'grant-one',createdAt:100,state:'permitted',
  assignment:{assignmentId:'assignment-one',executorId:'executor-one',claimId:'claim-one',
    jobId:'job-one',leaseUntil:60_000,target:{mode:'owned',url:'https://allowed.example/form'}},
  permit:{providerId:'provider-one',assignmentId:'assignment-one',permitId:'permit-one',
    runRef,leaseUntil:60_000},
  params:{},task};
const baseRun={tag:'controller-run',namespace,principal:host.principal,registrationId:host.registrationId,
  hostDocumentId:host.hostDocumentId,hostInstanceId:host.hostInstanceId,runId:runRef.runId,
  resultId:runRef.resultId,scriptId:'script-one',contentHash:'source-one',
  requestId:runRef.requestId,cloudRequestId:runRef.requestId,cloudRequestKey:PREFIX+runRef.requestId,
  state:'running',retirementState:'not-started',cancelSeq:0,ownerEpoch:1,runRevision:1,eventSeq:0,
  resultDeliveryRevoked:false,revision:{sourceHash:'source-one'}};
const baseResult={tag:'controller-result',namespace,runId:runRef.runId,resultId:runRef.resultId,
  revision:{sourceHash:'source-one'},state:'completed',outcome:{ok:true,valueWire:{type:'json',value:7}}};

const receiptDigest=options=>createHash('sha256').update(canonical(JSON.parse(options.body))).digest('hex');
const clone=value=>value===undefined?undefined:structuredClone(value);
const rowKey=row=>row.storageKey||PREFIX+row.requestId;
const errorCode=code=>error=>error?.code===code;
const deferred=()=>{let resolve,reject;const promise=new Promise((ok,no)=>{resolve=ok;reject=no;});return {promise,resolve,reject};};

function memoryStorage(){
  const data=new Map();let transactions=0;
  const store=name=>{if(!data.has(name))data.set(name,new Map());return data.get(name);};
  const snapshot=()=>new Map([...data].map(([name,values])=>[name,new Map([...values].map(([key,value])=>[key,clone(value)]))]));
  const restore=snap=>{data.clear();for(const [name,values]of snap)data.set(name,values);};
  return {
    get transactions(){return transactions;},
    seed(name,key,value){store(name).set(key,clone(value));},
    value(name,key){return clone(store(name).get(key));},
    allValues(name){return [...store(name).values()].map(clone);},
    async transaction(stores,mode,fn){
      transactions++;
      const before=mode==='readwrite'?snapshot():null;
      const check=name=>assert.ok(stores.includes(name),`store ${name} was not declared`);
      const tx={
        get:async(name,key)=>{check(name);return clone(store(name).get(key));},
        put:async(name,value,key)=>{check(name);assert.equal(mode,'readwrite');store(name).set(key,clone(value));},
        delete:async(name,key)=>{check(name);assert.equal(mode,'readwrite');store(name).delete(key);},
        all:async name=>{check(name);return [...store(name).values()].map(clone);}
      };
      try{return await fn(tx);}catch(error){if(before)restore(before);throw error;}
    }
  };
}

function fixture({row=baseRow,run=baseRun,result=baseResult,fetcher}={}){
  const storage=memoryStorage(),emitted=[];
  storage.seed(KV,CONFIG,config);
  storage.seed(KV,rowKey(row),row);
  storage.seed('runs',run.runId,run);
  storage.seed('runs','@slot',{tag:'slot',currentRunId:null});
  if(result)storage.seed('results',result.resultId,result);
  const api={runtime:{id:'trusted-extension'},permissions:{contains:async()=>true}};
  const service=createCloudService({storage,api,clock:{now:()=>1000},
    assertHost:async()=>host,
    currentHost:async()=>{},
    resolveTask:async request=>request.taskId===taskId?task:otherTask,
    emitToHost:async(registrationId,event)=>emitted.push({registrationId,event}),
    fetcher:fetcher??(async(url,options)=>{
      if(url.endsWith('/v1/reconcile'))return Response.json({providerId:'provider-one',
        assignments:[{assignmentId:'assignment-one',runRef,leaseUntil:60_000}]});
      if(url.endsWith('/v1/receipt'))return Response.json({receiptId:'receipt-one',digest:receiptDigest(options)});
      return Response.json({});
    })});
  return {storage,service,emitted};
}

test('running independent result revocation only tightens output delivery for the approved Task',async()=>{
  const {storage,service}=fixture();
  const receipt=await service.cloudRevokeResults({taskId},sender);
  assert.deepEqual(receipt,{revoked:true,taskId,resultAllowed:false,rowsChanged:1,runsChanged:1,receiptsPreserved:0});
  const c=storage.value(KV,CONFIG),row=storage.value(KV,PREFIX+runRef.requestId),run=storage.value('runs',runRef.runId);
  assert.equal(c.enabled,true);
  assert.equal(c.tasks.find(row=>row.taskId===taskId).resultAllowed,false);
  assert.equal(c.tasks.find(row=>row.taskId===otherTaskId).resultAllowed,true);
  assert.equal(row.task.resultAllowed,false);
  assert.equal(row.state,'permitted');
  assert.deepEqual(row.permit,baseRow.permit);
  assert.equal(run.resultDeliveryRevoked,true);
  assert.equal(run.state,'running');
  assert.equal(run.retirementState,'not-started');
});

test('revoking one Task preserves another approved Task receipt already in flight',async()=>{
  let receiptStarted,releaseReceipt,receiptSignal;
  const started=new Promise(resolve=>{receiptStarted=resolve;});
  const release=new Promise(resolve=>{releaseReceipt=resolve;});
  const fetcher=async(url,options)=>{
    if(url.endsWith('/v1/reconcile'))return Response.json({providerId:'provider-one',
      assignments:[{assignmentId:'assignment-one',runRef,leaseUntil:60_000}]});
    if(url.endsWith('/v1/receipt')){
      receiptSignal=options.signal;receiptStarted();await release;
      if(receiptSignal.aborted)throw receiptSignal.reason;
      return Response.json({receiptId:'other-task-receipt',digest:receiptDigest(options)});
    }
    return Response.json({});
  };
  const row={...baseRow,task:otherTask,receipt:null,delivery:null};
  const run={...baseRun,state:'completed',retirementState:'released'};
  const {storage,service}=fixture({row,run,result:baseResult,fetcher});
  const pending=service.reconcile();await started;
  await service.cloudRevokeResults({taskId},sender);
  assert.equal(receiptSignal.aborted,false);
  releaseReceipt();await pending;
  assert.equal(storage.value(KV,rowKey(row)).receipt.receiptId,'other-task-receipt');
  assert.equal(storage.value('runs',run.runId).resultDeliveryRevoked,false);
  assert.deepEqual(storage.value('results',baseResult.resultId),baseResult);
  const c=storage.value(KV,CONFIG);
  assert.equal(c.tasks.find(t=>t.taskId===taskId).resultAllowed,false);
  assert.equal(c.tasks.find(t=>t.taskId===otherTaskId).resultAllowed,true);
});

test('an outstanding execution lease renewal remains valid across output revoke',async()=>{
  let renewalStarted,releaseRenewal;
  const started=new Promise(resolve=>{renewalStarted=resolve;});
  const release=new Promise(resolve=>{releaseRenewal=resolve;});
  const fetcher=async url=>{
    if(url.endsWith('/v1/reconcile')){
      return Response.json({providerId:'provider-one',assignments:[
        {assignmentId:'assignment-one',runRef,leaseUntil:60_000}]});
    }
    if(url.endsWith('/v1/renew')){renewalStarted();await release;return Response.json({leaseUntil:80_000});}
    return Response.json({});
  };
  const {storage,service}=fixture({fetcher});
  const pending=service.reconcile();await started;
  await service.cloudRevokeResults({taskId},sender);
  releaseRenewal();await pending;
  const row=storage.value(KV,PREFIX+runRef.requestId),run=storage.value('runs',runRef.runId);
  assert.equal(row.permit.leaseUntil,80_000);
  assert.equal(row.task.resultAllowed,false);
  assert.equal(run.state,'running');
  assert.equal(run.resultDeliveryRevoked,true);
  assert.equal(run.retirementState,'not-started');
});

test('revocation aborts an in-flight receipt and prevents async confirmation',async()=>{
  let receiptStarted,releaseReceipt;
  const started=new Promise(resolve=>{receiptStarted=resolve;});
  const release=new Promise(resolve=>{releaseReceipt=resolve;});
  let receiptSignal;
  const row={...baseRow,state:'permitted',receipt:null,delivery:null};
  const run={...baseRun,state:'completed',retirementState:'released'};
  const fetcher=async(url,options)=>{
    if(url.endsWith('/v1/reconcile'))return Response.json({providerId:'provider-one',
      assignments:[{assignmentId:'assignment-one',runRef,leaseUntil:60_000}]});
    if(url.endsWith('/v1/receipt')){
      receiptSignal=options.signal;receiptStarted();
      await release;
      if(receiptSignal.aborted)throw receiptSignal.reason;
      return Response.json({receiptId:'late-receipt',digest:receiptDigest(options)});
    }
    return Response.json({});
  };
  const {storage,service}=fixture({row,run,result:baseResult,fetcher});
  const pending=service.reconcile().catch(error=>error);
  await started;
  await service.cloudRevokeResults({taskId},sender);
  assert.equal(receiptSignal.aborted,true);
  releaseReceipt();
  await pending;
  const storedRow=storage.value(KV,PREFIX+runRef.requestId),storedRun=storage.value('runs',runRef.runId);
  assert.equal(storedRow.receipt ?? null,null);
  assert.equal(storedRow.delivery.state,'aborted');
  assert.equal(storedRow.delivery.reason,'E_CLOUD_REVOKED');
  assert.equal(storedRow.task.resultAllowed,false);
  assert.equal(storedRun.resultDeliveryRevoked,true);
  assert.deepEqual(storage.value('results',runRef.resultId),baseResult);
});

test('settled remote receipt is preserved and not rewritten as failure',async()=>{
  const row={...baseRow,state:'finished',receipt:{receiptId:'already-remote',digest:'remote-digest'},
    delivery:{state:'confirmed',receiptKey:runRef.resultId,grantId:'grant-one',runRef}};
  const run={...baseRun,state:'completed',retirementState:'released'};
  const {storage,service}=fixture({row,run,result:baseResult});
  const receipt=await service.cloudRevokeResults({taskId},sender);
  const storedRow=storage.value(KV,PREFIX+runRef.requestId),storedRun=storage.value('runs',runRef.runId);
  assert.equal(receipt.receiptsPreserved,1);
  assert.equal(storedRow.state,'finished');
  assert.deepEqual(storedRow.receipt,row.receipt);
  assert.equal(storedRow.delivery.state,'confirmed');
  assert.equal(storedRow.reason,undefined);
  assert.equal(storedRun.state,'completed');
  assert.equal(storedRun.retirementState,'released');
  assert.equal(storedRun.resultDeliveryRevoked,true);
  assert.deepEqual(storage.value('results',runRef.resultId),baseResult);
});

test('invalid schema, unknown task and forged Host do not mutate durable rows',async()=>{
  {
    const {storage,service}=fixture();
    await assert.rejects(service.cloudRevokeResults({taskId,extra:true},sender),errorCode('E_SCHEMA'));
    assert.deepEqual(storage.value(KV,CONFIG),config);
  }
  {
    const {storage,service}=fixture();
    await assert.rejects(service.cloudRevokeResults({taskId:'missing-task'},sender),errorCode('E_TASK'));
    assert.deepEqual(storage.value(KV,CONFIG),config);
    assert.deepEqual(storage.value(KV,PREFIX+runRef.requestId),baseRow);
  }
  {
    const storage=memoryStorage();
    storage.seed(KV,CONFIG,config);storage.seed(KV,PREFIX+runRef.requestId,baseRow);storage.seed('runs',runRef.runId,baseRun);
    const service=createCloudService({storage,api:{runtime:{id:'trusted-extension'},permissions:{contains:async()=>true}},
      assertHost:async()=>{throw Object.assign(new Error('forged sender'),{code:'E_OWNER'});},
      currentHost:async()=>assert.fail('currentHost must not run for a rejected sender'),
      resolveTask:async()=>task,emitToHost:async()=>{},fetcher:async()=>Response.json({})});
    await assert.rejects(service.cloudRevokeResults({taskId},sender),errorCode('E_OWNER'));
    assert.equal(storage.transactions,0);
    assert.deepEqual(storage.value(KV,CONFIG),config);
    assert.deepEqual(storage.value(KV,PREFIX+runRef.requestId),baseRow);
  }
});

test('revocation between remote claim and local row persistence stores current output consent',async()=>{
  const gate=deferred(),assignmentId='assignment-delayed',requestId='cloud:'+assignmentId;
  let claimReached=false;
  const assignment={assignmentId,executorId:'executor-one',claimId:'claim-one',jobId:'job-delayed',
    leaseUntil:60_000,task:{taskId,version:task.version,manifestHash:task.manifestHash,sourceHash:task.contentHash},
    params:{},target:{mode:'owned',url:'https://allowed.example/form'}};
  const fetcher=async(url)=>{
    if(url.endsWith('/v1/claim')){claimReached=true;await gate.promise;return Response.json({assignment});}
    return Response.json({providerId:'provider-one',assignments:[]});
  };
  const storage=memoryStorage(),emitted=[];
  storage.seed(KV,CONFIG,config);storage.seed('runs','@slot',{tag:'slot',currentRunId:null});
  const service=createCloudService({storage,api:{runtime:{id:'trusted-extension'},permissions:{contains:async()=>true}},
    clock:{now:()=>1000},assertHost:async()=>host,currentHost:async()=>{},
    resolveTask:async request=>request.taskId===taskId?task:otherTask,
    emitToHost:async(registrationId,event)=>emitted.push({registrationId,event}),fetcher});
  service.connection('authenticated');service.setReconciled(true);
  const pending=service.cloudNext({},sender);
  while(!claimReached)await Promise.resolve();
  await service.cloudRevokeResults({taskId},sender);
  gate.resolve();
  assert.deepEqual(await pending,{requestId});
  const row=storage.allValues(KV).find(value=>value?.tag==='cloud-request-v1'&&value.requestId===requestId);
  const c=storage.value(KV,CONFIG);
  assert.equal(row.task.resultAllowed,false);
  assert.equal(c.tasks.find(row=>row.taskId===taskId).resultAllowed,false);
  assert.equal(row.runId,undefined);
  assert.equal(storage.value('runs','@slot').currentRunId,null);
});

test('active permit renewal survives output revocation for the same Task',async()=>{
  const row={...baseRow,state:'permitted',receipt:null,delivery:null,
    permit:{...baseRow.permit,leaseUntil:2_000},assignment:{...baseRow.assignment,leaseUntil:60_000}};
  const run={...baseRun,state:'running',retirementState:'not-started'};
  const calls=[];
  const fetcher=async(url,options)=>{
    const body=JSON.parse(options.body);calls.push({url,body});
    if(url.endsWith('/v1/reconcile'))return Response.json({providerId:'provider-one',
      assignments:[{assignmentId:'assignment-one',runRef,leaseUntil:60_000,cancelled:false}]});
    if(url.endsWith('/v1/renew'))return Response.json({leaseUntil:90_000});
    return Response.json({});
  };
  const {storage,service}=fixture({row,run,result:baseResult,fetcher});
  await service.cloudRevokeResults({taskId},sender);
  await service.reconcile();
  const renewed=storage.value(KV,PREFIX+runRef.requestId);
  assert.equal(calls.some(call=>call.url.endsWith('/v1/renew')),true);
  assert.equal(renewed.permit.leaseUntil,90_000);
  assert.equal(renewed.task.resultAllowed,false);
  assert.equal(storage.value('runs',runRef.runId).resultDeliveryRevoked,true);
  assert.equal(storage.value('runs',runRef.runId).state,'running');
});

test('late receipt success that ignores AbortSignal is not confirmed after revoke',async()=>{
  let receiptStarted,releaseReceipt;
  const started=new Promise(resolve=>{receiptStarted=resolve;});
  const release=new Promise(resolve=>{releaseReceipt=resolve;});
  const row={...baseRow,state:'permitted',receipt:null,delivery:null};
  const run={...baseRun,state:'completed',retirementState:'released'};
  const fetcher=async(url,options)=>{
    if(url.endsWith('/v1/reconcile'))return Response.json({providerId:'provider-one',
      assignments:[{assignmentId:'assignment-one',runRef,leaseUntil:60_000}]});
    if(url.endsWith('/v1/receipt')){
      receiptStarted();await release;
      return Response.json({receiptId:'ignored-abort-receipt',digest:receiptDigest(options)});
    }
    return Response.json({});
  };
  const {storage,service}=fixture({row,run,result:baseResult,fetcher});
  const pending=service.reconcile();
  await started;
  await service.cloudRevokeResults({taskId},sender);
  releaseReceipt();
  await pending;
  const storedRow=storage.value(KV,PREFIX+runRef.requestId);
  assert.equal(storedRow.receipt ?? null,null);
  assert.equal(storedRow.delivery.state,'aborted');
  assert.equal(storedRow.state,'permitted');
  assert.deepEqual(storage.value('results',runRef.resultId),baseResult);
});

test('output revoke preserves remote run replay guard after reconcile',async()=>{
  const assignmentId='assignment-one';
  const fetcher=async(url)=>{
    if(url.endsWith('/v1/reconcile'))return Response.json({providerId:'provider-one',
      assignments:[{assignmentId,runRef,leaseUntil:60_000}]});
    if(url.endsWith('/v1/claim'))return Response.json({assignment:{assignmentId,executorId:'executor-one',
      claimId:'claim-one',jobId:'job-one',leaseUntil:60_000,
      task:{taskId,version:task.version,manifestHash:task.manifestHash,sourceHash:task.contentHash},
      params:{},target:{mode:'owned',url:'https://allowed.example/form'}}});
    return Response.json({});
  };
  const storage=memoryStorage();
  storage.seed(KV,CONFIG,config);storage.seed('runs','@slot',{tag:'slot',currentRunId:null});
  const service=createCloudService({storage,api:{runtime:{id:'trusted-extension'},permissions:{contains:async()=>true}},
    clock:{now:()=>1000},assertHost:async()=>host,currentHost:async()=>{},
    resolveTask:async request=>request.taskId===taskId?task:otherTask,
    emitToHost:async()=>{},fetcher});
  service.connection('authenticated');service.setReconciled(true);
  await service.reconcile();
  await service.cloudRevokeResults({taskId},sender);
  await assert.rejects(service.cloudNext({},sender),errorCode('E_RUN_REF'));
  assert.equal(storage.allValues(KV).filter(row=>row?.tag==='cloud-request-v1').length,0);
});

function nextFixture({changes={},remote=[],original=baseRow,extra={}}={}){
  const calls=[];
  const assignment={...baseRow.assignment,assignmentId:'new-assignment',
    task:{taskId,version:task.version,manifestHash:task.manifestHash,sourceHash:task.contentHash},
    params:{},...changes};
  const f=fixture({row:original,fetcher:async(url,options)=>{
    calls.push(new URL(url).pathname);
    if(url.endsWith('/reconcile'))return Response.json({providerId:config.providerId,assignments:remote});
    assert.ok(url.endsWith('/claim'));
    return Response.json({assignment:{...assignment,claimId:JSON.parse(options.body).claimId},...extra});
  }});
  f.service.connection('authenticated');
  f.service.setReconciled(true);
  return {...f,calls,next:()=>f.service.cloudNext({},sender),
    requests:()=>f.storage.allValues(KV).filter(row=>row.tag==='cloud-request-v1')};
}

test('next excludes the original job across assignments, grants and pairing generations',async()=>{
  for(const state of ['waiting','cancelled','permitted','finished','OUTCOME_UNKNOWN']){
    const original={...baseRow,state,grantId:'old-grant',identity:{jobId:'job-one',
      pairing:{providerId:config.providerId,pairingId:'old',pairingGeneration:1}}};
    const f=nextFixture({original,changes:{target:{mode:'owned',url:'https://allowed.example/changed'}}});
    await assert.rejects(f.next(),errorCode(state==='OUTCOME_UNKNOWN'?'E_EFFECT_UNKNOWN':'E_REQUEST_CONFLICT'));
    assert.deepEqual(f.requests(),[original]);
    assert.deepEqual(f.calls,['/v1/claim']);
  }
});

test('next keeps independent legacy claims and reuses their pending request',async()=>{
  for(const options of [{changes:{jobId:'independent'}},
    {original:{...baseRow,identity:{jobId:'job-one',pairing:{providerId:'other-provider'}}}}]){
    const f=nextFixture(options);
    assert.deepEqual(await f.next(),{requestId:'cloud:new-assignment'});
    assert.deepEqual(await f.next(),{requestId:'cloud:new-assignment'});
    assert.equal(f.requests().length,2);
    assert.deepEqual(f.calls,['/v1/claim']);
  }
});

test('next rejects unproven attempts and partial orchestration before creating a waiting row',async()=>{
  for(const changes of [{attemptEpoch:2},{steps:[]},{continuation:null},{workflowId:'partial'},
    {task:{taskId,version:task.version,manifestHash:task.manifestHash,sourceHash:task.contentHash,stage:1}}]){
    const f=nextFixture({changes:{jobId:'independent',...changes}});
    await assert.rejects(f.next(),errorCode('E_ASSIGNMENT'));
    assert.deepEqual(f.requests(),[baseRow]);
    assert.deepEqual(f.calls,['/v1/claim']);
  }
  const f=nextFixture({changes:{jobId:'independent'},extra:{continuation:{}}});
  await assert.rejects(f.next(),errorCode('E_ASSIGNMENT'));
});

test('reconcile protects a remote job even when its original assignment is missing locally',async()=>{
  const f=nextFixture({original:{...baseRow,grantId:'old'},changes:{jobId:'remote-job'},
    remote:[{assignmentId:'remote-first',jobId:'remote-job',runRef}]});
  await f.service.reconcile();
  await assert.rejects(f.next(),errorCode('E_REQUEST_CONFLICT'));
  assert.equal(f.requests().length,1);
  assert.deepEqual(f.calls,['/v1/reconcile','/v1/claim']);
});

test('persisted unknown effect survives journal loss and a released result without receipt upload',async()=>{
  const row={...baseRow,state:'OUTCOME_UNKNOWN',reason:'E_EFFECT_UNKNOWN'};
  const calls=[];
  const f=fixture({row,run:{...baseRun,state:'interrupted',retirementState:'released'},
    result:{...baseResult,state:'interrupted'},fetcher:async url=>{
      calls.push(new URL(url).pathname);
      return Response.json({providerId:config.providerId,assignments:[{...row.assignment,runRef}]});
    }});
  await f.service.reconcile();
  assert.deepEqual(calls,['/v1/reconcile']);
  assert.deepEqual(f.storage.value(KV,rowKey(row)),row);
});

test('next checks later request pages in the same admission transaction',async()=>{
  const f=nextFixture(),transaction=f.storage.transaction;
  const pages=[];
  f.storage.transaction=(stores,mode,work)=>transaction(stores,mode,tx=>work({...tx,
    async scanEntries(store,{prefix,afterKey,limit}){
      assert.equal(mode,'readwrite');
      assert.equal(store,KV);
      assert.equal(prefix,PREFIX);
      pages.push(afterKey);
      if(afterKey)return [{key:rowKey(baseRow),value:baseRow}];
      return Array.from({length:limit},(_,i)=>({key:PREFIX+i,value:{...baseRow,
        assignment:{...baseRow.assignment,jobId:'independent-'+i}}}));
    }
  }));
  await assert.rejects(f.next(),errorCode('E_REQUEST_CONFLICT'));
  assert.equal(pages.length,2);
  assert.deepEqual(f.requests(),[baseRow]);
});

test('next refuses a claim with a surviving start journal even if its row disappeared',async()=>{
  const f=nextFixture({changes:{jobId:'independent'}});
  f.storage.seed('commandJournal','cloud-start:cloud:new-assignment',{runId:'original'});
  await assert.rejects(f.next(),errorCode('E_RUN_REF'));
  assert.deepEqual(f.requests(),[baseRow]);
});

test('pending pointer cannot bypass an earlier unknown job after pairing rotation',async()=>{
  const f=nextFixture({changes:{jobId:'pending-job'}});
  await f.next();
  f.storage.seed(KV,rowKey(baseRow),{...baseRow,grantId:'previous',state:'OUTCOME_UNKNOWN',
    assignment:{...baseRow.assignment,jobId:'pending-job'}});
  await assert.rejects(f.next(),errorCode('E_EFFECT_UNKNOWN'));
  assert.deepEqual(f.calls,['/v1/claim']);
});

test('same assignment under a different job cannot escape its original pairing ledger',async()=>{
  const f=nextFixture({original:{...baseRow,identity:{pairing:{providerId:config.providerId,pairingId:'previous'}}},
    changes:{assignmentId:baseRow.assignment.assignmentId,jobId:'changed'}});
  await assert.rejects(f.next(),errorCode('E_REQUEST_CONFLICT'));
  assert.equal(f.requests().length,1);
});

test('a late admission cannot restore a frozen request, and expired claims never seek admission',async()=>{
  for(const expired of [true,false]){
    const run={...baseRun,state:'preparing'};
    const row={...baseRow,state:'prepared',permit:null,
      assignment:{...baseRow.assignment,leaseUntil:expired?1000:60_000}};
    let calls=0;
    const f=fixture({row,run,result:null,fetcher:async()=>{
      calls++;
      f.storage.seed(KV,rowKey(row),{...row,state:'OUTCOME_UNKNOWN'});
      return Response.json(baseRow.permit);
    }});
    await assert.rejects(f.service.permit(run),errorCode(expired?'E_LEASE':'E_CLOUD_FENCED'));
    assert.equal(calls,expired?0:1);
    assert.equal(f.storage.value(KV,rowKey(row)).permit,null);
  }
});

test('lost admission response cannot trigger another request after the outcome freezes',async()=>{
  const row={...baseRow,state:'prepared',permit:null};
  const run={...baseRun,state:'preparing'};
  let calls=0;
  const f=fixture({row,run,result:null,fetcher:async()=>{
    calls++;
    f.storage.seed(KV,rowKey(row),{...row,state:'OUTCOME_UNKNOWN'});
    throw TypeError('lost admission response');
  }});
  await assert.rejects(f.service.permit(run),errorCode('E_CLOUD_FENCED'));
  assert.equal(calls,1);
});

test('two isolated devices sharing a controlled single-winner admission only activate one Run',async()=>{
  const bothArrived=deferred(),attempts=[];
  function device(id){
    const pairing={providerId:config.providerId,executorId:'device-'+id,pairingId:'pair-'+id,pairingGeneration:1};
    const identity={assignmentId:'dispatch-'+id,jobId:'shared-job',claimId:'claim-'+id,attemptEpoch:1};
    const requestId='cloud:'+identity.assignmentId;
    const ref={...runRef,requestId,runId:'run-'+id,resultId:'result-'+id};
    const run={...baseRun,...ref,cloudRequestId:requestId,cloudRequestKey:PREFIX+requestId,state:'preparing'};
    const row={...baseRow,requestId,runId:ref.runId,runRef:ref,state:'prepared',permit:null,
      identity:{...identity,pairing},assignment:{...baseRow.assignment,...pairing,...identity}};
    const f=fixture({row,run,result:null,fetcher:async(url,options)=>{
      assert.ok(url.endsWith('/admission'));
      const body=JSON.parse(options.body);
      assert.deepEqual(body.binding,{...pairing,...identity});
      attempts.push(body);
      if(attempts.length===2)bothArrived.resolve();
      await bothArrived.promise;
      // Model a provider returning the one issued permit on competing claims.
      const winner=attempts[0];
      return Response.json({...winner.binding,runRef:winner.runRef,permitId:'only',leaseUntil:60_000});
    }});
    f.storage.seed(KV,CONFIG,{...config,...pairing});
    return {admit:()=>f.service.permit(run),active:()=>f.storage.transaction([KV],'readonly',tx=>f.service.assertActive(tx,run))};
  }
  const devices=[device(1),device(2)];
  const admissions=await Promise.allSettled(devices.map(d=>d.admit()));
  assert.equal(attempts.length,2);
  assert.equal(admissions.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(admissions.find(r=>r.status==='rejected').reason.code,'E_PERMIT');
  const active=await Promise.allSettled(devices.map(d=>d.active()));
  assert.deepEqual(active.map(r=>r.status),admissions.map(r=>r.status));
});

function providerOnlyPermit(){
  const pairing={providerId:config.providerId,executorId:config.executorId,pairingId:'pair',pairingGeneration:1};
  const identity={pairing,assignmentId:'assignment-one',jobId:'job-one',claimId:'claim-one',attemptEpoch:1};
  const assignment={...baseRow.assignment,...pairing,attemptEpoch:1,controlProtocol:2,controlGeneration:'generation'};
  const row={...baseRow,identity,assignment,state:'prepared',permit:null};
  const run={...baseRun,state:'interrupted',retirementState:'released',workerRetired:true,target:null,identity:null,
    requestDigest:'original',cloudControlProtocol:2,cloudControlGeneration:assignment.controlGeneration};
  const result={...baseResult,state:run.state,outcome:{ok:false,error:{code:'E_HOST_CLOSED'}}};
  const remote={...assignment,runRef,permit:{...assignment,...baseRow.permit},receipt:null,cancelled:false};
  const assignments=[remote],calls=[];
  const f=fixture({row,run,result,fetcher:async(url,options)=>{
    const body=JSON.parse(options.body);
    calls.push([new URL(url).pathname,body.assignmentId]);
    if(url.endsWith('/reconcile'))return Response.json({...pairing,assignments});
    assert.ok(url.endsWith('/receipt'));
    assert.equal(body.result.visibility,'status-only');
    return Response.json({receiptId:'second-receipt',digest:receiptDigest(options)});
  }});
  f.storage.seed(KV,CONFIG,{...config,...pairing});
  f.storage.seed('commandJournal','cloud-start:'+row.requestId,
    {tag:'controller-start',runId:run.runId,requestDigest:run.requestDigest});
  return {...f,row,run,result,assignments,calls};
}

test('C+01–03 a Provider-only permit fences the retired pre-start Run without blocking the next receipt',async()=>{
  const {row,run,result,storage,service,assignments,calls}=providerOnlyPermit();
  const ref={...runRef,requestId:'cloud:assignment-two',runId:'run-two',resultId:'result-two'};
  const ids={assignmentId:'assignment-two',jobId:'job-two',claimId:'claim-two'};
  const assignment={...row.assignment,...ids},permit={...assignment,runRef:ref,permitId:'permit-two'};
  const second={...baseRow,assignment,permit,identity:{...row.identity,...ids},task:{...otherTask,resultAllowed:false},
    requestId:ref.requestId,runId:ref.runId,runRef:ref};
  assignments.push({...assignment,runRef:ref,permit});
  storage.seed(KV,rowKey(second),second);
  storage.seed('runs',ref.runId,{...baseRun,...ref,cloudRequestId:ref.requestId,cloudRequestKey:rowKey(second),
    state:'completed',retirementState:'released'});
  storage.seed('results',ref.resultId,{...baseResult,runId:ref.runId,resultId:ref.resultId});

  await service.reconcile();
  assert.equal(storage.value(KV,rowKey(second)).receipt.receiptId,'second-receipt');
  await service.reconcile();
  await assert.rejects(service.permit(run),errorCode('E_CLOUD_FENCED'));
  assert.deepEqual(calls,[['/v1/reconcile',undefined],['/v1/receipt',ids.assignmentId],['/v1/reconcile',undefined]]);
  assert.deepEqual(storage.value(KV,rowKey(row)),{...row,state:'finished',reason:'E_PERMIT'});
  assert.deepEqual(storage.value('runs',run.runId),run);
  assert.deepEqual(storage.value('results',run.resultId),result);
});

test('Provider-only reconciliation preserves cancellation and rejects mismatched or started attempts',async()=>{
  for(const change of ['cancelled','foreign','started','pending','missing-journal','ticket','remote-receipt']){
    const {row,run,storage,service,assignments:[remote],calls}=providerOnlyPermit();
    if(change==='cancelled'){
      remote.cancelled=true;
      Object.assign(row,{state:'finished',reason:'E_CLOUD_CANCELLED',cancelRequestedAt:900,remoteCancelConfirmed:true});
    }
    if(change==='foreign')remote.permit.attemptEpoch++;
    if(change==='started')row.startIntent={startId:run.requestId,challenge:'issued'};
    if(change==='pending')row.delivery={state:'pending',visibility:'full'};
    if(change==='ticket')storage.seed('runs',run.runId,{...run,cloudStartTicketId:'issued'});
    if(change==='remote-receipt')remote.receipt={receiptId:'unexpected',digest:'conflicting'};
    if(change==='missing-journal')await storage.transaction(['commandJournal'],'readwrite',
      tx=>tx.delete('commandJournal','cloud-start:'+row.requestId));
    storage.seed(KV,rowKey(row),row);
    if(change==='cancelled')await service.reconcile();
    else await assert.rejects(service.reconcile(),errorCode('E_PERMIT'));
    assert.deepEqual(storage.value(KV,rowKey(row)),row);
    assert.deepEqual(calls,[['/v1/reconcile',undefined]]);
  }
});

test('reconcile rejects mismatched originals before disclosure',async()=>{
  for(const change of [{runRef:null},{permit:null},{permit:{...baseRow.permit,permitId:'other'}},
    {receipt:{receiptId:'old',digest:'different'}},{jobId:'foreign'}]){
    const calls=[];
    const f=fixture({run:{...baseRun,state:'completed',retirementState:'released'},fetcher:async url=>{
      calls.push(new URL(url).pathname);
      return Response.json({providerId:config.providerId,assignments:[{...baseRow.assignment,runRef,permit:baseRow.permit,...change}]});
    }});
    await f.service.reconcile().catch(error=>assert.ok(['E_PERMIT','E_RECEIPT','E_ASSIGNMENT'].includes(error.code)));
    assert.deepEqual(calls,['/v1/reconcile']);
    assert.equal(f.storage.value(KV,rowKey(baseRow)).receipt,undefined);
  }
});

test('lost acknowledgement locks the original receipt body across retries',async()=>{
  const uploads=[];
  const f=fixture({run:{...baseRun,state:'completed',retirementState:'released'},fetcher:async(url,options)=>{
    if(url.endsWith('/reconcile'))return Response.json({providerId:config.providerId,
      assignments:[{...baseRow.assignment,runRef,permit:baseRow.permit}]});
    uploads.push(JSON.parse(options.body));
    if(uploads.length===1)throw TypeError('lost ACK');
    return Response.json({receiptId:'original',digest:receiptDigest(options)});
  }});
  await assert.rejects(f.service.reconcile(),/lost ACK/);
  f.storage.seed('results',runRef.resultId,{...baseResult,outcome:{ok:true,valueWire:{type:'json',value:8}}});
  await assert.rejects(f.service.reconcile(),errorCode('E_RECEIPT'));
  assert.equal(uploads.length,1);
  f.storage.seed('results',runRef.resultId,baseResult);
  await f.service.reconcile();
  assert.deepEqual(uploads,[uploads[0],uploads[0]]);
  assert.equal(f.storage.value(KV,rowKey(baseRow)).receipt.receiptId,'original');
});

test('C09/C10 lost full ACK followed by output revocation checks only the original receipt',async()=>{
  const run={...baseRun,state:'completed',retirementState:'released'};
  const assignment={...baseRow.assignment,runRef,permit:baseRow.permit};
  const uploads=[];
  const {storage,service}=fixture({run,fetcher:async(url,options)=>{
    if(url.endsWith('/reconcile'))return Response.json({providerId:config.providerId,assignments:[assignment]});
    assert.ok(url.endsWith('/receipt'));
    uploads.push(JSON.parse(options.body));
    assignment.receipt={receiptId:'original',digest:receiptDigest(options)};
    throw TypeError('lost ACK');
  }});
  await assert.rejects(service.reconcile(),/lost ACK/);
  assert.equal(uploads[0].result.visibility,'full');
  await service.cloudRevokeResults({taskId},sender);
  const key=rowKey(baseRow),aborted=storage.value(KV,key);
  assert.equal(aborted.delivery.state,'aborted');
  assert.equal(aborted.delivery.digest,assignment.receipt.digest);
  await service.reconcile();
  assert.deepEqual(storage.value(KV,key),aborted);

  const original=assignment.receipt;
  assignment.receipt={...original,digest:'0'.repeat(64)};
  await assert.rejects(service.reconcile(),errorCode('E_RECEIPT'));
  assignment.receipt=original;
  // Older pending intents recorded the original visibility before digest pinning.
  delete aborted.delivery.digest;
  storage.seed(KV,key,aborted);
  await service.reconcile();
  assert.deepEqual(storage.value(KV,key),aborted);
  assert.equal(storage.value('runs',run.runId).resultDeliveryRevoked,true);
  assert.equal(uploads.length,1);
});
