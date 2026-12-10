import { parseDocument } from 'yaml';
import {
  WEBFLOW_TASK_INTENT_V2_PROTOCOL, validateWebFlowTaskIntentV2,
} from '../../src/task-intent-contract.js';
import { resolveWebFlowV2FixedTarget } from '../../../../src/native-agent/webflow-v2-target.js';
import { validateChatGPTCreateResult } from '../../../../task-packs/chatgpt.conversation.create/contracts/result-v2.js';
import release from '../../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json' with { type: 'json' };
import { computeDemoOutput } from './local-executor.mjs';
import { canonicalJson } from './workflow-validator.mjs';

const taskId = 'chatgpt.conversation.create';
const installation = Object.freeze({
  version: release.manifest.version,
  manifestHash: release.manifestHash,
  scriptId: 'task:' + taskId + ':' + release.manifest.version,
  revision: release.manifest.program.revision,
  contentHash: release.manifest.program.sourceHash,
  installationId: 'sim:installation:chatgpt',
  generation: 1,
});
// The real result contract requires UUID-shaped identities and an exact official URL.
// Use a reserved-for-this-demo prefix outside the normal RFC UUID variant.
function fixtureUuid(simulationId, role) {
  return '00000000-0000-0000-0000-' + role + simulationId.slice(-11);
}

function parseReply(replyText) {
  const output = JSON.parse(replyText);
  // JSON.parse collapses duplicate object keys. Check those before consumption of the reply.
  const document = parseDocument(replyText, { schema: 'json', strict: true, uniqueKeys: true });
  if (document.errors.length) throw document.errors[0];
  return output;
}

export function createFakeWebFlowExecutor({ completionEvents = ({ complete }) => [complete()] } = {}) {
  return {
    async executeTask({ workflowId, workflowTaskId, task, input }) {
      const simulationId = globalThis.crypto.randomUUID();
      const identity = Object.freeze({
        requestId: 'sim:request:' + simulationId,
        runId: 'sim:run:' + simulationId,
        resultId: 'sim:result:' + simulationId,
      });
      const candidateId = 'sim:candidate:' + simulationId;
      const conversationId = fixtureUuid(simulationId, '1');
      const userMessageRef = fixtureUuid(simulationId, '2');
      const assistantMessageRef = fixtureUuid(simulationId, '3');
      const evidence = {
        simulation: true, workflowId, workflowTaskId, candidateId, taskId, taskVersion: installation.version,
        requestId: identity.requestId, runId: identity.runId, resultId: null,
        installation, conversationId: null, taskResult: null, executionStatus: 'pending',
        resultPersistenceStatus: 'not-confirmed', retirementStatus: 'not-started',
        childReturnStatus: 'not-sent', resultWrites: 0, duplicateCompletionEvents: 0,
      };
      const receipt = { executionRef: identity.runId, evidence };
      const stop = (status, error) => {
        if (status === 'unknown' && evidence.executionStatus === 'running') evidence.executionStatus = 'UNKNOWN';
        return { ...receipt, status, error };
      };

      try {
        const prompt = [
          '[SIMULATION] ' + task.instruction,
          'Input JSON: ' + JSON.stringify(input),
          'Reply with one JSON object matching: ' + JSON.stringify(task.outputSchema),
        ].join('\n');
        const candidate = validateWebFlowTaskIntentV2(JSON.stringify({
          protocol: WEBFLOW_TASK_INTENT_V2_PROTOCOL,
          candidateId, taskId, args: { prompt, send: true }, returnMode: 'none',
        }));
        evidence.candidate = candidate;
        const bound = resolveWebFlowV2FixedTarget({ intent: candidate, manifest: release.manifest, installation });
        evidence.executionStatus = 'running';
        const complete = () => ({
          simulation: true, ...identity, executionStatus: 'completed',
          resultPersistenceStatus: 'verified', retirementStatus: 'released',
          taskResult: {
            kind: taskId + '.result', version: 2, status: 'reply-complete', send: true, messageConfirmed: true,
            conversationId, conversationUrl: bound.targetUrl + 'c/' + conversationId,
            sourceUrl: bound.targetUrl, promptChars: bound.args.prompt.length, readbackConfirmed: true,
            observedAt: '2000-01-01T00:00:00.000Z', userMessageRef, assistantMessageRef,
            replyText: JSON.stringify(computeDemoOutput(task.capability, input)),
          },
        });

        // This slot models one original Result per Request/Run. It is owned by this invocation.
        let saved;
        for (const event of await completionEvents({ complete, identity, workflowTaskId })) {
          if (event?.simulation !== true || !Object.entries(identity).every(([key, value]) => event[key] === value)) {
            return stop('unknown', 'Completion does not match the original simulated Request/Run/Result');
          }
          const snapshot = canonicalJson(event, 'simulated completion');
          if (saved) {
            if (JSON.stringify(snapshot) !== JSON.stringify(saved)) {
              return stop('unknown', 'Conflicting completion for the same simulated Result');
            }
            evidence.duplicateCompletionEvents++;
            continue;
          }
          if (!['completed', 'failed', 'stopped'].includes(snapshot.executionStatus)) {
            return stop('unknown', 'Simulated execution is UNKNOWN');
          }
          evidence.executionStatus = snapshot.executionStatus;
          evidence.retirementStatus = snapshot.retirementStatus ?? 'unknown';
          if (snapshot.executionStatus !== 'completed') return stop('failed', 'Simulated Task failed');
          if (snapshot.resultPersistenceStatus !== 'verified' || snapshot.retirementStatus !== 'released') {
            return stop('unknown', 'Simulated persistence or retirement is unconfirmed');
          }
          const checked = validateChatGPTCreateResult(snapshot.taskResult, bound.args);
          if (checked.conversationId !== conversationId || checked.userMessageRef !== userMessageRef ||
              checked.assistantMessageRef !== assistantMessageRef) {
            return stop('failed', 'Result identities must belong to this synthetic conversation');
          }
          saved = snapshot;
          evidence.resultId = saved.resultId;
          evidence.resultPersistenceStatus = 'verified';
          evidence.conversationId = checked.conversationId;
          evidence.taskResult = checked;
          evidence.resultWrites++;
        }
        if (!saved) return stop('unknown', 'No completion for the original simulated Run');

        evidence.childReturnStatus = 'not-required';
        return { ...receipt, status: 'completed', output: parseReply(saved.taskResult.replyText) };
      } catch (error) {
        return stop('failed', error.message);
      }
    },
  };
}

// Pure projection of this workflow run. Re-reading it yields the same receipt identity.
export function simulatedWorkflowDelivery(run) {
  if (run.status !== 'completed' || !run.tasks.length ||
      !run.tasks.every(task => task.evidence?.simulation === true && task.evidence.childReturnStatus === 'not-required')) {
    return [];
  }
  return [{
    simulation: true,
    deliveryId: 'sim:workflow-delivery:' + run.tasks[0].evidence.requestId,
    workflowId: run.workflowId,
    status: 'simulated-only',
    destination: 'original-conversation-A',
    output: run.finalOutput,
  }];
}
