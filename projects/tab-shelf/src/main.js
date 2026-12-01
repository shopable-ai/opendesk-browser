import {FOLDER_NAME_LIMIT, SCOPE_LABELS, folderName, folderTime} from '../trusted/contract.js';

const icons = {
  folder: ['M3 6.5h7l2 2H21v10H3z'],
  edit: ['m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5zM14.5 6l3.5 3.5'],
  save: ['m5 12 4 4L19 6'],
  cancel: ['m6 6 12 12M18 6 6 18'],
  open: ['M3 7.5h7l2 2H21l-2 9H4l-1-11Z', 'M3 7.5V5a1 1 0 0 1 1-1h5l2 2h4'],
  delete: ['M4 7h16', 'M10 11v6M14 11v6', 'm6 7 1 13h10l1-13M9 7V4h6v3'],
  chevron: ['m9 18 6-6-6-6'],
  back: ['m15 18-6-6 6-6'],
  settings: ['M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z', 'M9.5 3h5l.6 2.6 2 .9 2.4-.9 2 3.5-1.9 1.8v2.2l1.9 1.8-2 3.5-2.4-.9-2 .9-.6 2.6h-5l-.6-2.6-2-.9-2.4.9-2-3.5 1.9-1.8v-2.2L2.5 9.1l2-3.5 2.4.9 2-.9z'],
};

export function mountTabShelf({root, request, requestMenuPermission, subscribe, confirmClose, onSettingsBack}) {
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
  const header = element('header');
  const heading = element('h2', 'TabShelf');
  const back = iconButton('back', '返回标签收纳', 'settings-back');
  const settingsButton = iconButton('settings', '收纳设置', 'settings-trigger');
  const headerTitle = element('div', null, 'header-title');
  const headerActions = element('div', null, 'header-actions');
  headerTitle.hidden = settingsButton.hidden = Boolean(onSettingsBack);
  const collect = element('button', '收纳当前窗口', 'primary');
  const count = element('span', null, 'open-count');
  collect.append(count);
  collect.title = '保存本窗口的网页链接，原标签页继续打开';
  headerTitle.append(back, heading);
  headerActions.append(collect, settingsButton);
  header.append(headerTitle, headerActions);

  const settings = element('section', null, 'settings directory-main');
  settings.hidden = back.hidden = true;
  const closeActions = element('div', null, 'menu-settings');
  closeActions.setAttribute('role', 'group');
  closeActions.setAttribute('aria-label', '收纳并关闭');
  const closeWindow = element('button', '当前窗口');
  closeWindow.setAttribute('aria-label', '收纳并关闭当前窗口');
  const closeAll = element('button', '全部普通窗口');
  closeAll.setAttribute('aria-label', '收纳并关闭全部普通窗口');
  closeActions.append(element('span', '收纳并关闭'), closeWindow, closeAll);

  const menu = element('div', null, 'menu-settings');
  const menuStatus = element('span');
  menuStatus.setAttribute('role', 'status');
  const grantMenu = element('button', '授予 Chrome 权限');
  const menuButton = element('button', '启用右键菜单');
  menu.append(menuStatus, grantMenu, menuButton);
  const blankSetting = element('label', null, 'blank-setting');
  const blankControl = element('span', null, 'setting-switch');
  const blankSwitch = element('input');
  blankSwitch.type = 'checkbox';
  blankSwitch.setAttribute('role', 'switch');
  blankControl.append(blankSwitch, element('span', null, 'switch-track'));
  blankSetting.append(element('span', '右键收纳后打开空白标签页'), blankControl);
  settings.append(closeActions, menu, blankSetting);
  const status = element('p', null, 'status');
  status.setAttribute('role', 'status');
  const error = element('p', null, 'error');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  const closeError = element('p', null, 'error');
  closeError.setAttribute('role', 'alert');
  closeError.hidden = true;
  const refresh = element('button', '重新读取');
  refresh.hidden = true;
  const receipt = element('section', null, 'receipt');
  receipt.setAttribute('aria-label', '收纳并关闭回执');
  receipt.hidden = true;
  const receiptText = element('div');
  receiptText.setAttribute('role', 'status');
  const receiptBatch = element('button', '查看本次收纳批次');
  receipt.append(receiptText, receiptBatch);
  const main = element('div', null, 'directory-main');
  const toolbar = element('div', null, 'list-toolbar');
  const add = element('button', '＋ 新建目录');
  const createSlot = element('div');
  const list = element('div', null, 'folder-list');
  toolbar.append(add);
  const notices = element('div', null, 'notices');
  notices.append(error, closeError, refresh);
  main.append(toolbar, createSlot, receipt, list);
  app.append(header, notices, main, settings, status);
  root.append(app);

  let batches = [], menuEnabled = false, menuState = 'disabled', disposed = false;
  let openBlankAfterMenu = true;
  let loaded = false, busy = false, pendingRead = false, suspended = false, queued = false;
  let expanded = null, menuError = null, restoreReceiptId = null;
  let closeReceipt = null, recoverError = false, closeReadRequired = false;
  let changingMenu = false, checkingMenu = false, menuRevision = 0;
  let creating = false, editing = null, renameDraft = '', windowCount = null, statusTimer;
  const lifetime = new AbortController();
  const folderPayload = folder => ({batchId: folder.id, revision: folder.revision ?? null});

  function announce(message, transient = true) {
    clearTimeout(statusTimer);
    status.textContent = message;
    if (transient) statusTimer = setTimeout(() => { status.textContent = ''; }, 2400);
  }

  function closeNeedsRead() {
    return closeReadRequired || Boolean(closeReceipt && !closeReceipt.acknowledged &&
      (closeReceipt.unknown || closeReceipt.status === 'pending'));
  }

  function updateButtons() {
    app.setAttribute('aria-busy', String(busy || pendingRead));
    const blocked = !loaded || suspended;
    const awaitingCloseRead = closeNeedsRead();
    collect.disabled = busy || pendingRead || blocked;
    count.textContent = windowCount === null ? '' : String(windowCount);
    add.disabled = collect.disabled;
    for (const button of [closeWindow, closeAll]) {
      button.disabled = blocked || awaitingCloseRead;
      button.setAttribute('aria-disabled', String(collect.disabled || awaitingCloseRead));
    }
    menuButton.disabled = collect.disabled || changingMenu || (!menuEnabled && awaitingCloseRead);
    grantMenu.disabled = collect.disabled || changingMenu;
    blankSwitch.disabled = collect.disabled;
    refresh.disabled = busy || pendingRead;
    refresh.hidden = !recoverError && !awaitingCloseRead;
    main.querySelectorAll('button[data-write]').forEach(button => {
      button.disabled = collect.disabled || button.dataset.empty === 'true';
    });
  }

  function showError(message, recover = false) {
    error.textContent = message || '';
    error.hidden = !message;
    recoverError = recover;
  }

  function renderCloseReceipt() {
    receipt.hidden = !closeReceipt;
    if (!closeReceipt) return;
    const {batchId, scope, saved, closed, retained, skipped, reason, unknown, acknowledged, panelFallback, status} = closeReceipt;
    const unconfirmed = unknown || status === 'pending';
    const summary = [SCOPE_LABELS[scope], saved == null ? '保存数量未确认' : '已保存 ' + saved,
      closed == null ? '关闭数量未确认' : '已关闭 ' + closed,
      retained == null ? '保留数量未确认' : (unconfirmed ? '本次未确认关闭 ' : '保留 ') + retained,
      skipped == null ? '跳过数量未确认' : '跳过 ' + skipped].join(' · ');
    receiptText.replaceChildren(element('p', summary));
    if (reason) receiptText.append(element('p', reason));
    if (unconfirmed) {
      const message = acknowledged ? '已核对，部分操作结果仍未确认。'
        : '操作结果尚未确认。请先核对浏览器窗口和标签页，再点「重新读取」。';
      receiptText.append(element('p', message));
    }
    if (panelFallback) {
      receiptText.append(element('p', '打开侧栏的「扩展 → TabShelf」查看回执和已收纳的网页。'));
    }
    receiptBatch.hidden = !batches.some(batch => batch.id === batchId);
  }

  function showRestoreReceipt(opened, total, receiptId) {
    restoreReceiptId = receiptId;
    suspended = true;
    const count = opened === null ? '暂时无法核对恢复回执。' : '已记录 ' + opened + '/' + total + ' 个网页的打开回执。';
    showError(count + '请先核对浏览器标签栏，再重新读取。', true);
  }

  function renderMenu() {
    const statuses = {
      ready: '标签栏右键菜单已启用', disabled: '标签栏右键菜单未启用',
      'permission-required': 'Chrome 右键菜单权限未授予',
      unsupported: '当前 Chrome 未能注册标签栏右键菜单',
      unavailable: '暂时无法更新右键菜单',
    };
    menuStatus.textContent = statuses[menuState];
    menuButton.textContent = menuEnabled ? '停用右键菜单' : '启用右键菜单';
    grantMenu.hidden = !menuEnabled || menuState !== 'permission-required';
  }

  function showSettings(open) {
    if (settings.hidden === !open) return;
    settings.hidden = back.hidden = !open;
    collect.hidden = main.hidden = open;
    heading.textContent = open ? '设置' : 'TabShelf';
    if (open) settings.append(receipt);
    else main.insertBefore(receipt, list);
    if (onSettingsBack) header.hidden = open;
    else {
      settingsButton.hidden = open;
      (open ? back : settingsButton).focus();
    }
  }
  const leaveSettings = onSettingsBack ?? (() => showSettings(false));

  async function readMenu() {
    if (checkingMenu || changingMenu) return;
    checkingMenu = true;
    const revision = menuRevision;
    try {
      const result = await request('menuStatus');
      if (!disposed && revision === menuRevision) {
        menuEnabled = result.menuEnabled;
        menuState = result.menuStatus;
        renderMenu();
      }
    } catch {
      if (!disposed && revision === menuRevision) {
        menuState = 'unavailable';
        renderMenu();
      }
    } finally {
      checkingMenu = false;
    }
  }

  function folderControl(id, selector = '.folder-toggle') {
    return Array.from(list.children).find(row => row.dataset.folder === id)?.querySelector(selector);
  }

  function focusFolder(id, selector) {
    (folderControl(id, selector) ?? folderControl(id) ?? list.querySelector('.folder-toggle') ?? add).focus();
  }

  function setExpanded(id) {
    expanded = id;
    renderList();
    return folderControl(id);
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
    form.append(feedback);
    input.addEventListener('input', () => { feedback.textContent = ''; input.removeAttribute('aria-invalid'); });
    return message => {
      feedback.textContent = message;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    };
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
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (save.disabled) return;
      void run(async () => {
        const result = await request('renameFolder', {...editing, name: input.value});
        if (disposed) return;
        batches = result.batches;
        finishRename(folder.id);
        announce('名称已更新');
      }, {onError: showFeedback});
    });
    return form;
  }

  function toggleCreate(open) {
    creating = open;
    add.setAttribute('aria-expanded', String(open));
    createSlot.replaceChildren();
    if (!open) return;
    const form = element('form', null, 'create');
    const controls = element('div', null, 'create-controls');
    const input = nameField('新目录名称（可选）');
    input.placeholder = '留空按时间命名';
    const save = writeButton(element('button', '创建', 'primary'));
    save.type = 'submit';
    const cancel = element('button', '取消');
    controls.append(input, save, cancel);
    form.append(controls);
    const showFeedback = formFeedback(form, input);
    cancel.addEventListener('click', () => { toggleCreate(false); add.focus(); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (save.disabled) return;
      void run(async () => {
        const result = await request('createFolder', {name: input.value});
        if (disposed) return;
        batches = result.batches;
        toggleCreate(false);
        setExpanded(result.batchId);
        focusFolder(result.batchId);
        announce('已创建目录');
      }, {onError: showFeedback});
    });
    createSlot.append(form);
    updateButtons();
    input.focus();
  }

  function renderList() {
    if (expanded && !batches.some(folder => folder.id === expanded)) expanded = null;
    if (editing && !batches.some(folder => folder.id === editing.batchId)) editing = null;
    const active = root.activeElement ?? doc.activeElement;
    const activeFolder = active?.closest('[data-folder]')?.dataset.folder;
    const keepInput = Boolean(editing && activeFolder === editing.batchId && active?.tagName === 'INPUT');
    const selection = keepInput ? [active.selectionStart, active.selectionEnd] : null;
    list.replaceChildren();
    if (!loaded) return;
    if (!batches.length) {
      list.append(element('p', '还没有目录。可以新建目录，或收纳当前窗口。', 'empty'));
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
      info.append(meta);
      summary.append(mark, info);
      if (!isEditing) {
        const chevron = element('span', null, 'chevron');
        chevron.append(icon('chevron'));
        summary.append(chevron);
      }
      head.append(summary);
      if (!isEditing) {
        const actions = element('div', null, 'folder-actions');
        if (opened) {
          const remove = writeButton(iconButton('delete', '删除目录', 'delete'));
          remove.addEventListener('click', () => void deleteFolder(folder, remove));
          actions.append(remove);
        }
        const open = writeButton(iconButton('open', '打开整个目录：' + name + '（' + pages.length + ' 个网页）', 'open-folder'));
        open.title = '打开整个目录';
        open.dataset.empty = String(!pages.length);
        open.addEventListener('click', () => void restorePages(folder, undefined));
        actions.append(open);
        head.append(actions);
      }
      if (opened && pages.length) {
        const links = element('ul', null, 'folder-tabs');
        pages.forEach((page, index) => {
          const line = element('li', null, 'tab');
          const host = new URL(page.url).hostname;
          const favicon = element('span', host[0].toUpperCase(), 'favicon');
          favicon.setAttribute('aria-hidden', 'true');
          const labels = writeButton(element('button', null, 'tab-info'));
          const tabTitle = element('span', page.title, 'tab-title');
          tabTitle.title = page.title;
          labels.setAttribute('aria-label', '恢复网页 · ' + page.title);
          labels.title = '恢复网页 · ' + page.url;
          labels.append(tabTitle, element('span', host, 'domain'));
          labels.addEventListener('click', () => void restorePages(folder, index));
          line.append(favicon, labels);
          links.append(line);
        });
        contents.append(links);
      } else if (opened) {
        contents.append(element('p', '收纳当前窗口时将保存到此空目录', 'folder-empty'));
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
      if (!confirmClose) throw Error('当前侧栏无法确认删除目录。');
      const answer = await confirmClose({title: '删除这个目录？',
        message: '将删除「' + folderName(folder) + '」及其收纳记录，已打开的网页会保留。',
        confirmLabel: '删除目录', cancelLabel: '取消', tone: 'danger'}, {signal: lifetime.signal});
      if (disposed || answer?.action !== 'confirm') return;
      const result = await request('deleteFolder', folderPayload(folder));
      if (disposed) return;
      const neighbor = focusAfterRemoval(folder.id);
      batches = result.batches;
      renderList();
      renderCloseReceipt();
      focusFolder(neighbor);
      announce('已删除目录');
    });
    if (!disposed && trigger.isConnected && !trigger.disabled) trigger.focus();
  }

  async function read({explicit = false} = {}) {
    if (disposed || (suspended && !explicit)) return;
    if (busy || pendingRead) { queued = true; return; }
    pendingRead = true;
    updateButtons();
    try {
      const acknowledgement = {};
      if (explicit && restoreReceiptId) acknowledgement.acknowledgeRestore = restoreReceiptId;
      if (explicit && closeReceipt?.unknown && !closeReceipt.acknowledged) acknowledgement.acknowledgeClose = closeReceipt.id;
      const result = await request('read', Object.keys(acknowledgement).length ? acknowledgement : undefined);
      if (disposed) return;
      const changed = !loaded || JSON.stringify(batches) !== JSON.stringify(result.batches);
      const receiptChanged = changed || JSON.stringify(closeReceipt) !== JSON.stringify(result.closeReceipt ?? null);
      if (!loaded) expanded = result.batches.toSorted((a, b) => b.at - a.at)[0]?.id ?? null;
      loaded = true;
      suspended = false;
      restoreReceiptId = null;
      batches = result.batches;
      windowCount = result.windowCount ?? null;
      closeReceipt = result.closeReceipt ?? null;
      if (explicit) {
        closeReadRequired = false;
        closeError.hidden = true;
        closeError.textContent = '';
      }
      if (!changingMenu) menuEnabled = result.menuEnabled;
      openBlankAfterMenu = result.openBlankAfterMenu;
      blankSwitch.checked = openBlankAfterMenu;
      if (explicit || result.menuError !== menuError) showError(result.menuError);
      menuError = result.menuError;
      if (result.restoreReceipt) {
        const {opened, total, id} = result.restoreReceipt;
        showRestoreReceipt(opened, total, id);
      }
      if (changed) renderList();
      if (receiptChanged) renderCloseReceipt();
      renderMenu();
      void readMenu();
      if (explicit && !suspended && !closeNeedsRead()) status.textContent = '已重新读取收纳记录。';
    } catch (cause) {
      if (!disposed) showError(cause.message, true);
    } finally {
      pendingRead = false;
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

  async function run(work, {closing = false, onError} = {}) {
    if (disposed || busy || pendingRead || suspended || (closing && closeNeedsRead())) return;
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
        if (closing && unknown) {
          closeReadRequired = true;
          closeError.textContent = cause.message + ' 请先核对浏览器窗口和标签页，再点「重新读取」。';
          closeError.hidden = false;
        } else if (!unknown && onError) {
          onError(cause.message);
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

  async function closeTabs(scope, trigger) {
    await run(async () => {
      if (scope === 'all' && !confirmClose) throw Error('当前侧栏无法确认全部普通窗口操作。');
      const preview = await request('prepareClose', {scope});
      let submitted = false;
      try {
        if (disposed) return;
        if (scope === 'all') {
          const {windows, saved, closable, retained, skipped} = preview;
          const answer = await confirmClose({
            title: '收纳并关闭全部普通窗口的标签页？',
            message: '涉及 ' + windows + ' 个普通窗口。预计保存 ' + saved + ' 个网页，关闭 ' + closable +
              ' 个标签页，保留 ' + retained + ' 个标签页（含跳过的 ' + skipped + ' 个）。',
            confirmLabel: '收纳并关闭', cancelLabel: '取消', tone: 'danger',
          }, {signal: lifetime.signal});
          if (disposed || answer?.action !== 'confirm') return;
        }
        submitted = true;
        announce('正在收纳并关闭标签页…', false);
        const result = await request('close', {id: preview.id});
        if (disposed) return;
        announce('', false);
        batches = result.batches;
        closeReceipt = result.closeReceipt;
        if (batches.some(folder => folder.id === closeReceipt?.batchId)) expanded = closeReceipt.batchId;
        renderList();
        renderCloseReceipt();
        queued = true;
      } finally {
        if (!submitted) await request('cancelClose', {id: preview.id});
      }
    }, {closing: true});
    const active = root.activeElement ?? doc.activeElement;
    if (!disposed && (active === doc.body || active === root.host)) {
      if (!trigger.disabled) trigger.focus();
      else if (!refresh.hidden && !refresh.disabled) refresh.focus();
    }
  }

  async function restorePages(folder, pageIndex) {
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
        renderCloseReceipt();
        focusFolder(neighbor);
      }
      queued = true;
      announce(whole ? '已打开整个目录 · ' + opened + ' 个网页' : '已恢复 ' + opened + ' 个网页。');
    });
  }

  add.addEventListener('click', () => { toggleCreate(!creating); if (!creating) add.focus(); });
  add.setAttribute('aria-expanded', 'false');
  collect.addEventListener('click', () => void run(async () => {
    announce('正在保存当前窗口…', false);
    const empty = batches.find(folder => folder.id === expanded && !folder.pages.length);
    const result = await request('collect', empty ? folderPayload(empty) : undefined);
    if (disposed) return;
    batches = result.batches;
    setExpanded(result.batchId);
    renderCloseReceipt();
    windowCount = result.saved;
    announce('已收纳 ' + result.saved + ' 个网页 · ' + folderName(batches.find(folder => folder.id === result.batchId)) +
      (result.skipped ? '，跳过 ' + result.skipped + ' 个标签页。' : ''));
  }));
  closeWindow.addEventListener('click', () => void closeTabs('window', closeWindow));
  closeAll.addEventListener('click', () => void closeTabs('all', closeAll));
  settingsButton.addEventListener('click', () => showSettings(true));
  back.addEventListener('click', leaveSettings);
  receiptBatch.addEventListener('click', () => {
    if (!settings.hidden) leaveSettings();
    setExpanded(closeReceipt.batchId)?.focus();
  });
  async function changeMenu(event, enabled) {
    if (disposed || changingMenu || event.currentTarget.disabled) return;
    changingMenu = true;
    menuRevision++;
    updateButtons();
    try {
      if (enabled && !await requestMenuPermission(event)) menuState = 'permission-required';
      else if (!disposed) ({menuEnabled, menuStatus: menuState} = await request('menu', {enabled}));
    } catch {
      menuState = 'unavailable';
    } finally {
      changingMenu = false;
      if (!disposed) {
        const grantHadFocus = (root.activeElement ?? doc.activeElement) === grantMenu;
        renderMenu();
        updateButtons();
        if (grantHadFocus && grantMenu.hidden) menuButton.focus();
      }
    }
  }
  menuButton.addEventListener('click', event => void changeMenu(event, !menuEnabled));
  grantMenu.addEventListener('click', event => void changeMenu(event, true));
  blankSwitch.addEventListener('change', () => void run(async () => {
    try {
      ({openBlankAfterMenu} = await request('setOpenBlankAfterMenu', {enabled: blankSwitch.checked}));
      if (!disposed) announce('已保存设置。');
    } finally {
      blankSwitch.checked = openBlankAfterMenu;
    }
  }));
  refresh.addEventListener('click', async () => {
    await read({explicit: true});
    const active = root.activeElement ?? doc.activeElement;
    if (!disposed && refresh.hidden && (active === doc.body || active === root.host)) {
      (receipt.hidden || receiptBatch.hidden ? collect : receiptBatch).focus();
    }
  });
  app.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing || busy) return;
    if (!settings.hidden) leaveSettings();
    else if (editing) finishRename(editing.batchId);
    else if (creating) { toggleCreate(false); add.focus(); }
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
