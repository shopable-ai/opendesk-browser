import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {BUILTIN_CATALOG,BUILTIN_RESOURCE_PATHS} from '../../src/libs/catalog.js';
import {createBuiltinResourceManifest,verifyBuiltinResourceManifest} from '../../scripts/verify-package.mjs';
import {assertFingerprintJsResources} from '../../scripts/pack-archive.mjs';

test('each fixed standalone JS and license is in a sealed resource manifest',async()=>{
  const root=await mkdtemp(join(tmpdir(),'opendesk-r154-resources-'));
  const write=async(path,bytes)=>{const p=join(root,path);await mkdir(dirname(p),{recursive:true});await writeFile(p,bytes);};
  try{
    for(const path of BUILTIN_RESOURCE_PATHS){
      const vend=Object.values(BUILTIN_CATALOG.libraries).find(row=>row.origin==='vendor'&&
        (row.output===path||row.licensePath===path));
      const data=path===BUILTIN_CATALOG.bootstrap
        ?await readFile('src/libs/runtime/bootstrap.js') :vend?await readFile(vend.output===path?vend.source:vend.licenseSource)
        :path.startsWith('licenses/')?'L'.repeat(110):'A'.repeat(12000);
      await write(path,data);
    }
    const initial=await createBuiltinResourceManifest(root);
    assert.equal(initial.format,'opendesk.builtin-resources.v2');
    assert.deepEqual(initial.resources.map(row=>row.path),BUILTIN_RESOURCE_PATHS);
    assert(initial.resources.find(row=>row.path===BUILTIN_CATALOG.controllerCore).bytes>8192);
    await write(BUILTIN_CATALOG.resourceManifest,JSON.stringify(initial));
    assert.deepEqual(await verifyBuiltinResourceManifest(root),initial);
    await write(BUILTIN_CATALOG.libraries.myUtils.output,'tampered');
    await assert.rejects(verifyBuiltinResourceManifest(root),/checksum/);
    await write(BUILTIN_CATALOG.libraries.myUtils.output,await readFile(BUILTIN_CATALOG.libraries.myUtils.source));
    await write(BUILTIN_CATALOG.resourceManifest,JSON.stringify(await createBuiltinResourceManifest(root)));
    await write(BUILTIN_CATALOG.libraries.dayjs.licensePath,'D'.repeat(9000));
    await write(BUILTIN_CATALOG.resourceManifest,JSON.stringify(await createBuiltinResourceManifest(root)));
    await assert.rejects(verifyBuiltinResourceManifest(root),/license notice missing or oversized/);
  }finally{await rm(root,{recursive:true,force:true});}
});

test('the final archive requires the FingerprintJS source lock independently of the built-in manifest',()=>{
  const pin=BUILTIN_CATALOG.libraries.fingerprintjs;
  const script={path:pin.output,bytes:pin.bytes,sha256:pin.sha256};
  const license={path:pin.licensePath,bytes:1074,sha256:pin.licenseSha256};
  const files=[script,license];
  assert.deepEqual(assertFingerprintJsResources(files,{resources:files},pin),
    {version:pin.version,script,license});
  assert.throws(()=>assertFingerprintJsResources(files,{resources:files},{...pin,origin:'npm'}),
    /Missing fixed FingerprintJS source and MIT license identity/);

  for(const changed of [script,license]){
    const replaced=files.map(row=>row===changed?{...row,sha256:'0'.repeat(64)}:row);
    assert.throws(()=>assertFingerprintJsResources(replaced,{resources:replaced},pin),
      error=>error.message==='Locked FingerprintJS asset hash or size mismatch: '+changed.path);
    assert.throws(()=>assertFingerprintJsResources(files,{resources:replaced},pin),
      error=>error.message==='Built-in resource manifest differs from FingerprintJS asset: '+changed.path);
  }
});
