// Trusted default installer runs in the Worker and first-party Side Panel.
// No tool iframe, webpage, imported JSON, or message can request it.
import {loadBundledOfficialCatalog,loadOfficialTool,matchesOfficialRelease} from './official-catalog.js';
import {getInstalledSidebarTools,installReviewedSidebarTool,reconcileMarketOperation,
  recoverMarketOperation,MARKET_OPERATIONS_STORE,MARKET_PROVENANCE_STORE,
  TOOL_REVOCATION_EPOCHS_STORE,TOOL_CLEANUP_STORE} from '../ui/sidebar-tools/installation.js';
import {writeVerifiedLocalValue} from '../ui/sidebar-tools/storage-state.js';
import {SIDEBAR_TOOL_ENABLE_STORE,requireToolEnableRecords,requireToolRevocationEpochs,
  requirePendingToolCleanups} from '../ui/sidebar-tools/lifecycle.js';
import {DEFAULT_PREINSTALL_STORE,DEFAULT_PREINSTALL_LOCK,validDefaultPreinstallMarker}
  from './preinstall-intent.js';
export {registerDefaultPreinstall,DEFAULT_PREINSTALL_STORE} from './preinstall-intent.js';

const fail=(message,code='E_PREINSTALL')=>Object.assign(new Error(message),{code});
const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const version=api=>api.runtime.getManifest().version;
const CORE_TOOL='webflow';
const coreHistoryKeys=[SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,TOOL_CLEANUP_STORE,
  MARKET_PROVENANCE_STORE,MARKET_OPERATIONS_STORE];
const locked=(lockManager,work)=>{
  if(!lockManager?.request)throw fail('缺少可信浏览器存储锁','E_TOOL_LOCK');
  return lockManager.request(DEFAULT_PREINSTALL_LOCK,work);
};
const read=async api=>(await api.storage.local.get(DEFAULT_PREINSTALL_STORE))[DEFAULT_PREINSTALL_STORE];
async function save(api,previous,next){
  await writeVerifiedLocalValue(api,DEFAULT_PREINSTALL_STORE,next,previous,'官方默认预装进度');
  return next;
}
function validPlan(plan,releases){
  if(!Array.isArray(plan)||plan.length>releases.length)throw fail('默认预装计划损坏');
  const seen=new Set();
  for(const entry of plan){
    const release=releases.find(row=>row.toolId===entry?.toolId&&row.installationPolicy==='preinstalled');
    if(!release||seen.has(entry.toolId)||entry.version!==release.version||entry.sha256!==release.sha256||
      typeof entry.operationId!=='string'||!/^[a-f0-9-]{36}$/.test(entry.operationId))
      throw fail('默认预装计划与可信发行资源不一致');
    seen.add(entry.toolId);
  }
  return plan;
}
async function coreHistory(api){
  const saved=await api.storage.local.get(coreHistoryKeys);
  const id=CORE_TOOL;
  const disabled=requireToolEnableRecords(saved[SIDEBAR_TOOL_ENABLE_STORE])[id]===false;
  const revoked=Object.hasOwn(requireToolRevocationEpochs(saved[TOOL_REVOCATION_EPOCHS_STORE]),id);
  const cleanup=Object.hasOwn(requirePendingToolCleanups(saved[TOOL_CLEANUP_STORE]),id);
  const provenance=saved[MARKET_PROVENANCE_STORE];
  const operations=saved[MARKET_OPERATIONS_STORE];
  if((provenance!==undefined&&!isObject(provenance))||(operations!==undefined&&!isObject(operations)))
    throw fail('市场安装记录损坏，已停止核心应用恢复','E_STORAGE_CORRUPT');
  return {disabled,revoked,cleanup,hasSource:Object.hasOwn(provenance??{},id),
    operations:Object.entries(operations??{}).filter(([,row])=>row?.toolId===id||row?.marketId==='opendesk/'+id)};
}
function isCoreReview(operationId,row,plan){
  return operationId===plan?.operationId&&row?.state==='reviewed'&&row.toolId===CORE_TOOL&&
    row.marketId==='opendesk/'+CORE_TOOL&&row.version===plan.version&&row.sha256===plan.sha256&&
    typeof row.installEpoch==='string'&&row.installEpoch.length>0&&
    !Object.hasOwn(row,'previousProvenance')&&!Object.hasOwn(row,'scopeTransfer')&&
    !['legacyFocusUpgrade','sourceId','kind','channel','origin'].some(key=>Object.hasOwn(row,key));
}
async function resumeCore({api,lockManager,fetcher,marker,loadCatalog}){
  const id=CORE_TOOL;
  const existing=(await getInstalledSidebarTools(api)).find(tool=>tool.id===id);
  const history=await coreHistory(api);
  const prior=marker.corePlan??marker.plan?.find(row=>row?.toolId===id);
  const attempted=history.operations.filter(([,row])=>row.state!=='failed');
  if(existing){
    // Only finish the original, exactly matched operation. Leave unrelated
    // user installations and changes to the original review/recovery flow.
    const [operationId,row]=attempted.find(([key])=>key===prior?.operationId)??[];
    if(!row||row.state==='succeeded'||history.disabled||history.cleanup)return 'registered';
    if(typeof row.installEpoch!=='string')return 'attention';
    const checked=await reconcileMarketOperation(api,operationId,existing);
    if(checked.state==='succeeded')return 'registered';
    if(checked.state!=='needs-finalization')return 'attention';
    const recovered=await recoverMarketOperation({api,lockManager,operationId,
      expectedIdentity:{toolId:id,marketId:'opendesk/'+id,version:prior.version,sha256:prior.sha256}});
    return recovered.state==='succeeded'?'registered':'attention';
  }
  if(history.disabled||history.cleanup||history.revoked&&!history.hasSource)return 'preserved';
  // The installer verifies the committing journal before writing the registry.
  // An exact, pristine reviewed operation can resume under the same identity.
  const reviewed=attempted.length===1&&isCoreReview(...attempted[0],prior);
  if(history.revoked||history.hasSource||(attempted.length&&!reviewed)||marker.completed.includes(id))return 'attention';
  const {apps}=await loadCatalog();
  const release=apps.find(row=>row.toolId===id&&row.id==='opendesk/'+id&&row.installationPolicy==='preinstalled');
  if(!release)throw fail('内置目录缺少 Web Flow','E_PACKAGE_MISSING');
  if(reviewed&&(release.version!==prior.version||release.sha256!==prior.sha256))return 'attention';
  const {tool}=await loadOfficialTool(release,{api,fetcher});
  if(tool.pageModule)throw fail('核心应用的安装需要独立网页审阅','E_PREINSTALL');
  const entry=reviewed?prior:{toolId:id,version:release.version,sha256:release.sha256,operationId:crypto.randomUUID()};
  if(!reviewed)await save(api,marker,{...marker,corePlan:entry});
  const result=await installReviewedSidebarTool({api,lockManager,candidate:tool,baseline:null,
    baselineInstallEpoch:null,baselineProvenance:null,reviewApproved:true,fetcher,
    resumeReviewedOperation:reviewed?attempted[0][1]:null,
    market:{marketId:release.id,sha256:release.sha256,operationId:entry.operationId},
    commitIntent:async()=>{
      const current=await coreHistory(api);
      if(current.disabled||current.revoked||current.cleanup||current.hasSource||
        (reviewed&&!current.operations.some(([key,row])=>isCoreReview(key,row,entry)))||
        current.operations.some(([key,row])=>row.state!=='failed'&&(!reviewed||!isCoreReview(key,row,entry))))
        throw fail('Web Flow 的安装历史在提交前已改变','E_TOOL_CHANGED');
    }});
  if(result.state!=='installed')throw fail('Web Flow 预装未成功提交');
  return 'registered';
}
// Register the local core before the rest of the first-install plan. A prior
// profile can gain the core without reopening the rest of its preinstall plan.
export async function resumeDefaultPreinstall({api,lockManager,fetcher=globalThis.fetch,pageClient=null}){
  return locked(lockManager,async()=>{
    let marker=await read(api);
    if(marker===undefined)return {state:'not-requested'};
    marker=validDefaultPreinstallMarker(marker);
    let catalog;
    const loadCatalog=()=>catalog??=loadBundledOfficialCatalog({api,fetcher});
    const core=await resumeCore({api,lockManager,fetcher,marker,loadCatalog});
    if(core==='attention')return {state:'attention',toolId:CORE_TOOL};
    marker=validDefaultPreinstallMarker(await read(api));
    if(marker.state!=='pending')return {state:marker.state};
    if(marker.extensionVersion!==version(api))return {state:'version-changed'};
    const {apps}=await loadCatalog();
    if(!marker.completed.includes(CORE_TOOL))
      marker=await save(api,marker,{...marker,completed:[...marker.completed,CORE_TOOL]});
    let plan=marker.plan;
    if(plan===null){
      plan=apps.filter(row=>row.installationPolicy==='preinstalled'&&row.toolId!==CORE_TOOL).map(row=>({
        toolId:row.toolId,version:row.version,sha256:row.sha256,operationId:crypto.randomUUID()
      }));
      marker=await save(api,marker,{...marker,plan});
    }
    // Old plans include the core. It was handled above with its original
    // operation identity, so its historical pin cannot block other entries.
    plan=validPlan(plan.filter(row=>row?.toolId!==CORE_TOOL),apps);
    let needsHost=false,needsSiteAccess=false,scriptAccessError=null;
    for(const entry of plan){
      if(marker.completed.includes(entry.toolId))continue;
      const release=apps.find(row=>row.toolId===entry.toolId);
      const installed=await getInstalledSidebarTools(api);
      const existing=installed.find(tool=>tool.id===entry.toolId);
      const changes=await api.storage.local.get([
        TOOL_REVOCATION_EPOCHS_STORE,TOOL_CLEANUP_STORE,MARKET_OPERATIONS_STORE]);
      const revoked=isObject(changes[TOOL_REVOCATION_EPOCHS_STORE])&&
        Object.hasOwn(changes[TOOL_REVOCATION_EPOCHS_STORE],entry.toolId);
      const cleanup=isObject(changes[TOOL_CLEANUP_STORE])&&
        Object.hasOwn(changes[TOOL_CLEANUP_STORE],entry.toolId);
      if(revoked||cleanup){
        marker=await save(api,marker,{...marker,completed:[...marker.completed,entry.toolId]});
        continue;
      }
      const journal=isObject(changes[MARKET_OPERATIONS_STORE])?
        changes[MARKET_OPERATIONS_STORE][entry.operationId]:null;
      if(existing){
        // Never replace a user's package, including a different version or
        // source. A partially committed exact first-party install may only be
        // finalized through the existing market recovery journal.
        if(journal){
          const checked=await reconcileMarketOperation(api,entry.operationId,
            await matchesOfficialRelease(release,existing)?existing:null,{pageClient});
          if(checked.state==='needs-finalization'){
            const recovered=await recoverMarketOperation({api,lockManager,operationId:entry.operationId,pageClient,
              expectedIdentity:{toolId:entry.toolId,marketId:release.id,
                version:entry.version,sha256:entry.sha256}});
            if(recovered.state!=='succeeded')throw fail('预装事务需要人工核对','E_OUTCOME_UNKNOWN');
          }else if(checked.state!=='succeeded'){
            marker=await save(api,marker,{...marker,state:'attention'});
            return {state:'attention',toolId:entry.toolId};
          }
        }
        marker=await save(api,marker,{...marker,completed:[...marker.completed,entry.toolId]});
        continue;
      }
      if(journal&&journal.state!=='failed'){
        // An operation already touched the durable journal: do not create a
        // second submission when its registry outcome cannot be established.
        marker=await save(api,marker,{...marker,state:'attention'});
        return {state:'attention',toolId:entry.toolId};
      }
      if(journal?.state==='failed'){
        // Failed is a confirmed pre-commit result, unlike outcome-unknown.
        const revised=plan.map(row=>row.toolId===entry.toolId?
          {...row,operationId:crypto.randomUUID()}:row);
        marker=await save(api,marker,{...marker,plan:revised});
        entry.operationId=revised.find(row=>row.toolId===entry.toolId).operationId;
      }
      const {tool}=await loadOfficialTool(release,{api,fetcher});
      // The original Page Authority requires a real registered Host. A Worker
      // can persist first-install intent, but cannot impersonate that document.
      if(tool.pageModule&&!pageClient?.request){needsHost=true;continue;}
      try{
        const result=await installReviewedSidebarTool({api,lockManager,candidate:tool,
          baseline:null,reviewApproved:true,pageClient,fetcher,
          market:{marketId:release.id,sha256:release.sha256,operationId:entry.operationId},
          approveUpdate:()=>false,approveSourceChange:()=>false});
        if(!['installed','already-installed'].includes(result.state))
          throw fail('官方预装未成功提交');
      }catch(error){
        // A companion may fail preflight on Chrome access. Leave its pinned
        // intent pending, but keep installing tools that can work without it.
        if(tool.pageModule&&error?.code==='E_PERMISSION'){needsSiteAccess=true;continue;}
        if(tool.pageModule&&error?.code==='E_USER_SCRIPTS_UNAVAILABLE'){scriptAccessError=error;continue;}
        if(['E_OUTCOME_UNKNOWN','E_PAGE_CLEANUP_PENDING','E_TOOL_CHANGED','E_MARKET_IDENTITY'].includes(error?.code)){
          // Do not replay unknown effects or undo user changes.
          marker=await save(api,marker,{...marker,state:'attention'});
          return {state:'attention',toolId:entry.toolId};
        }
        throw error; // transient errors retain a pending plan for a later safe attempt
      }
      marker=await save(api,marker,{...marker,completed:[...marker.completed,entry.toolId]});
    }
    if(scriptAccessError)throw scriptAccessError;
    if(needsSiteAccess)return {state:'permission-required'};
    if(needsHost)return {state:'pending',reason:'host-required',installed:marker.completed.length};
    marker=await save(api,marker,{...marker,state:'complete'});
    return {state:'complete',installed:marker.completed.length};
  });
}
