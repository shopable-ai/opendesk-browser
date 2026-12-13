import {createPageSubscriptionRegistry} from '../../../src/page-events/subscription-registry.js';
import {CHATGPT_TASK_PROFILE} from '../../../src/page-events/web-task-contract.js';
import {WEBFLOW_TASK_INTENT_V2_PROTOCOL} from '../src/task-intent-contract.js';

const route = Object.freeze({site: CHATGPT_TASK_PROFILE.origin, adapter: CHATGPT_TASK_PROFILE.adapter,
  event: 'task.result.released', protocol: WEBFLOW_TASK_INTENT_V2_PROTOCOL});
const conflict = () => Object.assign(new Error('原请求、运行和结果引用不一致'), {code: 'E_FACT_CONFLICT'});

// This binding is local to one authorized Worker operation. The original
// journal and Authority still own approval, result bytes and retirement.
export async function bindReleasedRecord({runtimeId, storage, row, requestId, run, assertCurrent, kind}) {
  const {jobId, subscriptionEpoch} = row;
  if (row.consumerId !== 'webflow' || !jobId || !subscriptionEpoch || row.intentProtocol !== route.protocol ||
      row.site?.origin !== route.site || row.site.adapter !== route.adapter || row.scope.returnMode !== 'none' ||
      run?.requestId !== requestId || run.retirementState !== 'released' || run.hostDocumentId !== row.webHostDocumentId ||
      !run.runId || !run.resultId || (kind !== 'fact' && kind !== 'query')) throw conflict();
  const refs = {jobId, requestId, runId: run.runId, resultId: run.resultId};
  function verifyObservation(current) {
    const observation = current.webObservation;
    if (current.jobId !== jobId || current.subscriptionEpoch !== subscriptionEpoch ||
        current.webDelivery !== 'not-required' || observation?.runId !== run.runId ||
        observation.resultId !== run.resultId || observation.release !== 'released' ||
        observation.execution !== run.state) throw conflict();
  }
  const key = 'webflow:released:' + jobId;
  const subscriptionId = 'released-' + kind;
  const registry = createPageSubscriptionRegistry({
    storage, scope: runtimeId,
    resolveSubscription: () => ({consumerId: 'webflow', installationId: runtimeId + ':webflow',
      subscriptionId, revision: 1, generation: subscriptionEpoch, enabled: true, subscription: {kind, ...route}}),
    authorize(owner, {recordId}) {
      assertCurrent();
      return owner.generation === subscriptionEpoch && (recordId === undefined || recordId === requestId);
    },
    async onFact(owner, fact, tx) {
      if (fact.factId !== jobId || await tx.get('frameworkKV', key)) throw conflict();
      await tx.put('frameworkKV', refs, key);
    },
    onQuery: () => storage.transaction(['frameworkKV'], 'readonly', tx => tx.get('frameworkKV', key))
  });
  const owner = await registry.register(runtimeId, subscriptionId);
  if (kind === 'query') {
    verifyObservation(row);
    const stored = await registry.query(owner, requestId);
    if (Object.keys(refs).some(field => stored?.[field] !== refs[field])) throw conflict();
    return refs;
  }
  return async (tx, current) => {
    verifyObservation(current);
    const [result] = await registry.publishFact({...route, factId: jobId, recordId: requestId}, tx);
    if (result?.status === 'rejected') throw result.reason;
    if (!result?.value) throw conflict();
    assertCurrent();
  };
}
