import {createHash,webcrypto} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {basename,isAbsolute,relative,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Script} from 'node:vm';
import {BUILTIN_ABI,BUILTIN_RUNTIME_CATALOG,PAGE_OPTIONAL_LIBRARY_IDS} from '../src/libs/runtime-contract.js';
import {loadBuiltinPageSource,loadBuiltinWorkerSource} from '../src/libs/loader.js';
import {assertControllerBuiltinIdentity,assertPageBuiltinIdentity,builtinIdentity} from '../src/libs/identity.js';
import {createDependencyManager} from '../src/scripting/user-scripts/dependency-manager.js';
import {createInstalledPagePrograms} from '../src/scripting/user-scripts/installed-programs.js';
import {pageSelectedPackagedLibraries} from '../src/scripting/user-scripts/execution-source.js';
import {assertInstalledTask} from '../src/platform/tasks/service.js';
import {TASK_MANIFEST_FORMAT,createTaskPackage,installedKey,taskKey,taskScriptId,validateTaskParams} from '../src/platform/tasks/contract.js';
import {normalizeAppController,verifyAppController} from '../src/platform/tasks/app-controller-contract.js';
import {assertAppControllerBinding,readAppControllerInstallation} from '../src/platform/tasks/app-controller-installation.js';
import {SIDEBAR_TOOL_FORMAT_V2,SIDEBAR_TOOL_STORE,sidebarToolPackageHash,validateSidebarToolPackage} from '../src/ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE} from '../src/ui/sidebar-tools/lifecycle.js';
import {canonical} from '../src/platform/protocol.js';

globalThis.crypto ??= webcrypto;

const ORIGIN='chrome-extension://opendesk-upgrade-gate/';

// Locks the default runtime semantics bound to opendesk-builtins.v10.
// Adding opt-in libraries or rebuilding page-core/worker-runtime does NOT break
// this contract; breaking bootstrap or default libraries MUST bump BUILTIN_ABI.
export const DEFAULT_RUNTIME_ABI_CONTRACT=Object.freeze({
  abi:'opendesk-builtins.v10',
  bootstrapSha256:'d8b6ff3a7a6a58a3ede0f630cd906f0af134307eeaa8a7db1f096ed24687868d',
  defaults:Object.freeze([
    Object.freeze({id:'lodash',version:'4.18.1',worlds:Object.freeze(['CONTROLLER','USER_SCRIPT'])}),
    Object.freeze({id:'dayjs',version:'1.11.23',worlds:Object.freeze(['CONTROLLER','USER_SCRIPT'])}),
    Object.freeze({id:'myUtils',version:'1.0.0',sha256:'948e074af991e89df08091e28f8c7f42981dc213ae089da013772e755e54c461',
      worlds:Object.freeze(['CONTROLLER','USER_SCRIPT'])}),
  ]),
});

// Pinned historical store/dev Page runtime identities used strictly by release
// and source compatibility gates to guarantee existing users never regress into
// E_BUILTIN_VERSION_UNAVAILABLE on upgrade. Never used as a runtime allowlist.
export const HISTORICAL_GRAYDOVE_PAGE_IDENTITIES=Object.freeze([
  Object.freeze({
    release:'2.0.1-2.0.8-local',
    abi:'opendesk-builtins.v10',
    catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',
    bundleSha256:'cd21c8594c918b695f4211fc3c1610c9327f89291b13a5938159f5e798c867ad',
  }),
  Object.freeze({
    release:'2.0.8-final-and-2.0.9_0',
    abi:'opendesk-builtins.v10',
    catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',
    bundleSha256:'b646b9a27ffa427f0083d6a0ed2a81cae7e76ac03e5c3799142c069ae7778246',
  }),
  Object.freeze({
    release:'2.0.9-dec07-rebuild',
    abi:'opendesk-builtins.v10',
    catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',
    bundleSha256:'c77805a9926bcaf70c9bbebead6e4913c4b95bca00db4698f415c80a39a46063',
  }),
  Object.freeze({
    release:'pre-manifest-rename-dev',
    abi:'opendesk-builtins.v10',
    catalogSha256:'085e98aaa50e60a734671ec3e99b16cd909bc5336dd6f7585a8be9ae0e394c0f',
    bundleSha256:'332a21665293c2988e201d304c4018184e15c2502516b18490dff72d002cfceb',
  }),
  Object.freeze({
    release:'post-manifest-rename-dev',
    abi:'opendesk-builtins.v10',
    catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',
    bundleSha256:'302fde4fb0c3a7cf07352e00452bb15ebf5caa8d30274ebe0a30bf33d01e2860',
  }),
]);

// Pinned historical store/dev Controller/Task runtime identities.
export const HISTORICAL_GRAYDOVE_WORKER_IDENTITIES=Object.freeze([
  Object.freeze({
    release:'2.0.1-2.0.8-local-worker',
    abi:'opendesk-builtins.v10',
    catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',
    bundleSha256:'0d9546d5137529ea6b53fb59bbb264379126754c3316390fb3e5a11708c530ae',
  }),
  Object.freeze({
    release:'2.0.8-final-and-2.0.9_0-worker',
    abi:'opendesk-builtins.v10',
    catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',
    bundleSha256:'f75e6d9796575b46d2e88a78d20c29bfe462f35fb962db6d5bb35ee8dd64197e',
  }),
  Object.freeze({
    release:'pre-manifest-rename-dev-worker',
    abi:'opendesk-builtins.v10',
    catalogSha256:'085e98aaa50e60a734671ec3e99b16cd909bc5336dd6f7585a8be9ae0e394c0f',
    bundleSha256:'9f2e92acc83fbd31e2b3c559594c3b43e5b61daaf3363ca47b65852837cc3568',
  }),
]);

function digestUtf8(text) {
  return createHash('sha256').update(text,'utf8').digest('hex');
}

function runtimeFor() {
  return {id:'opendesk-upgrade-gate',getURL:path=>ORIGIN+path};
}

function packageFetchImpl(directory) {
  const root=resolve(directory);
  return async url=>{
    if(typeof url!=='string'||!url.startsWith(ORIGIN))return {ok:false,status:404,url};
    const relPath=url.slice(ORIGIN.length);
    const fullPath=resolve(root,relPath);
    const rel=relative(root,fullPath);
    if(!rel||rel.startsWith('..')||isAbsolute(rel))return {ok:false,status:403,url};
    try {
      const text=await readFile(fullPath,'utf8');
      return {ok:true,status:200,url,text:async()=>text};
    } catch {
      return {ok:false,status:404,url};
    }
  };
}

function archiveFetchImpl(archivePath) {
  const raw=execFileSync('python3',['-c',
    "import json,sys,zipfile\n"+
    "with zipfile.ZipFile(sys.argv[1]) as z:\n"+
    "  out={n:z.read(n).decode('utf-8') for n in z.namelist() if n.endswith(('.json','.js','.mjs')) and (n.startswith('libs/') or n=='scripting/sandbox/worker-runtime.js')}\n"+
    "print(json.dumps(out))",
    resolve(archivePath)],{encoding:'utf8',maxBuffer:32*1024*1024});
  const files=JSON.parse(raw);
  return async url=>{
    if(typeof url!=='string'||!url.startsWith(ORIGIN))return {ok:false,status:404,url};
    const relPath=url.slice(ORIGIN.length);
    if(!Object.hasOwn(files,relPath))return {ok:false,status:404,url};
    const text=files[relPath];
    return {ok:true,status:200,url,text:async()=>text};
  };
}

export function assertDefaultRuntimeAbiContract(catalog=BUILTIN_RUNTIME_CATALOG) {
  if(catalog?.abi!==DEFAULT_RUNTIME_ABI_CONTRACT.abi) {
    throw new Error(
      `Default runtime ABI changed (${DEFAULT_RUNTIME_ABI_CONTRACT.abi} -> ${catalog?.abi}): `+
      `review migration impact and update upgrade gates intentionally`
    );
  }
  if(catalog.bootstrapSha256!==DEFAULT_RUNTIME_ABI_CONTRACT.bootstrapSha256) {
    throw new Error(
      `Default bootstrapSha256 changed without bumping BUILTIN_ABI (${catalog.abi}): `+
      `expected=${DEFAULT_RUNTIME_ABI_CONTRACT.bootstrapSha256} actual=${catalog.bootstrapSha256}`
    );
  }
  const actualDefaults=Object.values(catalog.libraries??{})
    .filter(row=>row.default)
    .map(row=>({id:row.id,version:row.version,...(row.sha256?{sha256:row.sha256}:{}),worlds:[...row.worlds].sort()}));
  const expectedDefaults=DEFAULT_RUNTIME_ABI_CONTRACT.defaults
    .map(row=>({...row,worlds:[...row.worlds].sort()}));
  if(canonical(actualDefaults)!==canonical(expectedDefaults)) {
    throw new Error(
      `Default built-in libraries changed without bumping BUILTIN_ABI (${catalog.abi}): `+
      `expected=${canonical(expectedDefaults)} actual=${canonical(actualDefaults)}`
    );
  }
}

export async function readPackageBuiltinPageSource(directory) {
  const builtinSource=await loadBuiltinPageSource({runtime:runtimeFor(),fetchImpl:packageFetchImpl(directory)});
  return {builtinSource,identity:builtinIdentity(builtinSource)};
}

export async function readPackageBuiltinWorkerSource(directory) {
  const builtinSource=await loadBuiltinWorkerSource({runtime:runtimeFor(),fetchImpl:packageFetchImpl(directory)});
  return {builtinSource,identity:builtinIdentity(builtinSource)};
}

export async function readArchiveBuiltinPageIdentity(archivePath) {
  try {
    const builtinSource=await loadBuiltinPageSource({runtime:runtimeFor(),fetchImpl:archiveFetchImpl(archivePath)});
    return {builtinSource,identity:builtinIdentity(builtinSource)};
  } catch(error) {
    throw Object.assign(
      new Error(`Baseline archive ${basename(resolve(archivePath))} is incompatible with ${BUILTIN_ABI}: [${error?.code||'UNKNOWN'}] ${error?.message||error}`),
      {code:error?.code}
    );
  }
}

export async function readArchiveBuiltinWorkerIdentity(archivePath) {
  try {
    const builtinSource=await loadBuiltinWorkerSource({runtime:runtimeFor(),fetchImpl:archiveFetchImpl(archivePath)});
    return {builtinSource,identity:builtinIdentity(builtinSource)};
  } catch(error) {
    throw Object.assign(
      new Error(`Baseline archive ${basename(resolve(archivePath))} worker runtime is incompatible with ${BUILTIN_ABI}: [${error?.code||'UNKNOWN'}] ${error?.message||error}`),
      {code:error?.code}
    );
  }
}

export function assertUpgradeCompatible(baselines,candidateIdentity,candidateLabel,assertFn=assertPageBuiltinIdentity) {
  for(const prior of baselines) {
    try {
      assertFn(
        {abi:prior.abi,catalogSha256:prior.catalogSha256,bundleSha256:prior.bundleSha256},
        candidateIdentity
      );
    } catch(error) {
      throw new Error(
        `Builtin upgrade gate failed (${prior.release} -> ${candidateLabel}): `+
        `[${error?.code||'UNKNOWN'}] ${error?.message||error} `+
        `(baseline abi=${prior.abi} catalog=${prior.catalogSha256} bundle=${prior.bundleSha256}; `+
        `candidate abi=${candidateIdentity.abi} catalog=${candidateIdentity.catalogSha256} bundle=${candidateIdentity.bundleSha256})`
      );
    }
  }
}

export async function verifyBuiltinSourceUpgradeContract({
  baselines=HISTORICAL_GRAYDOVE_PAGE_IDENTITIES,
  workerBaselines=HISTORICAL_GRAYDOVE_WORKER_IDENTITIES,
  catalog=BUILTIN_RUNTIME_CATALOG,
  identity,
}={}) {
  assertDefaultRuntimeAbiContract(catalog);
  const candidateIdentity=identity??{
    abi:BUILTIN_ABI,
    catalogSha256:digestUtf8(JSON.stringify(catalog)),
    bundleSha256:digestUtf8('source-contract-check'),
  };
  assertUpgradeCompatible(baselines,candidateIdentity,'source:page',assertPageBuiltinIdentity);
  assertUpgradeCompatible(workerBaselines,candidateIdentity,'source:controller',assertControllerBuiltinIdentity);
  return {
    status:'passed',
    candidate:candidateIdentity,
    checkedBaselines:baselines.map(b=>b.release),
    checkedWorkerBaselines:workerBaselines.map(b=>b.release),
  };
}

function createPageUpgradeHarness(baseline,candidateSource,initialLocal={}) {
  const tables=new Map(['frameworkKV','commandJournal'].map(name=>[name,new Map()]));
  const local=structuredClone(initialLocal);
  const host={
    tag:'host',namespace:'tool:opendesk-upgrade-gate',registrationId:'host',hostDocumentId:'host-document',
    hostInstanceId:'host-instance',browserSessionIncarnation:'session',
    hostUrl:ORIGIN+'sidepanel.html',active:true,revoked:false,
  };
  tables.get('commandJournal').set('host:host',structuredClone(host));
  let queue=Promise.resolve();
  const storage={
    transaction(stores,mode,work) {
      const next=queue.then(async()=>{
        const copy=structuredClone(tables);
        const table=name=>{
          if(!stores.includes(name))throw new Error('Unexpected store: '+name);
          return copy.get(name);
        };
        const tx={
          get:async(name,key)=>structuredClone(table(name).get(key)),
          all:async name=>structuredClone([...table(name).values()]),
          put:async(name,value,key)=>{
            if(mode!=='readwrite')throw new Error('Read-only tx write');
            table(name).set(key,structuredClone(value));
          },
          delete:async(name,key)=>{
            if(mode!=='readwrite')throw new Error('Read-only tx delete');
            table(name).delete(key);
          },
        };
        const result=await work(tx);
        if(mode==='readwrite')for(const [name,rows] of copy)tables.set(name,rows);
        return result;
      });
      queue=next.catch(()=>{});
      return next;
    },
  };
  const sender={id:'test',documentId:'host-document'};
  const target={tabId:1,frameId:0,documentId:'current-document',expectedUrl:'https://example.com/page',expectedWindowId:2};
  const native=new Map();
  let activeBuiltin={
    ...candidateSource,
    abi:baseline.abi,
    catalogSha256:baseline.catalogSha256,
    sha256:baseline.bundleSha256,
  };
  const api={
    runtime:runtimeFor(),
    storage:{
      local:{
        get:async keys=>keys===null
          ?structuredClone(local)
          :Object.fromEntries((typeof keys==='string'?[keys]:keys).map(key=>[key,structuredClone(local[key])])),
        set:async rows=>{Object.assign(local,structuredClone(rows));},
      },
    },
    permissions:{contains:async()=>true},
    tabs:{get:async()=>({id:1,windowId:2,active:true,incognito:false,url:target.expectedUrl})},
    webNavigation:{getAllFrames:async()=>[{frameId:0,documentId:target.documentId,url:target.expectedUrl,documentLifecycle:'active'}]},
    userScripts:{
      getScripts:async filter=>[...native.values()].filter(row=>!filter||filter.ids.includes(row.id)),
      configureWorld:async()=>{},
      register:async scripts=>scripts.forEach(row=>native.set(row.id,structuredClone(row))),
      unregister:async({ids})=>ids.forEach(id=>native.delete(id)),
      execute:async()=>[],
    },
  };
  const assertHost=async received=>{
    if(received!==sender)throw new Error('Unexpected host sender');
    return host;
  };
  const createServices=()=>{
    const dependencies=createDependencyManager({api,storage,assertHost,loadBuiltin:async()=>activeBuiltin});
    const service=createInstalledPagePrograms({
      api,storage,assertHost,dependencies,session:'session',
      loadBuiltin:async()=>activeBuiltin,
      preview:{
        preview:async input=>{
          const selected=pageSelectedPackagedLibraries(input.sourceUtf8);
          const libIds=selected.map(id=>PAGE_OPTIONAL_LIBRARY_IDS[id]).filter(Boolean);
          const optionalMeta=libIds.length===1
            ?{
              packagedOptionalId:libIds[0],
              packagedOptionalSha256:digestUtf8(`historical-optional:${baseline.release}:${libIds[0]}`),
            }
            :libIds.length>1
              ?{
                packagedOptionals:libIds.map(id=>({
                  id,
                  sha256:digestUtf8(`historical-optional:${baseline.release}:${id}`),
                })),
              }
              :{};
          return {
            state:'preview-evaluated',world:'USER_SCRIPT',
            sourceHash:[...tables.get('frameworkKV').values()]
              .find(row=>row.tag==='page-candidate-v1'&&row.sourceUtf8===input.sourceUtf8).manifest.sourceHash,
            documentId:target.documentId,
            builtinAbi:activeBuiltin.abi,
            builtinCatalogSha256:activeBuiltin.catalogSha256,
            builtinBundleSha256:activeBuiltin.sha256,
            ...optionalMeta,
          };
        },
      },
    });
    return {dependencies,service};
  };
  return {
    tables,local,storage,sender,target,native,api,createServices,
    upgradeTo:next=>{activeBuiltin=next;},
  };
}

async function simulatePageUpgradeSelfHeal(baseline,candidateSource) {
  const h=createPageUpgradeHarness(baseline,candidateSource);
  const programId='opendesk.upgrade-gate-probe';
  const prior=h.createServices();
  const candidate=await prior.dependencies.importPageCandidate({
    programId,revision:1,entryFormat:'async-main',lockId:null,importSourceUrl:null,
    sourceUtf8:'// ==UserScript==\n// @match https://example.com/*\n// @noframes\n// @run-at document-idle\n// ==/UserScript==\nasync function main(){return true;}',
  },h.sender);
  await prior.service.verifyPageCandidate({programId,revision:1,target:h.target},h.sender);
  await prior.service.makePageAvailable({programId,revision:1,manifestHash:candidate.manifestHash},h.sender);
  await prior.service.installPageProgram({
    programId,revision:1,manifestHash:candidate.manifestHash,expectedInstalledManifestHash:null,
  },h.sender);

  const installKey='page-installed:'+canonical(['tool:opendesk-upgrade-gate',programId]);
  await h.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const row=await tx.get('frameworkKV',installKey);
    row.nativeState='blocked';
    row.error={code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'内置运行时已改变或旧版本未记录身份；请对同一固定程序包重新验证'};
    await tx.put('frameworkKV',row,installKey);
  });
  h.native.clear();

  h.upgradeTo(candidateSource);
  const upgraded=h.createServices();
  await upgraded.service.reconcile();

  const row=h.tables.get('frameworkKV').get(installKey);
  if(row?.nativeState!=='registered'||row.error!==null||h.native.size!==1||row.authorization?.status!=='active') {
    throw new Error(
      `Page builtin self-heal gate failed for baseline ${baseline.release}: `+
      `nativeState=${row?.nativeState} error=${JSON.stringify(row?.error)} nativeCount=${h.native.size}`
    );
  }
  const [registered]=h.native.values();
  const code=registered?.js?.[0]?.code;
  if(typeof code!=='string'||!code.length) {
    throw new Error(`Page builtin self-heal produced empty registration script for ${baseline.release}`);
  }
  new Script(code);
}

async function simulateAppCompanionUpgradeSelfHeal(baseline,candidateSource) {
  const buildCompanionTool=async(id,programId,sourceUtf8)=>{
    const page={
      format:'opendesk.page-install.v1',programId,version:'1.0.0',title:id,revision:1,
      entryFormat:'async-main',sourceUtf8,sourceHash:digestUtf8(sourceUtf8),
      pageRules:{matches:['https://example.com/*'],excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'},
    };
    return {
      format:SIDEBAR_TOOL_FORMAT_V2,id,version:'1.0.0',title:id,description:'Upgrade gate companion',
      html:'<main></main>',css:'',js:'void 0;',capabilities:['page.module'],
      requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]},
      pageModule:{...page,packageHash:digestUtf8(canonical(page))},
    };
  };
  const activeTool=await buildCompanionTool('upgrade-gate-companion','app.upgrade-gate-companion',
    'async function main(){return {companion:"active"};}');
  const disabledTool=await buildCompanionTool('upgrade-gate-disabled','app.upgrade-gate-disabled',
    'async function main(){return {companion:"disabled"};}');
  const h=createPageUpgradeHarness(baseline,candidateSource,{
    [SIDEBAR_TOOL_STORE]:[activeTool,disabledTool],
    [SIDEBAR_TOOL_ENABLE_STORE]:{[disabledTool.id]:false},
    [TOOL_REVOCATION_EPOCHS_STORE]:{[activeTool.id]:'epoch-1',[disabledTool.id]:'epoch-1'},
  });
  const activeOwner={toolId:activeTool.id,packageHash:await sidebarToolPackageHash(activeTool),installEpoch:'epoch-1'};
  const disabledOwner={toolId:disabledTool.id,packageHash:await sidebarToolPackageHash(disabledTool),installEpoch:'epoch-1'};
  const prior=h.createServices();
  await prior.service.prepareAppPage({tool:activeTool},h.sender);
  await prior.service.importAppPage(activeOwner,h.sender);
  await prior.service.reconcile();
  await prior.service.prepareAppPage({tool:disabledTool},h.sender);
  await prior.service.importAppPage(disabledOwner,h.sender);

  const activeKey='page-installed:'+canonical(['tool:opendesk-upgrade-gate',activeTool.pageModule.programId]);
  const disabledKey='page-installed:'+canonical(['tool:opendesk-upgrade-gate',disabledTool.pageModule.programId]);
  const previousActive=structuredClone(h.tables.get('frameworkKV').get(activeKey));
  await h.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
    const activeRow=await tx.get('frameworkKV',activeKey);
    activeRow.nativeState='blocked';
    activeRow.error={code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'内置运行时已改变；请对同一固定程序包重新验证'};
    await tx.put('frameworkKV',activeRow,activeKey);

    const disabledRow=await tx.get('frameworkKV',disabledKey);
    disabledRow.nativeState='blocked';
    disabledRow.error={code:'E_USER_SCRIPTS_UNAVAILABLE',message:'User Scripts unavailable during prior run'};
    await tx.put('frameworkKV',disabledRow,disabledKey);
  });
  h.native.clear();

  h.upgradeTo(candidateSource);
  const upgraded=h.createServices();
  const syncReceipt=await upgraded.service.synchronizeAppPages({},h.sender);
  await upgraded.service.reconcile();

  if(syncReceipt.retired.length||syncReceipt.revocationPending.length) {
    throw new Error(
      `App Companion upgrade sync unexpectedly retired/revoked for ${baseline.release}: ${JSON.stringify(syncReceipt)}`
    );
  }
  const activeAfter=h.tables.get('frameworkKV').get(activeKey);
  const disabledAfter=h.tables.get('frameworkKV').get(disabledKey);
  if(activeAfter?.nativeState!=='registered'||activeAfter.error!==null||
     activeAfter.authorization?.installationId!==previousActive.authorization.installationId||
     activeAfter.authorization?.generation!==previousActive.authorization.generation||
     activeAfter.authorization?.status!=='active'||h.native.size!==1) {
    throw new Error(
      `Active App Companion self-heal failed for ${baseline.release}: `+
      `state=${activeAfter?.nativeState} error=${JSON.stringify(activeAfter?.error)} nativeCount=${h.native.size}`
    );
  }
  if(disabledAfter?.enabled!==false||disabledAfter.nativeState!=='disabled'||
     disabledAfter.error!==null||disabledAfter.authorization?.status!=='disabled') {
    throw new Error(
      `Disabled App Companion self-heal failed for ${baseline.release}: `+
      `enabled=${disabledAfter?.enabled} state=${disabledAfter?.nativeState} error=${JSON.stringify(disabledAfter?.error)}`
    );
  }
  const [registered]=h.native.values();
  new Script(registered.js[0].code);
  const activeVerified=await upgraded.service.verifyAppPage(activeOwner,h.sender);
  const disabledVerified=await upgraded.service.verifyAppPage(disabledOwner,h.sender);
  if(activeVerified.nativeState!=='registered'||activeVerified.ready!==true||disabledVerified.nativeState!=='disabled') {
    throw new Error(`App Companion post-upgrade verifyAppPage failed for ${baseline.release}`);
  }
}

async function simulateOptionalLibPageUpgradeSelfHeal(baseline,candidateSource,directory) {
  const pkgFetch=packageFetchImpl(directory);
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async(url,init)=>typeof url==='string'&&url.startsWith(ORIGIN)
    ?pkgFetch(url,init):originalFetch(url,init);
  try {
    const h=createPageUpgradeHarness(baseline,candidateSource);
    const prior=h.createServices();
    const specs=[
      {
        programId:'opendesk.upgrade-gate-optional-single',
        sourceUtf8:'// ==UserScript==\n// @opendesk-lib cheerio\n// @match https://example.com/*\n// @noframes\n// @run-at document-idle\n// ==/UserScript==\nasync function main(){return typeof cheerio.load;}',
      },
      {
        programId:'opendesk.upgrade-gate-optional-multi',
        sourceUtf8:'// ==UserScript==\n// @opendesk-lib axios\n// @opendesk-lib js-cookie\n// @match https://example.com/*\n// @noframes\n// @run-at document-idle\n// ==/UserScript==\nasync function main(){return Boolean(axios&&Cookies);}',
      },
    ];
    for(const spec of specs) {
      const cand=await prior.dependencies.importPageCandidate({
        programId:spec.programId,revision:1,entryFormat:'async-main',lockId:null,importSourceUrl:null,sourceUtf8:spec.sourceUtf8,
      },h.sender);
      await prior.service.verifyPageCandidate({programId:spec.programId,revision:1,target:h.target},h.sender);
      await prior.service.makePageAvailable({programId:spec.programId,revision:1,manifestHash:cand.manifestHash},h.sender);
      await prior.service.installPageProgram({
        programId:spec.programId,revision:1,manifestHash:cand.manifestHash,expectedInstalledManifestHash:null,
      },h.sender);
      const installKey='page-installed:'+canonical(['tool:opendesk-upgrade-gate',spec.programId]);
      await h.storage.transaction(['frameworkKV'],'readwrite',async tx=>{
        const row=await tx.get('frameworkKV',installKey);
        row.nativeState='blocked';
        row.error={code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'内置运行时已改变；请对同一固定程序包重新验证'};
        await tx.put('frameworkKV',row,installKey);
      });
    }
    h.native.clear();

    h.upgradeTo(candidateSource);
    const upgraded=h.createServices();
    await upgraded.service.reconcile();

    if(h.native.size!==specs.length) {
      throw new Error(`Optional-lib Page self-heal native count mismatch for ${baseline.release}: ${h.native.size}/${specs.length}`);
    }
    for(const spec of specs) {
      const installKey='page-installed:'+canonical(['tool:opendesk-upgrade-gate',spec.programId]);
      const row=h.tables.get('frameworkKV').get(installKey);
      if(row?.nativeState!=='registered'||row.error!==null||row.authorization?.status!=='active') {
        throw new Error(
          `Optional-lib Page self-heal failed (${spec.programId}, ${baseline.release}): `+
          `state=${row?.nativeState} error=${JSON.stringify(row?.error)}`
        );
      }
      const reg=h.native.get(row.nativeId);
      const code=reg?.js?.[0]?.code;
      if(typeof code!=='string'||!code.length) {
        throw new Error(`Optional-lib Page produced empty script (${spec.programId}, ${baseline.release})`);
      }
      new Script(code);
    }
  } finally {
    globalThis.fetch=originalFetch;
  }
}

async function simulateTaskUpgradeAdmission(baseline,candidateIdentity) {
  const namespace='tool:opendesk-upgrade-gate';
  const taskId='opendesk.upgrade-gate-task',version='1.0.0';
  const sourceUtf8='async function main(){return {ok:true};}';
  const sourceHash=digestUtf8(sourceUtf8);
  const pkg=await createTaskPackage({
    format:TASK_MANIFEST_FORMAT,taskId,version,title:'Upgrade Gate Task',
    description:'Verifies cross-version installed Task admission',author:'OpenDesk',source:'local-developer',
    siteOrigins:['https://example.com'],permissions:['page.automation'],entryFormat:'async-main',
    program:{revision:1,sourceHash},paramsSchema:{type:'object',properties:{},required:[],additionalProperties:false},
    deadlineMs:30000,
  },sourceUtf8);
  const priorIdentity={abi:baseline.abi,catalogSha256:baseline.catalogSha256,bundleSha256:baseline.bundleSha256};
  const scriptId=taskScriptId(taskId,version);
  const kv=new Map();
  kv.set(taskKey(namespace,taskId,version),{
    tag:'task-candidate-v1',namespace,taskId,version,createdAt:1,package:pkg,
    builtinIdentity:priorIdentity,stage:'available',availableAt:1,
    verification:{kind:'builtin-release',source:'packaged',sourceHash,manifestHash:pkg.manifestHash,
      builtinIdentity:priorIdentity,builtinAbi:priorIdentity.abi},
  });
  kv.set(installedKey(namespace,taskId),{
    tag:'task-installed-v1',namespace,taskId,version,scriptId,manifestHash:pkg.manifestHash,
    builtinIdentity:priorIdentity,enabled:true,installedAt:1,
    authorization:{tag:'task-install-authorization-v1',installationId:'11111111-1111-4111-8111-111111111111',
      generation:1,scope:{capabilities:['page.automation'],siteOrigins:['https://example.com'],networkOrigins:[]}},
  });
  const tx={
    get:async(store,key)=>store==='frameworkKV'?structuredClone(kv.get(key)):undefined,
    all:async store=>store==='frameworkKV'?structuredClone([...kv.values()]):[],
    put:async()=>{throw new Error('Upgrade admission check must be read-only');},
  };
  await assertInstalledTask(tx,namespace,{
    scriptId,contentHash:sourceHash,origin:'https://example.com',builtinIdentity:candidateIdentity,
  });
}

async function simulateAppControllerUpgradeAdmission(baseline,candidateIdentity) {
  const sourceUtf8='async function main(params){return {ok:Boolean(params?.q)};}';
  const priorIdentity={abi:baseline.abi,catalogSha256:baseline.catalogSha256,bundleSha256:baseline.bundleSha256};
  const controller=await verifyAppController(normalizeAppController({
    sourceUtf8,
    sourceHash:digestUtf8(sourceUtf8),
    siteOrigins:['https://example.com'],
    paramsSchema:{type:'object',properties:{q:{type:'string',title:'Query',maxLength:64}},required:['q'],additionalProperties:false},
    deadlineMs:30000,
    builtinIdentity:priorIdentity,
    permissions:['page.automation'],
  }));
  const tool=validateSidebarToolPackage({
    format:SIDEBAR_TOOL_FORMAT_V2,
    id:'upgrade-gate-controller-app',
    version:'1.0.0',
    title:'Upgrade Gate Controller App',
    description:'Verifies cross-version Sidebar Tool App Controller admission',
    capabilities:['controllers.run'],
    html:'<main></main>',css:'',js:'void 0;',
    requires:{browserSdk:'1.0.0'},
    contributes:{contextMenus:[]},
    controller,
  });
  const local={
    [SIDEBAR_TOOL_STORE]:[tool],
    [SIDEBAR_TOOL_ENABLE_STORE]:{},
    [TOOL_REVOCATION_EPOCHS_STORE]:{[tool.id]:'epoch-1'},
  };
  const api={
    storage:{
      local:{
        get:async keys=>Object.fromEntries((typeof keys==='string'?[keys]:keys).map(key=>[key,structuredClone(local[key])])),
      },
    },
  };
  const read=await readAppControllerInstallation(api,tool.id);
  const bound=await assertAppControllerBinding(api,{...read.binding,instanceId:'upgrade-gate-instance'});
  assertControllerBuiltinIdentity(bound.tool.controller.builtinIdentity,candidateIdentity);
  validateTaskParams(bound.tool.controller.paramsSchema,{q:'hello'});
}

export async function verifyPackageBuiltinUpgrade(directory,{
  baselines=HISTORICAL_GRAYDOVE_PAGE_IDENTITIES,
  workerBaselines=HISTORICAL_GRAYDOVE_WORKER_IDENTITIES,
  baselineArchive,
}={}) {
  assertDefaultRuntimeAbiContract(BUILTIN_RUNTIME_CATALOG);
  const [{builtinSource:pageSource,identity:pageIdentity},{builtinSource:workerSource,identity:workerIdentity}]=
    await Promise.all([readPackageBuiltinPageSource(directory),readPackageBuiltinWorkerSource(directory)]);
  new Script(workerSource.code);

  const allPageBaselines=[...baselines];
  const allWorkerBaselines=[...workerBaselines];
  if(baselineArchive) {
    const [priorPage,priorWorker]=await Promise.all([
      readArchiveBuiltinPageIdentity(baselineArchive),
      readArchiveBuiltinWorkerIdentity(baselineArchive),
    ]);
    allPageBaselines.unshift({release:'archive:'+basename(resolve(baselineArchive)),...priorPage.identity});
    allWorkerBaselines.unshift({release:'archive:'+basename(resolve(baselineArchive))+':worker',...priorWorker.identity});
  }

  assertUpgradeCompatible(allPageBaselines,pageIdentity,resolve(directory)+':page',assertPageBuiltinIdentity);
  assertUpgradeCompatible(allWorkerBaselines,workerIdentity,resolve(directory)+':controller',assertControllerBuiltinIdentity);

  for(const baseline of allPageBaselines) {
    await simulatePageUpgradeSelfHeal(baseline,pageSource);
    await simulateAppCompanionUpgradeSelfHeal(baseline,pageSource);
    await simulateOptionalLibPageUpgradeSelfHeal(baseline,pageSource,directory);
  }
  for(const baseline of allWorkerBaselines) {
    await simulateTaskUpgradeAdmission(baseline,workerIdentity);
    await simulateAppControllerUpgradeAdmission(baseline,workerIdentity);
  }
  return {
    status:'passed',
    candidate:pageIdentity,
    candidateWorker:workerIdentity,
    verifiedBaselines:allPageBaselines.map(b=>({release:b.release,abi:b.abi,catalogSha256:b.catalogSha256,bundleSha256:b.bundleSha256})),
    verifiedWorkerBaselines:allWorkerBaselines.map(b=>({release:b.release,abi:b.abi,catalogSha256:b.catalogSha256,bundleSha256:b.bundleSha256})),
  };
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const args=process.argv.slice(2);
  let target='dist/production',baselineArchive;
  for(let i=0;i<args.length;i++) {
    if(args[i]==='--baseline') {
      baselineArchive=args[++i];
      if(!baselineArchive)throw new Error('Usage: node scripts/verify-builtin-upgrade.mjs <dist-dir> [--baseline <archive.zip>]');
    } else if(!args[i].startsWith('-')) {
      target=args[i];
    }
  }
  await verifyBuiltinSourceUpgradeContract();
  console.log(JSON.stringify(await verifyPackageBuiltinUpgrade(target,{baselineArchive})));
}
