import assert from 'node:assert/strict';
import test from 'node:test';
import {mountTimeTrack} from '../src/time-track.js';

function fixture(suggestions = {}) {
  const node = () => {
    const attributes = new Map();
    return Object.assign(new EventTarget(), {setAttribute: (name, value) => attributes.set(name, String(value)),
      getAttribute: name => attributes.get(name)});
  };
  const handle = part => Object.assign(node(), {dataset: {endpoint: part}, focus() {}, setPointerCapture() {},
    closest() { return this; }});
  const ownerDocument = Object.assign(new EventTarget(), {defaultView: {}});
  const start = handle('start'), end = handle('end'), line = node();
  const track = Object.assign(node(), {ownerDocument, dataset: {},
    querySelector: selector => ({'.vas-track-line': line, '[data-endpoint=start]': start, '[data-endpoint=end]': end})[selector],
    getBoundingClientRect: () => ({left: 0, width: 256})});
  const template = {content: {firstElementChild: {cloneNode: () => track}}};
  let state = {range: [0, 58], start: 10, end: 40, suggestions, locked: false};
  let refreshes = 0;
  const commits = [];
  const mounted = mountTimeTrack(template, {append() {}}, {key: 'intro', format: String,
    commit(part, value) {
      commits.push([part, value]);
      delete state.suggestions[part];
      update({[part]: value});
    },
    refresh() {
      refreshes++;
      update();
    }});
  function update(patch) {
    state = {...state, ...patch};
    mounted.update(state);
  }
  function pointer(target, type, value, pointerId = 1, buttons = 1) {
    const event = new Event(type, {cancelable: true});
    Object.defineProperty(event, 'target', {value: start});
    Object.assign(event, {pointerId, pointerType: 'mouse', button: 0, buttons, clientX: 12 + 4 * value});
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  update();
  return {track, ownerDocument, start, commits, update, pointer, dispose: mounted.dispose,
    refreshes: () => refreshes};
}

test('fast release outside the track uses its final position and unfreezes the range', () => {
  const {track, ownerDocument, start, commits, update, pointer, refreshes} = fixture();
  assert.equal(pointer(track, 'pointerdown', 10), true);
  pointer(track, 'pointermove', 18);
  update({range: [0, 30]});
  assert.equal(start.getAttribute('aria-valuemax'), '39');
  pointer(ownerDocument, 'pointerup', 22, 2);
  assert.equal(refreshes(), 0);
  pointer(ownerDocument, 'pointerup', 24);
  pointer(ownerDocument, 'lostpointercapture', 24);
  assert.deepEqual(commits, [['start', 18], ['start', 24]]);
  assert.equal(refreshes(), 1);
  assert.equal(start.getAttribute('aria-valuemax'), '29');
  assert.equal(pointer(track, 'pointerdown', 46), true);
});

for (const type of ['pointercancel', 'lostpointercapture']) {
  test(type + ' clears the grip without adopting a suggestion', () => {
    const {track, ownerDocument, commits, pointer, refreshes} = fixture({start: 10});
    pointer(track, 'pointerdown', 10);
    pointer(ownerDocument, type, 20);
    pointer(ownerDocument, 'pointerup', 20);
    assert.deepEqual(commits, []);
    assert.equal(refreshes(), 1);
    assert.equal(pointer(track, 'pointerdown', 10), true);
    pointer(ownerDocument, 'pointerup', 10);
    assert.deepEqual(commits, [['start', 10]]);
  });
}

test('a locked track and a disposed track clear an active grip without committing', () => {
  const {track, ownerDocument, commits, update, pointer, dispose, refreshes} = fixture();
  pointer(track, 'pointerdown', 10);
  update({locked: true});
  pointer(ownerDocument, 'pointerup', 20);
  assert.equal(refreshes(), 1);
  update({locked: false});
  assert.equal(pointer(track, 'pointerdown', 10), true);
  dispose();
  pointer(ownerDocument, 'pointerup', 20);
  assert.deepEqual(commits, []);
  assert.equal(refreshes(), 1);
});

test('unpressed mouse movement clears a grip if its release event was missed', () => {
  const {track, ownerDocument, commits, pointer, refreshes} = fixture();
  pointer(track, 'pointerdown', 10);
  pointer(track, 'pointermove', 20);
  pointer(ownerDocument, 'pointermove', 30, 1, 0);
  pointer(track, 'pointermove', 35, 1, 0);
  assert.deepEqual(commits, [['start', 20]]);
  assert.equal(refreshes(), 1);
  assert.equal(pointer(track, 'pointerdown', 20), true);
});
