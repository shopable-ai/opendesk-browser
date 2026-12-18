import {cookiePageImportUrl} from './page-import-relay.js';

// A Cookie grant (including all-sites consent) never implies this preference.
// Nested epoch binding prevents the installer's grant-preserving resume from
// reviving a preference reviewed before STOP, update or reinstall.
export function cookiePageImportPolicy(record,identity,origin,binding){
  if(cookiePageImportUrl(origin)?.origin!==origin||
     record?.version!==identity.toolVersion||record.packageHash!==identity.packageHash||
     record.installEpoch!==(identity.epoch??null))return null;
  const policy=record.cookiePageImportOrigins?.[origin];
  return policy&&typeof policy.revision==='string'&&/^[0-9a-f-]{36}$/i.test(policy.revision)&&
    (policy.mode===undefined||policy.mode==='panel'||policy.mode==='background')&&
    policy.enableEpoch===String(identity.epoch??'initial-install')&&
    Array.isArray(policy.binding)&&policy.binding.length===3&&
    JSON.stringify(policy.binding)===JSON.stringify(binding)?policy:null;
}

export const cookiePageImportGrantBinding=grant=>[grant.allSites,grant.storeId,grant.grantEpoch];

// Chrome host permissions cover all ports, unlike this exact-Origin policy.
export function cookiePageImportPermissionRemoved(origin,removed){
  if(removed.permissions?.includes('cookies'))return true;
  const url=cookiePageImportUrl(origin);
  if(!url)return false;
  return (removed.origins??[]).some(pattern=>{
    if(pattern==='<all_urls>')return true;
    const match=/^(\*|https?):\/\/([^/]+)\//.exec(pattern);
    const host=match?.[2].toLowerCase().match(/^(\[[^\]]+\]|[^:]+)(?::(?:\*|[0-9]+))?$/)?.[1];
    return Boolean(host&&(match[1]==='*'||match[1]+':'===url.protocol)&&
      (host==='*'||host===url.hostname||host.startsWith('*.')&&
        (url.hostname===host.slice(2)||url.hostname.endsWith('.'+host.slice(2)))));
  });
}
