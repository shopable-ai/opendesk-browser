import {validWebTaskSource} from './web-task-contract.js';

const id = value => typeof value === 'string' && /^[a-zA-Z0-9._:-]{1,160}$/u.test(value);
const key = (...parts) => JSON.stringify(parts);
function requireState(ok, code = 'E_SUBSCRIPTION') {
  if (!ok) throw Object.assign(new Error(code), {code});
}
function exact(value, fields) {
  return value && Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}
function matches(subscription, route) {
  return subscription.site === route.site && subscription.adapter === route.adapter &&
    subscription.event === route.event && subscription.protocol === route.protocol;
}

// Host-only API. Resolve the declaration from an installed package, never a
// message body. authorize checks the current installation generation, revision,
// enablement, site and operation scope. One registry per environment/Profile.
export function createPageSubscriptionRegistry({resolveSubscription, authorize, observe, onCommand,
  onFact, onDocumentFact, onQuery, storage, scope} = {}) {
  requireState(typeof resolveSubscription === 'function' && typeof authorize === 'function');
  const registrations = new Map();
  const documents = new Map();
  const current = owner => registrations.get(key(owner.consumerId, owner.subscriptionId)) === owner;

  async function register(installationRef, subscriptionId) {
    requireState(id(subscriptionId));
    const resolved = await resolveSubscription(installationRef, subscriptionId);
    requireState(resolved?.enabled === true && resolved.subscriptionId === subscriptionId, 'E_SUBSCRIPTION_DENIED');
    const {consumerId, installationId, generation, revision, subscription} = resolved;
    const validGeneration = (Number.isSafeInteger(generation) && generation > 0) ||
      (typeof generation === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(generation));
    requireState(id(consumerId) && id(installationId) && validGeneration &&
      Number.isSafeInteger(revision) && revision > 0 &&
      exact(subscription, ['kind', 'site', 'adapter', 'event', 'protocol']));
    const {kind, site, adapter, event, protocol} = subscription;
    requireState(['command', 'fact', 'query'].includes(kind) && [adapter, event, protocol].every(id) &&
      validWebTaskSource({url: site, tabId: 0, documentId: 'registration'}) && new URL(site).origin === site);
    const owner = Object.freeze({consumerId, installationId, generation, subscriptionId, revision,
      kind, site, adapter, event, protocol});
    await allowed(owner, 'register');
    const identity = key(consumerId, subscriptionId);
    const existing = registrations.get(identity);
    if (existing && JSON.stringify(existing) === JSON.stringify(owner)) return existing;
    // Check and commit without yielding. A second adapter cannot take over
    // an already owned command by choosing a different adapter name.
    requireState(!existing, 'E_SUBSCRIPTION_CONFLICT');
    for (const other of registrations.values()) {
      if (kind !== other.kind) continue;
      if (kind === 'command') requireState(other.site !== site || other.event !== event ||
        other.protocol !== protocol, 'E_SUBSCRIPTION_CONFLICT');
      if (kind === 'fact') requireState(other.consumerId !== consumerId || !matches(other, owner), 'E_SUBSCRIPTION_CONFLICT');
    }
    registrations.set(identity, owner);
    return owner;
  }

  async function allowed(owner, operation, context = {}) {
    const permitted = await authorize(owner, {operation, ...context});
    requireState(permitted === true && (operation === 'register' || current(owner)), 'E_SUBSCRIPTION_DENIED');
  }

  function release(doc) {
    if (doc.closing) return doc.closing;
    doc.revision++;
    doc.round = null;
    doc.members.clear();
    // Keep the old slot on failure. A replacement must not overlap an
    // unconfirmed release. The host disposer also retires the document lease.
    doc.closing = Promise.resolve().then(() => doc.dispose?.()).then(() => {
      documents.delete(doc.key);
    });
    return doc.closing;
  }

  async function unregister(owner) {
    if (!current(owner)) return false;
    registrations.delete(key(owner.consumerId, owner.subscriptionId));
    const retiring = [];
    for (const doc of documents.values()) {
      if (doc.members.delete(owner) && !doc.members.size) retiring.push(release(doc));
    }
    await Promise.all(retiring);
    return true;
  }

  async function detach(source, adapter) {
    const doc = documents.get(key(source.tabId, adapter));
    if (!doc || doc.source.documentId !== source.documentId || doc.source.url !== source.url) return false;
    await release(doc);
    return true;
  }

  function observerHooks(doc) {
    function beginRound(sequence) {
      if (documents.get(doc.key) !== doc || !doc.members.size ||
          !Number.isSafeInteger(sequence) || sequence <= doc.sequence) return null;
      doc.sequence = sequence;
      doc.round = {token: Object.freeze({sequence}), members: new Map(doc.members), consumed: false, completed: false};
      return doc.round.token;
    }
    function witnessed(token, owner) {
      const round = doc.round;
      return !!round && round.token === token && current(owner) && round.members.has(owner) &&
        doc.members.get(owner) === round.members.get(owner);
    }
    // A live completion is scoped to the witnessed document round. It has no
    // ledger record, command payload, URL or message identity to forward.
    async function complete(token, event, protocol) {
      const round = doc.round;
      if (!round || round.token !== token || round.completed || !onDocumentFact) return [];
      round.completed = true;
      const owners = [...round.members.keys()].filter(owner => owner.kind === 'fact' &&
        owner.event === event && owner.protocol === protocol && witnessed(token, owner));
      return Promise.allSettled(owners.map(async owner => {
        await allowed(owner, 'fact', {source: doc.source});
        requireState(witnessed(token, owner), 'E_SUBSCRIPTION_STALE');
        onDocumentFact(owner, {event});
      }));
    }
    async function dispatch(token, message) {
      const round = doc.round;
      if (!round || token !== round.token || round.consumed) return false;
      round.consumed = true;
      requireState(exact(message, ['event', 'protocol', 'payload']) && id(message.event) && id(message.protocol));
      const route = {site: doc.site, adapter: doc.adapter, event: message.event, protocol: message.protocol};
      const candidates = [...round.members.keys()].filter(owner => owner.kind === 'command' && matches(owner, route));
      if (!candidates.length) return false;
      requireState(candidates.length === 1, 'E_SUBSCRIPTION_CONFLICT');
      const [owner] = candidates;
      const assertCurrent = () => requireState(doc.round === round && current(owner) &&
        doc.members.get(owner) === round.members.get(owner), 'E_SUBSCRIPTION_STALE');
      assertCurrent();
      const payload = structuredClone(message.payload);
      await allowed(owner, 'command', {source: doc.source});
      assertCurrent();
      // Only the reviewed host endpoint parses payload and enters its original
      // command ledger. The in-document token is not a durable execution permit.
      const receipt = await onCommand(owner, {source: doc.source, sequence: token.sequence, payload, assertCurrent});
      return {owner, receipt};
    }
    const command = async (token, message) => Boolean(await dispatch(token, message));
    return Object.freeze({beginRound, command, dispatch, witnessed, complete});
  }

  // source comes from the host's verified top-frame captureSource(sender).
  // Call on lease acquisition/renewal and after subscription or permission changes.
  async function reconcile(source, adapter) {
    requireState(validWebTaskSource(source) && id(adapter));
    source = Object.freeze({...source});
    const site = new URL(source.url).origin;
    const slot = key(source.tabId, adapter);
    let doc = documents.get(slot);
    if (doc && (doc.closing || doc.source.documentId !== source.documentId || doc.source.url !== source.url)) {
      const retirement = release(doc);
      const next = ++doc.revision;
      await retirement;
      if (next !== doc.revision || documents.has(slot)) return 0;
      doc = null;
    }
    if (!doc) {
      doc = {key: slot, source, site, adapter, sequence: -1, members: new Map(), revision: 0};
      documents.set(slot, doc);
    }
    const revision = ++doc.revision;
    const candidates = [...registrations.values()].filter(owner =>
      (owner.kind === 'command' || (owner.kind === 'fact' && onDocumentFact)) &&
      owner.site === site && owner.adapter === adapter);
    const checks = await Promise.allSettled(candidates.map(owner => allowed(owner, 'observe', {source})));
    if (documents.get(slot) !== doc || revision !== doc.revision) return 0;
    const members = new Map();
    candidates.forEach((owner, index) => {
      if (checks[index].status === 'fulfilled' && current(owner)) members.set(owner, doc.members.get(owner) ?? Symbol());
    });
    doc.members = members;
    if (!members.size) await release(doc);
    else if (!doc.dispose) {
      try {
        const dispose = observe(source, adapter, observerHooks(doc));
        requireState(typeof dispose === 'function', 'E_SUBSCRIPTION_OBSERVER');
        doc.dispose = dispose;
      } catch (error) {
        await release(doc);
        throw error;
      }
    }
    return members.size;
  }

  // onFact performs only the consumer's local projection in the supplied
  // Foundation transaction. The receipt and projection commit or roll back together.
  async function publishFact(fact, transaction) {
    requireState(id(scope) && storage && typeof onFact === 'function' &&
      exact(fact, ['site', 'adapter', 'event', 'protocol', 'factId', 'recordId']) && id(fact.factId) && id(fact.recordId));
    const {factId, recordId} = fact;
    const route = key(fact.site, fact.adapter, fact.event, fact.protocol);
    const owners = [...registrations.values()].filter(owner => owner.kind === 'fact' && matches(owner, fact));
    return Promise.allSettled(owners.map(async owner => {
      await allowed(owner, 'fact', {recordId, factId});
      const receipt = 'page-fact:' + key(scope, owner.consumerId, factId);
      const commit = async tx => {
        const previous = await tx.get('frameworkKV', receipt);
        if (previous) {
          requireState(previous.recordId === recordId && previous.route === route, 'E_FACT_CONFLICT');
          return false;
        }
        requireState(current(owner), 'E_SUBSCRIPTION_STALE');
        await onFact(owner, {factId, recordId}, tx);
        requireState(current(owner), 'E_SUBSCRIPTION_STALE');
        await tx.put('frameworkKV', {recordId, route}, receipt);
        return true;
      };
      // A caller settling the original record can include this receipt in its
      // transaction. Propagate any failed projection so that all writes abort.
      return transaction ? commit(transaction) : storage.transaction(['frameworkKV'], 'readwrite', commit);
    }));
  }

  async function query(owner, recordId) {
    requireState(current(owner) && owner.kind === 'query' && id(recordId) && typeof onQuery === 'function');
    await allowed(owner, 'query', {recordId});
    requireState(current(owner), 'E_SUBSCRIPTION_STALE');
    const result = await onQuery(owner, recordId);
    await allowed(owner, 'query', {recordId});
    requireState(current(owner), 'E_SUBSCRIPTION_STALE');
    return structuredClone(result);
  }

  return Object.freeze({register, unregister, reconcile, detach, publishFact, query});
}
