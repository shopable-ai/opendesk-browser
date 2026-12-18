import {randomBytes} from 'node:crypto';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

const hosts={a:'127.0.0.1',b:'localhost'};
const prefix='od_ab_'+randomBytes(8).toString('hex');
const cookie=(suffix,domain)=>({name:prefix+'_'+suffix,value:'synthetic-'+suffix,domain,
  path:'/',hostOnly:true,session:true,secure:false});
const webSamples={
  'foreign':[cookie('foreign',hosts.b)],
  'mixed':[cookie('mixed_a',hosts.a),cookie('mixed_b',hosts.b)],
  'local-review':[cookie('local_review',hosts.a)],
  'local-direct':[cookie('local_direct',hosts.a)]
};
const webLabels={
  'foreign':'仅导入 B（localhost）',
  'mixed':'混合导入 A + B（127.0.0.1、localhost）',
  'local-review':'仅导入 A（127.0.0.1）· 默认确认样本',
  'local-direct':'仅导入 A（127.0.0.1）· 免再次确认样本'
};
const manualSamples={
  'denied':[cookie('manual_denied',hosts.b)],
  'cancel':[cookie('manual_cancel',hosts.b)],
  'stale':[cookie('manual_stale',hosts.b)],
  'allowed':[cookie('manual_allowed',hosts.b)]
};
const handoffSample=cookie('target_handoff',hosts.b);
const known=[...Object.values({...webSamples,...manualSamples}).flat(),handoffSample];
const bSamples=known.filter(row=>row.domain===hosts.b);
const portProbe=cookie('port_probe',hosts.b);
const fixtureControls=Object.entries(webSamples).map(([id,rows])=>
  '<p><button type="button" data-opendesk-cookie-import="'+id+'">'+webLabels[id]+'</button></p>'+
  '<script type="application/json" id="'+id+'">'+JSON.stringify(rows)+'</script>').join('');
const manualLinks=Object.keys(manualSamples).map(id=>
  '<li><a href="/manual/'+id+'.json" download>'+id+'.json</a>'+
  (id==='allowed'?' · 仅 B（localhost），用于 A 的原生侧栏导入':'')+'</li>').join('');

const statusLine=(label,received)=>'<p role="status" id="cookie-status">'+label+' · '+
  (received?'已收到测试 Cookie':'未收到测试 Cookie')+'</p>';

const handoffTicketLifetime=5*60_000;
const handoffTicketBytes=24;
const handoffTicketPattern=/^[a-f0-9]{48}$/;
const handoffField='ticket=';
const handoffButton='在 B 确认导入 1 条测试 Cookie';

function handoffInput(ticket){
  return '<input type="hidden" name="ticket" value="'+ticket+'">';
}

async function readHandoffTicket(request){
  // The fixture accepts one fixed-size form field and no cookie data.
  if(!/^application\/x-www-form-urlencoded(?:;\s*charset=utf-8)?$/i.test(request.headers['content-type']??'')||
     Number(request.headers['content-length'])!==handoffField.length+handoffTicketBytes*2)return null;
  let body='';
  for await(const chunk of request)body+=chunk;
  const ticket=body.slice(handoffField.length);
  return body.startsWith(handoffField)&&handoffTicketPattern.test(ticket)?ticket:null;
}

function createHandoff(){
  const tickets=new Map();

  function issue(phase){
    const now=Date.now();
    for(const [ticket,{expires}] of tickets){
      if(expires<=now)tickets.delete(ticket);
    }
    if(tickets.size>=256)tickets.delete(tickets.keys().next().value);
    const ticket=randomBytes(handoffTicketBytes).toString('hex');
    tickets.set(ticket,{phase,expires:now+handoffTicketLifetime});
    return ticket;
  }

  return {
    sourceForm(b){
      return '<form method="post" action="'+b+'/handoff/review">'+handoffInput(issue('start'))+
        '<button>'+handoffButton+'</button></form>';
    },
    async handle(request,response,route,{a,b}){
      const review=route==='/handoff/review';
      const cancel=route==='/handoff/cancel';
      if(!(review||cancel||route==='/handoff/confirm')||request.headers.host!==new URL(b).host){
        response.writeHead(404).end();return;
      }
      const render=(status,title,content)=>{
        response.writeHead(status,{
          'Content-Type':'text/html; charset=utf-8',
          'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'unsafe-inline'",
          'Referrer-Policy':'same-origin'
        }).end('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'+
          '<meta name="viewport" content="width=device-width, initial-scale=1">'+
          '<title>'+title+'</title><style>body{margin:clamp(20px,6vw,64px);color:#182b46;font:16px/1.6 system-ui,sans-serif}'+
          'main{max-width:540px}dl{padding:16px 20px;background:#f0f4fa;border-radius:8px}'+
          'dt{font-weight:700}dd{margin:0 0 8px;overflow-wrap:anywhere}'+
          'a{color:#214b9b}button{font:inherit;padding:7px 14px;margin:4px 8px 4px 0}</style><main>'+
          '<h1>'+title+'</h1>'+content+'</main>');
      };
      const restart='<p><a href="'+a+'/">返回 A 重新发起</a></p>';
      if(request.method!=='POST'||request.headers.origin!==(review?a:b)){
        render(403,'无法接受此导入请求',restart);return;
      }
      const ticket=await readHandoffTicket(request);
      const entry=tickets.get(ticket);
      if(entry?.phase!==(review?'start':'confirm')||entry.expires<=Date.now()){
        render(410,'导入请求已过期或已使用',restart);return;
      }
      tickets.delete(ticket);
      if(review){
        render(200,'确认在 B 导入测试 Cookie',
          '<dl><dt>来源</dt><dd>'+a+'</dd><dt>目标</dt><dd>'+b+'</dd><dt>数量</dt><dd>1 条测试 Cookie</dd></dl>'+
          '<form method="post" action="/handoff/confirm">'+handoffInput(issue('confirm'))+
          '<button>确认导入</button><button formaction="/handoff/cancel">取消</button></form>');
        return;
      }
      if(cancel){
        render(200,'导入已取消',restart);return;
      }
      response.writeHead(303,{Location:'/',
        'Set-Cookie':handoffSample.name+'='+handoffSample.value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=600'}).end();
    }
  };
}

async function handleRequest(request,response,handoff){
  const route=new URL(request.url,'http://'+hosts.a).pathname;
  const host=request.headers.host?.split(':')[0];
  if(!Object.values(hosts).includes(host)){
    response.writeHead(421).end();return;
  }
  response.setHeader('Cache-Control','no-store');
  const port=request.socket.localPort;
  const a='http://'+hosts.a+':'+port,b='http://'+hosts.b+':'+port;
  if(handoff&&route.startsWith('/handoff/')){
    await handoff.handle(request,response,route,{a,b});return;
  }
  const json=data=>response.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data));
  const pairs=(request.headers.cookie??'').split(';').map(pair=>pair.trim());
  const received=({name,value})=>pairs.includes(name+'='+value);
  if(route==='/observe'){
    json({host,received:[...known,portProbe].flatMap(({name,value})=>{
      const matches=pairs.filter(pair=>pair.startsWith(name+'='));
      return matches.length?[{name,count:matches.length,expectedValue:matches.includes(name+'='+value)}]:[];
    })});
    return;
  }
  if(host===hosts.b&&request.method==='POST'&&['/port-check/set','/port-check/clear'].includes(route)){
    if(request.headers.origin!=='http://'+request.headers.host){response.writeHead(403).end();return;}
    const expires=route==='/port-check/clear';
    response.writeHead(303,{Location:'/port-check','Set-Cookie':portProbe.name+'='+
      (expires?'':portProbe.value)+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(expires?0:120)}).end();
    return;
  }
  if(host===hosts.b&&route==='/port-check'){
    response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(
      '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>同主机端口对照</title>'+
      '<h1>同主机端口对照</h1>'+statusLine('端口对照',received(portProbe))+
      '<form method="post" action="/port-check/set"><button>写入对照 Cookie</button></form>'+
      '<form method="post" action="/port-check/clear"><button>清除对照 Cookie</button></form>'+
      '<a href="/port-check">刷新状态</a>');
    return;
  }
  if(host===hosts.a&&route.startsWith('/manual/')){
    const key=route.slice('/manual/'.length,-'.json'.length);
    if(route.endsWith('.json')&&Object.hasOwn(manualSamples,key)){json(manualSamples[key]);return;}
  }
  if(route!=='/'){
    response.writeHead(404).end();return;
  }
  response.setHeader('Content-Type','text/html; charset=utf-8');
  const site=host===hosts.a?'A':'B';
  const bSignedIn=site==='B'&&bSamples.some(received);
  response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width, initial-scale=1">'+
    (site==='A'?'<meta name="opendesk" content="opendesk.cookie-import.v1">':'')+
    '<style>body{font:16px/1.5 system-ui,sans-serif;color:#182b46;margin:clamp(20px,4vw,48px)}'+
    'h1{font-size:26px}h2{font-size:19px}button{font:inherit;padding:6px 12px;text-align:left}'+
    'button[data-last-click]{background:#eaf0ff;outline:2px solid #3159b5}'+
    '#cookie-status{font-size:20px;font-weight:700}li+li{margin-top:4px}</style>'+
    '<title>Cookie Editor 合成站点 '+site+'</title></head><body><h1>站点 '+site+' · '+host+'</h1>'+
    (site==='B'?statusLine(bSignedIn?'模拟已登录':'模拟未登录',bSignedIn)+
      '<p><a href="/">刷新状态</a> · <a href="/port-check">同主机端口对照</a></p>':'')+
    '<a href="/observe" target="_blank" rel="noopener">查看测试 Cookie 请求回读</a>'+
    (site==='A'?(handoff&&request.headers.host===new URL(a).host?'<h2>A 发起，B 确认</h2>'+handoff.sourceForm(b):'')+
      '<h2>A 网页导入（Cookie Editor 同主机校验）</h2>'+fixtureControls+
      '<h2>A 原生侧栏导入用的 JSON</h2><ul>'+manualLinks+'</ul><script>'+
      'window.abClicks=[];window.abStatuses=[];'+
      'addEventListener("click",e=>{const id=e.target.dataset?.opendeskCookieImport;if(!id)return;'+
      'abClicks.push({id,trusted:e.isTrusted});if(!e.isTrusted)return;'+
      'document.querySelector("[data-last-click]")?.removeAttribute("data-last-click");e.target.setAttribute("data-last-click","");});'+
      'addEventListener("opendesk.cookie-import.status.v1",e=>abStatuses.push(e.detail));'+
      '</script>':''));
}

async function listen(handoff){
  const server=createServer((request,response)=>{
    handleRequest(request,response,handoff).catch(()=>{
      if(response.headersSent)response.destroy();
      else response.writeHead(500).end();
    });
  });
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,hosts.a,resolve);
  });
  return server;
}

export async function startAbFixture(){
  const first=await listen(createHandoff());
  let second;
  try{
    second=await listen();
  }catch(error){
    first.close();
    throw error;
  }
  const port=first.address().port,otherPort=second.address().port;
  return {prefix,a:'http://'+hosts.a+':'+port,b:'http://'+hosts.b+':'+port,
    bOtherPort:'http://'+hosts.b+':'+otherPort,
    close:()=>Promise.all([first,second].map(server=>new Promise(resolve=>server.close(resolve))))};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {close,...sites}=await startAbFixture();
  console.log(JSON.stringify(sites));
}
