import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';

export const rule = (find, replace, order = 0, overrides = {}) => ({
  id: 'r' + order, find, replace, matchType: 'literal', caseSensitive: true,
  enabled: true, scope: 'all', hostname: '', order, ...overrides,
});
export const config = (...rules) => ({enabled: true, pausedHosts: [], rules});

export function domFixture(t, markup = '<main>Apple</main>') {
  const {window: win} = new JSDOM(markup, {url: 'https://example.test/start'});
  const doc = win.document;
  let sequence = 0;
  const timers = new Map();
  win.setTimeout = (callback, delay) => {
    const id = ++sequence;
    timers.set(id, {callback, delay});
    return id;
  };
  win.clearTimeout = id => timers.delete(id);
  t.after(() => win.close());

  async function turn(delay = 0) {
    await Promise.resolve(); // Let jsdom deliver actual MutationObserver records first.
    const entry = [...timers].find(([, timer]) => timer.delay === delay);
    if (!entry) return false;
    timers.delete(entry[0]);
    entry[1].callback();
    return true;
  }

  async function drain() {
    for (let turns = 0; turns < 2000; turns++) {
      if (!await turn()) return turns;
    }
    assert.fail('DOM work did not become idle');
  }

  return {win, doc, turn, drain, timers, $: selector => doc.querySelector(selector)};
}
