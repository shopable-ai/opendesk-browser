// R6.1 COMPONENT tests. Mock Chrome documents are not native installed evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {randomUUID} from 'node:crypto';
import {validateDeclaredMarketInstall,discoverCurrentPageMarketInstall,
  captureDeclaredMarketLinks,OPENDESK_INSTALL_REL} from '../../src/marketplace/discovery.js';
import {layout,home,helpPage} from '../../src/market-site/templates.mjs';
import {vipActivationLanding,vipResumeProof} from '../../src/market-site/vip-continuation.js';

// This component fixture uses a script VM; resolve the client's real ESM
// dependency in Node, then pass those exports into the fixture's context.
const clientScript=(await readFile('src/market-site/client.js','utf8')).replace(
  "import {vipActivationLanding,vipResumeProof} from './vip-continuation.js';",'');

const origin='http://127.0.0.1:43132';
const channel={enabled:true,origin,mode:'development'};
const release={id:'opendesk/markdown-workbench',toolId:'markdown-workbench',kind:'sidebar-tool',
  version:'1.0.5',packageTitle:'Markdown 工作台',description:'离线 Markdown 工具',category:'Markdown',
  title:'Markdown 工作台',summary:'编辑和预览 Markdown',features:['本机编辑'],surfaces:['侧边栏'],sha256:'a'.repeat(64)};
const href=origin+'/install/opendesk/markdown-workbench/versions/1.0.5/';
const page='https://docs.test/path?id=42';
const parse=(value=href,config=channel,releases=[release])=>
  validateDeclaredMarketInstall(value,page,config,releases);

test('R6.1 fixed official install declaration is read-only and version-pinned',()=>{
  assert.equal(OPENDESK_INSTALL_REL,'opendesk-install');
  const result=parse();
  assert.deepEqual(result.subject,{kind:'app',marketId:release.id,version:release.version});
  assert.equal(result.release,release);
  assert.equal(result.pageOrigin,'https://docs.test');
  assert.equal(result.href,href);
  assert.equal(result.subject.kind,'app');
});

test('R6.1 discovery refuses arbitrary origins, ports, queries, fragments and package URLs',()=>{
  for(const value of [
    'https://evil.example/install/opendesk/markdown-workbench/versions/1.0.5/',
    'http://127.0.0.1:43133/install/opendesk/markdown-workbench/versions/1.0.5/',
    href+'?approved=true',href+'#run',
    origin+'/install/opendesk/markdown-workbench/versions/1.0.4/',
    origin+'/install/opendesk/markdown-workbench/versions/01.0.5/',
    origin+'/download/markdown-workbench.opendesk-tool.json',
    origin+'/install/opendesk/markdown-workbench/versions/1.0.5/%2e%2e/',
    'javascript:alert(1)','data:text/plain,test','https://user:pass@docs.test/'
  ])assert.throws(()=>parse(value),error=>error.code?.startsWith('E_DISCOVERY_'),value);
  assert.throws(()=>parse(href,{enabled:false}),{code:'E_CHANNEL_DISABLED'});
  assert.throws(()=>parse(href,channel,[]),{code:'E_DISCOVERY_RELEASE'});
  assert.throws(()=>parse(href,channel,[{...release,kind:'page-program'}]),{code:'E_DISCOVERY_RELEASE'});
  assert.throws(()=>parse(href,channel,[{...release,toolId:'other'}]),{code:'E_DISCOVERY_RELEASE'});
  assert.throws(()=>validateDeclaredMarketInstall(href,'file:///foo',channel,[release]),{code:'E_DISCOVERY_PAGE'});
});

function harness({links=[href],documentUrl=page,documentId='1234abcd',frameId=0,throwInjection=false,change=false}={}){
  const captured={status:'available',windowId:1,tabId:3,documentId:'1234abcd',url:page,origin:'https://docs.test'};
  let injected=null,validated=0;
  const target={ready:Promise.resolve(),capture:()=>captured,async revalidate(received){
    validated++;assert.equal(received,captured);
    if(change)throw Object.assign(new Error('stale'),{code:'E_DOCUMENT_STALE'});
  }};
  const api={scripting:{async executeScript(input){
    injected=input;if(throwInjection)throw Error('permission denied');
    return [{frameId,documentId,result:{documentUrl,links}}];
  }}};
  return {target,api,get injected(){return injected;},get validated(){return validated;}};
}

test('R6.1 scans only the captured top-level Chrome document, revalidates it and never executes page code',async()=>{
  const h=harness(),row=await discoverCurrentPageMarketInstall({
    api:h.api,currentPageTarget:h.target,channel,releases:[release]
  });
  assert.equal(row.subject.marketId,release.id);
  assert.deepEqual(h.injected.target,{tabId:3,documentIds:['1234abcd']});
  assert.equal(h.injected.world,'ISOLATED');
  assert.equal(h.validated,1);
  assert.equal(h.injected.func,captureDeclaredMarketLinks);
  assert(!/sendMessage|storage|fetch\(/.test(h.injected.func.toString()));
});

test('R6.1 can receive identity pinned at the actual click before asynchronous Catalog loading',async()=>{
  const h=harness(),pinned=h.target.capture();
  // A second capture after loading the Catalog must never select a new tab.
  h.target.capture=()=>{throw new Error('Late capture is forbidden');};
  const row=await discoverCurrentPageMarketInstall({
    api:h.api,currentPageTarget:h.target,channel,releases:[release],target:pinned
  });
  assert.equal(row.target,pinned);
  assert.equal(h.validated,2,'revalidate once before reading DOM and once after');
  assert.deepEqual(h.injected.target,{tabId:3,documentIds:['1234abcd']});
});
test('R6.1 a pinned document changed during Catalog loading cannot be read',async()=>{
  const h=harness({change:true}),pinned=h.target.capture();
  await assert.rejects(discoverCurrentPageMarketInstall({
    api:h.api,currentPageTarget:h.target,channel,releases:[release],target:pinned
  }),{code:'E_DOCUMENT_STALE'});
  assert.equal(h.injected,null,'no page injection occurs after stale pre-check');
});

test('R6.1 rejects missing, duplicate, changed, failed and non-top-document discovery',async()=>{
  const cases=[
    [{links:[]},'E_DISCOVERY_MISSING'],
    [{links:[href,href]},'E_DISCOVERY_AMBIGUOUS'],
    [{links:[href],documentId:'different'},'E_DISCOVERY_DOCUMENT'],
    [{links:[href],frameId:1},'E_DISCOVERY_DOCUMENT'],
    [{links:[href],documentUrl:'https://docs.test/new'},'E_DISCOVERY_DOCUMENT'],
    [{links:[href],change:true},'E_DOCUMENT_STALE'],
    [{links:[href],throwInjection:true},'E_DISCOVERY_UNAVAILABLE']
  ];
  for(const [options,code] of cases){
    const h=harness(options);
    await assert.rejects(discoverCurrentPageMarketInstall({
      api:h.api,currentPageTarget:h.target,channel,releases:[release]
    }),{code});
  }
});

test('R6.2 incomplete rel declaration counts as a second, ambiguous install link',async()=>{
  const declared=[
    {relList:{contains:token=>token===OPENDESK_INSTALL_REL},getAttribute:()=>href},
    {relList:{contains:token=>token===OPENDESK_INSTALL_REL},getAttribute:()=>null},
    {relList:{contains:()=>false},getAttribute:()=>href}
  ];
  const scanned=runInNewContext('('+captureDeclaredMarketLinks.toString()+')()',{
    document:{querySelectorAll(selector){
      assert.equal(selector,'link[rel]');
      return declared;
    }},
    location:{href:page}
  });
  assert.equal(scanned.documentUrl,page);
  assert.deepEqual([...scanned.links],[href,null]);
  const h=harness({links:scanned.links});
  await assert.rejects(discoverCurrentPageMarketInstall({
    api:h.api,currentPageTarget:h.target,channel,releases:[release]
  }),{code:'E_DISCOVERY_AMBIGUOUS'});
});

test('R6.2 market layout stylesheet retains the real R5 layout and R6.1 buttons',async()=>{
  const css=await readFile('src/market-site/market.css','utf8');
  assert(!/^\s*undefined\b/.test(css),'R6.1 must not replace the real stylesheet with undefined');
  for(const rule of ['.shell{','.site-header{','.cards{','.detail-heading{',
    '.detail-columns{','@media(max-width:520px)','.app-card .app-install-button{']){
    assert(css.includes(rule),'Missing market layout/CTA rule: '+rule);
  }
});

test('R6.1 market lists real review buttons, fixed-version app pages declare one link',()=>{
  const cards=home([release]);
  assert.match(cards,/data-open-review/);
  assert.match(cards,/安装到浏览器/);
  assert.match(cards,/opendesk\/markdown-workbench/);
  const pinned={kind:'app',marketId:release.id,version:release.version};
  const html=layout({title:'工作台',description:'demo',body:'x',path:'/apps/opendesk/markdown-workbench/',
    channel,origin,installSubject:pinned});
  assert.match(html,/<link rel="opendesk-install" href="http:\/\/127\.0\.0\.1:43132\/install\/opendesk\/markdown-workbench\/versions\/1\.0\.5\/">/);
  assert(!layout({title:'列表',description:'demo',body:'',path:'/',channel,origin}).includes('rel="opendesk-install"'));
  assert(!layout({title:'未启用',description:'demo',body:'',path:'/apps/x/',
    channel:{...channel,enabled:false},origin,installSubject:pinned}).includes('rel="opendesk-install"'));
});

test('R6.1 existing React page owns the discovery UI; no alternate installer exists',async()=>{
  const center=await readFile('src/ui/extension-center.js','utf8');
  const pageUI=await readFile('src/ui/react/tabs/tools.tsx','utf8');
  const main=await readFile('src/ui/react/main.tsx','utf8');
  assert.match(center,/renderDiscovery/);
  assert.match(center,/discoverCurrentPageMarketInstall/);
  assert.match(center,/currentPageTarget\.revalidate\(selected\.target\)/);
  assert.match(center,/fresh\.href!==selected\.href/);
  assert.match(center,/openOfficialReview\(fresh\.release\.toolId,fresh\.release,/);
  const detect=center.slice(center.indexOf('async function detectPageInstall('),center.indexOf('async function reviewDiscoveredPage('));
  assert(detect.indexOf('target=currentPageTarget.capture()')>=0);
  assert(detect.indexOf('target=currentPageTarget.capture()')<
    detect.indexOf('await Promise.all([loadMarketChannel(api),loadOfficialCatalog({api})])'),
    "the user's document must be captured before any asynchronous channel/catalog fetch");
  assert.match(pageUI,/ExtensionDiscovery/);
  assert.match(pageUI,/extension-center-discover/);
  assert.match(main,/renderDiscovery\(next\)/);
  assert(!pageUI.includes('chrome.runtime.sendMessage'));
});


test('Website discovery uses one contextual entry for each eligible scope',async()=>{
  const center=await readFile('src/ui/extension-center.js','utf8');
  const pageUI=await readFile('src/ui/react/tabs/tools.tsx','utf8');
  const toolbar=pageUI.slice(pageUI.indexOf('export function ExtensionToolbar('),
    pageUI.indexOf('export function ExtensionEmpty('));
  assert.match(toolbar,/scope==='smart'&&kind!=='page'&&current\.marketDiscoveryAvailable===true/);
  assert.match(toolbar,/id="extension-center-discovery-shortcut"/);
  assert.match(pageUI,/showWebDiscovery=toolbarModel\?\.scope==='available'/);
  assert.match(pageUI,/toolbarModel\?\.kind!=='page'/);
  assert.match(pageUI,/toolbarModel\?\.marketDiscoveryAvailable===true/);
  assert.match(pageUI,/showEntry=\{showWebDiscovery\}/);
  assert.match(pageUI,/id="extension-center-discover"/);
  assert.match(center,/marketDiscoveryAvailable=channel\?\.enabled===true/);
  assert.match(center,/void readDiscoveryChannel\(\)/);
  assert.match(center,/error\?\.code==='E_DISCOVERY_MISSING'/);
  assert.match(center,/state:'empty'/);
  assert.match(center,/state:'empty',target/);
  assert.match(center,/state:'error',target/);
  const contextual=pageUI.slice(pageUI.indexOf('export function ExtensionDiscovery('),
    pageUI.indexOf('// React owns the complete Extension Center presentation'));
  assert.equal((contextual.match(/id="extension-center-discover"/g)||[]).length,1);
  assert.match(contextual,/const activate=event=>/);
  assert.match(contextual,/aria-disabled=\{pending\|\|undefined\}/);
});


function marketListingClient(){
  const nodes=new Map(),sent=[],storage=new Map(),buttons=[],timers=new Map();
  let timerId=0,clock=Date.now(),fetchCount=0;
  let configuredChannel={schema:'opendesk.market.channel.v1',protocol:'opendesk.market.intent.v1',
    origin,extensionId:'a'.repeat(32),enabled:true,mode:'development'};
  const node=()=>({textContent:'',disabled:false,hidden:false,dataset:{},listeners:{},
    addEventListener(type,fn){this.listeners[type]=fn;}});
  for(const selector of ['#connection-state','#connect-button','#open-review','#handoff-state',
    '#handoff-details','#handoff-code','#app-search','#search-results','#no-results'])
    nodes.set(selector,node());
  nodes.delete('#open-review');
  const addCard=(subject)=>{
    const button=node(),state=node();
    button.dataset.subject=JSON.stringify(subject);
    button.closest=()=>({querySelector:sel=>sel==='[data-handoff-state]'?state:null});
    buttons.push(button);return {button,state,subject};
  };
  const first=addCard({kind:'app',marketId:'opendesk/markdown-workbench',version:'1.0.5'});
  const second=addCard({kind:'app',marketId:'opendesk/quick-notes',version:'1.2.0'});
  const chrome={runtime:{sendMessage(extensionId,message,callback){
    sent.push({extensionId,message,callback});
    // Status reads are read-only; the current client performs them after PROBE.
    // A never-answered read must not freeze this fixture's reconnect tests.
    if(message.action==='GET_APP_STATUS')queueMicrotask(()=>callback({ok:true,
      protocol:'opendesk.market.intent.v1',status:'APP_STATUS',
      currentInstallation:'not-installed',installedVersion:null,enabled:null}));
  }}};
  const window={};
  window.top=window;
  const context={
    vipActivationLanding,vipResumeProof,window,
    document:{querySelector:sel=>nodes.get(sel)||null,
      querySelectorAll:sel=>sel==='[data-open-review]'?buttons:[]},
    chrome,fetch:async()=>{fetchCount++;return {ok:true,json:async()=>({...configuredChannel})};},
    location:{origin},crypto:{randomUUID},
    sessionStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
    setTimeout(fn){const id=++timerId;timers.set(id,fn);return id;},
    clearTimeout(id){timers.delete(id);},JSON,Date:{now:()=>clock},URL
  };
  return {nodes,sent,first,second,context,advance:(millis)=>{clock+=millis;},
    setChannel:changes=>{configuredChannel={...configuredChannel,...changes};},get fetchCount(){return fetchCount;}};
}

test('a result check refreshes the configured browser receiver without replaying installation',async()=>{
  const script=clientScript,h=marketListingClient();
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  runInNewContext(script,h.context,{filename:'src/market-site/client.js'});await tick();
  assert.equal(h.sent.length,0,'browsing has no connection prerequisite');
  const installing=h.first.button.listeners.click();await tick();
  const original=h.sent[0].message.intentId;
  h.context.chrome.runtime.lastError={message:'The message port closed before a response was received.'};
  h.sent[0].callback();delete h.context.chrome.runtime.lastError;await installing;
  assert.match(h.first.state.textContent,/当前结果无法确认/);
  assert.match(h.nodes.get('#handoff-code').textContent,/E_CONNECT/);
  assert.equal(h.first.button.textContent,'安装到浏览器');
  assert.equal(h.nodes.get('#handoff-details').hidden,false);
  h.setChannel({extensionId:'b'.repeat(32)});
  const checking=h.first.button.listeners.click();await tick();
  assert.equal(h.fetchCount,2,'explicit action must fetch fresh configuration');
  assert.equal(h.sent[1].extensionId,'b'.repeat(32),'use only the newly configured receiver');
  assert.deepEqual(h.sent.map(row=>row.message.action),['OPEN_INSTALL_REVIEW','GET_INSTALL_STATUS'],'never replay installation');
  assert.equal(h.sent[1].message.intentId,original);
  h.sent[1].callback({ok:true,protocol:'opendesk.market.intent.v1',status:'INSTALL_STATUS',intentId:original,
    installation:'unknown',progress:null,currentInstallation:'not-installed',installedVersion:null,enabled:null});await checking;
  assert.match(h.first.state.textContent,/结果未知/);
  assert.equal(h.nodes.get('#connection-state').textContent,'');
});

test('R6.2 a disabled refreshed channel cannot fall back to a cached receiver for installation',async()=>{
  const script=clientScript,h=marketListingClient();
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  runInNewContext(script,h.context,{filename:'src/market-site/client.js'});await tick();
  h.setChannel({enabled:false});
  await h.first.button.listeners.click();
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,0,'no install message reaches the stale receiver');
  assert.match(h.first.state.textContent,/尚未启用安装交接/);
});

test('R6.2 development market help explains runtime discovery and sidebar review',()=>{
  const html=helpPage({...channel,discovery:'runtime-v1',extensionId:null});
  assert.match(html,/点击「安装到浏览器」仅向扩展传递选定版本与来源信息/);
  assert.match(html,/在 OpenDesk 侧边栏核对版本、来源和能力后确认/);
  assert.match(html,/发起审阅不表示已安装/);
  assert.match(html,/自动发现同资料中已启用的开发版扩展/);
  assert.match(html,/meta\[name="opendesk"\]/);
  assert.match(html,/opendesk-id/);
  assert.match(html,/网页成功回执仅说明本次事务完成/);
  assert.match(html,/当前安装与使用请在 OpenDesk 侧边栏核对/);
});

test('R6.1 multiple cards use distinct fixed intents; double-click has one in-flight request and retry is idempotent',async()=>{
  const script=clientScript;
  const h=marketListingClient();
  runInNewContext(script,h.context,{filename:'src/market-site/client.js'});
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  await tick();
  assert.equal(h.sent.length,0,'market browsing does not probe the receiver');

  const firstPending=h.first.button.listeners.click();
  await h.first.button.listeners.click();await tick();
  let opens=h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW');
  assert.equal(opens.length,1,'duplicate click did not send a second request');
  assert.equal(opens[0].message.subject.marketId,'opendesk/markdown-workbench');
  opens[0].callback({ok:true,protocol:'opendesk.market.intent.v1',status:'REVIEW_OPENED',
    intentId:opens[0].message.intentId});
  await firstPending;
  assert.equal(h.first.state.textContent,'请在 OpenDesk 侧边栏确认安装。');

  const secondPending=h.second.button.listeners.click();await tick();
  opens=h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW');
  assert.equal(opens.length,2);
  assert.equal(opens[1].message.subject.marketId,'opendesk/quick-notes');
  assert.notEqual(opens[0].message.intentId,opens[1].message.intentId);
  opens[1].callback({ok:true,protocol:'opendesk.market.intent.v1',status:'REVIEW_OPENED',
    intentId:opens[1].message.intentId});
  await secondPending;

  const retry=h.first.button.listeners.click();await tick();
  opens=h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW');
  assert.equal(opens.length,2,'status checks never reopen or resubmit installation');
  const check=h.sent.at(-1);
  assert.equal(check.message.action,'GET_INSTALL_STATUS');
  assert.equal(check.message.intentId,opens[0].message.intentId);
  check.callback({ok:true,protocol:'opendesk.market.intent.v1',status:'INSTALL_STATUS',
    intentId:check.message.intentId,installation:'unknown',progress:null,
    currentInstallation:'not-installed',installedVersion:null,enabled:null});
  await retry;
  assert.match(h.first.state.textContent,/结果未知|核对结果/);
  // Expiration never silently replaces a durable unknown operation. Only an
  // explicit closed/expired reply from the Host permits a new review.
  h.advance(31*60*1000);
  const oldRequest=h.first.button.listeners.click();await tick();
  opens=h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW');
  assert.equal(opens.length,2,'unknown operations must not be replayed');
  const oldCheck=h.sent.at(-1);
  assert.equal(oldCheck.message.action,'GET_INSTALL_STATUS');
  assert.equal(oldCheck.message.intentId,opens[0].message.intentId);
  oldCheck.callback({ok:false,protocol:'opendesk.market.intent.v1',
    error:{code:'E_INTENT_EXPIRED',message:'原审阅记录已过期'}});
  await oldRequest;
  const renewed=h.first.button.listeners.click();await tick();
  opens=h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW');
  assert.equal(opens.length,3);
  assert.notEqual(opens[2].message.intentId,opens[0].message.intentId);
  opens[2].callback({ok:true,protocol:'opendesk.market.intent.v1',status:'REVIEW_OPENED',
    intentId:opens[2].message.intentId});
  await renewed;
});
