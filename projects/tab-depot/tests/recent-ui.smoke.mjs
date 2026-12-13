import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Run with ego-browser nodejs while the TabShelf project is served on port 36183.
const providedSpace = globalThis.tabShelfTestSpace;
const origin = globalThis.tabShelfTestOrigin ?? 'http://127.0.0.1:36183';
const evidence = globalThis.tabShelfEvidenceDirectory;
const task = await taskSpace(providedSpace ?? 'TabShelf 最近收纳 UI smoke');
try {
  const page = task.page('p1');
  await page.cdp('Network.enable');
  await page.cdp('Network.setCacheDisabled', {cacheDisabled: true});
  const resize = width => page.cdp('Emulation.setDeviceMetricsOverride', {width, height: 580, deviceScaleFactor: 1, mobile: false});
  const capture = async name => { if (evidence) await page.screenshot({path: evidence + '/' + name + '.png'}); };
  await resize(300);
  const contains = (selector, text) => page.waitForFunction(
    ([target, value]) => [...document.querySelectorAll(target)].some(node => node.textContent.includes(value)), [selector, text]);
  await page.goto(origin + '/tests/fixtures/recent.html?' + randomUUID());
  const collect = '[data-collect="window"]';
  const left = '[data-collect="left"]';
  const right = '[data-collect="right"]';
  const includeCurrent = '.collect-include [role="switch"]';
  const refresh = '.notices button:has-text("重新读取")';
  const settled = () => page.waitForFunction(() => document.querySelector('.tab-shelf').getAttribute('aria-busy') === 'false');
  const folders = () => page.evaluate(() => window.fixture.batches());
  const batchCount = () => page.evaluate(() => document.querySelectorAll('.folder-list .folder').length);
  const collected = () => page.evaluate(() => window.fixture.calls.filter(call => call.operation === 'collect').map(call => call.payload));
  const clickBlockedCollect = async () => {
    const point = await page.evaluate(selector => {
      const {x, y, width, height} = document.querySelector(selector).getBoundingClientRect();
      return {x: x + width / 2, y: y + height / 2};
    }, collect);
    await page.mouse.click(point.x, point.y, {label: '点击等待核对的收纳按钮'});
  };
  const windowUrls = () => page.evaluate(() => window.fixture.windowUrls());
  const folderRow = id => '[data-folder="' + id + '"]';
  const legacy = folderRow('legacy-empty');
  const url = number => 'https://example.test/page-' + number;
  const checkNewFolder = async (scope, numbers) => {
    const [batch] = await folders();
    assert.equal(batch.scope, scope);
    assert.deepEqual(batch.pages.map(page => page.url), numbers.map(url));
    const row = folderRow(batch.id);
    await page.waitForSelector(row + ' .folder-toggle[aria-expanded="true"]');
    assert.deepEqual(await page.evaluate(selector => [...document.querySelectorAll(selector + ' .tab-title')]
      .map(title => title.textContent), row), numbers.map(number => '网页 ' + number));
    return batch.id;
  };
  const removeFolder = async row => {
    if (await page.evaluate(selector => document.querySelector(selector + ' .folder-toggle').getAttribute('aria-expanded') === 'false', row)) {
      await page.click(row + ' .folder-toggle');
    }
    await page.click(row + ' .delete');
    await page.click('dialog [value="confirm"]');
    await page.waitForFunction(selector => !document.querySelector(selector), row);
  };
  const checkLayout = width => page.waitForFunction(expectedWidth => {
    const root = document.querySelector('#root');
    const controls = [...root.querySelectorAll('.collect-actions button')];
    const boxes = controls.map(control => control.getBoundingClientRect());
    return innerWidth === expectedWidth && root.scrollWidth === root.clientWidth && boxes.length === 3 &&
      boxes.every(box => box.width >= 24 && box.height >= 34 && box.left >= 0 && box.right <= expectedWidth && box.top === boxes[0].top);
  }, width);

  await page.waitForSelector('.empty');
  await contains('.collect-heading', '当前窗口');
  assert.equal(await page.evaluate(() => document.querySelector('.close-actions, [data-close-scope], .header-actions :is(form, select, input[type="text"])')), null);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.collect-actions button')].map(button => button.textContent)),
    ['收纳全部', '收纳左侧', '收纳右侧']);
  const legacyCollectionCopy = ['标签页范围', '全部标签页', '新目录名称', '留空自动命名', '收纳到新目录', '原标签页保持打开'];
  assert.deepEqual(await page.evaluate(labels => {
    const header = document.querySelector('.tab-shelf header');
    const text = [header.textContent, ...[...header.querySelectorAll('[placeholder],[aria-label]')]
      .map(control => [control.getAttribute('placeholder'), control.getAttribute('aria-label')].join(' '))].join(' ');
    return labels.filter(label => text.includes(label));
  }, legacyCollectionCopy), []);
  const switchMatches = state => page.waitForFunction(selector => Boolean(document.querySelector(selector)), includeCurrent + state);
  await switchMatches(':checked');
  assert.equal(await page.evaluate(() => document.querySelector('.add-folder, .create')), null);
  await checkLayout(300);
  await capture('fixture-collect-actions-300');
  const originalTabs = await windowUrls();

  await page.evaluate(() => window.fixture.seed([
    {id: 'legacy-empty', at: Date.now() - 1000, name: '旧空目录', scope: 'window', pages: []},
  ]));
  await page.click(legacy + ' .folder-toggle');
  await contains(legacy + ' .folder-empty', '此目录没有网页');
  assert.ok(await page.evaluate(selector => document.querySelector(selector + ' .open-folder').disabled, legacy));

  await page.focus('.settings-trigger');
  await page.keyboard.press('Tab');
  await page.waitForSelector(collect + ':focus-visible');
  await page.keyboard.press('Tab');
  await page.waitForSelector(left + ':focus-visible');
  await page.keyboard.press('Tab');
  await page.waitForSelector(right + ':focus-visible');

  await page.evaluate(() => window.fixture.activate(7));
  await switchMatches(':checked');
  assert.equal(await batchCount(), 1);
  assert.deepEqual(await collected(), []);
  await page.keyboard.press('Enter');
  await contains('.status', '已收纳 1 个网页');
  const activeOnly = await checkNewFolder('right', [7]);
  await contains(folderRow(activeOnly) + ' .folder-name', '网页 7');
  await page.evaluate(() => window.fixture.activate(4));
  await page.click(left);
  await contains('.status', '已收纳 4 个网页');
  const leftWithActive = await checkNewFolder('left', [1, 2, 3, 4]);
  await contains(folderRow(leftWithActive) + ' .folder-name', '网页 4');
  await page.click('.collect-include > span:first-child');
  await switchMatches(':not(:checked)');
  await page.waitForSelector(folderRow(leftWithActive) + ' .folder-toggle[aria-expanded="true"]');
  assert.equal((await collected()).length, 2);
  await removeFolder(folderRow(activeOnly));
  await removeFolder(folderRow(leftWithActive));

  await page.evaluate(() => window.fixture.activate(1));
  await page.click(left);
  await contains('.status, .error:not([hidden])', '左侧没有可收纳的网页');
  await page.evaluate(() => window.fixture.activate(7));
  await page.focus(right);
  await page.keyboard.press('Space');
  await contains('.status, .error:not([hidden])', '右侧没有可收纳的网页');
  assert.deepEqual((await folders()).map(batch => batch.id), ['legacy-empty']);

  await page.keyboard.press('Tab');
  await switchMatches(':focus-visible:not(:checked)');
  await page.keyboard.press('Space');
  await switchMatches(':focus-visible:checked');
  await page.keyboard.press('Space');
  await switchMatches(':focus-visible:not(:checked)');

  await page.evaluate(() => { window.fixture.activate(4); window.fixture.pauseNextCollect(); });
  await page.waitForSelector(left + '[aria-disabled="false"]');
  const beforeLeft = (await collected()).length;
  const leftPoint = await page.evaluate(selector => {
    const rect = document.querySelector(selector).getBoundingClientRect();
    return {x: rect.x + rect.width / 2, y: rect.y + rect.height / 2};
  }, left);
  for (const clickCount of [1, 2]) {
    for (const type of ['mousePressed', 'mouseReleased']) {
      await page.cdp('Input.dispatchMouseEvent', {...leftPoint, type, button: 'left', clickCount});
    }
  }
  await page.waitForSelector(left + '[aria-disabled="true"]:focus');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.waitForSelector(right + ':focus');
  await page.keyboard.press('Space');
  assert.deepEqual((await collected()).slice(beforeLeft), [{scope: 'left'}]);
  assert.equal((await folders()).length, 1);
  await page.evaluate(() => window.fixture.resumeCollect());
  await contains('.status', '跳过 1 个标签页');
  const leftFolder = await checkNewFolder('left', [1, 2, 3]);
  await contains(folderRow(leftFolder) + ' .folder-name', '网页 1');
  assert.deepEqual((await collected()).slice(beforeLeft), [{scope: 'left'}]);
  await page.focus(left);
  await page.keyboard.press('Space');
  await contains('.status', '已收纳 3 个网页');
  const secondLeftFolder = await checkNewFolder('left', [1, 2, 3]);
  assert.notEqual(secondLeftFolder, leftFolder);

  await resize(460);
  await checkLayout(460);
  await page.waitForSelector('.tab-shelf[aria-busy="false"]');
  // A passive read starts before a new activation. The first click uses the live scope.
  await page.evaluate(() => {
    window.fixture.pauseNextRead();
    window.fixture.activate(2);
    window.fixture.activate(3, false);
  });
  await page.waitForSelector('.tab-shelf[aria-busy="true"] ' + right + '[aria-disabled="false"]');
  await page.focus(right);
  await page.keyboard.press('Enter');
  await contains('.status', '已收纳 4 个网页');
  const rightFolder = await checkNewFolder('right', [4, 5, 6, 7]);
  await contains(folderRow(rightFolder) + ' .folder-name', '网页 4');
  assert.notEqual(rightFolder, leftFolder);
  await page.evaluate(() => window.fixture.resumeRead());
  await page.waitForSelector('.tab-shelf[aria-busy="false"]');
  await contains(folderRow(rightFolder) + ' .folder-range', '右侧');
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.folder-tabs li')]
    .every(row => row.querySelectorAll('button').length === 1)));

  await resize(300);
  await page.click(legacy + ' .folder-toggle');
  assert.equal((await collected()).length, 7);
  await page.click(collect);
  await contains('.status', '已收纳 7 个网页');
  const folder = await checkNewFolder('window', [1, 2, 3, 4, 5, 6, 7]);
  const saved = folderRow(folder);
  await contains(saved + ' .folder-name', '网页 3');
  assert.equal(Object.hasOwn((await folders())[0], 'name'), false);
  await capture('fixture-collect-saved-300');
  assert.equal((await folders()).length, 5);
  assert.deepEqual((await folders()).find(batch => batch.id === 'legacy-empty').pages, []);
  assert.deepEqual(await windowUrls(), originalTabs);
  assert.deepEqual(await collected(), [{scope: 'right', includeCurrent: true}, {scope: 'left', includeCurrent: true},
    {scope: 'left'}, {scope: 'right'},
    {scope: 'left'}, {scope: 'left'}, {scope: 'right'}, {scope: 'window'}]);
  await removeFolder(folderRow(rightFolder));
  await removeFolder(folderRow(secondLeftFolder));
  await removeFolder(folderRow(leftFolder));
  await page.reload();
  await switchMatches(':checked');
  await contains(saved + ' .folder-count', '7 页');
  await contains(saved + ' .folder-name', '网页 3');
  await page.focus(saved + ' .folder-toggle');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.querySelector('.folder-toggle').getAttribute('aria-expanded')), 'false');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.querySelector('.folder-toggle').getAttribute('aria-expanded')), 'true');
  assert.ok(await page.evaluate(() => {
    const list = document.querySelector('.directory-main');
    return list.scrollWidth === list.clientWidth;
  }));

  const originalName = await page.evaluate(selector => document.querySelector(selector + ' .folder-name').textContent, saved);
  await page.click(saved + ' .rename-folder');
  await page.waitForSelector('.rename input:focus');
  assert.equal(await page.evaluate(() => document.activeElement.selectionEnd), originalName.length);
  await page.fill('.rename input', '取消草稿');
  await page.keyboard.press('Escape');
  await contains(saved + ' .folder-name', originalName);
  await page.waitForSelector(saved + ' .rename-folder:focus');
  await page.click(saved + ' .rename-folder');
  await page.fill('.rename input', '旧空目录');
  await page.keyboard.press('Enter');
  await contains('.rename .field-error', '目录名称已存在');
  await page.fill('.rename input', '资料目录');
  await page.keyboard.press('Enter');
  await contains(saved + ' .folder-name', '资料目录');
  await removeFolder(legacy);
  await page.click(saved + ' .folder-toggle[aria-expanded="false"]');

  const lastOpen = '.folder-tabs li:last-child .open-tab';
  await page.evaluate(() => window.fixture.pauseNextRestore());
  await page.click(lastOpen, {label: '打开最后一个收纳网页'});
  await page.waitForSelector(lastOpen + '[aria-disabled="true"]:focus');
  await page.keyboard.press('Space');
  await page.evaluate(() => window.fixture.resumeRestore());
  await contains('.status', '已在后台打开 1 个网页');
  await page.waitForSelector(lastOpen + '[aria-disabled="false"]:focus');
  assert.deepEqual(await page.evaluate(() => window.fixture.opened), [url(7)]);
  assert.deepEqual(await page.evaluate(() => window.fixture.calls.filter(x => x.operation === 'restore').map(x => x.payload)),
    [{batchId: folder, pageIndex: 6}]);
  assert.equal(await page.evaluate(() => document.querySelectorAll('.folder-tabs li').length), 7);

  await page.focus('.folder-tabs li:first-child .tab-info');
  await page.keyboard.press('Enter');
  await contains('.status', '已在后台打开 1 个网页');
  await page.waitForSelector('.folder-tabs li:first-child .tab-info[aria-disabled="false"]:focus');
  assert.equal(await page.evaluate(() => window.fixture.opened.at(-1)), url(1));

  await page.evaluate(() => window.fixture.breakNextRestore());
  await page.click(lastOpen, {label: '触发一次待核对的单页打开'});
  await contains('.error:not([hidden])', '已记录 1/1 个网页的打开回执');
  await page.waitForFunction(() => document.activeElement.textContent === '重新读取');
  assert.ok(await page.evaluate(selector => document.querySelector(selector).disabled, lastOpen));
  await page.click(refresh);
  await contains('.status', '已重新读取');
  assert.equal(await page.evaluate(() => window.fixture.opened.length), 3);

  await page.evaluate(() => window.fixture.breakNextRestore());
  await page.click('.open-folder');
  await contains('.error:not([hidden])', '已记录 1/7 个网页的打开回执');
  assert.equal(await page.evaluate(() => window.fixture.opened.length), 4);
  assert.equal(await page.evaluate(() => document.querySelectorAll('.folder').length), 1);
  assert.ok(await page.evaluate(() => document.querySelector('.open-folder').disabled));
  await page.click(refresh);
  await contains('.status', '已重新读取');
  await page.click('.open-folder');
  await contains('.status', '已打开整个目录 · 7 个网页');
  await page.waitForSelector('.empty');
  assert.deepEqual(await page.evaluate(() => window.fixture.opened), [7, 1, 7, 1, 1, 2, 3, 4, 5, 6, 7].map(url));

  await page.evaluate(() => window.fixture.loseNextCollectReceipt());
  await page.click(collect);
  await contains('.error:not([hidden])', '收纳回执中断');
  assert.equal(await batchCount(), 0);
  const [uncertain] = await folders();
  assert.deepEqual(uncertain.pages.map(page => page.url), [1, 2, 3, 4, 5, 6, 7].map(url));
  await page.waitForSelector(collect + '[aria-disabled="true"]');
  const beforeCollectRead = await collected();
  await page.waitForFunction(() => document.activeElement.textContent === '重新读取');
  await clickBlockedCollect();
  assert.deepEqual(await collected(), beforeCollectRead);
  await page.click(refresh);
  await contains('.status', '已重新读取');
  const recovered = folderRow(uncertain.id);
  await contains(recovered + ' .folder-count', '7 页');
  assert.deepEqual(await collected(), beforeCollectRead);
  await page.click(recovered + ' .folder-toggle[aria-expanded="false"]');
  await page.click('.delete');
  await contains('dialog h2', '删除这个目录？');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.delete:focus');
  await page.click('.delete');
  await page.click('dialog [value="confirm"]');
  await contains('.status', '已删除目录');
  await page.waitForSelector('.empty');
  assert.equal(await page.evaluate(() => window.fixture.opened.length), 11);

  await page.click(collect);
  await contains('.folder-count', '7 页');
  const settings = '.settings-trigger';
  const blank = '.blank-setting:not(.auto-close-setting) [role="switch"]';
  const menu = '.menu-setting-row [role="switch"]';
  const grant = 'button:has-text("授予 Chrome 权限")';
  const menuStatus = '.menu-settings [role="status"]';
  const grantCount = () => page.evaluate(() => window.fixture.calls.filter(call => call.operation === 'requestMenuPermission').length);
  const menuMatches = state => page.waitForFunction(selector => Boolean(document.querySelector(selector)), menu + state);
  const toggleMenu = async (enabled, blocked = false) => {
    await menuMatches('[aria-disabled="false"]');
    await page.focus(menu);
    await page.keyboard.press('Space');
    await menuMatches((enabled ? ':checked' : ':not(:checked)') + ':focus[aria-disabled="' + blocked + '"]');
  };
  assert.ok(await page.evaluate(() => document.querySelector('.settings').hidden));
  await page.click(settings);
  await contains('header h2', '设置');
  await page.waitForSelector('.settings-back:focus');
  await page.waitForFunction(selector => document.querySelector(selector).checked, blank);
  await page.focus(blank);
  await page.keyboard.press('Space');
  await contains('.status', '已保存设置');
  assert.ok(await page.evaluate(selector => !document.querySelector(selector).checked, blank));
  await page.keyboard.press('Escape');
  await page.waitForSelector(settings + ':focus');
  await page.reload();
  await contains('.folder-count', '7 页');
  await page.click(settings);
  await page.waitForFunction(selector => !document.querySelector(selector).disabled, blank);
  assert.ok(await page.evaluate(selector => !document.querySelector(selector).checked, blank));
  await contains(menuStatus, 'Chrome 右键菜单权限未授予');
  await menuMatches(':checked');
  await capture('fixture-permission-300');
  await page.evaluate(() => window.fixture.declineNextMenuGrant());
  await page.click(grant);
  await contains(menuStatus, 'Chrome 右键菜单权限未授予');
  await menuMatches(':checked');
  assert.equal(await grantCount(), 1);
  await toggleMenu(false);
  await toggleMenu(true);
  await contains(menuStatus, 'Chrome 右键菜单权限未授予');
  assert.equal(await grantCount(), 1);
  await page.reload();
  await page.click(settings);
  await contains(menuStatus, 'Chrome 右键菜单权限未授予');
  await menuMatches(':checked');
  await page.focus(grant);
  await page.keyboard.press('Enter');
  await contains(menuStatus, '已注册到 Chrome 标签栏');
  await menuMatches(':checked:focus');
  assert.equal(await grantCount(), 1);
  await page.evaluate(() => window.fixture.failMenuRegistration(true));
  await contains(menuStatus, '当前 Chrome 未能注册标签栏右键菜单');
  await menuMatches(':checked');
  await page.evaluate(() => window.fixture.revokeMenuGrant());
  await contains(menuStatus, 'Chrome 右键菜单权限未授予');
  await menuMatches(':checked');
  await page.evaluate(() => window.fixture.failMenuRegistration(false));
  await page.click(grant);
  await contains(menuStatus, '已注册到 Chrome 标签栏');
  await page.evaluate(() => window.fixture.loseNextMenuReceipt());
  await toggleMenu(true, true);
  await contains(menuStatus, '未能确认菜单设置是否已保存');
  const menuWrites = () => page.evaluate(() => window.fixture.calls.filter(({operation}) => operation === 'menu').length);
  const beforeMenuRead = await menuWrites();
  await page.keyboard.press('Space');
  assert.equal(await menuWrites(), beforeMenuRead);
  const readMenuAgain = '.menu-settings button:has-text("重新读取菜单设置")';
  await page.focus(readMenuAgain);
  await page.keyboard.press('Enter');
  await menuMatches(':not(:checked):focus[aria-disabled="false"]');
  assert.equal(await menuWrites(), beforeMenuRead);
  await toggleMenu(true);
  await page.evaluate(() => window.fixture.addMenuBatch());
  await contains('.folder-list', '2 页');
  await page.click('.settings-back');

  const receipt = '[aria-label="收纳并关闭回执"]';
  const checkNoReceipt = async () => {
    await settled();
    assert.equal(await page.evaluate(selector => document.querySelector(selector).hidden, receipt), true);
  };
  await resize(360);
  await checkLayout(360);
  await capture('fixture-collect-actions-360');
  await page.evaluate(() => window.fixture.seedCloseReceipt({
    id: 'historical-all-close', scope: 'all', status: 'complete',
    saved: 6, closed: 5, retained: 2, skipped: 1,
  }));
  await checkNoReceipt();
  await page.reload();
  await checkNoReceipt();
  await page.evaluate(() => window.fixture.seedCloseReceipt({
    id: 'partially-pending-menu-collection', scope: 'window', status: 'complete',
    saved: 1, closed: 0, retained: 2, skipped: 1, pendingNotice: '网页打开后再收纳。',
  }));
  await contains(receipt + ':not([hidden])', '网页打开后再收纳。');

  const nativeReceiptId = 'native-window-close';
  await page.evaluate(id => window.fixture.seedCloseReceipt({
    id, scope: 'window', status: 'pending', unknown: true,
    saved: null, closed: 0, retained: 6, skipped: 1,
    reason: '保存回执未能独立核实。',
  }), nativeReceiptId);
  await page.waitForSelector(receipt + ':not([hidden])');
  await contains(receipt, '操作结果尚未确认');
  await contains(receipt, '保存回执未能独立核实');
  await page.click(settings);
  await contains('.notices', '关页结果尚未确认');
  await toggleMenu(false, true);
  const menuWritesWhileBlocked = await menuWrites();
  await page.keyboard.press('Space');
  await menuMatches(':not(:checked)[aria-disabled="true"]');
  assert.equal(await menuWrites(), menuWritesWhileBlocked);
  await page.click('.settings-back');

  await page.waitForSelector(collect + '[aria-disabled="true"]');
  const beforeBlockedCollect = await collected();
  await clickBlockedCollect();
  assert.deepEqual(await collected(), beforeBlockedCollect);
  await contains(receipt, '操作结果尚未确认');
  await page.evaluate(() => window.fixture.notify());
  await settled();
  const acknowledgements = () => page.evaluate(() => window.fixture.calls
    .filter(({operation, payload}) => operation === 'read' && payload?.acknowledgeClose)
    .map(({payload}) => payload.acknowledgeClose));
  assert.deepEqual(await acknowledgements(), []);
  const beforeManualRead = await folders();
  await page.click(refresh);
  await contains(receipt, '已核对，部分操作结果仍未确认');
  await settled();
  assert.deepEqual(await acknowledgements(), [nativeReceiptId]);
  assert.deepEqual(await folders(), beforeManualRead);
  assert.deepEqual(await windowUrls(), originalTabs);
  await page.waitForSelector(collect + ':focus');
  await page.click(collect);
  await contains('.status', '已收纳 7 个网页');
  assert.equal(await batchCount(), beforeManualRead.length + 1);

  await page.reload();
  await contains(receipt, '已核对，部分操作结果仍未确认');
  assert.deepEqual(await acknowledgements(), []);
  await page.click(settings);
  await toggleMenu(true);
  await contains(menuStatus, '已注册到 Chrome 标签栏');
  await page.click('.settings-back');

  await page.evaluate(() => window.fixture.setPendingPages([1, 2, 3, 4, 5, 6, 7]));
  const beforePending = await folders();
  await page.click(collect);
  await contains('.error:not([hidden])', '网页打开后再收纳。');
  assert.deepEqual(await folders(), beforePending);
  assert.deepEqual(await page.evaluate(() => window.fixture.notices), ['网页打开后再收纳。']);
  await page.evaluate(() => window.fixture.setPendingPages([2, 3, 4, 5, 6, 7]));
  await page.click(collect);
  await contains('.status', '已收纳 1 个网页');
  assert.deepEqual(await page.evaluate(() => window.fixture.notices), ['网页打开后再收纳。', '网页打开后再收纳。']);
  await page.evaluate(() => window.fixture.setPendingPages([]));

  await page.evaluate(() => {
    const at = Date.now();
    window.fixture.seed(Array.from({length: 20}, (_, i) => ({id: 'capacity-' + i, scope: 'window', at: at - i, pages: [],
      ...(i === 19 ? {name: '应保留的手动目录'} : {})})));
  });
  await contains('#tab-shelf-capacity-hint', '会替换最早的自动命名目录');
  await page.click(collect);
  await contains('.status', '已收纳 7 个网页');
  assert.equal(await page.evaluate(() => window.fixture.notices.length), 2);
  assert.equal(await batchCount(), 20);
  assert.ok((await folders()).some(({id}) => id === 'capacity-19'));
  assert.ok(!(await folders()).some(({id}) => id === 'capacity-18'));

  await page.evaluate(() => window.fixture.seed([{
    id: 'large', name: '大目录', at: Date.now(), scope: 'window',
    pages: Array.from({length: 201}, (_, index) => ({title: '测试网页 ' + index, url: 'https://example.test/large/' + index})),
  }]));
  const large = folderRow('large');
  const visiblePages = () => page.evaluate(selector => document.querySelectorAll(selector + ' .folder-tabs li').length, large);
  await page.click(large + ' .folder-toggle');
  await contains(large + ' .folder-paging', '1–100 / 201');
  assert.equal(await visiblePages(), 100);
  await page.click(large + ' button:has-text("下一页")');
  await contains(large + ' .folder-paging', '101–200 / 201');
  assert.equal(await visiblePages(), 100);
  await page.click(large + ' button:has-text("下一页")');
  await contains(large + ' .folder-paging', '201–201 / 201');
  assert.equal(await visiblePages(), 1);
  await page.waitForSelector(large + ' .tab-info:focus');
  await page.keyboard.press('Enter');
  await contains('.status', '已在后台打开 1 个网页');
  assert.equal(await page.evaluate(() => window.fixture.opened.at(-1)), 'https://example.test/large/200');
  await settled();
  await page.click(large + ' button:has-text("上一页")');
  await contains(large + ' .folder-paging', '101–200 / 201');
  assert.equal((await folders())[0].pages.length, 201);
  console.log('TabShelf directory and native close receipt smoke passed');
} finally {
  if (providedSpace === undefined) await task.finish({keep: []});
}
