import {QUICK_INSTALL_APP} from '../market-site/link-policy.mjs';
import {validateMarketSubject} from './intent.js';

export function readQuickInstallNavigation(address,sha256){
  try{
    const url=new URL(address);
    if(url.hash||!/^\?install=1(?:&open=[01])?$/.test(url.search)||!/^[a-f0-9]{64}$/.test(sha256||''))return null;
    const route=url.pathname.match(/^\/apps\/(opendesk\/[a-z0-9-]+)\/versions\/([\d.]+)\/$/);
    if(route?.[1]!==QUICK_INSTALL_APP)return null;
    const subject=validateMarketSubject({kind:'app',marketId:route[1],version:route[2]});
    const automatic=url.searchParams.get('open')!=='0';
    url.search='?install=1';
    return {address:url.href,automatic,subject,sha256};
  }catch{return null;}
}
