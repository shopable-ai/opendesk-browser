import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {applyRuleChanges, readScope, resolveInterval} from '../src/rules.js';
import {mountVideoSidebar} from '../src/main.js';

const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const author = JSON.parse(readFileSync(new URL('../locales.json', import.meta.url), 'utf8'));
const sourceCatalog = {sourceLocale: author.sourceLocale,
  messages: {[author.sourceLocale]: author.messages[author.sourceLocale]}};
const linked = {state: 'ready', binding: 'player-1', draftTarget: 'draft-1', context: {
  seriesKey: 'iyf:series', episodeKey: 'episode-1', title: '测试作品', episode: '1',
}, media: {duration: 1200, revision: 1, time: 42, paused: false}};
const localLinked = {...linked, context: {
  ...linked.context, seriesKey: 'local:series:season-1', season: 'season-1', line: 'primary',
}};
const failure = code => Object.assign(new Error(code), {code});
const settle = () => new Promise(resolve => setImmediate(resolve));

function mount(t, initial, defaults = {}, episodes = {}, {storage, rejectSave = false} = {}) {
  const {window} = new JSDOM(html, {pretendToBeVisual: true});
  const root = window.document.body;
  let poll, result = initial;
  window.setInterval = callback => { poll = callback; return 1; };
  const calls = [], writes = [], batches = [];
  const seriesKey = initial?.context?.seriesKey ?? linked.context.seriesKey;
  storage ??= {value: {series: {[seriesKey]: {defaults, episodes}}}};
  const dispose = mountVideoSidebar({root, messages: sourceCatalog, locale: 'zh-CN', async request(name, args) {
    calls.push(args.operation ?? name);
    if (name === 'storage.get') return {value: storage.value, etag: 'saved'};
    assert.equal(name, 'page.request');
    if (args.operation === 'video.save') {
      const {changes} = args.payload;
      batches.push(changes);
      const candidate = applyRuleChanges(storage.value, result.context, changes);
      if (rejectSave) return {state: 'quota'};
      storage.value = candidate;
      for (const scope of new Set(changes.map(change => change.scope))) {
        writes.push({scope, rules: readScope(storage.value, result.context, scope)});
      }
      return {saved: true};
    }
    assert.ok(['video.snapshot', 'video.refresh'].includes(args.operation));
    if (result instanceof Error) throw result;
    return result;
  }});
  t.after(() => { dispose(); window.close(); });
  return {calls, writes, batches, storage, dispose, get: id => root.querySelector('#vas-' + id),
    async next(value) { result = value; poll(); await settle(); },
    async pageChanged(value) { result = value; root.dispatchEvent(new window.Event('opendesk-page-changed')); await settle(); },
    edit(id, value) {
      const input = root.querySelector('#vas-' + id);
      input.value = value;
      input.dispatchEvent(new window.Event('input', {bubbles: true}));
    }};
}

test('first open keeps the controls visible, explains webpage reload and recovers when the module connects', async t => {
  const ui = mount(t, failure('E_PAGE_AUTHORIZATION'));
  await settle();
  assert.equal(ui.get('settings').hidden, false);
  assert.equal(ui.get('rules').hidden, false);
  assert.equal(ui.get('save').disabled, true);
  assert.match(ui.get('page-status').textContent, /刷新当前播放页/);
  assert.equal(ui.get('record-status').textContent, ui.get('page-status').textContent);
  assert.equal(ui.get('record-rules').hidden, true);
  assert.equal(ui.get('feedback').hidden, true);
  await ui.next(linked);
  assert.match(ui.get('page-status').textContent, /播放器已连接/);
  assert.equal(ui.get('record-rules').hidden, false);
  assert.equal(ui.get('intro-end').disabled, false);
  assert.deepEqual(ui.calls, ['storage.get', 'video.snapshot', 'video.snapshot']);
});

test('verified playlist fields save automatically together and a later episode adopts them', async t => {
  const from = {...linked, context: {...linked.context, episodeKey: 'ep468', episode: '468', iyfPlaylist: true}};
  const ui = mount(t, {...from, context: {...from.context, iyfPlaylist: false}});
  await settle();
  await ui.next(from);
  assert.equal(ui.get('intro-scope'), null);
  assert.equal(ui.get('outro-scope'), null);
  const introStart = ui.get('intro-start-slider');
  const introEnd = ui.get('intro-end-slider');
  assert.ok(introStart && introEnd, 'both opening handles are available');
  assert.equal(introStart.getAttribute('aria-valuenow'), '0');
  assert.equal(introEnd.getAttribute('tabindex'), '0');
  assert.ok(ui.get('outro-start-slider'));
  ui.edit('intro-end', '01:57');
  assert.equal(introEnd.getAttribute('aria-valuenow'), '117');
  introEnd.dispatchEvent(new introEnd.ownerDocument.defaultView.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
  assert.equal(ui.get('intro-end').value, '01:58');
  assert.equal(ui.get('save').disabled, false);
  assert.equal(ui.batches.length, 0);
  ui.edit('outro-duration', '00:30');
  assert.equal(ui.get('save').disabled, false);
  ui.get('save').click();
  await settle();
  const intro = {kind: 'fixed', start: 0, end: 118};
  const outro = {kind: 'tail', seconds: 30};
  assert.deepEqual(ui.batches, [[{field: 'intro', scope: 'playlist', op: 'set', rule: intro},
    {field: 'outro', scope: 'playlist', op: 'set', rule: outro}]]);
  assert.deepEqual(ui.storage.value.series[from.context.seriesKey].episodes, {});
  assert.match(ui.get('feedback').textContent, /同一选集普通剧集/);

  const to = {...from, binding: 'player-2', draftTarget: 'draft-2', context: {...from.context, episodeKey: 'ep469', episode: '469'},
    media: {...from.media, duration: 472}, playbackRecord: {rules: {
      intro: {source: 'playlist', rule: intro, interval: {start: 0, end: 118}},
      outro: {source: 'playlist', rule: outro, interval: {start: 442, end: 472}},
    }, events: []}};
  await ui.pageChanged(to);
  assert.equal(ui.get('intro-end').value, '01:58');
  assert.equal(ui.get('outro-duration').value, '00:30');
  assert.equal(ui.get('save').disabled, true);
  assert.match(ui.get('record-rules').textContent, /片尾.*网页采用.*同一选集普通剧集.*07:22.*07:52/);
  assert.equal(ui.batches.length, 1);
});

test('an unsettled read does not prevent polling the same player for its log', async t => {
  const ui = mount(t, failure('E_OUTCOME_UNKNOWN'));
  await settle();
  assert.match(ui.get('record-connection').textContent, /E_OUTCOME_UNKNOWN/);
  assert.equal(ui.get('save').disabled, true);
  await ui.next({...linked, playbackRecord: {events: [{type: 'seek-result', kind: 'intro', id: 2,
    status: 'confirmed', landed: 186, time: 186}]}});
  assert.match(ui.get('record-events').textContent, /请求 2.*播放器确认到 03:06/);
  assert.doesNotMatch(ui.get('record-connection').textContent, /E_OUTCOME_UNKNOWN/);
  assert.deepEqual(ui.calls, ['storage.get', 'video.snapshot', 'video.snapshot']);
});

test('copy selects the complete log when clipboard permission policy denies the asynchronous API', async t => {
  const ui = mount(t, linked);
  await settle();
  const doc = ui.get('record').ownerDocument;
  Object.defineProperty(doc, 'featurePolicy', {value: {allowsFeature: () => false}});
  let copy = '';
  doc.execCommand = operation => {
    assert.equal(operation, 'copy');
    const field = doc.activeElement;
    copy = field.value.slice(field.selectionStart, field.selectionEnd);
    return true;
  };
  ui.get('record').open = true;
  ui.get('record-copy').click();
  assert.match(copy, /^播放调试日志\s+iYF · 测试作品.*第01集/);
  assert.match(copy, /片头.*\n片尾/);
  assert.equal(ui.get('record-text').hidden, true);
  assert.equal(ui.get('record-feedback').textContent, '已复制播放记录。');
  doc.execCommand = () => false;
  ui.get('record-copy').click();
  const field = ui.get('record-text');
  assert.equal(field.hidden, false);
  assert.equal(field.value.slice(field.selectionStart, field.selectionEnd), copy);
  assert.equal(ui.get('record-feedback').textContent, '已选中记录，可手动复制。');
});

test('offscreen playback stays editable; temporary detection loss keeps the draft visible and locked', async t => {
  const ui = mount(t, linked);
  await settle();
  ui.edit('intro-end', '01:30');
  assert.equal(ui.get('save').disabled, false);
  await ui.next({...linked, offscreen: true});
  assert.match(ui.get('page-status').textContent, /屏幕外/);
  assert.equal(ui.get('save').disabled, false);

  await ui.next({state: 'unavailable', reason: 'iYF 正片正在加载，或播放器当前无法唯一确认。'});
  assert.equal(ui.get('settings').hidden, false);
  assert.equal(ui.get('work').textContent, '连播助手');
  assert.equal(ui.get('context').textContent, '');
  assert.equal(ui.get('media').textContent, '');
  assert.equal(ui.get('rules').hidden, false);
  assert.equal(ui.get('intro-end').value, '01:30');
  assert.equal(ui.get('intro-end').disabled, true);
  assert.equal(ui.get('save').disabled, true);
  assert.equal(ui.get('playback').hidden, true);
  assert.match(ui.get('page-status').textContent, /正在识别正片/);

  await ui.next({...linked, binding: 'player-2'});
  assert.equal(ui.get('rules').hidden, false);
  assert.equal(ui.get('intro-end').value, '01:30');
  assert.equal(ui.get('save').disabled, false);
  await ui.pageChanged({state: 'unsupported'});
  assert.equal(ui.get('work').textContent, '连播助手');
  assert.equal(ui.get('settings').hidden, false);
  assert.equal(ui.get('intro-end').value, '');
  assert.equal(ui.get('save').disabled, true);
  assert.match(ui.get('page-status').textContent, /打开支持的播放页/);
});

test('a saved episode rule is hidden during the next binding and absent on an unconfigured episode', async t => {
  const ui = mount(t, linked, {}, {'episode-1': {intro: {kind: 'fixed', start: 0, end: 52, enabled: false}}});
  await settle();
  assert.equal(ui.get('rule-intro').checked, false);
  assert.ok(ui.get('media').textContent.includes('当前 00:42 / 20:00'));
  assert.equal(ui.get('media').closest('header')?.className, 'vas-header');
  assert.match(ui.get('summary-intro').textContent, /等待网页报告采用值.*本集已保存.*已关闭.*00:52/);
  await ui.next({state: 'unavailable'});
  assert.equal(ui.get('rules').hidden, false);
  assert.equal(ui.get('context').textContent, '');
  await ui.next({...linked, binding: 'player-2', draftTarget: 'draft-2', context: {
    ...linked.context, seriesKey: 'iyf:other-series', episodeKey: 'episode-2', episode: '2', title: '另一部作品',
  }, media: {...linked.media, time: 8, duration: 500, paused: true}});
  assert.equal(ui.get('rules').hidden, false);
  assert.equal(ui.get('work').textContent, '另一部作品');
  assert.match(ui.get('context').textContent, /第02集/);
  assert.ok(ui.get('media').textContent.includes('当前 00:08 / 08:20'));
  assert.match(ui.get('media').textContent, /暂停/);
  assert.equal(ui.get('intro-end').value, '');
  assert.equal(ui.get('rule-intro').checked, true);
  assert.match(ui.get('suggestion-intro').textContent, /结束建议 02:05.*未设置.*填写片头结束时间.*保存设置/);
  assert.deepEqual(ui.writes, []);
});

test('a verified intro group stays a draft until save, then appears on the compatible episode', async t => {
  const source = {...linked, context: {...linked.context, episode: '454', episodeKey: 'ep454',
    introGroup: 'fixture-group', introEpisodes: '454 / 455'}};
  const target = {...source, binding: 'player-2', draftTarget: 'draft-2',
    context: {...source.context, episode: '455', episodeKey: 'ep455'}};
  const ui = mount(t, source);
  await settle();
  ui.edit('intro-end', '01:58');
  assert.equal(ui.get('save').disabled, false);
  assert.deepEqual(ui.writes, []);
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes, [{scope: 'intro-group', rules: {intro: {kind: 'fixed', start: 0, end: 118}}}]);
  assert.match(ui.get('feedback').textContent, /片头 · 作品设置$/);
  await ui.pageChanged(target);
  assert.equal(ui.get('intro-end').value, '01:58');
  assert.match(ui.get('summary-intro').textContent, /作品设置.*01:58/);
  assert.equal(ui.get('intro-scope-evidence').open, false);
  assert.match(ui.get('intro-scope-evidence').textContent, /454.*455/);
  assert.equal(ui.get('save').disabled, true);
  assert.equal(ui.writes.length, 1);
});

test('edits preserve per-field episode overrides and existing shared rules', async t => {
  const episode = {intro: {kind: 'fixed', start: 0, end: 65}, outro: {kind: 'tail', seconds: 45}};
  const snapshot = {...linked, context: {...linked.context, introGroup: 'compatible-intro', outroGroup: 'compatible-outro',
    introEpisodes: '1 / 2', outroEpisodes: '1 / 2', iyfPlaylist: true}, playbackRecord: {rules: {
    intro: {source: 'episode', rule: episode.intro, interval: {start: 0, end: 65}},
    outro: {source: 'episode', rule: episode.outro, interval: {start: 1155, end: 1200}},
  }}};
  const storage = {value: {series: {'iyf:series': {defaults: {}, episodes: {'episode-1': episode},
    intros: {'compatible-intro': {kind: 'fixed', start: 0, end: 118}},
    outros: {'compatible-outro': {kind: 'tail', seconds: 88}}}}}};
  const ui = mount(t, snapshot, {}, {}, {storage});
  await settle();
  const intro = ui.get('summary-intro'), outro = ui.get('summary-outro');
  assert.match(intro.textContent, /网页采用 当前集.*01:05.*作品设置.*01:58.*版次适用/);
  assert.match(outro.textContent, /网页采用 当前集.*19:15–20:00.*作品设置.*88 秒.*版次适用/);
  assert.equal(outro.classList.contains('vas-sr'), false);
  assert.equal(ui.get('intro-end').value, '01:05');
  assert.equal(ui.get('outro-duration').value, '00:45');
  ui.edit('intro-end', '02:00');
  assert.match(ui.get('scope-help').textContent, /片头.*当前集/);
  assert.match(intro.textContent, /网页采用 当前集.*01:05.*作品设置.*01:58.*草稿未保存/);
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.batches, [[{field: 'intro', scope: 'episode', op: 'set',
    rule: {kind: 'fixed', start: 0, end: 120}}]]);
  assert.deepEqual(storage.value.series['iyf:series'].episodes['episode-1'],
    {...episode, intro: {kind: 'fixed', start: 0, end: 120}});
  assert.deepEqual(storage.value.series['iyf:series'].intros,
    {'compatible-intro': {kind: 'fixed', start: 0, end: 118}});
  assert.equal(storage.value.series['iyf:series'].playlist, undefined);
});

test('a fixed outro is saved for the episode while the intro keeps the verified playlist scope', async t => {
  const ui = mount(t, {...linked, context: {...linked.context, iyfPlaylist: true}});
  await settle();
  ui.edit('intro-end', '01:58');
  ui.edit('outro-duration', '00:30');
  ui.edit('outro-end', '19:55');
  ui.edit('outro-start', '19:20');
  assert.match(ui.get('scope-help').textContent, /片头.*同一选集普通剧集.*片尾.*当前集/);
  ui.edit('outro-end', 'End');
  assert.match(ui.get('scope-help').textContent, /片头.*同一选集普通剧集.*片尾.*同一选集普通剧集/);
  ui.edit('outro-end', '19:55');
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.batches, [[
    {field: 'intro', scope: 'playlist', op: 'set', rule: {kind: 'fixed', start: 0, end: 118}},
    {field: 'outro', scope: 'episode', op: 'set', rule: {kind: 'fixed', start: 1160, end: 1195}},
  ]]);
});

test('a draft falls back to the episode if the player loses verified playlist membership', async t => {
  const snapshot = {...linked, context: {...linked.context, iyfPlaylist: true}};
  const intro = {kind: 'fixed', start: 0, end: 118};
  const storage = {value: {series: {'iyf:series': {defaults: {}, episodes: {}, playlist: {intro}}}}};
  const ui = mount(t, snapshot, {}, {}, {storage});
  await settle();
  ui.edit('intro-end', '02:00');
  assert.match(ui.get('scope-help').textContent, /同一选集普通剧集/);
  await ui.next({...snapshot, context: {...snapshot.context, iyfPlaylist: false}});
  assert.match(ui.get('scope-help').textContent, /当前集/);
  assert.equal(ui.get('intro-end').value, '02:00');
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.storage.value.series['iyf:series'], {
    defaults: {}, playlist: {intro}, episodes: {'episode-1': {intro: {kind: 'fixed', start: 0, end: 120}}},
  });
});

test('a different player in the same episode does not inherit the draft', async t => {
  const ui = mount(t, linked);
  await settle();
  ui.edit('intro-end', '01:30');
  await ui.next({state: 'unavailable'});
  await ui.next({...linked, binding: 'different-player', draftTarget: 'draft-2'});
  assert.equal(ui.get('work').textContent, '测试作品');
  assert.equal(ui.get('intro-end').value, '');
  assert.equal(ui.get('save').disabled, true);
  assert.match(ui.get('feedback').textContent, /旧草稿未保存/);
});

test('one save submits both destinations and reads back the rule for each field', async t => {
  const source = {...linked, context: {...linked.context, introGroup: 'fixture-group', introEpisodes: '1 / 2'}};
  const ui = mount(t, source);
  await settle();
  ui.edit('intro-end', '01:58');
  ui.edit('outro-duration', '01:28');
  assert.match(ui.get('scope-help').textContent, /片头.*作品设置.*片尾.*当前集/);
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.batches, [[
    {field: 'intro', scope: 'intro-group', group: 'fixture-group', op: 'set', rule: {kind: 'fixed', start: 0, end: 118}},
    {field: 'outro', scope: 'episode', op: 'set', rule: {kind: 'tail', seconds: 88}},
  ]]);
  assert.match(ui.get('feedback').textContent, /已保存.*片头.*作品设置.*片尾.*当前集/);
});

test('an unverified cut can save locally while the debug log distinguishes saved and player-read values', async t => {
  const storage = {value: {series: {'iyf:series': {defaults: {}, episodes: {},
    intros: {sample: {kind: 'fixed', start: 0, end: 118}}, outros: {sample: {kind: 'tail', seconds: 30}}}}}};
  const ready = {...linked, context: {...linked.context, outroGroup: 'another-outro-cut'},
    playbackRecord: {rules: {intro: {source: 'none'}, outro: {source: 'none'}}, events: []}};
  const ui = mount(t, ready, {}, {}, {storage});
  await settle();
  assert.equal(ui.get('record').open, false);
  assert.equal(ui.get('intro-scope-evidence').hidden, true);
  assert.match(ui.get('summary-intro').textContent, /网页未采用规则.*作品已保存 00:00–01:58.*版次尚未确认.*校准本集时间/);
  assert.match(ui.get('summary-outro').textContent, /网页未采用规则.*作品已保存 最后 30 秒.*其他剪辑.*校准本集时间/);
  ui.edit('intro-end', '01:05');
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes, [{scope: 'episode', rules: {intro: {kind: 'fixed', start: 0, end: 65}}}]);
  assert.match(ui.get('record-rules').textContent, /本集已保存 00:00–01:05.*作品已保存 00:00–01:58.*尚未读到/);
  await ui.next({...ready, playbackRecord: {rules: {intro: {source: 'episode',
    rule: {kind: 'fixed', start: 0, end: 65}, interval: {start: 0, end: 65}}},
    decisions: {intro: 'past-end'}, events: []}});
  assert.match(ui.get('record-rules').textContent, /网页采用 当前集 · 00:00.0–01:05.0.*已过区间终点/);
});

test('an unconfigured episode shows both checked sources and copies the decision after site settling', async t => {
  const ui = mount(t, {...linked, playbackRecord: {firstTime: 92, rules: {intro: {source: 'none'}, outro: {source: 'none'}},
    events: [{type: 'native-intro', status: 'observed', time: 93, to: 90},
      {type: 'native-intro', status: 'settled', time: 94, to: 90},
      {type: 'decision', kind: 'intro', reason: 'no-active-rule', time: 94, afterNativeIntro: true}]}});
  await settle();
  assert.match(ui.get('record-status').textContent, /片头 未设置 · 片尾 未设置/);
  assert.equal(ui.get('record-rules').textContent.match(/本集未保存 · 作品未设置 · 网页未采用规则/g)?.length, 2);
  assert.equal(ui.get('record-rules').textContent.match(/本集没有适用规则，助手不会按此项跳过/g)?.length, 2);
  assert.match(ui.get('record-identity').textContent, /首次采样的正片播放位置 01:32/);
  assert.match(ui.get('record-events').textContent, /网站先定位到 01:30.0/);
  assert.doesNotMatch(ui.get('record-events').textContent, /请求/);
  const doc = ui.get('record').ownerDocument;
  let copied;
  doc.execCommand = () => { copied = doc.activeElement.value; return true; };
  ui.get('record').open = true;
  ui.get('record-copy').click();
  assert.match(copied, /片头 · 本集未保存 · 作品未设置 · 网页未采用规则/);
  assert.match(copied, /片头.*填写片头结束时间.*保存设置/);
  assert.match(copied, /片尾.*填写片尾时长或开始时间.*保存设置/);
  assert.match(copied, /01:34.0　网站定位稳定后　片头 · 本集没有适用规则/);
});

test('the log exposes a rule still active in the player after the saved rule is removed', async t => {
  const ui = mount(t, {...linked, playbackRecord: {rules: {intro: {source: 'episode',
    rule: {kind: 'fixed', start: 0, end: 65}, interval: {start: 0, end: 65}}}, events: []}});
  await settle();
  assert.match(ui.get('record-rules').textContent, /本集未保存.*网页采用 当前集 · 00:00.0–01:05.0.*网页播放器尚未读到与此处一致/);
});

test('the copied record distinguishes an unsaved rule, a failed read, a mismatch, a missed window and an unknown landing', async t => {
  const rule = {kind: 'fixed', start: 0, end: 118};
  const storage = {value: {series: {'iyf:series': {defaults: {}, episodes: {}, playlist: {intro: rule}}}}};
  const noRule = {source: 'none'};
  const unmatched = {...linked, playbackRecord: {rules: {intro: noRule, outro: noRule}, events: []}};
  const ui = mount(t, unmatched, {}, {}, {storage});
  await settle();
  const doc = ui.get('record').ownerDocument;
  let copied;
  doc.execCommand = () => { copied = doc.activeElement.value; return true; };
  ui.get('record').open = true;
  function copy() {
    ui.get('record-copy').click();
    return copied;
  }

  assert.match(copy(), /片尾 · 本集未保存 · 作品未设置 .*本集没有适用规则/);
  assert.match(copy(), /片头.*选集已保存.*尚未确认属于此作品的普通剧集/);

  await ui.next({...unmatched, playbackRecord: {decisions: {intro: 'rules-unavailable'}, events: []}});
  assert.match(copy(), /片头.*选集已保存.*网页播放器读取规则失败/);
  assert.doesNotMatch(copied, /尚未确认属于此作品的普通剧集/);

  const matched = {...linked, context: {...linked.context, iyfPlaylist: true}};
  const rules = {intro: {source: 'playlist', rule, interval: {start: 0, end: 118}}, outro: noRule};
  await ui.next({...matched, playbackRecord: {rules, decisions: {intro: 'past-end'}, events: []}});
  assert.match(copy(), /片头.*网页采用.*01:58\.0.*已过区间终点/);

  const request = {type: 'seek-request', kind: 'intro', id: 1, start: 0, to: 118, time: 20};
  const timeout = {type: 'seek-result', kind: 'intro', id: 1, to: 118, status: 'unknown', reason: 'seek-timeout'};
  await ui.next({...matched, playbackRecord: {rules, events: [request, timeout]}});
  assert.match(copy(), /片头.*已请求跳到 01:58，等待实际落点超时/);
  assert.match(copied, /请求 1/);
});

test('reopening after a rejected two-rule commit reads back both original values', async t => {
  const original = {intro: {kind: 'fixed', start: 0, end: 40}, outro: {kind: 'tail', seconds: 45}};
  const ui = mount(t, localLinked, original, {}, {rejectSave: true});
  await settle();
  ui.edit('intro-end', '01:05');
  ui.edit('outro-duration', '01:20');
  ui.get('save').click();
  await settle();
  assert.equal(ui.batches.length, 1);
  assert.deepEqual(ui.batches[0].map(change => change.field), ['intro', 'outro']);
  assert.equal(ui.writes.length, 0);
  assert.doesNotMatch(ui.get('feedback').textContent, /^已保存/);
  ui.dispose();
  const reopened = mount(t, localLinked, {}, {}, {storage: ui.storage});
  await settle();
  assert.equal(reopened.get('intro-end').value, '00:40');
  assert.equal(reopened.get('outro-duration').value, '00:45');
  assert.equal(reopened.get('save').disabled, true);
});

test('a refresh restores incomplete time text and defers restoring focus until that input is usable', async t => {
  const ui = mount(t, linked);
  await settle();
  const input = ui.get('intro-end');
  input.focus();
  ui.edit('intro-end', '01:');
  input.setSelectionRange(2, 2);
  const refreshed = {...linked, binding: 'player-2', draftTarget: 'draft-2'};
  await ui.pageChanged({...refreshed, media: {...refreshed.media, duration: null}});
  assert.equal(input.value, '01:');
  assert.equal(input.disabled, true);
  await ui.next(refreshed);
  assert.equal(input.ownerDocument.activeElement, input);
  assert.equal(input.selectionStart, 2);
  assert.equal(input.value, '01:');
  assert.equal(ui.get('save').disabled, true);
  const neighbor = {...linked, binding: 'player-3', draftTarget: 'draft-3',
    context: {...linked.context, episodeKey: 'episode-2', episode: '2'}};
  await ui.next(neighbor);
  assert.equal(input.value, '');
  await ui.next(refreshed);
  assert.equal(input.value, '01:');
});

test('a required webpage reload is not retried until the browser reports a new page', async t => {
  const ui = mount(t, failure('E_APP_PAGE_RELOAD_REQUIRED'));
  await settle();
  assert.match(ui.get('page-status').textContent, /刷新当前播放页/);
  await ui.next(linked);
  assert.deepEqual(ui.calls, ['storage.get', 'video.snapshot']);
  await ui.pageChanged(linked);
  assert.match(ui.get('page-status').textContent, /播放器已连接/);
  assert.equal(ui.get('intro-end').disabled, false);
});

test('the same inherited tail displays both points for the currently bound duration without saving again', async t => {
  const ui = mount(t, {...localLinked, media: {...localLinked.media, duration: 1243.563}},
    {outro: {kind: 'tail', seconds: 88}}, {'episode-1': {next: false}});
  const points = () => [ui.get('outro-start').value, ui.get('outro-end').value];
  await settle();
  assert.deepEqual(points(), ['19:15', 'End']);
  await ui.next({...localLinked, media: {...localLinked.media, duration: 1156.011, revision: 2}});
  assert.deepEqual(points(), ['17:48', 'End']);
  assert.equal(ui.get('outro-duration').value, '01:28');
  assert.equal(ui.get('tail-match').textContent, '本集 17:48–19:16 · 随片尾 · 作品默认 · 已保存');
  assert.equal(ui.get('outro-start').disabled, false);
  assert.equal(ui.get('outro-start').parentElement.dataset.endpointState, 'calculated');
  ui.get('clear-outro-start').click();
  assert.deepEqual(points(), ['17:48', 'End']);
  assert.match(ui.get('tail-match').textContent, /17:48–19:16.*作品默认/);
  assert.equal(ui.get('save').disabled, true);
  assert.equal(ui.get('preview-outro').disabled, false);
  await ui.next({...localLinked, media: {...localLinked.media, duration: null, revision: 3}});
  assert.deepEqual(points(), ['', '']);
  assert.equal(ui.get('outro-duration').value, '01:28');
  assert.equal(ui.get('outro-duration').readOnly, true);
  assert.match(ui.get('tail-match').textContent, /等待当前视频时长/);
  assert.equal(ui.get('preview-outro').disabled, true);
  assert.deepEqual(ui.calls, ['storage.get', 'video.snapshot', 'video.snapshot', 'video.snapshot']);
});

test('initial suggestions and first drafts are visibly pending until saved', async t => {
  const ui = mount(t, {...linked, playbackRecord: {
    rules: {intro: {source: 'none'}, outro: {source: 'none'}},
    decisions: {intro: 'no-active-rule', outro: 'no-active-rule'},
  }});
  await settle();
  const intro = ui.get('intro-end');
  const start = ui.get('outro-start');
  const introStatus = ui.get('summary-intro');
  const endHelp = ui.get('tail-help');
  assert.equal(endHelp.hidden, true);
  assert.ok(ui.get('outro-end').getAttribute('aria-describedby').split(' ').includes(endHelp.id));
  assert.match(endHelp.textContent, /End.*片尾时长/);
  assert.equal(ui.get('intro-start').value, '00:00');
  assert.equal(intro.value, '');
  assert.equal(intro.placeholder, '05:00');
  assert.equal(introStatus.classList.contains('vas-sr'), false);
  assert.match(ui.get('suggestion-intro').textContent, /结束建议 05:00.*未设置.*填写片头结束时间.*保存设置/);
  assert.match(intro.getAttribute('aria-describedby'), /vas-suggestion-intro/);
  assert.equal(ui.get('rule-intro').checked, true);
  assert.equal(ui.get('rule-outro').checked, true);
  assert.equal(ui.get('rule-intro').disabled, false);
  assert.equal(ui.get('rule-outro').disabled, false);
  assert.equal(ui.get('toggle-label-intro').textContent, '保存后跳过');
  assert.equal(ui.get('toggle-label-outro').textContent, '保存后跳过');
  assert.equal(start.value, '');
  assert.equal(start.placeholder, '18:30');
  assert.equal(ui.get('outro-end').value, '');
  assert.equal(ui.get('outro-end').placeholder, 'End');
  assert.equal(ui.get('outro-duration').value, '');
  assert.match(ui.get('suggestion-outro').textContent, /开始建议 18:30.*未设置.*填写片尾时长或开始时间.*保存设置/);
  assert.match(ui.get('tail-match').textContent, /片尾时长.*试算.*保存后才会跳过/);
  assert.equal(ui.get('save').disabled, true);
  assert.equal(ui.get('unsaved').hidden, true);
  assert.equal(ui.get('record-rules').textContent.match(/本集未保存 · 作品未设置 · 网页未采用规则/g)?.length, 2);
  ui.edit('intro-end', '01:30');
  assert.equal(ui.get('toggle-label-intro').textContent, '保存后跳过');
  assert.match(introStatus.textContent, /网页未采用规则.*作品未设置.*草稿未保存/);
  assert.equal(ui.get('suggestion-intro').textContent, '');
  assert.doesNotMatch(introStatus.textContent, /当前生效/);
  ui.edit('outro-start', '18:30');
  assert.match(ui.get('tail-match').textContent, /当前集.*未保存/);
  assert.doesNotMatch(ui.get('tail-match').textContent, /当前生效/);
  assert.deepEqual(ui.writes, []);
  ui.get('save').click();
  await settle();
  assert.equal(ui.writes.length, 1);
  assert.equal(ui.get('toggle-label-intro').textContent, '自动跳过');
  assert.equal(ui.get('toggle-label-outro').textContent, '自动跳过');
  assert.match(introStatus.textContent, /网页未采用规则.*本集已保存.*00:00–01:30/);
  assert.match(ui.get('tail-match').textContent, /已保存/);
});

test('unconfigured switches save explicit off and restore the default without saving suggestions', async t => {
  const ui = mount(t, linked);
  await settle();
  for (const key of ['intro', 'outro']) {
    const toggle = ui.get('rule-' + key);
    toggle.click();
    assert.equal(toggle.checked, false);
    assert.equal(ui.get('save').disabled, false);
    toggle.click();
    assert.equal(toggle.checked, true);
    assert.equal(ui.get('save').disabled, true);
  }
  for (const key of ['intro', 'outro']) ui.get('rule-' + key).click();
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes, [{scope: 'episode', rules: {intro: null, outro: null}}]);

  const reopened = mount(t, linked, {}, {'episode-1': ui.writes[0].rules});
  await settle();
  for (const key of ['intro', 'outro']) assert.equal(reopened.get('rule-' + key).checked, false);
  assert.equal(reopened.get('intro-end').value, '');
  assert.equal(reopened.get('outro-start').value, '');
  reopened.edit('intro-end', '00:42');
  reopened.get('clear-intro-end').click();
  assert.equal(reopened.get('rule-intro').checked, false);
  assert.equal(reopened.get('save').disabled, true);
  reopened.get('rule-intro').click();
  reopened.get('restore-outro').click();
  reopened.get('save').click();
  await settle();
  assert.deepEqual(reopened.writes, [{scope: 'episode', rules: {}}]);
  for (const key of ['intro', 'outro']) assert.equal(reopened.get('rule-' + key).checked, true);
});

test('an out-of-bounds fixed default is only a reference and can be corrected for the current episode', async t => {
  const ui = mount(t, {...localLinked, media: {...localLinked.media, duration: 1156.011}},
    {outro: {kind: 'fixed', start: 1155, end: 1243}}, {'episode-1': {next: false}});
  await settle();
  assert.equal(ui.get('outro-start').value, '');
  assert.equal(ui.get('outro-end').value, '');
  assert.match(ui.get('tail-match').textContent, /无可用片尾区间，不会自动跳过/);
  assert.match(ui.get('summary-outro').textContent, /作品设置 19:15–20:43.*超出正片时长/);
  assert.equal(ui.get('preview-outro').disabled, true);
  assert.equal(ui.get('save').disabled, true);
  ui.edit('outro-start', '18:30');
  ui.edit('outro-end', '19:10');
  assert.match(ui.get('tail-match').textContent, /18:30–19:10.*固定区间.*未保存/);
  assert.match(ui.get('summary-outro').textContent, /作品设置 19:15–20:43.*超出正片时长.*未保存/);
  assert.equal(ui.get('save').disabled, false);
  ui.get('cancel').click();
  assert.match(ui.get('tail-match').textContent, /不会自动跳过/);
  assert.equal(ui.get('outro-start').value, '');
  assert.deepEqual(ui.calls, ['storage.get', 'video.snapshot']);
});

test('matching an unavailable fixed default uses its length as a draft and requires a valid duration', async t => {
  const defaults = {outro: {kind: 'fixed', start: 1155, end: 1243}};
  const withDuration = duration => ({...localLinked, media: {...localLinked.media, duration}});
  const ui = mount(t, withDuration(1156.011), defaults, {'episode-1': {next: false}});
  const match = ui.get('match-outro-length');
  await settle();
  assert.equal(ui.get('outro-duration').value, '');
  assert.equal(match.hidden, false);
  assert.match(match.textContent, /01:28/);
  match.click();
  assert.deepEqual([ui.get('outro-start').value, ui.get('outro-end').value], ['17:48', 'End']);
  assert.match(ui.get('tail-match').textContent, /随片尾.*未保存/);
  assert.equal(ui.get('outro-end-slider').dataset.bound, 'true');
  assert.equal(ui.get('save').disabled, false);
  assert.equal(match.hidden, true);
  ui.get('cancel').click();
  assert.equal(ui.get('outro-start').value, '');
  assert.match(ui.get('tail-match').textContent, /不会自动跳过/);
  await ui.next(withDuration(null));
  assert.equal(match.hidden, true);
  assert.match(ui.get('tail-match').textContent, /等待当前视频时长/);
  await ui.next(withDuration(88));
  assert.equal(match.hidden, true, 'would skip the entire video');
  assert.equal(ui.get('save').disabled, true);
  await ui.next(withDuration(1243.72));
  assert.equal(match.hidden, true, 'a usable fixed end stays fixed');
  assert.equal(ui.get('outro-end-slider').dataset.bound, 'false');
  assert.match(ui.get('tail-match').textContent, /固定区间/);
  assert.deepEqual(ui.calls, ['storage.get', 'video.snapshot', 'video.snapshot', 'video.snapshot', 'video.snapshot']);
});

for (const method of ['clear button', 'empty input']) test('episode outro ' + method + ' restores the work End rule after saving', async t => {
  const ui = mount(t, localLinked, {outro: {kind: 'tail', seconds: 88}},
    {'episode-1': {outro: {kind: 'fixed', start: 1050, end: 1160}}});
  await settle();
  if (method === 'clear button') ui.get('clear-outro-start').click();
  else ui.edit('outro-start', '');
  assert.equal(ui.get('save').disabled, false);
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes, [{scope: 'episode', rules: {}}]);
  assert.match(ui.get('tail-match').textContent, /18:32–20:00.*随片尾.*作品默认/);
  assert.equal(ui.get('restore-outro').hidden, true);
});

test('the local next toggle saves independently of the time editors', async t => {
  const intro = {kind: 'fixed', start: 5, end: 10};
  const outro = {kind: 'fixed', start: 54, end: 57};
  const paused = {...localLinked, media: {...localLinked.media, duration: 60, paused: true}};
  const ui = mount(t, paused, {intro, outro, next: false});
  await settle();
  for (const next of [true, false]) {
    ui.get('rule-next').click();
    assert.equal(ui.get('save').disabled, false);
    ui.get('save').click();
    await settle();
    assert.deepEqual(ui.batches.at(-1), [{field: 'next', scope: 'series', op: 'set', rule: next}]);
    assert.deepEqual(ui.writes.at(-1), {scope: 'series', rules: {intro, outro, next}});
  }
});

test('verified local disabled exception stays off until explicitly restored', async t => {
  const ui = mount(t, {...localLinked, media: {...localLinked.media, duration: 1156.011}},
    {outro: {kind: 'tail', seconds: 88}}, {'episode-1': {outro: null, next: false}});
  await settle();
  assert.match(ui.get('tail-match').textContent, /自动跳过已关闭/);
  assert.equal(ui.get('restore-outro').hidden, false);
  assert.equal(ui.get('rule-outro').checked, false);
  ui.get('restore-outro').click();
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes.at(-1), {scope: 'episode', rules: {next: false}});
  assert.match(ui.get('tail-match').textContent, /17:48–19:16.*随片尾.*作品默认/);
  ui.get('rule-outro').click();
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes.at(-1), {scope: 'episode', rules: {next: false, outro: {kind: 'tail', seconds: 88, enabled: false}}});
  assert.match(ui.get('tail-match').textContent, /17:48–19:16.*已关闭/);
  assert.equal(ui.get('outro-duration').value, '01:28');
});

test('R13: archived iYF work defaults do not silently become active episode rules', async t => {
  const ui = mount(t, linked, {
    intro: {kind: 'fixed', start: 0, end: 140},
    outro: {kind: 'tail', seconds: 88},
  });
  await settle();
  assert.deepEqual([ui.get('outro-start').value, ui.get('outro-end').value], ['', '']);
  assert.match(ui.get('tail-match').textContent, /作品默认（当前视频未采用）/);
  assert.match(ui.get('record-rules').textContent, /版次尚未确认/);
  assert.match(ui.get('summary-outro').textContent, /旧作品默认.*缺少版次依据.*校准本集时间/);
  assert.equal(ui.get('save').disabled, true);
});

test('iYF shares an End draft after saving for the verified episodes', async t => {
  const target = {...linked, context: {...linked.context, outroGroup: 's4-446-447-v1', outroEpisodes: '446 / 447'}};
  const ui = mount(t, target);
  await settle();
  ui.edit('outro-duration', '01:28');
  assert.equal(ui.get('intro-end').disabled, false);
  assert.equal(ui.get('outro-duration').value, '01:28');
  assert.deepEqual(ui.writes, []);
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes, [{scope: 'outro-group', rules: {outro: {kind: 'tail', seconds: 88}}}]);
  assert.match(ui.get('tail-match').textContent, /作品设置.*已保存/);
  await ui.next({...target, binding: 'neighbor', context: {...target.context, episodeKey: 'neighbor', episode: '447'},
    media: {...target.media, duration: 472.704}});
  assert.equal(ui.get('outro-duration').value, '01:28');
  assert.match(ui.get('tail-match').textContent, /06:24.*作品设置/);
  assert.match(ui.get('outro-scope-evidence').textContent, /第446集 \/ 第447集/);
  assert.equal(ui.writes.length, 1);
});

test('R13: archived iYF fixed outro remains usable only as an explicit R10 episode draft', async t => {
  const ui = mount(t, {...linked, media: {...linked.media, duration: 1156.011}},
    {outro: {kind: 'fixed', start: 1155, end: 1243}});
  await settle();
  const match = ui.get('match-outro-length');
  assert.equal(ui.get('outro-duration').value, '');
  assert.equal(match.hidden, false);
  assert.match(match.textContent, /01:28/);
  assert.match(ui.get('tail-match').textContent, /作品默认（当前视频未采用）/);
  match.click();
  assert.deepEqual([ui.get('outro-start').value, ui.get('outro-end').value], ['17:48', 'End']);
  assert.equal(ui.get('save').disabled, false);
  assert.deepEqual(ui.writes, [], 'preview and match must not persist a rule before Save');
});

test('copy a fixed draft duration into another work with End without saving either work', async t => {
  const ui = mount(t, linked, {}, {'episode-1': {outro: {kind: 'fixed', start: 1000, end: 1100}}});
  await settle();
  const field = ui.get('outro-duration');
  assert.equal(field.labels[0].textContent, '片尾时长');
  assert.equal(ui.get('other-outro-durations').hidden, true);
  assert.equal(field.value, '01:40');
  ui.edit('outro-start', '17:00');
  assert.equal(field.value, '01:20');
  ui.edit('outro-end', '18:10');
  assert.equal(field.value, '01:10');
  field.focus();
  ui.edit('outro-duration', '01:');
  await ui.next(linked);
  assert.equal(field.value, '01:');
  assert.equal(field.ownerDocument.activeElement, field);
  assert.equal(ui.get('save').disabled, true);
  ui.edit('outro-duration', '01:28');
  assert.equal(ui.get('outro-start').value, '16:42');
  assert.equal(ui.get('outro-end').value, '18:10');
  assert.match(ui.get('tail-match').textContent, /16:42–18:10.*固定区间.*未保存/);
  field.select();
  const copied = field.value.slice(field.selectionStart, field.selectionEnd);
  await ui.next({...linked, binding: 'p2', draftTarget: 'd2', context: {
    ...linked.context, seriesKey: 'other', episodeKey: 'other-1',
  }});
  assert.equal(field.value, '');
  ui.edit('outro-duration', copied);
  assert.equal(ui.get('outro-start').value, '18:32');
  assert.equal(ui.get('outro-end').value, 'End');
  assert.match(ui.get('tail-match').textContent, /18:32–20:00.*随片尾.*未保存/);
  assert.equal(ui.get('save').disabled, false);
  ui.edit('outro-start', '21:00');
  assert.equal(field.value, '');
  assert.equal(ui.get('save').disabled, true);
  assert.deepEqual(ui.writes, []);
});

test('a subsecond fixed outro can be selected and reapplied at its original precision', async t => {
  const ui = mount(t, linked, {}, {'episode-1': {outro: {kind: 'fixed', start: 1100, end: 1100.5}}});
  await settle();
  const field = ui.get('outro-duration');
  assert.equal(field.value, '0.5');
  ui.edit('outro-duration', '1.25');
  assert.equal(ui.get('save').disabled, false);
  field.focus();
  field.blur();
  assert.equal(field.value, '1.25');
  ui.edit('outro-duration', '0.5');
  assert.equal(ui.get('save').disabled, true);
  assert.deepEqual(ui.writes, []);
});

test('empty, incomplete and out-of-range durations stay editable and block saving', async t => {
  const ui = mount(t, linked, {}, {'episode-1': {outro: {kind: 'tail', seconds: 88.5}}});
  await settle();
  const field = ui.get('outro-duration');
  assert.equal(field.value, '88.5');
  assert.equal(field.placeholder, '分:秒');
  for (const invalid of ['', '01:', '01:60.5', '0', '20:00', '1200.5']) {
    ui.edit('outro-duration', invalid);
    await ui.next(linked);
    assert.equal(field.value, invalid);
    assert.equal(field.getAttribute('aria-invalid'), 'true');
    assert.equal(ui.get('save').disabled, true);
    assert.equal(ui.get('error-outro').hidden, false);
    assert.doesNotMatch(ui.get('tail-match').textContent, /当前生效/);
  }
  ui.edit('outro-duration', '01:28.25');
  assert.equal(field.getAttribute('aria-invalid'), 'false');
  assert.equal(ui.get('save').disabled, false);
  assert.match(ui.get('tail-match').textContent, /随片尾.*未保存/);
  field.focus();
  field.blur();
  assert.equal(field.value, '88.25');
  assert.deepEqual(ui.writes, []);
});

for (const kind of ['fixed', 'tail']) test(kind + ' fractional outro duration survives blur, save, reopen and reuse', async t => {
  const video = {...linked, media: {...linked.media, duration: 1200.8}};
  const ui = mount(t, video, {}, {'episode-1': {outro: kind === 'fixed'
    ? {kind, start: 1100, end: 1200.5} : {kind, seconds: 90}}});
  await settle();
  const field = ui.get('outro-duration');
  if (kind === 'fixed') {
    ui.edit('outro-duration', '90');
    assert.equal(ui.get('save').disabled, false);
    ui.get('save').click();
    await settle();
    assert.deepEqual(ui.writes.at(-1).rules.outro, {kind, start: 1110.5, end: 1200.5});
  }
  field.focus();
  ui.edit('outro-duration', '88.1');
  field.blur();
  assert.equal(field.value, '88.1');
  ui.get('save').click();
  await settle();
  const saved = ui.writes.at(-1).rules;
  assert.deepEqual(saved.outro, kind === 'fixed' ? {kind, start: 1112.4, end: 1200.5} : {kind, seconds: 88.1});
  const reopened = mount(t, video, {}, {'episode-1': saved});
  await settle();
  assert.equal(reopened.get('outro-duration').value, '88.1');
  await reopened.next({...video, binding: 'p2', draftTarget: 'd2', context: {
    ...video.context, seriesKey: 'other', episodeKey: 'other-1',
  }});
  const choices = reopened.get('other-outro-durations');
  const options = choices.querySelectorAll('button');
  assert.deepEqual(Array.from(options, option => option.value), ['88.1']);
  options[0].click();
  reopened.get('save').click();
  await settle();
  assert.deepEqual(reopened.writes.at(-1).rules.outro, {kind: 'tail', seconds: 88.1});
});

test('empty outro waits for media length before offering a calculation', async t => {
  const ui = mount(t, {...linked, media: {...linked.media, duration: null}});
  await settle();
  assert.match(ui.get('tail-match').textContent, /等待当前视频时长/);
  assert.equal(ui.get('outro-duration').disabled, true);
  await ui.next(linked);
  assert.match(ui.get('tail-match').textContent, /片尾时长.*试算/);
  assert.equal(ui.get('outro-duration').readOnly, false);
  assert.deepEqual(ui.writes, []);
});

test('other works offer each stored duration once and picking one edits only the current draft', async t => {
  const ui = mount(t, linked, {outro: {kind: 'tail', seconds: 88}},
    {'episode-2': {outro: {kind: 'fixed', start: 1000, end: 1088}}});
  await settle();
  assert.equal(ui.get('other-outro-durations').hidden, true);
  await ui.next({...localLinked, binding: 'other-player', draftTarget: 'other-draft'});
  const choices = ui.get('other-outro-durations');
  const options = [...choices.querySelectorAll('button')];
  assert.equal(choices.hidden, false);
  assert.deepEqual(options.map(item => item.value), ['01:28']);
  assert.equal(ui.get('outro-duration').value, '');
  assert.equal(ui.get('save').disabled, true);
  choices.open = true;
  options[0].click();
  assert.equal(choices.open, false);
  assert.equal(ui.get('outro-duration').value, '01:28');
  assert.equal(ui.get('outro-start').value, '18:32');
  assert.equal(choices.ownerDocument.activeElement, ui.get('outro-duration'));
  assert.deepEqual(ui.writes, []);
});

test('clearing a fractional fixed end preserves the exact start when following End', async t => {
  const video = {...linked, media: {...linked.media, duration: 1200.8}};
  const ui = mount(t, video, {}, {'episode-1': {outro: {kind: 'fixed', start: 1112.4, end: 1200.5}}});
  await settle();
  ui.get('clear-outro-end').click();
  assert.equal(ui.get('outro-duration').value, '88.4');
  assert.equal(ui.get('outro-start').value, '18:32');
  assert.equal(ui.get('outro-end').value, 'End');
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes.at(-1).rules.outro, {kind: 'tail', seconds: 88.4});
});

test('a historical tail shorter than the actual fractional duration can be saved', async t => {
  const ui = mount(t, linked, {outro: {kind: 'tail', seconds: 90.1}});
  await settle();
  const video = {...localLinked, binding: 'other', draftTarget: 'other', media: {...linked.media, duration: 90.8}};
  await ui.next(video);
  ui.get('other-outro-durations').querySelector('button[value="90.1"]').click();
  assert.equal(ui.get('save').disabled, false);
  assert.equal(ui.get('outro-start').value, '00:00');
  assert.equal(ui.get('outro-start-slider').dataset.unset, 'false');
  ui.get('save').click();
  await settle();
  const rule = ui.writes.at(-1).rules.outro;
  assert.deepEqual(rule, {kind: 'tail', seconds: 90.1});
  assert.ok(Math.abs(resolveInterval(rule, 90.8).start - 0.7) < 1e-12);
  for (const value of ['90.8', '90.9']) {
    ui.edit('outro-duration', value);
    assert.equal(ui.get('save').disabled, true);
    assert.equal(ui.get('outro-duration').getAttribute('aria-invalid'), 'true');
  }
});

test('entering a whole-second start uses the displayed whole-second End', async t => {
  const ui = mount(t, {...linked, media: {...linked.media, duration: 1243.563}});
  await settle();
  ui.edit('outro-start', '19:15');
  assert.equal(ui.get('outro-duration').value, '01:28');
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes.at(-1).rules.outro, {kind: 'tail', seconds: 88});
});

test('setting the start before replacing a fractional End saves the displayed fixed endpoints', async t => {
  const ui = mount(t, {...linked, media: {...linked.media, duration: 472.70399999999995}});
  await settle();
  ui.get('outro-start').focus();
  ui.edit('outro-start', '07:05');
  ui.get('outro-start').blur();
  ui.edit('outro-end', '07:14');
  assert.equal(ui.get('outro-duration').value, '00:09');
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes.at(-1).rules.outro, {kind: 'fixed', start: 425, end: 434});
});

test('adjacent intro and outro remain adjacent after binding a fractional End', async t => {
  const video = {...localLinked, media: {...linked.media, duration: 90.1}};
  const ui = mount(t, video, {intro: {kind: 'fixed', start: 5, end: 36}, outro: {kind: 'fixed', start: 36, end: 80}});
  await settle();
  ui.get('clear-outro-end').click();
  assert.equal(ui.get('outro-start').value, '00:36');
  assert.equal(ui.get('outro-duration').value, '54.1');
  assert.equal(ui.get('save').disabled, false);
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.writes.at(-1).rules.outro, {kind: 'tail', seconds: 54.1});
  ui.edit('outro-duration', '54.2');
  assert.equal(ui.get('save').disabled, true);
  assert.match(ui.get('edit-status').textContent, /重叠/);
});

test('ordinary web video opts into next only for the current video', async t => {
  const context = {seriesKey: 'web:opaque', episodeKey: 'video1', title: 'video.example', line: 'web'};
  const ui = mount(t, {...linked, context});
  await settle();
  assert.equal(ui.get('work').textContent, context.title);
  assert.equal(ui.get('context').textContent, '当前视频');
  const next = ui.get('rule-next');
  assert.equal(next.checked, false);
  assert.equal(next.disabled, false);
  assert.equal(ui.get('save').disabled, true);
  assert.equal(ui.get('summary-next').classList.contains('vas-sr'), false);
  assert.match(ui.get('summary-next').textContent, /播完.*唯一.*同源.*下一集/);
  next.click();
  assert.match(ui.get('scope-help').textContent, /自动下一集 · 当前视频/);
  ui.get('save').click();
  await settle();
  assert.deepEqual(ui.batches, [[{field: 'next', scope: 'episode', op: 'set', rule: true}]]);
  assert.equal(next.checked, true);
  assert.doesNotMatch(ui.get('summary-next').textContent, /本集|作品默认|iYF/);
  await ui.next({...linked, binding: 'other', context: {...context, episodeKey: 'video2'}});
  assert.equal(next.checked, false);
});

test('ordinary web unavailable reasons explain why controls are locked', async t => {
  const ui = mount(t, linked);
  await settle();
  for (const [reason, expected] of [['web-no-video', /未找到视频/], ['web-ambiguous', /多个视频/],
    ['web-loading', /加载/], ['web-not-vod', /点播/]]) {
    await ui.next({state: 'unavailable', reason});
    assert.match(ui.get('page-status').textContent, expected);
    assert.equal(ui.get('rule-next').disabled, true);
  }
});

test('ordinary web video ignores work defaults in the sidebar', async t => {
  const context = {seriesKey: 'web:opaque', episodeKey: 'video1', title: 'video.example', line: 'web'};
  const ui = mount(t, {...linked, context}, {next: true, intro: {kind: 'fixed', start: 0, end: 30}});
  await settle();
  assert.equal(ui.get('rule-next').checked, false);
  assert.doesNotMatch(ui.get('record-rules').textContent, /作品默认|00:30/);
  assert.match(ui.get('record-rules').textContent, /当前视频未保存/);
});
