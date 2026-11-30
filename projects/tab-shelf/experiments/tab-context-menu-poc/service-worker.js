'use strict';

const MENU_ID = 'tabshelf-tab-context-poc';
const MENU_TITLE = 'TabShelf POC · 测试标签栏右键菜单';

async function storeRegistration(value) {
  await chrome.storage.local.set({ registration: value });
}

async function createTabMenuItem() {
  return new Promise((resolve, reject) => {
    try {
      chrome.contextMenus.create({
        id: MENU_ID,
        title: MENU_TITLE,
        contexts: ['tab']
      }, () => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve();
      });
    } catch (error) {
      reject(error);
    }
  });
}

async function registerTabContextMenu() {
  try {
    // This standalone POC owns all its context-menu items.
    await chrome.contextMenus.removeAll();
    await createTabMenuItem();
    await storeRegistration({
      supported: true,
      context: 'tab',
      message: '已成功注册原生标签栏右键菜单。'
    });
  } catch (error) {
    await storeRegistration({
      supported: false,
      error: String(error && error.message ? error.message : error)
    });
  }
}

function summarizeTab(tab) {
  return {
    id: Number.isInteger(tab.id) ? tab.id : null,
    windowId: Number.isInteger(tab.windowId) ? tab.windowId : null,
    index: Number.isInteger(tab.index) ? tab.index : null,
    active: Boolean(tab.active),
    highlighted: Boolean(tab.highlighted),
    pinned: Boolean(tab.pinned),
    groupId: Number.isInteger(tab.groupId) ? tab.groupId : null
  };
}

chrome.runtime.onInstalled.addListener(() => {
  void registerTabContextMenu();
});
chrome.runtime.onStartup.addListener(() => {
  void registerTabContextMenu();
});

chrome.action.onClicked.addListener(() => {
  void chrome.tabs.create({ url: chrome.runtime.getURL('result.html') });
});

chrome.contextMenus.onClicked.addListener((info, clickedTab) => {
  if (info.menuItemId !== MENU_ID) return;

  void (async () => {
    if (!clickedTab || !Number.isInteger(clickedTab.windowId)) {
      await chrome.storage.local.set({ lastClick: {
        error: 'The context-menu event did not include a valid clicked tab.'
      } });
      await chrome.tabs.create({ url: chrome.runtime.getURL('result.html') });
      return;
    }

    // The event's tab argument identifies the tab under the pointer.
    // Query highlighted tabs in that same window to inspect the current selection.
    const highlightedTabs = await chrome.tabs.query({
      windowId: clickedTab.windowId,
      highlighted: true
    });
    const result = {
      timestamp: new Date().toISOString(),
      clickedTab: summarizeTab(clickedTab),
      highlightedTabs: highlightedTabs
        .sort((a, b) => a.index - b.index)
        .map(summarizeTab),
      queryError: null,
      note: 'clickedTab is the tab under the pointer; highlightedTabs is queried with chrome.tabs.query({ windowId, highlighted: true }).'
    };

    await chrome.storage.local.set({ lastClick: result });
    await chrome.tabs.create({ url: chrome.runtime.getURL('result.html') });
  })().catch(async (error) => {
    await chrome.storage.local.set({ lastClick: {
      error: String(error && error.message ? error.message : error)
    } });
    await chrome.tabs.create({ url: chrome.runtime.getURL('result.html') });
  });
});
