import {digestUtf8} from '../platform/protocol.js';
import {inspectChatGPTEditsOnPage} from './workspace-chatgpt-core.js';
import {createChatGPTBridgeSite} from './chatgpt-bridge-site.js';
import {createChatGPTTaskDiscovery} from './chatgpt-task-discovery.js';
import {translateUiText} from '../i18n/strings.js';
import {resolveGlobalUiLocale} from '../ui/app-localization.js';
import {CHATGPT_ORIGIN,LOCAL_AGENT_BROWSER_PROTOCOL,LOCAL_AGENT_RECEIPT_PREFIX,
  localAgentConversationId,localAgentNewChatRoute,localAgentTerminal,parseLocalAgentCommand,requestIdIsValid} from './local-agent-command.js';

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const documents=new WeakSet();
const submissionErrors=new Map([
  ['E_LOCAL_AGENT_SOURCE','sourceChanged'],['E_LOCAL_AGENT_UNAVAILABLE','unavailable'],
  ['E_LOCAL_AGENT_CONFLICT','rejected'],['E_LOCAL_AGENT_TURN_USED','rejected'],
  ['E_LOCAL_AGENT_SCHEMA','rejected'],['E_LOCAL_AGENT_LIMIT','rejected'],
]);

export function initLocalAgentChatGPTPage({api=chrome,win=window,doc=document,
  site=createChatGPTBridgeSite({doc,win}),readPage=inspectChatGPTEditsOnPage,
  claimComposer,prepareDraft,delay=wait,progressPollMs=2000}={}){
  if(win!==win.top||win.location.origin!==CHATGPT_ORIGIN||documents.has(doc))return;
  documents.add(doc);
  let current=null,claim=null,closed=false,composition=false,deliveryBusy=false,timer;
  let navigationEpoch=0;
  let siteEpoch=null,epochRead=null,composerEpoch=null;
  let observedTurn=null,confirmedReceipt=null,firstSend=null;
  let progressTimer,progressHost,progressLabel;
  const locale=resolveGlobalUiLocale('auto',win.navigator.languages);
  const discovery=createChatGPTTaskDiscovery();
  const submitted=new Set();
  const send=fields=>api.runtime.sendMessage({protocol:LOCAL_AGENT_BROWSER_PROTOCOL,...fields});
  function stopProgress(clear=false){
    clearTimeout(progressTimer);
    if(clear)progressHost?.remove();
  }
  function showProgress(status,delivery){
    if(!progressHost){
      progressHost=doc.createElement('div');
      const root=progressHost.attachShadow({mode:'closed'});
      const style=doc.createElement('style');
      style.textContent=':host{all:initial;position:fixed;z-index:2147483647;inset:4rem 1rem auto auto;'+
        'max-width:min(28rem,calc(100vw - 2rem));pointer-events:none;color-scheme:light dark}'+
        'div{font:500 13px/1.45 system-ui;padding:.5rem .75rem;border:1px solid GrayText;'+
        'border-radius:.65rem;background:Canvas;color:CanvasText}';
      progressLabel=doc.createElement('div');
      progressLabel.setAttribute('role','status');
      root.append(style,progressLabel);
    }
    if(!progressHost.isConnected)doc.body?.append(progressHost);
    const state=translateUiText('localAgent.status.'+status,{},locale);
    const returned=['attempted','confirmed','unknown','refused','reviewRequired'].includes(delivery)?
      translateUiText('localAgent.delivery.'+delivery,{},locale):'';
    const text=['OpenDesk',state,returned].filter(Boolean).join(' · ');
    if(progressLabel.textContent!==text)progressLabel.textContent=text;
  }
  async function pollProgress(owner){
    if(closed||current!==owner||!same(owner,inspect(owner.witnessedTurn)))return;
    let reply;
    try{reply=await send({type:'progress',requestId:owner.requestId,witness:owner.witness});}catch{}
    if(closed||current!==owner||!same(owner,inspect(owner.witnessedTurn)))return;
    const data=reply?.ok===true?reply.data:null;
    if(!data?.status){showProgress('outcome_unknown');return;}
    showProgress(data.status,data.delivery);
    if(!data.finished)progressTimer=setTimeout(()=>void pollProgress(owner),progressPollMs);
  }
  function inspect(witness){
    const url=win.location.href;
    if(!localAgentConversationId(url))return null;
    const view=readPage({expectedUrl:url,localAgent:true,requireComplete:true,readUserMessage:true,witness});
    if(!view.ok||!view.answerKey||!view.officialUserMessageId||typeof view.userText!=='string'||!view.userText.trim())return null;
    const userText=view.userText.trim();
    let previousReceipt;
    if(userText.startsWith(LOCAL_AGENT_RECEIPT_PREFIX.trimEnd())){
      if(!userText.startsWith(LOCAL_AGENT_RECEIPT_PREFIX))return null;
      let receipt;
      try{receipt=JSON.parse(userText.slice(LOCAL_AGENT_RECEIPT_PREFIX.length));}catch{return null;}
      if(receipt?.protocol!=='opendesk.local-agent.result.v1'||!requestIdIsValid(receipt.requestId))return null;
      previousReceipt=receipt;
    }
    return {url,view,command:view.blocks[0],epoch:navigationEpoch,siteEpoch,userText,previousReceipt,witnessedTurn:witness};
  }
  const same=(a,b)=>Boolean(a&&b&&a.epoch===b.epoch&&a.siteEpoch===b.siteEpoch&&a.url===b.url&&
    a.view.turnKey===b.view.turnKey&&a.view.answerKey===b.view.answerKey&&
    a.view.officialUserMessageId===b.view.officialUserMessageId&&a.userText===b.userText&&a.command===b.command);
  async function observe(){
    if(closed||deliveryBusy||!siteEpoch)return;
    const found=discovery.observe(site.inspect());
    if(found&&composerEpoch===siteEpoch){
      observedTurn={url:win.location.href,epoch:navigationEpoch,siteEpoch:composerEpoch,firstSend:Boolean(firstSend),...found};
      firstSend=null;
    }
    const nativeTurn=observedTurn?.url===win.location.href&&observedTurn.epoch===navigationEpoch&&
      observedTurn.siteEpoch===siteEpoch?observedTurn:undefined;
    const repairReceipt=confirmedReceipt;
    if(!nativeTurn&&!repairReceipt)return;
    const snap=inspect(nativeTurn),command=parseLocalAgentCommand(snap?.command);
    if(repairReceipt){
      const reply=readPage({expectedUrl:repairReceipt.url,localAgent:true,identityOnly:true,
        requireComplete:true,readUserMessage:true});
      if(!reply.ok&&['E_CHAT_PENDING','E_CHAT_STREAMING','E_CHAT_INCOMPLETE'].includes(reply.error?.code))return;
      if(!reply.ok||reply.officialUserMessageId!==repairReceipt.messageId||
        reply.userText!==repairReceipt.text||!snap||reply.answerKey!==snap.view.answerKey||
        command?.action!=='continue'||snap.previousReceipt?.automaticRepairAvailable!==true||
        submitted.has(command.requestId)||repairReceipt.answerKey&&repairReceipt.answerKey!==reply.answerKey){
        confirmedReceipt=null;return;
      }
      // The first complete reply consumes this opportunity even if it is
      // prose, malformed, ambiguous, or later superseded by regeneration.
      repairReceipt.answerKey=reply.answerKey;
    }
    if(!command||submitted.has(command.requestId))return;
    if(nativeTurn?.firstSend&&(command.action!=='create'||command.returnMode!=='none'))return;
    if(snap.previousReceipt){
      if(command.action!=='continue'||snap.previousReceipt.automaticRepairAvailable!==true||
        repairReceipt?.url!==snap.url||repairReceipt.epoch!==snap.epoch||
        repairReceipt.siteEpoch!==snap.siteEpoch||
        repairReceipt.messageId!==snap.view.officialUserMessageId||repairReceipt.text!==snap.userText)return;
    }else if(!nativeTurn)return;
    const digest=await digestUtf8(JSON.stringify(command));
    const previousReceipt=snap.previousReceipt?.automaticRepairAvailable===true?
      {requestId:snap.previousReceipt.requestId,digest:await digestUtf8(snap.userText)}:undefined;
    const witness=await digestUtf8(crypto.randomUUID());
    if(closed||submitted.has(command.requestId)||!same(snap,inspect(nativeTurn))||
      (nativeTurn?nativeTurn!==observedTurn:repairReceipt!==confirmedReceipt))return;
    submitted.add(command.requestId);
    observedTurn=null;confirmedReceipt=null;
    stopProgress(true);
    const owner={...snap,digest,witness,requestId:command.requestId,attempted:false,receiptDigest:previousReceipt?.digest};
    current=owner;
    // Any uncertainty is reconciled by a fresh, explicit status command. A
    // content observation has no retry path, including after a lost ACK.
    let reply;
    try{reply=await send({type:'submit',command:snap.command,witness,turnId:snap.view.officialUserMessageId,siteEpoch:snap.siteEpoch,
      ...(previousReceipt?{previousReceipt}:{})});}catch{}
    if(closed||current!==owner||!same(owner,inspect(owner.witnessedTurn)))return;
    if(reply?.ok===true)void pollProgress(owner);
    else{
      showProgress(submissionErrors.get(reply?.error?.code)??'outcome_unknown');
      void refreshSiteEpoch();
    }
  }
  function schedule(){
    if(closed||timer!==undefined)return;
    timer=setTimeout(()=>{
      timer=undefined;
      // A superseded turn loses its witness even if the user later restores it.
      if(current&&!same(current,inspect(current.witnessedTurn))){
        current=null;stopProgress(!confirmedReceipt);
      }
      void observe().catch(()=>{});
    },300);
  }
  function clearWitnesses(reason){
    stopProgress(true);
    current=null;observedTurn=null;confirmedReceipt=null;composerEpoch=null;firstSend=null;
    discovery.reset(null,reason);
  }
  async function refreshSiteEpoch(){
    if(closed||epochRead||(!localAgentConversationId(win.location.href)&&localAgentNewChatRoute(win.location.href)!=='new'))return;
    const read=epochRead={url:win.location.href};
    let reply;
    try{reply=await send({type:'site-epoch'});}catch{}
    if(epochRead!==read)return;
    epochRead=null;
    if(closed||win.location.href!==read.url)return;
    const next=reply?.ok===true&&requestIdIsValid(reply.data?.siteEpoch)?reply.data.siteEpoch:null;
    if(siteEpoch===next)return;
    siteEpoch=next;
    clearWitnesses('site-permission-changed');
  }
  function invalidate(){
    navigationEpoch++;epochRead=null;siteEpoch=null;
    clearWitnesses('conversation-changed-before-binding');claim?.navigation();schedule();
    void refreshSiteEpoch();
  }
  function onNavigate(event){
    const next=event.destination?.url;
    const currentUrl=win.location.href;
    if(!next||next===currentUrl)return;
    const currentRoute=localAgentNewChatRoute(currentUrl);
    const nextRoute=localAgentNewChatRoute(next);
    if(firstSend?.url===currentUrl&&event.destination.sameDocument===true&&
      (event.navigationType==='push'||event.navigationType==='replace')&&
      (currentRoute==='new'&&(nextRoute==='pending'||localAgentConversationId(next))||
       currentRoute==='pending'&&localAgentConversationId(next))){
      // Bind the original optimistic user before leaving its route. The shared
      // observer requires that same user when a formal conversation appears.
      discovery.observe(site.inspect());
      firstSend.next=next;
      return;
    }
    invalidate();
  }
  function onEntryChange(){
    if(firstSend?.next===win.location.href){
      firstSend.url=firstSend.next;firstSend.next=null;
      epochRead=null;
      schedule();void refreshSiteEpoch();
    }else if(firstSend?.url!==win.location.href)invalidate();
  }
  const onSiteActivity=event=>{if(event.isTrusted)void refreshSiteEpoch();};
  function onComposerGesture(event){
    if(closed||deliveryBusy||event.isTrusted!==true||event.defaultPrevented||composition||event.isComposing)return;
    const url=win.location.href;
    const newChat=localAgentNewChatRoute(url);
    if(!newChat&&!localAgentConversationId(url))return;
    const heldEpoch=siteEpoch;
    void refreshSiteEpoch();
    const snapshot=site.inspect();
    if(!snapshot.ok)return;
    const {editor,sendButton,stopButton}=snapshot;
    if(event.type==='click'&&event.button===0&&stopButton?.contains(event.target)){
      discovery.witnessCancellation(snapshot);observedTurn=null;confirmedReceipt=null;firstSend=null;return;
    }
    if(newChat==='pending'||newChat==='new'&&(snapshot.users.length||snapshot.assistants.length))return;
    if(!sendButton||sendButton.disabled||sendButton.getAttribute('aria-disabled')==='true'||
      editor.disabled||editor.readOnly||editor.getAttribute('aria-disabled')==='true')return;
    if(event.type==='click'){
      if(event.button!==0||!sendButton.contains(event.target))return;
    }else if(event.key!=='Enter'||event.shiftKey||event.ctrlKey||event.metaKey||event.altKey||event.repeat||
      doc.activeElement!==editor||!editor.contains(event.target))return;
    // An asynchronous refresh cannot authorize the gesture that triggered it.
    if(heldEpoch&&discovery.witnessSubmission(snapshot)){
      composerEpoch=heldEpoch;
      firstSend=newChat==='new'?{url,next:null}:null;
      stopProgress(true);
      observedTurn=null;confirmedReceipt=null;current=null;schedule();
    }
  }
  const compositionStart=event=>{if(event.isTrusted)composition=true;};
  const compositionEnd=event=>{if(event.isTrusted)composition=false;};
  function matches(message){
    return current?.requestId===message.requestId&&current.witness===message.witness&&same(current,inspect(current.witnessedTurn));
  }
  function discardUnsentDraft(token,ownerClaim){
    function detach(){
      doc.removeEventListener('focusin',afterEvent,true);
      doc.removeEventListener('compositionend',afterEvent,true);
      win.removeEventListener('pagehide',detach);
    }
    function discard(){
      if(!ownerClaim.isHeld()||site.verifyPreparedDraft(token)===null){detach();return;}
      if(!composition&&doc.activeElement===token.editor&&site.discardPreparedDraft(token)){
        ownerClaim.confirmed();detach();
      }
    }
    function afterEvent(){queueMicrotask(discard);}
    // Wait for the user's focus to return to the exact owned draft. Never
    // focus a composer or delete content after the original proof is lost.
    doc.addEventListener('focusin',afterEvent,true);
    doc.addEventListener('compositionend',afterEvent,true);
    win.addEventListener('pagehide',detach,{once:true});
    discard();
  }
  async function deliver(message,owner){
    async function permitted(){
      const reply=await send({type:'check-delivery',requestId:owner.requestId,witness:owner.witness});
      return reply?.ok===true&&reply.data?.allowed===true&&!closed&&!composition&&current===owner&&same(owner,inspect(owner.witnessedTurn));
    }
    if(!await permitted())return {refused:true};
    const snap=site.inspect();
    if(!snap.ok||snap.busy||!snap.idle||snap.rich||snap.draft!=='')return {refused:true};
    // Focus can synchronously restore a ChatGPT draft. The fixed adapter
    // rechecks that draft, and the guard also rechecks the original answer.
    snap.editor.focus();
    const focused=site.inspect();
    if(closed||composition||current!==owner||!same(owner,inspect(owner.witnessedTurn))||!focused.ok||
      focused.form!==snap.form||focused.editor!==snap.editor||!focused.idle||focused.rich||focused.draft!=='')
      return {refused:true};
    const ownerClaim=claimComposer({site,doc,win,snapshot:focused,text:message.text});
    claim=ownerClaim;
    let prepared;
    try{
      prepared=prepareDraft(site,message.text,focused);
    }finally{ownerClaim.written();}
    if(!prepared?.ok)return {unknown:true};
    let mayHaveClicked=false;
    try{
      for(let n=0;n<18;n++){
        await delay(250);
        if(!await permitted()||!ownerClaim.isHeld())return {unknown:true};
        mayHaveClicked=true;
        const outcome=site.commit(prepared.token);
        mayHaveClicked=outcome.ok||outcome.stage==='after-click';
        if(outcome.ok){
          // Only the exact new user message proves a send.
          for(let check=0;check<100;check++){
            await delay(300);
            if(closed||owner.epoch!==navigationEpoch||owner.siteEpoch!==siteEpoch||win.location.href!==owner.url)return {unknown:true};
            if(site.confirm(prepared.token.before,message.text,site.inspect())){
              const observed=site.readUserMessagesAfter(owner.view.officialUserMessageId)?.messages;
              if(observed?.length===1&&observed[0].text===message.text){
                confirmedReceipt={url:owner.url,epoch:owner.epoch,siteEpoch:owner.siteEpoch,messageId:observed[0].messageId,text:message.text};
                ownerClaim.confirmed();
                stopProgress();
                if(localAgentTerminal(message.status))showProgress(message.status,'confirmed');
                return {sent:true,userObserved:true,messageId:observed[0].messageId};
              }
            }
          }
          return {unknown:true};
        }
        if(outcome.retry!==true)return {unknown:true};
      }
      return {unknown:true};
    }finally{
      if(!mayHaveClicked)discardUnsentDraft(prepared.token,ownerClaim);
    }
  }
  const onMessage=(message,sender,reply)=>{
    if(message?.protocol!==LOCAL_AGENT_BROWSER_PROTOCOL||sender?.id!==api.runtime.id||sender.tab||
      (sender.url!==undefined&&sender.url!==api.runtime.getURL('sw.js')))return false;
    if(message.type==='prove'){
      if(!closed&&matches(message))reply({witness:current.witness,digest:current.digest,turnId:current.view.officialUserMessageId,
        receiptDigest:current.receiptDigest});
      return false;
    }
    if(message.type!=='deliver')return false;
    if(closed||deliveryBusy||composition||!matches(message)||current.attempted||
      typeof message.text!=='string'||!message.text.startsWith(LOCAL_AGENT_RECEIPT_PREFIX)||
      new TextEncoder().encode(message.text).length>8192){reply({refused:true});return false;}
    const owner=current;
    owner.attempted=true;deliveryBusy=true;
    void deliver(message,owner).then(reply,()=>reply({unknown:true})).finally(()=>{deliveryBusy=false;schedule();});
    return true;
  };
  const observer=new win.MutationObserver(schedule);
  observer.observe(doc.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['hidden','aria-hidden','aria-busy','data-message-id','data-chatgpt-search-message-ids',
      'data-message-author-role','data-chatgpt-search-unit-key','data-content-search-unit-key','data-talvt-turn-state',
      'data-is-streaming','data-testid','style','class']});
  api.runtime.onMessage.addListener(onMessage);
  win.navigation?.addEventListener('navigate',onNavigate);
  win.navigation?.addEventListener('currententrychange',onEntryChange);
  win.addEventListener('popstate',invalidate);
  win.addEventListener('focus',onSiteActivity);
  doc.addEventListener('focusin',onSiteActivity,true);
  doc.addEventListener('input',onSiteActivity,true);
  doc.addEventListener('click',onComposerGesture,true);
  doc.addEventListener('keydown',onComposerGesture,true);
  doc.addEventListener('compositionstart',compositionStart,true);
  doc.addEventListener('compositionend',compositionEnd,true);
  // A BFCache return can observe later user turns. It never inherits the
  // pre-pagehide delivery witness or replays requests from before pagehide.
  win.addEventListener('pagehide',()=>{closed=true;invalidate();});
  win.addEventListener('pageshow',()=>{closed=false;void refreshSiteEpoch();schedule();});
  void refreshSiteEpoch();
  schedule();
}
