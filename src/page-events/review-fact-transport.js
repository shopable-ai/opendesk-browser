import {resolveToolSender} from '../environment.js';
import {APP_DOCUMENT_PATH, SIDEPANEL_DOCUMENT_PATH, toolDocumentIdentity} from '../tool-document-url.js';
import {isReviewFact} from './document-command.js';
import {readDocumentSubscriptions} from './installation-subscriptions.js';

const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u.test(value);
function check(ok) {
  if (!ok) throw Object.assign(new Error('当前安装没有可用的审阅通知'), {code: 'E_SUBSCRIPTION_DENIED'});
}

async function liveHost(api, sender, consumerId) {
  const actual = await resolveToolSender(api, sender);
  const app = toolDocumentIdentity(api.runtime.getURL(APP_DOCUMENT_PATH), actual.url);
  const panel = toolDocumentIdentity(api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH), actual.url);
  const route = app ?? panel;
  check(route?.hostInstanceId && !route.previewId && !route.scheduledRunner && !route.marketDetail &&
    (!route.hasLocator || route.toolId === consumerId));
  const type = actual.tab ? 'TAB' : 'SIDE_PANEL';
  const contexts = await api.runtime.getContexts({contextTypes: [type], documentIds: [actual.documentId], documentUrls: [actual.url]});
  const [ctx] = contexts;
  check(contexts.length === 1 && ctx.contextType === type && ctx.documentId === actual.documentId &&
    ctx.documentUrl === actual.url && ctx.frameId === 0 && !ctx.incognito && (!actual.tab || ctx.tabId === actual.tab.id));
  return actual.documentId;
}

// Extension Host supplies the opaque frame instance under the installer's
// per-tool lock. It is never read from the sandbox's operation payload.
export function createReviewFactTransport({api, ledger, verify}) {
  let permissions = 0;
  const ports = new Map();
  api.permissions.onRemoved.addListener(() => { permissions++; });
  api.runtime.onConnect?.addListener(port => {
    if (!port.name?.startsWith('review-facts:')) return;
    const [,consumerId,token,...extra] = port.name.split(':');
    if (!uuid(token) || extra.length) return;
    const host = liveHost(api, port.sender, consumerId).catch(() => null);
    const entry = {host, consumerId};
    let connections = ports.get(token);
    if (!connections) ports.set(token, connections = new Set());
    connections.add(entry);
    port.onDisconnect.addListener(() => {
      // Fence a pending first read synchronously, before scanning durable slots.
      connections.delete(entry);
      if (!connections.size) ports.delete(token);
      void host.then(documentId => {
        if (documentId) return ledger.disconnectReviewFacts(documentId + ':' + token);
      }).catch(() => {});
    });
  });
  return async function handle(message, sender) {
    const {consumerId, generation, packageHash, instance, operation, payload} = message;
    const fields = {list: '', read: 'eventRef', ack: 'credential,eventRef'};
    check(Object.hasOwn(fields,operation) && uuid(instance) && uuid(generation) && payload &&
      !Array.isArray(payload) && typeof payload === 'object' && Object.keys(payload).sort().join(',') === fields[operation] &&
      (operation === 'list' || uuid(payload.eventRef)) && (operation !== 'ack' || uuid(payload.credential)));
    const ticket = permissions;
    const documentId = await liveHost(api, sender, consumerId);
    const connections = ports.get(instance);
    let port;
    for (const entry of connections ?? []) {
      if (entry.consumerId === consumerId && await entry.host === documentId) {
        check(!port);
        port = entry;
      }
    }
    // A late ACK may reconcile an existing receipt or UNKNOWN after its port
    // closed. Only a still-connected origin may create the first receipt.
    const connected = () => Boolean(port && connections.has(port));
    const assertCurrent = () => check(ticket === permissions && (operation === 'ack' || connected()));
    assertCurrent();
    async function authorized() {
      const owner = (await readDocumentSubscriptions(api)).find(row => row.consumerId === consumerId &&
        isReviewFact(row.subscription) && row.generation === generation && row.packageHash === packageHash);
      check(owner && await api.permissions.contains({origins: [owner.subscription.site + '/*']}));
      assertCurrent();
      return owner;
    }
    const owner = await authorized();
    const result = await ledger.reviewFactOperation({operation, payload, owner, instance: documentId + ':' + instance,
      verify, assertCurrent, connected, permissionEpoch: ticket});
    try {
      await authorized();
      check(await liveHost(api, sender, consumerId) === documentId);
      assertCurrent();
      return result;
    } catch (error) {
      if (result?.event) await ledger.disconnectReviewFacts(documentId + ':' + instance, result.event.eventRef);
      throw error;
    }
  };
}
