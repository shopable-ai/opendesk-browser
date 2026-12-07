import assert from 'node:assert/strict';
import test from 'node:test';
import {EMPTY, cleanRules, INTRO_GROUP_SCOPE, OUTRO_GROUP_SCOPE, readScope, resolveInterval, resolveRules, saveScope, updateScope, validateRules} from '../src/rules.js';

const intro = {kind: 'fixed', start: 30, end: 90};
const outro = {kind: 'tail', seconds: 90};
const one = {seriesKey: 'local:series:season-1', episodeKey: '1'};
const two = {...one, episodeKey: '2'};

test('an episode can disable only intro, keeping future default changes and other episodes independent', () => {
  const defaults = {intro, outro, next: true};
  const data = updateScope(EMPTY, one, 'series', defaults);
  const overridden = updateScope(data, one, 'episode', {intro: null});
  assert.deepEqual(resolveRules(overridden, one), {...defaults, intro: null});
  assert.deepEqual(resolveRules(overridden, two), defaults);
  const newDefaults = updateScope(overridden, one, 'series', {...defaults, next: false});
  assert.deepEqual(resolveRules(newDefaults, one), {...defaults, intro: null, next: false});
  const inherited = updateScope(newDefaults, one, 'episode', {});
  assert.deepEqual(resolveRules(inherited, one), resolveRules(inherited, two));
  assert.deepEqual(resolveRules(data, one), defaults);
});

test('relative outro is recomputed for each source and cannot process an unknown duration', () => {
  assert.deepEqual(resolveInterval(outro, 45 * 60), {start: 43 * 60 + 30, end: 45 * 60});
  assert.deepEqual(resolveInterval(outro, 48 * 60), {start: 46 * 60 + 30, end: 48 * 60});
  for (const duration of [NaN, Infinity, 0, 90, 89]) assert.equal(resolveInterval(outro, duration), null);
  for (const duration of [2700, 2880]) {
    assert.deepEqual(resolveInterval({kind: 'fixed', start: 2510, end: 2610}, duration), {start: 2510, end: 2610});
  }
});

test('automatic scope keeps existing episode exceptions and does not extend unverified rules to the season', () => {
  const local = {...one, season: 'season-1'};
  const data = updateScope(EMPTY, local, 'episode', {next: false});
  assert.equal(saveScope(EMPTY, local), 'series');
  assert.equal(saveScope(data, local), 'episode');
  assert.equal(saveScope(data, {...two, season: local.season}), 'series');
  assert.equal(saveScope(EMPTY, one), 'episode');
  assert.equal(saveScope(EMPTY, {...local, seriesKey: 'iyf:unverified'}), 'episode');
});

test('an iYF episode-only outro leaves its neighbor and the historical work default untouched', () => {
  const source = {seriesKey: 'iyf:serial', episodeKey: 'source'};
  const neighbor = {...source, episodeKey: 'neighbor'};
  const historical = {outro: {kind: 'tail', seconds: 75}};
  const local = {outro: {kind: 'tail', seconds: 88}};
  const before = updateScope(EMPTY, source, 'series', historical);
  const scope = saveScope(before, source);
  assert.equal(scope, 'episode');
  const saved = cleanRules(updateScope(before, source, scope, local));
  assert.deepEqual(readScope(saved, source, 'series'), historical);
  assert.deepEqual(resolveRules(saved, source), local);
  assert.deepEqual(readScope(saved, neighbor, 'episode'), {});
  assert.deepEqual(resolveRules(saved, neighbor), {});
});

test('an explicit verified outro group recalculates End by episode and respects a local override', () => {
  const source = {seriesKey: 'iyf:serial', episodeKey: 'source', outroGroup: 'verified-edition'};
  const neighbor = {...source, episodeKey: 'neighbor'};
  const rule = {outro: {kind: 'tail', seconds: 88}};
  const legacy = updateScope(EMPTY, source, 'series', {outro, next: true});
  const saved = cleanRules(updateScope(legacy, source, OUTRO_GROUP_SCOPE, rule));
  assert.deepEqual(resolveRules(saved, source), rule);
  assert.deepEqual(resolveRules(saved, neighbor), rule);
  assert.deepEqual(readScope(saved, neighbor, 'episode'), {});
  assert.deepEqual(resolveInterval(resolveRules(saved, source).outro, 472.448), {start: 384.448, end: 472.448});
  assert.deepEqual(resolveInterval(resolveRules(saved, neighbor).outro, 472.704), {start: 384.704, end: 472.704});
  assert.deepEqual(resolveRules(saved, {...neighbor, outroGroup: undefined}), {});
  const overridden = updateScope(saved, neighbor, 'episode', {outro: null});
  assert.deepEqual(resolveRules(overridden, neighbor), {outro: null});
  assert.deepEqual(resolveRules(overridden, source), rule);
  assert.throws(() => updateScope(saved, source, OUTRO_GROUP_SCOPE, {intro}));
  assert.throws(() => updateScope(saved, source, OUTRO_GROUP_SCOPE, {outro: intro}));
  assert.deepEqual(updateScope(saved, source, OUTRO_GROUP_SCOPE, {}), legacy);
});

test('a compatible iYF episode inherits only the explicitly shared intro', () => {
  const source = {seriesKey: 'iyf:serial', episodeKey: '454', introGroup: 'verified-intro'};
  const neighbor = {...source, episodeKey: '455'};
  const local = {kind: 'fixed', start: 0, end: 118};
  const legacy = updateScope(EMPTY, source, 'series', {intro, outro});
  const single = updateScope(legacy, source, 'episode', {intro: local});
  assert.deepEqual(resolveRules(single, neighbor), {});
  const saved = cleanRules(updateScope(single, source, INTRO_GROUP_SCOPE, {intro: local}));
  assert.deepEqual(readScope(saved, neighbor, 'episode'), {});
  assert.deepEqual(resolveRules(saved, neighbor), {intro: local});
  assert.deepEqual(resolveRules(saved, {...neighbor, introGroup: undefined}), {});
  assert.deepEqual(resolveRules(updateScope(saved, neighbor, 'episode', {intro: null}), neighbor), {intro: null});
  assert.throws(() => updateScope(saved, source, INTRO_GROUP_SCOPE, {outro}));
  assert.throws(() => updateScope(saved, {...source, introGroup: undefined}, INTRO_GROUP_SCOPE, {intro}));
  assert.deepEqual(updateScope(saved, source, INTRO_GROUP_SCOPE, {}), single);
});

test('a disabled saved interval still overrides inherited playback settings and keeps its editable times', () => {
  const disabled = {...outro, enabled: false};
  const defaults = updateScope(EMPTY, one, 'series', {outro});
  const data = cleanRules(updateScope(defaults, one, 'episode', {outro: disabled}));
  assert.deepEqual(resolveRules(data, one).outro, disabled);
  assert.equal(resolveInterval(resolveRules(data, one).outro, 2700), null);
  assert.deepEqual(resolveInterval(resolveRules(data, two).outro, 2700), {start: 2610, end: 2700});
  assert.equal(validateRules({outro: disabled}, 89), null);
  assert.ok(validateRules({outro: {...disabled, seconds: 0}}, 2700));
});

test('invalid, overlapping and whole-episode skips are rejected before they can be saved', () => {
  assert.equal(validateRules({intro, outro}, 200), null);
  assert.ok(validateRules({intro, outro}, 150));
  assert.ok(validateRules({intro: {kind: 'fixed', start: 0, end: 90}, outro}, 180));
  assert.ok(validateRules({intro: {kind: 'fixed', start: 90, end: 30}}, 200));
  assert.ok(validateRules({intro, outro}, Infinity));
  assert.equal(validateRules({next: false}, Infinity), null);
});

test('persisted data fails closed and property names cannot inherit or change prototypes', () => {
  const own = JSON.parse('{"series":{"constructor":{"defaults":{"next":true},"episodes":{"constructor":{"next":false}}}}}');
  const data = cleanRules(own);
  const inherited = {seriesKey: 'constructor', episodeKey: 'toString'};
  assert.deepEqual(resolveRules(data, inherited), {next: true});
  assert.deepEqual(resolveRules(data, {...inherited, episodeKey: 'constructor'}), {next: false});
  assert.deepEqual(resolveRules(EMPTY, inherited), {});
  assert.deepEqual(resolveRules(cleanRules(updateScope(EMPTY, inherited, 'episode', {next: false})), inherited), {next: false});
  assert.throws(() => cleanRules({series: {s: {defaults: {next: 'false'}, episodes: {}}}}));
  assert.throws(() => cleanRules(JSON.parse('{"series":{"__proto__":{"defaults":{},"episodes":{}}}}')));
  assert.throws(() => cleanRules({series: {s: {defaults: Object.create({next: true}), episodes: {}}}}));
  assert.equal(Object.getPrototypeOf(data.series), Object.prototype);
});
