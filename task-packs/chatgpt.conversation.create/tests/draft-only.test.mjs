import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {createLocatorDOM} from '../../../src/scripting/packaged/locator-dom.js';
import {validateManifestTaskParams,verifyTaskPackage} from '../../../src/platform/tasks/contract.js';
import {OPTIONAL_TASK_RELEASES,BUILTIN_TASK_RELEASES,PACKAGED_TASK_RESOURCES} from '../../../src/platform/tasks/builtin-releases.js';
import {reviewedChatGPTCreateBusinessAdapter} from '../contracts/installed-result.js';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const source=await read('../src/chatgpt-conversation-create-v0.2.4.js');
const taskId='chatgpt.conversation.create',version='0.2.4',root='https://chatgpt.com/';
const path='../releases/chatgpt.conversation.create.0.2.4.opendesk-task.json';
const pkg=JSON.parse(await read(path));
const mobile='<form data-mobile-composer data-logged-out><textarea id="mobile-composer-prompt" data-mobile-composer-prompt name="prompt"></textarea></form>';
const legacy='<textarea id="prompt-textarea"></textarea>';
const args={prompt:[' first ','','末段 '].join('\n'),send:false};
function fixture(html=mobile){
  const {window}=new JSDOM(html),document=window.document;
  window.HTMLElement.prototype.getBoundingClientRect=()=>({left:10,top:10,width:130,height:28,right:140,bottom:38});
  const engine=createLocatorDOM({document,window});
  const state={document,url:root,fills:0,waits:0};
  const page={url:async()=>state.url,waitForTimeout:async ms=>{
    assert.equal(ms,250);assert.ok(++state.waits<=20);state.onWait?.();
  },locator:selector=>({
    count:async()=>document.querySelectorAll(selector).length,
    isVisible:async()=>!document.querySelector(selector).hidden,
    inputValue:async()=>engine.read({kind:'css',value:selector},{action:'inputValue'}),
    fill:async value=>{
      state.fills++;
      const el=document.querySelector(selector);
      if(el.isContentEditable)el.replaceChildren(...value.split('\n').map(line=>{
        const p=document.createElement('p');if(line)p.textContent=line;else p.append(document.createElement('br'));return p;
      }));else el.value=value;
      state.onFill?.();
    }
  })};
  state.run=(params=args)=>runInNewContext(source+'\n'+'main()',{page,params});
  return state;
}
test('0.2.4 pins the draft-only package for explicit installation',async()=>{
  await verifyTaskPackage(pkg);assert.equal(pkg.sourceUtf8,source);
  const m=pkg.manifest;
  assert.deepEqual(m.permissions,['page.automation']);assert.deepEqual(m.siteOrigins,[root.slice(0,-1)]);
  assert.equal(m.targetDisposition,'retain-on-success');assert.match(m.title,/仅拟稿/);
  assert.match(m.description,/由 Web Flow 按明示口令自动拟稿，不发送/);
  const pin={taskId,version,manifestHash:pkg.manifestHash,sourceHash:m.program.sourceHash};
  const matches=row=>row.taskId===taskId&&row.version===version;
  assert.deepEqual(OPTIONAL_TASK_RELEASES.filter(matches),[pin]);assert.ok(!BUILTIN_TASK_RELEASES.some(matches));
  assert.equal(PACKAGED_TASK_RESOURCES.find(matches).sourcePath,'task-packs/'+taskId+path.slice(2));
  assert.deepEqual(validateManifestTaskParams(m,args),args);
  assert.doesNotMatch(source,/[.](click|press|submit|requestSubmit) *[(]/);
});
test('schema and script both require explicit false and reject extra settings',async()=>{
  for(const params of [{prompt:'x'},...['false',true,null,0].map(send=>({...args,send})),
    {...args,model:'x'},{...args,effort:'x'},{...args,thinking:false},{...args,prompt:'x'.repeat(3001)}]){
    assert.throws(()=>validateManifestTaskParams(pkg.manifest,params));
    await assert.rejects(runInNewContext(source+';main()',{params}),{code:'E_CHAT_CREATE_PARAMS'});
  }
});
test('delayed logged-out editor yields only a retained draft with exact readback',async()=>{
  const f=fixture('');f.onWait=()=>{if(f.waits===2)f.document.body.innerHTML=mobile;};
  const value=structuredClone(await f.run());assert.equal(f.fills,1);assert.equal(f.waits,2);
  assert.equal(f.document.querySelector('textarea').value,args.prompt);
  const installation={version,manifestHash:pkg.manifestHash,contentHash:pkg.manifest.program.sourceHash,
    scriptId:'task:'+taskId+':'+version,revision:1};
  const request={taskId,args,installation,targetUrl:root,requestId:'r'};
  const run={requestId:'r',targetDisposition:'retain-on-success',
    target:{mode:'owned',frameId:0,tabId:1,documentId:'doc',allowedOrigin:'https://chatgpt.com'},
    retainedTarget:{tabId:1,documentId:'doc',origin:'https://chatgpt.com',url:root}};
  assert.equal(reviewedChatGPTCreateBusinessAdapter(request).verify({run},value).status,'draft-prepared');
  assert.throws(()=>reviewedChatGPTCreateBusinessAdapter({...request,args:{...args,send:true}}),{code:'E_BRIDGE_RESULT'});
});
test('both original composers preserve paragraph breaks',async()=>{
  for(const html of [legacy,'<form data-chatgpt-composer><div data-composer-markdown contenteditable="true" role="textbox"><p><br></p></div></form>']){
    const f=fixture(html),div=f.document.querySelector('div');
    if(div)Object.defineProperty(div,'isContentEditable',{value:true});
    assert.equal((await f.run()).readbackConfirmed,true);assert.equal(f.fills,1);
  }
});
test('partial mobile matches and hidden editors time out, ambiguity fails immediately',async()=>{
  for(const html of [mobile.replace('data-logged-out',''),mobile.replace('name="prompt"',''),
    mobile.replace('data-mobile-composer-prompt',''),mobile.replace('<textarea','<textarea hidden'),mobile+legacy]){
    const f=fixture(html);await assert.rejects(f.run(),{code:'E_CHAT_CREATE_EDITOR'});
    assert.equal(f.fills,0);assert.equal(f.waits,html===mobile+legacy?0:20);
  }
});
test('preserves existing drafts, files, turns and streaming responses at root',async()=>{
  for(const html of [mobile.replace('</textarea>','existing</textarea>'),mobile.replace('</form>','<i data-file-id></i></form>'),
    ...['data-message-author-role="user"','data-message-author-role="assistant"','data-testid="conversation-turn-1"',
      'data-chatgpt-search-unit-key="1:user"','data-content-search-unit-key="2:assistant"','data-is-streaming="true"'].map(attr=>mobile+'<article '+attr+'></article>')]){
    const f=fixture(html);await assert.rejects(f.run(),{code:'E_CHAT_CREATE_DRAFT'});assert.equal(f.fills,0);
  }
});
test('rejects navigation during loading and changed text or context after fill',async()=>{
  const delayed=fixture('');delayed.onWait=()=>{delayed.document.body.innerHTML=mobile;delayed.url+='c/other';};
  await assert.rejects(delayed.run(),{code:'E_CHAT_CREATE_DRAFT'});assert.equal(delayed.fills,0);
  for(const change of [f=>f.url+='?x',f=>f.document.querySelector('textarea').value+=' ',
    f=>f.document.body.insertAdjacentHTML('beforeend','<i data-testid="stop-button"></i>')]){
    const f=fixture();f.onFill=()=>change(f);await assert.rejects(f.run(),{code:'E_CHAT_CREATE_READBACK'});assert.equal(f.fills,1);
  }
});
