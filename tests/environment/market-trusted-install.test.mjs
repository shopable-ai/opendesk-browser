import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {MARKET_INTENTS_STORE,MARKET_INTENT_TTL,consumeReviewIntent} from '../../src/marketplace/intent.js';
import {SIDEBAR_TOOL_STORE,sidebarToolPackageHash,sidebarToolStorageKey} from '../../src/ui/sidebar-tools/package.js';
import {MARKET_OPERATIONS_STORE,MARKET_PROVENANCE_STORE} from '../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_ENABLE_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {readMarketInstallStatus} from '../../src/marketplace/status.js';
import {digest,digestUtf8} from '../../src/platform/protocol.js';
import {installTabShelfService} from '../../projects/tab-depot/trusted/service.js';

// Exercise the trusted UI with the real intent, journal, installer and status.
// Distribution and panel ownership are injected: real owner validation has separate backend tests.
// Intent, journal, installer and readback remain real; these tests neither fetch nor open Chrome.
const entry=new URL('../../src/marketplace/install.js',import.meta.url);
const source=(await readFile(entry,'utf8'))
  .replace("import {loadMarketTool} from './distribution.js';",
    'const loadMarketTool=(...args)=>globalThis.__marketTrustedTestLoad(...args);')
  .replace(/from '([^']+)'/g,(_match,path)=>'from '+JSON.stringify(new URL(path,entry).href));
const {createMarketInstallReview}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const tool={format:'opendesk.sidebar-tool.v1',id:'trusted-review-test',version:'1.0.0',title:'应用示例',
  description:'独立应用',capabilities:['storage.local'],html:'<main>Example</main>',css:'',js:'void 0;'};

class Element{
  constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.ownText='';}
  set textContent(text){this.ownText=text;this.children=[];}
  get textContent(){return this.ownText+this.children.map(child=>child.textContent).join('');}
  append(...children){for(const child of children){child.parent=this;this.children.push(child);}}
  replaceChildren(...children){this.ownText='';this.children=[];this.append(...children);}
  insertBefore(child,reference){child.parent=this;this.children.splice(this.children.indexOf(reference),0,child);}
  remove(){this.parent.children=this.parent.children.filter(child=>child!==this);}
  setAttribute(name,value){(this.attributes??={})[name]=value;}
  addEventListener(name,callback){this.listeners[name]=callback;}
  querySelector(tag){return this.children.find(child=>child.tag===tag);}
}
async function harness(t,reviewTool=tool){
  const originals=new Map(['document','window','location','__marketTrustedTestLoad'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  t.after(()=>{for(const [key,descriptor] of originals){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}});
  const time=Date.now(),row={intentId:randomUUID(),reviewId:randomUUID(),operationId:randomUUID(),
    subject:{kind:'app',marketId:'opendesk/'+reviewTool.id,version:reviewTool.version},origin:'http://127.0.0.1:43132',
    createdAt:time,expiresAt:time+MARKET_INTENT_TTL,phase:'opened',tabId:2,consumedAt:null,settledAt:null,closureReason:null};
  const values={[MARKET_INTENTS_STORE]:{schema:MARKET_INTENTS_STORE,intents:[row],requests:[]}},writes=[],opened=[],focused=[];
  const h={values,writes,opened,focused,panelOpened:[],downloads:0,closes:0,offline:false,changed:false,cancelFails:false,reviewTool,
    assertOwner:async()=>{},assertCanInstall:()=>{},models:[]};
  const api={runtime:{id:'a'.repeat(32),getURL:path=>'chrome-extension://'+'a'.repeat(32)+'/'+path},
    storage:{local:{async get(keys){return Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(key=>[key,structuredClone(values[key])]));},
      async set(rows){if(h.cancelFails&&rows[MARKET_INTENTS_STORE]?.intents[0]?.cancelledAt)throw Error('取消写入失败');
        writes.push(structuredClone(rows));Object.assign(values,structuredClone(rows));},async remove(key){delete values[key];}}},
    tabs:{async create(options){opened.push(options);return {id:3,windowId:4};}},
    windows:{async update(id,options){focused.push({id,...options});}}};
  const locks=new Map(),lockManager={request(name,work){const next=(locks.get(name)||Promise.resolve()).then(work);locks.set(name,next.catch(()=>{}));return next;}};
  Object.assign(h,{api,lockManager,row:()=>values[MARKET_INTENTS_STORE].intents[0]});
  h.openApp=identity=>{h.panelOpened.push(identity);return true;};
  globalThis.document={createElement:tag=>new Element(tag)};
  globalThis.location={search:'?intent='+row.reviewId};
  globalThis.window={close(){h.closes++;}};
  globalThis.__marketTrustedTestLoad=async()=>{
    h.downloads++;await h.beforeLoad?.(h.downloads);if(h.offline)throw Error('市场暂时无法连接');
    const candidate=h.changed?{...tool,js:'void 1;'}:(h.reviewTool||tool);
    return {tool:structuredClone(candidate),release:{sha256:await sidebarToolPackageHash(candidate)}};
  };
  h.mount=()=>{
    h.ui=createMarketInstallReview({api,lockManager,reviewId:row.reviewId,pageClient:h.pageClient,assertOwner:()=>h.assertOwner(),
      assertCanInstall:id=>h.assertCanInstall(id),
      openInstalledApp:identity=>h.openApp(identity),
      onChange:model=>{h.model=model;h.models.push(model);},onClose:()=>{h.closes++;}});
    h.model=h.ui.getSnapshot();return h.ui;
  };
  h.start=async()=>{h.mount();await h.ui.ready;};
  h.buttons=()=>h.model.actions.map(action=>action.label);
  h.click=async label=>{const action=h.model.actions.find(action=>action.label===label);assert.ok(action,'missing action: '+label);await h.ui.act(action.id);};
  h.message=()=>h.model.message;
  h.consume=async()=>consumeReviewIntent({api,lockManager,reviewId:row.reviewId,operationId:row.operationId,
    subject:row.subject,sha256:await sidebarToolPackageHash(tool)});
  return h;
}

test('TabDepot market installation requests permission and registers the tab menu before the sidebar opens',{timeout:2000},async t=>{
  const candidate=JSON.parse(await readFile(new URL('../../projects/tab-depot/tab-depot.opendesk-tool.json',import.meta.url),'utf8'));
  const h=await harness(t,candidate),requests=[];
  let granted=false;
  const menuPermission={permissions:['contextMenus']};
  const event=()=>{
    const listeners=new Set();
    return {addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn),hasListener:fn=>listeners.has(fn),
      emit:(...args)=>{for(const fn of listeners)fn(...args);}};
  };
  h.api.permissions={
    onAdded:event(),onRemoved:event(),
    async contains(request){assert.deepEqual(request,menuPermission);return granted;},
    request(request){
      assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);
      requests.push(request);granted=true;
      h.api.permissions.onAdded.emit(request);
      return Promise.resolve(true);
    }
  };
  h.api.runtime.onMessage=event();h.api.windows.onRemoved=event();h.api.storage.onChanged=event();
  const set=h.api.storage.local.set;
  h.api.storage.local.set=async rows=>{
    await set(rows);
    h.api.storage.onChanged.emit(rows,'local');
  };
  const {promise:menuCreated,resolve:recordMenu}=Promise.withResolvers();
  function missingMenu(...args){
    h.api.runtime.lastError={message:'Cannot find menu item'};
    try{args.at(-1)();}finally{delete h.api.runtime.lastError;}
  }
  h.api.contextMenus={onClicked:event(),remove:missingMenu,update:missingMenu,
    create(properties,done){recordMenu(properties);done();}};
  installTabShelfService({api:h.api,lockManager:h.lockManager});
  await h.start();
  t.after(()=>h.ui.dispose());
  assert.match(h.model.details.description,/确认安装时授权启用 Chrome 标签栏右键菜单/);
  assert.deepEqual(requests,[]);
  const pending=h.ui.act('commit',{isTrusted:true});
  assert.deepEqual(requests,[menuPermission]);
  await pending;
  assert.equal(h.model.phase,'installed',h.message());
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[candidate]);
  assert.deepEqual(await menuCreated,{id:'opendesk.tab-shelf.window',title:'收纳当前窗口所有标签页',contexts:['tab']});
});

test('trusted installation review exposes the exact fixed Task approval before install',async t=>{
  const h=await harness(t);
  const pin={taskId:'fixed.capture',version:'1.0.0',manifestHash:'a'.repeat(64),contentHash:'b'.repeat(64)};
  const candidate={...tool,format:'opendesk.sidebar-tool.v2',capabilities:['tasks.run'],
    requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]},delegatedTasks:[pin]};
  globalThis.__marketTrustedTestLoad=async()=>({tool:candidate,release:{sha256:await sidebarToolPackageHash(candidate)}});
  await h.start();
  assert.deepEqual(h.buttons(),['确认安装','取消安装']);
  assert.deepEqual(h.model.details.capabilityCodes,['tasks.run']);
  for(const value of Object.values(pin)){
    assert.ok(h.model.details.description.includes(value));
    assert.ok(h.model.summary.join('\n').includes(value));
  }
  assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);
});

test('one generic review explains capabilities and persists cancellation before completion',async t=>{
  const h=await harness(t);await h.start();
  assert.deepEqual(h.buttons(),['确认安装','取消安装']);
  assert.match(h.model.summary.join('\n'),/在本机保存此应用的数据/);
  assert.match(h.model.summary.join('\n'),/已停用的应用更新后保持停用/);
  assert.deepEqual(h.model.technical,[h.row().subject.marketId,'SHA-256：'+await sidebarToolPackageHash(tool),'能力标识：storage.local']);
  await h.click('取消安装');assert.ok(h.row().cancelledAt);assert.equal(h.row().consumedAt,null);
  assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);assert.equal(h.closes,0);
  await h.click('完成');assert.equal(h.closes,1);
  await h.start();assert.equal(h.downloads,1);assert.match(h.message(),/已取消/);assert.ok(!h.buttons().includes('确认安装'));
});

test('cancellation failure keeps the window with explanation and retry/cancel controls',async t=>{
  const h=await harness(t);await h.start();h.cancelFails=true;await h.click('取消安装');
  assert.equal(h.closes,0);assert.equal(h.row().cancelledAt,undefined);
  assert.match(h.message(),/取消/);assert.deepEqual(h.buttons(),['重新加载审阅','取消安装']);
  h.cancelFails=false;await h.click('取消安装');assert.ok(h.row().cancelledAt);
});

test('download failures before consumption can reload review or cancel, including commit download failure',async t=>{
  const h=await harness(t);h.offline=true;await h.start();
  assert.deepEqual(h.buttons(),['重新加载审阅','取消安装']);assert.equal(h.row().consumedAt,null);
  h.offline=false;await h.click('重新加载审阅');assert.deepEqual(h.buttons(),['确认安装','取消安装']);
  h.offline=true;await h.click('确认安装');assert.equal(h.row().consumedAt,null);
  assert.deepEqual(h.buttons(),['重新加载审阅','取消安装']);await h.click('取消安装');assert.ok(h.row().cancelledAt);
});

test('confirmation redownload rejects changed bytes without consuming intent',async t=>{
  const h=await harness(t);await h.start();h.changed=true;await h.click('确认安装');
  assert.equal(h.downloads,2);assert.equal(h.row().consumedAt,null);
  assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);assert.match(h.message(),/E_PACKAGE_IDENTITY/);
});

test('same-tool dirty state appearing during final identity check preserves the old installation',async t=>{
  const h=await harness(t),previous={...tool,version:'0.9.0'};
  h.values[SIDEBAR_TOOL_STORE]=[previous];
  let dirty=false,checks=0;
  h.assertOwner=async()=>{if(++checks===4)dirty=true;};
  h.assertCanInstall=id=>{assert.equal(id,tool.id);if(dirty)throw Error('当前应用有未保存内容，草稿已保留');};
  await h.start();await h.click('确认更新');
  assert.equal(dirty,true);assert.equal(h.row().consumedAt,null);
  assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);
  assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[previous]);assert.match(h.message(),/草稿已保留/);
});

test('a saving Host blocks submission before a confirmation download',async t=>{
  const h=await harness(t);await h.start();
  h.assertCanInstall=()=>{throw Error('当前应用正在保存');};
  await h.click('确认安装');assert.equal(h.downloads,1);assert.equal(h.row().consumedAt,null);
  assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);assert.match(h.message(),/正在保存/);
});

test('one confirmation binds SHA, installs once, and offline reload recovers the same result',async t=>{
  const h=await harness(t);await h.start();await h.click('确认安装');
  assert.equal(h.row().sha256,await sidebarToolPackageHash(tool));assert.ok(h.row().settledAt);
  assert.equal(h.downloads,2);assert.match(h.message(),/安装完成/);
  const registryWrites=()=>h.writes.filter(write=>write[SIDEBAR_TOOL_STORE]).length;
  assert.equal(registryWrites(),1);h.offline=true;await h.start();
  assert.equal(h.downloads,2);assert.equal(registryWrites(),1);assert.match(h.message(),/安装完成/);
  assert.equal(h.closes,0);assert.deepEqual(h.opened,[]);
  await h.click('打开使用');assert.deepEqual(h.panelOpened,[{marketId:'opendesk/'+tool.id,id:tool.id,
     version:tool.version,sha256:await sidebarToolPackageHash(tool)}]);
  assert.deepEqual(h.opened,[]);assert.deepEqual(h.focused,[]);assert.equal(h.closes,1);
});

test('blocked in-panel opening keeps the installed result without another window or install',async t=>{
  const h=await harness(t);await h.start();await h.click('确认安装');
  const writes=h.writes.length;h.openApp=()=>false;
  await h.click('打开使用');assert.equal(h.closes,0);assert.deepEqual(h.opened,[]);
  assert.match(h.message(),/E_APP_OPEN_DEFERRED/);assert.equal(h.writes.length,writes);
  assert.ok(h.row().settledAt);assert.equal(h.downloads,2);
});

test('updating preserves application data and the disabled state with a single approval',async t=>{
  const h=await harness(t),dataKey=sidebarToolStorageKey(tool.id);
  h.values[SIDEBAR_TOOL_STORE]=[{...tool,version:'0.9.0'}];h.values[dataKey]={notes:['keep']};
  h.values[SIDEBAR_TOOL_ENABLE_STORE]={[tool.id]:false};await h.start();
  assert.match(h.model.summary.join('\n'),/保留工具数据/);assert.deepEqual(h.buttons(),['确认更新','取消安装']);
  await h.click('确认更新');assert.deepEqual(h.values[dataKey],{notes:['keep']});
  assert.equal(h.values[SIDEBAR_TOOL_ENABLE_STORE][tool.id],false);assert.match(h.message(),/保持停用/);
  assert.deepEqual(h.buttons(),['完成']);assert.deepEqual(h.opened,[]);
  assert.deepEqual(h.panelOpened,[],'disabled apps must never be launched or silently enabled');
  const writes=h.writes.length;await h.click('完成');
  assert.equal(h.closes,1);assert.equal(h.writes.length,writes);
});

test('consumed request without journal closes only the handoff and remains unknown offline',async t=>{
  const h=await harness(t);await h.consume();h.offline=true;await h.start();
  assert.equal(h.downloads,0);assert.match(h.message(),/安装结果未知/);
  assert.ok(!h.buttons().some(label=>/确认安装|取消/.test(label)));
  await h.click('结束此交接（安装结果未知）');
  assert.equal(h.row().closureReason,'unknown-without-journal');assert.equal(h.row().cancelledAt,undefined);
  assert.equal((await readMarketInstallStatus(h.api,h.row())).installation,'unknown');
  assert.match(h.message(),/仍未知/);assert.deepEqual(h.buttons(),['完成']);
});

test('untouched historical page review migrates to trusted approval; consumed history ignores the old document',async t=>{
  const h=await harness(t);h.row().pageReview={documentId:'b'.repeat(32),tabId:99,token:randomUUID(),
    sha256:await sidebarToolPackageHash(tool),baselineHash:null,cancelledAt:null};
  await h.start();assert.equal(h.downloads,1);
  assert.deepEqual(h.buttons(),['确认安装','取消安装']);
  await h.consume();h.offline=true;await h.start();assert.equal(h.downloads,1);
  assert.ok(!h.buttons().some(label=>/确认安装|取消/.test(label)));
  await h.click('结束此交接（安装结果未知）');assert.equal(h.row().closureReason,'unknown-without-journal');
});

test('existing current installation is separate from this consumed request without a journal',async t=>{
  const h=await harness(t);await h.consume();h.values[SIDEBAR_TOOL_STORE]=[tool];
  h.values[MARKET_PROVENANCE_STORE]={[tool.id]:{marketId:h.row().subject.marketId,version:tool.version,sha256:await sidebarToolPackageHash(tool)}};
  await h.start();assert.match(h.message(),/安装结果未知/);assert.match(h.message(),/当前本机版本/);
  assert.ok(!h.buttons().includes('打开使用'));assert.equal(h.downloads,0);
});

test('recovery rejects mismatched journal identity without fetching or submitting again',async t=>{
  const h=await harness(t);await h.start();await h.click('确认安装');
  h.values[MARKET_OPERATIONS_STORE][h.row().operationId].marketId='opendesk/another-tool';
  h.offline=true;await h.start();assert.equal(h.downloads,2);
  assert.match(h.message(),/E_MARKET_IDENTITY/);assert.ok(!h.buttons().includes('打开使用'));
  assert.equal(h.writes.filter(write=>write[SIDEBAR_TOOL_STORE]).length,1);
});

test('unfinished provenance recovers offline without downloading or rewriting the installed package',async t=>{
  const h=await harness(t),set=h.api.storage.local.set;let fault=true;
  h.api.storage.local.set=async rows=>{
    if(fault&&rows[MARKET_PROVENANCE_STORE])throw Error('来源记录暂时不可写');
    await set(rows);
  };
  await h.start();await h.click('确认安装');assert.equal(h.closes,0);
  assert.ok(!h.buttons().includes('确认安装'));assert.ok(h.row().consumedAt);
  assert.equal(h.row().settledAt,null);fault=false;h.offline=true;await h.start();
  assert.equal(h.downloads,2);assert.match(h.message(),/安装完成/);assert.ok(h.row().settledAt);
  assert.equal(h.writes.filter(write=>write[SIDEBAR_TOOL_STORE]).length,1);
});

test('failed journal is explained and retained without cancellation or replay',async t=>{
  const h=await harness(t);await h.start();await h.click('确认安装');
  h.values[MARKET_OPERATIONS_STORE][h.row().operationId].state='failed';
  delete h.values[SIDEBAR_TOOL_STORE];delete h.values[MARKET_PROVENANCE_STORE];
  h.offline=true;await h.start();assert.match(h.message(),/安装失败/);
  assert.equal(h.downloads,2);assert.equal(h.closes,0);
  assert.deepEqual(h.buttons(),['核对原安装结果','稍后继续']);
  assert.equal(h.row().cancelledAt,undefined);
});

test('lost consume acknowledgement enters local recovery instead of offering another confirmation',async t=>{
  const h=await harness(t),set=h.api.storage.local.set;let fault=true;
  h.api.storage.local.set=async rows=>{
    await set(rows);
    if(fault&&rows[MARKET_INTENTS_STORE]?.intents[0]?.consumedAt){fault=false;throw Error('acknowledgement lost');}
  };
  await h.start();await h.click('确认安装');assert.ok(h.row().consumedAt);
  assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);
  assert.match(h.message(),/E_HANDOFF_UNKNOWN/);assert.ok(h.buttons().includes('结束此交接（安装结果未知）'));
  assert.ok(!h.buttons().some(label=>/确认安装|取消/.test(label)));
  h.offline=true;await h.start();assert.equal(h.downloads,2);
  await h.click('结束此交接（安装结果未知）');assert.equal(h.row().closureReason,'unknown-without-journal');
});

function deferred(){let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};}

test('dismiss closes the Sheet without cancelling or consuming the persisted request',async t=>{
  const h=await harness(t);await h.start();const before=structuredClone(h.row());
  assert.equal(h.ui.dismiss(),true);assert.equal(h.closes,1);
  assert.deepEqual(h.row(),before);assert.deepEqual(h.writes,[]);
  await h.ui.act('commit');await h.ui.act('cancel');
  assert.deepEqual(h.row(),before);assert.deepEqual(h.writes,[]);
  await h.start();assert.deepEqual(h.buttons(),['确认安装','取消安装']);
  assert.equal(h.row().consumedAt,null);assert.equal(h.row().cancelledAt,undefined);
});

test('dispose during candidate loading prevents publication and any installation submission',async t=>{
  const h=await harness(t),entered=deferred(),release=deferred();
  h.beforeLoad=async()=>{entered.resolve();await release.promise;};
  h.mount();await entered.promise;assert.equal(h.model.phase,'loading');
  h.ui.dispose();const publications=h.models.length;release.resolve();await h.ui.ready;
  await h.ui.act('commit');await h.ui.act('cancel');
  assert.equal(h.models.length,publications);assert.equal(h.closes,0);
  assert.equal(h.row().consumedAt,null);assert.equal(h.row().cancelledAt,undefined);
  assert.deepEqual(h.writes,[]);assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);
});

test('dispose during confirmation redownload prevents consume, journal and registry writes',async t=>{
  const h=await harness(t);await h.start();const entered=deferred(),release=deferred();
  h.beforeLoad=async()=>{entered.resolve();await release.promise;};
  const committing=h.ui.act('commit');await entered.promise;
  h.ui.dispose();const publications=h.models.length;release.resolve();await committing;
  assert.equal(h.models.length,publications);assert.equal(h.row().consumedAt,null);
  assert.equal(h.row().cancelledAt,undefined);assert.deepEqual(h.writes,[]);
  assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);
});

test('concurrent actions while confirming produce exactly one consume and one package write',async t=>{
  const h=await harness(t);await h.start();const entered=deferred(),release=deferred();
  h.beforeLoad=async()=>{entered.resolve();await release.promise;};
  const committing=h.ui.act('commit');await entered.promise;assert.equal(h.model.busy,true);
  assert.equal(h.ui.dismiss(),false);assert.equal(h.closes,0);
  await Promise.all([h.ui.act('commit'),h.ui.act('cancel')]);
  assert.equal(h.row().consumedAt,null);assert.deepEqual(h.writes,[]);
  release.resolve();await committing;
  assert.equal(h.downloads,2);assert.equal(h.model.busy,false);
  assert.equal(h.writes.filter(write=>write[SIDEBAR_TOOL_STORE]).length,1);
  assert.equal(h.writes.filter(write=>write[MARKET_INTENTS_STORE]?.intents[0]?.consumedAt&&
    write[MARKET_INTENTS_STORE].intents[0].settledAt===null).length,1);
  assert.ok(h.row().settledAt);assert.equal(h.row().cancelledAt,undefined);
  assert.equal((await readMarketInstallStatus(h.api,h.row())).installation,'installed');
  assert.match(h.message(),/安装完成/);
});

test('owner lost after confirmation preflight is rejected at commit before consuming or writing',async t=>{
  const h=await harness(t);let owned=true,checks=0;
  h.assertOwner=async()=>{checks++;if(!owned)throw Object.assign(Error('审阅 owner 已失效'),{code:'E_REVIEW_OWNER'});};
  await h.start();assert.equal(checks,1);
  h.beforeLoad=async count=>{if(count===2)owned=false;};
  await h.click('确认安装');assert.equal(checks,3);
  assert.match(h.message(),/E_REVIEW_OWNER/);assert.equal(h.model.phase,'error');
  assert.equal(h.row().consumedAt,null);assert.equal(h.row().cancelledAt,undefined);
  assert.deepEqual(h.writes,[]);assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);
  assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);assert.equal(h.values[MARKET_PROVENANCE_STORE],undefined);
  assert.ok(!h.buttons().includes('打开使用'));assert.equal(h.closes,0);
});

async function companionHarness(t){
  const h=await harness(t),sourceUtf8='document.documentElement.dataset.companion="ready";';
  h.api.runtime.getManifest=()=>({permissions:['userScripts']});
  h.api.userScripts={getScripts:async()=>[],execute:()=>assert.fail('a probe must not execute scripts')};
  const payload={format:'opendesk.page-install.v1',programId:'app.'+tool.id,version:tool.version,
    title:tool.title,revision:1,entryFormat:'classic-userscript',sourceUtf8,
    sourceHash:await digestUtf8(sourceUtf8),pageRules:{matches:['https://example.com/articles/*'],
      excludeMatches:['https://example.com/articles/private/*'],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'}};
  h.reviewTool={...tool,format:'opendesk.sidebar-tool.v2',capabilities:['storage.local','page.module'],
    requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]},pageModule:{...payload,packageHash:await digest(payload)}};
  h.permissionCalls=[];h.pageCalls=[];h.granted=false;h.allowPermission=true;h.nativeInstalled=false;
  const added=new Set(),removed=new Set();
  h.api.permissions={
    onAdded:{addListener:fn=>added.add(fn),removeListener:fn=>added.delete(fn)},
    onRemoved:{addListener:fn=>removed.add(fn),removeListener:fn=>removed.delete(fn)},
    async contains(request){h.permissionCalls.push(['contains',structuredClone(request)]);return h.granted;},
    request(request){
      h.permissionCalls.push(['request',structuredClone(request)]);
      h.requestInClick=h.inClick===true;
      if(h.allowPermission)h.granted=true;
      return Promise.resolve(h.allowPermission);
    }
  };
  h.invalidatePermission=()=>{h.granted=false;for(const fn of removed)fn();};
  h.pageClient={async request(type,payload){
    h.pageCalls.push({type,payload:structuredClone(payload)});
    if(type==='prepareAppPage')return {status:'prepared',toolId:tool.id,
      packageHash:await sidebarToolPackageHash(h.reviewTool),programId:h.reviewTool.pageModule.programId,
      sourceHash:h.reviewTool.pageModule.sourceHash};
    if(type==='synchronizeAppPages')return {status:'synchronized',cleanupPending:[]};
    if(type==='importAppPage'){
      h.nativeInstalled=true;
      if(h.loseImportAcknowledgement){h.loseImportAcknowledgement=false;throw Error('lost Page import acknowledgement');}
    }
    assert.ok(['importAppPage','verifyAppPage','checkAppPage'].includes(type));
    assert.equal(h.nativeInstalled,true);
    if(type==='checkAppPage'&&h.api.userScripts)h.waiting=false;
    return {status:type==='importAppPage'?'installed':'verified',nativeState:h.waiting?'waiting-user-scripts':'registered',ready:!h.waiting,
      manifestHash:'a'.repeat(64),appOwner:payload,programId:h.reviewTool.pageModule.programId,
      sourceHash:h.reviewTool.pageModule.sourceHash};
  }};
  h.confirm=event=>{
    h.inClick=true;const pending=h.ui.act('commit',event);h.inClick=false;return pending;
  };
  t.after(()=>h.ui?.dispose());
  return h;
}

test('market review opens only this extension’s settings and rechecks without granting or submitting',async t=>{
  const h=await companionHarness(t),scripts=h.api.userScripts;delete h.api.userScripts;
  await h.start();assert.equal(h.model.scripts.state,'off');
  await h.ui.act('script-settings',{isTrusted:false});assert.deepEqual(h.opened,[]);
  await h.ui.act('script-settings',{isTrusted:true});
  assert.deepEqual(h.opened,[{url:'chrome://extensions/?id='+h.api.runtime.id}]);
  h.api.tabs.create=async()=>{throw Error('blocked');};
  await h.ui.act('script-settings',{isTrusted:true});assert.equal(h.model.scripts.settingsFailed,true);
  await h.ui.act('script-check',{isTrusted:true});assert.equal(h.model.scripts.state,'off');
  h.api.userScripts={...scripts,getScripts:async()=>{throw Error('unrelated error');}};
  await h.ui.act('script-check',{isTrusted:true});assert.equal(h.model.scripts.state,'unknown');
  h.api.userScripts=scripts;await h.ui.act('script-check',{isTrusted:true});
  assert.equal(h.model.scripts.state,'available');assert.equal(h.model.phase,'review');
  assert.equal(h.row().consumedAt,null);assert.deepEqual(h.pageCalls,[]);assert.deepEqual(h.writes,[]);
  assert.ok(h.permissionCalls.every(([name])=>name==='contains'));
  await h.confirm({isTrusted:true});assert.equal(h.requestInClick,true);assert.equal(h.model.phase,'installed');
  assert.equal(h.model.scripts,null);
});

test('a deferred market install can check the original registration without reinstalling or granting again',async t=>{
  const h=await companionHarness(t),scripts=h.api.userScripts;delete h.api.userScripts;h.waiting=true;
  await h.start();await h.confirm({isTrusted:true});
  assert.equal(h.model.phase,'installed');assert.equal(h.model.scripts.state,'off');
  assert.match(h.message(),/网页功能待开启/);assert.ok(h.row().settledAt);
  const original=h.pageCalls.find(row=>row.type==='importAppPage').payload;
  await h.ui.act('script-settings',{isTrusted:true});assert.equal(h.opened.length,1);
  await h.ui.act('script-check',{isTrusted:true});assert.equal(h.pageCalls.at(-1).type,'verifyAppPage');
  h.api.userScripts=scripts;h.offline=true;
  await h.ui.act('script-check',{isTrusted:false});assert.equal(h.model.scripts.state,'off');
  await h.ui.act('script-check',{isTrusted:true});
  assert.deepEqual(h.pageCalls.filter(row=>row.type==='checkAppPage').map(row=>row.payload),[original]);
  assert.equal(h.pageCalls.at(-1).type,'verifyAppPage');assert.equal(h.model.scripts.state,'registered');
  assert.equal(h.pageCalls.filter(row=>row.type==='importAppPage').length,1);
  assert.equal(h.permissionCalls.filter(([name])=>name==='request').length,1);
});

test('a changed installation cannot receive a previous market sheet’s registration action',async t=>{
  const h=await companionHarness(t);h.waiting=true;await h.start();await h.confirm({isTrusted:true});
  h.values[SIDEBAR_TOOL_STORE]=[];
  await h.ui.act('script-check',{isTrusted:true});
  assert.ok(!h.pageCalls.some(row=>row.type==='checkAppPage'));
  assert.notEqual(h.model.scripts?.state,'registered');assert.ok(!h.buttons().includes('确认安装'));
});

test('a lost registration receipt cannot be replayed from the market sheet',async t=>{
  const h=await companionHarness(t);h.waiting=true;await h.start();await h.confirm({isTrusted:true});
  const request=h.pageClient.request;
  h.pageClient.request=async(type,payload)=>{
    const receipt=await request(type,payload);
    return type==='checkAppPage'?{...receipt,manifestHash:null}:receipt;
  };
  await h.ui.act('script-check',{isTrusted:true});
  assert.equal(h.model.scripts.checkFailed,true);
  await h.ui.act('script-check',{isTrusted:true});
  assert.equal(h.pageCalls.filter(row=>row.type==='checkAppPage').length,1);
  assert.equal(h.pageCalls.filter(row=>row.type==='importAppPage').length,1);
});

test('a cancelled review cannot open settings or check scripts',async t=>{
  const h=await companionHarness(t);delete h.api.userScripts;await h.start();
  await h.ui.act('cancel',{isTrusted:true});assert.equal(h.model.phase,'cancelled');
  assert.equal(h.model.scripts,null);await h.ui.act('script-settings',{isTrusted:true});
  await h.ui.act('script-check',{isTrusted:true});
  assert.deepEqual(h.opened,[]);assert.deepEqual(h.pageCalls,[]);
});

test('companion market review prepares scope, explains combined identity, and requests only in the trusted click stack',async t=>{
  const h=await companionHarness(t);await h.start();
  assert.deepEqual(h.buttons(),['确认安装','取消安装']);
  assert.deepEqual(h.permissionCalls,[['contains',{origins:['https://example.com/*']}]]);
  assert.deepEqual(h.pageCalls,[]);assert.equal(h.row().consumedAt,null);
  for(const detail of ['https://example.com/articles/*','https://example.com/articles/private/*','USER_SCRIPT','document_idle'])
    assert.ok(h.model.details.description.includes(detail));
  for(const identity of [h.reviewTool.pageModule.programId,h.reviewTool.pageModule.sourceHash,h.reviewTool.pageModule.packageHash])
    assert.ok(h.model.technical.join('\n').includes(identity));
  const pending=h.confirm({isTrusted:true});
  assert.equal(h.requestInClick,true,'permission request must precede the first awaited operation');
  assert.deepEqual(h.permissionCalls.filter(([name])=>name==='request'),[['request',{origins:['https://example.com/*']}]]);
  await pending;
  assert.equal(h.model.phase,'installed',h.message());
  assert.ok(h.row().settledAt);assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[h.reviewTool]);
  assert.deepEqual(h.pageCalls.map(row=>row.type),['prepareAppPage','synchronizeAppPages','importAppPage','verifyAppPage']);
  assert.equal(h.pageCalls.at(-1).payload.packageHash,await sidebarToolPackageHash(h.reviewTool));
});

test('companion permission denial or an untrusted/missing click preserves original install and unconsumed intent',async t=>{
  for(const mode of ['denied','untrusted','missing','invalidated'])await t.test(mode,async t=>{
    const h=await companionHarness(t),previous={...tool,version:'0.9.0'};
    h.values[SIDEBAR_TOOL_STORE]=[previous];await h.start();
    if(mode==='denied')h.allowPermission=false;
    if(mode==='invalidated')h.invalidatePermission();
    await h.confirm(mode==='missing'?undefined:{isTrusted:mode!=='untrusted'});
    assert.equal(h.model.phase,'error');assert.equal(h.row().consumedAt,null);
    assert.deepEqual(h.values[SIDEBAR_TOOL_STORE],[previous]);
    assert.equal(h.values[MARKET_OPERATIONS_STORE],undefined);assert.deepEqual(h.pageCalls,[]);
    assert.equal(h.permissionCalls.filter(([name])=>name==='request').length,mode==='denied'?1:0);
  });
});

test('already granted companion sites require a trusted confirmation without requesting again',async t=>{
  const h=await companionHarness(t);h.granted=true;await h.start();
  await h.confirm({isTrusted:true});
  assert.equal(h.model.phase,'installed',h.message());
  assert.equal(h.permissionCalls.filter(([name])=>name==='request').length,0);
  assert.ok(h.permissionCalls.filter(([name])=>name==='contains').length>=2,'the original gate rechecks existing access');
});

test('companion installation recovers verified native identity after lost acknowledgement without importing or prompting again',async t=>{
  const h=await companionHarness(t);await h.start();h.loseImportAcknowledgement=true;
  await h.confirm({isTrusted:true});
  assert.equal(h.model.phase,'error');assert.ok(h.row().consumedAt);assert.equal(h.row().settledAt,null);
  const calls=h.pageCalls.length,downloads=h.downloads,requests=h.permissionCalls.filter(([name])=>name==='request').length;
  h.ui.dispose();h.offline=true;await h.start();
  assert.equal(h.model.phase,'installed',h.message());assert.ok(h.row().settledAt);
  assert.equal(h.downloads,downloads);
  assert.ok(h.pageCalls.slice(calls).length>0);
  assert.ok(h.pageCalls.slice(calls).every(row=>row.type==='verifyAppPage'));
  assert.equal(h.pageCalls.filter(row=>row.type==='importAppPage').length,1);
  assert.equal(h.permissionCalls.filter(([name])=>name==='request').length,requests);
});

test('missing companion client fails before confirmation while ordinary packages keep their existing path',async t=>{
  const h=await companionHarness(t);h.pageClient=null;await h.start();
  assert.equal(h.model.phase,'error');assert.match(h.message(),/E_HOST_UNAVAILABLE/);
  assert.ok(!h.buttons().includes('确认安装'));assert.equal(h.row().consumedAt,null);
  assert.equal(h.permissionCalls.filter(([name])=>name==='request').length,0);
});

test('changed companion bytes after review cannot reuse the combined package approval',async t=>{
  const h=await companionHarness(t);await h.start();
  h.beforeLoad=async()=>{
    const {packageHash,...page}=h.reviewTool.pageModule;
    page.sourceUtf8+='\nvoid 1;';page.sourceHash=await digestUtf8(page.sourceUtf8);
    h.reviewTool={...h.reviewTool,pageModule:{...page,packageHash:await digest(page)}};
  };
  await h.confirm({isTrusted:true});
  assert.equal(h.model.phase,'error');assert.match(h.message(),/E_PACKAGE_IDENTITY/);
  assert.equal(h.row().consumedAt,null);assert.equal(h.values[SIDEBAR_TOOL_STORE],undefined);
  assert.deepEqual(h.pageCalls,[]);
});

test('recovery with a mismatched companion owner remains unknown without replay',async t=>{
  const h=await companionHarness(t);await h.start();h.loseImportAcknowledgement=true;
  await h.confirm({isTrusted:true});h.ui.dispose();
  const request=h.pageClient.request;
  h.pageClient.request=async(type,payload)=>{
    const receipt=await request(type,payload);
    return type==='verifyAppPage'?{...receipt,appOwner:{...receipt.appOwner,packageHash:'0'.repeat(64)}}:receipt;
  };
  h.offline=true;await h.start();
  assert.equal(h.model.phase,'unknown');assert.equal(h.row().settledAt,null);
  assert.equal(h.pageCalls.filter(row=>row.type==='importAppPage').length,1);
  assert.ok(!h.buttons().includes('确认安装'));
});

test('market sheet forwards the same optional pageClient and trusted event synchronously',async t=>{
  const entry=new URL('../../src/ui/market-install-sheet.js',import.meta.url);
  let received,clicked,actions;
  globalThis.__marketCompanionSheet={create(options){received=options;return {ready:Promise.resolve(),
    getSnapshot:()=>({phase:'review'}),act:(...args)=>{clicked=args;},dispose(){}};}};
  t.after(()=>delete globalThis.__marketCompanionSheet);
  const source=(await readFile(entry,'utf8'))
    .replace("import {createMarketInstallReview} from '../marketplace/install.js';",'const createMarketInstallReview=options=>globalThis.__marketCompanionSheet.create(options);')
    .replace("import {requestPendingMarketReviews,claimMarketReview} from '../marketplace/panel.js';",'const requestPendingMarketReviews=async()=>[];const claimMarketReview=async()=>({});')
    .replace(/from '([^']+)'/g,(_match,path)=>'from '+JSON.stringify(new URL(path,entry).href));
  const {createMarketInstallSheet}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const pageClient={request(){}},api={storage:{onChanged:{addListener(){},removeListener(){}}}};
  const sheet=createMarketInstallSheet({api,pageClient,view:{setMarketInstall(){},connectMarketInstall(value){actions=value;}}});
  t.after(()=>sheet.dispose());await actions.open('review-id');
  assert.equal(received.pageClient,pageClient);
  const event={isTrusted:true};actions.act('commit',event);
  assert.deepEqual(clicked,['commit',event]);assert.equal(clicked[1],event);
});
