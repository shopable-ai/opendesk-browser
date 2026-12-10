// Fixed-entry metadata shared with Content. No Task packages or execution code.
import {explicitReturnMode} from '../../projects/webflow/src/task-intent-contract.js';

const failEntry=(code,message)=>Object.assign(new Error(message),{code});
const validFixedUrl=(raw,siteOrigins)=>{
  let url;
  try{url=new URL(raw);}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.hash)return null;
  if(Array.isArray(siteOrigins)&&!siteOrigins.includes(url.origin))return null;
  return url;
};

export function webFlowV2ReviewedEntry(taskId,manifest=null){
  if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))
    throw failEntry('E_WEBFLOW_TARGET_UNBOUND','该任务没有已审核的 V2 固定入口');
  if(typeof taskId==='string'&&manifest.taskId&&manifest.taskId!==taskId)
    throw failEntry('E_WEBFLOW_TARGET_UNBOUND','该任务没有已审核的 V2 固定入口');
  const explicit=manifest.execution?.fixedEntryUrl;
  if(typeof explicit==='string'&&explicit){
    const url=validFixedUrl(explicit,manifest.siteOrigins);
    if(!url)throw failEntry('E_WEBFLOW_TARGET_UNBOUND','该任务没有已审核的 V2 固定入口');
    return url.href;
  }
  if(Array.isArray(manifest.siteOrigins)&&manifest.siteOrigins.length===1){
    const origin=manifest.siteOrigins[0];
    const url=validFixedUrl(origin,manifest.siteOrigins);
    if(url&&url.origin===origin)return url.origin+'/';
  }
  throw failEntry('E_WEBFLOW_TARGET_UNBOUND','该任务没有已审核的 V2 固定入口');
}

// Generic fail-closed return-mode check: only explicit `none` is admitted without
// declarative manifest or trusted capability authorization for original-A delivery.
export function assertWebFlowV2ReturnMode(value,{manifest=null,allowedReturnModes=null}={}){
  const mode=explicitReturnMode(value);
  if(mode===undefined)return undefined;
  if(mode==='none')return 'none';
  const declared=allowedReturnModes??manifest?.execution?.returnModes;
  if(!Array.isArray(declared)||!declared.includes(mode))
    throw failEntry('E_WEBFLOW_RETURN_MODE_SCOPE','当前任务版本未声明并授权该回填模式');
  if(Object.hasOwn(value.args||{},'send')&&value.args.send!==true)
    throw failEntry('E_WEBFLOW_RETURN_MODE_SCOPE','显式回填必须伴随已确认提交的执行参数');
  return mode;
}
export function assertWebFlowV2NoReturn(value,options){return assertWebFlowV2ReturnMode(value,options)==='none';}
export function isWebFlowV2DraftOnceScope(scope){
  return Boolean(scope?.returnMode==='none'&&scope.args?.send===false&&
    (scope.executionMode==='draft-once'||!Object.hasOwn(scope.args||{},'phase')));
}
export function webFlowV2ReviewedArgs(intent,manifest=null,{allowedReturnModes=null}={}){
  assertWebFlowV2ReturnMode(intent,{manifest,allowedReturnModes});
  const args=intent?.args;
  if(args&&Object.hasOwn(args,'phase')){
    if(args.phase!=='prepare'||Object.hasOwn(args,'send'))
      throw failEntry('E_WEBFLOW_V2_SCHEMA','两阶段任务在 V2 只能请求 PREPARE；SUBMIT 必须从可信延续入口发起');
    return Object.freeze({...args});
  }
  const hasOptionalBooleanSendDefault=manifest?.paramsSchema?.properties?.send?.type==='boolean'&&
    manifest.paramsSchema.properties.send.default===false&&
    Array.isArray(manifest.paramsSchema.required)&&!manifest.paramsSchema.required.includes('send')&&
    args&&!Object.hasOwn(args,'send');
  const defaults=hasOptionalBooleanSendDefault?{send:false}:{};
  return Object.freeze({...defaults,...args});
}
