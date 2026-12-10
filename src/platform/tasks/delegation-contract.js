import {canonical,invariant} from '../protocol.js';
const hash=/^[a-f0-9]{64}$/;
export const TASK_DELEGATION_OPERATIONS=Object.freeze(['tasks.list','tasks.start','tasks.read','tasks.stop']);
const taskIdPattern=/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,59}$/;
const appIdPattern=/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;
function fields(value,keys){
  invariant(value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype&&
    Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k)),'E_SCHEMA');
}
function closedObject(value,allowed,required=allowed){
  invariant(value&&typeof value==='object'&&!Array.isArray(value)&&
    (Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null)&&
    Object.keys(value).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(value,k)),'E_SCHEMA');
}
function validOwnedTarget(target){
  closedObject(target,['mode','url','windowId'],['mode','url']);
  invariant(target.mode==='owned','E_SCHEMA','Delegated start target mode must be owned');
  invariant(typeof target.url==='string'&&target.url.length>0&&target.url.length<=2048&&
    !/[\s\u0000-\u001f\u007f\\]/u.test(target.url),'E_SCHEMA');
  let url;
  try{url=new URL(target.url);}catch{invariant(false,'E_SCHEMA');}
  invariant(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password&&
    Boolean(url.hostname)&&!url.hostname.includes('*'),'E_SCHEMA');
  if(Object.hasOwn(target,'windowId')){
    invariant(Number.isSafeInteger(target.windowId)&&target.windowId>=0,'E_SCHEMA');
  }
}
export function taskDelegationScopeKey(namespace,appId){
  invariant(typeof namespace==='string'&&namespace.length>0&&namespace.length<=160&&
    typeof appId==='string'&&appIdPattern.test(appId),'E_SCHEMA');
  return `task-delegation-scope:${canonical([namespace,appId])}`;
}
export function normalizeTaskDelegationScope(value){
  const required=['appId','packageHash','generation','mode','state'];
  const allowed=[...required,'tag','namespace','epoch','taskIds','tasks','updatedAt','revokedAt'];
  closedObject(value,allowed,required);
  if(Object.hasOwn(value,'tag'))invariant(value.tag==='task-delegation-scope-v1','E_SCHEMA');
  if(Object.hasOwn(value,'namespace'))invariant(typeof value.namespace==='string'&&value.namespace.length>0&&value.namespace.length<=160,'E_SCHEMA');
  invariant(typeof value.appId==='string'&&appIdPattern.test(value.appId),'E_SCHEMA');
  invariant(typeof value.packageHash==='string'&&hash.test(value.packageHash),'E_SCHEMA');
  invariant(typeof value.generation==='string'&&value.generation.length>0&&value.generation.length<=128,'E_SCHEMA');
  if(Object.hasOwn(value,'epoch'))invariant(Number.isSafeInteger(value.epoch)&&value.epoch>=1,'E_SCHEMA');
  invariant(['all-installed','explicit'].includes(value.mode),'E_SCHEMA');
  invariant(['active','revoked'].includes(value.state),'E_SCHEMA');
  if(Object.hasOwn(value,'taskIds')){
    invariant(Array.isArray(value.taskIds)&&value.taskIds.length<=64&&
      value.taskIds.every(id=>typeof id==='string'&&taskIdPattern.test(id))&&
      new Set(value.taskIds).size===value.taskIds.length,'E_SCHEMA');
  }
  if(Object.hasOwn(value,'tasks')){
    invariant(Array.isArray(value.tasks)&&value.tasks.length<=64,'E_SCHEMA');
    const rows=value.tasks.map(row=>normalizeDelegatedTask(row));
    invariant(new Set(rows.map(row=>row.taskId)).size===rows.length,'E_SCHEMA');
  }
  if(value.mode==='explicit'){
    invariant(Object.hasOwn(value,'taskIds')||Object.hasOwn(value,'tasks'),'E_SCHEMA');
  }
  for(const tsKey of ['updatedAt','revokedAt']){
    if(Object.hasOwn(value,tsKey)&&value[tsKey]!==undefined){
      invariant((typeof value[tsKey]==='string'&&value[tsKey].length>0&&value[tsKey].length<=64)||
        (Number.isSafeInteger(value[tsKey])&&value[tsKey]>=0),'E_SCHEMA');
    }
  }
  return structuredClone(value);
}
export function normalizeDelegatedTask(value,installed=false){
  fields(value,['taskId','version','manifestHash','contentHash',...(installed?['installationId','generation']:[])]);
  invariant(['taskId','version','manifestHash','contentHash'].every(key=>typeof value[key]==='string')&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,59}$/.test(value.taskId)&&
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value.version)&&
    hash.test(value.manifestHash)&&hash.test(value.contentHash),'E_SCHEMA');
  if(installed)invariant(typeof value.installationId==='string'&&/^[a-f0-9-]{36}$/.test(value.installationId)&&
    Number.isSafeInteger(value.generation)&&value.generation>0,'E_SCHEMA');
  return structuredClone(value);
}
export function normalizeTaskDelegations(value){
  invariant(Array.isArray(value)&&value.length>0&&value.length<=16,'E_SCHEMA');
  const rows=value.map(row=>normalizeDelegatedTask(row));
  invariant(new Set(rows.map(row=>row.taskId)).size===rows.length,'E_SCHEMA');
  return rows;
}
export function normalizeTaskDelegationRequest(operation,value){
  const app= ['controllers.start','controllers.read','controllers.stop'].includes(operation);
  invariant(app||TASK_DELEGATION_OPERATIONS.includes(operation),'E_SCHEMA');
  if(app){
    if(operation==='controllers.read'&&value&&Object.keys(value).length===0)return {};
    fields(value,operation==='controllers.start'?['clientRequestId','params']:['clientRequestId']);
    invariant(typeof value.clientRequestId==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(value.clientRequestId),'E_SCHEMA');
    if(operation==='controllers.start')invariant(new TextEncoder().encode(canonical(value.params,{maxDepth:12})).byteLength<=8192,'E_BUDGET');
    return structuredClone(value);
  }
  if(operation==='tasks.list'){
    fields(value??{},[]);
    return {};
  }
  if(operation==='tasks.read'&&Object.hasOwn(value||{},'taskId')){
    fields(value,['taskId']);
    invariant(typeof value.taskId==='string'&&taskIdPattern.test(value.taskId),'E_SCHEMA');
    return structuredClone(value);
  }
  if(operation==='tasks.start'){
    const startKeys=value&&Object.hasOwn(value,'target')?['task','clientRequestId','params','target']:['task','clientRequestId','params'];
    fields(value,startKeys);
    invariant(typeof value.clientRequestId==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(value.clientRequestId),'E_SCHEMA');
    normalizeDelegatedTask(value.task,true);
    invariant(new TextEncoder().encode(canonical(value.params,{maxDepth:12})).byteLength<=8192,'E_BUDGET');
    if(Object.hasOwn(value,'target'))validOwnedTarget(value.target);
    return structuredClone(value);
  }
  fields(value,['clientRequestId']);
  invariant(typeof value.clientRequestId==='string'&&/^[A-Za-z0-9._:-]{1,80}$/.test(value.clientRequestId),'E_SCHEMA');
  return structuredClone(value);
}
export function sameTaskPin(a,b){
  return ['taskId','version','manifestHash','contentHash'].every(key=>a?.[key]===b?.[key]);
}

export function taskDelegationReview(tool){
  if(tool.delegatedTasks===undefined)return '';
  return '\n固定任务（可运行、读取结果及停止）：\n'+normalizeTaskDelegations(tool.delegatedTasks)
    .map(pin=>`${pin.taskId} v${pin.version} · manifest SHA-256：${pin.manifestHash} · source SHA-256：${pin.contentHash}`).join('\n');
}
