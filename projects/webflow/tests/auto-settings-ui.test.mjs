import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import * as React from 'react';
import {createChatGPTFixedBridgeHost} from '../../../src/native-agent/chatgpt-fixed-bridge-host.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {validateWebFlowTaskIntent} from '../../../src/native-agent/chatgpt-task-request.js';
import {assertAutoGrant} from '../src/auto-grants.js';
import {assertBuiltinIdentity} from '../../../src/libs/identity.js';

// React detects input event support once at import. Supply a DOM before loading
// its client so this fixture exercises onChange through real delegated events.
const bootstrap=parseHTML('<html><body></body></html>');
const bootstrapGlobals=new Map(['window','document'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
Object.assign(globalThis,{window:bootstrap.window,document:bootstrap.document});
bootstrap.document.oninput=null;
const {createRoot}=await import('react-dom/client');
for(const [key,value]of bootstrapGlobals){if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key];}

// Only transpile the real settings components in memory; no product output or Browser.
const compiled=await build({stdin:{contents:`
 export {createWebflowHostControls,WebflowAutoSettings,WebflowAutoControls,WebflowLocalCodexSettings} from './projects/webflow/trusted/AutoSettings.tsx';
 export {SharedProviderSettingsSheet} from './src/ui/react/components/provider-settings.tsx';
`,resolveDir:fileURLToPath(new URL('../../../',import.meta.url)),loader:'tsx'},
 bundle:true,write:false,packages:'external',format:'esm',jsx:'transform'});
const code=compiled.outputFiles[0].text.replace(/from "([^"]+)"/g,(_,name)=>
 `from ${JSON.stringify(import.meta.resolve(name))}`);
const {createWebflowHostControls,WebflowAutoSettings,WebflowAutoControls,WebflowLocalCodexSettings,SharedProviderSettingsSheet}=await import(
 'data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const installation={version:'1.1.1',manifestHash:'a'.repeat(64),contentHash:'b'.repeat(64),
 scriptId:'task:search:1.1.1',revision:1,installationId:'install-one',generation:1};
const task={taskId:'search',name:'搜索任务',description:'读取搜索结果',version:'1.1.1',
 siteOrigins:['https://search.example'],installation,paramsSchema:{type:'object',
 required:['query','limit'],properties:{query:{type:'string',default:'OpenDesk'},limit:{type:'integer',default:3}}}};
const scope={sourceOrigin:'https://chatgpt.com',taskId:'search',args:{query:'OpenDesk',limit:3},targetUrl:'https://search.example/',installation};
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};

function controller(){
 let snapshot={enabled:false,epoch:1,tasks:[task],grants:[],unavailable:[]};
 const calls=[];
 const api={
  readAutoSettings(){calls.push(['read']);return Promise.resolve(structuredClone(snapshot));},
  prepareAutoGrant(input){calls.push(['prepare',input]);return Promise.resolve({...input,taskName:task.name});},
  approveAutoTask(review,event){const {parameterPolicy,...scope}=review;calls.push(['approve',review,event]);snapshot={...snapshot,grants:[{
   taskId:review.taskId,grantId:'grant-one',state:'active',approvedAt:1793548800000,scope,
   ...(parameterPolicy?{parameterPolicy}:{})}]};return Promise.resolve(structuredClone(snapshot));},
  setAutoEnabled(value,event){calls.push(['enabled',value,event]);snapshot={...snapshot,enabled:value};return Promise.resolve(structuredClone(snapshot));},
  revokeAutoTask(taskId,event){calls.push(['revoke',taskId,event]);snapshot={...snapshot,grants:snapshot.grants.map(grant=>({...grant,state:'revoked'}))};return Promise.resolve(structuredClone(snapshot));}
 };
 return {api,calls,get snapshot(){return snapshot;},set snapshot(next){snapshot=next;}};
}

async function fixture(t,{sheet=false,entry=false,navigation=null,localCodexSettings=null,host=controller()}={}){
 const {window,document}=parseHTML('<html><body><div id="opendesk-react-app"></div></body></html>');
 const previous=new Map(['window','document','HTMLElement','Element','SVGElement','IS_REACT_ACT_ENVIRONMENT'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 Object.assign(globalThis,{window,document,HTMLElement:window.HTMLElement,Element:window.Element,SVGElement:window.SVGElement,IS_REACT_ACT_ENVIRONMENT:true});
 // Linkedom lacks textarea.defaultValue reflection. React initializes a newly
 // mounted controlled textarea via that browser property before writing value.
 Object.defineProperty(window.HTMLTextAreaElement.prototype,'defaultValue',{configurable:true,
  get(){return this.textContent;},set(value){this.textContent=value;}});
 const root=createRoot(document.getElementById('opendesk-react-app'));
 const settings={source:'local_codex',endpoint:'',model:'',hasApiKey:false,generation:0};
 let open=true,closed=0,saves=0;
 let display={hidden:false,data:{toolId:'webflow',enabled:true,preview:false,settingsOpen:false}};
 const providerSettings={settingsSnapshot:()=>settings,updateSettings(){saves++;}};
 const render=()=>React.act(async()=>root.render(sheet
  ?React.createElement(SharedProviderSettingsSheet,{doc:document,open,providerSettings,
    trustedProviderSections:React.createElement(WebflowAutoSettings,{webflowAuto:host.api}),onClose(){closed++;}})
  :entry?React.createElement(React.Fragment,null,
   React.createElement(WebflowAutoControls,{webflowAuto:host.api,display,visible:open,navigation}),
   localCodexSettings&&React.createElement(WebflowLocalCodexSettings,{webflowAuto:host.api,display,
    visible:open,onOpenNativeSettings:localCodexSettings}))
  :React.createElement(WebflowAutoSettings,{webflowAuto:host.api})));
 t.after(async()=>{
  await React.act(async()=>root.unmount());
  for(const [key,value]of previous){if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key];}
 });
 const find=id=>{const node=document.getElementById(id);return id==='webflow-auto-enabled'?(node?.querySelector('input')??node):node;};
 // isTrusted is injected ONLY in this DOM fixture to test the gate and event forwarding.
 // It cannot establish a real Chrome user gesture or Host authorization.
 const click=async(id,trusted=false)=>{
  const event=new window.Event('click',{bubbles:true,cancelable:true});
  Object.defineProperty(event,'isTrusted',{value:trusted});
  await React.act(async()=>find(id).dispatchEvent(event));return event;
 };
 const input=async(id,value)=>React.act(async()=>{
  const node=find(id);
  if(node.tagName==='SELECT'){
   const options=[...node.querySelectorAll('option')];
   for(const option of options)option.selected=false;
   options.find(option=>option.value===value).selected=true;
  }else Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),'value').set.call(node,value);
  node.dispatchEvent(new window.Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}));
 });
 await render();
 return {host,find,document,window,click,input,render,async setOpen(value){open=value;await render();},
  async setDisplay(value){display=value;await render();},async setHost(value){host=value;await render();},get saves(){return saves;},get closed(){return closed;}};
}

test('defaults come from the catalog schema, preparation displays exact scope and never approves',async t=>{
 const f=await fixture(t);
 assert.equal(String(f.find('webflow-auto-enabled').checked),'false');
 assert.deepEqual(JSON.parse(f.find('webflow-auto-args').value),scope.args);
 assert.equal(f.find('webflow-auto-target').value,scope.targetUrl);
 assert.equal(f.find('webflow-auto-approve'),null);
 const target='https://search.example/path?query=%E4%B8%AD&limit=3';
 await f.input('webflow-auto-target',target);
 await f.input('webflow-auto-args','{"query":"<script>review</script>","limit":3}');
 await f.click('webflow-auto-prepare');
 assert.deepEqual(f.host.calls.at(-1),['prepare',{...scope,targetUrl:target,args:{query:'<script>review</script>',limit:3}}]);
 const review=f.find('webflow-auto-review');
 assert.ok(review);assert.match(review.textContent,/搜索任务/);assert.ok(review.textContent.includes(target));
 assert.match(review.textContent,/<script>review<\/script>/);assert.equal(review.querySelector('script'),null);
 assert.match(review.textContent,/同一窗口中各 ChatGPT 对话/);
 assert.ok(review.textContent.includes(target));
 assert.match(review.textContent,/结果返回触发任务的原聊天/);
 assert.equal(review.querySelector('details').hasAttribute('open'),false);
 assert.equal(f.host.calls.filter(([kind])=>kind==='approve').length,0);
 await f.click('webflow-auto-approve');
 assert.equal(f.host.calls.filter(([kind])=>kind==='approve').length,0,'synthetic clicks must not authorize');
 const event=await f.click('webflow-auto-approve',true);
 assert.equal(f.host.calls.at(-1)[0],'approve');assert.equal(f.host.calls.at(-1)[2],event);
 assert.equal(f.find('webflow-auto-review'),null);
 assert.match(f.find('webflow-auto-grants').textContent,/搜索任务/);
 assert.equal(String(f.find('webflow-auto-enabled').checked),'false','approval does not enable auto mode');
});

for(const entry of [false,true])test(`automatic control keeps its slot through initial loading (${entry?'tool':'settings'})`,async t=>{
 const host=controller(),pending=deferred();
 host.api.readAutoSettings=()=>{host.calls.push(['read']);return pending.promise;};
 const f=await fixture(t,{host,entry});
 const slot=f.find('webflow-auto-control');
 assert.ok(slot,'reserve the control position before the first read completes');
 assert.equal(slot.querySelector('[role="switch"]'),null,'unknown must not appear off');
 assert.equal(f.find('webflow-auto-enabled').getAttribute('role'),'status');
 const emergency=f.find('webflow-auto-disable');
 assert.ok(emergency.closest('details'),'the emergency action has one stable management entry');
 if(entry)assert.equal(f.document.querySelector('[aria-label="Web Flow 运行状态"] #webflow-auto-disable'),null);
 await React.act(async()=>pending.resolve({...host.snapshot,enabled:true}));
 assert.equal(f.find('webflow-auto-control'),slot,'loading cannot move the control');
 assert.equal(f.find('webflow-auto-disable'),emergency,'successful reads cannot remove the recovery action');
 assert.equal(String(f.find('webflow-auto-enabled').checked),'true');
 assert.deepEqual(host.calls.map(([kind])=>kind),['read'],'opening never changes automatic authority');
});

test('saving and refreshing keep the same switch and emergency entry without adding a home action',async t=>{
 const host=controller(),f=await fixture(t,{entry:true,host}),pending=deferred();
 const input=f.find('webflow-auto-enabled'),slot=f.find('webflow-auto-control'),emergency=f.find('webflow-auto-disable');
 host.api.setAutoEnabled=(value,event)=>{host.calls.push(['enabled',value,event]);return pending.promise;};
 await f.click('webflow-auto-enabled',true);
 assert.equal(f.find('webflow-auto-enabled'),input);
 assert.equal(f.document.querySelector('[aria-label="Web Flow 运行状态"] #webflow-auto-disable'),null);
 await React.act(async()=>pending.resolve({...host.snapshot,enabled:true}));
 const reading=deferred();host.api.readAutoSettings=()=>reading.promise;
 await f.click('webflow-runtime-open');await f.click('webflow-runtime-tab-scope');
 await f.click('webflow-auto-refresh');
 assert.equal(f.find('webflow-auto-control'),slot);
 assert.equal(f.find('webflow-auto-enabled'),input);
 assert.equal(f.find('webflow-auto-disable'),emergency);
 await React.act(async()=>reading.resolve({...host.snapshot,enabled:true}));
 assert.equal(f.find('webflow-auto-enabled'),input);
});

test('every edited scope invalidates a review, including an in-flight preparation and edit-then-restore',async t=>{
 const host=controller(),pending=deferred();
 host.api.prepareAutoGrant=input=>{host.calls.push(['prepare',input]);return pending.promise;};
 const f=await fixture(t,{host});
 await f.click('webflow-auto-prepare');
 await f.input('webflow-auto-args','{"query":"changed","limit":3}');
 await f.input('webflow-auto-args',JSON.stringify(scope.args));
 await f.input('webflow-auto-source','https://source.example');
 await f.input('webflow-auto-source','https://chatgpt.com');
 await React.act(async()=>pending.resolve({...scope,taskName:task.name}));
 assert.equal(f.find('webflow-auto-approve'),null,'a stale async result cannot restore an invalidated review');
 host.api.prepareAutoGrant=async input=>({...input,taskName:task.name});
 for(const [id,value]of [['webflow-auto-source','https://source.example'],['webflow-auto-target',scope.targetUrl+'next'],['webflow-auto-args','{}'],['webflow-auto-task','search']]){
  await f.click('webflow-auto-prepare');assert.ok(f.find('webflow-auto-approve'));
  await f.input(id,value);assert.equal(f.find('webflow-auto-approve'),null,id);
 }
 await f.input('webflow-auto-args','{"bad":');
 const count=host.calls.filter(([kind])=>kind==='prepare').length;
 await f.click('webflow-auto-prepare');
 assert.equal(host.calls.filter(([kind])=>kind==='prepare').length,count);
 assert.match(f.find('webflow-auto-error').textContent,/JSON/);
});

function keywordController(){
 const host=controller(),search={...task,taskId:'baidu.search.top3',name:'百度搜索',paramsSchema:{type:'object',additionalProperties:false,
  required:['query','limit'],properties:{query:{type:'string',title:'搜索关键词',default:'OpenDesk',minLength:1,maxLength:120},
   limit:{type:'integer',title:'结果数量',enum:[3],default:3}}}};
 host.snapshot={...host.snapshot,tasks:[search]};
 host.api.prepareAutoGrant=async input=>{
  host.calls.push(['prepare',input]);return {...input,taskName:search.name,...(input.parameterPolicy?{
   parameterPolicy:{...input.parameterPolicy,paramsSchema:search.paramsSchema}}:{})};
 };
 return {host,search};
}
test('keyword approval defaults to variable search input and changing to exact invalidates the review',async t=>{
 const {host}=keywordController(),f=await fixture(t,{host});
 assert.equal(f.find('webflow-auto-parameter-policy').value,'variable');
 await f.click('webflow-auto-prepare');
 assert.deepEqual(host.calls.at(-1)[1].parameterPolicy,{mode:'schema',variableKeys:['query']});
 assert.match(f.find('webflow-auto-review').textContent,/1–120 字/);
 await f.input('webflow-auto-parameter-policy','exact');assert.equal(f.find('webflow-auto-review'),null);
 await f.click('webflow-auto-prepare');assert.equal(host.calls.at(-1)[1].parameterPolicy,undefined);
 await f.input('webflow-auto-parameter-policy','variable');await f.click('webflow-auto-prepare');
 await f.click('webflow-auto-approve',true);
 assert.match(f.find('webflow-auto-grants').textContent,/关键词不固定/);
 assert.deepEqual(host.snapshot.grants[0].parameterPolicy.variableKeys,['query']);
 assert.equal(host.snapshot.enabled,false,'task approval does not silently enable the global switch');
});
test('legacy keyword approval opens a review with its existing target and args without silently extending authority',async t=>{
 const {host,search}=keywordController(),oldScope={...scope,taskId:search.taskId,args:{query:'旧关键词',limit:3}};
 host.snapshot={...host.snapshot,enabled:true,grants:[{taskId:search.taskId,grantId:'old',state:'active',approvedAt:0,scope:oldScope}]};
 const f=await fixture(t,{host}),button=[...f.find('webflow-auto-grants').querySelectorAll('button')].find(node=>node.textContent==='改为允许更换关键词…');
 assert.ok(button);await React.act(async()=>button.dispatchEvent(new f.window.Event('click',{bubbles:true})));
 assert.equal(f.find('webflow-auto-task').value,search.taskId);
 assert.deepEqual(JSON.parse(f.find('webflow-auto-args').value),oldScope.args);
 assert.equal(f.find('webflow-auto-prepare').closest('details').open,true);
 assert.equal(host.snapshot.grants[0].parameterPolicy,undefined);
 assert.equal(host.calls.filter(([kind])=>kind==='approve'||kind==='enabled').length,0);
 await f.click('webflow-auto-prepare');await f.click('webflow-auto-approve',true);
 assert.equal(host.snapshot.enabled,true);assert.deepEqual(host.snapshot.grants[0].parameterPolicy.variableKeys,['query']);
});

test('total switch and per-task revoke require native gestures and reflect only Host results',async t=>{
 const host=controller();host.snapshot={...host.snapshot,grants:[{taskId:'search',grantId:'one',state:'active',approvedAt:0,scope}]};
 const f=await fixture(t,{host}),pending=deferred();
 host.api.setAutoEnabled=(value,event)=>{host.calls.push(['enabled',value,event]);return pending.promise;};
 await f.click('webflow-auto-enabled');assert.equal(host.calls.at(-1)[0],'read');
 const event=await f.click('webflow-auto-enabled',true);
 assert.deepEqual(host.calls.at(-1),['enabled',true,event]);
 assert.equal(String(f.find('webflow-auto-enabled').checked),'false','no optimistic persistence');
 await React.act(async()=>pending.resolve({...host.snapshot,enabled:true}));
 assert.equal(String(f.find('webflow-auto-enabled').checked),'true');
 const revoke=[...f.find('webflow-auto-grants').querySelectorAll('button')][0];
 assert.ok(revoke);const revokeEvent=new f.window.Event('click',{bubbles:true});
 Object.defineProperty(revokeEvent,'isTrusted',{value:true});
 await React.act(async()=>revoke.dispatchEvent(revokeEvent));
 assert.deepEqual(host.calls.at(-1),['revoke','search',revokeEvent]);
 assert.match(f.find('webflow-auto-grants').textContent,/已撤销/);
 assert.match(f.document.body.textContent,/自动运行决定是否接收新任务/);
 assert.match(f.document.body.textContent,/不.*回滚.*已经开始/);
});

test('diagnostic refresh reports unavailable tasks and errors without inventing an enabled state',async t=>{
 const host=controller(),f=await fixture(t,{host});
 host.api.setAutoEnabled=async()=>{throw Error('installation changed');};
 await f.click('webflow-auto-enabled',true);
 assert.match(f.find('webflow-auto-error').textContent,/installation changed/);
 assert.equal(f.document.querySelector('[role="switch"]'),null);
 assert.equal(f.find('webflow-auto-enabled').hasAttribute('aria-checked'),false,'unknown is not a fake off state');
 host.snapshot={...host.snapshot,tasks:[],unavailable:[{taskId:'missing-task',reason:'缺少网站访问权限'}]};
 await f.click('webflow-auto-refresh');
 assert.match(f.document.body.textContent,/缺少网站访问权限/);
 assert.equal(f.find('webflow-auto-prepare').disabled,true);
 assert.equal(String(f.find('webflow-auto-enabled').checked),'false');
});

test('runtime mismatch explains the upgrade prerequisite while preserving the exact grant without offering execution',async t=>{
 let data={},starts=0;
 const storage={get:async key=>({[key]:structuredClone(data[key])}),set:async value=>Object.assign(data,structuredClone(value))};
 const ledger=createChatGPTBridgeTriggerLedger({storage});
 await ledger.approveAuto(scope);await ledger.setAutoEnabled(true);
 const original=await ledger.readAutoSettings();
 const manifest={taskId:task.taskId,version:task.version,title:task.name,siteOrigins:task.siteOrigins,
  paramsSchema:task.paramsSchema,program:{revision:1,sourceHash:installation.contentHash}};
 const pinned={abi:'opendesk-builtins.v10',catalogSha256:'c'.repeat(64),bundleSha256:'d'.repeat(64)};
 const bridge=createChatGPTFixedBridgeHost({isVerifiedSidePanel:()=>true,
  api:{runtime:{async sendMessage(message){
   assert.equal(message.kind,'auto-settings','reading the failure cannot mutate approvals');
   return {ok:true,data:await ledger.readAutoSettings()};
  }},permissions:{contains:async()=>true}},
  client:{request:async method=>{
   if(method==='listTaskCatalog')return {installed:[{taskId:task.taskId,...installation,enabled:true}],
    catalog:[{taskId:task.taskId,version:task.version,manifestHash:installation.manifestHash,stage:'available',manifest}]};
   assert.equal(method,'resolveInstalledTask');
   assertBuiltinIdentity(pinned,{...pinned,bundleSha256:'e'.repeat(64)});
  },controller:{snapshotControllerRun:async()=>{throw Error('No run exists');}}},
  host:{start:async()=>{starts++;throw Error('No run permitted');}}});
 t.after(async()=>{await React.act(async()=>bridge.dispose());});
 const f=await fixture(t,{host:{api:bridge}});
 const snapshot=await bridge.readAutoSettings();
 assert.equal(snapshot.unavailable[0].code,'E_BUILTIN_VERSION_UNAVAILABLE');
 assert.equal(snapshot.tasks.length,0);
 assert.deepEqual(await ledger.readAutoSettings(),original,'the frozen approval and switch survive a runtime update');
 assert.match(f.find('webflow-auto-grants').textContent,/先.*验证.*升级/);
 assert.match(f.find('webflow-auto-grants').textContent,/原批准保留/);
 assert.ok(f.find('webflow-auto-grants').textContent.includes(scope.targetUrl));
 assert.equal(String(f.find('webflow-auto-enabled').checked),'true');
 assert.equal(f.find('webflow-auto-prepare').disabled,true);
 assert.equal(f.find('webflow-auto-grants').querySelector('textarea'),null);
 assert.equal([...f.find('webflow-auto-grants').querySelectorAll('button')].some(b=>b.textContent.includes('生成')),false);
 assert.equal(f.document.querySelector('[aria-label="撤销 search 的自动准入"]').disabled,false);
 assert.equal(starts,0);
});

test('installation rejection clears approval and never retries; refresh exposes the new installation',async t=>{
 const host=controller(),f=await fixture(t,{host});
 await f.click('webflow-auto-prepare');assert.ok(f.find('webflow-auto-review'));
 host.api.approveAutoTask=(review,event)=>{
  host.calls.push(['approve',review,event]);return Promise.reject(Error('任务安装身份或 generation 已改变'));
 };
 await f.click('webflow-auto-approve',true);
 assert.equal(f.find('webflow-auto-review'),null);
 assert.match(f.find('webflow-auto-error').textContent,/generation/);
 const nextTask={...task,installation:{...installation,installationId:'new-install',generation:2}};
 host.snapshot={...host.snapshot,epoch:2,tasks:[nextTask]};
 await f.click('webflow-auto-refresh');
 assert.equal(host.calls.filter(([kind])=>kind==='approve').length,1);
 await f.click('webflow-auto-prepare');
 assert.deepEqual(host.calls.at(-1)[1].installation,nextTask.installation);
});

test('read failure or a pending catalog never removes the deny-only switch and known task revocation',async t=>{
 const host=controller();host.snapshot={...host.snapshot,enabled:true,
  grants:[{taskId:'search',grantId:'known',state:'active',approvedAt:0,scope}]};
 const f=await fixture(t,{host});
 host.api.readAutoSettings=async()=>{throw Error('catalog unavailable');};
 await f.click('webflow-auto-refresh');
 assert.equal(f.find('webflow-auto-enabled').hasAttribute('aria-checked'),false);
 assert.ok(f.find('webflow-auto-grants').textContent.includes('当前状态未确认'));
 assert.equal(f.find('webflow-auto-disable').disabled,false);
 await f.click('webflow-auto-disable',true);
 assert.equal(host.calls.at(-1)[0],'enabled');assert.equal(host.calls.at(-1)[1],false);
 assert.equal(String(f.find('webflow-auto-enabled').checked),'false');
 const pending=deferred();host.api.readAutoSettings=()=>pending.promise;
 await f.click('webflow-auto-refresh');
 await f.click('webflow-auto-disable',true);
 assert.equal(host.calls.at(-1)[1],false);
 await React.act(async()=>pending.resolve({...host.snapshot,enabled:true}));
 assert.equal(String(f.find('webflow-auto-enabled').checked),'false','late catalog cannot override confirmed shutdown');
});
test('same-version replacement is explained as invalid approval and scope discloses source and result delivery',async t=>{
 const host=controller();host.snapshot={...host.snapshot,grants:[{taskId:'search',grantId:'old',state:'active',approvedAt:0,scope}],
  tasks:[{...task,installation:{...installation,generation:2,installationId:'new'}}]};
 const f=await fixture(t,{host});
 assert.match(f.find('webflow-auto-grants').textContent,/安装已变化.*需重新批准/);
 assert.match(f.document.body.textContent,/ChatGPT.*各对话.*原聊天/);
 assert.equal(host.calls.some(([kind])=>kind==='approve'),false);
});

test('approved task generates a fresh strict five-field ChatGPT instruction without enabling or dispatching',async t=>{
 const host=controller();
 const approvedScope={...scope,args:{query:'中文 / ``` <script> "引号"、反斜杠 \\ 与字面 \\u002f',limit:3}};
 host.snapshot={...host.snapshot,grants:[{taskId:'search',grantId:'one',state:'active',approvedAt:0,scope:approvedScope}]};
 const f=await fixture(t,{host});
 const button=()=>[...f.find('webflow-auto-grants').querySelectorAll('button')].find(b=>b.textContent.includes('生成'));
 const clickGenerate=()=>React.act(async()=>button().dispatchEvent(new f.window.Event('click',{bubbles:true})));
 await clickGenerate();
 const field=()=>f.find('webflow-auto-grants').querySelector('textarea');
 const prompt=field().value;
 assert.ok(field().hasAttribute('readOnly')||field().readOnly===true,field().outerHTML);
 assert.ok(prompt.includes('"targetUrl":"https://search.example/"'),'the visible instruction uses a readable URL');
 assert.ok(prompt.includes(JSON.stringify(approvedScope.args.query)),'parameter punctuation stays readable with only required JSON escaping');
 const json=prompt.slice(prompt.indexOf('{'));
 const intent=validateWebFlowTaskIntent(json);
 assert.deepEqual(validateWebFlowTaskIntent(json.replaceAll('/',String.raw`\u002f`)),intent,
  'legal JSON escapes are decoded internally without changing the task or literal backslash text');
 assert.deepEqual(Object.keys(intent).sort(),['args','candidateId','protocol','targetUrl','taskId']);
 assert.equal(intent.protocol,'webflow.task.intent.v1');
 assert.equal(intent.taskId,scope.taskId);assert.equal(intent.targetUrl,scope.targetUrl);
 assert.deepEqual(intent.args,approvedScope.args);
 assert.match(f.find('webflow-auto-grants').textContent,/总开关已关闭/);
 await clickGenerate();
 const next=JSON.parse(field().value.slice(field().value.indexOf('{')));
 assert.notEqual(next.candidateId,intent.candidateId);
 assert.deepEqual(host.calls.map(([kind])=>kind),['read'],'generation cannot prepare, approve, enable or start');
 assert.equal(f.document.querySelector('script'),null);
 host.snapshot={...host.snapshot,tasks:[{...task,installation:{...installation,generation:2}}]};
 await f.click('webflow-auto-refresh');
 assert.equal(button(),undefined,'an outdated installation cannot produce an approved instruction');
 assert.equal(field(),null,'refresh discards the old instruction');
});

for(const showExecutionTab of [undefined,false,true])test(`generated instruction preserves search visibility ${showExecutionTab??'default'} inside args`,async t=>{
 const host=controller(),args={query:'OpenDesk',limit:3,...(showExecutionTab===undefined?{}:{showExecutionTab})};
 host.snapshot={...host.snapshot,grants:[{taskId:'search',grantId:'visibility',state:'active',approvedAt:0,scope:{...scope,args}}]};
 const f=await fixture(t,{host});
 const button=[...f.find('webflow-auto-grants').querySelectorAll('button')].find(b=>b.textContent.includes('生成'));
 await React.act(async()=>button.dispatchEvent(new f.window.Event('click',{bubbles:true})));
 const prompt=f.find('webflow-auto-grants').querySelector('textarea').value;
 const intent=validateWebFlowTaskIntent(prompt.slice(prompt.indexOf('{')));
 assert.deepEqual(Object.keys(intent).sort(),['args','candidateId','protocol','targetUrl','taskId']);
 assert.deepEqual(intent.args,args);
 assert.equal(prompt.endsWith('\n'),false);
 assert.match(prompt,/两部分/);assert.match(prompt,/只放一个/);
 assert.deepEqual(host.calls.map(([kind])=>kind),['read']);
});

test('unknown, unverified or revoked approval never offers a generated automatic instruction',async t=>{
 const host=controller();host.snapshot={...host.snapshot,catalogVerified:false,
  grants:[{taskId:'search',grantId:'one',state:'active',approvedAt:0,scope}]};
 const f=await fixture(t,{host});
 const hasGenerate=()=>[...f.find('webflow-auto-grants').querySelectorAll('button')].some(b=>b.textContent.includes('生成'));
 assert.equal(hasGenerate(),false);
 host.snapshot={...host.snapshot,catalogVerified:true,grants:[{...host.snapshot.grants[0],state:'revoked'}]};
 await f.click('webflow-auto-refresh');assert.equal(hasGenerate(),false);
 host.api.readAutoSettings=async()=>{throw Error('read failed');};
 await f.click('webflow-auto-refresh');assert.equal(hasGenerate(),false);
 assert.equal(f.find('webflow-auto-disable').disabled,false,'deny-only management remains available');
});

test('copy preserves the exact generated instruction and clipboard failure keeps it available for manual copying',async t=>{
 const host=controller();host.snapshot={...host.snapshot,
  grants:[{taskId:'search',grantId:'one',state:'active',approvedAt:0,scope}]};
 const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');let copied='';
 const clipboard={writeText:async text=>{copied=text;}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard}});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'navigator',original);else delete globalThis.navigator;});
 const f=await fixture(t,{host});
 const click=label=>React.act(async()=>[...f.find('webflow-auto-grants').querySelectorAll('button')]
  .find(b=>b.textContent===label).dispatchEvent(new f.window.Event('click',{bubbles:true})));
 await click('生成 ChatGPT 指令');
 const prompt=f.find('webflow-auto-grants').querySelector('textarea').value;
 assert.ok(prompt.includes('https://search.example/'));
 assert.equal(prompt.includes(String.raw`\u002f`),false);
 await click('复制指令');assert.equal(copied,prompt);
 assert.match(f.find('webflow-auto-grants').textContent,/指令已复制/);
 clipboard.writeText=async()=>{throw Error('permission denied');};
 await click('复制指令');assert.match(f.find('webflow-auto-grants').textContent,/⌘C \/ Ctrl\+C/);
 assert.equal(f.find('webflow-auto-grants').querySelector('textarea').value,prompt);
 assert.deepEqual(host.calls.map(([kind])=>kind),['read']);
});
test('generating an instruction reveals and selects its actual text without running a task',async t=>{
 const host=controller();host.snapshot={...host.snapshot,enabled:true,
  grants:[{taskId:'search',grantId:'one',state:'active',approvedAt:0,scope}]};
 const f=await fixture(t,{host}),events=[];
 const methods=[[f.window.HTMLElement.prototype,'scrollIntoView'],
  [f.window.HTMLTextAreaElement.prototype,'focus'],[f.window.HTMLTextAreaElement.prototype,'select']]
  .map(([prototype,key])=>[prototype,key,Object.getOwnPropertyDescriptor(prototype,key)]);
 t.after(()=>{for(const [prototype,key,descriptor]of methods){
  if(descriptor)Object.defineProperty(prototype,key,descriptor);else delete prototype[key];
 }});
 // Linkedom has no layout/focus selection. Observe the real component's calls
 // at these browser-only boundaries; native visibility is checked separately.
 f.window.HTMLElement.prototype.scrollIntoView=function(){events.push(['reveal',this]);};
 f.window.HTMLTextAreaElement.prototype.focus=function(){events.push(['focus',this]);};
 f.window.HTMLTextAreaElement.prototype.select=function(){events.push(['select',this]);};
 const generate=[...f.find('webflow-auto-grants').querySelectorAll('button')]
  .find(button=>button.textContent==='生成 ChatGPT 指令');
 await React.act(async()=>generate.dispatchEvent(new f.window.Event('click',{bubbles:true})));
 const field=f.find('webflow-auto-grants').querySelector('textarea');
 assert.ok(field.value.length>100);
 assert.ok(events.some(([kind,node])=>kind==='reveal'&&(node===field||node.contains(field))),
  'new instruction must be revealed inside the scrollable approval card');
 assert.ok(events.some(([kind,node])=>kind==='focus'&&node===field));
 assert.ok(events.some(([kind,node])=>kind==='select'&&node===field));
 assert.deepEqual(host.calls.map(([kind])=>kind),['read']);
});

test('refreshing unchanged approval preserves the generated draft; changed scope or failed verification removes it',async t=>{
 const host=controller();host.snapshot={...host.snapshot,enabled:true,epoch:11,
  grants:[{taskId:'search',grantId:'one',state:'active',approvedAt:0,scope}]};
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');await f.click('webflow-runtime-tab-scope');
 const field=()=>f.find('webflow-auto-grants').querySelector('textarea');
 const generate=()=>React.act(async()=>[...f.find('webflow-auto-grants').querySelectorAll('button')]
  .find(button=>button.textContent.includes('生成')).dispatchEvent(new f.window.Event('click',{bubbles:true})));
 await generate();const prompt=field().value;
 const pending=deferred();host.api.readAutoSettings=()=>pending.promise;
 await f.click('webflow-auto-refresh');
 assert.equal(field()?.value,prompt,'a read must not unmount the unsent instruction');
 assert.ok([...f.find('webflow-auto-grants').querySelectorAll('button')]
  .find(button=>button.textContent==='复制指令').disabled,'copy waits for scope verification');
 await React.act(async()=>pending.resolve(structuredClone(host.snapshot)));
 assert.equal(field().value,prompt);
 await f.click('webflow-runtime-tab-help');await f.click('webflow-runtime-tab-scope');
 const close=f.document.querySelector('[aria-label="关闭运行与授权"]');
 await React.act(async()=>close.dispatchEvent(new f.window.Event('click',{bubbles:true})));
 await f.click('webflow-runtime-open');assert.equal(field().value,prompt);
 host.snapshot={...host.snapshot,grants:[{...host.snapshot.grants[0],
  scope:{...scope,args:{query:'changed',limit:3}}}]};
 host.api.readAutoSettings=async()=>structuredClone(host.snapshot);
 await f.click('webflow-auto-refresh');assert.equal(field(),null,'a changed scope invalidates its old instruction');
 await generate();assert.equal(JSON.parse(field().value.slice(field().value.indexOf('{'))).args.query,'changed');
 host.api.readAutoSettings=async()=>{throw Error('verification unavailable');};
 await f.click('webflow-auto-refresh');assert.equal(field(),null);
 assert.deepEqual(host.calls.map(([kind])=>kind),['read'],'view changes never enable, approve or execute');
});

for(const taskId of ['search','google.search.top3'])test(`real Host ${taskId} exact Schema approval reaches UI and retains revocation fences`,async t=>{
 const selectedInstallation={...installation,scriptId:'task:'+taskId+':'+installation.version};
 const selectedTask={...task,taskId,installation:selectedInstallation};
 const selectedScope={...scope,taskId,installation:selectedInstallation};
 let data={},catalogReadFailure=false;
 const storage={get:async key=>({[key]:structuredClone(data[key])}),set:async value=>Object.assign(data,structuredClone(value))};
 const ledger=createChatGPTBridgeTriggerLedger({storage});
 const manifest={taskId:selectedTask.taskId,version:selectedTask.version,title:selectedTask.name,siteOrigins:selectedTask.siteOrigins,
  paramsSchema:{type:'object',additionalProperties:false,required:['query','limit'],properties:{
   query:{type:'string',title:'关键词',default:'OpenDesk'},limit:{type:'integer',title:'数量',default:3},
   showExecutionTab:{type:'boolean',title:'显示执行页',default:true}}},
  program:{revision:selectedInstallation.revision,sourceHash:selectedInstallation.contentHash}};
 const installed={taskId:selectedTask.taskId,...selectedInstallation,enabled:true};
 const bridge=createChatGPTFixedBridgeHost({isVerifiedSidePanel:()=>true,
  api:{runtime:{async sendMessage(message){
   try{
    const result=await (message.kind==='auto-settings'?ledger.readAutoSettings():message.kind==='auto-grant'?ledger.approveAuto(message.scope):
     message.kind==='auto-revoke'?ledger.revokeAuto(message.taskId):ledger.setAutoEnabled(message.enabled));
    return {ok:true,data:result};
   }catch(error){return {ok:false,error:{code:error.code,message:error.message}};}
  }},permissions:{contains:async()=>true}},
  client:{request:async method=>{if(method==='listTaskCatalog'&&catalogReadFailure)throw Error('catalog read failed');
   return method==='listTaskCatalog'?{installed:[installed],catalog:[{taskId:selectedTask.taskId,
   version:selectedTask.version,manifestHash:selectedInstallation.manifestHash,stage:'available',manifest}]}:{...installed,manifest};},
   controller:{snapshotControllerRun:async()=>{throw Error('no run expected');}}},host:{start:async()=>{throw Error('no run expected');}}});
 t.after(async()=>{await React.act(async()=>bridge.dispose());});
 const f=await fixture(t,{host:{api:bridge}});
 await f.click('webflow-auto-prepare');await f.click('webflow-auto-approve',true);
 assert.match(f.find('webflow-auto-grants').textContent,/授权有效/);
 assert.equal((await bridge.readAutoSettings()).grants[0].taskId,taskId);
 assert.deepEqual((await bridge.readAutoSettings()).grants[0].parameterPolicy.variableKeys,[]);
 assert.match(f.find('webflow-auto-grants').textContent,/可选参数省略/);
 assert.doesNotMatch(f.find('webflow-auto-grants').textContent,/关键词不固定/);
 await f.click('webflow-auto-enabled',true);
 const settings=await ledger.readAutoSettings(),sourceUrl='https://chatgpt.com/c/ui-test-12345678';
 assert.ok(assertAutoGrant(settings,selectedScope,{sourceUrl}));
 assert.throws(()=>assertAutoGrant(settings,{...selectedScope,args:{...selectedScope.args,showExecutionTab:false}},{sourceUrl}));
 installed.generation=2;catalogReadFailure=true;
 await f.click('webflow-auto-refresh');await f.click('webflow-auto-disable',true);
 assert.match(f.find('webflow-auto-grants').textContent,/安装状态待核验/);
 assert.doesNotMatch(f.find('webflow-auto-grants').textContent,/授权有效/);
 const revoke=f.document.querySelector('[aria-label="撤销 '+taskId+' 的自动准入"]');assert.ok(revoke);
 const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:true});
 await React.act(async()=>revoke.dispatchEvent(event));
 assert.equal((await ledger.readAutoSettings()).grants[taskId].state,'revoked');
 const candidateId='wf-real-ui-revoked',candidate={candidateId,turnKey:'new-turn',answerKey:'new-answer',text:JSON.stringify({
  protocol:'webflow.task.intent.v1',candidateId,taskId,args:selectedScope.args,targetUrl:selectedScope.targetUrl})};
 await assert.rejects(ledger.admitAuto({source:{tabId:9,documentId:'doc',url:'https://chatgpt.com/c/ui-test-12345678'},...selectedScope,candidate}),
  {code:'E_WEBFLOW_AUTO_DENIED'});
 await assert.rejects(bridge.revokeAutoTask(undefined,{isTrusted:true}),{code:'E_BRIDGE_SCHEMA'});
});
test('a known task can be revoked while a catalog read is pending and late reads stay ignored',async t=>{
 const host=controller();host.snapshot={...host.snapshot,enabled:true,
  grants:[{taskId:'search',grantId:'known',state:'active',approvedAt:0,scope}]};
 const f=await fixture(t,{host}),pending=deferred();host.api.readAutoSettings=()=>pending.promise;
 await f.click('webflow-auto-refresh');
 const button=f.document.querySelector('[aria-label="撤销 search 的自动准入"]');assert.equal(button.disabled,false);
 const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:true});
 await React.act(async()=>button.dispatchEvent(event));assert.equal(host.calls.at(-1)[0],'revoke');
 await React.act(async()=>pending.resolve({...host.snapshot,grants:[{taskId:'search',grantId:'old',state:'active',approvedAt:0,scope}]}));
 assert.match(f.find('webflow-auto-grants').textContent,/已撤销/);
});

test('existing settings portal owns Web Flow; closing and reopening discards review without saving AI settings',async t=>{
 const f=await fixture(t,{sheet:true});
 assert.equal(f.document.querySelectorAll('[role="dialog"]').length,1);
 assert.equal(f.document.querySelectorAll('form').length,1);
 assert.ok(f.find('webflow-auto-title'));
 await f.click('webflow-auto-prepare');assert.ok(f.find('webflow-auto-review'));
 assert.equal(f.saves,0);assert.equal(f.closed,0);
 const event=new f.window.Event('keydown',{bubbles:true,cancelable:true});
 Object.defineProperty(event,'key',{value:'Enter'});
 await React.act(async()=>f.find('webflow-auto-target').dispatchEvent(event));
 assert.equal(event.defaultPrevented,true,'scope input Enter cannot submit the outer AI settings form');
 const ime=new f.window.Event('keydown',{bubbles:true,cancelable:true});
 Object.defineProperties(ime,{key:{value:'Enter'},isComposing:{value:true}});
 await React.act(async()=>f.find('webflow-auto-target').dispatchEvent(ime));
 assert.equal(ime.defaultPrevented,false,'IME confirmation retains its native editing behavior');
 for(const marker of ['isComposing','keyCode']){
  const escape=new f.window.Event('keydown',{bubbles:true,cancelable:true});
  Object.defineProperties(escape,{key:{value:'Escape'},[marker]:{value:marker==='isComposing'?true:229}});
  await React.act(async()=>f.find('webflow-auto-args').dispatchEvent(escape));
  assert.equal(f.closed,0,'IME Escape must preserve settings and review');
 }
 await f.setOpen(false);assert.equal(f.find('webflow-auto-review'),null);
 await f.setOpen(true);assert.equal(f.find('webflow-auto-review'),null);
 assert.equal(f.saves,0);
});


for(const entry of [false,true])test(`file experiments stay outside ${entry?'installed Web Flow':'shared AI settings'} task controls`,async t=>{
 // Reproduce the real extension URL API; without it the old file link was
 // silently absent in this DOM fixture, hiding the unrelated home entry.
 const chrome=Object.getOwnPropertyDescriptor(globalThis,'chrome');
 Object.defineProperty(globalThis,'chrome',{configurable:true,value:{runtime:{getURL:path=>'chrome-extension://fixture/'+path}}});
 t.after(()=>{if(chrome)Object.defineProperty(globalThis,'chrome',chrome);else delete globalThis.chrome;});
 const host=controller(),f=await fixture(t,{host,entry});
 assert.ok(f.find('webflow-auto-control'),'the actual task controls are mounted');
 if(entry){await f.click('webflow-runtime-open');await f.click('webflow-runtime-tab-help');}
 assert.ok(!f.document.querySelector('a[href*="chatgpt-files-controls"]'),
  'experimental file recovery belongs in Native settings, outside automatic task controls');
 assert.deepEqual(host.calls.map(([kind])=>kind),['read'],'opening task management never changes file or task authority');
});

test('installed Web Flow exposes one real slider; other tools, previews and disabled installs do not',async t=>{
 const host=controller(),f=await fixture(t,{entry:true});
 const slider=()=>f.document.querySelector('[role="switch"]');
 assert.equal(slider().tagName,'INPUT');
 assert.ok(f.document.querySelector('[data-slot="switch-thumb"]'));
 assert.ok(f.document.querySelector('[role="dialog"]').closest('[hidden]'),'management is outside the application flow');
 await f.click('webflow-auto-enabled',true);
 assert.equal(slider().checked,true);
 await f.setOpen(false);assert.equal(slider(),null);
 await f.setOpen(true);assert.equal(slider().checked,true,'reopening reads the saved Host value');
 const display={hidden:false,data:{toolId:'webflow',enabled:true,preview:false,settingsOpen:false}};
 for(const change of [{toolId:'other'},{enabled:false},{preview:true},{settingsOpen:true}]){
  await f.setDisplay({...display,data:{...display.data,...change}});assert.equal(slider()?.tagName??null,null);
 }
 await f.setDisplay({...display,hidden:true});assert.equal(slider()?.tagName??null,null);
 await f.setDisplay(display);assert.equal(slider().checked,true);
});

test('Local Codex opens only from the enabled installed Web Flow settings and a trusted click',async t=>{
 const opened=[];
 const f=await fixture(t,{entry:true,localCodexSettings:section=>opened.push(section)});
 const button='webflow-local-codex-settings';
 assert.equal(f.find(button),null);
 const settings={hidden:false,data:{toolId:'webflow',enabled:true,preview:false,settingsOpen:true}};
 await f.setDisplay(settings);
 assert.equal(f.find(button).textContent,'本机 Codex 设置');
 assert.equal(f.find('webflow-runtime-open')?.tagName??null,null);
 await f.click(button);
 assert.deepEqual(opened,[]);
 await f.click(button,true);
 assert.deepEqual(opened,['local-agent']);
 for(const change of [{toolId:'other'},{enabled:false},{preview:true},{settingsOpen:false}]){
  await f.setDisplay({...settings,data:{...settings.data,...change}});
  assert.equal(f.find(button),null);
 }
 await f.setDisplay({...settings,hidden:true});
 assert.equal(f.find(button),null);
 await f.setDisplay(settings);
 await f.setOpen(false);
 assert.equal(f.find(button),null);
});

test('runtime Tab can leave a natively scrollable prompt to reach review controls',async t=>{
 const f=await fixture(t,{entry:true});
 await f.click('webflow-runtime-open');
 const panel=f.find('webflow-runtime-panel');
 const prompt=f.document.createElement('pre');
 // Chrome includes overflowing text in the tab order even when tabIndex is -1.
 const last=f.document.createElement('button');
 panel.append(prompt,last);
 const first=panel.querySelector('button');
 for(const control of [first,last]){
  Object.defineProperty(control,'tabIndex',{value:0});
  control.getClientRects=()=>[{}];
 }
 const tabFrom=node=>{
  Object.defineProperty(f.document,'activeElement',{configurable:true,value:node});
  const event=new f.window.Event('keydown',{bubbles:true,cancelable:true});
  Object.defineProperty(event,'key',{value:'Tab'});
  node.dispatchEvent(event);
  return event.defaultPrevented;
 };
 assert.equal(tabFrom(prompt),false);
 assert.equal(tabFrom(last),true);
});

test('runtime details occupy a separate panel; navigation preserves scope drafts without authorizing',async t=>{
 const host=controller(),controls=[];
 host.api.readBridgeState=async()=>({session:null,receipt:null});
 host.api.controlBridge=async(...args)=>{controls.push(args);throw Error('navigation must not control a task');};
 const f=await fixture(t,{entry:true,host});
 const panel=()=>f.document.querySelector('[role="dialog"]');
 assert.ok(f.find('webflow-runtime-open'),'the application exposes one explicit management entry');
 assert.equal(panel().closest('[hidden]')!==null,true,'details take no application space by default');
 await f.click('webflow-runtime-open');
 assert.equal(panel().closest('[hidden]'),null);
 await f.click('webflow-runtime-tab-scope');
 await f.input('webflow-auto-args','{"query":"保留草稿","limit":3}');
 await f.click('webflow-runtime-tab-task');
 await f.click('webflow-runtime-tab-scope');
 assert.equal(f.find('webflow-auto-args').value,'{"query":"保留草稿","limit":3}');
 const imeEscape=new f.window.Event('keydown',{bubbles:true,cancelable:true});
 Object.defineProperties(imeEscape,{key:{value:'Escape'},isComposing:{value:true}});
 await React.act(async()=>f.find('webflow-auto-args').dispatchEvent(imeEscape));
 assert.equal(panel().closest('[hidden]'),null,'IME cancellation must not dismiss the runtime panel');
 const close=panel().querySelector('[aria-label="关闭运行与授权"]');
 await React.act(async()=>close.dispatchEvent(new f.window.Event('click',{bubbles:true})));
 await f.click('webflow-runtime-open');
 assert.equal(f.find('webflow-auto-args').value,'{"query":"保留草稿","limit":3}');
 const escape=new f.window.Event('keydown',{bubbles:true,cancelable:true});
 Object.defineProperty(escape,'key',{value:'Escape'});
 await React.act(async()=>f.find('webflow-auto-args').dispatchEvent(escape));
 assert.ok(panel().closest('[hidden]'),'ordinary Escape dismisses the panel');
 const display={hidden:false,data:{toolId:'webflow',enabled:true,preview:false,settingsOpen:false}};
 await f.setDisplay({...display,data:{...display.data,settingsOpen:true}});
 assert.equal(f.find('webflow-runtime-open')?.tagName??null,null,'tool settings hide runtime controls');
 await f.setDisplay(display);
 await f.click('webflow-runtime-open');
 assert.equal(f.find('webflow-auto-args').value,'{"query":"保留草稿","limit":3}',
  'the unsaved authorization draft survives a round trip through tool settings');
 assert.deepEqual(f.host.calls.map(([kind])=>kind),['read'],'opening or switching views only reads settings');
 assert.deepEqual(controls,[]);
});

test('the compact summary preserves pre-request progress and rejection diagnostics',async t=>{
 const host=controller();
 let status='指令仍在草稿，请在 ChatGPT 亲自发送';
 host.api.readBridgeState=async()=>({source:{documentId:'doc'},session:{status,requestId:null,fields:{},tasks:[],actions:{}}});
 host.api.controlBridge=async()=>{throw Error('no request may run');};
 const f=await fixture(t,{entry:true,host});
 assert.equal(f.find('webflow-runtime-summary').textContent,status);
 await f.click('webflow-runtime-open');
 for(const next of ['等待同一新消息及完整任务协议','历史或未见证发送，不会自动运行']){
  status=next;
  const refresh=[...f.document.querySelector('[aria-label="Web Flow 当前任务"]').querySelectorAll('button')]
   .find(button=>button.textContent==='刷新状态');
  await React.act(async()=>refresh.dispatchEvent(new f.window.Event('click',{bubbles:true})));
  assert.equal(f.find('webflow-runtime-summary').textContent,status);
 }
});

test('trusted sidebar shows same-run execution, persistence, release and chat delivery separately; query never runs a task',async t=>{
 const host=controller(),calls=[];
 const view={source:{tabId:9,documentId:'doc',url:'https://chatgpt.com/c/sidebar-test-12345678'},
  session:{url:'https://chatgpt.com/c/sidebar-test-12345678',status:'脚本已完成',requestId:'request-one',runId:'run-one',resultId:'result-one',
   actions:{run:true,cancel:true},fields:{task:'search',query:'OpenDesk',target:'https://search.example/',args:'{}'},tasks:[]},
  receipt:{execution:'completed',persistence:'verified',release:'released',delivery:'unknown',value:{status:'success',count:3}}};
 host.api.readBridgeState=async()=>{calls.push(['read']);return structuredClone(view);};
 host.api.controlBridge=async(value,event)=>{calls.push(['control',value,event]);return structuredClone(view);};
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 assert.equal(f.document.querySelector('[role="dialog"]').closest('[hidden]'),null);
 const panel=f.document.querySelector('[aria-label="Web Flow 当前任务"]');assert.ok(panel);
 assert.match(panel.textContent,/持久结果已核实同一 Run \/ Result/);assert.match(panel.textContent,/资源释放已释放/);
 assert.match(panel.textContent,/原聊天交付结果未知/);assert.ok(panel.textContent.includes('"count": 3'));
 assert.equal(panel.querySelector('pre').closest('details').hasAttribute('open'),false,'raw results are available on demand');
 const click=async(label,trusted)=>{
  const button=[...panel.querySelectorAll('button')].find(node=>node.textContent===label);assert.ok(button);
  const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:trusted});
  await React.act(async()=>button.dispatchEvent(event));return event;
 };
 await click('查询原请求',true);assert.equal(calls.filter(([kind])=>kind==='control').length,0);
 await click('执行本次任务',false);assert.equal(calls.filter(([kind])=>kind==='control').length,0);
 const event=await click('执行本次任务',true),command=calls.find(([kind])=>kind==='control');
 assert.equal(command[1].requestId,'request-one');assert.deepEqual(command[1].source,view.source);assert.equal(command[2],event);
 view.session.requestId='request-two';view.session.runId=null;view.session.resultId=null;view.receipt=null;
 await click('查询原请求',true);assert.equal(panel.textContent.includes('"count": 3'),false);
});

test('source input defaults to ChatGPT, reviews the selected origin and invalidates stale reviews',async t=>{
 const host=controller(),f=await fixture(t,{host});
 assert.equal(f.find('webflow-auto-source').value,'https://chatgpt.com');
 await f.input('webflow-auto-source','https://source.example');await f.click('webflow-auto-prepare');
 assert.equal(host.calls.at(-1)[1].sourceOrigin,'https://source.example');
 assert.match(f.find('webflow-auto-review').textContent,/https:\/\/source.example/);
 await f.input('webflow-auto-source','https://other.example');
 assert.equal(f.find('webflow-auto-approve'),null);
 assert.equal(host.calls.some(([kind])=>kind==='approve'),false);
});
test('Generic grants describe standard events and never offer ChatGPT instruction generation',async t=>{
 const host=controller();host.snapshot={...host.snapshot,grants:[{taskId:'search',grantId:'generic',state:'active',approvedAt:0,
  scope:{...scope,sourceOrigin:'https://source.example'}}]};
 const f=await fixture(t,{host});
 assert.equal([...f.find('webflow-auto-grants').querySelectorAll('button')].some(b=>b.textContent.includes('生成')),false);
 assert.match(f.find('webflow-auto-grants').textContent,/标准事件/);
});

test('one-time ChatGPT instructions distinguish installed Schema capabilities from reviewed scopes without granting permission',async t=>{
 const host=controller();host.snapshot={...host.snapshot,catalogVerified:true,grants:[{taskId:'search',grantId:'one',state:'active',approvedAt:0,scope}]};
 const f=await fixture(t,{host});
 const instructions=f.find('webflow-chatgpt-instructions');assert.ok(instructions);
 assert.ok(instructions.value.includes('"targetUrl":"https://search.example/"'),'capability context shows readable URLs');
 assert.equal(instructions.value.includes(String.raw`\u002f`),false);
 const capabilities=instructions.value.slice(instructions.value.indexOf('[{'),instructions.value.indexOf('}]')+2);
 assert.equal(JSON.parse(capabilities)[0].targetUrl,scope.targetUrl);
 assert.deepEqual(JSON.parse(capabilities)[0].paramsSchema,task.paramsSchema);
 const scopes=instructions.value.slice(instructions.value.lastIndexOf('[{'),instructions.value.lastIndexOf('}]')+2);
 assert.equal(JSON.parse(scopes)[0].targetUrl,scope.targetUrl);
 assert.deepEqual(JSON.parse(scopes)[0].args,scope.args);
 assert.match(instructions.value,/本条首次接入只确认理解，不执行任务，不输出任务候选/);
 assert.match(instructions.value,/省略默认 true/);assert.match(instructions.value,/严格 boolean/);
 assert.match(instructions.value,/仍创建后台页、搜索并返回真实回执/);
 assert.ok(instructions.value.includes('尚未批准'));assert.ok(instructions.value.includes('等待本机可信审阅'));
 assert.ok(instructions.value.includes('OpenDesk'));assert.ok(instructions.value.includes('每次'));
 assert.ok(!instructions.value.includes(installation.installationId));
 let copied='';const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{copied=text;}}}});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'navigator',original);else delete globalThis.navigator;});
 await f.click('webflow-chatgpt-copy');assert.equal(copied,instructions.value);
 assert.equal(host.calls.filter(([kind])=>kind!=='read').length,0);
 host.snapshot={...host.snapshot,epoch:3,grants:host.snapshot.grants.map(g=>({...g,state:'revoked'}))};
 await f.click('webflow-auto-refresh');
 assert.ok(f.find('webflow-chatgpt-instructions'),'installed capability remains available without an active exact grant');
 host.snapshot={...host.snapshot,catalogVerified:false};await f.click('webflow-auto-refresh');
 assert.equal(f.find('webflow-chatgpt-instructions'),null,'an unverified catalog cannot publish capabilities');
});

test('ordinary chat capability requests the installed 0.2 send operation without granting it',async t=>{
 const host=controller();host.snapshot={...host.snapshot,catalogVerified:true,grants:[],tasks:[{
  ...task,taskId:'chatgpt.conversation.create',version:'0.2.0',siteOrigins:['https://chatgpt.com'],
  paramsSchema:{type:'object',required:['prompt'],properties:{prompt:{type:'string'},send:{type:'boolean',default:false}}}
 }]};
 const f=await fixture(t,{host}),instructions=f.find('webflow-chatgpt-instructions').value;
 assert.ok(instructions.includes('args.send 必须为 true'));
 assert.ok(instructions.includes('必须等待本机精确审阅'));
 assert.ok(instructions.includes('独立 B 的单次发送和原 A 的单次结果回传'));
 assert.equal(host.calls.filter(([kind])=>kind!=='read').length,0);
 host.snapshot={...host.snapshot,tasks:[{...host.snapshot.tasks[0],version:'0.2.1'}]};
 await f.click('webflow-auto-refresh');
 assert.ok(f.find('webflow-chatgpt-instructions').value.includes('args.send 必须为 true'));
 host.snapshot={...host.snapshot,tasks:[{...host.snapshot.tasks[0],version:'0.2.2'}]};
 await f.click('webflow-auto-refresh');
 const explicit=f.find('webflow-chatgpt-instructions').value;
 for(const pair of ['send=false,returnMode="none"','send=true,returnMode="none"','send=true,returnMode="draft"','send=true,returnMode="send"'])
   assert.ok(explicit.includes(pair),pair);
 assert.ok(explicit.includes('send=false 不得配 draft/send'));
 assert.ok(explicit.includes('历史 V1/V2 授权不自动扩大'));
 assert.ok(!explicit.includes('args.send 必须为 true'),'explicit 0.2.2 must not suggest the old implicit send rule');
 assert.equal(host.calls.filter(([kind])=>kind!=='read').length,0);
 host.snapshot={...host.snapshot,tasks:[{...host.snapshot.tasks[0],version:'0.2.3'}]};
 await f.click('webflow-auto-refresh');
 const paragraph=f.find('webflow-chatgpt-instructions').value;
 assert.ok(paragraph.includes('0.2.3 当前仅审阅不回填模式'));
 assert.match(paragraph,/仅批准本次 B 拟稿/);
 assert.match(paragraph,/无需开启自动运行/);
 assert.doesNotMatch(paragraph,/运行仍需.*自动运行开关/);
 assert.ok(paragraph.includes('returnMode 必须为 "none"'));
 assert.ok(!paragraph.includes('send=true,returnMode="draft"'));
 assert.ok(!paragraph.includes('send=true,returnMode="send"'));
 assert.equal(host.calls.filter(([kind])=>kind!=='read').length,0);
 host.snapshot={...host.snapshot,tasks:[{...host.snapshot.tasks[0],version:'0.3.0'}]};
 await f.click('webflow-auto-refresh');
 assert.ok(!f.find('webflow-chatgpt-instructions').value.includes('args.send 必须为 true'));
});

test('pending candidate review shows exact parameters and identity; only a native click forwards this same review',async t=>{
 const host=controller(),calls=[];
 const pendingAuto={scope:{...scope,args:{query:'OpenDesk Browser SDK',limit:3}},
  candidate:{candidateId:'wf-pending-review',text:'candidate bytes',turnKey:'turn-sdk',answerKey:'answer-sdk'}};
 const source={tabId:9,documentId:'sdk-document',url:'https://chatgpt.com/c/sdk-review-12345678'};
 host.api.readBridgeState=async()=>({source,session:{url:source.url,status:'待批准，尚未执行',
  requestId:'pending-request',pendingAuto,fields:{},tasks:[],actions:{cancel:true}},receipt:null});
 host.api.controlBridge=async(value,event)=>{calls.push({value,event});return host.api.readBridgeState();};
 const f=await fixture(t,{entry:true,host});await f.click('webflow-runtime-open');
 const review=f.document.querySelector('[aria-label="任务范围审核"]');assert.ok(review);
 assert.ok(review.textContent.includes('OpenDesk Browser SDK'));assert.ok(review.textContent.includes(installation.installationId));
 assert.ok(review.textContent.includes(source.documentId));assert.match(review.textContent,/目标、参数或安装版本尚未获准/);
 const button=[...review.querySelectorAll('button')].find(n=>n.textContent==='批准此精确范围并执行');
 for(const trusted of [false,true]){
  const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:trusted});
  await React.act(async()=>button.dispatchEvent(event));assert.equal(calls.length,trusted?1:0);
 }
 assert.deepEqual(calls[0].value,{source,requestId:'pending-request',action:'approve-range',pendingAuto});
});
test('pending keyword review exposes one ordinary approval and forwards only the chosen policy with the original candidate',async t=>{
 const {host,search}=keywordController(),calls=[];
 const pendingAuto={scope:{...scope,taskId:search.taskId,args:{query:'时间清单',limit:3}},
  candidate:{candidateId:'wf-pending-keyword',text:'candidate bytes',turnKey:'turn-keyword',answerKey:'answer-keyword'}};
 const source={tabId:9,documentId:'keyword-document',url:'https://chatgpt.com/c/keyword-12345678'};
 host.api.readBridgeState=async()=>({source,session:{url:source.url,status:'待批准，尚未执行',
  requestId:'pending-keyword-request',pendingAuto,fields:{},tasks:[],actions:{cancel:true}},receipt:null});
 host.api.controlBridge=async(value,event)=>{calls.push({value,event});return host.api.readBridgeState();};
 const f=await fixture(t,{entry:true,host});await f.click('webflow-runtime-open');
 const review=f.document.querySelector('[aria-label="任务范围审核"]');
 assert.match(review.textContent,/时间清单/);assert.match(review.textContent,/1–120 字/);
 const button=[...review.querySelectorAll('button')].find(node=>node.textContent==='允许更换关键词并执行');
 assert.ok(button);assert.equal(button.closest('details'),null);
 for(const trusted of [false,true]){
  const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:trusted});
  await React.act(async()=>button.dispatchEvent(event));assert.equal(calls.length,trusted?1:0);
 }
 assert.deepEqual(calls[0].value,{source,requestId:'pending-keyword-request',action:'approve-range',pendingAuto,
  parameterPolicy:{mode:'schema',variableKeys:['query']}});
 const exact=[...review.querySelectorAll('button')].find(node=>node.textContent==='批准此精确范围并执行');
 assert.ok(exact.closest('details'));
 assert.equal(host.calls.filter(([kind])=>kind==='read').length,2,'successful approval refreshes the parent authorization summary');
});

test('compact Listener is reachable in runtime management; refresh requires authoritative permission and explicit trusted confirmation',async t=>{
 const host=controller(),calls=[];
 let view={source:{tabId:9,documentId:'listener-doc',url:'https://chatgpt.com/c/listener'},session:null,receipt:null,
  listener:{state:'refresh-required',reason:'旧文档尚未加载监听器',checkedAt:1,recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.refreshBridge=async(value,event)=>{calls.push({value,event});return {...view,listener:{state:'ready',recovery:{allowed:false}}};};
 const f=await fixture(t,{entry:true,host});
 const status=f.find('webflow-listener');assert.ok(status);
 // Compare a scalar: formatting a failed DOM equality walks React's cyclic graph.
 assert.equal(Boolean(status.closest('[hidden]')),true,'compact homepage keeps diagnostic controls inside runtime management');
 assert.equal(f.document.querySelectorAll('#webflow-listener').length,1);
 await f.click('webflow-runtime-open');
 assert.equal(status.closest('[hidden]')===null,true,'the real management entry exposes Listener controls');
 assert.match(status.textContent,/需要刷新/);assert.ok(status.querySelector('[aria-hidden="true"]'));
 assert.equal(status.querySelectorAll('[aria-live]').length,1);
 assert.equal(status.querySelector('[aria-live]').querySelector('button'),null);
 await f.click('webflow-listener-refresh',true);assert.equal(calls.length,0);
 assert.match(f.find('webflow-listener-confirmation').textContent,/草稿/);
 await f.click('webflow-listener-confirm',false);assert.equal(calls.length,0);
 const event=await f.click('webflow-listener-confirm',true);
 assert.deepEqual(calls[0],{value:{source:view.source},event});
 assert.match(status.textContent,/消息检测就绪/);
 view={...view,listener:{state:'refresh-required',recovery:{allowed:false,reason:'仍有任务'}}};
 await f.click('webflow-listener-check');assert.equal(f.find('webflow-listener-refresh').disabled,true);
 view={...view,source:null,listener:{state:'refresh-required',recovery:{allowed:true}}};
 await f.click('webflow-listener-check');assert.equal(f.find('webflow-listener-refresh').disabled,true);
});

test('context invalidation removes stale ready immediately and ignores late reads; errors never preserve ready',async t=>{
 const host=controller();let invalidate,reads=0;
 const pending=deferred();
 const ready={source:{documentId:'old'},listener:{state:'ready',recovery:{allowed:false}},work:{state:'unknown'}};
 host.api.subscribeBridgeContext=fn=>{invalidate=fn;return ()=>{invalidate=null;};};
 host.api.readBridgeState=()=>++reads===1?Promise.resolve(ready):pending.promise;
 const f=await fixture(t,{entry:true,host});
 assert.match(f.find('webflow-listener').textContent,/消息检测就绪/);
 assert.ok(f.find('webflow-listener-records'));
 await f.click('webflow-listener-check');
 await React.act(async()=>invalidate());
 assert.doesNotMatch(f.find('webflow-listener').querySelector('[aria-live]').textContent,/消息检测就绪/);
 await React.act(async()=>pending.resolve(ready));
 assert.doesNotMatch(f.find('webflow-listener').querySelector('[aria-live]').textContent,/消息检测就绪/);
 host.api.readBridgeState=async()=>{throw Error('离线');};
 await f.click('webflow-listener-check');
 assert.match(f.find('webflow-listener').textContent,/未确认/);
});


test('Listener polling is single-flight across the closed and open task panel and recovers after timeout',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),pending=deferred();let reads=0;
 const ready={source:{documentId:'new'},session:null,listener:{state:'ready',checkedAt:1,recovery:{allowed:false}}};
 host.api.readBridgeState=()=>{reads++;return reads===1?pending.promise:Promise.resolve(ready);};
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 await React.act(async()=>t.mock.timers.tick(2400));assert.equal(reads,1);
 await React.act(async()=>t.mock.timers.tick(5600));
 assert.match(f.find('webflow-listener').querySelector('[aria-live]').textContent,/未确认/);
 await f.click('webflow-listener-check');assert.equal(reads,2);
 assert.equal(f.find('webflow-listener').querySelector('[aria-live]').textContent,'消息检测就绪');
 const live=f.find('webflow-listener').querySelector('[aria-live]');
 ready.listener.checkedAt=2;
 await React.act(async()=>t.mock.timers.tick(1200));assert.equal(reads,3);
 assert.equal(f.find('webflow-listener').querySelector('[aria-live]'),live,'poll timestamps do not replace the live region');
 await React.act(async()=>pending.resolve({listener:{state:'refresh-required'}}));
 assert.equal(live.textContent,'消息检测就绪','a timed out read cannot overwrite fresh state');
});

test('background listener checks keep the homepage text and controls stable until facts change',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),poll=deferred();let reads=0;
 const view={source:{documentId:'stable-home'},session:{status:'等待新的完整任务',fields:{},tasks:[],actions:{}},
  listener:{state:'ready',reason:'已连接当前对话，正在等待新的完整任务。',recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=()=>++reads===1?Promise.resolve(structuredClone(view)):poll.promise;
 host.api.refreshBridge=async()=>view;
 const f=await fixture(t,{entry:true,host});
 const surface=f.document.querySelector('[aria-label="Web Flow 运行状态"]');
 const before=surface.textContent;
 const buttons=['webflow-listener-check','webflow-listener-refresh'].map(id=>f.find(id));
 assert.ok(buttons.every(button=>!button.disabled));
 await React.act(async()=>t.mock.timers.tick(1200));
 assert.equal(reads,2);
 assert.equal(surface.textContent,before,'a pending background check must not insert a temporary warning row');
 assert.ok(buttons.every(button=>!button.disabled),'background reads must not pulse the buttons between enabled and disabled');
 await React.act(async()=>t.mock.timers.tick(1200));assert.equal(reads,2,'quiet reads remain single-flight');
 await React.act(async()=>poll.resolve({...view,listener:{...view.listener,checkedAt:2}}));
 assert.equal(surface.textContent,before);
});

test('manual listener checks do not turn a safe refresh into a temporary blocked-reason paragraph',async t=>{
 const host=controller(),pending=deferred();let reads=0;
 const view={source:{documentId:'manual-check'},session:null,
  listener:{state:'ready',recovery:{allowed:true,reason:'刷新只重新连接当前对话，不重发消息或重跑任务。'}},work:{state:'idle'}};
 host.api.readBridgeState=()=>++reads===1?Promise.resolve(view):pending.promise;
 host.api.refreshBridge=async()=>view;
 const f=await fixture(t,{entry:true,host});
 const before=f.find('webflow-listener').textContent;
 await f.click('webflow-listener-check');
 assert.equal(f.find('webflow-listener-refresh').disabled,true,'manual checks still block competing recovery controls');
 assert.equal(f.find('webflow-listener').textContent,before);
 assert.equal(f.find('webflow-listener-refresh-reason'),null);
 await React.act(async()=>pending.resolve(view));
});

test('quiet listener checks still clear stale readiness on failure and recover without a loading pulse',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),poll=deferred();let reads=0;
 const view={source:{documentId:'quiet-failure'},session:null,
  listener:{state:'ready',recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=()=>++reads===1?Promise.resolve(view):poll.promise;
 host.api.refreshBridge=async()=>view;
 const f=await fixture(t,{entry:true,host});
 const live=f.find('webflow-listener').querySelector('[aria-live]');
 await React.act(async()=>t.mock.timers.tick(1200));
 assert.equal(live.textContent,'消息检测就绪');
 await React.act(async()=>poll.reject(Error('连接已断开')));
 assert.equal(live.textContent,'监听状态未确认');
 assert.equal(f.find('webflow-listener-refresh').disabled,true);
 host.api.readBridgeState=async()=>view;
 await React.act(async()=>t.mock.timers.tick(1200));
 assert.equal(live.textContent,'消息检测就绪');
});

test('controller replacement rejects old reads and refresh replies; unmount unsubscribes',async t=>{
 const old=controller(),pending=deferred(),refresh=deferred();let unsubscribed=0;
 const source={documentId:'old'};
 old.api.readBridgeState=async()=>({source,listener:{state:'refresh-required',recovery:{allowed:true}}});
 old.api.refreshBridge=()=>refresh.promise;
 old.api.subscribeBridgeContext=()=>()=>{unsubscribed++;};
 const f=await fixture(t,{entry:true,host:old});
 await f.click('webflow-listener-refresh');await f.click('webflow-listener-confirm',true);
 const next=controller();next.api.readBridgeState=()=>pending.promise;
 await f.setHost(next);assert.equal(unsubscribed,1);
 await React.act(async()=>refresh.resolve({source,listener:{state:'ready'}}));
 assert.equal(f.find('webflow-listener').querySelector('[aria-live]').textContent,'正在检查监听状态…');
 await f.setOpen(false);
 await React.act(async()=>pending.resolve({source,listener:{state:'ready'}}));
 assert.equal(f.find('webflow-listener'),null);
});

test('unknown work opens original records and context changes dismiss a pending refresh confirmation',async t=>{
 const host=controller();let invalidate,refreshes=0;
 host.api.readBridgeState=async()=>({source:{documentId:'doc'},session:null,
  listener:{state:'refresh-required',recovery:{allowed:true}},work:{state:'unknown'},
  history:[{requestId:'original-unknown',scope:{taskId:'search'},createdAt:1,receipt:{execution:'unknown',delivery:'unknown'}}]});
 host.api.subscribeBridgeContext=fn=>{invalidate=fn;};
 host.api.refreshBridge=async()=>{refreshes++;};
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-listener-records');
 assert.equal(f.document.querySelector('[role="dialog"]').closest('[hidden]'),null);
 assert.equal(f.document.querySelector('[data-webflow-original-records]').open,true);
 assert.match(f.document.querySelector('[data-webflow-original-records]').textContent,/original-unknown/);
 await f.click('webflow-listener-refresh');assert.ok(f.find('webflow-listener-confirmation'));
 await React.act(async()=>invalidate());
 assert.equal(f.find('webflow-listener-confirmation'),null);assert.equal(refreshes,0);
 assert.equal(f.find('webflow-listener-refresh').disabled,true);
});

test('Listener exposes native keyboard buttons, stable state-only announcements and cancelable impact review',async t=>{
 const host=controller();let refreshes=0;
 let view={source:{documentId:'keyboard-doc'},listener:{state:'refresh-required',reason:'首次检查',checkedAt:1,recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.refreshBridge=async()=>{refreshes++;return view;};
 const f=await fixture(t,{entry:true,host});
 for(const id of ['webflow-listener-check','webflow-listener-refresh']){
  assert.equal(f.find(id).tagName,'BUTTON');assert.equal(f.find(id).getAttribute('type'),'button');
 }
 const live=f.find('webflow-listener').querySelector('[aria-live]');
 assert.equal(live.textContent,'需要刷新当前对话');
 await f.click('webflow-listener-refresh');
 const confirm=f.find('webflow-listener-confirm');
 assert.ok(f.document.getElementById(confirm.getAttribute('aria-describedby')).textContent.includes('草稿'));
 const escape=new f.window.Event('keydown',{bubbles:true});Object.defineProperty(escape,'key',{value:'Escape'});
 await React.act(async()=>confirm.dispatchEvent(escape));
 assert.equal(f.find('webflow-listener-confirmation'),null);assert.equal(refreshes,0);
 for(const [state,label] of [['ready','消息检测就绪'],['not-applicable','当前页面不适用'],['unconfirmed','监听状态未确认']]){
  view={...view,listener:{state,reason:'新的原因',checkedAt:2,recovery:{allowed:false}}};
  await f.click('webflow-listener-check');
  assert.equal(live.textContent,label);assert.equal(f.find('webflow-listener').querySelector('[aria-live]'),live);
 }
 assert.equal(host.calls.filter(([kind])=>kind!=='read').length,0,'listener checks do not change authorization');
});

test('unavailable listener never reassures waiting for new work; work and refresh ACK remain independent',async t=>{
 const host=controller();
 let view={source:{documentId:'ack-doc'},session:null,receipt:null,
  listener:{state:'refresh-required',recovery:{allowed:true}},work:{state:'unknown',reason:'原运行尚待对账'}};
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.refreshBridge=async()=>({...view,listener:{state:'unconfirmed',reason:'刷新已确认，等待新文档核验',recovery:{allowed:false}}});
 const f=await fixture(t,{entry:true,host});
 assert.match(f.find('webflow-listener-work').textContent,/任务状态未知/);
 assert.doesNotMatch(f.find('webflow-runtime-summary').textContent,/等待 ChatGPT 新任务/);
 await f.click('webflow-runtime-open');
 assert.doesNotMatch(f.document.querySelector('[aria-label="Web Flow 当前任务"]').textContent,/等待 ChatGPT 新任务/);
 await f.click('webflow-listener-refresh');await f.click('webflow-listener-confirm',true);
 assert.equal(f.find('webflow-listener').querySelector('[aria-live]').textContent,'监听状态未确认');
 assert.equal(f.find('webflow-listener-refresh').disabled,true);
 assert.match(f.find('webflow-listener-work').textContent,/任务状态未知/);
 view={...view,listener:{state:'ready',recovery:{allowed:true}},work:{state:'running'}};
 await f.click('webflow-listener-check');
 assert.match(f.find('webflow-listener-work').textContent,/任务执行中/);
 assert.doesNotMatch(f.document.querySelector('[aria-label="Web Flow 当前任务"]').textContent,/等待 ChatGPT 新任务/);
});

test('refresh excludes polling and pre-existing reads until ACK without promoting ACK to ready',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),refresh=deferred(),read=deferred();let reads=0;
 const view={source:{documentId:'exclusive'},session:null,listener:{state:'ready',recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=()=>{reads++;return reads===2?read.promise:Promise.resolve(view);};
 host.api.refreshBridge=()=>refresh.promise;
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-listener-refresh');
 await f.click('webflow-listener-check');
 assert.equal(reads,2);assert.equal(f.find('webflow-listener-refresh').disabled,true);
 await React.act(async()=>read.resolve(view));
 await f.click('webflow-listener-refresh');await f.click('webflow-listener-confirm',true);
 await React.act(async()=>t.mock.timers.tick(3600));assert.equal(reads,2,'refresh preflight and commit cannot be obsoleted by polling');
 await React.act(async()=>refresh.resolve({...view,listener:{state:'unconfirmed',recovery:{allowed:false}}}));
 assert.equal(f.find('webflow-listener').querySelector('[aria-live]').textContent,'监听状态未确认');
 await React.act(async()=>t.mock.timers.tick(1200));assert.equal(reads,3,'polling resumes after ACK');
});

test('failed history read removes green and recovery authority but retains the original records for reconciliation',async t=>{
 const host=controller();let fail=false;
 host.api.readBridgeState=async()=>{
  if(fail)throw Error('原记录查询失败');
  return {source:{documentId:'records'},session:null,listener:{state:'ready',recovery:{allowed:true}},work:{state:'idle'},
   history:[{requestId:'keep-original',scope:{taskId:'search'},createdAt:1,receipt:{execution:'unknown',delivery:'unknown'}}]};
 };
 host.api.refreshBridge=async()=>{throw Error('must not refresh');};
 const f=await fixture(t,{entry:true,host});fail=true;
 await f.click('webflow-listener-check');
 assert.equal(f.find('webflow-listener').querySelector('[aria-live]').textContent,'监听状态未确认');
 assert.equal(f.find('webflow-listener-refresh').disabled,true);
 assert.match(f.find('webflow-listener-work').textContent,/任务状态未知/);
 await f.click('webflow-listener-records');
 assert.match(f.document.querySelector('[data-webflow-original-records]').textContent,/keep-original/);
 assert.doesNotMatch(f.find('webflow-runtime-summary').textContent,/等待 ChatGPT 新任务/);
});

test('blocked refresh explains its own reason independently of ready status; first read announces checking only once',async t=>{
 const host=controller(),first=deferred(),poll=deferred();let reads=0;
 const view={source:{documentId:'reason-doc'},session:null,listener:{state:'ready',reason:'当前文档监听已核实',
  recovery:{allowed:false,reason:'请先保存当前草稿，再重新检查'}},work:{state:'idle'}};
 host.api.readBridgeState=()=>++reads===1?first.promise:poll.promise;
 host.api.refreshBridge=async()=>view;
 const f=await fixture(t,{entry:true,host});
 const live=f.find('webflow-listener').querySelector('[aria-live]');
 assert.equal(live.textContent,'正在检查监听状态…');
 await React.act(async()=>first.resolve(view));assert.equal(live.textContent,'消息检测就绪');
 assert.equal(live.style.color,'var(--od-sub)','closed automation keeps detection visually neutral');
 const button=f.find('webflow-listener-refresh');assert.equal(button.disabled,true);
 const reason=f.document.getElementById(button.getAttribute('aria-describedby'));
 assert.ok(reason);assert.match(reason.textContent,/请先保存当前草稿/);
 assert.match(f.find('webflow-listener').textContent,/当前文档监听已核实/);
 await f.click('webflow-listener-check');assert.equal(live.textContent,'消息检测就绪');
 await React.act(async()=>poll.resolve(view));
});

for(const controlAction of ['run','approve-range']){
test(`cancel supersedes pending ${controlAction} on the same original request and late reply cannot overwrite it`,async t=>{
 const host=controller(),run=deferred(),cancel=deferred(),calls=[];
 const view={source:{documentId:'cancel-doc',tabId:9},session:{requestId:'original-request',status:'待执行',fields:{},tasks:[],actions:{run:true,cancel:true}},
  listener:{state:'ready',recovery:{allowed:false}},work:{state:'idle'}};
 host.api.readBridgeState=async()=>view;
 if(controlAction==='approve-range')view.session.pendingAuto={scope,candidate:{candidateId:'pending-cancel-review'}};
 host.api.controlBridge=(value,event)=>{calls.push({value,event});return value.action==='cancel'?cancel.promise:run.promise;};
 const f=await fixture(t,{entry:true,host});await f.click('webflow-runtime-open');
 const click=async text=>{
  const button=[...f.document.querySelector('[aria-label="Web Flow 当前任务"]').querySelectorAll('button')].find(n=>n.textContent===text);
  const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:true});
  await React.act(async()=>button.dispatchEvent(event));
 };
 await click(controlAction==='run'?'执行本次任务':'批准此精确范围并执行');await click('停止/取消原请求');
 assert.deepEqual(calls.map(({value})=>[value.action,value.requestId,value.source]),[
  [controlAction,'original-request',view.source],['cancel','original-request',view.source]]);
 await React.act(async()=>cancel.resolve({...view,session:{...view.session,status:'原请求已停止',actions:{}},work:{state:'idle'}}));
 await React.act(async()=>run.resolve({...view,session:{...view.session,status:'迟到的执行回包'},work:{state:'running'}}));
 assert.match(f.find('webflow-runtime-summary').textContent,/原请求已停止/);
 assert.doesNotMatch(f.document.querySelector('[aria-label="Web Flow 当前任务"]').textContent,/迟到的执行回包/);
 assert.equal(host.calls.filter(([kind])=>kind==='read').length,1,'superseded approval cannot refresh authorization as successful');
});
}

test('task cancel cannot supersede an exclusive refresh or issue duplicate recovery',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),refresh=deferred();let refreshes=0,controls=0,reads=0;
 const view={source:{documentId:'refresh-guard'},session:{requestId:'original',status:'已完成',fields:{},tasks:[],actions:{cancel:true}},
  listener:{state:'ready',recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=async()=>{reads++;return view;};
 host.api.refreshBridge=()=>{refreshes++;return refresh.promise;};
 host.api.controlBridge=async()=>{controls++;return view;};
 const f=await fixture(t,{entry:true,host});await f.click('webflow-runtime-open');
 await f.click('webflow-listener-refresh');await f.click('webflow-listener-confirm',true);
 const cancel=[...f.document.querySelector('[aria-label="Web Flow 当前任务"]').querySelectorAll('button')].find(n=>n.textContent==='停止/取消原请求');
 const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:true});
 await React.act(async()=>cancel.dispatchEvent(event));
 await React.act(async()=>t.mock.timers.tick(2400));
 assert.equal(controls,0);assert.equal(refreshes,1);assert.equal(reads,1);
 assert.equal(f.find('webflow-listener-refresh').disabled,true);
 await React.act(async()=>refresh.reject(Error('刷新未确认，请重新检查')));
 await React.act(async()=>t.mock.timers.tick(1200));
 assert.equal(refreshes,1,'polling must not retry the failed refresh');
});

test('refresh confirmation and its keyboard focus survive harmless polling; authority changes dismiss it',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),poll=deferred();let reads=0,refreshes=0;
 const view={source:{documentId:'focused-confirmation'},session:null,
  listener:{state:'ready',recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=()=>++reads===1?Promise.resolve(view):poll.promise;
 host.api.refreshBridge=async()=>{refreshes++;return view;};
 const f=await fixture(t,{entry:true,host});
 // Linkedom has no browser focus implementation. Track actual focus calls and
 // active DOM identity so the test catches removal of the focused control.
 t.mock.method(f.window.HTMLElement.prototype,'focus',function(){
  Object.defineProperty(f.document,'activeElement',{configurable:true,value:this});
 });
 await f.click('webflow-listener-refresh');
 const group=f.find('webflow-listener-confirmation'),confirm=f.find('webflow-listener-confirm');
 assert.ok(f.document.activeElement===confirm);
 await React.act(async()=>t.mock.timers.tick(1200));assert.equal(reads,2);
 assert.ok(f.find('webflow-listener-confirmation')===group);
 assert.ok(f.find('webflow-listener-confirm')===confirm);assert.equal(confirm.isConnected,true);
 assert.ok(f.document.activeElement===confirm);
 assert.equal(confirm.getAttribute('aria-disabled'),'true');
 await f.click('webflow-listener-confirm',true);assert.equal(refreshes,0,'busy confirmation cannot commit refresh');
 await React.act(async()=>poll.resolve(structuredClone(view)));
 assert.ok(f.find('webflow-listener-confirmation')===group);
 assert.ok(f.document.activeElement===confirm);assert.notEqual(confirm.getAttribute('aria-disabled'),'true');
 host.api.readBridgeState=async()=>({...view,listener:{state:'ready',recovery:{allowed:false,reason:'草稿尚未保存'}}});
 await React.act(async()=>t.mock.timers.tick(1200));
 assert.equal(f.find('webflow-listener-confirmation'),null);
 assert.equal(f.find('webflow-listener-refresh').disabled,true);
});

test('status details preserve full explanations and disclosure focus across quiet reads',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),pending=deferred();let reads=0;
 const explanation='本条未执行：AI 已回复，但没有产生可执行任务候选。'+ '完整原因无需截断。'.repeat(20);
 const view={source:{documentId:'details-doc'},session:{status:explanation,messageStage:'no-candidate',fields:{},tasks:[],actions:{}},
  listener:{state:'ready',reason:'已连接当前对话',recovery:{allowed:false,reason:'请先保存草稿'}},work:{state:'idle'}};
 host.api.readBridgeState=()=>++reads===1?Promise.resolve(view):pending.promise;
 const f=await fixture(t,{entry:true,host});
 const details=f.find('webflow-status-details'),summary=details.querySelector('summary');
 assert.equal(details.hasAttribute('open'),false);
 assert.equal(summary.getAttribute('aria-label'),'状态详情与维护操作');
 assert.equal(f.find('webflow-runtime-summary').textContent,explanation);
 assert.equal(f.find('webflow-runtime-summary').closest('details'),details);
 assert.equal(f.find('webflow-home-notice').closest('details'),null);
 assert.match(f.find('webflow-home-notice').textContent,/未生成任务候选/);
 t.mock.method(f.window.HTMLElement.prototype,'focus',function(){
  Object.defineProperty(f.document,'activeElement',{configurable:true,value:this});
 });
 // Native summary toggling is covered in Chromium; Linkedom has no default action.
 details.open=true;summary.focus();
 await React.act(async()=>t.mock.timers.tick(1200));
 assert.equal(details.open,true);assert.equal(f.document.activeElement,summary);
 await React.act(async()=>pending.resolve(structuredClone(view)));
 assert.equal(f.find('webflow-status-details'),details);assert.equal(details.open,true);
 const escape=new f.window.Event('keydown',{bubbles:true,cancelable:true});
 Object.defineProperty(escape,'key',{value:'Escape'});
 await React.act(async()=>summary.dispatchEvent(escape));
 assert.equal(details.open,false);assert.equal(f.document.activeElement,summary);
 assert.deepEqual(host.calls.map(([name])=>name),['read'],'reading details does not authorize or execute');
});

test('pending approval, unknown results, errors and stop access remain outside collapsed details',async t=>{
 const host=controller();
 let view={source:{documentId:'attention-doc'},session:{status:'参数范围尚未批准',pendingAuto:{scope:{args:{}}},fields:{},tasks:[],actions:{}},
  listener:{state:'ready',recovery:{allowed:false}},work:{state:'idle'}};
 host.api.readBridgeState=async()=>structuredClone(view);
 const f=await fixture(t,{entry:true,host});
 assert.match(f.find('webflow-home-notice').textContent,/待批准/);
 assert.equal(f.find('webflow-home-notice').closest('details'),null);
 view={...view,session:{status:'完整错误原因',error:true,fields:{},tasks:[],actions:{}},work:{state:'running'}};
 await f.click('webflow-listener-check');
 assert.equal(f.find('webflow-home-notice').textContent,'完整错误原因');
 assert.equal(f.find('webflow-listener-records').textContent,'查看进度');
 assert.equal(f.find('webflow-listener-records').closest('details'),null);
 view={...view,session:{...view.session,error:false,actions:{cancel:true}},work:{state:'idle'}};
 await f.click('webflow-listener-check');
 assert.equal(f.find('webflow-listener-work').hasAttribute('hidden'),false,'waiting original requests must still expose stop access');
 assert.equal(f.find('webflow-listener-records').textContent,'查看进度');
 view={...view,session:{...view.session,error:false},receipt:{execution:'completed',delivery:'unknown'},work:{state:'unknown',reason:'请核对原请求'}};
 await f.click('webflow-listener-check');
 assert.match(f.find('webflow-home-notice').textContent,/结果未知/);
 assert.match(f.find('webflow-home-notice').textContent,/不要重复发送/);
 assert.equal(f.find('webflow-listener-work').closest('details'),null);
 await f.click('webflow-listener-records');
 assert.equal(f.find('webflow-runtime-panel').closest('[hidden]'),null);
 assert.deepEqual(host.calls.map(([name])=>name),['read']);
});

test('a manual check joins and acknowledges a pending quiet read without duplicating it',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const host=controller(),poll=deferred();let reads=0;
 const view={source:{documentId:'manual-join'},session:null,
  listener:{state:'ready',recovery:{allowed:true}},work:{state:'idle'}};
 host.api.readBridgeState=()=>++reads===1?Promise.resolve(view):poll.promise;
 const f=await fixture(t,{entry:true,host});
 await React.act(async()=>t.mock.timers.tick(1200));
 const button=f.find('webflow-listener-check');
 assert.equal(button.disabled,false,'quiet polling alone never pulses manual controls');
 await f.click('webflow-listener-check');
 assert.equal(reads,2,'manual intent joins the existing request');
 assert.equal(button.disabled,true);
 assert.equal(button.getAttribute('aria-busy'),'true','manual check is now acknowledged');
 await React.act(async()=>poll.resolve({...view,listener:{...view.listener,state:'unconfirmed',reason:'需要核对原请求'}}));
 assert.equal(button.disabled,false);assert.equal(button.getAttribute('aria-busy'),'false');
 assert.equal(f.find('webflow-listener').querySelector('[aria-live]').textContent,'监听状态未确认');
});

test('an unknown receipt keeps its concrete error visible on the homepage',async t=>{
 const host=controller();
 const message='保存回执失败：原连接已断开；请核对原请求，不会补发。';
 host.api.readBridgeState=async()=>({source:{documentId:'combined-error'},
  session:{status:message,error:true,fields:{},tasks:[],actions:{}},
  listener:{state:'ready',recovery:{allowed:false}},work:{state:'unknown'},
  receipt:{execution:'unknown',delivery:'unknown'}});
 const f=await fixture(t,{entry:true,host});
 const notice=f.find('webflow-home-notice');
 assert.match(notice.textContent,/结果未知/);assert.ok(notice.textContent.includes(message));
 assert.equal(notice.closest('details'),null);assert.equal(f.find('webflow-status-details').hasAttribute('open'),false);
});

for(const code of ['E_WEBFLOW_V2_DENIED','E_WEB_TASK_HISTORY_EXPIRED'])
test('a completed V2 record with denied readback keeps its IDs without claiming a verified draft: '+code,async t=>{
 const host=controller();
 host.api.readBridgeState=async()=>({listener:{state:'ready'},work:{state:'idle'},history:[{
  requestId:'request-readonly',createdAt:1,scope:{taskId:'chatgpt.conversation.create'},
  receipt:{execution:'completed',delivery:'not-required',release:'released',persistence:'unknown',
   runId:'run-readonly',resultId:'result-readonly',error:{code}}}]});
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 const records=f.document.querySelector('[data-webflow-original-records]').textContent;
 for(const word of ['request-readonly','run-readonly','result-readonly',code,'结果待核验'])assert.ok(records.includes(word),word);
 assert.match(records,/当前无法回看原结果。请按上方编号核对运行记录和目标页，不要重复发送指令。/);
 assert.doesNotMatch(records,/B 草稿已准备|已核实同一/);
});

test('running B reports only the current verified submission stage and keeps result verification separate',async t=>{
 const host=controller();
 const receipt={requestId:'current',execution:'running',runId:'run',targetStage:'submitted'};
 const view={session:{requestId:'current',status:'等待',fields:{},tasks:[],actions:{}},receipt,
  listener:{state:'ready'},work:{state:'running'},history:[]};
 host.api.readBridgeState=async()=>structuredClone(view);
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 const label=()=>f.document.querySelector('[data-webflow-current-status]').textContent;
 const refresh=()=>React.act(async()=>[...f.document.querySelectorAll('#webflow-runtime-panel button')]
  .find(button=>button.textContent==='查询原请求').click());
 assert.match(label(),/B 已提交 · 等待回复/);
 for(const [stage,expected] of [['generating','B 已提交 · 正在生成回复'],['reply-observed','B 已收到回复 · 等待结果核验'],['other','执行中']]){
  receipt.targetStage=stage;
  await refresh();
  assert.equal(label(),expected);
 }
 receipt.execution='completed';
 await refresh();
 assert.equal(label(),'脚本已结束 · 结果待核验');
});

// Opening progress or Stop must never send a control or bury it in historical records.
test('home progress targets current status and stop targets the original guarded action',async t=>{
 const host=controller();let controls=0;
 const view={source:{documentId:'current-before-history'},
  session:{requestId:'current-request',status:'当前请求执行中',fields:{},tasks:[],actions:{cancel:true}},
  listener:{state:'ready',recovery:{allowed:false}},work:{state:'running'},
  history:[{requestId:'old-request',scope:{taskId:'search'},createdAt:1,receipt:{execution:'unknown',delivery:'unknown'}}]};
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.controlBridge=async()=>{controls++;return view;};
 const f=await fixture(t,{entry:true,host});
 t.mock.method(f.window.HTMLElement.prototype,'focus',function(){
  Object.defineProperty(f.document,'activeElement',{configurable:true,value:this});
 });
 await f.click('webflow-listener-records');
 assert.equal(f.document.activeElement.hasAttribute('data-webflow-current-status'),true);
 assert.equal(f.document.querySelector('[data-webflow-original-records]').hasAttribute('open'),false);
 assert.equal(controls,0);
 await React.act(async()=>f.document.querySelector('[aria-label="关闭运行与授权"]').click());
 await f.click('webflow-home-stop');
 assert.equal(f.document.activeElement.getAttribute('data-webflow-action'),'cancel');
 assert.equal(controls,0,'home Stop only opens the original controlled action');
 const button=f.document.activeElement;
 const event=new f.window.Event('click',{bubbles:true});Object.defineProperty(event,'isTrusted',{value:true});
 await React.act(async()=>button.dispatchEvent(event));
 assert.equal(controls,1,'only original trusted cancel invokes the Host');
});

function diagnosticHost(requestId='wf-request-one') {
 const host=controller(),calls=[],writes=[];
 const now=Date.now();
 const snapshot={fence:'opaque-fence',checkedAt:now,
  probe:{state:'ready',checkedAt:now,sourceAlias:'source-A',documentAlias:'document-A',coverage:'continuous',coverageThrough:now},
  events:[{time:now,sequence:1,stage:'receive',status:'received',evidence:'ingress',roundAlias:'round-one',requestId,
   candidateId:'PRIVATE_CANDIDATE',payload:'PRIVATE_PAYLOAD'}],
  requests:[{requestId,state:'pending-approval',historical:false,roundAlias:'round-one',candidateAlias:'candidate-alias-one'}],body:'PRIVATE_BODY'};
 let listener;
 const contextListeners=new Set();
 const view={session:{requestId,fields:{},tasks:[]},source:{tabId:1,documentId:'original-doc',url:'https://chatgpt.com/c/test'},
  listener:{state:'ready'},work:{state:'idle'}};
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.subscribeBridgeContext=callback=>{contextListeners.add(callback);return ()=>contextListeners.delete(callback);};
 for(const key of ['controlBridge','refreshBridge','approveAutoTask','setAutoEnabled','revokeAutoTask']){
  host.api[key]=async(...args)=>{writes.push([key,...args]);};
 }
 host.api.readDiagnostics=async options=>{calls.push(['read',options]);return {ok:true,data:snapshot};};
 host.api.diagnosticsAvailable=true;
 host.api.verifyDiagnostics=fence=>{calls.push(['verify',fence]);return {ok:true,data:{validUntil:Date.now()+10_000}};};
 host.api.subscribeDiagnostics=callback=>{listener=callback;return ()=>{listener=undefined;};};
 return {host,calls,writes,snapshot,view,invalidate:()=>listener?.(),changeContext:()=>contextListeners.forEach(fn=>fn())};
}

function diagnosticFocusFixture(f) {
 f.window.HTMLElement.prototype.focus=function(){
  Object.defineProperty(f.document,'activeElement',{configurable:true,value:this});
 };
}

test('Standard keeps runtime and authorizations but exposes neither diagnostic route',async t=>{
 const d=diagnosticHost();delete d.host.api.diagnosticsAvailable;
 const f=await fixture(t,{entry:true,host:d.host});
 assert.equal(f.find('webflow-diagnostics-home'),null);
 await f.click('webflow-runtime-open');
 assert.ok(f.find('webflow-runtime-tab-scope'));
 assert.ok(f.find('webflow-current-task-heading'));
 assert.equal(f.find('webflow-diagnostics-open'),null);
 assert.deepEqual(d.calls,[]);
});

test('E3 Developer distinguishes verification from approval and redacts per-key receipts before copy and revocation',async t=>{
 const d=diagnosticHost(),row=d.snapshot.requests[0];
 const slots=['PENDING','IN_FLIGHT','ACKED','UNKNOWN','BLOCKED'].map(state=>({key:crypto.randomUUID(),state}));
 row.reviewFact={phase:'PENDING_VERIFICATION',limited:0,deliveries:[slots[0]]};
 d.snapshot.events.push({...d.snapshot.events[0],sequence:2,stage:'admission',status:'pending-approval'});
 const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 let copied='';
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{copied=text;}}}});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'navigator',original);else delete globalThis.navigator;});
 d.host.api.previewIntent=()=>assert.fail('diagnostics must not start a simulation');
 const f=await fixture(t,{entry:true,host:d.host,navigation:{selected:'diagnostics',blocked:false,select(){}}});
 diagnosticFocusFixture(f);
 const panel=f.find('webflow-runtime-diagnostics'),heading=f.find('webflow-diagnostics-heading');
 const summary=panel.querySelector('[aria-label="当前状态与下一步"]');
 assert.match(heading.textContent,/已入账.*可审阅待核/);
 assert.match(summary.textContent,/首个缺证 · 准入后来源复核/);
 assert.doesNotMatch(panel.textContent,/待批准/);
 const safe={phase:'DISCLOSABLE',limited:1,deliveries:slots};
 row.reviewFact={...safe,reason:'E_PRIVATE_REASON',eventRef:'PRIVATE_EVENT',args:{prompt:'PRIVATE_BODY'},account:'PRIVATE_ACCOUNT',
  deliveries:[...slots.map(slot=>({...slot,owner:'PRIVATE_OWNER',credential:'PRIVATE_CREDENTIAL',url:'https://private.example'})),
   {key:'PRIVATE_KEY',state:'ACKED'},{key:crypto.randomUUID(),state:'PRIVATE_STATE'}]};
 await React.act(async()=>d.invalidate());
 assert.match(heading.textContent,/已确认可审阅.*尚未执行/);
 const receipts=panel.querySelector('[aria-label="审阅通知回执"]');
 assert.deepEqual([...receipts.querySelectorAll('code')].map(el=>el.textContent),slots.map(slot=>slot.key));
 assert.match(receipts.textContent,/待投.*在途.*回执已持久.*UNKNOWN.*原键.*已阻断.*LIMIT_BLOCKED.*1/);
 assert.match(summary.textContent,/通知回执缺证.*UNKNOWN/);
 assert.doesNotMatch(summary.textContent,/请求已停止|执行失败/);
 assert.doesNotMatch(panel.textContent,/PRIVATE|https:|第一行/);
 const copyLog=()=>[...panel.querySelectorAll('button')].find(el=>el.textContent==='复制当前日志').click();
 await React.act(async()=>copyLog());
 assert.deepEqual(JSON.parse(copied).requests[0].reviewFact,safe);
 assert.doesNotMatch(copied,/PRIVATE|https:|eventRef|credential|prompt|opaque-fence/);
 row.reviewFact={phase:'BLOCKED',reason:'E_BRIDGE_REVISION',limited:0,deliveries:[]};
 await React.act(async()=>d.invalidate());
 assert.match(summary.textContent,/首个确定阻断 · 准入后来源复核/);
 assert.match(panel.textContent,/安装版本或代次不匹配/);
 assert.doesNotMatch(panel.textContent,/回执已持久|待批准/);
 row.reviewFact=safe;
 await React.act(async()=>d.invalidate());
 const pending=deferred();let verifying=false;
 d.host.api.verifyDiagnostics=()=>{verifying=true;return pending.promise;};
 copied='';
 await React.act(async()=>copyLog());
 assert.equal(verifying,true);
 await f.input('webflow-preview-input','PRIVATE_PREVIEW');
 f.find('webflow-preview-input').focus();
 d.host.api.readDiagnostics=async()=>({ok:false});
 await React.act(async()=>{
  d.invalidate();
  assert.equal(f.find('webflow-preview-input'),null);
  assert.equal(f.document.activeElement,heading);
  assert.equal(panel.textContent.includes(slots[2].key),false);
  pending.resolve({ok:true,data:{validUntil:Date.now()+10000}});
 });
 assert.equal(copied,'');assert.doesNotMatch(panel.textContent,/PRIVATE_PREVIEW/);
 assert.deepEqual(d.writes,[]);
});

test('E3 a diagnostic phase cannot create an approval interaction or claim delivery after a failed ledger read',async t=>{
 const d=diagnosticHost('request-diag');
 Object.assign(d.view,draftView('diag',Date.now()+60000));
 d.view.history[0].reviewPhase='DISCLOSABLE';delete d.view.history[0].draftOnceReview;
 d.snapshot.requests[0].reviewFact={phase:'DISCLOSABLE',limited:0,deliveries:[{key:crypto.randomUUID(),state:'ACKED'}]};
 const f=await fixture(t,{entry:true,host:d.host});
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 await React.act(async()=>panel.querySelector('[aria-label="查询原请求 request-diag"]').click());
 assert.match(panel.textContent,/回执已持久.*原审批当前不可用/);
 d.snapshot.requests[0].reviewFact=null;
 await React.act(async()=>d.invalidate());
 assert.match(panel.textContent,/审阅通知.*待核/);
 assert.doesNotMatch(panel.textContent,/前往原审批|回执已持久|第一行/);
 assert.deepEqual(d.writes,[]);
});

test('E3 an authorized original receipt survives an empty event log without inventing a new round',async t=>{
 const d=diagnosticHost(),key=crypto.randomUUID();
 d.snapshot.events=[];
 d.snapshot.requests[0].reviewFact={phase:'DISCLOSABLE',limited:0,deliveries:[{key,state:'ACKED'}]};
 const f=await fixture(t,{entry:true,host:d.host,navigation:{selected:'diagnostics',blocked:false,select(){}}});
 const panel=f.find('webflow-runtime-diagnostics');
 assert.match(panel.textContent,/回执已持久/);
 assert.ok(panel.textContent.includes(key));
 assert.equal(panel.querySelectorAll('.webflow-diagnostic-event').length,0);
 assert.doesNotMatch(panel.textContent,/已见证本轮发送|可信入口已接收原请求/);
 assert.deepEqual(d.writes,[]);
});

test('event log shows a confirmed match even when later admission leaves no Request',async t=>{
 const d=diagnosticHost();
 const {requestId:_requestId,...event}=d.snapshot.events[0];
 d.snapshot.events=[event,{...event,sequence:2,stage:'match',status:'confirmed',taskId:'fixture-task',taskVersion:'1.2.3'},
  {...event,sequence:3,stage:'admission',status:'rejected',code:'E_WEBFLOW_V2_DENIED',taskId:'unprojected-id'}];
 d.snapshot.requests=[];
 const f=await fixture(t,{entry:true,host:d.host});
 await f.click('webflow-diagnostics-home');
 const timeline=f.find('webflow-runtime-diagnostics').querySelector('[aria-label="本次事件时间线"]');
 assert.match(timeline.textContent,/脚本匹配 · 已匹配 fixture-task · 版本 1\.2\.3/);
 assert.match(timeline.textContent,/准入 · 明确失败.*E_WEBFLOW_V2_DENIED/);
 assert.doesNotMatch(timeline.textContent,/unprojected-id|PRIVATE_|wf-request-one/);
});

for(const [code,reason] of [
 ['E_WEBFLOW_COVERAGE_PENDING',/防重核对未完成.*原账核验/],
 ['E_DIAG_UNATTRIBUTABLE',/防重核对未通过.*来源和候选标识/],
])test(code+' identifies the admission fence without exposing the original task',async t=>{
 const d=diagnosticHost();
 const {requestId:_requestId,...event}=d.snapshot.events[0];
 d.snapshot.events=[event,{...event,sequence:2,stage:'admission',status:'rejected',code}];
 d.snapshot.requests=[];
 const f=await fixture(t,{entry:true,host:d.host});
 await f.click('webflow-diagnostics-home');
 const panel=f.find('webflow-runtime-diagnostics');
 assert.match(panel.textContent,reason);
 assert.doesNotMatch(panel.textContent,/PRIVATE_|wf-request-one/);
 assert.equal(panel.querySelector('[aria-label^="查询原请求"]'),null);
});

test('a rejected match exposes the downstream evidence and a read-only next action in the event log',async t=>{
 const d=diagnosticHost();
 const {requestId:_requestId,...event}=d.snapshot.events[0];
 d.snapshot.events=[event,{...event,sequence:2,stage:'parse',status:'confirmed'},
  {...event,sequence:3,stage:'match',status:'rejected',code:'E_WEBFLOW_TARGET_UNBOUND'}];
 d.snapshot.requests=[];
 const f=await fixture(t,{entry:true,host:d.host});
 diagnosticFocusFixture(f);
 await f.click('webflow-diagnostics-home');
 const panel=f.find('webflow-runtime-diagnostics');
 const summary=panel.querySelector('[aria-label="当前状态与下一步"]');
 assert.match(summary.textContent,/首个停止阶段 · 脚本匹配.*没有已审阅的固定入口/);
 assert.match(summary.textContent,/任务批准 · 未观测 \/ 实际派发 · 未观测/);
 assert.equal(summary.querySelector('[aria-label^="查询原请求"]'),null);
 assert.equal(panel.querySelector('[aria-label="执行阶段"]').closest('details').hasAttribute('open'),false);
 assert.match(summary.textContent,/在「脚本」核对已安装脚本及其版本/);
 assert.equal(panel.querySelector('textarea, [aria-label="诊断视图"]'),null);
 assert.deepEqual(d.writes,[]);
});

test('copying event details writes only that redacted event',async t=>{
 const d=diagnosticHost();
 d.snapshot.events.push({...d.snapshot.events[0],sequence:2,stage:'match',status:'confirmed'});
 const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 let copied='';
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{copied=text;}}}});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'navigator',original);else delete globalThis.navigator;});
 const f=await fixture(t,{entry:true,host:d.host,navigation:{selected:'diagnostics',blocked:false,select(){}}});
 const event=[...f.find('webflow-runtime-diagnostics').querySelectorAll('.webflow-diagnostic-event')]
  .find(row=>row.querySelector('summary').textContent.includes('可信入口'));
 event.open=true;
 const copy=[...event.querySelectorAll('button')].find(button=>button.textContent==='复制详情');
 await React.act(async()=>copy.click());
 assert.deepEqual(JSON.parse(copied),{
  time:d.snapshot.events[0].time,sequence:1,stage:'receive',status:'received',
  evidence:'ingress',roundAlias:'round-one',requestId:'wf-request-one',
 });
 assert.match(event.querySelector('[role="status"]').textContent,/已复制诊断回执/);
 assert.deepEqual(d.writes,[]);
});

test('the main diagnostic page keeps the current log while querying its original Request',async t=>{
 const d=diagnosticHost();
 const f=await fixture(t,{entry:true,host:d.host,navigation:{selected:'diagnostics',blocked:false,select(){}}});
 diagnosticFocusFixture(f);
 const panel=f.find('webflow-runtime-diagnostics');
 const log=f.find('webflow-diagnostic-log');
 const trigger=panel.querySelector('[aria-label="查询原请求 wf-request-one"]');
 assert.ok(trigger);
 trigger.focus();
 await React.act(async()=>trigger.click());
 const summary=f.find('webflow-diagnostic-reconciliation-summary');
 assert.match(summary.textContent,/wf-request-one/);
 assert.equal(f.document.activeElement.id,'webflow-diagnostic-reconciliation');
 assert.equal(trigger.getAttribute('aria-expanded'),'true');
 assert.equal(f.find('webflow-diagnostic-log'),log);
 const back=[...f.find('webflow-diagnostic-lookup').querySelectorAll('button')]
  .find(button=>button.textContent==='返回事件时间线');
 await React.act(async()=>back.click());
 assert.equal(f.find('webflow-diagnostic-lookup'),null);
 assert.equal(f.document.activeElement,trigger);
 assert.equal(f.find('webflow-diagnostic-log'),log);
 assert.deepEqual(d.writes,[]);
});

test('the empty diagnostic page for an unsupported site offers no empty log shortcut',async t=>{
 const d=diagnosticHost();
 d.snapshot.probe={state:'not-applicable',checkedAt:d.snapshot.checkedAt};
 d.snapshot.events=[];
 d.snapshot.requests=[];
 const f=await fixture(t,{entry:true,host:d.host,navigation:{selected:'diagnostics',blocked:false,select(){}}});
 const panel=f.find('webflow-runtime-diagnostics');
 const summary=panel.querySelector('[aria-label="当前状态与下一步"]');
 assert.match(summary.textContent,/切换到受支持的对话页面/);
 assert.equal(summary.querySelector('button'),null);
 assert.match(f.find('webflow-diagnostic-log').textContent,/暂无诊断记录/);
 assert.deepEqual(d.writes,[]);
});

test('pending diagnostic explains a lost ACK and expanded timeline details link back to filters',async t=>{
 const d=diagnosticHost();
 d.snapshot.events.push({...d.snapshot.events[0],sequence:2,stage:'ack',status:'unconfirmed',evidence:'page'});
 const f=await fixture(t,{entry:true,host:d.host,navigation:{selected:'diagnostics',blocked:false,select(){}}});
 diagnosticFocusFixture(f);
 f.window.HTMLElement.prototype.scrollIntoView=function(){};
 const panel=f.find('webflow-runtime-diagnostics');
 const summary=panel.querySelector('[aria-label="当前状态与下一步"]');
 assert.match(summary.textContent,/待批准 · 尚未执行.*页面 ACK 未确认，已读回仍待批准的原请求。/);
 const event=panel.querySelector('.webflow-diagnostic-event');
 event.open=true;
 const shortcut=event.querySelector('button');
 assert.equal(shortcut.textContent,'返回筛选');
 await React.act(async()=>shortcut.click());
 assert.equal(f.document.activeElement,f.find('webflow-diagnostic-filters').querySelector('summary'));
 assert.equal(event.open,true);
 assert.deepEqual(d.writes,[]);
});

test('diagnostic first stop uses the earlier authoritative Run failure before release',async t=>{
 const d=diagnosticHost();
 const event=d.snapshot.events[0];
 d.snapshot.events.push({...event,sequence:2,stage:'release',status:'failed'});
 Object.assign(d.snapshot.requests[0],{state:'dispatched',runId:'fixture-run',executionState:'failed'});
 const f=await fixture(t,{entry:true,host:d.host});
 await f.click('webflow-diagnostics-home');
 const panel=f.find('webflow-runtime-diagnostics');
 assert.match(panel.querySelector('[aria-label="执行阶段"]').textContent,/B 执行 · 明确失败/);
 assert.match(panel.querySelector('[aria-label="当前状态与下一步"]').textContent,/首个停止阶段 · Controller Run/);
 assert.deepEqual(d.writes,[]);
});

test('diagnostics home and current-task routes, exact reconciliation and return use only diagnostic reads',async t=>{
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 diagnosticFocusFixture(f);
 await f.click('webflow-diagnostics-home');
 assert.equal(f.find('webflow-runtime-title').textContent,'事件与诊断');
 assert.equal(f.document.activeElement.id,'webflow-diagnostics-heading');
 assert.match(f.find('webflow-runtime-diagnostics').textContent,/当前活动文档 · 最近可核对轮次/);
 await React.act(async()=>f.document.querySelector('[aria-label="关闭事件与诊断"]').click());
 assert.equal(f.document.activeElement.id,'webflow-diagnostics-home');
 assert.equal(f.find('webflow-runtime-diagnostics'),null);
 d.calls.length=0;
 await f.click('webflow-runtime-open');
 const tabs=[...f.document.querySelectorAll('[role="tablist"] [role="tab"]')];
 assert.deepEqual(tabs.map(tab=>tab.textContent),['当前任务','任务授权','使用说明']);
 assert.deepEqual(d.calls,[]);
 const key=async(tab,value)=>{
  const event=new f.window.Event('keydown',{bubbles:true,cancelable:true});
  Object.defineProperty(event,'key',{value});
  await React.act(async()=>tabs[tab].dispatchEvent(event));
 };
 await key(0,'End');
 assert.equal(f.document.activeElement,tabs[2]);
 assert.deepEqual(tabs.map(tab=>tab.getAttribute('tabindex')),['-1','-1','0']);
 assert.equal(f.find(tabs[2].getAttribute('aria-controls')).hidden,false);
 await key(2,'ArrowRight');
 assert.equal(f.document.activeElement,tabs[0]);
 assert.equal(f.find(tabs[2].getAttribute('aria-controls')).hidden,true);
 d.snapshot.events.push({...d.snapshot.events[0],sequence:2,roundAlias:'repeat-round'});
 await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 assert.equal(f.document.activeElement.id,'webflow-diagnostics-heading');
 assert.deepEqual(d.calls.slice(-2),[['read',undefined],['verify','opaque-fence']]);
 assert.match(panel.textContent,/可信入口已接收/);
 assert.match(panel.textContent,/本轮未知 · 缺本轮发送见证/);
 assert.match(panel.textContent,/待批准 · 尚未执行/);
 assert.match(panel.querySelector('[aria-label="当前状态与下一步"]').textContent,/任务批准 · 待批准 \/ 实际派发 · 未观测/);
 assert.doesNotMatch(panel.textContent,/PRIVATE_|repeat-round/);
 assert.ok(tabs[0].closest('[hidden]'));
 const reconcile=panel.querySelector('button[aria-label="查询原请求 wf-request-one"]');
 d.snapshot.requests[0]={...d.snapshot.requests[0],state:'approved',runId:'run-one',resultId:'result-one'};
 await React.act(async()=>reconcile.click());
 assert.equal(f.document.activeElement.id,'webflow-diagnostic-reconciliation');
 assert.match(panel.textContent,/已创建 Run run-one/);
 assert.match(panel.textContent,/已持久化 Result result-one/);
 assert.deepEqual(d.calls.slice(-2),[['read',undefined],['verify','opaque-fence']]);
 await React.act(async()=>[...panel.querySelectorAll('button')].find(button=>button.textContent==='返回事件时间线').click());
 assert.equal(f.document.activeElement.getAttribute('aria-label'),'查询原请求 wf-request-one');
 const back=[...panel.querySelectorAll('button')].find(button=>button.textContent==='返回当前任务');
 await React.act(async()=>back.click());
 assert.equal(f.document.activeElement.id,'webflow-diagnostics-open');
 assert.deepEqual(d.writes,[]);
});

test('a current task without a Request does not offer reconciliation for an earlier round',async t=>{
 const d=diagnosticHost();
 delete d.view.session.requestId;
 const f=await fixture(t,{entry:true,host:d.host});
 await f.click('webflow-runtime-open');
 await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 assert.ok(panel.textContent.includes('当前活动文档 · 最近可核对轮次。本轮未知'));
 assert.match(panel.textContent,/可信入口已接收/);
 assert.equal(panel.querySelector('button[aria-label^="查询原请求"]'),null);
 assert.deepEqual([...panel.querySelectorAll('button')].filter(button=>!button.closest('details:not([open])'))
  .map(button=>button.textContent),['刷新诊断','返回当前任务']);
 assert.deepEqual(d.calls.slice(-2),[['read',undefined],['verify','opaque-fence']]);
 assert.deepEqual(d.writes,[]);
});

test('diagnostics removes sensitive DOM synchronously and rejects an old scope verification',async t=>{
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 diagnosticFocusFixture(f);
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 const reconcile=panel.querySelector('button[aria-label="查询原请求 wf-request-one"]');
 reconcile.focus();
 const old=deferred();
 let verificationCount=0;
 d.host.api.verifyDiagnostics=()=>++verificationCount===1?old.promise:{ok:false};
 const refresh=[...panel.querySelectorAll('button')].find(button=>button.textContent==='刷新诊断');
 await React.act(async()=>refresh.click());
 assert.equal(verificationCount,1);
 await React.act(async()=>{
  d.invalidate();
  assert.equal(panel.textContent.includes('wf-request-one'),false,'synchronous signal removes old DOM before returning');
  assert.equal(f.document.activeElement.id,'webflow-diagnostics-heading');
  old.resolve({ok:true,data:{validUntil:Date.now()+10_000}});
 });
 assert.match(panel.textContent,/读取范围未知/);
 assert.doesNotMatch(panel.textContent,/wf-request-one|candidate-alias-one|document-A/);
 assert.deepEqual(d.writes,[]);
});

test('a current-task diagnostic read cannot appear after context changes or after closing and reopening',async t=>{
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 diagnosticFocusFixture(f);
 const old=deferred();
 d.host.api.readDiagnostics=async()=>old.promise;
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 await React.act(async()=>{d.changeContext();d.changeContext();});
 assert.match(f.find('webflow-runtime-diagnostics').textContent,/读取范围未知/);
 await React.act(async()=>[...f.find('webflow-runtime-diagnostics').querySelectorAll('button')]
  .find(button=>button.textContent==='返回当前任务').click());
 await React.act(async()=>f.document.querySelector('[aria-label="关闭运行与授权"]').click());
 const fresh={...d.snapshot,events:[],requests:[],probe:{...d.snapshot.probe,documentAlias:'document-B'}};
 d.host.api.readDiagnostics=async()=>({ok:true,data:fresh});
 await f.click('webflow-diagnostics-home');
 await React.act(async()=>old.resolve({ok:true,data:d.snapshot}));
 const panel=f.find('webflow-runtime-diagnostics');
 assert.match(panel.textContent,/document-B/);
 assert.doesNotMatch(panel.textContent,/document-A|candidate-alias-one|wf-request-one/);
 assert.deepEqual(d.writes,[]);
});

test('original approval navigation stays bound to the reconciled Request when the current task changes',async t=>{
 t.mock.timers.enable({apis:['Date','setInterval','setTimeout'],now:1_790_000_000_000});
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 const pendingAuto={scope:{...scope,args:{query:'first',limit:3}}};
 d.view.session.pendingAuto=pendingAuto;
 await React.act(async()=>t.mock.timers.tick(1_200));
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 await React.act(async()=>panel.querySelector('button[aria-label^="查询原请求"]').click());
 const approval=()=>[...panel.querySelectorAll('button')].find(button=>button.textContent==='前往原审批');
 assert.ok(approval());
 d.view.session={...d.view.session,requestId:'wf-request-two'};
 await React.act(async()=>t.mock.timers.tick(1_200));
 assert.equal(approval(),undefined);
 assert.match(panel.textContent,/原审批当前不可用/);
 assert.match(panel.textContent,/wf-request-one/);
 assert.doesNotMatch(panel.textContent,/wf-request-two/);
 d.view.session={...d.view.session,requestId:'wf-request-one'};
 await React.act(async()=>t.mock.timers.tick(1_200));
 await React.act(async()=>approval().click());
 assert.deepEqual(d.writes,[],'only navigates to the original trusted review');
 const task=f.find('webflow-runtime-task');
 assert.equal(task.querySelector('[aria-label="任务范围审核"]').closest('[hidden]'),null);
 d.view.session={...d.view.session,requestId:'wf-request-two'};
 await React.act(async()=>t.mock.timers.tick(1_200));
 assert.match(task.textContent,/原审批状态已变化/);
 assert.ok(task.querySelector('[aria-label="任务范围审核"]').closest('[hidden]'));
 assert.deepEqual(d.writes,[]);
});

test('diagnostic polling coalesces; probe freshness and the permission deadline expire independently',async t=>{
 t.mock.timers.enable({apis:['Date','setInterval','setTimeout'],now:1_790_000_000_000});
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 const firstLease=Date.now()+10_500;
 d.snapshot.probe.checkedAt=Date.now()-500;
 d.host.api.verifyDiagnostics=()=>({ok:true,data:{validUntil:firstLease}});
 await f.click('webflow-diagnostics-home');
 const panel=f.find('webflow-runtime-diagnostics');
 assert.match(panel.textContent,/监听就绪/);
 const next=deferred();
 d.host.api.readDiagnostics=async()=>{d.calls.push(['pending']);return next.promise;};
 await React.act(async()=>t.mock.timers.tick(5_000));
 assert.equal(d.calls.filter(([kind])=>kind==='pending').length,1);
 const refresh=[...panel.querySelectorAll('button')].find(button=>button.textContent==='刷新诊断');
 await React.act(async()=>refresh.click());
 assert.equal(d.calls.filter(([kind])=>kind==='pending').length,1);
 await React.act(async()=>t.mock.timers.tick(4_499));
 assert.match(panel.textContent,/监听就绪/);
 await React.act(async()=>t.mock.timers.tick(1));
 assert.match(panel.textContent,/监听证据已过期/);
 assert.match(panel.textContent,/wf-request-one/);
 await React.act(async()=>t.mock.timers.tick(500));
 assert.match(panel.textContent,/读取范围未知/);
 assert.doesNotMatch(panel.textContent,/wf-request-one/);
 await React.act(async()=>refresh.click());
 assert.equal(d.calls.filter(([kind])=>kind==='pending').length,2);
 // Move the clock without firing user-interface timers, then complete the old response.
 await React.act(async()=>{
  t.mock.timers.setTime(firstLease);
  next.resolve({ok:true,data:d.snapshot});
 });
 assert.match(panel.textContent,/读取范围未知/);
 assert.doesNotMatch(panel.textContent,/wf-request-one|candidate-alias-one/);
 assert.deepEqual(d.writes,[]);
});

test('an unavailable exact diagnostic target never falls back to another request or wheel',async t=>{
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 const other='wf-request-two';
 d.snapshot.events=[{...d.snapshot.events[0],requestId:other,roundAlias:'round-two'}];
 d.snapshot.requests=[{requestId:other,state:'pending-approval'}];
 d.snapshot.targetUnavailable=true;
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 assert.match(panel.textContent,/指定原请求不可用/);
 assert.doesNotMatch(panel.textContent,/wf-request-two|round-two/);
 assert.equal(panel.querySelector('button[aria-label^="查询原请求"]'),null);
 await React.act(async()=>d.invalidate());
 assert.match(panel.textContent,/指定原请求不可用/);
 assert.doesNotMatch(panel.textContent,/wf-request-two|round-two/);
 assert.deepEqual(d.writes,[]);
});

test('diagnostics separates ACKs and retains verified Run and Result during an inconclusive read',async t=>{
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 const requestId=d.snapshot.requests[0].requestId;
 d.snapshot.events.push(...['approval','approval-ack','handoff','handoff-ack'].map((stage,index)=>({
  ...d.snapshot.events[0],stage,status:stage.endsWith('-ack')?'unknown':'confirmed',sequence:index+2,
 })));
 const original=d.snapshot.requests[0];
 d.snapshot.requests=[{...original,state:'approved',approvedAt:Date.now(),approvalMode:'once',webReady:false,runState:'not-started'}];
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 const refresh=[...panel.querySelectorAll('button')].find(button=>button.textContent==='刷新诊断');
 assert.match(panel.textContent,/批准 ACK · UNKNOWN · 未确认/);
 assert.match(panel.textContent,/后台交接 ACK · UNKNOWN · 未确认/);
 assert.match(panel.textContent,/本次批准 · 等待后台交接/);
 assert.match(panel.textContent,/尚未执行/);
 assert.doesNotMatch(panel.textContent,/派发未知/);
 d.snapshot.requests=[{...d.snapshot.requests[0],runState:'confirmed',runId:'run-one',runCheckedAt:Date.now(),
  resultState:'confirmed',resultId:'result-one',resultCheckedAt:Date.now()}];
 await React.act(async()=>refresh.click());
 d.snapshot.requests=[{...d.snapshot.requests[0],state:'consumed',queryState:'unknown'}];
 await React.act(async()=>refresh.click());
 assert.match(panel.textContent,/已创建 Run run-one/);
 assert.match(panel.textContent,/已持久化 Result result-one/);
 assert.match(panel.textContent,/本次 Controller 查询未确认/);
 d.snapshot.requests=[{...original,state:'consumed',runState:'unknown',queryState:'unknown'}];
 await React.act(async()=>refresh.click());
 assert.match(panel.textContent,/已创建 Run run-one/);
 assert.doesNotMatch(panel.textContent,/result-one/);
 d.snapshot.requests=[{...original,state:'consumed',runState:'confirmed',runId:'run-one',resultState:'conflict'}];
 await React.act(async()=>refresh.click());
 assert.match(panel.textContent,/已创建 Run run-one/);
 assert.match(panel.textContent,/结果证据冲突/);
 assert.doesNotMatch(panel.textContent,/result-one/);
 assert.deepEqual(d.writes,[]);
});

test('diagnostics shows the time and code of a verified final submission block',async t=>{
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 const blockedAt=Date.now();
 d.snapshot.requests=[{...d.snapshot.requests[0],state:'dispatch-blocked',runState:'blocked',
  code:'E_WEB_TASK_SOURCE',blockedAt}];
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 assert.match(panel.textContent,/派发已阻止.*E_WEB_TASK_SOURCE/);
 assert.ok(panel.textContent.includes('最终提交前阻断 · '+new Date(blockedAt).toLocaleString()));
 assert.doesNotMatch(panel.textContent,/已创建 Run|已持久化 Result/);
 assert.deepEqual(d.writes,[]);
});

test('a verification timeout scrubs a still-leased reconciliation without waiting for its expiry timer',async t=>{
 t.mock.timers.enable({apis:['Date','setInterval','setTimeout'],now:1_790_000_000_000});
 const d=diagnosticHost(),f=await fixture(t,{entry:true,host:d.host});
 diagnosticFocusFixture(f);
 await f.click('webflow-runtime-open');await f.click('webflow-diagnostics-open');
 const panel=f.find('webflow-runtime-diagnostics');
 await React.act(async()=>panel.querySelector('button[aria-label^="查询原请求"]').click());
 const reconciliation=f.find('webflow-diagnostic-reconciliation').parentElement;
 assert.equal(f.document.activeElement.id,'webflow-diagnostic-reconciliation');
 const old=deferred();
 d.host.api.verifyDiagnostics=()=>old.promise;
 await React.act(async()=>reconciliation.querySelector('button').click());
 await React.act(async()=>t.mock.timers.tick(5_000));
 assert.match(reconciliation.textContent,/读取范围未知/);
 assert.doesNotMatch(reconciliation.textContent,/wf-request-one|candidate-alias-one/);
 assert.equal(f.document.activeElement.id,'webflow-diagnostic-reconciliation');
 await React.act(async()=>old.resolve({ok:true,data:{validUntil:Date.now()+10_000}}));
 assert.doesNotMatch(reconciliation.textContent,/wf-request-one/);
 assert.deepEqual(d.writes,[]);
});

test('listening uses the cached Host preference and an independent trusted gesture',async t=>{
 const host=controller(),changes=[];
 host.api.readListening=async()=>({enabled:false});
 host.api.setListening=async(enabled,event)=>{changes.push([enabled,event]);return {enabled};};
 host.api.readRuntimeHealth=async()=>({bootId:'boot',checkedAt:Date.now(),application:{state:'registered',version:'1.0.0'},baseRuntime:{state:'ready'}});
 host.api.readBridgeState=async()=>({listener:{state:'not-applicable'},work:{state:'idle'}});
 const f=await fixture(t,{entry:true,host});
 assert.match(f.find('webflow-readiness').textContent,/注册 已启用 1.0.0.*Foundation 已就绪.*无目标.*监听已停用/);
 await f.click('webflow-listening-enabled');
 assert.deepEqual(changes,[]);
 const event=await f.click('webflow-listening-enabled',true);
 assert.deepEqual(changes,[[true,event]]);
 assert.equal(host.snapshot.enabled,false);
 await f.click('webflow-auto-enabled',true);
 assert.equal(host.snapshot.enabled,true);
 assert.equal(changes.length,1);
 await f.setHost(controller());
 assert.equal(f.find('webflow-listening-enabled'),null);
});

function draftView(id,expiresAt){
 const source={tabId:4,documentId:'doc-'+id,url:'https://chatgpt.com/c/'+id};
 const prompt='   第一行\n\n第二行   ';
 const candidateId='candidate-'+id,requestId='request-'+id;
 const taskId='chatgpt.conversation.create';
 const pin={...installation,version:'0.2.3',scriptId:'task:'+taskId+':0.2.3'};
 const scope={installation:pin,taskId,returnMode:'none'};
 const pendingAuto={candidate:{candidateId},protocol:'webflow.task.intent.v2',
  scope:{...scope,targetUrl:'https://chatgpt.com/',args:{prompt,send:false}}};
 return {source,listener:{state:'ready'},work:{state:'idle'},
  session:{requestId,url:source.url,pendingAuto,actions:{cancel:true},fields:{},tasks:[]},
  history:[{source,scope,jobId:'job-'+id,requestId,status:'prepared',createdAt:Date.now(),pendingAuto:true,
   draftOnceReview:{candidateId,cardRevision:'card-'+id,expiresAt,prompt},
   receipt:{execution:'not-started',release:'not-started'}}]};
}

function sendView(){
 const view=draftView('send',Date.now()+60000),row=view.history[0];
 view.session.pendingAuto.scope.args.send=true;
 row.sendOnceReview={...row.draftOnceReview,send:true};
 delete row.draftOnceReview;
 return view;
}

test('D02 only the reviewed B send gesture dispatches once, even across a draft to send switch',async t=>{
 const host=controller(),calls=[];
 let view=draftView('send',Date.now()+60000);
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.controlBridge=async(value,event)=>{calls.push({value,event});return structuredClone(view);};
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 const old=f.find('webflow-approve-draft-once');
 view=sendView();
 await f.click('webflow-listener-check');
 const review=f.document.querySelector('[aria-label="任务范围审核"]');
 const id='webflow-approve-send-once',button=f.find(id);
 assert.equal(button?.textContent,'仅批准本次 B 发送');
 assert.equal(old.isConnected,false);
 assert.equal(review.querySelector('pre').textContent,view.history[0].sendOnceReview.prompt);
 assert.match(review.textContent,/send = true.*returnMode = none.*B .*发送.*A 不回填/);
 assert.doesNotMatch(review.textContent,/持续批准|仅批准本次 B 拟稿/);
 const gesture=()=>Object.defineProperty(new f.window.Event('click',{bubbles:true}),'isTrusted',{value:true});
 await React.act(async()=>old.dispatchEvent(gesture()));
 await f.click(id);
 assert.equal(calls.length,0);
 const event=gesture();
 await React.act(async()=>{button.dispatchEvent(event);button.dispatchEvent(gesture());});
 assert.deepEqual(calls,[{event,value:{action:'approve-send-once',requestId:'request-send',source:view.source,cardRevision:'card-send'}}]);
 assert.equal(button.disabled,true);
});

test('D02 requires the original send review and keeps other scopes on separate actions',async t=>{
 const host=controller();
 let view=sendView();
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.controlBridge=async()=>assert.fail('invalid approval');
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 const button=()=>f.find('webflow-approve-send-once');
 assert.equal(button()?.disabled,false);
 for(const change of [
  row=>{row.source={...row.source,tabId:5};},
  row=>{row.source={...row.source,documentId:'other'};},
  row=>{row.source={...row.source,url:row.source.url+'?other'};},
  row=>{row.scope.installation={...row.scope.installation,generation:2};},
  row=>{row.sendOnceReview.prompt=row.sendOnceReview.prompt.trim();},
  row=>{row.sendOnceReview.candidateId='other';},
  row=>{row.sendOnceReview.expiresAt=Date.now()-1;},
  row=>{row.sendOnceReview.send=false;},
  row=>{row.workflow={step:'C'};},
  row=>{row.draftOnceReview=row.sendOnceReview;delete row.sendOnceReview;}
 ]){
  view=sendView();change(view.history[0]);
  await f.click('webflow-listener-check');
  assert.equal(button()?.disabled,true,String(change));
  assert.doesNotMatch(f.find('webflow-runtime-task').textContent,/第一行|持续批准 ·/);
 }
 view=sendView();view.session.pendingAuto.scope.args.phase='PREPARE';
 await f.click('webflow-listener-check');
 assert.equal(button(),null);
 assert.match(f.document.querySelector('[aria-label="任务范围审核"]').textContent,/持续批准 ·/);
});

test('E3 pending preview is keyboard readable and only the renewed original card can approve once',async t=>{
 const host=controller(),view=draftView('verify',Date.now()+60000),calls=[];
 const row=view.history[0],{cardRevision,...preview}=row.draftOnceReview;
 preview.prompt=view.session.pendingAuto.scope.args.prompt='  第一行\n\n'+('长文本 🧩  '.repeat(150))+'\n';
 view.session.status='V2 待独立批准';
 row.reviewPhase='PENDING_VERIFICATION';row.pendingReview=preview;row.reviewExpiresAt=preview.expiresAt;
 delete row.draftOnceReview;
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.controlBridge=async value=>{calls.push(value);return structuredClone(view);};
 const f=await fixture(t,{entry:true,host});
 diagnosticFocusFixture(f);
 const card=()=>f.document.querySelector('[aria-label="任务范围审核"]');
 const approve=()=>f.find('webflow-approve-draft-once');
 const reject=()=>[...card().querySelectorAll('button')].find(node=>node.textContent==='拒绝本次');
 const key=(node,key,extras={})=>{
  const event=new f.window.Event('keydown',{bubbles:true,cancelable:true});
  for(const [name,value] of Object.entries({key,...extras}))Object.defineProperty(event,name,{value});
  node.dispatchEvent(event);return event.defaultPrevented;
 };
 await f.click('webflow-runtime-open');
 assert.match(f.find('webflow-home-notice').textContent,/已入账.*可审阅待核/);
 assert.match(card().textContent,/已入账.*可审阅待核.*不可批准/);
 assert.doesNotMatch(f.find('webflow-runtime-task').textContent,/待独立批准/);
 const [prompt,args]=card().querySelectorAll('pre');
 assert.equal(prompt.textContent,preview.prompt);
 assert.deepEqual(JSON.parse(args.textContent),view.session.pendingAuto.scope.args);
 for(const node of [prompt,args])assert.equal(node.getAttribute('tabindex'),'0');
 assert.ok(approve().disabled&&reject().disabled);
 await f.click('webflow-approve-draft-once',true);
 row.reviewPhase='DISCLOSABLE';delete row.pendingReview;
 await f.click('webflow-listener-check');
 assert.ok(approve().disabled,'T2 is not a current approval interaction');
 assert.match(card().textContent,/原来源待核.*不可批准/);
 assert.doesNotMatch(card().textContent,/第一行/);
 row.draftOnceReview={...preview,cardRevision};
 await f.click('webflow-listener-check');
 assert.match(card().textContent,/已确认可审阅.*待批准/);
 assert.equal(approve().disabled,false);
 assert.equal(reject().disabled,false);
 const old=approve();old.focus();
 assert.ok(key(old,'Enter',{isComposing:true}));
 assert.ok(key(old,'Enter',{keyCode:229}));
 row.reviewPhase='BLOCKED';
 await f.click('webflow-listener-check');
 assert.ok(approve().disabled&&reject().disabled);
 assert.equal(old.isConnected,false);
 assert.doesNotMatch(card().textContent,/第一行/);
 for(const k of ['Enter',' '])key(old,k);
 row.reviewPhase='DISCLOSABLE';row.draftOnceReview.cardRevision='new-review';
 await f.click('webflow-listener-check');
 await React.act(async()=>old.dispatchEvent(Object.defineProperty(new f.window.Event('click',{bubbles:true}),'isTrusted',{value:true})));
 assert.deepEqual(calls,[]);
 await f.click('webflow-approve-draft-once',true);
 await f.click('webflow-approve-draft-once',true);
 assert.deepEqual(calls,[{action:'approve-draft-once',source:view.source,requestId:row.requestId,cardRevision:'new-review'}]);
 await React.act(async()=>key(f.find('webflow-runtime-panel'),'Escape'));
 assert.equal(f.document.activeElement,f.find('webflow-runtime-open'));
});

test('E3 stale, mismatched or revoked pending previews cannot disclose a prompt or enable approval',async t=>{
 const host=controller(),view=draftView('pending',Date.now()+60000),late=deferred();
 const row=view.history[0],{candidateId,prompt,expiresAt}=row.draftOnceReview;
 delete row.draftOnceReview;
 row.reviewPhase='PENDING_VERIFICATION';
 let invalidate;
 host.api.subscribeBridgeContext=fn=>{invalidate=fn;return ()=>{};};
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.controlBridge=()=>assert.fail('pending preview cannot approve');
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 for(const change of [{candidateId:'other'},{prompt:'PRIVATE_WRONG'},{expiresAt:Date.now()-1}]){
  row.pendingReview={candidateId,prompt,expiresAt,...change};
  await f.click('webflow-listener-check');
  assert.doesNotMatch(f.document.body.textContent,/第一行|PRIVATE_WRONG/);
  assert.ok(f.find('webflow-approve-draft-once').disabled);
 }
 row.pendingReview={candidateId,prompt,expiresAt};
 await f.click('webflow-listener-check');
 assert.match(f.document.body.textContent,/第一行/);
 const original=view.source;
 view.source={...original,documentId:'different-doc'};
 await f.click('webflow-listener-check');
 assert.match(f.document.body.textContent,/原来源待核.*不可批准/);
 assert.doesNotMatch(f.document.body.textContent,/第一行/);
 assert.ok(f.find('webflow-approve-draft-once').disabled);
 view.source=original;
 await f.click('webflow-listener-check');
 assert.match(f.document.body.textContent,/第一行/);
 host.api.readBridgeState=()=>late.promise;
 await f.click('webflow-listener-check');
 await React.act(async()=>invalidate());
 assert.doesNotMatch(f.document.body.textContent,/第一行/);
 await React.act(async()=>late.resolve(view));
 assert.equal(f.find('webflow-approve-draft-once'),null);
 assert.doesNotMatch(f.document.body.textContent,/第一行/);
});

test('trusted draft review binds exact text, source, job and revision across source changes and double clicks',async t=>{
 const host=controller(),calls=[];
 let view=draftView('one',Date.now()+60000);
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.controlBridge=async(value,event)=>{calls.push({value,event});return structuredClone(view);};
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 const review=()=>f.document.querySelector('[aria-label="任务范围审核"]');
 assert.equal(review().querySelector('pre').textContent,view.history[0].draftOnceReview.prompt);
 assert.match(review().textContent,/chatgpt.conversation.create.*0.2.3.*request-one.*job-one.*send = false.*returnMode = none/);
 const old=f.find('webflow-approve-draft-once');
 view=draftView('two',Date.now()+60000);
 await f.click('webflow-listener-check');
 assert.equal(old.isConnected,false);
 const gesture=()=>Object.defineProperty(new f.window.Event('click',{bubbles:true}),'isTrusted',{value:true});
 await React.act(async()=>old.dispatchEvent(gesture()));
 assert.equal(calls.length,0);
 const button=f.find('webflow-approve-draft-once'),event=gesture();
 await React.act(async()=>{button.dispatchEvent(event);button.dispatchEvent(gesture());});
 assert.deepEqual(calls,[{event,value:{action:'approve-draft-once',requestId:'request-two',source:view.source,cardRevision:'card-two'}}]);
 assert.equal(button.disabled,true);
});

test('review expires at the original deadline and mismatched installation prevents approval',async t=>{
 t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:1_800_000_000_000});
 const host=controller(),view=draftView('deadline',Date.now()+500);
 host.api.readBridgeState=async()=>structuredClone(view);
 host.api.controlBridge=async()=>assert.fail('expired review cannot dispatch');
 const f=await fixture(t,{entry:true,host});
 await f.click('webflow-runtime-open');
 const button=f.find('webflow-approve-draft-once');
 assert.equal(button.disabled,false);
 await React.act(async()=>t.mock.timers.tick(500));
 assert.equal(button.disabled,true);
 assert.match(f.find('webflow-runtime-task').textContent,/审阅已过期/);
 assert.doesNotMatch(f.find('webflow-runtime-task').textContent,/第一行/);
 const row=view.history[0],review=row.draftOnceReview;
 delete row.draftOnceReview;
 row.reviewExpiresAt=review.expiresAt;
 await f.click('webflow-listener-check');
 assert.match(f.find('webflow-runtime-task').textContent,/审阅已过期/);
 assert.equal(f.find('webflow-approve-draft-once').disabled,true);
 delete row.reviewExpiresAt;
 row.draftOnceReview={...review,expiresAt:Date.now()+10000};
 view.history[0].scope.installation={...view.history[0].scope.installation,generation:2};
 await f.click('webflow-listener-check');
 assert.equal(f.find('webflow-approve-draft-once').disabled,true);
});

test('history detail rechecks one original result and cannot revive after context invalidation',async t=>{
 const host=controller(),view=draftView('original',Date.now()+60000),late=deferred();
 view.session=null;
 Object.assign(view.history[0],{pendingAuto:false,status:'consumed',draftOnceReview:undefined,
  receipt:{runId:'run',resultId:'result',persistence:'verified',execution:'completed',release:'released',value:'PRIVATE_RESULT'}});
 let invalidate;
 host.api.subscribeBridgeContext=fn=>{invalidate=fn;return ()=>{};};
 host.api.readBridgeState=async()=>structuredClone(view);
 const f=await fixture(t,{entry:true,host,navigation:{selected:'history',blocked:false,select(){}}});
 await f.click('webflow-open-history');
 const records=()=>f.document.querySelector('[data-webflow-original-records]');
 assert.equal(records().open,true);
 assert.doesNotMatch(records().textContent,/PRIVATE_RESULT/);
 const toggle=()=>[...records().querySelectorAll('button')].find(node=>node.textContent.includes('原结果'));
 await React.act(async()=>toggle().click());
 assert.match(records().textContent,/PRIVATE_RESULT/);
 host.api.readBridgeState=()=>late.promise;
 await React.act(async()=>f.click('webflow-listener-check'));
 await React.act(async()=>invalidate());
 await React.act(async()=>late.resolve(view));
 assert.equal(records(),null);
 assert.doesNotMatch(f.document.body.textContent,/PRIVATE_RESULT/);
});

test('Standard registers the three trusted sidebar sections for Web Flow only',()=>{
 const controls=createWebflowHostControls(controller().api);
 const target={toolId:'webflow',surface:'sidebar'};
 assert.deepEqual(controls.getWorkspaceSections(target),['overview','scripts','history']);
 assert.equal(controls.getWorkspaceSections({...target,surface:'app'}),null);
 assert.equal(controls.getWorkspaceSections({...target,toolId:'other'}),null);
});

test('rechecking an open overview refreshes installed tasks in the one-shot help',async t=>{
 const host=controller();
 host.api.readRuntimeHealth=async()=>({bootId:'boot',checkedAt:Date.now(),taskCapability:{state:'ready',version:'0.2.3'}});
 const f=await fixture(t,{entry:true,host});
 host.snapshot.tasks.push({...task,taskId:'chatgpt.conversation.create',version:'0.2.3',siteOrigins:['https://chatgpt.com']});
 await f.click('webflow-check-readiness');
 await f.click('webflow-runtime-open');
 await f.click('webflow-runtime-tab-help');
 assert.match(f.document.body.textContent,/仅批准本次 B 拟稿/);
 assert.doesNotMatch(f.find('webflow-runtime-help').textContent,/批准任务范围并开启上方滑块/);
 assert.deepEqual(host.calls.map(call=>call[0]),['read','read']);
});

test('overview opens the one-shot instructions without enabling automation or granting a scope',async t=>{
 const host=controller();
 host.snapshot.tasks=[{...task,taskId:'chatgpt.conversation.create',version:'0.2.3',siteOrigins:['https://chatgpt.com']}];
 const f=await fixture(t,{entry:true,host,navigation:{selected:'overview',blocked:false,select(){}}});
 await f.click('webflow-runtime-open');
 await f.click('webflow-runtime-tab-help');
 assert.equal(f.find('webflow-runtime-tab-help').getAttribute('aria-selected'),'true');
 assert.match(f.find('webflow-chatgpt-instructions').value,/send=false/);
 assert.deepEqual(host.calls.map(call=>call[0]),['read']);
});

test('Standard navigation skips unavailable sections and ignores IME keyboard events',async t=>{
 const selected=[],navigation={selected:'overview',blocked:false,select:key=>selected.push(key)};
 const f=await fixture(t,{entry:true,navigation});
 const tabs=[...f.document.querySelectorAll('.webflow-main-tabs button')];
 assert.deepEqual(tabs.map(tab=>tab.textContent),['概览','脚本','记录']);
 const key=async(value,isComposing=false)=>{
  const event=new f.window.Event('keydown',{bubbles:true,cancelable:true});
  Object.defineProperties(event,{key:{value},isComposing:{value:isComposing}});
  await React.act(async()=>tabs[0].dispatchEvent(event));
 };
 await key('End',true);
 await key('ArrowRight');
 await key('End');
 await key('Home');
 assert.deepEqual(selected,['scripts','history','overview']);
 navigation.blocked=true;await f.render();
 await f.click('webflow-tab-scripts');
 assert.equal(selected.length,3);
});

test('a conflicting catalog cannot prepare an automatic approval',async t=>{
 const host=controller();host.snapshot.tasks=[task,{...task,name:'another'}];
 const f=await fixture(t,{entry:true,host,navigation:{selected:'scripts',blocked:false,select(){}}});
 assert.match(f.document.body.textContent,/绑定冲突/);
 assert.equal(f.find('webflow-auto-prepare').disabled,true);
 await f.click('webflow-auto-prepare',true);
 assert.deepEqual(host.calls.map(call=>call[0]),['read']);
});

function draftOverview(){
 const host=controller(),taskId='chatgpt.conversation.create',version='0.2.4';
 const installed={...task,taskId,version,name:'ChatGPT 新对话（仅拟稿）',siteOrigins:['https://chatgpt.com'],
  installation:{...installation,version,scriptId:'task:'+taskId+':'+version},
  paramsSchema:{type:'object',additionalProperties:false,required:['prompt','send'],
   properties:{prompt:{type:'string',minLength:1,maxLength:3000},send:{type:'boolean',enum:[false]}}}};
 host.snapshot={...host.snapshot,epoch:0,tasks:[installed]};
 host.api.createDraft=()=>assert.fail('navigation must never start a draft');
 const navigation={selected:'overview',blocked:false,select(key){this.selected=key;}};
 return {entry:true,host,navigation,installed};
}

test('0.2.4 defaults to commands only and a saved shutdown survives rereading',async t=>{
 const options=draftOverview(),{host}=options,save=deferred();
 host.api.readRuntimeHealth=async()=>({bootId:'boot',checkedAt:Date.now(),taskCapability:{state:'ready',version:'0.2.4'}});
 host.api.setAutoEnabled=(enabled,event)=>{host.calls.push(['enabled',enabled,event]);return save.promise;};
 const f=await fixture(t,options),checked=()=>f.find('webflow-auto-enabled').checked;
 assert.equal(checked(),true);assert.match(f.document.body.textContent,/仅限拟稿口令/);
 assert.equal(host.snapshot.enabled,false);assert.deepEqual(host.snapshot.grants,[]);
 await f.click('webflow-auto-enabled');assert.deepEqual(host.calls,[['read']]);
 const event=await f.click('webflow-auto-enabled',true);
 assert.deepEqual(host.calls,[['read'],['enabled',false,event]]);assert.equal(host.calls[1][2],event);
 assert.equal(checked(),true,'wait for the saved snapshot');
 host.snapshot={...host.snapshot,enabled:false,epoch:1};
 await React.act(async()=>save.resolve(structuredClone(host.snapshot)));
 assert.equal(checked(),false);
 await f.click('webflow-runtime-open');
 await f.click('webflow-check-readiness');
 assert.deepEqual(host.calls.map(([kind])=>kind),['read','enabled','read']);
 assert.equal(checked(),false);assert.match(f.document.body.textContent,/自动触发已暂停/);
 assert.match(f.find('webflow-runtime-panel').textContent,/拟稿口令（0[.]2[.]4）已关闭/);
 assert.doesNotMatch(f.document.body.textContent,/仅限拟稿口令/);
});

test('installed draft capability keeps the compact header and event-only workflow on every page',async t=>{
 const options=draftOverview(),{navigation,host}=options;
 host.api.readListening=async()=>({enabled:true});
 host.api.readRuntimeHealth=async()=>({scriptBindings:[{scriptId:options.installed.taskId,state:'ready',version:'0.2.4'}]});
 const f=await fixture(t,options);
 for(const selected of ['overview','scripts','history','diagnostics']){
  navigation.selected=selected;await f.render();
  const header=f.document.querySelector('[aria-label="Web Flow 运行状态"]');
  assert.equal(header.querySelectorAll('textarea, [role="tab"], details').length,0);
  assert.ok(header.querySelector('#webflow-runtime-open svg'));
  assert.equal(header.querySelector('#webflow-listening-enabled'),null);
  assert.equal(header.querySelector('#webflow-readiness'),null);
  assert.equal(f.document.querySelector('#webflow-draft-text,#webflow-create-draft,#webflow-draft-receipt'),null);
  assert.doesNotMatch(f.document.body.textContent,/草稿正文|直接拟稿|在新标签页拟稿|可直接拟稿|仍可手动拟稿/);
  if(selected==='scripts')assert.match(f.find('webflow-script-bindings').textContent,/已绑定.*prompt.*send=false.*returnMode=none/);
  if(selected==='history')assert.ok(f.find('webflow-open-history'));
 }
 navigation.selected='overview';await f.render();
 await f.click('webflow-runtime-open');
 const panel=f.find('webflow-runtime-panel');
 assert.ok(panel.querySelector('#webflow-listening-enabled'));
 assert.ok(panel.querySelector('#webflow-check-readiness'));
 await f.click('webflow-runtime-tab-help');
 assert.match(f.find('webflow-chatgpt-instructions').value,/0[.]2[.]4.*只拟稿.*opendesk-task/);
 assert.doesNotMatch(panel.textContent,/直接在概览拟稿/);
});

test('draft commands stay distinct from a stale 0.2.3 standing grant',async t=>{
 const options=draftOverview(),{host,installed}=options,{taskId}=installed;
 const legacy={...installed.installation,version:'0.2.3',scriptId:'task:'+taskId+':0.2.3'};
 host.snapshot={...host.snapshot,enabled:true,epoch:2,grants:[{taskId,grantId:'prior',state:'active',approvedAt:0,
  scope:{...scope,taskId,installation:legacy,targetUrl:'https://chatgpt.com/',args:{prompt:'旧正文',send:false}}}]};
 host.api.readListening=async()=>({enabled:true});
 const f=await fixture(t,options);
 await f.click('webflow-runtime-open');await f.click('webflow-runtime-tab-scope');
 const panel=f.find('webflow-runtime-panel'),grants=f.find('webflow-auto-grants');
 assert.match(panel.textContent,/ChatGPT 拟稿口令（0[.]2[.]4）已开启/);
 assert.match(grants.textContent,/持续授权.*失效.*0[.]2[.]3/);
 assert.doesNotMatch(grants.textContent,/授权有效/);
 host.snapshot.grants[0].state='revoked';await f.click('webflow-auto-refresh');
 assert.match(panel.textContent,/拟稿口令（0[.]2[.]4）已撤销/);
 assert.doesNotMatch(panel.textContent,/拟稿口令（0[.]2[.]4）已开启/);
 assert.deepEqual(host.calls,[['read'],['read']]);
});

test('an inactive listener never appears ready for draft commands',async t=>{
 const options=draftOverview();options.host.api.readListening=async()=>({enabled:false});
 const f=await fixture(t,options);
 assert.match(f.find('webflow-auto-risk').textContent,/消息监听已关闭/);
 await f.click('webflow-runtime-open');
 assert.match(f.find('webflow-runtime-panel').textContent,/拟稿口令（0[.]2[.]4）暂停.*消息监听已关闭/);
 assert.deepEqual(options.host.calls,[['read']]);
});

for(const reason of ['missing','conflict','unverified','mismatch','unavailable','legacy'])
 test('0.2.4 hides direct drafting and command defaults for '+reason+' installations',async t=>{
  const options=draftOverview(),{host,installed}=options;
  const legacy={...installed,version:'0.2.3',installation:{...installed.installation,version:'0.2.3',scriptId:'task:'+installed.taskId+':0.2.3'}};
  const patch={missing:{tasks:[]},conflict:{tasks:[installed,legacy]},unverified:{catalogVerified:false},
   mismatch:{tasks:[{...installed,installation:legacy.installation}]},
   unavailable:{unavailable:[{taskId:installed.taskId,reason:'已停用'}]},legacy:{tasks:[legacy]}};
  host.snapshot={...host.snapshot,...patch[reason]};
  const f=await fixture(t,options);
  assert.equal(f.find('webflow-create-draft'),null);assert.equal(f.find('webflow-draft-text'),null);
  assert.equal(f.find('webflow-auto-enabled').checked,false);
  await f.click('webflow-runtime-open');
  assert.doesNotMatch(f.find('webflow-runtime-panel').textContent,/拟稿口令（0[.]2[.]4）/);
  assert.doesNotMatch(f.document.body.textContent,/仅限拟稿口令/);
  assert.doesNotMatch(f.document.body.textContent,/直接拟稿|仍可手动拟稿/);
  assert.deepEqual(host.calls,[['read']]);
 });

test('draft command can be revoked without an existing standing grant',async t=>{
 const options=draftOverview(),{host}=options;
 host.api.revokeAutoTask=async(id,event)=>{
  host.calls.push(['revoke',id,event]);host.snapshot={...host.snapshot,draftCommandsRevoked:true,epoch:1};return host.snapshot;
 };
 const f=await fixture(t,options);
 await f.click('webflow-runtime-open');await f.click('webflow-runtime-tab-scope');
 const button=f.find('webflow-auto-grants').querySelector('button');
 assert.equal(button.textContent,'撤销 ChatGPT 拟稿口令');
 const e=new f.window.Event('click',{bubbles:true});Object.defineProperty(e,'isTrusted',{value:true});
 await React.act(async()=>button.dispatchEvent(e));
 assert.deepEqual(host.calls,[['read'],['revoke',options.installed.taskId,e]]);
 assert.match(f.find('webflow-auto-grants').textContent,/拟稿口令已撤销/);
 assert.equal(f.find('webflow-auto-enabled').checked,false);
});

test('a completed request with partial event coverage still reports the verified outcome and release',async t=>{
 const d=diagnosticHost();d.snapshot.probe.coverage='partial';
 Object.assign(d.snapshot.requests[0],{state:'consumed',runState:'confirmed',resultState:'confirmed',runId:'test-run',
  resultId:'test-result',executionState:'completed',releaseState:'released',deliveryState:'not-required'});
 const f=await fixture(t,{host:d.host,entry:true});await f.click('webflow-diagnostics-home');
 const summary=f.find('webflow-runtime-diagnostics').querySelector('[aria-label="当前状态与下一步"]');
 assert.doesNotMatch(summary.textContent,/当前没有可核对的请求|等待新的用户请求/);
 assert.match(summary.textContent,/执行已完成.*资源已释放/);
 assert.deepEqual(d.writes,[]);
});

test('main diagnostics distinguish a released result, missing evidence, conflicts and a failed readback',async t=>{
 const d=diagnosticHost(),row=d.snapshot.requests[0];d.snapshot.probe.coverage='partial';
 Object.assign(row,{state:'consumed',runState:'confirmed',runId:'run-id',resultId:'result-id',resultState:'confirmed',
  executionState:'completed',releaseState:'released',deliveryState:'not-required'});
 const f=await fixture(t,{entry:true,host:d.host,navigation:{selected:'diagnostics',blocked:false,select(){}}});
 const summary=()=>f.find('webflow-runtime-diagnostics').querySelector('[aria-label="当前状态与下一步"]').textContent;
 assert.match(summary(),/执行已完成 · 资源已释放 · 无需回填/);
 assert.doesNotMatch(summary(),/当前没有可核对的请求|等待新的用户请求/);
 for(const state of [{releaseState:'fenced'},{releaseState:'released',resultState:'conflict'},{resultState:'unknown',resultId:undefined},
  {resultState:'confirmed',resultId:'result-id',executionState:'unknown'},{executionState:'failed',executionCode:'E_CHAT_CREATE_READBACK'}]){
  Object.assign(row,state);await React.act(async()=>d.invalidate());assert.doesNotMatch(summary(),/执行已完成/);
 }
 assert.match(summary(),/执行失败.*草稿读回核对失败/);assert.deepEqual(d.writes,[]);
});
