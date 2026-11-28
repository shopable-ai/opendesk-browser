import assert from 'node:assert/strict';
import test from 'node:test';
import {setImmediate} from 'node:timers/promises';
import {createPageModifierRuntime} from '../src/page/runtime.js';
import {PAGE_STATUS_OPERATION} from '../src/rules.js';
import {config, domFixture, rule} from './dom-fixture.mjs';

function fixture(t, initial, {holdInitial = false} = {}) {
  const f = domFixture(t);
  const handlers = new Set();
  let etag = 0, value = initial, active = true;
  let reads = 0, held, failure, revoked = false;
  let cleaned;
  const disposers = [];
  const ui = {
    active: () => active,
    onDispose: disposer => disposers.push(disposer),
    destroy() {
      if (!active) return;
      active = false;
      cleaned = Promise.all(disposers.map(dispose => dispose()));
    },
  };
  const bridge = {
    storage: {async get(args) {
      assert.deepEqual(args, {key: 'rules', withEtag: true});
      reads++;
      if (revoked) throw Object.assign(new Error('Page grant revoked'), {code: 'E_PAGE_AUTHORIZATION'});
      if (failure) { const next = failure; failure = null; throw next; }
      const snapshot = structuredClone({value, etag: String(etag)});
      if (held) {
        const gate = held;
        held = null;
        await gate;
      }
      return snapshot;
    }},
    onRequest(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
  };
  function holdNextRead() {
    let release;
    held = new Promise(resolve => { release = resolve; });
    return release;
  }
  const releaseInitial = holdInitial ? holdNextRead() : null;
  const runtime = createPageModifierRuntime({...f, bridge, ui});
  async function close() {
    ui.destroy();
    await f.drain();
    await cleaned;
  }
  t.after(close);
  return {...f, runtime, handlers, close,
    text: () => f.$('main').textContent,
    request: (operation = PAGE_STATUS_OPERATION) => [...handlers][0]({operation}),
    async poll(delay = 1000) {
      assert(await f.turn(delay), 'scheduled poll');
      await setImmediate();
      return f.drain();
    },
    save(next) { value = next; etag++; },
    revoke() { revoked = true; },
    failOnce() { failure = new Error('Temporary bridge interruption'); },
    holdNextRead, releaseInitial,
    readCount: () => reads,
  };
}

test('private policy polling restores site/global pause and resumes by exact hostname', async t => {
  const f = fixture(t, null);
  assert.deepEqual(await f.runtime.ready, {state: 'ready', enabled: false});
  assert.equal(f.text(), 'Apple');

  const local = rule('Apple', 'Google', 0, {scope: 'hostname', hostname: 'example.test'});
  const foreign = rule('Google', 'OpenAI', 1, {scope: 'hostname', hostname: 'www.example.test'});
  const enabled = config(local, foreign);
  f.save(enabled);
  await f.poll();
  assert.deepEqual(f.request(), {state: 'ready', enabled: true});
  assert.equal(f.text(), 'Google');

  f.save({...enabled, pausedHosts: ['example.test']});
  await f.poll(); // A save from another UI/page needs no direct notification.
  assert.equal(f.text(), 'Apple');

  f.save({...enabled, pausedHosts: ['www.example.test']});
  await f.poll();
  assert.equal(f.text(), 'Google');
  f.save({...enabled, enabled: false});
  await f.poll();
  assert.equal(f.text(), 'Apple');
  f.save(enabled);
  await f.poll();
  assert.equal(f.text(), 'Google');
  await f.close();
  assert.equal(f.text(), 'Apple');
  assert.equal(f.handlers.size, 0);
  assert.equal(f.timers.size, 0);
});

test('a hung policy read restores text, ignores its stale result and keeps at most one read pending', async t => {
  const f = fixture(t, config(rule('Apple', 'Pear')));
  await f.runtime.ready;
  await f.drain();
  const release = f.holdNextRead();
  assert(await f.turn(1000));
  f.save({...config(rule('Apple', 'Pear')), enabled: false});
  assert(await f.turn(3000));
  await f.drain();
  assert.equal(f.text(), 'Apple');
  f.$('main').append(' Apple');
  await f.drain();
  assert.equal(f.text(), 'Apple Apple');
  assert.deepEqual(f.request(), {state: 'unavailable', enabled: false});
  assert.throws(() => f.request('rules.refresh'), /E_PAGE_MODIFIER_OPERATION/);
  assert.equal(f.timers.size, 0);
  assert.equal(f.readCount(), 2);
  release();
  await setImmediate();
  await f.drain();
  assert.equal(f.text(), 'Apple Apple');
  assert.deepEqual(f.request(), {state: 'unavailable', enabled: false});
  await f.poll(2000);
  assert.equal(f.readCount(), 3);
  assert.deepEqual(f.request(), {state: 'ready', enabled: false});
  assert.equal(f.text(), 'Apple Apple');
  f.save(config(rule('Apple', 'Plum')));
  await f.poll();
  assert.equal(f.text(), 'Plum Plum');
});

test('initial timeout settles readiness without creating more pending requests', async t => {
  const f = fixture(t, config(rule('Apple', 'Pear')), {holdInitial: true});
  assert(await f.turn(3000));
  assert.deepEqual(await f.runtime.ready, {state: 'unavailable', enabled: false});
  assert.equal(f.text(), 'Apple');
  assert.equal(f.readCount(), 1);
  assert.equal(f.timers.size, 0);
  await f.close();
  f.releaseInitial();
  await setImmediate();
  assert.equal(f.timers.size, 0);
});

test('unsupported page requests do not read storage, authorization rejection restores and stops', async t => {
  const f = fixture(t, config(rule('Apple', 'Pear')));
  await f.runtime.ready;
  await f.drain();
  assert.equal(f.text(), 'Pear');
  assert.throws(() => f.request('other.write'), /E_PAGE_MODIFIER_OPERATION/);
  assert.deepEqual(f.request(PAGE_STATUS_OPERATION), {state: 'ready', enabled: true});
  assert.equal(f.readCount(), 1);
  f.revoke();
  await f.poll();
  assert.equal(f.text(), 'Apple');
  assert.equal(f.handlers.size, 0);
  assert.equal(f.timers.size, 0);
});

test('a read completing after disposal cannot reapply text or resubscribe', async t => {
  const f = fixture(t, config(rule('Apple', 'Pear')));
  await f.runtime.ready;
  await f.drain();
  const release = f.holdNextRead();
  f.save(config(rule('Apple', 'Plum')));
  assert(await f.turn(1000));
  await f.close();
  release();
  await setImmediate();
  f.$('main').append(' Apple');
  assert.equal(await f.drain(), 0);
  assert.equal(f.text(), 'Apple Apple');
  assert.equal(f.handlers.size, 0);
  assert.equal(f.timers.size, 0);
});

test('invalid policy clears effects until a later approved read returns valid settings', async t => {
  const f = fixture(t, config(rule('Apple', 'Pear')));
  await f.runtime.ready;
  await f.drain();
  f.save({enabled: 'invalid', pausedHosts: [], rules: []});
  await f.poll();
  assert.deepEqual(f.request(), {state: 'unavailable', enabled: false});
  assert.equal(f.text(), 'Apple');
  assert.equal(f.handlers.size, 1);
  f.save(config(rule('Apple', 'Plum')));
  await f.poll(2000);
  assert.equal(f.text(), 'Plum');
});

test('a transient read failure restores text and retries the same ETag after authorization', async t => {
  const f = fixture(t, config(rule('Apple', 'Pear')));
  await f.runtime.ready;
  await f.drain();
  f.failOnce();
  await f.poll();
  assert.deepEqual(f.request(), {state: 'unavailable', enabled: false});
  assert.equal(f.text(), 'Apple');
  await f.poll(2000);
  assert.equal(f.text(), 'Pear');
  assert.equal(f.readCount(), 3);
});

test('cosmetic and unrelated hostname edits do no DOM work, while designMode pauses an unchanged policy', async t => {
  const local = rule('Apple', 'Pear');
  const f = fixture(t, config(local));
  await f.runtime.ready;
  await f.drain();
  f.save({...config({...local, name: 'Friendly label'}), pausedHosts: ['other.test']});
  assert.equal(await f.poll(), 0);
  assert.equal(f.text(), 'Pear');
  f.doc.designMode = 'on';
  await f.poll();
  assert.equal(f.text(), 'Apple');
  f.doc.designMode = 'off';
  await f.poll();
  assert.equal(f.text(), 'Pear');
});
