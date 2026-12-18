import {defineUnlistedScript} from 'wxt/utils/define-unlisted-script';
import {initPageRelay} from '../agents/page-relay.js';
import {initPageClip} from '../../projects/web-markdown-clipper/trusted/page.js';
import {initKnowledgeCapture} from '../knowledge/page.js';
import {installFocusPageNotice} from '../../projects/stay-focus/trusted/page-notice.js';
import {installManagedSiteNoticePage} from '../platform/chrome/managed-site-notice-page.js';
import {initPromptShortcuts} from '../../projects/prompt-shortcuts/trusted/page.js';
import {initAdblockCosmetics} from '../../projects/adblock/trusted/page.js';
import {initGlobalVideoSpeed} from '../../projects/video-speed-controller/trusted/page.js';
import {installWebIntentDiscovery} from '../platform/web-intent/page-discovery.js';
import {createMarketDiscoveryRegistration,installMarketRelay} from '../marketplace/market-web-intent.js';
import {createCookiePageImportDiscoveryRegistration,installCookiePageImportRelay,cookiePageImportBackgroundRoute} from '../../projects/cookie-editor/trusted/page-import-relay.js';
import {BROWSER_MENU_GRANTS_STORE} from '../framework/sdk/browser-contract.js';
export default defineUnlistedScript(() => {
  // Static registration and trusted repair injection may reach the same
  // isolated document. Never create a second set of observers/listeners.
  if(globalThis.__opendeskTrustedPageRelayV1===true)return;
  Object.defineProperty(globalThis,'__opendeskTrustedPageRelayV1',{value:true,configurable:false});
  const marketPolicy={mode:__OPENDESK_MARKET_CHANNEL_MODE__,enabled:__OPENDESK_MARKET_ENABLED__,origin:__OPENDESK_MARKET_ORIGIN__};
  installWebIntentDiscovery({
    protocols:[
      ...(marketPolicy.enabled?[createMarketDiscoveryRegistration(marketPolicy)]:[]),
      createCookiePageImportDiscoveryRegistration()
    ]
  });
  if(marketPolicy.enabled){
    installMarketRelay(marketPolicy);
  }
  installCookiePageImportRelay(window,chrome.runtime,refresh=>{
    const onChange=(changes,area)=>{
      const grantChange=changes[BROWSER_MENU_GRANTS_STORE];
      if(area!=='local'||!grantChange)return;
      const siteMode=value=>cookiePageImportBackgroundRoute(value?.['cookie-editor'],location.origin);
      if(siteMode(grantChange.oldValue)!==siteMode(grantChange.newValue))refresh();
    };
    chrome.storage.onChanged.addListener(onChange);
    return ()=>chrome.storage.onChanged.removeListener(onChange);
  });
  initPageRelay();
  initGlobalVideoSpeed();
  if(globalThis.window?.top===globalThis.window){
    initPageClip();initKnowledgeCapture();installFocusPageNotice();installManagedSiteNoticePage();initPromptShortcuts();initAdblockCosmetics();
  }
});
