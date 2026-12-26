import {BUILTIN_TASK_RELEASES,OPTIONAL_TASK_RELEASES} from '../../../src/platform/tasks/builtin-releases.js';
import {WEBFLOW_TASK_INTENT_V2_PROTOCOL} from '../src/task-intent-contract.js';

// Compatibility for reviewed catalog tasks predating pageTriggerPolicy.
const legacyIds=new Set([...OPTIONAL_TASK_RELEASES,...BUILTIN_TASK_RELEASES].map(row=>row.taskId));

// The adapter supplies the verified installed manifest, never the page intent.
// A binding selects a target for review. The ledger still owns approval.
export function readScriptBindings(manifest){
  const bindings=Array.from(legacyIds,scriptId=>({scriptId,enabled:true,versionPolicy:'installed'}));
  if(!manifest||legacyIds.has(manifest.taskId))return bindings;
  const policy=manifest.pageTriggerPolicy;
  if(Array.isArray(policy?.protocols)&&policy.protocols.includes(WEBFLOW_TASK_INTENT_V2_PROTOCOL)&&
    Array.isArray(manifest.execution?.targetModes)&&manifest.execution.targetModes.includes('owned')){
    bindings.push({scriptId:manifest.taskId,enabled:true,versions:[manifest.version]});
  }
  return bindings;
}

// Only the installed, explicit draft contract can mint a review notification.
// Never infer a legacy grant from a missing listener or from page data.
export function assertReviewableDraft({message, bound, completeReply}) {
  if (bound.taskId !== 'chatgpt.conversation.create' || !['0.2.3','0.2.4'].includes(bound.installation?.version) ||
      bound.args.send !== false || bound.returnMode !== 'none' || !message.subscriptionEpoch ||
      typeof completeReply !== 'string' || !completeReply.trim())
    throw Object.assign(new Error('本次审阅仅支持已见证的后台拟稿'), {code: 'E_WEBFLOW_V2_DENIED'});
  // Only the separately installed, send-free script can consume a draft command.
  const draft=OPTIONAL_TASK_RELEASES.find(row=>row.taskId===bound.taskId&&row.version==='0.2.4');
  return Boolean(draft&&bound.targetUrl==='https://chatgpt.com/'&&bound.installation.version===draft.version&&
    bound.installation.manifestHash===draft.manifestHash&&bound.installation.contentHash===draft.sourceHash);
}
