import {cookiePageImportPreference} from './page-import-relay.js';
export {cookiePageImportPermissionRemoved} from './page-import-relay.js';

export function cookiePageImportPolicy(record,identity,origin,binding){
  if(!record||record.version!==identity.toolVersion||record.packageHash!==identity.packageHash||
     record.installEpoch!==(identity.epoch??null))return null;
  return cookiePageImportPreference(record,origin,binding);
}

export const cookiePageImportGrantBinding=grant=>[grant.allSites,grant.storeId,grant.grantEpoch];
