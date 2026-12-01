import {digestUtf8} from '../platform/protocol.js';
import {CHATGPT_ORIGIN,LOCAL_AGENT_BROWSER_PROTOCOL,LOCAL_AGENT_PROTOCOL,formatLocalAgentReceipt,
  localAgentConversationId,localAgentNewChatRoute,localAgentTerminal,parseLocalAgentCommand,readLocalAgentPacket,requestIdIsValid,
  returnModes} from './local-agent-command.js';
import {AGENT_MAX_BYTES} from './protocol.js';

// Native negotiation v7 pairs the Browser with the Host that reserves interrupt approval capacity.
export const LOCAL_AGENT_NATIVE_VERSION=7;
const STORE='frameworkKV';
const key=(type,id)=>'local-agent.v1:'+type+':'+id;
const recentKey=key('status','recent');
const recentLimit=12;
const fail=code=>Object.assign(new Error(code),{code});
const validWitness=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const validUserMessageId=value=>typeof value==='string'&&/^[A-Za-z0-9._:-]{8,128}$/.test(value);
const sourceError=()=>fail('E_LOCAL_AGENT_SOURCE');
const controls=['steer','interrupt'];
const runActions=['create','continue','fork'];
const repairableStatuses=['completed','failed','interrupted'];
const rejectionStatus=new Map([
  ['E_LOCAL_AGENT_AUTHORIZATION','authorizationRequired'],
  ['E_LOCAL_AGENT_INTENT_REQUIRED','reviewExpired'],
  ['E_LOCAL_AGENT_WORKSPACE_UNAVAILABLE','workspaceUnavailable'],
  ['E_LOCAL_AGENT_SOURCE_CHANGED','sourceChanged'],
  ['E_LOCAL_AGENT_REPAIR_REVIEW_REQUIRED','repairReviewRequired'],
  ['E_LOCAL_AGENT_REPAIR_RECEIPT_REQUIRED','repairReviewRequired'],
  ['E_LIMIT','capacity'],
]);
const recoveryTimeoutMs=25*60*1000;
const disclosureTimeoutMs=2*60*1000;
const sameDocument=(a,b)=>a.tabId===b.tabId&&a.documentId===b.documentId&&a.url===b.url;

export function createLocalAgentBrowserService({api,storage,connection,development,statusPollMs=15000,
  receiptTimeoutMs=4*60*1000}){
  const pendingRequests=new Map();
  const grantProbes=new Map(),recoveryProbes=new Map(),inspectionProbes=new Map(),deliveryProbes=new Set();
  const pendingReceipts=new Map();
  const pendingDisclosures=new Map();
  const activeDeliveries=new Map();
  const sourceChecks=new Set();
  // A worker restart also retires tokens held by existing page documents.
  let sitePermissionEpoch=crypto.randomUUID();
  const transaction=async(mode,work)=>(await storage()).transaction([STORE],mode,work);
  const rowKey=id=>key('request',id);
  const getRow=id=>transaction('readonly',tx=>tx.get(STORE,rowKey(id)));
  const putRow=(tx,row)=>tx.put(STORE,row,rowKey(row.requestId));
  const messageTo=(source,msg)=>api.tabs.sendMessage(source.tabId,
    {protocol:LOCAL_AGENT_BROWSER_PROTOCOL,...msg},{documentId:source.documentId,frameId:0});
  const isAvailable=current=>current.enabled&&current.ready&&current.port&&
    current.localAgentVersion===LOCAL_AGENT_NATIVE_VERSION&&current.localAgentConnectionId;
  const assertConnection=current=>{
    const latest=connection();
    if(!isAvailable(latest)||latest.port!==current.port||latest.generation!==current.generation||
      latest.localAgentConnectionId!==current.localAgentConnectionId||development?.held)
      throw fail('E_LOCAL_AGENT_UNAVAILABLE');
  };
  const checkNative=async current=>{
    if(!isAvailable(current)||!await api.permissions.contains({permissions:['nativeMessaging']}))
      throw fail('E_LOCAL_AGENT_UNAVAILABLE');
    assertConnection(current);
  };
  const hasSitePermission=()=>api.permissions.contains({origins:[CHATGPT_ORIGIN+'/*']});
  const assertSiteEpoch=epoch=>{if(epoch!==sitePermissionEpoch)throw sourceError();};
  async function assertSource(source){
    const [frame,tab,permitted]=await Promise.all([
      api.webNavigation.getFrame({tabId:source.tabId,frameId:0}),api.tabs.get(source.tabId),
      hasSitePermission()]);
    if(permitted!==true||frame?.documentId!==source.documentId||frame.url!==source.url||
      frame.documentLifecycle!=='active'||frame.errorOccurred||tab?.id!==source.tabId||
      tab.url!==source.url||tab.pendingUrl||tab.incognito)throw sourceError();
  }
  async function verifyWitness(row){
    const proof=await messageTo(row.source,{type:'prove',requestId:row.requestId,witness:row.witness});
    if(proof?.witness!==row.witness||proof.digest!==row.digest||proof.turnId!==row.sourceTurnId||
      proof.receiptDigest!==row.previousReceipt?.digest)throw sourceError();
  }
  async function answerSourceCheck(packet,current){
    const {requestId,nonce}=packet;
    const epoch=sitePermissionEpoch;
    if(sourceChecks.size>=8||sourceChecks.has(nonce))return;
    sourceChecks.add(nonce);
    try{
      const row=await getRow(requestId);
      if(!row||row.settled||row.action==='status'||row.connectionId!==current.localAgentConnectionId)return;
      let allowed=false;
      try{
        await checkNative(current);
        await assertSource(row.source);
        await verifyWitness(row);
        await assertSource(row.source);
        assertSiteEpoch(epoch);
        allowed=true;
      }catch{/* A failed or stale witness denies this challenge. */}
      assertConnection(current);
      current.port.postMessage({v:1,kind:'local-agent.source-proof',protocol:LOCAL_AGENT_PROTOCOL,requestId,nonce,allowed});
      const tracked=pendingRequests.get(requestId);
      if(allowed&&tracked)tracked.reviewed=true;
    }finally{sourceChecks.delete(nonce);}
  }
  async function captureSource(sender,allowNewChat=false){
    const senderUrl=sender?.url;
    // Same-document first sends can retain the homepage in MessageSender.url.
    // Use Chrome's current tab URL for that transition and verify it against
    // the original sender document and the live top frame before using it.
    const url=localAgentNewChatRoute(senderUrl)==='new'?sender.tab?.url??senderUrl:senderUrl;
    const conversationId=localAgentConversationId(url);
    const newChat=allowNewChat&&localAgentNewChatRoute(url)==='new';
    if((!conversationId&&!newChat)||sender.id!==api.runtime.id||sender.origin!==CHATGPT_ORIGIN||sender.frameId!==0||
      sender.documentLifecycle!=='active'||sender.incognito||sender.tab?.incognito||
      !Number.isSafeInteger(sender.tab?.id)||sender.tab.id<0||typeof sender.documentId!=='string'||!sender.documentId)
      throw sourceError();
    const source={tabId:sender.tab.id,documentId:sender.documentId,url,conversationId};
    await assertSource(source);
    return source;
  }
  async function waitForReceiptConfirmation(previousReceipt,source,command,connectionId){
    const pending=pendingReceipts.get(previousReceipt.requestId);
    if(!pending||pending.digest!==previousReceipt.digest||!sameDocument(pending.row.source,source)||
      pending.row.connectionId!==connectionId||pending.row.workspaceId!==command.workspaceId||
      pending.row.threadId!==command.threadId||pending.row.turnId!==command.expectedTurnId)return;
    // ChatGPT can answer as soon as the receipt appears in its DOM. Let this
    // admission wait for the durable echo check without resending the command.
    let timer;
    try{
      await Promise.race([pending.done,new Promise((_,reject)=>{timer=setTimeout(()=>reject(sourceError()),2500);})]);
    }finally{clearTimeout(timer);}
  }
  async function submit(message,source,ensureConnection,siteEpoch){
    const {previousReceipt}=message;
    const fields=Object.keys(message).sort().join(',');
    if(!['command,protocol,siteEpoch,turnId,type,witness','command,previousReceipt,protocol,siteEpoch,turnId,type,witness'].includes(fields)||
      !requestIdIsValid(message.siteEpoch)||
      !validUserMessageId(message.turnId)||!validWitness(message.witness))
      throw fail('E_LOCAL_AGENT_SCHEMA');
    assertSiteEpoch(message.siteEpoch);
    const command=parseLocalAgentCommand(message.command);
    if(!command)throw fail('E_LOCAL_AGENT_SCHEMA');
    if(Object.hasOwn(message,'previousReceipt')&&(!previousReceipt||command.action!=='continue'||
      Object.keys(previousReceipt).sort().join(',')!=='digest,requestId'||!requestIdIsValid(previousReceipt.requestId)||
      !validWitness(previousReceipt.digest)))throw fail('E_LOCAL_AGENT_SCHEMA');
    const wire={v:1,kind:'local-agent.request',...command,conversationId:source.conversationId,
      ...(previousReceipt?{previousRequestId:previousReceipt.requestId}:{})};
    if(new TextEncoder().encode(JSON.stringify(wire)).length>AGENT_MAX_BYTES)throw fail('E_LOCAL_AGENT_LIMIT');
    const {requestId,taskId,workspaceId,action}=command;
    const digest=await digestUtf8(JSON.stringify(command));
    const row={requestId,taskId,workspaceId,action,returnMode:command.returnMode,source,digest,
      witness:message.witness,sourceTurnId:message.turnId,...(previousReceipt?{previousReceipt}:{}),
      status:'outcome_unknown',delivery:'pending'};
    await verifyWitness(row);
    assertSiteEpoch(siteEpoch);
    await ensureConnection();
    assertSiteEpoch(siteEpoch);
    const current=connection();
    await checkNative(current);
    row.connectionId=current.localAgentConnectionId;
    if(previousReceipt){
      await waitForReceiptConfirmation(previousReceipt,source,command,row.connectionId);
      await verifyWitness(row);
      assertSiteEpoch(siteEpoch);
      assertConnection(current);
    }
    const correlation=key('task',taskId),turn=key('turn',source.conversationId+':'+message.turnId);
    const duplicate=await transaction('readwrite',async tx=>{
      const old=await tx.get(STORE,rowKey(requestId));
      if(old){
        if(old.digest!==digest||old.source.conversationId!==source.conversationId)throw fail('E_LOCAL_AGENT_CONFLICT');
        if(!old.settled&&!old.awaitingResult&&old.connectionId!==row.connectionId){
          old.status='outcome_unknown';old.delivery='skipped';old.settled=true;
          await putRow(tx,old);
        }
        return {status:old.status,delivery:old.delivery,duplicate:true};
      }
      if(await tx.get(STORE,turn))throw fail('E_LOCAL_AGENT_TURN_USED');
      if(previousReceipt){
        const prior=await tx.get(STORE,rowKey(previousReceipt.requestId));
        if(!prior||prior.previousReceipt||!prior.repairReceipt||!runActions.includes(prior.action)||prior.delivery!=='confirmed'||
          prior.deliveredReceiptDigest!==previousReceipt.digest||returnModes.indexOf(row.returnMode)>returnModes.indexOf(prior.returnMode)||
          prior.deliveredMessageId!==message.turnId||
          prior.connectionId!==row.connectionId||
          !sameDocument(prior.source,source)||prior.source.conversationId!==source.conversationId||prior.workspaceId!==workspaceId||
          prior.threadId!==command.threadId||prior.turnId!==command.expectedTurnId||
          !repairableStatuses.includes(prior.status))throw sourceError();
        wire.repairReceipt=prior.repairReceipt;
        if(new TextEncoder().encode(JSON.stringify(wire)).length>AGENT_MAX_BYTES)throw fail('E_LOCAL_AGENT_LIMIT');
      }
      const task=await tx.get(STORE,correlation);
      if(task&&(task.conversationId!==source.conversationId||task.workspaceId!==workspaceId))throw fail('E_LOCAL_AGENT_CONFLICT');
      if(action!=='status'&&!controls.includes(action)){
        if(task)throw fail('E_LOCAL_AGENT_CONFLICT');
        await tx.put(STORE,{conversationId:source.conversationId,workspaceId,returnMode:row.returnMode},correlation);
      }else if(task&&returnModes.indexOf(task.returnMode)<returnModes.indexOf(row.returnMode)){
        row.returnMode=task.returnMode;
      }
      if(action==='continue'||controls.includes(action))row.expectedThreadId=command.threadId;
      if(controls.includes(action))row.expectedTurnId=command.expectedTurnId;
      // Durable before postMessage. A crash here leaves an unknown, never an automatic mutation replay.
      await putRow(tx,row);
      await tx.put(STORE,requestId,turn);
      const recent=await tx.get(STORE,recentKey)??[];
      await tx.put(STORE,[requestId,...recent].slice(0,recentLimit),recentKey);
      return null;
    });
    if(duplicate)return duplicate;
    try{
      await checkNative(current);
      await verifyWitness(row);
      await assertSource(source);
      assertSiteEpoch(siteEpoch);
      assertConnection(current);
    }catch(error){
      await transaction('readwrite',async tx=>putRow(tx,{...await tx.get(STORE,rowKey(requestId)),
        status:'failed',settled:true,delivery:'refused'}));
      throw error;
    }
    try{
      watchRequest(row,current);
      current.port.postMessage(wire);
      const tracked=pendingRequests.get(requestId);
      if(tracked)tracked.dispatched=true;
    }catch{throw fail('E_LOCAL_AGENT_OUTCOME_UNKNOWN');}
    return {status:'outcome_unknown',delivery:'pending'};
  }

  async function readStatus(row,current,probes,deadline,inspect=false){
    if(await hasSitePermission()!==true)throw sourceError();
    if(probes.size>=2||performance.now()>=deadline)throw fail('E_LOCAL_AGENT_UNAVAILABLE');
    assertConnection(current);
    const requestId=crypto.randomUUID();
    let timer;
    try{
      return await new Promise((resolve,reject)=>{
        timer=setTimeout(()=>resolve(null),Math.max(0,deadline-performance.now()));
        probes.set(requestId,{current,resolve});
        try{
          current.port.postMessage({v:1,kind:inspect?'local-agent.inspect':'local-agent.request',protocol:LOCAL_AGENT_PROTOCOL,
            requestId,taskId:row.taskId,action:'status',agent:'codex',workspaceId:row.workspaceId,
            conversationId:row.source.conversationId,returnMode:row.returnMode,
            ...(inspect?{originalRequestId:row.requestId}:{})});
        }catch{reject(fail('E_LOCAL_AGENT_UNAVAILABLE'));}
      });
    }finally{
      clearTimeout(timer);
      probes.delete(requestId);
    }
  }

  const isOneWayCreate=row=>row?.action==='create'&&row.returnMode==='none';
  async function inspect(message){
    const {requestId}=message;
    if(Object.keys(message).sort().join(',')!=='protocol,requestId,type'||!requestIdIsValid(requestId))
      throw fail('E_LOCAL_AGENT_SCHEMA');
    const epoch=sitePermissionEpoch;
    const row=await getRow(requestId);
    if(!isOneWayCreate(row))throw sourceError();
    const current=connection();
    await checkNative(current);
    assertSiteEpoch(epoch);
    if(!current.localAgentInspection)throw fail('E_LOCAL_AGENT_INSPECTION_UNSUPPORTED');
    const result=await readStatus(row,current,inspectionProbes,performance.now()+3500,true);
    await checkNative(current);
    assertSiteEpoch(epoch);
    if(!result||result.rejected||result.taskId!==row.taskId||row.threadId&&result.threadId!==row.threadId)
      throw fail('E_LOCAL_AGENT_OUTCOME_UNKNOWN');
    // This trusted read can resolve a lost terminal notification. It never
    // uses the web delivery path or persists the result text in the Browser.
    if(localAgentTerminal(result.status)&&result.status!=='outcome_unknown'){
      await transaction('readwrite',async tx=>{
        const latest=await tx.get(STORE,rowKey(requestId));
        assertSiteEpoch(epoch);assertConnection(current);
        if(!latest||latest.digest!==row.digest||latest.threadId&&latest.threadId!==result.threadId||
          latest.settled&&latest.status!=='outcome_unknown'||(latest.eventSeq??0)>(result.eventSeq??0))return;
        await putRow(tx,{...latest,status:result.status,threadId:result.threadId,turnId:result.turnId,
          eventSeq:result.eventSeq,settled:true,awaitingResult:false,delivery:'skipped'});
      });
    }
    assertSiteEpoch(epoch);assertConnection(current);
    return {requestId,taskId:row.taskId,status:result.status,threadId:result.threadId,output:result.output};
  }

  async function recordUnknown({requestId,connectionId}){
    await transaction('readwrite',async tx=>{
      const row=await tx.get(STORE,rowKey(requestId));
      if(row&&!row.settled&&row.connectionId===connectionId)
        await putRow(tx,{...row,status:'outcome_unknown',settled:true,awaitingResult:false,delivery:'skipped'});
    });
  }
  function forgetRequest(requestId){
    const tracked=pendingRequests.get(requestId);
    if(!tracked)return;
    pendingRequests.delete(requestId);
    clearTimeout(tracked.timer);
    tracked.finish?.();
  }
  function watchRequest(row,current){
    const {requestId}=row;
    const tracked={row,finish:development?.nativeStarted(),deadline:performance.now()+recoveryTimeoutMs};
    pendingRequests.set(requestId,tracked);
    const active=()=>pendingRequests.get(requestId)===tracked;
    const expire=async()=>{
      try{await recordUnknown(row);}
      finally{if(active())forgetRequest(requestId);}
    };
    if(!runActions.includes(row.action)){
      tracked.timer=setTimeout(()=>void expire().catch(()=>{}),receiptTimeoutMs);
      tracked.timer?.unref?.();
      return;
    }
    const schedule=()=>{
      tracked.timer=setTimeout(reconcile,statusPollMs);
      tracked.timer?.unref?.();
    };
    async function reconcile(){
      try{
        if(performance.now()>=tracked.deadline){await expire();return;}
        await checkNative(current);
        if(!active())return;
        const saved=await getRow(requestId);
        if(!tracked.reviewed&&!saved?.awaitingResult&&!['admitted','running'].includes(saved?.status))return;
        if(!active())return;
        const result=await readStatus(row,current,recoveryProbes,performance.now()+1500);
        if(!active())return;
        if(result?.taskId===row.taskId&&['completed','failed','interrupted','outcome_unknown'].includes(result.status)){
          const finish=development?.nativeStarted();
          try{await settle({requestId,kind:'local-agent.event'},result,current);}
          finally{finish?.();}
        }else if(result?.errorCode==='E_LOCAL_AGENT_AUTHORIZATION'||
          result?.errorCode==='E_LOCAL_AGENT_TASK_NOT_FOUND'&&['admitted','running'].includes((await getRow(requestId))?.status)){
          // A denied or missing read cannot determine whether a write ran.
          await expire();
        }
      }catch{/* The read is advisory. The original request is never resent. */}
      finally{if(active())schedule();}
    }
    schedule();
  }

  async function verifyDeliveryGrant(row,source,current){
    // The Host authorizes status against this exact scope and return mode,
    // including a final grant check when it writes the response.
    if(!['summary','full'].includes(row.returnMode)||grantProbes.size>=2||deliveryProbes.has(row.requestId))
      throw fail('E_LOCAL_AGENT_UNAVAILABLE');
    const deadline=performance.now()+1500;
    let timer;
    deliveryProbes.add(row.requestId);
    try{
      const expired=new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(fail('E_LOCAL_AGENT_UNAVAILABLE')),Math.max(0,deadline-performance.now()));
      });
      const proof=(async()=>{
        await assertSource(source);
        const response=await readStatus(row,current,grantProbes,deadline);
        if(!response||response.rejected||response.status==='outcome_unknown'||response.taskId!==row.taskId)
          throw fail('E_LOCAL_AGENT_UNAVAILABLE');
        await checkNative(current);
        await assertSource(source);
        assertConnection(current);
        if(performance.now()>=deadline)throw fail('E_LOCAL_AGENT_UNAVAILABLE');
      })();
      await Promise.race([proof,expired]);
    }finally{
      clearTimeout(timer);
      deliveryProbes.delete(row.requestId);
    }
  }

  async function authorizeDelivery(message,source,siteEpoch){
    if(Object.keys(message).sort().join(',')!=='protocol,requestId,type,witness'||!validWitness(message.witness)||
      !requestIdIsValid(message.requestId))
      throw fail('E_LOCAL_AGENT_SCHEMA');
    const row=await getRow(message.requestId);
    assertSiteEpoch(siteEpoch);
    if(!row||row.witness!==message.witness||row.delivery!=='attempted'||!sameDocument(row.source,source))throw sourceError();
    const current=connection();
    if(row.connectionId!==current.localAgentConnectionId)throw fail('E_LOCAL_AGENT_UNAVAILABLE');
    await checkNative(current);
    await verifyDeliveryGrant(row,source,current);
    return {allowed:true};
  }

  async function handle(message,sender,ensureConnection){
    if(development?.held)throw fail('E_LOCAL_AGENT_UNAVAILABLE');
    const siteEpoch=sitePermissionEpoch;
    const source=await captureSource(sender,message.type==='site-epoch');
    assertSiteEpoch(siteEpoch);
    if(message.type==='site-epoch'){
      if(Object.keys(message).sort().join(',')!=='protocol,type')throw fail('E_LOCAL_AGENT_SCHEMA');
      if(connection().localAgentSiteRevoked)throw fail('E_LOCAL_AGENT_UNAVAILABLE');
      return {siteEpoch};
    }
    if(message.type==='submit')return submit(message,source,ensureConnection,siteEpoch);
    if(message.type==='check-delivery')return authorizeDelivery(message,source,siteEpoch);
    if(message.type==='progress'){
      if(Object.keys(message).sort().join(',')!=='protocol,requestId,type,witness'||!validWitness(message.witness)||
        !requestIdIsValid(message.requestId))throw fail('E_LOCAL_AGENT_SCHEMA');
      const row=await getRow(message.requestId);
      assertSiteEpoch(siteEpoch);
      if(!row||row.witness!==message.witness||!sameDocument(row.source,source))throw sourceError();
      const {status,delivery,finished}=projectStatus(row,connection());
      return {status,delivery,finished};
    }
    throw fail('E_LOCAL_AGENT_SCHEMA');
  }
  async function reviewDisclosure(message,reviewDocument){
    const {type,requestId}=message;
    const read=type==='local-agent.disclosure.read';
    if(!requestIdIsValid(requestId)||Object.keys(message).sort().join(',')!==
      (read?'protocol,requestId,type':'allow,digest,protocol,requestId,type')||
      !read&&(!validWitness(message.digest)||typeof message.allow!=='boolean'))throw fail('E_LOCAL_AGENT_SCHEMA');
    const review=pendingDisclosures.get(requestId);
    if(!review)throw fail('E_LOCAL_AGENT_DISCLOSURE_EXPIRED');
    if(!read){
      if(review.document!==reviewDocument||message.digest!==review.digest)throw sourceError();
      if(!message.allow){review.resolve(false);return;}
    }
    await checkNative(review.current);
    await assertSource(review.row.source);
    assertConnection(review.current);
    if(pendingDisclosures.get(requestId)!==review)throw fail('E_LOCAL_AGENT_DISCLOSURE_EXPIRED');
    if(read){
      review.document=reviewDocument;
      return {text:review.text,digest:review.digest,url:review.row.source.url};
    }
    if(review.document!==reviewDocument)throw sourceError();
    review.resolve(true);
  }
  async function confirmDisclosure(row,current,text,digest){
    const {promise,resolve}=Promise.withResolvers();
    let timer;
    const review={row,current,text,digest,resolve(allowed){
      pendingDisclosures.delete(row.requestId);
      clearTimeout(timer);
      resolve(allowed);
    }};
    if(pendingDisclosures.size>=recentLimit)return false;
    pendingDisclosures.set(row.requestId,review);
    timer=setTimeout(()=>review.resolve(false),disclosureTimeoutMs);
    timer?.unref?.();
    return promise;
  }
  async function settle(packet,result,current){
    const row=await transaction('readwrite',async tx=>{
      const existing=await tx.get(STORE,rowKey(packet.requestId));
      assertConnection(current);
      if(!existing||existing.settled||existing.connectionId!==current.localAgentConnectionId||
        (result.taskId&&existing.taskId!==result.taskId)||
        (result.threadId&&existing.expectedThreadId&&result.threadId!==existing.expectedThreadId)||
        (result.turnId&&existing.expectedTurnId&&result.turnId!==existing.expectedTurnId)||
        (result.status==='steered'&&existing.action!=='steer')||
        (result.status==='interrupt_requested'&&existing.action!=='interrupt')||
        (result.eventSeq!==undefined&&existing.eventSeq!==undefined&&
          (result.eventSeq<existing.eventSeq||result.eventSeq===existing.eventSeq&&!existing.awaitingResult))||
        (existing.awaitingResult&&!localAgentTerminal(result.status))||
        (result.status==='admitted'&&existing.status==='running'))return null;
      // A mutation response can carry a terminal reference, including a summary.
      // The event or an authorized status reading carries the terminal payload.
      const awaitingResult=packet.kind==='local-agent.response'&&runActions.includes(existing.action)&&
        existing.returnMode!=='none'&&!result.rejected&&repairableStatuses.includes(result.status);
      const settled=!awaitingResult&&(localAgentTerminal(result.status)||existing.action==='status'&&packet.kind==='local-agent.response');
      const deliver=settled&&!result.rejected&&result.status!=='outcome_unknown'&&existing.returnMode!=='none';
      const next={...existing,status:result.status,settled,awaitingResult,
        ...(result.rejected&&result.status==='failed'?
          {rejection:rejectionStatus.get(result.errorCode)??'rejected'}:{}),
        ...(result.threadId?{threadId:result.threadId}:{}),...(result.turnId?{turnId:result.turnId}:{}),
        ...(result.eventSeq!==undefined?{eventSeq:result.eventSeq}:{}),
        ...(settled?{delivery:deliver?'attempted':'skipped'}:{})};
      await putRow(tx,next);
      return next;
    });
    if(!row?.settled)return;
    forgetRequest(row.requestId);
    if(row.delivery!=='attempted')return;
    activeDeliveries.set(row.requestId,'pending');
    let delivery='unknown';
    let deliveredReceiptDigest,deliveredMessageId;
    let completeConfirmation;
    try{
      await checkNative(current);
      await assertSource(row.source);
      const automaticRepairAvailable=Boolean(result.repairReceipt&&runActions.includes(row.action)&&
        repairableStatuses.includes(row.status)&&row.threadId&&row.turnId);
      const text=formatLocalAgentReceipt(row,{...result,threadId:row.threadId,turnId:row.turnId,automaticRepairAvailable});
      const digest=await digestUtf8(text.trim());
      assertConnection(current);
      if(row.returnMode==='full'&&result.output&&!await confirmDisclosure(row,current,text,digest)){
        delivery='refused';
        return;
      }
      await checkNative(current);
      await assertSource(row.source);
      assertConnection(current);
      if(automaticRepairAvailable){
        const {promise,resolve}=Promise.withResolvers();
        completeConfirmation=resolve;
        pendingReceipts.set(row.requestId,{digest,row,done:promise});
      }
      activeDeliveries.set(row.requestId,'attempted');
      const receipt=await messageTo(row.source,{type:'deliver',requestId:row.requestId,witness:row.witness,
        status:row.status,text});
      if(receipt?.sent===true&&receipt.userObserved===true&&validUserMessageId(receipt.messageId)){
        delivery='confirmed';deliveredReceiptDigest=digest;deliveredMessageId=receipt.messageId;
      }
      else if(receipt?.refused===true)delivery='refused';
    }catch{/* A missing page or receipt cannot justify replay. */}finally{
      try{
        await transaction('readwrite',async tx=>{
          const saved=await tx.get(STORE,rowKey(row.requestId));
          if(delivery==='confirmed'){
            try{assertConnection(current);}catch{delivery='unknown';}
          }
          await putRow(tx,{...saved,delivery,
            ...(delivery==='confirmed'?{deliveredReceiptDigest,deliveredMessageId}:{}),
            ...(delivery==='confirmed'&&completeConfirmation?{repairReceipt:result.repairReceipt}:{})});
        });
      }finally{
        activeDeliveries.delete(row.requestId);
        if(completeConfirmation){
          pendingReceipts.delete(row.requestId);
          completeConfirmation();
        }
      }
    }
  }
  function receive(packet){
    if(packet?.protocol!==LOCAL_AGENT_PROTOCOL)return false;
    const current=connection();
    if(packet.kind==='local-agent.source-check'){
      if(packet.v===1&&Object.keys(packet).sort().join(',')==='kind,nonce,protocol,requestId,v'&&
        requestIdIsValid(packet.requestId)&&requestIdIsValid(packet.nonce)&&isAvailable(current)&&!development?.held)
        void answerSourceCheck(packet,current).catch(()=>{});
      return true;
    }
    const probe=grantProbes.get(packet.requestId)??recoveryProbes.get(packet.requestId)??inspectionProbes.get(packet.requestId);
    if(probe){
      // Status probes have no persisted row and never enter receipt handling.
      if(packet.kind==='local-agent.response'){
        const original=probe.current;
        probe.resolve(isAvailable(current)&&!development?.held&&current.port===original.port&&
          current.generation===original.generation&&current.localAgentConnectionId===original.localAgentConnectionId?
          readLocalAgentPacket(packet):null);
      }
      return true;
    }
    if(!isAvailable(current)||development?.held)return true;
    const result=readLocalAgentPacket(packet);
    if(result){
      const finish=development?.nativeStarted();
      void settle(packet,result,current).catch(()=>{}).finally(()=>finish?.());
    }
    return true;
  }
  function disconnected(){
    for(const review of pendingDisclosures.values())review.resolve(false);
    for(const [requestId,{row}] of pendingRequests){
      forgetRequest(requestId);
      void recordUnknown(row).catch(()=>{});
    }
    for(const probes of [grantProbes,recoveryProbes,inspectionProbes]){
      for(const {resolve} of probes.values())resolve(null);
      probes.clear();
    }
  }
  function projectStatus(row,current){
    let status=row.rejection??row.status,finished=Boolean(row.settled);
    if(!finished){
      if(!isAvailable(current)||current.localAgentConnectionId!==row.connectionId){status='outcome_unknown';finished=true;}
      else if(status==='outcome_unknown'&&pendingRequests.get(row.requestId)?.dispatched)status='waitingForHost';
    }
    let delivery=row.delivery;
    if(row.returnMode==='none'||finished&&!row.settled)delivery='skipped';
    else if(pendingDisclosures.has(row.requestId))delivery='reviewRequired';
    else if(delivery==='attempted')delivery=activeDeliveries.get(row.requestId)??
      (pendingRequests.has(row.requestId)?'attempted':'unknown');
    return {status,delivery,finished:finished&&!['pending','attempted','reviewRequired'].includes(delivery)};
  }
  async function recentStatus(){
    const rows=await transaction('readonly',async tx=>{
      const ids=await tx.get(STORE,recentKey)??[];
      return Promise.all(ids.slice(0,recentLimit).map(id=>tx.get(STORE,rowKey(id))));
    });
    const current=connection();
    return rows.filter(Boolean).map(row=>{
      const {status,delivery}=projectStatus(row,current);
      return {requestId:row.requestId,status,delivery,
        ...(isOneWayCreate(row)&&['completed','outcome_unknown'].includes(status)?{inspect:true}:{}),
        ...(row.eventSeq!==undefined?{eventSeq:row.eventSeq}:{})};
    });
  }
  return {handle,receive,disconnected,recentStatus,reviewDisclosure,inspect,sitePermissionRevoked(){sitePermissionEpoch=crypto.randomUUID();disconnected();}};
}
