import {renderSidebarFixture} from '../helpers/sidebar-react-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {createSidebarTools} from '../../src/ui/sidebar-tools.js';
import {createSidebarToolsView} from '../../src/ui/sidebar-tools-view.js';
import {SIDEBAR_TOOL_FORMAT,SIDEBAR_TOOL_FORMAT_V2,SIDEBAR_TOOL_STORE,sidebarToolPackageContractHash} from '../../src/ui/sidebar-tools/package.js';
import {PROGRAM_DRAFT_INPUT_LIMIT} from '../../src/ui/program-source.js';
import {createPageBundle} from '../../src/scripting/user-scripts/page-bundle.js';
import {digest,digestUtf8} from '../../src/platform/protocol.js';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(check){
  for(let i=0;i<150;i++){
    if(check())return;
    await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.ok(check(),'import DOM state did not settle');
}
function deferred(){let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};}
const app={format:SIDEBAR_TOOL_FORMAT,id:'local-notes',version:'1.0.0',title:'Local notes',
  description:'Local app',capabilities:['storage.local'],html:'<main>Notes</main>',css:'',js:'void 0;'};
async function pageDraft({v2=false}={}){
  let sourceUtf8='// ==UserScript==\n// @match https://example.com/*\n// ==/UserScript==\ndocument.title="Page draft";';
  let remoteLock;
  if(v2){
    const url='https://library.example.com/v1/index.js',original='export default 7;';
    const pin={sha256:await digestUtf8(original),bytes:Buffer.byteLength(original)};
    remoteLock={format:'opendesk.remote-lock.v2',profile:'page-library-v1',imports:{},modules:{[url]:pin}};
    sourceUtf8=await createPageBundle(sourceUtf8+'\n/*'+'x'.repeat(330000)+'*/',{
      remoteImports:[url],remoteModules:[{url,...pin}],remoteLock});
  }
  const file={path:'src/main.js',sourceUtf8:'document.title="Page draft";'};
  file.sha256=await digestUtf8(file.sourceUtf8);
  return {format:`opendesk.program-draft.v${v2?2:1}`,runtimeKind:'page-userscript',
    project:{id:'local.page',version:'1.0.0',entry:file.path},sourceUtf8,
    build:{mode:'production',sourceHash:await digestUtf8(sourceUtf8),byteLength:Buffer.byteLength(sourceUtf8)},
    authoring:{files:[file],...(v2?{remoteLock}:{})}};
}

async function fixture(t,{receiveDraft,requestPage,installed=[],installedTools=[],configureApi}={}){
  const {document:doc,window}=parseHTML(await renderSidebarFixture());
  const view=createSidebarToolsView();
  view.attachRuntime({frameRoot:doc.getElementById('sidebar-tool-frame'),settingsControl:doc.getElementById('sidebar-tool-settings-open')});
  const get=id=>view.fields[id]||doc.getElementById(id),store=new Map(),writes=[],received=[],requests=[];
  if(installedTools.length)store.set(SIDEBAR_TOOL_STORE,structuredClone(installedTools));
  const oldWindow=globalThis.window,oldFetch=globalThis.fetch;
  const offline=async()=>{throw new Error('Offline DOM fixture');};
  let host;
  t.after(()=>{host?.dispose();view.dispose();globalThis.window=oldWindow;globalThis.fetch=oldFetch;});
  globalThis.window=window;globalThis.fetch=offline;
  window.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,right:360,top:0,bottom:36,width:360,height:36});
  // Linkedom does not implement the writable native select.value property.
  for(const select of doc.querySelectorAll('select')){
    let value=select.querySelector('option')?.value||'';
    Object.defineProperty(select,'value',{get:()=>value,set:next=>{value=String(next);}});
  }
  const changed=new Set(),queues=new Map();
  const lockManager={request(name,work){
    const next=(queues.get(name)||Promise.resolve()).catch(()=>{}).then(work);queues.set(name,next);return next;
  }};
  const api={permissions:{contains:async()=>true,request:async()=>{assert.fail('existing permissions must not prompt');}},runtime:{
    id:'test',getManifest:()=>({version:'0.1.0'}),getURL:path=>'chrome-extension://test/'+path,
    async sendMessage(message){
      if(message.kind==='runtime-contract')return {ok:true,data:{extensionId:api.runtime.id,version:'0.1.0',contractHash:await sidebarToolPackageContractHash()}};
      assert.fail('unexpected runtime message '+message.kind);
    }
  },storage:{
    onChanged:{addListener:fn=>changed.add(fn),removeListener:fn=>changed.delete(fn)},
    session:{async get(){return {};},async remove(){}},
    local:{async get(keys){
      return Object.fromEntries((Array.isArray(keys)?keys:typeof keys==='string'?[keys]:[...store.keys()])
        .map(key=>[key,structuredClone(store.get(key))]));
    },async set(values){
      writes.push(structuredClone(values));const changes={};
      for(const [key,value] of Object.entries(values)){
        changes[key]={oldValue:store.get(key),newValue:structuredClone(value)};store.set(key,structuredClone(value));
      }
      for(const listener of changed)listener(changes,'local');
    },async remove(key){store.delete(key);}}
  }};
  configureApi?.(api);
  get('script-source').value='';get('script-revision').value='';get('script-version').dataset.dirty='false';
  const taskWorkbench={async receiveDraft(draft){
    received.push(draft);
    if(receiveDraft)await receiveDraft(draft);
    get('script-source').value=draft.sourceUtf8;
    doc.documentElement.dataset.opendeskTab='develop';
  }};
  let installedPages=structuredClone(installed);
  const client={async request(operation,payload){
    requests.push({operation,payload});
    if(requestPage){
      const result=await requestPage(operation,payload);
      if(result!==undefined){
        // Fake Authority only: model the persistent list separately from its
        // mutation receipt so the controller must perform a real second read.
        if(operation==='importPageInstallPackage'&&result?.programId&&result?.manifestHash)
          installedPages=[...installedPages.filter(row=>row.programId!==result.programId),structuredClone(result)];
        return result;
      }
    }
    if(operation==='listPagePrograms')return {catalog:[],installed:structuredClone(installedPages)};
    assert.fail('unexpected '+operation);
  }};
  host=createSidebarTools({api,doc,view,taskWorkbench,foundationClient:client,lockManager,fetcher:offline});
  await host.ready;host.setVisible(true);
  // ExtensionCenter delegates import to this public Host action; its React
  // toolbar rendering is covered separately by extension-center-react-page.
  await tick();writes.length=0;
  const event=(id,type,{trusted=false}={})=>{const e=new window.Event(type,{bubbles:true});
    Object.defineProperty(e,'isTrusted',{value:trusted});
    return view.fields[id]?view.dispatch(id,type,e):get(id).dispatchEvent(e);};
  assert.equal(host.openImport(),true);
  assert.equal(get('sidebar-tool-import').hidden,false);
  function select(value,{name='draft.json',size,text}={}){
    const content=typeof value==='string'?value:JSON.stringify(value);
    const file={name,size:size??Buffer.byteLength(content),text:text||(()=>Promise.resolve(content))};
    view.dispatch('sidebar-tool-file','change',{target:{files:[file]}});return file;
  }
  return {doc,get,event,select,host,store,writes,received,requests,view,
    drop:files=>view.dispatch('sidebar-tool-file','drop',{dataTransfer:{files}})};
}
function unchanged(f){
  assert.equal(f.received.length,0);assert.equal(f.writes.length,0);
  assert.equal(f.get('sidebar-tool-preview').hidden,true);
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  assert.equal(f.get('sidebar-tool-frame').childElementCount,0);
}

for(const v2 of [false,true])test(`extension center distinguishes developer Page v${v2?2:1} from an installation package`,async t=>{
  const draft=await pageDraft({v2}),f=await fixture(t);
  f.doc.documentElement.dataset.opendeskTab='tools';
  f.select(draft);await settle(()=>!f.get('sidebar-tool-file-error').hidden);
  assert.match(f.get('sidebar-tool-file-error').textContent,/开发草稿.*不是网页增强安装包/);
  assert.equal(f.doc.documentElement.dataset.opendeskTab,'tools');unchanged(f);
});

async function installPackage(overrides={}){
  const sourceUtf8='async function main(){document.title="Installed Page";}';
  const pkg={format:'opendesk.page-install.v1',programId:'local.page',title:'本地网页增强',version:'1.0.0',revision:1,
    entryFormat:'async-main',sourceUtf8,sourceHash:await digestUtf8(sourceUtf8),
    pageRules:{matches:['https://example.com/*'],excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'},...overrides};
  return {...pkg,packageHash:await digest(pkg)};
}
function receipt(pkg,overrides={}){return {programId:pkg.programId,revision:pkg.revision,version:pkg.version,sourceHash:pkg.sourceHash,
  manifestHash:'a'.repeat(64),pageRules:pkg.pageRules,enabled:true,nativeState:'registered',error:null,
  authorization:{installationId:'existing-installation',generation:3,status:'active'},...overrides};}

test('Page import blocked by user scripts opens this host settings and rechecks without replay',async t=>{
  const pkg=await installPackage({version:'1.1.0',revision:2});
  const installed=receipt(pkg,{revision:1,version:'1.0.0',nativeState:'waiting-user-scripts'});
  const companion={...app,format:SIDEBAR_TOOL_FORMAT_V2,id:'page-companion',capabilities:['page.module'],
    requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]}};
  const older={...companion,pageModule:await installPackage({programId:'app.page-companion'})};
  const newer={...companion,version:pkg.version,pageModule:await installPackage({programId:'app.page-companion',version:pkg.version,revision:2})};
  const extensionId='b'.repeat(32),opened=[];
  const helpHref='chrome-extension://'+extensionId+'/sidepanel.html?panel=web-features';
  let accessible=false,probes=0;
  const f=await fixture(t,{installed:[installed],installedTools:[older],configureApi(api){
    api.runtime.id=extensionId;
    api.runtime.getURL=path=>'chrome-extension://'+extensionId+'/'+path;
    api.tabs={async create({url}){opened.push(url);if(opened.length===1)throw Error('Chrome refused');}};
    api.userScripts={execute(){assert.fail('a probe must never execute');},async getScripts(){
      probes++;
      if(!accessible)throw Error("'userScripts.getScripts' is not available in this context.");
      return [];
    }};
  },requestPage(operation){
    if(operation==='importPageInstallPackage')throw Object.assign(Error('Chrome user scripts unavailable'),
      {code:'E_USER_SCRIPTS_UNAVAILABLE'});
    if(operation==='prepareAppPage')throw Object.assign(Error('Old page registration needs to be revoked'),
      {code:'E_APP_PAGE_REVOCATION_REQUIRES_USER_SCRIPTS'});
  }});
  const field='sidebar-tool-user-scripts-recovery',recovery=f.get(field),install=f.get('sidebar-tool-install');
  f.select(pkg,{name:'update.opendesk-page.json'});await settle(()=>!install.disabled);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  assert.equal(recovery.hidden,false);
  assert.equal(recovery.data.helpHref,helpHref);
  f.event(field,'settings');f.event(field,'check');
  assert.deepEqual(opened,[]);assert.equal(probes,0);
  f.event(field,'settings',{trusted:true});await settle(()=>recovery.data.openFailed);
  f.event(field,'settings',{trusted:true});await settle(()=>!recovery.data.opening);
  assert.deepEqual(opened,Array(2).fill('chrome://extensions/?id='+extensionId));
  f.event(field,'check',{trusted:true});await settle(()=>recovery.data.check==='unavailable');
  accessible=true;
  f.event(field,'check',{trusted:true});await settle(()=>recovery.data.check==='available');
  assert.equal(probes,2);
  assert.equal(f.get('page-install-import-status').attributes['data-state'],'pending-review');
  assert.equal(install.disabled,true);
  f.event('sidebar-tool-install','click',{trusted:true});await tick();
  assert.equal(f.requests.filter(row=>row.operation==='importPageInstallPackage').length,1);
  assert.equal(f.writes.length,0);
  accessible=false;
  f.select(newer,{name:'update.opendesk-tool.json'});
  const fileError=f.get('sidebar-tool-file-error');
  await settle(()=>!install.disabled||!fileError.hidden);
  assert.equal(fileError.hidden,true,fileError.textContent);
  assert.equal(recovery.hidden,true);
  assert.equal(recovery.data.helpHref,null);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>!recovery.hidden&&install.textContent==='重试更新');
  assert.notEqual(recovery.data.kind,'page-import','Previous Page review must not supply the next recovery UI');
  assert.equal(recovery.data.helpHref,helpHref);
  assert.equal(recovery.data.check??null,null,'Previous probe result must not appear in the next review');
  assert.deepEqual(f.store.get(SIDEBAR_TOOL_STORE),[older]);
  f.event(field,'check',{trusted:true});await tick();
  assert.equal(probes,2,'Legacy recovery has no Page probe');
});

test('Page import denied website access stays in site review without showing the user scripts switch',async t=>{
  const pkg=await installPackage(),requested=[];
  const f=await fixture(t,{configureApi(api){
    api.permissions.contains=async()=>false;
    api.permissions.request=async request=>{requested.push(request);return false;};
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-install').disabled);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='permission-denied');
  assert.deepEqual(requested,[{origins:['https://example.com/*']}]);
  assert.equal(f.get('sidebar-tool-user-scripts-recovery').hidden,true);
  assert.equal(f.get('sidebar-tool-user-scripts-recovery').data.helpHref??null,null);
  assert.equal(f.get('sidebar-tool-install').textContent,'重新确认安装');
  assert.equal(f.get('sidebar-tool-install').disabled,false);
  assert.equal(f.requests.filter(row=>row.operation==='importPageInstallPackage').length,0);
});

test('Page install reviews permissions and calls the existing Authority only after a trusted confirmation',async t=>{
  const pkg=await installPackage();let calls=0;
  const f=await fixture(t,{requestPage(operation,payload){if(operation==='importPageInstallPackage'){
    calls++;assert.deepEqual(payload,{package:pkg,expectedInstalledManifestHash:null,expectedGeneration:null});
    return receipt(pkg);
  }}});
  f.doc.documentElement.dataset.opendeskTab='tools';f.select(pkg,{name:'local.opendesk-page.json'});
  await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(calls,0);unchangedAuthoring(f);
  assert.match(f.get('sidebar-tool-preview-capabilities').textContent,
    /Chrome 网站访问授权范围：https:\/\/example.com\/\*；脚本实际执行的路径范围：https:\/\/example.com\/\*/);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('sidebar-tool-import').hidden);
  assert.equal(calls,1);
  assert.equal(f.doc.documentElement.dataset.opendeskTab,'tools');unchangedAuthoring(f);
  const toast=f.view.getSnapshot().toast;
  assert.equal(toast.type,'success');
  assert.match(toast.message,/已安装「.+」/);
  assert.match(toast.caption,/打开或刷新/);
  assert.equal(f.get('sidebar-tool-status').textContent,'');
  assert.equal(f.get('page-install-import-status').hidden,true);
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  assert.equal(f.requests.filter(r=>r.operation==='listPagePrograms').length,2,
    'Review and post-install readback each query the original Authority');
});
function unchangedAuthoring(f){assert.equal(f.received.length,0);assert.equal(f.writes.length,0);
  assert.equal(f.get('script-source').value,'');assert.equal(f.get('sidebar-tool-frame').childElementCount,0);}

test('large Sidebar Tool files reach review without package or source size caps',async t=>{
  const candidate={...app,html:'<main>'+'界'.repeat(70000)+'</main>',
    css:'/*'+'x'.repeat(130000)+'*/',js:'/*'+'界'.repeat(750000)+'*/'};
  const text=JSON.stringify(candidate)+' '.repeat(PROGRAM_DRAFT_INPUT_LIMIT+1);
  const f=await fixture(t);
  f.select(candidate,{text:()=>Promise.resolve(text),size:Buffer.byteLength(text)});
  await settle(()=>!f.get('sidebar-tool-preview').hidden||!f.get('sidebar-tool-file-error').hidden);
  assert.equal(f.get('sidebar-tool-file-error').hidden,true,f.get('sidebar-tool-file-error').textContent);
  assert.equal(f.get('sidebar-tool-preview').hidden,false);
  assert.equal(f.get('sidebar-tool-install').disabled,false);
  assert.equal(f.writes.length,0,'review must not install or execute the package');
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('sidebar-tool-import').hidden);
  assert.deepEqual(f.store.get(SIDEBAR_TOOL_STORE),[candidate]);
  assert.equal(f.get('sidebar-tool-frame').childElementCount,0,'installation must not execute the package');
});

test('same identity review carries the existing installation CAS and keeps the original receipt',async t=>{
  const pkg=await installPackage(),original=receipt(pkg);
  const f=await fixture(t,{installed:[original],requestPage(operation,payload){if(operation==='importPageInstallPackage'){
    assert.equal(payload.expectedInstalledManifestHash,original.manifestHash);
    assert.equal(payload.expectedGeneration,3);return original;
  }}});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.match(f.get('sidebar-tool-preview-description').textContent,/已经安装/);
  assert.equal(f.get('sidebar-tool-update').hidden,false);
  assert.equal(f.get('sidebar-tool-update-versions').textContent,'当前 v1.0.0');
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('sidebar-tool-import').hidden);
  const toast=f.view.getSnapshot().toast;
  assert.equal(toast.type,'success');
  assert.match(toast.message,/已更新「.+」/);
  assert.match(toast.caption,/打开或刷新/);
  assert.equal(f.get('sidebar-tool-status').textContent,'');
  assert.equal(f.get('page-install-import-receipt').hidden,true);
});

test('Page update review shows versions and added website scope before confirm',async t=>{
  const pkg=await installPackage(),older=receipt(pkg,{
    version:'0.9.0',revision:0,
    pageRules:{...pkg.pageRules,matches:['https://old.example/*']}
  });
  const f=await fixture(t,{installed:[older]});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(f.get('sidebar-tool-update').hidden,false);
  assert.equal(f.get('sidebar-tool-update-versions').textContent,'当前 v0.9.0 → 新 v1.0.0');
  assert.equal(f.get('sidebar-tool-preview-version').textContent,'v1.0.0');
  assert.match(f.get('sidebar-tool-preview-file').textContent,/固定修订：当前 r0 → r1/);
  assert.match(f.get('sidebar-tool-update-capabilities').textContent,/新增网站范围.*example\.com.*移除网站范围.*old\.example/);
  assert.match(f.get('sidebar-tool-update-warning').textContent,/新增网站范围/);
  assert.equal(f.get('sidebar-tool-install').textContent,'确认更新');
  assert.equal(f.requests.filter(r=>r.operation==='importPageInstallPackage').length,0,
    'Only showing permission changes does not install or prompt');
});

test('unchanged Page update omits empty deltas and exposes validated hashes only in technical details',async t=>{
  const pkg=await installPackage(),f=await fixture(t,{installed:[receipt(pkg)]});
  f.select(pkg,{name:'local.opendesk-page.json'});
  await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(f.get('sidebar-tool-permissions-details').open,false);
  assert.equal(f.get('sidebar-tool-technical-details').open,false);
  assert.equal(f.get('sidebar-tool-update-capabilities').textContent,'');
  const technical=f.get('sidebar-tool-preview-file').textContent;
  assert.match(technical,/local\.opendesk-page\.json/);
  assert.ok(technical.includes('安装包 SHA-256：'+pkg.packageHash));
  assert.ok(technical.includes('源码 SHA-256：'+pkg.sourceHash));
});

test('Page update discloses removal of site exclusions as potential expansion',async t=>{
  const pkg=await installPackage(),previous=receipt(pkg,{
    pageRules:{...pkg.pageRules,excludeMatches:['https://restricted.example/*']}
  });
  const f=await fixture(t,{installed:[previous]});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(f.get('sidebar-tool-permissions-details').open,true);
  assert.match(f.get('sidebar-tool-update-capabilities').textContent,/移除排除网站.*restricted\.example/);
  assert.doesNotMatch(f.get('sidebar-tool-update-capabilities').textContent,/新增网站范围：无/);
  assert.match(f.get('sidebar-tool-update-warning').textContent,/实际运行范围可能扩大/);
});

test('valid Page receipt without a durable installed-list readback does not close or retry',async t=>{
  const pkg=await installPackage();let calls=0;
  const f=await fixture(t,{requestPage(operation){
    if(operation==='importPageInstallPackage'){calls++;return receipt(pkg);}
    if(operation==='listPagePrograms')return {catalog:[],installed:[]};
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  assert.equal(f.get('sidebar-tool-import').hidden,false,'uncertain result keeps review visible');
  assert.match(f.get('page-install-import-status').textContent,/E_PAGE_INSTALL_READBACK/);
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  assert.equal(calls,1,'missing readback must not replay the installer');
});

const oldPageGuide=/如果网页仍显示旧功能，请先保存内容，再刷新网页。/;
const cleanupInternals=/旧页面待核对|详见扩展详情|unknown|历史记录数|份历史安装|标签页 #|旧安装 r\d+|旧对话/;

for(const archived of [false,true])test('Page upgrade confirms registration independently of '+(archived?'archived':'installed')+' cleanup unknown',async t=>{
  const pkg=await installPackage({revision:17,version:'1.7.0'});
  const baseline=receipt(pkg,{revision:15,version:'1.5.0',sourceHash:'b'.repeat(64)});
  const managedCleanup={scope:'managed-ui-only',state:'unknown',records:150};
  const current=receipt(pkg,{authorization:{...baseline.authorization,generation:5},
    ...(!archived?{managedCleanup}:{})});
  let sent=0;
  const f=await fixture(t,{installed:[baseline],requestPage(operation,payload){
    if(operation==='importPageInstallPackage'){
      sent++;assert.equal(payload.expectedInstalledManifestHash,baseline.manifestHash);
      assert.equal(payload.expectedGeneration,3);return current;
    }
    if(archived&&operation==='listPagePrograms'&&sent)return {catalog:[],installed:[current],
      cleanupPending:[{programId:pkg.programId,revision:15,managedCleanup},
        {programId:'unrelated.page',revision:1,managedCleanup:{...managedCleanup,records:999}}]};
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('sidebar-tool-import').hidden);
  assert.equal(f.get('page-install-import-receipt').hidden,true,'closed review resets its local receipt');
  const status=f.view.getSnapshot().toast.caption;
  assert.match(status,oldPageGuide);
  assert.doesNotMatch(status,cleanupInternals);
  assert.doesNotMatch(status,/150|重新选择安装包|999/);
  assert.equal(f.view.getSnapshot().toast.type,'success');
  assert.ok(f.view.getSnapshot().toast.caption.length<80,'success stays short regardless of history volume');
  f.event('sidebar-tool-install','click',{trusted:true});await tick();
  assert.equal(sent,1,'successful installation never replays the reviewed request');
  unchangedAuthoring(f);
});

test('Page reinstall with archived unknown cleanup keeps a fresh CAS and confirms the new installation',async t=>{
  const pkg=await installPackage();let sent=0;
  const cleanupPending=[12,15].map(revision=>({programId:pkg.programId,title:pkg.title,revision,
    managedCleanup:{scope:'managed-ui-only',state:'unknown',records:revision,
      pendingRecords:1,pendingDocuments:[{tabId:revision,state:'cached'}]}}));
  const current=receipt(pkg,{version:pkg.version,managedCleanup:{state:'retired',records:0}});
  const f=await fixture(t,{requestPage(operation,payload){
    if(operation==='listPagePrograms')return {catalog:[],installed:sent?[current]:[],cleanupPending};
    if(operation==='importPageInstallPackage'){
      sent++;assert.equal(payload.expectedInstalledManifestHash,null);
      assert.equal(payload.expectedGeneration,null);return current;
    }
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(f.get('sidebar-tool-install').disabled,false);
  assert.doesNotMatch(f.get('sidebar-tool-preview-description').textContent,/重新选择安装包/);
  assert.match(f.get('sidebar-tool-preview-description').textContent,oldPageGuide);
  assert.doesNotMatch(f.get('sidebar-tool-preview-description').textContent,cleanupInternals);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('sidebar-tool-import').hidden);
  const toast=f.view.getSnapshot().toast;
  assert.equal(toast.type,'success');assert.match(toast.message,/已安装「.+」/);
  assert.match(toast.caption,oldPageGuide);
  assert.doesNotMatch(toast.caption,cleanupInternals);
  assert.equal(sent,1);unchangedAuthoring(f);
});

for(const override of [
  {programId:'different.page'},{revision:999},{sourceHash:'f'.repeat(64)},
  {manifestHash:null},{authorization:{status:'active'}},
  {authorization:{installationId:'install',status:'suspended'}},
  {nativeState:'blocked'},{error:{code:'E_REGISTER',message:'registration failed'}}
])test('cleanup unknown never bypasses install identity or native checks: '+JSON.stringify(override),async t=>{
  const pkg=await installPackage(),current=receipt(pkg,{managedCleanup:{state:'unknown'},...override});
  const f=await fixture(t,{requestPage(operation){if(operation==='importPageInstallPackage')return current;}});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  assert.equal(f.get('page-install-import-receipt').hidden,true);
  assert.equal(f.view.getSnapshot().toasts.some(row=>row.type==='success'),false);
  assert.equal(f.requests.filter(row=>row.operation==='importPageInstallPackage').length,1);
});

test('uninstalled Page import offers generic help and retains the unknown result without replay',async t=>{
  const pkg=await installPackage();let sent=0;
  const cleanup={programId:pkg.programId,revision:20,managedCleanup:{state:'unknown',records:134,
    pendingRecords:2,pendingDocuments:[{tabId:42,documentId:'old',state:'cached',tabTitle:'旧对话'},
      {tabId:43,documentId:'unobserved',state:'unobservable'}]}};
  const f=await fixture(t,{requestPage(operation,payload){
    if(operation==='listPagePrograms')return {catalog:[],installed:[],cleanupPending:[cleanup,{...cleanup,revision:19,managedCleanup:{...cleanup.managedCleanup,
      pendingRecords:1,pendingDocuments:[{tabId:44,state:'cached'}]}}]};
    if(operation==='importPageInstallPackage'){
      sent++;assert.equal(payload.expectedInstalledManifestHash,null);
      assert.equal(payload.expectedGeneration,null);
      throw Object.assign(Error('旧安装已卸载，但原网页清理尚未确认'),{code:'E_PAGE_CLEANUP_PENDING'});
    }
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.match(f.get('sidebar-tool-preview-description').textContent,oldPageGuide);
  assert.doesNotMatch(f.get('sidebar-tool-preview-description').textContent,cleanupInternals);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  const status=f.get('page-install-import-status').textContent;
  assert.match(status,oldPageGuide);
  assert.match(status,/E_PAGE_CLEANUP_PENDING.*本次请求仍未确认.*未自动重试安装/);
  for(const field of ['sidebar-tool-preview-description','sidebar-tool-preview-file','page-install-import-status'])
    assert.doesNotMatch(f.get(field).textContent,cleanupInternals);
  assert.doesNotMatch(status,/安装完成/);
  assert.equal(f.get('sidebar-tool-install').textContent,'需要核对');
  assert.equal(f.get('page-install-import-receipt').hidden,true);
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  f.event('sidebar-tool-install','click',{trusted:true});await tick();assert.equal(sent,1);
  unchangedAuthoring(f);
});

function assertReadbackDetails(f,pkg,current,originalTechnical){
  for(const field of ['sidebar-tool-preview-description','page-install-import-status']){
    const summary=f.get(field).textContent;
    assert.match(summary,/审阅时基线：r15；当前读回版本：/);
    assert.match(summary,/本次请求仍未确认/);
    assert.doesNotMatch(summary,/SHA-256|安装 ID|身份：|generation|enabled|managed-ui-only/);
  }
  const technical=f.get('sidebar-tool-preview-file').textContent;
  assert.ok(technical.startsWith(originalTechnical+'\n当前安装状态读回：'),
    'readback appends to the original file, package hash and source hash');
  assert.ok(originalTechnical.includes('安装包 SHA-256：'+pkg.packageHash));
  assert.ok(originalTechnical.includes('源码 SHA-256：'+pkg.sourceHash));
  if(current){
    const readback=technical.slice(originalTechnical.length);
    assert.ok(readback.includes('身份：'+current.programId));
    assert.ok(readback.includes('源码 SHA-256：'+current.sourceHash));
    assert.ok(readback.includes('固定清单 SHA-256：'+current.manifestHash));
    assert.ok(readback.includes('安装 ID：'+current.authorization.installationId));
    assert.ok(readback.includes('generation：'+current.authorization.generation));
    assert.ok(readback.includes('enabled：'+current.enabled));
  }else assert.match(technical,/当前安装状态读回：未找到此 programId 的安装记录/);
  assert.equal(f.get('sidebar-tool-technical-details').open,false);
}

for(const recovery of ['matching','missing','other-revision','other-source'])test(`lost Page install response is queried once without replay (${recovery})`,async t=>{
  const pkg=await installPackage({revision:17,version:'1.7.0'});let sent=0;
  const baseline=receipt(pkg,{revision:15,version:'1.5.0',sourceHash:'b'.repeat(64)});
  const recovered=receipt(pkg,recovery==='other-revision'?{revision:16}:
    recovery==='other-source'?{sourceHash:'c'.repeat(64)}:{});
  const f=await fixture(t,{installed:[baseline],requestPage(operation,payload){
    if(operation==='importPageInstallPackage'){
      sent++;assert.equal(payload.expectedInstalledManifestHash,baseline.manifestHash);
      assert.equal(payload.expectedGeneration,3);throw new Error('response lost');
    }
    if(sent&&operation==='listPagePrograms')return {catalog:[],installed:recovery==='missing'?[]:[recovered]};
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  const originalTechnical=f.get('sidebar-tool-preview-file').textContent;
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  const status=f.get('page-install-import-status').textContent;
  assert.match(status,/response lost/);
  if(recovery==='missing')assert.match(status,/当前读回版本：未找到此 programId 的安装记录；不能确认目标已安装/);
  else{
    assert.ok(status.includes('当前读回版本：r'+recovered.revision));
    assert.match(status,/Chrome 注册：registered；授权：active/);
    assert.match(status,recovery==='matching'?/只读回读不能确认本次请求成功/:/版本或源码不匹配，不能确认目标已安装/);
  }
  assertReadbackDetails(f,pkg,recovery==='missing'?null:recovered,originalTechnical);
  for(const field of ['sidebar-tool-preview-description','sidebar-tool-update-versions']){
    assert.match(f.get(field).textContent,/审阅时基线：r15.*当前读回版本：/);
    assert.doesNotMatch(f.get(field).textContent,/已安装 r15|确认后|当前 .*r15.*→/);
  }
  assert.equal(f.get('sidebar-tool-import').hidden,false);
  assert.equal(f.get('page-install-import-receipt').hidden,true);
  f.event('sidebar-tool-install','click',{trusted:true});await tick();
  assert.equal(f.requests.filter(r=>r.operation==='listPagePrograms').length,2,
    'lost response permits only review and catch readback, with no extra query on disabled click');
  assert.equal(sent,1);assert.equal(f.get('sidebar-tool-install').disabled,true);unchangedAuthoring(f);
});

test('a native registration conflict is shown as blocked instead of waiting for the Chrome switch',async t=>{
  const pkg=await installPackage({revision:48,version:'1.0.24'});
  const error={code:'E_PAGE_REGISTRATION_CONFLICT',message:'Chrome 已存在同一 ID 的网页脚本注册'};
  const blocked=receipt(pkg,{nativeState:'blocked',error});
  let sent=0;
  const f=await fixture(t,{requestPage(operation){
    if(operation==='importPageInstallPackage'){sent++;throw Object.assign(new Error(error.message),error);}
    if(sent&&operation==='listPagePrograms')return {catalog:[],installed:[blocked]};
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  const status=f.get('page-install-import-status').textContent;
  assert.match(status,/当前读回版本：r48；Chrome 注册：受阻.*来源待核实.*授权：active/);
  assert.doesNotMatch(status,/waiting-user-scripts|允许用户脚本/);
  assert.equal(f.get('page-install-import-receipt').hidden,true);
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  assert.equal(sent,1);
});

for(const lostResponse of [false,true])test(`failed Page list readback keeps only the review baseline and never replays (lostResponse=${lostResponse})`,async t=>{
  const pkg=await installPackage({revision:17,version:'1.7.0'});
  const baseline=receipt(pkg,{revision:15,version:'1.5.0',sourceHash:'b'.repeat(64)});
  const gate=deferred();let sent=0,reads=0;
  const f=await fixture(t,{installed:[baseline],requestPage(operation,payload){
    if(operation==='importPageInstallPackage'){
      sent++;assert.equal(payload.expectedInstalledManifestHash,baseline.manifestHash);
      assert.equal(payload.expectedGeneration,3);
      if(lostResponse)throw new Error('response lost');
      return receipt(pkg,{authorization:{...baseline.authorization,generation:5}});
    }
    if(sent&&operation==='listPagePrograms'){
      reads++;
      if(!lostResponse&&reads===1)throw new Error('list unavailable');
      return gate.promise.then(()=>{throw new Error('list unavailable');});
    }
  }});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  const originalTechnical=f.get('sidebar-tool-preview-file').textContent;
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>reads===(lostResponse?1:2));
  for(const field of ['sidebar-tool-preview-description','sidebar-tool-update-versions']){
    assert.match(f.get(field).textContent,/审阅时基线：r15.*当前状态未读回/,
      'stale installation claims are cleared before the catch readback settles');
    assert.doesNotMatch(f.get(field).textContent,/已安装 r15|确认后|当前 .*r15.*→/);
  }
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  gate.resolve();
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  assert.match(f.get('page-install-import-status').textContent,/审阅时基线：r15；当前状态未读回；本次请求仍未确认/);
  assert.match(f.get('page-install-import-status').textContent,lostResponse?/response lost/:/list unavailable/);
  assert.equal(f.get('sidebar-tool-preview-file').textContent,originalTechnical,
    'failed reads cannot invent current identity or overwrite the package details');
  assert.equal(f.get('sidebar-tool-import').hidden,false);
  assert.equal(f.get('page-install-import-receipt').hidden,true);
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  f.event('sidebar-tool-install','click',{trusted:true});await tick();
  assert.equal(sent,1);
  assert.equal(reads,lostResponse?1:2);
  unchangedAuthoring(f);
});

for(const alreadyInstalled of [false,true])test(`untrusted click cannot install or claim success (alreadyInstalled=${alreadyInstalled})`,async t=>{
  const pkg=await installPackage(),f=await fixture(t,{installed:alreadyInstalled?[receipt(pkg)]:[]});f.select(pkg);
  await settle(()=>!f.get('sidebar-tool-preview').hidden);
  const readsBeforeClick=f.requests.filter(r=>r.operation==='listPagePrograms').length;
  f.event('sidebar-tool-install','click');
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  assert.equal(f.requests.filter(r=>r.operation==='importPageInstallPackage').length,0);
  assert.equal(f.requests.filter(r=>r.operation==='listPagePrograms').length,readsBeforeClick);
  assert.equal(f.get('page-install-import-receipt').hidden,true);
});

test('disabled Page update confirms fixed installation without claiming automatic execution',async t=>{
  const pkg=await installPackage(),disabled=receipt(pkg,{enabled:false,nativeState:'disabled',
    authorization:{installationId:'existing-installation',generation:4,status:'disabled'}});
  const f=await fixture(t,{installed:[disabled],requestPage(operation){if(operation==='importPageInstallPackage')return disabled;}});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('sidebar-tool-import').hidden);
  const toast=f.view.getSnapshot().toast;
  assert.equal(toast.type,'success');
  assert.match(toast.message,/已更新「.+」/);
  assert.match(toast.caption,/停用状态已保留/);
  assert.doesNotMatch(toast.caption,/打开或刷新/);
  assert.equal(f.get('sidebar-tool-status').textContent,'');
  assert.equal(f.get('page-install-import-receipt').hidden,true);
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  unchangedAuthoring(f);
});

test('disabled Page receipt with unconfirmed native state remains pending, not installed',async t=>{
  const pkg=await installPackage(),unconfirmed=receipt(pkg,{enabled:false,nativeState:'blocked',
    authorization:{installationId:'existing-installation',generation:4,status:'disabled'}});
  const f=await fixture(t,{installed:[unconfirmed],requestPage(operation){if(operation==='importPageInstallPackage')return unconfirmed;}});
  f.select(pkg);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  f.event('sidebar-tool-install','click',{trusted:true});
  await settle(()=>f.get('page-install-import-status').attributes['data-state']==='pending-review');
  assert.equal(f.get('page-install-import-receipt').hidden,true);
  assert.match(f.get('page-install-import-status').textContent,/未自动重试安装/);
});

for(const format of [SIDEBAR_TOOL_FORMAT,SIDEBAR_TOOL_FORMAT_V2])test(`${format} retains review and explicit installation without execution`,async t=>{
  const f=await fixture(t),candidate={...app,format,...(format===SIDEBAR_TOOL_FORMAT_V2?
    {requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]}}:{})};f.select(candidate);
  await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.match(f.get('sidebar-tool-preview-capabilities').textContent,/保存此工具的数据/);
  assert.equal(f.get('sidebar-tool-install').disabled,false);
  assert.equal(f.received.length,0);assert.equal(f.writes.length,0);
  assert.equal(f.get('sidebar-tool-frame').childElementCount,0);
  f.event('sidebar-tool-install','click');
  await settle(()=>f.store.get(SIDEBAR_TOOL_STORE)?.length===1&&f.get('sidebar-tool-import').hidden);
  assert.equal(f.store.get(SIDEBAR_TOOL_STORE)[0].id,app.id);
  assert.equal(f.get('sidebar-tool-frame').childElementCount,0);assert.equal(f.received.length,0);
});

test('malformed JSON, wrong kinds, hashes and budgets never reach either importer',async t=>{
  const draft=await pageDraft();
  const cases=[
    ['bad JSON','{invalid',{},/有效的扩展安装包 JSON/],
    ['unknown format',{...draft,format:'unknown'}, {},/工具/],
    ['unknown runtime',{...draft,runtimeKind:'main-world'}, {},/开发草稿/],
    ['Controller',{...draft,runtimeKind:'controller'}, {},/开发草稿/],
    ['bad build hash',{...draft,build:{...draft.build,sourceHash:'0'.repeat(64)}}, {},/开发草稿/],
    ['bad source hash',{...draft,authoring:{files:[{...draft.authoring.files[0],sha256:'0'.repeat(64)}]}}, {},/开发草稿/],
    ['unknown field',{...draft,extra:true}, {},/开发草稿/],
    ['oversize Page',draft,{size:PROGRAM_DRAFT_INPUT_LIMIT+1},/大小上限/],
    ['unsupported app capability',{...app,capabilities:['privileged.unknown']}, {},/能力/],
  ];
  for(const [name,value,options,error] of cases)await t.test(name,async t=>{
    const f=await fixture(t);f.select(value,options);
    await settle(()=>!f.get('sidebar-tool-file-error').hidden);
    assert.match(f.get('sidebar-tool-file-error').textContent,error);unchanged(f);
  });
});

for(const cancel of ['sidebar-tool-import-close','picker-cancel','empty-change','dispose'])test(`pending Page read is discarded after ${cancel}`,async t=>{
  const draft=await pageDraft(),gate=deferred(),f=await fixture(t);
  f.select(draft,{text:()=>gate.promise});
  if(cancel==='dispose')f.host.dispose();
  else if(cancel==='empty-change'){
    f.event('sidebar-tool-file','change');
  }else f.event(cancel==='picker-cancel'?'sidebar-tool-file':cancel,cancel==='picker-cancel'?'cancel':'click');
  gate.resolve(JSON.stringify(draft));await tick();await tick();unchanged(f);
});

test('file review shows progress and clears it after the selected package is verified',async t=>{
  const f=await fixture(t),gate=deferred();
  f.select(app,{name:'pending.opendesk-tool.json',text:()=>gate.promise});
  assert.equal(f.get('page-install-import-status').hidden,false);
  assert.equal(f.get('page-install-import-status').attributes['data-state'],'reviewing');
  assert.equal(f.get('sidebar-tool-install').disabled,true);
  gate.resolve(JSON.stringify(app));
  await settle(()=>!f.get('sidebar-tool-preview').hidden);
  await settle(()=>f.get('page-install-import-status').hidden);
  assert.equal(f.get('page-install-import-status').attributes['data-state'],null);
  assert.equal(f.get('sidebar-tool-install').disabled,false);
});

test('a newer App selection survives older Page success or malformed JSON receipts',async t=>{
  const draft=await pageDraft(),f=await fixture(t),first=deferred(),second=deferred();
  f.select(draft,{text:()=>first.promise});f.select('{invalid',{text:()=>second.promise});
  f.select(app,{name:'app.json'});await settle(()=>!f.get('sidebar-tool-preview').hidden);
  first.resolve(JSON.stringify(draft));second.resolve('{invalid');await tick();await tick();
  assert.equal(f.received.length,0);assert.equal(f.writes.length,0);
  assert.equal(f.get('sidebar-tool-file-error').hidden,true);
  assert.match(f.get('sidebar-tool-preview-file').textContent,/app\.json/);
});

test('cancellation during asynchronous Page hash validation prevents the handoff',async t=>{
  const draft=await pageDraft(),f=await fixture(t),read=deferred();
  f.select(draft,{text:()=>read.promise});read.resolve(JSON.stringify(draft));
  await Promise.resolve(); // file.text has resumed and validation awaits its digest.
  f.event('sidebar-tool-import-close','click');await tick();await tick();unchanged(f);
});


test('broken installation package never reaches review or either importer',async t=>{
  const pkg=await installPackage(),f=await fixture(t);f.select({...pkg,sourceHash:'0'.repeat(64)});
  await settle(()=>!f.get('sidebar-tool-file-error').hidden);unchanged(f);
});


test('Extension file drop reuses Host review without installing or executing the package',async t=>{
  const f=await fixture(t);
  f.event('sidebar-tool-import-close','click');
  assert.equal(f.get('sidebar-tool-import').hidden,true);
  const content=JSON.stringify(app);
  const file={name:'local.opendesk-tool.json',size:Buffer.byteLength(content),text:async()=>content};
  assert.equal(f.host.openImportFiles([file]),true);
  await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(f.get('sidebar-tool-import').hidden,false);
  assert.equal(f.get('sidebar-tool-install').disabled,false);
  assert.match(f.get('sidebar-tool-preview-file').textContent,/local.opendesk-tool.json/);
  assert.equal(f.writes.length,0,'dragging alone must never install');
  unchangedAuthoring(f);
  f.drop([file]);
  await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(f.writes.length,0,'dropping in the already opened importer must still only review');
});

test('Dropped invalid, multiple or stale files never keep a previous install approval',async t=>{
  const f=await fixture(t);
  const content=JSON.stringify(app),make=(name,body=content)=>({
    name,size:Buffer.byteLength(body),text:async()=>body
  });
  const good=make('valid.opendesk-tool.json'),invalid=make('notes.txt');
  f.drop([good]);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  assert.equal(f.get('sidebar-tool-install').disabled,false);
  f.drop([good,good]);
  assert.match(f.get('sidebar-tool-file-error').textContent,/一次只能拖入一个/);
  unchanged(f);
  f.drop([invalid]);
  assert.match(f.get('sidebar-tool-file-error').textContent,/仅支持 JSON/);
  unchanged(f);
  f.drop([]);
  assert.match(f.get('sidebar-tool-file-error').textContent,/一次只能/);
  unchanged(f);
  const pending=deferred(),slow={...good,name:'slow.opendesk-tool.json',text:()=>pending.promise};
  f.drop([slow]);
  f.drop([good]);await settle(()=>!f.get('sidebar-tool-preview').hidden);
  pending.resolve(content);await tick();await tick();
  assert.match(f.get('sidebar-tool-preview-file').textContent,/valid.opendesk-tool.json/);
  assert.equal(f.writes.length,0);
  assert.equal(f.get('sidebar-tool-file-error').hidden,true);
});

