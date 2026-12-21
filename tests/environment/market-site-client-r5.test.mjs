// Public-client COMPONENT evidence; fake replies do not prove native installation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {randomUUID,webcrypto} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {appDetail,helpPage,installPage,installPath} from '../../src/market-site/templates.mjs';
import {readMarketInstallStatus} from '../../src/marketplace/status.js';
import {installMarketDiscovery,installMarketRelay,restoreMarketDiscovery,MARKET_RELAY_PROTOCOL} from '../../src/marketplace/market-web-intent.js';
import {MARKET_OPERATIONS_STORE} from '../../src/ui/sidebar-tools/installation.js';
const script=await readFile('src/market-site/client.js','utf8');
// The original component VM is intentionally not an ESM loader. Stub the
// source-bound VIP helper here; its real module has separate direct tests.
const runnable=script.replace(
  "import {vipActivationLanding,vipResumeProof} from './vip-continuation.js';",
  'const vipActivationLanding=()=>null;const vipResumeProof=async()=>null;');
const templates=await readFile('src/market-site/templates.mjs','utf8');
const protocol='opendesk.market.intent.v1',origin='http://127.0.0.1:43132';
const declaration='meta[name="opendesk"]';
const advertisement='head meta[name="opendesk-id"]';
const config={schema:'opendesk.market.channel.v1',mode:'development',protocol,enabled:true,extensionId:'a'.repeat(32),origin};
const app={kind:'app',marketId:'opendesk/markdown-workbench',version:'1.0.1'};
const appPath='/apps/'+app.marketId+'/versions/'+app.version+'/';
function assertQuickLink(h,enabled,href=appPath+'?install=1'){
  assert.equal(h.quickLink.hidden,false);
  assert.equal(h.quickLink.getAttribute('aria-disabled'),enabled?null:'true');
  assert.equal(h.quickLink.getAttribute('href'),enabled?href:null);
  assert.equal(h.quickLink.tabIndex,enabled?0:-1);
}
const key=subject=>'opendesk.market.intent:'+JSON.stringify(subject);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const current=(state='not-installed',extra={})=>({currentInstallation:state,
  installedVersion:state==='not-installed'?null:state==='installed'?app.version:'1.0.0',
  enabled:state==='not-installed'?null:true,...extra});
function client({receiver=true,configuration=config,fetchError=null,subjects=[app],storage=new Map(),
  pageOrigin=origin,pageCrypto={randomUUID},quickInstall=null,reviewPermissions='',fallbackOrigin=null,
  runtimes=[],marker=protocol,subframe=false,throwOnSend=false,sha256='a'.repeat(64),quickLinkAvailable=true,
  connectionRetryAvailable=false,legacyReceiverId=null,pathname=appPath,hash='',withConnectionPanel=false,withSettingsLink=false,navigator}={}){
  const nodes=new Map(),sent=[],posted=[],timers=new Map(),listeners=new Map(),navigations=[];let sequence=0,time=1000000;
  const dom=new JSDOM(withSettingsLink?helpPage():'',{url:pageOrigin+pathname+hash}).window;
  function node(){return {textContent:'',disabled:false,hidden:false,dataset:{},listeners:{},addEventListener(name,fn){this.listeners[name]=fn;}};}
  const connectionRecovery=node(),connectionRetry=node();connectionRecovery.hidden=true;
  for(const name of ['#connection-state','#connect-button','#handoff-state'])nodes.set(name,node());
  if(withConnectionPanel){
    const markup=JSDOM.fragment(installPage(app,'Markdown Workbench'));
    const panel=markup.querySelector('.extension-connection');
    dom.document.body.append(panel);
    for(const selector of ['#extension-connection','#extension-downloads'])nodes.set(selector,panel.querySelector(selector));
  }
  if(withSettingsLink){
    for(const selector of ['#extension-connection','#extension-downloads','[data-open-user-scripts-settings]',
      '[data-user-scripts-settings-status]','[data-user-scripts-settings-address]'])
      nodes.set(selector,dom.document.querySelector(selector));
  }
  const controls=subjects.map(subject=>{
    const button=node(),status=node(),back=node();button.dataset.subject=JSON.stringify(subject);
    button.textContent=subject.kind==='app'?'安装到浏览器':'打开 OpenDesk 安装审阅';
    const reviewNodes={'[data-handoff-state]':status,'[data-return-review]':back};
    button.parentElement={querySelector:selector=>subject.kind==='collection'?(reviewNodes[selector]||null):null};
    if(subject.kind==='collection')return {button,status,back};
    const quickLink=quickLinkAvailable?dom.document.createElement('a'):null;
    if(quickLink)quickLink.setAttribute('href',appPath+'?install=1');
    const quickStatus=node(),checkQuick=node(),openQuick=node();
    for(const control of [status,back,quickStatus,checkQuick,openQuick])control.hidden=true;
    const row={id:subject.marketId,toolId:subject.marketId.split('/').at(-1),version:subject.version,title:'App',summary:'Example'};
    const options={release:{...subject,packagePath:'/releases/test.json',sha256},quickInstallAvailable:quickLinkAvailable};
    const markup=JSDOM.fragment(pathname===installPath(subject)?installPage(subject,row.title,options):appDetail(row,{...options,current:row}));
    const download=markup.querySelector('[data-package-download]'),importHelp=markup.querySelector('[data-package-import-help]');
    const install={dataset:{sha256,reviewPermissions},querySelector:selector=>({
      ...reviewNodes,'#handoff-state':status,'[data-quick-install]':quickLink,'[data-market-link-status]':quickStatus,
      '[data-check-quick-install]':checkQuick,'[data-open-quick-install]':openQuick,
      '[data-package-download]':download,'[data-package-import-help]':importHelp,
      '[data-connection-recovery]':connectionRetryAvailable?connectionRecovery:null})[selector]||null};
    for(const target of [button,status,quickStatus])target.closest=selector=>selector==='[data-app-install]'?install:null;
    return {button,status,back,install,quickLink,quickStatus,checkQuick,openQuick,download,importHelp};
  });
  const {button:reviewControls,status,quickLink,quickStatus,checkQuick,openQuick}=controls[0],recovery=node();
  nodes.set('#open-review',reviewControls);
  nodes.set('#handoff-state',status);
  recovery.hidden=true;
  nodes.set('[data-install-review-controls]',reviewControls);
  if(fallbackOrigin)nodes.set('meta[name="opendesk-dev-market-fallback"]',{content:fallbackOrigin});
  const window={addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},
    removeEventListener(name,fn){listeners.get(name)?.delete(fn);},
    dispatchEvent(event){for(const fn of listeners.get(event.type)||[])fn(event);},
    location:dom.location,document:dom.document,MutationObserver:dom.MutationObserver,
    postMessage(...args){posted.push(args);}};
  window.top=subframe?{}:window;
  if(configuration?.discovery){
    const meta=dom.document.createElement('meta');meta.name='opendesk';meta.content=marker;
    dom.document.head.append(meta);nodes.set(declaration,meta);
  }
  if(legacyReceiverId){
    const meta=dom.document.createElement('meta');meta.name='opendesk-market-receiver';meta.content=legacyReceiverId;
    dom.document.head.append(meta);
  }
  for(const runtime of runtimes)installMarketDiscovery(runtime.policy||{mode:'development',enabled:true,origin:runtime.origin||configuration?.origin||null},window,runtime);
  const chrome={runtime:{...(receiver?{sendMessage(id,message,callback){
    if(throwOnSend)throw Error('transport unavailable');
    sent.push({id,message,callback});}}:{})}};
  runInNewContext(runnable,{document:{querySelector:selector=>nodes.get(selector)||null,
    querySelectorAll:selector=>selector==='[data-connection-retry]'?(connectionRetryAvailable?[connectionRetry]:[]):
      selector==='[data-open-review]'?controls.map(row=>row.button):
      selector==='[data-market-link]'?controls.flatMap(row=>row.install?[row.install]:[]):dom.document.querySelectorAll(selector)},chrome,window,navigator,
    addEventListener:window.addEventListener,Event,CustomEvent:dom.CustomEvent,
    fetch:async()=>{if(fetchError)throw fetchError;return {ok:true,json:async()=>configuration};},
    location:{href:pageOrigin+pathname+(quickInstall||'')+hash,origin:pageOrigin,protocol:new URL(pageOrigin).protocol,pathname,search:quickInstall||'',hash,
      replace:url=>navigations.push(url),reload:()=>navigations.push(pathname+(quickInstall||''))},crypto:pageCrypto,
    sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    setTimeout:(fn,delay)=>{const id=++sequence;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),URL,JSON,
    Date:class extends Date{static now(){return time;}}},
  {filename:'src/market-site/client.js'});
  const answer=(request,response,error=null)=>{
    assert.ok(request,'expected an external request');request.answered=true;
    if(error)chrome.runtime.lastError={message:error};request.callback(response);delete chrome.runtime.lastError;
  };
  const reply=(request,extra={})=>answer(request,{ok:true,protocol,
    ...({PROBE:{status:'CONNECTED'},
      GET_INSTALL_STATUS:{status:'INSTALL_STATUS',intentId:request.message.intentId,installation:'unknown',progress:null,...current()},
      OPEN_INSTALL_REVIEW:{status:'REVIEW_OPENED',intentId:request.message.intentId}}[request.message.action]),...extra});
  return {window,recovery,connectionRecovery,connectionRetry,nodes,sent,posted,timers,listeners,storage,controls,answer,reply,reviewControls,quickLink,quickStatus,checkQuick,openQuick,navigations,
    advance:milliseconds=>time+=milliseconds,
    act:(index=0)=>controls[index].button.listeners.click(),back:(index=0)=>controls[index].back.listeners.click(),
    emit:name=>Promise.all([...(listeners.get(name)||[])].map(fn=>fn())),
    expire(only){for(const [id,timer] of [...timers])if(only===undefined||timer.delay===only){timers.delete(id);timer.fn();}}};
}
const lanOrigin='http://192.168.28.244:43136';
const devDiscoveryPolicy={mode:'development',enabled:true,origin:null};
const dynamic={...config,mode:'development',origin:lanOrigin,extensionId:null,discovery:'runtime-v1'};
const lanClient=options=>client({configuration:dynamic,pageOrigin:lanOrigin,quickInstall:'?install=1',...options});
async function settleDiscovery(h){await tick();h.expire();await tick();}
test('a late declaration publishes one meta per runtime and removing it withdraws the output',async()=>{
  const id='d'.repeat(32);
  for(const [origin,top,marker,expected] of [[lanOrigin,true,protocol,[id]],
    ['http://example.com:43136',true,protocol,[]],[lanOrigin,false,protocol,[]],[lanOrigin,true,'wrong',[]]]){
    const dom=new JSDOM('',{url:origin}).window;
    const {document,location,MutationObserver}=dom;
    const page={document,location,MutationObserver,addEventListener:dom.addEventListener.bind(dom)};
    page.top=top?page:{};
    const seen=()=>[...document.querySelectorAll(advertisement)].map(node=>node.content);
    installMarketDiscovery(devDiscoveryPolicy,page,{id});
    installMarketDiscovery(devDiscoveryPolicy,page,{id});
    assert.deepEqual(seen(),[]);
    const meta=document.createElement('meta');meta.name='opendesk';meta.content=marker;
    document.head.append(meta);
    await tick();
    assert.deepEqual(seen(),expected);
    assert.equal(document.querySelector(declaration),meta);
    meta.remove();await tick();assert.deepEqual(seen(),[]);
    dom.close();
  }
});
test('startup discovery restores active top documents across approved dev origins and injects page-relay',async()=>{
  const url=lanOrigin+'/apps/',loopback='http://localhost:43136/apps/',publicHttp='http://example.com:43136/';
  const frames=[],injected=[];
  const api={tabs:{query:async filter=>{
    assert.deepEqual(filter,{url:'http://*/*'});
    return [{id:1,url:publicHttp},{id:2,url,incognito:true},{id:3,url,discarded:true},{id:-1,url},{id:4},
      ...[5,6,7,8,9,10,11,12].map(id=>({id,url:id===12?loopback:url}))];
  }},webNavigation:{getFrame:async({tabId,frameId})=>{
    frames.push([tabId,frameId]);
    if(tabId===5)return null;
    if(tabId===6)throw Error('tab closed');
    return {url:tabId===7?publicHttp:tabId===12?loopback:url,parentFrameId:tabId===8?1:-1,
      documentLifecycle:tabId===9?'cached':'active',documentId:tabId===10?null:'doc-'+tabId};
  }},scripting:{executeScript:async options=>{injected.push(options);}}};
  await restoreMarketDiscovery(api,devDiscoveryPolicy);
  assert.deepEqual(frames,[5,6,7,8,9,10,11,12].map(id=>[id,0]));
  assert.deepEqual(injected,[
    {target:{tabId:11,documentIds:['doc-11']},world:'ISOLATED',files:['agents/page-relay.js']},
    {target:{tabId:12,documentIds:['doc-12']},world:'ISOLATED',files:['agents/page-relay.js']}
  ]);
});
test('a restored Chrome profile handles late navigation without injecting into a replacement document',async()=>{
  const url=lanOrigin+'/apps/',tabId=3,documentId='current';
  const navigation={tabId,url,frameId:0,documentId,documentLifecycle:'active'};
  const calls=[],api={tabs:{get:async id=>({id,url})},
    webNavigation:{getFrame:async()=>({...navigation,parentFrameId:-1})},
    scripting:{executeScript:async options=>calls.push(options.target)}};
  for(const change of [{frameId:1},{documentLifecycle:'prerender'},{documentId:'previous'},
    {url:'http://example.com:43136/apps/'},{documentId:null}]){
    await restoreMarketDiscovery(api,devDiscoveryPolicy,{...navigation,...change});
  }
  assert.deepEqual(calls,[]);
  await restoreMarketDiscovery(api,devDiscoveryPolicy,navigation);
  assert.deepEqual(calls,[{tabId,documentIds:[documentId]}]);
});
test('a late relay publishes its ID via MutationObserver immediately without blind 2.2s delay',async()=>{
  const h=lanClient(),id='c'.repeat(32);await tick();
  assert.equal(h.sent.length,0);
  installMarketDiscovery(devDiscoveryPolicy,h.window,{id});
  await tick();
  assert.ok([...h.timers.values()].every(timer=>timer.delay<=50),'settles via brief coexistence window without 2200ms blind sleep');
  h.expire(50);await tick();
  assert.deepEqual(h.sent.map(r=>[r.id,r.message.action]),[[id,'PROBE']]);
  h.reply(h.sent[0]);await tick();
  assert.deepEqual(h.sent.map(r=>r.message.action),['PROBE','INSTALL_BUNDLED_APP']);
  assert.equal(h.listeners.has('opendesk.market.receiver.v1'),false);
});
test('the installation guide chooses a matching store or gives platform-specific switch steps',async()=>{
  const chrome='https://chromewebstore.google.com/detail/graydove/nclbdhaenlgemeljnnieohoaneebplod?hl=zh-CN';
  const edge='https://microsoftedge.microsoft.com/addons/detail/graydove/lpgmanacgbblpmapdlbefkbbphblahpl?hl=zh-CN&gl=US';
  const windowsChrome='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/144.0.0.0 Safari/537.36';
  const macChrome='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/144.0.0.0 Safari/537.36';
  const windows=/请在 Microsoft Edge 中打开/;
  const desktop=/请在 Google Chrome 中打开/;
  const mobile=/请在电脑上继续/;
  const unknown=/请使用桌面版浏览器/;
  for(const [navigator,store,steps,downloadChoices=[]] of [
    [{userAgent:windowsChrome},chrome,/回到此标签页刷新/],
    [{userAgent:macChrome},chrome,/回到此标签页刷新/],
    [{userAgent:windowsChrome+' Edg/144.0.0.0'},edge,/回到此标签页刷新/],
    [{userAgentData:{platform:'macOS',brands:[{brand:'Microsoft Edge'}],mobile:false}},edge,/回到此标签页刷新/],
    [{userAgentData:{platform:'Linux',brands:[{brand:'Google Chrome'}],mobile:false}},chrome,/回到此标签页刷新/],
    [{userAgent:'Mozilla/5.0 (Windows NT 10.0) Firefox/145.0'},null,windows,['edge','chrome']],
    [{userAgent:'Example/1.0 (Windows NT 10.0)',userAgentData:{platform:''}},null,windows,['edge','chrome']],
    [{userAgent:windowsChrome+' OPR/116.0'},null,windows,['edge','chrome']],
    [{userAgent:windowsChrome,userAgentData:{platform:'Windows',brands:[{brand:'Chromium'}]}},null,windows,['edge','chrome']],
    [{userAgent:macChrome,brave:{isBrave(){}}},null,desktop,['chrome']],
    [{userAgent:'Mozilla/5.0 (Macintosh) Version/18.0 Safari/605.1.15'},null,desktop,['chrome']],
    [{userAgent:'Mozilla/5.0 (X11; Linux x86_64) Firefox/145.0'},null,desktop,['chrome']],
    [{userAgent:'Mozilla/5.0 (Android) Chrome/144.0.0.0 Mobile'},null,mobile,['edge','chrome']],
    [{userAgentData:{platform:'Windows',mobile:true}},null,mobile,['edge','chrome']],
    [{userAgent:'Mozilla/5.0 (Macintosh) Version/18.0 Safari/605.1.15',maxTouchPoints:5},null,mobile,['edge','chrome']],
    [{userAgent:'Example/1.0 Chrome/144.0.0.0 Safari/537.36'},null,unknown,['edge','chrome']]
  ]){
    const h=lanClient({quickInstall:'?install=',withConnectionPanel:true,navigator,receiver:false});
    await settleDiscovery(h);
    const downloads=h.nodes.get('#extension-downloads');
    assert.equal(downloads.hidden,false);
    assert.deepEqual([...downloads.querySelectorAll('[data-extension-store]:not([hidden])')].map(link=>link.href),store?[store]:[]);
    assert.match(downloads.querySelector('[data-extension-steps]').textContent,steps);
    assert.equal(downloads.querySelector('[data-copy-market-url]').hidden,Boolean(store));
    assert.equal(downloads.querySelector('[data-browser-downloads]').hidden,Boolean(store));
    if(!store){
      assert.equal(downloads.querySelector('[data-browser-downloads]').open,false);
      const choices=[...downloads.querySelectorAll('[data-browser-download]:not([hidden])')];
      const urls={edge:'https://www.microsoft.com/edge/download',chrome:'https://www.google.cn/chrome/'};
      assert.deepEqual(choices.map(link=>link.href),downloadChoices.map(key=>urls[key]));
    }
    assert.equal(h.sent.length,0);
    assert.equal(h.storage.size,0);
  }
});
test('copy uses the complete current address and offers selectable text if the clipboard is unavailable or denied',async()=>{
  const copied=[];
  const clipboardCases=[{writeText:async url=>copied.push(url)},undefined,{writeText:async()=>{throw Error('denied');}}];
  const query='?install=&from=shared%20link&lang=zh-CN',hash='#preview';
  const original=lanOrigin+appPath+query+hash;
  for(const [index,clipboard] of clipboardCases.entries()){
    const h=lanClient({quickInstall:query,hash,withConnectionPanel:true,receiver:false,
      navigator:{userAgent:'Mozilla/5.0 (Windows NT 10.0) Firefox/145.0',clipboard}});
    await settleDiscovery(h);
    const downloads=h.nodes.get('#extension-downloads');
    downloads.querySelector('[data-copy-market-url]').click();
    await tick();
    const address=downloads.querySelector('[data-market-url]');
    const feedback=downloads.querySelector('[data-copy-market-status]');
    assert.equal(address.hidden,index===0);
    if(index===0)assert.match(feedback.textContent,/网址已复制/);
    else{
      assert.match(feedback.textContent,/手动复制/);
      assert.equal(address.value,original);
      assert.equal(address.ownerDocument.activeElement,address);
      assert.equal(address.selectionStart,0);
      assert.equal(address.selectionEnd,original.length);
    }
    assert.deepEqual(h.sent,[]);
    assert.deepEqual(h.navigations,[]);
  }
  assert.deepEqual(copied,[original]);
});
test('a normal fixed-version page only shows a connected state after a valid probe',async()=>{
  const h=lanClient({quickInstall:'?install=',withConnectionPanel:true,runtimes:[{id:'c'.repeat(32)}]});
  await settleDiscovery(h);
  const status=h.nodes.get('#extension-connection');
  assert.equal(status.dataset.state,'checking');
  assert.deepEqual(h.sent.map(row=>row.message.action),['PROBE']);
  h.reply(h.sent[0]);await tick();
  assert.equal(status.textContent,'GrayDove 已安装');
  assert.equal(h.nodes.get('#extension-downloads').hidden,true);
  assert.equal(h.storage.size,0);
});
test('settings advertises the exact Chrome URL and opens the matched receiver only after activation',async()=>{
  const id='c'.repeat(32),requests=[];
  const h=lanClient({runtimes:[{id}],receiver:false,withSettingsLink:true,pathname:'/how-to-install/',hash:'#user-scripts',quickInstall:''});
  const link=h.nodes.get('[data-open-user-scripts-settings]');
  const status=h.nodes.get('[data-user-scripts-settings-status]');
  const guide=h.window.document.querySelector('#user-scripts');
  const steps=guide.querySelectorAll(':scope > ol > li');
  assert.equal(h.window.document.querySelector('#lan-companion'),null);
  assert.ok(steps[0].contains(h.nodes.get('#extension-downloads')));
  assert.ok(steps[1].contains(link));
  h.window.navigator={userActivation:{isActive:true}};
  installMarketRelay(devDiscoveryPolicy,h.window,{id,sendMessage({payload},callback){requests.push({payload,callback});}});
  assert.equal(link.tagName,'A');
  assert.equal(link.hasAttribute('href'),false);
  assert.equal(link.hidden,true);
  assert.equal(status.getAttribute('role'),'status');
  await settleDiscovery(h);
  assert.doesNotMatch(guide.textContent,/GrayDove 已安装/);
  requests[0].callback({ok:true,protocol,status:'CONNECTED',canOpenExtensionSettings:true});await tick();
  assert.deepEqual(requests.map(row=>row.payload.action),['PROBE']);
  assert.equal(guide.querySelector('#extension-connection').textContent,'GrayDove 已安装');
  assert.equal(h.nodes.get('#extension-downloads').hidden,true);
  assert.equal(link.hidden,false);
  assert.equal(link.getAttribute('href'),'chrome://extensions/?id='+id);
  link.click();link.click();await tick();
  assert.deepEqual(requests.map(row=>row.payload.action),['PROBE','OPEN_EXTENSION_SETTINGS']);
  assert.deepEqual(Object.keys(requests[1].payload).sort(),['action','protocol']);
  assert.match(status.textContent,/正在打开/);
  requests[1].callback({ok:true,protocol,status:'SETTINGS_OPENED'});await tick();
  assert.match(status.textContent,/已在新标签页打开/);
  h.window.navigator.userActivation.isActive=false;
  link.click();await tick();
  assert.equal(requests.length,2,'synthetic activation cannot open a tab');
  assert.equal(link.hidden,true);
  assert.match(status.textContent,/地址栏/);
});
test('settings clears the installed status and shortcut if the extension disappears before the click',async()=>{
  const h=lanClient({runtimes:[{id:'c'.repeat(32)}],withSettingsLink:true,pathname:'/how-to-install/',quickInstall:''});
  await settleDiscovery(h);
  h.reply(h.sent[0],{canOpenExtensionSettings:true});await tick();
  const link=h.nodes.get('[data-open-user-scripts-settings]');
  assert.equal(link.hidden,false);
  h.window.document.querySelector(advertisement).remove();
  link.click();await tick();
  assert.deepEqual(h.sent.map(row=>row.message.action),['PROBE']);
  assert.equal(link.hasAttribute('href'),false);
  assert.equal(link.hidden,true);
  assert.match(h.nodes.get('#extension-connection').textContent,/未检测到 GrayDove/);
  assert.equal(h.nodes.get('#extension-downloads').hidden,false);
});
test('settings shows the exact address for an older receiver and no address when ambiguous or missing',async()=>{
  const id='c'.repeat(32);
  for(const [runtimes,message,expected] of [[[],/未检测到 GrayDove/,null],[[{id:'b'.repeat(32)},{id}],/多份 GrayDove/,null],
    [[{id}],/当前版本.*地址栏/,'chrome://extensions/?id='+id]]){
    const h=lanClient({runtimes,withSettingsLink:true,pathname:'/how-to-install/',quickInstall:''});
    await settleDiscovery(h);
    if(expected){h.reply(h.sent[0]);await tick();}
    const status=h.nodes.get('[data-user-scripts-settings-status]');
    const link=h.nodes.get('[data-open-user-scripts-settings]');
    const address=h.nodes.get('[data-user-scripts-settings-address]');
    assert.match(expected?status.textContent:h.nodes.get('#extension-connection').textContent,message);
    assert.equal(h.nodes.get('#extension-downloads').hidden,runtimes.length!==0);
    if(!expected)assert.equal(status.textContent,'');
    assert.equal(link.hidden,true);
    assert.equal(link.hasAttribute('href'),false);
    assert.equal(address.hidden,!expected);
    assert.equal(address.querySelector('code').textContent,expected||'');
    assert.match(h.window.document.querySelector('[data-user-scripts-settings]').textContent,/GrayDove → 详情/);
    assert.deepEqual(h.sent.map(row=>row.message.action),expected?['PROBE']:[]);
  }
});
test('missing receiver on quick-install offers GrayDove and review without showing package downloads',async()=>{
  const h=lanClient({receiver:false,withConnectionPanel:true});await tick();h.expire();await tick();
  assert.equal(h.reviewControls.hidden,false);
  assertPackageFallback(h,false);
  assert.match(h.nodes.get('#extension-connection').textContent,/未检测到 GrayDove/);
  assert.equal(h.nodes.get('#extension-downloads').hidden,false);
  assert.equal(h.storage.size,0);assert.equal(h.sent.length,0);
});
test('a fixed quick-install page offers a connection retry and reloads the original fixed link',async()=>{
  const h=lanClient({connectionRetryAvailable:true,receiver:false,quickInstall:'?install=1&open=0'});await settleDiscovery(h);
  assert.equal(h.connectionRecovery.hidden,false);
  assert.match(h.quickStatus.textContent,/当前窗口未连接到 OpenDesk Browser（GrayDove）/);
  assertQuickLink(h,true,appPath+'?install=1&open=0');
  assert.equal(h.openQuick.hidden,true);
  assertPackageFallback(h,false);
  h.connectionRetry.listeners.click();
  assert.deepEqual(h.navigations,[h.quickLink.getAttribute('href')]);
  assert.equal(h.storage.size,0);assert.equal(h.sent.length,0);
});
test('only the canonical opendesk-id meta can select a receiver',async()=>{
  const legacyReceiverId='d'.repeat(32);
  const ordinary=lanClient({legacyReceiverId});await settleDiscovery(ordinary);
  assert.equal(ordinary.sent.length,0);
  assert.match(ordinary.quickStatus.textContent,/当前窗口未连接/);
  const id='c'.repeat(32);
  const canonical=lanClient({legacyReceiverId,runtimes:[{id}]});await settleDiscovery(canonical);
  assert.deepEqual(canonical.sent.map(row=>[row.id,row.message.action]),[[id,'PROBE']]);
  canonical.reply(canonical.sent[0]);await tick();
  assert.equal(canonical.sent[1].message.action,'INSTALL_BUNDLED_APP');
});
test('a missing receiver preserves the original pending quick install without offering a replacement',async()=>{
  const pending=JSON.stringify({receiver:'d'.repeat(32),sha256:'a'.repeat(64)});
  const storage=new Map([['opendesk.market.quick.v1:'+appPath,pending]]);
  const h=lanClient({connectionRetryAvailable:true,receiver:false,storage,withConnectionPanel:true});await settleDiscovery(h);
  assert.match(h.quickStatus.textContent,/恢复原 GrayDove/);
  assert.equal(h.nodes.get('#extension-downloads').hidden,true);
  assert.equal(h.connectionRecovery.hidden,true);
  assert.equal(h.reviewControls.disabled,true);
  assertQuickLink(h,false);
  assertPackageFallback(h,false);
  assert.equal(storage.get('opendesk.market.quick.v1:'+appPath),pending);
  assert.equal(h.sent.length,0);
});
test('a second advertisement during the probe blocks installation and is never sent a transaction',async()=>{
  const h=lanClient({runtimes:[{id:'b'.repeat(32)}],withConnectionPanel:true});await settleDiscovery(h);
  installMarketDiscovery(devDiscoveryPolicy,h.window,{id:'c'.repeat(32)});
  h.reply(h.sent[0]);await tick();
  assert.deepEqual(h.sent.map(r=>r.message.action),['PROBE']);
  assert.match(h.nodes.get('#extension-connection').textContent,/检测到多份 GrayDove/);
  assert.equal(h.nodes.get('#extension-downloads').hidden,true);
  assert.equal(h.storage.size,0);
});
test('dynamic runtime-v1 routes install to the discovered extension and shows a confirmed connection',async()=>{
  for(const id of ['c'.repeat(32),'d'.repeat(32)]){
    const h=lanClient({runtimes:[{id}],withConnectionPanel:true});await settleDiscovery(h);
    assert.deepEqual(h.sent.map(r=>r.message.action),['PROBE']);
    h.reply(h.sent[0]);await tick();
    assert.equal(h.listeners.has('opendesk.market.receiver.v1'),false);
    assert.deepEqual(h.sent.map(r=>[r.id,r.message.action]),[[id,'PROBE'],[id,'INSTALL_BUNDLED_APP']]);
    h.reply(h.sent[1],{status:'INSTALLED'});await tick();assert.equal(h.quickStatus.dataset.state,'success');
    assert.equal(h.nodes.get('#extension-connection').textContent,'GrayDove 已安装');
    assert.equal(h.nodes.get('#extension-downloads').hidden,true);
    assert.equal(h.posted.length,0);
  }
});
test('discovery refuses absent/invalid IDs, wrong marker, subframes, unapproved origin and multiple copies before sending',async()=>{
  const one={id:'b'.repeat(32)};
  for(const options of [{runtimes:[]},{runtimes:[{id:'invalid'}]},{pageOrigin:'http://example.com:43136'},
    {marker:'unknown'},{subframe:true},{runtimes:[one,{id:'c'.repeat(32)}]}]){
    const h=lanClient({runtimes:[one],...options});await tick();h.expire();await tick();assert.equal(h.sent.length,0);
    assert.equal(h.quickStatus.dataset.state,'error');
  }
});
test('isolated CustomEvent bridge relays targetExtensionId-scoped market requests with one-time replay guard',async()=>{
  const id='c'.repeat(32),other='d'.repeat(32);
  const relayed=[];
  const dom=new JSDOM('',{url:lanOrigin}).window;
  const marker=dom.document.createElement('meta');marker.name='opendesk';marker.content=protocol;
  dom.document.head.append(marker);
  const listeners=new Map();
  const page={
    document:dom.document,location:dom.location,MutationObserver:dom.MutationObserver,CustomEvent:dom.CustomEvent,
    addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},
    dispatchEvent(event){for(const fn of listeners.get(event.type)||[])fn(event);},
    crypto:{randomUUID}
  };
  page.top=page;
  const acks=[],responses=[];
  page.addEventListener('opendesk.market.bridge.ack.v1',e=>acks.push(JSON.parse(e.detail)));
  page.addEventListener('opendesk.market.bridge.response.v1',e=>responses.push(JSON.parse(e.detail)));
  installMarketRelay(devDiscoveryPolicy,page,{id,sendMessage(env,cb){
    relayed.push(env);cb({ok:true,protocol,status:'CONNECTED'});
  }});
  const reqId=randomUUID();
  page.dispatchEvent(new dom.CustomEvent('opendesk.market.bridge.request.v1',{detail:JSON.stringify({
    protocol:'opendesk.market.bridge.request.v1',targetExtensionId:other,requestId:reqId,message:{protocol,action:'PROBE'}})}));
  assert.equal(acks.length,0);assert.equal(relayed.length,0);
  page.dispatchEvent(new dom.CustomEvent('opendesk.market.bridge.request.v1',{detail:JSON.stringify({
    protocol:'opendesk.market.bridge.request.v1',targetExtensionId:id,requestId:'not-uuid',message:{protocol,action:'PROBE'}})}));
  page.dispatchEvent(new dom.CustomEvent('opendesk.market.bridge.request.v1',{detail:JSON.stringify({
    protocol:'opendesk.market.bridge.request.v1',targetExtensionId:id,requestId:reqId,message:{protocol,action:'DROP_ALL'}})}));
  assert.equal(acks.length,0);assert.equal(relayed.length,0);
  const valid=JSON.stringify({protocol:'opendesk.market.bridge.request.v1',targetExtensionId:id,requestId:reqId,
    message:{protocol,action:'PROBE'}});
  page.dispatchEvent(new dom.CustomEvent('opendesk.market.bridge.request.v1',{detail:valid}));
  page.dispatchEvent(new dom.CustomEvent('opendesk.market.bridge.request.v1',{detail:valid}));
  await tick();
  assert.equal(acks.length,1);assert.equal(acks[0].requestId,reqId);
  assert.equal(relayed.length,1);assert.equal(relayed[0].protocol,MARKET_RELAY_PROTOCOL);
  assert.equal(responses.length,1);assert.equal(responses[0].response.status,'CONNECTED');
  dom.close();
});
test('a lost quick-install reply survives refresh and only the same receiver and digest can check it',async()=>{
  const storage=new Map(),runtimes=[{id:'c'.repeat(32)}];
  const start=async options=>{
    const h=lanClient({storage,runtimes,...options});await settleDiscovery(h);h.reply(h.sent[0]);await tick();return h;
  };
  const first=await start();assert.equal(first.sent[1].message.action,'INSTALL_BUNDLED_APP');
  assertQuickLink(first,false);
  assert.equal(storage.size,1);first.expire();await tick();
  assertQuickLink(first,false);
  assertPackageFallback(first,false);
  for(const options of [{runtimes:[{id:'b'.repeat(32)}]},{sha256:'b'.repeat(64)}]){
    const changed=await start(options);assert.deepEqual(changed.sent.map(r=>r.message.action),['PROBE']);
    assert.match(changed.quickStatus.textContent,/暂停快装/);assert.equal(storage.size,1);
    assertQuickLink(changed,false);
    assert.equal(changed.reviewControls.disabled,true);
  }
  const restored=await start();assert.equal(restored.sent[1].message.action,'CHECK_BUNDLED_INSTALL');
  assertQuickLink(restored,false);
  restored.reply(restored.sent[1],{status:'INSTALL_OUTCOME_UNKNOWN'});await tick();
  assert.equal(storage.size,1);assert.equal(restored.checkQuick.hidden,false);
  assertQuickLink(restored,false);
  assertPackageFallback(restored,false);
  const final=await start();assert.equal(final.sent[1].message.action,'CHECK_BUNDLED_INSTALL');
  final.reply(final.sent[1],{status:'INSTALLED'});await tick();assert.equal(storage.size,0);
  assert.equal(final.quickStatus.dataset.state,'success');
  assertQuickLink(final,false);
});
test('probe errors cannot trigger a fallback write or claim an unknown installation',async()=>{
  for(const fault of ['sync','malformed','port','timeout']){
    const h=lanClient({runtimes:[{id:'b'.repeat(32)}],throwOnSend:fault==='sync'});await settleDiscovery(h);
    if(fault==='malformed')h.reply(h.sent[0],{status:'INSTALLED'});
    if(fault==='port')h.answer(h.sent[0],undefined,'Port closed.');
    if(fault==='timeout')h.expire();
    await tick();assert.match(h.quickStatus.textContent,/尚未发起/);assert.equal(h.checkQuick.hidden,true);
    assert.equal(h.storage.size,0);assert.ok(h.sent.every(r=>r.message.action==='PROBE'));
  }
});
test('a pending review cannot be queried or reopened on a newly discovered extension',async()=>{
  const storage=new Map(),first=lanClient({storage,quickInstall:null,runtimes:[{id:'c'.repeat(32)}]});
  const action=first.act();await settleDiscovery(first);first.reply(first.sent[0]);await tick();first.reply(first.sent[1]);await action;
  const saved=storage.get(key(app));assert.equal(JSON.parse(saved).receiver,'c'.repeat(32));
  const next=lanClient({storage,quickInstall:null,runtimes:[{id:'e'.repeat(32)}]});
  await settleDiscovery(next);next.reply(next.sent[0]);await tick();
  const back=next.back();await settleDiscovery(next);next.reply(next.sent[1]);await back;
  assert.equal(storage.get(key(app)),saved);assert.match(next.controls[0].status.textContent,/另一份 GrayDove/);
  assert.deepEqual(next.sent.map(r=>r.message.action),['PROBE','PROBE']);
});
test('a private HTTP page can request review without the secure-context randomUUID API',async()=>{
  const pageOrigin='http://192.168.28.244:43134';
  const h=client({pageOrigin,configuration:{...config,origin:pageOrigin},
    pageCrypto:{getRandomValues:bytes=>webcrypto.getRandomValues(bytes)}});
  await ready(h);
  const request=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  assert.match(request.message.intentId,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(JSON.parse(h.storage.get(key(app))).id,request.message.intentId);
});
async function ready(h){
  // Complete connection probes and original transaction receipt recovery only.
  for(let turn=0;turn<64;turn++){
    await tick();
    for(const req of h.sent.filter(row=>!row.answered)){
      assert.ok(['PROBE','GET_INSTALL_STATUS'].includes(req.message.action));
      h.reply(req);
    }
  }
}
async function respond(h,promise,action,extra={}){
  await tick();const req=h.sent.at(-1);assert.equal(req.message.action,action);h.reply(req,extra);await promise;return req;
}
function whitelist(h){
  for(const {message,id} of h.sent){
    assert.equal(id,config.extensionId);assert.equal(message.protocol,protocol);
    const fields=message.action==='PROBE'?['protocol','action']:
      ['protocol','action','intentId','subject'];
    assert.deepEqual(Object.keys(message).sort(),fields.sort());
    assert.ok(['PROBE','GET_INSTALL_STATUS','OPEN_INSTALL_REVIEW'].includes(message.action));
  }
  assert.equal(h.posted.length,0,'no page REVIEW/PREPARE/COMMIT channel');
}
function assertPackageFallback(h,visible){
  const {download,importHelp}=h.controls[0];
  assert.equal(download.hidden,!visible,'package download icon visibility');
  assert.equal(importHelp.hidden,!visible,'manual import help visibility');
}
test('all apps request external review only; another click queries and explicit return reuses the intent',async()=>{
  const h=client();await ready(h);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  assert.deepEqual(JSON.parse(JSON.stringify(first.message.subject)),app);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  assert.equal(h.controls[0].status.textContent,'请在 OpenDesk 侧边栏确认安装。');
  assert.equal(h.controls[0].back.hidden,false);
  await respond(h,h.act(),'GET_INSTALL_STATUS');
  assert.match(h.controls[0].status.textContent,/结果未知/);
  const back=await respond(h,h.back(),'OPEN_INSTALL_REVIEW');
  assert.equal(back.message.intentId,first.message.intentId);
  assert.deepEqual(JSON.parse(h.storage.get(key(app))).subject,app);
  whitelist(h);
});
test('unknown timeout persists before sending, then primary click only queries',async()=>{
  const h=client();await ready(h);const action=h.act();await tick();const first=h.sent.at(-1);
  assert.equal(first.message.action,'OPEN_INSTALL_REVIEW');
  assert.equal(JSON.parse(h.storage.get(key(app))).id,first.message.intentId);
  h.expire();await action;
  assert.equal(h.controls[0].status.dataset.state,'error');
  assert.equal(h.controls[0].back.hidden,false);
  const query=await respond(h,h.act(),'GET_INSTALL_STATUS');assert.equal(query.message.intentId,first.message.intentId);
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,1);
  whitelist(h);
});
test('app details show the fixed package only with download=1, including after a connection failure',async()=>{
  for(const [query,visible] of [['',false],['?download=0',false],['?download=1',true],['?from=list&download=1',true]]){
    const h=client({receiver:false,quickInstall:query,quickLinkAvailable:false});
    const {download}=h.controls[0];
    assert.equal(download.hidden,!visible,query);
    assert.equal(download.getAttribute('href'),'/releases/test.json');
    assert.equal(h.sent.length,0);
    await h.act();
    assertPackageFallback(h,visible);
    assert.equal(h.controls[0].status.textContent.includes('手动导入'),visible);
  }
});
test('a direct package download on the standalone install page remains visible during review',async()=>{
  const h=client({pathname:installPath(app),quickLinkAvailable:false});await ready(h);
  const {download,importHelp}=h.controls[0];
  assert.equal(download.hidden,false);
  await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  await respond(h,h.act(),'GET_INSTALL_STATUS');
  assert.equal(download.hidden,false);
  assert.equal(importHelp.hidden,true);
});
test('refresh, focus and pageshow only recover the fixed session intent without a connection step',async()=>{
  const h=client();await ready(h);const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  const restored=client({storage:h.storage});await ready(restored);
  assert.equal(restored.sent.find(row=>row.message.action==='GET_INSTALL_STATUS').message.intentId,first.message.intentId);
  for(const event of ['focus','pageshow']){
    restored.advance(16000);
    const before=restored.sent.length;restored.emit(event);await ready(restored);
    assert.deepEqual(restored.sent.slice(before).map(row=>row.message.action),['GET_INSTALL_STATUS']);
  }
  assert.ok(restored.sent.every(row=>row.message.action==='GET_INSTALL_STATUS'));
  assert.match(restored.controls[0].status.textContent,/结果未知/);whitelist(restored);
});
test('cancellation clears session and a later explicit install creates a new intent',async()=>{
  const h=client();await ready(h);const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  assertQuickLink(h,false);
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'cancelled'});
  assert.equal(h.storage.has(key(app)),false);assert.equal(h.controls[0].back.hidden,true);
  assertQuickLink(h,true);
  assertPackageFallback(h,false);
  assert.match(h.controls[0].status.textContent,/已取消/);
  const second=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');assert.notEqual(first.message.intentId,second.message.intentId);
  whitelist(h);
});
test('only a verified manual failure reveals package fallback on the standalone install page',async()=>{
  const h=client({pathname:installPath(app)});await ready(h);
  assertQuickLink(h,true);
  assertPackageFallback(h,false);
  const original=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  assertQuickLink(h,false);
  assertPackageFallback(h,false);
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'unknown'});
  assertQuickLink(h,false);
  assertPackageFallback(h,false);
  const verified=await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'failed'});
  assert.equal(verified.message.intentId,original.message.intentId);
  assert.equal(h.storage.has(key(app)),false);
  assertQuickLink(h,true);
  assertPackageFallback(h,true);
  assert.match(h.controls[0].status.textContent,/安装失败.*下载.*手动导入/);
  whitelist(h);
});
test('browsing needs no receiver, probe or connection state; only install sends a request',async()=>{
  const subjects=Array.from({length:13},(_,index)=>({...app,marketId:'opendesk/card-'+String.fromCharCode(97+index)}));
  const h=client({subjects});await ready(h);
  assert.deepEqual(h.sent,[]);
  for(const event of ['focus','pageshow']){
    h.advance(16000);h.emit(event);await ready(h);
    assert.deepEqual(h.sent,[]);
  }
  const absent=client({receiver:false});await ready(absent);
  assert.equal(absent.controls[0].status.textContent,'');
  assert.equal(absent.nodes.get('#connection-state').textContent,'');
  assert.equal(h.nodes.get('#connection-state').textContent,'');
  assert.ok(h.controls.every(row=>row.button.textContent==='安装到浏览器'));
  await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  assert.match(script,/GET_APP_STATUS/);
   assert.match(script,/OPEN_INSTALLED_APP/);
   assert.equal(h.sent.some(row=>['GET_APP_STATUS','OPEN_INSTALLED_APP'].includes(row.message.action)),false,
     'existing non-VIP market subjects retain the original review-only behavior');
  whitelist(h);
});

test('an older installed release in an unknown handoff does not change public CTA',async()=>{
  const h=client();await ready(h);
  await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'unknown',...current('update-available')});
  assert.match(h.controls[0].status.textContent,/安装结果未知/);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  assert.notEqual(h.controls[0].status.dataset.state,'success');
  assert.equal(h.sent.some(row=>row.message.action==='OPEN_INSTALLED_APP'),false);
  whitelist(h);
});

test('installing uses public copy and only matching installed operation result reports success',async()=>{
  const h=client();await ready(h);await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'installing',progress:'committing'});
  assert.match(h.controls[0].status.textContent,/正在安装/);
  assert.doesNotMatch(h.controls[0].status.textContent,/committing/);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'installed',...current('installed')});
  assert.equal(h.controls[0].status.dataset.state,'success');assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  assert.equal(h.storage.has(key(app)),false,'successful receipt does not become a session installed cache');
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,1);
  whitelist(h);
});
test('malformed or mismatched status replies never turn unknown operation into success',async()=>{
  for(const bad of [{protocol:'unknown.v0'},{intentId:randomUUID()},{installation:'success'},
    {installation:'installed',...current()},{installation:'installed',...current('different-version')},
    {currentInstallation:'yes'},{installedVersion:42},{enabled:'true'},{progress:{text:'done'}},{handoff:'approved'},{handoff:null}]){
    const h=client();await ready(h);await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
    const action=h.act();await tick();h.reply(h.sent.at(-1),bad);await action;
    assert.equal(h.controls[0].status.dataset.state,'error');assert.equal(h.controls[0].button.textContent,'安装到浏览器');
    assert.equal(h.controls[0].back.hidden,false);whitelist(h);
  }
});
test('successful review handoff never exposes a generic connection success state',async()=>{
  const h=client();await ready(h);await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  assert.equal(h.nodes.get('#connection-state').textContent,'');
  assert.equal(h.controls[0].status.textContent,'请在 OpenDesk 侧边栏确认安装。');whitelist(h);
});
test('fixed releases have independent session intents and messages carry only their own subject',async()=>{
  const other={...app,version:'1.0.2'},h=client({subjects:[app,other]});await ready(h);
  const first=await respond(h,h.act(0),'OPEN_INSTALL_REVIEW');
  const second=await respond(h,h.act(1),'OPEN_INSTALL_REVIEW');
  assert.notEqual(first.message.intentId,second.message.intentId);
  assert.deepEqual(JSON.parse(JSON.stringify(second.message.subject)),other);assert.equal(h.storage.size,2);whitelist(h);
});
test('tampered cross-subject session record is ignored',async()=>{
  const storage=new Map([[key(app),JSON.stringify({id:randomUUID(),subject:{...app,version:'9.0.0'}})]]);
  const h=client({storage});await ready(h);
  assert.equal(h.sent.some(row=>row.message.action==='GET_INSTALL_STATUS'),false);
  await respond(h,h.act(),'OPEN_INSTALL_REVIEW');whitelist(h);
});
test('collection retains external review and read-only status recovery',async()=>{
  const subject={kind:'collection',collectionId:'reading-kit',revision:2},h=client({subjects:[subject]});await ready(h);
  const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'review'});
  const back=await respond(h,h.back(),'OPEN_INSTALL_REVIEW');assert.equal(back.message.intentId,first.message.intentId);
  assert.equal(h.sent.some(row=>row.message.action==='GET_APP_STATUS'),false);whitelist(h);
});
test('missing receiver and channel errors never claim installation or send fallback page messages',async()=>{
  const absent=client({receiver:false});await tick();
  assertPackageFallback(absent,false);
  await absent.act();
  assertPackageFallback(absent,false);
  assert.match(absent.controls[0].status.textContent,/OpenDesk Browser.*扩展/);assert.equal(absent.sent.length,0);
  assert.match(absent.controls[0].status.textContent,/Chrome|浏览器/);
  assert.equal(absent.storage.has(key(app)),false);
  assert.equal(absent.controls[0].button.textContent,'安装到浏览器');
  for(const options of [{fetchError:new TypeError('Failed to fetch')},{configuration:null},
    {configuration:{...config,origin:'http://127.0.0.1:43133'}},{configuration:{...config,enabled:false}}]){
    const h=client(options);await tick();await h.act();assert.equal(h.sent.length,0);assert.equal(h.posted.length,0);
    assert.equal(h.controls[0].status.dataset.state,'error');assert.doesNotMatch(h.controls[0].status.textContent,/TypeError|SyntaxError/);
  }
});
test('a definite missing receiver allows a new click after the browser pairing is restored',async()=>{
  const pageOrigin='http://192.168.28.244:43134';
  const h=client({pageOrigin,configuration:{...config,mode:'development',origin:pageOrigin}});
  const firstClick=h.act();await tick();
  const firstRequest=h.sent.at(-1);
  h.answer(firstRequest,undefined,'Could not establish connection. Receiving end does not exist.');
  await firstClick;
  assert.match(h.controls[0].status.textContent,/当前窗口未连接到 OpenDesk Browser（GrayDove）/);
  assert.equal(h.storage.has(key(app)),false);
  assert.equal(h.controls[0].back.hidden,true);
  const secondRequest=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  assert.notEqual(secondRequest.message.intentId,firstRequest.message.intentId);
});
test('a closed message port keeps the original review intent and queries it on the next click',async()=>{
  const h=client();
  const click=h.act();await tick();
  const first=h.sent.at(-1);
  h.answer(first,undefined,'The message port closed before a response was received.');
  await click;
  assert.match(h.controls[0].status.textContent,/当前结果无法确认/);
  assert.equal(JSON.parse(h.storage.get(key(app))).id,first.message.intentId);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  const next=await respond(h,h.act(),'GET_INSTALL_STATUS');
  assert.equal(next.message.intentId,first.message.intentId);
});
test('backend recovered intent replaces the proposed ID for session, queries, return and refresh',async()=>{
  const h=client();await ready(h);const recovered=randomUUID();
  const proposed=await respond(h,h.act(),'OPEN_INSTALL_REVIEW',{intentId:recovered});
  assert.notEqual(proposed.message.intentId,recovered);
  assert.equal(JSON.parse(h.storage.get(key(app))).id,recovered);
  const query=await respond(h,h.act(),'GET_INSTALL_STATUS');assert.equal(query.message.intentId,recovered);
  const back=await respond(h,h.back(),'OPEN_INSTALL_REVIEW',{intentId:recovered});assert.equal(back.message.intentId,recovered);
  const restored=client({storage:h.storage});await ready(restored);
  assert.equal(restored.sent.find(row=>row.message.action==='GET_INSTALL_STATUS').message.intentId,recovered);
  whitelist(h);whitelist(restored);
});
test('legacy fixed-key session intent remains queryable after expiry without silently replacing it',async()=>{
  const id=randomUUID(),storage=new Map([[key(app),JSON.stringify({id,expiresAt:1})]]);
  const h=client({storage});await ready(h);
  assert.equal(h.sent.find(row=>row.message.action==='GET_INSTALL_STATUS').message.intentId,id);
  const query=await respond(h,h.act(),'GET_INSTALL_STATUS');assert.equal(query.message.intentId,id);
  assert.equal(h.sent.some(row=>row.message.action==='OPEN_INSTALL_REVIEW'),false);whitelist(h);
});
test('an explicitly ended unknown handoff permits only a later user initiated review',async()=>{
  const h=client();await ready(h);const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'unknown',handoffClosed:true});
  assert.equal(h.storage.has(key(app)),false);assert.equal(h.controls[0].back.hidden,true);
  assert.equal(h.controls[0].status.textContent,'上次安装结果未知，可重新发起安装。');
  assert.notEqual(h.controls[0].status.dataset.state,'success');
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,1);
  const second=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');assert.notEqual(first.message.intentId,second.message.intentId);
  whitelist(h);
});

test('unread successful receipt followed by uninstall and refresh clears only the old transaction, without replay',async()=>{
  const h=client();await ready(h);const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  const operationId=randomUUID(),sha256='a'.repeat(64);
  // The original journal acknowledged success; the package and provenance have since been removed.
  const stored={[MARKET_OPERATIONS_STORE]:{[operationId]:{state:'succeeded',toolId:'markdown-workbench',
    marketId:app.marketId,version:app.version,sha256}}};
  const receipt=await readMarketInstallStatus({storage:{local:{get:async()=>stored}}},
    {subject:app,operationId,sha256,consumedAt:1,settledAt:2,closureReason:'journal-terminal'});
  const restored=client({storage:h.storage});await tick();
  const query=restored.sent.at(-1);assert.equal(query.message.action,'GET_INSTALL_STATUS');
  assert.equal(query.message.intentId,first.message.intentId);restored.reply(query,receipt);await tick();
  assert.equal(restored.storage.has(key(app)),false);
  assert.equal(restored.controls[0].button.textContent,'安装到浏览器');
  assert.equal(restored.controls[0].back.hidden,true);
  assert.equal(restored.controls[0].status.textContent,'应用已移除，可重新安装。');
  assert.notEqual(restored.controls[0].status.dataset.state,'success');
  const before=restored.sent.length;restored.emit('focus');restored.emit('pageshow');await ready(restored);
  assert.equal(restored.sent.length,before,'terminal receipt recovery stops querying without automatic review');
  const second=await respond(restored,restored.act(),'OPEN_INSTALL_REVIEW');
  assert.notEqual(second.message.intentId,first.message.intentId);
  whitelist(h);whitelist(restored);
});
test('an expired unsubmitted request clears the session without claiming its result or automatically retrying',async()=>{
  const h=client();await ready(h);const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  const checking=h.act();await tick();
  h.answer(h.sent.at(-1),{ok:false,protocol,error:{code:'E_INTENT_EXPIRED',
    message:'原文档已更换，未提交审阅失效；请在下一次显式点击安装时新建审阅。'}});await checking;
  assert.equal(h.storage.has(key(app)),false);assert.equal(h.controls[0].back.hidden,true);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  assert.equal(h.controls[0].status.textContent,'安装请求已过期，请重新点击安装按钮。');
  assert.notEqual(h.controls[0].status.dataset.state,'success');
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,1);
  const second=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');assert.notEqual(first.message.intentId,second.message.intentId);
  whitelist(h);
});
test('existing installation never converts an unresolved receipt into success or an open action',async()=>{
  const h=client();await ready(h);await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'unknown',...current('installed')});
  assert.match(h.controls[0].status.textContent,/安装结果未知/);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  assert.notEqual(h.controls[0].status.dataset.state,'success');
  assert.equal(h.sent.some(row=>row.message.action==='OPEN_INSTALLED_APP'),false);
  whitelist(h);
});
test('malformed external review receipt cannot erase the queryable proposed intent',async()=>{
  for(const bad of [{intentId:undefined},{intentId:'not-an-intent'},{status:'INSTALLED'},{protocol:'unknown.v0'},{ok:1}]){
    const h=client();await ready(h);const action=h.act();await tick();const request=h.sent.at(-1);h.reply(request,bad);await action;
    assert.equal(h.controls[0].status.dataset.state,'error');
    assert.equal(JSON.parse(h.storage.get(key(app))).id,request.message.intentId);
    await respond(h,h.act(),'GET_INSTALL_STATUS');whitelist(h);
  }
});
test('successful transaction receipt is cleared on return and never restored as current installed state',async()=>{
  for(const event of ['focus','pageshow']){
    const h=client();await ready(h);await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
    await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'installed',...current('installed')});
    assert.equal(h.controls[0].status.textContent,'本次安装成功。请在 OpenDesk 侧边栏打开应用。');
    assert.equal(h.storage.has(key(app)),false);
    assert.equal(h.controls[0].button.textContent,'安装到浏览器');
    const before=h.sent.length;
    h.emit(event);await ready(h);
    assert.equal(h.sent.length,before);
    assert.equal(h.controls[0].status.hidden,true);
    assert.equal(h.controls[0].status.textContent,'');
    assert.notEqual(h.controls[0].status.dataset.state,'success');
    const restored=client({storage:h.storage});await ready(restored);
    assert.equal(restored.controls[0].button.textContent,'安装到浏览器');
    assert.doesNotMatch(restored.controls[0].status.textContent,/安装成功|已安装/);
    assert.deepEqual(restored.sent,[]);
    whitelist(h);whitelist(restored);
  }
});

test('legacy terminal receipts are discarded without querying or claiming current installation',async()=>{
  for(const installation of ['installed','cancelled','failed']){
    const storage=new Map([[key(app),JSON.stringify({id:randomUUID(),subject:app,installation})]]);
    const h=client({storage});await ready(h);
    assert.deepEqual(h.sent,[]);
    assert.equal(storage.has(key(app)),false);
    assert.equal(h.controls[0].button.textContent,'安装到浏览器');
    assert.doesNotMatch(h.controls[0].status.textContent,/成功|已安装/);whitelist(h);
  }
});

test('double clicks and return events during review handoff cannot duplicate the request',async()=>{
  const h=client();await ready(h);
  const first=h.act(),second=h.act(),back=h.back();await tick();
  assert.equal(h.controls[0].button.disabled,true);assert.equal(h.controls[0].back.disabled,true);
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  h.emit('focus');h.emit('pageshow');await tick();
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,1);
  assert.equal(h.sent.filter(row=>row.message.action==='GET_INSTALL_STATUS').length,0);
  h.reply(h.sent.at(-1));await Promise.all([first,second,back]);
  assert.equal(h.controls[0].button.disabled,false);assert.equal(h.controls[0].back.disabled,false);
  whitelist(h);
});

test('automatic pending reads are bounded while explicit result queries still work',async()=>{
  const subjects=Array.from({length:13},(_,index)=>({...app,marketId:'opendesk/card-'+String.fromCharCode(97+index)}));
  const storage=new Map(subjects.map(subject=>[key(subject),JSON.stringify({id:randomUUID(),subject})]));
  const h=client({subjects,storage});await ready(h);
  for(let index=0;index<3;index++){h.advance(16000);h.emit('focus');await ready(h);}
  assert.equal(h.sent.filter(row=>row.message.action==='GET_INSTALL_STATUS').length,24);
  await respond(h,h.act(),'GET_INSTALL_STATUS');assert.equal(h.sent.at(-1).message.action,'GET_INSTALL_STATUS');whitelist(h);
});

test('app review handoffs accept opened, required and pending panel receipts without claiming approval or installation',async()=>{
  const feedback={REVIEW_OPENED:'请在 OpenDesk 侧边栏确认安装。',
    PANEL_REQUIRED:'请点击 OpenDesk 工具栏图标，在侧边栏确认安装。',REVIEW_PENDING:'正在打开 OpenDesk 侧边栏…'};
  for(const status of ['REVIEW_OPENED','PANEL_REQUIRED','REVIEW_PENDING']){
    const h=client();await ready(h);const recovered=randomUUID();
    await respond(h,h.act(),'OPEN_INSTALL_REVIEW',{status,intentId:recovered});
    assert.equal(JSON.parse(h.storage.get(key(app))).id,recovered);
    assert.equal(h.controls[0].status.dataset.state,'pending');
    assert.equal(h.controls[0].button.textContent,'安装到浏览器');
    assert.equal(h.controls[0].status.textContent,feedback[status]);
    const query=await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'review',handoff:'panel-required'});
    assert.equal(query.message.intentId,recovered);
    assert.equal(h.controls[0].status.textContent,feedback.PANEL_REQUIRED);
    assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,1);
    const back=await respond(h,h.back(),'OPEN_INSTALL_REVIEW',{status});
    assert.equal(back.message.intentId,recovered);whitelist(h);
  }
});
test('restored panel handoff status only queries the original intent and keeps unknown results truthful',async()=>{
  for(const installation of ['review','unknown'])for(const handoff of ['panel-required','panel-open']){
    const id=randomUUID(),storage=new Map([[key(app),JSON.stringify({id,subject:app})]]),h=client({storage});
    await tick();
    const query=h.sent.at(-1);assert.equal(query.message.action,'GET_INSTALL_STATUS');
    assert.equal(query.message.intentId,id);h.reply(query,{installation,handoff});await tick();
    assert.equal(h.controls[0].button.textContent,'安装到浏览器');
    if(handoff==='panel-required')assert.match(h.controls[0].status.textContent,/点击 OpenDesk 工具栏图标/);
    if(installation==='unknown')assert.match(h.controls[0].status.textContent,/安装结果未知/);
    else assert.match(h.controls[0].status.textContent,/在.*侧边栏确认安装/);
    assert.equal(h.controls[0].status.dataset.state,'pending');
    h.advance(16000);h.emit('focus');await ready(h);
    await respond(h,h.act(),'GET_INSTALL_STATUS',{installation,handoff});
    assert.ok(h.sent.every(row=>['PROBE','GET_INSTALL_STATUS'].includes(row.message.action)));
    assert.equal(JSON.parse(storage.get(key(app))).id,id);whitelist(h);
  }
});
test('collection rejects app-only required and pending panel receipts and retains the same queryable intent',async()=>{
  for(const status of ['PANEL_REQUIRED','REVIEW_PENDING']){
  const subject={kind:'collection',collectionId:'reading-kit',revision:2},h=client({subjects:[subject]});await ready(h);
  const request=await respond(h,h.act(),'OPEN_INSTALL_REVIEW',{status});
  assert.equal(h.controls[0].status.dataset.state,'error');
  const query=await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'review'});
  assert.equal(query.message.intentId,request.message.intentId);
  assert.match(h.controls[0].status.textContent,/OpenDesk 审阅页/);
  assert.doesNotMatch(h.controls[0].status.textContent,/侧边栏安装面板|工具栏/);whitelist(h);
  }
});

test('pending receipt survives refresh with backend status lacking handoff and never reopens automatically',async()=>{
  const h=client();await ready(h);
  const request=await respond(h,h.act(),'OPEN_INSTALL_REVIEW',{status:'REVIEW_PENDING'});
  assert.equal(h.controls[0].status.dataset.state,'pending');
  assert.doesNotMatch(h.controls[0].status.textContent,/已打开/);
  const restored=client({storage:h.storage});await ready(restored);
  const query=restored.sent.find(row=>row.message.action==='GET_INSTALL_STATUS');
  assert.equal(query.message.intentId,request.message.intentId);
  await respond(restored,restored.act(),'GET_INSTALL_STATUS',{installation:'review'});
  assert.equal(restored.controls[0].status.textContent,'请在 OpenDesk 侧边栏确认安装。');
  assert.doesNotMatch(restored.controls[0].status.textContent,/已打开/);
  assert.equal(restored.controls[0].status.dataset.state,'pending');
  restored.advance(16000);restored.emit('focus');await ready(restored);
  assert.ok(restored.sent.every(row=>['PROBE','GET_INSTALL_STATUS'].includes(row.message.action)));
  const back=await respond(restored,restored.back(),'OPEN_INSTALL_REVIEW',{status:'REVIEW_PENDING'});
  assert.equal(back.message.intentId,request.message.intentId);
  assert.equal(restored.controls[0].status.textContent,'正在打开 OpenDesk 侧边栏…');
  whitelist(h);whitelist(restored);
});

test('original receipts never project installed, disabled or other-version state onto public CTA',async()=>{
  for(const state of ['installed','update-available','different-version'])for(const enabled of [true,false]){
    const h=client();await ready(h);await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
    await respond(h,h.act(),'GET_INSTALL_STATUS',{installation:'unknown',...current(state,{enabled})});
    assert.equal(h.controls[0].button.textContent,'安装到浏览器');
    assert.match(h.controls[0].status.textContent,/安装结果未知/);
    assert.notEqual(h.controls[0].status.dataset.state,'success');whitelist(h);
  }
});

test('receiver disconnect preserves the original uncertain intent and never resubmits it',async()=>{
  const h=client();await ready(h);const first=await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
  const checking=h.act();await tick();
  h.answer(h.sent.at(-1),undefined,'Could not establish connection. Receiving end does not exist.');await checking;
  assert.equal(h.controls[0].button.textContent,'安装到浏览器');
  assert.equal(JSON.parse(h.storage.get(key(app))).id,first.message.intentId);
  assertPackageFallback(h,false);
  assert.match(h.controls[0].status.textContent,/OpenDesk Browser.*扩展/);
  assert.equal(h.nodes.get('#connection-state').textContent,'');
  const query=await respond(h,h.act(),'GET_INSTALL_STATUS');
  assert.equal(query.message.intentId,first.message.intentId);
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,1);
  whitelist(h);
});

test('public templates direct app use to Side Panel and describe only original transaction recovery',()=>{
  assert.doesNotMatch(templates,/data-open-installed|或「更新」/);
  assert.match(templates,/安装后[^。]*侧边栏[^。]*打开/);
  assert.match(templates,/仅恢复未结束的原事务回执/);
});

test('fixed app markup groups the review controls with initially hidden package fallback links',()=>{
  const packagePath='/packages/markdown-workbench-1.0.1.opendesk-tool.json';
  const html=installPage(app,'Markdown Workbench',{
    release:{...app,packagePath,sha256:'a'.repeat(64)},quickInstallAvailable:true});
  const document=JSDOM.fragment(html);
  const review=document.querySelector('#open-review[data-install-review-controls]');
  const install=review?.closest('[data-app-install]');
  assert.ok(install);
  for(const selector of ['#handoff-state','[data-return-review]','[data-quick-install]',
    '[data-market-link-status]','[data-check-quick-install]','[data-open-quick-install]']){
    assert.ok(install.querySelector(selector),selector);
  }
  const icon=install.querySelector('a[data-package-download][hidden]');
  assert.equal(icon?.getAttribute('href'),packagePath);
  assert.ok(icon.querySelector('svg'));
  assert.equal(install.querySelector('a[data-package-import-help][hidden]')?.getAttribute('href'),'/how-to-install/#import-package');
  assert.equal(install.querySelector('[data-connection-recovery][hidden] [data-connection-retry]')?.textContent,'重新连接并重试');
  const unpackedInstructions=/GrayDove-LAN-Quick|chrome:\/\/extensions|开发者模式|加载已解压/;
  assert.doesNotMatch(html,unpackedInstructions);
  const help=helpPage();
  assert.doesNotMatch(help,/opendesk-id|安装诊断信息/);
  assert.match(help,/id="import-package"><h2>手动导入应用包/);
  assert.doesNotMatch(help,unpackedInstructions);
});

test('market public install chain does not require native desktop messaging',async()=>{
  const [external,install,distribution]=await Promise.all([
    readFile('src/marketplace/external.js','utf8'),readFile('src/marketplace/install.js','utf8'),
    readFile('src/marketplace/distribution.js','utf8')]);
  for(const src of [script,external,install,distribution]){
    assert.doesNotMatch(src,/chrome\.runtime\.(?:connectNative|sendNativeMessage)\s*\(/);
    assert.doesNotMatch(src,/nativeMessaging|127\.0\.0\.1:43132\/desktop/);
  }
});

test('automatic install keeps both entries visible and inactive through completion',async()=>{
  const h=client({quickInstall:'?install=1'});await tick();
  const label=h.reviewControls.textContent;
  assert.equal(h.reviewControls.hidden,false);
  assert.equal(h.reviewControls.disabled,true);
  assert.equal(h.nodes.get('#handoff-state').hidden,true);
  assert.equal(h.quickStatus.dataset.state,'pending');
  assert.equal(h.quickStatus.textContent,'正在安装…');
  assertQuickLink(h,false);
  const request=h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP');
  assert.ok(request);
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,0);
  h.answer(request,{ok:true,protocol,status:'INSTALLED',presentation:'PANEL_REQUIRED'});await tick();
  assert.equal(h.reviewControls.hidden,false);
  assert.equal(h.reviewControls.disabled,true);
  assert.equal(h.reviewControls.textContent,label);
  assert.equal(h.quickStatus.dataset.state,'success');
  assert.equal(h.quickStatus.textContent,'安装完成。');
  assert.equal(h.openQuick.hidden,false);
  assertQuickLink(h,false);
  assert.equal(h.checkQuick.hidden,true);
});

test('automatic install preserves uncertain outcomes and restores review only for definite rejection',async()=>{
  for(const [code,uncertain] of [['E_CONNECT_TIMEOUT',true],['E_PROTOCOL',true],['E_REVIEW_REQUIRED',false]]){
    const h=client({quickInstall:'?install=1',fallbackOrigin:'http://127.0.0.1:49366'});await tick();
    h.answer(h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP'),
      {ok:false,protocol,error:{code,message:'Test outcome'}});await tick();
    assert.equal(h.reviewControls.hidden,false);
    assert.equal(h.reviewControls.disabled,uncertain);
    assertQuickLink(h,false);
    assert.equal(h.checkQuick.hidden,!uncertain);
    assert.equal(h.quickStatus.dataset.state,'error');
    assertPackageFallback(h,false);
    assert.deepEqual(h.navigations,[]);
    assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,0);
  }
  const preflight=client({quickInstall:'?install=1',configuration:{...config,protocol:'unrecognized'}});
  await tick();
  assert.equal(preflight.sent.length,0);
  assert.equal(preflight.reviewControls.hidden,false);
  assert.equal(preflight.reviewControls.disabled,false);
  assertQuickLink(preflight,true);
  assertPackageFallback(preflight,false);
});

test('an explicit pinned quick route uses the check control even without an automatic install anchor',async()=>{
  const h=client({quickInstall:'?install=1',quickLinkAvailable:false});await tick();
  const request=h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP');
  assert.deepEqual(JSON.parse(JSON.stringify(request?.message??null)),{
    protocol,action:'INSTALL_BUNDLED_APP',sha256:'a'.repeat(64)});
  h.reply(request,{status:'INSTALLED'});await tick();
  assert.equal(h.quickStatus.dataset.state,'success');

  const other=client({quickInstall:'?install=1',pathname:'/collections/reading-kit/'});await ready(other);
  assert.deepEqual(other.sent,[]);
});

test('an explicit pinned quick route recovers a pending manual intent without starting another install',async()=>{
  const manual=client();await ready(manual);
  const request=await respond(manual,manual.act(),'OPEN_INSTALL_REVIEW');
  const quick=client({quickInstall:'?install=1',storage:manual.storage});await tick();
  assert.deepEqual(quick.sent.map(row=>row.message.action),['GET_INSTALL_STATUS']);
  assert.equal(quick.sent[0].message.intentId,request.message.intentId);
  quick.reply(quick.sent[0],{installation:'review'});await tick();
  assert.equal(quick.reviewControls.hidden,false);
  assert.equal(quick.controls[0].back.hidden,false);
  assertQuickLink(quick,false);
  assertPackageFallback(quick,false);
  await respond(quick,quick.act(),'GET_INSTALL_STATUS',{installation:'cancelled'});
  assert.equal(quick.storage.has(key(app)),false);
  assertQuickLink(quick,true);
  assert.deepEqual(quick.sent.map(row=>row.message.action),['GET_INSTALL_STATUS','GET_INSTALL_STATUS']);
  assertPackageFallback(quick,false);
  whitelist(quick);
});

test('quick install allows time for the receipt and reports success after checking',async()=>{
  const h=client({quickInstall:'?install=1'});await tick();
  const request=h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP');
  const timeout=[...h.timers.values()].find(timer=>timer.delay===15000);
  assert.ok(request&&timeout);
  timeout.fn();await tick();
  assert.equal(h.checkQuick.hidden,false);
  assert.equal(h.quickStatus.dataset.state,'error');
  const checking=h.checkQuick.listeners.click({isTrusted:true});await tick();
  h.answer(h.sent.find(row=>row.message.action==='CHECK_BUNDLED_INSTALL'),{ok:true,protocol,status:'INSTALLED'});
  await checking;
  assert.equal(h.quickStatus.dataset.state,'success');
  assert.equal(h.sent.filter(row=>row.message.action==='INSTALL_BUNDLED_APP').length,1);
});

test('a check confirming no install restores the automatic install link without sending again',async()=>{
  const h=client({quickInstall:'?install=1'});await tick();
  h.expire(15000);await tick();
  assertQuickLink(h,false);
  const check=h.checkQuick.listeners.click({isTrusted:true});await tick();
  h.reply(h.sent.at(-1),{status:'INSTALL_NOT_CONFIRMED'});await check;
  assertQuickLink(h,true);
  assert.equal(h.checkQuick.hidden,true);
  assert.deepEqual(h.sent.map(row=>row.message.action),['INSTALL_BUNDLED_APP','CHECK_BUNDLED_INSTALL']);
});

test('the configured loopback alternate receives the same fixed release only after a definite missing receiver',async()=>{
  const fallbackOrigin='http://127.0.0.1:49366';
  for(const receiver of [false,true]){
    const h=client({receiver,quickInstall:'?install=1&open=0',fallbackOrigin});await tick();
    if(receiver){
      h.answer(h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP'),undefined,
        'Could not establish connection. Receiving end does not exist.');
      await tick();
    }
    assert.deepEqual(h.navigations,[fallbackOrigin+'/apps/'+app.marketId+'/versions/'+app.version+'/?install=1&open=0']);
    assert.equal(h.reviewControls.hidden,false);
    assert.equal(h.reviewControls.disabled,true);
  }
  for(const options of [{configuration:{...config,mode:'production'}},{fallbackOrigin:origin},
    {fallbackOrigin:'https://example.com'},{quickInstall:''}]){
    const h=client({receiver:false,quickInstall:'?install=1',fallbackOrigin,...options});await tick();
    assert.deepEqual(h.navigations,[]);
  }
});

test('quick install accepts explicit open modes and reports a confirmed native panel',async()=>{
  for(const open of [0,1]){
    const h=client({quickInstall:'?install=1&open='+open});await tick();
    h.answer(h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP'),
      {ok:true,protocol,status:'INSTALLED',...(open?{presentation:'APP_OPENED'}:{})});await tick();
    assert.equal(h.quickStatus.dataset.state,'success');
    assert.equal(h.quickStatus.textContent.includes('已在 OpenDesk 侧边栏打开'),open===1);
    assert.equal(h.openQuick.hidden,open===1);
  }
});

test('installed quick link uses a trusted click to open the pinned app without another installation',async()=>{
  const h=client({quickInstall:'?install=1'});await tick();
  h.answer(h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP'),
    {ok:true,protocol,status:'ALREADY_INSTALLED',presentation:'PANEL_REQUIRED'});await tick();
  await h.openQuick.listeners.click({isTrusted:false});
  assert.equal(h.sent.some(row=>row.message.action==='OPEN_INSTALLED_APP'),false);
  const clicked=h.openQuick.listeners.click({isTrusted:true});
  const request=h.sent.at(-1);
  assert.equal(request.message.action,'OPEN_INSTALLED_APP');
  assert.deepEqual(JSON.parse(JSON.stringify(request.message.subject)),app);
  h.answer(request,{ok:true,protocol,status:'APP_OPENED'});await clicked;
  assert.equal(h.sent.filter(row=>row.message.action==='INSTALL_BUNDLED_APP').length,1);
  assert.match(h.quickStatus.textContent,/应用已安装.*已在 OpenDesk 侧边栏打开/);
  assert.equal(h.openQuick.hidden,true);
});

test('a plain fixed-version detail keeps review visible and never sends an automatic install',async()=>{
  const h=client({quickInstall:''});await ready(h);
  assert.equal(h.reviewControls.hidden,false);
  assert.equal(h.sent.filter(row=>row.message.action==='INSTALL_BUNDLED_APP').length,0);
  await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
});

test('a permission rejection explains the selected package capabilities and keeps review actionable',async()=>{
  const h=client({quickInstall:'?install=1',reviewPermissions:'全部书签管理、当前页元信息'});await tick();
  h.answer(h.sent.find(row=>row.message.action==='INSTALL_BUNDLED_APP'),
    {ok:false,protocol,error:{code:'E_REVIEW_REQUIRED',message:'此版本需要权限审核。'}});await tick();
  assert.equal(h.reviewControls.hidden,false);
  assert.equal(h.controls[0].button.disabled,false);
  assert.match(h.quickStatus.textContent,/此版本需要权限审核.*全部书签管理、当前页元信息/);
  assert.equal(h.sent.filter(row=>row.message.action==='OPEN_INSTALL_REVIEW').length,0);
  await respond(h,h.act(),'OPEN_INSTALL_REVIEW');
});
