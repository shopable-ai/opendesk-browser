// OD-AI-WORKFLOW-COORDINATOR: L2 SW closed-fence multi-hop orchestrator.
// Reuses existing foundation IDB (frameworkKV/commandJournal/results),
// navigator.locks, and single Authority Run/Result without a second TaskDB,
// Runner, or inventing handoff.v3.
import {canonical, FoundationError} from '../../../src/platform/protocol.js';
import {permissionPattern} from '../../../src/environment.js';
import {
  reviewedChatGPTResultAdapter,
  reviewedTaskReturnModes
} from './chatgpt-result-adapter.js';
import {reviewedChatGPTV3Adapter} from './chatgpt-result-adapter-v0.3.js';

export const WEBFLOW_TASK_INTENT_V2_PROTOCOL = 'webflow.task.intent.v2';
export const WORKFLOW_HANDOFF_V2_PROTOCOL = 'opendesk.workflow.handoff.v2';
export const GATED_BY_R12_1_PRODUCT_DECISION = Object.freeze({
  flag: 'GATED_BY_R12_1_PRODUCT_DECISION',
  defaultPermitMode: 'one-shot',
  standingMultiStepDefaultEnabled: false
});
export const MAX_CHAT_BRIDGE_BYTES = 8192;

const KEY_PREFIX = 'webflow:coordinator:v1:run:';
const BINDING_PREFIX = 'webflow:coordinator:v1:binding:';
const DELIVERY_PREFIX = 'webflow:coordinator:v1:delivery:';
const QUEUE_KEY = 'webflow:coordinator:v1:queue';
const BUDGET_PREFIX = 'webflow:coordinator:v1:budget:';
const SAFE_ID = /^[A-Za-z0-9._:-]{8,128}$/u;
const CHATGPT_ORIGIN = 'https://chatgpt.com';

export const WEBFLOW_CHATGPT_VERSION_CAPABILITIES = Object.freeze({
  '0.2.2': Object.freeze({returnModes: Object.freeze(['none', 'draft', 'send']), pinRequiredForPrivilege: true, twoStageAB: false}),
  '0.2.3': Object.freeze({returnModes: Object.freeze(['none']), pinRequiredForPrivilege: false, twoStageAB: false}),
  '0.3.0': Object.freeze({returnModes: Object.freeze(['none']), pinRequiredForPrivilege: true, twoStageAB: true})
});

function fail(code, message = code) {
  return new FoundationError(code, message);
}

const utf8Bytes = value => new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value)).byteLength;

const validId = value => typeof value === 'string' && SAFE_ID.test(value);

const plainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

export function validateCrossSessionEdge(edge) {
  if (!plainObject(edge)) throw fail('E_WORKFLOW_EDGE', '跨会话边缘负载无效');
  if (edge.protocol === 'opendesk.workflow.handoff.v3' || edge.protocol === 'handoff.v3') {
    throw fail('E_WORKFLOW_PROTOCOL_FORBIDDEN', '禁止使用未授权的 handoff.v3 协议；请复用 v2 协议');
  }
  if (![WEBFLOW_TASK_INTENT_V2_PROTOCOL, WORKFLOW_HANDOFF_V2_PROTOCOL].includes(edge.protocol)) {
    throw fail('E_WORKFLOW_PROTOCOL', '仅支持 webflow.task.intent.v2 与 opendesk.workflow.handoff.v2');
  }
  return structuredClone(edge);
}

export function validateConversationBindingTuple(binding) {
  if (!plainObject(binding)) throw fail('E_WORKFLOW_BINDING', '会话绑定六元组缺失');
  const required = ['sourceOrigin', 'sourceTabId', 'sourceDocumentId', 'conversationId', 'anchorMessageId', 'workflowId'];
  for (const key of required) {
    if (!Object.hasOwn(binding, key)) throw fail('E_WORKFLOW_BINDING', `缺少会话绑定字段: ${key}`);
  }
  let parsedOrigin;
  try {
    parsedOrigin = new URL(binding.sourceOrigin).origin;
  } catch {
    throw fail('E_WORKFLOW_BINDING', 'sourceOrigin 无效');
  }
  if (parsedOrigin !== binding.sourceOrigin || !['https:', 'http:'].includes(new URL(parsedOrigin).protocol)) {
    throw fail('E_WORKFLOW_BINDING', 'sourceOrigin 必须为规范 origin');
  }
  if (!Number.isSafeInteger(binding.sourceTabId) || binding.sourceTabId < 0) {
    throw fail('E_WORKFLOW_BINDING', 'sourceTabId 无效');
  }
  if (typeof binding.sourceDocumentId !== 'string' || !binding.sourceDocumentId.trim() || binding.sourceDocumentId.length > 160) {
    throw fail('E_WORKFLOW_BINDING', 'sourceDocumentId 无效');
  }
  if (typeof binding.conversationId !== 'string' || !binding.conversationId.trim() || binding.conversationId.length > 160) {
    throw fail('E_WORKFLOW_BINDING', 'conversationId 无效');
  }
  if (!validId(binding.anchorMessageId)) {
    throw fail('E_WORKFLOW_BINDING', 'anchorMessageId 无效');
  }
  if (!validId(binding.workflowId)) {
    throw fail('E_WORKFLOW_BINDING', 'workflowId 无效');
  }
  return Object.freeze({
    sourceOrigin: binding.sourceOrigin,
    sourceTabId: binding.sourceTabId,
    sourceDocumentId: binding.sourceDocumentId,
    conversationId: binding.conversationId,
    anchorMessageId: binding.anchorMessageId,
    workflowId: binding.workflowId
  });
}

function bindingAnchorKey(binding) {
  return BINDING_PREFIX + canonical([
    binding.sourceOrigin,
    binding.sourceTabId,
    binding.sourceDocumentId,
    binding.conversationId,
    binding.anchorMessageId
  ]);
}

export function verifyStepContinuationWitness(witness) {
  if (!plainObject(witness)) throw fail('E_WORKFLOW_WITNESS', '缺少 B->C 续步见证');
  if (witness.kind === 'human') {
    const trustedClick = witness.event?.isTrusted === true || (witness.event === undefined && witness.humanGestureVerified === true);
    if (!trustedClick || witness.synthetic === true || witness.event?.synthetic === true) {
      throw fail('E_WORKFLOW_WITNESS', '人工点击必须提供原生 isTrusted 用户手势见证');
    }
    return Object.freeze({kind: 'human', verified: true});
  }
  if (witness.kind === 'controlled-automation') {
    if (typeof witness.userMessageRef !== 'string' || !witness.userMessageRef.trim() || witness.userMessageRef.length > 160) {
      throw fail('E_WORKFLOW_WITNESS', '受控自动化缺少 userMessageRef');
    }
    if (!validId(witness.runId)) {
      throw fail('E_WORKFLOW_WITNESS', '受控自动化缺少有效 runId 见证');
    }
    if (witness.authorityVerified !== true) {
      throw fail('E_WORKFLOW_WITNESS', '受控自动化 runId 尚未通过 Authority 见证校验');
    }
    return Object.freeze({
      kind: 'controlled-automation',
      verified: true,
      userMessageRef: witness.userMessageRef,
      runId: witness.runId
    });
  }
  throw fail('E_WORKFLOW_WITNESS', '未知的 B->C 续步见证类型');
}

export function resolveCoordinatorTaskCapabilities(manifest, installation) {
  if (manifest?.taskId === 'chatgpt.conversation.create') {
    const allowedModes = reviewedTaskReturnModes(manifest, installation) ?? ['none'];
    const adapterV2 = installation ? reviewedChatGPTResultAdapter({taskId: manifest.taskId, installation}) : null;
    const adapterV3 = installation && installation.targetUrl ? reviewedChatGPTV3Adapter({taskId: manifest.taskId, installation, targetUrl: installation.targetUrl}) : null;
    const version = installation?.version ?? manifest?.version;
    return Object.freeze({
      taskId: manifest.taskId,
      version,
      returnModes: Object.freeze(allowedModes),
      twoStageAB: Boolean(adapterV3 || (version === '0.3.0' && allowedModes.length > 0 && reviewedChatGPTV3Adapter({taskId: manifest.taskId, installation, targetUrl: CHATGPT_ORIGIN + '/'}))),
      reviewedPrivilegedSend: Boolean(adapterV2 && allowedModes.includes('send'))
    });
  }
  const declared = Array.isArray(manifest?.execution?.returnModes)
    ? manifest.execution.returnModes.filter(mode => mode === 'none')
    : ['none'];
  return Object.freeze({
    taskId: manifest?.taskId ?? null,
    version: installation?.version ?? manifest?.version ?? null,
    returnModes: Object.freeze(declared.length ? declared : ['none']),
    twoStageAB: false,
    reviewedPrivilegedSend: false
  });
}

export function prepareCoordinatorChatDelivery(payload, {
  structuredCitation = false,
  requestId = null,
  runId = null,
  resultId = null,
  formatText = value => typeof value === 'string' ? value : JSON.stringify(value)
} = {}) {
  if (payload === null || payload === undefined) {
    throw fail('E_BRIDGE_LIMIT', '交付负载为空');
  }
  const initialText = formatText(payload);
  if (utf8Bytes(initialText) <= MAX_CHAT_BRIDGE_BYTES) {
    return Object.freeze({ok: true, delivery: 'allowed', replyTextOmitted: false, text: initialText, bytes: utf8Bytes(initialText)});
  }
  // Never silently truncate: only structured citation mode with replyText may omit replyText and point to durable history.
  if (structuredCitation === true && plainObject(payload) && plainObject(payload.data) && typeof payload.data.replyText === 'string') {
    if (!validId(requestId) || !validId(runId) || !validId(resultId)) {
      const error = fail('E_BRIDGE_LIMIT', '结构化引文超限且缺少原始引用标识；拒绝交付，保留完整结果');
      error.delivery = 'refused';
      throw error;
    }
    const reduced = structuredClone(payload);
    delete reduced.data.replyText;
    reduced.data.replyTextOmitted = true;
    reduced.data.resultReference = {
      requestId,
      runId,
      resultId,
      access: 'webflow-trusted-history'
    };
    const compactText = formatText(reduced);
    if (utf8Bytes(compactText) <= MAX_CHAT_BRIDGE_BYTES) {
      return Object.freeze({
        ok: true,
        delivery: 'allowed',
        replyTextOmitted: true,
        resultReference: reduced.data.resultReference,
        text: compactText,
        bytes: utf8Bytes(compactText),
        payload: reduced
      });
    }
  }
  const error = fail('E_BRIDGE_LIMIT', '投递负载超过 8192 UTF-8 字节上限；严禁静默截断，已拒绝交付');
  error.delivery = 'refused';
  throw error;
}

export function projectR2ToastStates({execution = 'unknown', persistence = 'not-confirmed', delivery = 'not-sent'} = {}) {
  const execMap = {
    running: {status: 'running', label: '任务正在执行'},
    completed: {status: 'completed', label: '任务脚本已执行完成'},
    failed: {status: 'failed', label: '任务执行失败'},
    stopped: {status: 'stopped', label: '任务已停止'},
    unknown: {status: 'unknown', label: '任务执行状态未知'}
  };
  const persistMap = {
    verified: {status: 'verified', label: '持久结果已验证保存'},
    'not-confirmed': {status: 'not-confirmed', label: '持久结果尚未确认'},
    'not-available': {status: 'not-available', label: '持久结果不可读取'},
    unknown: {status: 'unknown', label: '持久状态未知'}
  };
  const deliveryMap = {
    confirmed: {status: 'confirmed', label: '已确认投递至原会话'},
    drafted: {status: 'drafted', label: '已写入原会话草稿（未发送）'},
    refused: {status: 'refused', label: '因体积或权限约束已拒绝回传（原结果已保留）'},
    'not-required': {status: 'not-required', label: '无需回传原会话'},
    'not-sent': {status: 'not-sent', label: '尚未向原会话投递'},
    unknown: {status: 'unknown', label: '回传投递结果未知，禁止自动重试'}
  };
  return Object.freeze({
    execution: Object.freeze(execMap[execution] ?? execMap.unknown),
    persistence: Object.freeze(persistMap[persistence] ?? persistMap['not-confirmed']),
    delivery: Object.freeze(deliveryMap[delivery] ?? deliveryMap.unknown)
  });
}

export function createWebFlowCoordinator({
  storage,
  loadFoundation = null,
  api = globalThis.chrome,
  locks = globalThis.navigator?.locks,
  clock = Date.now,
  isSlotAvailable = null,
  verifyLiveSourceA = null,
  verifyLockB = null,
  verifyControlledRunWitness = null,
  executeChildB = null,
  deliverToA = null,
  standingMultiStepEnabled = GATED_BY_R12_1_PRODUCT_DECISION.standingMultiStepDefaultEnabled
} = {}) {
  const getStorage = async () => storage ?? (await loadFoundation())?.storage;
  const runLock = async (name, work) => {
    if (!locks?.request) throw fail('E_TOOL_LOCK', '缺少协调器浏览器排他锁 navigator.locks');
    return locks.request(name, work);
  };

  async function readWorkflow(id) {
    if (!validId(id)) throw fail('E_WORKFLOW_ID', 'workflowId 无效');
    const db = await getStorage();
    return db.transaction(['frameworkKV'], 'readonly', tx => tx.get('frameworkKV', KEY_PREFIX + id));
  }

  async function inspectWitness(witness) {
    if (witness?.kind === 'controlled-automation' && witness.authorityVerified !== true) {
      if (typeof verifyControlledRunWitness === 'function') {
        const verified = await verifyControlledRunWitness(witness);
        return verifyStepContinuationWitness({...witness, authorityVerified: verified === true});
      }
      const db = await getStorage();
      const verified = await db.transaction(['runs', 'results'], 'readonly', async tx => {
        const run = await tx.get('runs', witness.runId);
        if (!run || run.tag !== 'controller-run' || run.state !== 'completed' || !run.resultId) return false;
        const result = await tx.get('results', run.resultId);
        return Boolean(result && result.runId === run.runId && result.state === 'completed' &&
          result.outcome?.value?.userMessageRef === witness.userMessageRef);
      });
      return verifyStepContinuationWitness({...witness, authorityVerified: verified === true});
    }
    return verifyStepContinuationWitness(witness);
  }

  async function seedStandingBudget({budgetId, totalSteps} = {}) {
    if (!validId(budgetId) || !Number.isSafeInteger(totalSteps) || totalSteps < 1 || totalSteps > 100) {
      throw fail('E_WORKFLOW_BUDGET_SCHEMA', '常驻多步预算参数无效');
    }
    return runLock('webflow:coordinator:budget:' + budgetId, async () => {
      const db = await getStorage();
      return db.transaction(['frameworkKV'], 'readwrite', async tx => {
        const record = {
          tag: 'webflow-coordinator-budget-v1',
          budgetId,
          remainingBudget: totalSteps,
          updatedAt: clock()
        };
        await tx.put('frameworkKV', record, BUDGET_PREFIX + budgetId);
        return structuredClone(record);
      });
    });
  }

  async function enqueue(input) {
    if (!plainObject(input)) throw fail('E_WORKFLOW_INPUT', '工作流输入必须是普通对象');
    if (input.edge !== undefined) validateCrossSessionEdge(input.edge);
    const binding = validateConversationBindingTuple(input.binding);
    const {workflowId} = binding;
    if (!validId(input.deliveryKey)) throw fail('E_WORKFLOW_INPUT', 'deliveryKey 无效');
    if (!Number.isSafeInteger(input.workflowDeadlineAt) || input.workflowDeadlineAt <= clock()) {
      throw fail('E_WORKFLOW_DEADLINE_EXPIRED', '工作流已过截止时间或 deadline 无效');
    }
    const permitMode = input.permitMode ?? 'one-shot';
    if (!['one-shot', 'standing-multi-step'].includes(permitMode)) {
      throw fail('E_WORKFLOW_PERMIT', '未知的准入许可模式');
    }
    if (permitMode === 'standing-multi-step') {
      if (standingMultiStepEnabled !== true) {
        throw fail('E_GATED_BY_R12_1_PRODUCT_DECISION', '多步无人值守常驻授权受 GATED_BY_R12_1_PRODUCT_DECISION 门控，默认仅允许逐候选 OneShotRequestPermit');
      }
      if (!validId(input.budgetId)) {
        throw fail('E_WORKFLOW_BUDGET_SCHEMA', '多步常驻授权缺少 budgetId');
      }
    } else if (!validId(input.oneShotPermitId)) {
      throw fail('E_WORKFLOW_PERMIT', 'OneShotRequestPermit 模式必须提供逐候选 oneShotPermitId');
    }

    return runLock('webflow:coordinator:queue', async () => {
      const db = await getStorage();
      return db.transaction(['frameworkKV'], 'readwrite', async tx => {
        const runKey = KEY_PREFIX + workflowId;
        if (await tx.get('frameworkKV', runKey)) {
          throw fail('E_WORKFLOW_DUPLICATE', 'workflowId 已存在');
        }
        const bKey = bindingAnchorKey(binding);
        if (await tx.get('frameworkKV', bKey)) {
          throw fail('E_WORKFLOW_BINDING_CONFLICT', '原会话锚点已绑定其他工作流或禁止复用');
        }
        const dKey = DELIVERY_PREFIX + input.deliveryKey;
        if (await tx.get('frameworkKV', dKey)) {
          throw fail('E_WORKFLOW_DELIVERY_DUPLICATE', 'deliveryKey 已被使用，禁止重复交付');
        }
        const record = {
          tag: 'webflow-coordinator-run-v1',
          workflowId,
          status: 'QUEUED',
          haltedOnUnknown: false,
          permitMode,
          ...(permitMode === 'one-shot' ? {oneShotPermitId: input.oneShotPermitId} : {budgetId: input.budgetId}),
          binding,
          originalAAnchorMessageId: binding.anchorMessageId,
          deliveryKey: input.deliveryKey,
          workflowDeadlineAt: input.workflowDeadlineAt,
          taskRequest: input.taskRequest ? structuredClone(input.taskRequest) : null,
          sourceUrls: Array.isArray(input.sourceUrls) ? [...input.sourceUrls] : [binding.sourceOrigin + '/'],
          childBCreated: false,
          bRunId: null,
          resultId: null,
          lastError: null,
          createdAt: clock(),
          updatedAt: clock()
        };
        const queue = (await tx.get('frameworkKV', QUEUE_KEY)) ?? [];
        const nextQueue = [...queue.filter(id => id !== workflowId), workflowId];
        await tx.put('frameworkKV', {workflowId, createdAt: record.createdAt}, bKey);
        await tx.put('frameworkKV', {workflowId, createdAt: record.createdAt}, dKey);
        await tx.put('frameworkKV', record, runKey);
        await tx.put('frameworkKV', nextQueue, QUEUE_KEY);
        return structuredClone(record);
      });
    });
  }

  async function transitionStatus(workflowId, updater) {
    return runLock('webflow:coordinator:queue', async () => {
      const db = await getStorage();
      return db.transaction(['frameworkKV'], 'readwrite', async tx => {
        const runKey = KEY_PREFIX + workflowId;
        const current = await tx.get('frameworkKV', runKey);
        if (!current) throw fail('E_WORKFLOW_NOT_FOUND', '工作流不存在');
        const next = await updater(current, tx);
        next.updatedAt = clock();
        await tx.put('frameworkKV', next, runKey);
        if (['COMPLETED', 'FAILED', 'UNKNOWN'].includes(next.status)) {
          const queue = (await tx.get('frameworkKV', QUEUE_KEY)) ?? [];
          await tx.put('frameworkKV', queue.filter(id => id !== workflowId), QUEUE_KEY);
        }
        return structuredClone(next);
      });
    });
  }

  async function verifyRuntimePreconditions(workflow, {requireLockB = true, phase = 'dequeue'} = {}) {
    if (workflow.status === 'UNKNOWN' || workflow.haltedOnUnknown === true) {
      throw fail('E_WORKFLOW_UNKNOWN_HALTED', '工作流处于 UNKNOWN 状态，已安全停机并禁止重放');
    }
    if (clock() >= workflow.workflowDeadlineAt) {
      await transitionStatus(workflow.workflowId, current => ({
        ...current,
        status: 'FAILED',
        lastError: {code: 'E_WORKFLOW_DEADLINE_EXPIRED', message: `${phase} 时超过 workflowDeadlineAt`}
      }));
      throw fail('E_WORKFLOW_DEADLINE_EXPIRED', '超过 workflowDeadlineAt，拒绝执行或发送');
    }
    if (typeof isSlotAvailable === 'function') {
      const slotFree = await isSlotAvailable(workflow);
      if (slotFree !== true) return {deferred: 'slot-busy'};
    }
    if (typeof verifyLiveSourceA === 'function') {
      const aLive = await verifyLiveSourceA(workflow.binding, {
        expectedAnchorMessageId: workflow.originalAAnchorMessageId,
        phase
      });
      if (aLive !== true) {
        await transitionStatus(workflow.workflowId, current => ({
          ...current,
          status: 'FAILED',
          lastError: {code: 'E_WORKFLOW_SOURCE_CHANGED', message: '源对话 A、文档或锚点消息已变化'}
        }));
        throw fail('E_WORKFLOW_SOURCE_CHANGED', '实时源 A / Anchor 校验失败');
      }
    }
    if (typeof api?.permissions?.contains === 'function') {
      const origins = workflow.sourceUrls.map(url => permissionPattern(url));
      const granted = await api.permissions.contains({origins}).catch(() => false);
      if (granted !== true) {
        await transitionStatus(workflow.workflowId, current => ({
          ...current,
          status: 'FAILED',
          lastError: {code: 'E_PERMISSION', message: 'Chrome 站点权限已撤销'}
        }));
        throw fail('E_PERMISSION', '站点权限已撤销，停止执行');
      }
    }
    if (requireLockB && typeof verifyLockB === 'function') {
      const ok = await verifyLockB(workflow.taskRequest, workflow);
      if (ok !== true) {
        await transitionStatus(workflow.workflowId, current => ({
          ...current,
          status: 'FAILED',
          lastError: {code: 'E_PERMISSION', message: 'Lock B 委派范围已失效或被撤销'}
        }));
        throw fail('E_PERMISSION', 'Lock B 校验未通过');
      }
    }
    return {deferred: null};
  }

  async function processQueuedWorkflow(workflowId, {witness = null} = {}) {
    const initial = await readWorkflow(workflowId);
    if (!initial) throw fail('E_WORKFLOW_NOT_FOUND', '工作流不存在');
    if (initial.status === 'UNKNOWN' || initial.haltedOnUnknown === true) {
      throw fail('E_WORKFLOW_UNKNOWN_HALTED', 'UNKNOWN 状态已停机，拒绝重试');
    }
    if (initial.status !== 'QUEUED') {
      return structuredClone(initial);
    }
    if (witness !== null) {
      await inspectWitness(witness);
    }

    const precheck = await verifyRuntimePreconditions(initial, {phase: 'dequeue-before-b'});
    if (precheck.deferred) return structuredClone(initial);

    // Atomic transition (and atomic budget decrement when standingMultiStep is enabled) BEFORE creating B.
    const admitted = await runLock('webflow:coordinator:queue', async () => {
      const db = await getStorage();
      return db.transaction(['frameworkKV'], 'readwrite', async tx => {
        const current = await tx.get('frameworkKV', KEY_PREFIX + workflowId);
        if (!current) throw fail('E_WORKFLOW_NOT_FOUND', '工作流不存在');
        if (current.status === 'UNKNOWN' || current.haltedOnUnknown) {
          throw fail('E_WORKFLOW_UNKNOWN_HALTED', 'UNKNOWN 状态已停机');
        }
        if (current.status !== 'QUEUED') return current;
        if (current.permitMode === 'standing-multi-step') {
          if (standingMultiStepEnabled !== true) {
            throw fail('E_GATED_BY_R12_1_PRODUCT_DECISION', 'GATED_BY_R12_1_PRODUCT_DECISION 门控阻止常驻多步创建 B');
          }
          const budgetKey = BUDGET_PREFIX + current.budgetId;
          const budget = await tx.get('frameworkKV', budgetKey);
          if (!budget || !Number.isSafeInteger(budget.remainingBudget) || budget.remainingBudget < 1) {
            throw fail('E_WORKFLOW_BUDGET_EXHAUSTED', '常驻多步预算不足，拒绝创建子会话 B');
          }
          budget.remainingBudget -= 1;
          budget.updatedAt = clock();
          await tx.put('frameworkKV', budget, budgetKey);
        }
        const next = {
          ...current,
          status: 'B_CREATING',
          childBCreated: true,
          updatedAt: clock()
        };
        const queue = (await tx.get('frameworkKV', QUEUE_KEY)) ?? [];
        await tx.put('frameworkKV', next, KEY_PREFIX + workflowId);
        await tx.put('frameworkKV', queue.filter(id => id !== workflowId), QUEUE_KEY);
        return next;
      });
    });

    if (admitted.status !== 'B_CREATING') return structuredClone(admitted);

    try {
      if (typeof executeChildB !== 'function') return structuredClone(admitted);
      const bOutcome = await executeChildB(structuredClone(admitted));
      if (!bOutcome?.runId || bOutcome.uncertain === true) {
        return await transitionStatus(workflowId, current => ({
          ...current,
          status: 'UNKNOWN',
          haltedOnUnknown: true,
          lastError: {code: 'E_WORKFLOW_B_UNKNOWN', message: 'B 创建或执行回执不明确，已停机'}
        }));
      }
      const readyForSend = await transitionStatus(workflowId, current => ({
        ...current,
        status: 'A_DELIVERING',
        bRunId: bOutcome.runId,
        resultId: bOutcome.resultId ?? null
      }));
      if (typeof deliverToA !== 'function') return readyForSend;

      // Re-verify real-time source A, permissions, deadline, and Lock B BEFORE send!
      const beforeSend = await verifyRuntimePreconditions(readyForSend, {phase: 'before-send'});
      if (beforeSend.deferred) {
        return await transitionStatus(workflowId, current => ({
          ...current,
          status: 'UNKNOWN',
          haltedOnUnknown: true,
          lastError: {code: 'E_WORKFLOW_SEND_BLOCKED', message: '发送前槽位被占或上下文改变'}
        }));
      }
      const deliveryReceipt = await deliverToA(readyForSend, bOutcome);
      if (deliveryReceipt?.ok !== true || deliveryReceipt.uncertain === true) {
        return await transitionStatus(workflowId, current => ({
          ...current,
          status: 'UNKNOWN',
          haltedOnUnknown: true,
          lastError: {code: deliveryReceipt?.code || 'E_WORKFLOW_DELIVERY_UNKNOWN', message: '回传结果未知，禁止重试'}
        }));
      }
      return await transitionStatus(workflowId, current => ({
        ...current,
        status: 'COMPLETED',
        deliveryReceipt: structuredClone(deliveryReceipt)
      }));
    } catch (error) {
      return await transitionStatus(workflowId, current => ({
        ...current,
        status: 'UNKNOWN',
        haltedOnUnknown: true,
        lastError: {code: error?.code || 'E_WORKFLOW_UNKNOWN', message: String(error?.message || error)}
      }));
    }
  }

  async function onStartup() {
    const db = await getStorage();
    const queue = await db.transaction(['frameworkKV'], 'readonly', tx => tx.get('frameworkKV', QUEUE_KEY));
    if (!Array.isArray(queue) || !queue.length) return [];
    const results = [];
    for (const workflowId of queue) {
      try {
        results.push(await processQueuedWorkflow(workflowId));
      } catch (error) {
        results.push({workflowId, status: 'halted', code: error?.code || 'E_WORKFLOW_STARTUP'});
      }
    }
    return results;
  }

  return Object.freeze({
    enqueue,
    seedStandingBudget,
    readWorkflow,
    processQueuedWorkflow,
    verifyStepContinuationWitness: inspectWitness,
    onStartup,
    resolveCapabilities: resolveCoordinatorTaskCapabilities,
    prepareChatDelivery: prepareCoordinatorChatDelivery,
    projectR2ToastStates
  });
}
