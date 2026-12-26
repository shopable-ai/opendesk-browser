// node projects/webflow/tests/e3/interruptions.mjs <snapshot>/dist/production-developer [pending|in-flight|lost-ack|all]
// --preflight performs only the same static, read-only candidate check as driver.mjs.
import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir, mkdtemp, realpath, writeFile} from 'node:fs/promises';
import {launchChrome} from '../../../../tests/framework/k5-sdk-native-launcher.mjs';
import {until} from '../../../../tests/native/dynamic-app-r14-helper.mjs';
import {sidebarToolPackageHash} from '../../../../src/ui/sidebar-tools/package.js';
import {preflight, binary, root, output, task} from './preflight.mjs';
import {nativeSession, draftUrl} from './native.mjs';
import {intent} from './scenario.mjs';
import {inspectLedger, installed, readiness, siteState} from './observations.mjs';
import {verifyReview, verifySlots, verifySandbox} from './checks.mjs';
import {workerMonitor, pauseAck} from './interruption-worker.mjs';

const phases = ['pending', 'in-flight', 'lost-ack'];
const args = process.argv.slice(2);
const inspectOnly = args[0] === '--preflight';
if (inspectOnly) args.shift();
const [input, selected = 'all'] = args;
assert.ok(input && args.length <= 2 && (selected === 'all' || phases.includes(selected)),
  'expected <snapshot>/dist/production-developer [pending|in-flight|lost-ack|all]');
const candidate = await preflight(input);
if (inspectOnly) console.log(JSON.stringify(candidate.info, null, 2));
else {
  for (const phase of selected === 'all' ? phases : [selected]) {
    const ok = await run(phase);
    if (!ok) break;
  }
}

async function run(phase) {
  assert.equal(await realpath(path.dirname(output)), path.dirname(output));
  await mkdir(output, {recursive: true, mode: 0o700});
  assert.equal(await realpath(output), output);
  const directory = await mkdtemp(path.join(output, 'interrupt-' + phase + '-'));
  const file = path.join(directory, 'report.json');
  console.log('E3 interruption evidence ' + file);
  const report = {phase, status: 'RUNNING', official: 'NOT_RUN', started: new Date(), steps: []};
  const save = () => writeFile(file, JSON.stringify(report, null, 2) + '\n');
  const record = async (name, data) => {
    const seq = report.steps.length + 1;
    report.steps.push({seq, name, time: new Date(), data: structuredClone(data)});
    await save();
    console.log(seq, name, data?.selector ?? '');
  };
  const fail = (stage, error) => {
    report.firstFailure ??= {stage, message: String(error?.message || error).slice(0, 1000),
      stack: String(error?.stack || '').split('\n').filter(s => s.includes('/tests/e3/')).slice(0, 4)};
    process.exitCode = 1;
  };
  let launcher, native;
  try {
    await record('preflight', candidate.info);
    const url = draftUrl + 'c/' + crypto.randomUUID();
    const turn = intent('仅在本机核对原待审通知 ' + phase + '，不批准');
    launcher = await launchChrome({root, directory, binary, label: phase, extension: candidate.extension,
      headed: false, sameProfileRestart: true});
    native = await nativeSession(launcher.endpoint, url, [turn], record, directory);
    await exercise({phase, native, record, url, turn, endpoint: launcher.endpoint});
  } catch (error) {
    fail(report.steps.findLast(s => !['failure-state', 'interruption-cleanup', 'ack-delay-removed'].includes(s.name))?.name ?? 'startup', error);
    if (error.cleanup) report.cleanup = error.cleanup;
  } finally {
    if (native) {
      try { await native.close(); report.interceptionRemoved = true; }
      catch (error) { fail('close targets', error); }
      report.network = native.network;
    }
    if (launcher) {
      try {
        const {cleanupStatus, residual, profileRemoved, pidAliveAfterExit} = await launcher.stop();
        report.cleanup = {cleanupStatus, residual, profileRemoved, pidAliveAfterExit};
        assert.equal(cleanupStatus, 'PASS');
        assert.ok(profileRemoved && pidAliveAfterExit === false && residual.length === 0);
      } catch (error) { fail('K5 cleanup', error); }
    }
    native?.disconnect();
    report.status = report.firstFailure ? 'FAIL' : 'PASS';
    report.finished = new Date();
    await save();
    if (report.firstFailure) console.error(report.firstFailure);
    console.log(report.status, file);
  }
  return report.status === 'PASS';
}

async function exercise({phase, native, record, url, turn, endpoint}) {
  const {network, call, read, send, click, all, show} = native;
  const {info, packages: [pkg]} = candidate;
  const id = pkg.tool.id;
  await native.guard();
  const browser = (await send('Browser.getVersion')).product;
  assert.match(browser, /\/154\.0\.8037\.92$/);
  let target = await until(async () => {
    const matches = (await all()).filter(t => t.type === 'service_worker' && /^chrome-extension:\/\/[a-p]{32}\/sw\.js$/.test(t.url));
    return matches.length === 1 && matches[0];
  }, 'unique installed OpenDesk worker');
  let sw = await native.attach(target.targetId);
  const extensionId = new URL(target.url).host;
  const ledger = () => call(sw, inspectLedger);
  const probe = () => call(sw, readiness, url);
  const state = () => call(sw, installed, [id]);
  const panels = () => read(catalog.session, 'chrome.runtime.getContexts({contextTypes:["SIDE_PANEL"]}).then(rows=>rows.length)');
  async function verifyBinary() {
    const hashes = await call(sw, async names => {
      const result = {};
      for (const name of names) {
        const response = await fetch(chrome.runtime.getURL(name));
        if (!response.ok) throw Error(name);
        const bytes = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
        result[name] = Array.from(new Uint8Array(bytes), v => v.toString(16).padStart(2, '0')).join('');
      }
      return result;
    }, Object.keys(info.hashes));
    assert.deepEqual(hashes, info.hashes);
    await record('loaded', {browser, extensionId, targetId: target.targetId, hashes});
  }
  await verifyBinary();
  const web = await native.create(url);
  await until(() => read(web.session, 'document.readyState === "complete" && !!window.localAudit'), 'offline A');
  const initial = await until(async () => {
    const current = await probe();
    return current?.permission && current.siteReady && current.observers === 1 && current.subscriptions === 1 && current;
  }, 'initial Web Flow registration');
  const {documentId, tabId, windowId} = initial;
  const source = {documentId, tabId, url};
  const catalog = await native.create('chrome-extension://' + extensionId + '/sidepanel.html');
  await until(() => show(catalog.session, '#catalog-open-dev-sidebar'), 'owned catalog ready');
  assert.equal(await read(catalog.session, 'chrome.runtime.id'), extensionId);
  const monitor = await workerMonitor(endpoint, catalog, native, record);
  const activate = targetId => send('Target.activateTarget', {targetId});
  let panel, paused = false, original, owner, webflow, originalMessages, failed = false;
  const site = () => call(web.session, siteState);
  const open = async () => {
    assert.equal(await panels(), 0);
    await activate(catalog.targetId);
    panel = await native.panel(extensionId, catalog);
    await activate(web.targetId);
    await until(async () => (await probe())?.active, 'original active A');
  };
  const removePause = async () => {
    if (!paused) return;
    assert.equal(await read(panel, 'globalThis.e3Pause.remove()'), true);
    paused = false;
    await record('ack-delay-removed', {restored: true});
  };
  const close = async () => {
    await removePause();
    assert.equal(await panels(), 1);
    await call(catalog.session, async windowId => { await chrome.sidePanel.close({windowId}); }, windowId);
    await until(async () => await panels() === 0, 'closed original panel');
    panel = null;
    await record('panel-closed', {count: 0});
  };
  async function identity(toolId, expected) {
    const saved = await until(async () => (await call(sw, installed, [toolId], true)).tools[0], 'installed ' + toolId);
    const {tool, events, ...fields} = saved;
    const packageHash = await sidebarToolPackageHash(tool);
    assert.ok(fields.enabled && fields.generation);
    assert.equal(fields.version, expected.version);
    assert.equal(packageHash, expected.packageHash);
    return {...fields, packageHash};
  }
  const observer = () => identity(id, {version: pkg.tool.version, packageHash: pkg.packageHash});
  async function current() {
    const ready = await until(async () => {
      const item = await probe();
      return item?.active && item.permission && item.siteReady && item.subscriptions === 2 && item.observers === 1 && item;
    }, 'same A document, S1 and Web Flow');
    assert.deepEqual([ready.tabId, ready.documentId, ready.windowId], [tabId, documentId, windowId]);
    assert.deepEqual(await observer(), owner);
    assert.deepEqual(await identity('webflow', info.webflow), webflow);
    return ready;
  }
  async function messages() {
    return call(web.session, () => [...document.querySelectorAll('[data-message-author-role]')].map(el => ({
      role: el.dataset.messageAuthorRole, messageId: el.dataset.messageId, content: el.textContent,
      complete: el.dataset.talvtTurnState === 'complete', blocks: el.querySelectorAll('[data-testid="message-content"] code.language-opendesk-task').length
    })));
  }
  const localText = 'WF-E3-INTERRUPTION-' + phase;
  async function snapshot(label, history) {
    const ready = await current();
    const [db, audit, storage, pages] = await Promise.all([ledger(), site(), state(),
      call(sw, async () => (await chrome.tabs.query({url: 'https://chatgpt.com/*'})).map(({id, url, windowId, active}) => ({id, url, windowId, active})))]);
    assert.deepEqual(db.tasks, [task]);
    assert.equal(db.requests.length, 1);
    assert.deepEqual(db.requests[0], original);
    assert.equal(db.slots.length, 1);
    assert.deepEqual([db.slots[0].id, db.slots[0].key, db.slots[0].eventRef, db.slots[0].requestId],
      [id, original.fact.recipients[0].key, original.fact.eventRef, original.requestId]);
    assert.deepEqual([db.runs, db.results, db.permits], [[], [], []]);
    assert.ok(!original.controllerAdmitted && !original.controllerSubmitted);
    assert.deepEqual(pages, [{id: tabId, url, windowId, active: true}]);
    assert.deepEqual(await messages(), originalMessages);
    assert.deepEqual(audit.submits, [{trusted: true, text: localText}]);
    assert.ok(audit.completed === 1 && audit.visible === 'visible' && !audit.streaming && audit.draft === '' &&
      audit.writes.length === 0 && audit.inputs.every(i => i.trusted));
    assert.deepEqual([network.canary, network.source, network.draft, network.chatPosts, network.failures], [1, 1, 0, 0, 0]);
    assert.ok(storage.listening && !storage.automatic && storage.grants === 0);
    assert.deepEqual(storage.tools[0].events, history);
    await record(label, {ready, db, panel: await panels(), storage, network, pages, originalMessageIds: originalMessages.map(m => m.messageId)});
    return db;
  }
  async function restart(stage) {
    ({target, sw} = await monitor.restart(target, sw, stage));
    await verifyBinary();
    await current();
  }
  async function readSandbox(name, expected, history, finalState) {
    const result = await native.sandbox(panel, id);
    const saved = (await state()).tools[0].events;
    await record(name, {result, saved, screenshot: await native.shot(panel, name)});
    assert.equal(result.state, '已核对');
    if (finalState === 'ACKED') verifySandbox(result, expected, history, saved);
    else {
      assert.ok(!result.audit.error);
      assert.deepEqual([result.audit.reads, result.audit.handled, result.audit.acks], [[], [], []]);
      assert.deepEqual(result.audit.saved, history);
      assert.deepEqual(saved, history);
      assert.equal(result.count, 1);
    }
    const lists = result.audit.lists;
    assert.equal(lists.length, 3);
    for (const [i, items] of lists.entries()) assert.deepEqual(items,
      [{eventRef: original.fact.eventRef, state: !i && expected.length ? 'PENDING' : finalState}]);
  }
  try {
    webflow = await identity('webflow', info.webflow);
    await click(catalog.session, '[data-candidate-key="chatgpt.conversation.create@0.2.3"]');
    await until(() => show(catalog.session, '[data-candidate-key="chatgpt.conversation.create@0.2.3"][aria-pressed="true"]'), 'task candidate');
    if (!(await ledger())?.tasks.length) await click(catalog.session, '#task-install');
    await until(async () => (await ledger())?.tasks.length, 'installed task');
    assert.deepEqual((await ledger()).tasks, [task]);
    await open();
    await native.install(panel, pkg);
    owner = await observer();
    await record('one-real-installation', {owner, webflow, ready: await current()});
    await close();
    await click(web.session, '#prompt-textarea');
    await send('Input.insertText', {text: localText}, web.session);
    await click(web.session, '#local-send');
    assert.equal((await site()).streaming, true);
    assert.equal((await ledger()).requests.length, 0);
    assert.equal(await panels(), 0);
    await click(web.session, '#finish');
    const admitted = await until(async () => {
      const db = await ledger();
      return db.requests[0]?.fact?.phase === 'DISCLOSABLE' && db;
    }, 'closed panel T2', 24000);
    assert.equal(await panels(), 0);
    original = verifyReview(admitted, turn, source, [owner], extensionId);
    originalMessages = await messages();
    assert.deepEqual(originalMessages.map(m => m.role), ['user', 'assistant']);
    assert.ok(originalMessages.every(m => m.messageId));
    assert.equal(originalMessages[0].content, localText);
    assert.equal(originalMessages[1].content, JSON.stringify(turn));
    assert.ok(originalMessages[1].complete && originalMessages[1].blocks === 1);
    assert.equal(admitted.sequence, original.fact.t2);
    assert.deepEqual(await snapshot('closed-T2', []), admitted);
    const history = [original.fact.eventRef];
    let settled;
    if (phase === 'pending') {
      await restart('before-first-read');
      assert.equal(await panels(), 0);
      const recovered = await snapshot('same-unclaimed-T2', []);
      assert.deepEqual(recovered, admitted);
      verifyReview(recovered, turn, source, [owner], extensionId);
      await open();
      await readSandbox('first-delivery-after-restart', history, history, 'ACKED');
      settled = await snapshot('first-ack', history);
      verifySlots(settled, original, 'ACKED');
      await close();
      await restart('after-durable-ack');
      assert.equal(await panels(), 0);
      assert.deepEqual(await snapshot('same-durable-ack', history), settled);
    } else {
      await open();
      paused = await call(panel, pauseAck, id, phase);
      assert.equal(paused, true, 'cannot install transport pause on native panel');
      await native.open(panel, id);
      const hold = await until(() => read(panel, 'globalThis.e3Pause.status.waiting && globalThis.e3Pause.status'), 'real ACK boundary');
      assert.deepEqual(hold, {phase, attempts: 1, forwarded: Number(phase === 'lost-ack'),
        persistedReply: phase === 'lost-ack', waiting: true});
      await record('held-original-ack', {hold, screenshot: await native.shot(panel, 'held-original-ack')});
      settled = await snapshot('before-interruption', history);
      const [slot] = settled.slots;
      if (phase === 'in-flight') {
        assert.equal(slot.state, 'IN_FLIGHT');
        assert.ok(!slot.receipt && slot.sequence > original.fact.t2 && slot.sequence === settled.sequence);
        // Preserve the original frame until its worker is gone. Closing it first
        // would exercise disconnect settlement rather than worker takeover.
        await restart('occupied-without-ack');
        assert.deepEqual(await read(panel, 'globalThis.e3Pause.status'), hold);
        await close();
      } else {
        verifySlots(settled, original, 'ACKED');
        // Destroy the waiting caller while the real ACK result is withheld.
        await close();
        assert.deepEqual(await snapshot('ack-survived-lost-reply', history), settled);
        await restart('lost-reply-after-durable-ack');
        assert.deepEqual(await snapshot('same-ack-after-restart', history), settled);
      }
    }
    await open();
    const finalState = phase === 'in-flight' ? 'UNKNOWN' : 'ACKED';
    await readSandbox('reopen-list-only', [], history, finalState);
    const final = await snapshot('after-reopen', history);
    if (finalState === 'ACKED') {
      verifySlots(final, original, 'ACKED');
      assert.deepEqual(final, settled);
    } else {
      const [slot] = final.slots;
      assert.equal(slot.state, 'UNKNOWN');
      assert.ok(!slot.receipt && slot.sequence > settled.sequence && slot.sequence === final.sequence);
      assert.deepEqual({...final, sequence: settled.sequence, slots: settled.slots}, settled);
    }
    await readSandbox('repeat-list-only', [], history, finalState);
    assert.deepEqual(await snapshot('unchanged-original-journal', history), final);
    await close();
    await record('verified', {phase, state: finalState, requests: final.requests.length, handlers: history.length,
      receipts: final.slots.filter(s => s.receipt).length, repeatedHandlers: 0, runs: 0, draftTabs: 0, writes: 0, automaticSubmits: 0});
  } catch (error) {
    failed = true;
    await record('failure-state', {reason: String(error.message).slice(0, 500), network,
      ledger: await ledger().catch(() => null), source: await site().catch(() => null),
      probe: await probe().catch(() => null), storage: await state().catch(() => null),
      screenshot: await native.shot(panel || web.session, 'failure').catch(() => null)});
    throw error;
  } finally {
    const failures = [];
    const cleanup = async (stage, action) => {
      try { await action(); }
      catch (error) { failures.push({stage, reason: String(error.message).slice(0, 320)}); }
    };
    if (paused) await cleanup('restore ACK transport', removePause);
    if (panel || failed) await cleanup('close owned panel', async () => {
      if (await panels()) {
        await call(catalog.session, async windowId => { await chrome.sidePanel.close({windowId}); }, windowId);
        await until(async () => await panels() === 0, 'close owned panel during cleanup', 3000);
      }
    });
    await cleanup('detach worker monitor', monitor.close);
    await record('interruption-cleanup', {failures, pauseRemoved: !paused});
    if (!failed) assert.deepEqual(failures, []);
  }
}
