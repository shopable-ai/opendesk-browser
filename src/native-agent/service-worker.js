import {AGENT_VERSION,AGENT_HOST,AGENT_LEDGER_KEY,AGENT_ENABLED_KEY,AGENT_LAST_CONNECTED_AT_KEY,AGENT_MAX_LEDGER,AGENT_MAX_BYTES,
  AGENT_MUTATIONS,AGENT_CONFIG_PROTOCOL,AgentBridgeError,agentValidateRequest,agentDigest} from './protocol.js';
import {createLocalProjectService} from './local-project-service.js';
import {createWorkflowAIService} from './workflow-ai-service.js';
import {createFileWorkspaceService} from './file-workspace-service.js';
import {installChatGPTFilesService} from '../../projects/webflow/trusted/chatgpt-files-service.js';
import {installChatGPTImageService} from '../../projects/webflow/trusted/chatgpt-images.js';
import {createManagedServiceClient} from './managed-service-client.js';
import {SIDEPANEL_DOCUMENT_PATH,toolDocumentIdentity} from '../tool-document-url.js';
import {resolveToolSender} from '../environment.js';
import {createLocalAgentBrowserService,LOCAL_AGENT_NATIVE_VERSION} from './local-agent-service.js';
import {CHATGPT_ORIGIN,LOCAL_AGENT_PROTOCOL} from './local-agent-command.js';

const affectsChatGPT=permissions=>permissions?.origins?.some(origin=>origin==='<all_urls>'||
  /^(?:https|\*):\/\/(?:\*|(?:\*\.)?chatgpt\.com)\//.test(origin));

// Durable admission fence for optional external callers, NOT a second executor.
export function createNativeAgentService({api=globalThis.chrome,hostPorts=new Map(),development,storage}={}) {
  let enabled=false,port=null,ready=false,disposed=false,generation=0,settingsGeneration=0,workflowAiVersion=0,localAgentVersion=0,lastConnectedAt=null;
  let localAgentConnectionId=null,localAgentSiteRevoked=false,localAgentInspection=false;
  let nativeConnectionId=null;
  let localAgentRegrantVersion=0,localAgentRegrant=null;
  let connectionAttempt=Promise.resolve(),settleConnection=()=>{},chatGPTFiles=null,chatGPTImages=null;
  const pending=new Map(),store=api.storage.local;
  const localAgent=createLocalAgentBrowserService({api,storage,development,
    connection:()=>({enabled,ready,port,generation,localAgentVersion,localAgentConnectionId,localAgentSiteRevoked,localAgentInspection})});
  const workflowAI=createWorkflowAIService({api,hostPorts,
    connection:()=>({enabled,ready,port,generation,workflowAiVersion}),
    enable:host=>enableRegisteredHost(host),refresh:async()=>{await initial;if(enabled&&!port)connect();}});
  const files=createFileWorkspaceService({api,connection:()=>({enabled,ready,port,generation}),
    onChange:({connected}={})=>{api.runtime.sendMessage?.({protocol:AGENT_CONFIG_PROTOCOL,type:'files.changed',connected}).catch?.(()=>{});}});
  const projects=createLocalProjectService({api,hostPorts,connection:()=>({enabled,ready,port,generation}),files});
  const managedServices=createManagedServiceClient({api,connection:()=>({enabled,ready,port,generation}),development});
  const sequences={ledger:Promise.resolve(),settings:Promise.resolve()};
  function exclusive(action,key='ledger') {
    const next=sequences[key].then(action);
    sequences[key]=next.catch(()=>{});
    return next;
  }
  const writeEnabled=(value,intent)=>exclusive(()=>{
    if(value&&(disposed||intent!==settingsGeneration))throw new AgentBridgeError('E_PERMISSION');
    return store.set({[AGENT_ENABLED_KEY]:value});
  },'settings');
  const live=()=>[...hostPorts.values()].filter(p=>typeof p?.registrationId==='string');
  function hostFor(params) {
    const id=params?.registrationId,registered=live();
    if(id!==undefined&&(typeof id!=='string'||!id))throw new AgentBridgeError('E_SCHEMA');
    const matches=id?registered.filter(p=>p.registrationId===id):registered;
    if(!matches.length)throw new AgentBridgeError('E_HOST_NOT_READY');
    if(matches.length!==1)throw new AgentBridgeError('E_HOST_AMBIGUOUS');
    return matches[0];
  }
  const ledger=async()=>{
    const entries=(await store.get(AGENT_LEDGER_KEY))[AGENT_LEDGER_KEY];
    return entries&&typeof entries==='object'&&!Array.isArray(entries)?entries:{};
  };
  const error=(e)=>({code:e?.code||'E_EFFECT_UNKNOWN',message:e?.message||'E_EFFECT_UNKNOWN',
    outcome:e?.outcome||'FAILED_CONFIRMED'});
  const response=(requestId,data)=>({v:AGENT_VERSION,kind:'response',requestId,...data});
  const normalize=(id,msg)=>response(id,msg?.error?{error:msg.error}:{result:msg.result});
  async function reserve(req,host) {
    const digest=await agentDigest({method:req.method,params:req.params,registrationId:host.registrationId});
    return exclusive(async()=>{
      const rows=await ledger(),previous=Object.hasOwn(rows,req.requestId)?rows[req.requestId]:null;
      if(previous) {
        if(previous.digest!==digest)throw new AgentBridgeError('E_REQUEST_CONFLICT');
        return previous;
      }
      if(Object.keys(rows).length>=AGENT_MAX_LEDGER)throw new AgentBridgeError('E_LIMIT');
      await store.set({[AGENT_LEDGER_KEY]:{...rows,[req.requestId]:{digest,method:req.method,registrationId:host.registrationId,state:'OUTCOME_UNKNOWN',
        createdAt:Date.now()}}});
      return null;
    });
  }
  async function finalize(req,reply) {
    await exclusive(async()=>{
      const rows=await ledger(),entry=Object.hasOwn(rows,req.requestId)?rows[req.requestId]:null;
      if(!entry||entry.state!=='OUTCOME_UNKNOWN')return;
      const updated={...entry,
        state:reply.error?(reply.error.outcome==='OUTCOME_UNKNOWN'?'OUTCOME_UNKNOWN':'FAILED_CONFIRMED'):'ACKNOWLEDGED',
        ...(reply.result?.runId?{runId:reply.result.runId}:{}),
        ...(reply.result?.previewId?{previewId:reply.result.previewId}:{}),
        ...(reply.error?.outcome==='OUTCOME_UNKNOWN'?{}:{reply}),
        updatedAt:Date.now()};
      await store.set({[AGENT_LEDGER_KEY]:{...rows,[req.requestId]:updated}});
    });
  }
  async function readAdmission(params){
    const keys=['registrationId','admissionRequestId','admissionMethod','requestDigest'];
    if(Object.keys(params).length!==keys.length||keys.some(k=>typeof params[k]!=='string')||
      !/^[A-Za-z0-9._:-]{1,100}$/.test(params.admissionRequestId)||!['run.start','page.preview'].includes(params.admissionMethod)||
      !/^[a-f0-9]{64}$/.test(params.requestDigest))throw new AgentBridgeError('E_SCHEMA');
    const rows=await ledger(),entry=Object.hasOwn(rows,params.admissionRequestId)?rows[params.admissionRequestId]:null;
    const identity={format:'opendesk.native-admission.v1',...params,hostAvailable:live().some(host=>host.registrationId===params.registrationId)};
    if(!entry)return {...identity,state:'NOT_FOUND'};
    if(entry.registrationId!==params.registrationId||entry.method!==params.admissionMethod||entry.digest!==params.requestDigest)throw new AgentBridgeError('E_PERMISSION');
    if(!['OUTCOME_UNKNOWN','ACKNOWLEDGED','FAILED_CONFIRMED'].includes(entry.state))throw new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN');
    if(entry.state!=='ACKNOWLEDGED')return {...identity,state:entry.state,...(entry.reply?.error?{error:entry.reply.error}:{})};
    const result=entry.reply?.result;if(!result)throw new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN');
    const allowed=entry.method==='run.start'?['runId','state','sourceKind','revision','target','executionTarget']:['kind','previewId','sourceHash','target','state','durable','managedUI','bindingId'];
    return {...identity,state:entry.state,admission:Object.fromEntries(allowed.filter(key=>Object.hasOwn(result,key)).map(key=>[key,result[key]]))};
  }
  async function assertRun(runId,host,preview=false) {
    if(typeof runId!=='string'||!runId)throw new AgentBridgeError('E_SCHEMA');
    // A run is owned by the exact registered Sidebar Host that admitted it.
    if(!Object.values(await ledger()).some(x=>x.method===(preview?'page.preview':'run.start')&&x[preview?'previewId':'runId']===runId&&
      x.registrationId===host.registrationId&&x.state==='ACKNOWLEDGED'))
      throw new AgentBridgeError('E_PERMISSION');
  }
  function dispatch(host,req) {
    // External request IDs may be reused by reads after reconnect. The Host ACK
    // must identify this exact dispatch, while the CLI still receives its own ID.
    const dispatchId=crypto.randomUUID();
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{
        pending.delete(dispatchId);
        reject(new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN'));
      },135000);
      pending.set(dispatchId,{host,resolve,reject,timeout});
      try{host.postMessage({type:'native-agent.request',registrationId:host.registrationId,
        request:{...req,dispatchId}});}
      catch{
        clearTimeout(timeout);pending.delete(dispatchId);
        reject(new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN'));
      }
    });
  }
  function acceptHostResponse(from,msg) {
    if(msg?.type!=='native-agent.response'||typeof msg.requestId!=='string')return false;
    const item=pending.get(msg.requestId);
    if(!item||item.host!==from||msg.registrationId!==from.registrationId)return true;
    pending.delete(msg.requestId);clearTimeout(item.timeout);
    if(Object.hasOwn(msg,'result')===Object.hasOwn(msg,'error'))
      item.reject(new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN'));
    else item.resolve(msg);
    return true;
  }
  function assertConnection(source,epoch) {
    if(disposed||!enabled)throw new AgentBridgeError('E_PERMISSION');
    if(!ready||port!==source||generation!==epoch)throw new AgentBridgeError('E_NATIVE_NOT_READY');
  }
  function invalidateConnection() {
    settleConnection();
    generation++;
    const old=port;port=null;ready=false;workflowAiVersion=0;localAgentVersion=0;
    localAgentConnectionId=null;localAgentInspection=false;
    nativeConnectionId=null;
    localAgentSiteRevoked=false;
    localAgentRegrantVersion=0;localAgentRegrant=null;
    localAgent.disconnected();
    projects.disconnected();workflowAI.disconnected();
    files.disconnected();
    managedServices.disconnected();
    for(const [id,item] of pending) {
      clearTimeout(item.timeout);item.reject(new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN'));
      pending.delete(id);
    }
    return old;
  }
  async function handle(req,source,epoch) {
    agentValidateRequest(req);
    assertConnection(source,epoch);
    if(req.method==='bridge.status')return {extensionId:api.runtime.id,bridgeVersion:AGENT_VERSION,
      nativeConnected:ready,enabled,hostRegistrations:live().map(p=>p.registrationId)};
    if(req.method==='request.get'){
      if(!await api.permissions.contains({permissions:['nativeMessaging']}))throw new AgentBridgeError('E_PERMISSION');
      assertConnection(source,epoch);
      const result=await readAdmission(req.params);assertConnection(source,epoch);return result;
    }
    const host=hostFor(req.params);
    if(req.method==='run.get'||req.method==='run.stop')await assertRun(req.params.runId,host);
    if(req.method==='page.get'||req.method==='page.dispose')await assertRun(req.params.previewId,host,true);
    if(AGENT_MUTATIONS.includes(req.method)) {
      const old=await reserve(req,host);
      if(old) {
        assertConnection(source,epoch);
        if(old.reply)return normalize(req.requestId,old.reply);
        throw new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN');
      }
    }
    try {
      const granted=await api.permissions.contains({permissions:['nativeMessaging']});
      assertConnection(source,epoch);
      if(!granted)throw new AgentBridgeError('E_PERMISSION');
    }catch(e){
      // Reservation alone has no business effect. Persist its confirmed rejection
      // so a reconnect cannot turn this old admission into a first dispatch.
      if(AGENT_MUTATIONS.includes(req.method))try{await finalize(req,{error:error(e)});}catch{}
      throw e;
    }
    const reply=await dispatch(host,req);
    if(AGENT_MUTATIONS.includes(req.method)) {
      // The Host may have performed an action even if the ACK cannot be made durable.
      // Do not misreport a storage failure after dispatch as FAILED_CONFIRMED.
      try {await finalize(req,reply);}
      catch {throw new AgentBridgeError('E_EFFECT_UNKNOWN',undefined,'OUTCOME_UNKNOWN');}
    }
    return normalize(req.requestId,reply);
  }
  async function receive(req,source) {
    const id=typeof req?.requestId==='string'?req.requestId:'';
    let reply;
    const finish=development?.nativeStarted();
    try {
      if(development?.held)throw new AgentBridgeError('E_DEV_RELOADING','开发更新正在核对空闲宿主；原生请求未执行');
      const data=await handle(req,source,generation);
      reply=data?.kind==='response'?data:response(id,{result:data});
    }catch(e){reply=response(id,{error:error(e)});}finally{finish?.();}
    if(new TextEncoder().encode(JSON.stringify(reply)).length>AGENT_MAX_BYTES)
      reply=response(id,{error:{code:'E_RESULT_LIMIT',message:'Native result exceeds 60 KiB; inspect the original run in OpenDesk. The program was not repeated.',outcome:'FAILED_CONFIRMED',...(req.params?.runId?{runId:req.params.runId}:{})}});
    if(port===source&&ready)try{source.postMessage(reply);}catch{}
  }
  function revokeLocalAgent(connected){
    try{connected.postMessage({v:AGENT_VERSION,kind:'local-agent.revoke',protocol:LOCAL_AGENT_PROTOCOL});}
    catch{localAgentRegrantVersion=0;}
  }
  async function hasChatGPTPermission(){
    try{return await api.permissions.contains({origins:[CHATGPT_ORIGIN+'/*']})===true;}
    catch{return false;}
  }
  async function requestLocalAgentRegrant(connected,regrant){
    if(localAgentVersion!==LOCAL_AGENT_NATIVE_VERSION||localAgentRegrantVersion!==1){localAgentRegrant=null;return;}
    const permitted=await hasChatGPTPermission();
    if(port!==connected||localAgentRegrant!==regrant)return;
    if(!permitted){localAgentRegrant=null;return;}
    regrant.requestId=crypto.randomUUID();
    try{connected.postMessage({v:AGENT_VERSION,kind:'local-agent.regrant',protocol:LOCAL_AGENT_PROTOCOL,requestId:regrant.requestId});}
    catch{localAgentRegrant=null;revokeLocalAgent(connected);}
  }
  async function acknowledgeLocalAgentRegrant(connected,message){
    const regrant=localAgentRegrant;
    if(message.v!==AGENT_VERSION||message.protocol!==LOCAL_AGENT_PROTOCOL||
      Object.keys(message).sort().join(',')!=='kind,protocol,requestId,v'||
      !regrant?.requestId||message.requestId!==regrant.requestId||regrant.acknowledged)return;
    regrant.acknowledged=true;
    const permitted=await hasChatGPTPermission();
    if(port!==connected||localAgentRegrant!==regrant)return;
    localAgentRegrant=null;
    if(!permitted){revokeLocalAgent(connected);return;}
    localAgentConnectionId=crypto.randomUUID();
    localAgentSiteRevoked=false;
  }
  function connect() {
    if(disposed||!enabled||port)return;
    let connected;
    try{connected=api.runtime.connectNative(AGENT_HOST);}catch{return;}
    connectionAttempt=new Promise(resolve=>{settleConnection=resolve;});
    port=connected;generation++;
    connected.onMessage.addListener(msg=>{
      if(port!==connected)return;
      if(msg?.v===AGENT_VERSION&&msg.kind==='hello'&&!ready) {
        nativeConnectionId=typeof msg.connectionId==='string'&&/^[a-f0-9]{32}$/.test(msg.connectionId)?msg.connectionId:null;
        workflowAiVersion=msg.workflowAiVersion===1?1:0;
        localAgentVersion=msg.localAgentVersion===LOCAL_AGENT_NATIVE_VERSION?LOCAL_AGENT_NATIVE_VERSION:0;
        localAgentInspection=Boolean(localAgentVersion&&msg.localAgentInspectionVersion===1);
        localAgentRegrantVersion=msg.localAgentRegrantVersion===1?1:0;
        if(localAgentVersion&&!localAgentSiteRevoked)localAgentConnectionId=crypto.randomUUID();
        ready=true;
        files.negotiate(msg.localFilesVersion);
        managedServices.negotiate(msg.managedServicesVersion);
        projects.negotiateSource(msg.localDevSourceVersion);
        try{connected.postMessage({v:AGENT_VERSION,kind:'welcome',extensionId:api.runtime.id,
          extensionVersion:api.runtime.getManifest().version,localDevVersion:1,localDevMultiVersion:msg.localDevMultiVersion===1?1:0,localFilesVersion:1,
          ...(workflowAiVersion===1?{workflowAiVersion:1}:{}),
          ...(localAgentVersion?{localAgentVersion}:{}),
          ...(msg.managedServicesVersion===1?{managedServicesVersion:1}:{}),
          ...(msg.localDevAccessVersion===1?{localDevAccessVersion:1}:{}),
          ...(msg.localDevSourceVersion===1?{localDevSourceVersion:1}:{})});
         if(localAgentVersion&&localAgentSiteRevoked)revokeLocalAgent(connected);
         if(localAgentRegrant)void requestLocalAgentRegrant(connected,localAgentRegrant);
         // Confirm the transport handshake before recording any connection history.
         lastConnectedAt=Date.now();
         void store.set({[AGENT_LAST_CONNECTED_AT_KEY]:lastConnectedAt}).catch(()=>{});
         settleConnection();
        }catch{connected.disconnect();}
        projects.publish();workflowAI.publish();
      }else if(ready&&msg?.kind==='local-agent.regranted'){
        void acknowledgeLocalAgentRegrant(connected,msg);
      }else if(ready&&localAgent.receive(msg)){ /* fixed ChatGPT Desktop protocol */ }
      else if(ready&&workflowAI.receive(msg)){ /* isolated workflow AI protocol */ }
      else if(ready&&projects.receive(msg)){ /* read-only project transport */ }
      else if(ready&&files.receive(msg)){ /* trusted file workspace transport */ }
      else if(ready&&managedServices.receive(msg)){ /* fixed SW service transport */ }
      else if(ready&&msg?.kind==='request')void receive(msg,connected);
      else connected.disconnect();
    });
    connected.onDisconnect.addListener(()=>{
      if(port===connected)invalidateConnection();
    });
  }
  const initial=(async()=>{
    const intent=settingsGeneration;
    // The timestamp is local metadata, not a credential or a permission grant.
    try{
      const previous=await store.get(AGENT_LAST_CONNECTED_AT_KEY);
      const value=previous?.[AGENT_LAST_CONNECTED_AT_KEY];
      if(Number.isSafeInteger(value)&&value>0)lastConnectedAt=value;
    }catch{/* Connection remains available even if history cannot be read. */}
    const configuration=await store.get(AGENT_ENABLED_KEY);
    const granted=configuration[AGENT_ENABLED_KEY]===true&&
      await api.permissions.contains({permissions:['nativeMessaging']});
    if(disposed||intent!==settingsGeneration)return;
    enabled=granted;
    if(enabled)connect();
  })();
  initial.catch(()=>{});
  async function enableRegisteredHost(host) {
    await initial;
    if(!live().includes(host))throw new AgentBridgeError('E_OWNER');
    const intent=++settingsGeneration;
    const granted=await api.permissions.contains({permissions:['nativeMessaging']});
    if(disposed||intent!==settingsGeneration||!live().includes(host))throw new AgentBridgeError('E_PERMISSION');
    if(!granted)throw new AgentBridgeError('E_PERMISSION_REQUIRED');
    await writeEnabled(true,intent);
    if(disposed||intent!==settingsGeneration||!live().includes(host))throw new AgentBridgeError('E_PERMISSION');
    enabled=true;connect();workflowAI.publish();
  }
  async function handleSettings(msg,sender) {
    const receivedSettingsGeneration=settingsGeneration;
    // Only navigation via an opaque workspaceId is allowed. This is not an authorization token.
    let workspacePage=false;
    try{
      const url=new URL(sender?.url),keys=[...url.searchParams.keys()];
      workspacePage=sender?.id===api.runtime.id&&url.protocol==='chrome-extension:'&&url.host===api.runtime.id&&
        url.pathname==='/native-agent/workspace.html'&&!url.hash&&
        (keys.length===0||keys.length===2&&new Set(keys).size===2&&
          keys.includes('sourceId')&&keys.includes('previewIntent')&&
          /^source-[a-f0-9]{24}$/.test(url.searchParams.get('sourceId')||'')&&
          /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(url.searchParams.get('previewIntent')||'')||keys.length===1&&(
          keys[0]==='workspaceId'&&
            /^workspace-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(url.searchParams.get('workspaceId')||'')||
          keys[0]==='sourceId'&&/^source-[a-f0-9]{24}$/.test(url.searchParams.get('sourceId')||'')))&&
        typeof sender.documentId==='string'&&sender.documentId.length>0&&
        (sender.frameId===undefined||sender.frameId===0);
    }catch{}
    if(workspacePage){
      await initial;
      if(msg?.type==='files.state'){
        if(enabled&&!port)connect();
        return {...files.state(),nativeConnected:ready,enabled};
      }
      if(msg?.type==='files.request')return files.request(msg.method,msg.params,{sessionId:msg.expectedSessionId});
      throw new AgentBridgeError('E_CAPABILITY');
    }
    // The trusted Side Panel may read and manage the same Native connection.
    // Its exact packaged URL and top-level document identity are required;
    // installed sandbox tools, content scripts and foreign frames cannot use it.
    const panelRoute=toolDocumentIdentity(api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH),sender?.url);
    if(panelRoute&&!panelRoute.hasLocator&&sender?.documentId===undefined){
      // Chrome omits documentId/frameId for real Side Panel messages. Reuse
      // the unique native SIDE_PANEL context proof, never a caller payload.
      try{sender=await resolveToolSender(api,sender);}
      catch{throw new AgentBridgeError('E_OWNER');}
    }
    const trustedDocument=sender?.id===api.runtime.id&&
      typeof sender.documentId==='string'&&sender.documentId.length>0&&
      !sender.incognito&&!sender.tab?.incognito&&
      (!sender.documentLifecycle||sender.documentLifecycle==='active')&&
      (sender.frameId===undefined||sender.frameId===0);
    // Section links stay in the same packaged document. Queries and alternate
    // paths still fail the exact URL comparison; a fragment grants no authority.
    const optionsSender=trustedDocument&&typeof sender.url==='string'&&
      sender.url.split('#',1)[0]===api.runtime.getURL('native-agent/settings.html');
    const panelIdentity=trustedDocument?toolDocumentIdentity(
      api.runtime.getURL(SIDEPANEL_DOCUMENT_PATH),sender.url):null;
    // Scheduled runners are never a human-facing authorization surface.
    const panelSender=Boolean(panelIdentity&&!panelIdentity.scheduledRunner);
    if(!optionsSender&&!panelSender)throw new AgentBridgeError('E_OWNER');
    await initial;
    if(msg?.type==='local-agent.recent'){
      if(!optionsSender)throw new AgentBridgeError('E_OWNER');
      if(Object.keys(msg).length!==2)throw new AgentBridgeError('E_SCHEMA');
      return localAgent.recentStatus();
    }
    if(msg?.type==='local-agent.inspect'){
      if(!optionsSender||development?.held)throw new AgentBridgeError('E_OWNER');
      return localAgent.inspect(msg);
    }
    if(msg?.type==='local-agent.workspaces'){
      if(!optionsSender||development?.held)throw new AgentBridgeError('E_OWNER');
      if(Object.keys(msg).length!==2)throw new AgentBridgeError('E_SCHEMA');
      const result=await files.request('workspaces.list');
      return result.workspaces.filter(row=>row.access==='read-write').map(({workspaceId,name})=>({workspaceId,name}));
    }
    if(msg?.type==='local-agent.disclosure.read'||msg?.type==='local-agent.disclosure.decide'){
      if(!optionsSender||development?.held)throw new AgentBridgeError('E_OWNER');
      return localAgent.reviewDisclosure(msg,sender.documentId);
    }
    if(msg?.type==='status') {
      // A trusted Options read is also a bounded, read-only discovery trigger:
      // OpenDesk may have been installed AFTER the extension was enabled.
      // Never request permissions here or issue script/RunHost mutations.
      if(enabled&&!port)connect();
      // connectNative returns a Port before Chrome reports an absent Host.
      // Let that attempt settle before presenting a fresh connecting snapshot.
      if(port&&!ready){
        let timer;
        await Promise.race([connectionAttempt,new Promise(resolve=>{timer=setTimeout(resolve,250);})]);
        clearTimeout(timer);
      }
      return {enabled,nativeConnected:ready,connecting:enabled&&!!port&&!ready,hostCount:live().length,
        extensionId:api.runtime.id,bridgeVersion:AGENT_VERSION,lastConnectedAt,
        ...(optionsSender&&ready&&nativeConnectionId?{nativeConnectionId}:{}),
        requiresReload:enabled&&!ready&&typeof api.runtime.connectNative!=='function'};
    }
    if(msg?.type==='enable') {
      if(receivedSettingsGeneration!==settingsGeneration)throw new AgentBridgeError('E_PERMISSION');
      const intent=++settingsGeneration;
      const granted=await api.permissions.contains({permissions:['nativeMessaging']});
      if(disposed||intent!==settingsGeneration)throw new AgentBridgeError('E_PERMISSION');
      if(!granted)
        throw new AgentBridgeError('E_PERMISSION_REQUIRED');
      await writeEnabled(true,intent);
      if(disposed||intent!==settingsGeneration)throw new AgentBridgeError('E_PERMISSION');
      enabled=true;connect();
      return {enabled,nativeConnected:ready};
    }
    if(msg?.type==='disable') {
      settingsGeneration++;enabled=false;invalidateConnection()?.disconnect();
      await writeEnabled(false);
      return {enabled:false,nativeConnected:false};
    }
    throw new AgentBridgeError('E_CAPABILITY');
  }
  const onRemoved=permissions=>{
    // Chrome can report a broader removed match pattern than the exact site.
    if(affectsChatGPT(permissions)){
      const original=port;
      const notify=original&&ready&&(localAgentConnectionId||localAgentRegrant?.requestId);
      localAgentSiteRevoked=Boolean(original);
      localAgentConnectionId=null;
      localAgentRegrant=null;
      localAgent.sitePermissionRevoked();
      if(notify)revokeLocalAgent(original);
    }
    if(!permissions?.permissions?.includes('nativeMessaging'))return;
    settingsGeneration++;enabled=false;invalidateConnection()?.disconnect();
    writeEnabled(false).catch(()=>{});
  };
  const onAdded=permissions=>{
    if(!port||!localAgentSiteRevoked||localAgentRegrant||!affectsChatGPT(permissions))return;
    localAgentRegrant={};
    if(ready)void requestLocalAgentRegrant(port,localAgentRegrant);
  };
  api.permissions.onRemoved?.addListener(onRemoved);
  api.permissions.onAdded?.addListener(onAdded);
  return {ready:initial,handleSettings,acceptHostResponse,managedServices,
    handleLocalAgent:(message,sender)=>localAgent.handle(message,sender,async()=>{
      await initial;
      if(enabled&&!port)connect();
      if(port&&!ready){
        let timer;
        try{await Promise.race([connectionAttempt,new Promise(resolve=>{timer=setTimeout(resolve,2000);})]);}
        finally{clearTimeout(timer);}
      }
    }),
    installChatGPTFiles(){
      if(!chatGPTFiles)chatGPTFiles=installChatGPTFilesService({api,development,files:{
        state:async()=>{await initial;if(enabled&&!port)connect();return files.state();},request:files.request}});
      return chatGPTFiles;
    },
    installChatGPTImages(){
      if(!chatGPTImages)chatGPTImages=installChatGPTImageService({api,development,files:{
        state:async()=>{await initial;if(enabled&&!port)connect();return files.state();},request:files.request}});
      return chatGPTImages;
    },
    acceptHostRequest:(host,message)=>workflowAI.acceptHostRequest(host,message)||projects.acceptHostRequest(host,message),
    dropHost(host){workflowAI.dropHost(host);projects.dropHost(host);},dispose() {
    settingsGeneration++;disposed=true;enabled=false;chatGPTFiles?.dispose();chatGPTImages?.dispose();invalidateConnection()?.disconnect();
    api.permissions.onRemoved?.removeListener(onRemoved);
    api.permissions.onAdded?.removeListener(onAdded);
  }};
}
