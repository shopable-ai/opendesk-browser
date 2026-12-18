import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

const trigger = '#import-cookies';
const confirm = '#sidebar-tool-action-continue';
const cancel = '#sidebar-tool-action-cancel';
const stopNotice = '后续写入已停止，请核对 Cookie Editor 中的实际记录。';
const unknownNotice = '导入回执未确认，请核对 Cookie Editor 中的实际记录。';
const revokedNotice = 'Chrome Cookie 权限已撤销，旧数据已清除。';
const grantNotice = '请先在 Cookie Editor 中完成 Cookie 写入授权，再从网页重新发起导入。';
const receiptBudgetMs = 18_000;
const row = id => ({name: 'od_page_import_interrupt_' + id, value: 'synthetic-' + id, hostOnly: true, path: '/'});
const revokedRow = row('revoked');
const readbackRows = [row('readback_first'), row('readback_next')];
const receiptRows = [row('receipt_first'), row('receipt_next')];
const receiptRecovery = row('receipt_recovery');
const revokeRoute = '/native-interruption/revoke';
const revokeRecoveryRoute = '/native-interruption/revoke-recovery';
const readbackRoute = '/native-interruption/readback';
const readbackRecoveryRoute = '/native-interruption/readback-recovery';
const receiptRoute = '/native-interruption/receipt';
const receiptRecoveryRoute = '/native-interruption/receipt-recovery';

export const interruptionFixtures = Object.freeze({
  [revokeRoute]: [revokedRow],
  [revokeRecoveryRoute]: [revokedRow],
  [readbackRoute]: readbackRows,
  [readbackRecoveryRoute]: [readbackRows[1]],
  [receiptRoute]: receiptRows,
  [receiptRecoveryRoute]: [receiptRecovery]
});

// Runs only in the attached candidate's worker, with scope fixed to this loopback
// import. The first exact post-set getAll fails after its real set callback.
function armWorker({origin, names, failReadbackFor}) {
  const cookies = chrome.cookies;
  const originalSet = cookies.set, originalGetAll = cookies.getAll;
  const evidence = {submissions: [], writes: [], readbackFaults: []};
  const inScope = details => names.includes(details?.name) && new URL(details.url).origin === origin;
  let completed;
  function onMessage(message, sender) {
    if (message?.protocol !== 'opendesk.browser.v1' || message.kind !== 'tool' ||
        message.operation !== 'browser.cookies.setMany' || message.toolId !== 'cookie-editor' ||
        message.args?.url !== origin + '/') return;
    const source = new URL(sender.url);
    evidence.submissions.push({at: Date.now(), names: message.args.cookies.map(item => item.name),
      source: source.pathname, panelInstance: source.searchParams.get('hostInstanceId')});
  }
  function set(details, callback) {
    if (!inScope(details) || typeof callback !== 'function') return originalSet.apply(this, arguments);
    const entry = {at: Date.now(), name: details.name, storeId: details.storeId};
    evidence.writes.push(entry);
    return originalSet.call(this, details, result => {
      entry.nativeCallback = Date.now();
      entry.nativeRowReturned = result?.name === details.name;
      if (entry.nativeRowReturned && details.name === failReadbackFor) completed = entry;
      callback(result);
    });
  }
  function getAll(query, callback) {
    if (completed && evidence.readbackFaults.length === 0 && query?.name === completed.name &&
        query.domain === new URL(origin).hostname && query.path === '/' &&
        query.storeId === completed.storeId && query.partitionKey === undefined && typeof callback === 'function') {
      evidence.readbackFaults.push({at: Date.now(), query});
      throw Error('Fixture dropped the exact native post-set readback');
    }
    return originalGetAll.apply(this, arguments);
  }
  chrome.runtime.onMessage.addListener(onMessage);
  cookies.set = set;
  cookies.getAll = getAll;
  globalThis.__pageImportInterruptWorker = {evidence, restore() {
    chrome.runtime.onMessage.removeListener(onMessage);
    cookies.set = originalSet;
    cookies.getAll = originalGetAll;
    delete globalThis.__pageImportInterruptWorker;
    return cookies.set === originalSet && cookies.getAll === originalGetAll;
  }};
  return cookies.set === set && cookies.getAll === getAll;
}

// Runs in one native panel. The real MV3 worker receives and completes the
// batch. Only this panel's Promise for that exact response is interrupted.
function armPanel({origin, names, dropReceipt}) {
  const runtime = chrome.runtime;
  const original = runtime.sendMessage;
  const evidence = {confirmations: [], receipts: []};
  let release;
  function onClick(event) {
    if (event.target?.closest('#sidebar-tool-action-continue')) {
      evidence.confirmations.push({at: Date.now(), trusted: event.isTrusted, activation: navigator.userActivation.isActive});
    }
  }
  function sendMessage(message) {
    const pending = original.apply(this, arguments);
    const batch = message?.protocol === 'opendesk.browser.v1' && message.kind === 'tool' &&
      message.operation === 'browser.cookies.setMany' && message.toolId === 'cookie-editor' &&
      message.args?.url === origin + '/' &&
      JSON.stringify(message.args.cookies?.map(item => item.name)) === JSON.stringify(names);
    if (!batch) return pending;
    return pending.then(reply => {
      const receipt = {at: Date.now(), ok: reply?.ok, saved: reply?.data?.saved, verified: reply?.data?.verified,
        stopped: reply?.data?.stopped, codes: reply?.data?.results?.map(item => item.code ?? null),
        held: dropReceipt && evidence.receipts.length === 0};
      evidence.receipts.push(receipt);
      if (!receipt.held) return reply;
      return new Promise((_, reject) => { release = () => {
        receipt.transportRejectedAt = Date.now();
        release = null;
        reject(Error('Fixture disconnected delivery of the completed native batch reply'));
      }; });
    });
  }
  document.addEventListener('click', onClick, true);
  runtime.sendMessage = sendMessage;
  globalThis.__pageImportInterruptPanel = {evidence, disconnect() { if (release) { release(); return true; } }, restore() {
    if (release) release();
    document.removeEventListener('click', onClick, true);
    runtime.sendMessage = original;
    delete globalThis.__pageImportInterruptPanel;
    return runtime.sendMessage === original;
  }};
  return runtime.sendMessage === sendMessage;
}

export async function runCases({stage, load, click, press, read, until, requestReview, freshSourceWindow,
  openSide, focusSource, nativePanels, nativeRoute, windowFor, attach, targets, pageRead, sideRead, cookieReadback,
  observeCookies, noPreview, review, notice, visible, cookieConsent, grant, capture, getPage, getSide, setPage,
  setSide, client, worker, origin, expected, interruption}) {
  assert([undefined, 'revoke', 'readback', 'receipt'].includes(interruption), 'Unknown native interruption case');
  const selected = name => interruption === undefined || interruption === name;
  const url = new URL(origin);
  assert(url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.port && url.origin === origin,
    'Interruption fixtures require the disposable HTTP loopback origin');
  const workerRead = expression => read(worker, expression);
  const permissionPattern = 'http://127.0.0.1/*';
  const extensionId = await workerRead('chrome.runtime.id');
  const workerProbe = 'globalThis.__pageImportInterruptWorker';
  const panelProbe = 'globalThis.__pageImportInterruptPanel';
  const permissionProbe = 'globalThis.__pageImportInterruptPermissions';
  const invoke = (fn, args) => '(' + fn.toString() + ')(' + JSON.stringify(args) + ')';
  const workerEvidence = () => workerRead(workerProbe + '.evidence');
  const panelEvidence = () => sideRead(panelProbe + '.evidence');
  const relay = () => pageRead('({url:location.href,clicks:fixtureClicks,statuses:fixtureStatuses})');
  const closeWindow = windowId => workerRead('chrome.windows.remove(' + windowId + ')');
  const rawJar = () => observeCookies();

  function restoreDriverSessions() {
    const page = getPage(), side = getSide();
    return () => { setPage(page); setSide(side); };
  }

  async function assertJar(before, additions, label) {
    const after = await rawJar();
    const addedNames = new Set(additions.map(item => item.name));
    assert.deepEqual(after.filter(item => !addedNames.has(item.name)), before, label + ': existing native jar');
    for (const item of additions) {
      const rows = after.filter(cookie => cookie.name === item.name);
      assert.equal(rows.length, 1, label + ': one native identity for ' + item.name);
      const [cookie] = rows;
      assert.deepEqual({value: cookie.value, domain: cookie.domain, path: cookie.path,
        httpOnly: cookie.httpOnly, partitionKey: cookie.partitionKey},
      {value: item.value, domain: url.hostname, path: '/', httpOnly: false, partitionKey: undefined});
    }
    return after;
  }
  async function removeRows(rows) {
    // A CDP delete for each synthetic name avoids all product write/retry paths.
    for (const {name} of rows) await client.send('Network.deleteCookies', {name, url: origin + '/', path: '/'}, getPage());
  }
  async function waitUnchanged(before, additions, submissions, label) {
    const end = Date.now() + 1200;
    let after;
    do {
      assert.equal(await review(), false, label + ': no unsolicited review');
      assert.equal((await workerEvidence()).submissions.length, submissions, label + ': no automatic submission');
      after = await assertJar(before, additions, label);
      await delay(100);
    } while (Date.now() < end);
    return after;
  }
  async function clickForReview(route, windowId) {
    await load(route);
    await focusSource(windowId);
    await click(getPage(), trigger);
    await until(review, 'new trusted review for ' + route);
    const input = await relay();
    assert.deepEqual(input.clicks, [true]);
    assert.deepEqual(input.statuses, ['opened']);
    return input;
  }

  async function revokeCase() {
    await cookieReadback(expected);
    const chromeBefore = await rawJar();
    const restoreSessions = restoreDriverSessions();
    // Open before the review. Mutating a background Chrome WebUI target via
    // its own session avoids switching the source tab or blurring its window.
    const settingsUrl = 'chrome://extensions/?id=' + extensionId;
    const {targetId} = await client.send('Target.createTarget', {url: settingsUrl, background: true});
    const settingsRead = async expression => read(await attach(targetId), expression);
    const configs = ['ON_CLICK', 'ON_ALL_SITES'];
    const setMode = mode => {
      assert(configs.includes(mode));
      return settingsRead('new Promise((resolve,reject)=>chrome.developerPrivate.updateExtensionConfiguration(' +
        JSON.stringify({extensionId, hostAccess: mode}) + ',()=>{const error=chrome.runtime.lastError;' +
        'if(error)reject(Error(error.message));else resolve(true);}))');
    };
    const hostAccess = () => settingsRead('chrome.developerPrivate.getExtensionsInfo({includeDisabled:true})' +
      '.then(rows=>rows.find(item=>item.id===' + JSON.stringify(extensionId) + ')?.permissions.runtimeHostPermissions)');
    let restricted = false, windowId;
    try {
      await until(() => settingsRead('location.href===' + JSON.stringify(settingsUrl) +
        '&&Boolean(chrome.developerPrivate?.updateExtensionConfiguration)'), 'Chrome extension settings API');
      const settingsBefore = await hostAccess();
      assert.equal(settingsBefore?.hostAccess, 'ON_ALL_SITES', 'Fresh candidate needs original Chrome all-sites access');
      const panel = await requestReview(revokeRoute);
      windowId = panel.sourceWindowId;
      assert.equal(await grant(), true);
      const localGrant = await workerRead('(async()=>{const key="opendesk.browser.context-menu-grants.v1";' +
        'const row=(await chrome.storage.local.get(key))[key]?.["cookie-editor"];' +
        'return row?.cookieAllSites?.write===true?"all-sites":"this-site";})()');
      const requests = {api: {permissions: ['cookies']}, loopbackHost: {origins: [permissionPattern]},
        pageImport: {permissions: ['cookies'], origins: localGrant === 'all-sites' ? ['http://*/*', 'https://*/*'] : [permissionPattern]}};
      const permissionState = () => workerRead('(async()=>{const requests=' + JSON.stringify(requests) + ';' +
        'const entries=await Promise.all(Object.entries(requests).map(async ([key,value])=>[key,await chrome.permissions.contains(value)]));' +
        'return {contains:Object.fromEntries(entries),getAll:await chrome.permissions.getAll(),events:' + permissionProbe + '?.events};})()');
      assert.equal(await workerRead('(()=>{const events=[];const removed=value=>events.push({event:"onRemoved",at:Date.now(),...value});' +
        'const added=value=>events.push({event:"onAdded",at:Date.now(),...value});chrome.permissions.onRemoved.addListener(removed);' +
        'chrome.permissions.onAdded.addListener(added);' + permissionProbe + '={events,restore(){chrome.permissions.onRemoved.removeListener(removed);' +
        'chrome.permissions.onAdded.removeListener(added);}};return true;})()'), true);
      assert.equal(await workerRead(invoke(armWorker, {origin, names: [revokedRow.name]})), true);
      const before = await permissionState();
      assert.deepEqual(before.contains, {api: true, loopbackHost: true, pageImport: true});
      const chromeBeforeRevoke = await assertJar(chromeBefore, [], 'review before revoke');
      await focusSource(windowId);
      assert.equal(await review(), true, 'Review still visible immediately before changing host access');
      restricted = true;
      assert.equal(await setMode('ON_CLICK'), true);
      const removed = await until(async () => {
        const state = await permissionState();
        if (!state.contains.loopbackHost && !state.contains.pageImport &&
            state.events.some(event => event.event === 'onRemoved' &&
              event.origins?.some(pattern => [permissionPattern, '<all_urls>', 'http://*/*'].includes(pattern)))) return state;
      }, 'Chrome host access removed and onRemoved emitted');
      assert.deepEqual(removed.contains, {api: true, loopbackHost: false, pageImport: false});
      const settingsRemoved = await hostAccess();
      assert.equal(settingsRemoved.hostAccess, 'ON_CLICK');
      await until(async () => !await review() && (await notice(revokedNotice) || await notice(grantNotice)),
        'old review dismissed with revocation or authorization guidance');
      const guidance = await notice(grantNotice) ? grantNotice : revokedNotice;
      const screenshot = await capture('p0-10-chrome-host-access-removed');
      const chromeWhileRevoked = await waitUnchanged(chromeBefore, [], 0, 'removed Chrome host access');
      const routeWhileRevoked = await nativeRoute(windowId);
      assert.equal(routeWhileRevoked.focused, true, 'Source still focused during settings mutation');

      assert.equal(await setMode('ON_ALL_SITES'), true);
      const restored = await until(async () => {
        const state = await permissionState();
        if (state.contains.pageImport && state.contains.loopbackHost &&
            state.events.some(event => event.event === 'onAdded')) return state;
      }, 'Chrome original host access restored and onAdded emitted');
      restricted = false;
      const settingsRestored = await hostAccess();
      assert.equal(settingsRestored.hostAccess, settingsBefore.hostAccess);
      assert.deepEqual(restored.contains, before.contains);
      if (!await grant()) {
        await until(cookieConsent, 'original Cookie Editor authorization after Chrome recovery');
        await click(getSide(), '#sidebar-tool-cookie-consent-allow');
        await until(grant, 'Cookie Editor write authorization restored');
      }
      const chromeRestored = await waitUnchanged(chromeBefore, [], 0, 'restored without a new web action');
      assert.deepEqual((await relay()).clicks, [true], 'Restore alone did not reactivate the original action');
      const freshRelay = await clickForReview(revokeRecoveryRoute, windowId);
      const chromeFreshReview = await assertJar(chromeBefore, [], 'fresh review still has zero writes');
      await click(getSide(), cancel);
      await until(async () => !await review(), 'fresh review explicitly cancelled');
      const chromeAfter = await waitUnchanged(chromeBefore, [], 0, 'recovery after fresh Cancel');
      return {panel, settingsUrl, chromeBefore, chromeBeforeRevoke, chromeWhileRevoked, chromeRestored, chromeFreshReview,
        chromeAfter, permissions: {requests, before, removed, restored}, settings: {settingsBefore, settingsRemoved, settingsRestored},
        routeWhileRevoked, guidance, screenshot, freshRelay, worker: await workerEvidence()};
    } finally {
      if (restricted) await setMode('ON_ALL_SITES');
      if (await workerRead('Boolean(' + workerProbe + ')')) assert.equal(await workerRead(workerProbe + '.restore()'), true);
      await workerRead(permissionProbe + '?.restore(); delete ' + permissionProbe);
      await client.send('Target.closeTarget', {targetId});
      if (windowId !== undefined) await closeWindow(windowId);
      restoreSessions();
    }
  }

  async function reopenWithoutWebAction(windowId, oldPanelUrl) {
    const prior = new Set((await nativePanels()).map(item => item.documentId));
    await workerRead('chrome.sidePanel.close({windowId:' + windowId + '})');
    await until(async () => !(await nativePanels()).some(item => item.documentUrl === oldPanelUrl), 'original native sidebar unloaded');
    // Chrome requires a trusted input in an extension document for this API.
    // The static icon document has no product code and issues no import request.
    const helperUrl = await workerRead('chrome.runtime.getURL(chrome.runtime.getManifest().icons[16])');
    const {targetId} = await client.send('Target.createTarget', {url: helperUrl, newWindow: true});
    let gesture;
    try {
      const session = await attach(targetId);
      const helperRead = expression => read(session, expression);
      await until(() => helperRead('location.href===' + JSON.stringify(helperUrl) +
        '&&Boolean(document.body&&globalThis.chrome?.sidePanel?.open)'), 'extension icon document for native reopen');
      await helperRead('(()=>{const button=document.createElement("button");button.id="reopen-native-side-panel";' +
        'button.style="position:fixed;left:20px;top:20px;z-index:999";button.textContent="Reopen native test panel";' +
        'button.addEventListener("click",event=>{const result={trusted:event.isTrusted,activation:navigator.userActivation.isActive};' +
        'globalThis.reopenGesture=result;chrome.sidePanel.open({windowId:' + windowId + '}).then(()=>result.opened=true,' +
        'error=>{result.opened=false;result.error=error.message;});},{once:true});document.body.append(button);})()');
      await client.send('Page.bringToFront', {}, session);
      await click(session, '#reopen-native-side-panel');
      gesture = await until(() => helperRead('typeof globalThis.reopenGesture?.opened==="boolean"&&reopenGesture'), 'native reopen result');
      assert.deepEqual(gesture, {trusted: true, activation: true, opened: true});
    } finally {
      await client.send('Target.closeTarget', {targetId});
    }
    await focusSource(windowId);
    const path = new URL(oldPanelUrl).pathname;
    const context = await until(async () => (await nativePanels()).find(item => item.documentUrl &&
      !prior.has(item.documentId) && new URL(item.documentUrl).pathname === path), 'new native SIDE_PANEL document');
    const target = await until(async () => (await targets()).find(item => item.url === context.documentUrl), 'new native sidebar CDP target');
    setSide(await attach(target.targetId));
    const actualWindow = context.windowId >= 0 ? context.windowId : await sideRead('chrome.windows.getCurrent().then(w=>w.id)');
    assert.equal(actualWindow, windowId);
    return {windowId, contextType: context.contextType, documentId: context.documentId, documentUrl: context.documentUrl, gesture};
  }

  async function unknownCase({route, rows, recoveryRoute, recoveryRow, lost}) {
    await cookieReadback(expected);
    const chromeBefore = await rawJar();
    const restoreSessions = restoreDriverSessions();
    const panel = await requestReview(route);
    const windowId = panel.sourceWindowId;
    const scopedRows = [...new Set([...rows, recoveryRow])];
    const names = rows.map(item => item.name);
    const applied = lost ? rows : rows.slice(0, 1);
    const outcomeNotice = lost ? unknownNotice : stopNotice;
    const stageId = lost ? 'p0-11-lost-receipt' : 'p0-11-readback-unknown';
    const originalSide = getSide();
    let cleaned = false;
    try {
      const oldPanelUrl = await sideRead('location.href');
      assert.equal(await workerRead(invoke(armWorker, {origin, names: scopedRows.map(item => item.name),
        failReadbackFor: lost ? null : names[0]})), true);
      assert.equal(await sideRead(invoke(armPanel, {origin, names, dropReceipt: lost})), true);
      const chromeBeforeConfirm = await assertJar(chromeBefore, [], 'review before trusted confirmation');
      assert.deepEqual((await workerEvidence()).submissions, []);
      await click(getSide(), confirm);
      let originalPanel = await until(async () => {
        const evidence = await panelEvidence();
        if (evidence.receipts.length === 1) return evidence;
      }, 'worker actual batch response reached receipt fault boundary');
      const [input] = originalPanel.confirmations;
      assert.equal(originalPanel.confirmations.length, 1);
      assert(input.trusted && input.activation, 'Browser confirmation came from a trusted active gesture');
      const [receipt] = originalPanel.receipts;
      assert.equal(receipt.ok, true, 'Native Host returned an actual batch result');
      const afterReceipt = await workerEvidence();
      assert.deepEqual(afterReceipt.submissions.map(item => item.names), [names]);
      assert.deepEqual(afterReceipt.writes.map(item => item.name), applied.map(item => item.name));
      assert(afterReceipt.writes.every(item => item.nativeRowReturned && item.nativeCallback >= item.at));
      if (lost) {
        assert.equal(receipt.held, true);
        assert.equal(receipt.verified, rows.length);
        assert.equal(afterReceipt.readbackFaults.length, 0);
      } else {
        assert.equal(receipt.stopped, true);
        assert.equal(receipt.verified, 0);
        assert.deepEqual(receipt.codes, ['E_OUTCOME_UNKNOWN']);
        assert.equal(afterReceipt.readbackFaults.length, 1);
        assert(afterReceipt.readbackFaults[0].at >= afterReceipt.writes[0].nativeCallback);
      }
      const chromeAfterEffect = await assertJar(chromeBefore, applied, 'browser jar after actual submission');
      const deadline = receipt.at + receiptBudgetMs + 1000;
      let silentNoticeAt = null;
      let transportRejected = false;
      let silentObservation;
      if (lost) {
        do {
          if (await notice(unknownNotice)) { silentNoticeAt = Date.now(); break; }
          assert.equal((await workerEvidence()).submissions.length, 1, 'Held receipt did not trigger a replay');
          await delay(125);
        } while (Date.now() < deadline);
        silentObservation = {at: Date.now(), reviewVisible: await review(),
          worker: await workerEvidence(), cookies: await assertJar(chromeBefore, applied, 'withheld receipt observation')};
        // Complete the transport-loss branch even if the product never times
        // out silently. Retain a distinct conformance failure for that gap.
        if (silentNoticeAt === null) {
          transportRejected = await sideRead(panelProbe + '.disconnect()');
          assert.equal(transportRejected, true, 'Only the withheld reply was disconnected');
        }
      }
      await until(() => notice(outcomeNotice), outcomeNotice);
      originalPanel = await panelEvidence();
      const screenshot = await capture(stageId);
      const chromeAfterFeedback = await waitUnchanged(chromeBefore, applied, 1, 'unknown result before close');
      const beforeReopenRelay = await relay();
      assert.deepEqual(beforeReopenRelay.clicks, [true]);
      assert.deepEqual(beforeReopenRelay.statuses, ['opened']);
      const reopened = await reopenWithoutWebAction(windowId, oldPanelUrl);
      const chromeAfterReopen = await waitUnchanged(chromeBefore, applied, 1, 'reopen without new web action');
      const routeAfterReopen = await nativeRoute(windowId);
      assert.equal(routeAfterReopen.pending, false);
      await load('/away');
      await load(route);
      await focusSource(windowId);
      assert.deepEqual((await relay()).clicks, []);
      const chromeAfterWebReturn = await waitUnchanged(chromeBefore, applied, 1, 'returning to original webpage');
      // The preceding independent jar read is the reconciliation. Only a new
      // user page action with updated JSON may issue a second submission.
      const recoveryRelay = await clickForReview(recoveryRoute, windowId);
      const chromeBeforeRecovery = await assertJar(chromeBefore, applied, 'updated fixture before recovery confirmation');
      await click(getSide(), confirm);
      await until(() => notice('已核实写入 1 条，跳过已有 0 条。'), 'newly confirmed recovery batch receipt');
      const chromeAfter = await waitUnchanged(chromeBefore, [...applied, recoveryRow], 2, 'successful manual recovery');
      await cookieReadback([...expected, ...applied, recoveryRow]);
      const finalWorker = await workerEvidence();
      assert.deepEqual(finalWorker.submissions.map(item => item.names), [names, [recoveryRow.name]]);
      assert.deepEqual(finalWorker.writes.map(item => item.name), [...applied, recoveryRow].map(item => item.name));
      const evidence = {panel, reopened, routeAfterReopen, originalPanel, workerAfterReceipt: afterReceipt, finalWorker,
        chromeBefore, chromeBeforeConfirm, chromeAfterEffect, chromeAfterFeedback, chromeAfterReopen, chromeAfterWebReturn,
        chromeBeforeRecovery, chromeAfter, beforeReopenRelay, recoveryRelay, screenshot, outcomeNotice,
        ...(lost ? {silentReceipt: {waitBudgetMs: receiptBudgetMs + 1000, silentNoticeAt, transportRejected,
          observation: silentObservation}} : {})};
      await removeRows(scopedRows);
      cleaned = true;
      evidence.chromeAfterCleanup = await assertJar(chromeBefore, [], 'fixture cleanup');
      if (lost && silentNoticeAt === null) {
        const finding = new Error('The silent post-submit receipt exceeded the batch budget without an unknown-result notice.');
        finding.evidence = evidence;
        throw finding;
      }
      return evidence;
    } finally {
      if (getSide() === originalSide && await sideRead('Boolean(' + panelProbe + ')')) {
        assert.equal(await sideRead(panelProbe + '.restore()'), true);
      }
      if (await workerRead('Boolean(' + workerProbe + ')')) assert.equal(await workerRead(workerProbe + '.restore()'), true);
      if (!cleaned) await removeRows(scopedRows);
      await closeWindow(windowId);
      restoreSessions();
    }
  }

  if (selected('revoke')) {
    await stage('P0-10 Chrome site access removal retires the old review; restore requires a new page click', revokeCase);
  }
  if (selected('readback')) await stage('P0-11 committed first Cookie with unknown readback stops the batch and requires manual recovery', () =>
    unknownCase({route: readbackRoute, rows: readbackRows, recoveryRoute: readbackRecoveryRoute, recoveryRow: readbackRows[1]}));
  if (selected('receipt')) await stage('P0-11 committed batch with a lost panel receipt stays unknown and never replays', () =>
    unknownCase({route: receiptRoute, rows: receiptRows, recoveryRoute: receiptRecoveryRoute, recoveryRow: receiptRecovery, lost: true}));
}
