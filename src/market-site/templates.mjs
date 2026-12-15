// Server-rendered presentation only. No installer, registry, or privileged SDK.
import {
  BRAND_ICON,
  FALLBACK_ICON,
  MARKET_CATEGORIES,
  MARKET_ARTWORK,
  EDITORIAL_STORIES,
  marketCategory,
  categoryArtwork,
  capabilityMeta,
  toolPresentation,
  tileClass
} from './presentation.mjs';
import {isPrivateMarketOrigin} from '../marketplace/lan-origin.js';
import {SOURCE_FORMAT_APP,SOURCE_FORMAT_OPTIONS} from './link-policy.mjs';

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

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return '0 B';
  return (n / 1024).toFixed(1) + ' KB (' + n + ' B)';
}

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

function packageDownload(subject, release) {
  if (!release || release.marketId !== subject.marketId || release.version !== subject.version) return missingPackage;
  const filename = subject.marketId.split('/').at(-1) + '-' + subject.version + '.opendesk-tool.json';
  return '<div class="primary-action package-download">' +
    '<a class="button" data-package-download href="' + e(release.packagePath) + '" download="' + e(filename) + '">下载此版本应用包</a>' +
    '<p class="minor">应用包 · v' + e(subject.version) + ' · ' + formatBytes(release.bytes) + '</p>' +
    '<a href="/how-to-install/#import-package">安装帮助：获取 GrayDove 并导入应用包</a></div>';
}

function detailLinkActions(app,quickSettings,release){
  if(app.downloadable===false||!/^[a-f0-9]{64}$/.test(app.sha256))return '';
  const path=appPath(app);
  const reviewPermissions=(app.capabilities||[]).filter(code=>!['storage.local','user.export'].includes(code))
    .map(code=>capabilityMeta(code).label).join('、');
  const block=(action,content)=>'<div class="primary-action" data-market-link="'+action+'" data-sha256="'+e(app.sha256)+'"'+
    (action==='install'?' data-review-permissions="'+e(reviewPermissions)+'"':'')+'>'+
    content+'<p class="minor app-install-feedback" data-market-link-status role="status" hidden></p></div>';
  const install=block('install',
    '<a class="button" data-quick-install href="'+e(path+'?install=1')+'">此版本的安装链接</a>'+
    '<button type="button" class="button" data-check-quick-install hidden>核对安装结果</button>'+
    '<button type="button" class="button primary" data-open-quick-install hidden>在侧边栏打开</button>');
  const optionLink=(choice,setting,label)=>'<a class="button" data-configuration-option data-setting-label="'+e(setting)+
    '" href="'+e(path+'#configure='+choice)+'">'+e(label)+'</a>';
  const group=(label,links)=>'<div class="primary-action" role="group" aria-label="'+e(label)+'">'+
    '<span class="minor">'+e(label)+'</span>'+links+'</div>';
  let links=quickSettings.map(setting=>group(setting.label,setting.options.map(option=>
    optionLink(setting.id+':'+option.id,setting.label,option.label)).join(''))).join('');
  if(app.id===SOURCE_FORMAT_APP)links+=group('Markdown 来源格式',Object.entries(SOURCE_FORMAT_OPTIONS).map(([choice,label])=>
    optionLink(choice,'Markdown 来源格式',label)).join(''));
  return install+packageDownload(appSubject(app),release)+
    (links?block('configure',links+'<button type="button" class="button" data-apply-configuration hidden></button>'):'');
}

const handoffDiagnostics = (card = false) =>
  '<details ' + (card ? 'data-handoff-details' : 'id="handoff-details"') + ' hidden>' +
  '<summary>安装诊断信息</summary><p ' + (card ? 'data-handoff-code' : 'id="handoff-code"') +
  ' class="digest"></p><a href="/how-to-install/">安装帮助</a></details>';

const handoffAction = (subject, label) =>
  '<div class="primary-action" data-install-review-controls><button type="button" class="button primary" id="open-review" data-subject="' +
  e(JSON.stringify(subject)) + '">' + e(label) + '</button>' +
  appControls() +
  '<p id="handoff-state" class="minor" role="status">' +
  (subject.kind === 'app'
    ? '网页仅发起审阅；请在 OpenDesk 侧边栏安装面板 中确认安装；如面板未打开，点击 OpenDesk Browser 浏览器扩展的工具栏图标继续安装。打开面板不表示已批准，安装后请在 OpenDesk 侧边栏打开使用。'
    : '在扩展中审阅并确认；安装后由你打开。') +
  '</p>' +
  '<a class="minor" href="' + installPath(subject) + '">安装交接说明</a></div>' +
  handoffDiagnostics();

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
  navCounts = null,
  alternateDevOrigin = null
}) {
  const canonical = origin ? origin + path : null;
  const navItems = [
    ['apps', '/', '应用', navCounts?.apps],
    ['collections', '/collections/', '套装', navCounts?.collections],
    ['help', '/how-to-install/', '安装帮助', null]
  ];
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + e(title) + ' · OpenDesk 应用市场</title><meta name="description" content="' + e(description) + '">' +
    '<meta name="color-scheme" content="light dark"><meta name="referrer" content="no-referrer">' +
    (alternateDevOrigin ? '<meta name="opendesk-dev-market-fallback" content="' + e(alternateDevOrigin) + '">' : '') +
    '<meta property="og:title" content="' + e(title) + '"><meta property="og:description" content="' + e(description) + '">' +
    (canonical ? '<link rel="canonical" href="' + e(canonical) + '"><meta property="og:url" content="' + e(canonical) + '">' : '') +
    (channel.enabled && origin && installSubject?.kind === 'app'
      ? '<link rel="opendesk-install" href="' + e(origin + installPath(installSubject)) + '">' : '') +
    '<link rel="stylesheet" href="/design-tokens.css"><link rel="stylesheet" href="/market.css">' +
    '<script type="module" src="/client.js' + (clientRevision ? '?v=' + e(clientRevision) : '') + '"></script></head><body>' +
    '<a class="skip-link" href="#content">跳到内容</a>' +
    '<header class="site-header"><div class="shell header-inner">' +
    '<a class="brand" href="/">' + BRAND_ICON + '<span>OpenDesk <small>应用市场</small></span></a>' +
    '<nav class="main-nav" aria-label="市场导航">' +
    navItems.map(([key, url, label, count]) =>
      '<a href="' + url + '"' + (section === key ? ' aria-current="page"' : '') + '>' +
      label + (Number.isFinite(count) ? '<span class="nav-count">' + count + '</span>' : '') + '</a>'
    ).join('') +
    '</nav>' +
    '<div class="header-tools"><div class="search-box">' +
    '<svg class="search-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="8.8" cy="8.8" r="5.5"/><path d="M13 13l4 4" stroke-linecap="round"/></svg>' +
    '<label class="sr-only" for="app-search">查找应用</label>' +
    '<input id="app-search" class="search-input" type="search" placeholder="搜索扩展、能力或站点…" autocomplete="off">' +
    '<kbd id="search-kbd" class="search-kbd" aria-hidden="true">/</kbd>' +
    '<button id="search-clear" class="search-clear" type="button" aria-label="清空搜索" hidden>×</button>' +
    '</div></div>' +
    '</div></header>' +
    '<main id="content" class="shell" tabindex="-1">' + body + '</main>' +
    '<footer class="site-footer"><div class="shell footer-inner">' +
    '<div class="footer-copy">' +
    '<p>安装链接会核对此固定版本：扩展内已验证、仅使用本地存储或导出且不含特权组件的应用可直接安装；其他权限或安装包请在 OpenDesk 侧边栏审核。安装结果显示在当前网页，安装后从侧边栏「扩展」打开。侧边栏未打开时，点击 Chrome 工具栏的 GrayDove（OpenDesk Browser）图标。</p>' +
    '<p class="minor">市场地址：' + e(channel.origin) + '。地址本身不表示官方认证。</p>' +
    (channel.mode === 'development'
      ? '<p class="minor">开发市场，可与配套的本地浏览器扩展使用，无需先发布网站或上架商店。</p>' : '') +
    '</div>' +
    '<div class="footer-links" aria-label="底部导航">' +
    '<a href="/">全部应用</a><a href="/collections/">固定套装</a><a href="/how-to-install/">安装帮助</a>' +
    '</div>' +
    '</div></footer></body></html>';
}

function card(app, index) {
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
    app.summary,
    app.sites,
    ...surfaces,
    ...features,
    ...caps,
    ...capLabels
  ].filter(Boolean).join(' ').toLowerCase();
  const visibleCaps = caps.slice(0, 2);
  const extraCaps = caps.length - visibleCaps.length;
  const policy = policyLabel(app.installationPolicy);
  return '<article class="card app-card" data-category="' + e(cat) +
    '" data-search="' + e(searchTerms) +
    '" data-title="' + e(app.title) +
    '" data-caps="' + caps.length +
    '" data-bytes="' + (Number(app.bytes) || 0) +
    '" data-order="' + index + '">' +
    '<div class="card-head">' + iconTile(app.toolId) +
    '<div class="card-title-wrap"><div class="card-title-row">' +
    '<h2 class="card-heading"><a class="card-title" href="' + appPath(app, false) + '">' + e(app.title) + '</a></h2>' +
    '<span class="card-version">v' + e(app.version) + '</span>' +
    '</div><div class="card-meta-row">' +
    '<span class="badge badge-cat">' + e(cat) + '</span>' +
    (surfaces[0] ? '<span class="badge">' + e(surfaces[0]) + '</span>' : '') +
    (policy === '预装默认' ? '<span class="badge badge-subtle">预装默认</span>' : '') +
    '</div></div></div>' +
    (meta?.tagline ? '<p class="card-tagline">' + e(meta.tagline) + '</p>' : '') +
    '<p class="card-desc">' + e(app.summary) + '</p>' +
    '<div class="card-caps" aria-label="能力摘要">' +
    (visibleCaps.length
      ? visibleCaps.map(code => '<span class="cap-chip">' + e(capabilityMeta(code).label) + '</span>').join('') +
        (extraCaps > 0 ? '<span class="cap-chip cap-chip-more">+' + extraCaps + ' 项</span>' : '')
      : '<span class="cap-chip">无额外能力声明</span>') +
    '</div>' +
    '<div class="card-actions"><div class="card-action-row">' +
    '<button type="button" class="button primary app-install-button" data-open-review data-subject="' +
    e(JSON.stringify(appSubject(app))) + '">安装到浏览器</button>' +
    '<a class="button detail-link" href="' + appPath(app, false) + '">查看应用 <span aria-hidden="true">→</span></a>' +
    '</div>' +
    appControls() +
    '<p class="minor app-install-feedback" data-handoff-state role="status" hidden></p>' +
    handoffDiagnostics(true) +
    '</div></article>';
}

function renderSpotlight(apps) {
  const preferred = ['reading-toc', 'markdown-workbench', 'webflow']
    .map(toolId => apps.find(app => app.toolId === toolId))
    .filter(Boolean);
  const picks = preferred.length ? preferred : apps.slice(0, 3);
  const art = MARKET_ARTWORK.hero;
  return '<section class="spotlight" aria-labelledby="spotlight-heading">' +
    '<div class="spotlight-copy">' +
    '<p class="eyebrow">OPENDESK APPS · ' + apps.length + ' 款本地优先扩展</p>' +
    '<h1 id="spotlight-heading">把网页阅读、笔记整理与工作流留在可控侧边栏</h1>' +
    '<p class="lead spotlight-desc">阅读、记笔记、整理想法。选择需要的应用，点击「安装到浏览器」，在 OpenDesk 侧边栏安装面板 中核对版本、来源与能力后确认安装。</p>' +
    '<div class="spotlight-actions">' +
    '<a class="button primary" href="/collections/">浏览固定套装</a>' +
    '<a class="button" href="/how-to-install/">三步安装说明</a>' +
    '</div>' +
    '<ul class="trust-strip" aria-label="安全与本地特性">' +
    '<li><span class="trust-dot" aria-hidden="true"></span>侧边栏审阅确认</li>' +
    '<li><span class="trust-dot" aria-hidden="true"></span>按站点独立授权</li>' +
    '<li><span class="trust-dot" aria-hidden="true"></span>核心数据留存本机</li>' +
    '</ul></div>' +
    '<div class="spotlight-visual">' +
    '<div class="spotlight-media">' +
    '<img src="' + e(art.src) + '" width="' + art.width + '" height="' + art.height + '" alt="' + e(art.alt) + '" fetchpriority="high" decoding="async">' +
    '<div class="spotlight-media-scrim" aria-hidden="true"></div>' +
    '<div class="spotlight-dock" aria-label="精选焦点应用">' +
    picks.map(app =>
      '<a class="dock-pill" href="' + appPath(app, false) + '">' +
      iconTile(app.toolId, 'xs') +
      '<span class="dock-pill-text"><strong>' + e(app.title) + '</strong><small>v' + e(app.version) + '</small></span>' +
      '<span class="dock-arrow" aria-hidden="true">→</span></a>'
    ).join('') +
    '</div></div></div></section>';
}

function renderEditorialStrip(counts) {
  return '<section class="editorial-section" aria-labelledby="editorial-heading">' +
    '<div class="section-head"><h2 id="editorial-heading">精选场景专题</h2>' +
    '<p class="minor">按高频工作流探索组合套装与精选分类</p></div>' +
    '<div class="editorial-grid">' +
    EDITORIAL_STORIES.map(story => {
      const countText = story.filter && Number.isFinite(counts[story.filter])
        ? ' · ' + counts[story.filter] + ' 款'
        : '';
      const inner = '<div class="editorial-media">' +
        '<img src="' + e(story.artwork.src) + '" width="' + story.artwork.width + '" height="' + story.artwork.height + '" alt="' + e(story.artwork.alt) + '" loading="lazy" decoding="async">' +
        '<span class="editorial-badge">' + e(story.badge + countText) + '</span>' +
        '</div><div class="editorial-body">' +
        '<h3>' + e(story.title) + '</h3>' +
        '<p>' + e(story.summary) + '</p>' +
        '<span class="editorial-cta">' + e(story.cta) + ' <span aria-hidden="true">→</span></span>' +
        '</div>';
      if (story.href) {
        return '<a class="editorial-card" href="' + e(story.href) + '">' + inner + '</a>';
      }
      return '<button type="button" class="editorial-card editorial-trigger" data-quick-filter="' + e(story.filter) + '">' + inner + '</button>';
    }).join('') +
    '</div></section>';
}

export function home(apps) {
  const counts = Object.fromEntries(
    MARKET_CATEGORIES.map(cat => [
      cat,
      cat === '全部' ? apps.length : apps.filter(app => marketCategory(app) === cat).length
    ])
  );
  return renderSpotlight(apps) +
    renderEditorialStrip(counts) +
    '<section id="catalog" class="catalog-section" aria-label="查找应用">' +
    '<div class="catalog-toolbar">' +
    '<div class="filters" role="group" aria-label="应用分类">' +
    MARKET_CATEGORIES.map((cat, i) =>
      '<button type="button" class="filter-pill" data-filter="' + e(cat) + '" aria-pressed="' + !i + '">' +
      e(cat) + ' <span class="filter-count">' + counts[cat] + '</span></button>'
    ).join('') +
    '</div>' +
    '<div class="toolbar-right">' +
    '<p id="search-results" class="minor result-summary" role="status">' + apps.length + ' 个应用</p>' +
    '<label class="sr-only" for="app-sort">排序方式</label>' +
    '<select id="app-sort" class="sort-select" aria-label="排序方式">' +
    '<option value="recommended">推荐排序</option>' +
    '<option value="name">按名称 A-Z</option>' +
    '<option value="caps">按能力项数量</option>' +
    '<option value="bytes">按包体积从小到大</option>' +
    '</select>' +
    '</div></div>' +
    '<div class="cards">' + apps.map((app, i) => card(app, i)).join('') + '</div>' +
    '<section id="no-results" class="empty-state" role="status" hidden>' +
    '<h2>没有匹配的应用</h2>' +
    '<p>没有匹配的应用，试试其他名称或选择「全部」。</p>' +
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

function renderStageCard(app, previews) {
  return '<section class="stage-card" aria-label="交互界面示意图">' +
    '<div class="stage-tabs"><div class="stage-tab-list" role="group" aria-label="切换预览视图">' +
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
    '</div>' +
    '<div class="stage-footer"><span>界面布局示意图（非实机截图）</span><span>支持多视图切换</span></div>' +
    '</section>';
}

export function appDetail(app, { current, versions = [], media = null, fixed = true, quickSettings = [], release = null } = {}) {
  const subject = appSubject(app);
  const archived = !current || current.version !== app.version;
  const cat = marketCategory(app);
  const meta = toolPresentation(app.toolId);
  const policy = policyLabel(app.installationPolicy);
  const caps = app.capabilities || [];
  const surfaces = app.surfaces || [];
  const features = app.features || [];

  const heroArt = categoryArtwork(cat);

  return '<div class="breadcrumb">' +
    '<a class="back-link back-btn" href="/">← 所有应用</a>' +
    '<nav class="crumb-trail" aria-label="面包屑导航">' +
    '<a href="/">应用</a><span aria-hidden="true">/</span>' +
    '<span>' + e(cat) + '</span><span aria-hidden="true">/</span>' +
    '<strong class="crumb-current">' + e(app.title) + '</strong></nav></div>' +
    '<div class="detail-columns"><div class="stack detail-main">' +
    '<section class="card app-hero-card detail-heading">' +
    '<div class="app-hero-cover" aria-hidden="true">' +
    '<img src="' + e(heroArt.src) + '" width="' + heroArt.width + '" height="' + heroArt.height + '" alt="" decoding="async">' +
    '<div class="app-hero-cover-fade"></div></div>' +
    '<div class="app-hero-body">' + iconTile(app.toolId, 'lg') +
    '<div class="app-hero-info">' +
    '<div class="hero-badges"><p class="eyebrow">' + e(app.category) + ' · 应用</p>' +
    (policy ? '<span class="badge">' + e(policy) + '</span>' : '') +
    '<span class="badge ' + (archived ? 'badge-warn' : 'badge-good') + '">v' + e(app.version) + (archived ? ' · 历史版本' : ' · 当前推荐') + '</span>' +
    '</div>' +
    '<h1>' + e(app.title) + '</h1>' +
    (!archived && meta?.tagline ? '<p class="app-hero-tagline">' + e(meta.tagline) + '</p>' : '') +
    '<p class="lead app-hero-desc">' + e(archived ? app.description : app.summary) + '</p>' +
    '<div class="tags">' + surfaces.map(tag).join('') + tag('v' + app.version) + '</div>' +
    '</div></div></section>' +
    (archived
      ? '<aside class="notice">历史固定版本。此页面保留已记录的发布信息；能否安装取决于市场是否提供该版本的可核验包；不会替换成其他版本。' +
        (current ? ' <a href="' + appPath(current, false) + '">查看当前推荐版本 v' + e(current.version) + '</a>' : '') +
        '</aside>'
      : '') +
    (media
      ? '<figure class="card screenshot"><a class="screenshot-image" href="' + e(media.src) + '" aria-label="查看' + e(app.title) + '完整原图">' +
        '<img src="' + e(media.src) + '" width="' + media.width + '" height="' + media.height + '" alt="' + e(media.alt) + '" decoding="async"></a>' +
        '<figcaption>' + e(media.caption) + ' <a href="' + e(media.src) + '">查看原图</a></figcaption></figure>'
      : '') +
    (!archived && meta?.previews?.length ? renderStageCard(app, meta.previews) : '') +
    '<section class="card features-panel"><h2>用它可以做什么</h2>' +
    (archived
      ? '<p>' + e(app.description) + '</p>'
      : meta?.features?.length
        ? '<div class="feature-grid">' + meta.features.map(f =>
            '<div class="feature-box"><h3>' + e(f.title) + '</h3><p>' + e(f.detail) + '</p></div>'
          ).join('') + '</div>'
        : '<ul>' + features.map(f => '<li>' + e(f) + '</li>').join('') + '</ul>') +
    '</section>' +
    '<section class="card perms-panel"><h2>在哪里使用与能力声明</h2>' +
    '<div class="sites-box"><div class="minor">适用站点与运行范围</div><p class="sites-text">' + e(app.sites) + '</p>' +
    '<div class="tags">' + surfaces.map(tag).join('') + '</div></div>' +
    (caps.length
      ? '<ul class="perm-list">' + caps.map(code => {
          const info = capabilityMeta(code);
          return '<li class="perm-item"><div><strong>' + e(info.label) + ' <code>' + e(code) + '</code></strong>' +
            '<p>' + e(info.desc) + '</p></div><span class="badge badge-cat">' + e(info.scope) + '</span></li>';
        }).join('') + '</ul>'
      : '<p class="minor">此版本未声明额外敏感能力，仅在基础扩展沙箱内运行。</p>') +
    '</section>' +
    (app.id === 'opendesk/ai-vip-share'
      ? '<section class="card"><h2>专属链接领取</h2><p>收到服务方的专属链接后，可在本应用详情继续原领取意图；已有应用复用，未安装时需要在 OpenDesk 可信界面审阅。安装和领取分别确认，不会静默安装 Chrome 扩展。</p><p class="minor">当前仅支持明确授权的开发演示链接。正式商业权益、生产 HTTPS 发布和网站会员身份尚未开放；结果未知时查询原事务，不会重复核销。</p></section>'
      : '') +
    '<section class="card steps-panel"><h2>安装与授权</h2><ol class="step-grid">' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">1</div><h3>发起审阅</h3><p>点击安装到浏览器，在 OpenDesk 侧边栏安装面板 中核对版本、来源（Origin）和所需能力；如面板未打开，点击 OpenDesk Browser 浏览器扩展的工具栏图标继续安装。</p></li>' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">2</div><h3>确认安装</h3><p>确认安装，由 OpenDesk Browser 浏览器扩展完成；请在 OpenDesk 侧边栏打开使用。</p></li>' +
    '<li class="step-card"><div class="step-num" aria-hidden="true">3</div><h3>按需授权</h3><p>敏感权限与网站访问仍遵守原有检查；缺少必要权限时，按使用入口提示授权。</p></li>' +
    '</ol><p class="minor">已授权的正常使用沿用原许可。可离线使用的工具不依赖市场网站。</p></section>' +
    '</div>' +
    '<aside class="stack detail-rail" aria-label="安装与版本信息">' +
    '<section class="card install-card install-action-panel">' +
    '<div class="install-card-head"><strong>版本 v' + e(app.version) + '</strong>' +
    '<span class="badge ' + (archived ? 'badge-warn' : 'badge-good') + '">' + (archived ? '历史固定版本' : '当前推荐') + '</span></div>' +
    '<div class="primary-action">' +
    (app.downloadable === false
      ? (app.withdrawn ? withdrawnPackage : missingPackage)
      : handoffAction(subject, '安装到浏览器') + detailLinkActions(app,quickSettings,release)) +
    '</div></section>' +
    '<section class="card version-panel"><h2>应用信息</h2><dl class="meta-kv">' +
    '<dt>运行位置</dt><dd>' + e(surfaces.join('、')) + '</dd>' +
    '<dt>版本</dt><dd>v' + e(app.version) + '</dd>' +
    '<dt>本次分发</dt><dd>从市场独立下载固定版本</dd>' +
    '</dl>' +
    (versions.length
      ? '<div class="version-switch-block"><h3 class="version-heading">版本记录 (' + versions.length + ')</h3>' +
        (versions.length > 1
          ? '<label class="sr-only" for="version-select">切换固定版本</label>' +
            '<select id="version-select" class="sort-select version-select" aria-label="切换固定版本">' +
            versions.map(row =>
              '<option value="' + appPath(row) + '"' + (row.version === app.version ? ' selected' : '') + '>' +
              'v' + e(row.version) + (row.version === current?.version ? '（当前推荐）' : '') + ' · ' + formatBytes(row.bytes) +
              '</option>'
            ).join('') + '</select>'
          : '') +
        '<ul class="version-list">' + versions.map(row =>
          '<li><a href="' + appPath(row) + '"' + (row.version === app.version ? ' aria-current="page"' : '') + '>v' + e(row.version) + '</a>' +
          (row.version === current?.version ? '<span class="badge badge-good">当前推荐</span>' : '') +
          (row.version === app.version && row.version !== current?.version ? '<span class="badge badge-warn">当前查看</span>' : '') +
          '<span class="minor">' + formatBytes(row.bytes) + '</span></li>'
        ).join('') + '</ul>' +
        (!fixed ? '<p class="minor">此链接展示当前推荐版本；固定版本链接保持其发布身份。</p>' : '') +
        '</div>'
      : '') +
    '</section>' +
    '<details class="card tech-details" id="tech-details"><summary>发行技术信息</summary><dl class="meta-kv">' +
    '<dt>应用 ID</dt><dd><code>' + e(app.id) + '</code></dd>' +
    '<dt>制品 SHA-256</dt><dd class="copy-row"><code class="digest">' + e(app.sha256) + '</code>' +
    '<button type="button" class="button btn-sm" data-copy-sha="' + e(app.sha256) + '">复制</button></dd>' +
    '<dt>制品大小</dt><dd>' + e(formatBytes(app.bytes)) + '</dd>' +
    '<dt>能力声明</dt><dd>' + e(caps.join('、') || '无') + '</dd>' +
    '</dl><p class="minor">摘要用于比对发行字节。信任来自经安装的扩展与受控发布流程；摘要不等于远程签名或全面安全审核。</p></details>' +
    '</aside></div>';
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

export function collectionDetail(col, { releases, current }) {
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
            '<p class="minor app-install-feedback" data-handoff-state role="status" hidden></p></div>'
          : '') +
        '</article>';
    }).join('') + '</div>' +
    '<p class="notice">请在各成员卡片或详情页逐个点击「安装到浏览器」，在 OpenDesk 侧边栏安装面板 中核对并确认安装。</p>';
}

export function installPage(subject, title, { release = null, unavailable = false, withdrawn = false } = {}) {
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
    (unavailable ? (withdrawn ? withdrawnPackage : missingPackage) : '<p>' +
    (isApp
      ? '网页只发起审阅。请在 OpenDesk 侧边栏安装面板 中核对版本、来源（Origin）和能力，确认或取消安装；返回网页可核对原安装事务的进度与结果。如面板未打开，点击 OpenDesk Browser 浏览器扩展的工具栏图标继续安装；打开面板不表示已批准。网站不会批准权限，也不会自动运行应用。'
      : '你可以在可信安装小窗核对来源、版本和能力。网站不会批准权限，也不会自动运行应用。') +
    '</p><div class="primary-action">' +
    '<button type="button" class="button primary" id="open-review" data-subject="' + e(JSON.stringify(subject)) + '">' +
    (isApp ? '安装到浏览器' : '打开 OpenDesk 安装审阅') + '</button>' +
    appControls() +
    '<p id="handoff-state" role="status">准备好后点击上方按钮。</p>' +
    '<a href="/how-to-install/">安装帮助</a>' +
    '<details id="handoff-details" hidden><summary>技术信息</summary><p id="handoff-code" class="digest"></p></details>' +
    '</div>') + (isApp && !unavailable ? packageDownload(subject, release) : '') + '</section></section>';
}

export function helpPage(channel, lanExtension = null) {
  const lan = channel.origin && isPrivateMarketOrigin(new URL(channel.origin));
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
    '<div class="help-grid"><section class="card" id="import-package"><h2>获取 GrayDove 并导入应用包</h2>' +
    '<p>请使用支持扩展安装交接的桌面版 Chrome，在访问市场的同一个人资料中安装并启用 OpenDesk Browser。已安装的用户直接选择应用即可，无需连接或配对。</p>' +
    (channel.mode === 'production'
      ? (channel.enabled && channel.acquireUrl
        ? '<p><a class="button primary" href="' + e(channel.acquireUrl) + '" rel="noreferrer">在 Chrome Web Store 获取或更新 GrayDove</a></p>' +
          '<p class="minor">市场地址 <code>' + e(channel.origin) + '</code>。请在 <code>chrome://extensions</code> 核对 GrayDove 已启用，扩展 ID 为 <code class="digest">' + e(channel.extensionId) + '</code>。</p>'
        : '<p class="minor">此市场尚未启用商店版网页安装。请联系市场维护者核对正式市场地址和配套 GrayDove 版本。</p>')
      : '') +
    (lan && lanExtension
      ? '<p><a class="button primary" href="' + e(lanExtension.path) + '" download>下载局域网配套 GrayDove（ZIP）</a></p>' +
        '<p>向市场维护者核对 ZIP 的 SHA-256，然后解压。在用于本市场的桌面版 Chrome 个人资料中打开 <code>chrome://extensions</code>，启用开发者模式，选择「加载已解压的扩展程序」，打开含 <code>manifest.json</code> 的 <code>extension</code> 文件夹。</p>'
      : '') +
    (channel.mode === 'development'
      ? (lan
        ? (lanExtension ? '' : '<p>请向市场维护者获取局域网配套 GrayDove，在测试用 Chrome 个人资料中加载。</p>') +
          '<p class="minor">适用地址 <code>' + e(channel.origin) + '</code>。在 <code>chrome://extensions</code> 核对扩展已启用。本市场指定的扩展 ID 为 <code class="digest">' + e(channel.extensionId) + '</code>。</p>'
        : '<details><summary>本地开发诊断</summary><p>在已加载 <code>dist/development</code> 的 Chrome 窗口打开市场。在 <code>chrome://extensions</code> 核对扩展已启用。本市场指定的扩展 ID 为 <code class="digest">' + e(channel.extensionId) + '</code>。</p></details>')
      : '') +
    '<ol><li>在应用详情或安装页点「下载此版本应用包」，保存 <code>.opendesk-tool.json</code> 文件。</li>' +
    '<li>从 Chrome 工具栏打开 GrayDove 侧边栏，进入「扩展 → 更多 → 导入扩展…」，选择保存的 JSON 文件。</li>' +
    '<li>核对应用名称、版本和权限，点击「确认安装」。完成后回到「扩展」打开该应用。</li></ol>' +
    '<p class="minor">如果网页仍在等待安装回执，先点「核对安装结果」。已安装的应用可直接从侧边栏打开。</p></section>' +
    '<section class="card"><h2>2. 从网页发起安装</h2>' +
    '<p>从本网站选择应用，点击「安装到浏览器」。网页仅发起审阅；在 OpenDesk 侧边栏安装面板 中核对版本、来源（Origin）与能力后确认或取消。如面板未打开，点击 OpenDesk Browser 浏览器扩展的工具栏图标继续安装；打开面板不表示已批准。返回网页可核对原安装事务的进度与结果；请在 OpenDesk 侧边栏打开使用。</p>' +
    '<p>OpenDesk 从已配置的市场来源下载固定版本，核对来源、摘要、身份与能力，再调用原安装器。' +
    (lan ? '局域网构建支持扩展内已登记的固定版本。' : '应用可独立新增和升级，无需重新编译或安装主扩展。') +
    '发起审阅不表示已安装；网页成功回执仅说明本次事务完成，当前安装与使用请在 OpenDesk 侧边栏核对。</p></section>' +
    '<section class="card"><h2>点击安装后没有出现审阅？</h2><ul>' +
    '<li>请在桌面版 Chrome 的顶层网页中打开市场。</li>' +
    '<li>核对同一个人资料中的 OpenDesk Browser 浏览器扩展已安装并启用，再使用本市场地址。</li>' +
    '<li>若审阅请求已保留，点击浏览器工具栏中的 OpenDesk Browser 图标继续；不要启动桌面程序。</li>' +
    '</ul><p>等待回执超时不代表扩展一定未安装。结果未知时仅核对原事务回执；如需返回，请点击「返回同一审阅」。刷新、返回页面仅恢复未结束的原事务回执，不自动弹窗或安装。取消后再次显式安装会发起新审阅。</p></section>' +
    '<section class="card"><h2>权限、离线与更新</h2>' +
    '<p>安装不会自动运行，请在 OpenDesk 侧边栏打开使用。敏感权限与网站访问仍遵守原有检查；缺少必要权限时在原使用入口授权，正常使用复用已有授权。</p>' +
    '<p>离线工具及其数据保存在本机。更新保留原有数据；代码回退不意味着应用数据一定能回退，使用前请按工具自身能力备份。</p></section></div>';
}
