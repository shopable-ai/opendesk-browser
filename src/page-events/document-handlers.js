import {assistantTask} from '../../projects/webflow/src/document-subscription.js';
import {createReplyCounter, replyCounterX} from '../../examples/sidebar-tools/reply-counter-x/declared-fact.js';
import {documentCounter, isReviewFact} from './document-command.js';

// Only the existing reviewed content adapter can enter the task bridge. A
// declarative endpoint receives no page APIs, conversation text or Task grant.
export const bridgeSubscription = assistantTask;
export const completionCounter = {tool: replyCounterX, subscriptionId: 'documentFact',
  subscription: replyCounterX.initialData.documentFact, create: createReplyCounter};

function sameRoute(actual, expected) {
  return actual && Object.keys(actual).length === Object.keys(expected).length &&
    Object.entries(expected).every(([field, value]) => actual[field] === value);
}

function createCommandCounter() {
  let count = 0;
  return {
    receive(owner, text) {
      // A closed two-string schema. Reject duplicate keys before JSON.parse can discard them.
      if (typeof text !== 'string' || text.length > 512 ||
          !/^\s*\{\s*"(?:protocol|action)"\s*:\s*"[a-z0-9.-]+"\s*,\s*"(?:protocol|action)"\s*:\s*"[a-z0-9.-]+"\s*\}\s*$/u.test(text))
        throw Object.assign(new Error('计数命令格式无效'), {code: 'E_SUBSCRIPTION_PAYLOAD'});
      const value = JSON.parse(text);
      if (value.protocol !== owner.protocol || value.action !== 'increment')
        throw Object.assign(new Error('计数命令不匹配'), {code: 'E_SUBSCRIPTION_PAYLOAD'});
      return {consumerId: owner.consumerId, installationId: owner.installationId,
        generation: owner.generation, protocol: owner.protocol, count: ++count};
    }
  };
}

export function documentHandler(row, runtimeId) {
  const {consumerId, subscriptionId, subscription} = row;
  if (row.installationId !== runtimeId + ':' + consumerId || row.revision !== 1 || row.enabled !== true) return;
  if (consumerId === assistantTask.consumerId && subscriptionId === assistantTask.subscriptionId &&
      sameRoute(subscription, assistantTask.subscription)) return {bridge: true};
  if (row.action === undefined && consumerId === completionCounter.tool.id && subscriptionId === completionCounter.subscriptionId &&
      sameRoute(subscription, completionCounter.subscription)) return completionCounter;
  if (documentCounter(consumerId, row.action, subscriptionId, subscription)) {
    if (isReviewFact(subscription)) {
      // Only the installed sandbox can count a confirmed request. ISOLATED witnesses membership.
      if (typeof row.packageHash === 'string' && /^[a-f0-9]{64}$/u.test(row.packageHash)) return {reviewFact: true};
      return;
    }
    return {create: subscription.kind === 'fact' ? createReplyCounter : createCommandCounter};
  }
}
