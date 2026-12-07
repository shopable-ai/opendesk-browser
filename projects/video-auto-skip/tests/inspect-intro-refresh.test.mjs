import assert from 'node:assert/strict';
import test from 'node:test';
import {inspectIntroRefresh as inspect} from '../dev/inspect-intro-refresh.mjs';

function capture() {
  const row = (type, ms, at) => ({type, ms, at, episode:'one', media:1, paused:false, rate:1});
  return {
    before:{media:{url:'https://private.invalid/play?id=one'}},
    module:{matched:true, exactPackageSource:true, version:'1.0.0', headerVersion:'1.0.0'},
    assistantAttach:1, assistantTrace:{installedAt:1, writes:[{ms:990, from:50, to:42}]},
    events:[row('loadstart', 2, 0), row('seeking', 1000, 42), row('seeked', 1100, 42),
      row('toast-open', 1101, 42)],
    samples:Array.from({length:8}, (_, i) => row('sample', 1600+i*500, 42.5+i*0.5)),
    current:row('now', 5100, 46),
  };
}

test('requires four media seconds after this landing and keeps rule provenance unknown', () => {
  const t = capture();
  const r = inspect(t, 42);
  assert.equal(r.verdict, 'observed_chain');
  assert.equal(r.continuousMediaSeconds, 4);
  assert.equal(r.savedRule, 'unknown');
  assert.equal(inspect(t, 52).seekPair, 'unproven');
  t.samples.pop();
  assert.equal(inspect(t).fourSeconds, false);
});

test('hook scope distinguishes zero, absent, late attach, and identity mismatch', () => {
  const t = capture();
  t.assistantAttach = t.assistantTrace.installedAt = 950;
  assert.equal(inspect(t).verdict, 'partial');
  assert.equal(inspect(t).linkedWrite, true);
  t.assistantAttach = t.assistantTrace.installedAt = 990;
  assert.equal(inspect(t).assistantWrites, 'unknown');
  t.assistantTrace.writes = [];
  assert.equal(inspect(t).assistantWrites, 0);
  delete t.assistantTrace;
  assert.equal(inspect(t).assistantWrites, 'unknown');
  t.module.exactPackageSource = false;
  assert.equal(inspect(t).identity, 'unknown');
});

test('intervening seek or site setter invalidates pairing even at the same target', () => {
  for (const type of ['seeking','site-currentTime']) {
    const t = capture();
    t.events.splice(2, 0, {...t.events[1], type, ms:1050, value:42});
    assert.equal(inspect(t).verdict, 'competing_seek');
    assert.equal(inspect(t).seekPair, 'unproven');
  }
});

test('rejects gaps, jumps, backwards steps, pause, rate and binding changes', () => {
  for (const patch of [{ms:3101}, {at:60}, {at:41}, {paused:true}, {rate:2},
    {media:2}, {episode:'two'}, {ms:500}]) {
    const t = capture();
    Object.assign(t.samples[2], patch);
    assert.equal(inspect(t).fourSeconds, false, JSON.stringify(patch));
    if (patch.episode) assert.equal(inspect(t).verdict, 'wrong_episode');
  }
  const t = capture();
  t.events.push({...t.samples[2], type:'waiting'});
  assert.equal(inspect(t).fourSeconds, false);
});

test('uses playback rate, requires a timely toast, and emits only selected fields', () => {
  const t = capture();
  for (const r of [...t.events, ...t.samples, t.current]) r.rate = 2;
  for (const r of t.samples) r.at = 42 + (r.ms - 1100) / 500;
  t.current.at = t.samples.at(-1).at;
  assert.equal(inspect(t).continuousMediaSeconds, 8);
  t.events.at(-1).ms = 2200;
  t.events[0].stack = ['private.invalid'];
  assert.equal(inspect(t).linkedToast, false);
  assert.doesNotMatch(JSON.stringify(inspect(t)), /private\.invalid/);
});
