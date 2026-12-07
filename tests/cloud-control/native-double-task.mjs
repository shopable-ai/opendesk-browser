// Read-only T20: use an already running isolated Chrome with its Side Panel
// open. Supply OPENDESK_CLOUD_NATIVE_CDP and --t20-read-only <spec.json>.
// Spec: {extensionId, buildDir, taskPackage, stationDir,
//        pairs: [{runId, documentInstance}, {runId, documentInstance}]}.
// The Task package must contain native-t20-diagnostic.js exactly and be run
// twice through the original installed Task entry on the passive fixture.
// For the unchanged fixed form, arm --t20-observe-form <spec.json> before the
// original submission, send 'finish' on stdin once the Run settles, then use
// --t20-fixed-form <spec.json> with the observation file, original Run ID and expected site documentInstance.
// --t20-search <spec.json> uses the search Task's own durable marker reads.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {createInterface} from 'node:readline';
import {connect,evaluate} from '../framework/sidebar-native-session.mjs';
import {createNativeContextReader} from './native-context-reader.mjs';
import {verifyTaskPackage} from '../../src/platform/tasks/contract.js';
import {readT20Inputs,verifyT20Diagnostic,verifyT20FixedForm,verifyT20Search} from './native-t20-proof.mjs';
import {armNativeFormObservation} from './native-form-observation.mjs';

const DEFAULT_NATIVE_PHASE={'--smoke-preflight':'01-single-preflight','--smoke':'02-single-smoke',
  '--preflight':'03-double-preflight'}[process.argv[2]]||'04-double-e2e';
const OUT=path.resolve(process.env.OPENDESK_CLOUD_NATIVE_EVIDENCE||
  path.join('artifacts/cloud-double-task-e2e',DEFAULT_NATIVE_PHASE,
    new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8)));
const readNativeContexts=createNativeContextReader(evaluate);
async function until(fn,what,ms=90000){
  const end=Date.now()+ms;
  while(Date.now()<end){const value=await fn();if(value)return value;await sleep(250);}
  throw Error('Not observed: '+what);
}
async function privateFile(name){
  const file=process.env[name];
  assert(file,'Missing '+name);
  const entry=await stat(file);
  assert(entry.isFile()&&(entry.mode&0o077)===0,'Credential must be a private file: '+name);
  return (await readFile(file,'utf8')).trim();
}
async function post(base,route,credential,body={}){
  const response=await fetch(base+route,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+credential},body:JSON.stringify(body)});
  const value=await response.json();
  if(!response.ok)throw Error('Provider '+route+': '+(value.error?.code||response.status));
  return value;
}
async function task(filename){
  const pkg=await verifyTaskPackage(JSON.parse(await readFile(filename,'utf8')));
  assert.deepEqual(pkg.manifest.siteOrigins,['http://127.0.0.1:43111']);
  return {taskId:pkg.manifest.taskId,version:pkg.manifest.version,
    manifestHash:pkg.manifestHash,sourceHash:pkg.manifest.program.sourceHash};
}
async function snapshot(c,assets=[],diagnostic=null){
  const targets=(await c.send('Target.getTargets')).targetInfos;
  const runners=targets.filter(t=>['page','other'].includes(t.type)&&
    /^chrome-extension:\/\/[a-p]{32}\/cloud-control\/runner\.html$/.test(t.url));
  const workers=targets.filter(t=>t.type==='service_worker'&&
    /^chrome-extension:\/\/[a-p]{32}\/sw\.js$/.test(t.url));
  assert(runners.length<=1&&workers.length<=1&&runners.length+workers.length>0,
    'Cannot uniquely identify an actual OpenDesk Offscreen/Service Worker context');
  // Read the original DB and build bytes from the living Offscreen document,
  // even when MV3 allows the Service Worker to sleep. The real Side Panel
  // separately attests runtime context identities before it is closed.
  const inspected=runners[0]||workers[0];
  const extensionId=new URL(inspected.url).host;
  if(diagnostic)assert.equal(extensionId,diagnostic.extensionId,'Unexpected extension for T20');
  assert([...runners,...workers].every(t=>new URL(t.url).host===extensionId),
    'Multiple extension identities found; refusing cross-extension inspection');
  const {sessionId}=await c.send('Target.attachToTarget',{targetId:inspected.targetId,flatten:true});
  let inspectedRows;
  try{
    await c.send('Runtime.enable',{},sessionId);
    // Export only the selected Runs and their original records.
    const expression='(async()=>{const wanted='+JSON.stringify(diagnostic?.runIds??null)+';'+
      'const assetPaths='+JSON.stringify(assets)+';'+
      'const buildAssets=await Promise.all(assetPaths.map(async p=>{const r=await fetch(chrome.runtime.getURL(p),{cache:"no-store"});if(!r.ok)throw Error("Chrome build asset unavailable: "+p);const bytes=await r.arrayBuffer();const hash=await crypto.subtle.digest("SHA-256",bytes);return {path:p,sha256:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("")}}));'+
      'if(!(await indexedDB.databases()).some(d=>d.name==="opendesk-browser"))throw Error("Original DB missing");'+
      'const db=await new Promise((ok,no)=>{const q=indexedDB.open("opendesk-browser");'+
        'q.onupgradeneeded=()=>{q.transaction.abort();no(Error("Original DB missing"))};'+
        'q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});'+
      'try{const names=wanted?["runs","results","commandJournal"]:["frameworkKV","commandJournal"],'+
        'tx=db.transaction(names,"readonly");'+
      'const get=(n,key)=>new Promise((ok,no)=>{const store=tx.objectStore(n),'+
        'q=key===undefined?store.getAll():store.get(key);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});'+
      'if(wanted){'+
        'const runs=(await Promise.all(wanted.map(id=>get("runs",id)))).filter(r=>r?.tag==="controller-run");'+
        'const [journal,results]=await Promise.all([get("commandJournal"),Promise.all(runs.map(r=>get("results",r.resultId)))]);'+
        'return {assets:buildAssets,runs,results:results.filter(Boolean),journal:journal.filter(x=>x&&wanted.includes(x.runId)&&'+
          '["controller-operation","controller-navigation","controller-retirement"].includes(x.tag))};}'+
      'const [kv,journal]=await Promise.all(names.map(n=>get(n)));'+
      'const config=kv.find(x=>x?.providerId&&Array.isArray(x.tasks));'+
      'return {assets:buildAssets,'+
      'cloud:{providerId:config?.providerId,executorId:config?.executorId,grantId:config?.grantId,'+
        'enabled:config?.enabled===true,approved:(config?.tasks||[]).map(x=>({taskId:x.taskId,'+
        'version:x.version,manifestHash:x.manifestHash,sourceHash:x.contentHash,resultAllowed:x.resultAllowed,'+
        'installationId:x.installationId,generation:x.generation}))},'+
      'installed:kv.filter(x=>x?.tag==="task-installed-v1").map(x=>({taskId:x.taskId,version:x.version,'+
        'manifestHash:x.manifestHash,enabled:x.enabled,installationId:x.authorization?.installationId,'+
        'generation:x.authorization?.generation})),'+
      'available:kv.filter(x=>x?.tag==="task-candidate-v1"&&x.stage==="available").map(x=>({'+
        'taskId:x.package?.manifest?.taskId,version:x.package?.manifest?.version,'+
        'manifestHash:x.package?.manifestHash,sourceHash:x.verification?.sourceHash,'+
        'nativeReceiptCount:x.verification?.nativeReceiptCount})),'+
      'hosts:journal.filter(x=>x?.tag==="host"&&x.active===true&&!x.revoked&&'+
        'x.hostUrl===chrome.runtime.getURL("cloud-control/runner.html")).map(x=>({'+
        'documentId:x.hostDocumentId,registrationId:x.registrationId}))};'+
      '}finally{db.close()}})()';
    inspectedRows=await evaluate(c,expression,sessionId);
  }finally{await c.send('Target.detachFromTarget',{sessionId}).catch(()=>{});}
  const contextEvidence=await readNativeContexts(c,targets,extensionId);
  return {extensionId,...inspectedRows,contexts:contextEvidence.contexts,
    contextProof:contextEvidence.proof};
}
function nativeContexts(info){
  const origin='chrome-extension://'+info.extensionId+'/';
  return {offscreen:info.contexts.filter(x=>x.type==='OFFSCREEN_DOCUMENT'&&x.url===origin+'cloud-control/runner.html'),
    panel:info.contexts.filter(x=>x.type==='SIDE_PANEL'&&x.url?.startsWith(origin+'sidepanel.html'))};
}
async function panelReadiness(c,info){
  const panels=nativeContexts(info).panel;
  assert.equal(panels.length,1,'Side Panel must be open for a read-only permission check');
  const targets=(await c.send('Target.getTargets')).targetInfos.filter(t=>
    ['page','other'].includes(t.type)&&panels.some(p=>p.url===t.url));
  assert.equal(targets.length,1,'Real Side Panel CDP context missing for permission inspection');
  const {sessionId}=await c.send('Target.attachToTarget',
    {targetId:targets[0].targetId,flatten:true});
  try{
    await c.send('Runtime.enable',{},sessionId);
    // chrome.permissions and chrome.userScripts are unavailable in Offscreen
    // documents (which support chrome.runtime only). Inspect the existing,
    // user-opened Side Panel, with no preference changes or Task execution.
    return await evaluate(c,`(async()=>{
      const sitePermissionGranted=await chrome.permissions.contains({
        origins:["http://127.0.0.1:43111/*"]});
      let userScriptsAvailable=false;
      try{
        if(typeof chrome.userScripts?.getScripts==="function"){
          await chrome.userScripts.getScripts();
          userScriptsAvailable=true;
        }
      }catch{}
      return {sitePermissionGranted,userScriptsAvailable};
    })()`,sessionId);
  }finally{await c.send('Target.detachFromTarget',{sessionId}).catch(()=>{});}
}
const assetNames=['manifest.json','sw.js','cloud-control/runner.html'];
const t20Blocked=()=>Object.assign(Error(
  'Automatic submission requires original business Run, station, and receipt capture for both Task pins'),
  {code:'E_T20_MAPPING_UNAVAILABLE'});
function localChromeEndpoint(){
  const cdp=new URL(process.env.OPENDESK_CLOUD_NATIVE_CDP);
  assert(cdp.protocol==='ws:'&&cdp.hostname==='127.0.0.1'&&
    cdp.pathname.startsWith('/devtools/browser/')&&!cdp.username&&!cdp.password,'Explicit local Chrome browser CDP required');
  return cdp.href;
}
async function verifyBuildAssets(original,buildDir){
  assert.deepEqual(original.assets.map(asset=>asset.path),assetNames);
  for(const asset of original.assets){
    const localHash=createHash('sha256').update(await readFile(path.join(buildDir,asset.path))).digest('hex');
    assert.equal(asset.sha256,localHash,'Loaded Chrome asset differs from verified build: '+asset.path);
  }
}
async function readOnlyT20(filename){
  const input=await readT20Inputs(filename);
  const c=await connect(localChromeEndpoint());
  try{
    const chrome=await c.send('Browser.getVersion');
    const original=await snapshot(c,assetNames,{extensionId:input.extensionId,
      runIds:input.pairs.map(pair=>pair.runId)});
    await verifyBuildAssets(original,input.buildDir);
    const documents=verifyT20Diagnostic({...input,...original});
    return {status:'T20_READ_ONLY_MAPPING_VERIFIED',extensionId:original.extensionId,
      chrome,assets:original.assets,contextProof:original.contextProof,documents};
  }finally{c.close();}
}
async function readOnlyBusinessTask(filename,{fixedForm}){
  const {extensionId,runId,buildDir,stationDir,taskPackage,observationFile,documentInstance}=JSON.parse(await readFile(filename,'utf8'));
  assert(/^[a-p]{32}$/.test(extensionId)&&typeof runId==='string'&&
    [buildDir,stationDir,taskPackage,...(fixedForm?[observationFile]:[])].every(value=>typeof value==='string'&&value),
  'Specify extensionId, runId, buildDir, stationDir, taskPackage and, for fixed form, observationFile');
  const relative=file=>path.resolve(path.dirname(filename),file);
  const c=await connect(localChromeEndpoint());
  try{
    const chrome=await c.send('Browser.getVersion');
    const original=await snapshot(c,assetNames,{extensionId,runIds:[runId]});
    await verifyBuildAssets(original,relative(buildDir));
    const run=original.runs.find(row=>row.runId===runId);
    const result=original.results.find(row=>row.resultId===run?.resultId);
    const input={station:relative(stationDir),taskPackage:relative(taskPackage),run,result,journal:original.journal};
    const context={extensionId,chrome,assets:original.assets,contextProof:original.contextProof};
    if(!fixedForm)return {status:'T20_SEARCH_DOCUMENTS_VERIFIED',...context,search:await verifyT20Search(input)};
    const observation=JSON.parse(await readFile(relative(observationFile),'utf8'));
    assert.deepEqual(observation.assets,original.assets,'Native observation build differs from the original Run inspection');
    return {status:'T20_FIXED_FORM_DOCUMENT_VERIFIED',...context,
      document:await verifyT20FixedForm({...input,observation,extensionId,documentInstance})};
  }finally{c.close();}
}
async function observeFixedForm(filename){
  const {extensionId,buildDir,observationFile}=JSON.parse(await readFile(filename,'utf8'));
  assert(/^[a-p]{32}$/.test(extensionId)&&[buildDir,observationFile].every(value=>typeof value==='string'&&value),
    'Specify extensionId, buildDir and observationFile');
  const relative=file=>path.resolve(path.dirname(filename),file);
  const output=relative(observationFile);
  await stat(output).then(()=>assert.fail('Use a new native observation file'),error=>{
    if(error.code!=='ENOENT')throw error;
  });
  const c=await connect(localChromeEndpoint());
  try{
    const original=await snapshot(c,assetNames);
    assert.equal(original.extensionId,extensionId,'Unexpected native extension');
    await verifyBuildAssets(original,relative(buildDir));
    const panels=nativeContexts(original).panel;
    assert.equal(panels.length,1,'Exactly one native Side Panel must remain open');
    const targets=(await c.send('Target.getTargets')).targetInfos.filter(target=>
      ['page','other'].includes(target.type)&&target.url===panels[0].url);
    assert.equal(targets.length,1,'Native Side Panel target unavailable');
    const {sessionId}=await c.send('Target.attachToTarget',{targetId:targets[0].targetId,flatten:true});
    const observer=await armNativeFormObservation(c,sessionId,extensionId);
    const input=createInterface({input:process.stdin});
    let confirmed=false,observation;
    try{
      console.log(JSON.stringify({status:'T20_FIXED_FORM_OBSERVING',extensionId}));
      for await(const command of input){
        if(command.trim()==='finish'){confirmed=true;break;}
      }
    }finally{
      input.close();
      observation=await observer.finish();
    }
    assert(confirmed,'Send finish on stdin to save a completed observation window');
    const final=await snapshot(c,assetNames);
    assert.deepEqual(final.assets,original.assets,'Loaded build changed during native observation');
    assert.equal(nativeContexts(final).panel[0]?.documentId,observation.panelDocumentId,
      'Side Panel document changed during native observation');
    await writeFile(output,JSON.stringify({...observation,assets:original.assets},null,2)+'\n',{flag:'wx',mode:0o600});
    return {status:'T20_FIXED_FORM_OBSERVED',observationFile:output,documents:observation.reads.length};
  }finally{c.close();}
}
async function main(){
  const mode=process.argv[2]??null;
  const preflightOnly=mode==='--preflight'||mode==='--smoke-preflight';
  const smokeOnly=mode==='--smoke'||mode==='--smoke-preflight';
  assert(mode===null||preflightOnly||smokeOnly,
    'Only --preflight, --smoke-preflight and --smoke are supported');
  const report={status:'RUNNING',stage:'config',startedAt:new Date().toISOString(),
    gitSha:process.env.GITHUB_SHA||null,evidenceDirectory:OUT,
    mode:DEFAULT_NATIVE_PHASE,steps:[],nativeEvidence:[]};
  let c,evidenceWritable=true;
  const reportFile=path.join(OUT,'native-double-task-report.json');
  // Hard wall-clock stop for this owned Node verifier only. No Chrome,
  // Provider, profile, or unrelated process is terminated by this watchdog.
  const wallClockMs=60000;
  const watchdog=setTimeout(()=>{
    report.status='BLOCKED';
    report.error={code:'E_NATIVE_WALL_CLOCK',stage:report.stage,
      message:'Native verifier exceeded its wall-clock budget without proven completion'};
    report.completedAt=new Date().toISOString();
    console.error('NATIVE_VERIFIER_TIMEOUT '+JSON.stringify(report.error));
    void writeFile(reportFile,JSON.stringify(report,null,2)+'\n',
      {flag:'wx'}).finally(()=>process.exit(124));
  },wallClockMs);
  await mkdir(OUT,{recursive:true});
  try{
    // Reusing an evidence directory must fail BEFORE any external submission.
    try{
      await stat(reportFile);
      evidenceWritable=false;
      throw Object.assign(Error('Evidence report exists; use a fresh phase directory: '+reportFile),
        {code:'E_EVIDENCE_EXISTS'});
    }catch(error){if(error.code!=='ENOENT')throw error;}
    const [nodeMajor,nodeMinor]=process.versions.node.split('.').map(Number);
    assert(nodeMajor>22||(nodeMajor===22&&nodeMinor>=12),
      'Node >=22.12.0 is required before native verification');
    const endpoint=localChromeEndpoint();
    const provider=new URL(process.env.OPENDESK_CLOUD_NATIVE_HTTPS);
    assert(provider.protocol==='https:'&&provider.pathname==='/'&&
      !provider.username&&!provider.password&&!provider.search&&!provider.hash,'Real HTTPS Provider required');
    const token=await privateFile('OPENDESK_CLOUD_NATIVE_TOKEN_FILE');
    assert(/^[a-f0-9]{64}$/.test(token));
    const admin=JSON.parse(await privateFile('OPENDESK_CLOUD_NATIVE_ADMIN_FILE')).adminToken;
    assert(/^[a-f0-9]{64}$/.test(admin));
    const adminPort=Number(process.env.OPENDESK_CLOUD_NATIVE_ADMIN_PORT||43112);
    assert(Number.isInteger(adminPort)&&adminPort>0&&adminPort<=65535);
    const adminURL='http://127.0.0.1:'+adminPort+'/';
    const tasks=[await task('examples/tasks/form-fill.v1.opendesk-task.json')];
    if(!smokeOnly){
      tasks.push(await task('examples/tasks/modern-search.v1.opendesk-task.json'));
      assert.notEqual(tasks[0].taskId,tasks[1].taskId);
    }
    if(!preflightOnly){report.stage='t20-document-mapping';throw t20Blocked();}
    // All reads below are side-effect free: never submit a Provider Job,
    // claim a Task, alter Chrome preferences, or create an Offscreen document.
    report.stage='chrome';
    const buildDir=process.env.OPENDESK_CLOUD_NATIVE_BUILD_DIR;
    assert(buildDir&&path.isAbsolute(buildDir),
      'OPENDESK_CLOUD_NATIVE_BUILD_DIR must name the absolute verified Chrome extension build');
    c=await connect(endpoint);
    report.chrome=await c.send('Browser.getVersion');
    let before=await until(async()=>{
      const native=await snapshot(c);
      return nativeContexts(native).offscreen.length===1?native:null;
    },'Native Offscreen startup',15000);
    report.extensionId=before.extensionId;
    assert.equal(before.cloud.enabled,true,'Cloud not approved/enabled');
    assert.equal(nativeContexts(before).offscreen.length,1,'Offscreen not present');
    if(nativeContexts(before).panel.length!==1)throw Object.assign(
      Error('Real Side Panel must be opened by the user before native acceptance'),
      {code:'HUMAN_ACTION_REQUIRED'});
    before=await until(async()=>{
      const state=await snapshot(c);
      const offscreen=nativeContexts(state).offscreen;
      return offscreen.length===1&&
        state.hosts?.filter(x=>x.documentId===offscreen[0].documentId).length===1?state:null;
    },'Original Offscreen RunHost registered and alive',5000);
    before=await snapshot(c,assetNames);
    assert.equal(before.hosts.filter(x=>
      x.documentId===nativeContexts(before).offscreen[0].documentId).length,1,
      'Offscreen context exists but original RunHost registration is not active');
    await verifyBuildAssets(before,buildDir);
    const permissions=await panelReadiness(c,before);
    if(permissions.sitePermissionGranted!==true)throw Object.assign(
      Error('Chrome site permission is not granted for the 43111 test origin'),
      {code:'HUMAN_ACTION_REQUIRED'});
    if(permissions.userScriptsAvailable!==true)throw Object.assign(
      Error('Chrome Allow User Scripts is not enabled on the extension details page'),
      {code:'HUMAN_ACTION_REQUIRED'});
    report.stage='provider';
    const [registered,providerState,clientScope]=await Promise.all([
      post(adminURL,'admin/tasks',admin),
      post(adminURL,'admin/state',admin),
      post(provider.href,'v1/client-scope',token)
    ]);
    assert.equal(before.cloud.providerId,providerState.providerId,'Browser paired with another Provider');
    assert.equal(clientScope.providerId,providerState.providerId,'External token belongs to another Provider');
    assert.equal(clientScope.executorId,before.cloud.executorId,'External token belongs to another Executor');
    assert.equal(clientScope.grantId,before.cloud.grantId,'External token belongs to an older Cloud grant');
    assert.equal(clientScope.allowResult,true,'External client has no full result read consent');
    if(smokeOnly){
      assert(clientScope.tasks.some(candidate=>Object.entries(tasks[0]).every(
        ([key,value])=>candidate[key]===value)),
      'External client lacks the fixed Smoke Task pin');
    }else{
      assert.deepEqual([...clientScope.tasks].sort((a,b)=>a.taskId.localeCompare(b.taskId)),
        [...tasks].sort((a,b)=>a.taskId.localeCompare(b.taskId)),
        'External client lacks the two exact immutable Task pins');
    }
    const executor=providerState.executors[clientScope.executorId];
    assert.equal(executor?.connected,true,'Provider has no connected browser Executor');
    for(const pin of tasks){
      const installed=before.installed.find(x=>x.enabled&&x.taskId===pin.taskId&&
        x.version===pin.version&&x.manifestHash===pin.manifestHash&&
        x.installationId&&Number.isSafeInteger(x.generation)&&x.generation>0);
      if(!installed)throw Object.assign(Error('Task not installed/enabled: '+pin.taskId),
        {code:'HUMAN_ACTION_REQUIRED'});
      assert(before.available.some(x=>x.taskId===pin.taskId&&x.version===pin.version&&
        x.manifestHash===pin.manifestHash&&x.sourceHash===pin.sourceHash&&
        x.nativeReceiptCount>0),'Task lacks native Controller verification: '+pin.taskId);
      if(!before.cloud.approved.some(x=>x.taskId===pin.taskId&&x.version===pin.version&&
        x.manifestHash===pin.manifestHash&&x.sourceHash===pin.sourceHash&&
        x.installationId===installed.installationId&&x.generation===installed.generation&&
        x.resultAllowed===true))throw Object.assign(
          Error('Task has no matching Cloud approval and result consent: '+pin.taskId),
          {code:'HUMAN_ACTION_REQUIRED'});
      assert(registered.tasks.some(x=>x.taskId===pin.taskId&&x.version===pin.version&&
        x.manifestHash===pin.manifestHash&&x.sourceHash===pin.sourceHash),
        'Provider has not registered immutable Task: '+pin.taskId);
      assert(executor.capabilities?.some(x=>x.taskId===pin.taskId&&
        x.manifestHash===pin.manifestHash&&x.sourceHash===pin.sourceHash),
        'Provider Executor has not advertised immutable Task: '+pin.taskId);
    }
    report.steps.push({stage:'preflight',installed:tasks.length,cloudApproved:tasks.length,
      providerRegistered:tasks.length,clientTaskPins:tasks.length,
      clientResultConsent:true,providerConnected:true,
      sitePermissionGranted:true,userScriptsAvailable:true,verifiedChromeAssets:assetNames,
      sidePanelOpen:true,offscreenPresent:true,originalHostRegistered:true,
      contextProof:before.contextProof});
    report.stage='t20-document-mapping';
    throw t20Blocked();
  }catch(error){
    report.status=preflightOnly&&error.code==='HUMAN_ACTION_REQUIRED'?
      'HUMAN_ACTION_REQUIRED':preflightOnly?'BLOCKED_ENV':'BLOCKED';
    report.error={code:error.code||'E_NATIVE_ACCEPTANCE',
      stage:report.stage,message:String(error.message)};
    process.exitCode=1;
    console.error((preflightOnly?'NATIVE_READINESS_BLOCKED ':'CLOUD_DOUBLE_TASK_E2E_BLOCKED ')+
      JSON.stringify(report.error));
  }finally{
    report.completedAt=new Date().toISOString();
    c?.close();
    try{
      if(evidenceWritable)await writeFile(reportFile,JSON.stringify(report,null,2)+'\n',
        {flag:'wx'});
    }finally{clearTimeout(watchdog);}
  }
}
const t20ReadOnlyModes={'--t20-read-only':readOnlyT20,'--t20-observe-form':observeFixedForm,
  '--t20-fixed-form':filename=>readOnlyBusinessTask(filename,{fixedForm:true}),
  '--t20-search':filename=>readOnlyBusinessTask(filename,{fixedForm:false})};
if(Object.hasOwn(t20ReadOnlyModes,process.argv[2])){
  try{
    assert(process.argv.length===4,'Usage: node tests/cloud-control/native-double-task.mjs '+process.argv[2]+' <spec.json>');
    console.log(JSON.stringify(await t20ReadOnlyModes[process.argv[2]](process.argv[3]),null,2));
  }catch(error){
    console.error(JSON.stringify({status:error.code==='E_T20_MISMATCH'?'T20_MISMATCH':'T20_PENDING',
      code:error.code||'E_T20_READ_ONLY_UNAVAILABLE',message:error.message}));
    process.exitCode=1;
  }
}else await main();
