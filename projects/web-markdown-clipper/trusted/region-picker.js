// One-shot, user-initiated DOM region picker. Runs only in the trusted page
// content-script world; never exposes a DOM node to the sidebar tool sandbox.
export const REGION_PICK_TIMEOUT_MS=90000;
const BLOCKED='input,textarea,select,option,button,[role="button"],[role="textbox"],[contenteditable]:not([contenteditable="false"]),nav,aside,header,footer,form,dialog,[inert],[aria-hidden="true"],[role="navigation"],[role="banner"],[role="toolbar"]';
const INTERACTIVE='a[href],area[href],input,textarea,select,option,button,label,summary,[draggable="true"],[role="button"],[role="link"],[role="textbox"],[role="checkbox"],[role="radio"],[role="switch"],[role="slider"],[role="spinbutton"],[role="combobox"],[role="option"],[role="tab"],[role^="menuitem"],[contenteditable]:not([contenteditable="false"]),audio[controls],video[controls]';
const APPEND_WIDTH=82;
const COMPACT_APPEND_WIDTH=32;
const BODY_CLICK_WIDTH=28;
const BORDER_WIDTH=2;
const KEYBOARD_REGIONS='h1,h2,h3,h4,h5,h6,p,li,pre,blockquote,td,th,figcaption,img,[role="heading"],[role="paragraph"]';
const STREAMING='[aria-busy="true"],[data-streaming="true"],[data-state="streaming"]';
// Virtualized ChatGPT turns may be divs with a turn key and no article or message ID.
const TURN='article,[role="article"],[data-message-id],[data-turn-id],[data-turn-key],[data-message-author-role]';
const semantic=el=>Boolean(el.matches?.(TURN));
function topLevelTurns(container){
  const descendants=[...container.querySelectorAll?.(TURN)||[]];
  // A single message can have both an <article> and nested data markers.
  // Count only outermost descendants to avoid incorrectly treating one reply
  // as multiple conversation turns.
  return descendants.filter(el=>{
    for(let parent=el.parentElement;parent&&parent!==container;parent=parent.parentElement){
      if(semantic(parent))return false;
    }
    return true;
  }).length;
}
const chars=el=>String(el.textContent||'').trim().length;

export function regionCandidates(start,doc,win){
  if(!start||start.nodeType!==1||start.getRootNode()!==doc||
    start.closest?.(BLOCKED)||start.closest?.('[data-opendesk-clip-root]'))return [];
  const result=[];
  // A code fence is atomic; don't pick syntax-highlighted tokens inside it.
  let node=start.closest?.('pre')||start;
  while(node&&node!==doc.body&&node!==doc.documentElement&&result.length<32){
    if(node.nodeType!==1||node.matches?.(BLOCKED))break;
    const rect=node.getBoundingClientRect?.();
    if(!rect||rect.width<=0||rect.height<=0){node=node.parentElement;continue;}
    const length=chars(node);
    if((length>0||node.matches?.('img'))&&length<=2000000){
      // A conversation wrapper with multiple turns is never a default region.
      const turns=topLevelTurns(node);
      const ownTurn=semantic(node);
      const multipleTurns=turns>1||(!ownTurn&&turns>0&&node.matches?.('main,[role="main"]'));
      // Never use the full application shell as a region, even on a single-
      // message page; content is picked from children instead.
      const shell=node.matches?.('main,[role="main"]')&&
        (node.querySelector?.('nav,aside,form,[role="navigation"],[role="textbox"]')||length>80000);
      const editable=node.querySelector?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]');
      // Stop before conversation/app wrappers or editors. Keep the real hit
      // first; short inline text and headings are valid regions too.
      if(multipleTurns||shell||editable)break;
      const style=win.getComputedStyle?.(node);
      if(!node.hidden&&style?.visibility!=='hidden'&&style?.display!=='none')result.push(node);
    }
    node=node.parentElement;
  }
  return result;
}

export function preferredRegionIndex(candidates){
  return 0; // DOM hit first; parents are opt-in with ArrowUp.
}

function visibleRegion(node,win){
  const r=node.getBoundingClientRect();
  let left=Math.max(0,r.left),top=Math.max(0,r.top);
  let right=Math.min(win.innerWidth,r.right),bottom=Math.min(win.innerHeight,r.bottom);
  for(let parent=node.parentElement;parent&&parent!==node.ownerDocument?.body&&parent!==node.ownerDocument?.documentElement;parent=parent.parentElement){
    const style=win.getComputedStyle?.(parent);
    const clipX=style?.overflowX&&style.overflowX!=='visible';
    const clipY=style?.overflowY&&style.overflowY!=='visible';
    if(!clipX&&!clipY)continue;
    const bounds=parent.getBoundingClientRect();
    const x=bounds.left+parent.clientLeft,y=bounds.top+parent.clientTop;
    if(clipX){left=Math.max(left,x);right=Math.min(right,x+parent.clientWidth);}
    if(clipY){top=Math.max(top,y);bottom=Math.min(bottom,y+parent.clientHeight);}
  }
  return {left,top,width:right-left,height:bottom-top};
}

export function beginRegionPick({doc=globalThis.document,win=globalThis.window,extract,validate,timeoutMs=REGION_PICK_TIMEOUT_MS}={}){
  if(!doc?.documentElement||!doc.body||typeof extract!=='function')
    throw new Error('当前网页不能进行区域点选');
  const startUrl=win.location?.href;
  let finished=false,timer=null,monitor=null,candidates=[],index=0,lastTarget=null,point=null,manualLevel=false;
  let resolvePromise,rejectPromise;
  const promise=new Promise((resolve,reject)=>{resolvePromise=resolve;rejectPromise=reject;});
  const overlay=doc.createElement('div');
  overlay.setAttribute('data-opendesk-clip-root','');
  overlay.style.cssText='all:initial!important;position:fixed!important;inset:auto!important;display:none!important;z-index:2147483647!important;pointer-events:none!important;border:2px solid #2563eb!important;background:rgba(37,99,235,.07)!important;box-sizing:border-box!important;border-radius:6px!important;';
  const shadow=overlay.attachShadow({mode:'closed'});
  if(typeof win.CSSStyleSheet?.prototype.replaceSync==='function'){
    // A constructed sheet keeps the interactive states inside the picker on strict-CSP pages.
    const sheet=new win.CSSStyleSheet();
    sheet.replaceSync(
      'button:hover,button:focus-visible{background:rgb(18 107 158 / 96%) !important;-webkit-text-stroke:0 !important}'+
      'button:focus-visible{outline:2px solid white !important}'+
      'button:active{background:#095581 !important}');
    shadow.adoptedStyleSheets=[sheet];
  }
  const appendButton=doc.createElement('button');
  appendButton.type='button';
  appendButton.setAttribute('aria-label','追加');
  appendButton.title='追加';
  appendButton.style.cssText=`
    all:initial;direction:ltr;position:absolute;inset:0 auto 0 0;width:82px;height:100%;
    box-sizing:border-box;display:none;align-items:center;justify-content:flex-end;
    gap:.28em;padding-inline-end:7px;white-space:nowrap;overflow:hidden;
    pointer-events:auto;cursor:pointer;user-select:none;background:rgb(3 105 161 / 20%);
    color:white;font:600 14px/1 system-ui,sans-serif;paint-order:stroke fill;
    -webkit-text-stroke:2.5px #082f49;outline:revert;outline-offset:-3px;
  `;
  const icon=doc.createElement('span');
  icon.textContent='＋';
  icon.setAttribute('aria-hidden','true');
  const label=doc.createElement('span');
  label.textContent='追加';
  appendButton.append(icon,label);
  const feedback=doc.createElement('span');
  feedback.setAttribute('role','status');
  feedback.style.cssText='all:initial;position:fixed;top:12px;left:50%;transform:translateX(-50%);'+
    'max-width:calc(100vw - 32px);box-sizing:border-box;'+
    'background:#172b49;color:white;font:500 14px/1.4 system-ui,sans-serif;pointer-events:none;border-radius:6px';
  const keyboardStatus=doc.createElement('span');
  keyboardStatus.setAttribute('aria-live','polite');
  keyboardStatus.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
  shadow.append(appendButton,feedback,keyboardStatus);
  doc.documentElement.append(overlay);
  let domDirty=false,pointerFrame=null,bandBounds=null,passThrough=false;
  const pointerInsideBand=()=>point&&bandBounds&&point[0]>=bandBounds.left&&point[0]<bandBounds.right&&
    point[1]>=bandBounds.top&&point[1]<bandBounds.bottom;
  function schedulePointerCheck(){
    if(pointerFrame!==null||!win.requestAnimationFrame)return;
    pointerFrame=win.requestAnimationFrame(()=>{
      pointerFrame=null;
      if(!currentDocument()||!point)return;
      syncPointer();
      // A compositor animation can move a page control under a stationary
      // cursor without any DOM mutation or scroll event.
      if(pointerInsideBand())schedulePointerCheck();
    });
  }
  const observer=typeof win.MutationObserver==='function'?new win.MutationObserver(records=>{
    if(point&&records.some(record=>!overlay.contains(record.target))){
      domDirty=true;
      schedulePointerCheck();
    }
  }):null;
  const listeners=[];
  const listen=(target,name,fn)=>{target.addEventListener(name,fn,true);listeners.push([target,name,fn]);};
  const cleanup=()=>{
    if(timer!==null)win.clearTimeout(timer);
    if(monitor!==null)win.clearInterval(monitor);
    if(pointerFrame!==null)win.cancelAnimationFrame(pointerFrame);
    observer?.disconnect();
    for(const [target,name,fn] of listeners)target.removeEventListener(name,fn,true);
    overlay.remove();candidates=[];lastTarget=null;point=null;
  };
  const settle=(error,result)=>{
    if(finished)return;
    finished=true;cleanup();
    if(error)rejectPromise(error instanceof Error?error:new Error(String(error)));
    else resolvePromise(result);
  };
  const cancel=(message='已取消区域点选')=>settle(new Error(message));
  const currentDocument=()=>{
    if(finished)return false;
    if(win.location?.href!==startUrl||doc.visibilityState==='hidden'){
      cancel('网页已变化或离开，区域点选取消');return false;
    }
    return true;
  };
  const fit=()=>{
    const enoughWidth=node=>{
      const {width,height}=visibleRegion(node,win);
      return width>=APPEND_WIDTH&&height>0;
    };
    if(manualLevel||!candidates[index]||enoughWidth(candidates[index]))return;
    const parent=candidates.findIndex((node,i)=>i>index&&enoughWidth(node));
    if(parent>=0)index=parent;
  };
  const highlight=()=>{
    const node=candidates[index];
    const box=node?.isConnected?visibleRegion(node,win):null;
    bandBounds=null;
    if(!box||box.width<=0||box.height<=0){overlay.style.setProperty('display','none','important');return false;}
    const {left,top,width,height}=box,canAppend=width>=APPEND_WIDTH;
    const compact=width<APPEND_WIDTH+BODY_CLICK_WIDTH;
    const bandWidth=compact?COMPACT_APPEND_WIDTH:APPEND_WIDTH;
    const blockBorder=Math.min(BORDER_WIDTH,Math.floor(height/4));
    const inlineBorder=BORDER_WIDTH;
    overlay.style.setProperty('display','block','important');
    overlay.style.setProperty('left',left+'px','important');
    overlay.style.setProperty('top',top+'px','important');
    overlay.style.setProperty('width',width+'px','important');
    overlay.style.setProperty('height',height+'px','important');
    overlay.style.setProperty('border-width',blockBorder+'px '+inlineBorder+'px','important');
    appendButton.style.setProperty('display',canAppend?'flex':'none');
    appendButton.style.setProperty('width',bandWidth+'px');
    appendButton.style.setProperty('justify-content',compact?'center':'flex-end');
    appendButton.style.setProperty('padding-inline-end',compact?'0':'7px');
    label.style.setProperty('display',compact?'none':'inline');
    const buttonHeight=height-2*blockBorder;
    appendButton.style.setProperty('font-size',Math.min(14,buttonHeight*.85)+'px');
    // Keep the label above the middle of taller regions without shrinking the hit area.
    appendButton.style.setProperty('padding-block-end',Math.min(24,Math.max(0,buttonHeight-20))+'px');
    if(canAppend){
      bandBounds={left:left+inlineBorder,right:left+inlineBorder+bandWidth,top:top+blockBorder,bottom:top+height-blockBorder};
      syncPointer();
      if(pointerInsideBand())schedulePointerCheck();
    }
    return canAppend;
  };
  const update=target=>{
    if(target!==lastTarget||!candidates[index]?.isConnected){
      lastTarget=target;
      candidates=regionCandidates(target,doc,win);
      index=preferredRegionIndex(candidates);manualLevel=false;
    }
    fit();highlight();
  };
  const refreshCandidates=target=>{
    const previous=candidates[index];
    lastTarget=target;
    candidates=regionCandidates(target,doc,win);
    const liveIndex=candidates.indexOf(previous);
    index=liveIndex<0?preferredRegionIndex(candidates):liveIndex;
    if(liveIndex<0)manualLevel=false;
    fit();
    const canAppend=highlight();
    return {same:candidates[index]===previous&&liveIndex>=0,canAppend};
  };
  const path=event=>event.composedPath?.()||[event.target];
  const isInteractive=nodes=>nodes.some(node=>node?.matches?.(INTERACTIVE));
  const announceRegion=()=>{
    const node=candidates[index];
    const name=(node?.getAttribute('alt')||node?.textContent||'').trim().slice(0,120);
    keyboardStatus.textContent='当前区域：'+(name||'图片');
  };
  const stepRegion=direction=>{
    const content=doc.body.querySelector('main,[role="main"]')||doc.body;
    const blocks=[...doc.body.querySelectorAll(KEYBOARD_REGIONS+',div,span')].filter(node=>
      node.matches(KEYBOARD_REGIONS)||(content.contains(node)&&node.childElementCount===0&&
        !node.hasAttribute('tabindex')&&!node.closest(KEYBOARD_REGIONS)&&chars(node)>0));
    const current=blocks.indexOf(lastTarget);
    const start=current>=0?current+direction:direction>0?0:blocks.length-1;
    for(let next=start;next>=0&&next<blocks.length;next+=direction){
      const node=blocks[next];
      if(node.closest(INTERACTIVE))continue;
      const {width,height}=visibleRegion(node,win);
      if(width<=0||height<=0)continue;
      const nextCandidates=regionCandidates(node,doc,win);
      if(nextCandidates[0]!==node)continue;
      lastTarget=node;candidates=nextCandidates;index=0;manualLevel=true;point=null;
      syncPointer();highlight();announceRegion();return true;
    }
    return false;
  };
  const pageTargetAtPoint=(coordinates=point)=>{
    const target=doc.elementFromPoint(...coordinates);
    if(target!==overlay)return target;
    return doc.elementsFromPoint(...coordinates).find(node=>node!==overlay)||null;
  };
  function syncPointer(target=point&&pageTargetAtPoint(),interactive=false,coordinates=point){
    if(coordinates){
      let node=target;
      while(node){
        if(node.closest?.(INTERACTIVE)){interactive=true;break;}
        const inner=node.shadowRoot?.elementFromPoint?.(...coordinates);
        node=inner&&inner!==node?inner:null;
      }
    }
    if(interactive!==passThrough){
      passThrough=interactive;
      appendButton.style.setProperty('pointer-events',interactive?'none':'auto');
    }
    return interactive;
  }
  const onMove=event=>{
    const nodes=path(event);
    if(event.isTrusted===false||!currentDocument())return;
    if(event.buttons)return; // Preserve native drag and text selection.
    if(Number.isFinite(event.clientX)&&Number.isFinite(event.clientY))point=[event.clientX,event.clientY];
    if(pointerInsideBand())schedulePointerCheck();
    // Let real page controls beneath the strip receive pointer and focus events.
    const onOverlay=nodes.includes(overlay);
    const underlying=onOverlay&&point?pageTargetAtPoint():null;
    const pageControl=syncPointer(onOverlay?underlying:nodes[0],!onOverlay&&isInteractive(nodes));
    if(onOverlay&&!pageControl&&(!underlying||candidates[index]?.contains(underlying)))return;
    update(onOverlay?underlying:nodes[0]);
  };
  const consume=event=>{event.preventDefault();event.stopImmediatePropagation();};
  const commit=(target,append=false,keyboardShortcut=false)=>{
    const {same,canAppend}=refreshCandidates(target);
    if(!same||(append&&!canAppend&&!keyboardShortcut))return;
    const node=candidates[index];
    if(!node?.isConnected)return;
    const streaming=Boolean(node.closest?.(STREAMING)||node.querySelector?.(STREAMING));
    // Convert synchronously while the chosen DOM still represents this click.
    try{
      const reason=validate?.(node);
      if(reason){feedback.style.setProperty('padding','7px 11px');feedback.textContent=reason;return;}
      settle(null,{markdown:extract(node,append),streaming,loadedOnly:true,append});
    }
    catch(error){settle(error);}
  };
  const onAppendClick=event=>{
    if(event.isTrusted===false||event.button!==0||!path(event).includes(appendButton))return;
    consume(event);
    if(!currentDocument())return;
    const coordinates=event.detail>0?[event.clientX,event.clientY]:point;
    const target=coordinates?pageTargetAtPoint(coordinates):lastTarget;
    if(coordinates&&(!candidates[index]?.contains(target)||syncPointer(target,false,coordinates))){
      refreshCandidates(target);return;
    }
    if(event.detail>0){
      if(!highlight())return;
      const r=appendButton.getBoundingClientRect();
      if(coordinates[0]<r.left||coordinates[0]>=r.right||coordinates[1]<r.top||coordinates[1]>=r.bottom)return;
    }
    commit(target,true);
  };
  const onClick=event=>{
    if(event.isTrusted===false||event.button!==0)return;
    const nodes=path(event);
    if(nodes.includes(overlay)||!currentDocument()||isInteractive(nodes)||win.getSelection?.()?.isCollapsed===false)return;
    if(nodes[0]!==lastTarget)update(nodes[0]);
    commit(nodes[0]);
  };
  const onKey=event=>{
    if(event.isTrusted===false||!currentDocument())return;
    if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||
      (event.shiftKey&&event.key!=='Enter'))return;
    const nodes=path(event);
    const onOverlay=nodes.includes(overlay);
    const interactive=onOverlay||isInteractive(nodes)||nodes.some(node=>node?.hasAttribute?.('tabindex')&&node.tabIndex>=0);
    if(event.key==='Escape'){
      if(!interactive||onOverlay)consume(event);
      cancel();return;
    }
    // The button and the website's own focused controls keep native keyboard activation.
    if(interactive)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      if(stepRegion(event.key==='ArrowLeft'?-1:1))consume(event);
      return;
    }
    if((event.key==='Enter'||event.key===' ')&&candidates[index]){
      consume(event);
      commit(point?pageTargetAtPoint():lastTarget,event.shiftKey===true,true);
      return;
    }
    if((event.key==='ArrowUp'||event.key==='ArrowDown')&&candidates.length){
      consume(event);
      index=Math.max(0,Math.min(candidates.length-1,index+(event.key==='ArrowUp'?1:-1)));
      manualLevel=true;highlight();announceRegion();
    }
  };
  const onViewportChange=()=>{
    if(!currentDocument())return;
    if(point)update(pageTargetAtPoint());else{fit();highlight();}
  };
  const onHide=()=>cancel('网页已离开，区域点选取消');
  listen(shadow,'click',onAppendClick);
  listen(doc,'click',onClick);
  listen(doc,'pointermove',onMove);
  listen(doc,'keydown',onKey);
  listen(win,'scroll',onViewportChange);
  listen(win,'resize',onViewportChange);
  listen(win,'pagehide',onHide);
  listen(win,'popstate',currentDocument);
  listen(win,'hashchange',currentDocument);
  listen(doc,'visibilitychange',currentDocument);
  // Reuse the route heartbeat to coalesce streamed DOM changes.
  observer?.observe(doc,{subtree:true,childList:true,attributes:true,characterData:true});
  monitor=win.setInterval(()=>{
    if(!currentDocument()||!domDirty||!point)return;
    domDirty=false;
    refreshCandidates(pageTargetAtPoint());
  },250);
  timer=win.setTimeout(()=>cancel('区域点选超时，请重新开始'),timeoutMs);
  return Object.freeze({promise,cancel});
}
