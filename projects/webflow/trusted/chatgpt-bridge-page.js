import {createChatGPTBridgeSite} from '../../../src/native-agent/chatgpt-bridge-site.js';
import {digestUtf8} from '../../../src/platform/protocol.js';
import {createChatGPTTaskDiscovery} from '../../../src/native-agent/chatgpt-task-discovery.js';
import {chatGPTConversationId,inspectChatGPTEditsOnPage} from '../../../src/native-agent/workspace-chatgpt.js';
import {validateChatGPTTaskIntent,CHATGPT_TASK_INTENT_PROTOCOL,validateChatGPTTaskRequest,CHATGPT_TASK_REQUEST_PROTOCOL,FIXED_PAGE_TASK_ID,BAIDU_TASK_ID,FIXED_PAGE_URL,baiduSearchTarget} from '../../../src/native-agent/chatgpt-task-request.js';
import {validateWebFlowTaskIntent,validateWebFlowTaskIntentV2,WEBFLOW_TASK_INTENT_PROTOCOL,
  WEBFLOW_TASK_INTENT_V2_PROTOCOL} from '../../../src/native-agent/chatgpt-task-request.js';
import {CHATGPT_BRIDGE_PROTOCOL} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {createLegacyChatGPTTaskPanel} from './legacy-chatgpt-panel.js';
import {initWebFlowPagePanel} from './page-panel-ui.js';
import {chatGPTConversationRoute} from './chatgpt-conversation-route.js';

const fail=(code,message)=>Object.assign(new Error(message),{code});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const RECONCILE_INTERVAL_MS=5000;
const COLLECTOR_GAP_MS=10000;
const MAX_DELIVERY_BYTES=8192;
const REFRESH_PROBE_TTL_MS=10000;
const DRAFT_HANDOFF_KEY=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/iu;
const CONVERSATION_HELP='尚未触发新请求。保持同窗口 Web Flow 侧栏打开，可在空白 ChatGPT 对话直接发送指令；已有精确批准且自动运行开启时，新完整任务协议将自动执行。';
const REQUEST_HELP='尚未触发新请求。已有精确批准且自动运行开启时，发送新指令并等待完整任务协议即可自动执行，无需建立请求或再次批准。';
const INSTALLED_CHOICE='__installed__';
const activeBridgeDocuments=new WeakSet(); // hidden UI cannot serve as document singleton
const diagnosticKey=()=>{
  try{return globalThis.crypto.randomUUID();}catch{return null;}
};
// Only closed vocabulary reaches the diagnostic channel, including errors
// returned by the shared reader. A generic format error has no proved cause.
const protocolDiagnostic=(error,reason)=>{
  if(['no-task-protocol','quoted-task-protocol','missing-task-marker'].includes(reason))return ['ignored',reason];
  if(['multiple-task-blocks','invalid-task-json','invalid-task-fields','invalid-task-protocol'].includes(reason))return ['rejected',reason];
  switch(error?.code){
    case 'E_CHAT_REQUEST_MARKER':return ['unknown','E_CHAT_REQUEST_MARKER'];
    case 'E_EDIT_AMBIGUOUS':return ['rejected','E_EDIT_AMBIGUOUS'];
    case 'E_BRIDGE_FORMAT':return ['rejected','E_BRIDGE_FORMAT'];
    case 'E_BRIDGE_SCHEMA':return ['rejected','E_BRIDGE_SCHEMA'];
    case 'E_BRIDGE_LIMIT':return ['rejected','E_BRIDGE_LIMIT'];
    case 'E_CHAT_LIMIT':return ['rejected','E_CHAT_LIMIT'];
    case 'E_WEBFLOW_RETURN_MODE_UNSUPPORTED':return ['rejected','invalid-task-fields'];
    case 'E_CHAT_FORMAT':return ['unknown','E_CHAT_FORMAT'];
    default:return ['unknown'];
  }
};
// The strict request parser admits flat primitive args/installation fields.
// Storage can reorder their keys without changing the approved scope.
const sameFields=(a,b)=>a===b||Boolean(a&&b&&Object.keys(a).length===Object.keys(b).length&&
  Object.keys(a).every(key=>Object.hasOwn(b,key)&&a[key]===b[key]));
const sameRequestScope=(a,b)=>a.taskId===b.taskId&&sameFields(a.args,b.args)&&
  a.targetUrl===b.targetUrl&&sameFields(a.installation,b.installation);
const isUserTurn=(snapshot,id)=>snapshot.ok&&snapshot.users.at(-1)?.textContent?.includes(id);

function nativeEditIntent(event){
  const shortcut=event.ctrlKey||event.metaKey;
  if(event.key==='Backspace')return {type:/^delete(?:Content|Word|SoftLine)Backward$/};
  if(event.key==='Delete')return {type:/^delete(?:Content|Word|SoftLine)Forward$/};
  if(shortcut&&event.key?.toLowerCase()==='v')return {type:/^insertFromPaste$/};
  if(shortcut&&event.key?.toLowerCase()==='x')return {type:/^deleteByCut$/};
  if(shortcut&&event.key?.toLowerCase()==='z')return {type:/^history(?:Undo|Redo)$/};
  if(!shortcut&&!event.altKey&&event.key?.length===1)return {type:/^insertText$/,data:event.key};
  return null;
}

// Focus may synchronously restore a website draft. Inspect after focusing and
// before calling the fixed bridge adapter, so that draft is never replaced.
export function prepareChatGPTBridgeDraft(site,text,initial){
  if(!initial?.ok||!initial.idle||initial.rich||initial.draft!=='')
    return {ok:false,reason:'原生输入框并非空闲空草稿'};
  initial.editor.focus();
  const focused=site.inspect();
  if(!focused.ok||focused.editor!==initial.editor||focused.form!==initial.form||
    focused.route!==initial.route||!focused.idle||focused.rich||focused.draft!==''||
    focused.editor.ownerDocument.activeElement!==focused.editor)
    return {ok:false,reason:'聚焦后官网恢复了草稿或更换了输入框，未覆盖'};
  return site.prepare(text,focused);
}

// Deny-only cooperation with other composer writers. This attribute is public
// DOM state, never admission or proof of Host permission. No finally cleanup:
// an unknown delivery must keep its result out of independent send queues.
export function claimChatGPTBridgeComposer({site,doc,win,snapshot,text}){
  const {form,editor,route}=snapshot;
  const attribute='data-opendesk-composer-owner',owner='chatgpt-fixed-bridge';
  if(form.hasAttribute(attribute))throw fail('E_CHAT_DRAFT','原生输入框已被其他操作占用');
  const url=win.location.href;
  let released=false,writing=true,editIntent=null,editTimer=null,composing=false;
  const clearIntent=()=>{
    editIntent=null;
    if(editTimer!==null){clearTimeout(editTimer);editTimer=null;}
  };
  const clearEditing=()=>{clearIntent();composing=false;};
  const inEditor=event=>event.target===editor||editor.contains?.(event.target);
  const onBlur=event=>{if(inEditor(event))clearEditing();};
  const currentComposer=()=>{
    const current=site.inspect();
    return current.ok&&current.route===route&&current.form===form&&
      current.editor===editor?current:null;
  };
  const release=()=>{
    if(released)return;
    released=true;clearIntent();
    if(form.getAttribute(attribute)===owner)form.removeAttribute(attribute);
    doc.removeEventListener('input',onInput,true);
    doc.removeEventListener('keydown',onKey,true);
    doc.removeEventListener('keyup',clearIntent,true);
    doc.removeEventListener('blur',onBlur,true);
    doc.removeEventListener('focusout',onBlur,true);
    doc.removeEventListener('compositionstart',onCompositionStart,true);
    doc.removeEventListener('compositionend',onCompositionEnd,true);
    win.removeEventListener('blur',clearEditing);
    win.removeEventListener('pagehide',release);
  };
  // execCommand can emit trusted input. A separate native edit intent is
  // required, restricted to this composer and the matching edit type/data.
  const onKey=event=>{
    clearIntent();
    const current=currentComposer();
    if(writing||composing||event.isComposing||event.defaultPrevented||!event.isTrusted||!inEditor(event)||doc.activeElement!==editor||!current)return;
    editIntent=nativeEditIntent(event);
    if(editIntent){editIntent.before=current.draft;editIntent.keyEvent=event;editTimer=setTimeout(clearIntent,0);}
  };
  const onCompositionStart=event=>{
    clearEditing();
    const current=currentComposer();
    composing=!writing&&event.isTrusted&&inEditor(event)&&
      doc.activeElement===editor&&current?{before:current.draft}:false;
  };
  const onCompositionEnd=event=>{
    const observed=composing;clearEditing();
    const current=currentComposer();
    if(observed&&event.isTrusted&&inEditor(event)&&current&&
      doc.activeElement===editor&&event.data&&event.data===observed.data&&
      current.draft===observed.draft&&current.draft!==observed.before&&current.draft!==text)release();
  };
  const onInput=event=>{
    const intent=editIntent;clearIntent();
    if(writing||!event.isTrusted||!inEditor(event)||doc.activeElement!==editor)return;
    const current=currentComposer();
    if(composing){
      // A start/end pair and a changed string alone do not prove an IME edit.
      // Bind the final nonempty composition data to its actual native input.
      if(current&&event.isComposing&&event.inputType==='insertCompositionText'&&
        typeof event.data==='string'&&event.data){
        composing.data=event.data;composing.draft=current.draft;
      }else composing=false;
      return;
    }
    if(!intent||
      !intent.type.test(event.inputType)||
      (intent.data!==undefined&&intent.data!==event.data))return;
    if(current&&current.draft!==intent.before&&current.draft!==text){
      const draft=current.draft;
      editIntent=intent;
      // Website handlers may cancel keydown after this capture listener or
      // even after issuing an editing command. Wait for dispatch to finish.
      editTimer=setTimeout(()=>{
        clearIntent();
        const latest=currentComposer();
        if(!intent.keyEvent.defaultPrevented&&doc.activeElement===editor&&latest?.draft===draft)release();
      },0);
    }
  };
  form.setAttribute(attribute,owner);
  doc.addEventListener('input',onInput,true);
  doc.addEventListener('keydown',onKey,true);
  doc.addEventListener('keyup',clearIntent,true);
  doc.addEventListener('blur',onBlur,true);
  doc.addEventListener('focusout',onBlur,true);
  doc.addEventListener('compositionstart',onCompositionStart,true);
  doc.addEventListener('compositionend',onCompositionEnd,true);
  win.addEventListener('blur',clearEditing);
  win.addEventListener('pagehide',release,{once:true});
  return {
    isHeld(){return !released&&form.getAttribute(attribute)===owner;},
    written(){writing=false;},
    navigation(){if(win.location.href!==url)release();},
    confirmed(){
      const current=site.inspect();
      if(current.ok && current.route===route && current.form===form &&
        current.editor===editor && current.draft==='' && !current.rich)release();
    }
  };
}

export function isChatGPTBridgeContinuation(before,current,resultUser){
  // Match the retained history suffix, as site.confirm does for delivery.
  // Keep the latest request/candidate anchors; a reused old reply is not new.
  const appendedAfterSuffix=(prior,nodes)=>{
    if(!prior.length||nodes.length<2)return false;
    const offset=prior.indexOf(nodes[0]);
    return offset>=0&&nodes.length===prior.length-offset+1&&
      prior.slice(offset).every((node,index)=>nodes[index]===node)&&
      !prior.includes(nodes.at(-1));
  };
  const doc=before.editor?.ownerDocument;
  if(!current?.ok||current.busy||!current.answerComplete||
    current.route!==before.route||!doc||current.editor?.ownerDocument!==doc||
    current.users.at(-1)!==resultUser||
    !appendedAfterSuffix(before.users,current.users)||
    !appendedAfterSuffix(before.assistants,current.assistants)||
    [...current.users,...current.assistants].some(node=>!node.isConnected||node.ownerDocument!==doc))return false;
  const order=resultUser.compareDocumentPosition(current.assistants.at(-1));
  return !(order&1)&&Boolean(order&4); // connected, subsequent assistant only
}

// The user chooses the task and parameters; the model can only echo the exact
// candidate. It cannot approve or change a scope minted by the trusted Worker.
export function bridgePrompt(requestId,taskId=FIXED_PAGE_TASK_ID,args={},selection={}){
  const request=validateChatGPTTaskRequest(JSON.stringify({
    protocol:CHATGPT_TASK_REQUEST_PROTOCOL,kind:'opendesk.task.request',
    version:1,requestId,taskId,args,...selection
  }));
  const goal=request.installation?
    '用户目标：调用已安装脚本“'+request.taskId+'”的已选版本，目标网址和参数以如下 JSON 为准。浏览器动作由该脚本决定。':request.taskId===BAIDU_TASK_ID?
    '用户目标：使用已安装的百度搜索 Task 搜索关键词“'+request.args.query+
      '”，只提取真实百度页面中最多三条通过自然结果过滤的标题、摘要和链接。':
    '用户目标：使用 OpenDesk 打开固定 Task 绑定的 httpbingo HTML 示例网页，读取标题与一段正文。';
  return [
    '请在当前官方 ChatGPT 对话中提出一个 OpenDesk 自动化任务候选。这不是你已注册的 MCP 工具，',
    '也不是任何模型或网页可以直接批准执行的权限；真正运行需要我点击 OpenDesk 执行，或由我单独批准一次自动触发。',
    goal,
    '待扩展把真实结果发送回这段原始对话后，再根据实际读取结果总结；不要提前虚构网页内容。',
    '现在只输出下面这一段唯一的 opendesk-request JSON 代码块，不要输出第二个请求、模拟执行结果、授权声称或其他代码块。',
    '不要改变任何字段、requestId、taskId、args、目标或安装版本。扩展会对这一轮回复与原对话身份进行严格核查。',
    '请保留 JSON 字符串转义，不要把网址转换为 Markdown 链接。',
    '请将下面的 JSON 原样放在唯一的 opendesk-request 代码块中：',JSON.stringify(request).replaceAll('/', '\\/')
  ].join(''); // Keep exact JSON bytes intact in one plain paragraph.
}

// Fixed, first-party, isolated extension content script. No page-provided
// event, model text, site JS or USER_SCRIPT receives a Chrome authority object.
export function initChatGPTFixedBridgePage({api=chrome,doc=document,win=window,
  site=createChatGPTBridgeSite({doc,win}),readPage=inspectChatGPTEditsOnPage,showLegacyPanel=false,createConversationAdapter,watchSubscription}={}){
  if(win!==win.top||win.location.origin!=='https://chatgpt.com')return null;
  if(activeBridgeDocuments.has(doc)||doc.getElementById('opendesk-fixed-bridge-r12'))return null;
  // Presentation failure must never interrupt the Headless Task/file bridge.
  let pagePanel=null;
  try{pagePanel=initWebFlowPagePanel({api,doc,win});}
  catch(error){console.warn('Web Flow optional page UI could not initialize',error);}
  const {root,fields,taskSelect,queryField,queryInput,targetField,targetInput,argsField,argsInput,argsHelp,selection,prepareButton,autoButton,runButton,cancelButton,status,viewStatus,result,details,summary,identity,adoptButton,viewButton,preapproveButton,conversationButton,revokeConversationButton,approvalHint}=createLegacyChatGPTTaskPanel({
    doc,visible:showLegacyPanel===true,fixedTaskId:FIXED_PAGE_TASK_ID,
    baiduTaskId:BAIDU_TASK_ID,installedChoice:INSTALLED_CHOICE
  });
  const actions=new Map();
  const control=(name,button,handler)=>{
    actions.set(name,{button,handler});
    button.addEventListener('click',event=>{if(event.isTrusted&&!button.disabled)return handler();});
  };
  let pending=false,preparing=false,cancelPending=false,deliveryPending=false,composition=false,closed=false;
  let lifecycleEpoch=0,refreshProbe=null,refreshNavigationEpoch=0,diagnosticNavigationEpoch=0;
  const invalidateRefreshNavigation=()=>{refreshProbe=null;refreshNavigationEpoch++;};
  const onNativeNavigation=()=>{invalidateRefreshNavigation();diagnosticNavigationEpoch++;};
  const refreshNavigation=typeof win.navigation?.addEventListener==='function'&&
    typeof win.navigation?.removeEventListener==='function'?win.navigation:null;
  const refreshNavigationEvents=['navigate','currententrychange'];
  // Native Navigation events also cover synchronous pushState/replaceState;
  // a route poll cannot observe a fast A -> B -> A round trip.
  for(const type of refreshNavigationEvents)refreshNavigation?.addEventListener(type,onNativeNavigation);
  let state=null,composerClaim=null,acknowledgedDraft=null; // latest claim for navigation cleanup only
  let proposal=null,messageNotice=null,viewUrl=win.location.href,verifyingReplyUrl=null;
  let conversationReady=null,loadingTasks=false;
  let conversationGrant=null,approvalUnknown=false,deferredDiscovery=null,deliveredTurn=null;
  let collector=null,witnessedRound=null,generation=null;
  let watchedParent=null,observingParent=null,earlyParentId=null;
  const reportDiagnostic=(stage,status,{sourceUrl=win.location.href,roundKey=null,attemptKey=null,code,sequence,coveredFrom,
    observedAt=Date.now()}={})=>{
    if(closed||!commandActive()||!discoveryObserver||sourceUrl!==win.location.href||!chatGPTConversationId(sourceUrl))return;
    const collectorKey=collector?.sourceUrl===sourceUrl?collector.key:null;
    try{
      Promise.resolve(api.runtime.sendMessage({protocol:CHATGPT_BRIDGE_PROTOCOL,kind:'diagnostic-observation',sourceUrl,
        stage,status,observedAt,...(collectorKey?{collectorKey}:{}),...(sequence!==undefined?{sequence}:{}),
        ...(coveredFrom!==undefined?{coveredFrom}:{}),
        ...(roundKey?{roundKey}:{}),...(attemptKey?{attemptKey}:{}),...(code?{code}:{})})).catch(()=>{});
    }catch{/* Diagnostics do not participate in admission or retry. */}
  };
  const installedTasks=new Map(),installedOptions=[];
  // Diagnostics never participate in admission. No prompt/result bytes.
  const discovery=createChatGPTTaskDiscovery({onStatus:value=>root.setAttribute('data-webflow-discovery',JSON.stringify(value))});
  let subscription,listening=false;
  const observing=()=>!closed&&listening&&(!subscription||subscription.valid());
  const commandActive=()=>observing()&&(!subscription||subscription.commandActive());
  let conversationAdapter;
  try{conversationAdapter=createConversationAdapter?.({api,doc,win,site,
    retireObservation:()=>{discovery.reset(site.inspect());deferredDiscovery=null;witnessedRound=null;watchedParent=null;}});}
  catch(error){console.warn('Web Flow file intent did not initialize',error?.code||'E_CHAT_FILE_INIT');}
  // Native form submissions are witnessed by their initiating click/Enter.
  // requestSubmit() can create a trusted SubmitEvent without either gesture;
  // never let that event alone create or re-arm a consumed witness.
  let editStart=null,edited=null;
  const endEdit=()=>{editStart=null;};
  const beginEdit=event=>{
    endEdit();
    if(!event.isTrusted||event.defaultPrevented||event.isComposing||!observing())return;
    const intent=event.type==='compositionstart'?{type:/^insertCompositionText$/}:nativeEditIntent(event);
    if(!intent)return;
    const current=site.inspect();
    if(current.ok&&doc.activeElement===current.editor&&
      (event.target===current.editor||current.editor.contains?.(event.target)))
      editStart={...intent,event,editor:current.editor,route:current.route,before:current.draft};
  };
  const observeEdit=event=>{
    edited=null;
    if(!event.isTrusted||!editStart||editStart.event.defaultPrevented||!editStart.type.test(event.inputType)||
      (editStart.data!==undefined&&editStart.data!==event.data))return;
    const {editor,route,before}=editStart;
    if(doc.activeElement!==editor||event.target!==editor&&!editor.contains?.(event.target))return;
    const current=site.inspect();
    if(current.ok&&current.editor===editor&&current.route===route&&current.draft!==before)
      edited={editor,route,draft:current.draft,event:editStart.event,data:event.data};
    if(!event.isComposing)endEdit();
  };
  const onComposerSubmission=event=>{
    if(!observing()||event.isTrusted!==true||event.defaultPrevented||composition||event.isComposing)return;
    const snapshot=site.inspect();
    if(!snapshot.ok)return;
    if(event.type==='click'&&event.button===0&&snapshot.stopButton&&
      (event.target===snapshot.stopButton||snapshot.stopButton.contains?.(event.target))){
      if(commandActive())conversationAdapter?.cancellation();
      if(discovery.witnessCancellation(snapshot)){
        if(witnessedRound)reportDiagnostic('reply','unknown',{roundKey:witnessedRound.key,code:'native-stop-witnessed'});
        witnessedRound=null;
        deferredDiscovery=null;messageNotice={url:win.location.href,stage:'cancelled',
          text:'本条未执行：官网已停止本轮回复，没有完整任务候选。需要执行时请正常提出新需求。'};
        note(messageNotice.text);update();
      }
      return;
    }
    const {editor,sendButton}=snapshot;
    if(editor.disabled||editor.readOnly||editor.getAttribute?.('aria-disabled')==='true'||
      !sendButton||sendButton.disabled||sendButton.getAttribute?.('aria-disabled')==='true')return;
    if(event.type==='click'){
      if(event.button!==0||!(event.target===sendButton||sendButton.contains?.(event.target)))return;
    }else if(event.type==='keydown'){
      if(event.key!=='Enter'||event.shiftKey||event.ctrlKey||event.metaKey||event.altKey||event.repeat||
        doc.activeElement!==editor||!(event.target===editor||editor.contains?.(event.target)))return;
    }else return;
    refreshProbe=null; // a new native submission invalidates Host recovery intent
    if(discovery.witnessSubmission(snapshot)){
      witnessedRound={key:diagnosticKey(),waitingSource:null,navigationEpoch:diagnosticNavigationEpoch,
        edited:edited?.editor===editor&&edited.route===snapshot.route&&edited.draft===snapshot.draft&&
          !edited.event.defaultPrevented,
        migrationEpoch:subscription?.migrationEpoch?.(),
        subscriptionToken:subscription?.beginRound?.()};
      edited=null;endEdit();
      if(!commandActive())return;
      collectDiagnostic(snapshot);
      reportWaitingRound();
      conversationAdapter?.submission(snapshot);
      proposal=null;messageNotice=null;
      if(state?.settled){state=null;clearReceipt();update();}
      else if((state?.executionFinished||state?.deliveryFailed)&&!state.settled){
        messageNotice={url:win.location.href,stage:'previous-request-unknown',
          text:state.deliveryFailed?
            '本条尚未执行：原请求回传尚未确认，后续候选保持等待。请在“运行与授权”查询原记录；不会补发、重放或改由其他宿主执行。':
            '本条尚未执行：原请求的最终回执待确认。请查询或停止原请求；不会自动重放或改由其他宿主执行。'};
        note(messageNotice.text,true);update();
      }
      if(!state)note('已观察本次原生发送，尚未触发新请求。正在等待同一新消息及完整任务协议。');
    }
  };
  const selectedTask=()=>installedTasks.get(taskSelect.value);
  const taskLabel=owner=>owner?.taskId||selectedTask()?.taskId||taskSelect.value;
  const targetLabel=owner=>owner?.targetUrl||(owner?.taskId===BAIDU_TASK_ID?
    baiduSearchTarget({protocol:CHATGPT_TASK_REQUEST_PROTOCOL,kind:'opendesk.task.request',version:1,
      requestId:owner.requestId,taskId:owner.taskId,args:owner.args}):FIXED_PAGE_URL);
  const showIdentity=()=>{identity.textContent=state?[
    'requestId: '+state.requestId,
    ...(state.bridgeHostId?['bridgeHostId: '+state.bridgeHostId]:[]),
    ...(state.candidate?['candidateId: '+state.candidate.candidateId]:[]),
    ...(state.installation?['scriptId: '+state.installation.scriptId,'revision: '+state.installation.revision,
      'sourceHash: '+state.installation.contentHash,'installationId: '+state.installation.installationId,
      'generation: '+state.installation.generation]:[]),
    ...(state.future?['有效期至: '+new Date(state.expiresAt).toLocaleString()]:[]),
    ...(state.runId?['runId: '+state.runId]:[]),...(state.resultId?['resultId: '+state.resultId]:[])
  ].join('\n'):'';details.hidden=!state;};
  let noteError=false;
  const note=(text,error=false)=>{noteError=error;status.textContent=text;status.classList.toggle('error',error);};
  const showResult=preview=>{
    if(typeof preview!=='string'||!preview)return;
    result.textContent='本次脚本返回（原始数据）：\n'+preview.slice(0,2000);result.hidden=false;
  };
  const clearReceipt=()=>{viewStatus.textContent='';result.textContent='';result.hidden=true;};
  const update=()=>{
    const hasConversation=win.location.origin==='https://chatgpt.com'&&Boolean(chatGPTConversationId(win.location.href));
    if(!state&&!proposal&&(!noteError||conversationReady===null)){
      conversationReady=hasConversation;
      const snapshot=site.inspect(),observation=discovery.status();
      // Explain observation only; none of these UI states can arm admission.
      if(messageNotice?.url===win.location.href)note(messageNotice.text);
      else if(snapshot.ok&&snapshot.rich)note('原生输入框含附件或富内容，尚未见证可执行指令；不会覆盖草稿或自动发送。');
      else if(snapshot.ok&&snapshot.draft)note('指令仍在 ChatGPT 草稿中，尚未发送；请在官网发送，完整任务回复符合批准范围后才会运行。');
      else if(['submitted','waiting-reply'].includes(observation.stage))note(observation.stage==='submitted'?
        '已观察本次原生发送，尚未触发新请求。正在等待同一新消息及完整任务协议。':
        '已确认同一新增用户消息，正在等待本轮完整任务回复；流式内容不会执行。');
      else if(observation.stage==='rejected')note('本次发送未能绑定当前消息（'+observation.reason+'），未执行。完成一次 ChatGPT 能力接入后，正常发送新需求；原候选不会补跑。');
      else if(deferredDiscovery?.url===win.location.href||verifyingReplyUrl===win.location.href)note('已收到本轮回复，正在核验任务。');
      else if(hasConversation&&snapshot.ok&&snapshot.users.length)note('当前可见回复属于历史或未见证的发送，未触发新请求，也不会补跑。完成一次 ChatGPT 能力接入后，正常发送新需求；已用候选不会重新执行。');
      else note(hasConversation?REQUEST_HELP:CONVERSATION_HELP);
    }
    selection.hidden=!state&&!proposal;
    const busy=pending||cancelPending||deliveryPending;
    const ready=!!state&&!state.future&&!state.cancelled&&!state.attempted&&!state.deliveryStarted&&win.location.href===state.url;
    adoptButton.disabled=busy||loadingTasks||!hasConversation||Boolean(state&&!state.cancelled&&!state.attempted);
    prepareButton.disabled=busy||loadingTasks||!hasConversation||taskSelect.value===INSTALLED_CHOICE||
      (taskSelect.value.startsWith('installed:')&&!selectedTask());
    preapproveButton.disabled=busy||loadingTasks||!hasConversation||!selectedTask()||Boolean(state&&!state.cancelled&&!state.attempted);
    const candidateReady=ready&&!!state.candidate;
    let targetReady=false;try{const target=new URL(targetInput.value);targetReady=['http:','https:'].includes(target.protocol)&&!target.hash&&!target.username&&!target.password;}catch{}
    const selectable=!!selectedTask()&&targetReady&&(!state||state.cancelled||state.attempted);
    conversationButton.disabled=busy||loadingTasks||!hasConversation||approvalUnknown||!!conversationGrant||(!candidateReady&&!selectable);
    revokeConversationButton.disabled=busy||!conversationGrant;
    revokeConversationButton.hidden=!conversationGrant;
    approvalHint.textContent=approvalUnknown?
      'UNKNOWN：授权或采用回执未知，已停止自动执行。请撤销本聊天授权并确认后再授权；不会重放原命令。':conversationGrant?
      '本聊天已授权：'+conversationGrant.taskId+' @ '+conversationGrant.installation.version+'\n目标：'+conversationGrant.targetUrl+
      '\n仅当前聊天和脚本版本，30 分钟内最多 10 次；剩余 '+conversationGrant.remainingRuns+' 次。参数按脚本规则校验，结果返回本聊天。':
      !hasConversation?'发送任务命令建立正式聊天后即可授权。':
      !candidateReady&&!selectedTask()?'等待识别任务命令，或先从已安装脚本中选择。':
      !candidateReady&&!targetReady?'请填写脚本要操作的完整网址。':
      '允许本聊天：固定脚本版本和此网址，30 分钟内最多 10 次；参数可按脚本规则变化，真实结果返回本聊天。草稿、附件和输入法不影响授权。';
    autoButton.disabled=busy||!ready||state.mode==='auto';
    runButton.disabled=busy||!ready||state.mode==='auto'||state.pendingAuto===true;
    autoButton.disabled ||= state?.pendingAuto===true;
    cancelButton.disabled=preparing||!state||state.cancelled||state.sendSubmitted||state.settled;
    viewButton.disabled=!state?.runId||state.cancelled||state.executionFinished||state.settled||
      state.deliveryStarted||state.progressRank!==2||state.viewPending||win.location.href!==state.url;
    const editing=busy||Boolean(state&&!state.attempted);
    taskSelect.disabled=editing||loadingTasks;queryInput.disabled=editing;
    targetInput.disabled=editing;argsInput.disabled=editing;
    queryField.hidden=taskSelect.value!==BAIDU_TASK_ID;
    targetField.hidden=!selectedTask()&&!state?.candidate;argsField.hidden=targetField.hidden;
    if(!state&&proposal?.url===win.location.href){
      selection.textContent='当前候选（尚无任务请求）：'+describeProposal(proposal);
    }else if(state?.candidate){
      const name=state.taskName||installedTasks.get('installed:'+state.taskId)?.name||state.taskId;
      const trigger=state.cancelled?'本页已取消后续操作':state.pendingAuto?'待任务范围批准':
        state.onceApproved?'仅批准本次':
        state.persistentAuto?'按已授权规则自动执行':state.mode==='auto'?'授权自动执行':'手动执行';
      selection.textContent='本次任务：'+name+' @ '+state.installation.version+
        '\n触发：'+trigger+
        '\n目标：'+state.targetUrl+'\n参数：'+JSON.stringify(state.args);
    }else if(!state||state.attempted){
      const task=selectedTask();
      selection.textContent=task?'将调用：'+task.taskId+' @ '+task.version+'\n'+(task.description||'浏览器动作由已安装脚本决定。'):
        taskSelect.value===INSTALLED_CHOICE?'正在读取已安装脚本…':
        '将调用：'+taskSelect.value+'\n'+(taskSelect.value===BAIDU_TASK_ID?'打开百度，读取最多三条自然结果。':'打开 '+FIXED_PAGE_URL+'，读取标题和正文。');
    }
    showIdentity();
  };
  const assertActive=owner=>{
    if(closed||owner!==state||owner.cancelled)throw fail('E_BRIDGE_CANCELLED','本次请求已取消或页面关闭，禁止继续执行或回传');
  };
  const validatePage=()=>{
    if(!chatGPTConversationId(win.location.href)||win.location.origin!=='https://chatgpt.com')
      throw fail('E_CHAT_TARGET',CONVERSATION_HELP);
    if(state&&state.url!==win.location.href)throw fail('E_CHAT_TARGET','会话已更换，请重新建立请求');
  };
  const sendToRuntime=async message=>{
    const response=api.runtime.sendMessage(message);
    if(message.kind!=='auto-task')return response;
    let timer;
    try{
      return await Promise.race([response,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(fail('E_BRIDGE_OUTCOME_UNKNOWN',
          '候选提交回执超时；请在运行与授权查询原请求，不要重新发送')),15000);
      })]);
    }finally{clearTimeout(timer);}
  };
  const send=async (message,attempt)=>{
    const owner=message.requestId&&message.requestId===state?.requestId?state:null;
    // Persistent candidates belong to the SW; legacy panel requests keep their exact Host.
    const panelRequest=!owner?.backgroundOwner&&['execute','cancel','check-delivery','show-execution-page','authorize-task','prepare-task',
      'approve-conversation-task','preapprove-next-task','bind-preapproved-task','adopt-task'].includes(message.kind);
    let bridgeHostId=owner?.bridgeHostId;
    if(panelRequest&&owner&&!bridgeHostId)
      throw fail('E_BRIDGE_HOST','原请求缺少确定的宿主定位；不会换宿主或重放原请求');
    if((panelRequest||message.kind==='prepare')&&!bridgeHostId){
      // Select one verified Host using the existing read-only catalog request
      // before any candidate, grant or preapproval mutates the original Ledger.
      let located;
      try{located=await api.runtime.sendMessage({protocol:CHATGPT_BRIDGE_PROTOCOL,kind:'list-tasks'});}
      catch{throw fail('E_BRIDGE_HOST','未找到确定的可信侧栏宿主，尚未提交；请保持同窗口侧栏打开');}
      if(located?.ok!==true||typeof located.bridgeHostId!=='string'||!located.bridgeHostId||located.bridgeHostId.length>128)
        throw fail('E_BRIDGE_HOST','未找到确定的可信侧栏宿主，尚未提交；请保持同窗口侧栏打开');
      bridgeHostId=located.bridgeHostId;
    }
    let reply,transportInvoked=false;
    try{
      if(attempt){
        transportInvoked=typeof api.runtime.sendMessage==='function';
        reportDiagnostic('delivery',transportInvoked?'attempted':'blocked',
          transportInvoked?attempt:{...attempt,code:'connector-unavailable'});
      }
      reply=await sendToRuntime({protocol:CHATGPT_BRIDGE_PROTOCOL,...message,
        ...(panelRequest&&bridgeHostId?{bridgeHostId}:{})});
    }finally{
      if(transportInvoked&&attempt.navigationEpoch===diagnosticNavigationEpoch){
        // The page can report the runtime ACK. Original ingress and Ledger
        // observations determine receipt and admission independently.
        const status=reply?.ok===true?'acknowledged':reply?.ok===false?'ack-rejected':'ack-unknown';
        reportDiagnostic('delivery',status,attempt);
      }
    }
    if(reply?.ok!==true)throw fail(reply?.error?.code||'E_BRIDGE_TRANSPORT',
      reply?.error?.message||(state?.backgroundOwner||message.kind==='auto-task'?
        '可信任务宿主未响应；本次回执为 UNKNOWN，请在运行与授权查询原请求，不要重新发送':
        '可信任务宿主未响应，请确认同一窗口的 OpenDesk 侧栏保持打开；本次回执为 UNKNOWN，请按原请求核查'));
    if(panelRequest&&bridgeHostId&&reply?.bridgeHostId!==bridgeHostId)
      throw fail('E_BRIDGE_OUTCOME_UNKNOWN','任务宿主回执不匹配；本次回执为 UNKNOWN，不会改由其他宿主重放');
    return reply.data&&typeof reply.data==='object'&&!Array.isArray(reply.data)
      ?{...reply.data,...(bridgeHostId||reply.bridgeHostId?{bridgeHostId:bridgeHostId||reply.bridgeHostId}:{})}:reply.data;
  };
  const adoptedMessage=()=>({adoptedRequest:state.adoptedRequest,persistentAuto:state.persistentAuto===true,candidateText:state.candidate.text,
    turnKey:state.candidate.turnKey,answerKey:state.candidate.answerKey});
  const observe=()=>{
    validatePage();
    if(!state)throw fail('E_BRIDGE_REQUEST','尚未建立当前请求');
    if(state.candidate){
      const page=readPage({expectedUrl:state.url,protocols:[state.persistentAuto?
        (state.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL?WEBFLOW_TASK_INTENT_V2_PROTOCOL:WEBFLOW_TASK_INTENT_PROTOCOL):
        CHATGPT_TASK_INTENT_PROTOCOL],taskIntent:true,requireComplete:true});
      if(!page.ok)throw fail(page.error.code,page.error.message);
      if(page.blocks?.length!==1||page.blocks[0]!==state.candidate.text||
        page.turnKey!==state.candidate.turnKey||page.answerKey!==state.candidate.answerKey)
        throw fail('E_BRIDGE_CONTEXT','采用的对话任务、轮次或回答已改变');
      (state.persistentAuto?(state.intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL?
        validateWebFlowTaskIntentV2:validateWebFlowTaskIntent):validateChatGPTTaskIntent)(page.blocks[0]);
      return {page,request:state.adoptedRequest};
    }
    const page=readPage({expectedUrl:state.url,requestId:state.requestId,
      protocols:[CHATGPT_TASK_REQUEST_PROTOCOL],requireUserEcho:true});
    if(!page.ok)throw fail(page.error.code,page.error.message);
    const siteSnapshot=site.inspect();
    if(!siteSnapshot.ok||!siteSnapshot.answerComplete||siteSnapshot.busy||
      !isUserTurn(siteSnapshot,state.requestId))
      throw fail('E_CHAT_PENDING','本轮请求尚无完整的官方 AI 回复');
    const request=validateChatGPTTaskRequest(page.blocks[0]);
    if(request.requestId!==state.requestId||!sameRequestScope(request,state))
      throw fail('E_BRIDGE_CONTEXT','模型给出的任务或关键词与本次用户选择不一致');
    if(state.approvedTurnKey&&state.approvedTurnKey!==page.turnKey)
      throw fail('E_BRIDGE_CONTEXT','批准对应的用户轮次已经改变');
    return {page,request};
  };
  const execute=async mode=>{
    if(closed||mode==='auto'&&approvalUnknown||!state||state.cancelled||state.attempted||pending||cancelPending||deliveryPending)return;
    const owner=state;
    pending=true;update();
    try {
      validatePage();
      const {page}=observe();
      if(mode==='manual'){
        await send({kind:state.candidate?'authorize-task':'authorize',requestId:state.requestId,mode,
          ...(state.candidate?adoptedMessage():{})});
        assertActive(owner);
      }
      if(state.mode==='auto'&&mode!=='auto')throw fail('E_BRIDGE_MODE','已批准自动执行，不可更改触发身份');
      state.attempted=true;state.mode=mode;
      note('已识别 '+taskLabel(state)+'，参数 '+JSON.stringify(state.args)+'。\n正在核验安装版本；尚未确认开始运行。');
      update();
      // No local retry after a transport failure. The worker's durable trigger
      // fence and Controller command journal determine whether effects happened.
      const reply=await send({kind:'execute',requestId:state.requestId,mode,
        ...(state.candidate?{adoptedRequest:state.adoptedRequest,persistentAuto:state.persistentAuto===true}:{}),
        candidateText:page.blocks[0],sourceUrl:state.url,source:state.source,turnKey:page.turnKey,
        answerKey:page.answerKey});
      assertActive(owner);
      state.settled=true;
      state.runId=reply?.runId||state.runId;state.resultId=reply?.resultId;
      showResult(reply?.resultPreview);
      const baiduStatus=reply?.taskId===BAIDU_TASK_ID&&reply.taskStatus?
        ('；百度结果：'+({success:'成功',no_results:'无自然搜索结果',
          blocked:'访问受阻或验证码',dom_unavailable:'搜索区域不可用',
          dom_changed:'页面结构未匹配'}[reply.taskStatus]||'状态未知')+
          '（'+String(reply.resultCount??0)+' 条）'):'';
      note('本次执行已完成，资源已释放。\n'+(reply?.sent&&reply?.aiReplyObserved?'真实结果已回传，官方 AI 已完成回复':
        reply?.sent?'原会话已确认收到真实结果，官方 AI 回复仍待核查':
        '任务已返回，但自动发送未获完整回执')+baiduStatus);
    }catch(error){
      if(owner.cancelled)return;
      note((error.code||'E_BRIDGE')+'：'+(error.message||'执行失败')+
        (state?.attempted?'；不会自动重放':''),
        true);
    }finally{owner.executionFinished=true;pending=false;update();scheduleCheck();}
  };
  control('view',viewButton,async()=>{
    if(viewButton.disabled)return;
    const owner=state;owner.viewPending=true;update();
    viewStatus.textContent='正在定位本次运行的页面…';viewStatus.classList.toggle('error',false);
    try{
      const receipt=await send({kind:'show-execution-page',requestId:owner.requestId,runId:owner.runId,
        source:owner.source,sourceUrl:owner.url});
      assertActive(owner);
      if(receipt?.shown!==true||receipt.runId!==owner.runId)throw fail('E_BRIDGE_TARGET','查看回执未知');
      viewStatus.textContent='已切换到本次运行页面；结束后页面关闭，结果回到原聊天。';
    }catch(error){
      if(owner===state){
        viewStatus.textContent=(error.code||'E_BRIDGE_TARGET')+'：'+error.message+'；不会另开页面或重跑任务';
        viewStatus.classList.toggle('error',true);
      }
    }finally{owner.viewPending=false;update();}
  });
  const userKey=node=>node?.getAttribute?.('data-message-id')||
    node?.getAttribute?.('data-chatgpt-search-unit-key')||node?.getAttribute?.('data-content-search-unit-key');
  const isDeliveredUser=node=>deliveredTurn?.url===win.location.href&&
    (deliveredTurn.node===node||Boolean(deliveredTurn.key&&deliveredTurn.key===userKey(node)&&
      deliveredTurn.text===node?.textContent));
  const matchesDiscovery=(event,snapshot)=>event&&!isDeliveredUser(event.user)&&
    event.url===win.location.href&&event.route===snapshot.route&&
    snapshot.ok&&snapshot.idle&&!snapshot.busy&&snapshot.answerComplete&&
    snapshot.users.at(-1)===event.user&&snapshot.assistants.at(-1)===event.answer&&
    event.user.textContent===event.userText&&event.answer.textContent===event.answerText;
  function describeProposal(intent){
    const target=intent.protocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL?'由可信层绑定固定入口':intent.targetUrl;
    return intent.candidateId+'\n脚本：'+intent.taskId+'\n目标：'+target+'\n参数：'+JSON.stringify(intent.args);
  }
  const adoptLatest=async({automatic=false,grant=null,discovered=null,continuation=null}={})=>{
    if(pending||cancelPending||deliveryPending||closed)return;
    const epoch=lifecycleEpoch;
    let activeGrant=null,grantSubmitted=false,adoptAck=false;
    // Discovery emits once. The next poll can be idle while the same reply's
    // subscription proof is still pending. Keep only the URL for display.
    verifyingReplyUrl=discovered?.url??null;
    pending=true;preparing=true;update();
    try{
      validatePage();const url=win.location.href;
      const snap=site.inspect();
      if(!snap.ok||snap.busy||!snap.idle||!snap.answerComplete)
        throw fail('E_CHAT_STREAMING','等待官网完整回复后才可准备任务');
      if(automatic&&!matchesDiscovery(discovered,snap))
        throw fail('E_BRIDGE_CONTEXT','发现的完整命令或聊天已改变，未采用');
      const page=readPage({expectedUrl:url,protocols:continuation?[WEBFLOW_TASK_INTENT_V2_PROTOCOL]:automatic&&!grant?
        [CHATGPT_TASK_INTENT_PROTOCOL,WEBFLOW_TASK_INTENT_PROTOCOL,WEBFLOW_TASK_INTENT_V2_PROTOCOL]:
        [CHATGPT_TASK_INTENT_PROTOCOL],taskIntent:true,requireComplete:true});
      if(!page.ok){
        if(discovered?.roundKey){
          const [status,code]=protocolDiagnostic(page.error,page.diagnosticReason);
          reportDiagnostic('protocol',status,{sourceUrl:url,roundKey:discovered.roundKey,code});
        }
        // Ordinary replies, including the AI continuation after our result,
        // are not task proposals and must not replace an execution receipt.
        if(automatic&&page.error?.code==='E_CHAT_FORMAT'){
          messageNotice={url,stage:'no-candidate',text:'本条未执行：AI 已回复，但没有产生可执行任务候选。普通聊天不会运行；若本条需要任务，请在“使用说明”核对一次能力接入，再正常提出新需求。'};
          note(messageNotice.text);return;
        }
        throw fail(page.error.code,page.error.message);
      }
      const user=snap.users?.at(-1),content=user?.querySelector?.('[data-testid="message-content"],[data-message-content],.whitespace-pre-wrap')||user;
      if(chatGPTConversationRoute({userText:content?.innerText??content?.textContent??'',
        answerText:(snap.assistants?.at(-1)?.textContent||'')+'\n'+page.blocks[0]})==='conflict')
        throw fail('E_CHAT_ROUTE','文件需求和网页 Task 候选不能在同一轮执行');
      const intentProtocol=JSON.parse(page.blocks[0]).protocol;
      const v2=intentProtocol===WEBFLOW_TASK_INTENT_V2_PROTOCOL;
      const persistentAuto=v2||intentProtocol===WEBFLOW_TASK_INTENT_PROTOCOL;
      let intent;
      try{
        intent=(v2?validateWebFlowTaskIntentV2:persistentAuto?validateWebFlowTaskIntent:
          validateChatGPTTaskIntent)(page.blocks[0]);
      }catch(error){
        if(discovered?.roundKey){
          const [status,code]=protocolDiagnostic(error);
          reportDiagnostic('protocol',status,{sourceUrl:url,roundKey:discovered.roundKey,code});
        }
        throw error;
      }
      if(discovered?.roundKey)reportDiagnostic('protocol','recognized',{sourceUrl:url,roundKey:discovered.roundKey});
      if(continuation&&(!commandActive()||!v2||intent.taskId!=='chatgpt.conversation.create'||
        intent.args.send!==false||intent.returnMode!=='none'||url!==continuation.sourceUrl))
        throw fail('E_WORKFLOW_EDGE','续步只允许独立审阅一次拟稿');
      const subscriptionEpoch=continuation?continuation.subscriptionEpoch:v2&&automatic&&subscription?
        await subscription.consume(discovered?.subscriptionToken,intentProtocol):undefined;
      const roundProof=discovered&&await subscription?.roundProof?.(discovered.subscriptionToken);
      if(grant){
        assertActive(grant);
        if(!grant.future||grant.bindingAttempted||Date.now()>=grant.expiresAt||
          page.turnKey===grant.baseline.turnKey||page.answerKey===grant.baseline.answerKey)
          throw fail('E_BRIDGE_APPROVAL','不是预批准后产生的新完整任务');
        grant.bindingAttempted=true; // A lost bind ACK is never automatically retried.
      }
      activeGrant=!persistentAuto&&automatic&&discovered&&!grant&&!approvalUnknown&&conversationGrant&&conversationGrant.url===url&&Date.now()<conversationGrant.expiresAt&&
        conversationGrant.remainingRuns>0&&conversationGrant.taskId===intent.taskId&&conversationGrant.targetUrl===intent.targetUrl?conversationGrant:null;
      grantSubmitted=!!activeGrant;
      if(!grant){
        state=null;proposal={...intent,url};clearReceipt();
        selection.textContent='待核验候选：'+describeProposal(intent);
      }
      const attemptKey=v2?diagnosticKey():null,roundKey=discovered?.roundKey;
      const attempt=attemptKey&&{sourceUrl:url,roundKey,attemptKey,navigationEpoch:diagnosticNavigationEpoch};
      const prepared=await send({kind:persistentAuto?'auto-task':grant?'bind-preapproved-task':'adopt-task',persistentAuto,
        ...(subscriptionEpoch?{subscriptionEpoch}:{}),
        ...(subscriptionEpoch&&discovered?{reviewWitness:subscription.reviewWitness(discovered.subscriptionToken)}:{}),
        ...(subscriptionEpoch&&roundProof?{roundProof}:{}),
        ...(subscriptionEpoch&&discovered?.migrationEpoch?{migrationEpoch:discovered.migrationEpoch}:{}),
        ...(continuation?{parentRequestId:continuation.parentRequestId}:{}),
        ...(attempt?{sourceUrl:url,attemptKey,...(roundKey?{roundKey}:{})}:{}),
        ...(grant?{requestId:grant.requestId}:{}),...(activeGrant?{conversationGrantId:activeGrant.grantId}:{}),candidateText:page.blocks[0],turnKey:page.turnKey,answerKey:page.answerKey},attempt);
      adoptAck=true;
      if(prepared.executionOwner!=='background'&&(typeof prepared.bridgeHostId!=='string'||!prepared.bridgeHostId||prepared.bridgeHostId.length>128))
        throw fail('E_BRIDGE_HOST','候选缺少确定的侧栏宿主定位，尚未执行；请在空闲后更新侧栏与网页');
      if(closed||epoch!==lifecycleEpoch)return;
      if(grant){
        assertActive(grant);
        if(prepared.requestId!==grant.requestId||prepared.expiresAt!==grant.expiresAt||!sameRequestScope(prepared,grant))
          throw fail('E_BRIDGE_CONTEXT','预批准范围或期限已改变');
      }
      if(win.location.href!==url||prepared.source?.url!==url||prepared.candidate?.text!==page.blocks[0]||
        prepared.candidate?.turnKey!==page.turnKey||prepared.candidate?.answerKey!==page.answerKey)
        throw fail('E_BRIDGE_CONTEXT','采用期间对话或候选身份已改变');
      const adoptedRequest=validateChatGPTTaskRequest(JSON.stringify({protocol:CHATGPT_TASK_REQUEST_PROTOCOL,
        kind:'opendesk.task.request',version:1,requestId:prepared.requestId,taskId:prepared.taskId,
        args:prepared.args,targetUrl:prepared.targetUrl,installation:prepared.installation}));
      if(adoptedRequest.taskId!==intent.taskId||prepared.returnMode!==intent.returnMode||
        (intent.returnMode!==undefined&&prepared.executionOwner!=='background')||(!v2&&adoptedRequest.targetUrl!==intent.targetUrl))
        throw fail('E_BRIDGE_CONTEXT','采用回执与对话任务不匹配');
      if(activeGrant){
        if(conversationGrant!==activeGrant||prepared.mode!=='auto'||prepared.conversationGrantId!==activeGrant.grantId||
          !sameFields(prepared.installation,activeGrant.installation)||!Number.isInteger(prepared.remainingRuns)||
          prepared.remainingRuns!==activeGrant.remainingRuns-1)
          throw fail('E_BRIDGE_CONTEXT','本聊天许可或次数回执不匹配，未执行');
        activeGrant.remainingRuns=prepared.remainingRuns;
      }
      state={...adoptedRequest,...(intent.returnMode!==undefined?{returnMode:intent.returnMode}:{}),url,source:prepared.source,expiresAt:prepared.expiresAt,candidate:prepared.candidate,
        bridgeHostId:prepared.executionOwner==='background'?undefined:prepared.bridgeHostId,
        adoptedRequest,attempted:false,cancelled:false,sendSubmitted:false,settled:false,deliveryStarted:false,
        persistentAuto,intentProtocol,pendingAuto:prepared.pendingApproval===true,backgroundOwner:prepared.executionOwner==='background',
        mode:prepared.pendingApproval?null:persistentAuto||grant||activeGrant?'auto':null,
        approvedTurnKey:page.turnKey,taskName:prepared.taskName||grant?.taskName};
      clearReceipt();
      // Show the accepted request in the controls too, rather than leaving a
      // previous manual selection above the correct execution summary.
      const key='installed:'+state.taskId;
      let option=installedOptions.find(item=>item.value===key);
      if(!option){
        option=doc.createElement('option');option.value=key;
        taskSelect.append(option);installedOptions.push(option);
      }
      const name=state.taskName||installedTasks.get(key)?.name;
      if(!installedTasks.has(key))installedTasks.set(key,{taskId:state.taskId,
        name:state.taskName,version:state.installation.version,installation:state.installation,
        description:'目标：'+state.targetUrl+'；参数：'+JSON.stringify(state.args)});
      option.textContent=(name?name+' · ':'')+state.taskId+' @ '+state.installation.version;
      taskSelect.value=key;targetInput.value=state.targetUrl;argsInput.value=JSON.stringify(state.args);
      argsHelp.textContent='';
      selection.textContent='本次脚本：'+state.taskId+'\n目标：'+state.targetUrl+'\n参数：'+JSON.stringify(state.args);
      if(state.backgroundOwner&&!state.pendingAuto){
        note('已建立任务请求，等待后台确认。');
        state.attempted=true;update();
        const key=prepared.draftHandoffKey;
        if(key!==undefined&&(!DRAFT_HANDOFF_KEY.test(key)||state.installation.version!=='0.2.4'||
          state.taskId!=='chatgpt.conversation.create'||state.args.send!==false||state.returnMode!=='none'))
          throw fail('E_BRIDGE_CONTEXT','拟稿交接不匹配，请查询原请求');
        const ready=await send({kind:'background-ready',requestId:state.requestId,...(key?{handoffKey:key}:{})});
        if(key&&(ready?.requestId!==state.requestId||ready.ready!==true||ready.draftOnce!==true))
          throw fail('E_BRIDGE_OUTCOME_UNKNOWN','拟稿启动回执未知，请查询原请求');
        if(key)state.onceApproved=true;
        assertActive(state);
      }
      observe();note(state.pendingAuto?(v2?
        'V2 待独立批准：已绑定安装任务与固定入口；历史 V1 授权不适用。请在可信侧栏审阅并批准本候选一次。':
        '待批准：本轮输入、目标或安装不在现有任务授权内；尚未执行。请在可信侧栏审阅任务范围；允许变化的关键词以后无需重复批准。'):state.backgroundOwner?(state.returnMode==='none'?'已交给框架后台；本次不向原对话回填。':state.returnMode==='draft'?'已交给框架后台；完成后只填写本聊天草稿，不发送。':'已交给框架后台；关闭侧栏仍会执行并向此聊天回传一次。'):persistentAuto?'已匹配可信侧栏中的任务授权规则，将自动执行新候选。':grant||activeGrant?'已匹配授权的新任务，将自动执行一次。':automatic?
        '已自动识别待执行任务。请核对脚本、网址和参数，只需点击一次“执行”。':
        '已采用对话任务，尚未执行。请核对脚本、网址和参数，点击“执行”或批准本次自动执行。');
    }catch(error){
      if(closed||epoch!==lifecycleEpoch)return;
      if(continuation&&error.code==='E_WORKFLOW_WAITING_PARENT'){
        earlyParentId=continuation.parentRequestId;
        proposal=null;
        note('已收到续步候选，等待父任务结果和资源释放。');
        return;
      }
      if(grantSubmitted&&(adoptAck||!error.code||
        ['E_BRIDGE_TRANSPORT','E_BRIDGE_OUTCOME_UNKNOWN','E_BRIDGE_CONTEXT'].includes(error.code))){
        approvalUnknown=true;deferredDiscovery=null;
      }
      // Binding/format errors have not submitted execute. Keep the grant
      // cancellable without asking a nonexistent Controller run to stop.
      note((error.code||'E_BRIDGE')+'：'+error.message+'；未自动重试。'+
        (error.code==='E_BRIDGE_REPLAY'?'候选已使用或结果未知，请查询或停止原请求，不要更换身份补跑。':''),true);
    }
    finally{verifyingReplyUrl=null;pending=false;preparing=false;if(!closed){update();scheduleCheck();}}
    if(!closed&&epoch===lifecycleEpoch&&!approvalUnknown&&state?.mode==='auto'&&!state.future&&!state.attempted)void execute('auto');
  };
  conversationButton.addEventListener('click',async event=>{
    if(!event.isTrusted||conversationButton.disabled||pending||cancelPending||deliveryPending)return;
    const owner=state?.candidate&&!state.cancelled&&!state.attempted?state:null;
    const selected=owner||selectedTask(),url=win.location.href,targetUrl=owner?.targetUrl||targetInput.value.trim();
    let approved;
    pending=true;preparing=true;update();
    try{
      validatePage();
      approved=await send({kind:'approve-conversation-task',taskId:selected.taskId,targetUrl,
        installation:selected.installation,...(owner?{requestId:owner.requestId,...adoptedMessage()}: {})});
      if(closed||win.location.href!==url||approved.source?.url!==url||approved.taskId!==selected.taskId||
        approved.targetUrl!==targetUrl||!sameFields(approved.installation,selected.installation)||
        typeof approved.grantId!=='string'||approved.parameterPolicy!=='installed-schema'||
        !Number.isFinite(approved.expiresAt)||approved.expiresAt<=Date.now()||approved.expiresAt>Date.now()+1800000||
        !Number.isInteger(approved.remainingRuns)||approved.remainingRuns!==(owner?9:10))
        throw fail('E_BRIDGE_CONTEXT','本聊天授权范围回执不匹配，未执行');
      conversationGrant={...approved,url};
      if(owner){
        assertActive(owner);
        if(approved.currentRequest?.requestId!==owner.requestId||approved.currentRequest.mode!=='auto')
          throw fail('E_BRIDGE_CONTEXT','本次命令授权回执不匹配');
        owner.mode='auto';owner.expiresAt=approved.currentRequest.expiresAt;
      }
      note(owner?'已允许本聊天，将执行当前命令。':'本聊天已授权。发送新的任务命令即可；无需清空草稿或等待上一条回复。');
    }catch(error){
      approvalUnknown=!!approved||['E_BRIDGE_TRANSPORT','E_BRIDGE_OUTCOME_UNKNOWN'].includes(error.code);
      if(approved?.grantId){
        conversationGrant=null;
        await send({kind:'revoke-request',requestId:approved.grantId}).catch(()=>{});
      }
      note((error.code||'E_BRIDGE_APPROVAL')+'：'+error.message+'；未自动重试。',true);
    }finally{pending=false;preparing=false;update();scheduleCheck();}
    if(owner&&owner===state&&owner.mode==='auto'&&!approvalUnknown)void execute('auto');
  });
  revokeConversationButton.addEventListener('click',async event=>{
    if(!event.isTrusted||revokeConversationButton.disabled)return;
    const grant=conversationGrant;conversationGrant=null;pending=true;update();
    try{
      const receipt=await send({kind:'revoke-request',requestId:grant.grantId});
      if(receipt?.requestId!==grant.grantId||receipt.revoked!==true)
        throw fail('E_BRIDGE_OUTCOME_UNKNOWN','撤销回执不匹配');
      approvalUnknown=false;deferredDiscovery=null;
      note('本聊天授权已撤销。后续命令需重新确认。');
    }catch(error){conversationGrant=grant;approvalUnknown=true;note('本地已停止自动执行，撤销回执未知：'+error.message,true);}
    finally{pending=false;update();scheduleCheck();}
  });
  control('adopt',adoptButton,()=>{
    if(adoptButton.disabled)return;
    return adoptLatest();
  });
  control('preapprove',preapproveButton,async()=>{
    if(preapproveButton.disabled||pending||cancelPending||deliveryPending)return;
    pending=true;preparing=true;update();
    try{
      validatePage();const url=win.location.href,selected=selectedTask(),choice=taskSelect.value;
      const snap=site.inspect();
      if(!selected)throw fail('E_BRIDGE_INSTALL','请从已安装脚本中选择准确版本');
      if(composition||!snap.ok||!snap.idle||snap.busy||!snap.answerComplete||snap.rich||snap.draft!=='')
        throw fail('E_CHAT_PENDING','请在官网空闲且无草稿、附件或输入法编辑时预批准；正在生成的回复不能预批准');
      const baseline=readPage({expectedUrl:url,identityOnly:true,taskIntent:true,requireComplete:true});
      if(!baseline.ok||!baseline.answerKey||baseline.turnKey==='no-user')
        throw fail('E_CHAT_TURN','请先建立正式对话并等待上一条回答完成');
      const inputArgs=argsInput.value,targetUrl=targetInput.value.trim();
      let args;try{args=JSON.parse(inputArgs);}catch{throw fail('E_BRIDGE_FORMAT','脚本参数必须是完整 JSON 对象');}
      const prepared=await send({kind:'preapprove-next-task',taskId:selected.taskId,args,targetUrl,installation:selected.installation});
      const current=site.inspect();
      const after=readPage({expectedUrl:url,identityOnly:true,taskIntent:true,requireComplete:true});
      if(win.location.href!==url||taskSelect.value!==choice||inputArgs!==argsInput.value||targetInput.value.trim()!==targetUrl||
        !current.ok||!current.idle||current.busy||!current.answerComplete||current.rich||current.draft!==''||composition||
        !after.ok||after.turnKey!==baseline.turnKey||after.answerKey!==baseline.answerKey||
        prepared.baseline?.turnKey!==baseline.turnKey||prepared.baseline?.answerKey!==baseline.answerKey||
        prepared.source?.url!==url||prepared.taskId!==selected.taskId||prepared.targetUrl!==targetUrl||
        !sameFields(prepared.installation,selected.installation)||
        !Number.isFinite(prepared.expiresAt)||prepared.expiresAt<=Date.now()||prepared.expiresAt>Date.now()+300000)
        throw fail('E_BRIDGE_CONTEXT','预批准期间会话、回答或安装范围已改变；不会绑定旧生成');
      state={...prepared,url,future:true,attempted:false,cancelled:false,mode:'auto',taskName:selected.name};
      clearReceipt();
      discovery.reset(current);
      selection.textContent='预批准脚本：'+state.taskId+'\n目标：'+state.targetUrl+'\n参数：'+JSON.stringify(state.args);
      note('已预批准一次，5 分钟内有效。请现在向官网发送新指令；仅匹配此脚本、网址、参数和安装版本的新完整回复可自动运行。');
    }catch(error){note((error.code||'E_BRIDGE_APPROVAL')+'：'+error.message+'；不会自动重试。',true);}
    finally{pending=false;preparing=false;update();scheduleCheck();}
  });
  control('prepare',prepareButton,async()=>{
    if(pending||cancelPending||deliveryPending)return;
    pending=true;preparing=true;update();
    try {
      validatePage();
      const snap=site.inspect();
      if(!snap.ok)throw fail('E_CHAT_COMPOSER',snap.reason||'官网输入框不可用，未覆盖');
      if(composition)throw fail('E_CHAT_IME','输入法仍在编辑，未覆盖');
      if(!snap.idle)throw fail('E_CHAT_PENDING','官网回复尚未确认完成，未覆盖');
      if(snap.rich||snap.draft!=='')throw fail('E_CHAT_DRAFT','官网有草稿或附件，未覆盖');
      const selected=selectedTask(),choice=taskSelect.value;
      if(choice===INSTALLED_CHOICE)throw fail('E_BRIDGE_REQUEST','请先选择一个已安装脚本');
      const taskId=selected?.taskId||choice;
      let args=taskId===BAIDU_TASK_ID&&!selected?{query:String(queryInput.value||'').trim(),limit:3}:{};
      let scope={};
      if(selected){
        const inputArgs=argsInput.value;
        try{args=JSON.parse(inputArgs);}catch{throw fail('E_BRIDGE_FORMAT','脚本参数必须是完整 JSON 对象');}
        const targetUrl=targetInput.value.trim();
        const checked=await send({kind:'prepare-task',taskId,args,targetUrl,installation:selected.installation});
        if(taskSelect.value!==choice||argsInput.value!==inputArgs||targetInput.value.trim()!==targetUrl)
          throw fail('E_BRIDGE_CONTEXT','核验期间脚本、参数或网址发生变化');
        if(checked.taskId!==taskId||checked.targetUrl!==targetUrl||
          !sameFields(checked.installation,selected.installation))
          throw fail('E_BRIDGE_CONTEXT','可信宿主返回的安装版本或目标不匹配');
        args=checked.args;scope={targetUrl:checked.targetUrl,installation:checked.installation};
      }
      // Refuse malformed queries before minting a one-use Worker nonce.
      validateChatGPTTaskRequest(JSON.stringify({protocol:CHATGPT_TASK_REQUEST_PROTOCOL,
        kind:'opendesk.task.request',version:1,
        requestId:'00000000-0000-4000-8000-000000000000',taskId,args,...scope}));
      const url=win.location.href;
      const prepared=await send({kind:'prepare',taskId,args,...scope});
      if(taskSelect.value!==choice||(!selected&&taskId===BAIDU_TASK_ID&&String(queryInput.value||'').trim()!==args.query))
        throw fail('E_BRIDGE_CONTEXT','准备期间任务或关键词已改变，请重新建立请求');
      if(prepared.taskId!==undefined&&!sameRequestScope(prepared,{taskId,args,...scope}))
        throw fail('E_BRIDGE_CONTEXT','可信准备回执的任务和参数不匹配');
      if(selected&&!sameRequestScope(prepared,{taskId,args,...scope}))
        throw fail('E_BRIDGE_CONTEXT','已安装脚本未获得完整的一次性版本和目标绑定');
      if(taskId===BAIDU_TASK_ID&&prepared.taskId!==BAIDU_TASK_ID)
        throw fail('E_BRIDGE_CONTEXT','百度请求未获得可信 Worker 的任务参数绑定');
      if(win.location.href!==url||prepared.source?.url!==url)throw fail('E_CHAT_TARGET','准备期间切换了对话');
      if(composition)throw fail('E_CHAT_IME','准备期间输入法开始编辑，未回填');
      const prompt=bridgePrompt(prepared.requestId,taskId,args,scope);
      const inserted=prepareChatGPTBridgeDraft(site,prompt,snap);
      if(!inserted?.ok)throw fail('E_CHAT_FILL',inserted?.reason||'无法写入原生输入框');
      state={requestId:prepared.requestId,taskId,args,...scope,url,source:prepared.source,expiresAt:prepared.expiresAt,
        bridgeHostId:prepared.bridgeHostId,
        attempted:false,cancelled:false,sendSubmitted:false,settled:false,deliveryStarted:false,mode:null,approvedTurnKey:null};
      clearReceipt();
      selection.textContent='本次脚本：'+taskId+'\n目标：'+targetLabel(state)+'\n参数：'+JSON.stringify(args);
      note('已建立请求，尚未执行。\n请先在 ChatGPT 发送，待识别到任务标记后点击“执行”，或批准本次自动执行。');
    }catch(error){note((error.code||'E_BRIDGE')+'：'+error.message,true);}
    finally{pending=false;preparing=false;update();scheduleCheck();}
  });
  control('approve-once',autoButton,async()=>{
    if(pending||cancelPending||deliveryPending||!state||state.cancelled||state.mode||state.attempted)return;
    const owner=state;
    pending=true;update();
    try{
      validatePage();
      if(state.candidate){
        const {page}=observe();
        await send({kind:'authorize-task',requestId:state.requestId,mode:'auto',...adoptedMessage()});
        assertActive(owner);state.approvedTurnKey=page.turnKey;state.mode='auto';
        note('已批准本次采用的对话任务，尚未运行；候选核验通过后只执行一次。');return;
      }
      const snap=site.inspect();
      if(!snap.ok||!isUserTurn(snap,state.requestId))
        throw fail('E_CHAT_TURN','请先在官网发送包含本次请求身份的用户消息');
      const identity=readPage({expectedUrl:state.url,identityOnly:true,requestId:state.requestId});
      if(!identity.ok||identity.turnKey==='no-user')throw fail('E_CHAT_TURN','无法确认本次用户轮次');
      await send({kind:'authorize',requestId:state.requestId,mode:'auto'});
      assertActive(owner);
      state.approvedTurnKey=identity.turnKey;state.mode='auto';
      note('已批准 '+taskLabel(state)+' 本次自动执行，尚未运行。\n正在等待本轮 AI 完整返回任务标记；匹配后只运行一次，结果回到当前聊天。');
    }catch(error){if(owner.cancelled)return;note((error.code||'E_BRIDGE_APPROVAL')+'：'+error.message,true);}
    finally{pending=false;update();scheduleCheck();}
  });
  control('cancel',cancelButton,async()=>{
    if(preparing||!state||state.cancelled||state.sendSubmitted||state.settled)return;
    const owner=state,attempted=owner.attempted,grant=conversationGrant;
    conversationGrant=null;
    // Fence synchronously, before either transport can yield. Keep the original
    // operation pending until its own promise settles; cancellation is not Run release.
    owner.cancelled=true;owner.attempted=true;cancelPending=true;
    note('已在本页取消后续执行与回传；正在核查撤销和停止请求…');update();
    const revoke=send({kind:'revoke-request',requestId:owner.requestId});
    const stop=attempted?send({kind:owner.backgroundOwner?'background-stop':'cancel',requestId:owner.requestId,
      source:owner.source,sourceUrl:owner.url}):Promise.resolve(null);
    try{
      const results=await Promise.allSettled([revoke,stop,
        grant?send({kind:'revoke-request',requestId:grant.grantId}):Promise.resolve(null)]);
      const revoked=results[0].status==='fulfilled'&&results[0].value?.requestId===owner.requestId&&
        results[0].value?.revoked===true;
      const receipt=results[1].status==='fulfilled'?results[1].value:null;
      const runHint=typeof receipt?.runId==='string'?'；运行 ID：'+receipt.runId:'';
      const stopped=!attempted||(receipt?.cancelled===true&&
        (receipt.runId===null||typeof receipt.runId==='string')&&
        ['stop-requested','awaiting-run-identity','settled'].includes(receipt.executionState)&&
        receipt.deliveryState==='cancelled');
      const grantRevoked=!grant||(results[2].status==='fulfilled'&&results[2].value?.revoked===true);
      if(!grantRevoked)approvalUnknown=true;
      if(!revoked||!stopped||!grantRevoked||owner.deliveryStarted){
        note('UNKNOWN：本页已禁止继续执行与回传；停止或交付状态未确认，不保证已停止、释放或撤回。'+runHint,true);
      }else{
        note(attempted?'已取消后续回传；停止请求已登记，执行停止和资源释放仍待核查。'+runHint:
          '本次请求已取消，授权已撤销；不会执行。');
      }
    }finally{cancelPending=false;update();scheduleCheck();}
  });
  control('run',runButton,()=>{void execute('manual');});
  let autoPollBusy=false;
  const reportWaitingRound=()=>{
    const sourceUrl=win.location.href;
    if(witnessedRound?.key&&witnessedRound.waitingSource!==sourceUrl&&chatGPTConversationId(sourceUrl)){
      witnessedRound.waitingSource=sourceUrl;
      witnessedRound.navigationEpoch=diagnosticNavigationEpoch;
      reportDiagnostic('witness','witnessed',{sourceUrl,roundKey:witnessedRound.key});
      reportDiagnostic('reply','waiting',{sourceUrl,roundKey:witnessedRound.key});
    }
  };
  const collectorAttached=()=>observing()&&discoveryObserver!==null&&win.document===doc&&
    observedRoot!==null&&doc.documentElement===observedRoot;
  const interruptCollector=(code,observedAt=Date.now())=>{
    if(collector)reportDiagnostic('collector','interrupted',{sourceUrl:collector.sourceUrl,
      sequence:collector.sequence+1,observedAt,code});
    collector=null;generation=null;
  };
  const collectDiagnostic=snapshot=>{
    const sourceUrl=win.location.href,observedAt=Date.now();
    if(!collectorAttached()||snapshot?.ok!==true||!chatGPTConversationId(sourceUrl)){
      interruptCollector('collector-unavailable',observedAt);return false;
    }
    if(collector&&(collector.sourceUrl!==sourceUrl||collector.navigationEpoch!==diagnosticNavigationEpoch||
      observedAt<collector.observedAt||observedAt-collector.observedAt>=COLLECTOR_GAP_MS))
      interruptCollector('collector-discontinuity',observedAt);
    if(!collector){
      const key=diagnosticKey();
      if(!key)return false;
      collector={key,sourceUrl,observedAt,sequence:0,navigationEpoch:diagnosticNavigationEpoch};
      reportDiagnostic('collector','baseline',{sequence:0,observedAt});
      return false;
    }
    if(observedAt-collector.observedAt>=RECONCILE_INTERVAL_MS){
      collector.observedAt=observedAt;
      reportDiagnostic('collector','heartbeat',{sequence:++collector.sequence,observedAt});
    }
    return true;
  };
  function dispatchDocumentCommand(observed){
    const token=witnessedRound?.subscriptionToken;
    const officialId=node=>node.getAttribute?.('data-message-id')||node.getAttribute?.('data-chatgpt-search-message-ids');
    void subscription?.complete(token,{edited:witnessedRound?.edited===true,
      userId:officialId(observed.user),assistantId:officialId(observed.answer)});
    const routes=subscription?.protocols?.(token);
    if(!routes?.length)return false;
    const page=readPage({expectedUrl:win.location.href,protocols:[],documentProtocols:routes,
      taskIntent:true,requireComplete:true});
    if(!page.ok)return false;
    const text=page.blocks[0],{protocol}=JSON.parse(text);
    if(!routes.includes(protocol))return false;
    if(chatGPTConversationRoute({userText:observed.user.textContent,answerText:text})==='task'){
      void subscription.dispatch(token,protocol,text).catch(error=>{
        console.warn('Document command rejected',error.code||'E_SUBSCRIPTION');
      });
    }
    return true;
  }
  const observeDiscovery=snapshot=>{
    if(!commandActive()){
      const observed=discovery.observe(snapshot);
      if(observed&&!isDeliveredUser(observed.user))dispatchDocumentCommand(observed);
      if(observed||discovery.status().stage==='cancelled')witnessedRound=null;
      return;
    }
    const continuous=collectDiagnostic(snapshot);
    if(witnessedRound?.waitingSource===win.location.href&&witnessedRound.navigationEpoch!==diagnosticNavigationEpoch)
      witnessedRound=null;
    // A manually sent unchanged returned draft is still result data, not a
    // new task authority. Exact user edits may release the original claim.
    if(acknowledgedDraft){
      const {url,claim,token}=acknowledgedDraft;
      if(url!==win.location.href||!claim.isHeld())acknowledgedDraft=null;
      else if(site.confirm(token.before,token.text,snapshot)){
        const node=snapshot.users.at(-1);
        deliveredTurn={url,node,key:userKey(node),text:node.textContent};
        claim.confirmed();
        if(!claim.isHeld())acknowledgedDraft=null;
      }
    }
    const hadWitness=witnessedRound!==null;
    const observed=discovery.observe(snapshot);
    const {stage}=discovery.status();
    if(stage==='cancelled'){
      messageNotice={url:win.location.href,stage:'cancelled',text:'本条未执行：官网已停止本轮回复，没有完整任务候选。需要执行时请正常提出新需求。'};
    }
    if(observed){
      const roundKey=witnessedRound?.key;
      if(!isDeliveredUser(observed.user)){
        if(dispatchDocumentCommand(observed)||subscription&&!subscription.commandActive(witnessedRound?.subscriptionToken)){
          witnessedRound=null;
          return;
        }
        if(roundKey)reportDiagnostic('reply','complete',{roundKey});
        deferredDiscovery={...observed,url:win.location.href,route:snapshot.route,roundKey,diagnosticNavigationEpoch,
          migrationEpoch:witnessedRound?.migrationEpoch,
          subscriptionToken:witnessedRound?.subscriptionToken,
          userText:observed.user.textContent||'',answerText:observed.answer.textContent||''};
      }
      witnessedRound=null;
    }else if(witnessedRound){
      if(stage==='submitted'||stage==='waiting-reply')reportWaitingRound();
      else{
        if(witnessedRound.key&&witnessedRound.waitingSource===win.location.href)
          reportDiagnostic('reply','unknown',{roundKey:witnessedRound.key,code:'witness-retired'});
        witnessedRound=null;
      }
    }
    if(snapshot?.ok!==true)return;
    if(!snapshot.busy){generation={busy:false,observedAt:Date.now(),collectorKey:collector?.key};return;}
    if(generation?.busy)return;
    if(!witnessedRound){
      const roundKey=diagnosticKey();
      const startedInCoverage=continuous&&generation?.busy===false&&generation.collectorKey===collector?.key&&!hadWitness;
      if(roundKey)reportDiagnostic('reply',startedInCoverage?'unwitnessed':'unknown',
        {roundKey,coveredFrom:startedInCoverage?generation.observedAt:undefined,
          code:startedInCoverage?'no-send-witness':'generation-coverage-unknown'});
    }
    generation={busy:true};
  };
  // Events wake the SAME checked admission path; they never arm submission.
  // Coalesce a DOM batch without waiting for a throttled background interval.
  let checkQueued=false;
  const scheduleCheck=()=>{
    if(!observing()||checkQueued)return;
    checkQueued=true;
    queueMicrotask(()=>{checkQueued=false;if(!closed)checkPage();});
  };
  const onMutation=records=>{
    if(!observing())return;
    const replaced=observedRoot!==doc.documentElement;
    if(replaced)observeCurrentRoot();
    if(!replaced&&!records.some(record=>record.target!==doc&&record.target!==root&&!root.contains(record.target)))return;
    // Capture the optimistic first user immediately, before its formal /c/
    // route can replace the provisional one. Delayed checks revalidate it.
    observeDiscovery(site.inspect());scheduleCheck();
  };
  // Observe document children for root replacement and the current root for
  // native composer and message mutations. Both belong to the same observer.
  let observedRoot=null,discoveryObserver=null,poll;
  function observeCurrentRoot(){
    if(!discoveryObserver)return;
    discoveryObserver.disconnect();
    discoveryObserver.observe(doc,{childList:true});
    observedRoot=doc.documentElement;
    if(!observedRoot)return;
    discoveryObserver.observe(observedRoot,{subtree:true,childList:true,
    characterData:true,attributes:true,attributeFilter:['data-talvt-turn-state','data-is-streaming','aria-busy',
      'hidden','inert','aria-hidden','style','class','aria-label','title','data-testid',
      'data-message-author-role','data-message-role','data-chatgpt-search-unit-key','data-content-search-unit-key',
      'disabled','readonly','contenteditable']});
  }
  const checkPage=()=>{
    if(!observing())return;
    const snapshot=site.inspect();
    if(viewUrl!==win.location.href){
      invalidateRefreshNavigation();
      viewUrl=win.location.href;proposal=null;messageNotice=null;conversationReady=null;clearReceipt();
      // Discovery separately binds a witnessed first user to its new /c/.
      // Clearing UI here must not erase that observation.
    }
    observeDiscovery(snapshot);
    if(!commandActive())return;
    if(watchedParent&&(watchedParent.sourceUrl!==win.location.href||state||witnessedRound))watchedParent=null;
    if(watchedParent&&!pending&&snapshot.ok&&snapshot.idle&&snapshot.answerComplete){
      const continuation=watchedParent;
      watchedParent=null;
      observingParent=adoptLatest({continuation}).finally(()=>{observingParent=null;});
      return;
    }
    // Retain one complete observation while its earlier execution is settling.
    // Recheck the exact current DOM before adopting it; this is not a run queue.
    if(deferredDiscovery&&(deferredDiscovery.url!==win.location.href||
      (deferredDiscovery.user.textContent||'')!==deferredDiscovery.userText||
      (deferredDiscovery.answer.textContent||'')!==deferredDiscovery.answerText))deferredDiscovery=null;
    if(!state)update(); // ChatGPT creates the first /c/... route without reloading.
    composerClaim?.navigation();
    if(state&&win.location.href!==state.url){
      conversationGrant=null;approvalUnknown=false;deferredDiscovery=null;deliveredTurn=null;
      clearReceipt();
      // Fence the old owner before releasing the new conversation's UI. Its
      // in-flight callbacks retain this cancelled object and cannot deliver
      // into a replacement state. The SW navigation fence owns revocation.
      state.cancelled=true;state.attempted=true;
      if(pending||cancelPending||deliveryPending){
        note('原对话已切换；旧请求正在收尾，禁止回传。',true);update();return;
      }
      state=null;deferredDiscovery=null;conversationReady=null;discovery.reset(snapshot);update();
      return;
    }
    if(conversationGrant&&(conversationGrant.url!==win.location.href||Date.now()>=conversationGrant.expiresAt)){
      conversationGrant=null;update();
    }
    // Read-only original request status; never retries a Run or fills A.
    if(['none','draft','send'].includes(state?.returnMode)&&state.backgroundOwner&&state.attempted&&!state.settled&&!state.cancelled&&
      !state.terminalRead&&Date.now()>=(state.terminalReadAfter??0)){
      const owner=state;owner.terminalRead=true;owner.terminalReadAfter=Date.now()+RECONCILE_INTERVAL_MS;
      Promise.resolve().then(()=>api.runtime.sendMessage({protocol:WEB_TASK_PROTOCOL,kind:'query',requestId:owner.requestId}))
        .then(reply=>{
          const data=reply?.data;
          // A refusal before dispatch never sends a delivery message to this document.
          const terminal=owner.returnMode==='none'?
            data?.delivery==='not-required'&&['completed','failed','stopped'].includes(data.state):
            data?.delivery==='refused'&&data.state==='completed'&&!owner.deliveryStarted;
          if(!terminal||closed||owner!==state||owner.cancelled||owner.settled||win.location.href!==owner.url||
            reply?.ok!==true||data.requestId!==owner.requestId||
            typeof data.runId!=='string'||!data.runId||typeof data.resultId!=='string'||!data.resultId||
            (owner.runId&&owner.runId!==data.runId)||(owner.resultId&&owner.resultId!==data.resultId))return;
          owner.runId=data.runId;owner.resultId=data.resultId;owner.executionFinished=true;owner.settled=true;
          if(data.delivery==='refused')note('结果回传已拒绝，原对话未写入。请从记录查看原结果。',true);
          else note(data.state==='failed'?'新对话任务执行失败 · 不需要回填':data.state==='stopped'?'新对话任务已停止 · 不需要回填':
            owner.args.send?'新对话任务已完成 · 不需要回填':'新对话草稿已准备 · 未发送 · 不需要回填',data.state==='failed');
          update();scheduleCheck();
        }).catch(()=>{}).finally(()=>{owner.terminalRead=false;});
    }
    if(deferredDiscovery&&!approvalUnknown&&!pending&&!cancelPending&&!deliveryPending&&
      (!state||state.cancelled||state.settled||state.future&&!state.attempted)){
      const event=deferredDiscovery;deferredDiscovery=null;
      if(matchesDiscovery(event,snapshot)){
        const route=chatGPTConversationRoute(event);
        if(route==='conflict'){
          conversationAdapter?.conflict();
          note('任务路由冲突：文件需求和网页 Task 候选不能在同一轮执行；两者均未启动。',true);return;
        }
        if(route==='files'){
          if(!conversationAdapter?.conversation(event))note('本轮文件接入未就绪或已停止，未执行，也不会改由网页 Task 执行。',true);
          return;
        }
        if(event.diagnosticNavigationEpoch!==diagnosticNavigationEpoch)delete event.roundKey;
        void adoptLatest({automatic:true,discovered:event,
          grant:state?.future&&!state.cancelled&&!state.attempted?state:null});
      }else if(event.roundKey)reportDiagnostic('reply','unknown',
        {sourceUrl:event.url,roundKey:event.roundKey,code:'E_BRIDGE_CONTEXT'});
      return;
    }
    if(state?.future){
      if(!state.attempted&&Date.now()>=state.expiresAt){
        state.attempted=true;note('预批准已过期，未运行。请重新审阅并预批准。',true);update();
      }
      return;
    }
    if(!state||state.cancelled||state.attempted||state.pendingAuto||pending||autoPollBusy||state.mode==='auto'&&approvalUnknown)return;
    if(state.expiresAt&&Date.now()>=state.expiresAt){
      state.attempted=true;note('本次请求已过期，未触发运行。请重新建立请求。',true);update();return;
    }
    autoPollBusy=true;
    try{
      observe();
      if(state.mode==='auto')void execute('auto');
      else if(!state.candidateSeen){
        state.candidateSeen=true;
        note('已识别任务标记：'+taskLabel(state)+'\n参数：'+JSON.stringify(state.args)+'\n尚未运行。点击“执行”将操作浏览器，并把返回值发送到当前聊天。');
      }
    }catch(error){
      if(['E_BRIDGE_CONTEXT','E_BRIDGE_SCHEMA','E_BRIDGE_FORMAT','E_BRIDGE_LIMIT'].includes(error.code))
        note('候选无法执行：'+error.code+'：'+error.message+'；未执行。',true);
      // Incomplete streaming output cannot trigger execution.
    }
    finally{autoPollBusy=false;}
  };
  // Safety net for route/property changes that have no observable DOM event.
  const wakeEvents=[[doc,'input'],[doc,'change'],[doc,'visibilitychange'],
    [win,'focus'],[win,'popstate'],[win,'hashchange']];
  const beginComposition=event=>{composition=true;beginEdit(event);};
  const endComposition=event=>{
    if(!event.isTrusted||!event.data||event.data!==edited?.data)edited=null;
    composition=false;endEdit();scheduleCheck();
  };
  const listenerEvents=[...wakeEvents.map(([target,type])=>[target,type,scheduleCheck]),
    [doc,'compositionstart',beginComposition],[doc,'compositionend',endComposition],
    [doc,'keydown',beginEdit],[doc,'keyup',endEdit],[doc,'input',observeEdit],[win,'blur',endEdit],
    [doc,'click',onComposerSubmission],[doc,'keydown',onComposerSubmission]];
  function setActive(enabled){
    if(listening===enabled||closed)return;
    listening=enabled;
    if(!enabled){
      interruptCollector('collector-unavailable');
      discoveryObserver?.disconnect();discoveryObserver=null;observedRoot=null;
      win.clearInterval(poll);
      for(const [target,type,handler] of listenerEvents)target.removeEventListener(type,handler,true);
      composition=false;edited=null;endEdit();deferredDiscovery=null;witnessedRound=null;watchedParent=null;
      discovery.reset(null);
      return;
    }
    const baseline=site.inspect();
    discovery.reset(baseline);
    if(win.MutationObserver)discoveryObserver=new win.MutationObserver(onMutation);
    observeCurrentRoot();
    for(const [target,type,handler] of listenerEvents)target.addEventListener(type,handler,true);
    poll=win.setInterval(checkPage,RECONCILE_INTERVAL_MS);
    if(discoveryObserver)observeDiscovery(baseline);
  }
  function retireCommand(){
    deferredDiscovery=null;collector=null;generation=null;watchedParent=null;
    conversationGrant=null;proposal=null;
  }
  // The only sender of this message is the existing trusted Sidebar extension
  // context after durable Controller result verification. This script cannot
  // inspect or forge the Foundation ledger and never authorizes another Run.
  const deliver=async message=>{
    if(!state||(state.returnMode!==undefined&&!['draft','send'].includes(state.returnMode))||message.returnMode!==state.returnMode||state.cancelled||!state.attempted||state.deliveryStarted||message.requestId!==state.requestId||
      message.sourceUrl!==state.url||message.mode!==state.mode||win.location.href!==state.url)
      throw fail('E_BRIDGE_DELIVERY','请求身份或会话已变化，禁止回填');
    const owner=state;
    state.deliveryStarted=true;deliveryPending=true;update();  // ambiguous effects cannot be retried
    try{
    const identity=readPage({expectedUrl:state.url,identityOnly:true,requireComplete:true,...(state.candidate?{taskIntent:true}:{})});
    if(!identity.ok||identity.turnKey!==message.turnKey||identity.answerKey!==message.answerKey)
      throw fail('E_CHAT_ANSWER','执行期间官网回答已被改写或重新生成');
    if(composition)throw fail('E_CHAT_IME','输入法仍在编辑，真实结果仅保留在 Host');
    if(typeof message.text!=='string'||!message.text||new TextEncoder().encode(message.text).byteLength>MAX_DELIVERY_BYTES)
      throw fail('E_BRIDGE_LIMIT','结果回传过长或无内容');
    let deliveryClaim=null; // loss permanently fences this delivery, never a later request
    const staged=message.staged===true&&owner.backgroundOwner;
    const revision=staged?crypto.randomUUID():null;
    const checkDelivery=async(stage,contentSha256)=>{
      const permission=await send({kind:'check-delivery',requestId:state.requestId,mode:state.mode,
        ...(staged?{stage,revision,...(contentSha256?{contentSha256}:{})}:{}),
        runId:message.runId,resultId:message.resultId,...(state.returnMode!==undefined?{returnMode:state.returnMode}:{}),...(state.backgroundOwner?{backgroundOwner:true}:{})});
      assertActive(owner);
      if(staged&&(permission?.stage!==stage||permission?.revision!==revision))
        throw fail('E_CHAT_DELIVERY_UNKNOWN','原交付阶段或修订未确认');
      if(permission?.allowed!==true)throw fail('E_BRIDGE_DELIVERY','发送前未获得确定的交付许可');
      if(closed||win.location.href!==state.url||composition)
        throw fail('E_CHAT_DELIVERY_UNKNOWN','交付核验期间会话或输入法已变化');
      if(deliveryClaim&&!deliveryClaim.isHeld())
        throw fail('E_CHAT_DRAFT','输入框已被接管，本次发送永久失效；恢复相同文字也不会重发');
      const still=readPage({expectedUrl:state.url,identityOnly:true,requireComplete:true,...(state.candidate?{taskIntent:true}:{})});
      if(!still.ok||still.turnKey!==message.turnKey||still.answerKey!==message.answerKey)
        throw fail('E_CHAT_DELIVERY_UNKNOWN','交付前官方 AI 轮次发生变化');
    };
    await checkDelivery('write');
    assertActive(owner); // no result bytes enter the website before admission
    const snap=site.inspect();
    if(!snap.ok||snap.busy||!snap.idle||snap.rich||snap.draft!=='')
      throw fail('E_CHAT_DRAFT','原会话有新草稿、附件或正在回复，未覆盖；结果需人工核对');
    note(state.returnMode==='draft'?'真实结果已核实。仅填入原对话草稿，不发送…':'真实 Task 结果已核实。正在单次提交给原 ChatGPT 对话…');
    deliveryClaim=claimChatGPTBridgeComposer({site,doc,win,snapshot:snap,text:message.text});
    composerClaim=deliveryClaim;
    let prepared;
    try{prepared=prepareChatGPTBridgeDraft(site,message.text,snap);}
    finally{deliveryClaim.written();} // browser insertText may emit trusted input synchronously
    if(!prepared?.ok)throw fail('E_CHAT_FILL',prepared?.reason||'原生输入框未接受真实结果');
    if(staged||owner.returnMode==='draft'){
      if(!staged)await checkDelivery();
      const exact=site.verifyPreparedDraft(prepared.token);
      if(exact!==message.text)throw fail('E_CHAT_DRAFT','草稿读回或输入框身份已改变；不会重填');
      const draftSha256=await digestUtf8(exact);
      assertActive(owner);
      if(staged)await checkDelivery('readback',draftSha256);
      if(composition||!deliveryClaim.isHeld()||site.verifyPreparedDraft(prepared.token)!==exact)
        throw fail(owner.returnMode==='draft'?'E_CHAT_DRAFT':'E_CHAT_DELIVERY_UNKNOWN','草稿确认期间输入框已改变；不会重填');
      if(owner.returnMode==='draft'){
        // Retain the claim until a real edit, manual submission or navigation.
        acknowledgedDraft={url:owner.url,claim:deliveryClaim,token:prepared.token};
        note('原对话结果草稿已填入，未发送；可手动编辑、删除或发送。');
        return {drafted:true,sent:false,draftSha256};
      }
    }
    let committed=false;
    for(let n=0;n<18;n++){
      await delay(250);
      assertActive(owner);
      if(staged){
        if(!deliveryClaim.isHeld()||site.verifyPreparedDraft(prepared.token)!==message.text)
          throw fail('E_CHAT_DELIVERY_UNKNOWN','提交前原草稿已改变');
        // Wait for native readiness before consuming the single submit fence.
        const button=site.inspect().sendButton;
        if(!button||button.disabled||button.getAttribute('aria-disabled')==='true')continue;
      }
      await checkDelivery('submit');
      assertActive(owner);
      state.sendSubmitted=true;update();
      const outcome=site.commit(prepared.token);
      if(outcome.ok===true){committed=true;break;}
      if(outcome.retry===true&&!staged){state.sendSubmitted=false;update();continue;} // no native click was attempted
      // A precise preflight rejection attempted no click. Keep the delivery
      // UNKNOWN/no-retry fence, but allow stopping the original request.
      // An after-click failure must retain the submitted-send barrier.
      if(outcome.stage==='before-click'){state.sendSubmitted=false;update();}
      throw fail('E_CHAT_DELIVERY_UNKNOWN',outcome.reason||'原生发送状态不明');
    }
    if(!committed)throw fail('E_CHAT_DELIVERY_UNKNOWN','原生发送按钮未就绪；结果可能已写入输入框');
    // No second click, even if both the DOM observation and the response time
    // out. The original conversation must prove exactly one new user message.
    let userObserved=false,resultUser=null;
    for(let n=0;n<100;n++){
      await delay(300);
      assertActive(owner);
      if(win.location.href!==state.url)throw fail('E_CHAT_DELIVERY_UNKNOWN','发送后原会话导航，发送结果未知');
      const current=site.inspect();
      if(site.confirm(prepared.token.before,message.text,current)){
        userObserved=true;resultUser=current.users.at(-1);break;
      }
    }
    if(!userObserved)throw fail('E_CHAT_DELIVERY_UNKNOWN','未观察到唯一的新增用户消息；禁止重发');
    // Our durable-result message is data for the current AI continuation, never
    // a fresh user command. Exclude its exact turn even if discovery ran before
    // delivery confirmation or the website later remounts that message.
    deliveredTurn={url:state.url,node:resultUser,key:userKey(resultUser),text:resultUser.textContent};
    if(deferredDiscovery&&isDeliveredUser(deferredDiscovery.user))deferredDiscovery=null;
    // Official message IDs are optional for legacy delivery, but mandatory
    // evidence for independent WebFlow readA. Text observation alone is not
    // a durable receipt. Never turn a missing ID into a guessed message ID.
    const observedId=resultUser?.getAttribute?.('data-message-id')||resultUser?.getAttribute?.('data-chatgpt-search-message-ids');
    const observedReadback=typeof observedId==='string'&&observedId.length>0?
      site.readUserMessageById?.(observedId):null;
    const observedMessageProof=typeof observedId==='string'&&observedId.length>0&&
      observedReadback?.messageId===observedId&&
      observedReadback?.route===snap.route&&observedReadback?.text===message.text?
      {messageId:observedId,contentSha256:await digestUtf8(observedReadback.text)}:null;
    deliveryClaim.confirmed(); // only exact user confirmation AND an empty native draft
    note('已在原对话确认新增用户消息。等待官方 AI 继续回复…');
    let aiReplyObserved=false;
    for(let n=0;n<150;n++){
      await delay(400);
      assertActive(owner);
      if(win.location.href!==state.url)break;
      const current=site.inspect();
      if(!current.ok||!site.confirm(prepared.token.before,message.text,current)||
        current.users.at(-1)!==resultUser)break;
      deliveryClaim.confirmed();
      if(isChatGPTBridgeContinuation(snap,current,resultUser)){aiReplyObserved=true;break;}
    }
    note(aiReplyObserved?'原对话已收到结果，且官方 AI 完成新回复':
      '已证实原对话收到结果；官方 AI 是否完成本轮回复尚未证实');
    return {sent:true,userObserved:true,aiReplyObserved,...(observedMessageProof??{})};
    }finally{deliveryPending=false;update();scheduleCheck();}
  };
  // Independent readA recovers the official DOM message without using the
  // single-task state.requestId or performing a second native send.
  const readWorkflowA=async message=>{
    const id=/^[A-Za-z0-9._:-]{8,128}$/u,sha=/^[a-f0-9]{64}$/u;
    if(closed||win.document!==doc||win!==win.top||
      win.location.origin!=='https://chatgpt.com'||
      message.sourceUrl!==win.location.href||
      ![message.workflowId,message.deliveryKey,message.authorizationRef,
        message.anchorMessageId].every(value=>typeof value==='string'&&id.test(value))||
      !sha.test(message.contentSha256)||
      (message.messageId!==undefined&&
        (typeof message.messageId!=='string'||!id.test(message.messageId))))
      throw fail('E_CHAT_A_READBACK','原对话来源或证据身份不合法');
    const first=site.readUserMessagesAfter?.(message.anchorMessageId);
    if(!first||!first.route?.startsWith('c/'))
      throw fail('E_CHAT_A_READBACK','原消息锚点不存在或不唯一');
    const matches=[];
    for(const row of first.messages){
      if(await digestUtf8(row.text)===message.contentSha256)matches.push(row);
    }
    if(matches.length!==1||message.messageId!==undefined&&
      matches[0].messageId!==message.messageId)
      throw fail('E_CHAT_A_READBACK','没有唯一匹配的官方新增用户消息');
    const second=site.readUserMessagesAfter?.(message.anchorMessageId);
    if(closed||win.document!==doc||message.sourceUrl!==win.location.href||
      !second||second.route!==first.route||
      JSON.stringify(second.messages)!==JSON.stringify(first.messages))
      throw fail('E_CHAT_A_READBACK','只读核对期间原会话或消息发生变化');
    return {readOnly:true,workflowId:message.workflowId,deliveryKey:message.deliveryKey,
      authorizationRef:message.authorizationRef,sourceUrl:message.sourceUrl,
      anchorMessageId:message.anchorMessageId,
      messageId:matches[0].messageId,contentSha256:message.contentSha256};
  };
  // A probe is a read-only challenge, not request admission or native-ledger proof.
  const listenerRuntimeId=api.runtime.id,listenerRuntimeURL=api.runtime.getURL('/');
  const currentRuntimeId=()=>{try{return api.runtime.id??null;}catch{return null;}};
  const refreshSafety=()=>{
    const denied=reason=>({allowed:false,reason});
    if(closed)return denied('closed');
    try{
      if(!api.runtime.id||api.runtime.id!==listenerRuntimeId||
        typeof api.runtime.sendMessage!=='function'||typeof api.runtime.getURL!=='function'||
        typeof api.runtime.onMessage?.addListener!=='function'||
        api.runtime.getURL('/')!==listenerRuntimeURL)return denied('context-invalid');
    }catch{return denied('context-invalid');}
    if(win.document!==doc||win!==win.top||win.location.origin!=='https://chatgpt.com')return denied('document-changed');
    if(!refreshNavigation?.currentEntry?.key)return denied('navigation-unavailable');
    if(pending||preparing||cancelPending||deliveryPending||loadingTasks||autoPollBusy)return denied('pending');
    if(['submitted','waiting-reply'].includes(discovery.status().stage))return denied('pending');
    if(approvalUnknown)return denied('approval-unknown');
    if(state&&!state.settled&&!state.cancelled)return denied('unresolved-request');
    if(proposal&&!state)return denied('unresolved-admission');
    if(deferredDiscovery)return denied('deferred-discovery');
    if(composition)return denied('composition');
    try{
      const snapshot=site.inspect();
      if(snapshot?.ok!==true||snapshot.idle!==true||snapshot.busy!==false||!snapshot.form||!snapshot.editor)
        return denied('site-not-idle');
      // Native inspection proves an empty new chat idle even without an answer.
      const emptyChat=Array.isArray(snapshot.users)&&snapshot.users.length===0&&
        Array.isArray(snapshot.assistants)&&snapshot.assistants.length===0;
      if(snapshot.answerComplete!==true&&!emptyChat)return denied('incomplete-answer');
      if(snapshot.draft!==''||snapshot.rich!==false)return denied('draft-or-attachment');
      if(snapshot.form.hasAttribute('data-opendesk-composer-owner')||
        snapshot.editor.hasAttribute?.('data-opendesk-composer-owner'))return denied('composer-owned');
    }catch{return denied('site-unavailable');}
    return {allowed:true,reason:'idle'};
  };
  const onMessage=(message,sender,reply)=>{
    if(message?.protocol===CHATGPT_BRIDGE_PROTOCOL&&['observe-continuation','review-continuation'].includes(message.kind)){
      if(sender?.tab||sender?.id!==currentRuntimeId()||sender.url!==api.runtime.getURL('sw.js'))return false;
      const current=()=>commandActive()&&subscription&&message.parentRequestId&&message.subscriptionEpoch&&
        win===win.top&&win.document===doc&&win.location.href===message.sourceUrl&&!deliveryPending&&!cancelPending;
      if(!current()||state||pending&&!observingParent){
        reply({ok:false});return false;
      }
      if(message.kind==='observe-continuation'){
        // ChatGPT can replace the same history entry repeatedly. Only the
        // trusted post-release review may retry a recorded early candidate.
        if(!observingParent&&earlyParentId!==message.parentRequestId){
          watchedParent=message;scheduleCheck();
        }
        reply({ok:true});return false;
      }
      watchedParent=null;
      // No synthetic submit witness. The worker rechecks this document and
      // joins both official message IDs to the released parent in the Gate.
      void Promise.resolve(observingParent).then(async()=>{
        if(!current())return reply({ok:false});
        if(!state)await adoptLatest({continuation:message});
        reply({ok:!!current()&&state?.pendingAuto===true,requestId:state?.requestId});
      }).catch(()=>reply({ok:false}));
      return true;
    }
    if(message?.protocol===CHATGPT_BRIDGE_PROTOCOL&&['draft-once-handoff','send-once-handoff'].includes(message.kind)){
      if(sender?.tab||sender?.id!==currentRuntimeId()||sender.url!==api.runtime.getURL('sw.js'))return false;
      const sendOnce=message.kind==='send-once-handoff';
      const receiptField=sendOnce?'sendOnce':'draftOnce';
      const owner=state,now=Date.now();
      if(closed||win.document!==doc||win!==win.top||win.location.href!==message.sourceUrl||
        owner?.requestId!==message.requestId||owner?.url!==message.sourceUrl||!owner?.backgroundOwner||
        !owner.pendingAuto||owner.cancelled||owner.attempted||pending||cancelPending||deliveryPending||
        owner.intentProtocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||owner.taskId!=='chatgpt.conversation.create'||
        !(sendOnce?['0.2.3']:['0.2.3','0.2.4']).includes(owner.installation?.version)||owner.args?.send!==sendOnce||owner.returnMode!=='none'||
        Object.hasOwn(owner.args,'phase')||
        typeof message.handoffKey!=='string'||!DRAFT_HANDOFF_KEY.test(message.handoffKey)||
        !Number.isSafeInteger(owner.expiresAt)||!Number.isSafeInteger(message.expiresAt)||
        now>=message.expiresAt||message.expiresAt>Math.min(owner.expiresAt,now+120000)){
        reply({ok:false,error:{code:'E_BRIDGE_CONTEXT',message:'原文档、本次动作或交接期限已改变'}});
        return false;
      }
      const confirm=async()=>{
        observe();
        owner.attempted=true;owner.pendingAuto=false;owner.mode='auto';owner.onceApproved=true;
        update();
        try{
          const data=await send({kind:'background-ready',requestId:owner.requestId,handoffKey:message.handoffKey});
          assertActive(owner);
          if(data?.requestId!==owner.requestId||data.ready!==true||data[receiptField]!==true||
            data[sendOnce?'draftOnce':'sendOnce']!==undefined)
            throw fail('E_BRIDGE_OUTCOME_UNKNOWN','原操作启动回执未确认，请核对原请求');
          return {requestId:owner.requestId,ready:true,[receiptField]:true};
        }catch(error){
          if(owner===state&&!owner.cancelled&&!owner.settled)
            note('原操作未确认启动，请查询原请求。',true);
          throw error;
        }
      };
      void confirm().then(data=>reply({ok:true,data}),error=>reply({ok:false,error:{
        code:error?.code||'E_BRIDGE_OUTCOME_UNKNOWN',message:'原操作未确认启动，请查询原请求。'}}));
      return true;
    }
    if(message?.protocol===CHATGPT_BRIDGE_PROTOCOL&&message.kind==='runtime-readiness'){
      if(closed||sender?.tab||sender?.id!==currentRuntimeId()||sender.url!==api.runtime.getURL('sw.js')||
        message.sourceUrl!==win.location.href)return false;
      const counts=subscription?.snapshot?.();
      reply({ok:true,data:{contentReady:true,observerAttached:collectorAttached(),
        ...(counts?{subscriptions:counts.subscriptions,observers:counts.observers}:{}),
        siteReady:site.inspect()?.ok===true}});
      return false;
    }
    if(message?.protocol!==CHATGPT_BRIDGE_PROTOCOL||!['deliver','progress','sidebar-read','sidebar-control','sidebar-probe','sidebar-refresh','workflow-read-a'].includes(message.kind))return false;
    const recoveryMessage=message.kind==='sidebar-probe'||message.kind==='sidebar-refresh';
    if(sender?.id!==(recoveryMessage?listenerRuntimeId:currentRuntimeId())||sender?.tab)return false;
    const workflowReadSender=message.kind==='workflow-read-a'&&
      sender?.url===api.runtime.getURL('sw.js');
    const backgroundSender=workflowReadSender||state?.backgroundOwner&&
      ['deliver','progress'].includes(message.kind)&&
      (sender.url===undefined||sender.url===api.runtime.getURL('sw.js'));
    let sendingHostId;
    if(!backgroundSender)try{
      const url=new URL(sender.url),extensionURL=new URL(recoveryMessage?listenerRuntimeURL:api.runtime.getURL('/'));
      if(url.protocol!==extensionURL.protocol||url.host!==extensionURL.host||url.pathname!=='/sidepanel.html'||
        !url.searchParams.has('hostInstanceId')||['scheduledRunner','toolId','previewId'].some(key=>url.searchParams.has(key)))return false;
      sendingHostId=url.searchParams.get('hostInstanceId');
    }catch{return false;}
    if(!backgroundSender&&['progress','deliver'].includes(message.kind)&&state?.bridgeHostId&&
      (message.bridgeHostId!==state.bridgeHostId||sendingHostId!==state.bridgeHostId))return false;
    if(message.kind==='workflow-read-a'){
      void readWorkflowA(message).then(data=>reply({ok:true,data}),
        error=>reply({ok:false,error:{code:error.code||'E_CHAT_A_READBACK',
          message:error.message||'只读回执未核实'}}));
      return true;
    }
    if(message.kind==='sidebar-read'||message.kind==='sidebar-control'||recoveryMessage){
      const projection=()=>({url:win.location.href,status:status.textContent,error:status.classList.contains('error'),
        selection:state||proposal?selection.textContent:'',messageStage:messageNotice?.url===win.location.href?messageNotice.stage:null,viewStatus:state?viewStatus.textContent:'',
        requestId:state?.requestId??null,runId:state?.runId??null,resultId:state?.resultId??null,
        pendingAuto:state?.pendingAuto&&!state.cancelled&&!state.attempted?{
          scope:{taskId:state.taskId,args:state.args,targetUrl:state.targetUrl,installation:state.installation,
            ...(state.returnMode!==undefined?{returnMode:state.returnMode}:{})},
          protocol:state.intentProtocol,candidate:state.candidate}:null,
        candidateId:state?.candidate?.candidateId??(proposal?.url===win.location.href?proposal.candidateId:null),
        observation:discovery.status(),pending:pending||cancelPending||deliveryPending,
        actions:Object.fromEntries([...actions].map(([name,{button}])=>[name,!button.disabled])),
        fields:{task:taskSelect.value,query:queryInput.value,target:targetInput.value,args:argsInput.value,
          disabled:taskSelect.disabled,queryVisible:!queryField.hidden,targetVisible:!targetField.hidden},
        tasks:[...taskSelect.children].map(option=>({value:option.value,label:option.textContent}))});
      if(message.sourceUrl!==win.location.href){reply({ok:false,error:{code:'E_CHAT_TARGET',message:'对话已切换，请重新读取'}});return false;}
      if(message.kind==='sidebar-read'){reply({ok:true,data:projection()});return false;}
      if(recoveryMessage){
        const reject=(code,reason)=>{reply({ok:false,error:{code,message:reason}});return false;};
        const diagnosticOnly=message.kind==='sidebar-probe'&&message.diagnosticOnly===true;
        if(message.kind==='sidebar-probe'&&!diagnosticOnly)refreshProbe=null;
        if(typeof message.nonce!=='string'||!message.nonce.trim()||message.nonce.length>256)
          return reject('E_BRIDGE_CONTEXT','Missing Host challenge');
        if(message.kind==='sidebar-probe'){
          const recovery=refreshSafety();
          const disconnected={
            closed:'网页监听器已关闭，请重新连接当前对话。',
            'context-invalid':'扩展连接已失效，请重新连接当前对话。',
            'document-changed':'当前网页文档已改变，请重新读取当前对话。'
          };
          if(Object.hasOwn(disconnected,recovery.reason))
            return reject('E_BRIDGE_CONTEXT',disconnected[recovery.reason]);
          const observerAttached=collectorAttached();
          let siteReady=false;
          try{siteReady=site.inspect()?.ok===true;}catch{/* Site binding could not be read. */}
          if(diagnosticOnly){
            const current=observerAttached&&siteReady&&collector?.sourceUrl===message.sourceUrl&&
              collector.navigationEpoch===diagnosticNavigationEpoch?collector:null;
            reply({ok:true,data:{url:win.location.href,nonce:message.nonce,runtimeId:currentRuntimeId(),
              contentReady:true,observerAttached,siteReady,recovery,collector:current?{
                collectorKey:current.key,sequence:current.sequence,observedAt:current.observedAt}:null}});
            return false;
          }
          if(recovery.allowed)refreshProbe={nonce:message.nonce,url:message.sourceUrl,senderURL:sender.url,createdAt:Date.now(),navigationEpoch:refreshNavigationEpoch,navigationKey:refreshNavigation.currentEntry.key};
          reply({ok:true,data:{url:win.location.href,nonce:message.nonce,runtimeId:currentRuntimeId(),
            contentReady:true,observerAttached,siteReady,session:projection(),recovery}});return false;
        }
        const challenge=refreshProbe;refreshProbe=null; // one attempt; no replay
        const now=Date.now();
        if(!challenge||challenge.navigationEpoch!==refreshNavigationEpoch||
          challenge.navigationKey!==refreshNavigation?.currentEntry?.key||viewUrl!==win.location.href||
          challenge.nonce!==message.nonce||challenge.url!==message.sourceUrl||challenge.senderURL!==sender.url||
          now<challenge.createdAt||now-challenge.createdAt>=REFRESH_PROBE_TTL_MS)
          return reject('E_BRIDGE_CONTEXT','Fresh successful page probe required');
        // Host releases its refresh lock after a bounded RPC timeout. A late
        // dispatch must expire sooner, even while its probe is still fresh.
        if(!Number.isSafeInteger(message.expiresAt)||now>=message.expiresAt||
          message.expiresAt>now+1000||message.expiresAt>challenge.createdAt+REFRESH_PROBE_TTL_MS)
          return reject('E_BRIDGE_CONTEXT','刷新请求已过期或期限无效，请重新检查当前对话。');
        const recovery=refreshSafety();
        if(!recovery.allowed)return reject('E_BRIDGE_BUSY',recovery.reason);
        // Fence callbacks/admissions before acknowledging; no timer can create
        // a gap for new drafts or generation between validation and reload.
        dispose();
        reply({ok:true,data:{refreshing:true,nonce:message.nonce}});
        win.location.reload();return false;
      }
      if(closed){reply({ok:false,error:{code:'E_BRIDGE_CONTEXT',message:'Page listener closed'}});return false;}
      // Fixed Side Panel native gesture was checked by the host before this
      // document-targeted command. No webpage event or sandbox RPC can enter.
      if(message.requestId!==(state?.requestId??null)){
        reply({ok:false,error:{code:'E_BRIDGE_CONTEXT',message:'当前请求已改变，请重新读取'}});return false;
      }
      const perform=async()=>{
        if(message.action==='approve-range'){
          const owner=state;
          if(!owner?.pendingAuto||owner.cancelled||owner.attempted||pending||cancelPending||deliveryPending)
            throw fail('E_BRIDGE_CONTEXT','本轮候选已改变或取消，不会执行');
          observe();owner.pendingAuto=false;owner.mode='auto';update();
          // Trusted Host has persisted approval of this exact original request.
          // execute still reserves it and enters the original admission fence.
          if(owner.backgroundOwner){owner.attempted=true;update();await send({kind:'background-ready',requestId:owner.requestId});}
          else void execute('auto');
        }else if(message.action==='fields'){
          if(taskSelect.disabled)throw fail('E_BRIDGE_BUSY','当前步骤不可编辑');
          const fields=message.fields;
          if(!fields||typeof fields.task!=='string'||![...taskSelect.children].some(option=>option.value===fields.task)||
            typeof fields.query!=='string'||fields.query.length>120||typeof fields.target!=='string'||fields.target.length>2048||
            typeof fields.args!=='string'||fields.args.length>2048)throw fail('E_BRIDGE_SCHEMA','输入格式无效');
          const changed=taskSelect.value!==fields.task;taskSelect.value=fields.task;
          if(changed)await changeTask();
          queryInput.value=fields.query;targetInput.value=fields.target;argsInput.value=fields.args;update();
        }else{
          const action=actions.get(message.action);
          if(!action||action.button.disabled)throw fail('E_BRIDGE_CONTEXT','该操作当前不可用，请重新读取');
          await action.handler();
        }
        return projection();
      };
      void perform().then(data=>reply({ok:true,data}),error=>reply({ok:false,error:{code:error.code||'E_BRIDGE_FAILURE',message:error.message}}));
      return true;
    }
    if(closed)return false;
    if(message.kind==='progress'){
      const owner=state;
      if(!owner||owner.cancelled||!owner.attempted||owner.settled||owner.deliveryStarted||
        message.requestId!==owner.requestId||message.sourceUrl!==owner.url||win.location.href!==owner.url||
        message.mode!==owner.mode||message.taskId!==owner.taskId)return false;
      const stages=['validating','starting','running','result-ready'],rank=stages.indexOf(message.stage);
      if(rank<0||rank<(owner.progressRank??-1))return false;
      if(owner.installation&&(message.scriptId!==owner.installation.scriptId||
        message.revision!==owner.installation.revision||message.targetUrl!==owner.targetUrl))return false;
      if(message.runId&&owner.runId&&owner.runId!==message.runId)return false;
      owner.progressRank=rank;
      if(typeof message.runId==='string')owner.runId=message.runId;
      if(message.stage==='result-ready'&&message.runId===owner.runId){
        if(typeof message.resultId==='string')owner.resultId=message.resultId;
        showResult(message.resultPreview);
      }
      const progress={validating:'正在核验已安装脚本、参数和网站权限。',
        starting:'版本核验通过，正在申请自动化运行；尚未确认开始。',
        running:'自动化已开始：打开目标网页并执行脚本。',
        'result-ready':owner.returnMode==='none'?'脚本已完成，正在核对不回填终态。':'脚本已完成，持久结果已核实；正在准备回传当前聊天。'};
      note(progress[message.stage]+'\n脚本：'+owner.taskId+
        (message.scriptId?'（'+message.scriptId+' · r'+message.revision+'）':'')+
        '\n目标：'+targetLabel(owner));
      update();reply({ok:true,data:{observed:true}});return false;
    }
    const owner=state;
    Promise.resolve().then(()=>deliver(message)).then(data=>{
      if(owner?.backgroundOwner&&owner===state){owner.settled=true;owner.executionFinished=true;
        owner.runId=message.runId;owner.resultId=message.resultId;update();scheduleCheck();}
      reply({ok:true,data});},
      error=>{if(owner&&!owner.cancelled&&owner===state){owner.deliveryFailed=true;
          note((error.code||'E_BRIDGE_DELIVERY')+'：'+(error.message||'回传未确认'),true);}
        reply({ok:false,error:{code:error.code||'E_BRIDGE_DELIVERY',message:error.message||'回传未知',
          outcome:'OUTCOME_UNKNOWN'}});});
    return true;
  };
  api.runtime.onMessage.addListener(onMessage);
  const restoreFromCache=event=>{if(event.persisted)initChatGPTFixedBridgePage({api,doc,win,site,readPage,showLegacyPanel,createConversationAdapter,watchSubscription});};
  const onPageHide=event=>{
    dispose();
    if(event.persisted)win.addEventListener('pageshow',restoreFromCache,{once:true});
  };
  const dispose=()=>{win.removeEventListener('pageshow',restoreFromCache);if(closed)return;
    subscription?.dispose();setActive(false);closed=true;activeBridgeDocuments.delete(doc);lifecycleEpoch++;
    conversationAdapter?.dispose();pagePanel?.dispose();
    if(state){state.cancelled=true;state.attempted=true;}
    for(const type of refreshNavigationEvents)refreshNavigation?.removeEventListener(type,onNativeNavigation);
    win.removeEventListener('pagehide',onPageHide);
    api.runtime.onMessage.removeListener(onMessage);
    root.remove();};
  win.addEventListener('pagehide',onPageHide,{once:true});
  const changeTask=async()=>{
    if(pending||cancelPending||deliveryPending||loadingTasks)return;
    if(taskSelect.value===INSTALLED_CHOICE){
      loadingTasks=true;update();
      try{
        const catalog=await send({kind:'list-tasks'});
        if(!Array.isArray(catalog?.tasks))throw fail('E_BRIDGE_INSTALL','未能读取已安装脚本');
        // Refresh future selections, never mutate an already prepared request.
        for(const option of installedOptions)option.remove();
        installedOptions.length=0;installedTasks.clear();
        for(const task of catalog.tasks){
          const key='installed:'+task.taskId;
          installedTasks.set(key,task);
          const option=doc.createElement('option');option.value=key;
          option.textContent=(task.name||task.taskId)+' · '+task.taskId+' @ '+task.version;
          taskSelect.append(option);installedOptions.push(option);
        }
        const unavailable=(catalog.unavailable||[]).map(row=>row.taskId+'：'+row.reason).join('\n');
        if(!catalog.tasks.length)throw fail('E_BRIDGE_INSTALL','没有可运行的已安装脚本。'+
          (unavailable?'\n'+unavailable:'请先在“我的”安装任务；主动停用的任务需恢复。'));
        taskSelect.value='installed:'+catalog.tasks[0].taskId;
        note('已读取已安装脚本。核对脚本和目标网址后即可允许本聊天；参数可在发送任务命令时填写。'+
          (unavailable?'\n以下安装当前不可用：\n'+unavailable:''));
      }catch(error){taskSelect.value=FIXED_PAGE_TASK_ID;note((error.code||'E_BRIDGE_INSTALL')+'：'+error.message,true);}
      finally{loadingTasks=false;}
    }
    const task=selectedTask();
    if(task){
      targetInput.value=task.siteOrigins?.length===1?task.siteOrigins[0]+'/':'';argsInput.value=JSON.stringify(Object.fromEntries(
        Object.entries(task.paramsSchema?.properties||{}).filter(([,spec])=>'default' in spec).map(([key,spec])=>[key,spec.default])
      ));
      argsHelp.textContent='允许网站：'+(task.siteOrigins||[]).join('、')+
        '；参数：'+(Object.entries(task.paramsSchema?.properties||{}).map(([key,spec])=>
          key+' ('+spec.type+(task.paramsSchema.required?.includes(key)?'，必填':'')+')').join('、')||'无');
    }
    update();
  };
  taskSelect.addEventListener('change',changeTask);
  targetInput.addEventListener('input',update);
  update();
  activeBridgeDocuments.add(doc);
  if(watchSubscription)subscription=watchSubscription({api,win,setActive,retireCommand});
  else setActive(true);
  return {dispose};
}
