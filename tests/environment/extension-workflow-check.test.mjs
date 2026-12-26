import test from 'node:test';
import assert from 'node:assert/strict';
import {check, judge, replay, parseInput} from '../../scripts/extension-workflow-check.mjs';

const context = {entry:'page',candidate:'build-1',run:'run-1',level:'fixture'};
const results = {written:1, unchanged:true, opened:false};
const rule = {context,results};
const item = {id:'A-1',context,results,effect:'known'};
const spec = {checks:[{id:item.id,requires:rule}]};
const assess = (patch={}) => check(spec,{records:[{...item,...patch}]}).rows[0];

test('only matching fields in the declared scope pass, including false and zero',()=>{
  assert.equal(assess().status,'PASS');
  assert.equal(judge({context,results:{written:0}},{...item,results:{written:0}}).status,'PASS');
  assert.equal(assess({results:{...results,opened:0}}).status,'FAIL');
  assert.equal(assess({results:{...results,written:'1'}}).status,'FAIL');
});
test('an unknown side effect takes priority over blocks, missing fields and changed input',()=>{
  const r=assess({effect:'unknown',context:{run:'wrong'},results:null,blocked:true});
  assert.equal(r.status,'UNKNOWN_EFFECT');
  assert.match(r.next,/停止重发/);
  assert.equal(assess({blocked:true}).status,'BLOCKED');
  for (const effect of [undefined,'ok',{},false]) assert.equal(assess({effect}).status,'NOT_TESTED');
});
test('evidence may not cross entry, run, candidate or layer boundaries',()=>{
  for (const key of Object.keys(context)) {
    assert.equal(assess({context:{...context,[key]:'other'}}).status,'STALE');
    assert.equal(assess({context:{...context,[key]:null}}).status,'NOT_TESTED');
    assert.throws(()=>check({checks:[{id:item.id,requires:{...rule,context:{...context,[key]:''}}}]},{records:[item]}));
  }
});
test('claims without readback stay unverified, a known mismatch is visible',()=>{
  const gap=assess({results:{written:1,toast:true,opened:false}});
  assert.equal(gap.status,'NOT_TESTED');
  assert.deepEqual(gap.fields,['results.unchanged']);
  assert.equal(assess({results:{written:0}}).status,'FAIL');
  assert.equal(assess({context:{entry:'other'},results:{written:0}}).status,'STALE');
  for (const results of [[],null,{},false]) assert.equal(assess({results}).status,'NOT_TESTED');
});
test('a missing scenario fails the aggregate even when its neighbor passes',()=>{
  const report=check({checks:[...spec.checks,{id:'A-2',requires:rule}]},{records:[item]});
  assert.equal(report.ok,false);
  assert.deepEqual(report.rows.map(r=>r.status),['PASS','NOT_TESTED']);
  assert.equal(check(spec,{records:[]}).ok,false);
});
test('invalid specs, duplicate IDs, unrelated or synthetic records never pass',()=>{
  for (const records of [[item,item],[{...item,synthetic:true}],[{...item,id:''}],null]) {
    assert.throws(()=>check(spec,{records}));
  }
  assert.throws(()=>check(spec,{records:[item],synthetic:true}));
  for (const checks of [[],[...spec.checks,...spec.checks],[{id:'A',requires:{context,results:{}}}],
    [{id:'A',requires:{context,results:{foo:[1]}}}]]) assert.throws(()=>check({checks},{records:[]}));
});
test('synthetic agreement is distinct from the verdict of each example',()=>{
  const example={id:'T-1',observations:{...item,effect:'unknown'},expected:'UNKNOWN_EFFECT'};
  const suite={synthetic:true,groups:[{id:'T',requires:rule,examples:[example]}]};
  assert.equal(replay(suite).ok,true);
  assert.equal(replay(suite).rows[0].status,'UNKNOWN_EFFECT');
  example.expected='PASS';
  assert.equal(replay(suite).ok,false);
  assert.throws(()=>replay({...suite,synthetic:false}));
  assert.throws(()=>replay({...suite,groups:[]}));
  assert.throws(()=>replay({...suite,groups:[...suite.groups,{...suite.groups[0],id:'U'}]}));
});
test('raw JSON cannot hide duplicate keys or round an observation into a match',()=>{
  assert.throws(()=>parseInput('{"effect":"unknown","effect":"known"}'),/Duplicate/);
  assert.throws(()=>parseInput('{"nested":[{"x":0,"\\u0078":1}]}'),/Duplicate/);
  assert.throws(()=>parseInput('{"n":9007199254740993}'),/safe integers/);
  assert.throws(()=>parseInput('{"n":1.0000000000000001}'),/safe integers/);
  const row={str:'text "field":1',count:-3,rows:[{x:1},{x:2}]};
  assert.deepEqual(parseInput(JSON.stringify(row)),row);
});
test('unexpected records block success without concealing an uncertain action',()=>{
  const result=check(spec,{records:[{...item,effect:'unknown'},{...item,id:'extra'}]});
  assert.equal(result.ok,false);
  assert.deepEqual(result.unexpected,['extra']);
  assert.equal(result.rows[0].status,'UNKNOWN_EFFECT');
  assert.match(result.stop,/停止重发/);
  const mixed=assess({results:{written:0}});
  assert.deepEqual(mixed.wrong,['written']);
  assert.deepEqual(mixed.missing,['unchanged','opened']);
});
