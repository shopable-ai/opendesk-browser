import assert from 'node:assert/strict';
import {connect} from '../../../../tests/framework/sidebar-native-session.mjs';
import {until} from '../../../../tests/native/dynamic-app-r14-helper.mjs';

// Separate CDP observer on the owned catalog tab. No second debugger on the worker.
export async function workerMonitor(endpoint, catalog, native, record) {
  const versions = new Map();
  let session;
  const observer = await connect(endpoint, {onEvent(event) {
    if (event.sessionId !== session || event.method !== 'ServiceWorker.workerVersionUpdated') return;
    for (const v of event.params.versions) versions.set(v.versionId, v);
  }});
  const command = (name, params = {}) => observer.send('ServiceWorker.' + name, params, session);
  const status = target => until(() => {
    const matches = [...versions.values()].filter(v => v.scriptURL === target.url && v.runningStatus === 'running' &&
      v.targetId === target.targetId && v.versionId && v.registrationId);
    return matches.length === 1 && matches[0];
  }, 'live worker version must match owned target', 10000);
  const close = async () => {
    try {
      if (session) {
        await command('disable');
        await observer.send('Target.detachFromTarget', {sessionId: session});
      }
    } finally { observer.close(); }
  };
  try {
    session = (await observer.send('Target.attachToTarget', {targetId: catalog.targetId, flatten: true})).sessionId;
    await command('enable');
  } catch (error) { observer.close(); throw error; }
  async function restart(target, sw, phase) {
    const before = await status(target);
    const id = await native.read(sw, 'chrome.runtime.id');
    assert.match(id, /^[a-p]{32}$/);
    const scopeURL = 'chrome-extension://' + id + '/';
    assert.equal(target.url, scopeURL + 'sw.js');
    assert.equal(await native.read(catalog.session, 'chrome.runtime.id'), id);
    const workers = async () => (await native.all()).filter(t => t.type === 'service_worker' && t.url === target.url);
    assert.deepEqual((await workers()).map(t => t.targetId), [target.targetId]);
    const {registrationId, versionId, targetId} = before;
    await record('stopping-owned-worker', {phase, registrationId, versionId, targetId});
    await native.send('Target.detachFromTarget', {sessionId: sw});
    await command('stopWorker', {versionId});
    await until(async () => !(await native.all()).some(t => t.targetId === targetId), 'previous worker target disappeared', 10000);
    await record('previous-worker-gone', {phase, targetId});
    let wake = 'automatic';
    if (!(await workers()).length) {
      wake = 'ServiceWorker.startWorker';
      try { await command('startWorker', {scopeURL}); } catch { wake = 'catalog'; }
      // Chrome may decline an explicit extension SW start. Wake only via the
      // owned catalog's read-only runtime message. Never reload the A document.
      if (!(await workers()).length) {
        wake = 'catalog';
        await native.read(catalog.session,
          'chrome.runtime.sendMessage({protocol:"opendesk.web-task.v1",kind:"diagnostics.snapshot",scope:"webflow"}).then(()=>true,()=>false)');
      }
    }
    const current = await until(async () => {
      const matches = await workers();
      return matches.length === 1 && matches[0].targetId !== targetId && matches[0];
    }, 'distinct OpenDesk worker target', 12000);
    const after = await status(current);
    assert.equal(after.registrationId, registrationId, 'same installed registration');
    assert.equal(after.versionId, versionId, 'same extension version');
    const next = await native.attach(current.targetId);
    assert.equal(await native.read(next, 'chrome.runtime.id'), id);
    await record('worker-restarted', {phase, wake, targetId: current.targetId, previous: targetId, registrationId, versionId});
    return {target: current, sw: next};
  }
  return {restart, close};
}

// Run only on the verified native panel. Delays one transport boundary, never
// manufactures a response, edits a message, reads a credential or writes a slot.
// Restoring the method leaves that one promise unresolved until panel destruction.
export function pauseAck(id, phase) {
  const api = chrome.runtime;
  if (globalThis.e3Pause || !['in-flight', 'lost-ack'].includes(phase)) return false;
  const original = api.sendMessage;
  const status = {phase, attempts: 0, forwarded: 0, persistedReply: false, waiting: false};
  const suspend = () => { status.waiting = true; return new Promise(() => {}); };
  function delayed(...args) {
    const m = args[0];
    if (m?.protocol !== 'opendesk.web-task.v1' || m.kind !== 'review-fact' || m.consumerId !== id || m.operation !== 'ack')
      return original.apply(api, args);
    status.attempts++;
    if (phase === 'in-flight') return suspend();
    status.forwarded++;
    return original.apply(api, args).then(reply => {
      if (reply?.ok !== true || reply.data?.state !== 'ACKED') return reply;
      status.persistedReply = true;
      return suspend();
    });
  }
  api.sendMessage = delayed;
  if (api.sendMessage !== delayed) return false;
  globalThis.e3Pause = {status, remove() {
    if (api.sendMessage !== delayed) return false;
    api.sendMessage = original;
    delete globalThis.e3Pause;
    return api.sendMessage === original && !globalThis.e3Pause;
  }};
  return true;
}
