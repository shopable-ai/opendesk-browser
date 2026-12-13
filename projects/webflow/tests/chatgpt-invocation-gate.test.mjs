import test from 'node:test';
import assert from 'node:assert/strict';
import {canonical} from '../../../src/platform/protocol.js';
import {CHATGPT_TASK_PROFILE,WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {createWebTaskIngress} from '../../../src/page-events/web-task-ingress.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';
import {TOOL_REVOCATION_EPOCHS_STORE} from '../../../src/ui/sidebar-tools/lifecycle.js';
import webflowApp from '../webflow.opendesk-tool.json' with {type:'json'};
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {createChatGPTBackgroundAdapter} from '../../../src/native-agent/chatgpt-background-adapter.js';
import release from '../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json' with {type:'json'};

const source={tabId:14,documentId:'source-document',url:'https://chatgpt.com/c/test-a'};
const {manifest,manifestHash}=release;
const {taskId,version,program}=manifest;
const installation={version,manifestHash,contentHash:program.sourceHash,scriptId:'task:'+taskId+':'+version,
  revision:program.revision,installationId:'fixture-installation',generation:1};
const witness=n=>({accountScope:'account-001',officialUserMessageId:'official-user-'+n,
  officialAssistantMessageId:'official-answer-'+n});
function fixture(t,idbStorage=createTaskAcceptanceStorage()){
  t.after(()=>idbStorage.close());
  const values={};
  const storage={get:async key=>({[key]:structuredClone(values[key])}),
    set:async patch=>Object.assign(values,structuredClone(patch))};
  let observed,ledger,adapter;
  function restart(invocationBudget,installEpoch){
    ledger=createChatGPTBridgeTriggerLedger({storage,idbStorage,invocationBudget});
    adapter=createChatGPTBackgroundAdapter({ledger,captureSource:async()=>source,
      captureApplication:async()=>Object.assign(()=>{},{installEpoch}),
      verifyTaskScope:async()=>({...manifest,installation}),verifyCandidate:async()=>observed,
      verifyDraftOnceReady:async row=>{await adapter.verify(row);return ()=>{};}});
  }
  restart();
  function admit(n,prompt='same',proof=witness(n),patch={},lease={}){
    observed=proof;
    const candidateId='candidate-'+n;
    const candidateText=JSON.stringify({protocol:'webflow.task.intent.v2',taskId,candidateId,
      args:{prompt,send:false},returnMode:'none',...patch});
    return adapter.handle({kind:'auto-task',persistentAuto:true,candidateText,turnKey:'turn-'+n,answerKey:'answer-'+n,
      ...witness(n),jobId:'untrusted',...lease},source);
  }
  const claim=()=>ledger.claimWebTask({documentId:'runner-document',verify:row=>adapter.verify(row)});
  const remove=prefix=>idbStorage.transaction(['commandJournal'],'readwrite',async tx=>{
    const keys=await tx.keys('commandJournal',{prefix});
    assert.ok(keys.length);
    for(const key of keys)await tx.delete('commandJournal',key);
  });
  return {restart,admit,claim,remove,get ledger(){return ledger;},get adapter(){return adapter;},
    setWitness(value){observed=value;}};
}

test('UI05–08 four independent draft approvals retain exact params and one claim each',async t=>{
  const h=fixture(t),jobs=new Set(),requests=new Set();
  const prompts=['  one\n\n  two 🌱  ','乙\n只列差异','same','same'];
  let last;
  for(const [n,prompt] of prompts.entries()){
    const {jobId,requestId,pendingApproval}=await h.admit(n,prompt);
    assert.equal(pendingApproval,true);
    assert.notEqual(jobId,'untrusted');assert.notEqual(jobId,requestId);
    jobs.add(jobId);requests.add(requestId);
    assert.equal(await h.claim(),null);
    const row=await h.ledger.inspectWebTask(requestId);
    assert.ok(row.cardRevision);
    assert.equal(row.jobId,jobId);
    const approve=(reviewJob=jobId)=>h.ledger.approveV2DraftOnce({source,requestId,jobId:reviewJob,scope:row.scope,candidate:row.candidate,
      cardRevision:row.cardRevision,assertCurrent:()=>{}});
    await assert.rejects(approve(crypto.randomUUID()),{code:'E_WEBFLOW_V2_DENIED'});
    const permit=await approve();
    await assert.rejects(approve(),{code:'E_WEBFLOW_V2_DENIED'});
    await h.ledger.dispatchV2DraftOnceHandoff({source,requestId,grantId:permit.grantId,assertCurrent:()=>{},
      dispatch:message=>h.ledger.armV2DraftOnce({...message,source,assertCurrent:()=>{}})});
    const claimed=await h.claim();
    assert.equal(claimed.jobId,jobId);
    assert.deepEqual(claimed.scope.args,{prompt,send:false});
    assert.equal(await h.claim(),null);
    last={jobId,requestId};
  }
  assert.equal(jobs.size,4);assert.equal(requests.size,4);
  h.restart();
  await assert.rejects(h.admit(3),error=>{
    assert.equal(error.code,'E_BRIDGE_REPLAY');assert.deepEqual(error.originalRequest,last);return true;
  });
  assert.equal((await h.ledger.listWebTasks({source})).length,4);
  assert.equal(await h.claim(),null);
});

test('UI11 approved V2 scope and original request survive IDB restart together',async t=>{
  const h=fixture(t);
  const {requestId}=await h.admit(1,'reviewed',witness(1),{args:{prompt:'reviewed',send:true}});
  const {candidate,scope}=await h.ledger.inspectWebTask(requestId);
  await h.ledger.approveV2Pending({source,requestId,candidate,scope,manifest});
  h.restart();
  const row=await h.ledger.inspectWebTask(requestId);
  assert.equal(row.status,'approved');
  assert.equal(row.autoGrantId,(await h.ledger.readAutoSettings()).grants[taskId].grantId);
  assert.equal(await h.claim(),null);
  await h.ledger.armWebTask(requestId,source);
  assert.deepEqual((await h.claim()).scope.args,scope.args);
  assert.equal(await h.claim(),null);
});

test('new create rejects missing mode, implicit send and untrusted page identity before review',async t=>{
  const h=fixture(t);
  for(const patch of [{returnMode:undefined},{args:{prompt:'x'}},{args:{prompt:'x',send:'false'}}])
    await assert.rejects(h.admit(1,'x',witness(1),patch),{code:'E_WEBFLOW_V2_SCHEMA'});
  for(const key of Object.keys(witness(1)))
    await assert.rejects(h.admit(1,'x',{...witness(1),[key]:undefined}),{code:'E_BRIDGE_CONTEXT'});
  assert.deepEqual(await h.ledger.listWebTasks({source}),[]);
  const {requestId}=await h.admit(1);
  const row=await h.ledger.inspectWebTask(requestId);
  for(const key of Object.keys(witness(1))){
    h.setWitness({...witness(1),[key]:'changed-identity'});
    await assert.rejects(h.adapter.verify(row),{code:'E_BRIDGE_CONTEXT'});
  }
});

test('account candidate and physical turn are independent fences even after both indexes disappear',async t=>{
  const h=fixture(t);
  const first=await h.admit(1);
  await h.remove('web-task-candidate:');await h.remove('web-task-turn:');h.restart();
  for(const [n,prompt,proof] of [[1,'changed',witness(1)],[1,'same',witness(2)],[2,'same',witness(1)],
    [2,'same',{...witness(1),officialAssistantMessageId:'regenerated'}]]){
    await assert.rejects(h.admit(n,prompt,proof),error=>error.code==='E_BRIDGE_REPLAY'&&!error.originalRequest);
  }
  const other=await h.admit(1,'same',{...witness(1),accountScope:'account-002'});
  assert.notEqual(other.jobId,first.jobId);
  assert.ok((await h.ledger.inspectWebTask(other.requestId)).cardRevision);
  await h.remove('web-task-request:');h.restart();
  await assert.rejects(h.admit(3),{code:'E_BRIDGE_REPLAY'});
});

test('competing Gate instances cannot overwrite a committed physical turn',async t=>{
  const storage=createTaskAcceptanceStorage();
  const first=fixture(t,storage),second=fixture(t,storage);
  const outcomes=await Promise.allSettled([first.admit(1),second.admit(2,'other',witness(1))]);
  assert.equal(outcomes.filter(result=>result.status==='fulfilled').length,1);
  assert.equal(outcomes.find(result=>result.status==='rejected').reason.code,'E_BRIDGE_REPLAY');
  assert.equal((await first.ledger.listWebTasks({source})).length,1);
});

const journal=storage=>storage.transaction(['commandJournal'],'readonly',tx=>tx.all('commandJournal'));
const checks=entries=>entries.filter(row=>row.tag==='web-task-coverage-check');
const businessRows=entries=>entries.filter(row=>!row.tag.startsWith('web-task-coverage'));
const requests=entries=>entries.filter(row=>row.tag==='web-task-request');

test('R01 exact replay repairs a missing index and preserves the original request and watermark',async t=>{
  const storage=createTaskAcceptanceStorage(),h=fixture(t,storage);
  const {requestId,jobId}=await h.admit(1);
  const byKey=()=>storage.transaction(['commandJournal'],'readonly',tx=>
    tx.scanEntries('commandJournal',{prefix:'web-task-'}));
  const original=await byKey();
  for(const lost of ['turn','candidate','both']){
    if(lost!=='candidate')await h.remove('web-task-turn:');
    if(lost!=='turn')await h.remove('web-task-candidate:');
    h.restart();
    const incomplete=await journal(storage);
    await assert.rejects(h.admit(1,'changed'),error=>error.code==='E_BRIDGE_REPLAY'&&!error.originalRequest);
    assert.deepEqual(await journal(storage),incomplete);
    await assert.rejects(h.admit(1),error=>{
      assert.equal(error.code,'E_BRIDGE_REPLAY');
      assert.deepEqual(error.originalRequest,{requestId,jobId});
      return true;
    });
    assert.deepEqual(await byKey(),original);
  }
  assert.equal(await h.claim(),null);
});

test('R01 conflicting index ownership freezes an exact replay without disclosing or replacing either request',async t=>{
  const storage=createTaskAcceptanceStorage(),h=fixture(t,storage);
  await h.admit(1);await h.admit(2);
  await storage.transaction(['commandJournal'],'readwrite',async tx=>{
    const [first,second]=await tx.keys('commandJournal',{prefix:'web-task-turn:'});
    await tx.put('commandJournal',await tx.get('commandJournal',second),first);
  });
  h.restart();
  const prior=await journal(storage);
  await assert.rejects(h.admit(1),error=>error.code==='E_BRIDGE_REPLAY'&&!error.originalRequest);
  assert.deepEqual(await journal(storage),prior);
  assert.equal(await h.claim(),null);
});

test('R03 budget exhaustion survives restart and reconciliation never admits the frozen turn',async t=>{
  const storage=createTaskAcceptanceStorage();
  const h=fixture(t,storage);
  await h.admit(1);
  const second=await h.admit(2);
  const original=await journal(storage);
  h.restart(1);
  await assert.rejects(h.admit(2),error=>error.code==='E_BRIDGE_REPLAY'&&
    error.originalRequest?.requestId===second.requestId);
  await assert.rejects(h.admit(3),{code:'E_WEBFLOW_COVERAGE_PENDING',
    message:'防重核对未完成，请等待原账核验后再发起新任务'});
  const frozen=await journal(storage);
  assert.deepEqual(businessRows(frozen),businessRows(original));
  const watermark=original.find(row=>row.tag==='web-task-coverage');
  assert.deepEqual(frozen.find(row=>row.tag==='web-task-coverage'),{...watermark,checks:1});
  const [proof]=checks(frozen);
  assert.equal(proof.state,'pending');
  assert.equal(proof.scanned,1);
  h.restart();
  await assert.rejects(h.admit(3),{code:'E_BRIDGE_REPLAY'});
  const recovered=await journal(storage);
  assert.equal(checks(recovered)[0].state,'verified');
  assert.deepEqual(recovered.filter(row=>row.tag!=='web-task-coverage-check'),
    frozen.filter(row=>row.tag!=='web-task-coverage-check'));
  h.restart();
  for(const [candidate,turn] of [[3,3],[4,3],[3,4]]){
    await assert.rejects(h.admit(candidate,'same',witness(turn)),error=>
      error.code==='E_BRIDGE_REPLAY'&&!error.originalRequest);
  }
  assert.equal(await h.claim(),null);
  assert.equal((await h.admit(4)).pendingApproval,true);
  assert.equal(requests(await journal(storage)).length,3);
});

test('A10 losing the durable check cannot reopen the candidate after restart',async t=>{
  const storage=createTaskAcceptanceStorage();
  const h=fixture(t,storage);
  await h.admit(1);
  await h.admit(2);
  h.restart(1);
  await assert.rejects(h.admit(3),{code:'E_WEBFLOW_COVERAGE_PENDING'});
  await h.remove('web-task-coverage-check:');
  h.restart();
  await assert.rejects(h.admit(3),{code:'E_BRIDGE_REPLAY'});
  assert.equal(requests(await journal(storage)).length,2);
  assert.equal(await h.claim(),null);
});

test('R04 an intervening owner invalidates the first batch even without either index',async t=>{
  const storage=createTaskAcceptanceStorage();
  const h=fixture(t,storage);
  await h.admit(1);
  await h.admit(2);
  h.restart(1);
  await assert.rejects(h.admit(3),{code:'E_WEBFLOW_COVERAGE_PENDING'});
  const [before]=checks(await journal(storage));
  // Model a writer from before the migration. Use a real committed request,
  // but omit both derived indexes to force independent original-ledger lookup.
  const other=createTaskAcceptanceStorage();
  const winner=await fixture(t,other).admit(9,'winner',witness(3));
  const [owner]=requests(await journal(other));
  await storage.transaction(['commandJournal'],'readwrite',async tx=>{
    const key='web-task-coverage:webflow';
    const coverage=await tx.get('commandJournal',key);
    await tx.put('commandJournal',owner,'web-task-request:'+winner.requestId);
    await tx.put('commandJournal',{...coverage,count:coverage.count+1,revision:coverage.revision+1},key);
  });
  h.restart();
  await assert.rejects(h.admit(3),error=>error.code==='E_BRIDGE_REPLAY'&&!error.originalRequest);
  const after=await journal(storage);
  const [proof]=checks(after);
  assert.equal(proof.state,'conflict');
  assert.equal(proof.rechecks,1);
  assert.notEqual(proof.revision,before.revision);
  assert.equal(requests(after).length,3);
  assert.deepEqual(requests(after).find(row=>row.requestId===winner.requestId),owner);
  assert.equal(await h.claim(),null);
});

const markers=rows=>rows.filter(row=>row.tag==='web-task-migration');
const indexes=storage=>storage.transaction(['commandJournal'],'readonly',async tx=>[
  ...await tx.scanEntries('commandJournal',{prefix:'web-task-candidate:'}),
  ...await tx.scanEntries('commandJournal',{prefix:'web-task-turn:'})
]);

async function migrationFixture(t,{permit=true,consume=true,resetCount=true,change}={}){
  const storage=createTaskAcceptanceStorage(),h=fixture(t,storage);
  const {requestId,jobId}=await h.admit(1);
  if(permit){
    const {scope,candidate,cardRevision}=await h.ledger.inspectWebTask(requestId);
    const {grantId}=await h.ledger.approveV2DraftOnce({source,requestId,jobId,scope,candidate,cardRevision,assertCurrent(){}});
    await h.ledger.dispatchV2DraftOnceHandoff({source,requestId,grantId,assertCurrent(){},
      dispatch:message=>h.ledger.armV2DraftOnce({...message,source,assertCurrent(){}})});
    if(consume)assert.equal((await h.claim()).requestId,requestId);
  }
  const keys=await indexes(storage),before=await journal(storage);
  assert.equal(keys.length,2);
  const [original]=requests(before);
  if(permit)assert.deepEqual(before.find(row=>row.tag==='one-shot-permit').invocation,original.invocation);
  await storage.transaction(['commandJournal'],'readwrite',async tx=>{
    const row=structuredClone(original);
    delete row.invocation;
    change?.(row);
    await tx.put('commandJournal',row,'web-task-request:'+requestId);
    for(const {key} of keys)await tx.delete('commandJournal',key);
    if(resetCount){
      const key='web-task-coverage:webflow';
      await tx.put('commandJournal',{...await tx.get('commandJournal',key),count:0},key);
    }
    if(!permit){
      const {consumerId,createdAt,candidate:{candidateId},scope:{sourceOrigin}}=row;
      await tx.put('commandJournal',{tag:'web-task-candidate',consumerId,sourceOrigin,candidateId,requestId,
        sourceUrl:source.url,createdAt},'web-task-candidate:'+canonical([consumerId,sourceOrigin,candidateId]));
    }
  });
  h.restart();
  return {h,storage,original,keys};
}

function listeningLease(ledger){
  const values={[SIDEBAR_TOOL_STORE]:[webflowApp],[TOOL_REVOCATION_EPOCHS_STORE]:{webflow:crypto.randomUUID()}};
  const tab={id:source.tabId,url:source.url};
  const api={runtime:{id:'extension'},tabs:{get:async()=>tab},
    webNavigation:{getFrame:async()=>({...source,documentLifecycle:'active'})},
    permissions:{onRemoved:{addListener(){}},contains:async()=>true},
    storage:{local:{get:async key=>Object.fromEntries((Array.isArray(key)?key:[key]).map(k=>[k,structuredClone(values[k])]))}}};
  const ingress=createWebTaskIngress({api,ledger,loadFoundation:async()=>({})});
  return ingress.handle({protocol:WEB_TASK_PROTOCOL,kind:'listening-lease'},
    {id:api.runtime.id,tab,frameId:0,documentId:source.documentId,url:source.url});
}

test('A10 migration fences anonymous history across accounts, candidates, restart and late V1',async t=>{
  const {storage,h}=await migrationFixture(t,{permit:false});
  const prior=await journal(storage),keys=await indexes(storage);
  const lease=await listeningLease(h.ledger);
  assert.deepEqual(markers(await journal(storage)).map(row=>row.state),['fenced']);
  const epoch=await h.ledger.captureMigrationEpoch();
  assert.match(epoch,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.ok(lease.migrationEpoch&&lease.migrationEpoch!==epoch);
  h.restart();
  assert.equal(await h.ledger.captureMigrationEpoch(),epoch);
  const responses=new Set();
  for(const accountScope of ['account-001','account-002']){
    for(const n of [1,2]){
      await assert.rejects(h.admit(n,'same',{...witness(n),accountScope}),error=>{
        assert.equal(error.code,'E_BRIDGE_REPLAY');
        assert.equal(error.originalRequest,undefined);
        responses.add(error.message);
        return true;
      });
    }
  }
  assert.equal(responses.size,1);
  await h.ledger.setAutoEnabled(true);
  const targetUrl='https://chatgpt.com/',candidateId='candidate-late',args={prompt:'late',send:false};
  const text=JSON.stringify({protocol:'webflow.task.intent.v1',candidateId,taskId,targetUrl,args});
  await assert.rejects(h.ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,sourceOrigin:CHATGPT_TASK_PROFILE.origin,
    taskId,targetUrl,args,installation,allowPending:true,candidate:{candidateId,turnKey:'turn-late',answerKey:'answer-late',text}}),
    {code:'E_BRIDGE_REPLAY'});
  assert.deepEqual(requests(await journal(storage)),requests(prior));
  assert.deepEqual(await indexes(storage),keys);
  assert.equal(await h.claim(),null);
});

async function assertMigrationFenced({storage,h}){
  const snapshot=()=>storage.transaction(['commandJournal'],'readonly',async tx=>[
    ...await tx.scanEntries('commandJournal',{prefix:'web-task-request:'}),
    ...await tx.scanEntries('commandJournal',{prefix:'one-shot-permit:'})
  ]);
  const prior=await snapshot(),priorKeys=await indexes(storage);
  let epoch;
  for(const restart of [false,true]){
    if(restart)h.restart();
    const lease=await listeningLease(h.ledger);
    assert.equal(lease.enabled,true);
    assert.deepEqual(markers(await journal(storage)).map(row=>row.state),['fenced']);
    assert.ok(lease.migrationEpoch);
    const current=await h.ledger.captureMigrationEpoch();
    assert.ok(current);
    if(restart)assert.equal(current,epoch);
    epoch=current;
    await assert.rejects(h.admit(1),{code:'E_BRIDGE_REPLAY'});
    assert.equal(await h.claim(),null);
    assert.deepEqual(await snapshot(),prior);
    assert.deepEqual(await indexes(storage),priorKeys);
  }
}

test('R01 the migration witness is scoped to one document, installation and committed watermark',async t=>{
  const {h,storage}=await migrationFixture(t,{permit:false});
  const subscriptionEpoch=crypto.randomUUID();
  h.restart(undefined,subscriptionEpoch);
  const lease=await h.adapter.migrationLease(source,subscriptionEpoch);
  const admit=proof=>h.admit(2,'fresh',witness(2),{},{subscriptionEpoch,...proof});
  const wrong=[{...source,tabId:99},{...source,documentId:'other-document'},
    {...source,url:'https://chatgpt.com/c/other'}];
  for(const origin of wrong)
    await assert.rejects(admit(await h.adapter.migrationLease(origin,subscriptionEpoch)),{code:'E_BRIDGE_REPLAY'});
  await assert.rejects(admit(await h.adapter.migrationLease(source,crypto.randomUUID())),{code:'E_BRIDGE_REPLAY'});
  await assert.rejects(admit({...lease,subscriptionEpoch:crypto.randomUUID()}),{code:'E_WEB_TASK_REVOKED'});
  await storage.transaction(['commandJournal'],'readwrite',async tx=>{
    const [marker]=await tx.scanEntries('commandJournal',{prefix:'web-task-migration:'});
    await tx.put('commandJournal',{...marker.value,epoch:crypto.randomUUID()},marker.key);
  });
  await assert.rejects(admit(lease),{code:'E_BRIDGE_REPLAY'});
  assert.equal(requests(await journal(storage)).length,1);
  assert.equal((await admit(await h.adapter.migrationLease(source,subscriptionEpoch))).pendingApproval,true);
  assert.equal(requests(await journal(storage)).length,2);
  assert.equal(await h.claim(),null);
});

test('A10 migration fences an armed but unconsumed original permit',async t=>{
  const state=await migrationFixture(t,{consume:false});
  assert.equal(state.original.status,'approved');
  assert.equal(state.original.webReady,true);
  await assertMigrationFenced(state);
});

test('A10 migration fences a valid permit stored under a different request key',async t=>{
  const state=await migrationFixture(t);
  await state.storage.transaction(['commandJournal'],'readwrite',async tx=>{
    const [{key,value}]=await tx.scanEntries('commandJournal',{prefix:'one-shot-permit:'});
    const misplaced='one-shot-permit:'+canonical([value.consumerId,value.sourceOrigin,crypto.randomUUID()]);
    await tx.delete('commandJournal',key);
    await tx.put('commandJournal',value,misplaced);
  });
  await assertMigrationFenced(state);
});

for(const slot of ['candidate','turn']){
  test('A10 migration keeps a foreign owner occupying the original '+slot+' index',async t=>{
    const state=await migrationFixture(t);
    const other=createTaskAcceptanceStorage(),owner=fixture(t,other);
    // Independently admitted rows overlap in exactly one physical key.
    if(slot==='candidate')await owner.admit(1,'other',witness(2));
    else await owner.admit(2,'other',witness(1));
    const foreign=await other.transaction(['commandJournal'],'readonly',tx=>tx.scanEntries('commandJournal',{prefix:'web-task-'}));
    const overlap=foreign.filter(item=>state.keys.some(entry=>entry.key===item.key));
    assert.deepEqual(overlap.map(item=>item.value.tag),['web-task-'+slot]);
    await state.storage.transaction(['commandJournal'],'readwrite',async tx=>{
      for(const {key,value} of foreign)await tx.put('commandJournal',value,key);
    });
    assert.equal(requests(await journal(state.storage)).length,2);
    await assertMigrationFenced(state);
  });

  test('R01 migration restores only the missing '+slot+' index for the same owner',async t=>{
    const {storage,h,original,keys}=await migrationFixture(t);
    const retained=keys.find(item=>item.value.tag!=='web-task-'+slot);
    await storage.transaction(['commandJournal'],'readwrite',tx=>tx.put('commandJournal',retained.value,retained.key));
    assert.deepEqual(await indexes(storage),[retained]);
    assert.equal((await listeningLease(h.ledger)).migrationEpoch,undefined);
    assert.deepEqual(markers(await journal(storage)).map(row=>row.state),['verified']);
    assert.deepEqual(await indexes(storage),keys);
    h.restart();
    assert.equal(await h.ledger.captureMigrationEpoch(),undefined);
    await assert.rejects(h.admit(1),{code:'E_BRIDGE_REPLAY'});
    assert.equal(await h.claim(),null);
    assert.deepEqual(requests(await journal(storage)),[original]);
    assert.deepEqual(await indexes(storage),keys);
  });
}

for(const resetCount of [false,true]){
  test('R01 migration recovers only the claimed invocation concurrently, resetCount='+resetCount,async t=>{
    const {storage,h,original,keys}=await migrationFixture(t,{resetCount});
    const other=fixture(t,storage);
    assert.deepEqual(await Promise.all([h.ledger.captureMigrationEpoch(),other.ledger.captureMigrationEpoch()]),
      [undefined,undefined]);
    const after=await journal(storage);
    assert.deepEqual(markers(after).map(row=>row.state),['verified']);
    assert.deepEqual(requests(after),[original]);
    assert.deepEqual(await indexes(storage),keys);
    assert.equal(after.find(row=>row.tag==='web-task-coverage').count,1);
    h.restart();
    assert.equal(await h.ledger.captureMigrationEpoch(),undefined);
    assert.equal((await listeningLease(h.ledger)).migrationEpoch,undefined);
    assert.deepEqual(await journal(storage),after);
    await assert.rejects(h.admit(1),{code:'E_BRIDGE_REPLAY'});
    assert.equal(await h.claim(),null);
    assert.deepEqual(requests(await journal(storage)),[original]);
  });
}

for(const [field,change] of Object.entries({job:row=>{row.jobId=crypto.randomUUID();},
  anchor:row=>{row.originalAAnchorMessageId='other-user';},source:row=>{row.source.documentId='other-document';},
  candidate:row=>{row.candidate.candidateId='other-candidate';}})){
  test('A10 migration rejects a foreign permit owner: '+field,async t=>{
    const {storage,h}=await migrationFixture(t,{change});
    const prior=requests(await journal(storage));
    const epoch=await h.ledger.captureMigrationEpoch();
    assert.ok(epoch);
    h.restart();
    assert.equal(await h.ledger.captureMigrationEpoch(),epoch);
    assert.deepEqual(markers(await journal(storage)).map(row=>row.state),['fenced']);
    await assert.rejects(h.admit(2),{code:'E_BRIDGE_REPLAY'});
    assert.deepEqual(requests(await journal(storage)),prior);
    assert.deepEqual(await indexes(storage),[]);
    assert.equal(await h.claim(),null);
  });
}

test('A10 migration interruption before commit rolls back the whole repair',async t=>{
  const {storage,h,keys}=await migrationFixture(t);
  const before=await journal(storage);
  let interrupted=false;
  const broken=fixture(t,{...storage,transaction:(stores,mode,work)=>storage.transaction(stores,mode,async tx=>{
    const result=await work(tx);
    if(mode==='readwrite'&&markers(await tx.all('commandJournal')).some(row=>row.state==='verified')){
      interrupted=true;
      throw Error('migration interrupted');
    }
    return result;
  })});
  await assert.rejects(broken.ledger.captureMigrationEpoch());
  assert.equal(interrupted,true);
  assert.deepEqual(await journal(storage),before);
  assert.deepEqual(await indexes(storage),[]);
  h.restart();
  assert.equal(await h.ledger.captureMigrationEpoch(),undefined);
  assert.deepEqual(await indexes(storage),keys);
  assert.equal(await h.claim(),null);
});
