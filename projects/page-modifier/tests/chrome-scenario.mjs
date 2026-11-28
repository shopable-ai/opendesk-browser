import assert from 'node:assert/strict';
import {until} from './chrome-harness.mjs';

const raw = 'Apple Apple / Apple';
const ruleTitle = {first:'Local apple', second:'Chained product', regex:'Ticket capture'};
const ready = 'document.querySelector("#pm-add")?.disabled===false&&typeof OpenDeskTool?.request==="function"';
const frameText = selector => 'document.querySelector(' + JSON.stringify(selector) + ')?.textContent.trim()';
const expected = word => word+' '+word+' / '+word;

export async function exerciseRestartPersistence({run, fixture, record, restart}) {
  const id = row => row.driver.read(row.host, 'document.documentElement.dataset.documentToken');
  async function open({driver,panel},url) {
    const host = await driver.tab(url);
    await driver.activate(host);
    if (await driver.read(panel,'document.querySelector("#sidebar-tool-back")?.getClientRects().length'))
      await driver.click(panel,'#sidebar-tool-back');
    await driver.click(panel,'#tab-tools');
    await driver.click(panel,'#extension-center-list button[data-extension-key="app:page-modifier"]:is([data-extension-action="main"],[data-extension-action="primary"])');
    const side=await driver.sandbox(panel,ready);
    await until(()=>driver.read(side,'OpenDeskTool.request("currentPage.info",{}).then(info=>info.status==="available"&&info.url==='+JSON.stringify(url)+')'),'the native panel is connected to '+url);
    return {driver,host,side};
  }
  async function add({driver,side},name,hostname) {
    await driver.press(side,'#pm-add');
    await until(()=>driver.read(side,'!document.querySelector("#pm-editor").hidden'),'new editor');
    assert.deepEqual(await driver.read(side,'[document.querySelector("#pm-scope").value,document.querySelector("#pm-hostname").value]'),['hostname',hostname]);
    for (const [field,value] of [['name',name],['find','Apple'],['replace','OpenAI']])
      await driver.type(side,'#pm-'+field,value);
    await driver.press(side,'#pm-save');
    await until(()=>driver.read(side,'document.querySelector("#pm-editor").hidden'),'native settings save');
  }
  async function ruleNames({driver,side}) {
    const names=await until(()=>driver.read(side,'[...document.querySelectorAll("#pm-rules > li")].length===2&&[...document.querySelectorAll("#pm-rules > li")].map(r=>r.innerText)'),'two persisted rules');
    for(const name of ['Restart local rule','Restart companion rule']) assert(names.some(row=>row.includes(name)),name);
    return names;
  }
  const display=({driver,host},word)=>until(()=>driver.read(host,frameText('#original')+'==='+JSON.stringify(expected(word))),'fixture displays '+word);
  const first=await open(run,fixture.first);
  await display(first,'Apple');
  await add(first,'Restart local rule','127.0.0.1');
  await display(first,'OpenAI');
  const second=await open(run,fixture.second);
  await display(second,'Apple');
  await add(second,'Restart companion rule','localhost');
  await display(second,'OpenAI');
  const before={tokens:[await id(first),await id(second)],rules:await ruleNames(second)};
  assert(before.tokens.every(Boolean));
  await record('PERSISTENCE_BEFORE_RESTART', before);

  const next=await restart();
  const reopened=await open(next,fixture.first);
  await display(reopened,'OpenAI');
  const control=await open(next,fixture.second);
  await display(control,'OpenAI');
  const after={tokens:[await id(reopened),await id(control)],rules:await ruleNames(control)};
  assert(after.tokens.every((token,i)=>token&&token!==before.tokens[i]));
  assert.deepEqual(after.rules,before.rules);
  await record('AFTER_RESTART_RULES_AND_AUTOMATIC_REPLACEMENT',{...after,display:expected('OpenAI'),hosts:['127.0.0.1','localhost']});
}

export async function exercisePreservedRulesUpgrade({driver, panel, record, openTool, readRules, beforeRules, surviving, fresh, other, keyboardFixture}) {
  const warningText = '当前网页需要刷新后才能应用规则。请先保存网页中的编辑。';
  const token = row => driver.read(row, 'document.documentElement.dataset.documentToken');
  const attachToFixture = async (row, url) => {
    await driver.activate(row);
    await until(()=>driver.read(panel, 'chrome.tabs.query({active:true,currentWindow:true}).then(rows=>rows.length===1&&rows[0].url==='+JSON.stringify(url)+')'), 'native panel active fixture');
    const side = await openTool();
    await until(()=>driver.read(side, 'OpenDeskTool.request("currentPage.info",{}).then(info=>info.status==="available"&&info.url==='+JSON.stringify(url)+')'), 'public bridge identifies active fixture');
    return side;
  };
  let oldDocumentWarning = {status:'NOT_TESTED', reason:'The document from the predecessor receipt no longer survived'};
  if (surviving) {
    const {host, url, token:oldToken} = surviving;
    const observed = {url, documentToken:oldToken};
    try {
      const side = await attachToFixture(host,url);
      const warning = () => driver.read(side, '(()=>{const e=document.querySelector("#pm-page-warning");return e?.hidden?null:e?.textContent.trim()})()');
      observed.bridge = await driver.read(side, 'OpenDeskTool.request("page.request",{operation:"rules.status"}).then(result=>({result}),error=>({code:error.code,message:error.message}))');
      try { await until(async()=>await warning()===warningText, 'upgrade warning on old document', 5000); }
      catch { /* Preserve the bridge result and the actual warning below. */ }
      observed.ui = await warning();
      assert.equal(await token(host),oldToken,'Warning must be observed without reloading the old document');
      oldDocumentWarning = {...observed,status:observed.ui===warningText?'PASS':observed.bridge.code==='E_APP_PAGE_RELOAD_REQUIRED'?'FAIL':'NOT_TESTED'};
      if (observed.ui) await driver.screenshot(panel,'native-old-document-warning');
    } catch (error) {
      oldDocumentWarning = {...observed,status:'NOT_TESTED',reason:error.message};
    }
  }
  await record('OLD_DOCUMENT_WARNING_AFTER_REVIEWED_UPGRADE',oldDocumentWarning);

  const host = keyboardFixture ? await driver.tab(keyboardFixture.url) : await fresh();
  const alternate = await other();
  const observe = (row, baseline, capture = '#42 #61') => until(async()=>{
    const state = await driver.read(row,'('+function () {
      const text = selector => document.querySelector(selector)?.textContent.trim();
      return {url:location.href, token:document.documentElement.dataset.documentToken,
        display:text('#original'), capture:text('#regex')};
    }+')()');
    if (!state.token || state.display!==baseline || state.capture!==capture) throw Error(JSON.stringify(state));
    return state;
  }, 'stored chain and capture in '+baseline);
  const first = await observe(host,expected('OpenAI'));
  const second = await observe(alternate,raw);
  assert.notEqual(first.token,surviving?.token);
  assert.equal(new URL(first.url).hostname,'127.0.0.1');
  assert.equal(new URL(second.url).hostname,'localhost');
  await record('FINAL_FRESH_DOCUMENTS_USE_EXISTING_CHAIN_CAPTURE_AND_EXACT_HOSTNAME',{first,second});

  if (keyboardFixture) {
    await driver.activate(host);
    await exerciseKeyboardControls({driver,host,record,documentToken:first.token,fixture:keyboardFixture});
    await exercisePointerControls({driver,host,record,documentToken:first.token,fixture:keyboardFixture});
  } else {
  // Exercise both initially excluded controls and live role changes in the HTTP fixture.
  await driver.read(host,'('+function () {
    const wrapper=document.createElement('div');
    wrapper.id='fixture-role-controls';
    for (const role of ['gridcell','scrollbar','ordinary']) {
      const child=document.createElement('div');
      child.id='fixture-role-'+role;
      child.textContent='Apple';
      if (role!=='ordinary') child.setAttribute('role',role);
      wrapper.append(child);
    }
    document.body.append(wrapper);
  }+')()');
  const readControls = () => driver.read(host, '('+function () {
    return Object.fromEntries(['gridcell','scrollbar','ordinary'].map(role=>[role,document.getElementById('fixture-role-'+role).textContent]));
  }+')()');
  const waitControls = (gridcell, scrollbar, ordinary) => until(async()=>{
    const state=await readControls();
    assert.deepEqual(state,{gridcell,scrollbar,ordinary});
    return state;
  }, 'fixture role exclusion and ordinary replacement');
  const initial = await waitControls('Apple','Apple','OpenAI');
  await driver.read(host,'document.getElementById("fixture-role-ordinary").setAttribute("role","gridcell")');
  const restoredOnRoleChange = await waitControls('Apple','Apple','Apple');
  await driver.read(host,'document.getElementById("fixture-role-ordinary").removeAttribute("role")');
  const resumedOnRoleRemoval = await waitControls('Apple','Apple','OpenAI');
  assert.equal(await token(host),first.token);
  await record('FINAL_GRIDCELL_AND_SCROLLBAR_EXCLUDED_WITHOUT_REFRESH',{initial,restoredOnRoleChange,resumedOnRoleRemoval,documentToken:first.token});
  }

  const side = await attachToFixture(host,first.url);
  if (keyboardFixture) {
    const siteSwitch = '#pm-site-enabled';
    assert.equal(beforeRules.value.enabled,true);
    assert(!beforeRules.value.pausedHosts.includes('127.0.0.1'));
    const writable = checked => until(()=>driver.read(side, '(()=>{const e=document.querySelector("#pm-site-enabled");return !!e&&!e.disabled&&e.checked==='+checked+' && document.querySelector("#pm-host").textContent.includes("127.0.0.1")})()'), 'same-site pause switch ready');
    const readExpectedConfig = (expected, label) => until(async()=>{
      const state = await readRules(side);
      assert.deepEqual(state.value,expected);
      return state;
    },label);
    const collision = () => driver.read(host,frameText('#collision'));
    await writable(true);
    await readExpectedConfig(beforeRules.value,'predecessor rules ready in the sidebar');
    assert.equal(await collision(),'OpenAI');
    await driver.press(side,siteSwitch);
    const paused = await observe(host,raw,'ticket-42 ticket-61');
    assert.equal(paused.token,first.token);
    assert.equal(await collision(),'OpenAI','A site-authored OpenAI must not be reverse-replaced');
    await readExpectedConfig({...beforeRules.value,pausedHosts:[...beforeRules.value.pausedHosts,'127.0.0.1'].sort()},'site pause persisted without editing rules');
    await record('FINAL_SITE_PAUSE_RESTORES_WITHOUT_REFRESH',{...paused,collision:'OpenAI'});
    await writable(false);
    await driver.press(side,siteSwitch);
    const resumed = await observe(host,expected('OpenAI'));
    assert.equal(resumed.token,first.token);
    assert.equal(await collision(),'OpenAI');
    await readExpectedConfig(beforeRules.value,'site resume restores full predecessor config');
    await writable(true);
    await record('FINAL_SITE_RESUME_REAPPLIES_WITHOUT_REFRESH',{...resumed,collision:'OpenAI',configUnchanged:true});
  }
  const appUrl = new URL('/app.html?toolId=page-modifier&view=rules',panel.url).href;
  const oldPcTargets = new Set((await driver.targets()).filter(row=>row.url===appUrl).map(row=>row.targetId));
  const sideState = await readRules(side);
  assert.deepEqual(sideState.value,beforeRules.value);
  await driver.press(side,'#pm-open-page');
  const pcTarget = await until(async()=>(await driver.targets()).find(row=>row.type==='page'&&row.url===appUrl&&!oldPcTargets.has(row.targetId)), 'new PC manager opened by trusted sidebar action');
  const pcHost = await driver.attach(pcTarget);
  const pc = await driver.sandbox(pcHost, '!!document.querySelector("#pm-editor") && typeof OpenDeskTool?.request==="function"');
  await until(()=>driver.read(pc,'document.querySelectorAll("#pm-rules > li").length===3'), 'three preserved rules visible in PC manager');
  assert.deepEqual((await readRules(pc)).value,beforeRules.value);
  await driver.screenshot(pcHost,'native-final-pc-manager');
  await record('FINAL_SIDEBAR_AND_PC_PRESERVE_ALL_THREE_RULES',{url:pcHost.url,rules:sideState.value.rules.map(({id,name,order})=>({id,name,order})),configUnchanged:true});
  return {oldDocumentWarning};
}

async function exerciseKeyboardControls({driver,host,record,documentToken,fixture}) {
  const initial = '#initial-keyboard', dynamic = '#dynamic-keyboard';
  const readText = selector => driver.read(host,frameText(selector));
  const expectText = (selector, text) => until(async()=>{
    const observed=await readText(selector);
    assert.equal(observed,text,selector);
    return observed;
  },selector+' renders '+text);
  const setHandler = (name, value) => driver.read(host,'('+function (attribute, handler) {
    const control=document.getElementById('dynamic-keyboard');
    delete control.dataset.lastKey;
    if (handler) control.setAttribute(attribute,handler);
    else control.removeAttribute(attribute);
  }+')('+JSON.stringify(name)+','+JSON.stringify(value)+')');
  const trustedEnter = async (selector, type) => {
    assert.equal(await driver.read(host,'document.visibilityState'),'visible');
    await driver.focus(host,selector);
    const key = {key:'Enter',code:'Enter',windowsVirtualKeyCode:13};
    await driver.send('Input.dispatchKeyEvent',{...key,type:'keyDown',text:'\r',unmodifiedText:'\r'},host);
    await driver.send('Input.dispatchKeyEvent',{...key,type:'keyUp'},host);
    const proof=await until(()=>driver.read(host,'JSON.parse(document.querySelector('+JSON.stringify(selector)+').dataset.lastKey??"null")'), 'fixture observes native '+type);
    assert.deepEqual(proof,{type,key:'Enter',trusted:true,focused:true,text:'Apple'});
    return proof;
  };
  assert.equal(await readText(initial),'Apple','The parser-time keyboard control must be excluded on the first pass');
  await expectText(dynamic,'OpenAI');
  const initialHandler=await trustedEnter(initial,'keydown');
  const dynamicHandlers=[];
  for (const type of ['keydown','keypress','keyup']) {
    const attribute='on'+type, handler='recordEnter(event, this)';
    await setHandler(attribute,handler);
    const restored=await expectText(dynamic,'Apple');
    assert.equal(await driver.read(host,'document.getElementById("dynamic-keyboard").getAttribute('+JSON.stringify(attribute)+')'),handler);
    const event=await trustedEnter(dynamic,type);
    await setHandler(attribute,null);
    dynamicHandlers.push({attribute,restored,event,reapplied:await expectText(dynamic,'OpenAI')});
  }
  assert.equal(await readText(initial),'Apple');
  assert.equal(await driver.read(host,'document.documentElement.dataset.documentToken'),documentToken);
  await record('FINAL_EXPLICIT_KEYBOARD_CONTROLS_AND_TRUSTED_HANDLERS',{fixture,documentToken,initialHandler,dynamicHandlers});
}

async function exercisePointerControls({driver,host,record,documentToken,fixture}) {
  const expectText = (selector,text) => until(async()=>{
    const observed=await driver.read(host,frameText(selector));
    assert.equal(observed,text,selector);
    return observed;
  },selector+' renders '+text);
  const trustedInput = async (selector,type) => {
    if (type.startsWith('touch')) {
      const point=await driver.read(host,'('+function (query) {
        const e=document.querySelector(query);
        e.scrollIntoView({block:'nearest'});
        const r=e.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2;
        return e.contains(document.elementFromPoint(x,y))?{x,y}:null;
      }+')('+JSON.stringify(selector)+')');
      assert(point,'Touch input must hit the owned fixture element');
      await driver.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:1}]},host);
      await driver.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]},host);
    } else {
      await driver.click(host,selector);
    }
    const proof=await until(()=>driver.read(host,'JSON.parse(document.querySelector('+JSON.stringify(selector)+').dataset.lastPointer??"null")'), 'fixture observes native '+type);
    assert.deepEqual(proof,{type,trusted:true,targetWithinControl:true,pointerType:type.startsWith('pointer')?'mouse':null,text:'Apple'});
    return proof;
  };
  assert.equal(await driver.read(host,'document.visibilityState'),'visible');
  const initial=[];
  for (const [selector,type] of [['#initial-pointer','pointerdown'],['#initial-mouse','mousedown'],['#initial-touch','touchstart']]) {
    assert.equal(await driver.read(host,frameText(selector)),'Apple','Parser-time control must be excluded: '+selector);
    initial.push({selector,event:await trustedInput(selector,type)});
  }
  const selector='#dynamic-pointer', dynamic=[];
  await expectText(selector,'OpenAI');
  for (const type of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend']) {
    const attribute='on'+type, handler='recordPointer(event, this)';
    const installed=await driver.read(host,'('+function (name,body) {
      const e=document.getElementById('dynamic-pointer');
      delete e.dataset.lastPointer;
      e.setAttribute(name,body);
      return e.getAttribute(name);
    }+')('+JSON.stringify(attribute)+','+JSON.stringify(handler)+')');
    assert.equal(installed,handler);
    const restored=await expectText(selector,'Apple');
    const event=await trustedInput(selector,type);
    await driver.read(host,'document.getElementById("dynamic-pointer").removeAttribute('+JSON.stringify(attribute)+')');
    dynamic.push({attribute,restored,event,reapplied:await expectText(selector,'OpenAI')});
  }
  assert.equal(await driver.read(host,'document.documentElement.dataset.documentToken'),documentToken);
  await record('FINAL_EXPLICIT_POINTER_CONTROLS_AND_TRUSTED_HANDLERS',{fixture,documentToken,initial,dynamic});
}

export async function exercisePageModifier({run, fixture, record, restart, inherited, smoke=false, resumeDraft=false}) {
  let driver = run.driver, panel = run.panel;
  async function matched(row, selector, value) {
    return until(async()=>{
      const observed = await driver.read(row, frameText(selector));
      if (observed!==value) throw Error('expected '+JSON.stringify(value)+', observed '+JSON.stringify(observed));
      return {selector, value:observed};
    }, selector+' text');
  }
  const token = row => driver.read(row, 'document.documentElement.dataset.documentToken');
  const host = inherited?.host ?? await driver.tab(fixture.first);
  const other = inherited?.other ?? await driver.tab(fixture.second);
  if (!inherited) await matched(host, '#original', raw);
  await matched(other, '#original', raw);
  const documentToken = await token(host);
  assert(documentToken, 'Fixture document identity must be observable');
  const result = word => matched(host, '#original', expected(word));
  const otherResult = () => matched(other, '#original', raw);
  const selectHost = async () => {
    await driver.activate(host);
  };
  await selectHost();
  async function openApp() {
    if (await driver.read(panel, 'document.querySelector("#sidebar-tool-back")?.getClientRects().length')) {
      const attached = await driver.sandbox(panel, ready).catch(()=>null);
      if (attached) return attached;
      await driver.click(panel, '#sidebar-tool-back');
    }
    await driver.click(panel, '#tab-tools');
    await driver.click(panel, '#extension-center-list button[data-extension-key="app:page-modifier"]:is([data-extension-action="main"],[data-extension-action="primary"])');
    return driver.sandbox(panel, ready);
  }
  let side = run.initialSide ?? await openApp();
  async function assertHost(frame) {
    await until(()=>driver.read(frame, 'document.querySelector("#pm-host")?.textContent.includes("127.0.0.1")' +
      (resumeDraft ? '' : ' && !document.querySelector("#pm-site-enabled").disabled')), 'actual fixture hostname in product');
  }
  await assertHost(side);
  await driver.screenshot(panel, inherited ? 'native-side-panel-inherited' : 'native-side-panel-empty');

  async function add(frame, {name, find, replace, all=false, regex=false, localDefault=false, continueDraft=false}) {
    if (!continueDraft) await driver.press(frame, '#pm-add');
    await until(()=>driver.read(frame, '!document.querySelector("#pm-editor").hidden'), 'Add finished checking current page and opened the editor');
    if (localDefault) {
      assert.equal(await driver.read(frame, 'document.querySelector("#pm-scope").value'), 'hostname');
      assert.equal(await driver.read(frame, 'document.querySelector("#pm-hostname").value'), '127.0.0.1');
    }
    if (continueDraft) {
      assert.equal(await driver.read(frame, 'document.querySelector("#pm-name").value + document.querySelector("#pm-find").value + document.querySelector("#pm-replace").value'), '',
        'Only resume the untouched draft from the failed driver assertion');
    }
    if (smoke && localDefault) await record('FINAL_ADD_DEFAULT_HOST_AFTER_ASYNC_LOOKUP',{
      hostname:'127.0.0.1', scope:'hostname', resumedExistingDraft:continueDraft});
    await driver.type(frame, '#pm-name', name);
    const choiceContext = {parent:panel, activeUrl:await driver.read(host,'location.href')};
    if (regex) await driver.choose(frame, '#pm-match-type', 'regex', choiceContext);
    if (all) await driver.choose(frame, '#pm-scope', 'all', choiceContext);
    await driver.type(frame, '#pm-find', find);
    await driver.type(frame, '#pm-replace', replace);
  }
  async function save(frame) {
    await driver.press(frame, '#pm-save');
    await until(async () => {
      const state = await driver.read(frame, '('+function () {
        const get = id => document.getElementById('pm-'+id);
        return {closed:get('editor').hidden, disabled:get('save').disabled,
          errors:['form-error','read-error','action-error','conflict-message'].flatMap(id=>{
            const node=get(id);return node.getClientRects().length&&node.textContent ? [node.textContent] : [];
          }), fields:['name','find','replace','scope','hostname'].map(id=>get(id).value)};
      }+')()');
      if (state.closed) return state;
      throw Error(JSON.stringify(state));
    }, 'real settings save acknowledged');
  }
  const count = (frame, n) => until(()=>driver.read(frame,
    'document.querySelectorAll("#pm-rules > li").length==='+n), 'visible rule count '+n);
  const rowState = (frame, index) => driver.read(frame, 'document.querySelectorAll("#pm-rules > li")['+index+']?.innerText');
  async function ruleButton(frame, index, action) {
    const row = '#pm-rules > li:nth-child('+(index+1)+')';
    await driver.press(frame, row+' [data-action="'+action+'"]');
  }
  async function confirm(frame, hostSurface, label) {
    const surface = await until(async () => {
      const button = selector => 'document.querySelector('+JSON.stringify(selector)+')';
      const matchesLabel = selector => '(()=>{const b='+button(selector)+';return b?.getClientRects().length && b.textContent.trim()==='+JSON.stringify(label)+'})()';
      if (await driver.read(hostSurface,matchesLabel('#sidebar-tool-action-continue'))) return 'host';
      if (await driver.read(frame,matchesLabel('#pm-confirm[open] #pm-confirm-action'))) return 'sandbox';
    }, 'original confirmation for '+label);
    if (surface==='host') await driver.click(hostSurface, '#sidebar-tool-action-continue');
    else await driver.press(frame, '#pm-confirm-action');
  }
  const recordDisplay = async (id, word) => {
    const display=await result(word);
    assert.equal(await token(host), documentToken, id+' must not refresh the page');
    await record(id, {display:display.value, documentToken, unchangedOriginalCollision:(await matched(host,'#collision','OpenAI')).value});
  };

  if (inherited) {
    await count(side, inherited.regex ? 2 : 1);
    assert.match(await rowState(side,0), /Local apple/);
    await recordDisplay('UPGRADE_PRESERVES_RULE_AND_AUTOMATIC_REPLACEMENT', 'Google');
    if (inherited.regex) {
      assert.match(await rowState(side,1), /Ticket capture/);
      await matched(host,'#regex','#42 #61');
      await matched(other,'#regex','#42 #61');
      await record('UPGRADE_PRESERVES_BOTH_PREDECESSOR_TEST_RULES',{literal:'Local apple', regex:'Ticket capture', result:'#42 #61'});
      if (smoke) {
        await add(side,{name:ruleTitle.second,find:'Google',replace:'OpenAI',localDefault:true,continueDraft:resumeDraft});
        await save(side); await count(side,3);
        await recordDisplay('FINAL_SIDEBAR_ADD_AND_CHAIN', 'OpenAI');

        // This is the scenario website's own markup, not extension state or a
        // generated user input. The following click goes through native input.
        const setup = id => '('+function (id) {
          if (document.getElementById(id)) throw Error('Unexpected duplicate fixture');
          const node=document.createElement('div');
          node.id=id;
          node.textContent='Apple';
          document.body.append(node);
        }+')('+JSON.stringify(id)+')';
        await driver.read(host,setup('fixture-custom-onclick'));
        await matched(host,'#fixture-custom-onclick','OpenAI');
        await driver.read(host,'('+function () {
          document.querySelector('#fixture-custom-onclick').setAttribute('onclick',
            "this.dataset.fixtureClicked = event.isTrusted ? 'trusted' : 'synthetic'");
        }+')()');
        await matched(host,'#fixture-custom-onclick','Apple');
        await driver.click(host,'#fixture-custom-onclick');
        assert.equal(await driver.read(host,'document.querySelector("#fixture-custom-onclick").dataset.fixtureClicked'),'trusted');
        await record('FINAL_CUSTOM_ONCLICK_TEXT_AND_HANDLER_PRESERVED',{text:'Apple',clicked:'trusted'});

        await driver.press(side, '#pm-site-enabled');
        await recordDisplay('FINAL_SITE_PAUSE_RESTORES_WITHOUT_REFRESH','Apple');
        await matched(host,'#regex','ticket-42 ticket-61');
        await driver.press(side, '#pm-site-enabled');
        await recordDisplay('FINAL_SITE_RESUME_REAPPLIES_WITHOUT_REFRESH','OpenAI');
        await matched(host,'#regex','#42 #61');
        await driver.press(side,'#pm-open-page');
        const pcTarget = await until(async()=> (await driver.targets()).find(item=>item.type==='page'&&
          item.url==='chrome-extension://'+run.extensionId+'/app.html?toolId=page-modifier&view=rules'),'final PC management route from trusted keyboard');
        const pcHost=await driver.attach(pcTarget);
        const pc=await driver.sandbox(pcHost,ready);
        await count(pc,3);
        await driver.screenshot(pcHost,'native-final-pc-manager');
        await record('FINAL_PC_ROUTE_SEES_SIDEBAR_ADD',{url:pcHost.url,rules:3});
        await driver.send('Page.reload',{},host);
        const refreshedToken = await until(async()=>{
          const current = await token(host);
          return current && current!==documentToken && current;
        },'new fixture document after reload on the final package');
        await record('FINAL_FRESH_RELOAD_AUTOMATIC_REPLACEMENT',{
          previousDocumentToken:documentToken, documentToken:refreshedToken,
          display:(await result('OpenAI')).value, regex:(await matched(host,'#regex','#42 #61')).value,
          outsideHostname:(await otherResult()).value,
        });
        if (!restart) return;
        const next = await restart();
        ({driver,panel}=next);
        const reopened=await driver.tab(fixture.first);
        await matched(reopened,'#original',expected('OpenAI'));
        await matched(reopened,'#regex','#42 #61');
        await driver.activate(reopened);
        side=await openApp();
        await count(side,3);
        await assertHost(side);
        await record('AFTER_RESTART_RULES_AND_AUTOMATIC_REPLACEMENT',{rules:3,display:expected('OpenAI'),regex:'#42 #61'});
        return;
      }
      // Remove only the prior run's synthetic test rule via the real UI so
      // later assertions exercise creation and preview on the new package.
      await ruleButton(side,1,'delete');
      await confirm(side,panel,'删除规则');
      await count(side,1);
      await matched(host,'#regex','ticket-42 ticket-61');
      await record('PRIOR_FIXTURE_REGEX_DELETED_ON_FINAL_PACKAGE',{rule:'Ticket capture',result:'ticket-42 ticket-61'});
    }
  } else {
    await add(side, {name:ruleTitle.first, find:'Apple', replace:'Google', localDefault:true});
    await save(side); await count(side,1);
    await recordDisplay('SIDEBAR_ADD_CURRENT_HOST', 'Google');
    await otherResult();
  }
  await add(side, {name:ruleTitle.second, find:'Google', replace:'OpenAI', all:true});
  await save(side); await count(side,2);
  await recordDisplay('CHAINED_RULES_AUTO_REPLACE', 'OpenAI');
  await ruleButton(side,1,'up');
  await recordDisplay('MOVE_RULE_UP_RECOMPUTES', 'Google');
  await ruleButton(side,0,'down');
  await recordDisplay('MOVE_RULE_DOWN_RECOMPUTES', 'OpenAI');

  await driver.press(side, '#pm-open-page');
  const pcTarget = await until(async()=> (await driver.targets()).find(item=>item.type==='page'&&
    item.url.startsWith('chrome-extension://'+run.extensionId+'/')&&new URL(item.url).pathname.endsWith('/app.html')),
  'PC page opened by the sandbox SDK from trusted Enter');
  const pcHost = await driver.attach(pcTarget);
  assert.match(pcHost.url, /[?&]view=rules(?:[&#]|$)/);
  const pc = await driver.sandbox(pcHost, ready);
  await count(pc,2);
  await driver.screenshot(pcHost, 'native-pc-manager');
  await driver.type(pc, '#pm-search', ruleTitle.second);
  await count(pc,1);
  assert.match(await rowState(pc,0), /Chained product/);
  await driver.type(pc, '#pm-search', '');
  await count(pc,2);
  await record('PC_ROUTE_SEARCH_SAME_LIBRARY', {url:pcHost.url, matched:ruleTitle.second, total:2});

  await ruleButton(pc,1,'edit');
  await driver.type(pc, '#pm-replace','Canceled value');
  await driver.press(pc, '#pm-cancel');
  await confirm(pc, pcHost, '放弃草稿');
  await until(()=>driver.read(pc, 'document.querySelector("#pm-editor").hidden'), 'confirmed discard closes the editor');
  await result('OpenAI');
  await ruleButton(pc,1,'edit');
  assert.equal(await driver.read(pc, 'document.querySelector("#pm-replace").value'), 'OpenAI');
  await driver.type(pc, '#pm-replace','Final');
  await save(pc);
  await recordDisplay('PC_EDIT_SAVES_AND_UPDATES_PAGE', 'Final');
  await selectHost();
  await until(async()=> (await rowState(side,1))?.includes('Final'), 'already open Side Panel loads PC write');
  await record('CROSS_SURFACE_DATA_AFTER_EDIT', {sidebarRow:await rowState(side,1)});

  await ruleButton(side,1,'toggle');
  await recordDisplay('DISABLE_ONLY_SECOND_RULE', 'Google');
  await ruleButton(side,1,'toggle');
  await result('Final');
  await ruleButton(side,1,'delete');
  await confirm(side, panel, '删除规则');
  await count(side,1);
  await recordDisplay('DELETE_SECOND_RULE_RESTORE_PRIOR_OUTPUT', 'Google');

  await driver.click(host, '#append');
  await matched(host, '#stream li:last-child', 'Google stream item');
  await driver.click(host, '#append');
  await matched(host, '#stream li:nth-child(2)', 'Google stream item');
  await driver.click(host, '#spa');
  await matched(host, '#spa-result', 'Google in route');
  assert.equal(await driver.read(host,'location.pathname'), '/fixture/route');
  await driver.click(host, '#website-render');
  await matched(host, '#website-write', 'Site update: Google');
  assert.equal(await token(host),documentToken);
  const exclusions = await driver.read(host, '('+function () {
    const get=id=>document.getElementById(id);
    return [get('excluded-input').value,get('excluded-textarea').value,get('excluded-editable').textContent,
      get('excluded-button').textContent,get('attribute').title,get('fragment').textContent];
  }+')()');
  assert.deepEqual(exclusions, Array(6).fill('Apple'));
  await record('DYNAMIC_STREAM_SPA_WEBSITE_WRITES_AND_EXCLUSIONS', {documentToken, stream:2,
    route:'/fixture/route', websiteWrite:'Site update: Google', exclusions});

  await driver.press(side, '#pm-site-enabled');
  await recordDisplay('SITE_PAUSE_RESTORES_WITHOUT_REFRESH', 'Apple');
  await matched(host, '#website-write','Site update: Apple');
  await driver.press(side, '#pm-site-enabled');
  await result('Google');
  await driver.press(side, '#pm-global-enabled');
  await matched(host, '#spa-result', 'Apple in route');
  await matched(host, '#stream li:last-child', 'Apple stream item');
  await matched(host, '#website-write','Site update: Apple');
  await recordDisplay('GLOBAL_PAUSE_PRESERVES_LATEST_WEBSITE_WRITE', 'Apple');
  await driver.press(side, '#pm-global-enabled');
  await recordDisplay('GLOBAL_RESUME_REAPPLIES_WITHOUT_REFRESH', 'Google');

  await add(side, {name:ruleTitle.regex, find:'ticket-([0-9]{2})', replace:'#$1', regex:true, all:true});
  await driver.type(side, '#pm-example', 'ticket-42 ticket-61');
  await matched(side, '#pm-preview-result', '#42 #61');
  const previewCount = await driver.read(side, frameText('#pm-preview-count'));
  assert.match(previewCount, /2/);
  await save(side); await count(side,2);
  await matched(host,'#regex','#42 #61');
  await matched(other,'#regex','#42 #61');
  await otherResult();
  await record('REGEX_CAPTURE_AND_EXACT_HOSTNAME', {preview:'#42 #61', previewCount,
    firstHost:'127.0.0.1', secondHost:'localhost', firstLiteral:'Google', secondLiteral:'Apple'});

  await driver.closeTab(pcHost);
  await selectHost();
  const panelWindow = await driver.read(panel, 'chrome.windows.getCurrent().then(w=>w.id)');
  // Chrome UI lifecycle only (no app/extension storage change). Wait until the
  // native Side Panel context has closed before interacting with the website.
  await driver.read(run.catalog,'chrome.sidePanel.close({windowId:'+panelWindow+'})');
  await until(()=>driver.read(run.catalog,'chrome.runtime.getContexts({contextTypes:["SIDE_PANEL"]}).then(xs=>xs.length===0)'), 'Chrome native panel closed');
  await driver.click(host,'#append');
  await matched(host,'#stream li:nth-child(3)','Google stream item');
  await driver.send('Page.reload',{},host);
  await until(async()=>{const t=await token(host);return t&&t!==documentToken;}, 'fresh HTTP document after reload');
  await result('Google');
  await matched(host,'#regex','#42 #61');
  await record('PANEL_CLOSED_AND_FRESH_RELOAD', {nativePanelClosed:true, streamAppliedWhileClosed:true, documentToken:await token(host)});

  if (!restart) return;
  const next = await restart();
  ({driver,panel}=next);
  const reopened = await driver.tab(fixture.first);
  await matched(reopened,'#original',expected('Google'));
  await matched(reopened,'#regex','#42 #61');
  await driver.activate(reopened);
  side=await openApp();
  await count(side,2);
  await assertHost(side);
  await record('AFTER_RESTART_RULES_AND_AUTOMATIC_REPLACEMENT', {rules:2, display:expected('Google'), regex:'#42 #61'});
}
