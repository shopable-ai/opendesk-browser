// CHROME_BIN=... OPENDESK_MARKET_TEST_PROXY=127.0.0.1:port node
// tests/framework/market-lan-dom-native.mjs <market origin> <evidence dir> [extension dir ...]
// The fixture server must serve script-free marked, unmarked, late and frame
// documents at /__market-dom/{marked,missing,late,frame}.html. The port and
// hostname controls serve identical marked HTML from different HTTP origins.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,readFile,realpath,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {connect,evaluate} from './sidebar-native-session.mjs';

const [origin,evidence,...paths]=process.argv.slice(2);
const proxy=process.env.OPENDESK_MARKET_TEST_PROXY;
assert.ok(process.env.CHROME_BIN&&origin&&evidence);
assert.ok(!proxy||/^127\.0\.0\.1:[1-9]\d{0,4}$/.test(proxy));
const extensions=await Promise.all(paths.map(path=>realpath(path)));
assert.ok(extensions.every(path=>!path.includes(',')));
const fixture=kind=>origin+'/__market-dom/'+kind+'.html';
const quick=origin+'/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1';
const initial=extensions.length===1?fixture('marked'):quick;
const marker='<meta name="opendesk" content="opendesk.market.intent.v1">';
const receiver='head meta[name="opendesk-id"]';
const documentState=`(doc=>({url:doc.URL,title:doc.title,scripts:doc.scripts.length,
  head:doc.head.outerHTML,markers:[...doc.querySelectorAll('head meta[name="opendesk"]')].map(meta=>meta.outerHTML),
  ids:[...doc.querySelectorAll(${JSON.stringify(receiver)})].map(meta=>meta.content)}))`;
async function until(fn,label){
  const end=Date.now()+20000;
  let last;
  while(Date.now()<end){
    try{const result=await fn();if(result)return result;}catch(error){last=error;}
    await delay(100);
  }
  throw Error('Timed out waiting for '+label,{cause:last});
}

const report={origin,initial,extensions,passed:false};
await mkdir(evidence,{recursive:true});
const profile=await mkdtemp(join(tmpdir(),'market-lan-dom-'));
const child=spawn(process.env.CHROME_BIN,['--headless=new','--window-size=1320,900',
  '--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,
  ...(extensions.length?['--load-extension='+extensions.join(','),'--disable-extensions-except='+extensions.join(',')]:['--disable-extensions']),
  ...(proxy?['--proxy-server=http://'+proxy]:[]),initial],{stdio:'ignore'});
const closed=new Promise(resolve=>child.once('close',resolve));
let client;
try{
  await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});
  const [port,path]=await until(async()=>{
    const lines=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).trim().split('\n');
    return Number(lines[0])&&lines[1]?.startsWith('/devtools/browser/')&&lines;
  },'isolated Chrome endpoint');
  client=await connect('ws://127.0.0.1:'+port+path);
  report.browser=(await client.send('Browser.getVersion')).product;
  const targets=async()=> (await client.send('Target.getTargets')).targetInfos;
  const attach=async row=>(await client.send('Target.attachToTarget',{targetId:row.targetId,flatten:true})).sessionId;
  const page=await attach(await until(async()=> (await targets()).find(row=>row.type==='page'&&row.url===initial),'initial page'));
  await client.send('Page.enable',{},page);
  const read=(source,session=page)=>evaluate(client,source,session);
  const shot=async name=>{
    const {data}=await client.send('Page.captureScreenshot',{format:'png'},page);
    await writeFile(join(evidence,name+'.png'),Buffer.from(data,'base64'));
  };
  const workers=await until(async()=>{
    const results=(await targets()).filter(row=>row.type==='service_worker'&&row.url.endsWith('/sw.js')&&row.url.startsWith('chrome-extension://'));
    return results.length===extensions.length&&results;
  },'extension workers');
  const sessions=await Promise.all(workers.map(attach));
  report.runtimeIds=await Promise.all(sessions.map(async(session,index)=>{
    await client.send('Runtime.enable',{},session);
    const id=await until(()=>read('chrome.runtime.id',session),'actual runtime ID');
    assert.equal(id,new URL(workers[index].url).hostname);
    return id;
  }));
  assert.equal(new Set(report.runtimeIds).size,extensions.length);
  report.runtimeChannels=await Promise.all(sessions.map(session=>read(
    'fetch(chrome.runtime.getURL("marketplace/channel.json")).then(response=>{if(!response.ok)throw Error("Missing market channel");return response.json();})',session)));
  for(const [index,channel] of report.runtimeChannels.entries()){
    assert.ok(['development','production'].includes(channel.mode));
    assert.equal(channel.enabled,true);
    if(channel.mode==='production'){
      assert.equal(channel.extensionId,report.runtimeIds[index]);
      assert.equal(channel.origin,new URL(origin).origin);
    }
  }
  const snapshot=(doc='document')=>read(documentState+'('+doc+')');
  const ready=url=>until(()=>read(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'`),url);
  const go=async url=>{
    const navigation=await client.send('Page.navigate',{url},page);
    assert.equal(navigation.errorText,undefined);
    await ready(url);
  };
  const inspect=async(name,{ids=[],marked=true,doc='document',checkRelay=true}={})=>{
    if(ids.length)await until(async()=> (await snapshot(doc)).ids.length>=ids.length,name+' meta');
    else await delay(350);
    const state=await snapshot(doc);
    if(checkRelay){
      state.relayAcked=await read(`((doc)=>{
        const win=doc.defaultView||window;
        let ack=false;
        const onAck=()=>{ack=true;};
        win.addEventListener('opendesk.market.bridge.ack.v1',onAck);
        try{win.dispatchEvent(new CustomEvent('opendesk.market.bridge.request.v1',{
          detail:JSON.stringify({protocol:'opendesk.market.bridge.request.v1',
            targetExtensionId:${JSON.stringify(report.runtimeIds[0]||'a'.repeat(32))},
            requestId:${JSON.stringify(globalThis.crypto.randomUUID())},
            message:{protocol:'opendesk.market.intent.v1',action:'PROBE'}})}));}
        finally{win.removeEventListener('opendesk.market.bridge.ack.v1',onAck);}
        return ack;
      })(${doc})`);
    }
    report[name]=state;
    assert.equal(state.scripts,0);
    assert.match(state.head,/script-src 'none'/);
    assert.deepEqual(state.markers,marked?[marker]:[]);
    assert.deepEqual(state.ids.sort(),ids.toSorted());
    if(checkRelay&&report.runtimeIds.length===1)assert.equal(state.relayAcked,ids.length===1);
    return state;
  };
  if(extensions.length===1){
    await ready(initial);
    const ids=report.runtimeIds;
    await inspect('cold',{ids});await shot('cold-no-scripts');
    await go(fixture('missing'));await inspect('missing',{marked:false});
    const {entries,currentIndex}=await client.send('Page.getNavigationHistory',{},page);
    assert.equal(entries[currentIndex-1].url,initial);
    await client.send('Page.navigateToHistoryEntry',{entryId:entries[currentIndex-1].id},page);
    await ready(initial);await inspect('historyRestored',{ids});
    await go(fixture('late'));
    await inspect('beforeLateMarker',{marked:false});
    const {root}=await client.send('DOM.getDocument',{depth:1},page);
    const {nodeId}=await client.send('DOM.querySelector',{nodeId:root.nodeId,selector:'meta[name="insert-marker-here"]'},page);
    assert.ok(nodeId);
    await client.send('DOM.setOuterHTML',{nodeId,outerHTML:marker},page);
    await inspect('late',{ids});await shot('late-no-scripts');
    const secondPort=new URL(fixture('marked'));secondPort.port=Number(secondPort.port)+1;
    await go(secondPort.href);
    if(report.runtimeChannels[0].mode==='production')await inspect('productionDifferentPortBlocked');
    else await inspect('approvedDifferentDevPort',{ids});
    const wrongHost=new URL(fixture('marked'));wrongHost.hostname='192.0.2.2';
    await go(wrongHost.href);await inspect('publicHostBlocked');
    const unapprovedDomain=new URL(fixture('marked'));unapprovedDomain.hostname='example.com';
    await go(unapprovedDomain.href);await inspect('unapprovedDomainBlocked');
    await go(fixture('frame'));
    await inspect('outer',{ids});
    await inspect('iframe',{doc:'document.querySelector("iframe").contentDocument',checkRelay:true});
    assert.equal(report.iframe.url,fixture('marked'));
    await shot('iframe');
  }else{
    const marketStatus=()=>read(`(()=>{
      const node=document.querySelector('[data-market-link-status]');
      const code=document.querySelector('#handoff-code')?.textContent;
      const connection=document.querySelector('#handoff-connection')?.textContent;
      const pkgDownload=document.querySelector('[data-package-download]');
      const helpLink=document.querySelector('#handoff-details a[href="/how-to-install/"], .package-download a[href^="/how-to-install/"]');
      if(!['error','success'].includes(node?.dataset.state))return;
      return {state:node.dataset.state,text:node.innerText,code,connection,
        download:pkgDownload?.getAttribute('href'),helpHref:helpLink?.getAttribute('href'),
        dom:${documentState}(document)};
    })()`);
    report.status=await until(marketStatus,'market control status');
    await shot(extensions.length?'duplicate':'missing-companion');
    const records=await Promise.all(sessions.map(session=>read(`chrome.storage.local.get('opendesk.sidebar-tools.installed.v1')
      .then(store=>(store['opendesk.sidebar-tools.installed.v1']??[]).map(({id,version})=>({id,version})))`,session)));
    report.installRecords=records;
    assert.equal(report.status.state,'error');
    assert.deepEqual(report.status.dom.ids.sort(),report.runtimeIds.toSorted());
    assert.equal(report.status.code,extensions.length?'E_MULTIPLE_RECEIVERS':'E_NO_RECEIVER');
    for(const [index,rows] of records.entries()){
      const catalog=await read('fetch(chrome.runtime.getURL("official-tools/catalog.json")).then(response=>response.json())',sessions[index]);
      const defaults=new Map(catalog.apps.filter(row=>row.installationPolicy==='preinstalled').map(row=>[row.toolId,row.version]));
      assert.ok(rows.every(({id,version})=>id!=='markdown-workbench'&&defaults.get(id)===version),
        'No marketplace installation may appear alongside built-in preinstalls');
    }
    if(!extensions.length){
      assert.ok(report.status.download?.endsWith('.opendesk-tool.json'));
      assert.ok(report.status.helpHref?.startsWith('/how-to-install/'));
    }else{
      const [keep,disable]=report.runtimeIds;
      const manager=await attach(await client.send('Target.createTarget',{url:'chrome://extensions/'}));
      const toggleFor=id=>{
        const list=document.querySelector('extensions-manager')?.shadowRoot
          ?.querySelector('extensions-item-list')?.shadowRoot;
        const item=[...list?.querySelectorAll('extensions-item')??[]].find(row=>row.id===id);
        const toggle=item?.shadowRoot?.querySelector('#enableToggle');
        if(!toggle)return;
        toggle.scrollIntoView({block:'center'});
        const box=toggle.getBoundingClientRect();
        if(box.width&&box.height)return {checked:toggle.checked,x:box.x+box.width/2,y:box.y+box.height/2};
      };
      const readToggle=()=>read('('+toggleFor+')('+JSON.stringify(disable)+')',manager);
      const toggle=await until(readToggle,'duplicate extension toggle');
      assert.equal(toggle.checked,true);
      for(const type of ['mousePressed','mouseReleased'])
        await client.send('Input.dispatchMouseEvent',{type,x:toggle.x,y:toggle.y,button:'left',clickCount:1},manager);
      await until(async()=> (await readToggle())?.checked===false,'duplicate extension disabled');
      await client.send('Page.reload',{ignoreCache:true},page);
      report.recovery=await until(async()=>{
        const state=await marketStatus();
        return state?.state==='success'&&state;
      },'original quick-install link recovers after disabling the duplicate');
      assert.equal(report.recovery.dom.url,quick);
      assert.deepEqual(report.recovery.dom.ids,[keep]);
      assert.match(report.recovery.text,/安装完成。/);
      report.recovery.records=await read(`chrome.storage.local.get('opendesk.sidebar-tools.installed.v1').then(store=>
        store['opendesk.sidebar-tools.installed.v1'].filter(row=>row.id==='markdown-workbench').map(({id,version})=>({id,version})))`,sessions[0]);
      assert.deepEqual(report.recovery.records,[{id:'markdown-workbench',version:'1.0.8'}]);
      await shot('recovered-one-receiver');
    }
  }
  report.passed=true;
}catch(error){
  report.error=error.stack;
  throw error;
}finally{
  if(client)await client.send('Browser.close').catch(()=>{});else child.kill('SIGTERM');
  client?.close();
  const force=setTimeout(()=>child.kill('SIGKILL'),5000);
  await closed;clearTimeout(force);
  await rm(profile,{recursive:true,force:true,maxRetries:3});
  await writeFile(join(evidence,'market-lan-dom.json'),JSON.stringify(report,null,2)+'\n');
}
