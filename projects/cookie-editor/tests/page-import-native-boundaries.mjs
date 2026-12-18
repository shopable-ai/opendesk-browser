import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const prefix = 'od_page_import_boundary_';
const routePrefix = '/native-boundary/';
const trigger = '#import-cookies';
const cancel = '#sidebar-tool-action-cancel';
const confirm = '#sidebar-tool-action-continue';
const discoverEvent = 'opendesk.cookie-import.discover.v1';
const invalidPayload = '网页 Cookie JSON 无效或超出本页范围。请检查格式、主机名与过期时间。';
const maxBytes = 8192;
const row = (suffix, fields = {}) => ({name: prefix + suffix, value: 'synthetic-local', hostOnly: true, path: '/', ...fields});
const digest = value => createHash('sha256').update(value).digest('hex');

function sizedPayload(suffix, size) {
  // Multibyte content makes the oversize fixture exceed the UTF-8 limit only.
  const json = JSON.stringify([row(suffix, {value: 'synthetic-界'})]);
  return json + ' '.repeat(size - Buffer.byteLength(json));
}

const matrix = [
  {id: 'malformed', layer: 'sidebar', json: '[{"name":'},
  {id: 'wrong-host', layer: 'sidebar', rows: [row('valid_wrong_host'), row('wrong_host', {domain: 'localhost'})]},
  {id: 'domain-cookie', layer: 'sidebar', rows: [row('valid_domain'), row('domain', {hostOnly: false})]},
  {id: 'http-only', layer: 'sidebar', rows: [row('valid_http_only'), row('http_only', {httpOnly: true})]},
  {id: 'overwrite', layer: 'sidebar', rows: [row('valid_overwrite'), row('overwrite', {overwrite: true})]},
  {id: 'duplicate', layer: 'sidebar', rows: [row('valid_duplicate'), row('duplicate'), row('duplicate', {value: 'synthetic-other'})]},
  {id: 'expired', layer: 'sidebar', rows: [row('valid_expired'), row('expired', {expirationDate: 1})]},
  {id: 'partition', layer: 'sidebar', rows: [row('valid_partition'), row('partition', {partitionKey: {topLevelSite: 'http://localhost'}})]},
  {id: 'store', layer: 'sidebar', rows: [row('valid_store'), row('store', {storeId: '0'})]},
  {id: '21-rows', layer: 'sidebar', rows: Array.from({length: 21}, (_, i) => row('over_rows_' + i))},
  {id: '8193-bytes', layer: 'relay', bytes: maxBytes + 1, json: sizedPayload('over_bytes', maxBytes + 1)},
  {id: '1-row', layer: 'review', rows: [row('one_row')]},
  {id: '20-rows', layer: 'review', rows: Array.from({length: 20}, (_, i) => row('max_rows_' + i))},
  {id: '8192-bytes', layer: 'review', bytes: maxBytes, json: sizedPayload('max_bytes', maxBytes)}
];

const unmarked = {id: 'unmarked', marked: false, rows: [row('unmarked')]};
const tabSource = {id: 'tab-source', rows: [row('tab_source')]};
const backupRoute = routePrefix + 'tab-backup';
const fixtures = new Map([unmarked, ...matrix, tabSource].map(sample => [routePrefix + sample.id, sample]));

// The driver renders the usual button/JSON and relay probes for every match.
// The unmarked variant omits only the protocol meta element.
export function boundaryFixture(pathname) {
  const sample = fixtures.get(pathname);
  if (sample) return {marked: sample.marked ?? true, json: sample.json ?? JSON.stringify(sample.rows)};
}

export async function runCases({
  stage, load, click, read, until, requestReview, freshSourceWindow, openSide, focusSource,
  nativePanels, nativeRoute, targets, pageRead, sideRead, cookieReadback, observeCookies,
  noPreview, review, notice, capture, getPage, getSide, client, worker, origin, expected
}) {
  const host = new URL(origin).hostname;
  assert.equal(host, '127.0.0.1', 'Boundary fixtures require the driver loopback origin');
  const rawJar = async () => (await observeCookies())
    .filter(cookie => /^\.?(127\.0\.0\.1|localhost)$/.test(cookie.domain) || cookie.name.startsWith(prefix))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  async function unchanged(before, label) {
    const after = await rawJar();
    assert.deepEqual(after, before, label + ': exact raw Chrome Cookie jar');
    return after;
  }
  async function baseline() {
    await cookieReadback(expected);
    const snapshot = await rawJar();
    for (const cookie of expected) {
      const matches = snapshot.filter(item => item.name === cookie.name);
      assert.equal(matches.length, 1, 'CDP independently sees ' + cookie.name);
      const [actual] = matches;
      assert.equal(actual.value, cookie.value);
      assert.equal(actual.domain, cookie.domain ?? host);
      assert.equal(actual.path, cookie.path ?? '/');
      assert.equal(actual.httpOnly, cookie.httpOnly === true);
      assert.equal(actual.partitionKey, undefined);
    }
    assert(!snapshot.some(cookie => cookie.name.startsWith(prefix)), 'No boundary candidate is already present');
    return snapshot;
  }
  const panelIds = async () => (await nativePanels()).map(panel => digest(panel.documentId)).sort();
  const relayState = () => pageRead('({clicks:fixtureClicks,statuses:fixtureStatuses,receivers:fixtureReceivers})');
  const sendDiscovery = () => pageRead('dispatchEvent(new CustomEvent(' + JSON.stringify(discoverEvent) + ')); fixtureReceivers');
  const fixtureJson = () => pageRead('document.querySelector("#cookies")?.textContent');
  const closeWindow = windowId => read(worker, 'chrome.windows.remove(' + windowId + ')');

  await stage('P0-06 unmarked top-level trusted click stays on the webpage', async () => {
    const chromeBefore = await baseline();
    const windowId = await freshSourceWindow();
    await load(routePrefix + unmarked.id);
    await focusSource(windowId);
    const panelsBefore = await panelIds();
    assert.deepEqual(await sendDiscovery(), [], 'Unmarked page has no receiver');
    assert.equal(await fixtureJson(), boundaryFixture(routePrefix + unmarked.id).json);
    const marker = 'meta[name="opendesk"]';
    assert.equal(await pageRead('Boolean(document.querySelector(' + JSON.stringify(marker) + '))'), false);
    await click(getPage(), trigger);
    const focused = () => pageRead('({documentFocused:document.hasFocus(),elementId:document.activeElement?.id})');
    const assertIgnored = async () => {
      assert.deepEqual(await relayState(), {clicks: [true], statuses: [], receivers: []});
      assert.deepEqual(await panelIds(), panelsBefore, 'No native sidebar instance opens');
      const {pending, focused: nativeFocus} = await nativeRoute(windowId);
      assert.equal(pending, false, 'No route is created for the source window');
      assert.equal(nativeFocus, true);
      assert.deepEqual(await focused(), {documentFocused: true, elementId: 'import-cookies'});
    };
    await noPreview(expected, assertIgnored);
    const evidence = {windowId, ...await relayState(), focusAfterClick: await focused(), nativeRoute: await nativeRoute(windowId), panelsBefore,
      panelsAfter: await panelIds(), chromeBefore, chromeAfter: await unchanged(chromeBefore, unmarked.id)};
    await closeWindow(windowId);
    return evidence;
  });

  await stage('P0-07 invalid JSON and admission boundaries preserve the exact native jar', async () => {
    const chromeBefore = await baseline();
    const cases = [];
    for (const sample of matrix) {
      const route = routePrefix + sample.id;
      const before = await unchanged(chromeBefore, sample.id + ' before input');
      const windowId = await freshSourceWindow();
      const relayRejects = sample.layer === 'relay';
      let nativePanelEvidence;
      let reviewText;
      let chromeBeforeCancel;
      if (relayRejects) {
        await load(route);
        await focusSource(windowId);
        const panelsBefore = await panelIds();
        await click(getPage(), trigger);
        await until(() => pageRead('fixtureStatuses.includes("invalid")'), sample.id + ' relay rejection');
        await noPreview(expected, async () => {
          assert.deepEqual(await panelIds(), panelsBefore, 'Oversize input did not open a native sidebar');
          assert.equal((await nativeRoute(windowId)).pending, false);
        });
        nativePanelEvidence = {panelsBefore, panelsAfter: await panelIds(), nativeRoute: await nativeRoute(windowId)};
      } else {
        nativePanelEvidence = await openSide(windowId, route);
        if (sample.layer === 'sidebar') {
          await until(async () => {
            assert.equal(await review(), false, sample.id + ' did not show a confirmation');
            return notice(invalidPayload);
          }, sample.id + ' sidebar validation notice');
        } else {
          await until(review, sample.id + ' valid preview');
          const rowCount = sample.rows?.length ?? 1;
          reviewText = await sideRead('document.querySelector(' + JSON.stringify(confirm) + ').closest(".od-confirm-dialog").innerText');
          assert(reviewText.includes(origin + ' 提供了 ' + rowCount + ' 条 Cookie'), sample.id + ': correct preview origin and row count');
          chromeBeforeCancel = await unchanged(before, sample.id + ' before Cancel');
          if (sample.bytes === maxBytes) await capture('p0-07-exact-8192-byte-preview');
          await click(getSide(), cancel);
          await until(async () => !await review(), sample.id + ' cancelled');
        }
        await noPreview(expected, async () => assert.equal(await review(), false, sample.id + ' has no active preview'));
      }
      const relay = await relayState();
      assert.deepEqual(relay.clicks, [true], sample.id + ' used trusted input');
      assert.deepEqual(relay.statuses, [relayRejects ? 'invalid' : 'opened']);
      const json = await fixtureJson();
      assert.equal(json, boundaryFixture(route).json, sample.id + ' served the exact test input');
      const utf8Bytes = Buffer.byteLength(json);
      if (sample.bytes) assert.equal(utf8Bytes, sample.bytes, sample.id + ' UTF-8 length');
      if (relayRejects) assert(json.length <= maxBytes, 'Relay must reject on bytes, with character length within the limit');
      cases.push({id: sample.id, windowId, layer: sample.layer, utf8Bytes, characterLength: json.length, nativePanelEvidence,
        rowCount: sample.rows?.length ?? (sample.bytes ? 1 : null), relay, reviewText,
        sidebarNotice: sample.layer === 'sidebar' ? invalidPayload : undefined,
        chromeBefore: before, chromeBeforeCancel, chromeAfter: await unchanged(before, sample.id + ' after input')});
      await closeWindow(windowId);
    }
    return {chromeBefore, cases, chromeAfter: await unchanged(chromeBefore, 'P0-07 after matrix')};
  });

  await stage('P0-08 native same-window tab exchange retires the preview until a new click', async () => {
    const chromeBefore = await baseline();
    const route = routePrefix + tabSource.id;
    const {sourceWindowId: windowId} = await requestReview(route);
    const sourceUrl = origin + route;
    const backupUrl = origin + backupRoute;
    const activeTab = async () => {
      const current = await read(worker, '(async()=>{const windowId=' + windowId +
        ';const [tab]=await chrome.tabs.query({windowId,active:true});if(!tab)return null;' +
        'const [frame,w]=await Promise.all([chrome.webNavigation.getFrame({tabId:tab.id,frameId:0}),chrome.windows.get(windowId)]);' +
        'if(!frame?.documentId||frame.url!==tab.url||frame.documentLifecycle!=="active")return null;' +
        'return {id:tab.id,windowId:tab.windowId,url:tab.url,focused:w.focused,documentId:frame.documentId};})()');
      if (!current) return null;
      const {documentId, ...tab} = current;
      return {...tab, documentIdSha256: digest(documentId)};
    };
    const waitForTab = (url, label) => until(async () => {
      const active = await activeTab();
      if (active?.url === url && active.windowId === windowId && active.focused) return active;
    }, label);
    const sideFocus = () => sideRead('({activeElement:document.activeElement?.id||null,' +
      'inConfirmation:Boolean(document.activeElement?.closest(".od-confirm-dialog"))})');
    const sidebarDocument = async () => {
      const url = await sideRead('location.href');
      const matching = (await nativePanels()).filter(panel => panel.documentUrl === url);
      assert.equal(matching.length, 1, 'One native context matches the sidebar instance URL');
      return digest(matching[0].documentId);
    };
    const targetFor = url => until(async () => {
      const matches = (await targets()).filter(target => target.type === 'page' && target.url === url);
      assert(matches.length <= 1, 'Unique loopback tab URL: ' + url);
      return matches[0]?.targetId;
    }, 'CDP tab target for ' + url);

    const sourceTab = await waitForTab(sourceUrl, 'active source tab before switching');
    const panelBefore = await sidebarDocument();
    const focusBefore = await until(async () => {
      const focus = await sideFocus();
      if (focus.activeElement === cancel.slice(1)) return focus;
    }, 'initial review focus on Cancel');
    const sourceTarget = await targetFor(sourceUrl);
    const backup = await read(worker, 'chrome.tabs.create({windowId:' + windowId + ',active:false,url:' + JSON.stringify(backupUrl) +
      '}).then(({id,windowId,active})=>({id,windowId,active}))');
    assert.equal(backup.windowId, windowId);
    assert.equal(backup.active, false);
    assert.notEqual(backup.id, sourceTab.id);
    const backupTarget = await targetFor(backupUrl);
    assert.deepEqual(await activeTab(), sourceTab, 'Opening an inactive backup did not switch tabs');
    assert.equal(await review(), true, 'Original preview was still open before the tab switch');
    const chromeBeforeSwitch = await unchanged(chromeBefore, 'before activating backup');

    await client.send('Target.activateTarget', {targetId: backupTarget});
    const awayTab = await waitForTab(backupUrl, 'active backup tab in the same Chrome window');
    assert.equal(awayTab.id, backup.id);
    assert.notEqual(awayTab.documentIdSha256, sourceTab.documentIdSha256);
    const retiredFocus = await until(async () => {
      const focus = await sideFocus();
      if (!await review() && !focus.inConfirmation) return focus;
    }, 'old review retired and its focus released');
    const chromeWhileAway = await unchanged(chromeBefore, 'after activating backup');

    await client.send('Target.activateTarget', {targetId: sourceTarget});
    const returnedTab = await waitForTab(sourceUrl, 'source tab restored');
    assert.deepEqual(returnedTab, sourceTab, 'Returning restores the same tab, document, URL and native window');
    await noPreview(expected, async () => {
      assert.equal(await review(), false, 'Returning does not re-open the stale review');
      assert.equal((await sideFocus()).inConfirmation, false);
      assert.deepEqual(await pageRead('fixtureClicks'), [true], 'Return did not trigger another click');
    });
    const chromeAfterReturn = await unchanged(chromeBefore, 'after returning without input');
    await click(getPage(), trigger);
    await until(() => pageRead('fixtureStatuses.filter(status=>status==="opened").length===2'), 'relay opens after a fresh trusted click');
    await until(review, 'new preview in the original native side panel');
    const focusAfterRecovery = await until(async () => {
      const focus = await sideFocus();
      if (focus.activeElement === cancel.slice(1)) return focus;
    }, 'new preview focuses Cancel');
    assert.deepEqual(await pageRead('fixtureClicks'), [true, true]);
    const panelAfter = await sidebarDocument();
    assert.equal(panelAfter, panelBefore, 'Both reviews ran in the same native side panel document');
    await capture('p0-08-reopened-after-tab-return');
    const chromeBeforeCancel = await unchanged(chromeBefore, 'fresh preview before Cancel');
    await click(getSide(), cancel);
    await until(async () => !await review(), 'fresh preview dismissed via Cancel');
    await noPreview(expected, async () => assert.equal(await review(), false));
    return {windowId, sourceTab, awayTab, returnedTab, panelBefore, panelAfter, focusBefore, retiredFocus,
      focusAfterRecovery, relay: await relayState(), chromeBefore, chromeBeforeSwitch, chromeWhileAway,
      chromeAfterReturn, chromeBeforeCancel, chromeAfter: await unchanged(chromeBefore, 'P0-08 after cancellation')};
  });
  return [];
}
