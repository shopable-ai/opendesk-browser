import test from 'node:test';
import assert from 'node:assert/strict';
import {access,cp,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {canonical,digestUtf8} from '../../src/platform/protocol.js';
import {BUILTIN_ABI,BUILTIN_RUNTIME_CATALOG} from '../../src/libs/runtime-contract.js';
import {assertControllerBuiltinIdentity,builtinIdentity} from '../../src/libs/identity.js';
import {createDependencyManager} from '../../src/scripting/user-scripts/dependency-manager.js';
import {createInstalledPagePrograms} from '../../src/scripting/user-scripts/installed-programs.js';
import {loadBuiltinPageSource} from '../../src/libs/loader.js';
import {registerDefaultPreinstall,DEFAULT_PREINSTALL_STORE} from '../../src/sidebar-tools/preinstall-intent.js';
import {SIDEBAR_TOOL_FORMAT_V2,SIDEBAR_TOOL_STORE,sidebarToolPackageHash} from '../../src/ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {fakeBuiltinSource} from './builtin-support.mjs';
import {
  HISTORICAL_GRAYDOVE_PAGE_IDENTITIES,
  HISTORICAL_GRAYDOVE_WORKER_IDENTITIES,
  assertDefaultRuntimeAbiContract,
  assertUpgradeCompatible,
  readArchiveBuiltinPageIdentity,
  readArchiveBuiltinWorkerIdentity,
  verifyBuiltinSourceUpgradeContract,
  verifyPackageBuiltinUpgrade,
} from '../../scripts/verify-builtin-upgrade.mjs';

test('source upgrade gate admits current ABI for arbitrary bundle rebuilds and optional catalog additions',async()=>{
  const result=await verifyBuiltinSourceUpgradeContract();
  assert.equal(result.status,'passed');
  assert.equal(result.checkedBaselines.length,HISTORICAL_GRAYDOVE_PAGE_IDENTITIES.length);
  assert.equal(result.checkedWorkerBaselines.length,HISTORICAL_GRAYDOVE_WORKER_IDENTITIES.length);

  // Recompiling bundles or adding an opt-in library must never break existing
  // Page or Controller installations under the same BUILTIN_ABI.
  const withNewOptional=structuredClone(BUILTIN_RUNTIME_CATALOG);
  withNewOptional.libraries.mermaid={id:'mermaid',version:'11.0.0',output:'libs/packages/mermaid.js',worlds:['USER_SCRIPT'],default:false};
  const optionalResult=await verifyBuiltinSourceUpgradeContract({
    catalog:withNewOptional,
    identity:{abi:BUILTIN_ABI,catalogSha256:'c'.repeat(64),bundleSha256:'9'.repeat(64)},
  });
  assert.equal(optionalResult.status,'passed');
});

test('source upgrade gate fails closed when ABI breaks, default libs drift, or digest format is invalid',async()=>{
  const baseline=await verifyBuiltinSourceUpgradeContract();
  await assert.rejects(
    verifyBuiltinSourceUpgradeContract({
      identity:{...baseline.candidate,abi:'opendesk-builtins.v99'},
    }),
    /Builtin upgrade gate failed.*E_BUILTIN_VERSION_UNAVAILABLE/
  );
  const brokenDefault=structuredClone(BUILTIN_RUNTIME_CATALOG);
  brokenDefault.libraries.lodash.version='5.0.0';
  assert.throws(
    ()=>assertDefaultRuntimeAbiContract(brokenDefault),
    /Default built-in libraries changed without bumping BUILTIN_ABI/
  );
  const brokenBootstrap=structuredClone(BUILTIN_RUNTIME_CATALOG);
  brokenBootstrap.bootstrapSha256='0'.repeat(64);
  assert.throws(
    ()=>assertDefaultRuntimeAbiContract(brokenBootstrap),
    /Default bootstrapSha256 changed without bumping BUILTIN_ABI/
  );
  assert.throws(
    ()=>assertUpgradeCompatible(
      HISTORICAL_GRAYDOVE_PAGE_IDENTITIES,
      {abi:BUILTIN_ABI,catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',bundleSha256:'not-hex'},
      'synthetic-invalid'
    ),
    /Builtin upgrade gate failed.*E_BUILTIN_VERSION_UNAVAILABLE/
  );
});

const hasDist=await access('dist/production').then(()=>true,()=>false);

test('package upgrade gate self-heals blocked historical Page rows and admits historical Tasks on built production package',
  {skip:hasDist?false:'dist/production not built yet'},async t=>{
  const report=await verifyPackageBuiltinUpgrade('dist/production');
  assert.equal(report.status,'passed');
  assert.equal(report.candidate.abi,BUILTIN_ABI);
  assert.equal(report.candidateWorker.abi,BUILTIN_ABI);
  assert.equal(report.verifiedBaselines.length,HISTORICAL_GRAYDOVE_PAGE_IDENTITIES.length);
  assert.equal(report.verifiedWorkerBaselines.length,HISTORICAL_GRAYDOVE_WORKER_IDENTITIES.length);

  const temp=await mkdtemp(join(tmpdir(),'upgrade-gate-neg-'));
  t.after(()=>rm(temp,{recursive:true,force:true}));
  await cp('dist/production',temp,{recursive:true});
  const manifestPath=join(temp,'libs/builtin-resources.json');
  const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
  manifest.abi='opendesk-builtins.v99';
  await writeFile(manifestPath,JSON.stringify(manifest));
  await assert.rejects(verifyPackageBuiltinUpgrade(temp),/E_BUILTIN_VERSION_UNAVAILABLE|upgrade gate failed/);

  const zipPath=join(temp,'incompatible-baseline.zip');
  execFileSync('python3',['-c',
    'import os,sys,zipfile\nsrc,out=sys.argv[1],sys.argv[2]\nwith zipfile.ZipFile(out,"w") as z:\n for r,_,fs in os.walk(src):\n  for f in fs:\n   p=os.path.join(r,f)\n   rel=os.path.relpath(p,src)\n   if rel.startswith("libs/") or rel=="scripting/sandbox/worker-runtime.js":z.write(p,rel)\n',
    temp,zipPath]);
  await assert.rejects(
    verifyPackageBuiltinUpgrade('dist/production',{baselineArchive:zipPath}),
    /E_BUILTIN_VERSION_UNAVAILABLE/
  );
});

const archivedReleases=[
  {label:'2.0.8-local',path:'artifacts/graydove/2.0.8-local-20261203.YATOI2/opendesk-browser-production.zip',
    expectedPage:'cd21c8594c918b695f4211fc3c1610c9327f89291b13a5938159f5e798c867ad',
    expectedWorker:'0d9546d5137529ea6b53fb59bbb264379126754c3316390fb3e5a11708c530ae'},
  {label:'2.0.9-preview',path:'work/graydove-2.0.9-preview.rLDo5I/opendesk-browser-production.zip',
    expectedPage:'b646b9a27ffa427f0083d6a0ed2a81cae7e76ac03e5c3799142c069ae7778246',
    expectedWorker:'f75e6d9796575b46d2e88a78d20c29bfe462f35fb962db6d5bb35ee8dd64197e'},
];

for(const entry of archivedReleases) {
  const present=await access(resolve(entry.path)).then(()=>true,()=>false);
  test(`archived store baseline ${entry.label} upgrades cleanly for Page and Worker to built package`,
    {skip:(!hasDist||!present)?'dist/production or archived ZIP unavailable':false},async()=>{
    const [priorPage,priorWorker]=await Promise.all([
      readArchiveBuiltinPageIdentity(entry.path),
      readArchiveBuiltinWorkerIdentity(entry.path),
    ]);
    assert.equal(priorPage.identity.bundleSha256,entry.expectedPage);
    assert.equal(priorWorker.identity.bundleSha256,entry.expectedWorker);
    const report=await verifyPackageBuiltinUpgrade('dist/production',{baselineArchive:entry.path});
    assert.equal(report.status,'passed');
    assert.ok(report.verifiedBaselines.some(row=>row.bundleSha256===entry.expectedPage));
    assert.ok(report.verifiedWorkerBaselines.some(row=>row.bundleSha256===entry.expectedWorker));
  });
}

async function companionGateFixture(baselineIdentity=HISTORICAL_GRAYDOVE_PAGE_IDENTITIES[1]){
  const tables=new Map(['frameworkKV','commandJournal'].map(name=>[name,new Map()]));
  const local={};
  const native=new Map();
  let userScriptsAvailable=true,queue=Promise.resolve();
  const host={
    tag:'host',namespace:'tool:upgrade-companion-test',registrationId:'host',hostDocumentId:'host-doc',
    hostInstanceId:'host-instance',browserSessionIncarnation:'session',
    hostUrl:'chrome-extension://test/sidepanel.html',active:true,revoked:false,
  };
  tables.get('commandJournal').set('host:host',structuredClone(host));
  const storage={
    transaction(stores,mode,work){
      const next=queue.then(async()=>{
        const copy=structuredClone(tables);
        const table=name=>copy.get(name);
        const tx={
          get:async(name,key)=>structuredClone(table(name).get(key)),
          all:async name=>structuredClone([...table(name).values()]),
          put:async(name,value,key)=>{if(mode!=='readwrite')throw Error('ro');table(name).set(key,structuredClone(value));},
          delete:async(name,key)=>{if(mode!=='readwrite')throw Error('ro');table(name).delete(key);},
        };
        const result=await work(tx);
        if(mode==='readwrite')for(const [name,rows] of copy)tables.set(name,rows);
        return result;
      });
      queue=next.catch(()=>{});
      return next;
    },
  };
  const sender={id:'test',documentId:'host-doc'};
  const target={tabId:1,frameId:0,documentId:'web-doc',expectedUrl:'https://example.com/page',expectedWindowId:1};
  const permissionRequests=[];
  let activeBuiltin={...fakeBuiltinSource,abi:baselineIdentity.abi,catalogSha256:baselineIdentity.catalogSha256,sha256:baselineIdentity.bundleSha256};
  const api={
    runtime:{id:'upgrade-companion-test',getManifest:()=>({version:'2.0.10',permissions:['userScripts']}),getURL:p=>'chrome-extension://upgrade-companion-test/'+p},
    storage:{
      local:{
        get:async keys=>keys===null?structuredClone(local):Object.fromEntries((typeof keys==='string'?[keys]:keys).map(k=>[k,structuredClone(local[k])])),
        set:async rows=>{Object.assign(local,structuredClone(rows));},
      },
    },
    permissions:{contains:async()=>true,request:async req=>{permissionRequests.push(req);return true;}},
    tabs:{get:async()=>({id:1,windowId:1,active:true,incognito:false,url:target.expectedUrl})},
    webNavigation:{getAllFrames:async()=>[{frameId:0,documentId:target.documentId,url:target.expectedUrl,documentLifecycle:'active'}]},
    get userScripts(){
      if(!userScriptsAvailable)return undefined;
      return {
        getScripts:async filter=>[...native.values()].filter(row=>!filter||filter.ids.includes(row.id)),
        configureWorld:async()=>{},
        register:async scripts=>scripts.forEach(row=>native.set(row.id,structuredClone(row))),
        unregister:async({ids})=>ids.forEach(id=>native.delete(id)),
        execute:async()=>[],
      };
    },
  };
  const assertHost=async()=>host;
  const createService=()=>createInstalledPagePrograms({
    api,storage,assertHost,session:'session',
    dependencies:createDependencyManager({api,storage,assertHost,loadBuiltin:async()=>activeBuiltin}),
    loadBuiltin:async()=>activeBuiltin,
    preview:{preview:async()=>({state:'preview-evaluated',world:'USER_SCRIPT',documentId:target.documentId,
      builtinAbi:activeBuiltin.abi,builtinCatalogSha256:activeBuiltin.catalogSha256,builtinBundleSha256:activeBuiltin.sha256})},
  });
  const makeTool=async(id='companion-app',version='1.0.0')=>{
    const sourceUtf8='async function main(){return 1;}';
    const page={format:'opendesk.page-install.v1',programId:'app.'+id,version,title:id,revision:1,
      entryFormat:'async-main',sourceUtf8,sourceHash:await digestUtf8(sourceUtf8),
      pageRules:{matches:['https://example.com/*'],excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'}};
    return {format:SIDEBAR_TOOL_FORMAT_V2,id,version,title:id,description:'Companion',capabilities:['page.module'],
      html:'<main></main>',css:'',js:'void 0;',requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]},
      pageModule:{...page,packageHash:await digestUtf8(canonical(page))}};
  };
  return {
    tables,local,native,sender,target,api,permissionRequests,createService,makeTool,
    setUserScriptsAvailable:v=>{userScriptsAvailable=v;},
    upgradeToNewBuild:()=>{activeBuiltin=fakeBuiltinSource;},
  };
}

test('disabled and waiting-user-scripts appOwner companions survive upgrade without accidental deletion while preserving owner revocation',async()=>{
  const f=await companionGateFixture();
  const disabledTool=await f.makeTool('disabled-app');
  const waitingTool=await f.makeTool('waiting-app');
  f.local[SIDEBAR_TOOL_STORE]=[disabledTool,waitingTool];
  f.local[SIDEBAR_TOOL_ENABLE_STORE]={[disabledTool.id]:false};
  f.local[TOOL_REVOCATION_EPOCHS_STORE]={[disabledTool.id]:'epoch-1',[waitingTool.id]:'epoch-1'};
  const disabledOwner={toolId:disabledTool.id,packageHash:await sidebarToolPackageHash(disabledTool),installEpoch:'epoch-1'};
  const waitingOwner={toolId:waitingTool.id,packageHash:await sidebarToolPackageHash(waitingTool),installEpoch:'epoch-1'};

  const prior=f.createService();
  await prior.prepareAppPage({tool:disabledTool},f.sender);
  await prior.importAppPage(disabledOwner,f.sender);
  f.setUserScriptsAvailable(false);
  await prior.prepareAppPage({tool:waitingTool},f.sender);
  await prior.importAppPage(waitingOwner,f.sender); // stays waiting-user-scripts while switch is off

  const disabledKey='page-installed:'+canonical(['tool:upgrade-companion-test',disabledTool.pageModule.programId]);
  const waitingKey='page-installed:'+canonical(['tool:upgrade-companion-test',waitingTool.pageModule.programId]);
  const storedDisabled=f.tables.get('frameworkKV').get(disabledKey);
  storedDisabled.nativeState='blocked';
  storedDisabled.error={code:'E_USER_SCRIPTS_UNAVAILABLE',message:'switch was off'};
  f.tables.get('frameworkKV').set(disabledKey,storedDisabled);
  const originalToken=storedDisabled.token,originalGen=storedDisabled.authorization.generation;

  // Upgrade while userScripts switch is still OFF: neither disabled-blocked nor waiting-user-scripts may be deleted or rotated.
  f.upgradeToNewBuild();
  const upgradedOff=f.createService();
  const syncOff=await upgradedOff.synchronizeAppPages({},f.sender);
  assert.deepEqual(syncOff.retired,[]);
  assert.deepEqual(syncOff.revocationPending,[disabledTool.pageModule.programId]);
  const preserved=f.tables.get('frameworkKV').get(disabledKey);
  assert.equal(preserved.token,originalToken);
  assert.equal(preserved.authorization.generation,originalGen);
  assert.equal(f.tables.get('frameworkKV').get(waitingKey).nativeState,'waiting-user-scripts');

  // Switch returns ON: verifyAppPage works even before reconcile, and synchronize + reconcile heals both.
  f.setUserScriptsAvailable(true);
  const upgradedOn=f.createService();
  const syncOn=await upgradedOn.synchronizeAppPages({},f.sender);
  assert.deepEqual(syncOn.retired,[]);
  assert.equal((await upgradedOn.verifyAppPage(disabledOwner,f.sender)).nativeState,'blocked');
  await upgradedOn.reconcile();
  assert.equal(f.tables.get('frameworkKV').get(disabledKey).nativeState,'disabled');
  assert.equal(f.tables.get('frameworkKV').get(disabledKey).error,null);
  assert.equal(f.tables.get('frameworkKV').get(waitingKey).nativeState,'registered');
  assert.equal(f.tables.get('frameworkKV').get(waitingKey).error,null);

  // Safety boundary remains strict: parent epoch rotation still retires disabled companion.
  f.local[TOOL_REVOCATION_EPOCHS_STORE][disabledTool.id]='epoch-2';
  const syncRevoked=await upgradedOn.synchronizeAppPages({},f.sender);
  assert.deepEqual(syncRevoked.retired,[disabledTool.pageModule.programId]);
  assert.equal(f.tables.get('frameworkKV').get(disabledKey),undefined);
});

test('extension update with newer bundled official catalog leaves installed older appOwner companion valid without E_APP_PAGE_OWNER',async()=>{
  const f=await companionGateFixture();
  const installedV1=await f.makeTool('official-companion','1.0.0');
  f.local[SIDEBAR_TOOL_STORE]=[installedV1];
  f.local[TOOL_REVOCATION_EPOCHS_STORE]={[installedV1.id]:'epoch-1'};
  const owner={toolId:installedV1.id,packageHash:await sidebarToolPackageHash(installedV1),installEpoch:'epoch-1'};
  const prior=f.createService();
  await prior.prepareAppPage({tool:installedV1},f.sender);
  await prior.importAppPage(owner,f.sender);
  await prior.reconcile();

  const installKey='page-installed:'+canonical(['tool:upgrade-companion-test',installedV1.pageModule.programId]);
  const row=f.tables.get('frameworkKV').get(installKey);
  row.nativeState='blocked';
  row.error={code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'2.0.9_0 error'};
  f.tables.get('frameworkKV').set(installKey,row);
  f.native.clear();

  // Simulate Chrome onInstalled({reason:'update'}) leaving existing SIDEBAR_TOOL_STORE untouched.
  const preinstall=await registerDefaultPreinstall({
    api:f.api,lockManager:{request:(_name,work)=>work()},reason:'update',
  });
  assert.equal(preinstall.state,'skipped-existing');
  assert.equal(f.local[DEFAULT_PREINSTALL_STORE].state,'skipped-existing');

  f.upgradeToNewBuild();
  const upgraded=f.createService();
  assert.deepEqual((await upgraded.synchronizeAppPages({},f.sender)).retired,[]);
  await upgraded.reconcile();
  const healed=f.tables.get('frameworkKV').get(installKey);
  assert.equal(healed.nativeState,'registered');
  assert.equal(healed.error,null);
  assert.equal(f.permissionRequests.length,0);
});

test('appController admission and legacy single-lib security boundaries still reject incompatible ABI and unapproved lib expansion',async t=>{
  assert.throws(
    ()=>assertControllerBuiltinIdentity(
      {abi:'opendesk-builtins.v9',catalogSha256:'a'.repeat(64),bundleSha256:'b'.repeat(64)},
      builtinIdentity(fakeBuiltinSource)
    ),
    error=>error?.code==='E_BUILTIN_VERSION_UNAVAILABLE'
  );
  if(!hasDist)return;
  const f=await companionGateFixture(builtinIdentity(fakeBuiltinSource));
  const origin='chrome-extension://upgrade-companion-test/';
  const pkgFetch=async url=>{
    const rel=String(url).slice(origin.length);
    const bytes=await readFile(resolve('dist/production',rel),'utf8');
    return {ok:true,status:200,url,text:async()=>bytes};
  };
  const realBuiltin=await loadBuiltinPageSource({runtime:f.api.runtime,fetchImpl:pkgFetch});
  t.mock.method(globalThis,'fetch',(url,init)=>String(url).startsWith(origin)?pkgFetch(url):fetch(url,init));
  const storage={
    transaction:async(_stores,mode,work)=>{
      const copy=structuredClone(f.tables);
      const res=await work({
        get:async(s,k)=>structuredClone(copy.get(s).get(k)),
        all:async s=>structuredClone([...copy.get(s).values()]),
        put:async(s,v,k)=>{if(mode!=='readwrite')throw Error('ro');copy.get(s).set(k,structuredClone(v));},
        delete:async(s,k)=>{if(mode!=='readwrite')throw Error('ro');copy.get(s).delete(k);},
      });
      if(mode==='readwrite')for(const [k,v] of copy)f.tables.set(k,v);
      return res;
    },
  };
  const dependencies=createDependencyManager({api:f.api,storage,assertHost:async()=>f.tables.get('commandJournal').get('host:host'),loadBuiltin:async()=>realBuiltin});
  const candSource='// ==UserScript==\n// @opendesk-lib axios\n// @opendesk-lib cheerio\n// @match https://example.com/*\n// ==/UserScript==\nasync function main(){return 1;}';
  await dependencies.importPageCandidate({
    programId:'exp',revision:1,entryFormat:'async-main',lockId:null,importSourceUrl:null,sourceUtf8:candSource,
  },f.sender);
  const service=createInstalledPagePrograms({
    api:f.api,storage,assertHost:async()=>f.tables.get('commandJournal').get('host:host'),session:'session',
    dependencies,loadBuiltin:async()=>realBuiltin,
    preview:{preview:async()=>({
      state:'preview-evaluated',world:'USER_SCRIPT',sourceHash:await digestUtf8(candSource),documentId:'doc',
      builtinAbi:BUILTIN_ABI,builtinCatalogSha256:builtinIdentity(realBuiltin).catalogSha256,
      builtinBundleSha256:builtinIdentity(realBuiltin).bundleSha256,
      packagedOptionalId:'axios',packagedOptionalSha256:'a'.repeat(64),
    })},
  });
  await assert.rejects(
    service.verifyPageCandidate({programId:'exp',revision:1,target:f.target},f.sender),
    error=>error?.code==='E_PAGE_ENVIRONMENT'
  );
});
