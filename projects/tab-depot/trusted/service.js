import {requireCompleteInstalledSidebarTools} from '../../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_STORE, sidebarToolPackageHash} from '../../../src/ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE, TOOL_REVOCATION_EPOCHS_STORE, requireToolEnableRecords,
  requireToolRevocationEpochs} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {writeVerifiedLocalValue, writeVerifiedStorageValue, storageError} from '../../../src/ui/sidebar-tools/storage-state.js';
import {createPanelToolIntent, panelToolIntentKey} from '../../../src/ui/sidebar-tools/panel-tool-intent.js';
import {isSidebarToolHostSender} from '../../../src/sidebar-tools/sender.js';
import {TAB_SHELF_ID, TAB_SHELF_CAPABILITY, TAB_SHELF_PROTOCOL, TAB_SHELF_STORE, TAB_SHELF_CLOSE_RECEIPT,
  TAB_SHELF_FOLDER_OPEN_RECEIPT, FOLDER_NAME_LIMIT, RECENT_LIMIT, SCOPE_LABELS, folderName,
  automaticFolderName, menuFeedbackKey, restoreReceiptKey} from './contract.js';
import {createTabShelfTabMenu} from './tab-menu.js';
import {observeTabShelfChanges, snapshotTabShelfTabs, planTabShelfClose, createTabShelfBlankTab, workTabIsCurrent,
  originalTabIsCurrent, removeTabShelfTab} from './close-tabs.js';

const keys = [SIDEBAR_TOOL_STORE, SIDEBAR_TOOL_ENABLE_STORE, TOOL_REVOCATION_EPOCHS_STORE, TAB_SHELF_STORE];
const maxBatchBytes = 256 * 1024;
const error = (message, code = 'E_TAB_SHELF') => storageError(code, message);
const validFolderName = name => typeof name === 'string' && !!name.trim() && name.length <= FOLDER_NAME_LIMIT;

function webUrl(url) {
  if (typeof url !== 'string' || url.length > 8192) return null;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : null;
  } catch {
    return null;
  }
}

function pageForTab(tab) {
  // Chrome keeps the last committed URL even when it unloads a background tab.
  const url = !tab.pendingUrl && webUrl(tab.url);
  return url ? {title: (tab.title || '').trim().slice(0, 512) || new URL(url).hostname, url} : null;
}

const pendingNoticeFor = tabs => tabs.some(tab => webUrl(tab.pendingUrl)) ? '网页打开后再收纳。' : null;

function readArchive(raw, epoch) {
  if (raw === undefined) return {batches: [], menuEpoch: epoch};
  if (!raw || !Array.isArray(raw.batches) || raw.batches.length > RECENT_LIMIT ||
      !(raw.menuEpoch === null || typeof raw.menuEpoch === 'string') ||
      (raw.autoCloseAfterCollect !== undefined && typeof raw.autoCloseAfterCollect !== 'boolean') ||
      (raw.openBlankAfterMenu !== undefined && typeof raw.openBlankAfterMenu !== 'boolean') ||
      raw.batches.some(batch => typeof batch?.id !== 'string' || !Number.isFinite(batch.at) ||
        !Object.hasOwn(SCOPE_LABELS, batch.scope) || !Array.isArray(batch.pages) ||
        (!batch.pages.length && !Object.hasOwn(batch, 'name')) ||
        (batch.name != null && !validFolderName(batch.name)) ||
        (batch.autoName !== undefined && !validFolderName(batch.autoName)) ||
        (batch.revision !== undefined && typeof batch.revision !== 'string') ||
        batch.pages.some(page => typeof page?.title !== 'string' || !webUrl(page.url)))) {
    throw error('本机收纳记录无法读取，原数据已保留。', 'E_STORAGE_CORRUPT');
  }
  return raw;
}

export function selectTabs(tabs, scope, clickedId) {
  const ordered = tabs.toSorted((a, b) => a.index - b.index);
  const clicked = ordered.find(tab => tab.id === clickedId);
  if (clickedId !== undefined && !clicked) throw error('右键对应的标签页已离开当前窗口。', 'E_TAB_CHANGED');
  if (scope === 'window') return ordered;
  if (!clicked) throw error('缺少右键对应的标签页。', 'E_TAB_CHANGED');
  switch (scope) {
    case 'current': return [clicked];
    case 'selected': return clicked.highlighted ? ordered.filter(tab => tab.highlighted) : [clicked];
    case 'left': return ordered.filter(tab => tab.index < clicked.index);
    case 'right': return ordered.filter(tab => tab.index > clicked.index);
    default: throw error('未知收纳范围。');
  }
}

export function createTabShelfService({api, lockManager = globalThis.navigator?.locks, now = Date.now}) {
  const menu = createTabShelfTabMenu({api, onClose: closeFromMenu});
  let menuPending = false;
  let menuPermissionRevision = 0;
  const toolLock = 'opendesk.sidebar-tools:tool:' + TAB_SHELF_ID;
  const locked = (work, name = toolLock) => {
    if (!lockManager?.request) throw error('浏览器缺少安全存储锁。', 'E_TOOL_LOCK');
    return lockManager.request(name, work);
  };

  async function readState() {
    const saved = await api.storage.local.get(keys);
    const tool = requireCompleteInstalledSidebarTools(saved[SIDEBAR_TOOL_STORE])
      .find(row => row.id === TAB_SHELF_ID && row.capabilities.includes(TAB_SHELF_CAPABILITY));
    const enabled = requireToolEnableRecords(saved[SIDEBAR_TOOL_ENABLE_STORE])[TAB_SHELF_ID] !== false;
    const epoch = requireToolRevocationEpochs(saved[TOOL_REVOCATION_EPOCHS_STORE])[TAB_SHELF_ID] ?? null;
    const raw = saved[TAB_SHELF_STORE];
    const archive = readArchive(raw, epoch);
    return {tool: enabled ? tool : null, epoch, raw, archive,
      menuEnabled: Boolean(enabled && tool && epoch && archive.menuEpoch === epoch)};
  }

  async function senderWindow(sender, hostWindowId) {
    if (!isSidebarToolHostSender(api, sender, TAB_SHELF_ID) || sender.tab?.incognito ||
        (sender.frameId !== undefined && sender.frameId !== 0) ||
        (sender.documentLifecycle && sender.documentLifecycle !== 'active') ||
        (sender.tab && !sender.documentId)) throw error('仅当前 OpenDesk 工具界面可访问收纳记录。');
    const contextType = sender.tab ? 'TAB' : 'SIDE_PANEL';
    const contexts = await api.runtime.getContexts({contextTypes: [contextType], documentUrls: [sender.url]});
    const matches = contexts.filter(context => context.contextType === contextType && context.documentUrl === sender.url &&
      context.frameId === 0 && context.incognito === false &&
      (!sender.documentId || context.documentId === sender.documentId) && (!sender.tab || context.tabId === sender.tab.id));
    if (matches.length !== 1) throw error('侧栏窗口已变化，请重新打开 TabDepot。', 'E_TAB_CHANGED');
    const context = matches[0];
    if (Number.isInteger(context.windowId) && context.windowId >= 0) {
      if (hostWindowId !== undefined && context.windowId !== hostWindowId)
        throw error('侧栏窗口与 Chrome 上下文不一致。', 'E_TAB_CHANGED');
      return context.windowId;
    }
    // Chrome can omit the window on a live native SIDE_PANEL context. The
    // fixed host resolves it from its own chrome.windows.getCurrent() call.
    if (contextType === 'SIDE_PANEL' && Number.isInteger(hostWindowId) && hostWindowId >= 0) return hostWindowId;
    throw error('Chrome 未返回当前侧栏的窗口。', 'E_TAB_CHANGED');
  }

  async function normalWindow(windowId) {
    const window = await api.windows.get(windowId);
    if (!window || window.id !== windowId || window.incognito || window.type !== 'normal') {
      throw error('只支持普通浏览器窗口。', 'E_TAB_CHANGED');
    }
  }

  async function currentTabs(windowId) {
    await normalWindow(windowId);
    return (await api.tabs.query({windowId})).filter(tab => tab.windowId === windowId && !tab.incognito);
  }

  function folderForEdit(state, {batchId, revision}) {
    const folder = state.archive.batches.find(row => row.id === batchId);
    if (!folder || (folder.revision ?? null) !== revision) {
      throw error('目录已变化，请重新读取后再操作。', 'E_TAB_CHANGED');
    }
    return folder;
  }

  function validateName(state, input, folder) {
    if (typeof input !== 'string') throw error('请输入目录名称。', 'E_FOLDER_NAME');
    const name = input.trim();
    const today = new Date(now());
    if (name === folderName(folder, today)) return folder.name ?? null;
    if (!name || name.length > FOLDER_NAME_LIMIT) throw error('请输入 1 到 32 字的目录名称。', 'E_FOLDER_NAME');
    const normalized = name.toLowerCase();
    if (state.archive.batches.some(row => row !== folder && folderName(row, today).toLowerCase() === normalized)) {
      throw error('目录名称已存在。', 'E_FOLDER_NAME');
    }
    return name;
  }

  async function writeFolders(state, batches, patch = {}) {
    await writeVerifiedLocalValue(api, TAB_SHELF_STORE, {...state.archive, ...patch, batches}, state.raw, '标签收纳');
    return batches;
  }

  async function changeFolder(state, payload, operation) {
    const existing = state.archive.batches;
    const folder = folderForEdit(state, payload);
    const batches = operation === 'deleteFolder' ? existing.filter(row => row !== folder)
      : existing.map(row => row === folder ? {...folder, name: validateName(state, payload.name, folder), revision: crypto.randomUUID()} : row);
    return {batches: await writeFolders(state, batches), batchId: folder.id};
  }

  async function collect(state, windowId, payload, packageHash) {
    const scope = payload?.scope ?? 'window';
    if (scope !== 'window' && scope !== 'left' && scope !== 'right') throw error('请选择当前窗口的收纳范围。');
    const changes = state.archive.autoCloseAfterCollect !== false ? observeTabShelfChanges(api) : null;
    try {
      return await collectFromWindow(state, windowId, payload, scope, packageHash, changes);
    } finally { changes?.dispose(); }
  }

  async function collectFromWindow(state, windowId, payload, scope, packageHash, changes) {
    const tabs = await currentTabs(windowId);
    const active = scope === 'window' ? undefined : tabs.find(tab => tab.active);
    if (scope !== 'window' && !active) throw error('当前标签页已变化，请再试一次。', 'E_TAB_CHANGED');
    const selected = selectTabs(tabs, scope, active?.id);
    const includeCurrent = active && payload?.includeCurrent === true;
    if (includeCurrent) {
      if (scope === 'left') selected.push(active);
      else selected.unshift(active);
    }
    const close = changes && planTabShelfClose(selected, pageForTab);
    const savedTabs = [];
    const pages = [];
    for (const tab of selected) {
      const page = pageForTab(tab);
      if (!page) continue;
      pages.push(page);
      savedTabs.push(tab);
    }
    const skipped = selected.length - pages.length;
    const pendingNotice = pendingNoticeFor(selected);
    if (!pages.length) {
      if (pendingNotice) throw error(pendingNotice, 'E_TAB_SHELF_PENDING');
      const side = scope === 'left' ? '左侧' : '右侧';
      const range = scope === 'window' ? '当前窗口' : '当前标签页' + (includeCurrent ? '及其' : '') + side;
      throw error(range + '没有可收纳的网页。', 'E_TAB_SHELF_EMPTY');
    }
    const id = crypto.randomUUID();
    const autoName = automaticFolderName(savedTabs);
    if (close?.closable.length) {
      const previous = await readCloseReceipt();
      if (unresolvedClose(previous, state)) {
        throw error('上次关页结果尚未确认。请核对标签页后重新读取。', 'E_OUTCOME_UNKNOWN');
      }
      const {batches, closeReceipt} = await runClose(state, {...close, scope, id, changes, pages, autoName, skipped}, previous,
        {windowId, packageHash, openBlank: close.closable.length === tabs.length});
      return {batches, batchId: closeReceipt.saved > 0 ? id : null, saved: closeReceipt.saved, skipped, closeReceipt,
        pendingNotice: closeReceipt.unknown ? null : pendingNotice};
    }
    const batches = await saveBatch(state, {scope, pages, id, autoName});
    return {batches, batchId: id, saved: pages.length, skipped, pendingNotice};
  }

  async function saveBatch(state, {scope, pages, id, autoName}) {
    const batch = {id, at: now(), scope, pages, ...(autoName ? {autoName} : {})};
    if (new TextEncoder().encode(JSON.stringify(batch)).length > maxBatchBytes) {
      throw error('本次收纳的链接过多，请缩小标签页范围。', 'E_TAB_SHELF_LIMIT');
    }
    const batches = [batch, ...state.archive.batches];
    if (batches.length > RECENT_LIMIT) {
      const oldestRecent = batches.findLastIndex(row => row !== batch && !Object.hasOwn(row, 'name'));
      if (oldestRecent < 0) throw error('目录已满，请先整理现有目录。', 'E_TAB_SHELF_LIMIT');
      batches.splice(oldestRecent, 1);
    }
    return writeFolders(state, batches, {menuError: null});
  }

  const readCloseReceipt = async () => (await api.storage.session.get(TAB_SHELF_CLOSE_RECEIPT))[TAB_SHELF_CLOSE_RECEIPT];
  const saveCloseReceipt = (next, prior) =>
    writeVerifiedStorageValue(api.storage.session, TAB_SHELF_CLOSE_RECEIPT, next, prior, '关页回执');
  const unresolvedClose = (receipt, state) => receipt?.epoch === state.epoch && receipt.unknown && !receipt.acknowledged;
  const permissionGranted = () => api.permissions.contains({permissions: ['contextMenus']});

  async function snapshotClose(windowId, anchor) {
    const changes = observeTabShelfChanges(api);
    try {
      const tabs = await snapshotTabShelfTabs(api, {windowId, anchor});
      if (!tabs || changes.changed.has(anchor.id)) {
        throw error('右键对应的窗口或标签页已变化。', 'E_TAB_CHANGED');
      }
      return {...planTabShelfClose(tabs, pageForTab), pendingNotice: pendingNoticeFor(tabs),
        scope: 'window', id: crypto.randomUUID(), changes};
    } catch (cause) {
      changes.dispose();
      throw cause;
    }
  }

  async function routeToWorkWindow({windowId, tabId}) {
    let opening;
    try { opening = Promise.resolve(api.sidePanel.open({windowId})).then(() => true, () => false); }
    catch { opening = Promise.resolve(false); }
    const intent = createPanelToolIntent({windowId, tabId, toolId: TAB_SHELF_ID});
    const routed = await api.storage.session.set({[panelToolIntentKey(windowId)]: intent}).then(() => true, () => false);
    return await opening && routed;
  }

  async function runClose(state, plan, previous, source) {
    const fromMenu = source.menuRevision !== undefined;
    const openBlank = source.openBlank;
    const permissionCurrent = () => !fromMenu || source.menuRevision === menuPermissionRevision;
    const assertAuthority = async () => {
      const current = await readState();
      if (!current.tool || current.epoch !== state.epoch ||
          await sidebarToolPackageHash(current.tool) !== source.packageHash ||
          (current.archive.autoCloseAfterCollect === false) !== (state.archive.autoCloseAfterCollect === false) ||
          (fromMenu && (!current.menuEnabled || !await permissionGranted() || !permissionCurrent()))) {
        throw error('TabDepot 安装状态或收纳权限已失效。', 'E_TOOL_CHANGED');
      }
    };
    let batches = state.archive.batches;
    let receipt = previous;
    const checkpoint = async next => {
      try { await saveCloseReceipt(next, receipt); }
      catch (cause) {
        if (receipt?.id === plan.id) throw error('关页回执未能更新，请先核对浏览器和「最近收纳」。', 'E_OUTCOME_UNKNOWN');
        throw cause;
      }
      receipt = next;
    };
    const finish = async (reason = null, unknown = false, patch = {}) => {
      const saved = patch.saved ?? receipt.saved;
      const pendingNotice = !unknown && (saved > 0 || !plan.pages.length) ? plan.pendingNotice : null;
      await checkpoint({...receipt, ...patch, reason, unknown, status: 'complete', finishedAt: now(),
        ...(pendingNotice ? {pendingNotice} : {})});
      return {batches, closeReceipt: receipt};
    };
    await assertAuthority();
    await checkpoint({id: plan.id, epoch: state.epoch, scope: plan.scope, sourceWindowId: source.windowId,
      ...(fromMenu ? {anchorId: source.anchorId} : {}), batchId: plan.pages.length ? plan.id : null,
      saved: plan.pages.length ? null : 0, closed: 0, retained: plan.total, skipped: plan.skipped,
      status: 'pending', unknown: true, reason: '收纳写入结果待核对。', panelFallback: true});
    if (!plan.pages.length) return finish(plan.pendingNotice ? null : '这个范围内没有可收纳的 HTTP(S) 网页。');
    try {
      await assertAuthority();
      batches = await saveBatch(state, plan);
    }
    catch (cause) {
      const unknown = cause.code === 'E_OUTCOME_UNKNOWN';
      const result = await finish(cause.code ? cause.message : '无法核实本次收纳写入。', unknown || !cause.code,
        unknown || !cause.code ? {} : {saved: 0, batchId: null});
      if (!fromMenu && cause.code && !unknown) throw cause;
      return result;
    }
    if (state.archive.autoCloseAfterCollect === false) return finish(null, false, {saved: plan.pages.length});
    await checkpoint({...receipt, saved: plan.pages.length, reason: openBlank ? '空白标签页及关页结果待核对。' : '关页结果待核对。'});

    const remaining = [];
    try {
      for (const original of plan.closable) {
        if (await originalTabIsCurrent(api, original, plan.changes)) remaining.push(original);
      }
      if (!remaining.length) return finish('没有可关闭的原标签页。');
      await assertAuthority();
    } catch (cause) {
      return finish(cause.code === 'E_TOOL_CHANGED' ? cause.message : '无法核对原标签页，已停止关闭。');
    }

    let work;
    let panelFallback = true;
    let workTabVersion;
    if (openBlank) {
      try {
        work = await createTabShelfBlankTab(api, source.windowId, async () => {
          await assertAuthority();
          if (remaining.every(tab => plan.changes.changed.has(tab.id) || plan.changes.removedWindows.has(tab.windowId))) {
            throw error('没有可关闭的原标签页。', 'E_TAB_CHANGED');
          }
        });
      } catch (cause) {
        if (['E_TOOL_CHANGED', 'E_TAB_CHANGED'].includes(cause.code)) return finish(cause.message);
        return finish('Chrome 未确认空白标签页是否创建。请核对浏览器窗口和标签页。', true);
      }
      if (!work) return finish('Chrome 未返回可用的空白标签页。请核对浏览器窗口和标签页。', true);
      workTabVersion = plan.changes.changed.get(work.tabId);

      // Chrome may drop the gesture after tab creation. The same
      // receipt and batch are available through a manual open.
      await checkpoint({...receipt, workWindowId: work.windowId, panelFallback: true, reason: '原标签页关闭结果待核对。'});
      if (fromMenu) {
        try { await assertAuthority(); }
        catch { return finish('TabDepot 安装状态或右键权限已失效，已停止关闭。'); }
        panelFallback = !await routeToWorkWindow(work);
      }
    }
    const stop = (reason, unknown = false) => finish(reason, unknown, {panelFallback});
    for (const original of remaining) {
      try {
        await assertAuthority();
        if (work && !await workTabIsCurrent(api, work, plan.changes)) return stop('空白标签页已不可用，已停止继续关闭。');
        if (!await originalTabIsCurrent(api, original, plan.changes)) continue;
        if (!permissionCurrent()) return stop('Chrome 右键菜单权限已失效，已停止继续关闭。');
        if (work && (plan.changes.removedWindows.has(work.windowId) || plan.changes.changed.get(work.tabId) !== workTabVersion)) {
          return stop('空白标签页已变化，已停止继续关闭。');
        }
      } catch (cause) {
        return stop(cause.code === 'E_TOOL_CHANGED' ? cause.message : '无法核对窗口或标签页，已停止继续关闭。');
      }
      try {
        if (!await removeTabShelfTab(api, original.id)) return stop('Chrome 未确认标签页已关闭，已停止继续关闭。', true);
      } catch {
        return stop('Chrome 未确认标签页关闭结果，已停止继续关闭。', true);
      }
      await checkpoint({...receipt, panelFallback, closed: receipt.closed + 1, retained: receipt.retained - 1});
    }
    return stop(receipt.closed < plan.closable.length ? '部分原标签页已发生变化，已保留。' : null);
  }

  async function closeFromMenu(tab) {
    if (menuPending) return;
    menuPending = true;
    const menuRevision = menuPermissionRevision;
    try {
      return await locked(async () => {
        const state = await readState();
        if (!state.menuEnabled || !await permissionGranted() || menuRevision !== menuPermissionRevision) return;
        const previous = await readCloseReceipt();
        if (unresolvedClose(previous, state) || previous?.epoch === state.epoch && previous.anchorId === tab.id &&
            previous.sourceWindowId === tab.windowId && now() - previous.finishedAt < 1000) return;
        const plan = await snapshotClose(tab.windowId, tab);
        try {
          return await runClose(state, plan, previous, {windowId: tab.windowId, anchorId: tab.id, menuRevision,
            openBlank: state.archive.autoCloseAfterCollect !== false && state.archive.openBlankAfterMenu !== false,
            packageHash: await sidebarToolPackageHash(state.tool)});
        } finally { plan.changes.dispose(); }
      });
    } finally { menuPending = false; }
  }

  async function restore(state, windowId, payload, consume = false) {
    const {batchId, pageIndex} = payload;
    const batch = consume ? folderForEdit(state, payload) : state.archive.batches.find(row => row.id === batchId);
    if (!batch?.pages.length || (pageIndex !== undefined && (consume || !Number.isInteger(pageIndex) || !batch.pages[pageIndex]))) {
      throw error('这条收纳记录已变化，请重新读取。', 'E_TAB_CHANGED');
    }
    await normalWindow(windowId);
    const pages = pageIndex === undefined ? batch.pages : [batch.pages[pageIndex]];
    const session = api.storage.session;
    const windowKey = restoreReceiptKey(windowId);
    const key = consume ? TAB_SHELF_FOLDER_OPEN_RECEIPT : windowKey;
    const records = await session.get([windowKey, TAB_SHELF_FOLDER_OPEN_RECEIPT]);
    const blocked = [records[windowKey], records[TAB_SHELF_FOLDER_OPEN_RECEIPT]].find(row => row?.epoch === state.epoch);
    if (blocked) {
      return {opened: blocked.opened, total: blocked.total, unknown: true, receiptId: blocked.id};
    }
    let receipt = {epoch: state.epoch, id: crypto.randomUUID(), opened: 0, total: pages.length};
    const save = (next, prior) => writeVerifiedStorageValue(session, key, next, prior, '恢复回执');
    await save(receipt, records[key]);
    const interrupted = (opened = receipt.opened) => ({opened, total: pages.length, unknown: true, receiptId: receipt.id});
    for (const {url} of pages) {
      try {
        const tab = await api.tabs.create({windowId, url, active: false});
        if (tab?.windowId !== windowId || !Number.isInteger(tab.id)) throw Error('missing tab receipt');
      } catch {
        return interrupted();
      }
      const opened = receipt.opened + 1;
      const next = !consume && opened === pages.length ? null : {...receipt, opened};
      try {
        await save(next, receipt);
      } catch (cause) {
        // Report the same verified checkpoint that a reopened view will read.
        if (cause.code !== 'E_OUTCOME_UNKNOWN') return interrupted();
        const observed = await session.get(key).then(values => values[key], () => undefined);
        if (next === null && observed === null) return {opened, total: pages.length, unknown: false};
        return interrupted(observed?.id === receipt.id ? observed.opened : null);
      }
      receipt = next;
    }
    if (consume) {
      let batches;
      try {
        batches = await writeFolders(state, state.archive.batches.filter(row => row !== batch));
        await save(null, receipt);
      } catch {
        return interrupted(receipt.opened);
      }
      return {opened: pages.length, total: pages.length, unknown: false, batches};
    }
    return {opened: pages.length, total: pages.length, unknown: false};
  }

  async function syncMenu() {
    const {registration} = await locked(async () => {
      try { return {registration: menu.sync((await readState()).menuEnabled)}; }
      catch (cause) { void menu.sync(false); throw cause; }
    });
    return registration;
  }

  async function dispatch(message, sender) {
    await senderWindow(sender, message.hostWindowId);
    const authorized = work => locked(async () => {
      const state = await readState();
      if (!state.tool || !state.epoch || state.epoch !== message.epoch ||
          await sidebarToolPackageHash(state.tool) !== message.packageHash) {
        throw error('安装状态已变化，请重新打开 TabDepot。', 'E_TOOL_CHANGED');
      }
      return work(state, await senderWindow(sender, message.hostWindowId));
    });
    if (message.operation === 'menuStatus') {
      const {menuEnabled, registration} = await authorized(state => ({menuEnabled: state.menuEnabled,
        registration: menu.sync(state.menuEnabled)}));
      return {menuEnabled, menuStatus: await registration};
    }
    if (message.operation === 'menu') {
      const enabled = message.payload?.enabled;
      if (typeof enabled !== 'boolean') throw error('请选择启用或停用右键菜单。');
      return locked(async () => {
        const {registration} = await authorized(async state => {
          const menuEpoch = enabled ? state.epoch : null;
          if (state.archive.menuEpoch !== menuEpoch) {
            try {
              await writeVerifiedLocalValue(api, TAB_SHELF_STORE, {...state.archive, menuEpoch}, state.raw, '右键菜单设置');
            } catch (cause) {
              void menu.sync(cause.code !== 'E_OUTCOME_UNKNOWN' && state.menuEnabled);
              throw cause;
            }
          }
          return {registration: menu.sync(enabled)};
        });
        return {menuEnabled: enabled, menuStatus: await registration};
      }, toolLock + ':menu');
    }
    return authorized(async (state, windowId) => {
      switch (message.operation) {
        case 'read': {
          const key = menuFeedbackKey(windowId);
          const session = api.storage.session;
          const feedback = (await session.get(key))[key];
          const receiptKeys = [restoreReceiptKey(windowId), TAB_SHELF_FOLDER_OPEN_RECEIPT];
          const restoreRecords = await session.get(receiptKeys);
          const restoreReceipts = [];
          for (const receiptKey of receiptKeys) {
            const receipt = restoreRecords[receiptKey];
            if (receipt?.epoch !== state.epoch) continue;
            if (receipt.id === message.payload?.acknowledgeRestore) {
              await writeVerifiedStorageValue(session, receiptKey, null, receipt, '恢复回执');
            } else restoreReceipts.push(receipt);
          }
          let closeReceipt = await readCloseReceipt();
          if (closeReceipt?.epoch !== state.epoch) closeReceipt = null;
          if (unresolvedClose(closeReceipt, state) && closeReceipt.id === message.payload?.acknowledgeClose) {
            const acknowledged = {...closeReceipt, acknowledged: true, status: 'complete'};
            await saveCloseReceipt(acknowledged, closeReceipt);
            closeReceipt = acknowledged;
          }
          if (closeReceipt?.pendingNotice && closeReceipt.sourceWindowId !== windowId) {
            const {pendingNotice, ...receipt} = closeReceipt;
            closeReceipt = receipt;
          }
          return {batches: state.archive.batches,
            menuError: feedback?.epoch === state.epoch ? feedback.message : state.archive.menuError ?? null,
            menuEnabled: state.menuEnabled, openBlankAfterMenu: state.archive.openBlankAfterMenu ?? true,
            autoCloseAfterCollect: state.archive.autoCloseAfterCollect ?? true,
            restoreReceipt: restoreReceipts[0] ?? null, closeReceipt};
        }
        case 'setOpenBlankAfterMenu': {
          const openBlankAfterMenu = message.payload?.enabled;
          if (typeof openBlankAfterMenu !== 'boolean') throw error('请选择是否在右键收纳后打开空白标签页。');
          if (openBlankAfterMenu !== (state.archive.openBlankAfterMenu ?? true)) {
            await writeVerifiedLocalValue(api, TAB_SHELF_STORE, {...state.archive, openBlankAfterMenu}, state.raw, '收纳设置');
          }
          return {openBlankAfterMenu};
        }
        case 'setAutoCloseAfterCollect': {
          const autoCloseAfterCollect = message.payload?.enabled;
          if (typeof autoCloseAfterCollect !== 'boolean') throw error('请选择是否在收纳后自动关闭标签页。');
          if (autoCloseAfterCollect !== (state.archive.autoCloseAfterCollect ?? true)) {
            await writeVerifiedLocalValue(api, TAB_SHELF_STORE, {...state.archive, autoCloseAfterCollect}, state.raw, '收纳设置');
          }
          return {autoCloseAfterCollect};
        }
        case 'collect': return collect(state, windowId, message.payload, message.packageHash);
        case 'renameFolder':
        case 'deleteFolder': return changeFolder(state, message.payload ?? {}, message.operation);
        case 'openFolder': return restore(state, windowId, message.payload ?? {}, true);
        case 'restore': return restore(state, windowId, message.payload ?? {});
        default: throw error('未知 TabDepot 操作。');
      }
    });
  }

  return {dispatch, syncMenu, invalidateMenuPermission() { menuPermissionRevision++; }, onMenuClicked: menu.onClicked};
}

export function installTabShelfService({api, ...options}) {
  const service = createTabShelfService({api, ...options});
  const report = cause => console.warn('TabDepot', cause?.code ?? 'E_TAB_SHELF');
  const sync = () => { void service.syncMenu().catch(report); };
  api.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.protocol !== TAB_SHELF_PROTOCOL) return false;
    void service.dispatch(message, sender).then(data => reply({ok: true, data}), cause => reply({ok: false,
      error: {code: cause.code ?? 'E_TAB_SHELF', message: cause.code ? cause.message : '浏览器操作失败，请核对当前状态。'}}));
    return true;
  });
  const click = (info, tab) => {
    void service.onMenuClicked(info, tab)?.catch(report);
  };
  const registerClick = () => {
    const event = api.contextMenus?.onClicked;
    if (event && !event.hasListener(click)) event.addListener(click);
  };
  registerClick();
  api.permissions.onAdded.addListener(({permissions}) => {
    if (!permissions?.includes('contextMenus')) return;
    registerClick();
    sync();
  });
  api.permissions.onRemoved.addListener(({permissions}) => {
    if (!permissions?.includes('contextMenus')) return;
    service.invalidateMenuPermission();
    sync();
  });
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !keys.slice(0, 3).some(key => Object.hasOwn(changes, key))) return;
    sync();
  });
  api.windows.onRemoved.addListener(windowId => {
    void api.storage.session.remove([menuFeedbackKey(windowId), restoreReceiptKey(windowId)]).catch(report);
  });
  sync();
}
