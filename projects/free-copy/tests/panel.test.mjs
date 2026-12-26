import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {compileToolLocaleCatalog} from '../../../src/ui/app-localization.js';
import {createFreeCopyRuntime} from '../src/page/runtime.js';

const readJson=async name=>JSON.parse(await fs.readFile(new URL('../'+name,import.meta.url),'utf8'));
const config=await readJson('tool.config.json');
const catalog=compileToolLocaleCatalog(await readJson(config.locales));

const js=await fs.readFile(new URL('../src/main.js',import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(value=null){
  const store={value,revision:1,origin:'https://example.com',fail:false,requests:[],conflict:false,saveGate:null};
  const request=async(op,args)=>{
    store.requests.push({op,args});
    if(op==='storage.get')return {value:store.value?{...store.value}:null,etag:'v'+store.revision};
    if(op==='storage.set'){
      if(store.saveGate)await store.saveGate;
      if(store.fail)throw Error('E_STORAGE_FAIL');
      if(store.conflict){store.conflict=false;store.revision++;
        throw Object.assign(Error('conflict'),{code:'E_STORAGE_CONFLICT'});}
      if(args.ifMatch!=='v'+store.revision)throw Error('CAS mismatch');
      store.value=args.value;store.revision++;
      return {saved:true};
    }
    if(op==='currentPage.info')return store.info??{status:'available',url:store.origin+'/post'};
    if(op==='page.request')return store.page?.(args)??{enabled:store.value?.enabled!==false&&!store.value?.disabledOrigins?.includes(store.origin)};
    throw Error('E_UNKNOWN_OP');
  };
  const handlers=new Map(),windowHandlers=new Map();
  const input=()=>({checked:false,disabled:false,attributes:{},
    setAttribute(k,v){this.attributes[k]=v;},addEventListener(t,fn){handlers.set(this===globalSwitch?'global':'site',fn);}});
  const globalSwitch=input(),siteSwitch=input();
  const element=()=>({textContent:'',hidden:true});
  const originView=element(),status=element(),errorView=element();
  const els={'#fc-enabled':globalSwitch,'#fc-site-enabled':siteSwitch,
    '#fc-origin':originView,'#fc-status':status,'#fc-error':errorView};
  const label={dataset:{i18n:'globalEnable'}};
  const root={querySelector(id){return els[id];},querySelectorAll(selector){return selector==='[data-i18n]'?[label]:[];},
    addEventListener(type,fn){handlers.set(type,fn);}};
  const tool={root,request,setState(){},onLocaleChange(fn){handlers.set('locale',fn);return ()=>handlers.delete('locale');}};
  vm.runInNewContext(js,{__OPENDESK_TOOL_MESSAGES__:catalog,globalThis:{OpenDeskTool:tool},window:{
    addEventListener(type,fn){windowHandlers.set(type,fn);}},URL});
  async function settle(){for(let i=0;i<6;i++)await tick();}
  return {store,globalSwitch,siteSwitch,status,errorView,originView,handlers,label,
    language(locale,messages){tool.locale=locale;tool.messages=messages;handlers.get('locale')?.(locale);},
    async focus(){windowHandlers.get('focus')();await settle();},
    async changeGlobal(v){globalSwitch.checked=v;handlers.get('global')();await settle();},
    async changeSite(v){siteSwitch.checked=v;handlers.get('site')();await settle();},
    async reload(){handlers.get('opendesk-page-changed')();await settle();},
    close(){windowHandlers.get('pagehide')?.();},settle};
}
test('per-document access keeps the parent, reviewed scope and capabilities',async()=>{
  const {version,opendesk}=await readJson('package.json');
  assert.equal(config.id,'free-copy');
  assert.equal(opendesk.id,'app.'+config.id);
  assert.equal(version,config.version);
  assert.ok(config.pageModule.revision>7);
  assert.equal(config.pageModule.siteAccess,'per-document');
  assert.deepEqual(config.capabilities,['page.module','storage.local','currentPage.read']);
  assert.deepEqual(opendesk.pageRules,{matches:['http://*/*','https://*/*'],excludeMatches:[],
    runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'});
});
test('existing exceptions survive opening and the page runtime applies site and global pauses',async()=>{
  const f=fixture({enabled:true,disabledOrigins:['https://example.com','https://other.example']});
  await f.settle();
  let active=false;
  const runtime=createFreeCopyRuntime({
    doc:{},win:{location:{href:f.store.origin+'/post'},setTimeout(){},clearTimeout(){}},
    ui:{active:()=>true,on(){},onDispose(){}},
    bridge:{readContext:async()=>({}),storage:{get:async()=>({value:f.store.value,etag:'v'+f.store.revision})},
      onRequest(fn){f.store.page=fn;return ()=>{f.store.page=null;};}},
    mount:()=>({setEnabled(value){active=value;},isActive:()=>active})
  });
  await runtime.ready;
  assert.equal(active,false);
  assert.equal(f.siteSwitch.checked,false);
  assert.equal(f.store.revision,1);
  await f.changeSite(true);assert.equal(active,true);
  await f.changeGlobal(false);assert.equal(active,false);
  await f.changeGlobal(true);assert.equal(active,true);
  assert.deepEqual([...f.store.value.disabledOrigins],['https://other.example']);
  assert.equal(f.status.hidden,true);
  runtime.dispose();f.close();
});

test('side panel starts ready and global switch persists pause and resume',async()=>{
  const f=fixture();await f.settle();
  assert.equal(f.globalSwitch.checked,true);
  assert.equal(f.siteSwitch.checked,true);
  await f.changeGlobal(false);
  assert.equal(f.store.value.enabled,false);
  assert.equal(f.globalSwitch.checked,false);
  await f.changeGlobal(true);
  assert.equal(f.store.value.enabled,true);
  assert.equal(f.globalSwitch.checked,true);
  assert.equal(f.errorView.hidden,true);
  f.close();
});
test('current-site exception is isolated to origin and follows tab changes',async()=>{
  const f=fixture();await f.settle();
  await f.changeSite(false);
  assert.deepEqual(Array.from(f.store.value.disabledOrigins),['https://example.com']);
  assert.equal(f.siteSwitch.checked,false);
  f.store.origin='https://other.example';
  await f.reload();
  assert.equal(f.siteSwitch.checked,true);
  assert.equal(f.originView.textContent,'https://other.example');
  f.store.origin='https://example.com';
  await f.reload();assert.equal(f.siteSwitch.checked,false);
  await f.changeSite(true);
  assert.deepEqual(Array.from(f.store.value.disabledOrigins),[]);
  f.close();
});
test('CAS conflict retries and never overwrites unrelated settings',async()=>{
  const f=fixture();await f.settle();
  f.store.value={enabled:true,disabledOrigins:[],otherSetting:'keep'};
  f.store.conflict=true;
  await f.changeGlobal(false);
  assert.equal(f.store.value.otherSetting,'keep');
  assert.equal(f.store.value.enabled,false);
  assert.equal(f.store.requests.filter(x=>x.op==='storage.set').length,2);
  f.close();
});
test('failed save does not claim success and reflects readback',async()=>{
  const f=fixture();await f.settle();
  f.store.fail=true;
  await f.changeGlobal(false);
  assert.equal(f.globalSwitch.checked,true);
  assert.equal(f.store.value,null);
  assert.equal(f.errorView.hidden,false);
  assert.match(f.errorView.textContent,/未确认/);
  f.close();
});
test('site unavailable disables only site switch',async()=>{
  const f=fixture();await f.settle();
  f.store.origin='chrome://settings';
  await f.reload();
  assert.equal(f.siteSwitch.disabled,true);
  assert.equal(f.globalSwitch.disabled,false);
  f.close();
});
test('pending save reports progress and locks both switches until the preference is saved',async()=>{
  const f=fixture();await f.settle();
  let release;f.store.saveGate=new Promise(resolve=>{release=resolve;});
  const change=f.changeGlobal(false);await f.settle();
  assert.match(f.status.textContent,/正在保存/);
  assert.equal(f.globalSwitch.disabled,true);
  assert.equal(f.siteSwitch.disabled,true);
  release();await change;await f.settle();
  assert.equal(f.globalSwitch.checked,false);
  assert.equal(f.status.hidden,true);
  assert.equal(f.globalSwitch.disabled,false);
  f.close();
});

test('confirmed preference and live document status are separate; unknown page request is not replayed',async()=>{
  const f=fixture();await f.settle();
  const unavailable=code=>()=>{throw Object.assign(Error(code),{code});};
  f.store.page=unavailable('E_APP_PAGE_ACTIVATION_REQUIRED');
  await f.changeSite(false);await f.changeSite(true);
  assert.equal(f.store.value.disabledOrigins.length,0);
  assert.equal(f.siteSwitch.checked,true);
  assert.equal(f.status.hidden,false);
  assert.match(f.status.textContent,/网页功能帮助.*检查网页功能.*注册/);
  assert.doesNotMatch(f.status.textContent,/已关闭|请先开启/);
  f.store.page=unavailable('E_USER_SCRIPTS_UNAVAILABLE');await f.reload();
  assert.match(f.status.textContent,/网页功能帮助.*允许用户脚本.*开启/);
  f.store.page=unavailable('E_PERMISSION');await f.reload();
  assert.match(f.status.textContent,/网站访问受限/);
  f.store.page=unavailable('E_APP_PAGE_RELOAD_REQUIRED');await f.reload();
  assert.match(f.status.textContent,/旧文档.*保存.*刷新/);
  f.store.page=undefined;await f.reload();
  assert.equal(f.status.hidden,true);
  f.store.page=unavailable('E_EFFECT_UNKNOWN');await f.reload();
  const count=f.store.requests.filter(x=>x.op==='page.request').length;
  await f.reload();
  assert.equal(f.store.requests.filter(x=>x.op==='page.request').length,count);
  assert.match(f.status.textContent,/结果未知/);
  f.close();
});

test('web feature recovery follows the available evidence and language changes are display-only',async()=>{
  const f=fixture();await f.settle();
  for(const [code,key] of [
    ['E_APP_PAGE_OWNER','checkInstall'],['E_PAGE_INSTALLATION','checkInstall'],
    ['E_TOOL_DISABLED','disabled'],['E_PAGE_AUTHORIZATION','checkAccess'],
    ['E_APP_PAGE_NOT_READY','notReady'],['E_UNSUPPORTED_SCHEME','noPage'],
    ['E_DOCUMENT_STALE','noPage'],['E_TOOL','unconfirmed'],
    ['E_PERMISSION','siteAccess'],['E_USER_SCRIPTS_UNAVAILABLE','scriptsUnavailable'],
    ['E_APP_PAGE_ACTIVATION_REQUIRED','activationPending']
  ]){
    f.store.page=()=>{throw Object.assign(Error('unknown'),{code});};
    await f.reload();
    const before=f.store.requests.length;
    for(const locale of ['en','ja','zh-TW','zh-CN']){
      f.language(locale);
      const expected=catalog.messages[locale];
      assert.ok(expected[key],locale+' '+key);
      assert.equal(f.status.textContent,expected[key]);
      assert.equal(f.label.textContent,expected.globalEnable);
    }
    assert.equal(f.store.requests.length,before);
  }
  assert.ok(!f.store.requests.some(x=>x.op==='storage.set'));
  const updated=structuredClone(catalog);
  updated.messages.en.activationPending='Check registration';
  f.language('en',updated);
  assert.equal(f.status.textContent,'Check registration');
  f.store.page=null;
  await f.focus();
  assert.equal(f.status.textContent,'');
  f.close();
});

test('a late unknown response stops queued checks even after a settings change or locale switch',async()=>{
  const f=fixture();await f.settle();
  const calls=()=>f.store.requests.filter(x=>x.op==='page.request').length;
  let settle;
  f.store.page=()=>new Promise(resolve=>{settle=resolve;});
  await f.reload();const count=calls();
  await f.reload();
  settle({});await tick();
  assert.equal(f.status.textContent,catalog.messages['zh-CN'].pageUnknown);
  f.store.page=null;
  f.language('ja');
  await f.changeGlobal(false);
  await f.reload();
  assert.equal(f.store.value.enabled,false);
  assert.equal(f.status.textContent,catalog.messages.ja.pageUnknown);
  assert.equal(calls(),count);
  f.close();
});

test('no site grant or no target keeps global settings available without a page dispatch',async()=>{
  const f=fixture();await f.settle();f.store.requests.length=0;
  for(const reasonCode of ['E_PERMISSION','E_UNSUPPORTED_SCHEME']){
    f.store.info={status:'unavailable',reasonCode};
    await f.reload();
    assert.equal(f.originView.textContent,catalog.messages['zh-CN'][reasonCode==='E_PERMISSION'?'siteAccess':'noPage']);
    assert.equal(f.siteSwitch.disabled,true);
    assert.equal(f.globalSwitch.disabled,false);
  }
  assert.ok(!f.store.requests.some(x=>x.op==='page.request'));
  f.close();
});
