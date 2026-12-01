import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {createLocatorDOM} from '../../../src/scripting/packaged/locator-dom.js';
import {verifyTaskPackage} from '../../../src/platform/tasks/contract.js';

const source=await readFile(new URL('../src/chatgpt-conversation-create-v0.2.3.js',import.meta.url),'utf8');
const pkg=JSON.parse(await readFile(new URL('../releases/chatgpt.conversation.create.0.2.3.opendesk-task.json',import.meta.url),'utf8'));
function fixture({initial='<p><br></p>',transform,send=false,clickError}={}){
  const dom=new JSDOM('<form data-chatgpt-composer><div data-composer-markdown contenteditable="true" role="textbox"></div><button type="submit">Send</button></form>');
  const doc=dom.window.document,editor=doc.querySelector('[data-composer-markdown]');editor.innerHTML=initial;
  const state={fills:0,sends:0,url:'https://chatgpt.com/'};
  Object.defineProperty(editor,'isContentEditable',{value:true});
  dom.window.HTMLElement.prototype.getBoundingClientRect=()=>({left:10,top:10,width:130,height:28,right:140,bottom:38});
  const engine=createLocatorDOM({document:doc,window:dom.window});
  // The actual official probe has five rendered newlines between two nonempty
  // paragraphs separated by one empty paragraph. Do not use that as plain text.
  Object.defineProperty(editor,'innerText',{get:()=>[...editor.children].map(p=>p.textContent||'\n').join('\n\n')});
  const page={url:async()=>state.url,
    locator:selector=>({count:async()=>doc.querySelectorAll(selector).length,isVisible:async()=>true,isEnabled:async()=>true,
      innerText:async()=>doc.querySelector(selector).innerText,
      inputValue:async()=>engine.read({kind:'css',value:selector},{action:'inputValue'}),
      fill:async value=>{state.fills++;editor.replaceChildren(...value.split('\n').map(line=>{
        const p=doc.createElement('p');if(line)p.textContent=line;else p.append(doc.createElement('br'));return p;
      }));transform?.(editor,doc);},
      click:async()=>{state.sends++;throw clickError||new Error('test stops at the single send boundary');}})};
  return {editor,state,run:prompt=>runInNewContext(source+'\nmain()',{page,params:{prompt,send},URL,TextEncoder})};
}
test('new immutable package matches its source and retains the original permission scope',async()=>{
  await verifyTaskPackage(pkg);assert.equal(pkg.sourceUtf8,source);
  assert.equal(pkg.manifest.version,'0.2.3');assert.deepEqual(pkg.manifest.permissions,['page.automation']);
});
test('paragraph readback preserves blank lines, leading/trailing empty paragraphs and spaces',async()=>{
  for(const prompt of ['first\n\n第二段 🕊\n\nlast','\n leading \n\ntrailing \n','one paragraph']){
    const f=fixture();const result=await f.run(prompt);
    assert.equal(result.status,'draft-prepared');assert.equal(result.readbackConfirmed,true);
    assert.equal(f.state.fills,1);assert.equal(f.state.sends,0);
    assert.equal([...f.editor.children].map(p=>p.textContent).join('\n'),prompt);
  }
});
test('existing or structurally ambiguous drafts are preserved before any fill',async()=>{
  for(const initial of ['<p> existing </p>','<p><br></p>outside','<p><span>hidden structure</span></p>','<p><br><br></p>']){
    const f=fixture({initial});await assert.rejects(f.run('new'),{code:initial.includes(' existing ')?'E_CHAT_CREATE_DRAFT':'E_INPUT_TARGET_UNSUPPORTED'});
    assert.equal(f.state.fills,0);assert.equal(f.state.sends,0);assert.equal(f.editor.innerHTML,initial);
  }
});
test('post-fill changed bytes or unsupported structure never reach Send',async()=>{
  for(const [transform,code] of [[e=>e.firstChild.append(' '),'E_CHAT_CREATE_READBACK'],
    [(e,d)=>e.append(d.createTextNode('outside')),'E_INPUT_TARGET_UNSUPPORTED'],
    [e=>e.firstChild.innerHTML='<span>first</span>','E_INPUT_TARGET_UNSUPPORTED'],
    [e=>e.firstChild.innerHTML='first<br>second','E_INPUT_TARGET_UNSUPPORTED'],
    [e=>e.firstChild.style.display='none','E_INPUT_TARGET_UNSUPPORTED'],
    [e=>e.children[1].firstChild.hidden=true,'E_INPUT_TARGET_UNSUPPORTED']]){
    const f=fixture({transform,send:true});await assert.rejects(f.run('first\n\nsecond'),{code});
    assert.equal(f.state.fills,1);assert.equal(f.state.sends,0);
  }
});
test('a lost send acknowledgement is not retried by the paragraph-compatible Task',async()=>{
  const f=fixture({send:true,clickError:new Error('ACK lost')});
  await assert.rejects(f.run('first\n\nsecond'),/ACK lost/);
  assert.equal(f.state.fills,1);assert.equal(f.state.sends,1);
});
