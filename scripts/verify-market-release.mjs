import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {marketReleaseBase,marketResource} from '../src/marketplace/distribution.js';
import {validateMarketSubject} from '../src/marketplace/intent.js';
import {MAX_MARKET_PACKAGE_BYTES} from '../src/marketplace/update-index.js';
import {serializeSidebarToolPackage,validateSidebarToolPackage} from '../src/ui/sidebar-tools/package.js';
import {isDevelopmentMarketOrigin,isProductionMarketOrigin} from '../src/marketplace/lan-origin.js';
import {escapeHTML} from '../src/market-site/templates.mjs';
import {usesFixedSendQueue} from '../src/scripting/user-scripts/fixed-send-queue.js';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=bytes=>JSON.parse(bytes.toString('utf8'));
const usage='Usage: node scripts/verify-market-release.mjs (--site DIRECTORY | --origin ORIGIN) --package FILE --sha256 APPROVED_SHA256 [--previous VERSION=SHA256 ...] [--history APPROVED_CATALOG]';
const {values}=parseArgs({options:{site:{type:'string'},origin:{type:'string'},package:{type:'string'},
  sha256:{type:'string'},history:{type:'string'},previous:{type:'string',multiple:true,default:[]},help:{type:'boolean'}}});
if(values.help){console.log(usage);process.exit(0);}
assert.ok(Boolean(values.site)!==Boolean(values.origin)&&values.package&&/^[a-f0-9]{64}$/.test(values.sha256??''),usage);
if(values.origin){
  const url=new URL(values.origin);
  assert.equal(url.origin,values.origin,'Use an exact origin without a trailing slash');
  assert.ok(isProductionMarketOrigin(url)||isDevelopmentMarketOrigin(url),
    'Use a reviewed public HTTPS or private/loopback HTTP origin');
}

const expected=await readFile(values.package);
assert.equal(sha256(expected),values.sha256,'Local package differs from independently approved SHA-256');
const current=validateSidebarToolPackage(json(expected));
const marketId='opendesk/'+current.id;
const versions=new Map([[current.version,values.sha256]]);
for(const previous of values.previous){
  const match=/^([^=]+)=([a-f0-9]{64})$/.exec(previous);
  assert.ok(match,'Use --previous VERSION=SHA256 from the previous approved release');
  assert.ok(!versions.has(match[1]),'Duplicate release version');
  versions.set(match[1],match[2]);
}

async function read(path,mime,limit=2*1024*1024){
  if(values.site){
    assert.ok(path.startsWith('/')&&!path.includes('..'),'Invalid site resource path');
    const bytes=await readFile(resolve(values.site,'.'+path));
    assert.ok(bytes.length<=limit,path+' exceeds readback budget');
    return bytes;
  }
  return Buffer.from(await marketResource(values.origin+path,limit,async (url,options)=>{
    const response=await fetch(url,options);
    assert.equal(response.status,200,path+' HTTP status');
    assert.equal(response.headers.get('content-type')?.split(';')[0].trim(),mime,path+' MIME');
    return response;
  }));
}

const manifestBytes=await read('/site-build.json','application/json');
const {buildId,...manifest}=json(manifestBytes);
assert.equal(manifest.schema,'opendesk.market.build.v1');
assert.equal(buildId,sha256(JSON.stringify(manifest)),'site-build.json build ID mismatch');
const files=new Map(manifest.files.map(row=>['/'+row.path,row]));
async function readBuilt(path,mime,limit){
  const bytes=await read(path,mime,limit);
  const row=files.get(path);
  assert.ok(row&&row.bytes===bytes.length&&row.sha256===sha256(bytes),path+' differs from site-build.json');
  return bytes;
}
const channel=json(await readBuilt('/channel.json','application/json'));
assert.deepEqual(channel,manifest.channel);
if(values.origin)assert.equal(manifest.origin,values.origin,'Site build targets a different deployment origin');
const catalog=json(await readBuilt('/catalog.json','application/json'));
assert.equal(catalog.format,'opendesk.market.public.v1');
assert.deepEqual(catalog.recommended.filter(row=>row.id===marketId),[{id:marketId,version:current.version}]);

// A deployment can serve an older list at / even when the detail routes are current.
const index=await readBuilt('/index.html','text/html');
if(values.origin)assert.ok(index.equals(await read('/','text/html')),'Market / differs from the verified index.html');
const home=index.toString('utf8');
const subject={kind:'app',marketId,version:current.version};
assert.ok(home.includes('href="/apps/'+marketId+'/"')&&home.includes('data-subject="'+escapeHTML(JSON.stringify(subject))+'"'),
  'Market list is missing the current app or its install action');
assert.ok(!/允许用户脚本|#user-scripts/.test(home),'User script guidance belongs on app details only');

async function checkPage(route,tool,digest){
  const html=(await readBuilt(route+'index.html','text/html')).toString('utf8');
  const subject=validateMarketSubject({kind:'app',marketId,version:tool.version});
  assert.ok(html.includes('data-subject="'+escapeHTML(JSON.stringify(subject))+'"'),route+' fixed-version subject mismatch');
  const needsScripts=Boolean(tool.pageModule&&!usesFixedSendQueue(tool.id,tool.pageModule));
  assert.equal(html.split('href="/how-to-install/#user-scripts"').length-1,needsScripts?1:0,route+' user script help mismatch');
  // The current detail page pins its download on the install controls.
  const pins=[...html.matchAll(/<div\b[^>]*\bdata-market-link="install"\s+data-sha256="([a-f0-9]{64})"/g)];
  assert.deepEqual(pins.map(match=>match[1]),[digest],route+' install digest mismatch');
  return route;
}

const readback=[];
for(const [version,digest] of versions){
  const subject=validateMarketSubject({kind:'app',marketId,version});
  const base=marketReleaseBase(subject),packagePath=base+'package.opendesk-tool.json';
  const bytes=await readBuilt(packagePath,'application/json',MAX_MARKET_PACKAGE_BYTES);
  assert.equal(sha256(bytes),digest,packagePath+' differs from independently pinned SHA-256');
  const tool=validateSidebarToolPackage(json(bytes));
  assert.equal(tool.id,current.id);
  assert.equal(tool.version,version);
  assert.ok(bytes.equals(Buffer.from(serializeSidebarToolPackage(tool))),packagePath+' is not canonical');
  const descriptor={schema:'opendesk.market.release.v1',marketId,version,bytes:bytes.length,sha256:digest,packagePath};
  assert.deepEqual(json(await readBuilt(base+'descriptor.json','application/json',4096)),descriptor);
  assert.deepEqual(catalog.downloads.filter(row=>row.marketId===marketId&&row.version===version),[descriptor]);
  const rows=catalog.releases.filter(row=>row.id===marketId&&row.version===version);
  assert.equal(rows.length,1,'Expected exactly one fixed catalog release for '+version);
  assert.equal(rows[0].bytes,bytes.length);
  assert.equal(rows[0].sha256,digest);
  assert.deepEqual(rows[0].capabilities,tool.capabilities);
  const detail='/apps/'+marketId+'/';
  const routes=[await checkPage(detail+'versions/'+version+'/',tool,digest)];
  if(version===current.version){
    assert.ok(bytes.equals(expected),'Current package differs from approved file');
    routes.push(await checkPage(detail,tool,digest));
  }
  readback.push({...descriptor,routes,capabilities:tool.capabilities,pageModuleRevision:tool.pageModule?.revision??null});
}
async function checkHistory(path){
  const catalogBytes=await readFile(path),prior=json(catalogBytes);
  assert.equal(prior.format,'opendesk.market.public.v1');
  const releaseKey=row=>row.id+'@'+row.version;
  const releases=new Map(catalog.releases.map(row=>[releaseKey(row),row]));
  const downloads=new Map(catalog.downloads.map(row=>[row.marketId+'@'+row.version,row]));
  const collections=new Map(catalog.collections.map(row=>[row.id+'@'+row.revision,row]));
  for(const row of prior.releases){
    const subject=validateMarketSubject({kind:'app',marketId:row.id,version:row.version});
    const key=releaseKey(row),retained=releases.get(key);
    assert.ok(retained&&retained.sha256===row.sha256&&retained.bytes===row.bytes,'Missing or changed fixed release: '+key);
    const route='/apps/'+subject.marketId+'/versions/'+subject.version+'/';
    await readBuilt(route+'index.html','text/html',undefined,route);
  }
  for(const row of prior.downloads){
    const subject=validateMarketSubject({kind:'app',marketId:row.marketId,version:row.version});
    const key=subject.marketId+'@'+subject.version,base=marketReleaseBase(subject);
    assert.deepEqual(downloads.get(key),row,'Missing or changed fixed download: '+key);
    assert.equal(row.packagePath,base+'package.opendesk-tool.json');
    assert.deepEqual(json(await readBuilt(base+'descriptor.json','application/json',4096)),row);
    const bytes=await readBuilt(row.packagePath,'application/json',MAX_MARKET_PACKAGE_BYTES);
    assert.ok(bytes.length===row.bytes&&sha256(bytes)===row.sha256,'Retained bytes differ: '+key);
  }
  for(const row of prior.collections){
    const {collectionId,revision}=validateMarketSubject({kind:'collection',collectionId:row.id,revision:row.revision});
    const key=collectionId+'@'+revision,route='/collections/'+collectionId+'/revisions/'+revision+'/';
    assert.deepEqual(collections.get(key),row,'Missing or changed fixed collection: '+key);
    await readBuilt(route+'index.html','text/html',undefined,route);
  }
  return {catalogSha256:sha256(catalogBytes),releases:prior.releases.length,downloads:prior.downloads.length,
    collections:prior.collections.length};
}

const history=values.history?await checkHistory(values.history):null;
assert.ok(manifestBytes.equals(await read('/site-build.json','application/json')),'Site build changed during readback');
console.log(JSON.stringify({status:'READBACK_PASS',target:values.origin||resolve(values.site),buildId,
  sourceFingerprint:manifest.sourceFingerprint,channel,updateIndex:manifest.updateIndex,history,releases:readback},null,2));
