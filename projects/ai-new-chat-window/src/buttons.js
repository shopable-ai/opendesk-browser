import {chatGPTProjectDestination,newChatDestination,projectDestination,providerFor,requestNewChat} from './destinations.js';

const OWN='data-opendesk-new-chat-window';
const NAV='nav,aside,[role="navigation"]';
const CLICKABLE='a[href],button,[role="button"]';
const PROJECT_LINK='a[href*="/g/g-p-"],a[href*="/project/"]';
const CHATGPT_CONTAINER='[data-sidebar-project-container-id]';
const CHATGPT_ID='data-sidebar-project-container-id';
const CHATGPT_ROW='[data-app-action-sidebar-project-row]';
const CHATGPT_ROW_ID='data-app-action-sidebar-project-id';
const CHATGPT_COLLAPSED='data-app-action-sidebar-project-collapsed';
const CHATGPT_MENU='button[aria-haspopup="menu"],[role="button"][aria-haspopup="menu"]';
const PROJECT_SECTION_HEADER='div:has(> div > h2 > button[data-app-action-sidebar-section-toggle])';
const PROJECT_SECTION_ACTIONS='div:has(> div > button[data-app-action-sidebar-project-create])';
const TITLE_TOGGLE='button[aria-expanded]:not([aria-haspopup]),[role="button"][aria-expanded]:not([aria-haspopup]),a[href][aria-expanded]:not([aria-haspopup])';
const STYLE=`:host{all:initial;display:inline-flex;align-items:center;flex:none;margin-inline:4px;vertical-align:middle}
button{appearance:none;box-sizing:border-box;width:28px;height:28px;display:grid;place-items:center;
  border:1px solid #cbd5e1;border-radius:8px;background:transparent;color:#657389;
  cursor:pointer;transition:background .12s ease,color .12s ease}
button:hover{background:rgba(127,140,160,.15);color:inherit}
button:focus-visible{outline:2px solid #528cff;outline-offset:2px}
svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;
  stroke-linecap:round;stroke-linejoin:round}`;
const CHATGPT_STYLE=`:host{color:inherit;margin-inline:2px}
button{width:26px;height:26px;border:0;color:inherit}`;
// Keep the native control in its original DOM position. Its sibling reserves
// a separate hit area even when the sidebar stacks full-width buttons.
const TOP_HOST='span['+OWN+'="ordinary"]';
const CHATGPT_LAYOUT=`
:is(${NAV}) :is(${CLICKABLE}):has(+ ${TOP_HOST}) {
  anchor-name:--opendesk-new-chat;
  width:100%;
  max-width:calc(100% - 34px);
  flex-grow:0;
}
:is(${NAV}) ${TOP_HOST} {
  position:absolute;
  position-anchor:--opendesk-new-chat;
  left:anchor(right);
  top:anchor(center);
  transform:translateY(-50%);
  margin-inline:4px;
}
/* Keep the site-owned + button in the header when its action group collapses. */
nav ${PROJECT_SECTION_HEADER} ${PROJECT_SECTION_ACTIONS} {
  width:max-content !important;
  opacity:1 !important;
  pointer-events:auto !important;
}
nav ${PROJECT_SECTION_HEADER}:not(:hover,:focus-within) ${PROJECT_SECTION_ACTIONS} > button[aria-haspopup="menu"]:not([aria-expanded="true"]) {
  display:none;
}`;
const GEMINI_LAYOUT=`
:is(${NAV}) :is(${CLICKABLE}):has(+ ${TOP_HOST}) {
  anchor-name:--opendesk-gemini-new-chat;
  width:100%;
  max-width:calc(100% - 36px);
  min-width:0;
  white-space:nowrap;
}
:is(${NAV}) ${TOP_HOST} {
  position:absolute;
  position-anchor:--opendesk-gemini-new-chat;
  inset-inline-start:anchor(end);
  top:anchor(center);
  transform:translateY(-50%);
  margin-inline:4px;
}`;
const GEMINI_APP_LINK='mat-nav-list[role="navigation"] gem-nav-list-item > a[href]';
const GEMINI_NEW_CHAT_LABEL=/^(?:创建新对话|发起新对话|チャットを新規作成)$/;
const PATH='M13 4h7v7M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5';
const LABEL=/^(?:(?:new|create(?: a)?(?: new)?|start(?: a)?(?: new)?)\s+(?:chat|conversation)(?:\s+in\s+(?:this\s+)?project)?|新建(?:对话|聊天)|新(?:对话|聊天)|在(?:此|该)?项目(?:中|内)?新建(?:对话|聊天)|开启新对话|建立新对话|nouvelle discussion)$/i;
const PROJECT_NEW=/^(?:project[-_ ]?new[-_ ]?chat|new[-_ ]?chat[-_ ]?project|create[-_ ]?project[-_ ]?chat)$/i;

function inNavigation(node){return Boolean(node.closest(NAV));}
function isNativeNewChat(node){
  if(!node?.matches?.(CLICKABLE)||node.closest(`[${OWN}]`))return false;
  const attrs=['aria-label','title','data-testid','data-test-id'];
  if(attrs.some(name=>LABEL.test((node.getAttribute(name)||'').trim())))return true;
  if(['create-new-chat-button','new-chat-button','new-chat-link'].includes(node.getAttribute('data-testid')))return true;
  const text=(node.textContent||'').trim();
  return text.length<=32&&LABEL.test(text);
}

function findGeminiNewChat(doc,navRoots,destination){
  // Gemini's native /app link is the sidebar action across UI languages.
  const links=[...doc.querySelectorAll(GEMINI_APP_LINK)].filter(node=>
    node.href===destination.url&&node.getClientRects().length);
  if(links.length)return links.length===1?links[0]:null;
  const controls=new Set(navRoots.flatMap(root=>[...root.querySelectorAll(CLICKABLE)]));
  const matches=[...controls].filter(node=>node.getClientRects().length&&
    (isNativeNewChat(node)||[node.getAttribute('aria-label'),node.textContent]
      .some(label=>GEMINI_NEW_CHAT_LABEL.test(label?.trim()))));
  return matches.length===1?matches[0]:null;
}

function isProjectNewChat(node){
  if(isNativeNewChat(node))return true;
  if(!node?.matches?.('button,[role="button"]')||node.closest(`[${OWN}]`))return false;
  const testId=(node.getAttribute('data-testid')||'').trim();
  if(PROJECT_NEW.test(testId))return true;
  // Some site versions render a symbol-only + beside each project title.
  // This is admitted only inside exactly one verified project row.
  return ['+','＋'].includes((node.textContent||'').trim());
}
function findProjectLinks(navRoots,pageHref){
  const links=[],seen=new Set();
  for(const root of navRoots)for(const link of root.querySelectorAll(PROJECT_LINK)){
    if(seen.has(link)||!inNavigation(link)||link.closest(`[${OWN}]`))continue;
    seen.add(link);
    const destination=projectDestination(link.getAttribute('href'),pageHref);
    if(destination)links.push({link,destination});
    if(links.length>=80)return links;
  }
  return links;
}
function nativeProjectAction(link,pageHref){
  // Legacy providers: wait for the actual native action.
  for(let row=link.parentElement,depth=0;row&&depth<6;row=row.parentElement,depth++){
    if(row.matches(NAV))break;
    const identities=new Set([...row.querySelectorAll(PROJECT_LINK)]
      .map(node=>projectDestination(node.getAttribute('href'),pageHref)?.url).filter(Boolean));
    if(identities.size!==1)break;
    const matches=[...row.querySelectorAll(CLICKABLE)].filter(node=>
      node!==link&&!link.contains(node)&&isProjectNewChat(node));
    if(matches.length===1)return {target:matches[0],row};
    if(matches.length>1)return null; // Ambiguous native action: fail closed.
  }
  return null;
}
function isProjectRowAction(node,pageHref){
  for(let row=node.parentElement,depth=0;row&&depth<6;row=row.parentElement,depth++){
    if(row.matches(NAV))break;
    if([...row.querySelectorAll(PROJECT_LINK)].some(link=>
      Boolean(projectDestination(link.getAttribute('href'),pageHref))))return true;
  }
  return false;
}

// Legacy project containers can wrap their history; only a bounded title row is eligible.
function chatGPTTitleEvidence(row,pageHref){
  if(!row?.isConnected||row.closest(CLICKABLE)||row.matches(NAV)||
     row.querySelector(`${CHATGPT_CONTAINER},a[href*="/c/"],ul,ol,[role="list"]`))return null;
  const links=[...row.querySelectorAll(PROJECT_LINK+','+TITLE_TOGGLE)].filter(node=>node.matches('a[href]'));
  const hrefs=new Set(links.map(link=>projectDestination(link.getAttribute('href'),pageHref)?.url));
  // A malformed explicit href is not evidence of an ID-only title.
  if(hrefs.has(undefined)||hrefs.size>1)return null;
  if(hrefs.size===1)return {href:[...hrefs][0]};
  return [...row.children].some(node=>node.matches(TITLE_TOGGLE)&&!node.matches('a[href]'))?{href:null}:null;
}
function chatGPTRowDestination(row,container,pageHref){
  if(row?.closest(CHATGPT_CONTAINER)!==container)return null;
  const evidence=chatGPTTitleEvidence(row,pageHref);
  if(!evidence)return null;
  return container?chatGPTProjectDestination(container.getAttribute(CHATGPT_ID),pageHref,evidence.href)
    :projectDestination(evidence.href,pageHref);
}
function chatGPTMarkedProject(row,container,pageHref){
  const grouped=row.getAttribute('role')==='group';
  // Current group rows contain a separate disclosure button and have a matching project container.
  if(!row.isConnected||row.closest(CHATGPT_CONTAINER)!==container||(!container&&(grouped||!inNavigation(row)))||
     !row.matches(CHATGPT_ROW+':is([role="button"],[role="group"]):not([aria-haspopup])')||row.closest('a[href]')||
     row.querySelector(`a[href*="/c/"],ul,ol,[role="list"],${CHATGPT_ROW}`))return null;
  const rowId='project:'+row.getAttribute(CHATGPT_ROW_ID);
  if(container&&(container.getAttribute(CHATGPT_ID)!==rowId||
     [...container.querySelectorAll(CHATGPT_ROW)].some(other=>other!==row&&other.closest(CHATGPT_CONTAINER)===container)))return null;
  const collapsed=row.getAttribute(CHATGPT_COLLAPSED);
  const hasToggle=(!grouped&&row.matches('[aria-expanded="true"],[aria-expanded="false"]'))||
    ((collapsed==='true'||collapsed==='false')&&
      row.querySelector('button[aria-expanded="'+(collapsed==='true'?'false':'true')+'"]:not([aria-haspopup])'));
  if(!hasToggle)return null;

  // Find the action strip from its unique menu. ChatGPT can wrap the toggle
  // and actions in extra elements or add siblings before or after the strip.
  const menus=row.querySelectorAll(CHATGPT_MENU);
  if(menus.length!==1)return null;
  const [menu]=menus;
  const slot=menu.parentElement.closest('[role="presentation"]');
  if(!slot||slot===row||!row.contains(slot))return null;
  const menuItem=[...slot.children].find(item=>item.contains(menu));
  if(!menuItem)return null;
  for(const marker of row.querySelectorAll(CHATGPT_CONTAINER)){
    const region=marker.parentElement.closest('[role="presentation"]');
    if(!marker.matches('span')||!row.contains(region)||marker.getAttribute(CHATGPT_ID)!==rowId)return null;
  }
  const links=[...row.querySelectorAll(PROJECT_LINK)];
  const hrefs=new Set(links.map(link=>chatGPTProjectDestination(rowId,pageHref,link.getAttribute('href'))?.url));
  if(hrefs.has(undefined)||hrefs.size>1)return null;
  const destination=chatGPTProjectDestination(rowId,pageHref,[...hrefs][0]??null);
  return destination?{destination,slot,menuItem}:null;
}
function discoverChatGPTProjects(doc,navRoots,win,found){
  const pageHref=win.location.href;
  function add(row,container){
    const resolve=()=>chatGPTRowDestination(row,container,win.location.href);
    const destination=resolve();
    if(destination)found.set(row,{destination,row,inside:true,resolve,container});
  }
  for(const row of doc.querySelectorAll(CHATGPT_ROW)){
    const container=row.closest(CHATGPT_CONTAINER);
    const entry=chatGPTMarkedProject(row,container,pageHref);
    if(!entry)continue;
    const resolve=()=>{
      const current=chatGPTMarkedProject(row,container,win.location.href);
      return current?.slot===entry.slot&&current.menuItem===entry.menuItem?current.destination:null;
    };
    found.set(row,{...entry,row,inside:true,resolve,container});
  }
  for(const container of doc.querySelectorAll(CHATGPT_CONTAINER)){
    if(container.closest(CHATGPT_ROW)||container.querySelector(CHATGPT_ROW))continue;
    const rows=[...container.children].filter(row=>chatGPTTitleEvidence(row,pageHref));
    if(rows.length===1)add(rows[0],container);
    else if(!rows.length&&[...container.children].some(node=>
      node.matches(TITLE_TOGGLE)||node.matches(PROJECT_LINK)&&
      projectDestination(node.getAttribute('href'),pageHref)))add(container,container);
  }
  // Preserve older explicit project-link rows without the container attribute.
  for(const {link} of findProjectLinks(navRoots,pageHref)){
    if(!link.closest(CHATGPT_CONTAINER+','+CHATGPT_ROW))add(link.parentElement,null);
  }
}
function isChatGPTProjectAction(node,pageHref){
  if(node.closest(CHATGPT_CONTAINER+','+CHATGPT_ROW))return true;
  if(['aria-label','title','data-testid','data-test-id'].some(name=>
    /(?:project|项目)/i.test(node.getAttribute(name)||'')))return true;
  // Legacy href-only rows: do not mistake a sibling project action for global New Chat.
  const row=node.parentElement;
  return Boolean(row&&!row.matches(NAV)&&(chatGPTTitleEvidence(row,pageHref)?.href||
    [...row.children].some(child=>child.matches(PROJECT_LINK))));
}
function isChatGPTTopAction(node,pageHref){
  const action=node.getAttribute('data-initial-home-action');
  if(action!=='new-chat'&&(action||!isNativeNewChat(node)))return false;
  if(!node.isConnected||!inNavigation(node)||node.closest('[inert],[hidden],[aria-hidden="true"],:disabled,[aria-disabled="true"]'))return false;
  // A history link can itself be named “New chat”. Only the home link qualifies.
  if(node.matches('a[href]')&&node.href!==newChatDestination(pageHref)?.url)return false;
  if(isChatGPTProjectAction(node,pageHref))return false;
  // The collapsed rail and expanded navigation coexist in ChatGPT's DOM.
  return node.parentElement.clientWidth>=140&&node.checkVisibility({visibilityProperty:true});
}
function discover(doc,win){
  const found=new Map(),pageHref=win.location.href;
  const provider=providerFor(pageHref);
  if(!provider)return found;
  const navRoots=[...doc.querySelectorAll(NAV)];
  if(provider.id==='gemini'){
    const destination=newChatDestination(pageHref);
    const target=findGeminiNewChat(doc,navRoots,destination);
    if(target)found.set(target,{destination,row:null,topAction:true});
    return found;
  }
  if(provider.id==='chatgpt')discoverChatGPTProjects(doc,navRoots,win,found);
  else for(const {link,destination} of findProjectLinks(navRoots,pageHref)){
    const action=nativeProjectAction(link,pageHref);
    if(action)found.set(action.target,{destination,row:action.row});
  }
  // Long AI transcripts can have thousands of links and buttons: search only
  // navigation regions rather than rescanning the full page every 1.6s.
  const controls=new Set(navRoots.flatMap(root=>[...root.querySelectorAll(CLICKABLE)]));
  for(const node of controls){
    if(provider.id==='chatgpt'){
      if(!isChatGPTTopAction(node,pageHref)||[...found.values()].some(entry=>entry.row?.contains(node)))continue;
      const resolve=()=>isChatGPTTopAction(node,win.location.href)?newChatDestination(win.location.href):null;
      found.set(node,{destination:newChatDestination(pageHref),row:null,resolve,topAction:true});
      break;
    }
    if(!isNativeNewChat(node)||found.has(node)||isProjectRowAction(node,pageHref))continue;
    const destination=newChatDestination(pageHref);
    if(destination)found.set(node,{destination,row:null});
    if(found.size>=100)break;
  }
  // A project landing page may show its native create button outside the nav.
  const project=newChatDestination(pageHref,{fromProjectPage:true});
  if(project){
    const main=doc.querySelector('main,[role="main"]');
    if(main){
      const native=[...main.querySelectorAll(CLICKABLE)].filter(isNativeNewChat);
      if(native.length===1)found.set(native[0],{destination:project,row:null,
        ...(provider.id==='chatgpt'?{resolve:()=>native[0].isConnected&&main.contains(native[0])&&
          isNativeNewChat(native[0])?newChatDestination(win.location.href,{fromProjectPage:true}):null}:{})});
      // Do not invent an action or attach to a transcript heading.
    }
  }
  return found;
}
function newButton(doc,entry,owner,win,t){
  const {destination,row=null,resolve,menuItem}=entry;
  const isChatGPT=destination.provider==='chatgpt';
  const isGemini=destination.provider==='gemini';
  const legacyAltTab=!isChatGPT&&!isGemini;
  const host=doc.createElement('span');
  host.setAttribute(OWN,destination.kind);
  if(menuItem)host.style.setProperty('visibility','hidden','important');
  else if(row)host.style.setProperty('display','none','important');
  const shadow=host.attachShadow({mode:'open'});
  const style=doc.createElement('style');style.textContent=STYLE+(isChatGPT?CHATGPT_STYLE:'')+
    (entry.slot?':host{margin-inline:0}button{width:20px;height:20px;outline-offset:-2px}svg{width:14px;height:14px}':'');
  const button=doc.createElement('button');
  button.type='button';
  const project=destination.kind==='project';
  const label=t(project?(isChatGPT?'projectTab':'projectWindow'):isGemini?'chatTab':'chatWindow');
  button.title=legacyAltTab?label+' · '+t('altTab'):label;
  button.setAttribute('aria-label',label);
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=doc.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',PATH);svg.append(path);button.append(svg);
  let lastRequest=-Infinity;
  function failure(message){
    if(!isChatGPT)return;
    try{owner.toast({message,variant:'error',duration:0,dismissible:true});}
    catch(error){console.warn('OpenDesk new chat feedback unavailable',error);}
  }
  function isolateActivation(event){
    if(event.key==='Enter'||event.key===' ')event.stopPropagation();
  }
  const keyboardOff=entry.slot||entry.topAction?['keydown','keyup'].map(type=>owner.on(button,type,isolateActivation)):[];
  const clickOff=owner.on(button,'click',event=>{
    if(event.isTrusted!==true||!host.isConnected)return;
    event.preventDefault();event.stopPropagation();
    if(isChatGPT&&performance.now()-lastRequest<450)return;
    try{
      const current=resolve?resolve():destination;
      if(!current){
        failure(t('staleEntry'));
        return; // Never fall back to ordinary chat.
      }
      const options=legacyAltTab&&event.altKey?{mode:'tab'}:undefined;
      if(requestNewChat(win,current,options)){
        if(isChatGPT)lastRequest=performance.now();
      }else failure(t('invalidTarget'));
    }catch(error){
      failure(t('openFailed'));
      console.warn('OpenDesk new chat window request failed',error);
    }
  });
  shadow.append(style,button);
  const off=()=>{clickOff();for(const release of keyboardOff)release();};
  return {host,off,destination,row,inside:entry.inside,container:entry.container,slot:entry.slot,menuItem};
}

export function installNewChatButtons({doc,win,owner,t,bridge}){
  const mounted=new Map();let scheduled=false,disposed=false,keyboardNavigation=false;
  const provider=providerFor(win.location.href)?.id;
  const isChatGPT=provider==='chatgpt';
  const css=isChatGPT?CHATGPT_LAYOUT:provider==='gemini'?GEMINI_LAYOUT:null;
  const layout=css?doc.createElement('style'):null;
  if(layout){
    layout.textContent=css;
    doc.head.append(layout);
  }
  function syncVisibility(){
    for(const item of mounted.values()){
      if(!item.row)continue;
      const showing=item.row.isConnected&&
        (item.row.matches(':hover')||(keyboardNavigation&&item.row.matches(':focus-within')));
      // Keep the width in the native action strip when the companion is hidden.
      if(item.menuItem)item.host.style.setProperty('visibility',showing?'visible':'hidden','important');
      else item.host.style.setProperty('display',showing?'inline-flex':'none','important');
    }
  }
  function clear(target){
    const item=mounted.get(target);if(!item)return;
    mounted.delete(target);item.off();item.host.remove();
  }
  function refresh(){
    scheduled=false;
    if(disposed||!doc.documentElement?.isConnected)return;
    const found=discover(doc,win);
    for(const [target,item] of mounted){
      const next=found.get(target);
      if(!target.isConnected||!next||next.destination.url!==item.destination.url||
         next.row!==item.row||next.inside!==item.inside||next.container!==item.container||
         next.slot!==item.slot||next.menuItem!==item.menuItem||!item.host.isConnected||
         (next.topAction&&target.nextElementSibling!==item.host)||
         (item.menuItem&&item.host.nextElementSibling!==item.menuItem))clear(target);
    }
    for(const [target,entry] of found){
      if(!target.isConnected||mounted.has(target))continue;
      const item=newButton(doc,entry,owner,win,t);
      if(entry.menuItem)entry.menuItem.before(item.host);
      else if(entry.inside)(entry.slot||target).append(item.host);
      else target.insertAdjacentElement('afterend',item.host);
      mounted.set(target,item);
    }
    syncVisibility();
  }
  function schedule(){
    if(disposed||scheduled)return;
    scheduled=true;owner.setTimeout(refresh,50);
  }
  refresh();
  // Follow native hover and keyboard focus without modifying native events.
  const navScope=isChatGPT?`${NAV},${CHATGPT_CONTAINER},${CHATGPT_ROW}`:NAV;
  const relatedToNav=event=>event.target?.closest?.(navScope);
  owner.on(doc,'keydown',event=>{
    if(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){
      keyboardNavigation=true;syncVisibility();
    }
  });
  owner.on(doc,'pointerdown',()=>{keyboardNavigation=false;syncVisibility();});
  owner.on(doc,'pointerover',event=>{if(relatedToNav(event))syncVisibility();});
  owner.on(doc,'pointerout',event=>{if(relatedToNav(event))owner.setTimeout(syncVisibility,0);});
  owner.on(doc,'focusin',event=>{if(relatedToNav(event))syncVisibility();});
  owner.on(doc,'focusout',event=>{if(relatedToNav(event))owner.setTimeout(syncVisibility,0);});
  // Keep the observation bounded to nav/header mutations, not AI token streams.
  owner.observe(doc.documentElement,records=>{
    if(records.some(record=>{
      const target=record.target?.nodeType===1?record.target:record.target?.parentElement;
      if(target?.closest?.(`[${OWN}]`))return false;
      return Boolean(target?.closest?.(`${navScope},header`)||[...record.addedNodes||[]]
        .some(node=>node.nodeType===1&&node.matches?.(`${navScope},header,main`)));
    }))schedule();
  },navScope===NAV?{childList:true,subtree:true}:{childList:true,subtree:true,attributes:true,
    attributeFilter:['href','role','aria-expanded','aria-haspopup','inert','hidden','aria-hidden','data-initial-home-action',
      CHATGPT_ID,CHATGPT_ROW_ID,CHATGPT_COLLAPSED,
      'data-app-action-sidebar-project-row']});
  // Recheck the live document even when the sidebar is closed. Keep the
  // trusted click synchronous and never replay it after a bridge response.
  let checking=false;
  async function checkAndRefresh(){
    if(disposed||checking||doc.hidden)return;
    checking=true;
    try{await bridge.readContext();}
    catch{if(!disposed)owner.destroy();return;}
    finally{checking=false;}
    refresh();
  }
  if(bridge)owner.on(doc,'visibilitychange',checkAndRefresh);
  owner.setInterval(bridge?checkAndRefresh:refresh,1600);
  let stopRequests;
  function dispose(){
    disposed=true;
    stopRequests?.();
    layout?.remove();
    for(const target of [...mounted.keys()])clear(target);
  }
  owner.onDispose(dispose);
  // Report only our ordinary shortcut. Never rescan, navigate or read the composer for a check.
  stopRequests=bridge?.onRequest?.(({operation,payload})=>{
    if(disposed||operation!=='newChat.status'||!payload||typeof payload!=='object'||
       Array.isArray(payload)||Object.keys(payload).length)throw Error('E_NEW_CHAT_REQUEST');
    const attached=[...mounted].some(([target,item])=>item.destination.kind==='ordinary'&&
      item.host.isConnected&&target.nextElementSibling===item.host);
    return {attached};
  });
  return {refresh,dispose};
}
