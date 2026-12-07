import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {digest,digestUtf8,canonical} from '../../src/platform/protocol.js';
import {PAGE_INSTALL_FORMAT,PAGE_INSTALL_INPUT_LIMIT,validatePageInstallPackage} from '../../src/scripting/user-scripts/page-install-package.js';
import {PAGE_FRAME_DRAFT_LIMIT,wrapPageFrameSource} from '../../src/scripting/user-scripts/page-frame-resources.js';
import {createDependencyManager} from '../../src/scripting/user-scripts/dependency-manager.js';
import {createInstalledPagePrograms} from '../../src/scripting/user-scripts/installed-programs.js';
import {fakeBuiltinSource} from './builtin-support.mjs';
import {buildPageInstallPackage} from '../../scripts/build-page-install-package.mjs';
import {programDraft} from '../fixtures/program-draft.mjs';

const source='// ==UserScript==\n// @match https://example.com/*\n// @noframes\n// @run-at document-idle\n// ==/UserScript==\nasync function main(){throw Error("MUST_NOT_EXECUTE");}\n';
const rules={matches:['https://example.com/*'],excludeMatches:[],allFrames:false,runAt:'document_idle',world:'USER_SCRIPT'};
async function packageFor(overrides={}){
  const payload={format:PAGE_INSTALL_FORMAT,programId:'offline-test',version:'1.0.0',title:'Offline test',revision:1,
    entryFormat:'async-main',sourceUtf8:source,sourceHash:await digestUtf8(source),pageRules:rules,...overrides};
  return {...payload,packageHash:await digest(payload)};
}
function fixture(){
  let db=new Map(['frameworkKV','commandJournal','runs'].map(name=>[name,new Map()])),queue=Promise.resolve();
  const host={tag:'host',namespace:'tool:test',registrationId:'host',hostDocumentId:'doc',hostInstanceId:'instance',
    browserSessionIncarnation:'session',hostUrl:'chrome-extension://test/sidepanel.html',active:true};
  db.get('commandJournal').set('host:host',host);
  const storage={transaction(stores,mode,work){
    const next=queue.then(async()=>{
      const copy=structuredClone(db),table=name=>{assert.ok(stores.includes(name));return copy.get(name);};
      const tx={get:async(n,k)=>structuredClone(table(n).get(k)),all:async n=>[...table(n).values()].map(v=>structuredClone(v)),
        put:async(n,v,k)=>{assert.equal(mode,'readwrite');table(n).set(k,structuredClone(v));},
        delete:async(n,k)=>{assert.equal(mode,'readwrite');table(n).delete(k);}};
      const result=await work(tx);if(mode==='readwrite')db=copy;return result;
    });queue=next.catch(()=>{});return next;
  }};
  const f={granted:true,registers:0,executes:0,previews:0,cleanups:0,native:new Map(),host};
  const assertHost=async sender=>{assert.equal(sender?.id,'test');if(!host.active)throw Object.assign(Error('host inactive'),{code:'E_OWNER'});return structuredClone(host);};
  const api={runtime:{id:'test',getURL:path=>'chrome-extension://test/'+path,
    getManifest:()=>({permissions:f.noScriptDeclaration?[]:['userScripts']})},
    permissions:{contains:async()=>f.granted},
    tabs:{get:async id=>({id,active:true,incognito:false,url:f.navigation?.url})},
    webNavigation:{getAllFrames:async()=>[f.navigation]},
    get userScripts(){return f.scriptsOff?undefined:native;}};
  const native={getScripts:async filter=>{
      if(f.nativeReadError)throw f.nativeReadError;
      if(f.unrelatedNative)return [{id:'unrelated-registration'}];
      return [...f.native.values()].filter(r=>!filter||filter.ids.includes(r.id)).map(v=>structuredClone(v));
    },
      configureWorld:async()=>{},register:async rows=>{f.registers++;if(!f.dropNativeReadback)rows.forEach(r=>f.native.set(r.id,structuredClone(r)));},
      unregister:async({ids})=>ids.forEach(id=>f.native.delete(id)),execute:async()=>{f.executes++;throw Error('must not execute');}};
  const dependencies=createDependencyManager({api,storage,assertHost,loadBuiltin:async()=>fakeBuiltinSource});
  const preview={preview:async input=>{
    f.previews++;
    if(!f.allowPreview)throw Error('must not preview');
    return {state:'preview-evaluated',world:'USER_SCRIPT',sourceHash:await digestUtf8(input.sourceUtf8),documentId:'fixture-preview',
      builtinAbi:fakeBuiltinSource.abi,builtinCatalogSha256:fakeBuiltinSource.catalogSha256,builtinBundleSha256:fakeBuiltinSource.sha256};
  },
    retireInstalled:async()=>{f.cleanups++;return {state:f.cleanupUncertain?'unknown':'retired',scope:'managed-ui-only'};}};
  const make=()=>createInstalledPagePrograms({api,storage,assertHost,dependencies,preview,admission:{},session:'session',loadBuiltin:async()=>fakeBuiltinSource});
  f.service=make();f.restart=()=>{f.service=make();};f.rows=()=>[...db.get('frameworkKV').values()];
  f.installation=()=>f.rows().find(r=>r.tag==='page-installed-v1');f.storage=storage;f.dependencies=dependencies;
  f.import=async(pkg,previous=null)=>f.service.importPageInstallPackage({package:pkg,expectedInstalledManifestHash:previous?.manifestHash??null,
    expectedGeneration:previous?.authorization?.generation??null},{id:'test'});
  return f;
}

test('package validates frozen data, source and package hashes, with frame budget',async()=>{
  const pkg=await packageFor(),checked=await validatePageInstallPackage(pkg);
  assert.equal(PAGE_INSTALL_INPUT_LIMIT,PAGE_FRAME_DRAFT_LIMIT);
  assert.ok(Object.isFrozen(checked)&&Object.isFrozen(checked.pageRules.matches));
  await assert.rejects(validatePageInstallPackage({...pkg,title:'tampered'}),{code:'E_PAGE_PACKAGE_HASH'});
  await assert.rejects(validatePageInstallPackage(await packageFor({sourceHash:'a'.repeat(64)})),{code:'E_SOURCE_HASH'});
  await assert.rejects(validatePageInstallPackage({...pkg,receipt:{state:'preview-evaluated'}}),{code:'E_PAGE_PACKAGE'});
  for(const version of ['1.2','01.2.3','1.2.3-01'])await assert.rejects(validatePageInstallPackage(await packageFor({version})),{code:'E_PAGE_PACKAGE'});
  const framed=await wrapPageFrameSource(source,[{resourceId:'frame',code:'throw Error("never");'}]);
  await validatePageInstallPackage(await packageFor({sourceUtf8:framed,sourceHash:await digestUtf8(framed)}));
  await assert.rejects(validatePageInstallPackage(await packageFor({pageRules:{...rules,allFrames:true}})));
});

test('per-document site access is hashed and restricted to its companion without Page Task or frame resources',async()=>{
  const companion={companionToolId:'offline-test'};
  const legacy=await packageFor({programId:'app.offline-test'});
  const pkg=await packageFor({programId:legacy.programId,siteAccess:'per-document'});
  assert.equal((await validatePageInstallPackage(pkg,companion)).siteAccess,'per-document');
  await assert.rejects(validatePageInstallPackage(pkg),{code:'E_PAGE_SITE_ACCESS'});
  await assert.rejects(validatePageInstallPackage(pkg,{companionToolId:'different-app'}),{code:'E_PAGE_SITE_ACCESS'});
  await assert.rejects(validatePageInstallPackage({...legacy,siteAccess:pkg.siteAccess},companion),{code:'E_PAGE_PACKAGE_HASH'});
  const {siteAccess,...stripped}=pkg;
  await assert.rejects(validatePageInstallPackage(stripped,companion),{code:'E_PAGE_PACKAGE_HASH'});
  await assert.rejects(validatePageInstallPackage(await packageFor({programId:legacy.programId,siteAccess:null}),companion),
    {code:'E_PAGE_SITE_ACCESS'});
  assert.deepEqual(await validatePageInstallPackage(legacy),legacy);

  const pin={taskId:'task-test',version:'1.0.0',manifestHash:'1'.repeat(64),contentHash:'2'.repeat(64),
    targetUrl:'https://example.com/'};
  for(const sourceUtf8 of [source+'// @opendesk-task '+JSON.stringify(pin)+'\n',
    await wrapPageFrameSource(source,[{resourceId:'frame',code:'void 0;'}])]){
    const fields={programId:legacy.programId,sourceUtf8,sourceHash:await digestUtf8(sourceUtf8)};
    await validatePageInstallPackage(await packageFor(fields),companion);
    await assert.rejects(validatePageInstallPackage(await packageFor({...fields,siteAccess}),companion),
      {code:'E_PAGE_SITE_ACCESS'});
  }
});

test('document_end offline packages preserve reviewed timing without executing source during import',async()=>{
  const sourceUtf8=source.replace('document-idle','document-end');
  const pkg=await packageFor({sourceUtf8,sourceHash:await digestUtf8(sourceUtf8),
    pageRules:{...rules,runAt:'document_end'}});
  assert.equal((await validatePageInstallPackage(pkg)).pageRules.runAt,'document_end');
  const f=fixture(),installed=await f.import(pkg);
  assert.equal(installed.pageRules.runAt,'document_end');
  assert.equal(installed.authorization.scope.pageRules.runAt,'document_end');
  assert.equal(f.native.get(installed.nativeId).runAt,'document_end');
  assert.equal(f.executes,0);assert.equal(f.previews,0);
});

test('external requires, invalid frame hashes and unsupported timing cannot import',async()=>{
  const external=source.replace('// @match','// @require https://example.com/fixed.js\n// @match');
  await assert.rejects(validatePageInstallPackage(await packageFor({sourceUtf8:external,sourceHash:await digestUtf8(external)})),{code:'E_DEPENDENCY_LOCK'});
  for(const code of [source+'\nimport("https://example.com/module.js");',
    await wrapPageFrameSource(source,[{resourceId:'frame',code:'import("https://example.com/module.js");'}])])
    await assert.rejects(validatePageInstallPackage(await packageFor({sourceUtf8:code,sourceHash:await digestUtf8(code)})),{code:'E_DEPENDENCY_MODULE'});
  const framed=await wrapPageFrameSource(source,[{resourceId:'frame',code:'void 0;'}]);
  const broken=framed.replace('void 0;','void 1;');
  await assert.rejects(validatePageInstallPackage(await packageFor({sourceUtf8:broken,sourceHash:await digestUtf8(broken)})),{code:'E_PAGE_FRAME_RESOURCE_HASH'});
  const early=source.replace('document-idle','document-start');
  await assert.rejects(validatePageInstallPackage(await packageFor({sourceUtf8:early,sourceHash:await digestUtf8(early),pageRules:{...rules,runAt:'document_start'}})),{code:'E_PAGE_RULES'});
});

test('fresh import persists registered installation and explicit local proof without executing source',async()=>{
  const f=fixture(),pkg=await packageFor(),installed=await f.import(pkg);
  assert.equal(installed.nativeState,'registered');assert.equal(installed.authorization.status,'active');
  assert.equal(installed.authorization.generation,1);assert.equal(installed.enabled,true);
  for(const k of ['programId','revision','sourceHash','manifestHash','pageRules','enabled','nativeState','authorization','error'])assert.ok(Object.hasOwn(installed,k));
  assert.equal(f.executes,0);assert.equal(f.previews,0);assert.equal(f.registers,1);
  const proof=f.rows().find(r=>r.tag==='page-verification-v1');
  assert.equal(proof.receipt.state,'package-validated');assert.equal(proof.receipt.packageHash,pkg.packageHash);
  assert.equal(proof.receipt.documentId,undefined);assert.equal(proof.status,'Available');
  f.restart();await f.service.reconcile();
  assert.equal((await f.service.listPagePrograms({},{id:'test'})).installed[0].nativeState,'registered');
  assert.equal(f.executes,0);assert.equal(f.registers,1);
});

test('legacy installed list reads its exact fixed source without changing installation or authority',async()=>{
  const f=fixture(),sourceUtf8=source.replace('// @match','// @version 0.4.17\n// @match');
  const pkg=await packageFor({version:'0.4.17',sourceUtf8,sourceHash:await digestUtf8(sourceUtf8)});
  const installed=await f.import(pkg),{version,about,...legacy}=f.installation();
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',legacy,
    'page-installed:'+canonical(['tool:test',pkg.programId])));
  const before=structuredClone(f.rows());
  f.restart();
  const listed=await f.service.listPagePrograms({},{id:'test'});
  assert.equal(listed.installed[0].version,'0.4.17');
  assert.equal(listed.catalog[0].installed.version,'0.4.17');
  assert.equal(listed.installed[0].manifestHash,installed.manifestHash);
  assert.deepEqual(listed.installed[0].authorization,installed.authorization);
  assert.deepEqual(f.rows(),before,'readback must not migrate or mutate an installation');
  assert.equal(f.executes,0);assert.equal(f.previews,0);assert.equal(f.registers,1);

  // A different candidate cannot supply the installed program's UI version.
  const candidate=before.find(row=>row.tag==='page-candidate-v1');
  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',
    {...candidate,manifestHash:'f'.repeat(64)},'page-candidate:'+canonical(['tool:test',pkg.programId,pkg.revision])));
  assert.equal((await f.service.listPagePrograms({},{id:'test'})).installed[0].version,undefined);

  await f.storage.transaction(['frameworkKV'],'readwrite',tx=>tx.put('frameworkKV',
    {...candidate,sourceUtf8:sourceUtf8.replace('0.4.17','9.9.9')},
    'page-candidate:'+canonical(['tool:test',pkg.programId,pkg.revision])));
  assert.equal((await f.service.listPagePrograms({},{id:'test'})).installed[0].version,undefined,
    'unverified source bytes must not advertise a newer compatible version');
});

test('offline Page About survives restart and repeat import, and absent fields disappear on upgrade',async()=>{
  const f=fixture(),sourceUtf8=source.replace('// @match',
    '// @version 0.4.17\n// @author Example Team\n// @homepageURL https://dev.example.com/project\n// @supportURL https://help.example.com/issues\n// @match');
  const pkg=await packageFor({version:'1.2.3',revision:27,sourceUtf8,sourceHash:await digestUtf8(sourceUtf8)});
  const installed=await f.import(pkg),before=structuredClone(f.rows());
  const about={version:'1.2.3',revision:27,author:'Example Team',homepage:'https://dev.example.com/project',supportUrl:'https://help.example.com/issues'};
  const pick=row=>Object.fromEntries(Object.keys(about).map(k=>[k,row[k]]));
  assert.deepEqual(pick(installed),about);
  f.restart();
  assert.deepEqual(pick((await f.service.listPagePrograms({},{id:'test'})).installed[0]),about);
  assert.deepEqual(await f.import(pkg,installed),installed);
  assert.deepEqual(await f.import(await packageFor({version:'9.9.9',title:'Conflicting title',revision:27,
    sourceUtf8,sourceHash:pkg.sourceHash}),installed),installed);
  assert.deepEqual(f.rows(),before);
  assert.equal(f.registers,1);

  const upgraded=await f.import(await packageFor({version:'1.3.0',revision:28}),installed);
  const listed=(await f.service.listPagePrograms({},{id:'test'})).installed[0];
  assert.deepEqual(listed,upgraded);
  assert.equal(listed.version,'1.3.0');assert.equal(listed.revision,28);
  for(const field of ['author','homepage','supportUrl'])assert.equal(Object.hasOwn(listed,field),false);
});

test('a permission retry with a conflicting package version keeps the first revision receipt',async()=>{
  const f=fixture(),pkg=await packageFor({version:'1.2.3'});
  f.granted=false;
  await assert.rejects(f.import(pkg),{code:'E_PERMISSION'});
  assert.equal(f.installation(),undefined);
  assert.equal(f.registers,0);
  const proof=f.rows().find(row=>row.tag==='page-verification-v1');
  f.granted=true;
  const installed=await f.import(await packageFor({version:'9.9.9'}));
  assert.equal(installed.version,'1.2.3');
  assert.deepEqual(f.rows().find(row=>row.tag==='page-verification-v1'),proof);
});

test('an exact frozen direct script supplies About fields, while a package import can reuse preview proof',async()=>{
  for(const packaged of [false,true]){
    const f=fixture(),sender={id:'test'},programId='offline-test',revision=27;
    f.allowPreview=true;
    const sourceUtf8=source.replace('// @match',
      '// @version 0.4.17\n// @author Example Team\n// @website https://dev.example.com/project\n// @supportURL javascript:invalid\n// @match');
    const {manifestHash}=await f.dependencies.importPageCandidate({programId,revision,sourceUtf8,entryFormat:'async-main',
      importSourceUrl:null,lockId:null,pageRules:rules},sender);
    await f.service.verifyPageCandidate({programId,revision,target:{}},sender);
    await f.service.makePageAvailable({programId,revision,manifestHash},sender);
    const request={programId,revision,manifestHash,expectedInstalledManifestHash:null};
    await assert.rejects(f.service.installPageProgram({...request,version:'9.9.9'},sender),{code:'E_SCHEMA'});
    const installed=packaged?await f.import(await packageFor({programId,revision,version:'1.2.3',sourceUtf8,
      sourceHash:await digestUtf8(sourceUtf8)})):await f.service.installPageProgram(request,sender);
    assert.equal(installed.version,packaged?'1.2.3':'0.4.17');
    assert.equal(installed.author,'Example Team');assert.equal(installed.homepage,'https://dev.example.com/project');
    assert.equal(Object.hasOwn(installed,'supportUrl'),false);
    assert.equal(f.rows().find(row=>row.tag==='page-verification-v1').receipt.state,'preview-evaluated');
    assert.deepEqual((await f.service.listPagePrograms({},sender)).installed[0],installed);
  }
});

test('same identity is a no-op including token/generation/proof/unknown cleanup; disabled stays disabled',async()=>{
  const f=fixture(),pkg=await packageFor(),first=await f.import(pkg),snapshot=structuredClone(f.rows()),cleanups=f.cleanups;
  assert.deepEqual(await f.import(pkg,first),first);assert.deepEqual(f.rows(),snapshot);
  assert.equal(f.cleanups,cleanups);assert.equal(f.registers,1);assert.equal(f.previews,0);
  const disabled=await f.service.setInstalledPageEnabled({programId:pkg.programId,manifestHash:first.manifestHash,installationId:first.authorization.installationId,
    expectedGeneration:first.authorization.generation,enabled:false},{id:'test'});
  const before=structuredClone(f.rows());
  assert.equal((await f.import(pkg,disabled)).enabled,false);assert.deepEqual(f.rows(),before);
  assert.equal(f.native.size,0);assert.equal(f.registers,1);
});

test('fixed revision conflicts, stale CAS, inactive Host and denied site permission are fenced',async()=>{
  const f=fixture(),pkg=await packageFor(),installed=await f.import(pkg),before=structuredClone(f.rows());
  const changedSource=source+'\n// changed revision bytes';
  await assert.rejects(f.import(await packageFor({sourceUtf8:changedSource,sourceHash:await digestUtf8(changedSource)}),installed),{code:'E_REQUEST_CONFLICT'});
  await assert.rejects(f.import(await packageFor({entryFormat:'classic-userscript'}),installed),{code:'E_REQUEST_CONFLICT'});
  await assert.rejects(f.import(pkg),{code:'E_REVISION'});
  await assert.rejects(f.import(pkg,{...installed,authorization:{...installed.authorization,generation:9}}),{code:'E_REVISION'});
  f.host.active=false;await assert.rejects(f.import(pkg,installed),{code:'E_OWNER'});f.host.active=true;
  assert.deepEqual(f.rows(),before);
  const denied=fixture();denied.granted=false;
  await assert.rejects(denied.import(pkg),{code:'E_PERMISSION'});assert.equal(denied.installation(),undefined);assert.equal(denied.registers,0);
});

test('package upgrades reuse original installer CAS, scope approval and disabled state',async()=>{
  for(const enabled of [true,false]){
    const f=fixture(),pkg=await packageFor();let previous=await f.import(pkg);
    if(!enabled)previous=await f.service.setInstalledPageEnabled({programId:pkg.programId,
      manifestHash:previous.manifestHash,installationId:previous.authorization.installationId,expectedGeneration:previous.authorization.generation,enabled:false},{id:'test'});
    const oldToken=f.installation().token,oldProof=structuredClone(f.rows().find(r=>r.tag==='page-verification-v1'));
    const nextSource=source.replace('https://example.com/*','https://example.net/*');
    const nextRules={...rules,matches:['https://example.net/*']};
    const next=await packageFor({revision:2,version:'1.1.0',sourceUtf8:nextSource,
      sourceHash:await digestUtf8(nextSource),pageRules:nextRules});
    await assert.rejects(f.import(next,{...previous,authorization:{...previous.authorization,
      generation:previous.authorization.generation+1}}),{code:'E_REVISION'});
    f.granted=false;await assert.rejects(f.import(next,previous),{code:'E_PERMISSION'});
    assert.equal(f.installation().token,oldToken);
    assert.equal(f.installation().authorization.generation,previous.authorization.generation);
    f.granted=true;const upgraded=await f.import(next,previous);
    assert.equal(upgraded.revision,2);assert.notEqual(upgraded.manifestHash,previous.manifestHash);
    assert.equal(upgraded.authorization.installationId,previous.authorization.installationId);
    assert.equal(upgraded.authorization.generation,previous.authorization.generation+1);
    assert.notEqual(f.installation().token,oldToken);assert.equal(upgraded.nativeId,previous.nativeId);
    assert.deepEqual(upgraded.pageRules,nextRules);assert.deepEqual(upgraded.authorization.scope.pageRules,nextRules);
    assert.equal(upgraded.enabled,enabled);assert.equal(upgraded.authorization.status,enabled?'active':'disabled');
    assert.equal(upgraded.nativeState,enabled?'registered':'disabled');assert.equal(f.native.size,enabled?1:0);
    assert.deepEqual(f.rows().find(r=>r.tag==='page-verification-v1'&&r.revision===1),oldProof);
    const snapshot=structuredClone(f.rows());assert.deepEqual(await f.import(next,upgraded),upgraded);
    assert.deepEqual(f.rows(),snapshot);assert.equal(f.previews,0);assert.equal(f.executes,0);
  }
});

test('pending managed UI cleanup is retained without blocking a disabled package upgrade',async()=>{
  const f=fixture(),pkg=await packageFor(),first=await f.import(pkg);
  f.cleanupUncertain=true;
  const disabled=await f.service.setInstalledPageEnabled({
    programId:pkg.programId,manifestHash:first.manifestHash,installationId:first.authorization.installationId,
    expectedGeneration:first.authorization.generation,enabled:false
  },{id:'test'});
  assert.equal(f.installation().managedCleanup?.state,'unknown');
  const altered=source+'\n// new content';
  const next=await packageFor({revision:2,version:'1.1.0',
    sourceUtf8:altered,sourceHash:await digestUtf8(altered)});
  const before=structuredClone(f.installation()),registers=f.registers;
  const nativeBefore=structuredClone([...f.native.entries()]);
  const upgraded=await f.import(next,disabled);
  assert.equal(upgraded.revision,2);assert.equal(upgraded.enabled,false);
  assert.equal(upgraded.nativeState,'disabled');assert.equal(upgraded.managedCleanup.state,'unknown');
  assert.equal(upgraded.authorization.installationId,before.authorization.installationId);
  assert.equal(upgraded.authorization.generation,before.authorization.generation+1);
  assert.deepEqual(f.installation().managedCleanup,before.managedCleanup);
  assert.deepEqual([...f.native.entries()],nativeBefore);
  assert.equal(f.registers,registers);
  assert.equal(f.previews,0);assert.equal(f.executes,0);
});

test('native unknown readback is queryable and re-import never replays registration',async()=>{
  const f=fixture();f.dropNativeReadback=true;
  const pkg=await packageFor(),unknown=await f.import(pkg);
  assert.equal(unknown.nativeState,'activation-unconfirmed');assert.equal(unknown.ready,false);
  const snapshot=structuredClone(f.rows()),registers=f.registers;
  await assert.rejects(f.import(pkg,unknown),{code:'E_PAGE_INSTALL_PENDING'});
  assert.deepEqual(f.rows(),snapshot);assert.equal(f.registers,registers);
  f.restart();await f.service.reconcile();
  assert.equal((await f.service.listPagePrograms({},{id:'test'})).installed[0].nativeState,'activation-unconfirmed');
  await assert.rejects(f.service.checkInstalledPage({programId:unknown.programId,manifestHash:unknown.manifestHash,
    installationId:unknown.authorization.installationId,expectedGeneration:unknown.authorization.generation},{id:'test'}),
  {code:'E_EFFECT_UNKNOWN'});
  assert.equal(f.registers,1);
});

test('a fresh import fails before saving an installation if Chrome already has the registration ID',async()=>{
  const f=fixture(),pkg=await packageFor();
  const id='opendesk-page-boot-'+(await digest(['tool:test',pkg.programId])).slice(0,48);
  const registration={id};
  f.native.set(id,registration);
  await assert.rejects(f.import(pkg),{code:'E_PAGE_REGISTRATION_CONFLICT'});
  assert.equal(f.installation(),undefined);
  assert.deepEqual((await f.service.listPagePrograms({},{id:'test'})).installed,[]);
  assert.deepEqual([...f.native.values()],[registration]);
  assert.equal(f.registers,0);
});

test('a waiting installation exposes a Chrome registration conflict without adopting or replacing the script',async()=>{
  const f=fixture(),pkg=await packageFor(),sender={id:'test'};
  f.scriptsOff=true;
  const waiting=await f.import(pkg);
  f.native.set(waiting.nativeId,{id:waiting.nativeId});
  f.scriptsOff=false;
  const snapshot=structuredClone(f.rows()),native=structuredClone(f.native);
  const args={programId:waiting.programId,manifestHash:waiting.manifestHash,
    installationId:waiting.authorization.installationId,expectedGeneration:waiting.authorization.generation};
  const [blocked]=(await f.service.listPagePrograms({},sender)).installed;
  assert.equal(blocked.nativeState,'blocked');
  assert.equal(blocked.error.code,'E_PAGE_REGISTRATION_CONFLICT');
  assert.equal(blocked.ready,false);
  assert.deepEqual(blocked.authorization,waiting.authorization);
  await assert.rejects(f.service.checkInstalledPage(args,sender),{code:'E_PAGE_REGISTRATION_CONFLICT'});
  await assert.rejects(f.import(pkg,waiting),{code:'E_PAGE_REGISTRATION_CONFLICT'});
  await f.service.reconcile();
  assert.deepEqual(f.rows(),snapshot);
  assert.deepEqual(f.native,native);
  assert.equal(f.registers,0);
  f.native.clear();
  const ready=await f.service.checkInstalledPage(args,sender);
  assert.equal(ready.nativeState,'registered');
  assert.deepEqual(ready.authorization,waiting.authorization);
  assert.equal(f.registers,1);
});

test('checking a waiting independent Page keeps its approved identity across switch changes',async()=>{
  const f=fixture(),sender={id:'test'};
  f.scriptsOff=true;
  const waiting=await f.import(await packageFor());
  const args={programId:waiting.programId,manifestHash:waiting.manifestHash,
    installationId:waiting.authorization.installationId,expectedGeneration:waiting.authorization.generation};
  assert.equal((await f.service.checkInstalledPage(args,sender)).nativeState,'waiting-user-scripts');
  f.scriptsOff=false;
  await assert.rejects(f.service.checkInstalledPage({...args,expectedGeneration:999},sender),{code:'E_REVISION'});
  f.granted=false;
  await assert.rejects(f.service.checkInstalledPage(args,sender),{code:'E_PERMISSION'});
  assert.equal(f.registers,0);
  f.granted=true;
  const registered=await f.service.checkInstalledPage(args,sender);
  assert.equal(registered.ready,true);
  assert.deepEqual(registered.authorization,waiting.authorization);
  f.scriptsOff=true;
  f.restart();await f.service.reconcile();
  const [paused]=(await f.service.listPagePrograms({},sender)).installed;
  assert.equal(paused.nativeState,'paused-user-scripts');
  assert.deepEqual(paused.authorization,waiting.authorization);
  f.scriptsOff=false;
  assert.deepEqual(await f.service.checkInstalledPage(args,sender),registered);
  assert.equal(f.registers,1);
  assert.equal(f.executes,0);
});

test('the project package survives unavailable scripts and a matching navigation registers the same installation',async()=>{
  const f=fixture();f.scriptsOff=true;
  const pkg=JSON.parse(await readFile(new URL('../../projects/ai-scroll-navigation/ai-scroll-navigation.opendesk-page.json',import.meta.url)));
  const sender={id:'test'},loaded=async()=>(await f.service.listPagePrograms({},sender)).installed[0];
  const waiting=await f.import(pkg);
  assert.equal(waiting.programId,'opendesk.ai-scroll-navigation');assert.equal(waiting.version,pkg.version);assert.equal(waiting.revision,pkg.revision);
  assert.equal(waiting.nativeState,'waiting-user-scripts');assert.equal(waiting.ready,false);
  assert.equal(waiting.authorization.status,'active');assert.equal(f.registers,0);
  f.restart();await f.service.reconcile();assert.deepEqual(await loaded(),waiting);
  assert.deepEqual(await f.import(pkg,waiting),waiting);
  f.scriptsOff=false;
  const navigate=url=>f.service.hintPreparation(f.navigation={tabId:1,frameId:0,documentLifecycle:'active',documentId:url,url});
  await navigate('https://example.com/');assert.equal(f.registers,0);
  await navigate('https://chatgpt.com/');
  const ready=await loaded();assert.equal(ready.ready,true);assert.equal(ready.nativeState,'registered');
  assert.deepEqual(ready.authorization,waiting.authorization);
  assert.equal(ready.manifestHash,waiting.manifestHash);assert.equal(ready.version,waiting.version);
  await navigate('https://gemini.google.com/');assert.equal(f.registers,1);assert.equal(f.executes,0);
});

test('an undispatched installation can be disabled and removed while scripts are unavailable',async()=>{
  const f=fixture();f.scriptsOff=true;
  const pkg=await packageFor(),row=await f.import(pkg),sender={id:'test'};
  const identity=r=>({programId:r.programId,manifestHash:r.manifestHash,
    installationId:r.authorization.installationId,expectedGeneration:r.authorization.generation});
  const disabled=await f.service.setInstalledPageEnabled({...identity(row),enabled:false},sender);
  assert.equal(disabled.nativeState,'disabled');assert.equal(disabled.authorization.status,'disabled');
  assert.equal((await f.service.listPagePrograms({},sender)).installed[0].nativeState,'disabled');
  const enabled=await f.service.setInstalledPageEnabled({...identity(disabled),enabled:true},sender);
  assert.equal(enabled.nativeState,'waiting-user-scripts');
  assert.equal((await f.service.uninstallPageProgram(identity(enabled),sender)).uninstalled,true);
  f.scriptsOff=false;await f.service.reconcile();
  assert.deepEqual((await f.service.listPagePrograms({},sender)).installed,[]);assert.equal(f.registers,0);
});

test('the waiting receipt does not bypass real site revocation or misclassify unrelated native failures',async()=>{
  const pkg=await packageFor(),f=fixture();f.scriptsOff=true;f.granted=false;
  await assert.rejects(f.import(pkg),{code:'E_PERMISSION'});
  assert.equal(f.installation(),undefined);
  f.granted=true;f.noScriptDeclaration=true;
  await assert.rejects(f.import(pkg),{code:'E_USER_SCRIPTS_UNAVAILABLE'});
  f.scriptsOff=false;f.nativeReadError=Error('temporary native error');
  await assert.rejects(f.import(pkg),{code:'E_USER_SCRIPTS_NATIVE'});
  assert.equal(f.installation(),undefined);
  f.nativeReadError=null;f.scriptsOff=true;f.noScriptDeclaration=false;
  const waiting=await f.import(pkg);
  f.granted=false;await f.service.revokePermissions({origins:pkg.pageRules.matches});
  f.granted=true;f.scriptsOff=false;await f.service.reconcile();
  const [row]=(await f.service.listPagePrograms({},{id:'test'})).installed;
  assert.equal(row.authorization.status,'suspended');assert.equal(row.authorization.generation,waiting.authorization.generation+1);
  assert.equal(row.ready,false);assert.equal(f.registers,0);
});

test('same-version import rejects missing or unrelated native registration without state changes or replay',async()=>{
  for(const unrelated of [false,true]){
    const f=fixture(),pkg=await packageFor(),installed=await f.import(pkg),snapshot=structuredClone(f.rows());
    const cleanups=f.cleanups;
    f.native.clear();f.unrelatedNative=unrelated;
    await assert.rejects(f.import(pkg,installed),{code:'E_PAGE_INSTALLATION'});
    assert.deepEqual(f.rows(),snapshot);assert.equal(f.registers,1);assert.equal(f.executes,0);
    assert.equal(f.previews,0);assert.equal(f.cleanups,cleanups);
  }
});

test('same-version import rejects failed native readback without returning stored registered receipt',async()=>{
  const f=fixture(),pkg=await packageFor(),installed=await f.import(pkg),snapshot=structuredClone(f.rows());
  const cleanups=f.cleanups;
  // Reproduce Chrome's exact disabled-userScripts guard and verify generic
  // native errors retain a separate, actionable error classification.
  f.nativeReadError=Error("'userScripts.getScripts' is not available in this context.");
  await assert.rejects(f.import(pkg,installed),{code:'E_USER_SCRIPTS_UNAVAILABLE'});
  f.nativeReadError=Error('userScripts unavailable');
  await assert.rejects(f.import(pkg,installed),{code:'E_USER_SCRIPTS_NATIVE'});
  assert.deepEqual(f.rows(),snapshot);assert.equal(f.registers,1);assert.equal(f.executes,0);
  assert.equal(f.previews,0);assert.equal(f.cleanups,cleanups);
});

test('CLI validates draft and preserves actual compiled async-main bytes and source identity',async()=>{
  const draft=await programDraft('page-userscript');draft.sourceUtf8=source;
  draft.build={...draft.build,sourceHash:await digestUtf8(source),byteLength:Buffer.byteLength(source)};
  const built=await buildPageInstallPackage(draft,{revision:1,title:'CLI'});
  assert.equal(built.sourceUtf8,draft.sourceUtf8);assert.equal(built.sourceHash,draft.build.sourceHash);
  assert.equal(built.entryFormat,'async-main');assert.equal(built.programId,draft.project.id);
  const dir=await mkdtemp(join(tmpdir(),'page-install-'));
  try{
    await writeFile(join(dir,'draft.json'),JSON.stringify(draft));
    await promisify(execFile)(process.execPath,['scripts/build-page-install-package.mjs','--input',join(dir,'draft.json'),'--out',join(dir,'package.json'),'--revision','1','--title','CLI']);
    assert.equal(canonical(JSON.parse(await readFile(join(dir,'package.json'),'utf8'))),canonical(built));
    await assert.rejects(buildPageInstallPackage({...draft,sourceUtf8:source+' '},{revision:1,title:'CLI'}),{code:'E_PROGRAM_HASH'});
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('RPC is on the existing authenticated Host route',async()=>{
  const broker=await readFile(new URL('../../src/platform/host/broker.js',import.meta.url),'utf8');
  assert.match(broker,/createMethodRoutes\(installedPages,\[[^\]]*'importPageInstallPackage'[^\]]*\]\)/);
  assert.match(broker,/const authenticate = \(request,sender\) => authority\.assertHost\(sender, request\.registrationId\)/);
  assert.match(broker,/if \(message\.type !== 'registerHost'\) await authenticate\(message,sender\)/);
  assert.match(broker,/return route\(p,sender\)/);
});
