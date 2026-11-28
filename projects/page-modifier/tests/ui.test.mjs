import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {setImmediate as settle} from 'node:timers/promises';
import {JSDOM} from 'jsdom';
import {mountPageModifier} from '../src/main.js';
import {LIMITS, emptyConfig} from '../src/rules.js';

const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const error = code => Object.assign(new Error(code), {code});
const etagOf = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const backend = (value = null) => ({value, writes: [], fault: '', readFault: false});
const rule = (id, extra) => ({id, name: id, find: 'Apple', replace: 'Google', matchType: 'literal',
  caseSensitive: false, enabled: true, scope: 'all', hostname: '', order: 0, ...extra});

async function launch(t, store, options = {}) {
  const dom = new JSDOM('<div id="tool-root">' + html + '</div>', {pretendToBeVisual: true});
  const {window: win} = dom;
  const doc = win.document, root = doc.querySelector('#tool-root');
  const $ = id => doc.querySelector('#pm-' + id);
  let url = Object.hasOwn(options, 'url') ? options.url : 'https://example.test/article';
  let hostRead;
  let nextPageRead;
  let page = {state: 'ready'};
  let confirmation = 'confirm';
  const notices = [], confirmations = [], nav = [], states = [];
  const tool = {
    root, surface: options.surface || 'sidebar',
    setState(state) { states.push(state); },
    openOwnPage(route) { nav.push(route); return Promise.resolve({opened: true}); },
    ui: {
      confirm(options) { confirmations.push(options); return Promise.resolve({action: confirmation}); },
      notify(options) { notices.push(options); },
    },
    async request(op, args) {
      if (op === 'currentPage.info') {
        assert.deepEqual(args, {});
        if (hostRead) await hostRead;
        return url ? {status: 'available', url} : {status: 'unavailable'};
      }
      if (op === 'page.request') {
        assert.deepEqual(args, {operation: 'rules.status'});
        const wait = nextPageRead;
        nextPageRead = null;
        if (wait) return wait;
        if (page instanceof Error) throw page;
        return page;
      }
      assert.equal(args.key, 'rules');
      if (op === 'storage.get') {
        assert.equal(args.withEtag, true);
        if (store.readFault) throw error('E_STORAGE');
        return {value: structuredClone(store.value), etag: etagOf(store.value)};
      }
      assert.equal(op, 'storage.set');
      store.writes.push(structuredClone(args));
      if (args.ifMatch !== etagOf(store.value)) throw error('E_STORAGE_CONFLICT');
      if (store.fault && store.fault !== 'commit-no-receipt') throw error(store.fault);
      store.value = structuredClone(args.value);
      if (store.fault === 'commit-no-receipt') throw error('E_OUTCOME_UNKNOWN');
      return {saved: true, etag: etagOf(store.value)};
    },
  };
  const controller = mountPageModifier(tool, win);
  const close = () => {controller.dispose(); win.close();};
  t.after(close);
  await controller.ready;
  function input(id, value) {
    const element = $(id);
    element.value = value;
    element.dispatchEvent(new win.Event('input', {bubbles: true}));
  }
  const row = (id, action) => Array.from($('rules').children).find(row => row.dataset.ruleId === id)
    ?.querySelector('[data-action="' + action + '"]');
  const click = async id => {$(id).click(); await settle();};
  const act = async (id, action) => {row(id, action).click(); await settle();};
  const enter = (id, options) => $(id).dispatchEvent(new win.KeyboardEvent('keydown', {
    key: 'Enter', bubbles: true, cancelable: true, ...options,
  }));
  const refresh = async () => {win.dispatchEvent(new win.Event('focus')); await settle();};
  return {$, root, doc, input, click, act, enter, refresh, nav, notices, confirmations, states, close,
    deferHostRead() {
      let resolve;
      hostRead = new Promise(done => { resolve = done; });
      return () => { hostRead = null; resolve(); };
    },
    answer(action) { confirmation = action; },
    setPageStatus(status) { page = status; },
    deferPageStatus() {
      let resolve;
      nextPageRead = new Promise(done => { resolve = done; });
      return resolve;
    },
    setUrl(next, emit = false) {
      url = next;
      if (emit) root.dispatchEvent(new win.Event('opendesk-page-changed'));
    },
  };
}

test('keeps the last live warning through same-document changes until authoritative recovery', async t => {
  const ui = await launch(t, backend());
  ui.setPageStatus({state: 'overloaded'});
  await ui.refresh();
  assert.equal(ui.$('page-warning').hidden, false);
  assert.match(ui.$('page-warning').textContent, /停止替换.*刷新网页/);
  ui.setPageStatus({state: 'ready'});
  ui.setUrl('https://example.test/reloaded', true);
  await settle();
  assert.equal(ui.$('page-warning').hidden, true);
  ui.setPageStatus(error('E_APP_PAGE_RELOAD_REQUIRED'));
  await ui.refresh();
  assert.match(ui.$('page-warning').textContent, /需要刷新/);
  assert.equal(ui.$('add').disabled, false, 'document recovery must not block saving configuration');
  const release = ui.deferPageStatus();
  await ui.refresh();
  ui.setUrl('https://example.test/spa-route', true);
  assert.match(ui.$('page-warning').textContent, /需要刷新/);
  await settle();
  release({state: 'ready'}); // Reply from the previous target generation.
  await settle();
  assert.match(ui.$('page-warning').textContent, /需要刷新/);
  ui.setPageStatus({state: 'ready'});
  await ui.refresh(); // A fresh status also works if no change event arrived.
  assert.equal(ui.$('page-warning').hidden, true);
});

test('distinguishes inactive script, permission loss and an unavailable document from saved enablement', async t => {
  const ui = await launch(t, backend(emptyConfig()));
  for (const [code, message] of [
    ['E_APP_PAGE_ACTIVATION_REQUIRED', /允许用户脚本/],
    ['E_PERMISSION', /访问此网站/],
    ['E_PAGE_AUTHORIZATION', /刚更新.*刷新/],
  ]) {
    ui.setPageStatus(error(code));
    await ui.refresh();
    assert.match(ui.$('page-warning').textContent, message);
    assert.match(ui.$('global-state').textContent, /^设置：启用$/);
    assert.equal(ui.$('global-enabled').checked, true);
  }
  for (const [state, message] of [
    ['loading', /正在读取规则.*尚未开始/], ['disposed', /替换模块已停止/],
    ['unexpected', /暂时无法确认/],
  ]) {
    ui.setPageStatus({state});
    await ui.refresh();
    assert.match(ui.$('page-warning').textContent, message);
    assert.match(ui.$('global-state').textContent, /^设置：启用$/);
  }
  ui.setPageStatus({state: 'ready'});
  await ui.refresh();
  assert.equal(ui.$('page-warning').hidden, true);
});

test('shows a live policy read failure separately from the saved setting and clears it on recovery', async t => {
  const store = backend(), ui = await launch(t, store);
  ui.setPageStatus({state: 'unavailable'});
  await ui.refresh();
  assert.match(ui.$('page-warning').textContent, /无法读取规则.*刷新网页/);
  await ui.click('global-enabled');
  assert.equal(store.value.enabled, false);
  assert.match(ui.notices.at(-1).message, /已保存全局设置/);
  assert.equal(ui.$('page-warning').hidden, false);
  ui.setPageStatus({state: 'ready'});
  await ui.refresh();
  assert.equal(ui.$('page-warning').hidden, true);
});

async function add(ui, {name, find, replace, all = false}) {
  await ui.click('add');
  ui.input('name', name);
  ui.input('find', find);
  ui.input('replace', replace);
  if (all) ui.input('scope', 'all');
  await ui.click('save');
}

const ids = ui => Array.from(ui.$('rules').children, row => row.dataset.ruleId);

test('side panel rule CRUD, order, all three switches, and reopen share one store with the PC page', async t => {
  const store = backend(), side = await launch(t, store);
  assert.match(side.$('empty').textContent, /还没有规则/);
  assert.equal(side.$('search-wrap').hidden, true);
  side.$('open-page').click();
  assert.deepEqual(side.nav, [{view: 'rules'}], 'navigation is called synchronously in the click stack');
  await side.click('add');
  assert.equal(side.$('match-type').value, 'literal');
  assert.equal(side.$('scope').value, 'hostname');
  assert.equal(side.$('hostname').value, 'example.test');
  side.input('name', 'First');
  side.input('find', 'Apple');
  side.input('replace', 'Google');
  await side.click('save');
  const first = store.value.rules[0].id;
  await add(side, {name: 'Second', find: 'Google', replace: 'OpenAI', all: true});
  const second = store.value.rules[1].id;
  assert.notEqual(first, second);
  assert.equal(store.value.rules[0].hostname, 'example.test');
  assert.equal(store.value.rules[1].scope, 'all');
  await side.act(second, 'up');
  assert.deepEqual(ids(side), [second, first]);
  await side.act(second, 'down');
  await side.act(second, 'toggle');
  assert.equal(store.value.rules[1].enabled, false);
  await side.click('global-enabled');
  await side.click('site-enabled');
  assert.equal(store.value.enabled, false);
  assert.deepEqual(store.value.pausedHosts, ['example.test']);
  await side.click('global-enabled');
  assert.equal(store.value.enabled, true);
  assert.deepEqual(store.value.pausedHosts, ['example.test']);
  await side.click('site-enabled');
  assert.deepEqual(store.value.pausedHosts, []);
  assert.ok(side.notices.some(notice => /保存规则/.test(notice.message)));
  side.close();

  const pc = await launch(t, store, {surface: 'page', url: null});
  assert.equal(pc.$('open-page').hidden, true);
  assert.equal(pc.$('search-wrap').hidden, false);
  assert.deepEqual(ids(pc), [first, second]);
  pc.input('search', 'openai');
  assert.deepEqual(ids(pc), [second]);
  assert.equal(pc.$('rules').querySelector('.pm-rank').textContent, '02');
  pc.input('search', 'not found');
  assert.match(pc.$('empty').textContent, /没有找到/);
  pc.input('search', '');
  await pc.act(second, 'edit');
  pc.input('replace', '');
  await pc.click('save');
  assert.equal(store.value.rules[1].replace, '');
  assert.equal(store.value.rules[1].id, second);
  pc.answer('cancel');
  await pc.act(second, 'delete');
  assert.equal(store.value.rules.length, 2);
  pc.answer('confirm');
  await pc.act(second, 'delete');
  assert.equal(pc.confirmations.at(-1).confirmLabel, '删除规则');
  assert.deepEqual(ids(pc), [first]);
  const reopened = await launch(t, store);
  assert.deepEqual(ids(reopened), [first]);
});

test('live regex validation and match preview use the shared engine; markup remains plain text', async t => {
  const store = backend(), ui = await launch(t, store);
  await ui.click('add');
  ui.input('name', '<img src=x onerror=alert(1)>');
  ui.input('match-type', 'regex');
  const find = ui.$('find');
  ui.input('find', '(');
  assert.equal(find.getAttribute('aria-invalid'), 'true');
  assert.ok(ui.$('form-error').textContent);
  await ui.click('save');
  assert.equal(store.writes.length, 0);
  ui.input('find', '(a+)+');
  assert.equal(find.getAttribute('aria-invalid'), 'true');
  ui.input('find', 'ticket-([0-9]{2})');
  assert.equal(find.hasAttribute('aria-invalid'), false);
  ui.input('replace', '<b>#$1</b>');
  ui.input('example', 'ticket-42 TICKET-61');
  assert.equal(ui.$('preview-count').textContent, '匹配 2 处');
  assert.equal(ui.$('preview-result').textContent, '<b>#42</b> <b>#61</b>');
  assert.equal(ui.$('preview-result').children.length, 0);
  ui.$('case-sensitive').click();
  assert.equal(ui.$('preview-count').textContent, '匹配 1 处');
  ui.input('example', 'x'.repeat(LIMITS.text + 1));
  assert.match(ui.$('preview-count').textContent, /2048/);
  await ui.click('save');
  assert.equal(store.value.rules[0].caseSensitive, true);
  assert.match(ui.$('rules').textContent, /<img/);
  assert.equal(ui.$('rules').querySelector('img, b'), null);
});

test('save and site buttons work when form submission is blocked', async t => {
  const store = backend(), ui = await launch(t, store, {surface: 'page', url: null});
  let submits = 0;
  ui.doc.addEventListener('submit', event => {
    submits++;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture: true});
  ui.input('site-input', 'example.test');
  assert.equal(ui.enter('site-input', {isComposing: true}), true);
  assert.equal(ui.$('site-enabled').disabled, true);
  await ui.click('site-apply');
  assert.match(ui.$('host').textContent, /^example\.test/);
  ui.input('site-input', 'other.test');
  assert.equal(ui.enter('site-input'), false, 'Enter applies the single-line site field');
  assert.match(ui.$('host').textContent, /^other\.test/);
  await ui.click('add');
  assert.equal(ui.$('hostname').value, 'other.test');
  ui.input('find', 'Apple');
  assert.equal(ui.enter('find'), true, 'a multiline field keeps its ordinary Enter behavior');
  assert.equal(store.writes.length, 0);
  await ui.click('save');
  assert.equal(ui.$('editor').hidden, true);
  assert.equal(store.value.rules[0].find, 'Apple');
  assert.equal(store.value.rules[0].hostname, 'other.test');
  assert.equal(submits, 0);
});

test('confirmed cancellation discards a draft; validation and known failed save preserve it', async t => {
  const store = backend(), ui = await launch(t, store);
  await ui.click('add');
  ui.input('find', '');
  await ui.click('save');
  assert.equal(ui.$('find').getAttribute('aria-invalid'), 'true');
  ui.input('find', 'x'.repeat(LIMITS.find + 1));
  assert.match(ui.$('form-error').textContent, /160/);
  ui.input('find', 'Apple');
  ui.input('replace', '$1');
  assert.deepEqual(ui.states.at(-1), {dirty: true, busy: false});
  ui.answer('cancel');
  await ui.click('cancel');
  assert.equal(ui.confirmations.at(-1).confirmLabel, '放弃草稿');
  assert.equal(ui.$('replace').value, '$1');
  store.fault = 'E_HOST_STORAGE_WRITE';
  await ui.click('save');
  assert.match(ui.$('action-error').textContent, /保存失败/);
  assert.equal(ui.$('editor').hidden, false);
  assert.equal(ui.$('replace').value, '$1');
  assert.deepEqual(ui.states.at(-1), {dirty: true, busy: false});
  assert.equal(ui.notices.length, 0);
  ui.answer('confirm');
  await ui.click('cancel');
  assert.equal(ui.$('editor').hidden, true);
  assert.deepEqual(ui.states.at(-1), {dirty: false, busy: false});
  assert.equal(store.value, null);
});

test('rule count, regex count, and UTF-8 storage limits are visible and enforced before writing', async t => {
  const full = backend({...emptyConfig(), rules: Array.from({length: LIMITS.rules},
    (_, order) => rule('full-' + order, {order}))});
  const fullUi = await launch(t, full);
  assert.equal(fullUi.$('add').disabled, true);
  assert.match(fullUi.$('capacity').textContent, /规则 20\/20/);

  const regex = backend({...emptyConfig(), rules: Array.from({length: LIMITS.regex},
    (_, order) => rule('regex-' + order, {order, matchType: 'regex'}))});
  const regexUi = await launch(t, regex);
  assert.match(regexUi.$('capacity').textContent, /正则 8\/8/);
  await regexUi.click('add');
  regexUi.input('match-type', 'regex');
  regexUi.input('find', 'Apple');
  await regexUi.click('save');
  assert.equal(regex.writes.length, 0);
  assert.match(regexUi.$('action-error').textContent, /最多保存 8 条正则/);

  const text = '中'.repeat(LIMITS.replace);
  const large = backend({...emptyConfig(), rules: Array.from({length: 7}, (_, order) =>
    rule('large-' + order, {order, name: '名'.repeat(50), replace: text}))});
  const largeUi = await launch(t, large);
  assert.match(largeUi.$('capacity').textContent, /存储 .*8,192 B/);
  await add(largeUi, {name: '名'.repeat(50), find: '中'.repeat(LIMITS.find), replace: text});
  assert.equal(large.writes.length, 0);
  assert.match(largeUi.$('action-error').textContent, /存储上限/);
  assert.equal(largeUi.$('replace').value, text);
});

test('stale CAS preserves a draft and requires explicit rebase, preserving the other edit', async t => {
  const store = backend({...emptyConfig(), rules: [rule('one')]}), side = await launch(t, store);
  const pc = await launch(t, store, {surface: 'page'});
  await side.act('one', 'edit');
  side.input('replace', 'OpenAI');
  await pc.act('one', 'edit');
  pc.input('name', 'Changed on desktop');
  await pc.click('save');
  await side.click('save');
  assert.equal(store.writes.length, 2);
  assert.notEqual(store.writes.at(-1).ifMatch, etagOf(store.value));
  assert.equal(store.value.rules[0].replace, 'Google');
  assert.equal(side.$('conflict').hidden, false);
  assert.match(side.$('conflict-rule').textContent, /Changed on desktop/);
  assert.equal(side.$('save').disabled, true);
  assert.equal(side.$('replace').value, 'OpenAI');
  await side.click('rebase');
  assert.equal(store.writes.length, 2, 'merging does not write');
  assert.equal(side.$('name').value, 'Changed on desktop');
  assert.equal(side.$('replace').value, 'OpenAI');
  await side.click('save');
  await pc.refresh();
  assert.match(pc.$('rules').textContent, /Changed on desktop.*OpenAI/s);
  assert.equal(store.value.rules[0].id, 'one');
});

test('refreshing during edit never revives a concurrently deleted rule', async t => {
  const store = backend({...emptyConfig(), rules: [rule('one')]}), side = await launch(t, store);
  const pc = await launch(t, store, {surface: 'page'});
  await side.act('one', 'edit');
  side.input('replace', 'Keep this draft');
  await pc.act('one', 'delete');
  await side.refresh();
  assert.match(side.$('conflict-message').textContent, /已在另一窗口删除/);
  assert.equal(side.$('rebase').hidden, true);
  assert.equal(side.$('save').disabled, true);
  assert.equal(side.$('replace').value, 'Keep this draft');
  assert.equal(store.writes.length, 1);
  assert.deepEqual(store.value.rules, []);
});

test('unknown write result waits for matching readback and never replays', async t => {
  const store = backend(), ui = await launch(t, store);
  store.fault = 'E_OUTCOME_UNKNOWN';
  await add(ui, {name: 'First', find: 'Apple', replace: 'Google'});
  assert.equal(ui.$('editor').hidden, false);
  assert.equal(ui.$('save').disabled, true);
  assert.match(ui.$('action-error').textContent, /不会自动重试/);
  await ui.click('refresh');
  assert.equal(store.writes.length, 1);
  assert.equal(ui.$('save').disabled, true);
  assert.equal(ui.notices.length, 0);
  store.value = structuredClone(store.writes[0].value);
  await ui.click('refresh');
  assert.equal(store.writes.length, 1);
  assert.equal(ui.$('editor').hidden, true);
  assert.match(ui.$('rules').textContent, /First/);
  assert.match(ui.notices[0].message, /读回/);
});

test('unconfirmed writes can be reviewed without replay or locking out a new save', async t => {
  const store = backend(), ui = await launch(t, store);
  store.fault = 'E_OUTCOME_UNKNOWN';
  await add(ui, {name: 'Recover draft', find: 'Apple', replace: 'Google'});
  assert.equal(ui.$('resume-writes').hidden, true);
  await ui.click('refresh');
  assert.equal(ui.$('resume-writes').hidden, false);
  assert.equal(ui.$('save-comparison').hidden, false);
  assert.match(ui.$('save-comparison').textContent, /当前已保存：\n（无此规则）/);
  assert.match(ui.$('save-comparison').textContent, /上次尝试：\n名称：Recover draft\n查找：Apple\n替换：Google/);
  await ui.click('resume-writes');
  assert.equal(ui.$('save-comparison').hidden, true);
  assert.equal(ui.$('find').value, 'Apple');
  assert.equal(ui.$('save').disabled, false);
  assert.equal(store.writes.length, 1);
  store.fault = '';
  await ui.click('save');
  assert.equal(store.writes.length, 2);
  assert.equal(store.value.rules[0].name, 'Recover draft');
});

test('compares the relevant saved setting after an unknown switch result', async t => {
  const store = backend(emptyConfig()), ui = await launch(t, store);
  store.fault = 'E_OUTCOME_UNKNOWN';
  await ui.click('site-enabled');
  await ui.click('refresh');
  assert.match(ui.$('save-comparison').textContent, /^example\.test\n当前已保存：启用\n上次尝试：暂停$/);
  await ui.click('resume-writes');
  assert.equal(store.writes.length, 1);
  assert.equal(ui.$('site-enabled').checked, true);
});

test('distinguishes same-name rules on unknown reorder without replaying the write', async t => {
  const store = backend({...emptyConfig(), rules: [rule('a', {name: 'Product'}),
    rule('b', {name: 'Product', find: 'Google', replace: 'OpenAI', order: 1})]});
  const ui = await launch(t, store);
  store.fault = 'E_OUTCOME_UNKNOWN';
  await ui.act('a', 'down');
  await ui.click('refresh');
  const comparison = ui.$('save-comparison').textContent;
  assert.match(comparison, /当前已保存：\n1\. Product · "Apple" → "Google"[^\n]*\n2\. Product · "Google" → "OpenAI"/);
  assert.match(comparison, /上次尝试：\n1\. Product · "Google" → "OpenAI"[^\n]*\n2\. Product · "Apple" → "Google"/);
  await ui.click('resume-writes');
  assert.deepEqual(ids(ui), ['a', 'b']);
  assert.equal(store.writes.length, 1);
});

test('readback confirms an unknown new rule even if another window saves unrelated settings', async t => {
  const store = backend(), ui = await launch(t, store);
  store.fault = 'commit-no-receipt';
  await add(ui, {name: 'Committed', find: 'Apple', replace: 'Google'});
  store.value.enabled = false;
  await ui.click('refresh');
  assert.equal(ui.$('editor').hidden, true);
  assert.equal(ui.$('global-enabled').checked, false);
  assert.deepEqual(ids(ui), [store.value.rules[0].id]);
  assert.equal(store.writes.length, 1);
});

test('a new rule waits for a fresh hostname and then saves to the displayed site', async t => {
  const store = backend(), ui = await launch(t, store);
  const deliver = ui.deferHostRead();
  ui.setUrl('https://new.example.test/path', true);
  await ui.click('add');
  assert.equal(ui.$('editor').hidden, true);
  deliver();
  await settle();
  await add(ui, {name: 'New site', find: 'Apple', replace: 'Google'});
  assert.equal(store.value.rules[0].hostname, 'new.example.test');
  ui.setUrl('https://silent.example.test/path');
  await add(ui, {name: 'Fresh site', find: 'Apple', replace: 'Pear'});
  assert.equal(store.value.rules[1].hostname, 'silent.example.test');
});

test('a concurrent current-page refresh preserves an Add click and uses the newest hostname', async t => {
  const ui = await launch(t, backend());
  const deliver = ui.deferHostRead();
  await ui.click('add');
  ui.setUrl('https://example.test/other-route', true);
  deliver();
  await settle();
  assert.equal(ui.$('editor').hidden, false);
  assert.equal(ui.$('hostname').value, 'example.test');
  assert.equal(ui.doc.activeElement, ui.$('find'));
});

test('desktop search prevents reordering hidden rules; clear restores full ordering', async t => {
  const store = backend({...emptyConfig(), rules: [rule('alpha'), rule('bravo', {order: 1})]});
  const ui = await launch(t, store, {surface: 'page'});
  ui.input('search', 'bravo');
  assert.deepEqual(ids(ui), ['bravo']);
  await ui.act('bravo', 'up');
  assert.equal(store.writes.length, 0);
  assert.match(ui.$('search-help').textContent, /清除搜索/);
  ui.input('search', 'no results');
  assert.match(ui.$('empty').textContent, /没有找到/);
  await ui.click('clear-search');
  assert.equal(ui.doc.activeElement, ui.$('search'));
  await ui.act('bravo', 'up');
  assert.deepEqual(store.value.rules.map(rule => rule.id), ['bravo', 'alpha']);
});

test('distinguishes a live document with no applicable rules from enabled settings', async t => {
  const store = backend({...emptyConfig(), rules: [rule('scoped', {scope: 'hostname', hostname: 'other.test'})]});
  const ui = await launch(t, store);
  ui.setPageStatus({state: 'ready', enabled: false});
  await ui.refresh();
  assert.match(ui.$('page-status').textContent, /^example\.test：当前网页没有正在执行的规则。$/);
  assert.match(ui.$('global-state').textContent, /^设置：启用$/);
  assert.match(ui.$('count').textContent, /1 条规则/);
  ui.setPageStatus({state: 'ready', enabled: true});
  await ui.refresh();
  assert.equal(ui.$('page-status').hidden, true);
});

test('current host is rechecked before pausing; PC can explicitly manage a hostname', async t => {
  const store = backend(), side = await launch(t, store);
  side.setPageStatus(error('E_APP_PAGE_RELOAD_REQUIRED'));
  await side.refresh();
  assert.match(side.$('page-warning').textContent, /需要刷新/);
  const finish = side.deferPageStatus();
  side.setUrl('https://sub.example.test');
  await side.click('site-enabled');
  assert.equal(store.writes.length, 0);
  assert.match(side.$('action-error').textContent, /当前网站已变化/);
  assert.match(side.$('host').textContent, /sub\.example\.test/);
  assert.equal(side.$('page-warning').hidden, true, 'the old host warning cannot follow the new host');
  side.setPageStatus({state: 'ready'});
  finish({state: 'ready'});
  await settle();
  await side.click('site-enabled');
  assert.deepEqual(store.value.pausedHosts, ['sub.example.test']);
  side.setUrl('https://example.test', true);
  await settle();
  assert.equal(side.$('site-enabled').checked, true);
  const pc = await launch(t, store, {surface: 'page', url: null});
  assert.equal(pc.$('site-enabled').disabled, true);
  await pc.click('add');
  assert.equal(pc.$('scope').value, 'hostname');
  assert.equal(pc.$('hostname').value, '');
  pc.input('find', 'Apple');
  await pc.click('save');
  assert.equal(pc.$('hostname').getAttribute('aria-invalid'), 'true');
  await pc.click('cancel');
  pc.input('site-input', 'https://example.test');
  await pc.click('site-apply');
  assert.equal(pc.$('site-enabled').disabled, true);
  assert.equal(pc.$('site-error').hidden, false);
  pc.input('site-input', 'EXAMPLE.test');
  await pc.click('site-apply');
  assert.match(pc.$('host').textContent, /^example\.test/);
  await pc.click('site-enabled');
  assert.deepEqual(store.value.pausedHosts, ['example.test', 'sub.example.test']);
});

test('read failure and invalid stored data protect the underlying settings', async t => {
  const store = backend({enabled: 1, pausedHosts: [], rules: []});
  const ui = await launch(t, store);
  assert.equal(ui.$('add').disabled, true);
  assert.match(ui.$('read-error').textContent, /已保护现有规则/);
  store.readFault = true;
  await ui.click('refresh');
  assert.equal(ui.$('global-enabled').disabled, true);
  assert.equal(store.writes.length, 0);
  store.value = null;
  store.readFault = false;
  await ui.click('refresh');
  assert.equal(ui.$('read-error').hidden, true);
  assert.equal(ui.$('add').disabled, false);
});
