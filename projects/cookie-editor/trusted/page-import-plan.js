import {normalizeBrowserOperation} from '../../../src/framework/sdk/browser-contract.js';
import {nativeInput,normalizeCookie,parseTarget,rejectImportDuplicates} from '../app/domain/cookie-model.js';
import {COOKIE_PAGE_IMPORT_MAX_BYTES,cookiePageImportUrl} from './page-import-relay.js';

export const COOKIE_PAGE_IMPORT_MAX_ROWS=20;
// Success requires a complete native receipt: every input was verified or
// deliberately skipped. A partial/failed batch must never become a green toast.
export function cookiePageImportReceiptResult(receipt,count){
  const rows=receipt?.results;
  if(!Number.isSafeInteger(count)||count<1||count>COOKIE_PAGE_IMPORT_MAX_ROWS||
     !Array.isArray(rows)||rows.length>count||rows.some(row=>!row||typeof row!=='object')||
     !Number.isSafeInteger(receipt.verified)||
     receipt.verified<0||receipt.verified>count)return {outcome:'unknown',verified:0,skipped:0};
  const verified=rows.filter(row=>row.verified===true&&row.skipped!==true).length;
  const skipped=rows.filter(row=>row.skipped===true&&row.verified!==true).length;
  if(receipt.verified!==verified||rows.some(row=>row.code==='E_OUTCOME_UNKNOWN'))
    return {outcome:'unknown',verified,skipped};
  if(rows.length<count&&receipt.stopped!==true)return {outcome:'unknown',verified,skipped};
  return {outcome:receipt.stopped||verified+skipped!==count?'failed':'success',verified,skipped};
}
const WEB_FIELDS=new Set(['name','value','domain','path','hostOnly','secure','httpOnly',
  'sameSite','session','expirationDate']);

export function isCookiePageImportDocument(page,route){
  return page?.status==='available'&&page.frameId===0&&
    ['tabId','windowId','documentId','url'].every(key=>page[key]===route?.[key])&&
    cookiePageImportUrl(page.url)?.origin===page.origin;
}

// All-or-nothing validation. Native conflict checks happen during the write.
// The website cannot select a store, partition, parent domain or destination.
export function planCookiePageImport(text,pageUrl){
  if(!cookiePageImportUrl(pageUrl)||typeof text!=='string'||
     text.length>COOKIE_PAGE_IMPORT_MAX_BYTES||new TextEncoder().encode(text).length>COOKIE_PAGE_IMPORT_MAX_BYTES)
    throw Error('E_COOKIE_PAGE_IMPORT_INPUT');
  const target=parseTarget(pageUrl);
  const parsed=JSON.parse(text);
  const rows=Array.isArray(parsed)?parsed:
    parsed&&Object.keys(parsed).length===1?parsed.cookies:null;
  if(!Array.isArray(rows)||!rows.length||rows.length>COOKIE_PAGE_IMPORT_MAX_ROWS)
    throw Error('E_COOKIE_PAGE_IMPORT_LIMIT');
  const records=rows.map(row=>{
    if(!row||typeof row!=='object'||Array.isArray(row)||
       Object.keys(row).some(key=>!WEB_FIELDS.has(key))||
       typeof row.value!=='string'||/[;\x00-\x1f\x7f]/.test(row.value)||
       (row.path!==undefined&&typeof row.path!=='string')||
       (row.sameSite!==undefined&&!['unspecified','lax','strict','no_restriction'].includes(row.sameSite))||
       (row.domain!==undefined&&row.domain!==target.hostname)||
       (row.hostOnly!==undefined&&row.hostOnly!==true)||
       (row.httpOnly!==undefined&&row.httpOnly!==false)||
       (row.expirationDate!==undefined&&(!Number.isFinite(row.expirationDate)||
          row.expirationDate<=Date.now()/1000||row.session===true)))
      throw Error('E_COOKIE_PAGE_IMPORT_SCOPE');
    return {status:'ready',cookie:normalizeCookie(row,target.hostname)};
  });
  rejectImportDuplicates(records);
  const cookies=records.map(({status,cookie})=>{
    if(status!=='ready')throw Error('E_COOKIE_PAGE_IMPORT_DUPLICATE');
    const {url,...fields}=nativeInput(cookie,target);
    if(new URL(url).origin!==target.origin)throw Error('E_COOKIE_PAGE_IMPORT_SCOPE');
    return {...fields,ifAbsent:true};
  });
  const batch=normalizeBrowserOperation('browser.cookies.setMany',{
    url:target.origin+'/',cookies,skipConflicts:true
  });
  return {origin:target.origin,batch};
}
