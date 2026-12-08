import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveBrowserEdition,resolveDevelopmentBrowserEdition,editionOutputName,
  editionRecord,editionRecordText,readEditionRecord,DEVELOPER_BROWSER_NAME,
  STANDARD_BROWSER_NAME,BROWSER_MENU_SHORT_NAME,deriveDeveloperBrowserName
} from '../../scripts/browser-editions-r245.mjs';
import {PAGE_BROWSER_PRIVATE_FILES} from '../../src/libs/page-frameworks/contract.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cp,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifyManifest,verifyExtensionLocales} from '../../scripts/verify-package.mjs';

test('Standard is the default production edition and declares browser compilation',()=>{
  assert.equal(resolveBrowserEdition(undefined),'standard');
  assert.equal(editionOutputName('production','standard'),'production');
  assert.equal(editionOutputName('development','standard'),'development');
  assert.deepEqual(editionRecord('standard'),{
    format:'opendesk.browser-edition.v1',edition:'standard',browserComponentCompiler:true
  });
});
test('Developer keeps its identity and both editions use pinned browser compiler inputs',()=>{
  const expected=PAGE_BROWSER_PRIVATE_FILES;
  // Check each real source against its reviewed size/hash. A historical
  // aggregate total becomes stale after a reviewed linker/helper update.
  assert.equal(expected.length,9);
  for(const row of expected){
    const bytes=readFileSync(new URL('../../'+row.source,import.meta.url));
    assert.equal(bytes.length,row.bytes,row.id+' source size');
    assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256,row.id+' source integrity');
  }
  assert.equal(editionOutputName('production','developer'),'production-developer');
  assert.equal(editionOutputName('development','developer'),'development-developer');
  const source=JSON.parse(readFileSync(new URL('../../manifest.json',import.meta.url),'utf8'));
  assert.equal(STANDARD_BROWSER_NAME,source.name);
  assert.equal(BROWSER_MENU_SHORT_NAME,source.short_name);
  assert.equal(DEVELOPER_BROWSER_NAME,source.name+' Developer');
  assert.equal(deriveDeveloperBrowserName('New Product'),'New Product Developer');
  assert.throws(()=>deriveDeveloperBrowserName('X'.repeat(70)),/E_BROWSER_BRAND/);
  assert.equal(editionRecord('developer').browserComponentCompiler,true);
});
test('R24.5 malformed or cross-edition resource markers fail closed',()=>{
  for(const edition of ['standard','developer'])
    assert.equal(readEditionRecord(editionRecordText(edition)),edition);
  for(const input of ['{}','{"edition":"developer"}','garbage',
    ...['standard','developer'].map(edition=>
      editionRecordText(edition).replace('"browserComponentCompiler": true','"browserComponentCompiler": false'))])
    assert.throws(()=>readEditionRecord(input),/E_BROWSER_EDITION_RECORD/);
  assert.throws(()=>resolveBrowserEdition('full'),/E_BROWSER_EDITION/);
  assert.throws(()=>editionOutputName('production1','standard'),/E_BROWSER_EDITION_MODE/);
});

test('Daily source development retains JSX/SFC while explicit Standard and packaging defaults stay valid',()=>{
  assert.equal(resolveDevelopmentBrowserEdition(undefined),'developer');
  assert.equal(resolveDevelopmentBrowserEdition('developer'),'developer');
  assert.equal(resolveDevelopmentBrowserEdition('standard'),'standard');
  assert.equal(resolveBrowserEdition(undefined),'standard');
  assert.equal(editionRecord(resolveDevelopmentBrowserEdition(undefined)).browserComponentCompiler,true);
  assert.throws(()=>resolveDevelopmentBrowserEdition('full'),/E_BROWSER_EDITION/);
});

test('Browser manifest description uses only reviewed en/zh_CN metadata',()=>{
  const source=JSON.parse(readFileSync(new URL('../../manifest.json',import.meta.url),'utf8'));
  assert.doesNotThrow(()=>verifyManifest(source,{source:true}));
  const developer={...source,name:DEVELOPER_BROWSER_NAME};
  assert.doesNotThrow(()=>verifyManifest(developer,{source:true,edition:'developer'}));
  for(const update of [
    {default_locale:'zh_CN'},
    {description:'__MSG_unreviewedDescription__'},
    {description:'Unreviewed product promise'}
  ])assert.throws(()=>verifyManifest({...source,...update},{source:true}),/reviewed en\/zh_CN metadata/);
});

test('Browser locale metadata requires both reviewed descriptions and rejects tampering or missing files',async()=>{
  assert.deepEqual(await verifyExtensionLocales('src'),['_locales/en/messages.json','_locales/zh_CN/messages.json']);
  const root=await mkdtemp(join(tmpdir(),'graydove-locale-metadata-'));
  try{
    await cp('src/_locales',join(root,'_locales'),{recursive:true});
    await verifyExtensionLocales(root);
    const chinese=join(root,'_locales/zh_CN/messages.json');
    await writeFile(chinese,JSON.stringify({extensionDescription:{message:'Unreviewed copy'}}));
    await assert.rejects(verifyExtensionLocales(root),/Asset integrity mismatch/);
    await rm(chinese);
    await assert.rejects(verifyExtensionLocales(root),error=>error.code==='ENOENT');
  }finally{await rm(root,{recursive:true,force:true});}
});
