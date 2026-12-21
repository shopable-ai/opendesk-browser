import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {MARKET_CHANNEL_PATH, MARKET_PROTOCOL, marketExternalConnectable, marketOrigin,verifyDiscoveryRelay} from './market-channel.mjs';
import {validateMarketSubject} from '../src/marketplace/intent.js';
import {appPath, escapeHTML} from '../src/market-site/templates.mjs';
import {OFFICIAL_CATALOG_PATH, officialPackagePath} from '../src/sidebar-tools/official-catalog.js';
import {isPortableSidebarPackage} from '../src/sidebar-tools/recovery/eligibility.js';

async function readJSON(path){
  return JSON.parse(await readFile(path,'utf8'));
}

async function verifyQuickInstall({root,html,route,subject}){
  const sha256=html.match(/<div\b[^>]*\bdata-market-link="install"\s+data-sha256="([a-f0-9]{64})"/)?.[1];
  if(!sha256||!html.includes('data-quick-install href="'+route+'?install=1"'))
    throw Error('The fixed page does not expose this quick-install link');
  const host=await readFile(join(root,'marketplace/market-host.js'),'utf8');
  if(!host.includes('INSTALL_BUNDLED_APP'))throw Error('This extension market host does not support quick-install links');
  const catalog=await readJSON(join(root,OFFICIAL_CATALOG_PATH));
  const release=catalog.apps?.find(row=>row.id===subject.marketId&&row.version===subject.version&&row.sha256===sha256);
  const resource=officialPackagePath(subject.marketId.split('/')[1]);
  if(!release||release.packagePath!==resource||release.remoteCommit)
    throw Error('The quick-install release is missing from the extension bundled catalog');
  const bytes=await readFile(join(root,resource));
  if(bytes.length!==release.bytes||createHash('sha256').update(bytes).digest('hex')!==sha256)
    throw Error('The bundled package does not match the quick-install release');
  const tool=JSON.parse(bytes);
  if(!isPortableSidebarPackage(tool)||tool.taskDelegations?.length)
    throw Error('This release requires an installation review');
}

export async function verifyMarketEntry({entry,root,mode,fetcher=globalThis.fetch}){
  if(!['development','production'].includes(mode))throw Error('Expected development or production mode');
  if(!root)throw Error('Provide the paired browser extension directory');
  const url=new URL(entry);
  const [,marketId,version]=url.pathname.match(/^\/apps\/(opendesk\/[a-z0-9-]+)\/versions\/([\d.]+)\/$/)||[];
  const subject=validateMarketSubject({kind:'app',marketId,version});
  if(url.username||url.password||url.hash||(url.search&&url.search!=='?install=1'))
    throw Error('Use the fixed-version detail URL with only the optional ?install=1');
  marketOrigin(url.origin,mode);
  const get=async target=>{
    const response=await fetcher(target,{redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!response.ok)throw Error('HTTP '+response.status+' for '+target);
    return response;
  };
  const channel=await (await get(new URL('/channel.json',url))).json();
  if(channel?.enabled!==true)throw Error('Website installation is disabled (download-only or unconfigured site)');
  if(channel.mode!==mode)throw Error('Expected '+mode+' but website serves '+channel.mode);
  const runtimeDiscovery=channel.discovery==='runtime-v1';
  // Public readback must identify the actual HTTPS deployment. Existing local
  // fixtures can still use portable production snapshots.
  const portableLocalSite=runtimeDiscovery&&mode==='production'&&url.protocol==='http:';
  if(channel.schema!=='opendesk.market.channel.v1'||channel.protocol!==MARKET_PROTOCOL||
     (!portableLocalSite&&channel.origin!==url.origin)||
     (runtimeDiscovery?channel.extensionId!==null:
       channel.discovery!==undefined||!/^[a-p]{32}$/.test(channel.extensionId)))
    throw Error('Website installation channel has a mismatched protocol, Origin, or extension ID');
  const [manifest,packaged,html]=await Promise.all([
    readJSON(join(root,'manifest.json')),readJSON(join(root,MARKET_CHANNEL_PATH)),get(url).then(response=>response.text())
  ]);
  if(packaged.enabled!==true)
    throw Error('GrayDove '+manifest.version+' has webpage installation disabled in '+root);
  for(const key of ['schema','protocol','mode','enabled','extensionId','discovery']){
    if(packaged[key]!==channel[key])throw Error('Website and packaged installation channels differ in '+key);
  }
  if(!runtimeDiscovery&&packaged.origin!==channel.origin)
    throw Error('Website and packaged installation channels differ in origin');
  if(!isDeepStrictEqual(manifest.externally_connectable,marketExternalConnectable(packaged)))
    throw Error('The Chrome Manifest does not authorize this website Origin');
  if(!html.includes('<meta name="opendesk" content="'+MARKET_PROTOCOL+'">'))
    throw Error('Missing market discovery declaration meta');
  if(/<meta\b[^>]*\sname\s*=\s*["']?(?:opendesk-id|opendesk-market(?:-receiver)?)(?=["'\s/>])/i.test(html))
    throw Error('Market HTML contains a static receiver ID or retired discovery meta');
  if(runtimeDiscovery||mode==='production')
    verifyDiscoveryRelay(manifest,packaged,await readFile(join(root,'agents/page-relay.js'),'utf8'));
  if(runtimeDiscovery){
    const client=await readFile(new URL('../src/market-site/client.js',import.meta.url));
    const revision=createHash('sha256').update(client).digest('hex');
    const clientPath='/client.js?v='+revision;
    if(!html.includes('<script type="module" src="'+clientPath+'"></script>')||
      !client.equals(Buffer.from(await (await get(new URL(clientPath,url))).arrayBuffer())))
      throw Error('Website discovery client differs from the reviewed client source');
  }
  const subjectAttribute='data-subject="'+escapeHTML(JSON.stringify(subject))+'"';
  if(![...html.matchAll(/<button\b[^>]*>/g)].some(([tag])=>tag.includes(subjectAttribute)&&!/\bdisabled\b/.test(tag)))
    throw Error('The website does not serve an installation review button for this fixed release');
  const quick=url.search==='?install=1';
  if(quick)await verifyQuickInstall({root,html,route:appPath({id:marketId,version}),subject});
  return {entry:url.href,mode,action:quick?'quick-install':'review',extensionId:channel.extensionId,discovery:channel.discovery,version:manifest.version};
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const [mode,entry,root,...extra]=process.argv.slice(2);
  try{
    if(!entry||!root||extra.length)
      throw Error('Usage: npm run verify:market-entry -- <development|production> <fixed-version-url> <extension-dir>');
    console.log(JSON.stringify(await verifyMarketEntry({mode,entry,root})));
  }catch(error){
    console.error('Market entry verification failed: '+error.message);
    process.exitCode=1;
  }
}
