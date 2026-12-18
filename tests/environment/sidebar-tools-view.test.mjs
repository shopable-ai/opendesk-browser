import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createTimeReviewPermissionControls} from '../../projects/time-review/trusted/host-controls.js';
import {parseHTML} from 'linkedom';
import * as React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createSidebarToolsView, patchToolField, setToolFieldAttribute, requestToolFieldEffect} from '../../src/ui/sidebar-tools-view.js';
import {createSidebarTools} from '../../src/ui/sidebar-tools.js';
import {SIDEBAR_TOOL_STORE} from '../../src/ui/sidebar-tools/package.js';
import {MARKET_PROVENANCE_STORE} from '../../src/ui/sidebar-tools/installation.js';
import {OFFICIAL_STAY_FOCUS_RELEASE_URL as OFFICIAL_FOCUS_LATEST_URL} from '../../src/sidebar-tools/official-catalog.js';
import {createDeveloperView} from '../../src/ui/develop-view.js';
import {createMyWorkbenchView} from '../../src/ui/my-workbench-view.js';

// Compile the real import graph; hand-replaced data: imports drift when shared
// controls acquire dependencies. Keep React/DOM identical to the test renderer.
const require=createRequire(import.meta.url);
let compiled;
try {
  compiled=await build({stdin:{contents:`
    export {ToolHost} from './src/ui/react/tabs/tool-host.tsx';
    export {SidebarAppShell} from './src/ui/react/app-shell.tsx';`,
    resolveDir:new URL('../../',import.meta.url).pathname},
    bundle:true,write:false,format:'esm',platform:'node',jsx:'transform',
    plugins:[{name:'tool-host-test-imports',setup(builder){
      builder.onResolve({filter:/^react(?:-dom)?(?:$|\/)/},({path})=>({
        path:pathToFileURL(require.resolve(path)).href,external:true}));
      builder.onLoad({filter:/\.css$/},async({path})=>({
        contents:'export default '+JSON.stringify(await readFile(path,'utf8')),loader:'js'}));
    }}]});
} finally {stop();}
const {ToolHost,SidebarAppShell}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const nextTick = () => new Promise(resolve => setImmediate(resolve));

test('transient tool feedback expires, replaces safely and leaves the live tool intact',async t=>{
  const {window,document}=parseHTML('<html><body><div id="mount"></div></body></html>');
  const prior={window:globalThis.window,document:globalThis.document,act:globalThis.IS_REACT_ACT_ENVIRONMENT};
  globalThis.window=window;globalThis.document=document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const {createRoot}=await import('react-dom/client');
  const root=createRoot(document.getElementById('mount')),view=createSidebarToolsView();
  t.after(async()=>{
    await React.act(async()=>root.unmount());view.dispose();
    globalThis.window=prior.window;globalThis.document=prior.document;globalThis.IS_REACT_ACT_ENVIRONMENT=prior.act;
  });
  t.mock.timers.enable({apis:['setTimeout']});
  await React.act(async()=>root.render(React.createElement(ToolHost,{view})));
  const frame=document.createElement('iframe');view.runtime.frameRoot.append(frame);
  const toast=()=>document.querySelector('.sidebar-tool-toast');
  await React.act(async()=>view.patch('sidebar-tool-status',{
    textContent:'仍需处理的错误',hidden:false,attributes:{'data-state':'error'}}));
  await React.act(async()=>view.showToast('已取消，原内容仍保留。'));
  assert.equal(toast().querySelector('[role="status"]').textContent,'已取消，原内容仍保留。');
  assert.equal(document.getElementById('sidebar-tool-status').textContent,'仍需处理的错误',
    'transient cancellation cannot erase an actionable error');
  const first=view.getSnapshot().toast.id;
  await React.act(async()=>t.mock.timers.tick(4000));
  await React.act(async()=>view.showToast('已取消卸载。'));
  await React.act(async()=>{view.dismissToast(first);t.mock.timers.tick(1000);});
  assert.equal(toast().querySelector('[role="status"]').textContent,'已取消卸载。');
  await React.act(async()=>t.mock.timers.tick(4000));
  assert.equal(toast(),null,'ordinary feedback disappears automatically');
  await React.act(async()=>view.showToast('取消'));
  await React.act(async()=>toast().querySelector('button').click());
  assert.equal(toast(),null,'the close control dismisses feedback immediately');
  // Crossing from the opaque tool iframe gives focusin a null relatedTarget.
  // Linkedom has no focus model, so supply only that browser boundary here.
  await React.act(async()=>view.patch('sidebar-tool-display',{hidden:false}));
  let focused=document.body;
  Object.defineProperty(document,'activeElement',{configurable:true,get:()=>focused});
  const back=document.getElementById('sidebar-tool-back');
  back.focus=()=>{focused=back;};
  await React.act(async()=>view.showToast('键盘取消'));
  const close=toast().querySelector('button');
  await React.act(async()=>{
    focused=close;
    close.dispatchEvent(new window.Event('focusin',{bubbles:true}));
  });
  await React.act(async()=>t.mock.timers.tick(6000));
  assert.ok(toast(),'focused feedback must not expire under the keyboard');
  await React.act(async()=>close.click());
  assert.equal(toast(),null);
  assert.equal(focused?.id,'sidebar-tool-back','closing from the iframe boundary returns focus to the live tool navigation');
  await React.act(async()=>view.showToast('切换前的提示'));
  await React.act(async()=>root.render(React.createElement(ToolHost,{view,active:false})));
  assert.equal(toast(),null);assert.equal(view.getSnapshot().toast,null);
  await React.act(async()=>root.render(React.createElement(ToolHost,{view})));
  assert.equal(toast(),null,'returning cannot revive old feedback');
  assert.equal(view.runtime.frameRoot.firstChild,frame,'feedback never remounts or replaces the tool');
});


test('install-success feedback disappears after five seconds even under hover and focus',async t=>{
  const {window,document}=parseHTML('<html><body><div id="mount"></div></body></html>');
  const prior={window:globalThis.window,document:globalThis.document,act:globalThis.IS_REACT_ACT_ENVIRONMENT};
  globalThis.window=window;globalThis.document=document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const {createRoot}=await import('react-dom/client');
  const root=createRoot(document.getElementById('mount')),view=createSidebarToolsView();
  t.after(async()=>{
    await React.act(async()=>root.unmount());view.dispose();
    globalThis.window=prior.window;globalThis.document=prior.document;globalThis.IS_REACT_ACT_ENVIRONMENT=prior.act;
  });
  t.mock.timers.enable({apis:['setTimeout','Date']});
  await React.act(async()=>root.render(React.createElement(ToolHost,{view})));
  await React.act(async()=>view.patch('sidebar-tool-display',{hidden:false}));
  let focused=document.body;
  Object.defineProperty(document,'activeElement',{configurable:true,get:()=>focused});
  const back=document.getElementById('sidebar-tool-back');
  back.focus=()=>{focused=back;};
  await React.act(async()=>view.showToast('已安装「快速笔记」',{
    type:'success',position:'bottom-center',timeout:5000,pauseOnInteraction:false}));
  const toast=document.querySelector('.sidebar-tool-toast'),close=toast.querySelector('button');
  assert.equal(view.getSnapshot().toast.pauseOnInteraction,false);
  await React.act(async()=>{
    toast.dispatchEvent(new window.Event('mouseover',{bubbles:true}));
    focused=close;
    close.dispatchEvent(new window.Event('focusin',{bubbles:true}));
  });
  await React.act(async()=>t.mock.timers.tick(4999));
  assert.ok(document.querySelector('.sidebar-tool-toast'),'success is visible until its deadline');
  await React.act(async()=>t.mock.timers.tick(1));
  assert.equal(document.querySelector('.sidebar-tool-toast'),null,
    'hover or focus must not leave installation success visible indefinitely');
  assert.equal(focused?.id,'sidebar-tool-back',
    'automatic dismissal restores keyboard focus instead of dropping it');
});

test('one workbench notification viewport stays outside hidden Tabs and scrolling content',async t=>{
  const {window,document}=parseHTML('<html><body><div id="mount"></div></body></html>');
  const prior={window:globalThis.window,document:globalThis.document,act:globalThis.IS_REACT_ACT_ENVIRONMENT};
  globalThis.window=window;globalThis.document=document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const {createRoot}=await import('react-dom/client');
  const root=createRoot(document.getElementById('mount')),view=createSidebarToolsView();
  const developerView=createDeveloperView(),myView=createMyWorkbenchView();
  t.after(async()=>{
    await React.act(async()=>root.unmount());view.dispose();developerView.dispose();
    globalThis.window=prior.window;globalThis.document=prior.document;globalThis.IS_REACT_ACT_ENVIRONMENT=prior.act;
  });
  for(const activeTab of ['tools','tasks','workflow','develop','cloud']){
    await React.act(async()=>{
      root.render(React.createElement(SidebarAppShell,{activeTab,toolView:view,developerView,myView}));
      view.showToast('已完成 '+activeTab,{type:'success'});
    });
    const toast=document.querySelector('.sidebar-tool-toast');
    assert.ok(toast,activeTab+' feedback remains visible while ToolHost is hidden');
    assert.equal(toast.closest('#workspace-content,[hidden],[inert]'),null,
      'feedback is portalled outside Tab scroll/clipping/visibility ancestors');
    assert.equal(document.querySelectorAll('.sidebar-tool-toast-stack').length,1,'no duplicate ToolHost viewport');
    assert.match(toast.textContent,new RegExp('已完成 '+activeTab));
    await React.act(async()=>view.dismissToast(view.getSnapshot().toast.id));
  }
});

test('modal reviews pause both existing and late success receipts until they can be read',async t=>{
  const {window,document}=parseHTML('<html><body><div id="mount"></div></body></html>');
  const prior={window:globalThis.window,document:globalThis.document,act:globalThis.IS_REACT_ACT_ENVIRONMENT};
  globalThis.window=window;globalThis.document=document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const {createRoot}=await import('react-dom/client');
  const root=createRoot(document.getElementById('mount')),view=createSidebarToolsView();
  const developerView=createDeveloperView(),myView=createMyWorkbenchView();
  t.after(async()=>{
    await React.act(async()=>root.unmount());view.dispose();developerView.dispose();
    globalThis.window=prior.window;globalThis.document=prior.document;globalThis.IS_REACT_ACT_ENVIRONMENT=prior.act;
  });
  t.mock.timers.enable({apis:['setTimeout','Date']});
  await React.act(async()=>{
    root.render(React.createElement(SidebarAppShell,{activeTab:'tasks',toolView:view,developerView,myView}));
    view.showToast('已停用任务',{type:'success'});
  });
  await React.act(async()=>t.mock.timers.tick(2000));
  const dialog=document.createElement('div');dialog.setAttribute('aria-modal','true');
  await React.act(async()=>{document.body.append(dialog);await nextTick();});
  await React.act(async()=>view.showToast('已卸载任务',{type:'success'}));
  await React.act(async()=>t.mock.timers.tick(10000));
  assert.equal(view.getSnapshot().toasts.length,2,'the modal cannot consume unread completion receipts');
  await React.act(async()=>{dialog.remove();await nextTick();});
  await React.act(async()=>t.mock.timers.tick(2999));
  assert.equal(view.getSnapshot().toasts.length,2,'the interrupted notice retains its remaining reading time');
  await React.act(async()=>t.mock.timers.tick(1));
  assert.deepEqual(view.getSnapshot().toasts.map(row=>row.message),['已卸载任务']);
  await React.act(async()=>t.mock.timers.tick(2000));
  assert.equal(view.getSnapshot().toasts.length,0,'late receipts get a full visible interval after the review closes');
});

test('a missing React view cannot initialize a second DOM owner', () => {
  const doc = new Proxy({}, {get() {assert.fail('missing View must fail before touching DOM');}});
  assert.throws(() => createSidebarTools({doc}), /E_SIDEBAR_TOOLS_VIEW_REQUIRED/);
});

test('view patches real state, batches subscriptions, preserves snapshots and releases event/row bindings', async () => {
  const view = createSidebarToolsView(), before = view.getSnapshot();
  assert.equal(view.fields['sidebar-tool-title'].nodeType, undefined);
  assert.equal(view.fields['sidebar-tool-title'].addEventListener, undefined);
  assert.equal(view.fields['sidebar-tool-title'].querySelector, undefined);
  let notifications = 0;
  const unsubscribe = view.subscribe(() => notifications++);
  const field = view.fields['sidebar-tool-title'];
  patchToolField(view, field, {textContent: '用户工具', data: {tool: 'alpha'}});
  setToolFieldAttribute(view, field, 'aria-label', '当前工具');
  setToolFieldAttribute(view, field, 'data-state', 'ready');
  setToolFieldAttribute(view, field, 'aria-label', null);
  view.patchLabels({languageLabel: 'Language'});
  assert.equal(field.textContent, '用户工具');
  assert.deepEqual(field.data, {tool: 'alpha'});
  assert.equal(view.getSnapshot().fields[field.key].attributes['data-state'], 'ready');
  assert.equal(before.fields[field.key].textContent, '');
  assert.equal(before.fields[field.key].attributes['data-state'], undefined);
  assert.notEqual(before, view.getSnapshot());
  assert.equal(view.getSnapshot().labels.languageLabel, 'Language');
  await nextTick(); assert.equal(notifications, 1);
  let received;
  const nativeEvent = {isTrusted: true};
  const unbind = view.bind('sidebar-tool-install', 'click', event => {received = event;});
  assert.throws(() => view.bind('sidebar-tool-install', 'click', () => {}), /E_SIDEBAR_TOOL_ACTION_OWNER/,
    'a second owner cannot silently add or replace a controller action');
  view.patch('sidebar-tool-install', {disabled: false});
  view.dispatch('sidebar-tool-install', 'click', nativeEvent);
  assert.equal(received, nativeEvent, 'the exact event reaches the controller synchronously');
  unbind(); received = null;
  view.dispatch('sidebar-tool-install', 'click', nativeEvent); assert.equal(received, null);
  const releaseReplacement = view.bind('sidebar-tool-install', 'click', event => {received = event;});
  unbind();
  view.dispatch('sidebar-tool-install', 'click', nativeEvent);
  assert.equal(received, nativeEvent, 'late cleanup cannot remove a new owner');
  releaseReplacement();
  const calls = [], rows = [{id: 'https://one.test', text: 'one', label: '撤销', disabled: false}];
  view.setRows('sidebar-tool-cookie-other-sites', rows, '无授权', (...args) => calls.push(args));
  rows[0].text = 'mutated';
  assert.equal(view.fields['sidebar-tool-cookie-other-sites'].rows[0].text, 'one');
  view.activateRow('sidebar-tool-cookie-other-sites', 'https://one.test', nativeEvent);
  assert.deepEqual(calls, [['https://one.test', nativeEvent]]);
  view.setRows('sidebar-tool-cookie-other-sites', [{...rows[0], disabled: true}], '', () => calls.push('blocked'));
  view.activateRow('sidebar-tool-cookie-other-sites', 'https://one.test', nativeEvent);
  assert.equal(calls.length, 1);
  requestToolFieldEffect(view, field, 'focus', {preventScroll: true});
  requestToolFieldEffect(view, field, 'scrollIntoView', {block: 'nearest'});
  assert.deepEqual(view.takeEffects().map(effect => effect.method), ['focus', 'scrollIntoView']);
  assert.throws(() => view.requestEffect(field.key, 'click'), /E_TOOL_VIEW_EFFECT/);
  assert.throws(() => view.patch('unknown', {}), /E_SIDEBAR_TOOL_FIELD/);
  unsubscribe(); view.dispose();
  assert.deepEqual(view.resourceSnapshot(), {subscriptions: 0, bindings: 0, runtime: false, controllers: 0, effects: 0});
});

test('SSR contains import, execution display and trusted reviews, with one owner and escaped source', () => {
  const view = createSidebarToolsView();
  createTimeReviewPermissionControls({ui:view.trustedSettings.timeReview,notice(){},api:{},runOperation(){}});
  view.patch('sidebar-tool-import', {hidden: false});
  view.patch('sidebar-tool-action-review', {hidden: false, data: {inline: true, id: 1, title: '确认操作'}});
  view.patch('sidebar-tool-preview-title', {textContent: '<script>untrusted()</script>'});
  view.patch('sidebar-tool-retired-draft-text', {value: '<img src=x onerror=untrusted()>'});
  view.patchLabels({languageLabel: 'Language', overlayHeading: 'Overlay appearance'});
  const html = renderToStaticMarkup(React.createElement(ToolHost, {view}));
  const {document} = parseHTML(html);
  const ids = [...document.querySelectorAll('[id]')].map(node => node.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['sidebar-tool-import', 'sidebar-tool-preview', 'sidebar-tool-install', 'page-install-import-receipt',
    'sidebar-tool-action-cancel', 'sidebar-tool-action-continue', 'sidebar-tool-update', 'sidebar-tool-settings-view', 'sidebar-tool-frame',
    'sidebar-tool-adblock-native', 'sidebar-tool-ai-proxy-native',
    'sidebar-tool-visibility-settings', 'sidebar-tool-retired-draft', 'time-review-permission-settings']) {
    assert.ok(document.getElementById(id), id);
  }
  assert.equal(document.getElementById('sidebar-tool-import').hidden, false);
  assert.equal(document.getElementById('sidebar-tool-display').hidden, true);
  assert.equal(document.getElementById('extension-center'), null);
  assert.equal(document.getElementById('sidebar-tool-list'), null);
  assert.equal(document.getElementById('sidebar-tool-inline-remove'), null, 'closed uninstall confirmation has no mounted modal');
  assert.equal(document.getElementById('sidebar-tool-official-catalog'), null);
  assert.equal(document.querySelector('iframe,script,img'), null);
  assert.match(html, /&lt;script&gt;untrusted\(\)&lt;\/script&gt;/);
  assert.match(html, /Language/); assert.match(html, /Overlay appearance/);
  assert.deepEqual(view.resourceSnapshot(), {subscriptions: 0, bindings: 0, runtime: false, controllers: 0, effects: 0});
  view.dispose();
});


test('Cookie Editor recovery stays in tool settings while the workspace is open', () => {
  const view = createSidebarToolsView();
  const draft = '未保存的账号名称';
  view.patch('sidebar-tool-display', {hidden: false, data: {toolId: 'cookie-editor'}});
  view.patch('sidebar-tool-retired-draft', {hidden: false});
  view.patch('sidebar-tool-retired-draft-text', {value: draft});
  const render = () => parseHTML(renderToStaticMarkup(React.createElement(ToolHost, {view}))).document;

  assert.equal(render().getElementById('sidebar-tool-retired-draft').hidden, true);
  view.patch('sidebar-tool-settings-view', {hidden: false});
  const recovery = render().getElementById('sidebar-tool-retired-draft');
  assert.equal(recovery.hidden, false);
  assert.doesNotMatch(recovery.textContent, /工具已停止/);
  assert.equal(recovery.querySelector('textarea').value, draft);
  assert.ok(recovery.querySelector('#sidebar-tool-retired-draft-dismiss'));

  view.patch('sidebar-tool-settings-view', {hidden: true});
  assert.equal(render().getElementById('sidebar-tool-retired-draft').hidden, true);
  view.dispose();
});

test('preview metadata belongs to collapsed developer tools outside the application canvas',()=>{
  const view=createSidebarToolsView();
  const status='实时开发预览 · 0f811a7bfe3c · 未安装';
  view.patch('sidebar-tool-display',{hidden:false});
  view.patch('sidebar-tool-readonly-banner',{hidden:false,textContent:status});
  const render=props=>parseHTML(renderToStaticMarkup(React.createElement(ToolHost,{view,...props}))).document;
  const document=render({debugPreview:true});
  const info=document.querySelector('.sidebar-tool-development-panel');
  const details=info.querySelector('details');
  const canvas=document.getElementById('sidebar-tool-display');
  assert.equal(info.hidden,false);
  assert.equal(details.hasAttribute('open'),false);
  assert.equal(details.querySelector('#sidebar-tool-readonly-banner').textContent,status);
  assert.match(details.textContent,/隔离测试数据/);
  assert.equal(canvas.querySelector('#sidebar-tool-readonly-banner,#sidebar-tool-development-status'),null);
  assert.doesNotMatch(canvas.textContent,/实时开发预览|未安装|隔离测试数据/);
  assert.equal(info.querySelector('button.sidebar-tool-stop-debug').getAttribute('aria-label'),'停止调试');
  assert.equal(info.querySelector('[role="status"]:not([hidden])'),null);
  assert.equal(render({concealed:true}).querySelector('.sidebar-tool-development-panel').hidden,true);
  view.patch('sidebar-tool-readonly-banner',{hidden:true});
  assert.equal(render().querySelector('.sidebar-tool-development-panel').hidden,true,'installed tools have no developer chrome');
  view.dispose();
});

test('preview failures remain visible outside the canvas while developer information is collapsed',()=>{
  const view=createSidebarToolsView();
  for(const message of ['编译失败 · 保留上次成功预览','开发连接中断 · 保留上次成功预览','当前预览有未保存内容']){
    view.patch('sidebar-tool-readonly-banner',{hidden:false,textContent:message,data:{state:'error'}});
    view.patch('sidebar-tool-development-status',{hidden:false,textContent:'Native 会话已失效'});
    const {document}=parseHTML(renderToStaticMarkup(React.createElement(ToolHost,{view})));
    const info=document.querySelector('.sidebar-tool-development-panel');
    assert.equal(info.querySelector('details').hasAttribute('open'),false);
    const statuses=[...info.querySelectorAll('[role="status"]')];
    assert.deepEqual(statuses.map(node=>node.textContent),[message,'Native 会话已失效']);
    assert.ok(statuses.every(node=>!node.hidden&&!node.closest('details')));
    assert.equal(document.getElementById('sidebar-tool-display')
      .querySelector('#sidebar-tool-readonly-banner,#sidebar-tool-development-status')===null,true);
  }
  view.dispose();
});

test('market review and success use one dialog with clear facts and no repeated permission review',()=>{
  const view=createSidebarToolsView();
  const details={version:'1.0.0',previousVersion:null,origin:'http://127.0.0.1:43132',
    description:'<img src=x onerror=untrusted()>',capabilities:['应用本地存储'],addedCapabilities:['应用本地存储']};
  view.setMarketInstall({review:{title:'安装计数器',phase:'review',busy:false,
    message:'请确认安装版本、来源和权限。',details,summary:[],technical:['SHA-256：fixed'],
    actions:[{id:'install',label:'确认安装'},{id:'cancel',label:'取消安装'}]}});
  const render=()=>parseHTML(renderToStaticMarkup(React.createElement(ToolHost,{view}))).document;
  let doc=render(),dialog=doc.querySelector('#sidebar-tool-import');
  assert.equal(doc.querySelectorAll('#sidebar-tool-import').length,1);
  assert.equal(dialog.getAttribute('role'),'dialog');
  assert.equal(dialog.querySelector('.od-market-version-numbers strong')?.textContent,'v1.0.0');
  assert.match(dialog.querySelector('.od-market-publisher').textContent,/127.0.0.1:43132/);
  assert.equal(dialog.querySelectorAll('section[aria-labelledby="od-market-permissions-title"]').length,1);
  assert.equal(dialog.querySelector('img'),null,'market description stays escaped');
  assert.doesNotMatch(dialog.textContent,/本次新增/,'first install does not repeat the same permission list');
  view.setMarketInstall({review:{...view.getSnapshot().market.review,
    details:{...details,previousVersion:'0.9.0',previousDisabled:true,addedCapabilities:[]}}});
  assert.match(render().querySelector('#sidebar-tool-import').textContent,/当前应用已停用，更新后仍保持停用/);
  view.setMarketInstall({review:{...view.getSnapshot().market.review,phase:'installed',
    message:'已安装 v1.0.0，可以直接打开使用。',technical:[],
    actions:[{id:'open',label:'打开使用'},{id:'done',label:'完成'}]}});
  doc=render();dialog=doc.querySelector('#sidebar-tool-import');
  assert.equal(doc.querySelectorAll('#sidebar-tool-import').length,1);
  assert.equal(dialog.dataset.phase,'installed');
  assert.equal(dialog.querySelector('section[aria-labelledby="od-market-permissions-title"]'),null);
  assert.ok(dialog.querySelector('.od-market-advanced'),'advanced release provenance remains available after install');
  assert.doesNotMatch(dialog.textContent,/确认安装|取消安装|关闭可稍后继续/);
  assert.deepEqual([...dialog.querySelectorAll('.od-market-footer button')].map(node=>node.textContent),['打开使用','完成']);
  view.dispose();
});

test('real React header uses plain escaped text with complete accessible context',()=>{
  const view=createSidebarToolsView();
  view.patch('sidebar-tool-display',{hidden:false});
  for(const [visible,context] of [
    ['书签管理','书签管理'],
    ['书签管理/设置','书签管理 / 设置'],
    ['书签管理/编辑','书签管理 / 编辑书签'],
    ['提示词快捷按钮/详情','提示词快捷按钮 / 提示词详情'],
    ['scrapyjs 采集/配置库','scrapyjs 采集 / 配置库'],
    ['扩展/<img src=x onerror=alert(1)>','扩展 / <img src=x onerror=alert(1)>']
  ]){
    view.patch('sidebar-tool-title',{textContent:visible,
      attributes:{'aria-label':context},title:context+' · v0.3.12'});
    const {document}=parseHTML(renderToStaticMarkup(React.createElement(ToolHost,{view})));
    const node=document.getElementById('sidebar-tool-title');
    assert.ok(node);
    assert.equal(document.querySelectorAll('#sidebar-tool-title').length,1);
    assert.equal(node.textContent,visible);
    assert.equal(node.children.length,0,'do not nest title path elements');
    assert.ok([...node.childNodes].every(child=>child.nodeType===3),'only escaped text, including parser-split entities');
    assert.equal(node.getAttribute('aria-label'),context);
    assert.equal(node.getAttribute('title'),context+' · v0.3.12');
    assert.equal(node.querySelector('img'),null,'untrusted heading is escaped text');
    assert.equal(document.querySelector('.sidebar-tool-settings-title'),null);
  }
  view.dispose();
});

test('all capability types share exactly one trusted lifecycle switch and direct header management', () => {
  for (const [kind,bookmark,cookie] of [
    ['bookmark-manager',true,false],['cookie-editor',false,true],
    ['prompt-shortcuts',false,false],['demo-generic',false,false]
  ]) {
    const view=createSidebarToolsView();
    view.patch('sidebar-tool-display',{hidden:false});
    view.patch('sidebar-tool-settings-view',{hidden:false});
    view.patch('sidebar-tool-settings-open',{hidden:false});
    view.patch('sidebar-tool-remove',{hidden:false,disabled:false});
    view.patch('sidebar-tool-enable',{textContent:'',attributes:{role:'switch','aria-checked':'false'}});
    view.patch('sidebar-tool-bookmark-permissions',{hidden:!bookmark});
    view.patch('sidebar-tool-cookie-permissions',{hidden:!cookie,
      data:{mode:'settings',isCookieEditor:cookie}});
    const {document}=parseHTML(renderToStaticMarkup(React.createElement(ToolHost,{view})));
    assert.equal(document.querySelectorAll('#sidebar-tool-enable').length,1,kind);
    assert.equal(document.querySelector('#sidebar-tool-enable').getAttribute('role'),'switch',kind);
    assert.equal(document.querySelector('#sidebar-tool-enable').getAttribute('aria-checked'),'false',kind);
    assert.equal(document.querySelectorAll('#sidebar-tool-settings-open').length,1,kind);
    assert.equal(document.querySelectorAll('#sidebar-tool-remove').length,1,kind);
    assert.equal(document.querySelectorAll('#sidebar-tool-more-open').length,0,kind);
    assert.equal(document.querySelector('#sidebar-tool-bookmark-permissions').hidden,!bookmark,kind);
    assert.equal(document.querySelector('#sidebar-tool-cookie-permissions').hidden,!cookie,kind);
    view.dispose();
  }
});

test('Cookie first-use and everyday settings each mount one permission control without duplicating lifecycle',()=>{
  for(const mode of ['first-use','settings']){
    const view=createSidebarToolsView();
    view.patch('sidebar-tool-display',{hidden:false});
    view.patch('sidebar-tool-cookie-permissions',{hidden:false,
      data:{mode,isCookieEditor:true}});
    view.patch('sidebar-tool-settings-view',{hidden:mode!=='settings'});
    const {document}=parseHTML(renderToStaticMarkup(React.createElement(ToolHost,{view})));
    assert.equal(document.querySelectorAll('#sidebar-tool-cookie-permissions').length,mode==='settings'?1:0,mode);
    assert.equal(document.querySelectorAll('#sidebar-tool-enable').length,1,mode);
    assert.equal(document.querySelector('#sidebar-tool-enable').getAttribute('role'),'switch',mode);
    view.dispose();
  }
});
 
for(const isCookieEditor of [true,false])
test('Cookie first-use discloses the current Host scope before enabling consent: '+isCookieEditor,()=>{
  const view=createSidebarToolsView();
  view.patch('sidebar-tool-display',{hidden:false});
  view.patch('sidebar-tool-cookie-permissions',{hidden:false,data:{mode:'first-use',
    isCookieEditor,needsAuthorization:true,hasOrigin:true,identity:'cookie-test:1'}});
  const description='允许管理当前网站 https://example.test 的 Cookie，包括查看 Cookie 值、修改、删除。授权可随时撤销。';
  view.patch('sidebar-tool-cookie-help',{textContent:description});
  const render=()=>parseHTML(renderToStaticMarkup(React.createElement(ToolHost,{view}))).document;
  const doc=render(),dialog=doc.querySelector('[role="dialog"][aria-labelledby="sidebar-tool-cookie-consent-title"]');
  assert.ok(dialog);
  assert.equal(doc.getElementById(dialog.getAttribute('aria-describedby'))?.textContent,description,
    'the actual scope and sensitive Cookie access must be visible and announced');
  view.patch('sidebar-tool-cookie-help',{textContent:''});
  assert.equal(render().getElementById('sidebar-tool-cookie-consent-allow').hasAttribute('disabled'),true,
    'missing scope must not offer a blank approval');
  view.dispose();
});

test('React layout supplies real runtime refs, preserves opaque children, dispatches native events and cleans up', async t => {
  const {window, document} = parseHTML('<html><body><div id="mount"></div></body></html>');
  const previous = {window: globalThis.window, document: globalThis.document, act: globalThis.IS_REACT_ACT_ENVIRONMENT};
  globalThis.window = window; globalThis.document = document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  t.after(() => {globalThis.window = previous.window; globalThis.document = previous.document; globalThis.IS_REACT_ACT_ENVIRONMENT = previous.act;});
  const {createRoot} = await import('react-dom/client');
  const root = createRoot(document.getElementById('mount')), view = createSidebarToolsView();
  let initialized = 0, disposed = 0, editing = false;
  const calls = [];
 const methods = ['openTool', 'openSettings', 'toggleEnabled', 'uninstallFromList', 'retryUninstallCleanup', 'openOfficialReview', 'openOfficialPageReview', 'openPagePackageReview',
    'openImport', 'openReadOnlyPreview', 'stopReadOnlyPreview', 'openInTab', 'closeTool'];
  const facade = view.connect(() => {
    initialized++;
    for (const node of Object.values(view.runtime)) assert.equal(node.ownerDocument, document);
    assert.equal(view.runtime.settingsControl, document.getElementById('sidebar-tool-settings-open'));
    assert.equal(view.runtime.settingsControl.tagName, 'BUTTON');
    const frame = document.createElement('iframe'); frame.dataset.instance = 'original-installation';
    view.runtime.frameRoot.append(frame);
    const trusted = document.createElement('button'); trusted.id = 'trusted-business-owner';
    view.runtime.frameRoot.append(trusted);
    const release = view.bind('sidebar-tool-install', 'click', event => calls.push(['install', event]));
    return {ready: Promise.resolve(), setVisible: value => calls.push(['visible', value]),
      ...Object.fromEntries(methods.map(name => [name, (...args) => {calls.push([name, ...args]); return name;}])),
      isDirty: () => true, isPreviewActive: () => false, isPreviewDirty: () => true,
      isPreviewEditing: () => editing,
      dispose() {disposed++; assert.equal(frame.isConnected, true); release(); frame.remove(); trusted.remove();}}
  });
  facade.setVisible(true);
  assert.throws(() => facade.confirmAction({message: '清空诊断？'}), /E_SIDEBAR_TOOL_RUNTIME_NOT_READY/);
  assert.equal(facade.isDirty(), false);
  assert.equal(facade.isPreviewEditing(), false);
  assert.throws(() => facade.openTool('early'), /E_SIDEBAR_TOOL_RUNTIME_NOT_READY/);
  assert.throws(() => facade.uninstallFromList('early', {}, {isTrusted:true}), /E_SIDEBAR_TOOL_RUNTIME_NOT_READY/);
  await React.act(async () => {root.render(React.createElement(ToolHost, {view}));});
  await facade.ready;
  assert.equal(initialized, 1); assert.deepEqual(calls, [['visible', true]]);
  assert.equal(view.resourceSnapshot().subscriptions, 1);
  assert.equal(facade.isDirty(), true); assert.equal(facade.isPreviewActive(), false);
  assert.equal(facade.isPreviewEditing(), false);
  editing = true;
  assert.equal(facade.isPreviewEditing(), true);
  for (const name of methods) assert.equal(facade[name]('alpha'), name);
  const baseline={id:'alpha',version:'0.3.8'},event={isTrusted:true};
  facade.uninstallFromList('alpha',baseline,event);
  assert.deepEqual(calls.at(-1),['uninstallFromList','alpha',baseline,event]);
  const frame = view.runtime.frameRoot.firstChild, trusted = document.getElementById('trusted-business-owner');
  let stopped=0;
  await React.act(async()=>{
    view.patch('sidebar-tool-readonly-banner',{hidden:false,textContent:'实时开发预览 · aaaaaaaaaaaa · 未安装'});
    root.render(React.createElement(ToolHost,{view,debugPreview:true,onStopDebug:()=>{stopped++;}}));
  });
  const developerInfo=document.querySelector('.sidebar-tool-development-info');
  developerInfo.open=true;
  await React.act(async()=>{
    view.patch('sidebar-tool-readonly-banner',{textContent:'实时开发预览 · bbbbbbbbbbbb · 未安装'});
  });
  assert.equal(document.querySelector('.sidebar-tool-development-info'),developerInfo);
  assert.equal(developerInfo.open,true,'status updates preserve the disclosure');
  assert.equal(view.runtime.frameRoot.firstChild,frame,'developer information cannot remount the sandbox');
  document.querySelector('.sidebar-tool-development-panel button').click();
  assert.equal(stopped,1,'Stop still dispatches to its original owner');
  const focused = [], scrolls = [];
  document.getElementById('sidebar-tool-back').focus = options => focused.push(options);
  document.getElementById('sidebar-tool-back').scrollIntoView = options => scrolls.push(options);
  const rows = [];
  const unbindLanguage = view.bind('sidebar-tool-toc-language-select', 'change', event => rows.push([view.fields['sidebar-tool-toc-language-select'].value, event]));
  await React.act(async () => {
    view.patch('sidebar-tool-display', {hidden: false});
    view.patch('sidebar-tool-install', {disabled: false});
    view.patch('sidebar-tool-title', {textContent: '保留运行实例'});
    view.patchLabels({languageLabel: 'Language'});
    view.setRows('sidebar-tool-settings-sites', [{id: 'https://one.test', text: 'https://one.test', label: '撤销'}], '', (...args) => rows.push(args));
    view.requestEffect('sidebar-tool-back', 'focus', {preventScroll: true});
    view.requestEffect('sidebar-tool-back', 'scrollIntoView', {block: 'nearest'});
  });
  assert.equal(view.runtime.frameRoot.firstChild, frame);
  assert.equal(document.getElementById('trusted-business-owner'), trusted);
  assert.equal(document.getElementById('sidebar-tool-title').textContent, '保留运行实例');
  assert.deepEqual(focused, [{preventScroll: true}]); assert.deepEqual(scrolls, [{block: 'nearest'}]);
  const acceptCookie = view.bind('sidebar-tool-action-continue','click',event=>calls.push(['cookie',event]));
  const cancelCookie = view.bind('sidebar-tool-action-cancel','click',result=>calls.push(['cancel-cookie',result]));
  await React.act(async()=>{
    view.patch('sidebar-tool-action-review',{hidden:false,data:{id:1,inline:true,title:'写入网站 Cookie'}});
    view.patch('sidebar-tool-action-summary',{textContent:'https://one.test · 批量写入 2 条 Cookie'});
    view.patch('sidebar-tool-action-continue',{textContent:'写入并继续'});
  });
  const review=document.querySelector('#sidebar-tool-display .od-confirm-inline');
  assert.ok(review);
  assert.match(review.textContent,/https:\/\/one\.test · 批量写入 2 条 Cookie/);
  assert.equal(document.querySelector('[role="alertdialog"],[aria-modal="true"]:not([hidden])'),null);
  assert.equal(view.runtime.frameRoot.firstChild,frame);
  document.getElementById('sidebar-tool-action-cancel').click();
  assert.deepEqual(calls.at(-1),['cancel-cookie',{reason:'user'}]);
  const cookieEvent = new window.Event('click',{bubbles:true});
  document.getElementById('sidebar-tool-action-continue').dispatchEvent(cookieEvent);
  assert.deepEqual(calls.at(-1),['cookie',cookieEvent]);
  await React.act(async()=>view.patch('sidebar-tool-action-review',{hidden:true}));
  assert.equal(document.querySelector('.od-confirm-inline'),null);
  assert.equal(view.runtime.frameRoot.firstChild,frame);
  acceptCookie();cancelCookie();
  const installEvent = new window.Event('click', {bubbles: true});
  document.getElementById('sidebar-tool-install').dispatchEvent(installEvent);
  assert.deepEqual(calls.at(-1), ['install', installEvent]);
  const rowEvent = new window.Event('click', {bubbles: true});
  document.querySelector('#sidebar-tool-settings-sites button').dispatchEvent(rowEvent);
  assert.deepEqual(rows, [['https://one.test', rowEvent]]);
  const language = document.getElementById('sidebar-tool-toc-language-select');
  Object.defineProperty(language, 'value', {configurable: true, writable: true, value: 'en'});
  const languageEvent = new window.Event('change', {bubbles: true});
  await React.act(async () => language.dispatchEvent(languageEvent));
  assert.deepEqual(rows.at(-1), ['en', languageEvent]);
  const file = {name: 'alpha.opendesk-tool.json'}, selections = [], selectedFiles = [], cancellations = [];
  const input = document.getElementById('sidebar-tool-file');
  Object.defineProperty(input, 'files', {configurable: true, value: [file]});
  const unbindFile = view.bind('sidebar-tool-file', 'change', event => {selections.push(event); selectedFiles.push(event.target.files[0]);});
  const unbindCancel = view.bind('sidebar-tool-file', 'cancel', event => cancellations.push(event));
  input.value = 'alpha.opendesk-tool.json';
  const fileEvent = new window.Event('change', {bubbles: true});
  await React.act(async () => input.dispatchEvent(fileEvent));
  assert.deepEqual(selections, [fileEvent]);
  assert.deepEqual(selectedFiles, [file], 'the controller reads the real input FileList synchronously');
  assert.equal(view.fields['sidebar-tool-file'].files, undefined, 'the view does not copy browser resources');
  const cancelEvent = new window.Event('cancel'); input.dispatchEvent(cancelEvent);
  assert.deepEqual(cancellations, [cancelEvent]);
  await React.act(async () => view.patch('sidebar-tool-file', {value: ''}));
  assert.equal(input.value, '');
  assert.equal(view.fields['sidebar-tool-file'].files, undefined);
  unbindFile(); unbindCancel();
  unbindLanguage();
  await React.act(async () => root.unmount());
  assert.equal(disposed, 1);
  assert.equal(facade.isPreviewEditing(), false, 'disposed facade cannot report a live editor');
  assert.deepEqual(view.resourceSnapshot(), {subscriptions: 0, bindings: 0, runtime: false, controllers: 0, effects: 0});
  assert.ok(Object.values(view.runtime).every(node => node === null));
  facade.dispose(); view.dispose(); assert.equal(disposed, 1);
});

test('runtime detachment rejects pending readiness, never replays actions, and is safe after explicit controller disposal', async () => {
  const {document} = parseHTML('<html><body></body></html>'), view = createSidebarToolsView();
  assert.throws(() => view.attachRuntime({}), /E_SIDEBAR_TOOL_RUNTIME/);
  let disposeCount = 0, finish;
  const facade = view.connect(() => ({ready: new Promise(resolve => {finish = resolve;}),
    officialReady: new Promise(() => {}),
    setVisible() {}, dispose() {disposeCount++;}}));
  const nodes = Object.fromEntries(Object.keys(view.runtime).map(key => [key, document.createElement(key === 'settingsControl' ? 'button' : 'div')]));
  const detach = view.attachRuntime(nodes);
  facade.dispose(); detach(); detach(); finish();
  await assert.rejects(facade.ready, /E_SIDEBAR_TOOL_VIEW_DISPOSED/);
  await assert.rejects(facade.officialReady, /E_SIDEBAR_TOOL_VIEW_DISPOSED/);
  assert.equal(disposeCount, 1);
  assert.throws(() => facade.openTool('alpha'), /E_SIDEBAR_TOOL_VIEW_DISPOSED/);
  view.dispose();
});

test('the sidebar view forwards page Cookie import to the connected controller', async () => {
  const {document} = parseHTML('<html><body></body></html>'), view = createSidebarToolsView();
  const locator = {requestId: 'request-1', tabId: 42};
  const calls = [];
  const facade = view.connect(() => ({ready: Promise.resolve(), dispose() {},
    openCookiePageImport(value) {calls.push(value); return 'opened';}}));
  assert.throws(() => facade.openCookiePageImport(locator), /E_SIDEBAR_TOOL_RUNTIME_NOT_READY/);
  const nodes = Object.fromEntries(Object.keys(view.runtime).map(key => [key, document.createElement('div')]));
  const detach = view.attachRuntime(nodes);
  try {
    await facade.ready;
    assert.equal(facade.openCookiePageImport(locator), 'opened');
    assert.deepEqual(calls, [locator]);
  } finally {
    detach();
    view.dispose();
  }
});

test('failed runtime initialization releases attachment for retry without deleting caller-owned DOM', async () => {
  const {document}=parseHTML('<html><body></body></html>'),view=createSidebarToolsView();
  const nodes=()=>Object.fromEntries(Object.keys(view.runtime).map(key=>[key,document.createElement(key==='settingsControl'?'button':'div')]));
  const first=nodes(),frame=document.createElement('iframe');
  first.frameRoot.append(frame);document.body.append(first.frameRoot);
  const failure=new Error('E_TEST_FACTORY');
  const facade=view.connect(()=>{view.bind('sidebar-tool-install','click',()=>{});throw failure;});
  assert.throws(()=>view.attachRuntime(first),error=>error===failure);
  await assert.rejects(facade.ready,error=>error===failure);
  assert.deepEqual(view.resourceSnapshot(),{subscriptions:0,bindings:0,runtime:false,controllers:0,effects:0});
  assert.ok(Object.values(view.runtime).every(node=>node===null));
  assert.equal(frame.parentNode,first.frameRoot,'View rollback must not remove another DOM owner');
  let disposed=0;
  const retry=view.connect(()=>({ready:Promise.resolve(),dispose(){disposed++;}}));
  const second=nodes(),detach=view.attachRuntime(second);await retry.ready;
  assert.equal(view.runtime.frameRoot,second.frameRoot);
  detach();detach();retry.dispose();view.dispose();
  assert.equal(disposed,1);
});

test('initialization failure survives throwing controller cleanup and releases runtime', async () => {
  const {document}=parseHTML('<html><body></body></html>'),view=createSidebarToolsView();
  const nodes=Object.fromEntries(Object.keys(view.runtime).map(key=>[key,document.createElement('div')]));
  const failure=new Error('E_TEST_VISIBLE');let disposed=0;
  const facade=view.connect(()=>({ready:Promise.resolve(),setVisible(){throw failure;},
    dispose(){disposed++;throw new Error('E_TEST_CLEANUP');}}));
  facade.setVisible(true);
  assert.throws(()=>view.attachRuntime(nodes),error=>error===failure);
  await assert.rejects(facade.ready,error=>error===failure);
  assert.equal(disposed,1);
  assert.deepEqual(view.resourceSnapshot(),{subscriptions:0,bindings:0,runtime:false,controllers:0,effects:0});
  assert.ok(Object.values(view.runtime).every(node=>node===null));
  view.dispose();
});

test('view disposal completes and remains idempotent when controller cleanup throws', () => {
  const {document}=parseHTML('<html><body></body></html>'),view=createSidebarToolsView();
  const nodes=Object.fromEntries(Object.keys(view.runtime).map(key=>[key,document.createElement('div')]));
  const failure=new Error('E_TEST_DISPOSE');let disposed=0;
  view.subscribe(()=>{});view.trustedSettings.timeReview.connect({close(){}});
  view.connect(()=>({ready:Promise.resolve(),dispose(){disposed++;throw failure;}}));
  view.attachRuntime(nodes);
  assert.throws(()=>view.dispose(),error=>error===failure);
  assert.deepEqual(view.resourceSnapshot(),{subscriptions:0,bindings:0,runtime:false,controllers:0,effects:0});
  assert.deepEqual(Object.keys(view.trustedSettingsActions),[]);
  view.subscribe(()=>{});view.dispose();
  assert.equal(view.resourceSnapshot().subscriptions,0);assert.equal(disposed,1);
});

test('real sidebar controller initializes with React DOM runtime, reaches ready and releases Cookie click bindings', {timeout: 10000}, async t => {
  const {window, document} = parseHTML('<html><body><div id="mount"></div></body></html>');
  const previous = {window: globalThis.window, document: globalThis.document, act: globalThis.IS_REACT_ACT_ENVIRONMENT};
  globalThis.window = window; globalThis.document = document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  t.after(() => {globalThis.window = previous.window; globalThis.document = previous.document; globalThis.IS_REACT_ACT_ENVIRONMENT = previous.act;});
  const {createRoot} = await import('react-dom/client');
  const root = createRoot(document.getElementById('mount')), view = createSidebarToolsView();
  let mounted = true;
  t.after(async () => {
    if (mounted) await React.act(async () => root.unmount());
    view.dispose();
  });

  // Use the checked-in package as inert installed metadata; no sandbox, build or browser service runs.
  const bytes = await readFile(new URL('../../projects/cookie-editor/cookie-editor.opendesk-tool.json', import.meta.url));
  const tool = JSON.parse(bytes), store = new Map([[SIDEBAR_TOOL_STORE, [tool]]]);
  const catalog = {schema: 'opendesk.official-tools.releases.v1',
    sourceRepository: 'https://github.com/shopable-ai/opendesk-browser', apps: [{
      id: 'opendesk/' + tool.id, toolId: tool.id, kind: 'sidebar-tool', installationPolicy: 'optional',
      version: tool.version, packageTitle: tool.title, description: tool.description, capabilities: tool.capabilities,
      packagePath: `official-tools/${tool.id}/${tool.id}.opendesk-tool.json`,
      bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')
    }]};
  // This scenario needs an admitted package to exercise the enabled button.
  // Installed bytes alone deliberately cannot authorize Cookie Editor.
  const release=catalog.apps[0];
  store.set(MARKET_PROVENANCE_STORE,{[tool.id]:{
    marketId:release.id,version:release.version,sha256:release.sha256}});
  const storageListeners = new Set(), pageListeners = new Set(), localeListeners = new Set();
  const reads = [], fetched = [], toolActivity = [];
  let releaseOptionalCatalog;
  const optionalCatalog = new Promise(resolve => {releaseOptionalCatalog = resolve;});
  t.after(() => releaseOptionalCatalog(new Response('offline fixture', {status:404})));
  const api = {runtime: {
    getURL: path => 'chrome-extension://test/' + path,
    sendMessage() {assert.fail('an untrusted Cookie click cannot request authority');}
  }, permissions: {
    contains: async () => false,
    request() {assert.fail('initialization and untrusted clicks cannot request Chrome permissions');}
  }, storage: {local: {
    async get(keys) {
      reads.push(keys);
      return Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(key => [key, structuredClone(store.get(key))]));
    },
    async set() {assert.fail('initialization and untrusted clicks cannot write storage');},
    async remove() {assert.fail('initialization and untrusted clicks cannot remove storage');}
  }, onChanged: {
    addListener: listener => storageListeners.add(listener),
    removeListener: listener => {assert.ok(storageListeners.delete(listener));}
  }}};
  const controllerDoc = {
    documentElement: document.documentElement,
    getElementById(id) {
      assert.doesNotMatch(id, /^(sidebar-tool-|page-install-import-)/, 'presentation fields come from View');
      return document.getElementById(id);
    },
    querySelectorAll: selector => document.querySelectorAll(selector),
    addEventListener: (...args) => document.addEventListener(...args),
    removeEventListener: (...args) => document.removeEventListener(...args),
    createElement(tag) {
      assert.equal(tag, 'iframe', 'the Host may create only its real sandbox transport');
      return document.createElement(tag);
    }
  };
  const facade = createSidebarTools({view, doc: controllerDoc, api,
    lockManager: {request: (_name, work) => Promise.resolve().then(work)},
    fetcher: async url => {
      fetched.push(url);
      if(url===OFFICIAL_FOCUS_LATEST_URL)return optionalCatalog;
      assert.equal(url, api.runtime.getURL('official-tools/catalog.json'));
      return new Response(JSON.stringify(catalog));
    },
    currentPageTarget: {snapshot: {status: 'available', url: 'https://example.com/a', origin: 'https://example.com', title: 'Example'},
      subscribe(listener) {pageListeners.add(listener); return () => {assert.ok(pageListeners.delete(listener));};}},
    localeController: {getLocale: () => 'zh-CN',
      subscribe(listener) {localeListeners.add(listener); return () => {assert.ok(localeListeners.delete(listener));};}},
    taskWorkbench: {setToolActive: value => toolActivity.push(value)}
  });
  facade.setVisible(true);
  assert.equal(view.resourceSnapshot().controllers, 0, 'initialization waits for real React refs');
  assert.equal(reads.length, 0);
  for (const field of Object.values(view.fields)) {
    assert.equal(Object.getPrototypeOf(field), Object.prototype);
    for (const name of ['nodeType', 'ownerDocument', 'addEventListener', 'querySelector']) assert.equal(field[name], undefined, field.key + '.' + name);
  }

  await React.act(async () => {
    root.render(React.createElement(ToolHost, {view}));
    await nextTick();
  });
  const readyWithoutCatalog = await Promise.race([facade.ready.then(() => true),new Promise(resolve => setTimeout(() => resolve(false),100))]);
  assert.equal(readyWithoutCatalog,true,'installed Host readiness cannot wait for optional remote catalog');
  let officialSettledBeforeRemote=false;
  void facade.officialReady.then(()=>{officialSettledBeforeRemote=true;});
  await nextTick();
  assert.equal(officialSettledBeforeRemote,false,'officialReady waits for remote/official catalog load');
  releaseOptionalCatalog(new Response('offline fixture',{status:404}));
  await React.act(async () => {await Promise.all([facade.ready,facade.officialReady]);await nextTick();});
  assert.equal(view.resourceSnapshot().controllers, 1);
  assert.equal(view.resourceSnapshot().subscriptions, 1);
  for (const node of Object.values(view.runtime)) {
    assert.equal(node.nodeType, 1);
    assert.equal(node.ownerDocument, document);
    assert.equal(node.isConnected, true);
  }
  assert.equal(view.runtime.settingsControl, document.getElementById('sidebar-tool-settings-open'));
  for (const action of ['cancel', 'confirm']) {
    await React.act(async () => {
      const decision = facade.confirmAction({title: '清空诊断日志？', message: '仅清除诊断事件'});
      assert.equal(view.getSnapshot().fields['sidebar-tool-action-review'].hidden, false);
      const button = action === 'cancel' ? 'sidebar-tool-action-cancel' : 'sidebar-tool-action-continue';
      view.dispatch(button, 'click', {});
      assert.equal((await decision).action, action);
      assert.equal(view.getSnapshot().fields['sidebar-tool-action-review'].hidden, true);
    });
  }
  assert.equal(storageListeners.size, 1);
  assert.equal(pageListeners.size, 1);
  assert.equal(localeListeners.size, 2, 'the Host and Time Review controls each retain their locale subscription');
  assert.ok(reads.flat().includes(SIDEBAR_TOOL_STORE));
  assert.deepEqual(fetched, [api.runtime.getURL('official-tools/catalog.json'), OFFICIAL_FOCUS_LATEST_URL],
    'only local catalog and fixed Focus metadata load without the retired list DOM; no tool packages');
  assert.equal(view.fields['sidebar-tool-status'].textContent, '', 'ready cannot hide a caught initialization failure');
  assert.equal(view.fields['sidebar-tool-proxy-consent'].hidden, true, 'an unopened tool has no proxy settings or consent record');
  assert.equal(document.getElementById('sidebar-tool-list'), null);

  await React.act(async () => {assert.equal(facade.openSettings(tool.id), true);});
  assert.equal(view.fields['sidebar-tool-cookie-permissions'].hidden, false);
  const key = 'sidebar-tool-cookie-site-toggle', button = document.getElementById(key);
  // Wait for the real asynchronous package identity and missing-permission checks.
  for (let attempt = 0; button.disabled && attempt < 100; attempt++) {
    await React.act(async () => {await nextTick();});
  }
  assert.equal(button.disabled, false);
  const cookieAction = view.actions[key]?.click;
  assert.equal(typeof cookieAction, 'function', 'the real controller owns one Cookie action');
  const clicks = [];
  // Instrument the existing action rather than installing a second listener.
  view.actions[key].click = event => {clicks.push(event); return cookieAction(event);};
  const click = new window.Event('click', {bubbles: true});
  await React.act(async () => button.dispatchEvent(click));
  assert.deepEqual(clicks, [click], 'React forwards the real DOM event to the bound controller action');
  assert.equal(store.size, 2);
  assert.equal(view.runtime.frameRoot.children.length, 0, 'opening settings cannot start the sandbox');

  await React.act(async () => facade.dispose());
  assert.equal(storageListeners.size, 0);
  assert.equal(pageListeners.size, 0);
  assert.equal(localeListeners.size, 0);
  assert.equal(view.actions[key], undefined);
  assert.equal(view.resourceSnapshot().bindings, 0);
  assert.equal(view.resourceSnapshot().controllers, 0);
  button.dispatchEvent(new window.Event('click', {bubbles: true}));
  assert.deepEqual(clicks, [click], 'disposed bindings cannot receive subsequent DOM clicks');
  facade.dispose();
  await React.act(async () => root.unmount()); mounted = false;
  assert.deepEqual(view.resourceSnapshot(), {subscriptions: 0, bindings: 0, runtime: false, controllers: 0, effects: 0});
  assert.ok(Object.values(view.runtime).every(node => node === null));
  assert.ok(toolActivity.includes(true), 'the original task workbench receives tool visibility');
});

async function localizedToolHostFixture(t,toolIds,{toolLocales=false}={}){
  const {window,document}=parseHTML('<html><body><div id="mount"></div></body></html>');
  const previous={window:globalThis.window,document:globalThis.document,act:globalThis.IS_REACT_ACT_ENVIRONMENT};
  globalThis.window=window;globalThis.document=document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const {createRoot}=await import('react-dom/client');
  const {createUiLocaleController}=await import('../../src/ui/app-localization.js');
  const {createToolLocaleService,toolLocaleStorageKey}=await import('../../src/ui/sidebar-tools/locale-packs.js');
  const locale=createUiLocaleController(null,{languages:['en'],storage:()=>null,eventTarget:null});
  const root=createRoot(document.getElementById('mount')),view=createSidebarToolsView();
  const tools=await Promise.all(toolIds.map(async id=>JSON.parse(await readFile(new URL(`../../projects/${id}/${id}.opendesk-tool.json`,import.meta.url),'utf8'))));
  const store=new Map([[SIDEBAR_TOOL_STORE,tools]]),calls=[];
  const api={runtime:{getURL:path=>'chrome-extension://test/'+path,sendMessage:async()=>({ok:true})},
    storage:{local:{async get(keys){return Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(key=>[key,structuredClone(store.get(key))]));},
      async set(values){
        for(const [key,value] of Object.entries(values)){
          assert.ok(toolLocales&&toolIds.some(id=>toolLocaleStorageKey(id)===key),'only a tool language preference may be written');
          store.set(key,structuredClone(value));
        }
      },async remove(){assert.fail('locale presentation must not remove storage');}},
      onChanged:{addListener(){},removeListener(){}}},
    permissions:{contains:async()=>false,request(){calls.push('permission');return Promise.resolve(false);}},
    windows:{getLastFocused:async()=>({focused:true,type:'normal',id:1})},tabs:{query:async()=>[{url:'https://example.com/page'}]}};
  const lockManager={request:async(_name,work)=>work()};
  const toolLocaleService=toolLocales?createToolLocaleService({api,lockManager}):null;
  const host=createSidebarTools({view,doc:document,api,localeController:locale,toolLocaleService,taskWorkbench:{},
    lockManager,fetcher:async()=>new Response('offline fixture',{status:503})});
  t.after(async()=>{
    await React.act(async()=>{host.dispose();root.unmount();});toolLocaleService?.dispose();view.dispose();locale.dispose();
    globalThis.window=previous.window;globalThis.document=previous.document;globalThis.IS_REACT_ACT_ENVIRONMENT=previous.act;
  });
  await React.act(async()=>{root.render(React.createElement(ToolHost,{view}));await nextTick();});
  await React.act(async()=>{await host.ready;await toolLocaleService?.ready;host.setVisible(true);});
  return {document,view,host,locale,toolLocaleService,calls,api};
}

test('installed tool Settings follow its own language immediately and after reopening', {timeout:5000}, async t=>{
  const id='video-auto-skip',otherId='prompt-shortcuts';
  const f=await localizedToolHostFixture(t,[id,otherId],{toolLocales:true});
  const byId=id=>f.document.getElementById(id);
  const settings=byId('sidebar-tool-settings-view');
  const select=byId('sidebar-tool-toc-language-select');
  const assertSettings=([page,about,version,language,enabled],choice)=>{
    assert.equal(settings.hidden,false);
    assert.match(byId('sidebar-tool-title').textContent,new RegExp(page+'$'));
    const disclosure=settings.querySelector('details.ec-extension-about');
    assert.equal(settings.lastElementChild,disclosure);
    assert.equal(disclosure.hasAttribute('open'),true);
    assert.equal(disclosure.querySelector('summary').textContent,about);
    assert.equal(settings.querySelector('.ec-extension-about dt').textContent,version);
    assert.equal(settings.querySelector('label[for="'+select.id+'"]').textContent,language);
    assert.equal(select.getAttribute('aria-label'),language);
    assert.equal(select.querySelector('option[selected]').value,choice);
    assert.equal(byId('sidebar-tool-prompt-enable-label').textContent,enabled);
    assert.equal(byId('sidebar-tool-enable').getAttribute('aria-checked'),'true');
    assert.equal(byId('sidebar-tool-frame').childElementCount,0,'settings must not start the tool');
  };
  const copy={en:['Settings','About this extension','Installed version','Interface language','Enabled'],
    ja:['設定','この拡張機能について','インストール済みバージョン','表示言語','有効'],
    'zh-TW':['設定','關於此擴充功能','已安裝版本','介面語言','已啟用'],
    'zh-CN':['设置','关于此扩展','已安装版本','界面语言','已启用']};
  await React.act(async()=>{assert.equal(f.host.openSettings(id),true);});
  assertSettings(copy.en,'follow');
  for(const choice of ['ja','zh-TW','zh-CN','en','follow']){
    await React.act(async()=>{
      const changed=new Promise(resolve=>{
        const unsubscribe=f.toolLocaleService.subscribe(()=>{unsubscribe();resolve();});
      });
      f.view.patch(select.id,{value:choice});
      f.view.dispatch(select.id,'change',{});
      await changed;
    });
    assertSettings(copy[choice==='follow'?'en':choice],choice);
    assert.equal(f.locale.getLocale(),'en');
    if(choice==='ja'){
      await React.act(async()=>{f.host.closeTool();await f.toolLocaleService.reload();f.host.openSettings(id);});
      assertSettings(copy.ja,'ja');
      assert.equal(byId(select.id),select);
      assert.equal(f.toolLocaleService.getToolLocale(otherId),null);
    }
  }
  await React.act(async()=>{f.locale.setLocalePreference('zh-TW',{persist:false});});
  assertSettings(copy['zh-TW'],'follow');
  assert.deepEqual(f.calls,[]);
});

test('Prompt visible settings labels switch in the real React ToolHost for all four locales',async t=>{
  const f=await localizedToolHostFixture(t,['prompt-shortcuts']);
  const {promptHostText}=await import('../../projects/prompt-shortcuts/trusted/host-localization.js');
  await React.act(async()=>{assert.equal(f.host.openSettings('prompt-shortcuts'),true);});
  const web=f.document.querySelector('#sidebar-tool-prompt-web-row strong');
  const selection=f.document.querySelector('#sidebar-tool-prompt-native-row strong');
  const button=f.document.getElementById('sidebar-tool-prompt-web-action');
  for(const language of ['en','ja','zh-TW','zh-CN','en']){
    await React.act(async()=>{f.locale.setLocalePreference(language,{persist:false});});
    assert.equal(web.textContent,promptHostText(language,'webButtonsLabel'));
    assert.equal(selection.textContent,promptHostText(language,'selectionAddLabel'));
    assert.equal(button.getAttribute('aria-label'),web.textContent);
    assert.equal(f.document.getElementById('sidebar-tool-prompt-native-action').getAttribute('aria-label'),selection.textContent);
    for(const node of [web,selection]){
      for(let parent=node;parent;parent=parent.parentElement)assert.equal(parent.hidden,false,'label must be visible, not only translated in hidden markup');
    }
    assert.equal(f.document.querySelector('#sidebar-tool-prompt-web-row strong'),web);
    assert.equal(f.document.querySelector('#sidebar-tool-prompt-native-row strong'),selection);
    assert.equal(f.document.getElementById('sidebar-tool-prompt-web-action'),button);
  }
  assert.deepEqual(f.calls,[]);
});
