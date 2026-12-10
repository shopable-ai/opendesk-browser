import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {initChatGPTFixedBridgePage} from '../trusted/chatgpt-bridge-page.js';
import {createChatGPTTriggerObservations} from '../trusted/chatgpt-trigger-diagnostics.js';
import {createChatGPTBackgroundAdapter} from '../../../src/native-agent/chatgpt-background-adapter.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {REVIEWED_BUILTIN_TASK_RELEASES} from '../../../src/platform/tasks/builtin-releases.js';

const url='https://chatgpt.com/c/listener-events-12345678';
const settle=async()=>{for(let n=0;n<8;n++)await new Promise(setImmediate);};

// Keep discovery/admission real; replace Chrome transport and native gesture
// delivery, which Node cannot supply. The interval is deliberately not fired.
function fixture({background=true,visiblePanel=false,sendHook,commitHook,v2=false,readError,intentFields,installation}={}){
 const {document,window}=parseHTML('<html><body><main></main><form></form></body></html>');
 const docEvents=new Map(),winEvents=new Map(),sends=[],observations=[],reloads=[];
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
  navigation:{currentEntry:{key:'document-navigation'},addEventListener(){},removeEventListener(){}},
  MutationObserver:function(callback){notify=callback;return new window.MutationObserver(callback);},
  setInterval(fn){poll=fn;return 1;},clearInterval(){},
  addEventListener(type,fn){const handlers=winEvents.get(type)||new Set();handlers.add(fn);winEvents.set(type,handlers);},
  removeEventListener(type,fn){winEvents.get(type)?.delete(fn);}};win.top=win;
 win.location.reload=()=>reloads.push('reload');
 const snapshot={ok:true,route:'c/listener-events-12345678',idle:true,busy:false,answerComplete:true,
  draft:'',rich:false,users:[],assistants:[],form:document.querySelector('form'),editor:document.createElement('textarea'),
  sendButton:{disabled:false,getAttribute:()=>null}};
 const intent={protocol:'webflow.task.intent.v1',candidateId:'wf-events-123456789012345678901234',
  taskId:'baidu.search.top3',targetUrl:'https://www.baidu.com/',args:{query:'OpenDesk Browser',limit:3}};
 if(v2){intent.protocol='webflow.task.intent.v2';intent.returnMode='none';delete intent.targetUrl;}
 Object.assign(intent,intentFields);
 const identity=()=>readError??({ok:true,turnKey:snapshot.users.at(-1)?.getAttribute('data-message-id')??'turn',
  answerKey:snapshot.assistants.at(-1)?.getAttribute('data-message-id')??'answer',blocks:[JSON.stringify(intent)]});
 const prepared=message=>({requestId:'77777777-7777-4777-8777-'+String(turn).padStart(12,'0'),taskId:intent.taskId,
  targetUrl:'https://www.baidu.com/',args:intent.args,source:{tabId:9,documentId:'events-document',url},
  installation:{version:'1.1.2',manifestHash:'a'.repeat(64),contentHash:'b'.repeat(64),
   scriptId:'task:baidu.search.top3:1.1.2',revision:1,installationId:'events-install',generation:1},
  candidate:{text:message.candidateText,candidateId:JSON.parse(message.candidateText).candidateId,
   turnKey:message.turnKey,answerKey:message.answerKey},
  ...(installation?{installation}:{}),
  ...(background?{executionOwner:'background'}:{}),...(v2?{returnMode:'none',pendingApproval:true}:{})});
 const api={runtime:{id:'extension',getURL:path=>'chrome-extension://extension/'+(path||''),
  onMessage:{addListener(fn){listener=fn;},removeListener(){}},
  async sendMessage(message){
   (message.kind==='diagnostic-observation'?observations:sends).push(message);
   const result=sendHook?.(message,prepared);if(result!==undefined)return result;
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
  new Promise(resolve=>{
   if(listener({protocol:'opendesk.chatgpt.bridge.r12.v1',sourceUrl:url,...message},sender,resolve)===false)
    queueMicrotask(()=>resolve(undefined));
  });
 return {page,document,win,snapshot,sends,observations,reloads,reply,receive,resultObserved:resultObserved.promise,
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

test('only the fixed Worker can hand an exact pending draft back once, including when readiness is unknown',async()=>{
 const taskId='chatgpt.conversation.create',version='0.2.3';
 const release=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>row.taskId===taskId&&row.version===version);
 const installation={version,manifestHash:release.manifestHash,contentHash:release.sourceHash,
  scriptId:'task:'+taskId+':'+version,revision:1,installationId:randomUUID(),generation:1};
 const worker={id:'extension',url:'chrome-extension://extension/sw.js'};
 for(const confirmed of [true,false]){
  const h=fixture({v2:true,installation,intentFields:{taskId,args:{prompt:' leading\n\ntrailing ',send:false}},
   sendHook:(message,prepare)=>{
    if(message.kind==='auto-task')return {ok:true,data:{...prepare(message),targetUrl:'https://chatgpt.com/',expiresAt:Date.now()+10000}};
    if(message.kind==='background-ready')return {ok:true,data:{requestId:message.requestId,ready:true,draftOnce:confirmed}};
   }});
  try{
   h.reply();await settle();
   const {requestId,pendingAuto}=(await h.read()).data;
   assert.equal(pendingAuto.scope.args.send,false);
   const command={kind:'draft-once-handoff',requestId,handoffKey:randomUUID(),expiresAt:Date.now()+5000};
   assert.equal(await h.receive(command),undefined,'a Side Panel runtime message cannot supply the Worker receipt');
   assert.equal(await h.receive(command,{...worker,tab:{id:9}}),undefined);
   assert.equal((await h.receive({...command,requestId:randomUUID()},worker)).ok,false);
   assert.equal((await h.receive({...command,expiresAt:Date.now()},worker)).ok,false);
   assert.equal((await h.receive({...command,expiresAt:Date.now()+30000},worker)).ok,false);
   assert.deepEqual(h.sends.map(row=>row.kind),['auto-task']);
   const receipt=await h.receive(command,worker);
   assert.equal(receipt.ok,confirmed);
   if(confirmed)assert.deepEqual(receipt.data,{requestId,ready:true,draftOnce:true});
   else assert.match((await h.read()).data.status,/未确认启动/u);
   assert.equal((await h.receive(command,worker)).ok,false);
   await settle();
   assert.deepEqual(h.sends.filter(row=>row.kind!=='auto-task'),[{
    protocol:'opendesk.chatgpt.bridge.r12.v1',kind:'background-ready',requestId,handoffKey:command.handoffKey}]);
  }finally{h.page.dispose();}
 }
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
  captureApplication:async()=>()=>{},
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

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
const stages=(h,stage)=>h.observations.filter(event=>event.stage===stage);

test('the fixed V2 sender correlates a witnessed reply and a single attempt across a lost ACK',async()=>{
 const ack=Promise.withResolvers();
 const h=fixture({v2:true,sendHook:message=>{
  if(message.kind==='auto-task')return ack.promise;
  if(message.kind==='diagnostic-observation')return Promise.reject(Error('diagnostic receiver unavailable'));
 }});try{
  h.reply({complete:false});await settle();
  assert.deepEqual(stages(h,'reply').map(row=>row.status),['waiting']);
  assert.equal(h.sends.length,0);
  h.snapshot.busy=false;h.snapshot.idle=true;h.snapshot.answerComplete=true;
  h.poll();await settle();
  const original=h.sends[0];assert.equal(original.kind,'auto-task');
  assert.match(original.roundKey,uuid);assert.match(original.attemptKey,uuid);
  assert.notEqual(original.roundKey,original.attemptKey);
  h.poll();h.emitWin('focus');await settle();
  assert.equal(h.sends.length,1);
  ack.reject(Error('channel closed'));await settle();h.poll();await settle();
  assert.equal(h.sends.length,1);
  assert.deepEqual(stages(h,'delivery').map(event=>event.status),['attempted','ack-unknown']);
  assert.deepEqual(stages(h,'protocol').map(event=>event.status),['recognized']);
  assert.deepEqual(stages(h,'reply').map(event=>event.status),['waiting','complete']);
  for(const event of [...stages(h,'reply'),...stages(h,'protocol'),...stages(h,'delivery')]){
   assert.equal(event.roundKey,original.roundKey);assert.equal(event.sourceUrl,url);
   assert.ok(Object.keys(event).every(key=>['kind','protocol','sourceUrl','roundKey','attemptKey',
    'stage','status','observedAt','collectorKey','code'].includes(key)));
   assert.doesNotMatch(JSON.stringify(event),/OpenDesk Browser|wf-events|user-1|answer-1|channel closed/u);
  }
  assert.ok(stages(h,'delivery').every(event=>event.attemptKey===original.attemptKey));
 }finally{h.page.dispose();}
});

test('same-document rebind observes only a newly witnessed turn while the original ACK is pending',async()=>{
 const ack=Promise.withResolvers();let calls=0;
 const h=fixture({v2:true,sendHook:message=>{
  if(message.kind==='auto-task'&&++calls===1)return ack.promise;
 }});try{
  h.reply();await settle();
  const original=h.sends[0],firstCollector=stages(h,'collector')[0].collectorKey;
  h.emitWin('pagehide',{persisted:true});h.emitWin('pageshow',{persisted:true});
  h.poll();await settle();
  assert.equal(calls,1);
  const rebound=stages(h,'collector').filter(event=>event.status==='baseline').at(-1);
  assert.notEqual(rebound.collectorKey,firstCollector);
  h.reply();await settle();
  assert.equal(calls,2);
  const fresh=h.sends[1];
  assert.notEqual(fresh.roundKey,original.roundKey);assert.notEqual(fresh.attemptKey,original.attemptKey);
  assert.deepEqual(stages(h,'delivery').filter(event=>event.attemptKey===fresh.attemptKey).map(event=>event.status),
   ['attempted','acknowledged']);
  ack.reject(Error('obsolete ACK'));await settle();h.poll();
  assert.equal(calls,2);
  assert.deepEqual(stages(h,'delivery').filter(event=>event.attemptKey===original.attemptKey).map(event=>event.status),
   ['attempted']);
 }finally{h.emitWin('pagehide',{persisted:false});h.page.dispose();}
});

test('real page observations correlate with the receiver projection after the original attempt loses its ACK',async()=>{
 const source={tabId:9,documentId:'events-document',url};
 const sender={id:'extension',frameId:0,documentId:source.documentId,url,tab:{id:source.tabId}};
 const taskId='chatgpt.conversation.create',version='0.2.2';
 const {manifest}=JSON.parse(await readFile(new URL('../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.2.opendesk-task.json',import.meta.url),'utf8'));
 const release=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>row.taskId===taskId&&row.version===version);
 const installation={version,manifestHash:release.manifestHash,contentHash:release.sourceHash,
  scriptId:'task:'+taskId+':'+version,revision:manifest.program.revision,installationId:randomUUID(),generation:1};
 const args={prompt:'private test prompt',send:false};
 const receiver=createChatGPTTriggerObservations();
 const ackRecorded=Promise.withResolvers();
 const stored={};let writes=0,runnerCalls=0,requestId,verified=0;
 const ledger=createChatGPTBridgeTriggerLedger({storage:{
  async get(key){return {[key]:structuredClone(stored[key])};},
  async set(value){writes++;Object.assign(stored,structuredClone(value));}
 }});
 let pending=Promise.resolve();
 const queue=operation=>pending=pending.then(operation);
 const adapter=createChatGPTBackgroundAdapter({ledger,
  api:{webNavigation:{getFrame:async()=>({url,documentId:source.documentId})}},
  captureSource:async current=>{
   assert.equal(current.documentId,source.documentId);assert.equal(current.tab.id,source.tabId);assert.equal(current.url,url);
   return source;
  },captureApplication:async()=>()=>{},ensureRunner:async()=>{runnerCalls++;},
  verifyCandidate:async(_api,current,candidate)=>{
   assert.deepEqual(current,source);assert.equal(candidate.turnKey,'user-1');assert.equal(candidate.answerKey,'answer-1');
   assert.deepEqual(JSON.parse(candidate.text).args,args);verified++;
   return {officialUserMessageId:'official-test-user'};
  },verifyTaskScope:async scope=>{
   assert.equal(scope.taskId,taskId);if(scope.targetUrl)assert.equal(scope.targetUrl,'https://chatgpt.com/');
   return {...manifest,installation};
  },diagnostics:{...receiver,receipt:(...values)=>queue(()=>receiver.receipt(...values))}});
 const h=fixture({v2:true,intentFields:{taskId,args},sendHook:message=>{
  if(message.kind==='diagnostic-observation'){
   queue(()=>adapter.handle(message,sender));
   if(message.stage==='delivery'&&message.status==='ack-unknown')
    pending.then(ackRecorded.resolve,ackRecorded.reject);
   return pending;
  }
  if(message.kind==='auto-task'){
   return pending.then(()=>adapter.handle(message,sender)).then(admitted=>{
    requestId=admitted.requestId;
    assert.equal(admitted.pendingApproval,true);
    throw Error('ACK unavailable');
   });
  }
  return adapter.handle(message,sender);
 }});try{
  h.reply();await ackRecorded.promise;
  const row=await ledger.inspectWebTask(requestId);
  const diagnosticLink=row.diagnosticLink;
  assert.equal(row.status,'prepared');assert.deepEqual(row.source,source);
  assert.equal(row.scope.returnMode,'none');assert.deepEqual(row.scope.args,args);
  assert.equal(verified,3);assert.equal(writes,1);assert.equal(runnerCalls,0);
  const trusted=await receiver.read(source,[{requestId,diagnosticLink}]);
  const round=trusted.events.filter(event=>event.roundAlias===diagnosticLink.roundKey);
  assert.deepEqual(round.map(event=>[event.stage,event.status]),[
   ['witness','witnessed'],['reply','waiting-reply'],['reply','complete'],['protocol','recognized'],['send','attempted'],
   ['receive','received'],['parse','confirmed'],['registration','confirmed'],['match','confirmed'],
   ['admission','pending-approval'],['ack','unconfirmed']
  ]);
  assert.ok(round.every(event=>event.requestId===requestId&&event.candidateAlias===diagnosticLink.candidateAlias));
  assert.doesNotMatch(JSON.stringify(trusted),/https:|wf-events|private test prompt|ACK unavailable/u);
  assert.equal(h.sends.length,1);
  assert.deepEqual((await receiver.read({...source,documentId:'other-document'},[])).events,[]);
 }finally{h.page.dispose();}
});

test('the collector reports an unwitnessed generation during coverage and starts a new identity after a gap',async t=>{
 t.mock.method(Date,'now',()=>clock);
 let clock=1000;
 const h=fixture();try{
  const [baseline]=stages(h,'collector');
  assert.equal(baseline.status,'baseline');assert.equal(baseline.sequence,0);assert.match(baseline.collectorKey,uuid);
  h.snapshot.busy=true;h.snapshot.idle=false;h.snapshot.answerComplete=false;
  clock=1500;h.poll();
  assert.deepEqual(stages(h,'reply').map(event=>event.status),['unwitnessed']);
  clock=6000;h.poll();
  assert.deepEqual(stages(h,'collector').slice(0,2).map(event=>[event.status,event.sequence,event.observedAt]),
   [['baseline',0,1000],['heartbeat',1,6000]]);
  clock=16000;h.poll();
  const [,heartbeat,gap,rebound]=stages(h,'collector');
  assert.equal(heartbeat.collectorKey,baseline.collectorKey);
  assert.equal(gap.status,'interrupted');assert.equal(gap.collectorKey,baseline.collectorKey);
  assert.equal(rebound.status,'baseline');assert.notEqual(rebound.collectorKey,baseline.collectorKey);
  assert.equal(rebound.sequence,0);
  assert.deepEqual(stages(h,'reply').map(event=>event.status),['unwitnessed','unknown']);
  assert.equal(h.sends.length,0);
 }finally{h.page.dispose();}
});

test('the diagnostic probe proves current binding without creating, consuming or replacing a refresh challenge',async()=>{
 const h=fixture();try{
  const read=nonce=>h.receive({kind:'sidebar-probe',diagnosticOnly:true,nonce});
  const refresh=nonce=>h.receive({kind:'sidebar-refresh',nonce,expiresAt:Date.now()+1000});
  const baseline=stages(h,'collector')[0];
  const before=h.observations.length;
  assert.deepEqual(await read('read-only'),{ok:true,data:{url,nonce:'read-only',runtimeId:'extension',
   contentReady:true,observerAttached:true,siteReady:true,recovery:{allowed:true,reason:'idle'},
   collector:{collectorKey:baseline.collectorKey,sequence:0,observedAt:baseline.observedAt}}});
  assert.equal((await refresh('read-only')).ok,false);
  assert.equal((await h.receive({kind:'sidebar-probe',nonce:'original'})).ok,true);
  assert.equal((await read('diagnostic')).ok,true);
  assert.equal((await read('')).ok,false);
  assert.equal(await h.receive({kind:'sidebar-probe',diagnosticOnly:true,nonce:'forged'},
   {id:'extension',tab:{id:1},url:'chrome-extension://extension/sidepanel.html?hostInstanceId=real'}),undefined);
  assert.equal(h.observations.length,before);assert.equal(h.sends.length,0);assert.equal(h.reloads.length,0);
  assert.equal((await refresh('original')).ok,true);
  assert.deepEqual(h.reloads,['reload']);
 }finally{h.page.dispose();}
});

test('generic parser errors remain unknown and only allowlisted reader reasons leave the fixed runtime',async()=>{
 for(const [diagnosticReason,expected] of [[undefined,['unknown','E_CHAT_FORMAT']],
  ['quoted-task-protocol',['ignored','quoted-task-protocol']],['private chat text',['unknown','E_CHAT_FORMAT']]]){
  const h=fixture({v2:true,readError:{ok:false,diagnosticReason,error:{code:'E_CHAT_FORMAT',message:'private chat text'}}});try{
   h.reply();await settle();
   assert.deepEqual(stages(h,'protocol').map(event=>[event.status,event.code]),[expected]);
   assert.doesNotMatch(JSON.stringify(h.observations),/private chat text/u);
   assert.equal(h.sends.length,0);
  }finally{h.page.dispose();}
 }
});

// Original background-owned V2 no-return reconciliation. Pin the real release;
// only transport is replaced, never the page's discovery/settlement logic.
async function noReturnTerminalFixture(t){
 let now=Date.now();t.mock.method(Date,'now',()=>now);
 const taskId='chatgpt.conversation.create',version='0.2.3';
 const {manifest}=JSON.parse(await readFile(new URL('../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json',import.meta.url),'utf8'));
 const release=REVIEWED_BUILTIN_TASK_RELEASES.find(row=>row.taskId===taskId&&row.version===version);
 assert.ok(release,'the exact reviewed 0.2.3 release must exist');
 const installation={version,manifestHash:release.manifestHash,contentHash:release.sourceHash,
  scriptId:'task:'+taskId+':'+version,revision:manifest.program.revision,installationId:randomUUID(),generation:1};
 const runId=randomUUID(),resultId=randomUUID();let requestId,query={state:'running',delivery:'pending'};
 const h=fixture({v2:true,installation,intentFields:{taskId,args:{prompt:'Exact paragraph 🕊\n\n  keep spaces  ',send:true}},
  sendHook:(message,prepare)=>{
   if(message.kind==='auto-task'){
    const prepared={...prepare(message),targetUrl:'https://chatgpt.com/'};
    requestId=prepared.requestId;
    return {ok:true,data:prepared};
   }
   if(message.kind==='query')return {ok:true,data:{requestId,runId,resultId,...query}};
  }});
 try{
  h.reply();await settle();
  const pending=(await h.read()).data;
  assert.equal(pending.pendingAuto.scope.installation.version,version);
  assert.deepEqual(pending.pendingAuto.scope.installation,installation);
  assert.equal((await h.receive({kind:'sidebar-control',action:'approve-range',requestId})).ok,true);
  await settle();
  assert.equal(h.sends.filter(row=>row.kind==='background-ready').length,1,'background owner really attempted');
  // Bind the original result via the same trusted progress path used in production.
  const anchored=await h.receive({kind:'progress',stage:'result-ready',mode:'auto',taskId,requestId,
   scriptId:installation.scriptId,revision:installation.revision,targetUrl:'https://chatgpt.com/',runId,resultId},
   {id:'extension',url:'chrome-extension://extension/sw.js'});
  assert.equal(anchored?.data?.observed,true);
  assert.equal((await h.read()).data.runId,runId);
  assert.equal((await h.read()).data.resultId,resultId);
  return {h,runId,resultId,requestId,
   async reconcile(value){query=value;now+=5001;h.poll();await settle();},
   async recovery(){return (await h.receive({kind:'sidebar-probe',nonce:'terminal-probe',diagnosticOnly:true})).data.recovery;}};
 }catch(error){h.page.dispose();throw error;}
}

for(const terminal of ['failed','stopped'])
test('R1.1 no-return terminal '+terminal+' settles the original owner and admits only a fresh witness',async t=>{
 const f=await noReturnTerminalFixture(t),{h}=f;
 try{
  assert.equal((await f.recovery()).reason,'unresolved-request');
  const beforeQueries=h.sends.filter(row=>row.kind==='query').length;
  await f.reconcile({state:terminal,delivery:'not-required'});
  assert.ok(h.sends.filter(row=>row.kind==='query').length>beforeQueries,'the 5s read-only reconciliation actually ran');
  const view=(await h.read()).data;
  assert.equal(view.requestId,f.requestId);
  assert.equal(view.runId,f.runId);assert.equal(view.resultId,f.resultId);
  assert.equal(view.actions.cancel,false,'a settled owner must no longer offer Stop');
  if(terminal==='failed')assert.equal(view.error,true,'the original failure remains visible after settlement');
  assert.match(view.status,terminal==='failed'?/失败/u:/停止/u);
  assert.equal((await f.recovery()).allowed,true,'settled original no longer fences recovery as unresolved');
  h.poll();h.emitWin('focus');h.document.querySelector('main').append(' ');await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1,'settlement cannot replay the old witness');
  assert.equal((await h.read()).data.status,view.status,'idle observation does not clear the terminal error');
  h.reply();await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,2,'a fresh normal witness may now admit');
  assert.notEqual((await h.read()).data.requestId,f.requestId);
  assert.equal(h.sends.filter(row=>row.kind==='background-ready').length,1,'new candidate is still awaiting its own approval');
  assert.equal(h.sends.filter(row=>['execute','deliver','background-stop'].includes(row.kind)).length,0);
  assert.equal(h.snapshot.draft,'','no return text was filled');
 }finally{h.page.dispose();}
});

for(const [label,patch] of [
 ['missing delivery',{delivery:undefined}],['pending delivery',{delivery:'pending'}],
 ['unknown delivery',{delivery:'unknown'}],['unknown execution',{state:'unknown'}],
 ['wrong request',{requestId:randomUUID()}],['wrong run',{runId:randomUUID()}],
 ['wrong result',{resultId:randomUUID()}],['empty run',{runId:''}],['empty result',{resultId:''}]
])
test('R1.1 no-return terminal proof fence: '+label,async t=>{
 const f=await noReturnTerminalFixture(t),{h}=f;
 try{
  for(const state of ['failed','stopped']){
   const beforeQueries=h.sends.filter(row=>row.kind==='query').length;
   await f.reconcile({state,delivery:'not-required',...patch});
   assert.ok(h.sends.filter(row=>row.kind==='query').length>beforeQueries,'query really observed the invalid proof');
   const view=(await h.read()).data;
   assert.equal(view.requestId,f.requestId);assert.equal(view.runId,f.runId);assert.equal(view.resultId,f.resultId);
   assert.equal(view.actions.cancel,true,'unproven terminal state must not settle the original owner');
   assert.equal((await f.recovery()).reason,'unresolved-request');
  }
  h.reply();await settle();h.poll();h.emitWin('focus');await settle();
  assert.equal(h.sends.filter(row=>row.kind==='auto-task').length,1,'new witness cannot bypass unresolved original');
  assert.equal(h.sends.filter(row=>row.kind==='background-ready').length,1);
  assert.equal(h.sends.filter(row=>['execute','deliver','background-stop'].includes(row.kind)).length,0);
  assert.equal(h.snapshot.draft,'');
 }finally{h.page.dispose();}
});
