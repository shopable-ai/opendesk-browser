import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {capturePanel} from './page-import-native-media.mjs';

const settings = '#sidebar-tool-settings-open';
const policy = '#sidebar-tool-cookie-page-import-policy';
const confirm = '#sidebar-tool-action-continue';
const rejected = '本次整批未写入。网页导入仅支持当前主机（127.0.0.1）。此批 Cookie 的域名或属性超出网页导入范围。';
const written = '已核实写入 1 条';
const bSignedOut = '模拟未登录 · 未收到测试 Cookie';
const notices = '[...document.querySelectorAll("#sidebar-tool-status,.sidebar-tool-toast-message")].filter(n=>n.getClientRects().length).map(n=>n.innerText)';
const dismiss = '.sidebar-tool-toast > button:last-child';
const compare = (a, b) => a.name.localeCompare(b.name) || a.domain.localeCompare(b.domain) || a.path.localeCompare(b.path);

export async function runAbMatrix(api) {
  const {a, b, bOtherPort, prefix, mediaDirectory, report, save, client, worker,
    attach, read, until, freshSourceWindow, openSide, getPage, getSide, pageRead, sideRead, click,
    notice, review, visible, focusSource} = api;
  const cases = report.ab.cases;
  const snapPage = (session, name) => capturePanel({client, session, directory: mediaDirectory, name});
  const href = origin => origin + '/';
  async function openObserver(origin) {
    const {targetId} = await client.send('Target.createTarget', {url: href(origin), background: true});
    const page = await attach(targetId);
    await until(() => read(page, 'location.href===' + JSON.stringify(href(origin)) + '&&document.readyState==="complete"'), origin);
    return page;
  }
  const windowId = await freshSourceWindow();
  report.ab.panel = await openSide(windowId, href(a), () => click(getPage(), '[data-opendesk-cookie-import="foreign"]'));
  const aPage = getPage();
  await until(() => notice(rejected), 'A/B setup confirms candidate denial UI');
  const bPage = await openObserver(b);
  const bOtherPage = await openObserver(bOtherPort);
  await focusSource(windowId);

  async function dismissToasts() {
    for (let remaining = 10; remaining > 0 && await sideRead(visible(dismiss)); remaining--) {
      await click(getSide(), dismiss);
    }
    assert.equal(await sideRead(visible(dismiss)), false, 'Previous toast dismissed before starting another case');
  }

  async function platform() {
    return read(worker, '(' + (async origin => {
      const [tab] = await chrome.tabs.query({active: true, lastFocusedWindow: true});
      const frame = tab && await chrome.webNavigation.getFrame({tabId: tab.id, frameId: 0});
      const key = 'opendesk.browser.context-menu-grants.v1';
      const grants = (await chrome.storage.local.get(key))[key]?.['cookie-editor'];
      const stores = await chrome.cookies.getAllCookieStores().catch(() => []);
      return {windowId: tab?.windowId, tabId: tab?.id, documentId: frame?.documentId, activeUrl: tab?.url,
        aActive: tab?.url === origin + '/' && !tab.pendingUrl && tab.status === 'complete' &&
          frame?.url === tab.url && frame.documentLifecycle === 'active',
        storeId: stores.find(s => s.tabIds.includes(tab?.id))?.id ?? null,
        aWrite: grants?.cookieAllSites?.write === true || grants?.cookieSites?.[origin]?.write === true,
        schemeBStored: Boolean(grants?.cookiePageImportOrigins?.[origin]),
        cookies: await chrome.permissions.contains({permissions: ['cookies']}),
        aHost: await chrome.permissions.contains({origins: ['http://127.0.0.1/*']}),
        bHostHttps: await chrome.permissions.contains({origins: ['https://localhost/*']})};
    }).toString() + ')(' + JSON.stringify(a) + ')');
  }
  const observe = session => read(session, 'fetch("/observe",{cache:"no-store"}).then(r=>r.json())');
  async function snapshot() {
    // Use the default temporary profile's DevTools jar independently of extension host grants.
    const {cookies} = await client.send('Storage.getCookies');
    const native = cookies.filter(row => row.name.startsWith(prefix + '_')).sort(compare);
    const [aRequest, bRequest, bOtherRequest, bStatus] = await Promise.all([
      observe(aPage), observe(bPage), observe(bOtherPage),
      read(bPage, 'fetch("/",{cache:"no-store"}).then(r=>r.text()).then(html=>new DOMParser().parseFromString(html,"text/html").querySelector("#cookie-status").textContent)')
    ]);
    return {native, a: aRequest, b: bRequest, bOtherPort: bOtherRequest, bStatus};
  }
  const checkUnchanged = (before, after) => assert.deepEqual(after, before, 'Exact synthetic A/B native jar and requests unchanged');
  async function captureB(name) {
    const status = (await snapshot()).bStatus;
    const previous = await read(bPage, 'performance.timeOrigin');
    await client.send('Page.reload', {}, bPage);
    await until(() => read(bPage, 'document.readyState==="complete"&&performance.timeOrigin!==' + previous +
      '&&document.querySelector("#cookie-status")?.textContent===' + JSON.stringify(status)), 'B home reload and status');
    return snapPage(bPage, name);
  }
  async function collect(id, run) {
    const record = {id, status: 'NOT_TESTED'};
    cases.push(record);
    await save();
    try {
      record.before = await snapshot();
      record.platform = await platform();
      assert.equal(record.platform.windowId, windowId);
      assert(record.platform.aActive && record.platform.aWrite && record.platform.cookies && record.platform.aHost,
        'A source document, Cookie Editor write grant and native Chrome A permissions are active');
      await run(record);
      if (record.status === 'NOT_TESTED' && !record.reason) record.status = 'PASS';
    } catch (error) {
      record.status = 'FAIL';
      record.error = String(error.stack ?? error).slice(0, 3000);
      record.observed = {panel: await sideRead(notices).catch(() => null),
        relay: await pageRead('({clicks:abClicks,statuses:abStatuses})').catch(() => null)};
      record.failureScreenshot = await snapPage(getSide(), id + '-failure').catch(() => null);
    }
    record.after ??= await snapshot().catch(() => null);
    await save();
    console.log(record.status, id, record.reason ?? record.error?.split('\n')[0] ?? '');
  }
  async function setPolicy(enabled) {
    await click(getSide(), settings);
    await until(() => sideRead(visible(policy)), 'trusted per-origin Cookie Editor settings');
    const state = () => sideRead('document.querySelector(' + JSON.stringify(policy) + ').getAttribute("aria-checked")');
    const initial = await state();
    if (initial !== String(enabled)) {
      await click(getSide(), policy);
      await until(async () => await state() === String(enabled), 'settings switch readback ' + enabled);
    }
    report.ab.policy.push({origin: a, initial, active: await state(), stored: (await platform()).schemeBStored,
      screenshot: await snapPage(getSide(), enabled ? 'origin-scheme-b-on' : 'origin-default-off')});
    await click(getSide(), settings);
    await until(async () => !await sideRead(visible(policy)), 'close per-origin settings');
    await save();
  }
  async function web(id, button, direct, crossSite) {
    await dismissToasts();
    await focusSource(windowId);
    await collect(id, async evidence => {
      assert.equal(evidence.platform.schemeBStored, direct, 'Exact A Origin policy');
      // Keep the same settled A document. Slice per-case events so a prior
      // real click or status cannot satisfy this case's assertions.
      const offsets = await pageRead('({clicks:abClicks.length,statuses:abStatuses.length})');
      await click(aPage, '[data-opendesk-cookie-import=' + JSON.stringify(button) + ']');
      const status = direct ? (crossSite ? 'failed' : 'success') : 'opened';
      await until(() => pageRead('abStatuses.slice(' + offsets.statuses + ').includes(' + JSON.stringify(status) + ')'),
        'relay accepted this trusted click');
      evidence.input = await pageRead('({clicks:abClicks.slice(' + offsets.clicks + '),statuses:abStatuses.slice(' +
        offsets.statuses + ')})');
      assert.deepEqual(evidence.input.clicks, [{id: button, trusted: true}]);
      evidence.input.label = await pageRead('document.querySelector("[data-last-click]").innerText');
      evidence.input.domains = await pageRead('JSON.parse(document.getElementById(' + JSON.stringify(button) +
        ').textContent).map(row=>row.domain)');
      assert.deepEqual(evidence.input.domains, button === 'mixed' ? ['127.0.0.1', 'localhost'] :
        [crossSite ? 'localhost' : '127.0.0.1']);
      if (direct) assert.deepEqual(evidence.input.statuses, [status], 'Webpage-only import does not route to the sidebar');
      if (crossSite) {
        if (!direct) {
          await until(() => notice(rejected), 'whole-batch rejection with A hostname');
          evidence.panel = (await sideRead(notices)).filter(message => message.includes(rejected));
        }
        assert.equal(await sideRead(visible(confirm)), false, 'Cross-site batch has no confirmation action');
        evidence.screenshot = await snapPage(direct ? aPage : getSide(), id + '-rejected');
        evidence.pageScreenshot = await snapPage(aPage, id + '-A-click');
        for (let i = 0; i < 5; i++) {
          await delay(200);
          checkUnchanged(evidence.before, await snapshot());
        }
        evidence.after = await snapshot();
        assert.equal(evidence.after.bStatus, bSignedOut);
        evidence.bScreenshot = await captureB(id + '-B-signed-out');
      } else {
        const suffix = button.replace('-', '_');
        const name = prefix + '_' + suffix;
        if (!direct) {
          await until(review, 'same-host confirmation');
          evidence.preview = await sideRead('document.querySelector(".od-confirm-dialog")?.innerText');
          assert(evidence.preview.includes(a + ' 提供了 1 条 Cookie'));
          evidence.previewScreenshot = await snapPage(getSide(), id + '-preview');
          evidence.beforeConfirmation = await snapshot();
          checkUnchanged(evidence.before, evidence.beforeConfirmation);
          await click(getSide(), confirm);
        } else {
          assert.equal(await review(), false, 'Direct import did not require confirmation');
        }
        await until(async () => (direct || await notice(written)) && (await snapshot()).native.some(row => row.name === name),
          'one verified write for this click');
        assert.equal(await review(), false);
        if (!direct) evidence.panel = (await sideRead(notices)).filter(message => message.includes(written));
        evidence.screenshot = await snapPage(direct ? aPage : getSide(), id + '-written');
        evidence.pageScreenshot = await snapPage(aPage, id + '-A-click');
        evidence.after = await snapshot();
        const matches = evidence.after.native.filter(cookie => cookie.name === name);
        assert.equal(matches.length, 1, 'Unique A Cookie');
        const [row] = matches;
        assert(row.domain === '127.0.0.1' && row.path === '/' && row.value === 'synthetic-' + suffix &&
          row.session && !row.secure && !row.httpOnly && !row.partitionKey && !row.partitionKeyOpaque, 'Exact A host-only unpartitioned row');
        assert.deepEqual(evidence.after.a.received.filter(item => item.name === name), [{name, count: 1, expectedValue: true}]);
        checkUnchanged(evidence.before, {...evidence.after,
          native: evidence.after.native.filter(cookie => cookie.name !== name),
          a: {...evidence.after.a, received: evidence.after.a.received.filter(item => item.name !== name)}});
      }
    });
  }
  report.ab.baseline = await snapshot();
  report.ab.platform = await platform();
  assert.equal(report.ab.platform.schemeBStored, false, 'Fresh profile defaults to confirmation');
  assert.deepEqual(report.ab.baseline.native, []);
  assert.equal(report.ab.baseline.bStatus, bSignedOut);
  report.ab.baselineScreenshot = await captureB('B-baseline');
  await setPolicy(false);
  await web('W01', 'foreign', false, true);
  await web('W02', 'mixed', false, true);
  await web('W05', 'local-review', false, false);
  await setPolicy(true);
  await web('W03', 'foreign', true, true);
  await web('W04', 'mixed', true, true);
  await web('W06', 'local-direct', true, false);
  await setPolicy(false);
  await dismissToasts();
  const sample = name => fetch(href(a) + 'manual/' + name + '.json').then(response => {
    assert(response.ok, 'Known synthetic manual sample');
    return response.json();
  });
  if (process.env.OPENDESK_COOKIE_AB_WEB_ONLY !== '1') {
    const {runAbManual} = await import('./page-import-ab-native-manual.mjs');
    await runAbManual({...api, aPage, bPage, snapshot, sample, collect, checkUnchanged, snapPage, captureB, platform, dismissToasts});
  }
  cases.sort((left, right) => left.id.localeCompare(right.id));
}
