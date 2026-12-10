import {builtinIdentity} from '../../../src/libs/identity.js';
import {loadBuiltinWorkerSource} from '../../../src/libs/loader.js';
import {WEB_TASK_PROTOCOL} from '../../../src/page-events/web-task-contract.js';
import {OPTIONAL_TASK_RELEASES,taskRemovalKey} from '../../../src/platform/tasks/builtin-releases.js';
import {installedKey,taskKey} from '../../../src/platform/tasks/contract.js';
import {assertInstalledTask,initializeWorkerTaskCatalog} from '../../../src/platform/tasks/service.js';
import {DEFAULT_PREINSTALL_STORE,validDefaultPreinstallMarker} from '../../../src/sidebar-tools/preinstall-intent.js';
import {MARKET_PROVENANCE_STORE,requireCompleteInstalledSidebarTools} from '../../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE,requirePendingToolCleanups,
  requireToolEnableRecords,requireToolRevocationEpochs} from '../../../src/ui/sidebar-tools/lifecycle.js';
import {SIDEBAR_TOOL_STORE} from '../../../src/ui/sidebar-tools/package.js';

const appId='webflow';
const origin='https://chatgpt.com';
const taskId='chatgpt.conversation.create';
const failed=(error,fallback)=>({state:'failed',code:error?.code||fallback});

export const WEBFLOW_REGISTRATION_KEYS=Object.freeze([SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,
  TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE]);

export async function readWebFlowApplication(api){
  try{
    const saved=await api.storage.local.get([...WEBFLOW_REGISTRATION_KEYS,MARKET_PROVENANCE_STORE,DEFAULT_PREINSTALL_STORE]);
    const tool=requireCompleteInstalledSidebarTools(saved[SIDEBAR_TOOL_STORE]).find(row=>row.id===appId);
    const enabled=requireToolEnableRecords(saved[SIDEBAR_TOOL_ENABLE_STORE])[appId]!==false;
    if(Object.hasOwn(requirePendingToolCleanups(saved[TOOL_CLEANUP_STORE]),appId))
      return {state:'removal-pending',code:'E_TOOL_CLEANUP_PENDING'};
    if(!enabled)return {state:'disabled',...(tool?{version:tool.version}:{}),code:'E_TOOL_DISABLED'};
    if(tool)return {state:'registered',version:tool.version};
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

async function readTask(storage,namespace,environment,catalog){
  try{
    return await storage.transaction(['frameworkKV'],'readonly',async tx=>{
      const task=await tx.get('frameworkKV',installedKey(namespace,taskId));
      if(!task){
        if(await tx.get('frameworkKV',taskRemovalKey(namespace,taskId)))
          return {state:'removed',code:'E_TASK_REMOVED'};
        for(const candidateRelease of OPTIONAL_TASK_RELEASES.filter(row=>row.taskId===taskId)){
          const candidate=await tx.get('frameworkKV',taskKey(namespace,taskId,candidateRelease.version));
          if(candidate?.tag==='task-candidate-v1'&&candidate.stage==='available'&&
            candidate.package?.manifestHash===candidateRelease.manifestHash&&candidate.verification?.sourceHash===candidateRelease.sourceHash)
            return {state:'review-required',version:candidateRelease.version,code:'E_TASK_NOT_INSTALLED'};
        }
        return catalog.state==='failed'?catalog:{state:catalog.state==='starting'?'starting':'missing',code:'E_TASK_NOT_AVAILABLE'};
      }
      if(task.enabled===false)return {state:'disabled',version:task.version,code:'E_TASK_DISABLED'};
      // 2026-11-04: Never lock installed tasks against a single hardcoded official version.
      // Verify against the stored installed package in IDB first, falling back to official hints only if absent.
      const stored=await tx.get('frameworkKV',taskKey(namespace,taskId,task.version));
      const hintRelease=OPTIONAL_TASK_RELEASES.find(row=>row.taskId===taskId&&row.version===task.version);
      const sourceHash=stored?.package?.manifest?.program?.sourceHash??stored?.verification?.sourceHash??hintRelease?.sourceHash;
      const manifestHash=stored?.package?.manifestHash??hintRelease?.manifestHash;
      if(!sourceHash||!manifestHash)return {state:'version-mismatch',version:task.version,code:'E_WEBFLOW_RETURN_MODE_SCOPE'};
      if(!environment)return catalog;
      const {installation}=await assertInstalledTask(tx,namespace,{scriptId:task.scriptId,
        contentHash:sourceHash,origin,builtinIdentity:environment});
      if(installation.manifestHash!==manifestHash||!installation.authorization)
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
    const base=baseRuntime;
    const [app,taskCapability]=await Promise.all([readWebFlowApplication(api),storage?
      readTask(storage,'tool:'+api.runtime.id,environment,catalog):Promise.resolve({state:'unconfirmed'})]);
    await requireSettingsSender(sender);
    const blockers=[['application',app,'registered'],['baseRuntime',base,'ready'],['taskCapability',taskCapability,'ready']];
    const first=blockers.find(([,part,ready])=>part.state!==ready);
    const healthState=first?'DEGRADED':'READY';
    return {bootId,checkedAt:Date.now(),state:first?'not-ready':'ready',healthState,singleFlight:true,
      application:app,baseRuntime:base,taskCapability,
      failureReason:first?{stage:first[0],code:first[1].code??null}:null};
  }
  return Object.freeze({accepts,handle,ready:startupInit});
}
