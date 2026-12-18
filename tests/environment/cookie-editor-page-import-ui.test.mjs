import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';
import * as React from 'react';
import {createSidebarToolsView} from '../../src/ui/sidebar-tools-view.js';
import {createSidebarTools} from '../../src/ui/sidebar-tools.js';
import {SIDEBAR_TOOL_STORE} from '../../src/ui/sidebar-tools/package.js';
import {MARKET_PROVENANCE_STORE} from '../../src/ui/sidebar-tools/installation.js';

// Compile the real import graph; hand-replaced data: imports drift when shared
// controls acquire dependencies. Keep React/DOM identical to the test renderer.
const require=createRequire(import.meta.url);
let compiled;
try {
  compiled=await build({stdin:{contents:`
    export {ToolHost} from './src/ui/react/tabs/tool-host.tsx';
`,
    resolveDir:new URL('../../',import.meta.url).pathname},
    bundle:true,write:false,format:'esm',platform:'node',jsx:'transform',
    plugins:[{name:'tool-host-test-imports',setup(builder){
      builder.onResolve({filter:/^react(?:-dom)?(?:$|\/)/},({path})=>({
        path:pathToFileURL(require.resolve(path)).href,external:true}));
      builder.onLoad({filter:/\.css$/},async({path})=>({
        contents:'export default '+JSON.stringify(await readFile(path,'utf8')),loader:'js'}));
    }}]});
} finally {stop();}
const {ToolHost}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const nextTick = () => new Promise(resolve => setImmediate(resolve));


import {sidebarToolPackageHash} from '../../src/ui/sidebar-tools/package.js';
import {BROWSER_MENU_GRANTS_STORE} from '../../src/framework/sdk/browser-contract.js';
import {TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {createPanelToolIntent} from '../../src/ui/sidebar-tools/panel-tool-intent.js';
import {COOKIE_PAGE_IMPORT_ENTRY,cookiePageImportUrlDigest} from '../../projects/cookie-editor/trusted/page-import-relay.js';
import * as pageImportUI from '../../projects/cookie-editor/trusted/page-import-plan.js';

const POLICY='sidebar-tool-cookie-page-import-policy';
const LABEL='sidebar-tool-cookie-page-import-label';
const STOP='sidebar-tool-cookie-page-import-stop';
async function fixture(t,{sourceGrant=true,claimRef,approvalDenied=false,holdBatch=false,policy=false,stopped=false,unknown=false,lostReceipt=false,
  claimRows=[{name:'fixture',value:'synthetic'}]}={}){
  const dom=new JSDOM('<html><body><div id="mount"></div></body></html>',
    {pretendToBeVisual:true,url:'chrome-extension://test/sidepanel.html?hostInstanceId=fixture-host'});
  const {window}=dom,document=window.document;
  Object.defineProperty(window.navigator,'userActivation',{value:{isActive:true}});
  const globals={window,document,navigator:window.navigator,location:window.location,IS_REACT_ACT_ENVIRONMENT:true};
  for(const key of ['Node','NodeFilter','Element','HTMLElement','SVGElement','HTMLInputElement','HTMLTextAreaElement','MutationObserver'])globals[key]=window[key];
  for(const key of ['getComputedStyle','requestAnimationFrame','cancelAnimationFrame'])globals[key]=window[key].bind(window);
  const prior=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
  const {createRoot}=await import('react-dom/client');
  const root=createRoot(document.getElementById('mount')),view=createSidebarToolsView();
  const bytes=await readFile(new URL('../../projects/cookie-editor/cookie-editor.opendesk-tool.json',import.meta.url));
  const tool=JSON.parse(bytes),hash=await sidebarToolPackageHash(tool),epoch='fixture-install';
  const page={status:'available',frameId:0,tabId:8,windowId:4,documentId:'1234567890abcdef1234567890abcdef',
    url:'https://example.com:8443/import',origin:'https://example.com:8443',title:'Synthetic'};
  const binding=[true,'0','fixture-grant'];
  const grant={read:true,write:true,values:true,observe:true,clear:true,valueConsent:true,storeId:'0',grantEpoch:binding[2]};
  const row={version:tool.version,packageHash:hash,installEpoch:epoch,cookieAllSites:grant,
    cookiePageImportOrigins:policy?{[page.origin]:{revision:'policy-revision',binding,enableEpoch:epoch,
      ...(policy==='background'?{mode:policy}:{})}}:{}};
  const store=new Map([[SIDEBAR_TOOL_STORE,[tool]],[TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:epoch}],
    [MARKET_PROVENANCE_STORE,{[tool.id]:{marketId:'opendesk/'+tool.id,version:tool.version,sha256:createHash('sha256').update(bytes).digest('hex')}}],
    [BROWSER_MENU_GRANTS_STORE,{[tool.id]:row}]]);
  const listeners=new Set(),pageListeners=new Set(),calls=[];
  let releaseBatch;
  const receipt={ok:true,data:stopped||unknown?{saved:0,verified:0,stopped:true,results:[{index:0,saved:false,verified:false,code:unknown?'E_OUTCOME_UNKNOWN':'E_CANCELLED'}]}:{saved:1,verified:1,results:[{index:0,saved:true,verified:true}]}};
  const batch=holdBatch?new Promise(resolve=>{releaseBatch=()=>resolve(receipt);}):Promise.resolve(lostReceipt?null:receipt);
  const api={runtime:{getURL:path=>'chrome-extension://test/'+path,async sendMessage(message){
    calls.push(message);
    if(message.action==='claim')return {ok:true,text:JSON.stringify(claimRows),
      sourceGrant:sourceGrant===true?binding:sourceGrant,...(claimRef===undefined?{}:{claimRef})};
    if(message.operation==='browser.contextMenu.getStatus')return {ok:true,data:{siteEnabled:false,browserPermission:true}};
    if(message.operation==='browser.cookies.pageImportPolicy'){
      const current=store.get(BROWSER_MENU_GRANTS_STORE)[tool.id];
      if(message.enabled)current.cookiePageImportOrigins[message.origin]={revision:'policy-revision',binding:[...binding],enableEpoch:epoch,
        ...(message.mode?{mode:message.mode}:{})};
      else delete current.cookiePageImportOrigins[message.origin];
      return {ok:true,data:{enabled:message.enabled,revision:'policy-revision'}};
    }
    if(message.operation==='browser.cookies.userGrant'){
      const current=store.get(BROWSER_MENU_GRANTS_STORE)[tool.id];
      current.cookieAllSites=message.enabled?{...grant,grantEpoch:'regranted-fixture'}:{...grant,read:false,write:false,values:false,
        observe:false,clear:false,valueConsent:false};
      return {ok:true,data:{enabled:message.enabled}};
    }
    if(message.operation==='browser.cookies.pageImportStop')return {ok:true,data:{stopped:true,rollback:false}};
    if(message.operation==='browser.intent.confirm')return approvalDenied?{ok:false,error:{code:'E_OWNER',message:'denied'}}:{ok:true,data:{approvalRef:'fixture-approval'}};
    if(message.operation==='browser.cookies.setMany')return batch;
    return {ok:true,data:{}};
  }},permissions:{contains:async()=>true,request:async()=>true},
    windows:{get:async()=>({focused:true}),onFocusChanged:{addListener(){},removeListener(){}}},
    storage:{local:{async get(keys){return Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(k=>[k,structuredClone(store.get(k))]));},
      async set(){assert.fail('UI must use Host policy API');},async remove(){assert.fail('no UI storage delete');}},
      onChanged:{addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn)}}};
  const target={snapshot:page,windowId:page.windowId,capture:()=>({...target.snapshot}),
    refresh:async()=>{},revalidate:async()=>{},subscribe(fn){pageListeners.add(fn);return ()=>pageListeners.delete(fn);}};
  const catalog={schema:'opendesk.official-tools.releases.v1',sourceRepository:'https://github.com/shopable-ai/opendesk-browser',apps:[]};
  const host=createSidebarTools({view,doc:document,api,currentPageTarget:target,cookiePageImportUI:pageImportUI,
    taskWorkbench:{},lockManager:{request:async(_name,work)=>work()},fetcher:async()=>new Response(JSON.stringify(catalog))});
  t.after(async()=>{
    releaseBatch?.();
    await React.act(async()=>{host.dispose();root.unmount();});view.dispose();window.close();
    for(const [key,descriptor] of prior){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
  });
  await React.act(async()=>{root.render(React.createElement(ToolHost,{view}));await nextTick();});
  await React.act(async()=>{await host.ready;await host.officialReady;host.setVisible(true);host.openSettings(tool.id);});
  async function settle(){for(let i=0;i<12;i++)await React.act(nextTick);}
  await settle();
  const byId=id=>document.getElementById(id);
  async function click(id,trusted=true){await React.act(async()=>{view.dispatch(id,'click',{isTrusted:trusted});await nextTick();});await settle();}
  async function update(mutator){
    mutator(store.get(BROWSER_MENU_GRANTS_STORE)[tool.id]);
    await React.act(async()=>{for(const fn of listeners)fn({[BROWSER_MENU_GRANTS_STORE]:{newValue:structuredClone(store.get(BROWSER_MENU_GRANTS_STORE))}},'local');});await settle();
  }
  async function open(){
    const locator=createPanelToolIntent({...page,toolId:tool.id,entry:COOKIE_PAGE_IMPORT_ENTRY,urlDigest:await cookiePageImportUrlDigest(page.url)});
    let work;
    await React.act(async()=>{work=host.openCookiePageImport(locator);await nextTick();});
    await settle();return {work};
  }
  return {view,document,host,api,target,calls,byId,click,settle,update,open,binding,row,store,tool,hash,epoch,
    release:async()=>{releaseBatch?.();await settle();}};
}

test('one direct-import switch defaults off and persists exact Origin through trusted Host',async t=>{
  const f=await fixture(t);
  const button=f.byId(POLICY);
  assert.equal(button.getAttribute('role'),'switch');assert.equal(button.getAttribute('aria-checked'),'false');
  assert.equal(button.getAttribute('aria-labelledby'),LABEL);
  assert.equal(f.byId(LABEL).textContent,'网页直接导入');assert.equal(button.disabled,false);
  assert.equal(f.byId('sidebar-tool-cookie-page-import-row').querySelectorAll('button').length,1);
  assert.equal(button.hasAttribute('title'),false);
  const grants=f.byId('sidebar-tool-cookie-permissions');
  assert.equal(grants.tagName,'SECTION');assert.equal(grants.hidden,false);
  assert.equal(f.byId('sidebar-tool-cookie-target').textContent,'Cookie 授权');
  assert.equal(f.byId('sidebar-tool-cookie-help').hidden,true);
  assert.equal(grants.textContent.includes(f.target.snapshot.origin),false);
  const authorization=f.byId('sidebar-tool-cookie-site-toggle');
  assert.equal(authorization.getAttribute('role'),'switch');
  assert.equal(authorization.getAttribute('aria-checked'),'true');
  await React.act(async()=>button.dispatchEvent(new window.Event('click',{bubbles:true})));
  assert.equal(f.calls.filter(c=>c.operation==='browser.cookies.pageImportPolicy').length,0,'synthetic DOM click cannot authorize');
  await f.click(POLICY);
  assert.equal(button.getAttribute('aria-checked'),'true');
  const call=f.calls.find(c=>c.operation==='browser.cookies.pageImportPolicy');
  assert.equal(call.enabled,true);assert.equal(call.mode,'background');assert.equal(call.origin,'https://example.com:8443');
  assert.equal(call.packageHash,f.hash);assert.equal(call.installEpoch,f.epoch);
  assert.equal(call.toolVersion,f.tool.version);assert.equal(call.hostInstanceId,'fixture-host');
  assert.match(call.toolInstance,/^[0-9a-f-]{36}$/);assert.equal(call.document.documentId,f.target.snapshot.documentId);
  await f.click(POLICY);assert.equal(button.getAttribute('aria-checked'),'false');
  const off=f.calls.filter(c=>c.operation==='browser.cookies.pageImportPolicy').at(-1);
  assert.equal(off.enabled,false);assert.equal(off.mode,undefined);
});

test('legacy side panel preference is off for webpage direct import and one click opts in',async t=>{
  const f=await fixture(t,{policy:true});
  const policy=f.byId(POLICY),label=f.byId(LABEL);
  assert.equal(policy.getAttribute('aria-checked'),'false');
  assert.equal(label.textContent,'网页直接导入');
  assert.equal(f.calls.some(call=>call.operation==='browser.cookies.pageImportPolicy'),false);
  await f.click(POLICY);
  assert.equal(policy.getAttribute('aria-checked'),'true');
  assert.equal(f.calls.filter(call=>call.operation==='browser.cookies.pageImportPolicy').at(-1).mode,'background');
});

test('Cookie authorization switch reflects confirmed Host grant and revocation',async t=>{
  const f=await fixture(t);
  const id='sidebar-tool-cookie-site-toggle';
  const checked=()=>f.byId(id).getAttribute('aria-checked');
  assert.equal(checked(),'true');
  await f.click(POLICY);
  await f.click(id,false);
  assert.equal(f.calls.some(c=>c.operation==='browser.cookies.userGrant'),false);
  await f.click(id);
  assert.equal(checked(),'false');
  assert.equal(f.byId(POLICY).disabled,true);
  await f.click(id);
  assert.equal(checked(),'true');
  assert.equal(f.byId(POLICY).getAttribute('aria-checked'),'false');
  assert.deepEqual(f.calls.filter(c=>c.operation==='browser.cookies.userGrant').map(c=>[c.scope,c.enabled]),
    [['all-http-sites',false],['all-http-sites',true]]);
});

test('policy display fails closed on epoch, binding, identity and grant changes',async t=>{
  const f=await fixture(t);
  await f.click(POLICY);
  const state=()=>f.byId(POLICY).getAttribute('aria-checked');
  assert.equal(state(),'true');
  for(const mutate of [
    row=>{row.cookiePageImportOrigins[f.target.snapshot.origin].enableEpoch='stale';},
    row=>{row.cookiePageImportOrigins[f.target.snapshot.origin].binding=[true,'other','fixture-grant'];},
    row=>{row.packageHash='0'.repeat(64);},
    row=>{row.cookieAllSites.write=false;}
  ]){
    // Fresh canonical policy for every independently invalidated case.
    await f.update(row=>{row.packageHash=f.hash;row.cookieAllSites.write=true;row.cookiePageImportOrigins[f.target.snapshot.origin]={revision:'r',mode:'background',enableEpoch:f.epoch,binding:[...f.binding]};});
    assert.equal(state(),'true');await f.update(mutate);assert.equal(state(),'false');
  }
});

test('claim proof auto-applies without a sidebar click and sends one exact Host approval',async t=>{
  const f=await fixture(t,{claimRef:'one-shot-proof'});
  const {work}=await f.open();assert.equal(await work,true);
  const approvals=f.calls.filter(c=>c.operation==='browser.intent.confirm');
  assert.equal(approvals.length,1);assert.equal(approvals[0].cookiePageImportClaim,'one-shot-proof');
  assert.deepEqual(approvals[0].cookiePageImportGrant,f.binding);assert.equal(approvals[0].packageHash,f.hash);
  const writes=f.calls.filter(c=>c.operation==='browser.cookies.setMany');assert.equal(writes.length,1);
  assert.deepEqual(approvals[0].targetArgs,writes[0].args);assert.equal(writes[0].args.skipConflicts,true);
  assert.equal(writes[0].args.cookies[0].ifAbsent,true);assert.equal(writes[0].approvalRef,'fixture-approval');
  assert.equal(f.view.fields['sidebar-tool-action-review'].hidden,true);
  assert.equal(f.byId(STOP).hidden,true);
  assert.deepEqual(f.calls.filter(c=>c.action==='result').map(c=>c.result),[
    {outcome:'success',verified:1,skipped:0}
  ]);
});

test('a rejected proof never retries via the gesture gate or submits Cookie writes',async t=>{
  const f=await fixture(t,{claimRef:'rejected',approvalDenied:true});
  const {work}=await f.open();await work;
  assert.equal(f.calls.filter(c=>c.operation==='browser.intent.confirm').length,1);
  assert.equal(f.calls.filter(c=>c.operation==='browser.cookies.setMany').length,0);
  assert.equal(f.view.fields['sidebar-tool-action-review'].hidden,true);
});

test('no claim keeps trusted review; null or changed source grant cannot upgrade old clicks',async t=>{
  const f=await fixture(t);const {work}=await f.open();assert.equal(await work,true);
  assert.equal(f.view.fields['sidebar-tool-action-review'].hidden,false);
  assert.equal(f.calls.filter(c=>c.operation==='browser.intent.confirm').length,0);
  await f.click('sidebar-tool-action-cancel');
  assert.deepEqual(f.calls.filter(c=>c.action==='result').map(c=>c.result),[
    {outcome:'pending',verified:0,skipped:0},{outcome:'cancelled',verified:0,skipped:0}
  ]);
  await f.update(row=>{row.cookieAllSites.grantEpoch='changed';});
  const second=await f.open();assert.equal(await second.work,false);
  assert.equal(f.view.fields['sidebar-tool-action-review'].hidden,true);
  assert.equal(f.calls.filter(c=>c.operation==='browser.cookies.setMany').length,0);
});

test('default webpage import waits for confirmation before writing the current host',async t=>{
  const f=await fixture(t,{claimRows:[{name:'fixture',value:'synthetic',domain:'example.com',hostOnly:true}]});
  const {work}=await f.open();assert.equal(await work,true);
  const confirmation=f.view.fields['sidebar-tool-action-review'];
  assert.equal(confirmation.hidden,false);
  const writes=()=>f.calls.filter(call=>call.operation==='browser.cookies.setMany');
  assert.equal(writes().length,0);
  assert.deepEqual(f.calls.filter(c=>c.action==='result').map(c=>c.result),[{outcome:'pending',verified:0,skipped:0}]);
  await f.click('sidebar-tool-action-continue');
  assert.equal(writes().length,1);
  assert.equal(writes()[0].args.url,'https://example.com:8443/');
  assert.match(f.document.querySelector('.sidebar-tool-toast [role="status"]').textContent,/已核实写入 1 条/);
  assert.deepEqual(f.calls.filter(c=>c.action==='result').map(c=>c.result),[
    {outcome:'pending',verified:0,skipped:0},{outcome:'success',verified:1,skipped:0}
  ]);
});

test('a click captured before first grant requires a new web click',async t=>{
  const f=await fixture(t,{sourceGrant:null,claimRef:'must-not-use'});
  const {work}=await f.open();assert.equal(await work,false);
  assert.equal(f.calls.filter(c=>c.operation==='browser.intent.confirm').length,0);
});

for(const policy of [false,true]){
  for(const mixed of [false,true])test('web import rejects '+(mixed?'mixed hosts':'a foreign host')+
    ' before approval with bypass '+(policy?'on':'off'),async t=>{
    const foreign={name:'foreign',value:'synthetic',domain:'other.example.test',hostOnly:true};
    const local={name:'local',value:'synthetic',domain:'example.com',hostOnly:true};
    const f=await fixture(t,{policy,claimRef:policy?'scope-proof':undefined,claimRows:mixed?[local,foreign]:[foreign]});
    const {work}=await f.open();
    assert.equal(await work,false);
    assert.equal(f.view.fields['sidebar-tool-action-review'].hidden,true);
    assert.equal(f.view.fields['sidebar-tool-status'].textContent,
      '本次整批未写入。网页导入仅支持当前主机（example.com）。此批 Cookie 的域名或属性超出网页导入范围。');
    assert.equal(f.calls.filter(call=>['cookieEditor.import.begin','browser.intent.confirm',
      'browser.cookies.setMany'].includes(call.operation)).length,0);
    assert.deepEqual(f.calls.filter(c=>c.action==='result').map(c=>c.result),[{outcome:'failed',verified:0,skipped:0}]);
  });
}

test('visible stop rejects synthetic events and fences once while preserving an in-flight receipt',async t=>{
  const f=await fixture(t,{claimRef:'stop-proof',holdBatch:true,policy:true,stopped:true});
  const {work}=await f.open();
  assert.equal(f.byId(STOP).hidden,false);assert.equal(f.byId(STOP).textContent,'停止后续写入');
  assert.equal(f.calls.filter(c=>c.operation==='browser.cookies.setMany').length,1);
  await f.click(STOP,false);assert.equal(f.calls.filter(c=>c.operation==='browser.cookies.pageImportStop').length,0);
  await f.click(STOP);await f.click(STOP);
  const stops=f.calls.filter(c=>c.operation==='browser.cookies.pageImportStop');assert.equal(stops.length,1);
  assert.equal(stops[0].packageHash,f.hash);assert.equal(stops[0].document.windowId,4);
  await f.release();assert.equal(await work,true);assert.equal(f.byId(STOP).hidden,true);
  assert.match(f.view.fields['sidebar-tool-status'].textContent,/已核实写入 0 条.*后续写入已停止/);
  assert.doesNotMatch(f.view.fields['sidebar-tool-status'].textContent,/回执未确认/);
});

test('policy off stays operable during execution and duplicate web requests remain excluded',async t=>{
  const f=await fixture(t,{claimRef:'running-proof',holdBatch:true,policy:'background'});
  const {work}=await f.open();const duplicate=await f.open();assert.equal(await duplicate.work,false);
  await React.act(async()=>{assert.equal(f.host.openSettings(f.tool.id),true);});await f.settle();
  assert.equal(f.byId(POLICY).getAttribute('aria-checked'),'true');assert.equal(f.byId(POLICY).disabled,false);
  await f.click(POLICY);assert.equal(f.byId(POLICY).getAttribute('aria-checked'),'false');
  assert.equal(f.calls.find(c=>c.operation==='browser.cookies.pageImportPolicy').enabled,false);
  await f.release();await work;
  assert.equal(f.calls.filter(c=>c.operation==='browser.cookies.setMany').length,1);
});

for(const lostReceipt of [false,true])test('unknown '+(lostReceipt?'batch receipt':'single row')+' stays visible and never replays',async t=>{
  const f=await fixture(t,{claimRef:'unknown-proof',policy:true,unknown:!lostReceipt,lostReceipt});
  const {work}=await f.open();await work;await f.settle();
  const message=f.view.fields['sidebar-tool-status'].textContent;
  assert.match(message,lostReceipt?/导入回执未确认/:/有条目结果无法核实.*勿重复导入/);
  await f.settle();
  assert.equal(f.calls.filter(c=>c.operation==='browser.intent.confirm').length,1);
  assert.equal(f.calls.filter(c=>c.operation==='browser.cookies.setMany').length,1);
  assert.equal(f.byId(STOP).hidden,true);
  assert.deepEqual(f.calls.filter(c=>c.action==='result').map(c=>c.result),[{outcome:'unknown',verified:0,skipped:0}]);
});
