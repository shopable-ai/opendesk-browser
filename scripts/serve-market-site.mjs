import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {parseArgs} from 'node:util';
import {buildMarketSite,MARKET_HEADERS} from './build-market-site.mjs';
import {marketOrigin,resolveMarketChannel} from './market-channel.mjs';
import {createMarketIndexResponder,readMarketSnapshotFile,MARKET_INDEX_FILE} from './market-index-response.mjs';
import {isDevelopmentMarketOrigin} from '../src/marketplace/lan-origin.js';
const {values}=parseArgs({options:{snapshot:{type:'string'},listen:{type:'string'}}});
if(values.snapshot===''||values.listen===''||(values.listen&&!values.snapshot))
  throw Error('Usage: node scripts/serve-market-site.mjs [--snapshot <production site directory> [--listen <local HTTP origin>]]');
const snapshot=values.snapshot?resolve(values.snapshot):null;
const channel=snapshot
  ?JSON.parse(await readFile(resolve(snapshot,'channel.json'),'utf8'))
  :resolveMarketChannel({mode:'development'});
if(snapshot&&(channel.mode!=='production'||channel.discovery!=='runtime-v1'||channel.enabled!==true))
  throw Error('The snapshot must be a production market with runtime discovery');
const configuredOrigin=channel.origin===null?null:new URL(marketOrigin(channel.origin,channel.mode));
let listener=values.listen?new URL(values.listen):configuredOrigin;
if(!values.listen&&!isDevelopmentMarketOrigin(listener))
  listener=new URL(resolveMarketChannel({mode:'development',env:{}}).origin);
if(!isDevelopmentMarketOrigin(listener))throw Error('Use a loopback or private network HTTP address for --listen');
let output=snapshot;
const updatePublicKeys=process.env.OPENDESK_MARKET_UPDATE_KEYS_FILE?
  JSON.parse(await readMarketSnapshotFile(process.env.OPENDESK_MARKET_UPDATE_KEYS_FILE,{limit:65536})):{};
const indexResponse=createMarketIndexResponder({publicKeys:updatePublicKeys,
  readSnapshot:()=>{if(!output)throw Error('Market is building');return readMarketSnapshotFile(resolve(output,MARKET_INDEX_FILE));},
  allowOrigins:JSON.parse(process.env.OPENDESK_MARKET_INDEX_CORS_ORIGINS||'[]')});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
  try{
    const headers=new Headers();for(const [name,value] of Object.entries(req.headers))if(value!==undefined)headers.set(name,Array.isArray(value)?value.join(', '):value);
    const requestUrl=new URL(req.url,listener.origin);
    const index=await indexResponse(new Request(requestUrl,{method:req.method,headers}));
    if(index){res.writeHead(index.status,Object.fromEntries(index.headers));res.end(req.method==='HEAD'?undefined:Buffer.from(await index.arrayBuffer()));return;}
    if(!output){res.writeHead(503,MARKET_HEADERS);res.end('正在构建市场');return;}
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,MARKET_HEADERS);res.end();return;}
    const path=decodeURIComponent(requestUrl.pathname),candidate=resolve(output,'.'+path);
    if(!candidate.startsWith(output+'/')&&candidate!==output)throw Error('Invalid path');
    let file=candidate,code=200;
    try{if((await stat(file)).isDirectory())file=resolve(file,'index.html');await stat(file);}
    catch{file=resolve(output,'404.html');code=404;}
    const bytes=await readFile(file);res.writeHead(code,{...MARKET_HEADERS,'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(400,MARKET_HEADERS);res.end('请求地址无效');}
});
// Binding is the port-ownership check. EADDRINUSE never kills another process.
const bindHost=listener.hostname.startsWith('[')?listener.hostname.slice(1,-1):listener.hostname;
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(Number(listener.port||80),bindHost,ok);});
try{
  if(snapshot){
    console.log(JSON.stringify({output,mode:channel.mode,url:listener.origin}));
  }else{
    const built=await buildMarketSite({env:{...process.env,OPENDESK_MARKET_BUILD_MODE:'development'},
      projects:JSON.parse(process.env.OPENDESK_MARKET_PROJECTS||'[]')});
    output=built.output;
    console.log(JSON.stringify({...built,url:channel.origin,extension:'dist/development',note:'先构建并加载开发扩展；Ctrl+C 停止本服务。'}));
  }
}catch(error){server.close();throw error;}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>process.exit(0)));
