import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {promisify} from 'node:util';
import {r23NativeInput} from '../../../tests/framework/r23-native-consent.mjs';
import {connect, evaluate} from '../../../tests/framework/sidebar-native-session.mjs';
import {attachVerifiedSidePanel} from '../../../tests/framework/helpers/verified-side-panel-native.mjs';

export async function until(read, label, ms = 12000) {
  const deadline = Date.now() + ms;
  let lastError;
  do {
    try { const value = await read(); if (value) return value; }
    catch (error) { lastError = error; }
    await delay(125);
  } while (Date.now() < deadline);
  throw Error('Timed out: ' + label + (lastError ? ': ' + lastError.message : ''), {cause:lastError});
}

function locate(parts) {
  let root = document, node;
  for (const query of parts) {
    node = root.querySelector(query);
    root = node?.shadowRoot;
    if (!node) return null;
  }
  return node;
}
function expression(fn, ...args) {
  return '(' + fn.toString() + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')';
}
const query = selector => expression(locate, Array.isArray(selector) ? selector : [selector]);

const execute = promisify(execFile);
const uiLock = action => execute('/usr/bin/python3', [
  '/Users/shopme/.codex/skills/chatgpt-test-profiles/scripts/profiles.py', action,
], {timeout:5000});

export async function createChromeDriver(endpoint, evidence, receipt, {pid} = {}) {
  const fileChoosers = new Map();
  const client = await connect(endpoint, {onEvent:event=>{
    if (event.method==='Page.fileChooserOpened' && fileChoosers.has(event.sessionId)) {
      fileChoosers.get(event.sessionId).push(event.params);
    }
    if (event.method==='Log.entryAdded') {
      const {source, level, text} = event.params.entry;
      if (['error','warning'].includes(level)) {
        (receipt.browserDiagnostics ??= []).push({source, level, text, sessionId:event.sessionId});
      }
    }
  }});
  const send = (method, params, row) => client.send(method, params, row?.session);
  const read = (row, js) => evaluate(client, js, row.session);
  const targets = async () => (await send('Target.getTargets', {filter:[{}]})).targetInfos;
  const attach = async info => {
    const {sessionId:session} = await send('Target.attachToTarget', {targetId:info.targetId, flatten:true});
    return {...info, session};
  };
  const tab = async url => {
    const target = await send('Target.createTarget', {url});
    const info = (await send('Target.getTargetInfo', target)).targetInfo;
    return attach(info);
  };
  const activate = row => send('Target.activateTarget', {targetId:row.targetId});
  const closeTab = row => send('Target.closeTarget', {targetId:row.targetId});
  async function trackClick(row, selector) {
    // The observer only records event provenance. It never dispatches an event.
    const installed = await read(row, '(()=>{const e=' + query(selector) + ';if(!e)return false;'
      + 'const key=Symbol.for("pm-test-input");e[key]=null;'
      + 'e.addEventListener("click",event=>{e[key]={trusted:event.isTrusted,activation:navigator.userActivation.isActive};},'
      + '{capture:true,once:true});globalThis[key]=e;return true})()');
    assert.equal(installed, true, 'Missing click observer target: ' + selector);
  }
  async function verifiedClick(row, selector) {
    const proof = await until(() => read(row, '(()=>{const key=Symbol.for("pm-test-input");'
      + 'return globalThis[key]?.[key]??null})()'), 'trusted click ' + selector, 3500);
    assert.equal(proof.trusted, true, String(selector));
    assert.equal(proof.activation, true, String(selector));
    receipt.input.push({targetId:row.targetId, selector, ...proof});
  }
  async function click(row, selector) {
    const point = await until(() => read(row, '(()=>{const e=' + query(selector) + ';'
      + 'if(!e||e.disabled||e.getAttribute("aria-disabled")==="true"||!e.getClientRects().length)return null;'
      + 'e.scrollIntoView({block:"nearest",inline:"nearest"});const r=e.getBoundingClientRect();'
      + 'const x=r.x+r.width/2,y=r.y+r.height/2;const top=e.getRootNode().elementFromPoint(x,y);'
      + 'return e.contains(top)?{x,y}:null})()'), 'clickable ' + selector);
    await trackClick(row, selector);
    await send('Input.dispatchMouseEvent', {type:'mouseMoved', ...point}, row);
    for (const type of ['mousePressed','mouseReleased'])
      await send('Input.dispatchMouseEvent', {type, button:'left', clickCount:1, ...point}, row);
    await verifiedClick(row, selector);
  }
  async function focus(row, selector) {
    return until(() => read(row, '(()=>{const e=' + query(selector) + ';'
      + 'if(!e||e.disabled||!e.getClientRects().length)return null;e.focus();'
      + 'return e.getRootNode().activeElement===e?{type:e.type,tag:e.localName}:null})()'), 'focus ' + selector);
  }
  async function key(row, key, code, keyCode) {
    const value = {key, code, windowsVirtualKeyCode:keyCode};
    await send('Input.dispatchKeyEvent', {type:'keyDown', ...value}, row);
    await send('Input.dispatchKeyEvent', {type:'keyUp', ...value}, row);
  }
  async function press(row, selector) {
    // CDP pointer coordinates are relative to the parent for an opaque sandbox.
    // Use the accessible control's real keyboard activation, not element.click().
    const control = await focus(row, selector);
    await trackClick(row, selector);
    const space = ['checkbox','radio'].includes(control.type);
    await send('Input.dispatchKeyEvent', {type:'keyDown', key:space?' ':'Enter',
      code:space?'Space':'Enter', windowsVirtualKeyCode:space?32:13,
      text:space?' ':'\r', unmodifiedText:space?' ':'\r'}, row);
    await send('Input.dispatchKeyEvent', {type:'keyUp', key:space?' ':'Enter',
      code:space?'Space':'Enter', windowsVirtualKeyCode:space?32:13}, row);
    await verifiedClick(row, selector);
  }
  async function type(row, selector, value) {
    await focus(row, selector);
    assert.equal(await read(row, '(()=>{const e=' + query(selector) + ';'
      + 'if(typeof e.select!=="function")return false;e.select();return true})()'), true);
    if (value) await send('Input.insertText', {text:value}, row);
    else await key(row, 'Backspace', 'Backspace', 8);
    assert.equal(await read(row, query(selector) + '?.value'), value, selector);
  }
  async function choose(row, selector, value, {parent, activeUrl} = {}) {
    const choices = await read(row, 'Array.from(' + query(selector) + '.options, o=>({value:o.value,label:o.label,disabled:o.disabled}))');
    const index = choices.findIndex(option=>option.value===value && !option.disabled);
    assert(index >= 0, 'Unsupported select option ' + value);
    if (await read(row, query(selector) + '.value') === value) return;
    assert(await read(row, '(()=>{const e=' + query(selector) + ';globalThis.pmVerifiedChange=null;'
      +'e.addEventListener("change", event=>{globalThis.pmVerifiedChange={value:e.value,trusted:event.isTrusted}},'
      +'{capture:true,once:true});return true})()'));
    if (process.platform === 'darwin') {
      assert(Number.isSafeInteger(pid) && pid>0 && parent && activeUrl, 'Native select requires the verified CFT PID, panel, and fixture');
      await uiLock('ui-acquire');
      try {
        await r23NativeInput(pid,'--focus');
        const {stdout} = await execute('/usr/bin/osascript', ['-e',
          'tell application "System Events" to get unix id of first application process whose frontmost is true'], {timeout:5000});
        assert.equal(Number(stdout.trim()),pid,'Owned Chrome is foreground');
        const owner = await read(parent, 'chrome.tabs.query({active:true,lastFocusedWindow:true}).then(xs=>xs.map(t=>t.url))');
        assert.deepEqual(owner, [activeUrl], 'Exact controlled fixture tab owns the Side Panel');
        assert.equal((await send('Page.getFrameTree',{},parent)).frameTree.frame.id,row.parentFrameId);
        const outer = await read(parent, '(()=>{const a=[...document.querySelectorAll("iframe")].filter(f=>f.src==='
          +JSON.stringify(row.url)+'&&f.getClientRects().length);return a.length===1?a[0].getBoundingClientRect().toJSON():null})()');
        assert(outer,'Exactly one visible sandbox iframe is mounted');
        const inner = await read(row,'(()=>{const e='+query(selector)+';e.scrollIntoView({block:"nearest"});'
          +'const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;'
          +'return e.contains(document.elementFromPoint(x,y))?{x,y}:null})()');
        assert(inner && inner.x>0 && inner.x<outer.width && inner.y>0 && inner.y<outer.height);
        const point={x:outer.x+inner.x,y:outer.y+inner.y};
        await send('Input.dispatchMouseEvent',{type:'mouseMoved',...point},parent);
        for(const type of ['mousePressed','mouseReleased'])
          await send('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point},parent);
        const native = await r23NativeInput(pid,'--menu',choices[index].label);
        assert.equal(native.stdout.trim(),'NATIVE_SELECT_PID_AXPRESS');
        await verifySelection();
      } finally { await uiLock('ui-release'); }
      return;
    }
    await focus(row, selector);
    await key(row, 'Home', 'Home', 36);
    for (let i=0;i<index;i++) await key(row, 'ArrowDown', 'ArrowDown', 40);
    if (await read(row, query(selector) + '?.value') !== value)
      await key(row, 'Enter', 'Enter', 13);
    await verifySelection();
    async function verifySelection() {
      const proof = await until(async()=>{
        const change=await read(row,'globalThis.pmVerifiedChange');
        return change?.value===value && change;
      }, 'trusted selection '+selector+' = '+value);
      assert.equal(proof.trusted,true,selector);
      assert.equal(await read(row,query(selector)+'.value'),value);
      receipt.input.push({targetId:row.targetId,selector,...proof,action:'select'});
    }
  }
  async function screenshot(row, name) {
    const shot = await send('Page.captureScreenshot', {format:'png'}, row);
    await writeFile(join(evidence, name + '.png'), Buffer.from(shot.data, 'base64'));
  }
  async function openPanel(extensionId, catalog) {
    await activate(catalog);
    await click(catalog, '#catalog-open-dev-sidebar');
    const verified = await attachVerifiedSidePanel({client, extensionId, excludeTargetIds:[catalog.targetId],
      attachTarget:async targetId=>(await attach({targetId})).session,
      evaluate:(session, script)=>read({session}, script), until,
      onFailure:details=>{receipt.panelDiagnostic=details;}});
    receipt.panels.push({context:verified.context, target:verified.target, hostInstanceId:verified.identity.hostInstanceId});
    return {...verified.target, session:verified.session};
  }
  async function sandbox(parent, ready) {
    const rootFrame = (await send('Page.getFrameTree', {}, parent)).frameTree.frame.id;
    return until(async () => {
      for (const info of await targets()) {
        if (info.type!=='iframe'||info.parentFrameId!==rootFrame||!info.url.includes('/sidebar-tools/sandbox.html')) continue;
        const row = await attach(info);
        const isReady = await read(row, ready).catch(()=>false);
        if (isReady) {
          await send('Log.enable', {}, row);
          return row;
        }
        await send('Target.detachFromTarget', {sessionId:row.session}).catch(()=>{});
      }
      return null;
    }, 'real app sandbox attached to '+parent.url);
  }
  async function importFile(panel, file) {
    await click(panel, '#extension-center-more');
    await click(panel, '#extension-center-import');
    await send('Page.enable', {}, panel);
    const frameId = (await send('Page.getFrameTree', {}, panel)).frameTree.frame.id;
    const selector = '#sidebar-tool-file';
    const {node} = await send('DOM.getDocument', {depth:0}, panel).then(async ({root})=>{
      const {nodeId} = await send('DOM.querySelector', {nodeId:root.nodeId, selector}, panel);
      assert(nodeId, 'Original import file input required');
      return send('DOM.describeNode', {nodeId}, panel);
    });
    assert(!fileChoosers.has(panel.session), 'Only one file chooser may be armed per Side Panel');
    const opened = [];
    fileChoosers.set(panel.session, opened);
    try {
      await send('Page.setInterceptFileChooserDialog', {enabled:true}, panel);
      await click(panel, selector);
      const chooser = await until(()=>opened[0], 'Chrome opened the chooser from the trusted file input');
      assert.equal(chooser.mode, 'selectSingle');
      assert.equal(chooser.frameId, frameId);
      assert.equal(chooser.backendNodeId, node.backendNodeId);
      await send('DOM.setFileInputFiles', {backendNodeId:chooser.backendNodeId, files:[file]}, panel);
      receipt.input.push({targetId:panel.targetId, selector, action:'chrome-file-chooser', mode:chooser.mode});
    } finally {
      fileChoosers.delete(panel.session);
      await send('Page.setInterceptFileChooserDialog', {enabled:false}, panel);
    }
  }
  return {send, read, targets, attach, tab, activate, closeTab, click, press, focus,
    type, choose, screenshot, openPanel, sandbox, importFile, disconnect:()=>client.close()};
}
