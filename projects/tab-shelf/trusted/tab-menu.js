const legacyRootId = 'opendesk.tab-shelf';
const windowMenuId = legacyRootId + '.window';
const missing = error => /cannot find|not found|does not exist/i.test(error.message);
const unsupportedTabContext = error => /invalid context:\s*tab|unexpected property.*tab|invalid value.*['"]tab['"]/i.test(error.message);

export function createTabShelfTabMenu({api, onClose}) {
  const call = (method, ...args) => new Promise((resolve, reject) => {
    api.contextMenus[method](...args, () => {
      const error = api.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve();
    });
  });

  async function remove(id) {
    await call('remove', id).catch(error => {
      if (!missing(error)) throw error;
    });
  }

  async function put(id, properties) {
    try {
      await call('update', id, properties);
    } catch (error) {
      if (!missing(error)) throw error;
      await call('create', {id, ...properties});
    }
  }

  let pending = Promise.resolve();
  function sync(enabled) {
    const next = pending.then(async () => {
      try {
        if (!api.contextMenus || !await api.permissions.contains({permissions: ['contextMenus']})) {
          // Chrome removes these items when the API permission is revoked.
          return enabled ? 'permission-required' : 'disabled';
        }
        // Removing the legacy submenu also removes its child with the window action ID.
        await remove(legacyRootId);
        if (!enabled) {
          await remove(windowMenuId);
          return 'disabled';
        }
        // Chrome groups multiple tab-context actions from one extension into a submenu.
        await put(windowMenuId, {title: '收纳并关闭当前窗口标签页', contexts: ['tab']});
        return 'ready';
      } catch (error) {
        if (enabled && unsupportedTabContext(error)) return 'unsupported';
        console.warn('TabShelf context menu:', error.message);
        return 'unavailable';
      }
    });
    pending = next;
    return next;
  }

  function onClicked(info, tab) {
    if (info?.menuItemId !== windowMenuId || !Number.isSafeInteger(tab?.id) || tab.id < 0 ||
        !Number.isSafeInteger(tab.windowId) || tab.windowId < 0 || tab.incognito) return;
    return onClose(tab);
  }

  return {sync, onClicked};
}
