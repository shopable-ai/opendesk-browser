(() => {
  'use strict';
  const tool=globalThis.OpenDeskTool,root=tool?.root,request=tool?.request;
  const globalSwitch=root?.querySelector('#fc-enabled');
  const siteSwitch=root?.querySelector('#fc-site-enabled');
  const originView=root?.querySelector('#fc-origin');
  const status=root?.querySelector('#fc-status');
  const errorView=root?.querySelector('#fc-error');
  if(!globalSwitch||!siteSwitch||!originView||!status||!errorView||typeof request!=='function')
    throw Error('E_FREE_COPY_TOOL_CONTEXT');
  const KEY='preferences';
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
  let closed=false,busy=false,reading=false,epoch=0,loaded=false,origin=null;
  let pageStatus='',pageGeneration=0,checkingPage=false,checkAgain=false;
  let originIssue='noPage',errorKey='';
  let settings={enabled:true,disabledOrigins:[]};
  function checkedSettings(value) {
    if(value===null||value===undefined)return {enabled:true,disabledOrigins:[]};
    if(typeof value!=='object'||Array.isArray(value)||
      (value.enabled!==undefined&&typeof value.enabled!=='boolean')||
      (value.disabledOrigins!==undefined&&(!Array.isArray(value.disabledOrigins)||
        value.disabledOrigins.length>64||value.disabledOrigins.some(item=>{
          if(typeof item!=='string')return true;
          try{const u=new URL(item);return !['http:','https:'].includes(u.protocol)||
            u.username||u.password||u.origin!==item;}catch{return true;}
        }))))throw Error('E_FREE_COPY_SETTINGS');
    return {...value,enabled:value.enabled!==false,disabledOrigins:value.disabledOrigins||[]};
  }
  function httpOrigin(href) {
    try{const url=new URL(href);return ['http:','https:'].includes(url.protocol)&&
      !url.username&&!url.password?url.origin:null;}catch{return null;}
  }
  async function currentSite() {
    const info=await request('currentPage.info',{});
    return {origin:info?.status==='available'?httpOrigin(info.url):null,reason:info?.reasonCode};
  }
  function applySite(site){
    origin=site.value?.origin??null;
    const reason=site.value?.reason??site.reason?.code;
    originIssue=['E_PERMISSION','E_SITE_GRANT_REQUIRED'].includes(reason)?'siteAccess':'noPage';
  }
  async function readSettings() {
    const record=await request('storage.get',{key:KEY,withEtag:true});
    if(typeof record?.etag!=='string'||!record.etag)throw Error('E_FREE_COPY_ETAG');
    return {value:checkedSettings(record.value),etag:record.etag};
  }
  function render() {
    globalSwitch.checked=settings.enabled;
    siteSwitch.checked=origin!==null&&!settings.disabledOrigins.includes(origin);
    globalSwitch.setAttribute('aria-checked',String(globalSwitch.checked));
    siteSwitch.setAttribute('aria-checked',String(siteSwitch.checked));
    globalSwitch.disabled=!loaded||busy||reading;
    siteSwitch.disabled=!loaded||busy||reading||!origin;
    renderMessages();
  }
  function renderMessages(){
    originView.textContent=reading?t('detecting'):origin||t(originIssue);
    const notice=busy?'saving':reading?'reading':pageStatus;
    status.textContent=t(notice);
    status.hidden=!notice;
    errorView.textContent=t(errorKey);
    errorView.hidden=!errorKey;
  }
  async function checkPage() {
    if(closed||busy||reading||!loaded||!origin||pageStatus==='pageUnknown')return;
    if(checkingPage){checkAgain=true;return;}
    checkingPage=true;
    const turn=epoch,generation=pageGeneration;
    let result;
    try {
      const receipt=await request('page.request',{operation:'copy.refresh',payload:{}});
      const expected=settings.enabled&&!settings.disabledOrigins.includes(origin);
      result=typeof receipt?.enabled!=='boolean'?'pageUnknown':receipt.enabled===expected?'':'unconfirmed';
    }catch(error){
      result=pageIssue(error?.code);
    }
    checkingPage=false;
    // Even a late unknown outcome fences a queued refresh.
    if(!closed&&(result==='pageUnknown'||(turn===epoch&&generation===pageGeneration))){
      pageStatus=result;renderMessages();
    }
    if(checkAgain){checkAgain=false;void checkPage();}
  }
  async function refresh() {
    if(closed||busy)return;
    const turn=++epoch;
    if(pageStatus!=='pageUnknown')pageStatus='';
    reading=true;render();
    const [saved,site]=await Promise.allSettled([readSettings(),currentSite()]);
    if(closed||turn!==epoch)return;
    reading=false;
    if(saved.status==='fulfilled') {
      settings=saved.value.value;loaded=true;
      errorKey='';
    }else{
      loaded=false;errorKey=saved.reason?.code==='E_TOOL_DISABLED'?'disabled':'readFailed';
    }
    applySite(site);
    render();
    void checkPage();
  }
  async function update(which,desired) {
    if(closed||busy||!loaded)return;
    const expectedOrigin=origin;
    if(which==='site'&&!expectedOrigin)return;
    busy=true;epoch++;tool.setState?.({busy:true,dirty:true});
    checkAgain=false;
    if(pageStatus!=='pageUnknown')pageStatus='';
    errorKey='';render();
    let writeConfirmed=false;
    try {
      for(let attempt=0;attempt<3;attempt++) {
        const before=await readSettings();
        if(closed)return;
        if(which==='site'&&(await currentSite()).origin!==expectedOrigin)
          throw Error('E_FREE_COPY_SITE_CHANGED');
        let next;
        if(which==='global')next={...before.value,enabled:desired};
        else{
          const list=before.value.disabledOrigins.filter(item=>item!==expectedOrigin);
          if(!desired)list.push(expectedOrigin);
          if(list.length>64)throw Error('E_FREE_COPY_SITE_LIMIT');
          next={...before.value,disabledOrigins:list};
        }
        try {
          const result=await request('storage.set',{key:KEY,value:next,ifMatch:before.etag});
          if(result?.saved!==true)throw Error('E_FREE_COPY_OUTCOME_UNKNOWN');
          writeConfirmed=true;break;
        } catch(error) {
          if(error?.code!=='E_STORAGE_CONFLICT'||attempt===2)throw error;
        }
      }
    }catch(e) {
      if(!closed)errorKey=e?.message==='E_FREE_COPY_SITE_CHANGED'?'siteChanged':'saveFailed';
    }finally {
      if(!closed){
        const verified=await Promise.allSettled([readSettings(),currentSite()]);
        if(closed)return;
        if(verified[0].status==='fulfilled') {
          settings=verified[0].value.value;loaded=true;
        }else{
          loaded=false;errorKey=verified[0].reason?.code==='E_TOOL_DISABLED'?'disabled':'readbackFailed';
        }
        applySite(verified[1]);
        const persisted=which==='global'?settings.enabled===desired:
          expectedOrigin!==null&&settings.disabledOrigins.includes(expectedOrigin)===!desired;
        if(loaded&&!persisted&&!errorKey)errorKey='notSaved';
        busy=false;tool.setState?.({busy:false,dirty:false});
        render();
        if(writeConfirmed&&persisted)void checkPage();
      }
    }
  }
  globalSwitch.addEventListener('change',()=>{
    if(!closed)void update('global',globalSwitch.checked);
  });
  siteSwitch.addEventListener('change',()=>{
    if(!closed)void update('site',siteSwitch.checked);
  });
  root.addEventListener('opendesk-page-changed',()=>{
    pageGeneration++;void refresh();
  });
  window.addEventListener('focus',()=>void refresh());
  const stopLocale=tool.onLocaleChange?.(()=>{if(!closed){translateLabels();renderMessages();}});
  window.addEventListener('pagehide',()=>{closed=true;epoch++;stopLocale?.();},{once:true});
  translateLabels();
  void refresh();
})();
