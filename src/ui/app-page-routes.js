// Static & dynamic app-owned display-route registry, not an installer or Authority.
// Any unsupported view (e.g. Bookmark Manager settings) must fail closed.
import {acceptAppPage as aiProxyPage} from '../../projects/ai-proxy/trusted/app-page-routes.js';
import {acceptAppPage as pageModifierPage} from '../../projects/page-modifier/src/app-page-routes.js';
import {normalizeOwnPageTarget} from './sidebar-tools/navigation.js';
const routes=new Map([['ai-proxy',aiProxyPage],['page-modifier',pageModifierPage]]);
export function registerAppPageRoute(toolId,resolver){
  if(typeof toolId!=='string'||!toolId||typeof resolver!=='function')return;
  routes.set(toolId,resolver);
}
export function resolveAppPageTarget(toolId,target,toolMeta=null){
  const page=normalizeOwnPageTarget(target);
  if(!page)return null;
  const resolver=routes.get(toolId);
  if(typeof resolver==='function')return resolver(page);
  const allowed=Array.isArray(toolMeta?.appPageRoutes)?toolMeta.appPageRoutes:null;
  if(!allowed)return null;
  return allowed.some(rule=>rule?.view===page.view&&(Array.isArray(rule.sections)?rule.sections.includes(page.section):!Object.hasOwn(page,'section')))?page:null;
}
