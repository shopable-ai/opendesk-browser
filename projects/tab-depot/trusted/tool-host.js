import css from '../src/style.css?raw';
import directoryCss from '../src/directory.css?raw';
import html from '../src/compatibility.html?raw';
import js from '../src/compatibility.js?raw';
import {mountTabShelf} from '../src/main.js';
import {TAB_SHELF_ID, TAB_SHELF_CAPABILITY, TAB_SHELF_PROTOCOL, TAB_SHELF_STORE, TAB_SHELF_CLOSE_RECEIPT,
  TAB_SHELF_FOLDER_OPEN_RECEIPT, menuFeedbackKey, restoreReceiptKey} from './contract.js';

// Pre-rename packages use this exact fallback HTML. Keep their fixed UI available.
const legacyHtml = '<p class="tab-shelf-compatibility">当前宿主未加载 TabShelf 固定界面。请从支持 TabShelf 的 OpenDesk Browser 侧栏打开。</p>\n';
const writes = new Set(['collect', 'restore', 'openFolder', 'renameFolder', 'deleteFolder', 'menu',
  'setOpenBlankAfterMenu']);

export const trustedTabShelfUI = Object.freeze({
  matches(tool) {
    return tool.id === TAB_SHELF_ID && tool.capabilities.includes(TAB_SHELF_CAPABILITY) &&
      (tool.html === html || tool.html === legacyHtml) && tool.css === css && tool.js === js;
  },
  mount({api, container, packageHash, epoch, current, confirm, onSettingsBack}) {
    const view = container.ownerDocument.createElement('div');
    view.style.cssText = 'display:block;height:100%;min-height:0';
    container.append(view);
    const root = view.attachShadow({mode: 'open'});
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(directoryCss);
    root.adoptedStyleSheets = [sheet];
    let feedbackKey, receiptKey, windowId;
    const changed = (changes, area) => (area === 'local' && Object.hasOwn(changes, TAB_SHELF_STORE)) ||
      (area === 'session' && (Object.hasOwn(changes, TAB_SHELF_CLOSE_RECEIPT) || Object.hasOwn(changes, TAB_SHELF_FOLDER_OPEN_RECEIPT) ||
        feedbackKey && (Object.hasOwn(changes, feedbackKey) || Object.hasOwn(changes, receiptKey))));
    const permissionChanged = ({permissions}) => permissions?.includes('contextMenus');
    const pendingError = () => Object.assign(new Error('操作回执中断。请核对当前状态后重新读取。'), {code: 'E_OUTCOME_UNKNOWN'});

    const {dispose, setSettingsOpen} = mountTabShelf({root, confirm, onSettingsBack,
      async request(operation, payload) {
        if (!current()) throw Error('TabDepot 界面已关闭。');
        const window = await api.windows.getCurrent();
        if (!Number.isInteger(window?.id) || window.incognito || !current()) {
          throw Error('当前普通侧栏窗口已不可用。');
        }
        windowId = window.id;
        feedbackKey = menuFeedbackKey(window.id);
        receiptKey = restoreReceiptKey(window.id);
        let receipt;
        try {
          receipt = await api.runtime.sendMessage({protocol: TAB_SHELF_PROTOCOL, operation, payload,
            packageHash, epoch, hostWindowId: window.id});
        } catch {
          if (writes.has(operation)) throw pendingError();
          throw Error('收纳服务未连接，请重新读取。');
        }
        if (!receipt?.ok) {
          if (writes.has(operation) && !receipt?.error) throw pendingError();
          throw Object.assign(new Error(receipt?.error?.message || '收纳服务未连接，请重新读取。'), {code: receipt?.error?.code});
        }
        return receipt.data;
      },
      requestMenuPermission(event) {
        if (!current() || event.isTrusted !== true) return false;
        return api.permissions.request({permissions: ['contextMenus']});
      },
      subscribe(refresh) {
        let refreshTimer;
        const tabsChanged = () => {
          clearTimeout(refreshTimer);
          refreshTimer = setTimeout(refresh, 120);
        };
        const onUpdated = (_id, changes, tab) => {
          if (tab.windowId === windowId && ['url', 'status', 'discarded'].some(key => Object.hasOwn(changes, key))) tabsChanged();
        };
        const onCreated = tab => { if (tab.windowId === windowId) tabsChanged(); };
        const onRemoved = (_id, info) => { if (info.windowId === windowId) tabsChanged(); };
        const onAttached = (_id, info) => { if (info.newWindowId === windowId) tabsChanged(); };
        const onDetached = (_id, info) => { if (info.oldWindowId === windowId) tabsChanged(); };
        const listeners = {onUpdated, onCreated, onRemoved, onAttached, onDetached, onReplaced: tabsChanged};
        for (const [event, listener] of Object.entries(listeners)) api.tabs[event].addListener(listener);
        const onStorage = (...args) => { if (changed(...args)) refresh(); };
        const onPermission = value => { if (permissionChanged(value)) refresh(); };
        api.storage.onChanged.addListener(onStorage);
        api.permissions.onAdded.addListener(onPermission);
        api.permissions.onRemoved.addListener(onPermission);
        return () => {
          clearTimeout(refreshTimer);
          for (const [event, listener] of Object.entries(listeners)) api.tabs[event].removeListener(listener);
          api.storage.onChanged.removeListener(onStorage);
          api.permissions.onAdded.removeListener(onPermission);
          api.permissions.onRemoved.removeListener(onPermission);
        };
      },
    });
    return {setSettingsOpen, dispose() { dispose(); view.remove(); }};
  },
});
