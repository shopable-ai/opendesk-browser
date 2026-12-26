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

test('current ChatGPT shell binds the same account to the V2 reply and subsequent readback',()=>{
  const h=fixture(),doc=h.answer.ownerDocument,root=doc.documentElement;
  const user='user-a12345678901234567890123',account='7290cf6e-c4aa-4d09-b8a4-231d37467aea';
  const userId='8c2c6903-53a1-4cfb-a806-7dc6e04b17ee',answerId='39bd7feb-ab9d-42fc-b2d8-208ab666874a';
  const question=doc.querySelector('article');
  question.removeAttribute('data-message-author-role');
  question.setAttribute('data-chatgpt-search-unit-key',userId+':user');
  question.setAttribute('data-chatgpt-search-message-ids',userId);
  h.answer.removeAttribute('data-message-author-role');
  h.answer.setAttribute('data-content-search-unit-key',userId+':assistant');
  h.answer.setAttribute('data-chatgpt-search-message-ids',answerId+' '+answerId);
  h.add(candidate,{modern:true});
  root.setAttribute('data-theme-user-id',user);
  root.setAttribute('data-theme-account-id',account);
  const reply=()=>h.read({...fields,readUserMessage:true});
  const scope=()=>h.read({identityOnly:true,accountOnly:true}).accountIdentity;
  assert.equal(scope(),null,'theme attributes alone do not prove a signed-in account');
  const menu='<button aria-haspopup="menu" aria-label="打开个人资料菜单"></button>';
  doc.body.insertAdjacentHTML('afterbegin','<aside><nav data-app-navigation-rail>'+menu+'</nav>'+
    '<div inert><div data-sidebar-navigation-root>'+menu+'</div></div></aside>');
  const current=reply();
  assert.equal(current.officialUserMessageId,userId);
  assert.equal(current.officialAssistantMessageId,answerId);
  assert.deepEqual(Array.from(current.accountIdentity),[user,account]);
  assert.deepEqual(Array.from(scope()),[user,account]);
  const rail=doc.querySelector('nav'),expanded=doc.querySelector('[inert]');
  expanded.removeAttribute('inert');
  assert.equal(scope(),null,'two active menus');
  rail.setAttribute('hidden','');
  assert.deepEqual(Array.from(scope()),[user,account]);
  for(const key of ['data-theme-user-id','data-theme-account-id']){
    const saved=root.getAttribute(key);
    root.removeAttribute(key);assert.equal(scope(),null);
    root.setAttribute(key,'anonymous');assert.equal(scope(),null);
    root.setAttribute(key,saved);
  }
  const other='168a92ec-c4aa-4d09-b8a4-231d37467aea';
  root.setAttribute('data-theme-account-id',other);
  assert.deepEqual(Array.from(scope()),[user,other]);
  doc.body.insertAdjacentHTML('afterbegin','<button data-testid="profile-button" data-user-id="different-user"></button>');
  assert.equal(scope(),null,'conflicting legacy control must block readback');
  doc.querySelector('[data-testid="profile-button"]').remove();
  h.answer.append(doc.querySelector('aside'));
  assert.equal(scope(),null,'a menu in model content is not an account control');
});

test('the modern composer Stop button blocks a reply even if the turn shell says complete',()=>{
  const h=fixture();h.add(candidate,{modern:true});
  h.answer.ownerDocument.body.insertAdjacentHTML('beforeend','<form data-chatgpt-composer><button aria-label="停止"></button></form>');
  assert.equal(h.read().error?.code,'E_CHAT_STREAMING');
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
