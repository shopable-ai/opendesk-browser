import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, realpath, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {packageFingerprint} from '../../../scripts/verify-package.mjs';
import {launchChrome} from '../../../tests/framework/k5-sdk-native-launcher.mjs';
import {connect, evaluate} from '../../../tests/framework/sidebar-native-session.mjs';

import {boundaryFixture, runCases as runBoundaries} from './page-import-native-boundaries.mjs';
import {capturePanel, recordWindows} from './page-import-native-media.mjs';
import {manualImportFixture, runCases as runManual} from './manual-import-regression-native.mjs';
import {runCases as runLifecycle} from './page-import-native-lifecycle.mjs';
import {interruptionFixtures, runCases as runInterruptions} from './page-import-native-interruptions.mjs';
import {startAbFixture} from './page-import-ab-fixture.mjs';
import {runAbMatrix} from './page-import-ab-native.mjs';

const matrix = (process.env.OPENDESK_COOKIE_NATIVE_MATRIX || '').split(',');
const fixtureOnly = matrix.includes('fixture');
const directOnly = matrix.includes('direct');
const useStaticFixture = fixtureOnly || directOnly || matrix.includes('static');
const selected = name => matrix.includes('all') || matrix.includes(name);
const mediaDirectory = process.env.OPENDESK_COOKIE_NATIVE_MEDIA;
const supplementalFixtures = interruptionFixtures;
const usage = 'Usage: node projects/cookie-editor/tests/page-import-native.mjs <compiled-extension> --source-cid <candidate-cid>';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const cftVersion = '155.0.8059.39';
const binaryPath = path.join(root, 'tests/.cache/m5-browsers', cftVersion,
  'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const protocol = 'opendesk.cookie-import.v1';
const discoverEvent = 'opendesk.cookie-import.discover.v1';
const receiverEvent = 'opendesk.cookie-import.receiver.v1';
const readyEvent = 'opendesk.cookie-import.ready.v1';
const statusEvent = 'opendesk.cookie-import.status.v1';
const host = '127.0.0.1';
const prefix = 'od_page_import_';
const trigger = '#import-cookies';
const confirm = '#sidebar-tool-action-continue';
const cancel = '#sidebar-tool-action-cancel';
const title = '导入本页 Cookie';
const consentAllow = '#sidebar-tool-cookie-consent-allow';
const grantRequired = '请先在 Cookie Editor 中完成 Cookie 写入授权，再从网页重新发起导入。';
const installedKey = 'opendesk.sidebar-tools.installed.v1';
const grantsKey = 'opendesk.browser.context-menu-grants.v1';
const row = (name, value, fields = {}) => ({name: prefix + name, value, hostOnly: true, path: '/', ...fields});
const seed = [row('existing', 'synthetic-original'), row('protected', 'synthetic-protected', {httpOnly: true})];
const fresh = row('success', 'synthetic-new');
const inputs = {
  '/success': [fresh, row('existing', 'synthetic-conflict'), row('protected', 'synthetic-replacement')],
  '/no-grant': [row('no_grant', 'synthetic-denied')],
  '/cancel': [row('cancel', 'synthetic-cancel')],
  '/stale': [row('stale', 'synthetic-stale')],
  '/outside': [row('outside_companion', 'synthetic-atomic'), row('outside', 'synthetic-outside', {domain: 'example.invalid'})],
  '/frame': [row('frame', 'synthetic-frame')],
  '/window-a': [row('window_a', 'synthetic-window-a')],
  '/window-b': [row('window_b', 'synthetic-window-b'), row('window_b_extra', 'synthetic-window-b-extra')]
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function fixture(request, response) {
  const {pathname} = new URL(request.url, 'http://' + host);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (pathname === '/seed') {
    response.setHeader('Set-Cookie', seed.map(cookie => cookie.name + '=' + cookie.value +
      '; Path=/; SameSite=Lax' + (cookie.httpOnly ? '; HttpOnly' : '')));
  }
  const boundary = boundaryFixture(pathname);
  const rows = inputs[pathname] ?? supplementalFixtures[pathname];
  const marked = boundary?.marked ?? (Boolean(rows) || pathname === '/malformed');
  const label = pathname === '/window-a' ? 'OpenDesk v1 Window A' :
    pathname === '/window-b' ? 'OpenDesk v1 Window B' : 'Cookie Editor native fixture';
  const body = pathname === '/iframe' ? '<iframe id="source-frame" src="/frame" width="440" height="200"></iframe>' :
    (marked || boundary) ? '<button id="import-cookies" type="button" data-opendesk-cookie-import="cookies">导入本页 Cookie</button> <output id="page-status" aria-live="polite"></output>' +
      '<script id="cookies" type="application/json">' +
      (boundary?.json ?? (pathname === '/malformed' ? '[{"name":' : JSON.stringify(rows))) + '</script>' +
      '<p><a id="navigate-away" href="/away">Navigate away</a> ' +
      '<a id="navigate-hash" href="#changed">Change fragment</a></p>' : '';
  response.end('<!doctype html><meta charset="utf-8"><title>' + label + '</title>' +
    (marked ? '<meta name="opendesk" content="' + protocol + '">' : '') +
    '<style>body{font:18px system-ui;margin:24px}button{font:inherit;padding:10px}iframe{border:0}</style>' +
    '<h1>' + label + '</h1>' + body + '<script>' +
    'window.fixtureClicks=[];window.fixtureStatuses=[];window.fixtureReceivers=[];' +
    'addEventListener("click",e=>{if(e.target.id==="import-cookies")fixtureClicks.push(e.isTrusted)});' +
    'addEventListener(' + JSON.stringify(statusEvent) + ',e=>{fixtureStatuses.push(e.detail);if(e.detail==="opened")document.querySelector("#page-status").textContent="请在 OpenDesk 侧栏查看";});' +
    'addEventListener(' + JSON.stringify(receiverEvent) + ',e=>fixtureReceivers.push(e.detail));' +
    '</script>');
}

async function run(candidate, sourceCid) {
  const extension = await realpath(candidate);
  const dev = await realpath(path.join(root, 'dist/development')).catch(() => path.join(root, 'dist/development'));
  assert(extension !== dev && !extension.startsWith(dev + path.sep), 'Pass a separate compiled candidate directory');
  const binary = await realpath(binaryPath);
  const manifest = JSON.parse(await readFile(path.join(extension, 'manifest.json')));
  assert.equal(manifest.manifest_version, 3);
  const catalog = JSON.parse(await readFile(path.join(extension, 'official-tools/catalog.json')));
  const release = catalog.apps.find(app => app.toolId === 'cookie-editor');
  assert(release, 'Candidate catalog contains Cookie Editor');
  const toolBytes = await readFile(path.join(extension, release.packagePath));
  assert.equal(sha(toolBytes), release.sha256, 'Catalog and bundled Cookie Editor package agree');
  const bundledTool = JSON.parse(toolBytes);
  const before = await packageFingerprint(extension);
  if (mediaDirectory) await mkdir(mediaDirectory, {recursive: true});
  const directory = await mkdtemp(path.join(os.tmpdir(), 'opendesk-cookie-page-import-'));
  const reportPath = path.join(directory, 'report.json');
  const report = {
    sourceCid,
    checkoutHead: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(),
    driverSha256: sha(await readFile(fileURLToPath(import.meta.url))),
    extension: {path: extension, version: manifest.version, packageHash: before.packageHash, hashRecipe: before.hashRecipe},
    cookieEditor: {version: release.version, sha256: release.sha256},
    browser: {binary, sha256: sha(await readFile(binary)), pinnedVersion: cftVersion},
    driverModules: Object.fromEntries(await Promise.all(['page-import-native-boundaries', 'page-import-native-media',
      'page-import-native-lifecycle', 'page-import-native-interruptions', 'manual-import-regression-native'].map(async name => [name,
      sha(await readFile(new URL('./' + name + '.mjs', import.meta.url)))]))),
    cases: [], supplemental: [], complete: false
  };
  const save = () => writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
  let results = report.cases;
  const stage = async (name, verify) => {
    report.stage = name;
    await save();
    const evidence = await verify();
    results.push({name, status: 'PASS', ...evidence});
    await save();
    console.log('PASS ' + name);
  };
  const staticPath = '/cookie-import/';
  const staticFixture = await readFile(new URL('./fixtures/cookie-import/index.html', import.meta.url));
  const server = createServer((request, response) => {
    if (request.url !== staticPath) return fixture(request, response);
    response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'});
    response.end(staticFixture);
  });
  let launched, client, worker, side, page, origin, panelPath, abFixture;
  let interrupted;
  const onInterrupt = signal => { interrupted = signal; client?.close(); };
  const checkInterrupted = () => { if (interrupted) throw Error('Interrupted by ' + interrupted); };
  const sessions = new Map();
  const startupErrors = [];
  const observedPanelTargets = new Set();
  let observedTopFrame;
  let pageNavigations = 0;
  let pageDialogs = 0;
  const targets = async () => (await client.send('Target.getTargets')).targetInfos;
  const read = (session, expression) => evaluate(client, expression, session);
  const pageRead = expression => read(page, expression);
  const sideRead = expression => read(side, expression);
  async function until(readState, label, timeout = 15000) {
    const deadline = Date.now() + timeout;
    do {
      checkInterrupted();
      const result = await readState();
      if (result) return result;
      await delay(100);
    } while (Date.now() < deadline);
    throw Error('Timed out waiting for ' + label);
  }
  async function attach(targetId) {
    if (!sessions.has(targetId)) {
      const {sessionId} = await client.send('Target.attachToTarget', {targetId, flatten: true});
      sessions.set(targetId, sessionId);
    }
    return sessions.get(targetId);
  }
  async function load(route) {
    const url = new URL(route, origin).href;
    const result = await client.send('Page.navigate', {url}, page);
    assert(!result.errorText, 'Fixture navigation succeeded');
    await until(() => pageRead('document.readyState === "complete" && location.href === ' + JSON.stringify(url)), route);
  }
  async function waitForImportReady() {
    await until(() => pageRead('(() => {if(window.fixtureRouteReady)return true;' +
      'if(!window.fixtureWatchingRoute){window.fixtureWatchingRoute=true;' +
      'addEventListener(' + JSON.stringify(readyEvent) + ',()=>{window.fixtureRouteReady=true;},{once:true});}' +
      'dispatchEvent(new CustomEvent(' + JSON.stringify(discoverEvent) + '));return window.fixtureRouteReady===true;})()'),
    'marked fixture routing is ready');
  }
  async function click(session, selector, inFrame = false) {
    if (useStaticFixture && session === page && (selector.startsWith('[data-opendesk-cookie-import=') ||
        selector === '#import-panel' || selector === '#import-direct'))
      await waitForImportReady();
    const point = await until(() => read(session, '(() => {' +
      'const frame = ' + (inFrame ? 'document.querySelector("#source-frame")' : 'null') + ';' +
      'const doc = frame ? frame.contentDocument : document;' +
      'const node = doc?.querySelector(' + JSON.stringify(selector) + ');' +
      'if (!node || node.disabled) return null;' +
      'const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;' +
      'if (!r.width || !r.height || !node.contains(doc.elementFromPoint(x,y))) return null;' +
      'const f = frame?.getBoundingClientRect();' +
      'return {x:x+(f?.x ?? 0)+(frame?.clientLeft ?? 0), y:y+(f?.y ?? 0)+(frame?.clientTop ?? 0)};' +
      '})()'), 'clickable ' + selector);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await client.send('Input.dispatchMouseEvent', {type, ...point,
        button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1}, session);
    }
  }
  async function press(session, key) {
    const windowsVirtualKeyCode = {Tab: 9, Enter: 13, Escape: 27}[key];
    for (const type of ['keyDown', 'keyUp']) {
      await client.send('Input.dispatchKeyEvent', {type, key, code: key, windowsVirtualKeyCode,
        ...(key === 'Enter' && type === 'keyDown' ? {text: '\r'} : {})}, session);
    }
  }
  async function keyboardTrigger() {
    for (let count = 0; count < 12; count++) {
      await press(page, 'Tab');
      if (await pageRead('document.activeElement?.id === "import-cookies"')) {
        await press(page, 'Enter');
        return count + 1;
      }
    }
    throw Error('Tab could not focus the webpage import button');
  }
  async function nativePanels() {
    return read(worker, 'chrome.runtime.getContexts({contextTypes:["SIDE_PANEL"]})');
  }
  async function openSide(windowId, route, activate = () => click(page, trigger)) {
    const beforePanels = new Set((await nativePanels()).map(item => item.documentId));
    await load(route);
    await focusSource(windowId);
    await waitForImportReady();
    const tabPresses = await activate();
    await until(() => pageRead('(window.fixtureStatuses ?? window.abStatuses)?.includes("opened")'), 'page relay acknowledged native open');
    report.routeAfterOpen = await nativeRoute(windowId);
    const selected = await until(async () => {
      const panels = await nativePanels();
      const candidates = (await targets()).filter(item => item.url.startsWith('chrome-extension://' + report.extension.id + '/') &&
        new URL(item.url).pathname === panelPath && !sessions.has(item.targetId));
      report.panelObservation = {
        contexts: panels.map(item => ({type: item.contextType, windowId: item.windowId,
          frameId: item.frameId, incognito: item.incognito, lifecycle: item.documentLifecycle,
          documentIdSha256: item.documentId ? sha(item.documentId) : null,
          path: item.documentUrl ? new URL(item.documentUrl).pathname : null})),
        newCandidateTargetTypes: candidates.map(item => item.type)
      };
      for (const target of candidates) {
        const context = panels.find(item => item.documentUrl === target.url && !beforePanels.has(item.documentId));
        if (context) return {target, context};
      }
    }, 'new native SIDE_PANEL target');
    side = await attach(selected.target.targetId);
    await client.send('Runtime.enable', {}, side);
    const context = await until(async () => {
      const url = await sideRead('location.href');
      if (!new URL(url).searchParams.has('hostInstanceId')) return null;
      return (await nativePanels()).find(row => row.documentUrl === url && !beforePanels.has(row.documentId));
    }, 'canonical native SIDE_PANEL document');
    const panelWindow = context.windowId >= 0 ? context.windowId :
      await sideRead('chrome.windows.getCurrent().then(w=>w.id)');
    assert.equal(panelWindow, windowId, 'Native panel belongs to the source window');
    report.panelBinding = {contextType: context.contextType, documentPath: panelPath,
      documentIdSha256: sha(context.documentId), nativeContextWindowId: context.windowId,
      sourceWindowId: windowId, panelWindowId: panelWindow, sourceWindowMatched: true};
    return {...report.panelBinding, tabPresses};
  }
  async function nativeRoute(windowId) {
    return read(worker, '(async()=>{const key="opendesk.sidebar.tool-intent.v1."+' + windowId +
      ';const [keys,values,w]=await Promise.all([chrome.storage.session.getKeys(),chrome.storage.session.get(key),chrome.windows.get(' + windowId + ')]);' +
      'const routeKeys=keys.filter(k=>k.startsWith("opendesk.sidebar.tool-intent.v1."));' +
      'const route=values[key];if(!route)return {pending:false,focused:w.focused,routeKeys};' +
      'const [tab,frame]=await Promise.all([chrome.tabs.get(route.tabId),chrome.webNavigation.getFrame({tabId:route.tabId,frameId:0})]);' +
      'return {pending:true,focused:w.focused,routeKeys,entry:route.entry,toolId:route.toolId,locatorWindowId:route.windowId,' +
      'documentIdPresent:typeof route.documentId==="string",urlDigest:route.urlDigest,active:tab.active,normalProfile:!tab.incognito,' +
      'sameWindow:tab.windowId===route.windowId,sameDocument:frame?.documentId===route.documentId,' +
      'sameUrl:frame?.url===tab.url,lifecycle:frame?.documentLifecycle,topFrame:frame?.parentFrameId===-1};})()');
  }
  async function windowFor(targetId) {
    const url = await read(await attach(targetId), 'location.href');
    const tab = await until(async () => {
      const current = await read(worker, 'chrome.tabs.query({active:true,lastFocusedWindow:true}).then(t=>t[0])');
      return current?.url === url && current;
    }, 'active fixture tab in focused window');
    return tab.windowId;
  }
  const visible = selector => 'Boolean(document.querySelector(' + JSON.stringify(selector) + ')?.getClientRects().length)';
  const cookieConsent = () => sideRead(visible(consentAllow) +
    ' && document.querySelector("#sidebar-tool-cookie-consent-title")?.textContent.trim()==="Cookie 管理授权"');
  const review = () => sideRead('(() => {const b=document.querySelector(' + JSON.stringify(confirm) +
    ');return Boolean(b?.getClientRects().length && b.textContent.trim()==="确认导入" && b.closest(".od-confirm-dialog")?.innerText.includes(' + JSON.stringify(title) + '));})()');
  const notice = text => sideRead('[...document.querySelectorAll("#sidebar-tool-status,.sidebar-tool-toast-message")].some(n=>n.getClientRects().length && n.textContent.includes(' + JSON.stringify(text) + '))');
  const syntheticCookies = () => read(worker, 'chrome.cookies.getAll({}).then(rows=>rows.filter(c=>c.name.startsWith(' + JSON.stringify(prefix) + ')))');
  const observeCookies = async () => (await client.send('Storage.getCookies')).cookies
    .filter(cookie => ['127.0.0.1', 'localhost', '.localhost', '.127.0.0.1'].includes(cookie.domain))
    .sort((a, b) => (a.domain + a.name + a.path).localeCompare(b.domain + b.name + b.path));
  const capture = name => capturePanel({client, session: side, directory: mediaDirectory, name});
  const cookieReadback = async expected => {
    const actual = await syntheticCookies();
    assert.equal(actual.length, expected.length, 'Exact synthetic cookie count');
    for (const cookie of expected) {
      const match = actual.filter(item => item.name === cookie.name);
      assert.equal(match.length, 1, 'Unique native cookie identity for ' + cookie.name);
      const [found] = match;
      assert(found.value === cookie.value, 'Native value matches for ' + cookie.name);
      assert(found.domain === host && found.hostOnly === true && found.path === '/' &&
        found.httpOnly === (cookie.httpOnly === true) && found.partitionKey === undefined,
        'Exact unpartitioned host-only attributes for ' + cookie.name);
    }
    return {cookieCount: actual.length, exactValuesMatched: true, exactHostOnly: true};
  };
  const grant = () => sideRead('chrome.storage.local.get(' + JSON.stringify(grantsKey) +
    ').then(v=>{const g=v[' + JSON.stringify(grantsKey) + ']?.["cookie-editor"];' +
    'return g?.cookieAllSites?.write===true||g?.cookieSites?.[' + JSON.stringify(origin) + ']?.write===true;})');
  // Negative event delivery is asynchronous. Recheck both the UI and native jar
  // throughout the observation window after verifying the fixture input landed.
  async function noPreview(expected, checkSurface) {
    const end = Date.now() + 1200;
    do {
      await checkSurface();
      await cookieReadback(expected);
      await delay(75);
    } while (Date.now() < end);
  }
  async function freshSourceWindow(away = origin + '/away') {
    const target = await client.send('Target.createTarget', {url: away, newWindow: true});
    await client.send('Target.activateTarget', target);
    page = await attach(target.targetId);
    await until(() => pageRead('document.readyState === "complete" && location.pathname === "/away"'), 'new source window');
    return windowFor(target.targetId);
  }
  async function focusSource(windowId) {
    await client.send('Page.bringToFront', {}, page);
    await until(() => read(worker, 'chrome.windows.get(' + windowId + ').then(w=>w.focused)'), 'native source window focus');
  }
  async function requestReview(route, activate) {
    const panel = await openSide(await freshSourceWindow(), route, activate);
    await until(review, title + ' for ' + route);
    assert.deepEqual(await pageRead('fixtureClicks'), [true], 'Source click was trusted');
    return panel;
  }

  async function runAccess({expected}) {
    await stage('P0-03 mouse and keyboard cancellation preserve focus and allow a new preview', async () => {
      const before = await observeCookies();
      const track = [];
      for (const mode of ['Escape', 'mouse']) {
        const {sourceWindowId} = await requestReview('/cancel', mode === 'Escape' ? keyboardTrigger : undefined);
        const panel = side;
        await until(() => sideRead('document.activeElement?.id === "sidebar-tool-action-cancel"'), 'initial Cancel focus');
        assert.deepEqual(await observeCookies(), before, 'No write before cancellation');
        if (mode === 'Escape') await press(side, 'Escape');
        else await click(side, cancel);
        await until(async () => !await review(), mode + ' dismisses the preview');
        const focusAfter = await sideRead('({id:document.activeElement?.id,tag:document.activeElement?.tagName,visible:Boolean(document.activeElement?.getClientRects().length),insideReview:Boolean(document.activeElement?.closest(".od-confirm-dialog"))})');
        assert(focusAfter.visible && !focusAfter.insideReview, 'Focus is outside the dismissed confirmation');
        assert.deepEqual(await observeCookies(), before, 'Dismissal leaves the entire jar unchanged');
        await focusSource(sourceWindowId);
        await click(page, trigger);
        await until(review, 'fresh review after cancellation');
        await until(() => sideRead('document.activeElement?.id === "sidebar-tool-action-cancel"'), 'fresh Cancel focus');
        assert.equal(side, panel);
        assert.deepEqual(await pageRead('fixtureClicks'), [true, true]);
        await click(side, cancel);
        await until(async () => !await review(), 'fresh preview dismissed');
        track.push({mode, focusAfter, sourceWindowId, reopenedOnSecondTrustedClick: true});
      }
      const after = await observeCookies();
      assert.deepEqual(after, before);
      await cookieReadback(expected);
      return {track, before, after};
    });
    await stage('P0-02 native profile with read-only and current-site grants', async () => {
      const before = await observeCookies();
      const original = await read(worker, 'chrome.storage.local.get(' + JSON.stringify(grantsKey) + ').then(v=>v[' + JSON.stringify(grantsKey) + '])');
      const app = original?.['cookie-editor'];
      const wide = app?.cookieAllSites;
      assert(wide?.write === true && wide.storeId, 'Original UI already produced a verified all-sites grant');
      const siteGrant = {...wide, partitionKey: {topLevelSite: new URL(origin).protocol + '//' + host, hasCrossSiteAncestor: false}};
      const install = async record => {
        const current = {...app, cookieSites: {...app.cookieSites, [origin]: record}};
        delete current.cookieAllSites;
        return read(worker, 'chrome.storage.local.set(' + JSON.stringify({[grantsKey]: {...original, 'cookie-editor': current}}) + ')');
      };
      try {
        await install({...siteGrant, write: false, clear: false});
        const windowId = await freshSourceWindow();
        await openSide(windowId, '/no-grant');
        await until(() => notice(grantRequired), 'read-only authorization guidance');
        assert.equal(await grant(), false);
        assert.equal(await review(), false);
        assert.deepEqual(await observeCookies(), before);
        await install(siteGrant);
        await until(grant, 'current-site write grant rendered');
        await noPreview(expected, async () => assert.equal(await review(), false));
        await focusSource(windowId);
        await click(page, trigger);
        await until(review, 'current-site grant supports a new native review');
        await click(side, cancel);
        await until(async () => !await review(), 'current-site review cancelled');
        assert.deepEqual(await pageRead('fixtureClicks'), [true, true]);
      } finally {
        await read(worker, 'chrome.storage.local.set(' + JSON.stringify({[grantsKey]: original}) + ')');
      }
      const after = await observeCookies();
      assert.deepEqual(after, before);
      return {fixtureInjection: 'simulates existing read-only and current-site grant records using the originally consented store; native Chrome permission unchanged',
        readOnlyBlocked: true, siteGrantAdmittedAfterNewClick: true, before, after};
    });
  }

  async function runFocus(helpers, pid) {
    const alternate = origin.replace('127.0.0.1', 'localhost');
    const windows = [
      {origin, route: '/window-a', label: 'OpenDesk v1 Window A', count: 1},
      {origin: alternate, route: '/window-b', label: 'OpenDesk v1 Window B', count: 2}
    ];
    const select = ({pageSession, panelSession}) => { page = pageSession; side = panelSession; };
    const snapshot = async context => {
      const native = await read(worker, '(async id=>{const [w,tabs,last]=await Promise.all([chrome.windows.get(id),chrome.tabs.query({windowId:id,active:true}),chrome.windows.getLastFocused({windowTypes:["normal"]})]);' +
        'const tab=tabs[0],f=await chrome.webNavigation.getFrame({tabId:tab.id,frameId:0});return {windowId:w.id,focused:w.focused,lastFocused:last.id,activeTab:tab.id,url:tab.url,documentId:f?.documentId};})(' + context.id + ')');
      const panel = await read(context.panelSession, '(async()=>({url:location.href,windowId:(await chrome.windows.getCurrent()).id}))()');
      const panelContext = (await nativePanels()).find(row => row.documentUrl === panel.url);
      assert.equal(panelContext?.documentId && sha(panelContext.documentId), context.binding.documentIdSha256, 'The same native panel document stays attached');
      if (native.focused) assert.equal(panel.windowId, context.id, 'Focused panel current window matches its source');
      return {...native, documentId: sha(native.documentId), panelDocumentId: context.binding.documentIdSha256,
        panelContextWindowId: panelContext.windowId, panelWindowId: context.binding.panelWindowId,
        queriedCurrentWindowId: panel.windowId};
    };
    const focus = async context => {
      select(context);
      await focusSource(context.id);
      await until(() => read(worker, 'chrome.windows.getLastFocused().then(w=>w.id===' + context.id + ')'), 'native last-focused window');
    };
    const submitCaption = '已核实写入 1 条，跳过已有 0 条。';
    await stage('P0-09 native A/B focus exchange retires each old preview', async () => {
      const before = await observeCookies();
      for (const context of windows) {
        const pattern = context.origin.replace(/:\d+$/, '') + '/*';
        const request = {permissions: ['cookies'], origins: [pattern]};
        assert(await read(worker, 'chrome.permissions.contains(' + JSON.stringify(request) + ')'));
        context.id = await freshSourceWindow(context.origin + '/away');
        context.pageSession = page;
        context.binding = await openSide(context.id, context.origin + context.route);
        context.panelSession = side;
        await until(review, 'open native panel for ' + context.label);
        await click(side, cancel);
        await until(async () => !await review(), 'initial preview cancelled');
        await cookieReadback(helpers.expected);
      }
      const positions = [];
      for (const [index, context] of windows.entries()) {
        const targetId = [...sessions].find(([, session]) => session === context.pageSession)[0];
        const {windowId} = await client.send('Browser.getWindowForTarget', {targetId});
        await client.send('Browser.setWindowBounds', {windowId, bounds: {windowState: 'normal'}});
        await client.send('Browser.setWindowBounds', {windowId, bounds: {left: 20 + 860 * index, top: 60, width: 850, height: 790}});
        positions.push(await client.send('Browser.getWindowBounds', {windowId}));
      }
      const observations = [];
      async function show(context, mark, event) {
        await focus(context);
        const previousCount = await pageRead('fixtureStatuses.length');
        await click(page, trigger);
        await until(() => pageRead('fixtureStatuses.length>' + previousCount + ' && fixtureStatuses.at(-1)==="opened"'), 'new click acknowledged for ' + context.label);
        await until(review, 'new review for ' + context.label);
        const dialog = await sideRead('document.querySelector(".od-confirm-dialog").innerText');
        assert(dialog.includes(context.origin + ' 提供了 ' + context.count + ' 条 Cookie'));
        const source = await snapshot(context);
        assert.equal(source.focused, true, 'Source still focused after preview');
        assert.equal(source.lastFocused, context.id, 'Last-focused native window matches source');
        observations.push({event, source, dialog});
        mark(event);
      }
      await recordWindows({pid, labels: windows.map(w => w.label), directory: mediaDirectory, run: async mark => {
        const hold = () => delay(mediaDirectory ? 850 : 0);
        const [a, b] = windows;
        await show(a, mark, 'A 原生侧栏显示一条');
        await hold();
        await focus(b);
        mark('A → B');
        await hold();
        assert.equal(await review(), false, 'B does not display A’s preview');
        await until(async () => !await read(a.panelSession, 'Boolean(document.querySelector("#sidebar-tool-action-continue")?.getClientRects().length)'), 'A old preview retired after B focus', 4500);
        observations.push({event: 'A→B', from: await snapshot(a), to: await snapshot(b)});
        await show(b, mark, 'B 原生侧栏显示两条');
        await hold();
        await focus(a);
        mark('B → A');
        await hold();
        assert.equal(await review(), false, 'Return to A requires a fresh click');
        await until(async () => !await read(b.panelSession, 'Boolean(document.querySelector("#sidebar-tool-action-continue")?.getClientRects().length)'), 'B old preview retired after A focus', 4500);
        observations.push({event: 'B→A', from: await snapshot(b), to: await snapshot(a)});
        assert.deepEqual(await observeCookies(), before, 'Focus changes leave both origins unchanged');
        await show(a, mark, 'A 重新发起后才确认');
        await hold();
        await click(side, confirm);
        await until(() => notice(submitCaption), 'fresh A confirmation receipt');
        mark('A 核实写入一条');
        await hold();
      }});
      const after = await observeCookies();
      const {name, value} = inputs['/window-a'][0];
      assert.deepEqual(after.filter(cookie => cookie.name !== name), before, 'B and preexisting Cookie identities unchanged');
      assert.equal(after.length, before.length + 1);
      assert(after.some(cookie => cookie.name === name && cookie.value === value && cookie.domain === host));
      return {observations, positions, before, after, receipt: submitCaption};
    });
  }

  async function checkWebBoundary(phase, preview) {
    const pageState = await pageRead('({url:location.href,statuses:fixtureStatuses,receivers:fixtureReceivers,text:document.querySelector("#page-status")?.textContent})');
    const panelUrl = await sideRead('location.href');
    const navigation = await read(worker, 'globalThis.__cookiePageImportRoutes');
    assert(navigation.some(row => row.value?.entry === 'cookie-page-import'));
    const record = {pageState, panelUrl, navigation, preview};
    assert.deepEqual(pageState.statuses, ['opened']);
    assert.equal(pageState.text, '请在 OpenDesk 侧栏查看');
    for (const value of [...seed, ...inputs['/success']].map(cookie => cookie.value)) {
      assert(!JSON.stringify(record).includes(value), 'Synthetic Cookie value stayed out of frontend routing and review');
    }
    (report.webBoundary ??= {})[phase] = record;
  }

  process.on('SIGINT', onInterrupt);
  process.on('SIGTERM', onInterrupt);
  console.log('Evidence: ' + reportPath);
  try {
    await save();
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, host, resolve);
    });
    origin = 'http://' + host + ':' + server.address().port;
    report.fixtureOrigin = origin;
    report.fixtureSha256 = sha(await fetch(origin + '/success').then(res => res.text()));
    launched = await launchChrome({root, binary, extension, headed: true, directory, label: 'cookie-page-import'});
    checkInterrupted();
    client = await connect(launched.endpoint, {onEvent(event) {
      manualImportFixture.onEvent(event);
      if (['Target.targetCreated', 'Target.targetInfoChanged'].includes(event.method)) {
        const {url, targetId} = event.params.targetInfo;
        const panelUrl = 'chrome-extension://' + report.extension.id + panelPath;
        if (panelPath && (url === panelUrl || url.startsWith(panelUrl + '?'))) observedPanelTargets.add(targetId);
      }
      if (observedTopFrame && event.sessionId === page) {
        if (event.method === 'Page.frameNavigated' && !event.params.frame.parentId ||
            event.method === 'Page.navigatedWithinDocument' && event.params.frameId === observedTopFrame) pageNavigations++;
        if (event.method === 'Page.javascriptDialogOpening') pageDialogs++;
      }
      if (event.method === 'Runtime.exceptionThrown' && startupErrors.length < 12) {
        const info = event.params.exceptionDetails;
        const description = info.exception?.description ?? info.text;
        startupErrors.push({session: event.sessionId, description: description.split('\n')[0].slice(0, 200),
          line: info.lineNumber + 1});
      }
      if (event.method === 'Runtime.consoleAPICalled' && startupErrors.length < 12) {
        const [label, error] = event.params.args;
        if (typeof label?.value === 'string' && /^(Sidebar targeted tool navigation|Tool tab surface unavailable)/.test(label.value)) {
          startupErrors.push({session: event.sessionId, description: label.value,
            error: error?.description?.split('\n')[0].slice(0, 160)});
        }
      }
    }});
    report.browser.version = await client.send('Browser.getVersion');
    assert(report.browser.version.product.endsWith('/' + cftVersion), 'Running browser must match pinned CFT');
    report.browser.freshProfile = launched.metadata.freshProfileObserved.previouslyPresent === false;
    const sw = await until(async () => (await targets()).find(item => item.type === 'service_worker' &&
      item.url.startsWith('chrome-extension://') && new URL(item.url).pathname === '/' + manifest.background.service_worker), 'compiled MV3 worker', 25000);
    worker = await attach(sw.targetId);
    await client.send('Runtime.enable', {}, worker);
    await until(() => read(worker, 'Boolean(globalThis.chrome?.runtime?.onMessage?.addListener)'), 'MV3 worker Chrome APIs');
    // Passive sender evidence. This listener never responds, takes a payload,
    // writes storage, or participates in the product's message handling.
    await read(worker, '(()=>{const samples=[];' +
      'globalThis.__cookiePageImportTestSenders=samples;' +
      'chrome.runtime.onMessage.addListener((message,sender)=>{' +
        'if(message?.protocol!==' + JSON.stringify(protocol) + '||!["open","panel","claim","mode","background","direct"].includes(message.action)||samples.length>=200)return;' +
      'const u=sender.url?new URL(sender.url):null;' +
      'samples.push({action:message.action,sameExtension:sender.id===chrome.runtime.id,' +
      'path:u?.pathname,queryKeys:u?[...u.searchParams.keys()]:[],' +
      'lifecycle:sender.documentLifecycle,frameId:sender.frameId,hasTab:sender.tab!==undefined,' +
      'hasDocumentId:typeof sender.documentId==="string"});});})()');
    await read(worker, '(()=>{const routes=globalThis.__cookiePageImportRoutes=[];' +
      'chrome.storage.session.onChanged.addListener(changes=>{for(const [key,{newValue}] of Object.entries(changes)){' +
      'if(key.startsWith("opendesk.sidebar.tool-intent.v1.")&&newValue?.entry==="cookie-page-import"&&routes.length<220)' +
      'routes.push({key,value:newValue});}});})()');
    report.extension.id = new URL(sw.url).hostname;
    panelPath = new URL(manifest.side_panel.default_path, sw.url).pathname;
    if (useStaticFixture && !fixtureOnly) await client.send('Target.setDiscoverTargets', {discover: true});
    const first = await client.send('Target.createTarget', {url: 'about:blank'});
    await client.send('Target.activateTarget', first);
    page = await attach(first.targetId);
    await load('/seed');
    await cookieReadback(seed);
    const firstWindow = await windowFor(first.targetId);

    await stage('marked top-level fixture discovers receiver', async () => {
      await load('/success');
      const receivers = await pageRead('dispatchEvent(new CustomEvent(' + JSON.stringify(discoverEvent) + ')); fixtureReceivers');
      assert.deepEqual(receivers, [protocol], 'Marked top-level page receives the exact discovery protocol');
      return {receivers};
    });
    await stage('synthetic click opens no native panel or preview', async () => {
      await pageRead('document.querySelector(' + JSON.stringify(trigger) + ').click()');
      assert.deepEqual(await pageRead('fixtureClicks'), [false]);
      await noPreview(seed, async () => {
        assert.deepEqual(await nativePanels(), []);
        assert.deepEqual(await pageRead('fixtureStatuses'), []);
      });
      return {trusted: false, opened: false, writes: 0};
    });
    let panel;
    let installation;
    await stage('missing write grant directs to authorization without a preview or writes', async () => {
      panel = await openSide(firstWindow, '/no-grant');
      installation = await until(async () => {
        assert.equal(await review(), false, 'Import preview requires an existing write grant');
        if (await cookieConsent()) return 'preinstalled';
        if (await notice('安装并启用 Cookie Editor')) return 'manual';
        const rejected = ['网页导入已过期', '网页已切换', '无法打开网页 Cookie 导入', '网页或工具已变化'];
        for (const reason of rejected) if (await notice(reason)) throw Error('Native import rejected: ' + reason);
      }, 'Cookie authorization dialog or missing installation notice');
      if (installation === 'manual') {
        assert.equal(await review(), false, 'Missing installation cannot open a preview');
        const app = '[data-extension-key="app:cookie-editor"][data-extension-action="main"]';
        await click(side, '#tab-tools');
        if (!await sideRead(visible(app))) {
          await click(side, '#extension-center-more');
          await click(side, '[data-ec-scope="available"]');
        }
        await click(side, app);
        const version = await until(() => sideRead('document.querySelector("#sidebar-tool-preview-version")?.innerText'), 'install review version');
        assert(version.includes(release.version), 'Review identifies bundled Cookie Editor version');
        await click(side, '#sidebar-tool-install');
        await load('/no-grant');
        await click(page, trigger);
      }
      await until(cookieConsent, 'existing Cookie authorization UI');
      await noPreview(seed, async () => assert.equal(await review(), false));
      assert.equal(await grant(), false, 'Page interaction does not mint a write grant');
      const screenshot = await capture('P0-02-missing-write-authorization');
      return {screenshot, authorizationDialogVisible: true, importPreviewVisible: false, writeGranted: false, ...await cookieReadback(seed)};
    });
    await stage('native panel uses the bundled Cookie Editor candidate', async () => {
      const installed = await until(() => sideRead('chrome.storage.local.get(' + JSON.stringify(installedKey) +
        ').then(v=>v[' + JSON.stringify(installedKey) + ']?.find(t=>t.id==="cookie-editor"))'), 'installed Cookie Editor package');
      for (const field of ['id', 'version', 'html', 'css', 'js']) {
        assert(installed[field] === bundledTool[field], 'Installed package matches bundled ' + field);
      }
      assert.equal(await grant(), false, 'Installation alone does not grant writes');
      return {...panel, installation, version: installed.version, packageMatched: true, writeGranted: false};
    });
    await stage('trusted Cookie Editor grant enables writes', async () => {
      await click(side, consentAllow);
      await until(grant, 'existing write grant');
      await noPreview(seed, async () => assert.equal(await review(), false));
      const chromePermission = await read(worker, 'chrome.permissions.getAll()');
      return {writeGranted: true, chromePermission, requiresNewWebClick: true, ...await cookieReadback(seed)};
    });

    if (useStaticFixture) {
      const policy = '#sidebar-tool-cookie-page-import-policy';
      const grantDetails = '#sidebar-tool-cookie-permissions';
      const panelImport = '#import-panel';
      const directImport = '#import-direct';
      const mixed = '[data-opendesk-cookie-import="mixed-sample"]';
      const showMoreTests = async () => {
        await click(page, 'details > summary');
        await pageRead('document.querySelector(' + JSON.stringify(mixed) + ').scrollIntoView({block:"center"})');
      };
      const authSwitch = '#sidebar-tool-cookie-site-toggle[role="switch"]';
      const toast = '[data-opendesk-page-toast="1"]';
      const hasToast = () => pageRead(visible(toast));
      const statuses = () => pageRead('fixtureStatuses');
      const panels = async () => (await nativePanels()).map(row => row.documentId).sort();
      const pageDocument = async () => (await client.send('Page.getFrameTree', {}, page)).frameTree.frame.loaderId;
      const checked = selector => sideRead('document.querySelector(' + JSON.stringify(selector) + ')?.getAttribute("aria-checked")==="true"');
      const authReady = value => sideRead(visible(authSwitch + '[aria-checked="' + value + '"]:enabled'));
      const policyReady = value => sideRead(visible(policy + '[aria-checked="' + value + '"]:enabled'));
      const settings = async () => {
        if (!await sideRead(visible(policy))) await click(side, '#sidebar-tool-settings-open');
        await until(() => sideRead(visible(policy)), 'Cookie import settings');
      };
      const readJar = async () => {
        const rows = await pageRead('["valid-sample","mixed-sample"].flatMap(id=>JSON.parse(document.getElementById(id).textContent))');
        const names = new Set(rows.map(row => row.name));
        const actual = (await client.send('Storage.getCookies')).cookies.filter(cookie => names.has(cookie.name));
        assert(actual.every(cookie => cookie.domain === host && cookie.path === '/' && cookie.partitionKey === undefined));
        return {existing: actual.find(cookie => cookie.name === rows[0].name)?.value ?? null,
          added: actual.find(cookie => cookie.name === rows[1].name)?.value ?? null, count: actual.length};
      };
      const prepared = {existing: 'before', added: null, count: 1};
      const imported = {existing: 'before', added: 'added', count: 2};
      const captureFixture = name => capturePanel({client, session: page, directory: mediaDirectory, name});
      const instrument = () => pageRead(
        'window.fixtureStatuses=[];window.fixtureClicks=[];window.fixtureToast={};' +
        'addEventListener(' + JSON.stringify(statusEvent) + ',e=>fixtureStatuses.push(e.detail));' +
        'addEventListener("click",e=>{if(e.target.matches?.("#import-panel,#import-direct,button[data-opendesk-cookie-import]"))fixtureClicks.push(e.isTrusted)});' +
        'new MutationObserver(records=>{for(const record of records)for(const [key,nodes] of [["shown",record.addedNodes],["gone",record.removedNodes]])' +
        'for(const node of nodes)if(node.matches?.(' + JSON.stringify(toast) + '))fixtureToast[key]=performance.now()}).observe(document,{childList:true,subtree:true});'
      );
      const toastWithCounts = async () => {
        const {root: tree} = await client.send('DOM.getDocument', {depth: -1, pierce: true}, page);
        function find(node, predicate) {
          if (predicate(node)) return node;
          for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? [])]) {
            const match = find(child, predicate);
            if (match) return match;
          }
        }
        const hostNode = find(tree, node => node.attributes?.includes('data-opendesk-page-toast'));
        assert(hostNode, 'Framework toast is present');
        assert(find(hostNode, node => node.nodeName === '#text' && node.nodeValue.includes('已核实写入 1 条，跳过已有 1 条')));
        const button = find(hostNode, node => node.nodeName === 'BUTTON' && node.attributes?.includes('关闭提示'));
        assert(button, 'Toast exposes its close button');
        return button;
      };
      const clickClose = async () => {
        const button = await toastWithCounts();
        const {model:{content}} = await client.send('DOM.getBoxModel', {nodeId: button.nodeId}, page);
        const x = (content[0] + content[4]) / 2, y = (content[1] + content[5]) / 2;
        for (const type of ['mousePressed', 'mouseReleased'])
          await client.send('Input.dispatchMouseEvent', {type, x, y, button: 'left', clickCount: 1}, page);
      };
      report.staticFixtureSha256 = sha(staticFixture);
      await stage('explicit sidebar button confirms and cancel preserves the jar with direct mode off', async () => {
        await load(staticPath); await instrument(); await focusSource(firstWindow);
        assert.deepEqual(await readJar(), {existing: null, added: null, count: 0});
        await click(page, panelImport);
        await until(review, 'static fixture confirmation');
        assert.deepEqual(await readJar(), prepared);
        const confirmationScreenshot = await capture('manual-01-sidebar-confirmation');
        await click(side, cancel);
        await until(async () => (await statuses()).includes('cancelled'), 'static fixture cancellation');
        assert.deepEqual(await readJar(), prepared);
        assert.deepEqual(await pageRead('fixtureClicks'), [true]);
        await click(page, panelImport);
        await until(review, 'static fixture confirmation after a fresh click');
        await click(side, confirm);
        await until(async () => (await statuses()).includes('success'), 'static fixture confirmed result');
        assert.deepEqual(await readJar(), imported);
        const readbackScreenshot = await captureFixture('manual-02-confirmed-readback');
        return {confirmation: true, cancelled: true, jarAfterCancel: prepared, jarAfterConfirm: imported,
          confirmationScreenshot, readbackScreenshot};
      });
      if (fixtureOnly) {
        const hasReceipt = state => pageRead('[...document.querySelectorAll("#event-log li")].some(row=>row.textContent.includes(' +
          JSON.stringify(' · ' + state + ' · ') + '))');
        const sample = key => pageRead('document.querySelector(' +
          JSON.stringify('output[data-sample="' + key + '"]') + ').value');
        await stage('fixture shows protocol connection, cancellation and confirmed readback', async () => {
          assert.equal(await pageRead('document.querySelector("#extension-status").dataset.state'), 'connected');
          assert(await hasReceipt('cancelled'));
          assert(await hasReceipt('success'));
          assert.equal(await sample('existing'), 'before');
          assert.equal(await sample('added'), 'added');
          return {connected: true, pageReadback: imported};
        });
        await stage('fixture shows mixed-batch rejection and custom JSON readback', async () => {
          await showMoreTests();
          await click(page, mixed);
          await until(() => hasReceipt('failed'), 'mixed-batch page receipt');
          assert.deepEqual(await readJar(), imported);
          assert.equal(await sample('local'), '不存在');
          const custom = '[data-opendesk-cookie-import="custom-sample"]';
          await pageRead('document.querySelector(' + JSON.stringify(custom) + ').scrollIntoView({block:"center"})');
          await click(page, custom);
          await until(review, 'custom JSON confirmation');
          await click(side, confirm);
          await until(async () => await sample('custom') === 'from_custom_json', 'custom JSON page readback');
          const row = await pageRead('JSON.parse(document.querySelector("#custom-sample").textContent).cookies[0]');
          const {cookies} = await client.send('Storage.getCookies');
          assert(cookies.some(cookie => cookie.name === row.name && cookie.domain === host && cookie.value === row.value));
          return {mixedRejected: true, customVerified: true};
        });
        assert.equal((await packageFingerprint(extension)).packageHash, before.packageHash);
        report.complete = true;
        return;
      }
      const visibleWindow = firstWindow;
      const closeSide = async () => {
        const url = await sideRead('location.href');
        await read(worker, 'chrome.sidePanel.close({windowId:' + visibleWindow + '})');
        await until(async () => !(await nativePanels()).some(panel => panel.documentUrl === url), 'original native panel closes');
      };
      if (!directOnly) await stage('Cookie Editor permissions remain manageable in Settings', async () => {
        await settings();
        assert.equal(await sideRead('document.querySelector("#sidebar-tool-cookie-permissions")?.open'), false);
        await click(side, grantDetails + ' > summary');
        await until(() => authReady(true), 'Cookie authorization switch is on');
        const authorizedScreenshot = await capture('manual-04-cookie-authorization-on');
        await click(side, authSwitch);
        await until(() => authReady(false), 'Cookie authorization switch is off in the same settings');
        assert.equal(await grant(), false);
        const revokedScreenshot = await capture('manual-05-cookie-authorization-off');
        await click(side, authSwitch);
        await until(() => authReady(true), 'Cookie authorization switch is back on in the same settings');
        assert.equal(await grant(), true);
        await click(side, grantDetails + ' > summary');
        return {authorizedScreenshot, revokedScreenshot};
      });
      await stage('explicit sidebar button opens native confirmation while direct mode is on', async () => {
        await settings();
        assert.equal(await checked(policy), false);
        const label = await sideRead('document.querySelector("#sidebar-tool-cookie-page-import-row")?.innerText.trim()');
        assert.equal(label, '网页直接导入');
        await click(side, policy);
        await until(() => policyReady(true), 'webpage-only option');
        const settingsScreenshot = await capture('manual-00-direct-import-setting');
        await closeSide();
        const nativePanel = await openSide(visibleWindow, staticPath, async () => {await instrument(); await click(page, panelImport);});
        await until(review, 'explicit sidebar confirmation with direct import enabled');
        await until(async () => (await statuses()).includes('pending'), 'page awaits sidebar confirmation');
        assert.deepEqual(await readJar(), prepared);
        const previewScreenshot = await capture('dual-entry-sidebar-confirmation');
        await click(side, cancel);
        await until(async () => (await statuses()).includes('cancelled'), 'explicit confirmation cancelled');
        assert.deepEqual(await readJar(), prepared);
        assert.deepEqual(await pageRead('fixtureClicks'), [true]);
        assert(!(await statuses()).includes('success'));
        await settings();
        assert(await policyReady(true));
        return {label, settingsScreenshot, previewScreenshot, nativePanel, directModeEnabled: true,
          jarBeforeConfirmation: prepared, jarAfterCancel: prepared, trustedClicks: [true]};
      });
      if (!directOnly) await stage('single static fixture background click preserves an already-open settings panel', async () => {
        const originalPanels = await panels();
        await load(staticPath); await instrument(); await focusSource(visibleWindow);
        await sideRead('window.fixturePanelSenders=[];chrome.runtime.onMessage.addListener((m,s)=>{' +
          'if(m?.documentUrl===location.href)fixturePanelSenders.push({keys:Object.keys(s),path:s.url&&new URL(s.url).pathname,own:s.id===chrome.runtime.id})});');
        await click(page, directImport);
        await until(async () => (await statuses()).some(state => ['success', 'failed', 'unknown'].includes(state)),
          'background result with existing side panel');
        report.staticPanelSenders = await sideRead('fixturePanelSenders');
        if (!(await statuses()).includes('success')) {
          report.staticPanelStatus = await read(worker, '(async()=>Promise.all((await chrome.runtime.getContexts({contextTypes:["SIDE_PANEL"]}))' +
            '.map(async context=>({windowId:context.windowId,response:await chrome.runtime.sendMessage({' +
            'protocol:"opendesk.cookie-import.panel-status.v1",documentUrl:context.documentUrl' +
            '}).catch(()=>null)}))))()');
        }
        assert.deepEqual(await statuses(), ['success']);
        assert.deepEqual(await panels(), originalPanels);
        assert.equal(await sideRead(visible(policy)), true);
        assert.equal(await checked(policy), true);
        assert.equal(await review(), false);
        assert.deepEqual(await pageRead('fixtureClicks'), [true]);
        assert.deepEqual(await readJar(), imported);
        return {samePanel: true, sameSettings: true, trustedClicks: [true], ...imported};
      });
      if (!directOnly) await stage('single static fixture background click leaves a dirty import drawer and native jar intact', async () => {
        const originalPanels = await panels();
        await load(staticPath); await instrument(); await focusSource(visibleWindow);
        await click(side, '#sidebar-tool-back');
        const tool = await manualImportFixture.bindTool({getSide: () => side, client, sideRead, targets, attach, until});
        const drawer = '#cookie-import-drawer[open]';
        const source = '#cookie-import-source';
        const draft = JSON.stringify([{name: 'opendesk_manual_draft', value: 'synthetic', domain: host, path: '/'}]);
        await tool.click('[aria-label="导入 Cookie"]');
        await until(() => tool.visible(drawer), 'ordinary Cookie import drawer');
        await tool.click(source);
        assert(await tool.focused(source));
        await client.send('Input.insertText', {text: draft}, tool.panel);
        const readDraft = () => tool.evaluate('document.querySelector("#cookie-import-source")?.value');
        assert.equal(await readDraft(), draft);
        await focusSource(visibleWindow);
        const url = await pageRead('location.href');
        await click(page, directImport);
        await until(async () => (await statuses()).includes('failed'), 'background import refused while drawer is dirty');
        assert.deepEqual(await statuses(), ['failed']);
        assert.deepEqual(await pageRead('fixtureClicks'), [true]);
        assert.deepEqual(await panels(), originalPanels);
        assert.equal(await pageRead('location.href'), url);
        assert(await tool.visible(drawer));
        assert.equal(await readDraft(), draft);
        assert.deepEqual(await readJar(), prepared);
        return {samePanel: true, sameUrl: true, sameDraft: true, trustedClicks: [true], ...prepared};
      });
      const directWindow = visibleWindow;
      let beforePanels;
      let closedView;
      const assertClosedView = async () => {
        assert.deepEqual(await panels(), beforePanels);
        assert.deepEqual([...observedPanelTargets], closedView.panelTargets, 'No new side panel CDP target');
        assert.equal((await nativeRoute(directWindow)).pending, false);
        assert.equal(await pageRead('location.href'), closedView.url);
        assert.equal(await pageDocument(), closedView.document);
        assert.equal(pageNavigations, 0, 'No top-level navigation during direct import');
        assert.equal(pageDialogs, 0, 'No browser dialog during direct import');
      };
      const watchClosedView = async () => {
        await closeSide();
        beforePanels = await panels();
        assert.deepEqual(beforePanels, [], 'No native side panel remains open');
        assert(observedPanelTargets.size > 0, 'CDP observed a known side panel before closing it');
        await client.send('Page.enable', {}, page);
        const {frameTree:{frame}} = await client.send('Page.getFrameTree', {}, page);
        closedView = {url: await pageRead('location.href'), document: frame.loaderId, panelTargets: [...observedPanelTargets]};
        observedTopFrame = frame.id;
        pageNavigations = 0;
        pageDialogs = 0;
        await pageRead('fixtureStatuses.length=0; fixtureClicks.length=0; fixtureToast={};');
        await focusSource(directWindow);
      };
      await stage('one direct click keeps the native panel closed and shows a dismissible toast', async () => {
        await watchClosedView();
        await click(page, directImport);
        await until(async () => (await statuses()).includes('success') && await hasToast(), 'background success toast');
        assert.deepEqual(await statuses(), ['success']);
        assert.deepEqual(await pageRead('fixtureClicks'), [true]);
        await assertClosedView();
        assert.deepEqual(await readJar(), imported);
        const toastScreenshot = await captureFixture('manual-03-webpage-only-toast');
        await clickClose();
        await until(async () => !await hasToast(), 'toast closes on its close button');
        await assertClosedView();
        const {shown, gone} = await pageRead('fixtureToast');
        assert(gone - shown >= 0 && gone - shown < 4500);
        return {sidePanelOpened: false, confirmation: false, sameUrl: true, sameDocument: true,
          newSidePanelTargets: 0, pageNavigations, pageDialogs, trustedClicks: [true], verified: 1, skipped: 1,
          closeMs: gone - shown, toastScreenshot, ...imported};
      });
      await stage('second single-click direct import prepares a new round and the toast auto-dismisses', async () => {
        await pageRead('fixtureStatuses.length=0; fixtureClicks.length=0; fixtureToast={};');
        await click(page, directImport);
        await until(hasToast, 'second success toast');
        await toastWithCounts();
        assert.deepEqual(await statuses(), ['success']);
        assert.deepEqual(await pageRead('fixtureClicks'), [true]);
        assert.deepEqual(await readJar(), imported);
        await until(async () => !await hasToast(), 'auto-dismissed toast', 6500);
        const {shown, gone} = await pageRead('fixtureToast');
        assert(gone - shown >= 4700 && gone - shown <= 5600);
        await assertClosedView();
        return {autoDismissMs: gone - shown, newSidePanelTargets: 0, pageNavigations, pageDialogs,
          trustedClicks: [true], verified: 1, skipped: 1, ...imported};
      });
      if (!directOnly) await stage('direct import rejects the entire mixed-host batch', async () => {
        await showMoreTests(); await click(page, mixed);
        await until(async () => (await statuses()).includes('failed'), 'cross-host rejection');
        assert.deepEqual(await statuses(), ['success', 'failed']);
        assert.deepEqual(await readJar(), imported);
        assert.deepEqual(await panels(), beforePanels);
        return {crossHostRejected: true, sidePanelOpened: false, ...imported};
      });
      await stage('direct button refuses disabled and revoked authorization with the panel closed', async () => {
        const showSettings = async () => {
          await openSide(visibleWindow, staticPath, async () => {await instrument(); await click(page, panelImport);});
          await until(review, 'explicit confirmation before editing permissions');
          await click(side, cancel);
          await until(async () => (await statuses()).includes('cancelled'), 'explicit confirmation cancelled');
          await settings();
        };
        const expectRefusal = async state => {
          await watchClosedView();
          await click(page, directImport);
          await until(async () => (await statuses()).includes(state), 'direct import refusal: ' + state);
          assert.deepEqual(await statuses(), [state]);
          assert.deepEqual(await pageRead('fixtureClicks'), [true]);
          assert.deepEqual(await readJar(), prepared);
          await assertClosedView();
        };
        await showSettings();
        await click(side, policy);
        await until(() => policyReady(false), 'direct import switched off');
        assert(await grant());
        await expectRefusal('direct-disabled');
        await showSettings();
        await click(side, policy);
        await until(() => policyReady(true), 'direct import re-enabled');
        if (!await sideRead('document.querySelector(' + JSON.stringify(grantDetails) + ')?.open'))
          await click(side, grantDetails + ' > summary');
        await until(() => authReady(true), 'current-site write permission enabled');
        await click(side, authSwitch);
        await until(() => authReady(false), 'current-site write permission revoked');
        assert.equal(await grant(), false);
        await expectRefusal('unavailable');
        return {directDisabled: 'direct-disabled', writeRevoked: 'unavailable', newSidePanelTargets: 0,
          pageNavigations, pageDialogs, jarAfterEachRefusal: prepared};
      });
      assert.equal((await packageFingerprint(extension)).packageHash, before.packageHash);
      report.complete = true;
      return;
    }

    if (matrix.includes('ab')) {
      abFixture = await startAbFixture();
      const {close, ...sites} = abFixture;
      report.ab = {...sites, cases: [], policy: [], profile: launched.metadata.profile,
        fixtureSha256: sha(await readFile(new URL('./page-import-ab-fixture.mjs', import.meta.url)))};
      await runAbMatrix({stage, load, click, press, read, until, freshSourceWindow, openSide, focusSource,
        nativePanels, nativeRoute, windowFor, attach, targets, pageRead, sideRead, review, notice, visible,
        cookieConsent, grant, capture, getPage: () => page, getSide: () => side, client, worker, origin,
        ...sites, directory, mediaDirectory: mediaDirectory ?? directory, pid: launched.metadata.pid, report, save});
      assert.equal((await packageFingerprint(extension)).packageHash, before.packageHash, 'Candidate unchanged during run');
      const expectedCases = process.env.OPENDESK_COOKIE_AB_WEB_ONLY === '1' ? 6 : 10;
      report.complete = report.ab.cases.length === expectedCases && report.ab.cases.every(result => result.status === 'PASS');
      if (!report.complete) process.exitCode = 1;
      return;
    }

    // A different browser window begins without a panel and shares only this
    // disposable profile's reviewed installation and grant.
    const secondWindow = await freshSourceWindow();
    assert.notEqual(firstWindow, secondWindow);
    await stage('trusted webpage click opens native preview with zero writes', async () => {
      assert(!(await nativePanels()).some(panel => panel.windowId === secondWindow), 'Source window starts with panel closed');
      const panel = await openSide(secondWindow, '/success');
      await until(review, title);
      assert.deepEqual(await pageRead('fixtureClicks'), [true]);
      assert(await sideRead('document.querySelector(' + JSON.stringify(confirm) + ').closest(".od-confirm-dialog").innerText.includes(' +
        JSON.stringify(origin + ' 提供了 3 条 Cookie') + ')'), 'Preview binds expected origin and batch size');
      const preview = await sideRead('document.querySelector(".od-confirm-dialog").innerText');
      assert.match(preview, /写入范围为此主机/);
      assert.match(preview, /写入前检查并跳过/);
      await until(() => sideRead('document.activeElement?.id === "sidebar-tool-action-cancel"'), 'cold preview Cancel focus');
      const screenshot = await capture('P0-04-origin-count-preview');
      await checkWebBoundary('beforeConfirmation', preview);
      return {...panel, title, trusted: true, preview, defaultFocus: cancel, screenshot,
        nativeCookies: await observeCookies(), ...await cookieReadback(seed)};
    });
    await stage('trusted confirmation adds exact host-only row and skips conflicts', async () => {
      await click(side, confirm);
      const receipt = '已核实写入 1 条，跳过已有 2 条。';
      await until(async () => {
        for (const message of ['本次未提交写入', '导入回执未确认', '后续写入已停止']) {
          if (await notice(message)) throw Error('Native import confirmation reported: ' + message);
        }
        return notice(receipt);
      }, 'verified success receipt');
      await until(async () => !await review(), 'confirmation closes after commit');
      const screenshot = await capture('P0-04-verified-receipt');
      await checkWebBoundary('afterConfirmation', '');
      return {receipt, screenshot, nativeCookies: await observeCookies(),
        ...await cookieReadback([...seed, fresh]), httpOnlyPreserved: true};
    });
    const expected = [...seed, fresh];
    await stage('existing native side panel shows a new preview after navigation and list refresh', async () => {
      await load('/cancel');
      await focusSource(secondWindow);
      await click(page, trigger);
      await until(() => pageRead('fixtureStatuses.includes("opened")'), 'relay acknowledgement in an open panel');
      await until(review, 'new preview in an open panel');
      assert.deepEqual(await pageRead('fixtureClicks'), [true]);
      await press(side, 'Escape');
      await until(async () => !await review(), 'dismissed repeat preview');
      return {samePanel: true, ...await cookieReadback(expected)};
    });
    await stage('Tab and Enter open a cancel-focused preview that Escape dismisses', async () => {
      const {tabPresses} = await requestReview('/cancel', keyboardTrigger);
      await until(() => sideRead('document.activeElement?.id === "sidebar-tool-action-cancel"'), 'default focus on Cancel');
      await cookieReadback(expected);
      await press(side, 'Escape');
      await until(async () => !await review(), 'dismissed import preview');
      await noPreview(expected, async () => assert.equal(await review(), false));
      return {tabPresses, defaultFocus: cancel, dismissedWith: 'Escape', ...await cookieReadback(expected)};
    });
    for (const [route, name] of [['/malformed', 'malformed JSON is rejected'], ['/outside', 'out-of-scope row rejects the entire batch']]) {
      await stage(name, async () => {
        await openSide(await freshSourceWindow(), route);
        assert.deepEqual(await pageRead('fixtureClicks'), [true]);
        const message = route === '/outside' ? '网页导入仅支持当前主机（127.0.0.1）' : '网页 Cookie JSON 无效';
        await until(async () => await notice(message) && await notice('本次整批未写入'), 'validation notice for ' + route);
        await noPreview(expected, async () => assert.equal(await review(), false));
        return cookieReadback(expected);
      });
    }
    await stage('trusted iframe click opens no preview', async () => {
      await load('/iframe');
      await until(() => pageRead('Boolean(document.querySelector("#source-frame")?.contentDocument?.querySelector("#import-cookies"))'), 'marked iframe');
      await click(page, trigger, true);
      assert.deepEqual(await pageRead('document.querySelector("#source-frame").contentWindow.fixtureClicks'), [true]);
      await noPreview(expected, async () => {
        assert.equal(await review(), false);
        assert.deepEqual(await pageRead('document.querySelector("#source-frame").contentWindow.fixtureStatuses'), []);
      });
      return {trusted: true, opened: false, ...await cookieReadback(expected)};
    });
    await stage('same-tab navigation invalidates a pending preview', async () => {
      await requestReview('/stale');
      await cookieReadback(expected);
      await click(page, '#navigate-away');
      await until(() => pageRead('document.readyState === "complete" && location.pathname === "/away"'), 'new source document');
      await until(async () => !await review(), 'old document preview dismissed');
      await noPreview(expected, async () => assert.equal(await review(), false));
      return {previewDismissed: true, ...await cookieReadback(expected)};
    });
    await stage('same-document hash navigation invalidates a pending preview', async () => {
      const {sourceWindowId} = await requestReview('/stale');
      const documentId = () => read(worker, '(async()=>{const [tab]=await chrome.tabs.query({active:true,windowId:' +
        sourceWindowId + '});return (await chrome.webNavigation.getFrame({tabId:tab.id,frameId:0})).documentId;})()');
      const before = await documentId();
      assert(before, 'Native source document ID is present');
      await click(page, '#navigate-hash');
      await until(() => pageRead('location.hash === "#changed"'), 'new fragment');
      assert.equal(await documentId(), before, 'Fragment change keeps the same native document');
      await until(async () => !await review(), 'old fragment preview dismissed');
      await noPreview(expected, async () => assert.equal(await review(), false));
      return {sameDocument: true, hashChanged: true, previewDismissed: true, ...await cookieReadback(expected)};
    });
    await stage('same-document address round trip invalidates a claimed review', async () => {
      await requestReview('/stale');
      const directions = await pageRead('(() => {const original=location.href;' +
        'history.replaceState(null,"", "/stale?round-trip");const changed=location.href;' +
        'history.replaceState(null,"",original);return {changed:changed!==original,restored:location.href===original};})()');
      assert.deepEqual(directions, {changed: true, restored: true});
      await until(async () => !await review(), 'claimed review dismissed after address round trip');
      await noPreview(expected, async () => assert.equal(await review(), false));
      return {...directions, previewDismissed: true, ...await cookieReadback(expected)};
    });
    await stage('replacing a persisted write grant epoch invalidates the old preview', async () => {
      await requestReview('/cancel');
      await cookieReadback(expected);
      // Fixture injection in the disposable profile only. The real reviewed
      // grant is already present. Change only its epoch, never its capabilities.
      const replacement = await read(worker, '(async()=>{const key=' + JSON.stringify(grantsKey) +
        ',origin=' + JSON.stringify(origin) + ';const grants=(await chrome.storage.local.get(key))[key];' +
        'const row=grants?.["cookie-editor"];' +
        'const scope=row?.cookieAllSites?.write===true?"all-sites":"current-site";' +
        'const grant=scope==="all-sites"?row.cookieAllSites:row?.cookieSites?.[origin];' +
        'if(grant?.write!==true||!grant.storeId||!grant.grantEpoch)return null;' +
        'const previous=grant.grantEpoch;grant.grantEpoch=crypto.randomUUID();' +
        'const expected=JSON.stringify(grants);await chrome.storage.local.set({[key]:grants});' +
        'const saved=(await chrome.storage.local.get(key))[key];' +
        'return {scope,epochChanged:previous!==grant.grantEpoch,persisted:JSON.stringify(saved)===expected};})()');
      assert(replacement?.epochChanged && replacement.persisted, 'Only the existing Cookie write grant epoch was replaced');
      await until(async () => !await review() && await notice(grantRequired), 'old grant preview revoked with guidance');
      assert.equal(await grant(), true, 'Replacement retains the original write capability');
      await noPreview(expected, async () => assert.equal(await review(), false));
      return {fixtureInjection: 'persisted grant epoch only', ...replacement, ...await cookieReadback(expected)};
    });
    results = report.supplemental;
    const helpers = {stage, load, click, press, read, until, requestReview, freshSourceWindow, openSide, focusSource,
      nativePanels, nativeRoute, windowFor, attach, targets, pageRead, sideRead, cookieReadback, observeCookies,
      noPreview, review, notice, visible, cookieConsent, grant, capture, getPage: () => page, getSide: () => side,
      setPage: session => { page = session; }, setSide: session => { side = session; }, client, worker, origin, expected};
    async function supplement(name, checks) {
      if (!selected(name)) return;
      try { await checks(); }
      catch (error) {
        report.supplemental.push({name: report.stage, group: name, status: 'FAIL',
          error: String(error.stack ?? error).slice(0, 3500), evidence: error.evidence,
          relay: await pageRead('({path:location.pathname,statuses:window.fixtureStatuses,clicks:window.fixtureClicks})').catch(() => null),
          panel: await sideRead('({url:location.href,notices:[...document.querySelectorAll("#sidebar-tool-status,.sidebar-tool-toast-message,[role=alertdialog]")].filter(n=>n.getClientRects().length).map(n=>n.innerText),focus:document.activeElement?.id})').catch(() => null),
          recentSenders: await read(worker, 'globalThis.__cookiePageImportTestSenders.slice(-10)').catch(() => null),
          recentRoutes: await read(worker, 'globalThis.__cookiePageImportRoutes.slice(-5)').catch(() => null)});
        console.error('FAIL ' + report.stage, error.message);
        await save();
      }
    }
    await supplement('access', () => runAccess(helpers));
    for (const interruption of ['revoke', 'readback', 'receipt']) {
      await supplement(interruption, () => runInterruptions({...helpers, interruption}));
    }
    await supplement('boundaries', () => runBoundaries(helpers));
    await supplement('manual', () => runManual(helpers));
    await supplement('lifecycle', () => runLifecycle(helpers));
    await supplement('focus', () => runFocus(helpers, launched.metadata.pid));
    assert.equal((await packageFingerprint(extension)).packageHash, before.packageHash, 'Candidate unchanged during run');
    report.complete = report.supplemental.every(result => result.status === 'PASS');
    if (!report.complete) process.exitCode = 1;
  } catch (error) {
    report.error = String(error.message).split('\n')[0];
    report.errorDetails = String(error.stack ?? error).slice(0, 3500);
    if (client && !interrupted) {
      report.failureState = {
        relay: page ? await pageRead('({path:location.pathname,statuses:window.fixtureStatuses,clicks:window.fixtureClicks})').catch(() => null) : null,
        previewVisible: side ? await review().catch(() => null) : null,
        writeGranted: side ? await grant().catch(() => null) : null,
        syntheticCookieCount: worker ? await syntheticCookies().then(rows => rows.length).catch(() => null) : null,
        seededJarUnchanged: worker ? await cookieReadback(seed).then(() => true).catch(() => false) : null,
        route: report.panelBinding ? await nativeRoute(report.panelBinding.sourceWindowId).catch(() => null) : null,
        nativeSenders: worker ? await read(worker, 'globalThis.__cookiePageImportTestSenders').catch(() => null) : null,
        startupErrors: startupErrors.map(({session, ...details}) => ({surface: session === side ? 'panel' : 'worker', ...details})),
        panel: side ? await sideRead('(async()=>{const w=await chrome.windows.getCurrent();' +
          'const visible=[...document.querySelectorAll("#sidebar-tool-status,.sidebar-tool-toast-message,[role=alertdialog] h2")].filter(n=>n.getClientRects().length);' +
          'const installed=(await chrome.storage.local.get(' + JSON.stringify(installedKey) + '))[' + JSON.stringify(installedKey) + '];' +
          'const allowed=/安装并启用|安装记录|找不到已安装|正在调试|导入已过期|网页已切换|无法打开网页|先完成侧栏|网页或工具已变化|写入授权|授权状态|^E_|导入本页|无效或超出/;' +
          'const containers=["#tab-tools","#extension-center-list","#sidebar-tool-frame","#sidebar-tool-display","#sidebar-tool-status"];' +
          'return {path:location.pathname,queryKeys:[...new URL(location.href).searchParams.keys()],windowId:w.id,focused:w.focused,ready:document.readyState,' +
          'selectedTabs:[...document.querySelectorAll("[role=tab][aria-selected=true]")].map(n=>n.id),' +
          'containers:Object.fromEntries(containers.map(s=>[s,Boolean(document.querySelector(s)?.getClientRects().length)])),' +
          'dialogs:[...document.querySelectorAll("[role=dialog],[role=alertdialog],.od-confirm-dialog")].map(n=>({role:n.getAttribute("role"),' +
          'visible:Boolean(n.getClientRects().length),title:n.querySelector("h1,h2,h3,[slot=title]")?.textContent})),' +
          'confirmButtons:[...document.querySelectorAll("#sidebar-tool-action-continue")].map(n=>({text:n.textContent,visible:Boolean(n.getClientRects().length)})),' +
          'cookieInstalled:installed?.some(x=>x.id==="cookie-editor")??false,' +
          'notices:visible.map(n=>n.textContent).filter(t=>allowed.test(t))};})()').catch(() => null) : null
      };
    }
    process.exitCode = 1;
    console.error(report.stage ?? 'setup', report.error);
  } finally {
    client?.close();
    if (launched) {
      const cleanup = await launched.stop();
      report.cleanup = {status: cleanup.cleanupStatus, profileRemoved: cleanup.profileRemoved};
      if (cleanup.cleanupStatus !== 'PASS' || !cleanup.profileRemoved) {
        report.complete = false;
        process.exitCode = 1;
      }
    }
    if (abFixture) await abFixture.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
    process.off('SIGINT', onInterrupt);
    process.off('SIGTERM', onInterrupt);
    report.finishedAt = new Date().toISOString();
    await save();
    console.log(JSON.stringify({report: reportPath, complete: report.complete,
      passed: report.cases.filter(result => result.status === 'PASS').length, supplemental: report.supplemental.length}));
  }
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else if (args.length !== 3 || args[1] !== '--source-cid' || !args[2].trim()) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try { await run(args[0], args[2]); }
  catch (error) {
    console.error(String(error.message).split('\n')[0]);
    process.exitCode = 1;
  }
}
