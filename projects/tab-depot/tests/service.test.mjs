import test from 'node:test';
import assert from 'node:assert/strict';
import {SIDEBAR_TOOL_FORMAT, SIDEBAR_TOOL_STORE, sidebarToolPackageHash} from '../../../src/ui/sidebar-tools/package.js';
import {TOOL_REVOCATION_EPOCHS_STORE} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {panelToolIntentKey} from '../../../src/ui/sidebar-tools/panel-tool-intent.js';
import {FOLDER_NAME_LIMIT, RECENT_LIMIT, TAB_SHELF_CAPABILITY, TAB_SHELF_CLOSE_RECEIPT, TAB_SHELF_ID,
  TAB_SHELF_PROTOCOL, TAB_SHELF_STORE, folderName} from '../trusted/contract.js';
import {createTabShelfService} from '../trusted/service.js';

const windowId = 7;
const epoch = 'installation-1';
const now = 1796000000000;
const menuId = 'opendesk.tab-shelf';
const windowMenu = [menuId + '.window', {title: '收纳当前窗口所有标签页', contexts: ['tab']}];
const menuArchive = {batches: [], menuEpoch: epoch};
const keepTabsArchive = {...menuArchive, autoCloseAfterCollect: false};
const workWindowId = 90;
const workTabId = 901;
const getURL = path => 'chrome-extension://tab-shelf-test/' + path;
const sender = {
  id: 'tab-shelf-test',
  url: getURL('sidepanel.html?toolId=tab-shelf&hostInstanceId=12345678-1234-4abc-8def-123456789abc'),
  documentId: 'tab-shelf-panel',
  frameId: 0,
  documentLifecycle: 'active',
};
const tool = {
  format: SIDEBAR_TOOL_FORMAT, id: TAB_SHELF_ID, version: '0.1.0',
  title: 'TabShelf', description: 'Save open tabs.', capabilities: [TAB_SHELF_CAPABILITY],
  html: '<main>TabShelf</main>', css: '', js: 'void 0;',
};
const packageHash = await sidebarToolPackageHash(tool);

const urlFor = id => 'https://example.test/tab/' + id;
const tab = (id, index, overrides = {}) => ({
  id, index, windowId, incognito: false, pinned: false, highlighted: false,
  title: 'Tab ' + id, url: urlFor(id), status: 'complete', ...overrides,
});
const tabStrip = [tab(33, 3, {highlighted: true}), tab(10, 0),
  tab(22, 2, {highlighted: true}), tab(11, 1, {highlighted: true, active: true})];

function mockContextMenus(runtime, {supportsTabContext = true, removeHook} = {}) {
  const items = new Map();
  const calls = [];
  function reply(callback, error) {
    queueMicrotask(() => {
      if (error) runtime.lastError = {message: error};
      try { callback(); }
      finally { delete runtime.lastError; }
    });
  }
  const contextMenus = {
    create({id, ...properties}, callback) {
      calls.push(['create', id]);
      if (!supportsTabContext && properties.contexts.includes('tab')) return reply(callback, 'Invalid context: tab');
      if (items.has(id)) return reply(callback, 'Duplicate menu ID');
      items.set(id, properties);
      reply(callback);
    },
    update(id, properties, callback) {
      calls.push(['update', id]);
      if (!items.has(id)) return reply(callback, 'Cannot find menu item');
      items.set(id, {...items.get(id), ...properties});
      reply(callback);
    },
    remove(id, callback) {
      calls.push(['remove', id]);
      const remove = () => {
        if (!items.delete(id)) return reply(callback, 'Cannot find menu item');
        for (const [childId, properties] of items) {
          if (properties.parentId === id) items.delete(childId);
        }
        reply(callback);
      };
      if (removeHook) return removeHook(id, remove, message => reply(callback, message));
      remove();
    },
  };
  return {contextMenus, items, calls};
}

function mockEvent() {
  const listeners = new Set();
  return {
    addListener(listener) { listeners.add(listener); },
    removeListener(listener) { listeners.delete(listener); },
    emit(...args) { for (const listener of listeners) listener(...args); },
  };
}

function fixture({tabs = tabStrip, archive, granted = true, supportsTabContext, contextWindowId = windowId, permissionError,
  clock = () => now,
  writeMode, removeHook, sessionFault, openPanel = async () => {}, openTab = (_options, count) => ({id: count, windowId}),
  createMenuTab, afterCreate, afterRemove, windowOverrides = {}} = {}) {
  const store = new Map([
    [SIDEBAR_TOOL_STORE, [tool]],
    [TOOL_REVOCATION_EPOCHS_STORE, {[TAB_SHELF_ID]: epoch}],
  ]);
  if (archive) store.set(TAB_SHELF_STORE, structuredClone(archive));
  const session = new Map();
  const queries = [];
  const opens = [];
  const calls = [];
  const liveTabs = new Map(tabs.map(row => [row.id, {...row}]));
  const liveWindows = new Map([...new Set([windowId, ...tabs.map(row => row.windowId)])].map(id =>
    [id, {id, type: 'normal', incognito: false, ...windowOverrides[id]}]));
  const windowEvents = {onRemoved: mockEvent()};
  const tabEvents = {onRemoved: mockEvent(), onUpdated: mockEvent(), onDetached: mockEvent(),
    onAttached: mockEvent(), onReplaced: mockEvent()};
  const webNavigation = {onBeforeNavigate: mockEvent(), onCommitted: mockEvent()};
  const browser = {liveTabs, liveWindows, windowEvents, tabEvents, webNavigation, revokeMenu() { granted = false; }};
  let archiveReadPending = false;
  const context = {contextType: 'SIDE_PANEL', documentUrl: sender.url, documentId: sender.documentId,
    frameId: 0, incognito: false, windowId: contextWindowId};
  const runtime = {
    id: sender.id,
    getURL,
    async getContexts({contextTypes, documentUrls}) {
      return contextTypes.includes(context.contextType) && documentUrls.includes(context.documentUrl) ? [context] : [];
    },
  };
  const menu = mockContextMenus(runtime, {supportsTabContext, removeHook});
  const api = {
    runtime,
    sidePanel: {open: openPanel},
    contextMenus: menu.contextMenus,
    permissions: {async contains(query) {
      assert.deepEqual(query, {permissions: ['contextMenus']});
      if (permissionError) throw permissionError;
      return granted;
    }},
    storage: {session: {
      async get(key) {
        if (Array.isArray(key)) return Object.fromEntries(key.map(name => [name, structuredClone(session.get(name))]));
        sessionFault?.('get', session.get(key));
        return {[key]: structuredClone(session.get(key))};
      },
      async set(entries) {
        sessionFault?.('set', Object.values(entries)[0]);
        for (const [key, value] of Object.entries(entries)) session.set(key, structuredClone(value));
      },
      async remove(key) { session.delete(key); },
    }, local: {
      async get(keys) {
        const requested = Array.isArray(keys) ? keys : [keys];
        if (archiveReadPending && requested.includes(TAB_SHELF_STORE)) {
          archiveReadPending = false;
          calls.push(['read archive']);
          if (writeMode === 'read-error') throw Error('Archive read-back interrupted');
        }
        return Object.fromEntries(requested.filter(key => store.has(key)).map(key => [key, structuredClone(store.get(key))]));
      },
      async set(entries) {
        if (Object.hasOwn(entries, TAB_SHELF_STORE)) {
          calls.push(['write archive']);
          archiveReadPending = true;
        }
        if (writeMode === 'drop') return;
        if (writeMode === 'reject') throw Error('QUOTA_BYTES quota exceeded');
        for (const [key, value] of Object.entries(entries)) {
          const copy = structuredClone(value);
          if (writeMode === 'partial' && key === TAB_SHELF_STORE) copy.batches[0].pages.pop();
          store.set(key, copy);
        }
        if (writeMode === 'lose-ack') throw Error('Storage reply lost after commit');
      },
    }},
    windows: {
      ...windowEvents,
      async get(id) {
        calls.push(['get window', id]);
        if (!liveWindows.has(id)) throw Error('No window with id: ' + id + '.');
        return {...liveWindows.get(id)};
      },
      async getAll(options) {
        calls.push(['get all windows', options]);
        assert.fail('TabDepot should not enumerate windows');
      },
      async create(options) {
        calls.push(['create window', options]);
        assert.fail('TabDepot should not create a window');
      },
    },
    tabs: {
      ...tabEvents,
      // Allow extra results so the service's own window and privacy checks are exercised.
      async query(query) { queries.push(query); return structuredClone([...liveTabs.values()]); },
      async get(id) {
        calls.push(['get tab', id]);
        if (!liveTabs.has(id)) throw Error('No tab with id: ' + id + '.');
        return {...liveTabs.get(id)};
      },
      async remove(id) {
        calls.push(['remove tab', id]);
        const row = liveTabs.get(id);
        if (!row) throw Error('No tab with id: ' + id + '.');
        liveTabs.delete(id);
        const isWindowClosing = ![...liveTabs.values()].some(other => other.windowId === row.windowId);
        tabEvents.onRemoved.emit(id, {windowId: row.windowId, isWindowClosing});
        if (isWindowClosing) {
          liveWindows.delete(row.windowId);
          windowEvents.onRemoved.emit(row.windowId);
        }
        await afterRemove?.(id, browser);
      },
      async create(options) {
        if (options.index === undefined) {
          opens.push(options);
          return openTab(options, opens.length);
        }
        calls.push(['create tab', options]);
        if (createMenuTab) return createMenuTab(browser);
        assert.ok(liveWindows.has(options.windowId));
        const inWindow = [...liveTabs.values()].filter(row => row.windowId === options.windowId);
        const index = Math.max(options.index, inWindow.filter(row => row.pinned).length);
        for (const row of inWindow) {
          if (row.index >= index) row.index++;
          if (options.active) row.active = false;
        }
        const blank = tab(workTabId, index, {...options, index});
        liveTabs.set(blank.id, blank);
        await afterCreate?.(browser);
        return {...blank};
      },
    },
    webNavigation,
  };
  const locks = new Map();
  const lockManager = {request(name, work) {
    const result = (locks.get(name) ?? Promise.resolve()).then(work);
    locks.set(name, result.catch(() => {}));
    return result;
  }};
  const start = () => createTabShelfService({api, lockManager, now: clock});
  const service = start();
  const dispatch = (operation, payload, {from = sender, installationEpoch = epoch, target = service, hostWindowId} = {}) =>
    target.dispatch({protocol: TAB_SHELF_PROTOCOL, operation, payload, packageHash, epoch: installationEpoch, hostWindowId}, from);
  const click = (scope, anchor, target = service) => target.onMenuClicked({menuItemId: menuId + '.' + scope}, anchor);
  return {store, session, queries, opens, menu, service, start, dispatch, click, browser, calls};
}

const effects = ({calls}) => calls.filter(([method]) =>
  ['write archive', 'read archive', 'create window', 'create tab', 'remove tab'].includes(method));
const removals = ({calls}) => calls.filter(([method]) => method === 'remove tab').map(([, id]) => id);
const creations = ({calls}) => calls.filter(([method]) => method === 'create window').map(([, options]) => options);
const menuTabCreations = ({calls}) => calls.filter(([method]) => method === 'create tab').map(([, options]) => options);
const menuTabOptions = {windowId, url: 'about:blank', index: 0, active: true};

test('menu saves and closes only the right-clicked window in tab-strip order', async () => {
  const otherWindow = windowId + 1;
  const other = tab(50, 0, {windowId: otherWindow});
  const f = fixture({tabs: [...tabStrip, other], archive: menuArchive, contextWindowId: otherWindow});
  await f.click('window', tabStrip[2]);
  const [batch] = f.store.get(TAB_SHELF_STORE).batches;
  assert.equal(batch.scope, 'window');
  assert.deepEqual(batch.pages.map(page => page.url), [10, 11, 22, 33].map(urlFor));
  assert.deepEqual(removals(f), [10, 11, 22, 33]);
  assert.deepEqual(f.queries, [{windowId}]);
  assert.equal(f.calls.some(([method]) => method === 'get all windows' || method === 'create window'), false);
  assert.deepEqual([...f.browser.liveWindows.keys()], [windowId, otherWindow]);
  assert.deepEqual(f.browser.liveTabs.get(other.id), other);
});

test('the last original tab closes after batch read-back and activation of the leftmost tab in the same window', async () => {
  const anchor = tab(7, 0);
  const f = fixture({tabs: [anchor], archive: menuArchive});
  await f.click('window', anchor);
  assert.deepEqual(effects(f), [
    ['write archive'], ['read archive'], ['create tab', menuTabOptions], ['remove tab', anchor.id],
  ]);
  const createAt = f.calls.findIndex(([method]) => method === 'create tab');
  const removeAt = f.calls.findIndex(([method]) => method === 'remove tab');
  assert.ok(f.calls.slice(createAt + 1, removeAt).some(([method, id]) => method === 'get tab' && id === workTabId));
  assert.deepEqual(f.queries, [{windowId}]);
  assert.deepEqual([...f.browser.liveWindows.keys()], [windowId]);
  const blank = f.browser.liveTabs.get(workTabId);
  assert.deepEqual([blank.windowId, blank.url, blank.index, blank.active], [windowId, 'about:blank', 0, true]);
  const {closeReceipt, batches} = await f.dispatch('read');
  assert.equal(closeReceipt.batchId, batches[0].id);
  assert.equal(closeReceipt.workWindowId, windowId);
  assert.deepEqual([closeReceipt.scope, closeReceipt.saved, closeReceipt.closed, closeReceipt.retained], ['window', 1, 1, 0]);
});

test('the menu hands off to TabShelf in the same window for viewing and explicit restore', async () => {
  const anchor = tab(10, 0);
  const panelCalls = [];
  const f = fixture({tabs: [anchor], archive: menuArchive,
    openPanel: async options => { panelCalls.push(options); },
    openTab: ({windowId}) => ({id: 1001, windowId})});
  await f.service.syncMenu();
  await f.click('window', anchor);
  assert.deepEqual(panelCalls, [{windowId}]);
  const route = f.session.get(panelToolIntentKey(windowId));
  assert.deepEqual([route.windowId, route.tabId, route.toolId], [windowId, workTabId, TAB_SHELF_ID]);
  const {batches, closeReceipt} = await f.dispatch('read');
  assert.equal(batches.length, 1);
  assert.equal(closeReceipt.batchId, batches[0].id);
  assert.deepEqual(f.opens, []);
  await f.dispatch('restore', {batchId: closeReceipt.batchId, pageIndex: 0});
  assert.deepEqual(f.opens, [{windowId, url: anchor.url, active: false}]);
  assert.equal(f.store.get(TAB_SHELF_STORE).batches.length, 1);
});

test('the persisted blank-tab switch skips creating a tab or window for the right-click action', async () => {
  const anchor = tab(7, 0);
  const other = tab(8, 0, {windowId: windowId + 1});
  const f = fixture({tabs: [anchor, other], contextWindowId: other.windowId});
  assert.equal((await f.dispatch('read')).openBlankAfterMenu, true);
  assert.deepEqual(await f.dispatch('setOpenBlankAfterMenu', {enabled: false}), {openBlankAfterMenu: false});
  const worker = f.start();
  assert.equal((await f.dispatch('read', undefined, {target: worker})).openBlankAfterMenu, false);
  f.calls.length = 0;
  await f.click('window', anchor, worker);
  assert.deepEqual(effects(f), [['write archive'], ['read archive'], ['remove tab', anchor.id]]);
  assert.deepEqual([...f.browser.liveWindows.keys()], [other.windowId]);
  assert.deepEqual(f.browser.liveTabs.get(other.id), other);
  const {batches, closeReceipt} = await f.dispatch('read', undefined, {target: worker});
  assert.equal(closeReceipt.batchId, batches[0].id);
  assert.deepEqual([closeReceipt.saved, closeReceipt.closed, closeReceipt.unknown], [1, 1, false]);
});

test('a rejected panel open leaves the completed batch accessible from the same window', async () => {
  const anchor = tab(10, 0);
  const f = fixture({tabs: [anchor], archive: menuArchive,
    openPanel: async () => { throw Error('Chrome rejected the gesture'); }});
  await f.click('window', anchor);
  const {closeReceipt, batches} = await f.dispatch('read');
  assert.equal(batches.length, 1);
  assert.equal(closeReceipt.batchId, batches[0].id);
  assert.equal(closeReceipt.closed, 1);
  assert.ok(closeReceipt.panelFallback);
  assert.equal(f.browser.liveWindows.has(windowId), true);
});

test('menu clicks for retired scopes do not save tabs', async () => {
  const archive = {batches: [], menuEpoch: epoch};
  const {click, queries, store} = fixture({archive});
  for (const scope of ['current', 'selected', 'left', 'right']) await click(scope, tabStrip[2]);
  assert.deepEqual(queries, []);
  assert.deepEqual(store.get(TAB_SHELF_STORE), archive);
});

test('startup registers one top-level tab action by default when Chrome permission has been granted', async () => {
  const {service, menu, store} = fixture();
  assert.equal(await service.syncMenu(), 'ready');
  assert.deepEqual([...menu.items], [windowMenu]);
  assert.equal(store.has(TAB_SHELF_STORE), false);
});

test('syncing an existing menu updates the registered items without creating duplicates', async () => {
  const {dispatch, menu, service} = fixture();
  await dispatch('menu', {enabled: true});
  menu.calls.length = 0;
  assert.equal(await service.syncMenu(), 'ready');
  assert.deepEqual(menu.calls, [['remove', menuId], ['update', windowMenu[0]]]);
  assert.deepEqual([...menu.items], [windowMenu]);
});

test('disabling the menu removes the top-level action', async () => {
  const {dispatch, menu, service, start} = fixture();
  await service.syncMenu();
  assert.deepEqual(await dispatch('menu', {enabled: false}), {menuEnabled: false, menuStatus: 'disabled'});
  assert.equal(await start().syncMenu(), 'disabled');
  assert.equal(menu.items.size, 0);
});

test('sync replaces the legacy submenu for an already enabled installation', async () => {
  const archive = {batches: [], menuEpoch: epoch};
  const {menu, service, store} = fixture({archive});
  menu.items.set(menuId, {title: 'TabShelf · 标签收纳', contexts: ['tab']});
  for (const scope of ['current', 'selected', 'left', 'right', 'window']) {
    menu.items.set(menuId + '.' + scope, {title: scope, parentId: menuId, contexts: ['tab']});
  }
  menu.items.set('other-tool', {title: 'Other tool', contexts: ['page']});

  assert.equal(await service.syncMenu(), 'ready');
  assert.deepEqual([...menu.items], [['other-tool', {title: 'Other tool', contexts: ['page']}], windowMenu]);
  assert.deepEqual(store.get(TAB_SHELF_STORE), archive);
});

test('startup leaves Chrome menus untouched and reports that optional permission is needed', async () => {
  const {dispatch, menu, service} = fixture({granted: false});
  assert.equal(await service.syncMenu(), 'permission-required');
  assert.deepEqual(await dispatch('menuStatus'), {menuEnabled: true, menuStatus: 'permission-required'});
  assert.deepEqual(menu.calls, []);
});

test('enabling without Chrome permission persists the preference without browser effects', async () => {
  const f = fixture({archive: {batches: [], menuEpoch: null}, granted: false});
  assert.deepEqual(await f.dispatch('menu', {enabled: true}), {menuEnabled: true, menuStatus: 'permission-required'});
  assert.equal(f.store.get(TAB_SHELF_STORE).menuEpoch, epoch);
  const restarted = f.start();
  assert.equal((await f.dispatch('read', undefined, {target: restarted})).menuEnabled, true);
  assert.equal(await restarted.syncMenu(), 'permission-required');
  assert.deepEqual(f.menu.calls, []);
  assert.deepEqual(f.queries, []);
  assert.deepEqual(f.opens, []);
});

test('reports unsupported when Chrome rejects the tab context', async () => {
  const {dispatch, menu, store} = fixture({archive: {batches: [], menuEpoch: null}, supportsTabContext: false});
  assert.deepEqual(await dispatch('menu', {enabled: true}), {menuEnabled: true, menuStatus: 'unsupported'});
  assert.equal(store.get(TAB_SHELF_STORE).menuEpoch, epoch);
  assert.deepEqual(await dispatch('menuStatus'), {menuEnabled: true, menuStatus: 'unsupported'});
  assert.equal(menu.items.size, 0);
});

test('a menu click without current permission leaves the archive untouched', async () => {
  const archive = {batches: [], menuEpoch: epoch};
  const panelCalls = [];
  const {click, queries, store, session} = fixture({archive, granted: false, openPanel: async window => panelCalls.push(window)});
  await click('window', tabStrip[2]);
  assert.deepEqual(panelCalls, []);
  assert.deepEqual(queries, []);
  assert.deepEqual(store.get(TAB_SHELF_STORE), archive);
  assert.equal(session.size, 0);
});

test('collection saves committed web URLs in the current normal window regardless of load state', async () => {
  const f = fixture({tabs: [
    tab(1, 0), tab(2, 1, {windowId: windowId + 1}), tab(3, 2, {incognito: true}),
    tab(4, 3, {url: 'chrome://settings/'}), tab(5, 4, {pendingUrl: 'https://example.test/pending'}),
    tab(6, 5, {url: 'http://example.test/restorable'}), tab(7, 6, {status: 'loading'}),
    tab(8, 7, {status: 'unloaded', discarded: true}), tab(9, 8, {status: 'unloaded'}),
    tab(10, 9, {url: undefined, pendingUrl: 'https://example.test/initial-load', status: 'loading'}),
  ], archive: keepTabsArchive});
  const result = await f.dispatch('collect');
  assert.deepEqual(f.queries, [{windowId}]);
  assert.deepEqual(creations(f), []);
  assert.deepEqual(removals(f), []);
  assert.deepEqual(result.batches[0].pages.map(page => page.url),
    [urlFor(1), 'http://example.test/restorable', ...[7, 8, 9].map(urlFor)]);
  assert.deepEqual({saved: result.saved, skipped: result.skipped}, {saved: 5, skipped: 3});
  assert.equal(result.pendingNotice, '网页打开后再收纳。');
});

test('scoped collection uses the live active tab of the bound window and preserves tab order', async () => {
  const other = windowId + 1;
  const tabs = [tab(25, 5), tab(12, 1, {url: 'chrome://newtab/'}), tab(13, 2, {active: true}),
    tab(10, 0), tab(24, 4, {status: 'loading', pendingUrl: urlFor(240)}), tab(23, 3), tab(30, 0, {windowId: other, active: true}),
    tab(31, 1, {windowId: other}), tab(32, 0, {incognito: true})];
  const f = fixture({tabs, archive: keepTabsArchive});
  const left = await f.dispatch('collect', {scope: 'left'});
  const right = await f.dispatch('collect', {scope: 'right'});
  const all = await f.dispatch('collect', {scope: 'window'});
  assert.deepEqual([left, right, all].map(result => [result.batches[0].scope, result.saved, result.skipped,
    result.batches[0].pages.map(page => page.url)]), [
    ['left', 1, 1, [urlFor(10)]],
    ['right', 2, 1, [urlFor(23), urlFor(25)]],
    ['window', 4, 2, [10, 13, 23, 25].map(urlFor)],
  ]);
  assert.deepEqual([left, right, all].map(result => result.batches[0].autoName), ['Tab 10', 'Tab 23', 'Tab 13']);

  f.browser.liveTabs.get(13).active = false;
  f.browser.liveTabs.get(10).active = true;
  await assert.rejects(f.dispatch('collect', {scope: 'left'}), {code: 'E_TAB_SHELF_EMPTY'});
  f.browser.liveTabs.get(10).active = false;
  f.browser.liveTabs.get(25).active = true;
  await assert.rejects(f.dispatch('collect', {scope: 'right'}), {code: 'E_TAB_SHELF_EMPTY'});
  f.browser.liveTabs.get(25).active = false;
  await assert.rejects(f.dispatch('collect', {scope: 'right'}), {code: 'E_TAB_CHANGED'});
  await assert.rejects(f.dispatch('collect', {scope: 'all'}), {code: 'E_TAB_SHELF'});
  assert.deepEqual(f.store.get(TAB_SHELF_STORE).batches, all.batches);
  assert(f.queries.every(query => query.windowId === windowId));
  assert.deepEqual(creations(f), []);
  assert.deepEqual(removals(f), []);
});

test('including the active tab extends side collection in strip order while preserving eligibility and window scope', async () => {
  const f = fixture({archive: keepTabsArchive, tabs: [tab(30, 3), tab(10, 0), tab(20, 2, {active: true}),
    tab(15, 1, {url: 'chrome://settings/'})]});
  const selection = async (scope, includeCurrent) => {
    const result = await f.dispatch('collect', {scope, includeCurrent});
    return [result.batches[0].pages.map(page => page.url), result.skipped];
  };
  assert.deepEqual(await selection('left', true), [[10, 20].map(urlFor), 1]);
  assert.deepEqual(await selection('right', true), [[20, 30].map(urlFor), 0]);
  assert.deepEqual(await selection('left', false), [[urlFor(10)], 1]);
  assert.deepEqual(await selection('window', true), [[10, 20, 30].map(urlFor), 1]);

  const activate = id => {
    for (const tab of f.browser.liveTabs.values()) tab.active = tab.id === id;
  };
  activate(10);
  assert.deepEqual(await selection('left', true), [[urlFor(10)], 0]);
  activate(30);
  assert.deepEqual(await selection('right', true), [[urlFor(30)], 0]);
  f.browser.liveTabs.get(30).status = 'loading';
  assert.deepEqual(await selection('right', true), [[urlFor(30)], 0]);
  f.browser.liveTabs.get(30).pendingUrl = urlFor(300);
  const before = f.store.get(TAB_SHELF_STORE).batches;
  await assert.rejects(selection('right', true), {code: 'E_TAB_SHELF_PENDING', message: '网页打开后再收纳。'});
  assert.deepEqual(f.store.get(TAB_SHELF_STORE).batches, before);
  activate(15);
  assert.deepEqual(await selection('right', true), [[urlFor(20)], 2]);
  assert.deepEqual(creations(f), []);
  assert.deepEqual(removals(f), []);
});

test('sidebar auto-close defaults on and closes just the saved pages in the chosen scope', async () => {
  const f = fixture({archive: menuArchive, granted: false, tabs: [tab(1, 0, {pinned: true}), tab(2, 1),
    tab(3, 2, {url: urlFor(2)}), tab(4, 3, {active: true}), tab(5, 4), tab(6, 0, {windowId: windowId + 1})]});
  assert.equal((await f.dispatch('read')).autoCloseAfterCollect, true);
  const result = await f.dispatch('collect', {scope: 'left', includeCurrent: true});
  assert.deepEqual(result.batches[0].pages.map(page => page.url), [1, 2, 2, 4].map(urlFor));
  assert.equal(result.batches[0].autoName, 'Tab 4');
  assert.deepEqual([result.closeReceipt.closed, result.closeReceipt.retained], [2, 2]);
  assert.deepEqual(removals(f), [2, 4]);
  assert.deepEqual(creations(f), []);
  assert.deepEqual([...f.browser.liveTabs.keys()], [1, 3, 5, 6]);
});

test('sidebar saves discarded and loading tabs and closes only stable originals', async () => {
  const f = fixture({tabs: [tab(1, 0, {status: 'unloaded', discarded: true}), tab(2, 1, {status: 'loading'}),
    tab(3, 2, {pendingUrl: urlFor(30)}), tab(4, 3, {active: true}), tab(5, 4)]});
  const {batches, saved, skipped, closeReceipt, pendingNotice} = await f.dispatch('collect', {scope: 'left', includeCurrent: true});
  assert.deepEqual(batches[0].pages.map(page => page.url), [1, 2, 4].map(urlFor));
  assert.deepEqual([saved, skipped, closeReceipt.closed, closeReceipt.retained], [3, 1, 2, 2]);
  assert.equal(pendingNotice, '网页打开后再收纳。');
  assert.deepEqual(removals(f), [1, 4]);
  assert.deepEqual([...f.browser.liveTabs.keys()], [2, 3, 5]);
});

test('native menu reports a pending web navigation until the page can be collected', async () => {
  const anchor = tab(1, 0, {url: 'chrome://newtab/', pendingUrl: urlFor(10), status: 'loading'});
  const system = tab(2, 1, {url: 'chrome://settings/', pendingUrl: 'chrome://extensions/'});
  let time = now;
  const f = fixture({tabs: [anchor, system], archive: keepTabsArchive, clock: () => time, contextWindowId: -1});
  await f.click('window', anchor);
  const read = hostWindowId => f.dispatch('read', undefined, {hostWindowId});
  const waiting = await read(windowId);
  assert.deepEqual(waiting.batches, []);
  assert.equal(waiting.closeReceipt.pendingNotice, '网页打开后再收纳。');
  assert.equal((await read(windowId + 1)).closeReceipt.pendingNotice, undefined);
  assert.deepEqual(effects(f), []);
  const liveAnchor = f.browser.liveTabs.get(anchor.id);
  Object.assign(liveAnchor, {url: anchor.pendingUrl, pendingUrl: undefined, status: 'complete'});
  time += 1000;
  await f.click('window', liveAnchor);
  const collected = await read(windowId);
  assert.deepEqual(collected.batches[0].pages.map(page => page.url), [anchor.pendingUrl]);
  assert.equal(collected.closeReceipt.pendingNotice, undefined);
  assert.deepEqual(creations(f), []);
  assert.deepEqual(removals(f), []);
});

test('an archived discarded tab that wakes up during collection stays open', async () => {
  const f = fixture({tabs: [tab(1, 0, {active: true}), tab(7, 1, {status: 'unloaded', discarded: true})],
    afterCreate: ({liveTabs, tabEvents}) => {
      Object.assign(liveTabs.get(7), {status: 'complete', discarded: false});
      tabEvents.onUpdated.emit(7, {discarded: false});
    }});
  await f.click('window', tab(1, 0));
  const {batches, closeReceipt} = await f.dispatch('read');
  assert.deepEqual(batches[0].pages.map(page => page.url), [1, 7].map(urlFor));
  assert.deepEqual([closeReceipt.saved, closeReceipt.closed, closeReceipt.retained], [2, 1, 1]);
  assert.deepEqual(removals(f), [1]);
});

test('sidebar collection keeps the window available when every original tab closes', async () => {
  const f = fixture({tabs: [tab(1, 0, {active: true})]});
  const {closeReceipt} = await f.dispatch('collect');
  assert.equal(closeReceipt.closed, 1);
  assert.deepEqual(menuTabCreations(f), [menuTabOptions]);
  assert.deepEqual([...f.browser.liveTabs.keys()], [workTabId]);
});

test('the saved auto-close opt-out survives a worker restart and applies to both collection entry points', async () => {
  const f = fixture({tabs: [tab(1, 0, {active: true})]});
  assert.deepEqual(await f.dispatch('setAutoCloseAfterCollect', {enabled: false}), {autoCloseAfterCollect: false});
  const target = f.start();
  assert.equal((await f.dispatch('read', undefined, {target})).autoCloseAfterCollect, false);
  const sidebar = await f.dispatch('collect', {scope: 'window'}, {target});
  await target.syncMenu();
  await f.click('window', f.browser.liveTabs.get(1), target);
  const {batches, closeReceipt} = await f.dispatch('read', undefined, {target});
  assert.equal(batches.length, 2);
  assert.deepEqual(batches[0].pages, sidebar.batches[0].pages);
  assert.deepEqual([closeReceipt.saved, closeReceipt.closed, closeReceipt.unknown], [1, 0, false]);
  assert.deepEqual(creations(f), []);
  assert.deepEqual(removals(f), []);
});

test('retired sidebar close commands are rejected without touching tabs or windows', async () => {
  const f = fixture({tabs: [tab(1, 0), tab(2, 0, {windowId: windowId + 1})]});
  await assert.rejects(f.dispatch('prepareClose', {scope: 'window'}), {code: 'E_TAB_SHELF'});
  await assert.rejects(f.dispatch('prepareClose', {scope: 'all'}), {code: 'E_TAB_SHELF'});
  await assert.rejects(f.dispatch('cancelClose', {id: 'previous-plan'}), {code: 'E_TAB_SHELF'});
  await assert.rejects(f.dispatch('close', {id: 'previous-plan'}), {code: 'E_TAB_SHELF'});
  assert.deepEqual(f.queries, []);
  assert.deepEqual(effects(f), []);
  assert.equal(f.calls.some(([method]) => method === 'get all windows'), false);
  assert.equal(f.browser.liveTabs.size, 2);
});

test('a previous all-window batch stays readable and its unknown receipt still fences the native menu', async () => {
  const batch = {id: 'previous-batch', at: now, scope: 'all', pages: [{title: 'Tab 1', url: urlFor(1)}]};
  const anchor = tab(1, 0);
  const f = fixture({tabs: [anchor], archive: {...menuArchive, batches: [batch]}});
  const receipt = {id: 'previous-close', epoch, scope: 'all', batchId: batch.id, status: 'pending', unknown: true};
  f.session.set(TAB_SHELF_CLOSE_RECEIPT, receipt);
  assert.deepEqual((await f.dispatch('read')).batches, [batch]);
  assert.deepEqual((await f.dispatch('read')).closeReceipt, receipt);
  await f.click('window', anchor);
  assert.deepEqual(effects(f), []);
  assert.equal((await f.dispatch('read', {acknowledgeClose: receipt.id})).closeReceipt.acknowledged, true);
  assert.deepEqual(effects(f), []);
  await f.click('window', anchor);
  assert.deepEqual(removals(f), [anchor.id]);
  assert.equal((await f.dispatch('read')).batches[1].id, batch.id);
});

test('fixed, duplicate and special pages stay open while the uniquely saved unpinned page closes', async () => {
  const f = fixture({tabs: [tab(1, 0), tab(2, 1, {url: urlFor(1)}), tab(3, 2, {pinned: true}),
    tab(4, 3, {url: 'chrome://settings/'})]});
  await f.click('window', tab(1, 0));
  const {batches, closeReceipt} = await f.dispatch('read');
  assert.deepEqual(batches[0].pages.map(page => page.url), [1, 3].map(urlFor));
  assert.deepEqual(removals(f), [1]);
  assert.deepEqual([...f.browser.liveTabs.keys()], [2, 3, 4, workTabId]);
  assert.deepEqual([closeReceipt.saved, closeReceipt.closed, closeReceipt.retained], [2, 1, 3]);
});

test('a window with only fixed and skipped pages needs no blank tab', async () => {
  const f = fixture({tabs: [tab(1, 0, {pinned: true}), tab(2, 1, {url: 'chrome://settings/'})]});
  await f.click('window', tab(1, 0));
  const {closeReceipt} = await f.dispatch('read');
  assert.deepEqual([closeReceipt.saved, closeReceipt.closed, closeReceipt.retained, closeReceipt.skipped], [1, 0, 2, 1]);
  assert.deepEqual(menuTabCreations(f), []);
  assert.deepEqual(removals(f), []);
});

const tabChanges = {
  'changed URL': ({liveTabs}) => { liveTabs.get(7).url = urlFor(70); },
  'loading status': ({liveTabs}) => { liveTabs.get(7).status = 'loading'; },
  'same-URL navigation': ({webNavigation}) => {
    webNavigation.onBeforeNavigate.emit({tabId: 7, frameId: 0, url: urlFor(7)});
  },
  'detach and return to the original window': ({tabEvents}) => {
    tabEvents.onDetached.emit(7, {oldWindowId: windowId, oldPosition: 1});
    tabEvents.onAttached.emit(7, {newWindowId: windowId, newPosition: 1});
  },
  'move to another window': ({liveTabs, liveWindows, tabEvents}) => {
    const newWindowId = windowId + 1;
    liveWindows.set(newWindowId, {id: newWindowId, type: 'normal', incognito: false});
    liveTabs.get(7).windowId = newWindowId;
    tabEvents.onDetached.emit(7, {oldWindowId: windowId, oldPosition: 1});
    tabEvents.onAttached.emit(7, {newWindowId, newPosition: 0});
  },
  'newly pinned status': ({liveTabs}) => { liveTabs.get(7).pinned = true; },
  'unknown pinned status': ({liveTabs}) => { delete liveTabs.get(7).pinned; },
  'unknown incognito status': ({liveTabs}) => { delete liveTabs.get(7).incognito; },
};

for (const [change, afterCreate] of Object.entries(tabChanges)) {
  test('closing retains a snapshotted tab after ' + change, async () => {
    const f = fixture({tabs: [tab(1, 0), tab(7, 1)], afterCreate});
    await f.click('window', tab(1, 0));
    const {closeReceipt} = await f.dispatch('read');
    assert.deepEqual(removals(f), [1]);
    assert.equal(f.browser.liveTabs.has(7), true);
    assert.deepEqual([closeReceipt.closed, closeReceipt.retained], [1, 1]);
  });
}

test('closing never includes a newly added tab from the same window', async () => {
  const late = tab(7, 1);
  const f = fixture({tabs: [tab(1, 0)], afterCreate({liveTabs}) { liveTabs.set(late.id, late); }});
  await f.click('window', tab(1, 0));
  const {closeReceipt} = await f.dispatch('read');
  assert.deepEqual(removals(f), [1]);
  assert.deepEqual(f.browser.liveTabs.get(late.id), late);
  assert.equal(closeReceipt.retained, 0);
});

test('a missing original tab is retained in the receipt and does not prevent closing its verified sibling', async () => {
  const f = fixture({tabs: [tab(7, 0), tab(1, 1)], afterCreate({liveTabs}) { liveTabs.delete(7); }});
  await f.click('window', tab(7, 0));
  const {closeReceipt} = await f.dispatch('read');
  assert.ok(f.calls.some(([method, id]) => method === 'get tab' && id === 7));
  assert.deepEqual(removals(f), [1]);
  assert.deepEqual([closeReceipt.closed, closeReceipt.retained, closeReceipt.unknown], [1, 1, false]);
});

for (const [scenario, writeMode] of [['Missing write', 'drop'], ['Rejected write', 'reject'],
  ['Partial write', 'partial'], ['Unknown read-back', 'read-error']]) {
  test(scenario + ' leaves every original tab open', async () => {
    const anchor = tab(1, 0);
    const f = fixture({tabs: [anchor, tab(7, 1)], archive: menuArchive, writeMode});
    await f.click('window', anchor);
    assert.ok(f.calls.some(([method]) => method === 'write archive'));
    assert.deepEqual(menuTabCreations(f), []);
    assert.deepEqual(removals(f), []);
    const {closeReceipt} = await f.dispatch('read');
    assert.deepEqual([closeReceipt.closed, closeReceipt.retained], [0, 2]);
    assert.ok(closeReceipt.reason);
    if (writeMode === 'read-error') assert.equal(closeReceipt.unknown, true);
  });
}

test('an unusable blank tab leaves the original tab open', async () => {
  const anchor = tab(1, 0);
  const f = fixture({tabs: [anchor], archive: menuArchive, afterCreate({liveTabs}) {
    liveTabs.get(workTabId).url = 'https://example.test/not-blank';
  }});
  await f.click('window', anchor);
  assert.deepEqual(menuTabCreations(f), [menuTabOptions]);
  assert.deepEqual(removals(f), []);
  assert.equal(f.browser.liveTabs.has(anchor.id), true);
  assert.equal((await f.dispatch('read')).closeReceipt.unknown, true);
});

for (const [scenario, createMenuTab] of Object.entries({
  missing: () => undefined,
  rejected: () => { throw Error('Tab creation response lost'); },
  malformed: () => tab(workTabId, 0, {windowId: workWindowId, url: 'about:blank', active: true}),
})) {
  test('a ' + scenario + ' blank tab receipt leaves the original tabs open', async () => {
    const anchor = tab(1, 0);
    const f = fixture({tabs: [anchor, tab(7, 1)], archive: menuArchive, createMenuTab});
    await f.click('window', anchor);
    assert.deepEqual(menuTabCreations(f), [menuTabOptions]);
    assert.deepEqual(removals(f), []);
    const {batches, closeReceipt} = await f.dispatch('read');
    assert.equal(closeReceipt.batchId, batches[0].id);
    assert.deepEqual([closeReceipt.saved, closeReceipt.closed, closeReceipt.retained], [2, 0, 2]);
    assert.ok(closeReceipt.reason);
  });
}

test('menu waits for the new blank tab to finish loading before closing an original tab', async () => {
  const anchor = tab(1, 0);
  const f = fixture({tabs: [anchor], archive: menuArchive, afterCreate({liveTabs, tabEvents}) {
    const blank = liveTabs.get(workTabId);
    blank.status = 'loading';
    blank.pendingUrl = blank.url;
    blank.url = '';
    setImmediate(() => {
      assert.deepEqual(removals(f), []);
      blank.status = 'complete';
      blank.url = blank.pendingUrl;
      delete blank.pendingUrl;
      tabEvents.onUpdated.emit(workTabId, {status: 'complete'}, {...blank});
    });
  }});
  await f.click('window', anchor);
  assert.deepEqual(menuTabCreations(f), [menuTabOptions]);
  assert.deepEqual(removals(f), [anchor.id]);
});

for (const [scenario, interrupt] of Object.entries({
  'optional menu permission is revoked': browser => browser.revokeMenu(),
  'the blank tab disappears': ({liveTabs, tabEvents}) => {
    liveTabs.delete(workTabId);
    tabEvents.onRemoved.emit(workTabId, {windowId, isWindowClosing: false});
  },
})) {
  test('a native close stops after the first removal when ' + scenario, async () => {
    const anchor = tab(1, 0);
    const f = fixture({tabs: [anchor, tab(7, 1)], archive: menuArchive, afterRemove(id, browser) {
      if (id === anchor.id) interrupt(browser);
    }});
    await f.click('window', anchor);
    assert.deepEqual(removals(f), [1]);
    assert.equal(f.browser.liveTabs.has(7), true);
    const {closeReceipt} = await f.dispatch('read');
    assert.deepEqual([closeReceipt.saved, closeReceipt.closed, closeReceipt.retained], [2, 1, 1]);
    assert.ok(closeReceipt.reason);
  });
}

test('overlapping native clicks cannot queue a second save-and-close operation', {timeout: 2000}, async () => {
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  const anchor = tab(1, 0, {pinned: true});
  const f = fixture({tabs: [anchor, tab(7, 1), tab(8, 2)], archive: menuArchive, async afterCreate({liveTabs}) {
    liveTabs.get(7).url = urlFor(70);
    entered.resolve();
    await release.promise;
  }});
  const first = f.click('window', anchor);
  await Promise.race([entered.promise, Promise.resolve(first).then(() => assert.fail('The first click never created a blank tab'))]);
  const second = f.click('window', anchor);
  release.resolve();
  await Promise.all([first, second]);
  assert.deepEqual(menuTabCreations(f), [menuTabOptions]);
  assert.deepEqual(removals(f), [8]);
  assert.equal(f.browser.liveTabs.get(anchor.id).index, 0);
  assert.equal(f.browser.liveTabs.get(workTabId).index, 1);
  assert.equal(f.store.get(TAB_SHELF_STORE).batches.length, 1);
});

test('a restarted worker fences native replay until the user acknowledges the unknown close receipt', async () => {
  const anchor = tab(1, 0);
  const otherAnchor = tab(7, 1);
  const f = fixture({tabs: [anchor, otherAnchor], archive: menuArchive, writeMode: 'read-error'});
  await f.click('window', anchor);
  const restarted = f.start();
  const {closeReceipt} = await f.dispatch('read', undefined, {target: restarted});
  assert.equal(closeReceipt.unknown, true);
  const originalEffects = effects(f);
  await f.dispatch('read', {acknowledgeClose: 'wrong-receipt'}, {target: restarted});
  await f.click('window', otherAnchor, restarted);
  assert.deepEqual(effects(f), originalEffects);
  assert.equal((await f.dispatch('read', undefined, {target: restarted})).closeReceipt.id, closeReceipt.id);
  await f.dispatch('read', {acknowledgeClose: closeReceipt.id}, {target: restarted});
  assert.deepEqual(effects(f), originalEffects);
  await f.click('window', otherAnchor, restarted);
  assert.ok(effects(f).length > originalEffects.length);
});

test('a lost remove acknowledgement survives restart and prevents another removal', async () => {
  const anchor = tab(1, 0);
  const remaining = tab(7, 1);
  const f = fixture({tabs: [anchor, remaining], archive: menuArchive, afterRemove() {
    throw Error('Tab remove response lost after the effect');
  }});
  await f.click('window', anchor);
  const restarted = f.start();
  const {closeReceipt} = await f.dispatch('read', undefined, {target: restarted});
  assert.deepEqual([closeReceipt.closed, closeReceipt.retained, closeReceipt.unknown], [0, 2, true]);
  await f.click('window', remaining, restarted);
  assert.deepEqual(menuTabCreations(f), [menuTabOptions]);
  assert.deepEqual(removals(f), [1]);
  assert.equal(f.browser.liveTabs.has(remaining.id), true);
  assert.equal(f.store.get(TAB_SHELF_STORE).batches.length, 1);
});

test('a failed optional menu status check leaves collection and restoration available', async () => {
  const {dispatch, opens} = fixture({permissionError: Error('Menu permission status unavailable')});
  const initial = await dispatch('read');
  assert.equal((await dispatch('menuStatus')).menuStatus, 'unavailable');
  assert.deepEqual(initial.batches, []);
  const {batches} = await dispatch('collect');
  assert.deepEqual((await dispatch('read')).batches, batches);
  await dispatch('restore', {batchId: batches[0].id, pageIndex: 0});
  assert.deepEqual(opens, [{windowId, url: urlFor(10), active: false}]);
});

test('an optional Chrome callback can stay pending while the archive is read, saved and restored', {timeout: 2000}, async () => {
  const held = Promise.withResolvers();
  let first = true;
  const {dispatch, opens, service} = fixture({archive: {batches: [], menuEpoch: null}, removeHook(_id, remove) {
    if (first) { first = false; held.resolve(remove); }
    else remove();
  }});
  const sync = service.syncMenu();
  const release = await held.promise;
  try {
    const check = dispatch('menuStatus');
    assert.deepEqual((await dispatch('read')).batches, []);
    const {batches} = await dispatch('collect');
    assert.deepEqual((await dispatch('read')).batches, batches);
    await dispatch('restore', {batchId: batches[0].id, pageIndex: 0});
    assert.equal(opens.length, 1);
    release();
    assert.equal((await check).menuStatus, 'disabled');
  } finally {
    release();
    await sync;
  }
});

test('a transient menu cleanup failure is diagnosed and can be retried', async t => {
  const log = t.mock.method(console, 'warn', () => {});
  let first = true;
  const {dispatch} = fixture({archive: {batches: [], menuEpoch: null}, removeHook(_id, remove, fail) {
    if (first) { first = false; fail('Chrome context menu service temporarily unavailable'); }
    else remove();
  }});
  assert.deepEqual(await dispatch('menu', {enabled: true}), {menuEnabled: true, menuStatus: 'unavailable'});
  assert.match(log.mock.calls[0].arguments.join(' '), /temporarily unavailable/);
  assert.equal((await dispatch('read')).menuEnabled, true);
  assert.deepEqual(await dispatch('menuStatus'), {menuEnabled: true, menuStatus: 'ready'});
});

test('an unverified menu setting does not register an enabled menu', async () => {
  const {dispatch, menu, store} = fixture({archive: {batches: [], menuEpoch: null}, writeMode: 'drop'});
  await assert.rejects(dispatch('menu', {enabled: true}), {code: 'E_OUTCOME_UNKNOWN'});
  assert.equal(store.get(TAB_SHELF_STORE).menuEpoch, null);
  assert.deepEqual(await dispatch('menuStatus'), {menuEnabled: false, menuStatus: 'disabled'});
  assert.ok(menu.calls.every(([operation]) => operation === 'remove'));
});

test('collection confirms a lost storage acknowledgement by reading the persisted batch', async () => {
  const {dispatch, start} = fixture({tabs: [tab(1, 0)], writeMode: 'lose-ack'});
  const {batches, saved} = await dispatch('collect');
  assert.equal(saved, 1);
  assert.equal(batches[0].at, now);
  assert.equal(Object.hasOwn(batches[0], 'name'), false);
  assert.deepEqual(batches[0].pages, [{title: 'Tab 1', url: urlFor(1)}]);
  assert.deepEqual((await dispatch('read', undefined, {target: start()})).batches, batches);
});

test('collection reports an unknown outcome when an acknowledged write fails read-back', async () => {
  const f = fixture({writeMode: 'drop'});
  const result = await f.dispatch('collect');
  assert.equal(result.batchId, null);
  assert.equal(result.closeReceipt.unknown, true);
  assert.deepEqual(removals(f), []);
  assert.deepEqual(creations(f), []);
  assert.equal(f.store.has(TAB_SHELF_STORE), false);
});

test('collection rejects a stale installation epoch before querying tabs', async () => {
  const {dispatch, queries, store} = fixture();
  await assert.rejects(dispatch('collect', undefined, {installationEpoch: 'previous-installation'}), {code: 'E_TOOL_CHANGED'});
  assert.deepEqual(queries, []);
  assert.equal(store.has(TAB_SHELF_STORE), false);
});

test('collection rejects a sender outside the trusted tool host', async () => {
  const {dispatch, queries, store} = fixture();
  await assert.rejects(dispatch('collect', undefined, {from: {...sender, url: 'https://example.test/'}}), {code: 'E_TAB_SHELF'});
  assert.deepEqual(queries, []);
  assert.equal(store.has(TAB_SHELF_STORE), false);
});

const storedBatch = {id: 'saved-batch', at: now, scope: 'window',
  pages: [1, 2, 3].map(id => ({title: 'Tab ' + id, url: urlFor(id)}))};
const storedArchive = {batches: [storedBatch], menuEpoch: null};

test('a live side panel can supply its own window when Chrome reports WINDOW_ID_NONE', async () => {
  const {dispatch, queries} = fixture({contextWindowId: -1});
  await assert.rejects(dispatch('collect'), {code: 'E_TAB_CHANGED'});
  assert.equal(queries.length, 0);
  const receipt = await dispatch('collect', undefined, {hostWindowId: windowId});
  assert.ok(receipt.saved > 0);
  assert.deepEqual(queries, [{windowId}]);
});

test('a concrete Chrome context rejects a conflicting window claim', async () => {
  const {dispatch, queries} = fixture();
  await assert.rejects(dispatch('collect', undefined, {hostWindowId: windowId + 1}), {code: 'E_TAB_CHANGED'});
  assert.equal(queries.length, 0);
});

test('reading the archive leaves saved tabs unopened', async () => {
  const {dispatch, opens} = fixture({archive: storedArchive});
  assert.deepEqual((await dispatch('read')).batches, [storedBatch]);
  assert.deepEqual(opens, []);
});

test('an explicit restore opens the requested page in the sender window', async () => {
  const {dispatch, opens} = fixture({archive: storedArchive});
  assert.deepEqual(await dispatch('restore', {batchId: storedBatch.id, pageIndex: 1}),
    {opened: 1, total: 1, unknown: false});
  assert.deepEqual(opens, [{windowId, url: urlFor(2), active: false}]);
});

test('unknown batch restore survives reopening and requires matching acknowledgement before sending more tabs', async () => {
  const {dispatch, opens, store, start} = fixture({archive: storedArchive, openTab(_options, count) {
    if (count === 2) throw Error('Tab creation response lost');
    return {id: 101, windowId};
  }});
  const payload = {batchId: storedBatch.id};
  const {receiptId, ...result} = await dispatch('restore', payload);
  assert.deepEqual(result, {opened: 1, total: 3, unknown: true});
  const target = start();
  const reopened = await dispatch('read', undefined, {target});
  assert.deepEqual(reopened.restoreReceipt, {id: receiptId, epoch, opened: 1, total: 3});
  await dispatch('read', {acknowledgeRestore: 'other-receipt'}, {target});
  assert.deepEqual(await dispatch('restore', payload, {target}), {...result, receiptId});
  assert.deepEqual(opens, [1, 2].map(id => ({windowId, url: urlFor(id), active: false})));
  assert.equal((await dispatch('read', {acknowledgeRestore: receiptId}, {target})).restoreReceipt, null);
  assert.deepEqual(store.get(TAB_SHELF_STORE), storedArchive);
});

for (const failedOperation of ['set', 'get']) {
  test('restore reports the same verified checkpoint after a progress ' + failedOperation + ' failure', async () => {
    let fail = true;
    const {dispatch, opens, store, start} = fixture({archive: storedArchive, sessionFault(operation, entry) {
      if (fail && operation === failedOperation && entry?.opened === 1) {
        fail = false;
        throw Error('Interrupted checkpoint ' + operation);
      }
    }});
    const payload = {batchId: storedBatch.id};
    const result = await dispatch('restore', payload);
    assert.equal(result.unknown, true);
    assert.equal(result.opened, failedOperation === 'get' ? 1 : 0);
    const target = start();
    assert.equal((await dispatch('read', undefined, {target})).restoreReceipt.opened, result.opened);
    await dispatch('read', {acknowledgeRestore: 'stale-receipt'}, {target});
    assert.deepEqual(await dispatch('restore', payload, {target}), result);
    assert.equal(opens.length, 1);
    assert.deepEqual(store.get(TAB_SHELF_STORE), storedArchive);
    await dispatch('read', {acknowledgeRestore: result.receiptId}, {target});
    assert.deepEqual(await dispatch('restore', {...payload, pageIndex: 1}, {target}), {opened: 1, total: 1, unknown: false});
    assert.equal(opens.length, 2);
  });
}

test('collection creates its own directory and leaves legacy empty records renameable and removable', async () => {
  const empty = {id: 'old-empty', revision: 'old-revision', at: now - 1, scope: 'window', name: 'Chrome 开发', pages: []};
  const {dispatch, store, opens, browser} = fixture({archive: {...storedArchive, autoCloseAfterCollect: false,
    batches: [empty, storedBatch]}});
  await assert.rejects(dispatch('createFolder', {name: 'Chrome 开发'}), {code: 'E_TAB_SHELF'});
  const target = {batchId: empty.id, revision: empty.revision};
  const collected = await dispatch('collect', {scope: 'window'});
  assert.notEqual(collected.batchId, empty.id);
  assert.equal(collected.saved, tabStrip.length);
  assert.equal(browser.liveTabs.size, tabStrip.length);
  assert.deepEqual(collected.batches[1], empty);
  await assert.rejects(dispatch('renameFolder', {batchId: collected.batchId, revision: null, name: 'chrome 开发'}),
    {code: 'E_FOLDER_NAME'});
  const renamed = await dispatch('renameFolder', {...target, name: '  浏览器开发  '});
  const legacy = renamed.batches.find(row => row.id === empty.id);
  assert.deepEqual((await dispatch('read')).batches.find(row => row.id === empty.id),
    {...empty, revision: legacy.revision, name: '浏览器开发'});
  await assert.rejects(dispatch('renameFolder', {...target, name: '过期修改'}), {code: 'E_TAB_CHANGED'});
  await assert.rejects(dispatch('deleteFolder', target), {code: 'E_TAB_CHANGED'});
  await dispatch('deleteFolder', {...target, revision: legacy.revision});
  assert.deepEqual(store.get(TAB_SHELF_STORE).batches, [collected.batches[0], storedBatch]);
  assert.deepEqual(opens, []);
});

test('collection ignores a retired name field and leaves source tabs intact', async () => {
  const archive = {...storedArchive, autoCloseAfterCollect: false};
  const f = fixture({archive});
  const sourceTabs = structuredClone(f.browser.liveTabs);
  const {batchId, batches, saved, skipped} = await f.dispatch('collect',
    {scope: 'left', includeCurrent: true, name: '  研究资料  '});
  assert.notEqual(batchId, storedBatch.id);
  assert.deepEqual({saved, skipped}, {saved: 2, skipped: 0});
  assert.deepEqual(batches, [{id: batchId, at: now, scope: 'left', autoName: 'Tab 11',
    pages: [10, 11].map(id => ({title: 'Tab ' + id, url: urlFor(id)}))}, storedBatch]);
  assert.deepEqual(f.store.get(TAB_SHELF_STORE), {...archive, batches, menuError: null});
  assert.deepEqual(effects(f), [['write archive'], ['read archive']]);
  assert.deepEqual(f.browser.liveTabs, sourceTabs);
  assert.deepEqual(f.opens, []);
});

test('each collection creates a distinct automatically named directory', async () => {
  const {dispatch, store} = fixture({archive: keepTabsArchive});
  const first = await dispatch('collect', {scope: 'window'});
  const second = await dispatch('collect', {scope: 'window'});
  assert.notEqual(first.batchId, second.batchId);
  const {batches} = store.get(TAB_SHELF_STORE);
  assert.deepEqual(batches.map(batch => batch.id), [second.batchId, first.batchId]);
  assert.ok(batches.every(batch => !Object.hasOwn(batch, 'name')));
  assert.ok(batches.every(batch => folderName(batch) === 'Tab 11'));
});

test('collection normalizes and saves an eligible title, with legacy naming when titles are unavailable', async () => {
  const prefix = '查'.repeat(FOLDER_NAME_LIMIT - 1);
  const f = fixture({archive: keepTabsArchive, tabs: [tab(1, 0, {title: '  项目\n  资料  '}),
    tab(2, 1, {active: true, title: prefix + '🗂️ 完整标题'})]});
  const collectName = async () => folderName((await f.dispatch('collect')).batches[0]);
  assert.equal(await collectName(), prefix);
  f.browser.liveTabs.get(2).title = '  ';
  assert.equal(await collectName(), '项目 资料');
  f.browser.liveTabs.get(2).url = 'chrome://settings/';
  f.browser.liveTabs.get(2).title = 'Chrome 设置';
  assert.equal(await collectName(), '项目 资料');
  f.browser.liveTabs.get(1).title = '';
  assert.equal(await collectName(), 'example.test');
  assert.deepEqual((await f.dispatch('read', undefined, {target: f.start()})).batches.map(row => folderName(row)),
    ['example.test', '项目 资料', '项目 资料', prefix]);
});

test('tab menu collection uses the included active page title rather than the right-clicked tab title', async () => {
  const tabs = [tab(1, 0), tab(2, 1), tab(3, 2, {active: true})];
  const f = fixture({archive: keepTabsArchive, tabs});
  await f.service.syncMenu();
  await f.click('window', tabs[1]);
  assert.equal(folderName((await f.dispatch('read')).batches[0]), 'Tab 3');
});

test('renaming rejects invalid names and duplicates of manual and automatic names before writing', async () => {
  const named = {...storedBatch, id: 'named-batch', name: 'Projects'};
  const target = {...storedBatch, id: 'rename-target', name: 'Before'};
  const archive = {...storedArchive, batches: [named, storedBatch, target, {...storedBatch, id: 'title-based', autoName: '网页标题'}]};
  const f = fixture({archive});
  for (const name of [null, false, 0, {}, [], ' ', 'a'.repeat(FOLDER_NAME_LIMIT + 1), ' projects ', 'EXAMPLE.TEST', '网页标题']) {
    await assert.rejects(f.dispatch('renameFolder', {batchId: target.id, revision: null, name}), {code: 'E_FOLDER_NAME'});
  }
  assert.deepEqual(f.store.get(TAB_SHELF_STORE), archive);
  assert.deepEqual(effects(f), []);
});

test('collection at capacity evicts an automatic directory and protects named directories', async () => {
  const named = Array.from({length: RECENT_LIMIT - 1}, (_, index) =>
    ({...storedBatch, id: 'named-' + index, name: '目录 ' + index}));
  const archive = {...storedArchive, batches: [...named.slice(0, -1), {...storedBatch, autoName: '网页标题'}, named.at(-1)]};
  const f = fixture({archive});
  const {batches, batchId} = await f.dispatch('collect');
  assert.equal(batches[0].id, batchId);
  assert.deepEqual(batches.slice(1), named);
  assert.deepEqual(effects(f).slice(0, 2), [['write archive'], ['read archive']]);
  assert.deepEqual(removals(f), [10, 11, 22, 33]);
  const renamed = await f.dispatch('renameFolder', {batchId, revision: null, name: '工作资料'});
  const tabToKeep = tab(100, 1);
  f.browser.liveTabs.set(tabToKeep.id, tabToKeep);
  await assert.rejects(f.dispatch('collect'), {code: 'E_TAB_SHELF_LIMIT'});
  assert.equal(f.browser.liveTabs.has(tabToKeep.id), true);
  assert.deepEqual(f.store.get(TAB_SHELF_STORE).batches, renamed.batches);
});

test('opening an entire directory verifies all tabs before consuming it, while a single page leaves it intact', async () => {
  const {dispatch, store, opens} = fixture({archive: storedArchive});
  await dispatch('restore', {batchId: storedBatch.id, pageIndex: 0});
  assert.deepEqual(store.get(TAB_SHELF_STORE).batches, [storedBatch]);
  const payload = {batchId: storedBatch.id, revision: null};
  assert.deepEqual(await dispatch('openFolder', payload), {opened: 3, total: 3, unknown: false, batches: []});
  assert.deepEqual(store.get(TAB_SHELF_STORE).batches, []);
  await assert.rejects(dispatch('openFolder', payload), {code: 'E_TAB_CHANGED'});
  assert.deepEqual(opens.map(({url, active}) => [url, active]), [1, 1, 2, 3].map(id => [urlFor(id), false]));
});

test('a partial directory open survives service restart and requires acknowledgement before further opens', async () => {
  const {dispatch, store, opens, start} = fixture({archive: storedArchive, openTab(_options, count) {
    if (count === 2) throw Error('Lost tab response');
    return {id: count, windowId};
  }});
  const payload = {batchId: storedBatch.id, revision: null};
  const result = await dispatch('openFolder', payload);
  assert.equal(result.opened, 1);
  assert.equal(result.unknown, true);
  assert.deepEqual(store.get(TAB_SHELF_STORE), storedArchive);
  const target = start();
  assert.equal((await dispatch('read', undefined, {target})).restoreReceipt.id, result.receiptId);
  assert.deepEqual(await dispatch('openFolder', payload, {target}), result);
  assert.equal(opens.length, 2);
  assert.equal((await dispatch('read', {acknowledgeRestore: result.receiptId}, {target})).restoreReceipt, null);
  assert.deepEqual(store.get(TAB_SHELF_STORE), storedArchive);
});

test('a failed directory removal after confirmed opens leaves the directory and fences replay', async () => {
  const {dispatch, store, opens} = fixture({archive: storedArchive, writeMode: 'reject'});
  const payload = {batchId: storedBatch.id, revision: null};
  const result = await dispatch('openFolder', payload);
  assert.equal(result.opened, storedBatch.pages.length);
  assert.equal(result.unknown, true);
  assert.deepEqual(store.get(TAB_SHELF_STORE), storedArchive);
  assert.deepEqual(await dispatch('openFolder', payload), result);
  assert.equal(opens.length, storedBatch.pages.length);
});
