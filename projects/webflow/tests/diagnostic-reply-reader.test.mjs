import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {parseHTML} from 'linkedom';
import {inspectChatGPTEditsOnPage} from '../../../src/native-agent/workspace-chatgpt-core.js';

const url='https://chatgpt.com/c/diagnostic-serialized-reply';
const v2='webflow.task.intent.v2';
const legacy='opendesk.task.intent.v1';
const intent={protocol:v2,candidateId:'private-candidate',taskId:'private.task',args:{prompt:'private-prompt',send:false},returnMode:'none'};
const candidate=JSON.stringify(intent);
const fields={taskIntent:true,requireComplete:true,protocols:[v2]};

function fixture(){
  const {document}=parseHTML('<html><body><main><article data-message-author-role="user">private-user</article><article data-message-author-role="assistant" data-talvt-turn-state="complete"></article></main></body></html>');
  const answer=document.querySelector('[data-message-author-role="assistant"]');
  const add=(text,{label='opendesk-task',quoted=false,hidden=false,modern=false}={})=>{
    const template=document.createElement('div');
    template.innerHTML=modern?
      '<div data-code-block="true"><div data-markdown-copy="exclude"><div></div></div><div data-code-block-source="true"><code></code></div></div>':
      '<pre><code></code></pre>';
    const block=template.firstElementChild,code=block.querySelector('code');
    code.textContent=text;
    if(modern)block.querySelector('[data-markdown-copy] div').textContent=label;
    else code.className='language-'+label;
    if(hidden)block.setAttribute('hidden','');
    if(quoted){const quotation=document.createElement('blockquote');quotation.append(block);answer.append(quotation);}
    else answer.append(block);
  };
  const read=(options=fields)=>runInNewContext('('+inspectChatGPTEditsOnPage.toString()+')(options)',{
    options:{expectedUrl:url,...options},location:new URL(url),document,crypto:webcrypto,TextEncoder
  });
  return {answer,add,read};
}

test('trusted reader requires an unambiguous account control outside messages and a unique official answer ID',()=>{
  const h=fixture(),doc=h.answer.ownerDocument;
  h.add(candidate);
  doc.querySelector('article').setAttribute('data-message-id','user-id-1234');
  h.answer.setAttribute('data-message-id','answer-id-1234');
  const read=()=>h.read({...fields,readUserMessage:true});
  const button=doc.createElement('button');
  button.setAttribute('data-testid','accounts-profile-button');
  button.setAttribute('data-user-id','fixture-user');
  h.answer.append(button);
  assert.equal(read().accountIdentity,undefined);
  doc.body.append(button);
  assert.deepEqual(Array.from(read().accountIdentity),['fixture-user',null]);
  assert.equal(read().officialAssistantMessageId,'answer-id-1234');
  doc.body.append(button.cloneNode(true));
  assert.equal(read().accountIdentity,undefined);
  button.setAttribute('data-message-id','answer-id-1234');
  assert.equal(read().officialAssistantMessageId,undefined);
});

test('serialized Web Flow failures project only confirmed, closed diagnostic reasons',()=>{
  for(const [expected,setup,code='E_CHAT_FORMAT'] of [
    ['no-task-protocol',h=>{h.answer.textContent='private ordinary reply';}],
    ['no-task-protocol',h=>h.add('{"value":"private-example"}',{label:'json'})],
    ['quoted-task-protocol',h=>h.add(candidate,{quoted:true,modern:true})],
    ['no-task-protocol',h=>{h.answer.textContent='private reply';h.add(candidate,{quoted:true,hidden:true});}],
    ['missing-task-marker',h=>h.add(candidate,{label:'json'}),'E_CHAT_REQUEST_MARKER'],
    ['invalid-task-json',h=>h.add(candidate.slice(0,-1))],
    ['invalid-task-protocol',h=>h.add(JSON.stringify({...intent,protocol:'private.protocol'}))],
    ['invalid-task-fields',h=>h.add(JSON.stringify({...intent,targetUrl:'https://example.invalid/private'}))],
    ['multiple-task-blocks',h=>{h.add(candidate);h.add('{',{modern:true});},'E_EDIT_AMBIGUOUS'],
    [undefined,h=>h.add('{"protocol":"webflow.task.intent.v2"',{label:'json'}),'E_CHAT_REQUEST_MARKER']
  ]){
    const h=fixture();setup(h);
    const result=h.read();
    assert.equal(result.ok,false);assert.equal(result.error.code,code);assert.equal(result.diagnosticReason,expected);
    assert.doesNotMatch(JSON.stringify(result),/private|https:|candidateId|turnKey|answerKey/u);
  }
});

test('one marked independent Web Flow block wins over quoted and unmarked examples',()=>{
  for(const example of [
    h=>h.add(candidate,{label:'json'}),
    h=>h.add(candidate,{quoted:true}),
    h=>h.add(JSON.stringify({...intent,protocol:legacy,returnMode:undefined,targetUrl:'https://example.invalid'}),{label:'json'}),
  ]){
    const h=fixture();example(h);h.add(candidate,{modern:true});example(h);
    const result=h.read();assert.equal(result.ok,true);assert.deepEqual(Array.from(result.blocks),[candidate]);
    assert.equal(result.diagnosticReason,undefined);
  }
});

test('legacy Task, file request and local-agent readers retain their original quote and marker rules',()=>{
  const old=JSON.stringify({...intent,protocol:legacy,returnMode:undefined,targetUrl:'https://example.invalid'});
  const manual=fixture();manual.add(old);manual.add(old,{label:'json'});
  const readLegacy=()=>manual.read({...fields,protocols:[legacy]});
  assert.equal(readLegacy().error.code,'E_EDIT_AMBIGUOUS');
  assert.equal(readLegacy().diagnosticReason,undefined);
  const file=fixture();const fileProtocol='opendesk.workspace.request.v1',requestId='request-identity';
  const fileText=JSON.stringify({protocol:fileProtocol,requestId});
  file.add(fileText,{label:'opendesk-request',quoted:true});
  const readFile=()=>file.read({fileRequest:true,protocols:[fileProtocol],requestId});
  assert.equal(readFile().ok,false);
  file.add(fileText,{label:'opendesk-request'});
  assert.deepEqual(Array.from(readFile().blocks),[fileText]);
  const agent=fixture();const agentText=JSON.stringify({protocol:'opendesk.local-agent.command.v1'});
  agent.add(agentText,{quoted:true});
  const readAgent=()=>agent.read({localAgent:true});
  assert.equal(readAgent().ok,false);
  agent.add(agentText,{label:'json'});
  assert.deepEqual(Array.from(readAgent().blocks),[agentText]);
  agent.add('{"ordinary":"JSON"}',{label:'json'});
  assert.equal(readAgent().error.code,'E_CHAT_FORMAT');
  assert.equal(readAgent().diagnosticReason,undefined);
});
