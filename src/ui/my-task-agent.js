import {requireLegacyTaskParams,validateManifestTaskParams} from '../platform/tasks/contract.js';
import {createConversationSession} from './conversation/session.js';
import {validateScheduleInput} from '../platform/tasks/schedule-contract.js';
import {nextScheduleAt} from '../platform/tasks/schedule-time.js';
import {permissionPattern} from '../environment.js';
import {decodeValue} from '../platform/page-port/codec.js';
import {presentTaskValue} from './task-run-diagnostics.js';

const fail=(code,message)=>Object.assign(new Error(message),{code});
const allowed=new Set(['list_tasks','get_task','task_history','recent_runs','run_task','stop_task',
  'set_task_enabled','list_schedules','get_schedule','schedule_history',
  'create_schedule','change_schedule','edit_schedule']);
const changes=new Set(['run_task','stop_task','set_task_enabled','create_schedule','change_schedule','edit_schedule']);
const scheduleEditKeys=new Set(['title','params','targetUrl','timezone','triggerKind',
  'triggerSpec','paused','openIfMissing','misfirePolicy','startDeadlineMs']);
const scheduleIdentityKeys=['scheduleId','generation','taskId','version','manifestHash',
  'sourceHash','installationId','taskGeneration','revision'];
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const clip=(value,max=300)=>String(value??'').slice(0,max);
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&
  (Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null));
const requireString=(value,label,max=160)=>{
  if(typeof value!=='string'||!value.trim()||value.length>max)
    throw fail('E_AI_SCHEMA',label+'缺失或过长');
  return value.trim();
};
const requireId=(value,name)=>requireString(value,name,120);
const limited=(value,limit=8)=>Number.isInteger(value)&&value>=1&&value<=limit?value:limit;
const stopCheck=signal=>{if(signal?.aborted)throw fail('E_CANCELLED','已停止 AI 后续操作；已启动的任务不会被自动停止');};
const isTerminal=state=>['completed','failed','stopped','interrupted','paused_unknown'].includes(state);

export function validateMyTaskAgentProposal(proposal){
  if(!plain(proposal)||Object.keys(proposal).some(key=>!['actions','question'].includes(key)))
    throw fail('E_AI_SCHEMA','AI 返回了不受支持的操作结构');
  if(typeof proposal.question==='string'&&!Object.hasOwn(proposal,'actions'))
    return {question:requireString(proposal.question,'问题',800),actions:[]};
  if(!Array.isArray(proposal.actions)||proposal.actions.length<1||proposal.actions.length>4)
    throw fail('E_AI_SCHEMA','AI 每轮只能提出一至四个受控操作');
  let writes=0;
  const actions=proposal.actions.map(item=>{
    if(!plain(item)||!allowed.has(item.type))throw fail('E_AI_SCHEMA','包含不受支持的 AI 任务操作');
    const fields={
      list_tasks:['type','query','currentPageOnly'],get_task:['type','taskId'],task_history:['type','taskId','limit'],
       recent_runs:['type','limit'],
      run_task:['type','taskId','params'],stop_task:['type','taskId'],
      set_task_enabled:['type','taskId','enabled'],list_schedules:['type'],
      get_schedule:['type','scheduleId'],schedule_history:['type','scheduleId','limit'],
      create_schedule:['type','taskId','title','params','targetUrl','timezone','triggerKind','triggerSpec','paused'],
      change_schedule:['type','scheduleId','operation'],
      edit_schedule:['type','scheduleId','changes']
    }[item.type];
    if(Object.keys(item).some(key=>!fields.includes(key)))
      throw fail('E_AI_SCHEMA','操作包含未授权的额外参数');
    if(changes.has(item.type))writes++;
    if(['get_task','task_history','run_task','stop_task','set_task_enabled','create_schedule'].includes(item.type))
      requireId(item.taskId,'任务 ID');
    if(['get_schedule','schedule_history','change_schedule','edit_schedule'].includes(item.type))
      requireId(item.scheduleId,'计划 ID');
    if(item.query!==undefined)requireString(item.query,'搜索词',200);
    if(item.currentPageOnly!==undefined&&typeof item.currentPageOnly!=='boolean')
      throw fail('E_AI_SCHEMA','当前网页筛选条件必须是布尔值');
    if(item.taskId!==undefined)requireId(item.taskId,'任务 ID');
    if(item.scheduleId!==undefined)requireId(item.scheduleId,'计划 ID');
    if(item.limit!==undefined&&(!Number.isInteger(item.limit)||item.limit<1||item.limit>8))
      throw fail('E_AI_SCHEMA','历史数量超出范围');
    if(['run_task','create_schedule'].includes(item.type)&&!plain(item.params))
      throw fail('E_AI_SCHEMA','任务参数必须是明确的对象');
    if(item.type==='set_task_enabled'&&typeof item.enabled!=='boolean')
      throw fail('E_AI_SCHEMA','启停状态必须明确');
    if(item.type==='change_schedule'&&!['pause','resume','delete'].includes(item.operation))
      throw fail('E_AI_SCHEMA','计划操作仅支持暂停、恢复或删除');
    if(item.type==='create_schedule'){
      for(const key of ['title','targetUrl','timezone','triggerKind'])
        requireString(item[key],key,2048);
      if(!plain(item.triggerSpec)||typeof item.paused!=='boolean')
        throw fail('E_AI_SCHEMA','计划时间规则或暂停状态不完整');
    }
    if(item.type==='edit_schedule'){
      const patch=item.changes;
      if(!plain(patch)||!Object.keys(patch).length||
        Object.keys(patch).some(key=>!scheduleEditKeys.has(key))||
        JSON.stringify(patch).length>9000)
        throw fail('E_AI_SCHEMA','计划编辑必须包含受支持的非空修改字段');
      for(const key of ['title','targetUrl','timezone','triggerKind'])
        if(Object.hasOwn(patch,key))requireString(patch[key],key,2048);
      if(Object.hasOwn(patch,'params')&&!plain(patch.params)||
        Object.hasOwn(patch,'triggerSpec')&&!plain(patch.triggerSpec))
        throw fail('E_AI_SCHEMA','参数和触发规则必须是明确的对象');
      for(const key of ['paused','openIfMissing'])
        if(Object.hasOwn(patch,key)&&typeof patch[key]!=='boolean')
          throw fail('E_AI_SCHEMA',key+'必须是布尔值');
      if(Object.hasOwn(patch,'misfirePolicy')&&
        !['skip','latest-within-hour'].includes(patch.misfirePolicy)||
        Object.hasOwn(patch,'startDeadlineMs')&&
        (!Number.isSafeInteger(patch.startDeadlineMs)||patch.startDeadlineMs<60000||
          patch.startDeadlineMs>3600000))
        throw fail('E_AI_SCHEMA','计划补偿规则或截止时间不合法');
    }
    return structuredClone(item);
  });
  if(writes>1)throw fail('E_AI_SCHEMA','每轮最多确认一项可能产生副作用的操作');
  return {actions,question:null};
}

// Only verified Host/Controller observations become agent context. LLM output
// can propose an operation but never acquires a Client, Chrome or RunHost handle.
export function createMyTaskAgent({client,taskWorkbench,provider,currentPageTarget,
  api=globalThis.chrome,onScheduleChange=()=>{}}){
  if(!client?.request||!taskWorkbench?.runInstalledForAgent||!provider?.request)
    throw fail('E_AI_UNAVAILABLE','现有任务、Provider 或 RunHost 尚未连接');
  // My's business approvals and RunHost effects remain private to this agent.
  // The shared Session is the only owner of its chat messages, draft and open state.
  const chatSession=createConversationSession({identity:provider.identity?.()||{
    consumerId:'tasks',instanceId:'my-agent-'+crypto.randomUUID(),
    hostInstanceId:'standalone-my-agent'},rowsLimit:32});
  let snapshot={open:false,rows:[],draft:'',status:'idle',pending:null,step:'',busy:false,technical:''};
  const subscribers=new Set();
  let disposed=false,session=null,verifiedHistory=[];
  const publish=patch=>{
    if(disposed)return;
    const {open,draft,rows,...business}=patch;
    const uiPatch={};
    if(Object.hasOwn(patch,'open'))uiPatch.open=open;
    if(Object.hasOwn(patch,'draft'))uiPatch.draft=draft;
    if(Object.hasOwn(patch,'rows'))uiPatch.rows=rows;
    if(Object.keys(uiPatch).length)chatSession.update(uiPatch);
    const current=chatSession.getSnapshot();
    snapshot={...snapshot,...business,open:current.open,draft:current.draft,rows:current.rows};
    for(const listener of [...subscribers])listener();
  };
  const add=(speaker,message)=>{
    if(disposed)return;
    chatSession.append(speaker,clip(message,2400));
    publish({});
  };
  const currentPage=()=>{
    const row=currentPageTarget?.snapshot;
    return row?.status==='available'?{origin:row.origin,url:clip(row.url,2048)}:
      {status:row?.status||'unknown'};
  };
  const catalog=async()=>await client.request('listTaskCatalog',{});
  const tasks=async()=>{const result=await catalog();return {
    installed:result.installed||[],catalog:result.catalog||[]
  };};
  const taskInfo=(data,id)=>{
    const row=data.installed.find(value=>value.taskId===id);
    if(!row)throw fail('E_TASK_NOT_FOUND','没有找到已安装任务：'+id);
    const candidate=data.catalog.find(v=>v.taskId===row.taskId&&v.version===row.version);
    if(!candidate||candidate.manifestHash!==row.manifestHash)
      throw fail('E_REVISION','安装的任务版本或清单已变化，请刷新任务');
    return {row,candidate};
  };
  const pinned=row=>({version:row.version,manifestHash:row.manifestHash,
    generation:row.generation,installationId:row.installationId});
  const assertPinned=(row,expected)=>{
    if(expected&&(!row||Object.keys(expected).some(key=>row[key]!==expected[key])))
      throw fail('E_REVISION','任务或计划在确认期间已变化，请重新检查并确认');
  };
  const summarizeTask=({row,candidate})=>({
    taskId:row.taskId,title:clip(candidate.manifest?.title||row.taskId,100),
    description:clip(candidate.manifest?.description,220),
    enabled:row.enabled===true,version:row.version,
    stage:candidate.stage,siteOrigins:candidate.manifest?.siteOrigins||[],
    paramsSchema:candidate.manifest?.paramsSchema
  });
  // Both task histories derive evidence exclusively from the Controller journal.
  const describeRun=(run,results)=>{
    const result=results.find(row=>row.runId===run.runId);
    let outcome='结果尚未持久化';
    if(result?.outcome?.ok){
      try{outcome=clip(presentTaskValue(decodeValue(result.outcome.valueWire)).text,280);}
      catch{outcome='结果格式暂不可读取';}
    }else if(result?.outcome?.error)
      outcome=clip(result.outcome.error?.message||result.outcome.error?.code,240);
    else if(result?.outcome?.ok===false)outcome='任务失败，但未返回具体错误原因';
    return {runId:run.runId,state:run.state,outcome,
      hasError:result?.outcome?.ok===false,hasResult:Boolean(result?.outcome)};
  };
  async function runHistory(taskId,limit){
    const {row}=taskInfo(await tasks(),taskId);
    const journal=await client.controller.snapshotControllerRun({});
    return (journal.runs||[]).filter(v=>v.revision?.scriptId===row.scriptId)
      .slice(-limited(limit)).reverse().map(run=>describeRun(run,journal.results||[]));
  }
  async function recentRuns(limit){
    // Only catalog-verified installed tasks. Workflow and unrelated scripts
    // must never be misidentified as task executions in the AI response.
    const data=await tasks(),byScript=new Map();
    for(const row of data.installed){
      const verified=data.catalog.find(v=>v.taskId===row.taskId&&
        v.version===row.version&&v.manifestHash===row.manifestHash);
      if(verified&&typeof row.scriptId==='string'&&row.scriptId)
        byScript.set(row.scriptId,{taskId:row.taskId,
          title:clip(verified.manifest?.title||row.taskId,100)});
    }
    const journal=await client.controller.snapshotControllerRun({});
    return (journal.runs||[]).filter(run=>byScript.has(run.revision?.scriptId))
      .slice(-limited(limit)).reverse().map(run=>({
        ...byScript.get(run.revision.scriptId),...describeRun(run,journal.results||[])
      }));
  }
  async function schedules(){const result=await client.request('listSchedules',{});return result.schedules||[];}
  const schedulePin=row=>Object.fromEntries(scheduleIdentityKeys.map(key=>[key,row[key]]));
  // LLM observations omit stored parameter values, owner tokens and installation
  // records. Edit is an allowlisted patch merged with the persisted Host record.
  const summarizeSchedule=row=>({
    scheduleId:row.scheduleId,title:row.title,taskId:row.taskId,version:row.version,
    generation:row.generation,paused:row.paused,timezone:row.timezone,
    triggerKind:row.triggerKind,triggerSpec:row.triggerSpec,
    nextDueAt:row.nextDueAt??null,targetUrl:row.targetUrl,
    openIfMissing:row.openIfMissing,misfirePolicy:row.misfirePolicy,
    startDeadlineMs:row.startDeadlineMs,needsAttention:row.needsAttention,
    parameterNames:Object.keys(row.params||{}).slice(0,16)
  });
  const buildScheduleEdit=(before,patch)=>validateScheduleInput({
    scheduleId:before.scheduleId,expectedGeneration:before.generation,
    title:patch.title??before.title,
    taskId:before.taskId,version:before.version,manifestHash:before.manifestHash,
    sourceHash:before.sourceHash,installationId:before.installationId,
    taskGeneration:before.taskGeneration,
    ...(before.revision==null?{}:{revision:before.revision}),
    ...(before.owner?{owner:before.owner}:{}),
    params:{...before.params,...(patch.params||{})},
    targetUrl:patch.targetUrl??before.targetUrl,
    openIfMissing:patch.openIfMissing??before.openIfMissing,
    timezone:patch.timezone??before.timezone,
    triggerKind:patch.triggerKind??before.triggerKind,
    triggerSpec:patch.triggerSpec??before.triggerSpec,
    misfirePolicy:patch.misfirePolicy??before.misfirePolicy,
    startDeadlineMs:patch.startDeadlineMs??before.startDeadlineMs,
    paused:patch.paused??before.paused
  });
  async function read(action){
    switch(action.type){
      case 'list_tasks': {
        const data=await tasks(),origin=currentPage().origin;
        const rows=data.installed.slice(0,100).map(row=>{
          const candidate=data.catalog.find(c=>c.taskId===row.taskId&&
            c.version===row.version&&c.manifestHash===row.manifestHash);
          return candidate?summarizeTask({row,candidate}):{
            taskId:row.taskId,title:row.taskId,description:'安装记录需要核查',
            enabled:false,version:row.version,stage:'needs_attention',siteOrigins:[]
          };
        });
        const mapped=rows.map(({paramsSchema,...v})=>({...v,
          appliesToCurrentPage:Boolean(origin&&v.enabled&&v.siteOrigins.includes(origin))}));
        const needle=action.query?.trim().toLocaleLowerCase();
        const filtered=mapped.filter(v=>(!action.currentPageOnly||v.appliesToCurrentPage)&&
          (!needle||(v.title+' '+v.description+' '+v.taskId).toLocaleLowerCase().includes(needle)));
        filtered.sort((a,b)=>Number(b.appliesToCurrentPage)-Number(a.appliesToCurrentPage));
        return {total:data.installed.length,matches:filtered.length,origin,
          items:filtered.slice(0,30)};
      }
      case 'get_task':return summarizeTask(taskInfo(await tasks(),action.taskId));
      case 'task_history':return {taskId:action.taskId,
        records:await runHistory(action.taskId,action.limit)};
      case 'recent_runs':return {records:await recentRuns(action.limit)};
      case 'list_schedules':return {schedules:(await schedules()).slice(0,100).map(summarizeSchedule)};
      case 'get_schedule': {
        const row=(await schedules()).find(v=>v.scheduleId===action.scheduleId);
        if(!row)throw fail('E_SCHEDULE_NOT_FOUND','找不到该计划：'+action.scheduleId);
        return summarizeSchedule(row);
      }
      case 'schedule_history': {
        const row=(await schedules()).find(v=>v.scheduleId===action.scheduleId);
        if(!row)throw fail('E_SCHEDULE_NOT_FOUND','找不到该计划：'+action.scheduleId);
        const history=await client.request('listScheduleHistory',{
          scheduleId:action.scheduleId,offset:0,limit:limited(action.limit)});
        return {scheduleId:action.scheduleId,
          records:(history?.history||[]).slice(0,8).map(v=>({
            fireId:v.fireId,status:v.status,scheduledAt:v.scheduledAt,
            error:clip(v.error?.message||v.error,180)
          }))};
      }
      default:throw fail('E_AI_SCHEMA','该操作需要单次用户确认');
    }
  }
  // This timestamp comes from the independently reloaded Scheduler record,
  // never from an AI estimate or a local prediction of the next alarm.
  const describeNextDueAt=row=>{
    if(row.paused)return '已暂停，无下次触发';
    if(!Number.isFinite(row.nextDueAt))return '尚不可核实，请在计划页面确认';
    try{
      return new Intl.DateTimeFormat('zh-CN',{
        timeZone:row.timezone,year:'numeric',month:'2-digit',day:'2-digit',
        hour:'2-digit',minute:'2-digit',hourCycle:'h23'
      }).format(new Date(row.nextDueAt))+'（'+row.timezone+'）';
    }catch{return '暂时无法显示，请在计划页面核对';}
  };
  const summarizeWrite=(action,receipt)=>{
    switch(action.type){
      case 'run_task':return receipt.hasError
        ?'任务「'+action.taskId+'」执行返回错误。'+
          (receipt.runId?'运行编号：'+receipt.runId+'。 ':'')+
          '错误：'+clip(receipt.result,400)
        :!receipt.verified
          ?'任务「'+action.taskId+'」已提交但终态尚未核实。'+
            (receipt.runId?'运行编号：'+receipt.runId+'。 ':'')+
            '请在运行历史中确认，不要直接重试。'
          :'任务「'+action.taskId+'」已结束本次执行，状态：'+
        ({completed:'成功',failed:'失败',stopped:'已停止',interrupted:'中断',
          paused_unknown:'结果待核对'}[receipt.state]||clip(receipt.state,70))+
        '。'+(receipt.runId?'运行编号：'+receipt.runId+'。 ':'')+
        (receipt.result?'结果：'+clip(receipt.result,400):'请在运行记录核对最终结果。');
      case 'stop_task':return '已请求停止任务「'+action.taskId+'」。请查看运行记录确认最终状态。';
      case 'set_task_enabled':return '任务「'+action.taskId+'」'+
        (receipt.enabled?'已启用':'已停用')+'，已重新读取任务状态。';
      case 'create_schedule':return '计划「'+receipt.title+'」已保存并重新读取验证。'+
        '计划编号：'+receipt.scheduleId+'；状态：'+(receipt.paused?'已暂停':'已启用')+'。';
      case 'change_schedule':return '计划「'+action.scheduleId+'」'+
        ({pause:'已暂停',resume:'已恢复',delete:'已删除'})[action.operation]+
        '，已重新读取计划列表验证。';
      case 'edit_schedule':return '计划「'+receipt.title+'」已更新并重新读取验证。'+
        '计划编号：'+receipt.scheduleId+'；版本代次：'+receipt.generation+
        '；状态：'+(receipt.paused?'已暂停':'已启用')+
        '；下次触发：'+describeNextDueAt(receipt)+'。';
      default:return '操作已返回真实执行回执。';
    }
  };
  const explain=action=>{
    switch(action.type){
      case 'run_task':return '运行已安装任务 '+action.taskId+'；参数 '+clip(JSON.stringify(action.params),700);
      case 'stop_task':return '停止当前正在运行的任务 '+action.taskId+'（不同于停止 AI）';
      case 'set_task_enabled':return (action.enabled?'启用':'停用')+'任务 '+action.taskId;
      case 'create_schedule':return '创建计划「'+action.title+'」：'+action.taskId+
        ' · '+action.targetUrl+' · '+action.timezone+' · '+action.triggerKind+
        ' '+clip(JSON.stringify(action.triggerSpec),300);
      case 'change_schedule':return ({pause:'暂停',resume:'恢复',delete:'删除'})[action.operation]+
        '计划 '+action.scheduleId;
      case 'edit_schedule':return '编辑已有计划 '+action.scheduleId+'；修改内容 '+
        clip(JSON.stringify(action.changes),1000);
      default:return action.type;
    }
  };
  async function write(action,event,signal,expected=null,authorization=null){
    stopCheck(signal);
    if(!event?.isTrusted)throw fail('E_USER_GESTURE','只有点击可信确认按钮才能修改真实任务或计划');
    const assertWrite=async()=>{
      await authorization?.assertWrite?.();
      stopCheck(signal);
    };
    if(action.type==='run_task'){
      // TaskWorkbench checks existing site grants; it does not request new
      // Chrome permissions after this asynchronous model-authorization check.
      await assertWrite();
      const completed=await taskWorkbench.runInstalledForAgent({
        taskId:action.taskId,params:action.params,event,expected,signal,assertWrite});
      const history=await runHistory(action.taskId,3);
      const observed=history.find(v=>v.runId===completed.runId);
      if(!observed||!observed.hasResult)throw fail('E_OUTCOME_UNKNOWN','任务已提交，但尚未读取到持久结果；请核查历史，不要重新运行');
      return {taskId:action.taskId,runId:completed.runId,state:observed.state,
        result:observed.outcome,hasError:observed.hasError,
        verified:isTerminal(observed.state)&&observed.hasResult};
    }
    if(action.type==='stop_task'){
      await assertWrite();
      const stopped=await taskWorkbench.stopAgentTask({taskId:action.taskId,event});
      return {taskId:action.taskId,stopRequested:true,
        note:'停止请求已发出，需通过运行历史核对最终状态',receipt:clip(stopped?.state||'',60)};
    }
    if(action.type==='set_task_enabled'){
      const {row,candidate}=taskInfo(await tasks(),action.taskId);
      assertPinned(row,expected);
      if(row.enabled===action.enabled)return {taskId:row.taskId,enabled:row.enabled,unchanged:true};
      const patterns=candidate.manifest.siteOrigins.map(origin=>permissionPattern(origin));
      if(action.enabled&&!await api.permissions.contains({origins:patterns}))
        throw fail('E_PERMISSION','网站访问权限不足，请先使用原任务管理界面授权');
      await assertWrite();
      await client.request('setInstalledTaskEnabled',{
        taskId:row.taskId,version:row.version,enabled:action.enabled,
        expectedGeneration:row.generation??null,expectedInstallationId:row.installationId??null
      });
      const verified=taskInfo(await tasks(),action.taskId).row;
      if(verified.enabled!==action.enabled)throw fail('E_OUTCOME_UNKNOWN','任务启停结果需要重新核对');
      return {taskId:row.taskId,enabled:verified.enabled,verified:true};
    }
    if(action.type==='create_schedule'){
      const {row,candidate}=taskInfo(await tasks(),action.taskId);
      assertPinned(row,expected);
      if(row.enabled!==true||candidate.stage!=='available'||!row.installationId)
        throw fail('E_PERMISSION','计划要求已启用、已验证且具安装身份的任务');
      requireLegacyTaskParams(candidate.manifest);
      const params=validateManifestTaskParams(candidate.manifest,action.params);
      const resolved=await client.request('resolveInstalledTask',{taskId:row.taskId});
      if(resolved.version!==row.version||resolved.manifestHash!==row.manifestHash||
        resolved.installationId!==row.installationId||resolved.generation!==row.generation)
        throw fail('E_REVISION','保存前任务安装身份发生变化');
      const target=new URL(action.targetUrl);
      if(!candidate.manifest.siteOrigins.includes(target.origin))
        throw fail('E_TARGET','计划目标网站不在固定任务允许的网站范围');
      if(!await api.permissions.contains({origins:[permissionPattern(action.targetUrl)]}))
        throw fail('E_PERMISSION','创建计划前须使用原计划界面授予网站访问权限');
      const input=validateScheduleInput({
        title:action.title.trim(),taskId:resolved.taskId,version:resolved.version,
        manifestHash:resolved.manifestHash,sourceHash:resolved.contentHash,
        installationId:resolved.installationId,taskGeneration:resolved.generation,
        params,targetUrl:action.targetUrl,openIfMissing:false,
        timezone:action.timezone,triggerKind:action.triggerKind,triggerSpec:action.triggerSpec,
        misfirePolicy:'skip',startDeadlineMs:300000,paused:action.paused
      });
      await assertWrite();
      const saved=await client.request('saveSchedule',input);
      const actual=(await schedules()).find(p=>p.scheduleId===saved?.scheduleId);
      if(!actual||actual.scheduleId!==saved?.scheduleId||actual.generation!==1||
        ['taskId','version','manifestHash','sourceHash','installationId','taskGeneration',
          'title','params','targetUrl','timezone','triggerKind','triggerSpec','paused',
          'openIfMissing','misfirePolicy','startDeadlineMs'].some(key=>!equal(actual[key],input[key])))
        throw fail('E_OUTCOME_UNKNOWN','计划写入结果尚未核实；请刷新计划列表，勿重复创建');
      onScheduleChange();
      return {scheduleId:actual.scheduleId,title:actual.title,paused:actual.paused,verified:true};
    }
    if(action.type==='change_schedule'){
      const before=(await schedules()).find(p=>p.scheduleId===action.scheduleId);
      if(!before)throw fail('E_SCHEDULE_NOT_FOUND','该计划不存在，未执行修改');
      assertPinned(before,expected);
      if((action.operation==='pause'&&before.paused)||(action.operation==='resume'&&!before.paused))
        return {scheduleId:before.scheduleId,paused:before.paused,unchanged:true};
      await assertWrite();
      await client.request('changeSchedule',{scheduleId:before.scheduleId,
        expectedGeneration:before.generation,action:action.operation});
      const after=(await schedules()).find(p=>p.scheduleId===before.scheduleId);
      const verified=action.operation==='delete'?!after:
        Boolean(after&&after.generation===before.generation+1&&
          after.taskId===before.taskId&&after.paused===(action.operation==='pause'));
      if(!verified)throw fail('E_OUTCOME_UNKNOWN','计划修改结果无法确认；请刷新后再决定，不要重复提交');
      onScheduleChange();
      return {scheduleId:before.scheduleId,operation:action.operation,verified:true};
    }
    if(action.type==='edit_schedule'){
      const before=(await schedules()).find(row=>row.scheduleId===action.scheduleId);
      if(!before)throw fail('E_SCHEDULE_NOT_FOUND','该计划已不存在，未执行编辑');
      assertPinned(before,expected);
      const {row,candidate}=taskInfo(await tasks(),before.taskId);
      if(!row.enabled||candidate.stage!=='available')
        throw fail('E_PERMISSION','固定任务未启用或不再可用，禁止编辑原计划');
      const resolved=await client.request('resolveInstalledTask',{taskId:before.taskId});
      if(resolved.taskId!==before.taskId||resolved.version!==before.version||
        resolved.manifestHash!==before.manifestHash||
        resolved.contentHash!==before.sourceHash||
        resolved.installationId!==before.installationId||
        resolved.generation!==before.taskGeneration)
        throw fail('E_REVISION','原计划绑定的任务版本或安装身份已变化，禁止替换为其他任务');
      const input=buildScheduleEdit(before,action.changes);
      requireLegacyTaskParams(candidate.manifest);
      input.params=validateManifestTaskParams(candidate.manifest,input.params);
      const target=new URL(input.targetUrl);
      if(!candidate.manifest.siteOrigins.includes(target.origin))
        throw fail('E_TARGET','新目标网站不属于原固定任务许可范围');
      if(!await api.permissions.contains({origins:[permissionPattern(input.targetUrl)]}))
        throw fail('E_PERMISSION','原网站访问权限不足，请先从计划界面授权');
      await assertWrite();
      // A submitted edit must refresh the original schedule view even when the
      // independent Scheduler readback is unknown. Refresh does not retry it.
      let writeAttempted=false;
      try{
        writeAttempted=true;
        const receipt=await client.request('saveSchedule',input);
        const after=(await schedules()).find(v=>v.scheduleId===before.scheduleId);
        if(receipt?.scheduleId!==before.scheduleId||!after||
          after.generation!==before.generation+1||
          ['scheduleId','title','taskId','version','manifestHash','sourceHash',
            'installationId','taskGeneration','params','targetUrl','openIfMissing',
            'timezone','triggerKind','triggerSpec','misfirePolicy','startDeadlineMs',
            'paused'].some(key=>!equal(after[key],input[key]))||
          (input.revision!==undefined&&after.revision!==input.revision)||
          !equal(after.owner??null,before.owner??null))
          throw fail('E_OUTCOME_UNKNOWN','计划编辑结果无法读回核对；请到原计划界面检查，禁止直接重试');
        // A daily active plan always has a Scheduler-computed next fire time.
        // Do not claim the 09:00 -> 10:00 edit is fully verified if its next
        // trigger cannot be independently read back from the Host.
        if(after.triggerKind==='daily'&&!after.paused&&!after.needsAttention){
          const due=after.nextDueAt;
          let valid=Number.isSafeInteger(due)&&due>0;
          // Use the existing Scheduler recurrence helper to reject a stale
          // 09:00 alarm accidentally returned for a newly saved 10:00 plan.
          // This also respects the Scheduler's DST gap/fold semantics.
          try{valid=valid&&nextScheduleAt('daily',after.triggerSpec,after.timezone,due-1)===due;}
          catch{valid=false;}
          if(!valid)throw fail('E_OUTCOME_UNKNOWN',
            '计划规则已写入，但下次触发时间无法独立核实；请在计划页面核对，勿直接重试');
        }
        return {scheduleId:after.scheduleId,title:after.title,paused:after.paused,
          generation:after.generation,timezone:after.timezone,
          nextDueAt:after.nextDueAt??null,verified:true};
      }finally{
        if(writeAttempted)try{onScheduleChange();}catch{
          // Do not mask an earlier Host/write verification failure.
        }
      }
    }
    throw fail('E_AI_SCHEMA','不允许的修改操作');
  }
  const limitContext=records=>records.slice(-8).map(row=>({
    action:row.action,observation:clip(JSON.stringify(row.observation),2300)
  }));
  function releaseAuthorization(current){
    current.authorization?.signal?.removeEventListener('abort',current.onAuthorizationAbort);
    current.authorization?.release?.();
    current.authorization=null;
  }
  async function loop(session,originalRequest,context=[],continuation=false){
    const {event,signal}=session,goal=session.goal;
    for(let turn=0;turn<6;turn++){
      stopCheck(signal);
      publish({busy:true,status:'thinking',step:'正在核对任务与计划…'});
      releaseAuthorization(session);
      let proposal;
      // First provider permission request must begin in the actual Send gesture.
      const incoming=provider.request({request:originalRequest,context:{
        goal,currentPage:currentPage(),
        selectedTaskId:taskWorkbench.myView?.field('task-installed-list')?.value||null,
        verifiedObservations:limitContext(context)
      },event,signal,continuation:continuation||turn>0});
      const response=await incoming;
      session.authorization=response.authorization;
      session.onAuthorizationAbort=()=>{
        const reason=session.authorization?.signal?.reason;
        if(reason?.code!=='E_MODEL_GRANT_REVOKED'||!session.active)return;
        session.controller.abort(reason);
        session.active=false;
        releaseAuthorization(session);
        session.round.finish();
        verifiedHistory=[];
        publish({busy:false,pending:null,status:'idle',step:''});
        add('系统','模型权限已撤销，旧提议和确认已失效；已提交的业务操作请在原界面核实，勿直接重试。');
      };
      session.authorization?.signal?.addEventListener('abort',session.onAuthorizationAbort,{once:true});
      if(session.authorization?.signal?.aborted)session.onAuthorizationAbort();
      proposal=validateMyTaskAgentProposal(response.proposal);
      stopCheck(signal);
      if(proposal.question){
        add('助手',proposal.question);
        publish({busy:false,status:'idle',step:''});session.active=false;return;
      }
      for(const action of proposal.actions){
        stopCheck(signal);
        if(changes.has(action.type)){
          let expected=null;
          if(['run_task','set_task_enabled','create_schedule'].includes(action.type)){
            // Read-only preflight happens before the user clicks Confirm.
            // No Chrome permission prompt or RunHost start is deferred here.
            try{
              const {row,candidate}=taskInfo(await tasks(),action.taskId);
              if(candidate.stage!=='available'||
                (action.type!=='set_task_enabled'&&!row.enabled))
                throw fail('E_PERMISSION','任务未启用或尚未验证');
              if(action.type==='run_task'||action.type==='create_schedule')requireLegacyTaskParams(candidate.manifest);
              if(action.type==='run_task')validateManifestTaskParams(candidate.manifest,action.params);
              if(action.type==='run_task'&&
                !candidate.manifest.siteOrigins.includes(currentPage().origin))
                throw fail('E_TARGET','该任务不适用于当前网页');
              if(action.type==='create_schedule'){
                validateManifestTaskParams(candidate.manifest,action.params);
                let origin;try{origin=new URL(action.targetUrl).origin;}catch{}
                if(!candidate.manifest.siteOrigins.includes(origin))
                  throw fail('E_TARGET','定时计划目标网站不匹配任务清单');
              }
              expected=pinned(row);
            }catch(error){
              context.push({action:action.type+'.preflight',observation:{
                error:clip(error.message,280),code:error.code||'E_TASK'}});
              verifiedHistory=context.slice(-8);
              add('系统','执行前核查失败：'+clip(error.message,360));
              continue;
            }
          }
          if(['change_schedule','edit_schedule'].includes(action.type)){
            try{
              const plan=(await schedules()).find(v=>v.scheduleId===action.scheduleId);
              if(!plan)throw fail('E_SCHEDULE_NOT_FOUND','该计划不存在');
              if(action.type==='edit_schedule'){
                const {row,candidate}=taskInfo(await tasks(),plan.taskId);
                if(!row.enabled||candidate.stage!=='available')
                  throw fail('E_PERMISSION','原任务已停用或不再可用');
                const input=buildScheduleEdit(plan,action.changes);
                requireLegacyTaskParams(candidate.manifest);
                validateManifestTaskParams(candidate.manifest,input.params);
                if(!candidate.manifest.siteOrigins.includes(new URL(input.targetUrl).origin))
                  throw fail('E_TARGET','编辑目标网站超出原任务许可范围');
              }
              expected={...schedulePin(plan),title:plan.title};
            }catch(error){
              context.push({action:action.type+'.preflight',
                observation:{error:clip(error.message,280),code:error.code||'E_SCHEDULE'}});
              verifiedHistory=context.slice(-8);
              add('系统','计划执行前核查失败：'+clip(error.message,360));continue;
            }
          }
          stopCheck(signal); // Cancelled Provider cannot publish a late approval.
          if(session.confirmed?.has(JSON.stringify(action))){
            add('系统','这一操作在当前请求中已确认过，拒绝再次自动执行。');
            publish({busy:false,status:'idle',pending:null,step:''});
            session.active=false;return;
          }
          const pinnedLabel=expected?.version?' · 固定 v'+expected.version:'';
          const targetLabel=action.type==='run_task'?' · 目标 '+clip(currentPage().url,250):'';
          const pending={action,expected,summary:explain(action)+pinnedLabel+targetLabel};
          session.context=context;
          publish({busy:false,status:'review',step:'请检查目标与影响',pending});
          add('助手','准备执行：'+pending.summary+'。确认后才会修改真实数据。');
          return;
        }
        publish({busy:true,status:'reading',step:'正在读取真实 '+action.type});
        try{
          const observation=await read(action);
          stopCheck(signal); // Discard readback after Stop/config change.
          context.push({action:action.type,observation});
          verifiedHistory=context.slice(-8);
          publish({technical:clip(JSON.stringify({action:action.type,observation}),2400)});
          add('助手',action.type==='list_tasks'
            ?'已检查 '+observation.total+' 个已安装任务。'+
               observation.items.filter(x=>x.appliesToCurrentPage).map(x=>x.title).slice(0,6).join('、')
            :action.type==='list_schedules'
              ?'已读取 '+observation.schedules.length+' 项定时计划。'
              :action.type==='task_history'?'已读取 '+observation.records.length+' 条实际执行记录。'
              :action.type==='recent_runs'?'已读取 '+observation.records.length+' 条最近任务的真实运行记录。'+
                (observation.records.length?'\n'+observation.records.map((row,i)=>
                  (i+1)+'. '+row.title+' · '+row.state+' · 运行编号 '+row.runId+
                  ' · '+row.outcome).join('\n'):'\n没有可核实的已安装任务运行记录。')
              :'已读取 '+(action.taskId||action.scheduleId||'')+' 的实际信息。');
        }catch(error){
          context.push({action:action.type,observation:{error:clip(error.message,280),code:error.code||'E_TOOL'}});
          verifiedHistory=context.slice(-8);
          add('系统',clip(error.message,360));
        }
      }
      continuation=true;originalRequest=goal;
    }
    add('系统','已到达本轮自动检查上限。没有继续猜测或重复执行；可以发送后续指令。');
    publish({busy:false,status:'idle',step:''});session.active=false;
  }
  async function start(request,event){
    if(disposed||session?.active||session?.stopping)throw fail('E_AI_BUSY','当前 AI 请求或 Native 收尾还未结束');
    if(!event?.isTrusted)throw fail('E_USER_GESTURE','请使用可信对话发送按钮');
    const goal=clip(request.trim(),4000);
    if(!goal)throw fail('E_AI_REQUEST','请输入需要完成的任务');
    const controller=new AbortController();
    const round=chatSession.begin({signal:controller.signal});
    const current={active:true,event,goal,signal:controller.signal,controller,round,
      providerGeneration:provider.providerGeneration?.()??null,
      context:verifiedHistory.slice(-8),confirmed:new Set()};
    session=current;
    publish({busy:true,pending:null,status:'thinking',step:'正在理解请求',technical:''});
    add('你',goal);
    try{await loop(current,goal,current.context);}
    catch(error){
      if(session!==current||current.stopping)return;
      add('系统',error?.code==='E_CANCELLED'?'AI 后续操作已停止；已启动的任务不会自动停止。':
        clip(error?.message||error,600));
      publish({busy:false,pending:null,status:'idle',step:''});
      current.active=false;
    }finally{
      // A review is still the same live turn. Completion or failure retires it.
      if(!current.active){releaseAuthorization(current);round.finish();}
      else chatSession.setPhase('reading');
    }
  }
  async function confirm(event){
    if(!event?.isTrusted||!session?.active||!snapshot.pending||snapshot.busy)return;
    const current=session,pending=snapshot.pending;
    if(current.providerGeneration!==null&&
      current.providerGeneration!==provider.providerGeneration?.()){
      stop();
      add('系统','AI Provider 设置已变化，旧任务提议不再有效；请重新发送指令。');
      return;
    }
    // Consume exactly once before any asynchronous operation. A duplicate
    // confirmation can never start the same effect a second time.
    publish({pending:null,busy:true,status:'executing',step:'正在执行并验证：'+pending.summary});
    const record={action:pending.action.type,observation:null};
    current.confirmed.add(JSON.stringify(pending.action));
    try{
      const observation=await write(pending.action,event,current.signal,pending.expected,current.authorization);
      if(session!==current||current.signal.aborted)return;
      record.observation=observation;
      current.context.push(record);
      verifiedHistory=current.context.slice(-8);
      publish({technical:clip(JSON.stringify({action:pending.action.type,observation}),2400)});
      add('助手',summarizeWrite(pending.action,observation));
      stopCheck(current.signal);
      await loop(current,current.goal,current.context,true);
    }catch(error){
      if(session!==current||current.stopping)return;
      add('系统',(['E_OUTCOME_UNKNOWN','E_EFFECT_UNKNOWN','E_TIMEOUT','E_DISCONNECTED'].includes(error?.code)
        ?'操作结果未知，禁止自动重试。请在原业务界面核实。 '
        :'操作未确认完成。 ')+clip(error?.message||error,500));
      publish({busy:false,status:'idle',pending:null,step:''});
      current.active=false;
    }finally{
      if(!current.active){releaseAuthorization(current);current.round.finish();}
      else chatSession.setPhase('reading');
    }
  }
  function stop(){
    if(!session?.active)return session?.cleanup;
    const current=session;
    const effectInFlight=snapshot.status==='executing';
    current.stopping=true;
    current.active=false;
    publish({busy:true,pending:null,status:'stopping',step:'正在确认 AI 停止结果…'});
    // Capture the owning consumer's cancellation before releasing its capability.
    let cancellation;
    try{cancellation=provider.cancel({signal:current.signal});}
    catch(error){cancellation=Promise.reject(error);}
    current.controller.abort(fail('E_CANCELLED','用户停止 AI'));
    chatSession.cancel();
    current.round.finish();
    releaseAuthorization(current);
    current.cleanup=Promise.resolve(cancellation).catch(error=>{
      if(disposed||session!==current)return;
      if(error?.code==='E_AI_OUTCOME_UNKNOWN')
        add('系统','AI 停止结果未知（E_AI_OUTCOME_UNKNOWN），无法确认 Native 已停止；禁止自动重放，请先核实原会话状态。');
      else add('系统','AI 停止未确认完成：'+clip(error?.message||error,400));
    }).finally(()=>{
      current.stopping=false;
      if(!disposed&&session===current)
        publish({busy:false,pending:null,status:'idle',step:''});
    });
    if(effectInFlight)
      add('系统','AI 已停止后续操作。此前确认的任务或计划可能已经提交；请先核对实际运行历史或计划状态，勿直接重试。');
    return current.cleanup;
  }
  const unsubscribeProviderChanges=provider.subscribeProviderChanges?.(()=>{
    if(disposed)return;
    verifiedHistory=[]; // Never forward old recipient history to the new model.
    if(session?.active||snapshot.pending){
      stop();
      add('系统','AI Provider 设置已切换；旧提议和确认已失效，请重新发送。');
    }
  });
  return Object.freeze({
    subscribe(fn){subscribers.add(fn);return ()=>subscribers.delete(fn);},
    getSnapshot(){return snapshot;},
    toggle(){publish({open:!snapshot.open});},
    setDraft(value){publish({draft:clip(value,4000)});},
    async send(request,event){return start(request,event);},
    confirm,stop,
    dispose(){if(disposed)return;stop();disposed=true;
      unsubscribeProviderChanges?.();chatSession.dispose();subscribers.clear();}
  });
}
