import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Run with ego-browser nodejs while the TabShelf project is served on port 36247.
const providedSpace = globalThis.tabShelfTestSpace;
const task = await taskSpace(providedSpace ?? 'TabShelf 最近收纳 UI smoke');
try {
  const page = task.page('p1');
  await page.cdp('Network.enable');
  await page.cdp('Network.setCacheDisabled', {cacheDisabled: true});
  await page.cdp('Emulation.setDeviceMetricsOverride', {width: 300, height: 580, deviceScaleFactor: 1, mobile: false});
  const contains = (selector, text) => page.waitForFunction(
    ([target, value]) => document.querySelector(target)?.textContent.includes(value), [selector, text]);
  await page.goto('http://127.0.0.1:36247/tests/fixtures/recent.html?' + randomUUID());
  const collect = 'header .primary';
  const refresh = 'button:has-text("重新读取")';
  await contains('.empty', '还没有目录');
  await contains('.open-count', '7');
  await page.click('.list-toolbar > button');
  await page.waitForSelector('.create input:focus');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.create') && document.activeElement.matches('.list-toolbar > button'));
  await page.click('.list-toolbar > button');
  await page.fill('.create input', '浏览器开发');
  await page.keyboard.press('Enter');
  await contains('.folder-name', '浏览器开发');
  await contains('.folder-empty', '收纳当前窗口时将保存到此空目录');
  assert.ok(await page.evaluate(() => document.querySelector('.open-folder').disabled));
  const folder = await page.evaluate(() => document.querySelector('.folder').dataset.folder);
  await page.click(collect);
  await contains('.status', '已收纳 7 个网页 · 浏览器开发，跳过 1 个标签页');
  await page.reload();
  await contains('.folder-count', '7 页');
  assert.equal(await page.evaluate(() => document.querySelector('.folder').dataset.folder), folder);
  await page.focus('.folder-toggle');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.querySelector('.folder-toggle').getAttribute('aria-expanded')), 'false');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.querySelector('.folder-toggle').getAttribute('aria-expanded')), 'true');
  assert.ok(await page.evaluate(() => {
    const list = document.querySelector('.directory-main');
    return list.scrollWidth === list.clientWidth;
  }));

  await page.click('.rename-folder');
  await page.waitForSelector('.rename input:focus');
  assert.equal(await page.evaluate(() => document.activeElement.selectionEnd), '浏览器开发'.length);
  await page.fill('.rename input', '取消草稿');
  await page.keyboard.press('Escape');
  await contains('.folder-name', '浏览器开发');
  await page.waitForSelector('.rename-folder:focus');
  await page.click('.rename-folder');
  await page.fill('.rename input', '资料目录');
  await page.keyboard.press('Enter');
  await contains('.folder-name', '资料目录');
  await page.click('.list-toolbar > button');
  await page.fill('.create input', '资料目录');
  await page.keyboard.press('Enter');
  await contains('.create .field-error', '目录名称已存在');
  await page.keyboard.press('Escape');

  await page.click('.folder-tabs li:last-child button');
  await contains('.status', '已恢复 1 个网页');
  assert.deepEqual(await page.evaluate(() => window.fixture.opened), ['https://example.test/page-7']);
  await page.evaluate(() => window.fixture.breakNextRestore());
  await page.click('.open-folder');
  await contains('.error', '已记录 1/7 个网页的打开回执');
  assert.equal(await page.evaluate(() => window.fixture.opened.length), 2);
  assert.equal(await page.evaluate(() => document.querySelectorAll('.folder').length), 1);
  assert.ok(await page.evaluate(() => document.querySelector('.open-folder').disabled));
  await page.click(refresh);
  await contains('.status', '已重新读取');
  await page.click('.open-folder');
  await contains('.status', '已打开整个目录 · 7 个网页');
  await contains('.empty', '还没有目录');
  assert.equal(await page.evaluate(() => window.fixture.opened.length), 9);

  await page.evaluate(() => window.fixture.failNextSave());
  await page.click(collect);
  await contains('.error', '回执中断');
  assert.ok(await page.evaluate(() => document.querySelector('header .primary').disabled && !document.querySelector('.folder')));
  await page.click(refresh);
  await contains('.status', '已重新读取');
  await page.click(collect);
  await contains('.folder-count', '7 页');
  await page.click('.delete');
  await contains('dialog h2', '删除这个目录？');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.delete:focus');
  await page.click('.delete');
  await page.click('dialog [value="confirm"]');
  await contains('.status', '已删除目录');
  await contains('.empty', '还没有目录');
  assert.equal(await page.evaluate(() => window.fixture.opened.length), 9);

  await page.click(collect);
  await contains('.folder-count', '7 页');
  const settings = '.settings-trigger';
  const blank = '[role="switch"]';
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
  await contains('.menu-settings:not([role])', 'Chrome 右键菜单权限未授予');
  await page.click('button:has-text("授予 Chrome 权限")');
  await contains('.menu-settings:not([role])', '已启用');
  await page.evaluate(() => window.fixture.addMenuBatch());
  await contains('.folder-list', '2 页');
  await page.click('button:has-text("停用右键菜单")');
  await contains('.menu-settings:not([role])', '未启用');

  const current = '[aria-label="收纳并关闭当前窗口"]';
  const all = '[aria-label="收纳并关闭全部普通窗口"]';
  const receipt = '[aria-label="收纳并关闭回执"]';
  const operations = () => page.evaluate(() => window.fixture.calls.filter(({operation}) =>
    ['prepareClose', 'confirmClose', 'cancelClose', 'close'].includes(operation)).filter(({payload}) => payload?.title !== '删除这个目录？'));
  const settled = () => page.waitForFunction(() => document.querySelector('.tab-shelf').getAttribute('aria-busy') === 'false');
  const batchCount = () => page.evaluate(() => document.querySelectorAll('.folder-list .folder').length);
  assert.ok(await page.evaluate(() => {
    const root = document.querySelector('#root');
    return root.scrollWidth === root.clientWidth;
  }));

  await page.focus(current);
  await page.keyboard.press('Enter');
  await contains(receipt, '当前窗口 · 已保存 4 · 已关闭 3 · 保留 3 · 跳过 1');
  await contains(receipt, '有 1 个标签页发生变化');
  await contains(receipt, '扩展 → TabShelf');
  assert.deepEqual((await operations()).map(({operation}) => operation), ['prepareClose', 'close']);
  assert.deepEqual((await operations())[0].payload, {scope: 'window'});
  const afterCurrent = await batchCount();
  assert.equal(afterCurrent, 3);
  await page.click(receipt + ' button');
  assert.ok(await page.evaluate(() => document.activeElement.matches('.folder-toggle[aria-expanded="true"]')));
  await page.click('.folder-body:not([hidden]) li:first-child button');
  await contains('.status', '已恢复 1 个网页');
  assert.equal(await page.evaluate(() => window.fixture.opened.at(-1)), 'https://example.test/page-1');
  assert.equal(await batchCount(), afterCurrent);
  await contains(receipt, '已关闭 3');

  await page.click(settings);
  await page.focus(all);
  await page.keyboard.press('Enter');
  await contains('dialog h2', '全部普通窗口');
  await contains('dialog p', '涉及 3 个普通窗口。预计保存 6 个网页，关闭 5 个标签页，保留 2 个标签页（含跳过的 1 个）');
  assert.deepEqual((await operations())[2].payload, {scope: 'all'});
  assert.equal((await operations())[3].payload.tone, 'danger');
  assert.ok(await page.evaluate(() => document.activeElement.matches('dialog [value="cancel"]')));
  await page.keyboard.press('Escape');
  await settled();
  assert.equal((await operations()).at(-1).operation, 'cancelClose');
  assert.equal(await batchCount(), afterCurrent);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label') ??
    document.activeElement.tagName), '收纳并关闭全部普通窗口');

  let operationIndex = (await operations()).length;
  for (const refusal of ['busy', 'aborted']) {
    await page.evaluate(value => window.fixture.nextConfirmation(value), refusal);
    await page.click(all);
    await settled();
    const trace = await operations();
    assert.deepEqual(trace.slice(operationIndex).map(({operation}) => operation), ['prepareClose', 'confirmClose', 'cancelClose']);
    assert.equal(await batchCount(), afterCurrent);
    operationIndex = trace.length;
  }

  await page.click(all);
  await page.waitForSelector('dialog[open]');
  assert.equal(await batchCount(), afterCurrent);
  await page.click('dialog [value="confirm"]');
  await contains(receipt, '全部普通窗口 · 已保存 6 · 已关闭 4 · 保留 3 · 跳过 1');
  assert.deepEqual((await operations()).slice(operationIndex).map(({operation}) => operation), ['prepareClose', 'confirmClose', 'close']);
  const afterAll = await batchCount();
  assert.equal(afterAll, afterCurrent + 1);

  await page.click('button:has-text("启用右键菜单")');
  await contains('.menu-settings:not([role])', '已启用');
  await page.evaluate(() => window.fixture.breakNextClose());
  await page.click(current);
  await contains(receipt, '保存数量未确认 · 已关闭 0 · 本次未确认关闭 6');
  await contains(receipt, '保存回执未能独立核实');
  assert.ok(await page.evaluate(selector => document.querySelector(selector).disabled, current));
  const beforeRead = await operations();
  await page.click('button:has-text("停用右键菜单")');
  await contains('.menu-settings:not([role])', '未启用');
  await page.click('.settings-back');
  await page.click('.folder-body:not([hidden]) li:first-child button');
  await contains('.status', '已恢复 1 个网页');
  await settled();
  await page.click(collect);
  await contains('.status', '已收纳 7 个网页');
  assert.equal(await batchCount(), afterAll + 1);
  await contains(receipt, '本次未确认关闭 6');
  assert.ok(await page.evaluate(selector => document.querySelector(selector).disabled, all));
  await page.evaluate(() => window.fixture.notify());
  await settled();
  assert.equal(await page.evaluate(() => window.fixture.calls.filter(({payload}) => payload?.acknowledgeClose).length), 0);
  await page.click(refresh);
  await contains(receipt, '已核对，部分操作结果仍未确认');
  await settled();
  assert.equal(await page.evaluate(() => window.fixture.calls.find(({payload}) => payload?.acknowledgeClose).payload.acknowledgeClose), beforeRead.at(-1).payload.id);
  assert.deepEqual(await operations(), beforeRead);
  assert.equal(await batchCount(), afterAll + 1);
  assert.ok(await page.evaluate(selector => !document.querySelector(selector).disabled, current));
  assert.ok(await page.evaluate(() => document.activeElement.matches('.primary')));

  await page.reload();
  await page.click(settings);
  await contains(receipt, '已核对，部分操作结果仍未确认');
  assert.equal(await batchCount(), afterAll + 1);
  assert.deepEqual(await operations(), []);
  assert.ok(await page.evaluate(selector => !document.querySelector(selector).disabled, current));

  await page.evaluate(() => window.fixture.breakNextClose('transport'));
  await page.click(current);
  await contains('.error:not([hidden])', '关页回执中断');
  await page.click('.settings-back');
  await page.click(collect);
  await contains('.status', '已收纳 7 个网页');
  await contains('.error:not([hidden])', '关页回执中断');
  assert.ok(await page.evaluate(selector => document.querySelector(selector).disabled, current));
  await page.click(refresh);
  await contains('.status', '已重新读取');
  assert.deepEqual((await operations()).map(({operation}) => operation), ['prepareClose', 'close']);
  assert.ok(await page.evaluate(selector => !document.querySelector(selector).disabled, current));
  console.log('TabShelf directory and close UI smoke passed');
} finally {
  if (providedSpace === undefined) await task.finish({keep: []});
}
