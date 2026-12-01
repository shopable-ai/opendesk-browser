import {initChatGPTFilesSettingsUI} from '../../projects/webflow/trusted/chatgpt-files-settings-ui.js';
import {initWebflowMediaVaultSettingsUI} from '../../projects/webflow/trusted/media-vault-settings-ui.js';
import {AGENT_CONFIG_PROTOCOL} from './protocol.js';
import {initAnalyticsConsentControls} from '../analytics/consent-ui.js';
import {createDevelopmentPairingRequest} from './pairing.js';
import {recoverControlFocus} from './control-focus.js';
import {initTrustedPageLocale,subscribeLocale,translate,getLocale} from '../i18n/index.js';
import {LOCAL_AGENT_PROTOCOL,parseLocalAgentCommand} from './local-agent-command.js';
export function initNativeAgentSettings({api=globalThis.chrome,document:doc=globalThis.document,navigate=url=>globalThis.location.assign(url)}={}) {
  initTrustedPageLocale({api,doc,page:'settings'});
  initAnalyticsConsentControls({api,doc});
  initChatGPTFilesSettingsUI({api,document:doc});
  initWebflowMediaVaultSettingsUI({api,document:doc});
  const markdownPermission=doc.getElementById('markdown-viewer-permission');
  if(markdownPermission){
    const refreshMarkdownPermission=()=>{
      const unknown=()=>{markdownPermission.textContent='无法检测权限 / File access status unavailable';};
      try{
        if(typeof api.extension?.isAllowedFileSchemeAccess!=='function'){unknown();return;}
        api.extension.isAllowedFileSchemeAccess(allowed=>{markdownPermission.textContent=api.runtime?.lastError?'无法检测权限 / File access status unavailable':allowed?'已允许访问文件网址 / File URL access enabled':'尚未授权，请按上方指引开启 / File URL access disabled';});
      }catch{unknown();}
    };
    doc.getElementById('markdown-viewer-permission-refresh')?.addEventListener('click',refreshMarkdownPermission);
    doc.defaultView?.addEventListener('focus',refreshMarkdownPermission);
    refreshMarkdownPermission();
  }
  const status=doc.getElementById('bridge-status');
  const caption=doc.getElementById('bridge-caption');
  const toggle=doc.getElementById('bridge-toggle');
  const refresh=doc.getElementById('bridge-refresh');
  const feedback=doc.getElementById('bridge-feedback');
  const diagnostics=doc.getElementById('bridge-details');
  const connectionCard=doc.querySelector('.connection-status');
  const pair=doc.getElementById('bridge-pair');
  const showFeedback=value=>{
    feedback.textContent=value||'';
    feedback.hidden=!value;
  };
  const controls=pending=>{toggle.disabled=pending||!lastState;refresh.disabled=pending;};
  doc.getElementById('http-relay-open')?.addEventListener('click',()=>navigate(api.runtime.getURL('native-agent/http-relay.html')));
  doc.getElementById('workspace-open')?.addEventListener('click',()=>api.tabs.create({
    url:api.runtime.getURL('native-agent/workspace.html')
  }));
  async function request(type,fields={}) {
    const response=await api.runtime.sendMessage({protocol:AGENT_CONFIG_PROTOCOL,type,...fields});
    if (!response?.ok) throw response?.error || {code:'E_EFFECT_UNKNOWN',message:'未收到设置回执'};
    return response.data;
  }
  const prepare=doc.getElementById('local-agent-prepare');
  if(prepare){
    const workspace=doc.getElementById('local-agent-workspace');
    const task=doc.getElementById('local-agent-task-prompt');
    const make=doc.getElementById('local-agent-make-prompt');
    const copy=doc.getElementById('local-agent-copy-prompt');
    const refresh=doc.getElementById('local-agent-workspaces-refresh');
    const note=doc.getElementById('local-agent-prepare-status');
    const clearPrompt=()=>{copy.hidden=true;copy.value='';make.disabled=!workspace.value||!task.value.trim();};
    async function refreshWorkspaces(){
      if(refresh.disabled)return;
      refresh.disabled=true;
      workspace.disabled=true;
      make.disabled=true;
      const original=workspace.value;
      try{
        const rows=await request('local-agent.workspaces');
        const options=rows.map(row=>{
          const option=doc.createElement('option');
          option.value=row.workspaceId;option.textContent=row.name+' · '+row.workspaceId;
          return option;
        });
        const placeholder=doc.createElement('option');
        placeholder.textContent='选择工作区';placeholder.value='';
        workspace.replaceChildren(placeholder,...options);
        workspace.value=rows.some(row=>row.workspaceId===original)?original:'';
        workspace.disabled=!rows.length;
        note.textContent=rows.length?'':'当前连接没有可写工作区。请先按下方步骤添加。';
      }catch{
        workspace.replaceChildren();
        note.textContent='未能读取工作区。检查本机连接后，点击「刷新工作区」。';
      }finally{refresh.disabled=false;clearPrompt();}
    }
    refresh.addEventListener('click',event=>{if(event.isTrusted)void refreshWorkspaces();});
    prepare.addEventListener('toggle',()=>{if(prepare.open&&workspace.disabled)void refreshWorkspaces();});
    workspace.addEventListener('change',clearPrompt);
    task.addEventListener('input',clearPrompt);
    make.addEventListener('click',event=>{
      if(!event.isTrusted||make.disabled)return;
      const instruction=task.value.trim();
      const command={protocol:LOCAL_AGENT_PROTOCOL,requestId:crypto.randomUUID(),taskId:crypto.randomUUID(),
        action:'create',agent:'codex',workspaceId:workspace.value,returnMode:'none',
        title:'Web Flow 本机 Codex',prompt:instruction};
      const json=JSON.stringify(command);
      if(!parseLocalAgentCommand(json)){
        note.textContent='工作区或任务说明无效。请检查后重新生成提示词。';return;
      }
      copy.value='仅原样回复下面的 JSON，放在一个 json 代码块里。'+
        '不要自行执行任务、调用工具或添加文字。'+json;
      copy.hidden=false;copy.focus();copy.select();
      note.textContent='已选中提示词。复制后在 ChatGPT 新对话中粘贴并发送一次，随后审阅生成的本机命令。';
    });
  }
  const localAgentStatus=doc.getElementById('local-agent-status');
  const localAgentList=doc.getElementById('local-agent-recent');
  if(localAgentStatus&&localAgentList){
    const details=doc.getElementById('local-agent-disclosure'), heading=doc.getElementById('local-agent-disclosure-heading');
    const target=doc.getElementById('local-agent-disclosure-target'), preview=doc.getElementById('local-agent-disclosure-text');
    const allow=doc.getElementById('local-agent-disclosure-allow'), deny=doc.getElementById('local-agent-disclosure-deny');
    const reviewStatus=doc.getElementById('local-agent-disclosure-status');
    const inspection=doc.getElementById('local-agent-inspection');
    const inspectionIdentity=doc.getElementById('local-agent-inspection-identity');
    const inspectionOutput=doc.getElementById('local-agent-inspection-output');
    const inspectionStatus=doc.getElementById('local-agent-inspection-status');
    let running=false,closed=false,timer,previous,review,reviewBusy=false;
    let inspecting=false,inspectionEpoch=0;
    function clearInspection(){
      inspectionEpoch++;
      if(!inspection)return;
      inspection.hidden=true;inspectionIdentity.textContent='';inspectionOutput.textContent='';
    }
    async function inspect(event,requestId){
      if(!event.isTrusted||closed||inspecting||!inspection)return;
      inspecting=true;clearInspection();
      const epoch=inspectionEpoch;
      inspectionStatus.textContent='正在查询原请求 '+requestId+'…';
      try{
        const result=await request('local-agent.inspect',{requestId});
        if(closed||epoch!==inspectionEpoch)return;
        inspectionIdentity.textContent='请求 '+result.requestId+' · 任务 '+result.taskId+
          (result.threadId?' · Codex 对话 '+result.threadId:'');
        inspectionOutput.textContent=result.output||'此任务暂无可读的本机答复。';
        inspection.hidden=false;
        const status=translate('localAgent.status.'+result.status);
        inspectionStatus.textContent=result.status==='outcome_unknown'?
          '执行结果仍未确认。请保留原请求编号，可再次查询。':status;
        if(result.output)inspectionOutput.focus();
      }catch(error){
        if(closed||epoch!==inspectionEpoch)return;
        inspectionStatus.textContent=error?.code==='E_LOCAL_AGENT_INSPECTION_UNSUPPORTED'?
          '当前 Native Host 版本不支持本机结果查询。请更新本机 OpenDesk 运行时。':
          '未能确认原请求 '+requestId+'。检查本机连接和原工作区授权后，再查询同一请求。';
      }finally{inspecting=false;if(!closed)void refreshLocalAgent();}
    }
    function closeReview(){
      review=undefined;
      if(!details)return;
      details.hidden=true;
      target.textContent='';preview.textContent='';
    }
    async function openReview(event,requestId){
      if(!event.isTrusted||reviewBusy||closed||!details)return;
      reviewBusy=true;closeReview();reviewStatus.textContent='';
      try{
        const {text,digest,url}=await request('local-agent.disclosure.read',{requestId});
        if(closed)return;
        review={requestId,digest};
        heading.textContent=translate('localAgent.disclosure.heading');
        target.textContent=url;preview.textContent=text;
        allow.textContent=translate('localAgent.disclosure.allow');deny.textContent=translate('localAgent.disclosure.deny');
        details.hidden=false;preview.focus();
      }catch{reviewStatus.textContent=translate('localAgent.disclosure.unavailable');}
      finally{reviewBusy=false;}
    }
    async function decideReview(event,permitted){
      if(!event.isTrusted||!review||reviewBusy||closed)return;
      reviewBusy=true;
      const {requestId,digest}=review;
      closeReview();
      try{
        await request('local-agent.disclosure.decide',{requestId,digest,allow:permitted});
        reviewStatus.textContent=translate(permitted?'localAgent.delivery.attempted':'localAgent.delivery.refused');
      }catch{reviewStatus.textContent=translate('localAgent.disclosure.unavailable');}
      finally{reviewBusy=false;void refreshLocalAgent();}
    }
    allow?.addEventListener('click',event=>void decideReview(event,true));
    deny?.addEventListener('click',event=>void decideReview(event,false));
    async function refreshLocalAgent(){
      if(running||closed||doc.hidden)return;
      running=true;
      try{
        const rows=await request('local-agent.recent');
        if(closed||doc.hidden)return;
        const count=rows.length;
        const status=translate(count?'localAgent.recent':'localAgent.empty',{count});
        if(localAgentStatus.textContent!==status)localAgentStatus.textContent=status;
        const items=rows.map(row=>{
          const delivery=translate('localAgent.delivery.'+row.delivery);
          const state=translate('localAgent.status.'+row.status);
          const event=row.eventSeq===undefined?'':translate('localAgent.event',{count:row.eventSeq});
          return {text:row.requestId+' · '+[state,event,delivery].filter(Boolean).join(' · '),
            requestId:row.requestId,disclosure:row.delivery==='reviewRequired',inspect:row.inspect,status:row.status};
        });
        if(review&&!items.some(row=>row.requestId===review.requestId&&row.disclosure))closeReview();
        const snapshot=JSON.stringify(items);
        if(snapshot===previous)return;
        previous=snapshot;
        localAgentList.replaceChildren(...items.map(item=>{
          const row=doc.createElement('li');
          row.dataset.localAgentRequestId=item.requestId;
          row.textContent=item.text;
          if(inspection&&item.inspect){
            const button=doc.createElement('button');
            button.type='button';button.className='secondary';
            button.textContent=item.status==='completed'?'查看本机结果':'查询原请求';
            button.addEventListener('click',event=>void inspect(event,item.requestId));
            row.append(' ',button);
          }
          if(details&&item.disclosure){
            const button=doc.createElement('button');
            button.type='button';button.className='secondary';
            button.textContent=translate('localAgent.disclosure.open');
            button.addEventListener('click',event=>void openReview(event,item.requestId));
            row.append(' ',button);
          }
          return row;
        }));
      }catch{
        if(closed||doc.hidden)return;
        const status=translate('localAgent.readFailed');
        if(localAgentStatus.textContent!==status)localAgentStatus.textContent=status;
        closeReview();
        if(previous!==undefined)localAgentList.replaceChildren();
        previous=undefined;
      }finally{running=false;}
    }
    function observeLocalAgent(){
      clearInterval(timer);
      if(closed||doc.hidden)return;
      void refreshLocalAgent();
      timer=setInterval(refreshLocalAgent,2000);
    }
    doc.addEventListener('visibilitychange',observeLocalAgent);
    doc.defaultView?.addEventListener('pagehide',()=>{closed=true;clearInterval(timer);closeReview();clearInspection();});
    doc.defaultView?.addEventListener('pageshow',()=>{closed=false;observeLocalAgent();});
    observeLocalAgent();
  }
  let settleTimer,connectingPolls=0,lastState=null,busy=false,statusEpoch=0;
  const renderState=state=>{
    toggle.checked=Boolean(state.enabled);
    const lastSeen=Number.isSafeInteger(state.lastConnectedAt)&&state.lastConnectedAt>0
      ?new Date(state.lastConnectedAt).toLocaleString(getLocale(),{dateStyle:'short',timeStyle:'short'}):null;
    let heading,description,connection='offline';
    if(!state.enabled){
      heading=translate('settings.statusOff');
      description=lastSeen?translate('settings.captionPastOff',{time:lastSeen}):translate('settings.captionOff');
    }else if(state.nativeConnected){
      heading=translate('settings.connected');
      description=translate('settings.captionOnline');
      connection='online';
    }else if(state.requiresReload){
      heading=translate('settings.statusReload');
      description=translate('settings.captionReload');
    }else if(state.connecting){
      heading=translate('settings.statusConnecting');
      description=translate('settings.captionConnecting');
      connection='connecting';
    }else{
      heading=translate('settings.statusOffline');
      description=(lastSeen?translate('settings.captionPastOffline',{time:lastSeen}):'')+' '+translate('settings.captionOffline');
    }
    status.textContent=heading;
    caption.textContent=description;
    connectionCard.dataset.connection=connection;
    diagnostics.textContent=[
      translate('settings.stateAgent',{state:translate(state.enabled?'settings.enabled':'settings.disabled')}),
      translate('settings.stateHost',{state:state.nativeConnected?translate('settings.connected'):
        state.requiresReload?translate('settings.requiresReload'):
          state.connecting?translate('settings.trying'):translate('settings.notConnected')}),
      translate('settings.hostCount',{count:state.hostCount}),
      translate('settings.extensionId',{id:state.extensionId}),
      ...(state.nativeConnectionId?[translate('settings.nativeConnectionId',{id:state.nativeConnectionId})]:[]),
      ...(lastSeen?[translate('settings.diagnosticLastSeen',{time:lastSeen})]:[])
    ].join('\n');
    if(!busy)toggle.disabled=false;
  };
  const fail=error=>{
    lastState=null;toggle.disabled=true;
    status.textContent=translate('settings.statusUnknown');
    caption.textContent=translate('settings.captionUnknown');
    connectionCard.dataset.connection='unknown';
    showFeedback((error?.code||'E_NATIVE_NOT_READY')+'：'+(error?.message||error));
  };
  const unsubscribeLocale=subscribeLocale(()=>{if(lastState)renderState(lastState);});
  globalThis.addEventListener?.('pagehide',unsubscribeLocale,{once:true});
  async function update() {
    clearTimeout(settleTimer);settleTimer=null;
    const epoch=++statusEpoch;
    const state=await request('status');
    if(epoch!==statusEpoch)return;
    if(typeof state?.enabled!=='boolean'||typeof state.nativeConnected!=='boolean')
      throw {code:'E_NATIVE_STATUS',message:translate('settings.invalidStatus')};
    lastState=state;
    renderState(state);
    showFeedback('');
    // An in-progress Native hello is observed only for a bounded time in this
    // visible Options document; there is no background polling or authorization.
    if(state.connecting&&connectingPolls++<6){
      settleTimer=setTimeout(()=>{
        if(!doc.hidden)void update().catch(fail);
      },650);
    }else connectingPolls=0;
  }
  toggle.addEventListener('change',event=>{
    // Native permission prompts must originate in the original trusted gesture.
    if(!event.isTrusted||busy||!lastState){
      toggle.checked=Boolean(lastState?.enabled);return;
    }
    const wantEnabled=toggle.checked;
    if(wantEnabled===lastState.enabled)return;
    const restoreFocus=recoverControlFocus(doc);
    // This call MUST precede the first await / Promise callback.
    statusEpoch++;
    clearTimeout(settleTimer);
    const permission=wantEnabled?api.permissions.request({permissions:['nativeMessaging']}):null;
    busy=true;controls(true);restoreFocus.disabled();showFeedback('');
    (async()=>{
      if(wantEnabled&&!await permission)
        throw {code:'E_PERMISSION_REQUIRED',message:translate('settings.permissionRequired')};
      await request(wantEnabled?'enable':'disable');
      connectingPolls=0;await update();
    })().catch(async error=>{
      // A lost/unknown enable acknowledgement must never be treated as a
      // confirmed rollback. Read back the one existing settings authority.
      try{await update();}catch(readError){fail(readError);}
      if(lastState)toggle.checked=Boolean(lastState.enabled);
      showFeedback((error?.code||'E_NATIVE_CONFIG')+'：'+(error?.message||error));
    }).finally(()=>{
      busy=false;controls(false);restoreFocus.restore();
    });
  });
  refresh.addEventListener('click',()=>{
    connectingPolls=0;showFeedback('');void update().catch(fail);
  });
  const checkOnReturn=()=>{
    if(busy||doc.hidden)return;
    connectingPolls=0;void update().catch(fail);
  };
  doc.addEventListener('visibilitychange',checkOnReturn);
  doc.defaultView?.addEventListener('focus',checkOnReturn);
  const onNativePermissionChanged=permissions=>{
    if(permissions?.permissions?.includes('nativeMessaging'))checkOnReturn();
  };
  function observeNativePermissions(){
    api.permissions?.onAdded?.addListener(onNativePermissionChanged);
    api.permissions?.onRemoved?.addListener(onNativePermissionChanged);
  }
  observeNativePermissions();
  doc.defaultView?.addEventListener('pagehide',()=>{
    api.permissions?.onAdded?.removeListener(onNativePermissionChanged);
    api.permissions?.onRemoved?.removeListener(onNativePermissionChanged);
  });
  doc.defaultView?.addEventListener('pageshow',event=>{if(event.persisted)observeNativePermissions();});
  pair?.addEventListener('click',event=>{
    if(!event.isTrusted){event.preventDefault();return;}
    try{
      const pairing=createDevelopmentPairingRequest(api.runtime.id);
      showFeedback(translate('settings.pairWait',{id:api.runtime.id}));
      navigate(pairing.url);
    }catch(error){
      event.preventDefault();
      showFeedback(translate('settings.pairFailure',{error:error.message}));
    }
  });
  void update().catch(fail);
}
