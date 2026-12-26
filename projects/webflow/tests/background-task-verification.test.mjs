import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createChatGPTBackgroundAdapter,verifyChatGPTBackgroundTask} from '../../../src/native-agent/chatgpt-background-adapter.js';
import {validateWebFlowTaskIntent} from '../../../src/native-agent/chatgpt-task-request.js';
import {digestUtf8} from '../../../src/platform/protocol.js';
import {decodeValue} from '../../../src/platform/page-port/codec.js';
import {createRunHost} from '../../../src/run-host.js';
import {storageError} from '../../../src/platform/storage/idb.js';
import {installedKey,taskKey,taskScriptId} from '../../../src/platform/tasks/contract.js';
import {PACKAGED_TASK_RESOURCES,taskRemovalKey} from '../../../src/platform/tasks/builtin-releases.js';
import {loadBuiltinWorkerSource} from '../../../src/libs/loader.js';
import {builtinIdentity} from '../../../src/libs/identity.js';
import {BUILTIN_ABI,BUILTIN_RUNTIME_CATALOG as catalog,BUILTIN_RESOURCE_PATHS as paths} from '../../../src/libs/runtime-contract.js';
import {createWebFlowRuntimeHealth,readScriptBindings} from '../trusted/core-runtime-health.js';
import {assertWebFlowV2Binding} from '../../../src/native-agent/webflow-v2-entry.js';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {MARKET_PROVENANCE_STORE} from '../../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';

// Component fixture: exercise the real loader and installed Task verifier,
// with local resources and the storage boundary's real error projection.
// This neither executes a Task nor proves Chrome/IndexedDB behavior.
async function fixture(t){
  const assets=new Map(paths.map(path=>[path,'/* component fixture */']));
  for(const path of [catalog.bootstrap,catalog.libraries.myUtils.output])
    assets.set(path,await readFile(new URL('../../../src/'+path,import.meta.url),'utf8'));
  for(const resource of PACKAGED_TASK_RESOURCES)
    assets.set(resource.path,await readFile(new URL('../../../'+resource.sourcePath,import.meta.url),'utf8'));
  const resources=await Promise.all(paths.map(async path=>{
    const pin=Object.values(catalog.libraries).find(row=>row.output===path&&row.sha256);
    return {path,bytes:pin?.bytes??Buffer.byteLength(assets.get(path)),sha256:pin?.sha256??await digestUtf8(assets.get(path))};
  }));
  assets.set(catalog.resourceManifest,JSON.stringify({format:'opendesk.builtin-resources.v2',abi:BUILTIN_ABI,
    catalogSha256:await digestUtf8(JSON.stringify(catalog)),resources}));
  const runtime={id:'fixture',getURL:path=>'chrome-extension://fixture/'+path};
  // The packaged Task loader resolves through chrome.runtime separately from
  // the builtin-library loader; expose the same fixture extension identity.
  const previousChrome=Object.getOwnPropertyDescriptor(globalThis,'chrome');
  Object.defineProperty(globalThis,'chrome',{configurable:true,value:{...(globalThis.chrome??{}),runtime}});
  t.after(()=>{
    if(previousChrome)Object.defineProperty(globalThis,'chrome',previousChrome);
    else delete globalThis.chrome;
  });
  t.mock.method(globalThis,'fetch',async url=>{
    assert.ok(url.startsWith(runtime.getURL('')));
    const value=assets.get(url.slice(runtime.getURL('').length));
    return {ok:value!==undefined,url,text:async()=>value};
  });
  const environment=builtinIdentity(await loadBuiltinWorkerSource({runtime}));
  const pkg=JSON.parse(await readFile(new URL('../../../task-packs/baidu.search/releases/baidu.search.top3.v1.opendesk-task.json',import.meta.url),'utf8'));
  const {taskId,version}=pkg.manifest,namespace='tool:'+runtime.id;
  const installed={tag:'task-installed-v1',namespace,taskId,version,enabled:true,
    scriptId:taskScriptId(taskId,version),manifestHash:pkg.manifestHash,builtinIdentity:environment,
    authorization:{tag:'task-install-authorization-v1',installationId:'11111111-1111-4111-8111-111111111111',generation:2,
      scope:{capabilities:pkg.manifest.permissions,siteOrigins:pkg.manifest.siteOrigins,networkOrigins:[]}}};
  const candidate={tag:'task-candidate-v1',namespace,taskId,version,stage:'available',package:pkg,builtinIdentity:environment,
    verification:{builtinAbi:BUILTIN_ABI,builtinIdentity:environment,sourceHash:pkg.manifest.program.sourceHash,manifestHash:pkg.manifestHash}};
  const rows=new Map([[installedKey(namespace,taskId),installed],[taskKey(namespace,taskId,version),candidate]]);
  const storesByName=new Map([['frameworkKV',rows],...['scriptHeads','scriptRevisions','runs','commandJournal'].map(name=>[name,new Map()])]);
  const broker={storage:{transaction:async(stores,mode,work)=>{
    const store=name=>{assert.ok(stores.includes(name));return storesByName.get(name);};
    try{return await work({get:async(name,key)=>structuredClone(store(name).get(key)),
      all:async name=>[...store(name).values()].map(v=>structuredClone(v)),
      put:async(name,value,key)=>{assert.equal(mode,'readwrite');store(name).set(key,structuredClone(value));},
      delete:async(name,key)=>{assert.equal(mode,'readwrite');store(name).delete(key);}});}
    catch(error){throw storageError(error);}
  }}};
  const scope=validateWebFlowTaskIntent(JSON.stringify({protocol:'webflow.task.intent.v1',
    candidateId:'wf-11111111-1111-4111-8111-111111111111',taskId,targetUrl:'https://www.baidu.com/',
    args:{query:'OpenDesk Browser',limit:3}}));
  const verify=value=>verifyChatGPTBackgroundTask({api:{runtime},broker,scope:value??scope});
  return {verify,scope,installed,rows,namespace,storesByName,manifest:pkg.manifest,broker,runtime,environment};
}

test('a complete new candidate verifies its installed Task regardless of parameter key order',async t=>{
  const f=await fixture(t);
  assert.deepEqual(Object.keys(f.scope.args),['limit','query']);
  assert.deepEqual(Object.keys(f.manifest.paramsSchema.properties),['query','limit','showExecutionTab']);
  const checked=await f.verify();
  assert.deepEqual(checked.paramsSchema,f.manifest.paramsSchema);
  assert.equal(checked.installation.installationId,f.installed.authorization.installationId);
  assert.equal(checked.installation.generation,2);
  assert.deepEqual(f.scope.args,{limit:3,query:'OpenDesk Browser'});
});

test('an omitted defaulted parameter is rejected as incomplete without a misleading storage error',async t=>{
  const f=await fixture(t);
  await assert.rejects(f.verify({...f.scope,args:{query:'OpenDesk Browser'}}),{code:'E_BRIDGE_CONTEXT'});
});

test('optional execution visibility defaults preserve original candidate arguments and reject non-booleans',async t=>{
  const f=await fixture(t);
  for(const args of [f.scope.args,{...f.scope.args,showExecutionTab:true},{...f.scope.args,showExecutionTab:false}]) {
    const original=structuredClone(args);
    const task=await f.verify({...f.scope,args});
    assert.equal(task.paramsSchema.properties.showExecutionTab.default,true);
    assert.deepEqual(args,original,'verification cannot rewrite witnessed candidate bytes');
  }
  for(const showExecutionTab of ['false',0,1,null])
    await assert.rejects(f.verify({...f.scope,args:{...f.scope.args,showExecutionTab}}),{code:'E_PARAMS'});
});

test('a changed installation pin is still rejected with its original review error',async t=>{
  const f=await fixture(t),checked=await f.verify();
  await assert.rejects(f.verify({...f.scope,installation:{...checked.installation,generation:3}}),{code:'E_BRIDGE_REVISION'});
});

test('site, closed parameters, fixed limit, installation absence and revocation still fail closed',async t=>{
  const f=await fixture(t);
  await assert.rejects(f.verify({...f.scope,targetUrl:'https://example.com/'}),{code:'E_PERMISSION'});
  await assert.rejects(f.verify({...f.scope,args:{...f.scope.args,admin:true}}),{code:'E_SCHEMA'});
  await assert.rejects(f.verify({...f.scope,args:{...f.scope.args,limit:4}}),{code:'E_PARAMS'});
  f.installed.enabled=false;
  await assert.rejects(f.verify(),{code:'E_TASK_DISABLED'});
  f.rows.delete(installedKey(f.namespace,f.scope.taskId));
  await assert.rejects(f.verify(),{code:'E_TASK_NOT_INSTALLED'});
  f.rows.set(taskRemovalKey(f.namespace,f.scope.taskId),{tag:'task-removed-v1'});
  await assert.rejects(f.verify(),{code:'E_TASK_REMOVED'});
});

test('a fresh ordinary candidate initializes both real packaged Tasks before admission without a developer Run',async t=>{
  const f=await fixture(t);f.rows.clear();
  const checked=await f.verify();
  assert.equal(checked.taskId,'baidu.search.top3');
  assert.ok(checked.installation.installationId);
  const installed=[...f.rows.values()].filter(row=>row.tag==='task-installed-v1');
  assert.deepEqual(installed.map(row=>row.taskId).sort(),['baidu.search.top3','google.search.top3']);
  for(const row of installed){
    const candidate=f.rows.get(taskKey(f.namespace,row.taskId,row.version));
    assert.equal(candidate.verification.kind,'builtin-release');
    assert.equal(candidate.verification.runId,undefined);
    assert.equal(candidate.verification.resultId,undefined);
  }
  assert.equal(f.storesByName.get('runs').size,0);
  const identities=installed.map(row=>row.authorization);
  await f.verify();
  assert.deepEqual([...f.rows.values()].filter(row=>row.tag==='task-installed-v1').map(row=>row.authorization),identities);
});

test('a draft command cannot turn a catalog-only 0.2.4 release into an installed script',async t=>{
  const f=await fixture(t), taskId='chatgpt.conversation.create';
  f.rows.clear();
  const scope={taskId,targetUrl:'https://chatgpt.com/',args:{prompt:'仅拟稿',send:false},returnMode:'none'};
  await assert.rejects(f.verify(scope),{code:'E_TASK_NOT_INSTALLED'});
  assert.equal(f.rows.get(taskKey(f.namespace,taskId,'0.2.4'))?.stage,'available');
  assert.equal(f.rows.has(installedKey(f.namespace,taskId)),false);
  assert.equal(f.storesByName.get('runs').size,0);
});

test('simulation uses the real install verifier and never initializes its catalogue',async t=>{
  const f=await fixture(t);
  const adapter=createChatGPTBackgroundAdapter({api:{runtime:f.runtime},loadFoundation:async()=>f.broker});
  const simulate=(taskId,args={...f.scope.args,showExecutionTab:false},extra={})=>adapter.simulate(JSON.stringify({
    protocol:'webflow.task.intent.v2',candidateId:'preview-fixture',taskId,args,...extra}));
  const snapshot=()=>[...f.storesByName].map(([name,rows])=>[name,[...rows].map(entry=>structuredClone(entry))]);
  const before=snapshot();
  assert.deepEqual((await simulate(f.scope.taskId)).match,{taskId:f.scope.taskId,version:f.installed.version});
  assert.equal((await simulate('google.search.top3')).stages.at(-1).code,'E_TASK_NOT_INSTALLED');
  assert.equal((await simulate('chatgpt.conversation.create',{prompt:'fixture',send:false},{returnMode:'none'})).stages.at(-1).code,
    'E_TASK_NOT_INSTALLED');
  assert.equal((await simulate('unknown.search.top3')).stages.at(-1).code,'E_TASK_NOT_INSTALLED');
  assert.deepEqual(snapshot(),before);

  const key=installedKey(f.namespace,f.scope.taskId);
  f.rows.set(key,{...f.installed,scriptId:taskScriptId('google.search.top3',f.installed.version)});
  assert.equal((await simulate(f.scope.taskId)).stages.at(-1).code,'E_WEBFLOW_TARGET_BINDING');
  f.rows.set(key,f.installed);
  const candidate=f.rows.get(taskKey(f.namespace,f.scope.taskId,f.installed.version));
  candidate.stage='candidate';
  assert.equal((await simulate(f.scope.taskId)).stages.at(-1).code,'E_TASK_NOT_AVAILABLE');
  candidate.stage='available';candidate.taskId='google.search.top3';
  assert.equal((await simulate(f.scope.taskId)).stages.at(-1).code,'E_WEBFLOW_TARGET_BINDING');
  assert.equal(f.storesByName.get('runs').size,0);
});

test('WebFlow declarations accept reviewed installed versions independently of release discovery',()=>{
  const bindings=readScriptBindings();
  for(const {taskId,version} of [...PACKAGED_TASK_RESOURCES,{taskId:'baidu.search.top3',version:'1.1.2'},
    {taskId:'google.search.top3',version:'1.0.0'},{taskId:'chatgpt.conversation.create',version:'0.2.99'}]){
    const check=extra=>assertWebFlowV2Binding(bindings,taskId,version,{taskId,version,...extra});
    check({});
    assert.throws(()=>check({version:'9.8.7'}),{code:'E_WEBFLOW_TARGET_BINDING'});
    assert.throws(()=>check({pageTriggerPolicy:{protocols:['webflow.task.intent.v1']}}),{code:'E_WEBFLOW_TARGET_UNBOUND'});
    assert.throws(()=>check({execution:{targetModes:['borrowed']}}),{code:'E_WEBFLOW_TARGET_UNBOUND'});
  }
  assert.throws(()=>assertWebFlowV2Binding(bindings,'unbound.script','1.0.0'),{code:'E_WEBFLOW_TARGET_UNBOUND'});
});

test('V2 resolves enabled bindings by logical ID and installed version',async t=>{
  const f=await fixture(t);
  f.rows.clear();
  await f.verify();
  const bindings=[...f.rows.values()].filter(row=>row.tag==='task-installed-v1')
    .map(row=>({scriptId:row.taskId,enabled:true,versions:[row.version]}));
  let current=readScriptBindings();
  const adapter=createChatGPTBackgroundAdapter({api:{runtime:f.runtime},loadFoundation:async()=>f.broker,
    readScriptBindings:async()=>current});
  const preview=taskId=>adapter.simulate(JSON.stringify({protocol:'webflow.task.intent.v2',candidateId:'binding-preview',
    taskId,args:{query:'OpenDesk Browser',limit:3,showExecutionTab:false},returnMode:'none'}));
  for(const taskId of ['baidu.search.top3','google.search.top3']){
    const binding=bindings.find(row=>row.scriptId===taskId);
    assert.deepEqual((await preview(taskId)).match,{taskId,version:binding.versions[0]});
    for(const [rows,code] of [
      [bindings.filter(row=>row!==binding),'E_WEBFLOW_TARGET_UNBOUND'],
      [[{...binding,enabled:false}],'E_TASK_DISABLED'],
      [[binding,{...binding}],'E_WEBFLOW_TARGET_AMBIGUOUS'],
      [[{...binding,versions:['9.9.9']}],'E_WEBFLOW_TARGET_BINDING']
    ]){
      current=rows;
      assert.deepEqual((await preview(taskId)).stages.at(-1),{stage:'match',status:'rejected',code});
    }
    current=readScriptBindings();
  }
  assert.equal(f.storesByName.get('runs').size,0);
});

test('V2 rechecks the original installation and preserves explicit multiline arguments per admission',async t=>{
  const f=await fixture(t);
  await f.verify();
  const taskId='chatgpt.conversation.create',version='0.2.3';
  const pkg=f.rows.get(taskKey(f.namespace,taskId,version)).package;
  const installed={...f.installed,taskId,version,manifestHash:pkg.manifestHash,scriptId:taskScriptId(taskId,version),
    authorization:{...f.installed.authorization,scope:{capabilities:pkg.manifest.permissions,
      siteOrigins:pkg.manifest.siteOrigins,networkOrigins:[]}}};
  f.rows.set(installedKey(f.namespace,taskId),installed);
  const source={tabId:4,documentId:'fixture-document',url:'https://chatgpt.com/c/binding-test'};
  const rows=[];
  let enabled=true;
  const adapter=createChatGPTBackgroundAdapter({api:{runtime:f.runtime},loadFoundation:async()=>f.broker,
    captureSource:async()=>source,captureApplication:async()=>()=>{},
    readScriptBindings:()=>readScriptBindings().map(binding=>({...binding,enabled})),
    verifyCandidate:async()=>({accountScope:'fixture-account',officialUserMessageId:'fixture-user',
      officialAssistantMessageId:'fixture-assistant'}),
    ledger:{admitWebTask:async({candidate,invocation,args,installation,targetUrl,returnMode})=>{
      rows.push({source,candidate,invocation,intentProtocol:'webflow.task.intent.v2',
        scope:{taskId,args,installation,targetUrl,returnMode}});
      return {pendingApproval:true};
    }}});
  const admit=intent=>adapter.handle({kind:'auto-task',persistentAuto:true,candidateText:JSON.stringify(intent)},source);
  const intent={protocol:'webflow.task.intent.v2',candidateId:'binding-first',taskId,
    args:{prompt:'  第一行 🌱\n\n 第二行  ',send:false},returnMode:'none'};
  const {returnMode,...legacy}=intent;
  for(const invalid of [legacy,{...intent,args:{prompt:'missing send'}},{...intent,args:{prompt:'typed',send:'false'}}])
    await assert.rejects(admit(invalid),{code:'E_WEBFLOW_V2_SCHEMA'});
  assert.equal(rows.length,0);
  const second={...intent,candidateId:'binding-second',args:{prompt:'  乙\r\n\r\n 末尾\t ',send:true}};
  await admit(intent);
  await admit(second);
  assert.equal(rows.length,2);
  const captured=[];
  const host=createRunHost({api:{},document:null,client:{controller:{async startControllerRun(request){
    captured.push(request);
    throw Object.assign(new Error('captured before execution'),{code:'E_TEST_ADMISSION'});
  }}}});
  t.after(()=>host.dispose());
  for(const [index,row] of rows.entries()){
    const pin=row.scope.installation;
    await adapter.verify(row);
    await assert.rejects(host.start({source:{kind:'saved',scriptId:pin.scriptId,revision:pin.revision,contentHash:pin.contentHash},
      params:row.scope.args,target:{mode:'owned',url:row.scope.targetUrl},expectedTaskGeneration:pin.generation,
      expectedTaskInstallationId:pin.installationId}),{code:'E_TEST_ADMISSION'});
    assert.deepEqual(decodeValue(captured[index].paramsWire),[intent,second][index].args);
    assert.equal(captured[index].expectedTaskGeneration,installed.authorization.generation);
    assert.equal(captured[index].expectedTaskInstallationId,installed.authorization.installationId);
    assert.equal(captured[index].source.scriptId,installed.scriptId);
    assert.equal(row.scope.returnMode,returnMode);
  }
  const [row]=rows;
  const historical={...row,candidate:{...row.candidate,text:JSON.stringify({...legacy,args:{prompt:intent.args.prompt}})},
    scope:{...row.scope,returnMode:undefined}};
  delete historical.invocation;
  await adapter.verify(historical);
  const recheck=patch=>adapter.verify({...row,scope:{...row.scope,...patch}});
  for(const installation of [undefined,{...row.scope.installation,generation:undefined}])
    await assert.rejects(recheck({installation}),error=>error.code==='E_BRIDGE_STORAGE'&&!error.webTaskInvalid);
  await assert.rejects(recheck({taskId:f.scope.taskId}),{code:'E_WEBFLOW_TARGET_BINDING'});
  await assert.rejects(recheck({args:second.args}),{code:'E_WEBFLOW_TARGET_BINDING'});
  enabled=false;
  await assert.rejects(adapter.verify(row),{code:'E_TASK_DISABLED'});
  enabled=true;
  installed.authorization.installationId='22222222-2222-4222-8222-222222222222';
  await assert.rejects(adapter.verify(row),{code:'E_BRIDGE_REVISION'});
  installed.authorization.installationId=row.scope.installation.installationId;
  installed.authorization.generation++;
  await assert.rejects(adapter.verify(row),{code:'E_BRIDGE_REVISION'});
  assert.equal(f.storesByName.get('runs').size,0);
});

const healthQuery={protocol:WEB_TASK_PROTOCOL,kind:'diagnostics.snapshot',scope:'webflow'};

test('health keeps the binding rejection and installed version across the storage boundary',async t=>{
  const f=await fixture(t);
  const api={runtime:f.runtime,storage:{local:{get:async()=>({})}}};
  const host=createWebFlowRuntimeHealth({api,foundation:f.broker,requireSettingsSender:async()=>{}});
  await host.ready;
  const {taskId,version}=f.installed;
  const read=async()=>{
    const health=await host.handle(healthQuery,{documentId:'verified-panel'});
    return health.scriptBindings.find(row=>row.scriptId===taskId);
  };
  const key=taskKey(f.namespace,taskId,version);
  const original=f.rows.get(key);
  const restricted=structuredClone(original);
  restricted.package.manifest.pageTriggerPolicy={protocols:['webflow.task.intent.v1']};
  f.rows.set(key,restricted);
  assert.deepEqual(await read(),{scriptId:taskId,version,state:'failed',code:'E_WEBFLOW_TARGET_UNBOUND'});
  f.rows.set(key,original);
  assert.deepEqual(await read(),{scriptId:taskId,version,state:'ready'});
  assert.equal(f.storesByName.get('runs').size,0);
});

test('trusted core health distinguishes boot, registration and a separately reviewed Task',async t=>{
  const f=await fixture(t),boot=Promise.withResolvers(),sender={documentId:'verified-panel'};
  const app=JSON.parse(await readFile(new URL('../webflow.opendesk-tool.json',import.meta.url),'utf8'));
  const local={[SIDEBAR_TOOL_STORE]:[app]};
  const api={runtime:f.runtime,storage:{local:{get:async()=>structuredClone(local)}}};
  const host=createWebFlowRuntimeHealth({api,foundation:boot.promise,requireSettingsSender:async value=>{
    if(value!==sender)throw Object.assign(Error('Invalid sender'),{code:'E_OWNER'});
  }});
  const read=()=>host.handle(healthQuery,sender);
  assert.equal(host.accepts(healthQuery),true);
  await assert.rejects(host.handle(healthQuery,{tab:{id:3}}),{code:'E_OWNER'});
  await assert.rejects(host.handle({...healthQuery,scope:'another-app'},sender),{code:'E_WEB_TASK_SCHEMA'});
  const starting=await read();
  assert.equal(starting.application.state,'registered');
  assert.equal(starting.baseRuntime.state,'starting');
  assert.equal(starting.state,'not-ready');
  boot.resolve(f.broker);
  const release=PACKAGED_TASK_RESOURCES.find(row=>row.taskId==='chatgpt.conversation.create'&&row.version==='0.2.2');
  const key=taskKey(f.namespace,release.taskId,release.version);
  await host.ready;
  const before=structuredClone(f.rows),available=await read();
  assert.deepEqual(available.taskCapability,{state:'review-required',version:'0.2.2',code:'E_TASK_NOT_INSTALLED'});
  assert.deepEqual(available.scriptBindings.map(row=>[row.scriptId,row.state]),[
    ['chatgpt.conversation.create','review-required'],['baidu.search.top3','ready'],['google.search.top3','missing']]);
  assert.equal(available.baseRuntime.state,'ready');
  assert.equal(available.state,'not-ready');
  assert.equal(available.bootId,starting.bootId);
  assert.deepEqual(f.rows,before);
  const manifest=f.rows.get(key).package.manifest;
  const installationKey=installedKey(f.namespace,release.taskId);
  const installed={...f.installed,taskId:release.taskId,version:release.version,manifestHash:release.manifestHash,
    scriptId:taskScriptId(release.taskId,release.version),authorization:{...f.installed.authorization,
      scope:{capabilities:manifest.permissions,siteOrigins:manifest.siteOrigins,networkOrigins:[]}}};
  f.rows.set(installationKey,installed);
  assert.equal((await read()).state,'ready');
  const next=PACKAGED_TASK_RESOURCES.find(row=>row.taskId===release.taskId&&row.version==='0.2.3');
  const nextKey=taskKey(f.namespace,next.taskId,next.version);
  assert.ok(f.rows.has(nextKey));
  f.rows.set(installationKey,{...installed,version:next.version,manifestHash:next.manifestHash,
    scriptId:taskScriptId(next.taskId,next.version)});
  assert.deepEqual((await read()).taskCapability,{state:'ready',version:'0.2.3'});
  const scope={...f.scope,taskId:release.taskId,targetUrl:'https://chatgpt.com/',
    args:{prompt:'paragraph\n\nmarker',send:true},returnMode:'none'};
  const verified=await f.verify(scope);
  assert.equal(verified.installation.contentHash,next.sourceHash);
  f.rows.set(installationKey,installed);
  f.rows.set(installationKey,{...installed,enabled:false});
  assert.equal((await read()).scriptBindings.find(row=>row.scriptId===release.taskId).code,'E_TASK_DISABLED');
  assert.deepEqual((await read()).failureReason,{stage:'taskCapability',code:'E_TASK_DISABLED'});
  f.rows.delete(installationKey);
  f.rows.set(taskRemovalKey(f.namespace,release.taskId),{tag:'task-removed-v1'});
  assert.equal((await read()).taskCapability.state,'removed');
  local[SIDEBAR_TOOL_ENABLE_STORE]={webflow:false};
  assert.equal((await read()).application.state,'disabled');
  delete local[SIDEBAR_TOOL_STORE];
  assert.equal((await read()).application.state,'disabled');
  delete local[SIDEBAR_TOOL_ENABLE_STORE];
  local[MARKET_PROVENANCE_STORE]={webflow:{version:app.version}};
  local[TOOL_REVOCATION_EPOCHS_STORE]={webflow:'installed-epoch'};
  assert.deepEqual((await read()).application,{state:'attention',code:'E_WEBFLOW_REGISTRY_MISSING'});
  local[TOOL_CLEANUP_STORE]={webflow:{version:app.version,createdAt:1}};
  assert.equal((await read()).application.state,'removal-pending');
  delete local[TOOL_CLEANUP_STORE];
  delete local[MARKET_PROVENANCE_STORE];
  for(const epoch of ['installed-epoch','removed-epoch']){
    local[TOOL_REVOCATION_EPOCHS_STORE]={webflow:epoch};
    const before=structuredClone(local),result=await read();
    assert.deepEqual(result.application,{state:'attention',code:'E_WEBFLOW_INSTALL_HISTORY_UNKNOWN'});
    assert.deepEqual(result.failureReason,{stage:'application',code:'E_WEBFLOW_INSTALL_HISTORY_UNKNOWN'});
    assert.deepEqual(local,before);
  }
  assert.equal(f.storesByName.get('runs').size,0);
});

test('a failed Foundation boot reports the actual error and cannot yield READY',async()=>{
  const foundation=Promise.reject(Object.assign(Error('storage unavailable'),{code:'E_STORAGE'}));
  const api={storage:{local:{get:async()=>({})}}};
  const host=createWebFlowRuntimeHealth({api,foundation,requireSettingsSender:async()=>{}});
  const result=await host.handle(healthQuery,{});
  assert.deepEqual(result.baseRuntime,{state:'failed',code:'E_STORAGE'});
  assert.deepEqual(result.taskCapability,{state:'unconfirmed'});
  assert.equal(result.state,'not-ready');
});
