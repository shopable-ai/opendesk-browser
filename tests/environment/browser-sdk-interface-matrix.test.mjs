import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {BROWSER_OPERATIONS} from '../../src/framework/sdk/browser-contract.js';
import {inspectBrowserSdkInterfaceMatrix,checkBrowserSdkInterfaceMatrix} from '../../scripts/check-browser-sdk-interface-matrix.mjs';

const source=JSON.parse(await readFile(new URL('../../docs/api/browser-sdk-interface-matrix.json',import.meta.url),'utf8'));
const fingerprintOperations=['browser.fingerprint.apply','browser.fingerprint.readback','browser.fingerprint.restore'];
test('matrix reconciles current approval, pinned discovery and actual runtime',async()=>{
 assert.deepEqual(inspectBrowserSdkInterfaceMatrix(source),[]);
 const checked=await checkBrowserSdkInterfaceMatrix();
 assert.equal(checked.approved,83);
 assert.equal(checked.callableRegistry,81);
 assert.equal(checked.nativeChrome,'NOT_TESTED');
 assert.equal(source.counts.approvedOperations,83);
 assert.equal(source.counts.approvedRegistered,81);
 assert.equal(Object.keys(BROWSER_OPERATIONS).length,81);
});
test('passing an approved subset cannot conceal unapproved actual runtime operations',()=>{
 const modified=structuredClone(source);
 const id='browser.fingerprint.apply';
 assert(Object.hasOwn(BROWSER_OPERATIONS,id));
 modified.approvedOperations=modified.approvedOperations.filter(x=>x.id!==id);
 const subset=modified.approvedOperations.filter(x=>x.visibility==='APPROVED_TOOL_REGISTERED').map(x=>x.id);
 for(const supplied of [subset,[]]){
   const errors=inspectBrowserSdkInterfaceMatrix(modified,supplied);
   assert(errors.includes('Unapproved runtime operation '+id));
   assert(errors.includes('Runtime Browser SDK disagrees with approved registered operation list'));
 }
});
test('fingerprint approval binds exact existing schemas and current controlled scope',()=>{
 for(const id of fingerprintOperations){
   const row=source.approvedOperations.find(x=>x.id===id),actual=BROWSER_OPERATIONS[id];
   assert.deepEqual(row.inputSchema,actual.inputSchema);
   assert.deepEqual(row.outputSchema,actual.outputSchema);
   assert.equal(row.approval.date,'2026-12-04');
   assert.match(row.approval.historicalBoundary,/APPROVAL_UNVERIFIED/);
   assert.equal(row.verification.native,'NOT_TESTED');
   const schema=structuredClone(source);
   schema.approvedOperations.find(x=>x.id===id).inputSchema.additionalProperties=true;
   assert(inspectBrowserSdkInterfaceMatrix(schema).includes('Fingerprint schema drift '+id));
   const world=structuredClone(source);
   world.approvedOperations.find(x=>x.id===id).allowedWorlds.push('page-sdk');
   assert(inspectBrowserSdkInterfaceMatrix(world).includes('Fingerprint scoped authority drift '+id));
   const historical=structuredClone(source);
   delete historical.approvedOperations.find(x=>x.id===id).approval.historicalBoundary;
   assert(inspectBrowserSdkInterfaceMatrix(historical).includes('Fingerprint current approval/history boundary missing '+id));
 }
});
test('unapproved runtime operation is never accepted as a harmless catalog difference',()=>{
 const forged=[...Object.keys(BROWSER_OPERATIONS),'browser.tabs.queryAll'];
 assert(inspectBrowserSdkInterfaceMatrix(source,forged).some(row=>row.includes('Runtime Browser SDK')));
});
test('public Cookies cannot be demoted to Host-only by a catalog metadata edit',()=>{
 const modified=structuredClone(source),operation=modified.approvedOperations.find(x=>x.id==='browser.cookies.getAll');
 operation.visibility='HOST_ONLY_TRUSTED_COOKIE_UI';
 assert(inspectBrowserSdkInterfaceMatrix(modified).length>0);
});
test('Chromium source hash and reciprocal native mappings are mandatory',()=>{
 const modified=structuredClone(source);modified.sourceFiles[0].gitBlobSha='0'.repeat(40);
 const errors=inspectBrowserSdkInterfaceMatrix(modified);
 assert(errors.some(row=>row.includes('Unpinned native source')));
 const extra=structuredClone(source);
 const update=extra.nativeInterfaces.find(x=>x.nativeApi==='chrome.tabs.update');
 update.approvedOperationIds.push('browser.tabs.queryAll');
 assert(inspectBrowserSdkInterfaceMatrix(extra).some(row=>row.includes('Native mapping admits')));
});

test('native and tool grants cannot drift from active Browser Host metadata',()=>{
 const changed=structuredClone(source);
 changed.approvedOperations.find(x=>x.id==='browser.tabs.create').chromePermissions=['tabs'];
 assert(inspectBrowserSdkInterfaceMatrix(changed).some(x=>x.includes('Chrome permission drift browser.tabs.create')));
 const tool=structuredClone(source);
 tool.approvedOperations.find(x=>x.id==='browser.tabs.create').toolCapabilities=[];
 assert(inspectBrowserSdkInterfaceMatrix(tool).some(x=>x.includes('Tool capability drift browser.tabs.create')));
 assert.deepEqual(BROWSER_OPERATIONS['browser.tabs.create'].requiredChromePermissions,[]);
 assert.deepEqual(BROWSER_OPERATIONS['browser.tabs.create'].requiredCapabilities,['browser.tabs']);
 assert.equal(BROWSER_OPERATIONS['browser.tabs.create'].requiresUserGesture,false);
});

test('implemented trusted Host-only rows must never claim design-only status',()=>{
 for(const id of ['browser.history.searchTrusted','browser.permissions.requestForTool']){
   const altered=structuredClone(source);
   const row=altered.approvedOperations.find(x=>x.id===id);
   assert.equal(row.visibility,'BUILTIN_HOST_ONLY_IMPLEMENTED');
   assert.equal(row.status,'SOURCE_WIRED_NATIVE_NOT_TESTED');
   row.status='DESIGN_APPROVED_NOT_IMPLEMENTED';
   assert(inspectBrowserSdkInterfaceMatrix(altered).some(x=>x.includes('Trusted Host-only implementation status drift '+id)));
 }
});

test('source blob verification still detects drift after approval reconciliation',async()=>{
 const root=await mkdtemp(join(tmpdir(),'sdk-matrix-'));
 try{
   await mkdir(join(root,'docs/api'),{recursive:true});
   await mkdir(join(root,'src/framework/sdk'),{recursive:true});
   const modified=structuredClone(source);
   modified.currentRegistrySourceSha='0'.repeat(40);
   modified.currentSchemaSourceSha='0'.repeat(40);
   await writeFile(join(root,'docs/api/browser-sdk-interface-matrix.json'),JSON.stringify(modified));
   for(const name of ['browser-contract.js','browser-schemas.js'])
     await copyFile(new URL('../../src/framework/sdk/'+name,import.meta.url),join(root,'src/framework/sdk',name));
   await assert.rejects(checkBrowserSdkInterfaceMatrix(root),error=>{
     assert.equal(error.message,[
       'Current source blob SHA drift src/framework/sdk/browser-contract.js',
       'Current source blob SHA drift src/framework/sdk/browser-schemas.js'].join('\n'));
     return true;
   });
 }finally{await rm(root,{recursive:true,force:true});}
});
