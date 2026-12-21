import {taskDelegationReview} from '../platform/tasks/delegation-contract.js';
import {appControllerReview} from '../platform/tasks/app-controller-contract.js';
import {loadMarketTool} from './distribution.js';
import {loadReviewIntent,consumeReviewIntent,settleReviewIntent,cancelReviewIntent,closeUnjournaledReview,marketError} from './intent.js';
import {claimMarketReview} from './panel.js';
import {readMarketInstallStatus,marketExpectedIdentity} from './status.js';
import {getInstalledSidebarTools,installReviewedSidebarTool,recoverMarketOperation,sameSidebarToolPackage,MARKET_OPERATIONS_STORE,
  checkInstalledAppPage,sidebarToolInstallChromePermissions} from '../ui/sidebar-tools/installation.js';
import {FOCUS_ID,FOCUS_CAPABILITY} from '../../projects/stay-focus/trusted/policy.js';
import {probeStayFocusService} from '../../projects/stay-focus/trusted/tool-host.js';
import {createChromePermissionConsent} from '../platform/chrome/permission-gate.js';
import {inspectUserScriptsAccess,userScriptsSettingsURL} from '../ui/user-scripts-access.js';
import {usesFixedSendQueue} from '../scripting/user-scripts/fixed-send-queue.js';

// A fixed privileged service is a release prerequisite, not a sandbox right.
export async function verifyMarketplaceToolRuntime({api,tool}){
  if(!tool?.capabilities?.includes(FOCUS_CAPABILITY))return null;
  if(tool.id!==FOCUS_ID)throw marketError('E_TOOL_RUNTIME_UNAVAILABLE','此应用未获可信专注后台能力。');
  return probeStayFocusService({api,tool});
}

// Transaction owner for the existing ImportSheet. Presentation receives text
// and bounded actions only; dynamic package JS remains in the original sandbox.
export function createMarketInstallReview({api=globalThis.chrome,reviewId,lockManager=globalThis.navigator?.locks,
  onChange=()=>{},onClose=()=>{},assertOwner=()=>claimMarketReview(api,reviewId),
  assertCanInstall=()=>{},openInstalledApp=null,pageClient=null}={}){
  let handoff,candidate,baseline,operation,status,pendingOwner,closed=false;
  const pageConsent=api.permissions?createChromePermissionConsent({api}):null;
  let model={title:'安装应用',phase:'loading',message:'正在核对本机安装交接…',summary:[],technical:[],actions:[],busy:false};
  let actions=new Map();
  const publish=patch=>{model={...model,...patch};if(!closed)onChange(model);};
  const say=message=>publish({message});
  function controls(items){actions=new Map(items.map(([id,label,run])=>[id,run]));publish({actions:items.map(([id,label])=>({id,label}))});}
  function close(){closed=true;pageConsent?.dispose();onClose();}
  function finish(){if(model.busy)return false;close();return true;}
  async function localState(){
    handoff=await loadReviewIntent(api,reviewId);
    if(handoff.subject.kind!=='app')throw marketError('E_INTENT_FIELDS','套装请使用原批次审阅入口。');
    operation=((await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE]||{})[handoff.operationId];
    status=await readMarketInstallStatus(api,handoff);
  }
  const readOnly=()=>handoff.consumedAt!==null||handoff.recoveryOnly||Boolean(operation)||status.installation!=='review';
  async function scriptStatus(){
    const available=await inspectUserScriptsAccess(api,{confirmSwitch:true}).catch(()=>null);
    return {state:available===true?'available':available===false?'off':'unknown'};
  }
  async function scriptAction(id){
    const url=userScriptsSettingsURL(api);
    if(id==='script-settings'){
      try{
        if(!url)throw Error();
        await api.tabs.create({url});
        publish({scripts:{...model.scripts,settingsFailed:false}});
      }catch{publish({scripts:{...model.scripts,settingsFailed:true,settingsURL:url}});}
      return;
    }
    const scripts=await scriptStatus();
    if(closed)return;
    // Before installation this is strictly a read-only Chrome probe. For an
    // installed companion only an explicit click may check the original owner.
    if(!pendingOwner||scripts.state!=='available'){
      publish({scripts:{...scripts,checked:true}});return;
    }
    try{
      await localState();
      if(closed)return;
      if(status.installation!=='installed'||!status.enabled||operation?.installEpoch!==pendingOwner.installEpoch||
        operation.toolId!==pendingOwner.toolId||operation.sha256!==pendingOwner.packageHash)throw Error();
      const result=await checkInstalledAppPage(pageClient,pendingOwner);
      if(closed)return;
      if(result.nativeState!=='registered')throw Error();
      const checked=await recoverMarketOperation({api,lockManager,operationId:handoff.operationId,
        expectedIdentity:marketExpectedIdentity(handoff,operation),pageClient});
      if(checked.verifiedPage?.nativeState!=='registered'||checked.verifiedPage.owner.installEpoch!==pendingOwner.installEpoch)throw Error();
      pendingOwner=null;
      publish({scripts:{state:'registered'},message:'已安装，Chrome 已注册网页脚本。请打开适用网页，已打开的网页请先保存内容再刷新。'});
    }catch{publish({scripts:{...scripts,checkFailed:true}});}
  }
  function showOpen(){
    const identical=Boolean(candidate&&baseline&&sameSidebarToolPackage(baseline,candidate.tool));
    const updated=Boolean(candidate&&baseline&&!identical);
    const outcome=identical?'当前已安装此版本':updated?'更新完成':'安装完成';
    publish({phase:'installed',message:outcome+' · 已核对本机 v'+status.installedVersion+'。'+
      (status.enabled===false?'应用保持停用，请在已安装列表中恢复后使用。':
        pendingOwner?'侧栏可用，网页功能待开启。无需重新安装。':'点击“打开使用”进入应用。'),
      summary:[],technical:[]});
    const items=[];
    if(status.enabled===true)items.push(['open','打开使用',async()=>{
      // A painted success is not authority: recheck committed identity and enablement.
      await localState();
      if(status.installation!=='installed'||status.installedVersion!==handoff.subject.version||status.enabled!==true)
        throw marketError('E_NOT_INSTALLED','本次安装身份或启用状态已变化，请核对原结果。');
      const id=handoff.subject.marketId.split('/')[1];
      const sha256=handoff.sha256||operation?.sha256;
      if(!/^[a-f0-9]{64}$/.test(sha256||'')||!openInstalledApp||
        !await openInstalledApp({marketId:handoff.subject.marketId,id,
          version:handoff.subject.version,sha256}))
        throw marketError('E_APP_OPEN_DEFERRED','安装已完成，但尚未打开应用；请检查侧边栏的未保存内容与安装状态后重试。');
      close();
    }]);
    items.push(['done','完成',close]);
    controls(items);
  }
  function recoveryControls(){
    if(status.installation==='installed'){showOpen();return;}
    if(status.installation==='cancelled'){
      publish({phase:'cancelled',scripts:null,message:'已取消，未提交安装。'});controls([['done','完成',close]]);return;
    }
    const items=[['recover','核对原安装结果',recover]];
    if(handoff.consumedAt!==null&&!operation&&handoff.settledAt===null)
      items.push(['end','结束此交接（安装结果未知）',async()=>{
        await assertOwner();
        await closeUnjournaledReview({api,lockManager,reviewId,operationId:handoff.operationId,subject:handoff.subject,approved:true});
        await localState();publish({phase:'unknown',message:'已结束此交接，安装结果仍未知；未标记成功或取消。'});
        controls([['done','完成',close]]);
      }]);
    items.push(['later','稍后继续',close]);controls(items);
  }
  function retryControls(){controls([['reload','重新加载审阅',loadCandidate],['cancel','取消安装',cancel]]);}
  async function failed(error){
    let message=(error.code||'E_INSTALL')+'：'+error.message;
    const terminalSource=['E_DOCUMENT','E_PANEL_TARGET','E_INTENT_EXPIRED'].includes(error?.code);
    if(handoff){try{await localState();if(readOnly())recoveryControls();else if(terminalSource)controls([['done','关闭',close]]);else retryControls();}
      catch(localError){controls([['recover','核对原安装结果',recover]]);message+=' 本机记录读取失败：'+localError.message;}}
    else controls(terminalSource?[['done','关闭',close]]:[['reload','重新加载审阅',loadCandidate]]);
    const needsSettings=handoff&&status&&!readOnly()&&['E_USER_SCRIPTS_UNAVAILABLE','E_APP_PAGE_REVOCATION_REQUIRES_USER_SCRIPTS'].includes(error.code);
    publish({phase:'error',message,scripts:needsSettings?await scriptStatus():null});
  }
  async function cancel(){
    await assertOwner();
    await cancelReviewIntent({api,lockManager,reviewId});await localState();
    if(status.installation!=='cancelled')throw marketError('E_OUTCOME_UNKNOWN','取消记录尚未核对，请核对原结果。');
    recoveryControls();
  }
  async function recover(){
    await localState();
    let verifiedPage;
    if(operation){
      ({verifiedPage}=await recoverMarketOperation({api,lockManager,operationId:handoff.operationId,expectedIdentity:marketExpectedIdentity(handoff,operation),pageClient}));
      await settleReviewIntent({api,lockManager,reviewId});await localState();
    }
    pendingOwner=status.installation==='installed'&&status.enabled&&verifiedPage?.nativeState==='waiting-user-scripts'?
      verifiedPage.owner:null;
    const labels={review:'尚未提交',failed:'安装失败',unknown:'安装结果未知',installing:'安装中'};
    publish({phase:status.installation,scripts:pendingOwner?await scriptStatus():null,message:'本次请求：'+(labels[status.installation]||'待核对')+'。'+
      (status.installedVersion?'当前本机版本：v'+status.installedVersion+'。':'')+'不会重复提交安装。'});
    recoveryControls();
  }
  async function commit(){
    await localState();if(readOnly()){await recover();return;}
    await assertOwner();if(closed)return;
    await assertCanInstall(candidate.tool.id);if(closed)return;
    publish({phase:'installing',scripts:null,message:'正在安装所选固定版本…'});
    const latest=await loadMarketTool(handoff.subject,{api,origin:handoff.origin});
    if(closed)return;
    if(latest.release.sha256!==candidate.release.sha256||!sameSidebarToolPackage(latest.tool,candidate.tool))
      throw marketError('E_PACKAGE_IDENTITY','发行内容在审阅后变化，未提交安装。请重新选择版本。');
    await verifyMarketplaceToolRuntime({api,tool:candidate.tool});
    if(closed)return;
    const result=await installReviewedSidebarTool({api,lockManager,candidate:candidate.tool,baseline,reviewApproved:true,pageClient,
      market:{marketId:handoff.subject.marketId,sha256:candidate.release.sha256,operationId:handoff.operationId},
      approveSourceChange:()=>true,approveUpdate:()=>true,
      commitIntent:async()=>{
        if(closed)throw marketError('E_REVIEW_CLOSED','安装面板已关闭，未提交安装。');
        // Verify the exact real panel owner and source document immediately
        // before the original one-time consume marker, under its existing lock.
        const claimed=await assertOwner();
        await assertCanInstall(candidate.tool.id);
        if(closed)throw marketError('E_REVIEW_CLOSED','安装面板已关闭，未提交安装。');
        handoff=await consumeReviewIntent({api,lockManager,reviewId,operationId:handoff.operationId,
          subject:handoff.subject,sha256:candidate.release.sha256,
          panelOwnerDocumentId:claimed?.panelTarget?.owner?.documentId,
          assertReady:()=>{
            if(closed)throw marketError('E_REVIEW_CLOSED','安装面板已关闭，未提交安装。');
            return assertCanInstall(candidate.tool.id);
          },
          validate:async()=>{await assertCanInstall(candidate.tool.id);return assertOwner();}});
      }});
    if(!['installed','already-installed'].includes(result.state))throw marketError('E_OUTCOME_UNKNOWN','安装结果尚未确认。');
    await recover();
    if(status.installation!=='installed')throw marketError('E_OUTCOME_UNKNOWN','本次安装结果尚未核对，请核对原结果。');
  }
  async function loadCandidate(){
    await localState();
    if(readOnly()){await recover();return;}
    await assertOwner();if(closed)return;
    candidate=await loadMarketTool(handoff.subject,{api,origin:handoff.origin});if(closed)return;
    baseline=(await getInstalledSidebarTools(api)).find(tool=>tool.id===candidate.tool.id)||null;
    const page=candidate.tool.pageModule;
    if(page&&!pageClient?.request)
      throw marketError('E_HOST_UNAVAILABLE','应用网页安装服务未连接，请重新打开 OpenDesk。');
    const chromePermissions=sidebarToolInstallChromePermissions(candidate.tool);
    if(chromePermissions){
      if(!pageConsent)throw marketError('E_HOST_UNAVAILABLE','浏览器权限服务未连接，请重新打开 OpenDesk。');
      const prepared=await pageConsent.prepare(chromePermissions);
      if(closed)return;
      if(!prepared)throw marketError('E_PERMISSION_CHECK_REQUIRED','浏览器权限状态已变化，请重新加载审阅。');
    }
    const fixed=page&&usesFixedSendQueue(candidate.tool.id,page);
    const scripts=page&&!fixed?await scriptStatus():null;
    if(closed)return;
    const pageReview=page?'\n网页模块：在 '+page.pageRules.matches.join('、')+' 自动运行。'+
      (page.pageRules.excludeMatches.length?'排除 '+page.pageRules.excludeMatches.join('、')+'；':'')+
      (page.siteAccess==='per-document'?'仅在 Chrome 已允许访问的站点运行，安装或更新不会申请网站访问权限。':'')+
      (fixed?'固定网页入口。':'仅顶层 '+page.pageRules.world+' / '+page.pageRules.runAt+'。')+
      '关闭侧栏后仍可运行。停用或卸载应用会同时停止网页模块。':'';
    const capability=cap=>cap==='storage.local'?'在本机保存此应用的数据':cap==='page.module'?'在已审阅网站自动运行应用内网页模块':cap==='tasks.run'?'运行固定任务、读取结果及停止原实例':cap==='controllers.run'?'运行应用包内已审阅的网页自动化、读取结果及停止原实例':'使用受限能力（'+cap+'）';
    const menuReview=chromePermissions?.permissions?.includes('contextMenus')?
      '\n确认安装时授权启用 Chrome 标签栏右键菜单，可在 TabDepot 设置中关闭。':'';
    const overview=candidate.tool.description+taskDelegationReview(candidate.tool)+appControllerReview(candidate.tool)+menuReview;
    const description=overview+pageReview;
    const capabilityCodes=[...candidate.tool.capabilities];
    const addedCodes=capabilityCodes.filter(cap=>!baseline?.capabilities.includes(cap));
    const removedCodes=(baseline?.capabilities??[]).filter(cap=>!capabilityCodes.includes(cap));
    const capabilities=capabilityCodes.map(capability),addedCapabilities=addedCodes.map(capability);
    // Projection only: these fields come from the already validated, digest-pinned
    // package and the existing local enable record. No new install authority.
    publish({title:candidate.tool.title,phase:'review',scripts,details:{
      id:handoff.subject.marketId,version:candidate.tool.version,
      previousVersion:baseline?.version??null,origin:handoff.origin,
      description,overview,capabilities,addedCapabilities,
      page:page?{matches:page.pageRules.matches,excluded:page.pageRules.excludeMatches,
        origins:chromePermissions?.origins,runAt:page.pageRules.runAt,fixed}:null,
      capabilityCodes,addedCodes,removedCodes,
      packageBytes:candidate.release.bytes,sha256:candidate.release.sha256,
      previousDisabled:Boolean(baseline&&status.enabled===false),
      previousEnableKnown:Boolean(baseline&&typeof status.enabled==='boolean'),
      identicalInstalledPackage:Boolean(baseline&&sameSidebarToolPackage(baseline,candidate.tool))
    },summary:[
      '固定版本：v'+candidate.tool.version+(baseline?' · 当前 v'+baseline.version+'，保留工具数据':''),
      '来源：'+handoff.origin+'（本扩展配置的市场）',description,
      '申请能力：'+(candidate.tool.capabilities.map(capability).join('、')||'无'),
      '新增能力：'+(candidate.tool.capabilities.filter(cap=>!baseline?.capabilities.includes(cap)).map(capability).join('、')||'无'),
      '应用在受限沙箱中运行。网站或敏感能力仍按原权限检查；安装后无需再次启用，已停用的应用更新后保持停用。',
      ...(baseline?['本次确认会替换此 ID 的已安装代码，请核对来源和能力。']:[])],
      technical:[handoff.subject.marketId,'SHA-256：'+candidate.release.sha256,'能力标识：'+candidate.tool.capabilities.join('、'),
       ...(page?['网页程序：'+page.programId+' · v'+page.version+' · Revision '+page.revision+' · '+page.entryFormat,
         '网页源码 SHA-256：'+page.sourceHash,'网页安装包 SHA-256：'+page.packageHash]:[]),
       ...(Number.isSafeInteger(candidate.release.bytes)&&candidate.release.bytes>0?
         ['安装包字节：'+candidate.release.bytes]:[])],
      message:'请确认安装版本、来源和权限。'});
    controls([['commit',baseline?'确认更新':'确认安装',commit],['cancel','取消安装',cancel]]);
  }
  const ready=loadCandidate().catch(failed);
  return {ready,getSnapshot:()=>model,dismiss:finish,
    async act(id,event){
      if(id==='script-settings'||id==='script-check'){
        if(closed||model.busy||event?.isTrusted!==true||!model.scripts||model.scripts.checkFailed||model.scripts.state==='registered'||
          !['review','installed','error'].includes(model.phase))return;
        publish({busy:true});
        try{await scriptAction(id);}finally{publish({busy:false});}
        return;
      }
      const run=actions.get(id);if(!run||model.busy||closed)return;
      publish({busy:true});
      try{
        // The original gate must request missing permissions in the trusted click
        // stack, before local state, ownership, downloads or any other await.
        const page=candidate?.tool.pageModule,perDocument=page?.siteAccess==='per-document';
        if(id==='commit'&&perDocument&&event?.isTrusted!==true)
          throw marketError('E_GESTURE','请在 OpenDesk 审阅页点击确认。');
        const chromePermissions=id==='commit'?sidebarToolInstallChromePermissions(candidate?.tool):null;
        const permission=chromePermissions?pageConsent.confirm(event,chromePermissions):null;
        if(permission)await permission;
        await run();
      }catch(error){await failed(error);}finally{publish({busy:false});}
    },
    // Document destruction is NOT cancellation. In-flight installer outcomes
    // are recovered from the existing intent/journal, never resubmitted.
    dispose(){closed=true;pageConsent?.dispose();}
  };
}
