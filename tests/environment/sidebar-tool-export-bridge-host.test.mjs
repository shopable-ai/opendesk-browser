import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';
import {parseHTML} from 'linkedom';
import {createHash} from 'node:crypto';
import {initSidebarToolSandbox,sidebarToolRequestTimeout,ADBLOCK_CONFIRM_OPERATIONS,sandboxToolMessages} from '../../src/sidebar-tools/bridge.js';
import {createCookieSdkAdapter} from '../../projects/cookie-editor/app/adapters/browser-sdk.js';
import {createBrowserSdk} from '../../src/framework/sdk/browser.js';
import {browserOperation,normalizeBrowserOperation,BROWSER_HOST_PROTOCOL,BROWSER_OPERATIONS,BROWSER_MENU_GRANTS_STORE} from '../../src/framework/sdk/browser-contract.js';
import {createSidebarTools} from '../../src/ui/sidebar-tools.js';
import {createSidebarToolsView} from '../../src/ui/sidebar-tools-view.js';
import {SIDEBAR_TOOL_FORMAT_V2,SIDEBAR_TOOL_PROTOCOL,SIDEBAR_TOOL_STORE} from '../../src/ui/sidebar-tools/package.js';
import {TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_ENABLE_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {officialFixtureFetch} from '../helpers/official-tools.mjs';
import {createToolLocalization} from '../../src/ui/sidebar-tools/localization.js';
import {normalizeOwnPageTarget} from '../../src/ui/sidebar-tools/navigation.js';
import {digest,digestUtf8} from '../../src/platform/protocol.js';
import {serializeSidebarToolPackage,sidebarToolStorageKey} from '../../src/ui/sidebar-tools/package.js';
import {WEB_TASK_PROTOCOL} from '../../src/page-events/web-task-contract.js';
import {appPageStorage,appPageEtag} from '../../src/scripting/user-scripts/app-page-contract.js';

const tool={format:SIDEBAR_TOOL_FORMAT_V2,id:'export-example',version:'1.0.0',title:'Export',
  description:'generic export fixture',capabilities:['user.export'],html:'<main>Export</main>',css:'',js:'void 0;',
  requires:{browserSdk:'1.0.0'},contributes:{contextMenus:[]}};
const copy='browser.clipboard.writeText',download='browser.downloads.text';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(check){
  for(let i=0;i<100;i++){if(check())return;await tick();}
  assert.fail('export fixture did not settle');
}
class Port {
  closed=false;sent=[];onmessage=null;
  postMessage(message){
    if(this.failDelivery)throw Error('transport unavailable');
    if(this.closed)return;
    const data=structuredClone(message);this.sent.push(data);
    // Real port events may be trusted while every data field is hostile.
    queueMicrotask(()=>{if(!this.peer.closed)this.peer.onmessage?.({data,isTrusted:true});});
  }
  close(){this.closed=true;}
}
class Channel {
  constructor(){this.port1=new Port();this.port2=new Port();this.port1.peer=this.port2;this.port2.peer=this.port1;}
}
class Events {
  listeners=new Map();
  addEventListener(type,fn){const list=this.listeners.get(type)||[];list.push(fn);this.listeners.set(type,list);}
  removeEventListener(type,fn){this.listeners.set(type,(this.listeners.get(type)||[]).filter(row=>row!==fn));}
  emit(type,event,...args){for(const fn of this.listeners.get(type)||[]){fn(event,...args);if(event.stopped)break;}}
}

// Node cannot manufacture Chromium trusted clicks. This double models the
// unforgeable WebIDL getters and dispatch lifetime; native Chrome is NOT_TESTED.
function sandbox({loaded={protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'frame-1',tool},port=new Port(),send=()=>{},timers={setTimeout,clearTimeout},clock={now:()=>performance.now()},draftRoot,autoLoad=false}={}){
  if(!port.peer){port.peer=new Port();port.peer.peer=port;}
  const states=new WeakMap();let eventSequence=0;
  class NativeEvent {
    constructor(type){states.set(this,{type,trusted:false,currentTarget:null,timeStamp:++eventSequence});
      Object.defineProperty(this,'isTrusted',{get(){return states.get(this).trusted;}});}
    get currentTarget(){return states.get(this).currentTarget;}
    get timeStamp(){return states.get(this).timeStamp;}
    stopImmediatePropagation(){this.stopped=true;}
  }
  class NativeKeyboardEvent extends NativeEvent {
    constructor(type,options={}){super(type);Object.assign(states.get(this),{key:'Enter',shiftKey:false,isComposing:false,...options});}
    get key(){return states.get(this).key;}
    get shiftKey(){return states.get(this).shiftKey;}
    get isComposing(){return states.get(this).isComposing;}
  }
  const win=new Events(),root=new Events(),status={dataset:{}},publicMessages=[];
  Object.assign(root,{replaceChildren(){},querySelectorAll:selector=>draftRoot?.querySelectorAll(selector)||[],getBoundingClientRect:()=>({top:0,bottom:100})});
  const parent={postMessage(message){publicMessages.push(message);send(message);}};
  const blobs=[];
  const node=()=>({listeners:{},append(child){if(autoLoad)queueMicrotask(()=>child.listeners?.load?.());},
    addEventListener(type,fn){this.listeners[type]=fn;}});
  // Run the real timeout lookup in the tool's realm: passing an outer-realm
  // function would hide mutations to Object.hasOwn used by browserOperation.
  const realm=runInNewContext(`const browserOperation=(${browserOperation.toString()});
    const sidebarToolRequestTimeout=(${sidebarToolRequestTimeout.toString()});
    (${initSidebarToolSandbox.toString()})(); ({Reflect,Function,Promise,Object,Map,Set,Number,globalThis})`,{
    SIDEBAR_TOOL_PROTOCOL,createBrowserSdk,BROWSER_OPERATIONS,ADBLOCK_CONFIRM_OPERATIONS,normalizeBrowserOperation,normalizeOwnPageTarget,sandboxToolMessages,performance:clock,crypto:globalThis.crypto,
    window:win,parent,Event:NativeEvent,KeyboardEvent:NativeKeyboardEvent,MessagePort:Port,
    document:{getElementById:id=>id==='tool-root'?root:status,documentElement:{},head:node(),body:node(),createElement:node},
    Blob,TextEncoder,structuredClone,URL:{createObjectURL:blob=>{blobs.push(blob);return 'blob:export-fixture';},revokeObjectURL(){}},...timers,requestAnimationFrame:()=>0
  });
  let leaked=false;
  win.addEventListener('message',event=>{if(event.ports?.length)leaked=true;});
  const event=new NativeEvent('message');Object.assign(event,{source:parent,data:loaded,ports:loaded.withoutPort?[]:[port]});
  win.emit('message',event);
  const pending=[];
  // Use an outer-realm observer so deliberate sandbox .then tampering cannot
  // intercept the test observer or hide a Bridge rejection.
  const track=promise=>{
    const observed=new Promise((resolve,reject)=>Reflect.apply(Promise.prototype.then,promise,[resolve,reject]));
    pending.push(observed.catch(()=>{}));return observed;
  };
  const request=(operation=copy,payload={text:'text'})=>{
    const promise=win.OpenDeskTool.request(operation,payload);pending.push(promise.catch(()=>{}));return promise;
  };
  const dispatch=(event,run)=>{
    const state=states.get(event);state.currentTarget=win;
    try{win.emit(state.type,event);return run(event);}finally{state.currentTarget=null;}
  };
  return {win,port,publicMessages,request,NativeEvent,realm,blobs,root,get leaked(){return leaked;},
    prepare:factory=>track(win.OpenDeskSDK.browser.downloads.prepareText(factory)),
    prepareCopy:factory=>track(win.OpenDeskSDK.browser.clipboard.prepareText(factory)),
    prepareAI:factory=>track(win.OpenDeskTool.prepareAI(factory)),
    click(run,timeStamp){const event=new NativeEvent('click');states.get(event).trusted=true;
      if(timeStamp!==undefined)states.get(event).timeStamp=timeStamp;return dispatch(event,run);},
    key(run,options={},trusted=true){const event=new NativeKeyboardEvent('keydown',options);states.get(event).trusted=trusted;return dispatch(event,run);},
    async dispatchMicrotask(run){
      const event=new NativeEvent('click'),state=states.get(event);state.trusted=true;state.currentTarget=win;
      try{win.emit('click',event);await Promise.resolve().then(run);}finally{state.currentTarget=null;}
    },
    synthetic(run,event=new NativeEvent('click')){states.get(event).trusted=false;return dispatch(event,run);},
    respond(message){win.emit('message',{source:parent,data:message});},
    async dispose(){win.emit('pagehide',{});await Promise.all(pending);}
  };
}

const ownPageLoad={protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'frame-1',tool,
  navigationAllowed:true,displaySurface:'sidebar'};
const ownPageTarget={view:'settings',section:'preferences'};
test('own page Bridge accepts one direct native click or Enter on the private port',async()=>{
  for(const gesture of ['click','key']){
    const b=sandbox({loaded:ownPageLoad});
    try{
      let second;
      const result=b[gesture](()=>{
        const first=b.win.OpenDeskTool.openOwnPage(ownPageTarget);
        second=b.win.OpenDeskTool.openOwnPage(ownPageTarget).catch(error=>error);
        return first;
      });
      const message=b.port.sent.find(row=>row.operation==='tool.page.open');
      assert.ok(message);assert.equal(b.publicMessages.some(row=>row.operation==='tool.page.open'),false);
      assert.equal((await second).code,'E_USER_GESTURE_REQUIRED');
      b.respond({...message,kind:'response',ok:true,result:{opened:true}});
      assert.deepEqual(await result,{opened:true});
      assert.equal(b.port.sent.filter(row=>row.operation==='tool.page.open').length,1);
    }finally{await b.dispose();}
  }
});
test('own page Bridge rejects missing, synthetic, delayed, Shift+Enter and composing gestures',async()=>{
  const b=sandbox({loaded:ownPageLoad});
  try{
    const open=()=>b.win.OpenDeskTool.openOwnPage(ownPageTarget);
    await assert.rejects(open(),{code:'E_USER_GESTURE_REQUIRED'});
    await assert.rejects(b.synthetic(open),{code:'E_USER_GESTURE_REQUIRED'});
    await assert.rejects(b.key(open,{shiftKey:true}),{code:'E_USER_GESTURE_REQUIRED'});
    await assert.rejects(b.key(open,{isComposing:true}),{code:'E_USER_GESTURE_REQUIRED'});
    await assert.rejects(b.click(()=>Promise.resolve().then(open)),{code:'E_USER_GESTURE_REQUIRED'});
    assert.equal(b.port.sent.length,0);
  }finally{await b.dispose();}
});
test('own page Bridge rejects busy drafts and unsafe targets before dispatch',async()=>{
  const b=sandbox({loaded:ownPageLoad});
  try{
    for(const state of [{dirty:true,busy:false},{dirty:false,busy:true}]){
      b.win.OpenDeskTool.setState(state);
      await assert.rejects(b.click(()=>b.win.OpenDeskTool.openOwnPage(ownPageTarget)),{code:'E_PAGE_BUSY'});
    }
    b.win.OpenDeskTool.setState({dirty:false,busy:false});
    for(const target of [{...ownPageTarget,toolId:'foreign'},{...ownPageTarget,url:'https://evil.test'},
      {...ownPageTarget,section:'../profiles'}])
      await assert.rejects(b.click(()=>b.win.OpenDeskTool.openOwnPage(target)),{code:'E_PAGE_TARGET'});
    assert.equal(b.port.sent.length,0);
  }finally{await b.dispose();}
});
test('own page Bridge is absent on read-only, page and legacy no-port hosts',async()=>{
  for(const variation of [{navigationAllowed:false},{displaySurface:'page'},{withoutPort:true}]){
    const b=sandbox({loaded:{...ownPageLoad,...variation}});
    try{assert.equal(b.win.OpenDeskTool.openOwnPage,undefined);}
    finally{await b.dispose();}
  }
});

test('page.request accepts the authorized Host response after the ordinary RPC deadline',async()=>{
  let deadline=0,cleared=false;
  const b=sandbox({timers:{setTimeout(_fn,ms){deadline=ms;return 1;},clearTimeout(){cleared=true;}}});
  try{
    const result=b.request('page.request',{operation:'example.status',payload:{}});
    const request=b.publicMessages.find(row=>row.kind==='request');
    assert.ok(request);
    assert.ok(deadline>15000,'allow the observed application page round trip');
    assert.equal(cleared,false);
    b.respond({...request,kind:'response',ok:true,result:{ready:true}});
    assert.deepEqual(await result,{ready:true});
    assert.equal(cleared,true);
  }finally{await b.dispose();}
});

for(const phase of ['timeout','pagehide'])
test(`page.request ${phase} preserves unknown outcome and ignores a late receipt`,async()=>{
  let expire;
  const b=sandbox({timers:{setTimeout(fn){expire=fn;return 1;},clearTimeout(){}}});
  try{
    const result=b.request('page.request',{operation:'example.save',payload:{value:'rule'}});
    const request=b.publicMessages.find(row=>row.kind==='request');
    if(phase==='timeout')expire();
    else await b.dispose();
    await assert.rejects(result,{code:'E_OUTCOME_UNKNOWN'});
    b.respond({...request,kind:'response',ok:true,result:{saved:true}});
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
  }finally{await b.dispose();}
});

for(const phase of ['timeout','pagehide'])
test(`storage.set ${phase}: a late write stays unknown without replay or receipt reuse`,async()=>{
  let next=0,commits=0,persisted;
  const tasks=new Map(),deliveries=[];
  const b=sandbox({send:message=>{
    if(message.kind==='request'&&message.operation==='storage.set')deliveries.push(()=>{
      persisted=structuredClone(message.payload.value);commits++;
      b.respond({...message,kind:'response',ok:true,result:{saved:true}});
    });
  },timers:{
    setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},
    clearTimeout(id){tasks.delete(id);}
  }});
  try{
    const result=b.request('storage.set',{key:'note',value:{text:'late write'}});
    const outcome=result.catch(error=>error);
    assert.equal(deliveries.length,1,'the real Bridge dispatched exactly one write');
    assert.equal(commits,0,'the receiver has not committed yet');
    if(phase==='timeout'){
      const [id,timer]=[...tasks].find(([,task])=>task.ms===8000);
      tasks.delete(id);timer.fn();
    }else await b.dispose();
    const error=await outcome;
    let read,readSettled=false;
    if(phase==='timeout'){
      read=b.request('storage.get',{key:'note'});
      read.then(()=>{readSettled=true;},()=>{readSettled=true;});
    }
    deliveries[0]();await tick();
    assert.deepEqual(persisted,{text:'late write'},'the receiver may still commit after Bridge termination');
    assert.equal(commits,1);
    assert.equal(readSettled,false,'a late write receipt must not settle the next read');
    if(read){
      const message=b.publicMessages.filter(row=>row.kind==='request').at(-1);
      b.respond({...message,kind:'response',ok:true,result:{value:persisted}});
      assert.deepEqual(await read,{value:{text:'late write'}});
    }
    assert.equal(b.publicMessages.filter(row=>row.kind==='request'&&row.operation==='storage.set').length,1,
      'neither termination nor late success replays the write');
    assert.equal(tasks.size,0);
    assert.equal(error.code,'E_OUTCOME_UNKNOWN');
  }finally{await b.dispose();}
});

for(const phase of ['timeout','pagehide'])
test(`storage.get ${phase} preserves the read-only error`,async()=>{
  let next=0;const tasks=new Map();
  const b=sandbox({timers:{setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},clearTimeout(id){tasks.delete(id);}}});
  try{
    const result=b.request('storage.get',{key:'note'});
    if(phase==='timeout')for(const {fn} of [...tasks.values()])fn();
    else await b.dispose();
    await assert.rejects(result,{code:phase==='timeout'?'E_TOOL_TIMEOUT':'E_TOOL_DISPOSED'});
  }finally{await b.dispose();}
});

test('storage.set preserves confirmed success and explicit Host rejection',async()=>{
  const b=sandbox();
  try{
    for(const ok of [true,false]){
      const result=b.request('storage.set',{key:'note',value:'saved'});
      const message=b.publicMessages.filter(row=>row.kind==='request').at(-1);
      b.respond({...message,kind:'response',ok,result:{saved:true},error:{code:'E_CAPABILITY',message:'denied'}});
      if(ok)assert.deepEqual(await result,{saved:true});
      else await assert.rejects(result,{code:'E_CAPABILITY'});
    }
  }finally{await b.dispose();}
});

for(const phase of ['timeout','pagehide'])
test(`account switch ${phase} preserves unknown outcome after dispatch`,async()=>{
  let next=0;
  const tasks=new Map();
  const loaded={protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'frame-1',
    tool:{...tool,id:'cookie-editor'}};
  const b=sandbox({loaded,timers:{
    setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},
    clearTimeout(id){tasks.delete(id);}
  }});
  try{
    const result=b.request('cookieAccount.switch',{alias:'fictional',revision:1});
    assert.equal(b.publicMessages.filter(row=>row.kind==='request'&&
      row.operation==='cookieAccount.switch').length,1);
    if(phase==='timeout'){
      const timer=[...tasks.values()].find(task=>task.ms===8000);
      assert.ok(timer);timer.fn();
    }else b.win.emit('pagehide',{});
    await assert.rejects(result,{code:'E_OUTCOME_UNKNOWN'});
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
  }finally{await b.dispose();}
});

test('late account-switch success cannot resolve a later status request',async()=>{
  let next=0;
  const tasks=new Map();
  const loaded={protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'frame-1',
    tool:{...tool,id:'cookie-editor'}};
  const b=sandbox({loaded,timers:{
    setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},
    clearTimeout(id){tasks.delete(id);}
  }});
  try{
    const switchResult=b.request('cookieAccount.switch',{alias:'fictional',revision:1});
    const sentSwitch=b.publicMessages.find(row=>row.kind==='request');
    const timer=[...tasks.values()].find(task=>task.ms===8000);
    assert.ok(timer);timer.fn();
    await assert.rejects(switchResult,{code:'E_OUTCOME_UNKNOWN'});

    let statusSettled=false;
    const status=b.request('cookieAccount.status',{});
    status.then(()=>{statusSettled=true;},()=>{statusSettled=true;});
    const sentStatus=b.publicMessages.filter(row=>row.kind==='request').at(-1);
    assert.notEqual(sentSwitch.requestId,sentStatus.requestId);
    b.respond({...sentSwitch,kind:'response',ok:true,
      result:{switched:true,verified:true,reloadRequested:true}});
    await tick();assert.equal(statusSettled,false);
    b.respond({...sentStatus,kind:'response',ok:true,result:{accounts:[]}});
    assert.deepEqual(await status,{accounts:[]});
    assert.equal(b.publicMessages.filter(row=>row.kind==='request'&&
      row.operation==='cookieAccount.switch').length,1);
  }finally{await b.dispose();}
});

test('sandbox loads large UI and fixed dependencies while rejecting a changed dependency SHA',async()=>{
  const code='/*'+'界'.repeat(750000)+'*/',sha256=createHash('sha256').update(code).digest('hex');
  for(const valid of [true,false]){
    const large={...tool,html:'<main>'+'x'.repeat(70000)+'</main>',css:'/*'+'x'.repeat(130000)+'*/',js:code,
      scripts:[{name:'large.js',code,sha256:valid?sha256:'0'.repeat(64)}]};
    const b=sandbox({autoLoad:true,loaded:{protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'large',tool:large}});
    try{
      await settle(()=>b.publicMessages.some(row=>row.kind==='status'&&['ready','error'].includes(row.state)));
      if(valid){
        assert.equal(b.publicMessages.some(row=>row.kind==='status'&&row.state==='ready'),true);
        assert.equal(b.root.innerHTML,large.html);
        assert.deepEqual(b.blobs.map(blob=>blob.size),[Buffer.byteLength(code),Buffer.byteLength(code)]);
      }else{
        assert.equal(b.blobs.length,0,'bad dependency SHA must prevent all script loads');
        assert.match(b.publicMessages.find(row=>row.kind==='status'&&row.state==='error').message,/E_TOOL_SHA/);
      }
    }finally{await b.dispose();}
  }
});

test('prepareAI binds one trusted send through async preparation without borrowing parent activation',async()=>{
  let now=0,finish,calls=0;
  const b=sandbox({clock:{now:()=>now}});
  const payload={requestId:'one',request:'Explain only',instructions:'Return data',context:{},providerGeneration:1};
  try{
    await assert.rejects(b.prepareAI(()=>{calls++;return payload;}),{code:'E_AI_GESTURE'});
    let duplicate;
    const pending=b.click(()=>{
      const first=b.prepareAI(()=>{calls++;return new Promise(resolve=>finish=resolve);});
      duplicate=b.prepareAI(()=>{calls++;return payload;});return first;
    });
    await assert.rejects(duplicate,{code:'E_AI_GESTURE'});
    now=6000;finish(payload);await tick();
    assert.equal(calls,1);assert.equal(b.port.sent.length,1);
    const sent=b.port.sent[0];assert.equal(sent.operation,'ai.generate');assert.deepEqual(sent.payload,payload);
    b.respond({...sent,kind:'response',ok:true,result:{requestId:'one',proposal:{answer:'ok'},providerGeneration:1}});
    assert.equal((await pending).proposal.answer,'ok');
    assert.equal(b.publicMessages.some(row=>row.operation==='ai.generate'),false);
  }finally{await b.dispose();}
});

test('prepareAI expires unsent preparation and stopping preparation never dispatches',async()=>{
  for(const stopped of [false,true]){
    let now=0,finish;
    const b=sandbox({clock:{now:()=>now}});
    try{
      const pending=b.click(()=>b.prepareAI(()=>new Promise(resolve=>finish=resolve)));
      now=stopped?1:8001;finish(stopped?null:{requestId:'late',request:'x',context:{}});
      if(stopped)assert.equal(await pending,null);
      else await assert.rejects(pending,{code:'E_AI_PREPARE'});
      assert.equal(b.port.sent.length,0);
    }finally{await b.dispose();}
  }
});

test('prepareAI accepts trusted Enter while Shift+Enter, IME and synthetic keys do not authorize',async()=>{
  const b=sandbox();
  try{
    for(const [options,trusted] of [[{shiftKey:true},true],[{isComposing:true},true],[{},false]])
      await assert.rejects(b.key(()=>b.prepareAI(()=>({requestId:'key'})),options,trusted),{code:'E_AI_GESTURE'});
    const sent=b.key(()=>b.prepareAI(()=>({requestId:'key'})));
    await tick();assert.equal(b.port.sent.length,1);
    const message=b.port.sent[0];
    b.respond({...message,kind:'response',ok:true,result:{requestId:'key'}});
    assert.equal((await sent).requestId,'key');
  }finally{await b.dispose();}
});

for(const phase of ['delivery','timeout','closed'])test(`dispatched AI reports unknown on ${phase} without replay`,async()=>{
  let expire;
  const b=sandbox({timers:{setTimeout(fn){expire=fn;return 1;},clearTimeout(){}}});
  try{
    if(phase==='delivery')b.port.failDelivery=true;
    const result=b.click(()=>b.prepareAI(()=>({requestId:'unknown'})));
    const rejected=assert.rejects(result,{code:'E_AI_UNKNOWN'});
    await tick();
    if(phase==='timeout')expire();
    if(phase==='closed')b.win.emit('pagehide',{});
    await rejected;
    assert.equal(b.port.sent.length,phase==='delivery'?0:1);
    assert.equal(b.publicMessages.some(row=>row.operation==='ai.generate'),false);
  }finally{await b.dispose();}
});

test('closing AI preparation or during payload cloning is known unsent',async()=>{
  for(const phase of ['preparing','cloning']){
    let finish;
    const b=sandbox();
    try{
      const result=b.click(()=>b.prepareAI(()=>phase==='preparing'?new Promise(resolve=>finish=resolve):
        {get requestId(){b.win.emit('pagehide',{});return 'closed';}}));
      const rejected=assert.rejects(result,{code:'E_AI_PREPARE'});
      if(phase==='preparing'){b.win.emit('pagehide',{});finish({requestId:'closed'});}
      await rejected;assert.equal(b.port.sent.length,0);
    }finally{await b.dispose();}
  }
});

for(const operation of ['browser.bookmarks.createOwned','browser.downloads.download']){
  test(`ordinary ${operation}: a native permission/save prompt may complete after eight seconds`,async()=>{
    let now=0,next=0;const tasks=new Map();
    const timers={setTimeout(fn,ms){const id=++next;tasks.set(id,{fn,at:now+ms});return id;},
      clearTimeout(id){tasks.delete(id);}};
    const b=sandbox({timers,clock:{now:()=>now}});
    try{
      let settled=false;
      const result=b.request(operation,{url:'https://example.org/'});
      void result.then(()=>{settled=true;},()=>{settled=true;});
      now=9000;
      for(const [id,task] of [...tasks])if(task.at<=now){tasks.delete(id);task.fn();}
      await tick();assert.equal(settled,false,'the native prompt must not expire at the ordinary RPC deadline');
      const message=b.publicMessages.find(row=>row.kind==='request');
      b.respond({...message,kind:'response',ok:true,result:{completed:true}});
      assert.deepEqual(await result,{completed:true});assert.equal(tasks.size,0);
      assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
    }finally{await b.dispose();}
  });
}

for(const phase of ['timeout','closed'])test(`ordinary Browser writes report unknown on ${phase} without replay`,async()=>{
  let expire;
  const b=sandbox({timers:{setTimeout(fn){expire=fn;return 1;},clearTimeout(){}}});
  const result=b.request('browser.bookmarks.createOwned',{url:'https://example.org/'});
  const rejection=assert.rejects(result,{code:'E_OUTCOME_UNKNOWN'});
  if(phase==='timeout')expire();else b.win.emit('pagehide',{});
  await rejection;
  assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
  await b.dispose();
});

test('R2.6 actual draft bridge retains account names but excludes React Cookie values and import text',async()=>{
  const require=createRequire(import.meta.url),React=require('react');
  const {renderToStaticMarkup}=require('react-dom/server');
  const built=buildSync({stdin:{contents:`
    export {CookieValueField} from './projects/cookie-editor/app/components/CookieEditorView.jsx';
    export {default as CookieImport} from './projects/cookie-editor/app/components/CookieImport.jsx';`,
    resolveDir:new URL('../..',import.meta.url).pathname},bundle:true,write:false,
    platform:'node',format:'cjs',external:['react','@opendesk/ui']}).outputFiles[0].text;
  const module={exports:{}};
  new Function('require','module','exports',built)(id=>id==='@opendesk/ui'
    ?{Button:props=>React.createElement('button',props)}:require(id),module,module.exports);
  const {CookieValueField,CookieImport}=module.exports;
  const html=renderToStaticMarkup(React.createElement(React.Fragment,null,
    React.createElement('input',{'aria-label':'账号名称',defaultValue:'保留账号草稿'}),
    React.createElement(CookieValueField,{}),React.createElement(CookieImport,{})));
  const {document}=parseHTML('<html><body><main>'+html+'</main></body></html>');
  const root=document.querySelector('main');
  root.querySelector('[aria-label="Cookie 值"]').value='fictional-value-not-for-recovery';
  root.querySelector('#cookie-import-source').value='sid=fictional-import-not-for-recovery';
  const b=sandbox({draftRoot:root});
  try{
    b.win.OpenDeskTool.setState({dirty:true,busy:false});
    const draft=b.publicMessages.find(row=>row.kind==='draft');
    assert.ok(draft,'the real bridge collector must run');
    assert.match(draft.text,/保留账号草稿/);
    assert.doesNotMatch(draft.text,/fictional-value|fictional-import/);
  }finally{await b.dispose();}
});

test('bridge: read-only locale data updates in place even when the selected language stays the same',async()=>{
  const localization=await createToolLocalization({sourceLocale:'zh-CN',messages:{'zh-CN':{title:'目录'},ja:{title:'目次'}}});
  const loaded={protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'frame-1',tool,locale:'ja',localization};
  const b=sandbox({loaded});
  try{
    assert.equal(b.win.OpenDeskTool.messages.messages.ja.title,'目次');
    assert(Object.isFrozen(b.win.OpenDeskTool.messages.messages.ja));
    const seen=[];b.win.OpenDeskTool.onLocaleChange(value=>seen.push(value));
    const next=structuredClone(localization);next.messages.ja.title='新しい目次';
    b.respond({...loaded,kind:'locale-changed',toolId:tool.id,localization:next});
    assert.deepEqual(seen,['ja']);assert.equal(b.win.OpenDeskTool.messages.messages.ja.title,'新しい目次');
    b.respond({...loaded,kind:'locale-changed',instance:'old-frame',toolId:tool.id,localization});
    assert.equal(b.win.OpenDeskTool.messages.messages.ja.title,'新しい目次');
    next.messages.ja.title='<script>bad</script>';
    b.respond({...loaded,kind:'locale-changed',toolId:tool.id,localization:next});
    assert.equal(b.win.OpenDeskTool.messages,null,'invalid data restores bundled source fallback');
  }finally{await b.dispose();}
});

test('bridge: one synchronous export per native click; private handshake and public fallback',async()=>{
  const b=sandbox();
  try{
    assert.equal(b.leaked,false,'later message listeners cannot steal the transferred port');
    b.click(()=>{void b.request(copy,{text:'first'});void b.request(download,{text:'second',filename:'two.txt'});});
    assert.equal(b.port.sent.length,1);assert.equal(b.port.sent[0].payload.text,'first');
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
    b.click(()=>void b.request(download,{text:'third',filename:'three.txt'}));
    assert.equal(b.port.sent.length,2,'a separate real click has its own delivery');
  }finally{await b.dispose();}
});

test('local task exports share the original one-click private export gate',async()=>{
  const b=sandbox();
  try{
    b.click(()=>{void b.request('localTasks.export',{runId:'run-1',format:'csv'});void b.request(download,{text:'second',filename:'two.txt'});});
    assert.equal(b.port.sent.length,1);
    assert.equal(b.port.sent[0].operation,'localTasks.export');
    b.synthetic(()=>void b.request('localTasks.export',{runId:'run-1',format:'jsonl'}));
    assert.equal(b.port.sent.length,1,'synthetic events require the original Host review');
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,2);
  }finally{await b.dispose();}
});

test('bridge: a label-forwarded trusted click cannot replenish one consumed input',async()=>{
  const b=sandbox();
  try{
    b.click(()=>void b.request(copy,{text:'label'}),123.5);
    b.click(()=>void b.request(download,{text:'forwarded',filename:'two.txt'}),123.5);
    assert.equal(b.port.sent.length,1);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1,
      'forwarded control must use the existing Host review');
    b.click(()=>void b.request(copy,{text:'next independent input'}),124);
    assert.equal(b.port.sent.length,2);
  }finally{await b.dispose();}
});

test('bridge: synthetic/replayed events, background and microtasks after dispatch do not attest clicks',async()=>{
  const b=sandbox();
  try{
    void b.request();b.synthetic(()=>void b.request());
    let saved;
    b.click(event=>{saved=event;});
    void b.request();
    b.synthetic(()=>void b.request(),saved);
    await b.click(()=>Promise.resolve().then(()=>void b.request()));
    assert.equal(b.port.sent.length,0);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,5);
    b.click(()=>void b.request('storage.get',{key:'notes'}));
    assert.equal(b.port.sent.length,0,'only the two export operations may use the port');
  }finally{await b.dispose();}
});

test('bridge: a microtask still inside native dispatch may consume that click exactly once',async()=>{
  const b=sandbox();
  try{
    await b.dispatchMicrotask(()=>{void b.request();void b.request();});
    assert.equal(b.port.sent.length,1);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
  }finally{await b.dispose();}
});

test('bridge: captured getters and port functions withstand prototype tampering',async()=>{
  const b=sandbox(),post=Port.prototype.postMessage,close=Port.prototype.close;
  try{
    Object.defineProperty(b.NativeEvent.prototype,'currentTarget',{get:()=>b.win,configurable:true});
    Object.defineProperty(b.NativeEvent.prototype,'timeStamp',{get:()=>Math.random(),configurable:true});
    Object.defineProperty(b.NativeEvent.prototype,'isTrusted',{get:()=>true,configurable:true});
    b.NativeEvent.prototype.stopImmediatePropagation=()=>{};
    b.realm.Reflect.apply=()=>assert.fail('tool intercepted native invocation');
    b.realm.Function.prototype.call=()=>assert.fail('tool intercepted call');
    b.realm.Function.prototype.apply=()=>assert.fail('tool intercepted apply');
    Port.prototype.postMessage=()=>assert.fail('tool intercepted private port');
    Port.prototype.close=()=>assert.fail('tool intercepted private close');
    b.synthetic(()=>void b.request());
    b.click(event=>{
      Object.defineProperty(event,'currentTarget',{value:null});
      void b.request();
    });
    assert.equal(b.port.sent.length,1);
    void b.request();assert.equal(b.port.sent.length,1,'fake getter cannot extend dispatch');
    await b.dispose();assert.equal(b.port.closed,true);
    b.click(()=>void b.request());assert.equal(b.port.sent.length,1,'pagehide permanently revokes the channel');
  }finally{Port.prototype.postMessage=post;Port.prototype.close=close;await b.dispose();}
});

test('bridge: lost export acknowledgement is unknown and never falls back to window delivery',async()=>{
  let expire;
  const b=sandbox({timers:{setTimeout:callback=>{expire=callback;return 1;},clearTimeout(){}}});
  try{
    const result=b.click(()=>b.request());expire();
    await assert.rejects(result,{code:'E_OUTCOME_UNKNOWN'});
    assert.equal(b.port.sent.length,1);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,0);
  }finally{await b.dispose();}
});

test('bridge: a failed private send does not replay through the public channel',async()=>{
  const post=Port.prototype.postMessage;
  let b;
  try{
    Port.prototype.postMessage=()=>{throw Error('delivery unknown');};
    b=sandbox();Port.prototype.postMessage=post;
    await assert.rejects(b.click(()=>b.request()),{code:'E_OUTCOME_UNKNOWN'});
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,0);
  }finally{Port.prototype.postMessage=post;await b?.dispose();}
});

function acknowledge(b,message,result={exported:true}){
  b.respond({...message,kind:'response',ok:true,result});
}
function preparedSandbox(options={}){
  const b=sandbox(options);
  b.port.peer.onmessage=({data})=>acknowledge(b,data);
  return b;
}
test('prepareText: fresh async read, single-read getters and one canonical send allocated after reads',async()=>{
  let b,filenameReads=0,textReads=0;
  b=preparedSandbox({send:message=>{
    if(message.kind==='request')queueMicrotask(()=>acknowledge(b,message,{text:'fresh storage bytes'}));
  }});
  try{
    const result=await b.click(()=>b.prepare(async()=>{
      const fresh=await b.win.OpenDeskTool.request('storage.get',{key:'notes'});
      return {get filename(){filenameReads++;return 'notes.json';},get text(){textReads++;return fresh.text;}};
    }));
    assert.deepEqual(result,{exported:true});
    const reads=b.publicMessages.filter(row=>row.kind==='request');
    assert.equal(reads.length,1);assert.equal(reads[0].requestId,'1');
    assert.equal(b.port.sent.length,1);assert.equal(b.port.sent[0].requestId,'2');
    assert.equal(b.port.sent[0].operation,download);
    assert.deepEqual(b.port.sent[0].payload,normalizeBrowserOperation(download,{filename:'notes.json',text:'fresh storage bytes'}));
    assert.equal(filenameReads,1);assert.equal(textReads,1);
  }finally{await b.dispose();}
});

test('prepareText: helper and text share clicks in both directions, including forwarded labels',async()=>{
  const b=preparedSandbox();let called=0;
  try{
    await b.click(async()=>{
      const first=b.prepare(()=>({filename:'one.txt',text:'first'}));
      void b.request(download,{filename:'second.txt',text:'review'});
      await first;
    },100);
    await assert.rejects(b.click(()=>b.prepare(()=>{called++;}),100),{code:'E_EXPORT_GESTURE'});
    let denied;
    b.click(()=>{
      void b.request(download,{filename:'direct.txt',text:'direct'});
      denied=b.prepare(()=>{called++;});
    },101);
    await assert.rejects(denied,{code:'E_EXPORT_GESTURE'});
    await assert.rejects(b.click(()=>b.prepare(()=>{called++;}),101),{code:'E_EXPORT_GESTURE'});
    // An intervening input cannot make an older forwarded label reusable.
    await assert.rejects(b.click(()=>b.prepare(()=>{called++;}),100),{code:'E_EXPORT_GESTURE'});
    assert.equal(called,0);assert.equal(b.port.sent.length,2);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
  }finally{await b.dispose();}
});

test('prepareText: background, synthetic, expired dispatch, missing port and Cookie capability never invoke factory',async()=>{
  let called=0;
  const factory=()=>{called++;return {filename:'no.txt',text:'no'};};
  const b=preparedSandbox();
  try{
    await assert.rejects(b.prepare(factory),{code:'E_EXPORT_GESTURE'});
    await assert.rejects(b.synthetic(()=>b.prepare(factory)),{code:'E_EXPORT_GESTURE'});
    b.click(()=>{});
    await assert.rejects(b.prepare(factory),{code:'E_EXPORT_GESTURE'});
    await assert.rejects(b.click(()=>Promise.resolve().then(()=>b.prepare(factory))),{code:'E_EXPORT_GESTURE'});
    assert.equal(b.port.sent.length,0);
  }finally{await b.dispose();}
  for(const options of [
    {loaded:{protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'cookies',tool:{...tool,capabilities:['user.export','browser.cookies.read']}}},
    {port:null}
  ]){
    // A handshake with no transferred endpoint is a supported older Host.
    const instance=sandbox(options.port===null?{loaded:{protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'old-host',tool,withoutPort:true}}:options);
    try{
      await assert.rejects(instance.click(()=>instance.prepare(factory)),{code:'E_EXPORT_GESTURE'});
      assert.equal(instance.port.sent.length,0);
    }finally{await instance.dispose();}
  }
  assert.equal(called,0);
});

test('prepareText: throw, reject, invalid factory, extra keys, unsafe filename and byte overflow never send',async()=>{
  const b=preparedSandbox(),failure=new Error('fresh read failed');
  const factories=[
    ()=>{throw failure;},()=>Promise.reject(failure),null,
    ()=>({filename:'x.txt',text:'bytes',extra:true}),
    ()=>Object.defineProperty({filename:'x.txt',text:'bytes'},'hidden',{value:true}),
    ()=>({filename:'x.txt',text:'bytes',[Symbol('extra')]:true}),
    ()=>({filename:'../x.txt',text:'bytes'}),()=>({filename:'x.txt',text:'中'.repeat(53334)}),
    ()=>({filename:'x.txt',text:''}),()=>undefined,
    ()=>Object.defineProperty({},'then',{get(){throw failure;}}),
    ()=>{const value=Promise.resolve({filename:'x.txt',text:'bytes'});Object.defineProperty(value,'constructor',{get(){throw failure;}});return value;}
  ];
  try{
    for(const factory of factories)await assert.rejects(b.click(()=>b.prepare(factory)));
    assert.equal(b.port.sent.length,0);assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,0);
  }finally{await b.dispose();}
});

test('prepareText: a factory unknown read outcome is a known unsent export failure',async()=>{
  const b=preparedSandbox(),cause=Object.assign(new Error('read outcome unknown'),{code:'E_OUTCOME_UNKNOWN'});
  try{
    await assert.rejects(b.click(()=>b.prepare(()=>Promise.reject(cause))),error=>{
      assert.equal(error.code,'E_EXPORT_PREPARE');assert.equal(error.cause,cause);return true;
    });
    assert.equal(b.port.sent.length,0);
  }finally{await b.dispose();}
});

test('prepareText: thenable resolves once; getter reentry cannot obtain another reservation',async()=>{
  const b=preparedSandbox();let thenReads=0,reentry,fieldReads=0;
  try{
    await b.click(()=>b.prepare(()=>{
      reentry=b.prepare(()=>assert.fail('nested factory must not run'));
      return {get then(){thenReads++;return (resolve,reject)=>{
        resolve({filename:'first.txt',get text(){fieldReads++;return 'first';}});
        resolve({filename:'second.txt',text:'second'});reject(new Error('late rejection'));
      };}};
    }));
    await assert.rejects(reentry,{code:'E_EXPORT_GESTURE'});
    assert.equal(thenReads,1);assert.equal(fieldReads,1);
    assert.equal(b.port.sent.length,1);assert.equal(b.port.sent[0].payload.text,'first');
  }finally{await b.dispose();}
});

test('prepareText: immutable Promise constructor/species protects private observers from tool prototypes',async()=>{
  const b=preparedSandbox(),P=b.realm.Promise;let stolen=0;
  try{
    Object.defineProperty(P.prototype,'constructor',{configurable:true,get(){stolen++;throw Error('stolen constructor');}});
    Object.defineProperty(P,Symbol.species,{configurable:true,get(){stolen++;throw Error('stolen species');}});
    P.prototype.then=()=>{stolen++;throw Error('stolen private handlers');};
    P.resolve=P.reject=()=>assert.fail('mutable Promise static used');
    b.realm.globalThis.Promise=function(){assert.fail('mutable Promise ctor used');};
    await b.click(()=>b.prepare(()=>({filename:'safe.txt',text:'safe'})));
    assert.equal(stolen,0);assert.equal(b.port.sent.length,1);
  }finally{await b.dispose();}
});

for(const hook of ['then','ownKeys','filename','text'])test('prepareText: '+hook+' getter reentry cannot regain the spent click',async()=>{
  const b=preparedSandbox();let nested,reads=0;
  const reenter=()=>{
    reads++;
    nested=b.prepare(()=>assert.fail('getter reentry obtained a reservation'));
    void b.request(download,{filename:'review.txt',text:'review'});
  };
  try{
    await b.click(()=>b.prepare(()=>{
      const data={filename:'one.txt',text:'one'};
      if(hook==='then')return {get then(){reenter();return resolve=>resolve(data);}};
      if(hook==='ownKeys')return new Proxy(data,{ownKeys(target){reenter();return Reflect.ownKeys(target);}});
      return Object.defineProperty(data,hook,{get(){reenter();return hook==='filename'?'one.txt':'one';}});
    }));
    await assert.rejects(nested,{code:'E_EXPORT_GESTURE'});
    assert.equal(reads,1);assert.equal(b.port.sent.length,1);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,1);
  }finally{await b.dispose();}
});

test('prepareText: concurrent preparations bind payloads and allocate IDs in delivery order',async()=>{
  const b=preparedSandbox();let release;
  try{
    const slow=b.click(()=>b.prepare(()=>new Promise(resolve=>{release=resolve;})));
    await b.click(()=>b.prepare(()=>({filename:'fast.txt',text:'fast'})));
    release({filename:'slow.txt',text:'slow'});await slow;
    assert.deepEqual(b.port.sent.map(row=>[row.requestId,row.payload.filename]),[['1','fast.txt'],['2','slow.txt']]);
  }finally{await b.dispose();}
});

test('prepareText: captured timers, monotonic clock receiver, collections and finite check survive replacement',async()=>{
  let time=100;
  const tasks=new Map(),clock={now(){assert.equal(this,clock);return time;}};
  let next=0;
  const b=preparedSandbox({clock,timers:{setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},clearTimeout(id){tasks.delete(id);}}});
  try{
    const sabotage=()=>assert.fail('tool mutable intrinsic used for private state');
    b.realm.globalThis.setTimeout=b.realm.globalThis.clearTimeout=sabotage;
    b.realm.globalThis.performance={now:sabotage};clock.now=sabotage;
    b.realm.Number.isFinite=sabotage;
    for(const name of ['get','set','delete','forEach','clear'])b.realm.Map.prototype[name]=sabotage;
    for(const name of ['add','has','delete','forEach','clear'])b.realm.Set.prototype[name]=sabotage;
    let release;
    const result=b.click(()=>b.prepare(()=>new Promise(resolve=>{release=resolve;})));
    assert.equal([...tasks.values()][0].ms,8000);
    time+=5;release({filename:'safe.txt',text:'safe'});await result;
    assert.equal(tasks.size,0);assert.equal(b.port.sent.length,1);
    const pending=b.click(()=>b.prepare(()=>new Promise(()=>{})));
    await b.dispose();await assert.rejects(pending,{code:'E_TOOL_DISPOSED'});
  }finally{await b.dispose();}
});

for(const phase of ['factory-block','getter-block','late-resolve','timer-fired','closed'])
test('prepareText: '+phase+' terminates without sending or fallback',async()=>{
  let time=100,next=0;
  const tasks=new Map(),b=preparedSandbox({clock:{now:()=>time},
    timers:{setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},clearTimeout(id){tasks.delete(id);}}});
  let release;
  try{
    const result=b.click(()=>b.prepare(()=>{
      if(phase==='factory-block'){time+=8000;return {filename:'late.txt',text:'late'};}
      if(phase==='getter-block')return {filename:'late.txt',get text(){time+=8000;return 'late';}};
      return new Promise(resolve=>{release=resolve;});
    }));
    if(phase==='late-resolve')time+=8001;
    if(phase==='timer-fired')for(const {fn} of [...tasks.values()])fn();
    if(phase==='closed')await b.dispose();
    release?.({filename:'late.txt',text:'late'});await assert.rejects(result,{code:phase==='closed'?'E_TOOL_DISPOSED':'E_TOOL_TIMEOUT'});
    await tick();assert.equal(b.port.sent.length,0);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,0);
  }finally{await b.dispose();}
});

for(const phase of ['deadline','pagehide','throw'])test(`prepareText: real same-realm timeout lookup ${phase} cannot bypass final send check`,async()=>{
  let time=100,next=0,lookups=0;
  const tasks=new Map(),failure=new Error('timeout lookup failed');
  const b=preparedSandbox({clock:{now:()=>time},timers:{
    setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},clearTimeout(id){tasks.delete(id);}
  }});
  const hasOwn=b.realm.Object.hasOwn;
  try{
    b.realm.Object.hasOwn=(object,name)=>{
      const result=hasOwn(object,name);
      if(name===download){
        lookups++;
        if(phase==='deadline')time+=9000;
        if(phase==='pagehide')b.win.emit('pagehide',{});
        if(phase==='throw')throw failure;
      }
      return result;
    };
    const result=b.click(()=>b.prepare(()=>({filename:'blocked.txt',text:'never sent'})));
    await tick();
    assert.equal(lookups,1,'the actual timeout lookup must execute the mutated same-realm Object.hasOwn');
    assert.equal(tasks.size,0,'both preparation and request timers must be cleared');
    await assert.rejects(result,phase==='throw'?error=>error===failure:
      {code:phase==='deadline'?'E_TOOL_TIMEOUT':'E_TOOL_DISPOSED'});
    let responseReads=0;
    b.respond({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'response',instance:'frame-1',toolId:tool.id,requestId:'1',
      get ok(){responseReads++;return true;}});
    assert.equal(responseReads,0,'a blocked request must be removed from waiting');
    await tick();
    assert.equal(b.port.sent.length,0);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,0);
    if(phase!=='pagehide'){
      b.realm.Object.hasOwn=hasOwn;
      await b.click(()=>b.prepare(()=>({filename:'next.txt',text:'fresh click'})));
      assert.equal(b.port.sent.length,1,'a new click may start a new request');
      assert.equal(b.port.sent[0].requestId,'2');
      assert.equal(tasks.size,0);
    }
  }finally{await b.dispose();}
});

for(const operation of [copy,download,'prepareText','tool.storage.get'])test(`bridge: pagehide settles ${operation} with an explicit outcome and no retry`,async()=>{
  let next=0;const tasks=new Map();
  const b=sandbox({timers:{
    setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},clearTimeout(id){tasks.delete(id);}
  }});
  try{
    const exported=operation!=='tool.storage.get';
    const result=operation==='prepareText'?
      b.click(()=>b.prepare(()=>({filename:'sent.txt',text:'sent'}))):
      b.click(()=>b.request(operation,operation===download?{filename:'sent.txt',text:'sent'}:{text:'sent'}));
    await tick();
    assert.equal(b.port.sent.length,exported?1:0);
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,exported?0:1);
    assert.equal(tasks.size,1,'only the receipt timer remains');
    const lateTimers=[...tasks.values()];
    await b.dispose();
    await assert.rejects(result,{code:exported?'E_OUTCOME_UNKNOWN':'E_TOOL_DISPOSED'});
    assert.equal(tasks.size,0);
    for(const {fn} of lateTimers)fn();
    for(const message of b.port.sent)acknowledge(b,message);
    await tick();
    assert.equal(b.port.sent.length,exported?1:0,'closing never replays a request');
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,exported?0:1);
  }finally{await b.dispose();}
});

test('prepareText: after send a lost acknowledgement remains unknown and never replays',async()=>{
  let next=0;const tasks=new Map();
  const b=sandbox({timers:{setTimeout(fn,ms){tasks.set(++next,{fn,ms});return next;},clearTimeout(id){tasks.delete(id);}}});
  try{
    const result=b.click(()=>b.prepare(()=>({filename:'sent.txt',text:'sent'})));
    await tick();assert.equal(b.port.sent.length,1);
    for(const {fn} of [...tasks.values()])fn();
    await assert.rejects(result,{code:'E_OUTCOME_UNKNOWN'});
    assert.equal(b.publicMessages.filter(row=>row.kind==='request').length,0);
  }finally{await b.dispose();}
});

async function hostFixture(t,{capabilities=tool.capabilities,providerRuntime,openAIProviderSettings,installEpoch,
  toolOverrides={},foundationClient,currentPageTarget,fetcher=officialFixtureFetch,lockManager={request:(_key,run)=>run()}}={}){
  const installed={...tool,capabilities,...toolOverrides};
  const descriptors=new Map(['window','navigator','location','MessageChannel'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  const win=new Events(),copied=[],downloads=[],calls=[],store=new Map([[SIDEBAR_TOOL_STORE,[installed]]]);
  if(installEpoch||providerRuntime||capabilities.includes('ai.generate')||capabilities.includes('page.module'))
    store.set(TOOL_REVOCATION_EPOCHS_STORE,{[installed.id]:installEpoch??'ai-install-epoch'});
  const {document:doc}=parseHTML('<html><body></body></html>');
  const create=doc.createElement.bind(doc);
  doc.createElement=tag=>{
    const node=create(tag);
    if(tag==='iframe')Object.defineProperty(node,'contentWindow',{value:{sent:[],ports:[],postMessage(message,origin,ports=[]){
      this.sent.push(message);this.ports.push(...ports);this.receive?.(message);
    }}});
    return node;
  };
  Object.defineProperty(globalThis,'window',{configurable:true,value:win});
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userActivation:{isActive:true},clipboard:{writeText:async text=>copied.push(text)}}});
  Object.defineProperty(globalThis,'location',{configurable:true,value:{href:'chrome-extension://test/sidepanel.html?hostInstanceId=01234567-89ab-4def-8123-456789abcdef'}});
  Object.defineProperty(globalThis,'MessageChannel',{configurable:true,value:Channel});
  const changed=new Events();
  const api={runtime:{getURL:p=>'chrome-extension://test/'+p,async sendMessage(message){
    if(message.protocol!==BROWSER_HOST_PROTOCOL)return {ok:true,data:{}};
    calls.push(structuredClone(message));
    if(message.operation==='browser.intent.confirm')return {ok:true,data:{approvalRef:'exact-intent'}};
    assert.equal(message.approvalRef,'exact-intent');return {ok:true,data:{authorized:true}};
  }},downloads:{async download(args){downloads.push(args);return 91;}},storage:{
    session:{async get(){return {};},async remove(){}},
    onChanged:{addListener:fn=>changed.addEventListener('change',fn),removeListener:fn=>changed.removeEventListener('change',fn)},
    local:{async get(key){return Object.fromEntries((Array.isArray(key)?key:[key]).map(name=>[name,structuredClone(store.get(name))]));},
      async set(rows){for(const [key,value] of Object.entries(rows))store.set(key,structuredClone(value));},async remove(key){store.delete(key);}}
  }};
  const view=createSidebarToolsView(),runtime={frameRoot:doc.createElement('div'),settingsControl:doc.createElement('button')};
  doc.body.append(runtime.frameRoot,runtime.settingsControl);view.attachRuntime(runtime);
  const settingsCalls=[];
  const host=createSidebarTools({api,doc,view,providerRuntime,foundationClient,currentPageTarget,
    openAIProviderSettings:(...args)=>{settingsCalls.push(args);return openAIProviderSettings?.(...args);},
    taskWorkbench:{},lockManager,fetcher});
  t.after(()=>{host.dispose();view.dispose();for(const [key,descriptor] of descriptors){
    if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
  }});
  await host.ready;host.setVisible(true);host.openTool(installed.id);
  const frame=runtime.frameRoot.children[0];await frame.onload();
  const loaded=frame.contentWindow.sent[0],port=frame.contentWindow.ports[0];
  const envelope=(operation,payload,id)=>({protocol:loaded.protocol,kind:'request',toolId:installed.id,instance:loaded.instance,
    operation,payload,requestId:String(id)});
  return {host,api,store,frame,loaded,port,view,copied,downloads,calls,settingsCalls,
    windowMessage(data){win.emit('message',{origin:'null',source:frame.contentWindow,data});},
    review:()=>!view.fields['sidebar-tool-action-review'].hidden,
    privateRequest(operation,payload,id){port.postMessage(envelope(operation,payload,id));},
    windowRequest(operation,payload,id,extra={}){win.emit('message',{origin:'null',source:frame.contentWindow,
      data:{...envelope(operation,payload,id),...extra}});},
    response(id){return frame.contentWindow.sent.find(row=>row.kind==='response'&&row.requestId===String(id));},
    change(key,value){store.set(key,value);changed.emit('change',{[key]:{newValue:value}},'local');}
  };
}

async function appPageHostFixture(t,dispatch){
  const sourceUtf8='async function main(){return 1;}',page={format:'opendesk.page-install.v1',
    programId:'app.'+tool.id,version:tool.version,title:tool.title,revision:1,entryFormat:'async-main',
    sourceUtf8,sourceHash:await digestUtf8(sourceUtf8),pageRules:{matches:['https://example.com/*'],
      excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'}};
  const held=new Set(),lockManager={async request(name,run){
    assert.equal(held.has(name),false,'Page handler storage must not wait on its caller’s tool lock');
    held.add(name);try{return await run();}finally{held.delete(name);}
  }};
  const target={tabId:1,windowId:2,documentId:'page-doc',url:'https://example.com/article'};
  const currentPageTarget={snapshot:target,capture:()=>({...target}),async revalidate(captured){
    assert.deepEqual(captured,target,'the captured document must remain current');
  }};
  let f;
  f=await hostFixture(t,{capabilities:['page.module','storage.local'],lockManager,currentPageTarget,
    toolOverrides:{pageModule:{...page,packageHash:await digest(page)}},foundationClient:{
      request:async(type,payload)=>{
        assert.equal(type,'requestAppPage');
        return dispatch({f,payload,lockManager,target});
      }}});
  return f;
}

test('app Page request handler can await a private storage write without a nested caller lock',async t=>{
  const f=await appPageHostFixture(t,async({f,payload,lockManager})=>{
    const owner={toolId:payload.toolId,packageHash:payload.packageHash,installEpoch:payload.installEpoch};
    const saved=await appPageStorage({api:f.api,owner,operation:'storage.set',
      payload:{key:'settings',value:{hidden:true},ifMatch:await appPageEtag(null)},authorize:async()=>{},lockManager});
    return {saved:saved.saved};
  });
  f.windowRequest('page.request',{operation:'settings.save',payload:{}},'page-write');
  await settle(()=>f.response('page-write'));
  assert.equal(f.response('page-write').ok,true,JSON.stringify(f.response('page-write')));
  assert.deepEqual(f.response('page-write').result,{saved:true});
  assert.deepEqual(f.store.get(sidebarToolStorageKey(tool.id)),{settings:{hidden:true}});
});

test('app Page request cannot deliver a success after its installation epoch changes',async t=>{
  const f=await appPageHostFixture(t,async({f})=>{
    f.store.set(TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:'replacement-epoch'});return {saved:true};
  });
  f.windowRequest('page.request',{operation:'settings.save',payload:{}},'page-replaced');
  await settle(()=>f.response('page-replaced'));
  assert.equal(f.response('page-replaced').ok,false);
  assert.match(f.response('page-replaced').error.code,/^E_TOOL(?:_CHANGED)?$/);
});

test('AI settings: sandbox sends a synchronous fixed action only on its original private port',async()=>{
  const b=sandbox();
  try{
    assert.equal(typeof b.win.OpenDeskTool.openAISettings,'function','the public settings action must exist');
    assert.equal(b.win.OpenDeskTool.openAISettings(),false);
    assert.equal(b.synthetic(()=>b.win.OpenDeskTool.openAISettings()),false);
    for(let i=0;i<2;i++){
      assert.equal(b.click(()=>b.win.OpenDeskTool.openAISettings()),true,'returns a boolean, never a Promise');
      assert.equal(b.port.sent.length,i+1);
      const message=b.port.sent[i];
      assert.deepEqual(Object.keys(message).sort(),['instance','kind','protocol','requestId','toolId']);
      assert.equal(message.protocol,SIDEBAR_TOOL_PROTOCOL);assert.equal(message.kind,'open-ai-settings');
      assert.equal(message.instance,'frame-1');assert.equal(message.toolId,tool.id);
      assert.match(message.requestId,/^[1-9]\d*$/);
      if(i)assert.ok(Number(message.requestId)>Number(b.port.sent[i-1].requestId));
    }
    assert.equal(b.publicMessages.some(row=>row.kind==='open-ai-settings'||row.operation==='ai.generate'),false);
    assert.equal(b.port.sent.some(row=>row.operation==='ai.generate'),false);
  }finally{await b.dispose();}
});

test('AI settings: sandbox rejects microtasks, late calls and calls after pagehide',async()=>{
  const b=sandbox();
  try{
    assert.equal(typeof b.win.OpenDeskTool.openAISettings,'function');
    await b.click(()=>Promise.resolve().then(()=>assert.equal(b.win.OpenDeskTool.openAISettings(),false)));
    b.click(()=>{});await tick();
    assert.equal(b.win.OpenDeskTool.openAISettings(),false);
    await b.dispose();
    assert.equal(b.click(()=>b.win.OpenDeskTool.openAISettings()),false);
    assert.equal(b.port.sent.length,0);
    assert.equal(b.publicMessages.some(row=>row.kind==='open-ai-settings'),false);
  }finally{await b.dispose();}
});

const settingsAction=(f,requestId='1')=>({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'open-ai-settings',
  instance:f.loaded.instance,toolId:tool.id,requestId});
const openConversation=f=>f.windowMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'conversation-state',
  instance:f.loaded.instance,toolId:tool.id,visible:true,open:true});

test('AI settings: Host opens the unique settings callback once without generating or reviewing',async t=>{
  const f=await hostFixture(t,{capabilities:['ai.generate']});openConversation(f);
  f.port.postMessage(settingsAction(f));
  await settle(()=>f.settingsCalls.length);
  assert.deepEqual(f.settingsCalls,[[]],'fixed settings action forwards no caller payload');
  f.port.postMessage(settingsAction(f));await tick();await tick();
  assert.equal(f.settingsCalls.length,1,'a replay cannot reopen settings');
  assert.equal(f.calls.length,0,'settings must not invoke ai.generate or a Browser operation');
  assert.equal(f.review(),false);
});

for(const reason of ['window','protocol','instance','tool','payload','extra','numeric-id','invalid-id'])
test(`AI settings: Host rejects ${reason} forgery`,async t=>{
  const f=await hostFixture(t,{capabilities:['ai.generate']});openConversation(f);
  const message=settingsAction(f);
  if(reason==='protocol')message.protocol='spoof';
  if(reason==='instance')message.instance='another-instance';
  if(reason==='tool')message.toolId='another-tool';
  if(reason==='payload')message.payload={};
  if(reason==='extra')message.verifiedGesture=true;
  if(reason==='numeric-id')message.requestId=1;
  if(reason==='invalid-id')message.requestId='NaN';
  if(reason==='window')f.windowMessage(message);else f.port.postMessage(message);
  await tick();await tick();
  assert.equal(f.settingsCalls.length,0);assert.equal(f.calls.length,0);assert.equal(f.review(),false);
});

for(const reason of ['capability','conversation-closed','conversation-hidden','hidden','closed','epoch','disabled','uninstalled','replaced','disposed'])
test(`AI settings: Host rejects ${reason} state`,async t=>{
  const f=await hostFixture(t,{capabilities:reason==='capability'?[]:['ai.generate']});openConversation(f);
  if(reason.startsWith('conversation-'))f.windowMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'conversation-state',
    instance:f.loaded.instance,toolId:tool.id,visible:reason!=='conversation-hidden',open:reason!=='conversation-closed'});
  if(reason==='hidden')f.host.setVisible(false);
  if(reason==='closed')f.host.closeTool();
  if(reason==='epoch')f.store.set(TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:'revoked'});
  if(reason==='disabled')f.store.set(SIDEBAR_TOOL_ENABLE_STORE,{[tool.id]:false});
  if(reason==='uninstalled')f.store.set(SIDEBAR_TOOL_STORE,[]);
  if(reason==='replaced')f.store.set(SIDEBAR_TOOL_STORE,[{...f.loaded.tool,version:'2.0.0'}]);
  if(reason==='disposed')f.host.dispose();
  f.port.postMessage(settingsAction(f));await tick();await tick();
  assert.equal(f.settingsCalls.length,0);assert.equal(f.calls.length,0);assert.equal(f.review(),false);
});

for(const reason of ['conversation','instance','epoch','disabled','uninstalled','disposed'])
test(`AI settings: Host rechecks ${reason} after awaiting installed state`,async t=>{
  const f=await hostFixture(t,{capabilities:['ai.generate']});openConversation(f);
  const get=f.api.storage.local.get;
  let resume,entered=false;
  const gate=new Promise(resolve=>{resume=resolve;});
  f.api.storage.local.get=async key=>{
    // Snapshot before yielding: the Host must recheck lifecycle and saved state,
    // rather than treating a previously valid installation as current authority.
    const saved=await get(key);entered=true;await gate;return saved;
  };
  try{
    f.port.postMessage(settingsAction(f));await tick();await tick();
    assert.equal(entered,true,'settings must check the installed state before opening');
    if(reason==='conversation')f.windowMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'conversation-state',
      instance:f.loaded.instance,toolId:tool.id,visible:true,open:false});
    if(reason==='instance')f.host.closeTool();
    if(reason==='epoch')f.change(TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:'revoked'});
    if(reason==='disabled')f.change(SIDEBAR_TOOL_ENABLE_STORE,{[tool.id]:false});
    if(reason==='uninstalled')f.change(SIDEBAR_TOOL_STORE,[]);
    if(reason==='disposed')f.host.dispose();
  }finally{resume();f.api.storage.local.get=get;}
  await tick();await tick();
  assert.equal(f.settingsCalls.length,0);assert.equal(f.calls.length,0);
});

test('AI send uses saved Provider once without review and rejects background or revoked senders',async t=>{
  let sends=0;
  const providerRuntime={settingsSnapshot:()=>({source:'local_codex',generation:1}),subscribeSettings:()=>()=>{},
    acquire:()=>({planner:{snapshot:()=>({})},dispose(){},cancelInference:async()=>({}),
      async requestStructured({request}){sends++;return {proposal:{answer:request},metadata:{}};}})};
  const f=await hostFixture(t,{capabilities:['ai.generate'],providerRuntime});
  const payload={requestId:'send-one',request:'Explain only',instructions:'Return data',context:{},providerGeneration:1};
  const response=async id=>{await settle(()=>f.response(id)||f.review());
    assert.equal(f.review(),false,'ordinary Chat must never open the extra Provider review');return f.response(id);};
  f.privateRequest('ai.generate',payload,1);
  const first=await response(1);
  assert.equal(first.ok,true,JSON.stringify(first.error));
  assert.deepEqual(first.result.proposal,{answer:'Explain only'});
  assert.equal(sends,1);
  navigator.userActivation.isActive=true;
  f.windowRequest('ai.generate',{...payload,requestId:'background'},2,{verifiedGesture:true,userActivation:true});
  assert.equal((await response(2)).error.code,'E_USER_GESTURE_REQUIRED');
  assert.equal(sends,1,'ambient parent activation and caller flags cannot manufacture a user send');
  navigator.userActivation.isActive=true;
  f.change(TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:'changed'});
  f.privateRequest('ai.generate',{...payload,requestId:'revoked'},3);
  await tick();await tick();
  assert.equal(sends,1,'revoking the installed instance cannot send');
});

for(const reason of ['capability','disabled','generation','replaced-package'])
test(`AI direct send retains ${reason} protection`,async t=>{
  let sends=0;
  const providerRuntime={settingsSnapshot:()=>({source:'local_codex',generation:1}),subscribeSettings:()=>()=>{},
    acquire:()=>({planner:{snapshot:()=>({})},dispose(){},cancelInference:async()=>({}),
      async requestStructured(){sends++;return {proposal:{},metadata:{}};}})};
  const f=await hostFixture(t,{capabilities:reason==='capability'?[]:['ai.generate'],providerRuntime});
  if(reason==='disabled')f.store.set(SIDEBAR_TOOL_ENABLE_STORE,{[tool.id]:false});
  if(reason==='replaced-package')f.store.set(SIDEBAR_TOOL_STORE,[{...f.loaded.tool,version:'2.0.0'}]);
  f.privateRequest('ai.generate',{requestId:'denied',request:'Explain only',instructions:'Return data',context:{},
    providerGeneration:reason==='generation'?2:1},1);
  await settle(()=>f.response(1));
  assert.equal(f.response(1).ok,false);
  assert.equal(f.response(1).error.code,{capability:'E_CAPABILITY',disabled:'E_TOOL_DISABLED',
    generation:'E_MODEL_STALE','replaced-package':'E_TOOL_CHANGED'}[reason]);
  assert.equal(sends,0);assert.equal(f.review(),false);
});

test('host + bridge: trusted click uses the same exact Host intent then one frontend sink',async t=>{
  const f=await hostFixture(t);
  const b=sandbox({loaded:f.loaded,port:f.port,send:message=>f.windowRequest(message.operation,message.payload,message.requestId)});
  f.frame.contentWindow.receive=message=>b.respond(message);
  t.after(()=>b.dispose());
  await b.click(()=>b.win.OpenDeskSDK.browser.clipboard.writeText('中文 exact bytes'));
  // The SDK promise is tracked separately here because it calls the real facade.
  assert.deepEqual(f.copied,['中文 exact bytes']);assert.equal(f.review(),false);
  await b.click(()=>b.win.OpenDeskSDK.browser.downloads.text({text:'正文',filename:'notes.md'}));
  assert.equal(f.downloads.length,1);assert.equal(f.downloads[0].saveAs,false);assert.equal(f.review(),false);
  assert.equal(f.calls.length,4);
  for(let i=0;i<4;i+=2){
    assert.equal(f.calls[i].operation,'browser.intent.confirm');
    assert.deepEqual(f.calls[i].targetArgs,f.calls[i+1].args);
    assert.equal(f.calls[i+1].approvalRef,'exact-intent');
    for(const key of ['packageHash','toolInstance','hostInstanceId','installEpoch','toolVersion'])
      assert.equal(f.calls[i][key],f.calls[i+1][key]);
  }
});

test('host + bridge: prepared clipboard writes fresh Markdown once without review',async t=>{
  const f=await hostFixture(t);
  const b=sandbox({loaded:f.loaded,port:f.port,send:message=>f.windowRequest(message.operation,message.payload,message.requestId)});
  f.frame.contentWindow.receive=message=>b.respond(message);
  t.after(()=>b.dispose());
  let resolveRead;
  const fresh=new Promise(resolve=>{resolveRead=resolve;});
  const text='# 摘录\n\n完整正文与手动修改\n';
  const pending=b.click(()=>b.prepareCopy(()=>fresh));
  assert.deepEqual(f.copied,[]);
  await assert.rejects(b.prepareCopy(()=>assert.fail('must not run without a click')),{code:'E_EXPORT_GESTURE'});
  resolveRead(text);
  assert.deepEqual(await pending,{copied:true});
  assert.deepEqual(f.copied,[text]);
  assert.equal(f.review(),false);
  assert.equal(f.calls.length,2);
  assert.deepEqual(f.calls[0].targetArgs,{text});
  assert.deepEqual(f.calls[1].args,{text});
});

test('prepared clipboard rejects synthetic and Cookie clicks before reading text',async()=>{
  const factory=()=>assert.fail('unapproved factory must not run');
  const b=preparedSandbox();
  const cookies=sandbox({loaded:{protocol:SIDEBAR_TOOL_PROTOCOL,kind:'load',instance:'cookies',
    tool:{...tool,capabilities:['user.export','browser.cookies.read']}}});
  try{
    await assert.rejects(b.synthetic(()=>b.prepareCopy(factory)),{code:'E_EXPORT_GESTURE'});
    await assert.rejects(b.click(()=>b.prepareCopy(()=>({text:'invalid clipboard factory shape'}))),{code:'E_SCHEMA'});
    await assert.rejects(cookies.click(()=>cookies.prepareCopy(factory)),{code:'E_EXPORT_GESTURE'});
    assert.equal(b.port.sent.length+cookies.port.sent.length,0);
  }finally{await Promise.all([b.dispose(),cookies.dispose()]);}
});

test('Clipper Host keeps the picker and draft on title changes and invalidates both on target changes',async t=>{
  const page={status:'available',windowId:1,tabId:7,frameId:0,documentId:'doc-a',
    url:'https://example.com/article',origin:'https://example.com',title:'Before'};
  let notify;
  const target={snapshot:page,capture:()=>({...target.snapshot}),
    revalidate:async captured=>captured,subscribe(fn){notify=fn;return()=>{};}};
  const f=await hostFixture(t,{toolOverrides:{id:'web-markdown-clipper'},capabilities:['page.clip'],
    currentPageTarget:target,fetcher:async()=>new Response(null,{status:404})});
  const browserCalls=[];
  let finishPick;
  f.api.tabs={async sendMessage(tabId,message,options){
    browserCalls.push({tabId,...options,...message});
    if(message.operation==='clip.ready')return {ok:true,data:{ready:true}};
    if(message.operation==='clip.region.cancel')return {ok:true,data:{cancelled:true}};
    return new Promise(resolve=>{finishPick=()=>resolve({ok:true,data:{markdown:'draft',source:page.url}});});
  }};
  const pageChanges=()=>f.frame.contentWindow.sent.filter(row=>row.kind==='page-changed').length;
  const updates=[null,{...page,documentId:'doc-b'},{...page,url:page.url+'#next'},
    {...page,tabId:8,documentId:'doc-tab-b'},{status:'unavailable',windowId:1}];
  for(const [index,next] of updates.entries()){
    target.snapshot=page;notify();
    const count=pageChanges(),requestId=index+1;
    finishPick=null;
    f.windowRequest('clip.region',{pickId:'picker-id-'+requestId},requestId);
    await settle(()=>finishPick);
    const started=browserCalls.at(-1);
    assert.equal(started.operation,'clip.region');
    target.snapshot={...page,title:'After'};notify();
    assert.equal(pageChanges(),count,'Bridge receives no draft reset');
    assert.equal(browserCalls.at(-1),started,'the active picker is preserved');
    if(next){
      target.snapshot=next;notify();
      assert.equal(pageChanges(),count+1);
      assert.equal(browserCalls.at(-1).operation,'clip.region.cancel');
      assert.equal(browserCalls.at(-1).documentId,started.documentId);
      assert.equal(browserCalls.at(-1).pickId,started.pickId);
    }
    finishPick();await settle(()=>f.response(requestId));
    assert.equal(f.response(requestId).ok,!next,'only a still-current picker may deliver results');
  }
});

for(const toolOverrides of [{id:'web-markdown-clipper',version:'1.2.15'},{}])test(
  'host + bridge: reviewed '+(toolOverrides.id??'historical tool')+' exports without a catalog match',async t=>{
  const f=await hostFixture(t,{toolOverrides,fetcher:async()=>new Response(null,{status:404})});
  const b=sandbox({loaded:f.loaded,port:f.port,send:message=>f.windowRequest(message.operation,message.payload,message.requestId)});
  f.frame.contentWindow.receive=message=>b.respond(message);t.after(()=>b.dispose());
  const text='\u0001'.repeat(159996)+'😀';
  const args={filename:'clip.md',text};
  await b.click(()=>b.win.OpenDeskSDK.browser.clipboard.writeText(text));
  await b.click(()=>b.win.OpenDeskSDK.browser.downloads.text(args));
  await b.click(()=>b.prepare(async()=>args));
  assert.deepEqual(f.copied,[text]);
  assert.deepEqual(f.downloads.map(result=>decodeURIComponent(result.url.split(',')[1])),[text,text]);
  for(const index of [2,4]){
    assert.deepEqual(f.calls[index].targetArgs,args);
    assert.deepEqual(f.calls[index+1].args,args);
  }
  await assert.rejects(b.click(()=>b.prepare(()=>({...args,text:text+'x'}))),{code:'E_LIMIT'});
  await assert.rejects(b.click(()=>b.prepare(()=>({...args,text:'\ud800'}))),{code:'E_SCHEMA'});
  await assert.rejects(async()=>b.click(()=>b.win.OpenDeskSDK.browser.clipboard.writeText('\ud800')),{code:'E_SCHEMA'});
  assert.equal(f.calls.length,6);assert.equal(f.downloads.length,2);assert.equal(f.copied.length,1);
});

test('host + bridge: prepared fresh bytes use canonical exact intent, while old async text still requires review',async t=>{
  const f=await hostFixture(t);
  const b=sandbox({loaded:f.loaded,port:f.port,send:message=>f.windowRequest(message.operation,message.payload,message.requestId)});
  f.frame.contentWindow.receive=message=>b.respond(message);t.after(()=>b.dispose());
  const factory=async()=>{await tick();return {filename:'fresh.json',text:'{"fresh":true}'};};
  await b.click(()=>b.prepare(factory));
  assert.equal(f.review(),false);assert.equal(f.downloads.length,1);
  assert.equal(f.calls.length,2);assert.equal(f.calls[0].targetOperation,download);
  assert.deepEqual(f.calls[0].targetArgs,{filename:'fresh.json',text:'{"fresh":true}'});
  assert.deepEqual(f.calls[0].targetArgs,f.calls[1].args);
  assert.equal(f.calls[1].approvalRef,'exact-intent');
  const legacy=b.click(async()=>{const data=await factory();return b.win.OpenDeskSDK.browser.downloads.text(data);});
  const cancelled=assert.rejects(legacy);
  await settle(f.review);assert.equal(f.downloads.length,1);assert.equal(f.calls.length,2);
  f.view.dispatch(f.view.fields['sidebar-tool-action-cancel'].key,'click',{});await cancelled;
});

for(const change of ['package','epoch'])test('host + bridge: '+change+' revocation during preparation blocks the sink',async t=>{
  const f=await hostFixture(t);
  const b=sandbox({loaded:f.loaded,port:f.port,send:message=>f.windowRequest(message.operation,message.payload,message.requestId)});
  f.frame.contentWindow.receive=message=>b.respond(message);t.after(()=>b.dispose());
  let release;
  const result=b.click(()=>b.prepare(()=>new Promise(resolve=>{release=resolve;})));
  if(change==='package')f.store.set(SIDEBAR_TOOL_STORE,[{...tool,version:'2.0.0'}]);
  else f.store.set(TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:'new-epoch'});
  release({filename:'revoked.txt',text:'revoked'});
  await assert.rejects(result,{code:'E_TOOL_CHANGED'});
  assert.equal(f.downloads.length,0);assert.equal(f.calls.length,0);assert.equal(f.review(),false);
});

for(const lifecycle of ['close','second-load','disable'])test('host + bridge: '+lifecycle+' and frame pagehide discard the old preparation',async t=>{
  const f=await hostFixture(t);
  const b=sandbox({loaded:f.loaded,port:f.port,send:message=>f.windowRequest(message.operation,message.payload,message.requestId)});
  f.frame.contentWindow.receive=message=>b.respond(message);t.after(()=>b.dispose());
  let release;
  const result=b.click(()=>b.prepare(()=>new Promise(resolve=>{release=resolve;})));
  if(lifecycle==='close')f.host.closeTool();
  if(lifecycle==='second-load')await f.frame.onload();
  if(lifecycle==='disable'){
    f.change(SIDEBAR_TOOL_ENABLE_STORE,{[tool.id]:false});await settle(()=>f.port.peer.closed);
  }
  // Removing/replacing the iframe dispatches pagehide in Chromium. The Node
  // fixture drives that lifecycle explicitly; it cannot prove native delivery.
  await b.dispose();
  release({filename:'stale.txt',text:'stale'});
  await assert.rejects(result,{code:'E_TOOL_DISPOSED'});await tick();
  assert.equal(b.port.sent.length,0);assert.equal(f.downloads.length,0);assert.equal(f.calls.length,0);
});

test('host: window gesture flags and ambient activation cannot skip review',async t=>{
  const f=await hostFixture(t);
  f.windowRequest(copy,{text:'spoof'},1,{directExport:true,verifiedGesture:true,userActivation:true,trustedClick:true});
  await settle(f.review);assert.equal(f.calls.length,0);assert.equal(f.copied.length,0);
  f.view.dispatch(f.view.fields['sidebar-tool-action-cancel'].key,'click',{});
  await settle(()=>f.response(1));
});

test('host: private port rejects replay, unrelated operations and mismatched correlation',async t=>{
  const f=await hostFixture(t);
  f.privateRequest(copy,{text:'once'},1);await settle(()=>f.response(1));
  f.privateRequest(copy,{text:'replay'},1);
  f.privateRequest('browser.cookies.getAll',{url:'https://example.com'},2);
  f.port.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'request',toolId:tool.id,instance:'other-frame',
    requestId:'3',operation:copy,payload:{text:'wrong frame'}});
  f.port.postMessage({protocol:'spoof',kind:'request',toolId:tool.id,instance:f.loaded.instance,
    requestId:'4',operation:copy,payload:{text:'wrong protocol'}});
  const rogue=new Channel();rogue.port2.postMessage({operation:copy,payload:{text:'unmounted'}});
  await tick();await tick();assert.deepEqual(f.copied,['once']);assert.equal(f.calls.length,2);
});

test('host: direct exports still require capability, schema and byte budgets',async t=>{
  const f=await hostFixture(t,{capabilities:[]});
  f.privateRequest(copy,{text:'no capability'},1);await settle(()=>f.response(1));
  assert.equal(f.response(1).error.code,'E_TOOL_CAPABILITY_REQUIRED');assert.equal(f.calls.length,0);
  f.privateRequest(download,{text:'x',filename:'../escape.txt'},2);await settle(()=>f.response(2));
  assert.equal(f.response(2).ok,false);assert.equal(f.downloads.length,0);
  f.privateRequest(copy,{text:'x'.repeat(200000)},3);await settle(()=>f.response(3));
  assert.equal(f.response(3).error.code,'E_LIMIT');assert.equal(f.calls.length,0);
});

test('host: Cookie-capable tools retain the existing site-bound export review',async t=>{
  const f=await hostFixture(t,{capabilities:['user.export','browser.cookies.read']});
  f.privateRequest(copy,{text:'cookie bytes'},1);await settle(f.review);
  assert.equal(f.calls.length,0);assert.equal(f.copied.length,0);
  f.view.dispatch(f.view.fields['sidebar-tool-action-cancel'].key,'click',{});await settle(()=>f.response(1));
});

for(const lifecycle of ['close','second-load','disable'])test(`host: ${lifecycle} revokes the mounted private port`,async t=>{
  const f=await hostFixture(t),old=f.port.peer;
  if(lifecycle==='close')f.host.closeTool();
  if(lifecycle==='second-load')await f.frame.onload();
  if(lifecycle==='disable'){
    f.change(SIDEBAR_TOOL_ENABLE_STORE,{[tool.id]:false});await settle(()=>old.closed);
  }
  assert.equal(old.closed,true);
  f.privateRequest(copy,{text:'stale'},2);await tick();await tick();assert.equal(f.copied.length,0);assert.equal(f.calls.length,0);
});

for(const change of ['package','epoch'])test(`host: ${change} change before sink is rejected without an export`,async t=>{
  const f=await hostFixture(t),send=f.api.runtime.sendMessage;
  f.api.runtime.sendMessage=async message=>{
    const response=await send(message);
    if(message.kind==='tool'){
      if(change==='package')f.store.set(SIDEBAR_TOOL_STORE,[{...tool,version:'2.0.0'}]);
      else f.store.set(TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:'new-epoch'});
    }
    return response;
  };
  f.privateRequest(copy,{text:'revoked'},1);await settle(()=>f.response(1));
  assert.equal(f.response(1).error.code,'E_TOOL_CHANGED');assert.equal(f.copied.length,0);
});

test('host: denied exact authorization never reaches a sink; unknown sink result never replays',async t=>{
  const f=await hostFixture(t),send=f.api.runtime.sendMessage;
  f.api.runtime.sendMessage=async message=>message.kind==='tool'?{ok:true,data:{authorized:false}}:send(message);
  f.privateRequest(copy,{text:'denied'},1);await settle(()=>f.response(1));
  assert.equal(f.response(1).error.code,'E_OWNER');assert.equal(f.copied.length,0);
  f.api.runtime.sendMessage=send;
  f.api.downloads.download=async args=>{f.downloads.push(args);throw Error('lost receipt');};
  f.privateRequest(download,{text:'unknown',filename:'one.txt'},2);await settle(()=>f.response(2));
  assert.equal(f.response(2).error.code,'E_OUTCOME_UNKNOWN');
  f.privateRequest(download,{text:'unknown',filename:'one.txt'},2);await tick();await tick();
  assert.equal(f.downloads.length,1);
});

test('host: disposing while exact intent is pending prevents the frontend effect',async t=>{
  const f=await hostFixture(t),send=f.api.runtime.sendMessage;
  let resume,entered=false;
  f.api.runtime.sendMessage=async message=>{
    if(message.operation==='browser.intent.confirm'){
      entered=true;await new Promise(resolve=>{resume=resolve;});
    }
    return send(message);
  };
  f.privateRequest(copy,{text:'closed'},1);await settle(()=>entered);
  f.host.dispose();resume();await tick();await tick();
  assert.equal(f.port.peer.closed,true);assert.equal(f.copied.length,0);
  assert.equal(f.calls.filter(row=>row.kind==='tool').length,0);
});


const cookieObserve='browser.cookies.observe.start';
const observeArgs={url:'https://example.com/account',durationMs:30000,maxEvents:50};
test('Cookie adapter sends one synchronous observe start through the existing native click port',async()=>{
  const b=sandbox();
  const adapter=createCookieSdkAdapter({getBrowser:()=>b.win.OpenDeskSDK.browser,request:b.request});
  try{
    const first=b.click(()=>{
      const result=adapter.observeStart({url:observeArgs.url});
      void adapter.observeStart({url:observeArgs.url}); // Same click is already spent.
      return result;
    });
    await tick();
    assert.equal(b.port.sent.length,1);
    assert.equal(b.port.sent[0].operation,cookieObserve);
    assert.deepEqual(b.port.sent[0].payload,observeArgs);
    assert.equal(b.publicMessages.filter(row=>row.operation===cookieObserve).length,1);
    for(const message of [...b.port.sent,...b.publicMessages.filter(row=>row.operation===cookieObserve)])acknowledge(b,message);
    await first;
    b.synthetic(()=>void adapter.observeStart({url:observeArgs.url}));
    await b.click(async()=>{await tick();void adapter.observeStart({url:observeArgs.url});});
    assert.equal(b.port.sent.length,1,'synthetic and delayed requests cannot attest a click');
    for(const message of b.publicMessages.filter(row=>row.operation===cookieObserve))acknowledge(b,message);
  }finally{await b.dispose();}
});

async function observeHostFixture(t,{capabilities=['browser.cookies.read','browser.cookies.observe']}={}){
  const document={status:'available',tabId:1,windowId:2,frameId:0,documentId:'observe-doc',
    origin:'https://example.com',url:observeArgs.url};
  const page={snapshot:document,capture:()=>({...page.snapshot}),async revalidate(captured){
    if(!['tabId','windowId','documentId','url','origin'].every(key=>page.snapshot[key]===captured[key]))
      throw Object.assign(Error('changed'),{code:'E_DOCUMENT_CHANGED'});
  }};
  const f=await hostFixture(t,{capabilities,currentPageTarget:page});
  const grant={read:true,observe:true,storeId:'0',grantEpoch:'observe-grant'};
  const setGrant=value=>f.change(BROWSER_MENU_GRANTS_STORE,{[tool.id]:{
    version:tool.version,installEpoch:null,cookieSites:{[document.origin]:value}}});
  setGrant(grant);
  return {...f,page,grant,setGrant};
}
test('generic installed Cookie observer approves the exact native-click request without another review',async t=>{
  const f=await observeHostFixture(t);
  const b=sandbox({loaded:f.loaded,port:f.port,send:message=>f.windowRequest(message.operation,message.payload,message.requestId)});
  f.frame.contentWindow.receive=message=>b.respond(message);
  t.after(()=>b.dispose());
  const adapter=createCookieSdkAdapter({getBrowser:()=>b.win.OpenDeskSDK.browser,request:b.request});
  globalThis.navigator.userActivation.isActive=false; // The private native-dispatch proof is sufficient.
  await b.click(()=>adapter.observeStart({url:observeArgs.url}));
  assert.equal(f.response(1).ok,true,JSON.stringify(f.response(1)));
  assert.equal(f.review(),false);
  assert.deepEqual(f.calls.map(row=>row.operation),['browser.intent.confirm',cookieObserve]);
  assert.deepEqual(f.calls[0].targetArgs,observeArgs);
  assert.equal(f.calls[1].approvalRef,'exact-intent');
  for(const key of ['packageHash','toolInstance','hostInstanceId','installEpoch','toolVersion'])
    assert.equal(f.calls[0][key],f.calls[1][key]);
  f.privateRequest(cookieObserve,observeArgs,1);await tick();await tick();
  assert.equal(f.calls.length,2,'replayed request cannot renew observation');
});
test('Cookie observation ignores public gesture claims and retains the trusted review',async t=>{
  const f=await observeHostFixture(t);
  f.windowRequest(cookieObserve,observeArgs,1,{verifiedGesture:true,trustedClick:true});
  await settle(f.review);assert.equal(f.calls.length,0);
  f.view.dispatch(f.view.fields['sidebar-tool-action-cancel'].key,'click',{});
  await settle(()=>f.response(1));
  assert.equal(f.response(1).ok,false);
});
for(const reason of ['read','observe','capability','origin','document','grant-epoch','expired','host-denied','read-revoked','unavailable','duration','event-limit'])
  test(`Cookie native-click observation fails closed on ${reason}`,async t=>{
    const f=await observeHostFixture(t,{...(reason==='capability'?{capabilities:['browser.cookies.observe']}:{})});
    if(reason==='read'||reason==='observe')f.setGrant({...f.grant,[reason]:false});
    if(reason==='unavailable')f.page.snapshot={...f.page.snapshot,status:'unavailable'};
    const send=f.api.runtime.sendMessage;
    let approvals=0;
    f.api.runtime.sendMessage=async message=>{
      if(message.operation==='browser.intent.confirm'){
        approvals++;
        if(reason==='document')f.page.snapshot={...f.page.snapshot,documentId:'new-doc'};
        if(reason==='read-revoked')f.setGrant({...f.grant,read:false});
        if(reason==='grant-epoch')f.setGrant({...f.grant,grantEpoch:'replacement'});
        if(reason==='host-denied')return {ok:false,error:{code:'E_CHROME_PERMISSION_REQUIRED'}};
        if(reason==='expired'){
          const original=Date.now;Date.now=()=>original()+9000;
          t.after(()=>{Date.now=original;});
        }
      }
      return send(message);
    };
    const args={...observeArgs,...(reason==='origin'?{url:'https://foreign.test/'}:{}),
      ...(reason==='duration'?{durationMs:30001}:{}),...(reason==='event-limit'?{maxEvents:51}:{})};
    f.privateRequest(cookieObserve,args,1);
    await settle(()=>f.response(1));
    assert.equal(f.response(1).ok,false);
    assert.equal(f.review(),false,'a stale click must not fall back to another approval');
    assert.equal(f.calls.some(row=>row.operation===cookieObserve),false);
    assert.equal(approvals,['document','grant-epoch','expired','host-denied','read-revoked'].includes(reason)?1:0);
  });

async function reviewHost(t,{declared=true}={}){
  const generation=crypto.randomUUID(),eventRef=crypto.randomUUID(),credential=crypto.randomUUID();
  const initialData={documentAction:'counter.increment.v1',documentFact:{kind:'fact',site:'https://chatgpt.com',
    adapter:'chatgpt',event:'request.reviewable',protocol:'request.reviewable.v1'}};
  const locks=new Set(),lockManager={async request(name,run){
    locks.add(name);try{return await run();}finally{locks.delete(name);}
  }};
  const f=await hostFixture(t,{capabilities:['storage.local'],installEpoch:generation,lockManager,
    toolOverrides:declared?{initialData}:{}});
  const event={eventRef,type:'request.reviewable',version:1,phase:'reviewable'};
  const data={list:{items:[{eventRef,state:'PENDING'}]},read:{event,credential},ack:{state:'ACKED'}};
  const ports=[],requests=[],replies=[];
  const locked=()=>locks.has('opendesk.sidebar-tools:tool:'+tool.id);
  f.api.permissions={contains:async query=>{
    assert.deepEqual(query,{origins:['https://chatgpt.com/*']});return true;
  }};
  f.api.runtime.connect=({name})=>{
    let listener;
    const port={name,onDisconnect:{addListener(fn){listener=fn;}},closed:false,
      disconnect(){this.closed=true;listener();}};
    ports.push(port);return port;
  };
  f.api.runtime.sendMessage=async message=>{
    requests.push(structuredClone(message));
    assert.ok(locked());
    return {ok:true,data:structuredClone(data[message.operation])};
  };
  // Preserve the real Bridge envelope across the structured-clone boundary.
  const b=sandbox({loaded:f.loaded,port:f.port,autoLoad:true,send:message=>f.windowMessage(structuredClone(message))});
  f.frame.contentWindow.receive=message=>{
    if(message.kind!=='response')return;
    replies.push({ok:message.ok,locked:locked()});b.respond(structuredClone(message));
  };
  t.after(()=>b.dispose());
  await settle(()=>b.publicMessages.some(message=>message.kind==='status'&&message.state==='ready'));
  return {...f,b,ports,requests,replies,generation,eventRef,credential,event};
}

test('E3 public request transport rejects undeclared list/read/ack before any worker call',async t=>{
  const {b,eventRef,credential,requests,ports}=await reviewHost(t,{declared:false});
  const results=await Promise.allSettled([b.request('reviewFacts.list',{}),b.request('reviewFacts.read',{eventRef}),
    b.request('reviewFacts.ack',{eventRef,credential})]);
  assert.deepEqual(results.map(result=>result.reason?.code||result.reason?.message),Array(3).fill('E_SUBSCRIPTION_DENIED'));
  assert.deepEqual(requests,[]);assert.deepEqual(ports,[]);
});

test('E3 Bridge and Host bind list/read/ack to the mounted installation through the last reply',async t=>{
  const f=await reviewHost(t),{b,eventRef,credential,generation}=f;
  const {instance}=f.loaded;
  const packageHash=createHash('sha256').update(serializeSidebarToolPackage(f.loaded.tool)).digest('hex');
  assert.deepEqual(await b.request('reviewFacts.list',{}),{items:[{eventRef,state:'PENDING'}]});
  const result=await b.request('reviewFacts.read',{eventRef});
  assert.deepEqual(result,{event:f.event,credential});
  assert.deepEqual(await b.request('reviewFacts.ack',{eventRef,credential:result.credential}),{state:'ACKED'});
  assert.deepEqual(f.requests,[['list',{}],['read',{eventRef}],['ack',{eventRef,credential}]].map(([operation,payload])=>
    ({protocol:WEB_TASK_PROTOCOL,kind:'review-fact',consumerId:tool.id,instance,generation,packageHash,operation,payload})));
  assert.deepEqual(f.replies,Array(3).fill({ok:true,locked:true}));
  assert.deepEqual(f.ports.map(port=>port.name),['review-facts:'+tool.id+':'+instance]);
  assert.equal(f.ports[0].closed,false);
  f.host.closeTool();assert.equal(f.ports[0].closed,true);
});

test('E3 the mounted Host rejects mismatched frame and tool identities and missing site access',async t=>{
  const f=await reviewHost(t);
  f.windowRequest('reviewFacts.list',{},'frame',{instance:crypto.randomUUID()});
  f.windowRequest('reviewFacts.list',{},'tool',{toolId:'another-tool'});
  f.windowRequest('reviewFacts.list',{},'extra',{consumerId:'another-tool'});
  await settle(()=>f.response('extra'));
  assert.equal(f.response('frame'),undefined);assert.equal(f.response('tool'),undefined);
  assert.equal(f.response('extra').error.code,'E_SUBSCRIPTION_DENIED');
  f.api.permissions.contains=async()=>false;
  await assert.rejects(f.b.request('reviewFacts.read',{eventRef:f.eventRef}),{code:'E_SUBSCRIPTION_DENIED'});
  assert.deepEqual(f.requests,[]);assert.deepEqual(f.ports,[]);
});

for(const change of ['package','epoch','disabled','permission','port'])
test('E3 Host withholds a read when '+change+' changes before the Worker reply',async t=>{
  const f=await reviewHost(t),send=f.api.runtime.sendMessage;
  f.api.runtime.sendMessage=async message=>{
    const response=await send(message);
    if(change==='package')f.store.set(SIDEBAR_TOOL_STORE,[{...f.loaded.tool,js:'void 1;'}]);
    if(change==='epoch')f.store.set(TOOL_REVOCATION_EPOCHS_STORE,{[tool.id]:crypto.randomUUID()});
    if(change==='disabled')f.store.set(SIDEBAR_TOOL_ENABLE_STORE,{[tool.id]:false});
    if(change==='permission')f.api.permissions.contains=async()=>false;
    if(change==='port')f.ports[0].disconnect();
    return response;
  };
  const code=change==='disabled'?'E_TOOL_DISABLED':['package','epoch'].includes(change)?'E_TOOL_CHANGED':'E_SUBSCRIPTION_DENIED';
  await assert.rejects(f.b.request('reviewFacts.read',{eventRef:f.eventRef}),{code});
  assert.deepEqual(f.requests.map(row=>row.operation),['read']);
  assert.equal(f.response(1).ok,false);
  assert.equal(Object.hasOwn(f.response(1),'result'),false);
  assert.equal(f.ports.length,1);
});

for(const phase of ['timeout','pagehide'])
test('E3 Bridge '+phase+' leaves read and ack unknown without replaying either operation',async()=>{
  const eventRef=crypto.randomUUID(),credential=crypto.randomUUID(),timers=new Map();
  let sequence=0;
  const b=sandbox({timers:{setTimeout(fn){timers.set(++sequence,fn);return sequence;},clearTimeout(id){timers.delete(id);}}});
  try{
    const pending=Promise.allSettled([b.request('reviewFacts.list',{}),b.request('reviewFacts.read',{eventRef}),
      b.request('reviewFacts.ack',{eventRef,credential})]);
    if(phase==='timeout')for(const expire of [...timers.values()])expire();
    else await b.dispose();
    assert.deepEqual((await pending).map(result=>result.reason?.code),[
      phase==='timeout'?'E_TOOL_TIMEOUT':'E_TOOL_DISPOSED','E_OUTCOME_UNKNOWN','E_OUTCOME_UNKNOWN']);
    for(const request of b.publicMessages.filter(row=>row.kind==='request'))
      b.respond({...request,kind:'response',ok:true,result:{state:'ACKED'}});
    await tick();
    assert.deepEqual(b.publicMessages.filter(row=>row.kind==='request').map(row=>row.operation),
      ['reviewFacts.list','reviewFacts.read','reviewFacts.ack']);
  }finally{await b.dispose();}
});
