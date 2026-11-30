'use strict';

const registrationNode = document.getElementById('registration');
const eventNode = document.getElementById('event-status');
const clickedNode = document.getElementById('clicked-tab');
const countNode = document.getElementById('selected-count');
const selectedNode = document.getElementById('selected-tabs');

function addLine(parent, label, value) {
  const row = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = `${label}：`;
  row.append(strong, document.createTextNode(String(value)));
  parent.append(row);
}

function renderTab(parent, tab, label) {
  const item = document.createElement('li');
  item.textContent = `${label} · ID ${tab.id ?? '—'} · index ${tab.index ?? '—'} · highlighted ${tab.highlighted} · active ${tab.active} · pinned ${tab.pinned} · groupId ${tab.groupId ?? '—'}`;
  parent.append(item);
}

chrome.storage.local.get(['registration', 'lastClick'], ({ registration, lastClick }) => {
  if (!registration) {
    registrationNode.textContent = '尚未获得注册结果。请重新加载扩展，或检查 Service Worker。';
    registrationNode.dataset.ok = 'false';
  } else if (registration.supported) {
    registrationNode.textContent = registration.message;
    registrationNode.dataset.ok = 'true';
  } else {
    registrationNode.textContent = `未能注册 contexts: ["tab"]：${registration.error || '未知错误'}`;
    registrationNode.dataset.ok = 'false';
  }

  if (!lastClick) return;
  if (lastClick.error) {
    eventNode.textContent = lastClick.error;
    return;
  }

  eventNode.textContent = `事件时间：${lastClick.timestamp || '未知'}`;
  if (lastClick.queryError) {
    addLine(clickedNode, '查询错误', lastClick.queryError);
  }
  if (lastClick.clickedTab) {
    addLine(clickedNode, '右键目标窗口', lastClick.clickedTab.windowId);
    renderTab(clickedNode, lastClick.clickedTab, '右键目标');
  }

  const selected = Array.isArray(lastClick.highlightedTabs) ? lastClick.highlightedTabs : [];
  countNode.textContent = `查询到 ${selected.length} 个 highlighted 标签页`;
  selected.forEach((tab, index) => renderTab(selectedNode, tab, `第 ${index + 1} 个`));
});
