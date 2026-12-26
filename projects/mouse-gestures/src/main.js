(() => {
  'use strict';
  const tool=globalThis.OpenDeskTool;
  const root=tool?.root,request=tool?.request;
  const toggle=root?.querySelector('#gesture-enabled');
  const triggerControl=root?.querySelector('#gesture-trigger');
  const menuHelp=root?.querySelector('#gesture-menu-help');
  const compatSummary=root?.querySelector('#gesture-compat-summary');
  const comboSummary=root?.querySelector('#gesture-combo-summary');
  const traceControl=root?.querySelector('#gesture-trace');
  const comboControl=root?.querySelector('#gesture-combo');
  const comboActionControl=root?.querySelector('#gesture-combo-action');
  const hint=root?.querySelector('#gesture-help');
  const pageStatusView=root?.querySelector('#gesture-page-status');
  const error=root?.querySelector('#gesture-error');
  if(!toggle||!triggerControl||!traceControl||!hint||!error||
    typeof request!=='function')throw Error('E_MOUSE_GESTURES_TOOL_CONTEXT');
  const key='preferences';
  const bundled=__OPENDESK_TOOL_MESSAGES__;
  function t(key){
    const catalog=tool.messages||bundled;
    return catalog.messages[tool.locale]?.[key]??catalog.messages[catalog.sourceLocale]?.[key]??'';
  }
  function pageIssue(code){
    switch(code){
      // The host can report both waiting and unconfirmed registration here.
      case 'E_APP_PAGE_ACTIVATION_REQUIRED': return 'activationPending';
      case 'E_USER_SCRIPTS_UNAVAILABLE': return 'scriptsUnavailable';
      case 'E_PERMISSION':
      case 'E_SITE_GRANT_REQUIRED': return 'siteAccess';
      case 'E_APP_PAGE_SITE_RECHECK':
      case 'E_PAGE_AUTHORIZATION': return 'checkAccess';
      case 'E_APP_PAGE_OWNER':
      case 'E_PAGE_INSTALLATION':
      case 'E_TOOL_CHANGED': return 'checkInstall';
      case 'E_TOOL_DISABLED': return 'disabled';
      case 'E_APP_PAGE_RELOAD_REQUIRED': return 'oldDocument';
      case 'E_APP_PAGE_NOT_READY': return 'notReady';
      case 'E_DOCUMENT_STALE':
      case 'E_DOCUMENT_UNRESOLVED':
      case 'E_NO_ACTIVE_TAB':
      case 'E_WINDOW_UNAVAILABLE':
      case 'E_INCOGNITO':
      case 'E_UNSUPPORTED_SCHEME': return 'noPage';
      case 'E_EFFECT_UNKNOWN':
      case 'E_OUTCOME_UNKNOWN':
      case 'E_TOOL_TIMEOUT': return 'pageUnknown';
      default: return 'unconfirmed';
    }
  }
  function translateLabels(){
    for(const node of root.querySelectorAll('[data-i18n]'))node.textContent=t(node.dataset.i18n);
    for(const node of root.querySelectorAll('[data-i18n-aria]'))node.setAttribute('aria-label',t(node.dataset.i18nAria));
  }
  let closed=false,busy=false,revision=0;
  let pageGeneration=0,checkingPage=false,checkAgain=false;
  let pageStatus='',errorKey='',saveConfirmed=false;
  let current={enabled:true,trigger:'right',menuPolicy:'native-first',
    showTrace:true,gestureMappings:{}};
  const comboKeys=new Set(['left-up','left-down','right-up','right-down',
    'up-left','up-right','down-left','down-right']);
  const validActions=new Set(['left','right','up','down']);
  function cleanMappings(value){
    if(!value||typeof value!=='object'||Array.isArray(value))return {};
    const result={};
    for(const key of comboKeys)if(validActions.has(value[key]))result[key]=value[key];
    return result;
  }
  function showError(key){
    errorKey=key;
    error.textContent=t(key);error.hidden=!key;
  }
  function showPageStatus(key){
    if(pageStatus==='pageUnknown')return;
    pageStatus=key;
    if(pageStatusView)pageStatusView.textContent=t(key);
  }
  async function checkPage(){
    if(closed||busy||errorKey||pageStatus==='pageUnknown')return;
    if(checkingPage){checkAgain=true;return;}
    checkingPage=true;
    const turn=revision,generation=pageGeneration,enabled=current.enabled;
    showPageStatus('checking');
    let result;
    try{
      const receipt=await request('page.request',{operation:'gesture.refresh',payload:{}});
      result=typeof receipt?.enabled!=='boolean'?'pageUnknown':
        receipt.enabled===enabled?(enabled?'applied':'paused'):'unconfirmed';
    }catch(error){
      result=pageIssue(error?.code);
    }
    checkingPage=false;
    // Even a late unknown outcome fences a queued refresh.
    if(!closed&&(result==='pageUnknown'||(turn===revision&&generation===pageGeneration)))showPageStatus(result);
    if(checkAgain){checkAgain=false;void checkPage();}
  }
  const controlsDisabled=disabled=>{
    toggle.disabled=disabled;triggerControl.disabled=disabled;traceControl.disabled=disabled;
    if(comboControl)comboControl.disabled=disabled;
    if(comboActionControl)comboActionControl.disabled=disabled;
  };
  function apply(saved=false){
    toggle.checked=current.enabled;
    toggle.setAttribute('aria-checked',String(current.enabled));
    triggerControl.value=current.trigger;
    traceControl.checked=current.showTrace;
    if(comboControl&&comboActionControl)
      comboActionControl.value=current.gestureMappings[comboControl.value]||'none';
    saveConfirmed=saved;
    renderHints();
  }
  function renderHints(){
    const alt=current.trigger==='alt-left';
    if(menuHelp)menuHelp.textContent=t('menuHelp');
    if(compatSummary)compatSummary.textContent=t(alt?'altLeft':'nativeFirst');
    if(comboSummary){
      const count=Object.keys(current.gestureMappings).length;
      comboSummary.textContent=count?t('count').replaceAll('{count}',String(count)):t('none');
    }
    hint.textContent=t(alt?'hintAlt':'hintRight')+(saveConfirmed?' · '+t('saved'):'');
  }
  async function readSettings(){
    const saved=await request('storage.get',{key,withEtag:true});
    const value=saved?.value;
    if(typeof saved?.etag!=='string'||!saved.etag||
      (value!=null&&(typeof value!=='object'||Array.isArray(value)))||
      (value?.enabled!==undefined&&typeof value.enabled!=='boolean'))
      throw Error('E_GESTURE_SETTINGS');
    return saved;
  }
  const parse=saved=>({
    // Authorized new installations start enabled without writing on first read.
    enabled:saved?.value?.enabled!==false,
    trigger:saved?.value?.trigger==='alt-left'?'alt-left':'right',
    menuPolicy:'native-first',
    showTrace:saved?.value?.showTrace!==false,
    gestureMappings:cleanMappings(saved?.value?.gestureMappings)
  });
  async function refresh(){
    if(closed||busy)return;
    const turn=++revision;
    controlsDisabled(true);
    showPageStatus('checking');
    try{
      const saved=await readSettings();
      if(closed||turn!==revision)return;
      current=parse(saved);
      showError('');
    }catch(err){
      if(closed||turn!==revision)return;
      current={...current,enabled:false}; // No permission/readback: fail closed.
      showError(err?.code==='E_TOOL_DISABLED'?'disabled':'readFailed');
    }finally{
      if(!closed&&turn===revision){
        apply();controlsDisabled(Boolean(errorKey));
        if(!errorKey)void checkPage();
        else showPageStatus('unchecked');
      }
    }
  }
  async function persist(changes){
    if(closed||busy)return;
    const turn=++revision,active=()=>!closed&&turn===revision;
    const baseline=current;
    controlsDisabled(true);busy=true;
    checkAgain=false;
    tool.setState?.({busy:true,dirty:true});showError('');
    showPageStatus('saving');
    let written=false,conflict=false;
    try{
      for(let attempt=0;attempt<3;attempt++){
        const before=await readSettings();
        if(!active())return;
        const latest=parse(before);
        const overlaps=Object.keys(changes).some(field=>field==='gestureMappings'?
          Object.keys(changes.gestureMappings).some(key=>
            latest.gestureMappings[key]!==baseline.gestureMappings[key]):
          latest[field]!==baseline[field]);
        if(overlaps){conflict=true;break;}
        const value={...(before.value||{}),...changes,menuPolicy:'native-first'};
        if(changes.gestureMappings){
          value.gestureMappings={...cleanMappings(before.value?.gestureMappings)};
          for(const [key,action] of Object.entries(changes.gestureMappings)){
            if(action===undefined)delete value.gestureMappings[key];
            else value.gestureMappings[key]=action;
          }
        }
        try{
          const receipt=await request('storage.set',{key,value,ifMatch:before.etag});
          if(!active())return;
          if(receipt?.saved!==true)throw Error('E_GESTURE_SAVE_UNKNOWN');
          written=true;break;
        }catch(err){
          if(!active())return;
          if(err?.code!=='E_STORAGE_CONFLICT')throw err;
          if(attempt===2){conflict=true;break;}
        }
      }
      if(!active())return;
    }catch{
      // A missing receipt does not prove that storage kept the old value.
      if(!active())return;
    }finally{
      if(active()){
        let readable=false;
        try{
          const confirmed=await readSettings();
          if(!active())return;
          current=parse(confirmed);readable=true;
          showError(conflict?'conflict':written?'':'saveUnknown');
        }catch{
          if(!active())return;
          current={...current,enabled:false};
          showError(written?'readbackFailed':conflict?'conflictUnreadable':'unknownUnreadable');
        }finally{
          if(active()){
            apply(written&&readable);controlsDisabled(!readable);
            if(written&&readable){
              try{tool.ui?.notify?.({message:t('saved'),type:'success'});}catch{}
            }
            busy=false;tool.setState?.({busy:false,dirty:false});
            if(written&&readable)void checkPage();
            else showPageStatus('unchecked');
          }
        }
      }
    }
  }
  toggle.addEventListener('change',()=>void persist({enabled:toggle.checked}));
  triggerControl.addEventListener('change',()=>void persist({trigger:triggerControl.value}));
  traceControl.addEventListener('change',()=>void persist({showTrace:traceControl.checked}));
  comboControl?.addEventListener('change',()=>{
    if(comboActionControl)comboActionControl.value=current.gestureMappings[comboControl.value]||'none';
  });
  comboActionControl?.addEventListener('change',()=>{
    if(!comboControl||!comboKeys.has(comboControl.value))return;
    const key=comboControl.value,action=comboActionControl.value;
    if(action!=='none'&&!validActions.has(action))return;
    void persist({gestureMappings:{[key]:action==='none'?undefined:action}});
  });
  root.addEventListener('opendesk-page-changed',()=>{
    pageGeneration++;void refresh();
  });
  window.addEventListener('focus',()=>void refresh());
  const stopLocale=tool.onLocaleChange?.(()=>{
    if(closed)return;
    translateLabels();renderHints();
    error.textContent=t(errorKey);
    if(pageStatusView)pageStatusView.textContent=t(pageStatus);
  });
  window.addEventListener('pagehide',()=>{closed=true;revision++;stopLocale?.();},{once:true});
  translateLabels();controlsDisabled(true);apply();void refresh();
})();
