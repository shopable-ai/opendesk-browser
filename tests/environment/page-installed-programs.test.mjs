import {realScrollPackage} from './ai-scroll-build-support.mjs';
import {loadFakeBuiltin,fakeBuiltinSource} from './builtin-support.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createDependencyManager} from '../../src/scripting/user-scripts/dependency-manager.js';
import {createInstalledPagePrograms,PAGE_BOOT_PROTOCOL,PAGE_BOOT_WORLD} from '../../src/scripting/user-scripts/installed-programs.js';
import {createPreviewAdmission} from '../../src/platform/host/preview-admission.js';
import {createPageScriptPreview} from '../../src/scripting/user-scripts/preview.js';
import {canonical,digest,digestUtf8,FoundationError} from '../../src/platform/protocol.js';
import {JQUERY_371} from '../../src/scripting/user-scripts/packaged-dependencies.js';
import {pageInstallScope,pageInstallScopeDelta,pageInstallAffectedByRemoval} from '../../src/scripting/user-scripts/page-install-authorization.js';
import {readPageTaskDelegations} from '../../src/scripting/user-scripts/page-task-contract.js';
import {BUILTIN_RUNTIME_CATALOG} from '../../src/libs/runtime-contract.js';
globalThis.crypto ||= webcrypto;

// Transaction/native component doubles. These are not real Chrome evidence.
function fixture(){
  let db=new Map(['frameworkKV','commandJournal','runs'].map(name=>[name,new Map()])),queue=Promise.resolve();
  const writes=[],reads=[];let prefixReads=false;
  const host={tag:'host',namespace:'tool:test',registrationId:'host',hostDocumentId:'tool-document',hostUrl:'chrome-extension://test/sidepanel.html',
    hostInstanceId:'instance',browserSessionIncarnation:'session',active:true,revoked:false};
  db.get('commandJournal').set('host:host',structuredClone(host));
  const storage={transaction(stores,mode,work){
    if(mode==='readwrite')writes.push([...stores]);
    const next=queue.then(async()=>{
      const copy=structuredClone(db),table=name=>{assert.ok(stores.includes(name));return copy.get(name);};
      const tx={get:async(name,key)=>{if(prefixReads)reads.push({method:'get',store:name,key});return structuredClone(table(name).get(key));},
        all:async name=>{
          if(prefixReads){reads.push({method:'all',store:name});assert.notEqual(name,'frameworkKV','Page runtime must not use getAll');}
          return [...table(name).values()].map(v=>structuredClone(v));
        },
        put:async(name,value,key)=>{assert.equal(mode,'readwrite');table(name).set(key,structuredClone(value));},
        delete:async(name,key)=>{assert.equal(mode,'readwrite');table(name).delete(key);}};
      if(prefixReads)Object.assign(tx,{
        scanEntries:async(name,{prefix,direction='next',offset=0,afterKey,limit=50}={})=>{
          assert.equal(typeof prefix,'string');assert.ok(prefix.length>0);
          assert.equal(direction,'next');assert.equal(offset,0);
          assert.ok(Number.isSafeInteger(limit)&&limit>=1&&limit<=1000001);
          const high=prefix+'\uffff';
          assert.ok(afterKey===undefined||typeof afterKey==='string'&&afterKey.startsWith(prefix)&&afterKey<high);
          const entries=[...table(name)].filter(([key])=>typeof key==='string'&&key>=(afterKey??prefix)&&
            key<=high&&(afterKey===undefined||key>afterKey)).sort(([a],[b])=>a<b?-1:a>b?1:0).slice(0,limit);
          reads.push({method:'scanEntries',store:name,prefix,afterKey,limit,keys:entries.map(([key])=>key)});
          return entries.map(([key,value])=>({key,value:structuredClone(value)}));
        },
        countPrefix:async(name,prefix)=>{
          assert.equal(typeof prefix,'string');assert.ok(prefix.length>0);
          const count=[...table(name).keys()].filter(key=>typeof key==='string'&&key>=prefix&&key<=prefix+'\uffff').length;
          reads.push({method:'countPrefix',store:name,prefix,count});return count;
        }
      });
      const result=await work(tx);if(mode==='readwrite')db=copy;return result;
    });queue=next.catch(()=>{});return next;
  }};
  const f={builtinSource:fakeBuiltinSource,granted:true,access:true,registerCalls:0,executeCalls:0,previewCalls:0,permissionRequests:[],marker:true,native:new Map(),worlds:[],executionError:null,beforeExecute:null,
    tabReads:0,tabStatus:'complete',framesGone:false,exactDocumentGone:false,documentLifecycle:'active',session:'session',nativeReads:0,unregisterCalls:0,
    sourceCalls:0,retirementError:null,injections:[]};
  const sessions={},contexts=new Map();
  const assertHost=async()=>{assert.ok(db.get('commandJournal').get('host:host').active);return structuredClone(host);};
  const target={tabId:1,frameId:0,documentId:'web-document',expectedUrl:'https://example.com/demo',expectedWindowId:1};
  const sender={id:'test',documentId:target.documentId,frameId:0,url:target.expectedUrl,tab:{id:1,incognito:false}};
  const api={runtime:{id:'test',getURL:path=>'chrome-extension://test/'+path},storage:{session:{get:async()=>structuredClone(sessions),set:async value=>Object.assign(sessions,structuredClone(value))}},
    permissions:{contains:async()=>f.granted,request:async request=>{f.permissionRequests.push(request);return false;}},tabs:{query:async()=>[{id:1}],get:async()=>{
      if(++f.tabReads===3)await f.beforeExecute?.();
      return {id:1,windowId:1,active:true,url:target.expectedUrl,incognito:false,status:f.tabStatus};}},
    webNavigation:{getAllFrames:async()=>f.framesGone?[]:[{frameId:0,documentId:target.documentId,url:target.expectedUrl,documentLifecycle:f.documentLifecycle}],
      getFrame:async input=>{
        if(f.observeHistory&&input.documentId!==target.documentId)return f.observeHistory(input.documentId);
        assert.equal(input.documentId,target.documentId);
        if(Object.hasOwn(input,'tabId'))assert.deepEqual(input,{tabId:1,frameId:0,documentId:target.documentId});
        if(f.frameObservationError)throw Error('observation failed');
        return f.exactDocumentGone?null:{documentId:target.documentId,parentFrameId:-1,
          frameType:'outermost_frame',documentLifecycle:f.documentLifecycle};}},
    userScripts:{
      getScripts:async filter=>{f.nativeReads++;if(!f.access)throw Error('toggle disabled');return [...f.native.values()].filter(row=>!filter||filter.ids.includes(row.id)).map(v=>structuredClone(v));},
      configureWorld:async config=>f.worlds.push(config),
      getWorldConfigurations:async()=>f.worlds,resetWorldConfiguration:async id=>{f.worlds=f.worlds.filter(row=>row.worldId!==id);},
      register:async scripts=>{f.registerCalls++;scripts.forEach(row=>f.native.set(row.id,structuredClone(row)));},
      unregister:async filter=>{f.unregisterCalls++;if(!f.access)throw Error('toggle disabled');filter.ids.forEach(id=>f.native.delete(id));},
      execute:async input=>{
        const code=input.js.at(-1).code,probe=code.includes('__opendesk_probe_');
        f.injections.push({stage:input.worldId===PAGE_BOOT_WORLD?'bootstrap':probe?'probe':'source',
          target:structuredClone(input.target),injectImmediately:input.injectImmediately});
        if(f.requireImmediate&&f.tabStatus==='loading')
          assert.equal(input.injectImmediately,true,'a proven automatic bootstrap must not schedule another idle wait');
        if(input.worldId===PAGE_BOOT_WORLD)return [{frameId:0,documentId:input.target.documentIds[0],
          result:f.marker?code.match(/__opendesk_page_boot_([a-f0-9]{32})/)[1]:null}];
        if(!probe){
          f.executeCalls++;
          if(code.includes('const __opendeskManagedUIRegistryV1='))f.sourceCalls++;
          if(code.includes('r.retire(')&&f.retirementError)throw f.retirementError;
          if(f.executionError)throw f.executionError;
          await (typeof f.completionGate==='function'?f.completionGate(input):f.completionGate);
        }
        const id=input.worldId||'default';if(!contexts.has(id))contexts.set(id,vm.createContext({document:{},Event,setTimeout,clearTimeout,
          chrome:{runtime:{sendMessage:async message=>{try{return {ok:true,data:await f.service.handleBoot(message,{...sender,userScriptWorldId:id})};}
            catch(error){return {ok:false,error:{code:error.code,message:error.message}};}}}}}));
        // Optional-library receipt wiring is a component test: only vendor DOM
        // initialization is replaced, after production loader/hash validation.
        if(!probe)f.executedCode=code;
        const executable=f.stubVendorInitialization?code.replace(f.stubVendorInitialization,
          'globalThis.jQuery={fn:{jquery:"3.7.1"}};globalThis.$=globalThis.jQuery;'):code;
        const result=await vm.runInContext(executable,contexts.get(id));
        return [{frameId:0,documentId:input.target.documentIds[0],result:JSON.parse(JSON.stringify(result))}];
      }
    }};
  const manager=createDependencyManager({loadBuiltin:async()=>f.builtinSource,api,storage,assertHost});
  f.storedCandidateReads=0;
  const dependencies={...manager,readStoredPageCandidate:async(...args)=>{
    f.storedCandidateReads++;return manager.readStoredPageCandidate(...args);
  }};
  const admission=createPreviewAdmission({storage,assertHost,currentHost:async()=>{},session:f.session});
  const executor=createPageScriptPreview({api,storage,assertHost,dependencies,admission,loadBuiltin:async()=>f.builtinSource});
  const preview={preview:async input=>{f.previewCalls++;const row=f.rows().find(row=>row.tag==='page-candidate-v1'&&row.sourceUtf8===input.sourceUtf8);
      assert.equal(input.sourceUtf8,row.sourceUtf8);return {builtinAbi:f.builtinSource.abi,builtinCatalogSha256:f.builtinSource.catalogSha256,builtinBundleSha256:f.builtinSource.sha256,state:'preview-evaluated',world:'USER_SCRIPT',sourceHash:row.manifest.sourceHash,tabId:1,documentId:target.documentId,worldId:'preview-world',resultText:'1',
        ...(f.packagedJquerySha256?{packagedJquerySha256:f.packagedJquerySha256}:{})};},
    prepareInstalled:async desired=>{
      const handle=await executor.prepareInstalled(desired);
      await f.afterCompilation?.(desired,handle);
      return handle;
    },beginInstalledAllocation:executor.beginInstalledAllocation,discardInstalledAllocation:executor.discardInstalledAllocation,
    withWorldDocuments:executor.withWorldDocuments,
    executeInstalled:(...args)=>(f.executeInstalled||executor.executeInstalled)(...args),
    get retireInstalled(){return f.retireHook||undefined;},
    executeFrame:async(input,authorize,dispatch)=>{
      if(f.frameExecute)return f.frameExecute(input,authorize,dispatch);
      await authorize();return {state:'frame-authorized'};}};
  const make=()=>createInstalledPagePrograms({loadBuiltin:async()=>f.readBuiltin?f.readBuiltin():f.builtinSource,api,storage,assertHost,dependencies,preview,admission,session:f.session,
    onPageTask:(message,source)=>f.onPageTask?.(message,source)});
  const nativeScripts=api.userScripts;
  Object.defineProperty(api,'userScripts',{get:()=>f.access?nativeScripts:undefined});
  f.api=api;f.admission=admission;f.previewExecutor=executor;f.service=make();f.restart=()=>{
    const restoredAdmission=createPreviewAdmission({storage,assertHost,currentHost:async()=>{},session:f.session});
    const restoredExecutor=createPageScriptPreview({api,storage,assertHost,dependencies,admission:restoredAdmission,loadBuiltin:async()=>f.builtinSource});
    const restoredPreview={...preview,prepareInstalled:restoredExecutor.prepareInstalled,executeInstalled:restoredExecutor.executeInstalled,beginInstalledAllocation:restoredExecutor.beginInstalledAllocation,discardInstalledAllocation:restoredExecutor.discardInstalledAllocation,withWorldDocuments:restoredExecutor.withWorldDocuments};
    f.service=createInstalledPagePrograms({loadBuiltin:async()=>f.builtinSource,api,storage,assertHost,dependencies,preview:restoredPreview,admission:restoredAdmission,session:f.session,
      onPageTask:(message,source)=>f.onPageTask?.(message,source)});
  };f.storage=storage;f.dependencies=dependencies;f.target=target;f.sender=sender;
  f.rows=()=>[...db.get('frameworkKV').values()];
  f.snapshot=()=>structuredClone(db);f.writes=writes;
  f.reads=reads;f.enablePrefixReads=()=>{reads.length=0;prefixReads=true;};
  f.context=worldId=>contexts.get(worldId);
  f.installation=(programId='script')=>f.rows().find(row=>row.tag==='page-installed-v1'&&row.programId===programId);
  f.message=(programId='script')=>{const row=f.installation(programId);f.token=row.token;return {protocol:PAGE_BOOT_PROTOCOL,nativeId:row.nativeId,token:row.token};};
  f.navigate=documentId=>{target.documentId=documentId;sender.documentId=documentId;contexts.clear();f.tabReads=0;};
  f.prepare=async(runAt='document-idle',{programId='script',revision=1,site='https://example.com/*',sourceUtf8}={})=>{
    const candidate=await dependencies.importPageCandidate({programId,revision,entryFormat:'async-main',lockId:null,importSourceUrl:null,
      sourceUtf8:sourceUtf8??'// ==UserScript==\n// @match '+site+'\n// @noframes\n// @run-at '+runAt+'\n// ==/UserScript==\nasync function main(){return '+(41+revision)+';}'},{});
    await f.service.verifyPageCandidate({programId,revision,target},{});
    await f.service.makePageAvailable({programId,revision,manifestHash:candidate.manifestHash},{});
    return candidate;
  };
  f.install=async options=>{const candidate=await f.prepare(undefined,options);return f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});};
  f.pending=async(state='dispatched',{canonicalKey=false}={})=>{
    const row=f.installation(),executionKey=canonicalKey?
      'page-execution:'+canonical([host.namespace,row.manifestHash,target.documentId]):'pending-execution',receipt={tag:'page-execution-v1',namespace:host.namespace,
      executionKey,receiptId:'receipt',programId:row.programId,revision:row.revision,manifestHash:row.manifestHash,sourceHash:row.sourceHash,
      browserSessionIncarnation:f.session,installationToken:row.token,tabId:1,documentId:target.documentId,
      installationId:row.authorization.installationId,grantGeneration:row.authorization.generation,
      state,createdAt:1,receiptNonce:'pending-nonce'};
    await storage.transaction(['frameworkKV','runs'],'readwrite',async tx=>{
      await tx.put('frameworkKV',receipt,executionKey);
      await tx.put('runs',{tag:'slot',currentRunId:null,preview:{nonce:receipt.receiptNonce,tabId:1,documentId:target.documentId,
        installedProgramId:row.programId,executionKey,browserSessionIncarnation:f.session}},'@slot');
    });return receipt;
  };
  return f;
}
const fails=(work,code)=>assert.rejects(work,error=>error.code===code);

const pageTaskPin={taskId:'reviewed.task',version:'1.0.0',manifestHash:'a'.repeat(64),contentHash:'b'.repeat(64),targetUrl:'https://example.com/new'};
async function installedTaskPage(){
  const f=fixture();f.taskCalls=[];
  f.onPageTask=(message,source)=>{f.taskCalls.push({message,source});return {requestId:null,state:'idle'};};
  const sourceUtf8='// ==UserScript==\n// @match https://example.com/*\n// @noframes\n// @run-at document-idle\n'+
    '// @opendesk-task '+JSON.stringify(pageTaskPin)+'\n// ==/UserScript==\nasync function main(){return typeof globalThis.__opendeskPageTasksV1;}';
  const candidate=await f.prepare('document-idle',{sourceUtf8});
  await f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  await f.service.handleBoot(f.message(),f.sender);
  const execution=f.rows().find(row=>row.tag==='page-execution-v1'),worldId=execution.managedUI.worldId;
  const message={protocol:PAGE_BOOT_PROTOCOL,action:'page-task',programId:'script',executionKey:execution.executionKey,
    receiptNonce:execution.receiptNonce,worldId,operation:'restore',payload:{}};
  return {...f,execution,worldId,taskMessage:message};
}

test('installed Page task capability binds source-covered pins, true execution world and current installation',async()=>{
  const f=await installedTaskPage(),row=f.installation();
  assert.deepEqual(row.delegatedTasks,[pageTaskPin]);
  assert.deepEqual(row.authorization.scope.delegatedTasks,[pageTaskPin]);
  assert.ok(row.authorization.scope.capabilities.includes('page.tasks.request'));
  assert.ok(f.worlds.some(world=>world.worldId===f.worldId&&world.messaging===true));
  assert.equal(vm.runInContext('Object.isFrozen(globalThis.__opendeskPageTasksV1)',f.context(f.worldId)),true);
  assert.deepEqual(await vm.runInContext('globalThis.__opendeskPageTasksV1.restore()',f.context(f.worldId)),{requestId:null,state:'idle'});
  assert.equal(f.taskCalls.length,1);
  const source=f.taskCalls[0].source;
  assert.equal(source.installationId,row.authorization.installationId);assert.equal(source.generation,row.authorization.generation);
  assert.equal(source.manifestHash,row.manifestHash);assert.equal(source.sourceHash,row.sourceHash);
  assert.equal(source.executionKey,f.execution.executionKey);assert.equal(source.documentId,f.target.documentId);
  assert.equal(source.url,f.target.expectedUrl);assert.equal(source.worldId,f.worldId);
  assert.equal(await f.service.assertPageTaskSource(source),true);
});

test('Page task messages cannot replace native sender, execution nonce, world, installation or approved Task scope',async()=>{
  const f=await installedTaskPage();
  for(const [message,sender] of [
    [f.taskMessage,{...f.sender,id:'other-extension'}],[f.taskMessage,{...f.sender,frameId:1}],
    [f.taskMessage,{...f.sender,documentId:'not-current'}],[f.taskMessage,{...f.sender,userScriptWorldId:'another-world'}],
    [{...f.taskMessage,receiptNonce:'forged'},f.sender],[{...f.taskMessage,worldId:'forged'},f.sender],
    [{...f.taskMessage,operation:'startControllerRun'},f.sender],
    [{...f.taskMessage,executionKey:'other-execution'},f.sender]])await assert.rejects(f.service.handleBoot(message,sender));
  assert.equal(f.taskCalls.length,0);
  const oldNative=f.native.get(f.installation().nativeId);f.native.delete(oldNative.id);
  await assert.rejects(f.service.handleBoot(f.taskMessage,f.sender),{code:'E_PAGE_AUTHORIZATION'});
  f.native.set(oldNative.id,oldNative);
  const installed=f.installation();await f.service.setInstalledPageEnabled({programId:installed.programId,
    manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,enabled:false},{});
  await assert.rejects(f.service.handleBoot(f.taskMessage,f.sender));assert.equal(f.taskCalls.length,0);
});

test('Page task runtime rejects fake isTrusted objects and synthetic Events; query never needs a synthetic gesture',async()=>{
  const f=await installedTaskPage(),context=f.context(f.worldId);
  for(const event of ['({isTrusted:true,type:"click"})','new Event("click")','Object.create(Event.prototype)']){
    assert.throws(()=>vm.runInContext('globalThis.__opendeskPageTasksV1.request('+event+',{})',context),error=>error.code==='E_USER_GESTURE_REQUIRED');
  }
  assert.equal(f.taskCalls.length,0);
  await vm.runInContext('globalThis.__opendeskPageTasksV1.restore()',context);assert.equal(f.taskCalls.length,1);
});

test('Page task pin additions and replacements require original installation confirmation and preserve old scope',()=>{
  const rules={matches:['https://example.com/*'],excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'};
  const plain=pageInstallScope(rules),approved=pageInstallScope(rules,'script',1,[pageTaskPin]);
  assert.equal(pageInstallScopeDelta(plain,approved).requiresConfirmation,true);
  assert.equal(pageInstallScopeDelta(approved,pageInstallScope(rules,'script',2,[pageTaskPin])).requiresConfirmation,false);
  assert.equal(pageInstallScopeDelta(approved,pageInstallScope(rules,'script',2,[{...pageTaskPin,contentHash:'c'.repeat(64)}])).requiresConfirmation,true);
  assert.deepEqual(approved.delegatedTasks,[pageTaskPin]);
  assert.throws(()=>readPageTaskDelegations('// @opendesk-task {}'),{code:'E_PAGE_TASK_SCOPE'});
});

test('R134 document_idle bootstrap waits for the registration mutation and runs exactly once',async()=>{
  const f=fixture(),register=f.api.userScripts.register;let boot;
  f.api.userScripts.register=async scripts=>{
    await register(scripts);
    boot=f.service.handleBoot(f.message(),f.sender);
    // Chrome delivers messages independently; register never awaits a reply.
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(f.sourceCalls,0);
  };
  const installed=await f.install();
  assert.equal(installed.ready,true);
  await boot;
  assert.equal(f.sourceCalls,1);
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_REQUEST_CONFLICT');
  assert.equal(f.sourceCalls,1);
});

test('a stale queued bootstrap is rejected before frozen source reads or native script probes',async()=>{
  const f=fixture();await f.install();
  const message=f.message(),before=f.snapshot(),nativeReads=f.nativeReads;
  f.storedCandidateReads=0;
  f.framesGone=true;
  await fails(()=>f.service.handleBoot(message,f.sender),'E_DOCUMENT_STALE');
  assert.equal(f.storedCandidateReads,0,'a departed document must not delay current documents with source preparation');
  assert.equal(f.nativeReads,nativeReads,'a departed document needs no native script readback');
  assert.equal(f.sourceCalls,0);
  assert.deepEqual(f.snapshot(),before,'stale boot does not admit source or change its installation');
});

test('automatic startup follows an approved same-document route after the injection URL changes',async()=>{
  const f=fixture();
  f.sender.url=f.target.expectedUrl='https://example.com/app/start';
  await f.install({site:'https://example.com/app/*'});
  f.target.expectedUrl='https://example.com/app/conversation';
  const message=f.message();
  assert.equal((await f.service.handleBoot(message,f.sender)).state,'completed');
  await fails(()=>f.service.handleBoot(message,f.sender),'E_REQUEST_CONFLICT');
  assert.equal(f.sourceCalls,1);
  assert.deepEqual(f.injections.find(call=>call.stage==='source').target,{tabId:1,documentIds:[f.sender.documentId]});
});

test('the automatic executor rechecks the same document and the approved route after preparation',async()=>{
  for(const [url,allowed] of [['https://example.com/app/conversation',true],['https://example.com/outside',false]]){
    const f=fixture();
    f.sender.url=f.target.expectedUrl='https://example.com/app/start';
    await f.install({site:'https://example.com/app/*'});
    f.beforeExecute=()=>{f.target.expectedUrl=url;};
    const run=()=>f.service.handleBoot(f.message(),f.sender);
    if(allowed){
      assert.equal((await run()).state,'completed');
      assert.deepEqual(f.injections.find(call=>call.stage==='source').target,{tabId:1,documentIds:[f.sender.documentId]});
    }else await fails(run,'E_DOCUMENT_STALE');
    assert.equal(f.sourceCalls,allowed?1:0);
  }
});

test('an automatic startup cannot follow history outside an approved path or origin',async()=>{
  for(const [oldURL,currentURL,code] of [
    ['https://example.com/app/start','https://example.com/outside','E_PERMISSION'],
    ['https://example.com/outside','https://example.com/app/conversation','E_PERMISSION'],
    ['https://example.com/app/start','https://elsewhere.example/app/conversation','E_DOCUMENT_STALE']
  ]){
    const f=fixture();
    f.sender.url=f.target.expectedUrl='https://example.com/app/start';
    await f.install({site:'https://example.com/app/*'});
    f.sender.url=oldURL;
    f.target.expectedUrl=currentURL;
    const before=f.snapshot();
    f.storedCandidateReads=0;
    await fails(()=>f.service.handleBoot(f.message(),f.sender),code);
    assert.equal(f.storedCandidateReads,0);
    assert.equal(f.injections.length,0);
    assert.deepEqual(f.snapshot(),before);
  }
});

async function installAnother(f,programId,site){
  const candidate=await f.prepare('document-idle',{programId,site});
  return f.service.installPageProgram({programId,revision:1,manifestHash:candidate.manifestHash,
    expectedInstalledManifestHash:null},{});
}
const reaches=async predicate=>{
  for(let n=0;n<100&&!predicate();n++)await new Promise(resolve=>setTimeout(resolve,10));
  assert.ok(predicate(),'the gated stage must be reached without releasing another preparation');
};
function documents(f,count=3){
  const targets=Array.from({length:count},(_,index)=>({...f.target,tabId:index+1,expectedWindowId:index+1,
    documentId:index===0?f.target.documentId:'document-'+(index+1)}));
  f.api.tabs.get=async tabId=>{const t=targets.find(t=>t.tabId===tabId);return {
    id:t.tabId,windowId:t.expectedWindowId,active:true,url:t.expectedUrl,incognito:false,status:'complete'};};
  f.api.tabs.query=async({windowId})=>[{id:windowId}];
  f.api.webNavigation.getAllFrames=async({tabId})=>targets.filter(t=>t.tabId===tabId).map(t=>({
    frameId:0,documentId:t.documentId,url:t.expectedUrl,documentLifecycle:'active'}));
  f.api.webNavigation.getFrame=async({documentId})=>targets.some(t=>t.documentId===documentId)?{
    documentId,parentFrameId:-1,frameType:'outermost_frame',documentLifecycle:'active'}:null;
  return targets.map(target=>({target,sender:{...f.sender,documentId:target.documentId,
    tab:{id:target.tabId,incognito:false}}}));
}
test('two exact documents advance independently and a third waits for one lease',async()=>{
  const f=fixture();await f.install();const pages=documents(f),gates=pages.map(()=>deferred());
  const started=[];
  f.completionGate=input=>{
    const index=input.target.tabId-1;
    started.push(index);
    return gates[index].promise;
  };
  const runs=pages.map(page=>f.service.handleBoot(f.message(),page.sender));
  runs.forEach(run=>run.catch(()=>{}));
  try{
    await reaches(()=>f.sourceCalls===2);
    // Distinct documents can finish independent preparation in any order.
    const [held,releasing]=started,waiting=pages.findIndex((_,i)=>!started.includes(i));
    assert.deepEqual(f.snapshot().get('runs').get('@slot').preview.entries.map(row=>row.tabId).sort(),
      [held+1,releasing+1].sort());
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.tabId===waiting+1),false);
    gates[releasing].resolve();await runs[releasing];
    await reaches(()=>started.includes(waiting));
    gates[waiting].resolve();await runs[waiting];
    assert.equal(f.sourceCalls,3,'third document advances while first main still awaits its receipt');
    assert.equal(f.installation().lastExecution.tabId,waiting+1);
  }finally{gates.forEach(gate=>gate.resolve());await Promise.allSettled(runs);}
});
function executionProgram(f,input){
  return f.rows().find(row=>row.tag==='page-execution-v1'&&row.managedUI?.worldId===input.worldId)?.programId;
}
function frameMessage(execution){
  return {protocol:PAGE_BOOT_PROTOCOL,action:'page-frame',executionKey:execution.executionKey,
    receiptNonce:execution.receiptNonce,operation:'execute',requestId:crypto.randomUUID(),
    resourceId:'renderer',url:'about:blank',portToken:'unused',data:{}};
}
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};}

test('malformed boot initialization cannot strand later automatic startup or manual Run',async()=>{
  const f=fixture(),installed=await f.install();await installAnother(f,'automatic');
  const malformed={protocol:PAGE_BOOT_PROTOCOL,token:f.message().token};
  await fails(async()=>f.service.handleBoot(malformed,f.sender),'E_SCHEMA');
  assert.equal(f.sourceCalls,0);
  assert.ok(!f.snapshot().get('runs').get('@slot')?.preview);
  const automatic=f.service.handleBoot(f.message('automatic'),f.sender);automatic.catch(()=>{});
  await reaches(()=>f.sourceCalls===1);await automatic;
  const manual=f.service.runInstalledPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:f.target},{documentId:'tool-document'});manual.catch(()=>{});
  await reaches(()=>f.sourceCalls===2);await manual;
  assert.ok(!f.snapshot().get('runs').get('@slot')?.preview);
});

test('a rejected late resource owner read releases FIFO position for automatic and manual work',async()=>{
  const f=fixture();await f.install();const installed=await installAnother(f,'manual');await installAnother(f,'automatic');
  await f.service.handleBoot(f.message(),f.sender);await new Promise(resolve=>setImmediate(resolve));
  const parent=f.rows().find(row=>row.tag==='page-execution-v1'),transaction=f.storage.transaction;
  let rejectOwner=true;
  f.storage.transaction=(stores,mode,work)=>transaction(stores,mode,tx=>{
    const get=tx.get;tx.get=async(name,key)=>{
      if(rejectOwner&&mode==='readonly'&&key===parent.executionKey){rejectOwner=false;throw Error('owner read failed');}
      return get(name,key);
    };return work(tx);
  });
  await assert.rejects(f.service.handleBoot(frameMessage(parent),f.sender),/owner read failed/);
  assert.ok(!f.snapshot().get('runs').get('@slot')?.preview);
  const automatic=f.service.handleBoot(f.message('automatic'),f.sender);automatic.catch(()=>{});
  const manual=f.service.runInstalledPageProgram({programId:'manual',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:f.target},{documentId:'tool-document'});manual.catch(()=>{});
  await reaches(()=>f.sourceCalls===3);await Promise.all([automatic,manual]);
  assert.doesNotThrow(()=>f.admission.assertDispatch());
});

test('a late resource retires while Native is pending and its late failure cannot revive a fence',async()=>{
  const f=fixture();await f.install();await installAnother(f,'automatic');
  await f.service.handleBoot(f.message(),f.sender);await new Promise(resolve=>setImmediate(resolve));
  const parent=f.rows().find(row=>row.tag==='page-execution-v1'),message=frameMessage(parent);
  let rejectNative,entered=false,retired=false;
  const native=new Promise((_resolve,reject)=>{rejectNative=reject;});
  f.frameExecute=async(input,authorize,dispatch)=>{
    if(input.message.operation==='retire'){retired=true;return {state:'retired'};}
    await authorize();const pending=await dispatch(()=>{entered=true;return native;});
    await pending.completion;return {state:'frame-authorized'};
  };
  const late=f.service.handleBoot(message,f.sender);late.catch(()=>{});
  let retirement;
  try{
    await reaches(()=>entered);
    const {resourceId,url,portToken,data,...identity}=message;
    retirement=f.service.handleBoot({...identity,operation:'retire'},f.sender);retirement.catch(()=>{});
    await reaches(()=>retired);
    assert.equal((await retirement).state,'retired');
    assert.ok(!f.snapshot().get('runs').get('@slot')?.preview,'retirement releases only its resource reservation before Native settles');
    assert.equal((await f.service.handleBoot(f.message('automatic'),f.sender)).state,'completed',
      'a different owner advances while the retired Native completion is still pending');
    rejectNative(Error('late Native rejection'));await assert.rejects(late,/late Native rejection/);
    assert.doesNotThrow(()=>f.admission.assertDispatch());
  }finally{rejectNative(Error('test cleanup'));await late.catch(()=>{});}
});

test('manual rerun retires an old frame disposer before dispatching the replacement world',async()=>{
  const f=fixture(),installed=await f.install();await f.service.handleBoot(f.message(),f.sender);
  await new Promise(resolve=>setImmediate(resolve));
  const parent=f.rows().find(row=>row.tag==='page-execution-v1'),message=frameMessage(parent);
  const {resourceId,url,portToken,data,...identity}=message;
  let cleanupStarted=false,retired=false;
  f.frameExecute=async input=>{assert.equal(input.message.operation,'retire');retired=true;return {state:'retired'};};
  const context=f.context(parent.managedUI.worldId);
  context.cleanupFrame=()=>{cleanupStarted=true;return f.service.handleBoot({...identity,operation:'retire'},f.sender);};
  vm.runInContext('__opendeskManagedUIRegistryV1.enroll("old-frame",cleanupFrame,()=>({clean:true}));',context);
  const manual=f.service.runInstalledPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:f.target},{documentId:'tool-document'});manual.catch(()=>{});
  await reaches(()=>cleanupStarted);await reaches(()=>retired);
  assert.equal((await manual).state,'completed');
  assert.equal(f.sourceCalls,2,'replacement source dispatches after confirmed old-world disposal');
  const worlds=Object.values(await f.api.storage.session.get()).flat().filter(row=>row?.worldId===parent.managedUI.worldId);
  assert.equal(worlds[0]?.installed?.state,'retired');
  assert.ok(!f.snapshot().get('runs').get('@slot')?.preview);
  assert.doesNotThrow(()=>f.admission.assertDispatch());
});

test('a no-record retirement from one parent cannot clear another resource or its unknown fence',async()=>{
  const f=fixture();await f.install();await installAnother(f,'second');
  await f.service.handleBoot(f.message(),f.sender);
  await f.service.handleBoot(f.message('second'),f.sender);
  await new Promise(resolve=>setImmediate(resolve));
  const parents=f.rows().filter(row=>row.tag==='page-execution-v1'),
    first=parents.find(row=>row.programId==='script'),second=parents.find(row=>row.programId==='second'),
    resource=frameMessage(second);
  f.frameExecute=async(input,authorize,dispatch)=>{
    if(input.message.operation==='retire')return {state:'retired',notDispatched:true};
    await authorize();const pending=await dispatch(()=>Promise.reject(Error('Native receipt lost')));
    await pending.completion;
  };
  await assert.rejects(f.service.handleBoot(resource,f.sender),/Native receipt lost/);
  const before=f.snapshot().get('runs').get('@slot');
  assert.equal(before.preview.entries[0].nonce,resource.requestId);
  assert.equal(before.preview.entries[0].unknown,true);
  const {resourceId,url,portToken,data,...identity}=frameMessage(first);
  assert.deepEqual(await f.service.handleBoot({...identity,operation:'retire',requestId:resource.requestId},f.sender),
    {state:'retired',notDispatched:true});
  assert.deepEqual(f.snapshot().get('runs').get('@slot'),before);
  assert.throws(()=>f.admission.assertDispatch(),{code:'E_OWNER'});
});

test('two programs on one document advance; a third waits and same-program main dispatches once',async()=>{
  const f=fixture();await f.install();await installAnother(f,'second');await installAnother(f,'third');
  const gates={script:deferred(),second:deferred()};
  f.completionGate=input=>gates[executionProgram(f,input)]?.promise;
  const first=f.service.handleBoot(f.message(),f.sender),second=f.service.handleBoot(f.message('second'),f.sender);
  for(const run of [first,second])run.catch(()=>{});
  await reaches(()=>f.sourceCalls===2);
  const third=f.service.handleBoot(f.message('third'),f.sender),duplicate=f.service.handleBoot(f.message(),f.sender);
  for(const run of [third,duplicate])run.catch(()=>{});
  try{
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(f.sourceCalls,2);
    // Independent owners may finish pure preparation in either order. Require
    // exactly both active identities; same-owner FIFO/manual barriers are separate.
    assert.deepEqual(f.snapshot().get('runs').get('@slot').preview.entries.map(row=>row.installedProgramId).sort(),['script','second']);
    gates.second.resolve();await second;await third;
    assert.equal(f.sourceCalls,3,'the third program must not wait for the first main');
    gates.script.resolve();await first;
    await fails(()=>duplicate,'E_REQUEST_CONFLICT');
    assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1'&&row.programId==='script').length,1);
    assert.equal(f.sourceCalls,3);
  }finally{Object.values(gates).forEach(g=>g.resolve());await Promise.allSettled([first,second,third,duplicate]);}
});

test('same-document children bind their exact parents and release independently',async()=>{
  const f=fixture();await f.install();await installAnother(f,'second');await installAnother(f,'third');
  const mains={script:deferred(),second:deferred()},children={script:deferred(),second:deferred()},entered=new Set();
  f.completionGate=input=>mains[executionProgram(f,input)]?.promise;
  f.frameExecute=async(input,authorize,dispatch)=>{
    await authorize();
    const pending=await dispatch(()=>{entered.add(input.execution.programId);return children[input.execution.programId].promise;});
    await pending.completion;return {state:'frame-authorized'};
  };
  const runs=[f.service.handleBoot(f.message(),f.sender),f.service.handleBoot(f.message('second'),f.sender)];
  runs.forEach(run=>run.catch(()=>{}));await reaches(()=>f.sourceCalls===2);
  const parents=f.rows().filter(row=>row.tag==='page-execution-v1');
  const childRuns=new Map(parents.map(row=>[row.programId,f.service.handleBoot(frameMessage(row),f.sender)]));
  childRuns.forEach(run=>run.catch(()=>{}));
  const third=f.service.handleBoot(f.message('third'),f.sender);third.catch(()=>{});
  try{
    await reaches(()=>entered.size===2);
    for(const entry of f.snapshot().get('runs').get('@slot').preview.entries)assert.equal(entry.children.length,1);
    mains.script.resolve();mains.second.resolve();await Promise.all(runs);
    assert.equal(f.sourceCalls,2,'children retain both parent places');
    children.script.resolve();await childRuns.get('script');await third;
    assert.equal(f.sourceCalls,3,'only the first parent and its own child need settle');
    const entries=f.snapshot().get('runs').get('@slot').preview.entries;
    assert.equal(entries.length,1);assert.equal(entries[0].installedProgramId,'second');
    assert.equal(entries[0].children.length,1);
  }finally{
    [...Object.values(mains),...Object.values(children)].forEach(g=>g.resolve());
    await Promise.allSettled([...runs,...childRuns.values(),third]);
  }
});

test('a waiting manual barrier services earlier parent children but holds late independent resources',async()=>{
  const f=fixture();await f.install();await installAnother(f,'second');await installAnother(f,'later');
  const installed=await installAnother(f,'manual');
  const mains={script:deferred(),second:deferred()},child=deferred(),manual=deferred();let manualPrepared=false,children=0;
  f.completionGate=input=>{
    const row=f.rows().find(row=>row.managedUI?.worldId===input.worldId);
    return row?.source==='manual'?manual.promise:mains[row?.programId]?.promise;
  };
  f.frameExecute=async(input,authorize,dispatch)=>{
    await authorize();const pending=await dispatch(()=>{children++;return child.promise;});
    await pending.completion;return {state:'frame-authorized'};
  };
  const first=f.service.handleBoot(f.message(),f.sender),second=f.service.handleBoot(f.message('second'),f.sender);
  first.catch(()=>{});second.catch(()=>{});await reaches(()=>f.sourceCalls===2);
  const parent=f.rows().find(row=>row.tag==='page-execution-v1'&&row.programId==='script');
  f.afterCompilation=desired=>{if(desired.candidate.manifest.programId==='manual')manualPrepared=true;};
  const runManual=f.service.runInstalledPageProgram({programId:'manual',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:f.target},{documentId:'tool-document'});runManual.catch(()=>{});
  await reaches(()=>manualPrepared);
  const earlierChild=f.service.handleBoot(frameMessage(parent),f.sender);earlierChild.catch(()=>{});
  const later=f.service.handleBoot(f.message('later'),f.sender);later.catch(()=>{});
  let lateChild;
  try{
    await reaches(()=>children===1);
    mains.script.resolve();mains.second.resolve();await Promise.all([first,second]);
    assert.equal(f.sourceCalls,2);
    child.resolve();await earlierChild;await reaches(()=>f.sourceCalls===3);
    lateChild=f.service.handleBoot(frameMessage(parent),f.sender);lateChild.catch(()=>{});
    await new Promise(resolve=>setImmediate(resolve));assert.equal(children,1,'late child cannot borrow a completed parent across the barrier');
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.programId==='later'),false);
    manual.resolve();await runManual;await later;await lateChild;
    assert.equal(f.sourceCalls,4);assert.equal(children,2);
  }finally{
    [...Object.values(mains),child,manual].forEach(g=>g.resolve());
    await Promise.allSettled([first,second,earlierChild,runManual,later,lateChild].filter(Boolean));
  }
});

test('a late resource keeps FIFO position while its owner is read before a manual barrier',async()=>{
  const f=fixture();await f.install();const installed=await installAnother(f,'manual');
  await f.service.handleBoot(f.message(),f.sender);
  // Let the completed parent's scheduler lease leave before sending its late child.
  await new Promise(resolve=>setImmediate(resolve));
  const parent=f.rows().find(row=>row.tag==='page-execution-v1'),owner=deferred(),child=deferred();
  let ownerRead=false,childStarted=false,manualPrepared=false,pause=true;
  const transaction=f.storage.transaction;
  f.storage.transaction=(stores,mode,work)=>{
    let hold=false;
    return transaction(stores,mode,tx=>{
      const get=tx.get;tx.get=async(name,key)=>{
        const value=await get(name,key);
        if(pause&&mode==='readonly'&&key===parent.executionKey){pause=false;hold=true;ownerRead=true;}
        return value;
      };return work(tx);
    }).then(async value=>{if(hold)await owner.promise;return value;});
  };
  f.frameExecute=async(_input,authorize,dispatch)=>{
    await authorize();const pending=await dispatch(()=>{childStarted=true;return child.promise;});
    await pending.completion;return {state:'frame-authorized'};
  };
  const late=f.service.handleBoot(frameMessage(parent),f.sender);late.catch(()=>{});
  await reaches(()=>ownerRead);
  f.afterCompilation=()=>{manualPrepared=true;};
  const manual=f.service.runInstalledPageProgram({programId:'manual',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:f.target},{documentId:'tool-document'});manual.catch(()=>{});
  try{
    await reaches(()=>manualPrepared);
    assert.equal(f.sourceCalls,1,'manual cannot overtake an earlier child whose owner lookup is pending');
    owner.resolve();await reaches(()=>childStarted);
    assert.equal(f.sourceCalls,1,'manual waits for the independent child lease');
    child.resolve();await late;await manual;assert.equal(f.sourceCalls,2);
  }finally{owner.resolve();child.resolve();await Promise.allSettled([late,manual]);}
});

test('a same-document unknown fences a prepared sibling before its native dispatch',async()=>{
  const f=fixture();await f.install();await installAnother(f,'second');
  const fail=deferred(),resume=deferred();let secondReady=false;
  f.completionGate=async input=>{
    if(executionProgram(f,input)==='script'){await fail.promise;throw Error('lost first receipt');}
  };
  // Hold the sibling immediately before the real final ordered dispatch,
  // leaving all production authorization and exact-CAS checks in place.
  const originalTransaction=f.storage.transaction;
  f.storage.transaction=(stores,mode,work)=>originalTransaction(stores,mode,async tx=>{
    const put=tx.put;tx.put=async(name,value,key)=>{
      await put(name,value,key);
      if(name==='frameworkKV'&&value?.tag==='page-execution-v1'&&value.programId==='second'&&value.managedUI&&value.state==='prepared'){
        secondReady=true;await resume.promise;
      }
    };return work(tx);
  });
  const first=f.service.handleBoot(f.message(),f.sender);first.catch(()=>{});
  await reaches(()=>f.sourceCalls===1);
  const second=f.service.handleBoot(f.message('second'),f.sender);second.catch(()=>{});
  try{
    await reaches(()=>secondReady);fail.resolve();
    await reaches(()=>{try{f.admission.assertDispatch();return false;}catch{return true;}});
    assert.equal(f.sourceCalls,1,'unknown is fenced before its durable transaction can run');
    resume.resolve();await fails(()=>first,'E_EFFECT_UNKNOWN');await fails(()=>second,'E_OWNER');
    assert.equal(f.sourceCalls,1);
    assert.equal(f.rows().find(row=>row.tag==='page-execution-v1'&&row.programId==='second').state,'failed');
    assert.equal(f.snapshot().get('runs').get('@slot').preview.entries.length,1);
  }finally{fail.resolve();resume.resolve();await Promise.allSettled([first,second]);}
});

test('a waiting manual Run prevents later automatic documents from overtaking it',async()=>{
  const f=fixture(),installed=await f.install(),pages=documents(f);
  let finishFirst,finishManual;
  const gates=[new Promise(resolve=>finishFirst=resolve),new Promise(resolve=>finishManual=resolve)];
  f.completionGate=input=>gates[input.target.tabId-1];
  const first=f.service.handleBoot(f.message(),pages[0].sender);first.catch(()=>{});
  await reaches(()=>f.sourceCalls===1);
  let manualPrepared=false;f.afterCompilation=()=>{manualPrepared=true;};
  const manual=f.service.runInstalledPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:pages[1].target},{documentId:'tool-document'});manual.catch(()=>{});
  let later;
  try{
    await reaches(()=>manualPrepared);
    later=f.service.handleBoot(f.message(),pages[2].sender);later.catch(()=>{});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(f.sourceCalls,1);
    finishFirst();await first;
    await reaches(()=>f.sourceCalls===2);
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.tabId===3),false);
    finishManual();await manual;await later;
    assert.equal(f.sourceCalls,3);
  }finally{finishFirst();finishManual();await Promise.allSettled([first,manual,later].filter(Boolean));}
});
test('rotation preserves multiple same-document waiters and the following manual barrier',async()=>{
  const f=fixture();await f.install();
  for(const id of ['waiting','later','manual'])await installAnother(f,id);
  const pages=documents(f,5),installed=f.installation('manual');
  let finishFirst,finishSecond,finishManual,manualPrepared=false;
  const gates=[new Promise(resolve=>finishFirst=resolve),new Promise(resolve=>finishSecond=resolve),
    undefined,new Promise(resolve=>finishManual=resolve)];
  f.completionGate=input=>gates[input.target.tabId-1];
  const first=f.service.handleBoot(f.message(),pages[0].sender),second=f.service.handleBoot(f.message(),pages[1].sender);
  first.catch(()=>{});second.catch(()=>{});await reaches(()=>f.sourceCalls===2);
  const repeat=f.service.handleBoot(f.message('waiting'),pages[0].sender),
    repeat2=f.service.handleBoot(f.message('later'),pages[0].sender),third=f.service.handleBoot(f.message(),pages[2].sender);
  for(const run of [repeat,repeat2,third])run.catch(()=>{});
  f.afterCompilation=desired=>{if(desired.candidate.manifest.programId==='manual')manualPrepared=true;};
  const manual=f.service.runInstalledPageProgram({programId:'manual',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:pages[3].target},{documentId:'tool-document'});manual.catch(()=>{});
  await reaches(()=>manualPrepared);
  const after=f.service.handleBoot(f.message(),pages[4].sender);after.catch(()=>{});
  try{
    finishFirst();await third;await repeat;await repeat2;
    assert.equal(f.injections.filter(row=>row.stage==='source')[2].target.tabId,3);
    assert.deepEqual(f.rows().filter(row=>row.tag==='page-execution-v1'&&row.tabId===1).sort((a,b)=>a.createdAt-b.createdAt)
      .map(row=>row.programId),['script','waiting','later']);
    assert.equal(f.sourceCalls,5,'manual and later automatic document remain behind the active second document');
    finishSecond();await second;await reaches(()=>f.sourceCalls===6);
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.tabId===5),false);
    finishManual();await manual;await after;assert.equal(f.sourceCalls,7);
  }finally{finishFirst();finishSecond();finishManual();await Promise.allSettled([first,second,repeat,repeat2,third,manual,after]);}
});
test('invocation compilation overlaps an earlier main without reserving another slot',async()=>{
  const f=fixture();await f.install();await installAnother(f,'waiting');await installAnother(f,'blocker');
  let finish,compiled=false;f.completionGate=new Promise(resolve=>finish=resolve);
  const first=f.service.handleBoot(f.message(),{...f.sender});first.catch(()=>{});
  await reaches(()=>f.sourceCalls===1);
  const blocker=f.service.handleBoot(f.message('blocker'),{...f.sender});blocker.catch(()=>{});
  await reaches(()=>f.sourceCalls===2);
  f.afterCompilation=desired=>{if(desired.candidate.manifest.programId==='waiting')compiled=true;};
  const waiting=f.service.handleBoot(f.message('waiting'),{...f.sender});waiting.catch(()=>{});
  try{
    await reaches(()=>compiled);
    assert.equal(f.sourceCalls,2);
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.programId==='waiting'),false);
    assert.equal(f.snapshot().get('runs').get('@slot').preview.entries[0].installedProgramId,'script');
  }finally{finish();await Promise.allSettled([first,blocker,waiting]);}
  await waiting;
  assert.equal(f.sourceCalls,3);
  assert.ok(f.installation('waiting').lastExecution.result.startupTimings.invocationPreparationMs>=0);
});

test('prepared compiler handles are invocation-local, one-shot and reject changed bytes',async()=>{
  const f=fixture();await f.install();
  const material=await f.dependencies.readStoredPageCandidate('tool:test','script',1);
  const before=f.snapshot(),injections=f.injections.length;
  const handle=await f.previewExecutor.prepareInstalled(material);
  assert.deepEqual(f.snapshot(),before,'preparation has no Authority or execution writes');
  assert.equal(f.injections.length,injections,'preparation has no native side effects');
  const input={...material,preparation:handle,target:f.target,installation:f.installation()};
  let checks=0;
  const authorize=async()=>{checks++;throw new FoundationError('E_PERMISSION','revoked');};
  await fails(()=>f.previewExecutor.executeInstalled(input,authorize,()=>{}),'E_PERMISSION');
  await fails(()=>f.previewExecutor.executeInstalled(input,authorize,()=>{}),'E_SOURCE_HASH');
  assert.equal(checks,1,'a consumed handle cannot reach authorization again');
  for(const change of ['source','dependency']){
    const preparation=await f.previewExecutor.prepareInstalled(material),changed=structuredClone(material);
    if(change==='source')changed.candidate.sourceUtf8+='\n// changed';
    else changed.resolution.entries.push({order:0,url:'https://example.com/other.js',world:'USER_SCRIPT',sha256:'a'.repeat(64)});
    await fails(()=>f.previewExecutor.executeInstalled({...input,...changed,preparation},authorize,()=>{}),'E_SOURCE_HASH');
  }
  assert.equal(checks,1);assert.deepEqual(f.snapshot(),before);
  assert.equal(f.injections.length,injections);
});

test('a compiler preparation failure releases its permit without reserving execution',async()=>{
  const f=fixture();await f.install();await installAnother(f,'later');
  f.afterCompilation=desired=>{
    if(desired.candidate.manifest.programId==='script')throw new FoundationError('E_SOURCE_HASH','failed preparation');
  };
  await fails(()=>f.service.handleBoot(f.message(),{...f.sender}),'E_SOURCE_HASH');
  assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'),false);
  assert.equal(f.snapshot().get('runs').get('@slot')?.preview,undefined);
  assert.equal((await f.service.handleBoot(f.message('later'),{...f.sender})).state,'completed');
  assert.equal(f.sourceCalls,1);
});

test('slow pure preparation cannot block a different document or claim the shared slot',async()=>{
  const f=fixture();await f.install();await installAnother(f,'ready');
  const pages=documents(f,2);
  const read=f.dependencies.readStoredPageCandidate;let entered=false,release;
  const gate=new Promise(resolve=>release=resolve);
  f.dependencies.readStoredPageCandidate=async(...args)=>{
    if(args[1]==='script'){entered=true;await gate;}
    return read(...args);
  };
  const slow=f.service.handleBoot(f.message(),{...f.sender});slow.catch(()=>{});
  let ready;
  try{
    await reaches(()=>entered);
    ready=f.service.handleBoot(f.message('ready'),pages[1].sender);ready.catch(()=>{});
    await reaches(()=>f.rows().some(row=>row.tag==='page-execution-v1'&&row.programId==='ready'&&row.state==='completed'));
    assert.equal(f.sourceCalls,1);
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.programId==='script'),false,
      'preparing code cannot reserve execution or a world');
  }finally{release();await Promise.allSettled([slow,ready].filter(Boolean));}
  assert.equal(f.sourceCalls,2);
});

test('two blocked pure preparations do not occupy both parent execution leases',async()=>{
  const f=fixture();await f.install();for(const id of ['blocked','ready'])await installAnother(f,id);
  const pages=documents(f,3),read=f.dependencies.readStoredPageCandidate,entered=new Set();
  let release;const gate=new Promise(resolve=>release=resolve);
  f.dependencies.readStoredPageCandidate=async(...args)=>{
    if(args[1]!=='ready'){entered.add(args[1]);await gate;}
    return read(...args);
  };
  const slow=[f.service.handleBoot(f.message(),pages[0].sender),f.service.handleBoot(f.message('blocked'),pages[1].sender)];
  slow.forEach(p=>p.catch(()=>{}));let ready;
  try{
    await reaches(()=>entered.size===2);
    ready=f.service.handleBoot(f.message('ready'),pages[2].sender);ready.catch(()=>{});
    await reaches(()=>f.rows().some(row=>row.tag==='page-execution-v1'&&row.programId==='ready'&&row.state==='completed'));
    assert.equal(f.sourceCalls,1,'only the prepared independent program may enter execution');
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.programId!=='ready'),false);
  }finally{release();await Promise.allSettled([...slow,ready].filter(Boolean));}
});

test('prepared duplicate cannot overtake an earlier same-owner preparation',async()=>{
  const f=fixture();await f.install();await installAnother(f,'ready');
  const pages=documents(f,2),read=f.dependencies.readStoredPageCandidate;
  let release,entered=false,firstRead=true,duplicatePrepared=false;const gate=new Promise(resolve=>release=resolve);
  f.afterCompilation=desired=>{if(desired.candidate.manifest.programId==='script')duplicatePrepared=true;};
  f.dependencies.readStoredPageCandidate=async(...args)=>{
    if(args[1]==='script'&&firstRead){firstRead=false;entered=true;await gate;}
    return read(...args);
  };
  const first=f.service.handleBoot(f.message(),pages[0].sender);first.catch(()=>{});
  let duplicate,independent;
  try{
    await reaches(()=>entered);
    duplicate=f.service.handleBoot(f.message(),pages[0].sender);duplicate.catch(()=>{});
    independent=f.service.handleBoot(f.message('ready'),pages[1].sender);independent.catch(()=>{});
    await reaches(()=>duplicatePrepared);
    await independent;
    assert.equal(f.sourceCalls,1);assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.tabId===1),false);
  }finally{release();await Promise.allSettled([first,duplicate,independent].filter(Boolean));}
  await first;await fails(()=>duplicate,'E_REQUEST_CONFLICT');assert.equal(f.sourceCalls,2);
});

test('unprepared manual Run remains a barrier to later ready automatic work',async()=>{
  const f=fixture();await f.install();for(const id of ['manual','ready'])await installAnother(f,id);
  const pages=documents(f,3),installed=f.installation('manual'),read=f.dependencies.readStoredPageCandidate,entered=new Set();
  let release,laterPrepared=false;const gate=new Promise(resolve=>release=resolve);
  f.dependencies.readStoredPageCandidate=async(...args)=>{
    if(args[1]!=='ready'){entered.add(args[1]);await gate;}
    return read(...args);
  };
  f.afterCompilation=desired=>{if(desired.candidate.manifest.programId==='ready')laterPrepared=true;};
  const first=f.service.handleBoot(f.message(),pages[0].sender);first.catch(()=>{});
  let manual,later;
  try{
    await reaches(()=>entered.has('script'));
    manual=f.service.runInstalledPageProgram({programId:'manual',manifestHash:installed.manifestHash,
      installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
      target:pages[1].target},{documentId:'tool-document'});manual.catch(()=>{});
    await reaches(()=>entered.has('manual'));
    later=f.service.handleBoot(f.message('ready'),pages[2].sender);later.catch(()=>{});
    await reaches(()=>laterPrepared);await new Promise(resolve=>setImmediate(resolve));
    assert.equal(f.sourceCalls,0,'a manual FIFO barrier applies even before it consumes an execution lease');
  }finally{release();await Promise.allSettled([first,manual,later].filter(Boolean));}
  assert.deepEqual(f.injections.filter(row=>row.stage==='source').map(row=>row.target.tabId),[1,2,3]);
});

test('pure preparation is bounded to four and holds no execution slot',async()=>{
  const f=fixture(),ids=['script','b','c','d','e','f'];await f.install();
  for(const id of ids.slice(1))await installAnother(f,id);
  const read=f.dependencies.readStoredPageCandidate,entered=new Set();let release;
  const gate=new Promise(resolve=>release=resolve);
  f.dependencies.readStoredPageCandidate=async(...args)=>{
    entered.add(args[1]);await gate;return read(...args);
  };
  const running=ids.map(id=>f.service.handleBoot(f.message(id),{...f.sender}));
  running.forEach(promise=>promise.catch(()=>{}));
  try{
    await reaches(()=>entered.size===4);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(entered.size,4);assert.equal(f.sourceCalls,0);
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'),false);
    assert.equal(f.snapshot().get('runs').get('@slot')?.preview,undefined);
  }finally{release();}
  await Promise.all(running);
  assert.equal(f.sourceCalls,6);
  for(const row of f.rows().filter(row=>row.tag==='page-execution-v1'))
    assert.ok(row.result.startupTimings.preflightQueueMs>=0);
});

for(const change of ['disabled','document','native descriptor','proof','candidate'])
test('a prepared invocation rechecks '+change+' after waiting for an executing program',async()=>{
  const f=fixture();await f.install();
  for(const id of ['blocker','waiting','gate-b','gate-c','gate-d','sentinel'])await installAnother(f,id);
  let finish,releasePreparation;const entered=new Set();
  f.completionGate=new Promise(resolve=>finish=resolve);
  const first=f.service.handleBoot(f.message(),{...f.sender});first.catch(()=>{});
  await reaches(()=>f.sourceCalls===1);
  const blocker=f.service.handleBoot(f.message('blocker'),{...f.sender});blocker.catch(()=>{});
  await reaches(()=>f.sourceCalls===2);
  const read=f.dependencies.readStoredPageCandidate,gate=new Promise(resolve=>releasePreparation=resolve);
  f.dependencies.readStoredPageCandidate=async(...args)=>{
    if(args[1].startsWith('gate-')||args[1]==='sentinel'){entered.add(args[1]);await gate;}
    return read(...args);
  };
  const second=f.service.handleBoot(f.message('waiting'),{...f.sender});second.catch(()=>{});
  const held=['gate-b','gate-c','gate-d','sentinel'].map(id=>f.service.handleBoot(f.message(id),{...f.sender}));
  held.forEach(promise=>promise.catch(()=>{}));
  try{
    // Three blocked preparations consume three permits. The sentinel can
    // enter the fourth only after 'waiting' has finished its preparation.
    await reaches(()=>entered.size===4);
    assert.equal(f.sourceCalls,2,'preparation must not exceed the two executing parents');
    const row=f.installation('waiting');
    if(change==='disabled')await f.service.setInstalledPageEnabled({programId:row.programId,
      manifestHash:row.manifestHash,installationId:row.authorization.installationId,
      expectedGeneration:row.authorization.generation,enabled:false},{});
    if(change==='document')f.framesGone=true;
    if(change==='native descriptor')f.native.get(row.nativeId).matches=['https://other.example/*'];
    if(change==='proof'||change==='candidate')await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
      const kind=change==='proof'?'verification':'candidate',key= 'page-'+kind+':'+canonical(['tool:test','waiting',1]);
      const value=await tx.get('frameworkKV',key);
      if(change==='proof'){value.receipt.documentId='another-preview';value.receiptHash=await digest(value.receipt);}
      else value.sourceUtf8+='\n// altered after preparation';
      await tx.put('frameworkKV',value,key);
    });
    finish();await Promise.allSettled([first,blocker]);
    await assert.rejects(second);
    assert.equal(f.sourceCalls,2);
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'&&row.programId==='waiting'),false);
  }finally{finish();releasePreparation();await Promise.allSettled([first,blocker,second,...held]);}
});

test('queued boot snapshots its message and native sender before preparation',async()=>{
  const f=fixture();await f.install();
  const message=f.message(),sender=structuredClone(f.sender);
  const running=f.service.handleBoot(message,sender);
  message.token='changed';sender.documentId='changed';sender.tab.id=99;
  assert.equal((await running).state,'completed');assert.equal(f.sourceCalls,1);
});

test('warm pure registration facts reuse rules but still read fresh source and proof',async()=>{
  const f=fixture();await f.install();
  await f.service.handleBoot(f.message(),{...f.sender});
  assert.equal(f.installation().lastExecution.result.startupTimings.registrationCacheHit,1);
  f.navigate('second-document');
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const key='page-verification:'+canonical(['tool:test','script',1]),value=await tx.get('frameworkKV',key);
    value.receipt.documentId='another-valid-preview';value.receiptHash=await digest(value.receipt);
    await tx.put('frameworkKV',value,key);
  });
  await f.service.handleBoot(f.message(),{...f.sender});
  assert.equal(f.installation().lastExecution.result.startupTimings.registrationCacheHit,0,
    'a changed valid proof must be fully compiled again');
  f.navigate('third-document');
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const key='page-candidate:'+canonical(['tool:test','script',1]),value=await tx.get('frameworkKV',key);
    value.sourceUtf8+='\n// changed under the old hash';await tx.put('frameworkKV',value,key);
  });
  await assert.rejects(f.service.handleBoot(f.message(),{...f.sender}));
  assert.equal(f.sourceCalls,2);
});

test('fresh candidate and packaged builtin reads overlap without allowing an unverified dispatch',async()=>{
  const f=fixture();await f.install();
  const read=f.dependencies.readStoredPageCandidate;
  let release,sourceEntered=false,builtinEntered=false;
  const gate=new Promise(resolve=>release=resolve);
  f.dependencies.readStoredPageCandidate=async(...args)=>{sourceEntered=true;await gate;return read(...args);};
  f.readBuiltin=async()=>{builtinEntered=true;return {...f.builtinSource,abi:'future-runtime'};};
  const running=f.service.handleBoot(f.message(),f.sender);running.catch(()=>{});
  try{
    await reaches(()=>sourceEntered);
    await reaches(()=>builtinEntered);
    assert.equal(f.sourceCalls,0,'parallel immutable reads do not authorize execution');
  }finally{release();}
  await fails(()=>running,'E_BUILTIN_VERSION_UNAVAILABLE');
  assert.equal(f.sourceCalls,0,'a changed builtin must still reject after both fresh reads');
});

test('a failed parallel builtin read waits for its candidate read before releasing preparation',async()=>{
  const f=fixture();await f.install();
  const read=f.dependencies.readStoredPageCandidate;
  let release,sourceEntered=false,builtinEntered=false,settled=false;
  const gate=new Promise(resolve=>release=resolve),error=new FoundationError('E_BUILTIN_RESOURCE','unavailable');
  f.dependencies.readStoredPageCandidate=async(...args)=>{sourceEntered=true;await gate;return read(...args);};
  f.readBuiltin=async()=>{builtinEntered=true;throw error;};
  const running=f.service.handleBoot(f.message(),f.sender);
  running.then(()=>{settled=true;},()=>{settled=true;});
  try{
    await reaches(()=>sourceEntered&&builtinEntered);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(settled,false,'a failed sibling must not release a still-pending read');
  }finally{release();}
  await fails(()=>running,'E_BUILTIN_RESOURCE');assert.equal(f.sourceCalls,0);
});

test('the ninth pure registration fact evicts the oldest and recompiles safely',async()=>{
  const f=fixture();await f.install();
  for(let n=1;n<=8;n++)await installAnother(f,'other-'+n);
  await f.service.handleBoot(f.message(),{...f.sender});
  assert.equal(f.installation().lastExecution.result.startupTimings.registrationCacheHit,0);
  assert.equal(f.sourceCalls,1);
});

test('simultaneously prepared duplicates still dispatch one source in the document',async()=>{
  const f=fixture();await f.install();
  const results=await Promise.allSettled(Array.from({length:3},()=>f.service.handleBoot(f.message(),{...f.sender})));
  assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
  for(const result of results.filter(result=>result.status==='rejected'))assert.equal(result.reason.code,'E_REQUEST_CONFLICT');
  assert.equal(f.sourceCalls,1);
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,1);
});

test('a prepared different program cannot bypass an unknown source effect',async()=>{
  const f=fixture();await f.install();await installAnother(f,'waiting');
  f.executionError={code:'E_EFFECT_UNKNOWN',message:'lost native reply'};
  await fails(()=>f.service.handleBoot(f.message(),{...f.sender}),'E_EFFECT_UNKNOWN');
  f.executionError=null;
  await fails(()=>f.service.handleBoot(f.message('waiting'),{...f.sender}),'E_OWNER');
  assert.equal(f.sourceCalls,1);
  assert.equal(f.snapshot().get('runs').get('@slot').preview.entries[0].installedProgramId,'script');
});

test('a failed preparation joins execution order through suspension and lets later work continue',async()=>{
  const f=fixture();await f.install();await installAnother(f,'blocker');await installAnother(f,'bad');await installAnother(f,'later');
  let finish,failedRead=false;f.completionGate=new Promise(resolve=>finish=resolve);
  const first=f.service.handleBoot(f.message(),{...f.sender});first.catch(()=>{});
  await reaches(()=>f.sourceCalls===1);
  const blocker=f.service.handleBoot(f.message('blocker'),{...f.sender});blocker.catch(()=>{});
  await reaches(()=>f.sourceCalls===2);
  const read=f.dependencies.readStoredPageCandidate;
  f.dependencies.readStoredPageCandidate=async(...args)=>{
    if(args[1]==='bad'){failedRead=true;throw new FoundationError('E_PAGE_ENVIRONMENT','changed frozen asset');}
    return read(...args);
  };
  const bad=f.service.handleBoot(f.message('bad'),{...f.sender});bad.catch(()=>{});
  try{
    await reaches(()=>failedRead);
    await f.storage.transaction(['frameworkKV'],'readonly',tx=>tx.get('frameworkKV','barrier'));
    assert.equal(f.installation('bad').authorization.status,'active',
      'suspension must wait for the already executing program');
  }finally{finish();await Promise.allSettled([first,blocker]);}
  await fails(()=>bad,'E_PAGE_ENVIRONMENT');
  assert.equal(f.installation('bad').authorization.status,'suspended');
  assert.equal((await f.service.handleBoot(f.message('later'),{...f.sender})).state,'completed');
  assert.equal(f.sourceCalls,3);
});

for(const scenario of ['registered','unavailable','missing','unrelated registration','disabled','disabled unavailable','disabled read throws','disabled stale registration'])
test('R343 list readback is live and read-only: '+scenario,async()=>{
  const f=fixture(),installed=await f.install(),native=structuredClone(f.native.get(installed.nativeId));
  if(scenario.startsWith('disabled'))await f.service.setInstalledPageEnabled({programId:'script',
    manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,enabled:false},{});
  if(scenario==='unavailable'||scenario==='disabled unavailable')f.access=false;
  if(scenario==='missing'||scenario==='unrelated registration')f.native.delete(installed.nativeId);
  if(scenario==='unrelated registration')f.native.set('another-program',{id:'another-program'});
  if(scenario==='disabled read throws')f.api.userScripts.getScripts=async()=>{f.nativeReads++;throw Error('readback failed');};
  if(scenario==='disabled stale registration')f.native.set(installed.nativeId,native);
  f.storedCandidateReads=0;
  const before={db:f.snapshot(),native:structuredClone(f.native),worlds:structuredClone(f.worlds),
    writes:f.writes.length,register:f.registerCalls,unregister:f.unregisterCalls,execute:f.executeCalls,
    preview:f.previewCalls,permissions:structuredClone(f.permissionRequests),candidates:f.storedCandidateReads};
  const reads=f.nativeReads,result=await f.service.listPagePrograms({},{}),row=result.installed[0];
  const blocked=['unavailable','missing','unrelated registration','disabled unavailable','disabled read throws','disabled stale registration'].includes(scenario);
  assert.equal(row.nativeState,blocked?'blocked':scenario.startsWith('disabled')?'disabled':'registered');
  assert.equal(row.error?.code,scenario.endsWith('unavailable')?'E_USER_SCRIPTS_UNAVAILABLE':
    scenario==='disabled read throws'?'E_USER_SCRIPTS_NATIVE':blocked?'E_PAGE_INSTALLATION':undefined);
  assert.equal(row.ready,scenario==='registered');
  assert.equal(f.storedCandidateReads,0,'list never loads frozen source/dependency material');
  assert.deepEqual(result.catalog[0].installed,row,'both library consumers must receive the same observed installation');
  assert.equal(row.enabled,!scenario.startsWith('disabled'));
  assert.deepEqual(row.authorization,f.installation().authorization,'observation must not restore or rotate a grant');
  assert.equal(f.nativeReads,reads+(f.access?1:0),'list observes registrations once when Chrome exposes the API');
  assert.deepEqual({db:f.snapshot(),native:f.native,worlds:f.worlds,writes:f.writes.length,
    register:f.registerCalls,unregister:f.unregisterCalls,execute:f.executeCalls,preview:f.previewCalls,
    permissions:f.permissionRequests,candidates:f.storedCandidateReads},before,
  'list cannot persist, mutate native registration, execute, verify, request permission or update source/locks');
});

test('R343 native registration cannot promote a suspended installation during list readback',async()=>{
  const f=fixture(),installed=await f.install(),native=structuredClone(f.native.get(installed.nativeId));
  f.granted=false;await f.service.revokePermissions({origins:['https://example.com/*']});
  f.granted=true;f.native.set(installed.nativeId,native);
  const before=f.snapshot(),writes=f.writes.length,registrations=f.registerCalls;
  const result=await f.service.listPagePrograms({},{});
  assert.equal(result.installed[0].nativeState,'blocked');
  assert.equal(result.installed[0].authorization.status,'suspended');
  assert.equal(result.installed[0].error.code,'E_PERMISSION');
  assert.deepEqual(f.snapshot(),before);assert.equal(f.writes.length,writes);
  assert.equal(f.registerCalls,registrations);assert.equal(f.executeCalls,0);
  assert.deepEqual(f.permissionRequests,[]);
});

for(const change of ['disable','host revocation'])
test('R343 list readback rechecks current authority after delayed native observation: '+change,{timeout:3000},async t=>{
  const f=fixture(),installed=await f.install();let entered,release,held=false;
  const arrived=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve);
  t.after(()=>release());
  const getScripts=f.api.userScripts.getScripts;
  f.api.userScripts.getScripts=async filter=>{
    const rows=await getScripts(filter);
    if(!held){held=true;entered();await gate;}
    return rows;
  };
  const listing=f.service.listPagePrograms({},{});
  await Promise.race([arrived,listing.then(()=>assert.fail('list returned without observing native registration'))]);
  if(change==='disable')await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,enabled:false},{});
  else await f.storage.transaction(['commandJournal'],'readwrite',async tx=>{
    const host=await tx.get('commandJournal','host:host');
    await tx.put('commandJournal',{...host,revoked:true},'host:host');
  });
  const before=f.snapshot(),writes=f.writes.length;release();
  if(change==='disable'){
    const result=await listing;
    assert.equal(result.installed[0].enabled,false);
    // The delayed native snapshot still contains the pre-disable bootstrap.
    assert.equal(result.installed[0].nativeState,'blocked');
    assert.equal(result.installed[0].error.code,'E_PAGE_INSTALLATION');
  }else await assert.rejects(listing,{code:'E_OWNER'});
  assert.deepEqual(f.snapshot(),before);assert.equal(f.writes.length,writes);
  assert.equal(f.executeCalls,0);assert.deepEqual(f.permissionRequests,[]);
});

test('installed resources follow same-document history within the approved path',async()=>{
  const f=fixture();
  f.target.expectedUrl='https://example.com/app/start';f.sender.url=f.target.expectedUrl;
  const candidate=await f.prepare('document-idle',{site:'https://example.com/app/*'});
  await f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  await f.service.handleBoot(f.message(),f.sender);
  const execution=f.rows().find(row=>row.tag==='page-execution-v1');
  const message={protocol:PAGE_BOOT_PROTOCOL,action:'page-frame',executionKey:execution.executionKey,
    receiptNonce:execution.receiptNonce,operation:'execute',requestId:crypto.randomUUID(),
    resourceId:'renderer',url:'about:blank',portToken:'unused',data:{}};
  // Chrome retains the injection URL in MessageSender after history.pushState.
  f.target.expectedUrl='https://example.com/app/conversation';
  assert.equal((await f.service.handleBoot(message,f.sender)).state,'frame-authorized');
  f.target.expectedUrl='https://example.com/outside';
  await fails(()=>f.service.handleBoot({...message,requestId:crypto.randomUUID()},f.sender),'E_DOCUMENT_STALE');
});

test('installed Page name uses the original registry and survives disabled upgrade and restart',async()=>{
  const f=fixture(),candidate=await f.prepare();
  const installed=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null,title:' 表单助手 '},{});
  assert.equal(installed.title,'表单助手');
  const disabled=await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    enabled:false,expectedGeneration:installed.authorization.generation},{});
  const next=await f.prepare('document-idle',{revision:2});
  await f.service.installPageProgram({programId:'script',revision:2,manifestHash:next.manifestHash,
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:disabled.authorization.generation},{});
  f.restart();await f.service.reconcile();
  const state=await f.service.listPagePrograms({},{});
  assert.equal(state.installed[0].title,'表单助手');
  assert.equal(state.installed[0].enabled,false);
  assert.equal(state.installed[0].nativeState,'disabled');
  assert.equal(state.catalog.find(row=>row.revision===2).entryFormat,'async-main');
  const registrations=f.registerCalls;
  await assert.rejects(()=>f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:next.manifestHash,expectedInstalledManifestHash:next.manifestHash,title:' '.repeat(101)},{}),{code:'E_SCHEMA'});
  assert.equal(f.registerCalls,registrations,'invalid presentation input cannot change native registration');
});

test('R24.1 installed boot refuses an excluded SPA URL even with the old document bootstrap marker',async()=>{
  const f=fixture();
  const sourceUtf8=['// ==UserScript==','// @match https://example.com/*',
    '// @exclude-match https://example.com/private/*','// @noframes',
    '// @run-at document-idle','// ==/UserScript==',
    'async function main(){return 42;}'].join('\n');
  const candidate=await f.prepare('document-idle',{sourceUtf8});
  await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  f.target.expectedUrl='https://example.com/private/secret';
  f.sender.url=f.target.expectedUrl;
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_PERMISSION');
  assert.equal(f.executeCalls,0);
});

test('twenty installed automatic documents reuse one durable program authorization without any permission request',async()=>{
  const f=fixture(),installed=await f.install(),grant=structuredClone(installed.authorization);
  for(let n=1;n<=20;n++){
    f.navigate('automatic-document-'+n);
    assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  }
  const executions=f.rows().filter(row=>row.tag==='page-execution-v1');
  assert.equal(executions.length,20);assert.equal(f.executeCalls,20);assert.equal(f.permissionRequests.length,0);
  assert.equal(new Set(executions.map(row=>row.documentId)).size,20);
  assert.ok(executions.every(row=>row.installationId===grant.installationId&&row.grantGeneration===grant.generation));
  f.restart();await f.service.reconcile();assert.deepEqual(f.installation().authorization,grant);
  f.session='second-browser';f.native.clear();f.restart();await f.service.reconcile();
  assert.deepEqual(f.installation().authorization,grant);assert.equal(f.executeCalls,20);
  f.navigate('new-browser-document');
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(f.executeCalls,21);assert.equal(f.permissionRequests.length,0);
});

test('old library ABI, catalog or jQuery receipts cannot approve a changed environment; a reverified version reuses the grant',async t=>{
  const jqueryCode=await readFile('src/libs/vendor/jquery/3.7.1/jquery.min.js','utf8');
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url,'chrome-extension://test/'+JQUERY_371.path);
    return {ok:true,text:async()=>jqueryCode};
  });
  const sourceUtf8='// @opendesk-lib jquery\nasync function main(){return typeof jQuery;}';
  for(const mismatch of ['missing','different','old-abi','malformed-catalog']){
    const f=fixture();f.packagedJquerySha256=JQUERY_371.sha256;
    const candidate=await f.prepare('document-idle',{sourceUtf8});
    const installed=await f.service.installPageProgram({programId:'script',revision:1,
      manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{}),oldBoot=f.message();
    const proofKey='page-verification:'+canonical(['tool:test','script',1]);
    const oldProof=structuredClone(f.rows().find(row=>row.tag==='page-verification-v1'));
    if(mismatch==='missing')delete oldProof.receipt.packagedJquerySha256;
    else if(mismatch==='different')oldProof.receipt.packagedJquerySha256='0'.repeat(64);
    else if(mismatch==='old-abi')oldProof.receipt.builtinAbi='opendesk-builtins.v1';
    else oldProof.receipt.builtinCatalogSha256='not-a-sha';
    // This is a self-consistent historical receipt, not a broken receipt hash.
    oldProof.receiptHash=await digest(oldProof.receipt);
    await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',oldProof,proofKey));
    await fails(()=>f.service.verifyPageCandidate({programId:'script',revision:1,target:f.target},{}),'E_PAGE_ENVIRONMENT');
    assert.equal(f.previewCalls,1,'an old fixed receipt is neither overwritten nor silently re-executed');
    await fails(()=>f.service.makePageAvailable({programId:'script',revision:1,manifestHash:candidate.manifestHash},{}),'E_PAGE_ENVIRONMENT');
    await fails(()=>f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,
      expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation},{}),'E_PAGE_ENVIRONMENT');
    await fails(()=>f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
      expectedGeneration:installed.authorization.generation,enabled:true},{}),'E_PAGE_ENVIRONMENT');
    if(mismatch==='missing'){f.restart();await f.service.reconcile();}
    else await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PAGE_ENVIRONMENT');
    const suspended=structuredClone(f.installation());
    assert.equal(suspended.authorization.status,'suspended');assert.notEqual(suspended.token,oldBoot.token);
    assert.equal(suspended.authorization.generation,installed.authorization.generation+1);
    assert.equal(f.native.size,0);assert.equal(f.executeCalls,0);
    assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,0);
    f.restart();await f.service.reconcile();
    assert.deepEqual(f.installation().authorization,suspended.authorization);
    await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PERMISSION');
    const next=await f.prepare('document-idle',{revision:2,sourceUtf8});
    assert.equal(f.installation().authorization.status,'suspended','Verify/Available cannot reactivate the old installation');
    const restored=await f.service.installPageProgram({programId:'script',revision:2,manifestHash:next.manifestHash,
      expectedInstalledManifestHash:suspended.manifestHash,expectedGeneration:suspended.authorization.generation},{});
    assert.equal(restored.authorization.installationId,installed.authorization.installationId);
    assert.equal(restored.authorization.approvedAt,installed.authorization.approvedAt);
    assert.equal(restored.authorization.status,'active');
    assert.deepEqual(f.rows().find(row=>row.tag==='page-verification-v1'&&row.revision===1),oldProof);
    await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PERMISSION');
    assert.equal(f.executeCalls,0,'installation does not replay a previous document');
    assert.equal(f.permissionRequests.length,0);
  }
});

test('new jQuery verification cannot persist a receipt without the trusted compiled environment hash',async()=>{
  for(const value of [undefined,'0'.repeat(64)]){
    const f=fixture();f.packagedJquerySha256=value;
    await fails(()=>f.prepare('document-idle',{
      sourceUtf8:'// @opendesk-lib jquery\nasync function main(){return 1;}'}),'E_PAGE_ENVIRONMENT');
    assert.equal(f.rows().filter(row=>row.tag==='page-verification-v1').length,0);
    assert.equal(f.installation(),undefined);assert.equal(f.permissionRequests.length,0);
  }
});

test('preview environment evidence comes from verified compiler bytes, not UI fields or user return values',async t=>{
  const jqueryCode=await readFile('src/libs/vendor/jquery/3.7.1/jquery.min.js','utf8');
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url,'chrome-extension://test/'+JQUERY_371.path);
    return {ok:true,text:async()=>jqueryCode};
  });
  const f=fixture();f.stubVendorInitialization=jqueryCode;
  const request={sourceUtf8:'// @opendesk-lib jquery\nasync function main(){return {packagedJquerySha256:"forged",version:jQuery.fn.jquery};}',
    entryFormat:'async-main',lockId:null,target:f.target};
  await fails(()=>f.previewExecutor.preview({...request,packagedJquerySha256:JQUERY_371.sha256},{}),'E_SCHEMA');
  assert.equal(f.executeCalls,0);
  const receipt=await f.previewExecutor.preview(request,{});
  assert.equal(receipt.packagedJquerySha256,JQUERY_371.sha256);
  assert.deepEqual(JSON.parse(receipt.resultText),{packagedJquerySha256:'forged',version:'3.7.1'});
  assert.ok(f.executedCode.includes(jqueryCode));assert.equal(f.executeCalls,1);
  assert.equal(f.permissionRequests.length,0);
});

test('revocation refuses automatic execution; explicit restore rotates authorization and never revives old boot messages',async()=>{
  const f=fixture(),installed=await f.install(),old=f.message();
  f.granted=false;await f.service.revokePermissions({origins:['https://example.com/*']});
  const revoked=f.installation();assert.equal(revoked.authorization.status,'suspended');
  await fails(()=>f.service.handleBoot(old,f.sender),'E_PERMISSION');assert.equal(f.executeCalls,0);
  f.granted=true;f.restart();await f.service.reconcile();
  assert.equal(f.installation().authorization.status,'suspended');assert.equal(f.native.size,0,'Chrome onAdded alone cannot restore a program');
  const restored=await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:revoked.authorization.generation,enabled:true},{});
  assert.equal(restored.authorization.status,'active');assert.equal(restored.authorization.installationId,installed.authorization.installationId);
  assert.equal(f.executeCalls,0,'restore must not replay a previous document');
  await fails(()=>f.service.handleBoot(old,f.sender),'E_PERMISSION');
  f.navigate('explicitly-restored-document');
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(f.permissionRequests.length,0);
});

test('observed Chrome access loss without an onRemoved event suspends old boots until explicit restore',async()=>{
  for(const kind of ['user-scripts','website']){
    const f=fixture();await f.install();const old=f.message();
    if(kind==='user-scripts')f.access=false;else f.granted=false;
    await fails(()=>f.service.handleBoot(old,f.sender),kind==='user-scripts'?'E_USER_SCRIPTS_UNAVAILABLE':'E_PERMISSION');
    assert.equal(f.installation().authorization.status,'suspended');
    f.access=f.granted=true;await fails(()=>f.service.handleBoot(old,f.sender),'E_PERMISSION');
    const row=f.installation();await f.service.setInstalledPageEnabled({programId:row.programId,manifestHash:row.manifestHash,installationId:row.authorization.installationId,
      expectedGeneration:row.authorization.generation,enabled:true},{});
    assert.equal(f.executeCalls,0);f.navigate('new-restored-document');
    assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');assert.equal(f.permissionRequests.length,0);
  }
});

test('same-scope upgrade reuses Chrome grant and installation identity; stale update and disable receipts cannot revive it',async()=>{
  const f=fixture(),installed=await f.install(),old=f.message(),candidate=await f.prepare('document-idle',{revision:2});
  const request={programId:'script',revision:2,manifestHash:candidate.manifestHash,
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation};
  const upgraded=await f.service.installPageProgram(request,{});
  assert.equal(upgraded.authorization.installationId,installed.authorization.installationId);
  assert.equal(upgraded.authorization.approvedAt,installed.authorization.approvedAt);
  assert.equal(upgraded.authorization.generation,installed.authorization.generation+1);
  assert.equal(f.permissionRequests.length,0);await fails(()=>f.service.installPageProgram(request,{}),'E_REVISION');
  await fails(()=>f.service.handleBoot(old,f.sender),'E_PERMISSION');
  const current=f.message();
  const disabled=await f.service.setInstalledPageEnabled({programId:'script',manifestHash:upgraded.manifestHash,installationId:upgraded.authorization.installationId,
    expectedGeneration:upgraded.authorization.generation,enabled:false},{});
  await fails(()=>f.service.setInstalledPageEnabled({programId:'script',manifestHash:upgraded.manifestHash,installationId:upgraded.authorization.installationId,
    expectedGeneration:upgraded.authorization.generation,enabled:true},{}),'E_REVISION');
  await f.service.setInstalledPageEnabled({programId:'script',manifestHash:upgraded.manifestHash,installationId:upgraded.authorization.installationId,
    expectedGeneration:disabled.authorization.generation,enabled:true},{});
  await fails(()=>f.service.handleBoot(current,f.sender),'E_PERMISSION');assert.equal(f.executeCalls,0);
});

test('upgrading a disabled Page script keeps it disabled and unregisters native bootstrap after restart',async()=>{
  const f=fixture(),installed=await f.install();
  const disabled=await f.service.setInstalledPageEnabled({programId:'script',
    manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    enabled:false},{});
  assert.equal(disabled.enabled,false);
  assert.equal(disabled.authorization.status,'disabled');
  const next=await f.prepare('document-idle',{revision:2});
  const upgraded=await f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:next.manifestHash,expectedInstalledManifestHash:disabled.manifestHash,
    expectedGeneration:disabled.authorization.generation},{});
  assert.equal(upgraded.enabled,false);
  assert.equal(upgraded.nativeState,'disabled');
  assert.equal(upgraded.authorization.status,'disabled');
  assert.equal(upgraded.error,null);
  assert.equal(f.native.size,0);
  f.restart();await f.service.reconcile();
  const after=f.installation();
  assert.equal(after.manifestHash,next.manifestHash);
  assert.equal(after.enabled,false);
  assert.equal(after.nativeState,'disabled');
  assert.equal(after.authorization.status,'disabled');
  assert.equal(f.native.size,0);
});

test('two installed programs keep independent authorization and cannot combine native id with another program token',async()=>{
  const f=fixture(),a=await f.install(),candidate=await f.prepare('document-idle',{programId:'second'});
  const b=await f.service.installPageProgram({programId:'second',revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  assert.notEqual(a.authorization.installationId,b.authorization.installationId);
  const ma=f.message(),mb=f.message('second');
  await fails(()=>f.service.handleBoot({...ma,token:mb.token},f.sender),'E_PERMISSION');
  await f.service.setInstalledPageEnabled({programId:'second',manifestHash:b.manifestHash,installationId:b.authorization.installationId,expectedGeneration:b.authorization.generation,enabled:false},{});
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  await fails(()=>f.service.handleBoot(mb,f.sender),'E_PERMISSION');
  assert.deepEqual(f.rows().filter(row=>row.tag==='page-execution-v1').map(row=>row.programId),['script']);
  assert.equal(f.permissionRequests.length,0);
});

test('legacy Page migration requires the original fixed source and verified installation, without new rights',async()=>{
  for(const invalid of [false,true]){
    const f=fixture();await f.install();const row=structuredClone(f.installation()),token=row.token;delete row.authorization;
    if(invalid)row.sourceHash='0'.repeat(64);
    await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',row,'page-installed:'+canonical([row.namespace,row.programId])));
    f.restart();await f.service.reconcile();
    const current=f.installation();assert.equal(f.executeCalls,0);assert.equal(f.permissionRequests.length,0);
    if(invalid){assert.equal(current.authorization,undefined);assert.equal(current.nativeState,'blocked');assert.equal(f.native.size,0);}
    else{assert.equal(current.authorization.status,'active');assert.deepEqual(current.authorization.scope.capabilities,['page.dom']);
      assert.deepEqual(current.authorization.scope.networkOrigins,[]);assert.equal(current.token,token);
      assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');}
  }
});

test('revocation during late installed authorization retains the observed effect but denies successful delivery',{timeout:3000},async()=>{
  const f=fixture(),installed=await f.install();let entered,release,afterExecution=0;
  const reached=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve),contains=f.api.permissions.contains;
  f.api.permissions.contains=async request=>{const answer=await contains(request);
    if(f.executeCalls&&++afterExecution===2){entered();await gate;}return answer;};
  const running=f.service.handleBoot(f.message(),f.sender);await reached;
  await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:f.installation().authorization.generation,enabled:false},{});
  release();await fails(()=>running,'E_PERMISSION');
  const execution=f.rows().find(row=>row.tag==='page-execution-v1');
  assert.equal(f.executeCalls,1);assert.equal(execution.state,'failed');assert.equal(execution.result,null);
  assert.equal(execution.effectConfirmed,true);assert.equal(execution.error.effectConfirmed,true);
});

test('scope expansion includes removed exclusions and frame timing; revocation uses Chrome host rather than port boundaries',()=>{
  const rules={matches:['https://example.com/*'],excludeMatches:['https://example.com/private/*'],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'};
  const before=pageInstallScope(rules);
  assert.equal(pageInstallScopeDelta(before,pageInstallScope({...rules,excludeMatches:[...rules.excludeMatches,'https://example.com/admin/*']})).requiresConfirmation,false);
  const expanded=pageInstallScopeDelta(before,pageInstallScope({...rules,matches:[...rules.matches,'https://other.example/*'],excludeMatches:[],allFrames:true}));
  assert.equal(expanded.requiresConfirmation,true);assert.deepEqual(expanded.addedSites,['https://other.example/*']);
  assert.deepEqual(expanded.removedExclusions,rules.excludeMatches);assert.equal(expanded.changedExecution,true);
  for(const [installed,removed] of [['http://localhost:43111/*','http://localhost/*'],['https://example.com:8443/*','https://example.com/*'],
    ['http://[::1]:43111/*','http://[::1]/*'],['https://*.example.com:8443/*','https://a.example.com/*']])
    assert.equal(pageInstallAffectedByRemoval({...rules,matches:[installed]},{origins:[removed]}),true);
  assert.equal(pageInstallAffectedByRemoval(rules,{origins:['https://unrelated.example/*']}),false);
  assert.equal(pageInstallAffectedByRemoval(rules,{permissions:['userScripts']}),true);
});

test('Candidate remains immutable; verification and native registration are distinct, source is absent from bootstrap',async()=>{
  const f=fixture(),installed=await f.install();
  assert.equal(installed.nativeState,'registered');assert.equal(f.previewCalls,1);assert.equal(f.executeCalls,0);
  const candidate=f.rows().find(r=>r.tag==='page-candidate-v1');assert.equal(candidate.stage,'Candidate');assert.equal(candidate.verification,null);
  const actual=[...f.native.values()][0];assert.equal(actual.world,'USER_SCRIPT');assert.equal(actual.worldId,PAGE_BOOT_WORLD);
  assert.ok(!actual.js[0].code.includes('async function main'));assert.deepEqual(actual.matches,['https://example.com/*']);
  const result=await f.service.handleBoot(f.message(),f.sender);assert.equal(result.state,'completed');assert.equal(f.executeCalls,1);
  assert.equal(f.rows().find(r=>r.tag==='page-execution-v1').sourceHash,candidate.manifest.sourceHash);
});
test('automatic bootstrap survives a development hold without dispatching the source twice',async()=>{
  const f=fixture();await f.install();const calls=[],delays=[],errors=[];
  const code=[...f.native.values()][0].js[0].code;
  await vm.runInNewContext(code,{
    chrome:{runtime:{sendMessage:async message=>{
      calls.push(structuredClone(message));
      if(calls.length<3)return {ok:false,error:{code:'E_DEV_RELOADING'}};
      return {ok:true,data:await f.service.handleBoot(message,f.sender)};
    }}},setTimeout(fn,ms){delays.push(ms);fn();},console:{error:(...args)=>errors.push(args)}
  });
  assert.equal(calls.length,3);assert.deepEqual(calls[1],calls[0]);assert.deepEqual(calls[2],calls[0]);
  assert.deepEqual(delays,[200,400]);assert.equal(f.executeCalls,1);assert.deepEqual(errors,[]);
});
test('automatic bootstrap bounds development hold retries and reports the final refusal',async()=>{
  const f=fixture();await f.install();let calls=0;const delays=[],errors=[];
  await vm.runInNewContext([...f.native.values()][0].js[0].code,{
    chrome:{runtime:{sendMessage:async()=>{calls++;return {ok:false,error:{code:'E_DEV_RELOADING'}};}}},
    setTimeout(fn,ms){delays.push(ms);fn();},console:{error:(...args)=>errors.push(args)}
  });
  assert.equal(calls,7);assert.deepEqual(delays,[200,400,800,1600,2000,2000]);
  assert.equal(f.executeCalls,0);assert.equal(errors.length,1);assert.equal(errors[0][1],'E_DEV_RELOADING');
});
for(const outcome of ['permission','stale','unknown','malformed','transport'])
test('automatic bootstrap never retries '+outcome+' responses',async()=>{
  const f=fixture();await f.install();let calls=0;const delays=[],errors=[];
  const response={permission:{ok:false,error:{code:'E_PERMISSION'}},stale:{ok:false,error:{code:'E_DOCUMENT_STALE'}},
    unknown:{ok:false,error:{code:'E_EFFECT_UNKNOWN'}},malformed:{error:{code:'E_DEV_RELOADING'}}}[outcome];
  await vm.runInNewContext([...f.native.values()][0].js[0].code,{
    chrome:{runtime:{sendMessage:async()=>{calls++;if(outcome==='transport')throw Error('channel closed');return response;}}},
    setTimeout(fn,ms){delays.push(ms);fn();},console:{error:(...args)=>errors.push(args)}
  });
  assert.equal(calls,1);assert.deepEqual(delays,[]);assert.equal(f.executeCalls,0);assert.equal(errors.length,1);
});
for(const change of ['disable','navigation'])
test('automatic bootstrap rechecks authority after development hold and '+change,async()=>{
  const f=fixture();await f.install();const sender=structuredClone(f.sender);let calls=0;const errors=[];
  await vm.runInNewContext([...f.native.values()][0].js[0].code,{
    chrome:{runtime:{sendMessage:async message=>{
      if(++calls===1){
        if(change==='disable'){
          const row=f.installation();
          await f.service.setInstalledPageEnabled({programId:row.programId,manifestHash:row.manifestHash,
            installationId:row.authorization.installationId,expectedGeneration:row.authorization.generation,enabled:false},{});
        }
        else f.navigate('new-document');
        return {ok:false,error:{code:'E_DEV_RELOADING'}};
      }
      try{return {ok:true,data:await f.service.handleBoot(message,sender)};}
      catch(error){return {ok:false,error:{code:error.code}};}
    }}},setTimeout(fn){fn();},console:{error:(...args)=>errors.push(args)}
  });
  assert.equal(calls,2);assert.equal(f.executeCalls,0);assert.equal(errors.length,1);
  assert.equal(errors[0][1],change==='disable'?'E_PERMISSION':'E_DOCUMENT_STALE');
});
test('Chrome may reorder native match ranges without changing the installed authority',async()=>{
  const f=fixture(),sourceUtf8='// ==UserScript==\n// @match https://chatgpt.com/*\n// @match https://chat.deepseek.com/*\n// @match https://gemini.google.com/*\n// @exclude-match https://chatgpt.com/private/*\n// @exclude-match https://chat.deepseek.com/private/*\n// @noframes\n// @run-at document-idle\n// ==/UserScript==\nasync function main(){return 42;}';
  const candidate=await f.prepare('document-idle',{sourceUtf8});
  const getScripts=f.api.userScripts.getScripts;
  f.api.userScripts.getScripts=async filter=>(await getScripts(filter)).map(row=>({...row,
    matches:[row.matches[1],row.matches[0],row.matches[2]],excludeMatches:[...row.excludeMatches].reverse()}));
  const installed=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(installed.nativeState,'registered');
  f.restart();await f.service.reconcile();
  assert.equal(f.installation().nativeState,'registered');assert.equal(f.registerCalls,1);
  assert.deepEqual(f.installation().pageRules.matches,['https://chatgpt.com/*','https://chat.deepseek.com/*','https://gemini.google.com/*']);
  assert.equal(f.executeCalls,0);
});
for(const [field,change] of [
  ['added match',row=>row.matches.push('https://other.example/*')],
  ['removed match',row=>row.matches.pop()],
  ['changed exclusion',row=>row.excludeMatches=['https://example.com/private/*']],
  ['code',row=>row.js[0].code+='\nvoid 0;'],
  ['id',row=>row.id+='-changed'],
  ['world',row=>row.world='MAIN'],
  ['worldId',row=>row.worldId+='-changed'],
  ['runAt',row=>row.runAt='document_start'],
  ['allFrames',row=>row.allFrames=true]
])test('native readback still rejects changed '+field,async()=>{
  const f=fixture(),getScripts=f.api.userScripts.getScripts;
  f.api.userScripts.getScripts=async filter=>(await getScripts(filter)).map(row=>{change(row);return row;});
  const installed=await f.install();
  assert.equal(installed.nativeState,'blocked');assert.equal(installed.error.code,'E_EFFECT_UNKNOWN');
  assert.equal(f.native.size,0);assert.equal(f.executeCalls,0);
});
test('forged verification fields, stale CAS, denied permission and disabled Chrome toggle cannot be reported installed',async()=>{
  const f=fixture(),candidate=await f.prepare();
  await fails(()=>f.service.verifyPageCandidate({programId:'script',revision:1,target:f.target,receipt:{}},{}),'E_SCHEMA');
  await fails(()=>f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:'wrong'},{}),'E_REVISION');
  f.granted=false;
  await fails(()=>f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{}),'E_PERMISSION');
  assert.equal(f.native.size,0);f.granted=true;f.access=false;
  await fails(()=>f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,
    expectedInstalledManifestHash:null},{}),'E_USER_SCRIPTS_UNAVAILABLE');
  assert.equal(f.installation(),undefined,'no active install is persisted when Chrome User Scripts is off');
  f.access=true;
  const installed=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(installed.ready,true);
  assert.equal(installed.nativeState,'registered');
});
test('same-version installation requires current native content and scope, not only the saved id',async()=>{
  const f=fixture(),installed=await f.install();
  const request={programId:'script',revision:1,manifestHash:installed.manifestHash,
    expectedInstalledManifestHash:installed.manifestHash,
    expectedGeneration:installed.authorization.generation};
  assert.equal((await f.service.installPageProgram(request,{})).ready,true);
  f.native.get(installed.nativeId).js[0].code+='\n// changed';
  await fails(()=>f.service.installPageProgram(request,{}),'E_PAGE_INSTALLATION');
  f.native.get(installed.nativeId).js[0].code=f.native.get(installed.nativeId).js[0].code.replace(/\n\/\/ changed$/,'');
  f.granted=false;
  await fails(()=>f.service.installPageProgram(request,{}),'E_PERMISSION');
  f.granted=true;f.access=false;
  await fails(()=>f.service.installPageProgram(request,{}),'E_USER_SCRIPTS_UNAVAILABLE');
});
test('untrusted messages need authentic sender, current grant and exact native document bootstrap marker',async()=>{
  const f=fixture();await f.install();const message=f.message();
  await fails(()=>f.service.handleBoot({...message,sourceUtf8:'evil'},f.sender),'E_SCHEMA');
  await fails(()=>f.service.handleBoot(message,{...f.sender,id:'other'}),'E_OWNER');
  await fails(()=>f.service.handleBoot(message,{...f.sender,documentId:'wrong'}),'E_DOCUMENT_STALE');
  f.marker=false;await fails(()=>f.service.handleBoot(message,f.sender),'E_PERMISSION');assert.equal(f.executeCalls,0);
});
test('each manifest/document is admitted once; unknown effect is retained across service restart without replay',async()=>{
  const f=fixture();await f.install();const message=f.message();f.executionError={code:'E_EFFECT_UNKNOWN',message:'lost native reply'};
  await fails(()=>f.service.handleBoot(message,f.sender),'E_EFFECT_UNKNOWN');
  assert.equal(f.rows().find(r=>r.tag==='page-execution-v1').state,'outcome-unknown');
  f.restart();await f.service.reconcile();await fails(()=>f.service.handleBoot(message,f.sender),'E_REQUEST_CONFLICT');
  assert.equal(f.executeCalls,1);assert.equal(f.registerCalls,1);
});
test('a fresh automatic boot retires a gone unknown owner without restarting the worker',async()=>{
  const f=fixture();await f.install();const message=f.message(),oldDocument=f.sender.documentId;
  f.executionError=new Error('lost native reply');
  await fails(()=>f.service.handleBoot(message,f.sender),'E_EFFECT_UNKNOWN');
  const original=f.rows().find(row=>row.tag==='page-execution-v1'&&row.documentId===oldDocument);
  assert.equal(original.state,'outcome-unknown');

  f.executionError=null;
  f.observeHistory=id=>id===oldDocument?{documentId:id,documentLifecycle:'cached'}:null;
  f.navigate('while-old-document-cached');
  await fails(()=>f.service.handleBoot(message,f.sender),'E_OWNER');
  assert.equal(f.sourceCalls,1);

  f.observeHistory=()=>null;
  f.navigate('after-old-document-gone');
  assert.equal((await f.service.handleBoot(message,f.sender)).state,'completed');
  assert.equal(f.sourceCalls,2);
  assert.deepEqual(f.rows().find(row=>row.executionKey===original.executionKey),original);
  assert.equal(f.registerCalls,1);
});
test('disable revokes durable admission before native reconciliation and survives unavailable API plus restart',async()=>{
  const f=fixture(),installed=await f.install(),message=f.message();f.access=false;
  const disabled=await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,expectedGeneration:f.installation().authorization.generation,enabled:false},{});
  assert.equal(disabled.enabled,false);assert.equal(disabled.nativeState,'blocked');
  await fails(()=>f.service.handleBoot(message,f.sender),'E_PERMISSION');assert.equal(f.executeCalls,0);
  f.access=true;f.restart();await f.service.reconcile();assert.equal(f.native.size,0);assert.equal(f.installation().nativeState,'disabled');
});
test('delayed native unregister cannot execute a disabled program or complete disable before registry convergence',{timeout:3000},async()=>{
  const f=fixture();await f.install();
  const candidate=await f.prepare('document-idle',{programId:'B'});
  const installed=await f.service.installPageProgram({programId:'B',revision:1,manifestHash:candidate.manifestHash,
    expectedInstalledManifestHash:null},{});
  const oldBoot=f.message('B');let entered,release,settled=false;
  const arrived=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve);
  const unregister=f.api.userScripts.unregister;
  f.api.userScripts.unregister=async filter=>{
    if(filter.ids.includes(installed.nativeId)){entered();await gate;}
    return unregister(filter);
  };
  const disabling=f.service.setInstalledPageEnabled({programId:'B',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,enabled:false},{});
  disabling.then(()=>{settled=true;},()=>{settled=true;});
  try{
    await arrived;
    const during=f.installation('B'),sourceReads=f.storedCandidateReads;
    assert.equal(during.enabled,false);assert.equal(during.authorization.status,'disabled');
    assert.equal(during.nativeState,'pending');assert.equal(during.authorization.generation,installed.authorization.generation+1);
    assert.notEqual(during.token,oldBoot.token);assert.equal(f.native.has(installed.nativeId),true);
    // Chrome can still inject its old source-free bootstrap during unregister.
    // Neither an old token nor a current token can enter a disabled program.
    await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PERMISSION');
    await fails(()=>f.service.handleBoot(f.message('B'),f.sender),'E_PERMISSION');
    assert.equal(f.storedCandidateReads,sourceReads,'Denied bootstrap never retrieves frozen user source');
    assert.equal(f.executeCalls,0);assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,0);
    assert.equal(settled,false,'Disable remains pending while the real native registration remains');
  }finally{release();}
  const disabled=await disabling;
  assert.equal(disabled.nativeState,'disabled');assert.equal(disabled.error,null);
  assert.equal(f.native.has(installed.nativeId),false);assert.equal(settled,true);
  f.navigate('A-after-B-native-removal');
  assert.equal((await f.service.handleBoot(f.message('script'),f.sender)).state,'completed');
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1'&&row.programId==='B').length,0);
  assert.equal(f.permissionRequests.length,0);
});
test('startup rebuilds only saved enabled bootstraps and never actively runs an old document',async()=>{
  const f=fixture();await f.install();f.native.clear();f.restart();await f.service.reconcile();
  assert.equal(f.native.size,1);assert.equal(f.executeCalls,0);assert.equal(f.previewCalls,1);
  f.granted=false;await f.service.reconcile();assert.equal(f.native.size,0);assert.equal(f.installation().nativeState,'blocked');
});
test('a queued invocation rechecks disabled grant before user source dispatch',async()=>{
  const f=fixture(),installed=await f.install();let entered,release;
  const arrived=new Promise(r=>entered=r),gate=new Promise(r=>release=r);f.beforeExecute=async()=>{entered();await gate;};
  const run=f.service.handleBoot(f.message(),f.sender);await arrived;
  await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,expectedGeneration:f.installation().authorization.generation,enabled:false},{});
  release();await fails(()=>run,'E_PERMISSION');assert.equal(f.executeCalls,0);
});
test('installed executions use the same persisted Authority slot and cannot bypass disable or Controller ownership',async()=>{
  const f=fixture();await f.install();await f.pending('prepared');const row={...f.installation(),executionKey:'pending-execution'};
  const admission=createPreviewAdmission({storage:f.storage,assertHost:async()=>{},currentHost:async()=>{},session:f.session});
  const claim={nonce:'nonce',tabId:1,documentId:'web-document',sourceHash:row.sourceHash};
  await f.storage.transaction(['runs'],'readwrite',tx=>tx.put('runs',{tag:'slot',currentRunId:'controller'},'@slot'));
  await fails(()=>admission.reserveInstalled(claim,row),'E_OWNER');
  await f.storage.transaction(['runs'],'readwrite',tx=>tx.put('runs',{tag:'slot',currentRunId:null},'@slot'));
  await admission.reserveInstalled(claim,row);
  await fails(()=>admission.reserveInstalled({...claim,nonce:'second'},row),'E_OWNER');
  await admission.release({nonce:'nonce'});
  await f.service.setInstalledPageEnabled({programId:'script',manifestHash:row.manifestHash,installationId:row.authorization.installationId,expectedGeneration:f.installation().authorization.generation,enabled:false},{});
  await fails(()=>admission.reserveInstalled({...claim,nonce:'after-disable'},row),'E_PERMISSION');
});

test('idle auto execution proceeds immediately after its exact-document bootstrap and cannot replay',async()=>{
  const f=fixture();await f.install();f.tabStatus='loading';f.requireImmediate=true;
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(f.executeCalls,1);assert.equal(f.installation().lastExecution.result.resultText,'42');
  assert.equal(f.injections.length,5);
  assert.deepEqual(f.injections.map(value=>value.stage),['bootstrap','probe','probe','probe','source']);
  for(const injection of f.injections){
    assert.equal(injection.injectImmediately,true);
    assert.deepEqual(injection.target,{tabId:1,documentIds:['web-document']});
  }
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_REQUEST_CONFLICT');
  assert.equal(f.sourceCalls,1);
});

for(const timing of ['document-end','document-idle'])test(timing+' premature boot cannot create its own marker or admit source',async()=>{
  const f=fixture(),candidate=await f.prepare(timing);
  await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  const message=f.message(),worldCount=f.worlds.length;f.marker=false;f.tabStatus='loading';f.requireImmediate=true;
  await fails(()=>f.service.handleBoot(message,f.sender),'E_PERMISSION');
  assert.deepEqual(f.injections.map(value=>value.stage),['bootstrap']);
  assert.equal(f.executeCalls,0);assert.equal(f.worlds.length,worldCount);
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,0);
});

test('document_end executes once while loading without an idle wait at any native injection',async()=>{
  const f=fixture(),candidate=await f.prepare('document-end');
  const installed=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(f.native.get(installed.nativeId).runAt,'document_end');
  assert.equal(pageInstallScopeDelta(pageInstallScope({...installed.pageRules,runAt:'document_idle'}),
    pageInstallScope(installed.pageRules)).changedExecution,true,'timing changes require the original installation review');
  f.tabStatus='loading';f.requireImmediate=true;
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.deepEqual(f.injections.map(value=>value.stage),['bootstrap','probe','probe','probe','source']);
  for(const injection of f.injections){
    assert.equal(injection.injectImmediately,true);
    assert.deepEqual(injection.target,{tabId:1,documentIds:['web-document']});
  }
  assert.equal(f.sourceCalls,1);
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_REQUEST_CONFLICT');
  assert.equal(f.sourceCalls,1,'a repeated early bootstrap cannot replay source');
  f.retireHook=f.previewExecutor.retireInstalled;
  const row=f.installation();
  const disabled=await f.service.setInstalledPageEnabled({programId:row.programId,manifestHash:row.manifestHash,
    installationId:row.authorization.installationId,expectedGeneration:row.authorization.generation,enabled:false},{});
  assert.equal(disabled.managedCleanup.state,'retired','disable must finish fixed cleanup while the document is loading');
  assert.equal(f.injections.at(-1).injectImmediately,true);
  assert.equal(f.sourceCalls,1,'retirement never replays the user program');
});

for(const timing of ['document-end','document-idle'])test(timing+' dispatch still rejects permission loss and exact document replacement',async()=>{
  for(const changed of ['permission','document']){
    const f=fixture(),candidate=await f.prepare(timing);
    await f.service.installPageProgram({programId:'script',revision:1,
      manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
    f.tabStatus='loading';f.requireImmediate=true;
    f.beforeExecute=async()=>{
      if(changed==='permission')f.granted=false;
      else f.target.documentId='replacement-document';
    };
    await fails(()=>f.service.handleBoot(f.message(),f.sender),changed==='permission'?'E_PERMISSION':'E_DOCUMENT_STALE');
    assert.equal(f.sourceCalls,0);assert.equal(f.executeCalls,0);
  }
});

for(const timing of ['document-end','document-idle'])test(timing+' manual runs keep conservative timing before the automatic bootstrap arrives',async()=>{
  const f=fixture(),candidate=await f.prepare(timing);
  const installed=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  f.marker=false;f.tabStatus='loading';
  const result=await f.service.runInstalledPageProgram({programId:installed.programId,
    manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,target:f.target},{documentId:'tool-document'});
  assert.equal(result.state,'completed');
  assert.deepEqual(f.injections.map(value=>value.stage),['probe','probe','probe','source']);
  assert.ok(f.injections.every(value=>value.injectImmediately===undefined),
    'an explicit run must not claim that an automatic bootstrap already fired');
});

test('document_start installs are rejected before saving a persistent grant or registering a bootstrap',async()=>{
  for(const timing of ['document-start']){
    const f=fixture(),candidate=await f.prepare(timing);
    await fails(()=>f.service.installPageProgram({programId:'script',revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{}),'E_PAGE_RUN_AT');
    assert.equal(f.installation(),undefined);assert.equal(f.native.size,0);
  }
});

test('disable remains responsive after dispatch while async user completion is pending',async()=>{
  const f=fixture(),installed=await f.install();let finish;
  f.completionGate=new Promise(resolve=>finish=resolve);
  const running=f.service.handleBoot(f.message(),f.sender);
  for(let n=0;n<100&&!f.executeCalls;n++)await new Promise(resolve=>setTimeout(resolve,1));
  assert.equal(f.executeCalls,1);
  const disabled=await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,expectedGeneration:f.installation().authorization.generation,enabled:false},{});
  assert.equal(disabled.enabled,false);assert.equal(f.native.size,0);
  finish();await fails(()=>running,'E_PERMISSION');
  assert.equal(f.rows().find(row=>row.tag==='page-execution-v1').state,'failed');
});

// Seed before opting into native-style reads: authoring intentionally retains
// the legacy shim, while startup must never materialize unrelated frozen code.
async function seedPageReadHistory(f,{executions=300,candidates=0}={}){
  const installed=f.installation();
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    for(let index=0;index<executions;index++){
      const documentId='history-'+String(index).padStart(4,'0'),
        namespace=index===4095?'tool:other':installed.namespace,
        executionKey='page-execution:'+canonical([namespace,installed.manifestHash,documentId]);
      await tx.put('frameworkKV',{tag:'page-execution-v1',namespace,executionKey,
        programId:installed.programId,manifestHash:installed.manifestHash,revision:installed.revision,
        sourceHash:installed.sourceHash,installationId:installed.authorization.installationId,
        installationToken:installed.token,grantGeneration:installed.authorization.generation,
        documentId,tabId:1,browserSessionIncarnation:f.session,state:'completed',createdAt:0},executionKey);
    }
    for(let index=0;index<candidates;index++)await tx.put('frameworkKV',{
      tag:'page-candidate-v1',namespace:installed.namespace,sourceUtf8:'x'.repeat(16*1024),
      manifest:{programId:'unrelated-'+index,revision:1}
    },'page-candidate:'+canonical([installed.namespace,'unrelated-'+index,1]));
  });
}
function assertBoundedPageReads(f){
  assert.equal(f.reads.filter(row=>row.method==='all'&&row.store==='frameworkKV').length,0);
  const scans=f.reads.filter(row=>row.method==='scanEntries');
  assert.ok(scans.length>0);
  assert.ok(scans.every(row=>row.store==='frameworkKV'&&
    ['page-installed:','page-execution:','page-cleanup:'].includes(row.prefix)&&
    row.limit===(row.prefix==='page-execution:'?4096:256)));
}

test('prefix reads: cold recovery, app synchronization, reconciliation and boot skip large unrelated candidates',async()=>{
  const f=fixture();await f.install();
  await seedPageReadHistory(f,{candidates:320});
  const pending=await f.pending('dispatched',{canonicalKey:true});
  f.retireHook=(row,options)=>f.previewExecutor.retireInstalled(row,options);
  f.exactDocumentGone=true;f.enablePrefixReads();f.restart();
  await f.service.recoverExecutions();
  assert.equal(f.installation().lastExecution.executionKey,pending.executionKey);
  assert.equal(f.installation().lastExecution.state,'outcome-unknown');
  assert.equal(f.installation().lastExecution.contextGone,true);
  assert.equal(f.snapshot().get('runs').get('@slot').preview,undefined);
  const beforeSynchronization=f.reads.length;
  assert.deepEqual(await f.service.synchronizeAppPages(),{status:'synchronized',retired:[],cleanupPending:[],revocationPending:[]});
  assert.equal(f.reads.slice(beforeSynchronization).some(row=>row.prefix==='page-execution:'),false,
    'no companion installation needs an execution history scan');
  f.native.clear();await f.service.reconcile();
  assert.equal(f.installation().nativeState,'registered');
  assert.equal(f.installation().managedCleanup.state,'retired');
  const beforeObservation=f.reads.length;
  await f.service.observeManagedCleanup({tabId:1});
  assert.equal(f.reads.slice(beforeObservation).some(row=>row.prefix==='page-execution:'),false,
    'no pending cleanup needs an execution history scan');
  assert.equal(f.sourceCalls,0,'startup cannot replay interrupted source');
  f.exactDocumentGone=false;f.navigate('new-document');
  await f.service.handleBoot(f.message(),f.sender);
  assert.equal(f.sourceCalls,1);
  assert.equal(f.installation().lastExecution.state,'completed');
  assert.ok(f.reads.some(row=>row.method==='countPrefix'&&row.prefix==='page-execution:'&&row.count===301));
  assert.equal(f.rows().filter(row=>row.tag==='page-candidate-v1'&&row.manifest.programId.startsWith('unrelated-')).length,320);
  assertBoundedPageReads(f);
});

test('prefix reads: late-page live unknown receipt keeps its exact fence and uninstall tombstone until document death',async()=>{
  const f=fixture(),installed=await f.install();await seedPageReadHistory(f,{executions:4096});
  // Even an over-quota legacy history must recover its later unknown receipt;
  // the per-page bound cannot truncate recovery at the dispatch quota.
  const pending=await f.pending('dispatched',{canonicalKey:true});
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',{
    ...pending,managedUI:{worldId:'lost-world',compiledSha256:'a'.repeat(64)}
  },pending.executionKey));
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:installed.programId,manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const installKey='page-installed:'+canonical([pending.namespace,installed.programId]),
    tombstone=structuredClone(f.snapshot().get('frameworkKV').get(installKey)),
    slot=structuredClone(f.snapshot().get('runs').get('@slot'));
  assert.equal(tombstone.tag,'page-uninstalled-v1');
  const observations=[];
  f.retireHook=(row,options)=>{
    observations.push({tag:row.tag,options});return f.previewExecutor.retireInstalled(row,options);
  };
  f.framesGone=true;f.documentLifecycle='cached';f.session='extension-reloaded';
  f.enablePrefixReads();f.restart();await f.service.recoverExecutions();
  const recovered=f.snapshot().get('frameworkKV').get(pending.executionKey);
  assert.equal(recovered.state,'outcome-unknown');assert.equal(recovered.contextGone,false);
  assert.ok(f.reads.some(row=>row.method==='scanEntries'&&row.afterKey!==undefined&&row.keys.includes(pending.executionKey)),
    'the live pending receipt must be recovered from a later cursor page');
  await f.service.synchronizeAppPages();await f.service.reconcile();
  await f.service.observeManagedCleanup({tabId:1});
  assert.equal(observations.length,2,'both reconciliation and navigation must observe the tombstone');
  assert.ok(observations.every(row=>row.tag==='page-uninstalled-v1'&&row.options.observeOnly===true));
  const observed=f.snapshot().get('frameworkKV').get(installKey);
  assert.deepEqual(observed.authorization,tombstone.authorization);
  assert.equal(observed.token,tombstone.token);
  assert.equal(observed.managedCleanup.state,'unknown');
  assert.equal(observed.managedCleanup.pendingDocuments[0].state,'cached');
  assert.deepEqual(f.snapshot().get('runs').get('@slot'),slot,'cached exact document retains the original reservation');
  assert.equal(f.sourceCalls,0);assert.equal(f.executeCalls,0);
  f.exactDocumentGone=true;await f.service.observeManagedCleanup({tabId:1});
  assert.equal(f.snapshot().get('frameworkKV').has(installKey),false,'trusted exact-document absence finishes tombstone cleanup');
  assertBoundedPageReads(f);
});

test('prefix reads: countPrefix keeps the global 4096 execution quota blocking before source dispatch',async()=>{
  const f=fixture();await f.install();await seedPageReadHistory(f,{executions:4096});
  f.enablePrefixReads();f.restart();
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_QUOTA');
  assert.equal(f.sourceCalls,0);assert.equal(f.executeCalls,0);
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,4096);
  assert.deepEqual(f.reads.filter(row=>row.method==='countPrefix'),[
    {method:'countPrefix',store:'frameworkKV',prefix:'page-execution:',count:4096}
  ]);
  assert.equal(f.reads.some(row=>row.method==='all'&&row.store==='frameworkKV'),false);
});

test('at the receipt limit a fresh page starts without losing live, cached or unresolved evidence',async()=>{
  const f=fixture();await f.install();await seedPageReadHistory(f,{executions:4096});
  const history=f.rows().filter(row=>row.tag==='page-execution-v1').slice(0,12).map((row,index)=>({
    ...row,receiptId:'receipt-'+index,finishedAt:index,
    state:['completed','failed','completed','completed','outcome-unknown','dispatched','prepared'][index]??'completed',
    ...(index===7?{managedUI:{lifecycle:{state:'unknown'}}}:{}),
    ...(index===8?{managedUI:{lifecycle:{state:'evaluated',frames:[{state:'unknown'}]}}}:{}),
    ...(index===11?{managedUI:{worldId:'historical-world',lifecycle:{state:'evaluated'}}}:{})
  }));
  await f.storage.transaction(['frameworkKV','runs'],'readwrite',async tx=>{
    for(const row of history)await tx.put('frameworkKV',row,row.executionKey);
    // A reservation owns this receipt independently of its terminal parent state.
    await tx.put('runs',{tag:'slot',currentRunId:null,preview:{kind:'installed-documents-v1',entries:[{
      namespace:f.installation().namespace,installedProgramId:'other',executionKey:history[9].executionKey,
      browserSessionIncarnation:f.session,nonce:'active-reservation',tabId:1,documentId:history[9].documentId,children:[]
    }]}},'@slot');
  });
  await f.api.storage.session.set({opendeskPagePreviewWorldsD1:[{
    tabId:1,documentId:history[10].documentId,worldId:'opendesk-preview-d1-test'
  }]});
  // Make the one obsolete managed row a valid persisted world binding.
  const installed=f.installation(),managed=history[11];
  Object.assign(managed,{receiptNonce:'old-world-nonce'});
  managed.managedUI={worldId:'historical-world',compiledSha256:'a'.repeat(64),lifecycle:{
    state:'evaluated',namespace:managed.namespace,programId:managed.programId,revision:managed.revision,
    sourceHash:managed.sourceHash,manifestHash:managed.manifestHash,installationId:installed.authorization.installationId,
    grantGeneration:managed.grantGeneration,executionKey:managed.executionKey,receiptNonce:managed.receiptNonce,
    compiledSha256:'a'.repeat(64),target:{tabId:managed.tabId,documentId:managed.documentId}
  }};
  // Use a complete world binding for the protected children as well.
  for(const index of [7,8]){
    const row=history[index],lifecycle=row.managedUI.lifecycle;
    row.receiptNonce='kept-world-'+index;
    row.managedUI={...managed.managedUI,worldId:'kept-world-'+index,lifecycle:{
      ...managed.managedUI.lifecycle,...lifecycle,executionKey:row.executionKey,receiptNonce:row.receiptNonce,
      target:{tabId:row.tabId,documentId:row.documentId}
    }};
  }
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    for(const index of [7,8,11])await tx.put('frameworkKV',history[index],history[index].executionKey);
  });
  const active=history[1].documentId,unobservable=history[2].documentId,cached=history[3].documentId;
  f.observeHistory=documentId=>{
    if(documentId===unobservable)throw Error('transient Chrome error');
    if(documentId===active||documentId===cached)return {documentId,documentLifecycle:documentId===cached?'cached':'active'};
    return null;
  };
  f.enablePrefixReads();f.restart();
  const result=await f.service.handleBoot(f.message(),f.sender);
  assert.equal(result.state,'completed');
  assert.equal(f.sourceCalls,1);
  const db=f.snapshot().get('frameworkKV');
  assert.equal(db.has(history[0].executionKey),false);
  assert.equal(db.has(history[11].executionKey),false);
  for(const row of history.slice(1,11))assert.deepEqual(db.get(row.executionKey),row);
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,4095);
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_REQUEST_CONFLICT');
  assert.equal(f.sourceCalls,1,'the live document is never replayed');
});

test('worker interruption becomes visible unknown state and preserves the live exact slot without replay',async()=>{
  const f=fixture();await f.install();await f.pending();f.restart();await f.service.recoverExecutions();
  assert.equal(f.installation().lastExecution.state,'outcome-unknown');
  assert.equal(f.installation().lastExecution.error.code,'E_EFFECT_UNKNOWN');
  const slot=await f.storage.transaction(['runs'],'readonly',tx=>tx.get('runs','@slot'));
  assert.equal(slot.preview.nonce,'pending-nonce');assert.equal(f.executeCalls,0);
});

test('full browser restart releases only the old Page reservation while retaining unknown outcome',async()=>{
  const f=fixture();await f.install();await f.pending();f.session='new-browser-session';f.exactDocumentGone=true;f.restart();
  await f.service.recoverExecutions();await f.service.reconcile();
  const slot=await f.storage.transaction(['runs'],'readonly',tx=>tx.get('runs','@slot'));
  assert.equal(slot.preview,undefined);assert.equal(f.installation().lastExecution.contextGone,true);
  assert.equal(f.executeCalls,0);assert.equal(f.installation().nativeState,'registered');
});

test('trusted document retirement frees its Page fence; a different Controller reservation is untouched',async()=>{
  const f=fixture();await f.install();await f.pending();f.framesGone=true;f.exactDocumentGone=true;f.restart();await f.service.recoverExecutions();
  assert.equal((await f.storage.transaction(['runs'],'readonly',tx=>tx.get('runs','@slot'))).preview,undefined);
  await f.storage.transaction(['runs'],'readwrite',tx=>tx.put('runs',{tag:'slot',currentRunId:'controller-new'},'@slot'));
  await f.service.recoverExecutions();
  assert.equal((await f.storage.transaction(['runs'],'readonly',tx=>tx.get('runs','@slot'))).currentRunId,'controller-new');
});

test('catalog exposes the installed frozen permission scope when a different candidate revision is selected',async()=>{
  const f=fixture(),installed=await f.install();
  await f.dependencies.importPageCandidate({programId:'script',revision:2,entryFormat:'async-main',lockId:null,importSourceUrl:null,
    sourceUtf8:'// ==UserScript==\n// @match https://other.example/*\n// @noframes\n// ==/UserScript==\nasync function main(){return 2;}'},{});
  const catalog=await f.service.listPagePrograms({},{}),second=catalog.catalog.find(row=>row.revision===2);
  assert.deepEqual(second.pageRules.matches,['https://other.example/*']);
  assert.deepEqual(second.installed.pageRules.matches,['https://example.com/*']);
  assert.equal(second.installed.manifestHash,installed.manifestHash);
});

test('extension session reset and BFCache omission cannot release a surviving exact document',async()=>{
  const f=fixture();await f.install();await f.pending();f.session='reset-by-extension-reload';
  f.framesGone=true;f.documentLifecycle='cached';f.restart();await f.service.recoverExecutions();
  assert.equal((await f.storage.transaction(['runs'],'readonly',tx=>tx.get('runs','@slot'))).preview.nonce,'pending-nonce');
  assert.equal(f.installation().lastExecution.state,'outcome-unknown');
  f.frameObservationError=true;await f.service.recoverExecutions();
  assert.equal((await f.storage.transaction(['runs'],'readonly',tx=>tx.get('runs','@slot'))).preview.nonce,'pending-nonce');
});

test('Page startup recovers the same installation after equivalent default runtime rebuilds',async()=>{
  const f=fixture();
  const legacyCatalog=await digestUtf8(JSON.stringify({...BUILTIN_RUNTIME_CATALOG,resourceManifest:'libs/manifest.json'}));
  const previousBundle='332a21665293c2988e201d304c4018184e15c2502516b18490dff72d002cfceb';
  const currentBundle='302fde4fb0c3a7cf07352e00452bb15ebf5caa8d30274ebe0a30bf33d01e2860';
  f.builtinSource={...fakeBuiltinSource,catalogSha256:legacyCatalog,sha256:previousBundle};
  const installed=await f.install(),boot=f.message();
  const proof=f.rows().find(row=>row.tag==='page-verification-v1');
  f.builtinSource={...fakeBuiltinSource,catalogSha256:'not-a-sha',sha256:currentBundle};
  await f.service.reconcile();
  assert.equal(f.installation().error.code,'E_BUILTIN_VERSION_UNAVAILABLE');
  assert.equal(f.native.size,0);
  f.builtinSource={...fakeBuiltinSource,abi:'future-runtime',sha256:currentBundle};
  await f.service.reconcile();
  assert.equal(f.installation().error.code,'E_BUILTIN_VERSION_UNAVAILABLE');
  assert.equal(f.native.size,0);
  // Adding unrelated optional libraries changes catalogSha256 while keeping
  // BUILTIN_ABI intact; existing Page grants must recover without suspension.
  f.builtinSource={...fakeBuiltinSource,catalogSha256:'c'.repeat(64),sha256:currentBundle};
  f.restart();

  await f.service.reconcile();

  assert.equal(f.installation().nativeState,'registered');
  assert.equal(f.installation().error,null);
  assert.deepEqual(f.installation().authorization,installed.authorization);
  assert.deepEqual(f.rows().find(row=>row.tag==='page-verification-v1'),proof);
  assert.equal(f.executeCalls,0);
  // Any compatible rebuild (historical or newly compiled) recovers under
  // compatible ABI and catalog without requiring manual hash whitelists.
  for(const sha256 of ['b'.repeat(64),
    'e5763a376f28cc7c66b3431c03fc4252e1a3263e4a9fc8e6995365e7888d0f0a',
    '65b663ed4d241aa52cf77e55b228a377e81532a32f24f0daeb33275c4a461c58']){
    f.builtinSource={...fakeBuiltinSource,sha256};
    f.restart();await f.service.reconcile();
    assert.equal(f.installation().nativeState,'registered');
    assert.equal(f.installation().error,null);
    assert.deepEqual(f.installation().authorization,installed.authorization);
    assert.deepEqual(f.rows().find(row=>row.tag==='page-verification-v1'),proof);
  }
  // The fixture supplies the real digests with stub code. Registration can
  // recover, but execution must still reject those nonmatching bytes.
  await fails(f.service.handleBoot(boot,f.sender),'E_BUILTIN_HASH');
  assert.equal(f.executeCalls,0);
});

const grayDove208Bundle='cd21c8594c918b695f4211fc3c1610c9327f89291b13a5938159f5e798c867ad';
const grayDove209Bundle='b646b9a27ffa427f0083d6a0ed2a81cae7e76ac03e5c3799142c069ae7778246';

test('GrayDove startup self-heals blocked 2.0.8 and 2.0.9_0 Page installations onto newly rebuilt runtimes',async()=>{
  const rebuiltCode=fakeBuiltinSource.code+'\n// rebuilt builtin core\n';
  const rebuiltSha256=await digestUtf8(rebuiltCode);
  for(const priorBundle of [grayDove208Bundle,grayDove209Bundle]){
    for(const scenario of ['active','suspended','revoked','installation mismatch']){
      const f=fixture();f.builtinSource={...fakeBuiltinSource,sha256:priorBundle};
      const installed=await f.install(),boot=f.message(),installKey='page-installed:'+canonical(['tool:test','script']);
      const candidateBefore=structuredClone(f.rows().find(row=>row.tag==='page-candidate-v1'));
      const proofBefore=structuredClone(f.rows().find(row=>row.tag==='page-verification-v1'));
      // Simulate a persisted store upgrade record that 2.0.9_0 marked blocked
      // with E_BUILTIN_VERSION_UNAVAILABLE while leaving authorization active.
      await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
        const row=await tx.get('frameworkKV',installKey);
        row.nativeState='blocked';
        row.error={code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'内置运行时已改变或旧版本未记录身份；请对同一固定程序包重新验证'};
        if(scenario==='suspended'){
          row.authorization={...row.authorization,status:'suspended',generation:row.authorization.generation+1};
        }
        if(scenario==='installation mismatch')row.builtinIdentity.bundleSha256=rebuiltSha256;
        await tx.put('frameworkKV',row,installKey);
      });
      f.native.clear();
      if(scenario==='revoked')await f.service.revokePermissions({origins:['https://example.com/*']});

      f.builtinSource={...fakeBuiltinSource,code:rebuiltCode,sha256:rebuiltSha256};
      f.restart();
      await f.service.reconcile();

      const current=f.installation();
      assert.equal(current.nativeState,scenario==='active'?'registered':'blocked',`${priorBundle}:${scenario}`);
      assert.equal(f.native.size,scenario==='active'?1:0,`${priorBundle}:${scenario}`);
      assert.deepEqual(current.pageRules,installed.pageRules);
      assert.deepEqual(f.rows().find(row=>row.tag==='page-candidate-v1'),candidateBefore);
      assert.deepEqual(f.rows().find(row=>row.tag==='page-verification-v1'),proofBefore);
      assert.equal(f.permissionRequests.length,0);
      if(scenario==='active'){
        assert.equal(current.error,null);
        assert.equal(current.token,boot.token);
        assert.deepEqual(current.authorization,installed.authorization);
        assert.deepEqual(f.native.get(current.nativeId).matches,installed.pageRules.matches);
        const execution=await f.service.handleBoot(boot,f.sender);
        assert.equal(execution.state,'completed');
        assert.equal(f.executeCalls,1);
      }else{
        await fails(()=>f.service.handleBoot(boot,f.sender),'E_PERMISSION');
        assert.equal(f.executeCalls,0);
      }
    }
  }
});

test('installed Page rejects missing legacy identity and ABI/malformed-catalog/tampered-byte upgrades before native dispatch',async()=>{
  for(const kind of ['missing','abi','malformed-catalog','tampered-bundle']){
    const f=fixture();await f.install();const registrations=f.registerCalls;
    if(kind==='missing')await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
      const row=(await tx.all('frameworkKV')).find(row=>row.tag==='page-candidate-v1');
      delete row.builtinIdentity;await tx.put('frameworkKV',row,'page-candidate:'+canonical([row.namespace,row.manifest.programId,row.manifest.revision]));
    });
    else f.builtinSource={...fakeBuiltinSource,...(kind==='abi'?{abi:'future-runtime'}:kind==='tampered-bundle'?{sha256:'b'.repeat(64)}:{catalogSha256:'not-hex'})};
    const rejection=kind==='missing'?'E_HASH':kind==='tampered-bundle'?'E_BUILTIN_HASH':'E_BUILTIN_VERSION_UNAVAILABLE';
    // Tampered candidate identity fails integrity before the Builtin ABI gate;
    // unmatching compiled builtin bytes fail E_BUILTIN_HASH at compileLockedPageSource.
    if(kind!=='tampered-bundle'){
      await fails(f.service.verifyPageCandidate({programId:'script',revision:1,target:f.target},{}),rejection);
    }
    await fails(f.service.handleBoot(f.message(),f.sender),rejection);
    assert.equal(f.executeCalls,0);assert.equal(f.registerCalls,registrations);
    assert.equal(f.rows().find(row=>row.tag==='page-verification-v1').status,'Available');
  }
});

test('explicit Page uninstall fences stale native boots, CAS-deletes its installation and permits a fresh install',async()=>{
  const f=fixture(),installed=await f.install(),oldBoot=f.message();
  await fails(()=>f.service.uninstallPageProgram({programId:'script',
    manifestHash:'0'.repeat(64),installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation},{}),'E_REVISION');
  assert.equal(f.native.size,1);
  await fails(()=>f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:'different-installation',expectedGeneration:installed.authorization.generation},{}),'E_REVISION');
  const result=await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation},{});
  assert.deepEqual(result,{programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    uninstalled:true,nativeState:'unregistered',livePagesNeedRefresh:true});
  assert.equal(f.installation(),undefined);
  assert.equal(f.native.size,0);
  await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PERMISSION');
  const again=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:installed.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(again.nativeState,'registered');
  assert.equal(f.native.size,1);
});

test('uninstall fails closed and retains disabled recovery record until native unregister is confirmed',async()=>{
  const f=fixture(),installed=await f.install(),oldBoot=f.message();
  f.access=false;
  await fails(()=>f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation},{}),'E_PAGE_UNINSTALL_PENDING');
  const suspended=f.installation();
  assert.equal(suspended.enabled,false);
  assert.equal(suspended.authorization.status,'disabled');
  assert.equal(suspended.nativeState,'blocked');
  assert.equal(f.native.size,1);
  f.access=true;
  await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PERMISSION');
  const result=await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:suspended.authorization.generation},{});
  assert.equal(result.nativeState,'unregistered');
  assert.equal(f.native.size,0);
  assert.equal(f.installation(),undefined);
});

test('uncertain managed cleanup is archived atomically when a fresh grant replaces the tombstone',async()=>{
  const f=fixture(),installed=await f.install(),oldBoot=f.message();
  const [installKey,stored]=[...f.snapshot().get('frameworkKV')].find(([,row])=>row.tag==='page-installed-v1');
  f.retireHook=async row=>({scope:'managed-ui-only',state:row.programId==='script'?'unknown':'retired',records:1});
  const started=Date.now();
  const result=await f.service.uninstallPageProgram({programId:'script',
    manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation},{});
  assert.equal(result.uninstalled,true);
  assert.equal(result.nativeState,'unregistered');
  assert.equal(result.cleanupPending,true);
  assert.equal(result.managedCleanup.state,'unknown');
  const tombstone=f.snapshot().get('frameworkKV').get(installKey);
  assert.equal(tombstone.tag,'page-uninstalled-v1');
  assert.ok(tombstone.uninstalledAt>=started&&tombstone.uninstalledAt<=Date.now());
  assert.equal(tombstone.enabled,false);
  assert.equal(tombstone.authorization.status,'disabled');
  assert.equal(tombstone.authorization.generation,installed.authorization.generation+1);
  assert.equal(tombstone.authorization.installationId,installed.authorization.installationId);
  for(const field of ['programId','revision','manifestHash','sourceHash','nativeId','installedAt','pageRules'])
    assert.deepEqual(tombstone[field],stored[field]);
  assert.equal(tombstone.managedCleanup.state,'unknown');
  assert.equal(f.installation(),undefined);
  assert.equal(f.native.size,0);
  assert.deepEqual((await f.service.listPagePrograms({},{})).installed,[]);
  await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PERMISSION');
  for(const enabled of [true,false])await fails(()=>f.service.setInstalledPageEnabled({programId:'script',
    manifestHash:tombstone.manifestHash,installationId:tombstone.authorization.installationId,
    expectedGeneration:tombstone.authorization.generation,enabled},{}),'E_REVISION');
  const next=await f.prepare('document-idle',{revision:2});
  const candidate=f.rows().find(row=>row.tag==='page-candidate-v1'&&row.manifest.revision===2);
  const payload={format:'opendesk.page-install.v1',programId:'script',version:'2.0.0',title:'Script',revision:2,
    entryFormat:'async-main',sourceUtf8:candidate.sourceUtf8,sourceHash:candidate.manifest.sourceHash,pageRules:candidate.manifest.pageRules};
  const pkg={...payload,packageHash:await digest(payload)};
  const fresh=await f.service.importPageInstallPackage({package:pkg,
    expectedInstalledManifestHash:null,expectedGeneration:null},{});
  assert.equal(fresh.ready,true);assert.equal(fresh.nativeState,'registered');
  assert.notEqual(fresh.authorization.installationId,installed.authorization.installationId);
  assert.deepEqual(f.rows().find(row=>row.tag==='page-cleanup-v1'),{...tombstone,tag:'page-cleanup-v1'});
  await fails(()=>f.service.handleBoot(oldBoot,f.sender),'E_PERMISSION');
  await fails(()=>f.service.setInstalledPageEnabled({programId:'script',manifestHash:fresh.manifestHash,
    installationId:tombstone.authorization.installationId,expectedGeneration:fresh.authorization.generation,enabled:false},{}),'E_REVISION');
  const second=await f.prepare('document-idle',{programId:'second'});
  await f.service.installPageProgram({programId:'second',revision:1,manifestHash:second.manifestHash,expectedInstalledManifestHash:null},{});
  const other=structuredClone(f.installation('second')),otherNative=structuredClone(f.native.get(other.nativeId));
  await f.service.reconcile();
  assert.equal(f.snapshot().get('frameworkKV').get(installKey).tag,'page-installed-v1');
  assert.equal(f.rows().find(row=>row.tag==='page-cleanup-v1').managedCleanup.state,'unknown');
  f.retireHook=async()=>({scope:'managed-ui-only',state:'retired',records:1});
  await f.service.reconcile();
  assert.equal(f.rows().some(row=>row.tag==='page-cleanup-v1'),false);
  const again=await f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:next.manifestHash,expectedInstalledManifestHash:fresh.manifestHash,expectedGeneration:fresh.authorization.generation},{});
  assert.equal(again.nativeState,'registered');
  assert.notEqual(again.authorization.installationId,installed.authorization.installationId);
  assert.deepEqual(again.authorization,fresh.authorization);
  assert.deepEqual(f.installation('second'),other);
  assert.deepEqual(f.native.get(other.nativeId),otherNative);
});

test('tombstone reconciliation only observes cleanup and bypasses unavailable native APIs',async()=>{
  const f=fixture(),installed=await f.install();
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const tombstone=structuredClone(f.rows().find(row=>row.tag==='page-uninstalled-v1'));
  const nativeReads=f.nativeReads,unregisterCalls=f.unregisterCalls,executeCalls=f.executeCalls;
  let state='unknown',observations=0;
  f.retireHook=async(row,options)=>{
    assert.deepEqual(row,tombstone);
    assert.deepEqual(options,{includeCurrent:true,observeOnly:true});
    observations++;
    return {scope:'managed-ui-only',state,records:1};
  };
  f.access=false;
  await f.service.reconcile();
  assert.deepEqual(f.rows().find(row=>row.tag==='page-uninstalled-v1'),tombstone);
  state='retired';
  await f.service.reconcile();
  assert.equal(observations,2);
  assert.equal(f.rows().some(row=>row.tag==='page-uninstalled-v1'),false);
  assert.equal(f.nativeReads,nativeReads);assert.equal(f.unregisterCalls,unregisterCalls);
  assert.equal(f.executeCalls,executeCalls);
  f.access=true;
  const again=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:installed.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(again.nativeState,'registered');
  assert.notEqual(again.authorization.installationId,installed.authorization.installationId);
});

test('reinstall cannot archive a cleanup owner changed after its review snapshot',async()=>{
  const f=fixture(),installed=await f.install();
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const installKey='page-installed:'+canonical(['tool:test','script']);
  const tombstone=structuredClone(f.rows().find(row=>row.tag==='page-uninstalled-v1'));
  const candidate=await f.prepare('document-idle',{revision:2});
  f.api.permissions.contains=async()=>{
    await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
      const current=await tx.get('frameworkKV',installKey);
      await tx.put('frameworkKV',{...current,authorization:{...current.authorization,
        generation:tombstone.authorization.generation+1}},installKey);
    });return true;
  };
  await fails(()=>f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{}),'E_REVISION');
  assert.equal(f.installation(),undefined);assert.equal(f.native.size,0);
  assert.equal(f.rows().some(row=>row.tag==='page-cleanup-v1'),false);
  assert.equal(f.rows().find(row=>row.tag==='page-uninstalled-v1').authorization.generation,
    tombstone.authorization.generation+1);
});

test('an aborted reinstall transaction retains the original tombstone without a partial archive',async()=>{
  const f=fixture(),installed=await f.install();
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const tombstone=structuredClone(f.rows().find(row=>row.tag==='page-uninstalled-v1'));
  const candidate=await f.prepare('document-idle',{revision:2}),registerCalls=f.registerCalls;
  const transaction=f.storage.transaction;
  let archived=false;
  f.storage.transaction=(stores,mode,work)=>transaction(stores,mode,tx=>work({...tx,
    put:async(store,value,key)=>{
      if(value.tag==='page-cleanup-v1')archived=true;
      if(value.tag==='page-installed-v1'&&value.revision===2){
        assert.equal(archived,true);throw new FoundationError('E_STORAGE','transaction aborted');
      }
      return tx.put(store,value,key);
    }}));
  await fails(()=>f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{}),'E_STORAGE');
  assert.deepEqual(f.rows().find(row=>row.tag==='page-uninstalled-v1'),tombstone);
  assert.equal(f.rows().some(row=>row.tag==='page-cleanup-v1'),false);
  assert.equal(f.installation(),undefined);assert.equal(f.native.size,0);
  assert.equal(f.registerCalls,registerCalls);
});

for(const conflict of [false,true])test('reinstall preserves an existing cleanup archive: '+(conflict?'conflicting':'identical'),async()=>{
  const f=fixture(),installed=await f.install();
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const tombstone=structuredClone(f.rows().find(row=>row.tag==='page-uninstalled-v1'));
  const archive={...tombstone,tag:'page-cleanup-v1',...(conflict?{token:'conflicting-original-owner'}:{})};
  const archiveKey='page-cleanup:'+canonical([tombstone.namespace,tombstone.programId,
    tombstone.authorization.installationId,tombstone.authorization.generation]);
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',archive,archiveKey));
  const candidate=await f.prepare('document-idle',{revision:2}),registerCalls=f.registerCalls;
  const installing=()=>f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  if(conflict){
    await fails(installing,'E_REVISION');
    assert.deepEqual(f.rows().find(row=>row.tag==='page-uninstalled-v1'),tombstone);
    assert.equal(f.installation(),undefined);assert.equal(f.registerCalls,registerCalls);
  }else{
    const fresh=await installing();assert.equal(fresh.ready,true);
    assert.notEqual(fresh.authorization.installationId,installed.authorization.installationId);
    assert.equal(f.rows().some(row=>row.tag==='page-uninstalled-v1'),false);
  }
  assert.deepEqual(f.snapshot().get('frameworkKV').get(archiveKey),archive);
});

test('native reinstall failure retains the old cleanup archive without restoring its revoked grant',async()=>{
  const f=fixture(),installed=await f.install();
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const tombstone=structuredClone(f.rows().find(row=>row.tag==='page-uninstalled-v1'));
  const candidate=await f.prepare('document-idle',{revision:2});
  f.api.userScripts.register=async()=>{throw new FoundationError('E_QUOTA','registration quota');};
  const result=await f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(result.ready,false);assert.equal(result.error.code,'E_QUOTA');
  assert.notEqual(result.authorization.installationId,installed.authorization.installationId);
  assert.deepEqual(f.rows().find(row=>row.tag==='page-cleanup-v1'),{...tombstone,tag:'page-cleanup-v1'});
  assert.equal(f.native.size,0);
});

test('reinstall preserves a real unknown execution reservation while separating old cleanup',async()=>{
  const f=fixture(),installed=await f.install();await f.pending('outcome-unknown');
  const slot=structuredClone(f.snapshot().get('runs').get('@slot'));
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const candidate=await f.prepare('document-idle',{revision:2});
  const fresh=await f.service.installPageProgram({programId:'script',revision:2,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(fresh.ready,true);
  assert.deepEqual(f.snapshot().get('runs').get('@slot'),slot);
  f.navigate('new-document');
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_OWNER');
  assert.deepEqual(f.snapshot().get('runs').get('@slot'),slot);
  assert.equal(f.sourceCalls,0,'an installation cannot override an unknown execution admission');
});

test('tombstone ledger observation failure preserves the tombstone and does not block other installation reconciliation',async()=>{
  const f=fixture(),installed=await f.install();
  f.retireHook=async()=>({scope:'managed-ui-only',state:'unknown',records:1});
  await f.service.uninstallPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation},{});
  const tombstone=structuredClone(f.rows().find(row=>row.tag==='page-uninstalled-v1'));
  f.retireHook=undefined;
  const candidate=await f.prepare('document-idle',{programId:'second'});
  const second=await f.service.installPageProgram({programId:'second',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  const native=structuredClone(f.native.get(second.nativeId));
  f.native.delete(second.nativeId);
  let ledgerReads=0;
  f.api.storage.session.get=async()=>{ledgerReads++;throw Error('session ledger unavailable');};
  const observations=[];
  f.retireHook=async(row,options)=>{
    observations.push({programId:row.programId,options});
    if(row.programId==='script')return f.previewExecutor.retireInstalled(row,options);
    return {scope:'managed-ui-only',state:'retired',records:0};
  };
  const executeCalls=f.executeCalls,registerCalls=f.registerCalls;
  await assert.doesNotReject(f.service.reconcile());
  assert.equal(ledgerReads,1,'the real observe-only ledger read must fail');
  assert.deepEqual(observations.map(row=>row.programId),['script','second']);
  assert.deepEqual(observations[0].options,{includeCurrent:true,observeOnly:true});
  assert.deepEqual(f.rows().find(row=>row.tag==='page-uninstalled-v1'),tombstone);
  assert.equal(f.executeCalls,executeCalls,'failed observation cannot dispatch source or a disposer');
  assert.equal(f.registerCalls,registerCalls+1,'the later installation must still restore its native registration');
  assert.deepEqual(f.native.get(second.nativeId),native);
  assert.deepEqual(f.installation('second').authorization,second.authorization);
  assert.equal(f.installation('second').nativeState,'registered');
});

test('installed list reports unexpected native errors without inventing a disabled switch',async()=>{
  const f=fixture();await f.install();
  const before=structuredClone(f.rows());
  f.api.userScripts.getScripts=async()=>{throw Object.assign(Error('native quota exceeded'),{code:'E_QUOTA'});};
  const result=await f.service.listPagePrograms({},{});
  assert.equal(result.installed[0].nativeState,'blocked');
  assert.equal(result.installed[0].error.code,'E_QUOTA');
  assert.equal(result.installed[0].error.message,'native quota exceeded');
  assert.deepEqual(f.rows(),before);
});


test('manual first-document click works before the automatic bootstrap has visited that document',async()=>{
  const f=fixture(),installed=await f.install();
  f.marker=false; // Chrome registration does not inject into an already loaded document.
  const response=await f.service.runInstalledPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,target:f.target},{documentId:'tool-document'});
  assert.equal(response.state,'completed');
  assert.equal(f.sourceCalls,1);
  const receipt=f.rows().find(row=>row.receiptId===response.receiptId);
  assert.equal(receipt.source,'manual');
  assert.equal(receipt.documentId,f.target.documentId);
  assert.equal(receipt.installationId,installed.authorization.installationId);
  assert.equal(receipt.grantGeneration,installed.authorization.generation);
  assert.equal(receipt.sourceHash,installed.sourceHash);
  assert.equal(receipt.manualHostDocumentId,'tool-document');
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_PERMISSION');
  assert.equal(f.sourceCalls,1,'a manual click must not create a native automatic bootstrap marker');
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,1);
});

for(const [change,code] of [['missing registration','E_PERMISSION'],['changed registration','E_PERMISSION'],
  ['website permission','E_PERMISSION'],['script switch','E_USER_SCRIPTS_UNAVAILABLE'],['disabled','E_PERMISSION'],
  ['document','E_DOCUMENT_STALE'],['generation','E_REVISION'],['host','E_OWNER'],['excluded URL','E_PERMISSION']])
test('manual first-document click preserves authority checks: '+change,async()=>{
  const f=fixture(),candidate=await f.prepare('document-idle',{sourceUtf8:
    '// ==UserScript==\n// @match https://example.com/*\n// @exclude-match https://example.com/private/*\n// @noframes\n// @run-at document-idle\n// ==/UserScript==\nasync function main(){return 42;}'});
  const installed=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  f.marker=false;
  const request={programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,target:{...f.target}};
  if(change==='missing registration')f.native.clear();
  if(change==='changed registration')f.native.get(installed.nativeId).js[0].code+='\n// changed';
  if(change==='website permission')f.granted=false;
  if(change==='script switch')f.access=false;
  if(change==='disabled'){
    const disabled=await f.service.setInstalledPageEnabled({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
      expectedGeneration:installed.authorization.generation,enabled:false},{});
    request.expectedGeneration=disabled.authorization.generation;
  }
  if(change==='document')request.target.documentId='old-document';
  if(change==='generation')request.expectedGeneration++;
  if(change==='host')await f.storage.transaction(['commandJournal'],'readwrite',async tx=>{
    const host=await tx.get('commandJournal','host:host');
    await tx.put('commandJournal',{...host,revoked:true},'host:host');
  });
  if(change==='excluded URL'){
    f.target.expectedUrl='https://example.com/private/current';
    f.sender.url=f.target.expectedUrl;request.target.expectedUrl=f.target.expectedUrl;
  }
  await fails(()=>f.service.runInstalledPageProgram(request,{documentId:'tool-document'}),code);
  assert.equal(f.sourceCalls,0);
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,0);
});

test('R1.12 explicit installed Page click uses the original Native runner and a separate manual receipt',async()=>{
  const f=fixture(),installed=await f.install();
  f.message(); // Only the original registered bootstrap establishes the Native marker.
  const request={programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,target:f.target};
  const response=await f.service.runInstalledPageProgram(request,{documentId:'tool-document'});
  assert.equal(response.state,'completed');
  assert.equal(f.executeCalls,1,'one real USER_SCRIPT evaluation, not a second runner');
  const manual=f.rows().find(row=>row.tag==='page-execution-v1'&&row.receiptId===response.receiptId);
  assert.equal(manual.source,'manual');
  assert.equal(manual.manualHostDocumentId,'tool-document');
  assert.equal(manual.installationId,installed.authorization.installationId);
  assert.equal(manual.manifestHash,installed.manifestHash);
  assert.equal(manual.state,'completed');
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed',
    'Native page_auto remains independently admitted in the same document');
  const receipts=f.rows().filter(row=>row.tag==='page-execution-v1');
  assert.equal(receipts.filter(row=>row.source==='page_auto').length,1);
  assert.equal(receipts.filter(row=>row.source==='manual').length,1);
  assert.equal(f.sourceCalls,2,'verified zero-resource retirement permits distinct manual and auto Native runs');
});

test('R1.12 unknown same-document managed UI cleanup blocks later Native source',async()=>{
  const f=fixture(),installed=await f.install();
  f.message();
  await f.service.runInstalledPageProgram({programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,target:f.target},{documentId:'tool-document'});
  assert.equal(f.sourceCalls,1);
  f.retirementError=Object.assign(new Error('original document cleanup unavailable'),{code:'E_EFFECT_UNKNOWN'});
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_UI_CLEANUP_FAILED');
  assert.equal(f.sourceCalls,1,'failed retirement cannot dispatch the next program source');
  const auto=f.rows().find(row=>row.tag==='page-execution-v1'&&row.source==='page_auto');
  assert.equal(auto.state,'failed');
  assert.equal(auto.dispatchedAt,undefined,'cleanup refusal must not create a dispatched Native receipt');
});

test('R1.12 manual Page refuses an invalid document or installation grant without execution',async()=>{
  const f=fixture(),installed=await f.install();f.message();
  const base={programId:'script',manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,target:f.target};
  await fails(()=>f.service.runInstalledPageProgram({...base,
    target:{...f.target,expectedUrl:'https://another.example/'}},{documentId:'tool-document'}),'E_DOCUMENT_STALE');
  await fails(()=>f.service.runInstalledPageProgram({...base,
    expectedGeneration:installed.authorization.generation+1},{documentId:'tool-document'}),'E_REVISION');
  assert.equal(f.executeCalls,0,'failed manual attempts must never inject source');
  assert.equal(f.rows().filter(row=>row.tag==='page-execution-v1').length,0);
});


// R1.3.2: Program-specific trusted selector storage on the ORIGINAL Page broker.
async function scrollConfigFixture(options={},builtinSource=fakeBuiltinSource){
  const f=fixture(),programId='opendesk.ai-scroll-navigation',revision=3;
  f.builtinSource=builtinSource;
  const candidate=await f.prepare('document-idle',{programId,revision,...options});
  const installed=await f.service.installPageProgram({programId,revision,
    manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null},{});
  const executionKey='R132-config-document',receiptNonce=crypto.randomUUID();
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',{
    tag:'page-execution-v1',namespace:'tool:test',programId,revision,
    executionKey,receiptNonce,browserSessionIncarnation:f.session,
    manifestHash:installed.manifestHash,sourceHash:installed.sourceHash,
    installationId:installed.authorization.installationId,
    grantGeneration:installed.authorization.generation,tabId:1,
    documentId:f.sender.documentId,state:'completed'
  },executionKey));
  const message={protocol:PAGE_BOOT_PROTOCOL,action:'page-config',
    operation:'read',programId,executionKey,receiptNonce};
  const site={origin:'https://example.com',pathScope:'/demo',
    mainSelector:'main',scrollSelector:'#thread',messageSelector:'',
    anchorSelector:'',enabled:true};
  return {f,installed,message,site};
}
const navigationFlags={regionTop:true,regionBottom:false,conversationTop:true,conversationBottom:false,floatingTop:true,turnPaging:true};
const scrollHostRequest=installed=>({programId:installed.programId,manifestHash:installed.manifestHash,
  installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation});
test('GrayDove Page runtime recovery preserves AI Scroll site rules and navigation settings',async()=>{
  const oldRuntime={...fakeBuiltinSource,sha256:grayDove208Bundle};
  const {f,installed,message,site}=await scrollConfigFixture({},oldRuntime);
  const request=scrollHostRequest(installed);
  const siteSaved=await f.service.handleBoot({...message,operation:'write',etag:'0',
    value:{version:1,sites:[site]}},f.sender);
  const before=await f.service.saveScrollNavigationSettings({...request,etag:siteSaved.etag,
    navigation:{...navigationFlags,floatingTop:false}},{});
  const installKey='page-installed:'+canonical(['tool:test',installed.programId]);
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const row=await tx.get('frameworkKV',installKey);
    await tx.put('frameworkKV',{...row,nativeState:'blocked',
      error:{code:'E_BUILTIN_VERSION_UNAVAILABLE'}},installKey);
  });
  f.native.clear();
  await fails(()=>f.service.readScrollSiteConfig(request,{}),'E_PAGE_AUTHORIZATION');
  f.builtinSource={...fakeBuiltinSource,sha256:grayDove209Bundle};
  f.restart();await f.service.reconcile();
  assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),before);
});

async function savedScrollHostFixture(){
  const result=await scrollConfigFixture(),{f,message,site,installed}=result;
  const saved=await f.service.handleBoot({...message,operation:'write',etag:'0',
    value:{version:1,sites:[site]}},f.sender);
  return {...result,saved,request:scrollHostRequest(installed)};
}
test('US-06 fixed reply preference survives old controls and can be explicitly turned off',async()=>{
  const {f,request,saved,site}=await savedScrollHostFixture();
  const enabled={...navigationFlags,turnPaging:false,showTurnCount:true,pinReplyNavigation:true};
  const first=await f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:enabled},{});
  assert.deepEqual(first.value,{version:1,sites:[site],navigation:enabled});
  let edited=first;
  const expected={...enabled};
  for(const [count,key] of [[5,'regionTop'],[6,'floatingTop'],[7,'conversationTop']]){
    expected[key]=false;
    const older=Object.fromEntries(Object.entries(expected).slice(0,count));
    edited=await f.service.saveScrollNavigationSettings({...request,etag:edited.etag,navigation:older},{});
    assert.deepEqual(edited.value.navigation,expected,
      'older settings preserve every unsupported option');
  }
  f.restart();
  assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),edited);
  const disabled=await f.service.saveScrollNavigationSettings({...request,etag:edited.etag,
    navigation:{...edited.value.navigation,pinReplyNavigation:false}},{});
  assert.equal(disabled.value.navigation.pinReplyNavigation,false);
});
test('US-06 frozen Page writer omitting navigation preserves current flags while updating sites',async()=>{
  const {f,request,message,site,saved}=await savedScrollHostFixture();
  const configured=await f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{});
  const legacyValue={version:1,sites:[{...site,enabled:false}]};
  const updated=await f.service.handleBoot({...message,operation:'write',etag:configured.etag,value:legacyValue},f.sender);
  assert.deepEqual(updated.value,{...legacyValue,navigation:navigationFlags});
  assert.deepEqual(await f.service.handleBoot({...message,operation:'write',etag:configured.etag,value:legacyValue},f.sender),updated);
  f.restart();
  assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),updated);
  const explicit=await f.service.handleBoot({...message,operation:'write',etag:updated.etag,
    value:{...legacyValue,navigation:{}}},f.sender);
  assert.deepEqual(explicit.value.navigation,Object.fromEntries(Object.keys(navigationFlags)
    .filter(key=>key!=='turnPaging').map(key=>[key,true])));
  const fromUI=await f.service.saveScrollNavigationSettings({...request,etag:explicit.etag,navigation:navigationFlags},{});
  assert.deepEqual(fromUI.value,{...legacyValue,navigation:navigationFlags});
});
test('US-06 stale frozen Page write cannot roll back a concurrent navigation update',async()=>{
  const {f,request,message,site,saved}=await savedScrollHostFixture();
  const configured=await f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{});
  const latest=await f.service.saveScrollNavigationSettings({...request,etag:configured.etag,
    navigation:{...navigationFlags,regionTop:false}},{});
  await fails(()=>f.service.handleBoot({...message,operation:'write',etag:configured.etag,
    value:{version:1,sites:[{...site,enabled:false}]}},f.sender),'E_CONFIG_CONFLICT');
  assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),latest);
});
test('US-05 cross-site disable, restore and delete require no target and preserve navigation',async()=>{
  const {f,request,site,saved}=await savedScrollHostFixture();
  let current=await f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{});
  f.target.expectedUrl='https://unrelated.test/';
  const reads=f.tabReads,executes=f.executeCalls;
  for(const enabled of [false,true]){
    current=await f.service.saveScrollSiteRule({...request,etag:current.etag,
      ...(enabled?{}:{target:structuredClone(f.target)}),
      editKey:site.origin+'\n'+site.pathScope,rule:{...site,enabled}},{});
    assert.equal(current.value.sites[0].enabled,enabled);
    assert.deepEqual(current.value.navigation,navigationFlags);
  }
  current=await f.service.saveScrollSiteRule({...request,etag:current.etag,
    editKey:site.origin+'\n'+site.pathScope,rule:null},{});
  assert.deepEqual(current.value,{version:1,sites:[],navigation:navigationFlags});
  assert.equal(f.tabReads,reads);assert.equal(f.executeCalls,executes);
  assert.equal(f.permissionRequests.length,0);
});
test('US-05 dormant scope can be disabled or deleted but restoration has an explicit scope error',async()=>{
  const {f,request,site,saved,message}=await savedScrollHostFixture();
  const dormant={...site,origin:'https://formerly-approved.test'};
  const configKey='page-config:'+canonical(['tool:test',message.programId]);
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',{
    tag:'page-config-v1',etag:saved.etag,value:{version:1,sites:[dormant]}
  },configKey));
  const editKey=dormant.origin+'\n'+dormant.pathScope;
  const disabled=await f.service.saveScrollSiteRule({...request,etag:saved.etag,editKey,
    rule:{...dormant,enabled:false}},{});
  await fails(()=>f.service.saveScrollSiteRule({...request,etag:disabled.etag,editKey,rule:dormant},{}),
    'E_SCROLL_RESTORE_SCOPE');
  const removed=await f.service.saveScrollSiteRule({...request,etag:disabled.etag,editKey,rule:null},{});
  assert.deepEqual(removed.value.sites,[]);
});
test('US-05 selector and scope edits never use the enabled-toggle bypass',async()=>{
  const {f,request,site,saved}=await savedScrollHostFixture();
  for(const patch of [{mainSelector:'#changed'},{pathScope:'/other'},{origin:'https://other.test'}]){
    await fails(()=>f.service.saveScrollSiteRule({...request,etag:saved.etag,
      editKey:site.origin+'\n'+site.pathScope,rule:{...site,enabled:false,...patch}},{}),'E_SCHEMA');
  }
  await fails(()=>f.service.saveScrollSiteRule({...request,etag:saved.etag,
    target:{...f.target,documentId:'old-document'},editKey:site.origin+'\n'+site.pathScope,
    rule:{...site,mainSelector:'#changed'}},{}),'E_DOCUMENT_STALE');
  assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),saved);
});
test('US-06 navigation shares the config CAS, preserves sites and survives restart',async()=>{
  const {f,request,saved}=await savedScrollHostFixture();
  const result=await f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{});
  assert.deepEqual(result.value.sites,saved.value.sites);
  assert.deepEqual(result.value.navigation,navigationFlags);
  await fails(()=>f.service.saveScrollNavigationSettings({...request,etag:saved.etag,
    navigation:{...navigationFlags,regionTop:false}},{}),'E_CONFIG_CONFLICT');
  await fails(()=>f.service.saveScrollSiteRule({...request,etag:saved.etag,editKey:null,rule:null},{}),'E_CONFIG_CONFLICT');
  f.restart();assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),result);
  assert.equal(f.rows().filter(row=>row.tag==='page-config-v1').length,1);
  assert.equal(f.permissionRequests.length,0);
});
test('US-06 navigation rejects extra request fields and invalid flags before writing',async()=>{
  const {f,request,saved}=await savedScrollHostFixture();
  for(const navigation of [null,[],{regionTop:'true'},{unapproved:true}])
    await fails(()=>f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation},{}),'E_CONFIG_SCHEMA');
  await fails(()=>f.service.saveScrollNavigationSettings({...request,etag:saved.etag,
    navigation:navigationFlags,target:f.target},{}),'E_SCHEMA');
  assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),saved);
});
test('US-06 simultaneous site and navigation writes cannot overwrite each other',async()=>{
  const {f,request,saved,site}=await savedScrollHostFixture();
  const outcomes=await Promise.allSettled([
    f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{}),
    f.service.saveScrollSiteRule({...request,etag:saved.etag,editKey:site.origin+'\n'+site.pathScope,
      rule:{...site,enabled:false}},{}),
  ]);
  const accepted=outcomes.filter(row=>row.status==='fulfilled'),rejected=outcomes.filter(row=>row.status==='rejected');
  assert.equal(accepted.length,1);assert.equal(rejected.length,1);
  assert.equal(rejected[0].reason.code,'E_CONFIG_CONFLICT');
  assert.deepEqual(await f.service.readScrollSiteConfig(request,{}),accepted[0].value);
});
for(const scenario of ['identity','generation','permission','native','host','late permission','late identity'])
test('US-06 config write fences '+scenario,async()=>{
  const {f,request,saved}=await savedScrollHostFixture();
  let expected='E_PAGE_AUTHORIZATION';
  if(scenario==='identity'){request.installationId='another-install';expected='E_REVISION';}
  if(scenario==='generation'){request.expectedGeneration--;expected='E_REVISION';}
  if(scenario==='permission'){f.granted=false;expected='E_PERMISSION';}
  if(scenario==='native')f.native.clear();
  if(scenario==='host'){
    await f.storage.transaction(['commandJournal'],'readwrite',async tx=>{
      const host=await tx.get('commandJournal','host:host');host.revoked=true;await tx.put('commandJournal',host,'host:host');
    });expected='E_OWNER';
  }
  if(scenario.startsWith('late')){
    const contains=f.api.permissions.contains;let checks=0;
    f.api.permissions.contains=async input=>{
      if(++checks===3){
        if(scenario==='late permission')f.granted=false;
        else await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
          const key='page-installed:'+canonical(['tool:test',request.programId]);
          const row=await tx.get('frameworkKV',key);row.token='replacement';await tx.put('frameworkKV',row,key);
        });
      }
      return contains(input);
    };
    if(scenario==='late permission')expected='E_PERMISSION';
  }
  await fails(()=>f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{}),expected);
  assert.deepEqual(f.rows().find(row=>row.tag==='page-config-v1').value,saved.value);
});
for(const scenario of ['abort','commit lost reply','typed storage error','commit authorization error','read authorization error','read throws','read mismatch'])
test('US-06 unknown write is explicit without automatic replay: '+scenario,async()=>{
  const {f,request,saved}=await savedScrollHostFixture();
  const transaction=f.storage.transaction.bind(f.storage);let committed=false,writes=0;
  f.storage.transaction=async(stores,mode,work)=>{
    const result=await transaction(stores,mode,async tx=>{
      const put=tx.put,get=tx.get;
      tx.put=async(store,value,key)=>{
        if(value?.tag==='page-config-v1'){
          writes++;if(scenario==='abort')throw Error('transaction aborted');
          committed=true;
        }
        return put(store,value,key);
      };
      tx.get=async(store,key)=>{
        const row=await get(store,key);
        if(mode==='readonly'&&committed&&row?.tag==='page-config-v1'){
          if(scenario==='read throws')throw Error('readback unavailable');
          if(scenario==='read authorization error')throw new FoundationError('E_PAGE_AUTHORIZATION','readback rejected');
          if(scenario==='read mismatch')row.etag='unconfirmed';
        }
        return row;
      };
      return work(tx);
    });
    if(mode==='readwrite'&&committed&&scenario==='commit lost reply')throw Error('reply lost');
    if(mode==='readwrite'&&committed&&scenario==='typed storage error')throw new FoundationError('E_STORAGE','receipt lost');
    if(mode==='readwrite'&&committed&&scenario==='commit authorization error')throw new FoundationError('E_PAGE_AUTHORIZATION','commit reply rejected');
    return result;
  };
  await fails(()=>f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{}),'E_CONFIG_UNKNOWN');
  assert.equal(writes,1);
  f.storage.transaction=transaction;
  const current=await f.service.readScrollSiteConfig(request,{});
  assert.deepEqual(current.value,scenario==='abort'?saved.value:{...saved.value,navigation:navigationFlags});
});
test('US-06 revocation during native preflight remains fenced even after Chrome permission returns',async()=>{
  const {f,request,saved}=await savedScrollHostFixture();
  const getScripts=f.api.userScripts.getScripts;let revoke;
  f.api.userScripts.getScripts=async input=>{
    const scripts=await getScripts(input);
    f.api.userScripts.getScripts=getScripts;
    revoke=f.service.revokePermissions({origins:['https://example.com/*']});
    return scripts;
  };
  await assert.rejects(()=>f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{}),
    error=>['E_PAGE_AUTHORIZATION','E_REVISION'].includes(error.code));
  await revoke;
  assert.deepEqual(f.rows().find(row=>row.tag==='page-config-v1').value,saved.value);
});
for(const method of ['navigation','site'])for(const loss of ['permission','installation','host'])
test('US-05/06 post-commit '+loss+' loss is unknown, never a safe rejection: '+method,async()=>{
  const {f,request,saved,site}=await savedScrollHostFixture();
  const transaction=f.storage.transaction.bind(f.storage);let writes=0;
  f.storage.transaction=async(stores,mode,work)=>{
    let config=false;
    const result=await transaction(stores,mode,async tx=>{
      const put=tx.put;tx.put=async(store,value,key)=>{
        if(value?.tag==='page-config-v1'){config=true;writes++;}
        return put(store,value,key);
      };return work(tx);
    });
    if(config){
      if(loss==='permission')f.granted=false;
      if(loss==='installation')await transaction(['frameworkKV'],'readwrite',async tx=>{
        const key='page-installed:'+canonical(['tool:test',request.programId]);
        const row=await tx.get('frameworkKV',key);row.token='replacement';await tx.put('frameworkKV',row,key);
      });
      if(loss==='host')await transaction(['commandJournal'],'readwrite',async tx=>{
        const host=await tx.get('commandJournal','host:host');host.revoked=true;await tx.put('commandJournal',host,'host:host');
      });
    }
    return result;
  };
  await fails(()=>method==='navigation'?
    f.service.saveScrollNavigationSettings({...request,etag:saved.etag,navigation:navigationFlags},{}):
    f.service.saveScrollSiteRule({...request,etag:saved.etag,editKey:site.origin+'\n'+site.pathScope,
      rule:{...site,enabled:false}},{}),'E_CONFIG_UNKNOWN');
  assert.equal(writes,1);
  const current=f.rows().find(row=>row.tag==='page-config-v1');
  assert.notEqual(current.etag,saved.etag);
  assert.deepEqual(current.value,method==='navigation'?{...saved.value,navigation:navigationFlags}:
    {...saved.value,sites:[{...site,enabled:false}]});
});
for(const scenario of ['valid second tab','wrong document','cached document','navigated after validation','cached after validation','revoked during validation','DOM rejected'])
test('US-05 selector validation binds its own installed document: '+scenario,async()=>{
  const {f,request,site,saved,message}=await savedScrollHostFixture();
  const executionKey=message.executionKey;
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const execution=await tx.get('frameworkKV',executionKey);
    execution.managedUI={worldId:'target-world'};await tx.put('frameworkKV',execution,executionKey);
    const key='page-installed:'+canonical(['tool:test',request.programId]);
    const row=await tx.get('frameworkKV',key);
    row.lastExecution={managedUI:{worldId:'another-tab-world'}};await tx.put('frameworkKV',row,key);
  });
  const target=structuredClone(f.target);let executions=0,revoke;
  if(scenario==='wrong document')target.documentId='obsolete';
  if(scenario==='cached document')f.documentLifecycle='cached';
  f.api.userScripts.execute=async input=>{
    executions++;
    assert.deepEqual(input.target,{tabId:target.tabId,documentIds:[target.documentId]});
    assert.equal(input.world,'USER_SCRIPT');assert.equal(input.worldId,'target-world');
    if(scenario==='navigated after validation')f.navigate('new-document');
    if(scenario==='cached after validation')f.documentLifecycle='cached';
    if(scenario==='revoked during validation')revoke=f.service.revokePermissions({origins:['https://example.com/*']});
    return [{frameId:0,documentId:target.documentId,result:{ok:scenario!=='DOM rejected'}}];
  };
  const save=()=>f.service.saveScrollSiteRule({...request,target,etag:saved.etag,
    editKey:site.origin+'\n'+site.pathScope,rule:{...site,mainSelector:'#new-main'}},{});
  if(scenario==='valid second tab')assert.equal((await save()).value.sites[0].mainSelector,'#new-main');
  else{
    await assert.rejects(save,error=>scenario==='revoked during validation'?
      ['E_REVISION','E_PAGE_AUTHORIZATION'].includes(error.code):
      error.code===(scenario==='DOM rejected'?'E_CONFIG_DOM':'E_DOCUMENT_STALE'));
    assert.deepEqual(f.rows().find(row=>row.tag==='page-config-v1').value,saved.value);
  }
  await revoke;
  assert.equal(executions,['wrong document','cached document'].includes(scenario)?0:1);
});
test('R132 installed Page config survives readback/restart and uses CAS with idempotent retry',async()=>{
  const {f,message,site}=await scrollConfigFixture();
  assert.deepEqual(await f.service.handleBoot(message,f.sender),{etag:'0',value:{version:1,sites:[]}});
  const value={version:1,sites:[site]};
  const saved=await f.service.handleBoot({...message,operation:'write',etag:'0',value},f.sender);
  assert.ok(saved.etag&&saved.etag!=='0');assert.deepEqual(saved.value,value);
  assert.deepEqual(await f.service.handleBoot({...message,operation:'write',etag:'0',value},f.sender),saved);
  await fails(()=>f.service.handleBoot({...message,operation:'write',etag:'0',
    value:{version:1,sites:[{...site,mainSelector:'#different'}]}},f.sender),'E_CONFIG_CONFLICT');
  assert.deepEqual(await f.service.handleBoot(message,f.sender),saved);
  f.restart();
  assert.deepEqual(await f.service.handleBoot(message,f.sender),saved);
});
test('R132 config cannot edit unapproved sites or impersonate another execution',async()=>{
  const {f,message,site}=await scrollConfigFixture();
  const unauthorized={version:1,sites:[{...site,origin:'https://unapproved.test'}]};
  await fails(()=>f.service.handleBoot({...message,operation:'write',etag:'0',value:unauthorized},f.sender),
    'E_PAGE_AUTHORIZATION');
  await fails(()=>f.service.handleBoot({...message,receiptNonce:'wrong'},f.sender),
    'E_PAGE_AUTHORIZATION');
  await fails(()=>f.service.handleBoot({...message,programId:'other'},f.sender),'E_OWNER');
  await fails(()=>f.service.handleBoot({...message,sourceUtf8:'evil'},f.sender),'E_SCHEMA');
  assert.deepEqual(await f.service.handleBoot(message,f.sender),{etag:'0',value:{version:1,sites:[]}});
});
test('R134 dormant rules survive scope contraction but cannot be edited without current authorization',async()=>{
  const {f,message,site}=await scrollConfigFixture();
  const dormant={...site,origin:'https://unapproved.test'};
  // Persisted user data from a formerly approved wider installation.
  const configKey='page-config:'+canonical(['tool:test',message.programId]);
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',{
    tag:'page-config-v1',namespace:'tool:test',programId:message.programId,
    etag:'wider-scope',value:{version:1,sites:[dormant]}
  },configKey));
  const read=await f.service.handleBoot(message,f.sender);
  const saved=await f.service.handleBoot({...message,operation:'write',etag:read.etag,
    value:{version:1,sites:[dormant,site]}},f.sender);
  assert.deepEqual(saved.value.sites,[dormant,site]);
  await fails(()=>f.service.handleBoot({...message,operation:'write',etag:saved.etag,
    value:{version:1,sites:[{...dormant,mainSelector:'#changed'},site]}},f.sender),'E_PAGE_AUTHORIZATION');
  const deleted=await f.service.handleBoot({...message,operation:'write',etag:saved.etag,
    value:{version:1,sites:[site]}},f.sender);
  assert.deepEqual(deleted.value.sites,[site]);
  await fails(()=>f.service.handleBoot({...message,operation:'write',etag:deleted.etag,
    value:{version:1,sites:[dormant,site]}},f.sender),'E_PAGE_AUTHORIZATION');
});
test('R132 disabling or revoking original install instantly fences saved config access',async()=>{
  const {f,message,installed}=await scrollConfigFixture();
  await f.service.setInstalledPageEnabled({programId:message.programId,
    manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    enabled:false},{});
  await fails(()=>f.service.handleBoot(message,f.sender),'E_PAGE_AUTHORIZATION');
});

test('R133 custom Origin candidate remains read-only, requires exact installed identity, and never revives a disabled Page',async()=>{
  const f=fixture(),base=await realScrollPackage(),{programId,revision}=base;
  const installed=await f.service.importPageInstallPackage({package:base,
    expectedInstalledManifestHash:null,expectedGeneration:null},{});
  const request={programId,origin:'https://custom.example.org',pathScope:'/chat',
    expectedInstalledManifestHash:installed.manifestHash,
    expectedGeneration:installed.authorization.generation};
  const initialWrites=f.writes.length,initialRegister=f.registerCalls;
  const pkg=await f.service.prepareScrollSitePackage(request,{});
  assert.equal(pkg.programId,programId);
  assert.ok(pkg.revision>=1000000000);
  assert.equal(pkg.version,base.version+'+site.r'+pkg.revision);
  assert.deepEqual(pkg.pageRules.matches,[
    ...base.pageRules.matches,'https://custom.example.org:443/chat',
    'https://custom.example.org:443/chat?*','https://custom.example.org:443/chat/*'
  ]);
  assert.equal(f.writes.length,initialWrites,'preparing review cannot write installation');
  assert.equal(f.registerCalls,initialRegister,'preparing review cannot register USER_SCRIPT');
  assert.equal(f.permissionRequests.length,0,'preparing review cannot request Chrome permissions');
  assert.equal(f.installation(programId).revision,revision,'only original Installer can authorize new revision');
  await fails(()=>f.service.prepareScrollSitePackage({...request,expectedGeneration:0},{}),'E_REVISION');
  await fails(()=>f.service.prepareScrollSitePackage({...request,origin:'https://chatgpt.com'},{}),
    'E_SITE_ALREADY_ALLOWED');
  f.granted=false;
  await fails(()=>f.service.prepareScrollSitePackage(request,{}),'E_PERMISSION');
  f.granted=true;
  await f.service.setInstalledPageEnabled({programId,manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,
    expectedGeneration:installed.authorization.generation,enabled:false},{});
  await fails(()=>f.service.prepareScrollSitePackage(request,{}),'E_REVISION');
  await fails(()=>f.service.prepareScrollSitePackage({...request,
    expectedGeneration:f.installation(programId).authorization.generation},{}),'E_PAGE_AUTHORIZATION');
});

async function realScrollSiteFixture(){
  const f=fixture(),base=await realScrollPackage();
  const installed=await f.service.importPageInstallPackage({package:base,
    expectedInstalledManifestHash:null,expectedGeneration:null},{});
  const request={programId:base.programId,origin:'https://custom.example.org',pathScope:'/chat',
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation};
  const pkg=await f.service.prepareScrollSitePackage(request,{});
  return {f,base,installed,request,pkg};
}
test('R134 real built package scope review is stable and never occupies the official revision',async()=>{
  const {f,base,installed,request,pkg}=await realScrollSiteFixture();
  assert.deepEqual(await f.service.prepareScrollSitePackage(request,{}),pkg);
  assert.notEqual(pkg.revision,base.revision);
  assert.notEqual(pkg.sourceHash,base.sourceHash);
  const expanded=await f.service.importPageInstallPackage({package:pkg,
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation},{});
  assert.equal(expanded.ready,true);
  assert.deepEqual(expanded.pageRules,pkg.pageRules);
  const another=await f.service.prepareScrollSitePackage({...request,origin:'https://second.example.org',
    expectedInstalledManifestHash:expanded.manifestHash,expectedGeneration:expanded.authorization.generation},{});
  assert.notEqual(another.revision,pkg.revision);
  assert.ok(another.pageRules.matches.includes('https://custom.example.org:443/chat'));
  // Official immutable r4 is still free and usable after a locally reviewed variant.
  const official=await f.service.importPageInstallPackage({package:base,
    expectedInstalledManifestHash:expanded.manifestHash,expectedGeneration:expanded.authorization.generation},{});
  assert.equal(official.revision,base.revision);
  assert.equal(official.sourceHash,base.sourceHash);
  assert.equal(official.ready,true);
  await fails(()=>f.service.importPageInstallPackage({package:another,
    expectedInstalledManifestHash:expanded.manifestHash,expectedGeneration:expanded.authorization.generation},{}),'E_REVISION');
});
test('R134 denied new origin leaves the original real package and native registration untouched',async()=>{
  const {f,installed,pkg}=await realScrollSiteFixture(),original=structuredClone(f.native);
  f.api.permissions.contains=async({origins})=>!origins.includes('https://custom.example.org/*');
  await fails(()=>f.service.importPageInstallPackage({package:pkg,
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation},{}),'E_PERMISSION');
  assert.equal(f.installation(installed.programId).manifestHash,installed.manifestHash);
  assert.deepEqual(f.native,original);
  assert.equal(f.executeCalls,0);
});
test('R134 immutable scope candidate collision fails without changing the previous installation',async()=>{
  const {f,base,installed,request,pkg}=await realScrollSiteFixture();
  await f.dependencies.importPageCandidate({programId:base.programId,revision:pkg.revision,
    entryFormat:base.entryFormat,sourceUtf8:base.sourceUtf8,lockId:null,importSourceUrl:null,pageRules:base.pageRules},{});
  await fails(()=>f.service.prepareScrollSitePackage(request,{}),'E_REVISION');
  await fails(()=>f.service.importPageInstallPackage({package:pkg,
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation},{}),'E_REQUEST_CONFLICT');
  assert.equal(f.installation(base.programId).manifestHash,installed.manifestHash);
  assert.equal(f.installation(base.programId).ready,undefined);
  assert.equal(f.installation(base.programId).nativeState,'registered');
});
for(const failure of ['throw','mismatched readback'])
test('R134 failed native scope upgrade retains and verifies the old immutable install: '+failure,async()=>{
  const {f,installed,pkg}=await realScrollSiteFixture();
  const register=f.api.userScripts.register;let first=true;
  f.api.userScripts.register=async scripts=>{
    if(first){first=false;if(failure==='throw')throw Error('native registration failure');
      return register(scripts.map(row=>({...row,matches:['https://wrong.example/*']})));}
    return register(scripts);
  };
  await fails(()=>f.service.importPageInstallPackage({package:pkg,
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation},{}),'E_EFFECT_UNKNOWN');
  const restored=f.installation(installed.programId);
  assert.equal(restored.manifestHash,installed.manifestHash);
  assert.equal(restored.authorization.installationId,installed.authorization.installationId);
  assert.ok(restored.authorization.generation>installed.authorization.generation);
  assert.equal(restored.nativeState,'registered');
  assert.deepEqual(f.native.get(restored.nativeId).matches,installed.pageRules.matches);
  assert.equal(f.executeCalls,0,'restoring a bootstrap must never replay program source');
});

test('R134 coarse Chrome host grants cannot execute Scroll source on an unreviewed port',async()=>{
  const {f,base}=await realScrollSiteFixture();
  const url='https://chatgpt.com:444/c/test';
  f.target.expectedUrl=url;f.sender.url=url;
  await fails(()=>f.service.handleBoot(f.message(base.programId),f.sender),'E_PERMISSION');
  assert.equal(f.executeCalls,0);
});

// Four reproduced Host regressions; no real Chrome or source replay.
for(const revokedInstall of [false,true])
test('R134 failed upgrade compensates after review Host revocation, without reviving a revoked install: '+revokedInstall,async()=>{
  const {f,installed,pkg}=await realScrollSiteFixture();
  const register=f.api.userScripts.register;let first=true,revocation;
  f.api.userScripts.register=async scripts=>{
    if(!first)return register(scripts);
    first=false;
    await f.storage.transaction(['commandJournal'],'readwrite',async tx=>{
      const host=await tx.get('commandJournal','host:host');
      await tx.put('commandJournal',{...host,revoked:true},'host:host');
    });
    if(revokedInstall){
      f.granted=false;
      // Synchronous removal epoch fences compensation before queued revocation.
      revocation=f.service.revokePermissions({origins:['https://chatgpt.com/*']});
    }
    throw Error('native registration failure');
  };
  await fails(()=>f.service.importPageInstallPackage({package:pkg,
    expectedInstalledManifestHash:installed.manifestHash,expectedGeneration:installed.authorization.generation},{}),'E_EFFECT_UNKNOWN');
  if(revocation)await revocation;
  const after=f.installation(installed.programId);
  if(revokedInstall){
    assert.equal(after.authorization.status,'suspended');
    assert.equal(after.nativeState,'blocked');assert.equal(f.native.size,0);
  }else{
    assert.equal(after.manifestHash,installed.manifestHash);
    assert.equal(after.authorization.installationId,installed.authorization.installationId);
    assert.ok(after.authorization.generation>installed.authorization.generation);
    assert.equal(after.nativeState,'registered');
    assert.deepEqual(f.native.get(after.nativeId).matches,installed.pageRules.matches);
  }
  assert.equal(f.executeCalls,0);assert.equal(f.sourceCalls,0);
});

for(const scope of ['exact','excluded descendant','covered prefix','disjoint exclusion'])
test('R134 config requires the complete prefix to be covered: '+scope,async()=>{
  const match=scope==='exact'?'https://example.com/demo':'https://example.com/*';
  const exclude=scope==='excluded descendant'?'https://example.com/demo/private/*':
    scope==='disjoint exclusion'?'https://example.com/other/*':null;
  const sourceUtf8='// ==UserScript==\n// @match '+match+'\n'+
    (exclude?'// @exclude-match '+exclude+'\n':'')+
    '// @noframes\n// @run-at document-idle\n// ==/UserScript==\nasync function main(){return 42;}';
  const {f,message,site}=await scrollConfigFixture({sourceUtf8});
  const write=()=>f.service.handleBoot({...message,operation:'write',etag:'0',value:{version:1,sites:[site]}},f.sender);
  if(scope==='exact'||scope==='excluded descendant'){
    await fails(write,'E_PAGE_AUTHORIZATION');
    assert.deepEqual(await f.service.handleBoot(message,f.sender),{etag:'0',value:{version:1,sites:[]}});
  }else assert.deepEqual((await write()).value.sites,[site]);
});

for(const field of ['matches','excludeMatches','runAt','allFrames','world','worldId','js'])
test('R134 list blocks same-id registration drift without reconciliation: '+field,async()=>{
  const f=fixture(),installed=await f.install(),native=f.native.get(installed.nativeId);
  native[field]={matches:['https://wrong.example/*'],excludeMatches:['https://example.com/private/*'],
    runAt:'document_start',allFrames:true,world:'MAIN',worldId:'wrong',js:[{code:'changed'}]}[field];
  const before={db:f.snapshot(),native:structuredClone(f.native),writes:f.writes.length,
    register:f.registerCalls,unregister:f.unregisterCalls,execute:f.executeCalls};
  const result=await f.service.listPagePrograms({},{}),row=result.installed[0];
  assert.equal(row.nativeState,'blocked');assert.equal(row.ready,false);
  assert.equal(row.error.code,'E_PAGE_INSTALLATION');assert.deepEqual(result.catalog[0].installed,row);
  assert.deepEqual({db:f.snapshot(),native:f.native,writes:f.writes.length,
    register:f.registerCalls,unregister:f.unregisterCalls,execute:f.executeCalls},before);
});


test('R15 legacy enable request cannot mutate a byte-identical reinstall',async()=>{
  const f=fixture(),first=await f.install();
  const legacy={programId:'script',manifestHash:first.manifestHash,
    expectedGeneration:first.authorization.generation,enabled:false};
  const {enabled,...identity}=legacy;
  await f.service.uninstallPageProgram({...identity,installationId:first.authorization.installationId},{});
  const again=await f.service.installPageProgram({programId:'script',revision:1,
    manifestHash:first.manifestHash,expectedInstalledManifestHash:null},{});
  assert.equal(again.manifestHash,first.manifestHash);
  assert.equal(again.authorization.generation,first.authorization.generation);
  assert.notEqual(again.authorization.installationId,first.authorization.installationId);
  const before=f.snapshot();
  await fails(()=>f.service.setInstalledPageEnabled(legacy,{}),'E_SCHEMA');
  for(const enabled of [false,true])await fails(()=>f.service.setInstalledPageEnabled({
    ...legacy,enabled,installationId:first.authorization.installationId},{}),'E_REVISION');
  assert.deepEqual(f.snapshot(),before);
});

test('R15 missing or wrong installation identity cannot enable or disable',async()=>{
  const f=fixture(),row=await f.install(),before=f.snapshot();
  for(const enabled of [false,true]){
    const request={programId:row.programId,manifestHash:row.manifestHash,
      expectedGeneration:row.authorization.generation,enabled};
    await fails(()=>f.service.setInstalledPageEnabled(request,{}),'E_SCHEMA');
    for(const installationId of [undefined,null,'','wrong-installation'])
      await fails(()=>f.service.setInstalledPageEnabled({...request,installationId},{}),'E_REVISION');
  }
  assert.deepEqual(f.snapshot(),before);
});

for(const changed of ['installationId','generation'])test('R15 enable transaction rechecks '+changed,async()=>{
  const f=fixture(),row=await f.install();
  const request={programId:row.programId,manifestHash:row.manifestHash,
    installationId:row.authorization.installationId,expectedGeneration:row.authorization.generation,enabled:true};
  let concurrent;
  f.api.permissions.contains=async()=>{
    await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
      const key='page-installed:'+canonical([f.installation().namespace,row.programId]);
      const current=await tx.get('frameworkKV',key);
      current.authorization[changed]=changed==='generation'?current.authorization.generation+1:crypto.randomUUID();
      await tx.put('frameworkKV',current,key);
    });
    concurrent=f.snapshot();return true;
  };
  const registers=f.registerCalls;
  await fails(()=>f.service.setInstalledPageEnabled(request,{}),'E_REVISION');
  assert.deepEqual(f.snapshot(),concurrent);
  assert.equal(f.registerCalls,registers);
});


const committed=f=>({tabId:f.target.tabId,frameId:0,documentId:f.target.documentId,url:f.target.expectedUrl});
const startupOrderCases=[
  {name:'specific pattern matches the current URL',path:'/demo',expected:['mixed','general'],priorities:[1,2]},
  {name:'only the wildcard pattern matches',path:'/plain',expected:['general','mixed'],priorities:[2,2]},
  {name:'the queued URL changes',path:'/demo',nextPath:'/plain',expected:['general','mixed'],priorities:[undefined,undefined]},
  {name:'a general startup has already yielded',path:'/demo',extra:true,expected:['mixed','general','specific'],priorities:[1,2,1]}
];
for(const {name,path,nextPath,extra,expected,priorities} of startupOrderCases)test('automatic priority when '+name,async()=>{
  const f=fixture();
  await f.install();
  await installAnother(f,'held');
  await installAnother(f,'general','*://*/*');
  await installAnother(f,'mixed','*://*/*\n// @match https://example.com/demo*');
  if(extra)await installAnother(f,'specific','https://example.com/demo*');
  f.target.expectedUrl=f.sender.url='https://example.com'+path;

  const gates=Object.fromEntries(['script','held',...expected].map(id=>[id,deferred()]));
  const started=[],compiled=new Set(),runs=[];
  f.completionGate=input=>{
    const id=executionProgram(f,input);
    started.push(id);
    return gates[id]?.promise;
  };
  const start=id=>{
    const run=f.service.handleBoot(f.message(id),f.sender);
    runs.push(run);
    run.catch(()=>{});
  };
  try{
    start('script');
    start('held');
    await reaches(()=>started.length>=2);
    f.afterCompilation=desired=>compiled.add(desired.candidate.manifest.programId);
    start('general');
    start('mixed');
    if(extra)start('specific');
    await reaches(()=>expected.every(id=>compiled.has(id)));
    await new Promise(setImmediate);
    assert.equal(started.length,2,'both parent leases remain occupied');

    if(nextPath){
      f.target.expectedUrl='https://example.com'+nextPath;
      f.service.invalidateHistoryRoute(committed(f));
    }
    gates.held.resolve();
    for(const [index,id] of expected.entries()){
      await reaches(()=>started.length>=index+3);
      assert.deepEqual(started.slice(2),expected.slice(0,index+1));
      gates[id].resolve();
    }
    await Promise.all(runs.slice(2));
    const timings=expected.map(id=>f.rows().find(row=>row.tag==='page-execution-v1'&&row.programId===id).result.startupTimings);
    assert.deepEqual(timings.map(value=>value.schedulerSitePriority),priorities);
    assert.ok(timings.every(value=>value.schedulerReadyActiveLeases===2));
    const first=timings[0];
    assert.ok(first.schedulerReadyAtMs<=first.schedulerLastReleaseAtMs);
    assert.ok(first.schedulerLastReleaseAtMs<=first.schedulerLeaseAcquiredAtMs);
  }finally{
    Object.values(gates).forEach(gate=>gate.resolve());
    await Promise.allSettled(runs);
  }
});

test('scheduler timeline separates early preparation age from a real held lease',async()=>{
  const f=fixture();await f.install();await installAnother(f,'second');await installAnother(f,'third');
  await f.service.hintPreparation(committed(f));
  const gates={script:deferred(),second:deferred()};
  f.completionGate=input=>gates[executionProgram(f,input)]?.promise;
  const first=f.service.handleBoot(f.message(),f.sender),second=f.service.handleBoot(f.message('second'),f.sender);
  for(const run of [first,second])run.catch(()=>{});
  let third;
  try{
    await reaches(()=>f.sourceCalls===2);
    third=f.service.handleBoot(f.message('third'),f.sender);third.catch(()=>{});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(f.sourceCalls,2,'diagnostics cannot admit a third held lease');
    gates.second.resolve();await second;await third;
    const t=f.rows().find(row=>row.tag==='page-execution-v1'&&row.programId==='third').result.startupTimings;
    assert.equal(t.schedulerClockOrigin,performance.timeOrigin);
    for(const key of ['bootRequestQueuedAtMs','sourcePreparationReadyAtMs','schedulerQueuedAtMs','schedulerReadyAtMs','schedulerLeaseAcquiredAtMs','schedulerWorkStartedAtMs','schedulerBootStartedAtMs','schedulerLastReleaseAtMs'])assert.ok(Number.isFinite(t[key]),key);
    assert.ok(t.sourcePreparationReadyAtMs<=t.bootRequestQueuedAtMs,'early hint predates this real request');
    assert.ok(t.bootRequestQueuedAtMs<=t.schedulerQueuedAtMs&&t.schedulerQueuedAtMs<=t.schedulerReadyAtMs);
    assert.ok(t.schedulerReadyAtMs<=t.schedulerLastReleaseAtMs&&t.schedulerLastReleaseAtMs<=t.schedulerLeaseAcquiredAtMs);
    assert.ok(t.schedulerLeaseAcquiredAtMs<=t.schedulerWorkStartedAtMs&&t.schedulerWorkStartedAtMs<=t.schedulerBootStartedAtMs);
    assert.equal(t.schedulerReadyActiveLeases,2);
    assert.equal(t.schedulerHintUsed,1);
    assert.equal(t.queueWaitMs,t.schedulerBootStartedAtMs-t.sourcePreparationReadyAtMs,'legacy age is preserved honestly');
    gates.script.resolve();await first;
    assert.equal(f.sourceCalls,3,'each independent owner still executes exactly once');
  }finally{Object.values(gates).forEach(g=>g.resolve());await Promise.allSettled([first,second,...(third?[third]:[])]);}
});
test('early preparation is pure, consumed once and retains fresh boot verification',async()=>{
  const f=fixture();await f.install();let compiled=0;f.afterCompilation=()=>{compiled++;};
  const before=f.snapshot(),worlds=structuredClone(f.worlds),nativeReads=f.nativeReads;
  await f.service.hintPreparation(committed(f));
  assert.equal(compiled,1);assert.deepEqual(f.snapshot(),before);
  assert.deepEqual(f.worlds,worlds);assert.equal(f.executeCalls,0);assert.equal(f.injections.length,0);
  assert.equal(f.nativeReads,nativeReads,'hint cannot probe or mutate native registration');
  const reads=f.storedCandidateReads;
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(compiled,1,'real bootstrap claims the invocation-local handle');
  assert.ok(f.storedCandidateReads>reads,'boot still reads fresh source');
  assert.ok(f.injections.some(row=>row.stage==='bootstrap'),'real marker is checked');
  await f.service.hintPreparation(committed(f));
  await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_REQUEST_CONFLICT');
  assert.equal(compiled,2,'duplicate boot uses fallback but cannot consume the hint twice');
  assert.equal(f.sourceCalls,1);
});
test('early preparation failure is discarded without suspension and boot falls back',async()=>{
  const f=fixture();await f.install();const before=f.snapshot();let attempts=0;
  f.afterCompilation=()=>{if(++attempts===1)throw new FoundationError('E_PAGE_ENVIRONMENT','speculation failed');};
  await f.service.hintPreparation(committed(f));
  assert.deepEqual(f.snapshot(),before);
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(attempts,2);assert.equal(f.installation().authorization.status,'active');
});
test('early preparation four pending hints and real boot avoid nested preparation permits',async()=>{
  const f=fixture();await f.install();for(const id of ['b','c','d'])await installAnother(f,id);
  let release,compiled=0;const gate=new Promise(resolve=>release=resolve);
  f.afterCompilation=async()=>{compiled++;await gate;};
  const hint=f.service.hintPreparation(committed(f));await reaches(()=>compiled===4);
  const boots=['script','b','c','d'].map(id=>f.service.handleBoot(f.message(id),f.sender));
  release();
  const result=await Promise.race([Promise.all([hint,...boots]),new Promise((_,reject)=>{
    const timer=setTimeout(()=>reject(Error('nested preparation deadlock')),2000);timer.unref();
  })]);
  assert.equal(result.length,5);assert.equal(compiled,4);assert.equal(f.sourceCalls,4);
});

for(const changed of ['marker','native descriptor','source','proof'])test('early preparation retains fresh rejection: '+changed,async()=>{
  const f=fixture();await f.install();let compiled=0;f.afterCompilation=()=>{compiled++;};
  await f.service.hintPreparation(committed(f));
  if(changed==='marker')f.marker=false;
  else if(changed==='native descriptor')f.native.get(f.installation().nativeId).runAt='document_end';
  else await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const [key,row]=[...f.snapshot().get('frameworkKV')].find(([,row])=>
      changed==='source'?row.tag==='page-candidate-v1':row.status==='Available');
    if(changed==='source')row.sourceUtf8+='\n// changed after preparation';
    else row.receiptHash='0'.repeat(64);
    await tx.put('frameworkKV',row,key);
  });
  await assert.rejects(f.service.handleBoot(f.message(),f.sender));
  assert.equal(compiled,1,'boot rejects fresh material instead of silently recompiling a claimed hint');
  assert.equal(f.sourceCalls,0);assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'),false);
});

for(const changed of ['navigation','close','token','generation','installation','permission','dependency','expiry'])
  test('early preparation late completion cannot revive after '+changed,async t=>{
    const f=fixture();await f.install();const old=f.message();let release,compiled=0;
    const gate=new Promise(resolve=>release=resolve);
    f.afterCompilation=async()=>{if(++compiled===1)await gate;};
    if(changed==='expiry')t.mock.timers.enable({apis:['setTimeout']});
    const hint=f.service.hintPreparation(committed(f));
    for(let n=0;n<100&&compiled!==1;n++)await new Promise(resolve=>setImmediate(resolve));
    assert.equal(compiled,1,'hint reached real compilation');
    if(changed==='navigation'){
      f.navigate('new-document');f.service.invalidatePreparation(committed(f));
    }else if(changed==='close'){
      f.service.invalidatePreparation({tabId:1,removed:true});f.navigate('reopened-document');
    }else if(changed==='permission'||changed==='dependency'){
      await f.service.revokePermissions({origins:[changed==='permission'?'https://example.com/*':'https://dependency.example/*']});
      if(changed==='permission'){
        const row=f.installation();
        await f.service.setInstalledPageEnabled({programId:row.programId,manifestHash:row.manifestHash,
          installationId:row.authorization.installationId,expectedGeneration:row.authorization.generation,enabled:true},{});
      }
    }else if(changed==='expiry'){
      t.mock.timers.tick(5001);t.mock.timers.reset();
    }else{
      await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
        const [key,row]=[...f.snapshot().get('frameworkKV')].find(([,row])=>row.tag==='page-installed-v1');
        if(changed==='token')row.token=crypto.randomUUID().replaceAll('-','');
        else if(changed==='generation')row.authorization.generation++;
        else row.authorization.installationId=crypto.randomUUID();
        await tx.put('frameworkKV',row,key);
      });
      if(changed==='token')await f.service.reconcile();
    }
    release();await hint;
    if(['token','permission'].includes(changed))await fails(()=>f.service.handleBoot(old,f.sender),'E_PERMISSION');
    assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
    assert.equal(compiled,2,'real boot must prepare again after invalidation');assert.equal(f.sourceCalls,1);
  });

test('early preparation manual Run leaves the automatic handle available',async()=>{
  const f=fixture(),installed=await f.install();let compiled=0;f.afterCompilation=()=>{compiled++;};
  await f.service.hintPreparation(committed(f));
  const result=await f.service.runInstalledPageProgram({programId:installed.programId,manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:f.target},{documentId:'tool-document'});
  assert.equal(result.state,'completed');assert.equal(compiled,2,'manual has independent preparation');
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(compiled,2,'automatic boot still claims its original handle');assert.equal(f.sourceCalls,2);
});

test('early preparation duplicate commits and late commit after boot never prepare again',async()=>{
  const f=fixture();await f.install();let compiled=0;f.afterCompilation=()=>{compiled++;};
  await Promise.all([f.service.hintPreparation(committed(f)),f.service.hintPreparation(committed(f))]);
  assert.equal(compiled,1);
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  await f.service.hintPreparation(committed(f));assert.equal(compiled,1);assert.equal(f.sourceCalls,1);
  const g=fixture();await g.install();let release,count=0;const gate=new Promise(resolve=>release=resolve);
  g.afterCompilation=async()=>{count++;await gate;};
  const boot=g.service.handleBoot(g.message(),g.sender);await reaches(()=>count===1);
  await g.service.hintPreparation(committed(g));assert.equal(count,1,'boot arrival precedes a late commit');
  release();await boot;assert.equal(g.sourceCalls,1);
});

for(const rejected of ['inactive tab','incognito','pending URL','non-top','inactive document','wrong URL','grant','disabled'])
  test('early preparation requires current eligibility: '+rejected,async()=>{
    const f=fixture();await f.install();let compiled=0;f.afterCompilation=()=>{compiled++;};
    const event=committed(f),get=f.api.tabs.get;
    if(['inactive tab','incognito','pending URL'].includes(rejected))f.api.tabs.get=async id=>({...await get(id),
      ...(rejected==='inactive tab'?{active:false}:rejected==='incognito'?{incognito:true}:{pendingUrl:'https://example.com/next'})});
    else if(rejected==='non-top')event.frameId=1;
    else if(rejected==='inactive document')f.documentLifecycle='cached';
    else if(rejected==='wrong URL'){f.target.expectedUrl='https://elsewhere.example/';event.url=f.target.expectedUrl;}
    else if(rejected==='grant')f.granted=false;
    else{
      const row=f.installation();await f.service.setInstalledPageEnabled({programId:row.programId,manifestHash:row.manifestHash,
        installationId:row.authorization.installationId,expectedGeneration:row.authorization.generation,enabled:false},{});
    }
    const before=f.snapshot(),worlds=structuredClone(f.worlds);
    await f.service.hintPreparation(event);
    assert.equal(compiled,0);assert.equal(f.sourceCalls,0);assert.deepEqual(f.snapshot(),before);assert.deepEqual(f.worlds,worlds);
  });

test('early preparation invalidation wakes an already claimed pending hint',async()=>{
  const f=fixture();await f.install();let release,compiled=0;
  const gate=new Promise(resolve=>release=resolve);
  f.afterCompilation=async()=>{compiled++;await gate;};
  const hint=f.service.hintPreparation(committed(f));await reaches(()=>compiled===1);
  const boot=f.service.handleBoot(f.message(),f.sender).catch(error=>error);
  f.framesGone=true;f.service.invalidatePreparation({tabId:1,removed:true});
  try{
    const result=await Promise.race([boot,new Promise(resolve=>setTimeout(()=>resolve({code:'HINT_STILL_WAITING'}),100))]);
    assert.equal(result.code,'E_DOCUMENT_STALE','retired hint must not hold real boot until its compiler returns');
    assert.equal(compiled,1);assert.equal(f.sourceCalls,0);
  }finally{release();await hint;await boot;}
});

for(const changed of ['generation','replacement','grant'])test('early preparation resolved handle rechecks later '+changed,async()=>{
  const f=fixture();await f.install();let compiled=0;f.afterCompilation=()=>{compiled++;};
  await f.service.hintPreparation(committed(f));assert.equal(compiled,1);
  if(changed==='generation')await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const [key,row]=[...f.snapshot().get('frameworkKV')].find(([,row])=>row.tag==='page-installed-v1');
    row.authorization.generation++;await tx.put('frameworkKV',row,key);
  });
  else if(changed==='replacement'){
    const row=f.installation(),candidate=await f.prepare('document-idle',{revision:2});
    await f.service.installPageProgram({programId:row.programId,revision:2,manifestHash:candidate.manifestHash,
      expectedInstalledManifestHash:row.manifestHash,expectedGeneration:row.authorization.generation},{});
  }else f.granted=false;
  if(changed==='grant'){
    await fails(()=>f.service.handleBoot(f.message(),f.sender),'E_PERMISSION');
    assert.equal(f.sourceCalls,0);assert.equal(f.installation().authorization.status,'suspended',
      'real boot retains its original access-loss failure path');
  }else{
    assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
    assert.equal(compiled,2,'changed installation cannot use the previously resolved handle');assert.equal(f.sourceCalls,1);
  }
});

const turn=()=>new Promise(resolve=>setImmediate(resolve));
test('early preparation review: full pool never queues speculative work across navigation and expiry',async t=>{
  const f=fixture();await f.install();for(const id of ['b','c','d'])await installAnother(f,id);
  let release,compiled=0;const gate=new Promise(resolve=>release=resolve),hints=[];
  f.afterCompilation=async()=>{compiled++;await gate;};
  hints.push(f.service.hintPreparation(committed(f)));await reaches(()=>compiled===4);
  t.mock.timers.enable({apis:['setTimeout']});const waiting=[];
  try{
    for(let n=0;n<40;n++){
      f.navigate('bounded-document-'+n);let settled=false;
      const hint=f.service.hintPreparation(committed(f)).then(()=>{settled=true;});hints.push(hint);
      for(let spin=0;spin<40&&!settled;spin++)await turn();
      if(!settled)waiting.push(n);
      t.mock.timers.tick(5001);await turn();
    }
    assert.deepEqual(waiting,[],'full-pool hints must settle without waiting for cancellation, expiry or a permit');
    assert.equal(compiled,4,'cancellation must retain permits for the four still-running preparations');
    assert.equal(f.sourceCalls,0);
  }finally{t.mock.timers.reset();release();await Promise.all(hints);}
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(compiled,5,'the current real bootstrap still uses the original preparation fallback');
});

for(const entry of ['hint','cleanup'])test('early preparation review: B stale-A B preserves current handle at '+entry,async()=>{
  const f=fixture();await f.install();const stale=committed(f);f.navigate('current-B');
  let compiled=0;f.afterCompilation=()=>{compiled++;};
  await f.service.hintPreparation(committed(f));assert.equal(compiled,1);
  if(entry==='hint')await f.service.hintPreparation(stale);
  else await f.service.invalidatePreparation(stale);
  await f.service.hintPreparation(committed(f));
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
  assert.equal(compiled,1,'a stale selector cannot erase current B or its once-only tombstone');
  assert.equal(f.sourceCalls,1);
});

for(const entry of ['hint','cleanup'])test('early preparation review: overlapping readbacks cannot restore A after B at '+entry,async()=>{
  const f=fixture();await f.install();const stale=committed(f),get=f.api.webNavigation.getAllFrames;
  let release,arrived=false,compiled=0;const gate=new Promise(resolve=>release=resolve);
  f.api.webNavigation.getAllFrames=async request=>{
    const captured=await get(request);
    if(!arrived){arrived=true;await gate;}
    return captured;
  };
  f.afterCompilation=()=>{compiled++;};
  const old=entry==='hint'?f.service.hintPreparation(stale):f.service.invalidatePreparation(stale);
  for(let spin=0;spin<40&&!arrived;spin++)await turn();
  if(!arrived){release();assert.fail('cleanup must validate the selector before mutating preparation state');}
  try{
    f.navigate('newer-B');await f.service.hintPreparation(committed(f));
    release();await old;
    await f.service.hintPreparation(committed(f));
    assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');
    assert.equal(compiled,1,'the older captured A readback cannot invalidate or prepare after B');
  }finally{release();await old;}
});

test('early preparation review: six useful preparations retain full-pool boot fallback',async()=>{
  const f=fixture();await f.install();const ids=['script','b','c','d','e','f'];
  for(const id of ids.slice(1))await installAnother(f,id);
  let release;const gate=new Promise(resolve=>release=resolve),compiled=[];
  f.afterCompilation=async desired=>{compiled.push(desired.candidate.manifest.programId);if(compiled.length<=4)await gate;};
  const hint=f.service.hintPreparation(committed(f));await reaches(()=>compiled.length===4);
  const boots=ids.map(id=>f.service.handleBoot(f.message(id),f.sender));
  try{release();await Promise.all([hint,...boots]);}
  finally{release();await Promise.allSettled([hint,...boots]);}
  assert.deepEqual([...compiled].sort(),[...ids].sort(),'four admitted hints and two real-boot fallbacks each compile once');
  assert.equal(f.sourceCalls,6);
});

test('early preparation review: real B bootstrap fences a pending captured A selector',async()=>{
  const f=fixture();await f.install();const stale=committed(f),get=f.api.webNavigation.getAllFrames;
  let release,releaseBoot,arrived=false,compiled=0;
  const gate=new Promise(resolve=>release=resolve),bootGate=new Promise(resolve=>releaseBoot=resolve);
  f.api.webNavigation.getAllFrames=async request=>{
    const captured=await get(request);if(!arrived){arrived=true;await gate;}return captured;
  };
  const old=f.service.invalidatePreparation(stale);
  for(let spin=0;spin<40&&!arrived;spin++)await turn();assert.ok(arrived);
  f.navigate('booted-B');f.afterCompilation=async()=>{if(++compiled===1)await bootGate;};
  const boot=f.service.handleBoot(f.message(),f.sender);
  try{
    await reaches(()=>compiled===1);release();await old;
    assert.equal(f.rows().some(row=>row.tag==='page-execution-v1'),false,'real boot has not admitted an execution yet');
    await f.service.hintPreparation(committed(f));
    assert.equal(compiled,1,'older navigation readback cannot erase a newer real-bootstrap tombstone');
  }finally{release();releaseBoot();await old;await boot;}
});


// 148: protocol doubles exercise the real automatic boot and allocator entry.
function holdBootLedger148(f,error){
  const get=f.api.storage.session.get,gate=deferred();let reads=0;
  f.api.storage.session.get=async key=>{const index=++reads,value=await get(key);if(index===1){await gate.promise;if(error)throw error;}return value;};
  return {release:gate.resolve,get reads(){return reads;}};
}
for(const phase of ['marker','admission','authorize','history'])test('early FULL boot '+phase+' failure drains observation before parent/owner release',async()=>{
  const f=fixture();await f.install();const beforeWorlds=f.worlds.length,held=holdBootLedger148(f,['authorize','history'].includes(phase)?Error('148 readonly sibling failed'):undefined),failure=Object.assign(Error('148 '+phase),{code:'E_148_FAILURE'});
  const execute=f.api.userScripts.execute,transaction=f.storage.transaction;let atFailure=false,markers=0,settled=false,historyArmed=false,executingInput;
  f.api.userScripts.execute=async input=>{
    if(input.worldId===PAGE_BOOT_WORLD){markers++;if(markers===1)assert.equal(held.reads,1,'FULL readonly observation starts before marker');
      if(phase==='marker'&&!atFailure){atFailure=true;throw failure;}}
    return execute(input);
  };
  f.storage.transaction=(stores,mode,work)=>transaction(stores,mode,tx=>work({...tx,
    put:async(store,row,key)=>{if(phase==='admission'&&row.tag==='page-execution-v1'&&row.state==='prepared'&&!atFailure){atFailure=true;throw failure;}return tx.put(store,row,key);},
    all:async store=>{if(historyArmed){historyArmed=false;atFailure=true;throw failure;}return tx.all(store);}
  }));
  f.executeInstalled=(input,authorize,dispatch)=>{
    executingInput=input;
    if(phase==='history')historyArmed=true;
    return f.previewExecutor.executeInstalled(input,phase==='authorize'?()=>{atFailure=true;throw failure;}:authorize,dispatch);
  };
  const first=f.service.handleBoot(f.message(),f.sender).finally(()=>{settled=true;});const outcome=Promise.allSettled([first]);let queued;
  try{
    await reaches(()=>atFailure);await new Promise(setImmediate);
    assert.equal(settled,false,'failure must drain its original readonly observation before releasing parent');
    assert.equal(f.sourceCalls,0);assert.equal(f.worlds.length,beforeWorlds);
    if(executingInput){
      const material=await f.dependencies.readStoredPageCandidate('tool:test','script',1);
      const preparation=await f.previewExecutor.prepareInstalled(material);
      await assert.rejects(f.previewExecutor.executeInstalled({...executingInput,preparation,firstLedger:undefined},async()=>{},()=>{}),{code:'E_OWNER'});
    }
    queued=f.service.handleBoot(f.message(),f.sender);queued.catch(()=>{});
    await new Promise(setImmediate);await new Promise(setImmediate);assert.equal(markers,1,'same owner stays behind original parent lease');
  }finally{held.release();await outcome; if(queued)await Promise.allSettled([queued]);}
  const [result]=await outcome;assert.equal(result.status,'rejected');assert.equal(result.reason.code,'E_148_FAILURE');
  assert.equal(markers,2,'independent queued boot progresses after original observation settles');
});

test('early FULL boot starts only after exact registration and leaves manual/preparation unchanged',async()=>{
  const f=fixture();await f.install();let ledgerReads=0;
  const get=f.api.storage.session.get;f.api.storage.session.get=async key=>{ledgerReads++;return get(key);};
  const getScripts=f.api.userScripts.getScripts;f.api.userScripts.getScripts=async()=>[];
  await assert.rejects(f.service.handleBoot(f.message(),f.sender),{code:'E_PERMISSION'});
  assert.equal(ledgerReads,0);assert.equal(f.injections.length,0);
  f.api.userScripts.getScripts=getScripts;
  let markers=0,atMarker;
  const execute=f.api.userScripts.execute;f.api.userScripts.execute=async input=>{if(input.worldId===PAGE_BOOT_WORLD){markers++;atMarker=ledgerReads;}return execute(input);};
  await f.service.handleBoot(f.message(),f.sender);assert.equal(atMarker,1);assert.equal(markers,1);assert.equal(f.sourceCalls,1);
  const material=await f.dependencies.readStoredPageCandidate('tool:test','script',1),before=ledgerReads;
  await f.previewExecutor.prepareInstalled(material);assert.equal(ledgerReads,before,'immutable preparation never starts a ledger');
  // Manual execution retains its original allocation-only observation path.
  f.executeInstalled=(input,...args)=>{assert.equal(input.firstLedger,undefined);return f.previewExecutor.executeInstalled(input,...args);};
  const installed=f.installation();
  await f.service.runInstalledPageProgram({programId:'script',manifestHash:installed.manifestHash,installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,target:f.target},{documentId:'tool-document'});
  assert.equal(markers,1);assert.equal(f.sourceCalls,2);
});


test('early FULL rejection is immediately handled during a held marker and retains marker error priority',async()=>{
  const f=fixture();await f.install();const get=f.api.storage.session.get,execute=f.api.userScripts.execute,gate=deferred();
  let observed=false,entered=false,settled=false;
  f.api.storage.session.get=()=>{observed=true;throw Error('synchronous readonly failure');};
  f.api.userScripts.execute=async input=>{if(input.worldId===PAGE_BOOT_WORLD){entered=true;await gate.promise;throw Object.assign(Error('marker priority'),{code:'E_PERMISSION'});}return execute(input);};
  const result=f.service.handleBoot(f.message(),f.sender).finally(()=>{settled=true;}),outcome=Promise.allSettled([result]);
  try{await reaches(()=>entered);await new Promise(setImmediate);assert.equal(observed,true);assert.equal(settled,false);assert.equal(f.sourceCalls,0);}
  finally{gate.resolve();await outcome;f.api.storage.session.get=get;}
  assert.equal((await outcome)[0].reason.code,'E_PERMISSION');assert.equal((await outcome)[0].reason.message,'marker priority');
});

test('blocked active Page survives userScripts toggle off and self-heals on reconcile, navigation and checkInstalledPage',async()=>{
  // 1) blocked (e.g. E_BUILTIN_VERSION_UNAVAILABLE) + userScripts toggle off preserves active grant,
  //    then checkInstalledPage self-heals after userScripts toggle returns on.
  const f=fixture();await f.install();
  f.api.runtime.getManifest=()=>({permissions:['userScripts']});
  const installKey='page-installed:'+canonical(['tool:test','script']);
  const before=structuredClone(f.installation()),beforeCalls=f.registerCalls;
  await f.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const row=await tx.get('frameworkKV',installKey);
    row.nativeState='blocked';
    row.error={code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'prior bundle mismatch'};
    await tx.put('frameworkKV',row,installKey);
  });
  f.native.clear();
  f.access=false;
  await f.service.reconcile();
  const paused=f.installation();
  assert.equal(paused.authorization.status,'active');
  assert.equal(paused.authorization.generation,before.authorization.generation);
  assert.equal(paused.nativeState,'blocked');
  assert.equal(paused.error?.code,'E_USER_SCRIPTS_UNAVAILABLE');
  assert.equal(f.native.size,0);

  // Passive navigation while Chrome userScripts switch is still off makes zero native writes.
  f.tabActive=true;
  await f.service.hintPreparation(committed(f));
  assert.equal(f.installation().authorization.generation,before.authorization.generation);
  assert.equal(f.registerCalls,beforeCalls);

  // Turning userScripts back on lets checkInstalledPage self-heal blocked -> registered.
  f.access=true;
  const checked=await f.service.checkInstalledPage({
    programId:'script',manifestHash:paused.manifestHash,
    installationId:paused.authorization.installationId,
    expectedGeneration:paused.authorization.generation
  },{});
  assert.equal(checked.nativeState,'registered');
  assert.equal(checked.ready,true);
  assert.equal(checked.error,null);
  assert.equal((await f.service.handleBoot(f.message(),f.sender)).state,'completed');

  // 2) Navigating to an approved URL after userScripts returns on self-heals blocked -> registered.
  const fNav=fixture();await fNav.install();
  fNav.api.runtime.getManifest=()=>({permissions:['userScripts']});
  const navBefore=structuredClone(fNav.installation());
  await fNav.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const row=await tx.get('frameworkKV',installKey);
    row.nativeState='blocked';
    row.error={code:'E_USER_SCRIPTS_UNAVAILABLE',message:'switch was off'};
    await tx.put('frameworkKV',row,installKey);
  });
  fNav.native.clear();
  fNav.tabActive=true;
  await fNav.service.hintPreparation(committed(fNav));
  const healed=fNav.installation();
  assert.equal(healed.nativeState,'registered');
  assert.equal(healed.error,null);
  assert.equal(healed.token,navBefore.token);
  assert.deepEqual(healed.authorization,navBefore.authorization);
  assert.equal((await fNav.service.handleBoot(fNav.message(),fNav.sender)).state,'completed');

  // 3) Security fence: lost site grant while userScripts toggle is off still revokes into suspended.
  const fRevoked=fixture();await fRevoked.install();
  fRevoked.api.runtime.getManifest=()=>({permissions:['userScripts']});
  await fRevoked.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const row=await tx.get('frameworkKV',installKey);
    row.nativeState='blocked';
    row.error={code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'prior bundle mismatch'};
    await tx.put('frameworkKV',row,installKey);
  });
  fRevoked.native.clear();
  fRevoked.access=false;
  fRevoked.granted=false;
  await fRevoked.service.reconcile();
  const suspended=fRevoked.installation();
  assert.equal(suspended.authorization.status,'suspended');
  assert.equal(suspended.authorization.generation,2);
  assert.equal(suspended.error?.code,'E_PERMISSION');
});
