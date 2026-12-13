// Run with an ego-browser Page in the task's existing TaskSpace. This exercises
// production picker/converter modules and trusted browser input, not an install.
import assert from 'node:assert/strict';

const point=(page,selector,{scroll=true}={})=>page.evaluate(({selector,scroll})=>{
 const node=document.querySelector(selector);
 if(scroll)node.scrollIntoView({block:'center',inline:'start'});
 const r=node.getBoundingClientRect();
 const left=Math.max(r.left,0),top=Math.max(r.top,0);
 const width=Math.min(r.right,innerWidth)-left,height=Math.min(r.bottom,innerHeight)-top;
 if(width>0&&height>0){
  for(const offset of [Math.min(width/2,16),width-Math.min(width/2,6),width/2]){
   const x=left+offset;
   for(const y of [top+Math.min(height/2,16),top+height/2]){
    if(node.contains(document.elementFromPoint(x,y)))return [x,y];
   }
  }
 }
 throw Error('No unobscured point in the visible part of '+selector);
},{selector,scroll});

// In ego, mouse.click may briefly hide the target after pointerdown while its
// visual cursor is shown. Use trusted CDP input on the same visible fixture tab.
async function clickAt(page,[x,y],button='left'){
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
 for(const type of ['mousePressed','mouseReleased']){
  await page.cdp('Input.dispatchMouseEvent',{type,x,y,button,clickCount:1});
 }
}
const clickPoint=async(page,selector)=>clickAt(page,await point(page,selector));
async function movePoint(page,selector){
 const [x,y]=await point(page,selector);
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
}

const geometry=page=>page.evaluate(()=>{
 const host=document.querySelector('[data-opendesk-clip-root]');
 const shadow=regionTest.shadow(host);
 const button=shadow?.querySelector('button');
 const box=host?.getBoundingClientRect().toJSON();
 const band=button?.getBoundingClientRect().toJSON();
 const style=host&&getComputedStyle(host);
 const hit=(x,y)=>{
  const target=document.elementFromPoint(x,y),inside=shadow.elementFromPoint(x,y);
  return target===host&&button.contains(inside)?true:{x,y,target:target?.id||target?.tagName,inside:inside?.id||inside?.tagName};
 };
 const hasBand=band?.width>0&&band.height>0;
 return {box,band,mode:shadow?.mode,siteCanReadShadow:!!host?.shadowRoot,
  border:['Top','Right','Bottom','Left'].map(side=>style?.['border'+side+'Width']),
  pointerEvents:style?.pointerEvents,
  hits:hasBand&&[hit(band.x+band.width/2,band.top+1),hit(band.x+band.width/2,band.bottom-1),
   hit(band.left+1,band.y+band.height/2),hit(band.right-1,band.y+band.height/2)],
  transparent:hasBand&&[box.left+1,box.right-1,band.left-1,band.right+1,box.x+box.width/2]
   .filter(x=>x>=box.left&&x<box.right&&(x<band.left||x>=band.right))
   .every(x=>document.elementFromPoint(x,box.y+box.height/2)!==host)&&
   [box.top+1,box.bottom-1].every(y=>document.elementFromPoint(band.x+band.width/2,y)!==host)};
});

async function appendBand(page){
 const {band}=await geometry(page);
 assert.ok(band?.width>0&&band.height>0,'visible 追加 button in the shadow root');
 await clickAt(page,[band.x+band.width/2,band.y+band.height/2]);
}

function assertBox(actual,expected){
 for(const key of ['left','top','width','height'])
  assert.ok(Math.abs(actual[key]-expected[key])<0.1,key+': '+actual[key]+' vs '+expected[key]);
}

function assertBand({box,band,mode,siteCanReadShadow,border,pointerEvents,hits,transparent}){
 assert.equal(mode,'closed');
 assert.equal(siteCanReadShadow,false);
 assert.deepEqual(border,['2px','2px','2px','2px']);
 assert.equal(pointerEvents,'none');
 assert.ok(band.left>=box.left+2&&band.right<=box.right-2);
 assertBox(band,{left:band.left,top:box.top+2,width:box.width<110?32:82,height:box.height-4});
 assert.deepEqual(hits,[true,true,true,true]);
 assert.equal(transparent,true);
}

const visibleRect=(page,selector)=>page.evaluate(selector=>{
 const r=document.querySelector(selector).getBoundingClientRect();
 const left=Math.max(0,r.left),top=Math.max(0,r.top);
 return {left,top,width:Math.min(innerWidth,r.right)-left,height:Math.min(innerHeight,r.bottom)-top,rawWidth:r.width};
},selector);

const focusNeutral=page=>page.evaluate(()=>document.querySelector('#neutral').focus({preventScroll:true}));

async function replace(page,key='Enter'){
 await focusNeutral(page);
 await page.keyboard.press(key);
}

export async function checkVirtualizedTurnPicking(page){
 await page.evaluate(()=>{
  document.querySelector('#thread').innerHTML=
   '<div id="virtual-transcript"><div id="virtual-turn" data-turn-key="a">'+
   '<p id="virtual-hit">目标段落</p><p>同一条消息的下一段</p></div>'+
   '<div data-turn-key="b"><p>相邻消息</p></div></div>';
 });
 const start=async()=>{await clickPoint(page,'#start');await focusNeutral(page);await movePoint(page,'#virtual-hit');};
 const read=async()=>{
  await page.waitForFunction(()=>!!regionTest.result||!!regionTest.error);
  return page.evaluate(()=>({selected:regionTest.selected,markdown:regionTest.result?.markdown}));
 };
 await start();await appendBand(page);
 assert.deepEqual(await read(),{selected:'virtual-hit',markdown:'目标段落\n'});
 await start();
 await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowUp');
 await replace(page);
 assert.deepEqual(await read(),{selected:'virtual-turn',markdown:'目标段落\n\n同一条消息的下一段\n'});
}

export async function runRegionBrowserChecks(page,{baseUrl='http://127.0.0.1:18765',onCheck=()=>{},screenshot}={}){
 const checks=[];
 const record=entry=>{checks.push(entry);onCheck(entry);};
 await page.cdp('Network.setCacheDisabled',{cacheDisabled:true});
 await page.goto(baseUrl+'/projects/web-markdown-clipper/tests/fixtures/region-picker.html');
 await page.waitForFunction(()=>!!window.regionTest);
 const state=()=>page.evaluate(()=>({selected:regionTest.selected,result:regionTest.result,error:regionTest.error,
  overlay:!!document.querySelector('[data-opendesk-clip-root]'),events:regionTest.events,hash:location.hash}));
 const done=async()=>{await page.waitForFunction(()=>!!regionTest.result||!!regionTest.error);return state();};
 const start=async()=>{
  await clickPoint(page,'#start');
  await page.waitForFunction(()=>!!document.querySelector('[data-opendesk-clip-root]'));
  await focusNeutral(page);
 };
 const move=selector=>movePoint(page,selector);
 const click=selector=>clickPoint(page,selector);
 const append=async selector=>{await move(selector);await appendBand(page);return done();};
 const cancel=async()=>{await page.keyboard.press('Escape');return done();};
 const measureLayout=()=>page.evaluate(()=>({
  boxes:['#controls','#thread','#reply-a','#lead','#reply-b'].map(selector=>document.querySelector(selector).getBoundingClientRect().toJSON()),
  width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
  scroll:[scrollX,scrollY]
 }));

 try{
  for(const width of [600,800,1200]){
   await page.cdp('Emulation.setDeviceMetricsOverride',{width,height:720,deviceScaleFactor:1,mobile:false});
   await page.evaluate(()=>{document.querySelector('#result').textContent='';});
   assert.equal(await page.evaluate(()=>innerWidth),width);
   const [x,y]=await point(page,'#lead');
   const lead=await visibleRect(page,'#lead');
   const before=await measureLayout();
   await page.evaluate(()=>regionTest.start());
   await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
   const g=await geometry(page);
   assertBand(g);assertBox(g.box,lead);
   if(width===600){
    const background=()=>page.evaluate(()=>getComputedStyle(regionTest.shadow(
     document.querySelector('[data-opendesk-clip-root]')).querySelector('button')).backgroundColor);
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:g.band.right+6,y:g.band.y+g.band.height/2});
    assert.equal(await background(),'rgba(3, 105, 161, 0.2)');
    await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:g.band.x+30,y:g.band.y+g.band.height/2});
    assert.equal(await background(),'rgba(18, 107, 158, 0.96)');
   }
   assert.deepEqual(await measureLayout(),before);
   await page.waitForSelector("loc=role:button[name='追加']",{state:'visible'});
   if(screenshot&&width===800)await page.screenshot({path:screenshot});
   await appendBand(page);
   const s=await done();
   assert.equal(s.selected,'lead');assert.equal(s.result.append,true);
   assert.deepEqual(s.events,[{id:'append-host',type:'click',isTrusted:true,defaultPrevented:false,firstInPath:'DIV'}]);
   record({id:'append-band-'+width,status:'PASS',viewport:[width,720],outlineWidth:g.box.width,bandWidth:g.band.width,bandHeight:g.band.height,border:g.border,layoutDelta:0});
  }
 }finally{
  await page.cdp('Emulation.clearDeviceMetricsOverride');
 }
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));

 const startKeyboard=async()=>{
  await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('#start').focus({preventScroll:true});});
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>!!document.querySelector('[data-opendesk-clip-root]'));
  await focusNeutral(page);
 };
 await startKeyboard();
 await page.keyboard.press('ArrowRight');
 assertBox((await geometry(page)).box,await visibleRect(page,'#reply-a h1'));
 await page.keyboard.press('ArrowRight');
 assertBox((await geometry(page)).box,await visibleRect(page,'#short-title'));
 await page.keyboard.press('ArrowLeft');
 assertBox((await geometry(page)).box,await visibleRect(page,'#reply-a h1'));
 await page.keyboard.press('Enter');
 const keyboardReplace=await done();
 assert.equal(keyboardReplace.result.append,false);
 assert.equal(keyboardReplace.result.markdown,'# 目标回答 A\n');
 record({id:'keyboard-only-arrows-and-enter-replace',status:'PASS'});

 await startKeyboard();
 await page.keyboard.press('ArrowRight');
 await page.keyboard.press('ArrowRight');
 assert.ok((await geometry(page)).box.width<82);
 await page.keyboard.press('Shift+Enter');
 const keyboardAppend=await done();
 assert.equal(keyboardAppend.selected,'short-title');
 assert.equal(keyboardAppend.result.append,true);
 assert.equal(keyboardAppend.result.markdown,'## 短题\n');
 record({id:'keyboard-only-shift-enter-appends-narrow-heading',status:'PASS'});

 await page.evaluate(()=>regionTest.showEdges(true));
 for(const [hit,selected] of [['#edge-left','#edge-left'],['#edge-right','#edge-right'],['#edge-crop-hit','#edge-crop'],['#edge-exact','#edge-exact']]){
  await start();await move(hit);
  const region=await visibleRect(page,selected);
  const hovered=await visibleRect(page,hit);
  if(hit!==selected){assert.ok(hovered.rawWidth>=82);assert.ok(hovered.width<82);}
  const g=await geometry(page);
  assertBox(g.box,region);assertBand(g);
  await appendBand(page);
  const s=await done();
  assert.equal(s.selected,selected.slice(1));assert.equal(s.result.append,true);
  record({id:selected.slice(1),status:'PASS',rawHitWidth:hovered.rawWidth,visibleHitWidth:hovered.width,outlineWidth:g.box.width,bandWidth:g.band.width});
 }

 for(const [width,bandWidth] of [[109,32],[110,82]]){
  await page.evaluate(width=>{document.querySelector('#edge-exact').style.width=width+'px';},width);
  await start();await move('#edge-exact');
  const g=await geometry(page);
  assert.equal(g.box.width,width);assert.equal(g.band.width,bandWidth);assertBand(g);
  await cancel();
  record({id:'append-band-at-'+width+'px',status:'PASS',bandWidth});
 }
 await page.evaluate(()=>document.querySelector('#edge-exact').style.removeProperty('width'));

 await start();await move('#edge-no-fit');
 const noFit=await geometry(page);
 assertBox(noFit.box,await visibleRect(page,'#edge-no-fit'));
 assert.ok(!(noFit.band?.width>0&&noFit.band.height>0),'no append band fits in an 80 px region');
 await replace(page);
 assert.equal((await done()).selected,'edge-no-fit');
 record({id:'no-fitting-ancestor-still-keyboard-selectable',status:'PASS'});

 await start();await move('#edge-minimum');
 const minimum=await geometry(page);
 assert.equal(minimum.box.width,82);assert.equal(minimum.band.width,32);assertBand(minimum);
 await appendBand(page);
 const minimumAppend=await done();
 assert.equal(minimumAppend.selected,'edge-minimum');assert.equal(minimumAppend.result.append,true);
 record({id:'minimum-82px-region-still-appendable',status:'PASS',bandWidth:minimum.band.width});

 await start();await move('#edge-minimum');
 const {box,band}=await geometry(page);
 const edgeX=band.left-box.left>box.right-band.right?box.left+8:box.right-8;
 await page.evaluate(()=>document.querySelector('#edge-minimum').addEventListener('click',event=>{
  regionTest.events.push({id:event.target.id,type:event.type,isTrusted:event.isTrusted,defaultPrevented:event.defaultPrevented});
 },{once:true}));
 await clickAt(page,[edgeX,box.y+box.height/2]);
 const minimumReplace=await done();
 assert.equal(minimumReplace.selected,'edge-minimum');assert.equal(minimumReplace.result.append,false);
 assert.deepEqual(minimumReplace.events,[{id:'edge-minimum',type:'click',isTrusted:true,defaultPrevented:false}]);
 await page.evaluate(()=>regionTest.showEdges(false));
 record({id:'minimum-82px-region-keeps-ordinary-click',status:'PASS'});

 for(const [target,selected,pattern] of [
  ['#short-title','reply-a',/^# 目标回答 A/],['#tiny','nested-paragraph',/^短句/],
  ['#list-hit','list-hit',/第二层/],['#code-hit','fence',/const answer = 42/]
 ]){
  await start();const s=await append(target);
  assert.equal(s.selected,selected,s.error||target);assert.match(s.result.markdown,pattern);
  record({id:'append-'+target.slice(1),status:'PASS',selected});
 }

 await start();await move('#tiny');await page.keyboard.press('ArrowDown');
 assertBox((await geometry(page)).box,await visibleRect(page,'#tiny'));
 await replace(page);assert.equal((await done()).selected,'tiny');
 record({id:'arrow-down-can-replace-with-narrow-child',status:'PASS'});

 for(const key of ['Enter','Space']){
  await start();await move('#lead');
  const fixtureTocWasInert=await page.evaluate(()=>{
   const toc=document.querySelector('[data-opendesk-toc-root]');
   const wasInert=toc?.inert??null;
   if(toc)toc.inert=true; // Isolate the fixture's tab order from the installed reading TOC.
   document.querySelector('#private-input').focus({preventScroll:true});
   return wasInert;
  });
  const hasAppendFocus=()=>page.evaluate(()=>{
   const host=document.querySelector('[data-opendesk-clip-root]');
   const button=regionTest.shadow(host).activeElement;
   return document.activeElement===host&&button?.tagName==='BUTTON'&&button.matches(':focus-visible')&&
    getComputedStyle(button).backgroundColor==='rgba(18, 107, 158, 0.96)';
  });
  try{
   await page.keyboard.press('Tab');
   assert.equal(await hasAppendFocus(),true,'Tab reaches the shadow append button');
   await page.keyboard.press(key);
  }finally{
   if(fixtureTocWasInert!==null)await page.evaluate(inert=>{
    const toc=document.querySelector('[data-opendesk-toc-root]');
    if(toc)toc.inert=inert;
   },fixtureTocWasInert);
  }
  const s=await done();assert.equal(s.selected,'lead');assert.equal(s.result.append,true);
  record({id:'tab-then-'+key.toLowerCase()+'-appends',status:'PASS'});
 }

 await page.evaluate(()=>{document.querySelector('#nest').style.paddingBottom='12px';});
 await start();await move('#nested-paragraph');await page.keyboard.press('ArrowUp');
 const outlined=selector=>{
  const overlay=document.querySelector('[data-opendesk-clip-root]')?.getBoundingClientRect();
  const target=document.querySelector(selector)?.getBoundingClientRect();
  return Boolean(overlay?.width&&target&&['left','top','width','height'].every(key=>Math.abs(overlay[key]-target[key])<1));
 };
 assert.equal(await page.evaluate(outlined,'#nest'),true);
 assert.equal(await page.evaluate(outlined,'#nested-paragraph'),false);
 await page.evaluate(()=>{document.querySelector('#nest').append(document.createElement('textarea'));});
 // Ego's waitForFunction can time out on this geometry even when evaluate
 // sees the refreshed outline. Poll fresh geometry without moving the pointer.
 let refreshedOutline=false;
 const outlineDeadline=Date.now()+4000;
 do{
  refreshedOutline=await page.evaluate(outlined,'#nested-paragraph');
  if(!refreshedOutline)await new Promise(resolve=>setTimeout(resolve,50));
 }while(!refreshedOutline&&Date.now()<outlineDeadline);
 assert.ok(refreshedOutline,'the stationary pointer outline must refresh before capture');
 assert.equal((await state()).result,null);
 await replace(page);const refreshed=await done();assert.equal(refreshed.selected,'nested-paragraph');
 await page.evaluate(()=>{document.querySelector('#nest textarea').remove();document.querySelector('#nest').style.removeProperty('padding-bottom');});
 record({id:'dynamic-dom-clears-ineligible-highlight',status:'PASS'});
 await start();await move('#chapter-18 p');
 await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowUp');
 await replace(page);
 let s=await done();assert.equal(s.selected,'reply-a');
 const markdown=s.result.markdown;
 assert.equal([...markdown.matchAll(/^## 第 [0-9]+ 章$/gm)].length,36);
 for(const part of ['# 目标回答 A','第 1 章','第 36 章','END\\_OF\\_REPLY\\_A','**重要结论**',
  '*强调*','```js\nconst answer = 42;','  - 第二层','> 需要保留的引用','| 项目 | 结果 |'])assert.ok(markdown.includes(part),part);
 assert.doesNotMatch(markdown,/OTHER|HIDDEN|INPUT_SECRET/);assert.equal(s.overlay,false);
 record({id:'long-answer-format-isolation',status:'PASS',bytes:Buffer.byteLength(markdown),chapters:36});

 await start();s=await append('#other');
 assert.equal(s.selected,'other');assert.doesNotMatch(s.result.markdown,/目标回答 A/);
 record({id:'reselect-other-answer',status:'PASS'});

 const siteEvent=(state,id,type)=>assert.ok(state.events.some(event=>
  event.id===id&&event.type===type&&event.isTrusted&&!event.defaultPrevented),id+' received '+type);
 await start();await move('#lead');
 await page.evaluate(()=>{
  const input=document.querySelector('#website-input');
  input.value='abc';input.focus({preventScroll:true});input.setSelectionRange(1,1);
 });
 const caret=()=>page.evaluate(()=>document.querySelector('#website-input').selectionStart);
 await page.keyboard.press('ArrowRight');assert.equal(await caret(),2);
 await page.keyboard.press('ArrowLeft');assert.equal(await caret(),1);
 assert.equal((await state()).result,null);await cancel();
 await page.evaluate(()=>{document.querySelector('#website-input').value='';});
 record({id:'focused-input-keeps-native-horizontal-arrows',status:'PASS'});

 await start();await move('#lead');
 await page.evaluate(()=>document.querySelector('#website-switch').focus({preventScroll:true}));
 await page.keyboard.press('Space');
 assert.equal(await page.evaluate(()=>document.querySelector('#website-switch').getAttribute('aria-checked')),'true');
 assert.equal((await state()).result,null);await cancel();
 record({id:'custom-switch-keeps-space',status:'PASS'});

 await start();
 const control=await point(page,'#underlay-action');
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:control[0]+160,y:control[1]});
 const {band:underlayBand}=await geometry(page);
 assert.ok(control[0]>underlayBand.left&&control[0]<underlayBand.right);
 await clickAt(page,control);s=await state();siteEvent(s,'underlay-action','click');
 assert.equal(s.result,null);await cancel();
 record({id:'control-beneath-strip-keeps-native-click',status:'PASS'});

 await start();
 const animated=await page.evaluate(()=>{
  const button=document.querySelector('#underlay-action');
  button.scrollIntoView({block:'center'});
  const {x,y,width,height}=button.getBoundingClientRect();
  const motion=button.animate([{transform:'translateX(120px)'},{transform:'none'}],{duration:180,fill:'both'});
  motion.pause();motion.currentTime=0;
  return {x:x+width/2,y:y+height/2};
 });
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:animated.x+225,y:animated.y});
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...animated});
 assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.hasAttribute('data-opendesk-clip-root'),animated),true);
 // Advance the compositor effect without moving the mouse or mutating DOM.
 // Agoo may suspend the document animation timeline while a space is in the background.
 await page.evaluate(()=>{document.querySelector('#underlay-action').getAnimations()[0].currentTime=180;});
 await page.waitForFunction(({x,y})=>document.elementFromPoint(x,y)?.id==='underlay-action',animated);
 for(const type of ['mousePressed','mouseReleased'])
  await page.cdp('Input.dispatchMouseEvent',{type,...animated,button:'left',clickCount:1});
 s=await state();siteEvent(s,'underlay-action','pointerdown');siteEvent(s,'underlay-action','click');
 assert.equal(s.result,null);await cancel();
 await page.evaluate(()=>document.querySelector('#underlay-action').getAnimations().forEach(motion=>motion.cancel()));
 record({id:'animated-control-beneath-stationary-pointer-keeps-native-click',status:'PASS'});

 await start();
 const scrollBox=await page.evaluate(()=>{
  const el=document.querySelector('#scroll-region');el.scrollIntoView({block:'center'});
  const r=el.getBoundingClientRect();return {x:r.x+el.clientLeft,y:r.y+el.clientTop,height:el.clientHeight};
 });
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:scrollBox.x+140,y:scrollBox.y+40});
 let clipped=(await geometry(page)).box;
 assert.equal(clipped.top,scrollBox.y+18);assert.equal(clipped.bottom,scrollBox.y+scrollBox.height);
 await page.evaluate(()=>{document.querySelector('#scroll-region').scrollTop=35;});
 await page.waitForFunction(y=>document.querySelector('[data-opendesk-clip-root]').getBoundingClientRect().top===y,scrollBox.y);
 clipped=(await geometry(page)).box;
 assert.equal(clipped.bottom,scrollBox.y+scrollBox.height);
 await appendBand(page);assert.equal((await done()).selected,'scroll-content');
 record({id:'inner-scroll-clips-and-revalidates-strip',status:'PASS'});

 for(const [selector,id] of [['#website-action','website-action'],['#website-shadow','website-shadow-button']]){
  await start();await click(selector);s=await state();
  for(const type of ['pointerdown','mousedown','pointerup','mouseup','click'])siteEvent(s,id,type);
  assert.equal(s.result,null);assert.equal(s.overlay,true);
  await cancel();
  record({id:id+'-native-click',status:'PASS',events:s.events.map(event=>event.type)});
 }

 await start();await click('#website-input');await page.keyboard.type('native input');
 s=await state();siteEvent(s,'website-input','focus');siteEvent(s,'website-input','input');
 assert.equal(await page.evaluate(()=>document.querySelector('#website-input').value),'native input');
 assert.equal(s.result,null);assert.equal(s.overlay,true);await cancel();
 record({id:'native-input-focus-and-edit',status:'PASS'});

 await start();await move('#test-link');
 await clickAt(page,await point(page,'#test-link',{scroll:false}));
 await page.waitForFunction(()=>location.hash==='#native-destination');
 s=await done();siteEvent(s,'test-link','click');assert.equal(s.result,null);assert.match(s.error,/网页已变化/);
 await page.evaluate(()=>history.replaceState({},'',location.pathname));
 record({id:'native-link-navigates-and-invalidates-picker',status:'PASS',hash:s.hash});

 for(const [button,type] of [['right','contextmenu'],['middle','auxclick']]){
  await start();await move('#lead');
  const {box,band}=await geometry(page);
  const transparentX=band.left-box.left>box.right-band.right?box.left+8:box.right-8;
  await clickAt(page,[transparentX,box.y+box.height/2],button);
  s=await state();siteEvent(s,'lead',type);assert.equal(s.result,null);assert.equal(s.overlay,true);await cancel();
  record({id:'native-'+type,status:'PASS'});
 }

 await start();
 const [dragX,dragY]=await point(page,'#website-drag');
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:dragX,y:dragY});
 await page.cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:dragX,y:dragY,button:'left',buttons:1,clickCount:1});
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:dragX+50,y:dragY,button:'left',buttons:1});
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:dragX+50,y:dragY,button:'left'});
 s=await state();siteEvent(s,'website-drag','dragstart');assert.equal(s.result,null);assert.equal(s.overlay,true);await cancel();
 record({id:'native-drag-start',status:'PASS'});

 await start();
 const selection=await page.evaluate(()=>{
  const lead=document.querySelector('#lead');lead.scrollIntoView({block:'center'});
  const text=lead.firstChild,range=document.createRange();
  return [8,12].map(offset=>{
   range.setStart(text,offset);range.setEnd(text,offset+1);
   const r=range.getBoundingClientRect();return {x:r.x+r.width*.25,y:r.y+r.height/2};
  });
 });
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...selection[0]});
 await page.cdp('Input.dispatchMouseEvent',{type:'mousePressed',...selection[0],button:'left',buttons:1,clickCount:1});
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...selection[1],button:'left',buttons:1});
 await page.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...selection[1],button:'left',clickCount:1});
 assert.ok((await page.evaluate(()=>getSelection().toString())).length>=3);
 s=await state();assert.equal(s.result,null);assert.equal(s.overlay,true);await cancel();
 record({id:'native-text-drag-selection',status:'PASS'});

 for(const key of ['Enter','Space']){
  await start();await move('#chapter-18 p');
  await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowUp');
  await replace(page,key);s=await done();
  assert.equal(s.selected,'chapter-18');assert.equal(s.result.append,false);
  assert.doesNotMatch(s.result.markdown,/第 1 章|第 36 章/);
  record({id:'arrows-and-neutral-'+key.toLowerCase()+'-replace',status:'PASS'});
 }

 await start();await move('#lead');s=await cancel();
 assert.match(s.error,/取消/);assert.equal(s.overlay,false);assert.equal(s.result,null);
 await click('#website-action');siteEvent(await state(),'website-action','click');
 record({id:'escape-removes-picker',status:'PASS'});

 await start();await move('#lead');
 await page.evaluate(()=>regionTest.shadow(document.querySelector('[data-opendesk-clip-root]')).querySelector('button').click());
 s=await state();assert.equal(s.result,null);assert.equal(s.error,null);
 await page.keyboard.press('Escape');await done();
 record({id:'untrusted-band-click-cannot-capture',status:'PASS'});

 await page.evaluate(()=>document.querySelector('#reply-a').setAttribute('aria-busy','true'));
 await start();s=await append('#lead');assert.equal(s.result.streaming,true);assert.equal(s.result.loadedOnly,true);
 await page.evaluate(()=>document.querySelector('#reply-a').removeAttribute('aria-busy'));
 record({id:'streaming-is-labelled-as-snapshot',status:'PASS'});

 assert.deepEqual(await page.evaluate(()=>regionTest.candidates('#private-input').ids),[]);
 record({id:'input-is-not-selectable',status:'PASS'});

 await start();await move('#lead');await page.evaluate(()=>history.pushState({},'', '?route-change=1'));
 s=await done();assert.match(s.error,/网页已变化/);assert.equal(s.selected,null);assert.equal(s.overlay,false);
 await page.evaluate(()=>history.replaceState({},'',location.pathname));
 record({id:'spa-route-cancels-before-extraction',status:'PASS'});

 for(const key of ['Enter','Space']){
  await start();await move('#lead');
  await page.evaluate(()=>{
   document.querySelector('#neutral').focus({preventScroll:true});
   // Change the route in Window capture before the picker handles the same key.
   window.addEventListener('keydown',()=>{
    history.pushState({},'', '?route-key=1');
   },{capture:true,once:true});
  });
  await page.keyboard.press(key);s=await done();
  assert.match(s.error,/网页已变化/);assert.equal(s.result,null);assert.equal(s.overlay,false);
  assert.equal(s.hash,'');
  await page.evaluate(()=>history.replaceState({},'',location.pathname));
  record({id:'stale-route-cancels-'+key.toLowerCase(),status:'PASS'});
 }

 await page.evaluate(()=>regionTest.start({timeoutMs:30}));s=await done();assert.match(s.error,/超时/);assert.equal(s.overlay,false);
 record({id:'timeout-cleans-overlay',status:'PASS'});

 await page.evaluate(()=>{
  const pre=document.createElement('pre'),code=document.createElement('code');code.className='language-js';
  code.id='large-code';code.textContent='\\'.repeat(140000);pre.append(code);document.querySelector('#reply-a').replaceChildren(pre);
 });
 await start();s=await append('#large-code');assert.equal(s.error,null);
 assert.equal(s.result.markdown,'```js\n'+'\\'.repeat(140000)+'\n```\n');
 record({id:'large-code-json-expansion',status:'PASS',markdownBytes:Buffer.byteLength(s.result.markdown),jsonBytes:Buffer.byteLength(JSON.stringify(s.result))});

 for(const length of [159999,160000,160001]){
  await page.evaluate(length=>{
   const p=document.createElement('p');p.id='boundary';
   p.textContent='中'.repeat(Math.floor((length-1)/3))+'x'.repeat((length-1)%3);
   document.querySelector('#reply-a').replaceChildren(p);
  },length);
  await start();s=await append('#boundary');
  if(length>160000){assert.match(s.error,/160,000/);assert.equal(s.result,null);}
  else{assert.equal(s.error,null);assert.equal(Buffer.byteLength(s.result.markdown),length);}
  assert.equal(s.overlay,false);
  record({id:'utf8-'+length,status:'PASS'});
 }
 await checkVirtualizedTurnPicking(page);
 record({id:'virtualized-turn-default-and-parent-boundary',status:'PASS'});
 return {level:'SOURCE_BROWSER_FIXTURE',browser:'ego-browser',checks};
}
