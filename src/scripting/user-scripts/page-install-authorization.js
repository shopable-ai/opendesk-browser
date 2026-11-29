import {canonical, invariant} from '../../platform/protocol.js';
import {validatePageProgramRules} from './page-program-rules.js';
import {SCROLL_CONFIG_PROGRAM_ID,SCROLL_CONFIG_MIN_REVISION} from './scroll-config-contract.js';
import {normalizePageTaskDelegations} from './page-task-contract.js';

// Installed Page v1 currently exposes only isolated DOM execution. Empty
// network origins are intentional: a Chrome grant or public SDK never supplies
// this program with HTTP, cookies, storage, Native or another program's rights.
// Chrome host permissions are coarser than USER_SCRIPT path matches.
// The trusted Page Authority continues to validate the reviewed native path.
export function pageHostPermissionOrigins(matches){
  invariant(Array.isArray(matches),'E_PAGE_MATCH','缺少待审阅的网站范围');
  return [...new Set(matches.map(pattern=>{
    invariant(typeof pattern==='string'&&pattern!=='<all_urls>'&&
      /^(https?|\*):\/\/[^/]+\//.test(pattern),'E_PAGE_MATCH','需要 HTTP(S) 网站权限范围');
    const [,scheme,authority]=/^(https?|\*):\/\/([^/]+)\//.exec(pattern);
    return scheme+'://'+authority.replace(/:(?:\*|[0-9]+)$/,'')+'/*';
  }))];
}
export function pageInstallScope(pageRules,programId='',revision=0,delegatedTasks=[],siteAccess) {
  const config=programId===SCROLL_CONFIG_PROGRAM_ID&&revision>=SCROLL_CONFIG_MIN_REVISION;
  return {capabilities:['page.dom',...(config?['page.config']:[]),...(delegatedTasks.length?['page.tasks.request']:[])],
    pageRules:structuredClone(validatePageProgramRules(pageRules)),networkOrigins:[],
    ...(siteAccess===undefined?{}:{siteAccess}),
    ...(delegatedTasks.length?{delegatedTasks:normalizePageTaskDelegations(delegatedTasks)}:{})};
}
export function pageInstallScopeDelta(previous, next) {
  const before=previous?.pageRules,after=next.pageRules;
  const addedSites=after.matches.filter(pattern=>!before?.matches.includes(pattern));
  const removedExclusions=(before?.excludeMatches||[]).filter(pattern=>!after.excludeMatches.includes(pattern));
  // Only syntactically identical patterns are proven reusable. An unfamiliar
  // wildcard rewrite is explicitly reviewed instead of guessed to be narrower.
  const changedExecution=!!before&&['runAt','allFrames','world'].some(name=>before[name]!==after[name]);
  const changedSiteAccess=!!previous&&previous.siteAccess!==next.siteAccess;
  const addedCapabilities=next.capabilities.filter(name=>name!=='page.dom'&&!previous?.capabilities?.includes(name));
  const addedTaskDelegations=(next.delegatedTasks||[]).filter(pin=>!(previous?.delegatedTasks||[]).some(old=>canonical(old)===canonical(pin)));
  return {requiresConfirmation:!previous||!!(addedSites.length||removedExclusions.length||changedExecution||changedSiteAccess||addedCapabilities.length||addedTaskDelegations.length),
    addedSites,removedExclusions,changedExecution,...(addedCapabilities.length?{addedCapabilities}:{}),
    ...(addedTaskDelegations.length?{addedTaskDelegations}:{})};
}
export function assertPageInstallAuthorization(row) {
  const grant=row.authorization;
  invariant(row.siteAccess===undefined||(row.siteAccess==='per-document'&&row.appOwner&&!row.delegatedTasks?.length),
    'E_PAGE_AUTHORIZATION','不支持此文档权限策略');
  invariant(grant?.tag==='page-install-authorization-v1'&&typeof grant.installationId==='string'&&
    /^[a-f0-9-]{36}$/.test(grant.installationId)&&Number.isSafeInteger(grant.generation)&&grant.generation>0&&
    ['active','disabled','suspended','needs-confirmation'].includes(grant.status)&&
    Number.isSafeInteger(grant.approvedAt)&&
    canonical(grant.scope)===canonical(pageInstallScope(row.pageRules,row.programId,row.revision,row.delegatedTasks,row.siteAccess)),
    'E_PAGE_AUTHORIZATION','程序安装授权与固定版本的能力范围不一致');
  return grant;
}
function patternParts(pattern) {
  if(pattern==='<all_urls>')return ['*','*'];
  const match=typeof pattern==='string'&&pattern.match(/^(\*|https?):\/\/([^/]+)\//);
  const hostname=match&&match[2].toLowerCase().match(/^(\[[^\]]+\]|[^:]+)(?::(?:\*|[0-9]+))?$/)?.[1];
  return hostname?[match[1],hostname]:null; // Chrome host grants do not isolate ports.
}
export function pageInstallAffectedByRemoval(pageRules,removed) {
  if(removed.permissions?.includes('userScripts'))return true;
  return (removed.origins||[]).some(pattern=>pageRules.matches.some(site=>{
    const a=patternParts(pattern),b=patternParts(site);
    if(!a||!b)return false;
    if(a[0]!==b[0]&&a[0]!=='*'&&b[0]!=='*')return false;
    const covers=(x,y)=>x==='*'||x===y||x.startsWith('*.')&&
      (y===x.slice(2)||y.endsWith('.'+x.slice(2)));
    return covers(a[1],b[1])||covers(b[1],a[1]);
  }));
}
