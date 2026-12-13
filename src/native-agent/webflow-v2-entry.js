// Fixed-entry metadata shared with Content. No Task packages or execution code.
import {explicitReturnMode,WEBFLOW_TASK_INTENT_V2_PROTOCOL} from '../../projects/webflow/src/task-intent-contract.js';

const failEntry=(code,message)=>Object.assign(new Error(message),{code});
const validFixedUrl=(raw,siteOrigins)=>{
  let url;
  try{url=new URL(raw);}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.hash)return null;
  if(Array.isArray(siteOrigins)&&!siteOrigins.includes(url.origin))return null;
  return url;
};

// Only the trusted consumer supplies these declarations. The execution ID and
// installation generation are independently verified by the installed Task store.
export function assertWebFlowV2Binding(bindings,taskId,version,manifest){
  if(!Array.isArray(bindings))throw failEntry('E_BRIDGE_STORAGE','无法读取脚本绑定');
  const matches=bindings.filter(binding=>binding?.scriptId===taskId);
  if(!matches.length)throw failEntry('E_WEBFLOW_TARGET_UNBOUND','Web Flow 尚未绑定该脚本');
  const enabled=matches.filter(binding=>binding.enabled===true);
  if(!enabled.length)throw failEntry('E_TASK_DISABLED','该脚本的 Web Flow 绑定已停用');
  if(enabled.length!==1)throw failEntry('E_WEBFLOW_TARGET_AMBIGUOUS','该脚本存在多个启用的 Web Flow 绑定');
  const {versions,versionPolicy}=enabled[0];
  const allowed=versionPolicy==='installed'
    ?versions===undefined&&manifest?.taskId===taskId&&manifest.version===version
    :Array.isArray(versions)&&versions.includes(version);
  if(!allowed)
    throw failEntry('E_WEBFLOW_TARGET_BINDING','已安装版本不在该脚本的绑定范围内');
  const policy=manifest?.pageTriggerPolicy;
  const protocols=policy?.protocols;
  const targets=manifest?.execution?.targetModes;
  if(protocols!==undefined&&(!Array.isArray(protocols)||!protocols.includes(WEBFLOW_TASK_INTENT_V2_PROTOCOL))||
    targets!==undefined&&(!Array.isArray(targets)||!targets.includes('owned')))
    throw failEntry('E_WEBFLOW_TARGET_UNBOUND','安装清单未允许 V2 后台任务');
  if(policy?.allowAutoGrant===false||policy?.requireOneShotPermit===true)
    throw failEntry('E_WEBFLOW_TARGET_UNBOUND','该脚本未允许 V2 持续批准');
}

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
export function isWebFlowV2SendOnceScope(scope){
  return scope?.taskId==='chatgpt.conversation.create'&&scope.installation?.version==='0.2.3'&&
    scope.returnMode==='none'&&scope.args?.send===true&&!Object.hasOwn(scope.args,'phase');
}
// New admissions only. Rechecking an existing approval retains its original defaults.
export function assertNewWebFlowV2Intent(intent){
  if(intent.taskId!=='chatgpt.conversation.create')return;
  if(!Object.hasOwn(intent.args,'send')||typeof intent.args.send!=='boolean'||explicitReturnMode(intent)===undefined)
    throw failEntry('E_WEBFLOW_V2_SCHEMA','新建 ChatGPT 对话必须明确布尔 send 和 returnMode');
  if(['model','effort','thinking'].some(key=>Object.hasOwn(intent.args,key)))
    throw failEntry('E_WEBFLOW_V2_SCHEMA','当前入口无法核验模型和思考设置');
  if(typeof intent.args.prompt!=='string'||!intent.args.prompt.trim()||intent.args.prompt.length>3000)
    throw failEntry('E_WEBFLOW_V2_SCHEMA','新建 ChatGPT 对话需要有效的原文');
}
export function webFlowV2ReviewedArgs(intent,manifest=null,{allowedReturnModes=null}={}){
  const mode=assertWebFlowV2ReturnMode(intent,{manifest,allowedReturnModes});
  const args=intent?.args;
  const policy=manifest?.pageTriggerPolicy;
  const params=manifest?.variableParamPolicy;
  if(policy?.returnModes&&!policy.returnModes.includes(mode))
    throw failEntry('E_WEBFLOW_RETURN_MODE_SCOPE','安装清单不允许此回填模式');
  if(policy?.allowedPhases&&!policy.allowedPhases.includes(args?.phase))
    throw failEntry('E_WEBFLOW_V2_SCHEMA','安装清单不允许此阶段');
  if(Object.entries(params?.fixedValues??{}).some(([key,value])=>!Object.hasOwn(args,key)||args[key]!==value))
    throw failEntry('E_WEBFLOW_V2_SCHEMA','任务参数与已审固定值不符');
  if(args&&Object.hasOwn(args,'phase')){
    if(args.phase!=='prepare'||Object.hasOwn(args,'send'))
      throw failEntry('E_WEBFLOW_V2_SCHEMA','两阶段任务在 V2 只能请求 PREPARE；SUBMIT 必须从可信延续入口发起');
  }
  const hasOptionalBooleanSendDefault=!Object.hasOwn(args??{},'phase')&&!policy?.requireExplicitParams&&params?.allowDefaults!==false&&
    manifest?.paramsSchema?.properties?.send?.type==='boolean'&&
    manifest.paramsSchema.properties.send.default===false&&
    Array.isArray(manifest.paramsSchema.required)&&!manifest.paramsSchema.required.includes('send')&&
    args&&!Object.hasOwn(args,'send');
  const reviewed=hasOptionalBooleanSendDefault?{send:false,...args}:{...args};
  if(JSON.stringify({...intent,args:reviewed}).length>4096)
    throw failEntry('E_BRIDGE_LIMIT','补齐参数后的任务意图超出长度限制');
  return Object.freeze(reviewed);
}
