import assert from 'node:assert/strict';
import test from 'node:test';
import {startAbFixture} from './page-import-ab-fixture.mjs';

test('B confirms its own test cookie and consumes each handoff ticket once', async t => {
  const {a, b, bOtherPort, prefix, close} = await startAbFixture();
  t.after(close);
  const readTicket = async response => {
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('set-cookie'), null);
    const ticket = (await response.text()).match(/name="ticket" value="([a-f0-9]{48})"/)?.[1];
    assert.ok(ticket);
    return ticket;
  };
  const post = (url, origin, ticket) => fetch(url, {
    method: 'POST', headers: {origin}, body: new URLSearchParams({ticket}), redirect: 'manual'
  });
  const observe = (origin, cookie = '') => fetch(origin + '/observe', {headers: {cookie}}).then(r => r.json());
  const assertNoWrite = (response, status) => {
    assert.equal(response.status, status);
    assert.equal(response.headers.get('set-cookie'), null);
  };
  const review = b + '/handoff/review';
  const confirm = b + '/handoff/confirm';
  const cancel = b + '/handoff/cancel';
  const start = await readTicket(await fetch(a));

  assertNoWrite(await post(review, b, start), 403);
  assertNoWrite(await post(a + '/handoff/review', a, start), 404);
  assertNoWrite(await post(bOtherPort + '/handoff/review', a, start), 404);
  const canceled = await readTicket(await post(review, a, start));
  assertNoWrite(await post(review, a, start), 410);
  assertNoWrite(await post(confirm, a, canceled), 403);
  assertNoWrite(await post(cancel, b, canceled), 200);
  assertNoWrite(await post(confirm, b, canceled), 410);
  assert.deepEqual((await observe(a)).received, []);
  assert.deepEqual((await observe(b)).received, []);

  const next = await readTicket(await fetch(a));
  const approved = await readTicket(await post(review, a, next));
  const outcomes = await Promise.all([post(confirm, b, approved), post(confirm, b, approved)]);
  const [written, replay] = outcomes.sort((left, right) => left.status - right.status);
  assert.equal(written.status, 303);
  assert.equal(written.headers.get('location'), '/');
  const name = prefix + '_target_handoff';
  const cookie = written.headers.get('set-cookie');
  assert.equal(cookie, name + '=synthetic-target_handoff; Path=/; HttpOnly; SameSite=Lax; Max-Age=600');
  assertNoWrite(replay, 410);
  assert.deepEqual((await observe(b, cookie.split(';')[0])).received, [{name, count: 1, expectedValue: true}]);
  assert.deepEqual((await observe(a)).received, []);
});
