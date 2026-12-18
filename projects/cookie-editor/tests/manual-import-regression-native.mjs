import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {capturePanel} from './page-import-native-media.mjs';

const frame = '#sidebar-tool-frame iframe';
const opener = '[aria-label="导入 Cookie"]';
const drawer = '#cookie-import-drawer[open]';
const source = '#cookie-import-source';
const picker = drawer + ' .cookie-import-file-picker';
const selected = drawer + ' .cookie-import-selected';
const overwrite = drawer + ' .cookie-import-overwrite input';
const confirm = drawer + ' .cookie-import-actions .od-button--primary';
const cancel = drawer + ' .cookie-import-actions .od-button--secondary';
const discard = drawer + ' .cookie-import-discard button:last-child';
const continueImport = drawer + ' .cookie-import-discard button:first-of-type';
const query = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
const contexts = new Map();
let onChooser;

// Forward the main driver's CDP onEvent stream here before opening a panel.
export const manualImportFixture = {
  onEvent({method, sessionId, params}) {
    if (method === 'Runtime.executionContextCreated') {
      if (!contexts.has(sessionId)) contexts.set(sessionId, new Map());
      contexts.get(sessionId).set(params.context.id, params.context);
    }
    if (method === 'Runtime.executionContextDestroyed') contexts.get(sessionId)?.delete(params.executionContextId);
    if (method === 'Runtime.executionContextsCleared') contexts.delete(sessionId);
    if (method === 'Target.detachedFromTarget') contexts.delete(params.sessionId);
    if (method === 'Page.fileChooserOpened') onChooser?.({sessionId, ...params});
  },
  async bindTool({getSide, client, sideRead, targets, attach, until}) {
    const panel = getSide();
    await client.send('Runtime.enable', {}, panel);
    const enabled = new Set([panel]);
    return until(async () => {
      const src = await sideRead(query(frame) + '?.src');
      if (!src) return false;
      const {root} = await client.send('DOM.getDocument', {depth: 0}, panel);
      const {nodeId} = await client.send('DOM.querySelector', {nodeId: root.nodeId, selector: frame}, panel);
      if (!nodeId) return false;
      const {node: {frameId}} = await client.send('DOM.describeNode', {nodeId}, panel);
      if (!frameId) return false;
      const sessions = [panel];
      for (const target of await targets()) {
        if (target.type !== 'iframe' || target.targetId !== frameId || target.url !== src) continue;
        const session = await attach(target.targetId);
        if (!enabled.has(session)) {
          await client.send('Runtime.enable', {}, session);
          enabled.add(session);
        }
        sessions.push(session);
      }
      for (const session of sessions) {
        for (const context of contexts.get(session)?.values() ?? []) {
          if (!context.auxData?.isDefault || context.auxData.frameId !== frameId) continue;
          const evaluate = async expression => {
            const {result, exceptionDetails} = await client.send('Runtime.evaluate', {
              expression, uniqueContextId: context.uniqueId, returnByValue: true, awaitPromise: true
            }, session);
            if (exceptionDetails) throw Error(JSON.stringify(exceptionDetails));
            return result.value;
          };
          if (!await evaluate('Boolean(document.querySelector(".cookie-editor-react"))').catch(() => false)) continue;
          const focused = selector => evaluate('document.activeElement===' + query(selector));
          const visible = selector => evaluate('Boolean(' + query(selector) + '?.getClientRects().length)');
          const click = async selector => {
            const point = await until(async () => {
              const inner = await evaluate('(() => {const n=' + query(selector) +
                ';if(!n?.getClientRects().length||n.matches(":disabled,[aria-disabled=true]"))return null;' +
                'n.scrollIntoView({block:"nearest",inline:"nearest"});const r=n.getBoundingClientRect();' +
                'const l=Math.max(r.left,0),t=Math.max(r.top,0),right=Math.min(r.right,innerWidth),bottom=Math.min(r.bottom,innerHeight);' +
                'if(right<=l||bottom<=t)return null;' +
                'for(const [u,v] of [[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75]]){' +
                'const x=l+(right-l)*u,y=t+(bottom-t)*v;if(n.contains(document.elementFromPoint(x,y)))return {x,y};}' +
                'return null;})()');
              if (!inner) return false;
              return sideRead('(() => {const f=' + query(frame) + ';if(!f)return null;' +
                'const r=f.getBoundingClientRect(),x=r.left+f.clientLeft+' + inner.x +
                ',y=r.top+f.clientTop+' + inner.y + ',hit=document.elementFromPoint(x,y);' +
                'return hit===f?{x,y}:null;})()');
            }, 'trusted Cookie Editor frame click ' + selector);
            for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
              await client.send('Input.dispatchMouseEvent', {type, ...point,
                button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1}, panel);
            }
          };
          return {panel, session, frameId, evaluate, focused, visible, click};
        }
      }
    }, 'React frame owned by the current native Cookie Editor panel');
  }
};

function cookie(name, value, domain, cookiePath, httpOnly = false) {
  return {name, value, domain, path: cookiePath, httpOnly, secure: false, session: true, sameSite: 'Lax', partitioned: false};
}

const byIdentity = (a, b) => a.name.localeCompare(b.name) || a.domain.localeCompare(b.domain) || a.path.localeCompare(b.path);

function attributes(rows) {
  return rows.map(({name, value, domain, path, httpOnly, secure, session, sameSite, partitionKey, partitionKeyOpaque, partitioned}) =>
      ({name, value, domain, path, httpOnly, secure, session, sameSite,
        partitioned: partitioned ?? Boolean(partitionKey || partitionKeyOpaque)}))
    .sort(byIdentity);
}

async function chooseFile({client, until}, tool, file) {
  const sessions = [...new Set([tool.panel, tool.session])];
  const enabled = [];
  let opened;
  onChooser = event => {
    if (event.frameId === tool.frameId && sessions.includes(event.sessionId) && event.backendNodeId) opened = event;
  };
  try {
    for (const session of sessions) {
      await client.send('Page.enable', {}, session);
      await client.send('Page.setInterceptFileChooserDialog', {enabled: true}, session);
      enabled.push(session);
    }
    await tool.click(picker);
    const chooser = await until(() => opened, 'native file chooser for the active Cookie Editor frame');
    assert.equal(chooser.mode, 'selectSingle');
    await client.send('DOM.setFileInputFiles', {files: [file], backendNodeId: chooser.backendNodeId}, chooser.sessionId);
    const filename = await until(() => tool.evaluate('(() => {const n=' + query(selected) +
      ';return n?.getClientRects().length&&n.innerText.includes(' + JSON.stringify(path.basename(file)) +
      ')?n.innerText:null;})()'), 'selected synthetic fixture filename');
    assert(await tool.evaluate('Boolean(document.activeElement?.closest(' + JSON.stringify(drawer) + '))'),
      'File selection keeps focus inside the original import drawer');
    return {filename, chooserMode: chooser.mode, nativeInputNode: true};
  } finally {
    onChooser = undefined;
    await Promise.all(enabled.map(session => client.send('Page.setInterceptFileChooserDialog', {enabled: false}, session)));
  }
}

async function checkRetiredPreferencePage(api) {
  const {stage, client, attach, read, until, nativePanels, noPreview, expected} = api;
  const url = 'http://127.0.0.1:43127/opendesk/cookie-preferences';
  const server = createServer((request, response) => {
    if (request.url !== '/opendesk/cookie-preferences') {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
    response.end('<!doctype html><meta charset="utf-8"><meta name="opendesk" content="v1">' +
      '<title>本站偏好 · 本机合成页面</title><main style="font:18px system-ui;margin:32px">' +
      '<h1>本站偏好</h1><p>主题：深色</p><p>显示密度：紧凑</p>' +
      '<script type="application/json" id="opendesk-site-preferences">' +
      '{"preferences":{"opendesk_demo_theme":"dark","opendesk_demo_density":"compact"}}' +
      '</script></main>');
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(43127, '127.0.0.1', resolve);
  });
  try {
    await stage('former site-preferences page exposes no Cookie Editor entry, receiver or writes', async () => {
      const before = await api.observeCookies();
      const knownPanels = new Set((await nativePanels()).map(panel => panel.documentId));
      const {targetId} = await client.send('Target.createTarget', {url, newWindow: true});
      try {
        await client.send('Target.activateTarget', {targetId});
        const session = await attach(targetId);
        await until(() => read(session, 'document.readyState === "complete" && location.href === ' + JSON.stringify(url)),
          'former site-preferences fixture');
        await noPreview(expected, async () => {
          assert.equal(await read(session, 'Boolean(' +
            query('meta[name="opendesk-extension-id"], [data-opendesk-site-preferences]') + ')'), false);
          assert(!(await nativePanels()).some(panel => !knownPanels.has(panel.documentId)), 'No native panel opened');
        });
        assert.deepEqual(await api.observeCookies(), before, 'Visiting the exact former fixture URL leaves the jar intact');
        const screenshot = await capturePanel({client, session, directory: process.env.OPENDESK_COOKIE_NATIVE_MEDIA,
          name: '01-former-preference-page'});
        return {url, receiverPublished: false, entryVisible: false, writes: 0, screenshot};
      } finally {
        await client.send('Target.closeTarget', {targetId});
      }
    });
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

export async function runCases(api) {
  const {stage, click, until, requestReview, review, notice, grant, capture, getPage, getSide,
    client, origin, expected, observeCookies, cookieReadback} = api;
  const base = new URL(origin);
  assert(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname), 'Synthetic loopback origin only');
  const names = new Set(expected.map(row => row.name));
  const snapshot = async () => (await observeCookies())
    .filter(row => [base.hostname, '.' + base.hostname].includes(row.domain) ||
      names.has(row.name) || row.name.startsWith('od_fixture_manual_'))
    .sort(byIdentity);
  const directory = await mkdtemp(path.join(tmpdir(), 'opendesk-manual-import-'));
  const extra = [];
  try {
    await checkRetiredPreferencePage(api);
    for (const method of ['file', 'paste']) {
      const isFile = method === 'file';
      await stage('P1-04 ' + method + ' import cancels without writes and honors ' +
        (isFile ? 'default overwrite' : 'unchecked overwrite'), async () => {
        await cookieReadback(expected);
        const before = await snapshot();
        const cookiePath = '/__od_fixture_manual_' + method;
        const original = cookie('od_fixture_manual_' + method + '_conflict', 'fictional-original-' + method, base.hostname, cookiePath, true);
        const incoming = {...original, value: 'fictional-incoming-' + method, httpOnly: false};
        const fresh = cookie('od_fixture_manual_' + method + '_new', 'fictional-new-' + method, base.hostname, cookiePath);
        assert(!before.some(row => row.name === original.name || row.name === fresh.name), 'Fresh identities for ' + method);
        const panel = await requestReview('/cancel');
        assert(await grant(), 'Cookie Editor is already authorized');
        await click(getSide(), '#sidebar-tool-action-cancel');
        await until(async () => !await review(), 'dismiss preliminary webpage review');
        assert.deepEqual(await snapshot(), before, 'Opening the manual surface does not change the jar');
        const retiredControls = await api.sideRead('({recovery: Boolean(' +
          query('#sidebar-cookie-site-preferences, #sidebar-cookie-site-preferences-recover') + '),' +
          'retiredLabels: /启用本站偏好预览|核对本站偏好|应用本站偏好/.test(document.body.innerText)})');
        assert.deepEqual(retiredControls, {recovery: false, retiredLabels: false});
        const {success} = await client.send('Network.setCookie', {
          name: original.name, value: original.value, path: cookiePath, httpOnly: true, sameSite: 'Lax',
          url: base.origin + cookiePath
        }, getPage());
        assert.equal(success, true, 'Seed the synthetic same-identity conflict through Chrome');
        const seeded = await snapshot();
        assert.deepEqual(attributes(seeded), attributes([...before, original]), 'Exact Chrome jar after fixture setup');
        assert.deepEqual(seeded.filter(row => row.name !== original.name), before, 'Seeding preserves every other native row');

        const tool = await manualImportFixture.bindTool(api);
        const payload = JSON.stringify([incoming, fresh].map(({partitioned, ...row}) =>
          ({...row, hostOnly: true, sameSite: 'lax'})));
        const file = path.join(directory, 'fictional-cookie-import.json');
        if (isFile) await writeFile(file, payload, {mode: 0o600});
        await tool.evaluate('(() => {const log=[];globalThis.__manualImportInput=log;' +
          'document.addEventListener("click",e=>{const n=e.target.closest("button");' +
          'const action=n?.getAttribute("aria-label")==="导入 Cookie"?"open":' +
          'n?.matches(' + JSON.stringify(picker) + ')?"file chooser":' +
          'n?.matches(' + JSON.stringify(confirm) + ')?"confirm":' +
          'n?.matches(' + JSON.stringify(cancel) + ')?"cancel":' +
          'n?.matches(' + JSON.stringify(discard) + ')?"discard":null;' +
          'if(action)log.push([action,e.isTrusted]);},true);' +
          'for(const type of ["change","input"])document.addEventListener(type,e=>{' +
          'if(type==="change"&&e.target.matches("input[type=file]"))log.push(["file selection",e.isTrusted]);' +
          'if(type==="input"&&e.target.matches(' + JSON.stringify(source) + '))log.push(["text input",e.isTrusted]);},true);})()');
        const captureDrawer = async name => {
          if (!process.env.OPENDESK_COOKIE_NATIVE_MEDIA) return null;
          await until(async () => !await notice('已取消，原内容仍保留'), 'preliminary review notice clears');
          return capture(name);
        };
        let drawerScreenshot = null;
        const prepare = async (captureDefault = false) => {
          await tool.click(opener);
          await until(async () => await tool.focused(source) && await tool.evaluate(query(drawer) +
            '?.getAnimations().every(animation=>animation.playState!=="running")'),
          'new import dialog focuses the text box and finishes its entrance animation');
          assert.equal(await tool.evaluate(query(overwrite) + '?.checked'), true, 'Overwrite defaults to on for each new box');
          if (captureDefault) drawerScreenshot = await captureDrawer('03-default-overwrite-checked');
          if (isFile) return chooseFile(api, tool, file);
          await tool.click(overwrite);
          await until(() => tool.evaluate(query(overwrite) + '?.checked===false'), 'overwrite checkbox turns off');
          await tool.click(source);
          assert(await tool.focused(source), 'CDP text goes to the actual focused textarea');
          await client.send('Input.insertText', {text: payload}, tool.panel);
          assert(await tool.focused(source), 'Paste preserves the textarea focus');
          assert(await tool.evaluate(query(source) + '?.value===' + JSON.stringify(payload)), 'Exact JSON input readback');
          return 'Focused textarea received exact synthetic JSON';
        };
        const stagedForCancel = await prepare(isFile);
        if (!isFile) drawerScreenshot = await captureDrawer('02-ordinary-import-drawer');
        const afterStagingForCancel = await snapshot();
        assert.deepEqual(afterStagingForCancel, seeded);
        await tool.click(cancel);
        await until(() => tool.visible(discard), 'discard confirmation in the active import dialog');
        assert.deepEqual(await snapshot(), seeded, 'Cancel prompt has no write effects');
        await tool.click(continueImport);
        await until(() => tool.focused(source), 'continuing the draft restores focus inside the import dialog');
        assert(await tool.evaluate(isFile ? 'Boolean(' + query(selected) + ')' :
          query(source) + '?.value===' + JSON.stringify(payload)), 'Continuing retains the same staged input');
        await tool.click(cancel);
        await tool.click(discard);
        await until(() => tool.focused(opener), 'discard restores focus to the import button');
        assert.equal(await tool.visible(drawer), false);
        const afterDiscard = await snapshot();
        assert.deepEqual(afterDiscard, seeded, 'Discard does not change any synthetic cookie');

        const stagedForConfirm = await prepare();
        const beforeConfirmation = await snapshot();
        assert.deepEqual(beforeConfirmation, seeded, 'Second selection still causes zero writes');
        assert.equal(await tool.evaluate('globalThis.__manualImportInput.filter(([action])=>action==="confirm").length'), 0);
        const receipt = isFile ? '已确认导入 2 条 Cookie。' : '已确认导入 1 条 Cookie，跳过 1 条。';
        await tool.click(confirm);
        await until(() => notice(receipt), 'native manual import receipt ' + receipt);
        const media = await capture('p1-04-' + method + '-receipt');
        await until(() => tool.focused(opener), 'successful import restores focus to the import button');
        assert.equal(await tool.visible(drawer), false);
        const input = await tool.evaluate('globalThis.__manualImportInput');
        const branchInput = isFile ? [['file chooser', true], ['file selection', true]] : [['text input', true]];
        assert.deepEqual(input, [['open', true], ...branchInput, ['cancel', true], ['cancel', true],
          ['discard', true], ['open', true], ...branchInput, ['confirm', true]]);
        const conflict = isFile ? incoming : original;
        const afterConfirmation = await snapshot();
        assert.deepEqual(attributes(afterConfirmation), attributes([...before, conflict, fresh]),
          'Exact native jar preserves all webpage cookies and reflects this overwrite choice');
        assert.deepEqual(afterConfirmation.filter(row => row.name !== conflict.name && row.name !== fresh.name), before,
          'Confirming preserves every other native row byte for byte in the Chrome readback');
        await cookieReadback(expected);
        extra.push(conflict, fresh);
        return {panel, retiredControls, stagedForCancel, stagedForConfirm, input, overwrite: isFile, receipt, drawerScreenshot, media,
          fixtureSetup: 'CDP Network.setCookie for one synthetic host-only conflict',
          cookieEvidence: {before, seeded, afterStagingForCancel, afterDiscard, beforeConfirmation, afterConfirmation}};
      });
    }
    return extra;
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
}
