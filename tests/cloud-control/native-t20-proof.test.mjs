import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {createRunContext} from '../../src/framework/context.js';
import {createControllerDriver} from '../../src/framework/control/native-driver.js';
import {encodeValue} from '../../src/platform/page-port/codec.js';
import {createTaskPackage} from '../../src/platform/tasks/contract.js';
import {installPackagedPageSession} from '../../src/scripting/packaged/page-session.js';
import {startPassiveFormProof} from './passive-form-proof.mjs';
import {readFixedDemoTaskPackage,taskPin} from '../../examples/cloud-control/mac24dev-demo/task-package.mjs';
import {createSearchJourneyFixture} from '../../examples/tasks/modern-search-journey-fixture.mjs';
import {readT20Inputs,verifyT20Diagnostic,verifyT20FixedForm,verifyT20Search} from './native-t20-proof.mjs';

// Exercise the same Locator, native driver, packaged page session and codecs
// used by the product. Chrome APIs and the durable DB rows are Node fixtures.
async function originalRecords(dom,source,pin,{runId,mode='owned',tabId,installationId,browserSessionIncarnation,
  hostDocumentId=randomUUID(),targetSessionId=randomUUID(),targetVersion=1}){
  const documentId=randomUUID();
  const target={mode,tabId,frameId:0,documentId,url:dom.window.location.href,
    allowedOrigin:dom.window.location.origin,browserSessionIncarnation,targetSessionId,targetVersion};
  const revision={scriptId:'script',revision:pin.revision,sourceHash:pin.sourceHash,pinKey:'pin'};
  const identity={tag:'controller-run',runId,hostDocumentId,hostInstanceId:'diagnostic-host',
    ownerEpoch:1,scriptId:revision.scriptId,revision:pin.revision,contentHash:pin.sourceHash,target};
  let listener;
  const api={runtime:{id:'test-extension',onMessage:{addListener(fn){listener=fn;},removeListener(){listener=null;}}},
    webNavigation:{getAllFrames(options,reply){
      assert.equal(options.tabId,tabId);
      reply([{frameId:0,documentId,url:target.url,documentLifecycle:'active'}]);
    }},tabs:{sendMessage(id,message,exact,reply){
      assert.equal(id,tabId);
      assert.deepEqual(exact,{documentId,frameId:0});
      listener(message,{id:api.runtime.id},reply);
    }}};
  const pageSession=installPackagedPageSession({api,document:dom.window.document});
  const driver=createControllerDriver({api,authorize:()=>true});
  const nativeReceipts=[];
  let envelope,reply;
  const context=createRunContext({identity,revision,target,transport:{async request(input){
    assert.equal(envelope,undefined);
    envelope=input;
    reply=await driver.execute(input,{recordReceipt:record=>nativeReceipts.push(record)});
    return reply;
  }}});
  try{
    const marker=await vm.runInNewContext(source+'\nmain()', {page:context.page});
    const valueWire=encodeValue(marker),resultId=randomUUID(),retirementId=randomUUID();
    const run={tag:'controller-run',runId,resultId,namespace:'node-fixture',state:'completed',workerRetired:true,
      retirementState:'released',retirementId,browserSessionIncarnation,target,identity,hostDocumentId,
      revision,contentHash:pin.sourceHash,installedTaskAuthorization:{taskId:pin.taskId,version:pin.version,
        manifestHash:pin.manifestHash,authorization:{installationId,generation:1}}};
    return {run,result:{tag:'controller-result',runId,resultId,namespace:run.namespace,revision,state:'completed',
      outcome:{ok:true,valueWire}},operation:{tag:'controller-operation',runId,envelope,reply,nativeReceipts,
      state:'durable',submissionCount:1,valueWire},retired:{tag:'controller-retirement',runId,retirementId,releaseCount:1}};
  }finally{pageSession.dispose();}
}

test('T20 matches the original read in each of two otherwise identical documents',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'od-t20-'));
  let fixture;
  t.after(async()=>{try{await fixture?.close();}finally{await rm(dir,{recursive:true,force:true});}});
  fixture=await startPassiveFormProof({directory:path.join(dir,'station'),port:0});
  const source=await readFile(new URL('./native-t20-diagnostic.js',import.meta.url),'utf8');
  const pkg=await createTaskPackage({format:'opendesk.task.v1',taskId:'sample.t20-read-only',version:'1.0.0',
    title:'T20 diagnostic',description:'Reads only the fixture document marker',author:'OpenDesk Browser',
    source:'local-demo',entryFormat:'async-main',siteOrigins:[new URL(fixture.url).origin],permissions:['page.automation'],
    program:{revision:1,sourceHash:createHash('sha256').update(source).digest('hex')},
    paramsSchema:{type:'object',properties:{},additionalProperties:false,required:[]}},source);
  await writeFile(path.join(dir,'task.json'),JSON.stringify(pkg));
  const pairs=[],doms=[],observers=[];
  t.after(()=>{
    observers.forEach(observer=>observer.disconnect());
    doms.forEach(dom=>dom.window.close());
  });
  for(let index=0;index<2;index++){
    const html=await (await fetch(fixture.url)).text();
    const dom=new JSDOM(html,{url:fixture.url,runScripts:'outside-only'});
    doms.push(dom);
    dom.window.MutationObserver=class extends dom.window.MutationObserver{
      constructor(callback){super(callback);observers.push(this);}
    };
    const observer=dom.window.document.querySelector('script[data-opendesk-proof]');
    const events=[];
    dom.window.navigator.sendBeacon=(url,body)=>{
      events.push(fetch(new URL(url,fixture.url),{method:'POST',headers:{origin:dom.window.location.origin},body}));
      return true;
    };
    dom.window.eval(observer.textContent);
    assert.equal((await Promise.all(events)).length,1);
    assert.equal((await events[0]).status,204);
    pairs.push({runId:randomUUID(),documentInstance:observer.getAttribute('data-opendesk-proof')});
  }
  assert.equal(doms[0].window.document.title,doms[1].window.document.title);
  assert.equal(doms[0].window.document.querySelector('#search-count').textContent,
    doms[1].window.document.querySelector('#search-count').textContent);
  const spec={extensionId:'a'.repeat(32),taskPackage:'task.json',buildDir:'.',stationDir:'station',pairs};
  const filename=path.join(dir,'spec.json');
  await writeFile(filename,JSON.stringify(spec));
  const input=await readT20Inputs(filename);
  const browserSessionIncarnation=randomUUID(),installationId=randomUUID();
  const records=await Promise.all(pairs.map(({runId},index)=>originalRecords(doms[index],source,input.pin,{
    runId,tabId:index+1,browserSessionIncarnation,installationId})));
  const proof={...input,runs:records.map(row=>row.run),results:records.map(row=>row.result),
    journal:records.flatMap(row=>[row.operation,row.retired])};
  assert.deepEqual(verifyT20Diagnostic(proof).map(({runId,documentInstance})=>({runId,documentInstance})),pairs);
  assert.throws(()=>verifyT20Diagnostic({...proof,pairs:pairs.map((pair,i)=>({
    ...pair,documentInstance:pairs[1-i].documentInstance}))}),{code:'E_T20_MISMATCH'});
  assert.throws(()=>verifyT20Diagnostic({...proof,journal:proof.journal.slice(1)}),{code:'E_T20_MAPPING_MISSING'});
  const missingReceipt=structuredClone(proof);
  missingReceipt.journal[0].nativeReceipts=missingReceipt.journal[0].nativeReceipts.filter(item=>item.stage!=='result');
  assert.throws(()=>verifyT20Diagnostic(missingReceipt),{code:'E_T20_MAPPING_MISSING'});
  const hostInstead=structuredClone(proof);
  hostInstead.journal[0].envelope.target.documentId=hostInstead.runs[0].hostDocumentId;
  assert.throws(()=>verifyT20Diagnostic(hostInstead),{code:'E_T20_MISMATCH'});
  const missingSite=structuredClone(spec);
  missingSite.pairs[0].documentInstance=randomUUID();
  await writeFile(filename,JSON.stringify(missingSite));
  await assert.rejects(readT20Inputs(filename),{code:'E_T20_MAPPING_MISSING'});
});

test('fixed form proof requires the original Chrome document, independent events and native readback',async t=>{
  const station=await mkdtemp(path.join(tmpdir(),'od-t20-fixed-'));
  const taskPackage=new URL('../../examples/cloud-control/mac24dev-demo/form-fill.v1.0.2.opendesk-task.json',import.meta.url);
  const pkg=await readFixedDemoTaskPackage(taskPackage);
  const pin=taskPin(pkg),sessionId=randomUUID(),documentInstance=randomUUID(),runId=randomUUID();
  const url='http://127.0.0.1:43111/demo-form.html',name='T20 form',done='已提交：'+name;
  const html='<p id="done">'+done+'</p><script data-opendesk-proof="'+documentInstance+'"></script>';
  const dom=new JSDOM(html,{url});
  t.after(async()=>{dom.window.close();await rm(station,{recursive:true,force:true});});
  const observerSha256=createHash('sha256').update('unit-fixture').digest('hex');
  const document={sessionId,documentInstance,url,method:'GET',observerSha256,
    htmlSha256:createHash('sha256').update(html).digest('hex')};
  const events=['ready','submit','done'].map((type,index)=>({sessionId,documentInstance,url,type,
    eventSeq:index+1,receiveSeq:index+1,sequenceContinuous:true,firstIsReady:true,
    name:index===0?'':name,done:index===2?done:null}));
  const eventFile=path.join(station,'events.jsonl');
  const saveEvents=rows=>writeFile(eventFile,rows.map(row=>JSON.stringify(row)).join('\n'));
  await mkdir(path.join(station,'documents'));
  await Promise.all([writeFile(path.join(station,'documents',documentInstance+'.html'),html),
    writeFile(path.join(station,'documents.jsonl'),JSON.stringify(document)),
    writeFile(path.join(station,'session.json'),JSON.stringify({sessionId,url,observerSha256,task:pin})),saveEvents(events)]);

  const records=await originalRecords(dom,"async function main(){return page.locator('#done').textContent();}",
    {...pin,revision:1},{runId,tabId:12,installationId:randomUUID(),
      browserSessionIncarnation:randomUUID()});
  const {run,result,operation,retired}=records;
  run.paramsWire=encodeValue({name});
  result.outcome.valueWire=encodeValue({ok:true,url});
  const extensionId='a'.repeat(32);
  const {tabId,frameId,documentId}=run.target;
  const frame={frameId,documentId,url,documentLifecycle:'active'};
  const read={target:{tabId,frameId,documentId,url},before:frame,after:frame,
    receipt:{frameId,documentId,result:{url,markers:[documentInstance]}}};
  const observation={extensionId,panelDocumentId:randomUUID(),reads:[read]};
  const args={station,taskPackage,observation,extensionId,documentInstance,run,result,journal:[operation,retired]};
  const verified=await verifyT20FixedForm(args);
  assert.deepEqual([verified.documentId,verified.documentInstance,verified.releaseCount],[documentId,documentInstance,1]);
  assert.deepEqual(verified.eventSeq,[1,2,3]);
  const packageRevision={...run.revision,revision:pkg.manifest.program.revision};
  await assert.rejects(verifyT20FixedForm({...args,run:{...run,revision:packageRevision},
    result:{...result,revision:packageRevision}}),{code:'E_T20_MISMATCH'});
  const otherDocument=structuredClone(observation);
  otherDocument.reads[0].receipt.documentId=randomUUID();
  await assert.rejects(verifyT20FixedForm({...args,observation:otherDocument}),{code:'E_T20_MISMATCH'});
  await assert.rejects(verifyT20FixedForm({...args,documentInstance:randomUUID()}),{code:'E_T20_MISMATCH'});
  await assert.rejects(verifyT20FixedForm({...args,documentInstance:undefined}),{code:'E_T20_MAPPING_MISSING'});
  await assert.rejects(verifyT20FixedForm({...args,observation:{...observation,reads:[]}}),{code:'E_T20_MAPPING_MISSING'});
  await saveEvents([...events,{...events[1],eventSeq:4,receiveSeq:4}]);
  await assert.rejects(verifyT20FixedForm(args),{code:'E_T20_MISMATCH'});
});

test('search proof binds the login redirect and each native document to its original station event',async t=>{
  const station=await mkdtemp(path.join(tmpdir(),'od-t20-search-'));
  const doms=[];
  t.after(async()=>{doms.forEach(dom=>dom.window.close());await rm(station,{recursive:true,force:true});});
  await mkdir(path.join(station,'documents'));
  const candidateSource=await readFile(new URL('../../examples/tasks/modern-search-journey-draft.js',import.meta.url),'utf8');
  const previous=JSON.parse(await readFile(new URL('../../examples/tasks/modern-search.v1.opendesk-task.json',import.meta.url),'utf8'));
  const pkg=await createTaskPackage({...previous.manifest,version:'1.1.0',
    program:{revision:1,sourceHash:createHash('sha256').update(candidateSource).digest('hex')}},candidateSource);
  const taskPackage=path.join(station,'task.json');
  await writeFile(taskPackage,JSON.stringify(pkg));

  const params={query:'云控',targetTitle:'云控发布指南',maxPages:2,testSession:randomUUID()};
  const events=[],records=[];
  const fixture=createSearchJourneyFixture([{id:params.testSession,scenario:'login'}],event=>events.push(event));
  const host='127.0.0.1:43111',origin='http://'+host;
  const common={runId:randomUUID(),tabId:12,installationId:randomUUID(),browserSessionIncarnation:randomUUID(),
    hostDocumentId:randomUUID(),targetSessionId:randomUUID()};
  async function serve(route,status=200){
    const url=new URL(route,origin);
    const response=fixture.handle('GET',host,url);
    const event=events.at(-1);
    assert.equal(response.status,status);
    Object.assign(event,{url:url.href,status,htmlSha256:status===200?createHash('sha256').update(response.body).digest('hex'):null});
    if(status===200){
      await writeFile(path.join(station,'documents',event.documentInstance+'.html'),response.body);
      const dom=new JSDOM(response.body,{url});
      doms.push(dom);
      records.push(await originalRecords(dom,
        "async function main(){return page.locator('#journey-document').getAttribute('data-document-instance');}",
        {...taskPin(pkg),revision:1},{...common,targetVersion:records.length+1}));
    }
    return {...event,location:response.location};
  }
  const first=await serve('/journeys/search?s='+params.testSession);
  const page1=await serve('/journeys/search/results?'+new URLSearchParams({s:params.testSession,from:first.documentInstance,q:params.query}));
  const redirect=await serve('/journeys/search/page/2?s='+params.testSession+'&from='+page1.documentInstance,303);
  const login=await serve(redirect.location);
  await writeFile(path.join(station,'search-events.jsonl'),events.map(row=>JSON.stringify(row)).join('\n'));

  const {run,result,retired}=records.at(-1);
  run.paramsWire=encodeValue(params);
  result.outcome.valueWire=encodeValue({status:'login-required',testSession:params.testSession,pagesChecked:1,
    pages:[{number:1,documentInstance:page1.documentInstance,cardIds:page1.cardIds.map(String)}],
    documents:events.filter(event=>event.status===200).map(({kind,url,documentInstance})=>({kind,url,documentInstance})),
    recoveryUrl:login.url});
  const journal=[...records.map(row=>row.operation),retired];
  for(let index=1;index<records.length;index++){
    const from=records[index-1].run.target,to=records[index].run.target,requestId=randomUUID();
    journal.push({tag:'controller-navigation',runId:run.runId,state:'durable',submissionCount:1,
      envelope:{requestId,target:from},reply:{handoff:{from,to}},targetTransition:{navigationIntentId:requestId,from,to}});
  }
  const input={station,taskPackage,run,result,journal};
  const verified=await verifyT20Search(input);
  assert.deepEqual(verified.documents.map(row=>row.sequence),[1,2,4]);
  assert.equal(verified.status,'login-required');
  const changed=structuredClone(journal);
  changed.at(-1).targetTransition.to.documentId=randomUUID();
  await assert.rejects(verifyT20Search({...input,journal:changed}),{code:'E_T20_MISMATCH'});
  await assert.rejects(verifyT20Search({...input,journal:journal.filter(row=>row!==records[0].operation)}),
    {code:'E_T20_MAPPING_MISSING'});
});

test('legacy fixed-task execution stops before Chrome or Provider when document mapping is unavailable',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'od-t20-gate-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const admin=path.join(dir,'admin'),token=path.join(dir,'token');
  await writeFile(admin,JSON.stringify({adminToken:'a'.repeat(64)}),{mode:0o600});
  await writeFile(token,'b'.repeat(64),{mode:0o600});
  const child=spawnSync(process.execPath,['tests/cloud-control/native-double-task.mjs','--smoke'],{
    encoding:'utf8',timeout:3000,env:{...process.env,
      OPENDESK_CLOUD_NATIVE_CDP:'ws://127.0.0.1:1/devtools/browser/unavailable',
      OPENDESK_CLOUD_NATIVE_HTTPS:'https://127.0.0.1:1/',OPENDESK_CLOUD_NATIVE_TOKEN_FILE:token,
      OPENDESK_CLOUD_NATIVE_ADMIN_FILE:admin,OPENDESK_CLOUD_NATIVE_EVIDENCE:dir}});
  assert.equal(child.error,undefined);
  assert.equal(child.status,1);
  assert.doesNotMatch(child.stdout,/PASS|READY/);
  const report=JSON.parse(await readFile(path.join(dir,'native-double-task-report.json'),'utf8'));
  assert.equal(report.status,'BLOCKED');
  assert.equal(report.stage,'t20-document-mapping');
  assert.equal(report.error.code,'E_T20_MAPPING_UNAVAILABLE');
  assert.equal(report.chrome,undefined);
});
