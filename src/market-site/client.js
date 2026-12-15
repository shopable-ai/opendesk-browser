// Public website: discovery, external review requests and original transaction receipts.
import {vipActivationLanding,vipResumeProof} from './vip-continuation.js';
// Confirmation and installation belong to the trusted extension review.
const $=selector=>document.querySelector(selector);
const protocol='opendesk.market.intent.v1';
const action=$('#open-review'),status=$('#handoff-state');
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
  if(target.mode==='development')message=target.origin.startsWith('http://127.0.0.1:')?
    '未连接到浏览器扩展。请在加载本市场配套 OpenDesk Browser 浏览器扩展的 Chrome 个人资料中打开本地市场，再次点击安装。请在「安装帮助」核对扩展 ID。':
    '未连接到浏览器扩展。此局域网市场需要配套的 OpenDesk Browser 浏览器扩展构建。请在「安装帮助」核对地址和扩展 ID，并在加载配套构建的 Chrome 个人资料中再次点击安装。';
  return Object.assign(problem('E_NO_RECEIVER',message),{extensionId:target.extensionId});
}
function send(message,target=channel){
  return new Promise((resolve,reject)=>{
    if(!globalThis.chrome?.runtime?.sendMessage)return reject(noReceiver(target));
    const quickInstall=message.action==='INSTALL_BUNDLED_APP'||message.action==='CHECK_BUNDLED_INSTALL';
    const timer=setTimeout(()=>reject(problem('E_CONNECT_TIMEOUT',quickInstall?
      '浏览器扩展未及时返回回执，请核对原安装结果。':
      '浏览器扩展未及时返回回执。请在 OpenDesk 中核对原操作。')),quickInstall?15000:5000);
    try{chrome.runtime.sendMessage(target.extensionId,message,response=>{
      clearTimeout(timer);
      const browserError=chrome.runtime.lastError;
      if(browserError){
        if(browserError.message==='Could not establish connection. Receiving end does not exist.')return reject(noReceiver(target));
        return reject(problem('E_CONNECT','浏览器扩展连接中断，当前结果无法确认。请核对安装结果或返回同一审阅。'));
      }
      if(response?.protocol!==protocol)return reject(problem('E_PROTOCOL','OpenDesk 安装协议不兼容，请更新扩展。'));
      if(response.ok!==true)return reject(problem(response.error?.code||'E_HANDOFF',String(response.error?.message||'无法完成交接。').slice(0,400)));
      const linkStatuses={INSTALL_BUNDLED_APP:['INSTALLED','ALREADY_INSTALLED'],
        CHECK_BUNDLED_INSTALL:['INSTALLED','INSTALL_NOT_CONFIRMED','INSTALL_OUTCOME_UNKNOWN'],
        APPLY_APP_CONFIGURATION:['CONFIGURED']}[message.action];
      if(linkStatuses){
        if(linkStatuses.includes(response.status))resolve(response);
        else reject(problem('E_RESPONSE','无法核对链接操作的结果，请在 OpenDesk 中查看。'));
        return;
      }
      const expected={OPEN_INSTALL_REVIEW:'REVIEW_OPENED',
        GET_INSTALL_STATUS:'INSTALL_STATUS',GET_APP_STATUS:'APP_STATUS'}[message.action];
      const panelRequired=message.action==='OPEN_INSTALL_REVIEW'&&message.subject.kind==='app'&&
        ['PANEL_REQUIRED','REVIEW_PENDING'].includes(response.status);
      const openedApp=message.action==='OPEN_INSTALLED_APP'&&
        ['APP_OPENED','NAVIGATION_PENDING','PANEL_REQUIRED','NAVIGATION_BLOCKED','IDENTITY_CHANGED'].includes(response.status);
      if((response.status!==expected&&!panelRequired&&!openedApp)||(!expected&&!openedApp)||
        (message.action==='GET_INSTALL_STATUS'&&response.intentId!==message.intentId)||
        (message.action==='OPEN_INSTALL_REVIEW'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(response.intentId)))
        return reject(problem('E_RESPONSE','无法核对交接回执，请查看已有审阅页。'));
      if(['GET_INSTALL_STATUS','GET_APP_STATUS'].includes(message.action)&&message.subject.kind==='app'&&
        (!['not-installed','installed','update-available','different-version'].includes(response.currentInstallation)||
         !(response.installedVersion===null||typeof response.installedVersion==='string'&&response.installedVersion.length>0)||
         !(response.enabled===null||typeof response.enabled==='boolean')))
        return reject(problem('E_RESPONSE','无法核对当前安装状态。'));
      if(message.action==='GET_INSTALL_STATUS'&&
        (!['review','installed','cancelled','failed','unknown','installing'].includes(response.installation)||
         !(response.progress===null||typeof response.progress==='string')||
         (message.subject.kind==='app'&&response.handoff!==undefined&&!['panel-required','panel-open'].includes(response.handoff))||
         (response.installation==='installed'&&message.subject.kind==='app'&&response.currentInstallation!=='installed')))
        return reject(problem('E_RESPONSE','无法核对本次安装结果。'));
      resolve(response);
    });}catch{clearTimeout(timer);reject(noReceiver(target));}
  });
}
async function configuration(refresh=false){
  if(channel&&!refresh)return channel;
  channel=undefined;
  let value;
  try{
    const response=await fetch('/channel.json',{cache:'no-store',credentials:'omit'});
    if(response.ok!==true)throw Error('Channel HTTP error');
    value=await response.json();
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Channel JSON error');
  }catch{throw problem('E_CHANNEL','暂时无法读取市场安装配置。请检查网络后重试；已安装的应用仍可在 OpenDesk 扩展列表中使用。');}
  if(value.protocol!==protocol||value.schema!=='opendesk.market.channel.v1')throw problem('E_PROTOCOL','市场安装配置不兼容。');
  if(!value.enabled)throw problem('E_CHANNEL_DISABLED',value.mode==='production'?
    '此市场尚未启用商店版网页安装。请联系市场维护者核对正式市场地址和配套 GrayDove 版本。已安装的应用仍可在 OpenDesk 侧边栏使用。':
    '此网站尚未启用安装交接。请联系市场维护者核对市场地址。已安装的应用仍可在 OpenDesk 侧边栏使用。');
  if(value.origin!==location.origin)throw problem('E_ORIGIN','此页面地址与受信任市场来源不一致。请打开「安装帮助」核对市场地址。');
  if(!/^[a-p]{32}$/.test(value.extensionId))throw problem('E_EXTENSION_ID','市场未配置有效的 OpenDesk Browser 浏览器扩展，请联系市场维护者。');
  channel=value;return value;
}
function handoffDetails(target){
  return target?.closest?.('.app-card')?.querySelector('[data-handoff-details]')||$('#handoff-details');
}
function showError(error,target=status){
  if(target){
    const downloadAvailable=target.closest?.('.card')?.querySelector('[data-package-download]');
    const canDownload=['E_NO_RECEIVER','E_ORIGIN','E_CHANNEL_DISABLED','E_PROTOCOL'].includes(error.code);
    target.hidden=false;
    target.textContent=(error.message||'无法打开安装审阅。')+
      (downloadAvailable&&canDownload?' 也可点击「下载此版本应用包」，之后在 GrayDove 中导入。':'');
    target.dataset.state='error';
  }
  const details=handoffDetails(target);
  if(details){
    details.hidden=false;
    const extensionId=error.extensionId||channel?.extensionId;
    const code=details.querySelector?.('[data-handoff-code]')||$('#handoff-code');
    if(code)code.textContent=(error.code||'E_CONNECT')+(extensionId?' · 市场目标扩展 ID：'+extensionId:'');
  }
}
// Each fixed subject owns a session intent. An uncertain attempt is queried,
// including after refresh; only an explicit return button reopens that intent.
const reviewButtons=[...document.querySelectorAll('[data-open-review]')];
if(action&&!reviewButtons.includes(action))reviewButtons.push(action);
const entries=reviewButtons.map(button=>{
  const container=button.closest?.('.app-card')||button.parentElement;
  const entry={button,baseLabel:button.textContent,subject:JSON.parse(button.dataset.subject),
    localStatus:container?.querySelector('[data-handoff-state]')||status,
    returnButton:container?.querySelector('[data-return-review]'),
    intent:null,intentCheckedAt:null,intentCheckedId:null,busy:false};
  entry.key='opendesk.market.intent:'+JSON.stringify(entry.subject);
  try{
    const saved=JSON.parse(sessionStorage.getItem(entry.key));
    if(saved&&['installed','cancelled','failed'].includes(saved.installation))sessionStorage.removeItem(entry.key);
    else if(saved&&(saved.subject===undefined||JSON.stringify(saved.subject)===JSON.stringify(entry.subject))&&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved.id))
      entry.intent={id:saved.id,subject:entry.subject,installation:'unknown',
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
  if(unresolved(entry)){entry.button.textContent='核对安装结果';return;}
  entry.button.textContent=entry.baseLabel||(entry.subject.kind==='app'?'安装到浏览器':'打开 OpenDesk 安装审阅');
}
function feedback(entry,text,state='pending'){
  if(entry.localStatus){entry.localStatus.hidden=false;entry.localStatus.textContent=text;entry.localStatus.dataset.state=state;}
}
function vipContinuation(entry){
  if(entry.subject.kind!=='app'||entry.subject.marketId!=='opendesk/ai-vip-share')return null;
  return vipActivationLanding(location,channel);
}
async function openInstalled(entry,resume=null){
  // A verified installed package can open only through the original Market Host.
  // A click never grants Cookie/activation permission; the tool uses its own checks.
  const result=await send({protocol,action:'OPEN_INSTALLED_APP',subject:entry.subject});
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
  return handoff==='panel-required'?
    '安装审阅请求已保留，请点击 OpenDesk 工具栏继续安装，或在侧边栏处理当前审阅，在侧边栏安装面板 中核对并确认；打开面板不表示已批准或已安装。':
    handoff==='panel-opening'?'正在打开 OpenDesk 侧边栏安装面板，请在面板中核对并确认；打开面板不表示已批准，发起审阅不表示已安装。':
    (handoff==='panel-open'?'已打开 OpenDesk 侧边栏安装面板，请核对并确认；':'请在 OpenDesk 侧边栏安装面板 中核对并确认；')+'打开面板不表示已批准，发起审阅不表示已安装。';
}
async function checkInstallation(entry){
  if(!entry.intent)return;
  const id=entry.intent.id;
  let result;
  try{result=await send({protocol,action:'GET_INSTALL_STATUS',intentId:id,subject:entry.subject});}
  catch(error){
    if(error.code==='E_INTENT_EXPIRED'&&entry.intent?.id===id){
      entry.intent=null;saveIntent(entry);render(entry);
      error.message+=' 原请求结果未在此确认；再次点击安装才会发起新审阅。';
    }
    throw error;
  }
  if(entry.intent?.id!==id)return;
  entry.intent.installation=result.installation;
  const completedAndRemoved=entry.subject.kind==='app'&&result.handoffClosed===true&&
    result.installation==='unknown'&&result.progress==='succeeded'&&result.currentInstallation==='not-installed';
  const labels={installed:'本次安装成功（仅为本次事务回执，不代表当前仍已安装）。请在 OpenDesk 侧边栏核对并打开使用。',review:entry.subject.kind==='app'?appReviewFeedback(result.handoff):'请在 OpenDesk 审阅页核对并确认。',
    cancelled:'本次安装已取消。再次点击安装将发起新审阅。',failed:'本次安装失败。可显式重新发起审阅。',
    unknown:'本次安装结果未知。请核对结果，或显式返回同一审阅；不会自动重装。',installing:'正在安装，请等待并核对结果。'};
  const endedUnknown=result.handoffClosed===true&&result.installation==='unknown';
  feedback(entry,completedAndRemoved?
    '原安装事务已成功结束，当前应用已移除。再次点击安装才会发起新审阅。':endedUnknown?
    '原交接已明确结束，原安装结果仍未知；再次点击安装才会发起新审阅，不会自动重装。':labels[result.installation]+
    (entry.subject.kind==='app'&&result.installation==='unknown'&&result.handoff?' '+appReviewFeedback(result.handoff):'')+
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
      try{await openInstalled(entry,{...landing,proof});}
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
          try{await configuration();await checkInstallation(entry);}catch(error){channel=undefined;showError(error,entry.localStatus);}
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
    await configuration();
    for(const entry of vip){
      const state=await send({protocol,action:'GET_APP_STATUS',subject:entry.subject});
      entry.baseLabel=state.currentInstallation==='installed'&&state.enabled===true?
        (vipContinuation(entry)?'打开应用并继续领取':'打开已安装应用'):'安装到浏览器';
      render(entry);
    }
  }catch{/* A discovery page must remain browsable when no receiver is installed. */}
}
async function perform(entry,operation){
  if(entry.busy)return;
  entry.busy=true;
  const details=handoffDetails(entry.localStatus);
  if(details)details.hidden=true;
  let proposedIntent;
  for(const control of [entry.button,entry.returnButton])if(control)control.disabled=true;
  try{
    await configuration(true);
    if(operation==='primary'&&unresolved(entry)){await checkInstallation(entry);return;}
    if(operation==='primary'&&entry.subject.kind==='app'&&entry.subject.marketId==='opendesk/ai-vip-share'){
      const state=await send({protocol,action:'GET_APP_STATUS',subject:entry.subject});
      if(state.currentInstallation==='installed'&&state.enabled===true){
        const landing=vipContinuation(entry);
        const proof=landing&&await vipResumeProof(location.hash);
        await openInstalled(entry,landing&&proof?{...landing,proof}:null);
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
        ...(proof?{resumeProof:proof}:{})};
      proposedIntent=entry.intent;
      saveIntent(entry);
    }
    // Persist before sending: timeout or navigation must never replay the action.
    render(entry);feedback(entry,'正在打开 OpenDesk 安装审阅…');
    const result=await send({protocol,action:'OPEN_INSTALL_REVIEW',intentId:entry.intent.id,subject:entry.subject});
    // The backend may recover a pre-existing unresolved operation for this subject.
    entry.intent.id=result.intentId;saveIntent(entry);
    feedback(entry,entry.subject.kind==='app'?appReviewFeedback(result.status==='REVIEW_OPENED'?'panel-open':
      result.status==='REVIEW_PENDING'?'panel-opening':'panel-required'):
      '已打开 OpenDesk 安装审阅，请核对并确认；发起审阅不表示已安装。');
  }catch(error){
    // A definite failure to send cannot have created a new review. Keep older
    // intents and any request whose delivery could not be ruled out.
    if(error.code==='E_NO_RECEIVER'&&proposedIntent&&entry.intent===proposedIntent){
      entry.intent=null;
      saveIntent(entry);
    }
    channel=undefined;showError(error,entry.localStatus);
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
  const quickLink=detailLink.querySelector('[data-quick-install]');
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
    linkChannel=await configuration();
    return send({protocol,action,sha256,...fields},linkChannel);
  };
  if(quickLink&&/^\?install=1(?:&open=[01])?$/.test(location.search)&&!location.hash){
    quickLink.hidden=true;
    const reviewControls=$('[data-install-review-controls]');
    const showReview=visible=>{
      if(reviewControls)reviewControls.hidden=!visible;
      if(action)action.hidden=!visible;
      if(status)status.hidden=!visible;
    };
    const subject=entries.find(entry=>entry.button===action)?.subject;
    let installedMessage;
    const reportPresentation=presentation=>{
      openQuickInstall.hidden=!subject||presentation==='APP_OPENED';
      const destinations={APP_OPENED:'已在 OpenDesk 侧边栏打开。',
        NAVIGATION_PENDING:'已向侧边栏发送打开请求。如未显示，请点击「在侧边栏打开」重试。',
        NAVIGATION_BLOCKED:'侧边栏暂未打开此应用，请点击「在侧边栏打开」继续。',
        PANEL_REQUIRED:'请点击「在侧边栏打开」，或从浏览器工具栏打开 GrayDove 后在「扩展」中使用。'};
      report(installedMessage+(destinations[presentation]||'可在 OpenDesk 侧边栏打开。'),'success');
    };
    const finishQuickInstall=result=>{
      showReview(false);
      checkQuickInstall.hidden=true;
      const details=handoffDetails(operationStatus);
      if(details)details.hidden=true;
      const appName=$('main h1')?.textContent.trim();
      const installed=result.status==='ALREADY_INSTALLED'?'应用已安装。':'安装完成。';
      installedMessage=(appName?'「'+appName+'」':'')+installed;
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
      const uncertain=['E_CONNECT','E_CONNECT_TIMEOUT','E_OUTCOME_UNKNOWN','E_RESPONSE','E_HANDOFF'].includes(error.code);
      checkQuickInstall.hidden=!uncertain;
      showReview(!uncertain);
      if(error.code==='E_REVIEW_REQUIRED'&&detailLink.dataset.reviewPermissions)
        error=problem(error.code,error.message+' 本版本声明：'+detailLink.dataset.reviewPermissions+'。');
      showError(error,operationStatus);
    };
    if(action)action.disabled=true;
    showReview(false);
    report('正在核对此固定版本并安装…','pending');
    void runLink('INSTALL_BUNDLED_APP').then(finishQuickInstall,showQuickFailure)
      .finally(()=>{if(action)action.disabled=false;});
    openQuickInstall.addEventListener('click',async event=>{
      if(event.isTrusted!==true||openQuickInstall.hidden||openQuickInstall.disabled)return;
      openQuickInstall.disabled=true;
      try{
        // Send on the click stack so Chrome can open its native panel.
        const result=await send({protocol,action:'OPEN_INSTALLED_APP',subject},linkChannel);
        if(result.status==='PANEL_REQUIRED'){
          report(installedMessage+'请点击浏览器工具栏的 GrayDove 图标，继续打开侧边栏。','success');
        }else reportPresentation(result.status);
      }catch(error){report(installedMessage+error.message,'success');}
      finally{openQuickInstall.disabled=false;}
    });
    checkQuickInstall.addEventListener('click',async event=>{
      if(event.isTrusted!==true||checkQuickInstall.disabled)return;
      checkQuickInstall.disabled=true;
      try{
        const result=await runLink('CHECK_BUNDLED_INSTALL');
        if(result.status==='INSTALLED')finishQuickInstall(result);
        else if(result.status==='INSTALL_OUTCOME_UNKNOWN')report('原安装结果仍待核对，请在 OpenDesk 中查看。','error');
        else{
          report('原快速安装没有成功回执。可查看 OpenDesk 安装入口。','error');
          showReview(true);
        }
      }catch(error){showError(error,operationStatus);}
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
$('#version-select')?.addEventListener('change',event=>{
  const target=event.target?.value;if(target)location?.assign?.(target);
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
void refreshStatuses();
void refreshCurrentVipState();
