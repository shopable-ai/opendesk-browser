import * as React from 'react';
import {Button} from '@opendesk/ui';
import {createCookieSdkAdapter} from './adapters/browser-sdk.js';
import {createCookieController} from './controller/cookie-controller.js';
import {warnCookieFailure} from './controller/cookie-diagnostics.js';
import {cookieDraftBinding} from './domain/cookie-editor-draft.js';
import {CookieEditorView,CookieIconButton,CookieSiteBar} from './components/CookieEditorView.jsx';
import CookieInlineEditor from './components/CookieInlineEditor.jsx';
import CookieClearDialog from './components/CookieClearDialog.jsx';
import CookieImport from './components/CookieImport.jsx';
import CookieExport from './components/CookieExport.jsx';
import CookiePermissions from './components/CookiePermissions.jsx';
import CookieOfflineWorkspace from './components/CookieOfflineWorkspace.jsx';
import CookieChangeMonitor from './components/CookieChangeMonitor.jsx';
import {CookieAccounts} from './components/CookieAccounts.jsx';
import {CookieAccountMarket} from './components/CookieAccountExperiences.jsx';
import {CookieEnterprisePanel,CookieCustomizePanel,CookieCommunityPanel} from './components/CookieBusinessPanels.jsx';
import cookiePackage from '../package.json';

const PAGE_CHECK_GRACE_MS=4000;
const IMPORT_RECEIPT_TIMEOUT_MS=8000;
const outcomeHelp={save:'保存 Cookie，请核对 Chrome 中的记录。',remove:'删除 Cookie，请核对 Chrome 中的记录。',
  copy:'复制 Cookie，请核对剪贴板。',download:'下载 Cookie，请核对下载记录。'};

// The only transport is Controller -> Adapter -> public OpenDeskSDK.browser.
// Host permission, value grant and native receipts are never replaced in React.
export default function CookieEditorApp({request,hostRoot,setState,previewMode=false,browser,initialSection='cookie',teamClient=null}){
  const [view,setView]=React.useState(null);
  const [pageIdentityUnknown,setPageIdentityUnknown]=React.useState(false);
  const [mode,setMode]=React.useState('browser');
  const [section,setSection]=React.useState(initialSection);
  const [accountRoute,setAccountRoute]=React.useState('list');
  // Only trusted, redacted account metadata may enter React. Raw snapshots
  // and Cookie values never cross the Host boundary.
  const [accountState,setAccountState]=React.useState(null);
  const [accountBusy,setAccountBusy]=React.useState(false);
  const [accountDirty,setAccountDirty]=React.useState(false);
  const [serviceState,setServiceState]=React.useState(null);
  const [serviceNotice,setServiceNotice]=React.useState('');
  const [serviceBusy,setServiceBusy]=React.useState(false);
  const [legacyServiceDirty,setLegacyServiceDirty]=React.useState(false);
  const [httpServiceDirty,setHttpServiceDirty]=React.useState(false);
  const serviceDirty=legacyServiceDirty||httpServiceDirty;
  const [httpServiceState,setHttpServiceState]=React.useState(null);
  const [httpServiceNotice,setHttpServiceNotice]=React.useState('');
  const [serviceFormRevision,setServiceFormRevision]=React.useState(0);
  const [serviceUnknown,setServiceUnknown]=React.useState(false);
  const serviceInFlight=React.useRef(false);
  const serviceContext=React.useRef('');
  const [accountFormRevision,setAccountFormRevision]=React.useState(0);
  const [accountResumeRevision,setAccountResumeRevision]=React.useState(0);
  const [customDraft,setCustomDraft]=React.useState({
    need:'一套 AI 资源覆盖更多工作场景',note:'',brief:''
  });
  const [accountNotice,setAccountNotice]=React.useState(null);
  const accountInFlight=React.useRef(false);
  const retryAfterAccount=React.useRef(false);
  // Session-only evidence of an applied or freshly matched snapshot, never login proof.
  const verifiedAccount=React.useRef(null);
  // Display history is never proof that the live Cookie snapshot may be saved.
  const appliedAccount=React.useRef(null);
  const accountDisplayGeneration=React.useRef(0);
  const [switchingAlias,setSwitchingAlias]=React.useState(null);
  const [offlineInitialSite,setOfflineInitialSite]=React.useState(null);
  const modeRef=React.useRef('browser');
  const syncGate=React.useRef({panel:null,selected:null,dirty:false,confirmation:null,working:false,exportOpen:false});
  const [panel,updatePanel]=React.useState(null);
  const setPanel=value=>{syncGate.current.panel=value;updatePanel(value);};
  const [exportOpen,updateExportOpen]=React.useState(false);
  const exportPending=React.useRef(false);
  const setExportOpen=value=>{syncGate.current.exportOpen=value;updateExportOpen(value);};
  const navigationGeneration=React.useRef(0);
  const [navigationRevision,setNavigationRevision]=React.useState(0);
  const attributeDraft=React.useRef(null);
  const pendingAttributeDraft=React.useRef(null);
  const [selected,updateSelected]=React.useState(null);
  const setSelected=(value,keepPending=false)=>{
    if(!keepPending)pendingAttributeDraft.current=null;
    if(value!==syncGate.current.selected)attributeDraft.current=null;
    syncGate.current.selected=value;updateSelected(value);
  };
  const suspendAttributeDraft=()=>{
    if(attributeDraft.current)pendingAttributeDraft.current=attributeDraft.current;
    setSelected(null,true);setDirty(false);
  };
  const [query,setQuery]=React.useState('');
  const queryOrigin=React.useRef(null);
  const [filter,setFilter]=React.useState('all');
  const [sort,setSort]=React.useState('source');
  const [page,setPage]=React.useState(1);
  const [expanded,setExpanded]=React.useState(false);
  const [dirty,updateDirty]=React.useState(false);
  const setDirty=value=>{syncGate.current.dirty=value;updateDirty(value);};
  const dirtyRef=React.useRef(false);
  dirtyRef.current=dirty;
  const [confirmation,updateConfirmation]=React.useState(null);
  const setConfirmation=value=>{syncGate.current.confirmation=value;updateConfirmation(value);};
  const [status,setStatus]=React.useState('');
  const [importNotice,setImportNotice]=React.useState(null);
  const [clearNotice,setClearNotice]=React.useState(null);
  const importSubmitting=React.useRef(false);
  const [working,updateWorking]=React.useState(false);
  const setWorking=value=>{syncGate.current.working=value;updateWorking(value);};
  const appliedSite=React.useRef('');
  const observationNotified=React.useRef(false);
  const notifySuccess=(text,notice)=>{
    if(notice){
      // The clear receipt has one owner. Losing a Host toast acknowledgment
      // cannot hide this outcome or make us render a duplicate.
      setClearNotice({text});
      return;
    }
    try{
      if(globalThis.OpenDeskTool?.ui?.notify?.({message:text,type:'success'})===true)return;
    }catch{}
    setImportNotice({text,kind:'success',timeout:3500});
  };
  const notifyObservedChange=()=>{
    if(observationNotified.current)return;
    observationNotified.current=true;
    notifySuccess('检测到 Cookie 变化，列表已同步。');
  };
  const data=React.useRef(null);
  const preserveFocus=(selector,{stable=false}={})=>{
    const active=(hostRoot.getRootNode?.()||document).activeElement;
    if(!hostRoot.contains?.(active)||!active?.closest(selector))return;
    (hostRoot.querySelector('[aria-label="搜索 Cookie"]')||
      (!stable&&hostRoot.querySelector('.cookie-product-tabs [aria-selected="true"]'))||
      hostRoot.querySelector('.cookie-site-progress'))?.focus({preventScroll:true});
  };
  if(data.current===null){
    const adapter=createCookieSdkAdapter({
      getBrowser:()=>previewMode ? browser : globalThis.OpenDeskSDK?.browser,
      request,version:cookiePackage.version
    });
    const controller=createCookieController({adapter,navigationIntervalMs:8000,onSuccess:notifySuccess,onChange:s=>{
      if(((s.phase==='blocked'||s.phase==='error')&&s.problem!=='E_DOCUMENT_UNRESOLVED')||
         s.unknownEffects?.length){
        attributeDraft.current=null;pendingAttributeDraft.current=null;
      }
      if(s.navigationPending||s.phase!=='ready')preserveFocus('.cookie-list,.cookie-account-page,.cookie-pages');
      if(s.phase!=='loading'&&!s.navigationPending&&s.problem!=='E_DOCUMENT_UNRESOLVED')
        preserveFocus('.cookie-check-recovery',{stable:true});
      const applied=appliedAccount.current;
      if(applied&&(s.epoch!==applied.epoch||s.target?.url!==applied.url||s.phase!=='ready'))
        appliedAccount.current=null;
      const verified=verifiedAccount.current;
      if(verified){
        if(s.epoch!==verified.epoch||s.target?.url!==verified.url||
          s.phase!=='ready'||s.syncStale||
          (!verified.refreshing&&JSON.stringify(s.rows)!==verified.rows))
          verifiedAccount.current=null;
        else if(verified.refreshing)verified.rows=JSON.stringify(s.rows);
      }
      setView(s);
    }});
    data.current={adapter,controller};
  }
  const {controller,adapter}=data.current;
  const noteImport=(text,kind='error',timeout=kind==='success'?3500:0)=>
    setImportNotice(text?{text,kind,timeout}:null);
  const importNoticeSequence=React.useRef(0);
  const notifyImportResult=({status,code,confirmed,skipped,failed,unknown,notRun,otherHosts=[],skipCounts})=>{
    const confirmedText='已确认导入 '+confirmed+' 条 Cookie';
    const skippedText=skipped?'，跳过 '+skipped+' 条':'';
    const conflicts=skipCounts?.conflict||0;
    const completeText=confirmed?confirmedText+skippedText+'。':
      '本次未写入 Cookie'+skippedText+'。'+
        (conflicts?'其中 '+conflicts+' 条已存在，且未启用覆盖。':'');
    const receiptText=status==='complete'?completeText:
      status==='unknown'?confirmedText+skippedText+'；'+unknown+' 条结果未确认'+
        (notRun?'，'+notRun+' 条未执行':'')+'。':
      status==='partial'?confirmedText+skippedText+'；另有 '+(failed+notRun)+' 条未导入。':
      code==='E_COOKIE_IMPORT_OVERLAP'?'文件含上次结果未确认的 Cookie，本次未写入。可导入其他文件。':
      code==='E_COOKIE_BATCH_EXPIRED'?'导入已超时，本次未写入。':
      code==='E_COOKIE_EXPIRED'?'待导入的 Cookie 已过期，本次未写入。':
      '本次未导入 Cookie，请检查文件或网站授权。';
    const destinationText=otherHosts.length===1&&otherHosts[0].length<=150?
      '请切换到 '+otherHosts[0]+' 查看该站的 Cookie。':
      otherHosts.length?'有 Cookie 写入其他网站，请切换到对应网站查看。':'';
    const message=receiptText+destinationText;
    const type=status==='complete'&&confirmed&&!skipped?'success':'warning';
    const options={message,type,position:'bottom-center',timeout:IMPORT_RECEIPT_TIMEOUT_MS};
    const sequence=++importNoticeSequence.current;
    const fallback=()=>{
      if(sequence===importNoticeSequence.current)noteImport(message,type,IMPORT_RECEIPT_TIMEOUT_MS);
    };
    noteImport(null);
    try{
      const notify=globalThis.OpenDeskTool?.ui?.notify;
      if(typeof notify?.open==='function'){
        const handle=notify.open(options);
        if(handle){
          // Only a known rejection can be replaced; never add a second
          // notice when the Host may already be displaying the first one.
          void handle.ready.then(receipt=>{
            if(receipt.status==='rejected')fallback();
          },()=>{});
          return;
        }
      }else if(notify?.(options)===true)return;
    }catch{}
    fallback();
  };
  const importDirtyRef=React.useRef(false);
  React.useEffect(()=>{
    if(!clearNotice)return;
    const timer=window.setTimeout(()=>setClearNotice(null),5000);
    return ()=>window.clearTimeout(timer);
  },[clearNotice]);
  React.useEffect(()=>{
    if(!importNotice?.timeout)return;
    const timer=window.setTimeout(()=>setImportNotice(current=>current===importNotice?null:current),importNotice.timeout);
    return ()=>window.clearTimeout(timer);
  },[importNotice]);
  React.useEffect(()=>{
    if(accountNotice?.kind!=='success')return;
    const timer=window.setTimeout(()=>setAccountNotice(null),4000);
    return ()=>window.clearTimeout(timer);
  },[accountNotice]);
  const snapshot=view||controller.snapshot();
  const awaitingPage=pageIdentityUnknown&&snapshot.phase==='ready';
  const busy=Boolean(snapshot.busy||snapshot.navigationPending||awaitingPage||working);
  const sectionLocked=working||accountBusy||serviceBusy||Boolean(confirmation);
  const locked=busy||sectionLocked;
  const scrubSensitive=()=>{
    // Invalidate DOM secrets synchronously on permission changes and navigation,
    // even before React commits the render that removes the editor.
    for(const node of hostRoot.querySelectorAll('[data-cookie-secret-input]'))
      node.value='';
    for(const node of hostRoot.querySelectorAll('[data-cookie-secret-output]')){
      node.textContent='';node.hidden=true;
    }
  };
  const cleanEditor=(keepPending=false)=>{
    setPanel(null);setExportOpen(false);setSelected(null,keepPending);setDirty(false);setStatus('');
  };
  const ask=(text,action,onCancel,kind='discard',details={})=>{
    setConfirmation({text,action,onCancel,kind,...details});
  };
  const guarded=(action,onCancel,blocked=locked)=>{
    if(blocked)return;
    if(dirty||accountDirty||serviceDirty){ask('放弃未保存修改？',()=>{
      setDirty(false);
      if(accountDirty){setAccountDirty(false);setAccountFormRevision(value=>value+1);}
      if(serviceDirty){setLegacyServiceDirty(false);setHttpServiceDirty(false);setServiceFormRevision(value=>value+1);}
      action();},onCancel);return;}
    action();
  };
  const endConfirm=accept=>{
    const decision=syncGate.current.confirmation;
    if(controller.snapshot().navigationPending)return;
    setConfirmation(null);
    if(accept&&decision?.action)decision.action();
    if(!accept&&decision?.onCancel)decision.onCancel();
  };
  const refresh=()=>{
    if(busy)return;
    cleanEditor(true);setPage(1);
    void controller.load(appliedSite.current);
  };
  const invalidate=(reason,pageChanged=false)=>{
    // Permission/page events must not silently connect the isolated offline
    // workspace to Chrome or destroy its independent local input.
    if(modeRef.current==='offline'){
      controller.invalidate(reason);
      return;
    }
    setPageIdentityUnknown(false);
    preserveFocus('.cookie-list,.cookie-account-page,.cookie-export-panel,.toolbar-actions,#cookie-import-drawer,.cookie-confirm,.cookie-pages');
    scrubSensitive();setExportOpen(false);
    setNavigationRevision(++navigationGeneration.current);
    const hadDirty=dirtyRef.current;
    const hadImportDraft=importDirtyRef.current&&!importSubmitting.current;
    if(pageChanged)suspendAttributeDraft();
    else pendingAttributeDraft.current=null;
    importDirtyRef.current=false;
    if(importSubmitting.current)noteImport(null);
    controller.invalidate(reason);
    finishImportIntent(activeImportRef.current);
    cleanEditor(pageChanged);setConfirmation(null);setPage(1);
    if(pageChanged)appliedSite.current='';
    else{setQuery('');queryOrigin.current=null;}
    if(hadImportDraft)setStatus('网站或授权已改变，未提交的导入内容已清除；请确认新网站后重新准备。');
    else if(hadDirty)setStatus(pendingAttributeDraft.current
      ?'正在核对未保存的属性修改。敏感值和确认已清除。'
      :'网站或授权已改变，未保存的 Cookie 草稿已清除；请重新编辑。');
    // Continue verifying the replacement page while the original operation settles.
    void controller.load(appliedSite.current,{automatic:true,preserveMessage:true});
  };
  React.useEffect(()=>{
    const grant=()=>invalidate('授权已改变，敏感值和旧列表已清除。');
    const page=()=>invalidate('当前网页已变化，旧数据已清除。',true);
    const syncPath=unresolved=>{
      if(modeRef.current!=='browser')return;
      preserveFocus('.cookie-list,.cookie-account-page,.cookie-export-panel,.toolbar-actions,#cookie-import-drawer,.cookie-confirm,.cookie-pages');
      setPageIdentityUnknown(unresolved);
      // A verified path or an unresolved same-tab transition requires a fresh
      // scope check. Keep search and pagination state, but withdraw the old
      // rows and editors until validation. Never expose an old live value or allow
      // an import/editor preflight to act on the new path implicitly.
      scrubSensitive();
      // Retire sensitive refs even for a repeated event at the same URL.
      setNavigationRevision(++navigationGeneration.current);
      suspendAttributeDraft();
      controller.discardImport();controller.discardClear();
      finishImportIntent(activeImportRef.current);
      setConfirmation(null);
      if(syncGate.current.panel==='import'){
        importDirtyRef.current=false;
        if(importSubmitting.current){
          // Close the obsolete draft; the dispatched operation still owns its notification.
          setPanel(null);noteImport(null);
        }else{
          // Keep the surface, never the old file, text or intent.
          noteImport('页面路径已变化，未提交的导入内容已清除；请重新准备并确认导入。');
        }
      }
      if(!exportPending.current)setExportOpen(false);
      void controller.syncNavigation();
    };
    const path=()=>syncPath(false);
    const pending=()=>syncPath(true);
    hostRoot.addEventListener('opendesk-cookie-grants-changed',grant);
    hostRoot.addEventListener('opendesk-page-changed',page);
    hostRoot.addEventListener('opendesk-cookie-path-changed',path);
    hostRoot.addEventListener('opendesk-cookie-page-pending',pending);
    void controller.load();
    return ()=>{
      hostRoot.removeEventListener('opendesk-cookie-grants-changed',grant);
      hostRoot.removeEventListener('opendesk-page-changed',page);
      hostRoot.removeEventListener('opendesk-cookie-path-changed',path);
      hostRoot.removeEventListener('opendesk-cookie-page-pending',pending);
      scrubSensitive();
      controller.dispose();
    };
  },[hostRoot,controller]);
  React.useEffect(()=>{setState?.({busy:busy||accountBusy||serviceBusy,dirty:dirty||accountDirty||serviceDirty});},
    [busy,accountBusy,serviceBusy,dirty,accountDirty,serviceDirty,setState]);
  // Auto-sync metadata only while the live list is idle and visible. An open
  // editor or import never loses its draft to an external website update.
  const lastAutoCheck=React.useRef(0);
  React.useEffect(()=>{
    if(snapshot.phase==='ready')lastAutoCheck.current=Date.now();
  },[snapshot.epoch,snapshot.phase]);
  React.useEffect(()=>{
    if(mode!=='browser'||snapshot.phase!=='ready'||selected!==null||
      panel!==null||exportOpen||busy||dirty||serviceBusy||serviceDirty||confirmation)return;
    let active=true;
    const visible=()=>{
      const surface=hostRoot?.host||hostRoot;
      return document.visibilityState!=='hidden'&&surface?.isConnected!==false&&
        (typeof surface?.getClientRects!=='function'||surface.getClientRects().length>0);
    };
    const sync=()=>{
      if(!active||!visible())return;
      // The controller shares an eight-second SDK budget with navigation.
      const period=controller.snapshot().syncStale?30000:2000;
      const now=Date.now();
      if(now-lastAutoCheck.current<period)return;
      lastAutoCheck.current=now;
      void controller.syncMetadata({canApply:()=>{
        const gate=syncGate.current;
        return active&&modeRef.current==='browser'&&gate.selected===null&&
          gate.panel===null&&!gate.exportOpen&&!gate.dirty&&!gate.confirmation&&!gate.working&&visible();
      }});
    };
    sync();
    const immediate=()=>{if(!visible())return;lastAutoCheck.current=0;sync();};
    const timer=window.setInterval(sync,1000);
    window.addEventListener('focus',immediate);
    document.addEventListener('visibilitychange',immediate);
    return ()=>{
      active=false;window.clearInterval(timer);
      window.removeEventListener('focus',immediate);
      document.removeEventListener('visibilitychange',immediate);
    };
  },[mode,snapshot.phase,snapshot.epoch,selected,panel,exportOpen,busy,dirty,serviceBusy,serviceDirty,confirmation,controller,hostRoot]);
  React.useEffect(()=>{
    // A live session invalidation must not discard an offline editor's
    // independent dirty state when an unrelated browser event fires.
    if(modeRef.current==='offline')return;
    if(snapshot.phase!=='ready'){
      setSelected(null,true);setPanel(null);setExportOpen(false);setDirty(false);setConfirmation(null);
    }
  },[snapshot.epoch,snapshot.phase]);
  const target=snapshot.target;
  const cookieReady=snapshot.phase==='ready';
  const unresolved=snapshot.problem==='E_DOCUMENT_UNRESOLVED';
  const checkingPage=mode==='browser'&&(snapshot.phase==='loading'||unresolved||awaitingPage||snapshot.navigationPending);
  const showCookieData=cookieReady&&!checkingPage;
  const monitorDisabled=!showCookieData||Boolean(locked);
  React.useLayoutEffect(()=>{
    const pending=pendingAttributeDraft.current;
    if(!pending)return;
    if(mode!=='browser'||section!=='cookie'){
      pendingAttributeDraft.current=null;return;
    }
    if(snapshot.phase==='blocked'&&!unresolved){
      pendingAttributeDraft.current=null;setStatus('当前网页或权限无法核验，未保存的属性修改已清除。');return;
    }
    if(!showCookieData||snapshot.busy||snapshot.syncStale)return;
    pendingAttributeDraft.current=null;
    if(pending.binding!==cookieDraftBinding(snapshot,pending.id)){
      setStatus('网页或 Cookie 已变化，未保存的属性修改已清除。');return;
    }
    setSelected(pending.id);
    attributeDraft.current=pending;
    setDirty(true);setStatus('');
  },[mode,section,showCookieData,snapshot]);
  const [pageCheckOverdue,setPageCheckOverdue]=React.useState(false);
  React.useEffect(()=>{
    if(!checkingPage){setPageCheckOverdue(false);return;}
    // Repeated Host events and throttled reads share one grace period.
    const timer=window.setTimeout(()=>setPageCheckOverdue(true),PAGE_CHECK_GRACE_MS);
    return ()=>window.clearTimeout(timer);
  },[checkingPage]);
  const retryPage=async()=>{
    if(modeRef.current!=='browser')return;
    if(accountInFlight.current){retryAfterAccount.current=true;return;}
    const generation=++navigationGeneration.current;
    setNavigationRevision(generation);
    scrubSensitive();suspendAttributeDraft();setConfirmation(null);
    const wasAwaiting=pageIdentityUnknown;
    const verified=await controller.retry();
    if(verified&&wasAwaiting&&generation===navigationGeneration.current&&modeRef.current==='browser'){
      preserveFocus('.cookie-check-recovery',{stable:true});
      setPageIdentityUnknown(false);
    }
  };
  React.useEffect(()=>{
    if(accountBusy||!retryAfterAccount.current)return;
    retryAfterAccount.current=false;
    if(checkingPage)void retryPage();
  },[accountBusy,checkingPage]);
  const pageRecovery=checkingPage&&pageCheckOverdue?<CookiePermissions phase={snapshot.phase}
    reason={snapshot.problem} readDiagnostic={snapshot.readDiagnostic} checking disabled={false}
    onRetry={retryPage}/>:null;
  React.useLayoutEffect(()=>{
    if(!cookieReady||pageIdentityUnknown||!target?.origin)return;
    if(queryOrigin.current&&queryOrigin.current!==target.origin)setQuery('');
    queryOrigin.current=target.origin;
  },[cookieReady,pageIdentityUnknown,target?.origin]);
  const changeQuery=value=>{
    const live=controller.snapshot();
    if(live.phase==='ready'&&!pageIdentityUnknown)queryOrigin.current=live.target?.origin;
    setQuery(value);setPage(1);
  };
  const displayedAccount=appliedAccount.current||verifiedAccount.current;
  const displayedAlias=showCookieData&&accountState?.unlocked&&displayedAccount&&
    snapshot.epoch===displayedAccount.epoch&&target?.url===displayedAccount.url&&
    accountState.accounts.some(item=>item.alias===displayedAccount.alias&&
      item.version===displayedAccount.version&&item.origin===target?.origin)
    ?displayedAccount.alias:null;
  const pageUnavailable=snapshot.phase==='blocked'&&[
    'E_CHROME_WEB_STORE','E_UNSUPPORTED_SCHEME','E_INCOGNITO','E_NO_ACTIVE_TAB','E_WINDOW_UNAVAILABLE'
  ].includes(snapshot.problem);
  const acceptAccountState=(result,readApplied=false)=>{
    const recent=appliedAccount.current;
    if(recent&&(!result.unlocked||!result.accounts.some(item=>
      item.alias===recent.alias&&item.version===recent.version&&item.origin===target?.origin)))
      appliedAccount.current=null;
    if(readApplied){
      const proof=result.lastApplied,live=controller.snapshot();
      const account=result.accounts.find(item=>item.alias===proof?.alias&&
        item.version===proof?.version&&item.origin===live.target?.origin);
      appliedAccount.current=result.unlocked&&live.phase==='ready'&&account&&
        proof.loginVerified===false&&['matches','differs'].includes(proof.snapshotState)
        ?{alias:account.alias,version:account.version,kind:'applied',
          epoch:live.epoch,url:live.target.url,snapshotState:proof.snapshotState}:null;
    }
    const verified=verifiedAccount.current;
    if(verified&&(!result.unlocked||!result.accounts.some(item=>
      item.alias===verified.alias&&item.version===verified.version&&item.origin===target?.origin)))
      verifiedAccount.current=null;
    setAccountState(result);
  };

  React.useEffect(()=>{
    if(mode!=='browser'||!['accounts','enterprise'].includes(section)||!target?.origin||snapshot.phase!=='ready'){
      appliedAccount.current=null;
      verifiedAccount.current=null;
      setAccountState(null);return;
    }
    let active=true;
    const generation=accountDisplayGeneration.current;
    setAccountState(null);
    setAccountNotice(null);
    void adapter.accountRequest('status',{}).then(result=>{
      if(active&&result&&typeof result.configured==='boolean'&&
         Array.isArray(result.accounts))acceptAccountState(result,generation===accountDisplayGeneration.current);
      else if(active)throw Error('E_ACCOUNT_HOST');
    }).catch(error=>{
      if(active)setAccountNotice({kind:'error',
        text:'账号服务不可用（'+String(error?.code||'E_ACCOUNT_HOST')+'）。请确认已安装最新正式版。'});
    });
    return ()=>{active=false;};
  },[adapter,mode,section,target?.origin,snapshot.epoch,snapshot.phase]);
  serviceContext.current=[mode,section,target?.origin,snapshot.epoch].join('|');
  React.useEffect(()=>{
    if(mode!=='browser'||section!=='enterprise'){setHttpServiceState(null);return;}
    let active=true;
    void adapter.httpServiceRequest('serviceStatus').then(result=>{if(active)setHttpServiceState(result);})
      .catch(()=>{if(active)setHttpServiceNotice('HTTP 服务配置读取失败，请核对应用存储授权后重新读取。');});
    return ()=>{active=false;};
  },[adapter,mode,section]);
  const httpServiceAction=async(action,payload={})=>{
    if(serviceInFlight.current||mode!=='browser')return false;
    const actionContext=serviceContext.current;
    serviceInFlight.current=true;setServiceBusy(true);setHttpServiceNotice('');
    try{
      let result=await adapter.httpServiceRequest(action,payload);
      if(serviceContext.current!==actionContext)return false;
      // Pairing is confirmed separately from the authorized read that follows.
      if(action==='serviceConnect'&&!result.connections.some(c=>c.pending)){
        const connection=result.connections.find(c=>c.id===payload.connectionId);
        if(connection?.status==='CONNECTED'){
          try{result=await adapter.httpServiceRequest('serviceResources',{connectionId:connection.id});}
          catch{/* Domain preserves pairing and records the failed resource read. */
            result=await adapter.httpServiceRequest('serviceStatus');
          }
        }
      }
      if(serviceContext.current!==actionContext)return false;
      setHttpServiceState(result);
      const unknown=result.connections.some(c=>c.pending);
      const rejected=['serviceConnect','serviceReconcile'].includes(action)&&result.connections.find(c=>c.id===payload.connectionId)?.history.at(-1)?.outcome==='REJECTED';
      setHttpServiceNotice(unknown?'原操作结果未知，已保留记录；请核对原回执，不要重复发送。':
        rejected?'服务已确认此配对码无效或过期，未创建设备。请获取新应用配对码后重新审阅连接。':
        action==='serviceSave'?'配置已保存，尚未连接。下一步填写应用一次性连接码并确认连接。':
        action==='serviceOpen'?'已打开对应管理页。':action==='serviceConnect'?'HTTP 服务已连接，不会上传 Cookie。':
        action==='serviceBind'?'关联已确认，登录身份仍未核验。':action==='serviceDisconnect'?'服务已确认断开。':
        action==='serviceUsage'?'已读取缓存用量，没有查询上游。':
        action==='serviceCheck'?'连接检查已结束，请分别查看服务、会话和资源结果。':
        action==='serviceStatus'?'已刷新本地配置；未检查远端服务。':'服务状态已更新。');
      return unknown ? false : rejected ? {rejected:true,state:result} : {ok:true,state:result};
    }catch(error){
      if(serviceContext.current!==actionContext)return false;
      const messages={E_SERVICE_INPUT:'请填写精确服务地址和 64 位应用配对码。',E_SERVICE_EXISTS:'该地址或资源已有连接，请使用现有记录。',
        E_SERVICE_CONFLICT:'状态已变化，请重新读取后核对。',E_VAULT_CONFLICT:'当前网站或保存账号版本已变化，请重新选择。',
        E_DOCUMENT_CHANGED:'当前网站已变化，请返回原网站后核对。',E_SERVICE_SESSION_EXPIRED:'会话已过期，原授权不会自动恢复。',
        E_OUTCOME_UNKNOWN:'操作结果未知，请核对原操作；不会自动重发。',E_TOOL_CHANGED:'应用版本已变化，旧服务授权未被继承。',
        E_NETWORK_NOT_SUBMITTED:'请求尚未发送：已取消审阅或未获访问权限。',
        E_SERVICE_RECEIPTS_ONLY:'此连接仅可查询原回执；请核对后归档，重新配对不会继承旧授权。',
        E_LIMIT:'此连接的本地记录或服务回包达到上限，未扩展存储或自动清除历史。',
        E_SERVICE_PENDING:'该操作需要在后台管理页核对，不能重发。'};
      setHttpServiceNotice(messages[error?.code]||'请求未确认，请重新读取状态核对；不要重复写入。');
      try{
        const current=await adapter.httpServiceRequest('serviceStatus');
        if(serviceContext.current!==actionContext)return false;
        setHttpServiceState(current);
        if(!current.connections.some(c=>c.pending)&&error?.code!=='E_OUTCOME_UNKNOWN')return {rejected:true};
      }catch{/* preserve visible state */}
      return false;
    }finally{serviceInFlight.current=false;setServiceBusy(false);}
  };
  React.useEffect(()=>{
    if(mode!=='browser'||section!=='enterprise'||!target?.origin){setServiceState(null);return;}
    const context=serviceContext.current;
    setServiceState(null);setServiceNotice('');setServiceUnknown(false);
    void adapter.accountRequest('serviceStatus',{}).then(result=>{
      if(serviceContext.current!==context)return;
      if(!Number.isSafeInteger(result?.revision)||!Array.isArray(result.connections)||!Array.isArray(result.associations))
        throw Error('E_SERVICE_HOST');
      setServiceState(result);
    }).catch(()=>{if(serviceContext.current===context)setServiceNotice('服务连接状态不可用，请更新对应 Browser 可信代码。');});
  },[adapter,mode,section,target?.origin,snapshot.epoch]);
  const serviceAction=async(action,payload={})=>{
    if(serviceInFlight.current||mode!=='browser'||!target?.origin)return false;
    const read=['serviceStatus','serviceResources','serviceReadPolicy','serviceReconcile'].includes(action);
    if(!read&&(!serviceState||serviceUnknown))return false;
    const context=serviceContext.current;
    serviceInFlight.current=true;setServiceBusy(true);setServiceNotice('');
    try{
      const result=await adapter.accountRequest(action,action==='serviceStatus'?{}:payload);
      if(serviceContext.current!==context)return false;
      if(!Number.isSafeInteger(result?.revision)||!Array.isArray(result.connections)||!Array.isArray(result.associations))
        throw Object.assign(Error(),{code:'E_OUTCOME_UNKNOWN'});
      setServiceState(result);setServiceUnknown(false);
      const notices={serviceStatus:'已重新读取连接状态。',serviceResources:'已读取远端资源；身份仍未核验。',
        serviceReadPolicy:'已读取服务期望策略，请审阅后明确接受。',serviceReconcile:'已核对原操作回执。',
        serviceConnect:'本机服务已确认连接；不会传输 Cookie。',
        serviceCommitAssociation:'服务已确认关联；登录身份仍未核验，不代表 Cookie 同步授权。',
        serviceUnbindAssociation:'服务已确认解绑。',serviceRemoteDisconnect:'服务已确认断开。',
        serviceAcceptPolicy:'服务已确认接受所选元数据策略；不会传输 Cookie。',
        serviceOpenManagement:result.opened?'已受控打开管理页。':'打开结果尚未确认。',
        serviceArchiveOpenUnknown:'已保留未知打开记录；没有重复打开，也不将原操作记为失败。'};
      setServiceNotice(result.connections.some(item=>item.pending)
        ?'原操作结果未知，请核对原操作回执；不会自动重复执行。'
        :notices[action]||'已保存本地状态；不会传输 Cookie。');
      return true;
    }catch(error){
      if(serviceContext.current!==context)return false;
      const messages={E_SERVICE_EXISTS:'该服务或关联已存在，请选择现有配置。',
        E_SERVICE_CONFLICT:'服务配置或连接状态已改变，请重新读取状态后再审阅。',
        E_SERVICE_DISCONNECTED:'连接已断开或安装身份已改变，未建立关联。',
        E_SERVICE_INPUT:'请核对服务地址、组织和资源 ID，不能填写凭据或配对链接。',
        E_VAULT_CONFLICT:'账号版本已改变，请返回账号页确认后重新关联。',
        E_ACCOUNT_NOT_FOUND:'当前站点的已保存账号不存在，请先管理账号。',
        E_DOCUMENT_CHANGED:'当前网站已改变，请确认目标网站后再操作。',
        E_SERVICE_UNSUPPORTED:'当前服务未通过原 Native 通道注册，或不支持此能力。',
        E_SERVICE_SESSION_EXPIRED:'原连接会话已失效；不能凭本地记录恢复授权。',
        E_SERVICE_SESSION_EXISTS:'已有连接或待核对操作，请先读取并核对原状态。',
        E_SERVICE_REMOTE_ACTIVE:'远端仍有关联或连接，须先受控解绑或断开。',
        E_SERVICE_POLICY:'策略版本或批准范围已改变，请重新读取策略后审阅。',
        E_SERVICE_READ:'服务读取未成功，已保留原状态；可重新读取。',
        E_SERVICE_NOT_DISPATCHED:'服务确认未派发该操作；请重新读取状态后核对。',
        E_SERVICE_FAILED:'服务已确认操作失败，请重新读取状态后核对。'};
      const known=messages[error?.code];
      setServiceUnknown(!known&&!read);
      setServiceNotice(known||'操作未确认，请仅重新读取状态核对；不会自动重复保存。');
      return false;
    }finally{serviceInFlight.current=false;setServiceBusy(false);}
  };
  const accountAction=(action,payload={},success='账号已更新')=>{
    if(accountInFlight.current)return Promise.resolve(false);
    if(!showCookieData||controller.snapshot().navigationPending)return Promise.resolve(false);
    if(modeRef.current!=='browser'||!target?.origin||!accountState?.unlocked){
      setAccountNotice({kind:'error',text:'账号服务尚未就绪，未执行保存。'});
      return Promise.resolve(false);
    }
    accountInFlight.current=true;
    if(action==='switch'){
      accountDisplayGeneration.current++;
      appliedAccount.current=null;
      setSwitchingAlias(payload.alias);
    }
    if(action==='delete'&&payload.alias===appliedAccount.current?.alias)
      appliedAccount.current=null;
    if(action==='switch'||
      (action==='delete'&&payload.alias===verifiedAccount.current?.alias))
      verifiedAccount.current=null;
    // Start the Host request in the original button/change gesture. The
    // privileged parent independently observes userActivation synchronously.
    let intent;
    try{
      intent=adapter.accountRequest(action,{
        ...payload,revision:accountState.revision
      });
    }catch(error){
      accountInFlight.current=false;setSwitchingAlias(null);
      setAccountNotice({kind:'error',text:'账号请求未能发出；未保存。('+
        String(error?.code||'E_ACCOUNT_HOST')+')'});
      return Promise.resolve(false);
    }
    const requestedOrigin=target.origin;
    const requestedUrl=target.url;
    const requestedRows=JSON.stringify(controller.snapshot().rows);
    const requestedRevision=accountState.revision;
    const requestedEpoch=controller.snapshot().epoch;
    const requestedNavigation=navigationGeneration.current;
    const sameAccountContext=()=>{
      const live=controller.snapshot();
      return modeRef.current==='browser'&&live.epoch===requestedEpoch&&
        live.target?.origin===requestedOrigin&&live.target?.url===requestedUrl;
    };
    setAccountBusy(true);setAccountNotice(null);
    return Promise.resolve(intent).then(async receipt=>{
      if(!sameAccountContext())return false;
      if(action==='switch'){
        const effectReceipt=['verification','snapshotState','loginVerified']
          .some(field=>field in Object(receipt));
        if(receipt?.switched!==true||receipt?.verified!==true||controller.snapshot().phase!=='ready'||
          (effectReceipt&&(receipt.verification!=='cookie-effects'||
            !['matches','differs'].includes(receipt.snapshotState)||receipt.loginVerified!==false||
            !Number.isSafeInteger(receipt.changed)||receipt.changed<0||
            typeof receipt.reloadRequested!=='boolean')))
          throw Object.assign(Error('E_OUTCOME_UNKNOWN'),{code:'E_OUTCOME_UNKNOWN'});
        const account=accountState.accounts.find(item=>item.alias===payload.alias&&
          item.origin===requestedOrigin);
        if(!account)throw Object.assign(Error('E_OUTCOME_UNKNOWN'),{code:'E_OUTCOME_UNKNOWN'});
        const verified={alias:account.alias,version:account.version,kind:'applied',
          epoch:requestedEpoch,url:target.url,rows:JSON.stringify(controller.snapshot().rows),
          refreshing:!receipt.reloadRequested};
        // Step-by-step Cookie effects remain successful even when the site has
        // already changed them. Only a matching snapshot may authorize update.
        verifiedAccount.current=effectReceipt&&receipt.snapshotState==='differs'?null:verified;
        appliedAccount.current={...verified,snapshotState:receipt.snapshotState||'matches'};
        if(!receipt.reloadRequested&&requestedNavigation===navigationGeneration.current){
          // Reconcile metadata without retiring the just-verified target/epoch.
          try{await controller.syncMetadata();}
          finally{verified.refreshing=false;}
        }
        if(!sameAccountContext()||controller.snapshot().phase!=='ready')return false;
        setAccountNotice({kind:'success',epoch:requestedEpoch,url:requestedUrl,
          text:receipt.preview===true
            ?'预览模拟：切换流程已返回虚构回执，未操作真实 Cookie。'
            :receipt.reloadRequested
              ?'已应用 Cookie 切换，正在刷新目标网页（非登录验证）。'
              :'已应用 Cookie 切换；自动刷新已关闭（非登录验证）。'});
      }else{
        if(typeof receipt?.configured!=='boolean'||!Array.isArray(receipt.accounts))
          throw Object.assign(Error('E_OUTCOME_UNKNOWN'),{code:'E_OUTCOME_UNKNOWN'});
        const created=action==='create'
          ?receipt.accounts.find(item=>item.origin===requestedOrigin&&
            item.displayName===payload.displayName&&
            !accountState.accounts.some(before=>before.alias===item.alias))
          :null;
        if(action==='create'&&(!created||created.description!==payload.description))
          throw Object.assign(Error('E_OUTCOME_UNKNOWN'),{code:'E_OUTCOME_UNKNOWN'});
        if(action==='create'||action==='attach'){
          const matched=created||receipt.accounts.find(item=>item.alias===payload.alias&&
            item.origin===requestedOrigin);
          const proof=receipt.currentSnapshot,live=controller.snapshot();
          let proofUrl='';
          try{const url=new URL(proof?.document?.url);proofUrl=url.origin+url.pathname;}catch{}
          // A saved name/count alone cannot establish the active snapshot.
          // Only the fixed Host's post-save value comparison supplies this proof.
          if(matched?.cookieCount>0&&receipt.unlocked===true&&
            receipt.revision===requestedRevision+1&&
            proof?.alias===matched.alias&&proof.version===matched.version&&
            proof.revision===receipt.revision&&proofUrl===requestedUrl&&
            Number.isSafeInteger(proof.document.tabId)&&
            typeof proof.document.documentId==='string'&&proof.document.documentId&&
            live.phase==='ready'&&!live.navigationPending&&!live.syncStale&&
            requestedNavigation===navigationGeneration.current&&JSON.stringify(live.rows)===requestedRows){
            verifiedAccount.current={alias:matched.alias,version:matched.version,kind:'matched',
              epoch:requestedEpoch,url:requestedUrl,rows:requestedRows,refreshing:false};
          }
        }
        if(action==='rename'){
          const edited=receipt.accounts.find(item=>item.alias===payload.alias&&
            item.origin===requestedOrigin);
          if(!edited||edited.displayName!==payload.displayName||
            edited.description!==payload.description)
            throw Object.assign(Error('E_OUTCOME_UNKNOWN'),{code:'E_OUTCOME_UNKNOWN'});
        }
        if(action==='update'&&verifiedAccount.current?.alias===payload.alias){
          const updated=receipt.accounts.find(item=>item.alias===payload.alias&&
            item.origin===requestedOrigin);
          if(!updated)throw Object.assign(Error('E_OUTCOME_UNKNOWN'),{code:'E_OUTCOME_UNKNOWN'});
          // The trusted service only accepts updates with matching exact
          // Cookie slots. This is applied-snapshot evidence, not login proof.
          verifiedAccount.current={...verifiedAccount.current,
            version:updated.version,rows:JSON.stringify(controller.snapshot().rows)};
        }
        acceptAccountState(receipt);
        const message=action==='create'&&created?.cookieCount===0
          ?'账号已保存，尚未关联 Cookie。'
          :action==='update'&&receipt.unchanged===true
            ?'Cookie 已是最新，无需重复保存。':success;
        setAccountNotice({kind:'success',text:receipt.preview===true
          ?'预览模拟：'+message+'（未写入真实账号）':message});
        if(action==='create')return {ok:true,alias:created.alias};
      }
      return true;
    }).catch(error=>{
      if(!sameAccountContext())return false;
      if(action==='update')verifiedAccount.current=null;
      const code=String(error?.code||'E_ACCOUNT_HOST');
      const hints={
        E_OUTCOME_UNKNOWN:action==='switch'?'可能发生部分 Cookie 写入，请手动核对，勿直接重复切换。'
          :'账号保存结果未确认；请先重新打开账号页核对，勿直接重复操作。',
        E_REFRESH_OUTCOME_UNKNOWN:'Cookie 切换已尝试，但网页刷新结果未确认，请手动核对。',
        E_VAULT_CORRUPT:'本机账号数据无法读取，原数据未覆盖。',
        E_ACCOUNT_STORAGE_UNAVAILABLE:'本机账号存储不可用，请检查扩展状态。',
        E_VAULT_CONFLICT:'另一个操作已修改账号，请重新打开账号页读取最新状态。',
        E_ACCOUNT_PARENT_DOMAIN_UNSUPPORTED:'本站使用跨子域 Cookie，当前安全模式不支持完整快照。',
        E_COOKIE_PARTITION:'Cookie 分区已变化，请重新检查目标标签页及授权。',
        E_COOKIE_STORE:'当前标签页的 Cookie Store 不匹配。',
        E_SITE_GRANT_REQUIRED:'网站 Cookie 授权失效，请在工具可信设置中恢复。',
        E_ACCOUNT_EMPTY:action==='attach'
          ?'当前网站没有可关联的 Cookie；账号仍已保存。'
          :'当前站点没有可保存或切换的 Cookie。',
        E_ACCOUNT_ALREADY_LINKED:'账号已关联 Cookie；请刷新账号状态后再操作。',
        E_ACCOUNT_NAME_TAKEN:'账号名称已存在，请换一个名称。',
        E_ACCOUNT_DESCRIPTION:'账号描述无效或超过 120 字；未保存。',
        E_ACCOUNT_SNAPSHOT_SCOPE_CHANGED:'当前 Cookie 的 Domain、Path、Store 或 Partition 范围已变化；旧快照未覆盖。'
      };
      setAccountNotice({kind:'error',text:(hints[code]||'本次操作未确认，请检查权限或账号状态。')+
        '（'+code+'）'});
      return false;
    }).finally(()=>{accountInFlight.current=false;setAccountBusy(false);setSwitchingAlias(null);});
  };
  const copyNonSecret=async text=>{
    const requested=controller.snapshot();
    if(!text||exportPending.current||modeRef.current!=='browser'||
      requested.phase!=='ready'||requested.busy||!requested.target?.url)
      throw Object.assign(Error('E_COOKIE_EXPORT'),{code:'E_COOKIE_EXPORT'});
    const sameCopyContext=()=>{
      const live=controller.snapshot();
      return modeRef.current==='browser'&&live.phase==='ready'&&
        live.epoch===requested.epoch&&live.target?.url===requested.target.url;
    };
    // Cookie-capable tools MUST reuse the first-party one-use export gate,
    // even for non-secret links/briefs, in the original trusted click stack.
    let ref=null;
    exportPending.current=true;
    try{
      const intent=await adapter.beginExportIntent(requested.target,'copy');
      if(intent?.authorized!==true||!Number.isSafeInteger(intent.ref)||intent.ref<1)
        throw Object.assign(Error('E_COOKIE_EXPORT'),{code:'E_COOKIE_EXPORT'});
      ref=intent.ref;
      if(!sameCopyContext())throw Error('E_CONTEXT');
      const receipt=await adapter.copy(text);
      if(!sameCopyContext())throw Error('E_CONTEXT');
      return receipt;
    }finally{
      if(ref!==null)void adapter.finishExportIntent(ref).catch(()=>{});
      exportPending.current=false;
    }
  };
  const copyAccountLink=(item,url)=>{
    if(!url||accountInFlight.current||!target?.url)return;
    const requestedOrigin=target.origin,requestedEpoch=controller.snapshot().epoch;
    const sameCopyContext=()=>{
      const live=controller.snapshot();
      return modeRef.current==='browser'&&live.epoch===requestedEpoch&&
        live.target?.origin===requestedOrigin;
    };
    const pending=copyNonSecret(url);
    accountInFlight.current=true;
    setAccountBusy(true);setAccountNotice(null);
    return pending.then(result=>{
      if(!sameCopyContext())return;
      if(result?.copied!==true)throw Error('E_OUTCOME_UNKNOWN');
      setAccountNotice({kind:'success',text:accountState?.preview
        ?'预览模拟：已处理复制链接操作。'
        :'已复制 '+item.displayName+' 的自动切换链接。'});
    }).catch(error=>{
      if(!sameCopyContext())return;
      setAccountNotice({kind:'error',
        text:'复制结果未确认（'+String(error?.code||'E_CLIPBOARD')+'）。'});
    }).finally(()=>{accountInFlight.current=false;setAccountBusy(false);});
  };
  // Opening import preserves the mounted list, query, page, scroll and draft.
  // Only a later native write needs the editor-dirty conflict gate.
  const openImport=()=>{
    if(locked||panel==='import'||importSubmitting.current)return;
    setExportOpen(false);setPanel('import');setImportNotice(null);
  };
  const closeExport=(restoreFocus=false,confirmed=false)=>{
    // A window blur during the Host effect cannot dismiss an unfinished export.
    if(exportPending.current&&!confirmed)return;
    setExportOpen(false);
    if(restoreFocus)hostRoot.querySelector('.cookie-editor-react [aria-label="导出 Cookie"]')
      ?.focus({preventScroll:true});
  };
  const switchMode=next=>guarded(()=>{
    if(next===mode)return;
    scrubSensitive();
    if(next==='offline'){
      // Leaving the live mode invalidates pending reads and any stale Cookie identities.
      setOfflineInitialSite(controller.snapshot().target);
      controller.invalidate('已退出实时 Cookie 模式；重新进入后需重新授权读取。');
      setPageIdentityUnknown(false);
    }else{
      // Reenter by explicitly rechecking the current or selected website.
      void controller.load(appliedSite.current);
    }
    modeRef.current=next;
    setMode(next);setSelected(null);setPanel(null);setExportOpen(false);setDirty(false);
  });
  const activeImportRef=React.useRef(null);
  const writeInFlight=React.useRef(false);
  const restoreImportFocus=React.useRef(false);
  React.useLayoutEffect(()=>{
    if(panel!==null)return;
    if(restoreImportFocus.current){
      restoreImportFocus.current=false;
      hostRoot.querySelector('.cookie-editor-react [aria-label="导入 Cookie"]')?.focus({preventScroll:true});
    }
  },[panel]);
  const finishImportIntent=ref=>{
    if(!Number.isSafeInteger(ref)||ref<1)return;
    if(activeImportRef.current===ref)activeImportRef.current=null;
    void adapter.finishImportIntent(ref).catch(()=>{});
  };
  const beginImportIntent=async()=>{
    const state=controller.snapshot();
    const generation=navigationGeneration.current;
    if(modeRef.current!=='browser'||state.phase!=='ready'||state.navigationPending||!state.target||
      activeImportRef.current!==null||importSubmitting.current)return false;
    // The adapter admission starts synchronously in the real Confirm click.
    let receipt;
    try{receipt=await adapter.beginImportIntent(state.target);}
    catch(error){
      if(generation===navigationGeneration.current)
        warnCookieFailure('import','intent',error,'E_COOKIE_IMPORT');
      throw error;
    }
    if(receipt?.authorized!==true||!Number.isSafeInteger(receipt.ref)||receipt.ref<1){
      if(generation===navigationGeneration.current)
        warnCookieFailure('import','intent',receipt,'E_USER_GESTURE_REQUIRED');
      return false;
    }
    const current=controller.snapshot();
    if(modeRef.current!=='browser'||syncGate.current.panel!=='import'||
      current.navigationPending||generation!==navigationGeneration.current||current.epoch!==state.epoch||current.target?.url!==state.target.url){
      void adapter.finishImportIntent(receipt.ref).catch(()=>{});
      return false;
    }
    activeImportRef.current=receipt.ref;
    return true;
  };
  const importFromText=async (text,{overwrite=false}={})=>{
    // Keep Controller's real preflight/Host receipt, but make it one user action.
    // Raw Cookie values are never stored in React state or rendered as a preview.
    const initial=controller.snapshot();
    const generation=navigationGeneration.current;
    if(modeRef.current!=='browser'||initial.phase!=='ready'||initial.navigationPending){
      finishImportIntent(activeImportRef.current);return false;
    }
    if(dirtyRef.current){
      noteImport('请先保存或取消当前 Cookie 编辑草稿，再提交导入。');
      finishImportIntent(activeImportRef.current);
      return 'failed';
    }
    const sessionRef=activeImportRef.current;
    try{
    const plan=await controller.previewImport(text,'auto',overwrite,{allSites:true,submitDirectly:true});
    // Never report a stale success/error against a newly selected site.
    const currentSite=controller.snapshot();
    if(currentSite.navigationPending||generation!==navigationGeneration.current||initial.epoch!==currentSite.epoch||
      initial.target?.url!==currentSite.target?.url)return false;
    if(!plan){
      controller.dismissImportReport();
      noteImport('无法导入：Cookie 格式不正确或网站授权不可用。');
      return false;
    }
    const skippedDetails=plan.skipDetails;
    if(!plan.accepted){
      controller.discardImport();controller.dismissImportReport();
      noteImport('未写入任何 Cookie：'+skippedDetails+'。');
      return false;
    }
    importSubmitting.current=true;
    const ok=await controller.executeImport(text,'auto',overwrite,{allSites:true})
      .finally(()=>{importSubmitting.current=false;});
    const result=controller.snapshot().importResult;
    if(result)notifyImportResult(result);
    if(generation!==navigationGeneration.current)return result?.status==='denied'?'failed':'unknown';
    if(ok||result?.status==='unknown'||result?.status==='partial'){
      restoreImportFocus.current=true;
      importDirtyRef.current=false;
      setPanel(null);
      return ok?true:result.status;
    }
    if(!result)noteImport('本次未提交导入。','warning',IMPORT_RECEIPT_TIMEOUT_MS);
    return 'failed';
    }finally{
      finishImportIntent(sessionRef);
    }
  };
  const save=async(row,options)=>{
    // Capture the trusted operation during the original Save click, before any
    // Controller reads or React state updates. Chrome still verifies the write.
    if(writeInFlight.current||controller.snapshot().navigationPending)return;
    writeInFlight.current=true;
    const generation=navigationGeneration.current;
    const state=controller.snapshot();
    let pending=null,ref=null;
    if(modeRef.current==='browser'&&state.phase==='ready'&&state.target){
      const original=options?.originalId?controller.getRow(options.originalId):null;
      const renameFrom=original&&original.name!==row.name?original.name:null;
      pending=adapter.beginWriteIntent(state.target,row,{renameFrom});
    }
    setWorking(true);
    try{
      const admitted=await pending;
      if(admitted?.authorized!==true||!Number.isSafeInteger(admitted.ref)||admitted.ref<1){
        if(generation===navigationGeneration.current){
          warnCookieFailure('save','intent',admitted,'E_USER_GESTURE_REQUIRED');
          setStatus('保存未获得当前网站的可信操作许可，请重新点击保存。');
        }
        return;
      }
      ref=admitted.ref;
      if(generation!==navigationGeneration.current||controller.snapshot().navigationPending)return;
      const saved=await controller.save(row,options);
      if(saved&&generation===navigationGeneration.current){setSelected(null);setDirty(false);setPage(1);setStatus('');}
    }catch(error){
      if(generation===navigationGeneration.current){
        warnCookieFailure('save',ref===null?'intent':'operation',error,'E_COOKIE_SET');
        setStatus('本次保存授权失败，未自动重试。请检查网站权限后重新操作。');
      }
    }finally{
      if(ref!==null)void adapter.finishWriteIntent(ref).catch(()=>{});
      writeInFlight.current=false;
      setWorking(false);
    }
  };
    const remove=async id=>{
     if(locked||writeInFlight.current||controller.snapshot().navigationPending)return;
     const state=controller.snapshot();
     const generation=navigationGeneration.current;
     const row=state.rows?.find(item=>item.id===id);
     if(modeRef.current!=='browser'||state.phase!=='ready'||!state.target||!row)return;
     // Mint the narrow, single-delete Host intent in the original button click.
     // Other tools and bulk deletes still use the ordinary Host review.
     writeInFlight.current=true;
     const pending=adapter.beginRemoveIntent(state.target,row);
     let ref=null;
     setWorking(true);
     try{
       const admitted=await pending;
       if(admitted?.authorized!==true||!Number.isSafeInteger(admitted.ref)||admitted.ref<1){
         if(generation===navigationGeneration.current)
           setStatus('删除没有获得当前网站授权，请检查权限后重新操作。');
         return;
       }
       ref=admitted.ref;
       if(generation!==navigationGeneration.current||controller.snapshot().navigationPending)return;
       if(await controller.remove(id)&&generation===navigationGeneration.current){setSelected(null);setDirty(false);setStatus('');}
     }catch{
       if(generation===navigationGeneration.current)
         setStatus('删除未确认，请先核对 Chrome，避免重复操作。');
     }finally{
       if(ref!==null)void adapter.finishWriteIntent(ref).catch(()=>{});
       writeInFlight.current=false;
       setWorking(false);
     }
   };
  const requestClearPreview=async (dialog,includeShared)=>{
    const pending={...dialog,includeShared,count:null,excluded:0,problem:null,pending:true};
    const generation=navigationGeneration.current;
    setConfirmation(pending);
    const result=await (includeShared?controller.previewClear():controller.previewClear(false));
    if(syncGate.current.confirmation!==pending)return;
    const state=controller.snapshot();
    if(generation!==navigationGeneration.current||state.navigationPending){
      controller.discardClear();setConfirmation(null);return;
    }
    setConfirmation({...pending,pending:false,...(result??{
      problem:state.phase==='blocked'?state.message:'清理范围未能核对。可以重试或取消。'
    })});
  };
  const clear=event=>{
    const state=controller.snapshot();
    if(locked||syncGate.current.confirmation||state.busy||state.navigationPending||state.clearRecovery||
       state.phase!=='ready'||!state.target)return;
    if(dirty){setStatus('请先保存或取消当前修改，再清理本站 Cookie。');return;}
    setStatus('');
    void requestClearPreview({kind:'clear',hostname:state.target.hostname,trigger:event?.currentTarget},true);
  };
  const changeClearScope=(dialog,includeShared)=>{
    if(syncGate.current.confirmation!==dialog||dialog.pending||controller.snapshot().phase!=='ready')return;
    void requestClearPreview(dialog,includeShared);
  };
  const cancelClear=dialog=>{
    if(syncGate.current.confirmation!==dialog)return;
    controller.discardClear();setConfirmation(null);
  };
  const confirmClear=async dialog=>{
    if(syncGate.current.confirmation!==dialog||dialog.pending||!dialog.count||
       controller.snapshot().navigationPending)return;
    setConfirmation(null);setWorking('clear');
    try{await controller.executeClear();}finally{setWorking(false);}
  };
  const select=id=>guarded(()=>{setPanel(null);setExportOpen(false);setSelected(id);setStatus('');});
  const editorIsCurrent=id=>{
    const live=controller.snapshot();
    return navigationGeneration.current===navigationRevision&&live.epoch===snapshot.epoch&&
      live.phase==='ready'&&!live.navigationPending&&syncGate.current.selected===id;
  };
  const closeEditor=id=>{
    if(editorIsCurrent(id)){setSelected(null);setDirty(false);}
  };
  const cacheAttributes=(id,patch)=>{
    if(!editorIsCurrent(id))return;
    const binding=patch&&cookieDraftBinding(controller.snapshot(),id);
    attributeDraft.current=binding?{id,binding,patch}:null;
  };
  const focusSection=key=>hostRoot.querySelector('#cookie-product-tab-'+key)
    ?.focus({preventScroll:true});
  const chooseSection=next=>{
    const blocked=checkingPage?sectionLocked:locked;
    if(blocked)return;
    if(next===section){focusSection(section);return;}
    guarded(()=>{
      if(section==='cookie'){setSelected(null);setDirty(false);}
      setSection(next);setAccountRoute('list');focusSection(next);
    },()=>{
      if(section==='accounts'&&accountDirty)setAccountResumeRevision(value=>value+1);
      else focusSection(section);
    },blocked);
  };
  const productTabs=[['cookie','Cookie'],['accounts','账号'],['enterprise','企业'],
    ['market','市场'],['custom','定制'],['circle','圈子']];
  const onProductTabKey=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const current=productTabs.findIndex(([key])=>key===section);
    const total=productTabs.length;
    const next=e.key==='Home'?0:e.key==='End'?total-1:
      (current+(e.key==='ArrowRight'?1:total-1))%total;
    chooseSection(productTabs[next][0]);
  };
  const onKeyDown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
      // Child forms own Save; never accidentally save hidden/redacted values.
      if(e.target.closest('.cookie-inline-editor'))return;
      e.preventDefault();return;
    }
    if(!confirmation)return;
    if(e.key==='Escape'&&confirmation.kind==='discard'){
      e.preventDefault();endConfirm(false);
    }
  };
  return <main className="cookie-editor-react od-page" onKeyDown={onKeyDown}>
    {mode==='browser'&&!pageUnavailable&&<CookieSiteBar
      site={showCookieData?target?.hostname:''} syncStale={snapshot.syncStale&&!checkingPage}
      pageStatus={checkingPage?(pageCheckOverdue?'等待确认当前网页':'正在确认当前网页…'):''}
      loading={snapshot.navigationPending&&!checkingPage} busy={locked||!cookieReady} onRefresh={()=>guarded(refresh)}/>}
    {mode==='browser'&&!(section==='accounts'&&accountRoute==='auto'&&!checkingPage)&&
      <nav className="cookie-product-tabs" role="tablist" aria-label="Cookie Editor 页面"
        onKeyDown={onProductTabKey}>
        {productTabs.map(([key,label])=><button key={key} type="button"
          id={'cookie-product-tab-'+key}
          aria-controls={'cookie-product-panel-'+key}
          role="tab" aria-selected={section===key} tabIndex={section===key?0:-1}
          className={'od-button od-button--quiet od-button--tab'+(section===key?' is-current':'')}
          onClick={()=>chooseSection(key)}><span className="cookie-tab-label">{label}</span></button>)}
      </nav>}
    {mode==='offline'?<>
      <header className="cookie-offline-toolbar" aria-label="离线文件">
        <strong>离线文件</strong>
        <CookieIconButton name="globe" label="返回浏览器" disabled={locked}
          onClick={()=>switchMode('browser')}/>
      </header>
      <CookieOfflineWorkspace initialTarget={offlineInitialSite}
        adapter={adapter} onDirty={setDirty}/>
    </>:
    <>
      {snapshot.settlingPrevious&&<p role="status" className="cookie-message od-alert">
        正在核对上一网页的操作结果。可以查看当前网页；请勿重复操作。
      </p>}
      {snapshot.previousReceipt&&<div className="cookie-message od-alert">
        <p role="status">操作回执：{snapshot.previousReceipt.text}</p>
        <Button type="button" variant="secondary" onClick={()=>controller.dismissPreviousReceipt()}>关闭回执</Button>
      </div>}
      {snapshot.clearRecovery&&!snapshot.busy&&!snapshot.navigationPending&&working!=='clear'&&
        <p role="alert" className="cookie-message od-alert od-alert--warning">
          暂时无法读取 {snapshot.clearRecovery.hostname} 清理后的 Cookie。请回到原网页并检查读取权限。
        </p>}
      {snapshot.messageType==='verification'&&snapshot.message&&
        <p role="status" className="cookie-message od-alert">{snapshot.message}</p>}
      {snapshot.unknownEffects?.filter(effect=>effect!=='clear').map(effect=><div key={effect} className="cookie-message od-alert od-alert--warning">
        <p role="alert">操作结果未确认：{outcomeHelp[effect]}请勿直接重试。</p>
        <Button type="button" variant="secondary" onClick={()=>controller.acknowledgeUnknown(effect)}>已核对</Button>
      </div>)}
      {section==='cookie'&&<section className="cookie-product-pane"
        id="cookie-product-panel-cookie" role="tabpanel"
        aria-labelledby="cookie-product-tab-cookie">
      {!checkingPage&&<CookiePermissions phase={snapshot.phase} reason={snapshot.problem} target={target}
        readDiagnostic={snapshot.readDiagnostic}
        disabled={busy} onRetry={()=>guarded(refresh)}
        onOffline={()=>switchMode('offline')}/>}
      {!pageUnavailable&&<div className="od-surface cookie-editor-workspace">
        <CookieEditorView site={target?.hostname||''} showSiteBar={false} syncStale={snapshot.syncStale}
          changes={snapshot.changes}
          monitor={<CookieChangeMonitor epoch={snapshot.epoch}
            adapter={adapter} controller={controller} disabled={monitorDisabled}
            onObservedChange={notifyObservedChange}
            available={!monitorDisabled&&selected===null&&panel===null&&!exportOpen&&!dirty&&!serviceDirty}
            canApply={()=>{
              const gate=syncGate.current;
              return modeRef.current==='browser'&&gate.selected===null&&gate.panel===null&&
                !gate.exportOpen&&!gate.dirty&&!gate.confirmation&&!gate.working;
            }}/>}
          importOpen={panel==='import'}
          rows={showCookieData?snapshot.rows:[]} selected={showCookieData?selected:null} onSelect={select}
          onRefresh={()=>guarded(refresh)}
          query={query} onQuery={changeQuery}
          filter={filter} onFilter={v=>{setFilter(v);setPage(1);}}
          sort={sort} onSort={v=>{setSort(v);setPage(1);}}
          expandedFilters={expanded} onToggleFilters={()=>setExpanded(x=>!x)}
          page={page} onPage={setPage} busy={locked||!cookieReady}
          readonly={!cookieReady} unavailable={!cookieReady}
          listPending={checkingPage} listRecovery={pageRecovery}
          onImport={openImport}
          onExport={()=>{if(!locked)setExportOpen(!exportOpen);}}
          exportOpen={showCookieData&&exportOpen} onCloseExport={closeExport}
          exportContent={cookieReady&&exportOpen?<CookieExport controller={controller} disabled={locked}
            onPendingChange={pending=>{exportPending.current=pending;}}
            onDelivered={method=>{
              closeExport(true,true);
              noteImport(method==='copy'?'已复制 Cookie':'Cookie 文件下载已发起','success');
            }}
            onClose={()=>closeExport(true)}/>:null}
          onNew={()=>select('new')} onClear={clear}
          clearDisabled={!cookieReady||!snapshot.rows.length||Boolean(snapshot.clearRecovery)}
          newEditor={showCookieData&&selected==='new'?<CookieInlineEditor key="new" target={target}
            navigationRevision={navigationRevision} navigationPending={snapshot.navigationPending}
            disabled={locked} onSave={(...args)=>editorIsCurrent('new')&&save(...args)}
            onDirty={value=>{if(editorIsCurrent('new'))setDirty(value);}} onCancel={()=>closeEditor('new')}/>:null}
          editor={showCookieData?(row=><CookieInlineEditor key={row.id} row={row} target={target}
            restoredAttributes={attributeDraft.current?.patch} onAttributeDraft={patch=>cacheAttributes(row.id,patch)}
            navigationRevision={navigationRevision} navigationPending={snapshot.navigationPending}
            disabled={locked} readValue={id=>editorIsCurrent(row.id)?controller.readValue(id):null}
            onSave={(...args)=>editorIsCurrent(row.id)&&save(...args)}
            onDirty={value=>{if(editorIsCurrent(row.id))setDirty(value);}} onCancel={()=>closeEditor(row.id)}
            onDelete={id=>editorIsCurrent(row.id)&&remove(id)}/>):null}/>
      </div>}
      </section>}
      {section!=='cookie'&&checkingPage&&pageRecovery}
      {section==='accounts'&&!checkingPage&&<CookieAccounts
        key={(target?.origin||'')+':'+(accountState?.unlocked===true)+':'+accountFormRevision}
        onDirty={setAccountDirty}
        resumeRevision={accountResumeRevision}
        onDiscardRequest={(action,onCancel)=>ask('放弃未保存修改？',()=>{
          setAccountDirty(false);action();
        },onCancel)}
        origin={target?.origin||''} accounts={accountState?.accounts||[]}
        currentAlias={displayedAlias}
        currentKind={(appliedAccount.current||verifiedAccount.current)?.kind||'applied'}
        snapshotMatches={Boolean(displayedAlias&&verifiedAccount.current&&
          verifiedAccount.current.alias===displayedAlias&&
          verifiedAccount.current.version===displayedAccount.version&&
          verifiedAccount.current.epoch===snapshot.epoch&&verifiedAccount.current.url===target?.url)}
        switchingAlias={switchingAlias}
        route={accountRoute} onRoute={setAccountRoute}
        accountReady={accountState?.unlocked===true}
        legacyLocked={accountState?.legacyLocked===true} switchReady={
          accountState?.unlocked===true&&snapshot.phase==='ready'}
        autoRuntimeReady={accountState?.autoRuntimeReady===true&&
          accountState?.unlocked===true}
        autoEnabled={accountState?.settings?.autoEnabled===true}
        autoRefresh={accountState?.settings?.autoRefresh!==false}
        previewOnly={accountState?.preview===true}
        busy={accountBusy||locked}
        feedback={accountNotice?.kind==='error'||(accountNotice?.epoch===snapshot.epoch&&
          accountNotice?.url===target?.url&&snapshot.phase==='ready')?accountNotice:null}
        cookieDetails={snapshot.phase==='ready'?snapshot.rows.slice(0,100).map(row=>({
          id:row.id,name:row.name,domain:row.domain,path:row.path,
          storeId:row.storeId,partition:row.partitionKey?.topLevelSite||''
        })):[]}
        onShareRequest={(action,payload)=>{
          if(accountInFlight.current||modeRef.current!=='browser'||!accountState?.unlocked)
            return Promise.reject(Object.assign(Error('E_ACCOUNT_REQUEST'),{code:'E_ACCOUNT_REQUEST'}));
          accountInFlight.current=true;
          const origin=target?.origin,epoch=controller.snapshot().epoch;
          let intent;
          try{intent=adapter.accountRequest(action,{
            ...payload,...(['shareCreate','shareClaim','shareDeliver'].includes(action)?{revision:accountState.revision}:{})
          });}catch(error){accountInFlight.current=false;return Promise.reject(error);}
          setAccountBusy(true);
          return Promise.resolve(intent).then(result=>{
            if(controller.snapshot().epoch!==epoch||controller.snapshot().target?.origin!==origin)
              throw Object.assign(Error('E_DOCUMENT_CHANGED'),{code:'E_DOCUMENT_CHANGED'});
            if(action==='shareClaim')acceptAccountState(result);
            return result;
          }).catch(async error=>{
            if(error?.code==='E_VAULT_CONFLICT'&&controller.snapshot().epoch===epoch&&
              controller.snapshot().target?.origin===origin){
              let refreshed=false;
              try{
                const value=await adapter.accountRequest('status',{});
                if(controller.snapshot().epoch===epoch&&controller.snapshot().target?.origin===origin&&
                  value?.configured===true&&Array.isArray(value.accounts)){
                  acceptAccountState(value);refreshed=true;
                }
              }catch{/* Preserve the conflict; never retry the claim. */}
              if(refreshed)throw Object.assign(Error('E_SHARE_REVIEW_REQUIRED'),{code:'E_SHARE_REVIEW_REQUIRED'});
            }
            throw error;
          }).finally(()=>{accountInFlight.current=false;setAccountBusy(false);});
        }}
        onShareCopy={copyNonSecret}
        onCreate={(displayName,description)=>accountAction('create',{
          displayName,description},'账号及 Cookie 快照已保存。')}
        onSwitch={item=>accountAction('switch',{alias:item.alias})}
        onRename={(item,displayName,description)=>accountAction('rename',{
          alias:item.alias,accountVersion:item.version,displayName,description},
          '账号信息已更新。')}
        onUpdate={item=>{
          const proof=verifiedAccount.current,live=controller.snapshot();
          if(!proof||proof.alias!==item.alias||proof.version!==item.version||
            proof.epoch!==live.epoch||proof.url!==live.target?.url||
            live.phase!=='ready'||live.syncStale){
            setAccountNotice({kind:'error',text:'无法确认当前 Cookie 仍属于该账号；未覆盖旧快照。请先核对并切换账号。'});
            return Promise.resolve(false);
          }
          return accountAction('update',{
            alias:item.alias,accountVersion:item.version},'已更新账号快照。');
        }}
        onAttach={item=>accountAction('attach',{
          alias:item.alias,accountVersion:item.version},'已为账号关联当前 Cookie。')}
        onDelete={item=>accountAction('delete',{
          alias:item.alias,accountVersion:item.version},'账号快照已删除。')}
        onToggleAuto={enabled=>accountAction('setAutoEnabled',{enabled},'自动切换设置已更新。')}
        onToggleRefresh={enabled=>accountAction('setAutoRefresh',{enabled},'刷新设置已更新。')}
        onAllowAlias={(item,enabled)=>accountAction('allowAlias',{
          alias:item.alias,accountVersion:item.version,enabled},'自动切换白名单已更新。')}
        onCopyLink={copyAccountLink}/>}
      {section==='enterprise'&&<CookieEnterprisePanel previewMode={previewMode} teamClient={teamClient}
        httpServiceProps={{origin:showCookieData?target?.origin||'':'',accounts:showCookieData?accountState?.accounts||[]:[],
          pageVerified:showCookieData,accountReady:showCookieData&&accountState?.unlocked===true,state:httpServiceState,busy:locked,
          notice:httpServiceNotice,onAction:httpServiceAction,onDirtyChange:setHttpServiceDirty,formRevision:serviceFormRevision,
          onDiscardRequest:(action,onCancel)=>ask('放弃未保存修改？',()=>{
            setHttpServiceDirty(false);action();
          },onCancel),
          onAccounts:()=>chooseSection('accounts')}}
        serviceProps={{origin:showCookieData?target?.origin||'':'',accounts:showCookieData?accountState?.accounts||[]:[],
          pageVerified:showCookieData,accountReady:showCookieData&&accountState?.unlocked===true,state:serviceState,
          busy:locked||serviceUnknown,notice:serviceNotice,
          onAction:serviceAction,onDirtyChange:setLegacyServiceDirty,
          onAccounts:()=>chooseSection('accounts'),formRevision:serviceFormRevision}}
        onCustomize={()=>chooseSection('custom')}/>}
      {section==='market'&&<CookieAccountMarket
        onEnterprise={()=>chooseSection('enterprise')}
        onExperience={id=>guarded(()=>{
          setPanel(null);setExportOpen(false);setStatus('');
          if(id==='account-kit'){setSection('accounts');setAccountRoute('list');focusSection('accounts');}
          if(id==='switch-kit'){setSection('accounts');setAccountRoute('auto');}
          if(id==='expiry-kit'){
            setSection('cookie');setAccountRoute('list');focusSection('cookie');
            if(snapshot.phase==='ready')setSelected('new');
          }
        })}/>}
      {section==='custom'&&<CookieCustomizePanel draft={customDraft}
        onDraftChange={setCustomDraft} previewMode={previewMode}
        onCopyBrief={copyNonSecret} onCommunity={()=>chooseSection('circle')}/>}
      {section==='circle'&&<CookieCommunityPanel/>}
    </>}
    {mode==='browser'&&section==='cookie'&&cookieReady&&panel==='import'&&
      <CookieImport key={navigationRevision} disabled={locked} notice={importNotice}
        onImportText={importFromText} onNotice={noteImport}
        onPendingChange={value=>{importDirtyRef.current=value;}}
        onBeforeSubmit={()=>{
          if(!dirtyRef.current)return true;
          noteImport('请先保存或取消当前 Cookie 编辑草稿，再提交导入。');
          return false;
        }}
        onBeginImport={beginImportIntent}
        onAbandonIntent={()=>finishImportIntent(activeImportRef.current)}
        onClose={({committed=false}={})=>{
          if(locked&&!committed)return;
          restoreImportFocus.current=true;
          importDirtyRef.current=false;
          if(!committed&&importNotice?.kind==='warning')noteImport(null);
          if(!committed){controller.discardImport();finishImportIntent(activeImportRef.current);}
          setPanel(null);
        }}/>}
    {mode==='browser'&&cookieReady&&snapshot.message&&
      !(exportOpen&&/^导出失败或被拒绝/.test(snapshot.message))&&
      ['error','warning'].includes(snapshot.messageType)&&
      <p role={snapshot.messageType==='error'?'alert':'status'}
        className={'cookie-message od-alert '+(snapshot.messageType==='error'?'od-alert--error':'od-alert--warning')}>
      {snapshot.message}</p>}
    {status&&<p role="alert" className="cookie-message od-alert od-alert--error">{status}</p>}
    {clearNotice&&<div role="status" className="cookie-import-toast cookie-clear-toast">{clearNotice.text}</div>}
    {section==='accounts'&&!checkingPage&&accountNotice?.kind==='success'&&<div
      role="status" className="cookie-import-toast">{accountNotice.text}</div>}
    {panel!=='import'&&importNotice&&<div
      role={importNotice.kind==='error'?'alert':'status'}
      className={'cookie-import-toast'+
        (importNotice.kind==='error'?' cookie-import-toast--error':'')+
        (importNotice.timeout?' cookie-import-toast--dismissible':'')}>
      {importNotice.text}
      {importNotice.timeout&&<CookieIconButton name="close" label="关闭导入提示"
        onClick={()=>noteImport(null)}/>}
    </div>}
    {confirmation?.kind==='clear'&&<CookieClearDialog
      trigger={confirmation.trigger} hostname={confirmation.hostname} count={confirmation.count}
      excluded={confirmation.excluded} busy={confirmation.pending} problem={confirmation.problem}
      canRetry={cookieReady} includeShared={confirmation.includeShared}
      onScopeChange={includeShared=>changeClearScope(confirmation,includeShared)}
      onRetry={()=>changeClearScope(confirmation,confirmation.includeShared)}
      onCancel={()=>cancelClear(confirmation)} onConfirm={()=>void confirmClear(confirmation)}/>}
    {confirmation?.kind==='discard'&&<div className="discard-row" role="status">
      <span>{confirmation.text}</span>
      <Button type="button" variant="secondary" onClick={()=>endConfirm(false)}>继续编辑</Button>
      <Button type="button" variant="secondary" onClick={()=>endConfirm(true)}>放弃</Button>
    </div>}
  </main>;
}
