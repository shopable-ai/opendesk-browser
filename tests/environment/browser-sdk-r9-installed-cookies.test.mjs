import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrustedCookieHost} from '../../src/platform/chrome/browser-cookie-host.js';
import {createBrowserSdk} from '../../src/framework/sdk/browser.js';
import {BROWSER_OPERATIONS,normalizeBrowserOperation} from '../../src/framework/sdk/browser-contract.js';

test('exact-host listing and clear preview share every path and the authorized partition',async()=>{
  const f=fixture();
  f.state.records.push({name:'different-path',value:'PRIVATE',domain:'shop.example.test',path:'/other',
    storeId:'0',hostOnly:true,secure:true,session:true});
  f.state.records.push({name:'parent',value:'PRIVATE',domain:'.example.test',path:'/',
    storeId:'0',hostOnly:false,secure:true,session:true});
  const regular=await f.run('getAllPage',{scope:'site-exact-host'});
  const partitioned=await f.run('getAllPage',{scope:'site-exact-host',partitionKey});
  const preview=await f.run('clearSite',{scope:'site-exact-host',preview:true});
  assert.equal(regular.cookies.length+partitioned.cookies.length,preview.matched);
  assert(regular.cookies.some(row=>row.name==='different-path'));
  assert(!regular.cookies.some(row=>row.domain==='.example.test'||row.storeId==='1'));
  assert(!JSON.stringify(regular).includes('PRIVATE'));
  assert.throws(()=>normalizeBrowserOperation('browser.cookies.getAllPage',{url:target,scope:'foreign-host'}));
  await assert.rejects(f.run('getAllPage',{scope:'site-exact-host',partitionKey:{topLevelSite:'https://foreign.test'}}),reject('E_COOKIE_PARTITION'));
});

test('getAllPage automatically fits the SDK budget and reads beyond 50 rows without leaking values',async()=>{
  const f=fixture();
  f.state.records=Array.from({length:131},(_,i)=>({name:'row_'+i,value:'PRIVATE_'+i,domain:'shop.example.test',
    path:'/',storeId:'0',hostOnly:true,session:true}));
  const all=[];let cursor,pages=0;
  do{
    const page=await f.run('getAllPage',{...(cursor?{cursor}:{})});
    assert(Buffer.byteLength(JSON.stringify(page))<=11500);
    assert(!JSON.stringify(page).includes('PRIVATE'));
    all.push(...page.cookies);cursor=page.nextCursor;pages++;
  }while(cursor);
  assert.equal(all.length,131);assert(pages>=3);
  assert.equal(new Set(all.map(row=>row.name)).size,131);
  f.state.values=true;f.state.records.forEach(row=>row.value='x'.repeat(4000));
  const page=await f.run('getAllPage',{includeValues:true});
  assert.equal(page.cookies.length,2);assert(page.nextCursor);
  assert(Buffer.byteLength(JSON.stringify(page))<=11500);
});

test('getAllPage rejects changed snapshots, changed scope and revoked authority before returning another page',async()=>{
  const f=fixture(),first=await f.run('getAllPage',{limit:1});
  assert(first.nextCursor);
  await assert.rejects(f.run('getAllPage',{cursor:first.nextCursor,partitionKey}),reject('E_COOKIE_CONFLICT'));
  f.state.records[0].path='/account';
  await assert.rejects(f.run('getAllPage',{cursor:first.nextCursor}),reject('E_COOKIE_CONFLICT'));
  f.state.allowed=false;
  await assert.rejects(f.run('getAllPage',{cursor:first.nextCursor}),reject('E_GRANT_REVOKED'));
  for(const args of [{cursor:'bad'}, {limit:0}, {limit:51}, {includeValues:'true'}])
    assert.throws(()=>normalizeBrowserOperation('browser.cookies.getAllPage',{url:target,...args}));
});

test('setMany public facade uses the existing write capability, gesture and 12000-byte budget',async()=>{
  const operation='browser.cookies.setMany',calls=[];
  const sdk=createBrowserSdk({request:async(...args)=>calls.push(args)});
  const args={url:'https://shop.example.test/account',cookies:[{name:'one',value:'PRIVATE',path:'/child'}]};
  await sdk.cookies.setMany(args);
  assert.deepEqual(calls,[[operation,args]]);
  assert.deepEqual(BROWSER_OPERATIONS[operation].requiredCapabilities,['browser.cookies.write']);
  assert.equal(BROWSER_OPERATIONS[operation].requiresUserGesture,true);
  assert.equal(BROWSER_OPERATIONS[operation].maxRequestBytes,12000);
  for(const cookies of [[],new Array(1),Array.from({length:51},()=>({name:'a',value:'b'})),
    [{name:'a',value:'b',url:args.url}],[{name:'ok',value:'b'},{name:'bad name',value:'b'}],
    [{name:'ok',value:'b'},{name:'bad',value:'b',sameSite:'wrong'}],
    [{name:'ok',value:'b'},{name:'bad',value:'b',domain:'foreign.test'}],
    [{name:'ok',value:'b'},{name:'__Host-bad',value:'b',path:'/child',secure:true}]]){
    assert.throws(()=>normalizeBrowserOperation(operation,{...args,cookies}));
  }
  const limit=BROWSER_OPERATIONS[operation].maxRequestBytes;
  const sized={url:args.url,cookies:Array.from({length:3},(_,i)=>({name:'c'+i,value:'x'.repeat(3900)}))};
  const bytes=row=>new TextEncoder().encode(JSON.stringify(row)).byteLength;
  sized.cookies[0].value+='x'.repeat(limit-bytes(sized));
  assert.equal(bytes(sized),limit);
  assert.equal(bytes(normalizeBrowserOperation(operation,sized)),limit);
  sized.cookies[0].value+='x';
  assert.throws(()=>normalizeBrowserOperation(operation,sized),e=>e.code==='E_LIMIT');
  const utf8={url:args.url,cookies:Array.from({length:3},(_,i)=>({name:'c'+i,value:'汉'.repeat(1320)}))};
  assert(JSON.stringify(utf8).length<12000);
  assert.throws(()=>normalizeBrowserOperation(operation,utf8),e=>e.code==='E_LIMIT');
});

test('setMany preflights every row schema, URL, Store and Partition before any write',async()=>{
  for(const row of [{name:'bad name',value:'x'}, {name:'x',value:'x',url:'https://foreign.test/'},
    {name:'x',value:'x',storeId:'1'}, {name:'x',value:'x',partitionKey:{topLevelSite:'https://foreign.test'}},
    {name:'x',value:'x',partitionKey:{topLevelSite:'https://shop.example.test',hasCrossSiteAncestor:false}}]){
    const f=fixture();
    await assert.rejects(f.run('setMany',{cookies:[{name:'first',value:'PRIVATE'},row]}));
    assert.equal(f.state.native.filter(method=>method==='set').length,0);
  }
});

test('setMany verifies all rows with the existing native exact readback, including literal child paths',async()=>{
  const f=fixture(),cookies=Array.from({length:27},(_,i)=>({name:'import'+i,value:'PRIVATE_'+i,
    path:i===0?'/child/%2F/../literal':'/child/'+i,secure:true,storeId:'0'}));
  const result=await f.run('setMany',{cookies});
  assert.deepEqual(result,{saved:27,verified:27,results:cookies.map((_,index)=>({index,saved:true,verified:true}))});
  assert.equal(f.state.native.filter(method=>method==='set').length,27);
  assert.equal(f.state.native.filter(method=>method==='getAll').length,27);
  assert(!JSON.stringify(result).includes('PRIVATE'));
  assert.equal(f.state.values,false);
  assert(f.state.records.some(row=>row.path==='/child/%2F/../literal'));
  const partitioned=await f.run('setMany',{cookies:[{name:'p1',value:'P',partitionKey},
    {name:'p2',value:'P',partitionKey:{...partitionKey,hasCrossSiteAncestor:undefined}}]});
  assert.equal(partitioned.verified,2);
});

test('setMany stops at the first native unknown and preserves only prior confirmed successes',async()=>{
  const f=fixture(),set=f.api.cookies.set;let writes=0;
  f.api.cookies.set=(details,cb)=>set(details,row=>{
    if(++writes!==2){cb(row);return;}
    f.api.runtime.lastError={message:'Fictional native failure after dispatch'};
    try{cb(null);}finally{f.api.runtime.lastError=null;}
  });
  const result=await f.run('setMany',{cookies:[{name:'first',value:'PRIVATE'},
    {name:'unknown',value:'PRIVATE'},{name:'unattempted',value:'PRIVATE'}]});
  assert.deepEqual(result,{saved:1,verified:1,results:[{index:0,saved:true,verified:true},
    {index:1,saved:false,verified:false,code:'E_OUTCOME_UNKNOWN'}],stopped:true});
  assert.equal(writes,2);
  assert(f.state.records.some(row=>row.name==='unknown'),'Unknown does not imply no effect');
  assert(!f.state.records.some(row=>row.name==='unattempted'));
});

test('setMany completes all 28 eligible rows when Chromium rounds a fractional expiry',async()=>{
  const f=fixture(),set=f.api.cookies.set;
  const expirationDate=Math.floor(Date.now()/1000)+3600.1234567;
  const rounded=Math.trunc(expirationDate*1e6)/1e6;
  assert.notEqual(rounded,expirationDate);
  f.api.cookies.set=(details,cb)=>set(details.name==='row26'?
    {...details,expirationDate:rounded}:details,cb);
  const rows=Array.from({length:28},(_,i)=>({name:'row'+i,value:'fixture',expirationDate}));
  const receipt=await f.run('setMany',{cookies:rows});
  assert.equal(receipt.verified,28);
  assert.equal(receipt.stopped,undefined);
  assert.equal(f.state.native.filter(method=>method==='set').length,28);
  assert.equal(f.state.records.find(row=>row.name==='row26').expirationDate,rounded);
});

test('setMany stops on ifAbsent conflict without retry or executing subsequent rows',async()=>{
  const f=fixture(),result=await f.run('setMany',{cookies:[{name:'first',value:'PRIVATE'},
    {name:'sid',value:'PRIVATE',path:'/',ifAbsent:true},{name:'unattempted',value:'PRIVATE'}]});
  assert.deepEqual(result,{saved:1,verified:1,results:[{index:0,saved:true,verified:true},
    {index:1,saved:false,verified:false,code:'E_COOKIE_CONFLICT'}],stopped:true});
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
});

test('timed out setMany preserves the prefix and fences the slot until the late native write settles',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1000});
  const f=fixture(),nativeSet=f.api.cookies.set;
  let finish,started;
  const second=new Promise(resolve=>{started=resolve;});
  f.api.cookies.set=(details,callback)=>{
    if(details.name!=='late'||finish){nativeSet(details,callback);return;}
    finish=()=>nativeSet(details,callback);
    started();
  };
  const pending=f.run('setMany',{cookies:['verified','late','untouched'].map(name=>({name,value:'fixture'}))},
    f.grant({deadlineAt:2000}));
  await second;
  t.mock.timers.tick(1000);
  assert.deepEqual(await pending,{saved:1,verified:1,stopped:true,results:[
    {index:0,saved:true,verified:true},{index:1,saved:false,verified:false,code:'E_OUTCOME_UNKNOWN'}]});
  assert.equal(f.state.records.some(row=>row.name==='late'),false);
  await assert.rejects(f.run('set',{name:'late',value:'new'}),reject('E_OUTCOME_UNKNOWN'));
  assert.equal((await f.run('set',{name:'late',path:'/sibling',value:'fixture'})).verified,true);
  finish(); // The side effect itself is late, not just its callback.
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(f.state.native,['set','getAll','set','getAll','set']);
  assert.equal(f.state.records.some(row=>row.name==='untouched'),false);
  assert.equal((await f.run('set',{name:'late',value:'new'})).verified,true);
});

test('a late authorization after the batch deadline cannot dispatch the native write',async t=>{
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1000});
  const f=fixture(),args={cookies:[{name:'never-started',value:'fixture'}]};
  let finish,started;
  const checking=new Promise(resolve=>{started=resolve;});
  const pending=f.run('setMany',args,f.grant({deadlineAt:2000,authorize:async()=>{
    await new Promise(resolve=>{finish=resolve;started();});
  }}));
  await checking;
  t.mock.timers.tick(1000);
  assert.deepEqual(await pending,{saved:0,verified:0,stopped:true,results:[
    {index:0,saved:false,verified:false,code:'E_COOKIE_BATCH_EXPIRED'}]});
  finish();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(f.state.native,[]);
  assert.deepEqual(await f.run('setMany',args,f.grant({deadlineAt:2000})),
    {saved:0,verified:0,stopped:true,results:[
      {index:0,saved:false,verified:false,code:'E_COOKIE_BATCH_EXPIRED'}]});
  assert.deepEqual(f.state.native,[]);
});

test('setMany fences revocation after an effect and preserves prior successes',async()=>{
  const f=fixture(),set=f.api.cookies.set;let writes=0;
  f.api.cookies.set=(details,cb)=>{if(++writes===2)f.state.revokeOnSet=true;return set(details,cb);};
  const result=await f.run('setMany',{cookies:[{name:'first',value:'PRIVATE'},
    {name:'unknown',value:'PRIVATE'},{name:'unattempted',value:'PRIVATE'}]});
  assert.equal(result.saved,1);assert.equal(result.verified,1);
  assert.equal(result.results[1].code,'E_OUTCOME_UNKNOWN');
  assert.equal(result.stopped,true);assert.equal(writes,2);
});

test('trusted HTTPS import verifies hidden non-Secure rows and skips a matching existing slot',async()=>{
  const f=fixture(),getAll=f.api.cookies.getAll;
  f.api.cookies.getAll=(details,callback)=>getAll(details,rows=>callback(rows.filter(row=>row.secure)));
  const scope=f.grant({useHttpsCookieLookup:true});
  const args={skipConflicts:true,cookies:[{name:'synthetic',value:'first',path:'/account',ifAbsent:true}]};
  const written=await f.run('setMany',args,scope);
  assert.deepEqual(written,{saved:1,verified:1,results:[{index:0,saved:true,verified:true}]});
  args.cookies[0].value='replacement';
  const skipped=await f.run('setMany',args,scope);
  assert.deepEqual(skipped,{saved:0,verified:0,results:[
    {index:0,saved:false,verified:false,skipped:true,code:'E_COOKIE_CONFLICT'}]});
  assert.deepEqual(f.state.records.filter(row=>row.name==='synthetic').map(row=>row.value),['first']);
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
});

test('trusted HTTPS import cannot verify a shorter Path returned by the URL lookup',async()=>{
  const f=fixture(),set=f.api.cookies.set;
  f.api.cookies.getAll=(_details,cb)=>cb([]);
  f.api.cookies.set=(details,cb)=>set(details,row=>{
    f.state.records=f.state.records.filter(record=>record!==row);
    cb(row);
  });
  f.state.records.push({name:'synthetic',value:'fixture',path:'/',domain:'shop.example.test',
    storeId:'0',hostOnly:true,secure:false,httpOnly:false,session:true,sameSite:'unspecified'});
  const receipt=await f.run('setMany',{cookies:[{name:'synthetic',value:'fixture',path:'/account'}]},
    f.grant({useHttpsCookieLookup:true}));
  assert.equal(receipt.verified,0);
  assert.equal(receipt.results[0].code,'E_OUTCOME_UNKNOWN');
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
});

test('setMany accepts the 50-row bound and stops immediately on an exact readback mismatch',async()=>{
  const f=fixture(),cookies=Array.from({length:50},(_,i)=>({name:'row'+i,value:'PRIVATE',path:'/child'}));
  assert.equal((await f.run('setMany',{cookies})).verified,50);
  const bad=fixture(),getAll=bad.api.cookies.getAll;let reads=0;
  bad.api.cookies.getAll=(details,cb)=>getAll(details,rows=>cb(++reads===2?[]:rows));
  const result=await bad.run('setMany',{cookies:cookies.slice(0,3)});
  assert.deepEqual(result,{saved:1,verified:1,results:[{index:0,saved:true,verified:true},
    {index:1,saved:false,verified:false,code:'E_OUTCOME_UNKNOWN'}],stopped:true});
  assert.equal(bad.state.native.filter(method=>method==='set').length,2);
});

test('setMany never forwards credential-looking exception codes or native error messages',async()=>{
  for(const code of ['E_SECRET_TOKEN_0123456789','E_COOKIE_PRIVATE_VALUE',undefined,123]){
    const f=fixture();
    const scope=f.grant({authorize:async({phase})=>{
      if(phase==='pre'&&f.state.native.filter(method=>method==='set').length===1)
        throw Object.assign(new Error('PRIVATE_CREDENTIAL_MESSAGE'),{code});
    }});
    const result=await f.run('setMany',{cookies:[{name:'first',value:'PRIVATE'},
      {name:'blocked',value:'PRIVATE'},{name:'unattempted',value:'PRIVATE'}]},scope);
    assert.deepEqual(result,{saved:1,verified:1,results:[{index:0,saved:true,verified:true},
      {index:1,saved:false,verified:false,code:'E_OUTCOME_UNKNOWN'}],stopped:true});
    assert(!JSON.stringify(result).includes('PRIVATE'));
    assert.equal(f.state.native.filter(method=>method==='set').length,1);
    assert.equal(BROWSER_OPERATIONS['browser.cookies.setMany'].outputSchema.properties.results.items.properties.code.enum
      .includes('E_SECRET_TOKEN_0123456789'),false);
  }
});

const origin='https://shop.example.test';
const target=origin+'/account';
const partitionKey={topLevelSite:origin,hasCrossSiteAncestor:false};
const reject=code=>error=>error?.code===code;

// Component-level Chrome API callback fixture. Never a substitute for an
// installed tool's genuine Chrome sender, permission prompt or Native PASS.
function fixture(){
  const state={
    records:[
      {name:'sid',value:'PRIVATE_ROOT',domain:'shop.example.test',path:'/',storeId:'0',hostOnly:true,secure:true,httpOnly:true,session:true,sameSite:'lax'},
      {name:'sid',value:'PRIVATE_ACCOUNT',domain:'shop.example.test',path:'/account',storeId:'0',hostOnly:true,secure:true,httpOnly:true,session:true,sameSite:'lax'},
      {name:'parent',value:'PRIVATE_PARENT',domain:'.shop.example.test',path:'/',storeId:'0',hostOnly:false,secure:true,session:true},
      {name:'foreign',value:'OTHER_STORE',domain:'shop.example.test',path:'/',storeId:'1',hostOnly:true,secure:true,session:true},
      {name:'chips',value:'PARTITIONED',domain:'shop.example.test',path:'/',storeId:'0',hostOnly:true,secure:true,session:true,partitionKey}
    ],events:[],native:[],allowed:true,values:false,revokeOnSet:false,revokeOnGetAll:false
  };
  const samePartition=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
  const matches=(row,details)=>{
    if(details.storeId!==undefined&&row.storeId!==details.storeId)return false;
    if(!samePartition(row.partitionKey,details.partitionKey))return false;
    if(details.name!==undefined&&row.name!==details.name)return false;
    if(details.domain!==undefined){
      const domain=row.domain.replace(/^\./,'');
      if(domain!==details.domain&&!domain.endsWith('.'+details.domain))return false;
    }
    if(details.path!==undefined&&row.path!==details.path)return false;
    if(details.url){
      const url=new URL(details.url),domain=row.domain.replace(/^\./,'');
      if(url.hostname!==domain&& (row.hostOnly||!url.hostname.endsWith('.'+domain)))return false;
      const path=row.path;
      if(url.pathname!==path&&!url.pathname.startsWith(path.endsWith('/')?path:path+'/'))return false;
      if(row.secure&&url.protocol!=='https:')return false;
    }
    return true;
  };
  const choose=d=>state.records.filter(row=>matches(row,d)).sort((a,b)=>b.path.length-a.path.length);
  const callback=(method,fn)=>(details,cb)=>{
    state.native.push(method);
    cb(fn(details));
  };
  const api={runtime:{lastError:null},cookies:{
    onChanged:{addListener:callback=>state.events.push(callback)},
    getAll:callback('getAll',d=>{
      const rows=choose(d).map(row=>({...row}));
      if(state.revokeOnGetAll)state.allowed=false;
      return rows;
    }),
    get:callback('get',d=>choose(d)[0]??null),
    set:callback('set',d=>{
      const url=new URL(d.url),domain=d.domain??url.hostname,
        path=d.path??(url.pathname.slice(0,url.pathname.lastIndexOf('/'))||'/');
      const row={name:d.name,value:d.value,domain,path,
        storeId:d.storeId??'0',hostOnly:d.domain===undefined,
        secure:d.secure===true,httpOnly:d.httpOnly===true,
        sameSite:d.sameSite??'unspecified',session:d.expirationDate===undefined,
        ...(d.expirationDate!==undefined?{expirationDate:d.expirationDate}:{}),
        ...(d.partitionKey?{partitionKey:d.partitionKey}:{})};
      state.records=state.records.filter(old=>!(old.name===row.name&&
        old.domain===row.domain&&old.path===row.path&&
        old.storeId===row.storeId&&samePartition(old.partitionKey,row.partitionKey)));
      if(d.expirationDate!==0)state.records.push(row);
      if(state.revokeOnSet)state.allowed=false;
      return d.expirationDate===0?null:row;
    }),
    remove:callback('remove',d=>{
      const rows=choose(d);
      if(!rows.length)return null;
      for(const row of rows)state.records.splice(state.records.indexOf(row),1);
      return {name:d.name,url:d.url,storeId:d.storeId};
    })
  }};
  const host=createTrustedCookieHost({api});
  const grant=(extra={})=>({
    origin,storeId:'0',partitionKey,ownerKey:'cookie-editor:2.0.0:epoch-1',
    authorize:async ({url,includeValues})=>{
      if(!state.allowed||new URL(url).origin!==origin)
        throw Object.assign(new Error('Cookie site or tool grant revoked'),{code:'E_GRANT_REVOKED'});
      if(includeValues&&!state.values)
        throw Object.assign(new Error('Sensitive values not approved'),{code:'E_COOKIE_VALUES_REQUIRED'});
    },...extra
  });
  const run=(op,args={},scope=grant())=>host.executeInstalled('browser.cookies.'+op,
    {url:target,...args},scope);
  return {state,host,run,grant,api};
}

test('R9 installed getAll returns a Chrome-shaped array, redacts values and isolates Store/Partition',async()=>{
  const f=fixture();
  const rows=await f.run('getAll');
  assert.equal(rows.length,3);
  assert.deepEqual(rows.map(row=>row.valueRedacted),[true,true,true]);
  assert(!JSON.stringify(rows).includes('PRIVATE'));
  assert(!rows.some(row=>row.storeId==='1'||row.partitionKey));
  assert.equal(rows[0].path,'/account');
  assert.equal((await f.run('getAll',{partitionKey})).length,1);
  await assert.rejects(f.run('getAll',{storeId:'1'}),reject('E_COOKIE_STORE'));
  await assert.rejects(f.run('getAll',{partitionKey:{topLevelSite:'https://foreign.test'}}),
    reject('E_COOKIE_PARTITION'));
  await assert.rejects(f.run('getAll',{},f.grant({origin:'https://other.test'})),
    reject('E_COOKIE_SCOPE'));
});

test('R9 sensitive value requires separate permission and exact identity avoids ambiguous name',async()=>{
  const f=fixture();
  await assert.rejects(f.run('getAll',{includeValues:true}),reject('E_COOKIE_VALUES_REQUIRED'));
  await assert.rejects(f.run('get',{name:'sid'}),reject('E_COOKIE_AMBIGUOUS'));
  f.state.values=true;
  const row=await f.run('get',{name:'sid',domain:'shop.example.test',path:'/account',includeValues:true});
  assert.equal(row.cookie.value,'PRIVATE_ACCOUNT');
  assert.equal(row.cookie.valueRedacted,false);
  f.state.values=false;
  await assert.rejects(f.run('get',{name:'sid',path:'/account',domain:'shop.example.test',includeValues:true}),
    reject('E_COOKIE_VALUES_REQUIRED'));
});

test('R9 native set/readback and precise removal never target another path or Cookie Store',async()=>{
  const f=fixture();
  const inserted=await f.run('set',{name:'new',value:'PRIVATE_NEW',path:'/',secure:true});
  assert.equal(inserted.saved,true);
  assert.equal(inserted.verified,true);
  assert(!JSON.stringify(inserted).includes('PRIVATE_NEW'));
  const removed=await f.run('remove',{name:'sid',domain:'shop.example.test',path:'/account'});
  assert.equal(removed.removed,true);
  assert.equal(removed.verified,true);
  assert(f.state.records.some(row=>row.name==='sid'&&row.path==='/'));
  assert(f.state.records.some(row=>row.name==='foreign'&&row.storeId==='1'));
  await assert.rejects(f.run('remove',{name:'sid',domain:'other.test',path:'/'}),
    reject('E_COOKIE_SCOPE'));
});

test('R9 host-only site cleanup is previewed, count-fenced and preserves domain/other store',async()=>{
  const f=fixture(),preview=await f.run('clearSite',{preview:true,maxCookies:50});
  assert.equal(preview.preview,true);
  assert.equal(preview.matched,2);
  assert.equal(f.state.records.length,5);
  assert.match(preview.previewRef,/^[0-9a-f-]{36}$/i);
  await assert.rejects(f.run('clearSite',{expectedCount:1,previewRef:preview.previewRef,maxCookies:50}),reject('E_COOKIE_STALE'));
  const refreshed=await f.run('clearSite',{preview:true,maxCookies:50});
  const receipt=await f.run('clearSite',{expectedCount:2,previewRef:refreshed.previewRef,maxCookies:50});
  assert.equal(receipt.preview,false);
  assert.equal(receipt.removed,2);
  assert.equal(receipt.remaining,0);
  assert(f.state.records.some(row=>row.name==='parent'&&!row.hostOnly));
  assert(f.state.records.some(row=>row.name==='foreign'&&row.storeId==='1'));
  assert(f.state.records.some(row=>row.name==='chips'&&row.partitionKey));
  await assert.rejects(f.run('clearSite',{expectedCount:2,previewRef:refreshed.previewRef,maxCookies:50}),
    reject('E_COOKIE_STALE'),'A consumed preview must not permit a second deletion');
});

test('all 13 listed exact-host cookies can be previewed and cleared, with unrelated cookies preserved',async()=>{
  const f=fixture();
  const regular=f.state.records[0],shared=f.state.records[2];
  f.state.records.push(
    {...regular,name:'host-only-other-path',path:'/other'},
    {...regular,name:'partitioned-other-path',path:'/other',partitionKey},
    {...shared,name:regular.name,path:regular.path},
    ...Array.from({length:6},(_,i)=>({...shared,name:'shared-'+i,path:'/other/'+i}))
  );
  f.state.records.push(
    {name:'parent-site',value:'PRIVATE',domain:'.example.test',path:'/',storeId:'0',hostOnly:false,secure:true,session:true},
    {...shared,name:'other-partition',partitionKey:{topLevelSite:'https://other.test'}},
    {...shared,name:'cross-site-ancestor',partitionKey:{...partitionKey,hasCrossSiteAncestor:true}},
    {...regular,name:'child-site',domain:'child.shop.example.test'},
    {...regular,name:'other-site',domain:'unrelated.test'}
  );
  const scope='site-exact-host';
  const normal=await f.run('getAllPage',{scope});
  const partitioned=await f.run('getAllPage',{scope,partitionKey});
  assert.equal(normal.cookies.length+partitioned.cookies.length,13);
  assert.equal((await f.run('clearSite',{preview:true,maxCookies:50})).matched,3);
  const preview=await f.run('clearSite',{scope,preview:true,maxCookies:50});
  assert.equal(preview.scope,'SITE_EXACT_HOST');
  assert.equal(preview.matched,13);assert.equal(preview.excluded,1);
  assert(!f.state.native.includes('set'),'Neither preview changes Cookie state');
  assert(!JSON.stringify(preview).includes('PRIVATE'));
  const args={scope,previewRef:preview.previewRef,expectedCount:13,maxCookies:50};
  const receipt=await f.run('clearSite',args);
  assert.deepEqual(receipt,{matched:13,removed:13,remaining:0,excluded:1,preview:false,scope:'SITE_EXACT_HOST'});
  assert.deepEqual(f.state.records.map(row=>row.name).sort(),
    ['child-site','cross-site-ancestor','foreign','other-partition','other-site','parent-site']);
  assert.equal(f.state.native.filter(method=>method==='set').length,13);
  assert(!f.state.native.includes('remove'),'URL/name-only deletion cannot address exact Cookie identities');
  await assert.rejects(f.run('clearSite',args),reject('E_COOKIE_STALE'));
});

test('exact-host cleanup reports revoked access before the first expiration and consumes the preview',async()=>{
  const f=fixture(),scope='site-exact-host';
  const preview=await f.run('clearSite',{scope,preview:true});
  const getAll=f.api.cookies.getAll;
  f.api.cookies.getAll=(query,callback)=>getAll(query,rows=>{
    if(query.name)f.state.allowed=false;
    callback(rows);
  });
  const args={scope,previewRef:preview.previewRef,expectedCount:preview.matched};
  await assert.rejects(f.run('clearSite',args),reject('E_GRANT_REVOKED'));
  assert(!f.state.native.includes('set'));
  f.state.allowed=true;
  await assert.rejects(f.run('clearSite',args),reject('E_COOKIE_STALE'));
});

test('exact-host cleanup stops after revocation during a native expiration',async()=>{
  const f=fixture(),scope='site-exact-host';
  const preview=await f.run('clearSite',{scope,preview:true});
  const args={scope,previewRef:preview.previewRef,expectedCount:preview.matched};
  f.state.revokeOnSet=true;
  await assert.rejects(f.run('clearSite',args),reject('E_OUTCOME_UNKNOWN'));
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
  f.state.allowed=true;
  await assert.rejects(f.run('clearSite',args),reject('E_COOKIE_STALE'));
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
});

test('visible cleanup refuses changed cookie values and mismatched preview scope before deleting',async()=>{
  const scope='site-exact-host',f=fixture();
  let preview=await f.run('clearSite',{scope,preview:true,maxCookies:50});
  f.state.records[0].value='changed';
  await assert.rejects(f.run('clearSite',{scope,previewRef:preview.previewRef,expectedCount:preview.matched,maxCookies:50}),reject('E_COOKIE_STALE'));
  assert.equal(f.state.native.filter(method=>method==='set').length,0);
  preview=await f.run('clearSite',{preview:true,maxCookies:50});
  await assert.rejects(f.run('clearSite',{scope,previewRef:preview.previewRef,expectedCount:preview.matched,maxCookies:50}),reject('E_COOKIE_STALE'));
  assert.equal(f.state.native.filter(method=>method==='set').length,0);
});

for(const scope of ['site-exact-host',undefined])test('cleanup stops if a later Cookie is replaced during the batch: '+(scope??'host-only'),async()=>{
  const f=fixture(),selection=scope?{scope}:{};
  const preview=await f.run('clearSite',{...selection,preview:true,maxCookies:50});
  const nativeSet=f.api.cookies.set;let writes=0;
  f.api.cookies.set=(details,cb)=>nativeSet(details,result=>{
    if(++writes===1){
      const next=f.state.records.find(row=>row.storeId==='0'&&!row.partitionKey&&
        row.name==='sid'&&row.path!==details.path);
      if(next)next.value='replacement';
    }
    cb(result);
  });
  await assert.rejects(f.run('clearSite',{...selection,previewRef:preview.previewRef,
    expectedCount:preview.matched,maxCookies:50}),reject('E_OUTCOME_UNKNOWN'));
  assert.equal(writes,1);
  assert(f.state.records.some(row=>row.value==='replacement'));
});

test('repeated scope previews retire older previews for the same owner and site',async()=>{
  const f=fixture();let first,latest;
  for(let i=0;i<20;i++){
    const selection=i%2?{scope:'site-exact-host'}:{};
    latest=await f.run('clearSite',{...selection,preview:true,maxCookies:50});
    first??=latest;
  }
  await assert.rejects(f.run('clearSite',{previewRef:first.previewRef,
    expectedCount:first.matched,maxCookies:50}),reject('E_COOKIE_STALE'));
  assert.equal((await f.run('clearSite',{scope:'site-exact-host',previewRef:latest.previewRef,
    expectedCount:latest.matched,maxCookies:50})).removed,latest.matched);
});
for(const scope of ['site-exact-host',undefined])test('a clear preview is consumed once even under concurrent execution: '+(scope??'host-only'),async()=>{
  const f=fixture(),selection=scope?{scope}:{};
  const preview=await f.run('clearSite',{...selection,preview:true,maxCookies:50});
  const args={...selection,previewRef:preview.previewRef,expectedCount:preview.matched,maxCookies:50};
  const results=await Promise.allSettled([f.run('clearSite',args),f.run('clearSite',args)]);
  assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
  assert.equal(results.filter(result=>result.status==='rejected'&&result.reason.code==='E_COOKIE_STALE').length,1);
});
test('a newer preview fences an older execution even after the newer preview is consumed',async()=>{
  const f=fixture(),scope='site-exact-host';
  const old=await f.run('clearSite',{scope,preview:true,maxCookies:50});
  const subtle=crypto.subtle,original=subtle.digest.bind(subtle);
  let release,startedResolve,hold=true;
  const started=new Promise(resolve=>{startedResolve=resolve;});
  const blocked=new Promise(resolve=>{release=resolve;});
  Object.defineProperty(subtle,'digest',{configurable:true,value:async(...args)=>{
    if(hold){hold=false;startedResolve();await blocked;}
    return original(...args);
  }});
  try{
    const oldResult=f.run('clearSite',{scope,previewRef:old.previewRef,expectedCount:old.matched,maxCookies:50})
      .then(()=>null,error=>error);
    await started;
    const newer=await f.run('clearSite',{scope,preview:true,maxCookies:50});
    await f.run('clearSite',{scope,previewRef:newer.previewRef,expectedCount:newer.matched,maxCookies:50});
    release();
    assert.equal((await oldResult)?.code,'E_COOKIE_STALE');
  }finally{release();delete subtle.digest;}
});
test('a newer preview invalidates an execution paused during its initial scan',async()=>{
  const f=fixture(),scope='site-exact-host';
  const old=await f.run('clearSite',{scope,preview:true,maxCookies:50});
  const getAll=f.api.cookies.getAll;let release,startedResolve,hold=true;
  const started=new Promise(resolve=>{startedResolve=resolve;});
  f.api.cookies.getAll=(query,cb)=>{
    if(hold){hold=false;release=()=>getAll(query,cb);startedResolve();}
    else getAll(query,cb);
  };
  const oldResult=f.run('clearSite',{scope,previewRef:old.previewRef,expectedCount:old.matched,maxCookies:50})
    .then(()=>null,error=>error);
  await started;
  const newer=await f.run('clearSite',{scope,preview:true,maxCookies:50});
  await f.run('clearSite',{scope,previewRef:newer.previewRef,expectedCount:newer.matched,maxCookies:50});
  release();
  assert.equal((await oldResult)?.code,'E_COOKIE_STALE');
});
test('a hard Cookie authority reset fences an in-flight exact clear preview',async()=>{
  const f=fixture(),scope='site-exact-host';
  const getAll=f.api.cookies.getAll;
  let resume,started;
  const scanning=new Promise(resolve=>{started=resolve;});
  f.api.cookies.getAll=(query,callback)=>{
    f.api.cookies.getAll=getAll;
    resume=()=>getAll(query,callback);
    started();
  };
  const oldResult=f.run('clearSite',{scope,preview:true}).then(()=>null,error=>error);
  await scanning;
  f.host.revoke();
  resume();
  assert.equal((await oldResult)?.code,'E_COOKIE_STALE');
  assert(!f.state.native.includes('set'));
  const fresh=await f.run('clearSite',{scope,preview:true});
  assert(fresh.matched>0);
});
test('R9 exact expiration preserves same-name Store, Partition and domain peers without reading Value',async()=>{
  const f=fixture();
  f.state.records.push(
    {name:'sid',value:'OTHER_STORE_SID',domain:'shop.example.test',path:'/account',storeId:'1',hostOnly:true,secure:true},
    {name:'sid',value:'PARTITION_SID',domain:'shop.example.test',path:'/account',storeId:'0',hostOnly:true,secure:true,partitionKey},
    {name:'sid',value:'DOMAIN_SID',domain:'.shop.example.test',path:'/account',storeId:'0',hostOnly:false,secure:true}
  );
  const nativeSet=f.api.cookies.set,writes=[];
  f.api.cookies.set=(details,callback)=>{writes.push(details);return nativeSet(details,callback);};
  await f.run('remove',{name:'sid',domain:'shop.example.test',path:'/account'});
  assert.deepEqual(writes,[{url:target,name:'sid',value:'',path:'/account',expirationDate:0,
    storeId:'0',secure:true,httpOnly:true,sameSite:'lax'}]);
  assert.equal(f.state.records.filter(row=>row.name==='sid').length,4);
  assert(!f.state.native.includes('remove'));
  assert.equal(f.state.values,false,'Deleting a selected Cookie does not require values permission');
});
test('R9 exact identity race preserves the same-name root sibling before expiration',async()=>{
  const f=fixture(),getAll=f.api.cookies.getAll;
  const sibling=f.state.records.find(row=>row.name==='sid'&&row.path==='/');
  let scans=0;
  f.api.cookies.getAll=(details,callback)=>{
    // The second exact scan is Driver's pre-expiration identity lookup.
    if(++scans===2)
      f.state.records=f.state.records.filter(row=>!(row.name==='sid'&&row.path==='/account'));
    return getAll(details,callback);
  };
  await assert.rejects(f.run('remove',{name:'sid',domain:'shop.example.test',path:'/account'}),
    reject('E_COOKIE_AMBIGUOUS'));
  assert.equal(scans,2);
  assert(f.state.records.includes(sibling),'The root sibling must survive the exact identity race');
  assert.equal(sibling.value,'PRIVATE_ROOT');
  assert(!f.state.native.includes('set'));
  assert(!f.state.native.includes('remove'));
  assert(!f.state.native.includes('get'));
});
test('R9 revocation during the pre-delete native lookup dispatches no expiration',async()=>{
  const f=fixture(),getAll=f.api.cookies.getAll;
  let scans=0;
  f.api.cookies.getAll=(details,callback)=>getAll(details,rows=>{
    if(++scans===2)f.state.allowed=false;
    callback(rows);
  });
  await assert.rejects(f.run('remove',{name:'sid',domain:'shop.example.test',path:'/account'}),reject('E_GRANT_REVOKED'));
  assert.equal(scans,2);
  assert(!f.state.native.includes('set'));
  assert(!f.state.native.includes('remove'));
  assert(f.state.records.some(row=>row.name==='sid'&&row.path==='/account'&&row.value==='PRIVATE_ACCOUNT'));
});
test('R9 installed removal reports unknown if final readback fails after native expiration',async()=>{
  const f=fixture(),getAll=f.api.cookies.getAll;let scans=0;
  f.api.cookies.getAll=(details,callback)=>{
    if(++scans!==4)return getAll(details,callback);
    f.api.runtime.lastError={message:'PRIVATE_READBACK_FAILURE'};
    try{callback(null);}finally{f.api.runtime.lastError=null;}
  };
  await assert.rejects(f.run('remove',{name:'sid',domain:'shop.example.test',path:'/account'}),
    error=>error.code==='E_OUTCOME_UNKNOWN'&&!error.message.includes('PRIVATE_READBACK_FAILURE'));
  assert.equal(scans,4);
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
  assert(!f.state.records.some(row=>row.name==='sid'&&row.path==='/account'&&row.storeId==='0'&&!row.partitionKey));
  assert(f.state.records.some(row=>row.name==='sid'&&row.path==='/'));
});

test('R9 clear preview refuses replacement cookies even when the count is unchanged',async()=>{
  const f=fixture(),preview=await f.run('clearSite',{preview:true,maxCookies:50});
  f.state.records=f.state.records.filter(row=>!(row.name==='sid'&&row.path==='/account'));
  f.state.records.push({name:'new-cookie',value:'NOT_APPROVED',domain:'shop.example.test',
    path:'/',hostOnly:true,secure:true,storeId:'0',session:true});
  await assert.rejects(f.run('clearSite',{expectedCount:preview.matched,
    previewRef:preview.previewRef,maxCookies:50}),reject('E_COOKIE_STALE'));
  assert(f.state.records.some(row=>row.name==='new-cookie'));
});


test('R10 clear preview rejects a changed value with an identical Cookie identity',async()=>{
  const f=fixture(),preview=await f.run('clearSite',{preview:true,maxCookies:50});
  const existing=f.state.records.find(row=>row.name==='sid'&&row.path==='/account');
  assert(existing,'fixture must include an authorized exact-host Cookie');
  existing.value='REPLACED_LOGIN_AFTER_PREVIEW';
  await assert.rejects(f.run('clearSite',{expectedCount:preview.matched,
    previewRef:preview.previewRef,maxCookies:50}),reject('E_COOKIE_STALE'));
  assert.equal(existing.value,'REPLACED_LOGIN_AFTER_PREVIEW');
  assert(f.state.records.includes(existing),'a stale destructive preview must not remove the replacement');
});

test('R10 clear preview rejects same-identity security attribute changes',async()=>{
  const f=fixture(),preview=await f.run('clearSite',{preview:true,maxCookies:50});
  const existing=f.state.records.find(row=>row.name==='sid'&&row.path==='/account');
  existing.httpOnly=false;
  await assert.rejects(f.run('clearSite',{expectedCount:preview.matched,
    previewRef:preview.previewRef,maxCookies:50}),reject('E_COOKIE_STALE'));
  assert(f.state.records.includes(existing));
});

test('R9 installed Cookie observer does not inherit the partition grant without an explicit partition selector',async()=>{
  const f=fixture();
  // The user has a partition receipt for this selected site, but the public
  // observe.start({url}) operation deliberately has no partitionKey argument.
  // Default observation must match default unpartitioned Cookie reads only.
  const session=await f.run('observe.start',{durationMs:15000,maxEvents:5});
  const common={name:'sid',domain:'shop.example.test',hostOnly:true,
    path:'/account',storeId:'0',value:'NEVER_LEAK_VALUE'};
  for(const listener of f.state.events)listener({cookie:{...common,partitionKey},
    removed:false,cause:'explicit'});
  assert.equal((await f.run('observe.getStatus',{sessionRef:session.sessionRef})).bufferedCount,0,
    'Partitioned Cookie metadata must not leak into a default observer');
  for(const listener of f.state.events)listener({cookie:{...common},
    removed:true,cause:'explicit'});
  const events=await f.run('observe.read',{sessionRef:session.sessionRef,cursor:'0'});
  assert.equal(events.events.length,1);
  assert.equal(events.events[0].removed,true);
  assert(!JSON.stringify(events).includes('NEVER_LEAK_VALUE'));
});

test('R9 observation sessions are tool-owned, bounded, redacted and revoked',async()=>{
  const f=fixture();
  const session=await f.run('observe.start',{durationMs:15000,maxEvents:5});
  for(const listener of f.state.events)listener({cookie:{
    name:'sid',value:'SHOULD_NEVER_LEAK',domain:'shop.example.test',hostOnly:true,
    path:'/account',storeId:'0',partitionKey:{topLevelSite:'https://foreign.test'}},removed:false,cause:'explicit'});
  for(const listener of f.state.events)listener({cookie:{
    name:'sid',value:'SHOULD_NEVER_LEAK',domain:'shop.example.test',hostOnly:true,
    path:'/account',storeId:'0'},removed:true,cause:'explicit'});
  const result=await f.run('observe.read',{sessionRef:session.sessionRef,cursor:'0',limit:5});
  assert.equal(result.events.length,1);
  assert(!JSON.stringify(result).includes('SHOULD_NEVER_LEAK'));
  assert.equal(result.events[0].removed,true);
  await assert.rejects(f.run('observe.read',{sessionRef:session.sessionRef},
    f.grant({ownerKey:'foreign-tool:other-epoch'})),reject('E_SESSION_EXPIRED'));
  f.host.revoke();
  await assert.rejects(f.run('observe.getStatus',{sessionRef:session.sessionRef}),reject('E_SESSION_EXPIRED'));
});

test('R9 revocation after native effect returns outcome unknown and never performs a second set',async()=>{
  const f=fixture();
  f.state.revokeOnSet=true;
  await assert.rejects(f.run('set',{name:'changed',value:'SECRET',path:'/',secure:true}),
    reject('E_OUTCOME_UNKNOWN'));
  assert.equal(f.state.native.filter(x=>x==='set').length,1);
  assert(f.state.records.some(x=>x.name==='changed'));
});

test('R9 set verifies the exact native identity with getAll despite an earlier same-name domain peer',async()=>{
  const f=fixture();
  f.state.records.unshift({name:'saved',value:'SAME_VALUE',domain:'.shop.example.test',path:'/account',
    storeId:'0',hostOnly:false,secure:true,httpOnly:true,sameSite:'strict',session:true});
  f.api.cookies.get=()=>{throw new Error('Single-cookie selection is not an exact write readback');};
  const result=await f.run('set',{name:'saved',value:'SAME_VALUE',path:'/account',secure:true,
    httpOnly:true,sameSite:'strict'});
  assert.equal(result.verified,true);
  assert.equal(result.cookie.domain,'shop.example.test');
  assert.equal(result.cookie.hostOnly,true);
  assert.equal(result.cookie.path,'/account');
  assert.equal(result.cookie.storeId,'0');
  assert.equal(result.cookie.valueRedacted,true);
  assert(!JSON.stringify(result).includes('SAME_VALUE'));
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
});

test('R9 set rejects a missing exact target even when its same-value root sibling remains',async()=>{
  const f=fixture(),set=f.api.cookies.set;
  f.state.records.find(row=>row.name==='sid'&&row.path==='/').value='SAME_VALUE';
  f.api.cookies.set=(details,callback)=>set(details,row=>{
    f.state.records=f.state.records.filter(cookie=>cookie!==row);
    callback(row);
  });
  await assert.rejects(f.run('set',{name:'sid',value:'SAME_VALUE',path:'/account',secure:true}),
    reject('E_OUTCOME_UNKNOWN'));
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
  assert(f.state.records.some(row=>row.name==='sid'&&row.path==='/'&&row.value==='SAME_VALUE'));
});

test('R9 set readback revocation fails closed with one write and no secret receipt',async()=>{
  const f=fixture(),getAll=f.api.cookies.getAll;
  f.api.cookies.getAll=(details,callback)=>getAll(details,rows=>{
    f.state.allowed=false;callback(rows);
  });
  await assert.rejects(f.run('set',{name:'changed',value:'SECRET',path:'/',secure:true}),
    reject('E_OUTCOME_UNKNOWN'));
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
  assert(f.state.records.some(row=>row.name==='changed'));
});

test('R9 installed HTTP Partition supports exact set/remove and keeps Store, site, ancestor and grant checks',async()=>{
  const f=fixture(),httpPartition={topLevelSite:'http://shop.example.test',hasCrossSiteAncestor:false};
  const scope=f.grant({partitionKey:httpPartition});
  const args={name:'http-partition',value:'SECRET',path:'/account',secure:true,storeId:'0',partitionKey:httpPartition};
  assert.equal((await f.run('set',args,scope)).verified,true);
  assert.equal((await f.run('getAll',{partitionKey:httpPartition},scope)).length,1);
  for(const [patch,code] of [
    [{storeId:'1'},'E_COOKIE_STORE'],
    [{partitionKey:{...httpPartition,topLevelSite:'http://foreign.test'}},'E_COOKIE_PARTITION'],
    [{partitionKey:{...httpPartition,hasCrossSiteAncestor:true}},'E_COOKIE_PARTITION']
  ])await assert.rejects(f.run('set',{...args,...patch},scope),reject(code));
  assert.equal(f.state.native.filter(method=>method==='set').length,1);
  const removed=await f.run('remove',{name:args.name,domain:'shop.example.test',path:'/account',
    storeId:'0',partitionKey:httpPartition},scope);
  assert.deepEqual(removed,{removed:true,verified:true});
  assert(f.state.records.some(row=>row.name==='sid'&&row.path==='/account'&&!row.partitionKey));
  f.state.allowed=false;
  await assert.rejects(f.run('set',args,scope),reject('E_GRANT_REVOKED'));
  assert.equal(f.state.native.filter(method=>method==='set').length,2);
});

test('R9 ifAbsent rejects an existing exact new name before native effect and preserves conflict code',async()=>{
  const f=fixture(),prior={name:'new-name',value:'EXISTING_LOGIN',domain:'.shop.example.test',path:'/account',
    storeId:'0',hostOnly:false,secure:true,httpOnly:true,sameSite:'lax',session:true};
  f.state.records.push(prior);
  const before=structuredClone(f.state.records);
  await assert.rejects(f.run('set',{name:prior.name,value:'REPLACEMENT',path:prior.path,
    secure:true,storeId:'0',ifAbsent:true}),reject('E_COOKIE_CONFLICT'));
  assert.equal(f.state.native.includes('set'),false);
  assert.equal(f.state.native.includes('remove'),false);
  assert.deepEqual(f.state.records,before);
});

test('R9 ifAbsent allows and preserves same-name peers in other Paths, Stores and Partitions',async()=>{
  const f=fixture(),common={name:'new-name',value:'PEER_SECRET',domain:'shop.example.test',
    hostOnly:true,secure:true,httpOnly:true,sameSite:'lax',session:true};
  const peers=[
    {...common,path:'/',storeId:'0'},
    {...common,path:'/account',storeId:'1'},
    {...common,path:'/account',storeId:'0',partitionKey}
  ],before=structuredClone(peers),set=f.api.cookies.set,writes=[];
  f.state.records.push(...peers);
  f.api.cookies.set=(details,callback)=>{writes.push(details);return set(details,callback);};
  const saved=await f.run('set',{name:common.name,value:'NEW_VALUE',path:'/account',
    secure:true,storeId:'0',ifAbsent:true});
  assert.equal(saved.verified,true);
  assert.equal(saved.cookie.path,'/account');
  assert.equal(saved.cookie.storeId,'0');
  assert.equal(saved.cookie.partitionKey,undefined);
  assert.equal(writes.length,1);
  assert.equal(Object.hasOwn(writes[0],'ifAbsent'),false,'Host consumes ifAbsent before Driver schema validation');
  assert.deepEqual(peers,before);
  assert(peers.every(peer=>f.state.records.includes(peer)));
});

test('R9 set verifies persistent domain-cookie attributes and returns only redacted metadata',async()=>{
  const f=fixture(),expirationDate=Math.floor(Date.now()/1000)+3600;
  const saved=await f.run('set',{name:'persistent',value:'SECRET',domain:'.shop.example.test',path:'/account',
    secure:true,httpOnly:true,sameSite:'strict',expirationDate,storeId:'0',partitionKey});
  assert.equal(saved.verified,true);
  assert.equal(saved.cookie.domain,'.shop.example.test');
  assert.equal(saved.cookie.hostOnly,false);
  assert.equal(saved.cookie.secure,true);
  assert.equal(saved.cookie.httpOnly,true);
  assert.equal(saved.cookie.sameSite,'strict');
  assert.equal(saved.cookie.session,false);
  assert.equal(saved.cookie.expirationDate,expirationDate);
  assert.deepEqual(saved.cookie.partitionKey,partitionKey);
  assert.equal(saved.cookie.valueRedacted,true);
  assert.equal(Object.hasOwn(saved.cookie,'value'),false);
});


test('R9 revocation during no-overwrite scan prevents native writes',async()=>{
  const f=fixture();f.state.revokeOnGetAll=true;
  const before=structuredClone(f.state.records);
  await assert.rejects(f.run('set',{name:'fictional-revoked-new',value:'never-write',
    path:'/account',secure:true,storeId:'0',ifAbsent:true}),reject('E_GRANT_REVOKED'));
  assert.equal(f.state.native.filter(method=>method==='set').length,0);
  assert.deepEqual(f.state.records,before);
});

for(const path of ['/a/../b','/account?x']){
  test('R9 ifAbsent rejects an existing literal Cookie Path '+path+' before any write',async()=>{
    const f=fixture();
    f.state.records.push({name:'literal-path',value:'ORIGINAL',domain:'shop.example.test',
      path,storeId:'0',hostOnly:true,secure:true,httpOnly:false,sameSite:'unspecified',session:true});
    const before=structuredClone(f.state.records);
    await assert.rejects(f.run('set',{name:'literal-path',value:'REPLACEMENT',path,
      secure:true,storeId:'0',ifAbsent:true}),reject('E_COOKIE_CONFLICT'));
    assert.equal(f.state.native.includes('set'),false);
    assert.deepEqual(f.state.records,before);
  });
  test('R9 ifAbsent creates and verifies a new literal Cookie Path '+path,async()=>{
    const f=fixture();
    const result=await f.run('set',{name:'literal-path',value:'NEW_VALUE',path,
      secure:true,storeId:'0',ifAbsent:true});
    assert.equal(result.verified,true);
    assert.equal(result.cookie.path,path);
    assert.equal(f.state.native.filter(method=>method==='set').length,1);
  });
}
