// Deterministic inputs and regenerated pages; retain verified fixed release bytes.
import {mkdir,writeFile,readFile,rename,rm,readdir,lstat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {OFFICIAL_COLLECTIONS,officialMarketApps} from '../src/marketplace/catalog.js';
import {createOfficialToolResources,officialToolInputs} from './build-official-tools.mjs';
import {createSidebarToolPackage,encodeSidebarToolPackage} from './build-sidebar-tool.mjs';
import {officialPackagePath,validateOfficialReleaseCatalog,OFFICIAL_RELEASE_SCHEMA,OFFICIAL_SOURCE_REPOSITORY} from '../src/sidebar-tools/official-catalog.js';
import {isPortableSidebarPackage} from '../src/sidebar-tools/recovery/eligibility.js';
import {usesFixedSendQueue} from '../src/scripting/user-scripts/fixed-send-queue.js';
import {validateSidebarToolPackage} from '../src/ui/sidebar-tools/package.js';
import {compareToolVersions} from '../src/ui/sidebar-tools/installation.js';
import {resolveMarketChannel,marketOrigin} from './market-channel.mjs';
import {loadMarketSnapshots,mergeMarketReleases} from './market-release-snapshots.mjs';
import {marketScreenshots} from '../src/market-site/media.mjs';
import {verifySignedUpdateIndex,sameUpdateRelease,parseUpdateIndexJSON,decodeUpdateIndexBase64,
  MAX_UPDATE_INDEX_BYTES,MAX_UPDATE_PAYLOAD_BYTES} from '../src/marketplace/update-index.js';
import {readMarketSnapshotFile,MARKET_INDEX_FILE} from './market-index-response.mjs';
import {layout,home,appDetail,appPath,collectionPath,collectionList,collectionDetail,
  installPage,installPath,helpPage,escapeHTML} from '../src/market-site/templates.mjs';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function filesAt(root,prefix=''){
  const names=[];
  for(const row of await readdir(resolve(root,prefix),{withFileTypes:true})){
    const path=prefix?prefix+'/'+row.name:row.name;
    if(row.isSymbolicLink())throw Error('Symlink forbidden in market input/output: '+path);
    if(row.isDirectory())names.push(...await filesAt(root,path));
    else if(row.isFile())names.push(path);else throw Error('Unexpected market resource: '+path);
  }
  return names.sort();
}
async function inputIdentity(){
  const paths=[...await officialToolInputs()];
  for(const dir of ['src/market-site','official-tools/releases'])paths.push(...(await filesAt(dir)).map(p=>dir+'/'+p));
  paths.push('src/ui/design-tokens.css','src/marketplace/catalog.js','src/marketplace/channel-config.json',
    'src/marketplace/lan-origin.js','src/marketplace/intent.js','src/ui/sidebar-tools/package.js',
    'src/sidebar-tools/recovery/eligibility.js','src/scripting/user-scripts/fixed-send-queue.js',
    'scripts/build-market-site.mjs','scripts/market-index-response.mjs','src/marketplace/update-index.js',
    'scripts/build-sidebar-tool.mjs','scripts/market-channel.mjs','scripts/market-release-snapshots.mjs','scripts/build-official-tools.mjs','package-lock.json');
  return Promise.all([...new Set(paths)].sort().map(async path=>{const bytes=await readFile(path);return {path,bytes:bytes.length,sha256:hash(bytes)};}));
}
export const MARKET_HEADERS={
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
};
const releaseKey=row=>row.id+'@'+row.version;
const releaseBase=row=>'/releases/'+row.id+'/'+row.version+'/';
// Previous public releases use the same snapshot/descriptor contracts as current
// inputs. A format marker alone is not evidence of immutable executable bytes.
async function previousMarketRelease(dest){
  let stat;
  try{stat=await lstat(dest);}catch(error){if(error.code==='ENOENT')return {exists:false,snapshots:[],packages:new Map()};throw error;}
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Invalid existing market output');
  const paths=await filesAt(dest);
  if(!paths.length)return {exists:true,snapshots:[],packages:new Map()};
  const manifest=JSON.parse(await readFile(resolve(dest,'site-build.json'),'utf8'));
  const {buildId,...identity}=manifest;
  if(manifest.schema!=='opendesk.market.build.v1'||buildId!==hash(JSON.stringify(identity))||!Array.isArray(manifest.files))
    throw Error('Invalid previous market build identity');
  const verified=new Map();
  for(const row of manifest.files){
    if(typeof row.path!=='string'||!paths.includes(row.path)||verified.has(row.path))
      throw Error('Invalid previous market file identity');
    const bytes=await readFile(resolve(dest,row.path));
    if(bytes.length!==row.bytes||hash(bytes)!==row.sha256)throw Error('Previous market file integrity mismatch: '+row.path);
    verified.set(row.path,bytes);
  }
  if(paths.length!==verified.size+1)throw Error('Untracked previous market output');
  const catalog=JSON.parse(verified.get('catalog.json'));
  if(catalog.format!=='opendesk.market.public.v1'||!Array.isArray(catalog.releases)||
    !Array.isArray(catalog.downloads)||!Array.isArray(catalog.unavailableReleases)||!Array.isArray(catalog.collections))throw Error('Invalid previous market catalog');
  const snapshots=catalog.releases.map((row,index)=>({schema:'opendesk.market.release-snapshot.v1',
    source:{kind:'recorded-release-evidence',identity:'sha256:'+buildId},
    catalog:validateOfficialReleaseCatalog({schema:OFFICIAL_RELEASE_SCHEMA,sourceRepository:OFFICIAL_SOURCE_REPOSITORY,apps:[row]}),
    collections:index===0?catalog.collections:[]}));
  const releases=new Map(catalog.releases.map(row=>[releaseKey(row),row])),packages=new Map();
  if(releases.size!==catalog.releases.length)throw Error('Duplicate previous market release');
  for(const descriptor of catalog.downloads){
    const key=descriptor.marketId+'@'+descriptor.version,row=releases.get(key);
    if(!row||packages.has(key))throw Error('Invalid previous market download identity');
    const expected={schema:'opendesk.market.release.v1',marketId:row.id,version:row.version,
      bytes:row.bytes,sha256:row.sha256,packagePath:releaseBase(row)+'package.opendesk-tool.json'};
    const same=value=>JSON.stringify(value)===JSON.stringify(expected);
    if(!same(descriptor)||!same(JSON.parse(verified.get(releaseBase(row).slice(1)+'descriptor.json'))))
      throw Error('Previous market descriptor identity mismatch: '+key);
    const bytes=verified.get(expected.packagePath.slice(1));
    if(!bytes||bytes.length!==row.bytes||hash(bytes)!==row.sha256)throw Error('Previous market package integrity mismatch: '+key);
    const tool=validateSidebarToolPackage(JSON.parse(bytes));
    if(tool.id!==row.toolId||tool.version!==row.version||tool.title!==row.packageTitle||
      tool.description!==row.description||JSON.stringify(tool.capabilities)!==JSON.stringify(row.capabilities))
      throw Error('Previous market package identity mismatch: '+key);
    packages.set(key,bytes);
  }
  // Downloadable releases cannot silently become metadata-only history.
  for(const row of catalog.releases){
    const unavailable=catalog.unavailableReleases.some(item=>item.id===row.id&&item.version===row.version);
    if(unavailable===packages.has(releaseKey(row)))throw Error('Invalid previous market release availability');
  }
  const withdrawals=catalog.unavailableReleases.filter(row=>row.state==='withdrawn').map(releaseKey);
  return {exists:true,identity:buildId,snapshots,packages,withdrawals,indexBytes:verified.get(MARKET_INDEX_FILE)||null};
}
async function marketUpdateInput({env,signedUpdateIndex,updatePublicKeys}){
  let supplied=signedUpdateIndex;
  if(supplied===null&&env.OPENDESK_MARKET_SIGNED_INDEX_FILE)
    supplied=await readMarketSnapshotFile(env.OPENDESK_MARKET_SIGNED_INDEX_FILE);
  if(supplied!==null&&typeof supplied!=='string'&&!(supplied instanceof Uint8Array))
    throw Error('Market signed index must be exact UTF-8 bytes');
  const bytes=supplied===null?null:Buffer.from(supplied);
  if(bytes&&(bytes.length<1||bytes.length>MAX_UPDATE_INDEX_BYTES))throw Error('Invalid market signed index size');
  let publicKeys=updatePublicKeys;
  if(publicKeys===null&&env.OPENDESK_MARKET_UPDATE_KEYS_FILE)
    publicKeys=JSON.parse(await readMarketSnapshotFile(env.OPENDESK_MARKET_UPDATE_KEYS_FILE,{limit:65536}));
  publicKeys=JSON.parse(JSON.stringify(publicKeys||{}));
  return {bytes,publicKeys,identity:{snapshotSha256:bytes?hash(bytes):null,publicKeysSha256:hash(JSON.stringify(publicKeys))}};
}
const sameJSON=(left,right)=>JSON.stringify(left)===JSON.stringify(right);
async function verifyMarketUpdate(input,previous,now){
  if(!input.bytes){
    if(previous.indexBytes)throw Error('A signed channel cannot be removed by an unsigned market rebuild');
    return {signedIndex:null,withdrawn:new Set()};
  }
  const verified=await verifySignedUpdateIndex(input.bytes,{publicKeys:input.publicKeys,now});
  const withdrawn=new Set(previous.withdrawals);
  if(previous.indexBytes){
    // A previous expired snapshot is history, never a valid HTTP cache. Its
    // signed issuedAt supplies a historical verification instant only; keys
    // still come exclusively from the publisher's explicit trusted config.
    const oldEnvelope=parseUpdateIndexJSON(previous.indexBytes);
    const issuedAt=parseUpdateIndexJSON(decodeUpdateIndexBase64(oldEnvelope.payload,MAX_UPDATE_PAYLOAD_BYTES),MAX_UPDATE_PAYLOAD_BYTES).issuedAt;
    const prior=await verifySignedUpdateIndex(previous.indexBytes,{publicKeys:input.publicKeys,now:Date.parse(issuedAt)});
    if(verified.payload.sequence<prior.payload.sequence||verified.payload.sequence===prior.payload.sequence&&verified.payloadSha256!==prior.payloadSha256)
      throw Error('Market update sequence rollback or conflicting payload');
    for(const before of prior.payload.releases){
      const after=verified.payload.releases.find(row=>row.kind===before.kind&&row.marketId===before.marketId&&row.version===before.version);
      if(after&&!sameUpdateRelease(before,after))throw Error('Immutable signed release conflict: '+releaseKey({id:before.marketId,version:before.version}));
      if(before.state==='withdrawn')withdrawn.add(before.marketId+'@'+before.version);
    }
  }
  for(const row of verified.payload.releases){
    const key=row.marketId+'@'+row.version;
    if(row.state==='withdrawn')withdrawn.add(key);
    else withdrawn.delete(key);
  }
  return {signedIndex:verified,withdrawn};
}
function verifyUpdateArtifacts(index,downloads,packages){
  if(!index)return;
  for(const release of index.payload.releases){
    const descriptor=downloads.find(row=>row.marketId===release.marketId&&row.version===release.version);
    if(!descriptor){
      if(release.state==='withdrawn')continue;
      throw Error('Published index release has no verified package: '+release.marketId+'@'+release.version);
    }
    if(!Object.keys(descriptor).every(key=>descriptor[key]===release.descriptor[key]))
      throw Error('Signed descriptor differs from built immutable release');
    const bytes=packages.get(release.marketId+'@'+release.version);
    const tool=validateSidebarToolPackage(JSON.parse(bytes));
    const requirements={format:tool.format,browserSdk:tool.requires?.browserSdk??null,uiRuntime:tool.uiRuntime??null};
    if(tool.id!==release.toolId||tool.version!==release.version||tool.title!==release.packageTitle||tool.description!==release.description||
      !sameJSON(tool.capabilities,release.capabilities)||!Object.keys(requirements).every(key=>requirements[key]===release.requirements[key]))
      throw Error('Signed release metadata differs from actual package');
  }
}
async function projectPackages(projects){
  if(!Array.isArray(projects)||projects.length>64||projects.some(p=>typeof p!=='string'||!p.trim()))
    throw Error('Market projects must be an array of at most 64 project directories');
  const result=[];
  for(const project of [...new Set(projects.map(p=>resolve(p)))].sort()){
    const tool=await createSidebarToolPackage(project),bytes=encodeSidebarToolPackage(tool);
    result.push({project,bytes,row:{id:'opendesk/'+tool.id,toolId:tool.id,kind:'sidebar-tool',installationPolicy:'optional',
      version:tool.version,packageTitle:tool.title,description:tool.description,capabilities:tool.capabilities,
      packagePath:officialPackagePath(tool.id),bytes:bytes.length,sha256:hash(bytes)}});
  }
  return result;
}
function storeUrl(value, origin, detailPath, label){
  const url=URL.parse(value);
  if(!url||url.origin!==origin||url.username||url.password||!detailPath.test(url.pathname))
    throw Error(label+' must be an HTTPS extension detail URL on '+origin);
  return url.href;
}

async function marketExtensionStoreUrls(env){
  const configPath='src/market-site/extension-stores.json';
  const defaults=JSON.parse(await readFile(configPath,'utf8'));
  const chrome=env.OPENDESK_MARKET_CHROME_STORE_URL?.trim();
  const edge=env.OPENDESK_MARKET_EDGE_STORE_URL?.trim();
  return {
    chrome:storeUrl(chrome||defaults.chrome,'https://chromewebstore.google.com',/^\/detail\/(?:[^/]+\/)?[a-p]{32}\/?$/,
      chrome?'OPENDESK_MARKET_CHROME_STORE_URL':configPath+' (chrome)'),
    edge:storeUrl(edge||defaults.edge,'https://microsoftedge.microsoft.com',/^\/addons\/detail\/(?:[^/]+\/)?[a-p]{32}\/?$/,
      edge?'OPENDESK_MARKET_EDGE_STORE_URL':configPath+' (edge)')
  };
}

export async function buildMarketSite({env=process.env,projects=[],signedUpdateIndex=null,updatePublicKeys=null,now=Date.now}={}){
  if(env.OPENDESK_MARKET_LAN_EXTENSION_ZIP)
    throw Error('OPENDESK_MARKET_LAN_EXTENSION_ZIP is retired; use standard GrayDove with runtime discovery');
  const mode=env.OPENDESK_MARKET_BUILD_MODE||'development';
  const configuredChannel=resolveMarketChannel({mode,env});
  const alternateDevOrigin=mode==='development'&&env.OPENDESK_MARKET_DEV_FALLBACK_ORIGIN?
    marketOrigin(env.OPENDESK_MARKET_DEV_FALLBACK_ORIGIN,mode):null;
  if(alternateDevOrigin&&configuredChannel.origin===alternateDevOrigin)
    throw Error('Alternate development market must use a different loopback origin');
  const metadataOrigin=env.OPENDESK_MARKET_SITE_ORIGIN?marketOrigin(env.OPENDESK_MARKET_SITE_ORIGIN,'production'):null;
  if(mode==='development'&&metadataOrigin&&metadataOrigin!==configuredChannel.origin)
    throw Error('Deployment metadata differs from the development market origin');
  const origin=metadataOrigin??configuredChannel.origin;
  const channel={...configuredChannel,origin};
  const dest=resolve(env.OPENDESK_MARKET_SITE_OUTPUT||'dist/app-market-public'),repo=resolve('.');
  if(dest===repo||['src','scripts','official-tools','.git','dist/production','dist/development'].some(p=>dest===resolve(p)||dest.startsWith(resolve(p)+'/')))
    throw Error('Market output may not replace source or extension packages');
  const before=await inputIdentity(),storeUrls=await marketExtensionStoreUrls(env);
  const official=await createOfficialToolResources(),external=await projectPackages(projects);
  if(external.some(({project})=>dest===project||dest.startsWith(project+'/')||project.startsWith(dest+'/')))
    throw Error('Market output may not replace or contain a project input');
  // Reuse the fixed-release conflict and metadata validator for every supplied
  // version, including multiple versions of the same independent project.
  const previous=await previousMarketRelease(dest),snapshots=await loadMarketSnapshots();
  const updateInput=await marketUpdateInput({env,signedUpdateIndex,updatePublicKeys});
  const {signedIndex,withdrawn}=await verifyMarketUpdate(updateInput,previous,now);
  for(const {project,row} of external)snapshots.push({schema:'opendesk.market.release-snapshot.v1',
    source:{kind:'official-builder',identity:'sha256:'+hash(project)},
    catalog:{...official.catalog,apps:[row]},collections:[]});
  snapshots.push(...previous.snapshots);
  const archived=mergeMarketReleases(snapshots,official.catalog,OFFICIAL_COLLECTIONS);
  const bundledReleases=new Map(official.catalog.apps.map(row=>[releaseKey(row),row]));
  const packages=new Map(previous.packages);
  for(const row of official.catalog.apps)packages.set(releaseKey(row),official.resources.get(row.packagePath));
  for(const {row,bytes} of external)packages.set(releaseKey(row),bytes);
  const available=row=>packages.has(releaseKey(row))&&!withdrawn.has(releaseKey(row));
  const latest=new Map(official.catalog.apps.filter(available).map(row=>[row.id,row]));
  for(const row of archived.releases.filter(available)){
    const prior=latest.get(row.id);
    if(!prior||compareToolVersions(row.version,prior.version)>0)latest.set(row.id,row);
  }
  const media=await marketScreenshots({index:JSON.parse(await readFile('src/market-site/media-index.json','utf8')),
    releases:archived.releases,readScreenshot:filename=>readFile('src/market-site/media/'+filename)});
  const expectedMedia=media.map(row=>'src/market-site/media/'+row.filename).sort();
  if(JSON.stringify(before.filter(row=>row.path.startsWith('src/market-site/media/')).map(row=>row.path).sort())!==JSON.stringify(expectedMedia))
    throw Error('Every screenshot must have exactly one reviewed provenance entry');
  const current=officialMarketApps({apps:[...latest.values()]}).map(row=>({...row,downloadable:true})),releases=archived.releases.map(row=>{
    const app={...officialMarketApps({apps:[row]})[0],downloadable:available(row),withdrawn:withdrawn.has(releaseKey(row))};
    return current.some(r=>r.id===row.id&&r.version===row.version)?app:{...app,summary:row.description};
  });
  const stage=dest+'.building-'+randomUUID(),outputFiles=[];
  const clientRevision=hash(await readFile('src/market-site/client.js'));
  await mkdir(stage,{recursive:true});
  const write=async(path,bytes)=>{
    if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.startsWith('/')||path.includes('..')||path.includes('//'))throw Error('Invalid generated market path: '+path);
    const target=resolve(stage,path);if(!target.startsWith(stage+'/'))throw Error('Output traversal');
    await mkdir(dirname(target),{recursive:true});await writeFile(target,bytes);outputFiles.push({path,bytes:Buffer.byteLength(bytes),sha256:hash(bytes)});
  };
  const navCounts={apps:current.length,collections:new Set(archived.collections.map(c=>c.id)).size};
  const routes=[],page=async(path,title,description,body,section='apps',installSubject=null,fixedRelease=false)=>{
    if(path!=='/'&&!/^\/[a-z0-9/.-]+\/$/.test(path))throw Error('Invalid market route');
    if(routes.includes(path))throw Error('Duplicate market route '+path);
    routes.push(path);await write(path.slice(1)+'index.html',layout({title,description,body,path,channel,origin,section,installSubject,
      clientRevision,navCounts,alternateDevOrigin:fixedRelease?alternateDevOrigin:null}));
  };
  try{
    for(const [input,path] of [['src/market-site/market.css','market.css'],['src/market-site/client.js','client.js'],['src/market-site/vip-continuation.js','vip-continuation.js'],['src/ui/design-tokens.css','design-tokens.css']])await write(path,await readFile(input));
    for(const row of before.filter(item=>item.path.startsWith('src/market-site/assets/')))
      await write(row.path.slice('src/market-site/'.length),await readFile(row.path));
    await write('channel.json',JSON.stringify(channel,null,2)+'\n');
    const downloads=new Map(),quickSettingsByRelease=new Map(),quickInstallReleases=new Set();
    const userScriptReleases=new Set();
    for(const row of archived.releases){
      if(!available(row))continue;
      const bytes=packages.get(releaseKey(row));
      if(bytes.length!==row.bytes||hash(bytes)!==row.sha256)throw Error('Market package identity mismatch: '+releaseKey(row));
      const tool=JSON.parse(bytes);
      if(tool.pageModule&&!usesFixedSendQueue(tool.id,tool.pageModule))userScriptReleases.add(releaseKey(row));
      const bundled=bundledReleases.get(releaseKey(row));
      if(bundled&&bundled.toolId===row.toolId&&bundled.bytes===row.bytes&&bundled.sha256===row.sha256&&
        !bundled.remoteCommit&&isPortableSidebarPackage(tool)&&!tool.taskDelegations?.length)
        quickInstallReleases.add(releaseKey(row));
      if(tool.quickSettings!==undefined){
        const {quickSettings}=validateSidebarToolPackage(tool);
        quickSettingsByRelease.set(releaseKey(row),quickSettings.map(({id,label,options})=>({
          id,label,options:options.map(option=>({id:option.id,label:option.label}))
        })));
      }
      const base=releaseBase(row),descriptor={schema:'opendesk.market.release.v1',marketId:row.id,
        version:row.version,bytes:row.bytes,sha256:row.sha256,packagePath:base+'package.opendesk-tool.json'};
      await write(base.slice(1)+'descriptor.json',JSON.stringify(descriptor,null,2)+'\n');
      await write(descriptor.packagePath.slice(1),bytes);
      downloads.set(releaseKey(row),descriptor);
    }
    verifyUpdateArtifacts(signedIndex,[...downloads.values()],packages);
    if(signedIndex)await write(MARKET_INDEX_FILE,updateInput.bytes);
    await write('catalog.json',JSON.stringify({format:'opendesk.market.public.v1',releases:archived.releases,
      downloads:[...downloads.values()],unavailableReleases:releases.filter(row=>!row.downloadable)
        .map(({id,version,withdrawn})=>({id,version,...(withdrawn?{state:'withdrawn'}:{})})),
      recommended:[...latest.values()].map(({id,version})=>({id,version})),collections:archived.collections},null,2)+'\n');
    for(const file of media)await write('media/'+file.filename,file.bytes);
    await page('/','应用','发现 OpenDesk 应用，查看用途、运行位置与固定版本，在 OpenDesk 通用可信页确认安装。',home(current,{storeUrls}));
    for(const app of releases){
      const live=current.find(row=>row.id===app.id);
      const release=downloads.get(releaseKey(app));
      const quickInstallAvailable=quickInstallReleases.has(releaseKey(app));
      const options={current:live,release,quickInstallAvailable,storeUrls,requiresUserScripts:userScriptReleases.has(releaseKey(app)),
        quickSettings:quickSettingsByRelease.get(releaseKey(app)),
        media:media.find(row=>row.toolId===app.toolId&&row.version===app.version)||null};
      const subject={kind:'app',marketId:app.id,version:app.version};
      await page(appPath(app),app.title+' v'+app.version,app.description,appDetail(app,options),'apps',release?subject:null,true);
      if(app.version===live?.version)await page(appPath(app,false),app.title,app.summary,appDetail(app,options),'apps',subject);
      await page(installPath(subject),'安装 '+app.title+' v'+app.version,'在 OpenDesk 通用可信页审阅此固定应用版本。',
        installPage(subject,app.title,{release,quickInstallAvailable,storeUrls,unavailable:!release,withdrawn:app.withdrawn}),'apps',release?subject:null);
    }
    // A historically pinned collection can outlive available release evidence.
    // Preserve its share route as an explicit missing-evidence page, never invent
    // a package digest/description or substitute the current version.
    const unresolved=new Map();
    for(const col of archived.collections)for(const member of col.members)
      if(!releases.some(row=>row.id===member.id&&row.version===member.version))unresolved.set(member.id+'@'+member.version,member);
    for(const member of unresolved.values()){
      const title=current.find(row=>row.id===member.id)?.title||member.id;
      const subject={kind:'app',marketId:member.id,version:member.version};
      await page(appPath(member),title+' v'+member.version+' · 发行记录待核对','此固定版本来自历史套装引用，缺少完整发行快照。',
        '<section class="hero"><p class="eyebrow">历史套装引用 · 固定版本</p><h1>'+escapeHTML(title)+' v'+escapeHTML(member.version)+'</h1><p class="lead">此版本记录在官方固定套装中，但当前归档缺少可核验的完整发行快照。</p><p>不会用当前版本代替，也不会编造摘要或发行说明。OpenDesk 会核对该固定版本的实际可用性。</p><div class="actions"><a class="button primary" href="'+installPath(subject)+'">查看此版本安装说明</a><a href="/collections/">查看套装记录</a></div></section>');
      await page(installPath(subject),'核对 '+title+' v'+member.version,'此固定版本暂无可下载的应用包。',installPage(subject,title,{unavailable:true,quickInstallAvailable:false}));
    }
    await page('/collections/','官方套装','固定应用组合与不可变 revision。',collectionList(archived.collections,{apps:current}),'collections');
    const members=archived.releases.map(row=>({...row,withdrawn:withdrawn.has(releaseKey(row))}));
    for(const col of archived.collections){
      await page(collectionPath(col),col.title+' · revision '+col.revision,col.description,collectionDetail(col,{releases:members,current:official.catalog.apps,storeUrls}),'collections');
    }
    await page('/how-to-install/','安装帮助','安装 GrayDove、开启「允许用户脚本」，了解如何从网页安装应用或手动导入应用包。',helpPage({storeUrls}),'help');
    await write('404.html',layout({title:'页面不存在',description:'请检查应用与固定版本地址。',body:'<section class="hero"><h1>找不到这个页面</h1><p class="lead">请检查链接。已有固定版本不会自动改为其他版本。</p><p><a href="/">返回应用市场</a></p></section>',path:'/404.html',channel,origin,clientRevision}));
    await write('_headers','/*\n'+Object.entries({...MARKET_HEADERS,...(mode==='production'?{'Strict-Transport-Security':'max-age=31536000'}:{})}).map(([key,value])=>'  '+key+': '+value).join('\n')+'\n'+
      '/api/market/v1/channels/stable/index\n  Content-Type: application/json; charset=utf-8\n  Cache-Control: public, max-age=0, must-revalidate\n');
    await write('robots.txt','User-agent: *\n'+(mode==='development'?'Disallow: /\n':'Allow: /\n')+(origin?'Sitemap: '+origin+'/sitemap.xml\n':''));
    await write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+(origin?routes.filter(p=>!p.startsWith('/install/')).map(p=>'<url><loc>'+escapeHTML(origin+p)+'</loc></url>').join(''):'')+'</urlset>\n');
    const after=await inputIdentity();if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Market inputs changed during build');
    if(!sameJSON(updateInput.identity,(await marketUpdateInput({env,signedUpdateIndex,updatePublicKeys})).identity))
      throw Error('Signed market update input changed during build');
    if(signedIndex)await verifySignedUpdateIndex(updateInput.bytes,{publicKeys:updateInput.publicKeys,now});
    const projectInputs=rows=>rows.map(({project,row})=>({path:project,bytes:row.bytes,sha256:row.sha256}));
    if(JSON.stringify(projectInputs(external))!==JSON.stringify(projectInputs(await projectPackages(projects))))
      throw Error('Market project packages changed during build');
    const manifest={schema:'opendesk.market.build.v1',mode,channel,origin,apps:current.length,archivedReleases:releases.length,unresolvedReleaseReferences:[...unresolved.values()],
      externalInstall:channel.enabled?'CONFIGURED':'NOT_CONFIGURED',routes,sourceInputs:before,projectPackages:projectInputs(external),
      updateIndex:signedIndex?{...updateInput.identity,sourceId:signedIndex.payload.sourceId,channel:signedIndex.payload.channel,sequence:signedIndex.payload.sequence,expiresAt:signedIndex.payload.expiresAt}:null,
      screenshots:media.map(({bytes,...row})=>row),
      sourceFingerprint:hash(JSON.stringify({sourceInputs:before,projectPackages:projectInputs(external),updateIndex:updateInput.identity})),catalogSha256:hash(JSON.stringify(official.catalog)),
      files:outputFiles.sort((a,b)=>a.path.localeCompare(b.path))};
    manifest.buildId=hash(JSON.stringify(manifest));
    await writeFile(resolve(stage,'site-build.json'),JSON.stringify(manifest,null,2)+'\n');
    const checked=await previousMarketRelease(dest);
    if(checked.exists!==previous.exists||checked.identity!==previous.identity)
      throw Error('Previous market output changed during build');
    let old=null;
    if(previous.exists){old=dest+'.previous-'+randomUUID();await rename(dest,old);}
    try{await rename(stage,dest);}catch(error){if(old)await rename(old,dest);throw error;}
    if(old)await rm(old,{recursive:true,force:true});
    return {output:dest,buildId:manifest.buildId,apps:current.length,releases:releases.length,origin,mode,
      extensionId:channel.extensionId,externalInstall:manifest.externalInstall,updateIndex:manifest.updateIndex};
  }catch(error){await rm(stage,{recursive:true,force:true});throw error;}
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)console.log(JSON.stringify(await buildMarketSite({
  projects:JSON.parse(process.env.OPENDESK_MARKET_PROJECTS||'[]')
})));
