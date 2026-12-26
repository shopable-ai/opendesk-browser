import {fakeBuiltinSource} from './builtin-support.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import vm from 'node:vm';
import {createDependencyManager} from '../../src/scripting/user-scripts/dependency-manager.js';
import {createInstalledPagePrograms,PAGE_BOOT_PROTOCOL,PAGE_BOOT_WORLD} from '../../src/scripting/user-scripts/installed-programs.js';
import {createPreviewAdmission} from '../../src/platform/host/preview-admission.js';
import {createPageScriptPreview} from '../../src/scripting/user-scripts/preview.js';
import {digest,digestUtf8} from '../../src/platform/protocol.js';
globalThis.crypto ||= webcrypto;

// Transaction/native component doubles. These are not real Chrome evidence.
function fixture(){
  let db=new Map(['frameworkKV','commandJournal','runs'].map(name=>[name,new Map()])),queue=Promise.resolve();
  const writes=[];
  const host={tag:'host',namespace:'tool:test',registrationId:'host',hostDocumentId:'tool-document',hostUrl:'chrome-extension://test/sidepanel.html',
    hostInstanceId:'instance',browserSessionIncarnation:'session',active:true,revoked:false};
  db.get('commandJournal').set('host:host',structuredClone(host));
  const storage={transaction(stores,mode,work){
    if(mode==='readwrite')writes.push([...stores]);
    const next=queue.then(async()=>{
      const copy=structuredClone(db),table=name=>{assert.ok(stores.includes(name));return copy.get(name);};
      const tx={get:async(name,key)=>structuredClone(table(name).get(key)),all:async name=>[...table(name).values()].map(v=>structuredClone(v)),
        put:async(name,value,key)=>{assert.equal(mode,'readwrite');table(name).set(key,structuredClone(value));},
        delete:async(name,key)=>{assert.equal(mode,'readwrite');table(name).delete(key);}};
      const result=await work(tx);if(mode==='readwrite')db=copy;return result;
    });queue=next.catch(()=>{});return next;
  }};
  const f={builtinSource:fakeBuiltinSource,granted:true,access:true,registerCalls:0,executeCalls:0,previewCalls:0,permissionRequests:[],marker:true,native:new Map(),worlds:[],executionError:null,beforeExecute:null,
    tabReads:0,tabStatus:'complete',framesGone:false,exactDocumentGone:false,documentLifecycle:'active',session:'session',nativeReads:0,unregisterCalls:0,
    sourceCalls:0,retirementError:null};
  const sessions={},contexts=new Map();
  const local={};f.local=local;f.contexts=contexts;
  const assertHost=async()=>{assert.ok(db.get('commandJournal').get('host:host').active);return structuredClone(host);};
  const target={tabId:1,frameId:0,documentId:'web-document',expectedUrl:'https://example.com/demo',expectedWindowId:1};
  const sender={id:'test',documentId:target.documentId,frameId:0,url:target.expectedUrl,tab:{id:1,incognito:false}};
  f.target=target;f.sender=sender;
  const documents=new Map([[1,f]]);
  f.addDocument=(tabId,documentId,url)=>{
    const doc={target:{tabId,frameId:0,documentId,expectedUrl:url,expectedWindowId:1},
      sender:{id:'test',documentId,frameId:0,url,tab:{id:tabId,incognito:false}},documentLifecycle:'active'};
    documents.set(tabId,doc);return doc;
  };
  const documentUrl=doc=>doc.currentUrl??doc.target.expectedUrl;
  const api={runtime:{id:'test',getURL:path=>'chrome-extension://test/'+path},storage:{local:{get:async keys=>Object.fromEntries((typeof keys==='string'?[keys]:keys).map(key=>[key,structuredClone(local[key])])),set:async value=>Object.assign(local,structuredClone(value))},session:{get:async()=>structuredClone(sessions),set:async value=>Object.assign(sessions,structuredClone(value))}},
    permissions:{contains:async()=>f.granted,request:async request=>{f.permissionRequests.push(request);return false;}},tabs:{query:async()=>[{id:1}],get:async tabId=>{
      if(++f.tabReads===3)await f.beforeExecute?.();
      const doc=documents.get(tabId);
      return {id:tabId,windowId:1,active:tabId===1,url:documentUrl(doc),incognito:false,status:doc.tabStatus??'complete'};}},
    scripting:{executeScript:async({target:{tabId,documentIds}})=>{
      const doc=documents.get(tabId);
      if(doc?.deniedByChrome)throw Error('Chrome blocked this document');
      assert.deepEqual(documentIds,[doc.target.documentId]);
      return [{frameId:0,documentId:doc.target.documentId,result:true}];
    }},
    webNavigation:{getAllFrames:async({tabId})=>{
      const doc=documents.get(tabId);
      return !doc||doc.framesGone?[]:[{frameId:0,documentId:doc.target.documentId,url:documentUrl(doc),documentLifecycle:doc.documentLifecycle}];},
      getFrame:async input=>{
        const doc=Object.hasOwn(input,'tabId')?documents.get(input.tabId):
          [...documents.values()].find(value=>value.target.documentId===input.documentId);
        if(!doc||doc.target.documentId!==input.documentId)return null;
        if(Object.hasOwn(input,'tabId'))assert.deepEqual(input,{tabId:doc.target.tabId,frameId:0,documentId:doc.target.documentId});
        if(f.frameObservationError)throw Error('observation failed');
        return doc.exactDocumentGone?null:{documentId:doc.target.documentId,parentFrameId:-1,
          frameType:'outermost_frame',documentLifecycle:doc.documentLifecycle};}},
    userScripts:{
      getScripts:async filter=>{f.nativeReads++;if(!f.access)throw Error('toggle disabled');return [...f.native.values()].filter(row=>!filter||filter.ids.includes(row.id)).map(v=>structuredClone(v));},
      configureWorld:async config=>f.worlds.push(config),
      getWorldConfigurations:async()=>f.worlds,resetWorldConfiguration:async id=>{f.worlds=f.worlds.filter(row=>row.worldId!==id);},
      register:async scripts=>{f.registerCalls++;scripts.forEach(row=>f.native.set(row.id,structuredClone(row)));},
      unregister:async filter=>{f.unregisterCalls++;if(!f.access)throw Error('toggle disabled');filter.ids.forEach(id=>f.native.delete(id));},
      execute:async input=>{
        const doc=documents.get(input.target.tabId),documentId=doc.target.documentId;
        assert.deepEqual(input.target.documentIds,[documentId]);
        if(f.requireImmediate&&doc.tabStatus==='loading')
          assert.equal(input.injectImmediately,true,'DOM-ready companions and fixed requests must not wait for idle');
        if(input.worldId===PAGE_BOOT_WORLD)return [{frameId:0,documentId,result:f.marker?f.token:null}];
        const code=input.js.at(-1).code,probe=code.includes('__opendesk_probe_');
        if(!probe){
          f.executeCalls++;
          if(code.includes('const __opendeskManagedUIRegistryV1='))f.sourceCalls++;
          if(code.includes('r.retire(')&&f.retirementError)throw f.retirementError;
          if(f.executionError)throw f.executionError;
          await f.completionGate;
        }
        const id=input.worldId||'default';if(!contexts.has(id))contexts.set(id,vm.createContext({document:{},setTimeout,clearTimeout,chrome:{runtime:{sendMessage:async message=>{try{return {ok:true,data:await f.service.handleBoot(message,doc.sender)};}catch(error){return {ok:false,error:{code:error.code,message:error.message}};}}}}}));
        // Optional-library receipt wiring is a component test: only vendor DOM
        // initialization is replaced, after production loader/hash validation.
        if(!probe)f.executedCode=code;
        const executable=f.stubVendorInitialization?code.replace(f.stubVendorInitialization,
          'globalThis.jQuery={fn:{jquery:"3.7.1"}};globalThis.$=globalThis.jQuery;'):code;
        const result=await vm.runInContext(executable,contexts.get(id));
        return [{frameId:0,documentId,result:JSON.parse(JSON.stringify(result))}];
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
    prepareInstalled:executor.prepareInstalled,executeInstalled:executor.executeInstalled,
    beginInstalledAllocation:executor.beginInstalledAllocation,discardInstalledAllocation:executor.discardInstalledAllocation,
    get retireInstalled(){return f.retireHook||undefined;},
    executeFrame:async(_input,authorize)=>{await authorize();return {state:'frame-authorized'};}};
  const make=()=>createInstalledPagePrograms({loadBuiltin:async()=>f.builtinSource,api,storage,assertHost,dependencies,preview,admission,session:f.session});
  const nativeScripts=api.userScripts;
  Object.defineProperty(api,'userScripts',{get:()=>f.access?nativeScripts:undefined});
  f.api=api;f.previewExecutor=executor;f.service=make();f.restart=()=>{
    const restoredAdmission=createPreviewAdmission({storage,assertHost,currentHost:async()=>{},session:f.session});
    const restoredExecutor=createPageScriptPreview({api,storage,assertHost,dependencies,admission:restoredAdmission,loadBuiltin:async()=>f.builtinSource});
    const restoredPreview={...preview,prepareInstalled:restoredExecutor.prepareInstalled,executeInstalled:restoredExecutor.executeInstalled,
      beginInstalledAllocation:restoredExecutor.beginInstalledAllocation,discardInstalledAllocation:restoredExecutor.discardInstalledAllocation};
    f.service=createInstalledPagePrograms({loadBuiltin:async()=>f.builtinSource,api,storage,assertHost,dependencies,preview:restoredPreview,admission:restoredAdmission,session:f.session});
  };f.storage=storage;f.dependencies=dependencies;
  f.rows=()=>[...db.get('frameworkKV').values()];
  f.snapshot=()=>structuredClone(db);f.writes=writes;
  f.installation=(programId='script')=>f.rows().find(row=>row.tag==='page-installed-v1'&&row.programId===programId);
  f.message=(programId='script')=>{const row=f.installation(programId);f.token=row.token;return {protocol:PAGE_BOOT_PROTOCOL,nativeId:row.nativeId,token:row.token};};
  f.navigate=documentId=>{target.documentId=documentId;sender.documentId=documentId;contexts.clear();f.tabReads=0;};
  return f;
}
const fails=(work,code)=>assert.rejects(work,error=>error.code===code);


import {SIDEBAR_TOOL_STORE,sidebarToolPackageHash,sidebarToolStorageKey,serializeSidebarToolPackage} from '../../src/ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {appPageStorage,appPageEtag,readAppPageParent,verifyAppPageTool} from '../../src/scripting/user-scripts/app-page-contract.js';
import {installAppPageRuntime} from '../../src/scripting/user-scripts/app-page-runtime.js';
import {installManagedUILifecycle} from '../../src/scripting/user-scripts/managed-ui-lifecycle.js';
import {createToolLocalization} from '../../src/ui/sidebar-tools/localization.js';

async function appFixture(pageRules={},siteAccess){
  const f=fixture(),sourceUtf8='async function main(){ OpenDeskAppPage.onRequest(({operation,payload})=>({operation,payload})); return 42; }';
  const page={format:'opendesk.page-install.v1',programId:'app.page-fixture',version:'1.0.0',title:'Fixture',revision:1,
    entryFormat:'async-main',sourceUtf8,sourceHash:await digestUtf8(sourceUtf8),
    ...(siteAccess===undefined?{}:{siteAccess}),
    pageRules:{matches:['https://example.com/*'],excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT',...pageRules}};
  const tool={format:'opendesk.sidebar-tool.v2',id:'page-fixture',version:'1.0.0',title:'Fixture',description:'Companion',
    html:'<p>Fixture</p>',css:'',js:'void 0;',capabilities:['page.module','storage.local'],requires:{browserSdk:'1.0.0'},
    contributes:{contextMenus:[]},pageModule:{...page,packageHash:await digest(page)}};
  tool.localization=await createToolLocalization({sourceLocale:'en',messages:{en:{hello:'Hello'},ja:{hello:'こんにちは'}}});
  f.local[SIDEBAR_TOOL_STORE]=[tool];f.local[TOOL_REVOCATION_EPOCHS_STORE]={[tool.id]:'epoch-1'};
  f.tool=tool;f.owner={toolId:tool.id,packageHash:await sidebarToolPackageHash(tool),installEpoch:'epoch-1'};
  f.appRow=()=>f.installation(page.programId);
  f.installApp=()=>f.service.importAppPage(f.owner,{});
  f.bootApp=(doc=f)=>f.service.handleBoot(f.message(page.programId),doc.sender);
  f.bridge=(operation,payload={},change={},doc)=>{
    const row=f.appRow(),execution=f.rows().find(value=>value.tag==='page-execution-v1'&&value.programId===row.programId&&
      (!doc||value.tabId===doc.target.tabId&&value.documentId===doc.target.documentId));
    return f.service.handleBoot({protocol:PAGE_BOOT_PROTOCOL,action:'app-page',programId:row.programId,
      executionKey:execution.executionKey,receiptNonce:execution.receiptNonce,worldId:execution.managedUI.worldId,
      operation,payload,...change},(doc??f).sender);
  };
  f.bridgeFrom=(doc,operation,payload)=>f.bridge(operation,payload,{},doc);
  return f;
}
test('parent verification overlaps fresh companion material and still rejects a revoked parent',async()=>{
  const f=await appFixture();await f.installApp();
  const get=f.api.storage.local.get,read=f.dependencies.readStoredPageCandidate;
  let release,parentEntered=false,sourceEntered=false;
  const gate=new Promise(resolve=>release=resolve);
  f.api.storage.local.get=async keys=>{
    if(Array.isArray(keys)&&keys.includes(SIDEBAR_TOOL_STORE)){parentEntered=true;await gate;}
    return get(keys);
  };
  f.dependencies.readStoredPageCandidate=async(...args)=>{sourceEntered=true;return read(...args);};
  const running=f.bootApp();running.catch(()=>{});
  try{
    for(let i=0;i<100&&!(parentEntered&&sourceEntered);i++)await new Promise(resolve=>setTimeout(resolve,10));
    assert.ok(parentEntered&&sourceEntered,'independent fresh source read must not wait for parent registry');
    assert.equal(f.sourceCalls,0,'overlap does not authorize Native execution');
  }finally{f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='replaced-epoch';release();}
  await fails(()=>running,'E_APP_PAGE_OWNER');assert.equal(f.sourceCalls,0);
});
test('parent reads validate only the exact owner, not a large unrelated installed package',async()=>{
  const f=await appFixture();
  const unrelated={format:'opendesk.sidebar-tool.v1',id:'large-unrelated',version:'1.0.0',
    title:'Unrelated',description:'Independent app',capabilities:[],html:'<main>Other app</main>',
    css:'',js:'/*'+ 'x'.repeat(100000)+'*/'};
  f.local[SIDEBAR_TOOL_STORE]=[unrelated,f.tool];
  const clone=globalThis.structuredClone;let unrelatedClones=0;
  globalThis.structuredClone=(value,...args)=>{
    if(value?.id===unrelated.id)unrelatedClones++;
    return clone(value,...args);
  };
  try{
    assert.equal((await readAppPageParent(f.api,f.owner)).id,f.tool.id);
    assert.equal(unrelatedClones,0,'unrelated packages must not enter full validation/cloning');
  }finally{globalThis.structuredClone=clone;}
  assert.equal(f.writes.length,0,'parent reads cannot modify product storage');
  assert.equal(f.executeCalls,0);assert.equal(f.registerCalls,0);
});
test('unrelated malformed rows cannot deny a unique valid parent',async()=>{
  const f=await appFixture();
  f.local[SIDEBAR_TOOL_STORE]=[null,{}, {id:'broken-unrelated',js:null},f.tool];
  assert.equal((await readAppPageParent(f.api,f.owner)).id,f.tool.id);
});
test('parent reads retain exact-id duplicates, target validation and fresh lifecycle fences',async()=>{
  const f=await appFixture();
  const read=()=>readAppPageParent(f.api,f.owner);
  assert.equal((await read()).id,f.tool.id);
  const originalGet=f.api.storage.local.get,queries=[];
  f.api.storage.local.get=async keys=>{queries.push(keys);return originalGet(keys);};
  for(const change of [
    ()=>{f.local[SIDEBAR_TOOL_STORE]=[f.tool,structuredClone(f.tool)];},
    ()=>{f.local[SIDEBAR_TOOL_STORE]=[f.tool,{id:f.tool.id}];},
    ()=>{f.local[SIDEBAR_TOOL_STORE]=[{...f.tool,js:null}];},
    ()=>{f.local[SIDEBAR_TOOL_STORE]=[{...f.tool,title:'Changed package'}];},
    ()=>{f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};},
    ()=>{f.local[TOOL_REVOCATION_EPOCHS_STORE]={[f.tool.id]:'replacement-epoch'};},
    ()=>{f.local[SIDEBAR_TOOL_STORE]=[];},
    ()=>{f.local[SIDEBAR_TOOL_STORE]={};},
    ()=>{f.local[SIDEBAR_TOOL_ENABLE_STORE]={'broken-id':'not-boolean'};},
    ()=>{f.local[TOOL_REVOCATION_EPOCHS_STORE]={'broken-id':123};}
  ]){
    f.local[SIDEBAR_TOOL_STORE]=[f.tool];
    f.local[SIDEBAR_TOOL_ENABLE_STORE]={};
    f.local[TOOL_REVOCATION_EPOCHS_STORE]={[f.tool.id]:'epoch-1'};
    assert.equal((await read()).id,f.tool.id);
    change();await assert.rejects(read());
  }
  assert.equal(queries.length,20,'every check must freshly read authority, including after earlier success');
  for(const keys of queries)assert.deepEqual(keys,
    [SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
});
test('parent verification retains the canonical package hash and rechecks replacements on the next read',async()=>{
  const f=await appFixture();
  const canonicalHash=await digestUtf8(serializeSidebarToolPackage(await verifyAppPageTool(f.tool)));
  assert.equal(canonicalHash,f.owner.packageHash,'same UTF-8 serialization as the original hash path');
  const tool=await readAppPageParent(f.api,{...f.owner,packageHash:canonicalHash});
  assert.equal(await digestUtf8(serializeSidebarToolPackage(tool)),canonicalHash);
  f.local[SIDEBAR_TOOL_STORE]=[{...f.tool,title:'Replacement package'}];
  await fails(()=>readAppPageParent(f.api,f.owner),'E_APP_PAGE_OWNER');
  const replacementHash=await sidebarToolPackageHash(f.local[SIDEBAR_TOOL_STORE][0]);
  assert.equal((await readAppPageParent(f.api,{...f.owner,packageHash:replacementHash})).title,'Replacement package');
  f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='new-epoch';
  await fails(()=>readAppPageParent(f.api,{...f.owner,packageHash:replacementHash}),'E_APP_PAGE_OWNER');
});
test('parent verification still requires a valid reviewed Page module and capability',async()=>{
  const f=await appFixture();
  const noModule={...f.tool,capabilities:['storage.local']};delete noModule.pageModule;
  f.local[SIDEBAR_TOOL_STORE]=[noModule];
  const owner={...f.owner,packageHash:await sidebarToolPackageHash(noModule)};
  await fails(()=>readAppPageParent(f.api,owner),'E_APP_PAGE_OWNER');
  f.local[SIDEBAR_TOOL_STORE]=[{...f.tool,pageModule:{...f.tool.pageModule,sourceUtf8:'tampered'}}];
  await assert.rejects(readAppPageParent(f.api,f.owner));
});
test('exact package fact cannot be changed by its caller or reused after bundled source changes',async()=>{
  const f=await appFixture();
  const first=await readAppPageParent(f.api,f.owner);
  first.title='Caller mutation';first.capabilities.length=0;
  const again=await readAppPageParent(f.api,f.owner);
  assert.equal(again.title,f.tool.title);
  assert.ok(again.capabilities.includes('page.module'));
  f.local[SIDEBAR_TOOL_STORE]=[{...f.tool,pageModule:{...f.tool.pageModule,sourceUtf8:f.tool.pageModule.sourceUtf8+' '}}];
  await fails(()=>readAppPageParent(f.api,f.owner),'E_PAGE_PACKAGE_HASH');
  f.local[SIDEBAR_TOOL_STORE]=[f.tool];
  assert.equal((await readAppPageParent(f.api,f.owner)).title,f.tool.title);
});
test('app preflight and verify are read-only; import uses Page proof and native authority',async()=>{
  const f=await appFixture(),before=f.snapshot(),writes=f.writes.length;
  assert.equal((await f.service.prepareAppPage({tool:f.tool},{})).status,'prepared');
  assert.deepEqual(f.snapshot(),before);assert.equal(f.writes.length,writes);assert.equal(f.native.size,0);
  const receipt=await f.installApp();assert.equal(receipt.status,'installed');assert.equal(receipt.ready,true);
  assert.deepEqual(f.appRow().appOwner,f.owner);assert.equal(f.previewCalls,0);assert.equal(f.sourceCalls,0);
  const after=f.snapshot(),calls=f.registerCalls;
  assert.equal((await f.service.verifyAppPage(f.owner,{})).status,'verified');
  assert.deepEqual(f.snapshot(),after);assert.equal(f.registerCalls,calls);
  f.native.clear();await fails(()=>f.service.verifyAppPage(f.owner,{}),'E_PAGE_INSTALLATION');
  assert.equal(f.native.size,0,'verification does not repair missing native state');
});

const SITE_A='https://example.com',SITE_B='https://other.example';
const WEB_MATCHES=['http://*/*','https://*/*'];
async function perDocumentFixture(){
  const f=await appFixture({matches:WEB_MATCHES},'per-document');
  const grants=new Set(),pattern=origin=>origin+'/*';
  f.api.permissions.contains=async({origins=[]})=>origins.every(origin=>grants.has(origin));
  f.grant=origin=>grants.add(pattern(origin));
  f.dropGrant=origin=>assert.ok(grants.delete(pattern(origin)));
  f.revoke=origin=>{
    f.dropGrant(origin);
    return f.service.revokePermissions({origins:[pattern(origin)]});
  };
  f.addSiteB=documentId=>f.addDocument(2,documentId,SITE_B+'/demo');
  return f;
}

test('per-document companion installs ready without wildcard grants and requires the genuine document origin to boot',async()=>{
  const legacy=await appFixture({matches:WEB_MATCHES});legacy.granted=false;
  await fails(()=>legacy.service.prepareAppPage({tool:legacy.tool},{}),'E_PERMISSION');
  await fails(()=>legacy.installApp(),'E_PERMISSION');
  const f=await perDocumentFixture(),b=f.addSiteB('site-b');
  assert.equal((await f.service.prepareAppPage({tool:f.tool},{})).status,'prepared');
  const installed=await f.installApp();
  assert.equal(installed.status,'installed');
  assert.equal(installed.ready,true);
  assert.equal(installed.nativeState,'registered');
  assert.deepEqual(f.native.get(f.appRow().nativeId).matches,WEB_MATCHES);
  assert.deepEqual(f.permissionRequests,[]);

  f.grant('http://example.com');f.grant('https://sub.example.com');f.grant(SITE_B);
  await fails(()=>f.bootApp(),'E_PERMISSION');
  assert.equal(f.sourceCalls,0,'no source dispatch with another scheme or host granted');
  assert.equal((await f.bootApp(b)).state,'completed');
  await fails(()=>f.bootApp({sender:{...b.sender,documentId:f.sender.documentId}}),'E_DOCUMENT_STALE');
  f.grant(SITE_A);
  assert.equal((await f.bootApp()).state,'completed');
  assert.deepEqual(await f.bridgeFrom(f,'authorize'),{ready:true});
  assert.deepEqual(await f.bridgeFrom(b,'authorize'),{ready:true});
  f.deniedByChrome=true; // A Chrome settings block can leave permissions.contains true.
  await fails(()=>f.bridgeFrom(f,'authorize'),'E_PERMISSION');
  f.deniedByChrome=false;
  f.dropGrant(SITE_A); // Chrome readback changes before the removal event arrives.
  await fails(()=>f.bridgeFrom(f,'authorize'),'E_PERMISSION');
  assert.deepEqual(await f.bridgeFrom(b,'authorize'),{ready:true});
});

test('per-document sidebar checks reject a withheld site before probing a document with no running module',async()=>{
  const f=await perDocumentFixture(),b=f.addSiteB('withheld');
  f.grant(SITE_A);await f.installApp();
  const probes=[],probe=f.api.scripting.executeScript;
  f.api.scripting.executeScript=input=>{probes.push(input.target.tabId);return probe(input);};
  const check=doc=>f.service.requestAppPage({...f.owner,target:doc.target,operation:'status',payload:{}},{});
  await fails(()=>check(b),'E_PERMISSION');
  assert.deepEqual(probes,[]);
  await fails(()=>check(f),'E_APP_PAGE_NOT_READY');
  f.deniedByChrome=true;
  await fails(()=>check(f),'E_PERMISSION');
  assert.deepEqual(probes,[1,1],'a site grant alone does not prove Chrome allows scripting');
  assert.equal(f.sourceCalls,0);
  assert.deepEqual(f.permissionRequests,[]);
});

test('per-document revocation denies the removed origin and preserves the other origin and native registration',async()=>{
  const f=await perDocumentFixture(),b=f.addSiteB('site-b');
  f.grant(SITE_A);f.grant(SITE_B);
  await f.installApp();await f.bootApp();await f.bootApp(b);
  const {nativeId,token}=f.appRow(),registration=structuredClone(f.native.get(nativeId));
  const {registerCalls,unregisterCalls}=f;

  await f.revoke(SITE_A);
  assert.equal(f.appRow().token,token);
  assert.equal(f.appRow().nativeState,'registered');
  assert.deepEqual(f.native.get(nativeId),registration);
  assert.equal(f.registerCalls,registerCalls);
  assert.equal(f.unregisterCalls,unregisterCalls);
  assert.equal((await f.service.verifyAppPage(f.owner,{})).ready,true);
  await fails(()=>f.bridgeFrom(f,'authorize'),'E_PERMISSION');
  assert.deepEqual(await f.bridgeFrom(b,'authorize'),{ready:true});

  const sources=f.sourceCalls;
  const freshA=f.addDocument(1,'site-a-fresh',SITE_A+'/demo');
  await fails(()=>f.bootApp(freshA),'E_PERMISSION');
  assert.equal(f.sourceCalls,sources,'revoked origin does not execute source in a fresh document');
  const freshB=f.addSiteB('site-b-fresh');
  assert.equal((await f.bootApp(freshB)).state,'completed');
  assert.deepEqual(await f.bridgeFrom(freshB,'authorize'),{ready:true});
});

test('per-document revocation fences an in-flight private read from the removed origin',async()=>{
  const f=await perDocumentFixture(),b=f.addSiteB('site-b');
  f.grant(SITE_A);f.grant(SITE_B);
  await f.installApp();await f.bootApp();await f.bootApp(b);
  const get=f.api.storage.local.get,key=sidebarToolStorageKey(f.tool.id);
  f.local[key]={settings:'private fixture data'};
  let revocation;
  f.api.storage.local.get=async keys=>{
    const result=await get(keys);
    if(keys===key&&!revocation)revocation=f.revoke(SITE_A);
    return result;
  };
  await fails(()=>f.bridgeFrom(f,'storage.get',{key:'settings'}),'E_PERMISSION');
  assert.ok(revocation,'the read reached private storage before revocation');
  await revocation;
  assert.equal((await f.bridgeFrom(b,'storage.get',{key:'settings'})).value,'private fixture data');
});

test('document_end companions keep the original authenticated storage bridge and revocation fence',async()=>{
  const f=await appFixture({runAt:'document_end'});
  await f.installApp();f.tabStatus='loading';f.requireImmediate=true;
  assert.equal((await f.bootApp()).state,'completed');
  assert.equal(f.native.get(f.appRow().nativeId).runAt,'document_end');
  const saved=await f.bridge('storage.get',{key:'preferences',withEtag:true});
  assert.equal(saved.value,null);assert.match(saved.etag,/^[a-f0-9]{64}$/);
  const request={...f.owner,target:f.target,operation:'gesture.refresh',payload:{}};
  assert.deepEqual(await f.service.requestAppPage(request,{}),{operation:'gesture.refresh',payload:{}});
  const execute=f.api.userScripts.execute,previousCalls=f.executeCalls;
  f.api.userScripts.execute=async input=>{
    const result=await execute(input);
    f.local[TOOL_REVOCATION_EPOCHS_STORE]={[f.tool.id]:'revoked-epoch'};
    return result;
  };
  await fails(()=>f.service.requestAppPage(request,{}),'E_APP_PAGE_OWNER');
  assert.equal(f.executeCalls,previousCalls+1,'a late response after revocation must not replay the request');
  await fails(()=>f.bridge('storage.get',{key:'preferences',withEtag:true}),'E_APP_PAGE_OWNER');
});

for(const operation of ['readContext','storage.get']){
  test(operation+' refreshes the native registration and exact parent at both storage boundaries',async()=>{
    const f=await appFixture();await f.installApp();await f.bootApp();
    const native=f.nativeReads;
    const get=f.api.storage.local.get;let parentReads=0;
    f.api.storage.local.get=async keys=>{
      if(Array.isArray(keys)&&keys.includes(SIDEBAR_TOOL_STORE))parentReads++;
      return get(keys);
    };
    const answer=await f.bridge(operation,{key:'settings'});
    assert.equal(operation==='readContext'?answer.locale:answer.value,operation==='readContext'?'en':null);
    assert.equal(f.nativeReads-native,2);
    assert.equal(parentReads,2);
  });
  test(operation+' rejects forged message and Sender worlds before private namespace reads',async()=>{
    const f=await appFixture();await f.installApp();await f.bootApp();
    const get=f.api.storage.local.get;let reads=0;
    f.api.storage.local.get=async keys=>{if(keys===sidebarToolStorageKey(f.tool.id))reads++;return get(keys);};
    await fails(()=>f.bridge(operation,{key:'settings'},{worldId:'forged-world'}),'E_PAGE_AUTHORIZATION');
    f.sender.userScriptWorldId='forged-sender-world';
    await fails(()=>f.bridge(operation,{key:'settings'}),'E_PAGE_AUTHORIZATION');
    assert.equal(reads,0);
  });
  test(operation+' rejects a changed execution world at the final read boundary',async()=>{
    const f=await appFixture();await f.installApp();await f.bootApp();
    const get=f.api.storage.local.get;
    f.api.storage.local.get=async keys=>{
      const value=await get(keys);
      if(keys===sidebarToolStorageKey(f.tool.id))
        f.rows().find(row=>row.tag==='page-execution-v1').managedUI.worldId='changed-world';
      return value;
    };
    await fails(()=>f.bridge(operation,{key:'settings'}),'E_PAGE_AUTHORIZATION');
  });
  for(const boundary of ['descriptor','native','return'])test(operation+' refuses parent replacement at '+boundary+' boundary',async()=>{
    const f=await appFixture();await f.installApp();await f.bootApp();
    const get=f.api.storage.local.get,native=f.api.userScripts.getScripts,read=f.dependencies.readStoredPageCandidate;
    let privateReads=0;
    const revoke=()=>{f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='replacement-epoch';};
    f.dependencies.readStoredPageCandidate=async(...args)=>{
      const value=await read(...args);if(boundary==='descriptor')revoke();return value;
    };
    f.api.storage.local.get=async keys=>{
      const value=await get(keys);
      if(keys===sidebarToolStorageKey(f.tool.id)){privateReads++;if(boundary==='return')revoke();}
      return value;
    };
    f.api.userScripts.getScripts=async filter=>{const value=await native(filter);if(boundary==='native')revoke();return value;};
    await fails(()=>f.bridge(operation,{key:'settings'}),'E_APP_PAGE_OWNER');
    assert.equal(privateReads,boundary==='return'?1:0);
  });
}

test('bridge checks the current parent after a pending candidate read and before private data',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const get=f.api.storage.local.get,read=f.dependencies.readStoredPageCandidate;
  let release,started,privateReads=0;
  const gate=new Promise(resolve=>release=resolve);
  const entered=new Promise(resolve=>started=resolve);
  f.api.storage.local.get=async keys=>{
    if(keys===sidebarToolStorageKey(f.tool.id))privateReads++;
    return get(keys);
  };
  f.dependencies.readStoredPageCandidate=async(...args)=>{started();await gate;return read(...args);};
  const running=f.bridge('readContext');running.catch(()=>{});
  try{
    await Promise.race([entered,running]);
    assert.equal(privateReads,0);
  }finally{f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='replacement-epoch';release();}
  await fails(()=>running,'E_APP_PAGE_OWNER');assert.equal(privateReads,0);
});

test('bridge writes reject a forged world or replaced parent before tool lock admission',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const previous=Object.getOwnPropertyDescriptor(globalThis.navigator,'locks');let locks=0;
  Object.defineProperty(globalThis.navigator,'locks',{configurable:true,value:{request:async(_name,work)=>{locks++;return work();}}});
  try{
    const payload={key:'settings',value:1,ifMatch:'stale'};
    await fails(()=>f.bridge('storage.set',payload,{worldId:'forged-world'}),'E_PAGE_AUTHORIZATION');
    assert.equal(locks,0);
    f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='replacement-epoch';
    await fails(()=>f.bridge('storage.set',payload),'E_APP_PAGE_OWNER');assert.equal(locks,0);
    f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]=f.owner.installEpoch;
    await fails(()=>f.bridge('storage.set',payload),'E_STORAGE_CONFLICT');assert.equal(locks,1);
  }finally{
    if(previous)Object.defineProperty(globalThis.navigator,'locks',previous);else delete globalThis.navigator.locks;
  }
});

async function seedAppCandidate(f){
  const pkg=f.tool.pageModule;
  await f.dependencies.importPageCandidate({programId:pkg.programId,revision:pkg.revision,
    sourceUtf8:pkg.sourceUtf8,entryFormat:pkg.entryFormat,importSourceUrl:null,lockId:null,pageRules:pkg.pageRules},{});
}
async function changedAppPackage(f,change){
  const {packageHash,...page}=f.tool.pageModule;
  Object.assign(page,change);
  page.sourceHash=await digestUtf8(page.sourceUtf8);
  return {...f.tool,pageModule:{...page,packageHash:await digest(page)}};
}
for(const change of ['source','rules'])test('app preflight rejects a frozen revision with changed '+change+' without writing',async()=>{
  const f=await appFixture();await seedAppCandidate(f);
  const tool=await changedAppPackage(f,change==='source'
    ?{sourceUtf8:'// @version 1.1.2\n'+f.tool.pageModule.sourceUtf8}
    :{pageRules:{...f.tool.pageModule.pageRules,matches:['https://example.com/changed/*']}});
  const before=f.snapshot(),parent=structuredClone(f.local),writes=f.writes.length;
  await fails(()=>f.service.prepareAppPage({tool},{}),'E_REQUEST_CONFLICT');
  assert.deepEqual(f.snapshot(),before);assert.deepEqual(f.local,parent);
  assert.equal(f.writes.length,writes);assert.equal(f.registerCalls,0);
});
test('app preflight accepts an identical frozen revision without writing',async()=>{
  const f=await appFixture();await seedAppCandidate(f);
  const before=f.snapshot(),writes=f.writes.length,reads=f.storedCandidateReads;
  assert.equal((await f.service.prepareAppPage({tool:f.tool},{})).status,'prepared');
  assert.ok(f.storedCandidateReads>reads,'preflight uses the existing stored candidate reader');
  assert.deepEqual(f.snapshot(),before);assert.equal(f.writes.length,writes);assert.equal(f.registerCalls,0);
});
test('app preflight accepts changed source at a new revision without importing a candidate',async()=>{
  const f=await appFixture();await seedAppCandidate(f);
  const tool=await changedAppPackage(f,{revision:2,sourceUtf8:'// @version 1.1.2\n'+f.tool.pageModule.sourceUtf8});
  const before=f.snapshot(),writes=f.writes.length;
  assert.equal((await f.service.prepareAppPage({tool},{})).status,'prepared');
  assert.deepEqual(f.snapshot(),before);assert.equal(f.writes.length,writes);assert.equal(f.registerCalls,0);
});
for(const kind of ['missing','hash','epoch','disabled'])test('parent '+kind+' fences boot/bridge/requests and synchronizes without reinstall',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  assert.equal((await f.bridge('authorize')).ready,true);
  if(kind==='missing')f.local[SIDEBAR_TOOL_STORE]=[];
  if(kind==='hash')f.local[SIDEBAR_TOOL_STORE][0].title='Changed';
  if(kind==='epoch')f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='epoch-2';
  if(kind==='disabled')f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};
  await fails(()=>f.bootApp(),'E_APP_PAGE_OWNER');
  await fails(()=>f.bridge('authorize'),'E_APP_PAGE_OWNER');
  await fails(()=>f.service.requestAppPage({...f.owner,target:f.target,operation:'read',payload:{}},{}),'E_APP_PAGE_OWNER');
  const calls=f.registerCalls,result=await f.service.synchronizeAppPages();
  assert.deepEqual(result.retired,['app.page-fixture']);assert.equal(f.native.size,0);assert.equal(f.registerCalls,calls);
});
test('standalone Page entry cannot claim app identity or independently manage companion',async()=>{
  const f=await appFixture();
  await fails(()=>f.service.importPageInstallPackage({package:f.tool.pageModule,expectedInstalledManifestHash:null,expectedGeneration:null},{}),'E_APP_PAGE_OWNER');
  await fails(()=>f.service.installPageProgram({programId:'app.page-fixture'},{}),'E_APP_PAGE_OWNER');
  await f.installApp();const row=f.appRow(),request={programId:row.programId,manifestHash:row.manifestHash,
    installationId:row.authorization.installationId,expectedGeneration:row.authorization.generation};
  await fails(()=>f.service.setInstalledPageEnabled({...request,enabled:true},{}),'E_APP_PAGE_OWNER');
  await fails(()=>f.service.uninstallPageProgram(request,{}),'E_APP_PAGE_OWNER');
});
test('exact document, nonce, world and session fence bridge and fixed Sidebar dispatch',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  assert.deepEqual(await f.service.requestAppPage({...f.owner,target:f.target,operation:'read',payload:{x:1}},{}),{operation:'read',payload:{x:1}});
  for(const change of [{receiptNonce:'forged'},{worldId:'MAIN'},{executionKey:'missing'}])
    await fails(()=>f.bridge('authorize',{},change),'E_PAGE_AUTHORIZATION');
  await fails(()=>f.service.requestAppPage({...f.owner,target:{...f.target,documentId:'other'},operation:'read',payload:{}},{}),'E_DOCUMENT_STALE');
  f.sender.url='https://evil.example/';await fails(()=>f.bridge('authorize'),'E_DOCUMENT_STALE');f.sender.url=f.target.expectedUrl;
  f.navigate('new-doc');
  await fails(()=>f.service.requestAppPage({...f.owner,target:f.target,operation:'read',payload:{}},{}),'E_APP_PAGE_NOT_READY');
  await fails(()=>f.bridge('authorize'),'E_PAGE_AUTHORIZATION');
});
test('companion authorization uses one fresh filtered native read and rejects changed registration',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const native=f.api.userScripts,getScripts=native.getScripts,queries=[];
  native.getScripts=async filter=>{queries.push(structuredClone(filter));return getScripts(filter);};
  assert.equal((await f.bridge('authorize')).ready,true);
  assert.deepEqual(queries,[{ids:[f.appRow().nativeId]}]);
  const registered=f.native.get(f.appRow().nativeId);
  f.native.set(registered.id,{...registered,matches:['https://different.example/*']});
  await fails(()=>f.bridge('authorize'),'E_PAGE_AUTHORIZATION');
  assert.equal(queries.length,2,'every authorization must query the current registration');
});
for(const url of ['https://example.com/demo#heading','https://example.com/history?view=2'])
  test('same-document bridge accepts current approved URL '+url+' while Sidebar target stays exact',async()=>{
    const f=await appFixture();await f.installApp();await f.bootApp();
    const injectionUrl=f.sender.url;f.currentUrl=url;
    assert.equal((await f.bridge('authorize')).ready,true);
    assert.equal((await f.bridge('readContext')).locale,'en');
    assert.equal(f.sender.url,injectionUrl,'Chrome sender retains injection-time URL');
    const request={...f.owner,target:{...f.target},operation:'read',payload:{}};
    const calls=f.executeCalls;
    await fails(()=>f.service.requestAppPage(request,{}),'E_DOCUMENT_STALE');
    assert.equal(f.executeCalls,calls,'stale Sidebar URL must not dispatch');
    assert.deepEqual(await f.service.requestAppPage({...request,target:{...f.target,expectedUrl:url}},{}),
      {operation:'read',payload:{}});
    f.sender.url='https://evil.example/demo';
    await fails(()=>f.bridge('authorize'),'E_DOCUMENT_STALE');
  });
for(const url of ['https://example.com/outside','https://example.com/demo/excluded'])
  test('same-document bridge rejects no longer approved URL '+url,async()=>{
    const f=await appFixture({matches:['https://example.com/demo*'],excludeMatches:['https://example.com/demo/excluded*']});
    await f.installApp();await f.bootApp();f.currentUrl=url;
    await fails(()=>f.bridge('authorize'),'E_DOCUMENT_STALE');
    await fails(()=>f.bridge('readContext'),'E_DOCUMENT_STALE');
  });
test('bridge rejects real document replacement even with the original sender and URL',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const originalSender={...f.sender};f.navigate('replacement-document');Object.assign(f.sender,originalSender);
  await fails(()=>f.bridge('authorize'),'E_DOCUMENT_STALE');
});
for(const url of ['https://example.com/history#heading','https://example.com/outside','https://example.com/demo/excluded'])
  test('bridge reauthorizes current URL during storage read '+url,async()=>{
    const f=await appFixture({matches:['https://example.com/demo*','https://example.com/history*'],
      excludeMatches:['https://example.com/demo/excluded*']});
    await f.installApp();await f.bootApp();
    const get=f.api.storage.local.get;
    f.api.storage.local.get=async keys=>{
      const value=await get(keys);
      if(keys===sidebarToolStorageKey(f.tool.id))f.currentUrl=url;
      return value;
    };
    if(url.includes('/history'))assert.deepEqual(await f.bridge('storage.get',{key:'settings'}),
      {value:null,etag:await appPageEtag(null)});
    else await fails(()=>f.bridge('storage.get',{key:'settings'}),'E_DOCUMENT_STALE');
  });
test('Sidebar dispatch rejects a same-document URL change after execution',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const execute=f.api.userScripts.execute,calls=f.executeCalls;
  f.api.userScripts.execute=async input=>{
    const result=await execute(input);f.currentUrl='https://example.com/demo#changed';return result;
  };
  await fails(()=>f.service.requestAppPage({...f.owner,target:{...f.target},operation:'read',payload:{}},{}),'E_DOCUMENT_STALE');
  assert.equal(f.executeCalls,calls+1,'request dispatched once before the post-execution URL fence');
});
test('private storage shares canonical Sidebar etags, limits and tool lock; context uses real localization',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  f.local['opendesk.ui.locale.v1']='ja';
  const context=await f.bridge('readContext');assert.equal(context.locale,'ja');assert.equal(context.catalog.sourceLocale,'en');
  assert.equal(context.catalog.messages.en.hello,'Hello');assert.equal(context.catalog.messages.ja.hello,'こんにちは');
  const locks=[],lockManager={request:async(name,work)=>{locks.push(name);return work();}};
  const run=(operation,payload)=>appPageStorage({api:f.api,owner:f.owner,operation,payload,authorize:()=>f.bridge('authorize'),lockManager});
  const first=await run('storage.get',{key:'settings',withEtag:true});
  const saved=await run('storage.set',{key:'settings',value:{z:2,a:1},ifMatch:first.etag});
  assert.equal(saved.confirmed,true);assert.equal(saved.etag,await appPageEtag({a:1,z:2}));
  assert.deepEqual(locks,['opendesk.sidebar-tools:tool:page-fixture']);
  await fails(()=>run('storage.set',{key:'settings',value:1,ifMatch:first.etag}),'E_STORAGE_CONFLICT');
  await fails(()=>run('storage.set',{key:'other',value:'x'.repeat(8192),ifMatch:first.etag}),'E_TOOL_DATA_LIMIT');
  await fails(()=>run('storage.get',{key:'__proto__'}),'E_SCHEMA');
  assert.deepEqual(Object.keys(f.local[sidebarToolStorageKey(f.tool.id)]),['settings']);
});
test('managed retirement disposes global, removes handler and rejects late delivery',async()=>{
  const context=vm.createContext({setTimeout,clearTimeout});
  const result=await vm.runInContext('(async()=>{const managed=('+installManagedUILifecycle.toString()+')("nonce");'+
    'const runtime=('+installAppPageRuntime.toString()+')({receiptNonce:"nonce"},managed,async()=>({ok:true,data:{ready:true}}));'+
    'OpenDeskAppPage.onRequest(()=>42);const before=await runtime.dispatch("nonce","read",{});await managed.retire("retire");'+
    'let code;try{await OpenDeskAppPage.readContext();}catch(e){code=e.code;}'+
    'let dispatch;try{await runtime.dispatch("nonce","read",{});}catch(e){dispatch=e.code;}return {before,code,dispatch};})()',context);
  assert.equal(result.before,42);assert.equal(result.code,'E_DISPOSED');assert.equal(result.dispatch,'E_DISPOSED');
});

test('disabled parent installs a bound disabled companion and verifies without enabling',async()=>{
  const f=await appFixture();f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};
  const receipt=await f.installApp();assert.equal(receipt.nativeState,'disabled');assert.equal(receipt.ready,true);
  assert.equal(f.appRow().enabled,false);assert.equal(f.appRow().authorization.status,'disabled');assert.equal(f.native.size,0);
  assert.equal((await f.service.verifyAppPage(f.owner,{})).nativeState,'disabled');
  await fails(()=>f.bootApp(),'E_PERMISSION');
  await fails(()=>f.service.requestAppPage({...f.owner,target:f.target,operation:'read',payload:{}},{}),'E_APP_PAGE_OWNER');
});
test('storage capability is required; readContext cannot disclose undeclared private storage',async()=>{
  const f=await appFixture();f.tool.capabilities=['page.module'];f.local[SIDEBAR_TOOL_STORE]=[f.tool];
  f.owner.packageHash=await sidebarToolPackageHash(f.tool);
  f.local[sidebarToolStorageKey(f.tool.id)]={private:'hidden'};
  await f.installApp();await f.bootApp();
  assert.deepEqual((await f.bridge('readContext')).data,{});
  for(const operation of ['storage.get','storage.set'])await fails(()=>f.bridge(operation,{key:'private'}),'E_CAPABILITY');
});
test('named world frozen global dispatch survives separate native executions and carries long TOC responses',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const execution=f.rows().find(row=>row.tag==='page-execution-v1'),context=f.contexts.get(execution.managedUI.worldId);
  const property=vm.runInContext('Object.getOwnPropertyDescriptor(globalThis,"__opendeskAppPageRuntimeV1")',context);
  assert.equal(property.writable,false);assert.equal(property.configurable,false);assert.equal(Object.isFrozen(property.value),true);
  // This is a second native-world evaluation after the real compiled bootstrap.
  vm.runInContext('OpenDeskAppPage.onRequest(()=>({toc:"x".repeat(85000)}))',context);
  const value=await f.service.requestAppPage({...f.owner,target:f.target,operation:'toc.read',payload:{}},{});
  assert.equal(value.toc.length,85000);
  vm.runInContext('OpenDeskAppPage.onRequest(()=>({toc:"x".repeat(131072)}))',context);
  await fails(()=>f.service.requestAppPage({...f.owner,target:f.target,operation:'toc.read',payload:{}},{}),'E_LIMIT');
});
test('synchronize completes before explicit replacement import without tool Web Lock recursion',async()=>{
  const f=await appFixture();await f.installApp();
  f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='epoch-2';
  assert.deepEqual((await f.service.synchronizeAppPages({toolId:f.tool.id})).retired,['app.page-fixture']);
  f.owner.installEpoch='epoch-2';assert.equal((await f.installApp()).nativeState,'registered');
  assert.deepEqual(f.appRow().appOwner,f.owner);
});
test('stale browser session cannot use old companion bridge',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const execution=f.rows().find(row=>row.tag==='page-execution-v1');
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',
    {...execution,browserSessionIncarnation:'old-session'},execution.executionKey));
  await fails(()=>f.bridge('authorize'),'E_PAGE_AUTHORIZATION');
});
test('sidebar identifies an old-session companion without dispatch and recovers on a new document',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const execution=f.rows().find(row=>row.tag==='page-execution-v1');
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',
    {...execution,browserSessionIncarnation:'old-session'},execution.executionKey));
  const calls=f.executeCalls,sources=f.sourceCalls,before=f.snapshot();
  for(let i=0;i<2;i++)await fails(()=>f.service.requestAppPage(
    {...f.owner,target:f.target,operation:'toc.read',payload:{}},{}),'E_APP_PAGE_RELOAD_REQUIRED');
  assert.equal(f.executeCalls,calls);assert.equal(f.sourceCalls,sources);
  assert.deepEqual(f.snapshot(),before,'diagnosis does not rewrite old-session authorization');
  f.navigate('refreshed-document');await f.bootApp();
  assert.deepEqual(await f.service.requestAppPage(
    {...f.owner,target:f.target,operation:'toc.read',payload:{}},{}),{operation:'toc.read',payload:{}});
});
test('old-session diagnostics never replace unique-current or duplicate-instance authorization',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const execution=f.rows().find(row=>row.tag==='page-execution-v1');
  const historical={...execution,executionKey:execution.executionKey+':historical',browserSessionIncarnation:'old-session'};
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',historical,historical.executionKey));
  assert.deepEqual(await f.service.requestAppPage(
    {...f.owner,target:f.target,operation:'toc.read',payload:{}},{}),{operation:'toc.read',payload:{}});
  const duplicate={...execution,executionKey:execution.executionKey+':duplicate'};
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',duplicate,duplicate.executionKey));
  const calls=f.executeCalls,before=f.snapshot();
  await fails(()=>f.service.requestAppPage(
    {...f.owner,target:f.target,operation:'toc.read',payload:{}},{}),'E_PAGE_AUTHORIZATION');
  assert.equal(f.executeCalls,calls);assert.deepEqual(f.snapshot(),before);
});
for(const [first,second] of [['page_auto','manual'],['manual','page_auto']])
test('Sidebar routes past a retired same-document companion: '+first+' then '+second,async()=>{
  const f=await appFixture();await f.installApp();
  const installed=f.appRow();
  f.message(installed.programId);
  const runs={page_auto:f.bootApp,manual:()=>f.service.runInstalledPageProgram({
    programId:installed.programId,manifestHash:installed.manifestHash,
    installationId:installed.authorization.installationId,expectedGeneration:installed.authorization.generation,
    target:f.target},{documentId:'tool-document'})};
  const receipts=()=>f.rows().filter(row=>row.tag==='page-execution-v1'&&
    row.installationToken===installed.token&&row.tabId===f.target.tabId&&row.documentId===f.target.documentId);
  assert.equal((await runs[first]()).state,'completed');
  assert.equal((await runs[second]()).state,'completed');
  const history=receipts(),retired=history.find(row=>row.source===first),live=history.find(row=>row.source===second);
  assert.equal(history.length,2);
  assert.equal(retired.state,'completed');
  assert.equal(retired.managedUI.lifecycle.state,'retired');
  assert.equal(retired.managedUI.lifecycle.receipt.ok,true);
  assert.equal(live.state,'completed');
  assert.equal(live.managedUI.lifecycle.state,'evaluated');
  assert.notEqual(live.managedUI.worldId,retired.managedUI.worldId);

  const native=f.api.userScripts,execute=native.execute,dispatches=[];
  native.execute=async input=>{
    const {world,worldId,target}=input;
    dispatches.push({world,worldId,target});
    return execute(input);
  };
  assert.deepEqual(await f.service.requestAppPage(
    {...f.owner,target:f.target,operation:'toc.read',payload:{section:1}},{}),{operation:'toc.read',payload:{section:1}});
  assert.deepEqual(dispatches,[{world:'USER_SCRIPT',worldId:live.managedUI.worldId,
    target:{tabId:f.target.tabId,documentIds:[f.target.documentId]}}],'dispatch only to the current companion');
  const privateKey=sidebarToolStorageKey(f.tool.id),get=f.api.storage.local.get;
  let privateReads=0;
  f.api.storage.local.get=async keys=>{if(keys===privateKey)privateReads++;return get(keys);};
  const storageRead=execution=>f.bridge('storage.get',{key:'settings'},
    {executionKey:execution.executionKey,receiptNonce:execution.receiptNonce,worldId:execution.managedUI.worldId});
  await fails(()=>storageRead(retired),'E_PAGE_AUTHORIZATION');
  assert.equal(privateReads,0,'retired credentials cannot reach private storage');
  await storageRead(live);assert.equal(privateReads,1,'the current companion retains access');
  assert.deepEqual(receipts(),history,'routing leaves both execution receipts intact');
});
test('synchronization retires the actual managed bridge and retains uncertain cleanup',async()=>{
  const f=await appFixture();f.retireHook=f.previewExecutor.retireInstalled;
  await f.installApp();await f.bootApp();
  const execution=f.rows().find(row=>row.tag==='page-execution-v1'),context=f.contexts.get(execution.managedUI.worldId);
  f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};
  assert.deepEqual((await f.service.synchronizeAppPages()).retired,['app.page-fixture']);
  await assert.rejects(vm.runInContext('OpenDeskAppPage.readContext()',context),{code:'E_DISPOSED'});
  const uncertain=await appFixture();uncertain.retireHook=async()=>({state:'unknown',scope:'managed-ui-only'});
  await uncertain.installApp();await uncertain.bootApp();uncertain.local[SIDEBAR_TOOL_STORE]=[];
  const receipt=await uncertain.service.synchronizeAppPages();assert.deepEqual(receipt.cleanupPending,['app.page-fixture']);
  assert.deepEqual(receipt.revocationPending,[]);
  assert.equal(uncertain.appRow(),undefined);assert.equal(uncertain.native.size,0);
  assert.equal(uncertain.rows().find(row=>row.tag==='page-uninstalled-v1').authorization.status,'disabled');
});

for(const upgrade of [false,true])
test('a revoked parent companion can be replaced while its old document cleanup stays recorded; upgrade='+upgrade,async()=>{
  const f=await appFixture();f.retireHook=f.previewExecutor.retireInstalled;
  await f.installApp();await f.bootApp();
  const previous=structuredClone(f.appRow()),oldMessage=f.message(f.tool.pageModule.programId);
  if(upgrade){
    const {packageHash,...original}=f.tool.pageModule;
    const sourceUtf8=original.sourceUtf8.replace('return 42','return 43');
    const page={...original,version:'1.0.1',revision:2,sourceUtf8,sourceHash:await digestUtf8(sourceUtf8)};
    f.tool={...f.tool,version:'1.0.1',pageModule:{...page,packageHash:await digest(page)}};
    f.local[SIDEBAR_TOOL_STORE]=[f.tool];
  }
  f.retirementError=Error('old document did not acknowledge cleanup');
  f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='epoch-2';
  const receipt=await f.service.synchronizeAppPages({toolId:f.tool.id});
  assert.deepEqual(receipt.revocationPending,[]);
  assert.deepEqual(receipt.cleanupPending,[f.tool.pageModule.programId]);
  assert.equal(f.appRow(),undefined,'a revoked previous parent cannot keep the current installation slot');
  assert.equal(f.native.size,0);
  f.owner={...f.owner,packageHash:await sidebarToolPackageHash(f.tool),installEpoch:'epoch-2'};
  const installed=await f.installApp();
  assert.equal(installed.ready,true);
  assert.equal(f.appRow().appOwner.installEpoch,'epoch-2');
  const archive=f.rows().find(row=>row.tag==='page-cleanup-v1');
  assert.deepEqual(archive.appOwner,previous.appOwner);
  assert.equal(archive.managedCleanup.state,'unknown');
  const calls=f.sourceCalls;
  await assert.rejects(f.service.handleBoot(oldMessage,f.sender));
  assert.equal(f.sourceCalls,calls,'revoked bootstrap cannot execute source again');
  await assert.rejects(f.bootApp(),{code:upgrade?'E_UI_CLEANUP_FAILED':'E_REQUEST_CONFLICT'});
  assert.equal(f.sourceCalls,calls,'the new installation cannot replay source in the uncleared old document');
  const current=structuredClone(f.appRow());
  f.retirementError=null;
  await f.service.observeManagedCleanup({tabId:1});
  assert.deepEqual(f.appRow(),current,'old cleanup cannot mutate the newer installation');
  f.navigate('new-compound-document');
  assert.equal((await f.bootApp()).state,'completed');
  assert.equal(f.sourceCalls,calls+1,'the new installation runs normally in a new document');
});

test('an unconfirmed native revocation still blocks replacement even when managed cleanup is known',async()=>{
  const f=await appFixture();await f.installApp();
  f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='epoch-2';f.access=false;
  const receipt=await f.service.synchronizeAppPages({toolId:f.tool.id});
  assert.deepEqual(receipt.revocationPending,[f.tool.pageModule.programId]);
  assert.equal(f.appRow().tag,'page-installed-v1');
  f.owner={...f.owner,installEpoch:'epoch-2'};
  await fails(()=>f.installApp(),'E_APP_PAGE_OWNER');
  assert.equal(f.rows().some(row=>row.tag==='page-uninstalled-v1'),false);
});
test('request native failure is unknown and never automatically redispatched',async()=>{
  const f=await appFixture();await f.installApp();await f.bootApp();
  const execution=f.rows().find(row=>row.tag==='page-execution-v1'),context=f.contexts.get(execution.managedUI.worldId);
  vm.runInContext('globalThis.effects=0;OpenDeskAppPage.onRequest(()=>{effects++;throw new Error("lost receipt");})',context);
  await fails(()=>f.service.requestAppPage({...f.owner,target:f.target,operation:'mutate',payload:{}},{}),'E_EFFECT_UNKNOWN');
  assert.equal(vm.runInContext('effects',context),1);
});
test('a lost App Page context read repeats the same binding with the new worker',async t=>{
  for(const rejected of [false,true])await t.test(rejected?'port rejected':'empty Chrome response',async()=>{
  const binding={receiptNonce:'nonce',executionKey:'original-document',worldId:'original-world'};
  const messages=[];
  const managed={enroll(){},isRetiring:()=>false};
  const send=async message=>{
    messages.push(message);
    if(messages.length===1){
      if(rejected)throw Error('Message port closed');
      return undefined;
    }
    return {ok:true,data:{locale:'en',data:{}}};
  };
  const bridge=vm.runInNewContext('('+installAppPageRuntime.toString()+')(binding,managed,send);OpenDeskAppPage',
    {binding,managed,send,setTimeout:queueMicrotask});
  assert.deepEqual(await bridge.readContext(),{locale:'en',data:{}});
  const expected={...binding,operation:'readContext',payload:{}};
  assert.deepEqual(structuredClone(messages),[expected,expected]);
  });
});
test('App Page context recovery respects disposal, denial and unknown writes',async t=>{
  for(const scenario of [
    {name:'repeated port failure',operation:'readContext',expected:/Message port closed/,attempts:2},
    {name:'repeated empty response',operation:'readContext',empty:true,expected:{code:'E_EFFECT_UNKNOWN'},attempts:2},
    {name:'explicit denial',operation:'readContext',deniedOn:1,expected:{code:'E_PERMISSION'},attempts:1},
    {name:'denial on retry',operation:'readContext',deniedOn:2,expected:{code:'E_PERMISSION'},attempts:2},
    {name:'retirement before retry',operation:'readContext',retire:true,expected:{code:'E_DISPOSED'},attempts:1},
    {name:'write with lost response',operation:'storage.set',expected:/Message port closed/,attempts:1}
  ])await t.test(scenario.name,async()=>{
    let attempts=0,retiring=false;
    const binding={receiptNonce:'nonce'},managed={enroll(){},isRetiring:()=>retiring};
    const send=async()=>{
      attempts++;
      if(attempts===scenario.deniedOn)return {ok:false,error:{code:'E_PERMISSION',message:'Site access removed'}};
      retiring=scenario.retire===true;
      if(scenario.empty)return undefined;
      throw Error('Message port closed');
    };
    const bridge=vm.runInNewContext('('+installAppPageRuntime.toString()+')(binding,managed,send);OpenDeskAppPage',
      {binding,managed,send,setTimeout:queueMicrotask});
    const run=scenario.operation==='readContext'?()=>bridge.readContext():()=>bridge.storage.set({key:'draft',value:'value'});
    await assert.rejects(run,scenario.expected);
    assert.equal(attempts,scenario.attempts);
  });
});
test('managed retirement waits for an already running request before confirming cleanup',async()=>{
  const context=vm.createContext({setTimeout,clearTimeout});
  const result=await vm.runInContext('(async()=>{const managed=('+installManagedUILifecycle.toString()+')("nonce");'+
    'const runtime=('+installAppPageRuntime.toString()+')({receiptNonce:"nonce"},managed,async()=>({ok:true,data:{ready:true}}));'+
    'let release;OpenDeskAppPage.onRequest(()=>new Promise(done=>{release=done;}));'+
    'const running=runtime.dispatch("nonce","read",{}).catch(e=>e.code);await new Promise(done=>setTimeout(done,0));'+
    'let finished=false;const retirement=managed.retire("retire").then(receipt=>{finished=true;return receipt;});'+
    'await new Promise(done=>setTimeout(done,0));const early=finished;release(42);'+
    'return {early,code:await running,clean:(await retirement).ok};})()',context);
  assert.equal(result.early,false);assert.equal(result.code,'E_DISPOSED');assert.equal(result.clean,true);
});

test('queued synchronization preserves an exact-bound disabled import through verification',async()=>{
  const f=await appFixture();f.retireHook=f.previewExecutor.retireInstalled;
  f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};
  const installed=await f.installApp(),before=structuredClone(f.appRow());
  for(let i=0;i<2;i++){
    assert.deepEqual(await f.service.synchronizeAppPages({toolId:f.tool.id}),
      {status:'synchronized',retired:[],cleanupPending:[],revocationPending:[]});
    assert.deepEqual(f.appRow(),before,'sync must retain installation identity and disabled authorization');
    assert.deepEqual(await f.service.verifyAppPage(f.owner,{}),{...installed,status:'verified'});
  }
  assert.equal(f.native.size,0);assert.equal(f.registerCalls,0);assert.equal(f.sourceCalls,0);
});

test('disabled companion preservation cannot retain a stale native registration',async()=>{
  const f=await appFixture();f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};
  await f.installApp();const nativeId=f.appRow().nativeId;
  f.native.set(nativeId,{id:nativeId,world:'USER_SCRIPT',js:[{code:'stale bootstrap'}]});
  const result=await f.service.synchronizeAppPages({toolId:f.tool.id});
  assert.deepEqual(result.retired,['app.page-fixture']);assert.equal(f.native.size,0);
  assert.equal(f.registerCalls,0);assert.equal(f.sourceCalls,0);
});

test('disabled companion preservation still rejects mismatched parent epoch',async()=>{
  const f=await appFixture();f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};
  await f.installApp();f.local[TOOL_REVOCATION_EPOCHS_STORE][f.tool.id]='replacement-epoch';
  assert.deepEqual((await f.service.synchronizeAppPages()).retired,['app.page-fixture']);
  assert.equal(f.appRow(),undefined);assert.equal(f.native.size,0);
});

test('unknown managed cleanup retains the exact intentionally disabled companion without blocking revocation readiness',async()=>{
  const f=await appFixture();f.retireHook=async()=>({state:'unknown',scope:'managed-ui-only'});
  f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};await f.installApp();
  const before=structuredClone(f.appRow());
  const result=await f.service.synchronizeAppPages();
  assert.deepEqual(result,{status:'synchronized',retired:[],cleanupPending:['app.page-fixture'],revocationPending:[]});
  assert.deepEqual(f.appRow(),before,'cleanup cannot consume the current disabled installation');
  assert.equal(f.appRow().enabled,false);assert.equal(f.registerCalls,0);assert.equal(f.sourceCalls,0);
});

test('a failed cleanup observation preserves the exact intentionally disabled companion across repeated synchronization',async()=>{
  const f=await appFixture();
  f.local[SIDEBAR_TOOL_ENABLE_STORE]={[f.tool.id]:false};await f.installApp();
  const before=structuredClone(f.appRow());
  f.retireHook=async()=>{throw Error('old document observation unavailable');};
  for(let attempt=0;attempt<2;attempt++){
    assert.deepEqual(await f.service.synchronizeAppPages(),
      {status:'synchronized',retired:[],cleanupPending:['app.page-fixture'],revocationPending:[]});
    assert.deepEqual(f.appRow(),before,'DOM observation cannot consume or rotate the current disabled grant');
    assert.equal(f.rows().some(row=>row.tag==='page-uninstalled-v1'),false);
  }
  assert.equal(f.registerCalls,0);assert.equal(f.sourceCalls,0);
});
