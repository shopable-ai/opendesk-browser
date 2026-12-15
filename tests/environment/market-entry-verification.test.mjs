import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {verifyMarketEntry} from '../../scripts/verify-market-entry.mjs';
import {MARKET_PROTOCOL} from '../../scripts/market-channel.mjs';
import {escapeHTML} from '../../src/market-site/templates.mjs';

const origin = 'http://192.168.28.244:43135';
const subject = {kind:'app',marketId:'opendesk/markdown-workbench',version:'1.0.8'};
const route = '/apps/opendesk/markdown-workbench/versions/1.0.8/';
const channel = {schema:'opendesk.market.channel.v1',mode:'development',protocol:MARKET_PROTOCOL,
  enabled:true,origin,extensionId:'a'.repeat(32),acquireUrl:null,verifiedAt:null};
const review = '<button data-subject="'+escapeHTML(JSON.stringify(subject))+'">安装到浏览器</button>';

async function fixture(t,{website=channel,packaged=channel,markup=review,
  matches=[origin+'/*'],quick=false,host='old market host'}={}){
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
    put('manifest.json',{version:'2.0.10',externally_connectable:{matches}}),
    put('marketplace/channel.json',packaged),
    put('marketplace/market-host.js',host),
    put(packagePath,tool),
    put('official-tools/catalog.json',{apps:[{id:subject.marketId,toolId,version:subject.version,
      packagePath,bytes:Buffer.byteLength(tool),sha256}]})
  ]);
  const page=markup+(quick?'<div data-market-link="install" data-sha256="'+sha256+'">'+
    '<a data-quick-install href="'+route+'?install=1">安装链接</a></div>':'');
  const fetcher=async(url,options)=>{
    assert.equal(options.redirect,'error');
    assert.equal(url.origin,origin);
    if(url.pathname==='/channel.json')return Response.json(website);
    if(url.pathname===route)return new Response(page);
    throw Error('Unexpected request for '+url);
  };
  return {entry:origin+route+(quick?'?install=1':''),root,mode:'development',fetcher};
}

test('market delivery checks the requested fixed-version review button and package pairing',async t=>{
  const result=await verifyMarketEntry(await fixture(t));
  assert.equal(result.action,'review');
  assert.equal(result.extensionId,channel.extensionId);
});

test('market delivery rejects a download-only site and an install button removed by its server',async t=>{
  const website={...channel,enabled:false,origin:null,extensionId:null};
  await assert.rejects(verifyMarketEntry(await fixture(t,{website})),/download-only|disabled/);
  await assert.rejects(verifyMarketEntry(await fixture(t,{markup:'<a download>下载工具包</a>'})),/review button/);
});

test('market delivery rejects a development site presented as production and mismatched extension metadata',async t=>{
  await assert.rejects(verifyMarketEntry({...await fixture(t),mode:'production'}),/public HTTPS origin/);
  await assert.rejects(verifyMarketEntry(await fixture(t,{packaged:{...channel,extensionId:'b'.repeat(32)}})),/extensionId/);
  await assert.rejects(verifyMarketEntry(await fixture(t,{matches:['http://127.0.0.1:43132/*']})),/Manifest/);
});

test('quick-install delivery also requires a matching eligible bundled release and a host with quick-install support',async t=>{
  await assert.rejects(verifyMarketEntry(await fixture(t,{quick:true})),/market host/);
  const options=await fixture(t,{quick:true,host:'"INSTALL_BUNDLED_APP"'});
  assert.equal((await verifyMarketEntry(options)).action,'quick-install');
  await writeFile(join(options.root,'official-tools/markdown-workbench/markdown-workbench.opendesk-tool.json'),'different bytes');
  await assert.rejects(verifyMarketEntry(options),/bundled package/);
});
