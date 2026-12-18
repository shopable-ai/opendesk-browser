import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createChatGPTSite} from '../src/page/site.js';
import {createQueueEngine} from '../src/page/engine.js';

// Adapter contract tests only. These stubs do not prove ChatGPT selectors or
// React input acceptance; those require the live USER_SCRIPT run.
function fixture() {
  const state={users:[],assistants:[],clicks:0,write:text=>text,focus:()=>{},onInput:()=>{}};
  class Textarea {
    constructor(){this.current='';this.tagName='TEXTAREA';this.isConnected=true;}
    get value(){return this.current;}
    set value(text){this.current=state.write(text);}
    closest(selector){return selector==='form'?form:null;}
    getAttribute(){return null;}
    querySelector(){return null;}
    getClientRects(){return [{}];}
    focus(){state.focus();}
    dispatchEvent(event){state.onInput(this,event);}
  }
  const editor=new Textarea();
  let activeEditor=editor;
  const replaceEditor=(text='')=>{const next=new Textarea();next.current=text;activeEditor.isConnected=false;activeEditor=next;return next;};
  const send={isConnected:true,disabled:false,
    closest:()=>null,getClientRects:()=>[{}],
    getAttribute:name=>name==='data-testid'?(state.stopping?'stop-button':'send-button'):
      name==='aria-disabled'&&state.ariaDisabled?'true':null,
    matches:()=>false,click:()=>{state.clicks++;state.onSend?.();}};
  const voice={isConnected:true,disabled:false,closest:()=>null,getClientRects:()=>[{}],
    getAttribute:name=>name==='aria-label'?'开始语音':null,
    matches:selector=>selector.includes('开始语音')};
  const form={isConnected:true,hasAttribute:()=>!!state.occupied,
    querySelectorAll:()=>state.voice?[voice]:state.noControl?[]:[send],
    querySelector:selector=>state.rich||state.pastedAttachment&&selector.includes('[data-composer-attachments][data-visible-attachments]')?{}:null};
  const win={location:{origin:'https://chatgpt.com',pathname:'/c/12345678'},
    getComputedStyle:()=>({display:'block',visibility:'visible'}),
    HTMLTextAreaElement:Textarea,InputEvent:class {}};
  win.top=win;
  const doc={querySelectorAll:selector=>selector.startsWith('#prompt-textarea')?(state.editors||[activeEditor]):
    selector.includes('user')&&selector.includes('assistant')?(state.history||[...state.users,...state.assistants]):
    selector.startsWith('[data-message-author-role="user"]')?state.users:state.assistants};
  const site=createChatGPTSite({doc,win,isComposing:()=>!!state.composing});
  return {site,state,editor,replaceEditor,send,win,doc};
}

function pasteEditorFixture(){
  const f=fixture(),{editor,win,doc,state}=f;
  Object.defineProperty(editor,'value',{value:undefined});
  editor.tagName='DIV';editor.isContentEditable=true;editor.childNodes=[];
  const setText=text=>{editor.childNodes=text?[{nodeType:3,nodeName:'#text',nodeValue:text}]:[];};
  win.getSelection=()=>({removeAllRanges(){},addRange(){}});
  doc.createRange=()=>({selectNodeContents(){}});
  let commands=0;
  doc.execCommand=()=>{commands++;return false;};
  win.DataTransfer=class {
    data=new Map();setData(type,value){this.data.set(type,value);}
    getData(type){return this.data.get(type)||'';}
    get types(){return [...this.data.keys()];}
  };
  win.ClipboardEvent=class {constructor(type,options){Object.assign(this,{type},options);}};
  state.onInput=(_editor,event)=>{setText(event.clipboardData.getData('text/plain'));};
  return {...f,setText,get commands(){return commands;}};
}

test('ChatGPT New Chat ignores the dormant transcript and binds first send to the new one',()=>{
  const {site,state,editor,win}=fixture();
  const rendered=shown=>({isConnected:true,closest:()=>null,getClientRects:()=>shown?[{}]:[],
    getBoundingClientRect:()=>({width:shown?300:0})});
  const dormant=rendered(false),active=rendered(true);
  const turn=(text,transcript,shown)=>({...rendered(shown),
    closest:selector=>selector==='[data-rail-chat-transcript]'?transcript:null,
    querySelector:()=>null,innerText:text});
  const oldUser=turn('previous question',dormant,false),oldReply=turn('previous reply',dormant,false);
  const unexpected=turn('current history',active,true);
  win.location.pathname='/';editor.current='first message';
  state.users=[oldUser,unexpected];state.assistants=[oldReply];
  assert.equal(site.submitDraft(site.inspect()).reason,'新聊天仍显示会话消息；草稿已保留');
  assert.equal(editor.value,'first message');assert.equal(state.clicks,0);
  state.users=[oldUser];
  const before=site.inspect();
  assert.equal(site.submitDraft(before).ok,true);assert.equal(state.clicks,1);
  win.location.pathname='/c/87654321';
  state.users.push(turn('first message',active,true));
  assert.equal(site.draftAdmission(before,site.inspect()).route,'c/87654321');
});

test('direct submission rechecks the native composer and button before clicking',()=>{
  const {site,state,editor,replaceEditor,send}=fixture();
  editor.current='existing conversation draft';
  const before=site.inspect();
  send.disabled=true;
  assert.match(site.submitDraft(before).reason,/发送按钮不可用/);
  send.disabled=false;
  const next=replaceEditor(editor.value);
  assert.match(site.submitDraft(before).reason,/输入框已变化/);
  assert.equal(next.value,'existing conversation draft');assert.equal(state.clicks,0);
});

test('contenteditable writes one exact plaintext paste without touching the clipboard or native blocks',()=>{
  const f=pasteEditorFixture(),text='  <script>literal</script>🙂\n\n```js\ncode();\n```\n';
  let event;
  f.state.onInput=(_editor,e)=>{event=e;f.setText(e.clipboardData.getData('text/plain'));};
  assert.equal(f.site.restore(text,''),true);
  assert.equal(f.site.inspect().draft,text);
  assert.equal(event.type,'paste');assert.equal(event.cancelable,true);
  assert.deepEqual(event.clipboardData.types,['text/plain'],'no interpreted HTML payload');
  assert.equal(f.commands,0,'never follows paste with a second native write');
});

for(const acceptance of ['ignored','partial','asynchronous']){
  test(`a ${acceptance} native paste keeps the queue source and cannot fall back to another write`,async()=>{
    const f=pasteEditorFixture(),text=longBody();
    f.state.onInput=()=>{
      if(acceptance==='partial')f.setText(text.slice(0,100));
      if(acceptance==='asynchronous')queueMicrotask(()=>f.setText(text));
    };
    const prepared=f.site.prepare(text,f.site.inspect());
    assert.equal(prepared.ok,false);assert.equal(prepared.mayHaveWritten,true);
    assert.equal(f.commands,0);assert.equal(f.state.clicks,0);
    await Promise.resolve();assert.equal(f.state.clicks,0);
  });
}

test('native stop clicks once but does not imply that generation has stopped',()=>{
  const {site,state}=fixture();state.stopping=true;
  assert.equal(site.stop(site.inspect()),true);assert.equal(state.clicks,1);
  assert.equal(site.inspect().busy,true,'the engine must still observe the stop transition');
});

function interruptedTurn(f){
  const turn={getAttribute:name=>name==='data-talvt-turn-state'?'in_progress':null,
    hasAttribute:name=>name==='data-talvt-turn-state',querySelector:()=>null};
  const assistant={isConnected:true,parentElement:null,
    closest:selector=>selector==='[data-talvt-turn-state]'?turn:null,
    matches:()=>!!f.state.streaming,querySelector:()=>null};
  const user={isConnected:true,parentElement:null,compareDocumentPosition:()=>4};
  f.state.users=[user];f.state.assistants=[assistant];f.state.history=[user,assistant];
  f.state.stopping=true;
  return {user,assistant};
}

test('explicit stop followed by native idle controls releases a stale in_progress reply once',()=>{
  const f=fixture();interruptedTurn(f);
  const engine=createQueueEngine({site:f.site,clock:()=>now});let now=0;
  engine.enqueue('next message',f.site.inspect().route);
  assert.equal(engine.requestNow('q1').ok,true);
  assert.equal(f.state.clicks,1);
  f.state.stopping=false;f.state.voice=true;
  engine.tick();now=1200;engine.tick();
  assert.equal(f.editor.value,'next message');
  f.state.voice=false;
  now=1900;engine.tick();now=2500;engine.tick();
  assert.equal(f.state.clicks,2,'one stop and one send, with no duplicate click');
  assert.equal(engine.view().inFlight.phase,'await-confirm');
});

for(const changed of ['no explicit stop','stop still present','no idle control','streaming','user replaced','new user','assistant replaced','history changed','route changed']){
  test(`native idle cannot release an interrupted reply with ${changed}`,()=>{
    const f=fixture();const {user}=interruptedTurn(f);
    if(changed!=='no explicit stop')assert.equal(f.site.stop(f.site.inspect()),true);
    f.state.stopping=false;f.state.voice=true;
    if(changed==='stop still present'){f.state.stopping=true;f.state.voice=false;}
    if(changed==='no idle control'){f.state.voice=false;f.state.noControl=true;}
    if(changed==='streaming')f.state.streaming=true;
    if(changed==='user replaced')f.state.users=[{...user}];
    if(changed==='new user')f.state.users.push({isConnected:true,parentElement:null});
    if(changed==='assistant replaced')f.state.assistants=[{...f.state.assistants[0]}];
    if(changed==='history changed')f.state.history=[...f.state.history].reverse();
    if(changed==='route changed')f.win.location.pathname='/c/87654321';
    assert.equal(f.site.inspect().idle,false);
    assert.equal(f.site.inspect().answerComplete,false);
  });
}

test('stop revalidates the empty draft, editor, composition, attachments and native control',()=>{
  for(const mode of ['draft','composition','rich','replacement','route','occupied','disabled','aria-disabled','button replaced']){
    const {site,state,editor,replaceEditor,send,win}=fixture();state.stopping=true;
    const before=site.inspect();
    if(mode==='draft')editor.current='keep my draft';
    if(mode==='composition')state.composing=true;
    if(mode==='rich')state.rich=true;
    if(mode==='replacement')replaceEditor();
    if(mode==='route')win.location.pathname='/c/87654321';
    if(mode==='occupied')state.occupied=true;
    if(mode==='disabled')send.disabled=true;
    if(mode==='aria-disabled')state.ariaDisabled=true;
    if(mode==='button replaced')before.stopButton={};
    assert.equal(site.stop(before),false,mode);assert.equal(state.clicks,0,mode);
    if(mode==='draft')assert.equal(editor.value,'keep my draft');
  }
});

test('prepare preserves whitespace-only native drafts without writing or clicking',()=>{
  const {site,editor,state}=fixture();
  editor.current=' \n';
  assert.equal(site.prepare('queued',site.inspect()).ok,false);
  assert.equal(editor.value,' \n');
  assert.equal(state.clicks,0);
});
test('a disabled native send button reports readiness without clicking',()=>{
  const {site,send,state}=fixture();
  const prepared=site.prepare('queued',site.inspect());
  send.disabled=true;
  assert.deepEqual(site.commit(prepared.token),{ok:false,retry:true,reason:'原生发送按钮尚未启用'});
  assert.equal(state.clicks,0);
});
test('a lossy editor insertion cannot be considered prepared',()=>{
  const {site,state}=fixture();
  state.write=text=>text.trim().replaceAll('\u00a0',' ');
  assert.equal(site.prepare('  queued\u00a0message\n',site.inspect()).ok,false);
  assert.equal(state.clicks,0);
});
test('commit rejects whitespace or nonbreaking-space changes after prepare',()=>{
  for(const changed of ['queued','queued message','queued\u00a0message ']){
    const {site,editor,state}=fixture();
    const prepared=site.prepare('queued\u00a0message',site.inspect());
    assert.equal(prepared.ok,true);
    editor.current=changed;
    assert.equal(site.commit(prepared.token).ok,false);
    assert.equal(state.clicks,0);
  }
});
test('confirmation requires exact new message text, including surrounding whitespace',()=>{
  const {site,state}=fixture();
  const before={route:site.inspect().route,users:[],history:[]};
  const message={parentElement:null,querySelector:()=>null,innerText:'queued message'};
  state.users=[message];
  assert.equal(site.confirm(before,' queued message ',site.inspect()),false);
  assert.equal(site.confirmationIssue(before,' queued message ',site.inspect()),'新增用户消息正文与队列不完全一致');
  assert.equal(site.confirm(before,'queued\u00a0message',site.inspect()),false);
  assert.equal(site.confirm(before,'queued message',site.inspect()),true);
  assert.equal(site.confirmationIssue(before,'queued message',site.inspect()),null);
});
test('reclaim keeps its queue authorization when the composer read-back is lossy',()=>{
  const {site,state}=fixture();
  state.write=text=>text.trim();
  const result=site.reclaimToComposer(' full text\n',site.inspect());
  assert.equal(result.ok,false);
  assert.equal(result.mayHaveWritten,true);
  assert.equal(state.clicks,0);
});
test('reading a contenteditable draft never silently drops its final newline',()=>{
  const {site,editor}=fixture();
  Object.defineProperty(editor,'value',{value:undefined});
  editor.isContentEditable=true;
  editor.innerText='queued\n';
  assert.equal(site.inspect().draft,'queued\n');
});

test('focusing cannot overwrite a restored website draft or clear a changed draft',()=>{
  for(const operation of ['prepare','reclaim','clear','restore']){
    const {site,state,editor}=fixture();
    if(operation==='clear')editor.current='queue this';
    state.focus=()=>{editor.current='website restored draft';};
    const snapshot=site.inspect();
    const result=operation==='prepare'?site.prepare('queued',snapshot):
      operation==='reclaim'?site.reclaimToComposer('queued',snapshot):
      operation==='clear'?site.clearForQueue(snapshot):site.restore('queued','');
    assert.equal(typeof result==='boolean'?result:result.ok,false,operation);
    assert.equal(editor.value,'website restored draft',operation);
    assert.equal(state.clicks,0);
  }
});

test('focusing cannot write into a replaced composer',()=>{
  const {site,state,editor}=fixture();
  const snapshot=site.inspect();
  // Removing the editor at focus simulates the SPA swapping the composer.
  state.focus=()=>{editor.isConnected=false;};
  assert.equal(site.prepare('queued',snapshot).ok,false);
  assert.equal(editor.value,'');
});

test('confirmation rejects replaced historical user nodes',()=>{
  const {site,state}=fixture();
  const old={parentElement:null},replacement={parentElement:null};
  const before={route:site.inspect().route,users:[old],history:[old]};
  state.users=[replacement,{parentElement:null,querySelector:()=>null,innerText:'queued'}];
  assert.equal(site.confirm(before,'queued',site.inspect()),false);
  assert.equal(site.confirmationIssue(before,'queued',site.inspect()),'历史用户消息节点已变化');
  state.users.shift();
  assert.equal(site.confirmationIssue(before,'queued',site.inspect()),'用户消息数量与发送前记录不符');
});

test('reply completion is tied to the confirmed user and one subsequent assistant',()=>{
  const {site}=fixture();
  const oldUser={},oldAssistant={},assistant={};
  const user={compareDocumentPosition:node=>node===assistant?4:1};
  const before={route:'c/12345678',users:[oldUser],assistants:[oldAssistant],history:[oldUser,oldAssistant]};
  const snapshot={ok:true,route:before.route,users:[oldUser,user],
    assistants:[oldAssistant,assistant],history:[oldUser,oldAssistant,user,assistant],busy:false,idle:true,answerComplete:true};
  assert.equal(site.replyComplete(before,user,snapshot),true);
  for(const patch of [
    {users:[{},user]}, {users:[oldUser,user,{}]}, {assistants:[{},assistant]},
    {assistants:[oldAssistant,{},assistant]}, {answerComplete:false}, {busy:true},
    {route:'c/87654321'}, {assistants:[oldAssistant,{}]}
  ])assert.equal(site.replyComplete(before,user,{...snapshot,...patch}),false);
  user.compareDocumentPosition=()=>5;
  assert.equal(site.replyComplete(before,user,snapshot),false,'disconnected nodes are not ordered evidence');
});

function followUpFixture(){
  const f=fixture();
  const turn={getAttribute:name=>name==='data-talvt-turn-state'?'complete':null,
    hasAttribute:name=>name==='data-talvt-turn-state',querySelector:()=>null};
  function node(role,text=''){
    return {role,isConnected:true,parentElement:null,innerText:text,
      closest:selector=>selector==='[data-talvt-turn-state]'?turn:null,
      getAttribute:()=>null,hasAttribute:()=>false,matches:()=>false,querySelector:()=>null,
      compareDocumentPosition(other){
        const a=f.state.history.indexOf(this),b=f.state.history.indexOf(other);
        return a<0||b<0?1:a<b?4:2;
      }};
  }
  function history(nodes){
    f.state.history=nodes;
    f.state.users=nodes.filter(n=>n.role==='user');
    f.state.assistants=nodes.filter(n=>n.role==='assistant');
  }
  const u0=node('user'),a0=node('assistant'),u1=node('user'),a1=node('assistant');
  history([u0,a0,u1,a1]);
  const before=f.site.inspect();
  const confirmed=node('user','修改交互文件过后。需要修改优化对应的扩展业务逻辑。');
  history([...f.state.history,confirmed]);
  assert.equal(f.site.confirm(before,confirmed.innerText,f.site.inspect()),true);
  const followUp=node('user','加载交互预览区域里面的4个按钮，变边距过度了…');
  const reply=node('assistant');
  return {...f,node,history,before,confirmed,followUp,reply,u0,a0,u1,a1};
}

test('reply gate accepts same-turn native follow-up only after the latest user answer completes',()=>{
  const f=followUpFixture(),progress={};
  f.history([...f.state.history,f.followUp]);
  f.state.stopping=true;
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
  f.history([...f.state.history,f.reply]);
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false,'busy still vetoes complete turn markers');
  f.state.stopping=false;
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),true);
  assert.equal(f.site.confirm(f.before,f.confirmed.innerText,f.site.inspect()),false,'follow-up must not weaken admission confirmation');
});

test('reply gate never uses an older completed assistant for a newer native user',()=>{
  const f=followUpFixture(),progress={};
  f.history([...f.state.history,f.reply,f.followUp]);
  assert.equal(f.site.inspect().answerComplete,true,'the older assistant is complete');
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
  const finalReply=f.node('assistant');
  f.history([...f.state.history,finalReply]);
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),true);
});

for(const change of ['old node replaced','confirmed replaced','follow-up replaced','reordered','interior removed','all old anchors lost','route']){
  test(`reply gate rejects native follow-up history with ${change}`,()=>{
    const f=followUpFixture(),progress={};
    f.history([...f.state.history,f.followUp]);f.state.stopping=true;
    assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
    let nodes=[...f.state.history,f.reply];
    if(change==='old node replaced')nodes[1]=f.node('assistant');
    if(change==='confirmed replaced')nodes[nodes.indexOf(f.confirmed)]=f.node('user',f.confirmed.innerText);
    if(change==='follow-up replaced')nodes[nodes.indexOf(f.followUp)]=f.node('user',f.followUp.innerText);
    if(change==='reordered'){
      const i=nodes.indexOf(f.confirmed);[nodes[i],nodes[i+1]]=[nodes[i+1],nodes[i]];
    }
    if(change==='interior removed'){f.a1.isConnected=false;nodes=nodes.filter(n=>n!==f.a1);}
    if(change==='all old anchors lost'){
      for(const n of [f.u0,f.a0,f.u1,f.a1])n.isConnected=false;
      nodes=[f.confirmed,f.followUp,f.reply];
    }
    if(change==='route')f.win.location.pathname='/c/87654321';
    f.history(nodes);f.state.stopping=false;
    assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
  });
}

test('reply gate accepts detached prefixes while preserving observed follow-up nodes',()=>{
  const f=followUpFixture(),progress={};
  f.history([...f.state.history,f.followUp]);f.state.stopping=true;
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
  f.u0.isConnected=false;f.a0.isConnected=false;
  f.history([f.u1,f.a1,f.confirmed,f.followUp,f.reply]);f.state.stopping=false;
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),true);
});

for(const restored of ['older prefix','last valid snapshot']){
  test(`reply gate cannot recover from node replacement by restoring ${restored}`,()=>{
    const f=followUpFixture(),progress={};
    f.history([...f.state.history,f.reply]);
    const prefix=[...f.state.history];
    assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),true);
    f.history([...prefix,f.followUp,f.node('assistant')]);f.state.stopping=true;
    const lastValid=[...f.state.history];
    assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
    const observed=progress.observed;
    f.history(lastValid.map(n=>n===f.followUp?f.node('user',f.followUp.innerText):n));
    assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
    assert.equal(progress.observed,observed,'invalid history cannot overwrite the checkpoint');
    f.history(restored==='older prefix'?prefix:lastValid);f.state.stopping=false;
    assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false,
      'identity failure must not be erased by replaying a previously valid snapshot');
  });
}

test('reply gate can return to the original route without a history identity failure',()=>{
  const f=followUpFixture(),progress={};
  f.history([...f.state.history,f.followUp,f.reply]);f.state.stopping=true;
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
  f.win.location.pathname='/c/87654321';f.state.stopping=false;
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),false);
  f.win.location.pathname='/c/12345678';
  assert.equal(f.site.replyComplete(f.before,f.confirmed,f.site.inspect(),progress),true);
});

test('a bridge composer claim vetoes enqueuing, restoring and committing its draft',()=>{
  const {site,state,editor}=fixture();
  const prepared=site.prepare('bridge result',site.inspect());
  state.occupied=true;
  assert.equal(site.clearForQueue(site.inspect()).ok,false);
  assert.equal(site.restore('replacement','bridge result'),false);
  assert.equal(site.commit(prepared.token).ok,false);
  assert.equal(editor.value,'bridge result');
  assert.equal(state.clicks,0);
});

test('active composition cannot be cleared, overwritten or submitted',()=>{
  const {site,state,editor}=fixture();
  state.composing=true;
  assert.equal(site.prepare('queued',site.inspect()).ok,false);
  editor.current='未完成';
  assert.equal(site.clearForQueue(site.inspect()).ok,false);
  assert.equal(editor.value,'未完成');
  state.composing=false;editor.current='';
  const prepared=site.prepare('queued',site.inspect());
  state.composing=true;
  assert.equal(site.commit(prepared.token).ok,false);
  assert.equal(state.clicks,0);
});


test('canonical empty contenteditable paragraphs are empty without trimming real whitespace',()=>{
  const {site,editor}=fixture();
  Object.defineProperty(editor,'value',{value:undefined});
  editor.isContentEditable=true;editor.textContent='';editor.innerText='\n';
  const br={nodeType:1,nodeName:'BR',childNodes:[]};
  const p={nodeType:1,nodeName:'P',childNodes:[br]};
  editor.childNodes=[p];
  assert.equal(site.inspect().draft,'');
  editor.childNodes=[p,p];
  assert.equal(site.inspect().draft,'\n','multiple blank paragraphs remain a native draft');
  const text=value=>({nodeType:3,nodeName:'#text',nodeValue:value});
  editor.childNodes=[{...p,childNodes:[text(' ')]}];
  assert.equal(site.inspect().draft,' ');
  editor.childNodes=[{...p,childNodes:[text('text'),br,{
    ...br,classList:{contains:name=>name==='ProseMirror-trailingBreak'}
  }]}];
  assert.equal(site.inspect().draft,'text\n');
});

test('ChatGPT Work placeholder is empty while real drafts and rich content still block the queue',()=>{
  const dom=new JSDOM(`<form data-thread-find-composer>
    <div role="textbox" contenteditable="true" data-composer-markdown><p data-empty-paragraph data-placeholder><span data-cumberbatch inert aria-hidden="true" contenteditable="false"><span>Native placeholder</span></span><img class="ProseMirror-separator" alt=""><br class="ProseMirror-trailingBreak"></p></div>
    <button aria-label="开始语音" data-composer-voice-start></button>
  </form>`,{url:'https://chatgpt.com/c/12345678'});
  const {window:win}=dom,{document:doc}=win;
  win.HTMLElement.prototype.getClientRects=()=>[{}];
  const editor=doc.querySelector('[data-composer-markdown]');
  Object.defineProperty(editor,'isContentEditable',{value:true});
  const site=createChatGPTSite({doc,win});
  const paragraph=editor.firstElementChild,decoration=paragraph.firstElementChild;
  const empty=site.inspect();
  assert.equal(empty.draft,'');
  assert.equal(empty.rich,false);
  assert.equal(empty.anchorButton,doc.querySelector('button'));

  const space=doc.createTextNode(' ');
  paragraph.prepend(space);
  assert.equal(site.inspect().draft,' ');
  space.data='  actual draft  ';
  assert.equal(site.inspect().draft,'  actual draft  ');
  space.remove();

  const separator=decoration.nextElementSibling;
  separator.src='blob:https://chatgpt.com/real-attachment';
  assert.equal(site.inspect().rich,true);
  separator.removeAttribute('src');
  separator.dataset.attachmentId='real-attachment';
  assert.equal(site.inspect().rich,true);
  delete separator.dataset.attachmentId;
  const attachment=doc.createElement('img');
  paragraph.append(attachment);
  assert.equal(site.inspect().rich,true);
  assert.equal(site.prepare('queued',site.inspect()).ok,false);
  attachment.remove();
  const file=doc.createElement('div');
  file.dataset.fileId='actual-file';
  editor.after(file);
  assert.equal(site.inspect().rich,true);
  file.remove();

  const otherDecoration=decoration.cloneNode(true);
  paragraph.append(otherDecoration);
  assert.equal(site.inspect().rich,true,'ambiguous placeholder markers must leave the rich-content guard active');
  otherDecoration.remove();
  paragraph.removeAttribute('data-empty-paragraph');
  assert.equal(site.inspect().rich,true,'outside a marked empty paragraph the image is protected');
  assert.equal(site.inspect().draft,'Native placeholder');
  win.close();
});

test('contenteditable block boundaries do not duplicate blank lines from layout',()=>{
  const {site,editor}=fixture();
  Object.defineProperty(editor,'value',{value:undefined});editor.isContentEditable=true;
  const text=value=>({nodeType:3,nodeName:'#text',nodeValue:value});
  const node=(nodeName,...childNodes)=>({nodeType:1,nodeName,childNodes});
  for(const block of ['P','DIV']){
    editor.childNodes=[node(block,text('  开头🙂')),node(block,node('BR')),
      node(block,text('中间'),node('BR'),text('行尾  ')),node(block,node('BR'))];
    editor.innerText='deliberately different layout text';
    assert.equal(site.inspect().draft,'  开头🙂\n\n中间\n行尾  \n');
  }
  editor.childNodes=[text('first'),node('DIV',node('BR')),node('DIV',text('last'))];
  assert.equal(site.inspect().draft,'first\n\nlast');
  editor.childNodes=[text('last'),node('SPAN',node('BR'))];
  assert.equal(site.inspect().draft,'last\n','inline line breaks are never empty-block placeholders');
  editor.childNodes=[node('P',text('first')),node('SPAN'),{nodeType:8,nodeName:'#comment',childNodes:[]},node('P',text('last'))];
  assert.equal(site.inspect().draft,'first\nlast','empty inline decorations do not create paragraphs');
});

test('normal clear verifies the currently active editor',()=>{
  const {site,editor}=fixture();editor.current='keep exact\n';
  const cleared=site.clearForQueue(site.inspect());
  assert.equal(cleared.ok,true);assert.equal(cleared.text,'keep exact\n');
  assert.equal(editor.value,'');
});
for(const nextText of ['', 'original still present']) {
  test('clear cannot succeed if input dispatch replaces the composer '+JSON.stringify(nextText),()=>{
    const {site,state,editor,replaceEditor}=fixture();editor.current='original still present';
    state.onInput=()=>replaceEditor(nextText);
    const result=site.clearForQueue(site.inspect());
    assert.equal(result.ok,false);assert.equal(result.needsRecovery,true);
    assert.equal(result.text,'original still present');
    assert.equal(site.inspect().draft,nextText);assert.equal(state.clicks,0);
  });
}
test('partial clear retains exact recovery text',()=>{
  const {site,editor,state}=fixture();editor.current='complete payload';
  state.write=text=>text===''?'partial payload':text;
  const result=site.clearForQueue(site.inspect());
  assert.equal(result.ok,false);assert.equal(result.needsRecovery,true);
  assert.equal(result.text,'complete payload');assert.equal(editor.value,'partial payload');
  assert.equal(state.clicks,0);
});
test('input event restoring a draft after clear is detected',()=>{
  const {site,editor,state}=fixture();editor.current='original payload';
  state.onInput=()=>{editor.current='website restored';};
  const result=site.clearForQueue(site.inspect());
  assert.equal(result.ok,false);assert.equal(result.text,'original payload');
  assert.equal(editor.value,'website restored');
});
test('input event throw after native clear preserves recovery text',()=>{
  const {site,editor,state}=fixture();editor.current='original payload';
  state.onInput=()=>{throw Error('website listener threw');};
  const result=site.clearForQueue(site.inspect());
  assert.equal(result.ok,false);assert.equal(result.needsRecovery,true);
  assert.equal(result.text,'original payload');
});

for(const failure of ['replacement','lossy write','input exception']) {
  test(`prepare reports possible writes after setDraft (${failure})`,()=>{
    const {site,state,replaceEditor}=fixture();
    const text=' A\u00a0\n';
    if(failure==='replacement')state.onInput=editor=>replaceEditor(editor.value);
    if(failure==='lossy write')state.write=value=>value.trim();
    if(failure==='input exception')state.onInput=()=>{throw new Error('input handler failed after write');};
    const result=site.prepare(text,site.inspect());
    assert.equal(result.ok,false);
    assert.equal(result.mayHaveWritten,true);
    assert.equal(state.clicks,0);
    if(failure!=='lossy write')assert.equal(site.inspect().draft,text);
  });
}

test('prepare preflight rejection explicitly proves that no write was attempted',()=>{
  const {site,state,editor}=fixture();
  const snapshot=site.inspect();
  editor.current='website restored draft';
  let writes=0;
  state.write=value=>{writes++;return value;};
  const result=site.prepare(' A\u00a0\n',snapshot);
  assert.equal(result.ok,false);
  assert.equal(result.mayHaveWritten,false);
  assert.equal(writes,0);
  assert.equal(editor.value,'website restored draft');
  assert.equal(state.clicks,0);
});

for(const failure of ['replacement','input exception']) {
  test(`real prepare ${failure} followed by manual send cannot duplicate the message`,t=>{
    const f=fixture(),text=' A\u00a0\n';
    let now=0,prepares=0,commits=0,stops=0;
    const prepareResults=[];
    f.state.onInput=editor=>{
      // Simulate the website's synchronous input handler after native write.
      // Only the first attempt changes the editor, so an unsafe resume would
      // allow an otherwise normal second prepare/commit to submit a duplicate.
      f.state.onInput=()=>{};
      if(failure==='replacement')f.replaceEditor(editor.value);
      else throw new Error('input handler failed after write');
    };
    f.state.onSend=()=>{
      const editor=f.site.inspect().editor;
      f.state.users.push({parentElement:null,querySelector:()=>null,innerText:editor.value});
      editor.current='';
    };
    const site={...f.site,
      prepare:(...args)=>{
        prepares++;
        try {
          const result=f.site.prepare(...args);
          prepareResults.push({ok:result.ok,mayHaveWritten:result.mayHaveWritten,reason:result.reason});
          return result;
        } catch(error) {prepareResults.push({threw:true});throw error;}
      },
      commit:(...args)=>{commits++;return f.site.commit(...args);},
      stop:(...args)=>{stops++;return f.site.stop(...args);}};
    const engine=createQueueEngine({site,clock:()=>now});
    const step=value=>{now=value;engine.tick();};
    engine.enqueue(text,site.inspect().route);
    engine.enqueue('B',site.inspect().route);
    step(100);step(1400);
    assert.equal(site.inspect().draft,text);
    assert.equal(f.state.clicks,0);
    const phaseAfterPrepare=engine.view().phase;
    f.send.click(); // Offline user action after the real prepare returned.
    assert.equal(f.state.users[0].innerText,text);
    step(1500);step(2700);step(2800);
    t.diagnostic(JSON.stringify({failure,prepareResults,phaseAfterPrepare,
      prepares,commits,stops,clicks:f.state.clicks,submissions:f.state.users.map(node=>node.innerText)}));
    assert.equal(prepareResults[0].ok,false);
    assert.equal(prepareResults[0].mayHaveWritten,true);
    assert.equal(engine.view().phase,'waiting');
    assert.equal(engine.view().lastConfirmed,'q1');
    assert.equal(engine.view().items[0].text,'B');
    assert.ok(engine.view().answerGate);
    for(const id of ['q1','q2']) {
      assert.equal(engine.requestNow(id).ok,false);
      assert.equal(engine.confirmForceStop(id),false);
    }
    engine.wait('external snapshot notification');
    step(20000);step(22000);
    assert.ok(engine.view().answerGate);
    assert.deepEqual([prepares,commits,stops,f.state.clicks],[1,0,0,1]);
    assert.equal(engine.remove('q1'),false,'read-only admission already removed the sent item');
    step(24000);step(26000);
    assert.ok(engine.view().answerGate,'the acknowledged manual send still waits for its own reply');
    assert.deepEqual(engine.view().items.map(item=>item.text),['B']);
    assert.deepEqual([prepares,commits,stops,f.state.clicks],[1,0,0,1]);
  });
}

test('real prepare preflight failure waits and automatically retries after the claim clears',()=>{
  const f=fixture();
  let now=0;
  f.state.occupied=false;
  let claim=true;
  const site={...f.site,prepare:(...args)=>{
    f.state.occupied=claim; // A website claim appears between poll and preflight.
    return f.site.prepare(...args);
  }};
  const engine=createQueueEngine({site,clock:()=>now});
  engine.enqueue(' A\u00a0\n',site.inspect().route);
  engine.tick();now=1200;engine.tick();
  assert.equal(engine.view().phase,'waiting');
  assert.equal(engine.view().inFlight,null);
  assert.equal(f.editor.value,'');
  assert.equal(f.state.clicks,0);
  claim=false;f.state.occupied=false;
  now=1300;engine.tick();now=2500;engine.tick();
  assert.equal(engine.view().inFlight.phase,'await-native-ready');
  assert.equal(f.state.clicks,0);
});

// This legacy DOM has no message IDs, so it needs a surviving node anchor.
test('handoff history accepts only detached prefixes and the existing native reply append',()=>{
  const f=followUpFixture();
  f.history([f.u0,f.a0,f.u1]);f.state.stopping=true;
  const before=f.site.inspect(),reply=f.node('assistant');
  f.u0.isConnected=false;f.a0.isConnected=false;
  f.history([f.u1,reply]);
  assert.equal(f.site.sameHistory(before,f.site.inspect()),true);
  assert.equal(f.site.sameHistory({...before,busy:false},f.site.inspect()),false);
  for(const nodes of [
    [f.u1,f.node('user'),reply], [f.u1,reply,f.node('assistant')],
    [f.node('user'),reply], [reply,f.u1], [reply]
  ]){
    f.history(nodes);
    assert.equal(f.site.sameHistory(before,f.site.inspect()),false);
  }
  f.history([f.u1,reply]);f.a0.isConnected=true;
  assert.equal(f.site.sameHistory(before,f.site.inspect()),false,'a mounted omission is not eviction');
});

test('confirmation accepts detached oldest turns while retaining the exact history tail',()=>{
  const {site,state}=fixture();
  const evicted={isConnected:false},anchor={isConnected:true,parentElement:null};
  const message={isConnected:true,parentElement:null,querySelector:()=>null,innerText:'queued'};
  const before={route:site.inspect().route,users:[evicted,anchor],history:[evicted,anchor]};
  state.users=[anchor,message];
  assert.equal(site.confirm(before,'queued',site.inspect()),true);
  assert.equal(site.confirm(before,' queued',site.inspect()),false,'body stays exact');
  evicted.isConnected=true;
  assert.equal(site.confirm(before,'queued',site.inspect()),false,'a still-mounted omission is not eviction');
  evicted.isConnected=false;
  state.users=[message];
  assert.equal(site.confirm(before,'queued',site.inspect()),false,'losing every anchor stays unknown');
  state.users=[{...anchor},message];
  assert.equal(site.confirm(before,'queued',site.inspect()),false,'replacement is not the original tail');
  state.users=[anchor,{...message},message];
  assert.equal(site.confirm(before,'queued',site.inspect()),false,'two new turns stay unknown');
});

test('ChatGPT uses accepted search-unit prompts and the current final-response marker after remount',()=>{
  const {window:win}=new JSDOM('<section></section><form><textarea id="prompt-textarea"></textarea>'+
    '<button type="button" aria-label="发送"></button></form>',{url:'https://chatgpt.com/c/12345678'});
  win.HTMLElement.prototype.getClientRects=()=>[{}];
  const doc=win.document,history=doc.querySelector('section'),site=createChatGPTSite({doc,win});
  const key=(round,role)=>'982151b3-46ce-415c-8265-495b6b53c16'+round+(role==='user'?':0:user':':1:assistant');
  const user=(round,accepted=true)=>'<div data-chatgpt-search-unit-key="'+key(round,'user')+'"'+
    (accepted?' data-accepted-prompt-id="native-'+round+'" data-chatgpt-search-message-ids="native-'+round+'"':'')+
    '><div data-content-search-unit-key="'+key(round,'user')+'"><span class="whitespace-pre-wrap">same text</span></div></div>';
  const answer=(round,complete)=>'<div data-content-search-unit-key="'+key(round,'assistant')+'"'+
    ' data-chatgpt-assistant-response'+(complete?' data-final-response':'')+'>Answer</div>';
  const original=user(0)+answer(0,true)+user(1)+answer(1,true);
  history.innerHTML=original;
  const before=site.inspect();
  assert.equal(before.idle,true);
  history.innerHTML=original;
  assert.equal(site.confirm(before,'same text',site.inspect()),false,'a remounted old identical prompt is not new');
  history.innerHTML=user(1)+answer(1,true)+user(2,false)+answer(2,false);
  assert.equal(site.confirm(before,'same text',site.inspect()),false,'an optimistic user has no native acceptance');
  history.innerHTML=user(1)+answer(1,true)+user(2)+answer(2,false);
  const admitted=site.inspect(),gate={observed:admitted},confirmed=admitted.users.at(-1);
  assert.equal(site.confirm(before,'same text',admitted),true);
  assert.equal(site.replyComplete(before,confirmed,admitted,gate),false);
  history.replaceChildren();
  assert.equal(site.replyComplete(before,confirmed,site.inspect(),gate),false);
  history.innerHTML=user(2)+answer(2,true);
  assert.equal(site.replyComplete(before,confirmed,site.inspect(),gate),true);
  win.history.replaceState({},'','/c/87654321');
  assert.equal(site.confirm(before,'same text',site.inspect()),false);
});

test('commit accepts only a detached history prefix and still clicks at most once',()=>{
  const {site,state}=fixture();
  const evicted={isConnected:true,parentElement:null},anchor={isConnected:true,parentElement:null};
  state.users=[evicted,anchor];
  const token=site.prepare('queued',site.inspect()).token;
  evicted.isConnected=false;state.users=[anchor];
  assert.equal(site.commit(token).ok,true);
  assert.equal(state.clicks,1);
  state.users=[anchor,{parentElement:null}];
  assert.equal(site.commit(token).ok,false,'a new turn forbids another click');
  assert.equal(state.clicks,1);
});

test('commit refuses a newly appended completed assistant before any click',()=>{
  const {site,state}=fixture();
  const anchor={isConnected:true,parentElement:null};
  state.users=[anchor];state.history=[anchor];
  const token=site.prepare('queued',site.inspect()).token;
  const assistant={isConnected:true,parentElement:null,closest:()=>null,
    getAttribute:()=> 'complete',hasAttribute:()=>true,matches:()=>false,querySelector:()=>null};
  state.assistants=[assistant];state.history=[anchor,assistant];
  assert.equal(site.inspect().idle,true);
  assert.equal(site.commit(token).stage,'before-click');
  assert.equal(state.clicks,0);
});

test('confirmation refuses one exact user accompanied by two new assistants',()=>{
  const {site}=fixture();
  const anchor={isConnected:true},user={querySelector:()=>null,innerText:'queued'},a1={},a2={};
  const before={route:'c/12345678',users:[anchor],history:[anchor]};
  const snapshot={ok:true,route:before.route,users:[anchor,user],assistants:[a1,a2],
    history:[anchor,user,a1,a2]};
  assert.equal(site.confirm(before,'queued',snapshot),false);
  assert.equal(site.confirm(before,'queued',{...snapshot,assistants:[a1],history:[anchor,user,a1]}),true);
});

test('reply completion follows exact user and assistant tails after prefix eviction',()=>{
  const {site}=fixture();
  const goneUser={isConnected:false},oldUser={},goneAssistant={isConnected:false},oldAssistant={},assistant={};
  const user={compareDocumentPosition:node=>node===assistant?4:1};
  const before={route:'c/12345678',users:[goneUser,oldUser],assistants:[goneAssistant,oldAssistant],
    history:[goneUser,goneAssistant,oldUser,oldAssistant]};
  const snapshot={ok:true,route:before.route,users:[oldUser,user],assistants:[oldAssistant,assistant],
    history:[oldUser,oldAssistant,user,assistant],busy:false,idle:true,answerComplete:true};
  assert.equal(site.replyComplete(before,user,snapshot),true);
  for(const patch of [
    {users:[user]}, {users:[{},user]}, {users:[oldUser,{},user]},
    {assistants:[assistant]}, {assistants:[{},assistant]}, {assistants:[oldAssistant,{},assistant]},
    {busy:true}, {answerComplete:false}, {route:'c/87654321'}
  ])assert.equal(site.replyComplete(before,user,{...snapshot,...patch}),false);
  goneAssistant.isConnected=true;
  assert.equal(site.replyComplete(before,user,snapshot),false);
});

test('detached role prefixes cannot conceal an interior removal in the combined conversation',()=>{
  const {site}=fixture();
  const u0={isConnected:false},a0={isConnected:false},u1={},a1={isConnected:false},u2={},a2={},a3={};
  const u3={compareDocumentPosition:node=>node===a3?4:1};
  const before={route:'c/12345678',users:[u0,u1,u2],assistants:[a0,a1,a2],history:[u0,a0,u1,a1,u2,a2]};
  const snapshot={ok:true,route:before.route,users:[u1,u2,u3],assistants:[a2,a3],
    history:[u1,u2,a2,u3,a3],busy:false,idle:true,answerComplete:true};
  assert.equal(site.replyComplete(before,u3,snapshot),false);
  const message={parentElement:null,querySelector:()=>null,innerText:'queued'};
  assert.equal(site.confirm(before,'queued',{ok:true,route:before.route,
    users:[u1,u2,message],history:[u1,u2,a2,message]}),false);
});

test('history eviction rejects missing evidence, interior loss, reordering, prepend and recycled nodes',()=>{
  const {site,state}=fixture();
  const a={isConnected:false,parentElement:null},b={isConnected:true,parentElement:null},c={isConnected:true,parentElement:null};
  const added={parentElement:null,querySelector:()=>null,innerText:'queued'};
  const before={route:site.inspect().route,users:[a,b,c],history:[a,b,c]};
  for(const users of [[a,c,added],[b,added],[c,b,added],[{},a,b,c,added],[b,c,a]]){
    state.users=users;assert.equal(site.confirm(before,'queued',site.inspect()),false);
  }
  state.users=[b,c,added];
  delete a.isConnected;
  assert.equal(site.confirm(before,'queued',site.inspect()),false);
  a.isConnected=false;
  assert.equal(site.confirm({...before,history:undefined},'queued',site.inspect()),false);
  assert.equal(site.confirm(before,'queued',site.inspect()),true);
});

test('real adapter and engine advance once after prefix eviction and never retry a changed-history send',()=>{
  const f=fixture(),{site,state,editor}=f;
  let now=0;
  function node(text,complete=true){
    return {isConnected:true,parentElement:null,innerText:text,complete,
      querySelector:()=>null,closest:()=>null,matches:()=>false,
      hasAttribute:name=>name==='data-talvt-turn-state',
      getAttribute(name){return name==='data-talvt-turn-state'?(this.complete?'complete':'streaming'):null;},
      compareDocumentPosition(other){const a=state.history.indexOf(this),b=state.history.indexOf(other);return a<0||b<0?1:a<b?4:2;}};
  }
  const u0=node('old0'),a0=node('answer0'),u1=node('old1'),a1=node('answer1');
  state.users=[u0,u1];state.assistants=[a0,a1];state.history=[u0,a0,u1,a1];
  let newAssistant;
  state.onSend=()=>{
    const user=node(editor.value);newAssistant=node('new answer',false);
    editor.current='';
    u0.isConnected=false;a0.isConnected=false;
    state.users=[u1,user];state.assistants=[a1,newAssistant];state.history=[u1,a1,user,newAssistant];
  };
  const engine=createQueueEngine({site,clock:()=>now});
  const step=t=>{now=t;engine.tick();};
  engine.enqueue('A',site.inspect().route);engine.enqueue('B',site.inspect().route);
  step(0);step(1200);step(1300);step(1400);
  assert.equal(state.clicks,1);assert.deepEqual(engine.view().items.map(x=>x.text),['B']);
  step(3000);assert.equal(state.clicks,1,'the corresponding reply is still streaming');
  newAssistant.complete=true;
  step(3100);step(4300);step(5500);
  assert.equal(engine.view().inFlight.phase,'await-native-ready');
  const manual=node('manual different message');state.users.push(manual);state.history.push(manual);
  step(5600);
  assert.equal(engine.view().phase,'unknown');
  step(20000);step(30000);
  assert.equal(state.clicks,1,'unknown never replays the queued or prior message');
  assert.deepEqual(engine.view().items.map(x=>x.text),['B']);
});


for(const changed of ['none','draft','route','editor','history','rich','composing','busy','unavailable']){
  test(`prepared draft recovery checks original composer and history (${changed})`,()=>{
    const f=fixture(),token=f.site.prepare('recover me',f.site.inspect()).token;
    if(changed==='draft')f.editor.value='my new draft';
    if(changed==='route')f.win.location.pathname='/c/87654321';
    if(changed==='editor')f.replaceEditor('recover me');
    if(changed==='history')f.state.users.push({parentElement:null});
    if(changed==='rich')f.state.rich=true;
    if(changed==='composing')f.state.composing=true;
    if(changed==='busy')f.state.stopping=true;
    if(changed==='unavailable')f.state.occupied=true;
    const draft=changed==='editor'?'recover me':f.editor.value;
    assert.equal(f.site.canReclaimPrepared(token),changed==='none');
    assert.equal(f.state.clicks,0);
    assert.equal(f.site.inspect().ok?f.site.inspect().draft:f.editor.value,draft);
  });
}

test('real adapter can take back a timed-out prepared draft without writing or sending',()=>{
  const f=fixture();let now=0,writes=0;
  f.state.write=text=>{writes++;return text;};
  const engine=createQueueEngine({site:f.site,clock:()=>now});
  engine.enqueue('recover me',f.site.inspect().route);
  engine.enqueue('next',f.site.inspect().route);
  engine.tick();now=1200;engine.tick();
  assert.equal(f.editor.value,'recover me');assert.equal(writes,1);
  now=7300;engine.tick({canSubmit:false});
  assert.equal(engine.view().phase,'unknown');
  assert.equal(engine.reclaimPrepared('q1'),true);
  assert.equal(f.editor.value,'recover me');assert.equal(writes,1);
  now=9000;engine.tick();now=11000;engine.tick();
  assert.deepEqual(engine.view().items.map(x=>x.text),['next']);
  assert.equal(f.state.clicks,0,'the preserved draft still vetoes the next queued send');
  assert.equal(writes,1);
});

// Deterministic UTF-16 payload: surrogate pairs, blank lines and edge spaces.
function longBody(length=8192){
  const unit='中文正文🧪🙂\n\n保留每个字符与空格。\n';
  const middleLength=length-4;
  const middle=unit.repeat(Math.floor(middleLength/unit.length))+'文'.repeat(middleLength%unit.length);
  return '  '+middle+'  ';
}


test('Node textarea adapter reads and clears every UTF-16 unit of a long draft',()=>{
  const {site,editor,state}=fixture(),text=longBody();
  editor.current=text;
  const snapshot=site.inspect();
  assert.equal(snapshot.draft,text);
  const result=site.clearForQueue(snapshot);
  assert.equal(result.ok,true);
  assert.equal(result.text,text);
  assert.equal(editor.value,'');
  assert.equal(state.clicks,0);
});

test('Node textarea adapter restores a long draft without normalizing its text',()=>{
  const {site,editor,state}=fixture(),text=longBody();
  assert.equal(site.restore(text,''),true);
  assert.equal(editor.value,text);
  assert.equal(site.inspect().draft,text);
  assert.equal(state.clicks,0);
});

test('Node textarea adapter takes back a long queued body exactly',()=>{
  const {site,editor,state}=fixture(),text=longBody();
  assert.equal(site.reclaimToComposer(text,site.inspect()).ok,true);
  assert.equal(editor.value,text);
  assert.equal(site.inspect().draft,text);
  assert.equal(state.clicks,0);
});

test('Node textarea adapter prepares the entire long body before one send click',()=>{
  const {site,editor,state}=fixture(),text=longBody();
  const prepared=site.prepare(text,site.inspect());
  assert.equal(prepared.ok,true);
  assert.equal(editor.value,text);
  assert.equal(prepared.token.text,text);
  assert.equal(site.commit(prepared.token).ok,true);
  assert.equal(state.clicks,1);
});

test('Node message adapter confirms a long body only when every UTF-16 unit matches',()=>{
  const {site,state}=fixture(),text=longBody(),before=site.inspect();
  const message={parentElement:null,querySelector:()=>null,innerText:text};
  state.users=[message];state.history=[message];
  assert.equal(site.confirm(before,text,site.inspect()),true);
  // Same prefix/length is insufficient; neither truncation nor trimming is exact.
  for(const changed of [text.slice(0,-1),text.trim(),text.slice(0,4096)+'异'+text.slice(4097)]){
    message.innerText=changed;
    assert.equal(site.confirm(before,text,site.inspect()),false);
  }
});


test('Node composer replacement during long-draft clear retains the entire recovery body',()=>{
  const {site,editor,state,replaceEditor}=fixture(),text=longBody();
  editor.current=text;
  state.onInput=()=>replaceEditor('');
  const result=site.clearForQueue(site.inspect());
  assert.equal(result.ok,false);
  assert.equal(result.needsRecovery,true);
  assert.equal(result.text,text);
  assert.equal(state.clicks,0);
});

test('Node composer replacement cannot authorize removal of a long reclaimed body',()=>{
  const {site,state,replaceEditor}=fixture(),text=longBody();
  state.onInput=()=>replaceEditor(text.slice(0,4096));
  const result=site.reclaimToComposer(text,site.inspect());
  assert.equal(result.ok,false);
  assert.equal(result.mayHaveWritten,true);
  assert.equal(site.inspect().draft,text.slice(0,4096));
  assert.equal(state.clicks,0);
});

test('restore cannot confirm text left only in a detached editor',()=>{
  const {site,editor,state,replaceEditor}=fixture(),text=longBody();
  state.onInput=()=>replaceEditor('');
  assert.equal(site.restore(text,''),false);
  assert.equal(editor.value,text,'the old node alone is not a successful restore');
  assert.equal(site.inspect().draft,'');
  assert.equal(state.clicks,0);
});

test('restore rejects route changes and composition begun by the input handler',()=>{
  for(const changed of ['route','composition']){
    const {site,state,win}=fixture();
    state.onInput=()=>{if(changed==='route')win.location.pathname='/c/87654321';else state.composing=true;};
    assert.equal(site.restore(longBody(),''),false,changed);
    assert.equal(state.clicks,0);
  }
});

test('native pasted-text attachment vetoes every draft write and send',()=>{
  const {site,editor,state}=fixture();
  state.pastedAttachment=true;editor.current='保留附件旁的草稿';
  const snap=site.inspect();
  assert.equal(snap.rich,true);
  assert.equal(site.clearForQueue(snap).ok,false);
  assert.equal(site.restore('替换正文',editor.value),false);
  assert.equal(editor.value,'保留附件旁的草稿');
  assert.equal(site.prepare('queued',snap).ok,false);
  assert.equal(site.reclaimToComposer('queued',snap).ok,false);
  assert.equal(state.clicks,0);
});


for(const [pathname,route] of [
  ['/',null],
  ['/g/g-p-12345678/project',null],
  ['/g/g-p-12345678-my-project-slug/project',null],
  ['/c/12345678','c/12345678'],
  ['/g/g-p-12345678/c/87654321','c/87654321'],
  ['/g/g-p-12345678-my-project-slug/c/87654321','c/87654321']
]){
  test(`inspect discovers the unique native composer at ${pathname}`,()=>{
    const f=fixture();f.win.location.pathname=pathname;
    const snap=f.site.inspect();
    assert.equal(snap.ok,true);
    assert.equal(snap.route,route);
    assert.equal(snap.newConversation,route===null);
    assert.equal(snap.editor,f.editor);
    assert.equal(snap.form,f.editor.closest('form'));
  });
}

for(const pathname of ['/','/g/g-p-12345678-my-project-slug/project']){
  for(const count of [0,2]){
    test(`inspect rejects ${count} visible composers on new conversation ${pathname}`,()=>{
      const f=fixture();f.win.location.pathname=pathname;
      f.state.editors=count?[f.editor,new f.editor.constructor()]:[];
      const snap=f.site.inspect();
      assert.equal(snap.ok,false);
      assert.match(snap.reason,/输入框不存在或不唯一/);
      assert.equal(f.state.clicks,0);
    });
  }
}

for(const [name,change] of [
  ['wrong origin',f=>{f.win.location.origin='https://example.com';}],
  ['child frame',f=>{f.win.top={};}],
  ['settings route',f=>{f.win.location.pathname='/settings';}],
  ['project listing',f=>{f.win.location.pathname='/g/g-p-12345678';}],
  ['custom GPT home',f=>{f.win.location.pathname='/g/g-12345678';}]
]){
  test(`inspect rejects ${name} without native interaction`,()=>{
    const f=fixture();change(f);
    assert.equal(f.site.inspect().ok,false);
    assert.equal(f.state.clicks,0);
  });
}

test('new-chat discovery never authorizes draft writes, send, stop or admission with a null identity',()=>{
  const f=fixture();f.win.location.pathname='/';
  const empty=f.site.inspect();
  assert.equal(f.site.restore('must not write',''),false);
  assert.equal(f.site.prepare('must not write',empty).mayHaveWritten,false);
  f.editor.current='original native draft';
  const snap=f.site.inspect();
  assert.equal(f.site.clearForQueue(snap).ok,false);
  assert.equal(f.site.reclaimToComposer('queued',snap).ok,false);
  const token={route:null,form:snap.form,editor:snap.editor,text:snap.draft,before:empty};
  assert.equal(f.site.commit(token).ok,false);
  assert.equal(f.site.canReclaimPrepared(token),false);
  f.state.stopping=true;
  assert.equal(f.site.stop(f.site.inspect()),false);
  assert.equal(f.site.confirm({route:null,users:[],history:[]},'original native draft',snap),false);
  assert.equal(f.editor.current,'original native draft');
  assert.equal(f.state.clicks,0);
});
