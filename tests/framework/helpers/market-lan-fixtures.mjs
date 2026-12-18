// node tests/framework/helpers/market-lan-fixtures.mjs <origin> <built site dir>
// Point only an isolated CFT profile at this loopback snapshot server. Chrome
// retains the requested LAN origin while the live service stays untouched.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {MARKET_HEADERS} from '../../../scripts/build-market-site.mjs';

const [origin,site]=process.argv.slice(2);
const base=new URL(origin);
const root=resolve(site);
const wrongPort=new URL(origin);wrongPort.port=Number(base.port)+1;
const wrongHost=new URL(origin);wrongHost.hostname='192.0.2.2';
const unapprovedDomain=new URL(origin);unapprovedDomain.hostname='example.com';
const prefix='/__market-dom/';
const marker='<meta name="opendesk" content="opendesk.market.intent.v1">';
const html=(kind,head,body='')=>'<!doctype html><html><head>'+head+'<title>'+kind+'</title></head><body><h1>'+kind+'</h1>'+body+'</body></html>';
const csp='<meta http-equiv="Content-Security-Policy" content="script-src \'none\'">';
const fixtures={
  'marked.html':html('43136 · Script-free discovery',csp+marker),
  'missing.html':html('43136 · Missing market declaration',csp),
  'late.html':html('43136 · Late market declaration',csp+'<meta name="insert-marker-here">'),
  'frame.html':html('43136 · Top document and iframe',csp+marker,'<iframe title="Marked subframe" src="marked.html"></iframe>'),
};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8',
  '.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.zip':'application/zip'};
const server=createServer(async(request,response)=>{
  try{
    if(!['GET','HEAD'].includes(request.method))return response.writeHead(405).end();
    const url=new URL(request.url);
    if([base.origin,wrongPort.origin,wrongHost.origin,unapprovedDomain.origin].includes(url.origin)&&url.pathname.startsWith(prefix)){
      const name=url.pathname.slice(prefix.length);
      if(!Object.hasOwn(fixtures,name))return response.writeHead(404).end();
      return response.writeHead(200,{'Content-Type':types['.html'],'Cache-Control':'no-store'}).end(fixtures[name]);
    }
    if(url.origin!==base.origin)return response.writeHead(404).end();
    let path=resolve(root,'.'+decodeURIComponent(url.pathname));
    if(path!==root&&!path.startsWith(root+sep))return response.writeHead(404).end();
    if((await stat(path)).isDirectory())path=resolve(path,'index.html');
    const bytes=await readFile(path);
    response.writeHead(200,{...MARKET_HEADERS,'Cache-Control':'no-store',
      'Content-Type':types[extname(path)]||'application/octet-stream','Content-Length':bytes.length});
    response.end(request.method==='HEAD'?undefined:bytes);
  }catch{
    response.writeHead(404).end();
  }
});
server.listen(0,'127.0.0.1',()=>console.log('127.0.0.1:'+server.address().port));
