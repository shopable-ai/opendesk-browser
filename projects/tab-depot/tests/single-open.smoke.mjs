import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Run with ego-browser nodejs while the TabShelf project is served on port 36247.
const providedSpace = globalThis.tabShelfTestSpace;
const task = await taskSpace(providedSpace ?? 'TabShelf 单页打开测试');
try {
  const page = task.page('p1');
  await page.cdp('Network.enable');
  await page.cdp('Network.setCacheDisabled', {cacheDisabled: true});
  await page.cdp('Emulation.setDeviceMetricsOverride', {width: 300, height: 580, deviceScaleFactor: 1, mobile: false});
  await page.goto('http://127.0.0.1:36247/tests/fixtures/recent.html?' + randomUUID());
  await page.waitForSelector('.empty');
  await page.evaluate(() => window.fixture.seed([{
    id: 'saved', at: Date.now(), scope: 'window', pages: [
      {title: '同名的收纳网页', url: 'https://example.test/page-1'},
      {title: '同名的收纳网页', url: 'https://other.example.test/page-2'},
    ],
  }], 2));
  await page.click('.folder-toggle[aria-expanded="false"]', {label: '展开测试用收纳目录'});
  const title = '.folder-tabs li:first-child .tab-info';
  const first = '.folder-tabs li:first-child .open-tab';
  const second = '.folder-tabs li:last-child .open-tab';

  await page.focus(title);
  await page.keyboard.press('Tab');
  await page.waitForSelector(first + ':focus-visible');
  await page.evaluate(() => window.fixture.pauseNextRestore());
  await page.keyboard.press('Enter');
  await page.waitForSelector(first + '[aria-disabled="true"]:focus');
  await page.keyboard.press('Space');
  await page.evaluate(() => window.fixture.resumeRestore());
  await page.waitForSelector(first + '[aria-disabled="false"]:focus');
  assert.deepEqual(await page.evaluate(() => window.fixture.calls.filter(call => call.operation === 'restore').map(call => call.payload)),
    [{batchId: 'saved', pageIndex: 0}]);

  await page.click('.folder-tabs li:last-child .tab-info', {label: '点击第二个网页标题'});
  await page.waitForFunction(() => window.fixture.opened.length === 2 && document.querySelector('.tab-shelf').getAttribute('aria-busy') === 'false');
  assert.deepEqual(await page.evaluate(() => window.fixture.opened), ['https://example.test/page-1', 'https://other.example.test/page-2']);
  assert.equal(await page.evaluate(() => document.querySelectorAll('.folder-tabs li').length), 2);

  await page.evaluate(() => window.fixture.breakNextRestore());
  await page.focus(second);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.activeElement?.textContent === '重新读取');
  assert.ok(await page.evaluate(() => document.querySelector('.error:not([hidden])').textContent.includes('已记录 1/1 个网页的打开回执')));
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.folder-tabs button')].every(button => button.disabled)));
  await page.keyboard.press('Enter');
  await page.waitForSelector(second + '[aria-disabled="false"]');
  assert.equal(await page.evaluate(() => window.fixture.opened.length), 3);
  assert.equal(await page.evaluate(() => document.querySelectorAll('.folder-tabs li').length), 2);
  console.log('TabShelf single-page open smoke passed');
} finally {
  if (providedSpace === undefined) await task.finish({keep: []});
}
