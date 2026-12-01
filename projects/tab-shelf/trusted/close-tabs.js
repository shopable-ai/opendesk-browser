const validId = id => Number.isSafeInteger(id) && id >= 0;
const normal = window => validId(window?.id) && window.type === 'normal' && window.incognito === false;
const blankUrls = new Set(['about:blank', 'chrome://newtab/', 'chrome://new-tab-page/']);
const ready = tab => tab.status === 'complete' && !tab.discarded && !tab.pendingUrl;
const missingTab = (cause, id) => cause?.message?.replace(/[.]$/, '') === 'No tab with id: ' + id;

async function awaitBrowserEffect(result) {
  let timer;
  try {
    return await Promise.race([result, new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Chrome effect receipt timed out')), 12000);
    })]);
  } finally { clearTimeout(timer); }
}

export function observeTabShelfChanges(api) {
  const changed = new Map();
  const removedWindows = new Set();
  const track = tabId => { changed.set(tabId, (changed.get(tabId) ?? 0) + 1); };
  const update = (id, info) => {
    if (info.status === 'loading' || Object.hasOwn(info, 'url') || Object.hasOwn(info, 'pendingUrl') ||
        info.pinned === true || info.discarded === true) track(id);
  };
  const navigate = ({tabId, frameId}) => { if (frameId === 0) track(tabId); };
  const replace = (added, removed) => { track(added); track(removed); };
  const removeWindow = id => { removedWindows.add(id); };
  const subscriptions = [[api.tabs.onUpdated, update], [api.tabs.onDetached, track],
    [api.tabs.onAttached, track], [api.tabs.onRemoved, track], [api.tabs.onReplaced, replace],
    [api.webNavigation.onBeforeNavigate, navigate], [api.webNavigation.onCommitted, navigate],
    [api.windows.onRemoved, removeWindow]];
  for (const [event, listener] of subscriptions) event.addListener(listener);
  return {changed, removedWindows,
    dispose() { for (const [event, listener] of subscriptions) event.removeListener(listener); }};
}

export async function snapshotTabShelfTabs(api, {scope, windowId, anchor, pageForTab}) {
  const windows = scope === 'all' ? await api.windows.getAll({populate: true, windowTypes: ['normal']}) :
    [await api.windows.get(windowId)];
  const normalWindows = windows.filter(normal);
  if (scope === 'window' && normalWindows[0]?.id !== windowId) return null;
  const pages = [];
  const closable = [];
  const seen = new Set();
  let total = 0;
  for (const window of normalWindows) {
    const tabs = scope === 'all' ? window.tabs : await api.tabs.query({windowId});
    const ordered = tabs.filter(tab => tab.windowId === window.id && tab.incognito === false)
      .toSorted((a, b) => a.index - b.index);
    if (anchor && !ordered.some(tab => tab.id === anchor.id && tab.url === anchor.url)) return null;
    total += ordered.length;
    for (const tab of ordered) {
      const page = validId(tab.id) && typeof tab.pinned === 'boolean' && pageForTab(tab);
      if (!page || seen.has(page.url)) continue;
      seen.add(page.url);
      pages.push(page);
      if (!tab.pinned) closable.push({id: tab.id, windowId: window.id, url: tab.url});
    }
  }
  return {scope, windows: normalWindows.length, total, pages, closable, skipped: total - pages.length};
}

async function getTab(api, id) {
  try { return await api.tabs.get(id); }
  catch (cause) { if (missingTab(cause, id)) return null; throw cause; }
}

export async function originalTabIsCurrent(api, original, changes) {
  if (changes.changed.has(original.id) || changes.removedWindows.has(original.windowId)) return false;
  const tab = await getTab(api, original.id);
  return tab?.id === original.id && tab.windowId === original.windowId && tab.url === original.url &&
    tab.pinned === false && tab.incognito === false && ready(tab) && !changes.changed.has(original.id);
}

const usableBlank = (tab, windowId) => validId(tab.id) && tab.windowId === windowId && tab.active === true &&
  tab.incognito === false && ready(tab) && blankUrls.has(tab.url);

export async function createTabShelfWindow(api, sourceWindowId, beforeCreate) {
  const existing = new Set((await api.windows.getAll({windowTypes: ['normal']})).map(window => window.id));
  await beforeCreate();
  const created = await awaitBrowserEffect(api.windows.create({url: 'about:blank', type: 'normal', focused: true, incognito: false}));
  if (!normal(created) || created.id === sourceWindowId || existing.has(created.id)) return null;
  const window = await api.windows.get(created.id);
  if (!normal(window) || window.id !== created.id) return null;
  const tab = (await api.tabs.query({windowId: window.id, active: true})).find(tab => usableBlank(tab, window.id));
  return tab ? {windowId: window.id, tabId: tab.id} : null;
}

export async function createTabShelfBlankTab(api, windowId, beforeCreate) {
  await beforeCreate();
  // Chrome places index 0 after any pinned tabs.
  const created = await awaitBrowserEffect(api.tabs.create({windowId, url: 'about:blank', index: 0, active: true}));
  if (!validId(created?.id) || created.windowId !== windowId) return null;
  const tabId = created.id;
  const loaded = Promise.withResolvers();
  const update = (id, change) => { if (id === tabId && change.status === 'complete') loaded.resolve(true); };
  const remove = id => { if (id === tabId) loaded.resolve(false); };
  api.tabs.onUpdated.addListener(update);
  api.tabs.onRemoved.addListener(remove);
  try {
    let tab = await awaitBrowserEffect(getTab(api, tabId));
    if (tab?.active && tab.windowId === windowId && (tab.pendingUrl === 'about:blank' ||
        tab.status === 'loading' && !tab.pendingUrl)) {
      if (!await awaitBrowserEffect(loaded.promise)) return null;
      tab = await awaitBrowserEffect(getTab(api, tabId));
    }
    return tab?.id === tabId && usableBlank(tab, windowId) ? {windowId, tabId} : null;
  } finally {
    api.tabs.onUpdated.removeListener(update);
    api.tabs.onRemoved.removeListener(remove);
  }
}

export async function workTabIsCurrent(api, work, changes) {
  if (changes.removedWindows.has(work.windowId)) return false;
  const tab = await getTab(api, work.tabId);
  return Boolean(tab && usableBlank(tab, work.windowId) && !changes.removedWindows.has(work.windowId));
}

export async function removeTabShelfTab(api, id) {
  await awaitBrowserEffect(api.tabs.remove(id));
  return await getTab(api, id) === null;
}
