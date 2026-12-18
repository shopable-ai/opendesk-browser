import {defineUnlistedScript} from 'wxt/utils/define-unlisted-script';
import {registerMarketHandoff} from '../marketplace/external.js';
import {restoreMarketDiscovery} from '../marketplace/market-web-intent.js';
export default defineUnlistedScript(()=>{
  const policy={mode:__OPENDESK_MARKET_CHANNEL_MODE__,enabled:__OPENDESK_MARKET_ENABLED__,origin:__OPENDESK_MARKET_ORIGIN__};
  if(policy.enabled){
    const schemes=policy.mode==='development'?['http']:['http','https'];
    // The worker can start on either side of the first navigation. Subscribe
    // before inspecting already-open documents to cover both orderings.
    chrome.webNavigation.onDOMContentLoaded.addListener(event=>{
      void restoreMarketDiscovery(chrome,policy,event).catch(()=>{});
    },{url:[{schemes}]});
    void restoreMarketDiscovery(chrome,policy).catch(()=>{});
  }
  return registerMarketHandoff();
});
