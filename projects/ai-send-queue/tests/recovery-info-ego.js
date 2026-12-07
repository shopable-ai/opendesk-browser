// Run with ego-browser nodejs and EGO_TEST_SPACE / EGO_EVIDENCE_DIR.
const task=await taskSpace(EGO_TEST_SPACE),page=task.page('p1');
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const read=()=>page.evaluate(()=>{
  const queue=document.querySelector('[data-fixture-ui$=".list"]').shadowRoot;
  const button=document.querySelector('[data-fixture-ui$=".button"]').shadowRoot;
  const panel=queue.querySelector('.sq-panel'),info=panel.querySelector('.sq-info-trigger');
  const editor=document.querySelector('.surface'),toast=document.__opendeskPageToastV1;
  const manual=toast?.copyDetails?.querySelector('textarea');
  const bounds=node=>{
    if(!node)return null;
    const {x,y,width,height}=node.getBoundingClientRect();return [x,y,width,height];
  };
  let lines=0;
  if(toast){const range=document.createRange();range.selectNodeContents(toast.text);lines=range.getClientRects().length;}
  return {info:!!bounds(info)?.[2],size:[bounds(panel),bounds(editor)],toast:bounds(toast?.host),
    message:toast?.text.textContent,lines,receipt:toast?.copyDetails?.querySelector('[role="status"]')?.textContent,
    extra:!!queue.querySelector('.sq-notice-section,[role="dialog"],textarea')||
      !!button.querySelector('.sq-notice-section,[role="dialog"],textarea')||
      panel.parentElement.children.length!==1,
    copy:!!toast?.actions?.querySelector('.copy'),close:!!toast?.closeButton.isConnected,
    confirm:!!toast?.copyDetails?.querySelector('.copy-confirm'),
    manual:manual?{readOnly:manual.readOnly,exact:manual.value===infoFixture.backup}:null,
    backupCopied:infoFixture.copied===infoFixture.backup,recovering:infoFixture.recovering(),
    rows:queueFixture.state().queue.length,sendClicks:queueFixture.state().sendClicks};
});
const target=(where,selector)=>page.evaluate(({where,selector})=>{
  const root=where==='toast'?document.__opendeskPageToastV1?.frame:
    document.querySelector('[data-fixture-ui$=".list"]').shadowRoot;
  const r=root?.querySelector(selector)?.getBoundingClientRect();
  return r?.width?[r.x+r.width/2,r.y+r.height/2]:null;
},{where,selector});
const click=async(where,selector)=>{
  const point=await target(where,selector);assert(point,'missing input '+selector);
  await page.mouse.click(...point,{label:selector});
};
const open=async()=>click('queue','.sq-info-trigger');
const viewport=async(width,height)=>{
  await page.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await page.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:width===320?'dark':'light'}]});
  await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:width===320,maxTouchPoints:1});
};
const metrics=state=>JSON.stringify(state.size);
function onlyNotification(before,after,width,height){
  const [x,y,w,h]=after.toast??[];
  assert(after.message==='草稿备份待核对'&&after.lines===1&&after.copy&&!after.close&&!after.confirm,
    'expected one short notification with the framework copy icon '+JSON.stringify(after));
  assert(!after.extra&&metrics(before)===metrics(after),'Info added a queue area or moved the input');
  assert(x>=0&&x+w<=width&&Math.abs(y+h-height+16)<=1,'toast is not at the bottom');
}
await viewport(700,860);
await page.cdp('Network.setCacheDisabled',{cacheDisabled:true});
await page.goto('http://127.0.0.1:62824/projects/ai-send-queue/tests/fixtures/long-text.html?info');
await page.waitForFunction(()=>window.fixtureReady===true);
await page.evaluate(()=>queueFixture.fit());
assert(!(await read()).info,'normal queue displays Info');
await page.evaluate(()=>infoFixture.addRow('请确认这份草稿'));
assert(!(await read()).info,'existing queue item displays Info without a warning');
await page.evaluate(()=>infoFixture.recover());
for(const width of [700,380,320]){
  await viewport(width,860);
  await page.evaluate(()=>queueFixture.fit());
  if(width===320){
    const aligned=await page.evaluate(()=>{
      const q=document.querySelector('[data-fixture-ui$=".list"]').shadowRoot;
      const a=q.querySelector('.sq-info-trigger').getBoundingClientRect(),b=q.querySelector('.sq-ops').getBoundingClientRect();
      return a.width>=44&&a.height>=44&&Math.abs(a.top+a.height/2-b.top-b.height/2)<=1;
    });
    assert(aligned,'Info and queue actions must align in one row');
  }
  const before=await read();await open();onlyNotification(before,await read(),width,860);
}
await viewport(320,680);
await page.goto(EGO_PREVIEW_URL);
await page.waitForFunction(()=>window.fixtureReady===true);
let before=await read();
assert(before.rows===0&&before.info&&!before.toast&&!before.extra,'preview did not start with an empty queue');
await page.evaluate(()=>document.querySelector('[data-fixture-ui$=".list"]').shadowRoot.querySelector('.sq-info-trigger').focus());
await page.keyboard.press('Enter');onlyNotification(before,await read(),320,680);
await page.screenshot({path:EGO_EVIDENCE_DIR+'/ai-send-queue-320.png'});
await click('toast','.copy');
let state=await read();
assert(state.manual?.exact&&state.manual.readOnly&&state.confirm&&state.recovering&&!state.extra,'manual recovery must stay in the shared toast');
await page.screenshot({path:EGO_EVIDENCE_DIR+'/ai-send-queue-320-manual.png'});
await page.evaluate(()=>infoFixture.changeRoute());state=await read();
assert(!state.toast&&!state.info&&state.recovering,'route change must hide the old backup');
await page.evaluate(()=>infoFixture.restoreRoute());
await open();await page.evaluate(()=>infoFixture.acceptClipboard());
await click('toast','.copy');state=await read();
assert(state.backupCopied&&!state.manual&&state.confirm&&state.recovering&&state.receipt==='已复制','copy should preserve the full text and keep the recovery gate');
await click('toast','.copy-confirm');state=await read();
assert(!state.recovering&&!state.info&&!state.extra&&state.message==='已核对草稿备份'&&state.sendClicks===0,'confirmation must release the lock without sending');
console.log('PASS: 700/380/320px, only bottom Toast, one-line prompt, full clipboard and manual text, route isolation, zero sends');
