// CHROME_BIN=... node tests/framework/market-user-scripts-settings-native.mjs <extension-directory> <help-url> [--address-only | --no-receiver | --two-receivers <second-directory>]
// Optional MARKET_SETTINGS_EVIDENCE_DIR saves screenshots of the real browser UI.
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {launchChrome} from './k5-sdk-native-launcher.mjs';
import {connect, evaluate} from './sidebar-native-session.mjs';
import {attachVerifiedSidePanel} from './helpers/verified-side-panel-native.mjs';

const [directory, address, mode, secondDirectory, ...extra] = process.argv.slice(2);
assert.ok(process.env.CHROME_BIN && directory && address && extra.length === 0);
assert.ok([undefined, '--address-only', '--no-receiver', '--two-receivers'].includes(mode));
assert.equal(Boolean(secondDirectory), mode === '--two-receivers');
const expectedReceivers = mode === '--no-receiver' ? 0 : mode === '--two-receivers' ? 2 : 1;
const url = new URL(address);
assert.equal(url.pathname, '/how-to-install/');
assert.equal(url.hash, '#user-scripts');
const extension = await realpath(directory);
const extensions = expectedReceivers === 0 ? [] : [extension];
if (secondDirectory) extensions.push(await realpath(secondDirectory));
assert.equal(new Set(extensions).size, expectedReceivers);
const manifest = JSON.parse(await readFile(join(extension, 'manifest.json')));
const evidence = process.env.MARKET_SETTINGS_EVIDENCE_DIR;
if (evidence) await mkdir(evidence, {recursive: true});
const output = await mkdtemp(join(tmpdir(), 'market-settings-native-'));
const link = '[data-open-user-scripts-settings]';
const status = '[data-user-scripts-settings-status]';
const details = 'document.querySelector("extensions-manager")?.shadowRoot?.querySelector("extensions-detail-view")';

async function until(read, condition, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const result = await read();
    if (result) return result;
    await delay(75);
  }
  throw Error('Timed out waiting for ' + condition);
}

let chrome, client;
async function run() {
  chrome = await launchChrome({root: process.cwd(), binary: process.env.CHROME_BIN, extension: extensions.join(','),
    headed: false, directory: output, label: 'user-scripts-settings'});
  client = await connect(chrome.endpoint);
  const targets = async () => (await client.send('Target.getTargets')).targetInfos;
  const pageTabs = async () => (await targets()).filter(target => target.type === 'page');
  const tabsBeforeGuide = await pageTabs();
  const attach = async targetId => (await client.send('Target.attachToTarget', {targetId, flatten: true})).sessionId;
  const {targetId: guide} = await client.send('Target.createTarget', {url: url.href});
  const session = await attach(guide);
  const read = expression => evaluate(client, expression, session);
  console.log(JSON.stringify({browser: (await client.send('Browser.getVersion')).product, extensions,
    mode: mode || 'compatible', manifestVersion: extensions.length ? manifest.version : null}));
  const receiverSelector = JSON.stringify('meta[name="opendesk-id"]');
  const receiverIds = () => read(
    '[...new Set([...document.querySelectorAll(' + receiverSelector + ')].map(node => node.content))].sort()');
  const settingsTabs = async () => (await targets()).filter(target => target.url.startsWith('chrome://extensions/'));
  const getStatus = () => read('document.querySelector(' + JSON.stringify(status) + ')?.textContent.trim()');
  const linkQuery = 'document.querySelector(' + JSON.stringify(link) + ')';
  const addressQuery = 'document.querySelector("[data-user-scripts-settings-address]")';

  async function screenshot(targetSession, name, clip) {
    if (!evidence) return;
    const {data} = await client.send('Page.captureScreenshot', {
      format: 'png', ...(clip && {clip, captureBeyondViewport: true})
    }, targetSession);
    await writeFile(join(evidence, name + '.png'), Buffer.from(data, 'base64'));
  }

  async function showGuide(name) {
    if (!evidence) return;
    await client.send('Target.activateTarget', {targetId: guide});
    await until(() => read('document.readyState === "complete"'), 'guide rendering');
    const clip = await read(
      '(async () => { await document.fonts.ready; const rect = document.querySelector("#user-scripts").getBoundingClientRect();' +
      'return {x: rect.left + scrollX, y: rect.top + scrollY, width: rect.width, height: rect.height, scale: 1}; })()');
    await screenshot(session, name, clip);
  }

  if (expectedReceivers !== 1) {
    const message = expectedReceivers === 0 ? /未检测到 GrayDove/ : /多份 GrayDove.*只启用一份/;
    const getWarning = () => read('document.querySelector("#user-scripts #extension-connection")?.textContent.trim()');
    await until(async () => message.test(await getWarning()), 'receiver warning');
    const ids = await receiverIds();
    assert.equal(ids.length, expectedReceivers);
    ids.forEach(id => assert.match(id, /^[a-p]{32}$/));
    assert.equal(await read(linkQuery + '.hidden && !' + linkQuery + '.hasAttribute("href")'), true);
    assert.equal(await read(addressQuery + '.hidden'), true);
    await showGuide(mode.slice(2));
    assert.equal((await settingsTabs()).length, 0);
    assert.deepEqual((await pageTabs()).map(tab => tab.targetId).sort(),
      [...tabsBeforeGuide.map(tab => tab.targetId), guide].sort());
    console.log(JSON.stringify({method: mode.slice(2), ids, guide: url.href, message: await getWarning(),
      linkVisible: false, newTabs: 0}));
    return;
  }

  await until(() => read('document.querySelector("#extension-connection")?.dataset.state === "connected"'), 'receiver probe');
  const ids = await receiverIds();
  assert.equal(ids.length, 1);
  const [id] = ids;
  assert.match(id, /^[a-p]{32}$/);
  const settingsURL = 'chrome://extensions/?id=' + id;
  assert.equal((await settingsTabs()).length, 0, 'page load does not open settings');

  async function readDetails(targetId) {
    const settings = await attach(targetId);
    const state = await until(() => evaluate(client,
      '(() => { const view = ' + details + '; const row = view?.shadowRoot?.querySelector("#allow-user-scripts");' +
      'const toggle = row?.shadowRoot?.querySelector("cr-toggle#crToggle");' +
      'return view?.data?.id && toggle && !toggle.disabled && row.getBoundingClientRect().height > 0' +
      ' && {url: location.href, id: view.data.id, name: view.data.name, version: view.data.version, checked: toggle.checked}; })()', settings),
      'visible Allow User Scripts switch');
    assert.equal(typeof state.checked, 'boolean');
    const {checked, ...identity} = state;
    assert.deepEqual(identity, {url: settingsURL, id, name: manifest.name,
      version: manifest.version_name || manifest.version});
    return {state, settings};
  }

  async function checkDetails(targetId, method, before, checkedBefore) {
    const {state, settings} = await readDetails(targetId);
    const newTabs = (await pageTabs()).filter(tab => !before.has(tab.targetId));
    assert.deepEqual(newTabs.map(tab => tab.targetId), [targetId], 'exactly one new browser tab');
    if (checkedBefore !== undefined) assert.equal(state.checked, checkedBefore);
    assert.equal(await read('location.href'), url.href);
    await screenshot(settings, method + '-details');
    if (evidence && (method === 'click' || method === 'address-only')) {
      await evaluate(client, details + '.shadowRoot.querySelector("#allow-user-scripts")' +
        '.scrollIntoView({block:"center",behavior:"instant"})', settings);
      await screenshot(settings, method + '-switch');
    }
    console.log(JSON.stringify({method, guide: await read('location.href'), newTabs: newTabs.length,
      switchVisible: true, checkedBefore, ...state}));
    await client.send('Target.closeTarget', {targetId});
  }

  async function click(targetSession, selector) {
    const point = await until(() => evaluate(client, '(() => { const node = document.querySelector(' +
      JSON.stringify(selector) + '); if (!node || node.disabled || node.hidden) return;' +
      'node.scrollIntoView({block:"center",behavior:"instant"}); const r = node.getBoundingClientRect();' +
      'const x = r.left + r.width / 2, y = r.top + r.height / 2;' +
      'return r.width > 0 && r.height > 0 && node.contains(document.elementFromPoint(x, y)) && {x, y}; })()',
      targetSession), 'clickable ' + selector);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await client.send('Input.dispatchMouseEvent', {type, button: 'left', clickCount: 1, ...point}, targetSession);
    }
  }

  const pageIds = async () => new Set((await pageTabs()).map(tab => tab.targetId));
  if (mode === '--address-only') {
    const fallback = await read('(() => { const row = ' + addressQuery + ';' +
      'return {hidden: row.hidden, address: row.querySelector("code").textContent}; })()');
    assert.deepEqual(fallback, {hidden: false, address: settingsURL});
    assert.equal(await read(linkQuery + '.hidden && !' + linkQuery + '.hasAttribute("href")'), true);
    assert.match(await getStatus(), /地址栏/);
    assert.equal((await settingsTabs()).length, 0);
    await showGuide('store-guide');
    const before = await pageIds();
    const {targetId} = await client.send('Target.createTarget', {url: fallback.address});
    await checkDetails(targetId, 'address-only', before);
  } else {
    assert.equal(await read(linkQuery + '.hidden'), false);
    assert.equal(await read(linkQuery + '.getAttribute("href")'), settingsURL);
    await showGuide('guide-link');
    const baseline = await client.send('Target.createTarget', {url: settingsURL});
    const {state: {checked: checkedBefore}} = await readDetails(baseline.targetId);
    await client.send('Target.closeTarget', baseline);
    await until(async () => (await settingsTabs()).length === 0, 'baseline tab closed');
    for (const method of ['click', 'Enter']) {
      await client.send('Target.activateTarget', {targetId: guide});
      await read(linkQuery + '.scrollIntoView({block:"center",behavior:"instant"})');
      const before = await pageIds();
      if (method === 'click') {
        await click(session, link);
      } else {
        const press = async (key, windowsVirtualKeyCode, modifiers = 0) => {
          for (const type of ['keyDown', 'keyUp']) {
            await client.send('Input.dispatchKeyEvent', {type, key, code: key, windowsVirtualKeyCode, modifiers}, session);
          }
        };
        await read(linkQuery + '.focus()');
        await press('Tab', 9);
        await press('Tab', 9, 8);
        assert.equal(await read(linkQuery + ' === document.activeElement && document.activeElement.matches(":focus-visible")'), true);
        await press('Enter', 13);
      }
      const opened = await until(async () => (await settingsTabs()).find(target => target.url === settingsURL),
        'settings tab for ' + method);
      assert.equal((await settingsTabs()).length, 1);
      await until(async () => /已在新标签页打开/.test(await getStatus()), 'settings receipt for ' + method);
      await checkDetails(opened.targetId, method, before, checkedBefore);
    }
    await client.send('Target.activateTarget', {targetId: guide});
    const actionTab = await until(async () => (await client.send('Target.getTargets',
      {filter: [{type: 'tab', exclude: false}, {exclude: true}]})).targetInfos.find(target => target.url === url.href),
      'Chrome toolbar action tab');
    await client.send('Extensions.triggerAction', {id, targetId: actionTab.targetId});
    const {session: panel, context} = await attachVerifiedSidePanel({client, extensionId: id,
      attachTarget: attach, evaluate: (session, expression) => evaluate(client, expression, session), until});
    await click(panel, '#tab-tools');
    await click(panel, '#extension-center-more');
    await click(panel, '#extension-center-web-features');
    const before = await pageIds();
    await screenshot(panel, 'side-panel-entry');
    await click(panel, '#extension-center-web-features-view .ec-web-features-settings');
    const opened = await until(async () => (await settingsTabs()).find(target => target.url === settingsURL),
      'settings tab from the Side Panel');
    assert.equal((await settingsTabs()).length, 1);
    console.log(JSON.stringify({sidePanel: {type: context.contextType, documentId: context.documentId}}));
    await checkDetails(opened.targetId, 'side-panel', before, checkedBefore);
  }
}
try {
  await run();
} finally {
  client?.close();
  await chrome?.stop();
  await rm(output, {recursive: true, force: true});
}
