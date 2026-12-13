export const TAB_SHELF_ID = 'tab-shelf';
export const TAB_SHELF_CAPABILITY = 'tabs.shelf';
export const TAB_SHELF_PROTOCOL = 'opendesk.tab-shelf.v1';
export const TAB_SHELF_STORE = 'opendesk.tab-shelf.local.v1';
export const TAB_SHELF_CLOSE_RECEIPT = 'opendesk.tab-shelf.close-receipt.v1';
export const TAB_SHELF_FOLDER_OPEN_RECEIPT = 'opendesk.tab-shelf.folder-open-receipt.v1';
export const RECENT_LIMIT = 20;
export const FOLDER_NAME_LIMIT = 32;

const twoDigits = number => String(number).padStart(2, '0');
function folderDay(date, now) {
  const year = date.getFullYear();
  return (year === now.getFullYear() ? '' : year + '年') + (date.getMonth() + 1) + '月' + date.getDate() + '日';
}

export function folderTime(at, now = new Date()) {
  const date = new Date(at);
  return folderDay(date, now) + ' ' + twoDigits(date.getHours()) + ':' + twoDigits(date.getMinutes());
}

export function automaticFolderName(tabs) {
  const titles = [tabs.find(tab => tab.active)?.title, tabs[0]?.title];
  for (const title of titles) {
    if (typeof title !== 'string') continue;
    const name = title.replace(/\s+/g, ' ').trim().slice(0, FOLDER_NAME_LIMIT)
      .replace(/[\uD800-\uDBFF]$/, '').trimEnd();
    if (name) return name;
  }
  return null;
}

export function folderName(folder, now = new Date()) {
  if (folder.name) return folder.name;
  if (folder.autoName) return folder.autoName;
  const counts = new Map();
  for (const {url} of folder.pages) {
    const host = new URL(url).hostname.toLowerCase().replace(/^www[.]/, '');
    const count = (counts.get(host) ?? 0) + 1;
    if (count > folder.pages.length / 2) return host;
    counts.set(host, count);
  }
  const date = new Date(folder.at);
  const hour = date.getHours();
  const period = hour < 6 ? '凌晨' : hour < 12 ? '上午' : hour < 18 ? '下午' : '晚上';
  return folderDay(date, now) + period + '收纳';
}

export const menuFeedbackKey = windowId => 'opendesk.tab-shelf.menu-feedback.v1.' + windowId;
export const restoreReceiptKey = windowId => 'opendesk.tab-shelf.restore-receipt.v1.' + windowId;

export const SCOPE_LABELS = Object.freeze({
  current: '当前标签页',
  selected: '选中的标签页',
  left: '左侧标签页',
  right: '右侧标签页',
  window: '当前窗口',
  all: '全部普通窗口',
});
