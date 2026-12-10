// OD-AI-WORKFLOW-BRIDGE: compiled first-party V2 fixed-entry mapping.
// This is target resolution only, never a permission grant or a Task dispatch.
import {validateManifestTaskParams,validateTaskParams} from '../platform/tasks/contract.js';
import {WEBFLOW_TASK_INTENT_V2_PROTOCOL,explicitReturnMode} from '../../projects/webflow/src/task-intent-contract.js';
import {webFlowV2ReviewedEntry,webFlowV2ReviewedArgs,assertWebFlowV2ReturnMode} from './webflow-v2-entry.js';
export {webFlowV2ReviewedEntry,webFlowV2ReviewedArgs} from './webflow-v2-entry.js';

const fail=(code,message)=>Object.assign(new Error(message),{code});
const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?
  Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
const shaPattern=/^[0-9a-f]{64}$/u;

// Must be called with manifest/installation returned by the EXISTING trusted
// installed-Task verifier. It cannot grant V2 automatic execution or inherit
// any V1 approval. Unknown, current-page and dynamic targets fail closed.
export function resolveWebFlowV2FixedTarget({intent,manifest,installation,allowedReturnModes=null}={}){
  const returnMode=explicitReturnMode(intent);
  if(!intent||Object.keys(intent).sort().join(',')!==(returnMode!==undefined?'args,candidateId,protocol,returnMode,taskId':'args,candidateId,protocol,taskId')||
    intent.protocol!==WEBFLOW_TASK_INTENT_V2_PROTOCOL||
    typeof intent.taskId!=='string'||!intent.args||typeof intent.args!=='object'||Array.isArray(intent.args))
    throw fail('E_WEBFLOW_V2_SCHEMA','需要严格 V2 意图（显式回填为五字段）');
  if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))
    throw fail('E_WEBFLOW_TARGET_UNBOUND','该任务没有已审核的 V2 固定入口');
  if(manifest.taskId!==intent.taskId)
    throw fail('E_WEBFLOW_TARGET_BINDING','固定入口、原生可信包或安装身份不匹配');
  const entryUrl=webFlowV2ReviewedEntry(intent.taskId,manifest);
  if(typeof manifest.version!=='string'||!manifest.version||
    !shaPattern.test(manifest.program?.sourceHash||'')||
    !Array.isArray(manifest.siteOrigins)||manifest.siteOrigins.length!==1||
    manifest.siteOrigins[0]!==new URL(entryUrl).origin||
    installation?.version!==manifest.version||!shaPattern.test(installation?.manifestHash||'')||
    installation.contentHash!==manifest.program.sourceHash||
    installation.scriptId!==`task:${manifest.taskId}:${manifest.version}`||
    installation.revision!==manifest.program.revision||
    !Number.isSafeInteger(installation.generation)||installation.generation<1||
    typeof installation.installationId!=='string'||!installation.installationId)
    throw fail('E_WEBFLOW_TARGET_BINDING','固定入口、原生可信包或安装身份不匹配');
  // Validation against the verified manifest is strict: do not silently fill
  // missing Task defaults beyond declarative optional boolean defaults. This is still not execution authorization.
  let args;
  const reviewedArgs=webFlowV2ReviewedArgs(intent,manifest,{allowedReturnModes});
  try{
    args=manifest?.params?.format===2
      ?validateManifestTaskParams(manifest,reviewedArgs)
      :validateTaskParams(manifest.paramsSchema,reviewedArgs);
  }catch{throw fail('E_WEBFLOW_V2_SCHEMA','任务参数不符合可信安装的 Schema');}
  if(canonical(args)!==canonical(reviewedArgs))
    throw fail('E_WEBFLOW_V2_SCHEMA','V2 必须提供完整参数，不能隐式补齐');
  assertWebFlowV2ReturnMode({...intent,args,installation},{installed:true,manifest,allowedReturnModes});
  return Object.freeze({taskId:manifest.taskId,targetUrl:entryUrl,
    args:structuredClone(args),installation:structuredClone(installation),...(returnMode!==undefined?{returnMode}:{})});
}
