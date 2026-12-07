import * as React from 'react';
import {Button} from '../../../src/ui/react/components/ui/button.tsx';
import {diagnosticCode as code,diagnosticId as id} from './useDiagnostics.ts';
import type {DiagnosticEvent, DiagnosticRequest, useDiagnostics} from './useDiagnostics.ts';

type Diagnostics = ReturnType<typeof useDiagnostics>;
const stages = {
 'listener': '来源与监听', 'coverage': '采集覆盖', 'collector': '采集覆盖', 'witness': '来源页 A 发送见证', 'reply': '回复检测',
 'protocol': '协议识别', 'send': '扩展发送', 'receive': '可信入口', 'ack': '页面 ACK',
 'admission': 'Web Flow 准入', 'admission-recheck': '准入后来源复核', 'approval': '任务批准', 'handoff': '后台交接',
 'approval-ack': '批准 ACK', 'handoff-ack': '后台交接 ACK', 'dispatch-ack': '派发 ACK',
 'claim': '后台领用', 'dispatch': '实际派发', 'run': 'Controller Run', 'result': '持久 Result',
 'parse': '协议解析', 'match': '脚本匹配', 'callback': '回调', 'release': '释放', 'registration': '应用注册',
};
const statuses = {
 'ready': '就绪', 'waiting': '等待核对', 'waiting-reply': '等待完整回复', 'witnessed': '已见证本轮发送',
 'not-witnessed': '未见证本轮发送', 'complete': '已观测到本轮完成', 'recognized': '协议已识别',
 'ignored': '已忽略', 'attempted': '发送尝试', 'received': '可信入口已接收', 'accepted': '已准入',
 'pending': '等待确认', 'pending-approval': '已准入 · 待批准 · 尚未执行', 'approved': '已批准',
 'rejected': '已拒绝', 'revoked': '已撤销', 'expired': '已过期', 'blocked': '已阻止',
 'not-delivered': '未送达', 'delivery-unknown': '送达未知', 'admission-unknown': '准入未知',
 'unconfirmed': 'ACK 未确认', 'approval-unknown': '审批结果未知', 'dispatch-unknown': '派发未知',
 'duplicate': '同一轮已有原请求', 'confirmed': '已确认', 'persisted': '结果已持久化',
 'timeout': '查询超时', 'conflict': '证据冲突', 'unknown': '未知',
 'consumed': '已领用', 'dispatch-blocked': '派发已阻止', 'cancelled': '已取消',
 'baseline': '采集基线已建立', 'interrupted': '采集覆盖中断', 'unwitnessed': '未见证本轮发送', 'missing': '未见证本轮发送',
 'not-started': '尚未执行',
 'matched': '已匹配', 'running': '执行中', 'completed': '已完成', 'failed': '失败',
 'effect-unknown': '效果未知', 'released': '已释放', 'retiring': '释放中', 'stopped': '已停止',
 'not-requested': '未请求回调', 'not-applicable': '不适用', 'delivered': '已回调',
 'not-installed': '未安装', 'verified': '已核验', 'unverified': '待核验', 'unavailable': '不可读取',
 'not-required': '无需回调', 'drafted': '已写入草稿', 'not-attempted': '尚未尝试',
 'armed': '已准备派发', 'fenced': '仍受原资源围栏保护', 'refused': '回调已拒绝', 'paused-unknown': '已暂停，执行效果未知',
 'preparing': '正在准备执行', 'stopping': '正在停止',
};
const reasons = {
 'E_CHAT_FORMAT': '任务协议格式未通过，具体原因未知',
 'E_DIAG_ORDINARY_REPLY': '普通回复，未发现任务协议',
 'E_DIAG_QUOTED_PROTOCOL': '协议仅出现在引用中，已忽略',
 'E_DIAG_UNMARKED_PROTOCOL': '代码块缺少独立的任务协议标记，已忽略',
 'E_DIAG_MULTIPLE_CANDIDATES': '发现多个独立任务候选',
 'E_DIAG_INVALID_JSON': '任务代码块的 JSON 无效',
 'E_DIAG_INVALID_FIELDS': '任务协议字段无效',
 'E_DIAG_INVALID_PARAMETERS': '任务参数未通过校验',
 'E_DIAG_COVERAGE_GAP': '采集覆盖中断，本轮观测未知',
 'E_DIAG_UNATTRIBUTABLE': '本次候选未准入，无法核对原记录',
 'E_BRIDGE_TIMEOUT': '监听探针未在时限内响应',
 'E_BRIDGE_PROBE_UNCONFIRMED': '未取得与当前文档匹配的监听回执',
 'E_BRIDGE_DISCONNECTED': '当前文档监听连接未建立',
 'E_BRIDGE_REFRESH_BLOCKED': '原恢复守卫暂不允许刷新当前对话',
 'E_BRIDGE_DIAGNOSTIC_RECOVERY_PENDING': '原撤权恢复尚待核实',
 'E_BRIDGE_REVOKED': '读取授权已撤销',
 'E_WEB_TASK_REVOKED': '原任务授权已撤销',
 'E_WEBFLOW_AUTO_DENIED': '原持续批准已撤销或无法核实',
 'E_WEB_TASK_SOURCE': '原请求已无法与当前来源对应',
 'E_WEB_TASK_PERMISSION': '站点读取权限不足',
 'E_PERMISSION': 'Chrome 站点访问权限不足',
 'E_BRIDGE_REVISION': '任务安装版本或代次不匹配',
 'E_BRIDGE_FORMAT': 'JSON 无效或有重复字段',
 'E_BRIDGE_SCHEMA': 'V2 字段或参数无效',
 'E_BRIDGE_LIMIT': '输入超出协议长度限制',
 'E_WEBFLOW_TARGET_UNBOUND': '未知脚本：没有已审阅的固定入口',
 'E_WEBFLOW_TARGET_BINDING': '脚本版本或安装身份无法匹配',
 'E_WEBFLOW_TARGET_AMBIGUOUS': '同一脚本和版本存在多个受审绑定',
 'E_WEBFLOW_V2_DENIED': '当前候选未取得本次执行授权',
 'E_TASK_NOT_INSTALLED': '脚本尚未安装',
 'E_TASK_REMOVED': '脚本已卸载',
 'E_TASK_DISABLED': '脚本已停用',
 'E_TASK_NOT_AVAILABLE': '脚本尚无可用的审核记录',
 'E_BUILTIN_VERSION_UNAVAILABLE': '当前内置运行时与任务验证版本不符，请在「我的 → 任务目录」重新验证同一任务包并确认安装',
 'E_WEBFLOW_V2_SCHEMA': '任务参数不符合脚本的已审阅规则',
 'E_WEBFLOW_RETURN_MODE_SCOPE': '此脚本版本不支持请求的回填模式',
 'E_WEBFLOW_RETURN_MODE_UNSUPPORTED': '回填模式无效',
 'E_WEBFLOW_DEVELOPER_REQUIRED': '请使用 Developer 版',
 'E_WEB_TASK_SENDER': '无法核验当前侧栏身份',
 'E_WEB_TASK_RUNNER_UNAVAILABLE': '原执行宿主暂不可用',
 'E_BRIDGE_DIAGNOSTIC_STALE': '当前活动文档或读取授权已变化',
 'E_WEBFLOW_NOT_REGISTERED': 'Web Flow 尚未有效注册',
 'E_TOOL_DISABLED': 'Web Flow 已停用',
 'E_TOOL_CLEANUP_PENDING': 'Web Flow 正在完成卸载清理',
 'E_EFFECT_UNKNOWN': '执行效果未知，请查询原请求',
 'E_BRIDGE_OUTCOME_UNKNOWN': '执行结果未知，请查询原请求',
 'E_ACTION_STATE_NOT_REACHED': 'Controller 未观测到所需的页面状态',
 'E_WEB_TASK_UNKNOWN': '后台检查结果未知',
 'E_CHAT_DIAG_NO_PROTOCOL': '普通回复，未发现任务协议',
 'E_CHAT_DIAG_QUOTED': '协议仅出现在引用中，已忽略',
 'E_CHAT_DIAG_UNMARKED': '代码块缺少独立的任务协议标记，已忽略',
 'E_CHAT_DIAG_MULTIPLE': '发现多个独立任务候选',
 'E_CHAT_DIAG_FORMAT': '任务协议格式未通过，具体原因未知',
 'E_CHAT_DIAG_COVERAGE_GAP': '采集覆盖中断，本轮观测未知',
 'E_CHAT_DIAG_NO_WITNESS': '未见证本轮发送',
 'no-task-protocol': '普通回复，未发现任务协议',
 'quoted-task-protocol': '协议仅出现在引用中，已忽略',
 'missing-task-marker': '代码块缺少独立的任务协议标记，已忽略',
 'multiple-task-blocks': '发现多个独立任务候选',
 'invalid-task-json': '任务代码块的 JSON 无效',
 'invalid-task-fields': '任务协议字段无效',
 'invalid-task-protocol': '任务协议版本无效',
 'collector-unavailable': '采集不可用，本轮观测未知',
 'collector-discontinuity': '采集不连续，本轮观测未知',
};
const layers = {
 'host': '可信 Host', 'probe': '文档探针', 'collector': '固定监听', 'bridge': '固定页桥接',
 'fixed-page': '固定监听', 'trusted-ingress': '可信后台入口', 'ingress': '可信后台入口',
 'ledger': 'Trigger Ledger', 'controller': '原 Controller', 'result': '持久 Result',
};
const probeStates = {
 ready: '监听就绪', disconnected: '未连接，无法核对本轮', 'not-applicable': '当前页面不适用', unknown: '监听状态未知',
};
const copy = (table: Record<string, string>, value: unknown, fallback: string) =>
 typeof value === 'string' && Object.hasOwn(table,value) ? table[value] : fallback;
const eventStatus = ({stage,status}: {stage: string; status: string}) => {
 if (stage==='ack'||stage.endsWith('-ack')) return copy({unknown:'未确认',unconfirmed:'未确认',
  confirmed:'已确认',rejected:'明确拒绝'},status,'状态未知');
 if (stage==='reply'&&status==='waiting') return statuses['waiting-reply'];
 if (stage==='parse'&&status==='confirmed') return '已解析';
 if (stage==='match'&&status==='confirmed') return '已匹配';
 if (stage==='run'&&status==='interrupted') return '执行已中断';
 if (stage==='admission') return copy({pending:statuses['pending-approval'],approved:'已准入 · 已批准',unknown:'准入未知'},
  status,copy(statuses,status,'状态未知'));
 return copy(statuses,status,'状态未知');
};
const time = (value: number | undefined) => value && Number.isFinite(value) && Math.abs(value) <= 8.64e15
 ? new Date(value).toLocaleString() : '时间未知';
const focusedHeading = {margin:0,scrollMarginBlockStart:48};
const wrap = {minWidth:0,overflowWrap:'anywhere'} as const;
const note = {margin:0};
const action = {minHeight:40,maxWidth:'100%',whiteSpace:'normal'} as const;
const toolbar = {flexWrap:'wrap'} as const;
const eventIdentityFields = [
 ['roundAlias','轮次'], ['candidateAlias','候选'], ['requestId','Request'],
] as const;
const chain = [
 ['receive','接收',['receive']], ['parse','解析',['parse','protocol']], ['admission','准入',['admission']],
 ['match','匹配脚本',['match']], ['approval','授权',['approval']], ['dispatch','派发',['dispatch']],
 ['run','B 执行',['run']], ['result','Result',['result']], ['callback','回调',['callback']], ['release','释放',['release']],
] as const;
const failed = new Set(['failed','rejected','blocked','dispatch-blocked','not-delivered','not-installed','revoked','expired','refused']);
const uncertain = (status: string) => status==='unknown'||status.endsWith('-unknown')||
 ['unconfirmed','timeout','conflict','unavailable'].includes(status);
const statusWithEvidence = (stage: string, status: string) => {
 const label = eventStatus({stage,status});
 if (failed.has(status)) return '明确失败 · '+label;
 return uncertain(status) ? 'UNKNOWN · '+label : label;
};

function Reason({value,showCode=true}: {value?: string; showCode?: boolean}) {
 const safe = code(value);
 return safe ? <> · {copy(reasons,safe,'具体原因未知')}{showCode&&<> <code>{safe}</code></>}</> : null;
}

function TaskIdentity({taskId,taskVersion}: {taskId?: string; taskVersion?: string}) {
 return taskId ? <> <code>{taskId}</code>{taskVersion&&<> · 版本 <code>{taskVersion}</code></>}</> : null;
}

function RequestFacts({row}: {row: DiagnosticRequest}) {
 const pending = row.state === 'pending' || row.state === 'pending-approval';
 const conflict = row.runState === 'conflict';
 const resultConflict = row.resultState === 'conflict';
 const runId = conflict ? undefined : id(row.runId);
 const resultId = runId && !resultConflict ? id(row.resultId) : undefined;
 return <div className="od-stack" style={{...wrap,gap:'var(--space-1)'}}>
  <p style={note}>{copy(statuses,pending?'pending-approval':row.state,'请求状态未知')}<Reason value={row.code}/></p>
  <p className="od-note" style={note}>{row.historical?'历史 ':''}Request <code>{id(row.requestId)}</code></p>
  {id(row.roundAlias)&&<p className="od-note" style={note}>轮次 <code>{id(row.roundAlias)}</code></p>}
  {id(row.candidateAlias)&&<p className="od-note" style={note}>候选 <code>{id(row.candidateAlias)}</code></p>}
  {row.taskId&&<p className="od-note" style={note}>匹配脚本<TaskIdentity {...row}/></p>}
  {row.blockedAt!==undefined&&<p className="od-note" style={note}>最终提交前阻断 · {time(row.blockedAt)}</p>}
  {row.approvedAt&&<p className="od-note" style={note}>批准 {time(row.approvedAt)}
   {row.approvalMode&&<> · {copy({'once':'本次批准','one-time':'本次批准','standing':'原有效精确授权'},row.approvalMode,'批准类型未知')}</>}
   {row.claimedAt?<> · 已领用 {time(row.claimedAt)}</>:row.webReady===true?' · 后台就绪，等待领用':
    row.webReady===false?' · 等待后台交接':' · 后台就绪未知'}</p>}
  {(runId||row.runState&&(!pending||row.runState!=='not-started'))&&<p style={note}>{runId?<>已创建 Run <code>{runId}</code></>:
   conflict?'派发证据冲突':row.runState==='blocked'||row.state==='dispatch-blocked'?'派发已阻止':
    row.runState==='not-started'?'尚未执行':'派发未知'}
   {row.runCheckedAt&&<> · 核对 {time(row.runCheckedAt)}</>}
   {row.runState==='timeout'&&' · 本次查询超时'}</p>}
  {(runId||row.resultState)&&<p style={note}>{resultConflict?'结果证据冲突':row.resultState==='unavailable'?'结果暂不可读取':resultId?
   <>已持久化 Result <code>{resultId}</code></>:'结果尚未确认'}
   {row.resultCheckedAt&&<> · 核对 {time(row.resultCheckedAt)}</>}
   {row.resultState==='timeout'&&' · 本次查询超时'}</p>}
  {row.queryState==='unknown'&&<p className="od-note" style={note}>本次 Controller 查询未确认</p>}
 </div>;
}

function issueText(diagnostic: Diagnostics) {
 if (diagnostic.issue==='unavailable') return '诊断暂不可用';
 if (diagnostic.issue==='range') return '读取范围未知';
 if (diagnostic.issue==='timeout') return diagnostic.snapshot?'本次复查超时，显示上次已核对的证据':'监听状态未知 · 复查超时';
 if (diagnostic.busy) return '正在核对诊断…';
 return diagnostic.snapshot ? '' : '监听状态未知';
}

function stageFacts(timeline: DiagnosticEvent[], rows: DiagnosticRequest[]) {
 const row = rows.length===1 ? rows[0] : undefined;
 type Receipt = {label?:string;status?:string;code?:string;id?:string;checkedAt?:number};
 const receipts: Partial<Record<string,Receipt>> = row ? {
  dispatch: row.runId ? {label:'已创建 Run',checkedAt:row.runCheckedAt,id:row.runId} :
   row.runState ? {status:row.runState,checkedAt:row.runCheckedAt,code:row.code} : undefined,
  run: row.executionState ? {status:row.executionState,code:row.executionCode,checkedAt:row.runCheckedAt} : undefined,
  result: row.resultId ? {label:'结果已持久化',checkedAt:row.resultCheckedAt,id:row.resultId} :
   row.resultState ? {status:row.resultState,checkedAt:row.resultCheckedAt} : undefined,
  callback: row.deliveryState ? {status:row.deliveryState} : undefined,
  release: row.releaseState ? {status:row.releaseState} : undefined,
 } : {};
 return chain.map(([stage,label,aliases])=>({stage,label,receipt:receipts[stage],
  event:timeline.findLast(entry=>aliases.some(alias=>alias===entry.stage))}));
}

function StageSummary({facts, knownScope}: {facts: ReturnType<typeof stageFacts>; knownScope: boolean}) {
 return <section aria-label="执行阶段" className="od-stack webflow-diagnostic-stages">
  <h5 style={note}>执行阶段</h5>
  <ul className="od-stack" style={{listStyle:'none',margin:0,padding:0,gap:'var(--space-1)'}}>
   {facts.map(({stage,label,event,receipt})=>
    <li key={stage} className="od-note"><strong>{label}</strong>{' · '}
     {receipt ? <>{receipt.label??statusWithEvidence(stage,receipt.status??'unknown')}<Reason value={receipt.code}/>
      {receipt.id&&<> <code>{receipt.id}</code></>}
      <span className="webflow-diagnostic-stage-source">{event ? time(event.time) : receipt.checkedAt ? '核对 '+time(receipt.checkedAt) : '时间未知'} · 原运行回执</span>
     </> : event ? <>
      {statusWithEvidence(event.stage,event.status)}<TaskIdentity {...event}/><Reason value={event.code}/>
      <span className="webflow-diagnostic-stage-source">{time(event.time)} · {copy(layers,event.evidence,'证据来源未知')}</span>
     </> : knownScope ? '未观测' : 'UNKNOWN · 无可核对的观测范围'}
    </li>)}
  </ul>
 </section>;
}

function firstDiagnosticStop(timeline: DiagnosticEvent[], facts: ReturnType<typeof stageFacts>) {
 const latest = timeline.filter(event=>timeline.findLast(candidate=>candidate.stage===event.stage)===event);
 const blocked = latest.find(event=>failed.has(event.status)||event.status==='ignored'||
  event.stage==='run'&&uncertain(event.status));
 const eventStage = blocked ? chain.findIndex(([, , aliases])=>aliases.some(alias=>alias===blocked.stage)) : -1;
 const receiptStage = facts.findIndex(({receipt})=>receipt?.status && failed.has(receipt.status));
 const confirmedStop = facts[receiptStage];
 if (confirmedStop?.receipt?.status && (!blocked || eventStage>=receiptStage)) return {stage:confirmedStop.stage,
  status:confirmedStop.receipt.code==='E_EFFECT_UNKNOWN'?'effect-unknown':confirmedStop.receipt.status,
  code:confirmedStop.receipt.code};
 if (blocked) return {stage:blocked.stage,status:blocked.status,code:blocked.code};
 const missing = facts.find(({event,receipt})=>uncertain(receipt?.status??event?.status??''));
 if (missing) return {stage:missing.stage,status:missing.receipt?.status??missing.event?.status??'unknown',
  code:missing.receipt?.code??missing.event?.code};
}

async function copyDiagnosticReceipt(payload: object, canUse: () => boolean, onFeedback: (message: string) => void) {
 if (!canUse()) return;
 try {
  await navigator.clipboard.writeText(JSON.stringify(payload,null,2)+'\n');
  if (canUse()) onFeedback('已复制诊断回执');
 } catch {
  if (canUse()) onFeedback('剪贴板不可用，可下载诊断回执。');
 }
}

function ReceiptActions({payload,canUse,logFeedback}: {payload: object; canUse: () => boolean; logFeedback?: (message: string) => void}) {
 const [feedback,setFeedback] = React.useState('');
 const report = logFeedback ?? setFeedback;
 const copyReceipt = () => copyDiagnosticReceipt(payload,canUse,report);
 const download = () => {
  if (!canUse()) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}));
  const link = document.createElement('a');
  link.href=url;
  link.download='webflow-diagnostics.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),0);
  report('已请求下载诊断回执');
 };
 const disabled=!canUse();
 if(logFeedback)return <div className="webflow-diagnostic-log-actions">
   <Button variant="quiet" size="sm" onClick={copyReceipt} disabled={disabled}>复制当前日志</Button>
   <Button variant="quiet" size="sm" onClick={download} disabled={disabled}>导出 JSON</Button>
 </div>;
 return <div>
  <div className="od-toolbar" style={toolbar}>
   <Button variant="quiet" style={action} onClick={copyReceipt}>复制回执</Button>
   <Button variant="quiet" style={action} onClick={download}>下载回执</Button>
  </div>
  <p className="od-note" role="status" style={note}>{feedback}</p>
 </div>;
}

function diagnosticTone(status: string) {
 if(failed.has(status))return 'bad';
 if(uncertain(status)||['pending','pending-approval','ignored'].includes(status))return 'warn';
 if(['ready','confirmed','received','approved','matched','completed','persisted','released'].includes(status))return 'good';
 return 'wait';
}

function focusDiagnosticControl(event: React.MouseEvent<HTMLButtonElement>, selector: string) {
 const target = event.currentTarget.ownerDocument.querySelector<HTMLElement>(selector);
 target?.focus({preventScroll:true});
 target?.scrollIntoView({block:'nearest'});
}

function DiagnosticLog({timeline,source,checkedAt,canRead,current,onRequest,wheels,selected,onWheel}: {
 timeline: DiagnosticEvent[]; source?: string; checkedAt?:number;
 canRead: () => boolean; current: DiagnosticRequest[]; onRequest?: (request: DiagnosticRequest) => void;
 wheels: string[]; selected?: string; onWheel: (wheel?: string) => void;
}) {
 const [query,setQuery]=React.useState('');
 const [level,setLevel]=React.useState('');
 const [stage,setStage]=React.useState('');
 const [feedback,setFeedback]=React.useState('');
 const [detailFeedback,setDetailFeedback]=React.useState<{event: string; message: string}>();
 const rows=[...timeline].sort((a,b)=>b.time-a.time);
 const observedStages=[...new Set(rows.map(row=>row.stage))];
 const needle=query.trim().toLowerCase();
 const filtered=rows.filter(row=>{
  if(level&&diagnosticTone(row.status)!==level||stage&&row.stage!==stage)return false;
  return !needle||[copy(stages,row.stage,'其他阶段'),statusWithEvidence(row.stage,row.status),row.code,
   copy(reasons,row.code,''),row.taskId,row.taskVersion,source,
   copy(layers,row.evidence,''),row.roundAlias,row.candidateAlias,row.requestId]
   .some(value=>value?.toLowerCase().includes(needle));
 });
 const requests=current.filter(row=>filtered.some(event=>event.requestId===row.requestId||
  row.roundAlias&&event.roundAlias===row.roundAlias));
 return <section id="webflow-diagnostic-log" className="webflow-diagnostic-log" aria-labelledby="webflow-diagnostic-log-heading">
  <div className="webflow-diagnostic-log-head">
   <h5 id="webflow-diagnostic-log-heading" tabIndex={-1}>事件日志</h5>
   <ReceiptActions logFeedback={setFeedback} canUse={()=>!!filtered.length&&canRead()}
    payload={{source:'observed',checkedAt,events:filtered,requests}}/>
  </div>
  <label className="webflow-diagnostic-search">
   <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
   <input type="search" id="webflow-diagnostic-search" className="od-input" aria-label="搜索诊断事件"
    placeholder="搜索事件、原因或 ID" value={query} onChange={event=>setQuery(event.currentTarget.value)}/>
  </label>
  <details id="webflow-diagnostic-filters" className="od-disclosure">
   <summary>筛选{(level||stage||wheels.length>1&&selected!==wheels[0])&&' · 已启用'}</summary>
   <div className="webflow-diagnostic-filters">
    <label>级别<select className="od-input" value={level} onChange={event=>setLevel(event.currentTarget.value)}>
     <option value="">全部</option><option value="good">正常</option><option value="warn">警告</option>
     <option value="bad">错误</option><option value="wait">等待 / 信息</option>
    </select></label>
    <label>阶段<select className="od-input" value={stage} onChange={event=>setStage(event.currentTarget.value)}>
     <option value="">全部</option>{[...new Set([...observedStages,...(stage?[stage]:[])])].map(value=>
      <option key={value} value={value}>{copy(stages,value,'其他阶段')}</option>)}
    </select></label>
    {wheels.length>1&&<label>关联链路<select className="od-input" value={selected??''} onChange={event=>onWheel(event.currentTarget.value)}>
     {wheels.map((alias,index)=><option key={alias} value={alias}>{index===0?'最近可核对轮次':'轮次'} · {alias}</option>)}
    </select></label>}
   </div>
  </details>
  <p className="webflow-diagnostic-feedback od-note" role="status">{feedback}</p>
  <p className="od-note" role="status">{filtered.length} / {rows.length} 条</p>
  <div aria-label="本次事件时间线">
   {!filtered.length&&<p className="od-note webflow-diagnostic-empty">{rows.length?'没有符合筛选条件的事件':'暂无诊断记录'}</p>}
   {filtered.map(row=>{
    const eventKey=row.roundAlias+'-'+row.sequence+'-'+row.stage;
    const original=current.find(request=>request.historical===false&&request.requestId===row.requestId);
    return <details className="webflow-diagnostic-event" key={eventKey}>
     <summary><span className="webflow-diagnostic-dot" data-tone={diagnosticTone(row.status)} aria-hidden="true"/>
      <span><strong>{copy(stages,row.stage,'其他阶段')} · {statusWithEvidence(row.stage,row.status)}</strong>
       <time>{time(row.time)}</time></span>
     </summary>
     <div className="webflow-diagnostic-event-body">
      {row.code&&<p>{copy(reasons,row.code,'具体原因未知')} <code>{row.code}</code></p>}
      <p>证据 · {copy(layers,row.evidence,'证据来源未知')}
       {Number.isSafeInteger(row.sequence)&&<> · #{row.sequence}</>}</p>
      {eventIdentityFields.map(([key,label])=>row[key]&&<p key={key}>{label} <code>{row[key]}</code></p>)}
      {row.taskId&&<p>脚本<TaskIdentity {...row}/></p>}
      <div className="od-toolbar" style={toolbar}>
       <Button variant="quiet" onClick={event=>focusDiagnosticControl(event,'#webflow-diagnostic-filters > summary')}>返回筛选</Button>
       <Button disabled={!canRead()} onClick={()=>copyDiagnosticReceipt(row,canRead,
        message=>setDetailFeedback({event:eventKey,message}))}>复制详情</Button>
       {original&&onRequest&&<Button onClick={()=>onRequest(original)}>查询原请求</Button>}
      </div>
      {detailFeedback?.event===eventKey&&<p role="status" className="od-note">{detailFeedback.message}</p>}
     </div>
    </details>;
   })}
  </div>
 </section>;
}

export function WebflowDiagnostics({diagnostic, wheel, onWheel, onRequest, onBack, backLabel, onRecovery, onScripts, reconciliation, mainPage=false}: {
 diagnostic: Diagnostics; wheel?: string; onWheel: (wheel?: string) => void;
 onRequest?: (requestId: string, wheel?: string) => void; onBack: () => void; backLabel: string; onRecovery: () => void;
 onScripts?: () => void; reconciliation?: React.ReactNode; mainPage?: boolean;
}) {
 const {snapshot, requestId, targetCleared, probeExpired, coverageExpired} = diagnostic;
 const [stageFilter,setStageFilter] = React.useState('');
 // Only keep selection while its alias is present in the current authorized read.
 const probe = snapshot?.probe;
 const events = React.useMemo(() => [...(snapshot?.events??[])]
  .sort((a,b) => a.sequence-b.sequence || a.time-b.time),[snapshot]);
 const wheels = [...new Set(events.flatMap(event => event.roundAlias ? [event.roundAlias] : []))].reverse();
 const requestedWheel = requestId && snapshot?.requests.find(row=>row.requestId===requestId)?.roundAlias;
 const selected = requestId ? requestedWheel : (wheel && wheels.includes(wheel) ? wheel : wheels[0]);
 const selectedWheelAvailable = !wheel || wheels.includes(wheel);
 React.useLayoutEffect(() => {
  if (snapshot && !selectedWheelAvailable) onWheel(undefined);
 }, [snapshot, selectedWheelAvailable, onWheel]);
 const rows = snapshot?.requests.filter(row => id(row.requestId))??[];
 const unavailable = targetCleared || !!snapshot && !!requestId &&
  (snapshot.targetUnavailable || !rows.some(row => row.requestId===requestId));
 const timeline = unavailable || !selected ? [] : events.filter(event => id(event.roundAlias)===selected);
 const current = unavailable ? [] : rows.filter(row => requestId ? row.requestId===requestId :
  selected && (row.roundAlias===selected || timeline.some(event => event.requestId===row.requestId)));
 const facts = stageFacts(timeline,current);
 const observedStages = [...new Set(timeline.map(event=>event.stage))];
 const filtered = stageFilter ? timeline.filter(event=>event.stage===stageFilter) : timeline;
 const sharedIdentity = eventIdentityFields.flatMap(([key,label])=>{
  const value = id(timeline[0]?.[key]);
  return value && timeline.every(event=>id(event[key])===value) ? [{key,label,value}] : [];
 });
 const ackUnknown = timeline.some(event => event.stage==='ack'&&['unknown','unconfirmed'].includes(event.status));
 const received = timeline.some(event => event.stage==='receive'&&event.status==='received');
 const attempted = timeline.some(event => event.stage==='send'&&event.status==='attempted');
 const admissionKnown = current.length || timeline.some(event => event.stage==='admission'&&
  ['rejected','approved','accepted','pending','pending-approval','duplicate'].includes(event.status));
 const transportUnknown = ackUnknown&&!admissionKnown&&attempted ?
  (received?'可信入口已接收 · 准入未知':'送达未知 · 准入未知') : '';
 const witnessed = timeline.some(event=>event.stage==='witness'&&event.status==='witnessed');
 const issue = issueText(diagnostic);
 const covered = probe?.coverage==='continuous' && !coverageExpired && Number.isFinite(probe.coverageThrough);
 const stop = firstDiagnosticStop(timeline,facts);
 const matched = timeline.findLast(event=>event.stage==='match'&&event.status==='confirmed'&&event.taskId)??current[0];
 const query = onRequest && current.find(row=>row.historical===false && probe?.documentAlias);
 const pending = current.some(row=>row.state==='pending-approval' || row.state==='pending');
 const matchRejected = stop?.stage==='match' && failed.has(stop.status) && !current.length;
 const approval = facts.find(fact=>fact.stage==='approval')?.event;
 const dispatch = facts.find(fact=>fact.stage==='dispatch');
 const dispatchStatus = dispatch?.receipt?.status ?? dispatch?.event?.status;
 const sourceState = probeExpired?'监听证据已过期，请重新检查':copy(probeStates,probe?.state,'监听状态未知');
 const status = unavailable?'指定原请求不可用':transportUnknown || (received?'可信入口已接收':
  current.length?'已读回原 Request · 接收阶段未观测':covered?'观测范围内尚无新轮次':sourceState);
 const connectOriginal=onRequest&&(query||current.length)?(row: DiagnosticRequest)=>{
  if(row.historical===false&&probe?.documentAlias)onRequest(row.requestId,selected||undefined);
 }:undefined;
 const stateDetails=probe&&<>
  <p style={note}>{sourceState}<Reason value={probe.reason}/></p>
  <p className="od-note" style={note}>来源 {id(probe.sourceAlias)??'未知'} · 文档 {id(probe.documentAlias)??'未知'}<br/>
   探针 {time(probe.checkedAt)} · 最近查询 {time(snapshot.checkedAt)}</p>
  {probe.runtimeCurrent===false&&<p className="od-note" style={note}>开发服务版本待应用</p>}
  {probe.state==='ready'&&<p className="od-note" style={note}>{covered?
   <>观测覆盖截至 {time(probe.coverageThrough)}</>:
   <>{probe.coverage==='interrupted'?'本轮观测未知 · 采集覆盖中断':'本轮观测未知'}</>}</p>}
  {probe.recoveryAllowed===false&&<p className="od-note" style={note}>当前不能刷新对话<Reason value={probe.recoveryReason}/></p>}
 </>;
 if(mainPage){
  const eventsByStage=Object.fromEntries(facts.map(fact=>[fact.stage,fact.event]));
  const inScope=Boolean(selected||covered)&&!unavailable;
  const logEvents=!selected&&!requestId&&!unavailable?events:timeline;
  const labelFor=(stage: string)=>{
   const event=eventsByStage[stage];
   return event?eventStatus(event):inScope?'未观测':'未确认';
  };
  const sourcePending=probe?.state==='disconnected'||probeExpired||diagnostic.issue;
  const tone=stop?diagnosticTone(stop.status):pending||sourcePending?'warn':received||covered?'good':'wait';
  const title=pending?'待批准 · 尚未执行':stop&&failed.has(stop.status)?'请求已停止':status;
  const primaryAction=query&&connectOriginal?<Button variant="primary" onClick={()=>connectOriginal(query)}
   aria-expanded={Boolean(reconciliation)} aria-controls={reconciliation?'webflow-diagnostic-lookup':undefined}
   aria-label={'查询原请求 '+query.requestId}>查询原请求</Button>:
   matchRejected&&onScripts?<Button variant="primary" onClick={onScripts}>查看脚本</Button>:
   probe?.recoveryAllowed===true&&!probeExpired?<Button variant="primary" onClick={onRecovery}>查看连接恢复操作</Button>:
   logEvents.length>0?<Button variant="primary" onClick={event=>
    focusDiagnosticControl(event,'#webflow-diagnostic-log-heading')}>查看事件日志</Button>:
   probe?.state!=='not-applicable'&&!diagnostic.busy?<Button onClick={diagnostic.refresh}>刷新诊断</Button>:null;
  return <div className="webflow-diagnostic-page">
   <section className="od-surface od-surface--padded webflow-diagnostic-focus" aria-label="当前状态与下一步" data-tone={tone}>
    <p className="od-note">本次诊断</p>
    <h4 id="webflow-diagnostics-heading" tabIndex={0}><span className="webflow-diagnostic-dot" aria-hidden="true"/>{title}</h4>
    <div className="webflow-diagnostic-reason" role="status" data-webflow-diagnostic-sensitive>
     {pending&&ackUnknown&&!failed.has(stop?.status??'')?'页面 ACK 未确认，已读回仍待批准的原请求。':stop?<>
      首个{uncertain(stop.status)?'未确认的':'停止'}阶段 · {copy(stages,stop.stage,'其他阶段')}
      {' · '}{statusWithEvidence(stop.stage,stop.status)}<Reason value={stop.code} showCode={false}/></>:
      pending?'可信入口已接收原请求。':issue&&issue!==title?<>{issue}<Reason value={diagnostic.issueCode} showCode={false}/></>:
      covered?'等待新的用户请求':probe?.reason?<Reason value={probe.reason} showCode={false}/>:
      '当前没有可核对的请求。'}
    </div>
    <dl className="webflow-diagnostic-facts" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))'}} data-webflow-diagnostic-sensitive>
     <div><dt>接收</dt><dd>{labelFor('receive')}</dd></div>
     <div><dt>解析</dt><dd>{labelFor('parse')}</dd></div>
     <div style={{gridColumn:'1 / -1',borderInlineStart:0,paddingInlineStart:0}}><dt>脚本匹配</dt><dd>{matched?.taskId?<><code>{matched.taskId}</code>{matched.taskVersion&&
      <> · <code>{matched.taskVersion}</code></>}</>:labelFor('match')}</dd></div>
    </dl>
    <p className="od-note" data-webflow-diagnostic-sensitive>{pending||matchRejected?<>
      {matchRejected&&<>任务批准 · 未观测 / </>}实际派发 · {dispatch?.receipt?.label??(dispatchStatus?statusWithEvidence('dispatch',dispatchStatus):'未观测')}
     </>:!selected&&covered?'正常使用 ChatGPT 即可。':selected&&!witnessed?'显示最近可核对的轮次，尚未确认是否对应当前回复。':
     probe?.state==='not-applicable'?'切换到受支持的对话页面，再返回诊断查看事件。':null}</p>
    {primaryAction&&<div className="od-toolbar" data-webflow-diagnostic-sensitive>{primaryAction}</div>}
   </section>
   {reconciliation}
   <details className="od-disclosure" id="webflow-diagnostic-chain">
    <summary>本轮执行链路</summary>
    <div className="od-stack" data-webflow-diagnostic-sensitive>
     <StageSummary facts={facts} knownScope={inScope}/>
     {current.map(row=><section key={row.requestId} aria-label="原请求摘要"><RequestFacts row={row}/></section>)}
     <details className="od-disclosure od-disclosure--flat"><summary>来源与监听</summary>
      <div className="od-stack">{stateDetails}
       <div className="od-toolbar" style={toolbar}>
        <Button variant="quiet" onClick={diagnostic.refresh}>刷新诊断</Button>
        <Button variant="quiet" onClick={onBack}>{backLabel}</Button>
       </div>
      </div>
     </details>
    </div>
   </details>
   <details className="od-disclosure" id="webflow-diagnostic-rules"><summary>待评审的运行规则</summary>
    <ul className="od-note"><li>窗口与焦点 · 执行页的新建、后台与重开策略</li>
     <li>脚本与授权 · 可调用范围、匹配版本及撤权</li><li>结果回调 · none / draft / send 的首期范围</li></ul>
   </details>
   <div data-webflow-diagnostic-sensitive>
    <DiagnosticLog key={probe?.documentAlias} timeline={logEvents}
     current={current} checkedAt={snapshot?.checkedAt} source={probe?.sourceAlias}
     canRead={()=>!!snapshot&&diagnostic.canUseSnapshot(snapshot)} wheels={wheels} selected={selected||undefined} onWheel={onWheel}
     onRequest={connectOriginal}/>
   </div>
  </div>;
 }
 return <div className="od-stack" style={wrap}>
  <h4 id="webflow-diagnostics-heading" style={focusedHeading} tabIndex={0}>本次诊断</h4>
  <div className="od-toolbar" style={toolbar}>
   <Button variant="quiet" style={action} onClick={diagnostic.refresh}>刷新诊断</Button>
   <Button variant="quiet" style={action} onClick={onBack}>{backLabel}</Button>
  </div>
  <section aria-label="当前状态与下一步" className="od-stack" data-webflow-diagnostic-sensitive>
   <p role="status" style={note}><strong>{status}</strong>{issue&&issue!==status&&<> · {issue}</>}
    <Reason value={diagnostic.issueCode} showCode={false}/></p>
   {matched?.taskId&&<p className="od-note" style={note}>匹配脚本<TaskIdentity {...matched}/></p>}
   {stop&&<p style={note}>首个{uncertain(stop.status)?'未确认的':'停止'}阶段 · {copy(stages,stop.stage,'其他阶段')}
    {' · '}{statusWithEvidence(stop.stage,stop.status)}<Reason value={stop.code} showCode={false}/></p>}
   {(pending||matchRejected)&&<p className="od-note" style={note}>
    任务批准 · {approval ? statusWithEvidence('approval',approval.status) : pending ? '待批准' : '未观测'}
    {' / 实际派发 · '}{dispatch?.receipt?.label ?? (dispatchStatus ? statusWithEvidence('dispatch',dispatchStatus) : '未观测')}
   </p>}
   {query&&<Button variant="primary" style={action}
    onClick={()=>onRequest?.(query.requestId,selected||undefined)} aria-label={'查询原请求 '+query.requestId}>查询原请求</Button>}
   {matchRejected&&<p className="od-note" style={note}>在「脚本」核对已安装脚本及其版本。</p>}
   {!selected&&!unavailable&&probe?.state==='not-applicable'&&
    <p className="od-note" style={note}>切换到受支持的对话页面，再返回诊断查看事件。</p>}
   {!query&&probe?.recoveryAllowed===true&&!probeExpired&&<Button variant="secondary" style={action}
    onClick={onRecovery}>查看连接恢复操作</Button>}
  </section>
  {probe&&<details className="od-note" data-webflow-diagnostic-sensitive>
   <summary>来源与监听</summary>
   <section className="od-stack" style={{gap:'var(--space-1)'}} aria-label="当前来源与监听">
   {stateDetails}
  </section></details>}
  <div data-webflow-diagnostic-sensitive className="od-stack">
   {!requestId&&!unavailable&&wheels.length>1&&<label className="od-stack" style={{gap:'var(--space-1)'}}>
    <span className="od-field-label">近期轮次</span>
    <select className="od-input" style={{width:'100%',minWidth:0}} value={selected} onChange={event=>{
     setStageFilter('');onWheel(event.currentTarget.value);
    }}>
     {wheels.map((alias,index)=><option key={alias} value={alias}>{index===0?'最近可核对轮次':'轮次'} · {alias}</option>)}
    </select>
   </label>}
   {!requestId&&selected&&<p className="od-note" style={note}>
    当前活动文档 · {selected===wheels[0]?'最近可核对轮次':'已选轮次'}。本轮未知，尚未确认是否对应刚看到的回复。
   </p>}
   {requestId&&!unavailable&&timeline.length>0&&!witnessed&&<p className="od-note" style={note}>本轮未知 · 缺本轮发送见证</p>}
   {requestId&&!unavailable&&snapshot&&!requestedWheel&&<p className="od-note" style={note}>原请求的同轮关联未知</p>}
   {(timeline.length>0 || current.length>0)&&<details className="od-disclosure od-disclosure--flat">
    <summary>阶段、时间线与回执</summary>
    <div className="od-stack">
     {current.map(row=><section key={row.requestId} aria-label="原请求摘要"><RequestFacts row={row}/></section>)}
     {timeline.length>0&&<label className="od-stack" style={{gap:'var(--space-1)'}}>
      <span className="od-field-label">筛选阶段</span>
      <select className="od-input" style={{width:'100%',minWidth:0}} value={stageFilter}
       onChange={event=>setStageFilter(event.currentTarget.value)}>
       <option value="">全部阶段</option>
       {[...new Set([...observedStages,...(stageFilter?[stageFilter]:[])])].map(stage=><option key={stage} value={stage}>
        {copy(stages,stage,'其他阶段')}</option>)}
      </select>
     </label>}
     {snapshot&&<ReceiptActions key={probe?.documentAlias+'|'+selected} canUse={()=>diagnostic.canUseSnapshot(snapshot)}
      payload={{source:'observed',checkedAt:snapshot.checkedAt,events:filtered,requests:current}}/>}
     <StageSummary facts={facts} knownScope={Boolean(selected||covered)&&!unavailable}/>
     {filtered.length>0&&sharedIdentity.length>0&&<p className="od-note" style={note}>
      {sharedIdentity.map(({key,label,value},index)=><React.Fragment key={key}>
       {index>0&&' · '}{label} <code>{value}</code>
      </React.Fragment>)}
     </p>}
     {filtered.length===0&&<p role="status" style={note}>当前筛选没有事件</p>}
     {filtered.length>0&&<ol aria-label="本次事件时间线" className="od-stack" style={{paddingInlineStart:'var(--space-4)',margin:0}}>
    {filtered.map((event,index)=><li key={index}>
     <p style={note}>{copy(stages,event.stage,'其他阶段')} · {statusWithEvidence(event.stage,event.status)}
      <TaskIdentity {...event}/><Reason value={event.code}/></p>
     <p className="od-note" style={note}>{time(event.time)}{Number.isSafeInteger(event.sequence)&&<> · #{event.sequence}</>}
      {' · '}{copy(layers,event.evidence,'证据来源未知')}
      {eventIdentityFields.map(([key,label])=>{
       const value=id(event[key]);
       return value&&!sharedIdentity.some(field=>field.key===key)&&<React.Fragment key={key}> · {label} <code>{value}</code></React.Fragment>;
      })}</p>
    </li>)}
     </ol>}
    </div>
   </details>}
  </div>
 </div>;
}

export function WebflowDiagnosticReconciliation({diagnostic,onBack,onExit,exitLabel,onApprove,inline=false}: {
 diagnostic: Diagnostics; onBack: () => void; onExit: () => void; exitLabel: string; onApprove?: () => void; inline?: boolean;
}) {
 const row = diagnostic.snapshot?.targetUnavailable ? undefined : diagnostic.snapshot?.requests.find(row=>row.requestId===diagnostic.requestId);
 const heading = React.useRef<HTMLHeadingElement>(null);
 const approvalFocused = React.useRef(false);
 React.useLayoutEffect(() => {
  if (!onApprove && approvalFocused.current) {
   approvalFocused.current = false;
   heading.current?.focus();
  }
 }, [onApprove]);
 const controls=<div className="od-toolbar" style={toolbar}>
  <Button variant="quiet" onClick={diagnostic.refresh}>刷新诊断</Button>
  <Button variant="quiet" onClick={onBack}>返回事件时间线</Button>
  {!inline&&<Button variant="quiet" style={action} onClick={onExit}>{exitLabel}</Button>}
 </div>;
 return <section id={inline?'webflow-diagnostic-lookup':undefined}
  className={inline?'od-stack od-surface od-surface--padded webflow-diagnostic-reconciliation':'od-stack'}
  aria-labelledby="webflow-diagnostic-reconciliation" style={wrap}>
  <h4 ref={heading} id="webflow-diagnostic-reconciliation" tabIndex={-1} style={focusedHeading}>{inline?'查询回执':'后台原请求与对账'}</h4>
  {!inline&&controls}
  <p className="od-note webflow-diagnostic-feedback" role="status" style={note}>
   {issueText(diagnostic)||(!row?(diagnostic.busy?'正在查询原请求':'指定原请求不可用'):'')}
   <Reason value={diagnostic.issueCode}/></p>
  {row&&<section id="webflow-diagnostic-reconciliation-summary" aria-label="原请求对账摘要"
   data-webflow-diagnostic-sensitive className="od-stack" style={focusedHeading}>
   <RequestFacts row={row}/>
   {onApprove?<Button variant="primary" style={action} onClick={onApprove}
    onFocus={()=>{approvalFocused.current=true;}} onBlur={()=>{approvalFocused.current=false;}}>前往原审批</Button>:
    <p role="status" className="od-note" style={note}>原审批当前不可用</p>}
   {diagnostic.snapshot&&<ReceiptActions key={row.requestId}
    canUse={()=>!!diagnostic.snapshot&&diagnostic.canUseSnapshot(diagnostic.snapshot)}
    payload={{source:'observed',checkedAt:diagnostic.snapshot.checkedAt,requests:[row]}}/>}
  </section>}
  {inline&&controls}
 </section>;
}
