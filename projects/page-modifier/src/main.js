import {LIMITS, PAGE_STATUS_OPERATION, STORAGE_KEY, normalizeConfig, normalizeHostname, previewRule, validateRule} from './rules.js';

const POLL_MS = 2500;
const FIELDS = {
  name: 'name', matchType: 'match-type', find: 'find', replace: 'replace',
  caseSensitive: 'case-sensitive', scope: 'scope', hostname: 'hostname',
};
const fieldKeys = Object.keys(FIELDS);
const snapshotText = JSON.stringify;
const encoder = new TextEncoder();
const ruleName = rule => rule.name.trim() || rule.find;
const sameRule = (a, b) => snapshotText(a) === snapshotText(b);
const validEtag = etag => typeof etag === 'string' && etag.length > 0;
const withOrder = rules => rules.map((rule, order) => ({...rule, order}));
const enabledLabel = enabled => enabled ? '启用' : '暂停';
const describeRule = rule => rule ? [
  '名称：' + (rule.name || '（无）'), '查找：' + rule.find, '替换：' + (rule.replace || '（删除匹配）'),
  '匹配：' + (rule.matchType === 'regex' ? '正则表达式' : '普通文字') + ' · ' + (rule.caseSensitive ? '区分大小写' : '不区分大小写'),
  '范围：' + (rule.scope === 'all' ? '全部网站' : rule.hostname), '规则：' + enabledLabel(rule.enabled),
].join('\n') : '（无此规则）';
const makeId = crypto => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  byte => byte.toString(16).padStart(2, '0')).join('');

function compareSave({before, value, draft}, current) {
  const section = (name, stored, attempted) => name + '\n当前已保存：' + stored + '\n上次尝试：' + attempted;
  const sections = [];
  if (before.enabled !== value.enabled) sections.push(section('全局设置', enabledLabel(current.enabled), enabledLabel(value.enabled)));
  const hosts = new Set([...before.pausedHosts, ...value.pausedHosts]);
  for (const host of hosts) {
    const paused = value.pausedHosts.includes(host);
    if (before.pausedHosts.includes(host) !== paused)
      sections.push(section(host, enabledLabel(!current.pausedHosts.includes(host)), enabledLabel(!paused)));
  }
  const byId = list => new Map(list.map(rule => [rule.id, rule]));
  const earlier = byId(before.rules), attempted = byId(value.rules), stored = byId(current.rules);
  for (const id of new Set([...earlier.keys(), ...attempted.keys()])) {
    const old = earlier.get(id), next = attempted.get(id);
    if (id === draft?.rule.id || !sameRule(old, next && {...next, order: old?.order}))
      sections.push(section('规则「' + ruleName(next || old) + '」', '\n' + describeRule(stored.get(id)), '\n' + describeRule(next)));
  }
  if (before.rules.length === value.rules.length && before.rules.some((rule, i) => rule.id !== value.rules[i].id)) {
    const label = rule => [rule.name, snapshotText(rule.find) + ' → ' + snapshotText(rule.replace),
      rule.matchType === 'regex' ? '正则表达式' : '普通文字', rule.caseSensitive ? '区分大小写' : '不区分大小写',
      rule.scope === 'all' ? '全部网站' : rule.hostname, enabledLabel(rule.enabled)].filter(Boolean).join(' · ');
    const idsByLabel = new Map();
    for (const rule of [...current.rules, ...value.rules]) {
      const key = label(rule);
      if (!idsByLabel.has(key)) idsByLabel.set(key, new Set());
      idsByLabel.get(key).add(rule.id);
    }
    const list = rules => rules.map((rule, i) => {
      const key = label(rule);
      return (i + 1) + '. ' + key + (idsByLabel.get(key).size > 1 ? ' · ID：' + rule.id : '');
    }).join('\n');
    sections.push(section('规则顺序', '\n' + list(current.rules), '\n' + list(value.rules)));
  }
  return sections.join('\n\n') || '上次尝试没有改变设置。';
}

export function mountPageModifier(tool, win = globalThis.window) {
  const root = tool?.root?.querySelector('.pm');
  if (!root || typeof tool.request !== 'function') throw new Error('E_PAGE_MODIFIER_TOOL_CONTEXT');
  const doc = root.ownerDocument;
  const pc = tool.surface === 'page';
  const $ = id => root.querySelector('#pm-' + id);
  const fields = Object.fromEntries(fieldKeys.map(key => [key, $(FIELDS[key])]));
  const attachment = new win.AbortController();
  const on = (target, event, fn) => target.addEventListener(event, fn, {signal: attachment.signal});
  let saved = null, draft = null, uncertain = null;
  let closed = false, busy = false, confirming = false, opening = false;
  let readRevision = 0, activeRead = 0, siteRevision = 0, sitePending = false;
  let pendingAdd = null;
  let pageGeneration = 0, checkingPage = false, pageWarning = '', pageEnabled = null;
  let activeHost = '', selectedHost = '', readError = '', actionError = '', notice = '', hostState = '';
  let formMessage = '', formInvalid = '', listKey, interval;
  const host = () => selectedHost || activeHost;
  const canWrite = () => !!saved && !closed && !busy && !confirming && !readError && !uncertain;
  const listWritable = () => canWrite() && !draft;
  const query = () => pc ? $('search').value.trim().toLowerCase() : '';
  const matchesQuery = (rule, term) => !term || [rule.name, rule.find, rule.replace, rule.hostname,
    rule.scope === 'all' ? '全部网站' : ''].some(value => value.toLowerCase().includes(term));
  const make = (tag, text, className) => {
    const element = doc.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const showMessage = (id, message) => {
    const element = $(id);
    if (element.textContent !== message) element.textContent = message;
    element.hidden = !message;
  };
  const report = message => {
    notice = message;
    try { void Promise.resolve(tool.ui?.notify?.({message, type: 'success'})).catch(() => {}); }
    catch { /* Visible status is kept. */ }
  };

  function readFields() {
    return Object.fromEntries(fieldKeys.map(key => [key, key === 'caseSensitive' ? fields[key].checked : fields[key].value]));
  }

  function fillFields(rule) {
    for (const key of fieldKeys) {
      if (key === 'caseSensitive') fields[key].checked = rule[key];
      else fields[key].value = rule[key];
    }
  }

  function editedFields() {
    if (!draft) return {};
    return Object.fromEntries(Object.entries(readFields()).filter(([key, value]) => value !== draft.initial[key]));
  }

  function publishState() {
    const dirty = !!draft && Object.keys(editedFields()).length > 0;
    const next = String(dirty) + ':' + String(busy || confirming);
    if (hostState === next) return;
    hostState = next;
    tool.setState?.({dirty, busy: busy || confirming});
  }

  function focusRule(id, action) {
    const row = Array.from($('rules').children).find(node => node.dataset.ruleId === id);
    const button = row?.querySelector('[data-action="' + action + '"]:not(:disabled)') ||
      row?.querySelector('[data-action="edit"]:not(:disabled)');
    (button || ($('add').disabled ? $('list-title') : $('add'))).focus();
  }

  function renderList(config) {
    const term = query();
    $('clear-search').hidden = !$('search').value;
    const disabled = !listWritable();
    const key = snapshotText([config?.rules ?? null, term, disabled]);
    if (listKey === key) return;
    listKey = key;
    const focused = root.querySelector(':focus');
    const focusedRow = focused?.closest('[data-rule-id]');
    const rules = config?.rules ?? [];
    const rows = [];
    for (const [index, rule] of rules.entries()) {
      if (!matchesQuery(rule, term)) continue;
      const row = make('li', undefined, 'pm-rule');
      row.dataset.ruleId = rule.id;
      const top = make('div', undefined, 'pm-rule-top');
      const title = make('h3', undefined, 'pm-rule-name');
      title.append(make('span', String(index + 1).padStart(2, '0'), 'pm-rank'), make('bdi', ruleName(rule)));
      const rowLabel = '第 ' + (index + 1) + ' 条规则 ' + ruleName(rule);
      const enabled = make('input');
      enabled.type = 'checkbox';
      enabled.setAttribute('role', 'switch');
      enabled.setAttribute('aria-label', '启用：' + rowLabel);
      enabled.checked = rule.enabled;
      enabled.disabled = disabled;
      enabled.dataset.action = 'toggle';
      top.append(title, enabled);
      const meta = make('p', [rule.matchType === 'regex' ? '正则表达式' : '普通文字',
        rule.scope === 'all' ? '全部网站' : rule.hostname, rule.enabled ? '已启用' : '已暂停'].join(' · '), 'od-field-help pm-rule-meta');
      const example = make('p', undefined, 'pm-rule-example');
      example.append(make('bdi', rule.find), ' → ', make('bdi', rule.replace || '（删除匹配）'));
      const actions = make('div', undefined, 'pm-actions pm-rule-actions');
      for (const [action, label, atEdge] of [['edit','编辑',false], ['up','上移',index === 0],
        ['down','下移',index === rules.length - 1], ['delete','删除',false]]) {
        const button = make('button', label, 'od-button od-button--secondary');
        button.type = 'button';
        button.dataset.action = action;
        button.disabled = disabled || atEdge || (!!term && (action === 'up' || action === 'down'));
        button.setAttribute('aria-label', label + '：' + rowLabel);
        actions.append(button);
      }
      row.append(top, meta, example, actions);
      rows.push(row);
    }
    $('rules').replaceChildren(...rows);
    $('count').textContent = config ? (term ? rows.length + ' / ' + rules.length : rules.length) + ' 条规则' : '';
    showMessage('search-help', term ? '清除搜索后可调整完整的执行顺序。' : '');
    showMessage('empty', !config || rows.length ? '' : term ? '没有找到匹配的规则。' : '还没有规则。添加一条规则即可开始替换网页文字。');
    if (focusedRow && !disabled) focusRule(focusedRow.dataset.ruleId, focused.dataset.action);
  }

  function render() {
    if (closed) return;
    const config = saved?.value;
    const site = host();
    const paused = !!site && config?.pausedHosts.includes(site);
    $('global-enabled').checked = !!config?.enabled;
    $('global-enabled').disabled = !listWritable();
    $('global-state').textContent = config ? '设置：' + enabledLabel(config.enabled) : (readError ? '设置不可用' : '正在读取设置…');
    $('site-enabled').checked = !!config && !!site && !paused;
    $('site-enabled').disabled = !listWritable() || !site || (!selectedHost && sitePending);
    $('site-label').textContent = selectedHost ? '在指定网站启用' : '在当前网站启用';
    $('host').textContent = !selectedHost && sitePending ? '正在检测当前网站…' : site ? site +
      (config ? ' · 设置：' + (paused ? '暂停' : config.enabled ? '启用' : '启用（全局已暂停）') : '') : '当前页面无法提供网站域名';
    $('site-reset').hidden = !selectedHost;
    $('add').disabled = !listWritable() || (!selectedHost && sitePending) || config.rules.length >= LIMITS.rules;
    $('open-page').disabled = opening;
    $('capacity').textContent = config ? '规则 ' + config.rules.length + '/' + LIMITS.rules + ' · 正则 ' +
      config.rules.filter(rule => rule.matchType === 'regex').length + '/' + LIMITS.regex + ' · 存储 ' +
      encoder.encode(snapshotText(config)).length.toLocaleString('zh-CN') + '/' + LIMITS.bytes.toLocaleString('zh-CN') +
      ' B · 暂停网站 ' + config.pausedHosts.length + '/' + LIMITS.sites : '';
    $('library').hidden = !!draft;
    $('editor').hidden = !draft;
    const feedback = $('write-feedback');
    const feedbackSlot = $(draft ? 'editor-feedback' : 'library-feedback');
    if (feedback.parentElement !== feedbackSlot) feedbackSlot.append(feedback);
    $('refresh').hidden = !(readError || uncertain);
    $('refresh').disabled = busy || !!activeRead;
    $('resume-writes').hidden = !uncertain?.checkedEtag;
    $('resume-writes').disabled = !!readError || !!activeRead || saved?.etag !== uncertain?.checkedEtag;
    showMessage('save-comparison', uncertain?.checkedEtag && uncertain.checkedEtag === saved?.etag
      ? compareSave(uncertain, config) : '');
    showMessage('read-error', readError);
    showMessage('action-error', actionError);
    showMessage('page-warning', pageWarning);
    showMessage('page-status', pageEnabled === false && !sitePending
      ? activeHost + '：当前网页没有正在执行的规则。' : '');
    showMessage('status', busy ? '正在保存设置…' : notice);
    renderList(config);
    if (draft) renderDraft();
    publishState();
  }

  function renderDraft() {
    const stale = saved?.etag !== draft.base.etag;
    const original = draft.rule;
    const current = saved?.value.rules.find(rule => rule.id === original.id);
    const deleted = stale && !draft.isNew && !current;
    $('conflict').hidden = !stale;
    if (stale) {
      $('conflict-message').textContent = deleted ? '这条规则已在另一窗口删除。你可复制草稿文字后取消。' :
        sameRule(current, original) || draft.isNew ? '其他窗口保存了设置。请读取该版本再继续，草稿会保留。' :
          '另一窗口修改了这条规则。请核对其当前值；合并会保留你编辑过的字段和对方的其他更改。';
      showMessage('conflict-rule', !current || sameRule(current, original) ? '' : describeRule(current));
    }
    $('rebase').hidden = deleted;
    $('rebase').disabled = !canWrite();
    showMessage('draft-status', stale ? '草稿已保留。核对最新设置后才能保存。' : '');
    $('review-conflict').hidden = !stale;
    $('save').disabled = !canWrite() || stale;
    $('cancel').disabled = busy || confirming;
    for (const field of [...Object.values(fields), $('example')]) field.disabled = busy || confirming;
    $('hostname-wrap').hidden = fields.scope.value !== 'hostname';
    $('regex-help').hidden = fields.matchType.value !== 'regex';
    for (const key of fieldKeys) {
      if (key === formInvalid) fields[key].setAttribute('aria-invalid', 'true');
      else fields[key].removeAttribute('aria-invalid');
    }
    const error = $('form-error');
    const errorHolder = fields[formInvalid]?.closest('.od-form-field') || $('form-errors');
    if (error.parentElement !== errorHolder) errorHolder.append(error);
    showMessage('form-error', formMessage);
  }

  function updateExample(validateEmpty = false) {
    const sample = $('example').value;
    let count = '尚未输入示例文字', result = '';
    let rule;
    formMessage = formInvalid = '';
    // Always check regexp syntax live, even before the site field is filled in.
    const input = readFields();
    if (input.find || validateEmpty) {
      try {
        rule = validateRule({...draft.rule, ...input, scope: 'all'});
        if (validateEmpty) rule = validateRule({...draft.rule, ...input});
      } catch (error) { formMessage = error.message; formInvalid = error.field; }
    }
    if (sample && rule && !formMessage) {
      try {
        const preview = previewRule(rule, sample);
        count = '匹配 ' + preview.count + ' 处';
        result = preview.text || '（结果为空）';
      } catch (error) { count = error.message; }
    } else if (sample) count = '请输入可用的查找内容后再测试';
    $('preview-count').textContent = count;
    showMessage('preview-result', result);
    renderDraft();
    publishState();
    return rule;
  }

  async function refreshStorage(verify = false) {
    if (closed || busy || activeRead) return;
    const revision = ++readRevision;
    activeRead = revision;
    if (readError || uncertain) render();
    try {
      const record = await tool.request('storage.get', {key: STORAGE_KEY, withEtag: true});
      if (closed || readRevision !== revision) return;
      if (!validEtag(record?.etag) || !Object.hasOwn(record, 'value')) throw new Error('E_PAGE_MODIFIER_ETAG');
      const value = normalizeConfig(record.value);
      saved = {value, etag: record.etag};
      readError = '';
      const attemptedRule = uncertain?.draft && uncertain.value.rules.find(rule => rule.id === uncertain.draft.rule.id);
      const storedRule = attemptedRule && value.rules.find(rule => rule.id === attemptedRule.id);
      const confirmedRule = storedRule && sameRule(storedRule, {...attemptedRule, order: storedRule.order});
      if (uncertain && (confirmedRule || snapshotText(value) === snapshotText(uncertain.value))) {
        const observed = uncertain;
        uncertain = null;
        actionError = '';
        if (observed.draft && draft === observed.draft && snapshotText(readFields()) === observed.fields) endDraft();
        report('已读回刚才保存的设置。');
      } else if (uncertain && (verify || uncertain.checkedEtag !== record.etag)) {
        uncertain.checkedEtag = verify ? record.etag : null;
        actionError = verify ? '已读取最新设置，无法确认上次保存是否生效。继续前请核对；不会重新发送上次操作。' :
          '暂时无法确认上次保存。请读取最新设置核对；本次操作不会自动重试。';
      }
    } catch (error) {
      if (closed || readRevision !== revision) return;
      readError = '无法读取设置，已保护现有规则。' + (error?.field ? ' ' + error.message : ' 请读取最新设置后再试。');
    } finally {
      if (activeRead === revision) {
        activeRead = 0;
        render();
      }
    }
  }

  async function readHost() {
    try {
      const info = await tool.request('currentPage.info', {});
      if (info?.status !== 'available') return '';
      const url = new URL(info.url);
      return ['http:', 'https:'].includes(url.protocol) ? normalizeHostname(url.hostname) : '';
    } catch { return ''; }
  }

  async function checkPage() {
    if (closed || !activeHost || checkingPage || sitePending) return;
    checkingPage = true;
    const generation = pageGeneration;
    let warning, enabled = null;
    try {
      const result = await tool.request('page.request', {operation: PAGE_STATUS_OPERATION});
      if (result?.state === 'overloaded')
        warning = '当前网页变动过多，已停止替换。部分文字可能仍显示替换结果；保存网页中的编辑后请刷新网页。';
      else if (result?.state === 'unavailable')
        warning = '当前网页无法读取规则，已停止替换。若提示持续出现，请保存网页中的编辑后刷新网页。';
      else if (result?.state === 'loading') warning = '当前网页正在读取规则，替换尚未开始。';
      else if (result?.state === 'disposed') warning = '当前网页的替换模块已停止。请检查 OpenDesk「扩展 → 网页功能」。';
      else if (result?.state === 'ready') {
        enabled = typeof result.enabled === 'boolean' ? result.enabled : null;
        warning = '';
      }
      else warning = '暂时无法确认当前网页的替换状态。已保存的规则可继续编辑。';
    } catch (error) {
      switch (error?.code) {
        case 'E_APP_PAGE_RELOAD_REQUIRED':
          warning = '当前网页需要刷新后才能应用规则。请先保存网页中的编辑。';
          break;
        case 'E_APP_PAGE_ACTIVATION_REQUIRED':
        case 'E_USER_SCRIPTS_UNAVAILABLE':
          warning = '网页替换尚未运行。请在 Chrome 中打开 OpenDesk Browser 的扩展详情并允许用户脚本，再到 OpenDesk「扩展 → 网页功能」检查。';
          break;
        case 'E_PERMISSION':
          warning = '网页替换尚未运行。请检查 Chrome 是否允许 OpenDesk Browser 访问此网站。';
          break;
        case 'E_PAGE_AUTHORIZATION':
        case 'E_APP_PAGE_OWNER':
          warning = '当前网页没有可用的替换模块。请检查 OpenDesk「扩展 → 网页功能」和 Chrome 网站访问权限。如果刚更新 Page Modifier，请保存网页中的编辑后刷新。';
          break;
        default:
          warning = '暂时无法确认当前网页的替换状态。已保存的规则可继续编辑。';
      }
    } finally {
      checkingPage = false;
      // A page-changed event can mean a title or SPA URL update. Keep the
      // last warning until a fresh status response for the current target.
      if (!closed && generation !== pageGeneration) void checkPage();
      else if (!closed && (warning !== pageWarning || enabled !== pageEnabled)) {
        pageWarning = warning;
        pageEnabled = enabled;
        render();
      }
    }
  }

  function setActiveHost(found) {
    if (activeHost !== found) {
      ++pageGeneration;
      pageWarning = '';
      pageEnabled = null;
    }
    activeHost = found;
  }

  async function refreshHost() {
    if (closed) return;
    const revision = ++siteRevision;
    const found = await readHost();
    if (closed || revision !== siteRevision) return;
    setActiveHost(found);
    sitePending = false;
    const add = pendingAdd;
    pendingAdd = null;
    if (add?.previousHost && !found && !selectedHost) actionError = '当前网站已不可用。请确认网页后再添加规则。';
    render();
    if (add && (found || selectedHost || !add.previousHost)) beginDraft();
    void checkPage();
  }

  function beginDraft(rule) {
    if (!listWritable() || (!rule && $('add').disabled)) return;
    const isNew = !rule;
    const created = rule || {id: makeId(win.crypto), name: '', find: '', replace: '', matchType: 'literal',
      caseSensitive: false, enabled: true, scope: 'hostname', hostname: host(), order: saved.value.rules.length};
    draft = {rule: created, base: saved, initial: Object.fromEntries(fieldKeys.map(key => [key, created[key]])), isNew};
    $('editor-title').textContent = isNew ? '添加规则' : '编辑规则';
    $('example').value = '';
    fillFields(created);
    actionError = '';
    notice = '';
    updateExample();
    render();
    fields.name.focus();
  }

  function endDraft() {
    const id = draft.rule.id;
    draft = null;
    render();
    focusRule(id, 'edit');
  }

  async function persist(base, change, message, afterSave, onSettled) {
    if (!canWrite()) return;
    if (saved.etag !== base.etag) {
      actionError = '另一窗口保存了设置。请核对当前版本后重新操作。';
      render();
      return;
    }
    const attemptedDraft = draft;
    const attemptedFields = attemptedDraft && snapshotText(readFields());
    let value, reread = false, writeIssued = false;
    busy = true;
    activeRead = 0;
    ++readRevision;
    actionError = '';
    notice = '';
    render();
    try {
      const next = await change(base.value);
      if (!next || closed) return;
      value = normalizeConfig(next);
      writeIssued = true;
      const receipt = await tool.request('storage.set', {key: STORAGE_KEY, value, ifMatch: base.etag});
      if (closed) return;
      if (receipt?.saved !== true || !validEtag(receipt.etag)) throw Object.assign(new Error(), {code: 'E_OUTCOME_UNKNOWN'});
      saved = {value, etag: receipt.etag};
      writeIssued = false;
      afterSave?.();
      report(message);
    } catch (error) {
      if (closed) return;
      if (error?.code === 'E_STORAGE_CONFLICT') {
        actionError = '另一窗口保存了设置，本次未写入。请核对最新设置后继续。';
        reread = true;
      } else if (writeIssued && !['E_TOOL_DATA_LIMIT', 'E_HOST_STORAGE_WRITE', 'E_HOST_STORAGE_QUOTA'].includes(error?.code)) {
        uncertain = {before: base.value, value, draft: attemptedDraft, fields: attemptedFields};
        actionError = '暂时无法确认上次保存。请读取最新设置核对；本次操作不会自动重试。';
      } else {
        actionError = error?.field || error?.code === 'E_TOOL_DATA_LIMIT' ? error.message : '保存失败。请核对设置后再试。';
      }
    } finally {
      busy = false;
      render();
      if (reread && !closed) await refreshStorage();
      if (!closed) onSettled?.();
    }
  }

  function localConfirm(options) {
    const dialog = $('confirm');
    if (closed || typeof dialog.showModal !== 'function') return Promise.resolve(false);
    $('confirm-title').textContent = options.title;
    $('confirm-message').textContent = options.message;
    $('confirm-action').textContent = options.confirmLabel;
    $('confirm-cancel').textContent = options.cancelLabel;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise(resolve => {
      const abort = () => {
        dialog.removeEventListener('close', finish);
        resolve(false);
      };
      const finish = () => {
        attachment.signal.removeEventListener('abort', abort);
        resolve(dialog.returnValue === 'confirm' && !closed);
      };
      dialog.addEventListener('close', finish, {once: true});
      attachment.signal.addEventListener('abort', abort, {once: true});
    });
  }

  on($('confirm-action'), 'click', () => { if ($('confirm').open) $('confirm').close('confirm'); });
  on($('confirm-cancel'), 'click', () => { if ($('confirm').open) $('confirm').close('cancel'); });

  async function confirmChoice(options) {
    if (closed || confirming || busy) return false;
    confirming = true;
    try {
      // Invoke in the original click handler for the Host's real gesture check.
      const answer = typeof tool.ui?.confirm === 'function' ? tool.ui.confirm(options, {signal: attachment.signal}) : null;
      render();
      return answer ? (await answer)?.action === 'confirm' && !closed : await localConfirm(options);
    } catch (error) {
      if (closed) return false;
      if (error?.code === 'E_UI_CONFIRM_UNAVAILABLE') return await localConfirm(options);
      actionError = '无法显示确认，操作未执行。';
      return false;
    } finally {
      confirming = false;
      render();
    }
  }

  async function deleteRule(rule, base) {
    const visible = base.value.rules.filter(item => matchesQuery(item, query()));
    const index = visible.findIndex(item => item.id === rule.id);
    const neighbor = visible[index + 1] || visible[index - 1];
    if (!await confirmChoice({title: '删除这条规则？', message: '规则「' + ruleName(rule) + '」将删除，网页会按剩余规则重新计算。',
      confirmLabel: '删除规则', cancelLabel: '保留规则', tone: 'danger'})) {
      if (!closed) focusRule(rule.id, 'delete');
      return;
    }
    await persist(base, value => ({...value, rules: value.rules.filter(item => item.id !== rule.id)}),
      '已删除规则。', undefined, () => focusRule(saved?.value.rules.some(item => item.id === rule.id) ? rule.id : neighbor?.id, 'delete'));
  }

  on($('rules'), 'click', event => {
    const control = event.target.closest('button[data-action]');
    const row = control?.closest('[data-rule-id]');
    if (!row || !listWritable()) return;
    const base = saved;
    const index = base.value.rules.findIndex(rule => rule.id === row.dataset.ruleId);
    const rule = base.value.rules[index];
    if (!rule) return;
    const action = control.dataset.action;
    if (action === 'edit') beginDraft(rule);
    else if (action === 'delete') void deleteRule(rule, base);
    else if (!query() && (action === 'up' || action === 'down')) {
      const dest = index + (action === 'up' ? -1 : 1);
      if (dest < 0 || dest >= base.value.rules.length) return;
      const rules = [...base.value.rules];
      [rules[index], rules[dest]] = [rules[dest], rules[index]];
      void persist(base, value => ({...value, rules: withOrder(rules)}), '已调整规则顺序。', undefined,
        () => focusRule(rule.id, action));
    }
  });
  on($('rules'), 'change', event => {
    const input = event.target;
    const row = input.closest('[data-rule-id]');
    if (!row || input.dataset.action !== 'toggle' || !listWritable()) return;
    const enabled = input.checked;
    void persist(saved, value => ({...value, rules: value.rules.map(rule => rule.id === row.dataset.ruleId ? {...rule, enabled} : rule)}),
      enabled ? '已启用规则。' : '已暂停规则。', undefined, () => focusRule(row.dataset.ruleId, 'toggle'));
  });
  on($('global-enabled'), 'change', () => {
    const enabled = $('global-enabled').checked;
    if (listWritable()) void persist(saved, value => ({...value, enabled}), enabled ? '已保存全局设置：启用替换。' : '已保存全局设置：暂停替换。',
      undefined, () => $('global-enabled').focus());
  });
  on($('site-enabled'), 'change', () => {
    const enabled = $('site-enabled').checked;
    const target = host();
    const explicit = !!selectedHost, revision = siteRevision;
    if (!listWritable() || !target || (!explicit && sitePending)) return;
    void persist(saved, async value => {
      if (!explicit) {
        const found = await readHost();
        if (closed) return null;
        if (revision !== siteRevision || found !== target) {
          actionError = '当前网站已变化或不可用。本次未保存，请核对网站后重新操作。';
          if (revision === siteRevision) {
            setActiveHost(found);
            void checkPage();
          }
          return null;
        }
      }
      if (closed || target !== host()) return null;
      const pausedHosts = new Set(value.pausedHosts);
      if (enabled) pausedHosts.delete(target);
      else pausedHosts.add(target);
      return {...value, pausedHosts: [...pausedHosts]};
    }, enabled ? '已保存此网站的设置：启用替换。' : '已保存此网站的设置：暂停替换。', undefined, () => $('site-enabled').focus());
  });
  // The installed iframe and offline preview intentionally lack allow-forms.
  function applySite() {
    if (!pc || busy) return;
    const value = normalizeHostname($('site-input').value.trim());
    showMessage('site-error', value ? '' : '请输入网站域名，不含协议、路径或端口。');
    if (!value) return;
    selectedHost = value;
    $('site-input').value = value;
    render();
  }
  on($('site-form'), 'submit', event => event.preventDefault());
  on($('site-apply'), 'click', applySite);
  on($('site-input'), 'keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || event.repeat ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    applySite();
  });
  on($('site-reset'), 'click', () => {
    if (busy) return;
    selectedHost = '';
    $('site-input').value = '';
    showMessage('site-error', '');
    render();
    $('site-input').focus();
    void refreshHost();
  });

  on($('add'), 'click', () => {
    if (!listWritable() || $('add').disabled) return;
    if (selectedHost) return beginDraft();
    pendingAdd = {previousHost: activeHost};
    sitePending = true;
    render();
    void refreshHost();
  });
  on($('search'), 'input', render);
  on($('clear-search'), 'click', () => { $('search').value = ''; render(); $('search').focus(); });
  for (const field of Object.values(fields)) on(field, 'input', () => { if (draft) updateExample(); });
  on($('example'), 'input', () => { if (draft) updateExample(); });
  on($('editor'), 'submit', event => event.preventDefault());
  on($('save'), 'click', () => {
    if (!draft || !canWrite() || saved.etag !== draft.base.etag) return;
    const rule = updateExample(true);
    if (!rule || formMessage) {
      fields[formInvalid]?.focus();
      return;
    }
    const {base, isNew} = draft;
    void persist(base, value => ({...value, rules: isNew ? withOrder([...value.rules, rule]) :
      value.rules.map(item => item.id === rule.id ? rule : item)}), '已保存规则。', endDraft, () => {
      if (!draft) focusRule(rule.id, 'edit');
      else if (!$('refresh').hidden) $('refresh').focus();
      else if (!$('review-conflict').hidden) $('review-conflict').focus();
      else if (!$('action-error').hidden) $('action-error').focus();
      else if (!$('save').disabled) $('save').focus();
    });
  });
  on($('rebase'), 'click', () => {
    if (!draft || !canWrite() || saved.etag === draft.base.etag) return;
    const latest = draft.isNew ? draft.rule : saved.value.rules.find(rule => rule.id === draft.rule.id);
    if (!latest) return;
    const edits = editedFields();
    draft = {...draft, rule: latest, base: saved, initial: Object.fromEntries(fieldKeys.map(key => [key, latest[key]]))};
    fillFields({...latest, ...edits});
    actionError = '';
    notice = '已合并最新设置。请核对草稿，再点击保存规则。';
    updateExample();
    render();
    fields.find.focus();
  });
  on($('cancel'), 'click', async () => {
    const target = draft;
    if (!target || busy || confirming) return;
    if (!Object.keys(editedFields()).length || await confirmChoice({title: '放弃未保存的草稿？',
      message: '已保存的规则不会改变。', confirmLabel: '放弃草稿', cancelLabel: '继续编辑', tone: 'danger'})) {
      if (target === draft && !closed) endDraft();
    }
    if (draft && !closed) $('cancel').focus();
  });
  on($('refresh'), 'click', () => { void refreshStorage(true); });
  on($('resume-writes'), 'click', () => {
    if (!uncertain?.checkedEtag || uncertain.checkedEtag !== saved?.etag || readError || activeRead) return;
    if (draft?.isNew && saved.value.rules.some(rule => rule.id === draft.rule.id)) draft.isNew = false;
    uncertain = null;
    actionError = '';
    notice = '已恢复编辑。请按最新设置重新确认操作。';
    render();
    if (!draft) $('global-enabled').focus();
    else if (!$('rebase').hidden && !$('rebase').disabled) $('rebase').focus();
    else ($('save').disabled ? $('cancel') : $('save')).focus();
  });
  on($('review-conflict'), 'click', () => $('conflict').focus());
  on($('open-page'), 'click', async () => {
    if (pc || opening || closed) return;
    opening = true;
    showMessage('nav-error', '');
    try {
      const opened = tool.openOwnPage({view: 'rules'});
      render();
      await opened;
    } catch (error) {
      if (closed) return;
      showMessage('nav-error', error?.code === 'E_OUTCOME_UNKNOWN' ?
        '无法确认管理页面是否打开；请先检查浏览器标签页。' : '暂时无法打开管理页面，请从扩展菜单打开。');
    } finally {
      opening = false;
      render();
    }
  });

  function sync() {
    if (doc.visibilityState === 'hidden') return;
    void refreshStorage();
    if (!busy) void refreshHost();
  }

  function dispose() {
    if (closed) return;
    closed = true;
    attachment.abort();
    win.clearInterval(interval);
    if ($('confirm').open) $('confirm').close();
  }

  root.dataset.surface = pc ? 'page' : 'sidebar';
  $('search-wrap').hidden = $('site-picker').hidden = !pc;
  $('open-page').hidden = pc;
  $('limits').textContent = '名称最多 ' + LIMITS.name + ' 字符，查找 ' + LIMITS.find + '，替换 ' + LIMITS.replace +
    '，示例 ' + LIMITS.text + '；预览结果最多 ' + LIMITS.output + ' 字符。';
  sitePending = true;
  on(tool.root, 'opendesk-page-changed', () => {
    ++pageGeneration;
    pageEnabled = null;
    sitePending = true;
    render();
    void refreshHost();
  });
  on(win, 'focus', sync);
  on(doc, 'visibilitychange', sync);
  on(win, 'pagehide', event => { if (!event.persisted) dispose(); });
  on(win, 'pageshow', event => { if (event.persisted) sync(); });
  interval = win.setInterval(sync, POLL_MS);
  render();
  const ready = Promise.all([refreshStorage(), refreshHost()]);
  return {ready, dispose};
}

if (globalThis.OpenDeskTool) mountPageModifier(globalThis.OpenDeskTool);
