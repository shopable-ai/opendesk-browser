import {CONTROLLER_SOURCE_LIMIT,TASK_PACKAGE_LIMIT} from '../platform/source-budgets.js';
import {createMyWorkbenchView} from './my-workbench-view.js';
import {APP_DOCUMENT_PATH,SIDEPANEL_DOCUMENT_PATH} from '../tool-document-url.js';
import {patchDeveloperField,developerAction} from './develop-view.js';
import {permissionPattern} from '../environment.js';
import {createChromePermissionConsent,requireChromePermissions} from '../platform/chrome/permission-gate.js';
import {decodeValue} from '../platform/page-port/codec.js';
import {createTaskPackage, validateTaskParams, validateManifestTaskParams, requireLegacyTaskParams, TASK_PACKAGE_FORMAT} from '../platform/tasks/contract.js';
import {digest, digestUtf8} from '../platform/protocol.js';
import {PROGRAM_DRAFT_FORMAT, PROGRAM_DRAFT_V2_FORMAT, PROGRAM_DRAFT_INPUT_LIMIT, PROGRAM_DRAFT_LIMIT, validateProgramDraft} from './program-source.js';
import {formatTaskValue, presentTaskValue, formatTaskError, formatTaskRunTechnical,
  unresolvedTaskRunMessage} from './task-run-diagnostics.js';
import {formatRunValue} from './run-value-format.js';
import {matchTaskReviewHandoff,taskReviewHandoffKey} from './workflow/task-review-handoff.js';
import {sameTaskPin} from '../platform/tasks/delegation-contract.js';
import {TOOL_UI_CONFIRM_TIMEOUT_MS} from '../sidebar-tools/ui-confirm.js';

const states={candidate:'待验证',verified:'本机验证通过',available:'本地可用'};
const validTaskId=value=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,59}$/.test(value);
const builtinRelease=row=>row?.verification?.kind==='builtin-release';
const candidateState=row=>row.runtimeCurrent===false?'运行时已更新，待重新验证':
  builtinRelease(row)?'内置发行 · '+(row.stage==='available'?'可安装':states[row.stage]||row.stage):states[row.stage]||row.stage;
const terminal=new Set(['completed','failed','stopped','interrupted']);
const runStateNames={preparing:'正在准备',running:'运行中',stopping:'正在停止',settling:'保存结果中',completed:'成功',failed:'失败',stopped:'已停止',interrupted:'已中断',paused_unknown:'状态待确认'};
const textValue=formatTaskValue;
const manualRevisionMessage='任务版本或安装授权已变化，本次未开始运行。请重新打开「参数与运行」，核对后再运行。';
const changedTarget='原标签页已变化。请重新打开「参数与运行」，核对参数后再运行。';
const numericParam=rule=>rule.type==='integer'||rule.type==='number';
const v2Widget=rule=>rule.type==='array'?'multi-checkbox':rule.enum?'select':rule.format==='date'?'date':
  rule.format==='uri'?'url':rule.pattern?'time':rule.type==='boolean'?'checkbox':numericParam(rule)?'number':'text';
const fixedParam=rule=>Object.hasOwn(rule,'const')||rule.enum?.length===1;
const numericDraft=/^[+-]?(?:\d+|\d*\.\d+)(?:[eE][+-]?\d+)?$/;
const v2ParamMessages={
  'Missing required parameter':'请填写必填参数。',
  'Wrong value type':'参数类型不正确。',
  'Invalid string length':'文本长度超出允许范围。',
  'Invalid calendar date':'请输入有效日期。',
  'Invalid HH:mm time':'请输入 HH:mm 格式的时刻。',
  'Expected absolute HTTP(S) URL without credentials':'请输入不含账号或密码的完整 HTTP(S) 网址。',
  'Invalid HTTP(S) scheme':'请输入 HTTP(S) 网址。',
  'Outside numeric bounds':'数值超出允许范围。',
  'Off numeric step grid':'数值不符合声明的步长。',
  'Wrong fixed value':'请选择声明的固定值。',
  'Unknown choice':'请选择已声明的选项。',
  'Invalid array size':'勾选数量超出允许范围。',
  'Invalid or duplicate array choice':'选项重复、无效或数量不足。',
  'Expected closed object':'请输入 JSON 对象。',
  'Unexpected or missing fields':'只接受脚本声明的参数。',
  'JSON exceeds byte budget':'参数 JSON 超过 65536 字节。',
};
function parseV2ParamsJSON(source){
  if(new TextEncoder().encode(source).byteLength>65536)
    throw {code:'E_PARAMS',message:'参数 JSON 超过 65536 字节。'};
  let params;
  try{params=JSON.parse(source);}
  catch{throw {code:'E_PARAMS',message:'参数 JSON 格式无效，请检查括号、引号和逗号。'};}
  // Scan complete JSON string tokens so escaped aliases count as the same key.
  const keys=new Set();
  let depth=0;
  for(const [,key,open,close] of source.matchAll(/("(?:[^"\\]|\\[\s\S])*")\s*:|"(?:[^"\\]|\\[\s\S])*"|([\[{])|([\]}])/g)){
    if(open&&++depth>2)throw {code:'E_PARAMS',message:'参数 JSON 只支持一层数组。'};
    if(close)depth--;
    if(key&&depth===1){
      const name=JSON.parse(key);
      if(keys.has(name))throw {code:'E_PARAMS',message:'参数 JSON 包含重复字段。'};
      keys.add(name);
    }
  }
  return params;
}
const sameCurrentTarget=(a,b)=>a?.status==='available'&&b?.status==='available'&&
  ['windowId','tabId','frameId','documentId','url','origin'].every(key=>a[key]===b[key]);
const usesCompactParams=(v2Params,manifest)=>!v2Params&&Boolean(manifest?.paramsSchema?.properties?.showExecutionTab&&
  Array.isArray(manifest?.paramsSchema?.required)&&manifest.paramsSchema.required.length);

export function createTaskWorkbench({client,host,currentPageTarget,api=globalThis.chrome,
  document:doc=globalThis.document,importDraft,executionSource,debugEnabled=false,
  isAppDebugAllowed=()=>false,onNavigate,onTabSelected,onTaskInstalled,notify,
  reactNavigation=null,developerView=null,myView=createMyWorkbenchView({document:doc}),localCatalog=false,
  observeManualAttempt=null,isPresentationActive=()=>true}) {
  const get=id=>doc.getElementById(id),ui=id=>myView.field(id);
  // A React Side Panel has no standalone catalog controls. Its installed
  // task snapshot must still load without binding that separate DOM surface.
  const catalogList=ui('task-catalog-list');
  const developer=id=>developerView?.fields[id]??get(id);
  const editorSource=executionSource || (() => developer('script-source').value);
  let disposed=false, working=false, running=false, activeRunId=null, catalog=[], installed=[], renderKey=null;
  let taskRunControl=null;
  let taskRunSlotUnavailable=false;
  let taskRunSequence=0;
  let toolActive=false, toolsViewListener=null, workflowRunId=null, workflowClaimPending=false;
  let agentStopRequested=false,agentStartSubmitted=false;
  let scheduledSurfaceActive=false, scheduledRunId=null;
  let catalogSequence=0, catalogSelectionEpoch=0, historySequence=0, currentPage=currentPageTarget?.snapshot;
  let permissionSequence=0,candidatePermission=null;
  const permissionRequest=row=>({origins:row.manifest.siteOrigins.map(origin=>permissionPattern(origin))});
  const permissionConsent=createChromePermissionConsent({api,onChange(){candidatePermission=null;void prepareCandidatePermission(candidate());}});
  async function prepareCandidatePermission(row){
    const sequence=++permissionSequence;candidatePermission=null;update();
    if(!row||disposed)return;
    try{
      const state=await permissionConsent.prepare(permissionRequest(row));
      if(disposed||sequence!==permissionSequence||candidate()?.manifestHash!==row.manifestHash)return;
      candidatePermission={manifestHash:row.manifestHash,state};update();
    }catch(error){if(!disposed&&sequence===permissionSequence)fail(error);}
  }
  function addedTaskSites(row){
    const previous=installed.find(value=>value.taskId===row?.taskId);
    const manifest=previous&&catalog.find(value=>value.taskId===previous.taskId&&value.version===previous.version)?.manifest;
    return previous&&row?row.manifest.siteOrigins.filter(origin=>!manifest?.siteOrigins.includes(origin)):[];
  }
  let latestResultDisplay=null;
  let catalogSurface=false, catalogQuery='', catalogFilter='all', catalogInitialization=null,localView='tasks';
  let localQuery='', taskManagementMode=false, pendingTaskUninstall=null,taskUninstallTimer=null;
  const unknownUninstalls=new Map();
  const parameterDrafts=new Map();
  let sharedPreparation=null,sheetAuthorization=null,sheetBusy=false,sheetSequence=0,inspectionSequence=0;
  let outcomeAcknowledgment=null;
  let sheetPageRequest=null,pageDiscovery=null;
  const dismissedPageRequests=new Set();
  const taskIdentity=row=>{
    const info=candidateFor(row);
    return {...Object.fromEntries(['taskId','version','manifestHash','installationId','generation'].map(key=>[key,row?.[key]])),
      contentHash:info?.verification?.sourceHash||info?.manifest?.program?.sourceHash||row?.contentHash};
  };
  const sameInstallation=(a,b)=>sameTaskPin(a,b)&&a?.installationId===b?.installationId&&a?.generation===b?.generation;
  let sheetValidation=null,parameterFailure=null;
  function sheetStatus(status,phase){
    const fields=['task-params-json',...(myView.data.taskParams||[]).map(({name})=>'task-param-'+name)]
      .filter(id=>status&&ui(id).error?.endsWith(status));
    sheetValidation=fields.length?{status,fields}:null;
    if(myView.data.taskRunSheet)myView.data.taskRunSheet={...myView.data.taskRunSheet,status,
      ...(phase?{phase}:{}),busy:sheetBusy};
    ui('task-status').text=status;syncParamsReset();myView.publish();
  }
  function selectSheetTask(taskId){
    if(!installed.some(row=>row.taskId===taskId))throw {code:'E_PERMISSION',message:'任务未安装'};
    ui('task-installed-list').value=taskId;renderInstalledSelection();
  }
  function showPreparation(preparation,snapshot,settled=false){
    sharedPreparation=preparation.state==='cancelled'||settled===true?null:preparation;
    if(!preparation.task){sheetStatus('原准备已取消，尚未提交的操作不会执行。','cancelled');return;}
    const row=installed.find(row=>sameInstallation(taskIdentity(row),preparation.task));
    const info=row&&candidateFor(row),schema=info?.manifest.paramsSchema;
    const pageRequest=preparation.pageRequestId&&sheetPageRequest?.requestId===preparation.pageRequestId?sheetPageRequest:null;
    const supportedSchema=info&&([undefined,1].includes(info.manifest.paramsSchemaVersion)&&info.manifest.paramsUi===undefined||info.manifest.paramsSchemaVersion===2);
    const recoveryOnly=!row||!row.enabled||!schema||!supportedSchema||Boolean(preparation.pageRequestId&&pageRequest?.approvalAllowed!==true);
    const v2Params=info?.manifest.paramsSchemaVersion===2;
    if(row)selectSheetTask(row.taskId);
    if(schema&&supportedSchema){
      if(v2Params){
        for(const field of myView.data.taskParams||[]){
          setV2Field(field,Object.hasOwn(preparation.params,field.name),preparation.params[field.name]);
        }
      }else{
        // A native single-line Input cannot display line breaks from saved runs.
        // Keep the original params in the existing JSON editor when recovering.
        const hasMultiline=Object.entries(schema.properties).some(([name,rule])=>
          rule.type==='string'&&!rule.enum&&typeof preparation.params[name]==='string'&&
          /[\r\n]/u.test(preparation.params[name]));
        if(hasMultiline)myView.data.taskParamsMode='json';
        for(const [name,rule]of Object.entries(schema.properties)){
          const control=ui('task-param-'+name),value=preparation.params[name];
          control.omitted=!Object.hasOwn(preparation.params,name);
          if(rule.type==='boolean'&&!rule.enum)control.checked=value===true;
          else control.value=control.omitted?'':String(value);
        }
      }
      ui('task-params-json').value=JSON.stringify(preparation.params,null,2);persistParams();
    }
    myView.project('taskRunSheet',{identity:{...preparation.task},title:info?.manifest.title||preparation.task.taskId,
      source:preparation.pageRequestId?'page':'tool',target:preparation.target,recoveryOnly,v2Params,originalParams:preparation.params,
      ...(preparation.pageRequestId?{pageRequestId:preparation.pageRequestId,pageBinding:pageRequest?.pageBinding,
        reprepareAllowed:pageRequest?.reprepareAllowed===true,paramsLocked:true}:{}),
      phase:preparation.state==='cancelled'?'cancelled':settled===true?'settled':preparation.state==='prepared'?'prepared':preparation.state==='unknown'?'unknown':'submitted',
      preparationId:preparation.preparationId,status:preparation.state==='cancelled'
        ?'原准备已取消；请关闭后打开新配置。'
        :settled===true?'原运行已结算并释放资源；'+(snapshot?.results?.some(result=>result.runId===snapshot.run?.runId&&result.resultId===snapshot.run?.resultId&&result.outcome)?'结果以持久回执为准。':'结果当前不可见。')+'请关闭后打开新配置。'
        :recoveryOnly?preparation.pageRequestId?'来源网页或任务授权已失效；原请求只读，不能再次执行。':'原安装已不可用；原参数只读，仅可查询或取消原请求，不能执行。'
        :preparation.state==='prepared'?'参数和网页身份已持久保存并读回，尚未提交网页执行。'
        :'已恢复原请求，只能查询或停止；不会自动重新运行。',busy:false,
      ...(snapshot?{snapshot,resultText:preparationResultText(snapshot)}:{})});
    syncParamsReset();
  }
  function preparationResultText(snapshot){
    const outcome=snapshot.results?.find(result=>result.runId===snapshot.run?.runId&&result.resultId===snapshot.run?.resultId)?.outcome;
    if(!outcome)return '';
    if(!outcome.ok)return formatTaskError(outcome.error);
    try{return formatTaskValue(decodeValue(outcome.valueWire));}
    catch{return '结果已保存，但无法安全显示；请查看原运行记录。';}
  }
  async function inspectPreparation(id,{show=false}={}){
    const sequence=sheetSequence,request=++inspectionSequence;
    const originalId=myView.data.taskRunSheet?.preparationId;
    const reply=await client.request('inspectTaskRun',id?{preparationId:id}:{});
    if(disposed)return null;
    const preparation=reply?.preparation;
    if(!preparation){
      if(!id&&sequence===sheetSequence&&request===inspectionSequence){sharedPreparation=null;syncParamsReset();}
      return null;
    }
    if(id&&preparation.preparationId!==id)return null;
    if(sequence!==sheetSequence||request!==inspectionSequence)return reply;
    sharedPreparation=preparation.state==='cancelled'||reply.settled===true?null:preparation;
    syncParamsReset();
    if(show&&myView.data.taskRunSheet&&myView.data.taskRunSheet.preparationId===originalId){
      if(preparation.pageRequestId){
        const pageReply=await client.request('readPageTaskRequest',{requestId:preparation.pageRequestId});
        if(disposed||sequence!==sheetSequence||request!==inspectionSequence)return reply;
        if(pageReply?.request?.requestId!==preparation.pageRequestId||
          pageReply.request.preparationId!==preparation.preparationId)
          throw {code:'E_OWNER',message:'原网页请求与准备身份不匹配'};
        bindPageApproval(pageReply.request);
      }
      showPreparation(preparation,reply.snapshot,reply.settled);
    }
    return reply;
  }
  function samePageRequest(a,b){
    return a?.requestId===b?.requestId&&a?.preparationId===b?.preparationId&&
      sameInstallation(a?.task,b?.task)&&
      ['params','target','pageBinding'].every(key=>JSON.stringify(a?.[key])===JSON.stringify(b?.[key]));
  }
  function bindPageApproval(request){
    sheetPageRequest=structuredClone(request);
    const expected=sheetPageRequest;
    sheetAuthorization=async()=>{
      const reply=await client.request('readPageTaskRequest',{requestId:expected.requestId});
      if(!samePageRequest(reply?.request,expected)||reply.request.approvalAllowed!==true)
        throw {code:'E_PAGE_AUTHORIZATION',message:'原网页或授权已变化；只能查询原请求，不能重新执行'};
    };
  }
  async function openPageTaskRequest(requestId){
    if(disposed||!isPresentationActive()||pendingTaskUninstall||sheetBusy||running||working||host.currentRun)return false;
    const sequence=++sheetSequence;
    await client.ready;await refresh(undefined,{skipUnchanged:true});
    const reply=await client.request('readPageTaskRequest',{requestId});
    const request=reply?.request;
    if(disposed||!isPresentationActive()||pendingTaskUninstall||sequence!==sheetSequence)return false;
    if(request?.requestId!==requestId||!request.preparationId||request.target?.mode!=='owned')
      throw {code:'E_OWNER',message:'缺少原网页任务请求'};
    const existing=await inspectPreparation(reply.preparation?.preparationId);
    if(disposed||!isPresentationActive()||pendingTaskUninstall||sequence!==sheetSequence)return false;
    if(existing?.preparation&&existing.preparation.pageRequestId!==requestId)
      throw {code:'E_TASK_BUSY',message:'已有原任务准备占用；请先核对原请求'};
    bindPageApproval(request);
    if(reply.preparation){showPreparation(reply.preparation,reply.snapshot,reply.settled);return true;}
    const row=installed.find(row=>sameInstallation(taskIdentity(row),request.task));
    const info=row&&candidateFor(row);
    if(!row?.enabled||!info||request.approvalAllowed!==true)
      throw {code:'E_PAGE_AUTHORIZATION',message:'原网页任务不可批准；请查询原请求'};
    requireLegacyTaskParams(info.manifest);
    const params=validateTaskParams(info.manifest.paramsSchema,request.params);
    selectSheetTask(row.taskId);
    // Page-supplied input is untrusted data. Review the exact persisted bytes;
    // editing a form must never silently change what the source requested.
    myView.data.taskParamsMode='json';
    ui('task-params-json').value=JSON.stringify(params,null,2);
    myView.project('taskRunSheet',{identity:{...request.task},title:info.manifest.title,source:'page',
      pageRequestId:requestId,pageBinding:request.pageBinding,preparationId:request.preparationId,
      target:{...request.target},originalParams:params,paramsLocked:true,phase:'editing',
      sites:info.manifest.siteOrigins,status:'来自已安装网页程序的请求；核对后仍需确认执行一次。'});
    syncParamsReset();
    return true;
  }
  async function refreshPageTaskRequests(){
    if(disposed||!isPresentationActive()||pendingTaskUninstall||pageDiscovery||myView.data.taskRunSheet||sheetBusy||running||working||host.currentRun||
      typeof client.subscribePageTasks!=='function')return;
    const task=(async()=>{
      const {requests}=await client.request('listPageTaskRequests',{});
      if(disposed||!isPresentationActive()||pendingTaskUninstall||myView.data.taskRunSheet||sheetBusy||running||working||host.currentRun)return;
      const source=currentPageTarget?.snapshot;
      const recoveryLocator=requests?.find(row=>sharedPreparation&&!sharedPreparation.runId&&
        row.requestId===sharedPreparation.pageRequestId&&row.preparationId===sharedPreparation.preparationId&&
        !dismissedPageRequests.has(row.requestId));
      const recovery=recoveryLocator?(await client.request('readPageTaskRequest',{requestId:recoveryLocator.requestId}))?.request:null;
      if(disposed||!isPresentationActive()||pendingTaskUninstall||myView.data.taskRunSheet||sheetBusy||running||working||host.currentRun)return;
      const request=(recovery?.reprepareAllowed===true&&recovery.requestId===recoveryLocator.requestId&&
        recovery.preparationId===recoveryLocator.preparationId?recovery:null)||requests?.find(row=>['pending-approval','prepared','source-stale'].includes(row.state)&&!dismissedPageRequests.has(row.requestId)&&
        row.pageBinding?.tabId===source?.tabId&&row.pageBinding?.url===source?.url&&
        (row.pageBinding?.documentId===source?.documentId||row.reprepareAllowed===true));
      if(request)await openPageTaskRequest(request.requestId);
    })();
    pageDiscovery=task;
    try{await task;}finally{if(pageDiscovery===task)pageDiscovery=null;}
  }
  async function openTaskRunSheet({task,binding=null,preparationId=null,assertAuthorized=async()=>{},trigger=null,target=null}){
    if(disposed||pendingTaskUninstall||sheetBusy)return false;
    const sequence=++sheetSequence;
    await client.ready;await refresh(undefined,{skipUnchanged:true});await assertAuthorized();
    const previous=await inspectPreparation(preparationId);
    await assertAuthorized();
    if(disposed||pendingTaskUninstall||sequence!==sheetSequence)return false;
    if(preparationId&&(!previous?.preparation||!sameInstallation(previous.preparation.task,task)))
      throw {code:'E_REVISION',message:'原准备不存在或任务身份不匹配；不能打开新配置'};
    if(previous?.preparation){
      const original=previous.preparation;
      // Frame instances may reopen, but the installed task and App package /
      // revocation generation must still own this preparation. Never borrow
      // a global preparation under another caller's authorization callback.
      const sameBinding=!original.binding&&!binding||Boolean(original.binding&&binding&&
        ['appId','packageHash','generation'].every(key=>original.binding[key]===binding[key])&&
        (original.binding.delegationEpoch??null)===(binding.delegationEpoch??null)&&
        sameInstallation(original.binding.task,binding.task));
      if(!sameInstallation(original.task,task)||!sameBinding||original.pageRequestId)
        throw {code:preparationId?'E_REVISION':'E_TASK_BUSY',message:'已有其他任务或应用身份的准备占用；请从原入口查询或取消，不能确认执行'};
    }
    sheetAuthorization=assertAuthorized;sheetPageRequest=null;
    if(previous?.preparation){showPreparation(previous.preparation,previous.snapshot,previous.settled);return true;}
    const resolved=await client.request('resolveInstalledTask',{taskId:task.taskId,purpose:'configure'});
    await assertAuthorized();
    if(disposed||pendingTaskUninstall||sequence!==sheetSequence)return false;
    if(!sameInstallation(resolved,task))throw {code:'E_REVISION',message:'任务安装身份已变化，请刷新脚本列表'};
    selectSheetTask(task.taskId);
    if(target!==null){
      let parsedUrl;
      try{parsedUrl=new URL(target?.url);}catch{parsedUrl=null;}
      if(target?.mode!=='owned'||typeof target.url!=='string'||
        Object.keys(target).some(key=>!['mode','url','windowId'].includes(key))||
        !parsedUrl||!['http:','https:'].includes(parsedUrl.protocol)||
        parsedUrl.username||parsedUrl.password||!parsedUrl.hostname||parsedUrl.hostname.includes('*')||
        (target.windowId!==undefined&&(!Number.isSafeInteger(target.windowId)||target.windowId<0)))
        throw {code:'E_SCHEMA',message:'独立网页目标无效'};
      if(!resolved.manifest.siteOrigins.includes(parsedUrl.origin))
        throw {code:'E_PERMISSION',message:'此任务不适用于该目标网站'};
      if(resolved.manifest.execution?.targetModes!==undefined&&!resolved.manifest.execution.targetModes.includes('owned'))
        throw {code:'E_PERMISSION',message:'该任务声明禁止独立新页运行'};
    }else if(resolved.manifest.execution?.targetModes!==undefined&&!resolved.manifest.execution.targetModes.includes('borrowed')){
      throw {code:'E_PERMISSION',message:'该任务声明必须在独立新页运行'};
    }
    myView.project('taskRunSheet',{identity:{...task},title:resolved.manifest.title,source:binding||target?'tool':'my',
      phase:'editing',binding,trigger,v2Params:resolved.manifest.paramsSchemaVersion===2,
      ...(target?{target:{...target}}:{}),sites:resolved.manifest.siteOrigins,status:''});
    syncParamsReset();
    return true;
  }
  function prepareSheet(event,expected){
    const sheet=myView.data.taskRunSheet;
    if(!event?.isTrusted||sheetBusy||!sheet||sheet.phase!=='editing'||!sameInstallation(sheet.identity,expected))return false;
    let params,target;
    try{
      const row=installedRow(),info=candidateFor(row);
      if(!sameInstallation(taskIdentity(row),expected))throw {code:'E_REVISION',message:'任务安装身份已变化'};
      params=sheet.pageRequestId
        ?validateManifestTaskParams(info.manifest,sheet.originalParams)
        :info.manifest.paramsSchemaVersion===2
          ?readV2Draft(info.manifest,myView.data.taskParamsMode)
          :paramsFromForm(info.manifest.paramsSchema);
      if(sheet.target?.mode==='owned')target={...sheet.target};
      else{
        const captured=currentPageTarget.capture();
        target={mode:'borrowed',tabId:captured.tabId,frameId:0,documentId:captured.documentId,
          expectedUrl:captured.url,expectedWindowId:captured.windowId};
      }
    }catch(error){fail(error);sheetStatus(formatTaskError(error));return false;}
    // Allocate once before the first await. Lost persistence ACKs only inspect
    // this identity; they never mint a second request or submit a Run.
    const sequence=sheetSequence;
    const preparationId=sheet.preparationId||crypto.randomUUID();
    const current=()=>!disposed&&sequence===sheetSequence&&myView.data.taskRunSheet?.preparationId===preparationId;
    myView.data.taskRunSheet={...sheet,preparationId};sheetBusy=true;
    sheetStatus('正在保存并核对；尚未执行网页操作。','preparing');
    void (async()=>{
      await sheetAuthorization?.();
      if(!current())return;
      await client.request('prepareTaskRun',{preparationId,task:expected,params,target,
        ...(sheet.binding?{binding:sheet.binding}:{}),...(sheet.pageRequestId?{pageRequestId:sheet.pageRequestId}:{})});
      if(!current())return;
      const reply=await inspectPreparation(preparationId);
      if(!reply?.preparation||reply.preparation.preparationId!==preparationId)
        throw {code:'E_OUTCOME_UNKNOWN',message:'准备记录未能可靠读回；请查询原请求'};
      if(current())showPreparation(reply.preparation,reply.snapshot,reply.settled);
    })().catch(error=>{
      if(current())sheetStatus(formatTaskError(error)+'；仅可查询或取消同一准备身份。','unknown');
    }).finally(()=>{if(current()){sheetBusy=false;
      myView.data.taskRunSheet={...myView.data.taskRunSheet,busy:false};myView.publish();}});
    return false;
  }
  let parameterDraftKey, parametersEdited=false, parameterSerial='', parameterWrites=Promise.resolve();
  function rememberParams() {
    if(!renderKey)return;
    const prior={};
    for(const {name,rule,widget} of myView.data.taskParams||[]){
      const control=ui('task-param-'+name);
      prior[name]={...(!widget&&rule.type==='boolean'&&!rule.enum?{checked:control.checked}:{value:control.value}),omitted:control.omitted===true};
    }
    prior.$editor={mode:myView.data.taskParamsMode||'form',value:ui('task-params-json').value};
    parameterDrafts.set(renderKey,prior);
  }
  function persistParams() {
    if(sheetValidation&&myView.data.taskRunSheet?.status===sheetValidation.status&&
      sheetValidation.fields.some(id=>!ui(id).error)){
      myView.data.taskRunSheet={...myView.data.taskRunSheet,status:''};sheetValidation=null;myView.publish();
    }
    parametersEdited=true;rememberParams();
    if(!parameterDraftKey)return;
    const value=[...parameterDrafts],serial=JSON.stringify(value);
    if(serial===parameterSerial)return;
    parameterSerial=serial;
    parameterWrites=parameterWrites.then(()=>api.storage.session.set({[parameterDraftKey]:value}))
      .catch(error=>console.warn('Task parameter drafts could not be retained',error));
  }
  async function restoreParams() {
    if(!api.storage?.session)return;
    await currentPageTarget?.ready;
    const app=new URL(doc.location?.href||globalThis.location?.href||api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH)).pathname===`/${APP_DOCUMENT_PATH}`;
    // Only getCurrent identifies this extension document's Tab. The page target
    // may belong to another window and must never supply a PC draft scope.
    const tab=app?await api.tabs.getCurrent():null;
    const windowId=app?tab?.windowId:currentPageTarget?.snapshot?.windowId;
    if(!Number.isSafeInteger(windowId)||(app&&!Number.isSafeInteger(tab?.id)))return;
    const key=`opendesk.sidebar.task-params.v1:${windowId}${app?`:tab:${tab.id}`:''}`;
    const saved=(await api.storage.session.get(key))[key];
    if(disposed)return;
    if(!parametersEdited&&Array.isArray(saved)&&JSON.stringify(saved).length<=100000){
      for(const entry of saved){
        if(Array.isArray(entry)&&typeof entry[0]==='string'&&entry[1]&&typeof entry[1]==='object')
          parameterDrafts.set(entry[0],entry[1]);
      }
      renderKey=null;
    }
    parameterDraftKey=key;
    if(parametersEdited)persistParams();
  }
  // A late RunHost event must update the launching task, never the newly selected one.
  const taskNotices=new Map();
  let runOwnerKey=null, runOwnerTitle='';
  const listeners=[];
  // This channel is a hint only. The recipient always re-reads the authoritative
  // Task Catalog through the existing Host Client; no task data crosses it.
  // Do not acquire a BroadcastChannel before the synchronous UI/controller
  // wiring succeeds. A failed constructor has no dispose() owner to close it.
  let updates=null;
  const announce=()=>updates?.postMessage({type:'catalog-changed'});
  const focus=(id,options)=>{
    myView.publish();queueMicrotask(()=>{if(!disposed&&isPresentationActive())get(id)?.focus?.(options);});
  };
  function registerAction(name,fn){
    const callback=myView.action(fn);myView.actions[name]=callback;
    listeners.push({remove:()=>{if(myView.actions[name]===callback)delete myView.actions[name];}});
  }
  const fail=(error,parameterError=false)=>{
    if(disposed)return;
    const message=formatTaskError(error);
    parameterFailure=parameterError?{key:renderKey,message}:null;
    ui('task-status').text=message;
    if(catalogList)ui('task-catalog-status').text=message;
    myView.publish();
  };
  function success(message,options={}) {
    if(disposed)return;
    if(notify)notify(message,{...options,type:'success'});
    else ui('task-status').text=message;
  }
  function navigate(name,{initial=false}={}) {
    // Previous Discover URLs now open the local task search in My.
    if(name==='discover')name='tasks';
    if(name==='debug'&&!debugEnabled||name==='app-debug'&&!isAppDebugAllowed())return false;
    if(!['tasks','workflow','develop','app-debug','tools','cloud','catalog','debug'].includes(name))return;
    if(localCatalog){
      if(!['tasks','develop','catalog'].includes(name))return false;
      catalogSurface=name==='catalog';localView=name;
    }
    if(name==='catalog'&&!catalogSurface) {
      // Package import and installation live only in a separate full-size
      // extension tab. Sidebar Discover is a view of installed local tasks.
    Promise.resolve().then(()=>api.tabs.create({url:api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH)})).catch(fail);
      return;
    }
    if(!localCatalog&&name!=='catalog')catalogSurface=false;
    // Ask the live tool before changing panes or destroying its editor.
    if(toolsViewListener?.((name==='tools'||name==='app-debug')&&!catalogSurface,name)===false)return false;
    if(!localCatalog&&!catalogSurface&&doc.documentElement?.dataset?.opendeskSurface==='catalog')
      delete doc.documentElement.dataset.opendeskSurface;
    if(name!=='tasks')dismissTaskUninstall();
    reactNavigation?.select(name);
    syncRunDock(name);
    if(!localCatalog&&doc.documentElement?.dataset)doc.documentElement.dataset.opendeskTab=name;
    if(name==='tasks')renderInstalledCards();
    if(name==='debug')onNavigate?.('debug');
    if(name==='cloud')onNavigate?.('cloud');
    if(!reactNavigation?.select)
      doc.querySelector?.('.workbench-nav button[aria-selected="true"]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
    // Only an accepted top-level navigation may update the Sidebar preference.
    onTabSelected?.(name,{initial});
  }
  // Keep the owning Stop control visible across Sidebar tab changes;
  // do not move or restart the run when the user enters Discover/Developer.
  function syncRunDock(view=localCatalog?localView:doc.documentElement?.dataset?.opendeskTab) {
    syncParamsReset();
    const taskOwns=Boolean(activeRunId && host.currentRun===activeRunId);
    // Task admission may claim RunHost before start() returns its exact runId.
    // That pending task is never a Developer draft with a borrowed Stop control.
    const workflowOwns=Boolean(workflowClaimPending || workflowRunId && host.currentRun===workflowRunId);
    const scheduledOwns=Boolean(scheduledRunId && host.currentRun===scheduledRunId);
    // Scheduled runs are owned by the visible plan's Stop, never the Developer draft dock.
    const draftOwns=Boolean(host.currentRun && !taskOwns && !workflowOwns && !scheduledOwns && !running);
    // Idle scheduled plans have no ordinary manual Run. If a manual Task is
    // already running, keep its original Stop control visible across views.
    // Manual Run now lives in the selected task detail. Only the owning
    // running task may reserve a persistent Stop dock, including across tabs.
    const taskHidden=catalogSurface || !taskOwns;
    const developHidden=catalogSurface || (draftOwns?false:taskOwns || workflowOwns || scheduledOwns || view!=='develop');
    const workflowHidden=catalogSurface || (workflowOwns?false:taskOwns || draftOwns || scheduledOwns || view!=='workflow');
    // The dock follows the real RunHost owner, not the selected task or visible tab.
    // On another view (or another task), expose only that owner's Stop control.
    const selected=installedRow();
    const stopOnly=taskOwns && (scheduledSurfaceActive || view!=='tasks' || toolActive || runOwnerKey!== (selected && identity(selected))) ||
      draftOwns && view!=='develop' || workflowOwns && view!=='workflow';
    ui('task-dock').hidden=taskHidden;
    ui('task-stop').attributes['aria-label']=taskOwns
      ? `停止「${runOwnerTitle || '当前任务'}」` : '停止当前任务';
    myView.project('runDock',{taskHidden,developHidden,workflowHidden,stopOnly:Boolean(stopOnly),
      // Workflow actions belong to its React page, rather than this footer.
      hidden:taskHidden&&developHidden});

  }
  function ownedRunControl() {
    const control=taskRunControl;
    if(!control)return null;
    if(control.runId)return host.currentRun===control.runId?control:null;
    return running&&control.manual?control:null;
  }
  async function stopOwnedTask(control) {
    if(disposed||ownedRunControl()!==control||control.stopPending||control.phase==='stopping')return;
    if(!control.runId){
      // The admission may already be on the wire. Remember this intent on the
      // original attempt and fence only its returned run, never whatever runs next.
      control.cancelRequested=true;
      control.phase='stopping';
      if(control.requestId)host.cancelStart?.(control.requestId);
      update();
      return;
    }
    control.stopPending=true;
    control.stopIssue='';
    update();
    try{
      const receipt=await host.stop({runId:control.runId,controller:true});
      if(ownedRunControl()===control&&receipt?.state==='stopping'&&control.phase!=='unknown')control.phase='stopping';
    }catch{
      if(ownedRunControl()===control){
        control.phase='unknown';
        control.outcomeUncertain=true;
        control.stopIssue='未能确认原任务已停止。请核对网页和运行记录，必要时只对这次运行再次请求停止。';
      }
    }finally{
      control.stopPending=false;
      if(!disposed&&taskRunControl===control)update();
    }
  }
  function catalogNotice(message='') {
    const state=catalogInitialization;
    const failure=state?.status==='failed'
      ? [state.code||'E_TASK_INITIALIZATION',state.causeCode,state.taskId,state.message].filter(Boolean).join('：') : '';
    ui('task-catalog-status').text=[message,failure].filter(Boolean).join('\n');
    myView.publish();
  }
  async function openCatalogTaskReview(taskId,version) {
    if(localCatalog){
      // Keep review inside the same scoped client and document. A new tab
      // would bind the everyday installation and its own authority.
      await refresh(version?taskId+'@'+version:undefined);
      if(disposed)return;
      if(!version)selectTaskReview(taskId);
      navigate('catalog');
      return;
    }
    const url=new URL(api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH));
    url.searchParams.set('taskReviewId',taskId);
    if(version)url.searchParams.set('taskReviewVersion',version);
    await api.tabs.create({url:url.href});
  }
  function selectTaskReview(taskId,version=null) {
    // URL data is only a selection hint. Resolve identity from the authoritative
    // catalog; no URL, source, permission or installation data is accepted.
    catalogQuery='';catalogFilter='all';
    ui('task-search').value='';
    const matches=catalog.filter(row=>row.taskId===taskId&&row.runtimeCurrent!==false&&
      (version===null||row.version===version))
      .sort((a,b)=>b.version.localeCompare(a.version,'en',{numeric:true}));
    const selected=matches.find(row=>row.stage==='available')||matches[0];
    catalogList.value=selected?identity(selected):'';
    ui('task-verify-run').value='';
    renderCatalogCards();renderCandidate();
    catalogNotice(selected
      ? `已定位 ${identity(selected)} 固定版本；请审阅来源、源码与权限后确认安装。未自动安装、启用或运行。`
      : 'E_TASK_NOT_AVAILABLE：此任务暂无可审阅候选，请导入任务包或完成内置目录初始化后重试。');
  }
  function showCatalogPage(review=null) {
    const selectionAtOpen=catalogSelectionEpoch;
    catalogSurface=true;
    if(doc.documentElement?.dataset) doc.documentElement.dataset.opendeskSurface='catalog';
    navigate('catalog');
    // Navigation is a user-facing convenience, never a Verify, Available,
    // Install or permissions grant. The original Task Catalog stays authoritative.
    void (async()=>{
      await client.ready;
      if(disposed||!catalogSurface)return;
      await refresh();
      if(disposed||!catalogSurface||catalogSelectionEpoch!==selectionAtOpen)return;
      if(review){
        const ids=review.getAll('taskReviewId'),versions=review.getAll('taskReviewVersion');
        if(ids.length===1&&validTaskId(ids[0])&&versions.length<=1)selectTaskReview(ids[0],versions[0]??null);
        else fail({code:'E_SCHEMA',message:'任务标识无效；请从目录重新选择或导入任务包'});
        return;
      }
      if(!api.storage?.session||!api.windows?.getCurrent)return;
      const windowId=(await api.windows.getCurrent())?.id;
      const key=taskReviewHandoffKey(windowId);
      if(!key)return;
      const handoff=(await api.storage.session.get(key))?.[key];
      if(!handoff)return;
      await api.storage.session.remove?.(key); // Consume once, even when stale/forged.
      if(disposed||!catalogSurface)return;
      const selected=matchTaskReviewHandoff(handoff,windowId,catalog);
      // Old persisted/default choices must not hide a fresh Workflow candidate.
      // Only an actual choice made while this review was loading takes priority.
      if(!selected || catalogSelectionEpoch!==selectionAtOpen)return;
      ui('task-catalog-list').value=selected.candidateKey;
      renderCatalogCards();renderCandidate();
      // Never carry a prior candidate's verification receipt into this version.
      ui('task-verify-run').value=selected.runId || '';
      catalogNotice(selected.runId
        ? '已根据同窗口固定版本预选候选并预填真实运行 ID；仍需亲自核对运行证据、设为可用并确认安装。'
        : '已定位候选固定版本；请先用相同源码真实运行，然后核对证据。未自动验证或安装。');
    })().catch(error=>{fail(error);console.warn('Task review shortcut unavailable; use manual catalog review',error);});
  }
  const identity=row=>`${row.taskId}@${row.version}`;
  const candidate=()=>catalogList?catalog.find(row=>identity(row)===catalogList.value):undefined;
  const installedRow=()=>installed.find(row=>row.taskId===ui('task-installed-list').value);
  const candidateFor=row=>row && catalog.find(value=>value.taskId===row.taskId&&value.version===row.version);
  function renderTaskStatus() {
    const row=installedRow(),selectedKey=row?identity(row):null;
    const otherOwner=runOwnerKey && runOwnerKey!==selectedKey && (running || (activeRunId && host.currentRun===activeRunId));
    const notice=selectedKey&&!otherOwner?taskNotices.get(selectedKey):null;
    myView.data.taskStatusResultNotice=notice?.resultRunId?notice:null;
    ui('task-status').text=otherOwner
      ? `「${runOwnerTitle}」${activeRunId && host.currentRun===activeRunId?'正在运行，底部可停止':'正在准备，暂不可启动其他任务'}`
      :notice?.message||'';
  }
  function setTaskNotice(taskKey,message,resultRunId=null) {
    if(disposed||!taskKey)return;
    taskNotices.set(taskKey,{message,resultRunId});
    renderTaskStatus();
  }
  const formatCandidate=row=>{
    if(!row)return '尚无候选任务';
    const manifest=row.manifest;
    return `${manifest.title} · v${row.version}\n${manifest.description}\n作者：${manifest.author} · 来源：${manifest.source}\n适用：${manifest.siteOrigins.join(', ')}\n权限：${manifest.permissions.join(', ')}\n最长运行：${(manifest.deadlineMs??30000)/1000} 秒\n状态：${candidateState(row)}${row.verifiedAt&&!builtinRelease(row)?' · 有本机运行验证记录':''}`;
  };
  function renderForm(row,{reset=false}={}) {
    const key=JSON.stringify(taskIdentity(installed.find(item=>item.taskId===row.taskId)||row));
    if(!reset&&renderKey===key)return;
    if(!reset)rememberParams();
    renderKey=key;
    const manifest=row.manifest,schema=manifest.paramsSchema,prior=reset?{}:parameterDrafts.get(key)||{};
    if(manifest.paramsSchemaVersion===2){
      const names=manifest.paramsUi?.order??Object.keys(schema.properties).sort();
      myView.data.taskParams=names.map(name=>{
        const rule=schema.properties[name],fields=manifest.paramsUi?.fields;
        const config=fields&&Object.hasOwn(fields,name)?fields[name]:{};
        const saved=Object.hasOwn(prior,name)?prior[name]:null;
        const field={name,rule,required:schema.required.includes(name),config,widget:config.widget??v2Widget(rule),fixed:fixedParam(rule)};
        setV2Field(field,saved?saved.omitted!==true:Object.hasOwn(rule,'default'),saved?saved.value:rule.default);
        return field;
      });
      if(!reset)myView.data.taskParamsMode=prior.$editor?.mode==='json'?'json':'form';
      ui('task-params-json').value=!reset&&typeof prior.$editor?.value==='string'?prior.$editor.value:
        JSON.stringify(Object.fromEntries(myView.data.taskParams.filter(({name})=>!ui('task-param-'+name).omitted)
          .map(({name,rule})=>[name,rule.default])),null,2);
      checkV2Draft(manifest,myView.data.taskParamsMode,myView.data.taskParamsMode==='json'&&!reset);
      myView.publish();
      return;
    }
    myView.data.taskParamsIssue='';
    const fields=Object.entries(schema.properties).map(([name,rule])=>{
      const control=ui('task-param-'+name),saved=prior[name];
      const hasDefault=Object.hasOwn(rule,'default'),required=schema.required.includes(name);
      control.error='';
      control.omitted=saved?saved.omitted===true:
        !required&&!hasDefault&&(reset||rule.type==='boolean'&&!rule.enum);
      if(rule.type==='boolean'&&!rule.enum)control.checked=saved?.checked??(rule.default===true);
      else control.value=saved?.value??(hasDefault?String(rule.default):
        rule.enum&&required?String(rule.enum[0]):'');
      return {name,rule,required};
    });
    if(!reset)myView.data.taskParamsMode=prior.$editor?.mode==='json'?'json':'form';
    // Reset both editors to the same draft, including empty required controls.
    // A generated draft can switch editors; Run still validates the schema.
    ui('task-params-json').value=reset?JSON.stringify(paramsFromForm(schema,{draft:true,mode:'form'}),null,2):
      typeof prior.$editor?.value==='string'?prior.$editor.value:'';
    ui('task-params-json').error='';
    myView.project('taskParams',fields);
  }
  function setV2Field({name,rule,fixed},present,value){
    const field=ui('task-param-'+name);
    field.omitted=!present;
    field.value=present?numericParam(rule)&&!rule.enum&&!fixed?String(value):structuredClone(value):'';
    field.error='';
  }
  function readV2Draft(manifest,mode){
    const params=mode==='json'?parseV2ParamsJSON(ui('task-params-json').value):Object.fromEntries(
      myView.data.taskParams.flatMap(({name,rule,fixed})=>{
        const field=ui('task-param-'+name);
        if(field.omitted)return [];
        const value=numericParam(rule)&&!rule.enum&&!fixed&&numericDraft.test(field.value)?Number(field.value):field.value;
        return [[name,value]];
      }));
    return validateManifestTaskParams(manifest,params);
  }
  function checkV2Draft(manifest,mode,showErrors){
    for(const {name} of myView.data.taskParams)ui('task-param-'+name).error='';
    ui('task-params-json').error='';
    myView.data.taskParamsIssue='';
    try{return readV2Draft(manifest,mode);}
    catch(error){
      const match=/^params\.([A-Za-z][A-Za-z0-9_]*)(?:\.[0-9]+|\[[0-9]+\])?: (.+)$/u.exec(error.message);
      const field=myView.data.taskParams.find(({name})=>name===match?.[1]);
      const detail=match?.[2]??error.message.replace(/^params: /u,'');
      const summary=Object.hasOwn(v2ParamMessages,detail)?v2ParamMessages[detail]:detail;
      const message=field?field.rule.title+'：'+summary:summary;
      myView.data.taskParamsIssue=message;
      if(showErrors&&mode==='json')ui('task-params-json').error=message;
      if(showErrors&&mode==='form'&&field)ui('task-param-'+field.name).error=message;
      return null;
    }
  }
  function paramsResetCandidate(){
    const sheet=myView.data.taskRunSheet,row=installedRow(),info=candidateFor(row);
    if(disposed||catalogSurface||sheetBusy||working||running||host.currentRun||taskRunSlotUnavailable||
      taskRunControl?.admissionUncertain||workflowClaimPending||sharedPreparation||pendingTaskUninstall||
      !['my','tool'].includes(sheet?.source)||sheet.phase!=='editing'||sheet.busy||sheet.paramsLocked||sheet.recoveryOnly||
      !row||info?.manifestHash!==row.manifestHash||!sameInstallation(sheet.identity,taskIdentity(row))||
      !Object.keys(info?.manifest.paramsSchema?.properties||{}).length)return null;
    return info;
  }
  function syncParamsReset(){
    const canReset=Boolean(paramsResetCandidate());
    if(myView.data.taskParamsCanReset!==canReset)myView.project('taskParamsCanReset',canReset);
  }
  function paramsFromForm(schema,{draft=false,mode=myView.data.taskParamsMode,showErrors=true}={}) {
    if(mode==='json'){
      try{return validateTaskParams(schema,JSON.parse(ui('task-params-json').value));}
      catch(error){
        const failure=error instanceof SyntaxError?{code:'E_PARAMS',message:'参数 JSON 格式无效，请检查括号、引号和逗号'}:error;
        if(showErrors)ui('task-params-json').error=formatTaskError(failure);
        throw failure;
      }
    }
    const result={};
    for(const [name,rule] of Object.entries(schema.properties)) {
      const control=ui('task-param-'+name);
      if(!control)throw {code:'E_PARAMS',message:`缺少参数输入：${name}`};
      if(control.omitted===true)continue;
      let value;
      if(rule.type==='boolean'&&!rule.enum)value=control.checked;
      else if(rule.enum&&control.value===''&&!schema.required.includes(name)&&!Object.hasOwn(rule,'default'))continue;
      else if(control.value===''&&!schema.required.includes(name)&&!Object.hasOwn(rule,'default'))continue;
      else if(rule.type==='integer'||rule.type==='number'){
        const number=control.value===''?NaN:Number(control.value);
        // An editor switch must retain unfinished numeric text. Non-finite
        // numbers would otherwise become null when serialized to JSON.
        value=draft&&(!String(control.value).trim()||!Number.isFinite(number))?control.value:number;
      }
      else value=control.value;
      if(rule.enum) {
        // Select serializes string representations; restore the declared primitive.
        const choice=rule.enum.find(item=>String(item)===String(control.value));
        if(choice!==undefined)value=choice;
      }
      result[name]=value;
    }
    if(draft)return result;
    try{return validateTaskParams(schema,result);}
    catch(error){
      if(!showErrors)throw error;
      // Use the same authoritative validator to locate the offending field;
      // presentation must not invent a second interpretation of the schema.
      for(const [name,rule]of Object.entries(schema.properties)){
        try{validateTaskParams({...schema,properties:{[name]:rule},required:schema.required.includes(name)?[name]:[]},
          Object.hasOwn(result,name)?{[name]:result[name]}:{});}
        catch(fieldError){ui('task-param-'+name).error=`${rule.title}：${formatTaskError(fieldError)}`;}
      }
      throw error;
    }
  }
  // Search never changes the selected Task, but a hidden selection must not be runnable.
  function taskMatchesView(row,info) {
    if(!row)return false;
    return !localQuery || [info?.manifest.title,info?.manifest.description,
      row.taskId,...(info?.manifest.siteOrigins||[])].join(' ').toLocaleLowerCase().includes(localQuery);
  }
  function runtimeRecovery(row,info) {
    if(!row?.enabled||!info||info.manifestHash!==row.manifestHash)return null;
    if(info.runtimeCurrent===false)return 'edit';
    if(row.runtimeCurrent===false&&info.stage==='available')return 'update';
    if(info.stage==='verified')return 'review';
    return null;
  }
  function currentTaskOrigin(){
    return currentPage?.status==='available'?new URL(currentPage.url).origin:'';
  }
  function update() {
    if(disposed)return;
    const row=installedRow(),info=candidateFor(row),selected=candidate();
    const runtimeStale=row?.runtimeCurrent===false||info?.runtimeCurrent===false;
    const available=row?.enabled && !runtimeStale && info?.stage==='available';
    const recovery=runtimeRecovery(row,info);
    myView.data.taskRuntimeRecovery=recovery;
    myView.data.taskRuntimeRecoveryDisabled=working||running||!!host.currentRun||!!sharedPreparation||sheetBusy;
    const origin=currentTaskOrigin();
    const siteAvailable=info?.manifest.siteOrigins.includes(origin)===true;
    const siteState=origin?(siteAvailable?'matched':'unmatched'):'unavailable';
    const sheet=myView.data.taskRunSheet;
    const mySheet=sheet?.source==='my'?sheet:null;
    const staleSheet=Boolean(mySheet&&(mySheet.phase==='stale'||!sameInstallation(mySheet.identity,taskIdentity(row))));
    if(staleSheet&&mySheet.phase==='editing')
      myView.data.taskRunSheet={...mySheet,phase:'stale',status:''};
    const needsNewReview=staleSheet||row&&taskNotices.get(identity(row))?.message===manualRevisionMessage;
    const ownedTarget=mySheet?.target?.mode==='owned'?mySheet.target:null;
    const frozenTarget=mySheet?.target?.mode==='current';
    let runSiteAvailable=siteAvailable&&(!frozenTarget||sameCurrentTarget(mySheet.target.page,currentPage));
    if(ownedTarget){
      runSiteAvailable=false;
      try{
        const url=new URL(ownedTarget.url);
        const authority=/^https?:\/\/([^/?#]+)/iu.exec(ownedTarget.url)?.[1];
        const explicitUrl=authority&&!authority.includes('@')&&!/[\s\u0000-\u001f\u007f\\]/u.test(ownedTarget.url);
        runSiteAvailable=['http:','https:'].includes(url.protocol)&&!url.username&&!url.password&&
          (!mySheet?.v2Params||Boolean(explicitUrl))&&
          info?.manifest.siteOrigins.includes(url.origin)===true;
      }catch{/* An invalid target cannot start a task. */}
    }
    const siteMessage=origin?(siteAvailable?'适用于当前网页':'当前网页不适用'):'当前网页不可运行';
    ui('task-current-site').text=siteMessage;
    ui('task-current-site').dataset.state=siteState;
    ui('task-current-site').title=origin || '';
    const otherPreparedTask=Boolean(sharedPreparation)&&myView.data.taskRunSheet?.source!=='tool';
    myView.data.taskParamsDisabled=working||running||!!host.currentRun||!!sharedPreparation||sheetBusy||staleSheet;
    const installation=taskIdentity(row);
    const installedHistory=myView.data.taskHistory?.filter(run=>sameInstallation(run.installation,installation));
    const latestRun=installedHistory?.[0];
    myView.data.taskSheetRecentResult=mySheet&&!staleSheet?latestRun:null;
    const localUncertainty=taskRunControl?.outcomeUncertain&&taskRunControl.runId&&
      sameInstallation(taskRunControl.installation,installation);
    const uncertainRunId=localUncertainty?taskRunControl.runId:latestRun?.outcomeUncertain?latestRun.runId:null;
    const uncertaintyRecord=uncertainRunId&&installedHistory?.find(run=>run.runId===uncertainRunId);
    const unknown=Boolean(uncertainRunId)||
      row&&sameInstallation(myView.data.taskRunSheet?.identity,taskIdentity(row))&&myView.data.taskRunSheet?.phase==='unknown';
    const control=ownedRunControl();
    const sheetControl=control?.manual&&mySheet&&sameInstallation(control.installation,mySheet.identity)?control:null;
    const admission=taskRunControl?.admissionUncertain?taskRunControl:null;
    const sheetAdmission=admission&&mySheet&&sameInstallation(admission.installation,mySheet.identity)?admission:null;
    const runHeld=Boolean(running||host.currentRun||taskRunSlotUnavailable||admission||uncertaintyRecord?.releasePending);
    myView.data.taskSheetReconcile=mySheet&&!sheetControl&&(sheetAdmission||taskRunSlotUnavailable||uncertaintyRecord?.releasePending)?{
      sheet:sheetSequence,requestId:sheetAdmission?.requestId,pending:sheetAdmission?.queryPending===true,
    }:null;
    const needsOutcomeReview=Boolean(uncertainRunId&&(!mySheet||
      outcomeAcknowledgment?.sheet!==sheetSequence||outcomeAcknowledgment?.runId!==uncertainRunId));
    myView.data.taskSheetOutcomeReview=mySheet&&!staleSheet&&uncertainRunId?{
      sheet:sheetSequence,runId:uncertainRunId,required:needsOutcomeReview,
      canConfirm:!runHeld&&uncertaintyRecord?.released===true,
      record:uncertaintyRecord?[uncertaintyRecord.state,uncertaintyRecord.text].filter(Boolean).join('\n'):
        '原运行记录尚未读回。请关闭参数，在任务详情刷新运行记录。',
    }:null;
    myView.data.taskSelection=unknown?{label:'结果未知',tone:'warning'}:
      running||host.currentRun?{label:runOwnerKey=== (row&&identity(row))?'运行中':'其他任务运行中',tone:'muted'}:
      working?{label:'处理中',tone:'muted'}:needsNewReview?{label:'需重新核对',tone:'warning'}:!row?.enabled?{label:'已停用',tone:'muted'}:
      !origin?{label:'网页不可用',tone:'warning'}:!siteAvailable?{label:'其他网站',tone:'warning'}:
      !available?{label:'暂不可运行',tone:'warning'}:otherPreparedTask?{label:'等待原任务',tone:'muted'}:
      {label:'待运行',tone:'positive'};
    ui('task-current-site').text=unknown?'先核对原运行记录':needsNewReview?'请重新打开「参数与运行」':!row?.enabled?'可在任务管理中恢复':
      !origin?'打开普通网页后再试':!siteAvailable?'适用 '+(info?.manifest.siteOrigins.join('、')||'已批准的网站'):'当前网站在任务范围内，运行时核对具体页面';
    let paramIssue=mySheet?.v2Params&&!staleSheet?myView.data.taskParamsIssue:'';
    if(mySheet&&!staleSheet&&available&&isCompactParamSheet(mySheet)){
      const jsonMode=myView.data.taskParamsMode==='json';
      const schema=info.manifest.paramsSchema;
      const requiredKeys=Array.isArray(schema?.required)?schema.required:[];
      const firstStringKey=requiredKeys.find(key=>schema?.properties?.[key]?.type==='string');
      try{
        const params=paramsFromForm(schema,{showErrors:false});
        if(firstStringKey&&typeof params[firstStringKey]==='string'&&!params[firstStringKey].trim())
          paramIssue='请填写'+(schema.properties[firstStringKey]?.title||firstStringKey)+'。';
      }catch{
        paramIssue=jsonMode?'请核对参数 JSON。':'请核对必填参数。';
      }
    }
    ui('task-run').disabled=working||runHeld||needsOutcomeReview||otherPreparedTask||staleSheet||Boolean(mySheet&&sheetBusy)||Boolean(paramIssue)||
      !available||!runSiteAvailable||!taskMatchesView(row,info);
    const runLabel=control&&'「'+control.title+'」';
    myView.data.taskSheetRunControl=sheetControl?{
      token:sheetControl.token, sheet:sheetSequence, title:sheetControl.title, pending:sheetControl.stopPending||sheetControl.phase==='stopping',
      issue:sheetControl.stopIssue||'', label:sheetControl.phase==='unknown'?'停止并收尾':sheetControl.runId?'停止任务':'取消启动',
    }:null;
    myView.data.taskRunBlockedReason=control&&(!mySheet||sheetControl)?(control.phase==='unknown'
      ?runLabel+'的运行结果待确认，执行槽还未释放。停止后仍需核对网页是否已变化。'
      :control.stopPending||control.phase==='stopping'?runLabel+'正在停止。请等待原运行收尾。'
      :control.phase==='settling'?runLabel+'正在收尾。请等待执行槽释放。'
      :control.runId?runLabel+'正在运行。':runLabel+'正在准备启动。'):
      admission?(sheetAdmission?'启动回执尚未确认。可取消原启动；如果已接纳，只会收尾原运行。':
        '「'+admission.title+'」的启动回执尚未确认。请打开该任务的「参数与运行」处理。'):
      working||mySheet&&sheetBusy?'正在处理任务，请稍候':running||host.currentRun?'已有任务正在运行。可关闭参数，到原执行入口查看或停止。':
      otherPreparedTask?'当前任务存在尚未释放的准备或执行身份，请先核对原步骤，不能从「我的」另起任务':
      staleSheet?manualRevisionMessage:
      uncertaintyRecord?.releasePending?'原运行的资源尚未确认释放。请查看原运行记录。':
      taskRunSlotUnavailable?'执行槽尚未释放。可查询最新状态，或回到原执行入口查看。':
      needsOutcomeReview?'网页操作是否生效尚未确认。请核对目标网页和原运行记录，再决定是否发起一次新的运行。':
      uncertainRunId?'已核对原运行。原网页效果仍未知；点击「运行任务」会开始一次新的运行。':
      !row?'请先选择任务':!row.enabled?'此任务已停用，请在「更多操作」中启用':
      recovery==='update'?(builtinRelease(info)?'浏览器运行环境已更新。此任务需更新安装。':'此版本已通过验证。请确认更新安装后再运行。'):
      recovery==='review'?'此版本已通过验证。请在任务目录设为可用，再确认安装。':
      recovery==='edit'?'此任务需适配当前浏览器。请先试运行原任务，再确认更新安装。':
      runtimeStale?'此任务的运行时验证已过期，请在任务目录核对固定版本。':
      !available?'此固定版本尚未设为可用，请在任务目录核查验证及发布状态':!runSiteAvailable?
      ownedTarget?'任务起始网址不可用。请在任务目录核对适用网站。':frozenTarget?changedTarget:siteMessage:
      !taskMatchesView(row,info)?'此任务不在当前搜索结果中，请重新选择':paramIssue||'';
    ui('task-stop').disabled=!activeRunId || host.currentRun!==activeRunId || Boolean(control?.stopPending||control?.phase==='stopping');
    ui('task-fork-draft').disabled=!row||working;
    ui('task-view-code').disabled=!row||!info;
    const toggleAction=ui('task-toggle'),toggleLabel=row?.enabled?'停用任务':'恢复任务';
    toggleAction.disabled=!row||working;
    toggleAction.title=toggleLabel;toggleAction.attributes['aria-label']=toggleLabel;
    toggleAction.dataset.enabled=String(row?.enabled===true);
    const uninstallUnknown=unknownUninstalls.get(row?.taskId);
    myView.data.taskUninstallUnknown=Boolean(uninstallUnknown&&sameInstallation(uninstallUnknown,taskIdentity(row)));
    ui('task-uninstall').disabled=!row||working||myView.data.taskUninstallUnknown;
    ui('task-uninstall-yes').disabled=!row||working||!pendingTaskUninstall;
    if(catalogList){
    const selectedInstallation=installed.find(item=>item.taskId===selected?.taskId);
    const changesVersion=Boolean(selectedInstallation&&selectedInstallation.version!==selected.version);
    const needsReinstall=!changesVersion&&selectedInstallation?.runtimeCurrent===false;
    ui('catalog-verification').hidden=builtinRelease(selected)&&selected.runtimeCurrent!==false;
    ui('task-verify').disabled=working||!selected||selected.stage!=='candidate'&&selected.runtimeCurrent!==false;
    ui('task-publish').disabled=working||!selected||selected.stage!=='verified'||selected.runtimeCurrent===false;
    ui('task-install').disabled=working||!selected||selected.stage!=='available'||selected.runtimeCurrent===false||
      selected.installed&&selected.enabled&&!needsReinstall||candidatePermission?.manifestHash!==selected?.manifestHash||!candidatePermission?.state;
    ui('task-install').text=changesVersion
      ?(addedTaskSites(selected).length?'确认新增权限并更新':'确认更新安装')
      :needsReinstall?'确认更新安装':selected?.installed?'已安装':'安装确定版本';
    patchDeveloperField(developerView,developer('task-create-candidate'),{disabled:working});
    }
    syncRunDock();myView.publish();
  }
  const taskSearchReturnFocus=()=>focus('task-manage-toggle',{preventScroll:true});
  function renderInstalledCards() {
    const selected=ui('task-installed-list').value;
    const selectedTask=installed.find(row=>row.taskId===selected);
    const visible=installed.filter(row=>taskMatchesView(row,candidateFor(row)));
    ui('local-discover-count').text=`显示 ${visible.length} 个任务 · 共安装 ${installed.length} 个`;
    const emptyText=!installed.length?'暂无任务。点击上方「添加」导入本地任务。'
      :'没有匹配的任务。试试其他关键词或清空搜索。';
    myView.project('taskRows',{rows:visible.map(row=>{
      const info=candidateFor(row);
      return {taskId:row.taskId,version:row.version,enabled:row.enabled===true,
        title:info?.manifest.title||row.taskId,description:info?.manifest.description||'已安装任务',
        siteLabel:String(info?.manifest.siteOrigins?.[0]||'网站待核对').replace(/^https?:\/\//u,'').replace(/\/.*$/u,''),
        parameterCount:Object.keys(info?.manifest.paramsSchema?.properties||{}).length};
    }),selectedId:selected,identity:selectedTask?Object.fromEntries(
      ['taskId','version','manifestHash','generation','installationId'].map(key=>[key,selectedTask[key]])):null,
      emptyText,manageMode:taskManagementMode,onManage:openTaskManagement,
      onSelect:taskId=>{
        if(disposed||!installed.some(row=>row.taskId===taskId))return;
        ui('task-installed-list').value=taskId;renderInstalledSelection();
      }});
  }
  function openTaskManagement(taskId) {
    if(disposed||!installed.some(row=>row.taskId===taskId))return;
    if(ui('task-installed-list').value!==taskId) {
      ui('task-installed-list').value=taskId;renderInstalledSelection();
    }
    ui('task-tools').open=true;
    renderInstalledCards();
  }
  function setTaskManagementMode(open) {
    taskManagementMode=Boolean(open);
    ui('task-manage-toggle').attributes['aria-pressed']=String(taskManagementMode);
    // Search belongs to the existing management context, not a fifth header action.
    ui('task-search-panel').hidden=!taskManagementMode||!installed.length;
    if(taskManagementMode){
      ui('task-tools').open=true;
      if(!installedRow()&&installed[0]){
        ui('task-installed-list').value=installed[0].taskId;
        renderInstalledSelection();
      }
    }else{
      // Never strand a task behind a search when management closes.
      localQuery='';ui('local-discover-search').value='';
      dismissTaskUninstall();
      ui('task-tools').open=false;
    }
    renderInstalledCards();update();
  }
  function dismissTaskUninstall() {
    clearTimeout(taskUninstallTimer);taskUninstallTimer=null;
    pendingTaskUninstall=null;
    ui('task-uninstall-confirm').hidden=true;
    myView.project('taskUninstallReview',null);
  }
  function renderInstalled() {
    ui('task-installed-count').text=installed.length+' 个';
    ui('task-manage-toggle').disabled=installed.length===0;
    ui('task-search-panel').hidden=!taskManagementMode||!installed.length;
    const sel=ui('task-installed-list'),prior=sel.value;
    myView.options('task-installed-list',[
      {label:installed.length?'请选择已安装任务':'暂无已安装任务',value:''},
      ...installed.map(row=>({label:`${candidateFor(row)?.manifest.title||row.taskId} · v${row.version}${row.enabled?'':'（已停用）'}`,value:row.taskId}))
    ]);
    sel.value=installed.some(row=>row.taskId===prior)?prior:installed[0]?.taskId||'';
    renderInstalledSelection();
  }
  function renderInstalledSelection() {
    const row=installedRow(),info=candidateFor(row);
    if(pendingTaskUninstall&&!sameInstallation(pendingTaskUninstall,taskIdentity(row)))
      dismissTaskUninstall();
    if(myView.data.taskInspection&&!sameInstallation(myView.data.taskInspection.identity,taskIdentity(row)))
      myView.project('taskInspection',null);
    if(taskManagementMode)ui('task-tools').open=true;
    const detailText=info
      ?`适用网站：${info.manifest.siteOrigins.join('、')}\n任务能力：${info.manifest.permissions.join('、')||'无额外能力'}\n安装版本：v${row.version} · ${!row.enabled?'已停用':row.runtimeCurrent===false||info.runtimeCurrent===false||info.stage!=='available'?'暂不可运行':'可用'}\n权限说明：此处仅展示已安装范围，不申请或扩大权限。\n来源：${info.manifest.source}`
      :'';
    myView.project('taskDetail',detailText);
    ui('task-result-panel').hidden=true;
    ui('task-history-panel').hidden=!row;
    myView.data.taskHistoryState=row?'loading':'empty';
    myView.project('taskHistory',[]);
    myView.data.taskResultMeta=null;
    ui('task-result').text='';
    latestResultDisplay=null;
    ui('task-result-reveal').hidden=true;
    renderTaskStatus();
    if(info)renderForm(info);
    else{rememberParams();renderKey=null;myView.project('taskParams',[]);}
    renderInstalledCards();
    update();refreshHistory().catch(fail);
  }
  function renderCatalog(preserve) {
    const old=preserve||catalogList.value;
    myView.options('task-catalog-list',[
      {label:catalog.length?'请选择候选版本':'目录中没有任务',value:''},
      ...catalog.map(row=>({label:`${row.manifest.title} · v${row.version} · ${candidateState(row)}`,value:identity(row)}))
    ]);
    catalogList.value=catalog.some(row=>identity(row)===old)?old:'';
    renderCatalogCards();renderCandidate();
  }
  function renderCatalogCards() {
    const rows=catalog.filter(row=>{
      if(catalogFilter==='installed'&&!row.installed)return false;
      if(catalogFilter==='available'&&(row.stage!=='available'||row.runtimeCurrent===false))return false;
      if(catalogFilter==='candidate'&&row.stage!=='candidate'&&row.runtimeCurrent!==false)return false;
      const manifest=row.manifest;
      return [manifest.title,manifest.description,manifest.author,manifest.source,...manifest.siteOrigins]
        .join(' ').toLocaleLowerCase().includes(catalogQuery);
    });
    ui('task-catalog-count').text=`共 ${rows.length} 个本地任务版本`;
    myView.project('catalogRows',{selectedKey:catalogList.value,filter:catalogFilter,rows:rows.map(row=>({
      key:identity(row),title:row.manifest.title,description:row.manifest.description,
      state:`${candidateState(row)} · v${row.version}${row.installed?' · 已安装':''}`
    }))});
  }
  function renderCandidate() {
    const row=candidate();
    if(!row){myView.project('catalogDetail',null);update();return;}
    const previous=installed.find(value=>value.taskId===row.taskId);
    const versions=previous&&previous.version!==row.version
      ?[['当前版本',previous.version],['所选版本',row.version]]
      :[['版本',row.version]];
    const schema=row.manifest.paramsSchema,paramFields=Object.entries(schema.properties);
    myView.project('catalogDetail',{
      key:identity(row),title:row.manifest.title,description:row.manifest.description,
      facts:[...versions,['作者',row.manifest.author],['来源',builtinRelease(row)?'内置发行（随扩展提供）':row.manifest.source],
        ['适用网站',row.manifest.siteOrigins.join('、')],['所需权限',row.manifest.permissions.join('、')],
        ['验证状态',candidateState(row)]].map(([name,value])=>({name,value})),
      hashes:`源码 SHA-256：${row.manifest.program.sourceHash}\nManifest SHA-256：${row.manifestHash}`,
      paramsNote:paramFields.length?'运行参数：'+paramFields.map(([name,rule])=>
        (rule.title||name)+'（'+rule.type+(schema.required.includes(name)?'，必填':'，可选')+
        (Object.hasOwn(rule,'default')?'，默认 '+String(rule.default):'')+'）').join('；'):'运行参数：无',
      source:'展开后从正式任务目录读取固定版本；只查看，不运行。',sourceLoaded:false,
      note:row.runtimeCurrent===false?'保留原固定包和历史证明。请在当前运行时明确试运行同一源码，再核对新运行证据、设为可用并确认更新安装；云控需重新批准。':builtinRelease(row)?'此固定候选来自内置发行，无需填写本机运行 ID；请审阅后明确安装。浏览器网站权限仍需单独批准。':row.stage==='available'?'只有当前确定版本通过本地可信验证后，才可明确安装。浏览器网站权限仍需单独批准。'
        :'此任务尚未达到本地可安装状态；导入与作者自述不构成可信审核结果。',
      addedSites:addedTaskSites(row)
    });
    void prepareCandidatePermission(row);update();
  }
  async function readCandidateSource(key){
    const row=candidate(),detail=myView.data.catalogDetail;
    if(!row||identity(row)!==key||detail?.key!==key||detail.sourceLoaded||detail.loading)return;
    detail.loading=true;detail.sourceError='';detail.source='正在读取固定版本源码…';myView.publish();
    try{
      const frozen=await client.request('getTaskCandidate',{taskId:row.taskId,version:row.version});
      if(frozen?.manifestHash!==row.manifestHash || frozen.package?.manifestHash!==row.manifestHash ||
        frozen.package?.manifest?.taskId!==row.taskId || frozen.package?.manifest?.version!==row.version ||
        frozen.package?.manifest?.program?.sourceHash!==row.manifest.program.sourceHash ||
        typeof frozen.package?.sourceUtf8!=='string')
        throw {code:'E_REVIEW_IDENTITY',message:'固定源码身份已变化，请刷新目录后重新审阅'};
      if(!disposed&&myView.data.catalogDetail===detail){detail.source=frozen.package.sourceUtf8;detail.sourceLoaded=true;}
    }catch(error){if(!disposed&&myView.data.catalogDetail===detail)detail.sourceError=formatTaskError(error);}
    finally{detail.loading=false;myView.publish();}
  }
  async function readInstalledSource(){
    const row=installedRow(),info=candidateFor(row);
    if(!row||!info||disposed)return;
    const expected=taskIdentity(row),prior=myView.data.taskInspection;
    if(prior?.loading&&sameInstallation(prior.identity,expected))return;
    const detail={identity:expected,title:info.manifest.title,loading:true};
    myView.project('taskInspection',detail);
    ui('task-code-panel').open=true;
    const current=()=>!disposed&&myView.data.taskInspection===detail&&
      sameInstallation(expected,taskIdentity(installedRow()));
    try{
      const frozen=await client.request('getTaskCandidate',{taskId:expected.taskId,version:expected.version});
      if(!current())return;
      const pkg=frozen?.package,manifest=pkg?.manifest;
      if(frozen?.taskId!==expected.taskId||frozen.version!==expected.version||
        frozen.manifestHash!==expected.manifestHash||pkg?.manifestHash!==expected.manifestHash||
        manifest?.taskId!==expected.taskId||manifest.version!==expected.version||
        manifest.program?.sourceHash!==expected.contentHash||typeof pkg.sourceUtf8!=='string'||
        await digestUtf8(pkg.sourceUtf8)!==expected.contentHash||await digest(manifest)!==expected.manifestHash)
        throw {code:'E_REVIEW_IDENTITY',message:'固定版本源码或 Manifest 不匹配，请刷新任务后重试'};
      if(!current())return;
      // Re-read installation authority after the async source read. Viewing
      // disabled tasks is allowed; changed/revoked installations are not reused.
      const checked=await client.request('listTaskCatalog',{});
      if(!current())return;
      const latest=checked.installed?.find(value=>value.taskId===expected.taskId);
      const candidate=checked.catalog?.find(value=>value.taskId===expected.taskId&&value.version===expected.version);
      if(!sameInstallation(expected,{...latest,contentHash:candidate?.manifest?.program?.sourceHash})||
        candidate?.manifestHash!==expected.manifestHash)
        throw {code:'E_TASK_CHANGED',message:'读取期间安装身份已变化，请刷新任务后重新查看'};
      detail.source=pkg.sourceUtf8;detail.manifest=manifest;
      detail.facts=`任务 ID：${expected.taskId}\n固定版本：v${expected.version}\n来源：${manifest.source}\n作者：${manifest.author}\n适用网站：${manifest.siteOrigins.join('、')}\n任务能力：${manifest.permissions.join('、')||'无额外能力'}`;
    }catch(error){if(current())detail.error=formatTaskError(error);}
    finally{if(current()){detail.loading=false;myView.publish();}}
  }
  async function refresh(preferred,{skipUnchanged=false}={}) {
    const seq=++catalogSequence;
    const result=await client.request('listTaskCatalog',{});
    if(disposed||seq!==catalogSequence)return;
    const initializationChanged=JSON.stringify(catalogInitialization)!==JSON.stringify(result.initialization??null);
    const hadInitializationFailure=catalogInitialization?.status==='failed';
    catalogInitialization=result.initialization??null;
    if(initializationChanged&&(hadInitializationFailure||catalogInitialization?.status==='failed'))catalogNotice();
    if(skipUnchanged&&JSON.stringify([catalog,installed])===JSON.stringify([result.catalog,result.installed]))return;
    catalog=result.catalog;installed=result.installed;
    for(const [taskId,pin]of unknownUninstalls){
      if(!sameInstallation(pin,taskIdentity(installed.find(row=>row.taskId===taskId))))unknownUninstalls.delete(taskId);
    }
    renderInstalled();renderCatalog(preferred);
    if(catalogInitialization?.status==='failed')catalogNotice();
  }
  function describeHistoryResult(run,result) {
    if(!result)return run?.state==='paused_unknown'
      ?unresolvedTaskRunMessage():'结果尚未交付或受权限限制';
    if(!result.outcome?.ok)return formatTaskError(result.outcome?.error);
    try{return textValue(decodeValue(result.outcome.valueWire));}
    catch{return formatTaskError({code:'E_RESULT_FORMAT',message:'持久结果无法在当前界面解码'});}
  }
  function taskResultView(run,result) {
    if(!result || !result.outcome?.ok)return {text:describeHistoryResult(run,result)};
    try {
      const decoded=decodeValue(result.outcome.valueWire);
      const preview=presentTaskValue(decoded);
      return {text:preview.text, fullText:preview.redacted||preview.truncated ? formatRunValue(decoded) : null};
    } catch {return {text:formatTaskError({code:'E_RESULT_FORMAT',message:'持久结果无法在当前界面解码'})};}
  }
  function resultStateLabel(run) {
    return runStateNames[run.state]||run.state||'状态待确认';
  }
  async function refreshHistory() {
    const seq=++historySequence,row=installedRow();
    if(!row){
      latestResultDisplay=null;ui('task-result-reveal').hidden=true;
      myView.project('taskHistory',[]);
      ui('task-history-panel').hidden=true;
      ui('task-result-panel').hidden=true;
      return;
    }
    let view;
    try{view=await client.controller.snapshotControllerRun({});}
    catch(error){
      if(disposed||seq!==historySequence||installedRow()?.taskId!==row.taskId)return;
      myView.data.taskHistoryState='error';myView.publish();
      throw error;
    }
    if(disposed||seq!==historySequence||installedRow()?.taskId!==row.taskId)return;
    myView.data.taskHistoryState='ready';
    taskRunSlotUnavailable=view.slotAvailable===false;
    const runs=view.runs.filter(value=>value.revision?.scriptId===row.scriptId).slice(-8).reverse();
    const matching=view.results.filter(value=>value.revision?.scriptId===row.scriptId);
    if(!runs.length){
      latestResultDisplay=null;ui('task-result-reveal').hidden=true;
      myView.project('taskHistory',[]);
      myView.data.taskResultMeta=null;
      ui('task-history-panel').hidden=false;ui('task-result-panel').hidden=true;update();return;
    }
    myView.project('taskHistory',runs.map((run,index)=>{
      const result=matching.find(value=>value.runId===run.runId);
      return {runId:run.runId,runState:run.state,state:resultStateLabel(run),
        installation:run.taskInstallation&&{...run.taskInstallation,contentHash:run.revision?.sourceHash},
        outcomeUncertain:run.outcomeUncertain===true||run.state==='paused_unknown'||run.terminalReason?.code==='E_EFFECT_UNKNOWN'||result?.outcome?.error?.code==='E_EFFECT_UNKNOWN',
        released:run.retirementState==='released',releasePending:run.retirementState!=='released',
        time:Number.isFinite(run.createdAt)?new Date(run.createdAt).toLocaleString([],{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'',
        ordinal:index+1,...taskResultView(run,result),technical:formatTaskRunTechnical(run,result)};
    }));
    ui('task-history-panel').hidden=false;
    ui('task-result-panel').hidden=runs[0].state==='paused_unknown';
    const latest=matching.find(value=>value.runId===runs[0].runId);
    const presented=taskResultView(runs[0],latest);
    myView.data.taskResultMeta={state:resultStateLabel(runs[0]),
      owner:'任务：'+(candidateFor(row)?.manifest.title||row.taskId)+(myView.data.taskHistory[0]?.time?' · '+myView.data.taskHistory[0].time:'')};
    latestResultDisplay={...presented,taskKey:identity(row)};
    ui('task-result').text=presented.text;
    const reveal=ui('task-result-reveal');
    reveal.hidden=typeof presented.fullText!=='string';
    reveal.dataset.revealed='false';
    if(activeRunId&&identity(row)===runOwnerKey){
      const run=runs.find(value=>value.runId===activeRunId),result=matching.find(value=>value.runId===activeRunId);
      if(run&&result&&run.state!=='paused_unknown')setTaskNotice(identity(row),
        '本次任务：'+resultStateLabel(run),
        run.state==='completed'&&result.outcome?.ok?run.runId:null);
    }
    update();
  }
  async function createCandidate() {
    const id=developer('script-id').value.trim(),revision=Number(developer('script-revision').value);
    if(!id || id.startsWith('task:') || !Number.isSafeInteger(revision)||revision<1)
      throw {code:'E_REVISION',message:'请先保存普通程序版本'};
    const captured=currentPageTarget.capture(); // Freeze site before first await.
    const saved=await client.controller.getControllerScript({scriptId:id,revision});
    if(developer('script-id').value.trim()!==id || Number(developer('script-revision').value)!==revision ||
      saved.sourceUtf8!==editorSource())
      throw {code:'E_REVISION',message:'脚本版本或编辑内容已变化，请重新确认并保存'};
    // These author-entered declarations become part of the immutable,
    // hash-covered Manifest. Blank fields preserve pre-intent Task versions;
    // a readback assertion without a match contract is never imported.
    const templatesText=developer('task-dev-intent-templates').value.trim();
    const resultTextsText=developer('task-dev-intent-result-texts').value.trim();
    if(resultTextsText&&!templatesText)
      throw {code:'E_SCHEMA',message:'请先填写自然语言匹配模板，再定义独立结果核验'};
    const splitLines=text=>text.split(/\r?\n/u).map(value=>value.trim()).filter(Boolean);
    const intent=templatesText?{
      templates:splitLines(templatesText),
      ...(resultTextsText?{resultTexts:splitLines(resultTextsText)}:{})
    }:null;
    const manifest={format:'opendesk.task.v1',taskId:developer('task-dev-id').value.trim(),
      version:developer('task-dev-version').value.trim(),title:developer('task-dev-title').value.trim(),
      description:developer('task-dev-description').value.trim(),author:developer('task-dev-author').value.trim(),
      source:'local-developer',siteOrigins:[new URL(captured.url).origin],
      permissions:['page.automation'],entryFormat:'async-main',
      program:{revision:saved.revision,sourceHash:await digestUtf8(saved.sourceUtf8)},
      paramsSchema:JSON.parse(developer('task-dev-schema').value),
      ...(intent?{intent}:{})};
    const pkg=await createTaskPackage(manifest,saved.sourceUtf8);
    await currentPageTarget.revalidate(captured); // Reject wrong-site candidate after async work.
    const value=await client.request('importTaskPackage',{package:pkg});
    await refresh(identity(value));announce();
    patchDeveloperField(developerView,developer('task-dev-status'),{textContent:`已创建待验证候选 ${identity(value)}；请先运行相同源码并提供真实 runId`});
    navigate('catalog');
  }
  async function readFile(fileOverride=null) {
    // The trusted TaskWorkbench is the only file parser for My and the catalog.
    // Import is not verification, installation, association or execution.
    const file=fileOverride||ui('task-package-file').files?.[0];
    if(!file)return;
    if(!fileOverride)ui('task-package-file').value='';
    const filename=String(file.name||'');
    const isJavaScript=/\.js$/i.test(filename);
    const isJson=/\.json$/i.test(filename);
    if(!isJavaScript&&!isJson)
      throw {code:'E_TASK_FILE_KIND',message:/\.(zip|md)$/i.test(filename)?
        'ZIP/项目目录与 Web Flow Markdown 不是可直接安装的 Controller Task。请使用对应开发或工作流入口。':
        '不支持此文件格式；请选择 .js 源码、Task Package JSON 或 Program Draft JSON'};
    if(!Number.isFinite(file.size)||file.size<=0)
      throw {code:'E_TASK_FILE_EMPTY',message:'文件为空或无法读取，请选择实际的单个文件'};
    if(file.size>PROGRAM_DRAFT_INPUT_LIMIT)
      throw {code:'E_LIMIT',message:'文件超过程序草稿包大小上限，请缩小文件后重新选择'};
    let sourceUtf8;
    try{sourceUtf8=await file.text();}
    catch{throw {code:'E_TASK_FILE_READ',message:'文件读取失败，请检查文件权限后重新选择'};}
    if(!sourceUtf8.trim())throw {code:'E_TASK_FILE_EMPTY',message:'文件内容为空，未导入'};
    let parsed=null;
    if(isJson){
      try{parsed=JSON.parse(sourceUtf8);}
      catch{throw {code:'E_TASK_JSON',message:'JSON 语法错误，请检查括号、逗号与引号后重试'};}
      if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))
        throw {code:'E_TASK_FILE_KIND',message:'JSON 必须是具有 format 的任务包或程序草稿对象'};
    }else if(sourceUtf8.trimStart().startsWith('{')){
      // Prevent a structured package named *.js being silently accepted as
      // executable source. A normal JS object/function remains an inert draft.
      let disguised=null;
      try{disguised=JSON.parse(sourceUtf8);}catch{/* Not JSON; treat as source draft. */}
      if(disguised&&typeof disguised.format==='string')
        throw {code:'E_TASK_FILE_KIND',message:'文件内容是结构化 JSON 包而不是 JavaScript 源码，请使用 .json 后重新导入'};
    }
    if(/\.opendesk-tool\.json$/i.test(filename)||
      ['opendesk.sidebar-tool.v1','opendesk.sidebar-tool.v2'].includes(parsed?.format))
      throw {code:'E_TASK_FILE_KIND',message:'这是 Sidebar Tool 扩展包，请在「扩展」使用原可信安装入口'};
    if(typeof parsed?.format==='string'&&/page|user.script|userscript/i.test(parsed.format))
      throw {code:'E_TASK_FILE_KIND',message:'这是 Page USER_SCRIPT/网页增强，不是 Controller Task；请前往「扩展 → 网页增强」'};
    const project=[PROGRAM_DRAFT_FORMAT,PROGRAM_DRAFT_V2_FORMAT].includes(parsed?.format)
      ? await validateProgramDraft(parsed):null;
    if(!project&&parsed&&parsed.format!==TASK_PACKAGE_FORMAT)
      throw {code:'E_TASK_FILE_KIND',message:'不支持该 JSON 格式；任务包需为 opendesk.task-package.v1，或合法 Program Draft'};
    if(!project && file.size>(parsed?TASK_PACKAGE_LIMIT:CONTROLLER_SOURCE_LIMIT))
      throw {code:'E_LIMIT',message:'文件超过任务包或 JavaScript 源码大小上限'};
    if(project||isJavaScript){
      const draft=project||sourceUtf8;
      if(catalogSurface){
        const response=await api.runtime.sendMessage({protocol:'opendesk.sidebar.draft-import.v1',
          ...(project?{draft}:{sourceUtf8})}).catch(error=>{
          const message=error?.message||String(error);
          if(message.includes('Receiving end does not exist'))return;
          throw {code:'E_DRAFT_TRANSPORT',message};
        });
        if(!response?.ok)throw response?.error||
          {code:'E_HOST_NOT_FOUND',message:'请在同一窗口打开 Sidebar，再重新导入 JavaScript 草稿'};
        return ui('task-catalog-status').text='文件已送到同窗口「开发」的未保存草稿；未安装、未运行、未授权。请前往开发核对。';
      }
      if(!importDraft)throw {code:'E_DRAFT_EDITOR_UNAVAILABLE',message:'开发编辑器尚未连接'};
      if(await importDraft(draft)===false)return;
      if(navigate('develop')===false)return;
      return ui('task-catalog-status').text='文件已进入「开发」的未保存草稿；请先审阅、验证，不会自动安装或运行。';
    }
    // A byte-identical Task ID + version is idempotent in the existing Host.
    // Do not call an existing available/verified version "newly imported".
    const previous=catalog.find(row=>row.taskId===parsed?.manifest?.taskId &&
      row.version===parsed?.manifest?.version);
    let value;
    try{value=await client.request('importTaskPackage',{package:parsed});}
    catch(error){
      if(error?.code==='E_REQUEST_CONFLICT')
        throw {code:'E_TASK_IMPORT_CONFLICT',message:'任务 ID 与版本已存在，但固定源码或 Manifest 不同；不能覆盖，请修改版本或核对原任务。'};
      throw error;
    }
    const duplicate=(value?.stage!=='candidate'&&!!value?.stage)||
      previous?.manifestHash===value?.manifestHash && previous?.manifestHash!=null;
    await refresh(identity(value));announce();
    return ui('task-catalog-status').text=duplicate?
      `任务 ${identity(value)} 的同一固定版本已存在；未重复创建、安装或授权，请在目录核对状态。`:
      `已导入待验证任务 ${identity(value)}；请核对源码与 Manifest，尚未安装或授权。`;
  }
  // Only a real trusted click is an active attempt; this is telemetry only,
  // never an execution requirement or a permission prompt.
  const reportTaskUsage=(kind,taskId,runId)=>{
    if(localCatalog||typeof taskId!=='string'||!taskId)return;
    void api.runtime.sendMessage({protocol:'opendesk.analytics.v1',
      kind,event:kind==='event.manual_attempt'?'tool.manual_attempt':'tool.manual_result',
      toolId:'opendesk',channel:'extension',toolIdentity:taskId,
      ...(runId?{runId}:{})}).catch(()=>{});
  };
  function run(event,agentIntent=null,expectedIdentity=null,preparation=null) {
    if(!event?.isTrusted||disposed||running||working||host.currentRun||
      (agentIntent===null&&!preparation&&ui('task-run').disabled)){
      if(agentIntent) return Promise.reject(Object.assign(new Error('运行宿主繁忙、已关闭或缺少用户确认'),{code:'E_TASK_BUSY'}));
      return expectedIdentity?false:undefined;
    }
    const writeAuthorization=preparation?sheetAuthorization:null;
    const attemptId=observeManualAttempt&&expectedIdentity&&!preparation&&!agentIntent?crypto.randomUUID():null;
    if(attemptId)observeManualAttempt(attemptId,'submitted');
    let chosen,params,site,permission,captured,runTarget,startRequested=false,parameterError=false;
    try {
      chosen=agentIntent?installed.find(row=>row.taskId===agentIntent.taskId):installedRow();
      if(!agentIntent)for(const {name}of myView.data.taskParams||[])ui('task-param-'+name).error='';
      if(chosen?.enabled)reportTaskUsage('event.manual_attempt',chosen.taskId);
      const expected=agentIntent?.expected||expectedIdentity;
      if(expected&&(!chosen||(expectedIdentity&&chosen.taskId!==expectedIdentity.taskId)||
        ['version','manifestHash','generation','installationId'].some(key=>
          chosen[key]!==expected[key])))
        throw {code:'E_REVISION',message:'确认期间任务固定版本或安装授权已变化，请重新核查'};
      const info=candidateFor(chosen);
      if(chosen?.runtimeCurrent===false||info?.runtimeCurrent===false)throw {code:'E_BUILTIN_VERSION_UNAVAILABLE',message:'运行时已更新，请对同一固定任务重新验证并确认安装'};
      if(!chosen?.enabled||info?.stage!=='available')throw {code:'E_PERMISSION',message:'当前任务未启用或不可安装'};
      if(preparation&&(preparation.state!=='prepared'||!sameInstallation(preparation.task,expectedIdentity)))
        throw {code:'E_REVISION',message:'原准备任务身份已变化，只能查询原请求'};
      const sheet=myView.data.taskRunSheet;
      const manualTarget=expectedIdentity&&sheet?.source==='my'&&sameInstallation(sheet.identity,expectedIdentity)?sheet.target:null;
      if(preparation?.target?.mode==='owned')runTarget={...preparation.target};
      else if(manualTarget?.mode==='owned')runTarget={...manualTarget};
      else{
        const live=currentPageTarget.capture();
        if(manualTarget?.mode==='current'&&!sameCurrentTarget(manualTarget.page,live))
          throw {code:'E_DOCUMENT_STALE',message:changedTarget};
        captured=manualTarget?.mode==='current'?manualTarget.page:live;
        if(preparation&&(preparation.target.tabId!==captured.tabId||preparation.target.documentId!==captured.documentId||
          preparation.target.expectedUrl!==captured.url||preparation.target.expectedWindowId!==captured.windowId))
          throw {code:'E_DOCUMENT_STALE',message:'保存后的任务或目标网页已变化，请取消准备后重新核对'};
        runTarget={mode:'borrowed',tabId:captured.tabId,frameId:0,documentId:captured.documentId,
          expectedUrl:captured.url,expectedWindowId:captured.windowId};
      }
      const targetUrl=runTarget.mode==='owned'?runTarget.url:captured.url;
      site=new URL(targetUrl).origin;
      if(!info.manifest.siteOrigins.includes(site))throw {code:'E_PERMISSION',message:'此任务不适用于当前网站'};
      parameterError=!preparation&&!agentIntent;
      if(info.manifest.paramsSchemaVersion===2){
        if(preparation)params=validateManifestTaskParams(info.manifest,preparation.params);
        else{
          if(!['my','tool'].includes(sheet?.source)||!sameInstallation(sheet.identity,expectedIdentity))
            throw {code:'E_SCHEMA',message:'请从「我的 → 参数与运行」确认此任务的参数。'};
          params=readV2Draft(info.manifest,myView.data.taskParamsMode);
        }
      }else{
        requireLegacyTaskParams(info.manifest);
        params=preparation?validateTaskParams(info.manifest.paramsSchema,preparation.params):
          agentIntent?validateTaskParams(info.manifest.paramsSchema,agentIntent.params):paramsFromForm(info.manifest.paramsSchema);
      }
      parameterError=false;
      chosen={...chosen,manifestHash:info.manifestHash,title:info.manifest.title};
      permission=requireChromePermissions({api,request:{origins:[permissionPattern(targetUrl)]}});
    }catch(error){
      if(attemptId)observeManualAttempt(attemptId,'rejected-before-dispatch');
      const sheet=myView.data.taskRunSheet;
      if(error.code==='E_REVISION'&&!agentIntent&&!preparation&&sheet?.source==='my'&&
        sameInstallation(sheet.identity,expectedIdentity)){
        myView.data.taskRunSheet={...sheet,phase:'stale',status:''};
        update();
      }else fail(error,parameterError);
      return agentIntent?Promise.reject(error):(expectedIdentity?false:undefined);
    }
    const sequence=sheetSequence;
    // A reopened preparation has the same ID but owns a new sheet instance.
    const currentSheet=()=>!disposed&&sequence===sheetSequence&&
      myView.data.taskRunSheet?.preparationId===preparation?.preparationId;
    running=true;activeRunId=null;agentStopRequested=false;agentStartSubmitted=false;
    runOwnerKey=identity(chosen);runOwnerTitle=chosen.title||chosen.taskId;
    const control=taskRunControl={token:++taskRunSequence,title:runOwnerTitle,manual:!preparation&&!agentIntent,installation:taskIdentity(chosen),
      runId:null,phase:'preparing'};
    ui('task-result-panel').hidden=true;update();
    setTaskNotice(runOwnerKey,'正在检查访问权限并验证目标网页');
    const pendingRun=(async()=>{
      await permission;
      if(preparation){
        await sheetAuthorization?.();
        const checked=await inspectPreparation(preparation.preparationId);
        if(!checked?.preparation||checked.settled===true||checked.preparation.state!=='prepared'||
          JSON.stringify(checked.preparation.params)!==JSON.stringify(preparation.params))
          throw {code:'E_REVISION',message:'原准备身份已提交、取消或变化，只能查询原请求'};
      }
      if(disposed)throw {code:'E_HOST_CLOSED',message:'Sidebar 已关闭'};
      if(captured)await currentPageTarget.revalidate(captured);
      const resolved=await client.request('resolveInstalledTask',{taskId:chosen.taskId});
      if(captured)await currentPageTarget.revalidate(captured); // Close resolve -> start document race.
      if(resolved.taskId!==chosen.taskId || resolved.version!==chosen.version || resolved.manifestHash!==chosen.manifestHash)
        throw {code:'E_REVISION',message:'安装的任务版本已改变，请重新选择'};
      if((resolved.generation??null)!==(chosen.generation??null)||
        (resolved.installationId??null)!==(chosen.installationId??null))throw {code:'E_REVISION',message:'任务安装或授权已改变，请重新运行'};
      if(!resolved.manifest.siteOrigins.includes(site))throw {code:'E_PERMISSION',message:'安装网站权限不匹配'};
      // The Agent's initial check predates asynchronous document/version reads.
      // Recheck its retained model grant at the actual RunHost write boundary.
      // Manual Run keeps the original synchronous Chrome permission entry.
      if(agentIntent?.assertWrite)await agentIntent.assertWrite();
      if(disposed)throw {code:'E_HOST_CLOSED',message:'Sidebar 已关闭'};
      if(agentIntent&&(agentStopRequested||agentIntent.signal?.aborted))
        throw {code:'E_CANCELLED',message:'已请求停止，尚未启动任务'};
      if(writeAuthorization)await writeAuthorization();
      if(preparation&&captured)await currentPageTarget.revalidate(captured);
      if(control.cancelRequested){
        setTaskNotice(identity(chosen),'已取消启动，任务未执行。');
        return null;
      }
      agentStartSubmitted=Boolean(agentIntent);
      startRequested=true;
      if(control.manual)control.requestId=attemptId??crypto.randomUUID();
      const claim=await host.start({source:{kind:'saved',scriptId:resolved.scriptId,revision:resolved.revision,
          contentHash:resolved.contentHash},params,expectedTaskGeneration:chosen.generation??null,expectedTaskInstallationId:chosen.installationId??null,
        target:runTarget,
        ...(control.requestId?{requestId:control.requestId,reconcileAdmission:true}:{}),
        ...(preparation?{taskPreparationId:preparation.preparationId,
          requestId:preparation.preparationId,...(preparation.binding?{taskDelegation:preparation.binding}:{})}:{}),
        deadlineAt:preparation?.deadlineAt??Date.now()+(preparation?.executionDeadlineMs??resolved.manifest.deadlineMs??30000)});
      control.runId=activeRunId=claim.runId;control.phase='running';agentStartSubmitted=false;
      const completionPromise=host.completion;
      if(preparation&&currentSheet())sheetStatus('已提交原运行；查询原请求查看真实结果。','submitted');
      if(agentIntent&&agentStopRequested){
        // Stop can arrive while the RunHost admission RPC has been sent but
        // before its runId is known. Cancel the late run exactly once, and
        // never claim that possible web side effects were rolled back.
        try { await host.stop({runId:claim.runId,controller:true,reason:'E_CANCELLED'}); }
        catch { throw {code:'E_OUTCOME_UNKNOWN',message:'停止已提交但 Worker 收尾未知，请勿重放'}; }
        throw {code:'E_OUTCOME_UNKNOWN',message:'已请求停止；任务可能已经产生网页效果，请勿重放'};
      }
      setTaskNotice(runOwnerKey,`运行中：${resolved.manifest.title} · v${resolved.version}`);
      update(); // Expose the owning Stop immediately; do not rely on a later host event.
      if(control.cancelRequested)void stopOwnedTask(control);
      const completion=await completionPromise;
      reportTaskUsage('event.manual_result',resolved.taskId,claim.runId);
      if(completion?.state==='paused_unknown'||completion?.pendingSettlement){
        control.phase='unknown';
        control.outcomeUncertain=true;
        setTaskNotice(runOwnerKey,unresolvedTaskRunMessage());
      }else if(completion?.error)setTaskNotice(runOwnerKey,formatTaskError(completion.error));
      return {runId:claim.runId,completion,taskId:resolved.taskId,
        version:resolved.version,installationId:resolved.installationId};
    })().catch(async error=>{
      if(control.requestId&&!control.runId&&error.admissionRequestId===control.requestId){
        control.admissionUncertain=true;
      }
      if(agentIntent&&agentStartSubmitted)
        error={code:'E_OUTCOME_UNKNOWN',
          message:'RunHost.start 已提交但未取得可靠 runId；可能已产生网页变化，请勿重放'};
      if(activeRunId)reportTaskUsage('event.manual_result',chosen.taskId,activeRunId);
      if(error.code==='E_REVISION'&&!disposed)await refresh(undefined,{skipUnchanged:true}).catch(fail);
      setTaskNotice(identity(chosen),!agentIntent&&!preparation&&!startRequested&&error.code==='E_REVISION'
        ?manualRevisionMessage:formatTaskError(error));
      if(preparation&&currentSheet())sheetStatus(formatTaskError(error)+'；请查询原请求，不要重跑。','unknown');
      if(agentIntent)throw error;
      return null;
    }).finally(async()=>{
      running=false;agentStopRequested=false;agentStartSubmitted=false;
      if(disposed)return;
      renderTaskStatus();update(); // Retire the visible Stop without waiting for history RPC.
      if(preparation&&currentSheet())await inspectPreparation(preparation.preparationId,{show:true})
        .catch(error=>{if(currentSheet())sheetStatus(formatTaskError(error),'unknown');});
      try{
        // A proven legacy installation gains its durable identity only inside
        // first-run admission. Refresh it before the next explicit Run click.
        if(!chosen.installationId)await refresh(undefined,{skipUnchanged:true});
        await refreshHistory();
      }catch(error){fail(error);}
      renderTaskStatus();update();
    });
    return agentIntent?pendingRun:(expectedIdentity?true:undefined);
  }
  async function verify() {
    const row=candidate();
    if(!row)throw {code:'E_SCHEMA',message:'先选择候选'};
    const runId=ui('task-verify-run').value.trim()||developer('script-run-id')?.value?.trim();
    if(!runId)throw {code:'E_VERIFICATION',message:'需要真实运行的 runId'};
    const result=await client.request('verifyTaskCandidate',{taskId:row.taskId,version:row.version,runId});
    await refresh(identity(result));announce();
    ui('task-catalog-status').text=`${identity(result)}：已核对本机持久运行及页面原生回执；不代表第三方审核`;
  }
  async function publish() {
    const row=candidate();if(!row)throw {code:'E_SCHEMA',message:'先选择候选'};
    const value=await client.request('makeTaskAvailable',{taskId:row.taskId,version:row.version,manifestHash:row.manifestHash});
    await refresh(identity(value));announce();ui('task-catalog-status').text=`${identity(value)} 已成为本地可安装版本`;
  }
  async function install(event) {
    const row=structuredClone(candidate());if(!row)throw {code:'E_SCHEMA',message:'先选择任务'};
    const previous=structuredClone(installed.find(value=>value.taskId===row.taskId));
    await permissionConsent.confirm(event,permissionRequest(row));
    if(disposed)throw {code:'E_HOST_CLOSED',message:'任务面板已关闭'};
    const installedTask=await client.request('installTask',{taskId:row.taskId,version:row.version,
      manifestHash:row.manifestHash,expectedInstalledVersion:previous?.version ?? null,
      expectedGeneration:previous?.generation??null,expectedInstallationId:previous?.installationId??null});
    if(disposed)return;
    await refresh(identity(row));
    if(disposed)return;
    announce();onTaskInstalled?.(installedTask.taskId);
    const action=previous?'已更新':'已安装';
    const version=previous&&previous.version!==installedTask.version
      ?`v${previous.version} → v${installedTask.version}`
      :`v${installedTask.version}`;
    const caption=installedTask.enabled===false?'任务仍为停用。可在「我的」恢复任务。'
      :'返回目标网页，在 Sidebar「我的」填写参数并运行。';
    success(`${action} ${installedTask.taskId} · ${version}`,{caption});
    const installedMessage=`${action}「${row.manifest.title}」${version}。${caption}`;
    ui('task-catalog-status').text=installedMessage;
    ui('task-install-feedback').text=installedMessage;
    // The full-page catalog has no visible Sidebar tabs/dock. Never navigate
    // it to a hidden task pane after installation.
    if(!catalogSurface)navigate('tasks');
  }
  async function toggle() {
    const row=structuredClone(installedRow());if(!row)throw {code:'E_SCHEMA',message:'请选择已安装任务'};
    if(!row.enabled)await requireChromePermissions({api,request:permissionRequest(candidateFor(row))});
    if(disposed)throw {code:'E_HOST_CLOSED',message:'任务面板已关闭'};
    await client.request('setInstalledTaskEnabled',{taskId:row.taskId,version:row.version,enabled:!row.enabled,
      expectedGeneration:row.generation??null,expectedInstallationId:row.installationId??null});
    if(disposed)return;
    await refresh();
    if(disposed)return;
    announce();success(row.enabled?'任务已停用':'任务已重新启用');
  }
  async function uninstall(row) {
    try{
      await client.request('uninstallTask',{taskId:row.taskId,version:row.version,
        expectedGeneration:row.generation??null,expectedInstallationId:row.installationId??null});
    }catch(error){
      // A lost write receipt is not permission to submit the same uninstall again.
      if(!error?.code||['E_EFFECT_UNKNOWN','E_OUTCOME_UNKNOWN','OUTCOME_UNKNOWN','E_TIMEOUT','E_HOST_DISCONNECTED','E_DISCONNECTED'].includes(error.code)){
        unknownUninstalls.set(row.taskId,row);
        throw {code:error?.code||'E_OUTCOME_UNKNOWN',message:'卸载结果未知，尚未确认。请刷新任务列表核对原安装；不会自动重试。'+
          (error?.message?' 原因：'+error.message:'')};
      }
      throw error;
    }
    if(disposed)return;
    await refresh();
    if(disposed)return;
    announce();success('已卸载当前版本；固定源码和运行历史已保留');
  }
  async function fork(_event,{validate=()=>{}}={}) {
    const row=installedRow();if(!row)throw {code:'E_SCHEMA',message:'请选择任务'};
    const expected=taskIdentity(row);
    const check=()=>{
      validate();
      if(disposed||!sameInstallation(expected,taskIdentity(installedRow())))
        throw {code:'E_TASK_CHANGED',message:'任务安装身份已变化，请重新打开核对'};
    };
    check();
    const value=await client.request('getTaskCandidate',{taskId:row.taskId,version:row.version});
    check();
    if(value.taskId!==expected.taskId||value.version!==expected.version||value.manifestHash!==expected.manifestHash||
      typeof value.package?.sourceUtf8!=='string')
      throw {code:'E_TASK_CHANGED',message:'固定任务源码身份不匹配，请重新核对'};
    const checked=await client.request('listTaskCatalog',{});check();
    const latest=checked.installed?.find(value=>value.taskId===expected.taskId);
    const info=checked.catalog?.find(value=>value.taskId===expected.taskId&&value.version===expected.version);
    if(!sameInstallation(expected,{...latest,contentHash:info?.verification?.sourceHash||info?.manifest?.program?.sourceHash||latest?.contentHash}))
      throw {code:'E_TASK_CHANGED',message:'任务安装或授权在复制期间已变化；请重新打开核对'};
    if(!importDraft)throw {code:'E_DRAFT_EDITOR_UNAVAILABLE',message:'开发编辑器尚未连接'};
    if(await importDraft(value.package.sourceUtf8)===false)return false;
    check();
    if(navigate('develop')===false)return false;
    patchDeveloperField(developerView,developer('task-dev-status'),{textContent:'已复制独立未保存草稿；原已安装版本未变化'});
    return true;
  }
  const asyncAction=fn=>async event=>{
    if(working||disposed)return;
    working=true;update();
    try{await fn(event);}catch(error){fail(error);}finally{working=false;update();}
  };
  reactNavigation?.connect(tab=>{
    if(navigate(tab)===false)return false;
    if(tab==='tasks')refresh(undefined,{skipUnchanged:true}).catch(fail);
    return true;
  });
  registerAction('openCatalogClick',()=>navigate('catalog'));
  const taskAddMenu=ui('task-add-menu');
  function showTaskAddMenu(open){
    if(!taskAddMenu){if(open)navigate('catalog');return;}
    taskAddMenu.hidden=!open;
    if(!open)ui('task-add-dropzone').dataset.importDragActive='false';
    ui('task-open-catalog').attributes['aria-expanded']=String(open);
    if(open){
      get('workspace-content')?.scrollTo?.({top:0});
    }else if(doc.documentElement?.dataset?.opendeskTab==='tasks')
      focus('task-open-catalog',{preventScroll:true});
  }
  registerAction('taskOpenCatalogClick',()=>showTaskAddMenu(taskAddMenu?.hidden!==false));
  if(taskAddMenu){
    taskAddMenu.hidden=true;
    registerAction('taskAddCloseClick',()=>showTaskAddMenu(false));
    registerAction('taskAddImportClick',()=>get('task-add-file')?.click?.());
    registerAction('taskAddCatalogClick',()=>{
      showTaskAddMenu(false);navigate('catalog');
    });
    registerAction('taskAddDevelopClick',()=>{
      if(navigate('develop')!==false){
        showTaskAddMenu(false);
        get('tab-develop').focus?.({preventScroll:true});
      }
    });
    registerAction('taskAddFileChange',asyncAction(async()=>{
      const input=ui('task-add-file');
      try{await importSelectedFiles(input.files,'add');}
      finally{
        input.files=null;
        const node=get('task-add-file');if(node)node.value='';
      }
    }));
  }
  // HTML file input and drag-and-drop both pass the same File to readFile.
  // There is no second parser, Host request or application-owned Task store.
  function isFileDrag(event){
    return Array.from(event?.dataTransfer?.types||[]).includes('Files');
  }
  function markImportDrag(source,active){
    const field=ui(source==='add'?'task-add-dropzone':'task-catalog-dropzone');
    if(field.dataset.importDragActive===String(active))return;
    field.dataset.importDragActive=String(active);
    myView.publish();
  }
  function importStatus(source,message,error=false){
    const field=ui(source==='add'?'task-add-status':'task-catalog-status');
    field.text=message;
    field.attributes.role=error?'alert':'status';
    field.attributes['aria-live']=error?'assertive':'polite';
    field.dataset.tone=error?'error':'success';
  }
  async function importSelectedFiles(fileList,source){
    const files=Array.from(fileList||[]);
    if(!files.length)return; // User canceled picker; no mutation.
    try{
      if(files.length!==1)
        throw {code:'E_TASK_FILE_COUNT',message:`一次只能导入 1 个文件；本次选择了 ${files.length} 个，均未导入。请逐个选择。`};
      const message=await readFile(files[0]);
      if(disposed||!message)return;
      importStatus(source,message);
      success(message);
      if(source==='add'&&doc.documentElement?.dataset?.opendeskTab==='develop'){
        showTaskAddMenu(false);
        focus('tab-develop',{preventScroll:true});
      }
    }catch(error){
      const message=formatTaskError(error);
      importStatus(source,message,true);
      if(source!=='add'||taskAddMenu.hidden)throw error;
    }finally{myView.publish();}
  }
  registerAction('taskFileDragEnter',(source,event)=>{
    if(!isFileDrag(event))return;
    event.preventDefault();markImportDrag(source,true);
  });
  registerAction('taskFileDragOver',(source,event)=>{
    if(!isFileDrag(event))return;
    event.preventDefault();
    if(event.dataTransfer)event.dataTransfer.dropEffect='copy';
  });
  registerAction('taskFileDragLeave',(source,event)=>{
    if(event.currentTarget?.contains?.(event.relatedTarget))return;
    markImportDrag(source,false);
  });
  const droppedFiles=asyncAction(({files,source})=>importSelectedFiles(files,source));
  registerAction('taskFileDrop',(source,event)=>{
    if(!isFileDrag(event))return;
    event.preventDefault();event.stopPropagation();
    markImportDrag(source,false);
    const files=event.dataTransfer?.files;
    if(!files?.length){
      importStatus(source,'未找到可读取的文件；文件夹/目录拖放暂不支持。请选择单个 .js 或 .json 文件。',true);
      myView.publish();return;
    }
    return droppedFiles({files,source});
  });
  registerAction('taskFileZoneKeydown',(source,event)=>{
    if(event.defaultPrevented||event.isComposing||event.nativeEvent?.isComposing||event.repeat)return;
    if(source==='add'&&event.key==='Escape'){
      event.preventDefault();showTaskAddMenu(false);return;
    }
    if(event.target!==event.currentTarget)return;
    if(event.key==='Enter'||event.key===' '){
      event.preventDefault();
      get(source==='add'?'task-add-file':'task-package-file')?.click?.();
    }
  });
  registerAction('taskManageToggleClick',event=>{
    if(!event.isTrusted||!installed.length)return;
    setTaskManagementMode(!taskManagementMode);
  });
  registerAction('taskSearchPanelKeydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||event.repeat||!taskManagementMode)return;
    event.preventDefault();
    const search=ui('local-discover-search');
    if(event.target===get('local-discover-search')&&search.value){
      // First Escape clears the query; retain the input focus.
      search.value='';localQuery='';renderInstalledCards();update();
      return;
    }
    setTaskManagementMode(false);
    taskSearchReturnFocus();
  });
  registerAction('localDiscoverSearchInput',()=>{
    localQuery=ui('local-discover-search').value.trim().toLocaleLowerCase();
    renderInstalledCards();update();
  });
  registerAction('taskSearchInput',()=>{catalogQuery=ui('task-search').value.trim().toLocaleLowerCase();renderCatalogCards();});
  registerAction('taskCatalogFilterClick',filter=>{
    if(!['all','installed','available','candidate'].includes(filter))return;
    catalogFilter=filter;renderCatalogCards();
  });
  const selectCandidate=key=>{
    if(key&&!catalog.some(row=>identity(row)===key))return;
    catalogSelectionEpoch++;catalogList.value=key;ui('task-verify-run').value='';
    renderCatalogCards();renderCandidate();
  };
  registerAction('taskCatalogSelect',selectCandidate);
  registerAction('taskCatalogSourceOpen',readCandidateSource);
  registerAction('taskParamsFormSubmit',event=>event.preventDefault());
  function v2EditorManifest(){
    const sheet=myView.data.taskRunSheet,row=installedRow();
    if(!['my','tool'].includes(sheet?.source)||!sheet.v2Params||sheet.phase!=='editing'||sheet.busy||sheet.paramsLocked||
      running||working||host.currentRun||!sameInstallation(sheet.identity,taskIdentity(row)))return null;
    return candidateFor(row)?.manifest;
  }
  function commitV2Draft(manifest,mode=myView.data.taskParamsMode){
    checkV2Draft(manifest,mode,true);
    persistParams();update();
  }
  function isCompactParamSheet(sheet){
    return sheet?.source==='my'&&sheet.compactParamsLayout===true;
  }
  registerAction('taskParamsV2Edit',(name,present,value)=>{
    const manifest=v2EditorManifest();
    if(!manifest||myView.data.taskParamsMode==='json')return;
    const field=myView.data.taskParams.find(field=>field.name===name);
    if(!field)return;
    setV2Field(field,present,value);
    commitV2Draft(manifest);
  });
  registerAction('taskParamsFormInput',()=>{
    if(!myView.data.taskRunSheet?.v2Params){
      persistParams();
      if(isCompactParamSheet(myView.data.taskRunSheet))update();
      return;
    }
    const manifest=v2EditorManifest();
    if(manifest&&myView.data.taskParamsMode==='json')commitV2Draft(manifest,'json');
  });
  registerAction('taskParamsFormChange',()=>{
    if(!myView.data.taskRunSheet?.v2Params){
      persistParams();
      if(isCompactParamSheet(myView.data.taskRunSheet))update();
    }
  });
  registerAction('taskParamsResetClick',(event,expected)=>{
    // The rendered identity belongs to this sheet instance, even when another
    // host or a reopened sheet is showing the same installed task.
    if(!event?.isTrusted||!expected||myView.data.taskRunSheet?.identity!==expected)return false;
    const info=paramsResetCandidate();
    if(!info)return false;
    if(parameterFailure&&parameterFailure.key===renderKey){
      for(const id of ['task-status','task-catalog-status'])
        if(ui(id).text===parameterFailure.message)ui(id).text='';
      parameterFailure=null;
    }
    renderForm(info,{reset:true});persistParams();update();
    return true;
  });
  registerAction('taskParamsModeChange',mode=>{
    if(!['form','json'].includes(mode)||(myView.data.taskParamsMode||'form')===mode)return;
    const row=installedRow(),manifest=candidateFor(row)?.manifest,schema=manifest?.paramsSchema;
    if(!schema)return;
    if(manifest.paramsSchemaVersion===2){
      if(!v2EditorManifest())return false;
      const params=checkV2Draft(manifest,myView.data.taskParamsMode,true);
      if(!params){update();return false;}
      if(mode==='json')ui('task-params-json').value=JSON.stringify(params,null,2);
      else for(const field of myView.data.taskParams)setV2Field(field,Object.hasOwn(params,field.name),params[field.name]);
      myView.data.taskParamsMode=mode;
      commitV2Draft(manifest,mode);
      return true;
    }
    try{
      // An untouched JSON view of the form is still the same draft. Switching
      // back must not require a completed form; Run and edited JSON still validate.
      const formDraft=mode==='form'&&['my','tool'].includes(myView.data.taskRunSheet?.source)?
        paramsFromForm(schema,{draft:true,mode:'form'}):null;
      const params=formDraft&&ui('task-params-json').value===JSON.stringify(formDraft,null,2)?
        formDraft:paramsFromForm(schema,{draft:mode==='json'});
      if(mode==='form'){
        const multiline=Object.entries(schema.properties).find(([name,rule])=>
          rule.type==='string'&&!rule.enum&&typeof params[name]==='string'&&/[\r\n]/u.test(params[name]));
        if(multiline)throw {code:'E_PARAMS',message:`「${multiline[1].title||multiline[0]}」包含换行符；请在 JSON 模式编辑，避免单行输入框丢失内容`};
      }
      if(mode==='json')ui('task-params-json').value=JSON.stringify(params,null,2);
      else for(const [name,rule]of Object.entries(schema.properties)){
        const control=ui('task-param-'+name);
        control.omitted=!Object.hasOwn(params,name);control.error='';
        if(rule.type==='boolean'&&!rule.enum)control.checked=params[name]===true;
        else control.value=control.omitted?'':String(params[name]);
      }
      ui('task-params-json').error='';myView.data.taskParamsMode=mode;
      persistParams();
      if(isCompactParamSheet(myView.data.taskRunSheet))update();
      else myView.publish();
    }catch(error){fail(error,true);}
  });
  registerAction('taskParamsMultilinePaste',({name,text,start,end})=>{
    const schema=candidateFor(installedRow())?.manifest.paramsSchema;
    const rule=schema?.properties?.[name];
    if(myView.data.taskParamsMode!=='form'||rule?.type!=='string'||rule.enum||
      typeof text!=='string'||!/[\r\n]/u.test(text))return;
    const control=ui('task-param-'+name),old=String(control.value??'');
    const from=Number.isInteger(start)?Math.max(0,Math.min(start,old.length)):old.length;
    const to=Number.isInteger(end)?Math.max(from,Math.min(end,old.length)):from;
    const params=paramsFromForm(schema,{draft:true});
    params[name]=old.slice(0,from)+text+old.slice(to);
    ui('task-params-json').value=JSON.stringify(params,null,2);
    ui('task-params-json').error='';
    myView.data.taskParamsMode='json';
    ui('task-status').text='已转入 JSON 编辑以完整保留粘贴文本中的换行符。';
    persistParams();myView.publish();
    focus('task-params-json',{preventScroll:true});
  });
  registerAction('taskInstalledListChange',renderInstalledSelection);
  registerAction('taskResultRevealClick',()=>{
    const entry=latestResultDisplay,row=installedRow();
    if(!row || entry?.taskKey!==identity(row) || typeof entry.fullText!=='string')return;
    const button=ui('task-result-reveal'), showing=button.dataset.revealed==='true';
    ui('task-result').text=showing?entry.text:entry.fullText;
    button.dataset.revealed=String(!showing);
  });
  registerAction('taskCatalogListChange',()=>selectCandidate(catalogList.value));
  registerAction('taskRunClick',(event,expected)=>run(event,null,expected));
  function siteTarget(sites){
    const page=currentPageTarget?.snapshot;
    return page?.status==='available'&&sites?.includes(page.origin||new URL(page.url).origin)?Object.freeze({...page}):null;
  }
  registerAction('taskParametersOpen',(taskId,event,trigger)=>{
    if(!event?.isTrusted||disposed||pendingTaskUninstall||sheetBusy)return false;
    const sequence=++sheetSequence;
    if(sharedPreparation?.pageRequestId){
      void openPageTaskRequest(sharedPreparation.pageRequestId).catch(fail);return false;
    }
    if(sharedPreparation){showPreparation(sharedPreparation);return true;}
    selectSheetTask(taskId);sheetAuthorization=null;sheetPageRequest=null;
    const row=installedRow(),info=candidateFor(row),manifest=info?.manifest,sites=manifest?.siteOrigins;
    // A new explicit review ends the prior revision rejection, not any run or its receipt.
    if(taskNotices.get(identity(row))?.message===manualRevisionMessage){
      taskNotices.delete(identity(row));renderTaskStatus();
    }
    const v2Params=manifest?.paramsSchemaVersion===2;
    const compactParamsLayout=usesCompactParams(v2Params,manifest);
    const page=siteTarget(sites);
    const target=page?{mode:'current',page}:sites?.length?{mode:'owned',url:sites[0]+'/'}:null;
    // Default the target once. Only the person's Run click can open the tab.
    myView.data.taskRunSheet={identity:taskIdentity(row),title:manifest?.title,
      source:'my',phase:'editing',trigger,description:manifest?.description,status:'',v2Params,compactParamsLayout,
      ...(target?{target}:{})};
    update();
    // Discovery is read-only. A cross-host preparation is also enforced again
    // by Authority, even if this asynchronous hint has not reached the UI yet.
    void inspectPreparation(null,{show:true}).catch(error=>{
      if(!disposed&&sequence===sheetSequence&&myView.data.taskRunSheet)sheetStatus(formatTaskError(error));
    });
    return true;
  });
  registerAction('taskSheetClose',()=>{
    if(myView.data.taskRunSheet?.pageRequestId)dismissedPageRequests.add(myView.data.taskRunSheet.pageRequestId);
    rememberParams();persistParams();sheetSequence++;sheetBusy=false;sheetValidation=null;sheetPageRequest=null;
    myView.project('taskRunSheet',null);update();
  });
  registerAction('taskSheetRuntimeRecoveryClick',async(event,expected,action)=>{
    const sheet=myView.data.taskRunSheet,sequence=sheetSequence;
    const row=installedRow(),recovery=runtimeRecovery(row,candidateFor(row));
    if(!event?.isTrusted||sheetBusy||working||disposed||sheet?.source!=='my'||sheet.phase!=='editing'||
      running||host.currentRun||sharedPreparation||!recovery||recovery!==action||
      !sameInstallation(sheet.identity,expected)||!sameInstallation(taskIdentity(row),expected))return false;
    const current=()=>!disposed&&sequence===sheetSequence&&myView.data.taskRunSheet?.source==='my';
    const recoveryStatus=status=>{
      if(!current())return;
      myView.data.taskRunSheet={...myView.data.taskRunSheet,recoveryStatus:status,busy:sheetBusy};
      update();
    };
    const validate=()=>{
      if(!current()||!sameInstallation(expected,taskIdentity(installedRow())))
        throw {code:'E_TASK_CHANGED',message:'任务安装身份已变化，请重新打开核对'};
      if(working||running||host.currentRun||sharedPreparation)
        throw {code:'E_TASK_BUSY',message:'已有任务或共享准备，请先核对原操作'};
    };
    sheetBusy=true;rememberParams();persistParams();
    recoveryStatus(recovery==='edit'?'正在准备开发草稿…':'正在打开此版本的任务目录…');
    try{
      await inspectPreparation();validate();
      if(runtimeRecovery(installedRow(),candidateFor(installedRow()))!==recovery)
        throw {code:'E_TASK_CHANGED',message:'任务验证状态已变化，请核对当前可用操作'};
      if(recovery==='edit'){
        if(!await fork(event,{validate})){
          recoveryStatus('未打开开发草稿，已保留参数。可以重试。');return false;
        }
      }else await openCatalogTaskReview(row.taskId,row.version);
      if(current())myView.actions.taskSheetClose();
      return true;
    }catch(error){recoveryStatus('未完成恢复：'+formatTaskError(error));return false;}
    finally{if(current()){sheetBusy=false;myView.data.taskRunSheet={...myView.data.taskRunSheet,busy:false};update();}}
  });
  registerAction('taskSheetPrepareClick',prepareSheet);
  registerAction('taskSheetReprepareClick',event=>{
    const sheet=myView.data.taskRunSheet;
    if(!event?.isTrusted||sheetBusy||!sheet?.reprepareAllowed||!sheet.pageRequestId)return;
    const sequence=sheetSequence,id=sheet.preparationId;
    const current=()=>!disposed&&sequence===sheetSequence&&myView.data.taskRunSheet?.preparationId===id;
    sheetBusy=true;sheetStatus('正在核对从未执行的原请求；不会创建网页或发送。');
    void client.request('repreparePageTaskRequest',{requestId:sheet.pageRequestId,expectedPreparationId:id}).then(reply=>{
      if(!current())return;
      if(reply?.request?.requestId!==sheet.pageRequestId||!reply.preparation||reply.request.approvalAllowed!==true||
        reply.preparation.preparationId!==reply.request.preparationId||reply.preparation.preparationId===id)
        throw {code:'E_OUTCOME_UNKNOWN',message:'新准备未可靠读回；只查询同一原请求'};
      bindPageApproval(reply.request);showPreparation(reply.preparation,reply.snapshot,reply.settled);
    }).catch(error=>{if(current())sheetStatus(formatTaskError(error)+'；请关闭并打开原网页请求核对，勿重建请求。','unknown');})
      .finally(()=>{if(!disposed&&sequence===sheetSequence){sheetBusy=false;
        if(myView.data.taskRunSheet){myView.data.taskRunSheet={...myView.data.taskRunSheet,busy:false};myView.publish();}}});
  });
  registerAction('taskSheetConfirmClick',(event,expected)=>{
    const sheet=myView.data.taskRunSheet;
    if(!event?.isTrusted||sheetBusy||sheet?.phase!=='prepared'||sheet.recoveryOnly||!sharedPreparation||
      sharedPreparation.preparationId!==sheet.preparationId||!sameInstallation(sheet.identity,expected))return false;
    // Invalidate synchronously before any permission or persistence awaits.
    sheetStatus('正在复核原准备；只提交一次。','submitted');
    if(run(event,null,expected,sharedPreparation)!==true)
      sheetStatus(ui('task-status').text||'未提交，请查询或取消原准备。','prepared');
    return false;
  });
  registerAction('taskSheetQueryClick',event=>{
    const id=myView.data.taskRunSheet?.preparationId;
    if(!event?.isTrusted||sheetBusy||!id)return;
    const sequence=sheetSequence;
    const current=()=>!disposed&&sequence===sheetSequence&&myView.data.taskRunSheet?.preparationId===id;
    sheetBusy=true;
    myView.data.taskRunSheet={...myView.data.taskRunSheet,busy:true};myView.publish();
    void inspectPreparation(id,{show:true}).then(reply=>{
      if(current()&&!reply)sheetStatus('原准备尚未查明；保留身份，可取消同一准备。','unknown');
    }).catch(error=>{if(current())sheetStatus(formatTaskError(error),'unknown');}).finally(()=>{
      if(current()){sheetBusy=false;myView.data.taskRunSheet={...myView.data.taskRunSheet,busy:false};myView.publish();}});
  });
  registerAction('taskSheetCancelClick',event=>{
    const id=myView.data.taskRunSheet?.preparationId;
    if(!event?.isTrusted||sheetBusy||!id)return;
    const sequence=sheetSequence;
    const current=()=>!disposed&&sequence===sheetSequence&&myView.data.taskRunSheet?.preparationId===id;
    sheetBusy=true;
    myView.data.taskRunSheet={...myView.data.taskRunSheet,busy:true};myView.publish();
    void client.request('cancelTaskRun',{preparationId:id}).then(()=>{
      if(current())return inspectPreparation(id);
    }).then(reply=>{
      if(!current())return;
      if(reply?.preparation)showPreparation(reply.preparation,reply.snapshot,reply.settled);
      else sheetStatus('停止已请求；不代表撤销网页效果，请查询原请求确认资源释放。','submitted');
    }).catch(error=>{if(current())sheetStatus(formatTaskError(error),'unknown');}).finally(()=>{
      if(current()){sheetBusy=false;myView.data.taskRunSheet={...myView.data.taskRunSheet,busy:false};myView.publish();}});
  });
  registerAction('taskSheetStopClick',event=>myView.actions.taskSheetCancelClick?.(event));
  registerAction('taskStopClick',event=>{
    const control=ownedRunControl();
    if(event?.isTrusted&&control?.runId)return stopOwnedTask(control);
  });
  registerAction('taskSheetStopOwnedClick',(event,token,sequence)=>{
    const control=ownedRunControl(),sheet=myView.data.taskRunSheet;
    if(event?.isTrusted&&sheet?.source==='my'&&sequence===sheetSequence&&control?.manual&&control.token===token&&
      sameInstallation(control.installation,sheet.identity))return stopOwnedTask(control);
  });
  registerAction('taskSheetReviewOutcomeClick',(event,runId,sequence)=>{
    const sheet=myView.data.taskRunSheet,review=myView.data.taskSheetOutcomeReview;
    if(!event?.isTrusted||disposed||working||running||host.currentRun||sheet?.source!=='my'||sheet.phase!=='editing'||
      sequence!==sheetSequence||review?.runId!==runId||!review.required||!review.canConfirm||
      !sameInstallation(sheet.identity,taskIdentity(installedRow())))return;
    outcomeAcknowledgment={sheet:sequence,runId};update();
  });
  registerAction('taskSheetReconcileClick',async(event,sequence,requestId)=>{
    const review=myView.data.taskSheetReconcile,sheet=myView.data.taskRunSheet;
    if(!event?.isTrusted||disposed||sheet?.source!=='my'||sequence!==sheetSequence||
      review?.sheet!==sequence||review.requestId!==requestId)return;
    const control=requestId?taskRunControl:null;
    if(requestId&&(control?.requestId!==requestId||!control.admissionUncertain||control.queryPending||
      !sameInstallation(control.installation,sheet.identity)))return;
    if(control)control.queryPending=true;
    update();
    try{
      if(control){
        const receipt=await host.reconcileControllerAdmission(requestId);
        if(disposed||taskRunControl!==control||receipt?.requestId!==requestId)return;
        const taskKey=identity(control.installation);
        if(receipt.state==='not-admitted'){
          control.admissionUncertain=false;
          setTaskNotice(taskKey,'原启动已取消，后台确认未接纳。');
        }else if(receipt.admissionState==='admitted'&&receipt.runId&&receipt.retirement?.state==='released'){
          control.admissionUncertain=false;
          control.runId=receipt.runId;
          control.outcomeUncertain=receipt.outcomeUncertain===true;
          setTaskNotice(taskKey,control.outcomeUncertain?unresolvedTaskRunMessage():'原运行已收尾，资源已释放。');
        }else setTaskNotice(taskKey,'原启动尚未确认收尾。请稍后重试取消。');
      }
    }catch{
      if(control&&taskRunControl===control)setTaskNotice(identity(control.installation),'无法确认原启动已收尾。请稍后重试取消。');
    }
    finally{
      if(control)control.queryPending=false;
      if(!disposed){await refreshHistory().catch(fail);update();}
    }
  });
  registerAction('taskRefreshClick',asyncAction(()=>refresh()));
  registerAction('taskCatalogRefreshClick',asyncAction(()=>refresh()));
  registerAction('taskPackageFileChange',asyncAction(async()=>{
    const input=ui('task-package-file');
    try{await importSelectedFiles(input.files,'catalog');}
    finally{
      input.files=null;
      const node=get('task-package-file');if(node)node.value='';
    }
  }));
  registerAction('taskVerifyClick',asyncAction(verify));
  registerAction('taskPublishClick',asyncAction(publish));
  registerAction('taskInstallClick',asyncAction(install));
  const createCandidateButton=developer('task-create-candidate');
  if(createCandidateButton)listeners.push({remove:developerAction(developerView,createCandidateButton,'click',asyncAction(createCandidate))});
  registerAction('taskToggleClick',asyncAction(toggle));
  registerAction('taskViewCodeClick',readInstalledSource);
  registerAction('taskUninstallClick',event=>{
    if(!event?.isTrusted||working||disposed||pendingTaskUninstall||myView.data.taskRunSheet)return;
    const row=installedRow();if(!row)return;
    if(sameInstallation(unknownUninstalls.get(row.taskId),taskIdentity(row)))return;
    if(doc.querySelector?.('dialog[open], [aria-modal="true"], .od-confirm-overlay, [data-opendesk-pending-review]:not([hidden])')){
      fail({code:'E_UI_CONFIRM_BUSY',message:'请先完成或关闭当前审阅'});return;
    }
    pendingTaskUninstall=taskIdentity(row);
    const info=candidateFor(row);
    ui('task-uninstall-summary').text=
      '卸载「'+(info?.manifest.title||row.taskId)+'」v'+row.version+'？将撤销此安装的后续执行资格，相关计划需重新处理。固定源码、运行与结果历史会保留；已发生的网页操作不会回滚。';
    ui('task-uninstall-confirm').hidden=false;
    myView.project('taskUninstallReview',{identity:pendingTaskUninstall,message:ui('task-uninstall-summary').text});
    taskUninstallTimer=setTimeout(()=>{
      dismissTaskUninstall();
      fail({code:'E_REVIEW_EXPIRED',message:'卸载确认已过期，请重新核对当前版本'});
    },TOOL_UI_CONFIRM_TIMEOUT_MS);
    taskUninstallTimer.unref?.();
    update();
  });
  registerAction('taskUninstallCancelClick',()=>{
    dismissTaskUninstall();
    focus('task-uninstall',{preventScroll:true});
    update();
  });
  registerAction('taskUninstallYesClick',asyncAction(async event=>{
    if(!event?.isTrusted||!pendingTaskUninstall)return;
    const selected=installedRow(),pending=pendingTaskUninstall;
    if(!selected||!sameInstallation(taskIdentity(selected),pending)){
      dismissTaskUninstall();
      throw {code:'E_TASK_CHANGED',message:'安装版本已变化，请重新检查后卸载'};
    }
    // Consume before awaiting: late/double confirmation cannot execute twice.
    dismissTaskUninstall();
    await uninstall(pending);
  }));
  registerAction('taskToolsToggle',()=>{
    if(!ui('task-tools').open)dismissTaskUninstall();
  });
  registerAction('taskForkDraftClick',asyncAction(fork));
  const unsubscribePage=currentPageTarget?.subscribe(next=>{
    currentPage=next;update();renderInstalledCards();
    void refreshPageTaskRequests().catch(fail);
  });
  const unsubscribeRun=host.subscribe(value=>{
    if(disposed)return;
    if(value?.runId&&value.runId===activeRunId) {
      const control=taskRunControl;
      if(control?.runId===value.runId){
        if(value.state==='paused_unknown'||value.pendingSettlement||value.retirement?.state==='pending')control.phase='unknown';
        else if(value.state==='stopping')control.phase='stopping';
        else if(terminal.has(value.state))control.phase='settling';
        if(value.state==='paused_unknown'||value.result?.outcome?.error?.code==='E_EFFECT_UNKNOWN')control.outcomeUncertain=true;
      }
      setTaskNotice(runOwnerKey,value.state==='paused_unknown'?unresolvedTaskRunMessage():
        '任务状态：'+(runStateNames[value.state]||value.state||'运行中'));
      if(terminal.has(value.state))refreshHistory().catch(fail);
    }
    renderTaskStatus();update();
  });
  const unsubscribePageTasks=client.subscribePageTasks?.(()=>{void refreshPageTaskRequests().catch(fail);});
  const unsubscribeConn=client.subscribeConnection?.(state=>{if(state.connected){
    refresh().then(()=>refreshHistory()).catch(fail);void refreshPageTaskRequests().catch(fail);
  }else dismissTaskUninstall();});
  const ready=client.ready.then(async()=>{
    await restoreParams().catch(error=>console.warn('Task parameter drafts could not be restored',error));
    if(!disposed){await refresh();await inspectPreparation().catch(error=>console.warn('Task preparation recovery unavailable',error));
      await refreshPageTaskRequests();}
  });
  void ready.catch(fail);
  navigate('tasks',{initial:true});update();
  // Subscribe to cross-document refresh hints only once the instance can be
  // returned and its existing dispose() can own the channel's lifetime.
  updates=!localCatalog&&typeof globalThis.BroadcastChannel==='function'
    ?new globalThis.BroadcastChannel('opendesk-task-catalog-updates-v1'):null;
  updates?.addEventListener?.('message',event=>{
    if(!disposed&&event.data?.type==='catalog-changed')refresh().catch(fail);
  });
  return {navigate,showCatalogPage,refresh,ready,myView,openTaskRunSheet,openPageTaskRequest,
    get busy(){return Boolean(working||sheetBusy||running||pageDiscovery);},
    setWorkflowRunOwner(runId) {
    workflowClaimPending=runId==='pending';
    workflowRunId=runId && runId!=='pending'?runId:null;
    if(!disposed)syncRunDock();
  },connectToolsView(listener) {
    toolsViewListener=listener;
    listener?.(doc.documentElement?.dataset?.opendeskTab==='tools' && !catalogSurface);
  },setToolActive(value) {
    toolActive=Boolean(value);
    if(!disposed)syncRunDock();
  },setScheduledSurfaceActive(value) {
    scheduledSurfaceActive=Boolean(value);
    if(!disposed)syncRunDock();
  },setScheduledRunOwner(runId) {
    scheduledRunId=typeof runId==='string'&&runId?runId:null;
    if(!disposed)syncRunDock();
  },runInstalledForAgent({taskId,params,event,expected,signal,assertWrite}){
    return run(event,{taskId,params,expected,signal,assertWrite});
  },stopAgentTask({taskId,event}){
    if(!event?.isTrusted||disposed||!running||
      runOwnerKey!==identity(installed.find(row=>row.taskId===taskId)))
      throw Object.assign(new Error('未找到该任务正在运行的有效执行槽'),{code:'E_RUN_NOT_ACTIVE'});
    if(agentStopRequested)return Promise.resolve({requested:true,pending:true});
    agentStopRequested=true;
    if(activeRunId&&host.currentRun===activeRunId)
      return host.stop({runId:activeRunId,controller:true,reason:'E_CANCELLED'});
    // No runId yet: run() checks this flag before host.start, then cancels
    // the late claim if the RPC already crossed the RunHost boundary.
    return Promise.resolve({requested:true,pending:agentStartSubmitted});
  },async openTaskReview(taskId,{assertAuthorized=()=>{}}={}) {
    if(!validTaskId(taskId))throw {code:'E_SCHEMA',message:'任务标识无效'};
    await client.ready;
    await refresh();
    await assertAuthorized();
    if(disposed)return false;
    if(installed.some(row=>row.taskId===taskId))return this.focusInstalledTask(taskId);
    if(catalogSurface){selectTaskReview(taskId);return true;}
    await openCatalogTaskReview(taskId);
    return true;
  },focusInstalledTask(taskId) {
    // Selecting an installed task for management is safe even when it is disabled.
    // The Run button is gated separately by the installed enabled state.
    const selectedRow=installed.find(row=>row.taskId===taskId);
    if(disposed||!selectedRow)return false;
    if(navigate('tasks')===false)return false;
    // A manager handoff must not leave its explicitly selected task filtered out.
    localQuery='';ui('local-discover-search').value='';
    setTaskManagementMode(false);
    ui('task-installed-list').value=taskId;
    renderInstalledSelection();
    return true;
  },receiveDraft(sourceUtf8) {
    if(disposed || catalogSurface || typeof importDraft !== 'function')throw {code:'E_HOST_NOT_FOUND',message:'Sidebar 编辑器不可用'};
    const applied=importDraft(sourceUtf8);
    if(applied?.then)return applied.then(() => {if(!disposed)navigate('develop');});
    navigate('develop');
  },dispose() {
    if(disposed)return;disposed=true;
    dismissTaskUninstall();myView.project('taskInspection',null);
    permissionSequence++;permissionConsent.dispose();
    unsubscribePage?.();unsubscribeRun?.();unsubscribeConn?.();unsubscribePageTasks?.();
    for(const {remove} of listeners)remove();
    listeners.length=0;updates?.close?.();
  }};
}
