import {canonical, digest, digestUtf8, invariant} from '../platform/protocol.js';

// Freeze the audience on the original card. Separate keys in the SAME journal
// let a late ACK settle without rewriting an approval or a grant snapshot.
const store = 'commandJournal';
const slotKey = key => 'review-fact-slot:' + key;
const sequenceKey = 'review-fact-sequence:v1';
const uuid = () => crypto.randomUUID();
const requireFact = ok => invariant(ok, 'E_SUBSCRIPTION_DENIED', '当前安装没有可用的审阅通知');
const equal = (a, b) => canonical(a) === canonical(b);
const tuple = owner => [owner.installationId, owner.installationGeneration, owner.consumerId, owner.subscriptionId];
const sameOwner = (a, b) => ['installationId','consumerId','subscriptionId','generation','packageHash']
  .every(key => a[key] === b[key]);
function compare(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}
async function next(tx) {
  const value = ((await tx.get(store, sequenceKey))?.value ?? 0) + 1;
  requireFact(Number.isSafeInteger(value) && value > 0);
  await tx.put(store, {tag: 'review-fact-sequence', value}, sequenceKey);
  return value;
}

// Retain the revocation UUID and package pin. Assign a monotone number when
// the installation changes. Delivery still requires the original UUID.
export async function freezeReviewRecipients(db, owners) {
  requireFact(db?.transaction && Array.isArray(owners));
  if (!owners.length) return {recipients: [], limited: 0};
  const entries = await db.transaction([store], 'readwrite', async tx => {
    const unique = new Map();
    for (const {installationId, generation, consumerId, subscriptionId, packageHash} of owners) {
      requireFact([installationId,generation,consumerId,subscriptionId,packageHash].every(s => typeof s === 'string' && s));
      const key = 'review-fact-generation:' + installationId;
      const saved = await tx.get(store, key);
      const unchanged = saved && saved.generation === generation && saved.packageHash === packageHash;
      const installationGeneration = (saved?.installationGeneration ?? 0) + (unchanged ? 0 : 1);
      requireFact(Number.isSafeInteger(installationGeneration) && installationGeneration > 0);
      if (!unchanged) await tx.put(store, {tag: 'review-fact-generation', generation, packageHash, installationGeneration}, key);
      const owner = {installationId, installationGeneration, generation, consumerId, subscriptionId, packageHash};
      const identity = JSON.stringify(tuple(owner));
      unique.set(identity, {owner, bytes: new TextEncoder().encode(identity)});
    }
    return [...unique.values()];
  });
  entries.sort((a,b) => compare(a.bytes, b.bytes));
  const recipients = entries.slice(0,16).map(({owner}) => ({...owner, key: uuid()}));
  const rest = entries.slice(16).map(({owner}) => tuple(owner));
  return {recipients, limited: rest.length,
    ...(rest.length ? {limitStatus: 'LIMIT_BLOCKED', limitDigest: await digest(rest)} : {})};
}

export async function prepareReviewFact(db, {witnessId, owners}, completeReply, now, expiresAt) {
  invariant(db?.transaction, 'E_BRIDGE_STORAGE', '审阅通知需要原请求事务');
  requireFact(typeof completeReply === 'string' && completeReply && typeof witnessId === 'string' && witnessId);
  return {eventRef: uuid(), version: 1, phase: 'PENDING_VERIFICATION', revision: 1, witnessId,
    replyDigest: await digestUtf8(completeReply), deadline: Math.min(expiresAt, now + 600000),
    ...await freezeReviewRecipients(db, owners)};
}
export async function writeReviewSnapshot(tx, requestId, fact) {
  fact.t1Sequence = await next(tx);
  for (const owner of fact.recipients) {
    const key = slotKey(owner.key);
    requireFact(!await tx.get(store, key));
    await tx.put(store, {tag: 'review-fact-slot', requestId, eventRef: fact.eventRef,
      owner, state: 'PENDING', sequence: fact.t1Sequence}, key);
  }
}

// The proof binds the immutable T1 card, source, task, witness and audience.
function frozenCard(row) {
  const {jobId, cardRevision, source, scope, candidate, invocation, subscriptionEpoch, expiresAt, createdAt,
    site, consumerId, originalAAnchorMessageId, intentProtocol} = row;
  return {jobId, cardRevision, source, scope, candidate, invocation, subscriptionEpoch, expiresAt, createdAt,
    site, consumerId, originalAAnchorMessageId, intentProtocol};
}
export async function reviewProof(requestId, row) {
  const {phase, revision, proof, t2Sequence, ...snapshot} = row.reviewFact;
  return digest({requestId, ...frozenCard(row), snapshot});
}
export async function confirmReview(tx, before, after, owners) {
  const previous = before?.reviewFact;
  requireFact(previous?.phase === 'PENDING_VERIFICATION' && previous.revision === 1 &&
    before.status === 'prepared' && before.cardRevision === after.cardRevision &&
    previous.eventRef === after.reviewFact.eventRef && previous.t1Sequence === after.reviewFact.t1Sequence);
  const sequence = await next(tx);
  after.reviewFact.t2Sequence = sequence;
  // Keep the T1 keys even for installations revoked between T1 and T2.
  // No replacement or delivery is allowed for these slots.
  for (const owner of previous.recipients) {
    if (owners?.some(current => sameOwner(owner, current))) continue;
    const key = slotKey(owner.key);
    const slot = await tx.get(store, key);
    requireFact(slot?.state === 'PENDING' && slot.eventRef === previous.eventRef && equal(slot.owner, owner));
    await tx.put(store, {...slot, state: 'BLOCKED', sequence}, key);
  }
}
export async function verifiedReview(requestId, row) {
  const fact = row?.reviewFact;
  try {
    return fact?.phase === 'DISCLOSABLE' && fact.version === 1 && fact.revision === 2 &&
      Number.isSafeInteger(fact.t2Sequence) && Number.isSafeInteger(fact.t1Sequence) &&
      fact.t2Sequence > fact.t1Sequence && fact.t1Sequence > 0 && !!row.cardRevision && !!row.subscriptionEpoch &&
      Array.isArray(fact.recipients) && fact.recipients.length <= 16 && !!row.invocation && !!fact.witnessId &&
      fact.deadline === Math.min(row.expiresAt, row.createdAt + 600000) && fact.proof === await reviewProof(requestId, row);
  } catch { return false; }
}

export function createReviewDeliveries({resolveIdb, requestKey, clock}) {
  const worker = uuid();
  async function transaction(work) {
    const db = await resolveIdb();
    invariant(db?.transaction, 'E_BRIDGE_STORAGE', '审阅通知需要原请求事务');
    return db.transaction([store], 'readwrite', work);
  }
  async function settle(tx, slot, state) {
    slot.state = state;
    slot.sequence = await next(tx);
    if (state === 'ACKED') slot.receipt = {sequence: slot.sequence, acceptedAt: clock()};
    await tx.put(store, slot, slotKey(slot.owner.key));
  }
  async function currentSlot(tx, row, owner, permissionEpoch) {
    const slot = await tx.get(store, slotKey(owner.key));
    requireFact(slot?.tag === 'review-fact-slot' && slot.requestId === row.requestId &&
      slot.eventRef === row.reviewFact.eventRef && equal(slot.owner, owner));
    if (slot.state === 'IN_FLIGHT' && (slot.worker !== worker ||
        (permissionEpoch !== undefined && slot.permissionEpoch !== permissionEpoch))) await settle(tx, slot, 'UNKNOWN');
    return slot;
  }
  async function disconnect(instance, eventRef) {
    return transaction(async tx => {
      for (const slot of await tx.all(store)) {
        if (slot?.tag === 'review-fact-slot' && slot.state === 'IN_FLIGHT' &&
            (slot.worker !== worker || (slot.instance === instance && (!eventRef || slot.eventRef === eventRef))))
          await settle(tx, slot, 'UNKNOWN');
      }
    });
  }
  const eligible = row => row.status === 'prepared' && row.pendingAuto === true && !row.autoGrantId &&
    row.webReady === false && !row.v2Authorization && clock() < row.expiresAt && clock() < row.reviewFact.deadline;
  async function diagnostics(requestId) {
    return transaction(async tx => {
      const row = await tx.get(store, requestKey(requestId));
      const fact = row?.reviewFact;
      if (!fact) return null;
      const deliveries = [];
      for (const owner of fact.recipients) {
        const slot = await currentSlot(tx, row, owner);
        const closed = slot.state === 'PENDING' && (fact.phase === 'BLOCKED' || !eligible(row));
        deliveries.push({key: owner.key, state: closed ? 'BLOCKED' : slot.state});
      }
      return {phase: fact.phase, limited: fact.limited, deliveries,
        ...(fact.reason ? {reason: fact.reason} : {})};
    });
  }
  async function operate({operation, owner, instance, payload, assertCurrent, verify, records, connected, permissionEpoch = 0}) {
    const list = operation === 'list';
    const items = [], finals = [];
    for (const [requestId, original] of Object.entries(records)) {
      const fact = original?.reviewFact;
      if (fact?.phase !== 'DISCLOSABLE' || (!list && payload.eventRef !== fact.eventRef)) continue;
      if ((list && !eligible(original)) || !Array.isArray(fact.recipients)) continue;
      const receiver = fact.recipients.find(item => item && sameOwner(item, owner));
      if (!receiver || !await verifiedReview(requestId, original)) continue;
      const matches = row => row?.requestId === requestId && equal(row.reviewFact, fact) &&
        equal(frozenCard(row), frozenCard(original));
      const check = async () => {
        const final = await verify(original, requestId);
        const fence = () => { final(); assertCurrent(); };
        fence();
        return fence;
      };
      let final;
      if (operation !== 'ack' && eligible(original)) {
        try { final = await check(); } catch (error) { if (list) continue; throw error; }
      }
      const result = await transaction(async tx => {
        const row = await tx.get(store, requestKey(requestId));
        requireFact(matches(row));
        if (list && !eligible(row)) return null;
        const slot = await currentSlot(tx, row, receiver, permissionEpoch);
        assertCurrent();
        if (slot.state === 'BLOCKED') return null;
        if (operation === 'ack') {
          requireFact(slot.credential && slot.credential === payload.credential && slot.instance === instance);
          if (slot.state === 'IN_FLIGHT') {
            if (connected) requireFact(connected());
            await settle(tx, slot, 'ACKED');
            if (connected) requireFact(connected());
            assertCurrent();
          }
          return {state: slot.state};
        }
        if (slot.state !== 'PENDING') return {state: slot.state};
        if (!final || !eligible(row)) return null;
        final();
        if (list) return {state: slot.state};
        requireFact(operation === 'read');
        Object.assign(slot, {worker, instance, permissionEpoch, credential: uuid()});
        await settle(tx, slot, 'IN_FLIGHT');
        final();
        return {credential: slot.credential};
      });
      if (!result) continue;
      if (list) {
        if (clock() < fact.deadline) {
          items.push({eventRef: fact.eventRef, state: result.state});
          if (final) finals.push(final);
        }
        continue;
      }
      if (!result.credential) { assertCurrent(); return result; }
      try {
        const send = await check();
        await transaction(async tx => {
          const row = await tx.get(store, requestKey(requestId));
          const slot = await currentSlot(tx, row, receiver, permissionEpoch);
          requireFact(eligible(row) && matches(row) && slot.state === 'IN_FLIGHT' &&
            slot.credential === result.credential && slot.instance === instance);
          send();
        });
        send();
        requireFact(clock() < fact.deadline);
        return {event: {eventRef: fact.eventRef, type: 'request.reviewable', version: 1, phase: 'reviewable'}, ...result};
      } catch (error) {
        await transaction(async tx => {
          const slot = await tx.get(store, slotKey(receiver.key));
          if (slot?.credential === result.credential && slot.state === 'IN_FLIGHT') await settle(tx, slot, 'UNKNOWN');
        });
        throw error;
      }
    }
    requireFact(list);
    for (const final of finals) final();
    assertCurrent();
    return {items};
  }
  return {operate, diagnostics, disconnect};
}
