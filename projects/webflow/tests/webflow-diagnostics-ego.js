// Start auto-trigger-ui-server.mjs --diagnostics, and provide EGO_TEST_SPACE
// and EGO_TEST_BASE above this script when piping it to ego-browser nodejs.
const page = (await taskSpace(EGO_TEST_SPACE)).page(typeof EGO_TEST_PAGE==='string'?EGO_TEST_PAGE:'p1');
const fs = await import('node:fs/promises');
const evidence = typeof EGO_TEST_EVIDENCE==='string'?EGO_TEST_EVIDENCE:null;
const screenshot = name => evidence? page.screenshot({path:evidence+'/'+name+'.png'}) : Promise.resolve();
const assert = (value,message) => {if(!value)throw Error(message);};
const entry = '#webflow-diagnostics-home';
const snapshotCounts = () => page.evaluate(()=>window.webflowDiagnosticFixture.counts());
const taskId = 'chatgpt.conversation.create';
const input = {protocol:'webflow.task.intent.v2',taskId,candidateId:'fixture-legal-v2',
 args:{prompt:'FIXTURE_PREVIEW_ONLY',send:false},returnMode:'none'};
const stageText = () => page.evaluate(()=>Array.from(document.querySelectorAll('[aria-label="执行阶段"] li'),node=>node.textContent.trim()));
const waitForText = (selector,text) => page.waitForFunction(({selector,text})=>
 document.querySelector(selector)?.textContent.includes(text),{selector,text},{timeout:5000});
const narrow = async width => {
 const geometry=await page.evaluate(()=>{
  const host=document.documentElement, dialog=document.getElementById('webflow-runtime-panel');
  const bounds=dialog.getBoundingClientRect();
  return {width:innerWidth,host:host.scrollWidth,dialog:dialog.scrollWidth,client:dialog.clientWidth,right:bounds.right};
 });
 assert(geometry.width===width&&geometry.host<=width&&geometry.right<=width&&geometry.dialog<=geometry.client,
  'horizontal overflow '+JSON.stringify(geometry));
 return geometry;
};

await page.cdp('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:1,mobile:false});
await page.goto(EGO_TEST_BASE);
await page.waitForSelector(entry,{state:'visible'});
await page.press(entry,'Enter');
await waitForText('#webflow-runtime-diagnostics','fixture-result-001');
await page.keyboard.press('Shift+Tab');
assert(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')==='关闭事件与诊断'),'Shift+Tab should reach Close');
await page.keyboard.press('Tab');
await page.keyboard.press('Tab');
assert(await page.evaluate(()=>document.activeElement.textContent==='刷新诊断'),'Tab should reach Refresh');
await page.focus('#webflow-diagnostics-heading');
await waitForText('[aria-label="当前状态与下一步"]','首个缺证 · 回调 · UNKNOWN');
assert(await page.evaluate(()=>document.querySelector('[aria-label="执行阶段"]').closest('details')?.open===false),
 'stage details should be collapsed by default');
const stages = await stageText();
const expectedStages=['来源发送见证','扩展发送','接收','解析','应用注册','匹配脚本','准入','授权','派发','B 执行','Result','回调','释放'];
assert(stages.length===expectedStages.length && stages.every((text,index)=>text.startsWith(expectedStages[index])),stages.join('\n'));
assert(stages[11].includes('UNKNOWN') && stages[12].includes('未观测'),'unknown and unobserved need distinct states');
assert(stages[5].includes(taskId)&&stages[5].includes('0.2.3'),'matching evidence must include the reviewed task and version');
assert(await page.evaluate(()=>{
 const text=document.querySelector('#webflow-runtime-diagnostics').textContent;
 return text.includes('fixture-request-001')&&text.includes('fixture-run-001')&&text.includes('fixture-result-001')&&
  !text.includes('FIXTURE_PRIVATE_')&&document.activeElement.id==='webflow-diagnostics-heading';
}),'scoped evidence, redaction or entry focus missing');

const filter='select:has(option[value="result"])';
await page.click('details:has([aria-label="执行阶段"]) > summary',{label:'Open evidence and receipt'});
await page.selectOption(filter,'result');
assert(await page.evaluate(()=>document.querySelectorAll('[aria-label="本次事件时间线"] li').length===1),
 'stage filter must select one event');
await page.evaluate(()=>window.webflowDiagnosticFixture.setFilteredOut(true));
await page.press('loc=role:button[name="刷新诊断"]','Enter');
await waitForText('#webflow-runtime-diagnostics','当前筛选没有事件');
await page.evaluate(()=>window.webflowDiagnosticFixture.setFilteredOut(false));
await page.selectOption(filter,'');
await page.press('loc=role:button[name="刷新诊断"]','Enter');
if(evidence){
 const pendingDownload=page.waitForEvent('download',{timeout:10000});
 await page.click('loc=role:button[name="下载回执"]',{label:'Download redacted Web Flow receipt'});
 const download=await pendingDownload;
 const filename=evidence+'/fixture-export.json';
 await download.saveAs(filename);
 const content=await fs.readFile(filename,'utf8');
 const value=JSON.parse(content);
 assert(value.requests[0].resultId==='fixture-result-001'&&!content.includes('FIXTURE_PRIVATE_'),'download was miscorrelated or unredacted');
}

assert(await page.evaluate(()=>!document.querySelector('#webflow-runtime-diagnostics textarea,[id^="webflow-sim"]')),
 'Diagnostics must remain an observed, read-only surface');
const narrow320=await narrow(320);
const json=JSON.stringify(input);
const fence=String.fromCharCode(96).repeat(3);
const reports=[];
async function check(text,stage,status,code){
 const result=await page.evaluate(value=>window.webflowDiagnosticFixture.simulate(value),text);
 const actual=result.stages.at(-1);
 assert(result.source==='simulation'&&actual.stage===stage&&actual.status===status&&actual.code===code,
  'unexpected simulation receipt '+JSON.stringify(result));
 assert(!JSON.stringify(result).includes('FIXTURE_PREVIEW_ONLY'),'simulation echoed body');
 reports.push(result);
}
await check(fence+'opendesk-task\n'+JSON.stringify({...input,args:{...input.args,prompt:'L'.repeat(1500)}})+'\n'+fence,'match','confirmed');
await check(json,'match','confirmed');
await check('{"protocol":','parse','rejected','E_BRIDGE_FORMAT');
await check(JSON.stringify({...input,taskId:'fixture.unknown'}),'match','rejected','E_TASK_NOT_INSTALLED');
await page.evaluate(()=>window.webflowDiagnosticFixture.setInstalled(false));
await check(json,'match','rejected','E_TASK_NOT_INSTALLED');
await page.evaluate(()=>{
 window.webflowDiagnosticFixture.setInstalled(true);
 window.webflowDiagnosticFixture.setAmbiguous(true);
});
await check(json,'match','rejected','E_WEBFLOW_TARGET_AMBIGUOUS');
await page.evaluate(()=>{
 window.webflowDiagnosticFixture.setAmbiguous(false);
 window.webflowDiagnosticFixture.setLookupUnavailable(true);
});
await check(json,'match','unknown','E_WEB_TASK_UNKNOWN');
const counts=await snapshotCounts();
assert(counts.previews===7&&['requests','runs','results','tabs','grants','sends'].every(key=>counts[key]===0),
 'isolated simulation produced a business side effect');
if(evidence)await fs.writeFile(evidence+'/fixture-simulation.json',JSON.stringify({reports,counts},null,2)+'\n');
await page.keyboard.press('Escape');
assert(await page.evaluate(()=>document.activeElement.id==='webflow-diagnostics-home'),'Escape must close and restore focus');
const readsBefore = (await snapshotCounts()).reads;
await page.press(entry,'Enter');
await waitForText('#webflow-runtime-diagnostics','fixture-result-001');
await page.press('button[aria-label="查询原请求 fixture-request-001"]','Enter');
await waitForText('#webflow-diagnostic-reconciliation-summary','fixture-result-001');
await page.cdp('Emulation.setDeviceMetricsOverride',{width:380,height:740,deviceScaleFactor:1,mobile:false});
const narrow380=await narrow(380);
await screenshot('fixture-result-380');
assert((await snapshotCounts()).reads>readsBefore,'reopening must query the same scoped request');
await page.press('loc=role:button[name="返回事件时间线"]','Enter');
await page.keyboard.press('Escape');
await page.press('#webflow-runtime-open','Enter');
await screenshot('fixture-original-drawer-380');
await page.keyboard.press('Escape');
assert(await page.evaluate(()=>document.activeElement.id==='webflow-runtime-open'),'return to original drawer entry');

await page.goto(EGO_TEST_BASE+'/?edition=standard');
await page.waitForSelector('#webflow-runtime-open',{state:'visible'});
await page.waitForSelector('loc=role:tab[name="概览"]',{state:'visible'});
const standardPage = await page.snapshot({scope:'full_page'});
assert(['概览','脚本','记录'].every(label=>standardPage.includes('text "'+label+'"')),'Standard must retain the three app pages');
await page.press('#webflow-runtime-open','Enter');
assert(await page.evaluate(()=>{
 return !document.querySelector('#webflow-diagnostics-home,#webflow-diagnostics-open')&&
  !!document.querySelector('#webflow-runtime-tab-scope');
}),'Standard must retain the app pages and original authorization without diagnostics');
console.log(JSON.stringify({narrow:[narrow320,narrow380],stages,counts,standard:true,reopened:true,download:Boolean(evidence)}));
