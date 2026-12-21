// Pure presentation metadata for public market pages.
// Never acts as an authority source, release registry, or runtime script.

export const BRAND_ICON = `<svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="24" height="24" rx="7" fill="url(#od-brand-g)"/>
  <path d="M9.5 10.5C9.5 9.4 10.4 8.5 11.5 8.5H16.5C17.6 8.5 18.5 9.4 18.5 10.5V17.5C18.5 18.6 17.6 19.5 16.5 19.5H11.5C10.4 19.5 9.5 18.6 9.5 17.5V10.5Z" stroke="#fff" stroke-width="1.8"/>
  <path d="M14 8.5V19.5M14 13.5H18.5" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>
  <defs><linearGradient id="od-brand-g" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse"><stop stop-color="#365eda"/><stop offset="1" stop-color="#5b7ef0"/></linearGradient></defs>
</svg>`;

export const FALLBACK_ICON = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <rect x="6" y="6" width="20" height="20" rx="5" stroke="currentColor" stroke-width="2"/>
  <path d="M12 16h8M16 12v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
</svg>`;

export const MARKET_CATEGORIES = Object.freeze([
  '全部',
  '效率',
  '阅读',
  '笔记与写作',
  'AI 工具',
  '开发与媒体'
]);

const CATEGORY_OVERRIDES = Object.freeze({
  'opendesk/knowledge-inbox': '笔记与写作',
  'opendesk/webflow': 'AI 工具'
});

export function marketCategory(app) {
  if (CATEGORY_OVERRIDES[app?.id]) return CATEGORY_OVERRIDES[app.id];
  const raw = app?.category;
  if (raw === '阅读') return '阅读';
  if (raw === '笔记' || raw === 'Markdown' || raw === '笔记与写作') return '笔记与写作';
  if (raw === 'AI' || raw === 'AI 工具') return 'AI 工具';
  if (raw === '开发工具' || raw === '媒体' || raw === '开发与媒体') return '开发与媒体';
  return '效率';
}

export const CAPABILITY_LABELS = Object.freeze({
  'page.toc': { label: '章节提取', scope: '需站点授权', desc: '读取已授权网页标题层级，生成可跳转章节目录。' },
  'page.module': { label: '网页模块化注入', scope: '需站点授权', desc: '在已授权页面按规则挂载受控侧边辅助或悬浮控件。' },
  'page.clip': { label: '正文剪藏', scope: '需站点授权', desc: '按用户点击提取授权网页的文章正文、选区与引用链接。' },
  'page.capture': { label: '按需捕获对话', scope: '需站点授权', desc: '仅在用户点击保存时获取当前授权 AI 对话页面内容。' },
  'page.prompts': { label: '输入框插入', scope: '需站点授权', desc: '向已适配 AI 对话输入框插入提示词草稿，不自动发送。' },
  'page.videoSpeed': { label: '视频倍速控制', scope: '需站点授权', desc: '调节已授权页面 HTML5 视频播放倍速并读回实际速率。' },
  'page.mediaDownload': { label: '媒体资源保存', scope: '需站点授权', desc: '识别当前或队列网页视频清晰度并在本机触发下载。' },
  'currentPage.read': { label: '当前页元信息', scope: '需站点授权', desc: '在侧边栏使用或主动关联时读取当前页标题与链接。' },
  'storage.local': { label: '本机存储', scope: '仅本地', desc: '工具配置与离线数据保存在当前浏览器本机存储中。' },
  'knowledge.store': { label: '知识库存储', scope: '仅本地', desc: '在本机收件箱分类保存条目、标签与草稿，默认不上传。' },
  'user.export': { label: '用户主动导出', scope: '主动导出', desc: '仅在用户显式触发时导出 Markdown、JSON 或 CSV 文件。' },
  'tasks.open': { label: '关联任务跳转', scope: '本地联动', desc: '在扩展内部打开或关联对应工作流与任务面板。' },
  'tasks.list': { label: '任务列表读取', scope: '本地联动', desc: '读取当前可信任务列表以供工作流编排与状态核对。' },
  'tasks.run': { label: '受控任务执行', scope: '用户确认', desc: '在已有批准与可信确认边界内触发动态任务执行。' },
  'time.review': { label: '前台时长统计', scope: '需站点授权', desc: '在获得网站与空闲检测授权后本机统计前台非空闲时间。' },
  'focus.control': { label: '专注访问拦截', scope: '需站点授权', desc: '按用户设置的娱乐限额与工作时段限制目标站点访问。' },
  'adblock.control': { label: '规则过滤控制', scope: '需站点授权', desc: '离线阻断广告与跟踪请求，支持白名单与元素屏蔽。' },
  'network': { label: '受控网络请求', scope: '声明外联', desc: '按工具声明范围发起必要网络请求或权益校验。' },
  'browser.tabs': { label: '标签页协调', scope: '按需授权', desc: '读取或切换授权范围所需的标签页上下文与批量队列。' },
  'browser.storage': { label: '扩展存储空间', scope: '仅本地', desc: '保存工具自身的快照、设置与工作区偏好数据。' },
  'browser.contextMenu': { label: '右键菜单入口', scope: '用户触发', desc: '在浏览器右键菜单添加快捷动作，由用户手动点击触发。' },
  'browser.bookmarks.full': { label: '全部书签管理', scope: '敏感权限', desc: '请求完整书签读取权限；修改和删除经可信界面确认。' },
  'browser.proxy.managed': { label: '受管网络代理', scope: '敏感权限', desc: '仅在权益确认与必要授权场景下应用受控网络通道。' },
  'browser.cookies.read': { label: 'Cookie 分区读取', scope: '敏感权限', desc: '读取目标站点的 Cookie 条目或分区状态，按站点授权。' },
  'browser.cookies.values': { label: 'Cookie 值读取', scope: '敏感权限', desc: '在 Cookie Editor 查看与复制编辑场景读取完整 Cookie 值。' },
  'browser.cookies.write': { label: 'Cookie 写入更新', scope: '敏感权限', desc: '在已授权站点的显式操作下修改、新增或切换 Cookie。' },
  'browser.cookies.observe': { label: 'Cookie 变更监听', scope: '敏感权限', desc: '观察已授权站点的 Cookie 状态变化以同步工作区显示。' },
  'browser.cookies.clear': { label: 'Cookie 清理', scope: '敏感权限', desc: '在用户明确确认后清理指定站点的会话 Cookie。' }
});

export function capabilityMeta(code) {
  return CAPABILITY_LABELS[code] || {
    label: code,
    scope: '按需授权',
    desc: '仅在用户明确交互与授权范围内使用该能力。'
  };
}

export const TOOL_PRESENTATION = Object.freeze({
  'ai-knowledge-answers': {
    tagline: '本地知识编辑与来源检索，AI 答案经人工审阅后入库',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7 9.5A3.5 3.5 0 0 1 10.5 6h11A3.5 3.5 0 0 1 25 9.5v8A3.5 3.5 0 0 1 21.5 21H14l-4.5 4v-4H10.5A3.5 3.5 0 0 1 7 17.5v-8Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 10.2l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2Z" fill="currentColor"/></svg>`,
    features: [
      { title: '本地知识条目编辑', detail: '离线维护结构化问答、固定答案与来源引用。' },
      { title: '共享 AI 辅助起草', detail: '调用受控共享 AI 生成候选答案，审阅后才会保留。' },
      { title: '关键词与来源检索', detail: '按主题、引用来源快速定位历史知识条目。' },
      { title: 'Markdown / JSON 导出', detail: '支持将已整理的问答随时导出为便携文件备份。' }
    ],
    previews: [
      { label: '问答检索', surface: '侧边栏', caption: '按来源检索本地问答，快速定位已审阅答案', variant: 'ai' },
      { label: 'AI 审阅起草', surface: '共享 AI', caption: '生成候选回答并对比来源，人工确认后保存', variant: 'ai-draft' },
      { label: '备份导出', surface: '本机导出', caption: '一键导出整理好的知识库快照', variant: 'export' }
    ]
  },
  'reading-toc': {
    tagline: '精准提取网页多级标题，侧栏与悬浮双模式章节跳转',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="6" y="6" width="20" height="20" rx="4" stroke="currentColor" stroke-width="2"/><path d="M10 11h12M13 16h9M13 21h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10.2" cy="16" r="1.3" fill="currentColor"/><circle cx="10.2" cy="21" r="1.3" fill="currentColor"/></svg>`,
    features: [
      { title: '多级标题自动解析', detail: '实时识别 H1–H4 章节结构并高亮当前阅读位置。' },
      { title: '网页悬浮与侧栏联动', detail: '支持切换左侧/右侧悬浮目录或纯侧边栏视图。' },
      { title: '站点例外清单', detail: '按域名保存停用或偏好的目录展示模式。' },
      { title: '键盘快速定位', detail: '点击章节平滑滚动到对应段落并保持焦点清晰。' }
    ],
    previews: [
      { label: '侧栏章节视图', surface: '侧边栏', caption: '长文自动提取层级目录，点击即达对应标题', variant: 'toc' },
      { label: '网页悬浮目录', surface: '页面浮层', caption: '可在左/右侧停靠半透明目录卡片，不遮挡正文', variant: 'toc-float' },
      { label: '站点偏好设置', surface: '规则管理', caption: '按网站保存停用规则与目录折叠层级', variant: 'settings' }
    ]
  },
  'web-markdown-clipper': {
    tagline: '全文剪藏与选区摘录，纯净 Markdown 长期本地归档',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M9 6h10l5 5v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M19 6v5h5" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11 21v-5l2.8 3.2L16.6 16v5M19.8 16v5m0 0-2-2m2 2 2-2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '正文与选区双模式', detail: '智能提纯文章正文或仅剪藏当前划选段落与代码块。' },
      { title: '我的摘录长期库', detail: '本地保存历史剪藏，支持全文搜索与沉浸回看。' },
      { title: '右键快捷摘录', detail: '选中网页内容即可右键直达剪藏，保留来源链接。' },
      { title: '一键复制与导出', detail: '输出整洁 Markdown 文本或打包导出本地备份。' }
    ],
    previews: [
      { label: '正文提纯预览', surface: '侧边栏', caption: '过滤导航与干扰元素，实时渲染纯净 Markdown', variant: 'clip' },
      { label: '我的摘录库', surface: '本机归档', caption: '按关键词搜索已剪藏文章，随时回溯原文地址', variant: 'list' },
      { label: '备份导出', surface: '文件导出', caption: '将单篇或全部摘录导出为标准 .md 文件', variant: 'export' }
    ]
  },
  'quick-notes': {
    tagline: '侧栏随时记录多条本地笔记，按需关联当前网页出处',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M8 6h16a2 2 0 0 1 2 2v11l-7 7H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M19 26v-5a2 2 0 0 1 2-2h5" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10.5 12h11M10.5 16.5h7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    features: [
      { title: '多条笔记快速切换', detail: '侧边栏即时新建、置顶与检索日常随手笔记。' },
      { title: '显式关联网页上下文', detail: '主动点击绑定当前页面标题与 URL，绝不静默采集。' },
      { title: '离线自动保存', detail: '所有笔记保存在本机存储，切换标签页不丢草稿。' },
      { title: '任务中心联动', detail: '可将待办笔记直接关联并打开对应的本地任务面板。' }
    ],
    previews: [
      { label: '侧栏速记', surface: '侧边栏', caption: '一边浏览文档一边在侧栏分条记录想法', variant: 'notes' },
      { label: '关联网页出处', surface: '当前页联动', caption: '主动勾选当前页链接作为笔记引用来源', variant: 'notes-link' },
      { label: '独立大屏编辑', surface: '独立标签页', caption: '在完整标签页中集中整理与搜索全部笔记', variant: 'list' }
    ]
  },
  'markdown-workbench': {
    tagline: '零网页权限依赖的离线 Markdown 双栏编辑与即时预览台',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="4.5" y="7" width="23" height="18" rx="3.5" stroke="currentColor" stroke-width="2"/><path d="M8.5 20V12l3.5 4 3.5-4v8M20.5 12v8m0 0-2.5-2.6m2.5 2.6 2.5-2.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '源码与实时预览', detail: '支持分栏或标签切换查看 Markdown 排版效果。' },
      { title: '本地文件导入导出', detail: '读取本机 .md / .txt 文件编辑后重新导出保存。' },
      { title: '零站点权限负担', detail: '不请求当前网页权限，适合编写私密文档与草稿。' },
      { title: '窄屏自适应排版', detail: '在 360px 侧栏与宽屏标签页下均保持清晰可读。' }
    ],
    previews: [
      { label: '双栏编辑预览', surface: '独立标签页', caption: '左侧编写 Markdown 语法，右侧即时渲染预览', variant: 'markdown' },
      { label: '侧栏紧凑模式', surface: '侧边栏', caption: '随时打开写草稿，支持一键切换预览与源码', variant: 'notes' },
      { label: '导入导出', surface: '本地文件', caption: '直接导出 .md 文档或复制到剪贴板', variant: 'export' }
    ]
  },
  'knowledge-inbox': {
    tagline: '捕获 ChatGPT 精彩回答与个人灵感，标签归档并导出',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 17l3-9h14l3 9v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 17h5.5l1.7 3h5.6l1.7-3H26" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 10.5v4.5m0 0-2-2m2 2 2-2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '按点击保存 AI 回答', detail: '在授权对话页按需保存回答正文、代码与参考图片。' },
      { title: '手动新建与草稿箱', detail: '支持随时手写知识卡片，补充标签与摘要笔记。' },
      { title: '标签分类与筛选', detail: '通过自定义标签快速梳理项目资料与研究线索。' },
      { title: '结构化 Markdown 导出', detail: '将收件箱条目导出为可长期归档的 Markdown 文档。' }
    ],
    previews: [
      { label: '收件箱列表', surface: '侧边栏', caption: '集中查看已保存的对话回答与手动知识条目', variant: 'inbox' },
      { label: '对话页按需保存', surface: 'ChatGPT 页面', caption: '点击单条回答旁保存按钮，确认后收入本机', variant: 'ai' },
      { label: '标签整理与导出', surface: '知识归档', caption: '按标签过滤知识卡片并导出 Markdown', variant: 'export' }
    ]
  },
  'time-review': {
    tagline: '本机回顾前台非空闲网页时长，六分类分钟级时间线',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16.5" r="9.5" stroke="currentColor" stroke-width="2"/><path d="M16 11v5.8l4 2.4M13 4.5h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '六大维度自动归类', detail: '区分开发、阅读、AI、沟通、娱乐等网页使用分布。' },
      { title: '分钟级时间线画布', detail: '可视化回溯全天时间块，识别高频站点切换。' },
      { title: '随时暂停与恢复', detail: '支持一键暂停统计，尊重隐私与离线工作区间。' },
      { title: 'JSON / CSV 导出', detail: '所有明细留在本地，支持导出后自建复盘报表。' }
    ],
    previews: [
      { label: '今日与七天总览', surface: '独立标签页', caption: '清晰展示今日专注分布与各分类时长占比', variant: 'time' },
      { label: '分钟时间线', surface: 'Canvas 图表', caption: '按小时与分钟查看前台活跃网站分布', variant: 'time-line' },
      { label: '站点排行与导出', surface: '本机报表', caption: '查看 Top 访问域名并导出 CSV/JSON', variant: 'export' }
    ]
  },
  'stay-focus': {
    tagline: '本机娱乐站点限额与共享时间预算，Chrome 原生拦截护航',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="10" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="16" r="5.5" stroke="currentColor" stroke-width="1.8"/><circle cx="16" cy="16" r="2" fill="currentColor"/></svg>`,
    features: [
      { title: '娱乐域名每日限额', detail: '为指定网站设定每日或单次可用时长预算。' },
      { title: '共享时间预算池', detail: '多个娱乐站点共用同一配额池，避免分散消耗时间。' },
      { title: '工作时段自动守护', detail: '按周计划开启工作时段，达到阈值后温和拦截提示。' },
      { title: '一键专注模式', detail: '临时开启高强度专注锁定，帮助快速回归核心任务。' }
    ],
    previews: [
      { label: '预算看板', surface: '侧边栏', caption: '实时显示今日剩余娱乐预算与当前专注模式状态', variant: 'focus' },
      { label: '限额与时段规则', surface: '规则设置', caption: '自定义域名组、工作时间表与提醒阈值', variant: 'settings' },
      { label: '温柔拦截提示', surface: '拦截页', caption: '到达限额后展示剩余冷却时间与主动延后确认', variant: 'focus-block' }
    ]
  },
  'adblock': {
    tagline: '离线阻断广告与跟踪器，支持点击屏蔽元素与站点例外',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 5l9 3.6v6.7c0 5.6-3.7 10.1-9 11.7-5.3-1.6-9-6.1-9-11.7V8.6L16 5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12.2 15.8l2.6 2.6 5.2-5.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '离线规则引擎阻断', detail: '无需外部云端依赖，本地拦截常见广告与跟踪脚本。' },
      { title: '点击拾取屏蔽元素', detail: '在页面上可视化框选顽固浮窗或占位容器并生成规则。' },
      { title: '站点一键暂停白名单', detail: '针对依赖广告展示或兼容敏感的网站快速放行。' },
      { title: '本地自动恢复状态', detail: '规则与白名单随扩展同步保留在本机配置中。' }
    ],
    previews: [
      { label: '站点拦截状态', surface: '侧边栏', caption: '查看当前站点已屏蔽请求数与一键开关控制', variant: 'adblock' },
      { label: '元素拾取屏蔽', surface: '网页拾取', caption: '悬停高亮页面冗余元素，点击即可加入本地隐藏规则', variant: 'settings' },
      { label: '例外站点管理', surface: '规则清单', caption: '管理白名单域名与自定义隐藏规则条目', variant: 'list' }
    ]
  },
  'ai-vip-share': {
    tagline: '激活码预检与服务端权益核验，确认后安全应用授权会话',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6.5 11.5L11 16l5-7.5L21 16l4.5-4.5L23.5 23h-15L6.5 11.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 26h13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    features: [
      { title: '激活码状态预检', detail: '提前校验激活码可用性、有效期与可分配权益通道。' },
      { title: '显式确认后应用会话', detail: '由服务端下发临时授权上下文，经确认再写入目标分区。' },
      { title: '最小化 Cookie 隔离', detail: '仅核对 Store/Partition 状态，不读取用户既有 Cookie 值。' },
      { title: '受控网络状态查看', detail: '在侧边栏直观展示当前通道可用性与剩余时长。' }
    ],
    previews: [
      { label: '权益预检面板', surface: '侧边栏', caption: '输入或选择激活码，快速预检当前可用线路', variant: 'ai' },
      { label: '会话核验确认', surface: '授权确认', caption: '清晰展示即将变更的站点分区与有效范围', variant: 'settings' },
      { label: '使用状态监控', surface: '状态栏', caption: '查看已激活线路健康度与一键切换入口', variant: 'list' }
    ]
  },
  'cookie-editor': {
    tagline: '原位编辑 Cookie、多格式导入导出与本机多账号快照切换',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M25.5 16.5A9.5 9.5 0 1 1 16 6.5c.3 2.3 2.1 4.2 4.5 4.4.4 2.3 2.5 4 4.9 4 .1.5.1 1 .1 1.6Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="13" cy="13.5" r="1.4" fill="currentColor"/><circle cx="18.5" cy="19.5" r="1.4" fill="currentColor"/><circle cx="12.5" cy="20" r="1.2" fill="currentColor"/></svg>`,
    features: [
      { title: '全属性原位编辑', detail: '直接修改 Name、Value、Domain、SameSite、HttpOnly 等字段。' },
      { title: '多格式导入与导出', detail: '支持 JSON、Header String 与 Netscape 格式一键转换。' },
      { title: '本机多账号快照', detail: '保存同一站点多个测试账号 Cookie 快照并显式切换。' },
      { title: '受控 URL 自动切换', detail: '按用户配置的测试规则自动切换匹配环境账号配置。' }
    ],
    previews: [
      { label: 'Cookie 实时列表', surface: '侧边栏', caption: '搜索、编辑、复制或删除当前已授权站点 Cookie', variant: 'cookie' },
      { label: '多账号快照切换', surface: '快照管理', caption: '在测试账号 A / B 之间安全保存并切换身份状态', variant: 'list' },
      { label: 'JSON/Header 导出', surface: '调试导出', caption: '一键导出结构化 Cookie JSON 用于接口调试', variant: 'export' }
    ]
  },
  'bookmark-manager': {
    tagline: '独立 SDK 书签整理、搜索查重，修改与删除经可信确认',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M9 6.5h14a1.5 1.5 0 0 1 1.5 1.5v18l-8.5-5-8.5 5V8A1.5 1.5 0 0 1 9 6.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    features: [
      { title: '树状目录与快速搜索', detail: '跨文件夹毫秒级筛选标题与 URL，快速定位收藏书签。' },
      { title: '重复与失效链接整理', detail: '识别重复收藏条目，辅助批量归类与文件夹清理。' },
      { title: '当前页快速归档', detail: '可读取当前网页标题与链接，一键存入目标目录。' },
      { title: '危险删除可信保护', detail: '批量变更或删除操作必须经可信界面确认后方可执行。' }
    ],
    previews: [
      { label: '书签检索工作台', surface: '独立标签页', caption: '按目录树与关键词快速筛选全部浏览器书签', variant: 'list' },
      { label: '当前页一键归档', surface: '侧边栏', caption: '在侧边栏直接为当前网页选择归档文件夹', variant: 'notes-link' },
      { label: '变更确认保护', surface: '安全审阅', caption: '删除目录前展示受影响条目数并要求显式确认', variant: 'settings' }
    ]
  },
  'prompt-shortcuts': {
    tagline: 'ChatGPT / DeepSeek / Gemini 输入框快捷提示词，只插入不自动发送',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="5" y="7" width="22" height="18" rx="4" stroke="currentColor" stroke-width="2"/><path d="M10.5 13l3.5 3-3.5 3M16.5 19h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '多平台默认适配', detail: '开箱适配 ChatGPT、DeepSeek 与 Gemini 输入框注入。' },
      { title: '保留草稿安全插入', detail: '向输入框追加或插入模板时保留已有文本，绝不自动提交。' },
      { title: '右键与快捷面板', detail: '支持在输入框上方快捷按钮栏与浏览器右键菜单调用。' },
      { title: '自定义网站与导入导出', detail: '支持添加公司内网 AI 页面选择器规则及备份提示词库。' }
    ],
    previews: [
      { label: '快捷按钮浮条', surface: 'AI 对话页', caption: '对话输入框旁展示高频提示词按钮，点击即插入草稿', variant: 'ai' },
      { label: '提示词模板管理', surface: '侧边栏', caption: '分组管理常用角色设定、代码审查与翻译模板', variant: 'list' },
      { label: '自定义站点规则', surface: '站点配置', caption: '为其他网页配置输入框 CSS 选择器并导出备份', variant: 'settings' }
    ]
  },
  'webflow': {
    tagline: 'ChatGPT 需求与动态任务自动执行引导，复用可信批准与恢复机制',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="9" cy="10" r="3" stroke="currentColor" stroke-width="2"/><circle cx="23" cy="10" r="3" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="23" r="3" stroke="currentColor" stroke-width="2"/><path d="M11.6 11.5l3 8.5M20.4 11.5l-3 8.5M12 10h8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    features: [
      { title: '自然语言需求编排', detail: '将 ChatGPT 正常对话结果转化为可核对的动态任务步骤。' },
      { title: '可信批准边界复用', detail: '严格沿用 OpenDesk 原生批准、运行配置与权限确认机制。' },
      { title: '动态任务状态跟踪', detail: '在侧边栏直观查看步骤进度、阻塞原因与上下文恢复。' },
      { title: '请求中断安全恢复', detail: '支持从原请求记录继续追踪结果，不重复制造副作用。' }
    ],
    previews: [
      { label: '流程引导面板', surface: '侧边栏', caption: '展示当前动态任务步骤列表与可执行状态', variant: 'webflow' },
      { label: '运行配置与审阅', surface: '可信确认', caption: '执行前明确核对目标站点、输入参数与预期变更', variant: 'settings' },
      { label: '原请求结果回溯', surface: '执行日志', caption: '查看单步执行结果与已完成节点证据', variant: 'list' }
    ]
  },
  'ai-send-queue': {
    tagline: '在 ChatGPT / Gemini / DeepSeek 排队发送多条提示词，依次有序执行',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 10h13M6 16h9M6 22h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 16l7.5-4-2.5 8-5-4Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '多条消息有序排队', detail: '预先写好一连串追问或处理步骤，按顺序自动等待回答完成。' },
      { title: '队列拖拽与暂停控制', detail: '随时调整待发顺序、编辑下一条内容或立即暂停队列。' },
      { title: '侧栏页面状态诊断', detail: '实时检测当前页面输入框与生成状态，给出直观提示。' },
      { title: '三平台统一体验', detail: '针对主流对话模型网页的生成状态差异做好兼容适配。' }
    ],
    previews: [
      { label: '队列编排浮层', surface: 'AI 对话页', caption: '模型回答期间提前排队后续提问，完成后自动续发', variant: 'ai-draft' },
      { label: '侧栏状态诊断', surface: '侧边栏', caption: '实时显示当前 AI 页面连接状态与队列剩余条目', variant: 'webflow' },
      { label: '批量提示词编辑', surface: '队列编辑', caption: '批量粘贴多行任务指令并拆分生成待发送队列', variant: 'notes' }
    ]
  },
  'ai-new-chat-window': {
    tagline: '保留当前 AI 对话的同时，从新对话入口一键开启独立窗口',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="6" y="8" width="16" height="16" rx="3" stroke="currentColor" stroke-width="2"/><path d="M14 16h8m-4-4v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M11 6h12a3 3 0 0 1 3 3v12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    features: [
      { title: '无损开启独立会话', detail: '保持原标签页长对话上下文不断线，另起干净新窗口。' },
      { title: '新标签页 / 独立窗可选', detail: '支持按个人习惯选择在新标签页或独立浏览器窗口打开。' },
      { title: '轻量零配置负担', detail: '仅注入必要入口控件，不读取用户对话历史记录。' },
      { title: '多任务并行切换', detail: '边保留主线开发对话边快速查证临时问题。' }
    ],
    previews: [
      { label: '对话页快捷入口', surface: '网页控件', caption: '在「新对话」按钮旁提供独立标签/窗口直达按钮', variant: 'ai' },
      { label: '多会话并行布局', surface: '窗口编排', caption: '主会话与临时查证窗口并排对照，互不覆盖状态', variant: 'markdown' },
      { label: '打开方式偏好', surface: '侧边栏', caption: '一键切换默认以新标签页或独立弹出窗口开启', variant: 'settings' }
    ]
  },
  'video-auto-skip': {
    aliases: ['联播助手'],
    tagline: '在侧栏设好跳过时间，关闭侧栏后依然生效',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="4" y="6" width="24" height="20" rx="5" stroke="currentColor" stroke-width="2"/><path d="M11 11v10l8-5z" fill="currentColor"/><path d="M21 12v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    features: [
      { title: '跳过片头和片尾', detail: '播放想设置的视频，在侧栏填写片头结束时间和片尾时长，核对后点「保存设置」。' },
      { title: '按视频保存设置', detail: '普通网页只记住当前视频的设置。在 iYF 上可以单独调整某一集的跳过时间，切集仍由网站负责。' },
      { title: '自动下一集', detail: '默认关闭。开启后，视频播完且页面有唯一明确的同源「下一集」链接时，助手才会尝试跳转。网站已在连播时，助手不会重复切集。' },
      { title: '核对跳过结果', detail: '展开播放调试日志，查看实际采用的区间和播放位置。' }
    ]
  },
  'video-speed-controller': {
    tagline: 'HTML5 视频精确倍速调节与真实速率读回，全局开关可控恢复 1×',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="5" y="7" width="22" height="18" rx="4" stroke="currentColor" stroke-width="2"/><path d="M11 12.5l5 3.5-5 3.5v-7ZM17.5 12.5l5 3.5-5 3.5v-7Z" fill="currentColor"/></svg>`,
    features: [
      { title: '精确步进与常用预设', detail: '支持 0.5×–4.0× 快速切换与微调步进，网页即时提示当前速率。' },
      { title: '真实播放速率读回', detail: '直接读取 video.playbackRate 真实状态，避免显示与实际不符。' },
      { title: '跨页全局记忆模式', detail: '默认在同 Profile 已授权站点沿用设定倍速，关闭侧栏仍生效。' },
      { title: '一键停用恢复 1×', detail: '关闭全局开关时尝试将已控制视频安全恢复至标准 1.0×。' }
    ],
    previews: [
      { label: '侧栏倍速控制', surface: '侧边栏', caption: '滑块与预设按钮控制倍速，并实时显示视频真实读回值', variant: 'video' },
      { label: '网页悬浮指示', surface: '页面提示', caption: '快捷键调速时在视频角落短暂提示实际生效倍率', variant: 'video-overlay' },
      { label: '全局模式管理', surface: '规则设置', caption: '查看全局开关状态及已记忆倍速的生效范围', variant: 'settings' }
    ]
  },
  'video-downloader': {
    tagline: '保存当前页视频或顺序处理至多 8 个标签页，自选清晰度与命名',
    icon: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="5" y="7" width="22" height="18" rx="4" stroke="currentColor" stroke-width="2"/><path d="M16 11v8m0 0-3.5-3.5M16 19l3.5-3.5M11 21.5h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    features: [
      { title: '当前页媒体识别', detail: '解析当前网页视频流信息，清晰展示分辨率、格式与体积。' },
      { title: '多标签顺序队列', detail: '一次选择至多 8 个网页依次嗅探与保存，降低手动切换成本。' },
      { title: '清晰度选择与重命名', detail: '下载前可自由切换可用清晰度并编辑本地保存文件名。' },
      { title: '下载任务状态追踪', detail: '在侧边栏直观监控每个视频的解析进度与完成回执。' }
    ],
    previews: [
      { label: '清晰度与命名确认', surface: '侧边栏', caption: '列出已发现视频流，自定义文件名后一键保存', variant: 'video' },
      { label: '多页批量队列', surface: '队列管理', caption: '依次处理最多 8 个待下载标签页并查看完成进度', variant: 'list' },
      { label: '已保存记录', surface: '任务回执', caption: '汇总本次成功触发浏览器下载的媒体条目', variant: 'export' }
    ]
  }
});

export function toolPresentation(toolId) {
  return TOOL_PRESENTATION[toolId] || null;
}

export function tileClass(toolId) {
  return TOOL_PRESENTATION[toolId] ? 'tile-' + toolId : 'tile-default';
}

export const MARKET_ARTWORK = Object.freeze({
  hero: {
    src: '/assets/market-browser-studio.webp',
    width: 1200,
    height: 675,
    alt: 'OpenDesk 浏览器侧边栏与模块化本地扩展视觉示意图'
  },
  reading: {
    src: '/assets/market-reading-studio.webp',
    width: 800,
    height: 450,
    alt: '深度阅读、网页目录与笔记整理场景视觉图'
  },
  ai: {
    src: '/assets/market-ai-studio.webp',
    width: 800,
    height: 450,
    alt: 'AI 对话协作、提示词捷径与工作流编排场景视觉图'
  },
  focus: {
    src: '/assets/market-focus-studio.webp',
    width: 800,
    height: 450,
    alt: '专注守护、时长回顾与浏览器开发工具场景视觉图'
  },
  install: {
    src: '/assets/install-shield.webp',
    width: 1200,
    height: 675,
    alt: '浏览器扩展工具栏入口与侧边栏安全审阅安装视觉图'
  }
});

export const EDITORIAL_STORIES = Object.freeze([
  {
    title: '深度阅读与笔记',
    cta: '查看固定套装',
    href: '/collections/',
    artwork: MARKET_ARTWORK.reading
  },
  {
    title: 'AI 对话与工作流',
    cta: '筛选 AI 工具',
    filter: 'AI 工具',
    artwork: MARKET_ARTWORK.ai
  },
  {
    title: '专注与浏览器工具',
    cta: '筛选效率扩展',
    filter: '效率',
    artwork: MARKET_ARTWORK.focus
  }
]);
