import {CHATGPT_TASK_PROFILE, WEB_TASK_PROTOCOL} from './web-task-contract.js';

const reviewEvent = 'request.reviewable';
const reviewProtocol = 'request.reviewable.v1';
export function isReviewFact(route) {
  return route?.kind === 'fact' && route.event === reviewEvent && route.protocol === reviewProtocol;
}

// A declaration owns its installation's protocol namespace even when disabled.
// The installer, SW lease and isolated document must agree on the same route.
export function documentCounter(id, action, subscriptionId, route) {
  if (action !== 'counter.increment.v1' || typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,39}$/u.test(id) ||
      !route || Object.keys(route).length !== 5 || route.site !== CHATGPT_TASK_PROFILE.origin ||
      route.adapter !== CHATGPT_TASK_PROFILE.adapter) return false;
  if (subscriptionId === 'documentFact' && isReviewFact(route)) return true;
  if (route.event !== 'assistant.reply.completed') return false;
  if (subscriptionId === 'documentFact') return route.kind === 'fact' && route.protocol === 'reply.completed.v1';
  return subscriptionId === 'documentCommand' && route.kind === 'command' && route.protocol === id + '.increment.v1';
}

export function declaredDocumentSubscription(tool) {
  if (tool.format !== 'opendesk.sidebar-tool.v2') return;
  const {documentAction: action, documentCommand, documentFact, documentDelivery} = tool.initialData ?? {};
  if (documentFact !== undefined && (documentCommand !== undefined || documentDelivery !== undefined)) return;
  const subscriptionId = documentFact === undefined ? 'documentCommand' : 'documentFact';
  const subscription = tool.initialData?.[subscriptionId];
  if (isReviewFact(subscription) && (tool.capabilities?.length !== 1 || tool.capabilities[0] !== 'storage.local')) return;
  if (documentCounter(tool.id, action, subscriptionId, subscription)) return {subscriptionId, subscription, action};
}

export function documentFactReview(tool) {
  const declaration = declaredDocumentSubscription(tool);
  if (!isReviewFact(declaration?.subscription)) return '';
  const {subscription, subscriptionId, action} = declaration;
  return '\n安装后允许 ' + tool.id + ' 订阅 ' + subscription.site + ' 的“请求可审阅”通知。' +
    '\n仅在本应用内计数。通知不含正文、参数、账号或网址，也不授予审批或执行权限。停用应用即可停止接收。' +
    '\n' + subscriptionId + ' · ' + subscription.adapter + ' · ' + subscription.protocol + ' · ' + action;
}

export function validateDocumentCommand(tool) {
  const {documentAction, documentCommand: route, documentFact, documentDelivery} = tool.initialData ?? {};
  if (tool.format !== 'opendesk.sidebar-tool.v2' ||
      (documentAction === undefined && route === undefined && documentDelivery !== 'controller.review.v1' &&
       documentFact?.event !== reviewEvent && documentFact?.protocol !== reviewProtocol)) return;
  if (route?.kind === 'command' && typeof route.protocol === 'string' && !route.protocol.startsWith(tool.id + '.'))
    throw Object.assign(new Error('命令协议属于其他扩展'), {code: 'E_SUBSCRIPTION_CONFLICT'});
  if (documentDelivery !== undefined && !reviewsDocumentCommand(tool))
    throw Object.assign(new Error('文档命令委派需要已审阅的控制器和当前页权限'), {code: 'E_SUBSCRIPTION_DENIED'});
  if (declaredDocumentSubscription(tool)) return;
  throw Object.assign(new Error('文档订阅需要受审动作和唯一有效路由'), {code: 'E_SUBSCRIPTION_DENIED'});
}

export function reviewsDocumentCommand(tool) {
  const data = tool.initialData;
  return data?.documentDelivery === 'controller.review.v1' &&
    declaredDocumentSubscription(tool)?.subscriptionId === 'documentCommand' &&
    tool.capabilities?.includes('currentPage.read') && tool.capabilities.includes('controllers.run') &&
    tool.controller?.siteOrigins?.includes(data.documentCommand.site) === true;
}

// Only a verified installation and the Host's current target can select a receiver.
export async function readDocumentCommand(api, currentPageTarget, target, {binding, tool}) {
  const route = tool.initialData.documentCommand;
  const stale = () => Object.assign(new Error('本轮文档命令已失效'), {code: 'E_DOCUMENT_COMMAND_STALE'});
  if (new URL(target.url).origin !== route.site || !target.documentId ||
      !await api.permissions.contains({origins: [route.site + '/*']})) throw stale();
  const reply = await api.tabs.sendMessage(target.tabId, {protocol: WEB_TASK_PROTOCOL, kind: 'document-command-read',
    consumerId: binding.appId, generation: binding.generation, sourceUrl: target.url,
    documentId: target.documentId, tabId: target.tabId}, {documentId: target.documentId});
  await currentPageTarget.revalidate(target);
  if (!reply?.ok || reply.generation !== binding.generation || reply.consumerId !== binding.appId ||
      !await api.permissions.contains({origins: [route.site + '/*']})) throw stale();
  if (reply.command === null) return null;
  const {clientRequestId, count} = reply.command ?? {};
  if (typeof clientRequestId !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/u.test(clientRequestId) ||
      !Number.isSafeInteger(count) || count < 1) throw stale();
  return {clientRequestId, params: {count}};
}
