// Browser-wide, audited Managed Proxy Driver. No AI site, membership, Provider,
// license or product knowledge belongs here. Never expose raw ProxyConfig/PAC.
import {writeVerifiedLocalValue,sameStorageValue} from '../../ui/sidebar-tools/storage-state.js';
import {SIDEBAR_TOOL_STORE,validateSidebarToolPackage,sidebarToolPackageHash} from '../../ui/sidebar-tools/package.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE,TOOL_CLEANUP_STORE,
  requireToolEnableRecords,requireToolRevocationEpochs,requirePendingToolCleanups} from '../../ui/sidebar-tools/lifecycle.js';
import {normalizeManagedProxyConfig} from './browser-managed-proxy-config.js';
import {MANAGED_PROXY_DEVELOPMENT_ENABLED,isFixedDevelopmentManagedProxyConfig,
  getDevelopmentManagedProxyProfile} from './browser-managed-proxy-profiles.js';

export const MANAGED_PROXY_STORE='opendesk.browser.proxy.managed.v1';
export const MANAGED_PROXY_ALARM='opendesk.browser.proxy.managed.recover.v1';
// Historical lock identity is deliberately preserved across the migration;
// there must never be two concurrent writers to chrome.proxy.settings.
const PROXY_LOCK='opendesk.ai-access:proxy';
const LEGACY_STORES=['opendesk.ai-vip-share.state.v1','opendesk.ai-access.state.v1'];
const LEVELS=['not_controllable','controlled_by_other_extensions',
  'controllable_by_this_extension','controlled_by_this_extension'];
const fail=(code,message)=>Object.assign(new Error(message),{code});
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const exact=(value,names)=>plain(value)&&
  Object.keys(value).sort().join(',')===[...names].sort().join(',');

export function validateManagedProxyConfig(config){
  return validateConfig(config,false);
}
function validateConfig(config,recovery){
  if((MANAGED_PROXY_DEVELOPMENT_ENABLED||recovery)&&isFixedDevelopmentManagedProxyConfig(config))
    return {endpoint:{...config.endpoint},domains:[...config.domains].sort()};
  return normalizeManagedProxyConfig(config);
}
function ownerOf(context){
  const owner={toolId:context?.toolId,packageHash:context?.packageHash,
    installEpoch:context?.epoch??null};
  if(typeof owner.toolId!=='string'||!/^[a-z][a-z0-9-]{1,39}$/.test(owner.toolId)||
     typeof owner.packageHash!=='string'||!/^[0-9a-f]{64}$/.test(owner.packageHash)||
     !(owner.installEpoch===null||typeof owner.installEpoch==='string'&&
       /^[A-Za-z0-9._-]{1,180}$/.test(owner.installEpoch)))
    throw fail('E_PROXY_OWNER','Verified installed package identity is required');
  return owner;
}
const sameOwner=(a,b)=>Boolean(a&&b&&sameStorageValue(a,b));
// Static profiles remain the fallback for consumers without exact Host consent,
// and are always required for the separate fixed development HTTP exception.
function requireReviewedProfile(profiles,config,owner){
  if(isFixedDevelopmentManagedProxyConfig(config)){
    if(getDevelopmentManagedProxyProfile(owner))return;
    throw fail('E_PROXY_PROFILE_NOT_APPROVED','The fixed development route requires the build-pinned installed package');
  }
  const approved=Array.isArray(profiles)&&profiles.some(row=>{
    if(!exact(row,['reviewId','reviewedAt','reviewedBy','toolId','packageHash','config'])||
      typeof row.reviewId!=='string'||!/^[A-Z0-9][A-Z0-9._-]{5,79}$/.test(row.reviewId)||
      typeof row.reviewedAt!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(row.reviewedAt)||
      typeof row.reviewedBy!=='string'||!/^[A-Za-z0-9._-]{2,80}$/.test(row.reviewedBy)||
      row.toolId!==owner.toolId||row.packageHash!==owner.packageHash)return false;
    try{return sameStorageValue(validateManagedProxyConfig(row.config),config);}
    catch{return false;}
  });
  if(!approved)throw fail('E_PROXY_PROFILE_NOT_APPROVED',
    'A source-reviewed, package-bound proxy endpoint and domain profile is required');
}
function parseState(raw){
  if(raw===undefined)return null;
  const replacing=plain(raw)&&Object.hasOwn(raw,'previousConfig');
  if(!exact(raw,['schema','phase','owner','config',...(replacing?['previousConfig']:[])])||raw.schema!==1||
     !exact(raw.owner,['toolId','packageHash','installEpoch'])||
     !(replacing?['applying','stopping']:['applying','enabled','stopping','released']).includes(raw.phase))
    throw fail('E_PROXY_STATE','Managed Proxy journal is damaged; native settings have not been changed');
  ownerOf({...raw.owner,epoch:raw.owner?.installEpoch});
  // A production restart or package update may still need to release the
  // exact old development PAC. This does not admit any new ENABLE request.
  validateConfig(raw.config,true);
  if(replacing)validateConfig(raw.previousConfig,true);
  return raw;
}
function levelOf(row){
  return LEVELS.includes(row?.levelOfControl)?row.levelOfControl:'unknown';
}
export function compileManagedProxyPac(config,owner){
  return compilePac(config,owner,false);
}
function compilePac(config,owner,recovery){
  const safe=validateConfig(config,recovery);
  const identity=ownerOf({...owner,epoch:owner?.installEpoch});
  const directive=safe.mode==='direct'?'DIRECT':
    ({socks5:'SOCKS5 ',https:'HTTPS ',http:'PROXY '}[safe.endpoint.scheme])+
      safe.endpoint.host+':'+safe.endpoint.port;
  const lines=['// OpenDesk Managed Proxy owner '+JSON.stringify(identity),
    'function FindProxyForURL(url, host) {',
    '  host = String(host).toLowerCase().replace(/\\.$/, "");'];
  if(safe.mode==='direct'||safe.mode==='fixed_servers'){
    lines.push('  return '+JSON.stringify(directive)+';','}');
    return lines.join('\n');
  }
  for(const domain of safe.domains)lines.push(
    '  if (host === '+JSON.stringify(domain)+' || dnsDomainIs(host, '+
    JSON.stringify('.'+domain)+')) return '+JSON.stringify(directive)+';');
  lines.push('  return "DIRECT";','}');
  return lines.join('\n');
}
function desiredSettings(record){
  return {mode:'pac_script',pacScript:{
    data:compilePac(record.config,record.owner,true),mandatory:true}};
}
function matchesSettings(actual,record){
  try{return actual?.mode==='pac_script'&&actual.pacScript?.mandatory===true&&
    actual.pacScript?.data===desiredSettings(record).pacScript.data;}
  catch{return false;}
}
async function legacyHold(api){
  let values;
  try{values=await api.storage.local.get(LEGACY_STORES);}
  catch{throw fail('E_PROXY_LEGACY_UNKNOWN','Cannot confirm historical proxy ownership');}
  for(const key of LEGACY_STORES){
    const value=values[key];
    if(value===undefined)continue;
    if(!plain(value)||typeof value.desired!=='boolean'||
       typeof value.releasePending!=='boolean'||
       value.pendingApply!==undefined&&value.pendingApply!==true)
      throw fail('E_PROXY_LEGACY_UNKNOWN','Historical proxy state is not readable');
    if(value.desired||value.releasePending||value.pendingApply)
      throw fail('E_PROXY_LEGACY_HOLD','Stop the verified historical proxy before changing owners');
  }
}
async function storageState(api){
  return parseState((await api.storage.local.get(MANAGED_PROXY_STORE))[MANAGED_PROXY_STORE]);
}
async function chromeState(api){
  if(!api.proxy?.settings?.get||!api.proxy.settings?.set||!api.proxy.settings?.clear)
    throw fail('E_PROXY_RUNTIME','Chrome proxy APIs are unavailable');
  if(!api.permissions?.contains||await api.permissions.contains({permissions:['proxy']})!==true)
    throw fail('E_CHROME_PERMISSION_REQUIRED','Chrome proxy permission is unavailable');
  return api.proxy.settings.get({incognito:false});
}
async function persist(api,previous,next){
  await writeVerifiedLocalValue(api,MANAGED_PROXY_STORE,next,previous,'Managed Proxy durable journal');
  return next;
}
function mutex(lockManager,run){
  if(typeof lockManager?.request!=='function')
    throw fail('E_TOOL_LOCK','Global cross-context proxy mutation lock is unavailable');
  return lockManager.request(PROXY_LOCK,run);
}
async function releaseLocked(api,record){
  if(record.phase!=='stopping')
    throw fail('E_PROXY_STATE','Only an explicitly persisted STOP may release Chrome proxy settings');
  const before=await chromeState(api),level=levelOf(before);
  const {previousConfig,...released}=record;
  if(level!=='controllable_by_this_extension'){
    if(level!=='controlled_by_this_extension'||!(matchesSettings(before.value,record)||
        previousConfig&&matchesSettings(before.value,{...record,config:previousConfig})))
      throw fail('E_PROXY_OWNERSHIP','Chrome proxy belongs to another owner or is not verifiable; STOP remains pending');
    // A lost native acknowledgement is settled only after independent readback.
    try{await api.proxy.settings.clear({scope:'regular'});}catch{}
    let after;
    try{after=await chromeState(api);}catch{
      throw fail('E_OUTCOME_UNKNOWN','Chrome STOP acknowledgement/readback is unknown; no retry was assumed');
    }
    if(levelOf(after)!=='controllable_by_this_extension')
      throw fail('E_OUTCOME_UNKNOWN','Chrome has not confirmed exclusive proxy release');
  }
  await persist(api,record,{...released,phase:'released'});
  try{await api.alarms?.clear?.(MANAGED_PROXY_ALARM);}catch{/* Released is durable. */}
}
async function stopLocked(api,record){
  if(record.phase==='released')return;
  const stopping=record.phase==='stopping'?record:
    await persist(api,record,{...record,phase:'stopping'});
  // Request the wake hint before release, but never wait on its acknowledgement.
  try{api.alarms?.create?.(MANAGED_PROXY_ALARM,{periodInMinutes:1})?.catch(()=>{});}catch{}
  await releaseLocked(api,stopping);
}
async function getState(api,owner){
  const saved=await storageState(api);
  const permission=Boolean(await api.permissions?.contains?.({permissions:['proxy']}).catch(()=>false));
  let snapshot=null,control='unknown';
  try{if(permission){snapshot=await chromeState(api);control=levelOf(snapshot);}}catch{}
  const owns=sameOwner(saved?.owner,owner);
  // An owned, unresolved STOP remains actionable even after Chrome permission
  // is revoked. A visible recovery affordance is NOT permission to clear: the
  // native STOP path still validates permission and exact PAC ownership.
  let state='disabled',reason=null,canStop=Boolean(saved&&owns&&saved.phase!=='released');
  if(!permission){state='unavailable';reason='Chrome proxy permission unavailable';}
  else if(control==='controlled_by_other_extensions'||control==='not_controllable'){
    state='conflict';reason='Chrome proxy controlled outside OpenDesk';
  }else if(saved&&saved.phase!=='released'&&!owns){
    state='conflict';reason='Browser-wide proxy is owned by another verified installation';
  }else if(saved&&owns&&saved.phase!=='released'){
    state=saved.phase==='enabled'&&control==='controlled_by_this_extension'&&
      matchesSettings(snapshot?.value,saved)?'enabled':'unavailable';
    if(state!=='enabled')reason='Proxy operation is pending or native ownership cannot be confirmed';
  }else if(control==='controlled_by_this_extension'){
    state='conflict';reason='Another extension-owned proxy configuration must not be overwritten';
  }
  if(state==='disabled'){
    try{await legacyHold(api);}
    catch{state='conflict';reason='Historical proxy configuration requires explicit STOP';}
  }
  // Expose only the native mode and this exact installation's verified route.
  // Never expose another owner's endpoint/PAC or infer a route from saved intent.
  const browserMode=['system','direct','auto_detect','fixed_servers','pac_script'].includes(snapshot?.value?.mode)
    ?snapshot.value.mode:null;
  const activeConfig=state==='enabled'&&owns?validateConfig(saved.config,true):null;
  return {state,control,permission,canStop,reason,browserMode,activeConfig,...(MANAGED_PROXY_DEVELOPMENT_ENABLED?
    {developmentProfile:getDevelopmentManagedProxyProfile(owner)}:{})};
}
export function createBrowserManagedProxy({api=globalThis.chrome,
  lockManager=globalThis.navigator?.locks,reviewedProfiles=[],authorizeEnable=null,
  authorizeConfig=null}={}){
  async function requireConfigAuthorization(context,config,owner){
    if(isFixedDevelopmentManagedProxyConfig(config)||authorizeConfig===null){
      requireReviewedProfile(reviewedProfiles,config,owner);
      return;
    }
    if(typeof authorizeConfig!=='function'||await authorizeConfig(context,config)!==true)
      throw fail('E_PROXY_AUTHORIZATION_REQUIRED','Exact trusted Host proxy config approval is required');
  }
  return Object.freeze({
    async getStatus(_input={},context){
      return getState(api,ownerOf(context));
    },
    async requestEnable(input,context){
      const config=validateManagedProxyConfig(input?.config);
      const owner=ownerOf(context);
      const expected=input.ifCurrent?.activeConfig;
      return mutex(lockManager,async()=>{
        const current=await storageState(api);
        const replacing=expected!=null&&current?.phase==='enabled'&&sameOwner(current.owner,owner)&&
          sameStorageValue(validateConfig(current.config,true),expected);
        if(expected!=null&&!replacing)
          throw fail('E_CONFLICT','The previously confirmed route changed');
        if(!replacing&&current&&current.phase!=='released')
          throw fail('E_PROXY_OWNERSHIP','Another proxy operation or owner already exists');
        // Approval could have been issued before the global lock was acquired.
        if(typeof authorizeEnable!=='function')
          throw fail('E_PROXY_AUTHORIZATION_REQUIRED','Trusted Host revalidation is required');
        await authorizeEnable(context);
        await requireConfigAuthorization(context,config,owner);
        await legacyHold(api);
        const verifyBefore=async()=>{
          const before=await chromeState(api);
          if(replacing?levelOf(before)!=='controlled_by_this_extension'||!matchesSettings(before.value,current):
             levelOf(before)!=='controllable_by_this_extension')
            throw fail('E_PROXY_CONFLICT','Chrome proxy control changed before ENABLE');
        };
        await verifyBefore();
        const next={schema:1,phase:'enabled',owner,config};
        const applying={...next,phase:'applying',...(replacing?{previousConfig:current.config}:{})};
        await persist(api,current,applying); // Durable uncertainty fence precedes native effect.
        try{
          await requireConfigAuthorization(context,config,owner);
          await authorizeEnable(context);
          await verifyBefore();
        }catch(error){
          // No native write has been attempted. Recover only the old journal.
          if(replacing)try{await persist(api,applying,current);}
          catch{throw fail('E_OUTCOME_UNKNOWN','Previous proxy journal could not be restored; explicit STOP required');}
          throw error;
        }
        try{await api.proxy.settings.set({value:desiredSettings(applying),scope:'regular'});}
        catch{throw fail('E_OUTCOME_UNKNOWN','Chrome proxy set outcome is unknown; explicit STOP required');}
        const after=await chromeState(api);
        if(levelOf(after)!=='controlled_by_this_extension'||!matchesSettings(after.value,applying))
          throw fail('E_OUTCOME_UNKNOWN','Chrome did not verify the exact Managed Proxy PAC');
        await persist(api,applying,next);
        return getState(api,owner);
      });
    },
    async requestDisable(input={},context){
      const owner=ownerOf(context);
      return mutex(lockManager,async()=>{
        const saved=await storageState(api);
        if(input.ifCurrent){
          if(saved?.phase!=='enabled'||!sameOwner(saved.owner,owner)||
             !sameStorageValue(validateConfig(saved.config,true),input.ifCurrent.activeConfig))
            throw fail('E_CONFLICT','The previously confirmed route changed before release');
          const before=await chromeState(api);
          if(levelOf(before)!=='controlled_by_this_extension'||!matchesSettings(before.value,saved))
            throw fail('E_CONFLICT','Chrome proxy control changed before release');
        }
        if(saved&&!sameOwner(saved.owner,owner))
          throw fail('E_PROXY_OWNERSHIP','Cannot STOP another installation proxy');
        if(saved)await stopLocked(api,saved);
        return getState(api,owner);
      });
    }
  });
}
// A tool ID selects the lock, never the installation to revoke. An interrupted
// uninstall can leave the original package in the catalog with its epoch retired.
async function matchesLifecycle(api,owner,operation){
  const {toolId,packageHash,installEpoch}=owner;
  const saved=await api.storage.local.get([TOOL_REVOCATION_EPOCHS_STORE,SIDEBAR_TOOL_ENABLE_STORE,TOOL_CLEANUP_STORE]);
  const epoch=requireToolRevocationEpochs(saved[TOOL_REVOCATION_EPOCHS_STORE])[toolId]??null;
  const disabled=requireToolEnableRecords(saved[SIDEBAR_TOOL_ENABLE_STORE])[toolId]===false;
  const pending=requirePendingToolCleanups(saved[TOOL_CLEANUP_STORE])[toolId];
  const receipt=pending?.removedInstallation;
  const retired=Boolean(receipt&&receipt.version===pending.version&&receipt.sha256===packageHash&&
    receipt.installEpoch===installEpoch&&receipt.uninstallEpoch===epoch&&epoch!==installEpoch);
  if(operation==='recover'&&!disabled&&!retired)return false;

  const rows=(await api.storage.local.get(SIDEBAR_TOOL_STORE))[SIDEBAR_TOOL_STORE];
  if(rows===undefined)return false;
  if(!Array.isArray(rows))throw fail('E_STORAGE_CORRUPT','Invalid installed tool registry');
  const tools=rows.map(row=>validateSidebarToolPackage(row));
  if(new Set(tools.map(tool=>tool.id)).size!==tools.length)
    throw fail('E_STORAGE_CORRUPT','Duplicate installed tool identity');
  const tool=tools.find(row=>row.id===toolId);
  if(!tool)return operation!=='installed'&&retired;
  if(operation==='cleanup'||!tool.capabilities.includes('browser.proxy.managed')||
     await sidebarToolPackageHash(tool)!==packageHash)return false;
  if(operation==='installed')return epoch===installEpoch;
  return (disabled&&epoch===installEpoch)||(retired&&tool.version===receipt.version);
}
// Installation disable/uninstall holds its own tool + catalog lock FIRST.
// This function acquires only the shared historical global proxy lock.
export async function stopManagedProxyForTool(api,toolId,{
  lockManager=globalThis.navigator?.locks,removeVerifiedKey=null,beforeRevocation=false
}={}){
  // Called under the already held tool + catalog locks: no new ENABLE from
  // this tool may start across this read-only preflight. A tool that never
  // owned Chrome proxy must not need a second global lock just to uninstall.
  // Re-read under the shared historical lock before ANY native clear.
  const hint=await storageState(api);
  if(!hint||hint.owner.toolId!==toolId||hint.phase==='released'&&!removeVerifiedKey)return false;
  return mutex(lockManager,async()=>{
    const state=await storageState(api);
    if(!state||state.owner.toolId!==toolId)return false;
    const operation=removeVerifiedKey&&!beforeRevocation?'cleanup':'installed';
    if(!sameOwner(hint.owner,state.owner)||!await matchesLifecycle(api,state.owner,operation)){
      if(state.phase==='released')return false;
      throw fail('E_PROXY_OWNERSHIP','Cannot STOP another installation proxy');
    }
    await stopLocked(api,state);
    if(typeof removeVerifiedKey==='function'){
      const released=await storageState(api);
      if(released?.phase!=='released'||!sameOwner(released.owner,state.owner))
        throw fail('E_PROXY_OWNERSHIP','Pending proxy cannot be forgotten');
      await removeVerifiedKey(api,MANAGED_PROXY_STORE);
    }
    return true;
  });
}
export async function reconcileManagedProxy(api=globalThis.chrome,{
  lockManager=globalThis.navigator?.locks
}={}){
  const hint=await storageState(api);
  if(!hint||hint.phase==='released')return hint?.phase??'absent';
  if(!lockManager?.request)throw fail('E_TOOL_LOCK','Installed tool locks are unavailable');
  return lockManager.request('opendesk.sidebar-tools:tool:'+hint.owner.toolId,()=>
    lockManager.request('opendesk.sidebar-tools:catalog',()=>mutex(lockManager,async()=>{
      const state=await storageState(api);
      if(!sameOwner(state?.owner,hint.owner)||state.phase==='released')return state?.phase??'absent';
      // A lost ENABLE acknowledgement alone never authorizes a native effect.
      if(state.phase!=='stopping'&&!await matchesLifecycle(api,state.owner,'recover'))return state.phase;
      await stopLocked(api,state);
      return (await storageState(api))?.phase??'absent';
    })));
}
