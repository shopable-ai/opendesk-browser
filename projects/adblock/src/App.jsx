import * as React from 'react';
import {Card,CardContent,Switch,Button,IconButton} from '@opendesk/ui';
import {valid,verified,confirmed,confirmedSiteWrite,readyToOperate,siteHost} from './model.js';
import {validCosmeticSelector} from '../trusted/cosmetic-policy.js';

const siteCopy={
  navigating:'页面正在导航，加载完成后可管理本站。',
  incognito:'隐身页面不可管理网站例外。',
  unsupported:'仅支持普通 HTTP(S) 网站。',
  unavailable:'当前网站身份暂不可用，请切换标签页后重试。'
};
const errorText=error=>String(error?.message||error||'操作失败').slice(0,220);
const rejectedWrites=new Set(['E_ADBLOCK_SITE_CHANGED','E_ADBLOCK_STATE_CHANGED','E_ADBLOCK_UNAVAILABLE',
  'E_ADBLOCK_DISABLED','E_ADBLOCK_HOST','E_ADBLOCK_LIMIT']);
function Status({state,loading}){
  const known=verified(state)&&state.toolEnabled===true&&!state.restartRequired;
  const active=Boolean(known&&state.enabled);
  const label=loading?'正在核对 Chrome…':!state?'Chrome 状态未知':
    state.toolEnabled===false?'工具已停用':state.restartRequired?'需要重载扩展':
    state.permissions?.dnr!==true?'过滤权限不可用':!verified(state)?'DNR 尚未确认':
    active?'保护已开启':'保护已关闭';
  return <span className={'adblock-state '+(active?'is-on':known?'is-off':'is-unknown')} role="status">
    <span className="adblock-dot" aria-hidden="true"/>{label}
  </span>;
}
// Fixed first-party SVGs in the existing host-owned IconButton: no new icon library.
function ActionGlyph({kind}){
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">
    {kind==='locate'?<><circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></>:null}
    {kind==='show'||kind==='hide'?<><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>{kind==='hide'?<path d="M3 3l18 18"/>:null}</>:null}
    {kind==='edit'?<><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></>:null}
    {kind==='remove'?<><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6M10 10v6m4-6v6"/></>:null}
    {kind==='back'?<path d="m15 18-6-6 6-6"/>:null}
    {kind==='refresh'?<><path d="M20 11a8 8 0 0 0-14-5L4 8"/><path d="M4 3v5h5M4 13a8 8 0 0 0 14 5l2-2M20 21v-5h-5"/></>:null}
  </svg>;
}
function App(){
  const [state,setState]=React.useState(null);
  const [loading,setLoading]=React.useState(true);
  const [busy,setBusy]=React.useState(false);
  const [notice,setNotice]=React.useState('');
  const [writeReceipt,setWriteReceipt]=React.useState(null);
  const [statusError,setStatusError]=React.useState('');
  const [problem,setProblem]=React.useState(false);
  const [view,setView]=React.useState('overview');
  const alive=React.useRef(true),reading=React.useRef(0),locked=React.useRef(false);
  const current=React.useRef(null);
  const contextRevision=React.useRef(0);
  const restoreFocus=React.useRef(null),exceptionList=React.useRef(null),refreshButton=React.useRef(null);
  const lastPickReceipt=React.useRef('');
  const [inspection,setInspection]=React.useState({});
  const [draftSelector,setDraftSelector]=React.useState('');
  const [draftHost,setDraftHost]=React.useState(null);
  const [editingSelector,setEditingSelector]=React.useState(null);
  const selectorInput=React.useRef(null),editTrigger=React.useRef(null);
  const [allowUnmatched,setAllowUnmatched]=React.useState(false);
  const [checkedMatches,setCheckedMatches]=React.useState(null);
  const [inspectionBusy,setInspectionBusy]=React.useState(false);
  const inspectSerial=React.useRef(0);
  const api=globalThis.OpenDeskTool;
  // The shared bridge enables this only after exact first-party release verification.
  // Standalone previews and custom installs retain the original internal controls.
  const sharedNavigation=typeof api?.setNavigation==='function';
  const selectorDraftDirty=view==='cosmetics'&&Boolean(draftSelector.trim())&&
    (editingSelector===null||draftSelector.trim()!==editingSelector);
  const navigationGuard=React.useRef(false);
  navigationGuard.current=selectorDraftDirty||busy;
  React.useEffect(()=>{
    if(!sharedNavigation)return;
    const titles={overview:'广告拦截',cosmetics:'手动屏蔽规则',
      exceptions:'已停用的网站',settings:'广告拦截设置'};
    api.setNavigation({page:view,title:titles[view]||titles.overview,canBack:view!=='overview'});
  },[api,sharedNavigation,view]);
  React.useEffect(()=>{
    if(sharedNavigation)api.setState?.({dirty:selectorDraftDirty,busy});
  },[api,sharedNavigation,selectorDraftDirty,busy]);
  React.useEffect(()=>{
    if(!sharedNavigation)return;
    const onNavigate=event=>{
      if(event.detail?.action!=='back'||view==='overview')return;
      if(busy||locked.current){
        setProblem(true);setNotice('正在处理广告规则，请完成后再返回。');return;
      }
      if(selectorDraftDirty){
        setProblem(true);setNotice('规则草稿尚未保存，请先保存或取消编辑。');return;
      }
      setView('overview');
    };
    api.root?.addEventListener?.('opendesk-tool-navigation',onNavigate);
    return ()=>api.root?.removeEventListener?.('opendesk-tool-navigation',onNavigate);
  },[api,sharedNavigation,view,busy,selectorDraftDirty]);
  const refresh=React.useCallback(async(silent=false)=>{
    const turn=++reading.current;
    if(!silent)setLoading(true);
    try{
      if(typeof api?.request!=='function')throw Error('AdBlock Host 未就绪');
      const next=await api.request('adblock.status',{});
      if(!valid(next))throw Error('Chrome DNR 状态数据不完整');
      if(!alive.current||turn!==reading.current)return;
      current.current=next;setState(next);
      setStatusError('');
    }catch(error){
      if(!alive.current||turn!==reading.current)return;
      current.current=null;setState(null);
      setStatusError('无法核实 Chrome 状态：'+errorText(error));
    }finally{if(alive.current&&turn===reading.current)setLoading(false);}
  },[api]);
  const recordWrite=React.useCallback((text,problem)=>{
    setWriteReceipt({text,problem});
    try{
      api.ui?.notify?.({message:text.slice(0,220),type:problem?'error':'info'});
    }catch{ /* The inline receipt remains available with older hosts. */ }
  },[api]);
  const operate=React.useCallback(async(operation,payload={})=>{
    if(locked.current||!readyToOperate(current.current))return;
    if(operation==='adblock.site.set'&&siteHost(current.current)!==payload.host)return;
    locked.current=true;
    setBusy(true);setProblem(false);setNotice('');
    const prefix=payload.host?payload.host+'：':'';
    const report=(text,problem=false)=>recordWrite(prefix+text,problem);
    setWriteReceipt(null);
    try{
      const result=await api.request(operation,payload);
      if(!alive.current)return;
      if(payload.host){
        if(!confirmedSiteWrite(result,operation,payload))throw Error('Chrome DNR 规则回读不一致');
        report('过滤设置已由 Chrome 确认；请刷新该网站的网页。');
        return;
      }
      const checked=await api.request('adblock.status',{});
      if(!confirmed(result,checked,operation,payload))throw Error('Chrome DNR 规则回读不一致');
      if(!alive.current)return;
      report(checked.enabled?'Chrome 已确认开启过滤。':'Chrome 已确认关闭过滤。');
    }catch(error){
      if(!alive.current)return;
      const cancelled=error?.code==='E_CANCELLED';
      if(cancelled)report('已取消，未提交这次更改。');
      else if(rejectedWrites.has(error?.code))
        report('未接受这次更改：'+errorText(error),true);
      else report('结果未确认（'+String(error?.code||'E_ADBLOCK')+'）：'+errorText(error)+'。请核对 Chrome 状态；不会自动重试写入。',true);
    }finally{
      if(alive.current)await refresh(true);
      locked.current=false;
      if(alive.current)setBusy(false);
    }
  },[api,recordWrite,refresh]);
  const operateCosmetic=React.useCallback(async(operation,payload={})=>{
    if(locked.current||!readyToOperate(current.current))return;
    const generation=contextRevision.current,expectedHost=siteHost(current.current);
    if(!expectedHost||payload.host&&payload.host!==expectedHost)return;
    const persistent=['adblock.cosmetic.add','adblock.cosmetic.replace','adblock.cosmetic.restore'].includes(operation);
    const report=(text,problem=false)=>recordWrite(expectedHost+' · '+payload.selector+'：'+text,problem);
    locked.current=true;
    if(persistent)setWriteReceipt(null);
    setBusy(true);setProblem(false);setNotice('');
    try{
      const result=await api.request(operation,payload);
      if(!alive.current)return;
      if(persistent){
        if(!confirmedSiteWrite(result,operation,payload))throw Error('本地规则读回不一致');
        if(operation!=='adblock.cosmetic.restore'){
          setDraftSelector('');setEditingSelector(null);setDraftHost(null);
          setCheckedMatches(null);setAllowUnmatched(false);
        }
        report(operation==='adblock.cosmetic.add'?'高级屏蔽规则已保存并读回确认。':
          operation==='adblock.cosmetic.replace'?'旧规则已原子替换并读回确认。':'已确认永久删除本地规则。');
        return;
      }
      if(generation!==contextRevision.current)return;
      const checked=await api.request('adblock.status',{});
      if(!alive.current||generation!==contextRevision.current||
         !readyToOperate(checked)||!readyToOperate(current.current)||
         siteHost(current.current)!==expectedHost||siteHost(result)!==expectedHost||
         siteHost(checked)!==expectedHost){
        throw Error('当前网页已变化，请重新读取');
      }
      if(operation==='adblock.cosmetic.pick'&&
        (result?.pickerActive!==true||!verified(checked)||!checked.enabled||
         checked.exceptions.includes(expectedHost)))
        throw Error('网页未进入选择模式或本站保护已暂停');
      if(operation==='adblock.cosmetic.cancel'&&checked.pickerActive===true)
        throw Error('选择状态尚未结束，请重新读取');
      if(['adblock.cosmetic.display','adblock.cosmetic.check','adblock.cosmetic.locate'].includes(operation)){
        if(!Array.isArray(result.inspection)||result.inspection.length!==1||
           result.inspection[0].selector!==payload.selector||
           !Number.isSafeInteger(result.inspection[0].matches))
          throw Error('网页匹配结果不可验证');
        if(operation==='adblock.cosmetic.display'&&
           result.inspection[0].visible!==payload.visible)
          throw Error('临时显示状态未确认');
        setInspection(old=>({...old,[payload.selector]:result.inspection[0]}));
        if(operation==='adblock.cosmetic.check')
          setCheckedMatches({selector:payload.selector,count:result.inspection[0].matches});
      }
      const messages={
        'adblock.cosmetic.pick':'网页已进入选择模式。单击目标即隐藏；Esc 或侧边栏可取消。',
        'adblock.cosmetic.cancel':checked.pickOutcome?.status==='saved'?
          '该区域已保存，可从侧边栏撤销。':'已取消网页选择。',
        'adblock.cosmetic.display':payload.visible?
          '仅当前网页临时显示该区域；刷新后将恢复屏蔽。':'已在当前网页重新隐藏该区域。',
        'adblock.cosmetic.check':'已从当前网页读取真实匹配数量。',
        'adblock.cosmetic.locate':'已定位目标，短暂显示后自动恢复原有隐藏状态。'
      };
      setNotice(messages[operation]||'已完成');
    }catch(error){
      if(!alive.current)return;
      if(persistent){
        if(error?.code==='E_CANCELLED')report('已取消，未提交这次更改。');
        else if(error?.code==='E_ADBLOCK_CONFIRM_TIMEOUT'||error?.code==='E_UI_CONFIRM_BUSY')
          report('未提交这次更改：'+errorText(error),true);
        else report('结果未确认：'+errorText(error)+'。请核对该网站的规则，未自动重试。',true);
      }else if(generation===contextRevision.current){setProblem(true);setNotice(errorText(error));}
    }finally{
      if(alive.current&&(persistent||generation===contextRevision.current))await refresh(true);
      locked.current=false;
      if(alive.current)setBusy(false);
    }
  },[api,recordWrite,refresh]);
  React.useEffect(()=>{
    alive.current=true;
    const onVisible=()=>{if(!document.hidden)void refresh(true);};
    const onPageChanged=()=>{
      // Discard page data, while keeping the receipt of any submitted write.
      contextRevision.current++;
      reading.current++;
      current.current=null;setState(null);setLoading(true);
      lastPickReceipt.current='';
      inspectSerial.current++;setInspection({});setCheckedMatches(null);
      setInspectionBusy(false);
      setAllowUnmatched(false);
      setNotice('');setProblem(false);
      void refresh();
    };
    const onMessage=event=>{
      if(event.source!==globalThis.parent)return;
      if(event.data?.protocol==='opendesk.adblock.ui.v1'&&event.data?.kind==='settings'){
        if(navigationGuard.current||locked.current){
          setProblem(true);setNotice('请先完成或取消当前规则编辑，再打开设置。');
          return;
        }
        setView('settings');
      }
    };
    document.addEventListener('visibilitychange',onVisible);
    globalThis.addEventListener('focus',onVisible);
    globalThis.addEventListener('message',onMessage);
    api?.root?.addEventListener?.('opendesk-page-changed',onPageChanged);
    api?.root?.addEventListener?.('opendesk-tool-state-changed',onPageChanged);
    const interval=setInterval(()=>{if(!document.hidden)void refresh(true);},12000);
    void refresh();
    return ()=>{alive.current=false;reading.current++;clearInterval(interval);
      document.removeEventListener('visibilitychange',onVisible);
      globalThis.removeEventListener('focus',onVisible);
      globalThis.removeEventListener('message',onMessage);
      api?.root?.removeEventListener?.('opendesk-page-changed',onPageChanged);
      api?.root?.removeEventListener?.('opendesk-tool-state-changed',onPageChanged);};
  },[refresh]);
  // Poll only during the bounded picker session. A 12s global status refresh
  // would leave the sidebar stale after Escape or a confirmed webpage click.
  React.useEffect(()=>{
    if(state?.pickerActive!==true)return;
    const timer=setInterval(()=>{void refresh(true);},1500);
    return ()=>clearInterval(timer);
  },[state?.pickerActive,refresh]);
  React.useEffect(()=>{
    const receipt=state?.pickOutcome;
    if(!receipt||!Number.isSafeInteger(receipt.nonce))return;
    const id=[siteHost(state),receipt.nonce,receipt.status,receipt.selector].join('|');
    if(lastPickReceipt.current===id)return;
    lastPickReceipt.current=id;
    if(receipt.status==='saved'){setProblem(false);setNotice('已隐藏并保存；可直接撤销。');}
    else if(receipt.status==='cancelled'){setProblem(false);setNotice('已退出选择模式，未保存新规则。');}
    else if(receipt.status==='unknown'){setProblem(true);setNotice('结果未知，请核对规则列表；未自动重试。');}
    else if(receipt.status==='undone'){setProblem(false);setNotice('已撤销，持久化规则已删除。');}
  },[state]);
  const inspectRules=React.useCallback(async()=>{
    const currentState=current.current,host=siteHost(currentState);
    if(!host||!readyToOperate(currentState))return;
    const generation=contextRevision.current,turn=++inspectSerial.current;
    setInspectionBusy(true);
    try{
      const result=await api.request('adblock.cosmetic.inspect',{host});
      if(!alive.current||turn!==inspectSerial.current||
         generation!==contextRevision.current||!readyToOperate(current.current)||
         siteHost(current.current)!==host)return;
      if(!Array.isArray(result?.inspection))throw Error('网页匹配回执无效');
      const next={};
      for(const row of result.inspection){
        if(typeof row.selector!=='string'||!Number.isSafeInteger(row.matches)||
           row.matches<0||typeof row.visible!=='boolean')throw Error('检查结果无效');
        next[row.selector]=row;
      }
      setInspection(next);
    }catch(error){
      if(alive.current&&turn===inspectSerial.current){
        setInspection({});
        setProblem(true);setNotice('无法检查当前网页：'+errorText(error));
      }
    }finally{if(alive.current&&turn===inspectSerial.current)setInspectionBusy(false);}
  },[api]);
  React.useEffect(()=>{
    if(view!=='cosmetics'||!state||!siteHost(state))return;
    void inspectRules();
  },[view,siteHost(state),readyToOperate(state),contextRevision.current,
    state?.cosmeticRules?.map(x=>x.selector).join('|'),inspectRules]);
  const ready=readyToOperate(state);
  const on=Boolean(ready&&state.enabled);
  const host=siteHost(state);
  const exceptions=Array.isArray(state?.exceptions)?state.exceptions:[];
  const siteOn=Boolean(on&&host&&!exceptions.includes(host));
  const cosmeticRules=Array.isArray(state?.cosmeticRules)?state.cosmeticRules:[];
  const picking=state?.pickerActive===true;
  const recentSelector=state?.pickOutcome?.status==='saved'&&
    cosmeticRules.some(rule=>rule.selector===state.pickOutcome.selector)?
      state.pickOutcome.selector:null;
  const switchBusy=loading||busy;
  const siteLocked=!ready||!on||!host;
  const canRestore=ready&&!busy&&!loading;
  React.useLayoutEffect(()=>{
    const previous=restoreFocus.current;
    if(!previous)return;
    if(view!=='exceptions'){restoreFocus.current=null;return;}
    if(!canRestore)return;
    restoreFocus.current=null;
    if(previous.isConnected||document.activeElement!==document.body||!document.hasFocus())return;
    const next=exceptionList.current?.querySelector('[data-adblock-restore]')||refreshButton.current;
    next?.focus();
  },[view,canRestore,state]);
  const canEdit=siteOn&&canRestore&&!state?.cosmeticError;
  const draft=draftSelector.trim();
  const canEditDraft=canEdit&&(!draftHost||draftHost===host);
  const draftChecked=canEditDraft&&checkedMatches?.selector===draft?checkedMatches.count:null;
  const safeDraft=validCosmeticSelector(draft);
  const saveAdvanced=()=>{
    if(!host||!safeDraft||!canEditDraft||draftChecked===null||draftChecked>15||
       draftChecked===0&&!allowUnmatched)return;
    const payload=editingSelector===null?
      {host,selector:draft,allowUnmatched}:
      {host,oldSelector:editingSelector,selector:draft,allowUnmatched};
    void operateCosmetic(editingSelector===null?'adblock.cosmetic.add':
      'adblock.cosmetic.replace',payload);
  };
  const back=sharedNavigation?null:<IconButton className="adblock-back" label="返回广告拦截概览" title="返回"
    onClick={()=>setView('overview')}><ActionGlyph kind="back"/></IconButton>;
  React.useEffect(()=>{
    if(editingSelector!==null)selectorInput.current?.focus();
  },[editingSelector]);
  const cancelEditing=()=>{
    setEditingSelector(null);setDraftSelector('');setDraftHost(null);setCheckedMatches(null);
    setAllowUnmatched(false);editTrigger.current?.focus();
  };
  return <div className="adblock-app">
    {writeReceipt||busy?<div className="adblock-receipt">
      <p className="adblock-notice" data-error={writeReceipt?.problem?'true':'false'}
        role={writeReceipt?.problem?'alert':'status'}>{writeReceipt?.text||'正在等待操作结果…'}</p>
    </div>:null}
    {view==='overview'?<>
      <Card><CardContent className="adblock-card">
        <div className="adblock-control-row">
          <div className="adblock-copy"><strong>全局保护</strong><Status state={state} loading={loading}/></div>
          <Switch isSelected={on} isDisabled={!ready} isReadOnly={switchBusy}
            onChange={value=>{if(!switchBusy)void operate(value?'adblock.enable':'adblock.disable');}}
            aria-label="全局广告拦截"/>
        </div>
        {state?.restartRequired?<p className="adblock-help">过滤尚未就绪。请保存工作并重新加载 OpenDesk Browser 扩展，然后手动开启。</p>:null}
        {state?.permissions?.dnr===false?<p className="adblock-help">Chrome 必选广告过滤权限不可用，无法确认清理完成；请检查扩展状态后重新读取。</p>:null}
      </CardContent></Card>
      <Card><CardContent className="adblock-card">
        <div className="adblock-control-row">
          <div className="adblock-copy"><strong>当前网站</strong>
            <span className="adblock-host">{host||'当前网页不可管理'}</span></div>
          <Switch isSelected={siteOn} isDisabled={siteLocked} isReadOnly={switchBusy}
            onChange={value=>{if(host&&!switchBusy)void operate('adblock.site.set',{host,filtering:value});}}
            aria-label="当前网站广告过滤"/>
        </div>
        <p className="adblock-help">{host?(!on?'开启全局保护后可管理本站。':
          siteOn?'正在过滤本站广告。':'本站已加入例外列表。'):
          siteCopy[state?.currentSite?.status]||'等待 Chrome 读取当前网站身份。'}</p>
        <div className="adblock-manual-actions">
          <Button variant="primary" className="adblock-pick-trigger" disabled={!siteOn||loading||busy||picking||Boolean(state?.cosmeticError)}
            onClick={()=>void operateCosmetic('adblock.cosmetic.pick')}
            aria-label="在当前网页中点击选择要隐藏的元素"><ActionGlyph kind="locate"/>选择网页元素</Button>
          <Button variant="secondary" disabled={!host||loading}
            onClick={()=>setView('cosmetics')}>已屏蔽 {cosmeticRules.length} 处 →</Button>
        </div>
        {picking?<div className="adblock-pick-panel" role="status">
          <div className="adblock-copy"><strong>正在选择网页区域</strong>
            <span className="adblock-muted">移动鼠标查看蓝框，单击目标即隐藏并保存。</span></div>
          <Button variant="secondary" disabled={busy}
            onClick={()=>void operateCosmetic('adblock.cosmetic.cancel')}>取消选择</Button>
        </div>:recentSelector?<div className="adblock-pick-panel" role="status">
          <div className="adblock-copy"><strong>已隐藏并保存</strong>
            <span className="adblock-muted adblock-selector" title={recentSelector}>{recentSelector}</span></div>
          <Button variant="secondary" disabled={!canRestore}
            onClick={()=>void operateCosmetic('adblock.cosmetic.restore',{host,selector:recentSelector})}>撤销</Button>
        </div>:null}
      </CardContent></Card>
      <Card><CardContent className="adblock-card">
        <div className="adblock-control-row"><div className="adblock-copy">
          <strong>内置过滤规则</strong>
          <span className="adblock-muted">{Number.isInteger(state?.domainCount)?state.domainCount+' 个离线域名':'离线规则'} · 不提供未经核实的拦截计数</span>
        </div></div>
      </CardContent></Card>
      <Button className="adblock-link" variant="secondary" onClick={()=>setView('exceptions')}>
        已停用的网站 <span>{exceptions.length}</span><span aria-hidden="true">→</span>
      </Button>
    </>:view==='cosmetics'?<>
      {sharedNavigation?<p className="adblock-page-count">{cosmeticRules.length} 处手动屏蔽规则</p>:
        <div className="adblock-page-head">{back}<strong>手动屏蔽规则</strong>
          <span>{cosmeticRules.length} 处</span></div>}
      <Card><CardContent className="adblock-exceptions">
        {state?.cosmeticError?<p className="adblock-help" role="alert">{state.cosmeticError}</p>:
          !state?<p className="adblock-help">规则尚未读取。</p>:
          !cosmeticRules.length?<p className="adblock-empty">本站尚无手动屏蔽区域</p>:
          cosmeticRules.map(rule=>{
            const match=inspection[rule.selector];
            return <div className="adblock-rule" key={rule.selector}>
              <div className="adblock-copy"><strong>{rule.selector.startsWith('#')?
                '指定网页区域':rule.selector.includes('nth-of-type')?'页面结构区域':'广告样式区域'}</strong>
                <span className="adblock-muted adblock-selector" title={rule.selector}>{rule.selector}</span>
                <span className="adblock-muted">{match?
                  match.matches>0?'当前匹配 '+match.matches+' 处':'当前网页暂无匹配':
                  inspectionBusy?'正在检查网页…':'匹配状态未确认'}</span>
              </div>
              <div className="adblock-rule-actions adblock-rule-actions--icons" aria-label="此规则的操作">
                <IconButton className="adblock-rule-action" label={'定位网页元素：'+rule.selector}
                  title="定位" disabled={!canRestore||!match||match.matches===0}
                  onClick={()=>void operateCosmetic('adblock.cosmetic.locate',
                    {host,selector:rule.selector})}><ActionGlyph kind="locate"/></IconButton>
                <IconButton className="adblock-rule-action"
                  label={(match?.visible?'重新隐藏：':'临时显示：')+rule.selector}
                  title={match?.visible?'重新隐藏':'临时显示'}
                  disabled={!canEdit||!match||match.matches===0}
                  onClick={()=>void operateCosmetic('adblock.cosmetic.display',
                    {host,selector:rule.selector,visible:!match.visible})}>
                  <ActionGlyph kind={match?.visible?'hide':'show'}/></IconButton>
                <IconButton className="adblock-rule-action" label={'编辑屏蔽规则：'+rule.selector}
                  title="编辑" disabled={!canEdit||selectorDraftDirty}
                  onClick={event=>{
                    editTrigger.current=event.currentTarget;
                    setEditingSelector(rule.selector);setDraftSelector(rule.selector);setDraftHost(host);
                    setCheckedMatches(null);setAllowUnmatched(false);
                    if(editingSelector===rule.selector)selectorInput.current?.focus();
                  }}><ActionGlyph kind="edit"/></IconButton>
                <IconButton className="adblock-rule-action od-icon-button--danger"
                  label={'永久删除屏蔽规则：'+rule.selector} title="删除规则" disabled={!canRestore}
                  onClick={()=>void operateCosmetic('adblock.cosmetic.restore',
                    {host,selector:rule.selector})}><ActionGlyph kind="remove"/></IconButton>
              </div>
            </div>;
          })}
        <Button variant="secondary" disabled={!host||!ready||inspectionBusy}
          onClick={()=>void inspectRules()}>↻ 检查当前网页匹配</Button>
      </CardContent></Card>
      <p className="adblock-help">「临时显示」仅针对当前网页，刷新后继续屏蔽；「删除」永久移除本地规则。没有匹配的历史规则仍可删除。</p>
      <details className="adblock-advanced" open={editingSelector!==null?true:undefined}
        onKeyDown={event=>{
          if(event.key==='Escape'&&draftHost&&!busy){
            event.preventDefault();event.stopPropagation();cancelEditing();
          }
        }}>
        <summary>高级 · CSS 选择器</summary>
        <div className="adblock-advanced-body">
          <label htmlFor="adblock-selector-input">{editingSelector===null?'新增选择器':'修改现有选择器'}</label>
          <input ref={selectorInput} id="adblock-selector-input" className="adblock-selector-input"
            placeholder=".ad-banner 或 #sponsor" value={draftSelector} maxLength={320}
            readOnly={!canEditDraft} spellCheck={false} onChange={event=>{
              if(!canEditDraft)return;
              const value=event.target.value;
              setDraftHost(editingSelector!==null||value.trim()?host:null);
              setDraftSelector(value);setCheckedMatches(null);
            }}/>
          {draftHost&&draftHost!==host?<p className="adblock-help" role="status">{host?
            '草稿属于 '+draftHost+'。返回该网站后可继续编辑。':
            '正在确认当前网站，草稿已保留。'}</p>:null}
          <p className="adblock-muted">仅允许受约束的广告 class、稳定 ID 或 nth-of-type 路径；禁止任意 CSS 声明、通配符和根节点。</p>
          {draft&&!safeDraft?<p className="adblock-help" role="alert">选择器格式不受支持，请使用 #sponsor 或 .ad-banner 等安全规则。</p>:null}
          {draftChecked!==null?<p className="adblock-help" role="status">当前网页匹配 {draftChecked} 个元素{draftChecked===0?'；保存动态规则需明确勾选下方选项':draftChecked>15?'；匹配范围过大，请缩小选择器':''}</p>:null}
          <label className="adblock-dynamic">
            <input type="checkbox" checked={allowUnmatched} disabled={!canEditDraft}
              onChange={e=>setAllowUnmatched(e.target.checked)}/>
            即使当前页面匹配 0 个元素也保存（仅用于动态页面）
          </label>
          <div className="adblock-rule-actions">
            <Button variant="secondary" disabled={!canEditDraft||!safeDraft}
              onClick={()=>void operateCosmetic('adblock.cosmetic.check',
                {host,selector:draft})}>检查匹配 · 高亮</Button>
            <Button disabled={!canEditDraft||!safeDraft||draftChecked===null||draftChecked>15||
              draftChecked===0&&!allowUnmatched}
              onClick={saveAdvanced}>{editingSelector===null?'添加规则':'保存修改'}</Button>
            {draftHost?<Button variant="secondary" disabled={busy} onClick={cancelEditing}>取消编辑</Button>:null}
          </div>
        </div>
      </details>
    </>:view==='exceptions'?<>
      {sharedNavigation?<p className="adblock-page-count">{exceptions.length} 个网站例外</p>:
        <div className="adblock-page-head">{back}<strong>已停用的网站</strong><span>{exceptions.length}</span></div>}
      <Card><CardContent className="adblock-exceptions" ref={exceptionList}>
        {!state?<p className="adblock-help">例外状态未确认，恢复操作不可用。</p>:
          !exceptions.length?<p className="adblock-empty">暂无网站例外</p>:
          exceptions.map(host=><div className="adblock-exception" key={host}>
            <div className="adblock-copy"><strong>{host}</strong><span className="adblock-muted">此网站的广告过滤已停用</span></div>
            <Button aria-disabled={!canRestore} disabled={!busy&&!canRestore} data-adblock-restore
              onClick={event=>{
                if(!canRestore||locked.current)return;
                restoreFocus.current=document.activeElement===event.currentTarget?event.currentTarget:null;
                void operate('adblock.site.restore',{host});
              }}
              aria-label={'恢复 '+host+' 的广告过滤'}>恢复</Button>
          </div>)}
      </CardContent></Card>
    </>:<>
      {!sharedNavigation?<div className="adblock-page-head">{back}<strong>设置说明</strong></div>:null}
      <Card><CardContent className="adblock-card">
        <strong>过滤范围</strong><p className="adblock-help">使用内置规则过滤广告请求，并在支持的爱壹帆播放页拦截播放器中插。</p>
        <strong>网站例外</strong><p className="adblock-help">关闭本站过滤可加入例外；例外列表支持逐个恢复。</p>
        <strong>手动屏蔽</strong><p className="adblock-help">点击「选择网页元素」后，在网页上单击区域立即隐藏并保存到本地；下次访问仍然生效。误选可直接撤销，或在列表逐条恢复。</p>
        <Button variant="secondary" onClick={()=>setView('cosmetics')}>管理手动屏蔽规则</Button>
        <strong>网页异常</strong><p className="adblock-help">更改后请刷新网页；遇到异常可暂时关闭全局保护。</p>
        <Button variant="secondary" onClick={()=>setView('exceptions')}>管理网站例外</Button>
      </CardContent></Card>
    </>}
    <div className="adblock-footer"><IconButton ref={refreshButton}
      onClick={()=>void refresh()} label="重新读取 Chrome 广告过滤状态" title="刷新状态">
      <ActionGlyph kind="refresh"/></IconButton></div>
    {statusError?<p className="adblock-notice" data-error="true" role="alert">{statusError}</p>:null}
    {notice?<p className="adblock-notice" data-error={problem?'true':'false'} role={problem?'alert':'status'}>{notice}</p>:null}
  </div>;
}
export default App;
