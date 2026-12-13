import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const source=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
class Node {
  constructor(id=''){this.id=id;this.tagName=String(id).toUpperCase();this.value='';this.textContent='';this.disabled=false;this.hidden=false;this.dataset={};this.events={};this.children=[];}
  addEventListener(name,fn){(this.events[name]??=[]).push(fn);}
  async fire(name){await Promise.all((this.events[name]||[]).map(fn=>fn()));}
  setAttribute(key,value){this[key]=value;}
  getAttribute(key){return this[key]??null;}
  removeAttribute(key){delete this[key];}
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=[...items];}
  focus(){this.focused=true;if(this.ownerDocument)this.ownerDocument.activeElement=this;}
  select(){this.selected=true;}
}
function mounted({request=async()=>({}),clipboard=async()=>({copied:true}),download=async()=>({started:true}),
  launch=async()=>{throw Error('E_LAUNCH_EXPIRED');},notesFactory=null,initialMode='article',preferences=null,notify,
  sourceStorage=(op)=>Promise.resolve(op==='storage.get'?{value:null}:{saved:true})}={}){
  const ids=['clip-source','clip-preview','clip-status','clip-site','clip-title','clip-meta','clip-fetch','clip-region-instructions',
    'clip-region-action-hint','clip-region-keys',
    'clip-selection','clip-quote-option','clip-quote','clip-make-link',
    'clip-conversation-hint','clip-conversation-summary',
    'clip-show-source','clip-show-preview','clip-copy','clip-download','clip-home','clip-selection-hint','clip-mode-status',
    'clip-include-source','clip-source-options','clip-link-output','clip-source-status','clip-source-message','clip-retry-source'];
  const nodes=Object.fromEntries(ids.map(id=>[id,new Node(id)]));
  nodes['clip-meta'].value='footer';nodes['clip-include-source'].checked=false;
  const labels={fragment:'片段',conversation:'对话',article:'文章'};
  const modes={};
  for(const [name,label] of Object.entries(labels)){
    const button=new Node(name);
    button.dataset.clipMode=name;
    button.textContent=label;
    button.setAttribute('aria-pressed',String(name===initialMode));
    modes[name]=button;
  }
  const root={querySelector:key=>nodes[key.slice(1)],querySelectorAll:()=>Object.values(modes),events:{},
    addEventListener(name,fn){this.events[name]=fn;}};
  const document={createElement:tag=>new Node(tag),createDocumentFragment:()=>new Node('fragment')};
  for(const node of [...Object.values(nodes),...Object.values(modes)])node.ownerDocument=document;
  const uiRequest=(operation,args)=>{
   if(operation.startsWith('storage.'))return sourceStorage(operation,args);
   if(['clipNotes.getPreference','clipNotes.setPreference'].includes(operation))return preferences?preferences(operation,args):Promise.resolve({mode:null});
   return request(operation,args);
  };
  const context={OpenDeskTool:{root,request:uiRequest,ui:{notify}},OpenDeskSDK:{browser:{
    clipboard:{writeText:clipboard},downloads:{text:download},launch:{consume:launch}}}};
  if(notesFactory)context.OpenDeskClipNotes={create:notesFactory};
  runInNewContext(source,{globalThis:context,document,URL,Date,TextEncoder});
  return {nodes,modes,root};
}
test('switching modes invalidates stale extraction without unlocking a newer request',async()=>{
  const first=deferred(),second=deferred();let count=0;
  const {nodes,modes}=mounted({request:()=>++count===1?first.promise:second.promise});
  const original=nodes['clip-fetch'].fire('click');
  assert.equal(nodes['clip-fetch'].disabled,true);
  await modes.fragment.fire('click');
  assert.equal(nodes['clip-fetch'].disabled,false,'new mode should allow a new request');
  const next=nodes['clip-selection'].fire('click');
  assert.equal(nodes['clip-fetch'].disabled,true);
  first.resolve({markdown:'OLD',source:'https://example.com',title:'Old',site:'A'});
  await original;
  assert.equal(nodes['clip-fetch'].disabled,true,'old completion must not unlock current fetch');
  assert.equal(nodes['clip-source'].value,'');
  second.resolve({markdown:'NEW',source:'https://example.com',title:'New',site:'A'});
  await next;
  assert.equal(nodes['clip-fetch'].disabled,false);
  assert.equal(nodes['clip-source'].value,'NEW');
});
test('changing metadata during an article read formats its result and unlocks fetch',async()=>{
 const gate=deferred();let calls=0;
 const {nodes}=mounted({request:()=>{calls++;return gate.promise;}});
 const pending=nodes['clip-fetch'].fire('click');
 nodes['clip-include-source'].checked=true;
 nodes['clip-meta'].value='yaml';await nodes['clip-meta'].fire('change');
 assert.equal(nodes['clip-fetch'].disabled,true);
 gate.resolve({markdown:'ARTICLE',source:'https://example.com/a',title:'Example'});
 await pending;
 assert.match(nodes['clip-source'].value,/^---\n[\s\S]*ARTICLE$/);
 assert.equal(nodes['clip-fetch'].disabled,false);
 assert.equal(calls,1);
});
test('same mode is a no-op; switching to empty fragments does not leak article',async()=>{
 let calls=0;
 const {nodes,modes}=mounted({request:async()=>{calls++;return {
  markdown:'# 全文\n',source:'https://example.com/a',title:'文章',site:'example.com'
 };}});
 await nodes['clip-fetch'].fire('click');
 const original=nodes['clip-source'].value;
 await modes.article.fire('click');await modes.article.fire('click');
 assert.equal(nodes['clip-source'].value,original);assert.equal(calls,1);
 await modes.fragment.fire('click');
 assert.equal(nodes['clip-source'].value,'');
 assert.equal(nodes['clip-copy'].disabled,true);
 assert.equal(nodes['clip-download'].disabled,true);
 assert.equal(nodes['clip-home'].dataset.clipState,'empty');
 assert.match(nodes['clip-preview'].children[0].textContent,/选中的网页内容/);
 await modes.article.fire('click');
 assert.equal(nodes['clip-source'].value,original);assert.equal(calls,1);
});
async function setQuote(nodes,checked){
 const input=nodes['clip-quote'];
 assert.equal(nodes['clip-quote-option'].hidden,false);
 input.checked=checked;
 await input.fire('change');
}
test('selection and quote reuse one Host extract; article and safe link restore without reads',async()=>{
 const operations=[];
 const {nodes,modes}=mounted({request:async op=>{
  operations.push(op);
  return {markdown:op==='clip.article'?'FULL ARTICLE\n':'SELECTION ONLY\n',
   source:'https://example.com/a',title:'来源标题',site:'example.com',mode:op};
 }});
 await nodes['clip-fetch'].fire('click');await modes.fragment.fire('click');
 assert.equal(nodes['clip-source'].value,'');
 await nodes['clip-selection'].fire('click');
 await setQuote(nodes,true);
 assert.equal(nodes['clip-source'].value,'> SELECTION ONLY\n');
 await setQuote(nodes,false);
 assert.equal(nodes['clip-source'].value,'SELECTION ONLY\n');
 await modes.article.fire('click');
 assert.equal(nodes['clip-source'].value,'FULL ARTICLE\n');
 await nodes['clip-make-link'].fire('click');
 assert.equal(nodes['clip-source'].value,'[来源标题](https://example.com/a)\n');
 assert.equal(operations.join(','),'clip.article,clip.selection');
});
test('a failed re-extraction preserves the active draft and a new selection keeps an edited quote',async()=>{
 let response='FIRST SELECTION';
 const {nodes,modes}=mounted({request:async op=>{
  if(op!=='clip.selection')return {};
  if(!response)throw Error('网页未选中文字');
  return {markdown:response,source:'https://example.com/a',mode:op};
 }});
 await modes.fragment.fire('click');await nodes['clip-selection'].fire('click');
 nodes['clip-source'].value='Edited selection';await nodes['clip-source'].fire('input');
 await setQuote(nodes,true);
 nodes['clip-source'].value='> Edited quote';await nodes['clip-source'].fire('input');
 await setQuote(nodes,false);response='';await nodes['clip-selection'].fire('click');
 assert.equal(nodes['clip-source'].value,'Edited selection');
 assert.match(nodes['clip-status'].textContent,/未选中/);
 response='NEW SELECTION';await nodes['clip-selection'].fire('click');
 assert.equal(nodes['clip-source'].value,'NEW SELECTION');
 await setQuote(nodes,true);
 assert.equal(nodes['clip-source'].value,'> Edited quote');
});
test('fragment actions restore edited region and quote drafts before reading again',async()=>{
 const reads=[];
 const {nodes,modes}=mounted({initialMode:'fragment',request:async operation=>{
  reads.push(operation);
  return {mode:operation,markdown:'Original',title:'Page',source:'https://example.com/'};
 }});
 const editor=nodes['clip-source'];
 await nodes['clip-fetch'].fire('click');
 editor.value='Area edit';await editor.fire('input');
 await nodes['clip-selection'].fire('click');
 await setQuote(nodes,true);
 editor.value='> Text edit';await editor.fire('input');
 await modes.article.fire('click');
 await modes.fragment.fire('click');
 assert.equal(editor.value,'> Text edit');
 await nodes['clip-fetch'].fire('click');
 assert.equal(editor.value,'Area edit');
 assert.equal(nodes['clip-quote-option'].hidden,true);
 await nodes['clip-selection'].fire('click');
 assert.equal(nodes['clip-quote'].checked,true);
 assert.equal(editor.value,'> Text edit');
 await nodes['clip-make-link'].fire('click');
 assert.equal(nodes['clip-fetch'].hidden,true);
 assert.equal(nodes['clip-source-options'].hidden,true);
 await nodes['clip-link-output'].fire('click');
 assert.equal(editor.value,'> Text edit');
 assert.equal(modes.fragment.focused,true);
 assert.deepEqual(reads,['clip.region','clip.selection']);
});
test('old link preference opens fragments and a single click generates a link without changing preference',async()=>{
 const reads=[],writes=[];
 const {nodes,modes}=mounted({initialMode:'fragment',preferences:async(op,args)=>{
  if(op==='clipNotes.getPreference')return {mode:'link'};
  writes.push(args.mode);return args;
 },request:async operation=>{
  reads.push(operation);
  return {mode:operation,markdown:'Link',title:'Page',source:'https://example.com/a#section'};
 }});
 await new Promise(setImmediate);
 assert.equal(modes.fragment.getAttribute('aria-pressed'),'true');
 assert.equal(nodes['clip-link-output'].hidden,true);
 assert.deepEqual(reads,[]);
 await nodes['clip-make-link'].fire('click');
 assert.deepEqual(reads,['clip.link']);
 assert.deepEqual(writes,[]);
 assert.equal(nodes['clip-source'].value,'[Page](https://example.com/a)\n');
 assert.equal(nodes['clip-link-output'].hidden,false);
 assert.equal(nodes['clip-make-link'].hidden,true);
 assert.equal(nodes['clip-link-output'].focused,true);
 await nodes['clip-link-output'].fire('click');
 assert.equal(nodes['clip-make-link'].hidden,false);
 assert.equal(nodes['clip-link-output'].hidden,true);
 assert.equal(modes.fragment.getAttribute('aria-pressed'),'true');
 assert.deepEqual(writes,[]);
});
test('raw text, footer, YAML and no metadata share exact save/copy/download snapshot',async()=>{
 let saved=null,copied='',downloaded='';
 const {nodes}=mounted({
  notesFactory:()=>({setClip:v=>{saved=v;}}),
  request:async op=>op==='currentPage.info'?{status:'unavailable'}:{
   markdown:'## 正文\n\n含中文和 Unicode。\n',source:'https://example.com/a',
   title:'文章',site:'example.com',capturedAt:'2026-10-21T00:00:00Z'},
  clipboard:async value=>{copied=value;return {copied:true};},
  download:async data=>{downloaded=data.text;return {started:true};}
 });
 await nodes['clip-fetch'].fire('click');
 for(const style of ['footer','yaml','none','footer','yaml']){
  nodes['clip-include-source'].checked=style!=='none';
  if(style!=='none')nodes['clip-meta'].value=style;
  await nodes['clip-include-source'].fire('change');
  const body=nodes['clip-source'].value;
  await nodes['clip-show-preview'].fire('click');
  await nodes['clip-copy'].fire('click');await nodes['clip-download'].fire('click');
  assert.equal(saved.body,body);assert.equal(copied,body);assert.equal(downloaded,body);
  assert.equal((body.match(/来源：/g)||[]).length,style==='footer'?1:0);
  assert.equal((body.match(/^---$/gm)||[]).length,style==='yaml'?2:0);
  if(style==='none')assert.equal(body,'## 正文\n\n含中文和 Unicode。\n');
 }
});
test('source options restore across sessions and reconcile an uncertain write before retry',async()=>{
 const raw={markdown:'正文中的 [原文链接](https://example.com/ref)\n',source:'https://example.com/a',title:'网页'};
 const calls=[];let stored={enabled:true,format:'yaml'};
 const deps={request:async()=>raw,sourceStorage:async(op,args)=>{
  calls.push([op,args.key]);
  if(op==='storage.get')return {value:stored};
  stored=args.value;
  throw Object.assign(Error('lost receipt'),{code:'E_OUTCOME_UNKNOWN'});
 }};
 const {nodes}=mounted(deps);
 await nodes['clip-fetch'].fire('click');
 assert.match(nodes['clip-source'].value,/^---\n/);
 nodes['clip-include-source'].checked=false;
 await nodes['clip-include-source'].fire('change');
 assert.equal(nodes['clip-source'].value,raw.markdown);
 assert.equal(nodes['clip-source-status'].hidden,false);
 await nodes['clip-retry-source'].fire('click');
 assert.deepEqual(calls,[['storage.get','markdownSource'],['storage.set','markdownSource'],['storage.get','markdownSource']]);
 assert.equal(nodes['clip-source-status'].hidden,true);
 const reopened=mounted(deps).nodes;
 await reopened['clip-fetch'].fire('click');
 assert.equal(reopened['clip-include-source'].checked,false);
 assert.equal(reopened['clip-meta'].value,'yaml');
 assert.equal(reopened['clip-source'].value,raw.markdown);
});
test('150 KB Unicode with code fence survives source and preview without truncation',async()=>{
 const fence=String.fromCharCode(96).repeat(3);
 const raw='中'.repeat(49000)+'\n'+fence+'js\nconsole.log("中文");\n'+fence+'\n';
 const {nodes}=mounted({request:async()=>({
  markdown:raw,source:'https://example.com/code',title:'代码',site:'example.com'
 })});
 nodes['clip-include-source'].checked=true;nodes['clip-meta'].value='yaml';
 await nodes['clip-fetch'].fire('click');
 const expected=nodes['clip-source'].value;
 assert.ok(expected.length>49000);
 assert.ok(expected.startsWith('---\ntitle:'));
 assert.ok(expected.includes('console.log("中文");'));
 await nodes['clip-show-source'].fire('click');
 assert.equal(nodes['clip-source'].value,expected);
 await nodes['clip-show-preview'].fire('click');
 assert.equal(nodes['clip-source'].value,expected);
});


test('overlapping same-mode Host requests accept only the newest reply',async()=>{
 const first=deferred(),second=deferred();let n=0;
 const {nodes}=mounted({request:()=>++n===1?first.promise:second.promise});
 const older=nodes['clip-fetch'].fire('click');
 const newer=nodes['clip-fetch'].fire('click');
 second.resolve({markdown:'NEW',source:'https://example.com/a',title:'新',site:'example.com'});
 await newer;
 first.resolve({markdown:'OLD',source:'https://example.com/a',title:'旧',site:'example.com'});
 await older;
 assert.equal(nodes['clip-source'].value,'NEW');
 assert.equal(nodes['clip-fetch'].disabled,false);
});
test('save operation freezes mode and actions until Host confirms it',async()=>{
 let setBusy,clip;
 const {nodes,modes}=mounted({
  notesFactory:args=>{setBusy=args.onSaveBusy;return {setClip:v=>{clip=v;}};},
  request:async op=>op==='currentPage.info'?{status:'unavailable'}:
   {markdown:'要保存的内容',source:'https://example.com/a',title:'文章',site:'example.com'}
 });
 await nodes['clip-fetch'].fire('click');
 const before=clip.body;
 setBusy(true);await modes.fragment.fire('click');
 assert.equal(clip.body,before);
 assert.equal(nodes['clip-meta'].disabled,true);
 assert.equal(nodes['clip-include-source'].disabled,true);
 assert.ok(Object.values(modes).every(item=>item.disabled));
 for(const id of ['clip-make-link','clip-selection','clip-quote','clip-link-output'])assert.equal(nodes[id].disabled,true);
 assert.equal(nodes['clip-copy'].disabled,true);
 assert.equal(nodes['clip-download'].disabled,true);
 setBusy(false);
 assert.ok(Object.values(modes).every(item=>!item.disabled));
});
test('navigation clears all mode results and rejects a late article reply',async()=>{
 const slow=deferred();let reads=0;
 const {nodes,modes,root}=mounted({request:op=>op==='clip.article'?
  ++reads===1?Promise.resolve({markdown:'文章旧内容',source:'https://old.example/a',title:'旧',site:'old.example'}):slow.promise:
  Promise.resolve({markdown:'选区旧内容',source:'https://old.example/a',title:'旧',site:'old.example'})});
 await nodes['clip-fetch'].fire('click');
 await modes.fragment.fire('click');await nodes['clip-selection'].fire('click');
 await modes.article.fire('click');
 assert.equal(nodes['clip-source'].value,'文章旧内容');
 const reading=nodes['clip-fetch'].fire('click');
 root.events['opendesk-page-changed']();
 slow.resolve({markdown:'迟到正文',source:'https://old.example/a',title:'旧',site:'old.example'});
 await reading;
 for(const button of Object.values(modes)){
  await button.fire('click');
  assert.equal(nodes['clip-source'].value,'');
  assert.equal(nodes['clip-copy'].disabled,true);
 }
});
test('right-click launch cannot attach old selection to a different page context',async()=>{
 let draft=null;
 mounted({
  notesFactory:()=>({setClip:v=>{draft=v;}}),
  request:async op=>op==='currentPage.info'?
   {status:'available',url:'https://new.example/a',title:'新网页'}:{},
  launch:async()=>({toolId:'web-markdown-clipper',actionId:'save-selection',
   selection:'旧页面私密选区',source:{url:'https://old.example/a'},
   expiresAt:Date.now()+60000})
 });
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 assert.equal(draft,null);
});
test('returned Host result from another page is rejected instead of cached',async()=>{
 let current=null;
 const {nodes}=mounted({
  notesFactory:()=>({setClip:v=>{current=v;}}),
  request:async op=>op==='currentPage.info'?
   {status:'available',url:'https://expected.example/a',title:'预期网页'}:
   {markdown:'恶意串页内容',source:'https://different.example/a',title:'其他网页',site:'different.example'}
 });
 await Promise.resolve();await Promise.resolve();
 await nodes['clip-fetch'].fire('click');
 assert.equal(nodes['clip-source'].value,'');
 assert.equal(current,null);
 assert.match(nodes['clip-status'].textContent,/网页已变化/);
});

test('copy/download use accepted Markdown and strip unsafe leading-dot filename',async()=>{
  let copied='',downloaded;
  const {nodes}=mounted({
    request:async()=>({markdown:'# text\n',source:'https://example.com',title:'... unsafe/name',site:'A'}),
    clipboard:async text=>{copied=text;return {copied:true};},
    download:async data=>{downloaded=data;return {started:true};}
  });
  await nodes['clip-fetch'].fire('click');
  await nodes['clip-copy'].fire('click');
  assert.equal(copied,'# text\n');
  await nodes['clip-download'].fire('click');
  assert.equal(downloaded.text,copied);
  assert.equal(downloaded.filename.startsWith('.'),false);
  assert.match(downloaded.filename,/\.md$/);
});
test('changing pages clears cached Markdown before subsequent copy',async()=>{
  let copied=false;
  const {nodes,root}=mounted({
    request:async()=>({markdown:'SENSITIVE',source:'https://example.com',title:'A',site:'A'}),
    clipboard:async()=>{copied=true;return {copied:true};}
  });
  await nodes['clip-fetch'].fire('click');
  root.events['opendesk-page-changed']();
  await nodes['clip-copy'].fire('click');
  assert.equal(copied,false);
  assert.equal(nodes['clip-source'].value,'');
  assert.equal(nodes['clip-status'].dataset.error,'true');
});

test('copy shows a bottom receipt only after the clipboard confirms the write',async()=>{
 const response=deferred(),notices=[];
 const {nodes}=mounted({request:async()=>({markdown:'Edited Markdown',source:'https://example.com',title:'A'}),
  clipboard:()=>response.promise,notify:({message,type,position})=>{notices.push({message,type,position});return true;}});
 await nodes['clip-fetch'].fire('click');
 const copying=nodes['clip-copy'].fire('click');
 assert.deepEqual(notices,[]);
 response.resolve({copied:true});await copying;
 assert.deepEqual(notices,[{message:'已复制 Markdown',type:'success',position:'bottom-center'}]);
});

test('quote mode folds unsafe multiline titles into one escaped source link',async()=>{
 const {nodes,modes}=mounted({request:async()=>({
  markdown:'正文内容\n',source:'https://example.com/article',title:'复杂 [标题]\n另一行  ',site:'A'
 })});
 nodes['clip-include-source'].checked=true;
 await modes.fragment.fire('click');
 await nodes['clip-selection'].fire('click');
 await setQuote(nodes,true);
 assert.equal(nodes['clip-source'].value,
  '> 正文内容\n\n来源：[复杂 \\[标题\\] 另一行](https://example.com/article)\n');
});
test('late clipboard and download replies cannot override navigation or mode changes',async()=>{
 const copy=deferred(),download=deferred();
 let copyPayload='',downloadPayload='';
 const {nodes,root}=mounted({
  request:async()=>({markdown:'# 正文\n',source:'https://example.com/a',title:'现在',site:'A'}),
  clipboard:text=>{copyPayload=text;return copy.promise;},
  download:data=>{downloadPayload=data.text;return download.promise;}
 });
 await nodes['clip-fetch'].fire('click');
 const copying=nodes['clip-copy'].fire('click');
 root.events['opendesk-page-changed']();
 copy.resolve({copied:true});
 await copying;
 assert.equal(copyPayload,'# 正文\n');
 assert.equal(nodes['clip-status'].textContent,'网页已变化，请重新剪藏');
 assert.equal(nodes['clip-source'].value,'');
 await nodes['clip-fetch'].fire('click');
 const downloading=nodes['clip-download'].fire('click');
 await nodes['clip-make-link'].fire('click');
 download.resolve({started:true});
 await downloading;
 assert.equal(downloadPayload,'# 正文\n');
 assert.match(nodes['clip-status'].textContent,/已生成网页链接/);
 assert.equal(nodes['clip-source'].value,'[现在](https://example.com/a)\n');
});

test('a pending re-extraction preserves the visible draft without allowing export',async()=>{
 const next=deferred();let calls=0,copies=0;
 const {nodes}=mounted({
  request:()=>++calls===1?Promise.resolve({markdown:'旧内容',source:'https://old.example/a',title:'旧',site:'old.example'}):next.promise,
  clipboard:async()=>{copies++;return {copied:true};}
 });
 await nodes['clip-fetch'].fire('click');
 assert.equal(nodes['clip-site'].textContent,'old.example');
 const fetching=nodes['clip-fetch'].fire('click');
 assert.equal(nodes['clip-source'].value,'旧内容');
 assert.equal(nodes['clip-source'].readOnly,true);
 await nodes['clip-copy'].fire('click');
 assert.equal(copies,0,'stale content must not be exportable');
 next.resolve({markdown:'新内容',source:'https://old.example/a',title:'新',site:'old.example'});
 await fetching;
 assert.equal(nodes['clip-source'].value,'新内容');
 assert.equal(nodes['clip-site'].textContent,'old.example');
});
test('trusted export remains single-flight even if users repeat copy or download clicks',async()=>{
 const copy=deferred(),download=deferred();let copyCalls=0,downloadCalls=0;
 const {nodes}=mounted({
  request:async()=>({markdown:'# 内容',source:'https://example.com',title:'文章',site:'example.com'}),
  clipboard:()=>{copyCalls++;return copy.promise;},
  download:()=>{downloadCalls++;return download.promise;}
 });
 await nodes['clip-fetch'].fire('click');
 const copying=nodes['clip-copy'].fire('click');
 assert.equal(nodes['clip-copy'].disabled,true);
 assert.equal(nodes['clip-download'].disabled,true);
 await nodes['clip-copy'].fire('click');
 await nodes['clip-download'].fire('click');
 assert.equal(copyCalls,1);
 assert.equal(downloadCalls,0);
 copy.resolve({copied:true});await copying;
 assert.equal(nodes['clip-copy'].disabled,false);
 assert.equal(nodes['clip-download'].disabled,false);
 const downloading=nodes['clip-download'].fire('click');
 await nodes['clip-download'].fire('click');
 await nodes['clip-copy'].fire('click');
 assert.equal(downloadCalls,1);
 assert.equal(copyCalls,1);
 download.resolve({started:true});await downloading;
 assert.equal(nodes['clip-download'].disabled,false);
 assert.equal(nodes['clip-status'].textContent,'已请求下载，请在 Chrome 确认保存');
});
test('cancelled and uncertain exports never pretend to have succeeded or failed definitively',async()=>{
 let copyCode='E_CANCELLED',downloadCode='E_CANCELLED';
 const typedError=code=>Object.assign(new Error(code),{code});
 const {nodes}=mounted({
  request:async()=>({markdown:'中文内容',source:'https://example.com',title:'安全',site:'example.com'}),
  clipboard:async()=>{throw typedError(copyCode);},
  download:async()=>{throw typedError(downloadCode);}
 });
 await nodes['clip-fetch'].fire('click');
 await nodes['clip-copy'].fire('click');
 assert.equal(nodes['clip-status'].textContent,'已取消复制');
 assert.equal(nodes['clip-status'].dataset.error,'false');
 assert.equal(nodes['clip-source'].selected,undefined,'cancel must not automatically offer a manual copy');
 copyCode='E_OUTCOME_UNKNOWN';await nodes['clip-copy'].fire('click');
 assert.match(nodes['clip-status'].textContent,/复制结果未知/);
 assert.equal(nodes['clip-source'].selected,undefined,'unknown result must not falsely claim a copy failure');
 await nodes['clip-download'].fire('click');
 assert.equal(nodes['clip-status'].textContent,'已取消下载');
 assert.equal(nodes['clip-status'].dataset.error,'false');
 downloadCode='E_OUTCOME_UNKNOWN';await nodes['clip-download'].fire('click');
 assert.match(nodes['clip-status'].textContent,/下载结果未知/);
 copyCode='E_DENIED';await nodes['clip-copy'].fire('click');
 assert.equal(nodes['clip-source'].selected,true,'known copy failure retains manual fallback');
});

function previewTags(node,found=[]){
 if(node?.tagName)found.push(node);
 for(const child of node?.children||[])previewTags(child,found);
 return found;
}
test('right-click Markdown reaches source, nested semantic preview and save draft',async()=>{
 let draft=null;
 const markdown='## Selected heading\n\n3. Ordered\n   - Nested\n4. Next\n';
 const {nodes}=mounted({notesFactory:()=>({setClip:value=>{draft=value;}}),
  launch:async()=>({toolId:'web-markdown-clipper',actionId:'save-selection',
   selection:'Selected heading Ordered Nested Next',selectionMarkdown:markdown,
   source:{url:'https://example.com/post'},expiresAt:Date.now()+60000})});
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 assert.equal(nodes['clip-source'].value,markdown);
 assert.equal(draft.body,markdown);
 const tags=previewTags(nodes['clip-preview']);
 assert.equal(tags.find(n=>n.tagName==='H2').children[0].textContent,'Selected heading');
 const ol=tags.find(n=>n.tagName==='OL');
 assert.equal(ol.start,'3');assert.equal(ol.children.length,2);
 const nested=ol.children[0].children.find(n=>n.tagName==='UL');
 assert.ok(nested,'nested list belongs to the parent list item');
 assert.equal(nested.children[0].children[0].textContent,'Nested');
 assert.match(nodes['clip-status'].textContent,/选区及格式/);
});
test('formal read-only preview renders Markdown structure without injecting webpage HTML',async()=>{
 const fence=String.fromCharCode(96).repeat(3);
 const sample=[
  '# 中文标题','','含 **粗体** 与 [安全链接](https://example.com/a)',
  '', '- 第一项','- 第二项','',fence+'js',
  'const value = 42;',fence,
  '', '| 名称 | 值 |','| --- | --- |','| 甲 | 乙 |',
  '', '> 引用文本','','<script>window.pwned = true</script>',
  '', '[不安全链接](javascript:alert)'
 ].join('\n');
 const {nodes}=mounted({request:async()=>({markdown:sample,source:'https://example.com/a',title:'中文标题',site:'example.com'})});
 await nodes['clip-fetch'].fire('click');
 await nodes['clip-show-preview'].fire('click');
 assert.equal(nodes['clip-preview'].hidden,false);
 const all=previewTags(nodes['clip-preview']);
 const tag=name=>all.filter(node=>node.tagName===name);
 for(const name of ['H1','STRONG','A','UL','LI','PRE','CODE','TABLE','THEAD','TBODY','BLOCKQUOTE']){
  assert.ok(tag(name).length,name+' should render as its semantic element');
 }
 assert.equal(tag('A').length,1,'javascript: links must not be actionable');
 assert.equal(tag('SCRIPT').length,0,'untrusted text must not become executable HTML');
 assert.equal(tag('IMG').length,0,'preview must not fetch external images');
 assert.equal(tag('A')[0].href,'https://example.com/a');
 assert.equal(tag('A')[0].rel,'noopener noreferrer');
});
test('YAML source metadata stays text and cannot become DOM injection',async()=>{
 const {nodes}=mounted({request:async()=>({
  markdown:'# 正文\n',source:'https://example.com/a',
  title:'"<script>alert(1)</script>"',site:'example.com',capturedAt:'2026-10-20T00:00:00Z'
 })});
 nodes['clip-include-source'].checked=true;nodes['clip-meta'].value='yaml';
 await nodes['clip-fetch'].fire('click');
 const elements=previewTags(nodes['clip-preview']);
 assert.ok(elements.some(e=>e.tagName==='PRE'));
 assert.equal(elements.filter(e=>e.tagName==='SCRIPT').length,0);
 assert.match(nodes['clip-source'].value,/^---\ntitle:/);
});

test('offline preview must embed the exact formal HTML and reuse official JS and CSS',async()=>{
 const [html,stage,wrapper]=await Promise.all([
  readFile(new URL('../src/index.html',import.meta.url),'utf8'),
  readFile(new URL('../preview/stage.html',import.meta.url),'utf8'),
  readFile(new URL('../preview/index.html',import.meta.url),'utf8')
 ]);
 assert.ok(stage.includes('\n'+html+'\n'),'stage must embed the exact official UI, not a redesigned copy');
 const scripts=[...stage.matchAll(/src="data:text\/javascript;base64,([^"]+)"/g)].map(m=>Buffer.from(m[1],'base64').toString());
 assert.equal(scripts[1],await readFile(new URL('../src/notes.js',import.meta.url),'utf8'));
 assert.equal(scripts[2],source);
 const {compileSharedToolCss}=await import('../../../scripts/preview/shared-tool-design.mjs');
 const css=await compileSharedToolCss(await readFile(new URL('../src/style.css',import.meta.url),'utf8'));
 assert.ok(stage.includes('<style>'+css+'</style>'));
 assert.match(wrapper,/prototypes\/sidebar\/react-preview\/index.html/);
 assert.match(wrapper,/非真实设备结果/);
 assert.match(scripts[0],/模拟复制（未写入系统剪贴板）/);
 assert.match(scripts[0],/模拟下载（未创建磁盘文件）/);
 for(const action of ['quota','failure','unknown'])assert.ok(scripts[0].includes(action),'preview needs '+action);
});

test('one-use right-click selection strips sensitive URL fields and fragments before local save',async()=>{
 let current=null;
 const {nodes}=mounted({
  notesFactory:()=>({setClip:value=>{current=value;}}),
  launch:async()=>({
   toolId:'web-markdown-clipper',actionId:'save-selection',
   selection:'选中一段内容',
   source:{url:'https://example.com/article?access_token=SECRET&mode=read&session_id=ABC#jwt=FRAGMENT'},
   expiresAt:Date.now()+60000
  })
 });
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 assert.equal(current?.body,'选中一段内容');
 assert.equal(current?.source,'https://example.com/article?mode=read');
 assert.equal(nodes['clip-site'].textContent,'example.com');
 assert.match(nodes['clip-status'].textContent,/点击「保存摘录」/);
});
test('expired right-click tickets do not insert stale content into notes',async()=>{
 let current=null;
 mounted({
  notesFactory:()=>({setClip:value=>{current=value;}}),
  launch:async()=>({toolId:'web-markdown-clipper',actionId:'save-selection',
   selection:'expired',source:{url:'https://example.com/'},expiresAt:Date.now()-1000})
 });
 await Promise.resolve();await Promise.resolve();
 assert.equal(current,null);
});

test('navigation while the one-shot right-click ticket is in flight cannot restore stale selection',async()=>{
 const pending=deferred();let saved=null;
 const {nodes,root}=mounted({
  notesFactory:()=>({setClip:value=>{saved=value;}}),
  launch:()=>pending.promise
 });
 root.events['opendesk-page-changed']();
 pending.resolve({toolId:'web-markdown-clipper',actionId:'save-selection',
  selection:'旧页面敏感内容',source:{url:'https://old.example/a'},expiresAt:Date.now()+60000});
 await Promise.resolve();await Promise.resolve();
 assert.equal(saved,null,'stale selection must not reach the Save button');
 assert.equal(nodes['clip-source'].value,'');
 assert.equal(nodes['clip-status'].textContent,'网页已变化，请重新剪藏');
});
test('a failed link action restores the previous tab and rejects a late right-click ticket',async()=>{
 const pending=deferred();let saved=null;
 const {nodes,modes}=mounted({
  notesFactory:()=>({setClip:value=>{saved=value;}}),
  launch:()=>pending.promise
 });
 await nodes['clip-make-link'].fire('click');
 pending.resolve({toolId:'web-markdown-clipper',actionId:'save-selection',
  selection:'旧选区',source:{url:'https://old.example/a'},expiresAt:Date.now()+60000});
 await Promise.resolve();await Promise.resolve();
 assert.equal(saved,null);
 assert.equal(nodes['clip-fetch'].textContent,'提取当前文章');
 assert.equal(modes.article.getAttribute('aria-pressed'),'true');
 assert.equal(nodes['clip-source'].value,'');
});

test('region mode: one Host request waits for webpage click and renders only its returned Markdown',async()=>{
 const started=deferred(),calls=[];
 const {nodes,modes}=mounted({request:(operation,args)=>{calls.push({operation,args});return started.promise;}});
 assert.equal(nodes['clip-region-instructions'].hidden,true);
 await modes.fragment.fire('click');
 assert.equal(nodes['clip-fetch'].textContent,'点选网页区域');
 assert.equal(nodes['clip-region-instructions'].hidden,false);
 assert.equal(nodes['clip-region-keys'].hidden,true);
 assert.equal(nodes['clip-fetch'].getAttribute('aria-describedby'),'clip-region-instructions');
 assert.match(nodes['clip-selection-hint'].textContent,/＋ 追加/);
 const reading=nodes['clip-fetch'].fire('click');
 assert.equal(nodes['clip-region-keys'].hidden,false);
 assert.equal(nodes['clip-fetch'].textContent,'取消点选');
 assert.equal(calls[0].operation,'clip.region');
 assert.match(calls[0].args.pickId,/^[a-z0-9]+$/i);
 assert.equal(nodes['clip-source'].value,'');
 started.resolve({mode:'clip.region',source:'https://example.com/a',
  title:'AI 回答',site:'example.com',loadedOnly:true,append:false,markdown:'# 回答 A\n\n仅本条正文\n'});
 await reading;
 assert.equal(nodes['clip-source'].value,'# 回答 A\n\n仅本条正文\n');
 assert.equal(nodes['clip-fetch'].textContent,'重新选择区域');
 assert.equal(nodes['clip-region-keys'].hidden,true);
 assert.match(nodes['clip-status'].textContent,/DOM 快照/);
 assert.equal(nodes['clip-copy'].disabled,false);
 await modes.article.fire('click');
 assert.equal(nodes['clip-region-instructions'].hidden,true);
 assert.equal(nodes['clip-fetch'].getAttribute('aria-describedby'),null);
});
function mountedRegion(options={}){
 const picks=[],cancels=[];
 const ui=mounted({...options,initialMode:'fragment',request:(operation,args)=>{
  if(operation==='clip.region'){
   const reply=deferred();
   picks.push({args,...reply});
   return reply.promise;
  }
  if(operation==='clip.region.cancel'){
   cancels.push(args.pickId);
   return Promise.resolve({cancelled:true});
  }
  return Promise.resolve(operation==='clip.article'?
   {mode:operation,markdown:'ARTICLE',source:'https://example.com/a'}:{});
 }});
 const {nodes}=ui;
 return {...ui,picks,cancels,editor:nodes['clip-source'],fetch:nodes['clip-fetch']};
}
const regionResult=(markdown,append=false)=>({mode:'clip.region',source:'https://example.com/a',title:'标题',markdown,append});
const nextTurn=()=>new Promise(setImmediate);

function conversationResult(markdown){
 return {markdown,source:'https://chatgpt.com/c/example',site:'chatgpt.com',title:'示例对话',
  mode:'clip.conversation',conversation:{scope:'all',rounds:2,messages:4,warning:''}};
}
function mountedConversation(preferences){
 const calls=[];
 const {nodes,modes,root}=mounted({preferences,request(operation,args){
  const reply=deferred();
  calls.push({operation,args,reply});
  return reply.promise;
 }});
 return {nodes,modes,root,calls,tab:modes.conversation,fetch:nodes['clip-fetch'],editor:nodes['clip-source'],
  hint:nodes['clip-conversation-hint'],summary:nodes['clip-conversation-summary']};
}
test('conversation has one action and reads loaded messages only on click',async()=>{
 const {calls,tab,modes,fetch,editor,nodes,hint,summary}=mountedConversation();
 assert.equal(hint.hidden,true);
 await tab.fire('click');
 assert.equal(hint.hidden,false);
 assert.equal(nodes['clip-selection'].hidden,true);
 assert.doesNotMatch(nodes['clip-selection-hint'].textContent,/最近一轮|最后一轮/);
 assert.equal(fetch.textContent,'提取当前对话');
 assert.equal(fetch.getAttribute('aria-describedby'),hint.id);
 assert.equal(summary.hidden,true);
 assert.equal(calls.length,0);
 const reading=fetch.fire('click');
 assert.equal(fetch.textContent,'取消提取');
 assert.equal(calls[0].operation,'clip.conversation');
 assert.deepEqual(structuredClone(calls[0].args),{});
 calls[0].reply.resolve(conversationResult('全部内容'));
 await reading;
 assert.equal(editor.value,'全部内容');
 assert.equal(summary.hidden,false);
 assert.equal(summary.textContent,'已提取 2 轮，共 4 条消息');
 assert.equal(fetch.textContent,'提取当前对话');
 await modes.article.fire('click');
 assert.equal(hint.hidden,true);
 assert.equal(summary.hidden,true);
 assert.equal(calls.length,1);
});

test('conversation preview shows escaped brackets as text, preserving code and Markdown',async()=>{
 const {tab,fetch,calls,editor,nodes}=mountedConversation();
 const markdown='\\[3, 1, 2\\]\n\n\x60\\[code\\]\x60\n\n[链接](https://example.com)';
 await tab.fire('click');
 const reading=fetch.fire('click');
 calls[0].reply.resolve(conversationResult(markdown));
 await reading;
 const tags=previewTags(nodes['clip-preview']);
 assert.equal(tags.filter(n=>n.tagName==='SPAN').map(n=>n.textContent).join(''),'[3, 1, 2]');
 assert.equal(tags.find(n=>n.tagName==='CODE').textContent,'\\[code\\]');
 assert.equal(tags.find(n=>n.tagName==='A').textContent,'链接');
 assert.equal(editor.value,markdown);
});

async function editedConversation(){
 const fixture=mountedConversation();
 const {tab,fetch,calls,editor}=fixture;
 await tab.fire('click');
 const reading=fetch.fire('click');
 assert.equal(calls[0]?.operation,'clip.conversation');
 calls[0].reply.resolve(conversationResult('原文'));
 await reading;
 assert.equal(editor.value,'原文');
 editor.value='手动编辑';
 await editor.fire('input');
 return fixture;
}
test('failed and oversized conversation retries preserve the edited Markdown',async()=>{
 const {fetch,calls,editor,nodes}=await editedConversation();
 const failed=fetch.fire('click');
 const partial=conversationResult('不完整的对话');
 partial.conversation.scope='latest';
 calls[1].reply.resolve(partial);
 await failed;
 assert.equal(editor.value,'手动编辑');
 assert.match(nodes['clip-status'].textContent,/无法核对提取结果/);
 const oversized=fetch.fire('click');
 calls[2].reply.resolve(conversationResult('中'.repeat(53333)+'ab'));
 await oversized;
 assert.equal(editor.value,'手动编辑');
 assert.match(nodes['clip-status'].textContent,/超过|超限/);
 assert.equal(nodes['clip-copy'].disabled,false);
});
test('second fetch cancels conversation locally and a late result cannot replace either draft',async()=>{
 const {fetch,calls,editor,nodes}=await editedConversation();
 const pending=fetch.fire('click');
 assert.equal(fetch.disabled,false);
 const cancel=fetch.fire('click');
 assert.equal(calls.length,2);
 await cancel;
 assert.equal(editor.value,'手动编辑');
 assert.equal(nodes['clip-copy'].disabled,false);
 const retry=fetch.fire('click');
 calls[2].reply.resolve(conversationResult('新结果'));
 await retry;
 calls[1].reply.resolve(conversationResult('已取消的结果'));
 await pending;
 assert.equal(editor.value,'新结果');
});
test('navigation clears conversation edits and metrics and ignores a late extraction',async()=>{
 const {root,fetch,calls,editor,summary,nodes}=await editedConversation();
 const pending=fetch.fire('click');
 root.events['opendesk-page-changed']();
 assert.equal(editor.value,'');
 calls[1].reply.resolve(conversationResult('旧页结果'));
 await pending;
 assert.equal(editor.value,'');
 if(!summary.hidden)assert.doesNotMatch(summary.textContent,/2\s*轮|4\s*条/);
 assert.equal(nodes['clip-copy'].disabled,true);
});
test('selecting conversation saves the mode before extraction and restores it without reading messages',async()=>{
 let saved=null;
 const preferences=async(operation,args)=>{
  if(operation==='clipNotes.setPreference')saved=args.mode;
  return {mode:saved};
 };
 const first=mountedConversation(preferences);
 await first.tab.fire('click');
 await nextTurn();
 assert.equal(saved,'conversation');
 assert.equal(first.calls.length,0);
 const restored=mountedConversation(preferences);
 await nextTurn();
 assert.equal(restored.tab.getAttribute('aria-pressed'),'true');
 assert.equal(restored.hint.hidden,false);
 assert.equal(restored.fetch.textContent,'提取当前对话');
 assert.equal(restored.calls.length,0);
});

test('region appends each pick in order and adds the final plain pick before exiting',async()=>{
 const {nodes,picks,cancels,fetch,editor}=mountedRegion();
 const reading=fetch.fire('click');
 assert.equal(picks[0].args.previousPickId,undefined);
 const sections=['A','B','C'];
 for(const [index,section] of sections.entries()){
  picks[index].resolve(regionResult(section,true));
  await nextTurn();
  assert.equal(editor.value,sections.slice(0,index+1).join('\n\n'));
  assert.equal(picks.length,index+2,'each accepted append starts exactly one more pick');
  assert.equal(picks[index+1].args.previousPickId,picks[index].args.pickId);
  assert.equal(fetch.textContent,'完成点选');
 }
 const ids=picks.map(({args})=>args.pickId);
 ids.forEach(id=>assert.match(id,/^[a-z0-9]+$/i));
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(cancels,[]);
 // A plain click and Enter both return append:false from the page picker.
 picks[3].resolve(regionResult('D',false));
 await reading;
 assert.equal(editor.value,'A\n\nB\n\nC\n\nD');
 assert.equal(picks.length,4,'a plain result ends the chain');
 assert.equal(fetch.textContent,'重新选择区域');
 assert.match(nodes['clip-status'].textContent,/已追加最后一段/);
});

test('first region append adds to an existing same-page draft and continues picking',async()=>{
 const {picks,fetch,editor}=mountedRegion();
 const first=fetch.fire('click');
 picks[0].resolve(regionResult('Existing draft',false));
 await first;

 const reading=fetch.fire('click');
 assert.equal(picks[1].args.previousPickId,undefined);
 picks[1].resolve(regionResult('Appended',true));
 await nextTurn();
 assert.equal(editor.value,'Existing draft\n\nAppended');
 assert.equal(picks.length,3);
 assert.equal(picks[2].args.previousPickId,picks[1].args.pickId);
 await fetch.fire('click');
 picks[2].reject(Error('已取消区域点选'));
 await reading;
});

test('region continuation appends to edits made during the second wait before the generated footer',async()=>{
 let saved=null,copied=null,downloaded=null;
 const {nodes,picks,fetch,editor}=mountedRegion({
  notesFactory:()=>({setClip:v=>{saved=v;}}),
  clipboard:async value=>{copied=value;return {copied:true};},
  download:async value=>{downloaded=value.text;return {started:true};}
 });
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('第一段\n',true));
 await nextTurn();
 assert.equal(picks.length,2);
 await nodes['clip-show-source'].fire('click');
 assert.equal(editor.readOnly,false);
 editor.value=editor.value.replace('第一段','手动修改');
 await editor.fire('input');
 nodes['clip-include-source'].checked=true;
 await nodes['clip-include-source'].fire('change');
 assert.equal(editor.value,'手动修改\n\n来源：[标题](https://example.com/a)\n');
 picks[1].resolve(regionResult('第二段\n',true));
 await nextTurn();
 const combined='手动修改\n\n第二段\n\n来源：[标题](https://example.com/a)\n';
 assert.equal(editor.value,combined);
 assert.equal(picks.length,3);
 await fetch.fire('click');
 picks[2].reject(Error('区域点选已取消'));
 await reading;
 assert.equal(saved.body,combined);
 await nodes['clip-copy'].fire('click');await nodes['clip-download'].fire('click');
 assert.equal(copied,combined);assert.equal(downloaded,combined);
});

test('final plain region pick appends after edits to the draft and before its source footer',async()=>{
 const {nodes,picks,fetch,editor}=mountedRegion();
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('First',true));
 await nextTurn();
 editor.value='Edited first';
 await editor.fire('input');
 nodes['clip-include-source'].checked=true;
 await nodes['clip-include-source'].fire('change');

 picks[1].resolve(regionResult('Last',false));
 await reading;
 assert.equal(editor.value,'Edited first\n\nLast\n来源：[标题](https://example.com/a)\n');
});

test('separately captured ordered lists keep their own starting numbers',async()=>{
 const {nodes,picks,fetch,editor}=mountedRegion();
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('1. First\n2. Second\n',true));
 await nextTurn();
 picks[1].resolve(regionResult('1. New first\n2. New second\n',true));
 await nextTurn();
 await fetch.fire('click');
 picks[2].reject(Error('区域点选已取消'));
 await reading;
 assert.equal(editor.value,'1. First\n2. Second\n\n<!-- -->\n\n1. New first\n2. New second\n');
 await nodes['clip-show-preview'].fire('click');
 const lists=nodes['clip-preview'].children[0].children;
 assert.deepEqual(lists.map(list=>[list.tagName,list.start,list.children.length]),[['OL','1',2],['OL','1',2]]);
});

test('region export checks edited Markdown and source metadata against the UTF-8 limit',async()=>{
 const exported=[];
 const {nodes,picks,fetch,editor}=mountedRegion({
  clipboard:async value=>{exported.push(value);return {copied:true};},
  download:async value=>{exported.push(value.text);return {started:true};}
 });
 const reading=fetch.fire('click');
 const exact='中'.repeat(53333)+'x';
 picks[0].resolve(regionResult(exact,false));
 await reading;
 nodes['clip-include-source'].checked=true;
 await nodes['clip-include-source'].fire('change');
 assert.match(editor.value,/来源：/);
 await nodes['clip-copy'].fire('click');
 assert.match(nodes['clip-status'].textContent,/超过 160,000 字节/);
 nodes['clip-include-source'].checked=false;
 await nodes['clip-include-source'].fire('change');
 editor.value=exact+'a';await editor.fire('input');
 await nodes['clip-download'].fire('click');
 assert.match(nodes['clip-status'].textContent,/超过 160,000 字节/);
 assert.equal(editor.value,exact+'a');
 assert.equal(exported.length,0);
 editor.value=exact;await editor.fire('input');
 await nodes['clip-copy'].fire('click');await nodes['clip-download'].fire('click');
 assert.deepEqual(exported,[exact,exact]);
});

for(const [label,message,status,isError] of [
 ['a webpage Escape reply','已取消区域点选','点选完成，已保留追加的内容',false],
 ['a failed pick','读取期间文档或授权已失效','读取期间文档或授权已失效',true]
]){
 test('region continuation ends on '+label+' and preserves the edited draft',async()=>{
  const {nodes,picks,cancels,fetch,editor}=mountedRegion();
  const reading=fetch.fire('click');
  picks[0].resolve(regionResult('A',true));
  await nextTurn();
  assert.equal(picks.length,2);
  editor.value='手动修改 A';await editor.fire('input');
  picks[1].reject(Error(message));
  await nextTurn();
  assert.equal(editor.value,'手动修改 A');
  assert.equal(picks.length,2);
  assert.deepEqual(cancels,[]);
  assert.equal(fetch.textContent,'重新选择区域');
  assert.equal(nodes['clip-status'].textContent,status);
  assert.equal(nodes['clip-status'].dataset.error,String(isError));
  assert.equal(nodes['clip-copy'].disabled,false);
  await reading;
 });
}

test('ending a region session with the sidebar button fences off its late append from a fresh replacement',async()=>{
 const {picks,cancels,fetch,editor}=mountedRegion();
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('A',true));
 await nextTurn();
 assert.equal(picks.length,2);
 await fetch.fire('click');
 assert.deepEqual(cancels,[picks[1].args.pickId]);
 assert.equal(editor.value,'A');
 const fresh=fetch.fire('click');
 assert.equal(picks.length,3);
 assert.equal(picks[2].args.previousPickId,undefined);
 assert.notEqual(picks[2].args.pickId,picks[1].args.pickId);
 picks[1].resolve(regionResult('LATE',true));
 await reading;
 assert.equal(editor.value,'A');
 assert.equal(picks.length,3);
 assert.equal(fetch.textContent,'取消点选');
 picks[2].resolve(regionResult('NEW',false));
 await fresh;
 assert.equal(editor.value,'NEW');
});

test('sidebar Escape completes the active continuation and keeps the edited draft',async()=>{
 const {root,nodes,picks,cancels,fetch,editor}=mountedRegion();
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('A',true));
 await nextTurn();
 assert.equal(picks.length,2);
 editor.value='手动修改 A';await editor.fire('input');
 let prevented=false;
 root.events.keydown({key:'Escape',preventDefault:()=>{prevented=true;}});
 assert.equal(prevented,true);
 assert.deepEqual(cancels,[picks[1].args.pickId]);
 picks[1].reject(Error('区域点选已取消'));
 await reading;
 assert.equal(editor.value,'手动修改 A');
 assert.equal(picks.length,2);
 assert.equal(fetch.textContent,'重新选择区域');
 assert.equal(nodes['clip-status'].textContent,'点选完成，已保留追加的内容');
 assert.equal(nodes['clip-status'].dataset.error,'false');
});

test('the sidebar button reports completion after an append in the current session',async()=>{
 const {nodes,picks,fetch,editor}=mountedRegion();
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('Confirmed',true));
 await nextTurn();
 await fetch.fire('click');
 picks[1].reject(Error('已取消区域点选'));
 await reading;
 assert.equal(editor.value,'Confirmed');
 assert.equal(fetch.textContent,'重新选择区域');
 assert.equal(nodes['clip-status'].textContent,'点选完成，已保留追加的内容');
 assert.equal(nodes['clip-status'].dataset.error,'false');
});

test('the sidebar button reports cancellation before the first pick even with a prior draft',async()=>{
 const {nodes,picks,fetch,editor}=mountedRegion();
 const first=fetch.fire('click');
 picks[0].resolve(regionResult('Existing draft',false));
 await first;

 const reading=fetch.fire('click');
 await fetch.fire('click');
 picks[1].reject(Error('已取消区域点选'));
 await reading;
 assert.equal(editor.value,'Existing draft');
 assert.equal(nodes['clip-status'].textContent,'已取消区域点选');
 assert.equal(nodes['clip-status'].dataset.error,'false');
});

test('leaving region mode cancels its active continuation and keeps the accepted region on return',async()=>{
 const {modes,picks,cancels,fetch,editor}=mountedRegion();
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('A',true));
 await nextTurn();
 assert.equal(picks.length,2);
 await modes.article.fire('click');
 assert.deepEqual(cancels,[picks[1].args.pickId]);
 await fetch.fire('click');
 picks[1].resolve(regionResult('LATE',true));
 await reading;
 assert.equal(editor.value,'ARTICLE');
 await modes.fragment.fire('click');
 assert.equal(editor.value,'A');
 assert.equal(picks.length,2);
});

test('navigation during a region continuation retains the edited draft and fences off both documents',async()=>{
 let saved=null;
 const {root,nodes,picks,cancels,fetch,editor}=mountedRegion({notesFactory:()=>({setClip:value=>{saved=value;}})});
 nodes['clip-include-source'].checked=true;
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult('Original',true));
 await nextTurn();
 assert.equal(picks.length,2);
 const retained='Edited original\n来源：[标题](https://example.com/a)\n';
 editor.value=retained;await editor.fire('input');
 root.events['opendesk-page-changed']();
 assert.deepEqual(cancels,[picks[1].args.pickId]);
 assert.equal(editor.value,retained);
 assert.equal(saved.source,'https://example.com/a');
 assert.equal(saved.body,retained);
 picks[1].resolve(regionResult('Late old-document reply',true));
 await reading;
 assert.equal(editor.value,retained);
 assert.equal(picks.length,2);
 const fresh=fetch.fire('click');
 const source='https://example.com/b';
 assert.equal(picks[2].args.previousPickId,undefined);
 picks[2].resolve({...regionResult('New document',true),source,title:'New title'});
 await fresh;
 assert.equal(editor.value,retained);
 assert.equal(saved.source,'https://example.com/a');
 assert.match(nodes['clip-status'].textContent,/已保留上一网页的草稿/);
 assert.equal(picks.length,3,'a cross-page append must stop without requesting another pick');
 const replacement=fetch.fire('click');
 picks[3].resolve({...regionResult('New document',false),source,title:'New title'});
 await replacement;
 const newDraft='New document\n来源：[New title](https://example.com/b)\n';
 assert.equal(editor.value,newDraft);
 assert.equal(picks.length,4);
 assert.equal(saved.body,newDraft);
 assert.equal(saved.source,source);
});

const utf8Bytes=value=>Buffer.byteLength(value,'utf8');
test('final plain region pick preserves confirmed content when the combined draft exceeds the UTF-8 limit',async()=>{
 const {nodes,picks,fetch,editor}=mountedRegion();
 const original='中'.repeat(53332);
 const final='🌐';
 assert.equal(utf8Bytes(original+'\n\n'+final),160002);
 const reading=fetch.fire('click');
 picks[0].resolve(regionResult(original,true));
 await nextTurn();
 picks[1].resolve(regionResult(final,false));
 await reading;
 assert.equal(editor.value.length,original.length);
 assert.equal(editor.value,original);
 assert.equal(fetch.textContent,'重新选择区域');
 assert.match(nodes['clip-status'].textContent,/超过 160,000 字节/);
});

for(const [label,footer] of [['without source',''],['including the generated source footer','\n来源：[标题](https://example.com/a)\n']]){
 for(const bytes of [160000,160001]){
  test('region append '+(bytes===160000?'accepts ':'rejects ')+bytes+' UTF-8 bytes '+label,async()=>{
   const {nodes,picks,fetch,editor}=mountedRegion();
   nodes['clip-include-source'].checked=Boolean(footer);
   const original='中'.repeat(53000);
   const reading=fetch.fire('click');
   picks[0].resolve(regionResult(original,true));
   await nextTurn();
   assert.equal(picks.length,2);
   const addition='🌐'+'x'.repeat(bytes-utf8Bytes(original+'\n\n🌐'+footer));
   const combined=original+'\n\n'+addition+footer;
   assert.equal(utf8Bytes(combined),bytes);
   if(footer)assert.ok(utf8Bytes(original+'\n\n'+addition)<160000);
   picks[1].resolve(regionResult(addition,true));
   await nextTurn();
   if(bytes===160000){
    assert.equal(editor.value,combined);
    assert.equal(picks.length,3);
    await fetch.fire('click');
    picks[2].reject(Error('区域点选已取消'));
   }else{
    assert.equal(editor.value,original+footer);
    assert.equal(picks.length,2);
    assert.match(nodes['clip-status'].textContent,/超过/);
    assert.equal(fetch.textContent,'重新选择区域');
   }
   await reading;
  });
 }
}
test('last selected tab restores from scoped storage and late reads cannot override user input',async()=>{
 let cached='quote',writes=[];
 const {nodes,modes}=mounted({initialMode:'fragment',preferences:async(op,args)=>{
  if(op==='clipNotes.getPreference')return {mode:cached};
  cached=args.mode;writes.push(args.mode);return {mode:cached};
 }});
 await new Promise(setImmediate);
 assert.equal(nodes['clip-quote'].checked,true);
 assert.equal(nodes['clip-quote-option'].hidden,true);
 assert.equal(modes.fragment.getAttribute('aria-pressed'),'true');
 await nodes['clip-make-link'].fire('click');
 assert.equal(cached,'quote');assert.deepEqual(writes,[]);
 const gate=deferred();
 const second=mounted({initialMode:'fragment',preferences:(op,args)=>op==='clipNotes.getPreference'?gate.promise:Promise.resolve({mode:args.mode})});
 await second.modes.article.fire('click');gate.resolve({mode:'quote'});await new Promise(setImmediate);
 assert.equal(second.nodes['clip-fetch'].textContent,'提取当前文章');
});
test('retrying an unconfirmed preference reads storage before writing again',async()=>{
 let cached='region',writes=0,reads=0;
 const {nodes,modes}=mounted({initialMode:'fragment',preferences:async(op,args)=>{
  if(op==='clipNotes.getPreference'){reads++;return {mode:cached};}
  writes++;cached=args.mode;
  throw Object.assign(Error('回执未确认'),{code:'E_OUTCOME_UNKNOWN'});
 }});
 await new Promise(setImmediate);
 await modes.article.fire('click');await new Promise(setImmediate);
 assert.match(nodes['clip-mode-status'].textContent,/结果未知/);
 await modes.article.fire('click');await new Promise(setImmediate);
 assert.equal(reads,2);assert.equal(writes,1);
 assert.equal(nodes['clip-mode-status'].hidden,true);
});
