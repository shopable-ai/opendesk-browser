// One reviewed source controls the website, manifest and extension channel policy.
import {readFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {isDevelopmentMarketOrigin,isProductionMarketOrigin,MAX_MARKET_CHANNEL_BYTES} from '../src/marketplace/lan-origin.js';
export const MARKET_CHANNEL_PATH='marketplace/channel.json';
export const MARKET_PROTOCOL='opendesk.market.intent.v1';
export const MARKET_RELAY_PROTOCOL='opendesk.market.relay.v1';
export const MARKET_BRIDGE_REQUEST_EVENT='opendesk.market.bridge.request.v1';
const keys=(v,list)=>v&&typeof v==='object'&&!Array.isArray(v)&&
  Object.keys(v).sort().join(',')===[...list].sort().join(',');
const extensionId=value=>typeof value==='string'&&/^[a-p]{32}$/.test(value);
export function marketOrigin(value,mode){
  if(typeof value!=='string'||value.length>200)throw Error('Invalid market origin');
  let url;try{url=new URL(value);}catch{throw Error('Invalid market origin');}
  if(url.origin!==value||url.username||url.password||url.pathname!=='/'||url.search||url.hash)
    throw Error('Market requires an exact bare origin');
  if(mode==='development'){
    if(!isDevelopmentMarketOrigin(url))
      throw Error('Development market must use loopback (127.0.0.1/localhost) or RFC 1918 IPv4 HTTP with an explicit port');
  }else if(!isProductionMarketOrigin(url))
    throw Error('Production market must use HTTPS or local HTTP with an explicit port');
  return url.origin;
}
export function unpackedExtensionId(path){
  let input=resolve(path);try{input=realpathSync(input);}catch{/* The first build creates this directory. */}
  return createHash('sha256').update(input).digest('hex').slice(0,32)
    .replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));
}
export function resolveMarketChannel({mode='production',env=process.env,
  source=JSON.parse(readFileSync(new URL('../src/marketplace/channel-config.json',import.meta.url),'utf8'))}={}){
  if(env.OPENDESK_MARKET_LAN_PRODUCTION_ORIGIN||env.OPENDESK_MARKET_LAN_ORIGIN||env.OPENDESK_MARKET_DEV_LAN_ORIGIN)
    throw Error('LAN-pinned market overrides have been retired; use standard development builds with runtime discovery');
  if(!['production','development'].includes(mode)||
    !keys(source,['schema','protocol','production','development'])||
    source.schema!=='opendesk.market.channel-source.v1'||source.protocol!==MARKET_PROTOCOL||
    !keys(source.production,['origin','acquireUrl'])||
    !keys(source.development,['origin','extensionId']))throw Error('Invalid reviewed market channel configuration');
  const selected=source[mode];
  if(mode==='production'){
    const origin=selected.origin===null?null:marketOrigin(selected.origin,mode);
    const acquireUrl=selected.acquireUrl;
    if(acquireUrl!==null&&(typeof acquireUrl!=='string'||
      !/^https:\/\/chromewebstore\.google\.com\/detail\/[a-z0-9-]+\/[a-p]{32}$/.test(acquireUrl)))
      throw Error('Invalid GrayDove acquisition link');
    return {schema:'opendesk.market.channel.v1',mode,protocol:MARKET_PROTOCOL,enabled:true,
      origin,extensionId:null,discovery:'runtime-v1',acquireUrl};
  }
  const origin=marketOrigin(env.OPENDESK_MARKET_DEV_ORIGIN||selected.origin,mode);
  const explicitId=env.OPENDESK_MARKET_DEV_EXTENSION_ID||selected.extensionId||null;
  if(explicitId!==null&&!extensionId(explicitId))throw Error('Invalid development extension ID');
  return {schema:'opendesk.market.channel.v1',mode,protocol:MARKET_PROTOCOL,enabled:true,
    origin,...(explicitId?{extensionId:explicitId}:{discovery:'runtime-v1',extensionId:null}),
    acquireUrl:null,verifiedAt:null};
}
export function resolvePackagedMarketChannel(options={}){
  const packaged=resolveMarketChannel(options);
  if(Buffer.byteLength(JSON.stringify(packaged,null,2)+'\n')>MAX_MARKET_CHANNEL_BYTES)
    throw Error('Market channel configuration exceeds the packaged budget');
  return packaged;
}
export function marketExternalConnectable(channel){
  if(!channel.enabled||channel.mode==='production'&&channel.discovery==='runtime-v1')return undefined;
  // Omitting a port in Chrome match patterns matches every port. The host also
  // verifies exact Origin independently, including the port.
  return {matches:[channel.origin].filter(Boolean)
    .map(origin=>origin+(origin.startsWith('https://')?':443':'')+'/*')};
}
export function verifyDiscoveryRelay(manifest,channel,code){
  const matches=channel.mode==='production'&&channel.discovery==='runtime-v1'
    ?['http://*/*','https://*/*']:[new URL(channel.origin).protocol+'//*/*'];
  if(!manifest.content_scripts?.some(script=>script.world==='ISOLATED'&&script.run_at==='document_start'&&
    matches.every(match=>script.matches?.includes(match))&&script.js?.includes('agents/page-relay.js'))||
    !['opendesk','opendesk-id',MARKET_PROTOCOL,MARKET_RELAY_PROTOCOL,MARKET_BRIDGE_REQUEST_EVENT]
      .every(value=>code.includes(value)))
    throw Error('The extension lacks the runtime discovery relay for this market mode');
}
