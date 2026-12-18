import assert from 'node:assert/strict';
import {manualImportFixture} from './manual-import-regression-native.mjs';

const trigger = '#import-cookies';
const cancel = '#sidebar-tool-action-cancel';
const blocked = '请先完成侧栏中的操作或保存草稿，再从网页发起导入。';
const expired = '网页导入已过期，请重新点击网页上的导入按钮。';
const protocol = 'opendesk.cookie-import.v1';
const draft = '#opendesk-cookie-attribute-key';
const draftName = 'od_fixture_uncommitted_draft';
const enableToggle = '#sidebar-tool-enable';
const installGuidance = '请先在「扩展」中安装并启用 Cookie Editor，再从网页发起导入。';
const writeGuidance = '请先在 Cookie Editor 中完成 Cookie 写入授权，再从网页重新发起导入。';

export async function runCases(api) {
  const {stage, load, click, until, requestReview, focusSource, nativePanels, pageRead, sideRead, cookieReadback,
    observeCookies, review, notice, visible, cookieConsent, grant, capture, getPage, getSide,
    setPage, setSide, client, expected} = api;
  const snapshot = async () => (await observeCookies())
    .filter(row => ['127.0.0.1', '.127.0.0.1', 'localhost', '.localhost'].includes(row.domain) ||
      row.name.startsWith('od_page_import_') || row.name.startsWith('od_fixture_'))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  async function panelDocument() {
    const url = await sideRead('location.href');
    const panels = (await nativePanels()).filter(item => item.documentUrl === url);
    assert.equal(panels.length, 1, 'One live native panel context for this endpoint');
    assert.equal(panels[0].contextType, 'SIDE_PANEL');
    return panels[0].documentId;
  }
  const cancelFocused = () => sideRead('document.activeElement?.id===' + JSON.stringify(cancel.slice(1)));
  const closePreview = async () => {
    await click(getSide(), cancel);
    await until(async () => !await review(), 'close the current webpage preview');
  };
  const openAgain = async (windowId, clickCount) => {
    await focusSource(windowId);
    await click(getPage(), trigger);
    await until(review, 'new native preview after a distinct webpage click');
    await until(cancelFocused, 'new native review defaults to Cancel');
    assert.deepEqual(await pageRead('fixtureClicks'), Array(clickCount).fill(true));
  };
  const stable = async (before, label) => {
    const observed = await snapshot();
    assert.deepEqual(observed, before, label);
    await cookieReadback(expected);
    return observed;
  };

  await stage('P1-01 existing native panel preserves an unsaved Cookie draft and supports a fresh request', async () => {
    const before = await snapshot();
    await cookieReadback(expected);
    const {sourceWindowId} = await requestReview('/cancel');
    const panel = await panelDocument();
    await closePreview();
    await load('/stale');
    await openAgain(sourceWindowId, 1);
    assert.equal(await panelDocument(), panel, 'List refresh and navigation retain the native side panel');
    const afterNavigation = await stable(before, 'Navigation and first preview leave the jar unchanged');
    await closePreview();

    const tool = await manualImportFixture.bindTool(api);
    await tool.click('[aria-label="新建 Cookie"]');
    await tool.click(draft);
    assert(await tool.focused(draft), 'Text input is directed to the unsaved draft');
    await client.send('Input.insertText', {text: draftName}, tool.panel);
    await until(() => tool.visible('.cookie-inline-editor .cookie-dirty-note'), 'visible unsaved Cookie draft');
    const draftIntact = () => tool.evaluate('document.querySelector(' + JSON.stringify(draft) + ')?.value===' + JSON.stringify(draftName));
    assert(await draftIntact());
    const afterDraft = await stable(before, 'Typing a draft does not write a cookie');

    await focusSource(sourceWindowId);
    await click(getPage(), trigger);
    await until(() => notice(blocked), 'native side panel rejects a request while an editor draft is open');
    assert.equal(await review(), false);
    assert.deepEqual(await pageRead('fixtureClicks'), [true, true]);
    assert(await draftIntact(), 'Busy rejection keeps the unsaved draft text');
    await tool.click(draft);
    assert(await tool.focused(draft), 'The original editor field can regain focus');
    const afterRejection = await stable(before, 'The busy rejection leaves every native row unchanged');
    const media = await capture('p1-01-draft-blocked');
    await tool.click('.cookie-inline-editor .cookie-editor-actions .od-button--secondary');
    await tool.click('.cookie-inline-editor .discard-row button:last-child');
    await until(async () => !await tool.visible(draft), 'discard the original unsaved draft');
    await openAgain(sourceWindowId, 3);
    assert.equal(await panelDocument(), panel, 'Recovery uses the same native side panel');
    const afterRetry = await stable(before, 'Reopening a fresh preview does not write either draft');
    await closePreview();
    return {sourceWindowId, sameNativePanel: true, draftPreserved: true, draftFocusReusable: true,
      defaultPreviewFocus: 'cancel', media,
      cookieEvidence: {before, afterNavigation, afterDraft, afterRejection, afterRetry,
        after: await stable(before, 'The final cancellation leaves Chrome unchanged')}};
  });

  await stage('P1-01 existing native confirmation rejects a second request and can be reopened after cancellation', async () => {
    const before = await snapshot();
    await cookieReadback(expected);
    const {sourceWindowId} = await requestReview('/cancel');
    const panel = await panelDocument();
    await until(cancelFocused, 'first Cancel receives initial native focus');
    const firstReview = await sideRead('document.querySelector(' + JSON.stringify(cancel) + ')?.closest(".od-confirm-dialog")?.innerText');
    const afterFirstPreview = await stable(before, 'Initial webpage review does not write');
    await focusSource(sourceWindowId);
    await click(getPage(), trigger);
    const busy = await until(async () => {
      if (await notice(blocked)) return 'side panel busy notice';
      if (await pageRead('fixtureStatuses.includes("busy")')) return 'relay busy';
    }, 'a second trusted request is refused while a confirmation is open');
    assert.deepEqual(await pageRead('fixtureClicks'), [true, true]);
    assert(await review(), 'The first confirmation remains available');
    assert.equal(await sideRead('document.querySelector(' + JSON.stringify(cancel) + ')?.closest(".od-confirm-dialog")?.innerText'), firstReview);
    const afterBusy = await stable(before, 'A repeat request leaves the original confirmation and Chrome jar unchanged');
    await closePreview();
    await openAgain(sourceWindowId, 3);
    assert.equal(await panelDocument(), panel, 'Retry reuses the same native panel');
    await closePreview();
    return {sourceWindowId, busy, sameNativePanel: true, defaultPreviewFocus: 'cancel',
      cookieEvidence: {before, afterFirstPreview, afterBusy,
        after: await stable(before, 'Both cancellations and fresh retry leave Chrome unchanged')}};
  });

  await stage('P1-03 unclaimed webpage request is busy then expires before a fresh native preview', async () => {
    const before = await snapshot();
    await cookieReadback(expected);
    const {sourceWindowId} = await requestReview('/cancel');
    const panel = await panelDocument();
    await closePreview();
    await load('/stale');
    const arm = '(() => {const runtime=chrome.runtime, original=runtime.sendMessage;' +
      'const control={held:0,released:false,release:null};globalThis.__odDeferredPageClaim=control;' +
      'function guarded(...args){const msg=args[0];' +
      'if(!control.held&&msg?.protocol===' + JSON.stringify(protocol) + '&&msg.action==="claim"){' +
      'control.held=1;return new Promise((resolve,reject)=>{control.release=()=>{' +
      'if(control.released)return;control.released=true;' +
      'Promise.resolve().then(()=>Reflect.apply(original,runtime,args)).then(resolve,reject);};});}' +
      'return Reflect.apply(original,runtime,args);}' +
      'control.restore=()=>{runtime.sendMessage=original;control.release?.();delete globalThis.__odDeferredPageClaim;};' +
      'runtime.sendMessage=guarded;return runtime.sendMessage===guarded;})()';
    const armed = await sideRead(arm);
    assert.equal(armed, true, 'Fixture intercepts only the next native claim call');
    try {
      await focusSource(sourceWindowId);
      await click(getPage(), trigger);
      await until(() => sideRead('globalThis.__odDeferredPageClaim?.held===1'), 'native panel attempts first claim');
      const heldAt = performance.now();
      await until(() => pageRead('fixtureStatuses.includes("opened")'), 'source reports the panel opened');
      await click(getPage(), trigger);
      await until(() => pageRead('fixtureStatuses.includes("busy")'), 'unclaimed relay reports busy to the second real click');
      assert.deepEqual(await pageRead('fixtureClicks'), [true, true]);
      const whileBusy = await stable(before, 'While first request remains unclaimed, nothing is written');
      let observedWhileHeld = 0;
      await until(async () => {
        assert.equal(await review(), false, 'Held claim never opens a stale preview');
        assert.deepEqual(await snapshot(), before, 'No native effects during the unclaimed interval');
        observedWhileHeld++;
        return performance.now() - heldAt >= 30500;
      }, '30-second relay expiry to elapse', 35000);
      const heldMs = Math.round(performance.now() - heldAt);
      await sideRead('globalThis.__odDeferredPageClaim.release();true');
      await until(() => notice(expired), 'unmocked worker rejects the released expired claim');
      assert.equal(await review(), false);
      const afterExpiry = await stable(before, 'The expired native claim leaves the jar unchanged');
      await openAgain(sourceWindowId, 3);
      assert.equal(await panelDocument(), panel, 'Fresh request opens in the same native side panel');
      await closePreview();
      return {sourceWindowId, heldMs, observedWhileHeld, fixtureInjection: 'Delay exactly one native runtime claim, then call the original API',
        statuses: await pageRead('fixtureStatuses'),
        cookieEvidence: {before, whileBusy, afterExpiry, after: await stable(before, 'A fresh preview and cancel leave Chrome unchanged')}};
    } finally {
      await sideRead('globalThis.__odDeferredPageClaim?.restore()');
    }
  });

  await stage('P1-02 disabling Cookie Editor invalidates a different native panel and enable requires a fresh webpage click', async () => {
    const before = await snapshot();
    await cookieReadback(expected);
    const manager = await requestReview('/cancel');
    const managerPage = getPage();
    const managerSide = getSide();
    await closePreview();
    const source = await requestReview('/stale');
    const sourcePage = getPage();
    const sourceSide = getSide();
    const sourceDocument = await panelDocument();
    assert.notEqual(source.sourceWindowId, manager.sourceWindowId);
    const beforeDisable = await stable(before, 'The outstanding review has no native write effects');
    const switchTo = async (binding, page, side) => {
      setPage(page);
      setSide(side);
      await focusSource(binding.sourceWindowId);
    };
    const toggleState = checked => sideRead(visible(enableToggle + '[aria-checked="' + checked + '"]:not(:disabled)'));

    await switchTo(manager, managerPage, managerSide);
    await click(getSide(), '#sidebar-tool-settings-open');
    await until(() => toggleState(true), 'enabled Cookie Editor switch in the original settings UI');
    await click(getSide(), enableToggle);
    await until(() => toggleState(false), 'Cookie Editor is disabled by the original settings UI');
    const afterDisable = await stable(before, 'Disabling Cookie Editor does not modify cookies');
    await switchTo(source, sourcePage, sourceSide);
    await until(async () => !await review() && !await sideRead(visible('#sidebar-tool-frame iframe')),
      'disabling Cookie Editor removes the other panel’s stale review and tool frame');
    assert.equal(await panelDocument(), sourceDocument, 'The review disappears inside the same native panel');
    await click(getPage(), trigger);
    await until(() => notice(installGuidance), 'disabled tool guides the user back to Extensions');
    assert.deepEqual(await pageRead('fixtureClicks'), [true, true]);
    assert.equal(await review(), false);
    const disabledMedia = await capture('p1-02-disabled-guidance');
    const whileDisabled = await stable(before, 'Request while disabled leaves native cookies unchanged');

    await switchTo(manager, managerPage, managerSide);
    await until(() => toggleState(false), 'disabled switch remains available in settings');
    await click(getSide(), enableToggle);
    await until(() => toggleState(true), 'Cookie Editor has been re-enabled in settings');
    await switchTo(source, sourcePage, sourceSide);
    const afterEnable = await stable(before, 'Enable does not replay a dismissed review or write cookies');
    assert.equal(await review(), false, 'The disabled preview does not return on enable');
    let neededReauthorization = false;
    await click(getPage(), trigger);
    const next = await until(async () => {
      if (await review()) return 'preview';
      if (await cookieConsent()) return 'consent';
      if (await notice(writeGuidance)) return 'authorization';
    }, 'fresh webpage click after re-enable opens review or existing consent UI');
    if (next !== 'preview') {
      neededReauthorization = true;
      const allow = '#sidebar-tool-cookie-consent-allow';
      if (!await cookieConsent()) {
        const siteToggle = '#sidebar-tool-cookie-site-toggle';
        const permissions = '#sidebar-tool-cookie-permissions';
        if (!await sideRead(visible(permissions))) await click(getSide(), '#sidebar-tool-settings-open');
        if (!await sideRead(visible(siteToggle))) await click(getSide(), permissions + ' > summary');
        await click(getSide(), siteToggle);
      }
      if (await cookieConsent()) await click(getSide(), allow);
      await until(grant, 'trusted Cookie Editor authorization after re-enable');
      assert.equal(await review(), false, 'Reauthorization does not resurrect an old request');
      await openAgain(source.sourceWindowId, 4);
    } else {
      assert.deepEqual(await pageRead('fixtureClicks'), [true, true, true]);
      await until(cancelFocused, 'fresh post-enable preview defaults to Cancel');
    }
    assert.equal(await panelDocument(), sourceDocument);
    await closePreview();
    return {managerWindowId: manager.sourceWindowId, sourceWindowId: source.sourceWindowId,
      staleReviewInvalidated: true, disabledMedia, neededReauthorization,
      cookieEvidence: {before, beforeDisable, afterDisable, whileDisabled, afterEnable,
        after: await stable(before, 'Fresh review and cancellation after enable leave Chrome unchanged')}};
  });
}
