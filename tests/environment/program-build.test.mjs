import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,writeFile,mkdir,readdir} from 'node:fs/promises';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {buildProgramProject,buildProgramProjectInMemory,mapProgramGeneratedPosition} from '../../scripts/build-program-project.mjs';
import {parseUserScriptDependencies} from '../../src/scripting/user-scripts/dependency-metadata.js';
import {compileLockedPageSource} from '../../src/scripting/user-scripts/execution-source.js';
import {validateTaskParams,verifyTaskPackage} from '../../src/platform/tasks/contract.js';
import {controllerProgramBody} from '../../src/scripting/sandbox/worker-runtime.js';

const digest=s=>createHash('sha256').update(s).digest('hex');
const temp=()=>mkdtemp(join(tmpdir(),'opendesk-build-test-'));
const errorCode=code=>error=>error.code===code;

test('four-file ESM Page project becomes one locally hashed JS consumed by existing USER_SCRIPT compiler',async t=>{
  const out=await temp();t.after(()=>rm(out,{recursive:true,force:true}));
  const checked=await buildProgramProject('examples/programs/page-heading',{outputDirectory:out});
  assert.equal(checked.format,'opendesk.build-artifact.v1');
  assert.equal(checked.runtimeKind,'page-userscript');
  assert.equal(checked.status,'BUILT_UNVERIFIED');
  assert.equal(checked.installable,false);
  assert.equal(checked.sourceModules.length,4);
  const code=await readFile(join(out,'program.js'),'utf8');
  const metadata=JSON.parse(await readFile(join(out,'artifact.json'),'utf8'));
  const draft=JSON.parse(await readFile(join(out,'program.opendesk-draft.json'),'utf8'));
  assert.equal(digest(code),checked.sourceHash);
  // Golden bytes from the patched, pinned Webpack 5.111.1 toolchain.
  assert.equal(checked.sourceHash,'0b283bbfc135e51487e6a74892565fc37d4e9f0ac334bbc0a611de347cd6c93f');
  assert.equal(checked.buildMode,'production');
  assert.equal(checked.draftFile,'program.opendesk-draft.json');
  assert.equal(checked.sourceMapFile,undefined);
  assert.equal(metadata.sourceHash,checked.sourceHash);
  assert.equal(metadata.sourceHash,draft.build.sourceHash);
  assert.equal(draft.format,'opendesk.program-draft.v1');
  assert.deepEqual(draft.project,{id:'sample.page-heading',version:'0.1.0',entry:'src/main.js'});
  assert.equal(draft.runtimeKind,'page-userscript');
  assert.equal(draft.build.mode,'production');
  assert.equal(draft.build.byteLength,Buffer.byteLength(code,'utf8'));
  assert.equal(draft.sourceUtf8,code);
  assert.deepEqual(draft.authoring.files.map(row=>row.path),['src/describe.js','src/dom.js','src/main.js','src/utils.js']);
  assert.ok(draft.authoring.files.every(row=>!row.path.includes('node_modules')&&
    digest(row.sourceUtf8)===row.sha256));
  assert.equal(metadata.entryFormat,'async-main');
  assert.deepEqual((await readdir(out)).sort(),['artifact.json','program.js','program.opendesk-draft.json']);
  assert.deepEqual(parseUserScriptDependencies(code).matches,['https://example.com/*']);
  assert.equal(parseUserScriptDependencies(code).requires.length,0);
  assert.doesNotMatch(code,/sourceMappingURL|^\s*import\s+.*from\s+['"]|^\s*export\s+/m);
  const compiled=await compileLockedPageSource({sourceUtf8:code,entryFormat:'async-main',entries:[]});
  assert.equal(compiled.js.length,1);
  assert.equal(compiled.world,'USER_SCRIPT');
  const result=await vm.runInNewContext(compiled.js[0].code,{
    document:{querySelector:s=>s==='h1'?{textContent:'  Example heading  '}:null}
  });
  assert.deepEqual(JSON.parse(JSON.stringify(result)),{heading:'Example heading',found:true});
  const again=await buildProgramProject('examples/programs/page-heading',{outputDirectory:out});
  assert.equal(again.sourceHash,checked.sourceHash);
  assert.equal((await readFile(join(out,'program.js'),'utf8')),code,'rebuilds are identical and immutable');
});

test('Controller ESM project produces the existing genuine Task v1 Candidate import format, not an Available claim',async t=>{
  const out=await temp();t.after(()=>rm(out,{recursive:true,force:true}));
  const result=await buildProgramProject('examples/programs/controller-title',{outputDirectory:out});
  assert.equal(result.runtimeKind,'controller');
  assert.equal(result.sourceHash,'cc344eaa68785b7d62859af02cd474e7c1d2c2c3ceebd2c3251197e643a6f43c');
  assert.equal(result.installable,false);
  assert.equal(result.candidateFile,'program.opendesk-task.json');
  assert.equal(result.draftFile,'program.opendesk-draft.json');
  const raw=JSON.parse(await readFile(join(out,'program.opendesk-task.json'),'utf8'));
  const verified=await verifyTaskPackage(raw);
  assert.equal(verified.manifest.format,'opendesk.task.v1');
  assert.equal(verified.manifest.taskId,'sample.controller-title');
  assert.equal(verified.manifest.paramsSchemaVersion,undefined);
  assert.equal(verified.manifest.paramsUi,undefined);
  assert.equal(verified.manifest.program.sourceHash,result.sourceHash);
  const source=await readFile(join(out,'program.js'),'utf8');
  const AsyncBody=Object.getPrototypeOf(async function(){}).constructor;
  const execute=new AsyncBody('page','params','axiosx','AppStorage','AppLocal','storage',controllerProgramBody(source));
  const outcome=await execute({title:async()=>'Controller title'}, {},null,null,null,null);
  assert.deepEqual(outcome,{title:'Controller title'});
  assert.equal(digest(source),result.sourceHash);
});


async function taskParamsProject(t){
  const root=await temp();
  t.after(()=>rm(root,{recursive:true,force:true}));
  const pkg=JSON.parse(await readFile('examples/programs/controller-title/package.json','utf8'));
  pkg.opendesk.id='sample.task-params-minimal';
  const legacySchema=pkg.opendesk.paramsSchema;
  delete pkg.opendesk.paramsSchema;
  const config=join(root,'package.json');
  await writeFile(config,JSON.stringify(pkg));
  const entry=join(root,pkg.opendesk.entry);
  await mkdir(join(root,'src'));
  const example=await readFile('task-packs/examples/task-params-minimal.example.js','utf8');
  const source=example+'\nexport default main;\n';
  await writeFile(entry,source);
  return {root,pkg,config,legacySchema,entry,source};
}

test('Controller v2 freezes entry declarations before minification and passes normalized params into main',async t=>{
  const {root,entry,source}=await taskParamsProject(t);
  async function build(mode,name=mode){
    const out=join(root,name);
    const artifact=await buildProgramProject(root,{outputDirectory:out,mode});
    assert.equal(artifact.candidateFile,'program.opendesk-task.json');
    assert.equal(artifact.draftFile,undefined);
    assert.ok(!(await readdir(out)).includes('program.opendesk-draft.json'));
    const candidate=await verifyTaskPackage(JSON.parse(await readFile(join(out,artifact.candidateFile),'utf8')));
    assert.equal(candidate.manifest.taskId,'sample.task-params-minimal');
    assert.equal(candidate.manifest.program.sourceHash,artifact.sourceHash);
    assert.equal(digest(candidate.sourceUtf8),artifact.sourceHash);
    return candidate;
  }
  const production=await build('production');
  const development=await build('development');
  const {paramsSchemaVersion,paramsSchema,paramsUi}=production.manifest;
  assert.equal(paramsSchemaVersion,2);
  assert.deepEqual(paramsSchema,development.manifest.paramsSchema);
  assert.deepEqual(paramsUi,development.manifest.paramsUi);
  assert.deepEqual(paramsUi.order,['keyword','limit']);
  assert.deepEqual(paramsSchema.required,['keyword']);
  assert.doesNotMatch(production.sourceUtf8,/OpenDeskParams|@param/);
  assert.match(development.sourceUtf8,/==OpenDeskParams==/);
  const params=validateTaskParams(paramsSchema,{keyword:'浏览器'},paramsSchemaVersion,paramsUi);
  const AsyncBody=Object.getPrototypeOf(async function(){}).constructor;
  const execute=new AsyncBody('page','params','axiosx','AppStorage','AppLocal','storage',controllerProgramBody(production.sourceUtf8));
  assert.deepEqual(await execute(null,params,null,null,null,null),{keyword:'浏览器',limit:20});

  await writeFile(entry,source.replace('default=20','default=21'));
  const newParams=await build('production','new-params');
  assert.equal(newParams.sourceUtf8,production.sourceUtf8);
  assert.notEqual(newParams.manifestHash,production.manifestHash);
  assert.equal(newParams.manifest.paramsSchema.properties.limit.default,21);

  await writeFile(entry,source.replace('return { keyword, limit }','return { keyword, limit: limit + 1 }'));
  const newCode=await build('production','new-code');
  assert.notEqual(newCode.manifest.program.sourceHash,production.manifest.program.sourceHash);
  assert.notEqual(newCode.manifestHash,production.manifestHash);
});

test('Controller parameter declarations reject direct-config collisions, invalid headers and missing declarations',async t=>{
  const {root,pkg,config,legacySchema,entry,source}=await taskParamsProject(t);
  const out=join(root,'out');
  await mkdir(out);
  await writeFile(config,JSON.stringify({...pkg,opendesk:{...pkg.opendesk,paramsSchema:legacySchema}}));
  for(const mode of ['production','development']){
    await assert.rejects(buildProgramProject(root,{outputDirectory:out,mode}),errorCode('E_PROJECT_PARAMS_CONFLICT'));
  }
  await writeFile(config,JSON.stringify(pkg));
  await writeFile(entry,source.replace('default=20','default=101'));
  await assert.rejects(buildProgramProject(root,{outputDirectory:out}),errorCode('E_SCHEMA'));
  await writeFile(entry,'export default function main(){}');
  await assert.rejects(buildProgramProject(root,{outputDirectory:out}),errorCode('E_PROJECT_SCHEMA'));
  assert.deepEqual(await readdir(out),[]);
});

test('Controller v2 rejects local runtime builds and refuses to publish from changed inputs',async t=>{
  const {root,pkg,config,entry,source}=await taskParamsProject(t);
  const out=join(root,'out');
  await mkdir(out);
  const unsupported=errorCode('E_PROJECT_PARAMS_V2_PENDING');
  await assert.rejects(buildProgramProjectInMemory(root),unsupported);
  await writeFile(config,JSON.stringify({...pkg,opendesk:{...pkg.opendesk,siteOrigins:['<all_urls>']}}));
  await assert.rejects(buildProgramProject(root,{outputDirectory:out}),unsupported);
  await writeFile(config,JSON.stringify(pkg));
  await assert.rejects(buildProgramProject(root,{outputDirectory:out,onCompile:()=>{
    writeFileSync(entry,source.replace('default=20','default=21'));
  }}),errorCode('E_PROJECT_CHANGED'));
  await assert.rejects(buildProgramProject(root,{outputDirectory:out,onCompile:()=>{
    writeFileSync(config,JSON.stringify({...pkg,description:'Changed while compiling'}));
  }}),errorCode('E_PROJECT_CHANGED'));
  assert.deepEqual(await readdir(out),[]);
});

test('development mode emits readable program JS, draft metadata and a separate local source map only',async t=>{
  const out=await temp();t.after(()=>rm(out,{recursive:true,force:true}));
  const result=await buildProgramProject('examples/programs/page-heading',{outputDirectory:out,mode:'development'});
  assert.equal(result.buildMode,'development');
  assert.equal(result.sourceMapFile,'program.js.map');
  assert.equal(result.draftFile,'program.opendesk-draft.json');
  const names=(await readdir(out)).sort();
  assert.deepEqual(names,['artifact.json','program.js','program.js.map','program.opendesk-draft.json']);
  const code=await readFile(join(out,'program.js'),'utf8');
  assert.match(code,/\.\/src\/main\.js/);
  assert.match(code,/\/\/# sourceMappingURL=program\.js\.map\s*$/);
  const map=JSON.parse(await readFile(join(out,'program.js.map'),'utf8'));
  assert.equal(map.file,'program.js');
  assert.ok(map.sources.some(source=>source.includes('/src/main.js')||source.endsWith('./src/main.js')));
  const draft=JSON.parse(await readFile(join(out,'program.opendesk-draft.json'),'utf8'));
  assert.equal(draft.build.mode,'development');
  assert.equal(draft.build.sourceHash,result.sourceHash);
  assert.equal(draft.sourceUtf8,code);
  assert.ok(Buffer.byteLength(JSON.stringify(draft),'utf8')<=512000);
});

test('development source map maps final generated throw position back to local authoring module',async t=>{
  const root=await temp();t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(join(root,'src'));
  await writeFile(join(root,'package.json'),JSON.stringify({
    name:'@local/source-map-throw',
    version:'1.0.0',
    private:true,
    type:'module',
    description:'source map throw fixture',
    opendesk:{
      format:'opendesk.project.v1',
      id:'local.source-map-throw',
      runtimeKind:'page-userscript',
      sourceFormat:'esm',
      entry:'src/main.js',
      pageRules:{matches:['https://example.com/*'],excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'}
    }
  }));
  await writeFile(join(root,'src/main.js'),
    "export default async function main() {\n  throw new Error('mapped boom');\n}\n");
  const out=join(root,'dist');
  await buildProgramProject(root,{outputDirectory:out,mode:'development'});
  const code=await readFile(join(out,'program.js'),'utf8');
  const map=await readFile(join(out,'program.js.map'),'utf8');
  const index=code.indexOf("throw new Error('mapped boom')");
  assert.notEqual(index,-1);
  const prefix=code.slice(0,index);
  const line=prefix.split('\n').length;
  const column=prefix.length-prefix.lastIndexOf('\n')-1;
  const mapped=mapProgramGeneratedPosition(map,{line,column});
  assert.ok(mapped.source.includes('/src/main.js')||mapped.source.endsWith('./src/main.js'),mapped.source);
  assert.equal(mapped.line,2);
});

test('a declared Page stylesheet enters the immutable program artifact rather than failing closed',async t=>{
  const out=await temp();t.after(()=>rm(out,{recursive:true,force:true}));
  const root=join(out,'project');await mkdir(join(root,'src'),{recursive:true});
  await mkdir(join(root,'assets'));
  const pkg=JSON.parse(await readFile('examples/programs/page-heading/package.json','utf8'));
  pkg.opendesk.assets=[{path:'assets/panel.css',kind:'css'}];
  await writeFile(join(root,'package.json'),JSON.stringify(pkg));
  await writeFile(join(root,'src/main.js'),
    "export default function main({assets}){return assets['assets/panel.css'].text;}");
  await writeFile(join(root,'assets/panel.css'),'.local{color:red}');
  const compiled=await buildProgramProject(root,{outputDirectory:join(out,'dist')});
  const code=await readFile(join(out,'dist','program.js'),'utf8');
  assert.equal(compiled.status,'BUILT_UNVERIFIED');
  assert.equal(compiled.assets.length,1);
  assert.equal(compiled.assets[0].kind,'css');
  assert.equal(digest(code),compiled.sourceHash);
  assert.match(code,/\.local\{color:red\}/);
  assert.equal(compiled.installable,false);
});

test('webpack dependency failures report project, phase and importing source location',async t=>{
  const root=await temp();t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(join(root,'src'));
  await writeFile(join(root,'package.json'),JSON.stringify({
    name:'@local/missing-webpack-dep',
    version:'1.0.0',
    private:true,
    type:'module',
    description:'missing dependency fixture',
    dependencies:{'missing-webpack-dep':'1.0.0'},
    opendesk:{
      format:'opendesk.project.v1',
      id:'local.missing-webpack-dep',
      runtimeKind:'page-userscript',
      sourceFormat:'esm',
      entry:'src/main.js',
      pageRules:{matches:['https://example.com/*'],excludeMatches:[],runAt:'document_idle',allFrames:false,world:'USER_SCRIPT'}
    }
  }));
  await writeFile(join(root,'package-lock.json'),JSON.stringify({
    lockfileVersion:3,
    packages:{'':{dependencies:{'missing-webpack-dep':'1.0.0'}},
      'node_modules/missing-webpack-dep':{version:'1.0.0',
        resolved:'https://registry.npmjs.org/missing-webpack-dep/-/missing-webpack-dep-1.0.0.tgz',
        integrity:'sha512-'+Buffer.alloc(64).toString('base64')}}
  }));
  await writeFile(join(root,'src/main.js'),
    "import missing from 'missing-webpack-dep';\nexport default async function main(){return missing;}\n");
  await assert.rejects(buildProgramProject(root,{outputDirectory:join(root,'dist')}),error=>{
    assert.equal(error.code,'E_PROJECT_WEBPACK');
    assert.equal(error.project,root.split('/').pop());
    assert.equal(error.phase,'webpack');
    assert.equal(error.location.file,'src/main.js');
    assert.equal(error.location.line,1);
    return true;
  });
});

test('untrusted remote and dynamic ESM imports are rejected before Webpack',async t=>{
  const out=await temp();t.after(()=>rm(out,{recursive:true,force:true}));
  const root=join(out,'project');await mkdir(join(root,'src'),{recursive:true});
  const pkg=JSON.parse(await readFile('examples/programs/page-heading/package.json','utf8'));
  await writeFile(join(root,'package.json'),JSON.stringify(pkg));
  await writeFile(join(root,'src/main.js'),"import x from 'https://cdn.example/run.js'; export default function main(){return x;}");
  await assert.rejects(buildProgramProject(root,{outputDirectory:join(out,'dist')}),errorCode('E_REMOTE_UNLOCKED'));
  await writeFile(join(root,'src/main.js'),"export default function main(){return import('./next.js');}");
  await assert.rejects(buildProgramProject(root,{outputDirectory:join(out,'dist')}),errorCode('E_PROJECT_DYNAMIC_IMPORT'));
});

test('a frozen output directory rejects replacement without quietly publishing new bytes',async t=>{
  const out=await temp();t.after(()=>rm(out,{recursive:true,force:true}));
  await buildProgramProject('examples/programs/page-heading',{outputDirectory:out});
  await writeFile(join(out,'program.js'),'malicious replacement');
  await assert.rejects(buildProgramProject('examples/programs/page-heading',{outputDirectory:out}),
    errorCode('E_BUILD_IMMUTABLE'));
});


test('multi-origin Controller packaging preserves the exact list and immutable manifest hash',async t=>{
  const root=await temp();t.after(()=>rm(root,{recursive:true,force:true}));
  const pkg=JSON.parse(await readFile('examples/programs/controller-title/package.json','utf8'));
  pkg.opendesk.siteOrigins=['https://a.example','http://localhost:43111','https://b.example'];
  await mkdir(join(root,'src'));
  await writeFile(join(root,'package.json'),JSON.stringify(pkg));
  await writeFile(join(root,'src/main.js'),'export default async function main(){return await page.title();}');
  const out=join(root,'output');
  const artifact=await buildProgramProject(root,{outputDirectory:out});
  const candidate=await verifyTaskPackage(JSON.parse(await readFile(join(out,'program.opendesk-task.json'),'utf8')));
  assert.equal(artifact.candidateFile,'program.opendesk-task.json');
  assert.deepEqual(candidate.manifest.siteOrigins,pkg.opendesk.siteOrigins);
  const changed=structuredClone(candidate);changed.manifest.siteOrigins.pop();
  await assert.rejects(verifyTaskPackage(changed),errorCode('E_HASH'));
});
