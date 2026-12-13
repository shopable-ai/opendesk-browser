import {loadBundledOfficialCatalog,loadOfficialTool,matchesOfficialRelease} from '../sidebar-tools/official-catalog.js';
import {isPortableSidebarPackage} from '../sidebar-tools/recovery/eligibility.js';
import {getInstalledSidebarTools,requireCompleteInstalledSidebarTools,installReviewedSidebarTool,recoverMarketOperation,MARKET_OPERATIONS_STORE,
  MARKET_PROVENANCE_STORE,validMarketProvenance} from '../ui/sidebar-tools/installation.js';
import {requirePendingToolCleanups,requireToolEnableRecords,requireToolRevocationEpochs,
  SIDEBAR_TOOL_ENABLE_STORE,TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE,
  TOOL_UNINSTALL_RECEIPTS_STORE,requireToolUninstallReceipts} from '../ui/sidebar-tools/lifecycle.js';
import {SIDEBAR_TOOL_STORE,sidebarToolPackageHash,sidebarToolStorageKey} from '../ui/sidebar-tools/package.js';
import {executeBrowserToolStorage} from '../ui/sidebar-tools/storage-state.js';
import {marketError,validateMarketSubject} from './intent.js';
import {SOURCE_FORMAT_APP,SOURCE_FORMAT_OPTIONS} from '../market-site/link-policy.mjs';

export const QUICK_INSTALL_LINK='INSTALL_BUNDLED_APP';
export const CHECK_QUICK_INSTALL_LINK='CHECK_BUNDLED_INSTALL';
export const CONFIGURE_APP_LINK='APPLY_APP_CONFIGURATION';

const LEGACY_MARKDOWN_RELEASE={
  id:'opendesk/markdown-workbench',
  version:'1.0.8',
  sha256:'5437e732554b4d2840a0906cdb2c57485ea10a61f535f4a27e1cb8abfb96e465'
};

export function isMarketLinkAction(action){
  return [QUICK_INSTALL_LINK,CHECK_QUICK_INSTALL_LINK,CONFIGURE_APP_LINK].includes(action);
}

function readLink(message,address){
  let url;
  try{url=new URL(address);}catch{throw marketError('E_LINK','请打开有效的应用详情链接。');}
  const route=url.pathname.match(/^\/apps\/(opendesk\/[a-z0-9-]+)\/versions\/([\d.]+)\/$/);
  const install=message.action!==CONFIGURE_APP_LINK;
  if(!route||Object.keys(message).length!==(install?3:4)||typeof message.sha256!=='string'||
    !/^[a-f0-9]{64}$/.test(message.sha256))
    throw marketError('E_LINK','链接必须指向带发行摘要的固定版本详情。');
  const subject=validateMarketSubject({kind:'app',marketId:route[1],version:route[2]});
  if(install){
    if(url.search!=='?install=1'||url.hash)
      throw marketError('E_REVIEW_REQUIRED','此应用需要在 OpenDesk 内审阅安装。');
    return {subject};
  }
  const choice=url.hash.match(/^#configure=([a-z][a-z0-9-]{0,39}(?::[a-z][a-z0-9-]{0,39})?)$/)?.[1];
  const legacy=subject.marketId===SOURCE_FORMAT_APP&&Object.hasOwn(SOURCE_FORMAT_OPTIONS,choice);
  if(url.search||!choice||message.choice!==choice||(!legacy&&!choice.includes(':')))
    throw marketError('E_LINK_CONFIG','此应用不支持该配置链接，或配置已在发送前更改。');
  return {subject,choice,legacy,origin:url.origin};
}

function objectStore(value){
  if(value===undefined)return {};
  if(!value||typeof value!=='object'||Array.isArray(value))
    throw marketError('E_STORAGE_CORRUPT','安装记录无法核对，请在 OpenDesk 中检查。');
  return value;
}

async function installationHistory(api,id,{allowUnresolved=false}={}){
  const keys=[MARKET_OPERATIONS_STORE,MARKET_PROVENANCE_STORE,SIDEBAR_TOOL_ENABLE_STORE,
    TOOL_CLEANUP_STORE,TOOL_REVOCATION_EPOCHS_STORE,TOOL_UNINSTALL_RECEIPTS_STORE,SIDEBAR_TOOL_STORE];
  const stored=await api.storage.local.get(keys);
  const operations=Object.entries(objectStore(stored[MARKET_OPERATIONS_STORE]))
    .filter(([,row])=>row?.toolId===id||row?.marketId==='opendesk/'+id);
  const source=objectStore(stored[MARKET_PROVENANCE_STORE])[id];
  if(source!==undefined&&!validMarketProvenance(source))
    throw marketError('E_STORAGE_CORRUPT','应用来源无法核对，请在 OpenDesk 中检查。');
  if(!allowUnresolved&&operations.some(([,row])=>!['succeeded','failed','cancelled'].includes(row.state)))
    throw marketError('E_OUTCOME_UNKNOWN','已有安装事务待核对，请在 OpenDesk 中查看原结果。');
  return {
    disabled:requireToolEnableRecords(stored[SIDEBAR_TOOL_ENABLE_STORE])[id]===false,
    cleanupPending:Object.hasOwn(requirePendingToolCleanups(stored[TOOL_CLEANUP_STORE]),id),
    epoch:requireToolRevocationEpochs(stored[TOOL_REVOCATION_EPOCHS_STORE])[id]??null,
    receipt:requireToolUninstallReceipts(stored[TOOL_UNINSTALL_RECEIPTS_STORE])[id],
    installed:requireCompleteInstalledSidebarTools(stored[SIDEBAR_TOOL_STORE]).find(row=>row.id===id),
    source,operations
  };
}

// One automatic transaction per release and completed-uninstall generation.
// Preserve the original first-install ID, including across Worker restarts.
async function bundledOperationId(release,epoch=null){
  const input=new TextEncoder().encode('opendesk.market.bundled-install.v1:'+release.id+':'+release.version+':'+release.sha256+
    (epoch===null?'':':after-uninstall:'+epoch));
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',input)).slice(0,16);
  bytes[6]=(bytes[6]&0x0f)|0x80;
  bytes[8]=(bytes[8]&0x3f)|0x80;
  const hex=Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}

function matchesBundledOperation(row,release){
  return row.toolId===release.toolId&&row.marketId===release.id&&row.version===release.version&&
    row.sha256===release.sha256&&!['sourceId','kind','channel','origin'].some(key=>Object.hasOwn(row,key));
}

function assertAutomaticInstall(history,release){
  const {disabled,cleanupPending,epoch,installed,source,operations,receipt}=history;
  if(disabled)throw marketError('E_TOOL_DISABLED','应用已停用，请在 OpenDesk 中管理。');
  if(cleanupPending)
    throw marketError('E_TOOL_UNINSTALL_CLEANUP','上次卸载清理尚未完成，请在 OpenDesk 中恢复清理后重新打开链接。');
  if(source)throw marketError('E_REVIEW_REQUIRED','应用来源记录仍待核对，请在 OpenDesk 内审阅后继续。');
  if(epoch===null&&!operations.length)return;
  // Market history may predate an unrelated local same-ID installation.
  // The completed uninstall receipt identifies the actual removed package.
  if(epoch&&receipt?.uninstallEpoch===epoch&&receipt.installEpoch&&
    receipt.version===release.version&&receipt.sha256===release.sha256&&
    validMarketProvenance(receipt.provenance)&&Object.keys(receipt.provenance).length===3&&
    receipt.provenance.marketId===release.id&&receipt.provenance.version===release.version&&
    receipt.provenance.sha256===release.sha256)return;
  // Before receipts, uninstall cleared the package and source. Allow this one
  // release to recover from its older bundled journal. The journal cannot
  // identify a local replacement that was subsequently removed.
  if(receipt===undefined&&epoch&&!installed&&
    release.id===LEGACY_MARKDOWN_RELEASE.id&&release.version===LEGACY_MARKDOWN_RELEASE.version&&
    release.sha256===LEGACY_MARKDOWN_RELEASE.sha256&&
    operations.every(([,row])=>matchesBundledOperation(row,release)&&row.installEpoch!==epoch)&&
    operations.some(([,row])=>row.state==='succeeded'))return;
  throw marketError('E_REVIEW_REQUIRED','安装历史无法确认已完成卸载，请在 OpenDesk 内审阅后继续。');
}

async function checkQuickInstall({api,lockManager,release,authorize}){
  const history=await installationHistory(api,release.toolId,{allowUnresolved:true});
  if(history.disabled)throw marketError('E_TOOL_DISABLED','应用已停用，请在 OpenDesk 中管理。');
  if(history.cleanupPending)throw marketError('E_TOOL_UNINSTALL_CLEANUP','上次卸载清理尚未完成，请在 OpenDesk 中恢复清理后重新打开链接。');
  const current=(await getInstalledSidebarTools(api)).find(row=>row.id===release.toolId);
  const matches=current?history.operations.filter(([,row])=>row.installEpoch===history.epoch&&matchesBundledOperation(row,release)):[];
  if(current&&matches.length!==1)return 'INSTALL_OUTCOME_UNKNOWN';
  if(!current&&history.operations.some(([,row])=>!['succeeded','failed','cancelled'].includes(row.state)))
    return 'INSTALL_OUTCOME_UNKNOWN';
  const operationId=current?matches[0][0]:await bundledOperationId(release,history.epoch);
  const expectedIdentity={marketId:release.id,toolId:release.toolId,version:release.version,sha256:release.sha256};
  await authorize();
  const checked=await recoverMarketOperation({api,lockManager,operationId,expectedIdentity});
  if(checked.state==='succeeded'){
    const current=(await api.storage.local.get(SIDEBAR_TOOL_ENABLE_STORE))[SIDEBAR_TOOL_ENABLE_STORE];
    if(requireToolEnableRecords(current)[release.toolId]===false)
      throw marketError('E_TOOL_DISABLED','应用已停用，请在 OpenDesk 中管理。');
    return 'INSTALLED';
  }
  if(checked.state==='failed'||checked.state==='missing')return 'INSTALL_NOT_CONFIRMED';
  return 'INSTALL_OUTCOME_UNKNOWN';
}

async function quickInstall({api,lockManager,fetcher,release,authorize,navigation}){
  const id=release.toolId;
  const {tool}=await loadOfficialTool(release,{api,fetcher});
  if(release.remoteCommit||!isPortableSidebarPackage(tool)||tool.taskDelegations?.length)
    throw marketError('E_REVIEW_REQUIRED','此版本包含额外权限或网页、后台等特权组件，请通过本页安装按钮在 OpenDesk 内审阅。');
  if(!lockManager?.request)throw marketError('E_TOOL_LOCK','浏览器缺少工具存储锁。');
  const confirmInstalled=()=>lockManager.request('opendesk.sidebar-tools:tool:'+id,async()=>{
    const {installed,disabled,cleanupPending}=await installationHistory(api,id);
    if(!installed)return false;
    if(disabled)throw marketError('E_TOOL_DISABLED','应用已停用，请在 OpenDesk 中管理。');
    if(cleanupPending)throw marketError('E_TOOL_UNINSTALL_CLEANUP','上次卸载清理尚未完成，请在 OpenDesk 中恢复清理后重新打开链接。');
    if(!await matchesOfficialRelease(release,installed))
      throw marketError('E_REVIEW_REQUIRED','本机已有其他发行，请在 OpenDesk 内审阅后继续。');
    await authorize();
    return true;
  });
  if(await confirmInstalled())return 'ALREADY_INSTALLED';
  const baseline=navigation;
  if(baseline.installed)
    throw marketError('E_TOOL_CHANGED','应用在本次导航期间已卸载，请重新打开链接后安装。');
  assertAutomaticInstall(baseline,release);
  const operationId=await bundledOperationId(release,baseline.epoch);
  const assertFreshInstall=async()=>{
    const fresh=await installationHistory(api,id);
    assertAutomaticInstall(fresh,release);
    if(fresh.epoch!==baseline.epoch)
      throw marketError('E_TOOL_CHANGED','安装实例在导航后发生变化，请重新打开链接。');
    await authorize();
  };
  try{
    await installReviewedSidebarTool({api,lockManager,fetcher,candidate:tool,
      reviewApproved:true,baseline:null,baselineInstallEpoch:baseline.epoch,baselineProvenance:null,
      market:{marketId:release.id,sha256:release.sha256,operationId},
      commitIntent:assertFreshInstall});
  }catch(error){
    // Another window may have installed the identical package while this one
    // waited for the installer lock. Re-read status, without retrying a write.
    if(error.code!=='E_TOOL_CHANGED'||!await confirmInstalled())throw error;
    return 'ALREADY_INSTALLED';
  }
  return 'INSTALLED';
}

async function findBundledRelease({api,fetcher,subject,sha256}){
  const {apps}=await loadBundledOfficialCatalog({api,fetcher});
  return apps.find(row=>row.id===subject.marketId&&row.version===subject.version&&row.sha256===sha256);
}

async function applyConfiguration({api,lockManager,fetcher,subject,sha256,origin,choice,legacy,authorize}){
  const id=subject.marketId.split('/')[1];
  if(!lockManager?.request)throw marketError('E_TOOL_LOCK','浏览器缺少工具存储锁。');
  return lockManager.request('opendesk.sidebar-tools:tool:'+id,async()=>{
    const existing=(await getInstalledSidebarTools(api)).find(row=>row.id===id);
    if(!existing)throw marketError('E_CONFIG_NOT_INSTALLED','请先安装此应用，再应用配置。');
    const {disabled,source}=await installationHistory(api,id);
    if(disabled)throw marketError('E_TOOL_DISABLED','应用已停用，请在 OpenDesk 中管理。');
    const reviewed=!legacy&&source?.marketId===subject.marketId&&source.version===subject.version&&
      source.sha256===sha256&&(source.origin===undefined||source.origin===origin);
    const release=reviewed?null:await findBundledRelease({api,fetcher,subject,sha256});
    const matches=reviewed
      ?existing.version===subject.version&&await sidebarToolPackageHash(existing)===sha256
      :Boolean(release&&await matchesOfficialRelease(release,existing));
    if(!matches)
      throw marketError('E_CONFIG_RELEASE','配置链接与当前安装版本不匹配，请在应用内更改。');
    let items;
    if(legacy){
      if(!existing.capabilities.includes('storage.local'))
        throw marketError('E_LINK_CONFIG','此应用不支持该配置链接。');
      const key=sidebarToolStorageKey(id);
      const current=(await api.storage.local.get(key))[key]?.markdownSource;
      if(current!==undefined&&typeof current?.enabled!=='boolean')
        throw marketError('E_STORAGE_CORRUPT','应用的来源设置无法核对，请在应用内检查。');
      items={markdownSource:{...current,enabled:current?.enabled??true,format:choice}};
    }else{
      const [settingId,optionId]=choice.split(':');
      const setting=existing.quickSettings?.find(row=>row.id===settingId);
      const option=setting?.options.find(row=>row.id===optionId);
      if(!option)throw marketError('E_LINK_CONFIG','当前安装包未声明此快速设置选项。');
      items={[setting.storageKey]:option.value};
    }
    await executeBrowserToolStorage({api,authorize,operation:'browser.storage.local.set',toolId:id,
      input:{items}});
    return 'CONFIGURED';
  });
}

export async function handleMarketLink({api,lockManager,fetcher=globalThis.fetch,message,address,authorize}){
  const link=readLink(message,address),{subject,choice}=link,{sha256}=message;
  // Capture before catalog/package IO: an earlier navigation must not adopt
  // a user's later uninstall as permission to put the app straight back.
  const navigation=message.action===QUICK_INSTALL_LINK?
    await installationHistory(api,subject.marketId.split('/')[1]):null;
  await authorize();
  if(choice)return applyConfiguration({api,lockManager,fetcher,sha256,authorize,...link});
  const release=await findBundledRelease({api,fetcher,subject,sha256});
  if(!release)throw marketError('E_LINK_RELEASE','此固定版本或安装包摘要与浏览器扩展内置发行不一致，自动安装未执行。请通过本页安装按钮在 OpenDesk 内审阅此版本。');
  if(message.action===CHECK_QUICK_INSTALL_LINK)return checkQuickInstall({api,lockManager,release,authorize});
  return quickInstall({api,lockManager,fetcher,release,authorize,navigation});
}
