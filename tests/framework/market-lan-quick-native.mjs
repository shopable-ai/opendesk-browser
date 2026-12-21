// CHROME_BIN=... node tests/framework/market-lan-quick-native.mjs extensionDir|zip url evidenceDir
// Use the plain version URL for manual review, or append ?install=1 for quick install.
// --standard-zip loads the exact Standard ZIP and also checks a fresh profile with no receiver.
// Optional --cold opens the quick URL at launch and on a same-profile restart.
// Optional --recover uses the published companion ZIP and retries in the original tab.
// Optional --production-recover tests the pinned production directory in an isolated profile.
// Optional --lost-reply uses the published legacy ZIP to verify in-flight input and reload after a lost receipt.
// Optional --import uses the plain version URL and the real Side Panel's local import UI.
// An optional older package path then checks that the fast link requires an upgrade review.
// Optional --browser-upgrade <baselineDir> imports in an isolated old same-ID
// fixture, then loads the candidate in that profile and checks retained data and
// the local-import source boundary before explicit review. This is not a store
// update, and the unprovenanced import must not launch from the market directly.
import assert from 'node:assert/strict';
import {execFile,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,realpath,rm,stat,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {promisify} from 'node:util';
import {isDevelopmentMarketOrigin,isProductionMarketOrigin} from '../../src/marketplace/lan-origin.js';
import {verifyMarketEntry} from '../../scripts/verify-market-entry.mjs';
import {inventory} from '../../scripts/pack-archive.mjs';
import {connect,evaluate} from './sidebar-native-session.mjs';
import {attachVerifiedSidePanel} from './helpers/verified-side-panel-native.mjs';

const [input,url,evidenceDir,mode,...extra]=process.argv.slice(2);
const cold=mode==='--cold';
const productionRecover=mode==='--production-recover';
const recover=mode==='--recover'||productionRecover;
const lostReply=mode==='--lost-reply';
const manualImport=mode==='--import';
const browserUpgrade=mode==='--browser-upgrade';
const standardZip=mode==='--standard-zip';
const previousPackage=manualImport&&extra[0];
const proxy=process.env.OPENDESK_MARKET_TEST_PROXY;
assert.ok(!proxy||/^127\.0\.0\.1:[1-9]\d{0,4}$/.test(proxy));
assert.ok(process.env.CHROME_BIN && input && url && evidenceDir && extra.length<=(manualImport||browserUpgrade?1:0) &&
  (!browserUpgrade||extra.length===1) && (!mode||cold||recover||lostReply||manualImport||browserUpgrade||standardZip),
  'Expected CHROME_BIN and arguments: <extensionDir or zip> url evidenceDir [--standard-zip|--cold|--recover|--production-recover|--lost-reply|--import [olderPackage]|--browser-upgrade baselineDir]');
const address=new URL(url);
const marketOrigin=new URL(address.origin);
assert.ok(standardZip?isProductionMarketOrigin(marketOrigin):isDevelopmentMarketOrigin(marketOrigin),
  'Standard ZIP verification supports HTTPS and local HTTP; legacy fixtures require local HTTP');
const quick=address.search==='?install=1';
assert.ok(!(cold||recover||lostReply||browserUpgrade||standardZip)||quick,'This mode requires a quick-install link');
assert.ok(!lostReply||address.origin==='http://192.168.28.244:43136','Lost-reply instrumentation is scoped to the local 43136 market');
assert.ok(!manualImport||(!quick&&address.port==='43136'),'Import requires the plain 43136 version URL');
const toolId='markdown-workbench';
const marketId='opendesk/'+toolId;
const version='1.0.8';
const detailUrl=address.origin+'/apps/'+marketId+'/versions/'+version+'/';
assert.equal(url,detailUrl+(quick?'?install=1':''));
const companionPath='/downloads/GrayDove-LAN-Quick-43136.zip';
const packagePath='/releases/'+marketId+'/'+version+'/package.opendesk-tool.json';
const releaseSha='5437e732554b4d2840a0906cdb2c57485ea10a61f535f4a27e1cb8abfb96e465';
const legacyZipSha='ef51f726a61fbd3b2af736a5e2533fe23b0d4a88bcbf419e847b22d28bf0793c';
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const run=promisify(execFile);
const jsonFile=async path=>JSON.parse(await readFile(path,'utf8'));
const sourcePath=await realpath(input);
const archiveInput=(await stat(sourcePath)).isFile();
assert.ok(!standardZip||archiveInput,'Provide the final Standard ZIP');
const zip=archiveInput&&!standardZip;
assert.ok(!(recover||lostReply)||productionRecover||zip,'Legacy recovery and lost-reply tests require the downloaded companion ZIP');
assert.ok(!(productionRecover||browserUpgrade)||!zip,'Production recovery and browser upgrade require an independent production fixture directory');

async function marketAsset(path){
  const proxyArgs=proxy?['--proxy','http://'+proxy,'--noproxy','']:['--noproxy','*'];
  const {stdout}=await run('curl',['--disable','--fail','--silent','--show-error','--max-time','20',
    ...proxyArgs,address.origin+path],{encoding:'buffer',maxBuffer:32*1024*1024});
  return stdout;
}

async function until(read,label,timeout=20000){
  const end=Date.now()+timeout;
  let last;
  while(Date.now()<end){
    try{const value=await read();if(value)return value;}catch(error){last=error;}
    await delay(100);
  }
  throw Error('Timed out waiting for '+label,{cause:last});
}

const receiverNames=['opendesk-id','opendesk-market-receiver'];
const advertised=`[...document.querySelectorAll('head meta[name="opendesk-id"], head meta[name="opendesk-market-receiver"]')]
  .map(meta=>({name:meta.name,id:meta.content}))`;
function assertReceiver(meta,id){
  assert.ok(meta.length>0,'Expected a receiver advertisement');
  assert.equal(new Set(meta.map(row=>row.name)).size,meta.length,'Duplicate receiver advertisement');
  assert.ok(meta.every(row=>receiverNames.includes(row.name)&&row.id===id),'Unexpected receiver advertisement');
  if(report.companionZip?.sha256===legacyZipSha)
    assert.ok(meta.some(row=>row.name==='opendesk-market-receiver'),'The published companion advertises the legacy receiver alias');
}

function recoveryControls(){
  const control=name=>{
    const node=document.querySelector('[data-'+name+']');
    return node&&{tag:node.tagName,href:node.getAttribute('href'),role:node.getAttribute('role'),
      ariaDisabled:node.getAttribute('aria-disabled'),text:node.innerText.trim(),
      visible:node.checkVisibility({visibilityProperty:true,opacityProperty:true}),
      hidden:node.hidden,disabled:node.disabled??false};
  };
  return {section:control('connection-recovery'),retry:control('connection-retry'),package:control('package-download'),
    importHelp:control('package-import-help'),quick:control('quick-install'),check:control('check-quick-install')};
}

function assertQuickLink(link,href,label){
  assert.deepEqual(link,{tag:'A',href,role:'link',ariaDisabled:href===null?'true':null,
    text:'自动安装',visible:true,hidden:false,disabled:false},label);
}

function legacyRecoveryInstructions(){
  const links=[...document.querySelectorAll('a[href]')].map(link=>link.getAttribute('href'));
  const oldLinks=['graydove-lan-quick','#lan-companion','chrome://extensions'];
  const oldCopy=['解压','开发者模式','chrome://extensions','局域网版 GrayDove'];
  return {links:links.filter(href=>oldLinks.some(fragment=>href.toLowerCase().includes(fragment))),
    text:oldCopy.filter(fragment=>document.body.innerText.includes(fragment))};
}

// Keep the actual page and native transaction. Gate channel delivery before the
// request and drop only the real install callback in this test tab.
function observeLegacyRequests(quickUrl,receiver,dropReply){
  if(window.top!==window||location.href!==quickUrl)return;
  const state=window.__marketNativeRequests={messages:[],droppedReply:null,channelReads:0};
  const gate=dropReply?new Promise(resolve=>{state.release=resolve;}):null;
  const fetchChannel=window.fetch;
  window.fetch=async function(resource,...options){
    if(resource!=='/channel.json'||++state.channelReads!==1)return fetchChannel.call(this,resource,...options);
    await gate;
    const runtime=window.chrome.runtime;
    const send=runtime.sendMessage;
    runtime.sendMessage=function(id,message,callback){
      if(id!==receiver||message?.protocol!=='opendesk.market.intent.v1')return send.apply(this,arguments);
      state.messages.push({action:message.action,sha256:message.sha256});
      if(!dropReply||message.action!=='INSTALL_BUNDLED_APP')return send.apply(this,arguments);
      return send.call(this,id,message,response=>{state.droppedReply=response;});
    };
    return fetchChannel.call(this,resource,...options);
  };
}

const report={url,cold,recover,productionRecover,lostReply,passed:false};
let extension,manifest,channel,workerSha,importCandidate;
let standardProduction=false;
let parsedScripts=[];
async function prepare(scratch){
  if(standardZip){
    const frozen=join(scratch,'standard.zip');
    await cp(sourcePath,frozen);
    const archive=inventory(frozen);
    report.standardZip={path:sourcePath,sha256:archive.zipSha256,bytes:archive.bytes,version:archive.manifest.version};
    assert.equal(archive.edition.edition,'standard');
    assert.equal(archive.marketChannel.mode,'production');
    assert.equal(archive.marketChannel.enabled,true);
    assert.equal(archive.marketChannel.discovery,'runtime-v1');
    assert.equal(archive.marketChannel.lanReleases,undefined);
    await run('unzip',['-q',frozen,'-d',join(scratch,'extension')]);
  }
  if(zip){
    assert.equal(address.port,'43136','The published companion is specific to market 43136');
    const local=await readFile(sourcePath);
    const published=await marketAsset(companionPath);
    assert.equal(sha256(local),sha256(published),'Local ZIP must match the exact companion download');
    report.companionZip={path:sourcePath,url:address.origin+companionPath,sha256:sha256(published)};
    if(lostReply)assert.equal(report.companionZip.sha256,legacyZipSha,'Lost-reply mode expects the legacy Chrome messaging transport');
    const verifiedZip=join(scratch,'companion.zip');
    await writeFile(verifiedZip,local);
    await run('unzip',['-q',verifiedZip,'-d',scratch]);
  }
  extension=await realpath(archiveInput?join(scratch,'extension'):sourcePath);
  report.extension=extension;
  assert.ok(!extension.includes(','),'Chrome accepts comma-separated extension paths');
  channel=await jsonFile(join(extension,'marketplace/channel.json'));
  manifest=await jsonFile(join(extension,'manifest.json'));
  assert.ok(['development','production'].includes(channel.mode));
  const pinnedProduction=channel.mode==='production'&&channel.discovery===undefined;
  standardProduction=channel.mode==='production'&&channel.discovery==='runtime-v1'&&!channel.lanReleases;
  assert.ok(!(productionRecover||browserUpgrade)||pinnedProduction,'Production recovery and browser upgrade must use a pinned production channel');
  if(pinnedProduction){
    assert.equal(channel.enabled,true);
    assert.equal(channel.origin,address.origin);
    assert.ok(isProductionMarketOrigin(new URL(channel.origin)));
    assert.match(channel.extensionId,/^[a-p]{32}$/);
    assert.ok(manifest.key,'Use a separate test copy with the public store manifest key');
    const identity=createHash('sha256').update(Buffer.from(manifest.key,'base64')).digest('hex').slice(0,32)
      .replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));
    assert.equal(identity,channel.extensionId,'Production fixture must retain its configured extension identity');
    assert.ok(manifest.externally_connectable?.matches?.includes(address.origin+'/*'));
  }else{
    assert.equal(channel.discovery,'runtime-v1');
    assert.equal(channel.extensionId,null);
  }
  report.extensionChannel={mode:channel.mode,enabled:channel.enabled,discovery:channel.discovery,origin:channel.origin,
    extensionId:channel.extensionId,version:manifest.version};
  if(standardProduction){
    report.entryCheck=await verifyMarketEntry({entry:url,mode:'production',root:extension});
    report.siteChannel=JSON.parse(await marketAsset('/channel.json'));
  }else if(channel.mode==='production'&&!pinnedProduction){
    assert.equal(address.port,'43136');
    assert.equal(manifest.version,'2.0.10');
    assert.equal(channel.enabled,true);
    assert.equal(channel.origin,address.origin);
    assert.ok(manifest.externally_connectable?.matches?.includes(address.origin+'/*'));
    const pin=channel.lanReleases?.[marketId+'@'+version];
    assert.equal(pin?.sha256,releaseSha);
    const bytes=await readFile(join(extension,'official-tools',toolId,toolId+'.opendesk-tool.json'));
    assert.equal(bytes.length,pin.bytes);
    assert.equal(sha256(bytes),releaseSha);
    report.releasePin=pin;
    const site=JSON.parse(await marketAsset('/channel.json'));
    assert.deepEqual([site.mode,site.discovery,site.origin,site.enabled,site.extensionId],
      ['development','runtime-v1',address.origin,true,null]);
    report.siteChannel=site;
  }
  assert.ok(!zip||channel.mode==='production','Expected the production companion ZIP');
  if(zip||pinnedProduction||standardProduction){
    if(pinnedProduction){
      report.siteChannel=JSON.parse(await marketAsset('/channel.json'));
      assert.equal(report.siteChannel.origin,channel.origin);
      assert.equal(report.siteChannel.enabled,true);
      assert.equal(report.siteChannel.protocol,channel.protocol);
    }
    const build=JSON.parse(await marketAsset('/site-build.json'));
    const client=await marketAsset('/client.js');
    assert.equal(build.schema,'opendesk.market.build.v1');
    assert.match(build.buildId,/^[a-f0-9]{64}$/);
    assert.deepEqual(build.channel,report.siteChannel);
    assert.equal(sha256(client),build.files.find(row=>row.path==='client.js')?.sha256);
    report.siteBuildId=build.buildId;
    report.siteClientSha256=sha256(client);
  }
  workerSha=sha256(await readFile(join(extension,manifest.background.service_worker)));
  if(manualImport||browserUpgrade){
    const published=await marketAsset(packagePath);
    assert.equal(sha256(published),releaseSha,'HTTP application package must match the fixed release pin');
    const bytes=previousPackage?await readFile(previousPackage):published;
    const tool=JSON.parse(bytes);
    assert.equal(tool.id,toolId);
    assert.match(tool.version,/^[0-9]+[.][0-9]+[.][0-9]+$/);
    if(previousPackage)assert.notEqual(tool.version,version,'Supply a different installed version for upgrade review');
    else assert.equal(tool.version,version);
    const file=join(scratch,toolId+'-'+tool.version+'.opendesk-tool.json');
    await writeFile(file,bytes,{flag:'wx'});
    importCandidate={file,tool};
    report.import={source:previousPackage?await realpath(previousPackage):address.origin+packagePath,
      version:tool.version,sha256:sha256(bytes),bytes:bytes.length};
  }
}
async function exercise(client,port,restart,withoutReceiver){
  const attachTarget=async targetId=>(await client.send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  const read=(session,expression)=>evaluate(client,expression,session);
  const targets=async()=> (await client.send('Target.getTargets')).targetInfos;
  const target=(type,match)=>until(async()=> (await targets()).find(row=>row.type===type && match(row.url)),type);
  const pointer=async (session,position)=>{
    for(const type of ['mousePressed','mouseReleased'])
      await client.send('Input.dispatchMouseEvent',{type,...position,button:'left',clickCount:1},session);
  };
  async function shot(session,name){
    const {data}=await client.send('Page.captureScreenshot',{format:'png'},session);
    await writeFile(join(evidenceDir,name+'.png'),Buffer.from(data,'base64'));
  }
  async function click(session,selector,owner=session){
    const position=await until(()=>read(session,`(()=>{
      const node=document.querySelector(${JSON.stringify(selector)});
      if(!node || node.disabled || node.hidden)return;
      node.scrollIntoView({block:'center',behavior:'instant'});
      const r=node.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(node.contains(document.elementFromPoint(x,y)))return {x,y};
    })()`),selector);
    if(owner!==session){
      const offset=await until(()=>read(owner,`(()=>{
        const frame=document.querySelector('iframe[title*="Markdown 工作台"]');
        const r=frame.getBoundingClientRect();
        const x=r.x+frame.clientLeft,y=r.y+frame.clientTop;
        if(document.elementFromPoint(x+${position.x},y+${position.y})===frame)return {x,y};
      })()`),'unobstructed Markdown frame');
      position.x+=offset.x;position.y+=offset.y;
    }
    await pointer(owner,position);
  }

  const tab=await target('page',href=>href===(cold?url:'about:blank'));
  const page=await attachTarget(tab.targetId);
  await client.send('Page.enable',{},page);
  const controls=()=>read(page,'('+recoveryControls.toString()+')()');
  const quickHref=address.pathname+'?install=1';
  const pageStatus=()=>read(page,`(()=>{
      const node=document.querySelector('[data-market-link-status]');
      if(!node||node.hidden)return;
      return {url:location.href,state:node.dataset.state,text:node.innerText,timeOrigin:performance.timeOrigin,
        navigation:performance.getEntriesByType('navigation')[0]?.type,meta:${advertised},
        code:document.querySelector('#handoff-code')?.textContent,
        releaseSha:document.querySelector('[data-market-link="install"]')?.dataset.sha256};
    })()`);
  const terminalReceipt=(name,previous=0,ignore)=>until(async()=>{
    const result=await pageStatus();
    if(!(result?.timeOrigin>previous)||!['success','error'].includes(result.state))return;
    if(ignore&&result.timeOrigin===ignore.timeOrigin&&result.state===ignore.state&&result.text===ignore.text)return;
    return result;
  },name);
  const navigate=async href=>{
    const navigation=await client.send('Page.navigate',{url:href},page);
    assert.equal(navigation.errorText,undefined);
  };
  async function missingReceiver(){
    const failure=await terminalReceipt('missing receiver');
    return {failure,controls:await controls(),
      legacyInstructions:await read(page,'('+legacyRecoveryInstructions.toString()+')()')};
  }
  function assertMissingReceiver({failure,controls,legacyInstructions}){
    assert.equal(failure.url,url);
    assert.equal(failure.state,'error',failure.text);
    assert.equal(failure.code?.trim(),'E_NO_RECEIVER');
    assert.deepEqual(failure.meta,[]);
    const recoveryMessage=standardProduction
      ?'当前窗口未连接到 OpenDesk Browser（GrayDove）浏览器扩展。'
      :'未连接到当前 Chrome 资料中的 GrayDove。请确认已启用 GrayDove。如有正式更新，请通过原安装渠道更新后重试。';
    assert.ok(failure.text.trim().startsWith(recoveryMessage),failure.text);
    assert.doesNotMatch(failure.text,/下载此版本应用包|手动导入/);
    assert.deepEqual(legacyInstructions,{links:[],text:[]});
    const {section,retry,package:pkg,importHelp,quick:quickAction}=controls;
    assert.ok(section?.visible&&!section.hidden,'Expected visible connection recovery');
    for(const [link,href] of [[pkg,packagePath],[importHelp,'/how-to-install/#import-package']]){
      assert.equal(link?.tag,'A');
      assert.equal(link.href,href);
      assert.equal(link.visible,false,href);
    }
    assertQuickLink(quickAction,quickHref,'recoverable missing receiver');
    assert.equal(retry?.tag,'BUTTON');
    assert.ok(retry.visible&&!retry.disabled);
    assert.equal(retry.text,'重新连接并重试');
  }
  report.browser=(await client.send('Browser.getVersion')).product;
  const workerPath='/'+manifest.background.service_worker;
  if(withoutReceiver){
    await navigate(url);
    report.noReceiver=await missingReceiver();
    await shot(page,'no-receiver');
    assertMissingReceiver(report.noReceiver);
    assert.equal(report.noReceiver.failure.releaseSha,releaseSha);
    assert.equal(sha256(await marketAsset(packagePath)),releaseSha,'Manual import must offer the same fixed release');
    const workerUrl='chrome-extension://'+report.extensionId+workerPath;
    assert.ok(!(await targets()).some(row=>row.type==='service_worker'&&row.url===workerUrl),'Standard ZIP worker present in receiver-free profile');
    return;
  }
  async function attachWorker(expectedId){
    const worker=await target('service_worker',href=>href.startsWith('chrome-extension://')&&href.endsWith(workerPath)&&
      (!expectedId||new URL(href).hostname===expectedId));
    const session=await attachTarget(worker.targetId);
    await client.send('Runtime.enable',{},session);
    await client.send('Runtime.runIfWaitingForDebugger',{},session);
    const identity=await until(()=>read(session,`(async()=>{
      const runtime=globalThis.chrome?.runtime;
      if(!runtime?.id)return;
      const response=await fetch(runtime.getURL(${JSON.stringify(workerPath)}));
      if(!response.ok)throw Error('Unable to read extension worker asset');
      const digest=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
      return {id:runtime.id,version:runtime.getManifest().version,sha256:Array.from(new Uint8Array(digest),
        byte=>byte.toString(16).padStart(2,'0')).join('')};
    })()`),'loaded extension runtime');
    assert.deepEqual(identity,{id:new URL(worker.url).hostname,version:manifest.version,sha256:workerSha});
    return {session,identity};
  }
  const loaded=await attachWorker(restart?report.extensionId:undefined);
  let sw=loaded.session;
  const extensionId=loaded.identity.id;
  if(channel.mode==='production'&&channel.enabled&&channel.discovery===undefined)assert.equal(extensionId,channel.extensionId);
  if(browserUpgrade)assert.equal(extensionId,report.browserUpgrade.extensionId);
  if(restart)assert.equal(extensionId,report.extensionId);
  report.extensionId=extensionId;
  if(!restart)report.loadedExtension=loaded.identity;
  else if(browserUpgrade)report.browserUpgrade.loadedCandidate=loaded.identity;
  if(standardProduction){
    const loadedChannel=await read(sw,"fetch(chrome.runtime.getURL('marketplace/channel.json'),{cache:'no-store'}).then(response=>response.json())");
    assert.deepEqual(loadedChannel,channel,'Running extension does not serve the tested production channel');
  }
  if(browserUpgrade){
    const loadedChannel=await read(sw,"fetch(chrome.runtime.getURL('marketplace/channel.json'),{cache:'no-store'}).then(response=>response.json())");
    report.browserUpgrade[restart?'candidateChannel':'baselineChannel']=loadedChannel;
    assert.deepEqual(loadedChannel,channel,'Loaded extension assets must match the selected fixture');
    await client.send('Debugger.enable',{},sw);
    const script=await until(()=>parsedScripts.find(row=>row.sessionId===sw&&row.url.endsWith('/marketplace/market-host.js')),
      'executed market host script');
    const {scriptSource}=await client.send('Debugger.getScriptSource',{scriptId:script.scriptId},sw);
    const executed=sha256(scriptSource);
    const expected=sha256(await readFile(join(extension,'marketplace/market-host.js')));
    report.browserUpgrade[restart?'candidateHostScript':'baselineHostScript']={executed,expected};
    assert.equal(executed,expected,'Executed market host code must match the selected fixture');
    await client.send('Debugger.disable',{},sw);
  }
  const records=()=>read(sw,`chrome.storage.local.get('opendesk.sidebar-tools.installed.v1').then(store=>
    (store['opendesk.sidebar-tools.installed.v1']??[]).filter(row=>row.id===${JSON.stringify(toolId)})
      .map(({id,version})=>({id,version})))`);
  async function snapshot(){
    const stored=await read(sw,`(async()=>{
      const keys={installed:'opendesk.sidebar-tools.installed.v1',operations:'opendesk.market.operations.v1',
        provenance:'opendesk.market.provenance.v1',epoch:'opendesk.sidebar-tools.revocation-epochs.v1'};
      const id=${JSON.stringify(toolId)};
      const values=await chrome.storage.local.get(Object.values(keys));
      return {packages:(values[keys.installed]??[]).filter(row=>row.id===id),
        operations:Object.entries(values[keys.operations]??{}).filter(([,row])=>row.toolId===id)
          .map(([operationId,row])=>({operationId,...row})),
        provenance:values[keys.provenance]?.[id]??null,epoch:values[keys.epoch]?.[id]??null};
    })()`);
    return {...stored,packages:stored.packages.map(record=>({id:record.id,version:record.version,
      storedSha256:sha256(JSON.stringify(record))}))};
  }
  if(!cold&&!restart){
    report.before=await records();
    assert.deepEqual(report.before,[]);
    report.beforeInstall=await snapshot();
    assert.deepEqual(report.beforeInstall,{packages:[],operations:[],provenance:null,epoch:null});
  }
  if(browserUpgrade&&restart){
    report.browserUpgrade.afterStartup=await snapshot();
    assert.deepEqual(report.browserUpgrade.afterStartup,report.beforeRestart,'Same-ID browser upgrade must preserve stored installation before visiting the market');
  }
  async function receipt(name,expected,previous,ignore){
    const result=await terminalReceipt(name,previous,ignore);
    report[name]=result;
    result.records=await records();
    result.quick=(await controls()).quick;
    await shot(page,name);
    assert.equal(result.url,url);
    assert.equal(result.state,'success',result.text);
    assert.match(result.text,expected);
    assertQuickLink(result.quick,null,name+' automatic install link');
    assert.deepEqual(result.records,[{id:toolId,version}]);
    assertReceiver(result.meta,extensionId);
    if(channel.mode==='production')assert.equal(result.releaseSha,releaseSha);
    if(standardProduction)assert.deepEqual(result.meta,[{name:'opendesk-id',id:extensionId}]);
    return result;
  }
  if(lostReply){
    const observeRequests=drop=>client.send('Page.addScriptToEvaluateOnNewDocument',{
      source:'('+observeLegacyRequests.toString()+')('+JSON.stringify(url)+','+JSON.stringify(extensionId)+','+drop+')'
    },page);
    const requests=()=>read(page,'(()=>{const state=window.__marketNativeRequests; if(!state)return;'+
      'const {messages,droppedReply,channelReads}=state; return {messages,droppedReply,channelReads};})()');
    const {identifier}=await observeRequests(true);
    await navigate(detailUrl);
    await until(async()=> (await controls()).quick,'automatic link on the detail page');
    report.lostReplyDetail=(await controls()).quick;
    assertQuickLink(report.lostReplyDetail,quickHref,'lost-reply entry');
    await click(page,'[data-quick-install]');
    const pending=await until(async()=>{
      const status=await pageStatus();
      return status?.state==='pending'&&(await requests())?.channelReads===1&&status;
    },'pending quick install with channel request held');
    const evidence=report.lostReplyProbe={pending,quick:(await controls()).quick};
    assert.equal(pending.url,url);
    assertQuickLink(evidence.quick,null,'in-flight automatic install');
    await shot(page,'quick-in-flight');

    const position=await read(page,'('+function(){
      const link=document.querySelector('[data-quick-install]');
      link.scrollIntoView({block:'center',behavior:'instant'});
      const {x,y,width,height}=link.getBoundingClientRect();
      const center={x:x+width/2,y:y+height/2};
      return {...center,width,height,hitLink:link.contains(document.elementFromPoint(center.x,center.y)),
        pointerEvents:getComputedStyle(link).pointerEvents};
    }.toString()+')()');
    assert.ok(position.width>0&&position.height>0,'Automatic install has visible geometry while pending');
    assert.ok(position.hitLink||position.pointerEvents==='none','Pointer must hit the link or be blocked by its CSS');
    evidence.pointer=position;
    await pointer(page,{x:position.x,y:position.y});
    const assertStillPending=async input=>{
      const status=await pageStatus();
      assert.equal(status?.url,pending.url,input);
      assert.equal(status?.timeOrigin,pending.timeOrigin,input);
      assert.equal(status?.state,'pending',input);
      const observed=await requests();
      assert.equal(observed?.channelReads,1,input);
      assert.deepEqual(observed.messages,[],input);
    };
    await assertStillPending('pointer activation');
    evidence.keyboardFocus=await read(page,'('+function(){
      document.activeElement?.blur();
      const link=document.querySelector('[data-quick-install]');
      link.focus();
      if(document.activeElement===link)return 'automatic-install';
      return document.activeElement===document.body?'body':'other';
    }.toString()+')()');
    assert.ok(['body','automatic-install'].includes(evidence.keyboardFocus),'Enter must not target an unrelated control');
    for(const type of ['keyDown','keyUp'])
      await client.send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13},page);
    await assertStillPending('keyboard activation');
    assert.deepEqual(await snapshot(),report.beforeInstall,'Blocked input must leave the store empty');
    await read(page,'window.__marketNativeRequests.release()');

    await until(async()=> (await requests())?.droppedReply,'real companion install callback');
    evidence.requestsBeforeReload=await requests();
    assert.equal(evidence.requestsBeforeReload.droppedReply.status,'INSTALLED');
    const sent=action=>({action,sha256:releaseSha});
    const quickMessages=observed=>observed.messages.filter(message=>message.action!=='PROBE');
    evidence.unknown=await terminalReceipt('install timeout after discarding one callback');
    evidence.unknownControls=await controls();
    evidence.beforeReload=await snapshot();
    await shot(page,'quick-outcome-unknown');
    assert.equal(evidence.unknown.url,url);
    assert.equal(evidence.unknown.timeOrigin,pending.timeOrigin);
    assert.equal(evidence.unknown.state,'error');
    assert.equal(evidence.unknown.code?.trim(),'E_CONNECT_TIMEOUT');
    assertQuickLink(evidence.unknownControls.quick,null,'unknown install outcome');
    assert.ok(evidence.unknownControls.check?.visible&&!evidence.unknownControls.check.disabled);
    assert.equal(evidence.beforeReload.operations.length,1);
    assert.equal(evidence.beforeReload.operations[0].state,'succeeded');
    evidence.requestsBeforeReload=await requests();
    assert.deepEqual(quickMessages(evidence.requestsBeforeReload),[sent('INSTALL_BUNDLED_APP')]);

    await client.send('Page.removeScriptToEvaluateOnNewDocument',{identifier},page);
    await observeRequests(false);
    await client.send('Page.reload',{},page);
    await receipt('checkedAfterLostReply',/安装完成。/,pending.timeOrigin);
    evidence.requestsAfterReload=await requests();
    assert.deepEqual(quickMessages(evidence.requestsAfterReload),[sent('CHECK_BUNDLED_INSTALL')]);
    evidence.afterReload=await snapshot();
    assert.deepEqual(evidence.afterReload,evidence.beforeReload,'Reload must reconcile the original transaction');
    return;
  }
  if(manualImport||(browserUpgrade&&!restart)){
    const importUrl=detailUrl+'?download=1';
    await navigate(importUrl);
    await until(()=>read(page,`location.href===${JSON.stringify(importUrl)} && document.readyState==='complete'`),'fixed version page');
    const advertisedPackage=await read(page,`({
      sha256:document.querySelector('[data-market-link="install"]')?.dataset.sha256,
      path:document.querySelector('[data-package-download]:not([hidden])')?.getAttribute('href')
    })`);
    assert.deepEqual(advertisedPackage,{sha256:releaseSha,path:packagePath});
    const actionTab=await until(async()=> (await client.send('Target.getTargets',
      {filter:[{type:'tab',exclude:false},{exclude:true}]})).targetInfos.find(row=>row.url===importUrl),'Chrome toolbar action tab');
    await until(()=>read(sw,'chrome.sidePanel.getPanelBehavior().then(config=>config.openPanelOnActionClick)'),
      'extension toolbar action opens Side Panel');
    await client.send('Target.activateTarget',{targetId:actionTab.targetId});
    await client.send('Extensions.triggerAction',{id:extensionId,targetId:actionTab.targetId});
    const {session:panel,context}=await attachVerifiedSidePanel({client,extensionId,attachTarget,evaluate:read,until});
    report.import.panel=context;
    await click(panel,'#tab-tools');
    if(await read(panel,'document.querySelector("#extension-center-menu").hidden'))await click(panel,'#extension-center-more');
    await click(panel,'#extension-center-import');
    await until(()=>read(panel,'document.querySelector("#sidebar-tool-file")?.getClientRects().length'),'local package file input');
    await client.send('DOM.enable',{},panel);
    const {root}=await client.send('DOM.getDocument',{depth:1},panel);
    const {nodeId}=await client.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#sidebar-tool-file'},panel);
    assert.ok(nodeId,'Missing package file input DOM node');
    await client.send('DOM.setFileInputFiles',{nodeId,files:[importCandidate.file]},panel);
    report.import.review=await until(()=>read(panel,`(()=>{
      const preview=document.querySelector('#sidebar-tool-preview');
      const install=document.querySelector('#sidebar-tool-install');
      if(!preview?.getClientRects().length||!install||install.disabled)return;
      return {title:document.querySelector('#sidebar-tool-preview-title').textContent,
        version:document.querySelector('#sidebar-tool-preview-version').textContent,button:install.innerText};
    })()`),'review of the selected local package');
    assert.deepEqual([report.import.review.title,report.import.review.version],[importCandidate.tool.title,'v'+importCandidate.tool.version]);
    assert.match(report.import.review.button,/确认安装/);
    report.import.beforeConfirm=await snapshot();
    assert.deepEqual(report.import.beforeConfirm,report.beforeInstall,'Selecting the file must leave installation unchanged');
    await shot(panel,'import-review');
    await click(panel,'#sidebar-tool-install');
    const installed=await until(()=>read(sw,`chrome.storage.local.get('opendesk.sidebar-tools.installed.v1').then(store=>
      (store['opendesk.sidebar-tools.installed.v1']??[]).find(row=>row.id===${JSON.stringify(toolId)}))`),'imported package committed');
    assert.deepEqual(installed,importCandidate.tool,'Installed package must match the selected JSON');
    await until(()=>read(panel,`!document.querySelector('#sidebar-tool-import')?.getClientRects().length`),'import review closed');
    report.import.installed=await snapshot();
    assert.equal(report.import.installed.packages.length,1);
    assert.equal(report.import.installed.provenance,null);
    assert.deepEqual(report.import.installed.operations,[]);
    await shot(panel,'import-installed');
    if(previousPackage){
      const upgradeUrl=detailUrl+'?install=1';
      await navigate(upgradeUrl);
      const receipt=await terminalReceipt('existing version needs review');
      report.upgrade={receipt,quick:(await controls()).quick};
      assert.equal(receipt.url,upgradeUrl);
      assert.equal(receipt.state,'error',receipt.text);
      assert.equal(receipt.code,'E_REVIEW_REQUIRED');
      assertQuickLink(report.upgrade.quick,null,'upgrade review required');
      assert.equal(await read(page,'document.querySelector("[data-open-quick-install]").hidden'),true);
      assert.deepEqual(await snapshot(),report.import.installed,'A fast link must preserve the older install');
      await shot(page,'upgrade-required');
      await click(page,'#open-review');
      report.upgrade.review=await until(()=>read(panel,
        'document.querySelector(".od-market-install-sheet[data-phase=review]")?.innerText'),'upgrade review');
      assert.ok(report.upgrade.review.includes(importCandidate.tool.version)&&report.upgrade.review.includes(version));
      report.upgrade.unconfirmed=await snapshot();
      assert.deepEqual(report.upgrade.unconfirmed,report.import.installed,'Opening review must leave the older package untouched');
      await shot(panel,'upgrade-review');
    }
    if(browserUpgrade)report.beforeRestart=await snapshot();
    return;
  }
  let retryFailure;
  if(recover){
    const {targetId:manager}=await client.send('Target.createTarget',{url:'chrome://extensions/'});
    const settings=await attachTarget(manager);
    const toggle=async enabled=>{
      const position=()=>read(settings,`(()=>{
        const list=document.querySelector('extensions-manager')?.shadowRoot
          ?.querySelector('extensions-item-list')?.shadowRoot;
        const item=[...list?.querySelectorAll('extensions-item')??[]].find(row=>row.id===${JSON.stringify(extensionId)});
        const toggle=item?.shadowRoot?.querySelector('#enableToggle');
        if(!toggle||toggle.disabled)return;
        toggle.scrollIntoView({block:'center',behavior:'instant'});
        const rect=toggle.getBoundingClientRect();
        if(rect.width&&rect.height)return {checked:toggle.checked,x:rect.x+rect.width/2,y:rect.y+rect.height/2};
      })()`);
      await client.send('Target.activateTarget',{targetId:manager});
      const {checked,x,y}=await until(position,'Chrome extension manager toggle for '+extensionId);
      assert.equal(checked,!enabled,'Expected a real change in Chrome extension enablement');
      await pointer(settings,{x,y});
      await until(async()=> (await position())?.checked===enabled,'Chrome extension enabled='+enabled);
      await client.send('Target.activateTarget',{targetId:tab.targetId});
    };
    await client.send('Target.detachFromTarget',{sessionId:sw});
    await toggle(false);
    const workerUrl='chrome-extension://'+extensionId+workerPath;
    await until(async()=> !(await targets()).some(row=>row.type==='service_worker'&&row.url===workerUrl),
      'companion worker stopped after disabling');
    await navigate(detailUrl);
    report.recovery={targetId:tab.targetId,disabled:true};
    report.recovery.initial=await until(async()=>{
      if(await read(page,'location.href')!==detailUrl)return;
      const state=await controls();
      return state.section&&state;
    },'connection recovery markup on the clean detail page');
    assert.equal(report.recovery.initial.section.hidden,true);
    assert.equal(report.recovery.initial.section.visible,false);
    assertQuickLink(report.recovery.initial.quick,quickHref,'clean detail page');
    await click(page,'[data-quick-install]');
    Object.assign(report.recovery,await missingReceiver());
    await shot(page,'missing-companion');
    assertMissingReceiver(report.recovery);
    const failed=report.recovery.failure;
    assert.ok(!(await targets()).some(row=>row.type==='service_worker'&&row.url===workerUrl));
    await toggle(true);
    await client.send('Target.closeTarget',{targetId:manager});
    report.recovery.enabled=true;
    const beforeRetry=await pageStatus();
    assert.equal(beforeRetry.url,url);
    assert.equal(beforeRetry.timeOrigin,failed.timeOrigin);
    assert.equal(beforeRetry.code,failed.code);
    await click(page,'[data-connection-recovery] [data-connection-retry]');
    retryFailure=failed;
    const reenabled=await attachWorker(extensionId);
    sw=reenabled.session;
    report.recovery.reenabledExtension=reenabled.identity;
  }else if(!cold){
    await navigate(url);
  }
  let openBefore;
  if(restart){
    openBefore=await receipt('restart',/应用已安装。/);
  }else if(quick){
    openBefore=await receipt('installed',/安装完成。/,0,retryFailure);
    report.installedIdentity=await snapshot();
    assert.equal(report.installedIdentity.provenance?.marketId,marketId);
    assert.equal(report.installedIdentity.provenance?.version,version);
    assert.equal(report.installedIdentity.provenance?.sha256,openBefore.releaseSha);
    assert.equal(report.installedIdentity.operations.length,1);
    const [operation]=report.installedIdentity.operations;
    assert.equal(operation.state,'succeeded');
    assert.equal(operation.sha256,openBefore.releaseSha);
    if(recover){
      report.recovery.afterTarget=(await client.send('Target.getTargetInfo',{targetId:tab.targetId})).targetInfo;
      assert.equal(report.recovery.afterTarget.targetId,tab.targetId);
      assert.equal(report.recovery.afterTarget.url,url);
      report.recovery.after=await controls();
      assert.equal(report.recovery.after.section?.hidden,true);
      assert.equal(report.recovery.after.section?.visible,false);
      assert.equal(report.recovery.after.package?.visible,false);
      assertQuickLink(report.recovery.after.quick,null,'successful recovery');
    }
  }
  if(quick){
    report.panelBeforeOpen=await read(sw,"chrome.runtime.getContexts({contextTypes:['SIDE_PANEL']})");
    assert.deepEqual(report.panelBeforeOpen,[]);
    if(standardProduction){
      report.openAction=await read(page,'document.querySelector("[data-open-quick-install]")?.innerText.trim()');
      assert.equal(report.openAction,'在侧边栏打开');
    }
    await click(page,'[data-open-quick-install]');
  }else{
    await until(()=>read(page,`document.readyState==='complete' && (${advertised}).length`),'detail and receiver meta ready');
    assert.equal(await read(page,'location.href'),url);
    report.advertisements=await read(page,advertised);
    assertReceiver(report.advertisements,extensionId);
    report.detailQuick=(await controls()).quick;
    assertQuickLink(report.detailQuick,quickHref,'plain review detail page');
    assert.deepEqual(await records(),[]);
    await click(page,'#open-review');
  }
  const {session:panel,context,target:panelTarget}=await attachVerifiedSidePanel({
    client,extensionId,attachTarget,evaluate:read,until
  });
  if(restart)report.panelAfterRestart=context;
  else report.panel=context;
  if(quick){
    const opened=await until(async()=>{
      const result=await pageStatus();
      return result?.timeOrigin===openBefore.timeOrigin&&result.text!==openBefore.text&&result;
    },'page receipt after opening the real Side Panel');
    report[restart?'openedAfterRestart':'opened']=opened;
    assert.equal(opened.state,'success',opened.text);
    if(browserUpgrade){
      const upgrade=report.browserUpgrade;
      upgrade.marketLaunch='BLOCKED_LOCAL_IMPORT_WITHOUT_MARKET_PROVENANCE';
      assert.match(opened.text,/当前来源的所选固定版本未安装/);
      upgrade.afterBlockedOpen=await snapshot();
      assert.deepEqual(upgrade.afterBlockedOpen,report.beforeRestart,'Blocked source navigation must preserve the imported installation');
      await shot(page,'local-source-blocked');
      // A settled quick request deliberately disables a second install action.
      // Enter the same immutable version's plain review URL for a fresh review.
      await navigate(detailUrl);
      await until(()=>read(page,`location.href===${JSON.stringify(detailUrl)} && document.readyState==='complete' && (${advertised}).length`),
        'same fixed version manual review entry');
      upgrade.reviewUrl=await read(page,'location.href');
      await click(page,'#open-review');
      upgrade.review=await until(()=>read(panel,
        'document.querySelector(".od-market-install-sheet[data-phase=review]")?.innerText'),'review of retained local import');
      assert.ok(upgrade.review.includes(version)&&upgrade.review.includes('发行渠道 · '+address.host));
      upgrade.beforeConfirm=await snapshot();
      assert.deepEqual(upgrade.beforeConfirm,report.beforeRestart,'Opening source review must not write installation data');
      await shot(panel,'retained-local-review');
      const confirm='.od-market-actions button:first-child';
      assert.match(await read(panel,`document.querySelector(${JSON.stringify(confirm)}).innerText`),/确认更新/);
      await click(panel,confirm);
      upgrade.reviewResult=await until(()=>read(panel,`(()=>{
        const node=document.querySelector('.od-market-install-sheet');
        if(!node||!['installed','error'].includes(node.dataset.phase))return;
        return {phase:node.dataset.phase,text:node.innerText};
      })()`),'explicit source review result');
      assert.equal(upgrade.reviewResult.phase,'installed',upgrade.reviewResult.text);
      upgrade.afterConfirmedReview=await snapshot();
      assert.deepEqual(upgrade.afterConfirmedReview.packages,report.beforeRestart.packages,'Explicit review must preserve the identical package');
      assert.equal(upgrade.afterConfirmedReview.epoch,report.beforeRestart.epoch,'Identical reviewed package must retain its installation epoch');
      assert.equal(upgrade.afterConfirmedReview.provenance.marketId,marketId);
      assert.equal(upgrade.afterConfirmedReview.provenance.version,version);
      assert.equal(upgrade.afterConfirmedReview.provenance.sha256,releaseSha);
      assert.equal(upgrade.afterConfirmedReview.operations.length,1);
      assert.equal(upgrade.afterConfirmedReview.operations[0].state,'succeeded');
      await shot(panel,'retained-local-confirmed');
      assert.match(await read(panel,`document.querySelector(${JSON.stringify(confirm)}).innerText`),/打开使用/);
      await click(panel,confirm);
      await click(panel,'#sidebar-tool-settings-open');
      upgrade.about=await until(()=>read(panel,`(()=>{
        const node=document.querySelector('#sidebar-tool-settings-view .ec-extension-about');
        if(node?.offsetHeight)return node.querySelector('dd').innerText;
      })()`),'retained app version after reviewed open');
      assert.equal(upgrade.about,version);
      upgrade.afterNativeReviewOpen=await snapshot();
      assert.deepEqual(upgrade.afterNativeReviewOpen,upgrade.afterConfirmedReview,'Opening after explicit review must not duplicate its transaction');
      await shot(panel,'retained-local-about');
      upgrade.installationDataRetention=true;
      upgrade.retainedFields=['installed package bytes','installation epoch'];
      upgrade.appBusinessData='not seeded or tested; fixed 1.0.8 has no persistent app storage';
      upgrade.sourceProtection=true;
      upgrade.marketLaunch='BLOCKED_BEFORE_REVIEW; PASS_NATIVE_REVIEW_OPEN';
      upgrade.scope='isolated unpacked same-ID transition; retained local package/epoch, blocked unprovenanced open and explicit native review/open; not a store update, post-review quick URL receipt or draft persistence claim';
      return;
    }
    assert.match(opened.text,/已在 OpenDesk 侧边栏打开。|正在打开侧边栏…/);
    await shot(page,restart?'opened-after-restart':'opened');
  }
  if(!quick){
    report.review=await until(()=>read(panel,
      'document.querySelector(".od-market-install-sheet[data-phase=review]")?.innerText'),'review details');
    assert.ok(report.review.includes('Markdown 工作台')&&report.review.includes('1.0.8'));
    const confirm='.od-market-actions button:first-child';
    assert.match(await read(panel,'document.querySelector(".od-market-actions button:first-child").innerText'),/确认安装/);
    report.beforeConfirm=await records();
    assert.deepEqual(report.beforeConfirm,[]);
    await shot(panel,'review');
    await click(panel,confirm);
    report.result=await until(()=>read(panel,
      'document.querySelector(".od-market-install-sheet[data-phase=installed]")?.innerText'),'confirmed installation');
    report.records=await records();
    assert.deepEqual(report.records,[{id:'markdown-workbench',version:'1.0.8'}]);
    await shot(panel,'confirmed');
    return;
  }
  await click(panel,'#sidebar-tool-settings-open');
  const about=await until(()=>read(panel,`(()=>{
    const node=document.querySelector('#sidebar-tool-settings-view .ec-extension-about');
    if(!node?.offsetHeight)return;
    node.scrollIntoView({block:'center',behavior:'instant'});
    return {title:node.querySelector('summary').innerText,label:node.querySelector('dt').innerText,
      version:node.querySelector('dd').innerText};
  })()`),'installed version in settings');
  report[restart?'aboutAfterRestart':'about']=about;
  assert.equal(about.version,version);
  await shot(panel,restart?'about-after-restart':'about');
  await click(panel,'#sidebar-tool-settings-open');
  await until(()=>read(panel,'document.querySelector("#sidebar-tool-settings-view").hidden'),'return to editor');
  const sandbox=await until(async()=>{
    const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    return list.find(row=>row.type==='iframe' && row.parentId===panelTarget.targetId &&
      row.url.endsWith('/sidebar-tools/sandbox.html'));
  },'Markdown sandbox in verified panel');
  const frame=await attachTarget(sandbox.id);
  await client.send('Runtime.enable',{},frame);
  report.hostHasMarkdownDraftButton=await read(panel,'Boolean(document.querySelector("#sidebar-tool-markdown-draft-save"))');
  assert.equal(report.hostHasMarkdownDraftButton,false,'Generic host header must not expose hardcoded Markdown draft button');
  const source=()=>read(frame,'document.querySelector("#mdw-source").value');
  if(restart){
    const reopened=await until(()=>read(frame,'('+function(){
      const editor=document.querySelector('#mdw-source');
      if(document.readyState!=='complete'||!editor?.offsetHeight)return;
      return { value:editor.value, readyState:document.readyState,
        observedAt:new Date().toISOString(),documentAgeMs:Math.round(performance.now()) };
    }.toString()+')()'),'reopened editor');
    const {value,...timing}=reopened;
    report.draftAfterRestart=value;
    report.draftPreservedAcrossRestart=value===report.draftAfterRepeat;
    report.draftAfterRestartTiming=timing;
    report.afterRestart=await snapshot();
    await shot(panel,'editor-after-restart');
    assert.deepEqual(report.afterRestart,report.beforeRestart,'Restart must preserve package, provenance, epoch and operation');
    assert.equal(value,report.draftAfterRepeat,'Restart must preserve the Markdown draft');
    return;
  }
  await until(async()=>{
    await click(frame,'#mdw-source',panel);
    return read(frame,'document.activeElement?.id==="mdw-source"');
  },'editor focus');
  const markdown='# OpenDesk Market\n\n**Markdown 1.0.8**';
  await client.send('Input.insertText',{text:markdown},panel);
  report.input=await until(async()=> (await source())===markdown && markdown,'exact input');
  await shot(panel,'editor');
  await click(frame,'button[data-mode="preview"]',panel);
  report.preview=await until(()=>read(frame,`(()=>{
    const el=document.querySelector('#mdw-preview');
    return el?.offsetHeight>0 && el.querySelector('h1')?.innerText==='OpenDesk Market' &&
      el.querySelector('strong')?.innerText==='Markdown 1.0.8' && el.innerText;
  })()`),'rendered heading and bold');
  await shot(panel,'preview');
  report.beforeRepeat=await snapshot();
  assert.deepEqual(report.beforeRepeat,report.installedIdentity);
  await client.send('Page.reload',{},page);
  await receipt('repeat',/应用已安装。/,report.installed.timeOrigin);
  report.afterRepeat=await snapshot();
  assert.deepEqual(report.afterRepeat,report.beforeRepeat,'Exact repeat must preserve package, provenance, epoch and operation');
  await click(frame,'button[data-mode="edit"]',panel);
  await until(()=>read(frame,'document.querySelector("#mdw-source").offsetHeight>0'),'editor restored');
  report.draftAfterRepeat=await source();
  assert.equal(report.draftAfterRepeat,report.input);
  await shot(panel,'preserved');
  if(cold)report.beforeRestart=await snapshot();
}

await mkdir(evidenceDir,{recursive:true});
const scratch=await mkdtemp(join(tmpdir(),'market-lan-quick-'));
async function launch(restart,withoutReceiver=false){
  const profile=join(scratch,withoutReceiver?'profile-no-receiver':'profile');
  if(restart)await rm(join(profile,'DevToolsActivePort'),{force:true});
  const child=spawn(process.env.CHROME_BIN,['--headless=new','--window-size=1350,950','--no-first-run',
    '--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,
    ...(process.platform==='darwin'?['--use-mock-keychain']:[]),
    ...(withoutReceiver?['--disable-extensions']:['--load-extension='+extension,'--disable-extensions-except='+extension]),
    ...(manualImport||browserUpgrade?['--enable-unsafe-extension-debugging']:[]),
    ...(proxy?['--proxy-server=http://'+proxy]:[]),cold?url:'about:blank'],{stdio:'ignore'});
  const closed=new Promise(resolve=>child.once('close',resolve));
  let client;
  try{
    await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});
    const [port,path]=await until(async()=>{
      const lines=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).trim().split('\n');
      return Number(lines[0]) && lines[1]?.startsWith('/devtools/browser/') && lines;
    },'isolated Chrome DevTools endpoint');
    parsedScripts=[];
    client=await connect('ws://127.0.0.1:'+port+path,{onEvent:message=>{
      if(message.method==='Debugger.scriptParsed')parsedScripts.push({...message.params,sessionId:message.sessionId});
    }});
    if(browserUpgrade&&restart){
      // Startup --load-extension updates the manifest and served files but can
      // retain the previous persisted worker graph. Complete the isolated
      // transition through Chrome's native unpacked extension loader.
      const worker=await until(async()=> (await client.send('Target.getTargets')).targetInfos.find(row=>
        row.type==='service_worker'&&row.url==='chrome-extension://'+report.extensionId+'/'+manifest.background.service_worker),
      'same-ID extension before native reload');
      const protocol=await (await fetch('http://127.0.0.1:'+port+'/json/protocol')).json();
      const command=protocol.domains.find(row=>row.domain==='Extensions')?.commands.find(row=>row.name==='loadUnpacked');
      assert.ok(command?.parameters.some(row=>row.name==='path'),'This fixed Chrome must expose native unpacked loading');
      report.browserUpgrade.nativeLoaderProtocol=command;
      report.browserUpgrade.nativeLoadResult=await client.send('Extensions.loadUnpacked',{path:extension});
      assert.equal(report.browserUpgrade.nativeLoadResult.id,report.extensionId);
      await until(async()=> !(await client.send('Target.getTargets')).targetInfos.some(row=>row.targetId===worker.targetId),
        'previous extension worker removed by native reload');
      report.browserUpgrade.nativeUnpackedLoad=true;
    }
    await exercise(client,port,restart,withoutReceiver);
  }finally{
    if(client)await client.send('Browser.close').catch(()=>{});
    else if(child.pid)child.kill('SIGTERM');
    client?.close();
    const force=setTimeout(()=>child.kill('SIGKILL'),5000);
    await closed;
    clearTimeout(force);
  }
}
try{
  await prepare(scratch);
  let candidate;
  if(browserUpgrade){
    candidate={extension,manifest,channel,workerSha};
    const baseline=await realpath(extra[0]);
    const baselineManifest=await jsonFile(join(baseline,'manifest.json'));
    const baselineChannel=await jsonFile(join(baseline,'marketplace/channel.json'));
    const identity=createHash('sha256').update(Buffer.from(baselineManifest.key??'','base64')).digest('hex').slice(0,32)
      .replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));
    assert.equal(identity,candidate.channel.extensionId,'Old and candidate fixtures must share the original store ID');
    assert.equal(baselineChannel.mode,'production');
    assert.equal(baselineChannel.enabled,false,'This transition covers the disabled installed production baseline');
    const numbers=value=>value.split('.').map(Number);
    const from=numbers(baselineManifest.version),to=numbers(candidate.manifest.version);
    assert.ok(to.some((value,index)=>value>from[index]&&to.slice(0,index).every((part,i)=>part===from[i])),
      'Candidate version must exceed the baseline');
    extension=join(scratch,'upgradable-extension');
    await cp(baseline,extension,{recursive:true});
    manifest=baselineManifest;channel=baselineChannel;
    workerSha=sha256(await readFile(join(extension,manifest.background.service_worker)));
    report.browserUpgrade={scope:'isolated unpacked same-ID transition; not a Chrome Web Store update',
      extensionId:identity,from:{version:manifest.version,workerSha},
      to:{version:candidate.manifest.version,workerSha:candidate.workerSha},baseline};
  }
  await launch(false);
  if(standardZip){
    await launch(false,true);
    assert.equal(sha256(await readFile(sourcePath)),report.standardZip.sha256,'Standard ZIP changed during UI verification');
  }
  if(browserUpgrade){
    // Only this disposable test fixture is replaced. Chrome's native reload
    // below completes the unpacked transition and invalidates its worker graph.
    await rm(extension,{recursive:true});
    await cp(candidate.extension,extension,{recursive:true});
    manifest=candidate.manifest;channel=candidate.channel;workerSha=candidate.workerSha;
    await launch(true);
  }else if(cold)await launch(true);
  if(zip||standardProduction)
    assert.equal(JSON.parse(await marketAsset('/site-build.json')).buildId,report.siteBuildId,'Site changed during UI verification');
  if(zip){
    assert.equal(sha256(await marketAsset(companionPath)),report.companionZip.sha256,'ZIP changed during UI verification');
  }
  report.passed=true;
}catch(error){
  report.error=error.stack;
  throw error;
}finally{
  await rm(scratch,{recursive:true,force:true,maxRetries:3});
  await writeFile(join(evidenceDir,'market-lan-quick.json'),JSON.stringify(report,null,2)+'\n');
}
