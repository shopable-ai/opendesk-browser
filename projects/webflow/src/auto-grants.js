// First-party trigger policy, statically consumed by the existing trusted Bridge.
// This data never grants Controller/site permissions and is not a sandbox API.
import {validateChatGPTTaskRequest,CHATGPT_TASK_REQUEST_PROTOCOL} from '../../../src/native-agent/chatgpt-task-request.js';
import {validateTaskParams} from '../../../src/platform/tasks/contract.js';
import {autoParameterOptions} from './authorization-policy.js';
import {assertWebFlowV2ReturnMode} from '../../../src/native-agent/webflow-v2-entry.js';

export const WEBFLOW_AUTO_GRANTS_KEY='opendesk.webflow.auto-trigger-grants.v1';
const V2_AUTO_PROTOCOL='webflow.task.intent.v2';
// Missing source in historical v1 data means the original ChatGPT-only grant.
// It never means the current website, a wildcard, or all registered profiles.
export const LEGACY_AUTO_SOURCE_ORIGIN='https://chatgpt.com';
const fail=()=>Object.assign(new Error('持续自动批准缺失、关闭、已撤销或与当前安装及精确范围不符'),{code:'E_WEBFLOW_AUTO_DENIED'});
function sourceOriginOf(value){
  if(typeof value!=='string'||value.length>2048)throw fail();
  try{
    const url=new URL(value);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.hostname.includes('*'))throw fail();
    return url.origin;
  }catch{throw fail();}
}
// Defaults affect semantic comparison only; required inputs remain explicit.
function policyArgs(schema,args){
 if(schema?.required?.some(key=>!Object.hasOwn(args,key)))throw fail();
 return validateTaskParams(schema,args);
}
const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?
  Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
export function normalizeAutoParameterPolicy(value,scope){
 if(value===undefined)return undefined; // Historical grants remain exact.
 if(!value||value.mode!=='schema'||Object.keys(value).some(key=>!['mode','variableKeys','paramsSchema'].includes(key))||
  !Array.isArray(value.variableKeys)||new Set(value.variableKeys).size!==value.variableKeys.length)
  throw fail();
 const options=autoParameterOptions({taskId:scope.taskId,paramsSchema:value.paramsSchema});
 if((value.variableKeys.length&&!options)||value.variableKeys.some(key=>!options.variableKeys.includes(key)||!Object.hasOwn(scope.args,key)))throw fail();
 try{
  policyArgs(value.paramsSchema,scope.args);
 }catch{throw fail();}
 return {mode:'schema',variableKeys:[...value.variableKeys].sort(),paramsSchema:structuredClone(value.paramsSchema)};
}
// Called with the resolved immutable installation, never an AI supplied schema.
export function prepareAutoParameterPolicy(value,scope,paramsSchema){
 // The trusted Host supplies the resolved installed Schema for exact grants too.
 if(value===undefined)value={mode:'schema',variableKeys:[]};
 if(!value||value.paramsSchema!==undefined&&canonical(value.paramsSchema)!==canonical(paramsSchema))throw fail();
 return normalizeAutoParameterPolicy({...value,paramsSchema},scope);
}
export const emptyAutoSettings=()=>({version:1,enabled:false,epoch:0,grants:{}});
export function normalizeAutoScope(value,options={}){
  const sourceOrigin=Object.hasOwn(value??{},'sourceOrigin')?value.sourceOrigin:LEGACY_AUTO_SOURCE_ORIGIN;
  if(sourceOriginOf(sourceOrigin)!==sourceOrigin)throw fail();
  const checked=validateChatGPTTaskRequest(JSON.stringify({protocol:CHATGPT_TASK_REQUEST_PROTOCOL,
    kind:'opendesk.task.request',version:1,requestId:'00000000-0000-4000-8000-000000000000',
    taskId:value?.taskId,args:value?.args,targetUrl:value?.targetUrl,installation:value?.installation}));
  if(!checked.installation)throw fail();
  const allowedReturnModes=options?.allowedReturnModes??
    (checked.taskId==='chatgpt.conversation.create'&&
      ['0.2.0','0.2.1','0.2.2'].includes(checked.installation.version)&&checked.args?.send===true
      ?['none','draft','send']:null);
  const returnMode=assertWebFlowV2ReturnMode(value,{installed:true,manifest:options?.manifest??null,allowedReturnModes});
  if(returnMode!==undefined&&sourceOrigin!==LEGACY_AUTO_SOURCE_ORIGIN)throw fail();
  return {taskId:checked.taskId,args:{...checked.args},targetUrl:checked.targetUrl,installation:{...checked.installation},sourceOrigin,
    ...(returnMode!==undefined?{returnMode}:{})};
}
export function validateAutoSettings(value){
  if(value===undefined)return emptyAutoSettings();
  if(!value||value.version!==1||typeof value.enabled!=='boolean'||
    !Number.isSafeInteger(value.epoch)||value.epoch<0||!value.grants||Array.isArray(value.grants)||
    Object.getPrototypeOf(value.grants)!==Object.prototype||Object.keys(value.grants).length>128)throw fail();
  for(const [taskId,row] of Object.entries(value.grants)){
    if(!row||row.scope?.taskId!==taskId||typeof row.grantId!=='string'||!row.grantId||
      !['active','revoked'].includes(row.state)||!Number.isSafeInteger(row.approvedAt)||row.approvedAt<0)throw fail();
    if(row.intentProtocol!==undefined&&row.intentProtocol!==V2_AUTO_PROTOCOL)throw fail();
    if(normalizeAutoScope(row.scope).returnMode!==undefined&&row.intentProtocol!==V2_AUTO_PROTOCOL)throw fail();
    normalizeAutoParameterPolicy(row.parameterPolicy,row.scope);
  }
  return structuredClone(value);
}
export function assertAutoGrant(settings,scope,{grantId,epoch,sourceUrl,intentProtocol}={}){
  const canonical=normalizeAutoScope(scope),grant=settings.grants[canonical.taskId];
  const expectedProtocol=intentProtocol??'webflow.task.intent.v1';
  if(!['webflow.task.intent.v1',V2_AUTO_PROTOCOL].includes(expectedProtocol)||
    (grant?.intentProtocol??'webflow.task.intent.v1')!==expectedProtocol||
    sourceOriginOf(sourceUrl)!==canonical.sourceOrigin||settings.enabled!==true||!grant||grant.state!=='active'||
    grantId!==undefined&&grant.grantId!==grantId||epoch!==undefined&&settings.epoch!==epoch||
    !matchesAutoScope(grant,canonical))throw fail();
  return grant;
}
function matchesAutoScope(grant,scope){
 const approved=normalizeAutoScope(grant.scope),policy=normalizeAutoParameterPolicy(grant.parameterPolicy,approved);
 if(canonical({...approved,args:{}})!==canonical({...scope,args:{}}))return false;
 if(!policy)return canonical(approved.args)===canonical(scope.args);
 let approvedArgs,requestedArgs;
 try{
  approvedArgs=policyArgs(policy.paramsSchema,approved.args);
  requestedArgs=policyArgs(policy.paramsSchema,scope.args);
 }catch{return false;}
 // Compare fixed values with the installed Schema's defaults, without rewriting
 // candidate bytes or treating a different visibility choice as approved.
 const fixed=args=>Object.fromEntries(Object.entries(args).filter(([key])=>!policy.variableKeys.includes(key)));
 return policy.variableKeys.every(key=>Object.hasOwn(scope.args,key))&&canonical(fixed(approvedArgs))===canonical(fixed(requestedArgs));
}
