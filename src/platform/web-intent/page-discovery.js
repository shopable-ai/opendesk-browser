export const WEB_INTENT_META_NAME='opendesk';
export const WEB_INTENT_ID_META_NAME='opendesk-id';
export const EXTENSION_ID_PATTERN=/^[a-p]{32}$/;

function queryMetaNodes(doc,name,scope='head'){
  const selector=`meta[name="${name}"]`;
  if(scope==='document'){
    if(typeof doc?.querySelectorAll==='function')return [...doc.querySelectorAll(selector)];
    if(typeof doc?.querySelector==='function'){
      const single=doc.querySelector(selector);
      return single?[single]:[];
    }
    return [];
  }
  if(typeof doc?.head?.querySelectorAll==='function')return [...doc.head.querySelectorAll(selector)];
  if(typeof doc?.querySelectorAll==='function')return [...doc.querySelectorAll('head '+selector)];
  if(typeof doc?.head?.querySelector==='function'){
    const single=doc.head.querySelector(selector);
    return single?[single]:[];
  }
  return [];
}

function readMetaContent(node){
  if(!node)return '';
  const value=typeof node.content==='string'?node.content:node.getAttribute?.('content');
  return typeof value==='string'?value.trim():'';
}

// Read all <meta name="opendesk" content="<protocol>"> declarations in the
// requested DOM scope, plus optional controlled legacy meta aliases.
export function readDeclaredWebIntents(doc,{scope='head',legacyMetaNames={}}={}){
  const declared=new Set();
  if(!doc)return declared;
  for(const node of queryMetaNodes(doc,WEB_INTENT_META_NAME,scope)){
    const protocol=readMetaContent(node);
    if(protocol)declared.add(protocol);
  }
  if(legacyMetaNames&&typeof legacyMetaNames==='object'){
    for(const [legacyName,expectedProtocol] of Object.entries(legacyMetaNames)){
      if(typeof expectedProtocol!=='string'||!expectedProtocol)continue;
      for(const node of queryMetaNodes(doc,legacyName,scope)){
        if(readMetaContent(node)===expectedProtocol)declared.add(expectedProtocol);
      }
    }
  }
  return declared;
}

export function hasDeclaredWebIntent(doc,protocol,options={}){
  return typeof protocol==='string'&&protocol.length>0&&readDeclaredWebIntents(doc,options).has(protocol);
}

// ISOLATED, document_start. Only protocols with explicit advertiseId=true and
// an approved origin emit <meta name="opendesk-id" content="<runtime.id>">.
// Unapproved public sites and passive protocols never receive extension IDs.
export function installWebIntentDiscovery({
  protocols=[],
  page=globalThis.window,
  runtime=globalThis.chrome?.runtime
}={}){
  const id=runtime?.id;
  const activeProtocols=(Array.isArray(protocols)?protocols:[]).filter(row=>
    row&&typeof row.protocol==='string'&&row.protocol&&row.enabled!==false&&
    typeof row.isApprovedOrigin==='function');
  if(!page||page.top!==page||!EXTENSION_ID_PATTERN.test(id)||!activeProtocols.some(row=>row.advertiseId===true))
    return ()=>{};
  const key=Symbol.for('opendesk.web-intent.discovery.'+id);
  if(page[key])return ()=>{};
  page[key]=true;
  const {document}=page;
  let output=null;
  const shouldAdvertise=()=>{
    const origin=page.location?.origin;
    const href=page.location?.href;
    if(!document?.head)return false;
    return activeProtocols.some(row=>{
      if(row.advertiseId!==true)return false;
      const target=row.originInput==='href'?href:origin;
      if(!row.isApprovedOrigin(target))return false;
      return hasDeclaredWebIntent(document,row.protocol,{
        scope:row.scope??'head',
        legacyMetaNames:row.legacyMetaNames
      });
    });
  };
  const publish=()=>{
    const head=document?.head;
    if(!head||!shouldAdvertise()){
      output?.remove?.();
      return;
    }
    // Each isolated extension instance owns its own <meta name="opendesk-id">
    // node so multiple enabled copies remain detectable without overwriting.
    output??=document.createElement('meta');
    if(output.name!==WEB_INTENT_ID_META_NAME)output.name=WEB_INTENT_ID_META_NAME;
    if(output.content!==id)output.content=id;
    if(output.parentNode!==head)head.append(output);
  };
  const Observer=page.MutationObserver||globalThis.MutationObserver;
  const observer=typeof Observer==='function'?new Observer(publish):null;
  observer?.observe?.(document,{subtree:true,childList:true,attributes:true,attributeFilter:['name','content']});
  page.addEventListener?.('pageshow',publish);
  publish();
  return ()=>{
    observer?.disconnect?.();
    page.removeEventListener?.('pageshow',publish);
    output?.remove?.();
    output=null;
    delete page[key];
  };
}

// A first navigation or service-worker wakeup can overtake static script injection.
// Repair the isolated entry idempotently on already-open approved top-level documents.
export async function restoreWebIntentDocuments(api,{
  enabled=true,
  isApprovedOrigin,
  urlQueries=[],
  navigation=null,
  files=['agents/page-relay.js']
}={}){
  if(!enabled||typeof isApprovedOrigin!=='function')return;
  let expectedOrigin=null;
  if(navigation){
    if(navigation.frameId!==0||!navigation.documentId||navigation.documentLifecycle!=='active')return;
    try{expectedOrigin=new URL(navigation.url).origin;}catch{return;}
    if(!isApprovedOrigin(expectedOrigin))return;
  }
  let tabs=[];
  if(navigation){
    const tab=await api.tabs.get(navigation.tabId);
    if(tab)tabs=[tab];
  }else{
    const seen=new Set();
    for(const url of urlQueries){
      const queried=await api.tabs.query({url});
      for(const tab of queried||[]){
        if(tab&&Number.isInteger(tab.id)&&!seen.has(tab.id)){
          seen.add(tab.id);
          tabs.push(tab);
        }
      }
    }
  }
  await Promise.allSettled(tabs.map(async tab=>{
    if(!tab||!Number.isInteger(tab.id)||tab.id<0||tab.incognito||tab.discarded||!tab.url)return;
    let tabOrigin;
    try{tabOrigin=new URL(tab.url).origin;}catch{return;}
    if(!isApprovedOrigin(tabOrigin)||(expectedOrigin&&tabOrigin!==expectedOrigin))return;
    const frame=await api.webNavigation.getFrame({tabId:tab.id,frameId:0});
    if(!frame?.documentId||frame.parentFrameId!==-1||frame.documentLifecycle!=='active'||!frame.url)return;
    let frameOrigin;
    try{frameOrigin=new URL(frame.url).origin;}catch{return;}
    if(frameOrigin!==tabOrigin||!isApprovedOrigin(frameOrigin)||
      (navigation&&frame.documentId!==navigation.documentId))return;
    await api.scripting.executeScript({
      target:{tabId:tab.id,documentIds:[frame.documentId]},
      world:'ISOLATED',
      files
    });
  }));
}
