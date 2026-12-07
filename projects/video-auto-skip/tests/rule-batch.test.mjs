import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {applyRuleChanges, cleanRules, EMPTY, INTRO_GROUP_SCOPE, OUTRO_GROUP_SCOPE, PLAYLIST_SCOPE, readScope,
  resolveInterval, resolveRules, ruleSource, RULES_KEY, updateScope, validateRuleBatch} from '../src/rules.js';

const context = {seriesKey: 'local:series:season-1', episodeKey: '1', season: 'season-1'};
const fixed = (start, end) => ({kind: 'fixed', start, end});
const set = (field, scope, rule, group) => ({field, scope, op: 'set', rule, ...(group && {group})});
const remove = (field, scope) => ({field, scope, op: 'remove'});

test('iYF playlist settings apply per field to other regular episodes in the same work', () => {
  const fromEpisode = {seriesKey: 'iyf:work', episodeKey: '468', iyfPlaylist: true};
  const episode469 = {...fromEpisode, episodeKey: '469'};
  const episode470 = {...fromEpisode, episodeKey: '470'};
  const before = updateScope(EMPTY, fromEpisode, 'series', {intro: fixed(0, 100)});
  const intro = fixed(0, 118);
  const outro = {kind: 'tail', seconds: 30};
  const changes = [set('intro', PLAYLIST_SCOPE, intro), set('outro', PLAYLIST_SCOPE, outro)];
  const saved = cleanRules(applyRuleChanges(before, fromEpisode, changes));
  assert.equal(validateRuleBatch(before, saved, fromEpisode, changes, 470), null);
  assert.deepEqual(saved.series[fromEpisode.seriesKey], {defaults: {intro: fixed(0, 100)}, episodes: {}, playlist: {intro, outro}});
  for (const [episode, duration] of [[episode469, 472], [episode470, 482]]) {
    const active = resolveRules(saved, episode);
    assert.deepEqual(active, {intro, outro});
    assert.equal(ruleSource(saved, episode, 'intro'), PLAYLIST_SCOPE);
    assert.equal(ruleSource(saved, episode, 'outro'), PLAYLIST_SCOPE);
    assert.deepEqual(resolveInterval(active.outro, duration), {start: duration - 30, end: duration});
  }
  const override = updateScope(saved, episode469, 'episode', {intro: null});
  assert.deepEqual(resolveRules(override, episode469), {intro: null, outro});
  assert.equal(ruleSource(override, episode469, 'intro'), 'episode');
  assert.equal(ruleSource(override, episode469, 'outro'), PLAYLIST_SCOPE);
  assert.deepEqual(resolveRules(override, episode470), {intro, outro});
  const edition = {...episode470, introGroup: 'verified-edition'};
  const edited = updateScope(override, edition, INTRO_GROUP_SCOPE, {intro: fixed(0, 99)});
  assert.equal(ruleSource(edited, edition, 'intro'), INTRO_GROUP_SCOPE);
  assert.deepEqual(resolveRules(edited, edition), {intro: fixed(0, 99), outro});
  const special = {...episode470, iyfPlaylist: false};
  assert.deepEqual(resolveRules(override, special), {});
  assert.deepEqual(resolveRules(override, {...episode470, seriesKey: 'iyf:other'}), {});
  assert.throws(() => applyRuleChanges(before, special, changes), {code: 'E_RULE_SCOPE'});
  assert.throws(() => applyRuleChanges(before, fromEpisode, [set('outro', PLAYLIST_SCOPE, fixed(420, 460))]), TypeError);
});

test('batch checks every destination against the original episode and verified group', () => {
  const before = updateScope(EMPTY, context, 'episode', {intro: fixed(0, 10)});
  const changes = [remove('intro', 'episode'), set('intro', 'series', fixed(0, 20))];
  assert.throws(() => applyRuleChanges(before, context, changes), {code: 'E_RULE_SCOPE'});
  const allowed = [changes[0], set('outro', 'series', fixed(170, 195))];
  assert.deepEqual(resolveRules(applyRuleChanges(before, context, allowed), context), {outro: fixed(170, 195)});
  assert.deepEqual(resolveRules(before, context), {intro: fixed(0, 10)});
  assert.throws(() => applyRuleChanges(before, context, [allowed[1], allowed[1]]), TypeError);

  const iyf = {seriesKey: 'iyf:series', episodeKey: '1', introGroup: 'verified-intro', outroGroup: 'verified-outro'};
  const intro = set('intro', INTRO_GROUP_SCOPE, fixed(0, 30), iyf.introGroup);
  const outro = set('outro', OUTRO_GROUP_SCOPE, {kind: 'tail', seconds: 20}, iyf.outroGroup);
  const grouped = applyRuleChanges(EMPTY, iyf, [intro, outro]);
  assert.deepEqual(resolveRules(grouped, iyf), {intro: intro.rule, outro: outro.rule});
  assert.throws(() => applyRuleChanges(EMPTY, iyf, [intro, {...outro, group: 'different'}]), {code: 'E_RULE_SCOPE'});
});

test('batch validates authored rules even when masked and leaves an independent old interval inactive', () => {
  const existing = {outro: fixed(210, 225)};
  const before = updateScope(EMPTY, context, 'episode', existing);
  const change = set('intro', 'episode', fixed(0, 20));
  const candidate = applyRuleChanges(before, context, [change]);
  assert.equal(validateRuleBatch(before, candidate, context, [change], 200), null);
  assert.deepEqual(resolveRules(candidate, context), {...existing, intro: change.rule});

  const masked = [set('intro', 'series', fixed(0, 210)), change];
  assert.ok(validateRuleBatch(before, applyRuleChanges(before, context, masked), context, masked, 200));
  const whole = [set('intro', 'episode', fixed(0, 180)), set('outro', 'episode', {kind: 'tail', seconds: 20})];
  assert.ok(validateRuleBatch(before, applyRuleChanges(before, context, whole), context, whole, 200));
});

test('video.save commits the final batch in one rules CAS and leaves failed batches unchanged', async t => {
  const {outputFiles: [module]} = await build({
    entryPoints: [fileURLToPath(new URL('../src/page/main.js', import.meta.url))],
    bundle: true,
    format: 'esm',
    write: false,
    plugins: [{name: 'page-ui-fixture', setup(builder) {
      builder.onResolve({filter: /^@opendesk\/ui$/}, () => ({path: 'ui', namespace: 'fixture'}));
      builder.onLoad({filter: /^ui$/, namespace: 'fixture'}, () => ({contents: 'export const createPageUI = () => globalThis.pageUIFixture;'}));
    }}],
  });
  const {default: main} = await import('data:text/javascript;base64,' + Buffer.from(module.contents).toString('base64'));
  const mount = new EventTarget();
  mount.top = mount;
  const media = Object.assign(new EventTarget(), {paused: true, duration: 200, currentTime: 0, currentSrc: 'fixture.mp4',
    closest: () => null, getClientRects: () => [{}], getBoundingClientRect: () => ({width: 0, height: 0})});
  const root = {dataset: {odSeries: 'series', odSeason: 'season-1', odEpisode: '1', odLine: 'primary', odOrder: '1', odTitle: 'Fixture'},
    querySelectorAll: () => [media]};
  const document = Object.assign(new EventTarget(), {querySelectorAll: () => [root], documentElement: {}});
  const writes = [];
  const records = new Map([[RULES_KEY, {value: updateScope(EMPTY, context, 'series', {intro: fixed(0, 80), outro: fixed(100, 120)}), etag: '0'}]]);
  let request, dispose, conflict = false;
  const bridge = {onRequest(handler) { request = handler; }, storage: {
    async get({key}) { return structuredClone(records.get(key) ?? {etag: '0'}); },
    async set({key, value, ifMatch}) {
      const etag = records.get(key)?.etag ?? '0';
      if (key === RULES_KEY) writes.push({value, ifMatch});
      if (ifMatch !== etag || key === RULES_KEY && conflict) return {state: 'conflict'};
      records.set(key, {value: structuredClone(value), etag: String(Number(etag) + 1)});
      return {saved: true};
    },
  }};
  const globals = {window: mount, document, location: {href: 'http://127.0.0.1/video-auto-skip-fixture/ep-1'},
    MutationObserver: class { observe() {} disconnect() {} }, OpenDeskAppPage: bridge,
    pageUIFixture: {host: {style: {setProperty() {}}}, onDispose(handler) { dispose = handler; }}};
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable: true});
    t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
  }
  try {
    assert.equal(main().state, 'ready');
    const {binding} = await request({operation: 'video.snapshot'});
    const save = payload => request({operation: 'video.save', payload: {binding, ifMatch: '0', ...payload}});
    const before = structuredClone(records.get(RULES_KEY));
    const intro = set('intro', 'series', fixed(0, 140));
    const outro = set('outro', 'series', fixed(150, 180));
    assert.deepEqual(await save({changes: [intro, {...outro, rule: fixed(150, 210)}]}), {state: 'invalid'});
    assert.deepEqual(await save({changes: [intro, {...outro, rule: fixed(130, 180)}]}), {state: 'invalid'});
    assert.deepEqual(await save({binding: 'stale', changes: [intro, outro]}), {state: 'binding-changed'});
    assert.deepEqual(await save({ifMatch: 'stale', changes: [intro, outro]}), {state: 'conflict'});
    assert.equal(writes.length, 0);
    assert.deepEqual(records.get(RULES_KEY), before);

    conflict = true;
    assert.deepEqual(await save({changes: [intro, outro]}), {state: 'conflict'});
    assert.equal(writes.length, 1);
    assert.deepEqual(records.get(RULES_KEY), before);
    conflict = false;
    assert.equal((await save({changes: [intro, outro]})).saved, true);
    assert.equal(writes.length, 2);
    assert.equal(writes[1].ifMatch, before.etag);
    assert.deepEqual(readScope(records.get(RULES_KEY).value, context, 'series'), {intro: intro.rule, outro: outro.rule});

    const episode = set('intro', 'episode', fixed(5, 10));
    const series = set('outro', 'series', fixed(170, 190));
    assert.equal((await save({ifMatch: '1', changes: [episode, series]})).saved, true);
    assert.equal(writes.length, 3);
    assert.deepEqual(resolveRules(records.get(RULES_KEY).value, context), {intro: episode.rule, outro: series.rule});
    const withOverride = structuredClone(records.get(RULES_KEY));
    assert.deepEqual(await save({ifMatch: '2', changes: [remove('intro', 'episode'), intro]}), {state: 'rejected'});
    assert.equal(writes.length, 3);
    assert.deepEqual(records.get(RULES_KEY), withOverride);
    assert.equal((await save({ifMatch: '2', scope: 'episode', rules: {intro: null}})).saved, true);
    assert.deepEqual(resolveRules(records.get(RULES_KEY).value, context), {intro: null, outro: series.rule});
  } finally {
    dispose?.();
  }
});
