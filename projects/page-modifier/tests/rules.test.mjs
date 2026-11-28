import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compileRules, emptyConfig, LIMITS, normalizeConfig, normalizeHostname, previewRule} from '../src/rules.js';
import {resolveAppPageTarget} from '../../../src/ui/app-page-routes.js';

const rule = (override = {}) => ({id:'fruit', name:'', find:'Apple', replace:'Google', matchType:'literal',
  caseSensitive:false, enabled:true, scope:'all', hostname:'', order:0, ...override});
const config = (...rules) => ({...emptyConfig(), rules});
const apply = (config, text, hostname = 'example.test') => compileRules(config, hostname)(text);

test('literal replacement is global, treats regex characters and dollar references as text, and supports deletion', () => {
  const find = '[苹果]+.$(){}^?|\\';
  assert.deepEqual(previewRule(rule({find, replace:'$1 $& $$'}), find + find), {count:2, text:'$1 $& $$$1 $& $$'});
  assert.equal(apply(config(rule({replace:''})), 'APPLE 苹果 apple 12'), ' 苹果  12');
  assert.equal(apply(config(rule({caseSensitive:true})), 'APPLE / Apple'), 'APPLE / Google');
  assert.equal(apply(config(rule({find:'🫐', replace:'蓝莓'})), '🫐🫐'), '蓝莓蓝莓');
  assert.equal(apply(config(rule({find:' ', replace:''})), 'a b c'), 'abc');
});

test('stable IDs and execution order recalculate on edits, toggles and removal', () => {
  const a = rule();
  const b = rule({id:'search',find:'Google',replace:'OpenAI',order:1});
  const source = 'Apple · OpenAI';
  assert.equal(apply(config(b, a), source), 'OpenAI · OpenAI');
  assert.equal(apply(config({...b,order:0}, {...a,order:1}), source), 'Google · OpenAI');
  assert.equal(apply(config(a,{...b,enabled:false}), source), 'Google · OpenAI');
  assert.equal(apply(config(a), source), 'Google · OpenAI');
  assert.equal(apply(config(a,{...b,replace:'Search'}), source), 'Search · OpenAI');
  assert.deepEqual(normalizeConfig(config(b,a)).rules.map(rule => rule.id), ['fruit','search']);
  assert.throws(() => normalizeConfig(config(a,a)), {field:'id'});
});

test('site scope is exact and both pause levels return the original', () => {
  const a = rule({scope:'hostname',hostname:'EXAMPLE.TEST'});
  assert.equal(apply(config(a),'Apple','example.test'), 'Google');
  assert.equal(apply(config(a),'Apple','www.example.test'), 'Apple');
  assert.equal(apply({...config(rule()),pausedHosts:['example.test']},'Apple'), 'Apple');
  assert.equal(apply({...config(rule()),enabled:false},'Apple'), 'Apple');
  assert.equal(normalizeHostname('测试.example'), 'xn--0zwm56d.example');
  assert.equal(normalizeHostname('[::1]'), '[::1]');
  assert.equal(normalizeHostname('127.0.0.1'), '127.0.0.1');
  for (const invalid of ['host:80','//host','host/path','x@y','host\n','%61','[::1]x',
    'host!test','host..test','-host.test','a'.repeat(64) + '.test']) assert.equal(normalizeHostname(invalid), '');
});

test('regex counts and capture substitutions agree with native Unicode semantics within the supported grammar', () => {
  const patterns = [/(\w+) (\d+)/, /^(a+?)(a{0,3})(b?)$/, /(\p{L}+)-(\d+)/u, /(?:[A-Z]\d){1}/,
    /([\]])(\uD83D\uDE00)/u, /(\u{1F600})+(.)/u, /([αβ]+)([0-9]?)/u, /(a*)(b+?)(a?)/,
    /^(a+)(a+)(a{1,3})$/, /(a){0}b/, /\0(\x41)/u, /((a)(b))(c)/];
  const samples = ['Apple 42 Banana 9','aaaab','苹果-21 café-7','AB3Z1',']😀 x','😀😀b😀x','αα8βα1','abbaabba','aaaaaa','\0A','abcabc','a😀\n', ''];
  const replacements = ['$2:$1 $& $$','<$01-$2-$30-$90>', "$1$'$2", ''];
  for (const pattern of patterns) {
    if (pattern.source === '(?:[A-Z]\\d){1}' || pattern.source === '(\\u{1F600})+(.)' || pattern.source === '(a){0}b') continue;
    for (const caseSensitive of [true, false]) for (const sample of samples) for (const replace of replacements) {
      const expression = new RegExp(pattern.source, caseSensitive ? 'gu' : 'giu');
      assert.deepEqual(previewRule(rule({matchType:'regex',find:pattern.source,replace,caseSensitive}),sample),
        {count:[...sample.matchAll(expression)].length,text:sample.replace(expression,replace)}, String(pattern));
    }
  }
  assert.deepEqual(previewRule(rule({matchType:'regex',find:/(\w+) (\d+)/.source,replace:'$2:$1'}),'id 43 test 5'),
    {count:2,text:'43:id 5:test'});
});

test('denies invalid, empty, unsupported or over-budget regular expressions even when a rule is disabled', () => {
  for (const find of ['','(','*','a*','^$','(a+)+','(a){0}b','(a|b)','(?=a)a',/(a)\1/.source,'a{2049}', 'a'.repeat(33)]) {
    assert.throws(() => normalizeConfig(config(rule({enabled:false,matchType:'regex',find}))), {field:'find'}, find);
  }
  assert.throws(() => normalizeConfig(config(...Array.from({length:9},(_,i)=>rule({id:'rx'+i,matchType:'regex'})))),{field:'rules'});
  assert.equal(previewRule(rule({matchType:'regex',find:'a*a*a*a*a*a*a*b'}), 'a'.repeat(LIMITS.text)).count,0);
});

test('enforces real UTF-8 storage budget and prevents partial application on text or output overflow', () => {
  const wide = rule({name:'多'.repeat(60), find:'字'.repeat(160), replace:'各'.repeat(240)});
  assert.throws(() => normalizeConfig(config(...Array.from({length:10},(_,i)=>({...wide,id:'id'+i})))),{field:'bytes'});
  assert.throws(() => normalizeConfig(config(...Array.from({length:21},(_,i)=>rule({id:'id'+i})))),{field:'rules'});
  const expand = rule({find:'a',replace:'a'.repeat(240)});
  assert.throws(() => previewRule(expand,'a'.repeat(100)),{field:'replace'});
  assert.equal(apply(config(expand),'a'.repeat(100)), 'a'.repeat(100));
  const big = 'Apple'.repeat(500);
  assert.equal(apply(config(rule()),big),big);
  assert.throws(() => previewRule(rule(),big),{field:'sample'});
});

test('manager route is limited to the installed app own rules view without sections', () => {
  assert.deepEqual(resolveAppPageTarget('page-modifier',{view:'rules'}),{view:'rules'});
  assert.equal(resolveAppPageTarget('page-modifier',{view:'rules',section:'other'}), null);
  assert.equal(resolveAppPageTarget('page-modifier',{view:'scripts'}), null);
  assert.equal(resolveAppPageTarget('webflow',{view:'rules'}), null);
});
