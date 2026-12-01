import assert from 'node:assert/strict';
import test from 'node:test';
import {accountRuleChangeMatches, applyAccountRuleChange, parseAccountRuleChange,
  projectAccountRuleChange, resolveAccountTimingRules} from '../src/account-rule-change.js';
import {EMPTY, resolveRules, updateScope} from '../src/rules.js';

const context = {seriesKey: 'iyf:synthetic-work', episodeKey: 'ep-A', title: 'Not cloud data', url: 'https://example.invalid/'};
const intro = {kind: 'fixed', start: 0, end: 45};
const outro = {kind: 'tail', seconds: 60, enabled: false};

test('only changed timing fields at the explicit save target leave the product adapter', () => {
  const change = projectAccountRuleChange({context, scope: 'episode', before: {intro, next: true},
    after: {intro: {...intro, end: 30}, outro, next: false}, editedFields: ['outro', 'next']});
  assert.deepEqual(change, {
    target: {scope: 'episode', seriesKey: context.seriesKey, episodeKey: context.episodeKey},
    changes: {outro: {op: 'set', rule: outro}},
  });
  assert.equal(projectAccountRuleChange({context, scope: 'episode', before: {intro, next: false},
    after: {intro: {...intro}, next: true}, editedFields: ['intro', 'next']}), null);
  assert.equal(projectAccountRuleChange({context, scope: 'episode', before: {}, after: {intro}, editedFields: []}), null);
  assert.throws(() => projectAccountRuleChange({context, scope: 'episode', before: {}, after: {intro}}), TypeError);
});

test('explicitly disabled inheritance and removing an override remain distinct', () => {
  const change = projectAccountRuleChange({context, scope: 'episode', before: {intro, outro}, after: {intro: null},
    editedFields: ['intro', 'outro']});
  assert.deepEqual(change.changes, {intro: {op: 'set', rule: null}, outro: {op: 'remove'}});

  const season = projectAccountRuleChange({context: {seriesKey: 'local:test-work:season-1', episodeKey: 'ep-a'},
    scope: 'series', before: {}, after: {outro}, editedFields: ['outro']});
  assert.deepEqual(season.target, {scope: 'series', seriesKey: 'local:test-work:season-1'});
});

test('successful reads use pending local fields and server fields, failed reads use confirmed local values', () => {
  const remoteOutro = {kind: 'tail', seconds: 10};
  const confirmedLocalRules = updateScope(EMPTY, context, 'episode', {intro});
  const newerIntro = {...intro, end: 33};
  const serverRules = updateScope(EMPTY, context, 'episode', {intro: newerIntro, outro: remoteOutro});
  const localChange = projectAccountRuleChange({context, scope: 'episode', before: {intro: newerIntro},
    after: {intro}, editedFields: ['intro']});
  const effective = (freshRules, pendingChanges) => resolveRules(resolveAccountTimingRules({
    serverRules: freshRules, confirmedLocalRules, pendingChanges,
  }), context);

  assert.deepEqual(effective(serverRules, [localChange]), {intro, outro: remoteOutro});
  assert.deepEqual(effective(serverRules, []), {intro: newerIntro, outro: remoteOutro});
  assert.deepEqual(effective(undefined, []), {intro});
  assert.deepEqual(effective(EMPTY, [localChange]), {intro});
});

test('readback verifies removal and inheritance blocking at the original scope', () => {
  const local = {seriesKey: 'local:test-work:season-1', episodeKey: 'ep-a'};
  const defaults = updateScope(EMPTY, local, 'series', {intro, outro});
  const before = updateScope(defaults, local, 'episode', {intro, outro});
  const change = projectAccountRuleChange({context: local, scope: 'episode', before: {intro, outro},
    after: {intro: null}, editedFields: ['intro', 'outro']});
  const observed = applyAccountRuleChange(before, change);

  assert.deepEqual(resolveRules(observed, local), {intro: null, outro});
  assert.equal(accountRuleChangeMatches(observed, change), true);
  assert.equal(accountRuleChangeMatches(defaults, change), false);
  assert.equal(accountRuleChangeMatches(updateScope(observed, local, 'episode', {intro: null, outro}), change), false);
});

test('rejects non-product data, invalid timing, raw URLs and an iYF series default', () => {
  const target = {scope: 'episode', seriesKey: context.seriesKey, episodeKey: context.episodeKey};
  const data = {target, changes: {intro: {op: 'set', rule: intro}}};
  for (const outsideScope of [
    {...data, accountId: 'b'},
    {...data, target: {...target, seriesKey: context.url}},
    {...data, target: {scope: 'series', seriesKey: context.seriesKey}},
    {...data, changes: {...data.changes, next: {op: 'set', rule: false}}},
    {...data, changes: {intro: {op: 'set', rule: outro}}},
    {...data, changes: {intro: {op: 'set', rule: {...intro, cookie: 'synthetic'}}}},
  ]) assert.throws(() => parseAccountRuleChange(outsideScope), TypeError);
});
