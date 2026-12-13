import {FOLDER_NAME_LIMIT, RECENT_LIMIT, SCOPE_LABELS, folderName, folderTime} from '../trusted/contract.js';

const PAGES_PER_VIEW = 100;
const markdownLabel = text => text.replace(/\s+/g, ' ').trim().replace(/[\\`*_~[\]<>&#]/g, '\\$&');

function folderMarkdown(name, pages) {
  const links = pages.map(page => {
    const url = new URL(page.url);
    const label = markdownLabel(page.title) || markdownLabel(url.hostname);
    const destination = url.href.replace(/[\\()&]/g, '\\$&');
    return '- [' + label + '](' + destination + ')';
  });
  return ['## ' + markdownLabel(name), '', ...links, ''].join('\n');
}

const icons = {
  folder: ['M3 6.5h7l2 2H21v10H3z'],
  edit: ['m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5zM14.5 6l3.5 3.5'],
  save: ['m5 12 4 4L19 6'],
  cancel: ['m6 6 12 12M18 6 6 18'],
  openTab: ['M13 5h6v6m0-6-8 8M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5'],
  delete: ['M4 7h16', 'M10 11v6M14 11v6', 'm6 7 1 13h10l1-13M9 7V4h6v3'],
  copy: ['M9 9h11v12H9z', 'M15 9V3H3v12h6'],
  chevron: ['m9 18 6-6-6-6'],
  back: ['m15 18-6-6 6-6'],
  settings: ['M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z', 'M9.5 3h5l.6 2.6 2 .9 2.4-.9 2 3.5-1.9 1.8v2.2l1.9 1.8-2 3.5-2.4-.9-2 .9-.6 2.6h-5l-.6-2.6-2-.9-2.4.9-2-3.5 1.9-1.8v-2.2L2.5 9.1l2-3.5 2.4.9 2-.9z'],
};

export function mountTabShelf({root, request, requestMenuPermission, subscribe, confirm, notify, onSettingsBack}) {
  const doc = root.ownerDocument;
  const element = (tag, label, className) => {
    const node = doc.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    if (tag === 'button') node.type = 'button';
    return node;
  };

  const app = element('section', null, 'tab-shelf');
  const icon = name => {
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const definition of icons[name]) {
      const path = doc.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', definition);
      svg.append(path);
    }
    return svg;
  };
  const iconButton = (name, label, className = '') => {
    const button = element('button', null, 'icon-action ' + className);
    button.setAttribute('aria-label', label);
    button.title = label;
    button.append(icon(name));
    return button;
  };
  const switchRow = (text, className) => {
    const row = element('label', null, className);
    const control = element('span', null, 'setting-switch');
    const input = element('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    control.append(input, element('span', null, 'switch-track'));
    row.append(element('span', text), control);
    return {row, input};
  };
  const header = element('header');
  const heading = element('h2', 'TabDepot');
  const back = iconButton('back', '返回标签收纳', 'settings-back');
  const settingsButton = iconButton('settings', '设置', 'settings-trigger');
  const headerTitle = element('div', null, 'header-title');
  const headerActions = element('div', null, 'header-actions');
  headerTitle.hidden = Boolean(onSettingsBack);
  const collectTitle = element('div', null, 'collect-title');
  const collectHeading = element('h3', '当前窗口', 'collect-heading');
  collectHeading.id = 'tab-shelf-collect-heading';
  const rangeHint = element('p', '左右以当前标签页为界', 'collect-hint');
  rangeHint.id = 'tab-shelf-collect-range-hint';
  collectTitle.append(collectHeading, rangeHint);
  const collectActions = element('div', null, 'collect-actions');
  collectActions.setAttribute('role', 'group');
  collectActions.setAttribute('aria-labelledby', collectHeading.id);
  const capacityHint = element('p', null, 'collect-hint');
  capacityHint.id = 'tab-shelf-capacity-hint';
  capacityHint.hidden = true;
  const collectButtons = new Map();
  for (const [scope, label] of [['window', '收纳全部'], ['left', '收纳左侧'], ['right', '收纳右侧']]) {
    const button = element('button', label, 'collect-action');
    button.dataset.collect = scope;
    button.setAttribute('aria-describedby', scope === 'window' ? capacityHint.id : rangeHint.id + ' ' + capacityHint.id);
    button.addEventListener('click', event => {
      if (event.detail <= 1 && button.getAttribute('aria-disabled') === 'false') void collectScope(scope);
    });
    collectActions.append(button);
    collectButtons.set(scope, button);
  }
  const collectAll = collectButtons.get('window');
  const {row: includeSetting, input: includeSwitch} = switchRow('左右收纳时包含当前标签页', 'collect-include');
  includeSwitch.checked = true;
  headerTitle.append(back, heading, settingsButton);
  headerActions.append(collectTitle, collectActions, includeSetting, capacityHint);
  header.append(headerTitle, headerActions);

  const settings = element('section', null, 'settings directory-main');
  settings.hidden = back.hidden = true;
  const menu = element('div', null, 'menu-settings');
  const {row: menuRow, input: menuSwitch} = switchRow('标签栏右键菜单', 'menu-setting-row');
  const menuHint = element('p', '从浏览器标签栏右键收纳当前窗口。');
  menuHint.id = 'tab-shelf-menu-hint';
  const menuStatus = element('span');
  menuStatus.id = 'tab-shelf-menu-status';
  menuStatus.setAttribute('role', 'status');
  menuSwitch.setAttribute('aria-describedby', menuHint.id + ' ' + menuStatus.id);
  const grantMenu = element('button', '授予 Chrome 权限');
  const readMenuAgain = element('button', '重新读取菜单设置');
  menu.append(menuRow, menuHint, menuStatus, grantMenu, readMenuAgain);
  const {row: blankSetting, input: blankSwitch} = switchRow('右键收纳后打开空白标签页', 'blank-setting');
  const {row: autoCloseSetting, input: autoCloseSwitch} = switchRow('收纳后自动关闭标签页', 'blank-setting auto-close-setting');
  settings.append(autoCloseSetting, menu, blankSetting);
  const status = element('p', null, 'status');
  status.setAttribute('role', 'status');
  const error = element('p', null, 'error');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  const settingsRecovery = element('p', '关页结果尚未确认。请先核对浏览器窗口和标签页，再点「重新读取」。', 'error');
  settingsRecovery.hidden = true;
  const refresh = element('button', '重新读取');
  refresh.hidden = true;
  const receipt = element('section', null, 'receipt');
  receipt.setAttribute('aria-label', '收纳并关闭回执');
  receipt.hidden = true;
  const receiptText = element('div');
  receiptText.setAttribute('role', 'status');
  receipt.append(receiptText);
  const main = element('div', null, 'directory-main');
  const list = element('div', null, 'folder-list');
  const notices = element('div', null, 'notices');
  notices.append(error, settingsRecovery, refresh);
  main.append(receipt, list);
  app.append(header, notices, main, settings, status);
  root.append(app);

  let batches = [], menuEnabled = false, menuState = 'disabled', disposed = false;
  let openBlankAfterMenu = true, autoCloseAfterCollect = true;
  let loaded = false, busy = false, pendingRead = false, explicitRead = false, skipReadResult = false;
  let suspended = false, queued = false;
  let expanded = null, pageStart = 0, menuError = null, restoreReceiptId = null;
  let closeReceipt = null, recoverError = false;
  let changingMenu = false, checkingMenu = false, menuRevision = 0;
  let menuReadRequired = false;
  let editing = null, renameDraft = '', statusTimer, copying = false;
  const lifetime = new AbortController();
  const folderPayload = folder => ({batchId: folder.id, revision: folder.revision ?? null});

  function announce(message, transient = true) {
    clearTimeout(statusTimer);
    status.textContent = message;
    if (transient) statusTimer = setTimeout(() => { status.textContent = ''; }, 2400);
  }

  async function copyMarkdown(event, name, pages) {
    if (!event.isTrusted || disposed || copying) return;
    copying = true;
    try {
      await doc.defaultView.navigator.clipboard.writeText(folderMarkdown(name, pages));
      if (!disposed) announce('已复制 ' + pages.length + ' 个网页的 Markdown。');
    } catch {
      if (!disposed) announce('复制失败，请再试一次。', false);
    } finally {
      copying = false;
    }
  }

  function closeNeedsRead() {
    return Boolean(closeReceipt && !closeReceipt.acknowledged &&
      (closeReceipt.unknown || closeReceipt.status === 'pending'));
  }

  function updateButtons() {
    app.setAttribute('aria-busy', String(busy || pendingRead));
    const blocked = !loaded || suspended;
    const awaitingCloseRead = closeNeedsRead();
    const controlsBlocked = busy || pendingRead || blocked;
    const collectBlocked = busy || blocked || explicitRead || awaitingCloseRead;
    for (const button of collectButtons.values()) button.setAttribute('aria-disabled', String(collectBlocked));
    includeSwitch.disabled = collectBlocked;
    menuSwitch.setAttribute('aria-disabled', String(controlsBlocked || changingMenu || menuReadRequired || (!menuEnabled && awaitingCloseRead)));
    grantMenu.setAttribute('aria-disabled', String(controlsBlocked || changingMenu || menuReadRequired || awaitingCloseRead));
    readMenuAgain.setAttribute('aria-disabled', String(controlsBlocked || checkingMenu));
    autoCloseSwitch.disabled = controlsBlocked;
    blankSwitch.disabled = controlsBlocked || !autoCloseAfterCollect;
    refresh.disabled = busy || pendingRead;
    refresh.hidden = !recoverError && !awaitingCloseRead;
    settingsRecovery.hidden = settings.hidden || !awaitingCloseRead;
    main.querySelectorAll('button[data-write]').forEach(button => {
      if (button.matches('.tab-info')) {
        // Keep focus on the page action during a request and the follow-up read.
        button.disabled = blocked;
        button.setAttribute('aria-disabled', String(controlsBlocked));
      } else {
        button.disabled = controlsBlocked || button.dataset.empty === 'true';
      }
    });
  }

  function showError(message, recover = false) {
    error.textContent = message || '';
    error.hidden = !message;
    recoverError = recover;
  }

  function renderCloseReceipt() {
    const details = [];
    if (closeReceipt?.reason) details.push(element('p', closeReceipt.reason));
    if (closeReceipt?.unknown || closeReceipt?.status === 'pending') {
      details.push(element('p', closeReceipt.acknowledged ? '已核对，部分操作结果仍未确认。'
        : '操作结果尚未确认。请先核对浏览器窗口和标签页，再点「重新读取」。'));
    } else if (closeReceipt?.pendingNotice) {
      details.push(element('p', closeReceipt.pendingNotice));
    }
    receipt.hidden = details.length === 0;
    receiptText.replaceChildren(...details);
  }

  function showRestoreReceipt(opened, total, receiptId) {
    restoreReceiptId = receiptId;
    suspended = true;
    const count = opened === null ? '暂时无法核对恢复回执。' : '已记录 ' + opened + '/' + total + ' 个网页的打开回执。';
    showError(count + '请先核对浏览器标签栏，再重新读取。', true);
  }

  function renderMenu() {
    const statuses = {
      'permission-required': 'Chrome 右键菜单权限未授予',
      ready: '已注册到 Chrome 标签栏',
      unsupported: '当前 Chrome 未能注册标签栏右键菜单',
      unavailable: '暂时无法更新右键菜单',
    };
    let message = statuses[menuState] ?? '';
    if (changingMenu) message = '正在更新右键菜单…';
    if (menuReadRequired) message = checkingMenu ? '正在读取菜单设置…' : '未能确认菜单设置是否已保存。请重新读取。';
    if (menuStatus.textContent !== message) menuStatus.textContent = message;
    menuSwitch.checked = menuEnabled;
    grantMenu.hidden = menuReadRequired || menuState !== 'permission-required';
    readMenuAgain.hidden = !menuReadRequired;
  }

  function showSettings(open) {
    if (settings.hidden === !open) return;
    settings.hidden = back.hidden = !open;
    headerActions.hidden = main.hidden = open;
    heading.textContent = open ? '设置' : 'TabDepot';
    if (onSettingsBack) header.hidden = open;
    else {
      settingsButton.hidden = open;
      (open ? back : settingsButton).focus();
    }
    updateButtons();
  }
  const leaveSettings = onSettingsBack ?? (() => showSettings(false));

  async function readMenu({explicit = false} = {}) {
    if (checkingMenu || changingMenu || (menuReadRequired && !explicit)) return;
    checkingMenu = true;
    if (explicit) { renderMenu(); updateButtons(); }
    const revision = menuRevision;
    try {
      const result = await request('menuStatus');
      if (!disposed && revision === menuRevision) {
        menuEnabled = result.menuEnabled;
        menuState = result.menuStatus;
        menuReadRequired = false;
        renderMenu();
        updateButtons();
      }
    } catch {
      if (!disposed && revision === menuRevision) {
        menuState = 'unavailable';
        renderMenu();
      }
    } finally {
      checkingMenu = false;
      if (explicit && !disposed) { renderMenu(); updateButtons(); }
    }
  }

  function folderControl(id, selector = '.folder-toggle') {
    return Array.from(list.children).find(row => row.dataset.folder === id)?.querySelector(selector);
  }

  function focusFolder(id, selector) {
    (folderControl(id, selector) ?? folderControl(id) ?? list.querySelector('.folder-toggle') ?? collectAll).focus();
  }

  function setExpanded(id) {
    if (expanded !== id) pageStart = 0;
    expanded = id;
    renderList();
  }

  function writeButton(button) {
    button.dataset.write = '';
    return button;
  }

  function nameField(label, value = '') {
    const input = element('input');
    input.maxLength = FOLDER_NAME_LIMIT;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', label);
    input.value = value;
    return input;
  }

  function formFeedback(form, input) {
    const feedback = element('p', null, 'field-error');
    feedback.setAttribute('role', 'alert');
    if (input.id) {
      feedback.id = input.id + '-error';
      input.setAttribute('aria-describedby', feedback.id);
    }
    form.append(feedback);
    function show(message = '') {
      feedback.textContent = message;
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        input.focus();
      } else {
        input.removeAttribute('aria-invalid');
      }
    }
    input.addEventListener('input', () => show());
    return show;
  }

  function finishRename(id) {
    editing = null;
    renameDraft = '';
    renderList();
    focusFolder(id, '.rename-folder');
  }

  function renameForm(folder) {
    const form = element('form', null, 'rename');
    const controls = element('div', null, 'rename-controls');
    const input = nameField('编辑目录名称', renameDraft);
    const save = writeButton(iconButton('save', '保存目录名称', 'save'));
    save.type = 'submit';
    const cancel = iconButton('cancel', '取消编辑目录名称');
    controls.append(input, save, cancel);
    form.append(controls);
    const showFeedback = formFeedback(form, input);
    input.addEventListener('input', () => { renameDraft = input.value; });
    cancel.addEventListener('click', () => finishRename(folder.id));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (save.disabled) return;
      let renamed = false;
      await run(async () => {
        const result = await request('renameFolder', {...editing, name: input.value});
        if (disposed) return;
        batches = result.batches;
        finishRename(folder.id);
        renamed = true;
        announce('名称已更新');
      }, {onError: showFeedback});
      if (renamed && !disposed) focusFolder(folder.id, '.rename-folder');
    });
    return form;
  }

  function renderList() {
    const atCapacity = batches.length >= RECENT_LIMIT;
    capacityHint.hidden = !atCapacity;
    capacityHint.textContent = !atCapacity ? '' : batches.some(folder => !Object.hasOwn(folder, 'name'))
      ? '已达 ' + RECENT_LIMIT + ' 个目录。继续收纳会替换最早的自动命名目录。'
      : '已达 ' + RECENT_LIMIT + ' 个目录。请先整理现有目录。';
    if (expanded && !batches.some(folder => folder.id === expanded)) {
      expanded = null;
      pageStart = 0;
    }
    if (editing && !batches.some(folder => folder.id === editing.batchId)) editing = null;
    const active = root.activeElement ?? doc.activeElement;
    const activeFolder = active?.closest('[data-folder]')?.dataset.folder;
    const keepInput = Boolean(editing && activeFolder === editing.batchId && active?.tagName === 'INPUT');
    const selection = keepInput ? [active.selectionStart, active.selectionEnd] : null;
    list.replaceChildren();
    if (!loaded) return;
    if (!batches.length) {
      list.append(element('p', '收纳的网页会显示在这里。', 'empty'));
      return;
    }
    for (const folder of batches.toSorted((a, b) => b.at - a.at)) {
      const {id, pages} = folder;
      const name = folderName(folder);
      const opened = expanded === id;
      const isEditing = editing?.batchId === id;
      const row = element('section', null, 'folder');
      row.dataset.folder = id;
      const head = element('div', null, 'folder-head');
      const summary = element('div', null, 'folder-summary');
      const mark = element('span', null, 'folder-icon');
      mark.append(icon('folder'));
      const info = element('div', null, 'folder-info');
      const meta = element('span', null, 'folder-meta');
      meta.id = 'tab-shelf-meta-' + id;
      const time = element('time', folderTime(folder.at));
      time.dateTime = new Date(folder.at).toISOString();
      time.title = '创建时间';
      meta.append(element('span', '创建于 ', 'created-label'), time, element('span', ' · ' + pages.length + ' 页', 'folder-count'));
      const range = Object.hasOwn(SCOPE_LABELS, folder.scope) && SCOPE_LABELS[folder.scope];
      if (pages.length && range) meta.append(element('span', ' · ' + range.replace(/侧标签页$/, '侧'), 'folder-range'));
      const contents = element('div', null, 'folder-body');
      contents.id = 'tabshelf-batch-' + id;
      contents.hidden = !opened;
      if (isEditing) {
        info.append(renameForm(folder));
      } else {
        const title = element('div', null, 'folder-title-row');
        const toggle = element('button', null, 'folder-toggle');
        toggle.title = name;
        toggle.setAttribute('aria-controls', contents.id);
        toggle.setAttribute('aria-describedby', meta.id);
        toggle.setAttribute('aria-expanded', String(opened));
        toggle.append(element('span', name, 'folder-name'));
        toggle.addEventListener('click', () => { setExpanded(opened ? null : id); focusFolder(id); });
        const edit = writeButton(iconButton('edit', '修改目录名称', 'rename-folder'));
        edit.addEventListener('click', () => {
          editing = folderPayload(folder);
          renameDraft = name;
          renderList();
          const input = folderControl(id, '.rename input');
          input.focus();
          input.select();
        });
        title.append(toggle, edit);
        info.append(title);
      }
      meta.title = meta.textContent;
      summary.append(mark, info);
      if (!isEditing) {
        const chevron = element('span', null, 'chevron');
        chevron.append(icon('chevron'));
        summary.append(chevron);
      }
      head.append(summary, meta);
      if (!isEditing) {
        const actions = element('div', null, 'folder-actions');
        if (opened) {
          const remove = writeButton(iconButton('delete', '删除目录', 'delete'));
          remove.addEventListener('click', () => void deleteFolder(folder, remove));
          actions.append(remove);
          if (pages.length) {
            const copy = iconButton('copy', '复制 Markdown', 'copy-markdown');
            copy.addEventListener('click', event => void copyMarkdown(event, name, pages));
            actions.append(copy);
          }
        }
        const open = writeButton(iconButton('openTab', '打开整个目录：' + name + '（' + pages.length + ' 个网页）', 'open-folder'));
        open.title = pages.length ? '打开整个目录 · ' + pages.length + ' 个网页，完成后移除目录' : '打开整个目录 · 空目录，没有可打开的网页';
        open.dataset.empty = String(!pages.length);
        open.addEventListener('click', () => void restorePages(folder, undefined));
        actions.append(open);
        head.append(actions);
      }
      if (opened && pages.length) {
        pageStart = Math.min(pageStart, Math.floor((pages.length - 1) / PAGES_PER_VIEW) * PAGES_PER_VIEW);
        const pageEnd = Math.min(pageStart + PAGES_PER_VIEW, pages.length);
        const links = element('ul', null, 'folder-tabs');
        for (let index = pageStart; index < pageEnd; index++) {
          const page = pages[index];
          const line = element('li', null, 'tab');
          const host = new URL(page.url).hostname;
          const favicon = element('span', host[0].toUpperCase(), 'favicon');
          favicon.setAttribute('aria-hidden', 'true');
          const label = '在后台打开：' + page.title + '（' + host + '）';
          const button = writeButton(element('button', null, 'tab-info open-tab'));
          const labels = element('span', null, 'tab-labels');
          const tabTitle = element('span', page.title, 'tab-title');
          button.setAttribute('aria-label', label);
          button.title = '在后台打开 · ' + page.url;
          labels.append(tabTitle, element('span', host, 'domain'));
          button.append(favicon, labels, icon('openTab'));
          button.addEventListener('click', () => void restorePages(folder, index, button));
          line.append(button);
          links.append(line);
        }
        const tools = element('div', null, 'folder-tools');
        if (pages.length > PAGES_PER_VIEW) {
          const paging = element('div', null, 'folder-paging');
          const previous = element('button', '上一页');
          const next = element('button', '下一页');
          previous.disabled = pageStart === 0;
          next.disabled = pageEnd === pages.length;
          for (const [button, offset] of [[previous, -PAGES_PER_VIEW], [next, PAGES_PER_VIEW]]) {
            button.addEventListener('click', () => {
              pageStart += offset;
              renderList();
              focusFolder(id, '.tab-info');
            });
          }
          const range = element('span', (pageStart + 1) + '–' + pageEnd + ' / ' + pages.length);
          paging.append(previous, range, next);
          tools.append(paging);
        }
        if (tools.childElementCount) contents.append(tools);
        contents.append(links);
      } else if (opened) {
        contents.append(element('p', '此目录没有网页', 'folder-empty'));
      }
      row.append(head, contents);
      list.append(row);
    }
    if (selection) {
      const input = folderControl(activeFolder, '.rename input');
      input?.focus();
      input?.setSelectionRange(...selection);
    }
    updateButtons();
  }

  function focusAfterRemoval(id) {
    const rows = Array.from(list.querySelectorAll('[data-folder]'));
    const index = rows.findIndex(row => row.dataset.folder === id);
    return (rows[index + 1] ?? rows[index - 1])?.dataset.folder;
  }

  async function deleteFolder(folder, trigger) {
    await run(async () => {
      if (!confirm) throw Error('当前侧栏无法确认删除目录。');
      const answer = await confirm({title: '删除这个目录？',
        message: '将删除「' + folderName(folder) + '」及其收纳记录，已打开的网页会保留。',
        confirmLabel: '删除目录', cancelLabel: '取消', tone: 'danger'}, {signal: lifetime.signal});
      if (disposed || answer?.action !== 'confirm') return;
      const result = await request('deleteFolder', folderPayload(folder));
      if (disposed) return;
      const neighbor = focusAfterRemoval(folder.id);
      batches = result.batches;
      renderList();
      focusFolder(neighbor);
      announce('已删除目录');
    });
    if (!disposed && trigger.isConnected && !trigger.disabled) trigger.focus();
  }

  async function read({explicit = false} = {}) {
    if (disposed || (suspended && !explicit)) return;
    if (busy || pendingRead) { queued = true; return; }
    pendingRead = true;
    const menuReadRevision = menuRevision;
    explicitRead = explicit;
    skipReadResult = false;
    updateButtons();
    try {
      const acknowledgement = {};
      if (explicit && restoreReceiptId) acknowledgement.acknowledgeRestore = restoreReceiptId;
      if (explicit && closeReceipt?.unknown && !closeReceipt.acknowledged) acknowledgement.acknowledgeClose = closeReceipt.id;
      const result = await request('read', Object.keys(acknowledgement).length ? acknowledgement : undefined);
      if (disposed || skipReadResult) return;
      const changed = !loaded || JSON.stringify(batches) !== JSON.stringify(result.batches);
      const receiptChanged = JSON.stringify(closeReceipt) !== JSON.stringify(result.closeReceipt ?? null);
      const savedByClose = result.closeReceipt;
      const showCloseBatch = loaded && savedByClose?.batchId && savedByClose.saved > 0 &&
        (savedByClose.batchId !== closeReceipt?.batchId || !(closeReceipt?.saved > 0)) &&
        result.batches.some(batch => batch.id === savedByClose.batchId);
      if (!loaded) expanded = result.batches.toSorted((a, b) => b.at - a.at)[0]?.id ?? null;
      loaded = true;
      suspended = false;
      restoreReceiptId = null;
      batches = result.batches;
      closeReceipt = result.closeReceipt ?? null;
      if (!changingMenu && !menuReadRequired && menuReadRevision === menuRevision) menuEnabled = result.menuEnabled;
      openBlankAfterMenu = result.openBlankAfterMenu;
      blankSwitch.checked = openBlankAfterMenu;
      autoCloseAfterCollect = result.autoCloseAfterCollect ?? true;
      autoCloseSwitch.checked = autoCloseAfterCollect;
      if (explicit || result.menuError !== menuError) showError(result.menuError);
      menuError = result.menuError;
      if (result.restoreReceipt) {
        const {opened, total, id} = result.restoreReceipt;
        showRestoreReceipt(opened, total, id);
      }
      if (showCloseBatch) {
        setExpanded(savedByClose.batchId);
        main.scrollTop = 0;
      } else if (changed) renderList();
      if (receiptChanged) renderCloseReceipt();
      renderMenu();
      void readMenu();
      if (explicit && !suspended && !closeNeedsRead()) status.textContent = '已重新读取收纳记录。';
    } catch (cause) {
      if (!disposed && !skipReadResult) showError(cause.message, true);
    } finally {
      pendingRead = explicitRead = false;
      updateButtons();
      scheduleRead();
    }
  }

  function scheduleRead() {
    if (queued && !busy && !pendingRead && !suspended) {
      queued = false;
      void read();
    }
  }

  async function run(work, {onError, collecting = false} = {}) {
    if (disposed || busy || suspended || (pendingRead && (!collecting || explicitRead))) return;
    if (pendingRead) {
      // A passive read may predate this write. Refresh it after the write settles.
      skipReadResult = queued = true;
    }
    busy = true;
    showError('');
    announce('', false);
    updateButtons();
    try {
      await work();
    } catch (cause) {
      if (!disposed) {
        announce('', false);
        const unknown = cause.code === 'E_OUTCOME_UNKNOWN';
        if (!unknown && onError) {
          onError(cause.message, cause.code);
        } else {
          suspended = unknown;
          showError(cause.message, suspended);
        }
      }
    } finally {
      busy = false;
      updateButtons();
      scheduleRead();
    }
  }

  async function restorePages(folder, pageIndex, trigger) {
    const hadFocus = trigger && (root.activeElement ?? doc.activeElement) === trigger;
    await run(async () => {
      const whole = pageIndex === undefined;
      const {opened, total, unknown, receiptId, batches: remaining} = whole
        ? await request('openFolder', folderPayload(folder))
        : await request('restore', {batchId: folder.id, pageIndex});
      if (disposed) return;
      if (unknown) {
        showRestoreReceipt(opened, total, receiptId);
        return;
      }
      if (whole) {
        const neighbor = focusAfterRemoval(folder.id);
        batches = remaining;
        renderList();
        focusFolder(neighbor);
      }
      queued = true;
      announce(whole ? '已打开整个目录 · ' + opened + ' 个网页' : '已在后台打开 ' + opened + ' 个网页。');
    });
    const active = root.activeElement ?? doc.activeElement;
    if (!disposed && hadFocus && suspended && (active === trigger || active === doc.body || active === root.host)) {
      refresh.focus();
    }
  }

  collectActions.addEventListener('keydown', event => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  });
  async function collectScope(scope) {
    const payload = {scope};
    if (scope !== 'window' && includeSwitch.checked) payload.includeCurrent = true;
    await run(async () => {
      announce('正在收纳网页…', false);
      const result = await request('collect', payload);
      if (disposed) return;
      batches = result.batches;
      if (result.closeReceipt) {
        closeReceipt = result.closeReceipt;
        renderCloseReceipt();
      }
      if (result.batchId) {
        setExpanded(result.batchId);
        main.scrollTop = 0;
        const pendingHint = result.pendingNotice && !notify?.(result.pendingNotice) ? ' ' + result.pendingNotice : '';
        announce('已收纳 ' + result.saved + ' 个网页 · ' + folderName(batches.find(folder => folder.id === result.batchId)) +
          (result.closeReceipt ? '，已关闭 ' + result.closeReceipt.closed + ' 个标签页' : '') +
          (result.skipped ? '，跳过 ' + result.skipped + ' 个标签页（无可收纳的网址或正在跳转）' : '') + '。' + pendingHint, false);
      } else {
        announce('', false);
      }
    }, {collecting: true, onError(message, code) {
      showError(message);
      if (code === 'E_TAB_SHELF_PENDING') notify?.(message);
    }});
    if (!disposed && recoverError && headerActions.contains(root.activeElement ?? doc.activeElement)) refresh.focus();
  }
  settingsButton.addEventListener('click', () => showSettings(true));
  back.addEventListener('click', leaveSettings);
  async function changeMenu(event, enabled, grantPermission = false) {
    if (disposed || changingMenu || event.currentTarget.getAttribute('aria-disabled') === 'true') return;
    const fromGrant = event.currentTarget === grantMenu;
    const hadFocus = (root.activeElement ?? doc.activeElement) === event.currentTarget;
    changingMenu = true;
    menuRevision++;
    updateButtons();
    renderMenu();
    try {
      if (grantPermission && !await requestMenuPermission(event)) menuState = 'permission-required';
      else if (!disposed) ({menuEnabled, menuStatus: menuState} = grantPermission
        ? await request('menuStatus') : await request('menu', {enabled}));
    } catch (cause) {
      menuReadRequired = !grantPermission && cause.code === 'E_OUTCOME_UNKNOWN';
      menuState = 'unavailable';
    } finally {
      changingMenu = false;
      if (!disposed) {
        renderMenu();
        updateButtons();
        const active = root.activeElement ?? doc.activeElement;
        if (fromGrant && hadFocus && !settings.hidden &&
            (active === grantMenu || active === doc.body || active === root.host)) {
          (grantMenu.hidden ? menuSwitch : grantMenu).focus();
        }
      }
    }
  }
  menuSwitch.addEventListener('change', event => {
    const enabled = menuSwitch.checked;
    menuSwitch.checked = menuEnabled;
    void changeMenu(event, enabled);
  });
  grantMenu.addEventListener('click', event => void changeMenu(event, true, true));
  readMenuAgain.addEventListener('click', async () => {
    if (readMenuAgain.getAttribute('aria-disabled') === 'true') return;
    await readMenu({explicit: true});
    const active = root.activeElement ?? doc.activeElement;
    if (!disposed && !settings.hidden && readMenuAgain.hidden &&
        (active === readMenuAgain || active === doc.body || active === root.host)) menuSwitch.focus();
  });
  blankSwitch.addEventListener('change', () => void run(async () => {
    try {
      ({openBlankAfterMenu} = await request('setOpenBlankAfterMenu', {enabled: blankSwitch.checked}));
      if (!disposed) announce('已保存设置。');
    } finally {
      blankSwitch.checked = openBlankAfterMenu;
    }
  }));
  autoCloseSwitch.addEventListener('change', () => void run(async () => {
    try {
      ({autoCloseAfterCollect} = await request('setAutoCloseAfterCollect', {enabled: autoCloseSwitch.checked}));
      if (!disposed) announce('已保存设置。');
    } finally {
      autoCloseSwitch.checked = autoCloseAfterCollect;
    }
  }));
  refresh.addEventListener('click', async () => {
    await read({explicit: true});
    const active = root.activeElement ?? doc.activeElement;
    if (!disposed && refresh.hidden && (active === doc.body || active === root.host)) {
      (settings.hidden ? collectAll : menuSwitch).focus();
    }
  });
  app.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing || busy || headerActions.contains(event.target)) return;
    if (!settings.hidden) leaveSettings();
    else if (editing) finishRename(editing.batchId);
    else if (expanded) { const id = expanded; setExpanded(null); focusFolder(id); }
    else return;
    event.stopPropagation();
  });
  const unsubscribe = subscribe(() => void read());
  announce('正在读取收纳记录…', false);
  renderMenu();
  updateButtons();
  void read().finally(() => {
    if (!disposed && status.textContent === '正在读取收纳记录…') announce('', false);
  });
  return {
    setSettingsOpen: showSettings,
    dispose() { disposed = true; clearTimeout(statusTimer); lifetime.abort(); unsubscribe(); app.remove(); },
  };
}
