import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// Run with ego-browser nodejs while the TabShelf project is served on port 36183.
const providedSpace = globalThis.tabShelfTestSpace;
const origin = globalThis.tabShelfTestOrigin ?? 'http://127.0.0.1:36183';
const evidence = globalThis.tabShelfTestEvidenceDir;
const task = await taskSpace(providedSpace ?? 'TabShelf 单页打开测试');
try {
  const page = task.page('p1');
  if (evidence) await mkdir(evidence, {recursive: true});
  const capture = async (name, measurement) => {
    if (!evidence) return;
    const stem = join(evidence, 'component-mock-' + name);
    const viewport = await page.evaluate(() => ({width: innerWidth, height: innerHeight}));
    if (measurement.width !== undefined) assert.equal(viewport.width, measurement.width,
      'screenshot width is read back in the same ego-browser nodejs invocation');
    await page.screenshot({path: stem + '.png'});
    await writeFile(stem + '.json', JSON.stringify({
      evidenceLevel: 'component/mock', nativeSidePanel: false, viewport, ...measurement,
    }, null, 2) + '\n');
  };
  const move = point => page.cdp('Input.dispatchMouseEvent', {type: 'mouseMoved', ...point});
  // Start at the always-visible toggle; never focus a hidden action to bypass Tab reachability.
  const tabTo = async (selector, target = '.folder-tabs li:first-child .open-tab', inspect = async () => {}) => {
    await page.focus(selector + ' .folder-toggle');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    for (const control of ['.folder-toggle', '.rename-folder', '.delete', '.copy-markdown', '.open-folder',
      '.folder-tabs li:first-child .open-tab']) {
      await page.waitForSelector(selector + ' ' + control + ':focus-visible');
      await inspect(control);
      if (control === target) return;
      await page.keyboard.press('Tab');
    }
    assert.fail('Unknown keyboard target: ' + target);
  };
  const hoverTitle = async selector => {
    const point = await page.evaluate(selector => {
      const box = document.querySelector(selector + ' .folder-toggle').getBoundingClientRect();
      return {x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2};
    }, selector);
    await move(point);
    await page.waitForFunction(selector => Number(getComputedStyle(
      document.querySelector(selector + ' .folder-actions')).opacity) === 1, selector);
  };
  const checkCopyIcon = async selector => {
    const copy = await page.evaluate(selector => {
      const folder = document.querySelector(selector);
      const button = folder.querySelector('.copy-markdown');
      return {
        count: folder.querySelectorAll('.copy-markdown').length,
        label: button?.getAttribute('aria-label'),
        title: button?.title,
        text: button?.textContent.trim(),
        iconOnly: button?.matches('button.icon-action') && button.childElementCount === 1 &&
          button.firstElementChild.matches('svg[aria-hidden="true"]') && Boolean(button.querySelector('svg path')),
        inHeadActions: Boolean(button?.matches('.folder-head > .folder-actions > .copy-markdown')),
        previous: Boolean(button?.previousElementSibling?.matches('.delete')),
        next: Boolean(button?.nextElementSibling?.matches('.open-folder')),
        openLabel: folder.querySelector('.open-folder')?.getAttribute('aria-label'),
        openTitle: folder.querySelector('.open-folder')?.title,
        directOpen: folder.querySelectorAll('button.open-folder').length === 1 &&
          !folder.querySelector('.open-folder').hasAttribute('aria-haspopup') &&
          !folder.querySelector('[role="menu"], [role="menuitem"]'),
      };
    }, selector);
    assert.equal(copy.count, 1, 'expanded nonempty folder has exactly one copy button');
    assert.equal(copy.label, '复制 Markdown', 'copy icon has an accessible name');
    assert.equal(copy.title, '复制 Markdown', 'copy icon has a hover tooltip');
    assert.equal(copy.text, '', 'copy button has no visible text label');
    assert.ok(copy.iconOnly, 'copy button uses the existing icon button with a decorative SVG');
    assert.ok(copy.inHeadActions, 'copy icon belongs to the folder head action row');
    assert.ok(copy.previous && copy.next, 'copy icon sits between delete and open');
    assert.ok(copy.openLabel?.includes('打开整个目录'), 'open has an explicit accessible name');
    assert.ok(copy.openTitle?.includes('打开整个目录'), 'open tooltip explains the direct whole-folder action');
    assert.ok(copy.directOpen, 'whole-folder open is a direct button without a menu');
  };
  await page.cdp('Network.enable');
  await page.cdp('Network.setCacheDisabled', {cacheDisabled: true});
  await page.cdp('Emulation.setDeviceMetricsOverride', {width: 300, height: 580, deviceScaleFactor: 1, mobile: false});
  await page.goto(origin + '/tests/fixtures/recent.html?' + randomUUID());
  await page.waitForSelector('.empty');
  await page.evaluate(() => window.fixture.seed([{
    id: 'saved', at: Date.now(), scope: 'window', name: '这是用于验证窄侧栏布局三十二字超长目录名称请保持操作按钮完整可用', pages: [
      {title: '同名的收纳网页', url: 'https://example.test/page-1'},
      {title: '同名的收纳网页', url: 'https://other.example.test/page-2'},
    ],
  }], 2));
  await page.waitForSelector('[data-folder="saved"] .folder-toggle[aria-expanded="false"]');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.copy-markdown').length), 0,
    'collapsed nonempty folder has no copy icon');
  await page.click('.folder-toggle[aria-expanded="false"]', {label: '展开测试用收纳目录'});
  await checkCopyIcon('[data-folder="saved"]');
  assert.equal(await page.evaluate(() => document.querySelectorAll('[data-folder="saved"] .folder-tools').length), 0,
    'two-page folder has no extra toolbar');
  const checkLayout = async (selector, width, coarse = false) => {
    await page.cdp('Emulation.setDeviceMetricsOverride', {width, height: 580, deviceScaleFactor: 1, mobile: false});
    await page.evaluate(selector => document.querySelector(selector + ' .folder-head').scrollIntoView({block: 'center'}), selector);
    const measure = () => page.evaluate(selector => {
      const folder = document.querySelector(selector);
      const headNode = folder.querySelector('.folder-head');
      const head = headNode.getBoundingClientRect();
      const summary = folder.querySelector('.folder-summary').getBoundingClientRect();
      const title = folder.querySelector('.folder-toggle').getBoundingClientRect();
      const name = folder.querySelector('.folder-name');
      const titleWidth = Math.min(title.width, name.getBoundingClientRect().width);
      // The 32-character narrow fixture must leave room for a readable title.
      // Short, fully visible fixture names need not stretch to this width.
      const titleRequiredWidth = innerWidth === 320 && [...name.textContent].length >= 32 ? 120 : 0;
      const meta = folder.querySelector('.folder-meta');
      const metaBox = meta.getBoundingClientRect();
      const actionsNode = folder.querySelector('.folder-actions');
      const actions = actionsNode.getBoundingClientRect();
      const rename = folder.querySelector('.rename-folder');
      const controls = [rename, ...folder.querySelectorAll('.folder-actions > button')];
      const boxes = controls.map(button => button.getBoundingClientRect());
      const buttons = boxes.slice(1);
      const point = box => ({x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2});
      const titleText = document.createRange();
      titleText.selectNodeContents(name);
      const titleRects = [...titleText.getClientRects()];
      const created = meta.querySelector('.created-label');
      const createdBox = created.getBoundingClientRect();
      const createdStyle = getComputedStyle(created);
      const firstPage = folder.querySelector('.folder-tabs li:first-child').getBoundingClientRect();
      const actionStates = controls.map((button, index) => {
        const box = boxes[index];
        const hit = document.elementFromPoint(point(box).x, point(box).y);
        const style = getComputedStyle(button);
        const groupStyle = getComputedStyle(button === rename ? rename : actionsNode);
        return {
          hit: button.contains(hit), disabled: button.disabled, tabIndex: button.tabIndex,
          opacity: Number(groupStyle.opacity), pointerEvents: style.pointerEvents,
          visibility: style.visibility, display: style.display,
        };
      });
      return {
        width: innerWidth,
        fineHover: matchMedia('(hover: hover) and (pointer: fine)').matches,
        coarse: matchMedia('(pointer: coarse)').matches,
        nonhover: matchMedia('(hover: none)').matches,
        overflow: [document.documentElement, document.body, document.querySelector('#root'),
          document.querySelector('.tab-shelf'), document.querySelector('.directory-main'), folder]
          .some(node => node.scrollWidth > node.clientWidth),
        grid: getComputedStyle(headNode).display === 'grid' && summary.left >= head.left &&
          summary.right <= head.right && actions.left >= head.left && actions.right <= head.right &&
          Math.abs(metaBox.left - summary.left) <= 1 &&
          (matchMedia('(pointer: coarse)').matches
            ? summary.bottom <= metaBox.top && metaBox.bottom <= actions.top &&
              Math.abs(metaBox.right - summary.right) <= 1
            : summary.right <= actions.left && Math.abs(summary.top - actions.top) <= 1 &&
              metaBox.top >= Math.max(summary.bottom, actions.bottom) &&
              Math.abs(metaBox.right - actions.right) <= 1),
        titleWidth, titleRequiredWidth,
        titleUsable: titleWidth > 0 && titleWidth >= titleRequiredWidth &&
          title.left >= summary.left && title.right <= summary.right,
        singleLine: titleRects.length > 0 && titleRects.every(rect =>
          Math.abs(rect.top - titleRects[0].top) <= 1 && Math.abs(rect.bottom - titleRects[0].bottom) <= 1) &&
          getComputedStyle(name).whiteSpace === 'nowrap' &&
          getComputedStyle(meta).whiteSpace === 'nowrap' &&
          metaBox.height <= parseFloat(getComputedStyle(meta).lineHeight) + 1,
        metaComplete: meta.scrollWidth <= meta.clientWidth && metaBox.width > 0 &&
          [...meta.children].every(child => {
            const box = child.getBoundingClientRect();
            const style = getComputedStyle(child);
            return box.width > 1 && box.height > 1 && box.left >= metaBox.left - 1 &&
              box.right <= metaBox.right + 1 && style.visibility === 'visible' &&
              style.clipPath === 'none' && Number(style.opacity) === 1;
          }) &&
          meta.textContent === meta.title && created.textContent.includes('创建于') &&
          createdBox.width > 8 && createdBox.height > 1 && createdStyle.clipPath === 'none' &&
          createdStyle.visibility === 'visible' && Number(createdStyle.opacity) === 1 &&
          createdBox.left >= metaBox.left && createdBox.right <= metaBox.right &&
          meta.querySelector('time').textContent.length > 0 &&
          meta.querySelector('.folder-count').textContent.includes('页') &&
          meta.querySelector('.folder-range').textContent.trim().length > 1,
        aligned: buttons.length === 3 && buttons.every((box, index) => box.width >= 24 && box.height >= 24 &&
          Math.abs((box.top + box.bottom - actions.top - actions.bottom) / 2) <= 1 &&
          box.left >= actions.left && box.right <= actions.right && box.right <= innerWidth &&
          (index === 0 || buttons[index - 1].right <= box.left)),
        touchTargets: boxes.every(box => box.width >= 44 && box.height >= 44),
        actionStates,
        hitTargets: actionStates.every(state => state.hit && !state.disabled && state.opacity === 1 &&
          state.pointerEvents !== 'none' && state.visibility === 'visible'),
        hiddenActions: actionStates.every(state => !state.hit && state.opacity === 0 && state.pointerEvents === 'none'),
        tabbable: actionStates.every(state => !state.disabled && state.tabIndex === 0 &&
          state.visibility === 'visible' && state.display !== 'none'),
        hover: folder.matches(':hover'), focus: folder.matches(':focus-within'),
        geometry: [head, summary, title, metaBox, actions, ...boxes].flatMap(box => [box.x, box.y, box.width, box.height]),
        titlePoint: point(title), buttonPoints: boxes.map(point),
        bodyPoint: point(firstPage),
      };
    }, selector);
    const leave = async () => {
      await page.evaluate(() => document.activeElement?.blur());
      await move({x: 0, y: 0});
      await page.waitForFunction(selector => {
        const folder = document.querySelector(selector);
        const hidden = matchMedia('(hover: hover) and (pointer: fine)').matches;
        return !folder.matches(':hover, :focus-within') &&
          ['.folder-actions', '.rename-folder'].every(target =>
            Number(getComputedStyle(folder.querySelector(target)).opacity) === (hidden ? 0 : 1));
      }, selector);
    };
    await leave();
    const layout = await measure();
    assert.equal(layout.width, width, 'component/mock uses requested CSS viewport width');
    assert.equal(layout.overflow, false, 'no horizontal overflow at ' + width + 'px');
    assert.ok(layout.grid, coarse
      ? 'coarse layout keeps title and full-width metadata above a separate nonoverlapping action row'
      : 'fine layout keeps summary/actions in the first row and complete full-width metadata below');
    assert.ok(layout.titleUsable,
      'title remains readable at ' + width + 'px: visible width ' + layout.titleWidth +
      'px; required minimum ' + layout.titleRequiredWidth + 'px');
    assert.ok(layout.singleLine && layout.metaComplete,
      'title stays on one line and metadata including 创建于 remains complete at ' + width + 'px');
    assert.ok(layout.aligned && layout.tabbable, 'aligned actions retain their natural Tab order while hidden');
    if (coarse) {
      assert.ok(layout.coarse && layout.nonhover, 'touch emulation actually has coarse pointer and no hover');
      assert.ok(layout.touchTargets, 'coarse targets are at least 44 by 44 CSS pixels');
    } else {
      assert.ok(layout.fineHover, 'desktop assertions require actual fine-pointer hover media');
    }
    assert.ok(layout.fineHover ? layout.hiddenActions : layout.hitTargets,
      'idle actions are unclickable on fine hover and directly available without hover');
    const stem = selector.replace(/[^a-z0-9-]/gi, '') + '-' + width + (coarse ? '-touch' : '-fine');
    await capture(stem + '-idle', layout);
    const assertStable = state => {
      assert.ok(state.hitTargets, 'rename/delete/copy/open are visible and hit-testable');
      assert.ok(state.geometry.every((value, index) => Math.abs(value - layout.geometry[index]) <= 0.25),
        'hover/focus do not move or resize title, metadata or actions');
    };
    let previous = layout.titlePoint;
    await hoverTitle(selector);
    assertStable(await measure());
    // Trace the actual route rather than teleporting only between endpoints.
    for (const destination of [...layout.buttonPoints, layout.bodyPoint, ...layout.buttonPoints]) {
      for (let step = 1; step <= 4; step++) {
        await move({x: previous.x + (destination.x - previous.x) * step / 4,
          y: previous.y + (destination.y - previous.y) * step / 4});
        const state = await measure();
        assert.ok(state.hover, 'whole-folder hover remains continuous from title through actions and body');
        assertStable(state);
      }
      previous = destination;
    }
    await capture(stem + '-hover', await measure());
    await leave();
    // The 101-page fixture has its own paging controls before the first page.
    // Its copy regression stops at copy; the two-page fixture checks the entire direct chain.
    const keyboardTarget = await page.evaluate(selector => document.querySelector(selector + ' .folder-paging')
      ? '.copy-markdown' : '.folder-tabs li:first-child .open-tab', selector);
    await tabTo(selector, keyboardTarget, async control => {
      const state = await measure();
      assert.ok(state.focus, 'Tab reveals actions via whole-folder focus-within at ' + control);
      // Give opacity transitions time to complete without disabling them in the fixture.
      await page.waitForFunction(selector => ['.folder-actions', '.rename-folder'].every(target =>
        Number(getComputedStyle(document.querySelector(selector + ' ' + target)).opacity) === 1), selector);
      const focused = await measure();
      assertStable(focused);
      assert.ok(await page.evaluate(() => {
        const active = document.activeElement;
        return [getComputedStyle(active), getComputedStyle(active, '::after')].some(style =>
          (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== 'none');
      }), 'keyboard focus has a visible ring at ' + control);
      if (control === '.copy-markdown') await capture(stem + '-focus', focused);
    });
    await leave();
    const blurred = await measure();
    assert.ok(blurred.fineHover ? blurred.hiddenActions : blurred.hitTargets,
      'leaving hover and focus restores the correct idle state');
    assert.ok(blurred.geometry.every((value, index) => Math.abs(value - layout.geometry[index]) <= 0.25),
      'blur does not cause layout movement');
  };
  for (const width of [320, 360, 460]) await checkLayout('[data-folder="saved"]', width);
  await page.cdp('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 1});
  try {
    for (const width of [320, 360, 460]) await checkLayout('[data-folder="saved"]', width, true);
  } finally {
    await page.cdp('Emulation.setTouchEmulationEnabled', {enabled: false});
  }
  await page.cdp('Emulation.setDeviceMetricsOverride', {width: 300, height: 580, deviceScaleFactor: 1, mobile: false});
  const first = '.folder-tabs li:first-child .open-tab';
  const second = '.folder-tabs li:last-child .open-tab';

  await tabTo('[data-folder="saved"]');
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

  // Clipboard and host receipts below are deliberately component/mock evidence.
  await page.evaluate(() => {
    window.markdownCopies = [];
    window.rejectCopy = false;
    Object.defineProperty(navigator, 'clipboard', {value: {async writeText(markdown) {
      if (window.rejectCopy) throw new DOMException('Clipboard denied', 'NotAllowedError');
      window.markdownCopies.push(markdown);
    }}});
  });
  const saved = '[data-folder="saved"]';
  const savedBefore = await page.evaluate(() => window.fixture.batches());
  const savedName = savedBefore[0].name;
  assert.equal([...savedName].length, 32, 'narrow layout fixture uses an actual 32-character folder name');
  const twoPageMarkdown = [
    '## ' + savedName, '',
    '- [同名的收纳网页](https://example.test/page-1)',
    '- [同名的收纳网页](https://other.example.test/page-2)', '',
  ].join('\n');
  await hoverTitle(saved);
  await page.click(saved + ' .copy-markdown', {label: 'component/mock 鼠标复制两页目录'});
  await page.waitForFunction(() => window.markdownCopies.length === 1 &&
    document.querySelector('.status').textContent.includes('已复制 2 个网页'));
  await capture('two-page-mouse-copy', {input: 'mouse', copiedPages: 2,
    markdown: await page.evaluate(() => window.markdownCopies[0])});
  await move({x: 0, y: 0});
  await tabTo(saved, '.copy-markdown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.markdownCopies.length === 2 &&
    document.querySelector('.status').textContent.includes('已复制 2 个网页'));
  assert.deepEqual(await page.evaluate(() => window.markdownCopies), [twoPageMarkdown, twoPageMarkdown],
    'mouse and keyboard mock copies preserve the heading, both URLs and original order');
  assert.deepEqual(await page.evaluate(() => window.fixture.batches()), savedBefore,
    'copying leaves both saved pages and their folder unchanged');
  await capture('two-page-keyboard-copy', {input: 'keyboard', copiedPages: 2, markdown: twoPageMarkdown});

  // Reuse the same folder for save/cancel and restored rename focus.
  await tabTo(saved, '.rename-folder');
  await page.keyboard.press('Enter');
  await page.waitForSelector(saved + ' .rename input:focus');
  await page.fill(saved + ' .rename input', '两页目录新名称');
  await page.keyboard.press('Enter');
  await page.waitForSelector(saved + ' .rename-folder:focus');
  assert.equal(await page.evaluate(selector => document.querySelector(selector + ' .folder-name').textContent, saved),
    '两页目录新名称');
  assert.deepEqual(await page.evaluate(() => window.fixture.batches()[0].pages), savedBefore[0].pages,
    'rename save preserves the two pages and their order');
  const afterSave = await page.evaluate(() => ({batches: window.fixture.batches(),
    renames: window.fixture.calls.filter(call => call.operation === 'renameFolder').length}));
  for (const cancelWith of ['Escape', 'button']) {
    await page.keyboard.press('Enter');
    await page.waitForSelector(saved + ' .rename input:focus');
    await page.fill(saved + ' .rename input', '不应保存的取消草稿');
    if (cancelWith === 'Escape') await page.keyboard.press('Escape');
    else await page.click(saved + ' .rename button[aria-label="取消编辑目录名称"]');
    await page.waitForSelector(saved + ' .rename-folder:focus');
    assert.deepEqual(await page.evaluate(() => ({batches: window.fixture.batches(),
      renames: window.fixture.calls.filter(call => call.operation === 'renameFolder').length})), afterSave,
    'cancel by ' + cancelWith + ' preserves the saved name and does not request a rename');
    assert.ok(await page.evaluate(selector => document.querySelector(selector).matches(':focus-within'), saved),
      'rename cancellation restores focus-within so actions remain discoverable');
  }

  const beforeWholeOpen = await page.evaluate(() => ({opened: window.fixture.opened.length, calls: window.fixture.calls.length}));
  await checkCopyIcon(saved);
  await hoverTitle(saved);
  await page.click(saved + ' .open-folder', {label: 'component/mock 直接打开整个目录'});
  await page.waitForFunction(() => !document.querySelector('[data-folder="saved"]') &&
    document.querySelector('.tab-shelf').getAttribute('aria-busy') === 'false');
  assert.deepEqual(await page.evaluate(start => window.fixture.opened.slice(start), beforeWholeOpen.opened),
    ['https://example.test/page-1', 'https://other.example.test/page-2'],
    'direct whole-folder open preserves both URLs and their original order');
  assert.deepEqual(await page.evaluate(start => window.fixture.calls.slice(start)
    .filter(call => ['openFolder', 'restore', 'confirm'].includes(call.operation))
    .map(call => ({operation: call.operation, batchId: call.payload.batchId})), beforeWholeOpen.calls),
  [{operation: 'openFolder', batchId: 'saved'}], 'one direct click opens the whole folder without a submenu or confirmation');
  assert.deepEqual(await page.evaluate(() => window.fixture.batches()), [],
    'successful whole-folder open removes the directory from storage and UI');

  await page.evaluate(() => {
    window.markdownCopies = [];
    window.rejectCopy = true;
    const pages = Array.from({length: 101}, (_, index) => ({
      title: '网页 ' + (index + 1), url: 'https://example.test/page-' + (index + 1),
    }));
    pages[0] = {title: '指南 [API]\n*示例* &copy;', url: 'https://example.test/a)b?q=(x)&copy;'};
    window.fixture.seed([
      {id: 'markdown', at: Date.now(), scope: 'window', name: '资料 [合集] #', pages},
      {id: 'empty', at: Date.now() - 1000, scope: 'window', name: '旧空目录', pages: []},
    ]);
  });
  await page.click('[data-folder="empty"] .folder-toggle');
  await page.waitForSelector('.folder-empty');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.copy-markdown').length), 0);
  await page.click('[data-folder="markdown"] .folder-toggle');
  await checkCopyIcon('[data-folder="markdown"]');
  for (const width of [320, 360, 460]) await checkLayout('[data-folder="markdown"]', width);
  await page.click('.folder-paging button:last-child');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.folder-tabs li').length), 1);
  const beforeCopy = await page.evaluate(() => ({folders: window.fixture.batches(), calls: window.fixture.calls.length}));
  await hoverTitle('[data-folder="markdown"]');
  await page.click('.copy-markdown');
  await page.waitForFunction(() => document.querySelector('.status').textContent.includes('复制失败'));
  await page.evaluate(() => { window.rejectCopy = false; });
  await move({x: 0, y: 0});
  await tabTo('[data-folder="markdown"]', '.copy-markdown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.status').textContent.includes('已复制 101 个网页'));
  assert.deepEqual(await page.evaluate(() => window.markdownCopies), [[
    '## 资料 \\[合集\\] \\#',
    '',
    '- [指南 \\[API\\] \\*示例\\* \\&copy;](https://example.test/a\\)b?q=\\(x\\)\\&copy;)',
    ...Array.from({length: 100}, (_, index) => '- [网页 ' + (index + 2) + '](https://example.test/page-' + (index + 2) + ')'),
    '',
  ].join('\n')]);
  assert.deepEqual(await page.evaluate(() => ({folders: window.fixture.batches(), calls: window.fixture.calls.length})), beforeCopy);
  await page.evaluate(() => window.fixture.seed([{
    id: 'hundred', at: Date.now(), scope: 'window', name: '一百页目录',
    pages: Array.from({length: 100}, (_, index) => ({title: '网页 ' + (index + 1), url: 'https://example.test/page-' + (index + 1)})),
  }]));
  await page.waitForSelector('[data-folder="hundred"] .folder-toggle[aria-expanded="false"]');
  await page.click('[data-folder="hundred"] .folder-toggle');
  await page.waitForSelector('[data-folder="hundred"] .folder-tabs li:nth-child(100)');
  await checkCopyIcon('[data-folder="hundred"]');
  assert.equal(await page.evaluate(() => document.querySelectorAll('[data-folder="hundred"] .folder-tools').length), 0,
    '100-page folder has no extra toolbar at the paging boundary');
  console.log('TabShelf component/mock hover, keyboard, single-page/whole-folder open, rename and Markdown copy smoke passed; native acceptance NOT_TESTED');
} finally {
  if (providedSpace === undefined) await task.finish({keep: []});
}
