import * as React from 'react';
import {flushSync} from 'react-dom';
import {Button} from '../../../src/ui/react/components/ui/button.tsx';
import {autoParameterOptions} from '../src/authorization-policy.js';
import {validWebTaskSource} from '../../../src/page-events/web-task-contract.js';
import {isWebFlowV2DraftOnceScope,isWebFlowV2SendOnceScope} from '../../../src/native-agent/webflow-v2-entry.js';

const sameSource=(a:any,b:any)=>a?.tabId===b?.tabId&&a?.documentId===b?.documentId&&a?.url===b?.url;
const preWrap:React.CSSProperties={whiteSpace:'pre-wrap',overflowWrap:'anywhere'};
const anywhere:React.CSSProperties={overflowWrap:'anywhere'};
const wrapRow:React.CSSProperties={flexWrap:'wrap'};
const Flat=({s,children,...p}:{s:React.ReactNode;children:React.ReactNode;[k:string]:any})=><details className="od-disclosure od-disclosure--flat" {...p}><summary>{s}</summary>{children}</details>;
const Note=({children,...p}:any)=><p className="od-note" {...p}>{children}</p>;
const JsonPre=({value,style,label}:{value:unknown;style?:React.CSSProperties;label?:string})=>
 <pre className="od-result" tabIndex={label?0:undefined} aria-label={label}
  style={style?{...preWrap,...style}:preWrap}>{typeof value==='string'?value:JSON.stringify(value,null,2)}</pre>;

// This fixed component receives only a compiled Host controller. The installed
// tool package and its iframe never receive this controller or its projection.
// One owner per mounted settings surface; standalone consumers keep polling.
export function useWebflowBridgeState(controller,enabled=true){
 const [snapshot,setSnapshot]=React.useState<any>({controller:null,view:null,error:'',busy:false,polling:false,revision:0});
 const lifecycle=React.useRef<any>(null);
 React.useEffect(()=>{
  if(!enabled)return;
  const life={active:true,sequence:0,pending:null,mutation:null,readPromise:null};lifecycle.current=life;
  setSnapshot({controller,view:null,error:'',busy:false,polling:false,revision:0});
  const invalidate=()=>{
   life.sequence++;life.pending?.();life.pending=null;life.mutation=null;
   if(life.active)setSnapshot(current=>({controller,view:null,error:'监听状态未确认，请重新检查',busy:false,polling:false,revision:current.revision+1}));
  };
  let subscribing=true;
  const unsubscribe=controller?.subscribeBridgeContext?.(()=>{
   if(subscribing)invalidate();else flushSync(invalidate);
  });
  subscribing=false;
  void read();
  const timer=controller?.readBridgeState?setInterval(()=>void read(true),1200):undefined;
  return ()=>{life.active=false;life.sequence++;life.pending?.();clearInterval(timer);unsubscribe?.();};
 },[controller,enabled]);
 const execute=async(operation,replace=false,control=null,background=false)=>{
  const life=lifecycle.current;
  // Only cancellation of the same original control request may supersede a
  // pending mutation. Refresh has no control identity and remains exclusive.
  const stopping=control?.action==='cancel'&&control.requestId&&
   life?.mutation?.kind==='control'&&life.mutation.action!=='cancel'&&
   life.mutation.identity===control.identity;
  if(!enabled||!life?.active||(life.pending&&(!replace||(life.mutation&&!stopping))))return;
  if(replace){life.sequence++;life.pending?.();}
  const ticket=++life.sequence;
  let timer;
  let cancel;
  const cancelled=new Promise(resolve=>{cancel=()=>resolve(null);});
  life.pending=cancel;life.mutation=replace?(control?{kind:'control',...control}:{kind:'refresh'}):null;
  const valid=()=>life.active&&life===lifecycle.current&&ticket===life.sequence;
  // Routine reads keep the last verified presentation. The pending ticket still
  // serializes reads; context changes, failures and timeouts invalidate it as usual.
  setSnapshot(current=>({...current,busy:!background,polling:background}));
  try{
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('读取超时，请重新检查；不会自动重试操作')),8000);});
   // Call synchronously so mutations retain the original native gesture.
   const next=await Promise.race([operation(),timeout,cancelled]);
   if(valid())setSnapshot(current=>({controller,view:next,error:'',busy:false,polling:false,revision:current.revision}));
   return valid()?next:null;
  }catch(ex){
   if(valid())setSnapshot(current=>({controller,view:current.view?.history?.length?{history:current.view.history.map(row=>({
    requestId:row.requestId,createdAt:row.createdAt,scope:{taskId:row.scope.taskId},receipt:{execution:'unknown',delivery:'unknown'}
   })),work:{state:'unknown',reason:'读取失败，请核对原请求记录'}}:null,error:String(ex?.message||ex),busy:false,polling:false,revision:current.revision+1}));
   return null;
  }finally{clearTimeout(timer);if(valid()){life.pending=null;life.mutation=null;}}
 };
 const read=(background=false)=>{
  if(!controller?.readBridgeState)return Promise.resolve(null);
  const life=lifecycle.current;
  if(life?.pending){
   // A manual check joins the current read and acknowledges the gesture. Do not
   // start a duplicate request or supersede a pending mutation.
   if(!background&&!life.mutation){
    setSnapshot(current=>({...current,busy:true,polling:false}));
    return life.readPromise??Promise.resolve(null);
   }
   return Promise.resolve(null);
  }
  const promise=execute(()=>controller.readBridgeState(),false,null,background);
  if(life)life.readPromise=promise;
  return promise;
 };
 return {view:snapshot.controller===controller?snapshot.view:null,
  error:snapshot.controller===controller?snapshot.error:'',busy:snapshot.controller===controller&&snapshot.busy,
  polling:snapshot.controller===controller&&snapshot.polling,
  revision:snapshot.revision,read,execute};
}


// The automatic/approved-task panel is a trusted consumer of the same Toast
// store, not a sandbox caller of ui.notify.open. No new execution or authority
// channel is introduced and no page-supplied value becomes a notice command.
let noticeOwnerSequence=0;
export function projectTrustedTaskNotice(view:any){
 const session=view?.session,source=view?.source,receipt=view?.receipt;
 if(!session||!source||!receipt||typeof session.requestId!=='string'||!session.requestId||
   receipt.requestId!==session.requestId||typeof source.documentId!=='string'||!source.documentId)
   return null;
 const key=[source.tabId??'',source.documentId,source.url??'',session.requestId].join('|');
 const run=typeof receipt.runId==='string'&&receipt.runId.length>0;
 const result=typeof receipt.resultId==='string'&&receipt.resultId.length>0;
 const verified=run&&result&&receipt.persistence==='verified'&&receipt.release==='released';
 const caption='详情及原请求记录见「运行与授权 → 当前任务」';
 const make=(phase:string,message:string,type:'info'|'success'|'warning'|'error',timeout:number,detail=caption)=>{
   const options={message,type,caption:detail,position:'bottom-right',timeout};
   return {key,phase,options,signature:JSON.stringify(options)};
 };
 if(['unknown','paused_unknown'].includes(receipt.execution))
   return make('unknown','原任务结果未知，禁止自动重试','warning',0);
 if(receipt.execution==='failed'){
   const code=receipt.error?.code;
   const safeCode=typeof code==='string'&&/^[A-Z][A-Z0-9_]{1,49}$/.test(code)?code:null;
   return make(run?'failed':'needs-attention',
     run?'浏览器脚本执行失败':'任务未获执行准入或启动失败，请处理',
     run?'error':'warning',0,
     safeCode?'失败代码：'+safeCode+'；查看原请求记录':'查看原请求记录核对失败原因');
 }
 if(receipt.execution==='stopped')
   return !run?null:receipt.release!=='released'?
     make('retirement-pending','任务停止状态已收到，资源尚待核验','warning',0):
     make('stopped','浏览器脚本已停止','warning',5000);
 if(receipt.execution==='completed'){
   if(!verified)return make('unverified','脚本结束状态待核验，不能认定成功','warning',0);
   if(receipt.delivery==='not-required')
     return make('not-required','脚本已完成 · 不需要回填','success',5000);
   if(receipt.delivery==='drafted')
     return make('drafted','原对话结果草稿已填写 · 未发送','success',5000);
   if(receipt.delivery==='confirmed')
     return make('delivered','原对话结果回传已确认','success',5000);
   if(receipt.delivery==='refused')
     return make('delivery-refused','脚本已完成，原对话回传被拒绝，未发送','warning',0,
       '完整结果已保留；查看当前任务中的交付原因');
   if(receipt.delivery==='unknown')
     return make('delivery-unknown','脚本已执行，原对话回传未确认，禁止补发','warning',0);
   if(receipt.delivery==='submitted')
     return make('delivery-pending','浏览器脚本已完成，等待回传确认','info',0);
   return make('completed','浏览器脚本执行完成（不等于业务成功）','success',5000);
 }
 if(receipt.execution==='running'&&run)
   return make('running','浏览器脚本正在执行','info',0);
 if(['preparing','starting','validating'].includes(receipt.execution)&&run)
   return make('admitted','浏览器任务已获准入，准备执行','info',0);
 return null; // Match, scheduler due and waiting for approval are silent.
}

function useDeadline(expiresAt:number|undefined){
 const [,tick]=React.useReducer(value=>value+1,0);
 React.useEffect(()=>{
  if(!Number.isSafeInteger(expiresAt))return;
  let timer:ReturnType<typeof setTimeout>;
  const schedule=()=>{
   const remaining=expiresAt!-Date.now();
   if(remaining>0)timer=setTimeout(()=>{tick();schedule();},Math.min(1000,remaining));
  };
  schedule();
  return ()=>clearTimeout(timer);
 },[expiresAt]);
 return Number.isSafeInteger(expiresAt)?Math.max(0,Math.ceil((expiresAt!-Date.now())/1000)):null;
}

// Both the home notice and the trusted card must use the current document's
// interaction. A durable phase or a read-only preview alone cannot approve.
export function currentTaskReview(view){
 const session=view?.session,pending=session?.pendingAuto,scope=pending?.scope;
 const row=view?.history?.find(item=>item.requestId===session?.requestId&&sameSource(item.source,view.source));
 const phase=row?.reviewPhase;
 const hasFact=phase!==undefined||row?.pendingReview!==undefined;
 const v2=pending?.protocol==='webflow.task.intent.v2';
 const send=v2&&!hasFact&&isWebFlowV2SendOnceScope(scope);
 const draft=v2&&isWebFlowV2DraftOnceScope(scope);
 const once=send||draft||Boolean(pending&&hasFact);
 const review=send?row?.sendOnceReview:row?.draftOnceReview;
 const preview=phase==='PENDING_VERIFICATION'?row.pendingReview:undefined;
 const expiresAt=row?.reviewExpiresAt??preview?.expiresAt??review?.expiresAt;
 const expired=Number.isSafeInteger(expiresAt)&&Date.now()>=expiresAt;
 const pin=scope?.installation,installed=row?.scope?.installation;
 const matches=once&&!expired&&row?.status==='prepared'&&row.pendingAuto===true&&session.requestId&&
  validWebTaskSource(view.source)&&validWebTaskSource(row.source)&&view.source.url===session.url&&
  pin&&installed&&row.scope.taskId===scope.taskId&&row.scope.returnMode==='none'&&
  ['version','scriptId','revision','installationId','generation','manifestHash','contentHash']
   .every(key=>pin[key]!==undefined&&pin[key]===installed[key])&&
  (!hasFact||draft&&scope.taskId==='chatgpt.conversation.create'&&['0.2.3','0.2.4'].includes(pin.version));
 const matchesInput=input=>matches&&Number.isSafeInteger(expiresAt)&&input?.expiresAt===expiresAt&&
  typeof input.candidateId==='string'&&input.candidateId&&input.candidateId===pending.candidate?.candidateId&&
  typeof input.prompt==='string'&&input.prompt===scope.args.prompt;
 const matchesAction=send?review?.send===true&&!row?.draftOnceReview&&(!row?.workflow||row.workflow.step==='B'):
  draft&&!row?.sendOnceReview&&review?.send!==true;
 const available=Boolean((!hasFact||phase==='DISCLOSABLE')&&matchesAction&&matchesInput(review)&&
  typeof review.cardRevision==='string'&&review.cardRevision&&(!review.jobId||review.jobId===row.jobId));
 const readOnly=matchesInput(preview)?preview:undefined;
 const status=available?(hasFact?'已确认可审阅 · 待批准 · 尚未执行':'待批准 · 尚未执行'):
  expired?'审阅已过期':phase==='BLOCKED'?'已入账 · 复核受阻，不可批准':
  phase==='PENDING_VERIFICATION'?'已入账 · 可审阅待核，暂不可批准':'原来源待核，暂不可批准';
 return {row,once,send,review,available,readOnly,expiresAt,status};
}

function HistoryResult({row,read}){
 const [expanded,setExpanded]=React.useState(false);
 const [busy,setBusy]=React.useState(false);
 const ticket=React.useRef(0);
 React.useLayoutEffect(()=>()=>{ticket.current++;},[]);
 const toggle=async()=>{
  if(expanded){setExpanded(false);return;}
  const current=++ticket.current;
  setBusy(true);
  const latest=await read();
  if(ticket.current!==current)return;
  setBusy(false);
  setExpanded(Boolean(latest?.history?.some(item=>item.requestId===row.requestId&&sameSource(item.source,row.source)&&
   item.receipt?.runId===row.receipt.runId&&item.receipt?.resultId===row.receipt.resultId&&
   item.receipt.persistence==='verified'&&item.receipt.value!==undefined)));
 };
 return <div>
  <Button variant="quiet" disabled={busy} aria-expanded={expanded} onClick={()=>void toggle()}>
   {busy?'正在核对原结果':expanded?'收起原结果':'核对并展开原结果'}
  </Button>
  {expanded&&<JsonPre value={row.receipt.value}/>}
 </div>;
}

export function WebflowCurrentTask({controller,tasks=[],onSummary=null,onAuthorizationChange=null,bridge=null,noticeView=null,controlsAvailable=true}){
 const ownBridge=useWebflowBridgeState(controller,!bridge);
 const state=bridge??ownBridge;
 const {view,error,read}=state;

 // Each mounted Host surface owns only its transient notice. Historical
 // terminal receipts form a baseline on mount, not a new popup after refresh.
 const taskNotice=React.useRef<any>(null);
 if(!taskNotice.current)taskNotice.current={
   owner:'webflow-task-notice:'+(++noticeOwnerSequence),bootstrapped:false,
   key:null,id:null,signature:'',updates:0,blocked:false,createdAt:0,createTimes:[]
 };
 React.useEffect(()=>{
   const current=taskNotice.current;
   let incoming;
   try{incoming=projectTrustedTaskNotice(view);}catch{return;} // Pure display failure cannot alter Task admission.
   const dismiss=()=>{
     if(current.id!==null)try{noticeView?.dismissToast?.(current.id);}catch{}
     current.id=null;
   };
   if(!noticeView?.addToolToast||!noticeView?.updateToolToast)return;
   if(!current.bootstrapped){
     if(!view)return;
     current.bootstrapped=true;
     if(incoming&&!['running','admitted'].includes(incoming.phase)){
       current.key=incoming.key;current.signature=incoming.signature;current.blocked=true;
       return;
     }
   }
   if(!incoming){
     if(current.key!==null){dismiss();current.key=null;current.signature='';current.blocked=false;current.updates=0;}
     return;
   }
   if(current.key!==incoming.key){
     dismiss();current.key=incoming.key;current.signature='';current.updates=0;
     // A new document's already-terminal receipt is historical, not a new completion.
     current.blocked=!['running','admitted'].includes(incoming.phase);
   }
   if(current.blocked||current.signature===incoming.signature)return;
   const now=Date.now();
   if(current.id!==null&&current.createdAt&&now-current.createdAt>=30*60*1000){
     dismiss();current.blocked=true;return;
   }
   if(current.id===null){
     current.createTimes=current.createTimes.filter(at=>now-at<60*1000);
     if(current.createTimes.length>=3){current.blocked=true;return;}
     try{current.id=noticeView.addToolToast(incoming.options.message,incoming.options,current.owner);}
     catch{current.id=null;}
     if(current.id===null){current.blocked=true;return;}
     current.createTimes.push(now);current.createdAt=now;
   }else{
     if(current.updates>=12||!noticeView.hasToast?.(current.id,current.owner)){
       current.blocked=true;return;
     }
     try{
       if(noticeView.updateToolToast(current.id,incoming.options.message,incoming.options,current.owner)!==true){
         current.blocked=true;return;
       }
     }catch{current.blocked=true;return;}
     current.updates++;
   }
   current.signature=incoming.signature;
 },[view,noticeView]);
 React.useEffect(()=>()=>{try{noticeView?.clearToastsByOwner?.(taskNotice.current.owner);}catch{}},[noticeView]);

 const [commandError,setCommandError]=React.useState('');
 const [working,setWorking]=React.useState(''),[draft,setDraft]=React.useState<any>(null);
 const [viewingRun,setViewingRun]=React.useState('');
 const commandSequence=React.useRef(0),lock=React.useRef(false);
 React.useEffect(()=>{
  commandSequence.current++;lock.current=false;setWorking('');setCommandError('');
  return ()=>{commandSequence.current++;};
 },[controller,state.revision]);
 React.useEffect(()=>{
  setDraft(current=>current?.identity===view?.source?.documentId+':'+view?.session?.requestId?current:
   view?.session?{...view.session.fields,identity:view.source?.documentId+':'+view.session.requestId}:null);
 },[view]);
 const command=async(action,event,fields?,parameterPolicy?,cardRevision?)=>{
  if(event?.isTrusted!==true){setCommandError('请在侧栏亲自点击操作。');return;}
  if(!controlsAvailable||!controller?.controlBridge||!view?.source||!view.session||lock.current&&action!=='cancel')return;
  const source=view.source,requestId=view.session.requestId;
  const approvingOnce=action==='approve-draft-once'||action==='approve-send-once';
  if(approvingOnce){
   if(action!==onceAction||!onceAvailable||cardRevision!==onceReview.cardRevision||Date.now()>=onceReview.expiresAt){
    setCommandError('本次审阅已失效，请查询原请求。');return;
   }
   if(submittedCard.current===cardRevision)return;
  }
  let ticket;
  try{
   const next=await state.execute(()=>{
    if(approvingOnce)submittedCard.current=cardRevision;
    ticket=++commandSequence.current;lock.current=true;
    setWorking(action);setCommandError('');
    return controller.controlBridge({source,requestId,action,
     ...(action==='approve-range'?{pendingAuto:view.session.pendingAuto}:{}),
     ...(approvingOnce?{cardRevision}:{}),
     ...(parameterPolicy?{parameterPolicy}:{}),...(fields?{fields}:{})},event);
   },true,{action,requestId,identity:JSON.stringify([source,requestId])});
   if(next&&ticket!==undefined&&ticket===commandSequence.current&&action==='approve-range')onAuthorizationChange?.();
  }finally{if(ticket!==undefined&&ticket===commandSequence.current){setWorking('');lock.current=false;}}
 };
 const showBackgroundRun=async(row,event)=>{
  if(event?.isTrusted!==true||!controller?.activateBackgroundRun||!view?.source||viewingRun)return;
  if(row?.receipt?.execution!=='running'||row.status!=='consumed'||!row.receipt.runId||
    !sameSource(row.source,view.source))return;
  const ticket=commandSequence.current;
  setViewingRun(row.requestId);setCommandError('');
  try{await controller.activateBackgroundRun({source:view.source,requestId:row.requestId,
    runId:row.receipt.runId},event);}
  catch(error){if(ticket===commandSequence.current)setCommandError(error?.message||'原执行页切换结果未知；不会重试激活。');}
  finally{setViewingRun('');}
 };
 const session=view?.session;
 // The Host receipt is correlated to this request; the page session can lag
 // behind a durable Run. Neither an allocated ID nor completion proves a Result.
 const receipt=view?.receipt&&(!view.receipt.requestId||view.receipt.requestId===session?.requestId)?view.receipt:null;
 const runId=(receipt?receipt.runId:session?.runId)??null;
 const resultId=(receipt?receipt.resultId:session?.resultId)??null;
 const unstarted=receipt?.execution==='not-started'&&!runId&&!resultId&&receipt?.release==='not-started';
 const execution=receipt?.execution==='not-started'&&!unstarted?'unknown':receipt?.execution;
 const pendingReview=session?.pendingAuto&&(!receipt||unstarted);
 const backgroundRun=view?.history?.find(row=>row.requestId===session?.requestId&&
  row?.receipt?.execution==='running'&&row.receipt?.runId&&row.status==='consumed'&&
  sameSource(row?.source,view?.source));
 const waiting=view?.listener?.state==='ready'&&view?.work?.state==='idle'&&!error;
 const noSessionTitle=view?.work?.state==='running'?'任务执行中，请核对原请求':
  waiting?'等待 ChatGPT 新任务':'任务状态未确认';
 const v2Pending=session?.pendingAuto?.protocol==='webflow.task.intent.v2';
 const pendingScope=session?.pendingAuto?.scope;
 const {row:originalRow,once:oncePending,send:sendOncePending,review:onceReview,
  available,readOnly,expiresAt,status:reviewStatus}=currentTaskReview(view);
 const onceAction=sendOncePending?'approve-send-once':'approve-draft-once';
 const submittedCard=React.useRef<string|undefined>(undefined);
 // A poll can straddle expiry and return just the deadline, without the card.
 const seconds=useDeadline(expiresAt);
 const reviewExpired=oncePending&&seconds===0;
 const pin=pendingScope?.installation;
 const onceAvailable=available&&!reviewExpired&&submittedCard.current!==onceReview.cardRevision;
 const visibleInput=reviewExpired?undefined:onceAvailable?onceReview:readOnly;
 const reviewKey=JSON.stringify([view?.source?.tabId,view?.source?.documentId,view?.source?.url,
  session?.requestId,session?.pendingAuto?.candidate?.candidateId,onceAction,originalRow?.reviewPhase,onceReview?.cardRevision]);
 const chatgptPending=session?.pendingAuto?.scope?.taskId==='chatgpt.conversation.create';
 const chatgptNoReturnPending=chatgptPending&&session.pendingAuto.scope.returnMode==='none';
 const chatgptReturnDraftPending=chatgptPending&&session.pendingAuto.scope.returnMode==='draft';
 const chatgptSendPending=chatgptPending&&!chatgptNoReturnPending&&!chatgptReturnDraftPending&&['0.2.0','0.2.1','0.2.2'].includes(session.pendingAuto.scope.installation?.version??'')&&
  session.pendingAuto.scope.args?.send===true;
 const chatgptDraftPending=chatgptPending&&!chatgptNoReturnPending&&!chatgptReturnDraftPending&&!chatgptSendPending;
 const v2ApprovalEffect=chatgptNoReturnPending?(session.pendingAuto.scope.args.send?'B 发送，A 不回填':'B 拟稿，A 不回填'):
  chatgptReturnDraftPending?'B 发送，A 仅拟稿':chatgptSendPending?'B 发送，A 回传':chatgptDraftPending?'仅拟稿':'执行本次任务';
 const options=!oncePending&&!v2Pending&&session?.pendingAuto&&autoParameterOptions(tasks.find(task=>task.taskId===session.pendingAuto.scope?.taskId));
 const executionLabel={'prepared-account-unverified':'原 B 草稿已保留 · 账号待核验，尚未发送','not-started':'尚未执行',validating:'核验中',preparing:'准备中',starting:'正在启动',completed:'已完成',running:'执行中',stopping:'正在停止',failed:'执行失败',stopped:'已停止',paused_unknown:'已暂停，结果未知（UNKNOWN），请核对原请求',unknown:'结果未知（UNKNOWN），请核对原请求'};
 const cardStatus=available&&!onceAvailable?'已提交批准，请核对原请求':reviewStatus;
 let currentStatus=reviewExpired?'审阅已过期，尚未执行。请发起新请求。':
  pendingReview&&oncePending&&(originalRow?.reviewPhase!==undefined||!available)?cardStatus:session?.status;
 if(receipt&&!unstarted){
  currentStatus=executionLabel[execution]||'任务状态未知（UNKNOWN），请核对原请求';
  if(execution==='running'&&runId){
   if(receipt.targetStage==='submitted')currentStatus='B 已提交 · 等待回复';
   if(receipt.targetStage==='generating')currentStatus='B 已提交 · 正在生成回复';
   if(receipt.targetStage==='reply-observed')currentStatus='B 已收到回复 · 等待结果核验';
  }
  if(execution==='completed'){
   if(receipt.persistence!=='verified')currentStatus='脚本已结束 · 结果待核验';
   else if(receipt.release!=='released')currentStatus='结果已保存 · 资源释放待核验';
   else if(receipt.delivery==='not-required'&&receipt.value?.status==='draft-prepared'&&
    receipt.value.readbackConfirmed===true&&receipt.value.messageConfirmed===false)
    currentStatus='B 草稿已准备 · 未发送 · A 未回填';
   else currentStatus=receipt.delivery==='not-required'?
    '已完成 · 结果已保存 · 不需要回填':'脚本已完成 · 结果已保存';
  }
 }
 React.useEffect(()=>{
  onSummary?.(error?'任务状态未确认，请打开运行与授权查看':
   currentStatus||(!view?'正在读取任务状态…':noSessionTitle));
 },[currentStatus,session?.error,session?.requestId,Boolean(view),error,noSessionTitle,onSummary]);
 const labels={'prepare':'建立请求','approve-once':'批准本次自动执行','run':'执行本次任务',
  'cancel':'停止/取消原请求','adopt':'采用对话任务','view':'查看执行页面','preapprove':'预批准一次 · 5 分钟'};
 const action=name=><Button key={name} data-webflow-action={name} variant={name==='cancel'?'danger':name==='run'?'primary':'secondary'}
  disabled={!session?.actions?.[name]||working==='cancel'||Boolean(working)&&name!=='cancel'}
  onClick={event=>void command(name,event.nativeEvent)}>{labels[name]}</Button>;
 const edit=(key,value)=>setDraft(current=>({...current,[key]:value}));
 return <section className="od-stack" aria-label="Web Flow 当前任务" style={{gap:'var(--space-3)'}}>
  <div className="od-toolbar" style={{justifyContent:'space-between'}}>
   <strong className="od-field-label">任务状态</strong>
   <Button variant="quiet" onClick={()=>void read()}>{session?.requestId?'查询原请求':'刷新状态'}</Button></div>
  {(error||commandError)&&<p role="alert" className="od-field-error">{error||commandError}</p>}
  {view?.historyRead?.url&&view.historyRead.url===view.source?.url&&<div data-webflow-history-query className="od-note">
   <p>已查询原请求账本：{view.history?.length??0} 条。{!view.history?.length&&'未找到记录不代表旧任务未执行；不会重跑或补发。'}</p>
   <p style={anywhere}>查询范围：{view.historyRead.url}</p>
  </div>}
  {view?.history?.length>0&&<Flat data-webflow-original-records s={`后台原请求与对账（${view.history.length}）`}>
   <Note>以下是原请求的持久记录。未知表示执行或回传尚未确认；刷新只查询，不会重跑或补发。独立不回填任务已提交后不依赖 A 回填；浏览器重启不保证继续运行。</Note>
   <Note>状态未知时可先关闭自动运行或撤销该任务批准，再核对原 Run / Result 与目标网站的实际结果；不要重复发送旧指令。</Note>
   {view.history.map(row=><div key={row.requestId} className="od-stack">
    <Note>{row.scope.taskId} · {new Date(row.createdAt).toLocaleString()} ·
     {row.pendingAuto&&row.status==='prepared'&&row.receipt.execution==='not-started'?'未批准 · 尚未执行':
      row.receipt.execution==='completed'&&row.receipt.persistence!=='verified'?'脚本已结束 · 结果待核验':
      row.receipt.execution==='completed'&&row.receipt.release!=='released'?'结果已保存 · 资源释放待核验':
      executionLabel[row.receipt.execution]||'结果未知，请核对原记录'} ·
     {row.receipt.delivery==='not-required'?'不需要回填':row.receipt.delivery==='drafted'?'原聊天草稿已填写 · 未发送':row.receipt.delivery==='confirmed'?'原聊天交付已确认':row.receipt.delivery==='unknown'?'回传未知，禁止补发':row.receipt.delivery==='refused'?'回传被拒绝，未发送':row.receipt.delivery==='not-sent'?'尚未发送':'尚未确认交付'}</Note>
    {row.receipt.preparedB&&<div data-webflow-prepared-b-review className="od-surface od-surface--padded od-stack">
     <strong>唯一 B · 未发送草稿（可信只读审阅）</strong>
     {row.receipt.preparedB.state==='document-checked'?<>
      <Note>原 PREPARE Run 与保留的 B 标签页、文档及权限已在本次查询时重新核对。下方是冻结的任务原文及 SHA，并非当前输入框的二次读回；B 尚无真实 /c/ 会话链接。</Note>
      <Note>ChatGPT 账号/Profile、B 当前草稿及独立 APPROVE_SEND 仍未核验；不可发送，也不可将旧草稿重新创建为另一个 B。</Note>
      <JsonPre value={row.receipt.preparedB}/>
     </>:<Note role="status">原 B 文档、安装或持久证明不再满足只读核查条件。保留原 PREPARE Result，不自动重建、不批准、不发送；请核对原请求。</Note>}
    </div>}
    {row.receipt.persistence==='verified'&&row.receipt.value?.status==='draft-prepared'&&
     row.receipt.value.readbackConfirmed===true&&row.receipt.value.messageConfirmed===false&&
     <Note>B 草稿已准备 · 已读回 · 未发送</Note>}
    <Note>Request {row.requestId}{row.jobId&&<> · Job {row.jobId}</>}
     {row.scope.installation?.version&&<> · 版本 {row.scope.installation.version}</>}
     {row.receipt.runId&&<> · Run {row.receipt.runId}</>}
     {row.receipt.resultId&&<> · {row.receipt.persistence==='verified'?'Result':'预留 Result'} {row.receipt.resultId}</>}</Note>
    {row.workflow&&<Note>流程 {row.workflow.id} · 步骤 {row.workflow.step}
     {row.workflow.parentRequestId&&<> · 父请求 {row.workflow.parentRequestId}</>}
     {row.workflow.step==='B'&&row.workflow.childRequestId&&<> · 后续请求 {row.workflow.childRequestId}</>}
     {row.workflow.status==='WAITING_PARENT'&&<> · 等待核对后续候选</>}
     {row.workflow.step==='C'&&row.status==='prepared'&&<> · 等待单独批准拟稿</>}</Note>}
    {row.receipt.runId&&<Note>持久结果 {row.receipt.persistence==='verified'?'已核实':'待核验'} · 资源 {row.receipt.release==='released'?'已释放':'待核验'}</Note>}
    {row.receipt.persistence==='verified'&&row.receipt.runId&&row.receipt.resultId&&row.receipt.value!==undefined&&
     <HistoryResult key={JSON.stringify([row.source,row.requestId,row.receipt.runId,row.receipt.resultId])} row={row} read={read}/>}
    {row.receipt.execution==='completed'&&row.receipt.persistence!=='verified'&&
     ['E_WEBFLOW_V2_DENIED','E_WEB_TASK_HISTORY_EXPIRED'].includes(row.receipt.error?.code)&&
     <Note>当前无法回看原结果。请按上方编号核对运行记录和目标页，不要重复发送指令。</Note>}
    {row.receipt.error?.code&&<Note>原记录错误 {row.receipt.error.code}</Note>}
   </div>)}
  </Flat>}
  {!session?<div className="od-surface od-surface--padded od-stack" role="status">
   <strong>{noSessionTitle}</strong>
   {waiting?<Note>请确认消息监听已开启，网站权限和脚本安装有效。在 ChatGPT 发起新请求，等待完整回复后在这里核对参数。{tasks.some(task=>task.taskId==='chatgpt.conversation.create'&&task.version==='0.2.4')?'符合已开启口令的拟稿任务会自动执行，不发送、不回填。':'单次拟稿请点击“仅批准本次 B 拟稿”，无需开启自动运行。'}接入方法见“使用说明”。</Note>:<Note>请先核对独立的监听状态和原请求记录；监听不可用不代表任务未执行。未知结果不会自动重放或补发。</Note>}
  </div>:<>
   <div className="od-surface od-surface--padded od-stack" style={{gap:'var(--space-3)'}}>
    <div className="od-form-field">
     <strong className="od-field-label">原对话</strong>
     <p className="od-note" style={{...anywhere,margin:0}}>{session.url}</p>
    </div>
    <p data-webflow-current-status tabIndex={-1} role="status" className={session.error?'od-field-error':'od-body'}
     style={{whiteSpace:'pre-wrap',margin:0,lineHeight:1.65}}>{currentStatus}</p>
    {backgroundRun&&controller?.activateBackgroundRun&&<Button variant="secondary"
     data-webflow-action="activate-background-run" disabled={Boolean(viewingRun)}
     onClick={event=>void showBackgroundRun(backgroundRun,event.nativeEvent)}>
     {viewingRun===backgroundRun.requestId?'核对执行页…':'查看执行页面'}
    </Button>}
   </div>
   {session.selection&&!oncePending&&<p className="od-body" style={preWrap}>{session.selection}</p>}
   {pendingReview&&<div key={reviewKey} className="od-surface od-surface--padded od-stack" aria-label="任务范围审核">
    <strong>{oncePending?cardStatus:'待批准 · 尚未执行'}</strong>
    <Note>来源 A · {view.source?.url??'待核验'}</Note>
    <Note>脚本 {pendingScope.taskId} · 安装版本 {pin?.version??'待核验'}</Note>
    <Note>Request {session.requestId}{originalRow?.jobId&&<> · Job {originalRow.jobId}</>}</Note>
    {v2Pending&&chatgptPending&&<Note>send = {typeof pendingScope.args?.send==='boolean'?String(pendingScope.args.send):'未提供'} · returnMode = {pendingScope.returnMode??'未提供'}</Note>}
    {originalRow?.workflow?.step==='B'&&<Note>若 B 的完整回复提出下一份草稿，请在 B 中单独审阅并批准 C。每次流程最多续一步。</Note>}
    {originalRow?.workflow?.step==='C'&&<Note>这是步骤 C 的单独拟稿请求。父请求 {originalRow.workflow.parentRequestId}</Note>}
    <Note>{sendOncePending?'B 将在新对话中发送下方原文一次。A 不回填。批准只用于这条请求。':oncePending?'B 只拟稿，不发送。A 不回填。批准只用于这条请求。':v2Pending?
     '持续批准会执行本次任务并保存授权。后续任务的站点、安装版本及参数均匹配时会自动运行。范围改变或撤销后需要重新审阅。':
     options?'现有授权仅限固定输入或尚未批准此任务。可一次允许更换关键词，以后同范围自动执行。':
     '本任务的目标、参数或安装版本尚未获准。请审阅后执行。'}</Note>
    <p className="od-body" style={anywhere}>目标：{session.pendingAuto.scope.targetUrl}</p>
    {chatgptNoReturnPending&&!oncePending&&<Note role="note">本次仅在新对话 B {session.pendingAuto.scope.args.send?'填写并发送任务一次':'准备未发送草稿'}。结果由原 Run/Result 保留，不填写、不发送原对话 A。</Note>}
     {chatgptReturnDraftPending&&<Note role="note">批准 B 单次发送。完整结果持久化后仅填写原 A 空闲输入框，不发送；人工草稿、附件、输入法或其他写入占用均禁止覆盖。未知不重填。</Note>}
     {chatgptSendPending&&<Note role="note">本次固定配方：调用已安装的 ChatGPT {session.pendingAuto.scope.installation?.version}，在独立新对话 B 填入下方精确提示词并发送一次；核验完整回复与原 Run/Result 后，将结果向原对话 A 自动发送一次。A 不会被导航覆盖；结果未知只查询原记录，不重建 B、不补发 A。批准同时包含这两次发送，变更输入或安装身份须重新审核。</Note>}
    {chatgptDraftPending&&<Note role="note">当前仅准备未发送草稿。0.3.0 执行 PREPARE；0.2.0 的 send:false 不发送。原 B 会保留，但没有真实 /c/ 会话链接，也不能认定完成回传。</Note>}
    {options&&<Note>{options.description}目标、任务版本或权限变化后仍需审核。</Note>}
    {oncePending?visibleInput?<>
     <Note>本次审阅截止 {new Date(visibleInput.expiresAt).toLocaleString()}，剩余 {seconds} 秒。{onceAvailable?'批准后最多 120 秒内启动。':'参数仅供核对，等待原来源复核。'}</Note>
     <strong>本次输入 · 原文</strong>
     <Note>prompt、send 和 returnMode 来自本轮显式指令。</Note>
     <JsonPre label="本次输入原文" value={visibleInput.prompt} style={{whiteSpace:'break-spaces'}}/>
     <Flat s="核对空格、换行与其他参数">
      <JsonPre label="本次完整参数" value={pendingScope.args}/>
     </Flat>
    </>:<Note role="status">本次审阅不可用，请查询原请求。</Note>:<>
     <strong className="od-field-label">本次输入</strong>
     <JsonPre value={session.pendingAuto.scope.args}/>
    </>}
    {options&&<Button variant="primary" disabled={Boolean(working)} onClick={event=>void command('approve-range',event.nativeEvent,undefined,
     {mode:'schema',variableKeys:options.variableKeys})}>允许更换关键词并执行</Button>}
    {(!oncePending||visibleInput)&&<Flat s="来源与安装身份">
    <JsonPre value={{
     candidate:oncePending?session.pendingAuto.candidate?.candidateId:session.pendingAuto.candidate,source:view.source,
     ...session.pendingAuto.scope,...(oncePending?{args:undefined}:{})}}/>
    </Flat>}
    {oncePending?<div className="od-toolbar" style={wrapRow}>
     <Button id={sendOncePending?'webflow-approve-send-once':'webflow-approve-draft-once'} variant="primary" disabled={Boolean(working)||!onceAvailable||!controlsAvailable}
      onClick={event=>void command(onceAction,event.nativeEvent,undefined,undefined,onceReview?.cardRevision)}>
      {sendOncePending?'仅批准本次 B 发送':'仅批准本次 B 拟稿'}
     </Button>
     <Button disabled={!controlsAvailable||!onceAvailable||!session.actions?.cancel||working==='cancel'} onClick={event=>void command('cancel',event.nativeEvent)}>拒绝本次</Button>
    </div>:options?<Flat s="高级：仅允许此关键词">
     <Note>仅保存这组固定输入，并替换旧授权；下次换关键词仍需批准。</Note>
     <Button disabled={Boolean(working)} onClick={event=>void command('approve-range',event.nativeEvent)}>批准此精确范围并执行</Button>
    </Flat>:<Button variant="primary" disabled={Boolean(working)} onClick={event=>void command('approve-range',event.nativeEvent)}>
     {v2Pending?`持续批准 · ${v2ApprovalEffect}`:
      chatgptSendPending?'批准 B 单次发送与原 A 单次回传':chatgptDraftPending?'批准此草稿范围':'批准此精确范围并执行'}
    </Button>}
   </div>}
   {(session.actions?.cancel||session.actions?.run||session.actions?.view)&&<div className="od-toolbar" style={wrapRow}>
    {session.actions?.cancel&&!(pendingReview&&oncePending)&&action('cancel')}{session.actions?.run&&action('run')}{session.actions?.view&&action('view')}</div>}
   {session.viewStatus&&<Note role="status">{session.viewStatus}</Note>}
   {receipt&&<div className="od-stack" aria-label="同次运行回执">
    <dl className="od-body" style={{display:'grid',gridTemplateColumns:'auto minmax(0,1fr)',gap:'var(--space-2)',margin:0,overflowWrap:'anywhere'}}>
     <dt>脚本执行</dt><dd>{executionLabel[execution]||'状态待核查'}</dd>
     <dt>执行资源</dt><dd>{runId?'已创建 Run':unstarted?'未创建执行资源':'创建状态未知，请查询原请求'}</dd>
     <dt>结果 ID</dt><dd>{resultId?`${receipt.persistence==='verified'?'已核实':'预留，尚未核实持久 Result'}：${resultId}`:'尚未确认'}</dd>
     <dt>持久结果</dt><dd>{receipt.persistence==='verified'?'已核实同一 Run / Result':'尚未核实'}</dd>
     <dt>资源释放</dt><dd>{receipt.release==='released'?'已释放':unstarted?'未创建执行资源':['unknown','not-started'].includes(receipt.release)?'未知，请查询原请求':'尚未确认'}</dd>
     <dt>原聊天交付</dt><dd>{receipt.delivery==='not-required'?'不需要回填':receipt.delivery==='drafted'?'已填入草稿，未发送':receipt.delivery==='confirmed'?'已确认新增结果消息':receipt.delivery==='unknown'?'结果未知，请查询原请求':receipt.delivery==='submitted'?'已提交，等待原聊天确认':receipt.delivery==='refused'?'回传被拒绝，未发送':receipt.delivery==='not-sent'?'尚未发送':'交付状态未知，请查询原请求'}</dd>
     <dt>AI 续答</dt><dd>{receipt.aiReplyObserved===true?'已观察到新回复':receipt.aiReplyObserved===false?'尚未观察到新回复':'尚未确认'}</dd>
    </dl>
    {receipt.deliveryError&&<p role="alert" className="od-field-error">交付失败：{receipt.deliveryError.code}：{receipt.deliveryError.message}</p>}
    {receipt.error&&<p role="alert" className="od-field-error">{receipt.error.code}：{receipt.error.message}</p>}
    {receipt.value&&<Flat s="查看完整结果（原始数据）">
     <JsonPre value={receipt.value} style={{maxHeight:300,overflow:'auto'}}/></Flat>}
   </div>}
   {session.requestId&&<Flat s="本次身份">
    <JsonPre value={{candidateId:receipt?.candidateId??session.candidateId,
     requestId:session.requestId,jobId:originalRow?.jobId,runId,resultId}}/></Flat>}
   {!oncePending&&<Flat s="手动与一次批准">
    <div className="od-stack">
     <p className="od-field-help">已批准的自动任务无需操作本区。建立请求只填入空草稿，仍需在 ChatGPT 亲自发送；未知结果仅查询或停止原请求。</p>
     {draft&&(()=>{const ro=session.fields.disabled||Boolean(working);return <>
      <label className="od-form-field">选择已安装脚本<select className="od-field" value={draft.task} disabled={ro}
       onChange={event=>edit('task',event.currentTarget.value)}>{session.tasks.map(task=><option key={task.value} value={task.value}>{task.label}</option>)}</select></label>
      <label className="od-form-field">关键词<input className="od-field" value={draft.query} maxLength={120} disabled={ro} onChange={event=>edit('query',event.currentTarget.value)}/></label>
      <label className="od-form-field">精确目标地址<input className="od-field" value={draft.target} maxLength={2048} disabled={ro} onChange={event=>edit('target',event.currentTarget.value)}/></label>
      <label className="od-form-field">参数 JSON<textarea className="od-field" value={draft.args} maxLength={2048} rows={4} disabled={ro} onChange={event=>edit('args',event.currentTarget.value)}/></label>
      <Button disabled={ro} onClick={event=>void command('fields',event.nativeEvent,
       {task:draft.task,query:draft.query,target:draft.target,args:draft.args})}>应用输入 / 读取所选脚本</Button>
     </>;})()}
     <div className="od-toolbar" style={wrapRow}>{['prepare','adopt','approve-once','preapprove'].map(action)}</div>
    </div>
   </Flat>}
  </>}
 </section>;
}
