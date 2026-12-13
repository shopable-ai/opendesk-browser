import {builtinIdentity} from '../../../src/libs/identity.js';
import {loadBuiltinWorkerSource} from '../../../src/libs/loader.js';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {assertWebFlowV2Binding,webFlowV2ReviewedEntry} from '../../../src/native-agent/webflow-v2-entry.js';
import {OPTIONAL_TASK_RELEASES,taskRemovalKey} from '../../../src/platform/tasks/builtin-releases.js';
import {installedKey,taskKey,taskScriptId} from '../../../src/platform/tasks/contract.js';
import {assertInstalledTask,initializeWorkerTaskCatalog} from '../../../src/platform/tasks/service.js';
import {DEFAULT_PREINSTALL_STORE,validDefaultPreinstallMarker} from '../../../src/sidebar-tools/preinstall-intent.js';
import {MARKET_PROVENANCE_STORE,requireCompleteInstalledSidebarTools} from '../../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE,requirePendingToolCleanups,
  requireToolEnableRecords,requireToolRevocationEpochs} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';
import {readScriptBindings} from './script-bindings.js';

export {readScriptBindings};

const appId='webflow';
const origin='https://chatgpt.com';
const taskId='chatgpt.conversation.create';
const failed=(error,fallback)=>({state:'failed',code:error?.code||fallback});

export const WEBFLOW_REGISTRATION_KEYS=Object.freeze([SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,
  TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE]);

export async function readWebFlowApplication(api,{includeInstallation=false}={}){
  try{
    const saved=await api.storage.local.get([...WEBFLOW_REGISTRATION_KEYS,MARKET_PROVENANCE_STORE,DEFAULT_PREINSTALL_STORE]);
    const tool=requireCompleteInstalledSidebarTools(saved[SIDEBAR_TOOL_STORE]).find(row=>row.id===appId);
    const enabled=requireToolEnableRecords(saved[SIDEBAR_TOOL_ENABLE_STORE])[appId]!==false;
    if(Object.hasOwn(requirePendingToolCleanups(saved[TOOL_CLEANUP_STORE]),appId))
      return {state:'removal-pending',code:'E_TOOL_CLEANUP_PENDING'};
    if(!enabled)return {state:'disabled',...(tool?{version:tool.version}:{}),code:'E_TOOL_DISABLED'};
    if(tool){
      const result={state:'registered',version:tool.version};
      if(includeInstallation)result.installEpoch=requireToolRevocationEpochs(saved[TOOL_REVOCATION_EPOCHS_STORE])[appId];
      return result;
    }
    // The installer and remover both establish epochs. Only the cleanup
    // record above proves a pending removal.
    const provenance=saved[MARKET_PROVENANCE_STORE];
    if(provenance!==undefined&&(!provenance||typeof provenance!=='object'||Array.isArray(provenance)))
      return {state:'failed',code:'E_STORAGE_CORRUPT'};
    if(Object.hasOwn(provenance??{},appId))
      return {state:'attention',code:'E_WEBFLOW_REGISTRY_MISSING'};
    if(Object.hasOwn(requireToolRevocationEpochs(saved[TOOL_REVOCATION_EPOCHS_STORE]),appId))
      return {state:'attention',code:'E_WEBFLOW_INSTALL_HISTORY_UNKNOWN'};
    const value=saved[DEFAULT_PREINSTALL_STORE];
    const marker=value===undefined?null:validDefaultPreinstallMarker(value);
    return {state:'missing',code:'E_WEBFLOW_NOT_REGISTERED',bootstrap:marker?.state??'not-requested'};
  }catch(error){return failed(error,'E_WEBFLOW_REGISTRY');}
}

// Discovery is limited to the settings snapshot. Admission always looks up
// the requested logical ID directly and verifies its installed package again.
async function bindingIds(storage,namespace){
  const ids=new Set(readScriptBindings().map(row=>row.scriptId));
  if(storage)await storage.transaction(['frameworkKV'],'readonly',async tx=>{
    const collect=row=>{
      if(row?.tag==='task-installed-v1'&&row.namespace===namespace)ids.add(row.taskId);
    };
    if(!tx.scanEntries){
      for(const row of await tx.all('frameworkKV'))collect(row);
      return;
    }
    let afterKey;
    for(;;){
      const batch=await tx.scanEntries('frameworkKV',{prefix:'task-installed:',afterKey,limit:128});
      for(const {value} of batch)collect(value);
      if(batch.length<128)break;
      afterKey=batch.at(-1).key;
    }
  });
  return [...ids];
}

async function readTask(storage,namespace,environment,catalog,scriptId){
  try{
    return await storage.transaction(['frameworkKV'],'readonly',async tx=>{
      const task=await tx.get('frameworkKV',installedKey(namespace,scriptId));
      if(!task){
        if(await tx.get('frameworkKV',taskRemovalKey(namespace,scriptId)))
          return {state:'removed',code:'E_TASK_REMOVED'};
        if(scriptId!==taskId)return {state:'missing',code:'E_TASK_NOT_INSTALLED'};
        for(const candidateRelease of OPTIONAL_TASK_RELEASES.filter(row=>row.taskId===taskId)){
          const candidate=await tx.get('frameworkKV',taskKey(namespace,taskId,candidateRelease.version));
          if(candidate?.tag==='task-candidate-v1'&&candidate.stage==='available'&&
            candidate.package?.manifestHash===candidateRelease.manifestHash&&candidate.verification?.sourceHash===candidateRelease.sourceHash)
            return {state:'review-required',version:candidateRelease.version,code:'E_TASK_NOT_INSTALLED'};
        }
        return catalog.state==='failed'?catalog:{state:catalog.state==='starting'?'starting':'missing',code:'E_TASK_NOT_AVAILABLE'};
      }
      const stored=await tx.get('frameworkKV',taskKey(namespace,scriptId,task.version));
      const manifest=stored?.package?.manifest;
      const bindings=readScriptBindings(manifest);
      if(!bindings.some(row=>row.scriptId===scriptId))return null;
      if(task.enabled===false)return {state:'disabled',version:task.version,code:'E_TASK_DISABLED'};
      if(stored?.stage!=='available')return {state:'review-required',version:task.version,code:'E_TASK_NOT_AVAILABLE'};
      if(task.taskId!==scriptId||task.namespace!==namespace||task.scriptId!==taskScriptId(scriptId,task.version)||
        manifest?.taskId!==scriptId||manifest.version!==task.version||task.manifestHash!==stored.package.manifestHash)
        return {state:'version-mismatch',version:task.version,code:'E_WEBFLOW_TARGET_BINDING'};
      let entryOrigin;
      try{
        assertWebFlowV2Binding(bindings,scriptId,task.version,manifest);
        if(manifest.siteOrigins?.length!==1)return {state:'failed',code:'E_BRIDGE_UNSUPPORTED_SCOPE'};
        entryOrigin=new URL(webFlowV2ReviewedEntry(scriptId,manifest)).origin;
      }catch(error){
        // Project binding failures before IndexedDB wraps transaction errors as E_SCHEMA.
        return {...failed(error,'E_TASK_READ'),version:task.version};
      }
      if(!environment)return catalog.state==='failed'?catalog:{state:'starting'};
      const {installation}=await assertInstalledTask(tx,namespace,{scriptId:task.scriptId,
        contentHash:manifest.program.sourceHash,origin:scriptId===taskId?origin:entryOrigin,builtinIdentity:environment});
      if(!installation.authorization)
        return {state:'review-required',version:task.version,code:'E_TASK_AUTHORIZATION'};
      return {state:'ready',version:task.version};
    });
  }catch(error){return failed(error,'E_TASK_READ');}
}

// Project the original Worker, Installer and Task Authority state. A read
// never creates an install intent, initializes a Host, approves or runs a Task.
export function createWebFlowRuntimeHealth({api,foundation,requireSettingsSender}){
  const bootId=crypto.randomUUID();
  let baseRuntime={state:'starting'},catalog={state:'starting'},storage,environment;
  // Single-flight boot coordinator shared across concurrent health snapshots.
  const startupInit=Promise.resolve(foundation).then(async broker=>{
    storage=broker.storage;
    baseRuntime={state:'ready'};
    try{
      environment=builtinIdentity(await loadBuiltinWorkerSource({runtime:api.runtime}));
      const status=await initializeWorkerTaskCatalog({api,storage,current:environment});
      catalog=status.status==='ready'?{state:'ready'}:failed({code:status.causeCode},'E_TASK_INITIALIZATION');
    }catch(error){catalog=failed(error,'E_TASK_INITIALIZATION');}
    if(catalog.state==='failed')console.warn('[packaged task catalog]',catalog.code);
    return true;
  },error=>{
    baseRuntime=failed(error,'E_FOUNDATION_INIT');
    return false;
  });
  const accepts=message=>message?.protocol===WEB_TASK_PROTOCOL&&message.kind==='diagnostics.snapshot';
  async function handle(message,sender){
    await requireSettingsSender(sender);
    if(message.scope!==appId||Object.keys(message).sort().join(',')!=='kind,protocol,scope')
      throw Object.assign(new Error('无效的 Web Flow 健康读取范围'),{code:'E_WEB_TASK_SCHEMA'});
    await Promise.race([startupInit,Promise.resolve()]);
    let base=baseRuntime;
    const namespace=storage?'tool:'+api.runtime.id:null;
    let ids;
    try{ids=await bindingIds(storage,namespace);}
    catch(error){
      base=failed(error,'E_TASK_READ');
      ids=readScriptBindings().map(row=>row.scriptId);
    }
    const [app,...statuses]=await Promise.all([readWebFlowApplication(api),...ids.map(scriptId=>
      storage?readTask(storage,namespace,environment,catalog,scriptId):{state:'unconfirmed'})]);
    const scriptBindings=ids.flatMap((scriptId,index)=>statuses[index]?[{scriptId,...statuses[index]}]:[]);
    const taskCapability=statuses[ids.indexOf(taskId)]??{state:'missing',code:'E_WEBFLOW_TARGET_UNBOUND'};
    await requireSettingsSender(sender);
    const blockers=[['application',app,'registered'],['baseRuntime',base,'ready'],['taskCapability',taskCapability,'ready']];
    const first=blockers.find(([,part,ready])=>part.state!==ready);
    const healthState=first?'DEGRADED':'READY';
    return {bootId,checkedAt:Date.now(),state:first?'not-ready':'ready',healthState,singleFlight:true,
      application:app,baseRuntime:base,taskCapability,scriptBindings,
      failureReason:first?{stage:first[0],code:first[1].code??null}:null};
  }
  return Object.freeze({accepts,handle,ready:startupInit});
}
