import * as React from 'react';
import {Button} from '../../../src/ui/react/components/ui/button.tsx';
import {diagnosticCode as code,diagnosticId as id} from './useDiagnostics.ts';
import type {DiagnosticRequest, useDiagnostics} from './useDiagnostics.ts';

type Diagnostics = ReturnType<typeof useDiagnostics>;
const stages = {
 'listener': '来源与监听', 'coverage': '采集覆盖', 'collector': '采集覆盖', 'witness': '发送见证', 'reply': '回复检测',
 'protocol': '协议识别', 'send': '扩展发送', 'receive': '可信入口', 'ack': '页面 ACK',
 'admission': 'Web Flow 准入', 'admission-recheck': '准入后来源复核', 'approval': '任务批准', 'handoff': '后台交接',
 'approval-ack': '批准 ACK', 'handoff-ack': '后台交接 ACK', 'dispatch-ack': '派发 ACK',
 'claim': '后台领用', 'dispatch': '实际派发', 'run': 'Controller Run', 'result': '持久 Result',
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

function Reason({value}: {value?: string}) {
 const safe = code(value);
 return safe ? <> · {copy(reasons,safe,'具体原因未知')} <code>{safe}</code></> : null;
}

function RequestFacts({row}: {row: DiagnosticRequest}) {
 const conflict = row.runState === 'conflict';
 const resultConflict = row.resultState === 'conflict';
 const runId = conflict ? undefined : id(row.runId);
 const resultId = runId && !resultConflict ? id(row.resultId) : undefined;
 return <div className="od-stack" style={{...wrap,gap:'var(--space-1)'}}>
  <p className="od-note" style={note}>{row.historical?'历史请求 · ':''}Request <code>{id(row.requestId)}</code>
   {id(row.candidateAlias)&&<> · 候选 <code>{id(row.candidateAlias)}</code></>}</p>
  <p style={note}>{copy(statuses,row.state==='pending'?'pending-approval':row.state,'请求状态未知')}<Reason value={row.code}/></p>
  {row.blockedAt!==undefined&&<p className="od-note" style={note}>最终提交前阻断 · {time(row.blockedAt)}</p>}
  {row.approvedAt&&<p className="od-note" style={note}>批准 {time(row.approvedAt)}
   {row.approvalMode&&<> · {copy({'once':'本次批准','one-time':'本次批准','standing':'原有效精确授权'},row.approvalMode,'批准类型未知')}</>}
   {row.claimedAt?<> · 已领用 {time(row.claimedAt)}</>:row.webReady===true?' · 后台就绪，等待领用':
    row.webReady===false?' · 等待后台交接':' · 后台就绪未知'}</p>}
  {(runId||row.runState)&&<p style={note}>{runId?<>已创建 Run <code>{runId}</code></>:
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

export function WebflowDiagnostics({diagnostic, wheel, onWheel, onRequest, onBack, backLabel, onRecovery}: {
 diagnostic: Diagnostics; wheel?: string; onWheel: (wheel?: string) => void;
 onRequest?: (requestId: string, wheel?: string) => void; onBack: () => void; backLabel: string; onRecovery: () => void;
}) {
 const {snapshot, requestId, targetCleared, probeExpired, coverageExpired} = diagnostic;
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
 const last = timeline.at(-1);
 const current = unavailable ? [] : rows.filter(row => requestId ? row.requestId===requestId :
  timeline.some(event => event.requestId===row.requestId));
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
 return <div className="od-stack" style={wrap}>
  <h4 id="webflow-diagnostics-heading" style={focusedHeading} tabIndex={0}>本次诊断</h4>
  <div className="od-toolbar" style={{flexWrap:'wrap',minWidth:0}}>
   <Button variant="quiet" style={action} onClick={diagnostic.refresh}>刷新诊断</Button>
   <Button variant="quiet" style={action} onClick={onBack}>{backLabel}</Button>
  </div>
  <p role="status" className="od-note" style={note}>{issue}<Reason value={diagnostic.issueCode}/></p>
  {probe&&<section className="od-stack" style={{gap:'var(--space-1)'}} aria-label="当前来源与监听">
   <p style={note}>{probeExpired?'监听证据已过期，请重新检查':copy(probeStates,probe.state,'监听状态未知')}
    <Reason value={probe.reason}/></p>
   <p className="od-note" style={note}>来源 {id(probe.sourceAlias)??'未知'} · 文档 {id(probe.documentAlias)??'未知'}<br/>
    探针 {time(probe.checkedAt)} · 最近查询 {time(snapshot.checkedAt)}</p>
   {probe.runtimeCurrent===false&&<p className="od-note" style={note}>开发服务版本待应用</p>}
   {probe.state==='ready'&&<p className="od-note" style={note}>{covered?
    <>观测覆盖截至 {time(probe.coverageThrough)}</>:
    <>{probe.coverage==='interrupted'?'本轮观测未知 · 采集覆盖中断':'本轮观测未知'}</>}</p>}
   {probe.recoveryAllowed===true&&!probeExpired&&<Button variant="quiet" style={action} data-webflow-diagnostic-sensitive
    onClick={onRecovery}>查看连接恢复操作</Button>}
   {probe.recoveryAllowed===false&&<p className="od-note" style={note}>当前不能刷新对话<Reason value={probe.recoveryReason}/></p>}
  </section>}
  <div data-webflow-diagnostic-sensitive className="od-stack">
   {!requestId&&!unavailable&&wheels.length>1&&<label className="od-stack" style={{gap:'var(--space-1)'}}>
    <span className="od-field-label">近期轮次</span>
    <select className="od-input" style={{width:'100%',minWidth:0}} value={selected} onChange={event=>onWheel(event.currentTarget.value)}>
     {wheels.map((alias,index)=><option key={alias} value={alias}>{index===0?'最近可核对轮次':'轮次'} · {alias}</option>)}
    </select>
   </label>}
   {last&&<p style={note}>最后记录 · {copy(stages,last.stage,'其他阶段')} · {eventStatus(last)}<Reason value={last.code}/></p>}
   {!requestId&&selected&&<p className="od-note" style={note}>
    当前活动文档 · {selected===wheels[0]?'最近可核对轮次':'已选轮次'}。本轮未知，尚未确认是否对应刚看到的回复。
   </p>}
   {requestId&&!unavailable&&timeline.length>0&&!witnessed&&<p className="od-note" style={note}>本轮未知 · 缺本轮发送见证</p>}
   {requestId&&!unavailable&&snapshot&&!requestedWheel&&<p className="od-note" style={note}>原请求的同轮关联未知</p>}
   {transportUnknown&&<p className="od-note" style={note}>{transportUnknown}</p>}
   {unavailable&&<p role="status" className="od-note" style={note}>指定原请求不可用</p>}
   {!timeline.length&&!current.length&&!unavailable&&probe?.state==='ready'&&!probeExpired&&covered&&
    <p className="od-note" style={note}>本轮未知 · 观测范围内尚无新轮次</p>}
   {current.map(row=><section key={row.requestId} className="od-stack" aria-label="原请求摘要">
    <RequestFacts row={row}/>
    {onRequest&&row.historical===false&&probe?.documentAlias&&<Button variant="secondary" style={action}
     onClick={()=>onRequest(row.requestId,selected||undefined)} aria-label={'查询原请求 '+row.requestId}>查询原请求</Button>}
   </section>)}
   {timeline.length>0&&<ol aria-label="本次事件时间线" className="od-stack" style={{paddingInlineStart:'var(--space-4)',margin:0}}>
    {timeline.map((event,index)=><li key={index}>
     <p style={note}>{copy(stages,event.stage,'其他阶段')} · {eventStatus(event)}<Reason value={event.code}/></p>
     <p className="od-note" style={note}>{time(event.time)}{Number.isSafeInteger(event.sequence)&&<> · #{event.sequence}</>}
      {' · '}{copy(layers,event.evidence,'证据来源未知')}
      {id(event.roundAlias)&&<> · 轮次 <code>{id(event.roundAlias)}</code></>}
      {id(event.candidateAlias)&&<> · 候选 <code>{id(event.candidateAlias)}</code></>}
      {id(event.requestId)&&<> · Request <code>{id(event.requestId)}</code></>}</p>
    </li>)}
   </ol>}
  </div>
 </div>;
}

export function WebflowDiagnosticReconciliation({diagnostic,onBack,onExit,exitLabel,onApprove}: {
 diagnostic: Diagnostics; onBack: () => void; onExit: () => void; exitLabel: string; onApprove?: () => void;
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
 return <section className="od-stack" aria-labelledby="webflow-diagnostic-reconciliation" style={wrap}>
  <h4 ref={heading} id="webflow-diagnostic-reconciliation" tabIndex={0} style={focusedHeading}>后台原请求与对账</h4>
  <Button variant="quiet" style={action} onClick={diagnostic.refresh}>刷新诊断</Button>
  <Button variant="quiet" style={action} onClick={onBack}>返回事件时间线</Button>
  <Button variant="quiet" style={action} onClick={onExit}>{exitLabel}</Button>
  <p className="od-note" role="status" style={note}>{issueText(diagnostic)||(!row?'指定原请求不可用':'')}
   <Reason value={diagnostic.issueCode}/></p>
  {row&&<section id="webflow-diagnostic-reconciliation-summary" aria-label="原请求对账摘要"
   data-webflow-diagnostic-sensitive style={focusedHeading}>
   <RequestFacts row={row}/>
   {onApprove?<Button variant="secondary" style={action} onClick={onApprove}
    onFocus={()=>{approvalFocused.current=true;}} onBlur={()=>{approvalFocused.current=false;}}>前往原审批</Button>:
    <p role="status" className="od-note" style={note}>原审批当前不可用</p>}
  </section>}
 </section>;
}
