// Run in the existing ego TaskSpace on the loopback test server (see dev/README.md).
// The caller supplies page and fixtureUrl. No interaction with an installed extension.
const assert = (await import('node:assert/strict')).default;
const start = new URL(fixtureUrl);
assert.equal(start.hostname, '127.0.0.1');
assert.equal(start.pathname, '/watch/ep-1');
const nextUrl = new URL('/watch/ep-2', start).href;
await page.goto(start.href);
assert.equal(await page.url(), start.href);
console.log(await page.snapshot());
const read = () => page.evaluate(() => request('video.snapshot'));
const first = await read();
assert.equal(first.media?.duration, 12);
assert.match(first.context.seriesKey, /^web:/);

async function save(changes) {
  const reply = await page.evaluate(async values => {
    const {binding} = await request('video.snapshot');
    const {etag} = await OpenDeskAppPage.storage.get({key: 'rules.v1'});
    return request('video.save', {binding, ifMatch: etag, changes: Object.entries(values).map(([field, rule]) =>
      rule === null ? {scope: 'episode', field, op: 'remove'} : {scope: 'episode', field, op: 'set', rule})});
  }, changes);
  assert.equal(reply.saved, true);
  const {media} = await read();
  assert.equal(media.paused, true);
  assert.equal(media.time, 0);
  await page.reload();
}
const play = () => page.evaluate(async () => {
  const video = document.querySelector('video');
  window.addEventListener('pagehide', () => sessionStorage.setItem('web-test-events', JSON.stringify(events)), {once: true});
  video.playbackRate = 2;
  await video.play();
});

await save({intro: {kind: 'fixed', start: 0, end: 2}, outro: {kind: 'tail', seconds: 2}, next: false});
await play();
await page.waitForFunction(() => document.querySelector('video').ended, undefined, {timeout: 12000});
const result = await read();
assert.equal(await page.url(), start.href);
assert.deepEqual(result.playbackRecord.events.filter(e => e.type === 'seek-result').map(e => [e.kind, e.status, e.to]),
  [['intro', 'confirmed', 2], ['outro', 'confirmed', 12]]);

for (const skip of [true, false]) {
  await page.goto(start.href);
  await save(skip ? {next: true} : {next: true, outro: null});
  await play();
  await page.waitForURL(nextUrl, {timeout: 15000});
  await page.waitForFunction(() => document.querySelector('video')?.currentTime > 1, undefined, {timeout: 8000});
  const arrival = await read();
  assert.equal(arrival.media.duration, 14);
  assert.equal(arrival.nextArrival?.state, 'playing');
  assert.equal(arrival.playbackRecord.rules.intro.source, 'none');
  const events = await page.evaluate(() => JSON.parse(sessionStorage.getItem('web-test-events')));
  assert.deepEqual(events.map(([type]) => type), skip ? ['play', 'seeked', 'seeked', 'ended'] : ['play', 'seeked', 'ended']);
  assert.ok(Math.abs(events[1][1] - 2) < 0.25);
  if (skip) assert.equal(events[2][1], 12);
  console.log({skip, events, next: arrival.nextArrival, position: arrival.media.time});
}
