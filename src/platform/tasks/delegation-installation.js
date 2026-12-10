// Projection of the original App installation, never a second grant store.
import {canonical,invariant} from '../protocol.js';
import {SIDEBAR_TOOL_STORE,validateSidebarToolPackage,sidebarToolPackageHash} from '../../ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,requireToolEnableRecords,requireToolRevocationEpochs} from '../../ui/sidebar-tools/lifecycle.js';
import {normalizeTaskDelegations,normalizeTaskDelegationScope,sameTaskPin,taskDelegationScopeKey} from './delegation-contract.js';
import {assertAppControllerBinding} from './app-controller-installation.js';

const SCOPE_STORE='frameworkKV';

export async function readTaskDelegationScopeInTransaction(transaction,namespace,current){
  if(!transaction||!namespace||!current?.appId)return null;
  const raw=await transaction.get(SCOPE_STORE,taskDelegationScopeKey(namespace,current.appId));
  if(!raw)return null;
  const row=normalizeTaskDelegationScope(raw);
  if(row.namespace!==namespace||row.appId!==current.appId)return null;
  const valid=row.tag==='task-delegation-scope-v1'&&row.state==='active'&&
    row.packageHash===current.packageHash&&row.generation===current.generation;
  return {...row,valid};
}

export function isTaskDelegationPinAuthorized(current,scope,task){
  if(!task)return false;
  if(current.tasks.some(pin=>sameTaskPin(pin,task)))return true;
  if(!scope?.valid)return false;
  if(scope.mode==='all-installed')return true;
  return Boolean(
    (Array.isArray(scope.taskIds)&&scope.taskIds.includes(task.taskId))||
    (Array.isArray(scope.tasks)&&scope.tasks.some(pin=>sameTaskPin(pin,task)))
  );
}

export async function readTaskDelegationApp(api,appId,{allowWithoutPins=false}={}){
  const rows=await api.storage.local.get([SIDEBAR_TOOL_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE]);
  const installed=rows[SIDEBAR_TOOL_STORE];
  invariant(Array.isArray(installed)&&installed.filter(row=>row?.id===appId).length===1,'E_OWNER');
  const tool=validateSidebarToolPackage(installed.find(row=>row?.id===appId));
  invariant(tool.capabilities.includes('tasks.run')||(allowWithoutPins&&tool.capabilities.includes('tasks.list')),'E_CAPABILITY');
  const tasks=tool.delegatedTasks!==undefined?normalizeTaskDelegations(tool.delegatedTasks):[];
  invariant(requireToolEnableRecords(rows[SIDEBAR_TOOL_ENABLE_STORE])[appId]!==false,'E_TOOL_DISABLED');
  const generation=requireToolRevocationEpochs(rows[TOOL_REVOCATION_EPOCHS_STORE])[appId];
  invariant(typeof generation==='string'&&generation.length>0,'E_OWNER');
  return {appId,packageHash:await sidebarToolPackageHash(tool),generation,tasks};
}
export async function assertTaskDelegationApp(api,binding,{transaction=null,namespace=null}={}){
  if(binding?.controller)return assertAppControllerBinding(api,binding);
  invariant(binding&&typeof binding.instanceId==='string'&&binding.instanceId.length>0,'E_OWNER');
  const hasLockB=binding.delegationEpoch!==undefined;
  const current=await readTaskDelegationApp(api,binding.appId,{allowWithoutPins:Boolean(transaction&&namespace)||hasLockB});
  const {instanceId,task,delegationEpoch,...app}=binding;
  invariant(canonical(current)===canonical(app),'E_PERMISSION');
  if(hasLockB)invariant(Number.isSafeInteger(delegationEpoch)&&delegationEpoch>=1,'E_PERMISSION');
  const staticAuthorized=Boolean(task)&&current.tasks.some(pin=>sameTaskPin(pin,task));
  if(transaction&&namespace){
    const scope=await readTaskDelegationScopeInTransaction(transaction,namespace,current);
    if(hasLockB)invariant(scope?.valid===true&&scope.epoch===delegationEpoch,'E_PERMISSION');
    if(!staticAuthorized)invariant(scope?.valid===true&&isTaskDelegationPinAuthorized(current,scope,task),'E_PERMISSION');
    return {...current,scope};
  }
  invariant(staticAuthorized||hasLockB,'E_PERMISSION');
  return current;
}
