import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {r23NativeInput} from '../../../tests/framework/r23-native-consent.mjs';

const execute = promisify(execFile);
const nativeInput = fileURLToPath(new URL('../../../tests/framework/time-review-native-input.swift', import.meta.url));
const detail = ['extensions-manager', 'extensions-detail-view'];
const controls = [...detail, 'extensions-runtime-host-permissions'];
const access = [...controls, '#newHostAccess'];
const dialog = [...controls, 'extensions-runtime-hosts-dialog'];
const field = [...dialog, 'cr-input#input', 'input#input'];
const specific = 'ON_SPECIFIC_SITES';
const all = 'ON_ALL_SITES';

function deep(selectors) {
  return JSON.stringify(selectors) + '.reduce((root, selector, index) =>' +
    '(index ? root?.shadowRoot : root)?.querySelector(selector), document)';
}

// Matches the Chrome WebUI controls used by page-modifier/tests/chrome-site-access.mjs.
// The integrated driver owns the foreground CFT and its synthetic profile.
export async function withChromeSiteAccess(api, id, evidence, run) {
  const {client, attach, until, snapPage, pid} = api;
  assert.match(id, /^[a-p]{32}$/, 'Site Access is scoped to the loaded extension');
  const url = 'chrome://extensions/?id=' + id;
  const {targetId} = await client.send('Target.createTarget', {url});
  const actions = evidence.actions = [];
  try {
    const session = await attach(targetId);
    const read = expression => api.read(session, expression);
    const state = () => read('(() => {const n=' + deep(access) + ';return {url:location.href,' +
      'id:' + deep(detail) + '?.data?.id,mode:n?.value,index:n?.selectedIndex,' +
      'options:Array.from(n?.options??[],o=>({value:o.value,label:o.label,disabled:o.disabled}))};})()');
    const initial = await until(async () => {
      const value = await state();
      return value.url === url && value.id === id && value.mode && value;
    }, 'owned extension Site Access controls');
    evidence.initial = initial;
    const visible = selectors => read('Boolean((' + deep(selectors) + ')?.getClientRects().length)');
    async function click(selectors) {
      const point = await until(() => read('(() => {const n=' + deep(selectors) + ';' +
        'if(!n?.getClientRects().length||n.disabled)return null;n.scrollIntoView({block:"nearest"});' +
        'const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;' +
        'return location.href===' + JSON.stringify(url) + '&&' + deep(detail) + '?.data?.id===' + JSON.stringify(id) +
        '&&n.contains(n.getRootNode().elementFromPoint(x,y))?{x,y}:null;})()'),
      'Chrome Site Access control ' + selectors.at(-1));
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
        await client.send('Input.dispatchMouseEvent', {type, ...point,
          button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1}, session);
      }
    }
    async function chooseMode(mode) {
      const before = await state();
      if (before.mode === mode) return;
      const index = before.options.findIndex(option => option.value === mode && !option.disabled);
      assert(index >= 0, 'Chrome Site Access offers ' + mode);
      assert(process.platform === 'darwin' && Number.isSafeInteger(pid) && pid > 0,
        'Native Site Access menu requires an owned macOS Chrome for Testing PID');
      await client.send('Target.activateTarget', {targetId});
      await r23NativeInput(pid, '--focus');
      assert(await read('location.href===' + JSON.stringify(url) + '&&document.hasFocus()&&!document.hidden'));
      assert(await read('(() => {const node=' + deep(access) + ';node.focus();globalThis.abHostAccessChange=null;' +
        'node.addEventListener("change",e=>globalThis.abHostAccessChange={value:node.value,trusted:e.isTrusted},{once:true});' +
        'return node.getRootNode().activeElement===node;})()'), 'Focused Chrome site access selector');
      await click(access);
      const hasLabel = (row, option) => [row.title, row.value, row.description].includes(option.label);
      await until(async () => {
        const {stdout} = await execute('/usr/bin/swift', [nativeInput, String(pid), 'dump'], {timeout: 10000});
        const menu = JSON.parse(stdout).filter(row => row.role === 'AXMenuItem');
        return menu.some(row => hasLabel(row, before.options[before.index])) &&
          menu.some(row => hasLabel(row, before.options[index]));
      }, 'native Chrome access menu owns both options', 6000);
      const key = async name => (await execute('/usr/bin/swift', [nativeInput, String(pid), 'key', name],
        {timeout: 10000})).stdout.trim();
      const receipt = {action: 'Chrome Site Access menu', from: before.mode, to: mode, pid, input: []};
      actions.push(receipt);
      for (let step = 0; step < Math.abs(index - before.index); step++) {
        receipt.input.push(await key(index < before.index ? 'up' : 'down'));
      }
      receipt.input.push(await key('return'));
      receipt.change = await until(() => read('globalThis.abHostAccessChange'), 'trusted Chrome Site Access change');
      assert.deepEqual(receipt.change, {value: mode, trusted: true});
      await until(async () => (await state()).mode === mode ||
        (mode === specific && await visible(field)), 'Chrome Site Access choice ' + mode);
    }
    async function allowSite(origin, label) {
      if (!await visible(field)) await click([...controls, '#add-site-button']);
      await click(field);
      assert(await read('(() => {const n=' + deep(field) + ';return n.getRootNode().activeElement===n&&n.value==="";})()'),
        'Chrome Site Access dialog has an empty focused site field');
      await client.send('Input.insertText', {text: origin}, session);
      assert.equal(await read('(' + deep(field) + ')?.value'), origin);
      const action = {action: 'Chrome Site Access add-site dialog', origin};
      actions.push(action);
      action.screenshot = await snapPage(session, label);
      await click([...dialog, 'cr-button#submit']);
      await until(async () => !await visible(field), 'Chrome accepted site ' + origin);
    }
    async function removeSite(pattern) {
      const indices = await read('Array.from((' + deep([...controls, '#hosts']) + ')?.children??[],' +
        '(row,index)=>row.innerText.trim()===' + JSON.stringify(pattern) + '?index+1:0).filter(Boolean)');
      assert.equal(indices.length, 1, 'Chrome exposes one exact site rule for ' + pattern);
      await click([...controls, '#hosts > li:nth-child(' + indices[0] + ') cr-icon-button.remove-host']);
      actions.push({action: 'Chrome Site Access removed site rule', pattern});
    }
    await client.send('Target.activateTarget', {targetId});
    return await run({initial, chooseMode, allowSite, removeSite, specific, all});
  } finally {
    try {
      await client.send('Target.closeTarget', {targetId});
    } finally {
      await client.send('Page.bringToFront', {}, api.getPage());
    }
  }
}
