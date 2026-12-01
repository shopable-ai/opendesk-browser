import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {initChatGPTFixedBridgePage} from '../trusted/chatgpt-bridge-page.js';
import {createChatGPTBackgroundAdapter} from '../../../src/native-agent/chatgpt-background-adapter.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {REVIEWED_BUILTIN_TASK_RELEASES} from '../../../src/platform/tasks/builtin-releases.js';

const url='https://chatgpt.com/c/listener-events-12345678';
const settle=async()=>{for(let n=0;n<8;n++)await new Promise(setImmediate);};

// Keep discovery/admission real; replace Chrome transport and native gesture
// delivery, which Node cannot supply. The interval is deliberately not fired.
function fixture({background=true,visiblePanel=false,sendHook,commitHook,v2=false,intentFields}={}){
 const {document,window}=parseHTML('<html><body><main></main><form></form></body></html>');
 const docEvents=new Map(),winEvents=new Map(),sends=[];
 const add=document.addEventListener.bind(document);
 document.addEventListener=(type,fn,...rest)=>{
  const handlers=docEvents.get(type)||new Set();handlers.add(fn);docEvents.set(type,handlers);
  return add(type,fn,...rest);
 };
 const remove=document.removeEventListener.bind(document);
 document.removeEventListener=(type,fn,...rest)=>{docEvents.get(type)?.delete(fn);return remove(type,fn,...rest);};
 Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,
  get(){return this._value??this.querySelector('option')?.value??'';},set(value){this._value=value;}});
 let poll,listener,notify,inspections=0,turn=0;
 const win={location:{href:url,origin:'https://chatgpt.com'},document,
  MutationObserver:function(callback){notify=callback;return new window.MutationObserver(callback);},
  setInterval(fn){poll=fn;return 1;},clearInterval(){},
  addEventListener(type,fn){const handlers=winEvents.get(type)||new Set();handlers.add(fn);winEvents.set(type,handlers);},
  removeEventListener(type,fn){winEvents.get(type)?.delete(fn);}};win.top=win;
 const snapshot={ok:true,route:'c/listener-events-12345678',idle:true,busy:false,answerComplete:true,
  draft:'',rich:false,users:[],assistants:[],form:document.querySelector('form'),editor:document.createElement('textarea'),
  sendButton:{disabled:false,getAttribute:()=>null}};
 const intent={protocol:'webflow.task.intent.v1',candidateId:'wf-events-123456789012345678901234',
  taskId:'baidu.search.top3',targetUrl:'https://www.baidu.com/',args:{query:'OpenDesk Browser',limit:3}};
 if(v2){intent.protocol='webflow.task.intent.v2';intent.returnMode='none';delete intent.targetUrl;}
 Object.assign(intent,intentFields);
 const identity=()=>({ok:true,turnKey:snapshot.users.at(-1)?.getAttribute('data-message-id')??'turn',
  answerKey:snapshot.assistants.at(-1)?.getAttribute('data-message-id')??'answer',blocks:[JSON.stringify(intent)]});
 const prepared=message=>({requestId:'77777777-7777-4777-8777-'+String(turn).padStart(12,'0'),taskId:intent.taskId,
  targetUrl:intent.targetUrl,args:intent.args,source:{tabId:9,documentId:'events-document',url},
  installation:{version:'1.1.2',manifestHash:'a'.repeat(64),contentHash:'b'.repeat(64),
   scriptId:'task:baidu.search.top3:1.1.2',revision:1,installationId:'events-install',generation:1},
  candidate:{text:message.candidateText,candidateId:JSON.parse(message.candidateText).candidateId,
   turnKey:message.turnKey,answerKey:message.answerKey},
  ...(background?{executionOwner:'background'}:{})});
 const api={runtime:{id:'extension',getURL:path=>'chrome-extension://extension/'+(path||''),
  onMessage:{addListener(fn){listener=fn;},removeListener(){}},
  async sendMessage(message){
   sends.push(message);const result=sendHook?.(message);if(result!==undefined)return result;
   return {ok:true,...(!background?{bridgeHostId:'events-host'}:{}),
    data:message.kind==='auto-task'?prepared(message):message.kind==='check-delivery'?{allowed:true}:{}};
  }}};
 let resultText=null,resultUser=null;
 const resultObserved=Promise.withResolvers();
 snapshot.form.append(snapshot.editor);
 snapshot.editor.focus=()=>{document.activeElement=snapshot.editor;};
 const site={
  inspect(){inspections++;return {...snapshot,users:[...snapshot.users],assistants:[...snapshot.assistants]};},
  prepare(text){resultText=text;snapshot.draft=text;return {ok:true,token:{before:{}}};},
  commit(){
   if(commitHook)return commitHook();
   resultUser=document.createElement('p');resultUser.setAttribute('data-message-id','result-user');
   resultUser.textContent=resultText;document.querySelector('main').append(resultUser);
   snapshot.users.push(resultUser);snapshot.draft='';return {ok:true};
  },
  confirm(){resultObserved.resolve();return resultUser!==null;}
 };
 const page=initChatGPTFixedBridgePage({api,doc:document,win,showLegacyPanel:visiblePanel,
  site,readPage:identity});
 const emit=(events,type,event={})=>{for(const fn of events.get(type)||[])fn({type,...event});};
 function reply({trusted=true,complete=true}={}){
  snapshot.draft='请搜索 OpenDesk Browser';
  emit(docEvents,'click',{isTrusted:trusted,button:0,target:snapshot.sendButton});snapshot.draft='';
  turn++;intent.candidateId='wf-events-'+String(turn).padStart(24,'0');
  const user=document.createElement('p'),answer=document.createElement('p');
  user.setAttribute('data-message-id','user-'+turn);answer.setAttribute('data-message-id','answer-'+turn);
  user.textContent='请搜索 OpenDesk Browser';answer.textContent=JSON.stringify(intent);
  document.querySelector('main').append(user,answer);
  snapshot.users.push(user);snapshot.assistants.push(answer);
  snapshot.busy=!complete;snapshot.idle=complete;snapshot.answerComplete=complete;
 }
 const receive=(message,sender={id:'extension',url:'chrome-extension://extension/sidepanel.html?hostInstanceId=real'})=>
  new Promise(resolve=>listener({protocol:'opendesk.chatgpt.bridge.r12.v1',sourceUrl:url,...message},sender,resolve));
 return {page,document,win,snapshot,sends,reply,receive,resultObserved:resultObserved.promise,
  poll:()=>poll(),inspections:()=>inspections,notify:records=>notify(records),
  emitDoc:(type,event)=>emit(docEvents,type,event),emitWin:(type,event)=>emit(winEvents,type,event),
  read:()=>receive({kind:'sidebar-read'})};
}

test('a complete witnessed reply reaches background admission from DOM changes without an interval or refresh',async()=>{
 const h=fixture();try{
  h.reply();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1);
  assert.equal(h.sends.filter(row=>row.kind==='background-ready').length,1);
  for(let n=0;n<10;n++)h.document.querySelector('main').append(' ');
  await settle();h.poll();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1,'events and fallback cannot replay admission');
 }finally{h.page.dispose();}
});

test('the Worker can distinguish attached observer and site readiness without an open Sidebar',async()=>{
 const h=fixture();try{
  const worker={id:'extension',url:'chrome-extension://extension/sw.js'};
  const probe={kind:'runtime-readiness'};
  assert.deepEqual((await h.receive(probe,worker)).data,{contentReady:true,observerAttached:true,siteReady:true});
  h.snapshot.ok=false;
  assert.deepEqual((await h.receive(probe,worker)).data,{contentReady:true,observerAttached:true,siteReady:false});
  assert.equal(h.sends.length,0,'readiness does not submit anything');
 }finally{h.page.dispose();}
});

test('streaming mutations and untrusted sends cannot admit; completion can admit the witnessed turn once',async()=>{
 for(const trusted of [false,true]){
  const h=fixture();try{
   h.reply({trusted,complete:false});await settle();assert.equal(h.sends.length,0);
   h.snapshot.busy=false;h.snapshot.idle=true;h.snapshot.answerComplete=true;
   h.snapshot.assistants[0].setAttribute('data-talvt-turn-state','complete');await settle();
   assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,trusted?1:0);
  }finally{h.page.dispose();}
 }
});

test('replacing the entire document root preserves live discovery without accepting history',async()=>{
 const h=fixture();try{
  const replacement=h.document.documentElement.cloneNode(true);
  h.document.replaceChild(replacement,h.document.documentElement);
  h.snapshot.form=replacement.querySelector('form');
  await settle();
  const before=h.inspections();
  replacement.querySelector('main').append('fresh DOM');
  await settle();
  assert.ok(h.inspections()>before,'the fixed listener still observes the active document');
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,0);
  h.reply();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1);
 }finally{h.page.dispose();}
});

test('an admission ACK deadline leaves one durable original request and never starts or retries it',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const source={tabId:9,documentId:'events-document',url};
 const sender={id:'extension',frameId:0,documentId:source.documentId,url,tab:{id:source.tabId}};
 const taskId='chatgpt.conversation.create',version='0.2.2',args={prompt:'Local fixture',send:true};
 const {manifest}=JSON.parse(await readFile(new URL('../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.2.opendesk-task.json',import.meta.url),'utf8'));
 const release=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>row.taskId===taskId&&row.version===version);
 const installation={version,manifestHash:release.manifestHash,contentHash:release.sourceHash,
  scriptId:'task:'+taskId+':'+version,revision:manifest.program.revision,installationId:randomUUID(),generation:1};
 const committed=Promise.withResolvers(),delayedAck=Promise.withResolvers();
 const stored={};let runnerCalls=0,writes=0;
 const ledger=createChatGPTBridgeTriggerLedger({storage:{
  async get(key){return {[key]:structuredClone(stored[key])};},
  async set(value){writes++;Object.assign(stored,structuredClone(value));}
 }});
 const adapter=createChatGPTBackgroundAdapter({ledger,
  api:{webNavigation:{getFrame:async()=>({url,documentId:source.documentId})}},captureSource:async()=>source,
  ensureRunner:async()=>{runnerCalls++;},verifyTaskScope:async()=>({...manifest,installation}),
  verifyCandidate:async()=>({officialUserMessageId:'official-test-user'})});
 const h=fixture({v2:true,intentFields:{taskId,args},sendHook:async message=>{
  if(message.kind!=='auto-task')return;
  const admitted=await adapter.handle(message,sender);
  committed.resolve(admitted);
  return delayedAck.promise;
 }});try{
  h.reply();
  const admitted=await committed.promise;
  assert.equal(admitted.pendingApproval,true);
  const original=await ledger.inspectWebTask(admitted.requestId);
  assert.equal(original.status,'prepared');
  assert.equal(original.scope.returnMode,'none');
  t.mock.timers.tick(15000);
  await settle();
  assert.match((await h.read()).data.status,/E_BRIDGE_OUTCOME_UNKNOWN/u);
  delayedAck.resolve({ok:true,data:admitted});
  h.poll();h.emitWin('focus');await settle();
  assert.equal((await ledger.listWebTasks({source})).length,1);
  assert.deepEqual(await ledger.inspectWebTask(admitted.requestId),original);
  assert.deepEqual(h.sends.map(row=>row.kind),['auto-task']);
  assert.equal(writes,1);
  assert.equal(runnerCalls,0);
 }finally{h.page.dispose();}
});

test('the existing Side Panel execution owner also consumes an event-driven candidate only once',async()=>{
 const h=fixture({background:false});try{
  h.reply();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1);
  assert.equal(h.sends.filter(row=>row.kind==='execute').length,1);
  assert.equal(h.sends.find(row=>row.kind==='execute').bridgeHostId,'events-host');
  assert.equal(h.sends.filter(row=>row.kind==='background-ready').length,0);
  h.emitWin('focus');h.poll();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='execute').length,1);
 }finally{h.page.dispose();}
});

for(const outcome of ['completed','unknown'])
test('a deferred event resumes after the original execute ACK only when it is '+outcome,async()=>{
 const ack=Promise.withResolvers();let executions=0;
 const h=fixture({background:false,sendHook:message=>{
  if(message.kind==='execute'&&++executions===1)return ack.promise;
 }});try{
  h.reply();await settle();h.reply();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1);
  ack.resolve(outcome==='completed'?{ok:true,bridgeHostId:'events-host',data:{sent:true,runId:'first-run',resultId:'first-result'}}:
   {ok:false,error:{code:'E_BRIDGE_OUTCOME_UNKNOWN',message:'first execution ACK unknown'}});
  await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,outcome==='completed'?2:1);
  assert.equal(h.sends.filter(row=>row.kind==='execute').length,outcome==='completed'?2:1);
 }finally{h.page.dispose();}
});

test('background delivery settlement wakes a complete deferred turn without waiting for the interval',async()=>{
 const h=fixture();try{
  h.reply();await settle();
  const first=h.sends.find(row=>row.kind==='auto-task'),view=(await h.read()).data;
  const delivering=h.receive({kind:'deliver',mode:'auto',requestId:view.requestId,runId:'first-run',resultId:'first-result',
   turnKey:first.turnKey,answerKey:first.answerKey,text:'real durable result'},
   {id:'extension',url:'chrome-extension://extension/sw.js'});
  await h.resultObserved;
  h.reply();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1,'delivery still owns the request');
  assert.equal((await delivering).ok,true);await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,2);
  assert.equal(h.sends.filter(row=>row.kind==='background-ready').length,2);
 }finally{h.page.dispose();}
});

test('a new witnessed request explains the prior background delivery fence without admitting or resending',async()=>{
 const h=fixture({commitHook:()=>({ok:false,stage:'before-click',reason:'原生草稿已变化'})});try{
  h.reply();await settle();
  const first=h.sends.find(row=>row.kind==='auto-task'),original=(await h.read()).data;
  const delivered=await h.receive({kind:'deliver',mode:'auto',requestId:original.requestId,
   runId:'first-run',resultId:'first-result',turnKey:first.turnKey,answerKey:first.answerKey,text:'real durable result'},
   {id:'extension',url:'chrome-extension://extension/sw.js'});
  assert.equal(delivered.ok,false);assert.equal(delivered.error.code,'E_CHAT_DELIVERY_UNKNOWN');
  assert.equal((await h.read()).data.actions.cancel,true,'a confirmed preflight rejection did not click Send');
  h.reply();await settle();h.poll();await settle();
  const view=(await h.read()).data;
  assert.ok(view.observation.history.some(row=>row.stage==='eligible'),'the new complete answer was observed');
  assert.equal(view.messageStage,'previous-request-unknown');
  assert.match(view.status,/原请求.*回传.*未确认/);assert.match(view.status,/本条.*未执行/);
  assert.equal(view.requestId,original.requestId,'the original UNKNOWN remains the owner');
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1);
  assert.equal(h.sends.filter(row=>row.kind==='background-ready').length,1);
  assert.equal(h.sends.filter(row=>row.kind==='execute').length,0);
 }finally{h.page.dispose();}
});

test('a throwing native send keeps cancellation fenced and never repeats its click',async()=>{
 let clicks=0;
 const h=fixture({commitHook:()=>{clicks++;return {ok:false,stage:'after-click',reason:'原生发送点击结果未知'};}});try{
  h.reply();await settle();
  const first=h.sends.find(row=>row.kind==='auto-task'),view=(await h.read()).data;
  const delivered=await h.receive({kind:'deliver',mode:'auto',requestId:view.requestId,
   runId:'first-run',resultId:'first-result',turnKey:first.turnKey,answerKey:first.answerKey,text:'real durable result'},
   {id:'extension',url:'chrome-extension://extension/sw.js'});
  assert.equal(delivered.ok,false);assert.equal((await h.read()).data.actions.cancel,false);
  h.poll();h.emitWin('focus');await settle();assert.equal(clicks,1);
 }finally{h.page.dispose();}
});

test('a late trusted delivery without a current request returns a refusal without editing or admission',async()=>{
 let clicks=0;
 const h=fixture({commitHook:()=>{clicks++;return {ok:true};}});try{
  const reply=await h.receive({kind:'deliver',mode:'auto',requestId:'retired-request',
   runId:'retired-run',resultId:'retired-result',turnKey:'old-user',answerKey:'old-answer',text:'late result'});
  assert.equal(reply.ok,false);assert.equal(reply.error.code,'E_BRIDGE_DELIVERY');
  assert.equal(reply.error.outcome,'OUTCOME_UNKNOWN');
  assert.equal(h.snapshot.draft,'');assert.equal(clicks,0);assert.equal(h.sends.length,0);
  assert.equal((await h.read()).data.requestId,null);
 }finally{h.page.dispose();}
});

test('input property changes update the current draft without a DOM mutation or interval',async()=>{
 const h=fixture();try{
  h.snapshot.draft='尚未发送的新需求';h.emitDoc('input');await settle();
  assert.match((await h.read()).data.status,/尚未发送/);assert.equal(h.sends.length,0);
 }finally{h.page.dispose();}
});

test('body replacement keeps observing the new composer document',async()=>{
 const h=fixture();try{
  const body=h.document.createElement('body');body.innerHTML='<main></main><form></form>';
  h.document.body.replaceWith(body);h.snapshot.form=body.querySelector('form');await settle();
  h.reply();await settle();assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1);
 }finally{h.page.dispose();}
});

test('a queued event cannot admit after disposal and bridge-owned changes do not feed observation',async()=>{
 const h=fixture({visiblePanel:true});try{
  const before=h.inspections();
  // Linkedom reports the observed HTML root as childList.target for subtree
  // edits. Supply the browser's actual target shape for this exclusion check.
  h.notify([{target:h.document.querySelector('[data-opendesk-ui-owner]')}]);await settle();
  assert.equal(h.inspections(),before);
  h.reply();h.page.dispose();await settle();h.emitDoc('input');h.emitWin('focus');await settle();
  assert.equal(h.sends.length,0);
 }finally{h.page.dispose();}
});
