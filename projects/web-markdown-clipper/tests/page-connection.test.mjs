import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {ensureClipPageConnection} from '../trusted/page-connection.js';
import {initPageClip} from '../trusted/page.js';
import {CLIP_PROTOCOL,CLIP_READY_OPERATION,CLIP_SITE_STORE,changeClipGrant} from '../trusted/policy.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';
import {TOOL_REVOCATION_EPOCHS_STORE,SIDEBAR_TOOL_ENABLE_STORE} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {officialToolFixture} from '../../../tests/helpers/official-tools.mjs';

const ready={ok:true,data:{ready:true}};
const missing=()=>new Error('Could not establish connection. Receiving end does not exist.');
function fixture({replies=[ready],inject,authorize}={}){
  const calls=[];
  const target={tabId:7,documentId:'exact-document',url:'https://article.example/a'};
  const api={tabs:{async sendMessage(...args){
    calls.push(['probe',...args]);const reply=replies.shift();if(reply instanceof Error)throw reply;return reply;
  }},scripting:{async executeScript(options){
    calls.push(['inject',options]);return inject?inject(options):[{frameId:0,documentId:target.documentId}];
  }}};
  return {calls,api,target,connect:()=>ensureClipPageConnection({api,target,
    toolId:'web-markdown-clipper',installEpoch:'installed-epoch',
    authorize:async()=>{calls.push(['authorize']);await authorize?.();}})};
}
test('live receiver needs no injection and readiness never extracts content',async()=>{
  const f=fixture();await f.connect();
  assert.deepEqual(f.calls.map(x=>x[0]),['authorize','probe','authorize']);
  assert.deepEqual(f.calls[1].slice(1),[7,{protocol:CLIP_PROTOCOL,operation:CLIP_READY_OPERATION,
    toolId:'web-markdown-clipper',expectedUrl:f.target.url,installEpoch:'installed-epoch'},
  {frameId:0,documentId:'exact-document'}]);
});
for(const absent of [missing(),undefined])test(`missing receiver (${absent?'rejected':'no handler'}) loads only fixed isolated relay`,async()=>{
  const f=fixture({replies:[absent,ready]});await f.connect();
  assert.deepEqual(f.calls.filter(x=>x[0]==='inject'),[['inject',{
    target:{tabId:7,documentIds:['exact-document']},world:'ISOLATED',files:['agents/page-relay.js']}]]);
  assert.equal(f.calls.filter(x=>x[0]==='probe').length,2);
});
for(const error of [new Error('The message port closed before a response was received.'),new Error('permission denied')])
test(`unknown/error probe is not retried: ${error.message}`,async()=>{
  const f=fixture({replies:[error]});await assert.rejects(f.connect(),{message:error.message});
  assert.equal(f.calls.filter(x=>x[0]==='probe').length,1);
  assert.equal(f.calls.some(x=>x[0]==='inject'),false);
});
test('receiver authorization refusal never injects',async()=>{
  const f=fixture({replies:[{ok:false,error:'剪藏工具或网站未授权'}]});
  await assert.rejects(f.connect(),/未授权/);assert.equal(f.calls.some(x=>x[0]==='inject'),false);
});
for(const stage of [1,2,3,4])test(`document/permission invalidation at authorization fence ${stage} stops preparation`,async()=>{
  let n=0;const f=fixture({replies:[missing(),ready],authorize(){if(++n===stage)throw Error('document or grant changed');}});
  await assert.rejects(f.connect(),/document or grant changed/);
  assert.equal(f.calls.filter(x=>x[0]==='inject').length,stage<=2?0:1);
  assert.equal(f.calls.filter(x=>x[0]==='probe').length,stage===1?0:stage===4?2:1);
});
test('wrong injection document and unavailable scripting fail without another send',async()=>{
  for(const inject of [()=>[],()=>[{frameId:0,documentId:'replacement'}]]){
    const f=fixture({replies:[missing()],inject});await assert.rejects(f.connect(),/刷新目标网页/);
    assert.equal(f.calls.filter(x=>x[0]==='probe').length,1);
  }
  const f=fixture({replies:[missing()]});delete f.api.scripting;
  await assert.rejects(f.connect(),/刷新目标网页/);
});
test('failed fixed initialization returns a recovery hint, without looping',async()=>{
  const f=fixture({replies:[missing(),missing()]});await assert.rejects(f.connect(),/刷新目标网页/);
  assert.equal(f.calls.filter(x=>x[0]==='probe').length,2);
  assert.equal(f.calls.filter(x=>x[0]==='inject').length,1);
});
test('page readiness checks sender, exact URL, install epoch, enabled state and site grant',async()=>{
  const tool=await officialToolFixture('web-markdown-clipper'),url='https://article.example/a';
  const store={[SIDEBAR_TOOL_STORE]:[tool],[TOOL_REVOCATION_EPOCHS_STORE]:{[tool.id]:'epoch'}};
  let listener;
  const api={runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,
    onMessage:{addListener:fn=>{listener=fn;},removeListener(){}}},
  storage:{local:{async get(keys){return Object.fromEntries(keys.map(k=>[k,store[k]]));}}}};
  const win={location:{href:url},addEventListener(){}};win.top=win;
  // Any DOM extraction would fail: this intentionally supplies no document APIs.
  const page=initPageClip({api,doc:{},win});
  const sender={id:'test',url:'chrome-extension://test/sidepanel.html?hostInstanceId=12345678-1234-4234-8234-123456789abc'};
  const message={protocol:CLIP_PROTOCOL,operation:CLIP_READY_OPERATION,toolId:tool.id,expectedUrl:url,installEpoch:'epoch'};
  const ask=(m=message,s=sender)=>new Promise(resolve=>listener(m,s,resolve));
  try{
    assert.deepEqual(await ask(),ready);
    assert.equal((await ask({...message,expectedUrl:url+'/other'})).ok,false);
    assert.equal((await ask({...message,installEpoch:'old'})).ok,false);
    assert.equal((await ask(message,{...sender,id:'other-extension'})).ok,false);
    store[SIDEBAR_TOOL_ENABLE_STORE]={[tool.id]:false};assert.equal((await ask()).ok,false);
    store[SIDEBAR_TOOL_ENABLE_STORE]={};
    store[CLIP_SITE_STORE]=changeClipGrant({},tool.id,url,false);assert.equal((await ask()).ok,false);
  }finally{page.dispose();}
});

test('the same Page snapshots once per click and rejects node identity and parent-child overlap across picks',async t=>{
  const tool=await officialToolFixture('web-markdown-clipper'),url='https://article.example/a';
  const {window:win}=new JSDOM('<article><p id="a">A original</p><p id="b">B</p></article><p id="c">C</p>',
    {url,pretendToBeVisual:true});
  const doc=win.document;
  const shadows=new WeakMap(),shadowHandlers=new WeakMap();
  const attachShadow=win.Element.prototype.attachShadow;
  win.Element.prototype.attachShadow=function(init){
    const shadow=attachShadow.call(this,init);
    const addListener=shadow.addEventListener.bind(shadow);
    shadow.addEventListener=(type,fn,options)=>{
      if(type==='click')shadowHandlers.set(shadow,fn);
      addListener(type,fn,options);
    };
    shadows.set(this,shadow);
    return shadow;
  };
  win.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,right:240,bottom:32,width:240,height:32});
  const store={[SIDEBAR_TOOL_STORE]:[tool],[TOOL_REVOCATION_EPOCHS_STORE]:{[tool.id]:'epoch'}};
  let listener;
  const api={runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,
    onMessage:{addListener:fn=>{listener=fn;},removeListener(){}}},
    storage:{local:{async get(keys){return Object.fromEntries(keys.map(k=>[k,store[k]]));}}}};
  // Invoke the install's real document handlers with a trusted event double.
  // Native keyboard/pointer trust and hit testing are covered by Chrome.
  const handlers=new Map(),add=doc.addEventListener.bind(doc),remove=doc.removeEventListener.bind(doc);
  doc.addEventListener=(type,fn,options)=>{if(options===true)handlers.set(type,fn);add(type,fn,options);};
  doc.removeEventListener=(type,fn,options)=>{if(handlers.get(type)===fn)handlers.delete(type);remove(type,fn,options);};
  const page=initPageClip({api,doc,win});
  t.after(()=>{page.dispose();win.close();});
  const sender={id:'test',url:'chrome-extension://test/sidepanel.html?hostInstanceId=12345678-1234-4234-8234-123456789abc'};
  const ask=(pickId,previousPickId)=>new Promise(resolve=>listener({protocol:CLIP_PROTOCOL,operation:'clip.region',
    toolId:tool.id,expectedUrl:url,installEpoch:'epoch',pickId,previousPickId},sender,resolve));
  async function pick(pickId,previousPickId,target,{mutate,append=true,overlap}={}){
    const result=ask(pickId,previousPickId);
    await new Promise(setImmediate);
    const overlay=doc.querySelector('[data-opendesk-clip-root]');
    assert.ok(overlay,'start the one-shot Page picker');
    const shadow=shadows.get(overlay),button=shadow.querySelector('button');
    assert.equal(overlay.shadowRoot,null);
    const event={isTrusted:true,button:0,preventDefault(){},stopImmediatePropagation(){}};
    function select(node){
      handlers.get('pointermove')({isTrusted:true,target:node});
      if(append)shadowHandlers.get(shadow)({...event,target:overlay,composedPath:()=>[button,shadow,overlay]});
      else handlers.get('click')({...event,target:node});
    }
    if(overlap){
      select(overlap);
      assert.match(shadow.querySelector('[role="status"]').textContent,/重叠，请选择其他区域/);
      assert.equal(overlay.isConnected,true,'overlap keeps the same picker active');
    }
    select(target);
    mutate?.();
    const response=await result;
    assert.ok(['pointermove','click','keydown'].every(type=>!handlers.has(type)));
    assert.equal(overlay.isConnected,false);
    return response;
  }
  const a=doc.querySelector('#a'),b=doc.querySelector('#b'),c=doc.querySelector('#c');
  const first=await pick('append_01',undefined,a,{mutate:()=>{a.textContent='A changed';}});
  assert.equal(first.data.markdown,'A original\n');
  assert.equal(first.data.append,true);
  const second=await pick('append_02','append_01',b);
  assert.equal(second.data.markdown,'B\n');
  const last=await pick('append_03','append_02',c,{append:false,overlap:a});
  assert.equal(last.data.markdown,'C\n');
  assert.equal(last.data.append,false);
  assert.match((await ask('append_04','append_02')).error,/会话已失效/);

  assert.equal((await pick('append_05',undefined,a)).data.markdown,'A changed\n');
  // Reparent an already snapped node; check actual DOM identity and containment.
  const container=doc.createElement('section');c.before(container);container.append(a,c);
  assert.equal((await pick('append_06','append_05',b,{append:false,overlap:container})).data.markdown,'B\n');
  assert.equal((await pick('append_07',undefined,container)).ok,true);
  assert.equal((await pick('append_08','append_07',b,{overlap:c})).data.markdown,'B\n');
});
