import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {r23NativeInput} from '../../../tests/framework/r23-native-consent.mjs';
import {until} from './chrome-harness.mjs';

const execute = promisify(execFile);
const uiLock = action => execute('/usr/bin/python3', [join(homedir(),'.codex/skills/chatgpt-test-profiles/scripts/profiles.py'), action], {timeout:5000});
const nativeInput = fileURLToPath(new URL('../../../tests/framework/time-review-native-input.swift',import.meta.url));
const detail = ['extensions-manager','extensions-detail-view'];
const controls = [...detail,'extensions-runtime-host-permissions'];
const access = [...controls,'#newHostAccess'];
const dialog = [...controls,'extensions-runtime-hosts-dialog'];
const input = [...dialog,'cr-input#input','input#input'];
const original = 'Apple Apple / Apple', replaced = 'OpenAI OpenAI / OpenAI';

function element(parts) {
  let root=document, node;
  for (const selector of parts) {
    node=root?.querySelector(selector);
    root=node?.shadowRoot;
  }
  return node;
}
const deep = parts => '('+element.toString()+')('+JSON.stringify(parts)+')';

async function selectSpecificSites(driver, settings, pid, extensionId, url) {
  const read = js => driver.read(settings,js);
  const control = deep(access);
  const {value,options} = await read('(()=>{const e='+control+';return {value:e.value,options:[...e.options].map(o=>({value:o.value,label:o.label,disabled:o.disabled}))}})()');
  const current = options.findIndex(o=>o.value===value);
  const wanted = options[current-1];
  assert.equal(value,'ON_ALL_SITES','Expected fresh Chrome site access');
  assert(wanted?.value==='ON_SPECIFIC_SITES'&&!wanted.disabled,'Chrome menu must have the proven adjacent option');
  assert(Number.isSafeInteger(pid)&&pid>0,'Expected owned Chrome PID');
  const native = (...args) => execute('/usr/bin/swift',[nativeInput,String(pid),...args],{timeout:10000});
  async function verifyTarget(requireSelectFocus=false) {
    const {stdout} = await execute('/usr/bin/osascript',['-e',
      'tell application "System Events" to get unix id of first application process whose frontmost is true'],{timeout:5000});
    assert.equal(Number(stdout.trim()),pid,'Owned Chrome is foreground');
    const state = await read('(()=>{const e='+control+';return {url:location.href,id:'+deep(detail)
      +'?.data?.id,visible:!document.hidden,focus:document.hasFocus(),select:e?.getRootNode().activeElement===e}})()');
    assert.equal(state.url,url);
    assert.equal(state.id,extensionId);
    assert(state.visible&&(requireSelectFocus ? state.select : state.focus),'Chrome site access control lost focus');
  }

  await uiLock('ui-acquire');
  try {
    await driver.activate(settings);
    await r23NativeInput(pid,'--focus');
    await verifyTarget();
    await driver.focus(settings,access);
    const point = await read('(()=>{const e='+control+';e.scrollIntoView({block:"center"});'
      +'const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,root=e.getRootNode();'
      +'if(root.activeElement!==e||root.elementFromPoint(x,y)!==e)return null;'
      +'e.addEventListener("change",event=>{globalThis.pmSiteAccessChange={value:e.value,trusted:event.isTrusted}}, {once:true});'
      +'return {x,y}})()');
    assert(point,'Expected the focused and hit tested Chrome select');
    await driver.send('Input.dispatchMouseEvent',{type:'mouseMoved',...point},settings);
    for (const type of ['mousePressed','mouseReleased'])
      await driver.send('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point},settings);
    const {stdout} = await native('dump');
    const menu = JSON.parse(stdout).filter(row=>row.role==='AXMenuItem');
    const hasLabel = (row,label) => [row.title,row.value,row.description].includes(label);
    assert(menu.some(row=>row.focused&&hasLabel(row,options[current].label))&&menu.some(row=>hasLabel(row,wanted.label)),
      'Expected the owned Chrome access menu and its selected option');
    await verifyTarget(true);
    const up = await native('key','up');
    await verifyTarget(true);
    const enter = await native('key','return');
    const change = await until(()=>read('globalThis.pmSiteAccessChange??null'),'trusted Chrome site access change');
    assert.deepEqual(change,{value:wanted.value,trusted:true});
    assert.equal(await read(control+'.value'),wanted.value);
    return {pid,targetId:settings.targetId,before:value,change,nativeInput:[up.stdout.trim(),enter.stdout.trim()]};
  } finally {
    await uiLock('ui-release');
  }
}

const pageState = '({url:location.href,token:document.documentElement.dataset.documentToken,display:document.querySelector("#original")?.textContent.trim()})';

// Shared acceptance uses the same Side Panel actions for its two restart rules.
// Here the two rules are the only setup and no restart or extra grants are needed.
async function addFixtureRule({driver,panel}, site, name, display) {
  const host = await driver.tab(site.href);
  await display(host,site.href,original);
  await driver.activate(host);
  if (await driver.read(panel,'document.querySelector("#sidebar-tool-back")?.getClientRects().length'))
    await driver.click(panel,'#sidebar-tool-back');
  await driver.click(panel,'#tab-tools');
  await driver.click(panel,'#extension-center-list button[data-extension-key="app:page-modifier"]:is([data-extension-action="main"],[data-extension-action="primary"])');
  const side = await driver.sandbox(panel,'document.querySelector("#pm-add")?.disabled===false');
  await until(()=>driver.read(side,'OpenDeskTool.request("currentPage.info",{}).then(info=>info.status==="available"&&info.url==='+JSON.stringify(site.href)+')'),
    'native Side Panel bound to '+site.href);
  await driver.press(side,'#pm-add');
  await until(()=>driver.read(side,'!document.querySelector("#pm-editor").hidden'),'new rule editor');
  assert.deepEqual(await driver.read(side,'[document.querySelector("#pm-scope").value,document.querySelector("#pm-hostname").value]'),['hostname',site.hostname]);
  for (const [field,value] of [['name',name],['find','Apple'],['replace','OpenAI']])
    await driver.type(side,'#pm-'+field,value);
  await driver.press(side,'#pm-save');
  await until(()=>driver.read(side,'document.querySelector("#pm-editor").hidden'),'native rule save');
  await display(host,site.href,replaced);
}

export async function exerciseChromeSiteAccess({run,pid,fixture,record,observeNative,allowUserScripts,install}) {
  const {driver,extensionId} = run;
  const sites = [new URL(fixture.first),new URL(fixture.second)];
  assert.deepEqual(sites.map(site=>site.hostname),['127.0.0.1','localhost']);
  assert(sites[0].port&&sites.every(site=>site.protocol==='http:'&&site.port===sites[0].port&&site.href===site.origin+'/fixture'));
  const patterns = sites.map(site=>site.origin+'/*');
  const url = 'chrome://extensions/?id='+extensionId;
  const settings = await driver.tab(url);
  const read = js => driver.read(settings,js);
  const visible = selector => read('Boolean('+deep(selector)+'?.getClientRects().length)');
  const list = deep([...controls,'#hosts']);
  const hostRows = () => read('Array.from('+list+'?.children??[],(e,i)=>({index:i+1,pattern:e.innerText.trim()})).filter(row=>row.pattern.endsWith("/*"))');
  async function exactGrants(expected, scriptsAvailable) {
    return until(async()=>{
      const native = await observeNative();
      const origins = [...(native.permissions.origins??[])].sort();
      const mode = await read(deep(access)+'?.value');
      const sitesInUi = (await hostRows()).map(row=>row.pattern).sort();
      assert.deepEqual(origins,[...expected].sort(),'Exact Chrome host grants');
      assert.deepEqual(sitesInUi,origins,'Chrome UI must show exactly the retained sites');
      assert(['ON_SPECIFIC_SITES','ON_CLICK'].includes(mode),'Chrome must remain restricted');
      assert.equal(native.userScripts.available,scriptsAvailable);
      assert.equal(native.permissions.permissions.includes('userScripts'),true);
      return {mode,sitesInUi,...native};
    },'Chrome grants equal '+expected.join(', '));
  }
  const display = (tab,pageUrl,value,token) => until(async()=>{
    const state = await driver.read(tab,pageState);
    return state.url===pageUrl&&state.token&&state.display===value&&(!token||state.token===token)&&state;
  },pageUrl+' displays '+value,15000);
  const pageUrl = (site,phase) => site.href+'?site-access='+phase;

  try {
    await until(()=>read('location.href==='+JSON.stringify(url)+'&&'+deep(detail)+'?.data?.id==='+JSON.stringify(extensionId)
      +'&&Boolean('+deep(access)+'?.options.length)'), 'original Chrome extension site access controls');
    await record('CHROME_SITE_ACCESS_SPECIFIC_SITES_SELECTED',await selectSpecificSites(driver,settings,pid,extensionId,url));
    for (let i=0;i<sites.length;i++) {
      if (!await visible(input)) await driver.click(settings,[...controls,'#add-site-button']);
      await until(()=>visible(input),'Chrome exact site input');
      await driver.type(settings,input,sites[i].origin);
      const field = deep(input);
      assert(await read('(()=>{const e='+field+';return location.href==='+JSON.stringify(url)
        +'&&!document.hidden&&e?.getRootNode().activeElement===e&&e.value==='+JSON.stringify(sites[i].origin)+'})()'));
      await driver.click(settings,[...dialog,'cr-button#submit']);
      await until(async()=>!await visible(input),'Chrome committed '+sites[i].origin);
      await record('CHROME_EXACT_FIXTURE_SITE_ADDED',{pattern:patterns[i],state:await exactGrants(patterns.slice(0,i+1),false)});
    }

    await allowUserScripts();
    await record('CHROME_FIXTURE_GRANTS_BEFORE_INSTALL',await exactGrants(patterns,true));
    await install();
    await record('CHROME_FIXTURE_GRANTS_AFTER_INSTALL',await exactGrants(patterns,true));
    for (let i=0;i<sites.length;i++) await addFixtureRule(run,sites[i],i===0?'Site access A':'Site access B',display);

    const existingUrls = sites.map(site=>pageUrl(site,'before-removal'));
    const existing = await Promise.all(existingUrls.map(value=>driver.tab(value)));
    const before = await Promise.all(existing.map((tab,i)=>display(tab,existingUrls[i],replaced)));
    assert.notEqual(before[0].token,before[1].token);
    await record('CHROME_BOTH_GRANTED_FIXTURES_REPLACE',{before,grants:await exactGrants(patterns,true)});

    await driver.activate(settings);
    const entries = (await hostRows()).filter(row=>row.pattern===patterns[0]);
    assert.equal(entries.length,1,'Exactly one Chrome allowlist row for fixture A');
    await driver.click(settings,[...controls,'#hosts > li:nth-child('+entries[0].index+') cr-icon-button.remove-host']);
    await record('CHROME_ONLY_FIXTURE_A_GRANT_REMOVED',await exactGrants([patterns[1]],true));
    const retained = await driver.read(existing[1],pageState);
    assert.deepEqual(retained,before[1],'Existing fixture B stays replaced after A is revoked');

    await driver.activate(existing[0]);
    const restored = await display(existing[0],existingUrls[0],original,before[0].token);
    const freshUrls = sites.map(site=>pageUrl(site,'after-removal'));
    const fresh = await Promise.all(freshUrls.map(value=>driver.tab(value)));
    const freshStates = await Promise.all(fresh.map((tab,i)=>display(tab,freshUrls[i],i===0?original:replaced)));
    assert.equal(new Set([...before,...freshStates].map(state=>state.token)).size,4,'Fresh tabs must have their own fixture documents');
    // Observe beyond one Page Modifier poll plus its storage read deadline.
    const untilTime = Date.now()+4500;
    do {
      const [sameA,sameB,newA,newB] = await Promise.all([...existing,...fresh].map(tab=>driver.read(tab,pageState)));
      assert.deepEqual([sameA,sameB,newA,newB],[restored,retained,...freshStates]);
      await delay(125);
    } while (Date.now()<untilTime);
    await record('CHROME_SITE_ACCESS_WITHDRAWAL',{sameA:restored,sameB:retained,freshA:freshStates[0],freshB:freshStates[1],
      finalGrants:await exactGrants([patterns[1]],true)});
  } finally {
    await driver.closeTab(settings);
  }
}
