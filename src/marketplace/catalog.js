// Fixed first-party distribution metadata. Never an authority source by itself.
// A release is installable only when its exact packaged bytes pass the host validator.
// Presentation copy is optional: registering a new tool only needs the source
// catalog. Current versions, titles and capabilities always come from releases.
const APP_PRESENTATION = Object.freeze([
  {id:'opendesk/time-review',toolId:'time-review',category:'效率',author:'OpenDesk',summary:'网站和空闲检测权限批准后自动开始，在本机回顾前台非空闲网页使用时长。',sites:'HTTP(S) 网页；需明确批准网站范围与空闲检测权限',surfaces:['侧边栏','独立标签页','MV3 后台'],features:['今日与七天','网站排行','暂停恢复','本机 JSON / CSV 导出'],media:'time',externalWeb:{label:'打开旧版时间清单网站',url:'https://todo6.com/',verifiedAt:'2026-10-11',source:'docs/contracts/source-snapshots/todo-src-bex/src-bex/background.ts:446'}},
  {id:'opendesk/reading-toc',toolId:'reading-toc',category:'阅读',author:'OpenDesk',summary:'浏览网页章节、快速定位标题，可选网页悬浮目录。',sites:'普通 HTTP(S) 网页默认可用；支持按网站停用',surfaces:['侧边栏','网页目录'],features:['多级标题导航','网站与页面例外','悬浮目录'],media:'chapters'},
  {id:'opendesk/web-markdown-clipper',toolId:'web-markdown-clipper',category:'阅读',author:'OpenDesk',summary:'按需把已授权网页的正文或选区整理为 Markdown。',sites:'普通 HTTP(S) 网页；正文读取单独授权',surfaces:['侧边栏'],features:['正文与选区','复制 Markdown','下载文件'],media:'clip'},
  {id:'opendesk/quick-notes',toolId:'quick-notes',category:'笔记',author:'OpenDesk',summary:'独立保存简短笔记，也可主动关联网页标题与链接。',sites:'本地笔记；关联网页由你主动选择',surfaces:['侧边栏','独立标签页'],features:['本机存储','关联网页','快速编辑'],media:'notes'},
  {id:'opendesk/markdown-workbench',toolId:'markdown-workbench',category:'Markdown',author:'OpenDesk',summary:'离线编辑、预览与导入导出 Markdown。',sites:'无需网站权限',surfaces:['侧边栏','独立标签页'],features:['源码与预览','本地文件导入','导出 Markdown'],media:'markdown'},
  {id:'opendesk/cookie-editor',toolId:'cookie-editor',category:'开发工具',author:'OpenDesk',summary:'管理已授权网站的 Cookie，支持原位编辑、导入导出，以及本机多账号快照与受控切换。',sites:'HTTP(S) 网页；Cookie 读写与修改需按网站单独授权',surfaces:['侧边栏','独立标签页'],features:['原位 Cookie 读写编辑','JSON / Header / Netscape 导入导出','本机多账号快照与受控切换'],media:'cookies'},
  {id:'opendesk/knowledge-inbox',toolId:'knowledge-inbox',category:'AI',author:'OpenDesk',summary:'在获授权的 ChatGPT 页面按点击保存回答、图片及想法。',sites:'chatgpt.com；按网站单独授权',surfaces:['侧边栏','ChatGPT 页面'],features:['保存回答','整理收件箱','显式导出'],media:'inbox'},
  {id:'opendesk/ai-knowledge-answers',toolId:'ai-knowledge-answers',category:'AI',author:'OpenDesk',summary:'本地知识编辑、固定回答与来源检索，支持通过共享 AI 生成需人工审阅的答案草稿。',sites:'本地知识库；无需网站权限',surfaces:['侧边栏','独立标签页'],features:['知识检索与固定回答','人工审阅 AI 草稿','JSON / CSV 导入导出'],media:'answers'},
  {id:'opendesk/stay-focus',toolId:'stay-focus',category:'效率',author:'OpenDesk',summary:'本机娱乐限额、共享时间预算、工作时段与专注模式，在独立授权后限制目标网站访问。',sites:'HTTP(S) 网页；需独立批准网站访问与拦截规则',surfaces:['侧边栏','独立标签页','MV3 后台'],features:['每日限额与共享预算','工作时段与专注模式','网站访问规则管理'],media:'focus'},
  {id:'opendesk/adblock',toolId:'adblock',category:'效率',author:'OpenDesk',summary:'离线阻断广告与跟踪资源，支持网站例外、点击屏蔽网页元素与本地规则恢复。',sites:'普通 HTTP(S) 网页；按需配置网站例外与元素屏蔽',surfaces:['侧边栏','独立标签页','MV3 后台'],features:['离线广告与跟踪过滤','点选屏蔽网页元素','网站例外与规则恢复'],media:'adblock'},
  {id:'opendesk/ai-vip-share',toolId:'ai-vip-share',category:'AI',author:'OpenDesk',summary:'激活码预检、服务端权益查询与授权网站登录，会话由服务器提供并在确认后应用。',sites:'已配置服务支持的目标站点；网站、网络与 Cookie 权限需单独授权',surfaces:['侧边栏','独立标签页','MV3 后台'],features:['激活码预检与兑换','受控网站会话登录','可选网络代理加速'],media:'vip'},
  {id:'opendesk/bookmark-manager',toolId:'bookmark-manager',category:'效率',author:'OpenDesk',summary:'独立管理 Chrome 书签与文件夹，修改和危险删除均经过可信界面确认。',sites:'Chrome 书签；需单独授予全部书签权限，可关联当前网页',surfaces:['侧边栏','独立标签页'],features:['书签树浏览与搜索','新建编辑与移动文件夹','冲突对比与删除确认'],media:'bookmarks'},
  {id:'opendesk/prompt-shortcuts',toolId:'prompt-shortcuts',category:'AI',author:'OpenDesk',summary:'在 AI 对话页快速插入常用提示词并保留原有草稿，仅填入不自动发送。',sites:'默认适配 chatgpt.com、deepseek.com、gemini.google.com；可自定义其他网站规则',surfaces:['侧边栏','独立标签页','网页快捷按钮'],features:['一键插入并保留草稿','自定义网站规则定位','JSON 导入与导出'],media:'prompts'},
  {id:'opendesk/webflow',toolId:'webflow',category:'效率',author:'OpenDesk',summary:'引导执行 ChatGPT 常规需求与动态任务候选，复用可信批准、任务列表与运行恢复。',sites:'已授权网页与任务目标站点；按任务与网站独立授权',surfaces:['侧边栏','独立标签页','任务运行宿主'],features:['动态任务候选引导','可信批准与运行恢复','运行配置与本地记录'],media:'workflow'},
  {id:'opendesk/ai-send-queue',toolId:'ai-send-queue',category:'AI',author:'OpenDesk',summary:'在 AI 对话回复期间预先排入多条消息，待上一条回复完成后按顺序发送。',sites:'chatgpt.com、gemini.google.com、chat.deepseek.com 对话页；需对应网站权限',surfaces:['侧边栏','对话输入框队列'],features:['顺序排队发送消息','快捷键入队与暂停','网页队列状态检查'],media:'queue'},
  {id:'opendesk/ai-new-chat-window',toolId:'ai-new-chat-window',category:'AI',author:'OpenDesk',summary:'在保留当前会话的同时，从 AI 网站的新对话入口打开独立标签页或窗口。',sites:'chatgpt.com、claude.ai、chat.deepseek.com、gemini.google.com；需网站与用户脚本权限',surfaces:['侧边栏','网页快捷入口'],features:['独立标签页新建对话','保留原会话与草稿','支持项目对话入口'],media:'newchat'},
  {id:'opendesk/video-auto-skip',version:'1.2.3',category:'媒体',sites:'iYF 播放页和本机测试页',surfaces:['侧边栏','网页'],useCatalogFeatures:true,features:['跳过片头片尾','按集保存规则','播放调试日志']},
  {id:'opendesk/video-auto-skip',toolId:'video-auto-skip',category:'媒体',author:'OpenDesk',
    summary:'在已授权的各类视频网站上，自动跳过你设定的片头和片尾。需要连播时，可开启「自动下一集」。',
    sites:'支持已授权的 HTTP 和 HTTPS 网页中可直接识别的 HTML5 点播视频。暂不支持直播或内嵌网页中的播放器。',
    surfaces:['侧边栏','网页'],features:['跳过片头片尾','按视频保存设置','自动下一集','播放调试日志']},
  {id:'opendesk/video-speed-controller',toolId:'video-speed-controller',category:'媒体',author:'OpenDesk',summary:'调节 HTML5 视频倍速并独立读回，全局模式可在已授权网站沿用设置并支持恢复 1×。',sites:'含 HTML5 视频的 HTTP(S) 网页；需按网站单独授权',surfaces:['侧边栏','独立标签页'],features:['多档倍速预设与微调','全局模式与恢复 1×','网页快捷键调速'],media:'speed'},
  {id:'opendesk/video-downloader',toolId:'video-downloader',category:'媒体',author:'OpenDesk',summary:'检测并保存当前网页的视频，支持原格式或 MP4 输出以及至多 8 个网页顺序批量处理。',sites:'HTTP(S) 视频网页；需按网站授权媒体检测与下载',surfaces:['侧边栏','独立标签页'],features:['清晰度与来源选择','原格式 / MP4 输出','至多 8 页顺序批量队列'],media:'video'}
]);
export const OFFICIAL_COLLECTIONS = Object.freeze([
  // Publish a new immutable revision whenever any packaged member advances.
  // Historical revisions remain pinned to their original versions.
  {id:'reading-kit',revision:10,title:'阅读与摘录',description:'阅读目录 1.0.11、网页剪藏 1.2.9 与网页笔记 1.1.10 的固定组合。',
    members:[{id:'opendesk/reading-toc',version:'1.0.11'},{id:'opendesk/web-markdown-clipper',version:'1.2.9'},{id:'opendesk/quick-notes',version:'1.1.10'}]},
  {id:'reading-kit',revision:9,title:'阅读与摘录',description:'阅读目录 1.0.10：当前受审官方版本；网页剪藏 1.0.1、网页笔记 1.1.9。',
    members:[{id:'opendesk/reading-toc',version:'1.0.10'},{id:'opendesk/web-markdown-clipper',version:'1.0.1'},{id:'opendesk/quick-notes',version:'1.1.9'}]},
  {id:'reading-kit',revision:8,title:'阅读与摘录',description:'阅读目录 1.0.9：主要章节名称和无障碍提示完善；网页剪藏 1.0.1、网页笔记 1.1.9。',
    members:[{id:'opendesk/reading-toc',version:'1.0.9'},{id:'opendesk/web-markdown-clipper',version:'1.0.1'},{id:'opendesk/quick-notes',version:'1.1.9'}]},
  {id:'reading-kit',revision:7,title:'阅读与摘录',description:'目录 1.0.8、新增 AI 会员与合作招募界面；网页剪藏 1.0.1、网页笔记 1.1.9。',
    members:[{id:'opendesk/reading-toc',version:'1.0.8'},{id:'opendesk/web-markdown-clipper',version:'1.0.1'},{id:'opendesk/quick-notes',version:'1.1.9'}]},
  {id:'reading-kit',revision:6,title:'阅读与摘录',description:'目录 1.0.7、网页剪藏 1.0.1 与网页笔记 1.1.9 的固定组合。',
    members:[{id:'opendesk/reading-toc',version:'1.0.7'},{id:'opendesk/web-markdown-clipper',version:'1.0.1'},{id:'opendesk/quick-notes',version:'1.1.9'}]},
  {id:'reading-kit',revision:5,title:'阅读与摘录',description:'目录、剪藏与网页笔记；包含网页剪藏 1.0.1 的固定组合。',
    members:[{id:'opendesk/reading-toc',version:'1.0.4'},{id:'opendesk/web-markdown-clipper',version:'1.0.1'},{id:'opendesk/quick-notes',version:'1.1.8'}]},
  {id:'reading-kit',revision:4,title:'阅读与摘录',description:'目录、剪藏与网页笔记；固定阅读目录 1.0.4 默认网站可用性的组合。',
    members:[{id:'opendesk/reading-toc',version:'1.0.4'},{id:'opendesk/web-markdown-clipper',version:'1.0.0'},{id:'opendesk/quick-notes',version:'1.1.8'}]},
  {id:'reading-kit',revision:3,title:'阅读与摘录',description:'目录、剪藏与网页笔记；包含网页笔记 1.1.8 窄屏修复的固定组合。',
    members:[{id:'opendesk/reading-toc',version:'1.0.3'},{id:'opendesk/web-markdown-clipper',version:'1.0.0'},{id:'opendesk/quick-notes',version:'1.1.8'}]},
  {id:'reading-kit',revision:2,title:'阅读与摘录',description:'目录、剪藏与网页笔记；2026-10-12 固定版本组合。',
    members:[{id:'opendesk/reading-toc',version:'1.0.3'},{id:'opendesk/web-markdown-clipper',version:'1.0.0'},{id:'opendesk/quick-notes',version:'1.1.6'}]},
  {id:'reading-kit',revision:1,title:'阅读与摘录',description:'从章节导航到剪藏，再把想法写进笔记。',
    members:[{id:'opendesk/reading-toc',version:'1.0.2'},{id:'opendesk/web-markdown-clipper',version:'1.0.0'},{id:'opendesk/quick-notes',version:'1.1.1'}]}
]);
export function officialMarketApps(catalog){
  return catalog.apps.map(row=>{
    // A fixed release may have a narrower site scope than the current listing.
    const copy=APP_PRESENTATION.find(item=>item.id===row.id&&(!item.version||item.version===row.version));
    return {...copy,category:copy?.category||'工具',author:'OpenDesk',
      sites:copy?.sites||'网站访问需独立授权',surfaces:copy?.surfaces||['侧边栏'],
      features:copy?.features||[],...row,title:row.packageTitle,summary:copy?.summary||row.description};
  });
}
export const getOfficialCollection = (id,revision) =>
  OFFICIAL_COLLECTIONS.find(row=>row.id===id&&row.revision===revision)||null;
