import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, rm, writeFile, readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {verifyMarketEntry} from '../../scripts/verify-market-entry.mjs';
import {MARKET_PROTOCOL,resolvePackagedMarketChannel} from '../../scripts/market-channel.mjs';
import {buildMarketSite} from '../../scripts/build-market-site.mjs';
import {escapeHTML, installPath} from '../../src/market-site/templates.mjs';

const origin = 'http://192.168.28.244:43135';
const subject = {kind:'app',marketId:'opendesk/markdown-workbench',version:'1.0.8'};
const route = '/apps/opendesk/markdown-workbench/versions/1.0.8/';
const channel = {schema:'opendesk.market.channel.v1',mode:'development',protocol:MARKET_PROTOCOL,
  enabled:true,origin,extensionId:'a'.repeat(32),acquireUrl:null,verifiedAt:null};
const productionId='nclbdhaenlgemeljnnieohoaneebplod';
const productionChannel={...channel,mode:'production',extensionId:productionId,
  acquireUrl:'https://chromewebstore.google.com/detail/greydove/'+productionId,verifiedAt:'2026-12-17'};
const relayRegistration={matches:['http://*/*'],js:['agents/page-relay.js'],
  world:'ISOLATED',run_at:'document_start'};
const relayMarkers=['opendesk','opendesk-id','opendesk.market.intent.v1',
  'opendesk.market.relay.v1','opendesk.market.bridge.request.v1'];
const relayCode=relayMarkers.map(value=>JSON.stringify(value)).join(';');
const review = '<meta name="opendesk" content="'+MARKET_PROTOCOL+'"><button data-subject="'+escapeHTML(JSON.stringify(subject))+'">安装到浏览器</button>';

async function fixture(t,{website=channel,packaged=channel,markup=review,
  matches=[origin+'/*'],quick=false,host='old market host',mode='development',
  contentScripts=[],relay=null}={}){
  const root = await mkdtemp(join(tmpdir(),'market-entry-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const put=async(path,data)=>{
    await mkdir(join(root,path,'..'),{recursive:true});
    await writeFile(join(root,path),typeof data==='string'?data:JSON.stringify(data));
  };
  const toolId=subject.marketId.split('/')[1];
  const tool=JSON.stringify({capabilities:['user.export']});
  const sha256=createHash('sha256').update(tool).digest('hex');
  const packagePath='official-tools/'+toolId+'/'+toolId+'.opendesk-tool.json';
  await Promise.all([
    put('manifest.json',{version:'2.0.10',...(matches?{externally_connectable:{matches}}:{}),content_scripts:contentScripts}),
    put('marketplace/channel.json',packaged),
    put('marketplace/market-host.js',host),
    put(packagePath,tool),
    put('official-tools/catalog.json',{apps:[{id:subject.marketId,toolId,version:subject.version,
      packagePath,bytes:Buffer.byteLength(tool),sha256}]})
  ]);
  if(relay!==null)await put('agents/page-relay.js',relay);
  const page=markup+(quick?'<div data-market-link="install" data-sha256="'+sha256+'">'+
    '<a data-quick-install href="'+route+'?install=1">安装链接</a></div>':'');
  const fetcher=async(url,options)=>{
    assert.equal(options.redirect,'error');
    assert.equal(url.origin,origin);
    if(url.pathname==='/channel.json')return Response.json(website);
    if(url.pathname===route)return new Response(page);
    throw Error('Unexpected request for '+url);
  };
  return {entry:origin+route+(quick?'?install=1':''),root,mode,fetcher};
}

test('market delivery checks the requested fixed-version review button and package pairing',async t=>{
  const result=await verifyMarketEntry(await fixture(t));
  assert.equal(result.action,'review');
  assert.equal(result.extensionId,channel.extensionId);
});

test('development runtime discovery verifies entry meta, dynamic channel, client bytes, and relay script without LAN ZIPs',async t=>{
  const tmp=await mkdtemp(join(tmpdir(),'market-dev-delivery-')),site=join(tmp,'site'),root=join(tmp,'extension');
  t.after(()=>rm(tmp,{recursive:true,force:true}));
  const env={OPENDESK_MARKET_BUILD_MODE:'development',OPENDESK_MARKET_DEV_ORIGIN:origin,
    OPENDESK_MARKET_SITE_OUTPUT:site};
  await buildMarketSite({env});
  const config=resolvePackagedMarketChannel({mode:'development',env:{OPENDESK_MARKET_BUILD_MODE:'development'}});
  const manifest={version:'2.0.12',externally_connectable:{matches:[config.origin+'/*']},content_scripts:[{
    matches:['http://*/*','https://*/*'],js:['agents/page-relay.js'],world:'ISOLATED',run_at:'document_start'}]};
  const put=async(path,data)=>{
    await mkdir(join(root,path,'..'),{recursive:true});
    await writeFile(join(root,path),typeof data==='string'?data:JSON.stringify(data));
  };
  await put('manifest.json',manifest);await put('marketplace/channel.json',config);
  await put('marketplace/market-host.js','"INSTALL_BUNDLED_APP"');
  await put('agents/page-relay.js','missing');
  const fetcher=async url=>new Response(await readFile(join(site,url.pathname,url.pathname.endsWith('/')?'index.html':'')));
  const options={entry:origin+route,root,mode:'development',fetcher};
  await assert.rejects(verifyMarketEntry(options),/runtime discovery relay/);
  await put('agents/page-relay.js',['opendesk','opendesk-id','opendesk.market.intent.v1',
    'opendesk.market.relay.v1','opendesk.market.bridge.request.v1'].join(' '));
  assert.equal((await verifyMarketEntry(options)).discovery,'runtime-v1');
  await writeFile(join(site,'client.js'),'old client');
  await assert.rejects(verifyMarketEntry(options),/discovery client/);
});

test('market builds write default and overridden extension store links into every download surface',async t=>{
  const site=await mkdtemp(join(tmpdir(),'market-store-links-'));
  t.after(()=>rm(site,{recursive:true,force:true}));
  const env={OPENDESK_MARKET_SITE_OUTPUT:site};
  const chromeKey='OPENDESK_MARKET_CHROME_STORE_URL', edgeKey='OPENDESK_MARKET_EDGE_STORE_URL';
  const chromeDefault='https://chromewebstore.google.com/detail/graydove/'+productionId+'?hl=zh-CN';
  const edgeDefault='https://microsoftedge.microsoft.com/addons/detail/graydove/lpgmanacgbblpmapdlbefkbbphblahpl?hl=zh-CN&gl=US';
  const chrome=chromeDefault.replace('hl=zh-CN','hl=en');
  const edge=edgeDefault.replace('hl=zh-CN','hl=en-US');
  const pages=['/', '/apps/opendesk/markdown-workbench/', route, installPath(subject),
    '/collections/reading-kit/revisions/10/', '/how-to-install/'];
  const readPage=path=>readFile(join(site,path,'index.html'),'utf8');
  for(const [overrides, expectedChrome, expectedEdge] of [
    [{},chromeDefault,edgeDefault],
    [{[chromeKey]:chrome,[edgeKey]:''},chrome,edgeDefault],
    [{[edgeKey]:edge},chromeDefault,edge],
    [{[chromeKey]:chrome,[edgeKey]:edge},chrome,edge]
  ]){
    await buildMarketSite({env:{...env,...overrides}});
    for(const path of pages){
      const html=await readPage(path);
      for(const [browser,expected] of [['chrome',expectedChrome],['edge',expectedEdge]]){
        const links=[...html.matchAll(new RegExp('<a data-extension-store="'+browser+'" href="([^"]+)"','g'))];
        assert.ok(links.length,path+' has a '+browser+' download link');
        for(const [,href] of links)assert.equal(href,escapeHTML(expected),path);
      }
    }
  }
  const readManifest=()=>readFile(join(site,'site-build.json'),'utf8');
  const previousBuild=await readManifest();
  const previousPage=await readPage(route);
  for(const [key,value] of [[chromeKey,chrome.replace('https:', 'http:')],
    [chromeKey,edge], [edgeKey,edge.replace('/detail/','/search/')],
    [edgeKey,edge.replace('https://','https://preview@')]]){
    await assert.rejects(buildMarketSite({env:{...env,[key]:value}}),new RegExp(key));
  }
  assert.equal(await readManifest(),previousBuild);
  assert.equal(await readPage(route),previousPage);
});

test('market delivery rejects a download-only site and an install button removed by its server',async t=>{
  const website={...channel,enabled:false,origin:null,extensionId:null};
  await assert.rejects(verifyMarketEntry(await fixture(t,{website})),/download-only|disabled/);
  await assert.rejects(verifyMarketEntry(await fixture(t,{markup:'<meta name="opendesk" content="'+MARKET_PROTOCOL+'"><a download>下载工具包</a>'})),/review button/);
});

test('market delivery rejects legacy discovery markers and static receiver IDs',async t=>{
  for(const name of ['opendesk-market','opendesk-market-receiver','opendesk-id']){
    const markup=review+"<meta content='"+'a'.repeat(32)+"' name='"+name+"'>";
    await assert.rejects(verifyMarketEntry(await fixture(t,{markup})),/static receiver ID or retired discovery meta/);
  }
});

test('market delivery rejects a development site presented as production and mismatched extension metadata',async t=>{
  await assert.rejects(verifyMarketEntry({...await fixture(t),mode:'production'}),/Expected production but website serves development/);
  await assert.rejects(verifyMarketEntry(await fixture(t,{packaged:{...channel,extensionId:'b'.repeat(32)}})),/extensionId/);
  await assert.rejects(verifyMarketEntry(await fixture(t,{matches:['http://127.0.0.1:43132/*']})),/Manifest/);
});

test('an enabled production site rejects the installed production build with its channel disabled',async t=>{
  const website=resolvePackagedMarketChannel({mode:'production',env:{}});
  const packaged={...website,enabled:false,origin:null};
  const options=await fixture(t,{website,packaged,mode:'production',quick:true});
  await assert.rejects(verifyMarketEntry(options),/GrayDove 2.0.10 has webpage installation disabled/);
});

test('public HTTPS delivery pairs the deployed site with the portable Standard channel',async t=>{
  const temp=await mkdtemp(join(tmpdir(),'market-public-delivery-'));
  t.after(()=>rm(temp,{recursive:true,force:true}));
  const site=join(temp,'site');
  const publicOrigin='https://market.example.test';
  const packaged=resolvePackagedMarketChannel({mode:'production',env:{}});
  assert.equal(packaged.origin,null);
  await buildMarketSite({env:{OPENDESK_MARKET_BUILD_MODE:'production',
    OPENDESK_MARKET_SITE_ORIGIN:publicOrigin,OPENDESK_MARKET_SITE_OUTPUT:site}});
  const {root}=await fixture(t,{packaged,mode:'production',matches:null,host:'"INSTALL_BUNDLED_APP"',
    contentScripts:[{...relayRegistration,matches:['http://*/*','https://*/*']}],relay:relayCode});
  const {downloads}=JSON.parse(await readFile(join(site,'catalog.json'),'utf8'));
  const release=downloads.find(row=>row.marketId===subject.marketId&&row.version===subject.version);
  const packagePath='official-tools/markdown-workbench/markdown-workbench.opendesk-tool.json';
  await writeFile(join(root,'official-tools/catalog.json'),JSON.stringify({apps:[{
    ...release,id:subject.marketId,packagePath}]}));
  await writeFile(join(root,packagePath),await readFile(join(site,release.packagePath)));
  const readSite=pathname=>readFile(join(site,pathname,pathname.endsWith('/')?'index.html':''),'utf8');
  const website=JSON.parse(await readSite('/channel.json'));
  assert.equal(website.origin,publicOrigin);
  assert.ok((await readSite(route)).includes('rel="canonical" href="'+publicOrigin+route+'"'));
  assert.ok((await readSite('/sitemap.xml')).includes('<loc>'+publicOrigin+route+'</loc>'));
  const entry=publicOrigin+route+'?install=1';
  const fetcher=async url=>{
    assert.equal(url.origin,publicOrigin);
    return new Response(await readSite(url.pathname));
  };
  assert.equal((await verifyMarketEntry({entry,root,mode:'production',fetcher})).action,'quick-install');
  const staleOrigin=async url=>url.pathname==='/channel.json'?Response.json({...website,origin}):fetcher(url);
  await assert.rejects(verifyMarketEntry({entry,root,mode:'production',fetcher:staleOrigin}),/mismatched protocol, Origin/);
  await assert.rejects(verifyMarketEntry({entry:entry.replace('https:','http:'),root,mode:'production',fetcher}),/must use HTTPS/);
});

test('production fixed-ID LAN delivery requires a real isolated document-start HTTP discovery relay',async t=>{
  const base={website:productionChannel,packaged:productionChannel,mode:'production'};
  await assert.rejects(verifyMarketEntry(await fixture(t,{...base,contentScripts:[relayRegistration]})),
    /page-relay|relay/);
  for(const registration of [null,{...relayRegistration,world:'MAIN'},
    {...relayRegistration,run_at:'document_idle'},{...relayRegistration,matches:['https://*/*']},
    {...relayRegistration,js:['agents/other.js']}]){
    await assert.rejects(verifyMarketEntry(await fixture(t,{...base,relay:relayCode,
      contentScripts:registration?[registration]:[]})),/runtime discovery relay/);
  }
  // Remove each required marker in turn from the otherwise valid relay fixture.
  for(const marker of relayMarkers){
    const relay=relayMarkers.filter(value=>value!==marker)
      .map(value=>JSON.stringify(value)).join(';');
    // 'opendesk' also occurs inside every protocol: remove all occurrences for this case.
    await assert.rejects(verifyMarketEntry(await fixture(t,{...base,
      contentScripts:[relayRegistration],relay:marker==='opendesk'?relay.replaceAll('opendesk','missing'):relay})),
      /runtime discovery relay/);
  }
});

test('production fixed-ID LAN delivery accepts the registered relay with all five protocol markers',async t=>{
  const result=await verifyMarketEntry(await fixture(t,{website:productionChannel,
    packaged:productionChannel,mode:'production',contentScripts:[relayRegistration],relay:relayCode}));
  assert.equal(result.mode,'production');
  assert.equal(result.extensionId,productionId);
  assert.equal(result.discovery,undefined);
  assert.equal(result.action,'review');
});

test('quick-install delivery also requires a matching eligible bundled release and a host with quick-install support',async t=>{
  await assert.rejects(verifyMarketEntry(await fixture(t,{quick:true})),/market host/);
  const options=await fixture(t,{quick:true,host:'"INSTALL_BUNDLED_APP"'});
  assert.equal((await verifyMarketEntry(options)).action,'quick-install');
  await writeFile(join(options.root,'official-tools/markdown-workbench/markdown-workbench.opendesk-tool.json'),'different bytes');
  await assert.rejects(verifyMarketEntry(options),/bundled package/);
});
