import {SIDEBAR_TOOL_LIMITS} from '../src/ui/sidebar-tools/limits.js';
// Deterministic local packer for standalone Sidebar UI tools.
// React/Vue/Tailwind may be compiled BEFORE packing; no npm or remote code runs in Chrome.
import {readFile,writeFile,mkdir,mkdtemp,rm,realpath,stat,lstat,readdir,rename,unlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,join,extname,basename} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {BUILTIN_CATALOG} from '../src/libs/catalog.js';
import {createHash,randomUUID} from 'node:crypto';
import {validateSidebarToolPackage,SIDEBAR_TOOL_FORMAT,SIDEBAR_TOOL_FORMAT_V2,serializeSidebarToolPackage,
  SIDEBAR_TOOL_SHARED_UI_RUNTIME,SIDEBAR_TOOL_BACKGROUND_KIND,SIDEBAR_TOOL_ABOUT_FIELDS,pickSidebarToolAboutFields}
  from '../src/ui/sidebar-tools/package.js';
import {compileSharedToolCss} from './preview/shared-tool-design.mjs';
import {createToolLocalization} from '../src/ui/sidebar-tools/localization.js';
import {compileToolLocaleCatalog} from '../src/ui/app-localization.js';
import {compareToolVersions} from '../src/ui/sidebar-tools/installation.js';
import {CONTROLLER_SOURCE_LIMIT} from '../src/platform/source-budgets.js';
import {validatePageInstallPackage} from '../src/scripting/user-scripts/page-install-package.js';
const fail=(message)=>{throw new Error('E_TOOL_BUILD: '+message);};
function rel(value) {
  if(typeof value!=='string'||value.length>180||!value||
      !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value) ||
      value.split('/').some(segment=>!segment||segment==='.'||segment==='..'))
    fail('invalid relative path: '+value);
  return value;
}
async function source(root,name,limit=null,asBytes=false) {
  const path=resolve(root,rel(name));
  if(!path.startsWith(root+'/'))fail('source path escaped project');
  let actual;
  try{actual=await realpath(path);}
  catch(error){
    if(error?.code==='ENOENT')fail('required project file missing: '+name);
    throw error; // Keep permission, I/O and malformed-link failures observable.
  }
  if(!actual.startsWith(root+'/'))fail('symlink escaped project');
  const info=await stat(actual);
  if(!info.isFile()||(limit!==null&&info.size>limit))fail('source file exceeds budget: '+name);
  const bytes=await readFile(actual);
  return asBytes?bytes:new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
export function sidebarToolPackageFilename({id,packageFilename}) {
  if(packageFilename===undefined)return id+'.opendesk-tool.json';
  if(typeof packageFilename!=='string'||!/^[a-z0-9][a-z0-9-]{0,62}\.opendesk-tool\.json$/.test(packageFilename))
    fail('invalid packageFilename: expected a .opendesk-tool.json basename');
  return packageFilename;
}
async function readProjectMetadata(root) {
  return JSON.parse(await source(root,'tool.config.json',16384));
}
// Validate the existing build-ready contract at every packing entrance,
// not only the local staging CLI. Optional source digests reject stale JSX.
// Other tools with source-only entries keep their existing build semantics.
export async function checkCompiledToolBuildReady(root,meta){
  const paths=meta.files||{};
  if(![paths.css,paths.js].some(path=>typeof path==='string'&&path.startsWith('dist/')))
    return null;
  const ready=JSON.parse(await source(root,'dist/build-ready.json',20000));
  if(ready?.state!==undefined&&ready.state!=='ready'){
    if(ready.state==='building')throw Object.assign(new Error('E_TOOL_BUILD: UI compilation is in progress'),{code:'E_TOOL_BUILDING'});
    if(ready.state==='error')throw Object.assign(new Error('E_TOOL_BUILD: UI compilation failed: '+String(ready.message||'Build failed').slice(0,500)),{code:'E_TOOL_BUILD_FAILED'});
    fail('compiled UI build receipt state is invalid');
  }
  const names=[paths.css,paths.js,...(paths.controller?[paths.controller]:[])].sort();
  if(ready?.format!=='opendesk.ui-build-ready.v1'||
    typeof ready.buildId!=='string'||!ready.buildId||ready.buildId.length>100||
    !ready.files||typeof ready.files!=='object'||Array.isArray(ready.files)||
    Object.keys(ready.files).sort().join(',')!==names.join(','))
    fail('compiled UI build receipt does not match declared tool resources');
  const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
  for(const name of names){
    const bytes=await source(root,name,null,true),expected=ready.files[name];
    if(!expected||expected.bytes!==bytes.length||expected.sha256!==sha256(bytes))
      fail('compiled UI bytes differ from their build receipt: '+name);
  }
  if(ready.sources!==undefined){
    if(!ready.sources||typeof ready.sources!=='object'||Array.isArray(ready.sources)||
      Object.keys(ready.sources).length<1||Object.keys(ready.sources).length>SIDEBAR_TOOL_LIMITS.buildSourceFiles)
      fail('compiled UI source receipt is invalid');
    for(const [name,expected] of Object.entries(ready.sources)){
      if(name.startsWith('dist/'))fail('compiled UI source cannot be an output: '+name);
      const bytes=await source(root,name,null,true);
      if(!expected||expected.bytes!==bytes.length||expected.sha256!==sha256(bytes))
        fail('compiled UI source changed since the successful build: '+name);
    }
  }else if(meta.uiRuntime===SIDEBAR_TOOL_SHARED_UI_RUNTIME)
    fail('compiled React UI requires a source-bound build receipt');
  return ready;
}
export async function createSidebarToolPackage(projectPath) {
  const root=await realpath(projectPath);
  const meta=await readProjectMetadata(root);
  const v2=meta?.format===SIDEBAR_TOOL_FORMAT_V2;
  await checkCompiledToolBuildReady(root,meta);
  if(meta?.uiRuntime!==undefined&&meta.uiRuntime!==SIDEBAR_TOOL_SHARED_UI_RUNTIME)
    fail('unsupported shared UI runtime');
  if(!meta||typeof meta!=='object'||Array.isArray(meta)||
     Object.keys(meta).some(key=>!(v2
       ?['format','id','version','title','description','packageFilename',...SIDEBAR_TOOL_ABOUT_FIELDS,'capabilities','files','assets','requires','contributes','locales','uiRuntime','backgroundPolicy','initialData','delegatedTasks','controller','pageModule','quickSettings']
       :['id','version','title','description','packageFilename',...SIDEBAR_TOOL_ABOUT_FIELDS,'capabilities','files','assets','locales','uiRuntime','backgroundPolicy','quickSettings']).includes(key))||
     (!v2&&Object.hasOwn(meta,'format'))||
     !meta.files||typeof meta.files!=='object'||Array.isArray(meta.files)||
     Object.keys(meta.files).some(key=>!['html','css','js','dependencies','background','controller'].includes(key))||
     !['html','css','js'].every(key=>Object.hasOwn(meta.files,key))||
     (Object.hasOwn(meta.files,'dependencies')&&!v2))
    
    fail('tool.config.json needs exactly HTML, CSS and JS file paths');
  sidebarToolPackageFilename(meta);
  if(Object.hasOwn(meta.files,'background')&&!v2)
    fail('files.background requires a v2 tool.config.json');
  let pageModule;
  if(meta.pageModule!==undefined||(Array.isArray(meta.capabilities)&&meta.capabilities.includes('page.module'))){
    if(!v2||!Array.isArray(meta.capabilities)||!meta.capabilities.includes('page.module')||
       !meta.pageModule||typeof meta.pageModule!=='object'||Array.isArray(meta.pageModule)||
       Object.keys(meta.pageModule).some(key=>!['revision','siteAccess'].includes(key))||
       (Object.hasOwn(meta.pageModule,'siteAccess')&&meta.pageModule.siteAccess!=='per-document')||
       !Number.isSafeInteger(meta.pageModule.revision)||meta.pageModule.revision<1)
      fail('pageModule requires v2 page.module capability and a fixed positive revision');
    const program=JSON.parse(await source(root,'package.json',65536));
    if(program.opendesk?.id!=='app.'+meta.id||program.version!==meta.version||
       program.opendesk?.runtimeKind!=='page-userscript')
      fail('Page project must bind app.<tool id>, parent version and page-userscript runtime');
    const {buildProgramProject}=await import('./build-program-project.mjs');
    const {buildPageInstallPackage}=await import('./build-page-install-package.mjs');
    const outputDirectory=await mkdtemp(join(tmpdir(),'opendesk-app-page-'));
    try{
      const artifact=await buildProgramProject(root,{outputDirectory,mode:'production'});
      const draft=JSON.parse(await readFile(join(outputDirectory,artifact.draftFile),'utf8'));
      pageModule=await buildPageInstallPackage(draft,{revision:meta.pageModule.revision,title:meta.title,
        siteAccess:meta.pageModule.siteAccess,companionToolId:meta.id});
    }finally{
      await rm(outputDirectory,{recursive:true,force:true});
    }
  }
  let controller;
  if(Object.hasOwn(meta,'controller')||Object.hasOwn(meta.files,'controller')){
    const metadata=meta.controller;
    if(!v2||!metadata||typeof metadata!=='object'||Array.isArray(metadata)||
       Object.keys(metadata).sort().join(',')!=='builtinIdentity,deadlineMs,paramsSchema,permissions,siteOrigins'||
       !Object.hasOwn(meta.files,'controller'))
      fail('controller requires closed v2 metadata and a precompiled files.controller path');
    const sourceUtf8=await source(root,meta.files.controller,CONTROLLER_SOURCE_LIMIT);
    controller={...metadata,sourceUtf8,sourceHash:createHash('sha256').update(sourceUtf8,'utf8').digest('hex')};
  }
  let background;
  if(Object.hasOwn(meta.files,'background')){
    const js=await source(root,meta.files.background);
    background={kind:SIDEBAR_TOOL_BACKGROUND_KIND,js,
      sha256:createHash('sha256').update(js,'utf8').digest('hex')};
  }
  const html=await source(root,meta.files.html);
  let css=await source(root,meta.files.css);
  // Only opted-in tools import the canonical non-privileged component CSS at build time.
  css=await compileSharedToolCss(css);
  let js=await source(root,meta.files.js);
  // Opt-in catalog is compiled from its independent JSON source, never tool JS.
  // Keep the existing marker payload and also expose inert package metadata.
  let localization;
  const marker='__OPENDESK_TOOL_MESSAGES__';
  if(meta.locales!==undefined){
    if(typeof meta.locales!=='string'||!js.includes(marker)||js.split(marker).length!==2)
      fail('locales resource or main.js marker invalid');
    let catalog;
    try{catalog=compileToolLocaleCatalog(JSON.parse(await source(root,meta.locales,96000)));}
    catch(error){fail('invalid/stale locale resource: '+String(error?.message||error));}
    localization=await createToolLocalization(catalog);
    js=js.replace(marker,JSON.stringify(catalog));
  }else if(js.includes(marker))fail('tool locale marker without resources');

  const libraries=meta.files.dependencies||[];
  if(!Array.isArray(libraries)||libraries.length>8||
      new Set(libraries).size!==libraries.length||libraries.includes(meta.files.js))
    fail('fixed dependency paths must be unique, ordered, and limited to eight Classic files');
  const scripts=await Promise.all(libraries.map(async name=>{
    // A single explicit fixed asset alias is resolved through the existing
    // Catalog at build time. The installed sandbox still validates its SHA.
    if(name==='@opendesk-lib/papa-parse'){
      const row=BUILTIN_CATALOG.libraries.papaParse;
      if(row?.origin!=='vendor'||!row.source||!row.sha256||!row.bytes||!row.output)
        fail('Pinned Papa Parse catalog identity unavailable');
      const path=resolve(dirname(fileURLToPath(import.meta.url)),'..',row.source);
      const bytes=await readFile(path);
      const sha256=createHash('sha256').update(bytes).digest('hex');
      if(bytes.byteLength!==row.bytes||sha256!==row.sha256)
        fail('Pinned Papa Parse bytes differ from the catalog');
      const code=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
      return {name:row.output,sha256,code};
    }
    const code=await source(root,name);
    const sha256=createHash('sha256').update(Buffer.from(code,'utf8')).digest('hex');
    return {name,sha256,code};
  }));
  let embeddedHtml=html;
  const assets=meta.assets||[];
  if(!Array.isArray(assets)||assets.length>16||new Set(assets).size!==assets.length)fail('invalid asset list');
  for(const name of assets) {
    const extension=extname(rel(name)).toLowerCase();
    const mime={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'}[extension];
    if(!mime)fail('only PNG/JPEG/WebP assets are supported: '+name);
    const bytes=await source(root,name,null,true);
    const placeholder='{{asset:'+name+'}}';
    const uri='data:'+mime+';base64,'+bytes.toString('base64');
    if(!embeddedHtml.includes(placeholder)&&!css.includes(placeholder))fail('declared asset not referenced: '+name);
    embeddedHtml=embeddedHtml.replaceAll(placeholder,uri);
    css=css.replaceAll(placeholder,uri);
  }
  if(/\{\{asset:/.test(embeddedHtml+css))fail('unresolved local asset reference');
  const pkg=validateSidebarToolPackage({format:v2?SIDEBAR_TOOL_FORMAT_V2:SIDEBAR_TOOL_FORMAT,id:meta.id,version:meta.version,
    title:meta.title,description:meta.description,capabilities:meta.capabilities||[],html:embeddedHtml,css,js,
    ...pickSidebarToolAboutFields(meta),
    ...(localization?{localization}:{}),
    ...(meta.quickSettings!==undefined?{quickSettings:meta.quickSettings}:{}),
    ...(meta.uiRuntime?{uiRuntime:meta.uiRuntime}:{}),
    ...(meta.backgroundPolicy!==undefined?{backgroundPolicy:meta.backgroundPolicy}:{}),
    ...(v2?{requires:meta.requires,contributes:meta.contributes,...(scripts.length?{scripts}:{}),
      ...(background?{background}:{}),
      ...(controller?{controller}:{}),
      ...(pageModule?{pageModule}:{}),
      ...(meta.delegatedTasks!==undefined?{delegatedTasks:meta.delegatedTasks}:{}),
      ...(meta.initialData!==undefined?{initialData:meta.initialData}:{})}:{})});
  return pkg;
}
// The digest must describe the actual portable UTF-8 file, including its
// canonical indentation and final newline, not a different compact encoding.
export function encodeSidebarToolPackage(pkg) {
  return Buffer.from(serializeSidebarToolPackage(pkg));
}
// A single, stable root package is a deliberate release artifact. An ordinary
// build only writes an ignored candidate; never silently overwrite that package.
async function projectPackageDestination(projectPath,id){
  const root=await realpath(projectPath);
  const meta=await readProjectMetadata(root);
  if(meta.id!==id)fail('project ID changed during packaging');
  const filename=sidebarToolPackageFilename(meta);
  const extras=(await readdir(root)).filter(name=>name.endsWith('.opendesk-tool.json')&&name!==filename);
  if(extras.length)fail('multiple installable packages in tool directory: '+extras.join(', '));
  const output=join(root,filename);
  let existing;
  try{existing=await lstat(output);}
  catch(error){if(error?.code!=='ENOENT')throw error;}
  if(existing&&!existing.isFile())fail('project distributable must be a regular file: '+output);
  return {root,output,exists:Boolean(existing)};
}
function packageDigest(bytes){return createHash('sha256').update(bytes).digest('hex');}
export async function checkSidebarToolProjectPackage(projectPath){
  const pkg=await createSidebarToolPackage(projectPath),expected=encodeSidebarToolPackage(pkg);
  const {output,exists}=await projectPackageDestination(projectPath,pkg.id);
  if(!exists)fail('project installable package is missing; promote the tested candidate');
  const actual=await readFile(output);
  if(!actual.equals(expected))
    fail('project installable package differs from current source; test and promote a fresh candidate');
  return Object.freeze({status:'PROJECT_PACKAGE_MATCH',output,id:pkg.id,version:pkg.version,
    bytes:actual.length,sha256:packageDigest(actual),validated:true,installed:false});
}
export async function promoteSidebarToolPackage(projectPath,{from}={}){
  if(typeof from!=='string'||!from)fail('promotion requires --promote-from <tested-candidate>');
  const candidatePath=resolve(from),info=await lstat(candidatePath);
  if(!info.isFile())fail('candidate package must be a regular file');
  const bytes=await readFile(candidatePath);
  const pkg=await createSidebarToolPackage(projectPath),expected=encodeSidebarToolPackage(pkg);
  if(!bytes.equals(expected))
    fail('candidate is stale or not the same canonical package as current source; rebuild and rerun tests');
  const {root,output,exists}=await projectPackageDestination(projectPath,pkg.id);
  const previous=exists?await readFile(output):null;
  if(previous?.equals(bytes))
    return Object.freeze({status:'PROJECT_PACKAGE_MATCH',output,id:pkg.id,version:pkg.version,
      bytes:bytes.length,sha256:packageDigest(bytes),unchanged:true,validated:true,installed:false});
  if(previous){
    let released;
    try{released=validateSidebarToolPackage(JSON.parse(previous.toString('utf8')));}
    catch{fail('previous project package is invalid; preserve it and resolve its release identity before promotion');}
    if(released.id!==pkg.id)fail('previous project package identity differs from current source');
    if(compareToolVersions(pkg.version,released.version)<=0)
      fail('changed release bytes require a newer version than '+released.version+'; bump the version, rebuild and rerun tests');
    if(pkg.pageModule&&released.pageModule&&
       pkg.pageModule.programId===released.pageModule.programId&&pkg.pageModule.revision===released.pageModule.revision){
      const companion={companionToolId:pkg.id};
      const before=await validatePageInstallPackage(released.pageModule,companion),
        after=await validatePageInstallPackage(pkg.pageModule,companion);
      if(before.sourceUtf8!==after.sourceUtf8||before.entryFormat!==after.entryFormat||before.siteAccess!==after.siteAccess||
         JSON.stringify(before.pageRules)!==JSON.stringify(after.pageRules))
        fail('changed Page source, entry, rules or site access require a new revision; rebuild and rerun tests');
    }
  }
  // Check the source again immediately before the atomic replacement. Never
  // clear an existing approved package when source or candidate validation fails.
  const latest=encodeSidebarToolPackage(await createSidebarToolPackage(projectPath));
  if(!latest.equals(bytes))fail('tool sources changed during promotion; discard stale candidate');
  if((await projectPackageDestination(projectPath,pkg.id)).output!==output)
    fail('project package filename changed during promotion');
  const temp=join(root,'.'+pkg.id+'.opendesk-tool-promote-'+randomUUID()+'.tmp');
  try{
    await writeFile(temp,bytes,{flag:'wx',mode:0o644});
    // A replaced regular file stays intact until rename succeeds. Symlinks and
    // directories at the destination are never opened or followed for writing.
    const current=await lstat(output).catch(error=>{
      if(error?.code==='ENOENT')return null;
      throw error;
    });
    if(current&&!current.isFile())fail('project distributable must be a regular file: '+output);
    if(Boolean(current)!==exists||(current&&!(await readFile(output)).equals(previous)))
      fail('project package changed during promotion; preserve the newer release and retry from its source');
    await rename(temp,output);
  }finally{
    await unlink(temp).catch(error=>{if(error?.code!=='ENOENT')throw error;});
  }
  return Object.freeze({status:'PROJECT_PACKAGE_PROMOTED',output,id:pkg.id,version:pkg.version,
    bytes:bytes.length,sha256:packageDigest(bytes),validated:true,installed:false});
}
export async function buildSidebarTool(projectPath,{out}={}){
  const pkg=await createSidebarToolPackage(projectPath),bytes=encodeSidebarToolPackage(pkg);
  const filename=out ? null : sidebarToolPackageFilename(await readProjectMetadata(await realpath(projectPath)));
  const target=resolve(out||join('artifacts','sidebar-tools',pkg.id,pkg.version,filename));
  if(out!==undefined&&target.endsWith('.opendesk-tool.json')){
    // Resolve parent aliases too: a symlinked checkout path must not bypass
    // the explicit promotion gate by spelling the same project differently.
    const targetParent=await realpath(dirname(target)).catch(error=>{
      if(error?.code==='ENOENT')return null;
      throw error;
    });
    if(targetParent===await realpath(projectPath))
      fail('do not write an untested installable JSON into the project directory; use --promote-from');
  }
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target,bytes,{flag:'w'});
  return {output:target,bytes:bytes.length,id:pkg.id,version:pkg.version,
    capabilities:pkg.capabilities,validated:true,installed:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const args=process.argv.slice(2);
  const path=args[0]&&!args[0].startsWith('--')?args.shift():'projects/quick-notes';
  let operation;
  if(args.length===0)operation=()=>buildSidebarTool(path);
  else if(args.length===2&&args[0]==='--out'&&args[1])
    operation=()=>buildSidebarTool(path,{out:args[1]});
  else if(args.length===2&&args[0]==='--promote-from'&&args[1])
    operation=()=>promoteSidebarToolPackage(path,{from:args[1]});
  else if(args.length===1&&args[0]==='--check-project')
    operation=()=>checkSidebarToolProjectPackage(path);
  else throw Error('Usage: build-sidebar-tool.mjs <project> [--out <candidate> | --promote-from <tested-candidate> | --check-project]');
  operation().then(value=>process.stdout.write(JSON.stringify(value,null,2)+'\n'))
    .catch(error=>{process.stderr.write(String(error.message||error)+'\n');process.exitCode=1;});
}
