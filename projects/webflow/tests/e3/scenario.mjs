import assert from 'node:assert/strict';
import {sidebarToolPackageHash} from '../../../../src/ui/sidebar-tools/package.js';
import {until, sleep} from '../../../../tests/native/dynamic-app-r14-helper.mjs';
import {workerMonitor} from './interruption-worker.mjs';
import {inspectLedger, installed, readiness, watchOriginal, readCard, siteState, failT2} from './observations.mjs';
import {verifyReview, verifySlots, verifySandbox, verifyResult} from './checks.mjs';
import {draftUrl} from './native.mjs';
import {task} from './preflight.mjs';

export function intent(prompt) {
  return {protocol: 'webflow.task.intent.v2', candidateId: 'wf-' + crypto.randomUUID(), taskId: task.taskId,
    args: {prompt, send: false}, returnMode: 'none'};
}

export async function scenario(native, record, {info, packages}, url, intents, {abortT2, endpoint, inputs}) {
  const walkthrough = !!inputs && !abortT2;
  inputs ??= ['WF-E3-LOCAL-ONLY-1', 'WF-E3-LOCAL-ONLY-2'];
  const {network, call, read, click, send, all, show, press, shot} = native;
  const ids = packages.map(p => p.tool.id);
  await native.guard();
  const browser = (await send('Browser.getVersion')).product;
  assert.match(browser, /\/154\.0\.8037\.92$/);
  const worker = await until(async () => (await all()).find(t => t.type === 'service_worker' && t.url.endsWith('/sw.js')), 'OpenDesk worker');
  let sw = await native.attach(worker.targetId);
  const extensionId = new URL(worker.url).host;
  const ledger = () => call(sw, inspectLedger);
  const tools = () => call(sw, installed, ids);
  const panels = () => read(sw, 'chrome.runtime.getContexts({contextTypes:["SIDE_PANEL"]}).then(rows=>rows.length)');
  const probe = () => call(sw, readiness, url);
  const tabs = () => call(sw, async () => (await chrome.tabs.query({url: 'https://chatgpt.com/*'}))
    .map(({id, windowId, url, active}) => ({id, windowId, url, active})).sort((a, b) => a.id - b.id));
  const running = await call(sw, async names => {
    const files = {};
    for (const name of names) {
      const response = await fetch(chrome.runtime.getURL(name));
      if (!response.ok) throw Error(name);
      const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
      files[name] = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
    }
    return {version: chrome.runtime.getManifest().version, files};
  }, Object.keys(info.hashes));
  assert.deepEqual(running.files, info.hashes);
  await record('loaded', {extensionId, browser, ...running});
  const web = await native.create(url);
  const site = () => call(web.session, siteState);
  const focus = () => call(web.session, () => ({focused: document.hasFocus(), element: document.activeElement?.id,
    selection: [document.activeElement?.selectionStart, document.activeElement?.selectionEnd]}));
  await until(async () => await read(web.session, 'document.readyState === "complete" && !!window.localAudit'), 'local A');
  assert.equal(network.source, 1);
  const initial = await until(async () => {
    const current = await probe();
    return current?.permission && current.siteReady && current.observers === 1 && current.subscriptions === 1 && current;
  }, 'Web Flow active on A');
  const {tabId, documentId, windowId} = initial;
  const source = {tabId, documentId, url};
  const original = {id: tabId, windowId, url, active: true};
  const installedPackage = async (id, expected) => {
    const item = await until(async () => (await call(sw, installed, [id], true)).tools[0], 'installed ' + id);
    const {tool, ...identity} = item;
    assert.ok(item.enabled && item.generation);
    assert.equal(item.version, expected.version);
    const packageHash = await sidebarToolPackageHash(tool);
    assert.equal(packageHash, expected.packageHash);
    await record('installed', {...identity, packageHash});
    return {...identity, packageHash};
  };
  await installedPackage('webflow', info.webflow);
  const catalog = await native.create('chrome-extension://' + extensionId + '/sidepanel.html');
  const activate = targetId => send('Target.activateTarget', {targetId});
  let panel, capture = false, draft, baseline, cursor;
  const size = (session, width = 400, height = 960) => send('Emulation.setDeviceMetricsOverride',
    {width, height, deviceScaleFactor: 1, mobile: false}, session);
  if (walkthrough) await size(web.session, 450, 720);
  const openPanel = async () => {
    assert.equal(await panels(), 0);
    await activate(catalog.targetId);
    panel = await native.panel(extensionId, catalog);
    if (walkthrough) await size(panel);
    await activate(web.targetId);
    await until(async () => (await probe())?.active, 'focus A');
  };
  const closePanel = async () => {
    assert.equal(await panels(), 1);
    await call(sw, async windowId => { await chrome.sidePanel.close({windowId}); }, windowId);
    await until(async () => await panels() === 0, 'closed Side Panel');
    panel = null;
    await record('panel-closed', {count: 0});
  };
  async function counts(total, label) {
    const state = await until(async () => {
      const state = await probe();
      return state?.subscriptions === total && state.observers === Number(total > 0) && state;
    }, label + ' subscriptions ' + total, 12000);
    assert.equal(state.tabId, tabId);
    assert.equal(state.documentId, documentId);
    assert.equal(state.windowId, windowId);
    assert.ok(state.active && state.permission);
    await record(label, state);
    return [state.subscriptions, state.observers];
  }
  async function enabled(index, value) {
    await native.toggle(panel, ids[index], value);
    const saved = await until(async () => {
      const item = (await tools()).tools[index];
      return item?.enabled === value && item;
    }, 'persisted enablement ' + ids[index]);
    await record('enablement', saved);
  }
  async function noActions(name) {
    const [db, pages, audit] = await Promise.all([ledger(), tabs(), site()]);
    assert.deepEqual(pages, [original]);
    assert.deepEqual([db.runs.length, db.results.length, db.permits.length, network.draft, network.chatPosts, network.failures], [0, 0, 0, 0, 0, 0]);
    assert.ok(db.requests.every(row => !row.controllerSubmitted && !row.controllerAdmitted && !row.runId));
    assert.ok(audit.writes.length === 0 && audit.draft === '' && audit.inputs.every(i => i.trusted));
    assert.ok(audit.submits.every(s => s.trusted) && audit.submits.length <= 1);
    await record(name, {runs: 0, draftTabs: 0, draftWrites: 0, automaticSubmits: 0, network, pages});
  }
  async function submit(index, page = web) {
    assert.equal(await panels(), 0);
    const text = inputs[index];
    await click(page.session, '#prompt-textarea');
    if (!index) await send('Input.insertText', {text}, page.session);
    assert.equal((await call(page.session, siteState)).draft, text);
    await click(page.session, '#local-send');
    const state = await call(page.session, siteState);
    assert.equal(state.streaming, true);
    assert.equal(state.submits.length, index + 1);
    assert.deepEqual(state.submits[index], {trusted: true, text});
    assert.equal(state.completed, index);
    // The submission witness compares rendered text, including every line break.
    const rendered = await call(page.session, () =>
      [...document.querySelectorAll('[data-message-author-role="user"]')].at(-1)?.innerText);
    assert.equal(rendered, text, 'rendered local user message must preserve the submitted text');
    await record('local-submit', {turn: index + 1, streaming: true, panel: await panels()});
  }
  async function complete(index, owners, page = web, scope = source) {
    const before = await ledger();
    assert.equal(before.requests.length, index, 'partial reply must not admit a request');
    assert.equal((await call(page.session, siteState)).streaming, true);
    assert.equal(await panels(), 0);
    await click(page.session, '#finish');
    const state = await call(page.session, siteState);
    assert.equal(state.completed, page === web ? index + 1 : 1);
    assert.equal(state.streaming, false);
    const db = await until(async () => {
      const db = await ledger();
      return db.requests.some(r => r.candidateId === intents[index].candidateId && r.fact?.phase === 'DISCLOSABLE') && db;
    }, 'closed panel T2, turn ' + (index + 1), 24000);
    assert.equal(await panels(), 0);
    assert.equal(db.requests.length, index + 1);
    const row = verifyReview(db, intents[index], scope, owners, extensionId);
    assert.equal(db.sequence, row.fact.t2);
    assert.deepEqual(await ledger(), db, 'unchanged closed-panel readback');
    await record('T2-closed-readback', {turn: index + 1, panel: await panels(), db});
    return row;
  }
  const histories = [[], [], []];
  async function deliveries(row, replay = false) {
    const handled = [];
    for (const [i, id] of ids.entries()) {
      const expected = !replay && row.fact.recipients.some(r => r.consumerId === id) ? [row.fact.eventRef] : [];
      histories[i].push(...expected);
      const report = await native.sandbox(panel, id);
      const saved = (await tools()).tools[i];
      await record('sandbox-readback', {report, events: saved.events, replay});
      verifySandbox(report, expected, histories[i], saved.events);
      handled.push(report.audit.handled.length);
    }
    const db = await ledger();
    const slots = verifySlots(db, row, 'ACKED');
    const receipts = ids.map(id => slots.filter(s => s.id === id && s.receipt).length);
    if (!replay) assert.deepEqual(handled, receipts);
    await record('durable-acks', {eventRef: row.fact.eventRef, handled, receipts, slots, sequence: db.sequence, replay});
    return handled;
  }
  async function screen(name, selected) {
    const state = await until(() => call(panel, key => {
      const buttons = [...document.querySelectorAll('.webflow-main-tabs button')];
      const active = buttons.find(el => el.getAttribute('aria-selected') === 'true');
      if (active?.id !== 'webflow-tab-' + key || !active.offsetWidth) return null;
      return {tabs: buttons.map(el => el.innerText), active: active.innerText,
        drawer: !!document.querySelector('#webflow-runtime-panel')?.offsetHeight,
        overflow: document.documentElement.scrollWidth > innerWidth + 1, text: document.body.innerText};
    }, selected), name);
    assert.deepEqual(state.tabs, ['概览', '脚本', '记录', '诊断']);
    assert.equal(state.overflow, false);
    await record(name, {...state, screenshot: await shot(panel, name)});
    return state;
  }
  async function onboarding() {
    await native.open(panel, 'webflow');
    await click(panel, '#webflow-runtime-open');
    await until(() => show(panel, '#webflow-runtime-panel'), 'opened management');
    await until(() => read(panel, 'document.querySelector("#webflow-readiness")?.innerText.includes("已核验安装")'), 'verified installation');
    await click(panel, '[aria-label="关闭运行与授权"]');
    const home = await screen('overview', 'overview');
    assert.ok(!home.drawer && home.text.includes('消息监听') && !home.text.includes('草稿正文'));
    await click(panel, '#webflow-runtime-open');
    await click(panel, '#webflow-runtime-tab-help');
    await until(() => show(panel, '#webflow-chatgpt-copy'), 'project instructions');
    const instructions = await read(panel, 'document.querySelector("#webflow-chatgpt-instructions").value');
    for (const text of ['0.2.3', 'send=false', 'returnMode', 'opendesk-task']) assert.ok(instructions.includes(text));
    await screen('connection', 'overview');
    await press(panel, 'Escape');
    await click(panel, '#webflow-tab-scripts');
    await click(panel, '#webflow-script-bindings > summary');
    await until(() => read(panel, 'document.querySelector("#webflow-script-bindings")?.innerText.includes("已绑定")'), 'verified script binding');
    const scripts = await screen('scripts', 'scripts');
    for (const text of [task.taskId, task.version, 'send = false', 'returnMode = none']) assert.ok(scripts.text.includes(text));
    await click(panel, '#webflow-tab-overview');
  }
  async function review(row, available = true) {
    await native.open(panel, 'webflow');
    const open = walkthrough ? '#webflow-review-current' : '#webflow-runtime-open';
    if (walkthrough) {
      await until(() => show(panel, open), 'pending review shortcut');
      const pending = await screen('pending', 'overview');
      assert.ok(!pending.drawer && pending.text.includes('待批准') && !pending.text.includes('任务执行中'));
    }
    await click(panel, open);
    await click(panel, '#webflow-check-readiness');
    const card = await until(async () => {
      const current = await call(panel, readCard);
      return current?.available === available && current.values[0] === row.args.prompt && current;
    }, 'verified original card');
    assert.ok(card.text.includes(available ? '已确认可审阅' : '已入账 · 可审阅待核'));
    assert.equal(await read(panel, 'document.querySelector("#webflow-approve-draft-once").disabled'), !available);
    assert.equal(card.count, 1);
    assert.equal(card.send, false);
    for (const text of [source.url, 'Request ' + row.requestId, 'Job ' + row.jobId, task.taskId, task.version,
      'send = false · returnMode = none']) assert.ok(card.text.includes(text), 'missing card identity ' + text);
    const [prompt, args, identity] = card.values;
    assert.equal(prompt, row.args.prompt);
    assert.deepEqual(JSON.parse(args), row.args);
    const fields = JSON.parse(identity);
    assert.deepEqual(fields.source, source);
    assert.equal(fields.candidate, row.candidateId);
    assert.equal(fields.installation.version, task.version);
    assert.equal(fields.returnMode, 'none');
    await call(panel, () => document.querySelector('[aria-label="任务范围审核"]').scrollIntoView({block:'start'}));
    await record('trusted-card', {card, screenshot: await shot(panel, 'trusted-card')});
    await press(panel, 'Tab');
    assert.ok(await read(panel, 'document.querySelector("#webflow-runtime-panel").contains(document.activeElement)'));
    await press(panel, 'Escape');
    await until(() => call(panel, s => document.activeElement?.matches(s), open), 'Escape returns focus');
    await click(panel, '#webflow-runtime-open');
    await until(async () => (await call(panel, readCard))?.available === available, 'reopened card');
    try {
      for (const width of [320, 380]) {
        await send('Emulation.setDeviceMetricsOverride', {width, height: 690, deviceScaleFactor: 1, mobile: false}, panel);
        await until(() => read(panel, 'innerWidth === ' + width), width + 'px viewport');
        const summary = '[aria-label="任务范围审核"] details:first-of-type > summary';
        await call(panel, selector => document.querySelector(selector).focus(), summary);
        await press(panel, 'Enter');
        await until(() => call(panel, s => document.querySelector(s)?.parentElement.open, summary), 'keyboard opens arguments');
        await press(panel, 'Tab');
        const expanded = await call(panel, () => {
          const el = document.activeElement;
          return {name: el.getAttribute('aria-label'), args: el.textContent, overflow: document.documentElement.scrollWidth > innerWidth + 1};
        });
        assert.equal(expanded.name, '本次完整参数');
        assert.deepEqual(JSON.parse(expanded.args), row.args);
        assert.equal(expanded.overflow, false);
        if (walkthrough && width === 380) await screen('arguments', 'overview');
        await call(panel, selector => document.querySelector(selector).focus(), summary);
        await press(panel, 'Enter');
        await until(() => call(panel, s => !document.querySelector(s)?.parentElement.open, summary), 'keyboard closes arguments');
        const actions = await call(panel, () => {
          const approval = document.querySelector('#webflow-approve-draft-once');
          approval.scrollIntoView({block:'center', behavior:'instant'});
          const buttons = [...approval.parentElement.querySelectorAll('button')];
          return buttons.map(item => {
            const r = item.getBoundingClientRect();
            return {name: item.innerText, disabled: item.disabled, visible: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight};
          });
        });
        assert.ok(actions.length === 2 && actions.every(a => a.visible && a.disabled === !available));
        const narrow = await call(panel, readCard);
        assert.ok(narrow?.available === available && !narrow.overflow && narrow.values[0] === prompt && narrow.text.includes(row.requestId));
        await record('keyboard-narrow', {focusReturned: true, keyboardArgsMatched: true, width, actions, overflow: narrow.overflow, screenshot: await shot(panel, 'narrow-' + width)});
      }
    } finally { await send('Emulation.clearDeviceMetricsOverride', {}, panel); }
    if (walkthrough) {
      await size(panel);
      await call(panel, () => document.querySelector('#webflow-approve-draft-once').scrollIntoView({block:'center'}));
      await screen('approval', 'overview');
    }
    await until(async () => {
      const latest = await call(panel, readCard);
      return latest?.available === available && latest.count === 1 && latest.text.includes(row.requestId) && latest.values[0] === prompt;
    }, 'approval matches original card');
  }
  async function checkDraft(row) {
    const pages = await tabs();
    assert.equal(pages.length, 2);
    assert.deepEqual(pages.find(t => t.id === tabId), original);
    const b = pages.find(t => t.id !== tabId);
    assert.equal(b.url, draftUrl);
    assert.equal(b.windowId, windowId);
    assert.equal(b.active, false);
    const matches = (await all()).filter(t => t.type === 'page' && t.url === draftUrl);
    assert.equal(matches.length, 1);
    draft ??= await native.attach(matches[0].targetId);
    const [a, state, db] = await Promise.all([site(), call(draft, siteState), ledger()]);
    assert.equal(state.visible, 'hidden');
    assert.equal(state.draft, row.args.prompt);
    assert.deepEqual(state.inputs.map(i => i.value), [row.args.prompt]);
    assert.ok(state.writes.length <= 1 && state.writes.every(text => text === row.args.prompt));
    assert.deepEqual(state.submits, []);
    assert.equal(a.visible, 'visible');
    assert.equal(a.draft, baseline.draft);
    assert.deepEqual(a.writes, baseline.writes);
    assert.deepEqual(a.inputs, baseline.inputs);
    assert.deepEqual(a.submits, baseline.submits);
    assert.deepEqual(a.visibility, baseline.visibility);
    assert.deepEqual(a.focus, baseline.focus);
    assert.deepEqual(await focus(), cursor);
    assert.deepEqual([network.draft, network.source, network.chatPosts, network.failures], [1, 1, 0, 0]);
    verifyResult(db, row, b);
    verifySlots(db, row, 'ACKED');
    return {db, pages, a, b: state};
  }
  async function diagnostics(row) {
    await press(panel, 'Escape');
    if (walkthrough) {
      await click(panel, '#webflow-tab-history');
      await screen('history', 'history');
      await click(panel, '#webflow-open-history');
      const selector = '[data-webflow-original-records]';
      const history = await until(() => call(panel, s => {
        const records = document.querySelector(s);
        if (!records?.open) return null;
        records.scrollIntoView({block:'center', behavior:'instant'});
        return records.innerText;
      }, selector), 'original history visible');
      const [run] = (await ledger()).runs;
      for (const text of [row.requestId, run.runId, run.resultId, '已读回', '未发送', '已释放']) assert.ok(history.includes(text), text);
      await screen('history-result', 'history');
      await press(panel, 'Escape');
    }
    await click(panel, '#webflow-tab-diagnostics');
    const button = '.webflow-diagnostic-log-actions button:nth-child(3)';
    await until(() => show(panel, button), 'developer diagnostic log');
    if (walkthrough) {
      await until(() => show(panel, '.webflow-diagnostic-event > summary'), 'developer events');
      await screen('diagnostic-overview', 'diagnostics');
      await click(panel, '.webflow-diagnostic-event > summary');
      await screen('diagnostic-event', 'diagnostics');
    }
    assert.equal(await call(panel, s => document.querySelector(s).innerText.trim(), button), '输出到 Console 一次');
    await click(panel, button);
    const text = await until(() => native.outputs[0], 'diagnostic receipt');
    const receipt = JSON.parse(text);
    assert.equal(receipt.exportSchema, 'webflow.diagnostics.export.v1');
    assert.ok(receipt.events.length > 0);
    for (const value of ['chatgpt.com', 'documentId', 'sourceUrl', 'fixture-account-0001', 'WF-E3-LOCAL-ONLY',
      'credential', 'eventRef', '逐字保留', '发版安排', '小林周三', '检查退款流程', ...intents.map(i => i.candidateId)]) assert.ok(!text.includes(value), 'unredacted diagnostics');
    const fact = receipt.requests.find(r => r.requestId === row.requestId)?.reviewFact;
    await record('developer-diagnostics', {schema: receipt.exportSchema, fields: receipt.includedFields, events: receipt.events.length,
      redacted: true, fact, screenshot: await shot(panel, 'diagnostics')});
    assert.deepEqual(fact, {phase: 'DISCLOSABLE', limited: 0, deliveries: row.fact.recipients.map(({key}) => ({key, state: 'ACKED'}))});
    if (!await read(panel, 'document.querySelector("#webflow-diagnostic-chain").open'))
      await click(panel, '#webflow-diagnostic-chain > summary');
    try {
      for (const width of [320, 380]) {
        await send('Emulation.setDeviceMetricsOverride', {width, height: 690, deviceScaleFactor: 1, mobile: false}, panel);
        const layout = await until(() => call(panel, (width, keys) => {
          const element = document.querySelector('#webflow-diagnostic-chain [aria-label="审阅通知回执"]');
          if (!element || innerWidth !== width) return null;
          element.scrollIntoView({block: 'center', behavior: 'instant'});
          return {width, overflow: document.documentElement.scrollWidth > innerWidth + 1,
            keys: keys.filter(key => element.innerText.includes(key)), count: element.innerText.split('ACKED').length - 1};
        }, width, fact.deliveries.map(r => r.key)), 'visible original notification receipts');
        assert.deepEqual(layout, {width, overflow: false, keys: fact.deliveries.map(r => r.key), count: 2});
        await record('diagnostic-narrow', {...layout, screenshot: await shot(panel, 'receipts-' + width)});
      }
    } finally { await send('Emulation.clearDeviceMetricsOverride', {}, panel); }
  }
  try {
    await click(catalog.session, '[data-candidate-key="chatgpt.conversation.create@0.2.3"]');
    await until(() => show(catalog.session, '[data-candidate-key="chatgpt.conversation.create@0.2.3"][aria-pressed="true"]'), 'selected task');
    if (!(await ledger())?.tasks?.length) await click(catalog.session, '#task-install');
    const db = await until(async () => { const db = await ledger(); return db?.tasks.length && db; }, 'installed task 0.2.3');
    assert.deepEqual(db.tasks, [task]);
    assert.equal(db.requests.length, 0);
    await record('task-installed', db.tasks);
    await openPanel();
    if (walkthrough) await onboarding();
    for (const pkg of packages) {
      await native.install(panel, pkg);
      await installedPackage(pkg.tool.id, {version: pkg.tool.version, packageHash: pkg.packageHash});
    }
    await counts(4, 'all-installed');
    await enabled(2, false);
    await counts(3, 'before-round-1');
    const originalTools = await tools();
    assert.ok(originalTools.listening && !originalTools.automatic && originalTools.grants === 0);
    assert.deepEqual(originalTools.tools.map(t => t.enabled), [true, true, false]);
    const owners = originalTools.tools.map((t, i) => ({...t, packageHash: packages[i].packageHash}));
    await closePanel();
    capture = await call(sw, watchOriginal, url);
    assert.equal(capture, true);
    await submit(0);
    await openPanel();
    await enabled(2, true);
    await counts(4, 'S3-enabled-mid-stream');
    owners[2].generation = (await tools()).tools[2].generation;
    await closePanel();
    await noActions('partial');
    if (abortT2) {
      assert.equal(await read(sw, 'globalThis.e3Capture.stop()'), true);
      capture = false;
      assert.equal(await call(sw, failT2, intents[0].candidateId), true);
      try {
        await click(web.session, '#finish');
        await until(() => read(sw, 'globalThis.e3T2Fault.hits === 1'), 'aborted T2');
      } finally {
        const restored = await read(sw, 'globalThis.e3T2Fault.remove()');
        await record('removed-T2-abort', restored);
        assert.deepEqual(restored, {hits: 1, restored: true});
      }
      const t1 = await ledger(), [row] = t1.requests;
      assert.equal(t1.requests.length, 1);
      assert.equal(row.fact.phase, 'PENDING_VERIFICATION');
      assert.equal(row.fact.t2, undefined);
      assert.equal(t1.sequence, row.fact.t1);
      verifySlots(t1, row, 'PENDING');
      assert.equal(await panels(), 0);
      await record('pending-after-abort', t1);
      const monitor = await workerMonitor(endpoint, catalog, native, record);
      try { ({sw} = await monitor.restart(worker, sw, 'T1-only')); }
      finally { await monitor.close(); }
      await counts(4, 'after-T1-restart');
      assert.deepEqual(await ledger(), t1);
      await openPanel();
      for (const id of ids) {
        const sandbox = await native.sandbox(panel, id);
        verifySandbox(sandbox, [], [], (await tools()).tools.find(t => t.id === id).events);
        await record('empty-pending-inbox', sandbox);
      }
      await review(row, false);
      await noActions('pending-no-actions');
      await closePanel();
      assert.deepEqual(await ledger(), t1);
      // Keep the original pending card and its document intact. The existing
      // single-active-request rule defers further work in that document.
      const page = await native.cleanProbe();
      const fresh = await until(async () => {
        const state = await call(sw, readiness, page.url);
        return state?.siteReady && state.active && state.subscriptions === 4 && state;
      }, 'independent post-fault source');
      assert.notEqual(fresh.documentId, documentId);
      assert.equal(network.probe, 1);
      await submit(0, page);
      const recovered = await complete(1, owners, page, {tabId: fresh.tabId, documentId: fresh.documentId, url: page.url});
      await openPanel();
      assert.deepEqual(await deliveries(recovered), [1, 1, 1]);
      const after = await ledger();
      assert.deepEqual(after.requests.find(r => r.requestId === row.requestId), row);
      assert.deepEqual(verifySlots(after, row, 'PENDING'), t1.slots);
      assert.deepEqual([after.runs.length, after.permits.length, network.draft, network.chatPosts], [0, 0, 0, 0]);
      await record('clean-round-after-fault', {db: after, tools: await tools()});
      return;
    }
    const first = await complete(0, owners.slice(0, 2));
    await noActions('closed-before-open');
    const samples = await read(sw, 'globalThis.e3Capture.samples');
    assert.equal(samples.length, 1);
    const [sample] = samples;
    assert.equal(sample.documentId, documentId);
    assert.equal(sample.tabId, tabId);
    assert.equal(sample.message.candidateText, JSON.stringify(intents[0]));
    assert.ok(sample.message.attemptKey && sample.message.answerKey && sample.message.turnKey);
    assert.ok(await read(sw, 'globalThis.e3Capture.stop()'));
    capture = false;
    await record('original-observer-released', {sampleCount: 1});
    await openPanel();
    assert.deepEqual(await deliveries(first), [1, 1, 0]);
    assert.deepEqual(await deliveries(first, true), [0, 0, 0]);
    if (process.env.WEBFLOW_E3_RESTART_REVIEW === '1') {
      await closePanel();
      const previous = await ledger();
      const monitor = await workerMonitor(endpoint, catalog, native, record);
      try { ({sw} = await monitor.restart(worker, sw, 'confirmed-before-approval')); }
      finally { await monitor.close(); }
      await counts(4, 'same-document-after-restart');
      assert.deepEqual(await ledger(), previous);
      await openPanel();
    }
    await review(first);
    await noActions('before-approval');
    // Leave a real, non-empty user input in A throughout approval, B and replay.
    // The next local submission reuses that input without clearing or rewriting it.
    await click(web.session, '#prompt-textarea');
    await send('Input.insertText', {text: inputs[1]}, web.session);
    baseline = await site();
    assert.equal(baseline.draft, inputs[1]);
    assert.equal(baseline.inputs.at(-1).trusted, true);
    cursor = await focus();
    assert.ok(cursor.focused && cursor.element === 'prompt-textarea');
    await record('source-before-approval', {...baseline, cursor});
    await click(panel, '#webflow-approve-draft-once');
    await until(async () => {
      const db = await ledger();
      return db.runs.length && db.runs[0].retirementState === 'released' && db.requests[0].released;
    }, 'one completed Run, Result and release', 45000);
    const after = await checkDraft(first);
    await record('after-approval', {...after, cursor: await focus(), counts: [1, 1, 1, 0], network});
    if (walkthrough) {
      await until(() => read(panel, 'document.querySelector("#webflow-runtime-panel").innerText.includes("已释放")'), 'released original');
      const result = await screen('released', 'overview');
      assert.match(result.text, /B 草稿已准备/);
      assert.doesNotMatch(result.text, /任务执行中|取消原请求|停止…/);
    }
    const outcome = await native.retry(web.targetId, extensionId, sample.message);
    await record('original-retry', {outcome, changed: ['attemptKey']});
    await sleep(1250);
    assert.deepEqual(await checkDraft(first), after);
    assert.deepEqual(outcome, {ok: false, code: 'E_BRIDGE_REPLAY'});
    await diagnostics(first);
    assert.deepEqual(await deliveries(first, true), [0, 0, 0]);
    assert.deepEqual((await ledger()), after.db);
    await record('retry-no-effects', {newRequests: 0, receipts: 0, handlers: 0, runs: 0, tabs: 0, writes: 0, submissions: 0});
    await native.tools(panel);
    await closePanel();
    await counts(4, 'before-round-2');
    await submit(1);
    const second = await complete(1, owners);
    assert.notEqual(first.fact.eventRef, second.fact.eventRef);
    await openPanel();
    assert.deepEqual(await deliveries(second), [1, 1, 1]);
    const finished = await ledger();
    verifySlots(finished, first, 'ACKED');
    assert.deepEqual(finished.runs, after.db.runs);
    assert.deepEqual(finished.permits, after.db.permits);
    assert.deepEqual(finished.results, after.db.results);
    assert.deepEqual(await tabs(), after.pages);
    assert.deepEqual(await call(draft, siteState), after.b);
    const finalA = await site();
    assert.equal(finalA.submits.length, 2);
    assert.deepEqual(finalA.writes, []);
    assert.equal(finalA.draft, '');
    await record('second-turn-unapproved', {db: finished, histories, network});
    await enabled(2, false);
    await native.open(panel, 'webflow');
    // The label renders before the asynchronous persisted setting enables its input.
    await click(panel, '#webflow-runtime-open');
    await click(panel, 'label:has(#webflow-listening-enabled:enabled:checked)');
    await until(async () => !(await tools()).listening, 'Web Flow listening off');
    await press(panel, 'Escape');
    const life = [await counts(2, 'observers-only')];
    for (const index of [1, 0]) {
      await enabled(index, false);
      life.push(await counts(index, 'observers-only'));
    }
    assert.deepEqual(life, [[2, 1], [1, 1], [0, 0]]);
    for (const index of [0, 1, 2]) await enabled(index, true);
    await native.open(panel, 'webflow');
    await click(panel, '#webflow-runtime-open');
    await click(panel, 'label:has(#webflow-listening-enabled:enabled:not(:checked))');
    await counts(4, 'restored');
    const restored = await tools();
    assert.ok(restored.listening && restored.tools.every(t => t.enabled));
    assert.deepEqual(restored.tools.map(t => t.events), histories);
    const preserved = await ledger();
    assert.deepEqual(preserved.slots, finished.slots);
    assert.deepEqual(preserved.indexes, finished.indexes);
    assert.deepEqual([network.source, network.draft, network.chatPosts, network.failures], [1, 1, 0, 0]);
    await record('lifecycle', {life, restored, slotsPreserved: true});
    await closePanel();
  } catch (error) {
    await record('failure-state', {db: await ledger().catch(() => null), readiness: await probe().catch(() => null),
      tools: await tools().catch(() => null), network, pages: await tabs().catch(() => null),
      source: await site().catch(() => null), panel: await panels().catch(() => null),
      screenshot: await shot(panel || web.session, 'failure').catch(() => null),
      visible: await read(panel || web.session, 'document.body.innerText.slice(0,1800)').catch(() => null)});
    throw error;
  } finally {
    if (capture) await record('original-observer-cleanup', {removed: await read(sw, 'globalThis.e3Capture?.stop()').catch(() => false)});
    if (panel && await panels().catch(() => 0)) await closePanel().catch(() => {});
  }
}
