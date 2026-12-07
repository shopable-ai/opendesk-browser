import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {decodeValue as decodeControlValue} from '../../src/framework/control/value.js';
import {decodeValue} from '../../src/platform/page-port/codec.js';
import {verifyTaskPackage} from '../../src/platform/tasks/contract.js';
import {readFixedDemoTaskPackage,taskPin} from '../../examples/cloud-control/mac24dev-demo/task-package.mjs';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const descriptor={kind:'css',value:'script[data-opendesk-proof]'};
const markerRead={action:'getAttribute',name:'data-opendesk-proof'};
const formURL='http://127.0.0.1:43111/demo-form.html';
const searchOrigin=new URL(formURL).origin;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const jsonl=async file=>(await readFile(file,'utf8')).trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));
function requireEvidence(value,message,code='E_T20_MAPPING_MISSING'){
  if(!value)throw Object.assign(Error(message),{code});
}
function match(value,message){requireEvidence(value,message,'E_T20_MISMATCH');}
function single(rows,message){
  requireEvidence(rows.length,message);
  match(rows.length===1,message+' (ambiguous)');
  return rows[0];
}
function validatePairs(pairs){
  match(Array.isArray(pairs)&&pairs.length===2&&pairs.every(p=>p&&uuid.test(p.runId)&&uuid.test(p.documentInstance))&&
    new Set(pairs.map(p=>p.runId)).size===2&&new Set(pairs.map(p=>p.documentInstance)).size===2,
  'Two distinct diagnostic Run IDs and site document instances are required');
}

async function readSiteDocument(station,session,metadata,documentInstance){
  const doc=single(metadata.filter(row=>row.documentInstance===documentInstance),'Original site document missing');
  match(doc.sessionId===session.sessionId&&doc.url===session.url&&doc.method==='GET'&&
    doc.observerSha256===session.observerSha256,'Site document fell outside the passive session');
  const html=await readFile(path.join(station,'documents',documentInstance+'.html'));
  const markers=[...html.toString('utf8').matchAll(/<script data-opendesk-proof="([^"]+)">/g)];
  match(hash(html)===doc.htmlSha256&&markers.length===1&&markers[0][1]===documentInstance,
    'Saved site document bytes or marker differ from the served record');
  return doc;
}

// Spec paths are relative to the spec file. The site directory is the existing
// passive-form-proof session and taskPackage is the reviewed diagnostic package.
export async function readT20Inputs(filename){
  const {extensionId,buildDir,stationDir,taskPackage,pairs}=await json(filename);
  validatePairs(pairs);
  match(/^[a-p]{32}$/.test(extensionId)&&[buildDir,stationDir,taskPackage].every(p=>typeof p==='string'&&p),
    'Specify extensionId, buildDir, stationDir and taskPackage');
  const resolve=file=>path.resolve(path.dirname(filename),file);
  const station=resolve(stationDir);
  const [session,pkg,source,metadata,events]=await Promise.all([
    json(path.join(station,'session.json')),json(resolve(taskPackage)).then(verifyTaskPackage),
    readFile(new URL('./native-t20-diagnostic.js',import.meta.url),'utf8'),
    jsonl(path.join(station,'documents.jsonl')),jsonl(path.join(station,'events.jsonl'))
  ]);
  const url=new URL(session.url);
  match(url.protocol==='http:'&&url.hostname==='127.0.0.1'&&url.href===url.origin+'/demo-form.html'&&
    uuid.test(session.sessionId)&&pkg.sourceUtf8===source&&
    isDeepStrictEqual(pkg.manifest.siteOrigins,[url.origin])&&
    isDeepStrictEqual(pkg.manifest.permissions,['page.automation'])&&
    Object.keys(pkg.manifest.paramsSchema.properties).length===0,
  'Expected the exact read-only Task package with only the passive fixture Origin and page.automation');
  const documents=await Promise.all(pairs.map(async ({documentInstance})=>{
    const doc=await readSiteDocument(station,session,metadata,documentInstance);
    const ready=single(events.filter(row=>row.documentInstance===documentInstance),'Original site event missing');
    match(ready.sessionId===session.sessionId&&ready.url===doc.url&&ready.eventSeq===1&&
      ready.type==='ready'&&ready.firstIsReady===true&&ready.sequenceContinuous===true&&
      ready.done===null&&ready.name===''&&Number.isSafeInteger(ready.receiveSeq)&&ready.receiveSeq>0,
    'Expected only the original ready event and zero site actions');
    return {...doc,eventSeq:ready.eventSeq,receiveSeq:ready.receiveSeq};
  }));
  return {extensionId,buildDir:resolve(buildDir),pairs,documents,
    pin:{taskId:pkg.manifest.taskId,version:pkg.manifest.version,manifestHash:pkg.manifestHash,
      sourceHash:pkg.manifest.program.sourceHash,revision:pkg.manifest.program.revision}};
}

function decode(decoder,wire){
  requireEvidence(wire!==undefined,'Original result wire is missing');
  try{return decoder(wire);}catch{match(false,'Malformed original result wire');}
}

export async function verifyT20FixedForm({station,taskPackage,observation,extensionId,documentInstance,run,result,journal}){
  const pkg=await readFixedDemoTaskPackage(taskPackage);
  const pin=taskPin(pkg);
  const target=run?.target;
  requireEvidence(target?.documentId&&Number.isSafeInteger(target.tabId)&&run.browserSessionIncarnation,
    'Original fixed form target missing');
  requireEvidence(documentInstance,'Expected fixed form site document missing');
  match(typeof documentInstance==='string'&&uuid.test(documentInstance),'Invalid fixed form site document');
  requireEvidence(observation?.panelDocumentId&&Array.isArray(observation.reads)&&observation.reads.length,
    'Live native Side Panel observation missing');
  match(observation.extensionId===extensionId&&target.frameId===0&&target.url===formURL&&
    target.allowedOrigin===new URL(formURL).origin&&target.documentId!==run.hostDocumentId&&
    target.documentId!==observation.panelDocumentId&&target.browserSessionIncarnation===run.browserSessionIncarnation,
  'Fixed form page ownership differs');
  const read=single(observation.reads.filter(row=>row.target.tabId===target.tabId&&
    row.target.documentId===target.documentId),'Original native document read missing');
  const matchesFrame=frame=>frame?.frameId===0&&frame.documentId===target.documentId&&
    frame.url===formURL&&frame.documentLifecycle==='active'&&!frame.errorOccurred;
  const [instance]=read.receipt?.result?.markers??[];
  match(read.target.frameId===0&&read.target.url===formURL&&matchesFrame(read.before)&&matchesFrame(read.after)&&
    read.receipt?.frameId===0&&read.receipt.documentId===target.documentId&&read.receipt.result?.url===formURL&&
    read.receipt.result.markers.length===1&&uuid.test(instance),'Fixed form native read or marker differs');
  match(instance===documentInstance,'Fixed form site document differs from the exact native document read');

  const [session,metadata,events]=await Promise.all([json(path.join(station,'session.json')),
    jsonl(path.join(station,'documents.jsonl')),jsonl(path.join(station,'events.jsonl'))]);
  match(uuid.test(session.sessionId)&&session.url===formURL&&isDeepStrictEqual(session.task,pin),
    'Passive fixture belongs to another session or Task package');
  const doc=await readSiteDocument(station,session,metadata,instance);
  const rows=events.filter(row=>row.documentInstance===instance);
  requireEvidence(rows.length,'Original fixed form site events missing');
  const params=decode(decodeValue,run.paramsWire);
  const [ready,submit,done]=rows;
  match(typeof params?.name==='string'&&rows.length===3&&ready.type==='ready'&&submit.type==='submit'&&
    done.type==='done'&&rows.every((row,index)=>row.sessionId===doc.sessionId&&row.url===doc.url&&
      row.eventSeq===index+1&&row.sequenceContinuous&&row.firstIsReady&&Number.isSafeInteger(row.receiveSeq)&&
      row.receiveSeq>(rows[index-1]?.receiveSeq??0))&&ready.name===''&&ready.done===null&&
    submit.name===params.name&&submit.done===null&&done.name===params.name&&done.done==='已提交：'+params.name.trim(),
  'Fixed form site event sequence or effect differs');

  const install=run.installedTaskAuthorization;
  requireEvidence(result?.outcome?.valueWire&&install?.authorization?.installationId,'Original Result or installation missing');
  // The Installer stores a versioned, immutable script at revision 1.
  // The package's publishing revision is bound by its manifest hash.
  match(run.tag==='controller-run'&&run.state==='completed'&&run.workerRetired===true&&run.retirementState==='released'&&
    install.taskId===pin.taskId&&install.version===pin.version&&install.manifestHash===pin.manifestHash&&
    Number.isSafeInteger(install.authorization.generation)&&install.authorization.generation>0&&
    run.contentHash===pin.sourceHash&&run.revision?.sourceHash===pin.sourceHash&&
    run.revision.revision===1&&result.tag==='controller-result'&&
    result.runId===run.runId&&result.resultId===run.resultId&&result.namespace===run.namespace&&
    result.state==='completed'&&result.outcome.ok===true&&isDeepStrictEqual(result.revision,run.revision)&&
    isDeepStrictEqual(decode(decodeValue,result.outcome.valueWire),{ok:true,url:formURL}),
  'Run/Result or installed fixed form pin differs');

  const operations=journal.filter(row=>row.runId===run.runId&&row.tag==='controller-operation');
  const callback=single(operations.filter(row=>{
    const operation=row.envelope?.operation;
    return operation?.kind==='packaged'&&operation.method==='locatorRead'&&
      isDeepStrictEqual(decode(decodeControlValue,operation.args),
        [{kind:'css',value:'#done'},{action:'textContent'}]);
  }),'Fixed form native readback operation missing');
  const nativeReceipts=callback.nativeReceipts??[];
  const requestId=callback.envelope.requestId;
  const driverRead=single(nativeReceipts.filter(native=>native.requestId===requestId&&
    native.stage==='tabs.sendMessage'&&native.receipt?.requestId===requestId),'Native fixed form callback missing');
  const observedFrames=nativeReceipts.filter(native=>native.requestId===requestId&&
    native.stage==='webNavigation.getAllFrames');
  requireEvidence(observedFrames.length>=2,'Native fixed form frame observations missing');
  const retired=single(journal.filter(row=>row.runId===run.runId&&row.tag==='controller-retirement'),
    'Original fixed form slot release missing');
  match(callback.state==='durable'&&callback.submissionCount===1&&isDeepStrictEqual(callback.envelope.target,target)&&
    isDeepStrictEqual(callback.envelope.identity,{...run.identity,target})&&
    isDeepStrictEqual(callback.envelope.revision,run.revision)&&
    nativeReceipts.indexOf(observedFrames[0])<nativeReceipts.indexOf(driverRead)&&
    nativeReceipts.indexOf(observedFrames.at(-1))>nativeReceipts.indexOf(driverRead)&&
    observedFrames.every(native=>Array.isArray(native.receipt)&&native.receipt.filter(matchesFrame).length===1)&&
    driverRead.receipt.runId===run.runId&&driverRead.receipt.ownerEpoch===run.identity.ownerEpoch&&
    !driverRead.receipt.error&&decode(decodeControlValue,driverRead.receipt.value)===done.done&&
    decode(decodeValue,callback.valueWire)===done.done&&retired.retirementId===run.retirementId&&retired.releaseCount===1,
  'Native readback ownership or slot release differs');
  return {runId:run.runId,resultId:result.resultId,cloudRequestId:run.cloudRequestId??null,...pin,
    installationId:install.authorization.installationId,generation:install.authorization.generation,
    tabId:target.tabId,documentId:target.documentId,documentInstance:instance,sessionId:doc.sessionId,
    htmlSha256:doc.htmlSha256,eventSeq:rows.map(row=>row.eventSeq),receiveSeq:rows.map(row=>row.receiveSeq),
    readbackRequestId:requestId,releaseCount:retired.releaseCount};
}

export async function verifyT20Search({station,taskPackage,run,result,journal}){
  const pkg=await json(taskPackage).then(verifyTaskPackage);
  const pin=taskPin(pkg),install=run?.installedTaskAuthorization;
  requireEvidence(run?.target&&result?.outcome?.valueWire&&install?.authorization?.installationId,
    'Original search Run, Result or installation missing');
  match(pin.taskId==='sample.modern-search'&&pin.version==='1.1.0'&&
    isDeepStrictEqual(pkg.manifest.siteOrigins,[searchOrigin])&&
    run.tag==='controller-run'&&run.state==='completed'&&run.workerRetired===true&&run.retirementState==='released'&&
    install.taskId===pin.taskId&&install.version===pin.version&&install.manifestHash===pin.manifestHash&&
    Number.isSafeInteger(install.authorization.generation)&&install.authorization.generation>0&&
    run.contentHash===pin.sourceHash&&run.revision?.sourceHash===pin.sourceHash&&
    run.revision.revision===pkg.manifest.program.revision&&result.tag==='controller-result'&&
    result.runId===run.runId&&result.resultId===run.resultId&&result.namespace===run.namespace&&
    result.state==='completed'&&result.outcome.ok===true&&isDeepStrictEqual(result.revision,run.revision),
  'Run/Result or installed search pin differs');
  const {testSession,maxPages,targetTitle}=decode(decodeValue,run.paramsWire)??{};
  const outcome=decode(decodeValue,result.outcome.valueWire);
  const paths={found:['start','page-1','page-2','detail'],'no-match':maxPages===1?['start','page-1']:['start','page-1','page-2'],
    'login-required':['start','page-1','login-pending','login']};
  const kinds=paths[outcome?.status];
  match(uuid.test(testSession)&&[1,2].includes(maxPages)&&outcome?.testSession===testSession&&Array.isArray(kinds),
    'Unexpected search completion or session');
  const events=(await jsonl(path.join(station,'search-events.jsonl'))).filter(event=>event.sessionId===testSession);
  requireEvidence(events.length,'Original search station events missing');
  match(isDeepStrictEqual(events.map(event=>event.kind),kinds)&&events.every((event,index)=>{
    const previous=events[index-1];
    return event.sequence===index+1&&new URL(event.url).origin===searchOrigin&&
      event.fromDocumentInstance===(previous?.documentInstance??previous?.fromDocumentInstance??null)&&
      (event.kind==='login-pending' ? event.status===303&&event.documentInstance===null&&event.htmlSha256===null :
        event.status===200&&uuid.test(event.documentInstance));
  }), 'Original search station event sequence differs');

  const documents=events.filter(event=>event.status===200);
  match(isDeepStrictEqual(outcome.documents,documents.map(({kind,url,documentInstance})=>({kind,url,documentInstance})))&&
    new Set(documents.map(doc=>doc.documentInstance)).size===documents.length,'Search result document trail differs');
  const pages=documents.filter(doc=>doc.kind==='page-1'||doc.kind==='page-2');
  const last=documents.at(-1);
  match(outcome.pagesChecked===pages.length&&isDeepStrictEqual(outcome.pages,pages.map((doc,index)=>({
    number:index+1,documentInstance:doc.documentInstance,cardIds:doc.cardIds.map(String)})))&&
    isDeepStrictEqual(last.counts,{search:1,next:events.some(event=>event.action==='next')?1:0,
      detail:outcome.status==='found'?1:0})&&
    (outcome.status!=='found'||outcome.recordId==='202'&&outcome.title===targetTitle?.trim()&&outcome.detailUrl===last.url)&&
    (outcome.status!=='login-required'||outcome.recoveryUrl===last.url),'Search landing, page count or site action count differs');

  const operations=journal.filter(row=>row.runId===run.runId&&row.tag==='controller-operation');
  const markers=operations.filter(row=>{
    const operation=row.envelope?.operation;
    return operation?.kind==='packaged'&&operation.method==='locatorRead'&&
      isDeepStrictEqual(decode(decodeControlValue,operation.args),
        [{kind:'css',value:'#journey-document'},{action:'getAttribute',name:'data-document-instance'}]);
  });
  requireEvidence(markers.length>=documents.length,'Original search marker reads missing');
  match(markers.length===documents.length&&run.browserSessionIncarnation,'Unexpected native search marker reads');
  const verified=await Promise.all(documents.map(async doc=>{
    const html=await readFile(path.join(station,'documents',doc.documentInstance+'.html'));
    const htmlMarkers=[...html.toString('utf8').matchAll(/data-document-instance="([^"]+)"/g)];
    match(hash(html)===doc.htmlSha256&&htmlMarkers.length===1&&htmlMarkers[0][1]===doc.documentInstance,
      'Saved search document bytes or marker differ');
    const row=single(markers.filter(item=>decode(decodeValue,item.valueWire)===doc.documentInstance),
      'Original search document read missing');
    const {target,requestId}=row.envelope;
    const native=row.nativeReceipts??[];
    const callback=single(native.filter(item=>item.stage==='tabs.sendMessage'&&
      item.requestId===requestId&&item.receipt?.requestId===requestId),'Native search document callback missing');
    const frames=native.filter(item=>item.stage==='webNavigation.getAllFrames'&&item.requestId===requestId);
    requireEvidence(frames.length>=2&&target?.documentId,'Native search frame observations missing');
    match(row.state==='durable'&&row.submissionCount===1&&target.tabId===run.target.tabId&&target.frameId===0&&
      target.documentId!==run.hostDocumentId&&target.url===doc.url&&target.allowedOrigin===searchOrigin&&
      target.browserSessionIncarnation===run.browserSessionIncarnation&&
      isDeepStrictEqual(row.envelope.identity,{...run.identity,target})&&isDeepStrictEqual(row.envelope.revision,run.revision)&&
      native.indexOf(frames[0])<native.indexOf(callback)&&native.indexOf(frames.at(-1))>native.indexOf(callback)&&
      frames.every(item=>Array.isArray(item.receipt)&&item.receipt.filter(frame=>frame.frameId===0&&
        frame.documentId===target.documentId&&frame.url===target.url&&!frame.errorOccurred&&
        (!frame.documentLifecycle||frame.documentLifecycle==='active')).length===1)&&
      callback.receipt.runId===run.runId&&callback.receipt.ownerEpoch===run.identity.ownerEpoch&&
      !callback.receipt.error&&decode(decodeControlValue,callback.receipt.value)===doc.documentInstance,
    'Native search observation or document identity differs');
    return {target,documentInstance:doc.documentInstance,sequence:doc.sequence,htmlSha256:doc.htmlSha256,requestId};
  }));
  const navigations=journal.filter(row=>row.runId===run.runId&&row.tag==='controller-navigation');
  requireEvidence(navigations.length>=verified.length-1,'Durable search navigations missing');
  match(navigations.length===verified.length-1&&new Set(verified.map(doc=>doc.target.documentId)).size===verified.length&&
    isDeepStrictEqual(verified.at(-1).target,run.target),'Search document replacements differ');
  for(let index=1;index<verified.length;index++){
    const from=verified[index-1].target,to=verified[index].target;
    const transition=single(navigations.filter(row=>row.envelope?.target?.documentId===from.documentId),
      'Durable navigation from the original search document missing');
    match(transition.state==='durable'&&transition.submissionCount===1&&
      isDeepStrictEqual(transition.targetTransition,{navigationIntentId:transition.envelope.requestId,from,to})&&
      isDeepStrictEqual(transition.reply?.handoff,{from,to}),'Native search navigation ownership differs');
  }
  const retired=single(journal.filter(row=>row.runId===run.runId&&row.tag==='controller-retirement'),
    'Original search slot release missing');
  match(retired.retirementId===run.retirementId&&retired.releaseCount===1,'Search slot release differs');
  return {runId:run.runId,resultId:result.resultId,cloudRequestId:run.cloudRequestId??null,...pin,testSession,
    installationId:install.authorization.installationId,generation:install.authorization.generation,
    status:outcome.status,documents:verified,releaseCount:retired.releaseCount};
}

// Only the trusted driver read receipt binds the server marker to a Chrome
// frame. Run output and offscreen host identity cannot establish that mapping.
export function verifyT20Diagnostic({pairs,documents,pin,runs,results,journal}){
  validatePairs(pairs);
  const verified=pairs.map(({runId,documentInstance})=>{
    const doc=single(documents.filter(row=>row.documentInstance===documentInstance),'Site proof missing');
    const run=single(runs.filter(row=>row.runId===runId),'Original Run missing');
    const result=single(results.filter(row=>row.resultId===run.resultId),'Original Result missing');
    const install=run.installedTaskAuthorization;
    const target=run.target;
    requireEvidence(target?.documentId&&Number.isSafeInteger(target.tabId)&&
      run.browserSessionIncarnation,'Chrome document binding missing');
    match(run.tag==='controller-run'&&run.state==='completed'&&run.workerRetired===true&&
      run.retirementState==='released'&&!run.cloudRequestId&&!run.scheduledFireId&&
      result.tag==='controller-result'&&result.runId===runId&&result.namespace===run.namespace&&
      result.state==='completed'&&result.outcome?.ok===true&&
      install?.taskId===pin.taskId&&install?.version===pin.version&&install?.manifestHash===pin.manifestHash&&
      install.authorization?.installationId&&Number.isSafeInteger(install.authorization.generation)&&
      install.authorization.generation>0&&run.contentHash===pin.sourceHash&&
      run.revision?.sourceHash===pin.sourceHash&&run.revision.revision===pin.revision&&
      isDeepStrictEqual(result.revision,run.revision),'Diagnostic Run/Result or installed Task pin differs');
    match(target.tabId>=0&&target.frameId===0&&target.documentId!==run.hostDocumentId&&
      target.url===doc.url&&target.allowedOrigin===new URL(doc.url).origin&&
      target.browserSessionIncarnation===run.browserSessionIncarnation,'Unexpected diagnostic page target');
    const operations=journal.filter(row=>row.runId===runId&&
      ['controller-operation','controller-navigation'].includes(row.tag));
    const row=single(operations,'Original diagnostic operation missing');
    const retired=single(journal.filter(item=>item.runId===runId&&item.tag==='controller-retirement'),
      'Original slot release record missing');
    const envelope=row.envelope;
    requireEvidence(row.state==='durable'&&envelope?.requestId&&envelope.target?.documentId&&row.reply,
      'Durable document read is missing');
    match(row.tag==='controller-operation'&&row.submissionCount===1&&retired.retirementId===run.retirementId&&
      retired.releaseCount===1&&isDeepStrictEqual(envelope.target,target)&&
      isDeepStrictEqual(envelope.identity,{...run.identity,target})&&envelope.identity.runId===runId&&
      isDeepStrictEqual(envelope.revision,run.revision)&&envelope.operation?.kind==='packaged'&&
      envelope.operation.method==='locatorRead'&&
      isDeepStrictEqual(decode(decodeControlValue,envelope.operation.args),[descriptor,markerRead]),
    'Journal operation, ownership, or slot release differs');
    const receipts=row.nativeReceipts??[];
    const final=single(receipts.filter(item=>item.stage==='result'),'Native read result receipt missing');
    const native=single(receipts.filter(item=>item.stage==='tabs.sendMessage'&&
      item.receipt?.requestId===envelope.requestId),'Native page callback missing');
    const frames=receipts.filter(item=>item.stage==='webNavigation.getAllFrames');
    requireEvidence(frames.length>=2,'Native target observations missing');
    match(receipts.every(item=>item.requestId===envelope.requestId)&&
      receipts.indexOf(frames[0])<receipts.indexOf(native)&&receipts.indexOf(native)<receipts.indexOf(final)&&
      receipts.indexOf(final)<receipts.indexOf(frames.at(-1))&&
      frames.every(item=>Array.isArray(item.receipt)&&item.receipt.filter(frame=>
        frame.frameId===target.frameId&&frame.documentId===target.documentId&&frame.url===target.url&&
        !frame.errorOccurred&&(!frame.documentLifecycle||frame.documentLifecycle==='active')).length===1)&&
      final.receipt?.requestId===envelope.requestId&&!final.receipt.error&&!final.receipt.handoff&&
      native.receipt.runId===runId&&native.receipt.ownerEpoch===envelope.identity.ownerEpoch&&!native.receipt.error&&
      isDeepStrictEqual(final.receipt,row.reply),'Native document observations or read receipt differ');
    const marker=decode(decodeControlValue,final.receipt.value);
    requireEvidence(typeof marker==='string'&&uuid.test(marker),'Trusted document marker missing');
    match(marker===doc.documentInstance&&decode(decodeControlValue,native.receipt.value)===marker&&
      decode(decodeValue,row.valueWire)===marker&&
      decode(decodeValue,result.outcome.valueWire)===marker,'Native read and site document instance differ');
    return {runId,resultId:result.resultId,sourceHash:pin.sourceHash,taskId:pin.taskId,version:pin.version,
      manifestHash:pin.manifestHash,installationId:install.authorization.installationId,
      generation:install.authorization.generation,browserSessionIncarnation:run.browserSessionIncarnation,
      operationRequestId:envelope.requestId,tabId:target.tabId,frameId:target.frameId,
      documentId:target.documentId,documentInstance,sessionId:doc.sessionId,eventSeq:doc.eventSeq,
      receiveSeq:doc.receiveSeq,url:doc.url,htmlSha256:doc.htmlSha256,releaseCount:retired.releaseCount};
  });
  const [a,b]=verified;
  match(a.documentId!==b.documentId&&a.resultId!==b.resultId&&a.operationRequestId!==b.operationRequestId&&
    a.sessionId===b.sessionId&&a.receiveSeq!==b.receiveSeq&&a.htmlSha256!==b.htmlSha256&&
    a.browserSessionIncarnation===b.browserSessionIncarnation&&
    a.installationId===b.installationId&&a.generation===b.generation,
  'Diagnostic documents must be distinct and from the same fixture, Chrome session and installation');
  return verified;
}
