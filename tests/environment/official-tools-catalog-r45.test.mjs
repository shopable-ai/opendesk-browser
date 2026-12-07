import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,symlink,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {createOfficialToolResources,buildOfficialTools,officialToolInputs,officialToolVersionReport,readOfficialSources}
  from '../../scripts/build-official-tools.mjs';
import {compareBundledToolReleases} from '../../scripts/cws-package.mjs';
import {createSidebarToolPackage,buildSidebarTool,promoteSidebarToolPackage} from '../../scripts/build-sidebar-tool.mjs';
import {validateOfficialSourceCatalog,validateOfficialReleaseCatalog,OFFICIAL_SOURCE_SCHEMA,
  OFFICIAL_SOURCE_REPOSITORY,OFFICIAL_CATALOG_PATH,OFFICIAL_STAY_FOCUS_RELEASE_URL,officialPackagePath,loadOfficialCatalog,loadOfficialTool,
  officialToolStatus,matchesOfficialRelease} from '../../src/sidebar-tools/official-catalog.js';
import {officialFixtures,officialToolFixture,officialFixtureFetch} from '../helpers/official-tools.mjs';
import {validateSidebarToolPackage} from '../../src/ui/sidebar-tools/package.js';
import {officialMarketApps} from '../../src/marketplace/catalog.js';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const id of ['reading-toc','web-markdown-clipper','ai-new-chat-window']){
  test(id+' preinstalls the reviewed package bytes from the official distribution',async()=>{
    const source=await readOfficialSources();
    const row=source.tools.find(item=>item.id===id);
    assert.equal(row.packageFile,id+'.opendesk-tool.json');
    const bytes=await readFile(row.project+'/'+row.packageFile);
    const built=await officialFixtures();
    const release=built.catalog.apps.find(item=>item.toolId===id);
    assert.equal(release.installationPolicy,'preinstalled');
    assert.equal(hash(bytes),release.sha256);
    assert.equal(bytes.length,release.bytes);
    assert.deepEqual(built.resources.get(release.packagePath),bytes);
  });
}
const api={runtime:{getURL:path=>'chrome-extension://abcdefghijklmnopabcdefghijklmnop/'+path}};
const spec=id=>({id,project:'examples/sidebar-tools/'+id,kind:'sidebar-tool',installationPolicy:'optional'});
test('R2.1 migrated official source locations are exact and preserve unmigrated roots',async()=>{
  const current=await readOfficialSources();
  assert.equal(current.tools.find(row=>row.id==='markdown-workbench').project,'projects/markdown-workbench');
  assert.equal(current.tools.find(row=>row.id==='quick-notes').project,'projects/quick-notes');
  assert.equal(current.tools.find(row=>row.id==='bookmark-manager').project,'projects/bookmark-manager');
  assert.equal(current.tools.find(row=>row.id==='knowledge-inbox').project,'projects/knowledge-inbox');
  assert.equal(current.tools.find(row=>row.id==='web-markdown-clipper').project,'projects/web-markdown-clipper');
  assert.equal(current.tools.find(row=>row.id==='reading-toc').project,'projects/reading-toc');
  assert.equal(current.tools.find(row=>row.id==='time-review').project,'projects/time-review');
  assert.equal(current.tools.find(row=>row.id==='prompt-shortcuts').project,'projects/prompt-shortcuts');
  assert.equal(current.tools.find(row=>row.id==='adblock').project,'projects/adblock');
  assert.equal(current.tools.find(row=>row.id==='stay-focus').project,'projects/stay-focus');
  assert.equal(current.tools.find(row=>row.id==='ai-knowledge-answers').project,'projects/ai-knowledge-answers');
  assert.equal(current.tools.find(row=>row.id==='cookie-editor').project,'projects/cookie-editor');
  assert.equal(current.tools.find(row=>row.id==='webflow').project,'projects/webflow');
  for(const [id,project] of [
    ['webflow','examples/sidebar-tools/webflow'],
    ['cookie-editor','examples/sidebar-tools/cookie-editor'],
    ['ai-knowledge-answers','examples/sidebar-tools/ai-knowledge-answers'],
    ['ai-knowledge-answers','projects/ai-knowledge-answers/../ai-knowledge-answers'],
    ['bookmark-manager','examples/sidebar-tools/bookmark-manager'],
    ['knowledge-inbox','examples/sidebar-tools/knowledge-inbox'],
    ['web-markdown-clipper','examples/sidebar-tools/web-markdown-clipper'],
    ['reading-toc','examples/sidebar-tools/reading-toc'],
    ['time-review','examples/sidebar-tools/time-review'],
    ['prompt-shortcuts','examples/sidebar-tools/prompt-shortcuts'],
    ['adblock','examples/sidebar-tools/adblock'],
    ['stay-focus','examples/sidebar-tools/stay-focus'],
    ['ai-send-queue','examples/sidebar-tools/ai-send-queue'],
    ['ai-vip-share','examples/sidebar-tools/ai-vip-share'],
    ['markdown-workbench','examples/sidebar-tools/markdown-workbench'],
    ['markdown-workbench','projects/markdown-workbench/extra'],
    ['markdown-workbench','projects/../markdown-workbench']
  ]){
    const unsafe=structuredClone(current);
    unsafe.tools.find(row=>row.id===id).project=project;
    assert.throws(()=>validateOfficialSourceCatalog(unsafe),/源码路径/);
  }
});
async function fixture(t){
  const root=await mkdtemp(join(tmpdir(),'opendesk-official-r45-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const catalog={schema:OFFICIAL_SOURCE_SCHEMA,sourceRepository:OFFICIAL_SOURCE_REPOSITORY,
    tools:[spec('first-tool'),spec('second-tool')]};
  const config=id=>({id,version:'1.0.0',title:'示例 '+id,description:'离线目录边界',capabilities:['storage.local'],
    files:{html:'src/index.html',css:'src/style.css',js:'src/main.js'},assets:[]});
  const write=async(path,value)=>{await mkdir(dirname(join(root,path)),{recursive:true});await writeFile(join(root,path),value);};
  const save=async()=>write(OFFICIAL_CATALOG_PATH,JSON.stringify(catalog));
  await save();
  for(const row of catalog.tools){
    await write(row.project+'/tool.config.json',JSON.stringify(config(row.id)));
    await write(row.project+'/src/index.html','<main>可选工具</main>');
    await write(row.project+'/src/style.css','main{color:navy}');
    await write(row.project+'/src/main.js','globalThis.__officialToolMustNotRun = true;');
  }
  return {root,catalog,config,write,save};
}
test('release preflight reports an advancing source without replacing the promoted bytes',async t=>{
  const {root,catalog,config,write}=await fixture(t);
  const [first,second]=catalog.tools;
  const packageFile=first.project+'/'+first.id+'.opendesk-tool.json';
  const candidate=await buildSidebarTool(join(root,first.project),{out:join(root,'candidate.json')});
  await promoteSidebarToolPackage(join(root,first.project),{from:candidate.output});
  await write(first.project+'/tool.config.json',JSON.stringify({...config(first.id),version:'2.0.0'}));
  const official=await createOfficialToolResources({root});
  const versions=await officialToolVersionReport(official,{root});
  assert.deepEqual(versions,[
    {id:first.id,sourceVersion:'2.0.0',bundledVersion:'1.0.0',input:packageFile,
      sha256:hash(await readFile(join(root,packageFile)))},
    {id:second.id,sourceVersion:'1.0.0',bundledVersion:'1.0.0',input:second.project+'/tool.config.json',
      sha256:official.catalog.apps[1].sha256},
  ]);
});
test('CWS compares bundled tool versions with the previous submission',()=>{
  const tool=(version,sha256='a'.repeat(64))=>({toolId:'first-tool',version,sha256});
  const zip=(...officialTools)=>({officialTools});
  const first=tool('1.0.9'),updated=tool('1.0.10','b'.repeat(64));
  assert.deepEqual(compareBundledToolReleases(zip(first),zip(first)),[]);
  assert.deepEqual(compareBundledToolReleases(zip(updated),zip(first)),[
    {id:first.toolId,previous:first.version,version:updated.version,sha256:updated.sha256},
  ]);
  assert.throws(()=>compareBundledToolReleases(zip(tool(first.version,updated.sha256)),zip(first)),/1.0.9 -> 1.0.9/);
  assert.throws(()=>compareBundledToolReleases(zip(first),zip(updated)),/1.0.10 -> 1.0.9/);
});
test('official candidates disclose only explicit About fields bound to the package',async t=>{
  const {root,catalog,config,write}=await fixture(t);
  const [first]=catalog.tools;
  const about={author:'  Test team  ',homepage:'HTTPS://Example.com/Info',supportUrl:''};
  await write(first.project+'/tool.config.json',JSON.stringify({...config(first.id),...about}));
  const {catalog:releaseCatalog,resources}=await createOfficialToolResources({root});
  const [release,other]=releaseCatalog.apps;
  for(const [key,value] of Object.entries(about)){
    assert.equal(release[key],value);
    assert.equal(Object.hasOwn(other,key),false);
  }
  assert.equal(Object.hasOwn(release,'publisher'),false);
  const fetcher=async url=>new Response(resources.get(new URL(url).pathname.slice(1)));
  const {tool}=await loadOfficialTool(release,{api,fetcher});
  for(const [key,value] of Object.entries(about))assert.equal(tool[key],value);
  const withRow=row=>({...releaseCatalog,apps:[row]});
  assert.throws(()=>validateOfficialReleaseCatalog(withRow({...release,publisher:'OpenDesk'})),{code:'E_OFFICIAL_CATALOG'});
  assert.throws(()=>validateOfficialReleaseCatalog(withRow({...release,homepage:['https://example.com']})),{code:'E_TOOL_LIMIT'});
  await assert.rejects(loadOfficialTool({...release,author:about.author.trim()},{api,fetcher}),{code:'E_PACKAGE_IDENTITY'});
  await assert.rejects(loadOfficialTool({...other,supportUrl:''},{api,fetcher}),{code:'E_PACKAGE_IDENTITY'});
});
test('official catalog retains the approved default and optional install policies',async()=>{
  const source=await readOfficialSources();
  assert.deepEqual(source.tools.map(row=>row.id).sort(),
    ['adblock','ai-knowledge-answers','ai-new-chat-window','ai-send-queue','ai-vip-share','bookmark-manager','cookie-editor','knowledge-inbox','markdown-workbench','prompt-shortcuts','quick-notes','reading-toc','stay-focus','time-review','video-downloader','video-speed-controller','web-markdown-clipper','webflow']);
  const policies=Object.fromEntries(source.tools.map(row=>[row.id,row.installationPolicy]));
  assert.deepEqual(policies,{'ai-send-queue':'preinstalled','ai-new-chat-window':'preinstalled','ai-knowledge-answers':'optional','reading-toc':'preinstalled','web-markdown-clipper':'preinstalled',
    'quick-notes':'preinstalled','markdown-workbench':'optional','knowledge-inbox':'optional','time-review':'optional','stay-focus':'optional','adblock':'optional','cookie-editor':'preinstalled','ai-vip-share':'optional','bookmark-manager':'optional','prompt-shortcuts':'preinstalled','video-speed-controller':'optional','video-downloader':'optional','webflow':'preinstalled'});
  for(const row of source.tools){
    assert(['optional','preinstalled'].includes(row.installationPolicy));
    assert.equal(Object.hasOwn(row,'version'),false);assert.equal(Object.hasOwn(row,'capabilities'),false);
    await assert.rejects(access('src/sidebar-tools/'+row.id+'.opendesk-tool.json'),
      error=>error.code==='ENOENT','runtime sources contain no generated package copies');
    // Canonical promoted packages keep their reviewed identity even without
    // an explicit packageFile override; draft source may advance independently.
    const portable=await readFile(row.project+'/'+row.id+'.opendesk-tool.json','utf8')
      .catch(error=>{if(error.code==='ENOENT'&&row.id!=='cookie-editor')return null;throw error;});
    if(portable!==null&&!row.packageFile){
      const release=(await officialFixtures()).resources.get(officialPackagePath(row.id));
      assert.deepEqual(release,Buffer.from(portable));
    }
  }
  assert(!source.tools.some(row=>/starter/.test(row.id)));
});
test('AI Proxy stays independently installable without Browser offline distribution',async()=>{
  const {catalog,resources,sourceInputs}=await officialFixtures();
  assert.equal(catalog.apps.some(row=>row.toolId==='ai-proxy'),false);
  assert.equal(resources.has(officialPackagePath('ai-proxy')),false);
  assert.equal(JSON.parse(resources.get(OFFICIAL_CATALOG_PATH)).apps.some(row=>row.toolId==='ai-proxy'),false);
  assert.equal(sourceInputs.some(row=>row.path.startsWith('projects/ai-proxy/')),false);
  const tool=validateSidebarToolPackage(JSON.parse(await readFile('projects/ai-proxy/ai-proxy.opendesk-tool.json','utf8')));
  assert.equal(tool.id,'ai-proxy');
  assert(tool.capabilities.includes('browser.proxy.managed'));
});
test('R4.8 only trusted source and exact release policy can authorize preinstalled descriptor',async()=>{
  const source=await readOfficialSources();
  const trusted=validateOfficialSourceCatalog(source);
  assert.equal(trusted.tools.find(row=>row.id==='reading-toc').installationPolicy,'preinstalled');
  const releases=(await officialFixtures()).catalog;
  const validated=validateOfficialReleaseCatalog(releases);
  assert.deepEqual(validated.apps.map(x=>[x.toolId,x.installationPolicy]),
    trusted.tools.map(x=>[x.id,x.installationPolicy]));
  assert.throws(()=>validateOfficialSourceCatalog({...source,sourceRepository:'https://other.example'}));
  assert.throws(()=>validateOfficialReleaseCatalog({...releases,apps:releases.apps.map((row,index)=>
    index===0?{...row,installationPolicy:'automatic'}:row)}));
});
test('managed proxy release metadata uses v2 while unknown capabilities remain denied',async()=>{
  const catalog=structuredClone((await officialFixtures()).catalog);
  const release=catalog.apps.find(row=>row.toolId==='ai-vip-share');
  assert.deepEqual(release.capabilities,['storage.local','network','browser.tabs','browser.proxy.managed',
    'browser.cookies.write','browser.cookies.read','currentPage.read']);
  assert.deepEqual(validateOfficialReleaseCatalog(catalog),catalog);
  release.capabilities.push('browser.proxy.unapproved');
  assert.throws(()=>validateOfficialReleaseCatalog(catalog),error=>error.code==='E_TOOL_CAPABILITY_UNSUPPORTED');
});
test('R4.8 first-install intent uses fixed classic WXT resource without bundling the installer into SW',async()=>{
  const sw=await readFile('src/sw.js','utf8');
  const intent=await readFile('src/sidebar-tools/preinstall-intent.js','utf8');
  const entry=await readFile('src/entrypoints/preinstall-intent.js','utf8');
  const host=await readFile('src/ui/sidebar-tools.js','utf8');
  const contract=await import('../../scripts/build-contract.mjs');
  assert(sw.includes("importScripts('sidebar-tools/preinstall-intent.js')"));
  assert(!sw.includes("from './sidebar-tools/preinstall-intent.js'"));
  assert(!sw.includes('default-preinstall.js'));
  assert(!intent.includes('installation.js')&&!intent.includes('official-catalog.js'));
  assert(entry.includes("registerDefaultPreinstall({...options,reason:details.reason})"));
  assert(entry.includes('resumeDefaultPreinstall(options)'),
    'fixed first-party worker script installs immediately and can recover on restart');
  assert.doesNotMatch(entry,/\bon(?:Message|Connect)(?:External)?\b/,
    'the fixed preinstall script exposes no install or repair path to page/tool messages');
  assert(host.includes("from '../sidebar-tools/default-preinstall.js'"));
  assert.equal(contract.PACKAGE_ENTRIES['sidebar-tools/preinstall-intent'],'./src/entrypoints/preinstall-intent.js');
  assert.equal(contract.FIXED_OUTPUTS['preinstall-intent'],'sidebar-tools/preinstall-intent.js');
  // Preserve environment health separately from the SW's fixed 320 KiB budget.
  const healthHost=await readFile('src/entrypoints/health-host.js','utf8');
  assert(sw.includes("importScripts('agents/health-host.js')"));
  assert(!sw.includes('createHealthProbe'));
  assert(healthHost.includes('createHealthProbe(api)'));
  assert(healthHost.includes("if(message?.protocol!==PROTOCOL)return false"));
  assert.equal(contract.PACKAGE_ENTRIES['agents/health-host'],'./src/entrypoints/health-host.js');
  assert.equal(contract.FIXED_OUTPUTS['health-host'],'agents/health-host.js');
});
test('R4.5 exact bytes, versions and capabilities are reproducible from the existing packer',async t=>{
  const a=await officialFixtures(),b=await createOfficialToolResources();
  const source=await readOfficialSources();
  const out=await mkdtemp(join(tmpdir(),'r45-packer-'));t.after(()=>rm(out,{recursive:true,force:true}));
  assert.deepEqual([...a.resources.keys()],[...b.resources.keys()]);
  for(const release of a.catalog.apps){
    const bytes=a.resources.get(release.packagePath);
    assert.deepEqual(bytes,b.resources.get(release.packagePath));
    assert.equal(bytes.length,release.bytes);assert.equal(hash(bytes),release.sha256);
    const row=source.tools.find(row=>row.id===release.toolId);
    const promoted=row.packageFile||(b.sourceInputs.some(input=>
      input.path===row.project+'/'+row.id+'.opendesk-tool.json')?row.id+'.opendesk-tool.json':null);
    const config=JSON.parse(await readFile(row.project+'/'+(promoted||'tool.config.json'),'utf8'));
    assert.equal(release.version,config.version);assert.deepEqual(release.capabilities,config.capabilities);
    if(promoted){
      assert.deepEqual(await readFile(row.project+'/'+promoted),bytes,
        'promoted import and official distribution share exact bytes');
    }else{
      const report=await buildSidebarTool(row.project,{out:join(out,release.toolId+'.json')});
      assert.equal(report.bytes,bytes.length);
      assert.deepEqual(await readFile(report.output),bytes,'individual import and official distribution share exact bytes');
    }
  }
  assert.deepEqual(a.resources.get(OFFICIAL_CATALOG_PATH),b.resources.get(OFFICIAL_CATALOG_PATH));
});
test('Cookie Editor keeps promoted release identity when development CSS or config changes',async t=>{
  const row=(await readOfficialSources()).tools.find(row=>row.id==='cookie-editor');
  assert.equal(row.packageFile,'cookie-editor.opendesk-tool.json');
  const bytes=await readFile(row.project+'/'+row.packageFile);
  const f=await fixture(t);
  f.catalog.tools=[row];await f.save();
  await f.write(row.project+'/'+row.packageFile,bytes);
  const first=await createOfficialToolResources({root:f.root});
  assert.deepEqual(first.resources.get(officialPackagePath(row.id)),bytes);
  assert.equal(first.catalog.apps[0].sha256,hash(bytes));
  assert.deepEqual(first.sourceInputs.map(input=>input.path).sort(),
    [OFFICIAL_CATALOG_PATH,row.project+'/'+row.packageFile].sort());
  await f.write(row.project+'/dist/tool.css','/* rebuilt development CSS */');
  await f.write(row.project+'/tool.config.json','{"version":"999.0.0"}');
  const next=await createOfficialToolResources({root:f.root});
  assert.deepEqual(next.catalog,first.catalog);
  assert.deepEqual(next.resources.get(officialPackagePath(row.id)),bytes);
  assert.deepEqual(next.sourceInputs,first.sourceInputs);
  await rm(join(f.root,row.project,row.packageFile));
  await symlink(join(f.root,'examples/sidebar-tools/first-tool/src/main.js'),
    join(f.root,row.project,row.packageFile));
  await assert.rejects(createOfficialToolResources({root:f.root}),/symlink/);
});
test('R4.5 adding a source catalog entry supplies release and marketplace without new UI mappings',async t=>{
  const f=await fixture(t),result=await createOfficialToolResources({root:f.root});
  const apps=officialMarketApps(result.catalog);
  assert.deepEqual(apps.map(row=>row.id),['opendesk/first-tool','opendesk/second-tool']);
  assert.equal(apps[0].version,'1.0.0');assert.equal(apps[0].title,'示例 first-tool');
  assert.equal(globalThis.__officialToolMustNotRun,undefined,'building/reading never executes tool JS');
});
async function promoteFixture(root,project){
  const candidate=join(root,'candidate.json');
  await buildSidebarTool(join(root,project),{out:candidate});
  await promoteSidebarToolPackage(join(root,project),{from:candidate});
}
test('promoted canonical packages isolate official releases from unfinished compiled source',async t=>{
  const f=await fixture(t);
  for(const row of f.catalog.tools){
    await promoteFixture(f.root,row.project);
    const config=f.config(row.id);
    config.version='999.0.0';config.capabilities=['network'];config.files.js='dist/tool.js';
    await f.write(row.project+'/tool.config.json',JSON.stringify(config));
    await assert.rejects(createSidebarToolPackage(join(f.root,row.project)),/build-ready/);
  }
  const result=await createOfficialToolResources({root:f.root});
  assert.deepEqual(result.sourceInputs.map(row=>row.path).sort(),[OFFICIAL_CATALOG_PATH,
    ...f.catalog.tools.map(row=>row.project+'/'+row.id+'.opendesk-tool.json')].sort());
  for(const release of result.catalog.apps){
    const row=f.catalog.tools.find(row=>row.id===release.toolId);
    const bytes=await readFile(join(f.root,row.project,row.id+'.opendesk-tool.json'));
    assert.equal(release.version,'1.0.0');assert.deepEqual(release.capabilities,['storage.local']);
    assert.deepEqual(result.resources.get(release.packagePath),bytes);
    assert.equal(release.bytes,bytes.length);assert.equal(release.sha256,hash(bytes));
  }
});
test('invalid promoted package never falls back to source or replaces last valid release',async t=>{
  const f=await fixture(t),row=f.catalog.tools[0],out=join(f.root,'output');
  const path=row.project+'/'+row.id+'.opendesk-tool.json';
  await promoteFixture(f.root,row.project);
  const good=await readFile(join(f.root,path));
  const previous=await buildOfficialTools(out,{root:f.root});
  const wrongId={...JSON.parse(good),id:'other-tool'};
  const unknown={...JSON.parse(good),capabilities:['browser.unapproved']};
  for(const bytes of [Buffer.from('{broken'),Buffer.from(JSON.stringify(wrongId)),Buffer.from(JSON.stringify(unknown)),
    Buffer.from(JSON.stringify(JSON.parse(good)))]){
    await f.write(path,bytes);
    await assert.rejects(buildOfficialTools(out,{root:f.root}));
    for(const [name,expected] of previous.resources)
      assert.deepEqual(await readFile(join(out,name)),expected);
  }
  row.packageFile=row.id+'.opendesk-tool.json';await f.save();
  await rm(join(f.root,path));
  await assert.rejects(buildOfficialTools(out,{root:f.root}),{code:'ENOENT'});
  for(const [name,expected] of previous.resources)
    assert.deepEqual(await readFile(join(out,name)),expected);
  await symlink(join(f.root,row.project,'src/main.js'),join(f.root,path));
  await assert.rejects(buildOfficialTools(out,{root:f.root}),/regular file|symlink/);
});
test('R4.5 source change updates only its release bytes and catalog, with declared input identity',async t=>{
  const f=await fixture(t),a=await createOfficialToolResources({root:f.root});
  await f.write('examples/sidebar-tools/first-tool/src/main.js','void "新内容";');
  const b=await createOfficialToolResources({root:f.root});
  const changed=[...a.resources].filter(([path,bytes])=>!bytes.equals(b.resources.get(path))).map(([path])=>path);
  assert.deepEqual(changed,[officialPackagePath('first-tool'),OFFICIAL_CATALOG_PATH]);
  const inputs=await officialToolInputs(f.root);
  for(const path of [OFFICIAL_CATALOG_PATH,'examples/sidebar-tools/first-tool/tool.config.json',
    'examples/sidebar-tools/first-tool/src/main.js'])assert(inputs.includes(path));
  assert.notEqual(a.sourceInputs.find(row=>row.path.endsWith('first-tool/src/main.js')).sha256,
    b.sourceInputs.find(row=>row.path.endsWith('first-tool/src/main.js')).sha256);
});
test('R4.5 catalog rejects automatic install, duplicate identity, arbitrary paths and foreign sources',async()=>{
  const base=await readOfficialSources();
  for(const patch of [
    {...base,sourceRepository:'https://untrusted.example/repo'},
    {...base,installed:[]}, {...base,tools:[]}, {...base,tools:[base.tools[0],base.tools[0]]},
    ...['automatic','default','enabled'].map(installationPolicy=>({...base,tools:[{...base.tools[0],installationPolicy}]})),
    ...['../escape','/tmp/source','https://example.com/source','examples/sidebar-tools/../reading-toc',
      'examples\\sidebar-tools\\reading-toc','examples/sidebar-tools/%2e%2e/reading-toc'].map(project=>({...base,tools:[{...base.tools[0],project}]})),
    {...base,tools:[{...base.tools[0],version:'2.0.0'}]}
  ])assert.throws(()=>validateOfficialSourceCatalog(patch));
});
test('R4.5 package config identity mismatch, missing source and invalid JavaScript fail before publication',async t=>{
  const f=await fixture(t),out=join(f.root,'output');
  await buildOfficialTools(out,{root:f.root});
  const before=await readFile(join(out,OFFICIAL_CATALOG_PATH));
  const project=f.catalog.tools[0].project;
  await f.write(project+'/src/main.js','const = broken;');
  await assert.rejects(buildOfficialTools(out,{root:f.root}),/syntax error/);
  assert.deepEqual(await readFile(join(out,OFFICIAL_CATALOG_PATH)),before);
  await f.write(project+'/src/main.js','void 0;');
  await f.write(project+'/tool.config.json',JSON.stringify({...f.config('first-tool'),id:'other-tool'}));
  await assert.rejects(buildOfficialTools(out,{root:f.root}),/ID does not match/);
  await f.write(project+'/tool.config.json',JSON.stringify(f.config('first-tool')));
  await rm(join(f.root,project,'src/index.html'));
  await assert.rejects(buildOfficialTools(out,{root:f.root}));
  assert.deepEqual(await readFile(join(out,OFFICIAL_CATALOG_PATH)),before);
});
test('R4.5 official source and output symlinks cannot escape or write outside the selected root',async t=>{
  const f=await fixture(t),outside=await mkdtemp(join(tmpdir(),'r45-outside-'));
  t.after(()=>rm(outside,{recursive:true,force:true}));
  const file=join(f.root,f.catalog.tools[0].project,'src/main.js');
  await writeFile(join(outside,'external.js'),'void 0;');await rm(file);await symlink(join(outside,'external.js'),file);
  await assert.rejects(createOfficialToolResources({root:f.root}),/symlink escaped/);
  await rm(file);await writeFile(file,'void 0;');
  const out=join(f.root,'output');await mkdir(out);await symlink(outside,join(out,'official-tools'));
  await assert.rejects(buildOfficialTools(out,{root:f.root}),/symlink/);
  await assert.rejects(access(join(outside,'first-tool')));
  const insideLink=join(f.root,f.catalog.tools[0].project,'src/link.js');
  await symlink(file,insideLink);
  await f.write(f.catalog.tools[0].project+'/tool.config.json',JSON.stringify({...f.config('first-tool'),
    files:{...f.config('first-tool').files,js:'src/link.js'}}));
  await assert.rejects(createOfficialToolResources({root:f.root}),/symlink/);
});
test('R4.5 source project and catalog symlinks, oversized catalog and unresolved assets are rejected',async t=>{
  const f=await fixture(t),project=f.catalog.tools[0].project;
  await f.write(project+'/src/index.html','<img src="missing.png">');
  await assert.rejects(createOfficialToolResources({root:f.root}),/must be embedded/);
  await f.write(project+'/src/index.html','<img src=missing.png>');
  await assert.rejects(createOfficialToolResources({root:f.root}),/must be embedded/);
  await f.write(project+'/src/index.html','<main>restored</main>');
  await f.write(OFFICIAL_CATALOG_PATH,' '.repeat(32769));
  await assert.rejects(readOfficialSources(f.root),/bounded/);
  await f.save();
  await f.write('source-copy.json',JSON.stringify(f.catalog));
  await rm(join(f.root,OFFICIAL_CATALOG_PATH));await symlink(join(f.root,'source-copy.json'),join(f.root,OFFICIAL_CATALOG_PATH));
  await assert.rejects(readOfficialSources(f.root),/trusted source/);
});
test('R4.5 removing an optional candidate removes only previously generated resource files',async t=>{
  const f=await fixture(t),out=join(f.root,'output');await buildOfficialTools(out,{root:f.root});
  const keep=join(out,'unrelated-evidence.txt');await writeFile(keep,'keep');
  f.catalog.tools.pop();await f.save();
  await buildOfficialTools(out,{root:f.root});
  await assert.rejects(access(join(out,officialPackagePath('second-tool'))));
  assert.equal(await readFile(keep,'utf8'),'keep');
  assert.equal(JSON.parse(await readFile(join(out,OFFICIAL_CATALOG_PATH),'utf8')).apps.length,1);
});
test('R4.5 runtime fetches only extension-owned bytes; catalog alone has no install or execution effects',async()=>{
  const calls=[],fetcher=async(url,options)=>{calls.push({url,options});return officialFixtureFetch(url);};
  const catalog=await loadOfficialCatalog({api,fetcher});
  assert.equal(calls.length,2);assert(calls[0].url.endsWith('/'+OFFICIAL_CATALOG_PATH));
  assert.equal(calls[1].url,OFFICIAL_STAY_FOCUS_RELEASE_URL);
  assert.equal(calls[1].options.redirect,'error');
  assert.equal(calls[0].options.redirect,'error');assert.equal(globalThis.__officialToolMustNotRun,undefined);
  for(const row of catalog.apps){
    const {tool}=await loadOfficialTool(row,{api,fetcher});assert.equal(tool.id,row.toolId);
    assert.equal(await matchesOfficialRelease(row,tool),true);
    const reversed=Object.fromEntries(Object.entries(tool).reverse());
    assert.equal(await matchesOfficialRelease(row,reversed),true,'Chrome key ordering does not erase official identity');
    assert.equal(await matchesOfficialRelease(row,{...tool,js:tool.js+'\nvoid 1;'}),false);
  }
  assert.equal(calls.length,2+catalog.apps.length);
  await assert.rejects(loadOfficialCatalog({api:{runtime:{getURL:()=> 'https://example.com/catalog'}},fetcher}),e=>e.code==='E_PACKAGE_SOURCE');
});
test('large official packages retain fixed release length and digest checks',async()=>{
  const {catalog,resources}=await officialFixtures(),original=catalog.apps[0];
  const tool={...JSON.parse(resources.get(original.packagePath)),js:'/*'+'界'.repeat(750000)+'*/'};
  const bytes=Buffer.from(JSON.stringify(tool)),release={...original,bytes:bytes.length,sha256:hash(bytes)};
  assert.ok(bytes.length>2*1024*1024);
  assert.deepEqual((await loadOfficialTool(release,{api,fetcher:async()=>new Response(bytes)})).tool,tool);
  await assert.rejects(loadOfficialTool(release,{api,fetcher:async()=>new Response(Buffer.concat([bytes,Buffer.from(' ')]))}));
});
test('R4.5 corrupt, missing, redirected and over-limit resources cannot be reviewed as official',async()=>{
  const {catalog,resources}=await officialFixtures(),release=catalog.apps[0],bytes=resources.get(release.packagePath);
  for(const fetcher of [
    async()=>new Response('missing',{status:404}),
    async()=>new Response(Buffer.concat([bytes,Buffer.from(' ')])),
    async()=>new Response('x'.repeat(bytes.length+1)),
    async()=>({ok:true,url:'https://untrusted.example/package',arrayBuffer:async()=>bytes}),
    async()=>new Response(bytes,{headers:{'content-length':String(bytes.length+1)}})
  ])await assert.rejects(loadOfficialTool(release,{api,fetcher}));
  await assert.rejects(loadOfficialTool({...release,sha256:'a'.repeat(64)},{api,fetcher:officialFixtureFetch}),e=>e.code==='E_PACKAGE_INTEGRITY');
  await assert.rejects(loadOfficialTool({...release,version:'99.0.0'},{api,fetcher:officialFixtureFetch}),e=>e.code==='E_PACKAGE_IDENTITY');
  await assert.rejects(loadOfficialTool({...release,capabilities:[]},{api,fetcher:officialFixtureFetch}),e=>e.code==='E_PACKAGE_IDENTITY');
  const invalid=Buffer.from([0xff,0xfe]);
  await assert.rejects(loadOfficialTool({...release,bytes:2,sha256:hash(invalid)},
    {api,fetcher:async()=>new Response(invalid)}),e=>e.code==='E_PACKAGE_SCHEMA');
});
test('R4.5 generated catalog rejects forged paths, duplicate releases, persisted user state and policies',async()=>{
  const {catalog}=await officialFixtures(),first=catalog.apps[0];
  for(const app of [{...first,packagePath:'../sw.js'}, {...first,packagePath:'https://example.com/tool.json'},
    {...first,installationPolicy:'default'}, {...first,kind:'page-program'}, {...first,sha256:'bad'},
    {...first,bytes:Number.MAX_SAFE_INTEGER+1}, {...first,sites:['https://example.com']}])
    assert.throws(()=>validateOfficialReleaseCatalog({...catalog,apps:[app]}));
  assert.throws(()=>validateOfficialReleaseCatalog({...catalog,apps:[first,first]}));
  assert.throws(()=>validateOfficialReleaseCatalog({...catalog,installed:[]}));
});
test('R4.5 all official tools derive availability, update and installed states from the same versions',async()=>{
  const {catalog}=await officialFixtures();
  for(const release of catalog.apps){
    const {tool:pkg}=await loadOfficialTool(release,{api,fetcher:officialFixtureFetch});
    assert.equal(officialToolStatus(release,[]),'available');
    assert.equal(officialToolStatus(release,[{...pkg,version:'0.0.0'}]),'update');
    assert.equal(officialToolStatus(release,[pkg]),'installed');
    assert.equal(officialToolStatus(release,[{...pkg,version:'999.0.0'}]),'newer');
  }
});

// 1.1.0 was already installable before the real Chrome dirty-state correction.
// The fixed package must be an explicit upgrade, never a same-version mutation.
test('R4.5 knowledge lifecycle correction is an upgrade from the shipped 1.1.0',async()=>{
  const {catalog}=await officialFixtures(),release=catalog.apps.find(row=>row.toolId==='knowledge-inbox');
  const current=await officialToolFixture('knowledge-inbox');
  assert.equal(officialToolStatus(release,[{...current,version:'1.1.0'}]),'update');
});

test('R2.4 official build fingerprints ordered v2 Classic dependencies',async t=>{
  const f=await fixture(t),row=f.catalog.tools[0];
  const config={...f.config(row.id),format:'opendesk.sidebar-tool.v2',requires:{browserSdk:'1.0.0'},
    contributes:{contextMenus:[]}};
  config.files.dependencies=['src/model.js','src/service.js'];
  await f.write(row.project+'/tool.config.json',JSON.stringify(config));
  await f.write(row.project+'/src/model.js','globalThis.OrderedModel = 1;');
  await f.write(row.project+'/src/service.js','globalThis.OrderedService = OrderedModel;');
  const inputs=await officialToolInputs(f.root);
  for(const path of config.files.dependencies)assert(inputs.includes(row.project+'/'+path));
  const first=await createOfficialToolResources({root:f.root});
  const bytes=first.resources.get(officialPackagePath(row.id));
  const tool=JSON.parse(bytes.toString());
  assert.deepEqual(tool.scripts.map(row=>row.name),config.files.dependencies);
  const context={};
  for(const script of tool.scripts)runInNewContext(script.code,context);
  runInNewContext(tool.js,context);
  assert.equal(context.OrderedService,1);
  await f.write(row.project+'/src/model.js','globalThis.OrderedModel = 2;');
  const second=await createOfficialToolResources({root:f.root});
  assert.notEqual(hash(bytes),hash(second.resources.get(officialPackagePath(row.id))));
  config.files.dependencies=['../outside.js'];
  await f.write(row.project+'/tool.config.json',JSON.stringify(config));
  await assert.rejects(officialToolInputs(f.root),/invalid project-relative/);
});
