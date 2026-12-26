// One installation transaction path for Side Panel and Marketplace.
// This is the EXISTING v1 tool registry and authority, not a second runner.
import {SIDEBAR_TOOL_STORE, validateSidebarToolPackage, sidebarToolStorageKey,serializeSidebarToolPackage,sidebarToolPackageHash,verifySidebarToolBackground} from './package.js';
import {revokeLocalTasks} from '../../platform/host/local-tasks.js';
import {validateDocumentCommand} from '../../page-events/document-command.js';
import {MARKET_PROVENANCE_STORE,OFFICIAL_READING_TOC_RELEASE} from '../../sidebar-tools/official-reading-toc.js';
import {loadOfficialCatalog,verifyReviewedOfficialTool} from '../../sidebar-tools/official-catalog.js';
import {DEFAULT_PREINSTALL_STORE,validDefaultPreinstallMarker} from '../../sidebar-tools/preinstall-intent.js';
export {MARKET_PROVENANCE_STORE} from '../../sidebar-tools/official-reading-toc.js';
import {BROWSER_MENU_GRANTS_STORE,BOOKMARK_OWNED_STORE_PREFIX} from '../../framework/sdk/browser-contract.js';
import {READING_TOC_SITE_STORE, READING_TOC_VISIBILITY_STORE, READING_TOC_PAGE_RULES_STORE, READING_TOC_PLACEMENT_PREFIX, READING_TOC_TOOL_ID} from '../../../projects/reading-toc/trusted/policy.js';
import {CLIP_SITE_STORE} from '../../../projects/web-markdown-clipper/trusted/policy.js';
import {CAPTURE_SITE_STORE, KNOWLEDGE_TOOL_ID, KNOWLEDGE_WORKSPACE_PREFIX} from '../../knowledge/policy.js';
import {writeVerifiedLocalValue,classifyStorageWriteError,unknownStorageOutcome,sameStorageValue,stableStorageString} from './storage-state.js';
import {SIDEBAR_TOOL_ENABLE_STORE,requireToolEnableRecords,requireToolRevocationEpochs,TOOL_REVOCATION_EPOCHS_STORE,TOOL_CLEANUP_STORE,requirePendingToolCleanups,sidebarToolStopLock,
  TOOL_UNINSTALL_RECEIPTS_STORE,requireToolUninstallReceipts} from './lifecycle.js';
import {toolLocaleStorageKey} from './locale-packs.js';
import {PROTOCOL as FOUNDATION_PROTOCOL} from '../../platform/protocol.js';
import {TIME_REVIEW_KEY} from '../../../projects/time-review/trusted/model.js';
import {PROMPT_ASSET_STORE} from '../../../projects/prompt-shortcuts/trusted/asset-contract.js';
import {COOKIE_ACCOUNT_VAULT_KEY,COOKIE_ACCOUNT_SESSION_KEY,COOKIE_ACCOUNT_SEEN_KEY}
  from '../../../projects/cookie-editor/trusted/account-contract.js';
import {stopStayFocusForTool,cleanupUninstalledStayFocus} from '../../../projects/stay-focus/trusted/lifecycle.js';
import {stopAdblockForTool,cleanupUninstalledAdblock,prepareReviewedAdblockUpdate} from '../../../projects/adblock/trusted/lifecycle.js';
import {ADBLOCK_STORE} from '../../../projects/adblock/trusted/policy.js';
import {stopAiAccessForTool,cleanupUninstalledAiAccess} from '../../../projects/ai-vip-share/trusted/lifecycle.js';
import {stopManagedProxyForTool} from '../../platform/chrome/browser-managed-proxy.js';
import {stopManagedSiteBudgetForTool,MANAGED_SITE_BUDGET_STORE} from '../../platform/chrome/browser-managed-site-budget.js';
import {MANAGED_SITE_REVIEWED_SCOPE_STORE,rebindReviewedManagedSiteScopes} from '../../framework/host/managed-site-reviewed-scopes.js';
import {normalizeManagedSiteV3Policy} from '../../framework/sdk/site-budget-v3-policy.js';
import {MANAGED_SITE_BUDGET_CAPABILITY,MANAGED_SITE_BUDGET_PROTOCOL} from '../../platform/host/managed-site-runtime-contract.js';
import {assertManagedSitePolicySupported} from '../../platform/host/managed-site-runtime-contract.js';
import {prepareLegacyFocusUpgrade,writeLegacyFocusUpgradeSnapshot,
  finishLegacyFocusUpgradeLocked} from './legacy-focus-upgrade.js';
import {prepareLegacyReadingTocUpgrade,writeLegacyReadingTocUpgrade} from './legacy-reading-toc-upgrade.js';
import {onlineUpdateSource,verifyOnlineMarketCandidate} from '../../marketplace/update-client.js';
import {UPDATE_NOTICE_LOCK} from '../../platform/chrome/update-notice-state.js';
import {pageHostPermissionOrigins} from '../../scripting/user-scripts/page-install-authorization.js';

export const MARKET_OPERATIONS_STORE='opendesk.market.operations.v1';
export {TOOL_CLEANUP_STORE,requirePendingToolCleanups} from './lifecycle.js';
// Fixed official site-grant store name. Test equality against the independent
// Prompt Shortcuts policy; do not import packaged tool code into generic installer.
export const PROMPT_SHORTCUTS_SITE_CLEANUP_STORE='opendesk.sidebar-tools.prompt-sites.v1';
const TAB_SHELF_ID='tab-shelf';
const TAB_SHELF_CAPABILITY='tabs.shelf';
const TAB_SHELF_STORE='opendesk.tab-shelf.local.v1';
export {TOOL_REVOCATION_EPOCHS_STORE} from './lifecycle.js';

export function sidebarToolInstallChromePermissions(tool){
  const request={};
  const page=tool?.pageModule;
  if(page&&page.siteAccess!=='per-document')
    request.origins=pageHostPermissionOrigins(page.pageRules.matches);
  if(tool?.id===TAB_SHELF_ID&&tool.capabilities.includes(TAB_SHELF_CAPABILITY))
    request.permissions=['contextMenus'];
  return Object.keys(request).length?request:null;
}
const marketIdPattern=/^opendesk\/[a-z][a-z0-9-]{1,39}$/;
const shaPattern=/^[a-f0-9]{64}$/;
const opPattern=/^[a-f0-9-]{36}$/;
const error=(message,code)=>Object.assign(new Error(message),{code});
export function sameSidebarToolPackage(a,b) {
  if(!a||!b)return false;
  // V2 menu security is bound to a canonical package digest; nested object
  // key order never changes the identity of approved capabilities/contributions.
  if(a.format==='opendesk.sidebar-tool.v2'||b.format==='opendesk.sidebar-tool.v2'){
    try{return serializeSidebarToolPackage(a)===serializeSidebarToolPackage(b);}
    catch{return false;}
  }
  try{return serializeSidebarToolPackage(a)===serializeSidebarToolPackage(b);}catch{return false;}
}
export function admittedSidebarToolPackages(rows) {
  if(!Array.isArray(rows))return [];
  const seen=new Set();
  return rows.flatMap(row=>{
    try{const tool=validateSidebarToolPackage(row);if(seen.has(tool.id))return [];seen.add(tool.id);return [tool];}
    catch{return [];}
  });
}
export function compareToolVersions(a,b) {
  const left=a.split('.'),right=b.split('.');
  for(let i=0;i<3;i++){
    if(left[i].length!==right[i].length)return left[i].length>right[i].length?1:-1;
    if(left[i]!==right[i])return left[i]>right[i]?1:-1;
  }
  return 0;
}
// Every mutation and recovery must reject malformed and duplicate
// rows. Silently filtering them would erase the original registry on next set.
export function requireCompleteInstalledSidebarTools(rows){
  if(rows===undefined)return [];
  const admitted=admittedSidebarToolPackages(rows);
  if(!Array.isArray(rows)||admitted.length!==rows.length)
    throw error('本机工具安装记录损坏或重复；已停止修改以保护原始数据','E_STORAGE_CORRUPT');
  return admitted;
}
// Runtime admission uses the user's actual reviewed installation. Release
// discovery/provenance describes distribution; it is not another permission.
export function admitsInstalledSidebarTool({tool,installed,enableRecords,epochs,expectedEpoch,
  id=tool?.id,capabilities=[],requireEnabled=true}={}){
  try{
    const current=validateSidebarToolPackage(tool);
    if(current.id!==id||!capabilities.every(cap=>current.capabilities.includes(cap)))return false;
    const rows=requireCompleteInstalledSidebarTools(installed);
    if(!rows.some(row=>sameSidebarToolPackage(row,current)))return false;
    const enabled=requireToolEnableRecords(enableRecords);
    if(requireEnabled&&enabled[id]===false)return false;
    const actualEpoch=requireToolRevocationEpochs(epochs)[id]??null;
    return expectedEpoch===actualEpoch&&
      (actualEpoch===null||typeof actualEpoch==='string'&&actualEpoch.length>0);
  }catch{return false;}
}
export async function getInstalledSidebarTools(api) {
  return requireCompleteInstalledSidebarTools(
    (await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE]);
}
// Fixed product adapters only; never execute package JS or clear a peer rule range.
async function stopInstalledProxy(api,tool,lockManager){
  // Once this epoch rotates, a later uninstall cannot prove ownership of
  // this journal. Forget it only after verified release, under the same lock.
  if(tool.capabilities.includes('browser.proxy.managed'))
    await stopManagedProxyForTool(api,tool.id,{lockManager,removeVerifiedKey,beforeRevocation:true});
}
async function stopInstalledToolOwnedServices(api,tool,lockManager){
  const toolId=tool.id;
  let failure;
  try{await stopInstalledProxy(api,tool,lockManager);}catch(cause){failure=cause;}
  try{await revokeLocalTasks(api,toolId);}catch(cause){failure??=cause;}
  await stopStayFocusForTool(api,toolId);
  await stopAdblockForTool(api,toolId);
  await stopAiAccessForTool(api,toolId);
  await stopManagedSiteBudgetForTool(api,toolId);
  if(failure)throw failure;
}

export async function setInstalledSidebarToolEnabled({api,lockManager,tool,enabled,pageClient=null,
  expectedEpoch,expectedEnabled}){
  if(typeof enabled!=='boolean')throw error('工具启停状态无效','E_TOOL_SCHEMA');
  if(!lockManager?.request)throw error('浏览器缺少安全存储锁','E_TOOL_LOCK');
  const transact=()=>lockManager.request('opendesk.sidebar-tools:tool:'+tool.id,()=>
    lockManager.request('opendesk.sidebar-tools:catalog',async()=>{
      const current=(await getInstalledSidebarTools(api)).find(row=>row.id===tool.id);
      if(!sameSidebarToolPackage(current,tool))throw error('工具已更新或卸载，请重新打开详情','E_TOOL_CHANGED');
      const raw=(await api.storage.local.get(SIDEBAR_TOOL_ENABLE_STORE))[SIDEBAR_TOOL_ENABLE_STORE];
      const previous=requireToolEnableRecords(raw);
      const currentlyEnabled=previous[tool.id]!==false;
      const rawEpochs=(await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE];
      const epochs=requireToolRevocationEpochs(rawEpochs);
      if((expectedEpoch!==undefined&&(epochs[tool.id]??null)!==expectedEpoch)||
        (expectedEnabled!==undefined&&currentlyEnabled!==expectedEnabled))
        throw error('工具安装或启停状态已变化，请返回列表重新核对','E_TOOL_CHANGED');
      if(enabled&&currentlyEnabled){
        if(current.pageModule)await requestAppLifecycle(pageClient,'verifyAppPage',{
          toolId:tool.id,packageHash:await sidebarToolPackageHash(current),
          installEpoch:epochs[tool.id]},current);
        return {enabled};
      }
      // Fence old requests before touching unrelated grants or services. A
      // worker restart can prove this STOP while the original epoch still holds.
      if(!enabled){
        if(currentlyEnabled)await writeVerifiedLocalValue(api,SIDEBAR_TOOL_ENABLE_STORE,
          {...previous,[tool.id]:false},raw,'工具启停');
        // Retry interrupted cleanup even if the disabled flag is already durable.
        await stopInstalledToolOwnedServices(api,current,lockManager);
        if(current.pageModule)await requestAppLifecycle(pageClient,'synchronizeAppPages',{toolId:tool.id});
        if(!currentlyEnabled)return {enabled:false,cleanupAttempted:true};
      }
      const rawGrants=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE];
      if(rawGrants!==undefined&&(!rawGrants||typeof rawGrants!=='object'||Array.isArray(rawGrants)))
        throw error('工具网站授权记录损坏；已停止修改','E_STORAGE_CORRUPT');
      const grant=rawGrants?.[tool.id],nextEpoch=crypto.randomUUID();
      const preserveGrant=grant?.version===current.version&&
        grant.installEpoch===(epochs[tool.id]??null)&&
        grant.packageHash===await sidebarToolPackageHash(current);
      const menu=grant?.contextMenu;
      const preserveMenu=menu?.version===current.version&&
        menu.installEpoch===(epochs[tool.id]??null)&&
        menu.packageHash===await sidebarToolPackageHash(current);
      if(enabled){
        // Resume cannot bless an interrupted STOP with stale native effects.
        // Cleanup happens before the new epoch and enabled=true become visible.
        await stopInstalledToolOwnedServices(api,current,lockManager);
      }
      await writeVerifiedLocalValue(api,TOOL_REVOCATION_EPOCHS_STORE,
        {...epochs,[tool.id]:nextEpoch},rawEpochs,'工具实例撤销');
      // Only an already valid, unchanged package grant crosses this transition.
      // Old frames and pending requests retain the old epoch and remain revoked.
      if(preserveGrant||preserveMenu)await writeVerifiedLocalValue(api,BROWSER_MENU_GRANTS_STORE,
        {...rawGrants,[tool.id]:{...grant,...(preserveGrant?{installEpoch:nextEpoch}:{}),
          ...(preserveMenu?{contextMenu:{...menu,installEpoch:nextEpoch}}:{})}},rawGrants,'工具网站授权保留');
      if(enabled)await writeVerifiedLocalValue(api,SIDEBAR_TOOL_ENABLE_STORE,
        {...previous,[tool.id]:true},raw,'工具启停');
      if(current.pageModule&&enabled){
        await requestAppLifecycle(pageClient,'synchronizeAppPages',{toolId:tool.id});
        await requestAppLifecycle(pageClient,'importAppPage',{
          toolId:tool.id,packageHash:await sidebarToolPackageHash(current),installEpoch:nextEpoch},current);
      }
      return {enabled};
    }));
  // The stop decision must be visible while the install locks are still held
  // by an import. Hold this signal through the original durable transaction.
  return enabled?transact():lockManager.request(sidebarToolStopLock(tool.id,expectedEpoch),transact);
}
function marketIdentity(value,candidate) {
  if(value==null)return null;
  if(!marketIdPattern.test(value.marketId)||!shaPattern.test(value.sha256)||
      !opPattern.test(value.operationId)||value.marketId.split('/')[1]!==candidate.id)
    throw error('市场安装身份、哈希或事务 ID 无效','E_MARKET_IDENTITY');
  if(hasOnlineSource(value)&&!onlineUpdateSource(value))
    throw error('在线发行必须携带完整已验证来源','E_MARKET_IDENTITY');
  return value;
}
const sourceKeys=['sourceId','kind','channel','origin'];
const hasOnlineSource=value=>Boolean(value&&sourceKeys.some(key=>Object.hasOwn(value,key)));
const sourceFields=value=>hasOnlineSource(value)?onlineUpdateSource(value):{};
const sameMarketSource=(a,b)=>hasOnlineSource(a)||hasOnlineSource(b)
  ?Boolean(onlineUpdateSource(a)&&onlineUpdateSource(b)&&sameStorageValue(onlineUpdateSource(a),onlineUpdateSource(b)))
  :true;
export function validMarketProvenance(value){
  return Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===(hasOnlineSource(value)?7:3)&&
    marketIdPattern.test(value.marketId)&&shaPattern.test(value.sha256)&&
    typeof value.version==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value.version)&&
    (!hasOnlineSource(value)||onlineUpdateSource(value)));
}
async function assertNoPendingOnlineOperation(api,tool,identity){
  const raw=(await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE];
  if(raw===undefined)return;
  if(!raw||typeof raw!=='object'||Array.isArray(raw))
    throw error('安装事务记录无法核对；未提交新安装','E_STORAGE_CORRUPT');
  for(const [op,row] of Object.entries(raw)){
    if(hasOnlineSource(identity)&&(!opPattern.test(op)||!row||typeof row!=='object'||
      Array.isArray(row)||!marketIdPattern.test(row.marketId)||!shaPattern.test(row.sha256)))
      throw error('安装事务记录损坏；未提交在线安装','E_STORAGE_CORRUPT');
    if((row?.toolId===tool.id||row?.marketId==='opendesk/'+tool.id)&&
      !['succeeded','failed','cancelled'].includes(row?.state)&&
      (hasOnlineSource(identity)||hasOnlineSource(row))){
      const valid=opPattern.test(op)&&row.toolId===tool.id&&marketIdPattern.test(row.marketId)&&
        shaPattern.test(row.sha256)&&typeof row.version==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(row.version)&&
        (!hasOnlineSource(row)||onlineUpdateSource(row));
      if(!valid)throw error('此工具的未决事务身份损坏，请核对原始记录','E_STORAGE_CORRUPT');
      throw Object.assign(error('此工具仍有未决安装事务；请核对原事务，不能新建安装重放','E_OUTCOME_UNKNOWN'),{
        marketOperation:{operationId:op,toolId:row.toolId,marketId:row.marketId,version:row.version,sha256:row.sha256,
          ...Object.fromEntries(sourceKeys.map(key=>[key,row[key]]))}});
    }
  }
}
function recoverableOperations(value) {
  if(!value||typeof value!=='object'||Array.isArray(value))return {};
  return Object.fromEntries(Object.entries(value).filter(([id,row])=>
    opPattern.test(id)&&row&&typeof row==='object'&&marketIdPattern.test(row.marketId)&&shaPattern.test(row.sha256)));
}
function trimmedOperations(ops) {
  const entries=Object.entries(ops),terminal=entries.filter(([,r])=>['succeeded','failed'].includes(r.state))
    .sort((a,b)=>(b[1].updatedAt||0)-(a[1].updatedAt||0));
  const retained=new Set(terminal.slice(0,24).map(([id])=>id));
  return Object.fromEntries(entries.filter(([id,r])=>!['succeeded','failed'].includes(r.state)||retained.has(id)));
}
// This journal records an acknowledged uninstall intent, not an authority grant.
// A retry MUST hold the same tool/catalog locks and MUST first re-read the registry.
const toolIdPattern=/^[a-z][a-z0-9-]{1,39}$/;
// An unreadable or malformed cleanup journal must never become "no pending cleanup".
// Filtering invalid entries would let a subsequent install bypass the previous owner's
// unfinished removal and would hide the recovery problem from Extension Center.
export async function getPendingToolCleanups(api){
  return requirePendingToolCleanups((await api.storage.local.get(TOOL_CLEANUP_STORE))[TOOL_CLEANUP_STORE]);
}
export async function recordToolUninstall(api,tool,{lockManager}={}){
  // Independent of package bytes: an old iframe must stay revoked even when
  // precisely the same tool/version is later installed again. Do not prune.
  // A broken cleanup journal must be rejected BEFORE revoking a still-installed
  // working tool. All reads and writes remain under the existing install locks.
  const prior=await getPendingToolCleanups(api);
  if(tool.capabilities.includes('browser.proxy.managed')){
    const current=(await getInstalledSidebarTools(api)).find(row=>row.id===tool.id);
    if(!sameSidebarToolPackage(current,tool))throw error('工具已更新或卸载，请重新确认卸载','E_TOOL_CHANGED');
  }
  const rawEpochs=(await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE];
  const revisions=requireToolRevocationEpochs(rawEpochs);
  const source=(await api.storage.local.get(MARKET_PROVENANCE_STORE))[MARKET_PROVENANCE_STORE]?.[tool.id];
  const uninstallEpoch=globalThis.crypto.randomUUID();
  const removedInstallation={installEpoch:revisions[tool.id]??null,uninstallEpoch,
    version:tool.version,sha256:await canonicalSha256(tool),
    provenance:validMarketProvenance(source)?structuredClone(source):null};
  await stopInstalledProxy(api,tool,lockManager);
  await writeVerifiedLocalValue(api,TOOL_REVOCATION_EPOCHS_STORE,
    {...revisions,[tool.id]:uninstallEpoch},rawEpochs,'工具旧实例撤销');
  const next={...prior,[tool.id]:{version:tool.version,createdAt:Date.now(),removedInstallation,
    ...(tool.pageModule?{pageModule:true}:{})}};
  await writeVerifiedLocalValue(api,TOOL_CLEANUP_STORE,next,prior,'卸载恢复记录');
}
async function removeVerifiedStorageKey(storage,key,scope='卸载后的数据清理'){
  let failure=null;
  try{await storage.remove(key);}catch(error){failure=error;}
  let value;
  try{value=(await storage.get(key))[key];}
  catch(error){throw unknownStorageOutcome(error,scope);}
  if(value!==undefined)throw failure?classifyStorageWriteError(failure,scope):
    unknownStorageOutcome(null,scope);
}
async function removeVerifiedKey(api,key){
  return removeVerifiedStorageKey(api.storage.local,key);
}
async function retireUninstalledToolSchedules(api,id){
  if(typeof api.runtime?.sendMessage!=='function')throw error('调度服务不可用','E_SERVICE_UNSUPPORTED');
  let timer;
  try{
    const response=await Promise.race([
      api.runtime.sendMessage({protocol:FOUNDATION_PROTOCOL,type:'cleanupUninstalledToolSchedules',payload:{toolId:id}}),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(unknownStorageOutcome(null,'卸载计划清理回执')),10000);})
    ]);
    if(response?.ok!==true)throw error(response?.error?.message||'未取得计划清理回执',response?.error?.code||'E_OUTCOME_UNKNOWN');
    if(response.data?.toolId!==id||response.data.schedulesRetired!==true||response.data.alarmsCleared!==true)
      throw unknownStorageOutcome(null,'卸载计划清理回执');
  }finally{clearTimeout(timer);}
}
// Must be called while BOTH opendesk.sidebar-tools:tool:<id> and :catalog
// locks are held, in that order. Never delete by an old instance's ID alone.
export async function cleanupUninstalledToolLocked(api,id,{pageClient=null,lockManager}={}){
  if(!toolIdPattern.test(id))throw error('工具 ID 无效','E_TOOL_SCHEMA');
  const pending=await getPendingToolCleanups(api);
  if(!pending[id])return {state:'not-pending',toolId:id};
  const installed=await getInstalledSidebarTools(api);
  if(installed.some(row=>row.id===id))
    return {state:'still-installed',toolId:id};
  try{
    // Older interrupted removals may have retired the owner before STOP.
    await stopManagedProxyForTool(api,id,{lockManager,removeVerifiedKey});
    if(pending[id].pageModule)await requestAppLifecycle(pageClient,'synchronizeAppPages',{toolId:id});
    let localFailure;
    try{await revokeLocalTasks(api,id);}catch(cause){localFailure=cause;}
    // Keep the existing durable journal and install locks until the original
    // Scheduler confirms retirement. A same-ID reinstall cannot hide this intent.
    await retireUninstalledToolSchedules(api,id);
    await removeVerifiedKey(api,sidebarToolStorageKey(id));
    await removeVerifiedKey(api,toolLocaleStorageKey(id));
    if(id==='prompt-shortcuts')await removeVerifiedKey(api,PROMPT_ASSET_STORE);
    if(id==='cookie-editor'){
      // The trusted cleanup receipt above retires current accounts. Remove
      // legacy encrypted data and session state under the same journal;
      // ordinary upgrades retain all account data.
      await removeVerifiedKey(api,COOKIE_ACCOUNT_VAULT_KEY);
      await removeVerifiedStorageKey(api.storage.session,COOKIE_ACCOUNT_SESSION_KEY,
        '卸载 Cookie 账号加密会话');
      await removeVerifiedStorageKey(api.storage.session,COOKIE_ACCOUNT_SEEN_KEY,
        '卸载 Cookie 自动切换状态');
    }
    // Delete private bookmark ownership IDs but do not silently remove user bookmarks.
    await removeVerifiedKey(api,BOOKMARK_OWNED_STORE_PREFIX+id);
    if(id==='time-review')await removeVerifiedKey(api,TIME_REVIEW_KEY);
    if(id===TAB_SHELF_ID)await removeVerifiedKey(api,TAB_SHELF_STORE);
    await stopManagedSiteBudgetForTool(api,id,{cleanup:true});
    await cleanupUninstalledStayFocus(api,id,removeVerifiedKey,
      key=>removeVerifiedStorageKey(api.storage.session,key,'卸载专注会话'));
    await cleanupUninstalledAdblock(api,id,removeVerifiedKey);
    await cleanupUninstalledAiAccess(api,id,removeVerifiedKey);
    for(const store of [SIDEBAR_TOOL_ENABLE_STORE,READING_TOC_SITE_STORE,READING_TOC_VISIBILITY_STORE,READING_TOC_PAGE_RULES_STORE,CLIP_SITE_STORE,CAPTURE_SITE_STORE,PROMPT_SHORTCUTS_SITE_CLEANUP_STORE,MARKET_PROVENANCE_STORE,BROWSER_MENU_GRANTS_STORE,MANAGED_SITE_REVIEWED_SCOPE_STORE]){
      const raw=(await api.storage.local.get(store))[store];
      const original=store===SIDEBAR_TOOL_ENABLE_STORE?requireToolEnableRecords(raw):
        raw===undefined?{}:raw;
      if(!original||typeof original!=='object'||Array.isArray(original))
        throw error('卸载权限或来源记录损坏，已停止清理以保护其他工具数据','E_STORAGE_CORRUPT');
      if(!Object.hasOwn(original,id))continue;
      const updated={...original};delete updated[id];
      await writeVerifiedLocalValue(api,store,updated,original,'卸载权限与来源清理');
    }
    if(id===KNOWLEDGE_TOOL_ID){
      const entries=await api.storage.session.get(null);
      const keys=Object.keys(entries||{}).filter(key=>key.startsWith(KNOWLEDGE_WORKSPACE_PREFIX));
      for(const key of keys)await removeVerifiedStorageKey(api.storage.session,key,'卸载会话数据清理');
    }
    if(id===READING_TOC_TOOL_ID){
      const entries=await api.storage.local.get(null);
      const keys=Object.keys(entries||{}).filter(key=>key.startsWith(READING_TOC_PLACEMENT_PREFIX)||key.startsWith('opendesk.sidebar-tools.toc-collapse.v1:'));
      for(const key of keys)await removeVerifiedKey(api,key);
    }
    if(localFailure)throw localFailure;
    const fresh=await getPendingToolCleanups(api);
    if(Object.hasOwn(fresh,id)){
      if(!sameStorageValue(fresh[id],pending[id]))throw unknownStorageOutcome(null,'卸载实例记录变化');
      const receipt=fresh[id].removedInstallation;
      if(receipt){
        const epochs=requireToolRevocationEpochs((await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]);
        if(epochs[id]!==receipt.uninstallEpoch)throw unknownStorageOutcome(null,'卸载实例代际变化');
        const raw=(await api.storage.local.get(TOOL_UNINSTALL_RECEIPTS_STORE))[TOOL_UNINSTALL_RECEIPTS_STORE];
        const receipts=requireToolUninstallReceipts(raw);
        // Persist proof only after all old data, permissions and native effects
        // are retired. The pending marker remains the gate until this succeeds.
        await writeVerifiedLocalValue(api,TOOL_UNINSTALL_RECEIPTS_STORE,
          {...receipts,[id]:receipt},raw,'卸载完成实例记录');
      }
      const updated={...fresh};delete updated[id];
      await writeVerifiedLocalValue(api,TOOL_CLEANUP_STORE,updated,fresh,'卸载恢复记录');
    }
  }catch(cause){
    throw error('工具已从安装列表移除，但数据或权限清理未完成；可在「扩展」中恢复清理。'+
      String(cause?.message||cause).slice(0,120),'E_TOOL_UNINSTALL_CLEANUP');
  }
  return {state:'cleaned',toolId:id};
}
export async function retryUninstalledToolCleanup({api,lockManager,id,pageClient=null}){
  if(!lockManager?.request)throw error('浏览器缺少安全存储锁','E_TOOL_LOCK');
  return lockManager.request('opendesk.sidebar-tools:tool:'+id,()=>
    lockManager.request('opendesk.sidebar-tools:catalog',()=>cleanupUninstalledToolLocked(api,id,{pageClient,lockManager})));
}
export function checkInstalledAppPage(pageClient,owner){
  return requestAppLifecycle(pageClient,'checkAppPage',owner);
}
async function requestAppLifecycle(pageClient,type,payload,tool=null){
  if(typeof pageClient?.request!=='function')throw error('应用网页安装服务未连接；原安装与数据保留','E_HOST_UNAVAILABLE');
  const result=await pageClient.request(type,payload);
  if(type==='synchronizeAppPages'){
    if(result?.status!=='synchronized'||!Array.isArray(result.cleanupPending))
      throw unknownStorageOutcome(null,'应用网页模块清理');
    if(result.revocationPending!==undefined&&!Array.isArray(result.revocationPending))
      throw unknownStorageOutcome(null,'应用网页停用回执');
    // Older workers did not separate native revocation from old DOM disposal.
    // Only an explicit new receipt can make cleanup advisory rather than a gate.
    if((result.revocationPending??result.cleanupPending).length)
      throw error((tool?'安装包已保存，网页功能尚未就绪。':'')+
        '旧版网页功能尚未确认退出。请先保存相关网页中的内容并刷新这些网页，'+
        (tool?'再返回继续安装。':'再重新执行本次操作。'),
        'E_PAGE_CLEANUP_PENDING');
  }else if(type==='prepareAppPage'){
    if(result?.status!=='prepared'||result.toolId!==payload.tool.id||
       result.packageHash!==await sidebarToolPackageHash(payload.tool)||
       result.programId!==payload.tool.pageModule.programId||result.sourceHash!==payload.tool.pageModule.sourceHash)
      throw error('应用网页模块预检回执不匹配','E_PAGE_INSTALL_PENDING');
  }else{
    const validState=['registered','fixed'].includes(result?.nativeState)&&result.ready===true||result?.nativeState==='disabled'||
      result?.nativeState==='waiting-user-scripts'&&result.ready===false;
    if(result?.status!==(type==='importAppPage'?'installed':'verified')||!validState||
       !shaPattern.test(result.manifestHash)||result.appOwner?.toolId!==payload.toolId||
       result.appOwner?.packageHash!==payload.packageHash||result.appOwner?.installEpoch!==payload.installEpoch||
       result.programId!=='app.'+payload.toolId||tool&&result.sourceHash!==tool.pageModule.sourceHash)
      throw unknownStorageOutcome(null,'应用网页安装回执');
  }
  return result;
}
export async function canonicalSha256(tool){
  const bytes=new TextEncoder().encode(serializeSidebarToolPackage(tool));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
    value=>value.toString(16).padStart(2,'0')).join('');
}
// Only trusted, same-source v3->v3 upgrades may rebind site review. The old
// finite Driver policy (not app JS) is hashed in the EXISTING install journal;
// recovery checks the hash before any scope write. Chrome origins and policy
// are independently checked by the Driver at every native operation.
async function siteScopePolicyHash(policy){
  const normalized=normalizeManagedSiteV3Policy(policy);
  const bytes=new TextEncoder().encode(stableStorageString(normalized));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}
async function readSiteScopeTransferPlan(api,{id,source,fromEpoch,fromHash,toEpoch,toHash}){
  const saved=await api.storage.local.get([MANAGED_SITE_BUDGET_STORE,MANAGED_SITE_REVIEWED_SCOPE_STORE]);
  const row=saved[MANAGED_SITE_BUDGET_STORE]?.[id];
  if(!row||row.kind!=='site-budget.v3')return null;
  // A stale or local-reviewed ledger is not evidence of a market-owned
  // grant. Never transfer it on the basis of the candidate's own claims.
  if(row.epoch!==fromEpoch||row.packageHash!==fromHash||row.source!==source)
    return null;
  const scopes=saved[MANAGED_SITE_REVIEWED_SCOPE_STORE];
  if(scopes!==undefined&&(!scopes||typeof scopes!=='object'||Array.isArray(scopes)))
    throw error('应用网站授权账本损坏，禁止迁移','E_SITE_SCOPE_CORRUPT');
  if(!scopes||!Object.hasOwn(scopes,id))return null;
  const normalized=normalizeManagedSiteV3Policy(row.policy);
  const proposed=rebindReviewedManagedSiteScopes(scopes,
    {id,fromEpoch,fromHash,toEpoch,toHash,policy:normalized});
  if(sameStorageValue(scopes,proposed))return null;
  return {fromEpoch,fromHash,policyHash:await siteScopePolicyHash(normalized)};
}
async function transferReviewedSiteScopeLocked(api,lockManager,{id,source,toEpoch,toHash,scope}){
  if(!scope)return;
  const [installed,identity,epochs,ledger]=await Promise.all([
    getInstalledSidebarTools(api),
    api.storage.local.get(MARKET_PROVENANCE_STORE),
    api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE),
    api.storage.local.get(MANAGED_SITE_BUDGET_STORE)
  ]);
  const current=installed.find(row=>row.id===id);
  const provenance=identity[MARKET_PROVENANCE_STORE]?.[id];
  const active=ledger[MANAGED_SITE_BUDGET_STORE]?.[id];
  if(!current||!current.capabilities.includes(MANAGED_SITE_BUDGET_CAPABILITY)||
     current.backgroundPolicy?.kind!=='site-budget.v3'||
     await sidebarToolPackageHash(current)!==toHash||
     epochs[TOOL_REVOCATION_EPOCHS_STORE]?.[id]!==toEpoch||
     provenance?.marketId!==source||provenance?.version!==current.version||
     provenance?.sha256!==await canonicalSha256(current)||
     active?.kind!=='site-budget.v3'||active.source!==source||
     !((active.epoch===scope.fromEpoch&&active.packageHash===scope.fromHash)||
       (active.epoch===toEpoch&&active.packageHash===toHash))||
     await siteScopePolicyHash(active.policy)!==scope.policyHash)
    throw error('同来源网站授权迁移身份或持久策略已变化，请恢复核对',
      'E_MIGRATION_SCOPE_CHANGED');
  await lockManager.request('opendesk.browser:managed-site-site-grants',async()=>{
    // The old Host may have been awaiting a real consent click. Recheck the
    // committed installed owner and provenance under the grants lock before
    // carrying its already-reviewed scope to the new generation.
    const nowInstalled=(await getInstalledSidebarTools(api)).find(row=>row.id===id);
    const nowEpoch=(await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))
      [TOOL_REVOCATION_EPOCHS_STORE]?.[id];
    if(!sameSidebarToolPackage(nowInstalled,current)||nowEpoch!==toEpoch)
      throw error('应用升级期间身份已更换','E_MIGRATION_SCOPE_CHANGED');
    const raw=(await api.storage.local.get(MANAGED_SITE_REVIEWED_SCOPE_STORE))
      [MANAGED_SITE_REVIEWED_SCOPE_STORE];
    if(!raw||!Object.hasOwn(raw,id))
      throw error('旧版网站授权已被撤销或丢失，不能伪报迁移完成',
        'E_MIGRATION_SCOPE_CHANGED');
    const next=rebindReviewedManagedSiteScopes(raw,{id,
      fromEpoch:scope.fromEpoch,fromHash:scope.fromHash,
      toEpoch,toHash,policy:active.policy});
    if(!sameStorageValue(raw??{},next))
      await writeVerifiedLocalValue(api,MANAGED_SITE_REVIEWED_SCOPE_STORE,next,raw,
        '跨安装代际网站授权');
  });
}

// Submit package bytes and their generation together through the existing
// storage/locks. Chrome writes are not a cross-call transaction: partial or
// unreadable outcomes stay unknown and must never trigger an automatic replay.
async function commitInstalledSidebarTools(api,next,previous,nextEpochs,previousEpochs,menuUpdate,adblockUpdate,sourceGrantUpdates=[]){
  const updates={[SIDEBAR_TOOL_STORE]:next,[TOOL_REVOCATION_EPOCHS_STORE]:nextEpochs,
    ...(menuUpdate?{[BROWSER_MENU_GRANTS_STORE]:menuUpdate.next}:{}),
    ...(adblockUpdate?{[ADBLOCK_STORE]:adblockUpdate.next}:{}),
    ...Object.fromEntries(sourceGrantUpdates.map(row=>[row.key,row.next]))};
  const prior={[SIDEBAR_TOOL_STORE]:previous,[TOOL_REVOCATION_EPOCHS_STORE]:previousEpochs,
    ...(menuUpdate?{[BROWSER_MENU_GRANTS_STORE]:menuUpdate.previous}:{}),
    ...(adblockUpdate?{[ADBLOCK_STORE]:adblockUpdate.previous}:{}),
    ...Object.fromEntries(sourceGrantUpdates.map(row=>[row.key,row.previous]))};
  let failure=null;
  try{await api.storage.local.set(updates);}
  catch(cause){failure=cause;}
  let actual;
  try{
    actual=Object.assign({},...await Promise.all(Object.keys(updates).map(key=>api.storage.local.get(key))));
  }catch(cause){throw unknownStorageOutcome(cause,'工具安装及实例代际');}
  if(Object.keys(updates).every(key=>sameStorageValue(actual[key],updates[key])))
    return {confirmed:true,acknowledgementLost:Boolean(failure)};
  if(failure&&Object.keys(prior).every(key=>sameStorageValue(actual[key],prior[key])||
     (key===SIDEBAR_TOOL_STORE&&actual[key]===undefined&&previous.length===0)))
    throw classifyStorageWriteError(failure,'工具安装及实例代际');
  throw unknownStorageOutcome(failure,'工具安装及实例代际');
}
function matchesPreviousProvenance(row,source){
  const previous=row.previousProvenance;
  return validMarketProvenance(previous)&&previous.marketId===row.marketId&&sameStorageValue(previous,source);
}
// Never replay an unknown operation. The installed package and local provenance,
// not the market directory, are the only inputs for recovery.
export async function reconcileMarketOperation(api,operationId,expectedPackage=null,{pageClient=null}={}){
  if(!opPattern.test(operationId))throw error('事务 ID 无效','E_MARKET_IDENTITY');
  const [stored,installed,provenance]=await Promise.all([
    api.storage.local.get(MARKET_OPERATIONS_STORE),getInstalledSidebarTools(api),
    api.storage.local.get(MARKET_PROVENANCE_STORE)]);
  const row=recoverableOperations(stored[MARKET_OPERATIONS_STORE])[operationId];
  if(!row)return {state:'missing',operationId};
  const current=installed.find(tool=>tool.id===row.toolId);
  let matched=Boolean(current&&current.version===row.version&&
    row.marketId==='opendesk/'+row.toolId&&
    (!expectedPackage||sameSidebarToolPackage(current,expectedPackage)));
  if(matched){
    await verifySidebarToolBackground(current);
    matched=await canonicalSha256(current)===row.sha256;
    if(matched&&Object.hasOwn(row,'installEpoch')){
      const epochs=requireToolRevocationEpochs((await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]);
      matched=typeof row.installEpoch==='string'&&row.installEpoch.length>0&&epochs[row.toolId]===row.installEpoch;
    }
  }
  const source=(provenance[MARKET_PROVENANCE_STORE]||{})[row.toolId];
  const sourceMatched=source?.marketId===row.marketId&&source.sha256===row.sha256&&source.version===row.version&&
    sameMarketSource(source,row);
  const sourceConflicts=Boolean(source&&!sourceMatched&&!matchesPreviousProvenance(row,source));
  let verifiedPage=null;
  if(matched&&current?.pageModule){
    try{
      const receipt=await requestAppLifecycle(pageClient,'verifyAppPage',{toolId:current.id,
        packageHash:await sidebarToolPackageHash(current),installEpoch:row.installEpoch},current);
      verifiedPage={nativeState:receipt.nativeState,owner:receipt.appOwner};
    }catch{/* Unknown native effects stay unresolved; never import on recovery. */}
  }
  let state;
  if(!matched||sourceConflicts||(current?.pageModule&&!verifiedPage))state=row.state==='failed'?'failed':'outcome-unknown';
  else state=sourceMatched&&row.state==='succeeded'?'succeeded':'needs-finalization';
  return {state,operationId,toolId:row.toolId,marketId:row.marketId,
    ...(state==='succeeded'&&verifiedPage?{verifiedPage}:{}),
    installedVersion:current?.version||null,packageVerified:matched,provenanceVerified:sourceMatched};
}
export async function recoverMarketOperation({api,lockManager,operationId,expectedIdentity=null,pageClient=null}){
  if(!opPattern.test(operationId))throw error('事务 ID 无效','E_MARKET_IDENTITY');
  const stored=await api.storage.local.get(MARKET_OPERATIONS_STORE);
  const row=recoverableOperations(stored[MARKET_OPERATIONS_STORE])[operationId];
  if(!row)return {state:'missing',operationId};
  if(expectedIdentity&&['toolId','marketId','version','sha256',...sourceKeys].some(key=>
    Object.hasOwn(expectedIdentity,key)&&expectedIdentity[key]!==row[key]))
    throw error('安装事务与所选固定版本不一致','E_MARKET_IDENTITY');
  if(!lockManager?.request)throw error('浏览器缺少安全存储锁','E_TOOL_LOCK');
  return lockManager.request('opendesk.sidebar-tools:tool:'+row.toolId,()=>
    lockManager.request('opendesk.sidebar-tools:catalog',async()=>{
      const matchesIdentity=active=>active&&['toolId','marketId','version','sha256',...sourceKeys].every(key=>active[key]===row[key])&&
        Object.hasOwn(active,'installEpoch')===Object.hasOwn(row,'installEpoch')&&active.installEpoch===row.installEpoch&&
        Object.hasOwn(active,'previousProvenance')===Object.hasOwn(row,'previousProvenance')&&
        sameStorageValue(active.previousProvenance,row.previousProvenance)&&
        Object.hasOwn(active,'legacyFocusUpgrade')===Object.hasOwn(row,'legacyFocusUpgrade')&&
        sameStorageValue(active.legacyFocusUpgrade,row.legacyFocusUpgrade);
      const locked=(await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE];
      if(!matchesIdentity(recoverableOperations(locked)[operationId]))
        throw unknownStorageOutcome(null,'市场事务身份已变化');
      const checked=await reconcileMarketOperation(api,operationId,null,{pageClient});
      if(checked.state!=='needs-finalization')return checked;
      const saved=(await api.storage.local.get(MARKET_PROVENANCE_STORE))[MARKET_PROVENANCE_STORE]||{};
      // Only the exact baseline accepted under the original install lock may
      // advance to this already committed release. Older journals fail closed.
      if(saved[row.toolId]&&!checked.provenanceVerified&&!matchesPreviousProvenance(row,saved[row.toolId]))
        return {...checked,state:'outcome-unknown'};
      if(hasOnlineSource(row)&&!onlineUpdateSource(row))throw unknownStorageOutcome(null,'在线安装来源');
      const identity={marketId:row.marketId,sha256:row.sha256,version:row.version,...sourceFields(row)};
      if(!checked.provenanceVerified)await writeVerifiedLocalValue(api,MARKET_PROVENANCE_STORE,
        {...saved,[row.toolId]:identity},saved,'市场来源恢复');
      // A partial package commit can already have advanced the installed
      // epoch while the independently reviewed site grant still names the
      // previous one. Journal recovery must finish that exact scope transfer
      // BEFORE calling the market operation succeeded; no new approval or
      // arbitrary candidate code is consumed a second time.
      if(row.scopeTransfer){
        if(typeof row.installEpoch!=='string'||!row.installEpoch)
          throw unknownStorageOutcome(null,'应用网站授权代际');
        const current=(await getInstalledSidebarTools(api)).find(tool=>tool.id===row.toolId);
        if(!current||await canonicalSha256(current)!==row.sha256)
          throw unknownStorageOutcome(null,'应用升级包身份');
        await transferReviewedSiteScopeLocked(api,lockManager,{
          id:row.toolId,source:row.marketId,toEpoch:row.installEpoch,
          toHash:await sidebarToolPackageHash(current),scope:row.scopeTransfer
        });
      }
      // Never finalize a legacy owner transfer from package/provenance alone.
      // Resume the stored immutable snapshot without running candidate JS.
      let migrationReceipt=null;
      if(row.legacyFocusUpgrade)
        migrationReceipt=await finishLegacyFocusUpgradeLocked({
          api,lockManager,descriptor:row.legacyFocusUpgrade});
      const original=(await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE]||{};
      const active=recoverableOperations(original)[operationId];
      if(!matchesIdentity(active))
        throw unknownStorageOutcome(null,'市场事务恢复');
      await writeVerifiedLocalValue(api,MARKET_OPERATIONS_STORE,trimmedOperations({
        ...original,[operationId]:{...active,state:'succeeded',reason:'reconciled-local',
          ...(migrationReceipt?{migrationReceipt}:{}),
          updatedAt:Date.now()}}),original,'市场事务恢复');
      return reconcileMarketOperation(api,operationId,null,{pageClient});
    }));
}
// Granting the approved sites can unblock the first-run installer while the
// local review is open. A completed, identical preinstall already satisfies
// that first-time request. Verify under the same locks without reinstalling,
// replacing its source, or treating a partial operation as success.
async function verifyConcurrentPreinstall(api,tool,pageClient){
  const saved=await api.storage.local.get([DEFAULT_PREINSTALL_STORE,MARKET_OPERATIONS_STORE,
    MARKET_PROVENANCE_STORE,TOOL_REVOCATION_EPOCHS_STORE,TOOL_CLEANUP_STORE]);
  if(!saved[DEFAULT_PREINSTALL_STORE])return null;
  const marker=validDefaultPreinstallMarker(saved[DEFAULT_PREINSTALL_STORE]);
  if(!Array.isArray(marker.plan)||marker.extensionVersion!==api.runtime?.getManifest?.().version)return null;
  const entry=marker.plan.find(row=>row?.toolId===tool.id&&row.version===tool.version);
  const operation=recoverableOperations(saved[MARKET_OPERATIONS_STORE])[entry?.operationId];
  const epoch=requireToolRevocationEpochs(saved[TOOL_REVOCATION_EPOCHS_STORE])[tool.id];
  if(!epoch||operation?.installEpoch!==epoch||operation.toolId!==tool.id||operation.version!==tool.version||
     operation.marketId!=='opendesk/'+tool.id||operation.sha256!==entry.sha256||
     requirePendingToolCleanups(saved[TOOL_CLEANUP_STORE])[tool.id])return null;
  const hash=await canonicalSha256(tool);
  if(hash!==operation.sha256)return null;
  const source=saved[MARKET_PROVENANCE_STORE]?.[tool.id];
  if(operation.state!=='succeeded'||source?.marketId!==operation.marketId||
     source.sha256!==hash||source.version!==tool.version)return null;
  const page=await requestAppLifecycle(pageClient,'verifyAppPage',{toolId:tool.id,
    packageHash:await sidebarToolPackageHash(tool),installEpoch:epoch},tool);
  if(page.nativeState==='disabled')return null;
  return {state:'already-installed',tool,
    ...(page.nativeState==='waiting-user-scripts'?{pageActivationPending:true}:{})};
}
export async function installReviewedSidebarTool({api,lockManager,candidate,baseline=null,
  market=null,reviewApproved=false,approveUpdate=()=>true,approveSourceChange=null,commitIntent=null,
  resumeReviewedOperation=null,
  fetcher=globalThis.fetch,pageClient=null,repairMissingPageModule=false,baselineInstallEpoch=undefined,
  baselineProvenance=undefined,verifyMarketCandidate=verifyOnlineMarketCandidate}){
  if(reviewApproved!==true)throw error('必须先经过用户明确安装审阅','E_REVIEW_REQUIRED');
  const tool=await verifySidebarToolBackground(candidate);
  validateDocumentCommand(tool);
  const identity=marketIdentity(market,tool);
  await assertNoPendingOnlineOperation(api,tool,identity);
  let onlineVerification=null;
  const verifyOnline=async()=>{if(hasOnlineSource(identity))onlineVerification=await verifyMarketCandidate(tool,identity,{api,fetcher});};
  const beginVerifiedOperation=async work=>{
    if(!hasOnlineSource(identity))return work();
    if(typeof onlineVerification?.assertCurrent!=='function')
      throw error('在线发行缺少安装前核验回执','E_UPDATE_INDEX_CHANGED');
    return lockManager.request(UPDATE_NOTICE_LOCK,{mode:'exclusive'},async()=>{
      await onlineVerification.assertCurrent();
      return work();
    });
  };
  await verifyOnline();
  if(tool.pageModule)await requestAppLifecycle(pageClient,'prepareAppPage',{tool});
  // Managed policy compatibility is decided by the running, precompiled Worker
  // BEFORE the registry's commit boundary. Installation never executes package JS.
  if(tool.capabilities.includes(MANAGED_SITE_BUDGET_CAPABILITY)){
    let response;
    try{response=await api.runtime.sendMessage({protocol:MANAGED_SITE_BUDGET_PROTOCOL,
      toolId:tool.id,operation:'probe'});}
    catch{throw error('公共后台能力无法连接到真实 Worker','E_TOOL_RUNTIME_UNAVAILABLE');}
    if(!response?.ok)throw error(response?.error?.message||
      '当前浏览器未实现此受管后台合同',response?.error?.code||'E_TOOL_RUNTIME_UNAVAILABLE');
    assertManagedSitePolicySupported(tool,response.data);
  }
  // Official provenance needs a verified release. A user-reviewed local file
  // can use any tool ID without claiming that provenance; source replacement
  // below clears the old official record only after the package commits.
  if(identity&&!hasOnlineSource(identity)&&tool.id===OFFICIAL_READING_TOC_RELEASE.id&&
     (identity?.marketId!==OFFICIAL_READING_TOC_RELEASE.marketId||
      identity.sha256!==OFFICIAL_READING_TOC_RELEASE.sha256||
      tool.version!==OFFICIAL_READING_TOC_RELEASE.version)){
    if(identity?.marketId!==OFFICIAL_READING_TOC_RELEASE.marketId||
       typeof api?.runtime?.getURL!=='function')
      throw error('阅读目录是官方保留 ID，请从内置官方目录安装经过校验的发行包','E_OFFICIAL_ID_RESERVED');
    const {apps}=await loadOfficialCatalog({api,fetcher});
    const release=apps.find(row=>row.toolId===tool.id&&row.id===identity.marketId&&
      row.version===tool.version&&row.sha256===identity.sha256);
    if(!release)
      throw error('阅读目录安装包与内置官方目录不一致，请重新选择经过校验的发行包','E_OFFICIAL_ID_RESERVED');
    await verifyReviewedOfficialTool(release,tool,{api,fetcher});
  }
  if(!lockManager?.request)throw error('浏览器缺少安全存储锁','E_TOOL_LOCK');
  const lock=(name,work)=>lockManager.request('opendesk.sidebar-tools:'+name,work);
  return lock('tool:'+tool.id,()=>lock('catalog',async()=>{
    await assertNoPendingOnlineOperation(api,tool,identity);
    let pageCleanupPending=false,pageActivationPending=false;
    const installed=await getInstalledSidebarTools(api);
    const existing=installed.find(row=>row.id===tool.id)||null;
    if(existing?.pageModule&&!pageClient?.request)
      throw error('应用网页服务未连接；无法安全更换现有网页模块','E_HOST_UNAVAILABLE');
    if(Boolean(existing)!==Boolean(baseline)||
       (existing&&!sameSidebarToolPackage(existing,baseline))){
      if(!baseline&&baselineInstallEpoch===null&&!identity&&tool.pageModule&&sameSidebarToolPackage(existing,tool)){
        const confirmed=await verifyConcurrentPreinstall(api,tool,pageClient);
        if(confirmed)return confirmed;
      }
      throw error('安装状态已发生变化，请重新审阅','E_TOOL_CHANGED');
    }
    // A same-byte reinstall still creates a different authority instance.
    if(baselineInstallEpoch!==undefined){
      const epochs=requireToolRevocationEpochs((await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE]);
      if((epochs[tool.id]??null)!==baselineInstallEpoch)
        throw error('安装实例已发生变化，请重新审阅','E_TOOL_CHANGED');
    }
    const provenance=(await api.storage.local.get(MARKET_PROVENANCE_STORE))[MARKET_PROVENANCE_STORE]||{};
    if(typeof provenance!=='object'||Array.isArray(provenance))
      throw error('安装来源记录损坏；未修改安装','E_STORAGE_CORRUPT');
    if(baselineProvenance!==undefined&&!sameStorageValue(provenance[tool.id]??null,baselineProvenance))
      throw error('安装来源在审阅后变化，请重新审阅','E_TOOL_CHANGED');
    let sourceChanged=false;
    if(!identity&&existing&&provenance[tool.id]&&!sameSidebarToolPackage(existing,tool)){
      if(typeof approveSourceChange!=='function')
        throw error('官方来源工具不能被本地包静默接管，请审核来源替换','E_PUBLISHER_CONFLICT');
      if(await approveSourceChange(existing,tool)!==true)return {state:'cancelled',tool};
      sourceChanged=true;
    }
    if(identity&&existing&&!sameSidebarToolPackage(existing,tool)){
      const record=provenance[tool.id];
      const verifiedSource=validMarketProvenance(record)&&record.marketId===identity.marketId&&
        record.version===existing.version&&record.sha256===await canonicalSha256(existing)&&sameMarketSource(record,identity);
      if(!verifiedSource){
        if(typeof approveSourceChange!=='function')
          throw error('此工具 ID 已被其他来源使用，必须明确审核来源替换','E_PUBLISHER_CONFLICT');
        if(await approveSourceChange(existing,tool)!==true)return {state:'cancelled',tool};
        sourceChanged=true;
      }
    }
    if(identity&&await canonicalSha256(tool)!==identity.sha256)
      throw error('待安装包的规范化摘要与市场审阅记录不一致','E_MARKET_IDENTITY');
    const readFreshInstallationState=async()=>{
      await assertNoPendingOnlineOperation(api,tool,identity);
      if(hasOnlineSource(identity)){
        const sourceNow=(await api.storage.local.get(MARKET_PROVENANCE_STORE))[MARKET_PROVENANCE_STORE]?.[tool.id];
        if(!sameStorageValue(provenance[tool.id]??null,sourceNow??null)||
          !sameStorageValue(installed,await getInstalledSidebarTools(api)))
          throw error('本机安装或来源在核验期间变化，请重新审阅','E_TOOL_CHANGED');
      }
      const rawEpochs=(await api.storage.local.get(TOOL_REVOCATION_EPOCHS_STORE))[TOOL_REVOCATION_EPOCHS_STORE];
      const epochs=requireToolRevocationEpochs(rawEpochs);
      if(baselineInstallEpoch!==undefined&&(epochs[tool.id]??null)!==baselineInstallEpoch)
        throw error('安装实例在核验期间变化，请重新审阅','E_TOOL_CHANGED');
      return {rawEpochs,epochs};
    };
    if(existing&&sameSidebarToolPackage(existing,tool)){
      if((hasOnlineSource(identity)||hasOnlineSource(provenance[tool.id]))&&
        (!identity||!validMarketProvenance(provenance[tool.id])||!sameMarketSource(identity,provenance[tool.id])||
          provenance[tool.id].marketId!==identity.marketId||
          provenance[tool.id].sha256!==identity.sha256||provenance[tool.id].version!==tool.version))
        throw error('同版本安装不能补造或更换发行来源；请审阅新版本','E_PUBLISHER_CONFLICT');
      await verifyOnline();
      const {epochs}=await readFreshInstallationState();
      // Ordinary reconciliation only verifies. A fresh explicit package review
      // may complete a missing companion after original cleanup is confirmed;
      // an existing/unknown installation must never be resubmitted.
      const original=identity?(await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE]||{}:null;
      if(identity&&original[identity.operationId])throw error('事务已存在，请先核对原结果','E_OUTCOME_UNKNOWN');
      const journal=identity?{marketId:identity.marketId,sha256:identity.sha256,toolId:tool.id,version:tool.version,...sourceFields(identity),
        ...(epochs[tool.id]?{installEpoch:epochs[tool.id]}:{}),reason:'already-installed'}:null;
      let journalStarted=false,repairAttempted=false;
      const writeJournal=async state=>{
        const current=(await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE]||{};
        const receipt=await writeVerifiedLocalValue(api,MARKET_OPERATIONS_STORE,trimmedOperations({...current,
          [identity.operationId]:{...journal,state,updatedAt:Date.now()}}),current,'市场事务记录');
        if(receipt.acknowledgementLost)throw unknownStorageOutcome(null,'市场事务写入回执');
      };
      const beginJournal=async()=>{
        await beginVerifiedOperation(async()=>{
          await readFreshInstallationState();
          if(commitIntent)await commitIntent();
          journalStarted=true;
          await writeJournal('reviewed');
        });
      };
      try{
        if(tool.pageModule){
          const cleanup=await requestAppLifecycle(pageClient,'synchronizeAppPages',{toolId:tool.id},tool);
          pageCleanupPending=cleanup.cleanupPending.length>0;
          let missing=false;
          if(repairMissingPageModule===true){
            const snapshot=await pageClient.request('listPagePrograms',{});
            if(!Array.isArray(snapshot?.installed)||snapshot.installed.some(row=>
              !row||typeof row.programId!=='string'))throw unknownStorageOutcome(null,'应用网页安装状态');
            missing=!snapshot.installed.some(row=>row.programId===tool.pageModule.programId);
          }
          if(missing){
            if(identity){await beginJournal();await writeJournal('committing');}
            repairAttempted=true;
          }
          const page=await requestAppLifecycle(pageClient,missing?'importAppPage':'verifyAppPage',{
            toolId:tool.id,packageHash:await sidebarToolPackageHash(tool),
            installEpoch:epochs[tool.id]},tool);
          pageActivationPending=page.nativeState==='waiting-user-scripts';
        }
        if(identity){
          if(!journalStarted)await beginJournal();
          const receipt=await writeVerifiedLocalValue(api,MARKET_PROVENANCE_STORE,{
            ...provenance,[tool.id]:{marketId:identity.marketId,sha256:identity.sha256,version:tool.version,...sourceFields(identity)}
          },provenance,'市场来源');
          if(receipt.acknowledgementLost)throw unknownStorageOutcome(null,'市场来源写入回执');
          await writeJournal('succeeded');
        }
        return {state:'already-installed',tool,...(pageCleanupPending?{pageCleanupPending:true}:{}),
          ...(pageActivationPending?{pageActivationPending:true}:{})};
      }catch(cause){
        // A repair or journal write crossed the commit boundary. Consume the
        // approval even when the native/storage receipt was lost.
        if(repairAttempted||journalStarted){
          if(journalStarted)try{await writeJournal('outcome-unknown');}catch{/* Preserve uncertain writes. */}
          throw Object.assign(unknownStorageOutcome(cause,'应用安装回执'),{
            installationEpoch:epochs[tool.id]??null});
        }
        throw cause;
      }
    }
    if(!existing&&(await getPendingToolCleanups(api))[tool.id])
      throw error('上次卸载仍有未完成的数据或权限清理；请先恢复清理后重新审阅安装',
        'E_TOOL_UNINSTALL_CLEANUP');
    if(existing){
      // Only the exact, journaled Stay Focus 1.0.10 -> public v3 handoff
      // below may cross this historical native-owner boundary. Every other
      // legacy-capability removal remains fail-closed.
      if(existing.capabilities.includes('focus.control')&&
         !tool.capabilities.includes('focus.control')&&
         !(existing.id==='stay-focus'&&tool.id==='stay-focus'&&
           tool.format==='opendesk.sidebar-tool.v2'&&
           tool.backgroundPolicy?.kind==='site-budget.v3'&&
           tool.capabilities.includes(MANAGED_SITE_BUDGET_CAPABILITY)))
        throw error('旧网站限制缺少受支持的无损升级迁移路径，原安装保持不变',
          'E_MIGRATION_REQUIRED');
      if(identity&&compareToolVersions(tool.version,existing.version)<=0)
        throw error('市场不允许同版本替换或自动降级','E_VERSION_CONFLICT');
      if(!(await approveUpdate(existing,tool)))return {state:'cancelled',tool};
    }
    // User review and lock waits cannot carry an old/withdrawn candidate across
    // the commit boundary. This only reads the original Worker and package.
    await verifyOnline();
    const {rawEpochs,epochs}=await readFreshInstallationState();
    const ops=identity?recoverableOperations((await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE]):null;
    const journal=identity&&ops[identity.operationId];
    // The bootstrap may continue its acknowledged pre-commit review under the
    // same locks. The journal must still match before any registry mutation.
    const resumeReview=resumeReviewedOperation&&identity&&!existing&&!tool.pageModule&&
      !hasOnlineSource(identity)&&!hasOnlineSource(journal)&&typeof commitIntent==='function'&&
      journal?.state==='reviewed'&&journal.toolId===tool.id&&journal.version===tool.version&&
      journal.marketId===identity.marketId&&journal.sha256===identity.sha256&&
      opPattern.test(journal.installEpoch)&&!journal.legacyFocusUpgrade&&!journal.scopeTransfer&&
      sameStorageValue(journal,resumeReviewedOperation);
    if((journal||resumeReviewedOperation)&&!resumeReview)
      throw error('事务已存在，请先恢复核对，不能再次提交','E_OUTCOME_UNKNOWN');
    const nextEpoch=resumeReview?journal.installEpoch:crypto.randomUUID();
    const prior=provenance[tool.id];
    const previousProvenance=identity&&existing&&validMarketProvenance(prior)&&prior.marketId===identity.marketId&&
      prior.version===existing.version&&
      await canonicalSha256(existing)===prior.sha256
      ?structuredClone(prior):null;
    const previousSameSource=previousProvenance&&!sourceChanged&&sameMarketSource(previousProvenance,identity);
    // Independent v3 apps may retain EXACTLY their previous approved site
    // scope, but only when both releases have verified same-source provenance.
    // No candidate JS runs and no new domain can be authorized by this path.
    const scopeTransfer=identity&&previousSameSource&&
      existing.backgroundPolicy?.kind==='site-budget.v3'&&
      tool.backgroundPolicy?.kind==='site-budget.v3'&&
      existing.capabilities.includes(MANAGED_SITE_BUDGET_CAPABILITY)&&
      tool.capabilities.includes(MANAGED_SITE_BUDGET_CAPABILITY)&&
      typeof epochs[tool.id]==='string'?
      await readSiteScopeTransferPlan(api,{id:tool.id,source:identity.marketId,
        fromEpoch:epochs[tool.id],fromHash:await sidebarToolPackageHash(existing),
        toEpoch:nextEpoch,toHash:await sidebarToolPackageHash(tool)}):null;
    const requiresLegacyFocusMigration=Boolean(existing?.capabilities.includes('focus.control')&&
      !tool.capabilities.includes('focus.control'));
    const legacyReadingUpgrade=await prepareLegacyReadingTocUpgrade({api,existing,candidate:tool});
    // Same-source provenance and old epoch/hash MUST be proven before any
    // package/ledger mutation; candidate JavaScript is never evaluated.
    let legacyFocusUpgrade=null;
    if(requiresLegacyFocusMigration){
      if(!identity||!previousSameSource)
        throw error('旧网站限制升级必须有相同官方来源的可验证历史包','E_MIGRATION_REQUIRED');
      legacyFocusUpgrade=await prepareLegacyFocusUpgrade({
        api,existing,candidate:tool,source:identity.marketId,
        previousProvenance,oldEpoch:epochs[tool.id],newEpoch:nextEpoch,
        operationId:identity.operationId
      });
    }
    const writeOp=async(state,reason='',migrationReceipt=null)=>{
      if(!identity)return;
      const original=(await api.storage.local.get(MARKET_OPERATIONS_STORE))[MARKET_OPERATIONS_STORE]||{};
      const updated={...original,[identity.operationId]:{marketId:identity.marketId,sha256:identity.sha256,...sourceFields(identity),
        toolId:tool.id,version:tool.version,installEpoch:nextEpoch,...(previousProvenance?{previousProvenance}:{}),
        ...(scopeTransfer?{scopeTransfer}:{}),
        ...(legacyFocusUpgrade?{legacyFocusUpgrade:legacyFocusUpgrade.descriptor}:{}),
        ...(migrationReceipt?{migrationReceipt}:{}),
        state,reason:reason.slice(0,140),updatedAt:Date.now()}};
      await writeVerifiedLocalValue(api,MARKET_OPERATIONS_STORE,trimmedOperations(updated),original,'市场事务记录');
    };
    let operationStarted=false,registryAttempted=false,registryCommitted=false,seeded=false;
    try{
      // The registry write is the commit boundary. Preserve the installed
      // tool's data and valid grants if that write fails. Orphan grants for
      // capabilities it never held must disappear before a new package is visible.
      await beginVerifiedOperation(async()=>{
        await readFreshInstallationState();
        // Consume the original handoff only after migration preflight and the
        // current local signed snapshot have both passed admission.
        if(identity&&commitIntent)await commitIntent();
        operationStarted=true;
        await writeOp('reviewed');
      });
      if(legacyFocusUpgrade){
        await writeLegacyFocusUpgradeSnapshot(api,legacyFocusUpgrade);
        await writeOp('migration-prepared');
      }
      await writeOp('committing');
      await writeLegacyReadingTocUpgrade(api,legacyReadingUpgrade);
      if(!existing){
        // Never delete a previous owner's private data before the registry
        // commit boundary. Explicit cleanup is required for orphaned IDs.
        const dataKey=sidebarToolStorageKey(tool.id);
        if((await api.storage.local.get(dataKey))[dataKey]!==undefined){
          const cleanup=(await getPendingToolCleanups(api))[tool.id];
          throw error(cleanup
            ?'此 ID 仍有上次卸载的本地数据；先在「我的应用」恢复清理后重新审阅安装'
            :'此 ID 存在未关联卸载确认的本地数据，安装已停止以保护内容；请先备份并核对原始数据，安装确认不会自动清理它',
          'E_TOOL_ORPHAN_DATA');
        }
      }
      const siteStores=[[READING_TOC_SITE_STORE,'page.toc'],[READING_TOC_PAGE_RULES_STORE,'page.toc'],
        [CLIP_SITE_STORE,'page.clip'],[CAPTURE_SITE_STORE,'page.capture'],
        [PROMPT_SHORTCUTS_SITE_CLEANUP_STORE,'page.prompts']];
      // Only the legacy non-official TOC positive allowlist grants access by ID.
      // Clear it in the SAME verified registry commit on a source change.
      // Official TOC/clip/capture/page-rule records include user opt-outs:
      // deleting those would expand access under the installation-once contract.
      const sourceGrantUpdates=[];
      // Keep TabDepot's enabled menu across a reviewed update of the same
      // payload. Commit it with the new epoch so old callers stay revoked.
      const previousEpoch=epochs[tool.id];
      if(!sourceChanged&&previousEpoch&&existing?.id===TAB_SHELF_ID&&
        existing.capabilities.includes(TAB_SHELF_CAPABILITY)&&
        sameStorageValue(existing.capabilities,tool.capabilities)&&
        existing.html===tool.html&&existing.css===tool.css&&existing.js===tool.js){
        const previous=(await api.storage.local.get(TAB_SHELF_STORE))[TAB_SHELF_STORE];
        if(previous?.menuEpoch===previousEpoch)
          sourceGrantUpdates.push({key:TAB_SHELF_STORE,previous,next:{...previous,menuEpoch:nextEpoch}});
      }
      for(const [key,capability] of siteStores)if(sourceChanged&&existing?.capabilities.includes(capability)&&
        key===READING_TOC_SITE_STORE&&tool.id!==READING_TOC_TOOL_ID){
        const previous=(await api.storage.local.get(key))[key];
        if(previous!==undefined&&(!previous||typeof previous!=='object'||Array.isArray(previous)))
          throw error('旧来源网站授权记录损坏','E_STORAGE_CORRUPT');
        if(previous&&Object.hasOwn(previous,tool.id)){
          const next={...previous};delete next[tool.id];sourceGrantUpdates.push({key,previous,next});
        }
      }
      const clearGrant=async store=>{
        const value=(await api.storage.local.get(store))[store]||{};
        if(Object.hasOwn(value,tool.id)){
          const updated={...value};delete updated[tool.id];
          await writeVerifiedLocalValue(api,store,updated,value,'工具网站授权清理');
        }
      };
      for(const [store,capability] of siteStores)
        if(!existing?.capabilities.includes(capability))await clearGrant(store);
      if(!existing)await clearGrant(BROWSER_MENU_GRANTS_STORE);
      // Cookie consent may cross a reviewed same-source update only with its
      // exact old identity and unchanged Cookie capabilities. Other grants in
      // this shared row must not become valid merely because Cookie is rebound.
      const cookieCaps=value=>value.capabilities.filter(cap=>cap.startsWith('browser.cookies.')).sort();
      const oldCookieCaps=existing?cookieCaps(existing):[],newCookieCaps=cookieCaps(tool);
      const mayPreserveCookies=existing&&!sourceChanged&&oldCookieCaps.length>0&&
        sameStorageValue(oldCookieCaps,newCookieCaps);
      const mayPreserveMenu=!sourceChanged&&existing?.capabilities.includes('browser.contextMenu')&&tool.capabilities.includes('browser.contextMenu');
      let rawBrowserGrants,browserGrants,previousBrowserGrant,previousMenu,preserveMenu=false,preserveCookies=false;
      if(mayPreserveCookies||mayPreserveMenu){
        rawBrowserGrants=(await api.storage.local.get(BROWSER_MENU_GRANTS_STORE))[BROWSER_MENU_GRANTS_STORE];
        if(rawBrowserGrants!==undefined&&(!rawBrowserGrants||typeof rawBrowserGrants!=='object'||Array.isArray(rawBrowserGrants)))
          throw error('工具浏览器授权记录损坏','E_STORAGE_CORRUPT');
        browserGrants=rawBrowserGrants||{};previousBrowserGrant=browserGrants[tool.id];
        previousMenu=previousBrowserGrant?.contextMenu??previousBrowserGrant;
        preserveCookies=Boolean(mayPreserveCookies&&previousBrowserGrant?.version===existing.version&&
          previousBrowserGrant.installEpoch===(epochs[tool.id]??null)&&
          previousBrowserGrant.packageHash===await sidebarToolPackageHash(existing)&&
          (Object.hasOwn(previousBrowserGrant,'cookieSites')||Object.hasOwn(previousBrowserGrant,'cookieAllSites')));
        preserveMenu=Boolean(mayPreserveMenu&&previousMenu?.version===existing.version&&
          previousMenu.installEpoch===(epochs[tool.id]??null)&&
          previousMenu.packageHash===await sidebarToolPackageHash(existing)&&
          Array.isArray(previousMenu.activeActions)&&Array.isArray(previousMenu.origins));
      }
      // Only a new installation with a genuinely absent namespace may receive
      // reviewed initialData. Never seed on upgrades, empty saved libraries, or
      // failed uninstall cleanup. The existing catalog/tool lock serializes writes.
      if(!existing&&tool.initialData!==undefined){
        const key=sidebarToolStorageKey(tool.id);
        if((await api.storage.local.get(key))[key]!==undefined)
          throw error('首次安装数据位置已被占用，拒绝覆盖','E_TOOL_ORPHAN_DATA');
        await writeVerifiedLocalValue(api,key,tool.initialData,undefined,'工具首次安装数据');
        seeded=true;
      }
      let menuUpdate=null;
      let reboundMenu;
      if(preserveMenu){
        const oldActions=existing.contributes.contextMenus.map(action=>action.actionId);
        const newActions=tool.contributes.contextMenus.map(action=>action.actionId);
        const activeActions=previousMenu.activeActions.length&&oldActions.every(id=>previousMenu.activeActions.includes(id))
          ?newActions:previousMenu.activeActions.filter(id=>newActions.includes(id));
        reboundMenu={...previousMenu,version:tool.version,
          installEpoch:nextEpoch,packageHash:await sidebarToolPackageHash(tool),activeActions};
      }
      if(preserveCookies||preserveMenu){
        const row=preserveCookies?{version:tool.version,installEpoch:nextEpoch,
          packageHash:await sidebarToolPackageHash(tool),
          ...(Object.hasOwn(previousBrowserGrant,'cookieSites')?{cookieSites:previousBrowserGrant.cookieSites}:{}),
          ...(Object.hasOwn(previousBrowserGrant,'cookieAllSites')?{cookieAllSites:previousBrowserGrant.cookieAllSites}:{})}:
          {...previousBrowserGrant};
        if(reboundMenu)row.contextMenu=reboundMenu;
        menuUpdate={previous:rawBrowserGrants,next:{...browserGrants,[tool.id]:row}};
      }
      const adblockUpdate=sourceChanged?null:await prepareReviewedAdblockUpdate(api,{
        existing,candidate:tool,oldEpoch:epochs[tool.id]??null,newEpoch:nextEpoch});
      const next=existing?installed.map(row=>row.id===tool.id?tool:row):[...installed,tool];
      // A new installation epoch cannot inherit an old local service credential
      // or leave its previous owner executing after replacement.
      if(existing)await stopInstalledProxy(api,existing,lockManager);
      if(existing?.capabilities.includes('localTasks'))await revokeLocalTasks(api,tool.id);
      registryAttempted=true;
      const registry=await commitInstalledSidebarTools(api,next,installed,{...epochs,[tool.id]:nextEpoch},rawEpochs,menuUpdate,adblockUpdate,sourceGrantUpdates);
      registryCommitted=true;
      // Even if the local readback is durable, an unacknowledged package commit
      // must require explicit recovery of provenance and operation state.
      if(registry.acknowledgementLost)throw unknownStorageOutcome(null,'工具包写入回执');
      // Removing a capability makes its prior grant unusable immediately;
      // now clear that record after the successful registry boundary.
      for(const [store,capability] of siteStores)
        if(existing?.capabilities.includes(capability)&&!tool.capabilities.includes(capability)&&
           !(legacyReadingUpgrade&&[READING_TOC_SITE_STORE,READING_TOC_PAGE_RULES_STORE].includes(store)))await clearGrant(store);
      if(identity){
        await writeVerifiedLocalValue(api,MARKET_PROVENANCE_STORE,{...provenance,[tool.id]:{
          marketId:identity.marketId,sha256:identity.sha256,version:tool.version,...sourceFields(identity)}},provenance,'市场来源');
      }else if(Object.hasOwn(provenance,tool.id)){
        const updated={...provenance};delete updated[tool.id];
        await writeVerifiedLocalValue(api,MARKET_PROVENANCE_STORE,updated,provenance,'旧市场来源清理');
      }
      if(tool.pageModule){
        const cleanup=await requestAppLifecycle(pageClient,'synchronizeAppPages',{toolId:tool.id},tool);
        pageCleanupPending=cleanup.cleanupPending.length>0;
        const page=await requestAppLifecycle(pageClient,'importAppPage',{
          toolId:tool.id,packageHash:await sidebarToolPackageHash(tool),installEpoch:nextEpoch},tool);
        pageActivationPending=page.nativeState==='waiting-user-scripts';
      }
      else if(existing?.pageModule){
        const cleanup=await requestAppLifecycle(pageClient,'synchronizeAppPages',{toolId:tool.id},tool);
        pageCleanupPending=cleanup.cleanupPending.length>0;
      }
      // Publish the scope on the same original Installer path, AFTER the
      // package, source and epoch have been read back. Any write ambiguity
      // leaves an unresolved market journal, not a fabricated success.
      if(scopeTransfer)await transferReviewedSiteScopeLocked(api,lockManager,{
        id:tool.id,source:identity.marketId,toEpoch:nextEpoch,
        toHash:await sidebarToolPackageHash(tool),scope:scopeTransfer});
      // The journal stays unresolved until the public Driver and old native
      // resources have both passed an independent readback.
      let migrationReceipt=null;
      if(legacyFocusUpgrade){
        // Persist handoff intent before old DNR/Alarm retirement, not after
        // the first native effect. Recovery never guesses whether it ran.
        await writeOp('native-handoff');
        migrationReceipt=await finishLegacyFocusUpgradeLocked({
          api,lockManager,descriptor:legacyFocusUpgrade.descriptor});
      }
      const cleanup=await getPendingToolCleanups(api);
      if(cleanup[tool.id]){
        const updated={...cleanup};delete updated[tool.id];
        await writeVerifiedLocalValue(api,TOOL_CLEANUP_STORE,updated,cleanup,'过期卸载记录清理');
      }
      await writeOp('succeeded','',migrationReceipt);
      return {state:'installed',tool,operationId:identity?.operationId||null,
        ...(pageCleanupPending?{pageCleanupPending:true}:{}),
        ...(pageActivationPending?{pageActivationPending:true}:{}),
        ...(migrationReceipt?{migrationReceipt}:{})};
    }catch(cause){
      if(!operationStarted)throw cause;
      // A confirmed pre-commit failure must not strand default data as an orphan,
      // but an unknown/committed registry outcome must NEVER delete it.
      if(seeded&&!registryCommitted&&cause?.code!=='E_OUTCOME_UNKNOWN'){
        try{
          const present=await getInstalledSidebarTools(api);
          if(!present.some(row=>row.id===tool.id)){
            const key=sidebarToolStorageKey(tool.id);
            const raw=(await api.storage.local.get(key))[key];
            if(!sameStorageValue(raw,tool.initialData))
              throw unknownStorageOutcome(null,'首次安装数据回滚前核对');
            await removeVerifiedStorageKey(api.storage.local,key,'首次安装数据回滚');
          }
        }catch(rollbackError){
          throw unknownStorageOutcome(rollbackError,'首次安装数据恢复');
        }
      }
      if(!registryCommitted&&cause?.code!=='E_OUTCOME_UNKNOWN'&&(!registryAttempted||
        ['E_HOST_STORAGE_WRITE','E_HOST_STORAGE_QUOTA'].includes(cause?.code))){
        try{await writeOp('failed',cause?.code||'pre-commit');}catch{}
        throw cause;
      }
      // A successful registry write followed by a metadata/ack failure is
      // neither a rollback nor a second invitation to consume user approval.
      try{await writeOp('outcome-unknown',cause?.code||'write-uncertain');}catch{}
      if(cause?.code==='E_PAGE_CLEANUP_PENDING')throw cause;
      const outcome=cause?.code==='E_OUTCOME_UNKNOWN'?cause:unknownStorageOutcome(cause,'工具安装');
      throw Object.assign(outcome,{installationEpoch:nextEpoch});
    }
  }));
}
