import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {createChatGPTBackgroundAdapter} from '../../../src/native-agent/chatgpt-background-adapter.js';
import {assertWebFlowV2Binding} from '../../../src/native-agent/webflow-v2-entry.js';
import {createRunAuthority} from '../../../src/platform/host/authority.js';
import {decodeValue} from '../../../src/platform/page-port/codec.js';
import {CONTRACT_HASH,CONTRACT_VERSION,digestUtf8} from '../../../src/platform/protocol.js';
import {createRunHost} from '../../../src/run-host.js';
import {installPackagedPageSession} from '../../../src/scripting/packaged/page-session.js';
import {BUILTIN_ABI,BUILTIN_RESOURCE_PATHS,BUILTIN_RUNTIME_CATALOG as catalog} from '../../../src/libs/runtime-contract.js';
import {PACKAGED_TASK_RESOURCES} from '../../../src/platform/tasks/builtin-releases.js';
import {createTaskPackage} from '../../../src/platform/tasks/contract.js';
import {createOfflineController} from '../../../tests/environment/offline-controller-support.mjs';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {createWebFlowRuntimeHealth,readScriptBindings} from '../trusted/core-runtime-health.js';

const original=JSON.parse(await readFile(new URL('../../../task-packs/google.search/releases/google.search.interaction.top3.v1.opendesk-task.json',import.meta.url),'utf8'));
const targetUrl='https://www.google.com/';
const pkg=await createTaskPackage({...original.manifest,version:'1.0.1',
  execution:{targetModes:['owned'],fixedEntryUrl:targetUrl},
  pageTriggerPolicy:{protocols:['webflow.task.intent.v2'],returnModes:['none'],requireExplicitParams:true},
  variableParamPolicy:{variableKeys:['query'],fixedValues:{limit:3,showExecutionTab:false}}
},original.sourceUtf8);
const {taskId,version}=pkg.manifest;
const args={query:'WebFlow 绑定',limit:3,showExecutionTab:false};
const draftId='reviewed.'+crypto.randomUUID();
const draftSource=`async function main() {
  const input=page.locator('textarea[name="q"]');
  await input.fill(params.query);
  return {kind:'${draftId}.result',status:'success',query:await input.inputValue(),trace:[]};
}`;
const draftRelease=await createTaskPackage({...original.manifest,taskId:draftId,title:'受控输入读回',
  program:{revision:1,sourceHash:await digestUtf8(draftSource)}},draftSource);
const boundDraft=await createTaskPackage({...pkg.manifest,taskId:draftId,title:draftRelease.manifest.title,
  program:draftRelease.manifest.program},draftSource);

async function localResources(t,runtime){
  const assets=new Map(BUILTIN_RESOURCE_PATHS.map(path=>[path,'/* offline */']));
  for(const path of [catalog.bootstrap,catalog.libraries.myUtils.output])
    assets.set(path,await readFile(new URL('../../../src/'+path,import.meta.url),'utf8'));
  const resources=await Promise.all(BUILTIN_RESOURCE_PATHS.map(async path=>{
    const pin=Object.values(catalog.libraries).find(row=>row.output===path&&row.sha256);
    return {path,bytes:pin?.bytes??Buffer.byteLength(assets.get(path)),sha256:pin?.sha256??await digestUtf8(assets.get(path))};
  }));
  assets.set(catalog.resourceManifest,JSON.stringify({format:'opendesk.builtin-resources.v2',abi:BUILTIN_ABI,
    catalogSha256:await digestUtf8(JSON.stringify(catalog)),resources}));
  for(const resource of PACKAGED_TASK_RESOURCES)
    assets.set(resource.path,await readFile(new URL('../../../'+resource.sourcePath,import.meta.url),'utf8'));
  const previous=Object.getOwnPropertyDescriptor(globalThis,'chrome');
  Object.defineProperty(globalThis,'chrome',{configurable:true,value:{runtime}});
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'chrome',previous);
    else delete globalThis.chrome;
  });
  t.mock.method(globalThis,'fetch',async url=>{
    assert.ok(url.startsWith(runtime.getURL('')));
    const text=assets.get(url.slice(runtime.getURL('').length));
    return {ok:text!==undefined,url,text:async()=>text};
  });
}

function event(){
  const listeners=new Set();
  return {addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn),
    emit:(...values)=>{for(const fn of listeners)fn(...values);}};
}

// Chrome and the two Google documents are local doubles. The packaged page
// session, Worker, RunHost, Authority, installer and durable journal are real.
function offlineTarget(t){
  const id='extension',getURL=path=>'chrome-extension://extension/'+path;
  const sender={id,url:getURL('sidepanel.html'),documentId:'review-panel',frameId:0,
    documentLifecycle:'active',tab:{id:1,incognito:false}};
  const submissions=[],writes=[];
  let tab,frame,messages,serial=0;
  const webNavigation={onBeforeNavigate:event(),onCommitted:event(),onCompleted:event(),onDOMContentLoaded:event(),onErrorOccurred:event(),
    getAllFrames({tabId},reply){
      const frames=tab?.id===tabId?[frame]:[];
      if(reply)reply(frames);
      return Promise.resolve(frames);
    }};
  function navigate(url,html){
    tab={id:2,windowId:1,incognito:false,active:false,url};
    frame={frameId:0,documentId:'document-'+(++serial),documentLifecycle:'active',url};
    if(!html)return tab;
    const {window}=new JSDOM(html,{url});
    const {document}=window;
    for(const node of document.querySelectorAll('*'))
      node.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,width:100,height:20,right:100,bottom:20});
    messages=event();
    const session=installPackagedPageSession({api:{runtime:{id,onMessage:messages}},document,window,packageURLs:[]});
    t.after(()=>{session.dispose();window.close();});
    document.querySelector('textarea')?.addEventListener('input',event=>writes.push(event.target.value));
    document.querySelector('form')?.addEventListener('submit',e=>{
      e.preventDefault();
      const query=document.querySelector('textarea').value;
      submissions.push(query);
      setImmediate(()=>{
        navigate(targetUrl+'search?q='+encodeURIComponent(query),'<div id="rso"><a href="https://example.org/"><h3>Result</h3></a></div>');
        const details={tabId:tab.id,...frame};
        webNavigation.onCommitted.emit(details);
        webNavigation.onDOMContentLoaded.emit(details);
      });
    });
    return tab;
  }
  const api={runtime:{id,getURL,getContexts:async()=>[{documentId:sender.documentId,documentUrl:sender.url,tabId:1,frameId:0}]},
    permissions:{contains:async()=>true},webNavigation,tabs:{onRemoved:event(),onAttached:event(),onDetached:event(),
      get:async()=>{if(!tab)throw Error('No tab with id 2');return tab;},create:async({url})=>navigate(url),remove:async()=>{tab=null;},
      update:async(_, {url})=>{
        assert.equal(url,targetUrl);
        return navigate(url,'<form action="/search"><textarea name="q"></textarea><input type="submit" name="btnK"></form>');
      },
      sendMessage(tabId,message,options,reply){
        assert.equal(tabId,tab.id);
        assert.equal(options.documentId,frame.documentId);
        messages.emit(message,{id,url:getURL('sw.js')},reply);
      }}};
  return {api,sender,submissions,writes};
}

test('dynamic bindings require affirmative V2 and owned declarations compatible with approval',()=>{
  const check=manifest=>assertWebFlowV2Binding(readScriptBindings(manifest),taskId,version,manifest);
  for(const patch of [
    {execution:undefined},
    {execution:{targetModes:['borrowed']}},
    {pageTriggerPolicy:{protocols:['webflow.task.intent.v1']}},
    {pageTriggerPolicy:{...pkg.manifest.pageTriggerPolicy,allowAutoGrant:false}},
    {pageTriggerPolicy:{...pkg.manifest.pageTriggerPolicy,requireOneShotPermit:true}}
  ])assert.throws(()=>check({...pkg.manifest,...patch}),{code:'E_WEBFLOW_TARGET_UNBOUND'});
  check(pkg.manifest);
});

test('fourth reviewed script uses the verified installation and settles once after binding checks',
  t=>runBoundScript(t,original,pkg,[args.query]));
test('E04 a new non-catalog ID fills and reads once without a form submission',
  t=>runBoundScript(t,draftRelease,boundDraft,[]));

async function runBoundScript(t,original,pkg,expectedSubmissions){
  const {api,sender,submissions,writes}=offlineTarget(t);
  const {taskId,version}=pkg.manifest;
  const intent={protocol:'webflow.task.intent.v2',candidateId:'wf-'+crypto.randomUUID(),taskId,args,returnMode:'none'};
  await localResources(t,api.runtime);
  const storage=createTaskAcceptanceStorage();
  const authority=createRunAuthority({api,storage,session:crypto.randomUUID(),
    taskReleases:{defaults:[],optional:[]}});
  const call=(name,request)=>authority[name](request,sender);
  const registration=await call('registerHost',{hostInstanceId:'binding-review',claimedContractVersion:CONTRACT_VERSION,claimedContractHash:CONTRACT_HASH});
  const controls=['startControllerRun','snapshotControllerRun','controllerOperation','finishControllerRun','retireControllerTarget','stopControllerRun'];
  const client={ready:Promise.resolve(registration),request:call,controller:Object.fromEntries(controls.map(name=>[name,input=>call(name,input)]))};
  const networkAttempts=[];
  const host=createRunHost({api,client,document:null,templateModuleFactory:null,
    controllerFactory:({context})=>createOfflineController({context,networkAttempts})});
  t.after(()=>host.dispose());
  await call('importTaskPackage',{package:original});
  const trial=await host.start({source:{kind:'draft',sourceUtf8:pkg.sourceUtf8},params:args,
    target:{mode:'owned',url:targetUrl},deadlineAt:Date.now()+20000});
  const proof=await host.completion;
  assert.equal(proof.state,'completed',JSON.stringify(proof.result?.outcome?.error));
  async function install(release,previous){
    const {taskId,version}=release.manifest;
    const verified=await call('verifyTaskCandidate',{taskId,version,runId:trial.runId});
    assert.equal(verified.verification.resultId,proof.result.resultId);
    const pin={taskId,version,manifestHash:release.manifestHash};
    await call('makeTaskAvailable',pin);
    await call('installTask',{...pin,expectedInstalledVersion:previous?.version??null,
      expectedGeneration:previous?.generation??null,expectedInstallationId:previous?.installationId??null});
    return call('resolveInstalledTask',{taskId});
  }
  const undeclared=await install(original);
  let bindings;
  const source={tabId:4,documentId:'binding-document',url:'https://chatgpt.com/c/binding-test'};
  function area(){
    const data={};
    return {get:async key=>({[key]:structuredClone(data[key])}),set:async value=>Object.assign(data,structuredClone(value))};
  }
  api.storage={local:area(),session:area()};
  const health=createWebFlowRuntimeHealth({api,foundation:{storage},requireSettingsSender:async()=>{}});
  await health.ready;
  const readBinding=async()=>{
    const snapshot=await health.handle({protocol:WEB_TASK_PROTOCOL,kind:'diagnostics.snapshot',scope:'webflow'},sender);
    return snapshot.scriptBindings.find(item=>item.scriptId===taskId);
  };
  const ledger=createChatGPTBridgeTriggerLedger({idbStorage:storage,storage:api.storage.local,revocationStorage:api.storage.session});
  const adapter=createChatGPTBackgroundAdapter({api,ledger,loadFoundation:async()=>({storage}),
    readScriptBindings:manifest=>bindings??readScriptBindings(manifest),
    captureSource:async()=>source,captureApplication:async()=>()=>{},verifyCandidate:async()=>({})});
  const admit=value=>adapter.handle({kind:'auto-task',persistentAuto:true,candidateText:JSON.stringify(value),
    turnKey:'binding-turn',answerKey:'binding-answer'},source);
  await assert.rejects(admit(intent),{code:'E_WEBFLOW_TARGET_UNBOUND'});
  assert.equal(await readBinding(),undefined);
  await call('importTaskPackage',{package:pkg});
  await assert.rejects(admit(intent),{code:'E_WEBFLOW_TARGET_UNBOUND'});
  const installed=await install(pkg,undeclared);
  assert.deepEqual(await readBinding(),{scriptId:taskId,state:'ready',version});
  // A second ID unknown at compile time must follow the same review path.
  const otherId='reviewed.'+crypto.randomUUID();
  const other=await createTaskPackage({...pkg.manifest,taskId:otherId},pkg.sourceUtf8);
  await call('importTaskPackage',{package:other});
  const otherIntent=JSON.stringify({...intent,taskId:otherId});
  assert.equal((await adapter.simulate(otherIntent)).stages.at(-1).code,'E_TASK_NOT_INSTALLED');
  await install(other);
  assert.deepEqual((await adapter.simulate(otherIntent)).match,{taskId:otherId,version});
  const preview=await adapter.simulate(JSON.stringify(intent));
  assert.deepEqual(preview.match,{taskId,version},JSON.stringify(preview));
  const {requestId,pendingApproval}=await admit(intent);
  assert.equal(pendingApproval,true);
  const row=await ledger.inspectWebTask(requestId);
  assert.equal(row.scope.installation.manifestHash,pkg.manifestHash);
  assert.deepEqual(row.scope.args,args);
  assert.equal(row.scope.targetUrl,targetUrl);
  const binding=readScriptBindings(installed.manifest).find(item=>item.scriptId===taskId);
  assert.deepEqual(binding.versions,[version]);
  for(const [declarations,code] of [
    [[], 'E_WEBFLOW_TARGET_UNBOUND'],
    [[{...binding,enabled:false}], 'E_TASK_DISABLED'],
    [[binding,{...binding}], 'E_WEBFLOW_TARGET_AMBIGUOUS'],
    [[{...binding,versions:['9.9.9']}], 'E_WEBFLOW_TARGET_BINDING']
  ]){
    bindings=declarations;
    await assert.rejects(admit(intent),{code});
    await assert.rejects(adapter.verify(row),{code,webTaskInvalid:true});
  }
  bindings=undefined;
  await assert.rejects(admit({...intent,returnMode:undefined}),{code:'E_WEBFLOW_RETURN_MODE_SCOPE'});
  await assert.rejects(admit({...intent,args:{...args,showExecutionTab:true}}),{code:'E_WEBFLOW_V2_SCHEMA'});
  await assert.rejects(admit({...intent,args:{...args,limit:4}}),{code:'E_WEBFLOW_V2_SCHEMA'});
  await assert.rejects(admit({...intent,returnMode:'send'}),{code:'E_WEBFLOW_RETURN_MODE_SCOPE'});
  assert.deepEqual(submissions,expectedSubmissions);
  const priorWrites=writes.length;
  const runs=()=>storage.transaction(['runs'],'readonly',async tx=>(await tx.all('runs')).filter(row=>row.tag==='controller-run'));
  const priorRuns=(await runs()).length;
  const {installation}=await adapter.verify(row);
  assert.deepEqual(installation,row.scope.installation);
  const {scriptId,revision,contentHash,generation,installationId}=installation;
  await ledger.approveV2Pending({source,requestId,candidate:row.candidate,scope:row.scope,manifest:pkg.manifest});
  await ledger.armWebTask(requestId,source);
  const verify=async current=>{await adapter.verify(current);};
  const claimed=await ledger.claimWebTask({documentId:sender.documentId,verify});
  assert.equal(claimed.requestId,requestId);
  client.controller.startControllerRun=input=>ledger.withControllerAdmission(input,()=>call('startControllerRun',input),verify);
  const claim=await host.start({requestId,source:{kind:'saved',scriptId,revision,contentHash},params:claimed.scope.args,
    target:{mode:'owned',url:claimed.scope.targetUrl},expectedTaskGeneration:generation,
    expectedTaskInstallationId:installationId,deadlineAt:Date.now()+20000});
  const completed=await host.completion;
  assert.equal(completed.state,'completed',JSON.stringify(completed.result?.outcome?.error));
  assert.equal((await ledger.inspectWebTask(requestId)).claimAttempted,true);
  const run=await storage.transaction(['runs'],'readonly',tx=>tx.get('runs',claim.runId));
  assert.equal(run.retirementState,'released');
  assert.equal(run.installedTaskAuthorization.authorization.installationId,installationId);
  assert.equal(run.installedTaskAuthorization.authorization.generation,generation);
  const result=await storage.transaction(['results'],'readonly',tx=>tx.get('results',completed.result.resultId));
  assert.equal(result.runId,claim.runId);
  assert.equal(result.revision.scriptId,scriptId);
  assert.equal(result.revision.sourceHash,pkg.manifest.program.sourceHash);
  const receipt=decodeValue(result.outcome.valueWire);
  assert.equal(receipt.kind,taskId+'.result');
  assert.equal(receipt.status,'success');
  assert.equal(receipt.query,args.query);
  assert.equal(receipt.trace.filter(step=>step.action==='submit').length,expectedSubmissions.length);
  const starts=(await runs()).length-priorRuns;
  assert.equal(starts,1);
  assert.deepEqual(writes.slice(priorWrites),[args.query]);
  assert.deepEqual(submissions,[...expectedSubmissions,...expectedSubmissions]);
  t.diagnostic(JSON.stringify({taskId,version,requestId,runId:claim.runId,resultId:result.resultId,
    starts,writes:writes.length-priorWrites,submissions:submissions.length-expectedSubmissions.length,
    installationId,generation,manifestHash:pkg.manifestHash,status:receipt.status,retirement:run.retirementState}));
  await call('setInstalledTaskEnabled',{taskId,version,enabled:false,expectedGeneration:generation,expectedInstallationId:installationId});
  assert.deepEqual(await readBinding(),{scriptId:taskId,state:'disabled',version,code:'E_TASK_DISABLED'});
  await assert.rejects(adapter.verify(row),{code:'E_TASK_DISABLED'});
  await assert.rejects(admit(intent),{code:'E_TASK_DISABLED'});
  assert.deepEqual(networkAttempts,[]);
}
