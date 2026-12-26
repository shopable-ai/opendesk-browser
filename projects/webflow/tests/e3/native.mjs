import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {connect, evaluate} from '../../../../tests/framework/sidebar-native-session.mjs';
import {attachVerifiedSidePanel} from '../../../../tests/framework/helpers/verified-side-panel-native.mjs';
import {nativeSelectToolPackage, screenshot, until, visible} from '../../../../tests/native/dynamic-app-r14-helper.mjs';

export const canary = 'https://webflow-canary.invalid/';
export const draftUrl = 'https://chatgpt.com/';
export function localResponse({request, resourceType}, sourceUrl, armed) {
  if (resourceType !== 'Document' || request.method !== 'GET') return null;
  if (request.url === canary) return 'canary';
  if (armed && request.url === sourceUrl) return 'source';
  if (armed && request.url === draftUrl) return 'draft';
  return null;
}
export function renderSite(template, replies) {
  const token = '/* E3_REPLIES */ []';
  assert.equal(template.split(token).length, 2);
  const captured = replies.length === 1 && typeof replies[0] === 'string';
  const blocks = captured ? replies : replies.map(r => JSON.stringify(r));
  return template.replace('/* E3_MODERN */ false', String(captured))
    .replace(token, () => JSON.stringify(blocks).replaceAll('<', '\\u003c'));
}
const expr = (fn, ...args) => '(' + fn.toString() + ')(' + args.map(x => JSON.stringify(x)).join(',') + ')';

// Only use the K5 launcher's own browser. The offline lane calls guard().
// The live lane can substitute a single, randomly named source document only.
export async function nativeSession(endpoint, sourceUrl, replies, record, directory) {
  const template = await readFile(new URL('site.html', import.meta.url), 'utf8');
  const bodies = {canary: '<title>e3-local-canary</title>', source: renderSite(template, replies), draft: renderSite(template, [])};
  const network = {canary: 0, source: 0, draft: 0, probe: 0, blocked: 0, chatPosts: 0, failures: 0};
  let probeUrl;
  async function cleanProbe() {
    assert.ok(armed && !probeUrl && replies.length === 2);
    probeUrl = draftUrl + 'c/' + crypto.randomUUID();
    bodies.probe = renderSite(template, replies.slice(1));
    return {...await create(probeUrl), url: probeUrl};
  }
  const frames = new Map(), outputs = [], created = new Set();
  let armed = false, captureSession, sourceOnly = false;
  const client = await connect(endpoint, {onEvent({method, params, sessionId}) {
    if (method === 'Fetch.requestPaused') {
      const key = armed && probeUrl && params.request.url === probeUrl && params.request.method === 'GET' &&
        params.resourceType === 'Document' ? 'probe' : sourceOnly ?
          (params.request.url === sourceUrl && params.request.method === 'GET' && params.resourceType === 'Document' ? 'source' : null) :
          localResponse(params, sourceUrl, armed);
      network[key || 'blocked']++;
      if (params.request.method === 'POST' && params.request.url.startsWith(draftUrl)) network.chatPosts++;
      const {requestId} = params;
      const reply = key ? client.send('Fetch.fulfillRequest', {requestId, responseCode: 200,
        responseHeaders: [{name: 'content-type', value: 'text/html; charset=utf-8'}, {name: 'cache-control', value: 'no-store'}],
        body: Buffer.from(bodies[key]).toString('base64')}, sessionId)
        : client.send('Fetch.failRequest', {requestId, errorReason: 'BlockedByClient'}, sessionId);
      void reply.catch(() => network.failures++);
    }
    if (method === 'Runtime.executionContextCreated') {
      const {context} = params;
      frames.set(sessionId + ':' + context.id, {sessionId, id: context.id, origin: context.origin, ...context.auxData});
    }
    if (method === 'Runtime.executionContextDestroyed') frames.delete(sessionId + ':' + params.executionContextId);
    if (method === 'Runtime.executionContextsCleared') {
      for (const [key, frame] of frames) if (frame.sessionId === sessionId) frames.delete(key);
    }
    if (method === 'Runtime.consoleAPICalled' && sessionId === captureSession && params.type === 'info') {
      const value = params.args[0]?.value;
      if (typeof value === 'string' && value.includes('webflow.diagnostics.export.v1')) outputs.push(value);
    }
  }});
  const send = (method, params, session) => client.send(method, params, session);
  const all = async () => (await send('Target.getTargets', {filter: [{}]})).targetInfos;
  const attach = async targetId => (await send('Target.attachToTarget', {targetId, flatten: true})).sessionId;
  const read = (session, expression) => evaluate(client, expression, session);
  const call = (session, fn, ...args) => read(session, expr(fn, ...args));
  const shot = (session, name) => screenshot(client, session, directory + '/' + name + '.png');
  const show = (session, selector) => visible(client, session, selector);
  async function create(url) {
    const {targetId} = await send('Target.createTarget', {url});
    created.add(targetId);
    return {session: await attach(targetId), targetId};
  }
  async function simulateOnlySource() {
    assert.match(sourceUrl, /^https:\/\/chatgpt\.com\/c\/[a-f0-9-]{36}$/);
    assert.ok(!armed && !sourceOnly && replies.length === 1);
    sourceOnly = true;
    await send('Fetch.enable', {patterns: [{urlPattern: sourceUrl, resourceType: 'Document', requestStage: 'Request'}]});
  }
  async function guard() {
    assert.ok(!sourceOnly);
    await send('Fetch.enable', {patterns: ['http://*', 'https://*'].map(urlPattern => ({urlPattern, requestStage: 'Request'}))});
    const page = await create(canary);
    await until(() => read(page.session, 'document.title === "e3-local-canary"'), 'browser-wide offline canary', 8000);
    assert.equal(network.canary, 1);
    assert.equal(network.failures, 0);
    await send('Target.closeTarget', {targetId: page.targetId});
    created.delete(page.targetId);
    armed = true;
    await record('offline-canary', network);
  }
  async function point(session, selector) {
    return until(() => call(session, selector => {
      const el = document.querySelector(selector);
      if (!el || el.disabled || !el.getClientRects().length) return null;
      const hit = () => {
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        return el.contains(document.elementFromPoint(x, y)) ? {x, y} : null;
      };
      const visible = hit();
      if (visible) return visible;
      el.scrollIntoView({block: 'center', behavior: 'instant'});
      return hit();
    }, selector), 'actionable ' + selector, 8000);
  }
  async function hover(session, selector) {
    await send('Input.dispatchMouseEvent', {type: 'mouseMoved', ...await point(session, selector)}, session);
  }
  async function click(session, selector) {
    const p = await point(session, selector);
    for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', {type, ...p, button: 'left', clickCount: 1}, session);
    await record('click', {selector});
  }
  async function press(session, key) {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', {
      type, key, code: key, windowsVirtualKeyCode: {Tab: 9, Escape: 27, Enter: 13}[key],
      ...(key === 'Enter' && type === 'keyDown' ? {text: '\r', unmodifiedText: '\r'} : {})
    }, session);
  }
  async function panel(extensionId, catalog) {
    await click(catalog.session, '#catalog-open-dev-sidebar');
    const panel = await attachVerifiedSidePanel({client, extensionId, excludeTargetIds: [catalog.targetId],
      attachTarget: attach, evaluate: read, until, timeout: 12000});
    await send('Runtime.enable', {}, panel.session);
    captureSession = panel.session;
    await record('verified-side-panel', {documentId: panel.context.documentId, type: panel.context.contextType});
    return panel.session;
  }
  async function tools(session) {
    if (!await show(session, '#extension-center-more')) {
      if (await show(session, '#tab-tools')) await click(session, '#tab-tools');
      for (let i = 0; i < 2 && await show(session, '#sidebar-tool-back'); i++) await click(session, '#sidebar-tool-back');
    }
    await until(() => show(session, '#extension-center-more'), 'application center');
  }
  async function open(session, id) {
    await tools(session);
    await click(session, '[data-extension-key="app:' + id + '"][data-extension-action="main"]');
  }
  async function install(session, {file, tool, packageHash}) {
    await tools(session);
    await click(session, '#extension-center-more');
    await click(session, '#extension-center-import');
    await until(() => read(session, '!!document.querySelector("#sidebar-tool-file")'), 'file picker');
    await nativeSelectToolPackage(client, session, file);
    await until(() => show(session, '#sidebar-tool-install'), 'reviewed ' + tool.id);
    const review = await call(session, () => {
      const text = name => document.querySelector('#sidebar-tool-preview-' + name)?.textContent;
      return {title: text('title'), version: text('version'), description: text('description'), file: text('file')};
    });
    assert.equal(review.title, tool.title);
    assert.equal(review.version, 'v' + tool.version);
    assert.ok(review.file.includes(packageHash));
    for (const s of [tool.id, 'documentFact', 'chatgpt', 'https://chatgpt.com', 'request.reviewable.v1', 'counter.increment.v1'])
      assert.ok(review.description.includes(s), 'missing permission review for ' + s);
    await record('review-installation', review);
    await click(session, '#sidebar-tool-install');
    await until(async () => !await show(session, '#sidebar-tool-preview'), 'installer finished');
  }
  async function toggle(session, id, enable) {
    await tools(session);
    const row = '[data-extension-id="app:' + id + '"]';
    const active = () => call(session, s => document.querySelector(s)?.dataset.enablement, row);
    await until(async () => await active() === (enable ? 'disabled' : 'enabled'), 'original state ' + id);
    // Opening the panel can refresh the list and dismiss its transient menu.
    // Retry only opening the menu. A toggle is always issued exactly once.
    for (let attempt = 0; attempt < 3; attempt++) {
      await click(session, '#extension-center-search');
      await hover(session, row + ' [data-extension-action="main"]');
      await click(session, row + ' [data-extension-action="more"]');
      await new Promise(resolve => setTimeout(resolve, 320));
      if (await show(session, '[data-ec-context-action="toggle"]')) break;
      assert.equal(await active(), enable ? 'disabled' : 'enabled');
    }
    await click(session, '[data-ec-context-action="toggle"]');
    await until(async () => await active() === (enable ? 'enabled' : 'disabled'), 'enablement ' + id);
  }
  async function sandbox(session, id) {
    await open(session, id);
    return readSandbox(session, id, id => {
      if (location.pathname !== '/sidebar-tools/sandbox.html') return null;
      const root = document.querySelector('#' + id);
      const audit = root?.querySelector('#e3-report')?.textContent;
      return audit && {audit: JSON.parse(audit), count: Number(root.querySelector('#e3-count').textContent),
        state: root.querySelector('#e3-state').textContent};
    }, id);
  }
  async function readSandbox(session, id, inspect, ...args) {
    const frameId = await until(async () => {
      const {root} = await send('DOM.getDocument', {depth: 1}, session);
      const {nodeId} = await send('DOM.querySelector', {nodeId: root.nodeId, selector: '#sidebar-tool-frame iframe'}, session);
      return nodeId && (await send('DOM.describeNode', {nodeId}, session)).node.frameId;
    }, 'installed application iframe ' + id);
    const expression = expr(inspect, ...args);
    // A new iframe can change processes between about:blank and its sandbox document.
    return until(async () => {
      for (const t of (await all()).filter(t => t.type === 'iframe' && t.url.includes('/sidebar-tools/sandbox.html'))) {
        const child = await attach(t.targetId);
        const {frameTree} = await send('Page.getFrameTree', {}, child);
        try {
          if (frameTree.frame.id === frameId) {
            const result = await send('Runtime.evaluate', {expression, returnByValue: true}, child);
            if (result.result.value) return {id, frameId, ...result.result.value};
          }
        } finally { await send('Target.detachFromTarget', {sessionId: child}); }
      }
      const ctx = [...frames.values()].find(c => c.sessionId === session && c.frameId === frameId && c.isDefault);
      if (!ctx) return null;
      const result = await send('Runtime.evaluate', {expression, contextId: ctx.id, returnByValue: true}, session);
      return result.result.value && {id, frameId, ...result.result.value};
    }, 'sandbox DOM ' + id, 16000);
  }
  async function retry(targetId, extensionId, entry) {
    const isolated = await attach(targetId);
    try {
      await send('Runtime.enable', {}, isolated);
      const world = await until(() => [...frames.values()].find(f => f.sessionId === isolated && f.type === 'isolated' &&
        f.origin === 'chrome-extension://' + extensionId), 'original content context');
      const retry = {...entry, attemptKey: crypto.randomUUID()};
      assert.deepEqual(Object.keys(retry).filter(k => retry[k] !== entry[k]), ['attemptKey']);
      const expression = expr((id, url, message) => {
        const blocks = document.querySelectorAll('pre code, [data-code-block-source] code[data-language="opendesk-task"]');
        if (chrome.runtime.id !== id || location.href !== url || document.title !== 'Web Flow · 隔离表单' ||
            blocks.length !== 1 || blocks[0].textContent !== message.candidateText)
          throw Error('stale original document');
        return chrome.runtime.sendMessage(message);
      }, extensionId, sourceUrl, retry);
      const result = await send('Runtime.evaluate', {contextId: world.id, expression, awaitPromise: true, returnByValue: true}, isolated);
      assert.ok(!result.exceptionDetails && typeof result.result.value?.ok === 'boolean', 'retry transport');
      return {ok: result.result.value.ok, code: result.result.value.error?.code};
    } finally { await send('Target.detachFromTarget', {sessionId: isolated}); }
  }
  async function close() {
    armed = false;
    // Leave interception in force until the controlled browser terminates, even on assertion failure.
    const pages = (await all()).filter(t => t.type === 'page' && (created.has(t.targetId) || t.url.startsWith(draftUrl)));
    for (const {targetId} of pages) await send('Target.closeTarget', {targetId});
    await until(async () => !(await all()).some(t => t.type === 'page' && t.url.startsWith(draftUrl)), 'offline targets closed');
    await send('Fetch.disable');
  }
  return {send, all, attach, read, call, shot, show, create, cleanProbe, guard, click, hover, press, panel, tools, open,
    install, toggle, sandbox, readSandbox, retry, close, simulateOnlySource, disconnect: () => client.close(), network, outputs};
}
