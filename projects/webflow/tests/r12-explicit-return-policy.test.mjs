import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWebFlowTaskIntent,validateWebFlowTaskIntentV2,explicitNoReturn} from '../src/task-intent-contract.js';
import {assertWebFlowV2NoReturn,webFlowV2ReviewedArgs} from '../../../src/native-agent/webflow-v2-entry.js';
const base={protocol:'webflow.task.intent.v2',candidateId:'wf-r12-unique-test-0000000001',
  taskId:'chatgpt.conversation.create',args:{prompt:'独立任务',send:true}};
const parse=value=>validateWebFlowTaskIntentV2(JSON.stringify(value));
test('explicit no-return is separate from both B send values',()=>{
  for(const send of [true,false]){
    const parsed=parse({...base,args:{...base.args,send},returnMode:'none'});
    assert.equal(parsed.returnMode,'none');assert.equal(parsed.args.send,send);
    assert.equal(Object.hasOwn(parsed.args,'returnMode'),false);
    assert.equal(assertWebFlowV2NoReturn({...parsed,installation:{version:'0.2.2'}},{installed:true}),true);
  }
});
test('unsupported explicit modes fail closed, never fall back to legacy send',()=>{
  for(const returnMode of ['',null,true,0,'auto'])
    assert.throws(()=>parse({...base,returnMode}),{code:'E_WEBFLOW_RETURN_MODE_UNSUPPORTED'});
});
test('explicit draft/send require executed B and exact reviewed provider',()=>{
  for(const returnMode of ['draft','send']){
    const intent=parse({...base,returnMode});
    assert.equal(intent.returnMode,returnMode);
    assert.deepEqual(webFlowV2ReviewedArgs(intent),base.args);
    assert.throws(()=>webFlowV2ReviewedArgs(parse({...base,returnMode,args:{...base.args,send:false}})));
    assert.throws(()=>webFlowV2ReviewedArgs(parse({...base,returnMode,taskId:'baidu.search.top3'})));
  }
});
test('scope is narrow and requires actual boolean plus reviewed installation',()=>{
  for(const args of [{prompt:'x'},{prompt:'x',send:'true'},{prompt:'',send:false},{prompt:'x',send:true,phase:'prepare'}])
    assert.throws(()=>webFlowV2ReviewedArgs(parse({...base,args,returnMode:'none'})));
  assert.throws(()=>webFlowV2ReviewedArgs(parse({...base,taskId:'baidu.search.top3',returnMode:'none'})));
  assert.throws(()=>assertWebFlowV2NoReturn({...base,returnMode:'none',installation:{version:'0.3.0'}},{installed:true}));
});
test('V1/V2 legacy exact shapes stay compatible; duplicate or V1 mode is rejected',()=>{
  assert.equal(Object.hasOwn(parse(base),'returnMode'),false);
  const v1={...base,protocol:'webflow.task.intent.v1',targetUrl:'https://chatgpt.com/'};
  assert.equal(Object.hasOwn(validateWebFlowTaskIntent(JSON.stringify(v1)),'returnMode'),false);
  assert.throws(()=>validateWebFlowTaskIntent(JSON.stringify({...v1,returnMode:'none'})));
  assert.throws(()=>validateWebFlowTaskIntentV2(JSON.stringify({...base,returnMode:'none'}).replace('"returnMode":"none"','"returnMode":"none","returnMode":"send"')));
});


test('paragraph-compatible 0.2.3 admits only explicit none while 0.2.2 retains its modes',()=>{
  for(const version of ['0.2.2','0.2.3'])for(const send of [false,true])
    assert.equal(assertWebFlowV2NoReturn({...base,args:{...base.args,send},returnMode:'none',
      installation:{version}},{installed:true}),true);
  for(const returnMode of ['draft','send']){
    assert.equal(assertWebFlowV2NoReturn({...base,returnMode,installation:{version:'0.2.2'}},{installed:true}),false);
    assert.throws(()=>assertWebFlowV2NoReturn({...base,returnMode,installation:{version:'0.2.3'}},{installed:true}),
      {code:'E_WEBFLOW_RETURN_MODE_SCOPE'});
  }
});
