// Web Flow's reviewed input policy. A Task Schema alone does not establish
// which inputs are safe to vary (for example recipients or payment amounts).
// A fresh install opts into explicit draft commands only. A saved shutdown,
// revocation or an uncertain read always supersedes that narrow default.
export const draftCommandTaskId='chatgpt.conversation.create';
export function draftCommandsEnabled(settings){
 const taskId=draftCommandTaskId;
 const grant=Array.isArray(settings?.grants)?settings.grants.find(item=>item.taskId===taskId):settings?.grants?.[taskId];
 return Boolean(settings?.grants&&!settings.diagnostic&&!Object.hasOwn(settings,'draftCommandsRevoked')&&grant?.state!=='revoked'&&
  (settings.enabled===true||settings.enabled===false&&settings.epoch===0&&Object.keys(settings.grants).length===0));
}
export function autoParameterOptions(task){
 const query=task?.paramsSchema?.properties?.query;
 if(task?.taskId!=='baidu.search.top3'||query?.type!=='string'||query.enum||
  !Number.isSafeInteger(query.maxLength)||query.maxLength<1)return null;
 return {variableKeys:['query'],label:'允许更换搜索关键词',
  description:`搜索关键词可在 ${query.minLength??0}–${query.maxLength} 字内变化；结果数量等其他参数保持本次值。`};
}
