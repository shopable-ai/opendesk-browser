import test from 'node:test';
import assert from 'node:assert/strict';
import {layout,home,appDetail,installPage,helpPage,collectionDetail,collectionList,installPath} from '../../src/market-site/templates.mjs';
import {officialMarketApps} from '../../src/marketplace/catalog.js';

const channel={mode:'development',enabled:true,origin:'http://127.0.0.1:43132',extensionId:'a'.repeat(32)};
const app={id:'opendesk/copy-test',toolId:'copy-test',title:'文案测试',version:'1.2.3',category:'效率',
  summary:'独立应用',description:'固定发行说明',features:['本机使用'],surfaces:['侧栏'],sites:'按需使用',
  capabilities:['storage.local'],sha256:'a'.repeat(64),bytes:123};
const subject={kind:'app',marketId:app.id,version:app.version};
const col={id:'copy-kit',revision:2,title:'固定套装',description:'逐项安装',members:[{id:app.id,version:app.version}]};
const collectionSubject={kind:'collection',collectionId:col.id,revision:col.revision};
const render=(body,extra={})=>layout({title:'市场',description:'安装说明',body,path:'/',channel,...extra});
const main=html=>html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];

test('client revision gives updated pages a distinct external script URL',()=>{
  const html=render(home([app]),{clientRevision:'a'.repeat(64)});
  assert.match(html,/<script type="module" src="\/client.js\?v=a{64}"><\/script>/);
  assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)/);
});

test('every site page uses external scripts and has no in-page review container or iframe',()=>{
  const pages=[home([app]),appDetail(app,{current:app,versions:[app]}),installPage(subject,app.title),
    helpPage(),collectionList([col]),collectionDetail(col,{releases:[app],current:[app]}),
    installPage(collectionSubject,col.title),'<section><h1>找不到这个页面</h1></section>'];
  for(const body of pages){
    const html=render(body);
    assert.doesNotMatch(html,/page-install-review|在本页审阅|在本页提供安装审阅/);
    assert.equal(main(html),body);
    assert.match(html,/<script type="module" src="\/client.js"><\/script>/);
    assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)|\bonclick=|unsafe-inline|官方应用/);
    assert.doesNotMatch(html,/<iframe\b/);
    const footer=html.slice(html.indexOf('<footer'));
    assert.match(footer,/扩展内已验证、仅使用本地存储或导出且不含特权组件的应用可直接安装/);
    assert.match(footer,/其他权限或安装包请在 OpenDesk 侧边栏审核/);
    assert.match(footer,/安装结果显示在当前网页，安装后从侧边栏「扩展」打开/);
    assert.match(footer,/浏览器工具栏的 GrayDove（OpenDesk Browser）图标。打开面板不会批准安装/);
    assert.doesNotMatch(html,/connection-state|connect-button|已连接 OpenDesk|正在连接|重新连接|套装仍使用原扩展审阅页/);
  }
});

test('single app buttons request external review with separate return/open controls and fixed identity',()=>{
  const sidePanelAction=/<button\b[^>]*id="open-review"[^>]*\bdata-install-review-controls[^>]*>安装<\/button>/;
  const pages=[
    {body:home([app]),cta:/<button\b[^>]*\bdata-open-review[^>]*>安装到浏览器<\/button>/},
    {body:appDetail(app,{current:app}),cta:sidePanelAction,path:'/apps/'+app.id+'/versions/'+app.version+'/'},
    {body:installPage(subject,app.title),cta:sidePanelAction,path:installPath(subject)}
  ];
  const declaration='rel="opendesk-install" href="'+channel.origin+installPath(subject)+'"';
  for(const {body,cta,path} of pages){
    const html=render(body,path?{installSubject:subject,path}:{});
    assert.match(html,cta);
    assert.doesNotMatch(html,/在本页审阅|在本页提供安装审阅|官方应用/);
    assert.match(html,/data-return-review hidden>返回同一审阅<\/button>/);
    assert.doesNotMatch(html,/data-open-installed/);
    assert.match(html,/data-subject="\{&quot;kind&quot;:&quot;app&quot;,&quot;marketId&quot;:&quot;opendesk\/copy-test&quot;,&quot;version&quot;:&quot;1\.2\.3&quot;\}"/);
    assert.equal(html.includes(declaration),Boolean(path));
  }
  const detail=render(appDetail(app,{current:app,versions:[app]}));
  assert.match(detail,/在 OpenDesk 侧边栏核对版本、来源和能力后确认/);
  assert.match(detail,/使用范围与权限/);
  assert.doesNotMatch(detail,/发行技术信息|制品 SHA-256|安装诊断信息|<code>storage.local/);
  const install=render(installPage(subject,app.title));
  assert.match(install,/核对来源（Origin）、摘要与能力后批准或取消/);
  assert.match(install,/在 OpenDesk 侧边栏打开使用<\/h3><p>按需打开使用，不自动扩权运行/);
});

test('help distinguishes app review from collection handoff and preserves distribution guidance',()=>{
  const html=render(helpPage(),{section:'help',path:'/how-to-install/'});
  assert.doesNotMatch(html,/安装小窗|在 OpenDesk 中审阅安装/);
  assert.match(html,/点击「安装到浏览器」仅向扩展传递选定版本与来源信息/);
  assert.match(html,/在 OpenDesk 侧边栏核对版本、来源和能力后确认/);
  assert.match(html,/若审阅请求已保留，点击浏览器工具栏中的 OpenDesk Browser 图标继续/);
  assert.match(html,/打开面板不会批准安装/);
  assert.doesNotMatch(html,/套装仍通过原扩展审阅页逐项确认/);
  assert.match(html,/无需重新编译或安装主扩展/);
  assert.match(html,/结果未知时仅核对原事务回执/);
  assert.match(html,/网页成功回执仅说明本次事务完成/);
  assert.match(html,/刷新、返回页面仅恢复未结束的原事务回执，不自动弹窗或安装/);
  assert.match(html,/无需安装、启动或配对 OpenDesk 桌面应用/);
  assert.match(html,/取消后再次显式安装会发起新审阅/);
  assert.match(html,/敏感权限与网站访问仍遵守原有检查/);
});

test('collection detail installs each fixed member through the single-app Side Panel review',()=>{
  const detail=render(collectionDetail(col,{releases:[app],current:[app]}),{section:'collections'});
  assert.doesNotMatch(detail,/>在 OpenDesk 中审阅套装<\/button>/);
  assert.doesNotMatch(detail,/&quot;kind&quot;:&quot;collection&quot;/);
  assert.match(detail,/>安装到浏览器<\/button>/);
  assert.match(detail,/&quot;kind&quot;:&quot;app&quot;,&quot;marketId&quot;:&quot;opendesk\/copy-test&quot;,&quot;version&quot;:&quot;1\.2\.3&quot;/);
  assert.match(detail,/OpenDesk 侧边栏安装面板/);
});

test('video site coverage follows the release even when an older snapshot is the only download',()=>{
  const release={id:'opendesk/video-auto-skip',toolId:'video-auto-skip',packageTitle:'连播助手'};
  const [prior,current]=officialMarketApps({apps:[
    {...release,version:'1.2.3',description:'iYF 播放页和本机测试页'},
    {...release,version:'1.3.0',description:'跨站播放'}
  ]});
  assert.match(home([current]),/自动下一集/);
  const detail=appDetail(current,{current});
  assert.match(detail,/HTML5 点播视频/);
  assert.match(detail,/同源/);
  for(const page of [home([prior]),appDetail(prior,{current:prior}),appDetail(prior,{current})]){
    assert.ok(page.includes(prior.description));
    assert.doesNotMatch(page,/HTML5 点播视频|自动下一集/);
  }
});

test('rendered application content is escaped and never rewritten as installation copy',()=>{
  const summary='安装到 OpenDesk <script>用户提供的说明</script>';
  const html=render(appDetail({...app,summary},{current:app,versions:[app]}));
  assert.ok(html.includes('安装到 OpenDesk &lt;script&gt;用户提供的说明&lt;/script&gt;'));
  assert.doesNotMatch(html,/<script>用户提供的说明/);
});


test('namespace and self-reported publisher never become official certification',()=>{
  const untrusted={...app,id:'opendesk/counter',publisher:'OpenDesk',official:true,verified:true};
  for(const body of [home([untrusted]),appDetail(untrusted,{current:untrusted,versions:[untrusted]})]){
    const html=render(body);
    assert.doesNotMatch(html,/官方应用|官方认证<|<dt>发布者<\/dt><dd>OpenDesk<\/dd>/);
    assert.match(html,/市场发布来源（Origin）：http:\/\/127\.0\.0\.1:43132。来源地址不表示官方认证/);
  }
});
