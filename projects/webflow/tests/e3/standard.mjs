// From the repo root: node projects/webflow/tests/e3/standard.mjs [--preflight] [<candidate>/dist/production]
import assert from 'node:assert/strict';
import {access, mkdir, mkdtemp, readFile, realpath, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {packageFingerprint} from '../../../../scripts/verify-package.mjs';
import {WEB_TASK_PROTOCOL} from '../../../../src/page-events/web-task-contract.js';
import {sidebarToolPackageHash, verifySidebarToolPackageWithHash} from '../../../../src/ui/sidebar-tools/package.js';
import {LAUNCHER, launchChrome} from '../../../../tests/framework/k5-sdk-native-launcher.mjs';
import {until} from '../../../../tests/native/dynamic-app-r14-helper.mjs';
import {draftUrl, nativeSession} from './native.mjs';
import {installed} from './observations.mjs';
import {binary, output, root} from './preflight.mjs';

const defaultSnapshot = path.join(root, 'artifacts/webflow-e3-20261225/candidate');
const candidate = path.join(defaultSnapshot, 'dist/production');
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const args = process.argv.slice(2);
  const inspectOnly = args[0] === '--preflight';
  if (inspectOnly) args.shift();
  assert.ok(args.length <= 1 && !args[0]?.startsWith('-'), 'expected [--preflight] [<candidate>/dist/production]');
  const info = await preflight(args[0] ?? candidate);
  if (inspectOnly) console.log(JSON.stringify(info, null, 2));
  else await run(info);
}

async function preflight(input) {
  assert.equal(process.cwd(), root, 'run from the repository root');
  const extension = await realpath(input);
  const snapshot = path.resolve(extension, '../..');
  assert.equal(extension, path.join(snapshot, 'dist/production'));
  assert.equal(path.dirname(snapshot), path.dirname(defaultSnapshot));
  assert.match(path.basename(snapshot), /^(candidate|rebuild-[a-zA-Z0-9]{8})$/);
  await Promise.all([access(binary), access(LAUNCHER)]);
  const json = async file => JSON.parse(await readFile(file, 'utf8'));
  const evidence = path.join(snapshot, 'docs/framework/evidence/wxt/builds');
  const receipt = await json(path.join(evidence, 'build-production.json'));
  const latest = await json(path.join(evidence, 'build-production-latest.json'));
  assert.equal(await realpath(receipt.cwd), snapshot);
  assert.equal(receipt.mode, 'production');
  assert.ok(receipt.attemptId && latest.attemptId === receipt.attemptId);
  for (const item of [receipt, receipt.report, latest]) assert.equal(item.status, 'passed');
  assert.deepEqual(receipt.sourceDriftDuringBuild, []);
  const edition = await json(path.join(extension, 'framework/browser-edition.json'));
  assert.equal(edition.edition, 'standard');
  assert.equal(receipt.report.edition, edition.edition);
  const {packageHash, files} = await packageFingerprint(extension);
  assert.equal(packageHash, receipt.report.packageHash);
  assert.equal(packageHash, latest.packageHash);
  const names = ['manifest.json', 'framework/browser-edition.json', 'sw.js', 'sidepanel.html', 'ui/tool-shell.js', 'ui/sidebar-tool-host.js'];
  const hashes = Object.fromEntries(names.map(name => [name, files.find(f => f.path === name).sha256]));
  const webflow = await verifySidebarToolPackageWithHash(await json(path.join(extension, 'official-tools/webflow/webflow.opendesk-tool.json')));
  assert.equal(webflow.tool.id, 'webflow');
  return {extension, edition, attemptId: latest.attemptId, packageHash, hashes,
    webflow: {version: webflow.tool.version, packageHash: webflow.packageHash}};
}

// Evaluated only in the authenticated Side Panel. Never return a diagnostic body, even on failure.
async function probe(protocol, extensionId, windowId, url, documentId) {
  const [tab] = await chrome.tabs.query({active: true, windowId});
  const frame = await chrome.webNavigation.getFrame({tabId: tab.id, frameId: 0});
  if (tab.url !== url || frame?.url !== url || !frame.documentId || frame.documentLifecycle !== 'active')
    throw Error('offline source is not active');
  const source = {tabId: tab.id, documentId: frame.documentId, url};
  async function checkPanel() {
    const rows = await chrome.runtime.getContexts({contextTypes: ['SIDE_PANEL']});
    const panel = rows[0];
    if (chrome.runtime.id !== extensionId || await chrome.tabs.getCurrent() || rows.length !== 1 ||
        panel.contextType !== 'SIDE_PANEL' || panel.tabId !== -1 || panel.frameId !== 0 || !documentId ||
        ![windowId, -1].includes(panel.windowId) || panel.documentUrl !== location.href ||
        location.pathname !== '/sidepanel.html' || !new URL(location.href).searchParams.get('hostInstanceId'))
      throw Error('expected a unique native Side Panel');
    if (panel.documentId !== documentId) throw Error('Side Panel document changed');
  }
  const results = [];
  await checkPanel();
  for (const message of [{protocol, kind: 'diagnostic-read', source, windowId}, {protocol, kind: 'diagnostics.export'}]) {
    const reply = await chrome.runtime.sendMessage(message);
    await checkPanel();
    const code = reply?.error?.code;
    results.push({kind: message.kind, rejected: reply?.ok === false,
      code: typeof code === 'string' && /^E_[A-Z0-9_]{1,80}$/.test(code) ? code : null,
      errorOnly: Object.keys(reply ?? {}).length === 2 && Object.keys(reply.error ?? {}).length === 2 &&
        reply.error.message === '诊断功能仅在 Developer 版本可用'});
  }
  return {documentId, windowId, results};
}

function controls() {
  const ids = selector => Array.from(document.querySelectorAll(selector), node => node.id);
  const actions = document.querySelectorAll(':is(.webflow-main-tabs, [aria-label="Web Flow 运行状态"], #webflow-runtime-panel) ' +
    ':is(button,a,[role="button"],[role="tab"])');
  return {main: ids('.webflow-main-tabs [role="tab"]'), drawer: ids('#webflow-runtime-panel [role="tab"]'),
    diagnosticIds: ids('[id^="webflow-"][id*="diagnostic"]'),
    diagnosticActions: [...actions].filter(el => /诊断|diagnostic/i.test(
      [el.textContent, el.title, el.getAttribute('aria-label'), el.getAttribute('aria-controls')].join(' '))).length};
}

async function verify(native, record, url, info) {
  const {call, send, read, show, shot, network} = native;
  await native.guard();
  const browser = (await send('Browser.getVersion')).product;
  assert.match(browser, /\/154\.0\.8037\.92$/);
  const worker = await until(async () => (await native.all()).find(t => t.type === 'service_worker' && t.url.endsWith('/sw.js')), 'OpenDesk worker');
  const sw = await native.attach(worker.targetId), extensionId = new URL(worker.url).host;
  const running = await call(sw, async names => {
    const files = {};
    for (const name of names) {
      const response = await fetch(chrome.runtime.getURL(name));
      if (!response.ok) throw Error(name);
      const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
      files[name] = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
    }
    return {extensionId: chrome.runtime.id, version: chrome.runtime.getManifest().version, files};
  }, Object.keys(info.hashes));
  assert.equal(running.extensionId, extensionId);
  assert.deepEqual(running.files, info.hashes);
  await record('loaded', {browser, ...running});
  const web = await native.create(url);
  await until(() => read(web.session, 'document.readyState === "complete" && !!window.localAudit'), 'local A');
  assert.equal(network.source, 1);
  const {tool, id, version, generation, enabled} = await until(async () =>
    (await call(sw, installed, ['webflow'], true)).tools[0], 'installed Web Flow');
  const packageHash = await sidebarToolPackageHash(tool);
  assert.ok(enabled && generation);
  assert.deepEqual({version, packageHash}, info.webflow);
  await record('installed', {id, version, generation, enabled, packageHash});

  const catalog = await native.create('chrome-extension://' + extensionId + '/sidepanel.html');
  await send('Target.activateTarget', {targetId: catalog.targetId});
  await until(() => show(catalog.session, '#catalog-open-dev-sidebar'), 'standalone catalog');
  const {windowId} = await call(catalog.session, () => chrome.tabs.getCurrent());
  const panels = () => call(sw, () => chrome.runtime.getContexts({contextTypes: ['SIDE_PANEL']}));
  assert.equal((await panels()).length, 0);
  // Native mouse gesture on the product's catalog button, excluding the tab from panel discovery.
  const panel = await native.panel(extensionId, catalog);
  await send('Emulation.setDeviceMetricsOverride', {width: 400, height: 960, deviceScaleFactor: 1, mobile: false}, panel);
  const [{documentId, contextType, tabId, frameId}] = await panels();
  await send('Target.activateTarget', {targetId: web.targetId});
  await native.open(panel, 'webflow');
  await until(() => show(panel, '#webflow-runtime-open'), 'Web Flow runtime');
  const evidence = await call(panel, probe, WEB_TASK_PROTOCOL, extensionId, windowId, url, documentId);
  await record('standard-denials', {contextType, tabId, frameId, ...evidence});
  assert.deepEqual(evidence.results, ['diagnostic-read', 'diagnostics.export'].map(kind =>
    ({kind, rejected: true, code: 'E_WEBFLOW_DEVELOPER_REQUIRED', errorOnly: true})));
  for (const name of ['overview', 'scripts', 'history', 'current-task']) {
    const drawer = name === 'current-task';
    if (drawer) await native.click(panel, '#webflow-runtime-open');
    else await native.click(panel, '#webflow-tab-' + name);
    await until(() => show(panel, drawer ? '#webflow-runtime-panel #webflow-current-task-heading' :
      '#webflow-tab-' + name + '[aria-selected="true"]'), name);
    if (!drawer) await until(() => show(panel, {overview:'#webflow-auto-risk', scripts:'#webflow-script-bindings',
      history:'#webflow-open-history'}[name]), 'loaded ' + name);
    const ui = await call(panel, controls);
    await record(name, {...ui, screenshot: await shot(panel, name)});
    assert.deepEqual(ui.main, ['webflow-tab-overview', 'webflow-tab-scripts', 'webflow-tab-history']);
    if (drawer) assert.deepEqual(ui.drawer, ['webflow-runtime-tab-task', 'webflow-runtime-tab-scope', 'webflow-runtime-tab-help']);
    assert.deepEqual(ui.diagnosticIds, []);
    assert.equal(ui.diagnosticActions, 0);
  }
  assert.equal(await read(web.session, 'window.localAudit.submits.length'), 0);
  await call(sw, windowId => chrome.sidePanel.close({windowId}), windowId);
  await until(async () => (await panels()).length === 0, 'closed Side Panel');
}

async function run(info) {
  assert.equal(await realpath(path.dirname(output)), path.dirname(output));
  await mkdir(output, {recursive: true, mode: 0o700});
  assert.equal(await realpath(output), output);
  const directory = await mkdtemp(path.join(output, 'standard-'));
  const file = path.join(directory, 'report.json');
  console.log('Standard evidence ' + file);
  const report = {status: 'RUNNING', official: 'NOT_RUN', started: new Date(), steps: []};
  const save = () => writeFile(file, JSON.stringify(report, null, 2) + '\n');
  const record = async (name, data) => {
    report.steps.push({name, time: new Date(), data: structuredClone(data)});
    await save();
  };
  const fail = (stage, error) => {
    const detail = {stage, message: String(error.message || error).slice(0, 1200)};
    report.firstFailure ??= detail;
    console.error(detail);
    process.exitCode = 1;
  };
  let launcher, native;
  try {
    await record('preflight', info);
    const url = draftUrl + 'c/' + crypto.randomUUID();
    launcher = await launchChrome({root, directory, binary, label: 'e3-standard', extension: info.extension, headed: false});
    native = await nativeSession(launcher.endpoint, url, [], record, directory);
    await verify(native, record, url, info);
  } catch (error) {
    fail(report.steps.at(-1)?.name ?? 'startup', error);
    if (error.cleanup) report.cleanup = error.cleanup;
  } finally {
    if (native) {
      report.network = native.network;
      try {
        await native.close();
        report.interceptionRemoved = true;
        const {canary, source, draft, chatPosts, failures} = native.network;
        assert.deepEqual([canary, source, draft, chatPosts, failures], [1, 1, 0, 0, 0]);
      } catch (error) { fail('offline cleanup', error); }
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
    console.log(report.status, file);
  }
}
