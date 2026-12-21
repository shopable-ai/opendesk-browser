import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {createMarketHandoff} from '../../src/marketplace/external.js';
import {readQuickInstallNavigation} from '../../src/marketplace/quick-install-navigation.js';
import {createMarketPanelNavigationReceiver,marketPanelNavigationKey} from '../../src/marketplace/panel-navigation.js';
import {MARKET_INTENT_PROTOCOL as protocol} from '../../src/marketplace/intent.js';
import {appDetail} from '../../src/market-site/templates.mjs';
import {OFFICIAL_RELEASE_SCHEMA,OFFICIAL_SOURCE_REPOSITORY,officialPackagePath} from '../../src/sidebar-tools/official-catalog.js';
import {SIDEBAR_TOOL_STORE,serializeSidebarToolPackage,sidebarToolStorageKey} from '../../src/ui/sidebar-tools/package.js';
import {installReviewedSidebarTool,recordToolUninstall,cleanupUninstalledToolLocked,MARKET_OPERATIONS_STORE,MARKET_PROVENANCE_STORE} from '../../src/ui/sidebar-tools/installation.js';
import {writeVerifiedLocalValue} from '../../src/ui/sidebar-tools/storage-state.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,TOOL_CLEANUP_STORE,TOOL_UNINSTALL_RECEIPTS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';

const origin='http://127.0.0.1:43132',extensionId='a'.repeat(32);
const catalogPath='official-tools/catalog.json';
const quick='markdown-workbench',clipper='web-markdown-clipper';
const quickSuffix='?install=1',configSuffix='#configure=yaml';
const quickAction='INSTALL_BUNDLED_APP',checkAction='CHECK_BUNDLED_INSTALL',configAction='APPLY_APP_CONFIGURATION';
const dataKey=sidebarToolStorageKey(clipper);
const makeTool=(id,capabilities)=>({format:'opendesk.sidebar-tool.v1',id,version:'1.0.0',title:id,
  description:'Bundled market test fixture',capabilities,html:'<main>Example</main>',css:'',js:'void 0;'});

function harness({tools=[makeTool(quick,['user.export']),makeTool(clipper,['storage.local'])],channel={}}={}){
  const values={},writes=[],files=new Map(),locks=new Map(),releases=new Map();
  for(const tool of tools){
    const body=serializeSidebarToolPackage(tool),packagePath=officialPackagePath(tool.id);
    const release={id:'opendesk/'+tool.id,toolId:tool.id,version:tool.version,kind:'sidebar-tool',
      installationPolicy:'optional',packageTitle:tool.title,description:tool.description,capabilities:tool.capabilities,
      packagePath,bytes:Buffer.byteLength(body),sha256:createHash('sha256').update(body).digest('hex')};
    releases.set(tool.id,release);
    files.set(packagePath,body);
  }
  files.set(catalogPath,JSON.stringify({schema:OFFICIAL_RELEASE_SCHEMA,sourceRepository:OFFICIAL_SOURCE_REPOSITORY,
    apps:[...releases.values()]}));
  const h={values,writes,removals:[],messages:[],tools,releases,liveUrl:null,readFrames:0,panelOpens:0,
    panelVisible:false,active:true};
  const session={},listeners=new Set();
  const api={runtime:{id:extensionId,getURL:path=>'chrome-extension://'+extensionId+'/'+path,
    async getContexts(filter){return h.panelVisible&&!filter.windowIds?[{contextType:'SIDE_PANEL',windowId:-1,frameId:0,incognito:false,
      documentUrl:this.getURL('sidepanel.html'),documentId:'e'.repeat(32)}]:[];},
    async sendMessage(message){
      h.messages.push(structuredClone(message));
      assert.equal(message.type,'cleanupUninstalledToolSchedules');
      if(h.cleanupReply)return h.cleanupReply(message);
      return {ok:true,data:{toolId:message.payload.toolId,schedulesRetired:true,alarmsCleared:true}};
    }},
    tabs:{async get(id){return {id,windowId:7,url:h.liveUrl,active:h.active};},
      async create(){assert.fail('Quick install must not create a browser tab');},
      async update(){assert.fail('Quick install must not switch tabs');}},
    webNavigation:{async getFrame(){h.readFrames++;return {documentId:'d'.repeat(32),url:h.liveUrl,
      parentFrameId:-1,documentLifecycle:'active'};}},
    sidePanel:{async open(){h.panelOpens++;}},
    storage:{session:{async get(key){return {[key]:structuredClone(session[key])};},
      async set(values){
        for(const [key,newValue] of Object.entries(values)){
          session[key]=structuredClone(newValue);
          for(const listener of listeners)listener({[key]:{newValue}},'session');
        }
      }},onChanged:{addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn)},local:{async get(keys){
      const snapshot=Object.fromEntries([keys].flat().map(key=>[key,structuredClone(values[key])]));
      await h.onGet?.(keys);
      return snapshot;
    },
      async set(rows){writes.push(structuredClone(rows));await h.onSet?.(rows);Object.assign(values,structuredClone(rows));},
      async remove(keys){for(const key of [keys].flat()){h.removals.push(key);delete values[key];}}}}};
  const fetcher=async url=>{
    const path=new URL(url).pathname.slice(1);
    assert.ok(files.has(path),'link actions fetch bundled catalog or packages only');
    await h.onFetch?.(path);
    return new Response(files.get(path));
  };
  const lockManager={request(name,work){
    const next=(locks.get(name)||Promise.resolve()).then(work);
    locks.set(name,next.catch(()=>{}));
    h.onLockRequest?.(name);
    return next;
  }};
  h.withToolLock=(id,work)=>lockManager.request('opendesk.sidebar-tools:tool:'+id,work);
  const host=createMarketHandoff({api,channel:{enabled:true,extensionId,origin,...channel},lockManager,fetcher});
  h.api=api;
  h.session=session;
  h.installReviewed=(candidate,sha256)=>installReviewedSidebarTool({api,lockManager,candidate,reviewApproved:true,
    baseline:null,market:{marketId:'opendesk/'+candidate.id,sha256,operationId:crypto.randomUUID()}});
  h.installLocal=async candidate=>installReviewedSidebarTool({api,lockManager,candidate,reviewApproved:true,
    baseline:(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]?.find(row=>row.id===candidate.id)??null,
    approveSourceChange:async()=>true});
  // Match the native sidebar's durable uninstall under the same tool/catalog locks.
  h.uninstall=(id=quick)=>lockManager.request('opendesk.sidebar-tools:tool:'+id,()=>
    lockManager.request('opendesk.sidebar-tools:catalog',async()=>{
      const installed=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
      const tool=installed.find(row=>row.id===id);
      assert.ok(tool,'uninstall requires a real installed tool');
      await recordToolUninstall(api,tool);
      await writeVerifiedLocalValue(api,SIDEBAR_TOOL_STORE,installed.filter(row=>row.id!==id),installed,'卸载安装记录');
      return cleanupUninstalledToolLocked(api,id);
    }));
  h.run=(id,suffix,action,{message={},sender={},version=releases.get(id)?.version??'1.0.0'}={})=>{
    const address=origin+'/apps/opendesk/'+id+'/versions/'+version+'/'+suffix;
    h.liveUrl=address;
    return host.handle({protocol,action,sha256:releases.get(id)?.sha256??'a'.repeat(64),...message},
      {url:address,origin,frameId:0,documentId:'d'.repeat(32),documentLifecycle:'active',tab:{id:2,windowId:7},...sender});
  };
  return h;
}

test('runtime-v1 development quick install admits private IPv4 HTTP via internal relay and rejects unapproved origins',async()=>{
  const lanOrigin='http://192.168.28.244:43136',h=harness({channel:{discovery:'runtime-v1',extensionId:null}});
  const address=lanOrigin+'/apps/opendesk/'+quick+'/versions/'+h.releases.get(quick).version+'/'+quickSuffix;
  const badUrl='http://example.com:43136/apps/opendesk/'+quick+'/versions/1.0.0/'+quickSuffix;
  const internalHost=createMarketHandoff({
    api:h.api,
    channel:{schema:'opendesk.market.channel.v1',protocol,mode:'development',enabled:true,
      origin:'http://127.0.0.1:43132',discovery:'runtime-v1',extensionId,acquireUrl:null,verifiedAt:null},
    lockManager:{request:(_n,w)=>w()},
    fetcher:async p=>new Response(String(p).endsWith(officialPackagePath(quick))
      ?serializeSidebarToolPackage(h.tools[0])
      :JSON.stringify({schema:OFFICIAL_RELEASE_SCHEMA,sourceRepository:OFFICIAL_SOURCE_REPOSITORY,apps:[h.releases.get(quick)]}))
  });
  h.liveUrl=badUrl;
  await assert.rejects(internalHost.handle({protocol,action:quickAction,sha256:h.releases.get(quick).sha256},
    {id:extensionId,url:badUrl,origin:'http://example.com:43136',frameId:0,documentId:'d'.repeat(32),documentLifecycle:'active',tab:{id:2,windowId:7}},
    {internalRelay:true}),{code:'E_ORIGIN'});
  h.liveUrl=address;
  await assert.rejects(internalHost.handle({protocol,action:quickAction,sha256:h.releases.get(quick).sha256},
    {id:extensionId,url:address,origin:lanOrigin,frameId:0,documentId:'d'.repeat(32),documentLifecycle:'active',tab:{id:2,windowId:7}},
    {internalRelay:false}),{code:'E_SENDER'});
  const result=await internalHost.handle({protocol,action:quickAction,sha256:h.releases.get(quick).sha256},
    {id:extensionId,url:address,origin:lanOrigin,frameId:0,documentId:'d'.repeat(32),documentLifecycle:'active',tab:{id:2,windowId:7}},
    {internalRelay:true});
  assert.equal(result.status,'INSTALLED');
});
test('a pinned market link installs a bundled app once without a side panel or second confirmation',async()=>{
  const h=harness();
  const runs=await Promise.all([h.run(quick,quickSuffix,quickAction),h.run(quick,quickSuffix,quickAction)]);
  assert.deepEqual(runs.map(row=>row.status).sort(),['ALREADY_INSTALLED','INSTALLED']);
  assert.deepEqual(runs.map(row=>row.presentation),['PANEL_REQUIRED','PANEL_REQUIRED']);
  assert.equal(h.panelOpens,0);
  assert.equal(h.values[SIDEBAR_TOOL_STORE].length,1);
  assert.equal(h.values[MARKET_PROVENANCE_STORE][quick].sha256,h.releases.get(quick).sha256);
  assert.deepEqual(Object.values(h.values[MARKET_OPERATIONS_STORE]).map(row=>row.state),['succeeded']);
  const before=h.writes.length;
  assert.equal((await h.run(quick,quickSuffix,quickAction)).status,'ALREADY_INSTALLED');
  assert.equal(h.writes.length,before);
});

test('quick install sends the verified package to an existing native side panel',async()=>{
  const h=harness();
  h.panelVisible=true;
  const accepted=[];
  const receiver=createMarketPanelNavigationReceiver({api:h.api,onNavigate:async request=>{
    accepted.push(request);
    return {status:'APP_OPENED'};
  }});
  receiver.start(7);
  try{
    const reply=await h.run(quick,quickSuffix,quickAction);
    assert.equal(reply.status,'INSTALLED');
    assert.equal(reply.presentation,'APP_OPENED');
    assert.equal(accepted.length,1);
    assert.equal(accepted[0].toolId,quick);
    assert.equal(accepted[0].sha256,h.releases.get(quick).sha256);
    assert.equal(accepted[0].sourceUrl,h.liveUrl);
    const before=h.writes.length;
    assert.equal((await h.run(quick,quickSuffix+'&open=0',quickAction)).presentation,undefined);
    h.active=false;
    assert.equal((await h.run(quick,quickSuffix,quickAction)).presentation,'NAVIGATION_BLOCKED');
    assert.equal(accepted.length,1);
    assert.equal(h.panelOpens,0);
    assert.equal(h.writes.length,before);
    assert.equal(h.session[marketPanelNavigationKey(7)].requestId,accepted[0].requestId);
  }finally{receiver.dispose();}
});

test('quick install presentation accepts only the pinned URL and explicit open modes',()=>{
  const url=origin+'/apps/opendesk/'+quick+'/versions/1.0.8/';
  const sha256='a'.repeat(64);
  for(const [query,automatic] of [['?install=1',true],['?install=1&open=1',true],['?install=1&open=0',false]])
    assert.deepEqual(readQuickInstallNavigation(url+query,sha256),{address:url+'?install=1',automatic,
      subject:{kind:'app',marketId:'opendesk/'+quick,version:'1.0.8'},sha256});
  for(const query of ['','?open=1','?install=0','?install=1&open=app','?install=1&open=0&open=1',
    '?install=1&open=1#configure=theme:dark','?install=1&url=https://example.com/'])
    assert.equal(readQuickInstallNavigation(url+query,sha256),null);
});

const quickRun=h=>h.run(quick,quickSuffix,quickAction);
const quickCheck=h=>h.run(quick,quickSuffix,checkAction);
const epoch=h=>h.values[TOOL_REVOCATION_EPOCHS_STORE]?.[quick];
const operationEntries=h=>Object.entries(h.values[MARKET_OPERATIONS_STORE]||{});
const mutations=h=>({writes:h.writes.length,removals:h.removals.length,messages:h.messages.length});

async function installedThenUninstalled(h){
  assert.equal((await quickRun(h)).status,'INSTALLED');
  const installedEpoch=epoch(h),history=structuredClone(h.values[MARKET_OPERATIONS_STORE]);
  const provenance=structuredClone(h.values[MARKET_PROVENANCE_STORE][quick]);
  h.values[sidebarToolStorageKey(quick)]={draft:'remove private app data'};
  assert.deepEqual(await h.uninstall(),{state:'cleaned',toolId:quick});
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[]);
  assert.notEqual(epoch(h),installedEpoch);
  assert.equal(h.values[TOOL_CLEANUP_STORE]?.[quick],undefined);
  assert.equal(h.values[MARKET_PROVENANCE_STORE]?.[quick],undefined);
  assert.equal(h.values[sidebarToolStorageKey(quick)],undefined);
  assert.equal(h.messages.length,1);
  assert.deepEqual(h.values[TOOL_UNINSTALL_RECEIPTS_STORE][quick],{
    installEpoch:installedEpoch,uninstallEpoch:epoch(h),version:h.tools[0].version,
    sha256:h.releases.get(quick).sha256,provenance
  });
  assert.deepEqual(h.values[MARKET_OPERATIONS_STORE],history,'uninstall preserves prior transactions');
  return {installedEpoch,uninstalledEpoch:epoch(h),history};
}

const legacyMarkdownTool=JSON.parse(await readFile(new URL(
  '../../projects/markdown-workbench/markdown-workbench.opendesk-tool.json',import.meta.url),'utf8'));

test('a legacy Markdown v1.0.8 uninstall admits one concurrent reinstall and preserves its old transaction',async()=>{
  const h=harness({tools:[legacyMarkdownTool]});
  const {installedEpoch,uninstalledEpoch,history}=await installedThenUninstalled(h);
  delete h.values[TOOL_UNINSTALL_RECEIPTS_STORE];
  assert.equal((await quickCheck(h)).status,'INSTALL_NOT_CONFIRMED');

  const runs=await Promise.all([quickRun(h),quickRun(h)]);
  assert.deepEqual(runs.map(row=>row.status).sort(),['ALREADY_INSTALLED','INSTALLED']);
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE].map(row=>[row.id,row.version]),[[quick,'1.0.8']]);
  assert.notEqual(epoch(h),installedEpoch);
  assert.notEqual(epoch(h),uninstalledEpoch);
  assert.equal(operationEntries(h).length,2);
  for(const [id,row] of Object.entries(history))assert.deepEqual(h.values[MARKET_OPERATIONS_STORE][id],row);
  assert.equal(operationEntries(h).find(([,row])=>row.installEpoch===epoch(h))?.[1].state,'succeeded');
  assert.equal(h.values[TOOL_UNINSTALL_RECEIPTS_STORE],undefined);
  const before=mutations(h);
  assert.equal((await quickRun(h)).status,'ALREADY_INSTALLED');
  assert.equal((await quickCheck(h)).status,'INSTALLED');
  assert.deepEqual(mutations(h),before);
});

test('legacy Markdown v1.0.8 compatibility requires an absent receipt and a clean matching historical journal',async t=>{
  for(const [label,change,code='E_REVIEW_REQUIRED'] of [
    ['mismatched receipt',(h,receipt)=>{h.values[TOOL_UNINSTALL_RECEIPTS_STORE]={[quick]:{...receipt,uninstallEpoch:crypto.randomUUID()}};}],
    ['missing epoch',h=>{delete h.values[TOOL_REVOCATION_EPOCHS_STORE][quick];}],
    ['registry disappeared at the install epoch',(h,receipt)=>{h.values[TOOL_REVOCATION_EPOCHS_STORE][quick]=receipt.installEpoch;}],
    ['missing journal',h=>{delete h.values[MARKET_OPERATIONS_STORE];}],
    ['no successful journal',h=>{operationEntries(h)[0][1].state='failed';}],
    ['another package in the journal',h=>{
      h.values[MARKET_OPERATIONS_STORE][crypto.randomUUID()]={...operationEntries(h)[0][1],state:'failed',sha256:'0'.repeat(64)};
    }],
    ['another source in the journal',h=>{operationEntries(h)[0][1].origin=origin;}],
    ['source remains',(h,receipt)=>{h.values[MARKET_PROVENANCE_STORE]={[quick]:receipt.provenance};}],
    ['pending cleanup',h=>{h.values[TOOL_CLEANUP_STORE]={[quick]:{version:'1.0.8'}};},'E_TOOL_UNINSTALL_CLEANUP'],
    ['disabled',h=>{h.values[SIDEBAR_TOOL_ENABLE_STORE]={[quick]:false};},'E_TOOL_DISABLED'],
    ['unknown journal',h=>{operationEntries(h)[0][1].state='outcome-unknown';},'E_OUTCOME_UNKNOWN']
  ]){
    await t.test(label,async()=>{
      const h=harness({tools:[legacyMarkdownTool]});
      await installedThenUninstalled(h);
      const receipt=h.values[TOOL_UNINSTALL_RECEIPTS_STORE][quick];
      delete h.values[TOOL_UNINSTALL_RECEIPTS_STORE];
      change(h,receipt);
      const before=mutations(h),stored=structuredClone(h.values);
      await assert.rejects(quickRun(h),{code});
      assert.deepEqual(mutations(h),before);
      assert.deepEqual(h.values,stored);
    });
  }
});

test('other versions, package digests and app IDs still require review without an uninstall receipt',async t=>{
  for(const [label,tool] of [
    ['version',{...legacyMarkdownTool,version:'1.0.9'}],
    ['digest',{...legacyMarkdownTool,html:'<main>Different Markdown package</main>'}],
    ['ID',{...legacyMarkdownTool,id:'another-workbench'}]
  ]){
    await t.test(label,async()=>{
      const h=harness({tools:[tool]});
      assert.equal((await h.run(tool.id,quickSuffix,quickAction)).status,'INSTALLED');
      assert.deepEqual(await h.uninstall(tool.id),{state:'cleaned',toolId:tool.id});
      delete h.values[TOOL_UNINSTALL_RECEIPTS_STORE];
      const before=mutations(h),stored=structuredClone(h.values);
      await assert.rejects(h.run(tool.id,quickSuffix,quickAction),{code:'E_REVIEW_REQUIRED'});
      assert.deepEqual(mutations(h),before);
      assert.deepEqual(h.values,stored);
    });
  }
});

test('CHECK after completed native lifecycle uninstall reports not installed without modifying history',async()=>{
  const h=harness();
  await installedThenUninstalled(h);
  const before=mutations(h),stored=structuredClone(h.values);
  assert.equal((await quickCheck(h)).status,'INSTALL_NOT_CONFIRMED');
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
});

test('two new pinned navigations reinstall once after real uninstall, retain both epochs and remain refresh-idempotent',async()=>{
  const h=harness();
  const {installedEpoch,uninstalledEpoch,history}=await installedThenUninstalled(h);
  const beforeNavigation=structuredClone(h.values);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(h.values,beforeNavigation,'uninstall stays effective until another navigation');
  const runs=await Promise.all([quickRun(h),quickRun(h)]);
  assert.deepEqual(runs.map(row=>row.status).sort(),['ALREADY_INSTALLED','INSTALLED']);
  assert.equal(h.values[SIDEBAR_TOOL_STORE].length,1);
  assert.equal(h.values[SIDEBAR_TOOL_STORE][0].id,quick);
  assert.notEqual(epoch(h),installedEpoch);
  assert.notEqual(epoch(h),uninstalledEpoch);
  const entries=operationEntries(h);
  assert.equal(entries.length,2);
  assert.deepEqual(entries.map(([,row])=>row.state),['succeeded','succeeded']);
  for(const [id,row] of Object.entries(history))assert.deepEqual(h.values[MARKET_OPERATIONS_STORE][id],row);
  const current=entries.find(([,row])=>row.installEpoch===epoch(h));
  assert.ok(current,'new transaction is bound to the new installation instance');
  assert.equal(current[1].sha256,h.releases.get(quick).sha256);
  const before=mutations(h),stored=structuredClone(h.values);
  assert.equal((await quickCheck(h)).status,'INSTALLED');
  assert.deepEqual((await Promise.all([quickRun(h),quickRun(h),quickRun(h)])).map(row=>row.status),
    ['ALREADY_INSTALLED','ALREADY_INSTALLED','ALREADY_INSTALLED']);
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
  assert.equal(h.panelOpens,0);
});

test('second and third completed lifecycle uninstalls each admit a fresh navigation with a new epoch and transaction',async()=>{
  const h=harness(),seenEpochs=new Set();
  assert.equal((await quickRun(h)).status,'INSTALLED');
  seenEpochs.add(epoch(h));
  for(let removal=1;removal<=3;removal++){
    const history=structuredClone(h.values[MARKET_OPERATIONS_STORE]);
    assert.deepEqual(await h.uninstall(),{state:'cleaned',toolId:quick});
    assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[]);
    assert.equal(h.values[TOOL_CLEANUP_STORE]?.[quick],undefined);
    assert.equal(h.values[MARKET_PROVENANCE_STORE]?.[quick],undefined);
    assert.ok(!seenEpochs.has(epoch(h)),'each uninstall revokes to a fresh epoch');
    seenEpochs.add(epoch(h));
    const beforeNavigation=mutations(h);
    assert.equal((await quickCheck(h)).status,'INSTALL_NOT_CONFIRMED');
    assert.deepEqual(mutations(h),beforeNavigation);
    assert.equal((await quickRun(h)).status,'INSTALLED');
    assert.ok(!seenEpochs.has(epoch(h)),'each navigation installs a fresh instance');
    seenEpochs.add(epoch(h));
    assert.equal(h.values[SIDEBAR_TOOL_STORE].length,1);
    const entries=operationEntries(h);
    assert.equal(entries.length,removal+1);
    assert.ok(entries.every(([,row])=>row.state==='succeeded'));
    assert.equal(entries.filter(([,row])=>row.installEpoch===epoch(h)).length,1);
    for(const [id,row] of Object.entries(history))assert.deepEqual(h.values[MARKET_OPERATIONS_STORE][id],row);
    const beforeRefresh=mutations(h);
    assert.equal((await quickRun(h)).status,'ALREADY_INSTALLED');
    assert.equal((await quickCheck(h)).status,'INSTALLED');
    assert.deepEqual(mutations(h),beforeRefresh);
  }
  assert.equal(seenEpochs.size,7);
  assert.equal(h.messages.length,3);
});

test('an old navigation cannot install after download when a queued installer sees another revocation epoch',async()=>{
  const h=harness();
  const {uninstalledEpoch}=await installedThenUninstalled(h);
  let releaseLock,markQueued,packageDownloaded=false;
  const blocked=new Promise(resolve=>{releaseLock=resolve;});
  const queued=new Promise(resolve=>{markQueued=resolve;});
  // Hold the same lock as an overlapping native lifecycle operation. The
  // navigation can download and capture its baseline, but cannot commit yet.
  const blocker=h.withToolLock(quick,()=>blocked);
  h.onFetch=path=>{if(path===h.releases.get(quick).packagePath)packageDownloaded=true;};
  h.onLockRequest=name=>{
    if(name==='opendesk.sidebar-tools:tool:'+quick)markQueued();
  };
  const navigation=quickRun(h);
  const rejected=assert.rejects(navigation,{code:'E_TOOL_CHANGED'});
  try{
    await queued;
    assert.equal(packageDownloaded,true);
    assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[]);
    const replacementEpoch=crypto.randomUUID();
    assert.notEqual(replacementEpoch,uninstalledEpoch);
    // Model the other lock owner's revocation; the stale navigation must
    // preserve this newer state without creating a transaction or registry row.
    h.values[TOOL_REVOCATION_EPOCHS_STORE][quick]=replacementEpoch;
    const stored=structuredClone(h.values),before=mutations(h);
    releaseLock();
    await blocker;
    await rejected;
    assert.deepEqual(mutations(h),before);
    assert.deepEqual(h.values,stored);
  }finally{
    releaseLock();
    await blocker;
    delete h.onLockRequest;
  }
});

test('catalog or package download cannot turn a later real uninstall into automatic reinstall authority',async t=>{
  for(const phase of ['catalog','package'])await t.test(phase,async()=>{
    const h=harness();
    await quickRun(h);
    const installedEpoch=epoch(h);
    let entered,releaseDownload;
    const downloading=new Promise(resolve=>{entered=resolve;});
    const blocked=new Promise(resolve=>{releaseDownload=resolve;});
    const target=phase==='catalog'?catalogPath:h.releases.get(quick).packagePath;
    h.onFetch=async path=>{
      if(path===target){entered();await blocked;}
    };
    const rejected=assert.rejects(quickRun(h),{code:'E_TOOL_CHANGED'});
    try{
      await downloading;
      assert.deepEqual(await h.uninstall(),{state:'cleaned',toolId:quick});
      assert.notEqual(epoch(h),installedEpoch);
      const stored=structuredClone(h.values),before=mutations(h);
      releaseDownload();
      await rejected;
      assert.deepEqual(h.values,stored,'old navigation leaves the completed uninstall intact');
      assert.deepEqual(mutations(h),before,'old navigation performs no install or journal writes');
      delete h.onFetch;
      assert.equal((await quickRun(h)).status,'INSTALLED','only a new navigation may reinstall');
      assert.equal(operationEntries(h).length,2);
    }finally{
      releaseDownload();
      delete h.onFetch;
    }
  });
});

test('a queued uninstall prevents an older navigation from reporting the removed instance as already installed',async()=>{
  const h=harness();
  assert.equal((await quickRun(h)).status,'INSTALLED');
  const history=structuredClone(h.values[MARKET_OPERATIONS_STORE]);
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  const blocker=h.withToolLock(quick,()=>held);
  const uninstall=h.uninstall();
  // An unguarded registry read can capture the old row, then resume after
  // uninstall. A check queued on the tool lock must read after uninstall.
  h.onGet=async keys=>{
    if(keys!==SIDEBAR_TOOL_STORE)return;
    delete h.onGet;
    release();
    await uninstall;
  };
  h.onLockRequest=name=>{
    if(name==='opendesk.sidebar-tools:tool:'+quick){
      delete h.onGet;
      release();
    }
  };
  try{
    await assert.rejects(quickRun(h),{code:'E_TOOL_CHANGED'});
    assert.deepEqual(await uninstall,{state:'cleaned',toolId:quick});
    assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[]);
    assert.deepEqual(h.values[MARKET_OPERATIONS_STORE],history);
  }finally{
    delete h.onGet;
    delete h.onLockRequest;
    release();
    await blocker;
    await uninstall;
  }
});

test('completed uninstall receipt authorizes the removed package independently of an older market success digest',async()=>{
  const h=harness();
  await installedThenUninstalled(h);
  const [oldId,oldRow]=operationEntries(h)[0];
  oldRow.sha256='b'.repeat(64);
  const historical=structuredClone(oldRow);
  assert.equal(h.values[TOOL_UNINSTALL_RECEIPTS_STORE][quick].sha256,h.releases.get(quick).sha256);
  assert.equal((await quickRun(h)).status,'INSTALLED');
  assert.deepEqual(h.values[MARKET_OPERATIONS_STORE][oldId],historical);
  assert.equal(operationEntries(h).length,2);
});

test('receipt write failure preserves removed-instance pending state and blocks reinstall without new writes',async()=>{
  const h=harness();
  await quickRun(h);
  const installedEpoch=epoch(h),provenance=structuredClone(h.values[MARKET_PROVENANCE_STORE][quick]);
  let receiptAttempts=0;
  h.onSet=rows=>{
    if(Object.hasOwn(rows,TOOL_UNINSTALL_RECEIPTS_STORE)){
      receiptAttempts++;
      throw new Error('disk full writing uninstall receipt');
    }
  };
  await assert.rejects(h.uninstall(),{code:'E_TOOL_UNINSTALL_CLEANUP'});
  assert.equal(receiptAttempts,1);
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[]);
  assert.equal(h.values[MARKET_PROVENANCE_STORE]?.[quick],undefined);
  assert.equal(h.values[TOOL_UNINSTALL_RECEIPTS_STORE]?.[quick],undefined);
  assert.deepEqual(h.values[TOOL_CLEANUP_STORE][quick].removedInstallation,{
    installEpoch:installedEpoch,uninstallEpoch:epoch(h),version:h.tools[0].version,
    sha256:h.releases.get(quick).sha256,provenance
  });
  const before=mutations(h),stored=structuredClone(h.values);
  await assert.rejects(quickRun(h),{code:'E_TOOL_UNINSTALL_CLEANUP'});
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
});

test('an older completed receipt cannot authorize a later uninstall generation',async()=>{
  const h=harness();
  await installedThenUninstalled(h);
  const oldReceipt=structuredClone(h.values[TOOL_UNINSTALL_RECEIPTS_STORE][quick]);
  await quickRun(h);
  await h.uninstall();
  assert.notEqual(epoch(h),oldReceipt.uninstallEpoch);
  assert.equal(h.values[TOOL_UNINSTALL_RECEIPTS_STORE][quick].uninstallEpoch,epoch(h));
  h.values[TOOL_UNINSTALL_RECEIPTS_STORE][quick]=oldReceipt;
  const before=mutations(h),stored=structuredClone(h.values);
  await assert.rejects(quickRun(h),{code:'E_REVIEW_REQUIRED'});
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
});

test('CHECK with a missing registry and unknown operation at the new installation epoch stays unknown without replay',async()=>{
  const h=harness();
  const {installedEpoch,history}=await installedThenUninstalled(h);
  await quickRun(h);
  assert.notEqual(epoch(h),installedEpoch);
  const [operationId,current]=operationEntries(h).find(([,row])=>row.installEpoch===epoch(h));
  current.state='outcome-unknown';
  h.values[SIDEBAR_TOOL_STORE]=[]; // Simulate lost registry data, not a completed uninstall.
  const before=mutations(h),stored=structuredClone(h.values);
  assert.equal((await quickCheck(h)).status,'INSTALL_OUTCOME_UNKNOWN');
  await assert.rejects(quickRun(h),{code:'E_OUTCOME_UNKNOWN'});
  assert.equal(h.values[MARKET_OPERATIONS_STORE][operationId].state,'outcome-unknown');
  for(const [id,row] of Object.entries(history))assert.deepEqual(h.values[MARKET_OPERATIONS_STORE][id],row);
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
});

test('an installed but disabled app stays disabled on both install and CHECK links',async()=>{
  const h=harness();
  await quickRun(h);
  h.values[SIDEBAR_TOOL_ENABLE_STORE]={[quick]:false};
  const before=mutations(h),stored=structuredClone(h.values);
  await assert.rejects(quickRun(h),{code:'E_TOOL_DISABLED'});
  await assert.rejects(quickCheck(h),{code:'E_TOOL_DISABLED'});
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
});

test('QUICK and CHECK reject pending uninstall cleanup even while the installed registry still exists',async()=>{
  const h=harness();
  await quickRun(h);
  h.onSet=rows=>{
    if(Object.hasOwn(rows,SIDEBAR_TOOL_STORE))throw new Error('registry removal write failed');
  };
  await assert.rejects(h.uninstall(),{code:'E_HOST_STORAGE_WRITE'});
  delete h.onSet;
  assert.equal(h.values[SIDEBAR_TOOL_STORE].length,1);
  assert.ok(h.values[TOOL_CLEANUP_STORE][quick].removedInstallation);
  const before=mutations(h),stored=structuredClone(h.values);
  await assert.rejects(quickRun(h),{code:'E_TOOL_UNINSTALL_CLEANUP'});
  await assert.rejects(quickCheck(h),{code:'E_TOOL_UNINSTALL_CLEANUP'});
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
});

test('unacknowledged native uninstall cleanup blocks automatic writes and preserves its recovery journal',async()=>{
  const h=harness();
  await quickRun(h);
  h.cleanupReply=()=>({ok:true,data:{toolId:quick,schedulesRetired:true,alarmsCleared:false}});
  await assert.rejects(h.uninstall(),{code:'E_TOOL_UNINSTALL_CLEANUP'});
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[]);
  assert.ok(h.values[TOOL_CLEANUP_STORE][quick]);
  const before=mutations(h),stored=structuredClone(h.values);
  await assert.rejects(quickRun(h));
  assert.deepEqual(mutations(h),before);
  assert.deepEqual(h.values,stored);
});

test('bare revocation epochs, leftover sources, local different-package uninstalls and unknown operations cannot authorize replay',async t=>{
  for(const scenario of ['bare epoch','leftover source','local different package','unknown operation']){
    await t.test(scenario,async()=>{
      const h=harness();
      if(scenario==='bare epoch')h.values[TOOL_REVOCATION_EPOCHS_STORE]={[quick]:crypto.randomUUID()};
      else{
        await quickRun(h);
        const source=structuredClone(h.values[MARKET_PROVENANCE_STORE][quick]);
        const marketHistory=structuredClone(h.values[MARKET_OPERATIONS_STORE]);
        if(scenario==='local different package'){
          const local={...h.tools[0],html:'<main>User reviewed local replacement</main>'};
          assert.notEqual(serializeSidebarToolPackage(local),serializeSidebarToolPackage(h.tools[0]));
          await h.installLocal(local);
          assert.equal(h.values[MARKET_PROVENANCE_STORE]?.[quick],undefined);
          assert.deepEqual(h.values[MARKET_OPERATIONS_STORE],marketHistory,'local replacement creates no market transaction');
        }
        await h.uninstall();
        if(scenario==='local different package'){
          const receipt=h.values[TOOL_UNINSTALL_RECEIPTS_STORE][quick];
          assert.equal(receipt.provenance,null);
          assert.notEqual(receipt.sha256,h.releases.get(quick).sha256);
          assert.deepEqual(h.values[MARKET_OPERATIONS_STORE],marketHistory);
        }
        if(scenario==='leftover source')h.values[MARKET_PROVENANCE_STORE]={[quick]:source};
        if(scenario==='unknown operation'){
          const [,previous]=operationEntries(h)[0];
          h.values[MARKET_OPERATIONS_STORE][crypto.randomUUID()]={...previous,state:'outcome-unknown',installEpoch:epoch(h)};
        }
      }
      const before=mutations(h),stored=structuredClone(h.values);
      await assert.rejects(quickRun(h),{code:scenario==='unknown operation'?'E_OUTCOME_UNKNOWN':'E_REVIEW_REQUIRED'});
      assert.deepEqual(mutations(h),before);
      assert.deepEqual(h.values,stored);
    });
  }
});

test('CHECK selects the current epoch unknown transaction, recovers only it and preserves the old successful receipt',async()=>{
  const h=harness();
  const {history}=await installedThenUninstalled(h);
  // A separately reviewed real install gives CHECK a non-initial operation to find.
  await h.installReviewed(h.tools[0],h.releases.get(quick).sha256);
  const current=operationEntries(h).find(([,row])=>row.installEpoch===epoch(h));
  assert.ok(current);
  current[1].state='outcome-unknown';
  const registryWrites=h.writes.filter(write=>Object.hasOwn(write,SIDEBAR_TOOL_STORE)).length;
  const before=mutations(h);
  await assert.rejects(quickRun(h),{code:'E_OUTCOME_UNKNOWN'});
  assert.deepEqual(mutations(h),before);
  assert.equal((await quickCheck(h)).status,'INSTALLED');
  assert.equal(h.values[MARKET_OPERATIONS_STORE][current[0]].state,'succeeded');
  assert.equal(operationEntries(h).length,2);
  for(const [id,row] of Object.entries(history))assert.deepEqual(h.values[MARKET_OPERATIONS_STORE][id],row);
  assert.equal(h.writes.filter(write=>Object.hasOwn(write,SIDEBAR_TOOL_STORE)).length,registryWrites);
  const after=mutations(h);
  assert.equal((await quickCheck(h)).status,'INSTALLED');
  assert.deepEqual(mutations(h),after);
});

test('links reject invalid parameters, hashes, capabilities, and inactive or navigated market senders',async()=>{
  const h=harness();
  await assert.rejects(h.run(quick,'?install=1&install=1',quickAction),{code:'E_REVIEW_REQUIRED'});
  await assert.rejects(h.run(quick,quickSuffix,quickAction,{message:{sha256:'a'.repeat(64)}}),{code:'E_LINK_RELEASE'});
  await assert.rejects(h.run(quick,quickSuffix,quickAction,{sender:{frameId:1}}),{code:'E_SENDER'});
  await assert.rejects(h.run(quick,quickSuffix,quickAction,{sender:{origin:'http://127.0.0.1:11111'}}),{code:'E_ORIGIN'});
  await assert.rejects(h.run(quick,quickSuffix,quickAction,{sender:{documentLifecycle:'prerender'}}),{code:'E_SENDER'});
  h.onFetch=path=>{if(path!==catalogPath)h.liveUrl=origin+'/other/';};
  await assert.rejects(h.run(quick,quickSuffix,quickAction),{code:'E_DOCUMENT'});
  assert.equal(h.writes.length,0);
  const withPermissions=harness({tools:[makeTool(quick,['currentPage.read'])]});
  await assert.rejects(withPermissions.run(quick,quickSuffix,quickAction),{code:'E_REVIEW_REQUIRED'});
  assert.equal(withPermissions.writes.length,0);
});

test('automatic installation follows verified package permissions rather than an app-name whitelist',async()=>{
  const h=harness();
  const runs=await Promise.all([h.run(clipper,quickSuffix,quickAction),h.run(clipper,quickSuffix,quickAction)]);
  assert.deepEqual(runs.map(row=>row.status).sort(),['ALREADY_INSTALLED','INSTALLED']);
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE].map(({id,version})=>({id,version})),[{id:clipper,version:'1.0.0'}]);
  assert.equal(h.values[MARKET_PROVENANCE_STORE][clipper].sha256,h.releases.get(clipper).sha256);
  const before=mutations(h);
  assert.equal((await h.run(clipper,quickSuffix,quickAction)).status,'ALREADY_INSTALLED');
  assert.deepEqual(mutations(h),before);
  const extraPermissions=harness({tools:[makeTool(clipper,['currentPage.read'])]});
  await assert.rejects(extraPermissions.run(clipper,quickSuffix,quickAction),{code:'E_REVIEW_REQUIRED'});
  assert.equal(extraPermissions.writes.length,0);
  const otherVersion=harness();
  await assert.rejects(otherVersion.run(clipper,quickSuffix,quickAction,{version:'2.0.0'}),{code:'E_LINK_RELEASE'});
  assert.equal(otherVersion.writes.length,0);
});

test('automatic link preserves version, bare revocation and unresolved installation decisions',async()=>{
  const h=harness();
  h.values[SIDEBAR_TOOL_STORE]=[{...h.tools[0],version:'2.0.0'}];
  await assert.rejects(h.run(quick,quickSuffix,quickAction),{code:'E_REVIEW_REQUIRED'});
  h.values[SIDEBAR_TOOL_STORE]=[];
  h.values[TOOL_REVOCATION_EPOCHS_STORE]={[quick]:crypto.randomUUID()};
  await assert.rejects(h.run(quick,quickSuffix,quickAction),{code:'E_REVIEW_REQUIRED'});
  delete h.values[TOOL_REVOCATION_EPOCHS_STORE];
  h.values[MARKET_OPERATIONS_STORE]={[crypto.randomUUID()]:{toolId:quick,marketId:'opendesk/'+quick,state:'outcome-unknown'}};
  await assert.rejects(h.run(quick,quickSuffix,quickAction),{code:'E_OUTCOME_UNKNOWN'});
  assert.equal(h.writes.length,0);
});

test('checking an incomplete quick install finalizes the original proven journal without reinstalling',async()=>{
  const h=harness();
  assert.equal((await h.run(quick,quickSuffix,checkAction)).status,'INSTALL_NOT_CONFIRMED');
  await h.run(quick,quickSuffix,quickAction);
  const [operationId]=Object.keys(h.values[MARKET_OPERATIONS_STORE]);
  h.values[MARKET_OPERATIONS_STORE][operationId].state='outcome-unknown';
  await assert.rejects(h.run(quick,quickSuffix,quickAction),{code:'E_OUTCOME_UNKNOWN'});
  const previousRegistryWrites=h.writes.filter(write=>Object.hasOwn(write,SIDEBAR_TOOL_STORE)).length;
  assert.equal((await h.run(quick,quickSuffix,checkAction)).status,'INSTALLED');
  assert.deepEqual(Object.keys(h.values[MARKET_OPERATIONS_STORE]),[operationId]);
  assert.equal(h.values[MARKET_OPERATIONS_STORE][operationId].state,'succeeded');
  assert.equal(h.writes.filter(write=>Object.hasOwn(write,SIDEBAR_TOOL_STORE)).length,previousRegistryWrites);
});

test('configuration updates only the linked format of the matching enabled installation',async()=>{
  const h=harness(),send=(choice='yaml')=>h.run(clipper,configSuffix,configAction,{message:{choice}});
  await assert.rejects(send(),{code:'E_CONFIG_NOT_INSTALLED'});
  h.values[SIDEBAR_TOOL_STORE]=[h.tools[1]];
  h.values[dataKey]={markdownSource:{enabled:false,format:'footer'},savedItem:{title:'Keep'}};
  await assert.rejects(send('footer'),{code:'E_LINK_CONFIG'});
  h.values[SIDEBAR_TOOL_ENABLE_STORE]={[clipper]:false};
  await assert.rejects(send(),{code:'E_TOOL_DISABLED'});
  delete h.values[SIDEBAR_TOOL_ENABLE_STORE];
  assert.equal((await send()).status,'CONFIGURED');
  assert.deepEqual(h.values[dataKey],{markdownSource:{enabled:false,format:'yaml'},savedItem:{title:'Keep'}});
  assert.equal((await send()).status,'CONFIGURED');
  assert.equal(h.writes.length,1);
});

const independent={...makeTool('independent-test',['storage.local']),quickSettings:[{
  id:'layout',label:'界面布局',storageKey:'compactMode',options:[{id:'compact',label:'紧凑',value:true}]
}]};

test('quick settings use the installed declaration and verified reviewed identity for an independent app',async()=>{
  const h=harness(),{id}=independent,key=sidebarToolStorageKey(id);
  const sha256=createHash('sha256').update(serializeSidebarToolPackage(independent)).digest('hex');
  const send=(choice='layout:compact',overrides={})=>h.run(id,'#configure='+choice,configAction,
    {...overrides,message:{choice,sha256,...overrides.message}});
  await assert.rejects(send(),{code:'E_CONFIG_NOT_INSTALLED'});
  await h.installReviewed(independent,sha256);
  h.values[key]={compactMode:false,notes:['keep']};
  h.values[dataKey]={markdownSource:{enabled:false,format:'footer'}};
  const before=h.writes.length;
  await assert.rejects(send('layout:custom'),{code:'E_LINK_CONFIG'});
  await assert.rejects(send('notes:compact'),{code:'E_LINK_CONFIG'});
  await assert.rejects(send('layout:compact',{message:{value:false}}),{code:'E_LINK'});
  await assert.rejects(send('layout:compact',{message:{sha256:'b'.repeat(64)}}),{code:'E_CONFIG_RELEASE'});
  await assert.rejects(send('layout:compact',{version:'1.0.1'}),{code:'E_CONFIG_RELEASE'});
  const [installed]=h.values[SIDEBAR_TOOL_STORE];
  installed.quickSettings[0].options[0].value=false;
  await assert.rejects(send(),{code:'E_CONFIG_RELEASE'});
  installed.quickSettings[0].options[0].value=true;
  h.values[SIDEBAR_TOOL_ENABLE_STORE]={[id]:false};
  await assert.rejects(send(),{code:'E_TOOL_DISABLED'});
  delete h.values[SIDEBAR_TOOL_ENABLE_STORE];
  assert.equal(h.writes.length,before);
  assert.equal((await send()).status,'CONFIGURED');
  assert.deepEqual(h.values[key],{compactMode:true,notes:['keep']});
  assert.deepEqual(h.values[dataKey],{markdownSource:{enabled:false,format:'footer'}});
  assert.equal((await send()).status,'CONFIGURED');
  assert.equal(h.writes.length,before+1);
});

test('quick-settings declarations are bounded and canonically included in package identity',()=>{
  const {quickSettings:[{id,label,storageKey,options:[option]}]}=independent;
  const reordered={...independent,quickSettings:[{options:[{value:option.value,label:option.label,id:option.id}],storageKey,label,id}]};
  assert.equal(serializeSidebarToolPackage(reordered),serializeSidebarToolPackage(independent));
  for(const declaration of [
    {...independent,capabilities:[]},
    {...independent,quickSettings:[{id,label,storageKey:'constructor',options:[option]}]},
    {...independent,quickSettings:[{id,label,storageKey,options:[option,option]}]},
    {...independent,quickSettings:[{id,label,storageKey,options:[{...option,value:{enabled:true}}]}]}
  ])assert.throws(()=>serializeSidebarToolPackage(declaration),{code:'E_TOOL_QUICK_SETTINGS'});
});

test('market details keep both install positions and explain when review is required',()=>{
  const h=harness();
  const detail=(id,{current=true,quickInstallAvailable=false,requiresUserScripts=false}={})=>{
    const row={...h.releases.get(id),title:id,category:'Test',summary:'Example',features:[]};
    const release={marketId:row.id,version:row.version,sha256:row.sha256,packagePath:row.packagePath};
    const page=JSDOM.fragment(appDetail(row,{current:current?row:null,release,quickInstallAvailable,requiresUserScripts}));
    const card=page.querySelector('.install-action-panel');
    const buttons=card.querySelector('[role="group"][aria-label="应用安装选项"]');
    assert.deepEqual([...buttons.children].map(node=>node.textContent),['安装','自动安装']);
    assert.ok(buttons.firstElementChild.matches('#open-review:not(:disabled)'));
    assert.ok(card.querySelector('a[data-package-download][hidden]'));
    assert.equal(card.querySelector('[data-configuration-option]'),null);
    return {page,card,automatic:buttons.lastElementChild};
  };
  const eligible=detail(quick,{quickInstallAvailable:true});
  assert.ok(eligible.automatic.matches('a[data-quick-install]'));
  assert.equal(eligible.automatic.getAttribute('href'),'/apps/opendesk/markdown-workbench/versions/1.0.0/?install=1');
  const configurable=detail(clipper,{requiresUserScripts:true});
  const archived=detail(quick,{current:false});
  for(const {card,automatic} of [configurable,archived]){
    assert.ok(automatic.matches('button:disabled'));
    assert.equal(card.querySelector('[data-quick-install],a[href*="?install="]'),null);
    assert.ok(card.querySelector('#'+automatic.getAttribute('aria-describedby'))?.textContent.includes('侧边栏'));
  }
  assert.match(configurable.card.textContent,/网页脚本/);
  assert.equal(configurable.card.querySelector('[data-package-download]').download,'web-markdown-clipper-1.0.0.opendesk-tool.json');
  assert.ok(configurable.page.querySelector('a[data-configuration-option][href="/apps/opendesk/web-markdown-clipper/versions/1.0.0/#configure=yaml"]'));
  assert.ok(configurable.page.querySelector('[data-apply-configuration][hidden]'));
  assert.doesNotMatch(eligible.page.textContent,/更多安装选项/);
  assert.doesNotMatch(archived.page.textContent,/版本记录/);
});
