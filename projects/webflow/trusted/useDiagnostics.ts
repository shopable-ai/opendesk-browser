import * as React from 'react';
import {flushSync} from 'react-dom';

export type DiagnosticEvent = {
 eventId?: string; correlationId?: string; producerEpoch?: number; severity?: string;
 time: number; sequence: number; stage: string; status: string; code?: string; evidence: string;
 roundAlias?: string; candidateAlias?: string; requestId?: string; taskId?: string; taskVersion?: string;
};
export type DiagnosticRequest = {
 requestId: string; candidateAlias?: string; state: string; approvedAt?: number; approvalMode?: string;
 webReady?: boolean; claimedAt?: number; runId?: string; resultId?: string; runCheckedAt?: number;
 resultCheckedAt?: number; code?: string; blockedAt?: number; runState?: string; resultState?: string; historical?: boolean;
 taskId?: string; taskVersion?: string; executionState?: string; executionCode?: string; deliveryState?: string; releaseState?: string;
 queryState?: 'unknown'; roundAlias?: string;
 reviewFact?: {
  phase:'PENDING_VERIFICATION'|'DISCLOSABLE'|'BLOCKED'; reason?:string; limited:number;
  deliveries:{key:string;state:'PENDING'|'IN_FLIGHT'|'ACKED'|'UNKNOWN'|'BLOCKED'}[];
 } | null;
};
export type DiagnosticSnapshot = {
 fence: string; checkedAt: number;
 producerEpoch?: number; diagnosticsState?: string; droppedCount?: number;
 completeness?: string; partial?: boolean;
 probe: {
  state: 'ready' | 'disconnected' | 'not-applicable' | 'unknown'; checkedAt: number;
  sourceAlias?: string; documentAlias?: string; reason?: string; recoveryAllowed?: boolean; recoveryReason?: string;
  coverage?: 'continuous' | 'interrupted' | 'unknown'; coverageThrough?: number;
  runtimeCurrent?: boolean;
 };
 events: DiagnosticEvent[]; requests: DiagnosticRequest[]; targetUnavailable?: boolean;
};
type ReadResult<T> = {ok: boolean; data?: T; error?: unknown};
export type DiagnosticsController = {
 readDiagnostics?: () => Promise<ReadResult<DiagnosticSnapshot>>;
 verifyDiagnostics?: (fence: string) => ReadResult<{validUntil: number}> | Promise<ReadResult<{validUntil: number}>>;
 clearDiagnostics?: () => Promise<ReadResult<{cleared: boolean}>>;
 previewIntent?: (input:string) => Promise<ReadResult<{
  source:'simulation'; stages:{stage:'parse'|'match';status:string;code?:string}[];
  match?:{taskId:string;version:string};
 }>>;
 exportDiagnostics?: () => Promise<ReadResult<unknown>>;
 subscribeDiagnostics?: (listener: () => void) => () => void;
 subscribeBridgeContext?: (listener: () => void) => (() => void) | void;
 diagnosticsAvailable?: boolean;
};
export type DiagnosticTarget = {
 requestId?: string;
 documentAlias?: string;
 unavailable?: boolean;
 stopOnContextChange?: boolean;
};
const POLL = 5_000;
const FRESH = 10_000;
type View = {
 controller?: DiagnosticsController | null; intent?: DiagnosticTarget;
 requestId?: string; targetCleared?: boolean; snapshot?: ReturnType<typeof project>;
 validUntil?: number; probeExpired?: boolean; coverageExpired?: boolean; busy?: boolean;
 issue?: 'unavailable' | 'range' | 'timeout'; issueCode?: string;
};

export const diagnosticId = (value: unknown) => typeof value === 'string' && /^[A-Za-z0-9_:.~-]{1,160}$/.test(value) ? value : undefined;
const observedCodes = new Set(['no-task-protocol','quoted-task-protocol','missing-task-marker','multiple-task-blocks',
 'invalid-task-json','invalid-task-fields','invalid-task-protocol','collector-unavailable','collector-discontinuity']);
export const diagnosticCode = (value: unknown) => typeof value === 'string' &&
 (/^E_[A-Z0-9_]{1,64}$/.test(value) || observedCodes.has(value)) ? value : undefined;
const token = (value: unknown) => typeof value === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(value) ? value : 'unknown';
const receiptState = (value: unknown) => typeof value === 'string' ? token(value.replaceAll('_','-')) : undefined;
const timestamp = (value: number | undefined) => typeof value === 'number' && Number.isFinite(value) ? value : undefined;
const flag = (value: boolean | undefined) => typeof value === 'boolean' ? value : undefined;

const reviewReasons = new Set(['E_BRIDGE_SOURCE','E_BRIDGE_CONTEXT','E_BRIDGE_REVOKED','E_BRIDGE_REVISION','E_BRIDGE_INSTALL',
 'E_BRIDGE_TIMEOUT','E_BRIDGE_STORAGE','E_WEB_TASK_REVOKED','E_WEB_TASK_SOURCE','E_WEB_TASK_PERMISSION','E_WEBFLOW_V2_DENIED',
 'E_WEBFLOW_TARGET_BINDING','E_TASK_DISABLED','E_TASK_REMOVED','E_PERMISSION','E_VERIFICATION','E_STORAGE_CORRUPT']);
function projectReviewFact(fact:DiagnosticRequest['reviewFact']):DiagnosticRequest['reviewFact'] {
 if (fact===undefined) return undefined;
 if (!fact||!['PENDING_VERIFICATION','DISCLOSABLE','BLOCKED'].includes(fact.phase)||
  !Number.isSafeInteger(fact.limited)||fact.limited<0||!Array.isArray(fact.deliveries)) return null;
 const deliveries=fact.deliveries.slice(0,16).filter(slot=>typeof slot?.key==='string'&&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(slot.key)&&
  ['PENDING','IN_FLIGHT','ACKED','UNKNOWN','BLOCKED'].includes(slot.state)).map(({key,state})=>({key,state}));
 return {phase:fact.phase,...(fact.reason&&reviewReasons.has(fact.reason)?{reason:fact.reason}:{}),limited:fact.limited,deliveries};
}

function project({checkedAt, producerEpoch, diagnosticsState, droppedCount, completeness, partial, probe, events, requests, targetUnavailable}: DiagnosticSnapshot) {
 // Keep the opaque fence and any extra Host response properties out of React state.
 return {
  checkedAt: timestamp(checkedAt)??NaN, targetUnavailable: flag(targetUnavailable),
  producerEpoch: typeof producerEpoch==='number'&&Number.isSafeInteger(producerEpoch)?producerEpoch:undefined,
  diagnosticsState: diagnosticsState==='READY'||diagnosticsState==='DEGRADED'?diagnosticsState:undefined,
  droppedCount: typeof droppedCount==='number'&&Number.isSafeInteger(droppedCount)?droppedCount:undefined,
  completeness: completeness==='COMPLETE'||completeness==='PARTIAL'?completeness:undefined,
  partial: flag(partial),
  probe: {
   state: token(probe.state), checkedAt: timestamp(probe.checkedAt)??NaN,
   sourceAlias: diagnosticId(probe.sourceAlias), documentAlias: diagnosticId(probe.documentAlias),
   reason: diagnosticCode(probe.reason), recoveryReason: diagnosticCode(probe.recoveryReason),
   recoveryAllowed: flag(probe.recoveryAllowed), coverage: token(probe.coverage),
   coverageThrough: timestamp(probe.coverageThrough), runtimeCurrent: flag(probe.runtimeCurrent),
  },
  events: events.filter(Boolean).map(event => ({
   eventId: diagnosticId(event.eventId), correlationId: diagnosticId(event.correlationId),
   producerEpoch: typeof event.producerEpoch==='number'&&Number.isSafeInteger(event.producerEpoch)?event.producerEpoch:undefined,
   severity: typeof event.severity==='string'?token(event.severity):undefined,
   time: timestamp(event.time)??NaN, sequence: Number.isSafeInteger(event.sequence)?event.sequence:NaN,
   stage: token(event.stage), status: token(event.status), code: diagnosticCode(event.code), evidence: token(event.evidence),
   roundAlias: diagnosticId(event.roundAlias), candidateAlias: diagnosticId(event.candidateAlias), requestId: diagnosticId(event.requestId),
   ...(event.stage==='match'&&event.status==='confirmed' ?
    {taskId:diagnosticId(event.taskId),taskVersion:diagnosticId(event.taskVersion)} : {}),
  })),
  requests: requests.filter(row => row && diagnosticId(row.requestId)).map(row => ({
   requestId: row.requestId, candidateAlias: diagnosticId(row.candidateAlias), state: token(row.state),
   roundAlias: diagnosticId(row.roundAlias), queryState: row.queryState==='unknown' ? 'unknown' as const : undefined,
   approvedAt: timestamp(row.approvedAt), approvalMode: row.approvalMode ? token(row.approvalMode) : undefined,
   claimedAt: timestamp(row.claimedAt), webReady: flag(row.webReady), historical: flag(row.historical),
   runId: diagnosticId(row.runId), resultId: diagnosticId(row.resultId), runCheckedAt: timestamp(row.runCheckedAt),
   resultCheckedAt: timestamp(row.resultCheckedAt), code: diagnosticCode(row.code), blockedAt: timestamp(row.blockedAt),
   runState: row.runState ? token(row.runState) : undefined, resultState: row.resultState ? token(row.resultState) : undefined,
   taskId: diagnosticId(row.taskId), taskVersion: diagnosticId(row.taskVersion),
   executionState: receiptState(row.executionState), executionCode: diagnosticCode(row.executionCode),
   deliveryState: receiptState(row.deliveryState), releaseState: receiptState(row.releaseState),
   reviewFact: projectReviewFact(row.reviewFact),
  })),
 };
}

function retainFacts(next: ReturnType<typeof project>, previous?: ReturnType<typeof project>) {
 if (!previous || !next.probe.documentAlias || next.probe.documentAlias!==previous.probe.documentAlias) return next;
 if (next.probe.state==='unknown'&&next.probe.reason==='E_BRIDGE_TIMEOUT'&&previous.probe.state==='ready') {
  next.probe.state='ready';
  next.probe.checkedAt=previous.probe.checkedAt;
 }
 for (const row of next.requests) {
  const old=previous.requests.find(item=>item.requestId===row.requestId&&item.historical===row.historical);
  if (!old?.runId || row.runState==='conflict') continue;
  if (row.runState==='blocked'||row.state==='dispatch-blocked'||row.runId&&row.runId!==old.runId) {
   row.runState='conflict';row.runId=undefined;row.resultId=undefined;
   continue;
  }
  if (!row.runId) {
   row.runId=old.runId;row.runState=old.runState;row.runCheckedAt=old.runCheckedAt;row.queryState='unknown';
  }
  if (row.runId && old.resultId && row.resultId && row.resultId!==old.resultId) {
   row.resultState='conflict';row.resultId=undefined;
  }
 }
 return next;
}

export function useDiagnostics(controller: DiagnosticsController | null, intent: DiagnosticTarget | null, repairFocus: () => void) {
 const [view, setView] = React.useState<View>({});
 const life = React.useRef<{
  refresh: () => void; canQuery: (id: string) => boolean;
  canUseSnapshot: (snapshot: NonNullable<View['snapshot']>) => boolean;
  disclose: (snapshot: NonNullable<View['snapshot']>, deliver: () => void) => Promise<void>;
 } | null>(null);
 React.useLayoutEffect(() => {
  if (!intent || !controller?.readDiagnostics || !controller.verifyDiagnostics || !controller.subscribeDiagnostics) {
   setView({controller, intent:intent??undefined, issue: 'unavailable'});
   return;
  }
  if (intent.unavailable) {
   setView({controller, intent, issue: 'range', targetCleared: Boolean(intent.requestId)});
   return;
  }
  let active = true, subscribing = true, generation = 0;
  let contextChanged = false;
  const requestId = intent.requestId;
  let cancelRead: (() => void) | undefined;
  let expiry: ReturnType<typeof setTimeout> | undefined;
  let lease = 0;
  let lastFence = '';
  let lastSnapshot: View['snapshot'];
  const scrub = (issue?: View['issue'], issueCode?: string) => {
   generation++;
   cancelRead?.();
   cancelRead = undefined;
   clearTimeout(expiry);
   lease = 0;
   lastFence = '';
   lastSnapshot = undefined;
   setView({controller, intent, targetCleared: Boolean(requestId), issue, issueCode});
   repairFocus();
  };
  const loseScope = (issueCode?: string) => scrub('range',issueCode);
  const invalidate = () => {
   if (!active) return;
   if (subscribing) loseScope();
   else flushSync(() => loseScope());
   queueMicrotask(() => void refresh());
  };
  const refresh = async () => {
   if (!active || contextChanged || cancelRead) return;
   if (lease && Date.now() >= lease) loseScope();
   const ticket = generation, deadline = Date.now() + POLL;
   const stillCurrent = () => active && generation === ticket;
   const cancelled = Symbol();
   const timedOut = Symbol();
   let timer: ReturnType<typeof setTimeout>;
   const stop = new Promise<typeof cancelled | typeof timedOut>(resolve => {
    cancelRead = () => resolve(cancelled);
    timer = setTimeout(() => resolve(timedOut), POLL);
   });
   const beforeApply = () => {
    if (!stillCurrent()) return false;
    // A delayed timer must never allow a reply from an expired permission window.
    if (lease && Date.now() >= lease) {
     flushSync(() => loseScope());
     return false;
    }
    return true;
   };
   const timeout = () => flushSync(() => loseScope('E_BRIDGE_TIMEOUT'));
   setView(current => ({...(current.intent===intent?current:{}), controller, intent, busy:true}));
   try {
    // The unselected Host read is scoped to its active document. Passing an
    // explicit Request here could fall back to another document's history.
    const read = await Promise.race([controller.readDiagnostics!(), stop]);
    if (!beforeApply() || read === cancelled) return;
    if (read === timedOut || Date.now() >= deadline) { timeout(); return; }
    if (!read.ok) { flushSync(() => loseScope(diagnosticCode((read.error as {code?:unknown})?.code))); return; }
    const snapshot = read.data;
    if (typeof snapshot?.fence !== 'string' || !snapshot.fence || !snapshot.probe ||
     !Array.isArray(snapshot.events) || !Array.isArray(snapshot.requests)) { flushSync(() => loseScope()); return; }
    const verified = await Promise.race([controller.verifyDiagnostics!(snapshot.fence), stop]);
    if (!beforeApply() || verified === cancelled) return;
    if (verified === timedOut || Date.now() >= deadline) { timeout(); return; }
    const validUntil = verified.ok ? verified.data?.validUntil : undefined;
    const now = Date.now();
    if (typeof validUntil !== 'number' || !Number.isFinite(validUntil) || validUntil <= now) {
     flushSync(() => loseScope(diagnosticCode((verified.error as {code?:unknown})?.code))); return;
    }
    if (intent.documentAlias && snapshot.probe.documentAlias !== intent.documentAlias) {
     flushSync(() => loseScope());
     return;
    }
    const projected = project(snapshot);
    if (requestId) {
     const row = projected.requests.find(item => item.requestId === requestId && item.historical === false);
     projected.requests = row ? [row] : [];
     projected.events = row?.roundAlias ? projected.events.filter(event => event.roundAlias === row.roundAlias &&
      (!event.requestId || event.requestId === requestId)) : [];
     projected.targetUnavailable = !row;
    }
    lease = validUntil;
    clearTimeout(expiry);
    const safeSnapshot = retainFacts(projected,lastSnapshot);
    lastSnapshot = safeSnapshot;
    lastFence = snapshot.fence;
    const probeDeadline = safeSnapshot.probe.state === 'ready'
     ? (Number.isFinite(safeSnapshot.probe.checkedAt) ? safeSnapshot.probe.checkedAt + FRESH : now) : Infinity;
    const coverageDeadline = snapshot.probe.coverage === 'continuous'
     ? (safeSnapshot.probe.coverageThrough ?? 0) + FRESH : Infinity;
    const clockState = (at: number) => ({probeExpired: probeDeadline <= at, coverageExpired: coverageDeadline <= at});
    const nextDeadline = (at: number) => Math.min(probeDeadline > at ? probeDeadline : Infinity,
     coverageDeadline > at ? coverageDeadline : Infinity, validUntil);
    const expire = () => {
     if (!stillCurrent() || lease !== validUntil) return;
     const at = Date.now();
     if (at >= validUntil) { flushSync(() => loseScope()); return; }
     setView(current => ({...current,...clockState(at)}));
     expiry = setTimeout(expire, nextDeadline(at) - at);
    };
    if (requestId && (safeSnapshot.targetUnavailable || !safeSnapshot.requests.some(row=>row.requestId===requestId))) repairFocus();
    setView({controller, intent, requestId, snapshot:safeSnapshot, validUntil, ...clockState(now)});
    expiry = setTimeout(expire, nextDeadline(now) - now);
   } catch {
    if (beforeApply()) flushSync(() => loseScope());
   } finally {
    clearTimeout(timer!);
    if (stillCurrent()) cancelRead = undefined;
   }
  };
  let unsubscribe: (() => void) | undefined;
  let unsubscribeContext: (() => void) | void;
  try {
   unsubscribe = controller.subscribeDiagnostics(invalidate);
   if (intent.stopOnContextChange) unsubscribeContext = controller.subscribeBridgeContext?.(() => {
    contextChanged = true;
    if (subscribing) loseScope();
    else flushSync(() => loseScope());
   });
  }
  catch { /* A readable snapshot requires a working invalidation subscription. */ }
  subscribing = false;
  if (typeof unsubscribe !== 'function' || intent.stopOnContextChange && typeof unsubscribeContext !== 'function') {
   active = false;
   unsubscribe?.();
   setView({controller, intent, issue: 'unavailable'});
   return;
  }
  const hasReadLease = () => {
   if (active && !contextChanged && lease && Date.now() < lease) return true;
   if (active && lease) loseScope();
   return false;
  };
  life.current = {
   refresh: () => { void refresh(); },
   canQuery: id => hasReadLease() && lastSnapshot?.requests.some(row => row.historical === false && row.requestId === id) === true,
   canUseSnapshot: snapshot => hasReadLease() && lastSnapshot === snapshot,
   async disclose(snapshot, deliver) {
    if (!hasReadLease() || lastSnapshot !== snapshot) return;
    const ticket = generation;
    let validUntil;
    try {
     const proof = await controller.verifyDiagnostics!(lastFence);
     if (proof.ok) validUntil = proof.data?.validUntil;
    } catch { /* Fail closed if the Host cannot verify this view. */ }
    if (!active || ticket !== generation || lastSnapshot !== snapshot || !hasReadLease()) return;
    if (typeof validUntil !== 'number' || !Number.isFinite(validUntil) || validUntil <= Date.now()) {
     flushSync(() => loseScope());
     return;
    }
    deliver();
   },
  };
  queueMicrotask(() => void refresh());
  const timer = setInterval(() => void refresh(), POLL);
  return () => {
   active = false;
   lastFence = '';
   lastSnapshot = undefined;
   life.current = null;
   cancelRead?.();
   clearTimeout(expiry);
   clearInterval(timer);
   unsubscribe?.();
   if (typeof unsubscribeContext === 'function') unsubscribeContext();
   setView({});
  };
 }, [controller, intent, repairFocus]);
 const current = intent && view.intent === intent && view.controller === controller ? view : {};
 const display = current.validUntil && Date.now() >= current.validUntil ? {issue: 'range' as const} : current;
 return {...display, refresh: () => life.current?.refresh(),
  previewIntent: controller?.previewIntent,
  clear: controller?.clearDiagnostics ? () => controller.clearDiagnostics!() : undefined,
  disclose: (snapshot: NonNullable<View['snapshot']>, deliver: () => void) => life.current?.disclose(snapshot, deliver),
  canQueryOriginal: (id: string) => life.current?.canQuery(id) === true,
  canUseSnapshot: (snapshot: NonNullable<View['snapshot']>) => life.current?.canUseSnapshot(snapshot) === true};
}
