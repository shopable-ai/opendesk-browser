import {CONTROLLER_SOURCE_LIMIT,CONTROLLER_AUTHORING_LIMIT,PAGE_PROJECT_AUTHORING_LIMIT} from '../src/platform/source-budgets.js';
// Offline authoring check only. This does NOT bundle, install, grant
// permissions, or run program source.
import {readFile,realpath,stat} from 'node:fs/promises';
import {resolve,dirname,basename,relative,sep,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {parse} from 'acorn';
import {transformSync} from 'esbuild';
import {validatePageProgramRules} from '../src/scripting/user-scripts/page-program-contract.js';
import {parseUserScriptDependencies} from '../src/scripting/user-scripts/dependency-metadata.js';
import {checkParamsSchema} from '../src/platform/tasks/contract.js';
import {compileTaskSourceParams} from './compile-task-param-items.mjs';
import {validControllerProjectOrigins} from '../src/platform/local-project-site-scope.js';
import {buildAssetRecords,ASSET_LIMITS} from './program-assets.mjs';
import {remoteURL} from './remote-esm-modules.mjs';
import {validateRemoteImports} from '../src/scripting/user-scripts/remote-esm-contract.js';
import {inspectDefaultProgramEntry} from './program-entry.mjs';
import {PAGE_FRAMEWORK_IMPORTS} from '../src/libs/page-frameworks/contract.js';
import {pageOptionalLibraryId,PAGE_OPTIONAL_LIBRARY_LIMIT} from '../src/scripting/user-scripts/execution-source.js';
import {BUILTIN_RUNTIME_CATALOG} from '../src/libs/runtime-contract.js';
import {transformVueSFC} from '../src/libs/page-frameworks/vue-sfc-transform.js';
import {PAGE_FRAME_RESOURCE_ID,PAGE_FRAME_RESOURCES_LIMITS} from '../src/scripting/user-scripts/page-frame-resources.js';
import {normalizePageTaskDelegations} from '../src/scripting/user-scripts/page-task-contract.js';

const FORMAT='opendesk.project.v1';
const IDENTIFIER=/^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/;
const SEMVER=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value)&&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));

export function projectError(code,message,details={}){
  const error=Object.assign(new Error(message),{code});
  if(details.project)error.project=details.project;
  if(details.phase)error.phase=details.phase;
  if(details.location)error.location=details.location;
  if(details.importChain)error.importChain=details.importChain;
  return error;
}

const fail=(code,message,details)=>{throw projectError(code,message,details);};
const ensure=(ok,code,message,details)=>{if(!ok)fail(code,message,details);};

function unique(values){return new Set(values).size===values.length;}
function inside(root,file){return file===root||file.startsWith(root+sep);}
function context(project,phase,location){return {project,phase,location};}

function declaredPath(value,details){
  ensure(typeof value==='string'&&value.length>0&&value.length<=240&&
    !value.includes('\\')&&!value.includes('\0')&&
    !value.split('/').some(part=>part===''||part==='.'||part==='..')&&
    /^[A-Za-z0-9@][A-Za-z0-9@._/-]*$/.test(value)&&
    !value.split('/').some(part=>part==='node_modules'||part==='.git'),
    'E_PROJECT_PATH','Project file paths must be bounded relative paths',details);
  return value;
}

async function checkedFile(root,path,limit=256*1024,details={}){
  const target=resolve(root,path);
  ensure(inside(root,target),'E_PROJECT_PATH','File cannot escape project root',
    {...details,location:path});
  const actual=await realpath(target).catch(()=>
    fail('E_PROJECT_FILE','Project file not found: '+path,{...details,location:path}));
  ensure(inside(root,actual),'E_PROJECT_SYMLINK','Symlinks outside the project are not allowed',
    {...details,location:path});
  const info=await stat(actual);
  ensure(info.isFile()&&info.size>0&&info.size<=limit,'E_PROJECT_LIMIT',
    'Project file size or type is unsupported: '+path,{...details,location:path});
  return readFile(actual);
}

function decode(bytes,details,preserveBOM=false){
  try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:preserveBOM}).decode(bytes);}
  catch{fail('E_PROJECT_ENCODING','Project source must be valid UTF-8',details);}
}

function metadata(pkg,projectLabel){
  const details=context(projectLabel,'metadata','package.json');
  ensure(plain(pkg),'E_PROJECT_META','package.json must be a JSON object',details);
  ensure(typeof pkg.name==='string'&&/^[a-z0-9@][a-z0-9@/._-]{0,127}$/.test(pkg.name)&&
    SEMVER.test(pkg.version)&&pkg.type==='module'&&pkg.private===true&&
    typeof pkg.description==='string'&&pkg.description.trim().length>0,
    'E_PROJECT_META','package.json requires name/version, type:module, private:true and description',
    details);

  const p=pkg.opendesk;
  ensure(plain(p)&&p.format===FORMAT&&IDENTIFIER.test(p.id)&&
    ['page-userscript','controller'].includes(p.runtimeKind)&&p.sourceFormat==='esm',
    'E_PROJECT_FORMAT','OpenDesk project metadata must declare id, runtime kind and ESM source',
    details);

  const shared=['format','id','runtimeKind','sourceFormat','entry','assets'];
  const allowed=p.runtimeKind==='page-userscript'
    ?[...shared,'pageRules','framework','libraries','entryMode','remoteDependencies','pageFrames','delegatedTasks']
    :[...shared,'siteOrigins','permissions','paramsSchema','libraries','deadlineMs'];
  ensure(Object.keys(p).every(k=>allowed.includes(k))&&
    allowed.filter(k=>k!=='assets'&&k!=='framework'&&k!=='entryMode'&&k!=='remoteDependencies'&&k!=='libraries'&&k!=='pageFrames'&&k!=='deadlineMs'&&k!=='delegatedTasks'&&k!=='paramsSchema').every(k=>Object.hasOwn(p,k)),
    'E_PROJECT_SCHEMA','Project fields do not match the declared runtime kind',details);

  declaredPath(p.entry,{...details,location:'package.json#opendesk.entry'});
  ensure(['.js','.mjs'].includes(extname(p.entry))||
    p.runtimeKind==='page-userscript'&&p.entryMode==='component'&&
    p.framework==='react'&&extname(p.entry)==='.jsx'||
    p.runtimeKind==='page-userscript'&&p.entryMode==='component'&&
    p.framework==='vue'&&extname(p.entry)==='.vue','E_PROJECT_ENTRY',
    'Entry must be an explicit JavaScript module or React component .jsx',{...details,location:p.entry});

  if(p.runtimeKind==='page-userscript'){
    validatePageProgramRules(p.pageRules);
    if(p.delegatedTasks!==undefined)normalizePageTaskDelegations(p.delegatedTasks);
    if(p.pageFrames!==undefined){
      const frameDetails={...details,location:'package.json#opendesk.pageFrames'};
      ensure(Array.isArray(p.pageFrames)&&p.pageFrames.length<=PAGE_FRAME_RESOURCES_LIMITS.count&&
        p.pageFrames.every(row=>plain(row)&&Object.keys(row).sort().join(',')==='path,resourceId'&&
          typeof row.resourceId==='string'&&PAGE_FRAME_RESOURCE_ID.test(row.resourceId)),
        'E_PROJECT_PAGE_FRAME','pageFrames requires at most four {resourceId,path} entries',frameDetails);
      const paths=p.pageFrames.map(row=>declaredPath(row.path,frameDetails));
      ensure(unique(p.pageFrames.map(row=>row.resourceId))&&unique(paths)&&
        paths.every(path=>extname(path)==='.js'&&path!==p.entry),
        'E_PROJECT_PAGE_FRAME','Frame IDs and paths must be unique project .js files distinct from the entry',frameDetails);
    }
    if(p.remoteDependencies!==undefined){
      const r=p.remoteDependencies;
      ensure(plain(r)&&Object.keys(r).sort().join(',')==='format,imports,profile'&&
        r.format==='opendesk.remote-dependencies.v1'&&r.profile==='page-library-v1',
        'E_REMOTE_LOCK','Unknown versioned Page dependency profile',details);
      validateRemoteImports(r.imports);
    }
    ensure(p.entryMode===undefined||p.entryMode==='component',
      'E_PROJECT_ENTRY_MODE','Only explicit component entryMode is supported on Page projects',
      {...details,location:'package.json#opendesk.entryMode'});
    ensure(p.entryMode!=='component'||['react','vue'].includes(p.framework),
      'E_PROJECT_ENTRY_MODE','Page components require an explicitly pinned framework',
      {...details,location:'package.json#opendesk.framework'});
    ensure(p.framework===undefined||['react','vue'].includes(p.framework),
      'E_PROJECT_FRAMEWORK','Only optional preinstalled React or Vue Page frameworks are supported',
      {...details,location:'package.json#opendesk.framework'});
    // Reuse the authoritative Page opt-in ID mapping: this is only a source
    // declaration, not another package catalog, downloader or permission model.
    ensure(p.libraries===undefined||Array.isArray(p.libraries)&&
      p.libraries.length<=PAGE_OPTIONAL_LIBRARY_LIMIT-(p.framework?1:0)&&
      p.libraries.every(id=>typeof id==='string'&&
        (id==='jquery'||pageOptionalLibraryId(id)!==null)),
      'E_PROJECT_LIBRARIES','Use only reviewed Page library IDs, up to the existing declaration budget',
      {...details,location:'package.json#opendesk.libraries'});
  }else{
    ensure(p.libraries===undefined||Array.isArray(p.libraries)&&p.libraries.length<=1&&
      p.libraries.every(id=>id==='axios'&&BUILTIN_RUNTIME_CATALOG.libraries.axios.worlds.includes('CONTROLLER')),
      'E_PROJECT_LIBRARIES','Controller currently supports only opt-in, Broker-bound Axios',
      {...details,location:'package.json#opendesk.libraries'});
    ensure(Array.isArray(p.permissions)&&p.permissions.length>=1&&p.permissions.length<=4&&p.permissions[0]==='page.automation'&&
      new Set(p.permissions).size===p.permissions.length&&
      p.permissions.slice(1).every(permission=>['storage.persistent','network','network.localRelay'].includes(permission))&&
      (!p.permissions.includes('network.localRelay')||p.permissions.includes('network')),
      'E_PROJECT_PERMISSION','Controller local relay requires network and network.localRelay after page.automation',
      {...details,location:'package.json#opendesk.permissions'});
    ensure(validControllerProjectOrigins(p.siteOrigins),
      'E_PROJECT_PERMISSION','Controller sites must be 1–8 unique canonical exact HTTP(S) origins or only <all_urls> for local development',
      {...details,location:'package.json#opendesk.siteOrigins'});
    ensure(p.deadlineMs===undefined||Number.isSafeInteger(p.deadlineMs)&&p.deadlineMs>=1000&&p.deadlineMs<=120000,
      'E_PROJECT_SCHEMA','Controller deadlineMs must be an integer from 1000 to 120000',
      {...details,location:'package.json#opendesk.deadlineMs'});
  }

  ensure(p.assets===undefined||Array.isArray(p.assets)&&p.assets.length<=32&&
    p.assets.every(row=>plain(row)&&Object.keys(row).every(k=>['path','kind'].includes(k))&&
      Object.hasOwn(row,'path')&&Object.hasOwn(row,'kind')&&
      ['css','json','image'].includes(row.kind)),
    'E_PROJECT_ASSET','Only css/json/image source assets can be declared',
    {...details,location:'package.json#opendesk.assets'});
  if(p.assets){
    const names=p.assets.map(row=>declaredPath(row.path,{...details,location:'package.json#opendesk.assets'}));
    ensure(unique(names)&&!names.includes(p.entry),'E_PROJECT_ASSET',
      'Assets must be unique and cannot replace the entry module',
      {...details,location:'package.json#opendesk.assets'});
  }
  return p;
}

function dependencyName(spec,details){
  if(spec.startsWith('node:')||spec.startsWith('#')||spec.includes('://')||
    spec.startsWith('/')||spec.includes('\\')){
    fail('E_PROJECT_IMPORT','Absolute, remote, Node and import-map specifiers are not allowed',details);
  }
  const parts=spec.split('/');
  const value=spec.startsWith('@')?parts.slice(0,2).join('/'):parts[0];
  ensure(/^[a-zA-Z0-9@._-]+(?:\/[a-zA-Z0-9._-]+)?$/.test(value),
    'E_PROJECT_IMPORT','Invalid npm dependency specifier',details);
  return value;
}

function parseImports(text,file,projectLabel,{sourceType='module'}={}){
  let ast;
  try{
    const parserSource=file.endsWith('.jsx')?transformSync(text,{
      loader:'jsx',format:'esm',target:'es2022',jsx:'transform',
      jsxFactory:'globalThis.OpenDeskPageReact.createElement',
      jsxFragment:'globalThis.OpenDeskPageReact.Fragment',sourcefile:file
    }).code:text;
    ast=parse(parserSource,{ecmaVersion:'latest',sourceType,locations:true});
  }
  catch(error){
    fail('E_PROJECT_SYNTAX',file+': '+error.message,
      context(projectLabel,'validate',{file,line:error.loc?.line,column:error.loc?.column}));
  }

  const imports=[];
  for(const item of ast.body){
    if((item.type==='ImportDeclaration'||item.type==='ExportNamedDeclaration'||
      item.type==='ExportAllDeclaration')&&item.source){
      imports.push({spec:item.source.value,loc:item.source.loc?.start,
        imported:item.type==='ImportDeclaration'?item.specifiers.map(row=>
          row.type==='ImportSpecifier'?(row.imported?.name??row.imported?.value):
            row.type==='ImportDefaultSpecifier'?'default':'*'):
          item.type==='ExportNamedDeclaration'?item.specifiers.map(row=>row.local?.name??row.local?.value):['*']});
    }
  }

  const visit=node=>{
    if(!node||typeof node!=='object')return;
    if(node.type==='ImportExpression'){
      fail('E_PROJECT_DYNAMIC_IMPORT','Dynamic import needs a future explicit locked graph adapter',
        context(projectLabel,'validate',{file,line:node.loc?.start?.line,column:node.loc?.start?.column}));
    }
    if(node.type==='CallExpression'&&node.callee?.type==='Identifier'&&
      ['require','eval'].includes(node.callee.name)){
      fail('E_PROJECT_DYNAMIC_IMPORT','Runtime require/eval is not allowed in ESM projects',
        context(projectLabel,'validate',{file,line:node.loc?.start?.line,column:node.loc?.start?.column}));
    }
    for(const value of Object.values(node)){
      if(Array.isArray(value))for(const child of value)visit(child);
      else if(value&&typeof value==='object')visit(value);
    }
  };
  visit(ast);
  return {ast,imports};
}

export async function validateProgramProject(input,{readProjectFile}={}){
  ensure(typeof input==='string'&&input.length>0,'E_PROJECT_PATH',
    'Provide a project directory or package.json path',{phase:'resolve'});
  const projectRoot=await realpath(basename(input)==='package.json'?dirname(input):input);
  const projectLabel=basename(projectRoot);
  // The Local Dev adapter supplies a bounded, no-symlink snapshot reader.
  // The publishing path retains its original filesystem behavior.
  const read=(file,limit,details)=>readProjectFile
    ?readProjectFile(file,limit,details):checkedFile(projectRoot,file,limit,details);
  const packageDetails=context(projectLabel,'metadata','package.json');
  const packageBytes=await read('package.json',64*1024,packageDetails);
  ensure(!packageBytes.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf])),
    'E_PROJECT_META','package.json must be UTF-8 without BOM for the fixed Webpack resolver',packageDetails);
  const pkg=JSON.parse(decode(packageBytes,packageDetails));
  const p=metadata(pkg,projectLabel);

  const graph=new Map(),modules=new Map(),componentStyles=[];
  const bare=new Set(),remote=new Set();
  const rootDependencies=plain(pkg.dependencies)?pkg.dependencies:{};
  ensure(Object.values(rootDependencies).every(x=>typeof x==='string'),'E_PROJECT_META',
    'npm dependencies must be package version declarations',packageDetails);

  async function scan(rel){
    const file=relative(projectRoot,resolve(projectRoot,rel)).split(sep).join('/');
    if(graph.has(file))return;
    ensure(graph.size<64,'E_PROJECT_LIMIT','At most 64 static source modules are supported',
      context(projectLabel,'validate',file));
    const bytes=await read(file,p.runtimeKind==='controller'?CONTROLLER_SOURCE_LIMIT:256*1024,context(projectLabel,'validate',file));
    const text=decode(bytes,context(projectLabel,'validate',file),true);
    ensure(!parseUserScriptDependencies(text).hasHeader,'E_PROJECT_SOURCE_MODE',
      'ESM package projects must not include a UserScript metadata header',
      context(projectLabel,'validate',file));
    ensure(!file.endsWith('.jsx')||p.runtimeKind==='page-userscript'&&
      p.entryMode==='component'&&p.framework==='react','E_PROJECT_FRAMEWORK_IMPORT',
      'React .jsx requires a Page React component project',
      context(projectLabel,'validate',file));
    ensure(!file.endsWith('.vue')||p.runtimeKind==='page-userscript'&&
      p.entryMode==='component'&&p.framework==='vue','E_PROJECT_FRAMEWORK_IMPORT',
      'Vue .vue requires a Page Vue component project',context(projectLabel,'validate',file));
    const converted=file.endsWith('.vue')?await transformVueSFC({sourceUtf8:text,file,projectId:p.id}):null;
    const {ast,imports}=parseImports(converted?.code??text,file,projectLabel);
    if(converted?.css)componentStyles.push({path:file,css:converted.css,scopeId:converted.scopeId});
    modules.set(file,ast);
    graph.set(file,{path:file,sourceUtf8:text,bytes:bytes.length,sha256:sha(bytes)});
    for(const item of imports){
      const spec=item.spec;
      const location={file,line:item.loc?.line,column:item.loc?.column};
      ensure(typeof spec==='string','E_PROJECT_IMPORT','Static import source must be a string',
        context(projectLabel,'validate',location));
      if(spec.startsWith('https:')){
        try{remote.add(remoteURL(spec));}
        catch(error){fail(error.code||'E_REMOTE_URL',error.message,
          context(projectLabel,'validate',location));}
      }else if(spec.startsWith('http:')){
        fail('E_REMOTE_URL','Only HTTPS URL imports are supported; HTTP code cannot be bundled',
          context(projectLabel,'validate',location));
      }else if(spec.startsWith('.')){
        const target=resolve(projectRoot,dirname(file),spec);
        ensure(inside(projectRoot,target),'E_PROJECT_PATH','Local import cannot escape project root',
          context(projectLabel,'validate',location));
        ensure(['.js','.mjs'].includes(extname(target))||
          extname(target)==='.jsx'&&p.runtimeKind==='page-userscript'&&
          p.framework==='react'&&p.entryMode==='component'||
          extname(target)==='.vue'&&p.runtimeKind==='page-userscript'&&
          p.framework==='vue'&&p.entryMode==='component','E_PROJECT_IMPORT',
          'Local imports must include an explicit supported .js/.mjs/.jsx extension',
          context(projectLabel,'validate',location));
        await scan(relative(projectRoot,target));
      }else{
        const fixed=PAGE_FRAMEWORK_IMPORTS[p.framework];
        if(fixed&&Object.hasOwn(fixed,spec)){
          for(const imported of item.imported)ensure(imported==='*'||fixed[spec].includes(imported)||
            imported==='default'&&spec==='react',
            'E_PROJECT_FRAMEWORK_EXPORT',`The fixed ${p.framework} runtime does not export ${spec}#${imported}`,
            context(projectLabel,'validate',location));
          continue;
        }
        if(p.framework&&['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','vue'].includes(spec))
          fail('E_PROJECT_FRAMEWORK_IMPORT',`Cannot import ${spec} for fixed ${p.framework}`,
            context(projectLabel,'validate',location));
        if(spec==='@opendesk/ui'||spec==='@opendesk/tasks'){
          ensure(p.runtimeKind==='page-userscript'&&!Object.hasOwn(rootDependencies,spec),
            'E_PROJECT_IMPORT','OpenDesk Page helpers are built in, not npm dependencies',
            context(projectLabel,'validate',location));
          if(spec==='@opendesk/tasks')ensure(p.delegatedTasks?.length,
            'E_PAGE_TASK_SCOPE','Page tasks require fixed delegatedTasks in the reviewed project',context(projectLabel,'validate',location));
          continue;
        }
        const name=dependencyName(spec,context(projectLabel,'validate',location));
        ensure(Object.hasOwn(rootDependencies,name),'E_PROJECT_IMPORT',
          'Bare import must be declared in package.json dependencies',
          context(projectLabel,'validate',location));
        bare.add(name);
      }
    }
  }

  await scan(p.entry);
  // The original entry snapshot is the only source of header declarations.
  // Resolve them before Webpack can strip comments or load other modules.
  const taskParams=p.runtimeKind==='controller'?compileTaskSourceParams(graph.get(p.entry).sourceUtf8):null;
  if(p.runtimeKind==='controller'){
    const hasLegacySchema=Object.hasOwn(p,'paramsSchema');
    ensure(!(taskParams&&hasLegacySchema),'E_PROJECT_PARAMS_CONFLICT',
      'Use either the entry parameter header or package.json opendesk.paramsSchema',
      context(projectLabel,'validate','package.json#opendesk.paramsSchema'));
    ensure(taskParams||hasLegacySchema,'E_PROJECT_SCHEMA',
      'A Controller requires an entry parameter header or package.json opendesk.paramsSchema',
      context(projectLabel,'validate','package.json#opendesk.paramsSchema'));
    if(hasLegacySchema)checkParamsSchema(p.paramsSchema);
  }
  const entryResult=inspectDefaultProgramEntry({entry:p.entry,root:projectRoot,modules,
    allowObject:p.entryMode==='component'&&p.framework==='vue'});
  if(entryResult.kind!=='function'&&!(p.entryMode==='component'&&p.framework==='vue'&&entryResult.kind==='component-object')){
    const descriptions={
      missing:'Entry must expose a statically provable default function',
      'non-function':'Entry default export resolves to a non-function or mutable value',
      external:'Entry function cannot be verified through an npm/HTTPS export; wrap it with a local function',
      cycle:'Circular import/re-export while resolving the entry default function',
      ambiguous:'Ambiguous star re-export while resolving the entry default function'
    };
    const code=entryResult.kind==='cycle'?'E_PROJECT_ENTRY_CYCLE':
      entryResult.kind==='ambiguous'?'E_PROJECT_ENTRY_AMBIGUOUS':'E_PROJECT_ENTRY';
    const position=entryResult.position;
    fail(code,descriptions[entryResult.kind]||descriptions.missing,{
      ...context(projectLabel,'validate',position?{file:entryResult.file,line:position.line,column:position.column}:entryResult.file),
      importChain:entryResult.chain
    });
  }
  const npmDependencies=[];
  if(bare.size){
    const lockDetails=context(projectLabel,'validate','package-lock.json');
    const lock=JSON.parse(decode(await read('package-lock.json',2*1024*1024,lockDetails),lockDetails));
    const root=lock.packages?.['']?.dependencies;
    ensure([2,3].includes(lock.lockfileVersion)&&plain(lock.packages)&&plain(root)&&
      Object.keys(root).length===Object.keys(rootDependencies).length&&
      Object.entries(rootDependencies).every(([name,version])=>root[name]===version),
      'E_PROJECT_NPM_LOCK','npm lockfile root dependencies must match package.json',lockDetails);
    for(const name of [...bare].sort()){
      const version=rootDependencies[name],entry=lock.packages[`node_modules/${name}`];
      const resolved=typeof entry?.resolved==='string'&&URL.canParse(entry.resolved)?new URL(entry.resolved):null;
      ensure(SEMVER.test(version)&&plain(entry)&&entry.version===version&&
        resolved?.protocol==='https:'&&!resolved.username&&!resolved.password&&
        /^sha512-[A-Za-z0-9+/]+={0,2}$/.test(entry.integrity||''),
        'E_PROJECT_NPM_LOCK','Imported npm packages require exact versions and HTTPS/SHA-512 lock entries: '+name,
        {...lockDetails,location:`package-lock.json#packages/node_modules/${name}`});
      npmDependencies.push({name,version:entry.version,resolved:entry.resolved,integrity:entry.integrity});
    }
  }

  const assets=[];
  const assetContents=new Map();
  for(const item of p.assets||[]){
    const path=declaredPath(item.path,context(projectLabel,'validate','package.json#opendesk.assets'));
    const allowed={css:['.css'],json:['.json'],image:['.png','.jpg','.jpeg','.webp']};
    ensure(allowed[item.kind].includes(extname(path).toLowerCase()),'E_PROJECT_ASSET',
      'Unsupported asset file extension',context(projectLabel,'validate',path));
    const bytes=await read(path,ASSET_LIMITS[item.kind],context(projectLabel,'validate',path));
    assetContents.set(path,bytes);
    assets.push({path,kind:item.kind,sha256:sha(bytes),bytes:bytes.length});
  }
  buildAssetRecords(assets,assetContents);

  const pageFrames=[];
  let frameBytes=0;
  for(const {resourceId,path} of p.pageFrames||[]){
    const details=context(projectLabel,'validate',path);
    const bytes=await read(path,PAGE_FRAME_RESOURCES_LIMITS.resourceBytes,details);
    const code=decode(bytes,details,true);
    frameBytes+=bytes.length;
    ensure(bytes.length>0&&bytes.length<=PAGE_FRAME_RESOURCES_LIMITS.resourceBytes&&code.trim()&&
      frameBytes<=PAGE_FRAME_RESOURCES_LIMITS.totalBytes,
      'E_PROJECT_PAGE_FRAME','Frame code exceeds the 5 MiB per-file or 6 MiB total budget',details);
    // Already compiled classic code only: reuse the existing import/eval rejection.
    parseImports(code,path,projectLabel,{sourceType:'script'});
    pageFrames.push({resourceId,path,code,bytes:bytes.length,sha256:sha(bytes)});
  }

  const sourceFiles=[...graph.values()].sort((a,b)=>a.path.localeCompare(b.path));
  const sources=sourceFiles.map(({path,bytes,sha256})=>({path,bytes,sha256}));
  const authoringLimit=p.runtimeKind==='controller'?CONTROLLER_AUTHORING_LIMIT:PAGE_PROJECT_AUTHORING_LIMIT;
  ensure(sources.reduce((n,row)=>n+row.bytes,0)<=authoringLimit,'E_PROJECT_LIMIT',
    `Tracked ESM source exceeds the ${authoringLimit} byte authoring limit`,
    context(projectLabel,'validate',p.entry));

  return {
    status:'AUTHORING_VALID_NOT_PACKAGED',
    format:FORMAT,
    id:p.id,
    version:pkg.version,
    runtimeKind:p.runtimeKind,
    entry:p.entry,
    packageSha256:sha(packageBytes),
    ...(taskParams?{taskParams}:{}),
    ...(p.framework?{framework:p.framework}:{}),
    ...(p.libraries?{libraries:[...p.libraries]}:{}),
    ...(p.remoteDependencies?{remoteDependencies:p.remoteDependencies}:{}),
    ...(p.runtimeKind==='page-userscript'?{pageRules:validatePageProgramRules(p.pageRules)}:{}),
    ...(p.entryMode?{entryMode:p.entryMode}:{}),
    sourceFormat:'esm',
    sources,
    sourceFiles,
    assets,
    ...(p.pageFrames?{pageFrames}:{}),
    ...(componentStyles.length?{componentStyles:componentStyles.sort((a,b)=>a.path.localeCompare(b.path))}:{}),
    npmPackages:[...bare].sort(),
    npmDependencies,
    remoteImports:[...remote].sort(),
    installable:false,
    note:'Source authoring metadata only. Validate/build/run through the existing OpenDesk program pipeline.'
  };
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  validateProgramProject(process.argv[2]||'examples/programs/page-heading').then(result=>{
    const {sourceFiles,...publicResult}=result;
    process.stdout.write(JSON.stringify(publicResult,null,2)+'\n');
  }).catch(error=>{
    process.stderr.write((error.code||'E_PROJECT')+': '+error.message+'\n');
    process.exitCode=1;
  });
}
