// OD-AI-WORKFLOW-COORDINATOR: L2 SW closed-fence multi-hop orchestrator.
// Reuses existing foundation IDB (frameworkKV/commandJournal/results),
// navigator.locks, and single Authority Run/Result without a second TaskDB,
// Runner, or inventing handoff.v3.
import {canonical, digestUtf8, FoundationError} from '../../../src/platform/protocol.js';
import {installedKey} from '../../../src/platform/tasks/contract.js';
import {decodeValue} from '../../../src/platform/page-port/codec.js';
import {validateWebFlowTaskIntentV2} from '../src/task-intent-contract.js';
import {permissionPattern} from '../../../src/environment.js';
import {chatGPTConversationId} from '../../../src/native-agent/workspace-chatgpt-core.js';
import {
  assertOriginalAReceipt,
  reviewedChatGPTResultAdapter,
  reviewedTaskReturnModes,
  verifyInstalledChatGPTResultIfSupported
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

// A navigation changes the document identity, not the official message that
// originated from a controlled delivery. Use the existing anchor namespace.
function deliveryAnchor(binding, messageId) {
  return BINDING_PREFIX + canonical([binding.sourceOrigin, binding.conversationId, messageId]);
}

const verifiedRun = Symbol('verified controller result');
export function verifyStepContinuationWitness(witness, proof) {
  if (!plainObject(witness)) throw fail('E_WORKFLOW_WITNESS', '缺少 B->C 续步见证');
  if (witness.kind === 'human') {
    const trustedClick = witness.event?.isTrusted === true;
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
    if (proof !== verifiedRun) {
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

  // Read only the original Authority run and the Gate request it consumed.
  async function parentEvidence(tx, parent, child, {linked = false} = {}) {
    const {witness, binding} = child;
    const request = parent.taskRequest;
    const run = await tx.get('runs', witness.runId);
    const original = await tx.get('commandJournal', 'web-task-request:' + request.requestId);
    if (witness.kind !== 'controlled-automation' || witness.parentRequestId !== request.requestId ||
        parent.bRunId !== witness.runId || run?.tag !== 'controller-run' || run.requestId !== request.requestId ||
        original?.tag !== 'web-task-request' || original.requestId !== request.requestId || original.runId !== run.runId ||
        original.status !== 'consumed' || !original.controllerAdmitted || original.authorizationRevoked || original.scope?.returnMode !== 'none' ||
        original.scope.taskId !== request.taskId || canonical(original.scope.args) !== canonical(request.args) ||
        run.target?.tabId !== binding.sourceTabId || run.target.documentId !== binding.sourceDocumentId ||
        binding.sourceOrigin !== CHATGPT_ORIGIN || binding.anchorMessageId !== witness.userMessageRef ||
        (parent.resultId && parent.resultId !== run.resultId)) throw fail('E_WORKFLOW_WITNESS');
    if (run.state !== 'completed' || !run.resultId || run.retirementState !== 'released') return null;
    const result = await tx.get('results', run.resultId);
    if (!result) return null;
    const durable = verifyInstalledChatGPTResultIfSupported({run, results: [result]}, run.runId,
      original.scope.installation, request);
    const value = durable?.value;
    if (!value?.send || value.userMessageRef !== witness.userMessageRef ||
        value.assistantMessageRef !== witness.assistantMessageRef || value.conversationId !== binding.conversationId ||
        (!linked && value.replyText !== witness.replyText)) throw fail('E_WORKFLOW_WITNESS');
    return durable;
  }

  async function inspectWitness(witness) {
    if (witness?.kind !== 'controlled-automation') return verifyStepContinuationWitness(witness);
    if (!validId(witness.workflowId) || !validId(witness.runId)) throw fail('E_WORKFLOW_WITNESS');
    const db = await getStorage();
    return db.transaction(evidenceStores, 'readonly', async tx => {
      const current = await tx.get('frameworkKV', KEY_PREFIX + witness.workflowId);
      const parent = current?.parent ?? current;
      const child = current?.parent ? current : current?.continuation;
      if (!child || terminal.has(current.status) || canonical(child.witness) !== canonical(witness) ||
          !await parentEvidence(tx, parent, child) ||
          await verifyControlledRunWitness?.(witness, {tx, parent, child, phase: 'inspect'}) !== true) {
        throw fail('E_WORKFLOW_WITNESS');
      }
      return verifyStepContinuationWitness(witness, verifiedRun);
    });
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
    input = structuredClone(input);
    if (input.edge !== undefined) validateCrossSessionEdge(input.edge);
    const binding = validateConversationBindingTuple(input.binding);
    const {workflowId} = binding;
    if (!validId(input.deliveryKey)) throw fail('E_WORKFLOW_INPUT', 'deliveryKey 无效');
    if (!Number.isSafeInteger(input.workflowDeadlineAt) || input.workflowDeadlineAt <= clock()) {
      throw fail('E_WORKFLOW_DEADLINE_EXPIRED', '工作流已过截止时间或 deadline 无效');
    }
    if (input.witness) return stageContinuation(input, binding);
    if (input.sourceUrls !== undefined && !Array.isArray(input.sourceUrls)) throw fail('E_WORKFLOW_INPUT');
    if (input.nextTaskId && (input.taskRequest?.args?.send !== true || input.taskRequest.returnMode !== 'none' ||
        !validId(input.taskRequest.requestId) || input.taskRequest.installation?.version !== '0.2.3' ||
        input.taskRequest.taskId !== 'chatgpt.conversation.create')) throw fail('E_WORKFLOW_EDGE');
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
        if (await tx.get('frameworkKV', bKey) ||
            await tx.get('frameworkKV', deliveryAnchor(binding, binding.anchorMessageId))) {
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
          revision: 1,
          ...(input.nextTaskId ? {nextTaskId: input.nextTaskId} : {}),
          haltedOnUnknown: false,
          permitMode,
          ...(permitMode === 'one-shot' ? {oneShotPermitId: input.oneShotPermitId} : {budgetId: input.budgetId}),
          binding,
          originalAAnchorMessageId: binding.anchorMessageId,
          deliveryKey: input.deliveryKey,
          workflowDeadlineAt: input.workflowDeadlineAt,
          taskRequest: input.taskRequest ? structuredClone(input.taskRequest) : null,
          sourceUrls: [...new Set([binding.sourceOrigin + '/', ...(input.sourceUrls ?? [])])],
          childBCreated: false,
          bRunId: null,
          resultId: null,
          lastError: null,
          createdAt: clock(),
          updatedAt: clock()
        };
        const queue = (await tx.get('frameworkKV', QUEUE_KEY)) ?? [];
        checkDeadline(record);
        const nextQueue = [...queue.filter(id => id !== workflowId), workflowId];
        await tx.put('frameworkKV', {workflowId, createdAt: record.createdAt}, bKey);
        await tx.put('frameworkKV', {workflowId, createdAt: record.createdAt}, dKey);
        await tx.put('frameworkKV', record, runKey);
        await tx.put('frameworkKV', nextQueue, QUEUE_KEY);
        return structuredClone(record);
      });
    });
  }

  const evidenceStores = ['frameworkKV', 'runs', 'results', 'commandJournal'];
  const terminal = new Set(['COMPLETED', 'STOPPED', 'FAILED', 'UNKNOWN']);
  const claimable = new Set(['QUEUED', 'BLOCKED_DEPENDENCY', 'CLAIMED']);

  // This compiled edge can propose exactly one unsent draft. The ordinary
  // Gate owns both claims; the coordinator never dispatches a second Run.
  const draftEdge = 'chatgpt.conversation.create@0.2.3:send-none/draft-none:1';
  const isStep = (row, send) => row?.intentProtocol === WEBFLOW_TASK_INTENT_V2_PROTOCOL &&
    row.scope.taskId === 'chatgpt.conversation.create' && row.scope.installation?.version === '0.2.3' &&
    row.scope.returnMode === 'none' && row.scope.args.send === send && Boolean(row.invocation?.accountScope);
  const isSendOnce = row => row.v2Authorization?.kind === 'send-once' &&
    row.v2Authorization.permitId === row.autoGrantId;

  function matchesParentDebit(flow, parent) {
    if (!flow || !parent || (parent.v2Authorization && !isSendOnce(parent))) return false;
    // Only standing-grant parents can predate both budget fields.
    if (!Object.hasOwn(flow, 'remainingBudget') && !Object.hasOwn(flow, 'bDebit')) return !parent.v2Authorization;
    const debit = flow.bDebit;
    return flow.remainingBudget === 0 && Number.isSafeInteger(debit?.consumedAt) &&
      debit.requestId === flow.rootRequestId && debit.jobId === parent.jobId &&
      debit.grantId === parent.autoGrantId && debit.consumedAt === parent.consumedAt;
  }

  async function storeStep(tx, flow, status) {
    flow.status = status;
    flow.updatedAt = clock();
    flow.revision++;
    await tx.put('frameworkKV', flow, KEY_PREFIX + flow.workflowId);
    if (flow.revision === 1 || terminal.has(status)) {
      const queue = await tx.get('frameworkKV', QUEUE_KEY) ?? [];
      const remaining = queue.filter(id => id !== flow.workflowId);
      if (!terminal.has(status)) remaining.push(flow.workflowId);
      await tx.put('frameworkKV', remaining, QUEUE_KEY);
    }
  }

  async function verifyParent(tx, flow, child, completeReply) {
    const parent = await tx.get('commandJournal', 'web-task-request:' + flow.rootRequestId);
    const run = await tx.get('runs', flow.bRunId);
    const pin = parent?.scope?.installation;
    if (!parent || !run?.namespace || api?.runtime?.id && run.namespace !== 'tool:' + api.runtime.id)
      throw fail('E_WORKFLOW_WITNESS');
    const installed = await tx.get('frameworkKV', installedKey(run.namespace, parent.scope.taskId));
    const auth = run?.installedTaskAuthorization;
    if (!isStep(parent, true) || !isStep(child, false) || parent.workflow?.id !== flow.workflowId ||
        !matchesParentDebit(flow, parent) ||
        parent.workflow.step !== 'B' || parent.jobId !== flow.rootJobId || parent.webDelivery !== 'not-required' ||
        parent.webObservation?.execution !== 'completed' || parent.webObservation.resultId !== flow.resultId ||
        parent.webObservation.runId !== flow.bRunId || run?.hostDocumentId !== parent.webHostDocumentId ||
        run?.outcomeUncertain || run?.runRevision !== flow.runRevision ||
        auth?.taskId !== parent.scope.taskId || auth.version !== pin.version || auth.manifestHash !== pin.manifestHash ||
        installed?.tag !== 'task-installed-v1' || installed.namespace !== run.namespace || installed.version !== pin.version ||
        installed.taskId !== parent.scope.taskId || !installed.enabled || installed.scriptId !== pin.scriptId ||
        installed.manifestHash !== pin.manifestHash || !parent.controllerSubmitted || parent.autoGrantId !== flow.rootGrantId ||
        [auth, installed].some(item => item.authorization?.installationId !== pin.installationId ||
          item.authorization.generation !== pin.generation) || canonical(decodeValue(run.paramsWire)) !== canonical(parent.scope.args) ||
        canonical(child.scope.installation) !== canonical(pin) || child.invocation.accountScope !== parent.invocation.accountScope ||
        child.source.url !== run.retainedTarget?.url || clock() >= flow.workflowDeadlineAt) throw fail('E_WORKFLOW_WITNESS');
    const {officialUserMessageId, officialAssistantMessageId, conversationId} = child.invocation;
    // Only the first append can establish the link. Later IDB transitions
    // rejoin the immutable result and the already committed child slot.
    const linked = Boolean(flow.childRequestId);
    if (linked && (flow.childJobId !== child.jobId || !child.parentReplySha256 || flow.replySha256 !== child.parentReplySha256))
      throw fail('E_WORKFLOW_WITNESS');
    const proof = await parentEvidence(tx, {...flow, taskRequest: {...parent.scope, requestId: parent.requestId}}, {
      binding: {sourceTabId: child.source.tabId, sourceDocumentId: child.source.documentId,
        sourceOrigin: child.scope.sourceOrigin, anchorMessageId: officialUserMessageId, conversationId},
      witness: {kind: 'controlled-automation', runId: flow.bRunId, parentRequestId: parent.requestId,
        userMessageRef: officialUserMessageId, assistantMessageRef: officialAssistantMessageId, replyText: completeReply}
    }, {linked});
    if (!proof || proof.resultId !== flow.resultId) throw fail('E_WORKFLOW_WITNESS');
    return proof.value.replyText;
  }

  function unresolvedDeliveries(entries, source, userId) {
    const conversation = chatGPTConversationId(source.url);
    const pending = [];
    for (const row of entries) {
      if (row.tag !== 'web-task-request' || !row.webDispatchIntent || row.scope?.returnMode !== 'send') continue;
      const message = row.webObservation?.messageId;
      if (message && message === userId) throw fail('E_WORKFLOW_FEEDBACK');
      if (row.source.url !== source.url && (!conversation || conversation !== chatGPTConversationId(row.source.url))) continue;
      if (!message) {
        if (!Number.isFinite(row.webDeliveryStages?.submitAt)) throw fail('E_WORKFLOW_FEEDBACK');
        pending.push(row.webDispatchIntent.deliveryKey ?? row.requestId);
      } else if (!userId) throw fail('E_WORKFLOW_FEEDBACK');
    }
    return pending.sort();
  }

  // An unbound submission stays unknown. A new native edit can authorize
  // a different round, never confirm the original effect. Proofs are scoped
  // to this worker and are rechecked against the journal inside admission.
  const independentRounds = new Map();
  async function reviewDocumentRound(source, round) {
    const db = await getStorage();
    const pending = await db.transaction(['commandJournal'], 'readonly', async tx =>
      unresolvedDeliveries(await tx.all('commandJournal'), source, round.userId));
    if (!pending.length) return;
    const {userId, assistantId} = round;
    if (round.edited !== true || userId === assistantId || ![userId, assistantId].every(value =>
      typeof value === 'string' && /^[A-Za-z0-9._:-]{8,128}$/u.test(value))) throw fail('E_WORKFLOW_FEEDBACK');
    const proof = crypto.randomUUID();
    if (independentRounds.size >= 128) independentRounds.delete(independentRounds.keys().next().value);
    independentRounds.set(proof, canonical([source, userId, assistantId, pending]));
    return proof;
  }

  async function admitStep(tx, entries, row, requestId, assertParent, replyProof) {
    // A controlled target never becomes a new root just because a tab was
    // reloaded or a page presented another candidate/protocol.
    const requests = entries.filter(item => item?.tag === 'web-task-request');
    const pending = unresolvedDeliveries(requests, row.source, row.originalAAnchorMessageId);
    if (pending.length) {
      const proof = independentRounds.get(replyProof.roundProof);
      if (!proof || !row.invocation || proof !== canonical([row.source, row.invocation.officialUserMessageId,
        row.invocation.officialAssistantMessageId, pending])) throw fail('E_WORKFLOW_FEEDBACK');
      independentRounds.delete(replyProof.roundProof);
    }
    const runs = await Promise.all(requests.filter(item => item.runId && item.site?.adapter === 'chatgpt')
      .map(item => tx.get('runs', item.runId)));
    const targets = runs.filter(run => run?.tag === 'controller-run' &&
      run.target?.mode === 'owned' && (run.retainedTarget?.url === row.source.url ||
        run.target.tabId === row.source.tabId && run.target.documentId === row.source.documentId));
    if (!targets.length) {
      if (replyProof.parentRequestId !== undefined) throw fail('E_WORKFLOW_WITNESS');
      if (!isStep(row, true)) return;
      reviewedChatGPTResultAdapter(row.scope);
      const workflowId = crypto.randomUUID();
      if (await tx.get('frameworkKV', KEY_PREFIX + workflowId)) throw fail('E_WORKFLOW_DUPLICATE');
      row.workflow = {id: workflowId, step: 'B'};
      await storeStep(tx, {tag: 'webflow-coordinator-run-v1', workflowId, definition: draftEdge,
        rootRequestId: requestId, rootJobId: row.jobId, workflowDeadlineAt: row.expiresAt,
        remainingBudget: 1, ...(row.autoGrantId ? {rootGrantId: row.autoGrantId} : {}),
        revision: 0, createdAt: clock()}, row.pendingAuto ? 'PENDING_APPROVAL' : 'QUEUED');
      return;
    }
    const [run] = targets;
    if (replyProof.parentRequestId !== undefined && replyProof.parentRequestId !== run.requestId)
      throw fail('E_WORKFLOW_WITNESS');
    const parent = requests.find(item => item.requestId === run.requestId && item.runId === run.runId);
    if (targets.length !== 1 || !isStep(row, false) || !row.pendingAuto || row.autoGrantId ||
        run.target.tabId !== row.source.tabId || run.target.documentId !== row.source.documentId ||
        parent?.workflow?.step !== 'B' || parent.status !== 'consumed' || parent.authorizationRevoked ||
        parent.invocation.accountScope !== row.invocation.accountScope) throw fail('E_WORKFLOW_FEEDBACK');
    const flow = await tx.get('frameworkKV', KEY_PREFIX + parent.workflow.id);
    if (flow?.definition !== draftEdge || flow.rootRequestId !== parent.requestId || flow.childRequestId ||
        clock() >= flow.workflowDeadlineAt || !['B_CREATING', 'WAITING_PARENT'].includes(flow.status))
      throw fail('E_WORKFLOW_EDGE');
    assertParent(parent);
    if (!replyProof.digest) throw fail('E_WORKFLOW_WITNESS');
    const observed = {source: row.source, invocation: row.invocation, candidate: row.candidate, runId: run.runId,
      replySha256: replyProof.digest};
    if (flow.early && canonical(flow.early) !== canonical(observed)) throw fail('E_WORKFLOW_WITNESS');
    if (flow.status === 'B_CREATING') {
      if (!flow.early) await storeStep(tx, {...flow, early: observed}, flow.status);
      return 'waiting';
    }
    await verifyParent(tx, flow, row, replyProof.completeReply);
    row.parentReplySha256 = flow.replySha256 = replyProof.digest;
    row.expiresAt = Math.min(row.expiresAt, flow.workflowDeadlineAt);
    row.workflow = {id: flow.workflowId, step: 'C', parentRequestId: parent.requestId};
    delete flow.early;
    flow.childRequestId = requestId;
    flow.childJobId = row.jobId;
    await storeStep(tx, flow, 'PENDING_APPROVAL');
  }

  async function blockStepDependency(row, requestId, causeCode) {
    await change(row.workflow.id, null, async (flow, tx) => {
      if (flow.definition !== draftEdge || flow.status !== 'QUEUED' ||
          (flow.childRequestId ?? flow.rootRequestId) !== requestId) return null;
      const original = await tx.get('commandJournal', 'web-task-request:' + requestId);
      if (original?.tag !== 'web-task-request' || original.requestId !== requestId ||
          original.workflow?.id !== flow.workflowId || original.jobId !== row.jobId ||
          original.autoGrantId !== row.autoGrantId || original.status !== 'approved' ||
          original.authorizationRevoked || original.consumedAt != null || original.claimAttempted ||
          original.controllerSubmitted || original.runId) return null;
      return {...flow, status: 'BLOCKED_DEPENDENCY', lastError: {code: 'E_WORKFLOW_DEPENDENCY_MISSING', causeCode}};
    });
  }

  async function verifyBGrant(tx, previous, row, requestId, legacy) {
    const grant = row.v2Authorization;
    if (previous.autoGrantId !== row.autoGrantId || previous.autoEpoch !== row.autoEpoch ||
        previous.approvalExpiresAt !== row.approvalExpiresAt || previous.approvedAt !== row.approvedAt ||
        canonical(previous.v2Authorization ?? null) !== canonical(grant ?? null)) throw fail('E_WORKFLOW_PERMIT');
    // Gate has checked the live standing grant or historical grant against its policy epoch.
    if (!grant) return;
    if (legacy && !Object.hasOwn(grant, 'kind') && !Object.hasOwn(grant, 'permitId') &&
        grant.grantId === row.autoGrantId && grant.epoch === row.autoEpoch && grant.approvedAt === row.approvedAt) return;
    if (!isSendOnce(row)) throw fail('E_WORKFLOW_PERMIT');
    const key = 'one-shot-permit:' + canonical([row.consumerId || 'webflow', row.scope.sourceOrigin, requestId]);
    const permit = await tx.get('commandJournal', key);
    if (permit?.tag !== 'one-shot-permit' || permit.status !== 'approved' || permit.permitId !== row.autoGrantId ||
        permit.requestId !== requestId || permit.jobId !== row.jobId || permit.candidateId !== row.candidate.candidateId ||
        permit.expiresAt !== row.approvalExpiresAt) throw fail('E_WORKFLOW_PERMIT');
  }

  async function transitionB(tx, flow, previous, row, requestId) {
    const approving = row.status === 'approved';
    const validTransition = approving
      ? previous.status === 'prepared' && previous.pendingAuto && flow.status === 'PENDING_APPROVAL'
      : row.status === 'consumed' && previous.status === 'approved' && previous.webReady === true &&
        ['QUEUED', 'BLOCKED_DEPENDENCY'].includes(flow.status);
    if (!validTransition || previous.requestId !== requestId || previous.workflow.step !== 'B' ||
        previous.workflow.id !== flow.workflowId || row.workflow?.id !== flow.workflowId || row.workflow.step !== 'B' ||
        previous.jobId !== flow.rootJobId || row.jobId !== flow.rootJobId || !validId(row.jobId) ||
        !isStep(previous, true) || !isStep(row, true) || flow.bRunId || flow.childRequestId ||
        previous.consumedAt != null || previous.webHostDocumentId || previous.webClaim || previous.claimAttempted || previous.controllerSubmitted ||
        previous.controllerAdmitted || previous.runId || previous.expiresAt !== row.expiresAt ||
        ['scope', 'candidate', 'source', 'invocation'].some(key => canonical(previous[key]) !== canonical(row[key])))
      throw fail('E_WORKFLOW_EDGE');

    // Only an unclaimed original from before the budget field existed can inherit one unit.
    const legacy = !Object.hasOwn(flow, 'remainingBudget');
    if ((!legacy && flow.remainingBudget !== 1) || Object.hasOwn(flow, 'bDebit'))
      throw fail('E_WORKFLOW_BUDGET_EXHAUSTED');
    const grantId = row.autoGrantId;
    if (!validId(grantId) || previous.authorizationRevoked || row.authorizationRevoked || row.pendingAuto ||
        (flow.rootGrantId !== undefined && flow.rootGrantId !== grantId)) throw fail('E_WORKFLOW_PERMIT');
    if (approving) {
      if (row.v2Authorization && !isSendOnce(row)) throw fail('E_WORKFLOW_PERMIT');
      flow.rootGrantId = grantId;
      flow.remainingBudget = 1;
      return;
    }
    if (!legacy && !flow.rootGrantId) throw fail('E_WORKFLOW_PERMIT');
    await verifyBGrant(tx, previous, row, requestId, legacy);
    const now = clock();
    if (!Number.isSafeInteger(row.consumedAt) || row.consumedAt > now || row.consumedAt < row.approvedAt ||
        !(now < flow.workflowDeadlineAt && now < row.expiresAt && now < row.approvalExpiresAt))
      throw fail('E_WORKFLOW_DEADLINE_EXPIRED');
    flow.rootGrantId = grantId;
    flow.remainingBudget = 0;
    flow.bDebit = {requestId, jobId: row.jobId, grantId, consumedAt: row.consumedAt};
  }

  async function transitionStep(tx, previous, row, requestId, rows) {
    const flow = await tx.get('frameworkKV', KEY_PREFIX + previous.workflow.id);
    const child = previous.workflow.step === 'C';
    if (row.status === 'revoked') {
      if (flow && !terminal.has(flow.status)) {
        if (flow.definition === draftEdge && previous.workflow.step === 'B' &&
            flow.rootRequestId === requestId && flow.childRequestId) {
          await revokeUndispatched(tx, flow, rows);
        }
        await storeStep(tx, flow, 'STOPPED');
      }
      return;
    }
    const lateReceipt = flow?.status === 'UNKNOWN' && flow.haltedOnUnknown && row.webDelivery === 'not-required';
    if (flow?.definition !== draftEdge || (terminal.has(flow.status) && !lateReceipt) ||
        requestId !== (child ? flow.childRequestId : flow.rootRequestId)) throw fail('E_WORKFLOW_EDGE');
    if (row.webDelivery === 'not-required') {
      const {runId, resultId, execution} = row.webObservation;
      const run = await tx.get('runs', runId);
      if (run?.requestId !== requestId || run.runId !== row.runId || run.resultId !== resultId ||
          run.state !== execution || run.retirementState !== 'released') throw fail('E_WORKFLOW_WITNESS');
      if (lateReceipt) {
        const pinnedResult = child ? flow.cResultId : flow.resultId;
        if ((child ? flow.cRunId : flow.bRunId) !== runId || (pinnedResult && pinnedResult !== resultId) ||
            run.hostDocumentId !== row.webHostDocumentId || (row.webClaim && run.registrationId !== row.webClaim.registrationId))
          throw fail('E_WORKFLOW_WITNESS');
      }
      if (child) Object.assign(flow, {cRunId: runId, cResultId: resultId});
      else Object.assign(flow, {bRunId: runId, resultId, runRevision: run.runRevision});
      // A late verified receipt may complete the original facts, never open C.
      if (lateReceipt) return storeStep(tx, flow, 'UNKNOWN');
      const status = execution !== 'completed' ? 'FAILED' : child ? 'COMPLETED' : 'WAITING_PARENT';
      await storeStep(tx, flow, status);
      return;
    }
    if (clock() >= flow.workflowDeadlineAt || clock() >= row.approvalExpiresAt) throw fail('E_WORKFLOW_DEADLINE_EXPIRED');
    if (child) {
      await verifyParent(tx, flow, row);
      if (row.v2Authorization?.kind !== 'draft-once' || row.v2Authorization.permitId !== row.autoGrantId ||
          row.autoGrantId === flow.rootGrantId) throw fail('E_WORKFLOW_PERMIT');
    } else await transitionB(tx, flow, previous, row, requestId);
    if (flow.status === 'BLOCKED_DEPENDENCY') delete flow.lastError;
    await storeStep(tx, flow, row.status === 'approved' ? 'QUEUED' : child ? 'C_CREATING' : 'B_CREATING');
  }

  async function verifyStep(row) {
    if (row.workflow?.step !== 'C') return;
    const db = await getStorage();
    const text = await db.transaction(evidenceStores, 'readonly', async tx => {
      const flow = await tx.get('frameworkKV', KEY_PREFIX + row.workflow.id);
      if (flow?.definition !== draftEdge || flow.childJobId !== row.jobId || terminal.has(flow.status))
        throw fail('E_WORKFLOW_EDGE');
      return verifyParent(tx, flow, row);
    });
    if (await digestUtf8(text) !== row.parentReplySha256) throw fail('E_WORKFLOW_WITNESS');
  }

  // The winner flag is local to this transaction. A persisted status is never a claim ticket.
  async function change(workflowId, expected, update) {
    if (!validId(workflowId)) throw fail('E_WORKFLOW_ID');
    return runLock('webflow:coordinator:queue', async () => {
      const db = await getStorage();
      return db.transaction(evidenceStores, 'readwrite', async tx => {
        const key = KEY_PREFIX + workflowId;
        const current = await tx.get('frameworkKV', key);
        if (!current) throw fail('E_WORKFLOW_NOT_FOUND');
        if (terminal.has(current.status) || (expected && (current.status !== expected.status ||
            current.revision !== expected.revision || current.claimId !== expected.claimId))) {
          return {won: false, row: current};
        }
        const next = await update(current, tx);
        if (!next) return {won: false, row: current};
        next.revision = (current.revision ?? 0) + 1;
        next.updatedAt = clock();
        await tx.put('frameworkKV', next, key);
        if (terminal.has(next.status)) {
          const queue = await tx.get('frameworkKV', QUEUE_KEY) ?? [];
          await tx.put('frameworkKV', queue.filter(id => id !== workflowId), QUEUE_KEY);
        }
        return {won: true, row: next};
      });
    });
  }

  async function revokeUndispatched(tx, current, rows) {
    const requestId = current.childRequestId ?? current.rootRequestId ?? current.taskRequest?.requestId;
    if (!requestId) return;
    const key = 'web-task-request:' + requestId;
    const row = await tx.get('commandJournal', key);
    if (row?.tag !== 'web-task-request' || row.requestId !== requestId || row.controllerAdmitted ||
        row.controllerSubmitted || !['prepared', 'approved', 'consumed'].includes(row.status)) return;
    if (current.definition === draftEdge) {
      if (row.workflow?.id !== current.workflowId) return;
      if (current.childRequestId && (row.workflow.step !== 'C' || row.workflow.parentRequestId !== current.rootRequestId ||
          row.jobId !== current.childJobId)) return;
    } else if (row.candidate?.candidateId !== current.taskRequest.candidateId) return;
    // Gate may have written C already, or may still write its snapshot after B.
    await tx.put('commandJournal', {...row, status: 'revoked'}, key);
    if (rows?.[requestId]) rows[requestId].status = 'revoked';
  }

  async function stopWorkflow(workflowId) {
    return (await change(workflowId, null, async (current, tx) => {
      await revokeUndispatched(tx, current);
      return {...current, status: 'STOPPED', stoppedAt: clock()};
    })).row;
  }

  async function stageContinuation(input, binding) {
    const {workflowId} = binding;
    const {witness, taskRequest, deliveryKey} = input;
    if (input.oneShotPermitId || input.budgetId || input.permitMode === 'standing-multi-step' ||
        witness.kind !== 'controlled-automation' || witness.workflowId !== workflowId ||
        !validId(witness.runId) || !validId(witness.assistantMessageRef) ||
        typeof witness.replyText !== 'string' || utf8Bytes(witness.replyText) > 65536 ||
        !validId(taskRequest?.requestId) || !validId(taskRequest.candidateId) ||
        taskRequest.returnMode !== 'none' || taskRequest.args?.send !== false) throw fail('E_WORKFLOW_EDGE');
    const staged = await change(workflowId, null, async (current, tx) => {
      const parent = current.parent ?? current;
      if (!parent.nextTaskId || taskRequest.taskId !== parent.nextTaskId ||
          witness.parentRequestId !== parent.taskRequest.requestId || witness.parentRequestId === taskRequest.requestId ||
          parent.deliveryKey === deliveryKey || (parent.bRunId && parent.bRunId !== witness.runId) ||
          (!current.parent && !['B_CREATING', 'WAITING_PARENT'].includes(parent.status))) throw fail('E_WORKFLOW_EDGE');
      const existing = current.parent ? current : current.continuation;
      if (existing) {
        if (canonical([existing.witness, existing.taskRequest, existing.binding, existing.deliveryKey]) !==
            canonical([witness, taskRequest, binding, deliveryKey])) throw fail('E_WORKFLOW_DUPLICATE');
        return null;
      }
      const workflowDeadlineAt = Math.min(current.workflowDeadlineAt, input.workflowDeadlineAt);
      if (clock() >= workflowDeadlineAt) throw fail('E_WORKFLOW_DEADLINE_EXPIRED');
      const child = {binding, deliveryKey, witness, taskRequest, workflowDeadlineAt};
      if (await verifyControlledRunWitness?.(structuredClone(witness), {
        tx, parent: structuredClone(parent), child: structuredClone(child), phase: 'stage'
      }) !== true) throw fail('E_WORKFLOW_WITNESS');
      return {...current, continuation: child};
    });
    return staged.row.status === 'WAITING_PARENT' ? appendStep(staged.row) : staged.row;
  }

  // The trusted Gate callback uses this transaction only (no network or nested IDB).
  // At append it checks the reviewed edge and writes the original pending Gate row.
  async function checkStep(tx, parent, child, phase) {
    const durable = await parentEvidence(tx, parent, child);
    if (!durable) return null;
    const {witness, taskRequest, binding} = child;
    const key = 'web-task-request:' + taskRequest.requestId;
    if (phase === 'append' && await tx.get('commandJournal', key)) throw fail('E_WORKFLOW_DUPLICATE');
    if (await verifyControlledRunWitness?.(structuredClone(witness), {
      tx, parent: structuredClone(parent), child: structuredClone(child), phase
    }) !== true) throw fail('E_WORKFLOW_WITNESS');
    const row = await tx.get('commandJournal', key);
    if (row?.tag !== 'web-task-request' || row.requestId !== taskRequest.requestId || row.authorizationRevoked ||
        row.source?.tabId !== binding.sourceTabId || row.source.documentId !== binding.sourceDocumentId ||
        row.source.url !== durable.value.conversationUrl || row.invocation?.officialUserMessageId !== witness.userMessageRef ||
        row.invocation.officialAssistantMessageId !== witness.assistantMessageRef ||
        row.invocation.conversationId !== binding.conversationId || row.candidate?.candidateId !== taskRequest.candidateId ||
        row.scope?.taskId !== taskRequest.taskId || row.scope.returnMode !== 'none' ||
        canonical(row.scope.args) !== canonical(taskRequest.args) ||
        canonical(row.scope.installation) !== canonical(taskRequest.installation) ||
        !(clock() < row.expiresAt && clock() < child.workflowDeadlineAt)) throw fail('E_WORKFLOW_WITNESS');
    const intent = validateWebFlowTaskIntentV2(row.candidate.text);
    if (intent.candidateId !== taskRequest.candidateId || intent.taskId !== taskRequest.taskId ||
        intent.returnMode !== 'none' || canonical(intent.args) !== canonical(taskRequest.args) ||
        !validId(row.invocation.accountScope) || row.originalAAnchorMessageId !== witness.userMessageRef ||
        row.scope.targetUrl !== taskRequest.targetUrl) throw fail('E_WORKFLOW_WITNESS');
    if (phase === 'append') {
      if (row.status !== 'prepared' || !row.pendingAuto || row.autoGrantId) throw fail('E_WORKFLOW_PERMIT');
      return durable;
    }
    if (phase === 'approve' && row.status === 'prepared') return null;
    const permitId = row.v2Authorization?.permitId;
    const permitKey = 'one-shot-permit:' + canonical([row.consumerId || 'webflow', binding.sourceOrigin, row.requestId]);
    const permit = await tx.get('commandJournal', permitKey);
    if (row.v2Authorization?.kind !== 'draft-once' || permit?.status !== 'approved' ||
        permit.permitId !== permitId || permit.requestId !== taskRequest.requestId ||
        permit.candidateId !== taskRequest.candidateId || !(clock() < permit.expiresAt) ||
        !validId(permitId) || permitId === parent.oneShotPermitId || permitId !== row.autoGrantId ||
        (child.oneShotPermitId && child.oneShotPermitId !== permitId) || row.status !== 'approved' ||
        row.pendingAuto || !(clock() < row.approvalExpiresAt)) throw fail('E_WORKFLOW_PERMIT');
    return permitId;
  }

  async function appendStep(initial) {
    if (!initial.continuation && clock() < initial.workflowDeadlineAt) return initial;
    return (await change(initial.workflowId, initial, async (current, tx) => {
      const {continuation: child, ...parent} = current;
      if (!child || clock() >= child.workflowDeadlineAt) return {...current, status: 'FAILED', lastError: {code: 'E_WORKFLOW_DEADLINE_EXPIRED'}};
      const bindingKey = bindingAnchorKey(child.binding);
      const deliveryKey = DELIVERY_PREFIX + child.deliveryKey;
      if (await tx.get('frameworkKV', bindingKey) || await tx.get('frameworkKV', deliveryKey)) throw fail('E_WORKFLOW_DUPLICATE');
      const durable = await checkStep(tx, parent, child, 'append');
      if (!durable) return null;
      const link = {workflowId: current.workflowId, createdAt: clock()};
      await tx.put('frameworkKV', link, bindingKey);
      await tx.put('frameworkKV', link, deliveryKey);
      return {...link, ...child, tag: current.tag, status: 'PENDING_APPROVAL', permitMode: 'one-shot',
        parent: {...parent, status: 'COMPLETED', resultId: durable.resultId, childRequestId: child.taskRequest.requestId},
        originalAAnchorMessageId: child.binding.anchorMessageId, sourceUrls: [durable.value.conversationUrl],
        childBCreated: false, bRunId: null, resultId: null, haltedOnUnknown: false};
    })).row;
  }

  function checkDeadline(row) {
    if (!(clock() < row.workflowDeadlineAt)) throw fail('E_WORKFLOW_DEADLINE_EXPIRED');
  }

  async function preflight(row, phase) {
    checkDeadline(row);
    if (await isSlotAvailable(structuredClone(row)) !== true) return false;
    if (await verifyLiveSourceA(row.binding, {expectedAnchorMessageId: row.originalAAnchorMessageId, phase}) !== true) {
      throw fail('E_WORKFLOW_SOURCE_CHANGED');
    }
    const origins = row.sourceUrls.map(permissionPattern);
    if (await api.permissions.contains({origins}) !== true ||
        await verifyLockB(row.taskRequest, row) !== true) throw fail('E_PERMISSION');
    return true;
  }

  async function claim(initial) {
    return change(initial.workflowId, initial, async (current, tx) => {
      if (await tx.get('frameworkKV', deliveryAnchor(current.binding, current.binding.anchorMessageId))) {
        throw fail('E_WORKFLOW_BINDING_CONFLICT');
      }
      if (current.parent && !await checkStep(tx, current.parent, current, 'claim')) throw fail('E_WORKFLOW_WITNESS');
      if (current.permitMode === 'standing-multi-step') {
        if (!standingMultiStepEnabled) throw fail('E_GATED_BY_R12_1_PRODUCT_DECISION');
        const key = BUDGET_PREFIX + current.budgetId;
        const budget = await tx.get('frameworkKV', key);
        if (!Number.isSafeInteger(budget?.remainingBudget) || budget.remainingBudget < 1) throw fail('E_WORKFLOW_BUDGET_EXHAUSTED');
        await tx.put('frameworkKV', {...budget, remainingBudget: budget.remainingBudget - 1, updatedAt: clock()}, key);
      } else if (!validId(current.oneShotPermitId)) throw fail('E_WORKFLOW_PERMIT');
      checkDeadline(current);
      return {...current, status: 'CLAIMED', claimId: crypto.randomUUID()};
    });
  }

  async function settle(dispatched, outcome) {
    const {workflowId} = dispatched;
    // An early observation can advance revision while the original B is running.
    const result = await change(workflowId, null, current => {
      if (current.status !== 'B_CREATING' || current.claimId !== dispatched.claimId) return null;
      const receipt = {...current, bRunId: outcome?.runId ?? null, resultId: outcome?.resultId ?? null,
        childBCreated: outcome?.childBCreated === true || Boolean(outcome?.runId && !outcome.uncertain)};
      if (!outcome?.runId || outcome.uncertain || outcome.ok === false ||
          (current.taskRequest?.returnMode === 'send' && !outcome.resultId)) {
        return {...receipt, status: 'UNKNOWN', haltedOnUnknown: true, lastError: {code: 'E_WORKFLOW_B_UNKNOWN'}};
      }
      if (current.nextTaskId) return {...receipt, status: 'WAITING_PARENT'};
      if (current.taskRequest?.returnMode === 'none') {
        return receipt.resultId ? {...receipt, status: 'COMPLETED', delivery: 'not-required'} : receipt;
      }
      return {...receipt, status: 'A_DELIVERING'};
    });
    const ready = result.row;
    if (!result.won) return ready;
    if (ready.status === 'WAITING_PARENT') return appendStep(ready);
    if (ready.status !== 'A_DELIVERING') return ready;
    try {
      if (!await preflight(ready, 'before-send')) throw fail('E_WORKFLOW_SEND_BLOCKED');
      const fence = await change(workflowId, ready, current => {
        checkDeadline(current);
        return {...current, deliveryStartedAt: clock()};
      });
      if (!fence.won) return fence.row;
      const receipt = await deliverToA(structuredClone(fence.row), outcome);
      if (receipt?.ok !== true || receipt.uncertain) throw fail(receipt?.code || 'E_WORKFLOW_DELIVERY_UNKNOWN');
      return (await change(workflowId, fence.row, async (current, tx) => {
        const request = current.taskRequest;
        if (request?.taskId === 'chatgpt.conversation.create' && request.returnMode === 'send') {
          const original = await tx.get('commandJournal', 'web-task-request:' + request.requestId);
          if (original?.tag !== 'web-task-request' || original.requestId !== request.requestId ||
              original.originalAAnchorMessageId !== current.originalAAnchorMessageId ||
              original.scope?.returnMode !== 'send') throw fail('E_CHAT_DELIVERY_PROOF');
          assertOriginalAReceipt(original, request.requestId, {runId: current.bRunId, resultId: current.resultId,
            messageId: receipt.messageId, contentSha256: receipt.contentSha256});
          await tx.put('frameworkKV', {workflowId, requestId: request.requestId},
            deliveryAnchor(current.binding, receipt.messageId));
        }
        return {...current, status: 'COMPLETED', deliveryReceipt: receipt};
      })).row;
    } catch (error) {
      return (await change(workflowId, null, current => current.status === 'A_DELIVERING' && current.claimId === ready.claimId
        ? {...current, status: 'UNKNOWN', haltedOnUnknown: true, lastError: {code: error?.code || 'E_WORKFLOW_DELIVERY_UNKNOWN'}}
        : null)).row;
    }
  }

  // Recovery is a read of the original request, never a second dispatch. A
  // delivery cannot be inferred from the Controller result, even after release.
  async function reconcileExecution(initial) {
    const request = initial.taskRequest;
    if (request?.returnMode !== 'none' || !validId(request.requestId) ||
        request.taskId !== 'chatgpt.conversation.create' || typeof verifyLockB !== 'function' ||
        await verifyLockB(request, initial) !== true) return initial;
    const settled = await change(initial.workflowId, initial, async (current, tx) => {
      const original = await tx.get('commandJournal', 'web-task-request:' + request.requestId);
      if (original?.tag !== 'web-task-request' || original.requestId !== request.requestId ||
          original.status !== 'consumed' || original.authorizationRevoked || !original.controllerAdmitted ||
          !validId(original.runId) || original.scope?.returnMode !== 'none' ||
          original.scope.taskId !== request.taskId || canonical(original.scope.args) !== canonical(request.args)) return null;
      const run = await tx.get('runs', original.runId);
      if (run?.tag !== 'controller-run' || run.requestId !== request.requestId || run.state !== 'completed' ||
          run.retirementState !== 'released' || !run.resultId) return null;
      const result = await tx.get('results', run.resultId);
      if (!result || !verifyInstalledChatGPTResultIfSupported({run, results: [result]},
          original.runId, original.scope.installation, request)) return null;
      return {...current, bRunId: run.runId, resultId: run.resultId, childBCreated: true,
        status: current.nextTaskId ? 'WAITING_PARENT' : 'COMPLETED', delivery: 'not-required'};
    });
    return settled.row.status === 'WAITING_PARENT' ? appendStep(settled.row) : settled.row;
  }

  // Keep recovery on the original Gate request. A late Result can only add
  // its verified identity to UNKNOWN, never restart a halted edge.
  async function reconcileStep(workflowId) {
    const db = await getStorage();
    return db.transaction(evidenceStores, 'readwrite', async tx => {
      const flow = await tx.get('frameworkKV', KEY_PREFIX + workflowId);
      if (flow?.definition !== draftEdge || flow.workflowId !== workflowId ||
          !['B_CREATING', 'C_CREATING', 'UNKNOWN'].includes(flow.status)) return flow;
      const child = Boolean(flow.childRequestId);
      const halted = flow.status === 'UNKNOWN';
      if (halted && (!flow.haltedOnUnknown || (child ? flow.cResultId : flow.resultId))) return flow;
      const requestId = child ? flow.childRequestId : flow.rootRequestId;
      const row = await tx.get('commandJournal', 'web-task-request:' + requestId);
      if (row?.tag !== 'web-task-request' || row.requestId !== requestId || row.workflow?.id !== workflowId ||
          row.workflow.step !== (child ? 'C' : 'B') || row.jobId !== (child ? flow.childJobId : flow.rootJobId) ||
          row.status !== 'consumed' || row.webDelivery || row.authorizationRevoked) return flow;
      const run = row.runId && await tx.get('runs', row.runId);
      const original = run?.tag === 'controller-run' && run.runId === row.runId && run.requestId === requestId &&
        run.namespace && (!api?.runtime?.id || run.namespace === 'tool:' + api.runtime.id) &&
        run.hostDocumentId === row.webHostDocumentId && (!row.webClaim || run.registrationId === row.webClaim.registrationId);
      if (halted && (!original || (child ? flow.cRunId : flow.bRunId) !== run.runId)) return flow;
      if (original) {
        if (!run.outcomeUncertain && !['interrupted', 'paused_unknown'].includes(run.state)) return flow;
        const result = run.resultId && run.retirementState === 'released' && await tx.get('results', run.resultId);
        if (result?.tag === 'controller-result' && result.runId === run.runId && result.resultId === run.resultId &&
            result.namespace === run.namespace && result.state === run.state &&
            result.revision?.sourceHash === row.scope.installation.contentHash &&
            run.revision?.sourceHash === result.revision.sourceHash) {
          if (child) flow.cResultId = result.resultId;
          else flow.resultId = result.resultId;
        } else if (halted) return flow;
        if (child) flow.cRunId = run.runId;
        else flow.bRunId = run.runId;
      } else if (!row.controllerSubmitted && !row.controllerAdmitted) {
        // Absence of a Run during a live admission is not proof of loss.
        if (!row.claimAttempted || row.diagnosticSubmission?.submitted === false ||
            row.admissionFenceOutcome === 'not-admitted' || !row.webClaim) return flow;
        const host = await tx.get('commandJournal', 'host:' + row.webClaim.registrationId);
        if (host?.registrationId !== row.webClaim.registrationId || host.hostDocumentId !== row.webHostDocumentId ||
            host.active !== false || host.revoked !== true) return flow;
      }
      flow.haltedOnUnknown = true;
      flow.lastError = {code: child ? 'E_WORKFLOW_C_UNKNOWN' : 'E_WORKFLOW_B_UNKNOWN'};
      await storeStep(tx, flow, 'UNKNOWN');
      return flow;
    });
  }

  async function processQueuedWorkflow(workflowId, {witness = null} = {}) {
    let initial = await readWorkflow(workflowId);
    if (!initial) throw fail('E_WORKFLOW_NOT_FOUND');
    if (initial.definition === draftEdge) {
      if (['B_CREATING', 'C_CREATING', 'UNKNOWN'].includes(initial.status)) initial = await reconcileStep(workflowId);
      if (!terminal.has(initial.status) && clock() >= initial.workflowDeadlineAt) return stopWorkflow(workflowId);
      return initial;
    }
    if (initial.status === 'UNKNOWN' || initial.haltedOnUnknown) throw fail('E_WORKFLOW_UNKNOWN_HALTED');
    if (initial.status === 'WAITING_PARENT') return appendStep(initial);
    if (initial.status === 'B_CREATING') return reconcileExecution(initial);
    if (initial.status === 'PENDING_APPROVAL') {
      const approval = await change(workflowId, initial, async (current, tx) => {
        const permit = await checkStep(tx, current.parent, current, 'approve');
        return permit ? {...current, status: 'QUEUED', oneShotPermitId: permit} : null;
      });
      if (!approval.won) return approval.row;
      initial = approval.row;
    }
    if (!claimable.has(initial.status)) return initial;
    if (witness !== null) await inspectWitness(witness);
    const dependencies = [executeChildB, verifyLiveSourceA, isSlotAvailable, verifyLockB, api?.permissions?.contains];
    if (initial.taskRequest?.returnMode !== 'none') dependencies.push(deliverToA);
    if (initial.nextTaskId || initial.parent) dependencies.push(verifyControlledRunWitness);
    if (dependencies.some(dep => typeof dep !== 'function')) {
      if (initial.status === 'CLAIMED') return initial;
      return (await change(workflowId, initial, current => ({...current, status: 'BLOCKED_DEPENDENCY',
        lastError: {code: 'E_WORKFLOW_DEPENDENCY_MISSING'}}))).row;
    }
    let dispatch;
    try {
      if (!await preflight(initial, 'dequeue-before-b')) return readWorkflow(workflowId);
      if (initial.status !== 'CLAIMED') {
        const claimed = await claim(initial);
        if (!claimed.won) return claimed.row;
        initial = claimed.row;
        if (!await preflight(initial, 'before-dispatch')) return readWorkflow(workflowId);
      }
      dispatch = await change(workflowId, initial, async (current, tx) => {
        if (await tx.get('frameworkKV', deliveryAnchor(current.binding, current.binding.anchorMessageId))) {
          throw fail('E_WORKFLOW_BINDING_CONFLICT');
        }
        if (current.parent && !await checkStep(tx, current.parent, current, 'dispatch')) throw fail('E_WORKFLOW_WITNESS');
        checkDeadline(current);
        return {...current, status: 'B_CREATING', lastError: null};
      });
    } catch (error) {
      await change(workflowId, initial, current => ({...current, status: 'FAILED', lastError: {code: error?.code || 'E_WORKFLOW_PRECHECK'}}));
      throw error;
    }
    if (!dispatch.won) return dispatch.row;
    let outcome;
    try {
      outcome = await executeChildB(structuredClone(dispatch.row));
    } catch (error) {
      outcome = {uncertain: true, code: error?.code};
    }
    return settle(dispatch.row, outcome);
  }

  async function onStartup() {
    const db = await getStorage();
    const ids = await db.transaction(['frameworkKV'], 'readonly', async tx => {
      const index = await tx.get('frameworkKV', QUEUE_KEY);
      const queue = new Set(Array.isArray(index) ? index : []);
      const add = row => {
        if (row?.tag !== 'webflow-coordinator-run-v1') return;
        if (!terminal.has(row.status) || (row.definition === draftEdge && row.status === 'UNKNOWN' &&
            !(row.childRequestId ? row.cResultId : row.resultId))) queue.add(row.workflowId);
      };
      if (!tx.scanEntries || !globalThis.IDBKeyRange) {
        for (const row of await tx.all('frameworkKV')) add(row);
      } else {
        let afterKey;
        for (;;) {
          const page = await tx.scanEntries('frameworkKV', {prefix: KEY_PREFIX, afterKey, limit: 100});
          for (const entry of page) add(entry.value);
          if (page.length < 100) break;
          afterKey = page.at(-1).key;
        }
      }
      return queue;
    });
    const results = [];
    for (const workflowId of ids) {
      try {
        results.push(await processQueuedWorkflow(workflowId));
      } catch (error) {
        results.push({workflowId, status: 'halted', code: error?.code || 'E_WORKFLOW_STARTUP'});
      }
    }
    return results;
  }

  return Object.freeze({
    reviewDocumentRound,
    admitStep,
    blockStepDependency,
    matchesParentDebit,
    reconcileStep,
    transitionStep,
    verifyStep,
    enqueue,
    stopWorkflow,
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
