import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {buildMarketSite,MARKET_HEADERS} from './build-market-site.mjs';
import {marketOrigin,resolveMarketChannel} from './market-channel.mjs';
import {createMarketIndexResponder,readMarketSnapshotFile,MARKET_INDEX_FILE} from './market-index-response.mjs';
const args=process.argv.slice(2);
if(args.length&&(args.length!==2||args[0]!=='--snapshot'||!args[1]))
  throw Error('Usage: node scripts/serve-market-site.mjs [--snapshot <production site directory>]');
const snapshot=args.length?resolve(args[1]):null;
const channel=snapshot
  ?JSON.parse(await readFile(resolve(snapshot,'channel.json'),'utf8'))
  :resolveMarketChannel({mode:'development'});
if(snapshot&&(channel.mode!=='production'||channel.discovery!=='runtime-v1'||channel.enabled!==true))
  throw Error('The snapshot must be a production market with runtime discovery');
const url=new URL(marketOrigin(channel.origin,channel.mode));
if(url.protocol!=='http:'||!url.port)throw Error('The local market server requires an HTTP origin with an explicit port');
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
    const index=await indexResponse(new Request(new URL(req.url,channel.origin),{method:req.method,headers}));
    if(index){res.writeHead(index.status,Object.fromEntries(index.headers));res.end(req.method==='HEAD'?undefined:Buffer.from(await index.arrayBuffer()));return;}
    if(!output){res.writeHead(503,MARKET_HEADERS);res.end('正在构建市场');return;}
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,MARKET_HEADERS);res.end();return;}
    const path=decodeURIComponent(new URL(req.url,channel.origin).pathname),candidate=resolve(output,'.'+path);
    if(!candidate.startsWith(output+'/')&&candidate!==output)throw Error('Invalid path');
    let file=candidate,code=200;
    try{if((await stat(file)).isDirectory())file=resolve(file,'index.html');await stat(file);}
    catch{file=resolve(output,'404.html');code=404;}
    const bytes=await readFile(file);res.writeHead(code,{...MARKET_HEADERS,'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(400,MARKET_HEADERS);res.end('请求地址无效');}
});
// Binding is the port-ownership check. EADDRINUSE never kills another process.
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(Number(url.port),url.hostname,ok);});
try{
  if(snapshot){
    console.log(JSON.stringify({output,mode:channel.mode,url:channel.origin}));
  }else{
    const built=await buildMarketSite({env:{...process.env,OPENDESK_MARKET_BUILD_MODE:'development'},
      projects:JSON.parse(process.env.OPENDESK_MARKET_PROJECTS||'[]')});
    output=built.output;
    console.log(JSON.stringify({...built,url:channel.origin,extension:'dist/development',note:'先构建并加载开发扩展；Ctrl+C 停止本服务。'}));
  }
}catch(error){server.close();throw error;}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>process.exit(0)));
