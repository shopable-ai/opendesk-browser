import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {createChatGPTTriggerObservations,createWebFlowDiagnosticsHost} from '../trusted/chatgpt-trigger-diagnostics.js';
import {WEB_TASK_PROTOCOL as protocol} from '../../../src/page-events/web-task-contract.js';

const source={tabId:4,documentId:crypto.randomUUID(),url:'https://chatgpt.com/c/01234567-89ab-cdef-0123-456789abcdef'};
const attempt=()=>({roundKey:crypto.randomUUID(),attemptKey:crypto.randomUUID()});
function fixture(){
  const rows=new Map();
  const storage={transaction:async(stores,mode,run)=>{
    assert.deepEqual(stores,['diagnostics']);
    return run({get:(_,key)=>rows.get(key),all:()=>[...rows.values()],
      put:(_,row,key)=>rows.set(key,structuredClone(row)),delete:(_,key)=>rows.delete(key)});
  }};
  return options=>createChatGPTTriggerObservations({storage,...options});
}

function host(diagnostics){
  const sender={documentId:'settings',url:'extension://panel'};
  const instance=createWebFlowDiagnosticsHost({diagnostics,developerDiagnostics:true,
    settingsSender:async()=>sender,assertSource:async()=>{},
    api:{runtime:{id:'ext',getContexts:async()=>[{windowId:1}]},tabs:{get:async()=>({windowId:1,active:true})}},
    ledger:{readWebTaskDiagnosticScope:async()=>({status:'ok',readExpiresAt:Date.now()+10000,assertCurrent(){}}),
      listWebTasks:async()=>[]}});
  return (kind,extra={})=>instance.handle({protocol,kind,source,windowId:1,...extra},sender);
}

test('persistent reads project the exact source, hide denied rounds and invalidate old proofs on clear',async()=>{
  const create=fixture(),first=create(),msg=attempt(),link=first.link(msg);
  await first.receipt(source,msg,'receive','received','PRIVATE_ERROR',{workflowRunId:'PRIVATE_ACCOUNT'});
  await first.receipt(source,msg,'admission','approved');
  await first.receipt({...source,documentId:'another'},attempt(),'parse','confirmed');
  await first.receipt(source,attempt(),'match','rejected','E_TASK_NOT_INSTALLED');
  await first.flush();
  const rebuilt=create(),call=host(rebuilt);
  const requestId=crypto.randomUUID();
  const rows=[{requestId,diagnosticLink:link}];
  const visible=await rebuilt.read(source,rows);
  assert.equal(visible.events.filter(e=>e.requestId===requestId).length,2);
  assert.equal((await rebuilt.read(source,rows,[link])).events.length,1);
  assert.equal((await rebuilt.read({...source,url:source.url+'?other'},rows)).events.length,0);
  await assert.rejects(call('diagnostics.export'),{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  const snapshot=await call('diagnostic-read');
  assert.deepEqual(snapshot.events.map(e=>e.stage),['match']);
  const exported=await call('diagnostics.export');
  assert.equal(exported.events.length,1);
  assert.doesNotMatch(JSON.stringify([exported,await rebuilt.readPersisted()]),/PRIVATE_|https:|01234567-89ab/);
  const {fence}=await call('diagnostic-read');
  const pending=rebuilt.receipt(source,attempt(),'parse','confirmed');
  await call('diagnostics.clear',{confirmedByUser:true});
  await pending;
  await assert.rejects(call('diagnostic-verify',{fence}),{code:'E_BRIDGE_DIAGNOSTIC_STALE'});
  await first.receipt(source,attempt(),'receive','received');
  await first.flush();
  const fresh=create();
  await fresh.receipt(source,msg,'receive','received');
  assert.equal((await fresh.readPersisted()).events.length,0);
  await fresh.receipt(source,attempt(),'receive','received');
  assert.equal((await fresh.read(source,[])).events.length,1);
});

test('age, capacity and unavailable storage are visible without waiting for another write',async()=>{
  let now=100;
  const create=fixture(),options={clock:()=>now,maxAgeMs:10,maxEntries:1};
  const obs=create(options);
  await obs.receipt(source,attempt(),'parse','rejected');
  await obs.receipt(source,attempt(),'receive','received');
  const read=await obs.read(source,[]);
  assert.deepEqual(read.events.map(e=>e.status),['rejected']);
  assert.equal(read.droppedCount,1);
  now+=10;
  const expired=await create(options).read(source,[]);
  assert.equal(expired.events.length,0);
  assert.equal(expired.droppedCount,2);
  const broken=createChatGPTTriggerObservations({loadFoundation:async()=>{throw Error('PRIVATE_ERROR');}});
  await broken.receipt(source,attempt(),'receive','received');
  assert.equal((await broken.read(source,[])).diagnosticsState,'DEGRADED');
});

const compiled=await build({stdin:{contents:"export {WebflowDiagnostics} from './Diagnostics.tsx'; export {useDiagnostics} from './useDiagnostics.ts';",
  resolveDir:fileURLToPath(new URL('../trusted/',import.meta.url)),loader:'tsx'},bundle:true,
  write:false,packages:'external',format:'esm',jsx:'transform'});
const code=compiled.outputFiles[0].text.replace(/from "([^"]+)"/g,(_,name)=>'from '+JSON.stringify(import.meta.resolve(name)));
const {WebflowDiagnostics,useDiagnostics}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

test('three persisted events survive rebuild, panel refresh and revoke-before-disclosure',async t=>{
  const create=fixture(),first=create(),msg=attempt();
  await first.page(source,{stage:'collector',status:'baseline',collectorKey:crypto.randomUUID(),sequence:0,observedAt:Date.now()});
  await first.page(source,{...msg,stage:'delivery',status:'attempted'});
  await first.receipt(source,msg,'match','rejected','E_TASK_NOT_INSTALLED');
  const persisted=await first.readPersisted();
  assert.equal(persisted.events.length,3);
  const call=host(create());
  const snapshot=await call('diagnostic-read');
  assert.deepEqual(snapshot.events.map(e=>e.eventId),persisted.events.map(e=>e.eventId));
  assert.equal(snapshot.events[0].status,'unknown');
  assert.equal(snapshot.coverage,undefined);
  const {window,document}=parseHTML('<html><body><div id="root"></div></body></html>');
  const delivered=[];
  const globals={window,document,HTMLElement:window.HTMLElement,Element:window.Element,IS_REACT_ACT_ENVIRONMENT:true,
    navigator:{clipboard:{writeText:text=>delivered.push(text)}}};
  let root;
  t.after(async()=>{if(root)await React.act(async()=>root.unmount());});
  for(const [key,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key]);
  }
  t.mock.method(console,'info',text=>delivered.push(text));
  t.mock.method(URL,'createObjectURL',()=>{delivered.push('download');return 'blob:test';});
  root=createRoot(document.getElementById('root'));
  let invalidate,revoked=false;
  const pending=[];
  const controller={readDiagnostics:async()=>revoked?{ok:false}:{ok:true,data:{...await call('diagnostic-read'),probe:{state:'unknown',checkedAt:Date.now()}}},
    verifyDiagnostics:async fence=>({ok:true,data:await call('diagnostic-verify',{fence})}),
    subscribeDiagnostics:fn=>{invalidate=fn;return ()=>{};}};
  const intent={},noop=()=>{};
  function Panel(){return React.createElement(WebflowDiagnostics,{diagnostic:useDiagnostics(controller,intent,noop),mainPage:true,onWheel:noop});}
  await React.act(async()=>root.render(React.createElement(Panel)));
  const button=label=>[...document.querySelectorAll('button')].find(node=>node.textContent===label);
  assert.match(document.body.textContent,/首个确定阻断 · 脚本匹配/);
  assert.match(document.body.textContent,/首个缺证 · 可信入口/);
  assert.ok(document.body.textContent.includes('3 / 3 条'));
  const refreshed=Promise.withResolvers();
  controller.verifyDiagnostics=async fence=>{
    const data=await call('diagnostic-verify',{fence});
    refreshed.resolve();
    return {ok:true,data};
  };
  await React.act(async()=>{
    button('刷新诊断').click();
    await refreshed.promise;
  });
  assert.equal(document.querySelectorAll('.webflow-diagnostic-event').length,3);
  controller.verifyDiagnostics=()=>new Promise(resolve=>pending.push(resolve));
  await React.act(async()=>{
    for(const name of ['复制当前日志','导出 JSON','输出到 Console 一次'])button(name).click();
  });
  assert.equal(pending.length,3);
  await React.act(async()=>{
    revoked=true;
    invalidate();
    for(const resolve of pending)resolve({ok:true,data:{validUntil:Date.now()+10000}});
  });
  assert.deepEqual(delivered,[]);
  assert.equal(document.querySelectorAll('.webflow-diagnostic-event').length,0);
});
