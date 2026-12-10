// Real Chromium DOM, ResizeObserver/MutationObserver layout, ShadowRoot styles,
// and genuine CDP pointer gestures for the built-in Claude (https://claude.ai) adapter.
// Extension Host/storage and URL facade are simulated (CHROMIUM_FIXTURE_PASS).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {access,readFile,mkdtemp,rm} from 'node:fs/promises';
import {constants} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {createSidebarToolPackage} from '../../../scripts/build-sidebar-tool.mjs';

async function resolveChromeBinary(){
  const candidates=[
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    resolve('tests/.cache/m5-browsers/155.0.8059.39/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
    'chromium',
    'google-chrome'
  ].filter(Boolean);
  for(const candidate of candidates){
    if(!candidate.includes('/'))return candidate;
    try{await access(candidate,constants.X_OK);return candidate;}catch{}
  }
  return null;
}

const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));

test('Claude built-in adapter layout, ProseMirror insertion, dark mode and SPA routes in real Chromium',async t=>{
  const chromeBin=await resolveChromeBinary();
  if(!chromeBin){
    t.skip('No local Chrome/Chromium binary available');
    return;
  }
  const root=resolve('.');
  const pkg=await createSidebarToolPackage('projects/prompt-shortcuts');
  const promptA={
    id:'claude-ui-1',
    body:'第一行：Claude UI测试🧑‍💻\n\n第三行：保留空行',
    label:'多行',
    name:'Claude多行测试',
    shape:'square',
    enabled:true,
    order:0
  };
  const promptB={
    id:'claude-ui-2',
    body:'补充约束：只输出结论',
    label:'补充',
    name:'补充约束',
    shape:'square',
    enabled:true,
    order:1
  };
  const initial={
    'opendesk.sidebar-tools.installed.v1':[pkg],
    'opendesk.sidebar-tools.enabled.v1':{},
    'opendesk.sidebar-tools.revocation-epochs.v1':{'prompt-shortcuts':'claude-chromium-epoch'},
    'opendesk.sidebar-tools.data.v1:prompt-shortcuts':{
      library:{schema:1,items:[promptA,promptB],settings:{webButtons:true}},
      sites:{schema:1,rules:[]}
    }
  };

  const html=`<!doctype html>
<html lang="zh-CN" data-theme="claude" data-mode="light">
<head>
<meta charset="utf-8">
<style>
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;width:100%;height:100%;font:15px/1.5 system-ui}
  #root{display:flex;width:100vw;height:100vh;overflow:hidden;position:relative}
  aside[data-app-frame-sidebar="true"]{
    width:288px;height:100vh;flex:0 0 auto;position:relative;overflow:hidden;background:#f3f1ea;
  }
  #frame-peek-popover{
    position:absolute;left:-4px;top:48px;width:287px;height:520px;background:#ebe8df;
  }
  main.dframe-content{display:block;width:100%;height:0;overflow:hidden;margin:0;padding:0;flex:0 0 auto}
  #stage-wrap{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;height:100vh}
  #stage-columns{display:flex;flex:1 1 auto;min-width:0;height:100vh}
  main[data-page="true"]{
    flex:1 1 auto;min-width:0;height:100vh;display:flex;flex-direction:column;
    justify-content:space-between;padding:24px 0;position:relative;overflow-y:auto;
  }
  #artifact-pane{display:none;width:540px;height:100vh;flex:0 0 auto;background:#fafafa;border-left:1px solid #ddd}
  .turn-edit{width:min(680px,calc(100% - 160px));margin:0 auto}
  .turn-edit textarea{width:100%;height:68px;display:block}
  form#claude-composer-form{width:100%;margin:0}
  fieldset[data-cds="ChatComposer"]{
    width:min(680px,calc(100% - 176px));margin:0 auto;padding:14px;border:1px solid #ccc;border-radius:16px;
  }
  fieldset[data-cds="ChatComposer"].compact-gutter{
    width:calc(100% - 32px);margin:0 16px;
  }
  #static-composer-input{width:0;height:0;padding:0;border:0;opacity:0;position:absolute;pointer-events:none}
  #box[data-testid="chat-input"]{
    min-height:76px;padding:8px;outline:none;white-space:pre-wrap;
  }
  #box[data-testid="chat-input"] p{margin:0}
</style>
</head>
<body>
  <div id="root">
    <aside data-app-frame-sidebar="true">
      <nav id="frame-peek-popover" aria-label="侧边栏导航">会话历史</nav>
    </aside>
    <div id="stage-wrap">
      <main class="dframe-content" role="presentation"></main>
      <div id="stage-columns">
        <main data-page="true">
          <div class="turn-edit">
            <textarea aria-label="编辑消息">历史消息编辑草稿</textarea>
          </div>
          <form id="claude-composer-form">
            <textarea id="static-composer-input" tabindex="-1"></textarea>
            <fieldset data-cds="ChatComposer">
              <div id="box" class="tiptap ProseMirror" contenteditable="true" role="textbox" data-testid="chat-input"><p><br></p></div>
              <button id="claude-send" type="submit">发送</button>
            </fieldset>
          </form>
        </main>
        <section id="artifact-pane" aria-label="Artifact">Artifact Preview</section>
      </div>
    </div>
  </div>
  <script type="module" src="/claude-boot.js"></script>
</body>
</html>`;

  const boot=`
import {initPromptShortcuts} from '/projects/prompt-shortcuts/trusted/page.js';
const values=${JSON.stringify(initial)};
const changes=new Set();
const panelCalls=[];
let submits=0;
document.querySelector('#claude-composer-form').addEventListener('submit',e=>{e.preventDefault();submits++;});
const oldShadow=Element.prototype.attachShadow;
Element.prototype.attachShadow=function(opts){
  const sr=oldShadow.call(this,opts);
  if(this.hasAttribute('data-opendesk-prompts'))window.__railRoot=sr;
  return sr;
};
const proxy={
  location:{href:'https://claude.ai/new'},
  get innerWidth(){return window.innerWidth;},
  get innerHeight(){return window.innerHeight;},
  navigator:window.navigator,
  MutationObserver:window.MutationObserver,
  ResizeObserver:window.ResizeObserver,
  addEventListener:window.addEventListener.bind(window),
  removeEventListener:window.removeEventListener.bind(window),
  setTimeout:window.setTimeout.bind(window),
  clearTimeout:window.clearTimeout.bind(window),
  setInterval:window.setInterval.bind(window),
  clearInterval:window.clearInterval.bind(window),
  getComputedStyle:window.getComputedStyle.bind(window)
};
proxy.top=proxy;
window.__claudeProxy=proxy;
window.__panelCalls=panelCalls;
window.__submits=()=>submits;
const api={
  runtime:{
    id:'fixture-extension',
    getURL:()=>'chrome-extension://fixture-extension/',
    sendMessage(msg,cb){
      if(msg?.protocol==='opendesk.prompt-shortcuts.rail-open.v1')panelCalls.push(msg);
      cb?.({ok:true});
      return Promise.resolve({ok:true});
    },
    onMessage:{addListener(){},removeListener(){}}
  },
  storage:{
    local:{
      async get(keys){
        const out={};
        for(const k of keys)if(Object.hasOwn(values,k))out[k]=structuredClone(values[k]);
        return out;
      }
    },
    onChanged:{addListener:fn=>changes.add(fn),removeListener:fn=>changes.delete(fn)}
  }
};
window.__setWebButtons=flag=>{
  const key='opendesk.sidebar-tools.data.v1:prompt-shortcuts';
  values[key].library.settings.webButtons=flag;
  for(const fn of changes)fn({[key]:{newValue:values[key]}},'local');
};
window.__controller=initPromptShortcuts({api,doc:document,win:proxy});
window.__ready=true;
`;

  const server=createServer(async(req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    if(pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
    if(pathname==='/claude'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html);return;}
    if(pathname==='/claude-boot.js'){res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});res.end(boot);return;}
    try{
      const full=resolve(root,'.'+decodeURIComponent(pathname));
      if(!full.startsWith(root+sep)||!full.endsWith('.js'))throw Error('denied');
      const data=await readFile(full);
      res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});
      res.end(data);
    }catch{
      res.writeHead(404);res.end('not found');
    }
  });
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  const origin='http://127.0.0.1:'+server.address().port;
  const profile=await mkdtemp(join(tmpdir(),'claude-ps-chrome-'));
  const chrome=spawn(chromeBin,[
    '--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
    '--no-first-run','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'
  ],{stdio:'ignore'});

  let socket,seq=0;
  const pending=new Map(),jsErrors=[];
  function rpc(method,params={}){
    return new Promise((ok,fail)=>{
      const id=++seq,timer=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout: '+method));},15000);
      pending.set(id,{ok(v){clearTimeout(timer);ok(v);},fail(e){clearTimeout(timer);fail(e);}});
      socket.send(JSON.stringify({id,method,params}));
    });
  }
  async function evaluate(expression){
    const r=await rpc('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result?.value;
  }
  async function poll(expression,label){
    for(let i=0;i<100;i++){
      if(await evaluate(expression))return;
      await sleep(60);
    }
    throw Error('Timed out waiting for '+label);
  }
  async function hoverAndClick(expression,{click=true}={}){
    const pt=await evaluate(`(()=>{const n=${expression};if(!n)throw Error('missing node');const r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height};})()`);
    assert(pt.w>0&&pt.h>0,'target must have real painted geometry');
    await rpc('Input.dispatchMouseEvent',{type:'mouseMoved',x:pt.x,y:pt.y});
    if(click){
      await rpc('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x:pt.x,y:pt.y});
      await rpc('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:pt.x,y:pt.y});
    }
  }

  try{
    let port=0;
    for(let i=0;i<100;i++){
      if(chrome.exitCode!==null)throw Error('Chrome exited '+chrome.exitCode);
      try{port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);}catch{}
      if(port)break;await sleep(80);
    }
    assert(port,'DevToolsActivePort');
    const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    const page=tabs.find(tab=>tab.type==='page');
    socket=new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok,fail)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',fail,{once:true});});
    socket.addEventListener('message',event=>{
      const msg=JSON.parse(event.data);
      if(msg.method==='Runtime.exceptionThrown')
        jsErrors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);
      const entry=pending.get(msg.id);
      if(!entry)return;
      pending.delete(msg.id);
      if(msg.error)entry.fail(Error(msg.error.message));else entry.ok(msg.result);
    });

    await rpc('Page.enable');
    await rpc('Runtime.enable');
    await rpc('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
    await rpc('Page.navigate',{url:origin+'/claude'});
    await poll('window.__ready&&window.__railRoot?.querySelectorAll(".item").length===2&&!window.__railRoot.host.hidden&&window.__railRoot.host.style.left!==""','Claude built-in rail mounted');

    // 1. Expanded sidebar (288px): vertical rail anchored at 296px, ignoring 0-height presentation <main>.
    const expandedGeom=await evaluate(`(()=>{
      const host=document.querySelector('[data-opendesk-prompts]');
      const rail=window.__railRoot.querySelector('.rail');
      const r=host.getBoundingClientRect();
      return {left:Math.round(r.left),top:Math.round(r.top),height:Math.round(r.height),
        horizontal:rail.classList.contains('horizontal'),brands:rail.querySelectorAll('.brand').length};
    })()`);
    assert.equal(expandedGeom.left,296,'rail clears 288px expanded Claude sidebar with 8px margin');
    assert.equal(expandedGeom.horizontal,false,'wide desktop gutter uses vertical rail');
    assert.equal(expandedGeom.brands,1,'built-in Claude renders first OD brand button');
    assert(expandedGeom.top>200&&expandedGeom.top<450,'vertical rail is centered in conversation viewport');

    // 2. Collapsed sidebar (aside width: 0, clipped #frame-peek-popover width: 287): rail shifts to 8px.
    await evaluate(`document.querySelector('aside[data-app-frame-sidebar="true"]').style.width='0px'`);
    await poll(`Math.round(document.querySelector('[data-opendesk-prompts]').getBoundingClientRect().left)===8`,
      'collapsed aside shifts rail to 8px without false offset from clipped peek popover');

    // Restore sidebar & test hover tooltip + ProseMirror multiline insertion via real CDP mouse events.
    await evaluate(`document.querySelector('aside[data-app-frame-sidebar="true"]').style.width='288px'`);
    await poll(`Math.round(document.querySelector('[data-opendesk-prompts]').getBoundingClientRect().left)===296`,
      'restored aside shifts rail back to 296px');

    await hoverAndClick(`window.__railRoot.querySelectorAll('.item')[0]`,{click:false});
    await poll(`!window.__railRoot.querySelector('.tip').hidden`,'hover opens full prompt tooltip');
    assert.equal(await evaluate(`window.__railRoot.querySelector('.tip strong')?.textContent`),promptA.name);
    assert.equal(await evaluate(`window.__railRoot.querySelector('.tip pre')?.textContent`),promptA.body);

    const readBlocks=`(()=>{
      const root=document.querySelector('[data-testid="chat-input"]');
      const blocks=Array.from(root.children);
      return blocks.map(n=>n.innerText==='\\n'?'':n.innerText).join('\\n');
    })()`;
    await hoverAndClick(`window.__railRoot.querySelectorAll('.item')[0]`,{click:true});
    await poll(`window.__railRoot.querySelector('.announcer').textContent==='提示词已插入草稿，未发送'`,
      'empty ProseMirror composer receives verified multiline + Emoji text');
    const afterFirst=await evaluate(`({
      draft:${readBlocks},
      feedbackHidden:window.__railRoot.querySelector('.feedback').hidden,
      inlineEdit:document.querySelector('.turn-edit textarea').value,
      submits:window.__submits()
    })`);
    assert.equal(afterFirst.draft,promptA.body,'blank line and Emoji preserved in ProseMirror');
    assert.equal(afterFirst.feedbackHidden,true,'verified insertion leaves error feedback hidden');
    assert.equal(afterFirst.inlineEdit,'历史消息编辑草稿','inline historical message edit textarea untouched');
    assert.equal(afterFirst.submits,0,'shortcut click never auto-submits');

    // Rapid second click (<700ms) on the same prompt is debounced.
    await hoverAndClick(`window.__railRoot.querySelectorAll('.item')[0]`,{click:true});
    await sleep(180);
    assert.equal(
      await evaluate(readBlocks),
      promptA.body,
      '700ms debounce blocks accidental duplicate insertion'
    );

    // Second distinct prompt appends on a new line while preserving existing draft.
    await evaluate(`window.__railRoot.querySelector('.announcer').textContent=''`);
    await hoverAndClick(`window.__railRoot.querySelectorAll('.item')[1]`,{click:true});
    await poll(`window.__railRoot.querySelector('.announcer').textContent==='提示词已插入草稿，未发送'`,
      'second prompt appends after newline and passes verification');
    assert.equal(
      await evaluate(readBlocks),
      promptA.body+'\n'+promptB.body
    );

    // 3. Artifact split screen + compact composer gutter switches rail to horizontal above <fieldset>, bounded to <main data-page="true">.
    await evaluate(`(()=>{
      document.querySelector('#artifact-pane').style.display='block';
      document.querySelector('fieldset[data-cds="ChatComposer"]').classList.add('compact-gutter');
    })()`);
    await poll(`window.__railRoot.querySelector('.rail').classList.contains('horizontal')`,
      'Artifact split screen switches Claude rail to compact horizontal bar above composer');
    const splitGeom=await evaluate(`(()=>{
      const host=document.querySelector('[data-opendesk-prompts]').getBoundingClientRect();
      const main=document.querySelector('main[data-page="true"]').getBoundingClientRect();
      const card=document.querySelector('fieldset[data-cds="ChatComposer"]').getBoundingClientRect();
      return {hostLeft:host.left,hostRight:host.right,hostBottom:host.bottom,
        mainLeft:main.left,mainRight:main.right,cardTop:card.top};
    })()`);
    assert(splitGeom.hostLeft>=splitGeom.mainLeft-1&&splitGeom.hostRight<=splitGeom.mainRight+1,
      'horizontal rail stays inside active conversation column without spilling into Artifact pane');
    assert(splitGeom.hostBottom<=splitGeom.cardTop+1,'horizontal rail sits cleanly above composer fieldset');

    // 4. Dark theme via data-mode="dark" and OD button message.
    await evaluate(`document.documentElement.setAttribute('data-mode','dark')`);
    await poll(`document.querySelector('[data-opendesk-prompts]').classList.contains('dark')`,
      'Claude data-mode="dark" applies dark rail styling');
    await hoverAndClick(`window.__railRoot.querySelector('.brand')`,{click:true});
    await poll(`window.__panelCalls.length===1`,'OD button dispatches rail-open.v1 message');
    assert.equal(await evaluate(`window.__panelCalls[0].expectedUrl`),'https://claude.ai/new');

    // 5. Live webButtons toggle & SPA navigation (/chats unmounts/hides rail, /chat/<id> remounts rail).
    await evaluate(`window.__setWebButtons(false)`);
    await poll(`!document.querySelector('[data-opendesk-prompts]')||document.querySelector('[data-opendesk-prompts]').hidden===true`,
      'disabling webButtons removes or hides rail live');
    await evaluate(`window.__setWebButtons(true)`);
    await poll(`Boolean(document.querySelector('[data-opendesk-prompts]')&&!document.querySelector('[data-opendesk-prompts]').hidden)`,
      're-enabling webButtons restores rail live');

    await evaluate(`(()=>{
      window.__claudeProxy.location.href='https://claude.ai/chats';
    })()`);
    await poll(`!document.querySelector('[data-opendesk-prompts]')||document.querySelector('[data-opendesk-prompts]').hidden===true`,
      'non-composer /chats route removes or hides rail');

    await evaluate(`(()=>{
      window.__claudeProxy.location.href='https://claude.ai/chat/0b44d94e-7b61-4df8-a26a-259490b7d856';
    })()`);
    await poll(`Boolean(document.querySelector('[data-opendesk-prompts]')&&!document.querySelector('[data-opendesk-prompts]').hidden)`,
      'conversation /chat/<id> route restores rail');

    assert.deepEqual(jsErrors,[]);
  }finally{
    socket?.close();
    chrome.kill('SIGTERM');
    if(chrome.exitCode===null)
      await Promise.race([new Promise(resolve=>chrome.once('exit',resolve)),sleep(1500)]);
    await new Promise(resolve=>server.close(resolve));
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100}).catch(()=>{});
  }
});
