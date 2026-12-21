/** @jsx h */
import * as React from 'react';
import {createPortal} from 'react-dom';
import {translateUiText} from '../../../i18n/strings.js';
import {extensionCenterText} from '../../extension-center-localization.js';
import {TimeReviewSettings,StayFocusSettings,StayFocusQuickAdd,AiAccessSettings} from './trusted-settings.tsx';
import {ExtensionAbout} from '../components/extension-about.tsx';
import {UninstallDialog} from './tools.tsx';
import {TrustedConversationHeaderSlot} from '../components/conversation.tsx';
import {Button,IconButton} from '../components/ui/button.tsx';
import {Confirmation} from '../components/confirmation.tsx';
import {NotificationViewport} from '../components/notifications.tsx';

const h=React.createElement.bind(React);
const ToolContext = React.createContext(null);

const MARKET_CAPABILITY_UI=Object.freeze({
  'storage.local':['本机应用数据','保存此应用的本地配置与资料','data'],
  'browser.storage':['浏览器存储','通过受控 SDK 使用浏览器存储','data'],
  'currentPage.read':['当前网页内容','在授权范围内读取当前页面','web'],
  'tasks.open':['打开任务','打开已安装任务管理或获准任务的可信参数抽屉；本能力本身不执行任务','tool'],
  'page.toc':['页面目录','读取文章结构并生成目录','web'],
  'page.module':['网页功能','在已授权且符合规则的网页上自动运行，关闭侧栏后仍可用','web'],
  'page.clip':['网页摘录','提取并保存网页选定内容','web'],
  'page.capture':['网页内容捕获','在授权后捕获当前网页信息','web'],
  'user.export':['导出文件','将用户选择的数据导出到本机','data'],
  'knowledge.store':['知识资料','保存应用自己的知识内容','data'],
  'time.review':['时间分析','查看受控的网站时间记录','web'],
  'focus.control':['专注管理','通过可信运行时管理专注规则','tool'],
  'ai.access':['AI 服务','通过受控接口使用 AI 能力','tool'],
  'adblock.control':['内容屏蔽','管理由此应用控制的屏蔽规则','web'],
  'page.prompts':['网页提示词','在授权网页使用提示词快捷操作','web'],
  'browser.contextMenu':['网页右键菜单','在审阅的网站范围使用右键入口','web'],
  'browser.tabs':['浏览器标签页','查询或操作浏览器标签页','web'],
  'browser.sidePanel':['浏览器侧边栏','打开或控制受限侧边栏界面','tool'],
  'network':['网络请求','通过 SDK 发起受控网络请求','web'],
  'browser.network.observe':['网络活动观察','按授权规则观察网络活动','web'],
  'browser.events':['浏览器事件','订阅允许的浏览器事件','tool'],
  'browser.operations':['浏览器操作','执行受许可的浏览器操作','web'],
  'browser.screenshot':['网页截图','在授权后捕获网页画面','web'],
  'browser.bookmarks':['书签','读取或管理授权范围内的书签','data'],
  'browser.bookmarks.full':['完整书签','访问完整浏览器书签树','data'],
  'browser.scheduler':['定时任务','登记受控的定时处理','tool'],
  'browser.cookies.read':['Cookie 元信息','按实际权限读取 Cookie 信息','web'],
  'browser.cookies.values':['Cookie 内容','按实际权限读取 Cookie 值','web'],
  'browser.cookies.write':['修改 Cookie','按实际权限写入 Cookie','web'],
  'browser.cookies.observe':['Cookie 变化','监听已授权范围内的 Cookie 变化','web'],
  'browser.cookies.clear':['删除 Cookie','按实际权限清除 Cookie','web'],
  'browser.proxy.managed':['受管代理','管理受限的浏览器代理配置','web']
});
const MARKET_NO_SITE_CAPABILITIES=new Set([
  'storage.local','browser.storage','knowledge.store','user.export','browser.sidePanel'
]);
function MarketScriptsNotice({review,act}){
  const scripts=review.scripts;
  if(!scripts||scripts.state==='registered')return null;
  const installed=review.phase==='installed',available=scripts.state==='available';
  const title=available?'Chrome 已允许用户脚本':scripts.state==='off'?
    (scripts.checked?'Chrome 仍未开启「允许用户脚本」':'Chrome 已关闭「允许用户脚本」'):'未能确认 Chrome 的用户脚本设置';
  return <section className="od-market-scripts od-surface od-surface--padded" aria-label="Chrome 用户脚本设置">
    <strong role="status">{title}</strong>
    {!available&&<>
      <p>在 GrayDove 的扩展详情中手动开启「允许用户脚本」，再回到这里{installed?'检查网页功能':'重新检测'}。此开关对整个扩展生效，网站访问需单独授权。</p>
      {review.phase==='review'&&!review.details?.previousVersion&&<p>也可先安装，开启前只有侧栏可用。</p>}
    </>}
    {available&&review.phase==='error'&&<p>请重新加载审阅，再核对安装权限。</p>}
    {available&&installed&&!scripts.checkFailed&&<p>检查并注册已安装的网页脚本，仅适用于原先批准的网站。</p>}
    {!scripts.checkFailed&&(!available||installed)&&<div className="od-toolbar">
      {!available&&<Button disabled={review.busy} onClick={event=>act('script-settings',event.nativeEvent)}>打开扩展设置</Button>}
      <Button disabled={review.busy} variant={installed&&available?'primary':'secondary'}
        onClick={event=>act('script-check',event.nativeEvent)}>{installed?'检查网页功能':'重新检测'}</Button>
    </div>}
    {scripts.settingsFailed&&<>
      <p role="alert">未能打开设置。请从 Chrome 菜单进入「扩展程序 → 管理扩展程序 → GrayDove → 详情」，或将下方地址粘贴到地址栏。</p>
      <textarea className="od-field ec-web-features-path" aria-label="扩展设置地址" rows={2} readOnly
        value={scripts.settingsURL||'chrome://extensions'} onFocus={event=>event.currentTarget.select()}/>
    </>}
    {scripts.checkFailed&&<p role="alert">未能核对原安装的网页脚本。请到「扩展 → 更多 → 网页功能帮助」检查应用状态和网站访问权限。</p>}
  </section>;
}

function marketOriginHost(origin){
  try {return new URL(origin).host;}catch{return '已配置发行渠道';}
}
function MarketGlyph({kind='app'}){
  const paths={
    app:<><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 8.5h2v2h-2zM13.5 8.5h2v2h-2zM8.5 13.5h2v2h-2zM13.5 13.5h2v2h-2z"/></>,
    shield:<><path d="M12 2.6 20 6v5.4c0 5.2-3.7 8.7-8 10-4.3-1.3-8-4.8-8-10V6z"/><path d="m8.7 12.2 2.3 2.3 4.5-4.6"/></>,
    data:<><ellipse cx="12" cy="5.4" rx="7.9" ry="3.1"/><path d="M4.1 5.4v13c0 1.7 3.5 3.1 7.9 3.1s7.9-1.4 7.9-3.1v-13M4.1 11.9c0 1.7 3.5 3.1 7.9 3.1s7.9-1.4 7.9-3.1"/></>,
    web:<><circle cx="12" cy="12" r="9"/><path d="M3.2 12h17.6M12 3c3 2.5 4.6 5.5 4.6 9s-1.6 6.5-4.6 9c-3-2.5-4.6-5.5-4.6-9S9 5.5 12 3"/></>,
    tool:<><path d="M13.9 3.5a6.2 6.2 0 0 0-7.8 7.8L3 14.4l6.6 6.6 3.1-3.1a6.2 6.2 0 0 0 7.8-7.8l-4.4 4.4-6.6-6.6z"/></>,
    arrow:<><path d="M4.5 12h14m-6-6 6 6-6 6"/></>,
    check:<><circle cx="12" cy="12" r="9"/><path d="m7.5 12.3 3.2 3.2 5.8-6.3"/></>,
    info:<><circle cx="12" cy="12" r="9"/><path d="M12 10.6v5.7m0-9.4v.2"/></>
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]||paths.tool}</svg>;
}
function MarketCapabilityRow({code,isNew=false}){
  const [name,explanation,icon]=MARKET_CAPABILITY_UI[code]||[
    '其他受限能力','按浏览器运行时的实际能力与授权规则检查；完整标识见高级信息','tool'];
  return <div className={'od-market-capability-row'+(isNew?' is-new':'')} >
    <span className="od-market-capability-icon"><MarketGlyph kind={icon}/></span>
    <div className="od-market-capability-copy">
      <div className="od-market-capability-title">{name}{isNew&&<span className="od-market-added">新增</span>}</div>
      <p>{explanation}</p>
    </div>
  </div>;
}


// Fixed local geometry only; extension-provided strings never become SVG paths.
const HEADER_ACTION_ICONS=Object.freeze({
  new:'M12 5v14M5 12h14',
  edit:'M12 20h9M16 4l4 4M4 20l1-5L16 4l4 4L9 19z',
  settings:'M4 7h7m4 0h5M4 17h3m4 0h9 M15 7a2 2 0 1 0-4 0 2 2 0 0 0 4 0 M11 17a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  diagnostics:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4 M12 17h.01',
  subscriptions:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 21h4',
  library:'M4 4h4v16H4z M10 4h4v16h-4z M16 5l4-1 3 15-4 1z',
  list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  refresh:'M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 14 6M18 18A8 8 0 0 1 4 12'
});
function HeaderActionIcon({icon}) {
  if(!Object.hasOwn(HEADER_ACTION_ICONS,icon))return null;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={HEADER_ACTION_ICONS[icon]}/>
  </svg>;
}

// Display-only actions: schema validation and ordering belong to the Host.
class HeaderActionsBoundary extends React.Component {
  state={failed:false,scope:this.props.scope};
  static getDerivedStateFromProps(props,state){
    return props.scope!==state.scope?{failed:false,scope:props.scope}:null;
  }
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?null:this.props.children;}
}

function ToolHeaderActions({view,field,available}) {
  const triggerRef=React.useRef(null),menuRef=React.useRef(null);
  const [opened,setOpened]=React.useState(null);
  const menuId=React.useId();
  const scope=field?.data?.scope||'';
  const projected=field?.data?.actions;
  const actions=Array.isArray(projected)?projected.slice(0,6).filter(action=>
    action&&typeof action.id==='string'&&typeof action.label==='string'&&
    (action.disabledReason===undefined||typeof action.disabledReason==='string')):[];
  const disabledReason=typeof field?.data?.disabledReason==='string'?field.data.disabledReason:'';
  const visible=available&&field?.hidden===false&&actions.length>0;
  const inline=actions.length<=2&&actions.every(action=>Object.hasOwn(HEADER_ACTION_ICONS,action.icon));
  const snapshotKey=JSON.stringify([scope,actions,field?.disabled,disabledReason,visible]);
  const open=visible&&!inline&&!field.disabled&&opened===snapshotKey;
  const close=(restore=false)=>{
    if(restore)triggerRef.current?.focus({preventScroll:true});
    setOpened(null);
  };
  React.useLayoutEffect(()=>{setOpened(null);},[snapshotKey,view]);
  React.useLayoutEffect(()=>{
    if(!open)return;
    const menu=menuRef.current,doc=menu.ownerDocument,win=doc.defaultView;
    let focusDeparted=false;
    menu.querySelector('[role="menuitem"]')?.focus({preventScroll:true});
    const onWindowBlur=()=>{
      // Opaque iframe focus blurs the host window without a host pointer/key
      // event. activeElement can still be BODY during this transition.
      focusDeparted=true;close();
    };
    const onFocus=event=>{
      if(!menu.contains(event.target)&&!triggerRef.current?.contains(event.target)){
        focusDeparted=true;close();
      }
    };
    const onPointer=event=>{
      if(!menu.contains(event.target)&&!triggerRef.current?.contains(event.target))close();
    };
    const onKey=event=>{
      if(event.key==='Escape'){
        event.preventDefault();event.stopPropagation();close(true);
      }else if(event.key==='Tab'){
        // Return to the trigger before native Tab advances in document order.
        close(true);
      }else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
        event.preventDefault();
        const items=[...menu.querySelectorAll('[role="menuitem"]')];
        const index=items.indexOf(doc.activeElement);
        const next=event.key==='Home'?0:event.key==='End'?items.length-1:
          (index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
        items[next]?.focus({preventScroll:true});
      }
    };
    doc.addEventListener('pointerdown',onPointer,true);
    doc.addEventListener('keydown',onKey,true);
    doc.addEventListener('focusin',onFocus,true);
    win?.addEventListener('blur',onWindowBlur);
    return ()=>{
      doc.removeEventListener('pointerdown',onPointer,true);
      doc.removeEventListener('keydown',onKey,true);
      doc.removeEventListener('focusin',onFocus,true);
      win?.removeEventListener('blur',onWindowBlur);
      const trigger=triggerRef.current;
      const controls=[trigger,...(trigger?.closest('.sidebar-tool-view-head')?.querySelectorAll('button')||[])];
      const target=controls.find(node=>node?.isConnected&&!node.disabled&&!node.closest('[hidden],[inert]'));
      if(!focusDeparted&&(menu.contains(doc.activeElement)||doc.activeElement===doc.body))
        target?.focus({preventScroll:true});
    };
  },[open,view]);
  if(!visible)return null;
  if(inline)return <div className="sidebar-tool-header-menu-slot sidebar-tool-header-inline-actions"
    role="group" aria-label="应用操作">
    {actions.map((action,index)=>{
      const reason=disabledReason||action.disabledReason;
      const disabled=field.disabled||Boolean(action.disabledReason);
      return <React.Fragment key={action.id}>
        <IconButton label={action.label} className="sidebar-tool-icon-action"
          disabled={disabled} title={reason||action.label}
          aria-describedby={reason?menuId+'-reason-'+index:undefined}
          onClick={()=>{
            if(disabled)return;
            view.dispatch('sidebar-tool-header-actions','activate',{actionId:action.id,scope});
          }}>
          <HeaderActionIcon icon={action.icon}/>
        </IconButton>
        {reason&&<span id={menuId+'-reason-'+index} className="visually-hidden">{reason}</span>}
      </React.Fragment>;
    })}
  </div>;
  return <div className="sidebar-tool-header-menu-slot">
    <IconButton ref={triggerRef} id="sidebar-tool-header-actions-trigger"
      label="更多操作" className="sidebar-tool-icon-action" disabled={field.disabled}
      title={disabledReason||'更多操作'} aria-describedby={disabledReason?menuId+'-disabled':undefined}
      aria-haspopup="menu" aria-expanded={open} aria-controls={open?menuId:undefined}
      onKeyDown={event=>{
        if(event.key==='ArrowDown'||event.key==='ArrowUp'){
          event.preventDefault();setOpened(snapshotKey);
        }
      }}
      onClick={()=>open?close():setOpened(snapshotKey)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>
      </svg>
    </IconButton>
    {disabledReason&&<span id={menuId+'-disabled'} className="visually-hidden">{disabledReason}</span>}
    {open&&<div ref={menuRef} id={menuId} role="menu" aria-label="更多操作"
      className="sidebar-tool-header-menu">
      {actions.map((action,index)=><button key={action.id} type="button" role="menuitem"
        tabIndex={-1} aria-disabled={Boolean(action.disabledReason)}
        aria-describedby={action.disabledReason?menuId+'-reason-'+index:undefined}
        onClick={()=>{
          if(action.disabledReason)return;
          close(true);
          view.dispatch('sidebar-tool-header-actions','activate',{actionId:action.id,scope});
        }}>
        <span className="sidebar-tool-header-menu-label">
          {action.icon&&<HeaderActionIcon icon={action.icon}/>}<span>{action.label}</span>
        </span>
        {action.disabledReason&&<span id={menuId+'-reason-'+index}
          className="sidebar-tool-header-menu-reason">{action.disabledReason}</span>}
      </button>)}
    </div>}
  </div>;
}


export function ToolHost({view,concealed=false,debugPreview=false,onStopDebug,locale='zh-CN',
  trustedControls=null,trustedSettingsControls=null,workspaceTab=null,active=true,showListBack=true,renderNotifications=true}) {
  const snapshot = React.useSyncExternalStore(view.subscribe, view.getSnapshot, view.getSnapshot);
  const previewStatus=snapshot.fields['sidebar-tool-readonly-banner'];
  const marketReview = snapshot.market?.review ?? null;
  const marketReviewRef = React.useRef(marketReview);
  marketReviewRef.current = marketReview;
  const importOpen = marketReview !== null || snapshot.fields['sidebar-tool-import']?.hidden === false;
  const fixedOfficial = snapshot.fields['sidebar-tool-import']?.data?.fixedOfficial === true;
  const fixedReviewTitle = extensionCenterText(locale,'reviewOfficialInstall');
  const dismissImport = () => {
    if (marketReviewRef.current) {
      if (!marketReviewRef.current.busy) view.marketInstallActions?.dismiss();
    } else view.dispatch('sidebar-tool-import-close', 'click');
  };
  const reviewing = snapshot.fields['sidebar-tool-preview']?.hidden === false;
  const scriptsRecovery = snapshot.fields['sidebar-tool-user-scripts-recovery'];
  const appPageHelp=snapshot.fields['sidebar-tool-web-feature-help'];
  const pageScriptsRecovery = !scriptsRecovery.hidden&&scriptsRecovery.data.kind==='page-import';
  const scriptsHelpLink = !scriptsRecovery.hidden&&scriptsRecovery.data.helpHref&&
    <a className="od-import-scripts-help" href={scriptsRecovery.data.helpHref} target="_blank" rel="noopener noreferrer">
      {extensionCenterText(locale,'webFeaturesHelpLink')}
    </a>;
  const scriptsSettings = React.useRef(null);
  const topAction = snapshot.fields['sidebar-tool-primary-action']?.data?.action || '';
  const secondaryAction = snapshot.fields['sidebar-tool-secondary-action']?.data?.action || '';
  const managementActionsVisible=['sidebar-tool-settings-open','sidebar-tool-remove']
    .some(id=>snapshot.fields[id]?.hidden===false);
  const siteShortcutsVisible=['sidebar-tool-visibility','sidebar-tool-context-menu']
    .some(id=>snapshot.fields[id]?.hidden===false);
  // Tool enable/disable is only reachable from trusted Settings, not header actions.
  const cookieGate=snapshot.fields['sidebar-tool-cookie-permissions']?.data||{};
  const cookieFirstUse=cookieGate.mode==='first-use';
  const cookieIdentity=cookieGate.identity||'';
  const [cookieDismissal,setCookieDismissal]=React.useState({identity:'',dismissed:false});
  const cookieDismissed=cookieDismissal.identity===cookieIdentity&&cookieDismissal.dismissed;
  const cookieNeedsAuthorization=cookieGate.needsAuthorization===true&&cookieGate.hasOrigin===true&&
    cookieGate.settingsOpen!==true&&!concealed&&!debugPreview&&
    snapshot.fields['sidebar-tool-display']?.hidden===false;
  const cookieConsentVisible=cookieNeedsAuthorization&&cookieFirstUse&&!cookieDismissed&&!importOpen;
  const cookieCompactGrantVisible=cookieNeedsAuthorization&&!cookieConsentVisible&&!importOpen;
  const dismissCookieConsent=()=>setCookieDismissal({identity:cookieIdentity,dismissed:true});
  // Pass a real user gesture to the existing trusted Host dispatcher.
  const requestCookieGrant=event=>{
    // Keep the dialog until verified Host readback says the grant is usable.
    // A native denial leaves this same retry/close surface available.
    view.dispatch('sidebar-tool-cookie-site-toggle','click',event.nativeEvent);
  };
  const permissionVisible=snapshot.fields['sidebar-tool-bookmark-permissions']?.hidden===false||
    snapshot.fields['sidebar-tool-proxy-consent']?.hidden===false||
    (snapshot.fields['sidebar-tool-cookie-permissions']?.hidden===false&&!cookieFirstUse);
  // These are the only editable inputs in this host. Business decisions remain
  // synchronous controller actions, with the original trusted browser event.
  const actions = React.useMemo(() => ({
    chooseFile(event) {
      view.patch('sidebar-tool-file', {value:event.currentTarget.value});
      view.dispatch('sidebar-tool-file', 'change', event.nativeEvent);
    },
    cancelFile(event) {view.dispatch('sidebar-tool-file', 'cancel', event);},
    language(event) {
      view.patch('sidebar-tool-toc-language-select', {value:event.currentTarget.value});
      view.dispatch('sidebar-tool-toc-language-select', 'change', event.nativeEvent);
    },
    revoke(key, id, event) {view.activateRow(key, id, event.nativeEvent);}
  }), [view]);
  const nodes = React.useRef({frameRoot:null,settingsControl:null});
  const refs = React.useRef(new Map());
  const runtimeRefs = React.useMemo(() => Object.fromEntries(Object.keys(nodes.current).map(key => [key, node => {nodes.current[key] = node;}])), []);
  React.useLayoutEffect(() => view.attachRuntime({...nodes.current}), [view]);
  React.useLayoutEffect(() => {
    for (const effect of view.takeEffects()) {
      let target=refs.current.get(effect.key),options=effect.options;
      if(effect.key==='sidebar-tool-import-trigger'&&effect.method==='focus'){
        const doc=nodes.current.frameRoot?.ownerDocument;
        if(Object.hasOwn(options??{},'extensionToolId')){
          if(snapshot.fields['sidebar-tool-display'].hidden===false)continue;
          const {extensionToolId,extensionAction,...focusOptions}=options;options=focusOptions;
          const controls=[...(doc?.querySelectorAll('#extension-center-list button[data-extension-key]')??[])]
            .filter(button=>button.dataset.extensionKey==='app:'+extensionToolId);
          target=controls.find(button=>!button.disabled&&button.dataset.extensionAction===(extensionAction||'main'))||
            controls.find(button=>!button.disabled&&button.dataset.extensionAction==='main')||
            doc?.getElementById('extension-center-search');
        }
        target??=doc?.getElementById('sidebar-tool-import-trigger')??doc?.getElementById('extension-center-import');
      }
      target?.[effect.method]?.(options);
    }
  }, [view, snapshot.effectVersion]);
  React.useLayoutEffect(() => {
    if(!importOpen||scriptsRecovery.hidden)return;
    const button=scriptsSettings.current,doc=button?.ownerDocument;
    if(doc&&(doc.activeElement===doc.body||doc.activeElement===refs.current.get('sidebar-tool-install'))){
      button.focus({preventScroll:pageScriptsRecovery});
      if(pageScriptsRecovery){
        const summary=button.closest('.od-import-page-warning');
        const body=summary?.parentElement;
        if(summary&&body&&(summary.getBoundingClientRect().bottom>body.getBoundingClientRect().bottom||
          summary.getBoundingClientRect().top<body.getBoundingClientRect().top))
          button.scrollIntoView({block:'center',inline:'nearest'});
      }
    }
  },[importOpen,scriptsRecovery.hidden,pageScriptsRecovery]);
  // Keep the trusted installer single-owned; the drawer changes only its layout.
  React.useEffect(() => {
    if(!importOpen)return;
    const panel=refs.current.get('sidebar-tool-import');
    if(!panel)return;
    const doc=panel.ownerDocument,app=doc.getElementById('opendesk-react-app');
    const priorFocus=doc.activeElement,priorInert=app?.inert;
    const priorOverflow=doc.body.style.overflow;
    if(app)app.inert=true;
    doc.body.style.overflow='hidden';
    (marketReviewRef.current ? panel :
      panel.querySelector('#sidebar-tool-file') || panel).focus({preventScroll:true});
    const onKeyDown=event=>{
      if(event.key==='Escape'){
        event.preventDefault();event.stopPropagation();
        if(marketReviewRef.current){
          if(!marketReviewRef.current.busy)view.marketInstallActions?.dismiss();
        }else view.dispatch('sidebar-tool-import-close','click',event);return;
      }
      if(event.key!=='Tab')return;
      const focusable=[...panel.querySelectorAll(
        'button:not([disabled]),input:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')]
        .filter(node=>!node.closest('[hidden]')&&node.getClientRects().length);
      const first=focusable[0],last=focusable.at(-1);
      if(!first){event.preventDefault();panel.focus({preventScroll:true});return;}
      const atDialog=doc.activeElement===panel||!panel.contains(doc.activeElement);
      if(event.shiftKey&&(doc.activeElement===first||atDialog)){
        event.preventDefault();last.focus({preventScroll:true});
      }else if(!event.shiftKey&&(doc.activeElement===last||atDialog)){
        event.preventDefault();first.focus({preventScroll:true});
      }
    };
    doc.addEventListener('keydown',onKeyDown,true);
    return ()=>{
      doc.removeEventListener('keydown',onKeyDown,true);
      doc.body.style.overflow=priorOverflow;
      if(app)app.inert=priorInert;
      if(panel.contains(doc.activeElement)||doc.activeElement===doc.body){
        const detail=marketReview&&doc.getElementById('extension-center-detail')?.hidden===false?
          doc.getElementById('extension-center-back'):null;
        const target=detail||(
          priorFocus?.isConnected&&!priorFocus.closest?.('[hidden]')?priorFocus:
            doc.getElementById('extension-center-more')||doc.getElementById('extension-center-search'));
        target?.focus?.({preventScroll:true});
      }
    };
  },[importOpen,marketReview !== null,view]);
  const actionReviewField=snapshot.fields['sidebar-tool-action-review'];
  const actionReviewVisible=actionReviewField?.hidden===false;
  const actionReview={
    open:actionReviewVisible,
    identity:actionReviewField?.data?.id,
    title:actionReviewField?.data?.title||'确认操作',
    source:actionReviewField?.data?.source,
    message:snapshot.fields['sidebar-tool-action-summary']?.textContent||'',
    confirmLabel:snapshot.fields['sidebar-tool-action-continue']?.textContent||'继续',
    cancelLabel:actionReviewField?.data?.cancelLabel||'取消',
    tone:actionReviewField?.data?.tone,
    onConfirm:event=>view.dispatch('sidebar-tool-action-continue','click',event),
    onCancel:reason=>view.dispatch('sidebar-tool-action-cancel','click',{reason})
  };
  const inlineActionReview=actionReviewField?.data?.inline===true;
  const context = React.useMemo(() => ({view, snapshot, refs}), [view, snapshot]);
  return <ToolContext.Provider value={context}><div className="sidebar-tool-host od-stack">
{!inlineActionReview&&<Confirmation {...actionReview}/>}

<ImportSheet open={importOpen} blockFiles={marketReview !== null||fixedOfficial} busy={Boolean(marketReview?.busy)}
  onBackdrop={event=>marketReview ? dismissImport() : view.dispatch('sidebar-tool-import-close','click',event.nativeEvent)}
  onFileDrop={event=>{if(!marketReview)view.dispatch('sidebar-tool-file','drop',event.nativeEvent);}}>
{marketReview ? <section id="sidebar-tool-import" className="sidebar-tool-import od-surface od-market-install-sheet"
  ref={node=>{if(node)refs.current.set('sidebar-tool-import',node);else refs.current.delete('sidebar-tool-import');}}
  role="dialog" aria-modal="true" aria-labelledby="sidebar-tool-import-heading" tabIndex={-1}
  aria-busy={marketReview.busy} data-phase={marketReview.phase}>
  <div className="sidebar-tool-import-head od-toolbar">
    <strong id="sidebar-tool-import-heading">{marketReview.phase==='review'?
      (marketReview.details?.previousVersion?'审阅应用更新':'审阅应用安装'):
      marketReview.phase==='installed'?
        (marketReview.details?.previousVersion?'更新完成':'安装完成'):
      marketReview.phase==='cancelled'?'已取消安装':
      marketReview.phase==='unknown'?'尚未确认安装结果':
      marketReview.phase==='installing'?'正在安装…':'安装审阅'}</strong>
    <IconButton label={['installed','cancelled'].includes(marketReview.phase)?'关闭':'稍后继续'}
      className="sidebar-tool-icon-action od-market-close"
      disabled={marketReview.busy} onClick={dismissImport}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>
    </IconButton>
  </div>
  <div className="od-import-sheet-body od-market-review">
    {marketReview.details ? <>
      <div className="od-market-identity">
        <span className="od-market-app-icon"><MarketGlyph kind="app"/></span>
        <div className="od-market-identity-copy">
          <h2 className="od-market-app-name">{marketReview.title}</h2>
          <p className="od-market-publisher" title="已核对配置的发行渠道，不代表认证了开发者身份">
            发行渠道 · {marketOriginHost(marketReview.details.origin)}
          </p>
        </div>
      </div>
      <div className="od-market-version-line">
        <span className="od-market-version-label">{marketReview.details.previousVersion?'版本更新':'安装版本'}</span>
        <div className="od-market-version-numbers">
          {marketReview.details.previousVersion&&<>
            <span className="od-market-version-from">v{marketReview.details.previousVersion}</span>
            <span className="od-market-version-arrow"><MarketGlyph kind="arrow"/></span>
          </>}
          <strong>v{marketReview.details.version}</strong>
        </div>
      </div>
      {marketReview.phase==='review'&&<>
        <MarketScriptsNotice review={marketReview} act={view.marketInstallActions?.act}/>
        {marketReview.details.description&&<p className="od-market-description">{marketReview.details.overview??marketReview.details.description}</p>}
        {marketReview.details.identicalInstalledPackage&&
          <p className="od-market-same-package"><MarketGlyph kind="check"/> 本机已有完全相同的版本与内容，确认后只核对原安装结果。</p>}
        <section className="od-market-section" aria-labelledby="od-market-permissions-title">
          <div className="od-market-section-head">
            <span className="od-market-section-icon"><MarketGlyph kind="shield"/></span>
            <h3 id="od-market-permissions-title">权限与访问</h3>
            <span className="od-market-section-aside">{(marketReview.details.capabilityCodes??[]).length} 项声明</span>
          </div>
          {(marketReview.details.capabilityCodes??[]).length?
            <div className="od-market-capability-list">
              {(marketReview.details.capabilityCodes??[]).slice(0,3).map(code=>
                <MarketCapabilityRow key={code} code={code}
                  isNew={(marketReview.details.addedCodes??[]).includes(code)&&Boolean(marketReview.details.previousVersion)}/>)}
              {(marketReview.details.capabilityCodes??[]).length>3&&
                <details className="od-market-more-capabilities">
                  <summary>查看其余 {(marketReview.details.capabilityCodes??[]).length-3} 项能力</summary>
                  <div className="od-market-capability-list">
                    {marketReview.details.capabilityCodes.slice(3).map(code=>
                      <MarketCapabilityRow key={code} code={code}
                        isNew={(marketReview.details.addedCodes??[]).includes(code)&&Boolean(marketReview.details.previousVersion)}/>)}
                  </div>
                </details>}
            </div>:<p className="od-market-empty-permissions">未声明额外浏览器能力</p>}
          <div className="od-market-site-scope">
            <span className="od-market-site-icon"><MarketGlyph kind="web"/></span>
            {marketReview.details.page?<div>
              <strong>网页运行范围</strong>
              <p>{marketReview.details.page.matches.join('、')}</p>
              {marketReview.details.page.excluded.length>0&&<p>排除 {marketReview.details.page.excluded.join('、')}</p>}
              <p>{marketReview.details.page.origins?'确认时检查网站访问权限，缺少时由 Chrome 请求授权。范围为 '+marketReview.details.page.origins.join('、'):
                '仅在 Chrome 已允许访问的网站运行，安装时不申请网站权限。'}</p>
            </div>:<div>
              <strong>{(marketReview.details.capabilityCodes??[]).every(code=>MARKET_NO_SITE_CAPABILITIES.has(code))?
                '无需网站访问':'网站访问按需授权'}</strong>
              <p>安装本身不授予网站访问；实际站点范围由权限系统管理。</p>
            </div>}
          </div>
        </section>
        {marketReview.details.previousVersion&&<section className="od-market-section od-market-changes"
          aria-labelledby="od-market-changes-title">
          <div className="od-market-section-head">
            <span className="od-market-section-icon"><MarketGlyph kind="arrow"/></span>
            <h3 id="od-market-changes-title">本次变化</h3>
          </div>
          {(marketReview.details.addedCodes??[]).length===0&&(marketReview.details.removedCodes??[]).length===0?
            <div className="od-market-unchanged"><MarketGlyph kind="check"/> 权限声明没有变化</div>:
            <div className="od-market-change-details">
              {(marketReview.details.addedCodes??[]).length>0&&<p>
                <strong>新增能力</strong> · {marketReview.details.addedCodes.map(code=>
                  MARKET_CAPABILITY_UI[code]?.[0]||'其他受限能力').join('、')}
              </p>}
              {(marketReview.details.removedCodes??[]).length>0&&<p>
                <strong>移除能力</strong> · {marketReview.details.removedCodes.map(code=>
                  MARKET_CAPABILITY_UI[code]?.[0]||'其他受限能力').join('、')}
              </p>}
            </div>}
          <p className="od-market-secondary-note">仅比较已核验的能力声明；发行包未提供功能更新日志。</p>
        </section>}
        <section className="od-market-retention" aria-label="安装与数据影响">
          <span className="od-market-retention-icon"><MarketGlyph kind="check"/></span>
          <div>
            <strong>{marketReview.details.previousVersion?'保留现有数据':marketReview.details.page?'侧栏按需打开，网页功能自动运行':'安装不会自动执行应用代码'}</strong>
            <p>{marketReview.details.previousVersion?
              '正常更新不会主动清除应用数据；原有停用状态延续。':marketReview.details.page?'停用或卸载应用会同时停止网页功能。':'安装完成后由你决定何时打开使用。'}
            </p>
            {marketReview.details.previousDisabled&&<p className="od-market-retained-disabled">当前应用已停用，更新后仍保持停用。</p>}
          </div>
        </section>
      </>}
    </> : marketReview.summary.map((line,index)=><p key={index} className="od-market-fallback-line">{line}</p>)}
    {marketReview.phase!=='review'&&<div className="od-market-feedback"
      role={marketReview.phase==='error'?'alert':'status'} aria-live="polite">
      <MarketGlyph kind={marketReview.phase==='installed'?'check':'info'}/>
      <p>{marketReview.message}</p>
    </div>}
    {marketReview.phase!=='review'&&<MarketScriptsNotice review={marketReview} act={view.marketInstallActions?.act}/>}
    {marketReview.details&&<details className="sidebar-tool-technical-details od-market-advanced od-disclosure od-disclosure--flat">
      <summary>高级信息 <span>应用身份与发行校验</span></summary>
      <dl>
        <div><dt>应用 ID</dt><dd>{marketReview.details.id||'未提供'}</dd></div>
        <div><dt>完整来源</dt><dd>{marketReview.details.origin}</dd></div>
        <div><dt>SHA-256</dt><dd>{marketReview.details.sha256||'尚无校验摘要'}</dd></div>
        {Number.isSafeInteger(marketReview.details.packageBytes)&&
          <div><dt>发行包大小</dt><dd>{marketReview.details.packageBytes.toLocaleString('zh-CN')} 字节</dd></div>}
        <div><dt>原始能力标识</dt><dd>{(marketReview.details.capabilityCodes??[]).join(' · ')||'无'}</dd></div>
        {marketReview.details.page&&<div><dt>网页入口</dt><dd>{marketReview.details.page.fixed?'固定网页入口':
          '顶层 USER_SCRIPT / '+marketReview.details.page.runAt}</dd></div>}
      </dl>
      <p>校验固定发行内容不等于发布者身份认证；具体网站授权由现有权限系统决定。</p>
    </details>}
    {!marketReview.details&&marketReview.technical.length>0&&
      <details className="sidebar-tool-technical-details od-market-advanced od-disclosure od-disclosure--flat">
        <summary>高级信息</summary>
        {marketReview.technical.map((line,index)=><p key={index}>{line}</p>)}
      </details>}
  </div>
  <div className="od-import-sheet-footer od-market-footer">
    {marketReview.phase==='review'&&
      <p className="od-market-footer-note">确认一次即可提交此固定版本；关闭可以稍后继续审阅。</p>}
    <div className="od-market-actions">{marketReview.actions.map((action,index)=>
      <Button key={action.id} variant={index===0?'primary':'secondary'}
        disabled={marketReview.busy} onClick={event=>{if(!marketReviewRef.current?.busy)view.marketInstallActions?.act(action.id,event);}}>
        {action.label}
      </Button>)}</div>
  </div>
</section> : <ToolField as="section" id="sidebar-tool-import" className="sidebar-tool-import od-surface"
  role="dialog" aria-modal={importOpen} aria-labelledby="sidebar-tool-import-heading" hidden={true} tabIndex={-1}>
<div className="sidebar-tool-import-head od-toolbar">
<strong id="sidebar-tool-import-heading">
{fixedOfficial ? fixedReviewTitle : "导入扩展"}
</strong>
<ToolField as="button" type="button" id="sidebar-tool-import-close" className="sidebar-tool-icon-action od-icon-button"
  title={fixedOfficial?extensionCenterText(locale,'close'):"取消导入"} aria-label={fixedOfficial?extensionCenterText(locale,'close'):"取消导入"}>
<svg viewBox="0 0 24 24" aria-hidden="true">
<path d="M5 5l14 14M19 5 5 19">

</path>

</svg>

</ToolField>

</div>
<div className="od-import-sheet-body">
{!fixedOfficial&&<>
<label htmlFor="sidebar-tool-file">
{reviewing ? "更换安装包" : "选择安装包"}
</label>
<ToolFileInput value={snapshot.fields['sidebar-tool-file'].value} disabled={snapshot.fields['sidebar-tool-file'].disabled}
  onChoose={actions.chooseFile} onCancel={actions.cancelFile}/>
</>}
{fixedOfficial&&!reviewing&&snapshot.fields['sidebar-tool-file-error']?.hidden!==false&&
  <p className="sidebar-tool-import-hint" role="status">{extensionCenterText(locale,'checkingPackage')}</p>}
<ToolField as="p" id="sidebar-tool-file-error" className="sidebar-tool-file-error" role="alert" hidden={true}/>
{!pageScriptsRecovery&&<ToolField as="div" id="sidebar-tool-user-scripts-recovery" className="od-import-scripts-recovery">
  <div>
    <strong className="od-title" role="alert">需要核对旧版网页功能</strong>
    <p>请在<button ref={scriptsSettings} type="button" className="od-import-scripts-settings"
      aria-label="打开 Chrome 扩展设置" aria-describedby="sidebar-tool-user-scripts-guide"
      aria-disabled={scriptsRecovery.data.opening||scriptsRecovery.data.check==='checking'}
      onClick={event=>view.dispatch('sidebar-tool-user-scripts-recovery','settings',event.nativeEvent)}>
      Chrome 扩展设置
    </button>中<span id="sidebar-tool-user-scripts-guide">开启「允许运行用户脚本」，然后返回重试。更新前需要核对旧版网页功能已撤销。已选安装包会保留。</span></p>
  </div>
  {scriptsHelpLink}
  {scriptsRecovery.data.openFailed&&
    <p role="status">无法打开设置。请在 Chrome 地址栏输入 <code>chrome://extensions</code>，找到当前扩展，点击「详情」后开启该开关。</p>}
</ToolField>}
{!fixedOfficial&&!reviewing && <p className="sidebar-tool-import-hint">也可将 .opendesk-tool.json 或 .opendesk-page.json 拖入此窗口。</p>}
<ToolField as="div" id="sidebar-tool-preview" className="sidebar-tool-preview" hidden={true}>
<div className="sidebar-tool-preview-heading">
<ToolField as="strong" id="sidebar-tool-preview-title"/>
<ToolField as="span" id="sidebar-tool-preview-version"/>
</div>
<ToolField as="div" id="sidebar-tool-update" className="sidebar-tool-update" hidden={true}>
<ToolField as="p" id="sidebar-tool-update-versions"/>
<ToolField as="p" id="sidebar-tool-update-impact"/>
<ToolField as="p" id="sidebar-tool-update-warning" className="sidebar-tool-update-warning" hidden={true}/>
</ToolField>
<ToolField as="p" id="sidebar-tool-preview-description" forceHidden={pageScriptsRecovery}/>
<ToolField as="details" id="sidebar-tool-permissions-details" className="sidebar-tool-permissions-details od-disclosure od-disclosure--flat">
<summary><ToolField as="span" id="sidebar-tool-permission-summary"/></summary>
<div className="sidebar-tool-permission-body">
{fixedOfficial&&snapshot.fields['sidebar-tool-preview-capabilities'].rows.length>0?
  <ul id="sidebar-tool-preview-capabilities" className="od-import-capability-list">
    {snapshot.fields['sidebar-tool-preview-capabilities'].rows.map(({label},index)=><li key={index}>{label}</li>)}
  </ul>:<ToolField as="p" id="sidebar-tool-preview-capabilities"/>}
<ToolField as="p" id="sidebar-tool-update-capabilities"/>
</div>
</ToolField>
<ToolField as="p" id="sidebar-tool-preview-source"/>
<ToolField as="details" id="sidebar-tool-technical-details" className="sidebar-tool-technical-details od-disclosure od-disclosure--flat">
<summary>技术详情 · 文件与校验信息</summary>
<ToolField as="p" id="sidebar-tool-preview-file" className="sidebar-tool-preview-file"/>
</ToolField>
</ToolField>
<ToolField as="details" id="page-install-import-receipt" className="od-disclosure" hidden={true}>
<summary>
{"安装回执"}
</summary>
<ToolField as="p" id="page-install-import-receipt-text">

</ToolField>

</ToolField>
{pageScriptsRecovery ? <>
  <ToolField as="div" id="sidebar-tool-user-scripts-recovery"
    className="od-import-scripts-recovery od-import-page-warning od-alert od-alert--warning">
    <div role="alert" aria-atomic="true" className="od-import-page-warning-summary">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.4 4.6 2.9 17.5A1.7 1.7 0 0 0 4.4 20h15.2a1.7 1.7 0 0 0 1.5-2.5L13.6 4.6a1.85 1.85 0 0 0-3.2 0Z"/>
        <path d="M12 9v4m0 3h.01"/>
      </svg>
      <div>
        <h3>{scriptsRecovery.data.installedWaiting?(scriptsRecovery.data.check==='available'?'已安装，请检查网页功能':'已安装，网页功能待开启'):
          scriptsRecovery.data.updating?'更新结果需要核对':'安装结果需要核对'}</h3>
        <p>{scriptsRecovery.data.installedWaiting?'安装已保存。':
          '确认时 Chrome 无法运行用户脚本。'+(scriptsRecovery.data.retainedRevision==null?'已选安装包仍保留。':
          '旧版 r'+scriptsRecovery.data.retainedRevision+' 和已选安装包仍保留。')}
          {' 检测不会重新安装。'}</p>
      </div>
    </div>
    <div className="od-import-page-warning-actions">
      <button ref={scriptsSettings} type="button" className="od-button od-button--secondary"
        aria-label="打开 Chrome 扩展设置"
        aria-disabled={scriptsRecovery.data.opening||scriptsRecovery.data.check==='checking'}
        onClick={event=>view.dispatch('sidebar-tool-user-scripts-recovery','settings',event.nativeEvent)}>
        打开 Chrome 扩展设置
      </button>
      <button type="button" className="od-button od-button--secondary"
        aria-disabled={scriptsRecovery.data.opening||scriptsRecovery.data.check==='checking'}
        onClick={event=>view.dispatch('sidebar-tool-user-scripts-recovery','check',event.nativeEvent)}>重新检测</button>
      {scriptsHelpLink}
    </div>
    <p role="status" className="od-import-page-warning-status">
      {{checking:'正在检测…',
        available:scriptsRecovery.data.installedWaiting?'Chrome 开关已开启。点「完成」后，在「扩展」打开「'+
          snapshot.fields['sidebar-tool-preview-title'].textContent+'」的详情，确认网页功能状态。':
          'Chrome 开关已开启。请到「扩展」核对已安装版本。',
        unavailable:'Chrome 尚未允许用户脚本。',
        unknown:'无法确认 Chrome 状态，请稍后重新检测。'}[scriptsRecovery.data.check]}
      {scriptsRecovery.data.check!=='checking'&&scriptsRecovery.data.check!=='available'&&
        (scriptsRecovery.data.openFailed?
          <> 无法打开设置。请在 Chrome 地址栏输入 <code>chrome://extensions</code>，找到当前扩展并打开「详细信息」，开启「允许运行用户脚本」后返回检测。</>:
          (!scriptsRecovery.data.check||scriptsRecovery.data.check==='unavailable')&&
          ' 在 Chrome 扩展设置中开启「允许运行用户脚本」，再返回检测。')}
    </p>
  </ToolField>
  <details className="sidebar-tool-technical-details od-disclosure od-disclosure--flat">
    <summary>安装状态详情</summary>
    <ToolField as="p" id="page-install-import-status"/>
  </details>
</> : <ToolField as="p" id="page-install-import-status" role="status" aria-live="polite" hidden={true}/>}
</div>
<div className="od-import-sheet-footer" hidden={snapshot.fields['sidebar-tool-preview'].hidden}>
{pageScriptsRecovery&&scriptsRecovery.data.installedWaiting?
  <button type="button" className="od-button" onClick={event=>view.dispatch('sidebar-tool-import-close','click',event.nativeEvent)}>完成</button>:
<ToolField as="button" type="button" id="sidebar-tool-install" className="od-button" disabled={true}>
{"确认安装"}
</ToolField>}
</div>
</ToolField>}
</ImportSheet>

<aside className="sidebar-tool-development-panel od-stack" aria-label="OpenDesk 开发工具"
  hidden={concealed||previewStatus.hidden!==false}>
  <div className="od-toolbar" role="group" aria-label="应用调试控制">
    <details className="od-disclosure od-disclosure--flat sidebar-tool-development-info">
      <summary>OpenDesk 开发信息</summary>
      <ToolField as="p" id="sidebar-tool-readonly-banner" className="hint" role="note" hidden={true}/>
      <p className="hint">调试使用隔离测试数据，不会使用正式应用数据。</p>
    </details>
    {debugPreview&&<IconButton className="sidebar-tool-stop-debug" label={translateUiText('develop.appDebug.stop',{},locale)}
      onClick={onStopDebug}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" style={{fill:'currentColor',stroke:'none'}}/></svg>
    </IconButton>}
  </div>
  {previewStatus.data?.state==='error'&&!previewStatus.hidden&&
    <p className="sidebar-tool-status" data-state="error" role="status">{previewStatus.textContent}</p>}
  <ToolField as="p" id="sidebar-tool-development-status" className="sidebar-tool-status" role="status" hidden={true}/>
</aside>

<ToolField as="section" id="sidebar-tool-display" forceHidden={concealed} className="sidebar-tool-display" aria-label="当前工具界面" hidden={true}>
<div className="sidebar-tool-view-head od-toolbar od-page-head">
<ToolField as="button" type="button" id="sidebar-tool-back" forceHidden={debugPreview||!showListBack} className="sidebar-tool-icon-action od-icon-button" title="返回工具列表" aria-label="返回自定义工具列表">
<svg viewBox="0 0 24 24" aria-hidden="true">
<path d="m14 5-7 7 7 7M7 12h14">

</path>

</svg>

</ToolField>
<ToolField as="strong" id="sidebar-tool-title" className="od-page-title"
  role="heading" aria-level={2}/>
{cookieCompactGrantVisible&&<button type="button" id="sidebar-tool-cookie-grant-compact"
  data-cookie-grant-only="true"
  className="od-button od-button--secondary sidebar-tool-cookie-grant-compact"
  disabled={snapshot.fields['sidebar-tool-cookie-site-toggle']?.disabled===true}
  onClick={requestCookieGrant}>授权</button>}
<ToolField as="button" type="button" id="sidebar-tool-primary-action" className="sidebar-tool-icon-action od-icon-button" title="当前页面操作" aria-label="当前页面操作" hidden={true}>
<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
{topAction==='new' ? <path d="M12 5v14M5 12h14"/> :
 topAction==='edit' ? <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z"/> :
 <path d="M4 3h14l3 3v15H3V3h1M7 3v6h10V3M7 21v-8h10v8"/>}
</svg>
</ToolField>
<ToolField as="button" type="button" id="sidebar-tool-secondary-action" className="sidebar-tool-icon-action od-icon-button" title="更多操作" aria-label="更多操作" aria-haspopup="true" aria-expanded="false" hidden={true}>
<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
{secondaryAction==='transfer'
  ? <><path d="M7 17V4m-4 4 4-4 4 4M17 7v13m-4-4 4 4 4-4"/></>
  : <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>}
</svg>
</ToolField>
<HeaderActionsBoundary scope={snapshot.fields['sidebar-tool-header-actions']?.data?.scope||''}>
<ToolHeaderActions view={view} field={snapshot.fields['sidebar-tool-header-actions']}
  available={active&&!concealed&&snapshot.fields['sidebar-tool-display']?.hidden===false&&
    snapshot.fields['sidebar-tool-settings-view']?.hidden!==false&&!importOpen&&!reviewing&&!actionReviewVisible}/>
</HeaderActionsBoundary>
<TrustedConversationHeaderSlot/>

<ToolField as="button" type="button" id="sidebar-tool-conversation-toggle"
  className="sidebar-tool-icon-action od-icon-button od-conversation-frame-trigger"
  title="AI 对话" aria-label="AI 对话" aria-controls="sidebar-tool-frame"
  aria-expanded="false" aria-pressed="false" hidden={true}>
  <span className="od-conversation-ai-glyph" aria-hidden="true">AI</span>
</ToolField>
<div className="sidebar-tool-header-actions" role="group" aria-label="工具管理"
  data-management-ui="direct-actions-v1" hidden={!managementActionsVisible}>
<ToolField as="button" type="button" id="sidebar-tool-settings-open" className="sidebar-tool-icon-action od-icon-button"
  title="工具设置" aria-label="工具设置" aria-controls="sidebar-tool-settings-view"
  aria-expanded="false" hidden={true} nodeRef={runtimeRefs.settingsControl}>
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M10 2h4l.5 2.5 2 1 2.4-1 2.3 3-1.7 2v3l1.7 2-2.3 3-2.4-1-2 1L14 21h-4l-.5-2.5-2-1-2.4 1-2.3-3 1.7-2v-3l-1.7-2 2.3-3 2.4 1 2-1Z"/>
  </svg>
</ToolField>
<ToolField as="button" type="button" id="sidebar-tool-remove" className="sidebar-tool-icon-action od-icon-button"
  title="卸载工具及本地数据" aria-label="卸载当前工具及本地数据" disabled={true}>
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M10 4h4m-8 3 1 13h10l1-13M10 11v5m4-5v5"/>
  </svg>
</ToolField>
</div>

</div>
{trustedControls}
<ToolField as="button" type="button" id="sidebar-tool-cookie-page-import-stop"
  className="od-button od-button--secondary" hidden={true}/>
{inlineActionReview&&<Confirmation {...actionReview} inline/>}
{!appPageHelp?.hidden&&appPageHelp?.data?.href&&<p className="sidebar-tool-status" role="status">
  <a className="od-import-scripts-help" href={appPageHelp.data.href} target="_blank" rel="noopener noreferrer">
    {extensionCenterText(locale,'webFeaturesHelpLink')}
  </a>
</p>}
<section id="sidebar-tool-adblock-native" hidden={!snapshot.legacyAdblockVisible}>此版本 AdBlock 的旧控制界面已退役。请在扩展中心更新至正式 React 版本；你仍可停用或卸载，可信服务负责清理该工具自有规则。</section><StayFocusQuickAdd model={snapshot.trustedSettings.stayFocus} actions={view.trustedSettingsActions.stayFocus}/>
<div id="sidebar-tool-frame" className="sidebar-tool-frame" ref={runtimeRefs.frameRoot}
  role={workspaceTab?.labelledBy?'tabpanel':undefined} aria-labelledby={workspaceTab?.labelledBy||undefined}
  data-workspace-tab-hidden={workspaceTab?.hidden?'true':undefined}/>
<section id="sidebar-tool-ai-proxy-native" className="sidebar-tool-ai-proxy-native" aria-label="AI 智能访问可信设置" hidden={!snapshot.trustedSettings.aiAccess?.visible}><AiAccessSettings model={snapshot.trustedSettings.aiAccess} actions={view.trustedSettingsActions.aiAccess}/></section><ToolField as="button" type="button" id="sidebar-tool-launch" className="od-button" hidden={true}>
{"打开工具"}
</ToolField>
<ToolField as="section" id="sidebar-tool-retired-draft" className="sidebar-tool-settings-view od-surface" aria-label="停用前的草稿"
  forceHidden={snapshot.fields['sidebar-tool-settings-view'].hidden}>
<p>
{"草稿副本仅保留在当前窗口，关闭前可复制。"}
</p>
<textarea id="sidebar-tool-retired-draft-text" aria-label="可复制的草稿副本" readOnly className="od-field"
  value={snapshot.fields['sidebar-tool-retired-draft-text'].value}/>
<ToolField as="button" type="button" id="sidebar-tool-retired-draft-dismiss" className="od-button">
{"清除草稿副本"}
</ToolField>

</ToolField>
<ToolField as="section" id="sidebar-tool-settings-view" aria-label="工具设置" hidden={true}>
<section className="sidebar-tool-settings-product" aria-label={snapshot.labels.extensionSettings}>
{trustedSettingsControls}
<ToolField as="button" type="button" id="sidebar-tool-adblock-product-settings"
  className="od-button od-button--secondary" hidden={true}>{"广告拦截设置"}</ToolField>
<ToolField as="div" id="sidebar-tool-toc-language" className="sidebar-tool-language-row" hidden={true}>
<label htmlFor="sidebar-tool-toc-language-select">
<ToolLabel name="languageLabel"/>
</label>
<select id="sidebar-tool-toc-language-select" className="od-field" aria-label={snapshot.labels.languageLabel}
  value={snapshot.fields['sidebar-tool-toc-language-select'].value} disabled={snapshot.fields['sidebar-tool-toc-language-select'].disabled}
  onChange={actions.language}>
<option value="follow">{snapshot.labels.followLanguage}</option>
{(snapshot.fields['sidebar-tool-toc-language-select'].rows?.length?
 snapshot.fields['sidebar-tool-toc-language-select'].rows:
 [{id:'zh-CN',label:'简体中文'},{id:'en',label:'English'}]).map(row=>
 <option key={row.id} value={row.id}>{row.label}</option>)}

</select>

</ToolField>
<ToolField as="button" type="button" id="sidebar-tool-language-manage" className="od-button od-button--secondary"
  title="切换语言 / Language" aria-label="语言 / Language" hidden={true}>语言</ToolField>
<ToolField as="div" id="sidebar-tool-prompt-web-row" className="sidebar-toc-settings-row sidebar-tool-prompt-native" hidden={true}>
<span className="sidebar-tool-prompt-native-info">
<strong>
{snapshot.fields['sidebar-tool-prompt-web-row'].attributes['data-label']}
</strong>
</span>
<ToolField as="button" type="button" id="sidebar-tool-prompt-web-action" className="ps-host-switch" role="switch" aria-checked="true" disabled={true}>

</ToolField>

</ToolField>
<ToolField as="div" id="sidebar-tool-prompt-native-row" className="sidebar-toc-settings-row sidebar-tool-prompt-native" hidden={true}>
<span className="sidebar-tool-prompt-native-info">
<strong>
{snapshot.fields['sidebar-tool-prompt-native-row'].attributes['data-label']}
</strong>
</span>
<ToolField as="button" id="sidebar-tool-prompt-native-action" type="button" aria-pressed="false" className="od-button od-button--secondary ps-host-switch">
{"启用右键"}
</ToolField>

</ToolField>
<ToolField as="div" id="sidebar-tool-generic-site-scope" className="sidebar-toc-settings-scope">
<div>
<ToolField as="span" className="sidebar-toc-settings-caption" id="sidebar-tool-settings-scope-label">
{"当前网站授权"}
</ToolField>
<ToolField as="strong" id="sidebar-tool-settings-target">
{"请选择适用网页"}
</ToolField>

</div>
<ToolField as="button" type="button" id="sidebar-tool-settings-scope" hidden={true} className="od-button od-button--secondary">
{"只设置本页"}
</ToolField>

</ToolField>
<ToolField as="div" id="sidebar-tool-generic-site-binary" className="sidebar-toc-settings-binary" role="group" aria-label="当前网站授权">
<ToolField as="button" type="button" id="sidebar-tool-settings-allow" aria-pressed="false" className="od-button od-button--secondary">
{"授权当前网站"}
</ToolField>
<ToolField as="button" type="button" id="sidebar-tool-settings-deny" aria-pressed="false" className="od-button od-button--danger">
{"撤销当前网站授权"}
</ToolField>

</ToolField>
<ToolField as="p" id="sidebar-tool-settings-hint" className="sidebar-toc-settings-hint" role="status">

</ToolField>
<div className="sidebar-tool-site-shortcuts" role="group" aria-label="网页增强操作" hidden={!siteShortcutsVisible}>
<ToolField as="button" type="button" id="sidebar-tool-visibility" className="sidebar-tool-icon-action od-icon-button"
  title="显示或隐藏此网站的悬浮目录" aria-label="显示或隐藏此网站的悬浮目录" aria-pressed="true" hidden={true}>
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
  <span><ToolLabel name="overlayName"/></span>
</ToolField>
<ToolField as="button" type="button" id="sidebar-tool-context-menu" className="sidebar-tool-icon-action od-icon-button"
  title="为当前网站启用右键菜单" aria-label="为当前网站启用右键菜单" aria-pressed="false" hidden={true}>
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M4 5h16M4 12h16M4 19h16M9 3v4M15 10v4M11 17v4"/>
  </svg>
  <span>网页右键菜单</span>
</ToolField>
</div>
<ToolField as="div" id="sidebar-tool-visibility-settings" hidden={true}>
<strong className="sidebar-toc-settings-title">
<ToolLabel name="overlayHeading"/>
</strong>
<div className="sidebar-toc-settings-row">
<span>
<ToolLabel name="websiteHeading"/>
</span>
<ToolField as="button" type="button" id="sidebar-tool-settings-site-visibility" className="sidebar-toc-visibility-toggle">
{"隐藏"}
</ToolField>

</div>
<div className="sidebar-toc-settings-row">
<span>
<ToolLabel name="pageHeading"/>
</span>
<ToolField as="button" type="button" id="sidebar-tool-settings-page-visibility" className="sidebar-toc-visibility-toggle">
{"隐藏"}
</ToolField>

</div>
<p className="sidebar-toc-settings-hint">
<ToolLabel name="overlayHint"/>
</p>

</ToolField>
<ToolField as="details" id="sidebar-tool-generic-site-advanced" className="sidebar-toc-advanced od-disclosure od-disclosure--flat" open={true}>
<summary>
<ToolLabel name="advancedHeading"/>
</summary>
<ToolField as="strong" className="sidebar-toc-settings-title" id="sidebar-tool-settings-sites-title">
{"已授权的网站"}
</ToolField>
<ToolGrantRows id="sidebar-tool-settings-sites" rows={snapshot.fields['sidebar-tool-settings-sites'].rows}
  emptyLabel={snapshot.fields['sidebar-tool-settings-sites'].emptyLabel} disabled={snapshot.fields['sidebar-tool-settings-sites'].disabled}
  className="sidebar-toc-settings-entries" onRevoke={actions.revoke}/>
<ToolField as="div" id="sidebar-tool-page-exceptions" hidden={true}>
<strong className="sidebar-toc-settings-title">
<ToolLabel name="exceptionsHeading"/>
</strong>
<ToolGrantRows id="sidebar-tool-settings-pages" rows={snapshot.fields['sidebar-tool-settings-pages'].rows}
  emptyLabel={snapshot.fields['sidebar-tool-settings-pages'].emptyLabel} disabled={snapshot.fields['sidebar-tool-settings-pages'].disabled}
  className="sidebar-toc-settings-entries" onRevoke={actions.revoke}/>

</ToolField>

</ToolField>
<TimeReviewSettings model={snapshot.trustedSettings.timeReview} actions={view.trustedSettingsActions.timeReview}/><StayFocusSettings model={snapshot.trustedSettings.stayFocus} actions={view.trustedSettingsActions.stayFocus}/>
</section>
<section className="sidebar-tool-settings-permissions" aria-label={snapshot.labels.permissionsManagement} hidden={!permissionVisible}>
<BookmarkSettings/>
<ToolField as="section" id="sidebar-tool-proxy-consent" className="od-surface od-surface--padded" aria-label="代理线路授权">
<strong>代理线路授权</strong>
<ToolField as="p" id="sidebar-tool-proxy-consent-info"/>
<ToolField as="button" type="button" id="sidebar-tool-proxy-consent-revoke" className="od-button od-button--secondary"/>
</ToolField>
{!cookieFirstUse&&<CookieSettings onRevoke={actions.revoke}/>}
</section>
<section className="sidebar-tool-management od-surface od-surface--padded" aria-label={snapshot.labels.appManagement}>
<div className="sidebar-toc-settings-row">
<span className="sidebar-tool-prompt-enable-info">
<ToolField as="strong" id="sidebar-tool-prompt-enable-label">
<ToolLabel name="toggleHeading"/>
</ToolField>
<ToolField as="small" id="sidebar-tool-prompt-enable-description" hidden={true}>
{"停用后提示词仍保留"}
</ToolField>

</span>
<ToolField as="button" type="button" id="sidebar-tool-enable" className="od-tool-management-switch"
  role="switch" aria-label="启用工具" aria-checked="true"/>
<ToolField as="button" type="button" id="sidebar-tool-enable-retry"
  className="od-button od-button--secondary" hidden={true}><ToolLabel name="retryRead"/></ToolField>

</div>
<ToolField as="p" id="sidebar-tool-enable-hint" className="sidebar-toc-settings-hint" role="status">

</ToolField>
<ToolField id="sidebar-tool-cookie-page-import-row" className="sidebar-toc-settings-row">
  <ToolField as="strong" id="sidebar-tool-cookie-page-import-label"/>
  <ToolField as="button" id="sidebar-tool-cookie-page-import-policy" className="od-tool-management-switch"
    role="switch" aria-labelledby="sidebar-tool-cookie-page-import-label"/>
</ToolField>
<ToolField as="button" type="button" id="sidebar-tool-open-tab" className="od-button od-button--secondary sidebar-tool-settings-open-tab" title="在新标签页打开" aria-label="在新标签页打开当前工具">
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h6v6m0-6-9 9M19 13v6H5V5h6"/></svg>
<ToolLabel name="openTabLabel"/>
</ToolField>
</section>
{snapshot.extensionAbout&&<ExtensionAbout key={snapshot.fields['sidebar-tool-display'].data.toolId} {...snapshot.extensionAbout}/>}

</ToolField>

</ToolField>

<ToolField as="p" id="sidebar-tool-status" className="sidebar-tool-status" role="status" aria-live="polite" hidden={true}>

</ToolField>

<UninstallDialog open={snapshot.fields['sidebar-tool-inline-remove'].hidden===false}
  title={'卸载「'+(snapshot.fields['sidebar-tool-inline-remove']?.data?.title||
    snapshot.fields['sidebar-tool-title']?.textContent||'当前扩展')+'」？'}
  busy={snapshot.fields['sidebar-tool-inline-remove-confirm'].disabled}
  returnFocusSelector="#sidebar-tool-remove"
  onCancel={event=>view.dispatch('sidebar-tool-inline-remove-cancel','click',event)}>
<ToolField as="section" id="sidebar-tool-inline-remove" className="sidebar-tool-inline-remove od-surface" aria-label="卸载工具确认" hidden={true}>
<ToolField as="p" id="sidebar-tool-inline-remove-text">

</ToolField>
<div className="sidebar-tool-inline-remove-actions od-uninstall-dialog-actions">
<ToolField as="button" type="button" id="sidebar-tool-inline-remove-cancel" data-uninstall-cancel="true" className="od-button od-button--secondary">
{"取消"}
</ToolField>
<ToolField as="button" type="button" id="sidebar-tool-inline-remove-confirm" className="od-button od-uninstall-confirm">
{"确认卸载"}
</ToolField>

</div>

</ToolField>
</UninstallDialog>
{cookieConsentVisible&&<CookieConsentDialog
  description={snapshot.fields['sidebar-tool-cookie-help']?.textContent||''}
  disabled={snapshot.fields['sidebar-tool-cookie-site-toggle']?.disabled===true||
    !snapshot.fields['sidebar-tool-cookie-help']?.textContent?.trim()}
  onClose={dismissCookieConsent} onAuthorize={requestCookieGrant}/>}
{renderNotifications&&<NotificationViewport view={view} snapshot={snapshot} visible={active&&!concealed}/>}
</div></ToolContext.Provider>;
}

function CookieConsentDialog({description,disabled,onClose,onAuthorize}) {
  const closeRef=React.useRef(null),authorizeRef=React.useRef(null);
  React.useEffect(()=>{
    const prior=document.activeElement;
    closeRef.current?.focus({preventScroll:true});
    return ()=>{if(prior?.isConnected)prior.focus?.({preventScroll:true});};
  },[]);
  const content=<div className="sidebar-tool-cookie-consent-overlay">
    <section role="dialog" aria-modal="true" aria-labelledby="sidebar-tool-cookie-consent-title"
      aria-describedby="sidebar-tool-cookie-consent-description"
      className="sidebar-tool-cookie-consent-dialog"
      onKeyDown={event=>{
        if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();return;}
        if(event.key!=='Tab')return;
        const buttons=[closeRef.current,authorizeRef.current].filter(node=>node&&!node.disabled);
        if(!buttons.length)return;
        if(event.shiftKey&&document.activeElement===buttons[0]){
          event.preventDefault();buttons.at(-1).focus();
        }else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){
          event.preventDefault();buttons[0].focus();
        }
      }}>
      <div className="sidebar-tool-cookie-consent-head">
        <h2 id="sidebar-tool-cookie-consent-title">Cookie 管理授权</h2>
        <button type="button" ref={closeRef}
          className="sidebar-tool-cookie-consent-close od-icon-button"
          aria-label="关闭授权弹窗" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg>
        </button>
      </div>
      <p id="sidebar-tool-cookie-consent-description" className="sidebar-tool-cookie-consent-description">
        {description||'正在读取授权范围，请稍候。'}
      </p>
      <button type="button" id="sidebar-tool-cookie-consent-allow" ref={authorizeRef}
        data-cookie-grant-only="true"
        className="od-button od-button--primary sidebar-tool-cookie-consent-allow"
        disabled={disabled} onClick={onAuthorize}>允许授权</button>
    </section>
  </div>;
  return typeof document==='undefined'?content:createPortal(content,document.body);
}

function ImportSheet({open,onBackdrop,onFileDrop,blockFiles=false,busy=false,children}) {
  const [fileOver,setFileOver]=React.useState(false),depth=React.useRef(0);
  React.useEffect(()=>{if(!open){depth.current=0;setFileOver(false);}},[open]);
  const hasFiles=event=>Array.from(event.dataTransfer?.types||[]).includes('Files');
  const overlay=<div className="od-import-overlay" hidden={!open}
    data-file-drag={fileOver?'true':undefined}
    onDragEnter={event=>{
      if(!hasFiles(event))return;
      event.preventDefault();if(blockFiles)return;depth.current++;setFileOver(true);
    }}
    onDragOver={event=>{
      if(!hasFiles(event))return;
      event.preventDefault();event.dataTransfer.dropEffect=blockFiles?'none':'copy';
    }}
    onDragLeave={event=>{
      if(!hasFiles(event))return;
      depth.current=Math.max(0,depth.current-1);
      if(!depth.current)setFileOver(false);
    }}
    onDrop={event=>{
      if(blockFiles){event.preventDefault();event.stopPropagation();depth.current=0;setFileOver(false);return;}
      if(!hasFiles(event))return;
      event.preventDefault();event.stopPropagation();
      depth.current=0;setFileOver(false);if(!blockFiles)onFileDrop?.(event);
    }}>
    <button type="button" className="od-import-backdrop" tabIndex={-1}
      aria-label="关闭导入扩展" disabled={busy} onClick={onBackdrop}/>
    {children}
  </div>;
  // SSR keeps the single expected host; Chrome portals it out of scroll clipping.
  return typeof document==='undefined' ? overlay : createPortal(overlay,document.body);
}

function ToolLabel({name}) {return React.useContext(ToolContext).snapshot.labels[name];}

function CookieSettings({onRevoke}) {
  const {snapshot} = React.useContext(ToolContext);
  const {rows,emptyLabel,disabled} = snapshot.fields['sidebar-tool-cookie-other-sites'];
  const firstUse=snapshot.fields['sidebar-tool-cookie-permissions'].data?.mode==='first-use';
  const isCookieEditor=snapshot.fields['sidebar-tool-cookie-permissions'].data?.isCookieEditor===true;
  const compact=isCookieEditor&&!firstUse;
  return <ToolField as={compact?'details':'section'} id="sidebar-tool-cookie-permissions">
    {compact?<summary>Cookie 授权</summary>:<ToolField as="strong" id="sidebar-tool-cookie-heading"/>}
    {!firstUse&&!compact&&<ToolField as="p" id="sidebar-tool-cookie-target"/>}
    <ToolField as="p" id="sidebar-tool-cookie-help"/>
    <ToolField id="sidebar-tool-cookie-first-use">
      {compact&&<ToolField as="span" id="sidebar-tool-cookie-target"/>}
      <ToolField as="button" id="sidebar-tool-cookie-site-toggle" className="od-button"
        role={compact?'switch':undefined} aria-labelledby={compact?'sidebar-tool-cookie-target':undefined}/>
    </ToolField>
    {!firstUse&&<>
      {!isCookieEditor&&<ToolField as="button" type="button" id="sidebar-tool-cookie-values-toggle"
        className="od-button od-button--secondary"/>}
      <ToolGrantRows id="sidebar-tool-cookie-other-sites" rows={rows} emptyLabel={emptyLabel}
        disabled={disabled} rowClassName="sidebar-toc-settings-row" onRevoke={onRevoke} grantSwitches={compact}/>
    </>}
  </ToolField>;
}
function BookmarkSettings() {
  // First full-bookmark consent exposes scope immediately; routine granted
  // management keeps the same detail available without occupying the page.
  const {snapshot}=React.useContext(ToolContext);
  const firstUse=snapshot.fields['sidebar-tool-bookmark-grant'].attributes?.['aria-pressed']!=='true';
  return <ToolField as="section" id="sidebar-tool-bookmark-permissions"
    className="sidebar-tool-bookmark-permissions od-surface" aria-label="书签访问">
    <div className="sidebar-tool-bookmark-intro">
      <div className="sidebar-tool-bookmark-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4Z"/>
        </svg>
      </div>
      <div className="sidebar-tool-bookmark-copy">
        <ToolField as="strong" id="sidebar-tool-bookmark-heading"/>
        <ToolField as="p" id="sidebar-tool-bookmark-info"/>
      </div>
    </div>
    <ToolField as="button" type="button" id="sidebar-tool-bookmark-grant" className="od-button"/>
    <details className="od-disclosure od-disclosure--flat" open={firstUse}>
      <summary>查看权限范围</summary>
      <p>可读取、编辑、移动和删除 Chrome 全部书签，包括其他工具创建的内容。删除文件夹仍须单独确认。授权可随时撤销。</p>
    </details>
  </ToolField>;
}

function ToolField({as:Tag='div', id, children, nodeRef, forceHidden=false, ...props}) {
  const {view, snapshot, refs} = React.useContext(ToolContext), state = snapshot.fields[id];
  if (!state) throw new Error('E_SIDEBAR_TOOL_FIELD: ' + id);
  const ref = React.useCallback(node => {if (node) refs.current.set(id, node); else refs.current.delete(id); nodeRef?.(node);}, [refs, id, nodeRef]);
  const attrs = {...props, id, ref, hidden: state.hidden||forceHidden, title: state.title ?? props.title,
    className: state.className ?? props.className, ...state.attributes};
  for (const [key, value] of Object.entries(state.data)) attrs['data-' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())] = value;
  if (Tag === 'button') {attrs.disabled = state.disabled; attrs.type = props.type || 'button'; attrs.onClick = event => view.dispatch(id, 'click', event.nativeEvent);}
  if (Tag === 'details') {attrs.open = state.open; attrs.onToggle = event => {if (event.currentTarget.open !== view.fields[id].open) view.patch(id, {open:event.currentTarget.open});};}
  const content=state.textSet ? state.textContent : children ?? state.textContent;
  return <Tag {...attrs}>{content}</Tag>;
}

function ToolGrantRows({id, rows, emptyLabel, disabled, onRevoke, className, rowClassName='sidebar-tool-site-entry', grantSwitches=false}) {
  return <div id={id} className={className}>
    {rows.length ? rows.map(row => <div key={row.id} className={rowClassName}>
      <span title={row.text}>{row.text}</span><button type="button"
        className={grantSwitches?'od-tool-management-switch':'sidebar-tool-site-revoke'} disabled={disabled || row.disabled}
        role={grantSwitches?'switch':undefined} aria-checked={grantSwitches?true:undefined}
        aria-label={grantSwitches?'Cookie 授权 '+row.text:row.ariaLabel || row.label + ' ' + row.text}
        onClick={event => onRevoke(id, row.id, event)}>{grantSwitches?null:row.label}</button>
    </div>) : emptyLabel ? <p>{emptyLabel}</p> : null}
  </div>;
}

function ToolFileInput({value, disabled, onChoose, onCancel}) {
  const ref = React.useRef(null);
  // File selection cannot be controlled by React. Only clear it on controller
  // reset; cancelling a native picker is a separate, non-bubbling browser event.
  React.useLayoutEffect(() => {if (value === '') ref.current.value = '';}, [value]);
  React.useLayoutEffect(() => {
    const node = ref.current;
    node.addEventListener('cancel', onCancel); return () => node.removeEventListener('cancel', onCancel);
  }, [onCancel]);
  return <input ref={ref} id="sidebar-tool-file" type="file" accept=".json,application/json"
    aria-describedby="sidebar-tool-file-error" disabled={disabled} onChange={onChoose}/>;
}
