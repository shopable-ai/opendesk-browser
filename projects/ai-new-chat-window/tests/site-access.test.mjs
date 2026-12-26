import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {setImmediate} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {compileToolLocaleCatalog} from '../../../src/ui/app-localization.js';
import {installNewChatButtons} from '../src/buttons.js';
import {PAGE_MATCHES} from '../src/destinations.js';

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const config=JSON.parse(await read('tool.config.json'));
const catalog=compileToolLocaleCatalog(JSON.parse(await read(config.locales)));
const html=await read(config.files.html),script=await read(config.files.js);

test('declares per-document access without adding capabilities or changing the four-site ceiling',async()=>{
  const project=JSON.parse(await read('package.json'));
  assert.equal(project.version,config.version);
  assert.equal(project.opendesk.id,'app.'+config.id);
  assert.deepEqual(config.capabilities,['page.module']);
  assert.equal(config.pageModule.siteAccess,'per-document');
  assert.deepEqual(project.opendesk.pageRules,{matches:[...PAGE_MATCHES],excludeMatches:[],
    runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'});
});

function sidebar(t,reply){
  const {window}=new JSDOM(html);
  t.after(()=>window.close());
  const root=window.document.body,calls=[];
  let change;
  const tool={root,locale:'zh-CN',onLocaleChange(callback){change=callback;},
    request(...args){calls.push(structuredClone(args));return reply(...args);}};
  runInNewContext(script,{OpenDeskTool:tool,__OPENDESK_TOOL_MESSAGES__:catalog});
  return {calls,button:root.querySelector('button'),status:root.querySelector('[role="status"]'),
    locale(value){tool.locale=value;change();},
    navigate(){root.dispatchEvent(new window.Event('opendesk-page-changed'));}};
}

test('a manual check gives localized next steps without requesting access, replaying or exposing raw errors',async t=>{
  let response;
  const ui=sidebar(t,async()=>{
    if(typeof response==='string')throw Object.assign(Error('private error'),{code:response});
    return response;
  });
  assert.equal(ui.calls.length,0);
  for(const [value,key] of [
    ['E_PERMISSION','siteAccess'],['E_SITE_GRANT_REQUIRED','siteAccess'],
    ['E_USER_SCRIPTS_UNAVAILABLE','scriptsUnavailable'],['E_APP_PAGE_ACTIVATION_REQUIRED','registrationPending'],
    ['E_PAGE_INSTALLATION','checkInstall'],['E_APP_PAGE_OWNER','checkInstall'],['E_TOOL_DISABLED','checkInstall'],
    ['E_APP_PAGE_NOT_READY','reloadPage'],['E_APP_PAGE_RELOAD_REQUIRED','reloadPage'],
    ['E_UNSUPPORTED_SCHEME','choosePage'],['E_DOCUMENT_STALE','choosePage'],
    ['E_PAGE_AUTHORIZATION','checkUnknown'],['E_EFFECT_UNKNOWN','checkUnknown'],
    [{attached:'true'},'checkUnknown'],[null,'checkUnknown'],[{attached:false},'noButton'],[{attached:true},'attached']
  ]){
    response=value;
    const before=ui.calls.length;
    ui.button.click();
    assert.equal(ui.button.disabled,true);
    ui.button.click();
    await setImmediate();
    assert.equal(ui.button.disabled,false);
    for(const [locale,messages] of Object.entries(catalog.messages)){
      ui.locale(locale);
      assert.ok(messages[key]);
      assert.equal(ui.status.textContent,messages[key]);
      assert.equal(ui.button.textContent,messages.checkPage);
    }
    assert.deepEqual(ui.calls.slice(before),[['page.request',{operation:'newChat.status',payload:{}}]]);
  }
});

test('changing documents clears old results without replay and ignores late success',async t=>{
  const pending=Promise.withResolvers();
  const ui=sidebar(t,()=>pending.promise);
  ui.button.click();
  ui.navigate();
  pending.resolve({attached:true});
  await setImmediate();
  assert.equal(ui.status.textContent,catalog.messages['zh-CN'].accessGuide);
  assert.equal(ui.button.disabled,false);
  assert.equal(ui.calls.length,1);
});

// Exercise the registered callbacks with a Page UI double. No browser navigation or native events.
for(const [origin,path,mode] of [
  ['https://chatgpt.com','/','window'],['https://claude.ai','/new','window'],
  ['https://chat.deepseek.com','/','window'],['https://gemini.google.com','/app','tab']
])test(origin+' checks only its own shortcut, requests one new chat and preserves the draft',async t=>{
  const url=origin+'/c/old?context=1';
  const {window}=new JSDOM('<nav><button>New chat</button></nav><textarea>unsent draft</textarea>',{url});
  t.after(()=>window.close());
  const doc=window.document,native=doc.querySelector('button'),draft=doc.querySelector('textarea');
  Object.defineProperty(native.parentElement,'clientWidth',{value:260});
  native.checkVisibility=()=>true;
  native.getClientRects=()=>[{}];
  const calls=[],handlers=new Map();
  let dispose,handle;
  const owner={onDispose(fn){dispose=fn;},observe(){},setInterval(){},
    on(node,type,fn){
      if(type==='click')handlers.set(node,fn);
      return ()=>handlers.delete(node);
    }};
  const bridge={onRequest(fn){handle=fn;return ()=>{handle=null;};}};
  const win={location:window.location,open(...args){calls.push(args);return null;}};
  const buttons=installNewChatButtons({doc,win,owner,bridge,t:key=>catalog.messages.en[key]});
  const ui=sidebar(t,(_,request)=>handle(request));
  ui.button.click();
  await setImmediate();
  assert.equal(ui.status.textContent,catalog.messages['zh-CN'].attached);
  assert.deepEqual(handle({operation:'newChat.status',payload:{}}),{attached:true});
  assert.throws(()=>handle({operation:'newChat.open',payload:{}}));
  assert.throws(()=>handle({operation:'newChat.status',payload:{url}}));
  buttons.refresh();
  assert.equal(handlers.size,1);
  const shortcut=native.nextElementSibling.shadowRoot.querySelector('button');
  const activate=handlers.get(shortcut);
  activate({isTrusted:false});
  assert.deepEqual(calls,[]);
  const click={isTrusted:true,preventDefault(){},stopPropagation(){}};
  activate(click);
  assert.deepEqual(calls,[[origin+path,'_blank',mode==='tab'?'noopener,noreferrer':
    'noopener,noreferrer,popup=yes,width=1240,height=860']]);
  if(origin==='https://claude.ai'||origin==='https://chat.deepseek.com'){
    activate({...click,altKey:true});
    assert.deepEqual(calls.slice(1),[[origin+path,'_blank','noopener,noreferrer']]);
  }
  native.remove();
  if(origin==='https://chatgpt.com'){
    const path='/g/g-p-6abf8a999a548191919851197b47446f/project';
    const row=doc.createElement('div');
    row.innerHTML='<a href="'+path+'">Project</a>';
    doc.querySelector('nav').append(row);
    buttons.refresh();
    const project=row.querySelector('[data-opendesk-new-chat-window="project"]');
    handlers.get(project.shadowRoot.querySelector('button'))(click);
    assert.deepEqual(calls.slice(1),[[origin+path,'_blank','noopener,noreferrer']]);
  }
  assert.deepEqual(handle({operation:'newChat.status',payload:{}}),{attached:false});
  assert.equal(window.location.href,url);
  assert.equal(doc.querySelector('textarea'),draft);
  assert.equal(draft.value,'unsent draft');
  dispose();
  assert.equal(handle,null);
  assert.equal(handlers.size,0);
  assert.equal(shortcut.isConnected,false);
});

for(const revoked of [true,false])test('one outstanding site check, '+(revoked?'retire on rejection':'ignore late success after disposal'),async t=>{
  const {window}=new JSDOM('<nav><button>New chat</button></nav>',{url:'https://claude.ai/c/old',pretendToBeVisual:true});
  t.after(()=>window.close());
  const doc=window.document,check=Promise.withResolvers();
  let tick,dispose,reads=0,destroyed=0;
  const owner={onDispose(fn){dispose=fn;},destroy(){destroyed++;dispose();},observe(){},
    setInterval(fn){tick=fn;},on(){return ()=>{};}};
  const bridge={readContext(){reads++;return check.promise;}};
  const buttons=installNewChatButtons({doc,win:window,owner,bridge,t:key=>key});
  const count=()=>doc.querySelectorAll('[data-opendesk-new-chat-window]').length;
  assert.equal(count(),1);
  tick();tick();
  assert.equal(reads,1);
  if(revoked)check.reject(Object.assign(Error(),{code:'E_PERMISSION'}));
  else{owner.destroy();check.resolve({});}
  await setImmediate();
  tick();buttons.refresh();
  assert.equal(destroyed,1);
  assert.equal(count(),0);
  assert.equal(reads,1);
});
