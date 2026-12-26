import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createChatGPTFixedBridgeHost} from '../../../src/native-agent/chatgpt-fixed-bridge-host.js';
import {encodeValue} from '../../../src/platform/page-port/codec.js';

const {manifest,manifestHash}=JSON.parse(readFileSync(new URL(
  '../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.4.opendesk-task.json',import.meta.url)));
const {taskId,version,program:{sourceHash}}=manifest,origin='https://chatgpt.com';
const installation={version,manifestHash,scriptId:'task:'+taskId+':'+version,revision:1,
  contentHash:sourceHash,installationId:'installed-draft',generation:3};
const input={prompt:'  保留原文  ',installation},click=()=>({isTrusted:true});

function fixture(){
  const row={taskId,...installation,enabled:true},calls=[],stops=[];
  const state={trusted:true,permission:true,row,calls,stops,snapshot:{windowId:3}};
  const runId='run-draft',resultId='draft-result',revision={scriptId:row.scriptId,revision:1,sourceHash};
  const value={kind:taskId+'.result',version:2,status:'draft-prepared',send:false,messageConfirmed:false,
    conversationId:null,conversationUrl:null,sourceUrl:origin+'/',promptChars:input.prompt.length,
    readbackConfirmed:true,observedAt:new Date().toISOString()};
  const run={runId,resultId,state:'completed',retirementState:'released',sourceKind:'saved',revision,
    scriptId:row.scriptId,contentHash:sourceHash,targetDisposition:'retain-on-success',
    target:{mode:'owned',windowId:3,tabId:42,frameId:0,documentId:'doc-b',allowedOrigin:origin},
    retainedTarget:{tabId:42,documentId:'doc-b',origin,url:origin+'/'}};
  const client={async request(method,args){
    if(method==='listTaskCatalog')return {installed:[row],catalog:[{taskId,version,manifestHash,manifest,stage:'available'}]};
    assert.equal(method,'resolveInstalledTask');assert.deepEqual(args,{taskId});return {...row,manifest};
  },controller:{async snapshotControllerRun(args){
    assert.deepEqual(args,{runId});return {run,results:[{runId,resultId,revision,sourceKind:'saved',state:'completed',
      tag:'controller-result',outcome:{ok:true,valueWire:encodeValue(value)}}]};
  }}};
  const api={permissions:{onRemoved:{addListener(fn){state.revoke=fn;}},async contains(scope){
    assert.deepEqual(scope,{origins:[origin+'/*']});return state.permission;
  }}};
  const host={async start(cmd){calls.push(cmd);run.requestId=cmd.requestId;host.currentRun=runId;
    state.onStart?.();return {runId,duplicate:state.duplicate};},stop:cmd=>stops.push(cmd),
    completion:{runId,result:{resultId},state:'completed',retirement:{state:'released'}}};
  const bridge=createChatGPTFixedBridgeHost({api,client,host,currentPageTarget:state,isVerifiedSidePanel:()=>state.trusted});
  return Object.assign(state,{bridge,host,run,value});
}

test('direct draft from any page uses one owned background home, original prompt and retained B only',async()=>{
  const {bridge,calls}=fixture(),event=click();
  const pending=bridge.createDraft(input,event);
  await assert.rejects(bridge.createDraft(input,click()),{code:'E_BRIDGE_BUSY'});
  const result=await pending;
  assert.deepEqual(result,{requestId:calls[0].requestId,runId:'run-draft',resultId:'draft-result',tabId:42});
  assert.ok(result.requestId);assert.deepEqual(calls[0].params,{prompt:input.prompt,send:false});
  assert.deepEqual(calls[0].target,{mode:'owned',windowId:3,url:origin+'/'});
  assert.deepEqual(calls[0].source,{kind:'saved',scriptId:installation.scriptId,revision:1,contentHash:sourceHash});
  assert.equal(calls[0].expectedTaskGeneration,3);assert.equal(calls[0].expectedTaskInstallationId,installation.installationId);
  await assert.rejects(bridge.createDraft(input,event),{code:'E_WEBFLOW_GESTURE'});
  assert.equal(calls.length,1);
});

test('direct draft rejects page calls, missing trust, widened input, stale installation and revoked access',async()=>{
  const f=fixture(),{bridge}=f;
  await assert.rejects(bridge.handle({kind:'createDraft',...input}),{code:'E_BRIDGE_SCHEMA'});
  for(const event of [undefined,{isTrusted:false},{isTrusted:true,detail:2}])
    await assert.rejects(bridge.createDraft(input,event),{code:'E_WEBFLOW_GESTURE'});
  f.trusted=false;await assert.rejects(bridge.createDraft(input,click()),{code:'E_WEBFLOW_GESTURE'});f.trusted=true;
  for(const extra of [{send:true},{returnMode:'draft'},{targetUrl:origin+'/'},{prompt:' '},{prompt:'a'.repeat(3001)},
    ...[{generation:2},{manifestHash:'a'.repeat(64)},{contentHash:'b'.repeat(64)},
      {version:'0.2.3',scriptId:'task:'+taskId+':0.2.3'}].map(change=>({installation:{...installation,...change}}))])
    await assert.rejects(bridge.createDraft({...input,...extra},click()));
  f.row.enabled=false;await assert.rejects(bridge.createDraft(input,click()),{code:'E_BRIDGE_INSTALL'});
  f.row.enabled=true;f.permission=false;await assert.rejects(bridge.createDraft(input,click()),{code:'E_BRIDGE_PERMISSION'});
  f.permission=true;const pending=bridge.createDraft(input,click());f.revoke();
  await assert.rejects(pending,{code:'E_BRIDGE_REVOKED'});assert.equal(f.calls.length,0);
});

test('direct draft cannot select another window or use a missing panel binding',async()=>{
  const f=fixture();f.snapshot.windowId=-1;
  await assert.rejects(f.bridge.createDraft(input,click()),{code:'E_BRIDGE_WINDOW'});
  assert.equal(f.calls.length,0);
  f.snapshot.windowId=3;f.run.target.windowId=4;
  await assert.rejects(f.bridge.createDraft(input,click()),{code:'E_BRIDGE_WINDOW'});
});

test('revocation during claim stops only the identified draft',async()=>{
  const f=fixture();f.onStart=f.revoke;
  await assert.rejects(f.bridge.createDraft(input,click()),{code:'E_BRIDGE_REVOKED'});
  assert.deepEqual(f.stops.map(x=>x.runId),['run-draft']);
});

test('revocation while running stops B once and discards a late completion',async()=>{
  const f=fixture(),terminal=f.host.completion;
  let finish;
  f.host.completion=new Promise(resolve=>{finish=resolve;});
  const pending=f.bridge.createDraft(input,click());
  await new Promise(resolve=>setImmediate(resolve));
  f.revoke();f.revoke();finish(terminal);
  await assert.rejects(pending,{code:'E_BRIDGE_REVOKED'});
  assert.deepEqual(f.stops.map(x=>x.runId),['run-draft']);
});

test('unknown, duplicate, false readback, mismatched retained B or result never trigger a replacement',async()=>{
  for(const change of [f=>f.duplicate=true,f=>f.host.completion.state='unknown',f=>f.value.readbackConfirmed=false,
    f=>f.run.retainedTarget.tabId=9,f=>f.host.completion.result.resultId='other']){
    const f=fixture();change(f);await assert.rejects(f.bridge.createDraft(input,click()));
    f.host.currentRun=null;
    await assert.rejects(f.bridge.createDraft(input,click()),{code:'E_BRIDGE_RUN_UNKNOWN'});
    assert.equal(f.calls.length,1);
  }
});
