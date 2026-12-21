// Server-rendered presentation only. No installer, registry, or privileged SDK.
import {
  BRAND_ICON,
  FALLBACK_ICON,
  MARKET_CATEGORIES,
  MARKET_ARTWORK,
  EDITORIAL_STORIES,
  marketCategory,
  capabilityMeta,
  toolPresentation,
  tileClass
} from './presentation.mjs';
import {SOURCE_FORMAT_APP,SOURCE_FORMAT_OPTIONS} from './link-policy.mjs';
import defaultStoreUrls from './extension-stores.json' with { type: 'json' };

export const escapeHTML = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
const e = escapeHTML;

export const appPath = (app, fixed = true) =>
  '/apps/' + app.id + (fixed ? '/versions/' + app.version : '') + '/';
export const collectionPath = col =>
  '/collections/' + col.id + '/revisions/' + col.revision + '/';
export const installPath = subject =>
  subject.kind === 'app'
    ? '/install/' + subject.marketId + '/versions/' + subject.version + '/'
    : '/install/collections/' + subject.collectionId + '/revisions/' + subject.revision + '/';

const appSubject = app => ({ kind: 'app', marketId: app.id, version: app.version });
const tag = label => '<span class="tag">' + e(label) + '</span>';
const policyLabel = policy =>
  policy === 'preinstalled' ? '预装默认' : policy === 'optional' ? '可选扩展' : null;

function iconTile(toolId, size = '') {
  const meta = toolPresentation(toolId);
  const svg = meta?.icon || FALLBACK_ICON;
  const cls = ['app-icon-tile', tileClass(toolId), size].filter(Boolean).join(' ');
  return '<span class="' + cls + '" aria-hidden="true">' + svg + '</span>';
}

const appControls = () =>
  '<button type="button" class="button" data-return-review hidden>返回同一审阅</button>';

const missingPackage = '<p class="notice">此固定版本暂无可下载的应用包。</p>';
const withdrawnPackage = '<p class="notice">此固定版本已撤回，安装和下载已停止。</p>';

function packageDownload(subject, release, { byRequest, direct }) {
  const filename = subject.marketId.split('/').at(-1) + '-' + subject.version + '.opendesk-tool.json';
  const visibility = byRequest ? 'hidden data-direct-download="query"' : direct ? 'data-direct-download' : 'hidden';
  return '<a class="package-download" ' + visibility +
    ' data-package-download href="' + e(release.packagePath) +
    '" download="' + e(filename) + '" title="下载此版本应用包">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/></svg>下载应用包</a>';
}

function configurationLinkActions(app,quickSettings){
  if(app.downloadable===false||!/^[a-f0-9]{64}$/.test(app.sha256))return '';
  const path=appPath(app);
  const optionLink=(choice,setting,label)=>'<a class="button" data-configuration-option data-setting-label="'+e(setting)+
    '" href="'+e(path+'#configure='+choice)+'">'+e(label)+'</a>';
  const group=(label,links)=>'<div class="primary-action" role="group" aria-label="'+e(label)+'">'+
    '<span class="minor">'+e(label)+'</span>'+links+'</div>';
  let links=quickSettings.map(setting=>group(setting.label,setting.options.map(option=>
    optionLink(setting.id+':'+option.id,setting.label,option.label)).join(''))).join('');
  if(app.id===SOURCE_FORMAT_APP)links+=group('Markdown 来源格式',Object.entries(SOURCE_FORMAT_OPTIONS).map(([choice,label])=>
    optionLink(choice,'Markdown 来源格式',label)).join(''));
  return links ? '<div class="primary-action" data-market-link="configure" data-sha256="' + e(app.sha256) + '">' + links +
    '<button type="button" class="button" data-apply-configuration hidden></button>' +
    '<p class="minor app-install-feedback" data-market-link-status role="status" hidden></p></div>' : '';
}

const extensionGuide = (storeUrls = defaultStoreUrls, appUrl = '') =>
  '<div class="extension-guide" data-extension-guide' + (appUrl ? ' data-app-url="' + e(appUrl) + '"' : '') + '>' +
  '<p class="minor" data-extension-steps>请在桌面版 Chrome 或 Microsoft Edge 中打开此页，安装 GrayDove 后回到此页刷新。</p>' +
  '<div class="extension-guide-actions">' +
  '<a data-extension-store="chrome" href="' + e(storeUrls.chrome) + '" class="button primary" target="_blank" rel="noopener noreferrer">在 Chrome 应用商店安装 GrayDove</a>' +
  '<a data-extension-store="edge" href="' + e(storeUrls.edge) + '" class="button primary" target="_blank" rel="noopener noreferrer">在 Microsoft Edge 加载项安装 GrayDove</a>' +
  '<button type="button" class="button primary" data-copy-market-url hidden>复制网址</button></div>' +
  '<p class="minor" data-copy-market-status role="status"></p>' +
  '<textarea data-market-url aria-label="完整页面网址" readonly rows="2" hidden></textarea>' +
  '<details data-browser-downloads hidden><summary>还没有合适的浏览器？</summary>' +
  '<p class="minor">先下载桌面浏览器，打开原网址后，再从商店安装 GrayDove 扩展。</p>' +
  '<div class="extension-guide-actions">' +
  '<a data-browser-download="edge" href="https://www.microsoft.com/edge/download" target="_blank" rel="noopener noreferrer">下载 Microsoft Edge</a>' +
  '<a data-browser-download="chrome" href="https://www.google.cn/chrome/" target="_blank" rel="noopener noreferrer">下载 Google Chrome</a>' +
  '</div></details></div>';

const extensionConnectionPanel = storeUrls =>
  '<div class="extension-connection"><p id="extension-connection" role="status">安装应用需要 GrayDove</p>' +
  '<div id="extension-downloads">' + extensionGuide(storeUrls) + '</div></div>';

const cardExtensionDownloads = (storeUrls, app) =>
  '<div data-card-extension-downloads hidden>' + extensionGuide(storeUrls, appPath(app)) + '</div>';

const scriptsHelp = '<a href="/how-to-install/#user-scripts" target="_blank" rel="noopener">如何开启「允许用户脚本」</a>';

function appInstallAction(subject, { release, quickInstallAvailable, capabilities = [], storeUrls, requiresUserScripts, downloadByRequest = false }) {
  const hasRelease = release?.marketId === subject.marketId && release.version === subject.version;
  const linkControls = hasRelease && /^[a-f0-9]{64}$/.test(release.sha256);
  const canAutoInstall = linkControls && quickInstallAvailable;
  const download = hasRelease ? packageDownload(subject, release, {
    byRequest: downloadByRequest, direct: linkControls && !canAutoInstall
  }) : '';
  const automaticAction = canAutoInstall
    ? '<a class="button" role="link" data-quick-install href="' + e(appPath({ id: subject.marketId, version: subject.version }) + '?install=1') + '">自动安装</a>'
    : '<button type="button" class="button review-required" disabled aria-describedby="install-method">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>自动安装</button>';
  const reviewPermissions = capabilities.filter(code => !['storage.local', 'user.export'].includes(code))
    .map(code => capabilityMeta(code).label).join('、');
  const method = canAutoInstall ? '此版本无需额外权限，可选择自动安装。'
    : requiresUserScripts ? '含网页脚本，请点「安装」在侧边栏确认权限。'
    : reviewPermissions ? '需要额外权限，请点「安装」在侧边栏确认。'
    : '请点「安装」，在 OpenDesk 侧边栏核对版本、来源和能力后确认。';
  return '<div class="primary-action" data-app-install' + (linkControls
    ? ' data-market-link="install" data-sha256="' + e(release.sha256) + '" data-review-permissions="' + e(reviewPermissions) + '"'
    : '') + '>' +
    '<div class="app-install-buttons" role="group" aria-label="应用安装选项">' +
    '<button type="button" class="button primary" id="open-review" data-install-review-controls data-subject="' +
    e(JSON.stringify(subject)) + '" title="在 OpenDesk 侧边栏确认后安装">安装</button>' +
    automaticAction + '</div><p class="minor" id="install-method">' + method + '</p>' + appControls() +
    '<p id="handoff-state" class="minor" role="status" hidden></p>' +
    (linkControls ? '<p class="minor app-install-feedback" data-market-link-status role="status" hidden></p>' : '') +
    (linkControls ? '<div class="app-install-buttons">' +
      '<button type="button" class="button" data-check-quick-install hidden>核对安装结果</button>' +
      '<button type="button" class="button primary" data-open-quick-install hidden>在侧边栏打开</button></div>' : '') +
    extensionConnectionPanel(storeUrls) +
    (canAutoInstall ? '<div class="app-install-buttons" data-connection-recovery hidden>' +
      '<button type="button" class="button" data-connection-retry>重新连接并重试</button></div>' : '') +
    '<div class="package-actions">' + download + (requiresUserScripts ? scriptsHelp : '') +
    (download ? '<a href="/how-to-install/#import-package" data-package-import-help hidden>手动导入帮助</a>' : '') + '</div>' +
    '</div>';
}

export function layout({
  title,
  description,
  body,
  path,
  channel,
  origin = channel.origin,
  section = 'apps',
  installSubject = null,
  clientRevision = null,
  alternateDevOrigin = null
}) {
  const canonical = origin ? origin + path : null;
  const navItems = [
    ['apps', '/', '应用'],
    ['collections', '/collections/', '套装'],
    ['help', '/how-to-install/', '安装帮助']
  ];
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + e(title) + ' · OpenDesk 应用市场</title><meta name="description" content="' + e(description) + '">' +
    '<meta name="color-scheme" content="light dark"><meta name="referrer" content="no-referrer">' +
    (channel.enabled ? '<meta name="opendesk" content="opendesk.market.intent.v1">' : '') +
    (alternateDevOrigin ? '<meta name="opendesk-dev-market-fallback" content="' + e(alternateDevOrigin) + '">' : '') +
    '<meta property="og:title" content="' + e(title) + '"><meta property="og:description" content="' + e(description) + '">' +
    (canonical ? '<link rel="canonical" href="' + e(canonical) + '"><meta property="og:url" content="' + e(canonical) + '">' : '') +
    (channel.enabled && installSubject?.kind === 'app' && (origin || channel.mode === 'production')
      ? '<link rel="opendesk-install" href="' + e((channel.mode === 'production' && channel.discovery === 'runtime-v1' ? '' : origin) + installPath(installSubject)) + '">' : '') +
    '<link rel="stylesheet" href="/design-tokens.css"><link rel="stylesheet" href="/market.css">' +
    '<script type="module" src="/client.js' + (clientRevision ? '?v=' + e(clientRevision) : '') + '"></script></head><body>' +
    '<a class="skip-link" href="#content">跳到内容</a>' +
    '<header class="site-header"><div class="shell header-inner">' +
    '<a class="brand" href="/">' + BRAND_ICON + '<span>OpenDesk <small>应用市场</small></span></a>' +
    '<nav class="main-nav" aria-label="市场导航">' +
    navItems.map(([key, url, label]) =>
      '<a href="' + url + '"' + (section === key ? ' aria-current="' + (path === url ? 'page' : 'location') + '"' : '') + '>' +
      label + '</a>'
    ).join('') +
    '</nav>' +
    '<div class="header-tools"><form class="search-box" id="market-search" role="search" action="/">' +
    '<svg class="search-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="8.8" cy="8.8" r="5.5"/><path d="M13 13l4 4" stroke-linecap="round"/></svg>' +
    '<label class="sr-only" for="app-search">查找应用</label>' +
    '<input id="app-search" class="search-input" type="search" name="q" placeholder="搜索扩展、能力或站点…" autocomplete="off">' +
    '<kbd id="search-kbd" class="search-kbd" aria-hidden="true">/</kbd>' +
    '<button id="search-clear" class="search-clear" type="button" aria-label="清空搜索" hidden>×</button>' +
    '</form></div>' +
    '</div></header>' +
    '<main id="content" class="shell" tabindex="-1">' + body + '</main>' +
    '<footer class="site-footer"><div class="shell footer-inner">' +
    '<div class="footer-copy">' +
    '<p>安装链接会核对此固定版本：扩展内已验证、仅使用本地存储或导出且不含特权组件的应用可直接安装；其他权限或安装包请在 OpenDesk 侧边栏审核。安装结果显示在当前网页，安装后从侧边栏「扩展」打开。侧边栏未打开时，点击浏览器工具栏的 GrayDove（OpenDesk Browser）图标。打开面板不会批准安装。</p>' +
    (origin ? '<p class="minor">市场发布来源（Origin）：' + e(origin) + '。来源地址不表示官方认证。</p>' : '') +
    (channel.mode === 'development'
      ? '<p class="minor">开发市场，可与配套的本地浏览器扩展使用，无需先发布网站或上架商店。</p>' : '') +
    '</div>' +
    '<div class="footer-links" aria-label="底部导航">' +
    '<a href="/">全部应用</a><a href="/collections/">固定套装</a><a href="/how-to-install/">安装帮助</a>' +
    '</div>' +
    '</div></footer></body></html>';
}

function card(app, index, storeUrls) {
  const cat = marketCategory(app);
  const meta = toolPresentation(app.toolId);
  const caps = app.capabilities || [];
  const surfaces = app.surfaces || [];
  const features = app.features || [];
  const capLabels = caps.map(code => capabilityMeta(code).label);
  const searchTerms = [
    app.title,
    app.toolId,
    app.category,
    cat,
    meta?.tagline,
    ...(meta?.aliases || []),
    app.summary,
    app.sites,
    ...surfaces,
    ...features,
    ...caps,
    ...capLabels
  ].filter(Boolean).join(' ').toLowerCase();
  const policy = policyLabel(app.installationPolicy);
  return '<article class="card app-card" data-category="' + e(cat) +
    '" data-search="' + e(searchTerms) +
    '" data-title="' + e(app.title) +
    '" data-caps="' + caps.length +
    '" data-bytes="' + (Number(app.bytes) || 0) +
    '" data-order="' + index + '">' +
    '<div class="card-head">' + iconTile(app.toolId) +
    '<div class="card-title-wrap">' +
    '<h3 class="card-heading"><a class="card-title" href="' + appPath(app, false) + '">' + e(app.title) + '</a></h3>' +
    '<div class="card-meta-row">' +
    '<span>' + e(cat) + '</span>' +
    (surfaces[0] ? '<span>' + e(surfaces[0]) + '</span>' : '') +
    (policy === '预装默认' ? '<span>' + e(policy) + '</span>' : '') +
    '<span>v' + e(app.version) + '</span>' +
    '</div></div></div>' +
    '<p class="card-desc">' + e(app.summary) + '</p>' +
    '<div class="card-actions"><div class="card-action-row">' +
    '<button type="button" class="button soft app-install-button" aria-label="安装到浏览器：' + e(app.title) + '" data-open-review data-subject="' +
    e(JSON.stringify(appSubject(app))) + '">安装到浏览器</button>' +
    '</div>' +
    appControls() +
    '<p class="minor app-install-feedback" data-handoff-state role="status" hidden></p>' +
    cardExtensionDownloads(storeUrls, app) +
    '</div></article>';
}

function renderSpotlight() {
  const art = MARKET_ARTWORK.hero;
  return '<section class="spotlight" aria-labelledby="spotlight-heading">' +
    '<div class="spotlight-copy">' +
    '<h1 id="spotlight-heading">扩展你的浏览器</h1>' +
    '<p class="lead spotlight-desc">发现适合阅读、写作和自动化的扩展。</p>' +
    '<div class="spotlight-actions">' +
    '<a class="button primary" href="#catalog">浏览扩展</a>' +
    '<a class="spotlight-help" href="/how-to-install/">如何安装 <span aria-hidden="true">›</span></a>' +
    '</div></div>' +
    '<div class="spotlight-media">' +
    '<img src="' + e(art.src) + '" width="' + art.width + '" height="' + art.height + '" alt="' + e(art.alt) + '" fetchpriority="high" decoding="async">' +
    '</div></section>';
}

function renderEditorialStrip() {
  return '<section class="editorial-section" aria-labelledby="editorial-heading">' +
    '<h2 id="editorial-heading" class="section-title">精选专题</h2>' +
    '<div class="editorial-grid">' +
    EDITORIAL_STORIES.map(story => {
      const inner = '<div class="editorial-media">' +
        '<img src="' + e(story.artwork.src) + '" width="' + story.artwork.width + '" height="' + story.artwork.height + '" alt="" loading="lazy" decoding="async">' +
        '</div><div class="editorial-body">' +
        '<span class="editorial-title">' + e(story.title) + '</span>' +
        '<span class="editorial-cta">' + e(story.cta) + ' <span aria-hidden="true">›</span></span>' +
        '</div>';
      if (story.href) {
        return '<a class="editorial-card" href="' + e(story.href) + '">' + inner + '</a>';
      }
      return '<button type="button" class="editorial-card editorial-trigger" data-quick-filter="' + e(story.filter) + '">' + inner + '</button>';
    }).join('') +
    '</div></section>';
}

export function home(apps, { storeUrls } = {}) {
  const counts = Object.fromEntries(
    MARKET_CATEGORIES.map(cat => [
      cat,
      cat === '全部' ? apps.length : apps.filter(app => marketCategory(app) === cat).length
    ])
  );
  return '<div id="market-discovery">' + renderSpotlight() + renderEditorialStrip() + '</div>' +
    '<section id="catalog" class="catalog-section" aria-labelledby="catalog-heading" tabindex="-1">' +
    '<div class="catalog-toolbar">' +
    '<div class="catalog-topline"><h2 id="catalog-heading" class="section-title">扩展目录</h2>' +
    '<div class="toolbar-right">' +
    '<p id="search-results" class="minor result-summary" role="status">' + apps.length + ' 个应用</p>' +
    '<select id="app-sort" class="sort-select" aria-label="排序方式">' +
    '<option value="recommended">推荐排序</option>' +
    '<option value="name">按名称 A-Z</option>' +
    '<option value="caps">按能力项数量</option>' +
    '<option value="bytes">按包体积从小到大</option>' +
    '</select>' +
    '</div></div>' +
    '<div class="filters" role="group" aria-label="应用分类">' +
    MARKET_CATEGORIES.map((cat, i) =>
      '<button type="button" class="filter-pill" data-filter="' + e(cat) + '" aria-pressed="' + !i + '">' +
      e(cat) + ' <span class="filter-count">' + counts[cat] + '</span></button>'
    ).join('') +
    '</div></div>' +
    '<div class="cards">' + apps.map((app, i) => card(app, i, storeUrls)).join('') + '</div>' +
    '<section id="no-results" class="empty-state" aria-labelledby="no-results-title" hidden>' +
    '<h3 id="no-results-title">没有匹配的应用</h3>' +
    '<p>试试其他名称、能力关键词，或重置筛选。</p>' +
    '<button type="button" class="button primary" data-reset-filters>重置筛选与搜索</button>' +
    '</section></section>';
}

function stageMockup(app, preview) {
  const v = preview.variant;
  if (v === 'toc' || v === 'toc-float') {
    const headings = ['1. 核心架构设计', '2. 权限隔离原则', '3. 侧边栏交互体验', '4. 离线快照导出'];
    return '<div class="mock-workspace">' +
      '<div class="mock-page">' +
      headings.map((h, i) =>
        '<div class="mock-toc-slide" data-toc-slide="' + i + '"' + (i > 0 ? ' hidden' : '') + '>' +
        '<h3>' + e(h) + '</h3>' +
        '<p>点击右侧目录节点可切换对应章节预览位置。</p>' +
        '<div class="mock-skeleton"><span class="sk-92"></span><span class="sk-84"></span><span class="sk-68"></span></div>' +
        '</div>'
      ).join('') +
      '</div><div class="mock-sidebar">' +
      '<div class="mock-sidebar-title">' + (v === 'toc-float' ? '网页悬浮目录' : 'OpenDesk 侧栏 · 目录') + '</div>' +
      headings.map((h, i) =>
        '<button type="button" class="mock-chip mock-toc-btn" data-toc-jump="' + i + '" aria-pressed="' + (i === 0) + '">' + e(h) + '</button>'
      ).join('') +
      '</div></div>';
  }
  if (v === 'markdown' || v === 'clip') {
    return '<div class="mock-workspace"><div class="mock-page">' +
      '<h3># ' + e(app.title) + ' · Markdown 源稿</h3>' +
      '<p><code>## 摘要 · 本地编辑与纯净正文提纯 · 支持即时导出 .md 文件</code></p>' +
      '<div class="mock-skeleton"><span class="sk-78"></span><span class="sk-62"></span></div></div>' +
      '<div class="mock-sidebar"><div class="mock-sidebar-title">实时渲染视图</div>' +
      '<div class="mock-chip"><strong>摘要</strong><div class="minor">本地编辑与纯净正文提纯</div></div>' +
      '<div class="mock-chip">✓ 一键复制 / 导出 .md</div></div></div>';
  }
  if (v === 'cookie') {
    return '<div class="mock-workspace"><div class="mock-page">' +
      '<h3>已授权站点 · example.opendesk.dev</h3>' +
      '<p>支持查看、编辑属性、切换测试账号快照与导出 JSON / Header。</p>' +
      '<div class="mock-chip mock-gap"><code>session_id</code> · SameSite=Lax · HttpOnly</div>' +
      '<div class="mock-chip mock-gap-sm"><code>locale</code> = <code>zh-CN</code> · Secure</div></div>' +
      '<div class="mock-sidebar"><div class="mock-sidebar-title">账号快照切换</div>' +
      '<div class="mock-chip">● 调试账号 A（当前）</div>' +
      '<div class="mock-chip">○ 访客只读快照</div>' +
      '<div class="mock-chip">↓ 导出 JSON / Netscape</div></div></div>';
  }
  if (v === 'time' || v === 'time-line' || v === 'focus' || v === 'focus-block') {
    return '<div class="mock-workspace"><div class="mock-page">' +
      '<h3>' + e(app.title) + ' · 今日统计与专注守护</h3>' +
      '<p>所有使用记录仅留存本机存储；达到娱乐限额后温和提醒。</p>' +
      '<div class="mock-list-stack">' +
      '<div class="mock-chip">开发文档 · 48 分钟 (62%)</div>' +
      '<div class="mock-chip">AI 工具 · 22 分钟 (28%)</div></div></div>' +
      '<div class="mock-sidebar"><div class="mock-sidebar-title">控制面板</div>' +
      '<div class="mock-chip">状态：本机统计中</div>' +
      '<div class="mock-chip">专注守护：已就绪</div>' +
      '<div class="mock-chip">导出：CSV / JSON</div></div></div>';
  }
  const previewItems = (toolPresentation(app.toolId)?.features || []).slice(0, 3);
  return '<div class="mock-workspace"><div class="mock-page">' +
    '<h3>' + e(preview.label) + ' · ' + e(app.title) + '</h3>' +
    '<p>' + e(preview.caption) + '</p>' +
    '<div class="mock-skeleton"><span class="sk-88"></span><span class="sk-74"></span><span class="sk-55"></span></div></div>' +
    '<div class="mock-sidebar"><div class="mock-sidebar-title">' + e(preview.surface) + '</div>' +
    (previewItems.length
      ? previewItems.map(f => '<div class="mock-chip">✓ ' + e(f.title) + '</div>').join('')
      : (app.features || []).slice(0, 3).map(f => '<div class="mock-chip">✓ ' + e(f) + '</div>').join('')) +
    '</div></div>';
}

function renderStage(app, previews) {
  return '<div class="stage-tabs"><div class="stage-tab-list" role="group" aria-label="切换预览视图">' +
    previews.map((p, idx) =>
      '<button type="button" class="stage-tab" data-stage-tab="' + idx + '" aria-pressed="' + (idx === 0) + '">' +
      e(p.label) + '</button>'
    ).join('') +
    '</div><div class="stage-arrows">' +
    '<button type="button" class="button btn-sm" data-stage-prev aria-label="上一视图">←</button>' +
    '<button type="button" class="button btn-sm" data-stage-next aria-label="下一视图">→</button>' +
    '</div></div>' +
    '<div class="stage-body">' +
    previews.map((p, idx) =>
      '<div class="stage-panel" data-stage-panel="' + idx + '"' + (idx > 0 ? ' hidden' : '') + '>' +
      '<div class="mock-browser"><div class="mock-chrome">' +
      '<span class="mock-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<span>' + e(p.surface) + '视图 · ' + e(app.title) + '</span>' +
      '<span>' + (idx + 1) + ' / ' + previews.length + '</span>' +
      '</div>' + stageMockup(app, p) + '</div>' +
      '<p class="stage-caption">' + e(p.caption) + '</p>' +
      '</div>'
    ).join('') +
    '</div><p class="sr-only" data-stage-status role="status"></p>';
}

function renderAppPreview(app, media, previews) {
  if (!media && !previews.length) return '';
  const screenshot = media
    ? '<figure><figcaption>' + e(media.caption) + '</figcaption><div class="screenshot-frame">' +
      '<img src="' + e(media.src) + '" width="' + media.width + '" height="' + media.height + '" alt="' + e(media.alt) + '" decoding="async"></div></figure>'
    : '';
  const stage = previews.length ? renderStage(app, previews) : '';
  const demoLabel = '界面示意（非实机截图）';
  return '<section class="stage-card" aria-labelledby="preview-heading">' +
    '<div class="preview-heading"><h2 id="preview-heading">界面预览</h2>' +
    (media
      ? '<a class="button btn-sm" href="' + e(media.src) + '">查看原图 <span aria-hidden="true">↗</span></a>'
      : '<span class="minor">' + demoLabel + '</span>') + '</div>' +
    (media ? '<div class="screenshot">' + screenshot + '</div>' : '') +
    (stage && media ? '<details class="preview-demo"><summary>' + demoLabel + '</summary>' + stage + '</details>' : stage) +
    '</section>';
}

export function appDetail(app, { current, media = null, quickSettings = [], release = null, quickInstallAvailable = false, storeUrls, requiresUserScripts } = {}) {
  const subject = appSubject(app);
  const archived = !current || current.version !== app.version;
  const cat = marketCategory(app);
  const meta = toolPresentation(app.toolId);
  const policy = policyLabel(app.installationPolicy);
  const caps = app.capabilities || [];
  const surfaces = app.surfaces || [];
  const features = !app.useCatalogFeatures && meta?.features?.length ? meta.features : (app.features || []).map(title => ({ title }));
  const configuration = configurationLinkActions(app, quickSettings);

  return '<nav class="breadcrumb" aria-label="面包屑导航">' +
    '<a class="back-link" href="/">‹ 所有应用</a></nav><div class="detail-columns">' +
    '<section class="card app-hero-card" aria-labelledby="app-title">' +
    '<div class="app-hero-body">' + iconTile(app.toolId, 'lg') +
    '<div class="app-hero-info">' +
    '<div class="hero-badges"><span class="badge badge-cat">' + e(cat) + '</span>' +
    (policy ? '<span class="badge">' + e(policy) + '</span>' : '') +
    '</div>' +
    '<h1 id="app-title">' + e(app.title) + '</h1>' +
    (!archived && meta?.tagline ? '<p class="app-hero-tagline">' + e(meta.tagline) + '</p>' : '') +
    '<p class="lead app-hero-desc">' + e(archived ? app.description : app.summary) + '</p>' +
    '<div class="tags">' + surfaces.map(tag).join('') + '</div>' +
    '</div></div></section>' +
    '<aside class="detail-rail" aria-label="安装信息">' +
    '<section class="card install-card install-action-panel">' +
    '<div class="install-card-head"><h2>' + (archived ? '历史版本' : '安装应用') + '</h2><span class="badge">v' + e(app.version) + '</span></div>' +
    (app.downloadable === false
      ? (app.withdrawn ? withdrawnPackage : missingPackage)
      : appInstallAction(subject, { release, quickInstallAvailable, capabilities: caps, storeUrls, requiresUserScripts, downloadByRequest: true })) +
    (archived && current ? '<a class="minor current-version-link" href="' + appPath(current, false) + '">查看当前版本 v' + e(current.version) + ' <span aria-hidden="true">→</span></a>' : '') +
    '</section>' + (configuration ? '<section class="card"><h2>应用配置</h2>' + configuration + '</section>' : '') + '</aside>' +
    '<div class="stack detail-main">' +
    renderAppPreview(app, media, archived ? [] : meta?.previews || []) +
    (!archived && features.length ? '<section class="card features-panel"><h2>用它可以做什么</h2>' +
      '<div class="feature-grid">' + features.map(({ title, detail }) =>
        '<div class="feature-box"><h3>' + e(title) + '</h3>' + (detail ? '<p>' + e(detail) + '</p>' : '') + '</div>'
      ).join('') + '</div></section>' : '') +
    '<section class="card perms-panel"><h2>使用范围与权限</h2>' +
    '<div class="sites-box"><div class="minor">适用站点与运行范围</div><p class="sites-text">' + e(app.sites) + '</p>' +
    '<div class="tags">' + surfaces.map(tag).join('') + '</div></div>' +
    (caps.length
      ? '<ul class="perm-list">' + caps.map(code => {
          const info = capabilityMeta(code);
          return '<li class="perm-item"><div><strong>' + e(info.label === code ? '其他权限' : info.label) + '</strong>' +
            '<p>' + e(info.desc) + '</p></div><span class="badge badge-cat">' + e(info.scope) + '</span></li>';
        }).join('') + '</ul>'
      : '<p class="minor">此版本无需额外敏感权限。</p>') +
    '</section>' +
    (app.id === 'opendesk/ai-vip-share'
      ? '<section class="card vip-link-info"><h2>专属链接领取</h2><p>收到服务方的专属链接后，可在本应用详情继续原领取意图；已有应用复用，未安装时需要在 OpenDesk 可信界面审阅。安装和领取分别确认，不会静默安装 Chrome 扩展。</p><p class="minor">当前仅支持明确授权的开发演示链接。正式商业权益、生产 HTTPS 发布和网站会员身份尚未开放；结果未知时查询原事务，不会重复核销。</p></section>'
      : '') +
    '</div></div>';
}

export function collectionList(collections, { apps = [] } = {}) {
  const ids = [...new Set(collections.map(row => row.id))];
  const art = MARKET_ARTWORK.reading;
  return '<section class="page-hero-banner hero"><div class="page-hero-copy">' +
    '<p class="eyebrow">COLLECTIONS · 固定套装</p>' +
    '<h1>一起使用，更顺手。</h1>' +
    '<p class="lead">每个套装固定成员和版本，安装前逐项核对，避免版本漂移与隐式替换。</p></div>' +
    '<div class="page-hero-media">' +
    '<img src="' + e(art.src) + '" width="' + art.width + '" height="' + art.height + '" alt="' + e(art.alt) + '" decoding="async">' +
    '</div></section>' +
    '<div class="collection-stack">' + ids.map(id => {
      const rows = collections.filter(row => row.id === id).sort((a, b) => b.revision - a.revision);
      const current = rows[0];
      return '<article class="card collection-card"><div class="collection-head"><div>' +
        '<div class="hero-badges"><span class="badge badge-cat">固定组合</span>' +
        '<span class="badge">当前 revision ' + current.revision + ' · ' + current.members.length + ' 款应用</span></div>' +
        '<h2><a href="' + collectionPath(current) + '">' + e(current.title) + '</a></h2>' +
        '<p class="minor">' + e(current.description) + '</p></div>' +
        '<a class="button primary" href="' + collectionPath(current) + '">查看 revision ' + current.revision + '</a></div>' +
        '<div class="member-grid">' + current.members.map(member => {
          const toolId = member.id.replace(/^opendesk\//, '');
          const matched = apps.find(a => a.id === member.id);
          return '<a class="member-card" href="' + appPath({ id: member.id, version: member.version }) + '">' +
            iconTile(toolId, 'sm') +
            '<div class="member-info"><strong>' + e(matched?.title || toolId) + '</strong>' +
            '<span class="minor">固定版本 v' + e(member.version) + '</span></div>' +
            '<span class="pick-arrow" aria-hidden="true">→</span></a>';
        }).join('') + '</div>' +
        '<div class="rev-strip"><span class="minor">历史修订：</span><div class="actions">' +
        rows.map(row => '<a class="rev-pill" href="' + collectionPath(row) + '">revision ' + row.revision + '</a>').join('') +
        '</div></div></article>';
    }).join('') + '</div>';
}

export function collectionDetail(col, { releases, current, storeUrls }) {
  return '<a class="back-link back-btn" href="/collections/">← 所有套装</a>' +
    '<section class="card detail-heading collection-hero"><div>' +
    '<p class="eyebrow">固定套装 · REVISION ' + col.revision + '</p>' +
    '<h1>' + e(col.title) + '</h1>' +
    '<p class="lead">' + e(col.description) + '</p></div></section>' +
    '<div class="member-grid member-detail-grid">' + col.members.map(member => {
      const release = releases.find(row => row.id === member.id && row.version === member.version);
      const live = current.find(row => row.id === member.id && row.version === member.version);
      const toolId = member.id.replace(/^opendesk\//, '');
      return '<article class="card member">' +
        '<div class="member-card-head">' + iconTile(toolId, 'sm') +
        '<div><h2>' + (release ? '<a href="' + appPath(release) + '">' + e(release.packageTitle) + '</a>' : e(member.id)) + '</h2>' +
        '<p class="minor">固定版本 v' + e(member.version) + '</p></div></div>' +
        '<p class="minor">' + (live ? '本次扩展源码提供该发行。实际安装状态只在扩展中核对。' : '当前扩展源码未提供此固定版本；不会用其他版本代替。') + '</p>' +
        (release?.withdrawn ? withdrawnPackage : release
          ? '<div class="primary-action">' +
            '<button type="button" class="button primary app-install-button" data-open-review data-subject="' +
            e(JSON.stringify(appSubject(release))) + '">安装到浏览器</button>' +
            appControls() +
            '<p class="minor app-install-feedback" data-handoff-state role="status" hidden></p>' + cardExtensionDownloads(storeUrls, release) + '</div>'
          : '') +
        '</article>';
    }).join('') + '</div>' +
    '<p class="notice">请在各成员卡片或详情页逐个点击「安装到浏览器」，在 OpenDesk 侧边栏安装面板 中核对并确认安装。</p>';
}

export function installPage(subject, title, { release = null, unavailable = false, withdrawn = false, quickInstallAvailable = false, storeUrls } = {}) {
  const isApp = subject.kind === 'app';
  const backHref = isApp
    ? appPath({ id: subject.marketId, version: subject.version })
    : collectionPath({ id: subject.collectionId, revision: subject.revision });
  return '<a class="back-link back-btn" href="' + backHref + '">← 返回详情</a>' +
    '<section class="install-layout"><div class="page-hero"><p class="eyebrow">安装交接</p>' +
    '<h1>' + e(title) + '</h1><p class="lead">' +
    (isApp ? '固定版本 v' + e(subject.version) : '固定 revision ' + subject.revision) + '</p></div>' +
    '<ol class="steps step-grid"><li class="step-card"><div class="step-num" aria-hidden="true">1</div><h3>网站发起请求</h3><p>传递应用标识与固定版本信息。</p></li>' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">2</div><h3>OpenDesk 审阅并确认</h3><p>核对来源（Origin）、摘要与能力后批准或取消。</p></li>' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">3</div><h3>在 OpenDesk 侧边栏打开使用</h3><p>按需打开使用，不自动扩权运行。</p></li></ol>' +
    '<section class="card"><h2>在 OpenDesk 中确认安装</h2>' +
    (unavailable ? (withdrawn ? withdrawnPackage : missingPackage) : isApp
      ? appInstallAction(subject, { release, quickInstallAvailable, storeUrls })
      : '<p>你可以在可信安装小窗核对来源、版本和能力。网站不会批准权限，也不会自动运行应用。</p><div class="primary-action">' +
    '<button type="button" class="button primary" id="open-review" data-subject="' + e(JSON.stringify(subject)) + '">' +
    '打开 OpenDesk 安装审阅</button>' +
    appControls() +
    '<p id="handoff-state" role="status">准备好后点击上方按钮。</p>' +
    '<a href="/how-to-install/">安装帮助</a>' +
    extensionConnectionPanel(storeUrls) +
    '</div>') + '</section></section>';
}

export function helpPage({ storeUrls } = {}) {
  const art = MARKET_ARTWORK.install;
  return '<section class="page-hero-banner hero"><div class="page-hero-copy">' +
    '<p class="eyebrow">GET STARTED · 安装指南</p>' +
    '<h1>在浏览器中，安装并使用应用。</h1>' +
    '<p class="lead">网页市场独立运行。安装应用需要 OpenDesk Browser 浏览器扩展，无需安装、启动或配对 OpenDesk 桌面应用。</p></div>' +
    '<div class="page-hero-media">' +
    '<img src="' + e(art.src) + '" width="' + art.width + '" height="' + art.height + '" alt="' + e(art.alt) + '" decoding="async">' +
    '</div></section>' +
    '<ol class="step-grid help-steps">' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">1</div><h3>准备桌面版浏览器扩展</h3><p>在同一个人资料中安装并启用 OpenDesk Browser，无需桌面程序配对。</p></li>' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">2</div><h3>网页发起安装审阅</h3><p>点击「安装到浏览器」仅向扩展传递选定版本与来源信息。</p></li>' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">3</div><h3>侧边栏核对后打开使用</h3><p>核对能力与版本后确认，在 OpenDesk 侧边栏按需打开。</p></li>' +
    '</ol>' +
    '<div class="help-grid"><section class="card"><h2>从网页发起安装</h2>' +
    '<p>在应用详情点击「安装」，在 OpenDesk 侧边栏核对版本、来源和能力后确认。「自动安装」仅适用于 GrayDove 内置且无需额外权限的版本。按钮置灰时，请点击「安装」或查看<a href="#import-package">手动导入说明</a>。</p>' +
    '<p>OpenDesk 从已配置的市场来源下载固定版本，核对来源、摘要、身份与能力，再调用原安装器。应用可独立新增和升级，无需重新编译或安装主扩展。发起审阅不表示已安装；网页成功回执仅说明本次事务完成，当前安装与使用请在 OpenDesk 侧边栏核对。</p></section>' +
    '<section class="card" id="import-package"><h2>手动导入应用包</h2>' +
    '<ol><li>在应用详情页网址末尾加上 <code>?download=1</code> 并打开，点击「下载应用包」，保存 <code>.opendesk-tool.json</code> 文件。</li>' +
    '<li>从浏览器工具栏打开 GrayDove 侧边栏，进入「扩展 → 更多 → 导入扩展…」，选择保存的 JSON 文件。</li>' +
    '<li>核对应用名称、版本和权限，点击「确认安装」。完成后回到「扩展」打开该应用。</li></ol>' +
    '<p class="minor">如果网页仍在等待安装回执，先点「核对安装结果」。已安装的应用可直接从侧边栏打开。</p></section>' +
    '<section class="card" id="user-scripts"><h2>开启「允许用户脚本」</h2>' +
    '<p>连播助手等应用需要这个开关才能在网页上运行。开关对整个 GrayDove 扩展生效，网站访问权限仍需单独确认。</p>' +
    '<ol><li>在桌面版 Chrome 138 或更高版本中，确认已安装并启用 GrayDove。' +
    extensionConnectionPanel(storeUrls) + '</li>' +
    '<li data-user-scripts-settings><span id="user-scripts-manual">从 Chrome 菜单进入「扩展程序 → 管理扩展程序 → GrayDove → 详情」。</span> ' +
    '<a data-open-user-scripts-settings hidden>直接打开 GrayDove 扩展设置</a>' +
    '<p class="minor" data-user-scripts-settings-status role="status"></p>' +
    '<p data-user-scripts-settings-address hidden>将以下地址复制到浏览器地址栏并按回车键。<br><code></code></p></li>' +
    '<li>在扩展详情页手动开启「允许用户脚本」。</li>' +
    '<li>返回 GrayDove 侧边栏。<ul>' +
    '<li>如果<strong>正在安装应用</strong>，点击「重新检测」，核对网站访问范围后确认安装。</li>' +
    '<li>如果<strong>应用已安装</strong>，无需重装。点击「检查网页功能」，或前往「扩展 → 更多 → 网页功能帮助」进行检查。检查通过后，保存未提交的内容并刷新目标网页。</li></ul></li></ol></section>' +
    '<section class="card"><h2>点击安装后没有出现审阅？</h2><ul>' +
    '<li>请直接在桌面版 Chrome 或 Microsoft Edge 的标签页中打开市场。</li>' +
    '<li>核对同一个人资料中的 OpenDesk Browser 浏览器扩展已安装并启用，再使用本市场地址。</li>' +
    '<li>若审阅请求已保留，点击浏览器工具栏中的 OpenDesk Browser 图标继续；不要启动桌面程序。</li>' +
    '</ul><p>等待回执超时不代表扩展一定未安装。结果未知时仅核对原事务回执；如需返回，请点击「返回同一审阅」。刷新、返回页面仅恢复未结束的原事务回执，不自动弹窗或安装。取消后再次显式安装会发起新审阅。</p></section>' +
    '<section class="card"><h2>权限、离线与更新</h2>' +
    '<p>侧栏应用按需打开。网页功能会在已授权且符合规则的页面自动运行。敏感权限与网站访问仍遵守原有检查，缺少必要权限时请在使用入口授权。</p>' +
    '<p>离线工具及其数据保存在本机。更新保留原有数据；代码回退不意味着应用数据一定能回退，使用前请按工具自身能力备份。</p></section></div>';
}
