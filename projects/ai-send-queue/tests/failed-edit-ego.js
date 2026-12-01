// Run with ego-browser nodejs; set EGO_TEST_SPACE, EGO_FIXTURE_URL and EGO_EVIDENCE_DIR.
const page=(await taskSpace(EGO_TEST_SPACE)).page('p1');
const fixtureUrl=new URL(EGO_FIXTURE_URL);
if(fixtureUrl.protocol!=='http:'||fixtureUrl.hostname!=='127.0.0.1'||
  !fixtureUrl.pathname.endsWith('/tests/fixtures/failed-edit.html'))throw Error('Expected a loopback fixture URL');
fixtureUrl.searchParams.set('run',crypto.randomUUID());
await page.cdp('Network.enable');
await page.cdp('Network.setCacheDisabled',{cacheDisabled:true});
const resize=width=>page.cdp('Emulation.setDeviceMetricsOverride',
  {width,height:700,deviceScaleFactor:1,mobile:false});
await resize(1000);
const scheme=value=>page.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value}]});
await scheme('light');
await page.goto(fixtureUrl.href);
await page.waitForFunction(()=>window.failedEditFixture||window.fixtureError,null,{timeout:8000});
const assert=(ok,why)=>{if(!ok)throw Error(why);};
assert(!await page.evaluate(()=>window.fixtureError),'Local fixture failed to mount');
const state=()=>page.evaluate(()=>failedEditFixture.read());
const composer='#prompt-textarea';
const crown='button.sq-send';
const edit='[data-action="edit"][data-id="q1"]';
const warning='[data-action="status"][data-id="q1"]';
const original='  合成消息🙂\n\n第二行 \\ 符号\n\n继续  ';
const existingDraft='这是另一份草稿。';
const captures={};
async function capture(name){
  captures[name]=await page.screenshot({path:EGO_EVIDENCE_DIR+'/'+name+'.png'});
}
const read=()=>page.evaluate(()=>{
  const toast=document.__opendeskPageToastV1;
  const manual=toast?.copyDetails?.querySelector('textarea[readonly]');
  const toastBounds=toast?.frame.getBoundingClientRect();
  const toastStyle=toast&&getComputedStyle(toast.frame);
  const textStyle=toast&&getComputedStyle(toast.text);
  const textBounds=toast?.text.getBoundingClientRect();
  const headingBounds=toast?.heading.getBoundingClientRect();
  const actionBounds=toast?.actions?.getBoundingClientRect();
  const composer=document.querySelector('#prompt-textarea');
  const composerBounds=composer.getBoundingClientRect();
  const headerText=document.createRange();
  headerText.selectNodeContents(document.querySelector('header'));
  const toc=document.querySelector('[data-opendesk-toc-root]');
  const clears=bounds=>toastBounds&&(toastBounds.bottom<=bounds.top||toastBounds.top>=bounds.bottom||
    toastBounds.right<=bounds.left||toastBounds.left>=bounds.right);
  const owners=Array.from(document.querySelectorAll('[data-opendesk-ui-owner]'),host=>host.shadowRoot).filter(Boolean);
  const editors=[document,...owners].flatMap(root=>[...root.querySelectorAll('[contenteditable="true"],textarea:not([readonly])')]);
  const warning=owners.map(root=>root.querySelector('.sq-unknown [data-action="status"]')).find(Boolean);
  const range=document.createRange();
  if(toast)range.selectNodeContents(toast.text);
  const warningBounds=warning?.getBoundingClientRect();
  const point=button=>{
    const bounds=button.getBoundingClientRect(),{x,y,width,height}=bounds,cx=x+width/2,cy=y+height/2;
    const style=getComputedStyle(button),paint=button.firstElementChild.getBoundingClientRect();
    const ring=parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset);
    const hits=(x,y)=>document.elementFromPoint(x,y)===toast.host&&
      button.contains(button.getRootNode().elementFromPoint(x,y));
    return {x:cx,y:cy,width,height,label:button.getAttribute('aria-label'),
      iconOnly:button.childElementCount===1&&button.firstElementChild.localName==='svg'&&!button.textContent.trim(),
      iconSize:[paint.width,paint.height],color:style.color,background:style.backgroundColor,
      borderless:['Top','Right','Bottom','Left'].every(edge=>style['border'+edge+'Width']==='0px'),tooltip:button.title,
      focusRing:button.matches(':focus-visible')&&style.outlineStyle==='solid'&&parseFloat(style.outlineWidth)>=2,
      ringInside:bounds.left-ring>=toastBounds.left&&bounds.right+ring<=toastBounds.right&&
        bounds.top-ring>=toastBounds.top&&bounds.bottom+ring<=toastBounds.bottom,
      hit:hits(cx,cy)&&hits(x+1,cy)&&hits(x+width-1,cy)&&hits(cx,y+1)&&hits(cx,y+height-1)};
  };
  return {onlyNativeEditor:editors.length===1&&editors[0]===composer,
    title:toast?.heading.textContent,reason:toast?.text.textContent,copy:toast?.actions&&point(toast.actions.querySelector('.copy')),
    close:toast?.actions&&point(toast.closeButton),receipt:toast?.copyDetails?.textContent,
    warningAnnouncement:toast?.notice.getAttribute('role')==='status'&&toast.variantLabel.textContent==='警告：',
    closedShadow:toast?.host.shadowRoot===null,
    border:toastStyle?.borderInlineStartWidth,accent:toastStyle?.borderInlineStartColor,
    top:toastBounds?.top,titleTop:headingBounds&&headingBounds.top-toastBounds.top,
    titleToBody:headingBounds&&textBounds.top-headingBounds.bottom,
    firstRow:toastStyle&&parseFloat(toastStyle.gridTemplateRows.split(' ')[0]),
    actionCenterOffset:actionBounds&&(actionBounds.top+actionBounds.bottom-headingBounds.top-headingBounds.bottom)/2,
    plain:toast&&!toast.actions&&!toast.closeButton.isConnected&&!toast.frame.hasAttribute('data-titled'),
    paper:toastStyle?.backgroundColor,ink:textStyle?.color,iconHidden:toast&&getComputedStyle(toast.icon).display==='none',
    fullWidth:toast&&Math.abs(textBounds.right-(toastBounds.right-parseFloat(toastStyle.paddingRight)-
      parseFloat(toastStyle.borderRightWidth)))<1&&textBounds.width>headingBounds.width&&textBounds.top>=headingBounds.bottom,
    fits:toastBounds&&toastBounds.left>=0&&toastBounds.right<=innerWidth,
    height:toastBounds?.height,width:toastBounds?.width,bodyWidth:textBounds?.width,viewport:innerWidth,
    lines:[...range.getClientRects()].filter(rect=>rect.width>0).length,coarse:matchMedia('(pointer:coarse)').matches,
    warningVisible:warningBounds?.width>0&&warningBounds.top>=0&&warningBounds.bottom<=innerHeight,
    headerClear:clears(headerText.getBoundingClientRect()),tocClear:!toc||clears(toc.getBoundingClientRect()),tocPresent:!!toc,
    composerClear:clears(composerBounds)&&
      document.elementFromPoint(composerBounds.x+composerBounds.width/2,
        composerBounds.y+composerBounds.height/2)===composer,
    manual:manual&&{value:manual.value,readOnly:manual.readOnly,selected:manual.selectionStart===0&&
      manual.selectionEnd===manual.value.length&&manual.getRootNode().activeElement===manual}};
});
const clickToast=(point,label)=>page.mouse.click(point.x,point.y,{label});
const readFrame=ui=>({viewport:ui.viewport,width:ui.width,height:ui.height,bodyWidth:ui.bodyWidth,lines:ui.lines,top:ui.top,
  titleTop:ui.titleTop,titleToBody:ui.titleToBody,firstRow:ui.firstRow,actionCenterOffset:ui.actionCenterOffset,
  copy:[ui.copy.width,ui.copy.height],close:[ui.close.width,ui.close.height],
  headerClear:ui.headerClear,tocClear:ui.tocClear,tocPresent:ui.tocPresent,composerClear:ui.composerClear});
const transparent='rgba(0, 0, 0, 0)';
const quietActions=ui=>[ui.copy,ui.close].every(button=>button.background===transparent&&button.borderless&&
  button.hit&&button.iconSize[0]===18&&button.iconSize[1]===18);
async function tabToCopy(){
  for(let i=0;i<18;i++){
    await page.keyboard.press('Tab');
    if((await read()).copy?.focusRing)return;
  }
  throw Error('Tab must reach the copy button with a visible focus ring');
}
async function tapToast({x,y}){
  await page.cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await page.cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
const fresh=await state();
assert(fresh.queue.items.length===0&&fresh.cache===null&&fresh.attempts.length===0&&fresh.composer==='',
  'Expected a fresh fixture with an empty queue and composer');
async function enqueuePaused(text,count){
  await page.focus(composer);
  await page.keyboard.insertText(text);
  assert((await state()).composer===text,'Synthetic draft changed during input');
  await page.keyboard.down('Shift');
  try{await page.click(crown,{label:'Queue the draft paused'});}
  finally{await page.keyboard.up('Shift');}
  await page.waitForFunction(count=>failedEditFixture.read().queue.items.length===count,count,{timeout:4000});
  const queued=await state();
  assert(queued.composer===''&&queued.queue.items.at(-1).text===text&&queued.queue.items.at(-1).state==='paused',
    'The crown must put the exact draft in the paused queue');
  await page.waitForFunction(checks=>failedEditFixture.read().checks>checks,queued.checks,{timeout:4000});
}
await enqueuePaused(original,1);
await enqueuePaused('另一条暂停中的合成消息',2);
await page.click('[data-action="resume"][data-id="q1"]',{label:'Resume the first queue row'});
await page.waitForFunction(()=>failedEditFixture.read().queue.items[0].state==='queued',null,{timeout:4000});
assert((await state()).attempts.length===0,'The native send must wait for the explicit send step');
await page.click(crown,{label:'Send the queued draft'});
await page.waitForFunction(()=>failedEditFixture.read().queue.inFlight?.phase==='await-confirm',null,{timeout:8000});
const attempted=await state();
assert(attempted.sendRequestedAt!==null&&attempted.attempts.length===1&&attempted.attempts[0].text===original&&
  attempted.composer===''&&attempted.userTurns===0,'Expected one native click with the original text and no inbound receipt');
await page.waitForFunction(()=>failedEditFixture.read().queue.phase==='unknown',null,{timeout:20000});
const baseline=await state();
const ackWaitMs=baseline.unknownAt-baseline.attempts[0].at;
assert(ackWaitMs>=14990&&baseline.cache.inFlight?.id==='q1'&&baseline.cache.items[0].state==='unknown'&&
  baseline.queue.reason==='用户消息数量与发送前记录不符；未能确认用户消息入站，禁止重复点击'&&
  baseline.attempts.length===1&&(await read()).warningVisible,'Expected a visible unknown row after the acknowledgement deadline');
async function assertRetained(at){
  const current=await state();
  assert(current.attempts.length===1&&current.userTurns===0&&current.queue.phase==='unknown'&&
    JSON.stringify(current.cache)===JSON.stringify(baseline.cache)&&(await read()).warningVisible,
    'Warning, queue record or send count changed '+at);
}
await page.click(warning,{label:'Open unknown send diagnosis'});
await page.mouse.move(24,200);
let ui=await read();
assert(ui.copy.hit&&ui.close.hit&&ui.copy.label==='复制提示内容'&&ui.close.label==='关闭提示',
  'Both shared Toast controls must be clickable above the simulated site header');
assert([ui.copy,ui.close].every(({label,tooltip,iconOnly})=>iconOnly&&label===tooltip)&&
  ui.copy.x+ui.copy.width/2<ui.close.x-ui.close.width/2,'Expected separate icon-only controls with accessible names and tooltips');
assert(ui.title==='发送结果未知'&&ui.reason===baseline.queue.reason+'。\n不会自动重试，请核对原对话。'&&
  ui.viewport===1000&&ui.fullWidth&&ui.lines===2&&ui.iconHidden&&ui.border==='4px'&&ui.accent==='rgb(161, 101, 19)'&&
  ui.warningAnnouncement&&ui.closedShadow&&
  ui.top===64&&ui.firstRow<=28&&ui.titleTop<=13&&ui.titleToBody<=8&&Math.abs(ui.actionCenterOffset)<1&&
  [ui.copy,ui.close].every(({width,height})=>width>=24&&height>=24)&&quietActions(ui)&&
  ui.fits&&ui.headerClear&&ui.tocClear&&ui.composerClear,
  'Expected distinct warning title, full-width reason and guidance, and usable controls');
const desktop=readFrame(ui);
await capture('desktop-unknown');
const diagnostic=ui.title+'\n'+ui.reason;
await page.mouse.move(ui.copy.x,ui.copy.y);
const hover=(await read()).copy.background;
assert(hover!==transparent,'The copy icon must show a hover state');
await page.mouse.down({button:'left'});
try{
  const pressed=(await read()).copy.background;
  assert(pressed!==transparent&&pressed!==hover,'The copy icon must show a distinct pressed state');
}finally{await page.mouse.up({button:'left'});}
assert((await state()).clipboard.at(-1)===diagnostic&&(await read()).receipt==='已复制',
  'Expected exact clipboard contents and a receipt');
await clickToast((await read()).close,'Close the warning toast');
assert(!(await read()).reason,'Close must dismiss the shared Toast');
await assertRetained('after manual close');

await page.mouse.move(24,200);
await page.focus(warning);
await page.keyboard.press('Enter');
assert((await read()).title==='发送结果未知','Keyboard activation must reopen the warning');
await tabToCopy();
assert((await read()).copy.ringInside,'The copy focus ring must fit inside the card');
await capture('keyboard-focus');
await page.keyboard.press('Tab');
ui=await read();
assert(ui.close.focusRing&&ui.close.ringInside,'Tab must reach the close button with a full visible focus ring');
await capture('keyboard-close-focus');
await page.keyboard.press('Shift+Tab');
assert((await read()).copy.focusRing,'Shift+Tab must return to the copy button');
await page.evaluate(()=>failedEditFixture.denyClipboard());
await page.keyboard.press('Space');
ui=await read();
assert(ui.manual?.value===diagnostic&&ui.manual.readOnly&&ui.manual.selected,'Manual copy must select the complete diagnostic');
await page.keyboard.press('Escape');
assert(!(await read()).reason,'Escape must close the focused shared Toast');
assert(await page.evaluate(()=>document.activeElement?.shadowRoot?.activeElement?.dataset.action==='status'),
  'Closing the Toast must restore focus to the warning');
await page.evaluate(()=>{
  navigator.clipboard.writeText=()=>new Promise((_resolve,reject)=>{window.rejectPendingCopy=reject;});
});
await page.click(warning,{label:'Open warning for pending copy'});
await clickToast((await read()).copy,'Start a pending clipboard copy');
assert(await page.evaluate(()=>typeof window.rejectPendingCopy==='function'),'Expected a pending clipboard request');
await page.click(warning,{label:'Replace warning during copy'});
await page.evaluate(()=>window.rejectPendingCopy(new DOMException('Test denial','NotAllowedError')));
assert(!(await read()).receipt,'A late copy failure must leave the replacement warning untouched');
await clickToast((await read()).close,'Close the replacement warning');

await page.evaluate(()=>{
  let openedAt;
  const watch=new MutationObserver(()=>{
    if(document.__opendeskPageToastV1){openedAt??=performance.now();return;}
    if(openedAt===undefined)return;
    window.warningDuration=performance.now()-openedAt;watch.disconnect();
  });
  watch.observe(document.body,{childList:true});
});
await page.click(warning,{label:'Open warning for expiry'});
await page.waitForFunction(()=>window.warningDuration!==undefined,null,{timeout:9500});
const warningDuration=await page.evaluate(()=>warningDuration);
assert(warningDuration>=7900&&warningDuration<8800,'Expected the warning to expire after about 8 seconds');
await assertRetained('after automatic expiry');
await capture('after-timeout');

await scheme('dark');
await page.click(warning,{label:'Open the dark mode warning'});
await page.mouse.move(24,200);
ui=await read();
assert(!ui.coarse&&quietActions(ui)&&ui.copy.color==='rgb(233, 238, 247)'&&ui.close.color===ui.copy.color&&
  ui.paper==='rgb(21, 28, 40)'&&ui.ink==='rgb(179, 193, 211)'&&ui.accent==='rgb(255, 208, 138)'&&ui.height===desktop.height&&
  ui.fits&&ui.fullWidth&&ui.headerClear&&ui.tocClear&&ui.composerClear,'Expected the compact desktop layout in the dark theme');
const dark=readFrame(ui);
await capture('desktop-dark');
await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
await page.evaluate(()=>{navigator.clipboard.writeText=async text=>{window.touchCopy=text;};});
ui=await read();
assert(ui.coarse&&quietActions(ui)&&[ui.copy,ui.close].every(({width,height})=>width>=44&&height>=44)&&
  ui.copy.x+ui.copy.width/2<ui.close.x-ui.close.width/2&&
  ui.fits&&ui.fullWidth&&ui.headerClear&&ui.tocClear&&ui.composerClear,'Expected dark theme contrast and reachable touch controls');
const touch=readFrame(ui);
await capture('desktop-dark-touch');
await tapToast(ui.copy);
assert(await page.evaluate(()=>window.touchCopy)===diagnostic,'Touch copy must retain the complete warning');
await tapToast((await read()).close);
assert(!(await read()).reason,'Touch close must dismiss the warning');
await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
await scheme('light');
await assertRetained('after touch copy and close');

await page.fill(composer,existingDraft);
await page.click(edit,{label:'Edit with native draft present'});
await page.waitForFunction(()=>document.__opendeskPageToastV1?.text.textContent.includes('请先处理发送框中的草稿'),null,{timeout:4000});
const short=await read();
assert(short.plain&&short.lines===1&&short.height<50,'A short notice without actions must stay compact');
await capture('plain-notice');
assert((await state()).composer===existingDraft&&short.onlyNativeEditor,
  'An existing native draft must be preserved without a second editor');
await page.fill(composer,'');
await page.click(edit,{label:'Edit original in native composer'});
await page.waitForFunction(()=>failedEditFixture.read().focused,null,{timeout:4000});
const recovered=await state();
assert(recovered.composer===original&&(await read()).onlyNativeEditor,'Native composer must receive the exact original');
await capture('recovered-composer');
await page.click(edit,{label:'Focus the recovered native draft'});
await page.waitForFunction(()=>failedEditFixture.read().focused,null,{timeout:4000});
assert((await state()).composer===original,'Repeated edit must not duplicate the native draft');
await page.keyboard.insertText('补充');
assert((await state()).composer.replace('补充','')===original&&(await read()).onlyNativeEditor,
  'Typing must edit the native composer without creating a second editor');
await page.fill(composer,'');
await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,1600)));
await assertRetained('after editing and waiting with an empty composer');
await page.reload();
await page.waitForFunction(()=>!!window.failedEditFixture,null,{timeout:8000});
await page.waitForFunction(()=>{
  const list=document.querySelector('[data-od-id$="send-queue.list"]')?.shadowRoot;
  return !!list?.querySelector('.sq-unknown[data-id-row="q1"]')&&
    !!list?.querySelector('.sq-paused[data-id-row="q2"]');
},null,{timeout:8000});
await page.waitForTimeout(2600); // Allow a normal idle/dispatch cycle if the restored lock regresses.
const restored=await state();
assert(JSON.stringify(restored.cache)===JSON.stringify(baseline.cache)&&restored.attempts.length===0,
  'Refresh changed the queue or released the lock');
await page.cdp('Emulation.clearDeviceMetricsOverride');
await page.cdp('Emulation.setEmulatedMedia',{features:[]});
console.log({status:'PASS',reason:baseline.queue.reason,ackWaitMs:Math.round(ackWaitMs),nativeClicks:1,
  userTurns:0,refreshClicks:restored.attempts.length,nativeComposerExact:true,occupiedDraftPreserved:true,
  originalRetainedAfterReload:true,clipboardExact:true,manualCopyExact:true,onlyNativeEditor:true,
  warningDurationMs:Math.round(warningDuration),keyboardCopyAndFocusRestored:true,bothActionsHaveVisibleFocus:true,
  plainNotice:{height:short.height,lines:short.lines},desktop,dark,touch,captures});
