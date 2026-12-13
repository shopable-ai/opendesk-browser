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
