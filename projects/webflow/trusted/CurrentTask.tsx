import * as React from 'react';
import {Button} from '../../../src/ui/react/components/ui/button.tsx';
import {autoParameterOptions} from '../src/authorization-policy.js';
import {isWebFlowV2DraftOnceScope} from '../../../src/native-agent/webflow-v2-entry.js';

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
  const unsubscribe=controller?.subscribeBridgeContext?.(invalidate);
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
   if(valid())setSnapshot(current=>({controller,view:current.view?.history?.length?{history:current.view.history,work:{state:'unknown',reason:'读取失败，请核对原请求记录'}}:null,error:String(ex?.message||ex),busy:false,polling:false,revision:current.revision+1}));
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
  let ticket;
  try{
   const next=await state.execute(()=>{
    ticket=++commandSequence.current;lock.current=true;
    setWorking(action);setCommandError('');
    return controller.controlBridge({source,requestId,action,
     ...(action==='approve-range'?{pendingAuto:view.session.pendingAuto}:{}),
     ...(action==='approve-draft-once'?{cardRevision}:{}),
     ...(parameterPolicy?{parameterPolicy}:{}),...(fields?{fields}:{})},event);
   },true,{action,requestId,identity:JSON.stringify([source,requestId])});
   if(next&&ticket!==undefined&&ticket===commandSequence.current&&action==='approve-range')onAuthorizationChange?.();
  }finally{if(ticket!==undefined&&ticket===commandSequence.current){setWorking('');lock.current=false;}}
 };
 const showBackgroundRun=async(row,event)=>{
  if(event?.isTrusted!==true||!controller?.activateBackgroundRun||!view?.source||viewingRun)return;
  if(row?.receipt?.execution!=='running'||row.status!=='consumed'||!row.receipt.runId||
    row.source?.tabId!==view.source.tabId||row.source.documentId!==view.source.documentId||
    row.source.url!==view.source.url)return;
  setViewingRun(row.requestId);setCommandError('');
  try{await controller.activateBackgroundRun({source:view.source,requestId:row.requestId,
    runId:row.receipt.runId},event);}
  catch(error){setCommandError(error?.message||'原执行页切换结果未知；不会重试激活。');}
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
  row.source?.tabId===view.source?.tabId&&row.source?.documentId===view.source?.documentId&&
  row.source?.url===view.source?.url);
 const waiting=view?.listener?.state==='ready'&&view?.work?.state==='idle'&&!error;
 const noSessionTitle=view?.work?.state==='running'?'任务执行中，请核对原请求':
  waiting?'等待 ChatGPT 新任务':'任务状态未确认';
 const v2Pending=session?.pendingAuto?.protocol==='webflow.task.intent.v2';
 const draftOncePending=v2Pending&&isWebFlowV2DraftOnceScope(session.pendingAuto.scope);
 const originalRow=view?.history?.find(row=>row.requestId===session?.requestId&&
  row.source?.tabId===view.source?.tabId&&row.source?.documentId===view.source?.documentId&&row.source?.url===view.source?.url);
 const draftOnceReview=draftOncePending?originalRow?.draftOnceReview:null;
 const draftOnceAvailable=draftOnceReview&&draftOnceReview.candidateId===session.pendingAuto.candidate?.candidateId&&
  Date.now()<draftOnceReview.expiresAt;
 const chatgptPending=session?.pendingAuto?.scope?.taskId==='chatgpt.conversation.create';
 const chatgptNoReturnPending=chatgptPending&&session.pendingAuto.scope.returnMode==='none';
 const chatgptReturnDraftPending=chatgptPending&&session.pendingAuto.scope.returnMode==='draft';
 const chatgptSendPending=chatgptPending&&!chatgptNoReturnPending&&!chatgptReturnDraftPending&&['0.2.0','0.2.1','0.2.2'].includes(session.pendingAuto.scope.installation?.version??'')&&
  session.pendingAuto.scope.args?.send===true;
 const chatgptDraftPending=chatgptPending&&!chatgptNoReturnPending&&!chatgptReturnDraftPending&&!chatgptSendPending;
 const v2ApprovalEffect=chatgptNoReturnPending?(session.pendingAuto.scope.args.send?'B 发送，A 不回填':'B 拟稿，A 不回填'):
  chatgptReturnDraftPending?'B 发送，A 仅拟稿':chatgptSendPending?'B 发送，A 回传':chatgptDraftPending?'仅拟稿':'执行本次任务';
 const options=!v2Pending&&session?.pendingAuto&&autoParameterOptions(tasks.find(task=>task.taskId===session.pendingAuto.scope?.taskId));
 const executionLabel={'prepared-account-unverified':'原 B 草稿已保留 · 账号待核验，尚未发送','not-started':'尚未执行',validating:'核验中',preparing:'准备中',starting:'正在启动',completed:'已完成',running:'执行中',stopping:'正在停止',failed:'执行失败',stopped:'已停止',paused_unknown:'已暂停，结果未知（UNKNOWN），请核对原请求',unknown:'结果未知（UNKNOWN），请核对原请求'};
 let currentStatus=session?.status;
 if(receipt&&!unstarted){
  currentStatus=executionLabel[execution]||'任务状态未知（UNKNOWN），请核对原请求';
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
   <p style={{overflowWrap:'anywhere'}}>查询范围：{view.historyRead.url}</p>
  </div>}
  {view?.history?.length>0&&<details data-webflow-original-records className="od-disclosure od-disclosure--flat">
   <summary>后台原请求与对账（{view.history.length}）</summary>
   <p className="od-note">以下是原请求的持久记录。未知表示执行或回传尚未确认；刷新只查询，不会重跑或补发。独立不回填任务已提交后不依赖 A 回填；浏览器重启不保证继续运行。</p>
   <p className="od-note">状态未知时可先关闭自动运行或撤销该任务批准，再核对原 Run / Result 与目标网站的实际结果；不要重复发送旧指令。</p>
   {view.history.map(row=><div key={row.requestId} className="od-stack">
    <p className="od-note">{row.scope.taskId} · {new Date(row.createdAt).toLocaleString()} ·
     {row.pendingAuto&&row.status==='prepared'&&row.receipt.execution==='not-started'?'未批准 · 尚未执行':executionLabel[row.receipt.execution]||'结果未知，请核对原记录'} ·
     {row.receipt.delivery==='not-required'?'不需要回填':row.receipt.delivery==='drafted'?'原聊天草稿已填写 · 未发送':row.receipt.delivery==='confirmed'?'原聊天交付已确认':row.receipt.delivery==='unknown'?'回传未知，禁止补发':row.receipt.delivery==='refused'?'回传被拒绝，未发送':row.receipt.delivery==='not-sent'?'尚未发送':'尚未确认交付'}</p>
    {row.receipt.preparedB&&<div data-webflow-prepared-b-review className="od-surface od-surface--padded od-stack">
     <strong>唯一 B · 未发送草稿（可信只读审阅）</strong>
     {row.receipt.preparedB.state==='document-checked'?<>
      <p className="od-note">原 PREPARE Run 与保留的 B 标签页、文档及权限已在本次查询时重新核对。下方是冻结的任务原文及 SHA，并非当前输入框的二次读回；B 尚无真实 /c/ 会话链接。</p>
      <p className="od-note">ChatGPT 账号/Profile、B 当前草稿及独立 APPROVE_SEND 仍未核验；不可发送，也不可将旧草稿重新创建为另一个 B。</p>
      <pre className="od-result" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(row.receipt.preparedB,null,2)}</pre>
     </>:<p role="status" className="od-note">原 B 文档、安装或持久证明不再满足只读核查条件。保留原 PREPARE Result，不自动重建、不批准、不发送；请核对原请求。</p>}
    </div>}
    <pre className="od-result" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(row,null,2)}</pre>
   </div>)}
  </details>}
  {!session?<div className="od-surface od-surface--padded od-stack" role="status">
   <strong>{noSessionTitle}</strong>
   {waiting?<p className="od-note">先在“使用说明”完成一次 ChatGPT 能力接入，再核对任务批准并开启自动运行。之后在该项目正常发送需求；本条是否执行、进度和结果将在这里显示。</p>:<p className="od-note">请先核对独立的监听状态和原请求记录；监听不可用不代表任务未执行。未知结果不会自动重放或补发。</p>}
  </div>:<>
   <div className="od-surface od-surface--padded od-stack" style={{gap:'var(--space-3)'}}>
    <div className="od-form-field">
     <strong className="od-field-label">原对话</strong>
     <p className="od-note" style={{overflowWrap:'anywhere',margin:0}}>{session.url}</p>
    </div>
    <p data-webflow-current-status tabIndex={-1} role="status" className={session.error?'od-field-error':'od-body'}
     style={{whiteSpace:'pre-wrap',margin:0,lineHeight:1.65}}>{currentStatus}</p>
    {backgroundRun&&controller?.activateBackgroundRun&&<Button variant="secondary"
     data-webflow-action="activate-background-run" disabled={Boolean(viewingRun)}
     onClick={event=>void showBackgroundRun(backgroundRun,event.nativeEvent)}>
     {viewingRun===backgroundRun.requestId?'核对执行页…':'前台显示本次任务页面'}
    </Button>}
   </div>
   {session.selection&&<p className="od-body" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{session.selection}</p>}
   {pendingReview&&<div className="od-surface od-surface--padded od-stack" aria-label="任务范围审核">
    <strong>待批准 · 尚未执行</strong>
    <p className="od-note">{draftOncePending?'B 只拟稿，不发送。A 不回填。批准只用于这条请求。':v2Pending?
     '持续批准会执行本次任务并保存授权。后续任务的站点、安装版本及参数均匹配时会自动运行。范围改变或撤销后需要重新审阅。':
     options?'现有授权仅限固定输入或尚未批准此任务。可一次允许更换关键词，以后同范围自动执行。':
     '本任务的目标、参数或安装版本尚未获准。请审阅后执行。'}</p>
    <p className="od-body" style={{overflowWrap:'anywhere'}}>目标：{session.pendingAuto.scope.targetUrl}</p>
    {chatgptNoReturnPending&&!draftOncePending&&<p className="od-note" role="note">本次仅在新对话 B {session.pendingAuto.scope.args.send?'填写并发送任务一次':'准备未发送草稿'}。结果由原 Run/Result 保留，不填写、不发送原对话 A。</p>}
     {chatgptReturnDraftPending&&<p className="od-note" role="note">批准 B 单次发送。完整结果持久化后仅填写原 A 空闲输入框，不发送；人工草稿、附件、输入法或其他写入占用均禁止覆盖。未知不重填。</p>}
     {chatgptSendPending&&<p className="od-note" role="note">本次固定配方：调用已安装的 ChatGPT {session.pendingAuto.scope.installation?.version}，在独立新对话 B 填入下方精确提示词并发送一次；核验完整回复与原 Run/Result 后，将结果向原对话 A 自动发送一次。A 不会被导航覆盖；结果未知只查询原记录，不重建 B、不补发 A。批准同时包含这两次发送，变更输入或安装身份须重新审核。</p>}
    {chatgptDraftPending&&<p className="od-note" role="note">当前仅准备未发送草稿。0.3.0 执行 PREPARE；0.2.0 的 send:false 不发送。原 B 会保留，但没有真实 /c/ 会话链接，也不能认定完成回传。</p>}
    {options&&<p className="od-note">{options.description}目标、任务版本或权限变化后仍需审核。</p>}
    {draftOncePending?draftOnceAvailable?<>
     <p className="od-note">本次审阅截止 {new Date(draftOnceReview.expiresAt).toLocaleString()}。批准后最多 120 秒内启动。</p>
     <details className="od-disclosure od-disclosure--flat"><summary>查看本次拟稿</summary>
      <pre className="od-result" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{draftOnceReview.prompt}</pre>
     </details>
    </>:<p role="status" className="od-note">本次审阅不可用，请查询原请求。</p>:<>
     <strong className="od-field-label">本次输入</strong>
     <pre className="od-result" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(session.pendingAuto.scope.args,null,2)}</pre>
    </>}
    {options&&<Button variant="primary" disabled={Boolean(working)} onClick={event=>void command('approve-range',event.nativeEvent,undefined,
     {mode:'schema',variableKeys:options.variableKeys})}>允许更换关键词并执行</Button>}
    {(!draftOncePending||draftOnceAvailable)&&<details className="od-disclosure od-disclosure--flat"><summary>来源与安装身份</summary>
    <pre className="od-result" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify({
     candidate:draftOncePending?session.pendingAuto.candidate?.candidateId:session.pendingAuto.candidate,source:view.source,
     ...session.pendingAuto.scope,...(draftOncePending?{args:undefined}:{})},null,2)}</pre>
    </details>}
    {draftOncePending?<div className="od-toolbar" style={{flexWrap:'wrap'}}>
     <Button variant="primary" disabled={Boolean(working)||!draftOnceAvailable}
      onClick={event=>void command('approve-draft-once',event.nativeEvent,undefined,undefined,draftOnceReview?.cardRevision)}>仅本次拟稿</Button>
     <Button disabled={!session.actions?.cancel||working==='cancel'} onClick={event=>void command('cancel',event.nativeEvent)}>拒绝本次</Button>
    </div>:options?<details className="od-disclosure od-disclosure--flat"><summary>高级：仅允许此关键词</summary>
     <p className="od-note">仅保存这组固定输入，并替换旧授权；下次换关键词仍需批准。</p>
     <Button disabled={Boolean(working)} onClick={event=>void command('approve-range',event.nativeEvent)}>批准此精确范围并执行</Button>
    </details>:<Button variant="primary" disabled={Boolean(working)} onClick={event=>void command('approve-range',event.nativeEvent)}>
     {v2Pending?`持续批准 · ${v2ApprovalEffect}`:
      chatgptSendPending?'批准 B 单次发送与原 A 单次回传':chatgptDraftPending?'批准此草稿范围':'批准此精确范围并执行'}
    </Button>}
   </div>}
   {(session.actions?.cancel||session.actions?.run||session.actions?.view)&&<div className="od-toolbar" style={{flexWrap:'wrap'}}>
    {session.actions?.cancel&&!(pendingReview&&draftOncePending)&&action('cancel')}{session.actions?.run&&action('run')}{session.actions?.view&&action('view')}</div>}
   {session.viewStatus&&<p role="status" className="od-note">{session.viewStatus}</p>}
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
    {receipt.value&&<details className="od-disclosure od-disclosure--flat"><summary>查看完整结果（原始数据）</summary>
     <pre className="od-result" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:300,overflow:'auto'}}>{JSON.stringify(receipt.value,null,2)}</pre></details>}
   </div>}
   {session.requestId&&<details className="od-disclosure od-disclosure--flat"><summary>本次身份</summary>
    <pre className="od-result" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify({candidateId:receipt?.candidateId??session.candidateId,
     requestId:session.requestId,runId,resultId},null,2)}</pre></details>}
   <details className="od-disclosure od-disclosure--flat"><summary>手动与一次批准</summary>
    <div className="od-stack">
     <p className="od-field-help">已批准的自动任务无需操作本区。建立请求只填入空草稿，仍需在 ChatGPT 亲自发送；未知结果仅查询或停止原请求。</p>
     {draft&&<>
      <label className="od-form-field">选择已安装脚本<select className="od-field" value={draft.task} disabled={session.fields.disabled||Boolean(working)}
       onChange={event=>edit('task',event.currentTarget.value)}>{session.tasks.map(task=><option key={task.value} value={task.value}>{task.label}</option>)}</select></label>
      <label className="od-form-field">关键词<input className="od-field" value={draft.query} maxLength={120} disabled={session.fields.disabled||Boolean(working)} onChange={event=>edit('query',event.currentTarget.value)}/></label>
      <label className="od-form-field">精确目标地址<input className="od-field" value={draft.target} maxLength={2048} disabled={session.fields.disabled||Boolean(working)} onChange={event=>edit('target',event.currentTarget.value)}/></label>
      <label className="od-form-field">参数 JSON<textarea className="od-field" value={draft.args} maxLength={2048} rows={4} disabled={session.fields.disabled||Boolean(working)} onChange={event=>edit('args',event.currentTarget.value)}/></label>
      <Button disabled={session.fields.disabled||Boolean(working)} onClick={event=>void command('fields',event.nativeEvent,
       {task:draft.task,query:draft.query,target:draft.target,args:draft.args})}>应用输入 / 读取所选脚本</Button>
     </>}
     <div className="od-toolbar" style={{flexWrap:'wrap'}}>{['prepare','adopt','approve-once','preapprove'].map(action)}</div>
    </div>
   </details>
  </>}
 </section>;
}
