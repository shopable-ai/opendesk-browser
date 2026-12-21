import {isApprovedMarketOrigin} from './lan-origin.js';
import {
  hasDeclaredWebIntent,
  installWebIntentDiscovery,
  restoreWebIntentDocuments
} from '../platform/web-intent/page-discovery.js';
import {installWebIntentBridge} from '../platform/web-intent/page-bridge.js';

export const MARKET_INTENT_PROTOCOL='opendesk.market.intent.v1';
export const MARKET_RELAY_PROTOCOL='opendesk.market.relay.v1';
export const MARKET_BRIDGE_REQUEST_EVENT='opendesk.market.bridge.request.v1';
export const MARKET_BRIDGE_ACK_EVENT='opendesk.market.bridge.ack.v1';
export const MARKET_BRIDGE_RESPONSE_EVENT='opendesk.market.bridge.response.v1';

const ALLOWED_ACTIONS=new Set([
  'PROBE',
  'OPEN_EXTENSION_SETTINGS',
  'OPEN_INSTALL_REVIEW',
  'GET_INSTALL_STATUS',
  'GET_APP_STATUS',
  'OPEN_INSTALLED_APP',
  'INSTALL_BUNDLED_APP',
  'CHECK_BUNDLED_INSTALL',
  'APPLY_APP_CONFIGURATION'
]);

export function hasMarketWebIntentMarker(doc){
  return hasDeclaredWebIntent(doc,MARKET_INTENT_PROTOCOL,{scope:'head'});
}

export function createMarketDiscoveryRegistration(policy){
  return {
    protocol:MARKET_INTENT_PROTOCOL,
    enabled:Boolean(policy?.enabled),
    scope:'head',
    advertiseId:true,
    isApprovedOrigin:origin=>isApprovedMarketOrigin(origin,policy)
  };
}

export function installMarketDiscovery(policy,page=window,runtime=chrome.runtime){
  return installWebIntentDiscovery({
    protocols:[createMarketDiscoveryRegistration(policy)],
    page,
    runtime
  });
}

export function installMarketRelay(policy,page=window,runtime=chrome.runtime){
  return installWebIntentBridge({
    protocol:MARKET_INTENT_PROTOCOL,
    enabled:Boolean(policy?.enabled),
    isEligible:targetPage=>isApprovedMarketOrigin(targetPage.location?.origin,policy)&&
      hasMarketWebIntentMarker(targetPage.document),
    requestEvent:MARKET_BRIDGE_REQUEST_EVENT,
    ackEvent:MARKET_BRIDGE_ACK_EVENT,
    responseEvent:MARKET_BRIDGE_RESPONSE_EVENT,
    relayProtocol:MARKET_RELAY_PROTOCOL,
    validatePayload:payload=>Boolean(payload&&typeof payload==='object'&&!Array.isArray(payload)&&
      payload.protocol===MARKET_INTENT_PROTOCOL&&ALLOWED_ACTIONS.has(payload.action)&&
      (payload.action!=='OPEN_EXTENSION_SETTINGS'||page.location?.pathname==='/how-to-install/'&&
        page.navigator?.userActivation?.isActive===true)),
    mapError:({code,error})=>{
      if(code==='E_INVALID_RESPONSE')
        return {ok:false,protocol:MARKET_INTENT_PROTOCOL,error:{code:'E_CONNECT',message:'扩展未返回有效响应，请重试。'}};
      const text=String(error?.message||error||'');
      const noReceiver=/Receiving end does not exist|Extension context invalidated|No host available/i.test(text);
      return {
        ok:false,
        protocol:MARKET_INTENT_PROTOCOL,
        error:{
          code:noReceiver?'E_NO_RECEIVER':'E_CONNECT',
          message:noReceiver
            ?'未连接到 OpenDesk Browser 浏览器扩展，请确认扩展已启用后重试。'
            :'暂时无法连接 OpenDesk Browser，请重试或重新打开页面。'
        }
      };
    },
    page,
    runtime
  });
}

export function restoreMarketDiscovery(api,policy,navigation){
  const urlQueries=policy?.mode==='development'
    ?['http://*/*']
    :['http://*/*','https://*/*'];
  return restoreWebIntentDocuments(api,{
    enabled:Boolean(policy?.enabled),
    isApprovedOrigin:origin=>isApprovedMarketOrigin(origin,policy),
    urlQueries,
    navigation,
    files:['agents/page-relay.js']
  });
}
