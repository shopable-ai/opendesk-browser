import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {manualImportFixture} from './manual-import-regression-native.mjs';
import {withChromeSiteAccess} from './page-import-ab-native-chrome.mjs';

const opener = '[aria-label="导入 Cookie"]';
const drawer = '#cookie-import-drawer[open]';
const source = '#cookie-import-source';
const submit = drawer + ' .cookie-import-actions .od-button--primary';
const cancel = drawer + ' .cookie-import-actions .od-button--secondary';
const discard = drawer + ' .cookie-import-discard button:last-child';
const grantsKey = 'opendesk.browser.context-menu-grants.v1';
const quote = JSON.stringify;
const q = selector => 'document.querySelector(' + quote(selector) + ')';
const signedOut = '模拟未登录 · 未收到测试 Cookie';
const signedIn = '模拟已登录 · 已收到测试 Cookie';

// The caller supplies the live A tab, open native Cookie Editor panel, and worker.
// Forward CDP events to manualImportFixture.onEvent before attaching the panel.
// snapshot() supplies run-prefix native rows and browser /observe JSON receipts.
// collect() owns the per-case result and should preserve the mutable evidence object.
export async function runAbManual(api) {
  const {a, b, prefix, client, worker, getPage, read, until, sample, snapshot, collect,
    checkUnchanged, snapPage, bPage} = api;
  for (const [origin, host] of [[a, '127.0.0.1'], [b, 'localhost']]) {
    const parsed = new URL(origin);
    assert(parsed.origin === origin && parsed.protocol === 'http:' && parsed.hostname === host && parsed.port,
      'Only the local synthetic A/B fixture is supported');
  }
  assert.match(prefix, /^od_ab_[a-f0-9]+$/);
  const aPattern = 'http://127.0.0.1/*';
  const bPattern = 'https://localhost/*';
  const chrome = expression => read(worker, expression);
  const identity = () => chrome('(() => {const m=chrome.runtime.getManifest();return {id:chrome.runtime.id,' +
    'name:m.name,version:m.version,required:m.host_permissions??[],optional:m.optional_host_permissions??[]};})()');
  const grants = () => chrome('(async()=>{const key=' + quote(grantsKey) + ';' +
    'const row=(await chrome.storage.local.get(key))[key]?.["cookie-editor"];' +
    'const g=row?.cookieAllSites;return {cookieEditorVersion:row?.version,allSitesWrite:g?.write===true,' +
    'storeId:g?.storeId,grantEpoch:g?.grantEpoch,cookies:await chrome.permissions.contains({permissions:["cookies"]}),' +
    'a:await chrome.permissions.contains({origins:[' + quote(aPattern) + ']}),' +
    'b:await chrome.permissions.contains({origins:[' + quote(bPattern) + ']}),' +
    'origins:(await chrome.permissions.getAll()).origins};})()');
  const ready = g => g.allSitesWrite && g.storeId && g.grantEpoch && g.cookies && g.a;
  async function requireAccess(evidence, bAccess) {
    const state = await grants();
    evidence.grants ??= state;
    assert(ready(state), 'A requires actual Cookie Editor all-sites write consent and Chrome Cookie/host access');
    if (bAccess !== undefined) assert.equal(state.b, bAccess, 'Actual Chrome permission for ' + bPattern);
    return state;
  }
  async function activeA() {
    await client.send('Page.bringToFront', {}, getPage());
    assert.equal(new URL(await read(getPage(), 'location.href')).origin, a);
    return until(async () => {
      const current = await chrome('(async()=>{const [t]=await chrome.tabs.query({active:true,lastFocusedWindow:true});' +
        'if(!t||t.incognito||new URL(t.url??"about:blank").origin!==' + quote(a) + ')return null;' +
        'const [w,f]=await Promise.all([chrome.windows.get(t.windowId),' +
        'chrome.webNavigation.getFrame({tabId:t.id,frameId:0})]);return w.focused&&f?.documentId&&' +
        'f.documentLifecycle==="active"&&f.url===t.url?{tabId:t.id,windowId:t.windowId,documentId:f.documentId,url:f.url}:null;})()');
      return current?.url === await read(getPage(), 'location.href') && current;
    }, 'active regular Chrome document A');
  }
  async function readback(evidence, label) {
    const current = evidence[label] = await snapshot();
    assert(Array.isArray(current.native) && current.native.every(row => row.name.startsWith(prefix + '_')),
      'Native observation must contain only this run’s synthetic rows');
    assert.deepEqual([current.a.host, current.b.host, current.bOtherPort.host], ['127.0.0.1', 'localhost', 'localhost']);
    for (const site of [current.a, current.b, current.bOtherPort]) {
      assert(Array.isArray(site.received) && site.received.every(row => row.name.startsWith(prefix + '_')),
        'Request observation must contain only this run’s synthetic rows');
    }
    return current;
  }
  async function unchanged(evidence, label) {
    const current = await readback(evidence, label);
    await checkUnchanged(evidence.before, current);
    return current;
  }
  async function stable(evidence, label) {
    const end = Date.now() + 1500;
    do {
      await unchanged(evidence, label);
      await delay(125);
    } while (Date.now() < end);
  }
  async function refreshB(evidence, label, expected) {
    assert.equal(new URL(await read(bPage, 'location.href')).origin, b);
    const time = await read(bPage, 'performance.timeOrigin');
    await client.send('Page.reload', {ignoreCache: true}, bPage);
    const text = await until(() => read(bPage, 'document.readyState==="complete"&&performance.timeOrigin!==' +
      quote(time) + '&&' + q('#cookie-status') + '?.textContent.trim()'), 'fresh B fixture status');
    evidence[label] = {text};
    evidence[label].screenshot = await snapPage(bPage, label);
    assert.equal(text, expected);
  }
  async function payload(name) {
    const parsed = await sample(name);
    assert(Array.isArray(parsed) && parsed.length === 1, 'One synthetic cookie per manual sample');
    const [row] = parsed;
    assert.deepEqual(row, {name: prefix + '_manual_' + name, value: 'synthetic-manual_' + name,
      domain: 'localhost', path: '/', hostOnly: true, session: true, secure: false});
    return parsed;
  }
  async function trusted(tool, selector, evidence, action) {
    const key = '__opendeskAbManualTrustedInput';
    await tool.evaluate('(() => {const button=' + q(selector) + ';globalThis.' + key + '=null;' +
      'button.addEventListener("click",event=>{globalThis.' + key + '={trusted:event.isTrusted};},{once:true,capture:true});' +
      'button.focus();})()');
    assert(await tool.focused(selector), 'Keyboard focus matches ' + action);
    await api.press(tool.panel, 'Enter');
    const click = await until(() => tool.evaluate('globalThis.' + key), 'trusted side panel action ' + action);
    (evidence.clicks ??= []).push({action, input: 'Enter', isTrusted: click.trusted});
    assert.equal(click.trusted, true, 'Native side panel trusted click ' + action);
  }
  async function stage(evidence, id, name, rows) {
    const current = await activeA();
    assert.deepEqual(current, evidence.document, 'Staging remains anchored to the original active A document');
    const tool = await manualImportFixture.bindTool(api);
    await until(async () => await tool.visible(opener) && await tool.evaluate('!' + q(opener) + '?.disabled'),
      'available trusted Cookie Editor import action');
    assert.equal(await tool.visible(drawer), false, 'Expected an empty editor before staging ' + id);
    await trusted(tool, opener, evidence, '打开导入');
    await until(async () => await tool.focused(source), 'focused import textarea');
    assert.equal(await tool.evaluate(q(source) + '?.value'), '', 'Fresh drawer contains no previous draft');
    await client.send('Input.insertText', {text: quote(rows)}, tool.panel);
    assert.equal(await tool.evaluate(q(source) + '?.value'), quote(rows));
    await until(() => tool.evaluate('(() => {const dialog=' + q(drawer) + ',button=' + q(submit) +
      ';return button?.disabled===false&&button.getBoundingClientRect().bottom<=innerHeight&&' +
      '!dialog.getAnimations().some(animation=>animation.pending||animation.playState==="running");})()'),
    'manual submit is eligible and the drawer is fully visible');
    evidence.sample = '/manual/' + name + '.json';
    evidence.draftScreenshot = await snapPage(tool.panel, id + '-draft');
    await unchanged(evidence, 'staged');
    return tool;
  }
  async function discardDraft(tool, evidence, id) {
    await trusted(tool, cancel, evidence, '取消');
    await until(async () => !await tool.visible(drawer) || await tool.visible(discard),
      'cancel closed the drawer or opened the discard confirmation');
    if (await tool.visible(discard)) {
      evidence.discardScreenshot = await snapPage(tool.panel, id + '-discard');
      await trusted(tool, discard, evidence, '放弃内容');
    }
    await until(async () => !await tool.visible(drawer), 'import drawer dismissed');
  }
  async function receipt(tool, match, evidence) {
    return until(async () => {
      const expr = selectors => 'Array.from(document.querySelectorAll(' + quote(selectors) + '))' +
        '.filter(n=>n.getClientRects().length).map(n=>n.textContent.trim())';
      const outer = await api.sideRead(expr('#sidebar-tool-status,.sidebar-tool-toast-message'));
      const inner = await tool.evaluate(expr('.cookie-import-inline-notice')).catch(() => []);
      const texts = [...outer, ...inner];
      if (evidence) evidence.receiptNotices = [...new Set([...(evidence.receiptNotices ?? []), ...texts])];
      return texts.find(text => match.test(text));
    }, 'manual import terminal side-panel receipt ' + match);
  }
  async function restrictB(evidence, id) {
    if (!(await grants()).b) return;
    await withChromeSiteAccess(api, evidence.extension.id, evidence.restrict, async ui => {
      if (ui.initial.mode === ui.all) {
        await ui.chooseMode(ui.specific);
        await ui.allowSite('http://127.0.0.1', id + '-chrome-allow-a');
      } else {
        assert.equal(ui.initial.mode, ui.specific, 'Chrome must support per-site access');
        await ui.removeSite(bPattern);
      }
      await until(async () => {const g = evidence.lastGrantReadback = await grants(); return ready(g) && !g.b;},
        'Chrome retains A while withholding HTTPS B', 6000);
    });
  }
  async function restoreB(evidence, id, previousMode) {
    await withChromeSiteAccess(api, evidence.extension.id, evidence.restore, async ui => {
      try {
        if (!(await grants()).b) {
          await ui.allowSite('https://localhost', id + '-chrome-restore-b');
          evidence.restore.afterDialog = await until(async () => {const g = evidence.restore.lastGrantReadback = await grants(); return ready(g) && g.b && g;},
            'actual Chrome B host permission restored by the Add Site dialog', 6000);
        }
      } finally {
        if (previousMode === ui.all) await ui.chooseMode(ui.all);
      }
    });
    evidence.restoredGrants = await until(async () => {const g = await grants(); return ready(g) && g.b && g;},
      'A and B permissions restored', 6000);
    assert(ready(evidence.restoredGrants) && evidence.restoredGrants.b,
      'A write access and HTTPS B access both present after restoration');
  }
  const record = async (id, run) => collect(id, async evidence => {
    evidence.requirements = {a, b, aPattern, bPattern, prefix};
    try {
      evidence.extension = await identity();
      evidence.document = await activeA();
      await api.dismissToasts();
      await run(evidence);
      return evidence;
    } catch (error) {
      evidence.failure = String(error.message ?? error);
      await readback(evidence, 'failureSnapshot').catch(failure => {
        evidence.failureSnapshotError = String(failure.message ?? failure);
      });
      throw error;
    }
  });

  await record('M01', async evidence => {
    const initial = await requireAccess(evidence);
    const rows = await payload('denied');
    evidence.restrict = {};
    evidence.restore = {};
    let tool;
    let restoreNeeded = !initial.b;
    try {
      await refreshB(evidence, 'M01-b-before', signedOut);
      await readback(evidence, 'before');
      try {
        await restrictB(evidence, 'M01');
        evidence.beforeSubmitGrants = await requireAccess(evidence, false);
      } catch (error) {
        evidence.status = 'NOT_TESTED';
        evidence.reason = 'Chrome did not establish independent A access and HTTPS B denial: ' + error.message;
        evidence.observedAfterRestriction = await grants();
        return;
      } finally {
        restoreNeeded ||= Boolean(evidence.restrict.actions?.length);
      }
      tool = await stage(evidence, 'M01', 'denied', rows);
      await trusted(tool, submit, evidence, '确认导入');
      evidence.receipt = await receipt(tool, /本次未导入 Cookie|无法导入.*网站授权|未写入任何 Cookie/);
      evidence.receiptScreenshot = await snapPage(tool.panel, 'M01-denied-receipt');
      evidence.deniedGrants = await requireAccess(evidence, false);
      evidence.chromePromptDeny = {status: 'NOT_TESTED', reason: evidence.extension.required.includes('<all_urls>') &&
        evidence.extension.optional.length === 0
        ? 'Loaded manifest declares required <all_urls> and no optional hosts. The trusted manual submit returned its missing-access receipt; it does not request B access. R23 AX matches only the Native Messaging prompt.'
        : 'Trusted submit returned missing-access feedback without a B permission prompt.'};
      await unchanged(evidence, 'denied');
      evidence.missingPermission = {status: 'PASS'};
    } finally {
      if (restoreNeeded) await restoreB(evidence, 'M01', evidence.restrict.initial?.mode);
      if (tool) {
        await stable(evidence, 'afterRestore');
        evidence.oldSubmissionAfterRestore = {status: 'PASS', observationMs: 1500};
        const current = await manualImportFixture.bindTool(api);
        if (await current.visible(drawer)) await discardDraft(current, evidence, 'M01-cleanup');
      }
    }
    await refreshB(evidence, 'M01-b-after-restore', signedOut);
  });

  await record('M02', async evidence => {
    await requireAccess(evidence);
    await readback(evidence, 'before');
    const tool = await stage(evidence, 'M02', 'cancel', await payload('cancel'));
    await discardDraft(tool, evidence, 'M02');
    await stable(evidence, 'afterCancel');
    await refreshB(evidence, 'M02-b-after', signedOut);
  });

  await record('M03', async evidence => {
    const state = await requireAccess(evidence);
    await readback(evidence, 'before');
    await stage(evidence, 'M03', 'stale', await payload('stale'));
    await client.send('Page.reload', {ignoreCache: true}, getPage());
    evidence.newDocument = await until(async () => {
      const next = await activeA();
      return next.documentId !== evidence.document.documentId && next;
    }, 'new native Chrome document after A reload');
    assert.deepEqual([evidence.newDocument.tabId, evidence.newDocument.windowId, evidence.newDocument.url],
      [evidence.document.tabId, evidence.document.windowId, evidence.document.url]);
    async function clearedDraft() {
      const tool = await manualImportFixture.bindTool(api);
      await until(async () => !await tool.visible(drawer) || await tool.evaluate(
        q(source) + '?.value===""&&!document.querySelector(".cookie-import-selected")'),
      'reload cleared the stale JSON and selected file');
      return tool;
    }
    let tool = await clearedDraft();
    evidence.afterReloadScreenshot = await snapPage(tool.panel, 'M03-after-A-reload');
    await stable(evidence, 'afterReload');
    evidence.reload = {status: 'PASS'};
    // The reload is observed before a separate real Chrome B permission round trip.
    evidence.restrict = {};
    evidence.restore = {};
    try {
      if (state.b) await restrictB(evidence, 'M03');
      evidence.withheldGrants = await requireAccess(evidence, false);
      evidence.staleGrantRestoration = {status: 'PENDING'};
    } catch (error) {
      evidence.staleGrantRestoration = {status: 'NOT_TESTED', reason: error.message};
    } finally {
      if (!state.b || evidence.restrict.actions?.length) await restoreB(evidence, 'M03', evidence.restrict.initial?.mode);
    }
    tool = await clearedDraft();
    await stable(evidence, 'afterRestore');
    if (evidence.staleGrantRestoration.status === 'PENDING') evidence.staleGrantRestoration.status = 'PASS';
    if (await tool.visible(drawer)) await discardDraft(tool, evidence, 'M03-cleared-drawer');
    await until(async () => await tool.visible(opener) && await tool.evaluate(q(opener) + '?.disabled===false'),
      'new A document is ready for a fresh import');
    await trusted(tool, opener, evidence, '重新打开导入');
    await until(() => tool.focused(source), 'fresh import opens on replacement document');
    assert.equal(await tool.evaluate(q(source) + '?.value'), '');
    evidence.freshScreenshot = await snapPage(tool.panel, 'M03-fresh-draft');
    await discardDraft(tool, evidence, 'M03-cleanup');
    await unchanged(evidence, 'afterFreshDrawer');
    await refreshB(evidence, 'M03-b-after', signedOut);
  });

  await record('M04', async evidence => {
    const access = await requireAccess(evidence, true);
    const rows = await payload('allowed');
    const [expected] = rows;
    await refreshB(evidence, 'M04-b-before', signedOut);
    const before = await readback(evidence, 'before');
    assert(!before.native.some(row => row.name === expected.name), 'M04 uses a fresh synthetic identity');
    const tool = await stage(evidence, 'M04', 'allowed', rows);
    assert.deepEqual(await activeA(), evidence.document);
    evidence.beforeSubmitGrants = await requireAccess(evidence, true);
    assert.deepEqual(evidence.beforeSubmitGrants, access, 'Original all-sites write grant and Store still apply');
    const observedReceipt = receipt(tool, /已确认导入 1 条 Cookie|结果未确认/, evidence).then(async text => {
      evidence.receipt = text;
      evidence.receiptScreenshot = await snapPage(tool.panel, 'M04-terminal-receipt');
    }).catch(error => { evidence.receiptError = error.message; });
    await trusted(tool, submit, evidence, '确认导入');
    await until(async () => !await tool.visible(drawer), 'successful import dismissed its drawer');
    assert.deepEqual(await activeA(), evidence.document);

    const after = await readback(evidence, 'after');
    const additions = after.native.filter(row => row.name === expected.name);
    assert.equal(additions.length, 1, 'Exactly one matching independent native Cookie row');
    assert.deepEqual(after.native.filter(row => row.name !== expected.name), before.native,
      'Every other Chrome Cookie row, including A, is unchanged');
    const [row] = additions;
    assert.deepEqual([row.name, row.value, row.domain, row.path, row.secure, row.session, row.httpOnly],
      [expected.name, expected.value, expected.domain, expected.path, false, true, false]);
    assert(!row.partitionKey && !row.partitionKeyOpaque && !row.partitioned, 'CDP readback is unpartitioned');
    const query = {name: expected.name, storeId: access.storeId};
    evidence.chromeCookieReadback = await chrome('(async()=>{const query=' + quote(query) + ';' +
      'const results={}; for(const [label,read] of Object.entries({' +
      'exactUrl:()=>chrome.cookies.get({...query,url:"https://localhost/"}),' +
      'httpsList:()=>chrome.cookies.getAll({...query,url:"https://localhost/"}),' +
      'domainList:()=>chrome.cookies.getAll({...query,domain:"localhost",path:"/"})' +
      '})){try{results[label]=await read();}catch(error){results[label]={error:error.message};}} return results;})()');
    const hit = {name: expected.name, count: 1, expectedValue: true};
    assert.deepEqual(after.a, before.a, 'A sends exactly the baseline cookies');
    for (const site of ['b', 'bOtherPort']) {
      assert.deepEqual(after[site].received.filter(row => row.name === expected.name), [hit]);
      assert.deepEqual(after[site].received.filter(row => row.name !== expected.name), before[site].received);
    }
    assert.equal(after.bStatus, signedIn, 'Fresh B response reports the matching synthetic cookie');
    await refreshB(evidence, 'M04-b-after', signedIn);
    await client.send('Page.navigate', {url: b + '/observe'}, bPage);
    await until(() => read(bPage, 'location.pathname==="/observe"&&document.readyState==="complete"&&document.body.innerText.includes(' +
      quote(expected.name) + ')'), 'visible B request readback');
    evidence.observeScreenshot = await snapPage(bPage, 'M04-b-observe');
    await observedReceipt;
    const stored = evidence.chromeCookieReadback.exactUrl;
    assert(stored?.name, 'Exact native cookies.get corroborates hostOnly and Store');
    assert.deepEqual([stored.name, stored.value, stored.domain, stored.path, stored.hostOnly,
      stored.storeId, stored.secure, stored.session, stored.httpOnly],
    [expected.name, expected.value, expected.domain, expected.path, true, access.storeId, false, true, false]);
    assert(!stored.partitionKey, 'Chrome cookies readback has no partition key');
    assert.match(evidence.receipt ?? '', /已确认导入 1 条 Cookie/,
      'Successful manual write must have a visible side-panel receipt: ' + evidence.receiptNotices?.join(' | '));
  });
}
