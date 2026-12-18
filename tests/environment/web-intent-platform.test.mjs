import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {
  WEB_INTENT_ID_META_NAME,
  WEB_INTENT_META_NAME,
  hasDeclaredWebIntent,
  installWebIntentDiscovery,
  readDeclaredWebIntents
} from '../../src/platform/web-intent/page-discovery.js';
import {installWebIntentBridge} from '../../src/platform/web-intent/page-bridge.js';
import {
  MARKET_BRIDGE_REQUEST_EVENT,
  MARKET_INTENT_PROTOCOL,
  createMarketDiscoveryRegistration,
  installMarketDiscovery,
  installMarketRelay
} from '../../src/marketplace/market-web-intent.js';
import {
  COOKIE_PAGE_IMPORT_PROTOCOL,
  createCookiePageImportDiscoveryRegistration
} from '../../projects/cookie-editor/trusted/page-import-relay.js';

const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('readDeclaredWebIntents supports multiple <meta name="opendesk"> declarations and controlled legacy aliases',()=>{
  const dom=new JSDOM(`<!doctype html><html><head>
    <meta name="${WEB_INTENT_META_NAME}" content="${COOKIE_PAGE_IMPORT_PROTOCOL}">
    <meta name="${WEB_INTENT_META_NAME}" content="${MARKET_INTENT_PROTOCOL}">
  </head><body></body></html>`);
  const intents=readDeclaredWebIntents(dom.window.document,{scope:'head'});
  assert.deepEqual([...intents].sort(),[COOKIE_PAGE_IMPORT_PROTOCOL,MARKET_INTENT_PROTOCOL]);
  assert.equal(hasDeclaredWebIntent(dom.window.document,MARKET_INTENT_PROTOCOL,{scope:'head'}),true);
  assert.equal(hasDeclaredWebIntent(dom.window.document,COOKIE_PAGE_IMPORT_PROTOCOL,{scope:'head'}),true);

  const legacy=new JSDOM(`<!doctype html><html><head>
    <meta name="opendesk-cookie-import" content="${MARKET_INTENT_PROTOCOL}">
  </head><body></body></html>`);
  assert.equal(hasDeclaredWebIntent(legacy.window.document,COOKIE_PAGE_IMPORT_PROTOCOL,{
    scope:'document',
    legacyMetaNames:{'opendesk-cookie-import':COOKIE_PAGE_IMPORT_PROTOCOL}
  }),false);
  dom.window.close();
  legacy.window.close();
});

test('a page declaring the retired market meta gets no runtime ID or market relay',t=>{
  const origin='http://192.168.28.244:43136';
  const policy={mode:'production',origin,enabled:true};
  const doc=new JSDOM(`<!doctype html><html><head>
    <meta name="opendesk-market" content="${MARKET_INTENT_PROTOCOL}">
  </head><body></body></html>`,{url:origin});
  const page=doc.window;
  const sent=[];
  const runtime={id:'a'.repeat(32),sendMessage(envelope,reply){
    sent.push(envelope);
    reply({ok:true,protocol:MARKET_INTENT_PROTOCOL});
  }};
  const disposeDiscovery=installMarketDiscovery(policy,page,runtime);
  const disposeRelay=installMarketRelay(policy,page,runtime);
  t.after(()=>{
    disposeRelay();
    disposeDiscovery();
    page.close();
  });

  page.dispatchEvent(new page.CustomEvent(MARKET_BRIDGE_REQUEST_EVENT,{detail:JSON.stringify({
    protocol:MARKET_BRIDGE_REQUEST_EVENT,
    requestId:randomUUID(),
    targetExtensionId:runtime.id,
    message:{protocol:MARKET_INTENT_PROTOCOL,action:'PROBE'}
  })}));

  assert.deepEqual({
    advertisedIds:[...page.document.head.querySelectorAll(`meta[name="${WEB_INTENT_ID_META_NAME}"]`)].map(meta=>meta.content),
    forwardedRequests:sent.length
  },{advertisedIds:[],forwardedRequests:0});
});

test('protocol-graded discovery prevents public fingerprint leakage and isolates cookie-import from opendesk-id',async()=>{
  const idA='a'.repeat(32);
  const idB='b'.repeat(32);
  const devMarketPolicy={mode:'development',enabled:true,origin:'http://127.0.0.1:43132'};
  const protocols=[
    createMarketDiscoveryRegistration(devMarketPolicy),
    createCookiePageImportDiscoveryRegistration()
  ];

  // 1. Arbitrary public site declaring BOTH protocols never receives opendesk-id.
  for(const url of ['https://public.example/app','http://example.com:43136/app']){
    const dom=new JSDOM(`<!doctype html><html><head>
      <meta name="opendesk" content="${COOKIE_PAGE_IMPORT_PROTOCOL}">
      <meta name="opendesk" content="${MARKET_INTENT_PROTOCOL}">
    </head><body></body></html>`,{url});
    const dispose=installWebIntentDiscovery({protocols,page:dom.window,runtime:{id:idA}});
    await tick();
    assert.deepEqual([...dom.window.document.querySelectorAll(`meta[name="${WEB_INTENT_ID_META_NAME}"]`)],[]);
    dispose();
    dom.window.close();
  }

  // 2. Localhost cookie-import-only page never receives opendesk-id.
  {
    const dom=new JSDOM(`<!doctype html><html><head>
      <meta name="opendesk" content="${COOKIE_PAGE_IMPORT_PROTOCOL}">
    </head><body></body></html>`,{url:'http://127.0.0.1:8765/'});
    const dispose=installWebIntentDiscovery({protocols,page:dom.window,runtime:{id:idA}});
    await tick();
    assert.deepEqual([...dom.window.document.querySelectorAll(`meta[name="${WEB_INTENT_ID_META_NAME}"]`)],[]);
    dispose();
    dom.window.close();
  }

  // 3. Approved market origin with both declarations emits one opendesk-id per instance,
  //    stays idempotent on duplicate install, and withdraws if market meta is removed.
  {
    const dom=new JSDOM(`<!doctype html><html><head>
      <meta name="opendesk" content="${COOKIE_PAGE_IMPORT_PROTOCOL}">
      <meta name="opendesk" content="${MARKET_INTENT_PROTOCOL}">
    </head><body></body></html>`,{url:'http://192.168.28.244:43136/apps/'});
    const disposeA1=installWebIntentDiscovery({protocols,page:dom.window,runtime:{id:idA}});
    const disposeA2=installWebIntentDiscovery({protocols,page:dom.window,runtime:{id:idA}});
    const disposeB=installWebIntentDiscovery({protocols,page:dom.window,runtime:{id:idB}});
    await tick();
    const ids=()=>[...dom.window.document.querySelectorAll(`head meta[name="${WEB_INTENT_ID_META_NAME}"]`)].map(n=>n.content);
    assert.deepEqual(ids(),[idA,idB]);
    dom.window.document.querySelector(`meta[content="${MARKET_INTENT_PROTOCOL}"]`).remove();
    await tick();
    assert.deepEqual(ids(),[]);
    disposeA1();disposeA2();disposeB();
    dom.window.close();
  }
});

test('generic web-intent bridge enforces envelope schema, payload validator, replay guard and pagehide suspension',async()=>{
  const id='c'.repeat(32);
  const dom=new JSDOM('<!doctype html><html><head></head><body></body></html>',{url:'https://market.example.test/'});
  const sent=[];
  const acks=[];
  const responses=[];
  const requestEvent='opendesk.test.bridge.request.v1';
  const ackEvent='opendesk.test.bridge.ack.v1';
  const responseEvent='opendesk.test.bridge.response.v1';
  dom.window.addEventListener(ackEvent,e=>acks.push(JSON.parse(e.detail)));
  dom.window.addEventListener(responseEvent,e=>responses.push(JSON.parse(e.detail)));

  const dispose=installWebIntentBridge({
    protocol:'opendesk.test.v1',
    enabled:true,
    isEligible:()=>true,
    requestEvent,
    ackEvent,
    responseEvent,
    relayProtocol:'opendesk.test.relay.v1',
    validatePayload:p=>Boolean(p&&p.action==='PING'),
    mapError:()=>({ok:false,protocol:'opendesk.test.v1',error:{code:'E_MAPPED',message:'disconnected'}}),
    page:dom.window,
    runtime:{
      id,
      sendMessage(env,cb){
        sent.push(env);
        if(sent.length===1)cb({ok:true,protocol:'opendesk.test.v1',status:'PONG'});
        else cb(undefined);
      }
    }
  });

  const dispatch=detail=>dom.window.dispatchEvent(new dom.window.CustomEvent(requestEvent,{detail:JSON.stringify(detail)}));
  const req1=randomUUID();
  // Rejected: wrong action
  dispatch({protocol:requestEvent,targetExtensionId:id,requestId:req1,message:{action:'OTHER'}});
  // Rejected: extra envelope field
  dispatch({protocol:requestEvent,targetExtensionId:id,requestId:req1,extra:1,message:{action:'PING'}});
  assert.equal(acks.length,0);
  assert.equal(sent.length,0);

  // Accepted once, second identical requestId ignored
  dispatch({protocol:requestEvent,targetExtensionId:id,requestId:req1,message:{action:'PING'}});
  dispatch({protocol:requestEvent,targetExtensionId:id,requestId:req1,message:{action:'PING'}});
  await tick();
  assert.equal(acks.length,1);
  assert.equal(sent.length,1);
  assert.equal(responses.length,1);
  assert.equal(responses[0].response.status,'PONG');

  // Suspended on pagehide, resumed on pageshow
  dom.window.dispatchEvent(new dom.window.Event('pagehide'));
  dispatch({protocol:requestEvent,targetExtensionId:id,requestId:randomUUID(),message:{action:'PING'}});
  assert.equal(acks.length,1);
  dom.window.dispatchEvent(new dom.window.Event('pageshow'));
  dispatch({protocol:requestEvent,targetExtensionId:id,requestId:randomUUID(),message:{action:'PING'}});
  await tick();
  assert.equal(acks.length,2);
  assert.equal(responses[1].response.error.code,'E_MAPPED');

  dispose();
  dom.window.close();
});
