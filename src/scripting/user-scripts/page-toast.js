// Shared DOM primitive for Page UI and fixed ISOLATED-world adapters. Keep this
// function self-contained: Chrome serializes it, never arbitrary caller source.
export function showPageToast({id='opendesk',title,message,variant='info',duration=2000,position='top',offset=16,dismissible=false,countdown=false,copyable=false}={},action='show'){
  const fail=()=>{throw Object.assign(new Error('Invalid page toast options'),{code:'E_UI_TOAST'});};
  if(typeof id!=='string'||!/^[A-Za-z0-9][\w.-]{0,79}$/.test(id)||!['show','dismiss'].includes(action))fail();
  const doc=globalThis.document,win=doc?.defaultView;
  const key='__opendeskPageToastV1';
  let state=doc?.[key];
  if(action==='dismiss'){
    if(state?.id===id)state.close();
    return {shown:false};
  }
  if(!doc?.documentElement?.isConnected||!win)
    throw Object.assign(new Error('Live Page document required'),{code:'E_UI_DOCUMENT'});
  const copyOptions=copyable&&typeof copyable==='object'&&!Array.isArray(copyable)?copyable:null;
  if(typeof message!=='string'||!message.trim()||message.length>240||
    (title!==undefined&&(typeof title!=='string'||!title.trim()||title.length>80))||
    !['info','success','warning','error'].includes(variant)||
    !Number.isInteger(offset)||offset<0||offset>128||
    !Number.isFinite(duration)||(duration!==0&&(duration<1000||duration>10000))||
    typeof dismissible!=='boolean'||typeof countdown!=='boolean'||(duration===0&&countdown)||
    (typeof copyable!=='boolean'&&(!copyOptions||typeof copyOptions.getText!=='function'||
      (copyOptions.isAvailable!==undefined&&typeof copyOptions.isAvailable!=='function')||
      (copyOptions.onConfirm!==undefined&&typeof copyOptions.onConfirm!=='function'))))fail();
  const edge=offset+'px';
  const positions={
    'top-left':[`${edge} auto auto ${edge}`,'none'],top:[`${edge} auto auto 50%`,'translateX(-50%)'],
    'top-right':[`${edge} ${edge} auto auto`,'none'],left:[`50% auto auto ${edge}`,'translateY(-50%)'],
    center:['50% auto auto 50%','translate(-50%, -50%)'],right:[`50% ${edge} auto auto`,'translateY(-50%)'],
    'bottom-left':[`auto auto ${edge} ${edge}`,'none'],bottom:[`auto auto ${edge} 50%`,'translateX(-50%)'],
    'bottom-right':[`auto ${edge} ${edge} auto`,'none']
  };
  if(typeof position!=='string'||!Object.hasOwn(positions,position))fail();
  const actionIcon=(pathData)=>{
    const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
    svg.setAttribute('class','action-icon');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',pathData);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');
    path.setAttribute('stroke-width','2');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
    svg.append(path);return svg;
  };
  if(state&&!state.host.isConnected){state.close();state=null;}
  if(!state){
    const host=doc.createElement('div');
    host.setAttribute('data-opendesk-page-toast','1');
    host.setAttribute('popover','manual');
    // The top layer keeps feedback visible above webpage fullscreen players.
    // Pointer transparency and no autofocus preserve player input and focus.
    // Page author selectors can reach the host, including !important resets.
    // Limit the defensive priority to our own host; never reset the website.
    for(const [property,value] of Object.entries({all:'initial',position:'fixed',display:'block',
      margin:'0',padding:'0',border:'0',background:'transparent',
      width:'max-content','max-width':'min(500px, calc(100vw - 32px))',height:'auto',overflow:'visible',
      'z-index':'2147483647','pointer-events':'none',direction:doc.dir==='rtl'?'rtl':'ltr',
      'unicode-bidi':'normal','writing-mode':'horizontal-tb',zoom:'1'}))host.style.setProperty(property,value,'important');
    const shadow=host.attachShadow({mode:'closed'}),style=doc.createElement('style');
    // Map the canonical OpenDesk semantic palette locally; never inject the
    // trusted workbench stylesheet or inherit website custom properties.
    style.textContent=':host::before,:host::after{content:none!important;display:none!important}'+
      ':host::backdrop{all:initial!important;background:transparent!important;pointer-events:none!important}'+
      '.toast{all:initial;--od-paper:#fff;--od-ink:#1b2c49;--od-sub:#5b6e86;--od-line:#e1e8f1;--od-positive:#117a5d;--od-warning:#80510d;--od-negative:#ae3d4b;--od-accent:var(--od-sub);'+
      'box-sizing:border-box;display:flex;gap:8px;align-items:center;max-width:480px;padding:12px 16px;border:1px solid var(--od-line);border-radius:12px;'+
      'background:var(--od-paper);color:var(--od-ink);box-shadow:0 4px 16px #0003;font:600 14px/1.5 system-ui,-apple-system,"PingFang SC",sans-serif;overflow-wrap:anywhere;pointer-events:none}'+
      '.message{all:initial;display:flex;gap:8px;align-items:center;min-width:0;font:inherit;color:inherit;direction:inherit;pointer-events:none}'+
      '.message>span,.countdown{all:initial;display:block;min-width:0;font:inherit;color:inherit;overflow-wrap:anywhere;direction:inherit;pointer-events:none}'+
      '.countdown{flex:none;font-variant-numeric:tabular-nums}'+
      '.close{all:initial;box-sizing:border-box;display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:8px;font:inherit;color:inherit;cursor:pointer;pointer-events:auto}'+
      '.close:hover{background:var(--od-line)}.close:focus-visible{outline:2px solid currentColor;outline-offset:2px}'+
      '@media(pointer:coarse){.close{width:44px;height:44px}}'+
      '.toast[data-copyable]{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:4px 6px;padding:8px 8px 8px 12px;max-width:340px;font-size:13px;font-weight:500;line-height:1.45}'+
      '.toast[data-copyable] .message{align-items:baseline;align-self:center;gap:6px}.toast[data-copyable] .message>span{white-space:pre-wrap}'+
      '.actions{display:flex;align-items:center;gap:2px}.actions .close{width:24px;height:24px;border-radius:5px;font-size:16px}'+
      '.action-icon{width:16px;height:16px}.actions button[aria-disabled=true]{opacity:.5}'+
      '@media(pointer:coarse){.actions .close{width:44px;height:44px}}'+
      '.copy-details{grid-column:1/-1;font-size:12px;min-width:0}.copy-details:empty{display:none}'+
      '.copy-details textarea{box-sizing:border-box;display:block;width:100%;margin-top:4px;padding:4px 6px;border:1px solid var(--od-line);'+
      'border-radius:5px;background:var(--od-paper);color:var(--od-ink);font:inherit;pointer-events:auto;resize:vertical}'+
      '.copy-confirm{all:initial;box-sizing:border-box;display:block;margin-top:4px;padding:4px 8px;min-height:28px;border:1px solid var(--od-line);border-radius:5px;font:inherit;color:inherit;cursor:pointer;pointer-events:auto}'+
      '.copy-confirm:focus-visible{outline:2px solid currentColor}@media(pointer:coarse){.copy-confirm{min-height:44px}}'+
      '.toast[data-variant=success]{--od-accent:var(--od-positive)}.toast[data-variant=warning]{--od-accent:var(--od-warning)}.toast[data-variant=error]{--od-accent:var(--od-negative)}'+
      '.message>.icon{flex:none;color:var(--od-accent)}.message>.toast-title,.message>.variant-label{display:none}'+
      '.toast[data-titled]{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;gap:4px 12px;'+
      'max-width:500px;padding:8px 12px 12px 14px;border-inline-start:4px solid var(--od-accent)}'+
      '.toast[data-titled][data-variant=warning]{--od-accent:var(--od-warning-edge,#a16513)}'+
      '.toast[data-titled] .message{display:grid;grid-area:1/1/3/-1;grid-template-columns:subgrid;grid-template-rows:subgrid;align-self:stretch;align-items:center;gap:inherit}'+
      '.toast[data-titled] .message>.icon{display:none}'+
      '.toast[data-titled] .variant-label{display:block;position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'+
      '.toast[data-titled] .toast-title{display:block;grid-area:1/1;font-size:15px;font-weight:650;line-height:1.4}'+
      '.toast[data-titled] .toast-text{grid-area:2/1/3/-1;color:var(--od-sub);font-size:14px;font-weight:400;line-height:1.55;white-space:pre-wrap}'+
      '.toast[data-titled] .actions{grid-area:1/2;gap:5px}'+
      '.toast[data-titled] .actions .close{width:28px;height:28px;border-radius:7px}'+
      '.toast[data-titled] .action-icon{width:18px;height:18px}'+
      '.toast[data-titled] .actions .close:hover{background:color-mix(in srgb,var(--od-line) 65%,transparent)}'+
      '.toast[data-titled] .actions .close:active{background:var(--od-line)}'+
      '@media(pointer:coarse){.toast[data-titled] .actions .close{width:44px;height:44px}}'+
      '@media(prefers-color-scheme:dark){.toast{--od-paper:#151c28;--od-ink:#e9eef7;--od-sub:#b3c1d3;--od-line:#374457;--od-positive:#a1f3cc;--od-warning:#ffd08a;--od-warning-edge:var(--od-warning);--od-negative:#ff9ea6}}';
    const frame=doc.createElement('div'),notice=doc.createElement('div'),icon=doc.createElement('span'),text=doc.createElement('span');
    const heading=doc.createElement('span'),variantLabel=doc.createElement('span');
    const countdown=doc.createElement('span'),closeButton=doc.createElement('button');
    frame.className='toast';notice.className='message';icon.className='icon';icon.setAttribute('aria-hidden','true');
    heading.className='toast-title';variantLabel.className='variant-label';text.className='toast-text';
    countdown.className='countdown';countdown.setAttribute('aria-hidden','true');
    closeButton.className='close';closeButton.setAttribute('type','button');
    closeButton.setAttribute('aria-label','关闭提示');closeButton.setAttribute('title','关闭提示');
    closeButton.append(actionIcon('M6 6l12 12M18 6L6 18'));
    notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');notice.setAttribute('aria-atomic','true');
    notice.append(icon,variantLabel,heading,text);frame.append(notice);shadow.append(style,frame);
    state={host,frame,notice,icon,variantLabel,heading,text,countdown,closeButton,id,timer:null,countdownTimer:null,revision:null};
    const place=()=>{
      const fullscreen=doc.fullscreenElement;
      const parent=fullscreen&&!['VIDEO','AUDIO','IFRAME','IMG','CANVAS'].includes(fullscreen.tagName)?fullscreen:doc.body||doc.documentElement;
      if(host.parentNode!==parent)parent.appendChild(host);
      try{if(host.hidePopover)host.hidePopover();host.showPopover?.();}catch{/* Fixed-position fallback. */}
    };
    state.close=()=>{
      const returnFocus=doc.activeElement===host?state.returnFocus:null;
      state.revision=null;
      state.clearCopy?.();
      win.clearTimeout(state.timer);win.clearTimeout(state.countdownTimer);host.remove();
      closeButton.removeEventListener('click',state.close);
      doc.removeEventListener('fullscreenchange',place);win.removeEventListener('pagehide',state.close);
      if(doc[key]===state)delete doc[key];
      if(returnFocus?.isConnected)returnFocus.focus?.({preventScroll:true});
    };
    state.place=place;doc[key]=state;
    closeButton.addEventListener('click',state.close);
    frame.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!event.isComposing&&state.actions?.isConnected){
        event.preventDefault();event.stopPropagation();state.close();
      }
    });
    doc.addEventListener('fullscreenchange',place);win.addEventListener('pagehide',state.close);
  }
  state.id=id;
  if(doc.activeElement!==state.host)state.returnFocus=doc.activeElement?.shadowRoot?.activeElement??doc.activeElement;
  const revision={};state.revision=revision;
  const isCurrent=()=>doc[key]===state&&state.revision===revision;
  state.host.style.setProperty('inset',positions[position][0],'important');
  state.host.style.setProperty('transform',positions[position][1],'important');
  state.frame.setAttribute('data-variant',variant);
  state.icon.textContent={info:'ℹ',success:'✓',warning:'⚠',error:'!'}[variant];
  state.variantLabel.textContent=title?{info:'提示：',success:'成功：',warning:'警告：',error:'错误：'}[variant]:'';
  state.heading.textContent=title??'';
  state.text.textContent=message;
  state.clearCopy?.();state.clearCopy=null;
  state.countdown.remove();state.closeButton.remove();state.actions?.remove();state.copyDetails?.remove();
  state.actions=null;state.copyDetails=null;
  state.frame.removeAttribute('data-copyable');
  if(title)state.frame.setAttribute('data-titled','');else state.frame.removeAttribute('data-titled');
  const startTimer=()=>{
    win.clearTimeout(state.timer);win.clearTimeout(state.countdownTimer);
    state.timer=null;state.countdownTimer=null;
    if(duration>0)state.timer=win.setTimeout(()=>{if(isCurrent())state.close();},duration);
    if(!countdown)return;
    const deadline=win.performance.now()+duration;
    const tick=()=>{
      if(!isCurrent())return;
      const remaining=Math.max(0,deadline-win.performance.now());
      if(remaining===0){state.close();return;}
      state.countdown.textContent=Math.ceil(remaining/1000)+'s';
      state.countdownTimer=win.setTimeout(tick,remaining%1000||1000);
    };
    tick();
  };
  const closable=dismissible||duration===0;
  if(copyable||(title&&(countdown||closable))){
    state.actions=doc.createElement('div');state.actions.className='actions';state.frame.append(state.actions);
  }
  const controls=state.actions??state.frame;
  if(copyable){
    const copy=doc.createElement('button');
    const details=state.copyDetails=doc.createElement('div'),receipt=doc.createElement('span');
    const getText=copyOptions?.getText??(()=>title?title+'\n'+message:message);
    const available=()=>{
      try{return isCurrent()&&(copyOptions?.isAvailable?.()??true);}catch{return false;}
    };
    details.className='copy-details';
    receipt.setAttribute('role','status');
    copy.className='close copy';copy.setAttribute('type','button');
    const copyLabel=copyOptions?'复制原文':'复制提示内容';
    copy.setAttribute('aria-label',copyLabel);copy.setAttribute('title',copyLabel);
    copy.append(actionIcon('M8 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z'));
    controls.append(copy);
    state.frame.setAttribute('data-copyable','');state.frame.append(details);
    let manual,confirm;
    state.clearCopy=()=>{if(manual)manual.value='';};
    copy.addEventListener('click',async event=>{
      if(!event.isTrusted||!available()||copy.getAttribute('aria-disabled')==='true')return;
      let copyText;
      try{copyText=getText();}catch{return;}
      if(typeof copyText!=='string'||!copyText.length)return;
      copy.setAttribute('aria-disabled','true');
      let copied=false;
      try{await win.navigator.clipboard.writeText(copyText);copied=true;}catch{/* Keep the text available for manual copy. */}
      if(!available())return;
      copy.removeAttribute('aria-disabled');
      if(!receipt.isConnected)details.append(receipt);
      if(copyOptions?.onConfirm&&!confirm){
        confirm=doc.createElement('button');confirm.className='copy-confirm';
        confirm.setAttribute('type','button');confirm.textContent='已核对';
        confirm.addEventListener('click',event=>{
          if(!event.isTrusted||!confirm.isConnected||!available())return;
          confirm.remove();copyOptions.onConfirm();
        });
        details.append(confirm);
      }
      if(copied){
        if(manual){manual.value='';manual.remove();manual=null;}
        receipt.textContent='已复制';
        if(copyOptions)startTimer();
        return;
      }
      if(!manual){
        manual=doc.createElement('textarea');manual.readOnly=true;
        manual.setAttribute('aria-label',copyOptions?'原文，请手动复制':'提示全文，请手动复制');
        if(confirm)details.insertBefore(manual,confirm);else details.append(manual);
      }
      manual.value=copyText;receipt.textContent='剪贴板不可用，请手动复制';
      startTimer();
      if(copy.getRootNode().activeElement===copy){manual.focus();manual.select();}
    });
  }
  if(countdown)controls.append(state.countdown);
  if(closable)controls.append(state.closeButton);
  state.place();
  startTimer();
  return {shown:true};
}
