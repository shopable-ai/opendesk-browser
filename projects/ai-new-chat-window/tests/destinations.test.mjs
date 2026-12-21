import test from 'node:test';
import assert from 'node:assert/strict';
import {PAGE_MATCHES,providerFor,newChatDestination,projectDestination,chatGPTProjectDestination,requestNewChat}
  from '../src/destinations.js';

const chat='https://chatgpt.com/c/abc-def';
const project='https://chatgpt.com/g/g-p-6abf8a999a548191919851197b47446f/project';
const claude='https://claude.ai/project/123e4567-e89b-12d3-a456-426614174000';
const containerId='project:g-p-6abf8a999a548191919851197b47446f';

test('fixed reviewable website scopes, no blanket all-site grant',()=>{
  assert.deepEqual(PAGE_MATCHES,[
    'https://chatgpt.com/*','https://claude.ai/*',
    'https://chat.deepseek.com/*','https://gemini.google.com/*'
  ]);
  assert.equal(providerFor('https://chatgpt.com.evil.example/'),null);
  assert.equal(providerFor('http://chatgpt.com/'),null);
});

test('ordinary chat never reuses existing conversation URL',()=>{
  assert.deepEqual(newChatDestination(chat),
    {url:'https://chatgpt.com/',kind:'ordinary',provider:'chatgpt'});
  assert.deepEqual(newChatDestination('https://claude.ai/chat/whatever'),
    {url:'https://claude.ai/new',kind:'ordinary',provider:'claude'});
  assert.deepEqual(newChatDestination('https://chat.deepseek.com/a/chat/s/abc'),
    {url:'https://chat.deepseek.com/',kind:'ordinary',provider:'deepseek'});
  assert.deepEqual(newChatDestination('https://gemini.google.com/app/abc'),
    {url:'https://gemini.google.com/app',kind:'ordinary',provider:'gemini'});
});

test('project identity is explicit; /c/:id never gets guessed project context',()=>{
  assert.equal(newChatDestination(chat,{fromProjectPage:true}),null);
  assert.deepEqual(newChatDestination(chat,{projectHref:project}),
    {url:project,kind:'project',provider:'chatgpt'});
  assert.deepEqual(newChatDestination(project,{fromProjectPage:true}),
    {url:project,kind:'project',provider:'chatgpt'});
  assert.deepEqual(newChatDestination('https://claude.ai/new',{projectHref:claude}),
    {url:claude,kind:'project',provider:'claude'});
});

test('project links strip query and fragment and refuse cross-site and malformed IDs',()=>{
  assert.equal(projectDestination(project+'?share=1#x',chat).url,project);
  assert.equal(projectDestination(claude+'?x=1', 'https://claude.ai/chat/foo').url,claude);
  assert.equal(newChatDestination(chat,{projectHref:claude}),null);
  assert.equal(projectDestination('https://chatgpt.com/c/abc',chat),null);
  assert.equal(projectDestination('https://chatgpt.com/g/g-p-short/project',chat),null);
  assert.equal(projectDestination('https://chatgpt.com.evil.example/g/g-p-6abf8a999a548191919851197b47446f/project',chat),null);
  assert.equal(projectDestination('/g/g-p-6abf8a999a548191919851197b47446f/project',chat).url,project);
});

test('ChatGPT explicit container ID resolves without requiring a native new chat button or href',()=>{
  assert.deepEqual(chatGPTProjectDestination(containerId,chat),{url:project,kind:'project',provider:'chatgpt'});
  const href=project.replace('/project','-example/project');
  assert.equal(chatGPTProjectDestination(containerId,chat,href).url,href);
  assert.equal(chatGPTProjectDestination(containerId,chat,project+'?x=1#fragment').url,project);
});

test('ChatGPT malformed, cross-origin or conflicting container/link never resolves to ordinary chat',()=>{
  for(const id of [null,'','g-p-6abf8a999a548191919851197b47446f','project:g-p-short','project:g-p-6abf8a999a548191919851197b47446f/other'])
    assert.equal(chatGPTProjectDestination(id,chat),null);
  assert.equal(chatGPTProjectDestination(containerId,claude),null);
  assert.equal(chatGPTProjectDestination(containerId,chat,claude),null);
  assert.equal(chatGPTProjectDestination(containerId,chat,'/c/old'),null);
  assert.equal(chatGPTProjectDestination(containerId,chat,project.replace('6abf','4abf')),null);
  assert.equal(chatGPTProjectDestination(containerId,chat,project.replace('chatgpt.com','someone@chatgpt.com')),null);
});

test('ChatGPT ordinary chat opens a window and project chat opens a tab',()=>{
  for(const source of [chat,project.replace('/project','/c/old?model=test#message')]){
    const calls=[];
    const win={location:new URL(source),open:(...args)=>{calls.push(args);return null;}};
    assert.equal(requestNewChat(win,newChatDestination(source)),true);
    assert.equal(requestNewChat(win,chatGPTProjectDestination(containerId,source)),true);
    assert.deepEqual(calls,[
      ['https://chatgpt.com/','_blank','noopener,noreferrer,popup=yes,width=1240,height=860'],
      [project,'_blank','noopener,noreferrer']
    ]);
    assert.equal(win.location.href,source);
  }
});

test('Claude and DeepSeek retain default popup and explicit tab modes',()=>{
  for(const href of [claude,'https://chat.deepseek.com/']){
    const calls=[],win={open:(...args)=>{calls.push(args);return null;}};
    const destination=newChatDestination(href);
    assert.equal(requestNewChat(win,destination),true);
    assert.match(calls[0][2],/popup=yes/);
    assert.equal(requestNewChat(win,destination,{mode:'tab'}),true);
    assert.equal(calls[1][2],'noopener,noreferrer');
  }
});

test('Gemini defaults to a tab at the canonical new-chat URL',()=>{
  const calls=[];
  const win={location:new URL('https://gemini.google.com/app/old?hl=zh-CN'),open:(...args)=>calls.push(args)};
  assert.equal(requestNewChat(win,newChatDestination(win.location.href)),true);
  assert.deepEqual(calls,[['https://gemini.google.com/app','_blank','noopener,noreferrer']]);
  assert.equal(win.location.href,'https://gemini.google.com/app/old?hl=zh-CN');
});

test('reject fabricated destinations and unsupported modes without opening',()=>{
  const calls=[],win={open:(...args)=>calls.push(args)};
  assert.equal(requestNewChat(win,{url:'https://evil.example/',kind:'project',provider:'chatgpt'}),false);
  assert.equal(requestNewChat(win,{url:'https://chatgpt.com/c/old',kind:'ordinary',provider:'chatgpt'}),false);
  assert.equal(requestNewChat(win,newChatDestination(chat),{mode:'same-tab'}),false);
  assert.equal(calls.length,0);
});

test('ChatGPT only accepts observed 32-hex project IDs with optional hyphenated slug',()=>{
  for(const id of ['abcdefghijkl','1234567890123456789012345678901','z'.repeat(32),'6abf8a999a548191919851197b47446fextra','6abf8a999a548191919851197b47446f-']){
    const url=`https://chatgpt.com/g/g-p-${id}/project`;
    assert.equal(projectDestination(url,chat),null);
    assert.equal(requestNewChat({open:()=>assert.fail('invalid target opened')},{url,kind:'project',provider:'chatgpt'}),false);
  }
  assert.equal(projectDestination(project.replace('/project','-example_slug/project'),chat).url,project.replace('/project','-example_slug/project'));
});

test('ChatGPT opener rejects unnormalized project destinations, resolver supplies canonical route',()=>{
  const calls=[],win={open:(...args)=>calls.push(args)};
  for(const raw of [project+'?x=1',project+'#old',project+'/']){
    assert.equal(requestNewChat(win,{url:raw,kind:'project',provider:'chatgpt'}),false);
    assert.equal(requestNewChat(win,projectDestination(raw,chat)),true);
  }
  for(const href of ['', '  ', '?x=1', '#old', null])assert.equal(projectDestination(href,project),null);
  assert.deepEqual(calls,Array.from({length:3},()=>[project,'_blank','noopener,noreferrer']));
});
