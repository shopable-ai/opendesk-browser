import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import project from '../package.json' with {type: 'json'};
import tool from '../tool.config.json' with {type: 'json'};
import {identifyWebPlayer, webDestination} from '../src/page/web-player.js';
import {applyRuleChanges, cleanRules, EMPTY, resolveRules, ruleSource, updateScope} from '../src/rules.js';

const href = 'https://watch.example/play?v=one&signature=secret';
const source = 'https://media.example/movie.mp4?token=private';
function setup(t, url = href) {
  const {window} = new JSDOM('<main></main>', {url});
  t.after(() => window.close());
  const {document} = window;
  function add(width = 640, height = 360) {
    const media = document.createElement('video');
    document.querySelector('main').append(media);
    media.getBoundingClientRect = () => ({width, height});
    media.checkVisibility = () => true;
    for (const [key, value] of Object.entries({videoWidth: 640, videoHeight: 360, currentSrc: source,
      readyState: 2, duration: 12, currentTime: 0, paused: true, ended: false, error: null, srcObject: null})) {
      Object.defineProperty(media, key, {value, writable: true});
    }
    return media;
  }
  return {add, read: () => identifyWebPlayer(document, window.location.href), window};
}

test('the reviewed module covers both web schemes without requiring a wildcard grant or entering frames', () => {
  const rules = project.opendesk.pageRules;
  assert.deepEqual(rules.matches.toSorted(), ['http://*/*', 'https://*/*']);
  assert.deepEqual(rules.excludeMatches, []);
  assert.equal(rules.allFrames, false);
  assert.equal(rules.world, 'USER_SCRIPT');
  assert.equal(tool.pageModule.siteAccess, 'per-document');
});

test('an unmarked HTTP or HTTPS video needs no playlist or series metadata', t => {
  for (const url of [href, 'http://training.example:8080/lesson/3']) {
    const {read, add} = setup(t, url);
    assert.equal(read().reason, 'web-no-video');
    const media = add();
    assert.equal(read().media, media);
    const {context} = read();
    assert.equal(context.title, new URL(url).hostname);
    assert.equal(context.seriesKey, webDestination(url).seriesKey);
    assert.match(context.seriesKey, /^web:/);
    assert.ok(!context.season && !context.episode);
    assert.doesNotMatch(JSON.stringify(context), /secret|movie|media.example|private|https?:/);
    media.paused = false;
    assert.deepEqual(read().context, context);
  }
});

test('ignore ads, loops used as previews and hidden elements, stop on competing players', t => {
  const {read, add} = setup(t);
  add().hidden = true;
  add().className = 'video-ad';
  const preview = add();
  preview.loop = preview.muted = preview.autoplay = true;
  add(0, 0);
  assert.equal(read().reason, 'web-no-video');
  const primary = add();
  add(120, 68);
  assert.equal(read().media, primary);
  const second = add();
  assert.equal(read().reason, 'web-ambiguous');
  primary.paused = false;
  assert.equal(read().media, primary);
  second.paused = false;
  assert.equal(read().reason, 'web-ambiguous');
  second.remove();
  primary.parentElement.className = 'ad-showing';
  assert.equal(read().reason, 'web-no-video');
});

test('a pause or genuine end retains the last playing media only on the same route and source', t => {
  const {read, add, window} = setup(t);
  const first = add(), second = add();
  first.paused = false;
  const previous = read();
  first.paused = true;
  const follow = () => identifyWebPlayer(window.document, window.location.href, previous);
  assert.equal(follow().media, first);
  first.ended = true;
  assert.equal(follow().media, first);
  second.paused = false;
  assert.equal(follow().media, second);
  second.paused = true;
  first.currentSrc += 'changed';
  assert.equal(follow().reason, 'web-ambiguous');
  first.currentSrc = source;
  window.history.pushState({}, '', '/different');
  assert.equal(follow().reason, 'web-ambiguous');
});

test('a loading or live primary cannot silently select an unrelated smaller video', t => {
  const {read, add} = setup(t);
  const media = add();
  add(160, 90);
  for (const [key, value] of [['duration', NaN], ['duration', Infinity], ['duration', 0], ['currentSrc', ''],
    ['currentTime', NaN], ['videoWidth', 0], ['readyState', 0], ['error', {}], ['srcObject', {}]]) {
    const old = media[key];
    media[key] = value;
    assert.equal(read().state, 'unavailable', key);
    media[key] = old;
  }
  assert.equal(read().media, media);
});

test('rules survive stable reloads, never follow another route, source, origin or work default', t => {
  const {read, add, window} = setup(t);
  const media = add(), original = read().context;
  const intro = {kind: 'fixed', start: 0, end: 2};
  const before = updateScope(EMPTY, original, 'series', {intro, next: true});
  assert.deepEqual(resolveRules(before, original), {});
  assert.equal(ruleSource(before, original, 'intro'), 'none');
  const data = cleanRules(applyRuleChanges(before, original, [{field: 'intro', op: 'set', scope: 'episode', rule: intro}]));
  assert.throws(() => applyRuleChanges(data, original, [{field: 'next', op: 'set', scope: 'series', rule: true}]));
  const reload = setup(t);
  reload.add();
  assert.deepEqual(resolveRules(data, reload.read().context), {intro});
  for (const url of ['https://other.example/play?v=one&signature=secret', 'http://watch.example/play?v=one&signature=secret']) {
    const other = setup(t, url);
    other.add();
    assert.deepEqual(resolveRules(data, other.read().context), {});
  }
  for (const route of ['/other', '/play?v=two', '/play#episode-3']) {
    window.history.pushState({}, '', route);
    assert.deepEqual(resolveRules(data, read().context), {});
  }
  window.history.pushState({}, '', href);
  for (const src of [source + '2', 'blob:https://watch.example/session-a', 'blob:https://watch.example/session-b']) {
    media.currentSrc = src;
    assert.deepEqual(resolveRules(data, read().context), {});
  }
  media.currentSrc = source;
  media.duration = 30;
  assert.deepEqual(resolveRules(data, read().context), {});
  assert.doesNotMatch(JSON.stringify(data), /secret|watch.example|movie|private/);
});
