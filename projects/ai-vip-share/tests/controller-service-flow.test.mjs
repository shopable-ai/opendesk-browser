import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {runtime,fixtureRequest,deferred,ORIGIN,RECOVERY,EXTENSION_ORIGIN,profile} from './helpers/controller-fixture.mjs';
import {createLocalFixture} from '../dev/local-test/local-fixture-server.mjs';

const SERVICE_URL='https://vip.example.com/';
const TARGET='https://chatgpt.com/';
const CONNECTION='aiVipServiceConnectionR1';
const JOURNAL='aiVipCookieDeliveryR137';
const CODE='DEMO-VIP-01';
const ACTIVATION=SERVICE_URL+'activate?activation_code='+CODE;
const service={id:'reviewed-vip',label:'Reviewed VIP',url:SERVICE_URL,
  endpoints:{member:SERVICE_URL+'api/member',voucherPreview:SERVICE_URL+'api/preview',
    voucherRedeem:SERVICE_URL+'api/redeem',voucherStatus:SERVICE_URL+'api/status'},
  activation:{path:'/activate',parameter:'activation_code'},cookieTargets:[TARGET],
  catalogUrl:'',desktopClientUrl:''};
const choice={schemaVersion:1,serviceId:service.id,url:SERVICE_URL};
const cookies=['vip_session','vip_context'].map((name,index)=>({name,value:'synthetic-private-'+index,
  path:'/',secure:true,httpOnly:true,sameSite:'lax',expirationDate:Date.now()/1000+3600}));

// Call the real HTTP handler through streams only: no listener or external IO.
// Adapt its synthetic local delivery into the fixed reviewed production scope.
async function productionNetwork(args,fixture){
  const url=new URL(args.url);
  assert.equal(url.origin,new URL(SERVICE_URL).origin);
  assert.equal(args.config.headers?.['X-OpenDesk-Local-Test'],undefined);
  assert.ok(Object.values(service.endpoints).includes(args.url));
  const result=await fixtureRequest(fixture,{...args,url:ORIGIN+url.pathname,
    headers:{'X-OpenDesk-Local-Test':'1'}});
  for(const row of result.data.sharedAccounts?.accounts??[]){
    row.targetUrl=TARGET;
    row.cookieScope=cookies.map(({name,path})=>({name,path}));
  }
  if(result.data.cookieDelivery)result.data.cookieDelivery={...result.data.cookieDelivery,
    targetUrl:TARGET,cookies:cookies.map(row=>({...row}))};
  return result;
}
const requests=e=>e.calls.map(row=>[row.method,new URL(row.url).pathname]);
const sessions=e=>e.calls.filter(row=>row.data?.operation==='sharedSession');
const writes=e=>e.storageCalls.filter(row=>row.operation==='storage.set');
function noBrowserEffects(e){
  assert.deepEqual(e.cookieCalls,[]);
  assert.deepEqual(e.tabCalls,[]);
  assert.deepEqual(e.proxyCalls,[]);
}
function noSecrets(e){
  const saved=JSON.stringify([...e.store]);
  for(const secret of [CODE,ACTIVATION,...cookies.map(row=>row.value)])assert.ok(!saved.includes(secret));
}
async function settle(e,predicate){
  for(let i=0;i<100&&!predicate();i++)await e.flush();
  assert.ok(predicate(),'controller operation settles');
}
async function openActivation(e,url=ACTIVATION){
  e.setPage({status:'available',url});
  await e.checkPage();
}
async function create(options={}){
  return runtime({reviewedService:service,productionNetwork,developmentProfile:null,...options});
}
async function assigned(options={}){
  const fixture=createLocalFixture({extensionOrigin:EXTENSION_ORIGIN});
  const preview=await fixtureRequest(fixture,{method:'POST',url:ORIGIN+'/api/preview',
    data:{code:CODE},headers:{'X-OpenDesk-Local-Test':'1'}});
  assert.equal(preview.status,200);
  const redeemed=await fixtureRequest(fixture,{method:'POST',url:ORIGIN+'/api/redeem',
    data:{previewId:preview.data.previewId,accountId:preview.data.accountId,idempotencyKey:randomUUID()},
    headers:{'X-OpenDesk-Local-Test':'1'}});
  assert.equal(redeemed.data.status,'redeemed');
  return create({fixture,store:new Map([[CONNECTION,choice]]),...options});
}

test('unconfigured status accepts no service address and sends no network request',async()=>{
  const e=await create({reviewedService:null,currentPage:{status:'available',url:ACTIVATION}});
  assert.equal(e.get('service-link'),undefined);
  assert.equal(e.get('member-state').textContent,'服务未配置');
  assert.equal(e.get('usage-card').hidden,true);
  await e.preview();await e.click('redeem-confirm');await e.click('site-receive');
  assert.deepEqual(e.calls,[]);
  assert.deepEqual(writes(e),[]);
  noBrowserEffects(e);
});

test('first open and reopen read the reviewed member endpoint without persisting a service choice',async()=>{
  const gate=deferred();
  const e=await create({productionNetwork:async(args,fixture)=>{
    await gate.promise;
    return productionNetwork(args,fixture);
  }});
  assert.deepEqual(requests(e),[['GET','/api/member']]);
  assert.equal(e.get('member-card').attributes['data-view'],'loading');
  assert.equal(e.get('redeem-code').disabled,true);
  noBrowserEffects(e);
  gate.resolve();
  await settle(e,()=>e.get('member-card').attributes['data-view']==='empty');
  assert.equal(e.get('account-name').textContent,'l***@fixture.test');
  assert.equal(e.get('redeem-code').disabled,false);
  assert.deepEqual(writes(e),[]);

  const oldChoice={...choice,url:'https://previous.example.com/'};
  const store=new Map([[CONNECTION,oldChoice]]);
  const reopened=await create({store,fixture:e.fixture});
  assert.deepEqual(requests(reopened),[['GET','/api/member']]);
  assert.equal(reopened.calls[0].url,service.endpoints.member);
  assert.deepEqual(writes(reopened),[]);
  assert.deepEqual([...store],[[CONNECTION,oldChoice]]);
  noBrowserEffects(reopened);
});

test('unapproved current pages cannot set endpoints or preflight a voucher',async()=>{
  const e=await create();
  for(const url of [TARGET,'https://unknown.example.com/',SERVICE_URL+'other',
    ACTIVATION+'&redirect='+TARGET])await openActivation(e,url);
  assert.deepEqual(requests(e),[['GET','/api/member']]);
  assert.equal(e.get('redeem-code').value,'');
  assert.deepEqual(writes(e),[]);
  noBrowserEffects(e);
});

test('a current activation link with usable rights never preflights or replaces a manual draft',async()=>{
  const e=await assigned();
  const ledger=e.fixture.ledger.size;
  await openActivation(e);
  assert.deepEqual(requests(e),[['GET','/api/member']]);
  assert.equal(e.get('redeem-preview').hidden,true);
  assert.match(e.get('redeem-status').textContent,/已有有效权益.*无需重复激活/);
  assert.equal(e.get('redeem-code').value,'');
  assert.equal(e.get('site-open').disabled,false);
  assert.equal(e.fixture.ledger.size,ledger);
  noBrowserEffects(e);noSecrets(e);

  const first=await create();
  first.get('redeem-code').value='MY-DRAFT';
  first.get('redeem-code').listeners.input();
  await openActivation(first);
  assert.equal(first.get('redeem-code').value,'MY-DRAFT');
  assert.deepEqual(requests(first),[['GET','/api/member']]);
});

test('expired or exhausted rights do not suppress activation-link preflight',async()=>{
  for(const status of ['expired','exhausted']){
    const e=await assigned({productionNetwork:async(args,fixture)=>{
      const result=await productionNetwork(args,fixture);
      if(args.method==='GET'){
        result.data.entitlements=result.data.entitlements.map(row=>({...row,status}));
        delete result.data.sharedAccounts;
      }
      return result;
    }});
    const count=e.calls.length;
    await openActivation(e);
    assert.deepEqual(requests(e).slice(count),[['POST','/api/preview']]);
    noBrowserEffects(e);
  }
});

test('activation link preflights without redeeming; confirmation prepares its assigned login without writing',async()=>{
  const e=await create({currentPage:{status:'available',url:ACTIVATION}});
  assert.deepEqual(requests(e),[['GET','/api/member'],['POST','/api/preview']]);
  assert.equal(e.get('redeem-preview').hidden,false);
  assert.equal(e.get('redeem-confirm').disabled,false);
  assert.equal(e.fixture.ledger.size,0);
  assert.deepEqual([...e.store],[]);
  noBrowserEffects(e);noSecrets(e);
  await e.click('redeem-confirm',false);
  assert.equal(e.fixture.ledger.size,0);
  await e.click('redeem-confirm');
  await settle(e,()=>e.fixture.ledger.size===1&&!e.get('refresh').disabled&&!e.get('cookie-install').hidden);
  await e.click('redeem-confirm');
  assert.equal(e.calls.filter(row=>row.url===service.endpoints.voucherRedeem).length,1);
  assert.equal(sessions(e).length,1);
  assert.equal(e.get('cookie-install').disabled,false);
  assert.equal(e.fixture.ledger.size,1);
  assert.equal(e.store.get(RECOVERY),null);
  assert.equal(e.get('member-card').attributes['data-view'],'active');
  assert.equal(e.get('redeem-preview').hidden,true);
  assert.equal(e.get('remaining').textContent,'20');
  noBrowserEffects(e);noSecrets(e);
  const reopened=await create({store:e.store,fixture:e.fixture});
  assert.deepEqual(requests(reopened),[['GET','/api/member']]);
  assert.deepEqual(writes(reopened),[]);
  assert.equal(reopened.get('member-card').attributes['data-view'],'active');
  noBrowserEffects(reopened);
});

test('first activation continues through the original Cookie confirmation before opening the ChatGPT target (controller only)',async()=>{
  let cancelled=true;
  const e=await create({cookieSetMany:async args=>{
    if(cancelled)throw Object.assign(Error('trusted user cancelled'),{code:'E_COOKIE_NOT_SUBMITTED'});
    return {saved:args.cookies.length,verified:args.cookies.length,
      results:args.cookies.map((_,index)=>({index,saved:true,verified:true}))};
  }});
  await openActivation(e);
  assert.equal(e.fixture.ledger.size,0);assert.equal(sessions(e).length,0);
  await e.click('redeem-confirm');
  await settle(e,()=>!e.get('cookie-install').hidden&&!e.get('cookie-install').disabled);
  assert.equal(e.fixture.ledger.size,1);assert.equal(sessions(e).length,1);
  noBrowserEffects(e);
  await e.click('cookie-install',false);assert.equal(e.cookieCalls.length,0);
  await e.click('cookie-install');
  await settle(e,()=>e.store.get(JOURNAL)?.attempts.at(-1)?.state==='failed'&&!e.get('cookie-install').disabled);
  assert.equal(e.cookieCalls.length,1);assert.equal(e.tabCalls.length,0);
  await e.flush();assert.equal(e.cookieCalls.length,1,'cancellation never retries');
  cancelled=false;await e.click('cookie-install');
  await settle(e,()=>e.tabCalls.length===1);
  assert.deepEqual(e.cookieCalls,[{url:TARGET,cookies},{url:TARGET,cookies}]);
  assert.deepEqual(e.tabCalls,[{url:TARGET}]);
  assert.equal(sessions(e).length,1);assert.equal(e.fixture.ledger.size,1);
  assert.equal(e.store.get(JOURNAL).attempts.at(-1).state,'success');
  assert.match(e.get('cookie-status').textContent,/网站登录及身份仍需.*核对/);
  assert.deepEqual(e.proxyCalls,[]);noSecrets(e);
});

test('first activation with an unknown Cookie outcome never replays or reports website login',async()=>{
  const e=await create({cookieSetMany:async()=>{throw Object.assign(Error('lost acknowledgement'),{code:'E_CANCELLED'});}});
  await openActivation(e);await e.click('redeem-confirm');
  await settle(e,()=>!e.get('cookie-install').hidden&&!e.get('cookie-install').disabled);
  await e.click('cookie-install');
  await settle(e,()=>e.store.get(JOURNAL)?.attempts.at(-1)?.state==='unknown'&&!e.get('site-select').disabled);
  assert.equal(e.fixture.ledger.size,1);assert.equal(sessions(e).length,1);
  assert.equal(e.cookieCalls.length,1);assert.equal(e.tabCalls.length,0);
  assert.match(e.get('cookie-status').textContent,/未知|禁止重放/);
  const saved=JSON.stringify([...e.store]);
  const reopened=await create({store:e.store,fixture:e.fixture});
  await reopened.click('site-receive');await reopened.click('cookie-install');
  await reopened.preview(CODE);await reopened.click('redeem-confirm');
  assert.deepEqual(requests(reopened),[['GET','/api/member']]);
  assert.equal(JSON.stringify([...reopened.store]),saved);
  assert.equal(e.fixture.ledger.size,1);noBrowserEffects(reopened);noSecrets(reopened);
});

test('activation followed by a failed rights refresh does not acquire or write a session',async()=>{
  let reads=0;
  const e=await create({productionNetwork:async(args,fixture)=>{
    if(args.method==='GET'&&++reads===3)throw Error('rights refresh offline');
    return productionNetwork(args,fixture);
  }});
  await openActivation(e);await e.click('redeem-confirm');
  await settle(e,()=>e.fixture.ledger.size===1&&!e.get('refresh').disabled);
  assert.equal(sessions(e).length,0);noBrowserEffects(e);
  assert.match(e.get('redeem-status').textContent,/兑换成功.*权益刷新失败/);
  assert.equal(e.get('cookie-install').hidden,true);
});

test('activation continuation cannot acquire another account or redemption returned by the rights refresh',async()=>{
  for(const changed of ['account','redemption']){
    let reads=0;
    const e=await create({productionNetwork:async(args,fixture)=>{
      const result=await productionNetwork(args,fixture);
      if(args.method==='GET'&&++reads===3){
        if(changed==='account')result.data.account={...result.data.account,id:'another-member'};
        else result.data.sharedAccounts.redemptionId='another-redemption';
      }
      return result;
    }});
    await openActivation(e);await e.click('redeem-confirm');
    await settle(e,()=>e.fixture.ledger.size===1&&!e.get('refresh').disabled);
    assert.equal(e.get('member-card').attributes['data-view'],'active','changed response remains schema-valid');
    assert.equal(sessions(e).length,0,changed+' change cancels automatic preparation');
    noBrowserEffects(e);
    assert.equal(e.get('cookie-install').hidden,true);
    await e.click('refresh');await e.flush();
    assert.equal(sessions(e).length,0,'later refresh does not revive the continuation');
  }
});

test('closing during the post-activation rights refresh prevents late session preparation',async()=>{
  const gate=deferred();let reads=0,waiting=false;
  const e=await create({productionNetwork:async(args,fixture)=>{
    const result=await productionNetwork(args,fixture);
    if(args.method==='GET'&&++reads===3){waiting=true;await gate.promise;}
    return result;
  }});
  await openActivation(e);await e.click('redeem-confirm');
  await settle(e,()=>waiting);
  e.release();gate.resolve();await e.flush();
  assert.equal(e.fixture.ledger.size,1);assert.equal(sessions(e).length,0);
  noBrowserEffects(e);
});

test('existing assignment logs in through one session request, original setMany and the exact target URL',async()=>{
  const e=await assigned();
  assert.deepEqual(requests(e),[['GET','/api/member']]);
  assert.equal(e.get('site-receive').disabled,false);
  assert.deepEqual(writes(e),[]);noBrowserEffects(e);
  await e.click('site-receive',false);
  assert.equal(sessions(e).length,0);noBrowserEffects(e);
  await e.click('site-receive');
  await settle(e,()=>e.tabCalls.length===1&&!e.get('site-select').disabled);
  assert.equal(sessions(e).length,1);
  assert.equal(e.calls.filter(row=>row.url===service.endpoints.voucherRedeem).length,0);
  assert.deepEqual(e.cookieCalls,[{url:TARGET,cookies}]);
  assert.deepEqual(e.tabCalls,[{url:TARGET}]);
  assert.deepEqual(e.proxyCalls,[]);
  assert.equal(e.store.get(JOURNAL).attempts.at(-1).state,'success');
  noSecrets(e);
  const saved=JSON.stringify([...e.store]);
  const reopened=await create({store:e.store,fixture:e.fixture});
  assert.deepEqual(requests(reopened),[['GET','/api/member']]);
  assert.equal(JSON.stringify([...reopened.store]),saved);
  noBrowserEffects(reopened);
});

test('trusted Cookie cancellation never retries automatically; an explicit confirmation can retry the same delivery',async()=>{
  let cancelled=true;
  const e=await assigned({cookieSetMany:async args=>{
    if(cancelled)throw Object.assign(Error('trusted user cancelled'),{code:'E_COOKIE_NOT_SUBMITTED'});
    return {saved:args.cookies.length,verified:args.cookies.length,
      results:args.cookies.map((_,index)=>({index,saved:true,verified:true}))};
  }});
  await e.click('site-receive');
  await settle(e,()=>e.store.get(JOURNAL)?.attempts.at(-1)?.state==='failed'&&!e.get('cookie-install').disabled);
  const count=e.calls.length;
  await e.flush();await e.flush();
  assert.equal(e.calls.length,count);
  assert.equal(sessions(e).length,1);
  assert.equal(e.cookieCalls.length,1);
  assert.deepEqual(e.tabCalls,[]);
  await e.click('cookie-install',false);
  assert.equal(e.cookieCalls.length,1);
  cancelled=false;await e.click('cookie-install');
  await settle(e,()=>e.tabCalls.length===1);
  assert.equal(e.cookieCalls.length,2);
  assert.equal(sessions(e).length,1);
  assert.deepEqual(e.cookieCalls[1],e.cookieCalls[0]);
  assert.equal(e.store.get(JOURNAL).attempts.at(-1).state,'success');
  assert.deepEqual(e.tabCalls,[{url:TARGET}]);
  assert.deepEqual(e.proxyCalls,[]);noSecrets(e);
});

test('unknown Cookie outcome blocks replay and further acquisition, including after reopen',async()=>{
  const e=await assigned({cookieSetMany:async()=>{throw Object.assign(Error('lost acknowledgement'),{code:'E_CANCELLED'});}});
  await e.click('site-receive');
  await settle(e,()=>e.store.get(JOURNAL)?.attempts.at(-1)?.state==='unknown'&&!e.get('site-select').disabled);
  assert.equal(e.cookieCalls.length,1);
  assert.equal(sessions(e).length,1);
  const saved=JSON.stringify([...e.store]);
  await e.click('cookie-install');await e.click('site-receive');await e.flush();
  assert.equal(e.cookieCalls.length,1);assert.equal(sessions(e).length,1);
  assert.deepEqual(e.tabCalls,[]);assert.deepEqual(e.proxyCalls,[]);
  assert.equal(JSON.stringify([...e.store]),saved);
  const reopened=await create({store:e.store,fixture:e.fixture});
  await reopened.click('site-receive');await reopened.click('cookie-install');
  assert.deepEqual(requests(reopened),[['GET','/api/member']]);
  assert.equal(JSON.stringify([...reopened.store]),saved);
  noBrowserEffects(reopened);noSecrets(reopened);
});

test('offline refresh retains verified member facts as stale and performs no writes or login effects',async()=>{
  let offline=false;
  const e=await assigned({productionNetwork:async(args,fixture)=>{
    if(offline)throw Object.assign(Error('offline'),{code:'E_NETWORK'});
    return productionNetwork(args,fixture);
  }});
  const facts=()=>JSON.stringify(['account-name','remaining','expiry','history-count','history-list']
    .map(id=>{const row=e.get(id);return [row.textContent,row.children];}));
  assert.equal(e.get('member-card').attributes['data-view'],'active');
  const before=facts(),saved=JSON.stringify([...e.store]),count=e.calls.length;
  offline=true;await e.click('refresh');
  assert.equal(e.get('member-card').attributes['data-view'],'stale');
  assert.equal(facts(),before);
  assert.equal(e.get('redeem-confirm').disabled,true);
  await e.preview();await e.click('redeem-confirm');await e.click('site-receive');await e.click('proxy-toggle');
  assert.deepEqual(requests(e).slice(count),[['GET','/api/member']]);
  assert.deepEqual(writes(e),[]);
  assert.equal(JSON.stringify([...e.store]),saved);
  noBrowserEffects(e);
});

test('schema 3 activation lock from another origin cannot be cleared, queried against this service or redeemed',async()=>{
  const recovery={schemaVersion:3,serviceOrigin:'https://previous.example.com',toolId:'ai-vip-share',
    packageVersion:'1.4.32',accountId:'local-fixture-account',idempotencyKey:randomUUID(),createdAt:Date.now()};
  const store=new Map([[CONNECTION,choice],[RECOVERY,recovery]]);
  const e=await create({store,productionNetwork:async(args,fixture)=>{
    if(args.url===service.endpoints.voucherStatus)return {status:200,data:{status:'rejected',final:true,
      accountId:recovery.accountId,idempotencyKey:recovery.idempotencyKey}};
    return productionNetwork(args,fixture);
  }});
  assert.equal(e.get('recovery-check').disabled,true);
  const saved=JSON.stringify([...store]);
  await e.click('recovery-check');await openActivation(e);
  await e.preview();await e.click('redeem-confirm');await e.click('code-clear');
  assert.deepEqual(requests(e),[['GET','/api/member']]);
  assert.deepEqual(writes(e),[]);
  assert.equal(JSON.stringify([...store]),saved);
  assert.deepEqual(store.get(RECOVERY),recovery);
  assert.equal(e.fixture.ledger.size,0);
  noBrowserEffects(e);
});


test('a reviewed HTTPS service takes precedence over automatic development-page discovery',async()=>{
  const gate=deferred();
  const e=await create({developmentProfile:profile,shippedDom:true,
    currentPage:{status:'available',url:'http://127.0.0.1:7898/activate?activation_code=DEMO-VIP-01'},
    beforeStorageGet:payload=>payload.key===RECOVERY?gate.promise:undefined});
  await e.checkPage();assert.deepEqual(e.calls,[]);
  gate.resolve();await settle(e,()=>e.calls.length===1&&!e.toolStates.at(-1)?.busy);
  await e.checkPage();
  assert.deepEqual(requests(e),[['GET','/api/member']]);
  assert.equal(e.calls[0].url,service.endpoints.member);
  assert.deepEqual(writes(e),[]);noBrowserEffects(e);
});
