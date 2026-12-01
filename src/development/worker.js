import {resolveToolSender,isToolSender} from '../environment.js';
import {APP_DOCUMENT_PATH,APP_DOCUMENT_PATHNAME,SIDEPANEL_DOCUMENT_PATH,SIDEPANEL_DOCUMENT_PATHNAME} from '../tool-document-url.js';
import {createDetailMemoryObserver} from './detail-memory-observer.js';
const protocol='opendesk.development.v1';
const baselineKey='opendesk.development.applied.v1';
const unavailable='开发输出暂不可用；保留当前宿主与任务。';
const toolPageFiles=new Set([SIDEPANEL_DOCUMENT_PATH,APP_DOCUMENT_PATH,'ui/tool-shell.js','ui/sidebar-tool-host.js']);
export function developmentRunHostIdle(storage){
  return storage.transaction(['runs','commandJournal'],'readonly',async tx=>{
    const slot=await tx.get('runs','@slot');
    if(slot?.currentRunId||slot?.preview)return false;
    const journal=await tx.all('commandJournal');
    for(const row of journal){
      // A pending review owns its document/session until its bounded approval
      // wait expires or it is explicitly cancelled. Never retire it mid-review.
      if(row.tag==='task-run-preparation'&&row.state==='prepared'&&!row.runId&&
        (!Number.isSafeInteger(row.expiresAt)||Date.now()<row.expiresAt))return false;
      if(!['dispatched','remove-dispatched','effect_unknown','OUTCOME_UNKNOWN','outcome-unknown'].includes(row.state))continue;
      if(row.state!=='effect_unknown'||!['controller-operation','controller-navigation'].includes(row.tag)||
        typeof row.runId!=='string'||row.envelope?.identity?.tag!=='controller-run'||
        row.envelope.identity.runId!==row.runId)return false;
      const run=await tx.get('runs',row.runId);
      if(run?.tag!=='controller-run'||run.runId!==row.runId||
        !['failed','stopped','interrupted'].includes(run.state)||run.workerRetired!==true||
        run.retirementState!=='released'||typeof run.retirementId!=='string'||!run.retirementId)return false;
      const receipt=await tx.get('commandJournal','controller-retirement:'+run.retirementId);
      if(receipt?.tag!=='controller-retirement'||receipt.runId!==run.runId||
        receipt.retirementId!==run.retirementId||receipt.releaseCount!==1)return false;
      // Retirement releases execution resources, not the unknown effect.
      // Preserve the journal and its replay fence across the development reload.
    }
    return true;
  });
}
// Packaged injected code belongs to Chrome's loaded extension version.
// Merely overwriting dist bytes does not re-register existing content scripts.
// Reload the extension only after the RunHost/host-idle fence; never reload the
// business document or replay an in-flight page effect to apply new injection.

export function developmentChanges(previous,next) {
  const changed=Object.keys(next.files).filter(file=>previous.files[file]!==next.files[file]);
  // Catalog/package JSON is read on explicit installation or by the separate
  // local preview handoff. Updating these bytes does not replace loaded code.
  // Retiring the extension here would sever the Native source and live iframe.
  const packageData=file=>file==='official-tools/catalog.json'||file==='official-pages/catalog.json'||
    /^official-tools\/([a-z][a-z0-9-]{1,39})\/\1\.opendesk-tool\.json$/.test(file)||
    /^official-pages\/(opendesk\.[a-z][a-z0-9.-]{1,79})\/\1\.opendesk-page\.json$/.test(file);
  return {changed,css:changed.includes('ui/tool-shell.css'),page:changed.some(file=>toolPageFiles.has(file)),
    extension:changed.some(file=>!packageData(file)&&file!=='ui/tool-shell.css'&&!toolPageFiles.has(file))};
}
export function createDevelopmentWorker(api=globalThis.chrome,{fetch:read=globalThis.fetch,intervalMs=1000,retryDelayMs=5000}={}) {
  const ports=new Map();let held=false,applied,restored=false,timer,checking=false,checkIdle,lastReason,nativePending=0,reloading=false,retryAfter=0;
  const isToolPageContext=context=>{
    try{
      const url=new URL(context.documentUrl);
      return url.protocol==='chrome-extension:'&&url.host===api.runtime.id&&context.frameId===0&&
        [SIDEPANEL_DOCUMENT_PATHNAME,APP_DOCUMENT_PATHNAME].includes(url.pathname);
    }catch{return false;}
  };
  const detailObservation=createDetailMemoryObserver({storage:api.storage,publish:observation=>{
    for(const {port} of ports.values())try{port.postMessage({type:'detail-memory-observation',observation});}catch{}
  }});
  let pageBootstrapVersion=0;
  const saveBaseline=value=>api.storage.session.set({[baselineKey]:value});
  async function remember(value){await saveBaseline(value);applied=value;}
  async function connect(port){
    if(port.name!==protocol)return;
    let disconnected=false;port.onDisconnect.addListener(()=>{disconnected=true;});
    let sender;try{sender=await resolveToolSender(api,port.sender);}catch{return port.disconnect();}
    if(disconnected)return;
    if(!isToolSender(api,sender))return port.disconnect();
    const previous=ports.get(sender.documentId);if(previous)previous.ready=false;
    const row={port,documentId:sender.documentId,ready:false,token:null};ports.set(row.documentId,row);
    port.onMessage.addListener(message=>{if(message.type==='ready'&&message.token===row.token)row.ready=message.ready===true;});
    port.onDisconnect.addListener(()=>{row.ready=false;if(ports.get(row.documentId)===row)ports.delete(row.documentId);});
    port.postMessage({type:'connected',documentId:row.documentId,revision:applied?.revision ?? null});
    port.postMessage({type:'detail-memory-observation',observation:detailObservation.snapshot()});
    void detailObservation.read();
    if(lastReason)port.postMessage({type:'waiting',reason:lastReason});
  }
  api.runtime.onConnect.addListener(connect);
  const send=(type,details={})=>{for(const {port} of ports.values())try{port.postMessage({type,...details});}catch{}};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function waiting(reason){if(lastReason!==reason){console.info('[OpenDesk dev] '+reason);lastReason=reason;send('waiting',{reason});}}
  async function readUpdate(){
    const response=await read(api.runtime.getURL('development-update.json')+'?t='+Date.now(),{cache:'no-store'});
    if(!response.ok)throw Error('Development output unavailable');
    const value=await response.json();
    if(value.protocol!==protocol||!/^[a-f0-9]{64}$/.test(value.revision)||!value.files||typeof value.files!=='object')throw Error('Invalid development update');
    return value;
  }
  async function tick(){
    if(checking||reloading)return;checking=true;let token,preparedRevision;
    try {
      if(!restored){applied=(await api.storage.session.get(baselineKey))[baselineKey];restored=true;}
      const next=await readUpdate();if(lastReason===unavailable){lastReason=null;send('connected',{revision:applied?.revision ?? null});}
      if(!applied){await remember(next);send('revision',{revision:next.revision});return;}
      if(next.revision===applied.revision)return;
      const changes=developmentChanges(applied,next);
      if(changes.css){send('css',{hash:next.files['ui/tool-shell.css']});await remember({...applied,files:{...applied.files,'ui/tool-shell.css':next.files['ui/tool-shell.css']}});}
      if(!changes.page&&!changes.extension){await remember(next);send('revision',{revision:next.revision});return;}
      if(Date.now()<retryAfter)return;
      if(!await checkIdle()){waiting('源码已编译；任务、原生请求或未知结果仍未释放，自动刷新已延后。');return;}
      held=true;
      const pageVersion=pageBootstrapVersion;
      const interrupted=()=>{
        if(pageBootstrapVersion===pageVersion)return false;
        waiting('网页增强正在启动；开发更新将稍后重试。');return true;
      };
      // Freeze new interactive operations, then re-read authority. Chrome's
      // automatic Page boot can still arrive and interrupt this attempt.
      if(!await checkIdle())return;
      const contexts=await api.runtime.getContexts({});
      if(interrupted())return;
      const tools=contexts.filter(isToolPageContext);
      if(tools.some(context=>!ports.has(context.documentId))){waiting('等待全部工具页连接开发服务；没有响应的宿主不会被自动关闭。');return;}
      const rows=[...ports.values()];token=crypto.randomUUID();preparedRevision=next.revision;
      for(const row of rows){row.ready=null;row.token=token;row.port.postMessage({type:'prepare',token});}
      // A negative vote is final for this attempt. Release ready documents
      // immediately instead of holding their UI until the missing-ACK timeout.
      for(let i=0;i<30&&pageBootstrapVersion===pageVersion&&rows.some(row=>row.ready===null)&&!rows.some(row=>row.ready===false);i++)await wait(50);
      if(interrupted())return;
      if(rows.some(row=>!row.ready)||!await checkIdle()){waiting('等待任务结束和草稿成功保存；源码更新已保留。');return;}
      // A new host opened during acknowledgement must also participate.
      const current=await api.runtime.getContexts({});
      if(current.some(context=>isToolPageContext(context)&&!rows.some(row=>row.documentId===context.documentId)))return;
      if(rows.some(row=>ports.get(row.documentId)!==row||!row.ready||row.token!==token))return;
      if(interrupted())return;
      if(changes.extension){
        // Chrome can start a Page while the session write is pending. Stage
        // the baseline, then check the Page fence in the same turn as reload.
        await saveBaseline(next);
        if(interrupted()){
          await saveBaseline(applied);return;
        }
        console.info('[OpenDesk dev] Safe extension reload',changes.changed,next.revision);
        // This changes Chrome's loaded classic script bytes for FUTURE pages.
        // Existing business pages require a user-initiated normal refresh.
        send('waiting',{reason:'扩展固定脚本已更新；安全重载扩展后，请自行刷新需要新 SDK 的原网页（不自动重复业务操作）。'});
        api.runtime.reload();reloading=true;applied=next;return;
      }
      console.info('[OpenDesk dev] Safe tool page reload',changes.changed,next.revision);
      for(const row of rows)row.port.postMessage({type:'reload-page',token});
      // A reconnect is not retirement. Keep admissions frozen until Chrome
      // confirms that the old document identities disappeared.
      let retired=false;
      for(let i=0;i<40;i++){
        const live=await api.runtime.getContexts({});
        retired=!rows.some(row=>live.some(context=>context.documentId===row.documentId));
        if(retired)break;await wait(50);
      }
      if(!retired)return;
      await remember(next);lastReason=null;
      send('revision',{revision:next.revision});
    }catch(error){waiting(unavailable);console.debug('[OpenDesk dev]',error);}
    finally{
      if(!reloading){
        held=false;
        if(token){
          // A missing vote can consume more than one poll interval. Give released
          // documents usable time before freezing them for another full attempt.
          // The retry still obtains new votes and rechecks every idle fence.
          if(applied?.revision!==preparedRevision)retryAfter=Date.now()+retryDelayMs;
          send('abort',{token});
        }
      }
      checking=false;
    }
  }
  return {runHostIdle:developmentRunHostIdle,get held(){return held;},get appliedRevision(){return applied?.revision;},
    get nativePending(){return nativePending;},nativeStarted(){nativePending++;return ()=>nativePending--;},
    tryStartPageBootstrap(){if(reloading)return false;pageBootstrapVersion++;return true;},
    start(canReload){checkIdle=canReload;tick();timer=setInterval(tick,intervalMs);},
    dispose(){clearInterval(timer);detailObservation.dispose();api.runtime.onConnect.removeListener(connect);for(const {port} of ports.values())port.disconnect();ports.clear();}};
}
