import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunContext,relayContextRequest} from '../../src/framework/context.js';
import {PageError, encodeValue, decodeValue} from '../../src/framework/control/value.js';
import {createControllerDriver} from '../../src/framework/control/native-driver.js';
import {installPackagedPageSession} from '../../src/scripting/packaged/page-session.js';
import {createLocatorDescriptor, validateLocatorDescriptor} from '../../src/framework/control/locator-contract.js';
import {JSDOM} from 'jsdom';
import {createLocatorDOM, locate, accessibleName, semanticRole} from '../../src/scripting/packaged/locator-dom.js';
import {compileWorkflow} from '../../src/framework/workflow/compiler.js';
import {emptyWorkflow} from '../../src/framework/workflow/contract.js';
import {runInNewContext} from 'node:vm';

const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
const target = {mode:'borrowed',tabId:17,frameId:0,documentId:'doc-A',allowedOrigin:'https://example.test',
  url:'https://example.test/form',browserSessionIncarnation:'browser-A',targetVersion:3};
const identity = {tag:'controller-run',runId:'modern-run',ownerEpoch:2,hostInstanceId:'host-A',
  hostDocumentId:'host-doc',target};
const revision = {scriptId:'modern-script',revision:1,sourceHash:'a'.repeat(64),pinKey:'pin:modern'};

class Element {
  constructor(tagName, attrs = {}, text = '') {
    this.tagName=tagName.toUpperCase(); this.nodeType=1; this.attrs={...attrs};
    this.children=[]; this.parentElement=null; this.isConnected=true; this.textContent=text;
    this.id=attrs.id || ''; this.type=attrs.type || (tagName === 'input' ? 'text' : '');
    this.value=attrs.value || ''; this.labels=[]; this.disabled=false; this.readOnly=false;
    if(this.tagName==='INPUT' && ['checkbox','radio'].includes(this.type)) this.checked=Boolean(attrs.checked);
    this.events=[]; this.box={left:10,top:10,width:130,height:28,right:140,bottom:38};
  }
  get childNodes() { return [{nodeType:3,textContent:this.textContent},...this.children]; }
  getAttribute(name) { return Object.hasOwn(this.attrs,name) ? this.attrs[name] : null; }
  hasAttribute(name) { return Object.hasOwn(this.attrs,name); }
  setAttribute(name,value) { this.attrs[name]=String(value); }
  removeAttribute(name) { delete this.attrs[name]; }
  append(child) { child.parentElement=this;this.children.push(child);return child; }
  replaceWith(next) {
    const old=this.parentElement, i=old.children.indexOf(this);
    old.children[i]=next;next.parentElement=old;this.isConnected=false;
  }
  contains(other) { for(let el=other;el;el=el.parentElement) if(el===this)return true; return false; }
  getBoundingClientRect() { return this.box; }
  get size() { return 1; }
  get innerText() { return this.textContent; }
  get options() { return this.children.filter(el=>el.tagName==='OPTION'); }
  matches(selector) { return selector===':disabled' && this.disabled; }
  closest(selector) {
    const tags=selector.split(',').map(x=>x.trim());
    for(let el=this;el;el=el.parentElement) if(tags.some(s=>s===el.tagName.toLowerCase() ||
      s==='[role="dialog"]' && el.getAttribute('role')==='dialog' ||
      s==='[aria-disabled="true"]' && el.getAttribute('aria-disabled')==='true' ||
      s==='[inert]' && el.hasAttribute('inert'))) return el;
    return null;
  }
  querySelectorAll(selector) { return descendants(this).filter(el=>matchSelector(el,selector)); }
  dispatchEvent(event) { this.events.push(event.type); this.onEvent?.(event); return true; }
  focus() { this.focuses=(this.focuses||0)+1; }
  click() {
    this.clicks=(this.clicks||0)+1;
    if(this.tagName==='INPUT'&&this.type==='checkbox') this.checked=!this.checked;
    if(this.tagName==='INPUT'&&this.type==='radio') this.checked=true;
    this.onClick?.();
  }
}
function descendants(root) {
  const all=[];for(const child of root.children){all.push(child,...descendants(child));}return all;
}
function matchSelector(el,css) {
  if(css==='*')return true;
  if(css.startsWith('#'))return el.id===css.slice(1);
  if(css==='label[for]')return el.tagName==='LABEL'&&el.hasAttribute('for');
  const id=css.match(/^\[id="([^"]+)"\]$/);
  if(id)return el.id===id[1];
  const testId=css.match(/^\[data-testid="([^"]+)"\]$/);
  if(testId)return el.getAttribute('data-testid')===testId[1];
  return el.tagName.toLowerCase()===css.toLowerCase();
}
function pageDOM() {
  const body=new Element('body'), form=body.append(new Element('form',{id:'search-form'}));
  const label=form.append(new Element('label',{for:'keyword'},'搜索关键词'));
  label.htmlFor='keyword';
  const input=form.append(new Element('input',{id:'keyword',type:'search',value:'旧内容'}));
  input.labels=[label];input.box={left:10,top:10,width:200,height:28,right:210,bottom:38};
  const button=form.append(new Element('button',{id:'search-submit'},'搜索'));
  button.box={left:10,top:60,width:100,height:32,right:110,bottom:92};
  const status=body.append(new Element('p',{role:'status',hidden:''},''));
  const result=body.append(new Element('div',{id:'results'},''));
  let submitCount=0, renderCount=0;
  function installButton(el) {
    el.onClick=()=>{ ++submitCount;status.textContent='搜索完成';status.removeAttribute('hidden');
      result.textContent='结果：'+input.value; };
  }
  installButton(button);
  input.onEvent=event=>{
    if(event.type!=='input')return;
    const old=form.children.find(x=>x.id==='search-submit');
    const fresh=new Element('button',{id:'search-submit'},'搜索');
    fresh.box={...button.box};fresh.disabled=true;installButton(fresh);
    old.replaceWith(fresh);++renderCount;
    setTimeout(()=>{fresh.disabled=false;},25);
    status.setAttribute('hidden','');
  };
  const doc={location:{href:target.url},visibilityState:'visible',body,defaultView:null,
    querySelectorAll(css){return [body,...descendants(body)].filter(el=>matchSelector(el,css));},
    getElementById(id){return [body,...descendants(body)].find(el=>el.id===id)||null;},
    elementFromPoint(x,y) {return [input,...form.children.filter(el=>['BUTTON','INPUT','SELECT'].includes(el.tagName))].find(el=>{
      const r=el.box;return x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom;
    }) || body;}
  };
  const win=new EventTarget();win.location={href:target.url};win.innerWidth=800;win.innerHeight=600;
  win.getComputedStyle=el=>({display:'block',visibility:'visible',
    pointerEvents:el.getAttribute('data-pointer-events') === 'none' ? 'none' : 'auto'});
  win.requestAnimationFrame=cb=>queueMicrotask(cb);win.Event=Event;
  win.HTMLInputElement=class {};win.HTMLTextAreaElement=class {};
  doc.defaultView=win;
  return {doc,win,body,form,label,input,status,result,
    get button(){return form.children.find(x=>x.id==='search-submit');},
    get submits(){return submitCount;},get renders(){return renderCount;}};
}
function eventBus() {
  const listeners=new Set();
  return {addListener(fn){listeners.add(fn);},removeListener(fn){listeners.delete(fn);},
    async deliver(message) {
      return new Promise(resolve=>{
        for(const fn of listeners)if(fn(message,{id:'ext',url:'chrome-extension://ext/background.html'},resolve))return;
      });
    }};
}
function fixture({afterPrepare,dropCommit=false,stallPrepare=false,duplicateCommit=false,pingPortClosed=false,deadlineMs=2000,
  navigationURL=null,revokeAtNavigation=false,navigateBeforeCommit=false,navigationEventDelay=0}={}) {
  const dom=pageDOM(), bus=eventBus(), calls=[], phases=[];
  let granted=true, changed=false, commits=0, writes=0, injections=0, closedPing=false;
  let currentURL=target.url,commitSubmissions=0;
  const navigationEvent=()=>{const listeners=new Set();return {addListener:fn=>listeners.add(fn),
    removeListener:fn=>listeners.delete(fn),emit:details=>{for(const fn of listeners)fn(details);}};};
  const receipts=[];
  const api={runtime:{id:'ext',onMessage:bus,getURL:path=>'chrome-extension://ext/'+path},
    tabs:{sendMessage(_tab,message,exact,callback){
      if(message.action==='execute'&&message.envelope.operation.method==='locatorCommit')commitSubmissions++;
      // Navigation can occur in beforeEffect, after the last target check.
      // The pending message must stay pinned to its original document; its
      // callback then crosses the driver's post-dispatch document fence.
      assert.deepEqual(exact,{documentId:message.envelope?.target.documentId || (changed?'doc-B':target.documentId),frameId:0});
      calls.push(message.action==='execute'?message.envelope.operation.method:message.action);
      if(changed){
        const e=message.envelope;
        callback(message.action==='ping'?{type:message.type,ready:true}:{requestId:e.requestId,
          runId:e.identity.runId,ownerEpoch:e.identity.ownerEpoch,value:encodeValue(currentURL)});
        return;
      }
      // Another onMessage listener ignores our read-only ping (Chrome 155).
      if(message.action==='ping'&&pingPortClosed&&!closedPing){
        closedPing=true;
        api.runtime.lastError={message:'The message port closed before a response was received.'};
        callback(undefined);
        delete api.runtime.lastError;
        return;
      }
      if(message.action==='execute' && message.envelope.operation.method==='locatorCommit') commits++;
      bus.deliver(message).then(reply=>{
        if(message.action==='execute' && message.envelope.operation.method==='locatorPrepare') {
          if(afterPrepare) { granted=false; }
          if(stallPrepare) return; // Read-only RPC callback is lost.
        }
        if(message.action==='execute' && message.envelope.operation.method==='locatorCommit' && duplicateCommit)
          bus.deliver(message).then(()=>{}); // A duplicate native delivery must reuse the existing commit result.
        if (!dropCommit || message.action!=='execute' || message.envelope.operation.method!=='locatorCommit') callback(reply);
      });
    }},
    webNavigation:{getAllFrames(_opts,callback){callback([{frameId:0,documentId:changed?'doc-B':'doc-A',
      documentLifecycle:'active',url:currentURL}]);},onBeforeNavigate:navigationEvent(),onCommitted:navigationEvent(),
      onDOMContentLoaded:navigationEvent(),onCompleted:navigationEvent(),onErrorOccurred:navigationEvent()},
    scripting:{executeScript(_opts,callback){injections++;callback([{frameId:0,documentId:'doc-A'}]);}}};
  const installation=installPackagedPageSession({api,document:dom.doc,window:dom.win,packageURLs:[]});
  if(navigationURL){const click=dom.button.onClick;dom.button.onClick=()=>{
    click();changed=true;currentURL=navigationURL;if(revokeAtNavigation)granted=false;
    const details={tabId:target.tabId,frameId:0,documentId:'doc-B',url:currentURL};
    const emit=()=>{api.webNavigation.onCommitted.emit(details);api.webNavigation.onDOMContentLoaded.emit(details);api.webNavigation.onCompleted.emit(details);};
    if(navigationEventDelay)setTimeout(emit,navigationEventDelay);else emit();
  };}
  const driver=createControllerDriver({api,authorize:async (_env,{phase,url})=>{
    phases.push(phase);if(!granted)throw new PageError('E_PERMISSION');
    if(url&&new URL(url).origin!==target.allowedOrigin)throw new PageError('E_PERMISSION');return true;
  },beforeEffect:async(_env,details)=>{
    if(navigateBeforeCommit&&details.method==='locatorCommit'){
      changed=true;currentURL='https://example.test/unrelated';
      api.webNavigation.onCommitted.emit({tabId:target.tabId,frameId:0,documentId:'doc-B',url:currentURL});
    }
  },withWrite:async (_owner,fn)=>{writes++;return fn();}});
  const transport={request:envelope=>driver.execute(envelope,{deadlineAt:Date.now()+deadlineMs,
    recordReceipt:receipt=>{receipts.push(receipt);}})};
  const context=createRunContext({identity,revision,target,transport,dom:null});
  return {dom,bus,calls,phases,receipts,context,installation,
    get commits(){return commits;},get commitSubmissions(){return commitSubmissions;},get writes(){return writes;},get injections(){return injections;},
    setDocument(value){changed=value;},revoke(){granted=false;},
    dispose(){context.dispose();installation.dispose();}};
}

// Exercise rich text through the same Controller/Page Session commit protocol.
function editableFixture(options = {}) {
  const f = fixture(options), {doc,win,body} = f.dom;
  const editor = body.append(new Element('div',{id:'editor',contenteditable:'true'},'old draft'));
  editor.isContentEditable = true;
  doc.elementFromPoint = () => editor;
  const selection = {rangeCount:0,anchorNode:null,focusNode:null,
    removeAllRanges(){this.rangeCount=0;},
    addRange(range){this.rangeCount=1;this.anchorNode=range.root;this.focusNode=range.root;}};
  doc.getSelection = () => selection;
  doc.createRange = () => ({selectNodeContents(root){this.root=root;}});
  editor.focus = () => {doc.activeElement=editor;editor.focuses=(editor.focuses||0)+1;editor.onFocus?.();};
  const edits=[];
  doc.execCommand = (command,_ui,value) => {
    edits.push({command,value});editor.textContent=command==='delete'?'':value;
    editor.dispatchEvent(new win.Event('input',{bubbles:true}));return true;
  };
  return {...f,editor,edits,selection};
}

test('contenteditable fill replaces plain text and clears through one durable commit each',async()=>{
  const f=editableFixture();
  try {
    const text='first line\n<literal & text>第二行';
    await f.context.page.locator('#editor').fill(text);
    assert.equal(f.editor.textContent,text);
    assert.equal(await f.context.page.locator('#editor').inputValue(),text);
    assert.deepEqual(f.edits,[{command:'insertText',value:text}]);
    assert.equal(f.receipts.filter(row=>row.stage==='locator.commitIntent').length,1);
    await f.context.page.locator('#editor').fill('');
    assert.equal(f.editor.textContent,'');assert.equal(f.edits.at(-1).command,'delete');
    assert.equal(await f.context.page.locator('#editor').inputValue(),'');
  } finally {f.dispose();}
});

test('contenteditable paragraph fill verifies plain text without rendered paragraph spacing',async()=>{
  for(const value of ['first\n\n第二段 🕊\n\nlast','\n leading \n\ntrailing \n']){
    const {window:win}=new JSDOM('<div id="editor" contenteditable="true"><p><br></p></div>');
    const doc=win.document,editor=doc.querySelector('#editor');let edits=0;
    Object.defineProperty(editor,'isContentEditable',{value:true});
    Object.defineProperty(editor,'innerText',{get:()=>[...editor.children].map(p=>p.textContent||'\n').join('\n\n')});
    win.HTMLElement.prototype.getBoundingClientRect=()=>({left:10,top:10,width:130,height:28,right:140,bottom:38});
    doc.elementFromPoint=()=>editor;
    doc.execCommand=(_command,_ui,text)=>{
      edits++;editor.replaceChildren(...text.split('\n').map(line=>{
        const p=doc.createElement('p');if(line)p.textContent=line;else p.append(doc.createElement('br'));return p;
      }));return true;
    };
    try{
      const api=createLocatorDOM({document:doc,window:win}),descriptor=createLocatorDescriptor('css','#editor');
      const operation={action:'fill',value},prepared=await api.prepare(descriptor,operation);
      assert.equal(prepared.ready,true);
      assert.deepEqual(api.commit(descriptor,operation,prepared.token),{committed:true,stateReached:true});
      assert.equal(edits,1);assert.equal([...editor.children].map(p=>p.textContent).join('\n'),value);
      assert.notEqual(api.read(descriptor,{action:'innerText'}),value,'public rendered innerText remains unchanged');
    }finally{win.close();}
  }
});

test('contenteditable paragraph fallback rejects mixed text, nested markup and changed bytes',async()=>{
  for(const markup of ['<p>first</p>outside<p><br></p><p>second</p>',
    '<p><span>first</span></p><p><br></p><p>second</p>',
    '<p>first<br>other</p><p><br></p><p>second</p>',
    '<p>first </p><p><br></p><p>second</p>']){
    const {window:win}=new JSDOM('<div id="editor" contenteditable="true"><p><br></p></div>');
    const doc=win.document,editor=doc.querySelector('#editor');let edits=0;
    Object.defineProperty(editor,'isContentEditable',{value:true});
    Object.defineProperty(editor,'innerText',{get:()=>[...editor.children].map(p=>p.textContent||'\n').join('\n\n')});
    win.HTMLElement.prototype.getBoundingClientRect=()=>({left:10,top:10,width:130,height:28,right:140,bottom:38});doc.elementFromPoint=()=>editor;
    doc.execCommand=()=>{edits++;editor.innerHTML=markup;return true;};
    try{
      const api=createLocatorDOM({document:doc,window:win}),descriptor=createLocatorDescriptor('css','#editor');
      const operation={action:'fill',value:'first\n\nsecond'},prepared=await api.prepare(descriptor,operation);
      assert.deepEqual(api.commit(descriptor,operation,prepared.token),{committed:true,stateReached:false});assert.equal(edits,1);
    }finally{win.close();}
  }
});

test('contenteditable fill refuses focus replacement or selection escape without editing',async t=>{
  for(const mode of ['replacement','selection','readonly'])await t.test(mode,async()=>{
    const f=editableFixture();
    try {
      if(mode==='replacement')f.editor.onFocus=()=>f.editor.replaceWith(new Element('div',{id:'editor',contenteditable:'true'}));
      if(mode==='selection')f.selection.addRange=function(){this.rangeCount=1;this.anchorNode=f.dom.input;this.focusNode=f.dom.input;};
      if(mode==='readonly')f.editor.onFocus=()=>f.editor.setAttribute('aria-readonly','true');
      await assert.rejects(f.context.page.locator('#editor').fill('new'),{code:'E_ACTION_STATE_NOT_REACHED'});
      assert.deepEqual(f.edits,[]);assert.equal(f.editor.textContent,'old draft');
    }finally{f.dispose();}
  });
});

test('contenteditable lost commit ACK never repeats the edit',async()=>{
  const f=editableFixture({dropCommit:true,deadlineMs:150});
  try{
    await assert.rejects(f.context.page.locator('#editor').fill('once',{timeout:100}),{code:'E_TIMEOUT'});
    assert.equal(f.edits.length,1);assert.equal(f.editor.textContent,'once');
    assert.equal(f.receipts.filter(row=>row.stage==='locator.commitIntent').length,1);
    assert.equal(f.receipts.some(row=>row.stage==='locator.commitNoEffect'),false);
  }finally{f.dispose();}
});

test('contenteditable fill retains revocation and document fences before commit',async t=>{
  for(const options of [{afterPrepare:true},{navigateBeforeCommit:true}])await t.test(JSON.stringify(options),async()=>{
    const f=editableFixture(options);
    try{
      await assert.rejects(f.context.page.locator('#editor').fill('new'),{code:options.afterPrepare?'E_PERMISSION':'E_DOCUMENT_REPLACED'});
      assert.deepEqual(f.edits,[]);assert.equal(f.editor.focuses,undefined);
    }finally{f.dispose();}
  });
});

test('Locator navigation hands one confirmed click to the exact new document and fences old Locators',async()=>{
  const f=fixture({navigationURL:'https://example.test/results'});
  try{
    const old=f.context.page.locator('#search-submit');
    await old.click({waitUntil:'load',timeout:1000});
    assert.equal(f.dom.submits,1);assert.equal(f.commits,1);
    assert.equal(f.context.target.documentId,'doc-B');
    assert.equal(await f.context.page.url(),'https://example.test/results');
    await assert.rejects(old.click(),{code:'E_DOCUMENT_REPLACED'});
  }finally{f.dispose();}
});
test('Locator navigation never repeats a click whose commit callback was lost',async()=>{
  const f=fixture({navigationURL:'https://example.test/results',dropCommit:true,deadlineMs:150});
  try{
    await assert.rejects(f.context.page.locator('#search-submit').click({waitUntil:'load',timeout:100}),{code:'E_TIMEOUT'});
    assert.equal(f.dom.submits,1);assert.equal(f.commits,1);
    assert.equal(f.context.target.documentId,'doc-A');
  }finally{f.dispose();}
});
test('Locator navigation waits for native commit evidence when the acknowledged click changes the frame before events arrive',async()=>{
  const f=fixture({navigationURL:'https://example.test/results',navigationEventDelay:30});
  try{
    await f.context.page.locator('#search-submit').click({waitUntil:'load',timeout:1000});
    assert.equal(f.dom.submits,1);assert.equal(f.commits,1);
    assert.equal(f.context.target.documentId,'doc-B');
    assert.equal(await f.context.page.url(),'https://example.test/results');
  }finally{f.dispose();}
});
test('Locator navigation Worker relay consumes the trusted document handoff',async()=>{
  const f=fixture({navigationURL:'https://example.test/results'});
  try{
    const reply=await relayContextRequest(f.context,{requestId:'worker-click-navigation',identity,revision,target,
      operation:{kind:'packaged',method:'locatorAction',args:encodeValue([
        createLocatorDescriptor('css','#search-submit'),{action:'click',waitUntil:'domcontentloaded',timeout:500}])}});
    assert.equal(reply.handoff.to.documentId,'doc-B');
    assert.equal(f.context.target.documentId,'doc-B');assert.equal(f.dom.submits,1);
  }finally{f.dispose();}
});
test('Locator navigation rejects a replacement during effect preflight before dispatching any click',async()=>{
  const f=fixture({navigateBeforeCommit:true});
  try{
    await assert.rejects(f.context.page.locator('#search-submit').click({waitUntil:'load',timeout:500}),{code:'E_DOCUMENT_REPLACED'});
    assert.equal(f.commitSubmissions,0);assert.equal(f.dom.submits,0);
    assert.equal(f.context.target.documentId,'doc-A');
  }finally{f.dispose();}
});
test('Locator navigation keeps permission loss and cross-origin redirects fenced',async t=>{
  for(const input of [{navigationURL:'https://other.test/results'},
    {navigationURL:'https://example.test/results',revokeAtNavigation:true}])await t.test(JSON.stringify(input),async()=>{
    const f=fixture(input);
    try{
      await assert.rejects(f.context.page.locator('#search-submit').click({waitUntil:'load',timeout:500}),{code:'E_PERMISSION'});
      assert.equal(f.dom.submits,1);assert.equal(f.commits,1);
      assert.equal(f.context.target.documentId,'doc-A');
    }finally{f.dispose();}
  });
});


test('closed-port read-only ping injects exact Page Session but never replays packaged operation',async()=>{
  const f=fixture({pingPortClosed:true});
  try{
    assert.equal(await f.context.page.url(),target.url);
    assert.equal(f.injections,1);
    // The existing driver re-probes the exact document after injection. Only
    // that read-only readiness probe repeats; the requested operation runs once.
    assert.deepEqual(f.calls,['ping','ping','url']);
    assert.equal(f.commits,0);
  }finally{f.dispose();}
});

test('modern Locator construction is immutable, scoped, and does not issue RPC',async()=>{
  const f=fixture();
  try {
    const scope=f.context.page.locator('#search-form');
    const l=scope.getByLabel('搜索关键词',{exact:true});
    assert.equal(Object.isFrozen(l),true);
    assert.equal(f.calls.length,0);
    assert.equal(await l.count(),1);
    assert.equal(await f.context.page.getByRole('button',{name:'搜索',exact:true}).count(),1);
    assert.equal(await f.context.page.getByTestId('not-found').count(),0);
    assert.throws(()=>f.context.page.getByRole('button',{name:/搜索/}),{code:'E_ARGUMENT_TYPE'});
    assert.throws(()=>f.context.page.locator('xpath=//input'),{code:'E_SELECTOR_UNSUPPORTED'});
    assert.throws(()=>f.context.page.getByRole('treegrid'),{code:'E_ROLE_UNSUPPORTED'});
  } finally {f.dispose();}
});
test('shared role, accessible name, observation and verified locator',async()=>{
  const f=fixture();
  try {
    const {doc,input}=f.dom;
    assert.equal(semanticRole(input),'searchbox');
    assert.equal(accessibleName(input,doc),'搜索关键词');
    assert.equal(locate(doc,createLocatorDescriptor('label','搜索关键词',{exact:true}))[0],input);
    const observed=await f.context.page.observe({root:'body',maxDepth:5,maxNodes:50,maxChars:4000});
    assert.equal(observed.kind,'semantic-dom-summary');
    assert.equal(observed.document.documentId,'doc-A');
    const button=observed.nodes.find(row=>row.role==='button'&&row.name==='搜索');
    assert.ok(button?.locator);
    assert.equal(locate(doc,button.locator).length,1);
    const limited=await f.context.page.observe({maxNodes:1});
    assert.equal(limited.truncated,true);
    assert.equal(limited.nodes.length,1);
  } finally {f.dispose();}
});
test('admitted driver stages replace existing value, re-resolve repaint, click once and return observed result',async()=>{
  const f=fixture();
  try {
    const page=f.context.page;
    await page.getByLabel('搜索关键词',{exact:true}).fill('OpenDesk',{timeout:1200});
    assert.equal(f.dom.input.value,'OpenDesk');
    assert.deepEqual(f.dom.input.events.filter(x=>x==='input'||x==='change'),['input','change']);
    assert.equal(f.dom.renders,1);
    await page.getByRole('button',{name:'搜索',exact:true}).click({timeout:1200});
    await page.getByText('搜索完成',{exact:true}).waitFor({state:'visible',timeout:1200});
    assert.equal(await page.locator('#results').textContent(),'结果：OpenDesk');
    assert.equal(f.dom.submits,1);
    assert.equal(f.commits,2);
    assert.equal(f.writes,2);
    await page.getByLabel('搜索关键词').fill('',{timeout:1200});
    assert.equal(f.dom.input.value,'');
    assert.equal(await page.getByTestId('absent').count(),0);
    await page.getByTestId('absent').waitFor({state:'hidden',timeout:60});
    await page.getByTestId('absent').waitFor({state:'detached',timeout:60});
    assert.equal(f.dom.submits,1);
  } finally {f.dispose();}
});
test('fill focus mutations stop after the focus effect without replay',async t=>{
  for (const mode of ['replacement','disabled','hidden','readonly','inert','obscured']) await t.test(mode,async()=>{
    const f=fixture({duplicateCommit:true});
    try {
      const input=f.dom.input, original=input.value;
      const replacement=new Element('input',{id:'keyword',type:'search',value:'fresh'});
      replacement.box={...input.box};
      let focuses=0;
      input.onEvent=null;
      replacement.focus=()=>{focuses++;};
      input.focus=()=>{
        focuses++;
        if(mode==='replacement') input.replaceWith(replacement);
        else if(mode==='disabled') input.disabled=true;
        else if(mode==='hidden') input.setAttribute('hidden','');
        else if(mode==='readonly') input.readOnly=true;
        else if(mode==='inert') input.inert=true;
        else input.setAttribute('data-pointer-events','none');
      };
      await assert.rejects(f.context.page.locator('#keyword').fill('wanted',{timeout:400}),{
        code:'E_ACTION_STATE_NOT_REACHED'});
      assert.equal(focuses,1,'focus is an effect and must not be replayed');
      assert.equal(f.commits,1,'no fresh commit after focus changed the target');
      assert.equal(input.value,original,'do not write the detached or newly non-actionable input');
      assert.equal(replacement.value,'fresh','do not fill the replacement automatically');
      assert.deepEqual(input.events,[]);
      assert.deepEqual(replacement.events,[]);
      const outcome=f.receipts.filter(row=>row.stage==='tabs.sendMessage' && row.receipt.value)
        .map(row=>decodeValue(row.receipt.value)).find(value=>value?.committed!==undefined);
      assert.equal(outcome?.committed,true,'the confirmed focus must be recorded as an effect');
      assert.equal(outcome?.stateReached,false);
      assert.equal(f.receipts.filter(row=>row.stage==='locator.commitIntent').length,1);
      assert.equal(f.receipts.some(row=>row.stage==='locator.commitNoEffect' || row.stage==='packaged.finalFailure'),false,
        'a post-focus failure is not proof of no effect');
    } finally {f.dispose();}
  });
});

test('duplicate semantic match fails strictly; no click effects',async()=>{
  const f=fixture();
  try {
    const clone=new Element('button',{id:'other-button'},'搜索');f.dom.form.append(clone);
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索',exact:true}).click({timeout:200}),{
      code:'E_STRICT_MODE_VIOLATION'});
    assert.equal(f.dom.submits,0); assert.equal(f.commits,0);
  } finally {f.dispose();}
});
test('authority revoked after read-only prepare stops before single commit',async()=>{
  const f=fixture({afterPrepare:true});
  try {
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索'}).click({timeout:200}),{
      code:'E_PERMISSION'});
    assert.equal(f.dom.submits,0); assert.equal(f.commits,0);
  } finally {f.dispose();}
});
test('precise document replacement fences existing Locator',async()=>{
  const f=fixture();
  try {
    const old=f.context.page.getByRole('button',{name:'搜索'});
    f.setDocument(true);
    await assert.rejects(old.click({timeout:200}),{code:'E_DOCUMENT_REPLACED'});
    assert.equal(f.commits,0);assert.equal(f.dom.submits,0);
  } finally {f.dispose();}
});

test('native input labels, explicit roles, aria-label and aria-labelledby share semantic rules',async()=>{
  const f=fixture();
  try {
    const direct=f.dom.body.append(new Element('div',{role:'button','aria-label':'启动任务'}));
    const label=f.dom.body.append(new Element('span',{id:'submit-title'},'确认运行'));
    const labelled=f.dom.body.append(new Element('div',{role:'button','aria-labelledby':'submit-title'}));
    assert.equal(semanticRole(direct),'button');
    assert.equal(accessibleName(direct,f.dom.doc),'启动任务');
    assert.equal(accessibleName(labelled,f.dom.doc),'确认运行');
    assert.equal(await f.context.page.getByRole('button',{name:'启动任务',exact:true}).count(),1);
    assert.equal(await f.context.page.getByRole('button',{name:'确认运行',exact:true}).count(),1);
    const observation=await f.context.page.observe({maxNodes:50,maxDepth:5,maxChars:5000});
    const row=observation.nodes.find(x=>x.name==='确认运行');
    assert.ok(row?.locator,'aria-labelledby must produce a verified locator');
    assert.equal(locate(f.dom.doc,row.locator)[0],labelled);
    assert.equal(await f.context.page.getByLabel('搜索关键词',{exact:true}).getAttribute('id'),'keyword');
  }finally{f.dispose();}
});
test('disabled click never commits and does not submit during timeout',async()=>{
  const f=fixture();
  try {
    f.dom.button.disabled=true;
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索',exact:true}).click({timeout:100}),{
      code:'E_TIMEOUT'});
    assert.equal(f.commits,0);assert.equal(f.dom.submits,0);
    assert.ok(f.receipts.some(row=>row.stage==='packaged.finalFailure'));
  }finally{f.dispose();}
});
test('lost commit callback retains one page effect and an uncertainty receipt; never replays click',async()=>{
  const f=fixture({dropCommit:true,deadlineMs:120});
  try {
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索',exact:true}).click({timeout:100}),{
      code:'E_TIMEOUT'});
    assert.equal(f.commits,1);
    assert.equal(f.dom.submits,1);
    assert.ok(f.receipts.some(row=>row.stage==='locator.commitIntent'));
    assert.equal(f.receipts.some(row=>row.stage==='locator.commitNoEffect'),false);
  } finally {f.dispose();}
});
test('semantic exact text is case-sensitive; partial text normalizes spaces',()=>{
  const {doc,button}=pageDOM();
  assert.equal(locate(doc,createLocatorDescriptor('text','搜索',{exact:true})).includes(button),true);
  assert.equal(locate(doc,createLocatorDescriptor('text','搜索',{exact:false})).includes(button),true);
  assert.equal(locate(doc,createLocatorDescriptor('text','搜索x',{exact:true})).length,0);
  assert.deepEqual(validateLocatorDescriptor(createLocatorDescriptor('role','button',{name:'搜索',exact:true})),
    createLocatorDescriptor('role','button',{name:'搜索',exact:true}));
});


test('locator timeout covers stalled prepare RPC, leaves run usable and commits nothing',async()=>{
  const f=fixture({stallPrepare:true,deadlineMs:1500});
  try {
    const start=Date.now();
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索',exact:true}).click({timeout:80}),{code:'E_TIMEOUT'});
    assert.ok(Date.now()-start<800,'single operation must expire before the long run');
    assert.equal(f.commits,0); assert.equal(f.dom.submits,0);
    assert.ok(f.receipts.some(row=>row.stage==='packaged.finalFailure'));
    assert.equal(await f.context.page.getByRole('button',{name:'搜索'}).count(),1);
  }finally{f.dispose();}
});

test('observation verifies a scoped locator with duplicate names and never exposes form values',async()=>{
  const f=fixture();
  try {
    f.dom.body.append(new Element('form',{id:'other-form'})).append(new Element('button',{},'搜索'));
    f.dom.body.append(new Element('input',{id:'secret',type:'password',value:'PRIVATE_INPUT_VALUE'}));
    const observed=await f.context.page.observe({maxNodes:80,maxChars:8000});
    const found=observed.nodes.find(row=>row.role==='button'&&row.name==='搜索'&&row.locator?.parent);
    assert.equal(found?.locator.parent.value,'[id="search-form"]');
    assert.equal(locate(f.dom.doc,found.locator)[0],f.dom.button);
    assert.equal(JSON.stringify(observed).includes('PRIVATE_INPUT_VALUE'),false);
    assert.ok(observed.budget.locatorChecks<=observed.budget.maxLocatorChecks);
  }finally{f.dispose();}
});

test('observation CSS fallback binds the visible duplicate control within the shared check budget',()=>{
  for(const controlHTML of ['<input type="submit" value="Run search">','<button>Run search</button>']) {
    for(const exhausted of [false,true]) {
      const dom=new JSDOM(`<body>${exhausted ? Array.from({length:39},(_,i)=>`<h2>Section ${i}</h2>`).join('') : ''}
        <form><div style="display:none">${controlHTML}</div>
        <div><span></span>${controlHTML}</div></form>
        <input type="password" value="PRIVATE_PASSWORD"><input value="PRIVATE_QUERY">
        <textarea>PRIVATE_DRAFT</textarea></body>`);
      try {
        const {document}=dom.window;
        dom.window.HTMLElement.prototype.getBoundingClientRect=()=>({width:100,height:20});
        const control=document.querySelectorAll('input[type=submit],button')[1];
        const semantic=createLocatorDescriptor('role','button',{name:'Run search',exact:true});
        assert.equal(locate(document,semantic).length,2,'strict semantic matching still sees both controls');
        const observed=createLocatorDOM({document,window:dom.window}).observe({maxNodes:80,maxChars:16000});
        const row=observed.nodes.find(row=>row.role==='button'&&row.state.visible);
        assert.equal(row?.locator?.kind,'css');
        assert.equal(row.locator.index,undefined);
        assert.doesNotMatch(row.locator.value,/Run search|\[value|\[name/);
        assert.deepEqual(locate(document,row.locator),[control]);
        assert.ok(row.locator.value.includes(control.localName+':nth-of-type(1)'), 'position counts only same-tag siblings');
        assert.ok(observed.budget.locatorChecks<=40);
        if(exhausted)assert.equal(observed.budget.locatorChecks,40,'last reserved check verifies CSS');
        assert.equal(observed.nodes.find(row=>row.role==='button'&&!row.state.visible).locator,null);
        assert.doesNotMatch(JSON.stringify(observed),/PRIVATE_PASSWORD|PRIVATE_QUERY|PRIVATE_DRAFT/);
      }finally{dom.window.close();}
    }
  }
});

test('CSS-hidden id rows retain state without spending checks before a visible duplicate control',()=>{
  const hidden=Array.from({length:40},(_,i)=>`<div id="hidden-${i}" style="display:none"></div>`).join('');
  const dom=new JSDOM(`<body><form>${hidden}<input type="submit" value="Search" style="display:none">
    <div><input type="submit" value="Search"></div></form></body>`);
  try {
    const {document}=dom.window;
    dom.window.HTMLElement.prototype.getBoundingClientRect=()=>({width:100,height:20});
    const api=createLocatorDOM({document,window:dom.window});
    const hiddenOnly=api.observe({root:'[id="hidden-0"]'});
    assert.equal(hiddenOnly.nodes.length,1);
    assert.equal(hiddenOnly.nodes[0].state.visible,false);
    assert.equal(hiddenOnly.nodes[0].locator,null);
    assert.equal(hiddenOnly.budget.locatorChecks,0);
    const observed=api.observe({root:'form',maxNodes:48,maxChars:16000});
    const hiddenRows=observed.nodes.filter(row=>!row.state.visible);
    assert.equal(hiddenRows.length,41);
    assert.ok(hiddenRows.every(row=>row.locator===null));
    const control=observed.nodes.find(row=>row.state.visible&&row.role==='button');
    assert.equal(control?.locator?.kind,'css');
    assert.deepEqual(locate(document,control.locator),[document.querySelector('div input')]);
    assert.equal(observed.budget.locatorChecks,2,'only semantic match and verified CSS for the visible input');
  }finally{dom.window.close();}
});

test('observation CSS fallback rejects ambiguous anchors, unsupported roles and excessive paths',()=>{
  for(const html of [
    '<div id="repeated"><button>Act</button></div><div id="repeated"><button>Act</button></div>',
    '<h2>Act</h2><h2>Act</h2>',
    '<button>Act</button>'+ '<div>'.repeat(17)+'<button>Act</button>'+'</div>'.repeat(17),
    '<button>Act</button><div>'+ '<span></span>'.repeat(401)+'<button>Act</button></div>'
  ]) {
    const dom=new JSDOM('<body>'+html+'</body>');
    try {
      const {document}=dom.window;
      dom.window.HTMLElement.prototype.getBoundingClientRect=()=>({width:100,height:20});
      // Observe only the last action so traversal depth cannot mask path limits.
      const root=document.querySelectorAll('button,h2');
      root[root.length-1].setAttribute('data-observe-root','');
      const observed=createLocatorDOM({document,window:dom.window}).observe({root:'[data-observe-root]'});
      assert.equal(observed.nodes.length,1);
      assert.equal(observed.nodes[0].locator,null);
      assert.ok(observed.budget.locatorChecks<=40);
    }finally{dom.window.close();}
  }
});

test('observation depth truncation keeps later shallow search controls and verified locators',async()=>{
  const f=fixture();
  try {
    const header=new Element('header',{id:'deep-header'});
    let branch=header;
    for(let i=0;i<4;i++) branch=branch.append(new Element('div'));
    branch.append(new Element('button',{id:'too-deep'},'Deep action'));
    header.parentElement=f.dom.body;
    f.dom.body.children.unshift(header);
    const observed=await f.context.page.observe({maxDepth:3,maxNodes:50,maxChars:8000});
    assert.equal(observed.truncated,true);
    assert.ok(observed.nodes.some(row=>row.locator?.value==='[id="deep-header"]'));
    assert.equal(observed.nodes.some(row=>row.role==='button'&&row.name==='Deep action'),false);
    const search=observed.nodes.find(row=>row.role==='searchbox'&&row.name==='搜索关键词');
    const button=observed.nodes.find(row=>row.role==='button'&&row.name==='搜索');
    assert.ok(search?.locator,'shallow search input after the deep header must remain observable');
    assert.ok(button?.locator,'shallow search button after the deep header must remain observable');
    assert.equal(locate(f.dom.doc,search.locator)[0],f.dom.input);
    assert.equal(locate(f.dom.doc,button.locator)[0],f.dom.button);
    assert.ok(observed.budget.visited<=observed.budget.maxVisited);
    assert.ok(observed.budget.locatorChecks<=observed.budget.maxLocatorChecks);
  }finally{f.dispose();}
});

test('compiled observe reads nested live controls within the existing depth budget',async()=>{
  const f=fixture();
  try{
    const {input,button,body}=f.dom;
    input.parentElement.children=input.parentElement.children.filter(el=>el!==input&&el!==button);
    let parent=body;
    for(let i=0;i<6;i++)parent=parent.append(new Element('div'));
    parent.append(input);parent.append(button);
    const workflow=emptyWorkflow(target.allowedOrigin);
    workflow.steps=[{stepId:'controls',op:'observe'}];
    const compiled=await compileWorkflow(workflow);
    const result=await runInNewContext(compiled.sourceUtf8+';main()',
      {page:f.context.page,TextEncoder});
    const observed=result.controls;
    assert.ok(observed.nodes.some(row=>row.role==='searchbox'&&row.locator));
    assert.ok(observed.nodes.some(row=>row.role==='button'&&row.name==='搜索'&&row.locator));
    assert.ok(observed.nodes.length<=48);
    assert.ok(observed.budget.visited<=observed.budget.maxVisited);
  }finally{f.dispose();}
});

test('observation limits traversal even when most elements have no semantic role',async()=>{
  const f=fixture();
  try {
    for(let i=0;i<4000;i++) f.dom.body.append(new Element('div'));
    const observed=await f.context.page.observe({maxNodes:200,maxDepth:5,maxChars:16000});
    assert.equal(observed.truncated,true);
    assert.ok(observed.budget.visited<=observed.budget.maxVisited);
    assert.ok(observed.budget.locatorChecks<=observed.budget.maxLocatorChecks);
    assert.ok(observed.nodes.length<=200);
  }finally{f.dispose();}
});

test('ARIA readonly, disabled, pointer-events and animation prevent a commit',async()=>{
  const f=fixture();
  try {
    f.dom.input.setAttribute('aria-readonly','true');
    await assert.rejects(f.context.page.getByLabel('搜索关键词').fill('changed',{timeout:80}),{code:'E_TIMEOUT'});
    assert.equal(f.dom.input.value,'旧内容');
    f.dom.input.removeAttribute('aria-readonly');
    f.dom.button.setAttribute('aria-disabled','true');
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索'}).click({timeout:80}),{code:'E_TIMEOUT'});
    f.dom.button.removeAttribute('aria-disabled');
    f.dom.button.setAttribute('data-pointer-events','none');
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索'}).click({timeout:80}),{code:'E_TIMEOUT'});
    f.dom.button.removeAttribute('data-pointer-events');
    f.dom.win.requestAnimationFrame=callback=>queueMicrotask(()=>{
      const el=f.dom.button; el.box={...el.box,left:el.box.left+3,right:el.box.right+3}; callback();
    });
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索'}).click({timeout:80}),{code:'E_TIMEOUT'});
    assert.equal(f.commits,0); assert.equal(f.dom.submits,0);
  }finally{f.dispose();}
});

test('partially clipped controls scroll before hit testing and still reject an overlay',async()=>{
  const dom=new JSDOM('<header></header><button>Click</button>',{pretendToBeVisual:true});
  try {
    const {window:win}=dom,doc=win.document,button=doc.querySelector('button'),overlay=doc.querySelector('header');
    let box={left:49,top:-31,width:84,height:38,right:133,bottom:7},scrolls=0,clicks=0,covered=false;
    button.getBoundingClientRect=()=>box;
    win.requestAnimationFrame=cb=>queueMicrotask(cb);
    win.Element.prototype.scrollIntoView=function(){
      assert.equal(this,button);scrolls++;box={...box,top:100,bottom:138};
    };
    doc.elementFromPoint=()=>covered||box.top<0?overlay:button;
    button.addEventListener('click',()=>clicks++);
    const api=createLocatorDOM({document:doc,window:win}),locator=createLocatorDescriptor('role','button',{name:'Click',exact:true}),op={action:'click'};
    const first=await api.prepare(locator,op);
    assert.equal(first.ready,true);
    assert.equal(first.scrollOnly,true);
    assert.equal(scrolls,0,'prepare must stay read-only');
    assert.deepEqual(api.commit(locator,op,first.token),{committed:true,scrolled:true});
    assert.equal(clicks,0,'scroll commit must not also click');
    covered=true;
    assert.deepEqual(await api.prepare(locator,op),{ready:false,reason:'E_ELEMENT_OBSCURED'});
    assert.equal(clicks,0);
    covered=false;
    const second=await api.prepare(locator,op);
    assert.deepEqual(api.commit(locator,op,second.token),{committed:true});
    assert.equal(scrolls,1);assert.equal(clicks,1);
    // An element wider than the viewport cannot be made fully visible.
    box={left:-50,top:100,width:win.innerWidth+100,height:38,right:win.innerWidth+50,bottom:138};
    const oversized=await api.prepare(locator,op);
    assert.equal(oversized.ready,true);assert.equal(oversized.scrollOnly,undefined);
  } finally {dom.window.close();}
});

test('subpixel movement across frame checks prevents a locator commit',async()=>{
  const f=fixture();
  try {
    f.dom.win.requestAnimationFrame=callback=>queueMicrotask(()=>{
      const el=f.dom.button;
      el.box={...el.box,left:el.box.left+0.25,right:el.box.right+0.25};
      callback();
    });
    await assert.rejects(f.context.page.getByRole('button',{name:'搜索'}).click({timeout:80}),{code:'E_TIMEOUT'});
    assert.equal(f.commits,0);
    assert.equal(f.dom.submits,0);
  }finally{f.dispose();}
});

test('completed read-only requests re-evaluate DOM; duplicate native commit has one effect',async()=>{
  const f=fixture({duplicateCommit:true});
  try {
    for(let i=0;i<25;i++)
      assert.equal(await f.context.page.getByRole('button',{name:'搜索'}).count(),1);
    await f.context.page.getByRole('button',{name:'搜索'}).click({timeout:1000});
    assert.equal(f.dom.submits,1,'native duplicate delivery must not click twice');

    const envelope={requestId:'same-read-replay',identity,revision,target,
      operation:{kind:'packaged',method:'locatorRead',args:encodeValue([
        createLocatorDescriptor('role','button',{name:'搜索',exact:true}),{action:'count'}])}};
    const read=()=>f.bus.deliver({type:'OPENDESK_CONTROLLER_PAGE_SESSION_V1',action:'execute',envelope});
    assert.equal(decodeValue((await read()).value),1);
    f.dom.form.append(new Element('button',{},'搜索'));
    assert.equal(decodeValue((await read()).value),2,
      'completed read-only request must be re-evaluated, not replayed from a stale cache');
  }finally{f.dispose();}
});


test('R13 attribute selectors, scoped indexes and strictness',async()=>{
  const f=fixture();
  try {
    const p=f.context.page;
    f.dom.input.setAttribute('placeholder','请输入搜索关键词');
    f.dom.button.setAttribute('title','启动查询');
    f.dom.body.append(new Element('img',{alt:'搜索图标'}));
    assert.equal(await p.getByPlaceholder('搜索关键词').count(),1);
    assert.equal(await p.getByTitle('启动查询',{exact:true}).count(),1);
    assert.equal(await p.getByAltText('搜索图标',{exact:true}).count(),1);
    assert.equal(await p.locator('#search-form').getByPlaceholder('请输入搜索关键词',{exact:true}).count(),1);
    const duplicate=f.dom.form.append(new Element('button',{id:'second-submit'},'搜索'));
    await assert.rejects(p.getByRole('button',{name:'搜索',exact:true}).textContent(),{code:'E_STRICT_MODE_VIOLATION'});
    assert.equal(await p.getByRole('button',{name:'搜索'}).first().getAttribute('id'),'search-submit');
    assert.equal(await p.getByRole('button',{name:'搜索'}).last().getAttribute('id'),'second-submit');
    assert.equal(await p.getByRole('button',{name:'搜索'}).nth(1).getAttribute('id'),'second-submit');
    assert.equal(await p.getByRole('button',{name:'搜索'}).nth(-2).getAttribute('id'),'search-submit');
    assert.equal(await p.getByRole('button',{name:'搜索'}).nth(-3).count(),0);
    await assert.rejects(p.getByRole('button',{name:'搜索'}).nth(10).getAttribute('id'),{code:'E_SELECTOR_NOT_FOUND'});
    assert.throws(()=>p.getByRole('button').nth(1.2),{code:'E_ARGUMENT_TYPE'});
    assert.throws(()=>p.getByRole('button').nth(10001),{code:'E_ARGUMENT_TYPE'});
    assert.throws(()=>p.getByRole('button').first().last(),{code:'E_OPTION_UNSUPPORTED'});
    assert.equal(p.modernCapabilities.version,'1.2.0');
  }finally{f.dispose();}
});

test('R13 instant reads do not add page effects',async()=>{
  const f=fixture();
  try {
    const p=f.context.page, k=p.getByLabel('搜索关键词',{exact:true});
    assert.equal(await k.inputValue(),'旧内容');
    assert.equal(await k.isVisible(),true);
    assert.equal(await k.isEnabled(),true);
    assert.equal(await p.getByTestId('absent').isVisible(),false);
    assert.equal(await p.getByRole('button',{name:'搜索'}).innerText(),'搜索');
    f.dom.input.disabled=true;assert.equal(await k.isEnabled(),false);
    f.dom.input.disabled=false;f.dom.input.setAttribute('hidden','');
    assert.equal(await k.isVisible(),false);
    f.dom.input.removeAttribute('hidden');
    await assert.rejects(p.getByRole('button',{name:'搜索'}).inputValue(),{code:'E_INPUT_TARGET_UNSUPPORTED'});
    await assert.rejects(p.getByRole('button',{name:'搜索'}).isChecked(),{code:'E_INPUT_TARGET_UNSUPPORTED'});
    await assert.rejects(p.getByTestId('absent').isEnabled(),{code:'E_SELECTOR_NOT_FOUND'});
    assert.equal(f.commits,0);assert.equal(f.writes,0);assert.equal(f.dom.submits,0);
  }finally{f.dispose();}
});

test('R13 checkbox and selectOption actions share single-commit stage',async()=>{
  const f=fixture();
  try {
    const p=f.context.page;
    const box=f.dom.form.append(new Element('input',{id:'agree',type:'checkbox'}));
    box.box={left:250,top:10,right:270,bottom:30,width:20,height:20};
    const select=f.dom.form.append(new Element('select',{id:'region',value:'a'}));
    select.box={left:300,top:10,right:430,bottom:40,width:130,height:30};
    select.append(new Element('option',{value:'a'},'A'));
    select.append(new Element('option',{value:'b'},'B'));
    const checked=p.locator('#agree');
    assert.equal(await checked.isChecked(),false);
    await checked.check({timeout:400});
    assert.equal(await checked.isChecked(),true);
    await checked.check({timeout:400});
    assert.equal(box.clicks,1,'already checked must not toggle');
    await checked.uncheck({timeout:400});
    assert.equal(box.clicks,2);assert.equal(await checked.isChecked(),false);
    await p.locator('#region').selectOption('b',{timeout:400});
    assert.equal(await p.locator('#region').inputValue(),'b');
    assert.deepEqual(select.events.filter(x=>x==='input'||x==='change'),['input','change']);
    await p.locator('#region').selectOption('b',{timeout:400});
    assert.equal(select.events.length,2,'same value must not dispatch');
    assert.equal(f.writes,5);
    await assert.rejects(checked.selectOption('b',{timeout:100}),{code:'E_INPUT_TARGET_UNSUPPORTED'});
    const radio=f.dom.form.append(new Element('input',{id:'radio',type:'radio'}));
    radio.box={left:450,top:10,right:470,bottom:30,width:20,height:20};
    await assert.rejects(p.locator('#radio').uncheck({timeout:100}),{code:'E_INPUT_TARGET_UNSUPPORTED'});
    assert.equal(radio.clicks,undefined);
  }finally{f.dispose();}
});

test('R13 lost checkbox commit callback never toggles twice',async()=>{
  const f=fixture({dropCommit:true,deadlineMs:150});
  try {
    const box=f.dom.form.append(new Element('input',{id:'agree',type:'checkbox'}));
    box.box={left:250,top:10,right:270,bottom:30,width:20,height:20};
    await assert.rejects(f.context.page.locator('#agree').check({timeout:110}),{code:'E_TIMEOUT'});
    assert.equal(box.checked,true);assert.equal(box.clicks,1);assert.equal(f.commits,1);
    assert.ok(f.receipts.some(row=>row.stage==='locator.commitIntent'));
    assert.equal(f.receipts.some(row=>row.stage==='locator.commitNoEffect'),false);
  }finally{f.dispose();}
});

test('R13 indexed locator cannot cross document replacement',async()=>{
  const f=fixture();
  try {
    const selected=f.context.page.getByRole('button',{name:'搜索'}).first();
    f.setDocument(true);
    await assert.rejects(selected.isVisible(),{code:'E_DOCUMENT_REPLACED'});
    await assert.rejects(selected.click({timeout:80}),{code:'E_DOCUMENT_REPLACED'});
    assert.equal(f.commits,0);assert.equal(f.dom.submits,0);
  }finally{f.dispose();}
});

 test('observation removes textarea defaults and editable descendants from semantic names and text',async()=>{
  const f=fixture();
  try{
    const outer=f.dom.body.append(new Element('section',{id:'private-wrapper',role:'region'},'Public section PRIVATE_TEXTAREA PRIVATE_EDITABLE'));
    const textarea=outer.append(new Element('textarea',{id:'private-textarea'},'PRIVATE_TEXTAREA'));
    const editable=outer.append(new Element('div',{contenteditable:'true',role:'textbox'},'PRIVATE_EDITABLE'));
    Object.defineProperty(outer,'childNodes',{value:[{nodeType:3,textContent:'Public section '},textarea,editable]});
    const observed=await f.context.page.observe({maxNodes:80,maxChars:8000});
    const wire=JSON.stringify(observed);
    assert.equal(wire.includes('PRIVATE_TEXTAREA'),false);
    assert.equal(wire.includes('PRIVATE_EDITABLE'),false);
    assert.ok(observed.nodes.some(row=>row.role==='region'&&row.text==='Public section'));
    assert.ok(observed.nodes.some(row=>row.role==='button'&&row.name==='搜索'));
  }finally{f.dispose();}
});
