// Run from the repo root. Use a new headed test profile for each capture.
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {validateWebFlowTaskIntentV2} from '../../src/task-intent-contract.js';
import {once} from 'node:events';
import {launchChrome} from '../../../../tests/framework/k5-sdk-native-launcher.mjs';
import {until,sleep} from '../../../../tests/native/dynamic-app-r14-helper.mjs';
import {decodeValue} from '../../../../src/platform/page-port/codec.js';
import {OPTIONAL_TASK_RELEASES} from '../../../../src/platform/tasks/builtin-releases.js';
import {preflight,binary,root} from './preflight.mjs';
import {nativeSession,draftUrl} from './native.mjs';
import {intent} from './scenario.mjs';
import {inspectLedger,installed,readiness,siteState,watchOriginal} from './observations.mjs';

const [input,output,capture,mode,replyFile,scenario]=process.argv.slice(2);
const offline=mode==='offline-sample',captured=offline||mode==='captured',headless=captured&&capture==='-';
assert.ok(['navigation','reply','captured','offline-sample'].includes(mode),'live-draft.mjs <snapshot>/dist/production-developer <output> <capture> navigation|reply|captured|offline-sample <sample.json>');
const {extension,info}=await preflight(input);
const directory=await mkdtemp(path.resolve(output,mode+'-'));
console.log(directory);
const source=draftUrl+'c/'+crypto.randomUUID();
assert.ok(!scenario||(offline&&scenario==='meeting'),'meeting is an offline-only sample');
const prompt=scenario==='meeting'?'请把周会安排整理成两条提醒。\n小周周一核对进度，小李周二整理文档。':
  '请把发版安排整理成待办清单。\n小林周三测支付，小陈周四发版。';
const command='Web Flow 只拟稿，不发送，不回填。\n'+prompt;
// The source remains simulated. Accept only the exact non-sending test task.
const sample=captured?await readFile(replyFile,'utf8'):JSON.stringify(intent(prompt));
const reply=validateWebFlowTaskIntentV2(sample),taskId='chatgpt.conversation.create',version='0.2.4';
assert.equal(reply.taskId,taskId);assert.equal(reply.returnMode,'none');
assert.deepEqual({...reply.args},{prompt,send:false});
const release=OPTIONAL_TASK_RELEASES.find(t=>t.taskId===taskId&&t.version===version);
const task={taskId,version,enabled:true,scriptId:'task:'+taskId+':'+version,manifestHash:release.manifestHash,contentHash:release.sourceHash};
const report={mode,source,simulated:true,destination:offline?'fixture':'official',info,steps:[],status:'RUNNING'};
if(captured)report.candidateSha256=createHash('sha256').update(sample).digest('hex');
let preview,launcher,native,sw,panel,started,recorder,finish;
function record(name,data){
  const seconds=started?Math.round((performance.now()-started)/10)/100:null;
  report.steps.push({name,seconds,data:structuredClone(data)});
  console.log(seconds,name,data?.selector||'');
}
async function start(){
  if(headless){started=performance.now();record('headless-no-video');return;}
  recorder=spawn(capture,[String(launcher.metadata.pid),path.join(directory,'window.mp4')]);
  recorder.stderr.pipe(process.stderr);
  finish=once(recorder,'exit');
  const timeout=AbortSignal.timeout(12000);
  const line=await Promise.race([once(recorder.stdout,'data',{signal:timeout}).then(([buf])=>String(buf).trim()),finish.then(()=>null)]);
  assert.match(line??'',/^READY /);
  started=performance.now();record('ScreenCaptureKit',line);
}
function composer(){
  const candidates=document.querySelectorAll('#prompt-textarea,form[data-chatgpt-composer] [data-composer-markdown][contenteditable="true"][role="textbox"],form[data-mobile-composer][data-logged-out] textarea#mobile-composer-prompt[data-mobile-composer-prompt][name="prompt"]');
  const node=candidates[0],nav=performance.getEntriesByType('navigation')[0];
  const paragraphs=node?.querySelectorAll('p');
  return {title:document.title,url:location.href,localFixture:!!window.localAudit,status:nav?.responseStatus,
    protocol:nav?.nextHopProtocol,secureContext:isSecureContext,bytes:nav?.decodedBodySize,
    count:candidates.length,editor:node?.id,visible:!!node?.getClientRects().length,
    value:node?.value??(paragraphs?.length?[...paragraphs].map(p=>p.textContent).join('\n'):node?.innerText),
    turns:document.querySelectorAll('[data-message-author-role],[data-testid^="conversation-turn-"],[data-turn="user"],[data-turn="assistant"]').length};
}
async function run(){
  launcher=await launchChrome({root,directory,binary,label:'official',extension,headed:!headless,sameProfileRestart:true});
  native=await nativeSession(launcher.endpoint,source,[captured?sample:reply],record,directory);
  const {send,call,read,click,attach,all,show,network}=native;
  if(offline)await native.guard();
  else await native.simulateOnlySource();
  const browser=(await send('Browser.getVersion')).product;
  assert.match(browser,/\/154\.0\.8037\.92$/);
  await sleep(1800);
  const worker=await until(async()=>(await all()).find(t=>t.type==='service_worker'&&t.url.endsWith('/sw.js')),'SW');
  sw=await attach(worker.targetId);
  const extensionId=new URL(worker.url).host;
  const ledger=()=>call(sw,inspectLedger);
  const tabs=()=>call(sw,async()=>(await chrome.tabs.query({url:'https://chatgpt.com/*'})).map(({id,windowId,url,active})=>({id,windowId,url,active})));
  const activate=targetId=>send('Target.activateTarget',{targetId});
  const a=await native.create(source);
  const {windowId}=await send('Browser.getWindowForTarget',{targetId:a.targetId});
  await send('Browser.setWindowBounds',{windowId,bounds:{left:40,top:45,width:1380,height:904}});
  {
    await until(()=>read(a.session,'!!window.localAudit'),'local source');
    const initial=await until(async()=>{
      const s=await call(sw,readiness,source);
      return s?.permission&&s.siteReady&&s.observers===1&&s.subscriptions===1&&s;
    },'new conversation listener');
    record('simulated-source',initial);assert.equal(network.source,1);
  }
  record('source-ready');
  const catalog=await native.create('chrome-extension://'+extensionId+'/sidepanel.html');
  await until(()=>show(catalog.session,'#catalog-open-dev-sidebar'),'catalog');
  const files=await call(catalog.session,async names=>{
    const hashes={};
    for(const name of names){
      const response=await fetch(chrome.runtime.getURL(name));
      if(!response.ok)throw Error(name);
      const digest=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
      hashes[name]=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    }
    return hashes;
  },Object.keys(info.hashes));
  assert.deepEqual(files,info.hashes);record('loaded',{extensionId,browser,files});
  const sel='[data-candidate-key="'+taskId+'@'+version+'"]';
  await click(catalog.session,sel);
  await until(()=>show(catalog.session,sel+'[aria-pressed="true"]'),'selected draft release');
  assert.equal((await ledger()).tasks.length,0);
  if(mode!=='navigation')await start();
  await native.shot(catalog.session,'catalog');
  if(started&&!headless)await sleep(2000);
  await click(catalog.session,'#task-install');
  await until(async()=>(await ledger()).tasks.length,'installation');
  assert.deepEqual((await ledger()).tasks,[task]);record('installed',task);await sleep(500);await native.shot(catalog.session,'installed');
  if(started&&!headless)await sleep(2000);
  panel=await native.panel(extensionId,catalog);
  await activate(a.targetId);await native.open(panel,'webflow');
  await until(()=>read(panel,'document.querySelector("#webflow-auto-enabled")?.checked && document.querySelector("#webflow-auto-risk")?.innerText.includes("仅限拟稿口令")'),'scoped default');
  await send('Target.closeTarget',{targetId:catalog.targetId});
  const settings=await call(sw,installed,['webflow']);
  assert.ok(settings.listening&&!settings.automatic&&!settings.grants);
  assert.ok(settings.tools[0]?.enabled,'Web Flow must be installed and enabled');
  assert.equal(settings.tools[0].version,info.webflow.version);record('initial-policy',settings);
  assert.equal(info.webflow.version,JSON.parse(await readFile(new URL('../../tool.config.json',import.meta.url))).version);
  const {shot,press}=native;
  async function layout(key,name){
    const state=await call(panel,()=>{
      const nav=document.querySelector('.webflow-main-tabs'),tabs=[...nav.querySelectorAll('[role=tab]')];
      const nodes=[nav,document.querySelector('[aria-label="Web Flow 运行状态"]'),document.querySelector('#sidebar-tool-frame'),
        document.querySelector('.webflow-diagnostic-scroll'),document.querySelector('#webflow-script-bindings')];
      return {width:innerWidth,height:innerHeight,top:nav.getBoundingClientRect().top,
        tabs:tabs.map(t=>t.innerText),selected:tabs.find(t=>t.ariaSelected==='true')?.id,
        reachable:tabs.every(t=>{const r=t.getBoundingClientRect();return t.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),
        drawer:!!document.querySelector('#webflow-runtime-panel').offsetWidth,
        overflow:[document.documentElement,...nodes].filter(e=>e?.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.tagName),
        editor:!!document.querySelector('#webflow-draft-text,#webflow-create-draft,#webflow-draft-receipt'),
        text:document.body.innerText.slice(0,1200)};
    });
    record(name,state);await shot(panel,name);
    assert.deepEqual(state.tabs,['概览','脚本','记录','诊断']);assert.equal(state.selected,'webflow-tab-'+key);
    assert.ok(state.reachable&&!state.drawer&&!state.editor);assert.deepEqual(state.overflow,[]);
    assert.doesNotMatch(state.text,/草稿正文|直接拟稿|在新标签页拟稿/);
    return state;
  }
  async function navigate(key){
    const tab='#webflow-tab-'+key;
    await click(panel,tab);await until(()=>show(panel,tab+'[aria-selected="true"]'),'selected '+key);
    await sleep(700);await layout(key,key);await sleep(1550);
  }
  async function verifyListedScript(){
    await navigate('scripts');
    // The host can report a healthy installation even when the app lists only two search scripts.
    const row=await native.readSandbox(panel,'webflow',id=>{
      const buttons=[...document.querySelectorAll('#webflow-app .wf-task-row [data-wf-task-name]')];
      const matches=buttons.filter(b=>b.dataset.wfTaskName===id);
      if(!matches.length)return null;
      const [button]=matches,rect=button.getBoundingClientRect();
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      const item=button.closest('.wf-task-row');
      return {taskId:button.dataset.wfTaskName,title:button.innerText,count:matches.length,
        site:item.querySelector('.wf-task-meta .wf-truncate')?.innerText,text:item.innerText,
        reachable:button.contains(document.elementFromPoint(x,y)),x,y};
    },taskId);
    record('script-row',row);
    assert.equal(row.count,1);assert.equal(row.taskId,taskId);assert.equal(row.title,'ChatGPT 新对话（仅拟稿）');
    assert.equal(row.site,'chatgpt.com');assert.ok(row.reachable);
    assert.ok(await call(panel,({x,y})=>{
      const frame=document.querySelector('#sidebar-tool-frame iframe'),rect=frame.getBoundingClientRect();
      return document.elementFromPoint(rect.left+x,rect.top+y)===frame;
    },row),'visible script row in the active panel');
    await shot(panel,'script-row');
    await click(panel,'#webflow-script-bindings > summary');
    const binding=await until(()=>call(panel,id=>{
      const lines=[...document.querySelectorAll('#webflow-script-bindings p')].filter(p=>p.innerText.includes(id));
      if(lines.length!==1||!lines[0].innerText.includes('已绑定'))return null;
      lines[0].scrollIntoView({block:'nearest'});
      return lines[0].innerText;
    },taskId),'binding for the listed draft script');
    record('script-binding',binding);
    const [identity,site,params]=binding.split('\n');
    assert.deepEqual(identity.split('·').map(field=>field.trim()),[row.title,row.taskId,version,'已绑定']);
    assert.equal(site,'目标站点 https://'+row.site);
    for(const text of ['send=false','returnMode=none'])assert.ok(params.includes(text),text);
    await layout('scripts','bindings');await sleep(3100);
    const before=await ledger();
    assert.deepEqual(before.tasks,[task]);
    assert.equal(before.requests.length+before.runs.length+before.results.length+before.permits.length,0);
  }
  async function openSettings(){
    await click(panel,'#webflow-runtime-open');
    await until(()=>show(panel,'#webflow-runtime-panel #webflow-listening-enabled:checked'),'listening');
    assert.ok(await read(panel,'document.querySelector("#webflow-runtime-panel").contains(document.activeElement)'));
    await sleep(700);await shot(panel,'drawer');
  }
  async function closeSettings(){
    await press(panel,'Escape');
    await until(()=>read(panel,'document.activeElement.id==="webflow-runtime-open" && !document.querySelector("#webflow-runtime-panel").offsetWidth'),'close returns focus');
  }
  await sleep(900);
  if(mode==='navigation'){
    await openSettings();await closeSettings();
    for(const width of [320,360,380,400]){
      await send('Emulation.setDeviceMetricsOverride',{width,height:720,deviceScaleFactor:1,mobile:false},panel);
      let top;
      for(const key of ['overview','scripts','history','diagnostics']){
        if(!await show(panel,'#webflow-tab-'+key+'[aria-selected="true"]'))await click(panel,'#webflow-tab-'+key);
        await sleep(430);
        const metrics=await layout(key,key+'-'+width);assert.equal(metrics.width,width);assert.equal(metrics.height,720);
        assert.ok(metrics.top<=170,'idle navigation must follow the single status row');
        top??=metrics.top;
        assert.equal(metrics.top,top,'changing tabs must not compress the status row');
      }
      await click(panel,'#webflow-tab-overview');
    }
    await send('Emulation.clearDeviceMetricsOverride',{},panel);
    const html=await readFile(new URL('../../preview/index.html',import.meta.url));
    preview=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);});
    preview.listen(0,'127.0.0.1');await once(preview,'listening');
    const ref=await native.create('http://127.0.0.1:'+preview.address().port+'/');
    await until(()=>show(ref.session,'#widths [data-width="360"]'),'original preview');
    await sleep(1100);await start();await shot(ref.session,'reference');await sleep(2800);
    await click(ref.session,'#widths [data-width="320"]');await sleep(2200);
    await click(ref.session,'#widths [data-width="400"]');await sleep(2200);
    await activate(a.targetId);record('original');await sleep(1200);await layout('overview','overview');await sleep(1800);
    await openSettings();await sleep(2400);
    await click(panel,'#webflow-runtime-tab-task');await press(panel,'ArrowRight');
    await until(()=>show(panel,'#webflow-runtime-tab-scope[aria-selected="true"]'),'keyboard to scope');
    record('keyboard-scope');await sleep(2100);await shot(panel,'scope');
    await click(panel,'#webflow-runtime-tab-help');await until(()=>show(panel,'#webflow-chatgpt-copy'),'setup instructions');
    await sleep(2200);await shot(panel,'help');await closeSettings();record('keyboard-escape');await sleep(1600);
    await verifyListedScript();await navigate('history');await navigate('diagnostics');await sleep(1000);
    await navigate('overview');await openSettings();await sleep(1200);
    await click(panel,'label:has(#webflow-listening-enabled:enabled:checked)');
    await until(async()=>!(await call(sw,installed,['webflow'])).listening,'listener off');
    await sleep(1200);await shot(panel,'listening-off');await sleep(1300);
    await click(panel,'label:has(#webflow-listening-enabled:enabled:not(:checked))');
    await until(async()=>(await call(sw,installed,['webflow'])).listening,'listener restored');
    await sleep(1400);await click(panel,'[aria-label="关闭运行与授权"]');
    await sleep(1200);await layout('overview','home');await sleep(1800);
    assert.equal((await ledger()).requests.length,0);return;
  }
  const from=a.session,selector='#prompt-textarea';
  const focus=()=>call(from,()=>({focused:document.hasFocus(),element:document.activeElement?.id,
    selection:[document.activeElement?.selectionStart,document.activeElement?.selectionEnd]}));
  async function checkInput(expected){
    const ok=await call(from,(url,text)=>location.href===url&&!!window.localAudit&&document.hasFocus()&&
      document.activeElement?.id==='prompt-textarea'&&document.activeElement.value===text,source,expected);
    assert.ok(ok,'Unexpected editor, focus or input. Stop without submitting or logging the draft.');
  }
  const type=async text=>{
    assert.equal(await read(from,'location.href'),source);
    assert.equal((await tabs()).find(t=>t.active)?.url,source);
    await click(from,selector);
    let expected='';
    for(const line of text.split(/(?<=\n)/)){
      await checkInput(expected);expected+=line;
      await send('Input.insertText',{text:line},from);await sleep(650);
    }
    await checkInput(text);
  };
  assert.equal(await call(sw,watchOriginal,source),true);
  if(captured&&!offline)await call(sw,()=>{
    // Record only navigation shape in this disposable browser, never URL values.
    globalThis.destinationRoutes=[];
    for(const event of ['onBeforeNavigate','onCommitted','onErrorOccurred','onHistoryStateUpdated']){
      chrome.webNavigation[event].addListener(({frameId,url,tabId,error})=>{
        if(frameId!==0||globalThis.destinationRoutes.length>=32)return;
        const page=new URL(url);
        globalThis.destinationRoutes.push({event,tabId,error,official:page.origin==='https://chatgpt.com',
          root:page.pathname==='/',queryKeys:[...page.searchParams.keys()],hash:!!page.hash});
      });
    }
  });
  await verifyListedScript();await navigate('overview');
  await type(command);record('typed',{text:command});await shot(from,'before-submit');await sleep(1800);
  await checkInput(command);
  await click(from,'#local-send');await sleep(2200);
  const partial=await call(from,siteState),before=await ledger();
  assert.ok(partial.streaming&&partial.completed===0&&partial.submits.length===1&&partial.submits[0].trusted);
  assert.equal(before.requests.length+before.runs.length+before.results.length+before.permits.length,0);
  assert.equal((await tabs()).length,1);record('incomplete-no-execution',{partial,before});await shot(from,'partial');
  await type('这行留在原对话，不提交。');
  await press(from,'ArrowLeft');await press(from,'ArrowLeft');
  const cursor=await focus(),baseline=await call(from,siteState);
  assert.ok(cursor.focused&&cursor.element==='prompt-textarea');
  record('source-before-complete',{baseline,cursor});await sleep(1600);
  await click(from,'#finish');
  const target=await until(async()=>(await all()).find(t=>t.type==='page'&&t.url===draftUrl),'new B',18000);
  const b=await attach(target.targetId);record(offline?'fixture-tab-created':'official-tab-created',await tabs());
  // Passive, isolated-world observer on B. Never fill, focus or submit the destination.
  await send('Runtime.enable',{},b);
  const {frameTree}=await send('Page.getFrameTree',{},b);
  const worldName='draft-readback-'+crypto.randomUUID();
  const audit=String.raw`if(!globalThis.draftAudit){
    const audit=globalThis.draftAudit={inputs:[],submits:0,initial:document.querySelector('#prompt-textarea,#mobile-composer-prompt')?.value||''};
    document.addEventListener('input',e=>{
      if(e.target.matches('#prompt-textarea,#mobile-composer-prompt,[data-composer-markdown]'))
        audit.inputs.push({type:e.inputType,chars:(e.target.value??e.target.innerText).length});
    },true);
    document.addEventListener('submit',()=>audit.submits++,true);
  }`;
  await send('Page.addScriptToEvaluateOnNewDocument',{source:audit,worldName,runImmediately:true},b);
  const observe=async()=>{
    const {executionContextId}=await send('Page.createIsolatedWorld',{frameId:frameTree.frame.id,worldName},b);
    const {result}=await send('Runtime.evaluate',{contextId:executionContextId,expression:'globalThis.draftAudit',returnByValue:true},b);
    return result.value;
  };
  await shot(from,'completed');await shot(panel,'trigger');
  await until(async()=>(await ledger()).results?.length,'task result',30000);
  await until(async()=>{const db=await ledger();return db.runs[0]?.retirementState==='released'&&db.requests[0]?.released;},'release',12000);
  const state=await ledger();record('terminal',state);
  const [run]=state.runs,[result]=state.results;
  assert.equal(state.runs.length,1);assert.equal(state.results.length,1);
  assert.equal(run.scriptId,task.scriptId);assert.equal(run.state,'completed');assert.ok(run.workerRetired);
  assert.ok(run.resultId&&run.resultId===result.resultId&&run.runId===result.runId&&result.ok);
  const value=decodeValue(result.value);record('verified-result',value);
  assert.equal(value.status,'draft-prepared');assert.equal(value.send,false);assert.equal(value.messageConfirmed,false);
  assert.equal(value.readbackConfirmed,true);assert.equal(value.promptChars,prompt.length);
  {
    assert.equal(state.requests.length,1);const [request]=state.requests;
    assert.deepEqual(state.tasks,[task]);assert.equal(request.taskId,taskId);assert.equal(request.version,version);
    assert.equal(request.candidateId,reply.candidateId);assert.equal(request.requestId,run.requestId);
    assert.equal(request.runId,run.runId);assert.equal(request.returnMode,'none');assert.deepEqual(request.args,reply.args);
    assert.ok(request.permitId&&request.controllerAdmitted&&request.released&&request.status==='consumed');
    assert.deepEqual(state.permits,[{requestId:request.requestId,permitId:request.permitId}]);
  }
  const current=await tabs();record('before-viewing',current);
  assert.equal(current.length,2);assert.equal(run.tabId,run.retained);
  const retained=current.find(t=>t.id===run.retained);
  assert.ok(retained&&retained.url===draftUrl&&current.every(t=>t.windowId===retained.windowId));
  const verify=async label=>{
    const c=await call(b,composer);record(label,c);
    assert.equal(c.url,draftUrl);assert.equal(c.status,200);assert.ok(c.secureContext&&c.visible);
    assert.equal(c.localFixture,offline);
    assert.equal(c.count,1);assert.equal(c.value,prompt);assert.equal(c.turns,0);
  };
  const checkA=async label=>{
    const original=await call(from,siteState),now=await focus();record(label,{original,cursor:now});
    assert.equal(original.completed,1);assert.equal(original.streaming,false);
    for(const key of ['draft','writes','submits','inputs','focus','visibility'])assert.deepEqual(original[key],baseline[key],key);
    assert.deepEqual(now,cursor);assert.deepEqual(original.submits,[{text:command,trusted:true}]);
  };
  await verify('initial-readback');assert.equal(retained.active,false);await checkA('original-unchanged');
  const samples=await read(sw,'globalThis.e3Capture.samples');assert.equal(samples.length,1);
  assert.equal(samples[0].message.candidateText,sample);assert.equal(samples[0].tabId,current.find(t=>t.active).id);
  assert.equal(await read(sw,'globalThis.e3Capture.stop()'),true);
  const writes=await observe();record('destination-events',writes);
  await sleep(2000);await shot(panel,'released');
  await click(from,'#replay');await sleep(900);
  const retry=await native.retry(a.targetId,extensionId,samples[0].message);record('duplicate',retry);
  await sleep(2300);await shot(from,'replayed');await shot(panel,'replay-status');
  await checkA('after-replay');assert.deepEqual(await tabs(),current);
  assert.deepEqual(await ledger(),state);assert.deepEqual(await observe(),writes);
  assert.deepEqual(retry,{ok:false,code:'E_BRIDGE_REPLAY'});
  await activate(target.targetId);record('viewer-activates-target');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:350,y:50},b);
  assert.equal((await tabs()).find(t=>t.active)?.id,retained.id);
  await sleep(2800);await verify('foreground-readback');await shot(b,offline?'fixture-B':'official');await sleep(3000);
  await activate(a.targetId);record('return-to-source');await sleep(1800);
  await navigate('history');await click(panel,'#webflow-open-history');
  const history=await until(()=>call(panel,()=>{
    const el=document.querySelector('[data-webflow-original-records]');
    if(!el?.open)return null;
    el.scrollIntoView({block:'center',behavior:'instant'});return el.innerText;
  }),'original request and result');record('history-matches-result',history);
  await sleep(1200);await shot(panel,'record-result');await sleep(3500);
  for(const text of [run.requestId,run.runId,run.resultId,'已读回','未发送','已释放'])assert.ok(history.includes(text),text);
  assert.doesNotMatch(history,/任务执行中/);await press(panel,'Escape');
  await navigate('diagnostics');await until(()=>show(panel,'.webflow-diagnostic-event > summary'),'observed real events');
  const chain='#webflow-diagnostic-chain';
  if(!await read(panel,'document.querySelector("#webflow-diagnostic-chain").open'))await click(panel,chain+' > summary');
  await sleep(1000);await shot(panel,'diagnostic-chain');await sleep(2700);
  await click(panel,'.webflow-diagnostic-log-actions button:nth-child(3)');
  const raw=await until(()=>native.outputs[0],'redacted diagnostic receipt');
  for(const secret of ['fixture-account-0001','chatgpt.com',reply.candidateId,'发版安排','小林周三','周会安排','小周周一','这行留在原对话'])assert.ok(!raw.includes(secret));
  const data=JSON.parse(raw);record('diagnostic-receipt',data);
  assert.ok(data.events.length);assert.equal(data.requests.length,1);
  const [receipt]=data.requests;
  for(const [name,value] of Object.entries({requestId:run.requestId,runId:run.runId,resultId:run.resultId,
    taskId,taskVersion:version,executionState:'completed',deliveryState:'not-required',releaseState:'released',resultState:'confirmed'}))
    assert.equal(receipt[name],value,name);
  await click(panel,'.webflow-diagnostic-event > summary');await sleep(1100);await shot(panel,'diagnostic-event');await sleep(2600);
  const summary=await read(panel,'document.querySelector(".webflow-diagnostic-reason").parentElement.innerText');
  assert.match(summary,/执行已完成 · 资源已释放/);assert.doesNotMatch(summary,/当前没有可核对的请求|等待新的用户请求/);
  await click(panel,'button[aria-label="查询原请求 '+run.requestId+'"]');
  const lookup=await until(()=>read(panel,'document.querySelector("#webflow-diagnostic-reconciliation-summary")?.innerText'),'lookup');
  for(const text of [run.requestId,run.runId,run.resultId,'执行已完成','资源已释放'])assert.ok(lookup.includes(text),text);
  record('diagnostic-lookup',lookup);await sleep(900);await shot(panel,'lookup');await sleep(3200);
  await navigate('overview');await verify('final-readback');
  assert.equal(network.source,1);assert.equal(network.draft,offline?1:0);assert.equal(network.failures,0);
  if(offline)assert.equal(network.chatPosts,0);
  else assert.equal(network.blocked,0);
  assert.equal((await ledger()).runs.length,1);assert.deepEqual(await observe(),writes);
  assert.equal(writes.initial,'');assert.equal(writes.submits,0);assert.equal(writes.inputs.length,1);
  assert.equal(writes.inputs[0].chars,prompt.length);await sleep(1700);
}
try{await run();report.status='PASS';}
catch(error){
  report.status='FAIL';report.error=error.stack;console.error(error);
  if(panel)await native.shot(panel,'failure').catch(()=>{});
  if(panel)report.panel=await native.read(panel,'document.body.innerText.slice(0,1600)').catch(()=>null);
  if(sw)report.ledger=await native.call(sw,inspectLedger).catch(()=>null);
  if(sw&&captured&&!offline)report.navigation=await native.read(sw,'globalThis.destinationRoutes').catch(()=>null);
  console.error(report.panel,report.ledger?.runs);process.exitCode=1;
}finally{
  if(recorder&&recorder.exitCode===null&&recorder.signalCode===null)recorder.stdin.end('stop\n');
  if(finish)report.captureExit=(await finish)[0];
  preview?.close();
  if(native){report.interceptions=native.network;native.disconnect();}
  if(launcher){
    const {cleanupStatus,profileRemoved,pidAliveAfterExit,residual}=await launcher.stop();
    report.cleanup=cleanupStatus;
    report.profileRemoved=profileRemoved&&!pidAliveAfterExit&&!residual.length;
  }
  if(report.captureExit===0){
    try{
      const video=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,duration','-of','json',path.join(directory,'window.mp4')]));
      report.video=video.streams[0];
      assert.ok(video.streams.length===1&&report.video.codec_name==='h264'&&Number(report.video.duration)>report.steps.at(-1).seconds);
      assert.equal(report.profileRemoved,true);
    }catch(error){report.videoError=error.message;report.status='FAIL';process.exitCode=1;}
  }
  if(report.cleanup!=='PASS'||!report.profileRemoved||(!headless&&report.captureExit!==0)){report.status='FAIL';process.exitCode=1;}
  await writeFile(path.join(directory,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(report.status,report.cleanup,report.captureExit);
}
