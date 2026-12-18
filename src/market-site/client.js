// Public website: discovery, external review requests and original transaction receipts.
import {vipActivationLanding,vipResumeProof} from './vip-continuation.js';
// Confirmation and installation belong to the trusted extension review.
const $=selector=>document.querySelector(selector);
const protocol='opendesk.market.intent.v1';
const receiverMeta='meta[name="opendesk-id"]';
const receiverSelector='head '+receiverMeta;
const bridgeRequestEvent='opendesk.market.bridge.request.v1';
const bridgeAckEvent='opendesk.market.bridge.ack.v1';
const bridgeResponseEvent='opendesk.market.bridge.response.v1';
const DISCOVERY_ABSENT_TIMEOUT_MS=500;
const DISCOVERY_SETTLE_MS=50;
const action=$('#open-review'),status=$('#handoff-state');
for(const retry of document.querySelectorAll('[data-connection-retry]')){
  retry.addEventListener('click',()=>location.reload());
}
let channel,active=false;
const automaticReads=[];
function allowAutomaticRead(){
  const now=Date.now();while(automaticReads.length&&automaticReads[0]<=now-60000)automaticReads.shift();
  if(automaticReads.length>=24)return false;
  automaticReads.push(now);return true;
}
function problem(code,message){return Object.assign(new Error(message),{code});}
function newIntentId(){
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
  // getRandomValues remains available on HTTP origins without secure-context APIs.
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&0x0f)|0x40;
  bytes[8]=(bytes[8]&0x3f)|0x80;
  const hex=Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
function noReceiver(target){
  let message='未连接到浏览器扩展。请从「安装帮助」打开 Chrome Web Store，在当前 Chrome 个人资料中安装、启用或更新 GrayDove，再次点击安装。';
  if(target.discovery==='runtime-v1')message='当前窗口未连接到 OpenDesk Browser（GrayDove）浏览器扩展。请确认同一个人资料中已加载并启用扩展、允许访问本站后重试。';
  else if(target.mode==='development')message='未连接到 OpenDesk Browser 浏览器扩展（开发版 dist/development）。请在加载并启用该扩展的 Chrome 个人资料中打开市场，再次点击安装。';
  return Object.assign(problem('E_NO_RECEIVER',message),{extensionId:target.extensionId,discovery:target.discovery});
}
function send(message,target=channel){
  return new Promise((resolve,reject)=>{
    if(target.discovery==='runtime-v1'&&message.action!=='PROBE')
      checkMarketReceiver(target,marketReceiverIds());
    const quickInstall=message.action==='INSTALL_BUNDLED_APP'||message.action==='CHECK_BUNDLED_INSTALL';
    let settled=false;
    const settle=(fn,value)=>{
      if(settled)return;
      settled=true;
      clearTimeout(timer);
      cleanupBridge?.();
      fn(value);
    };
    const validateResponse=response=>{
      if(response?.protocol!==protocol)return settle(reject,problem('E_PROTOCOL','OpenDesk 安装协议不兼容，请更新扩展。'));
      if(response.ok!==true)return settle(reject,problem(response.error?.code||'E_HANDOFF',String(response.error?.message||'无法完成交接。').slice(0,400)));
      const linkStatuses={INSTALL_BUNDLED_APP:['INSTALLED','ALREADY_INSTALLED'],
        CHECK_BUNDLED_INSTALL:['INSTALLED','INSTALL_NOT_CONFIRMED','INSTALL_OUTCOME_UNKNOWN'],
        APPLY_APP_CONFIGURATION:['CONFIGURED']}[message.action];
      if(linkStatuses){
        if(linkStatuses.includes(response.status))settle(resolve,response);
        else settle(reject,problem('E_RESPONSE','无法核对链接操作的结果，请在 OpenDesk 中查看。'));
        return;
      }
      const expected={PROBE:'CONNECTED',OPEN_INSTALL_REVIEW:'REVIEW_OPENED',
        GET_INSTALL_STATUS:'INSTALL_STATUS',GET_APP_STATUS:'APP_STATUS'}[message.action];
      const panelRequired=message.action==='OPEN_INSTALL_REVIEW'&&message.subject.kind==='app'&&
        ['PANEL_REQUIRED','REVIEW_PENDING'].includes(response.status);
      const openedApp=message.action==='OPEN_INSTALLED_APP'&&
        ['APP_OPENED','NAVIGATION_PENDING','PANEL_REQUIRED','NAVIGATION_BLOCKED','IDENTITY_CHANGED'].includes(response.status);
      if((response.status!==expected&&!panelRequired&&!openedApp)||(!expected&&!openedApp)||
        (message.action==='GET_INSTALL_STATUS'&&response.intentId!==message.intentId)||
        (message.action==='OPEN_INSTALL_REVIEW'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(response.intentId)))
        return settle(reject,problem('E_RESPONSE','无法核对交接回执，请查看已有审阅页。'));
      if(['GET_INSTALL_STATUS','GET_APP_STATUS'].includes(message.action)&&message.subject.kind==='app'&&
        (!['not-installed','installed','update-available','different-version'].includes(response.currentInstallation)||
         !(response.installedVersion===null||typeof response.installedVersion==='string'&&response.installedVersion.length>0)||
         !(response.enabled===null||typeof response.enabled==='boolean')))
        return settle(reject,problem('E_RESPONSE','无法核对当前安装状态。'));
      if(message.action==='GET_INSTALL_STATUS'&&
        (!['review','installed','cancelled','failed','unknown','installing'].includes(response.installation)||
         !(response.progress===null||typeof response.progress==='string')||
         (message.subject.kind==='app'&&response.handoff!==undefined&&!['panel-required','panel-open'].includes(response.handoff))||
         (response.installation==='installed'&&message.subject.kind==='app'&&response.currentInstallation!=='installed')))
        return settle(reject,problem('E_RESPONSE','无法核对本次安装结果。'));
      settle(resolve,response);
    };
    let cleanupBridge=null;
    const timer=setTimeout(()=>settle(reject,message.action==='PROBE'?problem('E_PROBE_TIMEOUT','未能确认扩展连接，尚未发起安装。请刷新页面重试。'):problem('E_CONNECT_TIMEOUT',quickInstall?
      '浏览器扩展未及时返回回执，请核对原安装结果。':
      '浏览器扩展未及时返回回执。请在 OpenDesk 中核对原操作。')),quickInstall?15000:5000);
    const EventCtor=window?.CustomEvent||globalThis.CustomEvent;
    if(target.discovery==='runtime-v1'&&typeof EventCtor==='function'&&
      typeof window?.dispatchEvent==='function'&&typeof window?.addEventListener==='function'){
      const requestId=newIntentId();
      let acknowledged=false;
      const parseDetail=detail=>{
        if(typeof detail!=='string')return null;
        try{return JSON.parse(detail);}catch{return null;}
      };
      const onAck=event=>{
        const d=parseDetail(event?.detail);
        if(d?.protocol===bridgeAckEvent&&d.requestId===requestId&&d.targetExtensionId===target.extensionId)
          acknowledged=true;
      };
      const onResponse=event=>{
        const d=parseDetail(event?.detail);
        if(d?.protocol!==bridgeResponseEvent||d.requestId!==requestId||d.targetExtensionId!==target.extensionId)return;
        validateResponse(d.response);
      };
      cleanupBridge=()=>{
        window.removeEventListener?.(bridgeAckEvent,onAck);
        window.removeEventListener?.(bridgeResponseEvent,onResponse);
      };
      window.addEventListener(bridgeAckEvent,onAck);
      window.addEventListener(bridgeResponseEvent,onResponse);
      try{
        window.dispatchEvent(new EventCtor(bridgeRequestEvent,{
          detail:JSON.stringify({protocol:bridgeRequestEvent,targetExtensionId:target.extensionId,requestId,message})
        }));
      }catch{}
      if(acknowledged)return;
      cleanupBridge();cleanupBridge=null;
    }
    if(!globalThis.chrome?.runtime?.sendMessage)return settle(reject,noReceiver(target));
    try{chrome.runtime.sendMessage(target.extensionId,message,response=>{
      const browserError=chrome.runtime.lastError;
      if(browserError){
        if(browserError.message==='Could not establish connection. Receiving end does not exist.')return settle(reject,noReceiver(target));
        return settle(reject,problem('E_CONNECT','浏览器扩展连接中断，当前结果无法确认。请核对安装结果或返回同一审阅。'));
      }
      validateResponse(response);
    });}catch{
      settle(reject,problem('E_CONNECT','浏览器扩展通信异常，请在原扩展中核对结果。'));
    }
  });
}
function marketReceiverIds(){
  return new Set([...document.querySelectorAll(receiverSelector)]
    .map(node=>node.content).filter(id=>/^[a-p]{32}$/.test(id)));
}
function hasMarketMarker(){
  const nodes=[
    ...(window.document?.head?.querySelectorAll?.('meta[name="opendesk"]')||[]),
    ...(document.querySelectorAll?.('head meta[name="opendesk"]')||[])
  ];
  if(nodes.some(node=>node.content===protocol))return true;
  return $('meta[name="opendesk"]')?.content===protocol||
    window.document?.head?.querySelector?.('meta[name="opendesk"]')?.content===protocol;
}
function shortExtensionId(id){
  return typeof id==='string'&&id.length>12?id.slice(0,6)+'…'+id.slice(-4):String(id||'');
}
function renderConnectionDiagnostics(details,{extensionId=null,state='idle',ids=marketReceiverIds(),discovery=channel?.discovery}={}){
  if(!details)return;
  const connection=details.querySelector?.('[data-handoff-connection]')||$('#handoff-connection');
  const badge=details.querySelector?.('[data-handoff-badge]')||$('#handoff-badge');
  if(!connection)return;
  if(ids.size>1){
    if(badge){badge.hidden=false;badge.className='badge badge-warn';badge.textContent='● 多扩展冲突 ('+ids.size+')';}
    connection.hidden=false;
    connection.textContent='连接来源：运行后 DOM '+receiverMeta+' 检测到多个冲突扩展 ID（'+[...ids].join('、')+'）。请在当前资料仅启用一份能连接此市场的扩展。';
    details.hidden=false;
    details.open=true;
    return;
  }
  const activeId=extensionId||(ids.size===1?[...ids][0]:null);
  if(activeId&&(discovery==='runtime-v1'||ids.has(activeId))){
    if(badge){
      badge.hidden=false;
      badge.className='badge badge-good';
      badge.textContent=(state==='connected'?'● 已连接 ':'● DOM 已识别 ')+shortExtensionId(activeId);
    }
    connection.hidden=false;
    connection.textContent=(state==='connected'?'已动态连接扩展 ID：':'运行后 DOM 已发现扩展 ID：')+activeId+
      ' · 连接来源：运行后 DOM '+receiverMeta;
    details.hidden=false;
    return;
  }
  if(state==='no-receiver'&&discovery==='runtime-v1'){
    if(badge){badge.hidden=false;badge.className='badge badge-warn';badge.textContent='● 未检测到扩展';}
    connection.hidden=false;
    connection.textContent='连接来源：当前运行后 DOM 中未发现 '+receiverMeta+'。扩展 ID 由运行中的扩展提供。';
    details.hidden=false;
    details.open=true;
    return;
  }
  if(badge){badge.hidden=true;badge.textContent='';}
  connection.hidden=true;
  connection.textContent='';
}
function multipleReceivers(){
  return problem('E_MULTIPLE_RECEIVERS','检测到多份可连接此市场的 GrayDove。请在当前 Chrome 个人资料中只启用一份，然后刷新页面。');
}
function checkMarketReceiver(target,ids){
  if(ids.size>1||(ids.size===1&&!ids.has(target.extensionId)))throw multipleReceivers();
  if(target.receiverAdvertised&&!ids.has(target.extensionId))throw noReceiver(target);
}
async function waitForMarketReceivers(){
  const initial=marketReceiverIds();
  if(initial.size>1)throw multipleReceivers();
  const root=window.document?.head||window.document?.documentElement||window.document;
  const Observer=window?.MutationObserver||globalThis.MutationObserver;
  await new Promise((resolve,reject)=>{
    let done=false,settleTimer=null,absentTimer=null,observer=null;
    const finish=(fn,value)=>{
      if(done)return;
      done=true;
      clearTimeout(settleTimer);
      clearTimeout(absentTimer);
      observer?.disconnect?.();
      fn(value);
    };
    const evaluate=()=>{
      const ids=marketReceiverIds();
      if(ids.size>1)return finish(reject,multipleReceivers());
      if(ids.size===1&&settleTimer===null){
        clearTimeout(absentTimer);
        settleTimer=setTimeout(()=>finish(resolve),DISCOVERY_SETTLE_MS);
      }
    };
    if(typeof Observer==='function'&&root){
      try{
        observer=new Observer(evaluate);
        observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['name','content']});
      }catch{observer=null;}
    }
    if(initial.size===1)settleTimer=setTimeout(()=>finish(resolve),DISCOVERY_SETTLE_MS);
    else absentTimer=setTimeout(()=>finish(resolve),DISCOVERY_ABSENT_TIMEOUT_MS);
  });
  const ids=marketReceiverIds();
  if(ids.size>1)throw multipleReceivers();
  return ids;
}
async function probeMarketReceiver(target){
  try{
    await send({protocol,action:'PROBE'},target);
    return target;
  }catch(error){
    if(error.code==='E_NO_RECEIVER')return null;
    throw problem('E_PROBE','无法确认扩展连接，尚未发起新的安装。请核对扩展状态后刷新页面。');
  }
}
// The ISOLATED relay writes receiver IDs to live DOM and listens on the top-level CustomEvent bridge.
async function discoverReceiver(config){
  const schemes=config.mode==='development'?['http:']:['http:','https:'];
  if(window.top!==window||!hasMarketMarker()||
    config.discovery!=='runtime-v1'||config.extensionId!==null||!schemes.includes(location.protocol))
    throw problem('E_CHANNEL','请在受信任市场的顶层页面打开安装链接。');
  const ids=await waitForMarketReceivers();
  if(!ids.size)throw noReceiver(config);
  const root=window.document?.head||window.document?.documentElement||window.document;
  const Observer=window?.MutationObserver||globalThis.MutationObserver;
  let extraDetected=false,probeObserver=null;
  if(typeof Observer==='function'&&root){
    try{
      probeObserver=new Observer(()=>{if(marketReceiverIds().size>1)extraDetected=true;});
      probeObserver.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['name','content']});
    }catch{probeObserver=null;}
  }
  try{
    const [extensionId]=ids;
    const connected=await probeMarketReceiver({...config,extensionId,receiverAdvertised:true});
    if(extraDetected)throw multipleReceivers();
    if(!connected)throw noReceiver(config);
    checkMarketReceiver(connected,marketReceiverIds());
    const details=handoffDetails(status)||$('#handoff-details');
    renderConnectionDiagnostics(details,{extensionId:connected.extensionId,state:'connected',discovery:connected.discovery});
    return connected;
  }finally{probeObserver?.disconnect?.();}
}
async function readConfiguration(){
  let value;
  try{
    const response=await fetch('/channel.json',{cache:'no-store',credentials:'omit',redirect:'error'});
    if(response.ok!==true)throw Error('Channel HTTP error');
    value=await response.json();
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Channel JSON error');
  }catch{throw problem('E_CHANNEL','暂时无法读取市场安装配置。请检查网络后重试；已安装的应用仍可在 OpenDesk 扩展列表中使用。');}
  if(value.protocol!==protocol||value.schema!=='opendesk.market.channel.v1')throw problem('E_PROTOCOL','市场安装配置不兼容。');
  if(!value.enabled)throw problem('E_CHANNEL_DISABLED',value.mode==='production'?
    '此市场网站版本尚未启用网页安装。已安装的应用仍可在 OpenDesk 侧边栏使用。':
    '此网站尚未启用安装交接。请联系市场维护者核对市场地址。已安装的应用仍可在 OpenDesk 侧边栏使用。');
  if(!(value.mode==='production'&&value.discovery==='runtime-v1')&&value.origin!==location.origin)
    throw problem('E_ORIGIN','此页面地址与市场配置不一致。请打开「安装帮助」核对市场地址。');
  if(value.discovery!==undefined&&value.discovery!=='runtime-v1')throw problem('E_PROTOCOL','不支持此扩展发现协议。');
  return value;
}
async function configuration(refresh=false){
  if(channel&&!refresh)return channel;
  channel=undefined;
  let value=await readConfiguration();
  if(value.discovery==='runtime-v1')value=await discoverReceiver(value);
  if(!/^[a-p]{32}$/.test(value.extensionId))throw problem('E_EXTENSION_ID','市场未配置有效的 OpenDesk Browser 浏览器扩展，请联系市场维护者。');
  channel=value;return value;
}
function handoffDetails(target){
  return target?.closest?.('.app-card')?.querySelector('[data-handoff-details]')||$('#handoff-details');
}
function setPackageFallback(target,visible){
  const install=target?.closest?.('[data-app-install]');
  const download=install?.querySelector('[data-package-download]');
  if(!download)return false;
  const help=install.querySelector('[data-package-import-help]');
  download.hidden=!visible;
  if(help)help.hidden=!visible;
  return visible;
}
function isConnectionFailure(error){
  return ['E_NO_RECEIVER','E_ORIGIN','E_CHANNEL','E_CHANNEL_DISABLED','E_PROTOCOL','E_EXTENSION_ID',
    'E_PROBE','E_PROBE_TIMEOUT','E_MULTIPLE_RECEIVERS'].includes(error.code);
}
function showError(error,target=status,{fallback=false}={}){
  const install=target?.closest?.('[data-app-install]');
  const recovery=install?.querySelector('[data-connection-recovery]');
  const offerRetry=Boolean(recovery&&target===install.querySelector('[data-market-link-status]')&&
    error.code==='E_NO_RECEIVER'&&fallback);
  if(recovery)recovery.hidden=!offerRetry;
  if(target){
    target.hidden=false;
    target.textContent=(error.message||'无法打开安装审阅。')+
      (fallback&&setPackageFallback(target,true)?' 可下载此版本应用包并手动导入。':'');
    target.dataset.state='error';
  }
  const details=handoffDetails(target);
  if(details){
    details.hidden=false;
    const extensionId=error.extensionId||channel?.extensionId;
    const code=details.querySelector?.('[data-handoff-code]')||$('#handoff-code');
    if(code)code.textContent=(error.code||'E_CONNECT')+(extensionId&&channel?.discovery!=='runtime-v1'?' · 市场目标扩展 ID：'+extensionId:'');
    renderConnectionDiagnostics(details,{
      extensionId,
      state:error.code==='E_NO_RECEIVER'?'no-receiver':extensionId?'connected':'idle',
      discovery:error.discovery||channel?.discovery
    });
    if(offerRetry)details.open=false;
  }
}
// Each fixed subject owns a session intent. An uncertain attempt is queried,
// including after refresh; only an explicit return button reopens that intent.
const reviewButtons=[...document.querySelectorAll('[data-open-review]')];
if(action&&!reviewButtons.includes(action))reviewButtons.push(action);
const entries=reviewButtons.map(button=>{
  const container=button.closest?.('[data-app-install]')||button.closest?.('.app-card')||button.parentElement;
  const entry={button,baseLabel:button.textContent,subject:JSON.parse(button.dataset.subject),
    localStatus:container?.querySelector('[data-handoff-state]')||status,
    returnButton:container?.querySelector('[data-return-review]'),
    quickLink:container?.querySelector('[data-quick-install]'),
    quickStatus:container?.querySelector('[data-market-link-status]'),
    intent:null,intentCheckedAt:null,intentCheckedId:null,busy:false};
  entry.quickHref=entry.quickLink?.getAttribute('href');
  entry.key='opendesk.market.intent:'+JSON.stringify(entry.subject);
  try{
    const saved=JSON.parse(sessionStorage.getItem(entry.key));
    if(saved&&['installed','cancelled','failed'].includes(saved.installation))sessionStorage.removeItem(entry.key);
    else if(saved&&(saved.subject===undefined||JSON.stringify(saved.subject)===JSON.stringify(entry.subject))&&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved.id))
      entry.intent={id:saved.id,subject:entry.subject,installation:'unknown',
        ...(typeof saved.receiver==='string'&&/^[a-p]{32}$/.test(saved.receiver)?{receiver:saved.receiver}:{}),
        ...(typeof saved.resumeProof==='string'&&/^[a-f0-9]{64}$/.test(saved.resumeProof)?
          {resumeProof:saved.resumeProof}:{})};
  }catch{/* Storage is optional; a live page still retains its request. */}
  return entry;
});
function saveIntent(entry){
  try{if(entry.intent)sessionStorage.setItem(entry.key,JSON.stringify(entry.intent));else sessionStorage.removeItem(entry.key);}catch{}
}
function unresolved(entry){return entry.intent&&!['installed','cancelled','failed'].includes(entry.intent.installation);}
function render(entry){
  if(entry.returnButton)entry.returnButton.hidden=!unresolved(entry);
  if(entry.quickLink){
    const blocked=entry.busy||entry.quickRetryBlocked||unresolved(entry);
    if(blocked){
      entry.quickLink.setAttribute('aria-disabled','true');
      entry.quickLink.tabIndex=-1;
      entry.quickLink.removeAttribute('href');
    }else{
      entry.quickLink.removeAttribute('aria-disabled');
      entry.quickLink.removeAttribute('tabindex');
      entry.quickLink.setAttribute('href',entry.quickHref);
    }
  }
  const label=entry.baseLabel||(entry.subject.kind==='app'?'安装到浏览器':'打开 OpenDesk 安装审阅');
  if(entry.button.textContent!==label)entry.button.textContent=label;
}
function feedback(entry,text,state='pending'){
  if(entry.localStatus){entry.localStatus.hidden=false;entry.localStatus.textContent=text;entry.localStatus.dataset.state=state;}
}
function vipContinuation(entry){
  if(entry.subject.kind!=='app'||entry.subject.marketId!=='opendesk/ai-vip-share')return null;
  return vipActivationLanding(location,channel);
}
async function openInstalled(entry,resume,target){
  // A verified installed package can open only through the original Market Host.
  // A click never grants Cookie/activation permission; the tool uses its own checks.
  const result=await send({protocol,action:'OPEN_INSTALLED_APP',subject:entry.subject},target);
  if(result.status!=='APP_OPENED'){
    feedback(entry,result.status==='PANEL_REQUIRED'||result.status==='NAVIGATION_PENDING'?
      '应用打开请求已保留，请在 OpenDesk 工具栏继续；原领取链接仍在当前页面，不会自动领取。':
      '应用未能确认打开，请在原 Side Panel 手动继续；不会重装或重新领取。','pending');
    return false;
  }
  feedback(entry,resume?'应用已打开。正在返回原专属链接，继续无消费预检…':'已打开已安装的应用。','success');
  if(resume){
    const proof=await vipResumeProof(location.hash);
    if(!proof||proof!==resume.proof||vipContinuation(entry)?.activationUrl!==resume.activationUrl){
      feedback(entry,'链接已变化，自动继续已停止；请核对原领取入口。','error');
      return true;
    }
    // This is the original, exact development landing (not an arbitrary callback).
    // All business effects remain in the tool's manual trusted confirmation flow.
    location.assign(resume.activationUrl);
  }
  return true;
}
function appReviewFeedback(handoff){
  if(handoff==='panel-required')return '请点击 OpenDesk 工具栏图标，在侧边栏确认安装。';
  if(handoff==='panel-opening')return '正在打开 OpenDesk 侧边栏…';
  return '请在 OpenDesk 侧边栏确认安装。';
}
function checkReceiver(entry,target){
  if(entry.intent?.receiver&&entry.intent.receiver!==target.extensionId)
    throw problem('E_RECEIVER_CHANGED','原审阅属于另一份 GrayDove。请在原扩展中核对结果，当前扩展不会接手安装。');
}
async function checkInstallation(entry,target){
  if(!entry.intent)return;
  checkReceiver(entry,target);
  const id=entry.intent.id;
  let result;
  try{result=await send({protocol,action:'GET_INSTALL_STATUS',intentId:id,subject:entry.subject},target);}
  catch(error){
    if(error.code==='E_INTENT_EXPIRED'&&entry.intent?.id===id){
      entry.intent=null;saveIntent(entry);render(entry);
      throw problem(error.code,'安装请求已过期，请重新点击安装按钮。');
    }
    throw error;
  }
  if(entry.intent?.id!==id)return;
  entry.intent.installation=result.installation;
  const downloadFallback=setPackageFallback(entry.localStatus,result.installation==='failed');
  const completedAndRemoved=entry.subject.kind==='app'&&result.handoffClosed===true&&
    result.installation==='unknown'&&result.progress==='succeeded'&&result.currentInstallation==='not-installed';
  const labels={
    installed:'本次安装成功。请在 OpenDesk 侧边栏打开应用。',
    review:entry.subject.kind==='app'?appReviewFeedback(result.handoff):'请在 OpenDesk 审阅页确认安装。',
    cancelled:'安装已取消。',
    failed:'安装失败，请重试。'+(downloadFallback?' 也可下载应用包手动导入。':''),
    unknown:result.handoff==='panel-required'?'安装结果未知，请点击 OpenDesk 工具栏图标查看。':'安装结果未知，请在 OpenDesk 中查看。',
    installing:'正在安装…'
  };
  const endedUnknown=result.handoffClosed===true&&result.installation==='unknown';
  feedback(entry,completedAndRemoved?
    '应用已移除，可重新安装。':endedUnknown?
    '上次安装结果未知，可重新发起安装。':labels[result.installation]+
    (entry.subject.kind==='collection'&&result.progress?' '+result.progress:''),
    result.installation==='installed'?'success':result.installation==='failed'?'error':'pending');
  const continuationProof=entry.intent?.resumeProof;
  if(['installed','cancelled','failed'].includes(result.installation)||result.handoffClosed===true)entry.intent=null;
  saveIntent(entry);render(entry);
  if(result.installation==='installed'&&continuationProof){
    const landing=vipContinuation(entry);
    const proof=landing&&await vipResumeProof(location.hash);
    if(proof&&proof===continuationProof){
      // Installation is authoritative; the read does not create new consent to redeem.
      try{await openInstalled(entry,{...landing,proof},target);}
      catch(error){showError(error,entry.localStatus);}
    }
  }
}
async function refreshStatuses(){
  if(active||!entries.some(entry=>unresolved(entry)&&!entry.busy))return;
  active=true;
  try{
    for(const entry of entries){
      const now=Date.now();
      if(unresolved(entry)&&!entry.busy){
        if((entry.intentCheckedId!==entry.intent.id||entry.intentCheckedAt===null||
          now-entry.intentCheckedAt>=15000)&&allowAutomaticRead()){
          entry.intentCheckedId=entry.intent.id;entry.intentCheckedAt=now;
          try{await checkInstallation(entry,await configuration());}catch(error){channel=undefined;showError(error,entry.localStatus);}
        }
      }
    }
  }finally{active=false;}
}
async function refreshCurrentVipState(){
  if(active)return;
  const vip=entries.filter(entry=>entry.subject.kind==='app'&&entry.subject.marketId==='opendesk/ai-vip-share'&&
    !entry.busy&&!unresolved(entry));
  if(!vip.length||!allowAutomaticRead())return;
  try{
    const target=await configuration();
    for(const entry of vip){
      const state=await send({protocol,action:'GET_APP_STATUS',subject:entry.subject},target);
      entry.baseLabel=state.currentInstallation==='installed'&&state.enabled===true?
        (vipContinuation(entry)?'打开应用并继续领取':'打开已安装应用'):'安装到浏览器';
      render(entry);
    }
  }catch{/* A discovery page must remain browsable when no receiver is installed. */}
}
async function perform(entry,operation){
  if(entry.busy)return;
  entry.busy=true;
  render(entry);
  if(entry.quickStatus)entry.quickStatus.hidden=true;
  setPackageFallback(entry.localStatus,false);
  const recovery=entry.localStatus?.closest?.('[data-app-install]')?.querySelector('[data-connection-recovery]');
  if(recovery)recovery.hidden=true;
  const details=handoffDetails(entry.localStatus);
  if(details)details.hidden=true;
  let proposedIntent;
  for(const control of [entry.button,entry.returnButton])if(control)control.disabled=true;
  try{
    const target=await configuration(true);
    checkReceiver(entry,target);
    if(operation==='primary'&&unresolved(entry)){await checkInstallation(entry,target);return;}
    if(operation==='primary'&&entry.subject.kind==='app'&&entry.subject.marketId==='opendesk/ai-vip-share'){
      const state=await send({protocol,action:'GET_APP_STATUS',subject:entry.subject},target);
      if(state.currentInstallation==='installed'&&state.enabled===true){
        const landing=vipContinuation(entry);
        const proof=landing&&await vipResumeProof(location.hash);
        await openInstalled(entry,landing&&proof?{...landing,proof}:null,target);
        return;
      }
      if(state.currentInstallation==='installed'&&state.enabled!==true){
        feedback(entry,'应用已安装但未启用，请在 OpenDesk 中手动启用；网站不会代为授权。','error');
        return;
      }
    }
    if(!entry.intent||!unresolved(entry)){
      const landing=vipContinuation(entry);
      const proof=landing&&await vipResumeProof(location.hash);
      entry.intent={id:newIntentId(),subject:entry.subject,installation:'unknown',
        ...(target.discovery==='runtime-v1'?{receiver:target.extensionId}:{}),
        ...(proof?{resumeProof:proof}:{})};
      proposedIntent=entry.intent;
      saveIntent(entry);
    }
    // Persist before sending: timeout or navigation must never replay the action.
    render(entry);feedback(entry,'正在打开 OpenDesk 安装审阅…');
    const result=await send({protocol,action:'OPEN_INSTALL_REVIEW',intentId:entry.intent.id,subject:entry.subject},target);
    // The backend may recover a pre-existing unresolved operation for this subject.
    entry.intent.id=result.intentId;saveIntent(entry);
    feedback(entry,entry.subject.kind==='app'?appReviewFeedback(result.status==='REVIEW_OPENED'?'panel-open':
      result.status==='REVIEW_PENDING'?'panel-opening':'panel-required'):
      '请在 OpenDesk 审阅页确认安装。');
  }catch(error){
    // A definite failure to send cannot have created a new review. Keep older
    // intents and any request whose delivery could not be ruled out.
    if(error.code==='E_NO_RECEIVER'&&proposedIntent&&entry.intent===proposedIntent){
      entry.intent=null;
      saveIntent(entry);
    }
    channel=undefined;
    showError(error,entry.localStatus,{fallback:!unresolved(entry)&&isConnectionFailure(error)});
  }finally{
    entry.busy=false;render(entry);
    for(const control of [entry.button,entry.returnButton])if(control)control.disabled=false;
  }
}
for(const entry of entries){
  render(entry);
  entry.button.addEventListener('click',()=>perform(entry,'primary'));
  entry.returnButton?.addEventListener('click',()=>perform(entry,'return'));
}

for(const detailLink of document.querySelectorAll('[data-market-link]')){
  const operationStatus=detailLink.querySelector('[data-market-link-status]');
  const configButton=detailLink.querySelector('[data-apply-configuration]');
  const checkQuickInstall=detailLink.querySelector('[data-check-quick-install]');
  const openQuickInstall=detailLink.querySelector('[data-open-quick-install]');
  const sha256=detailLink.dataset.sha256;
  let linkChannel;
  const report=(text,state)=>{
    operationStatus.hidden=false;
    operationStatus.textContent=text;
    operationStatus.dataset.state=state;
  };
  const runLink=async (action,fields={})=>{
    linkChannel??=await configuration();
    return send({protocol,action,sha256,...fields},linkChannel);
  };
  if(checkQuickInstall&&/^\/apps\/opendesk\/[a-z0-9-]+\/versions\/[\d.]+\/$/.test(location.pathname)&&
    /^\?install=1(?:&open=[01])?$/.test(location.search)&&!location.hash){
    const reviewEntry=entries.find(entry=>entry.button===action);
    if(reviewEntry?.quickLink)reviewEntry.quickHref=location.pathname+location.search;
    if(reviewEntry&&unresolved(reviewEntry)){
      report('已有安装请求，请先核对结果。','pending');
      continue;
    }
    const blockQuickRetry=blocked=>{
      if(!reviewEntry)return;
      reviewEntry.quickRetryBlocked=blocked;
      render(reviewEntry);
    };
    blockQuickRetry(true);
    const subject=reviewEntry?.subject;
    const pendingKey='opendesk.market.quick.v1:'+location.pathname;
    let pending=null;
    const clearPending=()=>{
      if(!pending)return;
      try{if(sessionStorage.getItem(pendingKey)===pending)sessionStorage.removeItem(pendingKey);}catch{}
      pending=null;
    };
    let installedMessage;
    const reportPresentation=presentation=>{
      openQuickInstall.hidden=!subject||presentation==='APP_OPENED';
      const destinations={APP_OPENED:'已在 OpenDesk 侧边栏打开。',
        NAVIGATION_PENDING:'正在打开侧边栏…',
        NAVIGATION_BLOCKED:'请先完成侧边栏中的操作。'};
      report(installedMessage+(destinations[presentation]||''),'success');
    };
    const finishQuickInstall=result=>{
      clearPending();
      checkQuickInstall.hidden=true;
      const details=handoffDetails(operationStatus);
      if(details){
        if(linkChannel?.discovery==='runtime-v1'){
          const code=details.querySelector?.('[data-handoff-code]')||$('#handoff-code');
          if(code)code.textContent='';
          renderConnectionDiagnostics(details,{
            extensionId:linkChannel.extensionId,
            state:'connected',
            discovery:linkChannel.discovery
          });
        }else{
          details.hidden=true;
        }
      }
      installedMessage=result.status==='ALREADY_INSTALLED'?'应用已安装。':'安装完成。';
      reportPresentation(result.presentation);
    };
    const showQuickFailure=error=>{
      const alternate=$('meta[name="opendesk-dev-market-fallback"]')?.content;
      if(error.code==='E_NO_RECEIVER'&&error.extensionId&&error.extensionId===linkChannel?.extensionId&&
        linkChannel.mode==='development'&&/^http:\/\/127\.0\.0\.1:\d+$/.test(linkChannel.origin)&&
        /^http:\/\/127\.0\.0\.1:\d+$/.test(alternate)&&alternate!==location.origin){
        const destination=new URL(alternate);
        destination.pathname=location.pathname;
        destination.search=location.search;
        report('正在切换到当前浏览器配套的本地市场…','pending');
        location.replace(destination.href);
        return;
      }
      const uncertain=['E_CONNECT','E_CONNECT_TIMEOUT','E_OUTCOME_UNKNOWN','E_RESPONSE','E_HANDOFF'].includes(error.code)||
        Boolean(linkChannel&&error.code==='E_PROTOCOL');
      if(!uncertain)clearPending();
      checkQuickInstall.hidden=!uncertain;
      if(error.code==='E_REVIEW_REQUIRED'&&detailLink.dataset.reviewPermissions)
        error=problem(error.code,error.message+' 本版本声明：'+detailLink.dataset.reviewPermissions+'。');
      // A previous load may have sent the install before its reply was lost.
      let previousAttempt=false;
      try{previousAttempt=sessionStorage.getItem(pendingKey)!==null;}catch{}
      if(action)action.disabled=uncertain||previousAttempt;
      const canRetry=!uncertain&&!previousAttempt&&isConnectionFailure(error);
      if(canRetry)blockQuickRetry(false);
      if(error.code==='E_NO_RECEIVER'&&previousAttempt){
        showError({...error,message:'请恢复原 GrayDove 连接，再刷新页面核对上次安装的结果。'},operationStatus);
      }else{
        showError(error,operationStatus,{fallback:canRetry});
      }
    };
    if(action)action.disabled=true;
    report('正在安装…','pending');
    const checkResult=async()=>{
      try{
        const result=await runLink('CHECK_BUNDLED_INSTALL');
        if(result.status==='INSTALLED')finishQuickInstall(result);
        else if(result.status==='INSTALL_OUTCOME_UNKNOWN'){
          checkQuickInstall.hidden=false;
          report('安装结果待确认，请在 OpenDesk 中查看。','error');
        }else{
          clearPending();checkQuickInstall.hidden=true;
          blockQuickRetry(false);
          report('未收到安装成功回执，可以重试。','error');
          if(action)action.disabled=false;
        }
      }catch(error){checkQuickInstall.hidden=false;showError(error,operationStatus);}
    };
    const startQuickInstall=async()=>{
      linkChannel=await configuration();
      if(linkChannel.discovery==='runtime-v1'){
        // Persist before sending. A reload can only check the same release
        // on the original receiver, even if the first reply was lost.
        const binding=JSON.stringify({receiver:linkChannel.extensionId,sha256});
        let saved;
        try{
          saved=sessionStorage.getItem(pendingKey);
          if(saved===null){
            sessionStorage.setItem(pendingKey,binding);
            if(sessionStorage.getItem(pendingKey)!==binding)throw Error();
          }
        }catch{throw problem('E_SESSION','无法保存安装进度，已暂停快装。可手动发起安装审阅。');}
        if(saved!==null&&saved!==binding)
          throw problem('E_RECEIVER_CHANGED','原安装的扩展或发行摘要已变化，已暂停快装。请先在原扩展核对结果，再手动发起新的安装审阅。');
        pending=binding;
        if(saved!==null)return checkResult();
      }
      finishQuickInstall(await runLink('INSTALL_BUNDLED_APP'));
    };
    void startQuickInstall().catch(showQuickFailure);
    openQuickInstall.addEventListener('click',async event=>{
      if(event.isTrusted!==true||openQuickInstall.hidden||openQuickInstall.disabled)return;
      openQuickInstall.disabled=true;
      try{
        // Send on the click stack so Chrome can open its native panel.
        const result=await send({protocol,action:'OPEN_INSTALLED_APP',subject},linkChannel);
        if(result.status==='PANEL_REQUIRED'){
          report(installedMessage+'请通过工具栏的 GrayDove 图标打开侧边栏。','success');
        }else reportPresentation(result.status);
      }catch(error){report(installedMessage+error.message,'success');}
      finally{openQuickInstall.disabled=false;}
    });
    checkQuickInstall.addEventListener('click',async event=>{
      if(event.isTrusted!==true||checkQuickInstall.disabled)return;
      checkQuickInstall.disabled=true;
      try{await checkResult();}
      finally{checkQuickInstall.disabled=false;}
    });
  }
  if(configButton){
    const choices=new Map([...detailLink.querySelectorAll('[data-configuration-option]')]
      .filter(link=>link.pathname===location.pathname).map(link=>[link.hash,link]));
    const showConfiguration=()=>{
      const selected=!location.search&&choices.get(location.hash);
      configButton.hidden=!selected;
      operationStatus.hidden=!selected;
      if(!selected)return;
      configButton.textContent='将'+selected.dataset.settingLabel+'设为'+selected.textContent;
      report('点击按钮保存到此版本的已安装应用。','pending');
    };
    showConfiguration();
    globalThis.addEventListener?.('hashchange',showConfiguration);
    configButton.addEventListener('click',async event=>{
      if(event.isTrusted!==true||configButton.disabled||configButton.hidden)return;
      const fragment=location.hash;
      configButton.disabled=true;
      try{
        await runLink('APPLY_APP_CONFIGURATION',{choice:fragment.slice('#configure='.length)});
        if(location.hash===fragment)report('设置已保存。已打开的应用可重新打开以读取新设置。','success');
      }catch(error){if(location.hash===fragment)showError(error,operationStatus);}
      finally{configButton.disabled=false;}
    });
  }
}
// Returning only recovers unresolved transaction receipts, never current app state.
for(const event of ['focus','pageshow'])globalThis.addEventListener?.(event,()=>{
  for(const entry of entries)if(!entry.intent&&entry.localStatus?.dataset.state==='success'){
    entry.localStatus.hidden=true;entry.localStatus.textContent='';delete entry.localStatus.dataset.state;
  }
  void refreshStatuses();
  void refreshCurrentVipState();
});
globalThis.addEventListener?.('visibilitychange',()=>{if(!document.hidden){void refreshStatuses();void refreshCurrentVipState();}});
// Passive receipt reads never start new installs or redemptions. At most one
// checked receipt per 15 seconds, capped by the shared budget.
globalThis.setInterval?.(()=>{if(entries.some(entry=>unresolved(entry)))void refreshStatuses();},3000);
const search=$('#app-search'),clearSearch=$('#search-clear'),searchKbd=$('#search-kbd');
const sortSelect=$('#app-sort'),cardsGrid=$('.cards'),cards=[...document.querySelectorAll('.app-card')];
let selected='全部',composing=false;
function syncSearchChrome(){
  const hasValue=Boolean(search?.value);
  if(clearSearch)clearSearch.hidden=!hasValue;
  if(searchKbd)searchKbd.hidden=hasValue;
}
function sortCards(){
  if(!sortSelect||!cardsGrid||typeof cardsGrid.append!=='function')return;
  const mode=sortSelect.value;
  const sorted=[...cards].sort((a,b)=>{
    if(mode==='name')return String(a.dataset?.title||'').localeCompare(String(b.dataset?.title||''),'zh-CN');
    if(mode==='caps')return (Number(b.dataset?.caps)||0)-(Number(a.dataset?.caps)||0)||(Number(a.dataset?.order)||0)-(Number(b.dataset?.order)||0);
    if(mode==='bytes')return (Number(a.dataset?.bytes)||0)-(Number(b.dataset?.bytes)||0)||(Number(a.dataset?.order)||0)-(Number(b.dataset?.order)||0);
    return (Number(a.dataset?.order)||0)-(Number(b.dataset?.order)||0);
  });
  cardsGrid.append(...sorted);
}
function filter(){
  const query=(search?.value||'').trim().toLocaleLowerCase('zh-CN');let count=0;
  syncSearchChrome();
  for(const card of cards){card.hidden=!(selected==='全部'||card.dataset.category===selected)||!card.dataset.search.includes(query);if(!card.hidden)count++;}
  const summary=$('#search-results'),empty=$('#no-results');
  if(summary)summary.textContent=count+' 个应用';
  if(empty)empty.hidden=count!==0;
}
if(cards.length&&search&&typeof URLSearchParams==='function'&&location?.search){
  const initialQuery=new URLSearchParams(location.search).get('q');
  if(initialQuery){search.value=initialQuery;filter();}
}
syncSearchChrome();
search?.addEventListener('compositionstart',()=>{composing=true;});
search?.addEventListener('compositionend',()=>{composing=false;if(cards.length)filter();else syncSearchChrome();});
search?.addEventListener('input',()=>{if(!composing){if(cards.length)filter();else syncSearchChrome();}});
search?.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!cards.length){
    const q=(search.value||'').trim();
    location?.assign?.(q?'/?q='+encodeURIComponent(q):'/');
  }
});
clearSearch?.addEventListener('click',()=>{
  if(search){search.value='';search.focus?.();}
  if(cards.length)filter();else syncSearchChrome();
});
sortSelect?.addEventListener('change',sortCards);
for(const button of document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{
  selected=button.dataset.filter;for(const peer of document.querySelectorAll('[data-filter]'))peer.setAttribute?.('aria-pressed',String(peer===button));filter();
});
for(const trigger of document.querySelectorAll('[data-quick-filter]'))trigger.addEventListener('click',()=>{
  const target=trigger.dataset?.quickFilter;if(!target)return;
  if(search)search.value='';
  selected=target;
  for(const peer of document.querySelectorAll('[data-filter]'))peer.setAttribute?.('aria-pressed',String(peer.dataset?.filter===target));
  filter();
  $('#catalog')?.scrollIntoView?.({behavior:'smooth',block:'start'});
});
$('[data-reset-filters]')?.addEventListener('click',()=>{
  if(search)search.value='';
  selected='全部';
  for(const peer of document.querySelectorAll('[data-filter]'))peer.setAttribute?.('aria-pressed',String(peer.dataset?.filter==='全部'));
  if(sortSelect){sortSelect.value='recommended';sortCards();}
  filter();search?.focus?.();
});
document.addEventListener?.('keydown',event=>{
  const tag=document.activeElement?.tagName;
  if(event.key==='/'&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(tag)&&search){
    event.preventDefault();search.focus?.();search.select?.();
  }else if(event.key==='Escape'&&document.activeElement===search&&search?.value){
    search.value='';if(cards.length)filter();else syncSearchChrome();
  }
});
const stageTabs=[...document.querySelectorAll('[data-stage-tab]')];
const stagePanels=[...document.querySelectorAll('[data-stage-panel]')];
if(stageTabs.length&&stagePanels.length){
  let activeStage=0;
  const setStage=index=>{
    activeStage=((index%stagePanels.length)+stagePanels.length)%stagePanels.length;
    for(const panel of stagePanels)panel.hidden=Number(panel.dataset.stagePanel)!==activeStage;
    for(const tab of stageTabs)tab.setAttribute('aria-pressed',String(Number(tab.dataset.stageTab)===activeStage));
  };
  for(const tab of stageTabs)tab.addEventListener('click',()=>setStage(Number(tab.dataset.stageTab)||0));
  $('[data-stage-prev]')?.addEventListener('click',()=>setStage(activeStage-1));
  $('[data-stage-next]')?.addEventListener('click',()=>setStage(activeStage+1));
}
const tocButtons=[...document.querySelectorAll('[data-toc-jump]')];
const tocSlides=[...document.querySelectorAll('[data-toc-slide]')];
for(const button of tocButtons)button.addEventListener('click',()=>{
  const idx=Number(button.dataset.tocJump)||0;
  for(const slide of tocSlides)slide.hidden=Number(slide.dataset.tocSlide)!==idx;
  for(const peer of tocButtons)peer.setAttribute('aria-pressed',String(peer===button));
});
const copyShaButton=$('[data-copy-sha]');
copyShaButton?.addEventListener('click',async()=>{
  const sha=copyShaButton.dataset?.copySha||copyShaButton.dataset?.sha;if(!sha)return;
  try{await globalThis.navigator?.clipboard?.writeText?.(sha);copyShaButton.textContent='已复制 ✓';}
  catch{copyShaButton.textContent='请手动复制';}
  globalThis.setTimeout?.(()=>{copyShaButton.textContent='复制';},1800);
});
const passiveDetails=$('#handoff-details');
if(passiveDetails&&hasMarketMarker()){
  const syncPassiveConnection=()=>{
    const ids=marketReceiverIds();
    if(ids.size&&!passiveDetails.querySelector?.('[data-handoff-code]')?.textContent&&!$('#handoff-code')?.textContent){
      renderConnectionDiagnostics(passiveDetails,{discovery:'runtime-v1'});
    }
  };
  syncPassiveConnection();
  const root=window.document?.head;
  const Observer=window?.MutationObserver||globalThis.MutationObserver;
  if(root&&typeof Observer==='function'){
    try{new Observer(syncPassiveConnection).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['name','content']});}catch{}
  }
}
void refreshStatuses();
void refreshCurrentVipState();
