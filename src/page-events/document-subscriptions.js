import {CHATGPT_TASK_PROFILE, WEB_TASK_PROTOCOL, validWebTaskSource} from './web-task-contract.js';
import {createPageSubscriptionRegistry} from './subscription-registry.js';
import {bridgeSubscription, completionCounter, documentHandler} from './document-handlers.js';
import {isReviewFact} from './document-command.js';
import {SIDEPANEL_DOCUMENT_PATH, toolDocumentIdentity} from '../tool-document-url.js';

const fact = completionCounter.subscription;
const command = bridgeSubscription.subscription;
const revoked = () => Object.assign(new Error('本轮监听见证已失效'), {code: 'E_WEB_TASK_REVOKED'});

export function watchDocumentSubscription({api, win, setActive, retireCommand}) {
  let generation = 0, closed = false, renew, expiry, expiresAt = 0;
  let active = null, sequence = 0, suspended = false;
  const reviews = new WeakMap();
  const valid = () => !closed && !suspended && Date.now() < expiresAt;
  function stop() {
    generation++;
    win.clearTimeout(renew);
    win.clearTimeout(expiry);
    expiresAt = 0;
    const previous = active;
    active = null;
    if (previous) {
      if (previous.command) retireCommand?.();
      void previous.registry.detach(previous.source, command.adapter);
      setActive(false);
    }
  }
  function createSession(source) {
    const session = {source, owners: new Map(), receivers: new Map()};
    session.registry = createPageSubscriptionRegistry({
      resolveSubscription: row => row,
      authorize: owner => active === session && valid() &&
        session.leases.get(owner.consumerId)?.generation === owner.generation,
      observe(document, adapter, hooks) {
        session.hooks = hooks;
        setActive(true);
        return () => { session.hooks = null; };
      },
      async onCommand(owner, {payload, assertCurrent}) {
        assertCurrent();
        if (!valid()) throw revoked();
        // The task bridge revalidates at durable admission. Document-only
        // handlers recheck the same worker lease before updating local state.
        if (session.command === owner) return owner.generation;
        const response = await api.runtime.sendMessage({protocol: WEB_TASK_PROTOCOL, kind: 'listening-lease'});
        const current = response?.data;
        const row = current?.registrations?.find(item => item.consumerId === owner.consumerId);
        assertCurrent();
        if (!response?.ok || !valid() || active !== session || current?.enabled !== true ||
            !Number.isSafeInteger(current.expiresAt) || current.expiresAt <= Date.now() ||
            current.source?.documentId !== source.documentId || current.source.tabId !== source.tabId ||
            current.source.url !== source.url || row?.generation !== owner.generation ||
            row.subscriptionId !== owner.subscriptionId || row.subscription.protocol !== owner.protocol ||
            !documentHandler(row, api.runtime.id)) throw revoked();
        return session.receivers.get(owner).receive(owner, payload);
      },
      onDocumentFact(owner, projection) {
        if (active === session && valid()) session.receivers.get(owner)?.receive(projection);
      }
    });
    return session;
  }
  async function reconcile(session, registrations) {
    const leases = new Map(registrations.map(row => [row.consumerId, row]));
    const handlers = new Map(registrations.map(row => [row.consumerId, documentHandler(row, api.runtime.id)]));
    if (!leases.size || leases.size !== registrations.length || [...handlers.values()].some(handler => !handler))
      throw new Error('未确认受审订阅');
    session.leases = leases;
    for (const [id, owner] of session.owners) {
      const next = leases.get(id);
      if (next?.generation === owner.generation && next.subscriptionId === owner.subscriptionId &&
          next.subscription.protocol === owner.protocol) continue;
      session.owners.delete(id);
      session.receivers.delete(owner);
      if (owner === session.command) {
        session.command = null;
        retireCommand?.();
      }
      await session.registry.unregister(owner);
    }
    for (const [id, row] of leases) {
      if (session.owners.has(id)) continue;
      const owner = await session.registry.register(row, row.subscriptionId);
      session.owners.set(id, owner);
      const handler = handlers.get(id);
      if (handler.bridge) session.command = owner;
      else if (!handler.reviewFact) session.receivers.set(owner, handler.create());
    }
    if (await session.registry.reconcile(session.source, command.adapter) !== leases.size)
      throw new Error('未确认监听者');
  }
  async function refresh() {
    if (closed) return;
    const ticket = ++generation;
    let response;
    try {
      response = await api.runtime.sendMessage({protocol: WEB_TASK_PROTOCOL, kind: 'listening-lease'});
    } catch { /* A disconnected document cannot renew its lease. */ }
    if (closed || ticket !== generation) return;
    const now = Date.now(), deadline = response?.data?.expiresAt;
    if (!response?.ok || response.data?.enabled !== true || !Number.isSafeInteger(deadline) ||
        deadline <= now || deadline > now + 60000) return stop();
    const {source, registration, registrations = [registration]} = response.data;
    if (!validWebTaskSource(source) || new URL(source.url).origin !== CHATGPT_TASK_PROFILE.origin) return stop();
    if (active && (now >= expiresAt || active.source.documentId !== source.documentId ||
        active.source.tabId !== source.tabId || active.source.url !== source.url)) stop();
    win.clearTimeout(expiry);
    win.clearTimeout(renew);
    expiresAt = deadline;
    expiry = win.setTimeout(stop, deadline - now);
    renew = win.setTimeout(refresh, Math.ceil((deadline - now) / 2));
    suspended = false;
    const session = active ??= createSession(source);
    session.migrationEpoch = response.data.migrationEpoch;
    try { await reconcile(session, registrations); }
    catch { if (active === session) stop(); }
  }
  function beginRound() {
    const session = active;
    if (!valid() || !session?.hooks) return null;
    const token = session.hooks.beginRound(++sequence);
    if (!token) return null;
    // Freeze membership synchronously at the native submission. A renewed lease
    // cannot add a recipient to this token, including after disable/re-enable.
    const members = [];
    for (const owner of session.owners.values()) {
      if (!isReviewFact(owner) || !session.hooks.witnessed(token, owner) ||
          session.leases.get(owner.consumerId)?.generation !== owner.generation) continue;
      members.push(Object.freeze({consumerId: owner.consumerId, generation: owner.generation}));
    }
    const witness = Object.freeze({members: Object.freeze(members), witnessId: crypto.randomUUID()});
    reviews.set(token, {session, witness});
    return token;
  }
  // A complete document round is checked once, before either a fact or a
  // command reaches any subscriber. Renewals and partial replies omit it.
  async function reviewRound(session, round) {
    const url = win.location?.href ?? session.source.url;
    const response = await api.runtime.sendMessage({protocol: WEB_TASK_PROTOCOL, kind: 'listening-lease', round});
    const lease = response?.data;
    if (!response?.ok || !valid() || session !== active || lease?.enabled !== true ||
        !Number.isSafeInteger(lease.expiresAt) || lease.expiresAt <= Date.now() ||
        lease.source?.documentId !== session.source.documentId || lease.source.tabId !== session.source.tabId ||
        lease.source.url !== url || (win.location?.href ?? url) !== url) throw revoked();
    const members = lease.registrations ?? [lease.registration];
    for (const [id, owner] of session.owners) {
      // The Worker intersects the original audience with current grants. Losing
      // an observer does not revoke the independently authorized command.
      if (isReviewFact(owner)) continue;
      if (!members.some(row => row?.consumerId === id && row.generation === owner.generation &&
          row.subscriptionId === owner.subscriptionId && row.subscription.protocol === owner.protocol)) throw revoked();
    }
    return lease;
  }
  function reviewFor(token, round = {}) {
    const review = reviews.get(token);
    if (!valid() || !active?.hooks || review?.session !== active) return null;
    return review.lease ??= reviewRound(active, round).catch(() => null);
  }
  function changed(message, sender, respond) {
    if (message?.protocol === WEB_TASK_PROTOCOL && message.kind === 'document-command-read') {
      if (sender?.tab || sender?.id !== api.runtime.id || (sender.frameId !== undefined && sender.frameId !== 0) ||
          !toolDocumentIdentity(api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH), sender.url)) return false;
      const owner = active?.owners.get(message.consumerId);
      if (!valid() || owner?.subscriptionId !== 'documentCommand' || owner.generation !== message.generation ||
          active.source.documentId !== message.documentId || active.source.tabId !== message.tabId ||
          active.source.url !== message.sourceUrl || win.location.href !== message.sourceUrl) return false;
      const latest = active.latest;
      const command = latest?.owner === owner && active.hooks?.witnessed(latest.token, owner) ? latest.command : null;
      respond({ok: true, consumerId: owner.consumerId, generation: owner.generation, command});
      return false;
    }
    if (message?.protocol !== WEB_TASK_PROTOCOL || message.kind !== 'listening-refresh' || sender.tab ||
        sender.id !== api.runtime.id || sender.url !== api.runtime.getURL('sw.js')) return false;
    suspended = true;
    void refresh();
    return false;
  }
  api.runtime.onMessage.addListener(changed);
  void refresh();
  return {
    valid,
    commandActive(token) {
      return valid() && !!active?.command && !!active.hooks &&
        (!arguments.length || active.hooks.witnessed(token, active.command));
    },
    beginRound,
    reviewWitness(token) {
      const review = reviews.get(token);
      if (!valid() || !active?.command || review?.session !== active ||
          !active.hooks?.witnessed(token, active.command)) throw revoked();
      return review.witness;
    },
    migrationEpoch: () => valid() ? active?.migrationEpoch : undefined,
    async complete(token, round) {
      const session = active;
      if (await reviewFor(token, round) && valid() && session === active)
        return session.hooks?.complete(token, fact.event, fact.protocol);
      return [];
    },
    async roundProof(token) {
      const lease = await reviews.get(token)?.lease;
      if (!lease || !valid()) throw revoked();
      return lease.roundProof;
    },
    snapshot() {
      let completions = 0;
      for (const [owner, receiver] of active?.receivers ?? []) {
        if (owner.kind === 'fact') completions += receiver.count();
      }
      return {subscriptions: active?.owners.size ?? 0, observers: Number(!!active?.hooks), completions};
    },
    protocols(token) {
      if (!valid() || !active?.hooks) return [];
      return [...active.receivers.keys()].filter(owner => owner.kind === 'command' &&
        active.hooks.witnessed(token, owner)).map(owner => owner.protocol);
    },
    async dispatch(token, protocol, payload) {
      const session = active;
      if (!valid() || !session?.hooks || protocol === command.protocol) throw revoked();
      if (!await reviewFor(token) || session !== active || !valid()) throw revoked();
      const result = await session.hooks.dispatch(token, {event: command.event, protocol, payload});
      if (!result || session !== active || !valid() || !session.hooks?.witnessed(token, result.owner)) throw revoked();
      const {owner, receipt} = result;
      if (owner.subscriptionId !== 'documentCommand') throw revoked();
      const clientRequestId = crypto.randomUUID();
      session.latest = {owner, token, command: {clientRequestId, count: receipt.count}};
      return {...receipt, clientRequestId};
    },
    async consume(token, protocol) {
      const session = active;
      if (protocol !== command.protocol) throw revoked();
      if (!await reviewFor(token) || session !== active || !valid()) throw revoked();
      const accepted = await session?.hooks?.command(token, {event: command.event, protocol, payload: null});
      if (!accepted || session !== active || !valid() || !session.command ||
          !session.hooks?.witnessed(token, session.command))
        throw revoked();
      return session.command.generation;
    },
    dispose() {
      closed = true;
      stop();
      api.runtime.onMessage.removeListener(changed);
    }
  };
}
