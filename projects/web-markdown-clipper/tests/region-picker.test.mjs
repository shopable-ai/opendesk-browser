import test from 'node:test';
import assert from 'node:assert/strict';
import {beginRegionPick,regionCandidates,preferredRegionIndex} from '../trusted/region-picker.js';

function fixture(){
 const doc={events:new Map(),addEventListener(name,fn){(this.events.get(name)||this.events.set(name,new Set()).get(name)).add(fn);},
  removeEventListener(name,fn){this.events.get(name)?.delete(fn);},
  createElement(tag){return new Element(tag,doc);},createTextNode(text){const node=new Element('#text',doc);node.text=text;return node;},async fire(name,event){for(const fn of [...this.events.get(name)||[]])fn(event);}};
 class Element{
  constructor(tag,doc){this.tagName=tag.toUpperCase();this.nodeType=1;this.doc=doc;this.children=[];this.parentElement=null;this.attributes={};
   this.style={cssText:'',setProperty(name,value){this[name]=value;}};this.text='';}
  append(...children){for(const child of children){child.parentElement=this;this.children.push(child);}}
  attachShadow({mode}){
   const shadow=new Element('#shadow',doc);
   shadow.mode=mode;
   this.testShadow=shadow;
   return shadow;
  }
  addEventListener(name,fn){(this.events??=new Map()).set(name,fn);}
  removeEventListener(name,fn){if(this.events?.get(name)===fn)this.events.delete(name);}
  remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(c=>c!==this);this.parentElement=null;}
  setAttribute(name,value){this.attributes[name]=value;}
  getAttribute(name){return this.attributes[name]??null;}
  hasAttribute(name){return Object.hasOwn(this.attributes,name);}
  get tabIndex(){return Number(this.getAttribute('tabindex')??-1);}
  getRootNode(){return this.doc;}
  get isConnected(){let n=this;while(n){if(n===doc.documentElement)return true;n=n.parentElement;}return false;}
  get textContent(){return this.text+this.children.map(c=>c.textContent).join('');}
  set textContent(v){this.text=String(v);this.children=[];}
  matches(selector){
   return selector.split(',').some(s=>{
    s=s.trim();if(s===this.tagName.toLowerCase())return true;
    if(s==='[role="article"]')return this.attributes.role==='article';
    if(s==='main'||s==='[role="main"]')return s==='main'?this.tagName==='MAIN':this.attributes.role==='main';
    if(s==='[aria-busy="true"]')return this.attributes['aria-busy']==='true';
    if(s==='[data-streaming="true"]')return this.attributes['data-streaming']==='true';
    if(s==='[data-state="streaming"]')return this.attributes['data-state']==='streaming';
    if(s==='a[href]')return this.tagName==='A'&&Boolean(this.attributes.href);
    if(s.startsWith('[data-message-')||s.startsWith('[data-turn-'))return false;
    if(s==='[inert]')return false;
    if(s==='[aria-hidden="true"]')return this.attributes['aria-hidden']==='true';
    if(s==='[data-opendesk-clip-root]')return this.attributes['data-opendesk-clip-root']!==undefined;
    if(s==='[role="button"]'||s==='[role="navigation"]'||s==='[role="banner"]'||s==='[role="toolbar"]'||s==='[role="textbox"]')
     return this.attributes.role===s.slice(7,-2);
    if(s.startsWith('[contenteditable]'))return this.attributes.contenteditable==='true';
    return false;
   });
  }
  closest(selector){for(let node=this;node;node=node.parentElement)if(node.matches(selector))return node;return null;}
  querySelectorAll(selector){const out=[];const walk=node=>{for(const child of node.children){if(child.matches(selector))out.push(child);walk(child);}};walk(this);return out;}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  contains(node){for(let n=node;n;n=n.parentElement)if(n===this)return true;return false;}
  getBoundingClientRect(){
   return this.hidden?{left:0,top:0,right:0,bottom:0,width:0,height:0}:
    {left:5,top:30,right:400,bottom:300,width:395,height:270};
  }
 }
 const root=doc.documentElement=new Element('html',doc),body=doc.body=new Element('body',doc);root.append(body);
 const win={innerWidth:500,innerHeight:600,location:{href:'https://example.test/conversation/a'},events:new Map(),
  addEventListener(name,fn){(this.events.get(name)||this.events.set(name,new Set()).get(name)).add(fn);},
  removeEventListener(name,fn){this.events.get(name)?.delete(fn);},
  setTimeout(fn){this.timer=fn;return 1;},clearTimeout(){this.timer=null;},
  setInterval(fn){this.monitor=fn;return 2;},clearInterval(){this.monitor=null;}};
 const thread=doc.createElement('div');
 const a=doc.createElement('article'),b=doc.createElement('article');
 const p=doc.createElement('p');p.textContent='A'.repeat(350);
 const q=doc.createElement('p');q.textContent='B'.repeat(300);
 a.append(p);b.append(q);thread.append(a,b);body.append(thread);
 doc.elementFromPoint=()=>p;
 win.MutationObserver=class {
  constructor(callback){this.callback=callback;}
  observe(){win.notifyMutations=this.callback;}
  disconnect(){win.notifyMutations=null;}
 };
 const event=(target,extra={})=>({target,isTrusted:true,button:0,defaultPrevented:false,
  preventDefault(){this.defaultPrevented=true;},stopPropagation(){},stopImmediatePropagation(){},...extra});
 return {doc,win,thread,a,b,p,q,event};
}
test('small hit is preferred; conversation containing multiple articles is excluded',()=>{
 const {doc,win,thread,p,a,b}=fixture();
 const nodes=regionCandidates(p,doc,win);
 assert.ok(nodes.includes(a));
 assert.ok(!nodes.includes(thread));
 assert.ok(!nodes.includes(b));
 assert.equal(nodes[preferredRegionIndex(nodes)],p);
});
test('one trusted click extracts one connected region while leaving ordinary clicks unconsumed',async()=>{
 const {doc,win,p,a,event}=fixture();let calls=0;
 const pick=beginRegionPick({doc,win,extract:node=>{calls++;assert.equal(node,p);return '## A\n\nBody\n';}});
 await doc.fire('pointermove',event(p));
 const click=event(p);
 await doc.fire('click',click);
 const result=await pick.promise;
 assert.equal(result.markdown,'## A\n\nBody\n');
 assert.equal(result.loadedOnly,true);
 assert.equal(calls,1);
 assert.equal(click.defaultPrevented,false);
 assert.equal(doc.events.get('click').size,0);
 assert.equal(win.timer,null);
 assert.equal(win.monitor,null);
});

test('inserting an editor invalidates an enlarged region before the next commit',async()=>{
 const {doc,win,p,a,event}=fixture();const extracted=[];
 const pick=beginRegionPick({doc,win,extract:node=>{extracted.push(node);return node.textContent;}});
 await doc.fire('pointermove',event(p));
 await doc.fire('keydown',event(p,{key:'ArrowUp'}));
 a.append(doc.createElement('textarea'));
 await doc.fire('click',event(p));
 assert.deepEqual(extracted,[],'a changed eligibility must not silently extract another region');
 await doc.fire('click',event(p));
 await pick.promise;
 assert.deepEqual(extracted,[p]);
});

test('scrolling retargets the highlight under the pointer before pressing Enter',async()=>{
 const {doc,win,p,q,event}=fixture();
 const pick=beginRegionPick({doc,win,extract:node=>node.textContent});
 await doc.fire('pointermove',event(p,{clientX:30,clientY:120}));
 doc.elementFromPoint=(x,y)=>{assert.deepEqual([x,y],[30,120]);return q;};
 for(const scroll of win.events.get('scroll'))scroll();
 await doc.fire('keydown',event(p,{key:'Enter'}));
 assert.equal((await pick.promise).markdown,q.textContent);
});

test('a same-document route change refuses extraction before reading the DOM',async()=>{
 const {doc,win,p,event}=fixture();let calls=0;
 const pick=beginRegionPick({doc,win,extract:()=>{calls++;return 'STALE';}});
 await doc.fire('pointermove',event(p));
 win.location.href='https://example.test/conversation/b';
 await doc.fire('click',event(p));
 await assert.rejects(pick.promise,/网页已变化/);
 assert.equal(calls,0);
 assert.equal(doc.documentElement.querySelector('[data-opendesk-clip-root]'),null);
 assert.equal(win.timer,null);assert.equal(win.monitor,null);
});

test('route monitoring cancels pushState without another pointer event',async()=>{
 const {doc,win}=fixture();let calls=0;
 const pick=beginRegionPick({doc,win,extract:()=>{calls++;return 'STALE';}});
 win.location.href='https://example.test/conversation/b';win.monitor();
 await assert.rejects(pick.promise,/网页已变化/);
 assert.equal(calls,0);assert.equal(win.monitor,null);
 assert.equal(doc.events.get('click').size,0);
});

for(const key of ['Enter',' '])test(`route invalidation preserves focused link key ${JSON.stringify(key)} before cleanup`,async()=>{
 const {doc,win,p,event}=fixture();let calls=0;
 const anchor=doc.createElement('a');anchor.textContent='Read link';anchor.setAttribute('href','/destination');p.append(anchor);doc.activeElement=anchor;
 const pick=beginRegionPick({doc,win,extract:()=>{calls++;return 'STALE';}});
 await doc.fire('pointermove',event(anchor));
 win.location.href='https://example.test/conversation/b';
 const confirmation=event(anchor,{key});await doc.fire('keydown',confirmation);
 await assert.rejects(pick.promise,/网页已变化/);
 assert.equal(confirmation.defaultPrevented,false);assert.equal(calls,0);
 assert.equal(win.monitor,null);assert.equal(doc.events.get('keydown').size,0);
});

test('switching away from the target tab cancels the one-shot session',async()=>{
 const {doc,win,event}=fixture();
 const pick=beginRegionPick({doc,win,extract:()=>{throw Error('must not read');}});
 doc.visibilityState='hidden';await doc.fire('visibilitychange',event(doc));
 await assert.rejects(pick.promise,/离开/);
 assert.equal(win.monitor,null);
});
test('Escape rejects without extraction and leaves no click handlers',async()=>{
 const {doc,win,p,event}=fixture();let calls=0;
 const pick=beginRegionPick({doc,win,extract:()=>{calls++;return 'LEAK';}});
 await doc.fire('pointermove',event(p));
 await doc.fire('keydown',event(p,{key:'Escape'}));
 await assert.rejects(pick.promise,/取消/);
 assert.equal(calls,0);assert.equal(doc.events.get('click').size,0);
});
test('streaming flag is included without claiming missing virtualized content',async()=>{
 const {doc,win,a,p,event}=fixture();a.setAttribute('aria-busy','true');
 const pick=beginRegionPick({doc,win,extract:()=> 'partial'});
 await doc.fire('pointermove',event(p));await doc.fire('click',event(p));
 const result=await pick.promise;
 assert.equal(result.streaming,true);assert.equal(result.loadedOnly,true);
});
test('interactive input and password regions are not selectable',()=>{
 const {doc,win,a}=fixture();
 const form=doc.createElement('form'),input=doc.createElement('input');
 input.setAttribute('type','password');form.append(input);a.append(form);
 assert.deepEqual(regionCandidates(input,doc,win),[]);
});

test('native controls keep pointer, click, keyboard and context-menu behavior while picking',async()=>{
 const {doc,win,p,event}=fixture();let captured=null;
 const anchor=doc.createElement('a');anchor.textContent='Read link';anchor.setAttribute('href','/destination');p.append(anchor);
 const button=doc.createElement('button');doc.body.append(button);
 const pick=beginRegionPick({doc,win,extract:node=>{captured=node;return '# keyboard\n';}});
 await doc.fire('pointermove',event(anchor));
 for(const target of [anchor,button])for(const type of ['pointerdown','mousedown','pointerup','mouseup','contextmenu','click','keydown']){
  const activation=event(target,{key:'Enter'});
  await doc.fire(type,activation);
  assert.equal(activation.defaultPrevented,false,type);
  assert.equal(captured,null,type);
 }
 pick.cancel();await assert.rejects(pick.promise,/取消/);
});

test('keyboard confirmation keeps the highlighted region without overriding focused page controls',async()=>{
 const {doc,win,p,a,event}=fixture();let captured=null;
 const launch=doc.createElement('button');doc.body.append(launch);
 const pick=beginRegionPick({doc,win,extract:node=>{captured=node;return 'child';}});
 await doc.fire('pointermove',event(p));
 await doc.fire('keydown',event(a,{key:'ArrowUp'}));
 await doc.fire('keydown',event(a,{key:'ArrowDown'}));
 await doc.fire('keydown',event(launch,{key:'Enter'}));
 assert.equal(captured,null);
 await doc.fire('keydown',event(doc.body,{key:'Enter'}));
 assert.equal((await pick.promise).markdown,'child');assert.equal(captured,p);
});

for(const [name,keys,expected,shiftKey] of [
 ['ArrowRight skips hidden and offscreen regions without pointer input',['ArrowRight','ArrowRight'],'q',false],
 ['ArrowLeft returns to the previous visible region without pointer input',['ArrowRight','ArrowRight','ArrowLeft'],'p',false],
 ['Shift+Enter appends the last visible region selected with ArrowLeft alone',['ArrowLeft'],'q',true]
])test(name,async()=>{
  const {doc,win,a,p,q,event}=fixture();
  const hidden=doc.createElement('p');hidden.hidden=true;hidden.textContent='Hidden';
  const offscreen=doc.createElement('p');offscreen.textContent='Offscreen';
  offscreen.getBoundingClientRect=()=>({left:5,right:400,top:610,bottom:680,width:395,height:70});
  a.append(hidden,offscreen);
  const pick=beginRegionPick({doc,win,extract:node=>node.textContent});
  try{
   for(const key of keys){
    const step=event(doc.body,{key});await doc.fire('keydown',step);
    assert.equal(step.defaultPrevented,true,key);
   }
   const enter=event(doc.body,{key:'Enter',shiftKey});await doc.fire('keydown',enter);
   assert.equal(enter.defaultPrevented,true);
   const result=await pick.promise;
   assert.equal(result.markdown,(expected==='p'?p:q).textContent);
   assert.equal(result.append,shiftKey);
  }finally{
   pick.cancel();await pick.promise.catch(()=>{});
  }
 });

test('ArrowRight skips a CSS-hidden region that still occupies layout',async()=>{
 const {doc,win,a,q,event}=fixture();
 const hidden=doc.createElement('p');hidden.textContent='Hidden by CSS';a.append(hidden);
 win.getComputedStyle=node=>({visibility:node===hidden?'hidden':'visible'});
 const pick=beginRegionPick({doc,win,extract:node=>node.textContent});
 try{
  await doc.fire('keydown',event(doc.body,{key:'ArrowRight'}));
  await doc.fire('keydown',event(doc.body,{key:'ArrowRight'}));
  const confirmation=event(doc.body,{key:'Enter'});await doc.fire('keydown',confirmation);
  assert.equal(confirmation.defaultPrevented,true);
  assert.equal((await pick.promise).markdown,q.textContent);
 }finally{
  pick.cancel();await pick.promise.catch(()=>{});
 }
});

for(const [key,shiftKey] of [['ArrowLeft',false],['ArrowRight',false],['Enter',true]])
 test('a tabindex=0 control keeps native '+(shiftKey?'Shift+':'')+key,async()=>{
   const {doc,win,p,event}=fixture();
   const control=doc.createElement('div');control.setAttribute('tabindex','0');doc.body.append(control);
   let captured;
   const pick=beginRegionPick({doc,win,extract:node=>{captured=node;return node.textContent;}});
   try{
    await doc.fire('keydown',event(doc.body,{key:'ArrowRight'}));
    doc.activeElement=control;
    const native=event(control,{key,shiftKey});await doc.fire('keydown',native);
    assert.equal(native.defaultPrevented,false);
    assert.equal(captured,undefined);
    doc.activeElement=doc.body;
    await doc.fire('keydown',event(doc.body,{key:'Enter'}));
    assert.equal(captured,p);
   }finally{
    pick.cancel();await pick.promise.catch(()=>{});
   }
  });

test('the pointer falls back to the parent just below the 82 px minimum',async()=>{
 const {doc,win,p,a,event}=fixture();
 p.getBoundingClientRect=()=>({left:5,right:86,top:30,bottom:300,width:81,height:270});
 const pick=beginRegionPick({doc,win,extract:node=>node===a?'parent':'child'});
 await doc.fire('pointermove',event(p));
 await doc.fire('click',event(p));
 assert.equal((await pick.promise).markdown,'parent');
});

test('append activation recognizes a shadow child and fits a narrow hit to its nearest eligible parent',async()=>{
 const {doc,win,p,event}=fixture();
 const tiny=doc.createElement('span');tiny.textContent='短';
 tiny.getBoundingClientRect=()=>({left:5,top:30,right:14,bottom:39,width:9,height:9});p.append(tiny);
 const pick=beginRegionPick({doc,win,extract:node=>{assert.equal(node,p);return node.textContent;}});
 await doc.fire('pointermove',event(tiny));
 const overlay=doc.documentElement.querySelector('[data-opendesk-clip-root]');
 const shadow=overlay.testShadow;
 assert.equal(shadow.mode,'closed');
 const [button]=shadow.children;
 assert.equal(overlay.style.width,'395px');
 const activation=event(overlay,{composedPath:()=>[button.children[0],button,shadow,overlay]});
 await doc.fire('click',event(overlay));
 assert.equal(overlay.isConnected,true);
 shadow.events.get('click')(activation);
 assert.equal((await pick.promise).append,true);
 assert.equal(activation.defaultPrevented,true);
 assert.equal(shadow.events.size,0);
 const normal=beginRegionPick({doc,win,extract:node=>node.textContent});
 await doc.fire('click',event(p,{ctrlKey:true,metaKey:true}));
 assert.equal((await normal.promise).append,false);
});
test('append revalidates an expanded region from the live hit after a child is replaced',async()=>{
 const {doc,win,p,a,event}=fixture();
 const pick=beginRegionPick({doc,win,extract:node=>{
  assert.equal(node,a);
  return node.textContent;
 }});
 await doc.fire('pointermove',event(p,{clientX:30,clientY:50}));
 await doc.fire('keydown',event(p,{key:'ArrowUp'}));
 const overlay=doc.documentElement.querySelector('[data-opendesk-clip-root]');
 const shadow=overlay.testShadow;
 const [button]=shadow.children;
 p.remove();
 const replacement=doc.createElement('p');replacement.textContent='Updated answer';a.append(replacement);
 doc.elementFromPoint=()=>replacement;
 shadow.events.get('click')(event(overlay,{detail:1,clientX:30,clientY:50,
  composedPath:()=>[button,shadow,overlay]}));
 const result=await pick.promise;
 assert.equal(result.markdown,'Updated answer');
 assert.equal(result.append,true);
});
test('stationary pointer refreshes an invalidated outline before capture and coalesces DOM mutations',async()=>{
 const {doc,win,p,a,event}=fixture();let captured=null,hits=0;
 doc.elementFromPoint=()=>{hits++;return p;};
 p.getBoundingClientRect=()=>({left:5,top:30,right:64,bottom:50,width:59,height:20});
 const pick=beginRegionPick({doc,win,extract:node=>{captured=node;return node.textContent;}});
 const overlay=doc.documentElement.querySelector('[data-opendesk-clip-root]');
 await doc.fire('pointermove',event(p,{clientX:10,clientY:40}));
 await doc.fire('keydown',event(p,{key:'ArrowUp'}));
 assert.equal(overlay.style.width,'395px');
 hits=0;
 a.append(doc.createElement('textarea'));
 for(let i=0;i<5;i++)win.notifyMutations?.([{target:a}]);
 assert.equal(hits,0,'mutation callbacks must not rescan synchronously');
 win.monitor();
 assert.equal(overlay.style.width,'59px');
 assert.equal(captured,null,'refresh must not commit');
 win.notifyMutations?.([{target:overlay}]);
 win.monitor();
 assert.equal(hits,1,'picker overlay updates must not trigger another rescan');
 await doc.fire('keydown',event(p,{key:'Enter'}));
 assert.equal((await pick.promise).markdown,p.textContent);
 assert.equal(captured,p);
 assert.equal(win.notifyMutations,null);
});
test('a click on a new descendant cannot commit stale parent highlight',async()=>{
 const {doc,win,p,a,event}=fixture();let captured;
 const pick=beginRegionPick({doc,win,extract:node=>{captured=node;return 'hit';}});
 await doc.fire('pointermove',event(a));await doc.fire('click',event(p));
 await pick.promise;assert.equal(captured,p);
});
test('ArrowUp intentionally expands to full answer before click',async()=>{
 const {doc,win,p,a,event}=fixture();let captured;
 const pick=beginRegionPick({doc,win,extract:node=>{captured=node;return 'whole answer';}});
 await doc.fire('pointermove',event(p));await doc.fire('keydown',event(p,{key:'ArrowUp'}));
 await doc.fire('click',event(p));await pick.promise;assert.equal(captured,a);
});

test('100 consecutive starts and exits release all overlays, timers, listeners and observers',async()=>{
 const {doc,win,p,event}=fixture();
 for(let i=0;i<100;i++){
  const pick=beginRegionPick({doc,win,extract:()=>{throw Error('must not read');}});
  await doc.fire('pointermove',event(p));
  if(i%2)await doc.fire('keydown',event(p,{key:'Escape'}));else win.timer();
  await assert.rejects(pick.promise,i%2?/取消/:/超时/);
  assert.equal(doc.documentElement.querySelector('[data-opendesk-clip-root]'),null);
  assert.ok([...doc.events.values(),...win.events.values()].every(group=>group.size===0));
  assert.equal(win.timer,null);
  assert.equal(win.monitor,null);
  assert.equal(win.notifyMutations,null);
 }
});
