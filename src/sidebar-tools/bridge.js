// Runs only as an opaque-origin Chrome MV3 sandbox document, never in the privileged Side Panel.
import {SIDEBAR_TOOL_PROTOCOL,SIDEBAR_TOOL_SHARED_UI_RUNTIME} from '../ui/sidebar-tools/package.js';
import {createBrowserSdk} from '../framework/sdk/browser.js';
import {browserOperation,normalizeBrowserOperation} from '../framework/sdk/browser-contract.js';
import {normalizeToolNavigation} from './navigation-state.js';
import {normalizeToolUiNotice,TOOL_UI_NOTICE_HANDLE_REPLY_TIMEOUT_MS} from './ui-notice.js';
import {normalizeToolUiConfirmOptions,normalizeToolUiConfirmResult,TOOL_UI_CONFIRM_CLIENT_TIMEOUT_MS} from './ui-confirm.js';
import {normalizeOwnPageTarget} from '../ui/sidebar-tools/navigation.js';
import {validateToolLocalization} from '../ui/sidebar-tools/localization.js';

// Presentation data only, delivered by the verified parent. Never evaluate a
// package's JavaScript to discover its messages, or expose host storage here.
export function sandboxToolMessages(value){
  if(!value)return null;
  try{
    const checked=validateToolLocalization(value);
    for(const rows of Object.values(checked.messages))Object.freeze(rows);
    Object.freeze(checked.messages);
    return Object.freeze(checked);
  }catch{return null;}
}
// AdBlock confirmation is an actual separate Side Panel click. The trusted host
// closes unconfirmed reviews after 90 seconds; ordinary tool RPCs stay short.
// Waiting is never an authorization grant or a DNR deadline.
export const ADBLOCK_CONFIRM_OPERATIONS=Object.freeze([
  'adblock.enable','adblock.disable','adblock.site.set','adblock.site.restore',
  'adblock.cosmetic.add','adblock.cosmetic.replace'
]);
export function sidebarToolRequestTimeout(operation,toolId){
 // First-use exact-site review has a separate 90s budget. Native collection
 // still times out after 3s, and no late receipt is accepted.
 if(operation==='ui.confirm')return TOOL_UI_CONFIRM_CLIENT_TIMEOUT_MS;
 if(operation==='ai.generate')return 190000;
 if(operation==='localTasks.request'||operation==='localTasks.export')return 180000;
 // The Host validates the companion installation and current document both
 // before and after native dispatch; allow that round trip to finish.
 if(operation==='page.request')return 30000;
 if(operation==='browser.page.readEnvironment')return 100000;
 // HTTP normally dispatches immediately, but its first missing Chrome origin
 // permission still needs time for the native prompt in the trusted parent.
 if(operation==='browser.network.request')return 120000;
 // Reusing authorization does not shorten a first-use Chrome permission or
 // native Save As dialog to the ordinary RPC budget.
 if(operation==='browser.bookmarks.createOwned'||operation==='browser.downloads.download')return 120000;
 if(toolId==='web-markdown-clipper'&&operation==='clip.region')return 110000;
  if(toolId==='web-markdown-clipper'&&operation.startsWith('clipNotes.'))
   return ['clipNotes.save','clipNotes.edit','clipNotes.remove','clipNotes.backup'].includes(operation)?60000:30000;
 return (toolId==='adblock'&&ADBLOCK_CONFIRM_OPERATIONS.includes(operation))||
   (toolId==='stay-focus'&&operation.startsWith('focus.')&&operation!=='focus.status')||
   (toolId==='time-review'&&['time.start','time.clear'].includes(operation))||
    (toolId==='ai-send-queue'&&operation==='sendQueue.command')||
   browserOperation(operation)?.requiresUserGesture===true?120000:8000;
}
export function initSidebarToolSandbox() {
  const root=document.getElementById('tool-root');
  const status=document.getElementById('tool-status');
  let instance=null, toolId=null, sequence=0, scriptUrl=null,disposed=false, navigationAllowed=false;
  let currentNavigation=null,navigationRevision=0,headerActionsAllowed=false,settingsPageAllowed=false;
  let workspaceSectionsAllowed=false;
  let navigationDirty=false,navigationBusy=false;
  // A handle's monotonically increasing index is minted by this original Bridge,
  // never provided by an installed tool to an API constructor.
  let noticeHandleSequence=0,noticeRequestSequence=0;
  const pendingNoticeReceipts=new Map();
  // Capture these before any package code runs. The port never enters the
  // public SDK; only this closure can attest a native click still in dispatch.
  const apply=Reflect.apply,NativePromise=Promise,NativeError=Error;
  const promiseThen=NativePromise.prototype.then,promiseResolve=NativePromise.resolve,promiseReject=NativePromise.reject;
  const define=Object.defineProperty,freeze=Object.freeze,create=Object.create,ownKeys=Reflect.ownKeys;
  const noticeReceipt=(status,reason='',retryAfterMs=0)=>freeze({status,reason,retryAfterMs});
  const finite=Number.isFinite,nativeTimer=setTimeout,nativeClear=clearTimeout,timerReceiver=globalThis;
  const clone=globalThis.structuredClone;
  const clockReceiver=globalThis.performance,clock=clockReceiver?.now;
  const mapGet=Map.prototype.get,mapSet=Map.prototype.set,mapDelete=Map.prototype.delete;
  const mapForEach=Map.prototype.forEach,mapClear=Map.prototype.clear;
  const setAdd=Set.prototype.add,setHas=Set.prototype.has,setDelete=Set.prototype.delete,setForEach=Set.prototype.forEach,setClear=Set.prototype.clear;
  // Capturing then alone is insufficient: native then consults constructor and
  // @@species. Every carrier has an immutable own constructor whose species
  // creates another protected carrier, so tool prototypes never see handlers.
  const species=create(null);
  function Carrier(executor){
    const promise=new NativePromise(executor);
    define(promise,'constructor',{value:species});
    return promise;
  }
  define(species,Symbol.species,{value:Carrier});freeze(species);freeze(Carrier);
  const rejected=error=>apply(promiseReject,Carrier,[error]);
  const observe=(promise,yes,no)=>apply(promiseThen,promise,[yes,no]);
  const later=(callback,ms)=>apply(nativeTimer,timerReceiver,[callback,ms]);
  const cancelTimer=timer=>apply(nativeClear,timerReceiver,[timer]);
  const now=()=>clock?apply(clock,clockReceiver,[]):NaN;
  const exportError=(code,message)=>{
    const error=new NativeError(message);define(error,'code',{value:code});return error;
  };
  const preparations=new Set();
  let cookieExports=false;
  const eventPrototype=globalThis.Event?.prototype;
  const currentTargetGetter=eventPrototype&&Object.getOwnPropertyDescriptor(eventPrototype,'currentTarget')?.get;
  const timeStampGetter=eventPrototype&&Object.getOwnPropertyDescriptor(eventPrototype,'timeStamp')?.get;
  const trustedGetter=eventPrototype&&(Object.getOwnPropertyDescriptor(new Event('click'),'isTrusted')?.get||
    Object.getOwnPropertyDescriptor(eventPrototype,'isTrusted')?.get);
  const stopImmediate=eventPrototype?.stopImmediatePropagation;
  const portPrototype=globalThis.MessagePort?.prototype;
  const portPost=portPrototype?.postMessage,portClose=portPrototype?.close;
  let exportPort=null,exportClick=null,aiKey=null,confirmKey=null,confirmCancel=null,escapeCancel=null;
  let confirmCancelStamp=null;
  let uiConfirmAllowed=false,pendingConfirm=null,navigationConfirm=null,confirmationFocusRevision=0;
  const nativeFrame=globalThis.requestAnimationFrame;
  const abortGetter=globalThis.AbortSignal&&Object.getOwnPropertyDescriptor(AbortSignal.prototype,'aborted')?.get;
  const eventAdd=globalThis.EventTarget?.prototype.addEventListener;
  const eventRemove=globalThis.EventTarget?.prototype.removeEventListener;
  const targetGetter=eventPrototype&&Object.getOwnPropertyDescriptor(eventPrototype,'target')?.get;
  const nativeClosest=globalThis.Element?.prototype.closest;
  const dialogPrototype=globalThis.HTMLDialogElement?.prototype;
  const dialogOpenGetter=dialogPrototype&&Object.getOwnPropertyDescriptor(dialogPrototype,'open')?.get;
  const repeatGetter=globalThis.KeyboardEvent&&Object.getOwnPropertyDescriptor(KeyboardEvent.prototype,'repeat')?.get;
  const ctrlGetter=globalThis.KeyboardEvent&&Object.getOwnPropertyDescriptor(KeyboardEvent.prototype,'ctrlKey')?.get;
  const altGetter=globalThis.KeyboardEvent&&Object.getOwnPropertyDescriptor(KeyboardEvent.prototype,'altKey')?.get;
  const metaGetter=globalThis.KeyboardEvent&&Object.getOwnPropertyDescriptor(KeyboardEvent.prototype,'metaKey')?.get;
  const consumedClickTimeStamps=new Set();
  const clearEscapeCancel=()=>{
    if(escapeCancel)cancelTimer(escapeCancel.timer);
    escapeCancel=null;
  };
  window.addEventListener('click',event=>{
    clearEscapeCancel();
    if(trustedGetter&&apply(trustedGetter,event,[])===true)exportClick=event;
  },true);
  const keyboardPrototype=globalThis.KeyboardEvent?.prototype;
  const keyGetter=keyboardPrototype&&Object.getOwnPropertyDescriptor(keyboardPrototype,'key')?.get;
  const shiftGetter=keyboardPrototype&&Object.getOwnPropertyDescriptor(keyboardPrototype,'shiftKey')?.get;
  const composingGetter=keyboardPrototype&&Object.getOwnPropertyDescriptor(keyboardPrototype,'isComposing')?.get;
  window.addEventListener('keydown',event=>{
    if(trustedGetter&&keyGetter&&shiftGetter&&composingGetter&&apply(trustedGetter,event,[])===true&&
       apply(keyGetter,event,[])==='Enter'&&!apply(shiftGetter,event,[])&&!apply(composingGetter,event,[]))aiKey=event;
  },true);
  window.addEventListener('keydown',event=>{
    if(trustedGetter&&keyGetter&&composingGetter&&repeatGetter&&ctrlGetter&&altGetter&&metaGetter&&
      apply(trustedGetter,event,[])===true&&!apply(composingGetter,event,[])&&!apply(repeatGetter,event,[])&&
      !apply(ctrlGetter,event,[])&&!apply(altGetter,event,[])&&!apply(metaGetter,event,[])&&
      !apply(shiftGetter,event,[])&&['Enter',' '].includes(apply(keyGetter,event,[])))confirmKey=event;
  },true);
  window.addEventListener('keydown',event=>{
    clearEscapeCancel();
    if(!trustedGetter||!keyGetter||!composingGetter||!repeatGetter||!ctrlGetter||!altGetter||!metaGetter||
       !targetGetter||!nativeClosest||!dialogOpenGetter||!timeStampGetter||
       apply(trustedGetter,event,[])!==true||apply(keyGetter,event,[])!=='Escape'||
       apply(composingGetter,event,[])||apply(repeatGetter,event,[])||apply(shiftGetter,event,[])||
       apply(ctrlGetter,event,[])||apply(altGetter,event,[])||apply(metaGetter,event,[]))return;
    try{
      const dialog=apply(nativeClosest,apply(targetGetter,event,[]),['dialog']);
      const stamp=apply(timeStampGetter,event,[]);
      if(!dialog||apply(dialogOpenGetter,dialog,[])!==true||!finite(stamp)||
         apply(setHas,consumedClickTimeStamps,[stamp]))return;
      const candidate={dialog,stamp,timer:null};
      escapeCancel=candidate;
      candidate.timer=later(()=>{if(escapeCancel===candidate)escapeCancel=null;},0);
    }catch{/* Escape outside a native open dialog is not a cancel gesture. */}
  },true);
  window.addEventListener('cancel',event=>{
    const candidate=escapeCancel;clearEscapeCancel();
    confirmCancel=null;confirmCancelStamp=null;
    if(!candidate||!trustedGetter||!targetGetter||!dialogOpenGetter||
       apply(trustedGetter,event,[])!==true)return;
    try{
      const dialog=apply(targetGetter,event,[]);
      if(dialog===candidate.dialog&&apply(dialogOpenGetter,dialog,[])===true){
        confirmCancel=event;confirmCancelStamp=candidate.stamp;
      }
    }catch{/* Script requestClose without its own real Escape is not admitted. */}
  },true);
  // Presentation-only acknowledgement. It is NOT a grant: only the trusted
  // Host checks official installation, locks and storage. The accepted sandbox
  // uses this to freeze its own live draft while Host serializes a write.
  let pendingPromptGuard=null;
  root.addEventListener('opendesk-tool-ai-guard-reply',event=>{
    const detail=event.detail;
    if(!instance||toolId!=='prompt-shortcuts'||!pendingPromptGuard||
       detail?.guardId!==pendingPromptGuard)return;
    const guardId=pendingPromptGuard;pendingPromptGuard=null;
    parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'ai-guard-response',
      instance,toolId,guardId,granted:detail.granted===true},'*');
  });
  let startupFailed=false;
  let uiLocale='zh-CN';
  let uiMessages=null;
  const localeListeners=new Set();
  const acceptedLocale=value=>typeof value==='string'&&value.length<=45&&/^[A-Za-z0-9-]+$/.test(value)?
    (()=>{try{return Intl.getCanonicalLocales(value)[0]||'zh-CN';}catch{return 'zh-CN';}})():'zh-CN';
  const waiting=new Map();
  const report=(state,message)=>{
    // Classic scripts can report a runtime error and still fire their load event.
    if(state==='error')startupFailed=true;
    if(state==='ready'&&startupFailed)return;
    status.textContent=message || '';
    status.dataset.state=state;
    status.hidden=state==='ready';
    parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'status',instance,toolId,state,message:String(message||'').slice(0,300)},'*');
  };
  // Sandboxed user tools must not open synchronous browser dialogs.
  // They cannot inherit popup/approval rights from the trusted host. Missing
  // approval fails closed; tools should provide their own inline controls.
  for(const [method,fallback] of [['alert',undefined],['confirm',false],['prompt',null],
    ['open',null],['print',undefined]]){
    const blocked=()=>{
      if(instance)report('error','此工具的浏览器弹窗已被阻止，请使用工具页面内的操作控件。');
      return fallback;
    };
    try{Object.defineProperty(window,method,{value:blocked,writable:false,configurable:false});}
    catch{try{window[method]=blocked;}catch{/* Browser-level controls still apply. */}}
  }
  const consumeRequestGesture=operation=>{
    const gesture=(operation==='ai.generate'||operation==='tool.page.open'||operation==='tasks.configure')&&aiKey&&
      apply(currentTargetGetter,aiKey,[])!==null?aiKey:exportClick;
    const clickTimeStamp=gesture&&timeStampGetter?apply(timeStampGetter,gesture,[]):null;
    const direct=exportPort&&!disposed&&timeStampGetter&&
      (operation==='browser.clipboard.writeText'||operation==='browser.downloads.text'||operation==='localTasks.export'||operation==='browser.cookies.observe.start'||operation==='ai.generate'||operation==='ai.settings.open'||operation==='tool.page.open'||operation==='tasks.configure'||operation==='videoSVIP.openOfficial'&&toolId==='video-svip')&&
      gesture&&apply(trustedGetter,gesture,[])===true&&
      apply(currentTargetGetter,gesture,[])!==null&&
      finite(clickTimeStamp)&&!apply(setHas,consumedClickTimeStamps,[clickTimeStamp]);
    // Label activation forwards the same timestamp; both entry points consume
    // it synchronously, before invoking any tool code (including getters).
    if(!direct)return null;
    exportClick=null;aiKey=null;apply(setAdd,consumedClickTimeStamps,[clickTimeStamp]);
    return exportPort;
  };
  const sendRequest=(operation,payload,directPort,finalCheck)=>{
    // Allocate only at delivery: unrelated reads may finish during preparation.
    const requestId=''+(++sequence);
    return new Carrier((resolve,reject)=>{
      const exporting=operation==='browser.clipboard.writeText'||operation==='browser.downloads.text'||operation==='localTasks.export';
      // Companion handlers can write their own storage. Their effects, like
      // those of other writes outside the Browser catalog, can be unknown.
      const browserWrite=exporting||operation==='reviewFacts.read'||operation==='reviewFacts.ack'||operation==='storage.set'||operation==='page.request'||operation==='tool.page.open'||operation==='videoSVIP.openOfficial'||browserOperation(operation)?.effectClass==='write'||
        toolId==='cookie-editor'&&operation==='cookieAccount.switch';
      const timeoutMs=sidebarToolRequestTimeout(operation,toolId);
      const timeout=later(()=>{
        apply(mapDelete,waiting,[requestId]);
        if(operation==='reviewFacts.read')parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,
          kind:'review-read-lost',instance,toolId,requestId},'*');
        // Once sent the Host may already have committed the effect.
        const uncertain=browserWrite||exporting||toolId==='web-markdown-clipper'&&
          ['clipNotes.save','clipNotes.edit','clipNotes.remove','clipNotes.backup'].includes(operation)||
          toolId==='adblock'&&ADBLOCK_CONFIRM_OPERATIONS.includes(operation)||
          toolId==='stay-focus'&&operation.startsWith('focus.')&&operation!=='focus.status'||
           toolId==='ai-send-queue'&&operation==='sendQueue.command';
        reject(exportError(operation==='ai.generate'?'E_AI_UNKNOWN':uncertain?'E_OUTCOME_UNKNOWN':'E_TOOL_TIMEOUT',
          operation==='ai.generate'?'AI 回执超时，结果未知；请查询原请求，勿自动重试':exporting?'导出回执超时，结果未知；请核对实际结果，勿自动重试':uncertain?
          '操作回执超时，结果未知；请核对实际结果，不要重复提交':'工具请求超时'));
      },timeoutMs);
      apply(mapSet,waiting,[requestId,{resolve,reject,timeout,operation,browserWrite}]);
      const message={protocol:SIDEBAR_TOOL_PROTOCOL,kind:'request',instance,toolId,requestId,operation,payload};
      // Timeout discovery and request initialization may run tool-modified
      // intrinsics. Check only after them; nothing tool-controlled may run
      // between this private callback and the captured port post.
      try{if(finalCheck)finalCheck();}
      catch(error){
        apply(mapDelete,waiting,[requestId]);cancelTimer(timeout);reject(error);return;
      }
      if(directPort){
        // A failed/unknown delivery must never fall back and replay the write.
        try{apply(portPost,directPort,[message]);}
        catch{
          apply(mapDelete,waiting,[requestId]);cancelTimer(timeout);
          reject(exportError(operation==='ai.generate'?'E_AI_UNKNOWN':'E_OUTCOME_UNKNOWN',
            operation==='ai.generate'?'AI 发送回执未确认，请查询原请求，勿自动重试':'导出请求未确认，请核对实际结果，勿自动重试'));
        }
      }else parent.postMessage(message,'*');
    });
  };
  const confirmUi=(options,client)=>{
    if(disposed)return rejected(exportError('E_TOOL_DISPOSED','工具已关闭'));
    let signal,payload;
    try{
      if(client!==undefined){
        if(!client||typeof client!=='object'||![null,Object.prototype].includes(Object.getPrototypeOf(client))||
           ownKeys(client).some(key=>key!=='signal'))throw new NativeError('client');
        const field=Object.getOwnPropertyDescriptor(client,'signal');
        if(field&&!Object.hasOwn(field,'value'))throw new NativeError('signal');
        signal=field?.value;
      }
      if(signal!==undefined&&(!abortGetter||!eventAdd||!eventRemove))throw new NativeError('signal');
      if(signal!==undefined&&apply(abortGetter,signal,[]))return apply(promiseResolve,Carrier,[freeze({action:'cancel',reason:'aborted'})]);
      payload=normalizeToolUiConfirmOptions(options);
      if(!payload)throw new NativeError('options');
    }catch{return rejected(exportError('E_UI_CONFIRM_INPUT','确认参数无效'));}
    if(!instance||!uiConfirmAllowed||!exportPort)
      return rejected(exportError('E_UI_CONFIRM_UNAVAILABLE','当前宿主未提供确认通道'));
    if(pendingConfirm)return rejected(exportError('E_UI_CONFIRM_BUSY','已有待决确认'));
    const navigation=navigationConfirm;
    navigationConfirm=null;
    let gesture=confirmKey&&apply(currentTargetGetter,confirmKey,[])!==null?confirmKey:
      confirmCancel&&apply(currentTargetGetter,confirmCancel,[])!==null?confirmCancel:exportClick;
    if(navigation)gesture=null;
    const stamp=gesture===confirmCancel&&gesture?confirmCancelStamp:
      gesture&&timeStampGetter?apply(timeStampGetter,gesture,[]):null;
    if(!navigation&&(!gesture||apply(trustedGetter,gesture,[])!==true||
       apply(currentTargetGetter,gesture,[])===null||!finite(stamp)||apply(setHas,consumedClickTimeStamps,[stamp])))
      return rejected(exportError('E_USER_GESTURE_REQUIRED','确认需要当前真实用户操作'));
    if(gesture){apply(setAdd,consumedClickTimeStamps,[stamp]);exportClick=null;confirmKey=null;confirmCancel=null;aiKey=null;}
    // Host inerting may reset this document's activeElement to body. Keep the
    // original local trigger and text selection before crossing that boundary.
    let trigger=null,selection=null;
    try{
      const active=document.activeElement;
      if(active&&root.contains(active)){
        trigger=active;
        if(typeof active.selectionStart==='number'&&typeof active.selectionEnd==='number')
          selection={start:active.selectionStart,end:active.selectionEnd,direction:active.selectionDirection};
      }
    }catch{/* An unsupported selection must not prevent confirmation. */}
    const focusRevision=++confirmationFocusRevision,focusInstance=instance,focusTool=toolId;
    const restoreFocus=()=>{
      if(!nativeFrame||disposed)return;
      apply(nativeFrame,timerReceiver,[()=>{
        if(disposed||instance!==focusInstance||toolId!==focusTool||pendingConfirm||
           confirmationFocusRevision!==focusRevision)return;
        const usable=element=>{
          try{return element?.isConnected===true&&typeof element.focus==='function'&&
            !element.disabled&&!element.matches?.(':disabled')&&element.getAttribute?.('aria-disabled')!=='true'&&
            !element.closest?.('[hidden],[inert],[aria-hidden="true"]')&&
            element.getClientRects?.().length>0&&
            (!element.checkVisibility||element.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}));}
          catch{return false;}
        };
        try{
          if(trigger&&root.contains(trigger)&&usable(trigger)){
            trigger.focus({preventScroll:true});
            if(selection&&typeof trigger.setSelectionRange==='function')
              trigger.setSelectionRange(selection.start,selection.end,selection.direction);
          }else if(usable(root)){
            if(!root.hasAttribute('tabindex'))root.setAttribute('tabindex','-1');
            root.focus({preventScroll:true});
          }
        }catch{/* A removed/unsupported focus target must not reject a settled request. */}
      }]);
    };
    const port=exportPort,requestId=''+(++sequence);
    return new Carrier((resolve,reject)=>{
      let timeout,done=false;
      const cancelHost=()=>{try{parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'ui-confirm-cancel',instance,toolId,requestId},'*');}catch{/* No replay on uncertain transport. */}};
      const finish=(result,error,cancel=false)=>{
        if(done)return;done=true;
        if(pendingConfirm?.requestId===requestId)pendingConfirm=null;
        if(timeout!==undefined)cancelTimer(timeout);
        if(signal!==undefined)apply(eventRemove,signal,['abort',aborted]);
        if(cancel)cancelHost();
        restoreFocus();
        if(error)reject(error);else resolve(result);
      };
      const aborted=()=>finish(freeze({action:'cancel',reason:'aborted'}),null,true);
      pendingConfirm={requestId,finish};
      try{
        if(signal!==undefined){apply(eventAdd,signal,['abort',aborted,{once:true}]);
          if(apply(abortGetter,signal,[])){aborted();return;}}
        timeout=later(()=>finish(freeze({action:'cancel',reason:'expired'}),null,true),TOOL_UI_CONFIRM_CLIENT_TIMEOUT_MS);
        apply(portPost,port,[{protocol:SIDEBAR_TOOL_PROTOCOL,kind:'request',instance,toolId,requestId,
          operation:'ui.confirm',payload,...(navigation?{navigation}:{})}]);
      }catch{finish(null,exportError('E_UI_CONFIRM_TRANSPORT','确认传输结果未明'),true);}
    });
  };
  const request=(operation,payload={})=>{
    if(operation==='ui.confirm')return confirmUi(payload);
    if(!instance)return rejected(new NativeError('工具界面尚未就绪'));
    const port=consumeRequestGesture(operation);
    if(operation==='tasks.configure'&&!port)
      return rejected(exportError('E_USER_GESTURE_REQUIRED','请实际点击脚本的运行按钮'));
    if(operation==='videoSVIP.openOfficial'&&!port)
      return rejected(exportError('E_USER_GESTURE_REQUIRED','请点击「原站观看」打开当前视频'));
    // Use the same ordered channel as openOfficial when stopping a pending open.
    return sendRequest(operation,payload,operation==='videoSVIP.stop'&&toolId==='video-svip'?exportPort:port);
  };
  const prepareRequest=(operation,factory)=>{
    const ai=operation==='ai.generate';
    const clipboard=operation==='browser.clipboard.writeText';
    // Consume even an invalid factory's opportunity. No caller-controlled
    // property is read until the native dispatch has been checked and spent.
    const port=consumeRequestGesture(operation);
    const started=now();
    if(!port||!ai&&cookieExports||!finite(started))
      return rejected(exportError(ai?'E_AI_GESTURE':'E_EXPORT_GESTURE','准备需要一次有效的原生发送操作'));
    if(typeof factory!=='function')return rejected(exportError(ai?'E_AI_PREPARE':'E_SCHEMA','准备需要 factory'));
    const reservation={port,instance,toolId,operation,deadline:started+8000,active:true,timeout:null,cancel:null};
    return new Carrier((resolve,reject)=>{
      const finish=()=>{
        if(!reservation.active)return false;
        reservation.active=false;
        apply(setDelete,preparations,[reservation]);cancelTimer(reservation.timeout);
        return true;
      };
      const fail=error=>{if(finish())reject(error);};
      const preparationFailed=cause=>{
        const error=exportError(ai?'E_AI_PREPARE':'E_EXPORT_PREPARE','准备失败，未发送');
        define(error,'cause',{value:cause});fail(error);
      };
      // Store only closure-private records. Tool code receives no reservation,
      // port, proof, or callback capable of sending a caller-selected operation.
      reservation.cancel=()=>fail(exportError(ai?'E_AI_PREPARE':'E_TOOL_DISPOSED','工具已关闭，未发送'));
      apply(setAdd,preparations,[reservation]);
      reservation.timeout=later(()=>fail(exportError(ai?'E_AI_PREPARE':'E_TOOL_TIMEOUT','准备超时，未发送')),8000);
      const assertValid=()=>{
        const time=now();
        if(!reservation.active||disposed||exportPort!==reservation.port||instance!==reservation.instance||toolId!==reservation.toolId){
          throw exportError(ai?'E_AI_PREPARE':'E_TOOL_DISPOSED','工具连接已失效，未发送');
        }
        if(!finite(time)||time>=reservation.deadline){
          throw exportError(ai?'E_AI_PREPARE':'E_TOOL_TIMEOUT','准备超时，未发送');
        }
      };
      const valid=()=>{
        if(!reservation.active)return false;
        try{assertValid();return true;}catch(error){fail(error);return false;}
      };
      let value;
      try{value=apply(factory,undefined,[]);}catch(error){preparationFailed(error);return;}
      // Native resolve performs one thenable assimilation; never call .then
      // on a tool value. Private handlers attach only to our protected carrier.
      try{observe(apply(promiseResolve,Carrier,[value]),result=>{
        if(!valid())return;
        try{
          if(ai&&result===null){finish();resolve(null);return;}
          let payload;
          if(clipboard){
            if(typeof result!=='string')throw exportError('E_SCHEMA','Expected clipboard text');
            const data=create(null);data.text=result;
            payload=normalizeBrowserOperation(reservation.operation,data);
          }else if(!result||typeof result!=='object'){
            throw exportError(ai?'E_AI_PREPARE':'E_SCHEMA',ai?'AI 准备结果必须为请求对象':'Expected text export arguments');
          }else if(ai){
            // Copy accessors/thenables before the final private delivery check.
            // Host still owns the strict AI schema, identity and capability checks.
            payload=apply(clone,globalThis,[result]);
          }else{
            const keys=ownKeys(result);
            if(keys.length!==2||
             !((keys[0]==='filename'&&keys[1]==='text')||(keys[0]==='text'&&keys[1]==='filename')))
            throw exportError('E_SCHEMA','Expected only filename and text');
            const data=create(null);
            data.filename=result.filename;data.text=result.text; // each getter exactly once
            freeze(data);
            payload=normalizeBrowserOperation(reservation.operation,data);
          }
          // Keep the reservation cancellable through timeout discovery and
          // all send initialization, then check immediately before delivery.
          observe(sendRequest(reservation.operation,payload,reservation.port,()=>{
            assertValid();finish();
          }),resolve,error=>{finish();reject(error);});
        }catch(error){finish();reject(error);}
      },preparationFailed);}catch(error){preparationFailed(error);}
    });
  };
  const prepareExport=factory=>prepareRequest('browser.downloads.text',factory);
  const prepareCopy=factory=>prepareRequest('browser.clipboard.writeText',factory);
  const prepareAI=factory=>prepareRequest('ai.generate',factory);
  // A real user input means refreshing this preview could discard unsaved work.
  // This is a UX signal only; no security decision relies on untrusted code.
  const sendDraft=()=>{
    if(!instance)return;
    let text='',truncated=false;
    for(const node of root.querySelectorAll?.('textarea,input:not([type="password"]),[contenteditable]:not([contenteditable="false"])')||[]){
      // Sensitive fields may hold session secrets. Never mirror their values
      // into host draft recovery, even for a manually installed untrusted tool.
      if(node.hasAttribute?.('data-sensitive')||node.closest?.('[data-sensitive]'))continue;
      const value=node.isContentEditable?node.textContent:node.value;
      if(typeof value!=='string'||!value)continue;
      const entry=(node.getAttribute?.('aria-label')||node.id||node.name||'编辑内容')+'\n'+value+'\n\n';
      text+=entry.slice(0,150000-text.length);
      if(text.length>=150000){truncated=true;break;}
    }
    parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'draft',instance,toolId,text,truncated},'*');
  };
  root.addEventListener('input',event=>{
    if(instance&&event.isTrusted){navigationDirty=true;sendDraft();parent.postMessage({
      protocol:SIDEBAR_TOOL_PROTOCOL,kind:'dirty',instance,toolId
    },'*');}
  },true);
  window.addEventListener('error',event=>{
    if (instance) report('error','工具运行错误：'+String(event.message||'unknown').slice(0,200));
  });
  window.addEventListener('unhandledrejection',event=>{
    if (instance) report('error','工具异步错误：'+String(event.reason?.message||event.reason||'unknown').slice(0,200));
  });
  window.addEventListener('message',event=>{
    if (event.source!==parent || !event.data || event.data.protocol!==SIDEBAR_TOOL_PROTOCOL)return;
    const message=event.data;
    if(message.kind==='ui-notify-receipt'){
      if(disposed||message.instance!==instance||message.toolId!==toolId||
         typeof message.requestId!=='string'||!/^n[1-9]\d{0,12}$/.test(message.requestId)||
         !['accepted','rejected'].includes(message.status))return;
      const record=apply(mapGet,pendingNoticeReceipts,[message.requestId]);
      if(!record)return;
      apply(mapDelete,pendingNoticeReceipts,[message.requestId]);
      cancelTimer(record.timeout);
      const reason=typeof message.reason==='string'?message.reason.slice(0,64):'';
      const retryAfterMs=Number.isSafeInteger(message.retryAfterMs)&&
        message.retryAfterMs>=0&&message.retryAfterMs<=60000?message.retryAfterMs:0;
      record.resolve(noticeReceipt(message.status,reason,retryAfterMs));
      return;
    }
    if(message.kind==='conversation-action'){
      if(!disposed&&instance&&message.instance===instance&&message.toolId===toolId&&message.action==='toggle')
        root.dispatchEvent(new CustomEvent('opendesk:conversation-action',{detail:{action:'toggle'}}));
      return;
    }
    if (message.kind==='response') {
      if (message.instance!==instance || message.toolId!==toolId)return;
      if(pendingConfirm?.requestId===message.requestId){
        if(message.ok===true){
          const result=normalizeToolUiConfirmResult(message.result);
          pendingConfirm.finish(result,result?null:exportError('E_UI_CONFIRM_PROTOCOL','确认结果无效'),!result);
        }else pendingConfirm.finish(null,exportError(message.error?.code||'E_TOOL',message.error?.message||'确认被拒绝'));
        return;
      }
      const pending=apply(mapGet,waiting,[message.requestId]);
      if (!pending)return;
      apply(mapDelete,waiting,[message.requestId]);cancelTimer(pending.timeout);
      if(message.ok)pending.resolve(message.result);
      else {const error=new Error(message.error?.message||'工具请求被拒绝');error.code=message.error?.code||'E_TOOL';pending.reject(error);}
      return;
    }
    if(message.kind==='layout'){
      // Host-owned dimensions only; untrusted tools receive a CSS constraint,
      // not an API for resizing or changing the trusted Side Panel.
      if(message.instance===instance&&message.toolId===toolId&&
         Number.isSafeInteger(message.availableHeight)&&message.availableHeight>0&&
         ['workspace','content'].includes(message.layoutMode)){
        const size=message.availableHeight+'px';
        if(message.layoutMode==='workspace')root.dataset.opendeskHeightMode='workspace';
        else delete root.dataset.opendeskHeightMode;
        if(root.style.getPropertyValue('--opendesk-host-available-height')!==size){
          root.style.setProperty('--opendesk-host-available-height',size);
        }
      }
      return;
    }
    if(message.kind==='ai-guard'||message.kind==='ai-guard-release'){
      if(message.instance!==instance||message.toolId!=='prompt-shortcuts'||
         toolId!=='prompt-shortcuts'||typeof message.guardId!=='string'||
         !/^[a-f0-9-]{36}$/.test(message.guardId))return;
      if(message.kind==='ai-guard')pendingPromptGuard=message.guardId;
      else if(pendingPromptGuard===message.guardId)pendingPromptGuard=null;
      root.dispatchEvent(new CustomEvent('opendesk-tool-ai-guard',{
        detail:{guardId:message.guardId,phase:message.kind==='ai-guard'?'acquire':'release'}
      }));
      return;
    }
    if (message.kind==='cookie-grants-changed') {
      if(message.instance===instance&&message.toolId===toolId)
        root.dispatchEvent(new Event('opendesk-cookie-grants-changed'));
      return;
    }
    if (message.kind==='page-changed') {
      if(message.instance===instance&&message.toolId===toolId)
        root.dispatchEvent(new Event('opendesk-page-changed'));
      return;
    }
    if (message.kind==='cookie-page-pending') {
      if(message.instance===instance&&message.toolId===toolId&&toolId==='cookie-editor')
        root.dispatchEvent(new Event('opendesk-cookie-page-pending'));
      return;
    }
    if (message.kind==='cookie-path-changed') {
      if(message.instance===instance&&message.toolId===toolId&&toolId==='cookie-editor')
        root.dispatchEvent(new Event('opendesk-cookie-path-changed'));
      return;
    }
    if(message.kind==='locale-changed'){
      if(message.instance===instance&&message.toolId===toolId){
        const next=acceptedLocale(message.locale);
        const messages=sandboxToolMessages(message.localization);
        const catalogChanged=JSON.stringify(messages)!==JSON.stringify(uiMessages);
        uiMessages=messages;
        if(next!==uiLocale||catalogChanged){uiLocale=next;document.documentElement.lang=next;
          for(const callback of localeListeners)try{callback(next);}catch{/* Isolated tool UI callback. */}
        }
      }
      return;
    }
    // No privileged data or authorization crosses the sandbox boundary.
    if (message.kind==='state-changed') {
      if(message.instance===instance&&message.toolId===toolId)
        root.dispatchEvent(new CustomEvent('opendesk-tool-state-changed',{
          detail:{targetId:typeof message.targetId==='string'&&message.targetId.length<=64?message.targetId:null}}));
      return;
    }
    // Presentation-only navigation request. Sandbox owns its business history.
    if(message.kind==='navigation-action'){
      if(message.action==='settings'){
        if(message.instance===instance&&message.toolId===toolId&&navigationAllowed&&
           settingsPageAllowed&&!disposed&&!navigationDirty&&!navigationBusy&&
           typeof message.page==='string'&&message.page===currentNavigation?.settingsPage&&message.revision===navigationRevision)
          root.dispatchEvent(new CustomEvent('opendesk-tool-navigation',{
            detail:{action:'settings',page:message.page}}));
        return;
      }
      if(message.action==='header'){
        const action=currentNavigation?.headerActions?.find(item=>item.id===message.actionId);
        if(message.instance===instance&&message.toolId===toolId&&navigationAllowed&&
           headerActionsAllowed&&!disposed&&!navigationDirty&&!navigationBusy&&message.page===currentNavigation?.page&&
           message.revision===navigationRevision&&action&&!action.disabledReason)
          root.dispatchEvent(new CustomEvent('opendesk-tool-navigation',{
            detail:{action:'header',actionId:action.id,page:currentNavigation.page}}));
        return;
      }
      if(message.instance===instance&&message.toolId===toolId&&
         navigationAllowed&&(['back','primary'].includes(message.action)||
           (message.action==='secondary'&&currentNavigation?.secondary)))
        root.dispatchEvent(new CustomEvent('opendesk-tool-navigation',{detail:{action:message.action}}));
      return;
    }
    if (message.kind!=='load' || instance || typeof message.instance!=='string' ||
        message.instance.length>90 || !message.tool || typeof message.tool!=='object')return;
    const tool=message.tool;
    if (typeof tool.id!=='string' || typeof tool.html!=='string' || typeof tool.css!=='string' ||
        typeof tool.js!=='string')return;
    // Consume the transferred endpoint before loading scripts. Later tool
    // message listeners must never observe this closure-private capability.
    if(stopImmediate)apply(stopImmediate,event,[]);
    if(currentTargetGetter&&trustedGetter&&portPost&&portClose&&event.ports?.length===1)
      exportPort=event.ports[0];
    instance=message.instance;toolId=tool.id;
    uiConfirmAllowed=message.uiConfirm?.version===1&&!!exportPort;
    if(exportPort)exportPort.onmessage=event=>{
      const message=event.data;
      if(!message||message.protocol!==SIDEBAR_TOOL_PROTOCOL||message.kind!=='navigation-action'||
         disposed||!navigationAllowed||!currentNavigation||message.instance!==instance||message.toolId!==toolId||
         message.page!==currentNavigation?.page||message.revision!==navigationRevision||
         !['back','primary','secondary','header','settings'].includes(message.action))return;
      if(message.action==='back'&&!currentNavigation.canBack)return;
      if(message.action==='primary'&&!currentNavigation.primary)return;
      if(message.action==='secondary'&&!currentNavigation.secondary)return;
      if(message.action==='header'&&(!headerActionsAllowed||!currentNavigation?.headerActions?.some(
        action=>action.id===message.actionId&&!action.disabledReason)))return;
      if(message.action==='settings'&&(!settingsPageAllowed||!currentNavigation?.settingsPage))return;
      const navigation=freeze({page:message.page,revision:message.revision,action:message.action,
        ...(message.action==='header'?{actionId:message.actionId}:{})});
      // No token enters CustomEvent or the SDK. The association exists only in
      // this verified synchronous dispatch stack, and can be consumed once.
      navigationConfirm=navigation;
      try{root.dispatchEvent(new CustomEvent('opendesk-tool-navigation',{detail:{action:message.action,
        ...(message.action==='header'?{actionId:message.actionId}:{}),
        ...(message.action==='settings'?{page:currentNavigation.settingsPage}:{})}}));}
      finally{navigationConfirm=null;}
    };
    // Display hint is not a permission or a trusted tool identity.
    const displaySurface=message.displaySurface==='page'?'page':'sidebar';
    // Display-only opt-in from the Host after reviewed installation checks.
    // Release discovery does not grant identity or business permissions.
    navigationAllowed=message.navigationAllowed===true;
    headerActionsAllowed=navigationAllowed&&message.headerActionsAllowed===true;
    settingsPageAllowed=navigationAllowed&&message.settingsPageAllowed===true;
    workspaceSectionsAllowed=headerActionsAllowed&&message.workspaceSectionsAllowed===true;
    // Snapshot installed capabilities before any package script can run.
    cookieExports=Array.isArray(tool.capabilities)&&tool.capabilities.some(capability=>
      typeof capability==='string'&&capability.startsWith('browser.cookies.'));
    uiLocale=acceptedLocale(message.locale);uiMessages=sandboxToolMessages(message.localization);
    document.documentElement.lang=uiLocale;
    root.replaceChildren();
    const style=document.createElement('style');
    style.textContent=tool.css;
    document.head.append(style);
    // User HTML and code never enter privileged extension DOM or a browser API world.
    root.innerHTML=tool.html;
    // Bounded first-party visual hint, never a new privilege or route owner.
    const setNavigation=value=>{
      if(disposed||!navigationAllowed)return false;
      if(Object.hasOwn(value??{},'headerActions')&&!headerActionsAllowed)return false;
      if(Object.hasOwn(value??{},'settingsPage')&&!settingsPageAllowed)return false;
      if(toolId==='web-markdown-clipper'&&!Object.hasOwn(value??{},'headerActions')&&!Object.hasOwn(value??{},'settingsPage')){
        const page=value?.page;
        if(!['home','library','reader','edit','new'].includes(page))return false;
        currentNavigation=null;navigationRevision++;
        parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'navigation-state',instance,toolId,page},'*');
        return true;
      }
      const state=normalizeToolNavigation(value);
      if(!state)return false;
      if(navigationRevision===Number.MAX_SAFE_INTEGER)return false;
      navigationRevision++;
      currentNavigation=state;
      parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'navigation-state',instance,toolId,state,
        ...((uiConfirmAllowed||Object.hasOwn(state,'headerActions')||Object.hasOwn(state,'settingsPage'))?{revision:navigationRevision}:{})},'*');
      return true;
    };
    const setState=({dirty,busy})=>{
      if(typeof dirty!=='boolean'||typeof busy!=='boolean')return;
      navigationDirty=dirty;navigationBusy=busy;
      if(dirty||busy)sendDraft();
      parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'edit-state',instance,toolId,dirty,busy},'*');
    };
    const setConversationState=value=>{
      if(disposed||!value||typeof value!=='object'||Array.isArray(value)||
         Object.keys(value).length!==2||!Object.hasOwn(value,'visible')||!Object.hasOwn(value,'open')||typeof value.visible!=='boolean'||typeof value.open!=='boolean')return false;
      parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'conversation-state',instance,toolId,
        visible:value.visible,open:value.open},'*');
      return true;
    };
    // The closure-private, single-use click/Enter port is consumed BEFORE
    // reading caller-supplied options. No plain postMessage can open a tab.
    const openOwnPage=target=>{
      const port=consumeRequestGesture('tool.page.open');
      if(!port)return rejected(exportError('E_USER_GESTURE_REQUIRED','请直接点击工具中的打开 PC 页面按钮'));
      if(navigationDirty||navigationBusy)return rejected(exportError('E_PAGE_BUSY','有未保存输入或未完成操作，请先保存或结束'));
      let page;
      try{page=normalizeOwnPageTarget(target);}catch{return rejected(exportError('E_PAGE_TARGET','不支持的页面参数'));}
      if(!page)return rejected(exportError('E_PAGE_TARGET','不支持的页面参数'));
      return sendRequest('tool.page.open',page,port);
    };
    // Bounded tool-local feedback only. It does not open a webpage notification,
    // claim an installed update or call the trusted Installer.
    const notifyUi=value=>{
      if(disposed||!instance)return false;
      const payload=normalizeToolUiNotice(value);
      if(!payload)return false;
      try{parent.postMessage({protocol:SIDEBAR_TOOL_PROTOCOL,kind:'ui-notify',
        instance,toolId,payload},'*');}
      catch{return false;}
      // Legacy boolean means transport queued, NOT host acceptance or business success.
      return true;
    };
    const issueNotice=(command,handleId,revision,payload)=>{
      if(disposed||!instance||!exportPort||!portPost)return new NativePromise(resolve=>
        resolve(noticeReceipt('rejected','unavailable')));
      return new NativePromise(resolve=>{
        if(pendingNoticeReceipts.size>=16){
          resolve(noticeReceipt('rejected','busy'));return;
        }
        const requestId='n'+(++noticeRequestSequence);
        const timeout=nativeTimer.call(timerReceiver,()=>{
          apply(mapDelete,pendingNoticeReceipts,[requestId]);
          // No receipt is not evidence of rendering or rejection; never replay.
          resolve(noticeReceipt('unknown','host_no_receipt'));
        },TOOL_UI_NOTICE_HANDLE_REPLY_TIMEOUT_MS);
        apply(mapSet,pendingNoticeReceipts,[requestId,{resolve,timeout}]);
        try{
          // The private frame MessagePort is held only by this original Bridge.
          // Tool scripts cannot mint or replay handle requests via postMessage.
          apply(portPost,exportPort,[{protocol:SIDEBAR_TOOL_PROTOCOL,kind:'ui-notify-handle',
            instance,toolId,command,handleId,revision,requestId,
            ...(command==='dismiss'?{}:{payload})}]);
        }catch{
          cancelTimer(timeout);apply(mapDelete,pendingNoticeReceipts,[requestId]);
          resolve(noticeReceipt('rejected','transport'));
        }
      });
    };
    const openNotice=value=>{
      if(disposed||!instance||!exportPort||!portPost)return null;
      const payload=normalizeToolUiNotice(value);
      if(!payload||noticeHandleSequence>=999999999)return null;
      const handleId='n-'+(++noticeHandleSequence);
      let usable=false,closed=false,revision=0;
      const ready=issueNotice('open',handleId,0,payload).then(result=>{
        usable=result.status==='accepted';return result;
      });
      let tail=ready;
      const update=value=>{
        const next=normalizeToolUiNotice(value);
        if(!next)return new NativePromise(resolve=>resolve(noticeReceipt('rejected','invalid_payload')));
        const result=tail.then(()=>{
          if(!usable||closed)return noticeReceipt('rejected','inactive');
          return issueNotice('update',handleId,++revision,next);
        });
        tail=result;
        return result;
      };
      const dismiss=()=>{
        if(closed)return new NativePromise(resolve=>resolve(noticeReceipt('rejected','closed')));
        closed=true;
        // Best-effort close even after a missing open receipt (unknown effect).
        const result=tail.then(()=>issueNotice('dismiss',handleId,++revision));
        tail=result;
        return result;
      };
      return freeze({id:handleId,ready,update,dismiss});
    };
    define(notifyUi,'open',{value:openNotice,enumerable:false,writable:false,configurable:false});
    freeze(notifyUi);
    const openAISettings=()=>{
      const port=consumeRequestGesture('ai.settings.open');
      if(!port||!instance||disposed)return false;
      try{
        apply(portPost,port,[{protocol:SIDEBAR_TOOL_PROTOCOL,kind:'open-ai-settings',instance,toolId,
          requestId:''+(++sequence)}]);
        return true;
      }catch{return false;}
    };
    Object.defineProperty(window,'OpenDeskTool',{value:Object.freeze({
      root,request,prepareAI,setState,setConversationState,openAISettings,
      ui:freeze({notify:notifyUi,confirm:confirmUi}),surface:displaySurface,
      initialPage:displaySurface==='page'?normalizeOwnPageTarget(message.initialPage):null,
      ...(navigationAllowed&&exportPort&&displaySurface==='sidebar'?{openOwnPage}:{}),
      ...(navigationAllowed?{setNavigation}:{}),
      navigationFeatures:freeze({headerActions:headerActionsAllowed,settingsPage:settingsPageAllowed,
        ...(workspaceSectionsAllowed?{workspaceSections:true}:{})}),
      get locale(){return uiLocale;},
      get messages(){return uiMessages;},
      onLocaleChange(callback){
        if(typeof callback!=='function')throw Error('E_UI_LOCALE_CALLBACK');
        localeListeners.add(callback);return ()=>localeListeners.delete(callback);
      }
    }),configurable:false});
    Object.defineProperty(window,'OpenDeskSDK',{value:Object.freeze({browser:createBrowserSdk({request,context:'sidebar-tool',prepareExport,prepareCopy})}),configurable:false});
    // Native/File-first: every dependency is the exact UTF-8 source bundled in
    // the installed v2 package. Verify SHA before creating a local Blob URL.
    // Never create a network script.src, never use privileged extension DOM.
    const fixed=tool.scripts===undefined?[]:tool.scripts;
    if(!Array.isArray(fixed)||fixed.length>8||fixed.some(item=>
      !item||typeof item.code!=='string'||typeof item.name!=='string'||
      !/^[a-f0-9]{64}$/.test(item.sha256))){
      report('error','E_TOOL_SCRIPTS：工具固定库清单无效，已阻止执行');return;
    }
    async function verifySource(item){
      if(!globalThis.crypto?.subtle)throw Error('E_TOOL_HASH_UNAVAILABLE');
      const raw=new TextEncoder().encode(item.code);
      if(raw.byteLength<1)throw Error('E_TOOL_SCRIPT_LIMIT');
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)))
        .map(b=>b.toString(16).padStart(2,'0')).join('');
      if(hash!==item.sha256)throw Error('E_TOOL_SHA：'+item.name);
    }
    function loadLocal(code,name){
      if(disposed)return Promise.reject(Error('E_TOOL_DISPOSED'));
      return new Promise((resolve,reject)=>{
        const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        scriptUrl=url;
        const script=document.createElement('script');
        script.src=url;
        const finish=()=>{URL.revokeObjectURL(url);if(scriptUrl===url)scriptUrl=null;};
        script.addEventListener('load',()=>{finish();disposed?reject(Error('E_TOOL_DISPOSED')):resolve();},{once:true});
        script.addEventListener('error',()=>{finish();reject(Error('E_TOOL_SCRIPT_LOAD：'+name));},{once:true});
        document.body.append(script);
      });
    }
    // Fixed browser-owned resources, only for explicitly opted-in tools.
    async function loadSharedUI(){
      if(tool.uiRuntime===undefined)return;
      if(tool.uiRuntime!==SIDEBAR_TOOL_SHARED_UI_RUNTIME)throw Error('E_TOOL_UI_RUNTIME');
      for(const path of ['../libs/page-frameworks/react-19.2.0.js','../sidebar-shared-ui.js']){
        if(disposed)throw Error('E_TOOL_DISPOSED');
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          script.src=new URL(path,document.baseURI).href;
          script.addEventListener('load',()=>disposed?reject(Error('E_TOOL_DISPOSED')):resolve(),{once:true});
          script.addEventListener('error',()=>reject(Error('E_TOOL_SHARED_UI_LOAD: '+path)),{once:true});
          document.body.append(script);
        });
      }
      if(globalThis.OpenDeskPageReact?.version!=='19.2.0'||
        typeof globalThis.OpenDeskPageReact.createRoot!=='function'||
        typeof globalThis.OpenDeskPageReact.jsx!=='function'||
        typeof globalThis.OpenDeskSidebarUI?.Card!=='function'||
        typeof globalThis.OpenDeskSidebarUI?.Switch!=='function')
        throw Error('E_TOOL_SHARED_UI_INCOMPATIBLE');
    }
    void (async()=>{
      await loadSharedUI();
      for(const row of fixed){
        if(disposed)throw Error('E_TOOL_DISPOSED');
        await verifySource(row);
        if(disposed)throw Error('E_TOOL_DISPOSED');
        await loadLocal(row.code,row.name); // strict onload/error before next asset
      }
      if(disposed)throw Error('E_TOOL_DISPOSED');
      scriptUrl=URL.createObjectURL(new Blob([tool.js],{type:'text/javascript'}));
      const url=scriptUrl;
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src=url;
        const finish=()=>{URL.revokeObjectURL(url);if(scriptUrl===url)scriptUrl=null;};
        script.addEventListener('load',()=>{finish();resolve();},{once:true});
        script.addEventListener('error',()=>{finish();reject(Error('E_TOOL_MAIN_LOAD'));},{once:true});
        document.body.append(script);
      });
      if(disposed)return;
      report('ready','工具已就绪');
    })().catch(cause=>{if(!disposed)report('error',String(cause?.message||cause).slice(0,260));});
  });
  window.addEventListener('pagehide',()=>{
    disposed=true;
    clearEscapeCancel();confirmCancel=null;confirmCancelStamp=null;
    pendingConfirm?.finish(null,exportError('E_TOOL_DISPOSED','工具已关闭'),true);
    navigationConfirm=null;
    apply(setForEach,preparations,[reservation=>reservation.cancel()]);
    if(exportPort)apply(portClose,exportPort,[]);
    exportPort=null;exportClick=null;aiKey=null;
    apply(setClear,localeListeners,[]);if(scriptUrl)URL.revokeObjectURL(scriptUrl);
    apply(mapForEach,waiting,[({reject,timeout,operation,browserWrite})=>{
      cancelTimer(timeout);
      const exporting=operation==='browser.clipboard.writeText'||operation==='browser.downloads.text';
      reject(exportError(operation==='ai.generate'?'E_AI_UNKNOWN':exporting||browserWrite?'E_OUTCOME_UNKNOWN':'E_TOOL_DISPOSED',
        operation==='ai.generate'?'工具已关闭，AI 结果未知；请查询原请求，勿自动重试':exporting||browserWrite?'工具已关闭，操作结果未知；请核对实际结果，勿自动重试':'工具已关闭'));
    }]);
    apply(mapClear,waiting,[]);
    apply(mapForEach,pendingNoticeReceipts,[({resolve,timeout})=>{
      cancelTimer(timeout);resolve(noticeReceipt('rejected','disposed'));
    }]);
    apply(mapClear,pendingNoticeReceipts,[]);
  },{once:true});
}
