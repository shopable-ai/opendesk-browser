import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {
  COOKIE_PAGE_IMPORT_ENTRY,COOKIE_PAGE_IMPORT_MAX_BYTES,COOKIE_PAGE_IMPORT_PROTOCOL as protocol,
  cookiePageImportResultMessage,cookiePageImportClaimMessage,cookiePageImportTakeMessage,cookiePageImportUrl,cookiePageImportUrlDigest,
  createCookiePageImportWorker,installCookiePageImportRelay
} from '../trusted/page-import-relay.js';
import {panelToolIntentKey} from '../../../src/ui/sidebar-tools/panel-tool-intent.js';

const expectedUrl='https://example.test/import';
const extensionId='abcdefghijklmnopabcdefghijklmnop';
const extensionUrl='chrome-extension://'+extensionId+'/';
const panelUrl=extensionUrl+'sidepanel.html?hostInstanceId=fixture-panel';
const worker={id:extensionId,url:extensionUrl+'sw.js'};
const ids=['39648943-ce42-4e10-b57e-cb6933b8b428','58329bbe-56b2-4635-83a5-3debd9388706'];
const documentId='a770aa17561c33b4ae62e52857c50807';
const DISCOVER='opendesk.cookie-import.discover.v1';
const RECEIVER='opendesk.cookie-import.receiver.v1';
const STATUS='opendesk.cookie-import.status.v1';
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function setupWorker(api,callbacks){
  const events=new Map();
  for(const [group,names] of Object.entries({
    tabs:['onActivated','onRemoved','onDetached','onReplaced','onUpdated'],
    webNavigation:['onBeforeNavigate','onCommitted','onHistoryStateUpdated','onReferenceFragmentUpdated']
  })){
    api[group]??={};
    for(const name of names)api[group][name]={addListener:listener=>events.set(group+'.'+name,listener)};
  }
  return {handle:createCookiePageImportWorker(api,callbacks),emit:(event,...args)=>events.get(event)(...args)};
}

function setupPage({url=expectedUrl,top=true,marked=true,metaName='opendesk',metaEntries=null,watchMode=false}={}){
  const navigationListeners=new Map();
  const listeners=new Map(),messages=[],events=[],timers=new Map(),opens=[],feedback=[];
  let receiver,refreshMode,now=0,nextId=0;
  class Script{
    type='application/json';
    textContent='[{"value":"fixture"}]';
    getAttribute(name){return name==='type'?this.type:'fixture';}
  }
  class Button{
    type='button';
    attributes={'data-opendesk-cookie-import':'fixture'};
    getAttribute(name){return name==='type'?this.type:this.attributes[name]??null;}
    hasAttribute(name){return Object.hasOwn(this.attributes,name);}
    getRootNode(){return document;}
    matches(){return false;}
    dispatchEvent(event){events.push(event);this.onStatus?.(event);}
  }
  const script=new Script(),button=new Button(),sources=[script];
  const {window}=new JSDOM();
  const {document}=window;
  const attachShadow=window.Element.prototype.attachShadow;
  window.Element.prototype.attachShadow=function(options){
    const root=attachShadow.call(this,options);
    feedback.push({get box(){return root.querySelector('.toast-text');},
      get removed(){return !root.host.isConnected;}});
    return root;
  };
  // Relay deadlines are controlled by the fake page clock below.
  window.setTimeout=()=>0;
  window.clearTimeout=()=>{};
  const entries=metaEntries??(marked?[{name:metaName,content:protocol}]:[]);
  Object.assign(document,{
    querySelector(selector){
      const match=selector.match(/^meta\[name="([^"]+)"\]$/);
      assert.ok(match);
      const found=entries.find(row=>row.name===match[1]);
      return found?{content:found.content,getAttribute:attr=>attr==='content'?found.content:null}:null;
    },
    querySelectorAll(selector){
      if(selector==='[id="fixture"]')return sources;
      const match=selector.match(/^meta\[name="([^"]+)"\]$/);
      assert.ok(match,'Unexpected querySelectorAll: '+selector);
      return entries.filter(row=>row.name===match[1])
        .map(row=>({content:row.content,getAttribute:attr=>attr==='content'?row.content:null}));
    }
  });
  const page={navigation:{
    addEventListener:(type,fn)=>navigationListeners.set(type,fn),
    removeEventListener:(type,fn)=>{assert.equal(navigationListeners.get(type),fn);navigationListeners.delete(type);}
  },document,location:{href:url},performance:{now:()=>now},CSS:{escape:value=>value},
    crypto:{randomUUID:()=>ids[nextId++]},HTMLButtonElement:Button,HTMLScriptElement:Script,
    CustomEvent:class{constructor(type,{detail}={}){Object.assign(this,{type,detail});}},
    addEventListener:(type,fn)=>listeners.set(type,fn),
    removeEventListener:(type,fn)=>{assert.equal(listeners.get(type),fn);listeners.delete(type);},
    dispatchEvent:event=>events.push(event),
    setTimeout(fn){const timer=Symbol();timers.set(timer,fn);return timer;},
    clearTimeout:timer=>timers.delete(timer)
  };
  page.top=top?page:{};
  const runtime={id:extensionId,getURL:path=>extensionUrl+path,
    sendMessage(message){messages.push(message);return new Promise(resolve=>opens.push(resolve));},
    onMessage:{addListener:fn=>{receiver=fn;},removeListener:fn=>{assert.equal(receiver,fn);receiver=null;}}
  };
  const dispose=installCookiePageImportRelay(page,runtime,watchMode?callback=>{refreshMode=callback;}:undefined);
  return {page,script,button,sources,messages,events,timers,opens,dispose,listeners,feedback,navigationListeners,
    changeMode(){refreshMode?.();},
    click(isTrusted=true,target=button){listeners.get('click')?.({isTrusted,target:{closest:()=>target},detail:0});},
    dispatch(type,event){listeners.get(type)?.(event);},
    navigate(type,event={isTrusted:true}){navigationListeners.get(type)?.(event);},
    advance(ms){now+=ms;},
    result(result,sender=worker,requestId=ids[0]){
      let reply;
      receiver?.(cookiePageImportResultMessage(requestId,4,result),sender,value=>{reply=value;});
      return reply;
    },
    take(id=ids[0],sender=worker,extra={}){
      let reply;
      receiver?.({...cookiePageImportTakeMessage(id),...extra},sender,value=>{reply=value;});
      return reply;
    }
  };
}

test('legacy integration with a late marker keeps its first real background click without discovery',async()=>{
  const metaEntries=[];
  const page=setupPage({watchMode:true,metaEntries});
  metaEntries.push({name:'opendesk',content:protocol});
  page.click(false);
  page.click();
  assert.deepEqual(page.events,[]);
  await flush();
  assert.deepEqual(page.messages,[{protocol,action:'background',requestId:ids[0],expectedUrl},
    {protocol,action:'mode',expectedUrl}]);
  assert.deepEqual(page.take(),{ok:true,text:page.script.textContent});
  const result={outcome:'success',verified:1,skipped:1};
  assert.deepEqual(page.result(result),{ok:true});
  page.opens[0]({ok:true});page.opens[1]({ok:true,background:true});await flush();
  assert.deepEqual(page.events.filter(event=>event.type===STATUS).map(event=>event.detail),['success']);
  assert.match(page.feedback.at(-1).box.textContent,/已核实写入 1 条，跳过已有 1 条/);
  page.dispose();
});

test('a pending mode refresh never opens the panel without a prepared gesture',async()=>{
  const page=setupPage({watchMode:true});await flush();
  page.opens[0]({ok:true,background:false});await flush();
  page.changeMode();page.click();
  assert.equal(page.messages[1].action,'background');
  page.opens[1]({ok:false,error:{code:'E_MODE'}});await flush();
  assert.equal(page.events.at(-1).detail,'loading');
  page.opens[2]({ok:true,background:false});await flush();
  page.click();
  assert.equal(page.messages[3].action,'open');
  page.dispose();
});

test('dropped acknowledgement after take retains the request, reports unknown and never takes twice',async()=>{
  const page=setupPage({watchMode:true});await flush();
  page.opens[0]({ok:true,background:true});await flush();
  page.click();assert.ok(page.take());
  page.opens[1](undefined);await flush();
  assert.equal(page.take(),undefined);
  assert.equal(page.timers.size,1);
  page.advance(180000);
  for(const timeout of page.timers.values())timeout();
  assert.deepEqual(page.events.filter(event=>event.type===STATUS).map(event=>event.detail),['unknown']);
  assert.match(page.feedback.at(-1).box.textContent,/结果未知/);
  assert.equal(page.messages.length,2);
  page.dispose();
});

test('accepts HTTPS DNS names and exact HTTP loopback only',()=>{
  for(const url of ['https://example.test/','https://xn--bcher-kva.example/','http://localhost:4040/','http://127.0.0.1/'])
    assert.equal(cookiePageImportUrl(url)?.href,url);
  for(const url of ['http://[::1]/','https://[::1]/','http://127.1/','http://2130706433/',
    'http://localhost./','http://localhost.example/','http://127.0.0.2/','https://.example.test/',
    'https://example.test./','https://user@example.test/','file:///fixture','https://a_b.test/'])
    assert.equal(cookiePageImportUrl(url),null,url);
});

test('discovery is marker-gated and interaction requires a trusted native button click',()=>{
  for(const options of [{top:false},{marked:false},{url:'http://example.test/'},
    {metaEntries:[{name:'opendesk',content:'opendesk.market.intent.v1'}]},
    {metaEntries:[{name:'opendesk-cookie-import',content:'opendesk.market.intent.v1'}]}]){
    const page=setupPage(options);
    page.dispatch(DISCOVER);
    page.click();
    assert.deepEqual(page.events,[]);
    assert.deepEqual(page.messages,[]);
  }
  for(const options of [
    {},
    {metaEntries:[{name:'opendesk',content:'opendesk.market.intent.v1'},{name:'opendesk',content:protocol}]},
    {metaName:'opendesk-cookie-import'}
  ]){
    const page=setupPage(options);
    page.dispatch(DISCOVER);
    page.click(false);
    page.click(true,{});
    page.button.type='submit';
    page.click();
    assert.deepEqual(page.messages,[]);
    assert.deepEqual(page.events.map(({type,detail})=>({type,detail})),[
      {type:RECEIVER,detail:protocol},{type:'opendesk.cookie-import.actions.v1',detail:undefined}]);
    page.button.type='button';
    page.click();
    assert.equal(page.messages.length,1);
    page.dispose();
  }
});

test('keeps immutable text local, only the exact worker redeems it once, and take can win the open race',async()=>{
  const page=setupPage();
  const text=page.script.textContent;
  page.click(); // Trusted click with detail 0, as with keyboard activation.
  assert.deepEqual(page.messages,[{protocol,action:'open',requestId:ids[0],expectedUrl}]);
  page.click();
  assert.equal(page.messages.length,1);
  page.script.textContent='["replacement"]';
  for(const sender of [{...worker,id:'foreign'},{...worker,url:worker.url+'?extra=1'},
    {...worker,tab:{id:3}},{...worker,url:panelUrl},{...worker,url:expectedUrl}])
    assert.equal(page.take(ids[0],sender),undefined);
  assert.equal(page.take(ids[1]),undefined);
  assert.equal(page.take(ids[0],worker,{text:'extra'}),undefined);
  assert.deepEqual(page.take(),{ok:true,text});
  assert.equal(page.take(),undefined);
  page.opens[0]({ok:true});
  await flush();
  assert.deepEqual(page.events.map(({type,detail})=>({type,detail})),[
    {type:STATUS,detail:'busy'},{type:STATUS,detail:'opened'}
  ]);
  assert.equal(page.timers.size,1);
  assert.deepEqual(page.result({outcome:'cancelled',verified:0,skipped:0}),{ok:true});
  assert.equal(page.timers.size,0);
  page.click();
  assert.equal(page.messages[1].requestId,ids[1]);
});

test('rejects duplicate, non-JSON, and oversized sources and accepts the UTF-8 boundary',()=>{
  const page=setupPage();
  page.sources.push({});
  page.click();
  page.sources.pop();
  page.script.type='text/javascript';
  page.click();
  page.script.type='application/json';
  const boundary='["'+'é'.repeat((COOKIE_PAGE_IMPORT_MAX_BYTES-4)/2)+'"]';
  page.script.textContent=boundary+' ';
  page.click();
  assert.deepEqual(page.events.map(event=>event.detail),['invalid','invalid','invalid']);
  assert.equal(page.messages.length,0);
  page.script.textContent=boundary;
  page.click();
  assert.deepEqual(page.take(),{ok:true,text:boundary});
});

test('cleans up on expiry, pagehide, or disposal and ignores an old open reply',async()=>{
  const page=setupPage();
  page.click();
  page.advance(30000);
  assert.equal(page.take(),undefined);
  assert.equal(page.timers.size,0);
  page.click();
  page.opens[0]({ok:false});
  await flush();
  assert.equal(page.timers.size,1);
  assert.deepEqual(page.events.map(event=>event.detail),['unknown']);
  page.dispatch('pagehide',{isTrusted:true});
  assert.equal(page.take(ids[1]),undefined);
  page.opens[1]({ok:true});
  await flush();
  assert.deepEqual(page.events.map(event=>event.detail),['unknown']);
  const another=setupPage();
  another.click();
  another.dispose();
  assert.equal(another.take(),undefined);
  assert.equal(another.timers.size,0);
  assert.equal(another.listeners.size,0);
});

const request={protocol,action:'open',requestId:ids[0],expectedUrl};
const sender={id:extensionId,frameId:0,documentLifecycle:'active',documentId,
  url:'https://example.test/before-history-update',origin:'https://example.test',
  tab:{id:3,windowId:4,active:true,incognito:false,url:expectedUrl}};

test('worker claims its own protocol and rejects schema and browser sender mismatches before opening',()=>{
  const api={runtime:{id:extensionId},sidePanel:{open:()=>assert.fail('unexpected native open')}};
  const {handle}=setupWorker(api);
  const replies=[];
  const invoke=(message,source=sender)=>handle({message,sender:source,
    respond:reply=>replies.push(reply)});
  assert.equal(invoke({...request,protocol:'market'}),false);
  assert.deepEqual(replies,[]);
  for(const message of [{...request,text:'fixture'},cookiePageImportTakeMessage(ids[0]),
    {...request,expectedUrl:'http://example.test/'},{...request,requestId:'invalid'}]){
    assert.equal(invoke(message),true);
    assert.equal(replies.pop().error.code,'E_REQUEST');
  }
  for(const source of [{...sender,id:'foreign'}, {...sender,frameId:1}, {...sender,documentId:undefined},
    {...sender,documentLifecycle:'prerender'}, {...sender,origin:undefined}, {...sender,origin:'null'},
    {...sender,url:'https://foreign.test/'}, {...sender,tab:undefined},
    ...[{active:false},{incognito:true},{url:'https://example.test/stale'},{id:-1},{windowId:-1}]
      .map(properties=>({...sender,tab:{...sender.tab,...properties}}))]){
    assert.equal(invoke(request,source),true);
    assert.equal(replies.pop().error.code,'E_SENDER');
  }
});

test('opens synchronously, serializes opens per window and stores only the document-bound locator',async()=>{
  let finish;
  let settled;
  const finished=new Promise(resolve=>{settled=resolve;});
  const opens=[],writes=[],replies=[];
  const api={runtime:{id:extensionId},sidePanel:{open(options){
    opens.push(options);return new Promise(resolve=>{finish=resolve;});
  }},storage:{session:{set:async record=>{writes.push(record);}}}};
  const {handle}=setupWorker(api);
  const invoke=message=>handle({message,sender,respond:reply=>{
    replies.push(reply);
    if(message===request)settled();
  }});
  assert.equal(invoke(request),true);
  assert.deepEqual(opens,[{windowId:4}]);
  assert.equal(writes.length,0);
  invoke({...request,requestId:ids[1]});
  assert.deepEqual(replies,[{ok:false,error:{code:'E_BUSY'}}]);
  finish();
  await finished;
  assert.deepEqual(replies[1],{ok:true});
  const [route]=Object.values(writes[0]);
  assert.deepEqual(route,{version:1,windowId:4,tabId:3,toolId:'cookie-editor',requestId:ids[0],
    entry:COOKIE_PAGE_IMPORT_ENTRY,documentId,urlDigest:createHash('sha256').update(expectedUrl).digest('hex'),
    issuedAt:route.issuedAt});
  assert.equal(typeof route.issuedAt,'number');
});

for(const [action,navigate] of [['background',false],['background',true],['open',false],['direct',false]])test(
  action==='open'?'a stale panel request uses the currently enabled background route':
  'background dispatch never opens or routes a panel and '+
  (navigate?'drops the result after navigation':'returns one result to the exact source document'),async()=>{
  const source={mode:'background'},receipts=[],opens=[];
  const result={outcome:'success',verified:1,skipped:1};
  const api={runtime:{id:extensionId},sidePanel:{open:()=>opens.push('open')},tabs:{
    get:async()=>sender.tab,
    async sendMessage(tabId,message,target){
      assert.equal(tabId,sender.tab.id);assert.deepEqual(target,{documentId});
      receipts.push(message);
      return message.action==='take'?{ok:true,text:'["fixture"]'}:{ok:true};
    }
  },webNavigation:{getFrame:async()=>({documentId,url:expectedUrl,parentFrameId:-1,documentLifecycle:'active',errorOccurred:false})}};
  const {handle,emit}=setupWorker(api,{beginSource:()=>source,readMode:origin=>origin===sender.origin,
    async runBackground(input){
      assert.deepEqual(input,{source,text:'["fixture"]'});
      if(navigate)emit('webNavigation.onBeforeNavigate',{tabId:sender.tab.id,frameId:0});
      return result;
    }});
  const send=message=>new Promise(respond=>assert.equal(handle({message,sender,respond}),true));
  assert.deepEqual(await send({protocol,action:'mode',expectedUrl}),{ok:true,background:true});
  assert.deepEqual(await send({...request,action}),action==='open'?{ok:true,background:true}:{ok:true});
  assert.deepEqual(opens,[]);
  assert.deepEqual(receipts,[cookiePageImportTakeMessage(ids[0]),
    ...(navigate?[]:[cookiePageImportResultMessage(ids[0],sender.tab.windowId,result)])]);
});

test('explicit buttons keep their routes while the stored preference loads or changes',async()=>{
  const page=setupPage({watchMode:true});
  page.button.attributes={'data-opendesk-cookie-import-panel':'fixture'};
  page.click(false);
  page.click();
  assert.deepEqual(page.messages,[{...request,action:'panel'}]);
  page.opens[0]({ok:true});await flush();
  assert.equal(page.events.at(-1).detail,'opened');
  assert.ok(page.take());
  assert.ok(page.result({outcome:'cancelled',verified:0,skipped:0}));
  page.opens[1]({ok:true,background:false});await flush();
  page.button.attributes={'data-opendesk-cookie-import-direct':'fixture'};
  page.click();
  assert.deepEqual(page.messages[2],{...request,requestId:ids[1],action:'direct'});
  page.opens[2]({ok:false,error:{code:'E_MODE'}});await flush();
  assert.equal(page.events.at(-1).detail,'direct-disabled');
  const count=page.messages.length;
  page.button.attributes['data-opendesk-cookie-import']='fixture';
  page.click();
  assert.equal(page.events.at(-1).detail,'invalid');
  assert.equal(page.messages.length,count);
  page.dispose();
});

test('explicit direct refuses disabled and unauthorized sources before taking the payload',async()=>{
  for(const [source,code] of [[{mode:'panel'},'E_MODE'],[null,'E_ROUTE_UNAVAILABLE']]){
    const api={runtime:{id:extensionId},sidePanel:{open:()=>assert.fail('unexpected panel')},
      tabs:{sendMessage:()=>assert.fail('unexpected take')}};
    const {handle}=setupWorker(api,{beginSource:()=>source,readMode:()=>false,
      runBackground:()=>assert.fail('unexpected write')});
    const reply=await new Promise(respond=>handle({message:{...request,action:'direct'},sender,respond}));
    assert.deepEqual(reply,{ok:false,error:{code}});
  }
});

function setupClaims(callbacks){
  const windowId=4,tabId=3,requestId=ids[0];
  const panelDocumentId='5c3eccf836e1f4f4d52f3c9f58da2b47';
  const panelSender={id:extensionId,url:panelUrl,documentId:panelDocumentId,documentLifecycle:'active'};
  const context={contextType:'SIDE_PANEL',documentId:panelDocumentId,documentUrl:panelUrl,
    frameId:0,incognito:false,windowId};
  const frame={documentId,url:expectedUrl,parentFrameId:-1,documentLifecycle:'active',errorOccurred:false};
  const routes={},calls=[];
  const query={contextTypes:['SIDE_PANEL'],documentIds:[panelDocumentId],documentUrls:[panelUrl]};
  const nativePanelSender={id:extensionId,url:panelUrl};
  const message=cookiePageImportClaimMessage(requestId,windowId);
  const win={id:windowId,type:'normal',incognito:false,focused:true};
  let options={};
  const api={runtime:{id:extensionId,getURL:path=>extensionUrl+path,getContexts:async requested=>{
    assert.deepEqual(requested,options.source?.documentId===undefined&&options.source?
      {contextTypes:['SIDE_PANEL'],documentUrls:[panelUrl]}:query);
    return options.contexts??[context];
  }},sidePanel:{open:async()=>{}},storage:{session:{
    get:async key=>({[key]:options.record??routes[key]}),set:async values=>Object.assign(routes,values)
  }},windows:{get:async()=>options.browserWindow??win},tabs:{
    get:async()=>options.browserTab??sender.tab,
    sendMessage:async(...args)=>{
      calls.push(args);
      return options.take?.()??{ok:true,text:'["fixture"]',extra:'discarded'};
    }
  },webNavigation:{getFrame:async()=>options.browserFrame??frame}};
  let worker=setupWorker(api,callbacks);
  const send=(message,sender)=>new Promise(respond=>assert.equal(worker.handle({message,sender,respond}),true));
  return {calls,context,frame,message,nativePanelSender,panelSender,tabId,windowId,win,
    open:(open=request,source=sender)=>send(open,source), emit:(...args)=>worker.emit(...args),
    restart:()=>{worker=setupWorker(api,callbacks);},
    route:()=>routes[panelToolIntentKey(windowId)],
    result(result,settings={}){
      options=settings;
      return send(settings.message??cookiePageImportResultMessage(requestId,windowId,result),settings.source??panelSender);
    },
    claim(settings={}){
      options=settings;
      return send(settings.claim??message,settings.source??panelSender);
    }
  };
}

test('claim authenticates the Side Panel and redeems only the current matching document',async()=>{
  const setup=setupClaims();
  const {calls,context,frame,message,nativePanelSender,panelSender,tabId,win}=setup;
  assert.deepEqual(await setup.open(),{ok:true});
  const route=setup.route();
  assert.equal(route.urlDigest,await cookiePageImportUrlDigest(expectedUrl));
  for(const options of [
    {source:{...panelSender,url:extensionUrl+'sidepanel.html'}},
    {source:{...panelSender,url:panelUrl+'&toolId=cookie-editor'}},
    {source:{...panelSender,tab:{id:3}}},{source:{...panelSender,frameId:1}},
    {source:{...panelSender,documentLifecycle:'cached'}},
    {claim:{...message,extra:true}},{contexts:[context,context]},{contexts:[{...context,windowId:5}]},
    {source:nativePanelSender,contexts:[context,context]},
    {source:nativePanelSender,contexts:[{...context,documentId:null}]},
    {source:nativePanelSender,contexts:[{...context,contextType:'TAB'}]},
    {source:nativePanelSender,contexts:[{...context,documentUrl:panelUrl+'-other'}]},
    {contexts:[{...context,windowId:-1}],browserWindow:{...win,focused:false}},
    {record:{...route,requestId:ids[1]}},{record:{...route,issuedAt:Date.now()-30001}},
    {record:{...route,urlDigest:'0'.repeat(64)}},{browserTab:{...sender.tab,active:false}},
    {browserFrame:{...frame,documentId:panelSender.documentId}},{browserFrame:{...frame,url:expectedUrl+'#new'}}
  ]) assert.deepEqual(await setup.claim(options),{ok:false});
  assert.deepEqual(calls,[]);
  assert.deepEqual(await setup.claim({source:nativePanelSender,contexts:[{...context,windowId:-1}]}),
    {ok:true,text:'["fixture"]'});
  assert.deepEqual(await setup.claim(),{ok:false});
  assert.deepEqual(calls,[[tabId,cookiePageImportTakeMessage(ids[0]),{documentId}]]);
});

test('tab and same-document navigation round trips permanently invalidate the locator',async()=>{
  for(const event of ['tabs.onActivated','webNavigation.onHistoryStateUpdated','webNavigation.onReferenceFragmentUpdated']){
    const setup=setupClaims();
    assert.deepEqual(await setup.open(),{ok:true});
    if(event==='tabs.onActivated'){
      setup.emit(event,{tabId:99,windowId:setup.windowId});
      setup.emit(event,{tabId:setup.tabId,windowId:setup.windowId});
    }else{
      setup.emit(event,{tabId:setup.tabId,frameId:0,documentId,url:expectedUrl+'#away'});
      setup.emit(event,{tabId:setup.tabId,frameId:0,documentId,url:expectedUrl});
    }
    assert.equal(setup.route().requestId,ids[0]);
    assert.deepEqual(await setup.claim(),{ok:false});
    assert.deepEqual(setup.calls,[]);
    assert.deepEqual(await setup.open({...request,requestId:ids[1]}),{ok:true});
    assert.deepEqual(await setup.claim({claim:cookiePageImportClaimMessage(ids[1],setup.windowId)}),{ok:true,text:'["fixture"]'});
  }
});

test('other windows and subframes stay independent, and a worker restart cannot restore a claim',async()=>{
  const setup=setupClaims();
  assert.deepEqual(await setup.open(),{ok:true});
  const otherWindowId=90,otherTabId=91;
  const otherTab={...sender.tab,id:otherTabId,windowId:otherWindowId};
  assert.deepEqual(await setup.open({...request,requestId:ids[1]},{...sender,tab:otherTab}),{ok:true});
  setup.emit('tabs.onActivated',{tabId:92,windowId:otherWindowId});
  setup.emit('webNavigation.onHistoryStateUpdated',{tabId:setup.tabId,frameId:1});
  assert.deepEqual(await setup.claim({claim:cookiePageImportClaimMessage(ids[1],otherWindowId),
    contexts:[{...setup.context,windowId:otherWindowId}],browserTab:otherTab}),{ok:false});
  assert.deepEqual(await setup.claim(),{ok:true,text:'["fixture"]'});
  assert.deepEqual(await setup.open(),{ok:true});
  setup.restart();
  assert.equal(setup.route().requestId,ids[0]);
  assert.deepEqual(await setup.claim(),{ok:false});
  assert.deepEqual(setup.calls,[[setup.tabId,cookiePageImportTakeMessage(ids[0]),{documentId}]]);
});

test('invalidation while take is in flight discards the reply and precludes another take',async()=>{
  const setup=setupClaims();
  assert.deepEqual(await setup.open(),{ok:true});
  let finishTake,startedTake;
  const taking=new Promise(resolve=>{startedTake=resolve;});
  const reply=setup.claim({take:()=>new Promise(resolve=>{finishTake=resolve;startedTake();})});
  await taking;
  assert.deepEqual(await setup.claim(),{ok:false});
  setup.emit('tabs.onActivated',{tabId:99,windowId:setup.windowId});
  setup.emit('tabs.onActivated',{tabId:setup.tabId,windowId:setup.windowId});
  finishTake({ok:true,text:'["fixture"]'});
  assert.deepEqual(await reply,{ok:false});
  assert.deepEqual(await setup.claim(),{ok:false});
  assert.equal(setup.calls.length,1);
});

test('a source navigation while the native panel opens prevents publishing the route',async()=>{
  let finishOpen;
  const writes=[];
  const {handle,emit}=setupWorker({runtime:{id:extensionId},sidePanel:{
    open:()=>new Promise(resolve=>{finishOpen=resolve;})
  },storage:{session:{set:async value=>writes.push(value)}}});
  const reply=new Promise(respond=>assert.equal(handle({message:request,sender,respond}),true));
  emit('webNavigation.onBeforeNavigate',{tabId:sender.tab.id,frameId:0});
  finishOpen();
  assert.deepEqual(await reply,{ok:false,error:{code:'E_ROUTE_UNAVAILABLE'}});
  assert.deepEqual(writes,[]);
});

test('captures source synchronously once before native open without awaiting it or persisting credentials',async()=>{
  let finishSource;
  const sourcePromise=new Promise(resolve=>{finishSource=resolve;});
  const captures=[],order=[],writes=[];
  const {handle}=setupWorker({runtime:{id:extensionId},sidePanel:{open(){order.push('open');}},
    storage:{session:{set:async value=>writes.push(value)}}},{beginSource(input){
      order.push('source');captures.push(input);return sourcePromise;
    }});
  const before=Date.now();
  const opened=new Promise(respond=>assert.equal(handle({message:request,sender,respond}),true));
  assert.deepEqual(order,['source','open']);
  assert.equal(captures.length,1);
  assert.deepEqual(captures[0],{document:{tabId:3,windowId:4,documentId,url:expectedUrl,
    origin:'https://example.test'},issuedAt:captures[0].issuedAt,requestId:ids[0]});
  assert.ok(captures[0].issuedAt>=before&&captures[0].issuedAt<=Date.now());
  assert.deepEqual(await opened,{ok:true}); // Source still pending.
  const [route]=Object.values(writes[0]);
  assert.equal(route.issuedAt,captures[0].issuedAt);
  assert.equal(Object.hasOwn(route,'sourcePromise'),false);
  assert.equal(Object.hasOwn(route,'source'),false);
  finishSource({secret:'memory-only-source'});
  await flush();
  assert.equal(JSON.stringify(writes).includes('memory-only-source'),false);
});

test('registers the original source and taken text once for the live native panel caller',async()=>{
  const source={secret:'source-proof',binding:[false,'0',7]};
  let captures=0;
  const registrations=[];
  const setup=setupClaims({beginSource(){captures++;return source;},registerClaim(input){
    registrations.push(input);return 'private-claim-ref';
  }});
  assert.deepEqual(await setup.open(),{ok:true});
  assert.deepEqual(registrations,[]);
  assert.deepEqual(await setup.claim({source:setup.nativePanelSender}),
    {ok:true,text:'["fixture"]',sourceGrant:source.binding,claimRef:'private-claim-ref'});
  assert.equal(captures,1);
  assert.deepEqual(registrations,[{source,text:'["fixture"]',caller:{url:panelUrl,
    documentId:setup.context.documentId,hostInstanceId:'fixture-panel'}}]);
  assert.equal(registrations[0].source,source);
  assert.deepEqual(await setup.claim(),{ok:false});
  assert.equal(setup.calls.length,1);
  assert.equal(registrations.length,1);
  assert.equal(JSON.stringify(setup.route()).includes('private-claim-ref'),false);
  assert.equal(JSON.stringify(setup.route()).includes('source-proof'),false);
});

test('missing source hooks cannot upgrade a manual claim even when registration could issue a proof',async()=>{
  for(const callbacks of [undefined,{},
    {registerClaim:()=>assert.fail('no original source')},
    {beginSource:()=>null,registerClaim:()=>assert.fail('null source')},
    {beginSource:()=>({secret:'source-without-registrar'})}]){
    const setup=setupClaims(callbacks);
    assert.deepEqual(await setup.open(),{ok:true});
    assert.deepEqual(await setup.claim(),{ok:true,text:'["fixture"]',
      ...(typeof callbacks?.beginSource==='function'?{sourceGrant:null}:{})});
    assert.equal(setup.calls.length,1);
  }
});

test('source failure has no grant and registration failure rejects the spent snapshot',async()=>{
  const fail=()=>{throw new Error('private callback failure');};
  const reject=()=>Promise.reject(new Error('private callback rejection'));
  for(const callbacks of [
    {beginSource:fail,registerClaim:()=>assert.fail('failed source')},
    {beginSource:reject,registerClaim:()=>assert.fail('rejected source')},
    {beginSource:()=>({}),registerClaim:fail},
    {beginSource:()=>({}),registerClaim:reject},
    ...[null,undefined,{},false,1,''].map(proof=>({beginSource:()=>({}),registerClaim:()=>proof}))
  ]){
    const setup=setupClaims(callbacks);
    assert.deepEqual(await setup.open(),{ok:true});
    await flush(); // Rejected source must be handled before a later claim.
    const registrationFailed=callbacks.registerClaim===fail||callbacks.registerClaim===reject;
    assert.deepEqual(await setup.claim(),registrationFailed?{ok:false}:{ok:true,text:'["fixture"]',sourceGrant:null});
    assert.deepEqual(await setup.claim(),{ok:false});
    assert.equal(setup.calls.length,1);
  }
});

test('invalidation during either private callback suppresses proof and never repeats take',async()=>{
  for(const phase of ['source','registration']){
    let finish,started;
    const pending=new Promise(resolve=>{finish=resolve;});
    const entered=new Promise(resolve=>{started=resolve;});
    let registrations=0;
    const setup=setupClaims({beginSource(){
      return phase==='source'?pending:{secret:'source'};
    },registerClaim(){
      registrations++;started();return pending;
    }});
    assert.deepEqual(await setup.open(),{ok:true});
    const claiming=setup.claim();
    if(phase==='registration')await entered;
    else{
      // Wait until the one-time take has actually completed.
      while(setup.calls.length===0)await flush();
      await flush();
    }
    assert.deepEqual(await setup.claim(),{ok:false});
    setup.emit('webNavigation.onHistoryStateUpdated',{tabId:setup.tabId,frameId:0});
    finish(phase==='source'?{secret:'late-source'}:'late-claim-ref');
    assert.deepEqual(await claiming,{ok:false});
    assert.equal(registrations,phase==='source'?0:1);
    assert.equal(setup.calls.length,1);
    assert.deepEqual(await setup.claim(),{ok:false});
  }
});

test('stored routes cannot recover private source credentials after invalidation or worker restart',async()=>{
  for(const restart of [false,true]){
    let captures=0,registrations=0;
    const setup=setupClaims({beginSource(){captures++;return {secret:'ephemeral'};},
      registerClaim(){registrations++;return 'claim-ref';}});
    assert.deepEqual(await setup.open(),{ok:true});
    if(restart)setup.restart();
    else setup.emit('tabs.onActivated',{tabId:99,windowId:setup.windowId});
    assert.equal(setup.route().requestId,ids[0]);
    assert.deepEqual(await setup.claim(),{ok:false});
    assert.equal(captures,1);
    assert.equal(registrations,0);
    assert.equal(setup.calls.length,0);
  }
});

test('explicit panel preserves click-time grant and requires confirmation even with background enabled',async()=>{
  const binding=[false,'0',17];
  const setup=setupClaims({beginSource:()=>({binding,revision:'policy',mode:'background'}),
    readMode:()=>true,registerClaim:()=>assert.fail('unexpected automatic claim'),
    runBackground:()=>assert.fail('unexpected direct write')});
  assert.deepEqual(await setup.open({...request,action:'panel'}),{ok:true});
  assert.equal(setup.route().entry,COOKIE_PAGE_IMPORT_ENTRY);
  assert.deepEqual(await setup.claim(),{ok:true,text:'["fixture"]',sourceGrant:binding});
  assert.deepEqual(await setup.claim(),{ok:false});
});

test('policy off preserves the original grant binding for manual confirmation without a claim ref',async()=>{
  const binding=[false,'0',17];
  const source={binding,revision:null};
  let captures=0,registrations=0;
  const setup=setupClaims({beginSource(){captures++;return source;},registerClaim(input){
    registrations++;
    assert.equal(input.source,source);
    assert.equal(input.source.revision,null);
    return null;
  }});
  assert.deepEqual(await setup.open(),{ok:true});
  assert.deepEqual(await setup.claim(),{ok:true,text:'["fixture"]',sourceGrant:binding});
  assert.equal(captures,1);
  assert.equal(registrations,1);
  assert.equal(Object.hasOwn(setup.route(),'sourceGrant'),false);
  assert.equal(Object.hasOwn(setup.route(),'binding'),false);
});

test('a grant acquired after the original click cannot upgrade a request with no original grant',async()=>{
  let currentSource=null,captures=0;
  const setup=setupClaims({beginSource(){captures++;return currentSource;},
    registerClaim:()=>assert.fail('no click-time grant to register')});
  assert.deepEqual(await setup.open(),{ok:true});
  currentSource={binding:[true,'0',18],revision:null};
  assert.deepEqual(await setup.claim(),{ok:true,text:'["fixture"]',sourceGrant:null});
  assert.equal(captures,1);
  assert.equal(setup.calls.length,1);
  assert.deepEqual(await setup.claim(),{ok:false});
});

test('registration failure with a captured grant rejects instead of downgrading to manual confirmation',async()=>{
  for(const registerClaim of [()=>{throw new Error('failed');},()=>Promise.reject(new Error('rejected'))]){
    const setup=setupClaims({beginSource:()=>({binding:[true,'0',19],revision:1}),registerClaim});
    assert.deepEqual(await setup.open(),{ok:true});
    assert.deepEqual(await setup.claim(),{ok:false});
  }
});

const pendingResult={outcome:'pending',verified:0,skipped:0};
const successResult={outcome:'success',verified:1,skipped:1};

test('native claim reports batch validation without returning JSON or a write reference',async()=>{
  for(const validation of ['scope','invalid']){
    const binding=[true,'0',7];
    const setup=setupClaims({beginSource:()=>({binding}),registerClaim:()=>({validation})});
    assert.deepEqual(await setup.open(),{ok:true});
    assert.deepEqual(await setup.claim(),{ok:true,validation,sourceGrant:binding});
    assert.deepEqual(await setup.claim(),{ok:false});
  }
});

test('result helper accepts only fixed outcomes and exact non-sensitive counts',()=>{
  assert.deepEqual(cookiePageImportResultMessage(ids[0],4,successResult),
    {protocol,action:'result',requestId:ids[0],windowId:4,result:successResult});
  for(const result of [null,{}, {...successResult,value:'secret-cookie-value'},
    {...successResult,message:'arbitrary'}, {...successResult,outcome:'opened'},
    {...successResult,verified:-1},{...successResult,skipped:1.1},
    {...successResult,verified:Number.MAX_SAFE_INTEGER+1}])
    assert.throws(()=>cookiePageImportResultMessage(ids[0],4,result),TypeError);
});

test('default manual claim retains the result route, pending then a unique terminal reaches the original document',async()=>{
  const setup=setupClaims();
  await setup.open();
  assert.deepEqual(await setup.result(successResult),{ok:false});
  assert.deepEqual(setup.calls,[]);
  assert.deepEqual(await setup.claim(),{ok:true,text:'["fixture"]'});
  assert.deepEqual(await setup.result(pendingResult),{ok:true});
  assert.deepEqual(await setup.result(pendingResult),{ok:false});
  assert.deepEqual(await setup.result(successResult),{ok:true});
  assert.deepEqual(await setup.result(successResult),{ok:false});
  assert.deepEqual(setup.calls,[
    [setup.tabId,cookiePageImportTakeMessage(ids[0]),{documentId}],
    [setup.tabId,cookiePageImportResultMessage(ids[0],4,pendingResult),{documentId}],
    [setup.tabId,cookiePageImportResultMessage(ids[0],4,successResult),{documentId}]
  ]);
  assert.equal(JSON.stringify(setup.calls.slice(1)).includes('fixture'),false);
});

test('result rejects forged senders, another panel instance/document, extra data and stale source bindings',async()=>{
  const setup=setupClaims();
  await setup.open();await setup.claim();
  for(const settings of [
    {source:{...setup.panelSender,id:'foreign'}},
    {source:{...setup.panelSender,url:extensionUrl+'app.html?hostInstanceId=fixture-panel'}},
    {source:{...setup.panelSender,url:panelUrl+'&toolId=cookie-editor'}},
    {source:{...setup.panelSender,tab:{id:3}}},
    {source:{...setup.panelSender,frameId:1}},
    {source:{...setup.panelSender,documentLifecycle:'cached'}},
    {contexts:[setup.context,setup.context]},
    {source:{...setup.panelSender,documentId:documentId},contexts:[{...setup.context,documentId}]},
    {message:{...cookiePageImportResultMessage(ids[0],4,successResult),text:'secret-cookie'}},
    {message:cookiePageImportResultMessage(ids[1],4,successResult)},
    {message:{...cookiePageImportResultMessage(ids[0],4,successResult),result:{...successResult,value:'secret-cookie'}}},
    {browserFrame:{...setup.frame,documentId:setup.context.documentId}},
    {browserFrame:{...setup.frame,url:expectedUrl+'#new'}},
    {browserFrame:{...setup.frame,parentFrameId:0}},
    {browserTab:{...sender.tab,url:expectedUrl+'#new'}},
    {browserTab:{...sender.tab,active:false}}
  ])assert.deepEqual(await setup.result(successResult,settings),{ok:false});
  assert.equal(setup.calls.length,1);
  assert.deepEqual(await setup.result(successResult,{source:setup.nativePanelSender}),{ok:true});
});

test('navigation and restart revoke claimed result routes even after a round trip',async()=>{
  for(const event of ['tabs.onUpdated','webNavigation.onCommitted','webNavigation.onHistoryStateUpdated','restart']){
    const setup=setupClaims();await setup.open();await setup.claim();
    if(event==='restart')setup.restart();
    else if(event==='tabs.onUpdated')setup.emit(event,setup.tabId,{url:expectedUrl+'#away'});
    else setup.emit(event,{tabId:setup.tabId,frameId:0});
    assert.deepEqual(await setup.result(successResult),{ok:false});
    assert.equal(setup.calls.length,1);
  }
});

test('concurrent terminal reports reserve the route once and failed delivery never replays',async()=>{
  for(const reject of [false,true]){
    const setup=setupClaims();await setup.open();await setup.claim();
    let finish,entered;
    const started=new Promise(resolve=>{entered=resolve;});
    const first=setup.result(successResult,{take:()=>{entered();return new Promise((resolve,fail)=>{
      finish=()=>reject?fail(new Error('no receiver')):resolve({ok:true});
    });}});
    await started;
    assert.deepEqual(await setup.result({outcome:'failed',verified:0,skipped:0}),{ok:false});
    finish();
    assert.deepEqual(await first,{ok:!reject});
    assert.deepEqual(await setup.result(successResult),{ok:false});
    assert.equal(setup.calls.length,2);
  }
});

test('worker display TTL retires a claimed route without replay',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const setup=setupClaims();await setup.open();await setup.claim();
  t.mock.timers.tick(180000);
  assert.deepEqual(await setup.result(successResult),{ok:false});
  assert.equal(setup.calls.length,1);
});

test('content preserves taken requests through pending, authenticates results, and shows fixed feedback without listeners',async()=>{
  const page=setupPage();page.click();
  assert.equal(page.result(successResult),undefined); // Not taken yet.
  page.take();page.opens[0]({ok:true});await flush();
  for(const source of [{...worker,id:'foreign'},{...worker,url:panelUrl},{...worker,tab:{id:3}},
    {...worker,url:worker.url+'?x=1'},{...worker,frameId:1}])
    assert.equal(page.result(successResult,source),undefined);
  assert.equal(page.result(successResult,worker,ids[1]),undefined);
  assert.deepEqual(page.result(pendingResult),{ok:true});
  assert.equal(page.result(pendingResult),undefined);
  assert.equal(page.timers.size,1);
  assert.deepEqual(page.result(successResult),{ok:true});
  assert.equal(page.result({outcome:'failed',verified:0,skipped:0}),undefined);
  assert.deepEqual(page.events.map(event=>event.detail),['opened','pending','success']);
  assert.equal(page.timers.size,0);
  const visible=page.feedback.at(-1).box;
  assert.equal(visible.textContent,'已核实写入 1 条，跳过已有 1 条。');
  assert.equal(page.feedback.length,1);
  page.dispatch('pagehide',{isTrusted:true});
  assert.equal(page.feedback.at(-1).removed,true);
});

test('content timeout is unknown, suppresses late terminal/open replies, and clears on URL change or pagehide',()=>{
  for(const invalidate of ['timeout','url','pagehide']){
    const page=setupPage();page.click();page.take();page.result(pendingResult);
    if(invalidate==='timeout'){
      for(const timer of [...page.timers.values()])timer();
      assert.deepEqual(page.events.map(event=>event.detail),['pending','unknown']);
      assert.match(page.feedback.at(-1).box.textContent,/结果未知/);
      assert.doesNotMatch(page.feedback.at(-1).box.textContent,/成功/);
    }else if(invalidate==='url')page.page.location.href=expectedUrl+'#new';
    else page.dispatch('pagehide',{isTrusted:true});
    assert.equal(page.result(successResult),undefined);
    assert.equal(page.events.some(event=>event.detail==='success'),false);
    page.dispose();
    assert.equal(page.timers.size,0);
  }
});

test('all terminal states have fixed page feedback and never render Cookie JSON',()=>{
  for(const outcome of ['success','cancelled','failed','unknown']){
    const page=setupPage();page.click();page.take();
    page.result({outcome,verified:0,skipped:0});
    assert.equal(page.events.at(-1).detail,outcome);
    assert.equal(page.feedback.length,1);
    assert.equal(page.feedback[0].box.textContent.includes('fixture'),false);
    if(outcome!=='success')assert.doesNotMatch(page.feedback[0].box.textContent,/成功/);
    page.dispose();
  }
});

test('claimed display route accepts a trusted terminal at 31s without renewing original source or claim',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const source={binding:[false,'epoch',7]};
  let captured,registered=0;
  const setup=setupClaims({beginSource(input){captured=input;return source;},registerClaim(){registered++;return null;}});
  await setup.open();
  const issuedAt=setup.route().issuedAt;
  await setup.claim();
  t.mock.timers.tick(31000);
  assert.deepEqual(await setup.result(pendingResult),{ok:true});
  assert.deepEqual(await setup.claim(),{ok:false});
  assert.deepEqual(await setup.result(successResult),{ok:true});
  assert.equal(setup.route().issuedAt,issuedAt);
  assert.equal(captured.issuedAt,issuedAt);
  assert.deepEqual(source,{binding:[false,'epoch',7]});
  assert.equal(registered,1);
});

test('an unclaimed source expires at 30s and a slow registration cannot turn it into a longer approval',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const unclaimed=setupClaims();await unclaimed.open();
  t.mock.timers.tick(30000);
  assert.deepEqual(await unclaimed.claim(),{ok:false});
  assert.equal(unclaimed.calls.length,0);
  let finish,entered;
  const started=new Promise(resolve=>{entered=resolve;});
  const setup=setupClaims({beginSource:()=>({}),registerClaim(){
    entered();return new Promise(resolve=>{finish=resolve;});
  }});
  await setup.open();
  const claim=setup.claim();await started;
  t.mock.timers.tick(30000);
  finish('expired-claim');
  assert.deepEqual(await claim,{ok:false});
  assert.deepEqual(await setup.result(successResult),{ok:false});
});

test('display deadline is bounded at 180s after open and pending cannot renew it',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const setup=setupClaims();await setup.open();
  t.mock.timers.tick(29000);
  await setup.claim();
  t.mock.timers.tick(150000);
  assert.deepEqual(await setup.result(pendingResult),{ok:true});
  t.mock.timers.tick(1000);
  assert.deepEqual(await setup.result(successResult),{ok:false});
  assert.equal(setup.calls.length,2);
});

test('taken content waits past 31s, ignores late opened after pending, and accepts the terminal',async()=>{
  const page=setupPage();page.click();page.take();
  assert.deepEqual(page.result(pendingResult),{ok:true});
  page.advance(31000);
  page.opens[0]({ok:true});await flush();
  assert.deepEqual(page.events.map(event=>event.detail),['pending']);
  assert.deepEqual(page.result(successResult),{ok:true});
  assert.deepEqual(page.events.map(event=>event.detail),['pending','success']);
  assert.equal(page.timers.size,0);
});

test('content display deadline starts at click, pending cannot renew it, and timeout never becomes success',()=>{
  const page=setupPage();page.click();page.advance(29000);page.take();
  page.advance(150000);
  assert.deepEqual(page.result(pendingResult),{ok:true});
  page.advance(1000);
  assert.equal(page.result(successResult),undefined);
  assert.deepEqual(page.events.map(event=>event.detail),['pending','unknown']);
  assert.equal(page.timers.size,0);
  assert.equal(page.take(),undefined);
  page.dispose();
});

test('navigation clears terminal feedback independently of the retired pending request',()=>{
  for(const type of ['navigate','currententrychange','hashchange','popstate','pagehide']){
    const page=setupPage();page.click();page.take();page.result(successResult);
    const notice=page.feedback.at(-1);
    assert.equal(notice.removed,false);
    assert.equal(page.timers.size,0);
    if(type==='navigate'||type==='currententrychange')page.navigate(type);
    else page.dispatch(type,{isTrusted:true});
    assert.equal(notice.removed,true,type);
    page.page.location.href=expectedUrl+'#next';
    assert.equal(page.result(successResult),undefined);
    page.dispose();
    assert.equal(page.navigationListeners.size,0);
    assert.equal(page.listeners.size,0);
  }
});

test('Navigation API immediately revokes pending before a SPA URL changes and round trips cannot revive it',()=>{
  for(const type of ['navigate','currententrychange']){
    const page=setupPage();page.click();page.take();page.result(pendingResult);
    const notice=page.feedback.at(-1);
    page.navigate(type);
    assert.equal(page.timers.size,0);
    assert.equal(notice.removed,true);
    page.page.location.href=expectedUrl+'#away';
    page.page.location.href=expectedUrl;
    assert.equal(page.result(successResult),undefined);
    assert.equal(page.take(),undefined);
    page.dispose();
  }
});

test('synchronous status listeners changing URL cannot project pending or success onto the new address',()=>{
  for(const outcome of ['pending','success','unknown']){
    const page=setupPage();page.click();page.take();
    page.button.onStatus=()=>{page.page.location.href=expectedUrl+'#new';};
    assert.equal(page.result({outcome,verified:0,skipped:0}),undefined);
    assert.equal(page.feedback.length,0);
    assert.equal(page.timers.size,0);
    page.dispose();
  }
  const page=setupPage();page.click();page.take();page.result(pendingResult);
  const notice=page.feedback.at(-1);
  page.button.onStatus=()=>{page.page.location.href=expectedUrl+'#new';};
  assert.equal(page.result(successResult),undefined);
  assert.equal(notice.removed,true);
  assert.equal(page.feedback.length,1);
  page.dispose();
});

test('synchronous status navigation revokes feedback even when the destination URL stays identical',()=>{
  const page=setupPage();page.click();page.take();
  page.button.onStatus=()=>page.navigate('navigate');
  assert.equal(page.result(successResult),undefined);
  assert.equal(page.feedback.length,0);
  assert.equal(page.timers.size,0);
  page.dispose();
});

test('open-to-result budget covers claim, idle, review, begin and batch delays together',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const setup=setupClaims(),page=setupPage();
  await setup.open();page.click();
  t.mock.timers.tick(29000);page.advance(29000);
  await setup.claim();page.take();
  t.mock.timers.tick(10000);page.advance(10000);
  assert.deepEqual(await setup.result(pendingResult),{ok:true});
  assert.deepEqual(page.result(pendingResult),{ok:true});
  for(const delay of [90000,7000,18000]){t.mock.timers.tick(delay);page.advance(delay);}
  assert.deepEqual(await setup.result(successResult),{ok:true});
  assert.deepEqual(page.result(successResult),{ok:true});
  assert.equal(page.events.at(-1).detail,'success');
  page.dispose();
});
