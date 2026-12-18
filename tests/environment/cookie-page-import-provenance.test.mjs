import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm,realpath,symlink} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {describeBundle} from '../../scripts/bundle-provenance.mjs';

const paths=['projects/cookie-editor/trusted/page-import-relay.js',
  'projects/cookie-editor/trusted/page-import-feedback.js',
  'projects/cookie-editor/trusted/page-import-policy.js',
  'projects/cookie-editor/trusted/page-import-plan.js',
  'projects/cookie-editor/app/domain/cookie-model.js'];
for(const path of paths)test('Cookie webpage import exact Host admission rejects drift: '+path,async t=>{
  const root=await realpath(await mkdtemp(join(tmpdir(),'cookie-page-import-pin-')));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const file=join(root,path),bytes=await readFile(resolve(path));
  await mkdir(dirname(file),{recursive:true});await writeFile(file,bytes);
  const describe=(fileName,source=file)=>describeBundle({root,lock:{packages:{}},
    chunk:{fileName,modules:{[source]:{renderedLength:bytes.length,originalLength:bytes.length}}}});
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(describe('platform/context-menus.js').modules[0].reviewedFirstPartyBlob,hash);
  assert.throws(()=>describe('native-agent/settings.js'),/cannot enter a privileged fixed bundle/);
  if(path.endsWith('page-import-policy.js')){
    assert.throws(()=>describe('sw.js'),/cannot enter a privileged fixed bundle/);
    assert.throws(()=>describe('agents/page-relay.js'),/cannot enter a privileged fixed bundle/);
  }
  await writeFile(file,Buffer.concat([bytes,Buffer.from('\n// unreviewed mutation')]));
  assert.throws(()=>describe('platform/context-menus.js'),/Cookie webpage import source changed/);
  await rm(file);await symlink(resolve(path),file);
  assert.throws(()=>describe('platform/context-menus.js'),/must not be a symlink/);
});
